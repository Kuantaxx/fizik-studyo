/**
 * TYMM Fizik Stüdyo — Canlı Sensörler Modülü (#1)
 *  Sekme 1: Canlı Mikrofon Spektrumu (Web Audio API AnalyserNode, FFT + Osiloskop + Nota)
 *  Sekme 2: Telefon Eğim & İvme Sensörü (DeviceOrientation / DeviceMotion + Sanal Pad)
 */
import { formatMathHTML } from './canvas2d.js';
import { captureFocusOpener, focusDialogInitial, restoreFocusOpener, trapDialogTabKey } from './dialog_focus.js';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const G_STD = 9.81;

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function snapToStep(value, min, max, step) {
  const clamped = clamp(value, min, max);
  if (!step || step <= 0) return Number(clamped.toFixed(3));
  const steps = Math.round((clamped - min) / step);
  const snapped = clamp(min + steps * step, min, max);
  const decimals = String(step).includes('.') ? String(step).split('.')[1].length : 0;
  return Number(snapped.toFixed(Math.min(4, decimals + 1)));
}

function freqToNoteInfo(freq) {
  if (!Number.isFinite(freq) || freq < 20 || freq > 10000) {
    return { note: '—', cents: 0 };
  }
  const midiFloat = 69 + 12 * Math.log2(freq / 440);
  const midi = Math.round(midiFloat);
  const cents = Math.round((midiFloat - midi) * 100);
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return { note: `${name}${octave}`, cents };
}

/**
 * Normalized autocorrelation pitch detector for clean fundamental estimation.
 */
function detectPitchAutocorrelation(buf, sampleRate) {
  const n = buf.length;
  let rms = 0;
  for (let i = 0; i < n; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / n);
  if (rms < 0.006) return { freq: 0, rms };

  const minLag = Math.max(8, Math.floor(sampleRate / 2400));
  const maxLag = Math.min(Math.floor(n / 2), Math.floor(sampleRate / 55));

  let bestLag = -1;
  let bestCorr = 0;
  let prevCorr = 0;
  let foundDip = false;

  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < n - lag; i++) {
      const a = buf[i];
      const b = buf[i + lag];
      sum += a * b;
      normA += a * a;
      normB += b * b;
    }
    const denom = Math.sqrt(normA * normB) || 1;
    const corr = sum / denom;

    if (corr < 0.3) foundDip = true;
    if (foundDip && corr > bestCorr && corr > 0.52 && corr > prevCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
    prevCorr = corr;
  }

  if (bestLag <= 0) return { freq: 0, rms };

  // Parabolic interpolation around bestLag for sub-sample accuracy
  const corrAt = (lag) => {
    let sum = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < n - lag; i++) {
      const a = buf[i];
      const b = buf[i + lag];
      sum += a * b;
      normA += a * a;
      normB += b * b;
    }
    return sum / (Math.sqrt(normA * normB) || 1);
  };

  let refinedLag = bestLag;
  if (bestLag > minLag && bestLag < maxLag) {
    const cPrev = corrAt(bestLag - 1);
    const cMid = bestCorr;
    const cNext = corrAt(bestLag + 1);
    const shiftDen = cPrev - 2 * cMid + cNext;
    if (Math.abs(shiftDen) > 1e-6) {
      refinedLag = bestLag + 0.5 * (cPrev - cNext) / shiftDen;
    }
  }

  return { freq: sampleRate / refinedLag, rms };
}

function findFrequencyControl(sim) {
  if (!sim || !Array.isArray(sim.controls)) return null;
  const exactIds = new Set([
    'f', 'freq', 'frequency', 'fwave', 'fsource', 'fsound', 'f0', 'fo', 'fs', 'omega', 'w'
  ]);
  for (const c of sim.controls) {
    if (c.type === 'select' || c.type === 'checkbox') continue;
    const id = String(c.id || '').toLowerCase();
    if (exactIds.has(id)) return c;
  }
  for (const c of sim.controls) {
    if (c.type === 'select' || c.type === 'checkbox') continue;
    const id = String(c.id || '').toLowerCase();
    const label = String(c.label || '').toLowerCase();
    const unit = String(c.unit || '').toLowerCase();
    if (
      id.includes('freq') ||
      id.includes('omega') ||
      unit.includes('hz') ||
      unit.includes('rad/s') ||
      label.includes('frekans') ||
      label.includes('açısal hız')
    ) {
      return c;
    }
  }
  return null;
}

function findTiltControl(sim) {
  if (!sim || !Array.isArray(sim.controls)) return null;
  const exactIds = new Set([
    'theta', 'angle', 'angledeg', 'inclinedeg', 'incline', 'tilt', 'slope', 'alpha', 'phi', 'a', 'accel', 'acceleration'
  ]);
  for (const c of sim.controls) {
    if (c.type === 'select' || c.type === 'checkbox') continue;
    const id = String(c.id || '').toLowerCase();
    if (exactIds.has(id)) return c;
  }
  for (const c of sim.controls) {
    if (c.type === 'select' || c.type === 'checkbox') continue;
    const id = String(c.id || '').toLowerCase();
    const label = String(c.label || '').toLowerCase();
    const unit = String(c.unit || '').toLowerCase();
    if (
      id.includes('angle') ||
      id.includes('theta') ||
      id.includes('incline') ||
      id.includes('tilt') ||
      id.includes('accel') ||
      unit.includes('°') ||
      unit.includes('deg') ||
      unit.includes('m/s²') ||
      unit.includes('m/s2') ||
      label.includes('açı') ||
      label.includes('eğim') ||
      label.includes('ivme')
    ) {
      return c;
    }
  }
  return null;
}

function ensureStyles() {
  if (document.getElementById('tf7LiveSensorsStyle')) return;
  const style = document.createElement('style');
  style.id = 'tf7LiveSensorsStyle';
  style.textContent = `
    #liveSensorModal .tf7-cm-dialog {
      width: min(920px, 95vw);
      max-height: 90vh;
    }
    .tf7-ls-body {
      padding: 16px 18px;
      overflow: auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      font-family: var(--tf7-sans, system-ui, sans-serif);
    }
    .tf7-ls-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .tf7-ls-btn {
      padding: 7px 12px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel2, #E9E6DD);
      color: var(--tf7-ink, #15171A);
      font: 700 12.5px var(--tf7-sans, system-ui, sans-serif);
      cursor: pointer;
      transition: background-color 0.12s ease, border-color 0.12s ease;
    }
    .tf7-ls-btn:hover { background: var(--tf7-hover, #E0DCD1); }
    .tf7-ls-btn.primary {
      background: var(--tf7-orange-bg, #0F6B63);
      border-color: var(--tf7-orange, #0F6B63);
      color: #fff;
    }
    .tf7-ls-btn.primary:hover {
      background: var(--tf7-orange-hover, #DF4200);
    }
    .tf7-ls-btn.active {
      background: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
      border-color: var(--tf7-active-bg, #15171A);
    }
    .tf7-ls-metrics {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 10px;
    }
    .tf7-ls-card {
      padding: 10px 12px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      background: var(--tf7-panel2, #E9E6DD);
    }
    .tf7-ls-card-label {
      font: 700 10.5px var(--tf7-mono, 'Space Mono', monospace);
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-ls-card-val {
      margin-top: 4px;
      font: 700 18px var(--tf7-mono, 'Space Mono', monospace);
      color: var(--tf7-ink, #15171A);
    }
    .tf7-ls-canvas-wrap {
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: #0D1117;
      overflow: hidden;
      position: relative;
    }
    .tf7-ls-canvas {
      display: block;
      width: 100%;
      height: 290px;
    }
    .tf7-ls-status {
      font: 500 12px var(--tf7-mono, 'Space Mono', monospace);
      color: var(--tf7-mut, #50565E);
      padding: 8px 10px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel2, #E9E6DD);
      border-left: 3px solid var(--tf7-orange, #0F6B63);
    }
    .tf7-ls-tone-row {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      font: 600 12px var(--tf7-mono, 'Space Mono', monospace);
    }
    .tf7-ls-tilt-grid {
      display: grid;
      grid-template-columns: minmax(220px, 280px) 1fr;
      gap: 14px;
      align-items: stretch;
    }
    @media (max-width: 720px) {
      .tf7-ls-tilt-grid { grid-template-columns: 1fr; }
    }
    .tf7-ls-level-canvas {
      display: block;
      width: 100%;
      height: 240px;
      background: #0D1117;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
    }
    .tf7-ls-pad-box {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 12px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      background: var(--tf7-panel2, #E9E6DD);
    }
    .tf7-ls-pad {
      position: relative;
      height: 128px;
      border-radius: var(--tf7-r, 4px);
      border: 1px dashed var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      cursor: crosshair;
      touch-action: none;
      user-select: none;
    }
    .tf7-ls-pad-dot {
      position: absolute;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: var(--tf7-orange-bg, #0F6B63);
      border: 2px solid #fff;
      box-shadow: 0 2px 6px rgba(0,0,0,0.35);
      transform: translate(-50%, -50%);
      pointer-events: none;
    }
    .tf7-ls-switch {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font: 700 12.5px var(--tf7-sans, system-ui, sans-serif);
      cursor: pointer;
      padding: 6px 10px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel2, #E9E6DD);
    }
    .tf7-ls-db-bar {
      height: 6px;
      margin-top: 6px;
      border-radius: 3px;
      background: rgba(128,128,128,0.22);
      overflow: hidden;
    }
    .tf7-ls-db-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #10B981 0%, #F59E0B 65%, #E11D48 100%);
      transition: width 0.08s linear;
    }
  `;
  document.head.appendChild(style);
}

export function createLiveSensorsModal({
  getActiveSim,
  getSimState,
  onApplyControl,
  onAnnounce
} = {}) {
  let modalEl = null;
  let isOpen = false;
  let activeTab = 'mic'; // 'mic' | 'tilt'

  // Audio state
  let audioCtx = null;
  let analyser = null;
  let micStream = null;
  let micSource = null;
  let micRequestId = 0;
  let testOsc = null;
  let testGain = null;
  let audioMode = 'idle'; // 'idle' | 'mic' | 'tone'
  let testToneFreq = 440;
  let detectedFreq = 0;
  let detectedDb = -90;
  let timeBuf = null;
  let freqBuf = null;

  function handlePageHide() {
    stopAudio();
    stopTiltSensor();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', handlePageHide);
  }

  // Tilt / Motion state
  let sensorActive = false;
  let linkTiltToSim = false;
  let betaDeg = 0; // -45 .. +45
  let gammaDeg = 0; // -45 .. +45
  let ax = 0;
  let ay = 0;
  let az = G_STD;
  let lastLinkPushTs = 0;
  let lastPushedVal = null;

  let rafId = 0;
  let statusText = 'Mikrofonu başlatın veya Test Tonu (440 Hz) ile spektrumu deneyin.';
  let tiltStatusText = 'Telefon sensörünü başlatın ya da masaüstünde sanal eğim padini sürükleyin.';
  let openerEl = null;

  function onKeyDown(ev) {
    if (!isOpen) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      close();
      return;
    }
    trapDialogTabKey(ev, modalEl);
  }

  function stopAudio() {
    micRequestId += 1;
    if (testOsc) {
      try { testOsc.stop(); } catch (_) {}
      try { testOsc.disconnect(); } catch (_) {}
      testOsc = null;
    }
    if (testGain) {
      try { testGain.disconnect(); } catch (_) {}
      testGain = null;
    }
    if (micSource) {
      try { micSource.disconnect(); } catch (_) {}
      micSource = null;
    }
    if (micStream) {
      micStream.getTracks().forEach((t) => {
        try { t.stop(); } catch (_) {}
      });
      micStream = null;
    }
    if (audioCtx) {
      try { audioCtx.close(); } catch (_) {}
      audioCtx = null;
    }
    analyser = null;
    timeBuf = null;
    freqBuf = null;
    audioMode = 'idle';
  }

  function ensureAudioContext() {
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return null;
    if (!audioCtx) {
      audioCtx = new AudioContextCtor();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.78;
      timeBuf = new Float32Array(analyser.fftSize);
      freqBuf = new Uint8Array(analyser.frequencyBinCount);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function startTestTone(freq = testToneFreq) {
    stopAudio();
    testToneFreq = clamp(Number(freq) || 440, 80, 2200);
    const ctx = ensureAudioContext();
    if (!ctx || !analyser) {
      statusText = 'Web Audio API desteklenmiyor — sentetik önizleme aktif.';
      audioMode = 'tone';
      detectedFreq = testToneFreq;
      detectedDb = -18;
      updateUIState();
      return;
    }
    testOsc = ctx.createOscillator();
    testGain = ctx.createGain();
    testOsc.type = 'sine';
    testOsc.frequency.setValueAtTime(testToneFreq, ctx.currentTime);
    testGain.gain.setValueAtTime(0.14, ctx.currentTime);
    testOsc.connect(testGain);
    testGain.connect(analyser);
    // Keep silent or very soft? Connect to destination at low gain so user hears faint reference tone
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.06, ctx.currentTime);
    testGain.connect(outGain);
    outGain.connect(ctx.destination);
    testOsc.start();
    audioMode = 'tone';
    statusText = `Sentetik Test Tonu aktif (${Math.round(testToneFreq)} Hz).`;
    onAnnounce?.(`Test tonu başlatıldı: ${Math.round(testToneFreq)} Hz`);
    updateUIState();
  }

  async function startMicrophone() {
    stopAudio();
    const requestId = ++micRequestId;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      statusText = 'Mikrofon erişimi bulunamadı. İstersen Test Tonu (440 Hz) düğmesini kullanabilirsin.';
      updateUIState();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });
      if (!isOpen || requestId !== micRequestId) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      if (micStream && micStream !== stream) {
        micStream.getTracks().forEach((t) => t.stop());
      }
      const ctx = ensureAudioContext();
      if (!ctx || !analyser) {
        stream.getTracks().forEach((t) => t.stop());
        startTestTone(440);
        return;
      }
      micStream = stream;
      micSource = ctx.createMediaStreamSource(stream);
      micSource.connect(analyser);
      audioMode = 'mic';
      statusText = 'Canlı mikrofon dinleniyor — ses çıkarın veya diyapazon yaklaştırın.';
      onAnnounce?.('Canlı mikrofon spektrumu başlatıldı.');
      updateUIState();
    } catch (err) {
      statusText = 'Mikrofon izni verilmedi veya cihaz yok. İstersen Test Tonu (440 Hz) düğmesini kullanabilirsin.';
      updateUIState();
    }
  }

  function handleDeviceOrientation(ev) {
    if (typeof ev.beta === 'number') {
      betaDeg = clamp(ev.beta, -45, 45);
    }
    if (typeof ev.gamma === 'number') {
      gammaDeg = clamp(ev.gamma, -45, 45);
    }
    syncTiltAccelFromAngles();
    pushTiltToSimIfLinked();
  }

  function handleDeviceMotion(ev) {
    const acc = ev.accelerationIncludingGravity || ev.acceleration;
    if (acc && typeof acc.x === 'number' && typeof acc.y === 'number' && typeof acc.z === 'number') {
      ax = acc.x;
      ay = acc.y;
      az = acc.z;
    }
  }

  function syncTiltAccelFromAngles() {
    const bRad = (betaDeg * Math.PI) / 180;
    const gRad = (gammaDeg * Math.PI) / 180;
    ax = G_STD * Math.sin(gRad);
    ay = G_STD * Math.sin(bRad);
    az = G_STD * Math.cos(bRad) * Math.cos(gRad);
  }

  async function startTiltSensor() {
    stopTiltSensor();
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const res = await DeviceOrientationEvent.requestPermission();
        if (!isOpen) return;
        if (res !== 'granted') {
          tiltStatusText = 'iOS yönelim sensörü izni reddedildi — sanal eğim padini kullanabilirsiniz.';
          updateUIState();
          return;
        }
      }
      if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        try { await DeviceMotionEvent.requestPermission(); } catch (_) {}
        if (!isOpen) return;
      }
      if (!isOpen) return;
      window.addEventListener('deviceorientation', handleDeviceOrientation);
      window.addEventListener('devicemotion', handleDeviceMotion);
      sensorActive = true;
      tiltStatusText = 'Cihaz eğim & ivme sensörleri dinleniyor (masaüstünde sanal pad de kullanılabilir).';
      onAnnounce?.('Eğim ve ivme sensörü başlatıldı.');
      updateUIState();
    } catch (_) {
      tiltStatusText = 'Cihaz sensörü başlatılamadı — masaüstü sanal eğim padini kullanın.';
      updateUIState();
    }
  }

  function stopTiltSensor() {
    window.removeEventListener('deviceorientation', handleDeviceOrientation);
    window.removeEventListener('devicemotion', handleDeviceMotion);
    sensorActive = false;
  }

  function applyDetectedFreqToSim() {
    const sim = getActiveSim?.();
    const ctrl = findFrequencyControl(sim);
    if (!ctrl) {
      statusText = `Aktif deneyde (${sim?.title || 'seçili değil'}) frekans kontrolü bulunamadı.`;
      onAnnounce?.(statusText);
      updateUIState();
      return;
    }
    const f = detectedFreq > 0 ? detectedFreq : (audioMode === 'tone' ? testToneFreq : 0);
    if (f <= 0) {
      statusText = 'Aktarılacak baskın frekans tespit edilemedi — önce mikrofonu veya Test Tonunu başlatın.';
      updateUIState();
      return;
    }
    const min = Number.isFinite(ctrl.min) ? ctrl.min : 0.1;
    const max = Number.isFinite(ctrl.max) ? ctrl.max : 2000;
    const step = Number.isFinite(ctrl.step) ? ctrl.step : 0.1;
    const unit = String(ctrl.unit || '').toLowerCase();
    const idLower = String(ctrl.id || '').toLowerCase();

    let rawVal = f;
    let mappedNote = '';
    if (idLower.includes('omega') || unit.includes('rad/s')) {
      rawVal = 2 * Math.PI * f;
    }
    if (rawVal > max || rawVal < min) {
      // Scale cleanly into [min, max] if sim uses low-frequency wave range (e.g. 0.5..10 Hz)
      if (max <= 50 && f >= 50) {
        const norm = clamp((Math.log2(f) - Math.log2(80)) / (Math.log2(2000) - Math.log2(80)), 0, 1);
        rawVal = min + norm * (max - min);
        mappedNote = ' (aralığa ölçeklendi)';
      } else {
        rawVal = clamp(rawVal, min, max);
        mappedNote = ' (sınıra uyarlandı)';
      }
    }
    const finalVal = snapToStep(rawVal, min, max, step);
    onApplyControl?.(ctrl.id, finalVal);
    const unitStr = ctrl.unit ? ` ${ctrl.unit}` : '';
    statusText = `${Math.round(f)} Hz → "${ctrl.label || ctrl.id}" = ${finalVal}${unitStr} uygulandı${mappedNote}.`;
    onAnnounce?.(statusText);
    updateUIState();
  }

  function pushTiltToSimIfLinked(force = false) {
    if (!linkTiltToSim) return;
    const now = performance.now();
    if (!force && now - lastLinkPushTs < 45) return;

    const sim = getActiveSim?.();
    const ctrl = findTiltControl(sim);
    if (!ctrl) return;

    const min = Number.isFinite(ctrl.min) ? ctrl.min : 0;
    const max = Number.isFinite(ctrl.max) ? ctrl.max : 45;
    const step = Number.isFinite(ctrl.step) ? ctrl.step : 0.5;
    const idLower = String(ctrl.id || '').toLowerCase();
    const unitLower = String(ctrl.unit || '').toLowerCase();

    let rawVal;
    if (idLower === 'a' || idLower.includes('accel') || unitLower.includes('m/s')) {
      rawVal = G_STD * Math.sin((betaDeg * Math.PI) / 180);
    } else if (min >= 0) {
      // Map -45..+45 or |beta| into [min, max]
      const t = (betaDeg + 45) / 90;
      rawVal = min + t * (max - min);
    } else {
      rawVal = betaDeg;
    }

    const finalVal = snapToStep(rawVal, min, max, step);
    if (!force && lastPushedVal === finalVal) return;
    lastPushedVal = finalVal;
    lastLinkPushTs = now;
    onApplyControl?.(ctrl.id, finalVal);
  }

  function renderAudioFrame() {
    if (!modalEl) return;
    const canvas = modalEl.querySelector('#lsAudioCanvas');
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.clientWidth || 640;
    const cssH = canvas.clientHeight || 290;
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#0D1117';
    ctx.fillRect(0, 0, cssW, cssH);

    const midY = Math.round(cssH * 0.48);

    // Subtle oscilloscope grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= cssW; x += cssW / 10) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, cssH); ctx.stroke();
    }
    for (let y = 0; y <= cssH; y += cssH / 8) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cssW, y); ctx.stroke();
    }

    // Divider line
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(cssW, midY);
    ctx.stroke();

    // Section labels
    ctx.font = '600 10px "Space Mono", monospace';
    ctx.fillStyle = 'rgba(184, 255, 207, 0.78)';
    ctx.fillText('OSİLOSKOP (ZAMAN ALANI)', 10, 16);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.82)';
    ctx.fillText('FFT SPEKTRUM (0 – 2500 Hz)', 10, midY + 16);

    const sampleRate = audioCtx?.sampleRate || 44100;
    let peakHz = 0;

    if (analyser && timeBuf && freqBuf && audioMode !== 'idle') {
      analyser.getFloatTimeDomainData(timeBuf);
      analyser.getByteFrequencyData(freqBuf);

      const { freq: acFreq, rms } = detectPitchAutocorrelation(timeBuf, sampleRate);
      detectedDb = rms > 1e-5 ? clamp(20 * Math.log10(rms), -90, 0) : -90;

      // FFT peak in 0..2500 Hz
      const binHz = sampleRate / analyser.fftSize;
      const maxBin = Math.min(freqBuf.length - 1, Math.ceil(2500 / binHz));
      let maxMag = 0;
      let maxIdx = 0;
      for (let i = 2; i <= maxBin; i++) {
        if (freqBuf[i] > maxMag) {
          maxMag = freqBuf[i];
          maxIdx = i;
        }
      }
      const fftPeakHz = maxMag > 22 ? maxIdx * binHz : 0;
      peakHz = acFreq > 0 ? acFreq : fftPeakHz;
      if (peakHz > 0) {
        detectedFreq = detectedFreq > 0 ? detectedFreq * 0.65 + peakHz * 0.35 : peakHz;
      } else {
        detectedFreq = 0;
      }

      // Draw time-domain wave (with zero-crossing trigger)
      let triggerIdx = 0;
      for (let i = 1; i < timeBuf.length / 2; i++) {
        if (timeBuf[i - 1] < 0 && timeBuf[i] >= 0) {
          triggerIdx = i;
          break;
        }
      }
      const drawSamples = Math.min(512, timeBuf.length - triggerIdx);
      const waveCenterY = midY * 0.54;
      const waveAmp = midY * 0.36;

      ctx.strokeStyle = '#B8FFCF';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < drawSamples; i++) {
        const x = (i / (drawSamples - 1)) * cssW;
        const y = waveCenterY - clamp(timeBuf[triggerIdx + i], -1, 1) * waveAmp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Draw FFT bars (0 - 2500 Hz)
      const specTop = midY + 22;
      const specBot = cssH - 22;
      const specH = Math.max(20, specBot - specTop);
      const barCount = Math.min(96, maxBin);
      const barW = cssW / barCount;

      for (let b = 0; b < barCount; b++) {
        const fStart = (b / barCount) * 2500;
        const fEnd = ((b + 1) / barCount) * 2500;
        const i0 = Math.max(1, Math.floor(fStart / binHz));
        const i1 = Math.min(freqBuf.length - 1, Math.max(i0, Math.ceil(fEnd / binHz)));
        let peak = 0;
        for (let k = i0; k <= i1; k++) {
          if (freqBuf[k] > peak) peak = freqBuf[k];
        }
        const h = (peak / 255) * specH;
        const x = b * barW;
        const hue = 18 + (b / barCount) * 42;
        ctx.fillStyle = peak > 170 ? '#F43F5E' : `hsl(${hue}, 95%, 56%)`;
        ctx.fillRect(x + 0.8, specBot - h, Math.max(1, barW - 1.6), h);
      }

      // Peak marker line
      if (detectedFreq > 0 && detectedFreq <= 2500) {
        const px = (detectedFreq / 2500) * cssW;
        ctx.strokeStyle = '#F59E0B';
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(px, specTop);
        ctx.lineTo(px, specBot);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#F59E0B';
        ctx.fillText(`${Math.round(detectedFreq)} Hz`, clamp(px + 4, 8, cssW - 62), specTop + 12);
      }
    } else {
      // Idle flatline
      ctx.strokeStyle = 'rgba(184, 255, 207, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, midY * 0.54);
      ctx.lineTo(cssW, midY * 0.54);
      ctx.stroke();
      ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.font = '500 12px "Space Mono", monospace';
      ctx.fillText('Sinyal bekleniyor — Mikrofonu Başlat veya Test Tonu (440 Hz)', 14, midY + 62);
    }

    // Frequency axis labels
    ctx.font = '500 10px "Space Mono", monospace';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
    for (const hz of [0, 500, 1000, 1500, 2000, 2500]) {
      const x = (hz / 2500) * (cssW - 32) + 4;
      ctx.fillText(`${hz}`, x, cssH - 6);
    }

    ctx.restore();

    // Update numeric readouts
    const freqEl = modalEl.querySelector('#lsFreqVal');
    const noteEl = modalEl.querySelector('#lsNoteVal');
    const dbEl = modalEl.querySelector('#lsDbVal');
    const dbFill = modalEl.querySelector('#lsDbFill');
    const noteInfo = freqToNoteInfo(detectedFreq);
    if (freqEl) {
      freqEl.textContent = detectedFreq > 0 ? `${detectedFreq.toFixed(1)} Hz` : '— Hz';
    }
    if (noteEl) {
      if (detectedFreq > 0) {
        const sign = noteInfo.cents >= 0 ? '+' : '';
        noteEl.textContent = `${Math.round(detectedFreq)} Hz · ${noteInfo.note} (${sign}${noteInfo.cents}c)`;
      } else {
        noteEl.textContent = '—';
      }
    }
    if (dbEl) {
      dbEl.textContent = audioMode === 'idle' ? '— dB' : `${detectedDb.toFixed(1)} dB`;
    }
    if (dbFill) {
      const pct = audioMode === 'idle' ? 0 : clamp(((detectedDb + 72) / 72) * 100, 0, 100);
      dbFill.style.width = `${pct.toFixed(1)}%`;
    }
  }

  function renderTiltFrame() {
    if (!modalEl) return;
    const canvas = modalEl.querySelector('#lsLevelCanvas');
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.clientWidth || 260;
    const cssH = canvas.clientHeight || 240;
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#0D1117';
    ctx.fillRect(0, 0, cssW, cssH);

    // Spirit level bullseye
    const cx = cssW * 0.5;
    const cy = cssH * 0.44;
    const radius = Math.min(cssW, cssH) * 0.34;

    ctx.strokeStyle = 'rgba(184, 255, 207, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, radius * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.stroke();

    // Crosshairs
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.beginPath();
    ctx.moveTo(cx - radius - 8, cy); ctx.lineTo(cx + radius + 8, cy);
    ctx.moveTo(cx, cy - radius - 8); ctx.lineTo(cx, cy + radius + 8);
    ctx.stroke();

    // Bubble position
    const bx = cx + clamp(gammaDeg / 45, -1, 1) * (radius - 12);
    const by = cy + clamp(betaDeg / 45, -1, 1) * (radius - 12);
    const grad = ctx.createRadialGradient(bx - 3, by - 3, 2, bx, by, 12);
    grad.addColorStop(0, '#F59E0B');
    grad.addColorStop(0.65, '#F43F5E');
    grad.addColorStop(1, 'rgba(244, 63, 94, 0.2)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bx, by, 11, 0, Math.PI * 2);
    ctx.fill();

    // Horizontal tilt bar at bottom
    const barY = cssH - 30;
    const barW = cssW - 36;
    const barX = 18;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.fillRect(barX, barY, barW, 12);
    ctx.strokeStyle = 'rgba(184, 255, 207, 0.45)';
    ctx.strokeRect(barX, barY, barW, 12);
    // Center tick
    ctx.beginPath();
    ctx.moveTo(cx, barY - 3); ctx.lineTo(cx, barY + 15);
    ctx.stroke();

    const thumbX = barX + ((betaDeg + 45) / 90) * barW;
    ctx.fillStyle = '#B8FFCF';
    ctx.fillRect(thumbX - 4, barY - 1, 8, 14);

    ctx.font = '600 10px "Space Mono", monospace';
    ctx.fillStyle = '#B8FFCF';
    ctx.fillText(`β: ${betaDeg.toFixed(1)}°`, 10, 16);
    ctx.fillText(`γ: ${gammaDeg.toFixed(1)}°`, cssW - 72, 16);
    ctx.fillStyle = 'rgba(203, 213, 225, 0.7)';
    ctx.fillText('-45°', barX, barY - 6);
    ctx.fillText('+45°', barX + barW - 26, barY - 6);

    ctx.restore();

    const betaEl = modalEl.querySelector('#lsBetaVal');
    const accelEl = modalEl.querySelector('#lsAccelVal');
    if (betaEl) betaEl.textContent = `${betaDeg >= 0 ? '+' : ''}${betaDeg.toFixed(1)}°`;
    if (accelEl) accelEl.innerHTML = formatMathHTML(`a_x ${ax.toFixed(2)} · a_y ${ay.toFixed(2)} · a_z ${az.toFixed(2)}`);
  }

  function loop() {
    if (!isOpen) return;
    if (activeTab === 'mic') renderAudioFrame();
    else renderTiltFrame();
    rafId = requestAnimationFrame(loop);
  }

  function updateUIState() {
    if (!modalEl) return;
    const stMic = modalEl.querySelector('#lsMicStatus');
    if (stMic) stMic.textContent = statusText;
    const stTilt = modalEl.querySelector('#lsTiltStatus');
    if (stTilt) stTilt.textContent = tiltStatusText;

    const btnMic = modalEl.querySelector('#btnLsMicToggle');
    if (btnMic) {
      btnMic.textContent = audioMode === 'mic' ? 'Mikrofonu Durdur' : 'Mikrofonu Başlat';
      btnMic.classList.toggle('active', audioMode === 'mic');
    }
    const btnTone = modalEl.querySelector('#btnLsTestTone');
    if (btnTone) {
      btnTone.textContent = audioMode === 'tone' ? 'Test Tonunu Durdur' : 'Test Tonu (440 Hz)';
      btnTone.classList.toggle('active', audioMode === 'tone');
    }
    const btnSensor = modalEl.querySelector('#btnLsStartTilt');
    if (btnSensor) {
      btnSensor.textContent = sensorActive ? 'Sensörü Durdur' : 'Telefon Sensörünü Başlat';
      btnSensor.classList.toggle('active', sensorActive);
    }
  }

  function ensureModal() {
    ensureStyles();
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'liveSensorModal';
    modalEl.className = 'tf7-cm-backdrop';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-label', 'Canlı Sensörler — Mikrofon FFT ve Eğim Köprüsü');
    modalEl.addEventListener('click', (ev) => {
      if (ev.target === modalEl) close();
    });
    document.body.appendChild(modalEl);
    return modalEl;
  }

  function renderModal() {
    const root = ensureModal();
    const sim = getActiveSim?.();
    const freqCtrl = findFrequencyControl(sim);
    const tiltCtrl = findTiltControl(sim);

    const freqTargetHint = freqCtrl
      ? `Hedef kontrol: ${escapeHTML(freqCtrl.label || freqCtrl.id)} (${freqCtrl.min}–${freqCtrl.max}${freqCtrl.unit ? ' ' + escapeHTML(freqCtrl.unit) : ''})`
      : 'Aktif deneyde frekans kontrolü yok';

    const tiltTargetHint = tiltCtrl
      ? `Hedef kontrol: ${escapeHTML(tiltCtrl.label || tiltCtrl.id)} (${tiltCtrl.min}–${tiltCtrl.max}${tiltCtrl.unit ? ' ' + escapeHTML(tiltCtrl.unit) : ''})`
      : 'Aktif deneyde açı/eğim/ivme kontrolü yok';

    const micTabHtml = `
      <div class="tf7-ls-toolbar">
        <button type="button" id="btnLsMicToggle" class="tf7-ls-btn primary${audioMode === 'mic' ? ' active' : ''}">
          ${audioMode === 'mic' ? 'Mikrofonu Durdur' : 'Mikrofonu Başlat'}
        </button>
        <button type="button" id="btnLsTestTone" class="tf7-ls-btn${audioMode === 'tone' ? ' active' : ''}">
          ${audioMode === 'tone' ? 'Test Tonunu Durdur' : 'Test Tonu (440 Hz)'}
        </button>
        <button type="button" id="btnLsApplyFreq" class="tf7-ls-btn" title="${freqTargetHint}">
          Frekansı Deneye Aktar
        </button>
      </div>
      <div class="tf7-ls-tone-row">
        <span>Test Tonu:</span>
        <input type="range" id="lsToneSlider" min="110" max="1760" step="1" value="${Math.round(testToneFreq)}" style="flex:1;min-width:140px;accent-color:var(--tf7-orange,#0F6B63);" />
        <span id="lsToneHzLabel">${Math.round(testToneFreq)} Hz</span>
        <button type="button" class="tf7-ls-btn" data-tone-preset="220">220</button>
        <button type="button" class="tf7-ls-btn" data-tone-preset="440">440</button>
        <button type="button" class="tf7-ls-btn" data-tone-preset="880">880</button>
      </div>
      <div class="tf7-ls-metrics">
        <div class="tf7-ls-card">
          <div class="tf7-ls-card-label">Temel Frekans</div>
          <div id="lsFreqVal" class="tf7-ls-card-val">— Hz</div>
        </div>
        <div class="tf7-ls-card">
          <div class="tf7-ls-card-label">En Yakın Nota</div>
          <div id="lsNoteVal" class="tf7-ls-card-val">—</div>
        </div>
        <div class="tf7-ls-card">
          <div class="tf7-ls-card-label">Ses Düzeyi</div>
          <div id="lsDbVal" class="tf7-ls-card-val">— dB</div>
          <div class="tf7-ls-db-bar"><div id="lsDbFill" class="tf7-ls-db-fill"></div></div>
        </div>
      </div>
      <div class="tf7-ls-canvas-wrap">
        <canvas id="lsAudioCanvas" class="tf7-ls-canvas"></canvas>
      </div>
      <div id="lsMicStatus" class="tf7-ls-status">${escapeHTML(statusText)} · ${freqTargetHint}</div>
    `;

    const dotLeft = ((gammaDeg + 45) / 90) * 100;
    const dotTop = ((betaDeg + 45) / 90) * 100;

    const tiltTabHtml = `
      <div class="tf7-ls-toolbar">
        <button type="button" id="btnLsStartTilt" class="tf7-ls-btn primary${sensorActive ? ' active' : ''}">
          ${sensorActive ? 'Sensörü Durdur' : 'Telefon Sensörünü Başlat'}
        </button>
        <label class="tf7-ls-switch" title="${tiltTargetHint}">
          <input type="checkbox" id="chkLsLinkTilt" ${linkTiltToSim ? 'checked' : ''} style="accent-color:var(--tf7-orange,#0F6B63);" />
          <span>Eğimi Deneye Bağla</span>
        </label>
        <button type="button" id="btnLsResetTilt" class="tf7-ls-btn">Sıfırla (0°)</button>
      </div>
      <div class="tf7-ls-metrics">
        <div class="tf7-ls-card">
          <div class="tf7-ls-card-label">Eğim Açısı (β)</div>
          <div id="lsBetaVal" class="tf7-ls-card-val">${betaDeg >= 0 ? '+' : ''}${betaDeg.toFixed(1)}°</div>
        </div>
        <div class="tf7-ls-card" style="grid-column: span 2;">
          <div class="tf7-ls-card-label">İvme Bileşenleri (m/s²)</div>
          <div id="lsAccelVal" class="tf7-ls-card-val" style="font-size:15px;">ax ${ax.toFixed(2)} · ay ${ay.toFixed(2)} · az ${az.toFixed(2)}</div>
        </div>
      </div>
      <div class="tf7-ls-tilt-grid">
        <canvas id="lsLevelCanvas" class="tf7-ls-level-canvas"></canvas>
        <div class="tf7-ls-pad-box">
          <div class="tf7-ls-card-label">Masaüstü Sanal Eğim Padi (Sürükleyin)</div>
          <div id="lsVirtualPad" class="tf7-ls-pad" role="slider" aria-label="Sanal eğim padi">
            <div id="lsVirtualDot" class="tf7-ls-pad-dot" style="left:${dotLeft}%;top:${dotTop}%;"></div>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font:600 12px var(--tf7-mono,monospace);">
            <span>β (-45°..+45°):</span>
            <input type="range" id="lsBetaSlider" min="-45" max="45" step="0.5" value="${betaDeg}" style="flex:1;accent-color:var(--tf7-orange,#0F6B63);" />
          </label>
        </div>
      </div>
      <div id="lsTiltStatus" class="tf7-ls-status">${escapeHTML(tiltStatusText)} · ${tiltTargetHint}</div>
    `;

    root.innerHTML = `
      <div class="tf7-cm-dialog">
        <div class="tf7-cm-header">
          <div>
            <div class="tf7-cm-title">Canlı Sensör Köprüsü (FFT &amp; Eğim)</div>
            <div class="tf7-cm-sub">Gerçek mikrofon spektrumunu ve cihaz eğimini aktif fizik deneyine bağlayın.</div>
          </div>
          <button type="button" id="btnCloseLiveSensors" class="tf7-cm-close">Kapat</button>
        </div>
        <div class="tf7-cm-strands">
          <button type="button" class="tf7-cm-pill${activeTab === 'mic' ? ' active' : ''}" data-ls-tab="mic">Canlı Mikrofon Spektrumu</button>
          <button type="button" class="tf7-cm-pill${activeTab === 'tilt' ? ' active' : ''}" data-ls-tab="tilt">Telefon Eğim &amp; İvme</button>
        </div>
        <div class="tf7-ls-body">
          ${activeTab === 'mic' ? micTabHtml : tiltTabHtml}
        </div>
      </div>
    `;

    root.querySelector('#btnCloseLiveSensors')?.addEventListener('click', close);
    root.querySelectorAll('[data-ls-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.getAttribute('data-ls-tab') || 'mic';
        if (nextTab !== activeTab) {
          // Leaving the microphone tab must release the capture stream.
          if (activeTab === 'mic' && nextTab !== 'mic') stopAudio();
          activeTab = nextTab;
          renderModal();
        }
      });
    });

    if (activeTab === 'mic') {
      root.querySelector('#btnLsMicToggle')?.addEventListener('click', () => {
        if (audioMode === 'mic') {
          stopAudio();
          statusText = 'Mikrofon durduruldu.';
          updateUIState();
        } else {
          startMicrophone();
        }
      });
      root.querySelector('#btnLsTestTone')?.addEventListener('click', () => {
        if (audioMode === 'tone') {
          stopAudio();
          statusText = 'Test tonu durduruldu.';
          updateUIState();
        } else {
          startTestTone(testToneFreq);
        }
      });
      root.querySelector('#btnLsApplyFreq')?.addEventListener('click', applyDetectedFreqToSim);

      const toneSlider = root.querySelector('#lsToneSlider');
      const toneLabel = root.querySelector('#lsToneHzLabel');
      toneSlider?.addEventListener('input', () => {
        testToneFreq = Number(toneSlider.value) || 440;
        if (toneLabel) toneLabel.textContent = `${Math.round(testToneFreq)} Hz`;
        if (audioMode === 'tone' && testOsc && audioCtx) {
          testOsc.frequency.setValueAtTime(testToneFreq, audioCtx.currentTime);
        }
      });
      root.querySelectorAll('[data-tone-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const f = Number(btn.getAttribute('data-tone-preset')) || 440;
          testToneFreq = f;
          if (toneSlider) toneSlider.value = String(f);
          if (toneLabel) toneLabel.textContent = `${f} Hz`;
          startTestTone(f);
        });
      });
    } else {
      root.querySelector('#btnLsStartTilt')?.addEventListener('click', () => {
        if (sensorActive) {
          stopTiltSensor();
          tiltStatusText = 'Cihaz sensörü durduruldu.';
          updateUIState();
        } else {
          startTiltSensor();
        }
      });
      const chkLink = root.querySelector('#chkLsLinkTilt');
      chkLink?.addEventListener('change', () => {
        linkTiltToSim = Boolean(chkLink.checked);
        const simNow = getActiveSim?.();
        const ctrl = findTiltControl(simNow);
        if (linkTiltToSim && !ctrl) {
          tiltStatusText = 'Bu deneyde eğim/açı/ivme kontrolü bulunamadı.';
          onAnnounce?.(tiltStatusText);
        } else if (linkTiltToSim) {
          tiltStatusText = `Eğim → "${ctrl.label || ctrl.id}" kontrolüne canlı bağlandı.`;
          onAnnounce?.(tiltStatusText);
          pushTiltToSimIfLinked(true);
        } else {
          tiltStatusText = 'Eğim bağlantısı kapatıldı.';
        }
        updateUIState();
      });

      const betaSlider = root.querySelector('#lsBetaSlider');
      const pad = root.querySelector('#lsVirtualPad');
      const dot = root.querySelector('#lsVirtualDot');

      const setVirtualAngles = (b, g) => {
        betaDeg = clamp(b, -45, 45);
        gammaDeg = clamp(g, -45, 45);
        syncTiltAccelFromAngles();
        if (betaSlider) betaSlider.value = String(betaDeg);
        if (dot) {
          dot.style.left = `${((gammaDeg + 45) / 90) * 100}%`;
          dot.style.top = `${((betaDeg + 45) / 90) * 100}%`;
        }
        pushTiltToSimIfLinked();
      };

      betaSlider?.addEventListener('input', () => {
        setVirtualAngles(Number(betaSlider.value) || 0, gammaDeg);
      });

      root.querySelector('#btnLsResetTilt')?.addEventListener('click', () => {
        setVirtualAngles(0, 0);
      });

      if (pad) {
        let dragging = false;
        const updateFromPointer = (ev) => {
          const rect = pad.getBoundingClientRect();
          const nx = clamp((ev.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
          const ny = clamp((ev.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
          setVirtualAngles((ny - 0.5) * 90, (nx - 0.5) * 90);
        };
        pad.addEventListener('pointerdown', (ev) => {
          dragging = true;
          pad.setPointerCapture?.(ev.pointerId);
          updateFromPointer(ev);
        });
        pad.addEventListener('pointermove', (ev) => {
          if (dragging) updateFromPointer(ev);
        });
        pad.addEventListener('pointerup', () => { dragging = false; });
        pad.addEventListener('pointercancel', () => { dragging = false; });
      }
    }
  }

  function open(initialTab) {
    if (initialTab === 'mic' || initialTab === 'tilt') activeTab = initialTab;
    const root = ensureModal();
    if (!isOpen) openerEl = captureFocusOpener();
    isOpen = true;
    root.style.display = 'flex';
    window.addEventListener('keydown', onKeyDown, true);
    renderModal();
    focusDialogInitial(root, root.querySelector('#btnCloseLiveSensors'));
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function close() {
    const wasOpen = isOpen;
    isOpen = false;
    cancelAnimationFrame(rafId);
    rafId = 0;
    stopAudio();
    stopTiltSensor();
    linkTiltToSim = false;
    window.removeEventListener('keydown', onKeyDown, true);
    if (modalEl) modalEl.style.display = 'none';
    if (wasOpen) restoreFocusOpener(openerEl);
    openerEl = null;
  }

  function destroy() {
    close();
    if (typeof window !== 'undefined') {
      window.removeEventListener('pagehide', handlePageHide);
    }
    if (modalEl) {
      modalEl.remove();
      modalEl = null;
    }
  }

  return { open, close, destroy };
}
