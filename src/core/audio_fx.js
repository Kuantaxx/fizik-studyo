/**
 * TYMM Fizik Lab v2 — Procedural Web Audio Physical Sound Synthesis Engine
 * Zero-dependency Web Audio API engine for tactile UI feedback and continuous
 * physics-domain-aware simulation sonification.
 */

const STORAGE_KEY = 'tymm_audio_fx';

const WAVE_DOMAIN_RE = /dalga|ses|doppler|harmonik|frekans|rezonans/i;
const EM_DOMAIN_RE = /elektrik|manyet|devre|akım|akim|bobin|tesla|plazma/i;

function readStoredEnabled() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeStoredEnabled(value) {
  try {
    localStorage.setItem(STORAGE_KEY, value ? 'true' : 'false');
  } catch {
    // Ignore storage errors in restricted/private environments
  }
}

function clamp(val, min, max) {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function firstFinite(obj, keys, fallback = null) {
  if (!obj || typeof obj !== 'object') return fallback;
  for (let i = 0; i < keys.length; i++) {
    const v = Number(obj[keys[i]]);
    if (Number.isFinite(v)) return v;
  }
  return fallback;
}

export function createLabAudioEngine() {
  let enabled = readStoredEnabled();
  let ctx = null;
  let masterGain = null;
  let noiseBuffer = null;

  // Persistent continuous synth rig (keeps gain at 0 when idle to prevent pops)
  let continuousReady = false;
  let continuousGain = null;
  let waveOsc = null;
  let waveGain = null;
  let humOsc = null;
  let humFilter = null;
  let humGain = null;
  let whooshSrc = null;
  let whooshFilter = null;
  let whooshGain = null;

  // Mechanics zero-crossing / reversal tracking
  let lastSimId = null;
  let lastMechSign = 0;
  let lastTickTime = 0;

  function ensureContext() {
    if (ctx) {
      if (enabled && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }
    const AudioCtx = typeof window !== 'undefined'
      ? (window.AudioContext || window.webkitAudioContext)
      : null;
    if (!AudioCtx) return null;

    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.9, ctx.currentTime);
      masterGain.connect(ctx.destination);

      // Pre-generate 0.35s white noise buffer for clicks & mechanics whoosh
      const sampleRate = ctx.sampleRate || 44100;
      const len = Math.floor(sampleRate * 0.35);
      noiseBuffer = ctx.createBuffer(1, len, sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      if (enabled && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function ensureContinuousRig() {
    const audio = ensureContext();
    if (!audio || continuousReady) return continuousReady;

    const now = audio.currentTime;
    continuousGain = audio.createGain();
    continuousGain.gain.setValueAtTime(0, now);
    continuousGain.connect(masterGain);

    // 1. Waves / Sound / Doppler / SHM voice
    waveOsc = audio.createOscillator();
    waveOsc.type = 'sine';
    waveOsc.frequency.setValueAtTime(220, now);
    waveGain = audio.createGain();
    waveGain.gain.setValueAtTime(0, now);
    waveOsc.connect(waveGain);
    waveGain.connect(continuousGain);
    waveOsc.start(now);

    // 2. Electricity / Magnetism / Plasma hum voice
    humOsc = audio.createOscillator();
    humOsc.type = 'triangle';
    humOsc.frequency.setValueAtTime(90, now);
    humFilter = audio.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.setValueAtTime(240, now);
    humFilter.Q.setValueAtTime(1.2, now);
    humGain = audio.createGain();
    humGain.gain.setValueAtTime(0, now);
    humOsc.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(continuousGain);
    humOsc.start(now);

    // 3. Mechanics airflow whoosh voice
    whooshSrc = audio.createBufferSource();
    whooshSrc.buffer = noiseBuffer;
    whooshSrc.loop = true;
    whooshFilter = audio.createBiquadFilter();
    whooshFilter.type = 'bandpass';
    whooshFilter.frequency.setValueAtTime(360, now);
    whooshFilter.Q.setValueAtTime(2.4, now);
    whooshGain = audio.createGain();
    whooshGain.gain.setValueAtTime(0, now);
    whooshSrc.connect(whooshFilter);
    whooshFilter.connect(whooshGain);
    whooshGain.connect(continuousGain);
    whooshSrc.start(now);

    continuousReady = true;
    return true;
  }

  function rampContinuousDown(timeConstant = 0.045) {
    if (!ctx || !continuousReady) return;
    const now = ctx.currentTime;
    try {
      continuousGain.gain.setTargetAtTime(0, now, timeConstant);
      waveGain.gain.setTargetAtTime(0, now, timeConstant);
      humGain.gain.setTargetAtTime(0, now, timeConstant);
      whooshGain.gain.setTargetAtTime(0, now, timeConstant);
    } catch {
      // Ignore if context is closing
    }
  }

  function playMechanicsTick(intensity = 0.5) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (now - lastTickTime < 0.18) return;
    lastTickTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const baseFreq = 320 + clamp(intensity, 0, 1) * 180;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, now + 0.025);

    const peak = clamp(0.012 + intensity * 0.022, 0.008, 0.036);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  function isEnabled() {
    return enabled;
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    writeStoredEnabled(enabled);

    if (enabled) {
      const audio = ensureContext();
      if (audio && audio.state === 'suspended') {
        audio.resume().catch(() => {});
      }
    } else {
      rampContinuousDown(0.03);
      if (ctx && ctx.state === 'running') {
        // Delay suspend slightly so gain ramps smoothly to 0 without clicking
        setTimeout(() => {
          if (!enabled && ctx && ctx.state === 'running') {
            ctx.suspend().catch(() => {});
          }
        }, 120);
      }
    }
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function playClick() {
    if (!enabled) return;
    const audio = ensureContext();
    if (!audio) return;
    if (audio.state === 'suspended') {
      audio.resume().catch(() => {});
    }

    const now = audio.currentTime;

    // 8ms filtered tactile noise burst
    if (noiseBuffer) {
      const noise = audio.createBufferSource();
      noise.buffer = noiseBuffer;
      const filter = audio.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2400, now);
      filter.Q.setValueAtTime(1.8, now);

      const nGain = audio.createGain();
      nGain.gain.setValueAtTime(0.065, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.008);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(masterGain);
      noise.start(now, Math.random() * 0.2, 0.01);
      noise.stop(now + 0.01);
    }

    // 920Hz micro-blip
    const osc = audio.createOscillator();
    const oGain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.008);

    oGain.gain.setValueAtTime(0.04, now);
    oGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.008);

    osc.connect(oGain);
    oGain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.012);
  }

  function playSuccess() {
    if (!enabled) return;
    const audio = ensureContext();
    if (!audio) return;
    if (audio.state === 'suspended') {
      audio.resume().catch(() => {});
    }

    const now = audio.currentTime;
    // Warm C5 – E5 – G5 triad chime
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.075;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.075, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  function playError() {
    if (!enabled) return;
    const audio = ensureContext();
    if (!audio) return;
    if (audio.state === 'suspended') {
      audio.resume().catch(() => {});
    }

    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.18);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(580, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  function syncSimulationAudio(sim, state, isPlaying) {
    if (!enabled || !isPlaying || !sim) {
      rampContinuousDown(0.045);
      return;
    }

    if (!ensureContinuousRig() || !ctx || ctx.state !== 'running') {
      return;
    }

    const simId = sim.code || sim.id || sim.title || 'unknown';
    if (simId !== lastSimId) {
      lastSimId = simId;
      lastMechSign = 0;
    }

    const now = ctx.currentTime;
    const s = state && typeof state === 'object' ? state : {};
    const domainText = `${sim.theme || ''} ${sim.title || ''} ${sim.code || ''}`;

    continuousGain.gain.setTargetAtTime(1.0, now, 0.04);

    if (WAVE_DOMAIN_RE.test(domainText)) {
      // Waves / Sound / Doppler / SHM
      const rawFreq = firstFinite(s, ['f', 'freq', 'frequency', 'f0'], null);
      const rawOmega = firstFinite(s, ['omega', 'w', 'angularFreq'], null);
      const dopplerV = firstFinite(s, ['vSource', 'vs', 'v_s', 'sourceSpeed'], null);
      const amp = firstFinite(s, ['A', 'amp', 'amplitude'], 1);

      let targetHz = 261.63; // C4 default
      if (rawFreq !== null) {
        if (rawFreq >= 55) {
          targetHz = rawFreq;
        } else {
          // Low lab slider (e.g. 0.2 - 12 Hz) mapped to pleasant audible register
          targetHz = 150 + Math.abs(rawFreq) * 52;
        }
      } else if (rawOmega !== null) {
        targetHz = 165 + Math.abs(rawOmega) * 34;
      }

      if (dopplerV !== null) {
        const cSound = 340;
        const clampedV = clamp(dopplerV, -220, 220);
        const shift = cSound / Math.max(80, cSound - clampedV);
        targetHz *= clamp(shift, 0.6, 1.8);
      }

      targetHz = clamp(targetHz, 110, 880);
      const ampScale = clamp(Math.abs(amp) > 10 ? Math.abs(amp) / 100 : Math.abs(amp), 0.25, 1.0);
      const targetGain = clamp(0.02 + ampScale * 0.036, 0.015, 0.06);

      waveOsc.type = /harmonik|rezonans/i.test(domainText) ? 'triangle' : 'sine';
      waveOsc.frequency.setTargetAtTime(targetHz, now, 0.045);
      waveGain.gain.setTargetAtTime(targetGain, now, 0.05);
      humGain.gain.setTargetAtTime(0, now, 0.04);
      whooshGain.gain.setTargetAtTime(0, now, 0.04);
      return;
    }

    if (EM_DOMAIN_RE.test(domainText)) {
      // Electricity / Magnetism / Plasma
      const current = firstFinite(s, ['I', 'current', 'i'], null);
      const voltage = firstFinite(s, ['V', 'voltage', 'emf', 'eps'], null);
      const fieldB = firstFinite(s, ['B', 'magneticField', 'field'], null);
      const charge = firstFinite(s, ['q', 'Q', 'E'], null);

      let intensity = 0.35;
      if (current !== null) {
        intensity = clamp(Math.abs(current) / 6, 0, 1);
      } else if (voltage !== null) {
        intensity = clamp(Math.abs(voltage) / 24, 0, 1);
      } else if (fieldB !== null) {
        intensity = clamp(Math.abs(fieldB) / 5, 0, 1);
      } else if (charge !== null) {
        intensity = clamp(Math.abs(charge) / 10, 0, 1);
      }

      const humHz = clamp(60 + intensity * 120, 60, 180);
      const targetGain = intensity < 0.01 ? 0 : clamp(0.01 + intensity * 0.025, 0, 0.035);

      humOsc.frequency.setTargetAtTime(humHz, now, 0.05);
      humFilter.frequency.setTargetAtTime(190 + intensity * 160, now, 0.05);
      humGain.gain.setTargetAtTime(targetGain, now, 0.05);
      waveGain.gain.setTargetAtTime(0, now, 0.04);
      whooshGain.gain.setTargetAtTime(0, now, 0.04);
      return;
    }

    // Mechanics / Pendulum / Spring / Projectile / General Motion
    const vx = firstFinite(s, ['vx', 'v_x'], 0);
    const vy = firstFinite(s, ['vy', 'v_y'], 0);
    const vScalar = firstFinite(s, ['v', 'speed', 'velocity', 'omega', 'angularVelocity', 'v0'], null);
    const signedMotion = firstFinite(s, ['vx', 'vy', 'omega', 'v', 'x', 'theta', 'angle'], 0);

    const speed = vScalar !== null ? Math.abs(vScalar) : Math.hypot(vx, vy);
    const normSpeed = clamp(speed / 25, 0, 1);

    const targetWhoosh = normSpeed < 0.03 ? 0 : clamp(normSpeed * 0.038, 0, 0.04);
    whooshFilter.frequency.setTargetAtTime(240 + normSpeed * 640, now, 0.05);
    whooshGain.gain.setTargetAtTime(targetWhoosh, now, 0.05);
    waveGain.gain.setTargetAtTime(0, now, 0.04);
    humGain.gain.setTargetAtTime(0, now, 0.04);

    // Subtle rhythmic tick on direction reversal / zero crossing
    const sign = signedMotion > 0.02 ? 1 : (signedMotion < -0.02 ? -1 : 0);
    if (sign !== 0 && lastMechSign !== 0 && sign !== lastMechSign) {
      playMechanicsTick(Math.max(0.25, normSpeed));
    }
    if (sign !== 0) {
      lastMechSign = sign;
    }
  }

  function stopAll() {
    rampContinuousDown(0.03);
  }

  return {
    isEnabled,
    setEnabled,
    toggle,
    playClick,
    playSuccess,
    playError,
    syncSimulationAudio,
    stopAll,
  };
}
