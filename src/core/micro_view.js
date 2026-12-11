// Konuya özel mikroskobik görünüm katmanı (2B sahne üzerinde mercek / kesit görünümü)

const MICRO_TOPICS = new Set(['electricity', 'thermo', 'waves']);

export function supportsMicroView(topic) {
  return MICRO_TOPICS.has(topic);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function resolveNumber(state, keys, fallback) {
  if (!state) return fallback;
  for (let i = 0; i < keys.length; i += 1) {
    const val = state[keys[i]];
    if (typeof val === 'number' && Number.isFinite(val)) return val;
  }
  return fallback;
}

export function drawMicroscopicOverlay2D(lab, sim, state, topic) {
  if (!lab || !lab.ctx || !supportsMicroView(topic)) return;

  const { ctx, width, height, theme } = lab;
  if (!width || !height) return;

  const isDark = theme === 'dark';
  const boxW = Math.min(248, Math.max(196, Math.round(width * 0.28)));
  const boxH = Math.min(168, Math.max(134, Math.round(height * 0.28)));
  const x0 = Math.max(14, width - boxW - 16);
  const y0 = 16;
  const r = 12;

  const t = resolveNumber(state, ['t', 'time'], performance.now() * 0.001);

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
    title = 'İletken İçi (e⁻ Akışı)';
    const current = resolveNumber(state, ['I', 'current', 'i', 'V', 'voltage', 'emf'], 1.5);
    subtitle = `Sürüklenme ~ ${Math.abs(current).toFixed(1)}`;
    accent = '#38bdf8';
  } else if (topic === 'thermo') {
    title = 'Moleküler Kinetik';
    const temp = resolveNumber(state, ['T', 'temp', 'temperature', 'T1', 'Q'], 300);
    subtitle = `T ≈ ${Math.round(temp)} K`;
    accent = '#f97316';
  } else if (topic === 'waves') {
    title = 'Ortam Tanecikleri';
    const freq = resolveNumber(state, ['f', 'freq', 'frequency', 'omega'], 1.5);
    subtitle = `f = ${freq.toFixed(1)} Hz`;
    accent = '#a855f7';
  }

  // Mercek rozeti
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(x0 + 14, y0 + headerH / 2, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
  ctx.font = '600 11px system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(title, x0 + 24, y0 + headerH / 2 + 0.5);

  ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
  ctx.font = '500 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(subtitle, x0 + boxW - 10, y0 + headerH / 2 + 0.5);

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
    const drive = resolveNumber(state, ['I', 'current', 'i'], NaN);
    const vDrive = Number.isFinite(drive) ? drive : resolveNumber(state, ['V', 'voltage', 'emf'], 1.2) * 0.4;
    const speed = clamp(vDrive, -6, 6) * 26;
    const tempVib = resolveNumber(state, ['R', 'resistance', 'T'], 1) * 0.35;
    const vibAmp = clamp(tempVib, 0.6, 2.6);

    // İletken metal örgü iyonları (+)
    const cols = 6;
    const rows = 3;
    for (let rIdx = 0; rIdx < rows; rIdx += 1) {
      for (let cIdx = 0; cIdx < cols; cIdx += 1) {
        const bx = ix + ((cIdx + 0.5) / cols) * iw + Math.sin(t * 9 + rIdx * 2 + cIdx) * vibAmp;
        const by = iy + ((rIdx + 0.5) / rows) * ih + Math.cos(t * 10 + cIdx * 3 + rIdx) * vibAmp;
        ctx.fillStyle = isDark ? 'rgba(248, 113, 113, 0.25)' : 'rgba(239, 68, 68, 0.16)';
        ctx.beginPath();
        ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isDark ? 'rgba(248, 113, 113, 0.65)' : 'rgba(220, 38, 38, 0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = isDark ? '#fca5a5' : '#b91c1c';
        ctx.font = '700 9px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+', bx, by + 0.5);
      }
    }

    // Serbest elektronlar (-)
    const eCount = 16;
    for (let i = 0; i < eCount; i += 1) {
      const seedX = (i * 37.3) % iw;
      const seedY = ((i * 53.7) % (ih - 16)) + 8;
      let ex = (seedX + t * speed + i * 7) % iw;
      if (ex < 0) ex += iw;
      const ey = iy + seedY + Math.sin(t * 6 + i * 1.9) * 3.5;

      // Hareket izi
      const trailDir = speed >= 0 ? -1 : 1;
      const trailLen = clamp(Math.abs(speed) * 0.18, 2, 14);
      ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.45)' : 'rgba(2, 132, 199, 0.35)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ix + ex, ey);
      ctx.lineTo(ix + ex + trailDir * trailLen, ey);
      ctx.stroke();

      ctx.fillStyle = isDark ? '#38bdf8' : '#0284c7';
      ctx.beginPath();
      ctx.arc(ix + ex, ey, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (topic === 'thermo') {
    const temp = resolveNumber(state, ['T', 'temp', 'temperature', 'T1'], 300);
    const ratio = clamp(temp / 300, 0.25, 3.2);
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
      ctx.strokeStyle = isDark ? 'rgba(251, 146, 60, 0.5)' : 'rgba(234, 88, 12, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + vx, py + vy);
      ctx.stroke();
    }
  } else if (topic === 'waves') {
    const freq = clamp(resolveNumber(state, ['f', 'freq', 'frequency'], 1.6), 0.3, 6);
    const ampRatio = clamp(resolveNumber(state, ['A', 'amp', 'amplitude'], 1) / 1.5, 0.35, 1.4);
    const ampPx = clamp(ih * 0.24 * ampRatio, 8, ih * 0.36);
    const cols = 15;
    const rows = 4;

    for (let rIdx = 0; rIdx < rows; rIdx += 1) {
      const baseY = iy + ((rIdx + 0.5) / rows) * ih;
      for (let cIdx = 0; cIdx < cols; cIdx += 1) {
        const baseX = ix + ((cIdx + 0.5) / cols) * iw;
        const phase = cIdx * 0.52 - t * freq * 3.8;
        const dy = Math.sin(phase) * (ampPx / rows) * 1.85;
        const isRef = cIdx === Math.floor(cols / 2);

        // Denge çizgisi işareti
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(100, 116, 139, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(baseX, baseY);
        ctx.lineTo(baseX, baseY + dy);
        ctx.stroke();

        ctx.fillStyle = isRef
          ? '#f59e0b'
          : (isDark ? '#c084fc' : '#7e22ce');
        ctx.beginPath();
        ctx.arc(baseX, baseY + dy, isRef ? 4.4 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.restore();
}
