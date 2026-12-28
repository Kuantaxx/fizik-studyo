// Regression cases from the student walkthrough. Serve the built site at SIM_TEST_URL.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
const passed = new Set();
function pass(id, result) {
  assert.ok(!passed.has(id));
  passed.add(id);
  console.log(id, JSON.stringify(result));
}

try {
  const page = await browser.newPage({ serviceWorkers: 'block', reducedMotion: 'reduce' });
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const classic = new URL(process.env.SIM_TEST_URL || 'http://127.0.0.1:8080/');
  classic.searchParams.set('gorunum', 'klasik');
  await page.goto(classic.href);
  await page.waitForSelector('#startQuestion');
  const afterPaint = () => page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
  const bounds = {};
  for (const width of [390, 768, 820, 900, 1440]) {
    await page.setViewportSize({width, height: 844});
    await afterPaint();
    const rect = await page.locator('#startQuestion').boundingBox();
    bounds[width] = rect.y + rect.height;
    assert.ok(rect.y >= 0 && bounds[width] <= 844, 'B34 ' + width + ' ' + JSON.stringify(rect));
  }
  pass('B34', bounds);
  await page.setViewportSize({width: 1440, height: 960});
  const prompts = await page.locator('.home-card[data-sim-code]').evaluateAll(cards =>
    Object.fromEntries(cards.map(card => [card.dataset.simCode, card.textContent])));
  const destinations = [
    ['B29', 11, '11.1.10-kepler', /Güneş/],
    ['B30', 'all', '11.3.8', /prizmada/],
    ['B31', 'all', '12.3.2', /İki dalga/],
    ['B32', 10, '10.2.4', /rayda/],
    ['B33', 12, '12.2.2', /Yayı/]
  ];
  for (const [id, grade, code, title] of destinations) {
    await page.locator('[data-ef-grade="' + grade + '"]').first().click();
    const btn = page.locator('[data-merak-code="FİZ.' + code + '"]');
    const card = page.locator('.merak-card').filter({has: btn});
    assert.match(await card.innerText(), title, id);
    if (['B32', 'B33'].includes(id)) assert.equal(await card.locator('canvas.merak-card-img').count(), 1);
    await btn.click();
    await page.locator('#modeChooser [data-choose="simulation"]').click();
    await page.waitForFunction(code => window.__appState__.activeSim?.code === code, 'FİZ.' + code);
    const screen = await page.evaluate(() => window.__appState__.simState.activeScreen);
    if (id === 'B30') assert.equal(screen, 'dispersion');
    pass(id, {code, screen});
    if (id !== destinations.at(-1)[0]) await page.locator('#btnGoHome').click();
  }

  const read = () => page.evaluate(() => {
    const {activeSim: sim, simState: state} = window.__appState__;
    const {row, metrics} = sim.measure(state);
    return {
      row, metrics, guide: sim.guide, x: state.xMag, finished: state.finished,
      values: Object.fromEntries(sim.controls.map(c => [c.id, state[c.id]])),
      handles: Object.fromEntries(window.__lab2D__._handles.map(h => [h.id, [h.x, h.y]]))
    };
  });
  const load = async (code, values = {}) => {
    await page.evaluate(([code, values]) => {
      const sim = window.__ALL_SIMS__.find(s => s.code === 'FİZ.' + code);
      window.__loadSimulation__(sim, values, '2d', true);
    }, [code, values]);
    await afterPaint();
    return read();
  };
  const edit = async (key, value) => {
    await page.locator('[data-val-for="' + key + '"]').click();
    const input = page.locator('.ctrl-val-edit');
    await input.fill(String(value));
    await input.press('Enter');
    return read();
  };
  const preset = async name => {
    await page.getByText(name, {exact: true}).first().click();
    return read();
  };
  const steps = async count => {
    await page.evaluate(n => {
      for (let i = 0; i < n; i++) document.querySelector('#btnStep').click();
    }, count);
    return read();
  };

  for (const turnAngle of [180, -180]) {
    const trip = await load('9.2.6-zengin', {speed: 100, heading: 45, turnAngle, tripMin: 30});
    assert.deepEqual(trip.row.slice(3).map(Number), [50, 0, 0]);
    assert.match(trip.metrics[1].unit, /yön tanımsız/);
  }
  pass('B01', '±180°');
  await load('9.4.1-genlesme', {mode: 'su', targetT: 220});
  const target = page.locator('[data-ctrl-id="targetT"]');
  assert.equal(await target.getAttribute('max'), '20');
  const lake = await steps(120);
  assert.equal(lake.values.targetT, 20);
  assert.equal(Number(lake.row[1]), 20);
  assert.equal((await load('9.4.1-genlesme', {mode: 'cubuk', targetT: 220})).values.targetT, 220);
  pass('B02', lake.row);

  for (const [id, code, key, value = 2.5, params = {}] of [
    ['B03', '10.2.5', 'units'], ['B09', '9.3.5-destek', 'coins', 0.6, {coins: 0}],
    ['B10', '10.2.5-zengin', 'lampCount'], ['B11', '10.3.4-destek', 'cells'],
    ['B12', '10.3.5', 'cellCount'], ['B13', '12.2.6', 'nRopes', 2.5, {system: 'pulley'}],
    ['B14', '12.4.2-destek', 'photonCount'], ['B15', '12.4.7', 'energyLevel'],
    ['B16', '12.2.1-destek', 'rowIdx'], ['B17', '9.2.4-destek', 'stepNo', 1.4]
  ]) {
    const expected = Math.round(value);
    await load(code, params);
    const result = await edit(key, value);
    assert.equal(result.values[key], expected, id);
    assert.equal(await page.locator('[data-ctrl-id="' + key + '"]').inputValue(), String(expected), id);
    const direct = await load(code, {...params, [key]: expected});
    assert.deepEqual(result.row, direct.row, id);
    assert.equal((await load(code, {...params, [key]: value})).values[key], expected, id);
    pass(id, [key, value, expected, result.row]);
  }

  const short = await load('10.4.6-zengin', {length: 0.25});
  const long = await load('10.4.6-zengin', {length: 0.35});
  assert.ok(short.handles.str_len[0] < long.handles.str_len[0]);
  assert.ok(Number(short.row.at(-1)) > Number(long.row.at(-1)));
  pass('B04', [short.handles.str_len, long.handles.str_len]);
  await load('11.2.11');
  await preset('Hızlı Geçiş');
  const before = await steps(53);
  const after = await steps(2);
  assert.ok(before.x > 3.8 && before.x < 4);
  assert.equal(after.x, 4);
  assert.ok(after.finished);
  assert.equal(Number(after.row[1]), 0);
  assert.equal(Number(after.row[3]), 0);
  assert.equal((await steps(60)).x, 4);
  await load('11.2.11', {vMag: -4});
  assert.equal((await steps(60)).x, -4);
  pass('B05', [before.row, after.row]);
  await load('9.2.1-kumpas');
  await page.locator('.preset-chip').first().click();
  const coarse = await read();
  const fine = await load('9.2.1-kumpas', {...coarse.values, precision: '0.02'});
  assert.deepEqual([coarse.row[4], fine.row[4]].map(Number), [12.35, 12.36]);
  // The precision comparison is in the instrument guide, separate from the recorded script.
  assert.match(fine.guide.join(' '), /mutlak fark/);
  pass('B06', [coarse.row, fine.row]);
  await load('11.3.5-destek');
  const water = await preset('Hava → Su');
  assert.equal(water.values.n2, 1.33);
  pass('B07', water.row);
  const stacked = await load('12.1.2', {x1: 4.5, x2: 4.5});
  const separate = await load('12.1.2', {x1: 3, x2: 4.5});
  assert.ok(stacked.handles.m1_pos[1] > stacked.handles.m2_pos[1]);
  assert.ok(separate.handles.m1_pos[0] < separate.handles.m2_pos[0]);
  assert.deepEqual(stacked.row.slice(-2).map(Number), [80, 160]);
  pass('B08', stacked.handles);
  await load('11.1.10-kepler');
  const orbit = await edit('semiMajorAU', 4);
  assert.equal(Number(orbit.row[2]), 8);
  pass('B18', orbit.row);

  for (const [id, code, question, check] of [
    ['B19', '9.4.3-destek', /su ve demir/, async () => {
      const r = await load('9.4.3-destek', {material: 'iron'});
      assert.ok(Number(r.row[3]) > Number(r.row[2]));
    }],
    ['B20', '9.2.6-destek', /30 m doğuya.*40 m kuzeye/, async () => {
      const r = await load('9.2.6-destek', {dx: 30, dy: 40});
      assert.deepEqual(r.row.slice(-2).map(Number), [70, 50]);
    }],
    ['B21', '9.4.6', /duvar kalınlığı/, async () => {
      const a = await load('9.4.6', {thickCm: 10});
      const b = await load('9.4.6', {thickCm: 20});
      assert.equal(Number(a.row.at(-1)), 2 * Number(b.row.at(-1)));
    }],
    ['B22', '10.1.1-destek', /4 m\/s.*8 m\/s/, async () => {
      for (const speed of [4, 8]) assert.equal((await load('10.1.1-destek', {speed})).values.speed, speed);
    }],
    ['B23', '12.1.2', /sağına.*tepki kuvveti/, async () => {
      const r = await load('12.1.2', {x1: 5.5, x2: 5.5});
      assert.ok(Number(r.row[4]) > Number(r.row[3]));
    }],
    ['B24', '9.2.1-kumpas', /kumpas ve mikrometre/, async () => {
      for (const tool of ['caliper', 'micrometer']) {
        assert.equal((await load('9.2.1-kumpas', {tool})).values.tool, tool);
      }
    }],
    ['B25', '10.3.4', /üç direnci seri ve paralel/, async () => {
      const a = await load('10.3.4', {conn: 'series'});
      const b = await load('10.3.4', {conn: 'parallel'});
      assert.ok(Number(a.row[2]) > Number(b.row[2]));
    }],
    ['B26', '10.3.4-destek', /iki direnci paralel/, async () => {
      const r = await load('10.3.4-destek', {conn: 'parallel', cells: 2, r1: 4, r2: 6});
      assert.deepEqual(r.row[4].split('/').map(Number), [3, 2]);
    }],
    ['B27', '11.2.11', /bobinin içinde hareketsiz/, async () => {
      await load('11.2.11');
      await preset('Durağan');
      const r = await steps(10);
      assert.equal(r.x, 0);
      assert.equal(Number(r.row[4]), 0);
    }],
    ['B28', '11.3.7', /giriş açıları/, async () => {
      const a = await load('11.3.7', {alphaIn: 5});
      const b = await load('11.3.7', {alphaIn: 60});
      assert.notEqual(a.row.at(-1), b.row.at(-1));
    }]
  ]) {
    assert.match(prompts['FİZ.' + code], question, id);
    await check();
    pass(id, code);
  }
  assert.deepEqual(errors, []);
  assert.equal(passed.size, 34);
  console.log('All 34 student regression cases passed.');
} finally {
  await browser.close();
}
