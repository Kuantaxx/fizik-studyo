import assert from 'node:assert/strict';
import { ALL_SIMS, curriculumCode } from '../src/sims/index.js';
import { getFieldLocale, setFieldLocale, fieldNumber } from '../src/core/city_webgl/field_i18n.js';
import { journalCSV, journalJSON, readMeasurements } from '../src/core/city_webgl/field_journal.js';
import { stations, stationComparison } from '../src/core/city_webgl/stations.js';
import { curvature, crossing } from '../src/core/city_webgl/rail_math.js';
import { stepGrid, solarPower } from '../src/core/city_webgl/grid.js';
import { classroomServer } from '../scripts/city_classroom.mjs';
import { CITY_FIELD_QUESTS } from '../src/core/city_webgl/city_game_quests.js';
assert.equal(solarPower(0, 'day', 'clear'), 4);
assert.equal(solarPower(0, 'night', 'clear'), 0);
assert.ok(solarPower(90, 'day', 'clear') < 1e-10);
const state = { gravity: 9.81, temp: 20, density: 1.225, friction: 0.7 };
assert.ok(Math.abs(curvature({ x: 10, z: 0 }, { x: 0, z: 10 }, { x: -10, z: 0 }) - 0.1) < 1e-12);
assert.equal(curvature({ x: -10, z: 0 }, { x: 0, z: 0 }, { x: 10, z: 0 }), 0);
assert.equal(crossing(999, 1001, 0, 1000, 1, 2), 1.5);
assert.equal(crossing(1000, 1001, 0, 1000, 1, 2), null);
assert.equal(crossing(10, 10, 10, 500, 1, 2), null);
assert.equal(stepGrid(0, 3, 6, 1).power, 0.5);
assert.equal(stepGrid(0.5, 1, 0, 3600).charge, 1);
assert.equal(stepGrid(0.5, 0, 1, 3600).power, 0.5);
assert.equal(stepGrid(0.5, 0, 1, 0).charge, 0.5);
assert.equal(new Set(CITY_FIELD_QUESTS.map((q) => q.id)).size, 22);
for (const s of stations) {
  const sim = ALL_SIMS.find((item) => item.code === s.simCode);
  assert.ok(sim, s.simCode);
  assert.equal(sim.grade, s.grade);
  assert.equal(s.code, curriculumCode(sim));
  if (s.secondary) {
    const { min, max, initial } = s.secondary;
    assert.ok(
      Math.abs(s.solve(s.initial, state) - s.solve(s.initial, { ...state, secondary: initial })) < 1e-6
    );
    for (const secondary of [min, max])
      for (const x of [s.low, s.high]) {
        const result = s.solve(x, { ...state, secondary });
        assert.ok(Number.isFinite(result) && result > 0, s.id);
      }
  }
  assert.ok(CITY_FIELD_QUESTS.some((q) => q.id === s.id));
  if (s.id === 'wind_power') {
    assert.equal(s.low, 0);
    assert.equal(s.high, 25);
    for (let v = s.low; v <= s.high; v += s.step) {
      const power = v < 3 || v >= 22 ? 0 : Math.min(2400, 4.6 * v ** 3);
      assert.equal(s.solve(v, state), power);
      const direction = v === 21.5 ? -1 : v >= 2.5 && v <= 8 ? 1 : 0;
      assert.equal(stationComparison(s, v, state).direction, direction);
    }
    continue;
  }
  const sign = Math.sign(s.solve(s.high, state) - s.solve(s.low, state));
  for (let n = s.low; n < s.high - 1e-6; n += s.step) {
    const y = s.solve(n, state);
    assert.ok(Number.isFinite(y) && y > 0, s.id);
    assert.equal(Math.sign(s.solve(n + s.step, state) - y), sign, s.id);
  }
}
assert.ok(stations[1].solve(10, state) < stations[1].solve(10, { ...state, friction: 0.42 }));
for (const gravity of [9.81, 1.62, 3.71]) {
  assert.ok(Math.abs(stations[4].solve(30, { gravity, secondary: 200 }) - 200 * gravity) < 1e-8);
}
assert.equal(stations[11].solve(500, { secondary: 3 }), 7.44);
assert.equal(stations[15].solve(2, { secondary: 14 }), 7);
const shot = (angle) => stations[5].solve(10, { ...state, secondary: angle });
assert.ok(Math.abs(shot(30) - shot(60)) < 1e-8 && shot(45) > shot(30));
assert.equal(stations[3].solve(600, { secondary: 1200 }), 0.5);
assert.equal(stations[3].solve(600, state), 600 / 1025);
assert.equal(stations[7].solve(100, { secondary: 50 }), 200);
const names = stations.map((s) => s.name);
const answers = stations.map((s) => s.solve(s.initial, state));
assert.equal(getFieldLocale(), 'tr');
try {
  setFieldLocale('en');
  assert.equal(fieldNumber(0.5), '0.5');
  assert.ok(stations.every((s, i) => s.name !== names[i] && s.question && s.hint));
  assert.deepEqual(
    stations.map((s) => s.solve(s.initial, state)),
    answers
  );
} finally {
  setFieldLocale('tr');
}
assert.deepEqual(
  stations.map((s) => s.name),
  names
);
assert.equal(fieldNumber(0.5), '0,5');
const migrated = readMeasurements([
  null,
  { id: 'bridge', secondary: 371, gravity: 3.71, x: 30, y: 371 },
  { id: 'port', x: 600, y: 0.6 },
  { title: 'Eski ölçüm' }
]);
assert.deepEqual(readMeasurements(migrated), migrated);
assert.equal(migrated[0].secondary, 100);
assert.equal(migrated[1].secondary, 1000);
const backup = JSON.parse(journalJSON(migrated, { bridge: '371 N' }, stations));
assert.equal(backup.completed.bridge, '371 N');
assert.equal(backup.measurements[0].secondaryUnit, 'kg');
assert.equal(backup.measurements[1].simCode, stations[3].simCode);
assert.equal(backup.measurements[2].title, 'Eski ölçüm');
assert.ok(!backup.measurements.some((r) => 'token' in r));
const csv = journalCSV(
  [
    { title: '=cmd', value: 'old "note"' },
    { title: 'Liman', id: 'port', x: 600, secondary: 1200, y: 0.5 }
  ],
  stations
);
assert.ok(
  csv.includes("'=cmd") && csv.includes('old ""note""') && csv.includes('FİZ.9.3.5') && csv.includes('"1200"')
);
const server = classroomServer();
await new Promise((r) => server.listen(0, '127.0.0.1', r));
try {
  const url = 'http://127.0.0.1:' + server.address().port;
  const request = async (body, expected = 200) => {
    const response = await fetch(url + '/city-class', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    assert.equal(response.status, expected);
    if (response.ok) return response.json();
  };
  assert.equal((await fetch(url)).status, 200);
  assert.equal((await fetch(url + '/package.json')).status, 404);
  assert.equal((await (await fetch(url + '/city-class')).json()).service, 'city-class');
  const teacher = await request({ action: 'create' });
  const student = await request({ action: 'join', code: teacher.code });
  const other = await request({ action: 'join', code: teacher.code });
  await request({ ...student, action: 'assign', station: 3 }, 403);
  const initial = {
    x: 750,
    secondary: 1025,
    gravity: 9.81,
    mu: 0.7,
    density: 1.225,
    temp: 22,
    weather: 'rain'
  };
  for (const invalid of [
    { mu: -1 },
    { x: 751 },
    { weather: 'unknown' },
    { secondary: 1022 },
    { gravity: 15 }
  ])
    await request({ ...teacher, action: 'assign', station: 3, initial: { ...initial, ...invalid } }, 403);
  await request({ ...teacher, action: 'assign', station: 3, initial: { ...initial, untrusted: 'omit' } });
  const task = await request({ ...student, pos: [201, 30] });
  assert.equal(task.station, 3);
  assert.deepEqual(task.initial, initial);
  assert.deepEqual((await request(other)).members[0].pos, [201, 30]);
  await request({ ...student, seq: task.seq, completed: 3 });
  assert.equal((await request(teacher)).members[0].done, false);
  const trial = { ...state, x: 600, secondary: 1000, y: 0.6, guess: 0.65, direction: 1 };
  await request({ ...student, action: 'pause', paused: true }, 403);
  await request({ ...teacher, action: 'pause', paused: true });
  assert.equal((await request({ ...student, seq: task.seq, completed: 3, trial })).paused, true);
  assert.equal((await request(teacher)).members[0].done, false);
  await request({ ...teacher, action: 'pause', paused: false });
  for (const secondary of [0, 1200, 1001, '1000']) {
    await request({ ...student, seq: task.seq, completed: 3, trial: { ...trial, secondary } });
    assert.equal((await request(teacher)).members[0].done, false);
  }
  await request({ ...student, seq: task.seq, completed: 3, trial: { ...trial, secondary: 1200, y: 0.5 } });
  assert.equal((await request(teacher)).members[0].result.secondary, 1200);
  await request({ ...student, seq: task.seq, completed: 3, trial });
  assert.equal((await request(teacher)).members[0].result.guess, 0.65);
  assert.equal((await request(other)).members[0].result, undefined);
  assert.equal((await request(teacher)).members[0].done, true);
  await request({ ...teacher, action: 'assign', station: 2 });
  assert.equal((await request(teacher)).members[0].done, false);
  await request({ ...teacher, action: 'assign', station: 14 });
  const windTask = await request(student);
  for (const direction of [0, -1]) {
    await request({
      ...student,
      seq: windTask.seq,
      completed: 14,
      trial: { ...state, guess: 2400, x: 21.5, y: 2400, direction }
    });
    assert.equal((await request(teacher)).members[0].done, direction === -1);
  }
  await request({ ...teacher, action: 'leave' });
  await request(student, 403);
} finally {
  server.close();
}
console.log('Kordon · 16 deney, ray geometrisi, enerji ve 3 istemcili sınıf geçti.');
