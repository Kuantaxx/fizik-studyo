// Run against the same local server as test:3d. Exercise the geometry after
// preset switches and at both control limits, including non-default machines.
import { chromium } from 'playwright';

const browser = await chromium.launch({
  ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' }),
  args: ['--enable-unsafe-swiftshader']
});
try {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  const url = new URL(process.env.SIM_TEST_URL || 'http://127.0.0.1:8080/');
  url.searchParams.set('sim', '9.2.6');
  await page.goto(url.href);
  await page.waitForFunction(() => window.__appState__?.activeSim);
  const result = await page.evaluate(async () => {
    const { LabViewport3D } = await import('/src/core/engine3d.js');
    const { exhibitStyle } = await import('/src/core/exhibit_style.js');
    const vp = new LabViewport3D(document.createElement('div'));
    if (!await vp.ensureReady()) throw Error('WebGL unavailable');
    const codes = [
      '9.1.1','9.2.6','9.2.7','9.3.7-zengin','9.4.1-genlesme','9.4.5',
      '10.1.3-fren','10.2.1-destek','10.4.6-doppler','11.1.10-kepler',
      '11.2.1-elektroskop','11.2.2-zengin','11.2.8-lorentz',
      '12.1.1-makineler','12.2.2-bhh','12.4.2-compton'
    ];
    let cases = 0;
    for (const code of codes) {
      const sim = window.__ALL_SIMS__.find(s => s.code === 'FİZ.' + code);
      if (!sim) throw Error('Missing simulation ' + code);
      const defaults = Object.fromEntries(sim.controls.map(c => [c.id, c.default]));
      const makeState = values => {
        const state = { t: 0, activeScreen: sim.screens?.[0]?.id, syncUI() {}, ...defaults, ...values };
        sim.init?.(state);
        return state;
      };
      vp.clear();
      vp.setExhibitStyle(exhibitStyle(sim));
      const rig = sim.setup3D(vp, makeState({}));
      const variants = [{}, ...(sim.presets || []).map(p => p.values)];
      for (const c of sim.controls) {
        if (c.type === 'select') {
          for (const option of c.options) variants.push({ [c.id]: option.value });
        } else if (Number.isFinite(c.min) && Number.isFinite(c.max)) {
          variants.push({ [c.id]: c.min }, { [c.id]: c.max });
        }
      }
      if (code === '12.1.1-makineler') {
        for (let ratio = 1.5; ratio <= 5; ratio += .5) variants.push({ machine: 'palanga', ratio });
      }
      for (const values of variants) {
        const state = makeState(values);
        for (let i = 0; i < 48 && !state.finished; i++) {
          state.t += 1/60;
          sim.update?.(state, 1/60);
        }
        const label = code + ' ' + JSON.stringify(values);
        const readings = () => JSON.stringify(sim.measure(state).metrics);
        const before = readings();
        sim.update3D(vp, rig, state, 0);
        if (before !== readings()) throw Error(label + ' changed measurements');
        vp.resize(640, 400);
        vp.render();
        if (vp.renderer.getContext().getError()) throw Error(label + ' WebGL error');
        let meshes = 0;
        vp.simRoot.traverseVisible(obj => {
          if (!obj.isMesh) return;
          meshes++;
          if (!obj.matrixWorld.elements.every(Number.isFinite)) throw Error(label + ' invalid transform');
        });
        if (!meshes) throw Error(label + ' empty scene');
        cases++;
      }
    }
    vp.clear();
    return { models: codes.length, cases };
  });
  console.log(result);
} finally {
  await browser.close();
}
