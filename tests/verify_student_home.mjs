import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { cataloguePrompt, studentQuestions } from '../src/core/student_questions.js';
import { ALL_SIMS } from '../src/sims/index.js';
import { createCatalogueMatcher } from '../src/core/catalogue.js';

for (const sim of ALL_SIMS) {
  const prompt = cataloguePrompt(sim);
  assert.match(prompt, /\?$/u, sim.code);
  assert.ok(prompt.length <= 112, sim.code);
}

for (const query of ['eğik atış', 'egik atis', 'tepe noktasında hız']) {
  assert.equal(ALL_SIMS.find(createCatalogueMatcher(query))?.code, 'FİZ.11.1.3-egik');
}
for (const query of ['snell yasası', 'cam hava lazer']) {
  assert.equal(ALL_SIMS.find(createCatalogueMatcher(query))?.code, studentQuestions[11].code);
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ serviceWorkers: 'block', reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  page.setDefaultTimeout(10000);
  const classic = new URL(process.env.SIM_TEST_URL || 'http://127.0.0.1:8080/');
  classic.searchParams.set('gorunum', 'klasik');
  await page.goto(classic.href);
  await page.waitForSelector('#startQuestion');
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.isVisible('.study-history'), false);
  for (const width of [320, 375, 390, 768, 1024, 1440]) {
    await page.setViewportSize({width, height: 844});
    const bounds = await page.locator('#startQuestion').boundingBox();
    assert.ok(bounds.y + bounds.height <= 844, 'First experiment off-screen at ' + width);
    assert.ok(await page.locator('.study-home').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    if (width < 760) {
      await page.click('.study-menu');
      assert.ok(await page.isVisible('#btnHeroSandbox'));
      await page.keyboard.press('Escape');
      assert.ok(!await page.isVisible('#studyNavigation'));
    }
  }
  await page.setViewportSize({width:390, height:844});
  await page.click('[data-ef-grade="9"]');
  await page.click('#btnHeroExplore');
  const launch = page.locator('.home-card-launch').first();
  await launch.waitFor();
  assert.ok((await launch.boundingBox()).y < 800);
  await page.click('#toggleStudyFilters');
  assert.ok(await page.isVisible('#studyFilters'));
  await page.click('[data-ef-grade="all"]');
  await page.fill('#homeSearch', 'eğik atış');
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.getAttribute('#homeSearch', 'aria-activedescendant'), 'study-option-0');
  await page.keyboard.press('Enter');
  assert.match(await page.innerText('#modeExperiment'), /Eğik/);
  assert.ok(!await page.isVisible('#modeStarter'));
  await page.keyboard.press('Escape');
  await page.fill('#homeSearch', '');
  for (const [grade, q] of Object.entries(studentQuestions)) {
    await page.click(`[data-ef-grade="${grade}"]`);
    assert.equal(await page.innerText('#questionTitle'), q.title);
    assert.equal(await page.innerText('#questionResult'), '');
    assert.equal(await page.locator('#homeGrid .home-card').count(), ALL_SIMS.filter(sim => String(sim.grade) === grade).length);
    const choices = page.locator('.study-choices button');
    await choices.nth((q.correct + 1) % q.choices.length).click();
    assert.ok((await page.innerText('#questionResult')).includes(q.choices[q.correct]));
    await choices.nth(q.correct).click();
    assert.match(await page.innerText('#questionResult'), /Doğru tahmin/);
    await page.click('#startQuestion');
    assert.equal(await page.innerText('#modeStarter'), q.step);
    await page.click('#modeChooser [data-choose="simulation"]');
    await page.waitForSelector('#homeView.hidden', { state:'attached' });
    const actual = await page.evaluate(keys => {
      const { activeSim, simState } = window.__appState__;
      return [activeSim.code, Object.fromEntries(keys.map(k => [k,simState[k]]))];
    }, Object.keys(q.values));
    assert.deepEqual(actual, [q.code,q.values]);
    await page.locator('#btnGoHome').evaluate(b => b.click());
    await page.waitForSelector('#tf7Hero');
    assert.ok(await page.isVisible('#btnHomeResumeSim'));
  }
  assert.deepEqual(errors, []);
  console.log('Student home passed for all four grades, search, keyboard, filters and simulation settings.');
} finally {
  await browser.close();
}
