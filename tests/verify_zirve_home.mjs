// Run against the main application, including its native simulation and bookmark controls.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { ALL_SIMS } from '../src/sims/index.js';
import { guides } from '../src/core/zirve/guides.js';
import { covers } from '../src/core/zirve/covers.js';
import { coverPath, experimentPath, galleryRoute, linkedExperiment, unitPath } from '../src/core/zirve/routes.js';

const url = new URL(process.env.SIM_TEST_URL || 'http://127.0.0.1:8080/');
const scenes = covers.map(([art, id]) => ({ art, ...ALL_SIMS.find(s => s.code === 'FİZ.' + id) }));
const wheel = '/9-sinif/kuvvet-ve-hareket';
assert.equal(coverPath(scenes[1]), wheel);
assert.equal(unitPath(scenes[2]), '/9-sinif/akiskanlar/deneyler');
assert.equal(coverPath(scenes.at(-1)), '/12-sinif/madde-ve-dogasi');
for (const [i, scene] of scenes.entries()) {
  for (const unit of [true, false]) {
    const path = unit ? unitPath(scene) : coverPath(scene);
    assert.deepEqual(galleryRoute(new URL(path, url), scenes), { index: i, unit });
    const old = (unit ? '?unite=' : '?s=') + scene.art;
    assert.deepEqual(galleryRoute(new URL(old, url), scenes), { index: i, unit, migrate: true });
  }
}
for (const sim of ALL_SIMS) {
  const path = experimentPath(sim);
  assert.match(path, /^\/(9|10|11|12)-sinif\/[a-z0-9-]+\/deney\/[a-z0-9-]+$/);
  assert.equal(linkedExperiment(path, ALL_SIMS)?.code, sim.code);
}
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
    viewport: { width: 1440, height: 920 },
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.setDefaultTimeout(10000);
  await page.goto(url.href);
  const home = page.locator('#homeShowcaseRoot');
  const click = (selector) => home.locator(selector).first().click();
  await home.locator('#unit-open').waitFor();
  assert.equal(await home.locator('.logo').innerText(), 'Fizik Atlası');
  assert.deepEqual(await home.locator('[data-level]').allInnerTexts(), [
    '9. sınıf',
    '10. sınıf',
    '11. sınıf',
    '12. sınıf',
  ]);
  assert.equal(await home.locator('#total').innerText(), String(ALL_SIMS.length));
  assert.deepEqual(Object.keys(guides).sort(), ALL_SIMS.map((s) => s.code).sort());
  for (const sim of ALL_SIMS) {
    const { screen } = guides[sim.code];
    if (screen)
      assert.ok(
        sim.screens.some((item) => item.id === screen),
        sim.code,
      );
  }
  assert.equal(await home.locator('.stage #note, .stage .point').count(), 0);
  await click('.speaker .portrait');
  await home.locator('#library[open] .guides').waitFor();
  await page.keyboard.press('Escape');
  await click('.partner');
  assert.equal(await home.locator('.speaker img').getAttribute('src'), 'assets/fiz-question.webp');
  await click('.speaker .portrait');
  assert.equal(await home.locator('.prediction').getAttribute('data-response'), 'question');
  await page.setViewportSize({ width: 1280, height: 648 });
  for (const [index, [art, , , , prediction, task]] of covers.entries()) {
    if (index) await click('#next');
    await home.locator('.stage[data-image="' + art + '"]').waitFor();
    assert.equal(await home.locator('#classes span').textContent(), scenes[index].grade + '. sınıf');
    const overflow = await home.evaluate((el) => el.parentElement.scrollHeight - el.parentElement.clientHeight);
    assert.ok(overflow <= 1, art + ' overflows the laptop window by ' + overflow);
    const line = home.locator('.speaker p:visible');
    const answers = home.locator('.answers [data-choice]');
    assert.equal(await line.textContent(), prediction.question);
    assert.deepEqual(await answers.allTextContents(), prediction.choices);
    assert.equal(await home.locator('.answers [aria-pressed=true]').count(), 0);
    await click('.partner');
    assert.equal(await line.textContent(), prediction.hint);
    await click('.partner');
    assert.equal(await line.textContent(), prediction.question);
    await answers.nth(1 - prediction.correct).click();
    assert.equal(await line.textContent(), prediction.retry);
    await answers.nth(prediction.correct).press('Enter');
    assert.equal(await line.textContent(), prediction.explanation);
    assert.equal(await answers.nth(prediction.correct).getAttribute('aria-pressed'), 'true');
    assert.equal(await home.locator('.speaker img').getAttribute('src'), 'assets/fiz-portrait.webp');
    await click('.partner');
    assert.ok((await home.locator('#library .guides').innerText()).includes(task));
    await click('.guides .yellow');
    await home.locator('#brief[open]').waitFor();
    const { code, title } = scenes[index];
    assert.equal(await home.locator('#briefTitle').textContent(), guides[code].title || title);
    await page.keyboard.press('Escape');
    await home.locator('dialog[open]').waitFor({ state: 'hidden' });
  }
  await click('#next');
  await home.locator('.stage[data-image=scope]').waitFor();
  await page.setViewportSize({ width: 1440, height: 920 });
  await click('#next');
  await page.waitForURL(new URL(wheel, url).href);
  await click('#unit-open');
  await page.waitForURL(new URL(wheel + '/deneyler', url).href);
  await page.goBack();
  await home.locator('.stage[data-image=wheel]').waitFor();
  await page.goto(new URL('#' + wheel + '/deneyler', url).href);
  await home.locator('#banner .wheel').waitFor();
  assert.equal(page.url(), new URL(wheel + '/deneyler', url).href);
  await page.reload();
  await home.locator('#banner .wheel').waitFor();
  await page.goto(new URL('?unite=wheel', url).href);
  await home.locator('#banner .wheel').waitFor();
  assert.equal(page.url(), new URL(wheel + '/deneyler', url).href);
  await click('#return');
  await home.locator('.stage[data-image=wheel]').waitFor();
  assert.equal(page.url(), new URL(wheel, url).href);
  await page.goto(new URL('?s=wheel', url).href);
  await home.locator('.stage[data-image=wheel]').waitFor();
  assert.equal(page.url(), new URL(wheel, url).href);
  await page.reload();
  await home.locator('.stage[data-image=wheel]').waitFor();
  await click('[data-covers]');
  assert.equal(await home.locator('[data-unit]').count(), covers.length);
  await click('[data-unit="0"]');
  const seen = new Set();
  let stepCount = 0;
  for (const [index, [art, id]] of covers.entries()) {
    if (index) await click('[data-dir="1"]');
    await home.locator('#banner .' + art).waitFor();
    const featured = ALL_SIMS.find((s) => s.code === 'FİZ.' + id);
    const unitSims = ALL_SIMS.filter((s) => s.grade === featured.grade && s.theme === featured.theme);
    const expected = [
      ...unitSims.filter((s) => !s.supplementary),
      ...unitSims.filter((s) => s.supplementary && s.support),
      ...unitSims.filter((s) => s.supplementary && s.deepening),
      ...unitSims.filter((s) => s.supplementary && s.enrichment),
    ];
    assert.equal(expected.length, unitSims.length);
    const headings = await home.locator('#grid .track-heading').allTextContents();
    const expectedHeadings = [];

    const cards = home.locator('#grid .study-open');
    const ids = await cards.evaluateAll((cards) => cards.map((card) => card.dataset.play));
    assert.deepEqual(
      ids,
      expected.map((s) => s.code),
    );
    await home.locator('#grid img').evaluateAll((imgs) => Promise.all(imgs.map((img) => img.decode())));
    for (const [key, tag] of [
      ['support', 'Destekleme'],
      ['deepening', 'Derinleşme'],
      ['enrichment', 'Zenginleştirme'],
    ]) {
      const extras = expected.filter((s) => s.supplementary && s[key]);
      if (extras.length) expectedHeadings.push(tag + extras.length + ' deney');
      await home.locator('#kind').selectOption(tag);
      assert.deepEqual(await cards.evaluateAll((items) => items.map((el) => el.dataset.play)),
        expected.filter((s) => s[key]).map((s) => s.code));
      assert.ok((await home.locator('#grid .route').allTextContents()).every((label) => label === tag));
    }
    assert.deepEqual(headings, expectedHeadings);
    await home.locator('#kind').selectOption('');
    const instructions = await cards.evaluateAll(async (buttons) => {
      const root = buttons[0].getRootNode();
      const brief = root.querySelector('#brief');
      const rows = [];
      for (const button of buttons) {
        button.click();
        if (!brief.open) throw Error('Missing guide ' + button.dataset.play);
        const steps = brief.querySelector('#modeSteps');
        const background = brief.querySelector('#modeBackground');
        if (background.open) throw Error('Expanded guide ' + button.dataset.play);
        rows.push([brief.querySelector('h2').textContent, steps.children.length]);
        const sim = window.__ALL_SIMS__.find((s) => s.code === button.dataset.play);
        window.__selectSimulation__(sim);
        const classic = document.querySelector('#modeChooser');
        if (!classic.open || steps.innerHTML !== classic.querySelector('#modeSteps').innerHTML ||
            background.outerHTML !== classic.querySelector('#modeBackground').outerHTML) {
          throw Error('Guide differs from classic catalogue ' + sim.code);
        }
        classic.close();
        const closed = new Promise((resolve) => brief.addEventListener('close', resolve, { once: true }));
        brief.close('cancel');
        await closed;
      }
      return rows;
    });
    assert.deepEqual(
      instructions,
      expected.map((s) => [guides[s.code].title || s.title, s.steps.length]),
    );
    for (const [, count] of instructions) stepCount += count;
    ids.forEach((id) => seen.add(id));
    await click('#grid [data-play="' + featured.code + '"]');
    await click('#brief .yellow');
    await page.locator('#homeView.hidden').waitFor({ state: 'attached' });
    assert.deepEqual(
      await page.evaluate(() => [window.__appState__.activeSim.code, window.__appState__.viewMode]),
      [featured.code, '2d'],
    );
    if (index === 0) {
      await page.locator('#efToggleBtn').click();
      assert.equal(await page.locator('#efBody .ef-msg').textContent(), covers[0][4].question);
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.locator('#efBody .ef-msg').textContent(), covers[0][4].hint);
      await page.keyboard.press('Escape');
      await page.locator('#efCard').waitFor({ state: 'hidden' });
      assert.equal(await page.locator('#efToggleBtn:focus').count(), 1);
    }
    if (guides[featured.code].screen) {
      assert.equal(
        await page.evaluate(() => window.__appState__.simState.activeScreen),
        guides[featured.code].screen,
      );
    }
    await page.locator('#btnGoHome').click();
    await home.locator('#banner .' + art).waitFor();
    assert.equal(page.url(), new URL(unitPath(featured), url).href);
  }
  assert.equal(seen.size, ALL_SIMS.length);
  // A cancelled switch must preserve the existing workspace and the unit return route.
  await click('#grid .study-open');
  await click('#brief .yellow');
  await page.locator('#homeView.hidden').waitFor({state: 'attached'});
  const switcher = page.locator('#zirveSwitcher');
  const switchButton = page.locator('#btnOpenCatalog');
  const activeCode = () => page.evaluate(() => window.__appState__.activeSim.code);
  const previous = await activeCode();
  const unit = covers.at(-1)[0];
  await page.evaluate(() => { window.testPreviousState = window.__appState__.simState; });
  await switchButton.click();
  await switcher.locator('#library[open]').waitFor();
  assert.equal(await page.locator('#catalogDrawer').isVisible(), false);
  assert.equal(await switcher.locator('[aria-current="true"]').getAttribute('data-play'), previous);
  const scope = switcher.locator('[aria-label="Program ve deney türü"]');
  for (const [label, key] of [['Destekleme', 'support'], ['Derinleşme', 'deepening'], ['Zenginleştirme', 'enrichment']]) {
    await scope.selectOption(label);
    assert.equal(await switcher.locator('[data-play]').count(), ALL_SIMS.filter((s) => s[key]).length);
  }
  await scope.selectOption('');
  await switcher.locator('input[type=search]').fill('kumpas');
  await switcher.locator('[data-play="FİZ.9.2.1-kumpas"]').click();
  await switcher.locator('#brief[open]').waitFor();
  assert.ok((await switcher.locator('#brief').boundingBox()).width > 700);
  assert.equal(await switcher.locator('#brief .route').innerText(), 'Derinleşme');
  await switcher.locator('#brief input').check();
  await page.keyboard.press('Escape');
  await switcher.locator('#brief[open]').waitFor({state: 'detached'});
  assert.equal(await switcher.locator('input[type=search]').inputValue(), 'kumpas');
  await page.keyboard.press('Escape');
  await page.locator('#btnOpenCatalog[aria-expanded="false"]').waitFor();
  assert.ok(await page.evaluate(() => window.testPreviousState === window.__appState__.simState));
  await switchButton.click();
  await switcher.locator('[aria-label="Sınıf"]').selectOption('9');
  await switcher.locator('[aria-label="Ünite"]').selectOption({label: 'Kuvvet ve Hareket'});
  await switcher.locator('[data-play="FİZ.9.2.1-kumpas"]').click();
  await switcher.locator('#brief .yellow').click();
  await page.waitForFunction(() => window.__appState__.activeSim.code === 'FİZ.9.2.1-kumpas');
  assert.equal(await page.locator('#activeCodePill').innerText(), 'Derinleşme');
  for (const [button, code] of [['Next', 'FİZ.9.2.2'], ['Prev', 'FİZ.9.2.1-kumpas']]) {
    await page.locator('#btnTop' + button + 'Sim').click();
    await switcher.locator('#brief[open]').waitFor();
    assert.equal(await page.locator('#modeChooser').isVisible(), false);
    await switcher.locator('#brief .yellow').click();
    await page.waitForFunction((code) => window.__appState__.activeSim.code === code, code);
    assert.equal(page.url(), new URL(experimentPath(ALL_SIMS.find(s => s.code === code)), url).href);
  }
  await page.locator('#btnGoHome').click();
  await home.locator('#banner .' + unit).waitFor();
  await click('#grid .remember');
  assert.equal((await page.evaluate(() => window.__appState__.lessonPlan)).length, 1);
  await click('#only');
  assert.equal(await home.locator('.study').count(), 1);
  await click('#return');
  await home.locator('#landing').waitFor();
  await click('[data-all]');
  await home.locator('#library input').fill('egik atis');
  assert.equal(
    await home.locator('#library [data-play]').first().getAttribute('data-play'),
    'FİZ.11.1.3-egik',
  );
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 390, height: 844 });
  await click('#classes');
  await page.keyboard.press('End');
  assert.equal(await home.locator('[data-g="12"]').getAttribute('aria-pressed'), 'true');
  await page.keyboard.press('Escape');
  assert.equal(await home.locator('#classes:focus').count(), 1);
  await click('#hamb');
  await click('[data-m="0"]');
  await click('[data-g="11"]');
  await click('[data-u="2"]');
  await click('.inspect');
  await click('#viewer .yellow');
  await click('#brief summary');
  await home.locator('#brief #modeGoal').waitFor();
  assert.ok(await home.locator('#brief').evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth));
  await home.locator('#brief input').check();
  await click('#brief .yellow');
  await page.waitForSelector('#homeView.hidden', { state: 'attached' });
  await page.locator('#experimentToolsMenu summary').click();
  await page.locator('#efCompactBtn').click();
  await page.locator('#efFizTab').click();
  assert.ok(await page.locator('#efCard').evaluate(el => el.getBoundingClientRect().right <= innerWidth && el.scrollWidth <= el.clientWidth));
  await page.locator('#efCloseBtn').click();
  await page.goBack();
  await home.locator('#banner .light').waitFor();
  await page.goto(new URL('?sim=FİZ.11.3.8&view=2d', url).href);
  await switchButton.click();
  await switcher.locator('[aria-current="true"]').waitFor();
  assert.equal(await switcher.locator('[aria-current="true"]').getAttribute('data-play'), 'FİZ.11.3.8');
  await switcher.locator('input[type=search]').fill('süper iletken');
  await switcher.locator('[data-play="FİZ.12.4.5"]').click();
  // The preference survives navigation, including a switch from a direct URL.
  await page.waitForFunction(() => window.__appState__.activeSim.code === 'FİZ.12.4.5');
  assert.equal(await switcher.locator('#brief[open]').count(), 0);
  await page.locator('#btnQuickGuide').click();
  assert.equal(await page.locator('#guideOnLaunch').isChecked(), false);
  await page.locator('#guideOnLaunch').check();
  await page.locator('#btnCloseGuide').click();
  await page.locator('#btnGoHome').click();
  await home.locator('#landing').waitFor();
  await page.setViewportSize({ width: 1440, height: 920 });
  await click('[data-explore]');
  assert.equal(await home.locator('#library .guide-preference input').isChecked(), true);
  await page.keyboard.press('Escape');
  await click('#start');
  await home.locator('#brief[open]').waitFor();
  const direct = new URL(wheel + '/deney/kumpas-ve-mikrometre', url);
  await page.goto('about:blank');
  await page.goto(direct.href);
  const waitForCaliper = async () => {
    await page.waitForURL(direct.href);
    await page.locator('#homeView.hidden').waitFor({ state: 'attached' });
    await page.waitForFunction(() => window.__appState__?.activeSim?.code === 'FİZ.9.2.1-kumpas');
  };
  await waitForCaliper();
  await page.locator('#btnGoHome').click();
  await home.locator('#unit-open').waitFor();
  assert.equal(page.url(), url.href);
  await click('[data-scene="1"]');
  await home.locator('#kind').selectOption('Derinleşme');
  await home.locator('#within').fill('kumpas');
  await click('#grid [data-play="FİZ.9.2.1-kumpas"]');
  await click('#brief .yellow');
  await waitForCaliper();
  assert.equal(page.url(), direct.href);
  await page.reload();
  await waitForCaliper();
  await page.locator('#btnGoHome').click();
  await home.locator('#banner .wheel').waitFor();
  assert.equal(page.url(), new URL(wheel + '/deneyler', url).href);
  assert.equal(await home.locator('#kind').inputValue(), 'Derinleşme');
  assert.equal(await home.locator('#within').inputValue(), 'kumpas');
  assert.equal(await home.locator('#grid .study').count(), 1);
  assert.equal(await home.evaluate(el => el.shadowRoot.activeElement?.dataset.play), 'FİZ.9.2.1-kumpas');
  await page.goForward();
  await waitForCaliper();
  await page.locator('#homeView.hidden').waitFor({ state: 'attached' });
  assert.equal(page.url(), direct.href);
  await page.goto(new URL('?sim=10.3.4', url).href);
  await page.waitForFunction(() => window.__appState__?.activeSim?.code === 'FİZ.10.3.4');
  await page.locator('#btnRelatedExperiments').click();
  const related = switcher.locator('.related-rows');
  await related.waitFor();
  assert.deepEqual(await related.locator('h3').allTextContents(), ['Destekleme', 'Derinleşme', 'Zenginleştirme']);
  assert.deepEqual((await related.locator('[data-play]').evaluateAll(items => items.map(el => el.dataset.play))).sort(),
    ALL_SIMS.filter(s => s.supplementary && s.outcomeCode === 'FİZ.10.3.4').map(s => s.code).sort());
  await related.locator('[data-play="FİZ.10.3.4-olcum"]').click();
  await switcher.locator('#brief .yellow').click();
  await page.waitForFunction(() => window.__appState__.activeSim.code === 'FİZ.10.3.4-olcum');
  await page.locator('#btnRelatedExperiments').click();
  await related.locator('[data-play="FİZ.10.3.4"]').waitFor();
  await page.keyboard.press('Escape');
  await page.goto(new URL('?sim=9.2.4', url).href);
  await page.waitForFunction(() => window.__appState__?.activeSim?.code === 'FİZ.9.2.4');
  await page.click('#btnRecordPoint');
  await page.click('#btnPrecisionDataTable');
  assert.equal(await page.isVisible('#bookReflection'), false);
  await page.click('#btnCloseInquiry');
  await page.locator('#controlsList input[type=range]').first().press('ArrowRight');
  await page.click('#btnRecordPoint');
  await page.click('#btnPrecisionDataTable');
  await page.locator('#bookReflection').waitFor();
  assert.ok((await page.innerText('#bookCompare')).includes('→'));
  await page.fill('#bookObservation', 'İki ölçümümü karşılaştırdım.');
  await page.reload();
  await page.waitForFunction(() => window.__appState__?.activeSim?.code === 'FİZ.9.2.4');
  await page.click('#btnPrecisionDataTable');
  assert.equal(await page.inputValue('#bookObservation'), 'İki ölçümümü karşılaştırdım.');
  await page.click('#btnClearData');
  assert.equal(await page.isVisible('#bookReflection'), false);
  assert.deepEqual(errors, []);
  console.log(
    'Zirve home passed',
    seen.size,
    'guides and photos,',
    stepCount,
    'steps matching the classic catalogue,',
    covers.length,
    'native 2D launches, search, tags, bookmarks, toolbar switching and mobile navigation.',
  );
} finally {
  await browser.close();
}
