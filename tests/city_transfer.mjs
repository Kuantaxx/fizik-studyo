import assert from 'node:assert/strict';
import { ALL_SIMS } from '../src/sims/index.js';
import { stations } from '../src/core/city_webgl/stations.js';
import { createLabTransfer } from '../src/core/city_webgl/lab_transfer.js';
import { getFieldLocale, setFieldLocale } from '../src/core/city_webgl/field_i18n.js';

const env = { gravity: 9.81, density: 1.225, temp: 20, friction: 0.7, weather: 'clear' };
const simFor = (s) => ALL_SIMS.find((sim) => sim.code === s.simCode);
const transfer = (id, x, extra = {}) => {
  const s = stations.find((item) => item.id === id);
  return createLabTransfer(s, x, { ...env, ...extra }, simFor(s));
};
const locale = getFieldLocale();
try {
  for (const s of stations) {
    const sim = simFor(s);
    assert.ok(sim, s.simCode);
    setFieldLocale('tr');
    const tr = transfer(s.id, s.initial);
    setFieldLocale('en');
    const en = transfer(s.id, s.initial);
    assert.notEqual(tr.note, en.note);
    assert.deepEqual(tr.params, en.params);
    assert.doesNotMatch(tr.note + en.note, /NaN|undefined|transfer\.|\{\w+\}/);
    for (const x of [s.low, s.initial, s.high]) {
      for (const side of ['min', 'initial', 'max']) {
        const conditions = { ...env, secondary: s.secondary?.[side] };
        const { params, note } = transfer(s.id, x, conditions);
        assert.ok(Object.keys(params).length > 0 && note.length > 0, s.id);
        for (const [key, value] of Object.entries(params)) {
          const c = sim.controls.find((c) => c.id === key);
          assert.ok(c, s.id + '.' + key);
          if (c.type === 'select')
            assert.ok(
              c.options.some((o) => o.value === value),
              s.id + '.' + key
            );
          else {
            assert.ok(Number.isFinite(value) && value >= c.min && value <= c.max, s.id + '.' + key);
            const steps = (value - c.min) / c.step;
            assert.ok(Math.abs(steps - Math.round(steps)) < 1e-7, s.id + '.' + key);
          }
        }
        // Exercise the live simulation contract with the exact transferred settings.
        const state = { t: 0, ...Object.fromEntries(sim.controls.map((c) => [c.id, c.default])), ...params };
        sim.init?.(state);
        const m = sim.measure(state);
        assert.ok(m.metrics?.length, s.id);
        assert.doesNotMatch(JSON.stringify(m.metrics), /NaN|undefined|Infinity/, s.id);
      }
    }
  }
  assert.equal(transfer('race', 18, { weather: 'rain' }).params.surface, 'wet');
  assert.equal(transfer('race', 18).params.v0, 18);
  assert.equal(transfer('race', 2).adjusted, true);
  assert.deepEqual(transfer('sport', 12, { secondary: 40, gravity: 1.62 }).params, {
    v0: 12,
    theta: 40,
    g: 1.62,
    h0: 0
  });
  const { f1, f2 } = transfer('scope', 600, { secondary: 30 }).params;
  assert.equal(f1 / f2, 20);
  const { angA, angB, magA, magB } = transfer('bridge', 40).params;
  assert.equal(angA + angB, 180);
  assert.equal(magA, magB);
  assert.equal(transfer('hospital', 100, { secondary: 1500 }).params.depthCm, 7.5);
  assert.deepEqual(transfer('wave_resonance', 1.2, { secondary: 6 }).params, {
    waveType: 'transverse',
    f: 1.2,
    v: 6
  });
  assert.equal(transfer('wind_power', 25).params.resource, 15);
  assert.equal(transfer('wind_power', 25).adjusted, true);
  for (let x = 100; x <= 2000; x += 50) {
    const p = transfer('port', x, { secondary: 800 }).params;
    assert.ok(p.rhoObj < p.rhoFluid);
  }
  assert.throws(() => createLabTransfer(stations[0], 1, env, simFor(stations[1])), RangeError);
} finally {
  setFieldLocale(locale);
}
console.log('City to lab · 16 bilingual mappings and 144 live simulation initializations passed.');
