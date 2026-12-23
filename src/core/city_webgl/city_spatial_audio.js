/**
 * TYMM FİZİK ŞEHRİ — 3D Spatial Soundscape & Tactile Game-Feel Foley Engine
 * Pure Web Audio API (zero external audio files):
 * - Bus architecture: Master (soft limiter) <- AmbienceBus, SpatialBus, FoleyBus
 * - Distance-attenuated coastal ocean waves, wind turbine hum, rain patter, night crickets
 * - Real Doppler-shifted monorail pass-by synthesis driven by relative camera velocity
 * - Pitch-varied procedural UI/game-feel foley (hover tick, select chime, camera whoosh,
 *   walk footsteps, holocard pickup, quest fanfare, TUA rocket rumble).
 */

export function createCitySpatialAudio() {
  if (typeof window === 'undefined') {
    return createNoopAudio();
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    return createNoopAudio();
  }

  let ctx = null;
  let master = null;
  let ambienceBus = null;
  let foleyBus = null;
  let noiseBuf = null;
  let brownBuf = null;

  // Spatial layer nodes
  let waveGain = null;
  let waveFilter = null;
  let breezeGain = null;
  let breezeFilter = null;
  let rainGain = null;
  let trainGain = null;
  let trainFilter = null;
  let nightGain = null;
  let continuousNodes = [];

  let playing = false;
  let enabled = true;
  let suspendTimer = 0;
  let lastTrainDist = null;
  let lastHoverAt = 0;

  function ensureGraph() {
    if (ctx) return true;
    try {
      ctx = new AudioCtx();
      const sr = ctx.sampleRate || 44100;

      // Soft headroom limiter prevents clipping when spatial + foley stack
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 12;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.004;
      limiter.release.value = 0.16;

      master = ctx.createGain();
      master.gain.value = 0.0001;
      ambienceBus = ctx.createGain();
      ambienceBus.gain.value = 0.85;
      foleyBus = ctx.createGain();
      foleyBus.gain.value = 0.72;

      ambienceBus.connect(master);
      foleyBus.connect(master);
      master.connect(limiter);
      limiter.connect(ctx.destination);

      // Build seamless 4s brown-noise & white-noise buffers
      const len = Math.floor(sr * 4);
      brownBuf = ctx.createBuffer(1, len, sr);
      noiseBuf = ctx.createBuffer(1, len, sr);
      const bData = brownBuf.getChannelData(0);
      const wData = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        wData[i] = w * 0.6;
        lastOut = (lastOut + 0.024 * w) / 1.024;
        bData[i] = Math.max(-1, Math.min(1, lastOut * 3.0));
      }
      const fade = Math.min(2048, Math.floor(len * 0.05));
      for (let i = 0; i < fade; i++) {
        const t = i / fade;
        bData[len - fade + i] = bData[len - fade + i] * (1 - t) + bData[i] * t;
        wData[len - fade + i] = wData[len - fade + i] * (1 - t) + wData[i] * t;
      }

      const makeLoop = (buf) => {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        return src;
      };

      // 1. Coastal Ocean Swell
      const waveSrc = makeLoop(brownBuf);
      waveFilter = ctx.createBiquadFilter();
      waveFilter.type = 'lowpass';
      waveFilter.frequency.value = 260;
      waveFilter.Q.value = 0.7;
      const waveLfo = ctx.createOscillator();
      waveLfo.type = 'sine';
      waveLfo.frequency.value = 0.11;
      const waveLfoGain = ctx.createGain();
      waveLfoGain.gain.value = 135;
      waveLfo.connect(waveLfoGain).connect(waveFilter.frequency);
      waveGain = ctx.createGain();
      waveGain.gain.value = 0.22;
      waveSrc.connect(waveFilter).connect(waveGain).connect(ambienceBus);

      // 2. Wind & Turbine Aero Hum
      const breezeSrc = makeLoop(brownBuf);
      breezeFilter = ctx.createBiquadFilter();
      breezeFilter.type = 'bandpass';
      breezeFilter.frequency.value = 540;
      breezeFilter.Q.value = 1.15;
      breezeGain = ctx.createGain();
      breezeGain.gain.value = 0.06;
      breezeSrc.connect(breezeFilter).connect(breezeGain).connect(ambienceBus);

      // 3. Rain Patter Layer
      const rainSrc = makeLoop(noiseBuf);
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1850;
      rainFilter.Q.value = 0.65;
      rainGain = ctx.createGain();
      rainGain.gain.value = 0.0001;
      rainSrc.connect(rainFilter).connect(rainGain).connect(ambienceBus);

      // 4. Spatial Monorail Pass-By (Doppler-modulated resonant whoosh)
      const trainSrc = makeLoop(noiseBuf);
      trainFilter = ctx.createBiquadFilter();
      trainFilter.type = 'bandpass';
      trainFilter.frequency.value = 340;
      trainFilter.Q.value = 3.2;
      trainGain = ctx.createGain();
      trainGain.gain.value = 0.0001;
      trainSrc.connect(trainFilter).connect(trainGain).connect(ambienceBus);

      // 5. Night Cricket / Harbor Shimmer
      const nightOsc = ctx.createOscillator();
      nightOsc.type = 'sine';
      nightOsc.frequency.value = 3920;
      const nightMod = ctx.createOscillator();
      nightMod.type = 'sine';
      nightMod.frequency.value = 6.4;
      const nightModGain = ctx.createGain();
      nightModGain.gain.value = 0.006;
      nightGain = ctx.createGain();
      nightGain.gain.value = 0.0001;
      nightMod.connect(nightModGain).connect(nightGain.gain);
      nightOsc.connect(nightGain).connect(ambienceBus);

      waveSrc.start();
      waveLfo.start();
      breezeSrc.start();
      rainSrc.start();
      trainSrc.start();
      nightOsc.start();
      nightMod.start();

      continuousNodes = [waveSrc, waveLfo, breezeSrc, rainSrc, trainSrc, nightOsc, nightMod];
      return true;
    } catch (_) {
      ctx = null;
      return false;
    }
  }

  function canTriggerFoley() {
    if (!enabled || !playing) return false;
    if (!ensureGraph()) return false;
    if (ctx.state === 'suspended') {
      ctx.resume?.().catch?.(() => {});
    }
    return ctx.state === 'running';
  }

  function setPlaying(next) {
    const want = Boolean(next) && enabled;
    if (want === playing && (!want || ctx?.state === 'running')) return;
    if (suspendTimer) { clearTimeout(suspendTimer); suspendTimer = 0; }
    if (want) {
      if (!ensureGraph()) return;
      playing = true;
      ctx.resume?.().catch?.(() => {});
      master.gain.setTargetAtTime(0.16, ctx.currentTime, 0.3);
    } else if (ctx && master) {
      playing = false;
      master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.14);
      suspendTimer = setTimeout(() => {
        suspendTimer = 0;
        if (!playing && ctx?.state === 'running') ctx.suspend?.().catch?.(() => {});
      }, 600);
    } else {
      playing = false;
    }
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    if (!enabled) setPlaying(false);
    return enabled;
  }

  function updateSpatial({
    camPos,
    trainPos = null,
    trainSpeedMs = 14.5,
    windEff = 1.0,
    weatherMode = 'clear',
    lightingMode = 'day',
    temp = 20,
    dt = 1 / 60
  } = {}) {
    if (!playing || !ctx || ctx.state !== 'running' || !camPos) return;
    listener = camPos;
    const now = ctx.currentTime;

    // 1. Coastal ocean swell louder near southern/eastern shoreline & lower altitude
    const coastDist = Math.max(0, Math.min(180, Math.min(Math.abs(145 - camPos.z), Math.abs(155 - camPos.x))));
    const altAtten = Math.max(0.28, 1 - Math.max(0, camPos.y - 14) / 260);
    const waveTarget = (0.10 + (1 - coastDist / 180) * 0.24) * altAtten;
    waveGain.gain.setTargetAtTime(waveTarget, now, 0.18);

    // 2. Wind & turbine aero hum (stronger near turbine park [-72, 10, 101] & higher wind)
    const turbDist = Math.hypot(camPos.x + 72, camPos.z - 101);
    const turbNear = Math.max(0, 1 - turbDist / 145);
    const breezeTarget = Math.min(0.28, (0.035 + turbNear * 0.12) * Math.max(0.5, windEff));
    breezeGain.gain.setTargetAtTime(breezeTarget, now, 0.18);
    breezeFilter.frequency.setTargetAtTime(420 + windEff * 260, now, 0.2);

    // 3. Rain patter layer
    const rainTarget = weatherMode === 'rain' ? 0.14 * Math.max(0.5, altAtten) : 0.0001;
    rainGain.gain.setTargetAtTime(rainTarget, now, 0.25);

    // 4. Doppler-shifted monorail pass-by
    if (trainPos && trainSpeedMs > 0.2) {
      const dist = Math.hypot(camPos.x - trainPos.x, camPos.y - trainPos.y, camPos.z - trainPos.z);
      const near = Math.max(0, 1 - dist / 120);
      let doppler = 1.0;
      if (lastTrainDist != null && dt > 0.001) {
        const closingVel = (lastTrainDist - dist) / dt; // positive when approaching
        const cSound = Math.max(280, 331 + 0.6 * (Number(temp) || 20));
        doppler = Math.max(0.75, Math.min(1.33, cSound / Math.max(120, cSound - closingVel)));
      }
      lastTrainDist = dist;
      const baseFreq = (240 + trainSpeedMs * 11) * doppler;
      trainFilter.frequency.setTargetAtTime(Math.max(120, Math.min(1100, baseFreq)), now, 0.07);
      trainGain.gain.setTargetAtTime(near * near * 0.22 * Math.min(1.4, trainSpeedMs / 14.5), now, 0.08);
    } else {
      lastTrainDist = null;
      trainGain.gain.setTargetAtTime(0.0001, now, 0.15);
    }

    // 5. Night shimmer bed
    const nightTarget = lightingMode === 'night' ? 0.006 * altAtten : 0.0001;
    nightGain.gain.setTargetAtTime(nightTarget, now, 0.4);
  }

  // --- Tactile Game-Feel Foley Cues ---
  function playTone(freq, dur = 0.09, gainPeak = 0.12, type = 'sine', endFreq = null, delay = 0) {
    if (!canTriggerFoley()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq != null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.014, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(foleyBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function playHoverTick() {
    const nowMs = performance.now();
    if (nowMs - lastHoverAt < 90) return;
    lastHoverAt = nowMs;
    const jitter = 0.96 + Math.random() * 0.08;
    playTone(760 * jitter, 0.045, 0.055, 'triangle', 980 * jitter);
  }

  function playSelectChime() {
    const j = 0.98 + Math.random() * 0.04;
    playTone(523.25 * j, 0.14, 0.10, 'sine', null, 0);
    playTone(783.99 * j, 0.20, 0.09, 'triangle', null, 0.055);
  }

  function playCameraWhoosh() {
    if (!canTriggerFoley() || !noiseBuf) return;
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.Q.value = 1.4;
    filt.frequency.setValueAtTime(280, t0);
    filt.frequency.exponentialRampToValueAtTime(920, t0 + 0.18);
    filt.frequency.exponentialRampToValueAtTime(240, t0 + 0.45);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.085, t0 + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.46);
    src.connect(filt).connect(g).connect(foleyBus);
    src.start(t0);
    src.stop(t0 + 0.5);
  }

  function playFootstep(sprint = false) {
    if (!canTriggerFoley() || !noiseBuf) return;
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = (sprint ? 520 : 380) * (0.9 + Math.random() * 0.22);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(sprint ? 0.095 : 0.065, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.065);
    src.connect(filt).connect(g).connect(foleyBus);
    src.start(t0, Math.random() * 2, 0.08);
  }

  function playCollectCard() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((f, idx) => playTone(f, 0.18, 0.11, 'triangle', f * 1.01, idx * 0.055));
  }

  function playQuestComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => playTone(f, 0.26, 0.12, 'sine', null, idx * 0.075));
  }

  // Drive effects only borrow an already running graph. Short, overlapping
  // bursts release by themselves even if the scene stops drawing mid-brake.
  let listener = null;
  let lastImpact = 0,
    nextHit = 0,
    nextSkid = 0;
  function spatialOutput(node, balance) {
    const pan = ctx.createStereoPanner?.();
    if (!pan) return node.connect(foleyBus);
    pan.pan.value = Math.max(-1, Math.min(1, balance));
    node.connect(pan).connect(foleyBus);
  }

  function tireBurst(t, pan, peak, frequency, impact) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = impact ? 0.8 : 2.3;
    filter.frequency.setValueAtTime(frequency, t);
    filter.frequency.exponentialRampToValueAtTime(frequency * (impact ? 0.19 : 0.83), t + 0.14);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak, t + (impact ? 0.004 : 0.053));
    if (!impact) gain.gain.setValueAtTime(peak, t + 0.105);
    gain.gain.linearRampToValueAtTime(0, t + 0.17);
    src.connect(filter).connect(gain);
    spatialOutput(gain, pan);
    src.start(t, Math.random() * 3, 0.18);
  }

  function updateDriving(player, dt, reduced = false) {
    const impact = player?.impact || 0;
    // Impact decays over several frames. Do not replay the tail on resume.
    const struck = impact > 2 && impact > lastImpact + 0.4;
    lastImpact = impact;
    if (
      !playing ||
      !enabled ||
      ctx?.state !== 'running' ||
      reduced ||
      !(dt > 0) ||
      !player?.active ||
      !player.vehicle
    )
      return;
    const t = ctx.currentTime;
    const speed = Math.abs(player.speed || 0);
    const skid = Math.max(player.braking ? 0.52 : 0, (player.slip || 0) - 0.12);
    if (!(struck && t >= nextHit) && !(speed > 2 && skid > 0 && t >= nextSkid)) return;

    let pan = 0,
      volume = player.vehicle === 3 ? 1 : 0.55;
    if (listener && player.pos) {
      const dx = player.pos.x - listener.x,
        dz = player.pos.z - listener.z;
      const distance = Math.hypot(dx, dz);
      const yaw = player.yaw || 0;
      pan = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(4, distance);
      volume /= 1 + 0.003 * distance * distance;
    }
    if (struck && t >= nextHit) {
      nextHit = t + 0.32;
      nextSkid = t + 0.18;
      const amount = Math.min(1, impact / 14) * volume;
      tireBurst(t, pan, 0.36 * amount, 820 + impact * 30, true);
      playTone(124, 0.19, 0.16 * amount, 'sine', 45);
    } else if (speed > 2 && skid > 0 && t >= nextSkid) {
      nextSkid = t + 0.091;
      const gain = 0.22 * volume * skid * Math.min(1, (speed - 2) / 10);
      tireBurst(t, pan + 0.48 * (player.steer || 0), gain, 690 + 29 * speed, false);
    }
  }

  function playStation(s, x, camera) {
    if (!camera || !canTriggerFoley()) return;
    if (s.id === 'rocket') return playRocketIgnite();
    // Use the camera's right vector to pan short experiment sounds. Keep the
    // bus volume low and attenuate sources beyond the station.
    const dx = s.x - camera.position.x,
      dz = s.z - camera.position.z;
    const dist = Math.hypot(dx, dz),
      right = camera.matrixWorld.elements;
    const balance = (dx * right[0] + dz * right[2]) / Math.max(1, dist);
    const gain = ctx.createGain(),
      t = ctx.currentTime;
    const sound = s.id === 'sound';
    const tones = {
      hospital: 930,
      scope: 670,
      sport: 146,
      grid: 100,
      port: 175,
      bridge: 282,
      quantum: 1240,
      park: 360
    };
    const hz = sound ? x : tones[s.id];
    let source, output;
    if (hz) {
      source = ctx.createOscillator();
      source.frequency.value = hz;
      if (!sound) source.frequency.exponentialRampToValueAtTime(hz * 0.7, t + 0.38);
      output = source;
    } else {
      source = ctx.createBufferSource();
      source.buffer = noiseBuf;
      output = ctx.createBiquadFilter();
      output.type = 'bandpass';
      output.frequency.value =
        { race: 1780, wind_power: 70 * x, air: 780, quake: 95, dam: 550, wave_resonance: 340 }[s.id] || 330;
      source.connect(output);
    }
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime((hz ? 0.085 : 0.22) * Math.min(1, 80 / Math.max(1, dist)), t + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.86);
    output.connect(gain);
    spatialOutput(gain, balance);
    source.start(t);
    source.stop(t + 0.9);
  }
  function playRocketIgnite() {
    if (!canTriggerFoley() || !brownBuf) return;
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = brownBuf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(160, t0);
    filt.frequency.exponentialRampToValueAtTime(680, t0 + 1.4);
    filt.frequency.exponentialRampToValueAtTime(180, t0 + 3.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.24, t0 + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.4);
    src.connect(filt).connect(g).connect(foleyBus);
    src.start(t0);
    src.stop(t0 + 3.5);
  }

  return {
    setPlaying,
    setEnabled,
    isEnabled: () => enabled,
    isPlaying: () => playing,
    updateSpatial,
    updateDriving,
    playHoverTick,
    playSelectChime,
    playCameraWhoosh,
    playFootstep,
    playCollectCard,
    playQuestComplete,
    playStation,
    playRocketIgnite,
    dispose() {
      playing = false;
      if (suspendTimer) { clearTimeout(suspendTimer); suspendTimer = 0; }
      for (const n of continuousNodes) { try { n.stop?.(); } catch (_) {} }
      continuousNodes = [];
      if (ctx) { try { ctx.close?.(); } catch (_) {} }
      ctx = null;
      listener = null;
      nextSkid = nextHit = lastImpact = 0;
      master = null;
    }
  };
}

function createNoopAudio() {
  let enabled = false;
  return {
    setPlaying() {},
    setEnabled(next) { enabled = Boolean(next); return enabled; },
    isEnabled: () => enabled,
    isPlaying: () => false,
    updateSpatial() {},
    updateDriving() {},
    playStation() {},
    playHoverTick() {},
    playSelectChime() {},
    playCameraWhoosh() {},
    playFootstep() {},
    playCollectCard() {},
    playQuestComplete() {},
    playRocketIgnite() {},
    dispose() {}
  };
}
