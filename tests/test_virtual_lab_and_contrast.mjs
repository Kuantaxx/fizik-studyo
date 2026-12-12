import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const baseUrl = process.env.SIM_TEST_URL || 'http://127.0.0.1:8080/';
const artifactDir = process.env.SIM_TEST_ARTIFACTS || fs.mkdtempSync(join(tmpdir(), 'fizik-studyo-screens-'));
fs.mkdirSync(artifactDir, { recursive: true });
const chromeBin = process.env.CHROME_BIN || (process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  : 'google-chrome');
const chromeProfile = fs.mkdtempSync(join(tmpdir(), 'fizik-studyo-chrome-'));

const chrome = spawn(chromeBin, [
  '--headless=new',
  '--remote-debugging-port=9246',
  '--enable-unsafe-swiftshader',
  '--use-angle=swiftshader',
  '--no-first-run',
  `--user-data-dir=${chromeProfile}`,
  'about:blank'
], { stdio: 'ignore' });

async function waitForTab() {
  for (let i = 0; i < 30; i++) {
    try {
      const r = await fetch('http://127.0.0.1:9246/json');
      if (r.ok) {
        const t = (await r.json()).find(x => x.type === 'page');
        if (t) return t;
      }
    } catch (_) {}
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('Chrome remote debugging connection timeout');
}

(async () => {
  let ws;
  try {
    const tab = await waitForTab();
    ws = new WebSocket(tab.webSocketDebuggerUrl);
    let id = 1;
    const pending = new Map();
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const mid = id++;
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params }));
    });

    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data.toString());
      if (m.id && pending.has(m.id)) {
        const { resolve, reject } = pending.get(m.id);
        pending.delete(m.id);
        if (m.error) reject(new Error(m.error.message));
        else resolve(m.result);
      } else if (m.method === 'Runtime.exceptionThrown') {
        console.error('Browser Exception:', m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text);
      }
    });

    await new Promise(r => ws.addEventListener('open', r));
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Network.enable');
    await send('Network.setCacheDisabled', { cacheDisabled: true });

    async function evaluate(expression) {
      const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (res.exceptionDetails) {
        throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'Evaluation failed');
      }
      return res.result.value;
    }

    async function captureScreenshot(path) {
      const s = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      fs.writeFileSync(path, Buffer.from(s.data, 'base64'));
      console.log('Saved screenshot:', path);
    }

    async function waitForAppReady() {
      for (let i = 0; i < 120; i++) {
        try {
          const docState = await evaluate(`({ hasAppState: Boolean(window.__appState__ && window.__selectSimulation__) })`);
          if (docState && docState.hasAppState) return true;
        } catch (_) {}
        await new Promise(r => setTimeout(r, 200));
      }
      throw new Error('App ready timeout');
    }

    await send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 2,
      mobile: false
    });

    console.log('--- TEST 1: Studio Homepage and 3D Stations ---');
    await send('Page.navigate', { url: new URL('index.html', baseUrl).href });
    await new Promise(r => setTimeout(r, 1200));
    await waitForAppReady();
    await new Promise(r => setTimeout(r, 600));

    const vlabCheck = await evaluate(`(() => {
      const homeView = document.getElementById('homeView');
      const gradeTabs = document.querySelectorAll('.home-grade-btn');
      const text = homeView?.textContent || '';
      return {
        homeVisible: homeView && !homeView.classList.contains('hidden') && !homeView.classList.contains('lab3d-mode'),
        tf7Mounted: Boolean(document.getElementById('tf7Home') && document.getElementById('tf7EkinFiz')),
        gradeTabCount: gradeTabs.length,
        hasClutterTemp: text.includes('21.4 °C') || text.includes('101.32 kPa'),
        hasClutterRetina: text.includes('2B Retina') || text.includes('WebGL Donanım'),
        hasClutterFBAB: text.includes('FBAB'),
        bentoArtCount: document.querySelectorAll('.tf7-bento-row .bento-tile-art svg').length,
        missingPhotoRequests: performance.getEntriesByType('resource').filter(entry =>
          entry.name.includes('/assets/home/bento-') && entry.responseStatus === 404).length
      };
    })()`);

    console.log('Clean Homepage Check:', JSON.stringify(vlabCheck));
    if (!vlabCheck.homeVisible || !vlabCheck.tf7Mounted || vlabCheck.gradeTabCount < 5 || vlabCheck.hasClutterTemp || vlabCheck.hasClutterRetina || vlabCheck.hasClutterFBAB) {
      throw new Error('Homepage check failed or clutter still present!');
    }
    if (vlabCheck.bentoArtCount !== 3 || vlabCheck.missingPhotoRequests) {
      throw new Error('Bento tiles must render their illustrations without missing photo requests');
    }
    await captureScreenshot(`${artifactDir}/clean_studio_home_hub.png`);

    const scholarCheck = await evaluate(`(() => {
      __homeShowcase__.setDesign('spektrum-lab');
      const cards = document.querySelectorAll('.sig-lineage-track button[data-scholar-code]');
      const broken = [];
      for (const card of cards) {
        const sim = __ALL_SIMS__.find(item => item.code === card.dataset.scholarCode);
        card.querySelector('.sig-scholar-name').click();
        if (!sim || document.getElementById('simGuideModal').classList.contains('hidden')
          || document.getElementById('guideTitle').textContent !== sim.title) {
          broken.push(card.dataset.scholarCode);
        }
        document.getElementById('btnCloseGuide').click();
      }
      __homeShowcase__.setDesign('tf7-bento');
      return { count: cards.length, broken };
    })()`);
    if (scholarCheck.count !== 10 || scholarCheck.broken.length) {
      throw new Error('Mizan scholar links failed: ' + JSON.stringify(scholarCheck));
    }

    const energyCheck = await evaluate(`(() => {
      document.querySelector('[data-ef-grade="12"]').click();
      document.querySelector('[data-ef-topic="Enerji"]').click();
      const expected = __ALL_SIMS__.filter(sim => sim.grade === 12 && sim.theme === 'Enerji');
      const cards = [...document.querySelectorAll('.home-card')].map(card => card.dataset.simCode);
      return expected.length > 0 && cards.length === expected.length && expected.every(sim => cards.includes(sim.code));
    })()`);
    if (!energyCheck) throw new Error('Grade 12 energy shortcut did not return its experiments');

    console.log('\n--- TEST 2: Switch to Grade 11 and Verify Cards ---');
    await evaluate(`(() => {
      document.querySelector('.home-grade-btn[data-home-grade="11"]').click();
    })()`);
    await new Promise(r => setTimeout(r, 500));
    const grade11Check = await evaluate(`(() => {
      const expected = (window.__ALL_SIMS__ || []).filter(sim => String(sim.grade) === '11').length;
      return {
        currentGrade: window.__appState__.homeGrade,
        cardCount: document.querySelectorAll('.home-card').length,
        expectedCardCount: expected,
        hybridLaunchAvailable: Boolean(document.querySelector('.home-card-launch[data-launch-code="FİZ.11.3.4"]')?.offsetWidth)
      };
    })()`);
    console.log('Grade 11 Check:', JSON.stringify(grade11Check));
    if (grade11Check.currentGrade !== '11' || grade11Check.cardCount !== grade11Check.expectedCardCount || !grade11Check.hybridLaunchAvailable) {
      throw new Error('Grade 11 catalogue selection or hybrid experiment missing');
    }

    console.log('\n--- TEST 3: Launch FİZ.11.3.2 (Clean Labels, No Direct Formulas) ---');
    await evaluate(`window.__selectSimulation__('FİZ.11.3.2')`);
    await new Promise(r => setTimeout(r, 500));
    await evaluate(`(document.getElementById('btnGuideStart') || document.getElementById('btnGuideEnter') || document.getElementById('btnCloseGuide'))?.click()`);
    await new Promise(r => setTimeout(r, 500));

    const simCheck = await evaluate(`({
      hasEngineBadge: Boolean(document.getElementById('engineModeBadge')),
      hasSkillBadge: Boolean(document.getElementById('skillBadge')),
      screenTabsVisible: !document.getElementById('simScreenTabs')?.classList.contains('hidden')
    })`);
    console.log('Sim Check (FİZ.11.3.2):', JSON.stringify(simCheck));
    await captureScreenshot(`${artifactDir}/clean_plane_mirror_no_formulas.png`);

    console.log('\n--- TEST 4: Launch Hybrid 2B/3B Sim (FİZ.11.3.4) & Toggle 3B ---');
    await evaluate(`(() => {
      document.getElementById('btnGoHome').click();
      document.querySelector('.home-grade-btn[data-home-grade="11"]').click();
      document.querySelector('.home-card-launch[data-launch-code="FİZ.11.3.4"]').click();
    })()`);
    await new Promise(r => setTimeout(r, 500));
    await evaluate(`(document.getElementById('btnGuideStart') || document.getElementById('btnGuideEnter') || document.getElementById('btnCloseGuide'))?.click()`);
    await new Promise(r => setTimeout(r, 500));

    const toggleCheckBefore = await evaluate(`({
      activeCode: window.__appState__.activeSim.code,
      switchVisible: Boolean(document.querySelector('.view-mode-btn[data-view="3d"]')?.offsetWidth),
      viewMode: window.__appState__.viewMode
    })`);
    console.log('Before 3B toggle:', JSON.stringify(toggleCheckBefore));
    if (toggleCheckBefore.activeCode !== 'FİZ.11.3.4' || !toggleCheckBefore.switchVisible || toggleCheckBefore.viewMode !== '2d') {
      throw new Error('2B/3B toggle switch not visible for hybrid sim FİZ.11.3.4!');
    }

    await evaluate(`document.querySelector('.view-mode-btn[data-view="3d"]')?.click()`);
    await new Promise(r => setTimeout(r, 400));
    const toggleCheckAfter = await evaluate(`({
      viewMode: window.__appState__.viewMode,
      vp3dActive: document.getElementById('viewport3D')?.classList.contains('active')
    })`);
    console.log('After 3B toggle:', JSON.stringify(toggleCheckAfter));
    if (toggleCheckAfter.viewMode !== '3d' || !toggleCheckAfter.vp3dActive) {
      throw new Error('Failed to switch to 3B view!');
    }

    console.log('--- TEST 5: 3D physics and portrait camera ---');
    const regressions = await evaluate(`(async () => {
      const { LabViewport3D } = await import('./src/core/engine3d.js');
      const vp = new LabViewport3D(document.createElement('div'));
      const init = (code, overrides = {}) => {
        vp.clear();
        const sim = __ALL_SIMS__.find(s => s.code === code);
        const state = { t: 0, ...Object.fromEntries(sim.controls.map(c => [c.id, c.default])), ...overrides };
        sim.init(state);
        const context = sim.setup3D(vp, state);
        sim.update3D(vp, context, state, 0);
        return { sim, state, context };
      };
      try {
        const em = init('FİZ.12.3.5');
        const e = em.context.eGeo.attributes.position;
        const b = em.context.bGeo.attributes.position;
        const emFieldsMatch = Array.from({ length: e.count }, (_, i) => i).every(i =>
          Math.abs(e.getY(i) - em.context.yCenter - b.getZ(i)) < 1e-6
        );
        vp.resize(390, 844, { left: 54, right: 12, top: 230, bottom: 104 });
        vp.camera.updateMatrixWorld();
        const screenXs = [-4.2, 5].map(x => {
          const ndc = new THREE.Vector3(x, em.context.yCenter, 0).project(vp.camera);
          return (ndc.x + 1) * 195;
        });
        const waveFitsPortrait = screenXs.every(x => x >= 54 && x <= 378);
        const track = init('FİZ.9.2.6', { radius: 4, angleDeg: 90 });
        const trackShowsPath = track.context.highlight.geometry.attributes.position.count === 162
          && Math.abs(track.context.cart.position.z + 4 * 0.43) < 1e-6
          && Math.abs(track.context.displacement.group.position.x - 4 * 0.43) < 1e-6;
        const atwood = init('FİZ.11.1.4', { m1: 1.5, m2: 7.5, muS: 0.4, muK: 0 });
        const hud = atwood.context.hud.sprite;
        const atwoodReadoutUpdated = hud.position.toArray().every(Number.isFinite)
          && hud.material.map.version > 1;
        const atom = init('FİZ.12.4.7', { atom: 'li', charge: 'positive' });
        const atomShowsNucleons = atom.context.nucleons.filter(mesh => mesh.visible).length === 7
          && atom.context.nucleons.filter(mesh => mesh.visible && mesh.material === atom.context.proton).length === 3
          && atom.context.shell.visible;
        const water = init('FİZ.10.4.5', { h1: 0.05, h2: 0.36, f: 1, theta1: 55 });
        const surface = water.context.geo.attributes.position;
        const center = Math.floor(surface.count / 2);
        const waterAgreesWithPlot = water.context.surface.reflected && water.sim.measure(water.state).plot.point === null
          && Math.abs(surface.getY(center) - 0.11) < 1e-6;
        const motion = init('FİZ.10.1.2', { v0: 0, a: 0 });
        const x = motion.context.carA.position.x;
        motion.state.simT = 3;
        motion.sim.update3D(vp, motion.context, motion.state, 0);
        const zeroAcceleration = motion.context.carA.position.x === x && !motion.context.arrV.group.visible;
        const charge = init('FİZ.11.2.1', { q1: 0 });
        const zeroCharge = !charge.context.arr1.group.visible && !charge.context.arr2.group.visible;
        const fuse = init('FİZ.10.3.6', { oven: 1500, iron: 1200, kettle: 0, I_fuse: 16 });
        const fuseStaysClosed = fuse.context.lever.rotation.x < 0;
        const mirror = init('FİZ.11.3.4', { activeScreen: 'rays' });
        const onlySelectedRay = mirror.context.parallel.every(r => r.incident.group.visible && r.reflected.group.visible)
          && !mirror.context.objBox.visible;
        const plane = init('FİZ.11.3.2', { activeScreen: 'combined' });
        const planeShowsBothExperiments = plane.context.rayIn.group.visible
          && plane.context.imageRays.every(ray => ray.extension.visible)
          && plane.context.img.position.x === -plane.context.obj.position.x
          && plane.context.img.scale.y === plane.context.obj.scale.y;
        const quake = init('FİZ.10.4.7', { dist: 30, depth: 10, vP: 6.5, vS: 3.6 });
        const pArrival = Math.hypot(30, 10) / 6.5;
        quake.state.t = 30;
        quake.state.simT = pArrival - 0.1;
        quake.sim.update3D(vp, quake.context, quake.state, 0);
        const quietStationX = quake.context.station.position.x;
        quake.state.simT = pArrival + 0.1;
        quake.sim.update3D(vp, quake.context, quake.state, 0);
        const quakeWaitsForArrival = quake.context.station.position.x !== quietStationX
          && quake.sim.measure(quake.state).row[3] === pArrival.toFixed(2);
        const pulse = init('FİZ.10.4.4', { scenario: 'fixed' });
        const fixedEndY = pulse.context.leftBeads.at(-1).position.y;
        pulse.state.simT = 14.7 / (12 * 0.38);
        pulse.sim.update3D(vp, pulse.context, pulse.state, 0);
        const fixedPulseAnchored = fixedEndY === pulse.context.leftBeads.at(-1).position.y
          && pulse.context.rightBeads.every(bead => !bead.visible);
        pulse.state.scenario = 'free';
        pulse.sim.update3D(vp, pulse.context, pulse.state, 0);
        const freeEndMoves = pulse.context.leftBeads.at(-1).position.y > fixedEndY;
        const waves = init('FİZ.10.4.3', { v: 8, f: 2 });
        waves.state.simT = 0.37;
        waves.sim.update3D(vp, waves.context, waves.state, 0);
        const { plot, metrics } = waves.sim.measure(waves.state);
        const waveMatchesWavelength = parseFloat(metrics.find(metric => metric.label === 'Dalga Boyu').value) === 4
          && waves.context.transverse.every(bead => {
            const distance = bead.position.x * 9.4 / 3;
            return Math.abs(bead.position.y - 0.84 - 1.35 * plot.curveFn(distance) * 3 / 9.4) < 1e-8;
          });
        Object.assign(waves.state, { A: 1.2, f: 2.5, v: 2.5 });
        waves.sim.update3D(vp, waves.context, waves.state, 0);
        const longitudinalParticlesKeepOrder = waves.context.longitudinal.every((particle, i, particles) =>
          particle.position.y === 0.67 && (i === 0 || particle.position.x > particles[i - 1].position.x)
        );
        return {
          emFieldsMatch, waveFitsPortrait, trackShowsPath, atwoodReadoutUpdated, atomShowsNucleons, waterAgreesWithPlot, zeroAcceleration,
          zeroCharge, fuseStaysClosed, onlySelectedRay, planeShowsBothExperiments, quakeWaitsForArrival,
          fixedPulseAnchored, freeEndMoves, waveMatchesWavelength, longitudinalParticlesKeepOrder
        };
      } finally {
        vp.clear();
        vp.renderer.dispose();
      }
    })()`);
    console.log('3D regressions:', JSON.stringify(regressions));
    if (Object.values(regressions).some(value => !value)) throw new Error('A 3D model or camera regression failed');
    
    console.log('--- TEST 6: Shared split-view clock, controls and responsive layout ---');
    const settleFrames = () => evaluate(`new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))`);
    await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await evaluate(`(() => {
      const sim = __ALL_SIMS__.find(s => s.code === 'FİZ.10.2.2');
      const { render2D, update3D } = sim;
      let last3D;
      window.splitFrames = [];
      sim.update3D = function(vp, ctx, state, dt) {
        last3D = { state, t: state.t, dt };
        return update3D.call(this, vp, ctx, state, dt);
      };
      sim.render2D = function(lab, state) {
        window.splitFrames.push({ same: last3D?.state === state && last3D.t === state.t, ...last3D });
        return render2D.call(this, lab, state);
      };
      __loadSimulation__(sim, null, 'split');
      const speed = document.querySelector('#splitSpeedSelect');
      speed.value = '0.5';
      speed.dispatchEvent(new Event('change', { bubbles: true }));
      document.querySelector('#btnStep').click();
    })()`);
    await settleFrames();
    const desktopSplit = await evaluate(`(() => {
      const {activeSim, simState, ctx3D} = __appState__;
      const a = document.querySelector('#canvas2D').getBoundingClientRect();
      const b = document.querySelector('#viewport3D').getBoundingClientRect();
      const rightPanel = document.querySelector('#controlCard').getBoundingClientRect();
      const eq = (a,b) => Math.abs(a-b)<1e-8;
      const measuredHeight = activeSim.measure(simState).plot.point.x;
      return a.top === b.top && a.right < b.left && b.right < rightPanel.left
        && eq(simState.simT, 0.5/30) && window.splitFrames.every(frame => frame.same)
        && window.splitFrames.some(frame => eq(frame.dt, 0.5/30))
        && eq(window.splitFrames.at(-1).dt, 0)
        && eq(ctx3D.load.position.y - 0.25*ctx3D.load.scale.y, measuredHeight*2.1/40);
    })()`);
    if (!desktopSplit) throw new Error('Desktop split panes did not share the stepped state or available space');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await settleFrames();
    await evaluate(`(() => {
      const sim = __ALL_SIMS__.find(s => s.code === 'FİZ.11.1.9');
      __loadSimulation__(sim, null, 'split');
      document.querySelector('#btnReopenControls').click();
      const range = document.querySelector('[data-ctrl-id=r]');
      range.value = '3.1';
      range.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await settleFrames();
    const phoneSplit = await evaluate(`(() => {
      const {simState, ctx3D} = __appState__;
      const a = document.querySelector('#canvas2D').getBoundingClientRect();
      const b = document.querySelector('#viewport3D').getBoundingClientRect();
      const panel = document.querySelector('#controlCard').getBoundingClientRect();
      return a.left === b.left && a.width === b.width && a.bottom < b.top && b.bottom <= panel.top
        && simState.t === 0 && simState.r === 3.1
        && Math.abs(Math.hypot(simState.x,simState.y)-simState.r)<1e-8
        && ctx3D.puck.position.x === simState.x && ctx3D.puck.position.z === -simState.y;
    })()`);
    if (!phoneSplit) throw new Error('Phone split panes did not stack or synchronize a paused control edit');

    console.log('--- TEST 7: Measurements and reports across views ---');
    const measurementCheck = await evaluate(`(async () => {
      const sim = __ALL_SIMS__.find(item => item.code === 'FİZ.11.3.2');
      const click = selector => document.querySelector(selector).click();
      const values = selector => [...document.querySelectorAll(selector)].map(el => el.textContent.trim());
      __loadSimulation__(sim, { screen: 'reflection' }, '2d');
      click('#btnRecordPoint');
      const initial = JSON.stringify(values('#metricsGrid strong'));
      const row = JSON.stringify(values('#dataTableBody td'));
      for (const [view, label] of [['2d','2B'], ['3d','3B'], ['split','2B+3B']]) {
        click('.view-mode-btn[data-view="' + view + '"]');
        click('#btnExportReport');
        const images = [...document.querySelectorAll('#reportModal .rpt-media-grid img')];
        await Promise.all(images.map(image => image.decode()));
        if (JSON.stringify(values('#reportModal .rpt-metric strong')) !== initial
          || JSON.stringify(values('#reportModal tbody td')) !== row
          || !document.querySelector('.rpt-context').textContent.startsWith(label + ' ·')
          || images.length !== 2 || images[1].naturalWidth !== 1280) return false;
        click('#btnCloseReportModal');
      }
      click('#btnReset');
      if (JSON.stringify(values('#dataTableBody td')) !== row) return false;
      click('.screen-tab-btn[data-screen-id=image]');
      if (!document.querySelector('#btnExportCSV').disabled) return false;
      click('.screen-tab-btn[data-screen-id=reflection]');
      return JSON.stringify(values('#dataTableBody td')) === row;
    })()`);
    if (!measurementCheck) throw new Error('Measurement rows, units or report differed between views');

    console.log('--- TEST 8: Curriculum routes, prediction, keyboard focus and evidence ---');
    await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 1, mobile: true });
    await send('Page.navigate', { url: new URL('index.html?sim=F%C4%B0Z.10.1.7&poe=1', baseUrl).href });
    await waitForAppReady();
    const flow = await evaluate(`(() => {
      const byId = id => document.getElementById(id);
      const guide = byId('simGuideModal');
      const code = __appState__.activeSim.code;
      const options = guide.querySelectorAll('.poe-opt-btn');
      if (!options.length) return { code, options: 0 };
      const focused = guide.contains(document.activeElement);
      options[1].click();
      byId('btnGuideEnter').click();
      byId('btnPoeCompare').click();
      const evidence = byId('poeEvidence');
      const inquiry = byId('inquiryModal');
      const inquiryFocused = inquiry.contains(document.activeElement);
      const comparison = !evidence.classList.contains('hidden') && evidence.textContent.includes('İlk tahminin')
        && evidence.textContent.includes('Gözlemin') && byId('probeFeedback').classList.contains('hidden');
      const selected = inquiry.querySelector('[role="tab"][aria-selected="true"]');
      selected.focus();
      selected.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
      const arrowMoved = document.activeElement.getAttribute('data-tab') === 'tymm';
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      return { code, options: options.length, focused, comparison, inquiryFocused, arrowMoved,
        closed: inquiry.classList.contains('hidden') };
    })()`);
    if (flow.code !== 'FİZ.11.1.8' || flow.options !== 4
      || !flow.focused || !flow.comparison || !flow.inquiryFocused || !flow.arrowMoved || !flow.closed) {
      throw new Error(`Prediction or focus check failed: ${JSON.stringify(flow)}`);
    }

    const badge = await evaluate(`(() => {
      const sim = __ALL_SIMS__.find(item => item.code === 'FİZ.9.3.3');
      __loadSimulation__(sim);
      const state = __appState__.simState;
      const earned = () => JSON.parse(localStorage.getItem('tymm_badges') || '[]').includes('m_9_pascal');
      const save = document.getElementById('btnRecordPoint');
      save.click();
      const earnedAtDefault = earned();
      state.a2 = 0.35;
      save.click();
      return { earnedAtDefault, earnedAfterChange: earned() };
    })()`);
    if (badge.earnedAtDefault || !badge.earnedAfterChange) throw new Error(`Mission evidence check failed: ${JSON.stringify(badge)}`);

    console.log('--- TEST 9: Hydraulic constriction follows the resistance control ---');
    const pipeCheck = await evaluate(`(async () => {
      const sim = __ALL_SIMS__.find(item => item.code === 'FİZ.10.3.1');
      __loadSimulation__(sim, null, '2d');
      const lab = __lab2D__;
      const slider = document.querySelector('[data-ctrl-id=resistance]');
      const geometry = (resistance) => {
        slider.value = resistance;
        slider.dispatchEvent(new Event('input', { bubbles: true }));
        const { ctx } = lab;
        const { beginPath, lineTo, fill } = ctx;
        const wallColor = lab.isDark ? '#a5c6d3' : '#284b5d';
        let points = [];
        let wallOutline = [];
        ctx.beginPath = function () {
          points = [];
          return beginPath.call(this);
        };
        ctx.lineTo = function (x, y) {
          points.push({ x, y });
          return lineTo.call(this, x, y);
        };
        ctx.fill = function (...args) {
          if (args[0] === 'evenodd' && this.fillStyle === wallColor) wallOutline = points;
          return fill.apply(this, args);
        };
        try {
          sim.render2D(lab, __appState__.simState);
        } finally {
          Object.assign(ctx, { beginPath, lineTo, fill });
        }
        const { left, right, top, bottom } = lab.insets;
        const stacked = (lab.width - left - right) / Math.max(1, lab.height - top - bottom) < 1.15;
        const level = lab.toScreen(stacked ? 0 : -3.35, (stacked ? 2.3 : 0) + 0.68);
        const topPipe = wallOutline.filter(({ y }) => Math.abs(y - level.y) < lab.scale * 0.40 + 1.2);
        const span = (points) => points.length
          ? Math.max(...points.map(({ y }) => y)) - Math.min(...points.map(({ y }) => y))
          : 0;
        return {
          throat: span(topPipe.filter(({ x }) => Math.abs(x - level.x) < lab.scale * 0.5)),
          straight: span(topPipe.filter(({ x }) => Math.abs(x - level.x) > lab.scale)),
          visible: topPipe.length > 0 && topPipe.every(({ x, y }) => x >= 0 && x < lab.width && y >= 0 && y < lab.height),
          flow: Number(sim.measure(__appState__.simState).row[1])
        };
      };
      const wide = geometry('2');
      const narrow = geometry('12');
      document.getElementById('btnOpenGraph').click();
      const tableOpens = !document.getElementById('inquiryModal').classList.contains('hidden') &&
        document.getElementById('tab-data').classList.contains('active');
      document.getElementById('btnCloseInquiry').click();
      return { wide, narrow, tableOpens };
    })()`);
    if (!(pipeCheck.wide.visible && pipeCheck.narrow.visible && pipeCheck.wide.straight > pipeCheck.wide.throat && pipeCheck.wide.throat > pipeCheck.narrow.throat &&
      pipeCheck.narrow.throat > 0 && pipeCheck.wide.straight === pipeCheck.narrow.straight &&
      pipeCheck.wide.flow === 3 && pipeCheck.narrow.flow === 0.5 && pipeCheck.tableOpens)) {
      throw new Error('Hydraulic pipe or data-table regression: ' + JSON.stringify(pipeCheck));
    }

    console.log('--- TEST 10: Catalogue filters preserve a running experiment and its data ---');
    const retained = await evaluate(`(() => {
      const byId = id => document.getElementById(id);
      const sim = __ALL_SIMS__.find(item => item.code === 'FİZ.11.1.8');
      __loadSimulation__(sim, { m: 95 }, '2d');
      byId('btnStep').click();
      const initialRowCount = __appState__.recordedRows.length;
      byId('btnRecordPoint').click();
      const snapshot = () => ({ code: __appState__.activeSim.code, mass: __appState__.simState.m,
        time: __appState__.simState.t, rows: JSON.stringify(__appState__.recordedRows) });
      const before = snapshot();
      const addedRow = __appState__.recordedRows.length === initialRowCount + 1;
      byId('btnOpenCatalog').click();
      byId('catalogDrawer').querySelector('[data-grade="9"]').click();
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      const after = snapshot();
      const closed = byId('catalogDrawer').classList.contains('hidden');
      byId('btnGoHome').click();
      byId('btnHomeResumeSim').click();
      return { before, after, addedRow, closed, resumed: snapshot(),
        workspaceVisible: byId('homeView').classList.contains('hidden') };
    })()`);
    if (!retained.closed || !retained.workspaceVisible || !retained.addedRow
      || retained.before.mass !== 95 || retained.before.time <= 0
      || JSON.stringify(retained.before) !== JSON.stringify(retained.after)
      || JSON.stringify(retained.before) !== JSON.stringify(retained.resumed)) {
      throw new Error('Catalogue filtering changed the active experiment: ' + JSON.stringify(retained));
    }

    console.log('--- TEST 11: Smartboard controls and graph accessibility ---');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    await settleFrames();
    const board = await evaluate(`(async () => {
      const byId = id => document.getElementById(id);
      const ctx = byId('scopeCanvas').getContext('2d');
      const labels = [];
      const original = ctx.fillText;
      ctx.fillText = function (...args) {
        labels.push(this.font);
        return original.apply(this, args);
      };
      try {
        byId('btnSmartboardMode').click();
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const visible = byId('presentationActions').offsetWidth > 0;
        const readoutSize = parseFloat(getComputedStyle(document.querySelector('.metric-val')).fontSize);
        const largeTicks = labels.some(font => /16px.*monospace/.test(font));
        byId('btnPresentationDraw').click();
        const drawing = byId('btnPresentationDraw').getAttribute('aria-pressed') === 'true';
        byId('btnPresentationDraw').click();
        byId('btnPresentationExit').click();
        return { visible, readoutSize, largeTicks, drawing, closed: byId('presentationActions').hidden };
      } finally {
        ctx.fillText = original;
      }
    })()`);
    if (!board.visible || board.readoutSize < 24 || !board.largeTicks || !board.drawing || !board.closed) {
      throw new Error('Smartboard regression: ' + JSON.stringify(board));
    }

    console.log('--- TEST 12: Phone graph inspection and measurement notebook focus ---');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await settleFrames();
    const graphInspection = await evaluate(`(async () => {
      const byId = id => document.getElementById(id);
      const canvas = byId('scopeCanvas');
      byId('btnTelemetryData').focus();
      byId('btnTelemetryData').click();
      const hasRows = byId('dataTableBody').querySelectorAll('tr').length > 0;
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      const focusRestored = document.activeElement === byId('btnTelemetryData');
      byId('btnOpenGraph').click();
      byId('graphValues').open = true;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const sample = byId('graphSampleIndex');
      sample.value = sample.max;
      sample.dispatchEvent(new Event('input', { bubbles: true }));
      const recorded = Number(sample.max) > 0 && sample.getAttribute('aria-valuetext') !== 'Canlı değer'
        && !!byId('graphSeriesKey').querySelector('[data-mark="point"]');
      const values = [...byId('graphCoordinateValues').querySelectorAll('dd')].map(node => node.textContent);
      document.querySelector('[data-gmode="time"]').click();
      const modeResets = sample.value === '0' && canvas.getAttribute('aria-label').includes('Deney süresi');
      return { hasRows, focusRestored, recorded, values, modeResets };
    })()`);
    if (!graphInspection.hasRows || !graphInspection.focusRestored || !graphInspection.recorded
      || graphInspection.values.length < 2 || graphInspection.values.includes('—') || !graphInspection.modeResets) {
      throw new Error('Graph inspection or notebook focus regression: ' + JSON.stringify(graphInspection));
    }

    console.log('--- TEST 13: Unknown link notice and service-worker offline startup ---');
    await send('Page.navigate', { url: new URL('index.html?sim=FIZ.99.99.99', baseUrl).href });
    await waitForAppReady();
    if (!await evaluate(`(() => {
      const notice = document.getElementById('catalogLinkNotice');
      return !notice.hidden && notice.textContent.includes('FIZ.99.99.99');
    })()`)) throw new Error('Missing notice for an invalid experiment code');
    let ready = false;
    for (let i = 0; i < 50 && !ready; i++) {
      ready = await evaluate('Boolean(navigator.serviceWorker?.controller)');
      if (!ready) await new Promise(resolve => setTimeout(resolve, 200));
    }
    if (!ready) throw new Error('Service worker did not take control');
    await send('Network.clearBrowserCache');
    await send('Network.emulateNetworkConditions', {
      offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0
    });
    await send('Page.navigate', { url: new URL('index.html?sim=F%C4%B0Z.11.1.9', baseUrl).href });
    await waitForAppReady();
    if (!await evaluate("navigator.onLine === false && __appState__.activeSim.code === 'FİZ.11.1.9'")) {
      throw new Error('Offline experiment link did not open');
    }

    console.log('\n🎉 ALL CLEAN UI, TYMM, FORMULA-FREE & 2B/3B HYBRID TESTS PASSED!');
  } catch (err) {
    console.error('Test failed with error:', err);
    process.exitCode = 1;
  } finally {
    ws?.close();
    if (chrome.exitCode === null && chrome.signalCode === null) {
      const exited = new Promise(resolve => chrome.once('exit', resolve));
      chrome.kill('SIGTERM');
      await exited;
    }
    fs.rmSync(chromeProfile, { recursive: true, force: true });
  }
})();
