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
  '--remote-debugging-port=9233',
  '--enable-unsafe-swiftshader',
  '--use-angle=swiftshader',
  '--no-first-run',
  '--disable-extensions',
  '--disable-background-networking',
  '--disable-gpu-compositing',
  `--user-data-dir=${chromeProfile}`,
  'about:blank'
]);

async function waitForTab() {
  for (let i = 0; i < 30; i++) {
    try {
      const r = await fetch('http://127.0.0.1:9233/json');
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
    const errors = [];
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
        errors.push(m.params.exceptionDetails);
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
        console.error('Evaluate Exception:', res.exceptionDetails.exception ? res.exceptionDetails.exception.description : res.exceptionDetails.text);
        throw new Error(res.exceptionDetails.text || 'Evaluation failed');
      }
      return res.result.value;
    }

    async function captureScreenshot(path) {
      const s = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      fs.writeFileSync(path, Buffer.from(s.data, 'base64'));
      console.log('Saved screenshot:', path);
    }

    async function waitForAppReady() {
      for (let i = 0; i < 60; i++) {
        try {
          const ready = await evaluate(`Boolean(window.__appState__ && window.__selectSimulation__)`);
          if (ready) return true;
        } catch (_) {}
        await new Promise(r => setTimeout(r, 100));
      }
      throw new Error('App ready timeout');
    }

    await send('Emulation.setDeviceMetricsOverride', {
      width: 1366,
      height: 768,
      deviceScaleFactor: 2,
      mobile: false
    });

    console.log('--- TEST 1: Launch Plane Mirror Sim and Verify PhET Screen Chooser in Modal ---');
    await send('Page.navigate', { url: new URL('index.html?sim=F%C4%B0Z.11.3.2', baseUrl).href });
    await waitForAppReady();
    await new Promise(r => setTimeout(r, 500));

    const modalCheck = await evaluate(`(() => {
      const modal = document.getElementById('simGuideModal');
      if (!modal.classList.contains('hidden') || __appState__.learningMode !== 'simulation') {
        throw new Error('A direct link must open the experiment in simulation mode');
      }
      document.getElementById('btnQuickGuide').click();
      const chooser = document.getElementById('guideScreenChooser');
      const cards = Array.from(document.querySelectorAll('.chooser-card'));
      return {
        modalVisible: modal && !modal.classList.contains('hidden'),
        chooserVisible: chooser && !chooser.classList.contains('hidden'),
        cardCount: cards.length,
        cardLabels: cards.map(c => c.querySelector('.chooser-card-title')?.textContent.trim())
      };
    })()`);

    console.log('Modal check:', JSON.stringify(modalCheck));
    if (!modalCheck.modalVisible || !modalCheck.chooserVisible || modalCheck.cardCount < 2) {
      throw new Error('PhET Screen Chooser was not displayed properly in guide modal!');
    }

    await captureScreenshot(`${artifactDir}/mirror_phet_modal_chooser.png`);

    console.log('\n--- TEST 2: Launch Screen 1: Yansıma Yasası (Pure Laser, No Candle Clutter) ---');
    // Click Screen 1 card
    await evaluate(`(() => {
      const cardBtn = document.querySelector('.chooser-card[data-screen-id="reflection"] .chooser-card-btn');
      if (cardBtn) cardBtn.click();
    })()`);
    await new Promise(r => setTimeout(r, 500));

    const screen1Check = await evaluate(`(() => {
      const activeScreen = window.__appState__.simState.activeScreen;
      const tabs = Array.from(document.querySelectorAll('.screen-tab-btn'));
      const activeTab = document.querySelector('.screen-tab-btn.active')?.getAttribute('data-screen-id');
      const hasThetaI = Boolean(document.querySelector('[data-ctrl-id="thetaI"]'));
      const hasDObj = Boolean(document.querySelector('[data-ctrl-id="dObj"]'));
      const hasHObj = Boolean(document.querySelector('[data-ctrl-id="hObj"]'));
      const metrics = window.__appState__.activeSim.measure(window.__appState__.simState);

      return {
        activeScreen,
        activeTab,
        tabCount: tabs.length,
        hasThetaI,
        hasDObj,
        hasHObj,
        plotTitle: metrics.plot?.title,
        metricLabels: metrics.metrics.map(m => m.label)
      };
    })()`);

    console.log('Screen 1 Check (Reflection):', JSON.stringify(screen1Check));
    if (screen1Check.activeScreen !== 'reflection' || screen1Check.activeTab !== 'reflection') {
      throw new Error('Screen 1 not active!');
    }
    if (!screen1Check.hasThetaI || screen1Check.hasDObj || screen1Check.hasHObj) {
      throw new Error('Controls filtering failed for Screen 1 (dObj or hObj is still visible!)');
    }

    await captureScreenshot(`${artifactDir}/plane_mirror_screen1_reflection.png`);

    console.log('\n--- TEST 3: Switch to Screen 2: Görüntü Oluşumu via On-Stage PhET Tabs ---');
    await evaluate(`(() => {
      const tab2 = document.querySelector('.screen-tab-btn[data-screen-id="image"]');
      if (tab2) tab2.click();
    })()`);
    await new Promise(r => setTimeout(r, 500));

    const screen2Check = await evaluate(`(() => {
      const activeScreen = window.__appState__.simState.activeScreen;
      const activeTab = document.querySelector('.screen-tab-btn.active')?.getAttribute('data-screen-id');
      const hasThetaI = Boolean(document.querySelector('[data-ctrl-id="thetaI"]'));
      const hasDObj = Boolean(document.querySelector('[data-ctrl-id="dObj"]'));
      const hasHObj = Boolean(document.querySelector('[data-ctrl-id="hObj"]'));
      const metrics = window.__appState__.activeSim.measure(window.__appState__.simState);

      return {
        activeScreen,
        activeTab,
        hasThetaI,
        hasDObj,
        hasHObj,
        plotTitle: metrics.plot?.title,
        metricLabels: metrics.metrics.map(m => m.label)
      };
    })()`);

    console.log('Screen 2 Check (Image):', JSON.stringify(screen2Check));
    if (screen2Check.activeScreen !== 'image' || screen2Check.activeTab !== 'image') {
      throw new Error('Screen 2 not active!');
    }
    if (screen2Check.hasThetaI || !screen2Check.hasDObj || !screen2Check.hasHObj) {
      throw new Error('Controls filtering failed for Screen 2 (thetaI should be hidden, dObj and hObj should be visible!)');
    }

    await captureScreenshot(`${artifactDir}/plane_mirror_screen2_image.png`);

    const replay = await evaluate(`(() => {
      if (!window.__appState__.timelineOpen) document.querySelector('#btnToggleTimeline').click();
      for (let i = 0; i < 12; ++i) document.querySelector('#btnStep').click();
      const slider = document.querySelector('#timelineSlider');
      const seek = index => {
        slider.value = index;
        slider.dispatchEvent(new Event('input'));
        return [window.__appState__.simState.activeScreen,
          document.querySelector('.screen-tab-btn[aria-selected="true"]').dataset.screenId,
          Boolean(document.querySelector('[data-ctrl-id="thetaI"]')),
          Boolean(document.querySelector('[data-ctrl-id="dObj"]'))];
      };
      const result = [seek(0), seek(slider.max)];
      document.querySelector('#btnToggleTimeline').click();
      return result;
    })()`);
    const expectedReplay = [['reflection', 'reflection', true, false], ['image', 'image', false, true]];
    if (JSON.stringify(replay) !== JSON.stringify(expectedReplay)) {
      throw new Error('Timeline screen controls out of sync: ' + JSON.stringify(replay));
    }

    console.log('\n--- TEST 4: Keyboard Shortcut (Press 1 to return to Screen 1) ---');
    const dispatchInfo = await evaluate(`(() => {
      const ev = new KeyboardEvent('keydown', { key: '1', bubbles: true, cancelable: true });
      const notCancelled = window.dispatchEvent(ev);
      const lazyModals = ['paramSweepModal', 'liveSensorModal', 'videoTrackerModal', 'challengeHubModal', 'conceptMapModal']
        .map(id => {
          const el = document.getElementById(id);
          return el ? { id, display: getComputedStyle(el).display } : null;
        }).filter(Boolean);
      return {
        notCancelled,
        defaultPrevented: ev.defaultPrevented,
        lazyModals,
        activeSimCode: window.__appState__.activeSim?.code,
        screens: window.__appState__.activeSim?.screens?.map(s => s.id),
      };
    })()`);
    await new Promise(r => setTimeout(r, 400));

    const keyCheck = await evaluate(`(() => ({
      activeScreen: window.__appState__.simState.activeScreen,
      homeHidden: document.getElementById('homeView')?.classList.contains('hidden'),
      activeEl: document.activeElement?.tagName + '#' + (document.activeElement?.id || ''),
      openModals: [...document.querySelectorAll('.modal-overlay:not(.hidden), #socraticHubModal:not(.hidden), #ekinFizHomeModal:not(.hidden), #sandboxLabModal:not(.hidden), #tf7CmdPalette.is-open, #classroomSessionModal[open]')].map(el => el.id)
    }))()`);
    console.log('Screen after pressing 1:', keyCheck.activeScreen);
    if (keyCheck.activeScreen !== 'reflection') {
      throw new Error('Keyboard shortcut 1 failed to switch back to reflection screen! State: ' + JSON.stringify({ ...keyCheck, ...dispatchInfo }));
    }

    console.log('\n--- TEST 5: Verify Spherical Mirrors (FİZ.11.3.4) PhET Screens ---');
    await evaluate(`(() => {
      window.__selectSimulation__('FİZ.11.3.4');
      document.querySelector('#modeChooser[open] [data-choose="simulation"]').click();
    })()`);
    await new Promise(r => setTimeout(r, 400));
    // Click start sim in modal
    await evaluate(`(() => {
      const btn = document.getElementById('btnGuideStart') || document.getElementById('btnGuideEnter');
      if (btn) btn.click();
    })()`);
    await new Promise(r => setTimeout(r, 400));

    // Screen 1: Rays
    const sphRays = await evaluate(`(() => {
      const tab1 = document.querySelector('.screen-tab-btn[data-screen-id="rays"]');
      if (tab1) tab1.click();
      return {
        activeScreen: window.__appState__.simState.activeScreen,
        hasRayH: Boolean(document.querySelector('[data-ctrl-id="rayH"]')),
        hasDObj: Boolean(document.querySelector('[data-ctrl-id="dObj"]'))
      };
    })()`);
    console.log('Spherical Mirror Screen 1 (Rays):', JSON.stringify(sphRays));
    if (sphRays.activeScreen !== 'rays' || !sphRays.hasRayH || sphRays.hasDObj) {
      throw new Error('Spherical mirror Screen 1 controls incorrect!');
    }
    await captureScreenshot(`${artifactDir}/spherical_mirror_screen1_rays.png`);

    // Screen 2: Image
    const sphImg = await evaluate(`(() => {
      const tab2 = document.querySelector('.screen-tab-btn[data-screen-id="image"]');
      if (tab2) tab2.click();
      return {
        activeScreen: window.__appState__.simState.activeScreen,
        hasRayH: Boolean(document.querySelector('[data-ctrl-id="rayH"]')),
        hasDObj: Boolean(document.querySelector('[data-ctrl-id="dObj"]'))
      };
    })()`);
    console.log('Spherical Mirror Screen 2 (Image):', JSON.stringify(sphImg));
    if (sphImg.activeScreen !== 'image' || sphImg.hasRayH || !sphImg.hasDObj) {
      throw new Error('Spherical mirror Screen 2 controls incorrect!');
    }
    await captureScreenshot(`${artifactDir}/spherical_mirror_screen2_image.png`);

    const presetChecks = await evaluate(`(() => {
      let checks = 0;
      for (const code of ['FİZ.11.3.2', 'FİZ.11.3.4', 'FİZ.11.3.8', 'FİZ.11.3.9', 'FİZ.11.1.4', 'FİZ.12.1.3']) {
        const sim = window.__ALL_SIMS__.find(s => s.code === code);
        window.__loadSimulation__(sim, null, '2d');
        for (const { id } of sim.screens) {
          const select = () => document.querySelector('.screen-tab-btn[data-screen-id="' + id + '"]').click();
          select();
          const visible = sim.presets.filter(pr => !pr.screen || pr.screen === id ||
            (id === 'combined' && ['reflection', 'image', 'rays'].includes(pr.screen)));
          if (document.querySelectorAll('.preset-chip').length !== visible.length) return code + ' presets on ' + id;
          if (id === 'combined' && document.querySelector('[data-ctrl-id="mirrorTilt"]')) return 'Periscope controls in combined view';
          for (const [index, pr] of visible.entries()) {
            select();
            document.querySelectorAll('.preset-chip')[index].click();
            const state = window.__appState__.simState;
            const target = pr.targetScreen || id;
            if (state.activeScreen !== target || document.querySelector('.screen-tab-btn.active').dataset.screenId !== target)
              return code + ' screen for ' + pr.label;
            for (const [key, value] of Object.entries(pr.values)) {
              if (state[key] !== value) return code + ' ' + pr.label + ' ' + key;
            }
            if (pr.values.contactMs === 110 && !document.querySelector('[data-ctrl-id="contactMs"]')) return 'Hidden contact time';
            if (pr.values.lawMode === 'second' && !document.querySelector('[data-ctrl-id="muS"]')) return 'Hidden friction';
            checks++;
          }
        }
      }
      return checks;
    })()`);
    if (!Number.isInteger(presetChecks) || !presetChecks) throw new Error('Preset check failed: ' + presetChecks);
    console.log('Verified screen and values for', presetChecks, 'preset selections.');

    console.log('\n🎉 ALL PHET SCREEN SELECTION & SEPARATION TESTS PASSED PERFECTLY!');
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
