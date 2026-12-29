// A single chronology for field measurements and lab rows. Keep graphs isolated
// by screen and axis schema, even when two experiments share a curriculum code.
import { createVersionedStorage } from './city_webgl/city_store.js';
import { journalCSV, journalJSON, readMeasurements } from './city_webgl/field_journal.js';
import { stations } from './city_webgl/stations.js';

export function createMeasurementBook() {
  const notebook = createVersionedStorage('ege_measurements', { fallback: () => [] });
  const completed = createVersionedStorage('ege_lab_notes', { fallback: () => ({}) });
  const notes = completed.read() || {};
  const records = readMeasurements(notebook.read());
  const pending = new Map();
  const limit = 240;
  function persist(storage, data) {
    if (storage.write(data)) pending.delete(storage);
    else pending.set(storage, data);
    return !pending.size;
  }
  function add(data) {
    records.unshift({ ...data, recordedAt: new Date().toISOString() });
    records.splice(limit);
    return persist(notebook, records);
  }
  function lab(sim, schema, m) {
    const row = m.row.map((v) => String(v ?? '—'));
    const point = m.plot?.point;
    const hasPoint = Number.isFinite(point?.x) && Number.isFinite(point?.y);
    return add({
      source: 'lab',
      simCode: sim.code,
      schema,
      title: sim.title,
      headers: [...m.headers],
      row,
      ...(hasPoint ? { x: point.x, y: point.y } : {}),
      point: hasPoint ? { x: point.x, y: point.y } : null,
      value: row.map((v, i) => m.headers[i] + ' ' + v).join(' · ')
    });
  }
  function group(schema) {
    const results = records
      .filter((r) => r.source === 'lab' && r.schema === schema && Array.isArray(r.row))
      .reverse();
    return {
      rows: results.map((r) => r.row.map(String)),
      points: results.map((r) => r.point).filter((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y))
    };
  }
  function clear(schema) {
    for (let i = records.length - 1; i >= 0; i--) {
      if (records[i].source === 'lab' && records[i].schema === schema) records.splice(i, 1);
    }
    return persist(notebook, records);
  }
  function retry() {
    for (const [storage, data] of pending) persist(storage, data);
    return !pending.size;
  }
  function download(type) {
    const csv = type === 'csv';
    const text = csv ? journalCSV(records, stations) : journalJSON(records, notes, stations);
    const url = URL.createObjectURL(
      new Blob([text], { type: (csv ? 'text/csv' : 'application/json') + ';charset=utf-8' })
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'deney-defteri.' + type;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return {
    records,
    notes,
    pending,
    limit,
    add,
    lab,
    group,
    clear,
    retry,
    download,
    annotate(record, text) {
      if (!records.includes(record)) return false;
      if (text.trim()) record.reflection = text;
      else delete record.reflection;
      return persist(notebook, records);
    },
    saveNotes: () => persist(completed, notes)
  };
}
let shared;
export function measurementBook() {
  return (shared ??= createMeasurementBook());
}

export function renderBookList(list, code) {
  const book = measurementBook();
  const rows = book.records.filter(
    (r) => !code || (r.simCode ?? stations.find((s) => s.id === r.id)?.simCode) === code
  );
  list.replaceChildren(
    ...rows.map((r) => {
      const item = document.createElement('li');
      const s = stations.find((s) => s.id === r.id);
      const head = document.createElement('strong');
      head.textContent = s?.name ?? r.title;
      item.append(head, document.createElement('br'), document.createTextNode(r.value ?? ''));
      if (r.reflection) item.append(document.createElement('br'), document.createTextNode('Gözlemim · ' + r.reflection));
      return item;
    })
  );
  return rows.length;
}
