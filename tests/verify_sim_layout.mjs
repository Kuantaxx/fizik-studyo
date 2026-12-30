// Run against a local build, optionally with ZIRVE_ENGINE=webkit.
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';

const engine = process.env.ZIRVE_ENGINE || 'chromium';
const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({channel:'chrome'});
const url = new URL('/10-sinif/elektrik/deney/seri-paralel-ve-birlesik-direncler',
  process.env.SIM_TEST_URL || 'http://127.0.0.1:8080/');
const mobile = [[390,844],[844,390],[568,320],[460,320],[320,480],[320,568],[650,510],[768,640],[768,1024]];
const desktop = [[1280,648],[1280,720],[1280,800],[1366,650],[1440,900]];
try {
  const page = await browser.newPage({viewport:{width:1280,height:648},reducedMotion:'reduce',serviceWorkers:'block'});
  page.setDefaultTimeout(6000);
  const open = async () => {
    await page.goto(url.href);
    await page.waitForFunction(() => window.__appState__?.activeSim && document.querySelector('#btnPrecisionGraphToggle'));
    await page.evaluate(() => document.fonts.ready);
  };
  const resize = async ([width,height]) => {
    await page.setViewportSize({width,height});
    await page.waitForFunction(() => document.body.classList.contains('inspector-closed') === (innerWidth <= 900));
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  const check = async mode => {
    const errors = await page.evaluate(mode => {
      const failures = [];
      const el = s => document.querySelector(s);
      const rect = s => el(s).getBoundingClientRect();
      function reachable(s) {
        const r = rect(s);
        const hit = document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        if (!r.width || !r.height || !el(s).contains(hit)) failures.push(s+' blocked');
      }
      for (const s of ['.app-topbar','.transport-bar']) {
        if (el(s).scrollWidth > el(s).clientWidth+1) failures.push(s+' overflow');
      }
      for (const s of ['#btnReopenControls','#btnPlayPause','#btnToggleControls']) reachable(s);
      const card = rect('#controlCard');
      const hud = rect('#telemetryHud');
      if (card.top < rect('.app-topbar').bottom-1 || card.bottom > innerHeight+1 || card.right > innerWidth+1 ||
          (hud.right > card.left+1 && hud.bottom > card.top+1)) failures.push('panel overlap');
      if (innerWidth <= 900 && card.bottom > rect('.transport-bar').top) failures.push('footer overlap');
      if (mode !== 'graph') reachable('#controlsList .ctrl-select');
      if (mode === 'desktop' && rect('#presetsRow').bottom > rect('#inspectorParamsSection').bottom+1) failures.push('presets clipped');
      if (mode !== 'controls') {
        const plot = rect('.graph-frame');
        if (plot.width < 150 || plot.height < 90 || plot.top < rect('.inspector-scroll').top-1 ||
            plot.bottom > rect('#safetySignsHud').top+1) failures.push('plot clipped '+JSON.stringify(plot));
      }
      return failures;
    }, mode);
    assert.deepEqual(errors,[],JSON.stringify(page.viewportSize())+' '+mode+' '+errors.join(', '));
  };
  const click = selector => page.locator(selector).click();
  await open();
  for (const size of desktop) {
    await resize(size);
    await check('desktop');
  }
  await click('#btnToggleControls');
  await click('#btnOpenGraph');
  await check('desktop');
  await resize(mobile[0]);
  await open(); // Cold start with the graph initially collapsed.
  for (const size of mobile) {
    await resize(size);
    await click('#btnReopenControls');
    await click('.inspector-tab-btn[data-inspector-tab=graph]');
    await check('graph');
    await click('.inspector-tab-btn[data-inspector-tab=controls]');
    await check('controls');
    await click('#btnToggleControls');
    await click('#btnOpenGraph');
    await check('graph');
    await click('#btnGraphParameters');
    await check('controls');
    await click('#btnToggleControls');
  }
  await click('#btnReopenControls');
  await click('.inspector-tab-btn[data-inspector-tab=graph]');
  await resize(desktop[0]);
  await check('desktop');
  await resize([1366,650]);
  await page.goto(new URL('/11-sinif/kuvvet-ve-hareket/deney/iki-boyutta-hareket-egik',url).href);
  await page.waitForFunction(() => window.__appState__?.activeSim && document.querySelector('#btnPrecisionGraphToggle'));
  const toggle = page.locator('#btnPrecisionGraphToggle');
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false', 'Long parameter list should take priority');
  await toggle.click();
  await click('#btnReset');
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true', 'Reset must preserve an opened graph');
  await page.locator('.graph-frame').waitFor({state:'visible'});
  console.log(engine,desktop.length + mobile.length,'simulation layouts, graph tabs and rotation passed.');
} finally {
  await browser.close();
}
