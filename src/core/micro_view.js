// Konuya özel mikroskobik görünüm katmanı (2B sahne üzerinde mercek / kesit görünümü)

const MICRO_TOPICS = new Set(['electricity', 'thermo', 'waves']);

export function supportsMicroView(topic) {
  return MICRO_TOPICS.has(topic);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function resolveNumberEntry(state, keys) {
  if (!state) return null;
  for (let i = 0; i < keys.length; i += 1) {
    const key = keys[i];
    const val = state[key];
    if (typeof val === 'number' && Number.isFinite(val)) return { key, value: val };
  }
  return null;
}

function resolveNumber(state, keys, fallback) {
  const entry = resolveNumberEntry(state, keys);
  return entry ? entry.value : fallback;
}

function findControlUnit(sim, key) {
  const controls = sim && Array.isArray(sim.controls) ? sim.controls : null;
  if (!controls || !key) return '';
  const match = controls.find((ctrl) => ctrl && ctrl.id === key);
  return match && typeof match.unit === 'string' ? match.unit : '';
}

function resolveTemperature(sim, state) {
  const entry = resolveNumberEntry(state, ['T', 'temp', 'temperature', 'T1', 'T_hot', 'tempC', 'tInit']);
  if (!entry) return { tempK: 300, raw: 27, isCelsius: true, inferred: true };
  const unit = findControlUnit(sim, entry.key);
  let isCelsius = false;
  if (unit.includes('°C') || unit.trim() === 'C') {
    isCelsius = true;
  } else if (unit.trim() === 'K') {
    isCelsius = false;
  } else if (entry.key === 'tempC' || entry.key === 'tInit' || entry.value <= 150) {
    isCelsius = true;
  }
  const raw = entry.value;
  const tempK = Math.max(1, isCelsius ? raw + 273.15 : raw);
  return { tempK, raw, isCelsius, inferred: false };
}

function resolveWaveFreq(state) {
  const fEntry = resolveNumberEntry(state, ['f', 'freq', 'frequency']);
  if (fEntry) {
    return { freqHz: Math.max(0, fEntry.value), hasValue: true };
  }
  const wEntry = resolveNumberEntry(state, ['omega', 'w']);
  if (wEntry) {
    return { freqHz: Math.max(0, wEntry.value) / (2 * Math.PI), hasValue: true };
  }
  return { freqHz: 1.5, hasValue: false };
}

function isLongitudinalWave(sim, state) {
  const code = String(sim?.code || '');
  if (
    state?.waveType === 'longitudinal' ||
    state?.waveMode === 'longitudinal' ||
    state?.mode === 'longitudinal' ||
    state?.type === 'longitudinal' ||
    state?.type === 'P' ||
    state?.type === 'p'
  ) {
    return true;
  }
  if (code === 'FİZ.10.4.6-ses') return true;
  if (code === 'FİZ.10.4.7' && state?.wave !== 'S' && state?.waveType !== 'transverse') return true;
  if (code === 'FİZ.10.4.4-ortam' && (state?.signal === 'sound' || state?.mediumType === 'sound')) return true;
  return false;
}

export function drawMicroscopicOverlay2D(lab, sim, state, topic) {
  if (!lab || !lab.ctx || !supportsMicroView(topic)) return;

  const { ctx, width, height, theme } = lab;
  if (!width || !height) return;

  const isDark = typeof lab.isDark === 'boolean'
    ? lab.isDark
    : (theme === 'dark' || theme === 'midnight');
  const insetL = Number(lab.insets?.left) || 0;
  const insetR = Number(lab.insets?.right) || 0;
  const insetT = Number(lab.insets?.top) || 0;
  const availW = Math.max(180, width - insetL - insetR);
  const boxW = Math.min(260, Math.max(196, Math.round(availW * 0.28)));
  const boxH = Math.min(170, Math.max(134, Math.round(height * 0.28)));
  const x0 = Math.max(14 + insetL, width - insetR - boxW - 16);
  const y0 = Math.max(16, insetT + 14);
  const r = 12;
  lab.addObstacle?.(x0, y0, boxW, boxH);

  const t = resolveNumber(state, ['t', 'time'], performance.now() * 0.001);

  const currentEntry = topic === 'electricity' ? resolveNumberEntry(state, ['I', 'current', 'i']) : null;
  const voltageEntry = topic === 'electricity' ? resolveNumberEntry(state, ['V', 'voltage', 'emf']) : null;
  const thermoInfo = topic === 'thermo' ? resolveTemperature(sim, state) : null;
  const waveInfo = topic === 'waves' ? resolveWaveFreq(state) : null;
  const longitudinal = topic === 'waves' ? isLongitudinalWave(sim, state) : false;

  ctx.save();

  // Arka plan ve gölge
  ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.45)' : 'rgba(15, 23, 42, 0.16)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.94)';
  ctx.beginPath();
  ctx.roundRect(x0, y0, boxW, boxH, r);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.34)' : 'rgba(100, 116, 139, 0.28)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Başlık şeridi
  const headerH = 28;
  ctx.fillStyle = isDark ? 'rgba(30, 41, 59, 0.9)' : 'rgba(241, 245, 249, 0.92)';
  ctx.beginPath();
  ctx.roundRect(x0, y0, boxW, headerH, [r, r, 0, 0]);
  ctx.fill();

  let title = 'Mikroskobik Görünüm';
  let subtitle = '';
  let accent = '#3b82f6';

  if (topic === 'electricity') {
    title = 'İletken İçi (e⁻)';
    if (currentEntry) {
      subtitle = `I = ${Math.abs(currentEntry.value).toFixed(1)} A`;
    } else if (voltageEntry) {
      subtitle = `V = ${voltageEntry.value.toFixed(1)} V (nitel)`;
    } else {
      subtitle = 'Nitel model';
    }
    accent = '#38bdf8';
  } else if (topic === 'thermo') {
    title = 'Moleküler Kinetik';
    if (thermoInfo.inferred) {
      subtitle = 'T ≈ 300 K (oda)';
    } else if (thermoInfo.isCelsius) {
      subtitle = `${Math.round(thermoInfo.raw)} °C (${Math.round(thermoInfo.tempK)} K)`;
    } else {
      subtitle = `T = ${Math.round(thermoInfo.tempK)} K`;
    }
    accent = '#f97316';
  } else if (topic === 'waves') {
    title = longitudinal ? 'Tanecikler (Boyuna)' : 'Ortam Tanecikleri';
    subtitle = waveInfo.freqHz >= 100
      ? `f = ${Math.round(waveInfo.freqHz)} Hz`
      : `f = ${waveInfo.freqHz.toFixed(1)} Hz`;
    accent = '#a855f7';
  }

  // Mercek rozeti
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(x0 + 13, y0 + headerH / 2, 4.0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
  ctx.font = '600 10.5px system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(title, x0 + 22, y0 + headerH / 2 + 0.5, Math.max(52, boxW * 0.52));

  ctx.fillStyle = isDark ? '#cbd5e1' : '#334155';
  ctx.font = '500 9.5px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(subtitle, x0 + boxW - 10, y0 + headerH / 2 + 0.5, Math.max(48, boxW * 0.36));

  // İç çizim alanı kırpma
  const pad = 10;
  const ix = x0 + pad;
  const iy = y0 + headerH + 6;
  const iw = boxW - pad * 2;
  const ih = boxH - headerH - pad - 6;

  ctx.beginPath();
  ctx.roundRect(ix, iy, iw, ih, 8);
  ctx.clip();

  // İnce mikroskop ızgarası
  ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(15, 23, 42, 0.06)';
  ctx.lineWidth = 1;
  for (let gx = ix + 24; gx < ix + iw; gx += 24) {
    ctx.beginPath();
    ctx.moveTo(gx, iy);
    ctx.lineTo(gx, iy + ih);
    ctx.stroke();
  }
  for (let gy = iy + 24; gy < iy + ih; gy += 24) {
    ctx.beginPath();
    ctx.moveTo(ix, gy);
    ctx.lineTo(ix + iw, gy);
    ctx.stroke();
  }

  if (topic === 'electricity') {
    const vDrive = currentEntry
      ? currentEntry.value
      : (voltageEntry ? voltageEntry.value * 0.4 : 1.2);
    // Geleneksel akım (I) pozitif yönde sağa giderken serbest elektronlar (e⁻) sola sürüklenir.
    const eVel = -clamp(vDrive, -6, 6) * 26;
    const tEntry = resolveNumberEntry(state, ['T', 'temp', 'temperature']);
    const rEntry = resolveNumberEntry(state, ['R', 'resistance']);
    let vibAmp = 1.0;
    if (tEntry) {
      const { tempK } = resolveTemperature(sim, state);
      vibAmp = clamp(Math.sqrt(tempK / 300) * 1.15, 0.5, 2.5);
    } else if (rEntry) {
      vibAmp = clamp(0.65 + Math.log1p(Math.max(0, rEntry.value)) * 0.52, 0.65, 2.5);
    }

    const fieldH = ih - 18;
    // İletken metal örgü iyonları (+)
    const cols = 6;
    const rows = 3;
    for (let rIdx = 0; rIdx < rows; rIdx += 1) {
      for (let cIdx = 0; cIdx < cols; cIdx += 1) {
        const bx = ix + ((cIdx + 0.5) / cols) * iw + Math.sin(t * 9 + rIdx * 2 + cIdx) * vibAmp;
        const by = iy + ((rIdx + 0.5) / rows) * fieldH + Math.cos(t * 10 + cIdx * 3 + rIdx) * vibAmp;
        ctx.fillStyle = isDark ? 'rgba(248, 113, 113, 0.25)' : 'rgba(239, 68, 68, 0.16)';
        ctx.beginPath();
        ctx.arc(bx, by, 7.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isDark ? 'rgba(248, 113, 113, 0.65)' : 'rgba(220, 38, 38, 0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = isDark ? '#fca5a5' : '#991b1b';
        ctx.font = '700 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+', bx, by + 0.5);
      }
    }

    // Serbest elektronlar (−) — sürüklenme yönü akıma terstir
    const eCount = 16;
    for (let i = 0; i < eCount; i += 1) {
      const seedX = (i * 37.3) % iw;
      const seedY = ((i * 53.7) % Math.max(12, fieldH - 14)) + 7;
      let ex = (seedX + t * eVel + i * 7) % iw;
      if (ex < 0) ex += iw;
      const ey = iy + seedY + Math.sin(t * 6 + i * 1.9) * 3.2;

      if (Math.abs(eVel) > 0.6) {
        const trailDir = eVel >= 0 ? -1 : 1;
        const trailLen = clamp(Math.abs(eVel) * 0.18, 2, 14);
        ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.5)' : 'rgba(2, 132, 199, 0.42)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(ix + ex, ey);
        ctx.lineTo(ix + ex + trailDir * trailLen, ey);
        ctx.stroke();
      }

      ctx.fillStyle = isDark ? '#38bdf8' : '#0369a1';
      ctx.beginPath();
      ctx.arc(ix + ex, ey, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Yön göstergesi şeridi (I ve e⁻ ters yönlü)
    const barY = iy + ih - 16;
    ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(241, 245, 249, 0.9)';
    ctx.fillRect(ix, barY, iw, 16);
    ctx.fillStyle = isDark ? '#cbd5e1' : '#1e293b';
    ctx.font = '600 9px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const dirLabel = Math.abs(vDrive) < 0.02
      ? 'I = 0 · Yalnızca ısıl titreşim'
      : (vDrive > 0 ? 'Akım I →   ·   Elektron e⁻ ←' : '← Akım I   ·   Elektron e⁻ →');
    ctx.fillText(dirLabel, ix + iw * 0.5, barY + 8);
  } else if (topic === 'thermo') {
    const ratio = clamp(thermoInfo.tempK / 300, 0.15, 3.5);
    const vScale = Math.sqrt(ratio) * 44;
    const pCount = 20;

    for (let i = 0; i < pCount; i += 1) {
      const freqX = 1.1 + (i % 5) * 0.31;
      const freqY = 1.3 + ((i * 3) % 7) * 0.27;
      const px = ix + 10 + ((Math.sin(t * (vScale * 0.03) * freqX + i * 1.7) * 0.5 + 0.5) * (iw - 20));
      const py = iy + 10 + ((Math.cos(t * (vScale * 0.03) * freqY + i * 2.3) * 0.5 + 0.5) * (ih - 20));

      const hotness = clamp((ratio - 0.4) / 2.2, 0, 1);
      const rCol = Math.round(59 + hotness * 190);
      const gCol = Math.round(130 - hotness * 35);
      const bCol = Math.round(246 - hotness * 200);
      ctx.fillStyle = `rgb(${rCol}, ${gCol}, ${bCol})`;
      ctx.beginPath();
      ctx.arc(px, py, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Hız vektörü
      const vx = Math.cos(t * (vScale * 0.03) * freqX + i * 1.7) * clamp(vScale * 0.22, 3, 12);
      const vy = -Math.sin(t * (vScale * 0.03) * freqY + i * 2.3) * clamp(vScale * 0.22, 3, 12);
      ctx.strokeStyle = isDark ? 'rgba(251, 146, 60, 0.55)' : 'rgba(234, 88, 12, 0.48)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + vx, py + vy);
      ctx.stroke();
    }
  } else if (topic === 'waves') {
    const fRaw = waveInfo.freqHz;
    const freqAnim = clamp(fRaw > 20 ? 0.8 + Math.log10(fRaw) * 1.15 : fRaw, 0.3, 6);
    const ampRatio = clamp(resolveNumber(state, ['A', 'amp', 'amplitude'], 1) / 1.5, 0.35, 1.4);
    const cols = 15;
    const rows = 4;

    if (longitudinal) {
      const dxMax = (iw / cols) * 0.46 * ampRatio;
      for (let cIdx = 0; cIdx < cols; cIdx += 1) {
        const baseX = ix + ((cIdx + 0.5) / cols) * iw;
        const phase = cIdx * 0.56 - t * freqAnim * 3.8;
        const comp = clamp((-Math.cos(phase) + 1) * 0.5, 0, 1);
        ctx.fillStyle = isDark
          ? `rgba(192, 132, 252, ${0.04 + comp * 0.14})`
          : `rgba(126, 34, 206, ${0.03 + comp * 0.11})`;
        ctx.fillRect(baseX - iw / (cols * 2), iy, iw / cols, ih);
      }
      for (let rIdx = 0; rIdx < rows; rIdx += 1) {
        const baseY = iy + ((rIdx + 0.5) / rows) * ih;
        for (let cIdx = 0; cIdx < cols; cIdx += 1) {
          const baseX = ix + ((cIdx + 0.5) / cols) * iw;
          const phase = cIdx * 0.56 - t * freqAnim * 3.8;
          const dx = Math.sin(phase) * dxMax;
          const isRef = cIdx === Math.floor(cols / 2);

          ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(100, 116, 139, 0.25)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(baseX, baseY);
          ctx.lineTo(baseX + dx, baseY);
          ctx.stroke();

          ctx.fillStyle = isRef ? '#f59e0b' : (isDark ? '#c084fc' : '#7e22ce');
          ctx.beginPath();
          ctx.arc(baseX + dx, baseY, isRef ? 4.4 : 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      const ampPx = clamp(ih * 0.24 * ampRatio, 8, ih * 0.36);
      for (let rIdx = 0; rIdx < rows; rIdx += 1) {
        const baseY = iy + ((rIdx + 0.5) / rows) * ih;
        for (let cIdx = 0; cIdx < cols; cIdx += 1) {
          const baseX = ix + ((cIdx + 0.5) / cols) * iw;
          const phase = cIdx * 0.52 - t * freqAnim * 3.8;
          const dy = Math.sin(phase) * (ampPx / rows) * 1.85;
          const isRef = cIdx === Math.floor(cols / 2);

          ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(100, 116, 139, 0.22)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(baseX, baseY);
          ctx.lineTo(baseX, baseY + dy);
          ctx.stroke();

          ctx.fillStyle = isRef ? '#f59e0b' : (isDark ? '#c084fc' : '#7e22ce');
          ctx.beginPath();
          ctx.arc(baseX, baseY + dy, isRef ? 4.4 : 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  ctx.restore();
}
