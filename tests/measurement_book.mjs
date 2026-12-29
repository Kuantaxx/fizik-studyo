import assert from 'node:assert/strict';
import { clearVersionedStorageCache } from '../src/core/city_webgl/city_store.js';
import { createMeasurementBook } from '../src/core/measurement_book.js';

const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
const disk = new Map([
  ['ege_measurements', JSON.stringify([{ id: 'bridge', secondary: 981, gravity: 9.81 }])]
]);
let full = false;
try {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => disk.get(key) ?? null,
      setItem(key, value) {
        if (full) throw new Error('quota');
        disk.set(key, value);
      }
    }
  });
  clearVersionedStorageCache();
  const book = createMeasurementBook();
  assert.equal(book.records[0].secondary, 100);
  const sim = { code: 'demo', title: 'Test' };
  const sample = { headers: ['x', 'y'], row: [2, 4], plot: { point: { x: 2, y: 4 } } };
  book.lab(sim, 'axes-a', sample);
  assert.equal(book.annotate(book.records[0], 'Gözlemim'), true);
  book.add({ id: 'race', simCode: sim.code, value: 'Dry' });
  full = true;
  assert.equal(book.lab(sim, 'axes-b', { headers: ['z'], row: [3] }), false);
  book.notes.race = true;
  assert.equal(book.saveNotes(), false);
  assert.equal(book.pending.size, 2);
  assert.equal(book.retry(), false);
  full = false;
  assert.equal(book.retry(), true);
  clearVersionedStorageCache();
  const restored = createMeasurementBook();
  assert.equal(restored.notes.race, true);
  assert.equal(restored.records.length, 4);
  assert.deepEqual(restored.group('axes-a'), { rows: [['2', '4']], points: [{ x: 2, y: 4 }] });
  const noted = restored.records.find(record => record.schema === 'axes-a');
  assert.equal(noted.reflection, 'Gözlemim');
  restored.clear('axes-a');
  assert.equal(restored.annotate(noted, 'Silinmiş kayıt'), false);
  clearVersionedStorageCache();
  const after = createMeasurementBook();
  assert.deepEqual(after.group('axes-a'), { rows: [], points: [] });
  assert.deepEqual(after.group('axes-b'), { rows: [['3']], points: [] });
  assert.equal(after.records[1].id, 'race');
  assert.equal(after.records[2].secondary, 100);
  for (let i = 0; i < after.limit; i++) after.add({ value: String(i) });
  assert.equal(after.records.length, after.limit);
  assert.equal(after.records[0].value, String(after.limit - 1));
  console.log('Shared measurement book migration, recovery, graph isolation and retention passed.');
} finally {
  clearVersionedStorageCache();
  if (original) Object.defineProperty(globalThis, 'localStorage', original);
  else delete globalThis.localStorage;
}
