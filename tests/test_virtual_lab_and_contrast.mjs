import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ALL_SIMS } from '../src/sims/index.js';

const screenCount = ALL_SIMS.reduce((sum, sim) => sum + (sim.screens?.length || 1), 0);
const sceneAudit = process.argv.includes('--scenes');
const auditVolume = process.argv.includes('--3d');
const auditCanvas = process.argv.includes('--2d');
const baseUrl = process.env.SIM_TEST_URL || 'http://127.0.0.1:8080/';
const artifactDir = process.env.SIM_TEST_ARTIFACTS || fs.mkdtempSync(join(tmpdir(), 'fizik-studyo-screens-'));
fs.mkdirSync(artifactDir, { recursive: true });
const chromeBin = process.env.CHROME_BIN || (process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  : 'google-chrome');
const chromeProfile = fs.mkdtempSync(join(tmpdir(), 'fizik-studyo-chrome-'));

const chrome = spawn(chromeBin, [
  '--headless=new',
  '--remote-debugging-port=0',
  '--enable-unsafe-swiftshader',
  // Allow native WebGL for the full catalogue. Chrome can fall back to SwiftShader.
  ...(sceneAudit || auditVolume ? [] : ['--use-angle=swiftshader', '--disable-gpu-compositing']),
  '--no-first-run',
  '--disable-extensions',
  '--disable-background-networking',
  '--disable-popup-blocking',
  `--user-data-dir=${chromeProfile}`,
  'about:blank'
], { stdio: 'ignore' });

async function waitForTab() {
  for (let i = 0; i < 30; i++) {
    try {
      // Each Chrome process owns its port, even for concurrent runs of the same audit.
      const debugPort = Number(fs.readFileSync(join(chromeProfile, 'DevToolsActivePort'), 'utf8').split('\n')[0]);
      const r = await fetch(`http://127.0.0.1:${debugPort}/json`);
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
    const exceptions = [];
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const mid = id++;
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params }));
    });

    ws.addEventListener('close', () => {
      for (const { reject } of pending.values()) reject(new Error('Chrome connection closed during test'));
      pending.clear();
    });
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data.toString());
      if (m.id && pending.has(m.id)) {
        const { resolve, reject } = pending.get(m.id);
        pending.delete(m.id);
        if (m.error) reject(new Error(m.error.message));
        else resolve(m.result);
      } else if (m.method === 'Runtime.exceptionThrown') {
        exceptions.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
        console.error('Browser Exception:', m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text);
      }
    });

    await new Promise(r => ws.addEventListener('open', r));
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Network.enable');
    await send('Network.setCacheDisabled', { cacheDisabled: true });

    async function evaluate(expression, userGesture = false) {
      const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture });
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
      deviceScaleFactor: sceneAudit || auditVolume ? 1 : 2,
      mobile: false
    });

    console.log(auditVolume ? '--- 3D projection and contact audit ---' : auditCanvas ? '--- 2D canvas audit ---' : sceneAudit ? '--- 2D/3D scene audit ---' : '--- TEST 1: Studio Homepage and 3D Stations ---');
    await send('Page.navigate', { url: new URL('index.html', baseUrl).href });
    await new Promise(r => setTimeout(r, 1200));
    await waitForAppReady();
    await new Promise(r => setTimeout(r, 600));

    if (auditVolume) {
      const catalogue = await evaluate('window.__ALL_SIMS__.map(s => s.code)');
      const rows = [];
      for (let start=0; start<catalogue.length; start+=8) {
        const batch = await evaluate(`import('./tests/physics_queries.mjs').then(m =>
          m.auditPhysics({start:${start},end:${start+8},sizes:[[960,600],[640,640],[375,540]]}))`);
        rows.push(...batch.rows);
      }
      const file = join(artifactDir,'volume-3d.json');
      fs.writeFileSync(file,JSON.stringify(rows,null,2));
      const failed = rows.filter(r=>r.errors.length || r.noSurface.length || r.flags.length ||
        r.samples?.length!==9 || r.overlaps?.length);
      if (catalogue.length!==ALL_SIMS.length || rows.length!==screenCount || catalogue.some(c=>!rows.some(r=>r.code===c)))
        throw Error('Incomplete 3D coverage');
      if (failed.length) throw Error('3D failures in '+file+' '+failed.map(r=>r.code).join(', '));
      console.log(rows.length+' screens, '+rows.reduce((n,r)=>n+r.rays,0)+' rays. Results in '+file);
      return;
    }
    if (auditCanvas) {
      const catalogue = await evaluate('window.__ALL_SIMS__.map(s => s.code)');
      const rows = [];
      for (let start = 0; start < catalogue.length; start += 16) {
        const batch = await evaluate(`import('./tests/audit_2d.mjs').then(m =>
          m.audit2D({start:${start},end:${start + 16},stress:true}))`);
        rows.push(...batch);
      }
      const file = join(artifactDir, 'canvas-2d.json');
      fs.writeFileSync(file, JSON.stringify(rows, null, 2));
      const failures = rows.filter(r => r.errors.length || r.frames < 9 ||
        r.issues.some(f => f.clipped.length || f.handles.length || f.collisions.length));
      if (catalogue.length !== ALL_SIMS.length || rows.length !== screenCount || catalogue.some(code => !rows.some(r => r.code === code))) {
        throw Error('Incomplete 2D coverage');
      }
      console.log(`${catalogue.length} experiments, ${rows.length} screens, ${rows.reduce((sum, r) => sum+r.frames,0)} frames. Results in ${file}`);
      if (failures.length) throw Error('2D failures: ' + failures.map(r => r.code).join(', '));
      return;
    }
    if (sceneAudit) {
      const catalogue = await evaluate('window.__ALL_SIMS__.map(s => s.code)');
      if (new Set(catalogue).size !== ALL_SIMS.length) throw Error('Catalogue size mismatch');
      const rows = [];
      for (let i = 0; i < catalogue.length; i += 12) {
        const batch = await evaluate(`import('./tests/audit_scenes.mjs').then(m => m.audit({start:${i},end:${i + 12}}))`);
        rows.push(...batch);
        console.log(`${Math.min(i + 12, catalogue.length)}/${catalogue.length} · ${batch.at(-1)?.code} · ${rows.length} screens`);
      }
      const file = join(artifactDir, 'scene-audit.json');
      fs.writeFileSync(file, JSON.stringify(rows, null, 2));
      const rigs = new Set(rows.filter(r => r.three).map(r => r.code));
      const failures = rows.filter(r => r.errors.length || r.drift.length || r.missing?.length || r.restoration?.length || r.replay?.length || r.overlaps?.length || !r.cases);
      console.log(`${rows.length} screens, ${rigs.size} 3D experiments, ${rows.reduce((n, r) => n + r.cases, 0)} cases. Results in ${file}`);
      if (rows.length !== screenCount || rigs.size !== ALL_SIMS.length || rows.some(r => !r.three) || catalogue.some(code => !rows.some(r => r.code === code))) {
        throw Error('Incomplete scene coverage');
      }
      if (failures.length) throw Error(JSON.stringify(failures));
      const models = rows.filter(r => r.modelChecks);
      if (new Set(models.map(r => r.code)).size !== ALL_SIMS.length - 14 || models.length !== screenCount - 20 ||
          models.some(r => r.modelChecks < r.cases || !r.anchor || !r.replay)) {
        throw Error('Incomplete catalogue parity coverage');
      }
      console.log(models.reduce((n,r)=>n+r.modelChecks,0) + ' catalogue checks across ' + models.length + ' screens.');
      const checked = rows.filter(r => r.parity);
      if (new Set(checked.map(r => r.code)).size !== 14 || checked.length !== 20 || checked.some(r => r.parity < r.cases)) {
        throw Error('Incomplete 2D/3D studio parity coverage');
      }
      console.log(checked.reduce((n,r) => n + r.parity, 0) + ' studio parity checks on ' + checked.length + ' screens.');

      // Real pointer events cover document-level handlers which HTMLElement.click() skips.
      for (const {code, activeScreen} of rows) {
        await evaluate(`(() => {
          const sim = __ALL_SIMS__.find(s => s.code === ${JSON.stringify(code)});
          __selectSimulation__(sim);
          document.querySelector('#modeChooser[open] [data-choose="simulation"]')?.click();
          __loadSimulation__(sim, ${activeScreen ? JSON.stringify({screen:activeScreen}) : 'null'}, '2d');
          window.__stateBeforeSwitch = __appState__.simState;
        })()`);
        for (const view of ['3d','split','2d']) {
          const pos = await evaluate(`(() => {
            const b = document.querySelector('.view-mode-btn[data-view="${view}"]').getBoundingClientRect();
            return {x:b.left+b.width/2, y:b.top+b.height/2};
          })()`);
          for (const type of ['mousePressed','mouseReleased']) {
            await send('Input.dispatchMouseEvent', {type,...pos,button:'left',clickCount:1});
          }
          const retained = await evaluate(`(async () => {
            for (let i=0; i<100; i++) {
              await new Promise(requestAnimationFrame);
              if (__appState__.viewMode === '${view}' && ('${view}' === '2d' || __appState__.ctx3D)) {
                return __appState__.simState === window.__stateBeforeSwitch &&
                  (__appState__.simState.activeScreen ?? null) === ${JSON.stringify(activeScreen ?? null)};
              }
            }
            return false;
          })()`);
          if (!retained) throw Error('State lost switching ' + code + ' to ' + view);
        }
      }
      await evaluate('delete window.__stateBeforeSwitch');
      if (exceptions.length) throw Error(exceptions.join('\n'));
      console.log('Passed ' + rows.length*3 + ' view transitions.');
      return;
    }

    const vlabCheck = await evaluate(`(async () => {
      const artwork = [...document.querySelectorAll('.tf7-bento-row .bento-tile-art img')];
      await Promise.all(artwork.map(image => {
        image.loading = 'eager';
        return image.decode();
      }));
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
        bentoArtCount: artwork.filter(image => image.naturalWidth > 0).length,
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

    for (const [width, expectedRows] of [[1280, 1], [1130, 2], [768, 2], [390, 5], [1440, 1]]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: width === 1440 ? 2 : 1, mobile: false });
      const layout = await evaluate(`(async () => {
        await document.fonts.ready;
        const controls = [...document.querySelectorAll('.ws-filter-bar .home-grade-btn, .ws-filter-bar .ws-view-toggle')];
        const rows = new Map();
        for (const el of controls) rows.set(el.offsetTop, 1 + (rows.get(el.offsetTop) || 0));
        return { rows: [...rows.values()], fits: controls.every(el => el.scrollWidth <= el.clientWidth + 1),
          guide: document.querySelector('#efHeroAudio[data-state="idle"]')?.offsetWidth > 0 };
      })()`);
      if (!layout.guide || !layout.fits || layout.rows.length !== expectedRows || layout.rows.some(n => n !== 10 / expectedRows)) {
        throw new Error('Home controls at ' + width + 'px: ' + JSON.stringify(layout));
      }
    }

    await send('Emulation.setFocusEmulationEnabled', { enabled: true });
    // The dossier uses the selected lesson's recording, independently of the hero card.
    await evaluate(`(async () => {
      const OriginalAudio = window.Audio;
      const tracks = [];
      window.Audio = class extends OriginalAudio {
        constructor() { super(); this.muted = true; tracks.push(this); }
      };
      const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
      const play = async (button, file) => {
        button.click();
        for (let i = 0; i < 60 && button.dataset.state !== 'playing'; i++) await delay(50);
        const track = tracks.at(-1);
        if (!track || track.paused || !new URL(track.currentSrc).pathname.endsWith(file) ||
            tracks.filter(item => !item.paused).length !== 1) throw Error('Unexpected audio for ' + file + ' ' + button.dataset.state + ' ' + track?.currentSrc);
      };
      try {
        const first = document.querySelector('.home-card[data-sim-code="FİZ.9.1.1"]');
        first.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
        await delay(230);
        if (tracks.length || btnDossierLaunch.dataset.dossierCode !== first.dataset.simCode) throw Error('Dossier hover');
        await play(dossierAudio, '/tr/fiz-9-1-1.mp3');
        dossierAudio.click();
        if (!tracks.at(-1).paused || dossierAudio.dataset.state !== 'paused') throw Error('Dossier pause');
        await play(dossierAudio, '/tr/fiz-9-1-1.mp3');
        await play(efHeroAudio, '/ekin/all.mp3');
        const stage = document.querySelector('.campus-ekin-stage');
        const welcome = tracks.at(-1);
        async function checkSpeaker(time, speaker) {
          welcome.currentTime = time;
          for (let i = 0; i < 40 && stage.dataset.speaker !== speaker; i++) await delay(25);
          if (stage.dataset.speaker !== speaker || !efHeroMessage.querySelector('.is-speaking')) {
            throw Error('Unexpected guide speaker at ' + time);
          }
        }
        await checkSpeaker(1, 'Ekin');
        await checkSpeaker(4, 'FİZ');
        efHeroAudio.click();
        if (stage.dataset.speaker || !welcome.paused) throw Error('Guide motion on pause');
        efHeroAudio.click();
        await checkSpeaker(6.5, 'Ekin');
        await play(dossierAudio, '/tr/fiz-9-1-1.mp3');
        if (stage.dataset.speaker || efHeroMessage.querySelector('.is-speaking')) throw Error('Stale guide animation');
        document.querySelector('.home-card[data-sim-code="FİZ.9.1.1-yontem"] .home-card-launch').focus({preventScroll:true});
        if (!tracks.at(-1).paused || dossierAudio.dataset.state !== 'idle') throw Error('Stale dossier narration');
        await play(dossierAudio, '/tr/fiz-9-1-1-yontem.mp3');
        dossierStop.click();
        if (!tracks.at(-1).paused || dossierAudio.dataset.state !== 'idle') throw Error('Dossier stop');
      } finally {
        window.Audio = OriginalAudio;
      }
    })()`, true);

    await send('Emulation.setFocusEmulationEnabled', { enabled: false });
    const scholarCheck = await evaluate(`(() => {
      __homeShowcase__.setDesign('spektrum-lab');
      const cards = document.querySelectorAll('.sig-lineage-track button[data-scholar-code]');
      const broken = [];
      for (const card of cards) {
        const sim = __ALL_SIMS__.find(item => item.code === card.dataset.scholarCode);
        card.querySelector('.sig-scholar-name').click();
        document.querySelector('#modeChooser[open] [data-choose="simulation"]').click();
        if (!sim || __appState__.activeSim?.code !== sim.code
          || !document.getElementById('simGuideModal').classList.contains('hidden')
          || !document.getElementById('homeView').classList.contains('hidden')) {
          broken.push(card.dataset.scholarCode);
        }
        document.getElementById('btnGoHome').click();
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
    await evaluate(`document.querySelector('#modeChooser[open] [data-choose="simulation"]').click()`);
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
    await evaluate(`document.querySelector('#modeChooser[open] [data-choose="simulation"]').click()`);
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
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline && await evaluate(`document.getElementById('viewport3D')?.getAttribute('aria-busy') === 'true'`)) {
      await new Promise(r => setTimeout(r, 100));
    }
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
      if (!(await vp.ensureReady())) throw new Error('The 3D regression viewport failed to initialize');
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
        const inertia = init('FİZ.11.1.4', { lawMode: 'first', v0: 4.5, muK: 0 });
        inertia.sim.update(inertia.state, 1);
        inertia.sim.update3D(vp, inertia.context, inertia.state, 1);
        const inertiaStationMatches = inertia.state.v === 4.5 && !inertia.context.pulleyStation.visible
          && inertia.context.straightStation.visible && !inertia.context.sledB.visible;
        const reaction = init('FİZ.11.1.4', { lawMode: 'third', m1: 6, m2: 2, fPush: 24 });
        reaction.sim.update(reaction.state, 1);
        reaction.sim.update3D(vp, reaction.context, reaction.state, 1);
        const reactionStationMatches = reaction.context.sledA.position.x === reaction.state.x1 * 0.52
          && reaction.context.sledB.position.x === reaction.state.x2 * 0.52 && reaction.context.sledB.visible;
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
        const race = init('FİZ.10.1.1', { vA: 12, vB: 6, xB0: 36 });
        race.sim.update(race.state, 1);
        race.sim.update3D(vp, race.context, race.state, 1);
        const raceRow = race.sim.measure(race.state).row;
        const timedLanes = raceRow[3] === '12.0' && raceRow[4] === '42.0'
          && Math.abs(race.context.carA.position.x - (-3.2 + 6.4 * 12 / 120)) < 1e-8
          && Math.abs(race.context.carB.position.x - (-3.2 + 6.4 * 42 / 120)) < 1e-8
          && race.context.carA.position.z !== race.context.carB.position.z;
        const analyzer = init('FİZ.10.1.3', { v0: 4, a: 2, tMax: 6 });
        const initialDisplays = analyzer.context.displays.map(display => display.sprite.material.map.version);
        analyzer.sim.update(analyzer.state, 1);
        analyzer.sim.update3D(vp, analyzer.context, analyzer.state, 1);
        const threeKinematicsTraces = analyzer.context.displays.length === 3
          && analyzer.context.displays.every((display, index) => display.sprite.material.map.version > initialDisplays[index]);
        const drop = init('FİZ.11.1.1');
        const gravity = init('FİZ.11.1.2');
        const distinctDropTowers = drop.context.gates.length === 2 && gravity.context.gates.length === 4;
        const vacuum = init('FİZ.11.1.1-vakum', { vacuum: 1 });
        vacuum.state.tLocal = 0.5;
        vacuum.sim.update3D(vp, vacuum.context, vacuum.state, 0);
        const equalVacuumHeight = Math.abs(vacuum.context.ball.position.y - vacuum.context.feather.position.y) < 1e-8;
        vacuum.state.vacuum = 0;
        vacuum.sim.update3D(vp, vacuum.context, vacuum.state, 0);
        const pumpComparison = equalVacuumHeight && vacuum.context.pump.children.length > 8
          && vacuum.context.ball.position.y < vacuum.context.feather.position.y;
        const lowGravity = init('FİZ.11.1.3-egik', { v0: 18, theta: 45, h0: 0, g: 3.72 });
        lowGravity.state.tLocal = 1;
        lowGravity.sim.update3D(vp, lowGravity.context, lowGravity.state, 0);
        const horizontalSpeed = 18 * Math.cos(Math.PI / 4);
        const range = horizontalSpeed * 2 * horizontalSpeed / 3.72;
        const apexY = horizontalSpeed ** 2 / (2 * 3.72);
        const projection = Math.min(8 / Math.max(range, 12), 3.94 / apexY);
        const angleUsesSelectedGravity = Math.abs(lowGravity.context.ball.position.y
          - (0.24 + (horizontalSpeed - 0.5 * 3.72) * projection)) < 1e-8;
        const friction = init('FİZ.11.1.6', { fApp: 20 });
        const readout = friction.context.thresholdReadout.sprite.material.map.version;
        friction.state.fApp = 70;
        friction.sim.update3D(vp, friction.context, friction.state, 0);
        const thresholdResponds = friction.context.thresholdReadout.sprite.material.map.version > readout;
        const contact = init('FİZ.11.1.7', { orient: 'narrow' });
        const contactScale = contact.context.block.scale;
        const contactAreaMatches = Math.abs(contactScale.x * 1.15 * contactScale.z * 0.48 / 4 - 0.06) < 1e-8;
        const ramp = init('FİZ.11.1.5', { alpha: 20, muS: 0.55, muK: 0.4 });
        ramp.sim.update(ramp.state, 0.25);
        const fixedBlock = ramp.state.s === 0 && ramp.state.a === 0;
        ramp.state.alpha = 45;
        ramp.sim.onControlChange(ramp.state);
        ramp.sim.update(ramp.state, 0.25);
        ramp.sim.update3D(vp, ramp.context, ramp.state, 0.25);
        const rampTracksLoad = fixedBlock && ramp.state.s > 0
          && Math.abs(ramp.context.rampGroup.rotation.z - Math.PI / 4) < 1e-8
          && Math.abs(ramp.context.jackSaddle.position.x - ramp.context.jackPillar.position.x) < 1e-8
          && Math.abs(ramp.context.box.position.x - (5.2 - 0.6 * ramp.state.s)) < 1e-8;
        const elevator = init('FİZ.11.1.5-asansor', { m: 60, a: 2.6 });
        const stretchedSpring = elevator.context.spring.scale.y;
        elevator.state.a = -10;
        elevator.sim.update3D(vp, elevator.context, elevator.state, 0);
        const elevatorShowsFreeFall = elevator.sim.measure(elevator.state).row.slice(-2).every(value => Number(value) === 0)
          && elevator.context.spring.scale.y < stretchedSpring && !elevator.context.cable.visible
          && elevator.context.platformLoad.group.position.y > 0.19;
        const conical = init('FİZ.11.1.9-konik', { L: 2.2, omega: 1.8 });
        const suspended = !conical.context.orbitRing.visible && conical.context.bob.position.x === 0;
        conical.state.omega = 3;
        conical.sim.update3D(vp, conical.context, conical.state, 0);
        const conicalProjectionMatches = suspended && conical.context.orbitRing.visible
          && conical.context.marker.position.x === conical.context.bob.position.x
          && conical.context.marker.position.z === conical.context.bob.position.z;
        const rotor = init('FİZ.11.1.9-silindir', { r: 3.5, omega: 1.6, mu: 0.45 });
        rotor.sim.update(rotor.state, 0.25);
        rotor.sim.update3D(vp, rotor.context, rotor.state, 0.25);
        const slidesWithModel = rotor.state.yOffset < 0 && rotor.context.block.position.y < 1.35;
        rotor.state.omega = 2.8;
        rotor.sim.onControlChange(rotor.state);
        rotor.sim.update3D(vp, rotor.context, rotor.state, 0);
        const rotorFollowsModel = slidesWithModel && rotor.context.block.position.y === 1.35
          && rotor.context.rotorGrp.rotation.y === -rotor.state.spin;
        const turn = init('FİZ.11.1.10-yatay', { r: 50, v: 15, mu: 0.20 });
        turn.sim.update(turn.state, 0.25);
        turn.sim.update3D(vp, turn.context, turn.state, 0.25);
        const carTracksSkid = turn.state.skidding && turn.context.trailGeo.drawRange.count === 2
          && !vp.simRoot.getObjectByName('studioHardwarePerimeter')
          && Math.abs(turn.context.car.group.position.x - turn.state.carX * turn.context.track.scale.x / 50) < 1e-8
          && Math.abs(turn.context.car.group.position.z + turn.state.carY * turn.context.track.scale.x / 50) < 1e-8;
        const bank = init('FİZ.11.1.10', { theta: 38, r: 40, v: 6, muS: 0.20 });
        const uphillSupportFollows = bank.context.jacks[2].ram.scale.y > bank.context.jacks[0].ram.scale.y
          && Math.abs(bank.context.bankGroup.rotation.z - 38 * Math.PI / 180) < 1e-8
          && bank.context.arrFriction.group.visible;
        const abs = init('FİZ.11.1.10-zengin', { speedKmh: 100, muS: 0.5 });
        const [absStop, lockedStop] = abs.context.brakingLanes.map(lane => lane.stop.position.x + 2.28);
        const absLanesShareScale = lockedStop > absStop && Math.abs(absStop / lockedStop - 0.72) < 1e-8;
        const terminal = init('FİZ.11.1.8', { A: 3.6, Cd: 1.35 });
        const quietTunnel = terminal.context.streamPts.every(particle => !particle.visible);
        terminal.sim.update(terminal.state, 60);
        terminal.sim.update3D(vp, terminal.context, terminal.state, 60);
        const tunnelMatchesTerminalSpeed = quietTunnel && terminal.context.streamPts.every(particle => particle.visible)
          && Number(terminal.sim.measure(terminal.state).metrics[3].value) === 0 && terminal.context.arrFd.group.visible;
        const pull = init('FİZ.11.1.4-destek', { mass: 4, fPull: 12, mu: 0.3 });
        const thresholdAligned = Math.abs(pull.context.threshold.position.x - pull.context.forceNeedle.position.x) < 1e-8
          && !pull.context.accA.visible;
        pull.state.fPull = 32;
        pull.sim.update3D(vp, pull.context, pull.state, 0);
        const supportPullMatches = thresholdAligned && pull.context.accA.visible
          && Number(pull.sim.measure(pull.state).row.at(-1)) === 5;
        const special = init('FİZ.11.1.3-destek', { mag: 25, angKey: '53' });
        const vectorComponentsAligned = Math.abs(special.context.xCursor.position.x - special.context.ox - 15 * 0.044) < 1e-8
          && Math.abs(special.context.yCursor.position.y - special.context.oy - 20 * 0.044) < 1e-8;
        const roadTunnel = init('FİZ.11.1.9-zengin', { radius: 65, mu: 1, clA: 0, mass: 800 });
        const unloadedTunnel = !roadTunnel.context.downArr.visible && !roadTunnel.context.rearWingGrp.visible
          && roadTunnel.context.bodyGrp.position.y === 0;
        roadTunnel.state.clA = 3;
        roadTunnel.sim.update3D(vp, roadTunnel.context, roadTunnel.state, 0);
        const roadTunnelModelsLoad = unloadedTunnel && roadTunnel.context.rearWingGrp.visible
          && roadTunnel.context.downArr.visible && roadTunnel.context.bodyGrp.position.y < 0;
        const platformShot = init('FİZ.11.1.3-zengin', { h0: 0, vRel: 18, angle: 90, vCart: 8 });
        platformShot.state.t = 1.1;
        platformShot.sim.update3D(vp, platformShot.context, platformShot.state, 0);
        const cartFrameMatches = platformShot.context.cartTrace.visible
          && Math.abs(platformShot.context.proj.position.x - platformShot.context.launcher.position.x) < 1e-8
          && Number(platformShot.sim.measure(platformShot.state).row[4]) === 0;
        const charge = init('FİZ.11.2.1', { q1: 0 });
        const zeroCharge = !charge.context.arr1.group.visible && !charge.context.arr2.group.visible;
        Object.assign(charge.state, {q1: 4, q2: -6, d: 0.6});
        charge.sim.update3D(vp, charge.context, charge.state, 0);
        const calibratedElectrodeGap = Math.abs(charge.context.q2.position.x - charge.context.q1.position.x - 0.54) < 1e-8
          && charge.context.q1.geometry.parameters.radius * 2 < 0.54 && charge.context.arr1.group.visible;
        const field = init('FİZ.11.2.2', { q1: 4, q2: 4, px: 0, py: 0 });
        const cancelledField = !field.context.arrNet.group.visible
          && field.context.arr1.group.visible && field.context.arr2.group.visible;
        field.state.px = -2.1;
        field.sim.update3D(vp, field.context, field.state, 0);
        const fieldProbeRespectsClearance = cancelledField && !field.context.arrNet.group.visible
          && !field.context.arr1.group.visible && !field.context.arr2.group.visible
          && field.sim.measure(field.state).row.at(-1) === '—';
        const shield = init('FİZ.11.2.3', { E0: 30, cageIntact: 1, rCage: 2.3 });
        const shieldedSensor = shield.context.cage.visible && !shield.context.intArr.group.visible
          && Math.abs(shield.context.cage.scale.x - 0.55 * 2.3) < 1e-8;
        shield.state.cageIntact = 0;
        shield.sim.update3D(vp, shield.context, shield.state, 0);
        const cageControlsReading = shieldedSensor && !shield.context.cage.visible && shield.context.intArr.group.visible;
        const magnets = init('FİZ.11.2.4', { config: 'repel', dist: 2.2, mStrength: 3.5 });
        const midpointCancels = !magnets.context.sensors[0].needle.visible && Number(magnets.sim.measure(magnets.state).row[3]) === 0;
        magnets.state.config = 'attract';
        magnets.sim.update3D(vp, magnets.context, magnets.state, 0);
        const magnetCompassMatches = midpointCancels && magnets.context.sensors[0].needle.visible
          && Math.abs(magnets.context.sensors[0].needle.rotation.y) < 1e-8;
        const wire = init('FİZ.11.2.5', { I: 12, r: 1.2, angleDeg: 90 });
        const alignedCarrier = Math.abs(wire.context.radialArm.rotation.y - Math.PI / 2) < 1e-8
          && Math.abs(wire.context.casing.position.z + 1.2) < 1e-8;
        const oldNeedle = wire.context.needle.rotation.y;
        wire.state.I = -12;
        wire.sim.update3D(vp, wire.context, wire.state, 0);
        const compassCarrierWorks = alignedCarrier && Math.abs(Math.cos(wire.context.needle.rotation.y - oldNeedle) + 1) < 1e-8;
        const parallel = init('FİZ.11.2.8-paralel', { I1: 12, I2: 12, d: 6, L: 2 });
        const bendToward = parallel.context.w1.segs[5].position.x > parallel.context.terminals[0].position.x;
        parallel.state.I2 = -12;
        parallel.sim.update3D(vp, parallel.context, parallel.state, 0);
        const parallelWireBends = bendToward && parallel.context.w1.segs[5].position.x < parallel.context.terminals[0].position.x;
        const coil = init('FİZ.11.2.6', { I: 4, N: 400, L: 0.25 });
        const initialProbeLight = coil.context.led.material.emissiveIntensity;
        coil.state.L = 0.50;
        coil.sim.update3D(vp, coil.context, coil.state, 0);
        const coilDensityAffectsProbe = coil.context.led.material.emissiveIntensity < initialProbeLight
          && Number(coil.sim.measure(coil.state).row[4]) === 4.02;
        for (const current of [4, 0, -4, 4]) {
          coil.state.I = current;
          coil.sim.update3D(vp, coil.context, coil.state, 0);
          const needle = coil.context.compassNeedle;
          if (needle.visible !== (current !== 0)
            || (current && Math.cos(needle.rotation.y) !== -Math.sign(current))
            || (!current && coil.context.fieldLight.intensity !== 0)) {
            throw new Error('Incorrect solenoid return field at ' + current + ' A');
          }
        }
        const relay = init('FİZ.11.2.7', { device: 'relay', powered: 1 });
        vp.simRoot.updateMatrixWorld(true);
        const movingCenter = relay.context.movingContact.getWorldPosition(new THREE.Vector3());
        const fixedCenter = relay.context.fixedContact.getWorldPosition(new THREE.Vector3());
        const relayContactsMeet = Math.abs(movingCenter.y - fixedCenter.y - 0.055) < 1e-8
          && relay.context.bulbMat.emissiveIntensity > 1;
        relay.state.turns = 100;
        relay.sim.update3D(vp, relay.context, relay.state, 0);
        const weakRelayOpen = relay.context.bulbMat.emissiveIntensity < 0.1;
        Object.assign(relay.state, { device: 'crane', coilCurrent: 2, turns: 250, loadKg: 1300 });
        relay.sim.update3D(vp, relay.context, relay.state, 0);
        const overloadedCrane = relay.context.ironLoad.position.y === 0.21;
        relay.state.powered = 0;
        relay.sim.update3D(vp, relay.context, relay.state, 0);
        const countTurns = () => relay.context.craneWindings.filter(ring => ring.visible).length;
        const initialWindings = countTurns();
        relay.state.turns = 600;
        relay.sim.update3D(vp, relay.context, relay.state, 0);
        const coilRespondsWhenOff = initialWindings > 0 && countTurns() > initialWindings
          && Number(relay.sim.measure(relay.state).row[1]) === 0;
        const forceWire = init('FİZ.11.2.8', { B: 1, I: 4, L: 0.6, theta: 0 });
        const parallelNoForce = !forceWire.context.arrowF.group.visible && forceWire.context.forcePointer.position.z === 0.18;
        forceWire.state.theta = 90;
        forceWire.sim.update3D(vp, forceWire.context, forceWire.state, 0);
        const magneticForceTracksAngle = parallelNoForce && forceWire.context.arrowF.group.visible
          && Math.abs(forceWire.context.forcePointer.position.z - 0.18 + 0.67 * Math.tanh(2.4 / 4)) < 1e-8;
        const motor = init('FİZ.11.2.9', { I: 4, N: 60, B: 0.8, komutator: 'acik' });
        motor.state.theta = Math.PI;
        motor.sim.update3D(vp, motor.context, motor.state, 0);
        const rectifiedTorque = Number(motor.sim.measure(motor.state).row[4]) > 0
          && motor.context.commGroup.visible && !motor.context.slipGroup.visible;
        motor.state.komutator = 'kapali';
        motor.sim.update3D(vp, motor.context, motor.state, 0);
        const rotorShowsCommutation = rectifiedTorque && Number(motor.sim.measure(motor.state).row[4]) < 0
          && !motor.context.commGroup.visible && motor.context.slipGroup.visible
          && Math.abs(motor.context.rotorGroup.rotation.z + Math.PI) < 1e-8;
        const flux = init('FİZ.11.2.10', { B: 1, A: 0.10, thetaDeg: 90 });
        const projectionIsEdgeOn = !flux.context.fill.visible && flux.context.collapse.visible
          && Number(flux.sim.measure(flux.state).row[3]) === 0;
        flux.state.thetaDeg = 180;
        flux.sim.update3D(vp, flux.context, flux.state, 0);
        const fluxProjectionMatches = projectionIsEdgeOn && flux.context.fill.visible
          && flux.context.fill.scale.x === 1 && Number(flux.sim.measure(flux.state).row[3]) === -100;
        const induction = init('FİZ.11.2.11', { N: 200, B0: 0.5, vMag: 2 });
        induction.state.xMag = -1.0;
        induction.sim.update3D(vp, induction.context, induction.state, 0);
        const energizedCoil = induction.context.poleLights.every(pole => pole.visible)
          && induction.context.bulb.material.emissiveIntensity > 0;
        induction.state.vMag = 0;
        induction.sim.update3D(vp, induction.context, induction.state, 0);
        const inductionNeedsMotion = energizedCoil && induction.context.poleLights.every(pole => !pole.visible)
          && induction.context.bulb.material.emissiveIntensity === 0 && !induction.context.arrInd.group.visible;
        const lenzRail = init('FİZ.11.2.11-ray', { mode: 'lenz', B: 1, L: 0.6, R: 2 });
        lenzRail.state.v = 0;
        lenzRail.sim.update3D(vp, lenzRail.context, lenzRail.state, 0);
        const stoppingCutsCurrent = lenzRail.context.bulbLight.intensity === 0
          && lenzRail.context.curBeads.every(bead => !bead.visible)
          && Math.abs(lenzRail.context.fieldArea.scale.x - lenzRail.context.rod.position.x - 2.3) < 1e-8;
        const alternator = init('FİZ.11.2.12', { freq: 1.5, B: 0.5, N: 100 });
        const alt = alternator.context;
        const lampOffAtZero = alt.lampMat.emissiveIntensity === 0 && alt.acNeedle.rotation.z === 0;
        alternator.state.phase = Math.PI / 2;
        alternator.sim.update3D(vp, alt, alternator.state);
        const peak = alternator.sim.measure(alternator.state).plot.point.y;
        const needleAtPeak = alt.acNeedle.rotation.z;
        const lampAtPeak = alt.lampMat.emissiveIntensity;
        alternator.state.freq *= 2;
        alternator.sim.update3D(vp, alt, alternator.state);
        const alternatorTracksVoltage = lampOffAtZero && peak > 0
          && alternator.sim.measure(alternator.state).plot.point.y === 2 * peak
          && alt.acNeedle.rotation.z < needleAtPeak && alt.lampMat.emissiveIntensity > lampAtPeak
          && alt.rotorGroup.rotation.y === Math.PI && alt.rotorGroup.scale.x === 1
          && alt.windingLayers[0].visible && !alt.windingLayers[1].visible;
        const transformer = init('FİZ.11.2.13', { Vp: 120, Np: 200, Ns: 400, RL: 60, lesson: 'advanced' });
        const tf = transformer.context;
        const fixedVoltage = transformer.sim.measure(transformer.state).plot.point.y;
        const loadedLamp = tf.loadBulbMat.emissiveIntensity;
        transformer.state.RL = 120;
        transformer.state.phase = Math.PI / 2;
        transformer.sim.update3D(vp, tf, transformer.state);
        const transformerRespectsLoad = fixedVoltage === 240
          && transformer.sim.measure(transformer.state).plot.point.y === fixedVoltage
          && tf.loadBulbMat.emissiveIntensity < loadedLamp && tf.plates.children.length === 14
          && tf.fluxArrows.every(arrow => arrow.group.visible)
          && tf.pRings.filter(ring => ring.visible).length < tf.sRings.filter(ring => ring.visible).length;
        const grid = init('FİZ.11.2.13-iletim', { P_plant: 50, ratio: 4, R_line: 10 });
        const firstLoss = grid.sim.measure(grid.state).plot.point.y;
        grid.state.ratio = 8;
        grid.sim.update3D(vp, grid.context, grid.state);
        const diminishedLoss = grid.sim.measure(grid.state).plot.point.y;
        const litCity = grid.context.houseLight.intensity > 0;
        Object.assign(grid.state, { P_plant: 100, ratio: 2, R_line: 40 });
        grid.sim.update3D(vp, grid.context, grid.state);
        const gridDeliversRemainingPower = litCity && Math.abs(firstLoss - diminishedLoss * 4) < 1e-10
          && grid.sim.measure(grid.state).plot.point.y === 100 && grid.context.houseLight.intensity === 0;
        const photometry = init('FİZ.11.3.1', { I: 160, d: 1.6, alpha: 0 });
        const baseLux = photometry.sim.measure(photometry.state).plot.point.y;
        const photometer = photometry.context;
        const detectorPosition = photometer.screen.position.x;
        photometry.state.d *= 2;
        photometry.sim.update3D(vp, photometer, photometry.state);
        const distanceIsCalibrated = Math.abs(photometer.screen.position.x - detectorPosition - 1.6 * photometer.metersToScene) < 1e-9
          && photometry.sim.measure(photometry.state).plot.point.y === baseLux / 4;
        photometry.state.alpha = 60;
        photometry.sim.update3D(vp, photometer, photometry.state);
        const photometerTracksTilt = distanceIsCalibrated && Math.abs(photometer.screen.rotation.y - Math.PI / 3) < 1e-9
          && Math.abs(photometry.sim.measure(photometry.state).plot.point.y - baseLux / 8) < 1e-9;
        const scoped = init('FİZ.11.3.2', { activeScreen: 'periscope', mirrorTilt: 45, tubeHeight: 2.6 });
        const scope = scoped.context.periscope;
        const bothRaysExit = scope.root.visible && !scoped.context.mirrorBench.visible
          && scope.beams.every(beam => beam.every(segment => segment.group.visible));
        scoped.state.mirrorTilt = 30;
        scoped.state.tubeHeight = 3.4;
        scoped.sim.update3D(vp, scoped.context, scoped.state);
        const periscopeUsesBothMirrors = bothRaysExit && scope.beams.every(beam => !beam[2].group.visible)
          && scoped.sim.measure(scoped.state).row[4] === 'Duvara Çarpıyor';
        const spherical = init('FİZ.11.3.3', { mirrorType: 'convex', fMag: 2.6, rayMode: 'parallel' });
        const curved = spherical.context;
        const virtualRayMatches = curved.specialRays[0].extension.visible
          && Math.abs(curved.specialRays[0].extension.geometry.attributes.position.getX(1) - curved.focalPin.position.x) < 1e-6
          && Math.abs(curved.centerPin.position.x - 2 * curved.focalPin.position.x) < 1e-8
          && curved.specialRays.slice(1).every(ray => !ray.incoming.group.visible && !ray.outgoing.group.visible);
        spherical.state.mirrorType = 'concave';
        spherical.sim.update3D(vp, curved, spherical.state);
        const sphericalMirrorSharesRayGeometry = virtualRayMatches && curved.focalPin.position.x < 0
          && !curved.specialRays[0].extension.visible && curved.specialRays[0].outgoing.group.visible;
        const snell = init('FİZ.11.3.5', { thetaI: 30, n1: 1.5, n2: 1 });
        const refractionDetector = snell.context;
        const glassToAir = refractionDetector.trDetector.visible && refractionDetector.criticalDetector.visible
          && Math.abs((refractionDetector.trDetector.position.x / refractionDetector.sensorR) - 0.75) < 1e-8;
        snell.state.thetaI = 52;
        snell.sim.update3D(vp, refractionDetector, snell.state);
        const totalInternalReflection = !refractionDetector.trDetector.visible && !refractionDetector.trRay.group.visible
          && refractionDetector.refDetector.visible && refractionDetector.criticalDetector.visible;
        Object.assign(snell.state, { n1: 1, n2: 1, thetaI: 30 });
        snell.sim.update3D(vp, refractionDetector, snell.state);
        const snellDetectorMatchesInterface = glassToAir && totalInternalReflection && refractionDetector.trDetector.visible
          && !refractionDetector.criticalDetector.visible && snell.sim.measure(snell.state).plot.point.y > 29.999;
        const slabRefraction = init('FİZ.11.3.5-zengin', { incDeg: 45, medium: 'glass', thickCm: 6 });
        const cell = slabRefraction.context;
        const shift = slabRefraction.sim.measure(slabRefraction.state).plot.point.y;
        const visualShift = cell.witness[0].position.distanceTo(cell.witness[1].position);
        const parallelExit = Math.abs(cell.rIn.quaternion.dot(cell.rOut.quaternion)) > 0.999999;
        slabRefraction.state.thickCm = 12;
        slabRefraction.sim.update3D(vp, cell, slabRefraction.state);
        const thicknessDoublesShift = Math.abs(slabRefraction.sim.measure(slabRefraction.state).plot.point.y - 2 * shift) < 1e-8
          && Math.abs(cell.witness[0].position.distanceTo(cell.witness[1].position) - 2 * visualShift) < 1e-8;
        slabRefraction.state.incDeg = 0;
        slabRefraction.sim.update3D(vp, cell, slabRefraction.state);
        const refractometerTracksShift = parallelExit && thicknessDoublesShift
          && Math.abs(visualShift - shift * 0.13) < 1e-8 && !cell.shiftArr.visible
          && slabRefraction.sim.measure(slabRefraction.state).plot.point.y === 0;
        const depth = init('FİZ.11.3.6', { medium: 'diamond', hReal: 3.6, nObs: 1 });
        const depthRig = depth.context;
        const depthsAgree = depthRig.appCoin.position.y > depthRig.realCoin.position.y
          && depthRig.beams.every(({ ghost }) =>
            Math.abs(ghost.geometry.attributes.position.getY(1) - depthRig.appCoin.position.y) < 1e-6);
        Object.assign(depth.state, { medium: 'water', nObs: 1.5 });
        depth.sim.update3D(vp, depthRig, depth.state);
        const depthReversesWithIndex = depthsAgree && depthRig.appCoin.position.y < depthRig.realCoin.position.y
          && depthRig.ptrApp.position.y === depthRig.appCoin.position.y;
        const fiber = init('FİZ.11.3.7', { nCore: 1.56, nClad: 1.36, alphaIn: 22 });
        const fiberRig = fiber.context;
        const guided = fiberRig.contact.visible && fiberRig.receiverMaterial.emissiveIntensity > 0
          && fiber.sim.measure(fiber.state).row.at(-1) === 'Tam yansıma';
        Object.assign(fiber.state, { nCore: 1.5, nClad: 1.44, alphaIn: 45 });
        fiber.sim.update3D(vp, fiberRig, fiber.state);
        const leaks = fiberRig.contact.visible && fiberRig.receiverMaterial.emissiveIntensity === 0
          && fiber.sim.measure(fiber.state).row.at(-1) === 'Kabuğa kaçak';
        fiber.state.alphaIn = 5;
        fiber.sim.update3D(vp, fiberRig, fiber.state);
        const fiberShowsActualRoute = guided && leaks && !fiberRig.contact.visible
          && fiberRig.receiverMaterial.emissiveIntensity > 0 && fiber.sim.measure(fiber.state).row.at(-1) === 'Doğrudan geçiş';
        const prism = init('FİZ.11.3.8', { activeScreen: 'prisms', layout: 'single', n: 1.45, angle: 0 });
        const prismRig = prism.context;
        const oneGlass = prismRig.prisms[0].glass.visible && !prismRig.prisms[1].glass.visible && !prismRig.screenPlate.visible;
        Object.assign(prism.state, { activeScreen: 'dispersion', material: 'flint', theta1: 58, apex: 60, recombine: 0 });
        prism.sim.update3D(vp, prismRig, prism.state);
        const spectrumColors = new Set(prismRig.beams.filter(ray => ray.visible).map(ray => ray.material.color.getHex()));
        const prismModelsBothScreens = oneGlass && prismRig.screenPlate.visible && spectrumColors.size === 8
          && prismRig.spots.filter(spot => spot.visible).length > 0;
        const lensBench = init('FİZ.11.3.9', { activeScreen: 'rays', lensType: 'convex', f: 1.8 });
        const lensParts = lensBench.context;
        const explorationMode = lensParts.discoveryPins.every(pin => pin.visible) && !lensParts.fPinR.visible
          && lensParts.laserOut.group.visible && !lensParts.objBox.visible;
        Object.assign(lensBench.state, { activeScreen: 'image', dObj: 2.7, hObj: 0.65 });
        lensBench.sim.update3D(vp, lensParts, lensBench.state);
        const projectsOntoScreen = lensParts.imgCarrier.visible && Math.abs(lensParts.imgCarrier.position.x - 5.4) < 1e-8;
        lensBench.state.dObj = 1.8;
        lensBench.sim.update3D(vp, lensParts, lensBench.state);
        const lensShowsDiscoveryAndFocus = explorationMode && projectsOntoScreen && !lensParts.imgCarrier.visible
          && !lensParts.imgBox.visible && !lensParts.rayVirtual.visible;
        const magnifier = init('FİZ.11.3.10', { lensType: 'convex', fMag: 1.8, dObj: 0.6, hObj: 0.6 });
        const magnifierBench = magnifier.context;
        const measuredMagnification = magnifier.sim.measure(magnifier.state).plot.point.y;
        const magnifiedVirtual = magnifierBench.img.visible && !magnifierBench.imgPost.visible &&
          magnifierBench.extensions[0].visible && Math.abs(measuredMagnification - 1.5) < 1e-8;
        Object.assign(magnifier.state, { fMag: 1.6, dObj: 4.0 });
        magnifier.sim.update3D(vp, magnifierBench, magnifier.state);
        const magnifierShowsCorrectImage = magnifiedVirtual && magnifierBench.imgScreen.visible &&
          !magnifierBench.extensions[0].visible && magnifierBench.img.rotation.z === Math.PI &&
          magnifierBench.focusIndicators.every(({ pick, multiplier }) => Math.abs(pick.position.x - multiplier * 1.6 * 0.52) < 1e-8);
        const eye = init('FİZ.11.3.10-goz', { eyeType: 'myopia', objDist: 4, diopter: 0 });
        const eyeRig = eye.context;
        const myopicFocus = eyeRig.focusDot.position.x < eyeRig.focusScale.position.x && !eyeRig.specConcave.visible;
        eye.state.diopter = -2.75;
        eye.sim.update3D(vp, eyeRig, eye.state);
        const correctiveLensFocuses = eyeRig.focusDot.position.x === eyeRig.focusScale.position.x && eyeRig.specConcave.visible;
        Object.assign(eye.state, { eyeType: 'hyperopia', objDist: 1, diopter: 0 });
        eye.sim.update3D(vp, eyeRig, eye.state);
        const hyperopicFocus = eyeRig.focusDot.position.x > eyeRig.focusScale.position.x;
        eye.state.diopter = 3.5;
        eye.sim.update3D(vp, eyeRig, eye.state);
        const eyeFocusMatchesRetina = myopicFocus && correctiveLensFocuses && hyperopicFocus
          && eyeRig.cursor.position.x === 0 && eyeRig.specConvex.visible;
        const instrument = init('FİZ.11.3.10-zengin', { inst: 'telescope', f1: 60, f2: 5, tube: 16 });
        const opticsRig = instrument.context;
        const telescopeAgrees = !opticsRig.slide.visible && opticsRig.collar.visible && opticsRig.opticalModel.magAbs === 12
          && Math.abs((opticsRig.l2.position.x - opticsRig.focusRing.position.x) /
            (opticsRig.l2.position.x - opticsRig.l1.position.x) - 5 / 65) < 1e-8;
        Object.assign(instrument.state, { inst: 'microscope', f1: 40, f2: 5, tube: 16 });
        instrument.sim.update3D(vp, opticsRig, instrument.state);
        const compoundOpticsUsesSharedFocus = telescopeAgrees && opticsRig.slide.visible && !opticsRig.collar.visible
          && opticsRig.opticalModel.magAbs === 40 && instrument.sim.measure(instrument.state).plot.point.y === 40
          && opticsRig.rays.every(ray => Math.abs(ray[3].quaternion.dot(opticsRig.rays[0][3].quaternion)) > 0.999999);
        const prepared = init('FİZ.11.3.4-destek', { optic: 'lens', zone: '0.6', focal: 25 });
        const preparedRig = prepared.context;
        const virtualOnly = !preparedRig.screen.visible && preparedRig.dashed.every(ray => ray.visible)
          && preparedRig.ray1b.position.x > 0
          && Math.abs(preparedRig.dashed[0].geometry.attributes.position.getX(1) + 37.5 * 0.037) < 1e-6;
        Object.assign(prepared.state, { optic: 'concave', zone: '1.5' });
        prepared.sim.update3D(vp, preparedRig, prepared.state);
        const preparedOpticsShowsCorrectSide = virtualOnly && preparedRig.screen.visible &&
          Math.abs(preparedRig.screen.position.x + 75 * 0.037) < 1e-8 && preparedRig.dashed.every(ray => !ray.visible);
        const planetaryDrop = init('FİZ.11.1.2-zengin', { planet: 'moon', h: 15, vCart: 4 });
        const planetaryRig = planetaryDrop.context;
        planetaryDrop.state.dropTime = 1;
        planetaryDrop.sim.update3D(vp, planetaryRig, planetaryDrop.state, 0);
        const measuredHeight = planetaryDrop.sim.measure(planetaryDrop.state).plot.point.y;
        const synchronousFrames = planetaryRig.ball.position.x === planetaryRig.rig.position.x &&
          planetaryRig.ball.position.y === planetaryRig.refBall.position.y &&
          Math.abs((planetaryRig.ball.position.y - planetaryRig.bottom) / planetaryRig.hScale - measuredHeight) < 1e-9;
        planetaryDrop.state.planet = 'jupiter';
        planetaryDrop.sim.update3D(vp, planetaryRig, planetaryDrop.state, 0);
        const planetaryDropUsesSharedTime = synchronousFrames && planetaryRig.refBall.position.x === planetaryRig.refX
          && Math.abs(planetaryRig.ball.position.y - (planetaryRig.bottom + (15 - 24.79 / 2) * planetaryRig.hScale)) < 1e-8;
        const materialTest = init('FİZ.11.2.4-zengin', { mat: 'ferro', bExt: 50, tempC: 30 });
        const materialRig = materialTest.context;
        const alignedAtRoomTemp = materialRig.response.mRel > 0.8 && materialRig.response.order > 0.8;
        materialTest.state.tempC = 820;
        materialTest.sim.update3D(vp, materialRig, materialTest.state);
        const curieWeakensAlignment = materialRig.response.mRel < 0.1 && materialRig.response.order < 0.12;
        Object.assign(materialTest.state, { mat: 'dia', tempC: 30, bExt: 70 });
        materialTest.sim.update3D(vp, materialRig, materialTest.state);
        const diamagneticOpposes = materialRig.response.mRel < 0 && materialRig.response.order < 0 &&
          materialRig.response.mRel === materialTest.sim.measure(materialTest.state).plot.point.y;
        materialTest.state.bExt = 0;
        materialTest.sim.update3D(vp, materialRig, materialTest.state);
        const magneticMaterialMatchesField = alignedAtRoomTemp && curieWeakensAlignment && diamagneticOpposes
          && materialRig.fields.every(({ wire }) => !wire.visible);
        const detector = init('FİZ.11.2.11-zengin', { scanX: 0, depth: 8, freqKHz: 14, condIdx: 9 });
        const detectorRig = detector.context;
        const centeredSignal = detectorRig.response.signalMv;
        const detectedShallow = detectorRig.detected && detectorRig.receiverMat.emissiveIntensity > 0.4
          && centeredSignal === detector.sim.measure(detector.state).plot.point.y;
        detector.state.depth = 25;
        detector.sim.update3D(vp, detectorRig, detector.state);
        const weakerAtDepth = detectorRig.response.signalMv < centeredSignal && !detectorRig.detected
          && detectorRig.depthPointer.position.y === detectorRig.target.position.y;
        detector.state.scanX = 20;
        detector.sim.update3D(vp, detectorRig, detector.state);
        const positive = detectorRig.response.signalMv;
        detector.state.scanX = -20;
        detector.sim.update3D(vp, detectorRig, detector.state);
        const metalDetectorUsesMeasuredSignal = detectedShallow && weakerAtDepth && positive === detectorRig.response.signalMv;
        const cyclist = init('FİZ.10.1.1-destek', { x0: 10, speed: 6, timeS: 5 });
        const cyclistRig = cyclist.context;
        const traveledTrack = Math.abs(cyclistRig.swept.scale.x - 30 / 140 * 5.5) < 1e-8 &&
          Math.abs(cyclistRig.bike.position.x - (-2.75 + 40 / 140 * 5.5)) < 1e-8;
        cyclist.state.timeS = 0;
        cyclist.sim.update3D(vp, cyclistRig, cyclist.state);
        const cyclistStartsAtIntercept = traveledTrack && !cyclistRig.swept.visible && cyclistRig.bike.position.x === cyclistRig.flag.position.x &&
          cyclist.sim.measure(cyclist.state).plot.point.y === 10;
        const braking = init('FİZ.10.1.3-fren', { surface: 'dry', v0: 20, tReact: 0.6, obstacleDist: 50 });
        const brakeRig = braking.context;
        const brakeZonesCorrect = Math.abs(brakeRig.reactStrip.scale.x - 12 * 9 / 110) < 1e-8
          && Math.abs(brakeRig.brakeStrip.scale.x - (400 / 15) * 9 / 110) < 1e-8;
        Object.assign(braking.state, { surface: 'ice', v0: 22, tReact: 0.8, obstacleDist: 70, x: 68.2, collided: true, t: 3, phase: 'brake' });
        braking.sim.update3D(vp, brakeRig, braking.state);
        const brakingShowsRealPhase = brakeZonesCorrect && brakeRig.skidL.visible && brakeRig.brakeStrip.visible
          && brakeRig.obsBeaconMat.color.getHex() === 0xef4444
          && Math.abs(brakeRig.markers[2].position.x - brakeRig.car.group.position.x) < 1e-8;
        const pursuit = init('FİZ.10.1.3-zengin', { xA0: 20, vA: 10, vB0: 2, aB: 2, timeS: 4 });
        const pursuitRig = pursuit.context;
        const equalSpeedDifferentPosition = pursuitRig.carA.group.position.x > pursuitRig.carB.group.position.x &&
          pursuit.sim.measure(pursuit.state).row[4] === '10.0';
        Object.assign(pursuit.state, { xA0: 16, vA: 10, vB0: 4, aB: 2, timeS: 8 });
        pursuit.sim.update3D(vp, pursuitRig, pursuit.state);
        const pursuitShowsActualMeeting = equalSpeedDifferentPosition && pursuitRig.meetPin.visible &&
          pursuitRig.carA.group.position.x === pursuitRig.carB.group.position.x &&
          pursuitRig.meetPin.position.x === pursuitRig.carB.group.position.x;
        const fuse = init('FİZ.10.3.6', { oven: 1500, iron: 1200, kettle: 0, I_fuse: 16 });
        const fuseStaysClosed = fuse.context.lever.rotation.x < 0;
        const mirror = init('FİZ.11.3.4', { activeScreen: 'rays' });
        const laserOnly = mirror.context.laserIncident.group.visible && mirror.context.laserReflected.group.visible
          && mirror.context.parallel.every(r => !r.incident.group.visible && !r.reflected.group.visible)
          && !mirror.context.focusPin.visible && mirror.context.pins.every(pin => pin.visible);
        Object.assign(mirror.state, { rayMode: 'parallel', pointMode: 'reveal' });
        mirror.sim.update3D(vp, mirror.context, mirror.state);
        const onlySelectedRay = laserOnly && mirror.context.parallel.every(r => r.incident.group.visible && r.reflected.group.visible)
          && !mirror.context.objBox.visible && !mirror.context.laserIncident.group.visible && mirror.context.focusPin.visible;
        Object.assign(mirror.state, { activeScreen: 'image', dObj: 5.4, hObj: 1.3 });
        mirror.sim.update3D(vp, mirror.context, mirror.state);
        const realImageHasScreen = mirror.context.projection.visible && !mirror.context.rayVirtual.visible;
        mirror.state.dObj = 1.3;
        mirror.sim.update3D(vp, mirror.context, mirror.state);
        const mirrorProjectionMatches = realImageHasScreen && !mirror.context.projection.visible && mirror.context.rayVirtual.visible;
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
          emFieldsMatch, waveFitsPortrait, trackShowsPath, atwoodReadoutUpdated, inertiaStationMatches, reactionStationMatches, atomShowsNucleons, waterAgreesWithPlot, zeroAcceleration,
          timedLanes, threeKinematicsTraces, distinctDropTowers, pumpComparison, angleUsesSelectedGravity,
          thresholdResponds, contactAreaMatches, rampTracksLoad, elevatorShowsFreeFall, conicalProjectionMatches, rotorFollowsModel, carTracksSkid, uphillSupportFollows, absLanesShareScale, tunnelMatchesTerminalSpeed, supportPullMatches, vectorComponentsAligned, roadTunnelModelsLoad, cartFrameMatches, zeroCharge, calibratedElectrodeGap, fieldProbeRespectsClearance, cageControlsReading, magnetCompassMatches, compassCarrierWorks, parallelWireBends, coilDensityAffectsProbe, relayContactsMeet, weakRelayOpen, overloadedCrane, coilRespondsWhenOff, magneticForceTracksAngle, rotorShowsCommutation, fluxProjectionMatches, inductionNeedsMotion, stoppingCutsCurrent, alternatorTracksVoltage, transformerRespectsLoad, gridDeliversRemainingPower, photometerTracksTilt, periscopeUsesBothMirrors, sphericalMirrorSharesRayGeometry, snellDetectorMatchesInterface, refractometerTracksShift, depthReversesWithIndex, fiberShowsActualRoute, prismModelsBothScreens, lensShowsDiscoveryAndFocus, magnifierShowsCorrectImage, eyeFocusMatchesRetina, compoundOpticsUsesSharedFocus, preparedOpticsShowsCorrectSide, planetaryDropUsesSharedTime, magneticMaterialMatchesField, metalDetectorUsesMeasuredSignal, cyclistStartsAtIntercept, brakingShowsRealPhase, pursuitShowsActualMeeting, fuseStaysClosed, onlySelectedRay, mirrorProjectionMatches, planeShowsBothExperiments, quakeWaitsForArrival,
          fixedPulseAnchored, freeEndMoves, waveMatchesWavelength, longitudinalParticlesKeepOrder
        };
      } finally {
        vp.dispose();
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
      const earnedInSimulation = earned();
      document.querySelector('[data-learning="task"]').click();
      save.click();
      const earnedAfterChange = earned();
      document.querySelector('[data-learning="simulation"]').click();
      return { earnedAtDefault, earnedInSimulation, earnedAfterChange };
    })()`);
    if (badge.earnedAtDefault || badge.earnedInSimulation || !badge.earnedAfterChange) throw new Error(`Mission evidence check failed: ${JSON.stringify(badge)}`);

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
      await new Promise(resolve => requestAnimationFrame(resolve));
      if (document.activeElement !== document.getElementById('simGraphHeading')) throw Error('Graph focus missing');
      document.getElementById('btnOpenMeasurementTable').click();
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

    console.log('--- Timeline, energy, keyboard tracking and two-tab classroom reports ---');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await evaluate(`(async () => {
      const q = selector => document.querySelector(selector);
      const click = selector => q(selector).click();
      const load = code => __loadSimulation__(__ALL_SIMS__.find(s => s.code === code), null, '2d');
      const assert = (ok, message) => { if (!ok) throw Error(message); };
      load('FİZ.11.1.1');
      q('#splitSpeedSelect').value = '1';
      q('#splitSpeedSelect').dispatchEvent(new Event('change'));
      for (let i = 0; i < 30; ++i) click('#btnStep');
      if (!__appState__.timelineOpen) click('#btnToggleTimeline');
      click('#btnStepBack');
      assert(__appState__.simState.simT > 0.85 && __appState__.simState.simT < 1, 'Timeline reset instead of seeking');
      click('#btnToggleTimeline');
      load('FİZ.9.2.4');
      // Keep the control focusable so it can explain why no energy data is available.
      assert(!__appState__.energyAvailable && q('#btnToggleEnergy').getAttribute('aria-disabled') === 'true', 'Angle counted as heat');
      click('#btnToggleEnergy');
      assert(q('#energyHud').classList.contains('hidden') && q('#btnToggleEnergy').getAttribute('aria-pressed') === 'false', 'Unavailable energy panel opened');
      load('FİZ.9.4.3');
      if (!__appState__.energyHudOpen) click('#btnToggleEnergy');
      assert(q('#energyHud').innerText.includes('240.00 kJ'), 'Reference heat replaced measured heat');
      click('#btnToggleEnergy');
      load('FİZ.10.3.1');
      const wait = async (check, description) => {
        for (let i=0; i<120; ++i) {
          if (check()) return;
          await new Promise(resolve => setTimeout(resolve, 250));
        }
        throw Error('Timed out waiting for ' + description);
      };
      click('#btnOpenVideoTracker');
      const key = (el, key, code) => el.dispatchEvent(new KeyboardEvent('keydown', {key, code, bubbles:true, cancelable:true}));
      await wait(() => q('#btnVtClear'), 'video tracker');
      q('#btnVtClear').focus();
      assert(key(q('#btnVtClear'), ' ', 'Space'), 'Button space key captured');
      assert(q('#btnVtUpload').tabIndex === 0, 'Upload inaccessible');
      const canvas = q('#vtStageCanvas');
      canvas.focus();
      key(canvas, 'ArrowRight', 'ArrowRight');
      key(canvas, 'Enter', 'Enter');
      assert(q('#vtCursor').textContent.includes('361') && q('#vtTableBody tr'), 'Keyboard mark missing');
      click('#btnCloseVideoTracker');
      click('#btnOpenClassroomPoll');
      await wait(() => q('[data-cls-link]')?.value, 'classroom link');
      const url = q('[data-cls-link]').value;
      click('[data-cls-close]');
      const student = window.open(url);
      try {
        await wait(() => student.document.querySelector('[data-stu-choice]'), 'student choices');
        student.document.querySelector('[data-stu-choice]').click();
        student.document.querySelector('[data-stu-submit]').click();
        await wait(() => student.document.body.innerText.includes('Yanıtınız kaydedildi'), 'classroom acknowledgement');
      } finally { student.close(); }
      click('#btnExportReport');
      assert(q('.rpt-poll-card')?.textContent.includes('Toplam 1'), 'Report omitted received vote');
      click('#btnCloseReportModal');
      click('#btnOpenClassroomPoll');
      click('[data-cls-reset]');
      click('[data-cls-close]');
      click('#btnExportReport');
      assert(!q('.rpt-poll-card'), 'Report retained previous round');
      click('#btnCloseReportModal');
    })()`);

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
    // Prime one lesson in each voice through a range request, as an audio player would.
    await evaluate(`(async () => {
      for (const dir of ['tr', 'tr-ahmet']) {
        const response = await fetch('assets/audio/' + dir + '/fiz-9-1-1.mp3', { headers: { Range: 'bytes=0-31' } });
        if (response.status !== 206 || (await response.arrayBuffer()).byteLength !== 32) {
          throw new Error('Audio range request failed for ' + dir);
        }
      }
    })()`);
    await send('Network.clearBrowserCache');
    await send('Network.emulateNetworkConditions', {
      offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0
    });
    await send('Page.navigate', { url: new URL('index.html?sim=F%C4%B0Z.11.1.9', baseUrl).href });
    await waitForAppReady();
    if (!await evaluate("navigator.onLine === false && __appState__.activeSim.code === 'FİZ.11.1.9'")) {
      throw new Error('Offline experiment link did not open');
    }
    await evaluate(`(async () => {
      const ctx = new OfflineAudioContext(1, 1, 8000);
      const manifest = await (await fetch('assets/offline-media.json')).json();
      const guides = Object.keys(manifest).filter(name => name.startsWith('assets/audio/ekin/'));
      if (guides.length !== 9) throw new Error('Ekin guides missing');
      const paths = [...guides, 'assets/audio/tr/fiz-9-1-1.mp3', 'assets/audio/tr-ahmet/fiz-9-1-1.mp3'];
      for (const path of paths) {
        const recording = await fetch(path + '?v=' + manifest[path].slice(0, 12));
        const data = await ctx.decodeAudioData(await recording.arrayBuffer());
        if (data.duration < 5) throw new Error('Incomplete offline audio ' + path);
      }
    })()`);
    if (!await evaluate(`(async () => {
      const seen = new Set();
      for (const sim of window.__ALL_SIMS__) {
        const id = sim.grade + '-' + sim.curriculumUnit;
        if (seen.has(id)) continue;
        window.__selectSimulation__(sim);
        const images = [...document.querySelectorAll('#modeChooser[open] img')];
        await Promise.all(images.map(img => img.decode()));
        if (images.length !== 2 || !images.every(img => img.naturalWidth > 0 && img.currentSrc.includes('/units/' + id + '-'))) return false;
        document.getElementById('modeChooser').close();
        seen.add(id);
      }
      return seen.size === 15;
    })()`)) throw new Error('Missing mode illustrations offline');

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
    try {
      fs.rmSync(chromeProfile, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 });
    } catch (_) {}
  }
})();
