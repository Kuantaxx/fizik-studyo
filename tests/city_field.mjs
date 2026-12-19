import assert from 'node:assert/strict';
import { stations } from '../src/core/city_webgl/stations.js';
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
  assert.ok(CITY_FIELD_QUESTS.some((q) => q.id === s.id));
  const sign = Math.sign(s.solve(s.high, state) - s.solve(s.low, state));
  for (let n = s.low; n < s.high - 1e-6; n += s.step) {
    const y = s.solve(n, state);
    assert.ok(Number.isFinite(y) && y > 0, s.id);
    assert.equal(Math.sign(s.solve(n + s.step, state) - y), sign, s.id);
  }
}
assert.ok(stations[1].solve(10, state) < stations[1].solve(10, { ...state, friction: 0.42 }));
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
  const teacher = await request({ action: 'create' });
  const student = await request({ action: 'join', code: teacher.code });
  const other = await request({ action: 'join', code: teacher.code });
  await request({ ...student, action: 'assign', station: 3 }, 403);
  await request({ ...teacher, action: 'assign', station: 3 });
  const task = await request({ ...student, pos: [201, 30] });
  assert.equal(task.station, 3);
  assert.deepEqual((await request(other)).members[0].pos, [201, 30]);
  await request({ ...student, seq: task.seq, completed: 3 });
  assert.equal((await request(teacher)).members[0].done, true);
  await request({ ...teacher, action: 'assign', station: 2 });
  assert.equal((await request(teacher)).members[0].done, false);
  await request({ ...teacher, action: 'leave' });
  await request(student, 403);
} finally {
  server.close();
}
console.log('Kordon · 16 deney, ray geometrisi, enerji ve 3 istemcili sınıf geçti.');
