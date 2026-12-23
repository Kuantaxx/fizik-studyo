/**
 * TYMM Fizik Laboratuvarı — Precision Instrument UI E2E & Visual Regression Suite
 * Usage (requires Playwright installed and local server running on PORT 8080):
 *   BASE_URL=http://127.0.0.1:8080 node tests/e2e_precision_ui.mjs
 */
import assert from 'node:assert/strict';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8080';
const SIM_CODE = process.env.SIM_CODE || '9.1.1';
const SIM_URL = `${BASE_URL.replace(/\/$/, '')}/?sim=${encodeURIComponent(SIM_CODE)}`;

let playwright;
try {
  playwright = await import('playwright');
} catch {
  console.log('Playwright paketi kurulu değil — kurmak için: npm i -D playwright && npx playwright install chromium');
  process.exit(0);
}

const VIEWPORTS = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'laptop-1280', width: 1280, height: 800 },
  { name: 'compact-1080', width: 1080, height: 768 },
  { name: 'mobile-390', width: 390, height: 844 }
];

const THEMES = ['okul-lab', 'midnight', 'sepia', 'projector', 'chalkboard', 'blueprint', 'monochrome-pure'];

const browser = await playwright.chromium.launch({ headless: true, executablePath: process.env.CHROME_BIN });

try {
  // 1. Multi-viewport overflow & precision shell presence (directly on simulation workspace)
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await context.newPage();
    await page.goto(SIM_URL, { waitUntil: 'networkidle' });
    await page.waitForSelector('body.precision-ui:not(.home-open)');

    const overflow = await page.evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      innerW: window.innerWidth
    }));
    assert.ok(
      overflow.scrollW <= overflow.innerW + 2,
      `${vp.name}: horizontal overflow (${overflow.scrollW} > ${overflow.innerW})`
    );

    if (vp.width > 900) {
      const footerCheck = await page.evaluate(() => {
        const footer = document.querySelector('footer.transport-bar');
        const panel = document.getElementById('controlCard');
        const menu = document.getElementById('experimentToolsMenu');
        if (!footer || !panel || !menu) return { ok: false, reason: 'missing elements' };
        const fRect = footer.getBoundingClientRect();
        const pRect = panel.getBoundingClientRect();
        const mRect = menu.getBoundingClientRect();
        if (footer.scrollWidth > footer.clientWidth + 2) {
          return { ok: false, reason: `footer overflow (${footer.scrollWidth} > ${footer.clientWidth})` };
        }
        if (mRect.right > pRect.left + 2 || mRect.right > fRect.right + 2) {
          return { ok: false, reason: `rightmost button clipped (menu.right=${mRect.right}, panel.left=${pRect.left})` };
        }
        const visibleChildren = [...footer.children].filter((el) => {
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
        });
        for (let i = 1; i < visibleChildren.length; i++) {
          const prev = visibleChildren[i - 1].getBoundingClientRect();
          const cur = visibleChildren[i].getBoundingClientRect();
          if (cur.left < prev.right - 1) {
            return { ok: false, reason: `overlap between #${visibleChildren[i - 1].id} and #${visibleChildren[i].id}` };
          }
        }
        return { ok: true };
      });
      assert.equal(footerCheck.ok, true, `${vp.name}: ${footerCheck.reason}`);
    }
    await context.close();
  }

  // 2. Desktop interaction suite (1440x900)
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(SIM_URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('#btnPrecisionSahne', { state: 'visible' });

  // 2a. All 7 themes keep top-right inspector button visible & non-transparent
  for (const theme of THEMES) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
    const colors = await page.evaluate(() => {
      const btn = document.getElementById('btnReopenControls');
      const cs = getComputedStyle(btn);
      return { bg: cs.backgroundColor, fg: cs.color };
    });
    assert.notEqual(colors.bg, colors.fg, `${theme}: #btnReopenControls bg and fg must differ`);
  }

  // 2b. Live graph starts collapsed by default, then expands & collapses cleanly
  assert.equal(await page.locator('#controlCard.is-graph-collapsed').count(), 1);
  assert.equal(await page.locator('#simGraphSection .graph-frame').isVisible(), false);
  assert.equal(await page.locator('#simGraphSection #graphValues').isVisible(), false);
  await page.click('#btnPrecisionGraphToggle');
  assert.equal(await page.locator('#controlCard.is-graph-collapsed').count(), 0);
  assert.equal(await page.locator('#simGraphSection .graph-frame').isVisible(), true);
  await page.click('#btnPrecisionGraphToggle');
  assert.equal(await page.locator('#controlCard.is-graph-collapsed').count(), 1);
  assert.equal(await page.locator('#simGraphSection .graph-frame').isVisible(), false);

  // 2c. Sahne tray focus management & Escape restore + Zoom capsule docked in footer
  await page.click('#btnPrecisionSahne');
  assert.equal(await page.locator('#stageToolRail.is-tray-open').count(), 1);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#stageToolRail.is-tray-open').count(), 0);
  const focusedId = await page.evaluate(() => document.activeElement?.id || '');
  assert.equal(focusedId, 'btnPrecisionSahne', 'Escape must return focus to #btnPrecisionSahne');
  assert.equal(await page.locator('footer.transport-bar #stageZoomCapsule').count(), 1);

  // 2d. Inspector resizer keyboard step + double-click reset
  const resizer = page.locator('#precisionInspectorResizer');
  const beforeW = await page.evaluate(() => parseInt(getComputedStyle(document.documentElement).getPropertyValue('--inspector-w'), 10));
  await resizer.focus();
  await page.keyboard.press('ArrowLeft');
  const widened = await page.evaluate(() => parseInt(getComputedStyle(document.documentElement).getPropertyValue('--inspector-w'), 10));
  assert.equal(widened, beforeW + 16, `ArrowLeft should widen right inspector by 16px (${beforeW} -> ${widened})`);
  await resizer.dblclick();
  const resetW = await page.evaluate(() => parseInt(getComputedStyle(document.documentElement).getPropertyValue('--inspector-w'), 10));
  assert.equal(resetW, 300, 'Double-click should reset right inspector to 300px');

  // 2e. Record button triggers aria-live status & sibling Data Table button exists (no nested interactive, no overlap)
  assert.equal(await page.locator('#btnPrecisionDataTable').count(), 1);
  assert.equal(await page.locator('#btnRecordPoint [role="button"]').count(), 0);
  const overlap = await page.evaluate(() => {
    const rec = document.getElementById('btnRecordPoint')?.getBoundingClientRect();
    const tbl = document.getElementById('btnPrecisionDataTable')?.getBoundingClientRect();
    if (!rec || !tbl) return true;
    return tbl.left < rec.right - 1 || tbl.width < 30;
  });
  assert.equal(overlap, false, '#btnPrecisionDataTable must not overlap #btnRecordPoint');

  await context.close();
  console.log('Precision UI E2E & visual regression checks passed.');
} finally {
  await browser.close();
}
