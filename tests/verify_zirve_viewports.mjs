// Run with the project server active. Set ZIRVE_ENGINE=webkit for the Safari engine.
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { covers } from '../src/core/zirve/covers.js';

const site = new URL(process.env.SIM_TEST_URL || 'http://127.0.0.1:8080/');
const engine = process.env.ZIRVE_ENGINE || 'chromium';
const windows = [
  [1280,630],[1280,648],[1280,680],[1280,720],[1280,741],[1280,800],[1280,832],
  [1440,755],[1440,810],[1440,900],[1470,830],[1512,860],[1512,982],[1680,950],[1728,1117],[2560,1664],
  [320,568],[360,640],[375,667],[390,844],[414,896],[430,932],[480,800],[568,320],[667,375],
  [740,360],[812,375],[844,390],[852,393],[896,414],[932,430],[768,1024],[820,1180],[1024,1366],
  [1024,768],[1180,820],[1194,834],[1366,1024],[800,600],[900,640],[960,540],[1024,600],[1152,648],
  [1200,675],[1366,650],[1366,768],[1536,864],[1600,900],[1920,1080],[1920,900],[2560,1080],
  [2560,1440],[3840,2160],[800,800],[1024,900],[1120,832],[1180,980],[1180,700],[1280,560],[1280,600],
  [1400,700],[1440,680],[1500,730],[1920,800],[3440,1440],[320,480],[344,882],[412,915],[600,960],
  [720,1280],[760,760],[761,900],[911,720],[1024,853],[1112,834],[1121,640],[1160,680],[1536,720],
  [1280,1024],[1440,720],[1440,640],
];
const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ serviceWorkers: 'block', reducedMotion: 'reduce' });
  const issues = [];
  page.on('pageerror', e => issues.push(e.message));
  page.on('response', r => { if (r.status() >= 400) issues.push(r.url()); });
  page.setDefaultTimeout(12000);
  await page.goto(site.href);
  const home = page.locator('#homeShowcaseRoot');
  await home.locator('.stage .art img').waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const [width,height] of windows) {
    await page.setViewportSize({width,height});
    const problems = await home.evaluate(async (host, count) => {
      const root = host.shadowRoot;
      const get = selector => root.querySelector(selector);
      const rect = selector => get(selector).getBoundingClientRect();
      const slider = get('.gauge input');
      const viewport = host.parentElement;
      const results = [];
      for (let i = 1; i <= count; i++) {
        slider.value = String(i);
        slider.dispatchEvent(new Event('input', {bubbles:true}));
        for (let attempt = 0; attempt < 200 && Number(get('#num').textContent) !== i; attempt++)
          await new Promise(resolve => setTimeout(resolve, 10));
        const fail = reason => results.push([innerWidth, innerHeight, i, reason]);
        if (Number(get('#num').textContent) !== i) fail('stale cover');
        if (viewport.scrollWidth > viewport.clientWidth + 1) fail('horizontal overflow');
        if (innerWidth >= 761 && innerHeight >= 540 && viewport.scrollHeight > viewport.clientHeight + 1)
          fail('unit rail below fold');
        if (rect('.logo').right > rect('nav').left + 1 || rect('nav').right > rect('.tools').left + 1)
          fail('header collision');
        if (Math.max(rect('#start').bottom,rect('#next').bottom) > innerHeight + 1) fail('actions below fold');
        if (rect('.line-start').right > rect('.line-end').left + 1) fail('grade selector collision');
        for (const el of root.querySelectorAll('.answers button,#lead h1,.tile strong,.tile small,.eyebrow,.line button,.head button')) {
          const r = el.getBoundingClientRect();
          if (r.width && (r.left < -1 || r.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 2))
            fail(el.className || el.textContent);
        }
      }
      return results;
    }, covers.length);
    issues.push(...problems);
  }
  // Direct navigation must load both entry modules relative to the application base.
  await page.goto(new URL('10-sinif/elektrik/deney/seri-paralel-ve-birlesik-direncler', site).href);
  await page.waitForFunction(() => window.__appState__?.activeSim?.code === 'FİZ.10.3.4');
  for (const [width,height] of [[1280,648],[390,844],[844,390],[320,568],[768,1024],[901,640],[1024,720],[1440,900]]) {
    await page.setViewportSize({width,height});
    if (width > 900) await page.locator('#efToggleBtn').click();
    else {
      await page.locator('#experimentToolsMenu summary').click();
      await page.locator('#efCompactBtn').click();
    }
    for (const speaker of ['ekin', 'fiz']) {
      await page.locator('[data-ef-tab="' + speaker + '"]').click();
      await page.locator('#efBody img').evaluate(img => img.decode());
      assert.ok(await page.locator('#efCard').evaluate(el => {
        const r = el.getBoundingClientRect();
        return r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1
          && el.scrollWidth <= el.clientWidth + 1;
      }), [engine, width, height, speaker].join(' '));
    }
    await page.locator('#efCloseBtn').click();
  }
  assert.deepEqual(issues, []);
  console.log(engine, windows.length, 'viewports ×', covers.length, 'covers and both simulation companions passed.');
} finally {
  await browser.close();
}
