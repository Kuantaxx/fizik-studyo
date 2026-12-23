import assert from 'node:assert/strict';
import { classroomServer } from '../scripts/city_classroom.mjs';

// Exercise a full rolling window without sleeping or rebinding the live host.
let clock = 100000;
const server = classroomServer(() => clock);
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
try {
  const endpoint = 'http://127.0.0.1:' + server.address().port + '/city-class';
  const send = (body) =>
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  const create = () => send({ action: 'create' });
  const first = await create();
  assert.equal(first.status, 200);
  const teacher = await first.json();
  clock += 10000;
  for (let i = 0; i < 4; i++) assert.equal((await create()).status, 200);
  const limited = await create();
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('retry-after'), '50');
  assert.equal(limited.headers.get('cache-control'), 'no-store');

  // A busy teacher should still be able to teach in an existing room.
  assert.equal((await (await fetch(endpoint)).json()).service, 'city-class');
  const student = await (await send({ code: teacher.code, action: 'join' })).json();
  assert.equal((await send({ ...teacher, action: 'pause', paused: true })).status, 200);
  assert.equal((await (await send(student)).json()).paused, true);
  assert.equal((await send({ ...teacher, action: 'leave' })).status, 200);
  clock += 49999;
  assert.equal((await create()).headers.get('retry-after'), '1');
  clock++;
  assert.equal((await create()).status, 200);
  assert.equal((await create()).status, 429);
  clock += 10000;
  assert.equal((await create()).status, 200);
} finally {
  server.close();
}
console.log('Classroom creation limits, expiry and uninterrupted classroom updates passed.');
