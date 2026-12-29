/**
 * TYMM Fizik Stüdyo — Video Tracker Mini Modülü (#2)
 *  Yerel video (.mp4/.webm/.mov) veya yerleşik İki Boyutta Hareket (g = 10 m/s²) demosu
 *  üzerinde kare kare nokta işaretleme, (t, x, y, v) tablosu, canlı y(t)/x(t) grafiği
 *  ve otomatik kuadratik/lineer regresyon (tahmini g ve v_x) + CSV dışa aktarma.
 */
import { formatMathHTML } from './canvas2d.js';
import { captureFocusOpener, focusDialogInitial, restoreFocusOpener, trapDialogTabKey } from './dialog_focus.js';

const DEMO_FPS = 30;
const DEMO_G = 10;
const DEMO_X0 = 0.65;
const DEMO_Y0 = 0.55;
const DEMO_VX = 4.2;
const DEMO_VY = 6.35;
const DEMO_DURATION = 1.40; // seconds (~42 frames)
const DEMO_SCALE_PX_PER_M = 100; // 100 px = 1 m on 720x420 stage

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

/**
 * Linear least squares fit: y = slope * t + intercept
 */
function linearRegression(ts, ys) {
  const n = ts.length;
  if (n < 2) return null;
  let st = 0, sy = 0, stt = 0, sty = 0;
  for (let i = 0; i < n; i++) {
    st += ts[i];
    sy += ys[i];
    stt += ts[i] * ts[i];
    sty += ts[i] * ys[i];
  }
  const denom = n * stt - st * st;
  if (Math.abs(denom) < 1e-12) return null;
  const slope = (n * sty - st * sy) / denom;
  const intercept = (sy - slope * st) / n;

  const meanY = sy / n;
  let ssTot = 0, ssRes = 0;
  for (let i = 0; i < n; i++) {
    const pred = slope * ts[i] + intercept;
    ssRes += (ys[i] - pred) ** 2;
    ssTot += (ys[i] - meanY) ** 2;
  }
  const r2 = ssTot > 1e-12 ? clamp(1 - ssRes / ssTot, 0, 1) : 1;
  return { slope, intercept, r2 };
}

/**
 * Quadratic least squares fit: y = a * t^2 + b * t + c
 * Uses 3x3 Gaussian elimination with partial pivoting.
 */
function quadraticRegression(ts, ys) {
  const n = ts.length;
  if (n < 3) return null;
  let s0 = n, s1 = 0, s2 = 0, s3 = 0, s4 = 0;
  let sy0 = 0, sy1 = 0, sy2 = 0;
  let tMean = 0;
  for (let i = 0; i < n; i++) tMean += ts[i];
  tMean /= n;
  for (let i = 0; i < n; i++) {
    const t = ts[i] - tMean;
    const t2 = t * t;
    s1 += t;
    s2 += t2;
    s3 += t2 * t;
    s4 += t2 * t2;
    sy0 += ys[i];
    sy1 += t * ys[i];
    sy2 += t2 * ys[i];
  }

  const M = [
    [s0, s1, s2, sy0],
    [s1, s2, s3, sy1],
    [s2, s3, s4, sy2]
  ];

  for (let col = 0; col < 3; col++) {
    let pivot = col;
    for (let r = col + 1; r < 3; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    if (Math.abs(M[pivot][col]) < 1e-12) return null;
    if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }
    const div = M[col][col];
    for (let c = col; c < 4; c++) M[col][c] /= div;
    for (let r = 0; r < 3; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let c = col; c < 4; c++) M[r][c] -= factor * M[col][c];
    }
  }

  const cc = M[0][3];
  const bc = M[1][3];
  const a = M[2][3];
  // Merkezlenmiş katsayıları orijinal t eksenine geri çevir.
  const b = bc - 2 * a * tMean;
  const c = cc - bc * tMean + a * tMean * tMean;
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) return null;

  const meanY = sy0 / n;
  let ssTot = 0, ssRes = 0;
  for (let i = 0; i < n; i++) {
    const t = ts[i];
    const pred = a * t * t + b * t + c;
    ssRes += (ys[i] - pred) ** 2;
    ssTot += (ys[i] - meanY) ** 2;
  }
  const r2 = ssTot > 1e-12 ? clamp(1 - ssRes / ssTot, 0, 1) : 1;
  return { a, b, c, gEst: -2 * a, r2 };
}

function ensureStyles() {
  if (document.getElementById('tf7VideoTrackerStyle')) return;
  const style = document.createElement('style');
  style.id = 'tf7VideoTrackerStyle';
  style.textContent = `
    #videoTrackerModal .tf7-cm-dialog {
      width: min(1160px, 96vw);
      max-height: 92vh;
    }
    .tf7-vt-body {
      display: grid;
      grid-template-columns: minmax(0, 1.45fr) minmax(300px, 1fr);
      gap: 14px;
      padding: 14px 16px;
      overflow: auto;
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      font-family: var(--tf7-sans, system-ui, sans-serif);
    }
    @media (max-width: 900px) {
      .tf7-vt-body { grid-template-columns: 1fr; }
    }
    .tf7-vt-left, .tf7-vt-right {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
    }
    .tf7-vt-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .tf7-vt-btn {
      padding: 6px 10px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel2, #E9E6DD);
      color: var(--tf7-ink, #15171A);
      font: 700 12px var(--tf7-sans, system-ui, sans-serif);
      cursor: pointer;
    }
    .tf7-vt-btn:hover { background: var(--tf7-hover, #E0DCD1); }
    .tf7-vt-btn.primary {
      background: var(--tf7-orange-bg, #0F6B63);
      border-color: var(--tf7-orange, #0F6B63);
      color: #fff;
    }
    .tf7-vt-btn.primary:hover { background: var(--tf7-orange-hover, #DF4200); }
    .tf7-vt-btn.active {
      background: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
      border-color: var(--tf7-active-bg, #15171A);
    }
    .tf7-vt-stage-wrap {
      position: relative;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: #0D1117;
      overflow: hidden;
    }
    .tf7-vt-canvas {
      display: block;
      width: 100%;
      aspect-ratio: 12 / 7;
      cursor: crosshair;
    }
    .tf7-vt-scrubber {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 10px;
      background: var(--tf7-panel2, #E9E6DD);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      border-radius: var(--tf7-r, 4px);
      font: 600 11.5px var(--tf7-mono, 'Space Mono', monospace);
    }
    .tf7-vt-scale-input {
      width: 74px;
      padding: 4px 6px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      font: 700 12px var(--tf7-mono, 'Space Mono', monospace);
    }
    .tf7-vt-reg-cards {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }
    .tf7-vt-card {
      padding: 8px 10px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      background: var(--tf7-panel2, #E9E6DD);
    }
    .tf7-vt-card-label {
      font: 700 10px var(--tf7-mono, 'Space Mono', monospace);
      text-transform: uppercase;
      color: var(--tf7-mut, #50565E);
      letter-spacing: 0.05em;
    }
    .tf7-vt-card-val {
      margin-top: 3px;
      font: 700 15px var(--tf7-mono, 'Space Mono', monospace);
      color: var(--tf7-ink, #15171A);
    }
    .tf7-vt-graph-box {
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: #0D1117;
      padding: 6px;
    }
    .tf7-vt-graph-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
      gap: 6px;
    }
    .tf7-vt-graph-canvas {
      display: block;
      width: 100%;
      height: 168px;
    }
    .tf7-vt-table-wrap {
      flex: 1;
      min-height: 140px;
      max-height: 220px;
      overflow: auto;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      background: var(--tf7-panel2, #E9E6DD);
    }
    .tf7-vt-table {
      width: 100%;
      border-collapse: collapse;
      font: 500 11.5px var(--tf7-mono, 'Space Mono', monospace);
    }
    .tf7-vt-table th {
      position: sticky;
      top: 0;
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-mut, #50565E);
      text-align: right;
      padding: 5px 7px;
      border-bottom: 1px solid var(--tf7-seam-strong, #A8A295);
      font-weight: 700;
    }
    .tf7-vt-table th:first-child, .tf7-vt-table td:first-child { text-align: center; }
    .tf7-vt-table td {
      padding: 4px 7px;
      text-align: right;
      border-bottom: 1px solid var(--tf7-seam, #CFCAC0);
    }
    .tf7-vt-del-row {
      background: transparent;
      border: none;
      color: var(--tf7-mut, #50565E);
      cursor: pointer;
      font-weight: 700;
      padding: 0 4px;
    }
    .tf7-vt-del-row:hover { color: var(--tf7-orange, #0F6B63); }
    .tf7-vt-hint {
      font: 500 11.5px var(--tf7-mono, 'Space Mono', monospace);
      color: var(--tf7-mut, #50565E);
      padding: 6px 9px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel2, #E9E6DD);
      border-left: 3px solid var(--tf7-orange, #0F6B63);
    }
  `;
  document.head.appendChild(style);
}

export function createVideoTrackerModal({ getActiveSim, onAnnounce } = {}) {
  let modalEl = null;
  let isOpen = false;
  let mode = 'demo'; // 'demo' | 'video'
  let videoEl = null;
  let videoObjectUrl = null;
  let videoName = 'Örnek İki Boyutta Hareket (Eğik) Videosu';

  const stageW = 720;
  const stageH = 420;
  let scalePxPerM = DEMO_SCALE_PX_PER_M;
  let autoStepOnClick = true;
  let graphAxis = 'y'; // 'y' | 'x'

  // Playback state
  let playing = false;
  let currentTime = 0;
  let duration = DEMO_DURATION;
  let lastFrameTs = 0;
  let rafId = 0;
  // Uploaded videos are not always 30 fps; measure the real presentation rate.
  let videoFps = DEMO_FPS;
  let fpsSampleToken = 0;

  // Tracked points: { t, px, py } (px, py in stage coordinate space 720x420)
  let points = [];
  let openerEl = null;
  let cursorX = stageW / 2;
  let cursorY = stageH / 2;

  function markPoint(px, py) {
    const t = mode === 'video' && videoEl ? (videoEl.currentTime || 0) : currentTime;
    points.push({ t, px, py });
    updateDataPanel();
    renderStage();
    onAnnounce?.(points.length + '. nokta kaydedildi.');
    if (autoStepOnClick && !playing) stepFrame(1);
  }


  function onKeyDown(ev) {
    if (!isOpen) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      close();
      return;
    }
    if (trapDialogTabKey(ev, modalEl)) return;
    const tag = (ev.target?.tagName || '').toUpperCase();
    if (['INPUT', 'TEXTAREA', 'BUTTON', 'SELECT'].includes(tag)) return;
    if (ev.target?.id === 'vtStageCanvas') {
      const step = ev.shiftKey ? 10 : 1;
      if (ev.key === 'Enter') {
        ev.preventDefault();
        markPoint(cursorX, cursorY);
        return;
      }
      if (ev.key.startsWith('Arrow')) {
        ev.preventDefault();
        const dx = Number(ev.key === 'ArrowRight') - Number(ev.key === 'ArrowLeft');
        const dy = Number(ev.key === 'ArrowDown') - Number(ev.key === 'ArrowUp');
        cursorX = clamp(cursorX + dx * step, 0, stageW - 1);
        cursorY = clamp(cursorY + dy * step, 0, stageH - 1);
        modalEl.querySelector('#vtCursor').textContent = cursorX + ', ' + cursorY + ' px';
        renderStage();
        return;
      }
    }
    if (ev.code === 'Space') {
      ev.preventDefault();
      togglePlay();
    } else if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      stepFrame(1);
    } else if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      stepFrame(-1);
    }
  }

  function revokeVideoUrl() {
    if (videoObjectUrl) {
      try { URL.revokeObjectURL(videoObjectUrl); } catch (_) {}
      videoObjectUrl = null;
    }
  }

  function demoBallMeters(t) {
    const x = DEMO_X0 + DEMO_VX * t;
    const y = Math.max(0.14, DEMO_Y0 + DEMO_VY * t - 0.5 * DEMO_G * t * t);
    return { x, y };
  }

  function stagePxToMeters(px, py) {
    const xM = px / scalePxPerM;
    const yM = (stageH - py) / scalePxPerM;
    return { xM, yM };
  }

  function computePointMetrics() {
    const sorted = [...points].sort((a, b) => a.t - b.t);
    return sorted.map((p, idx) => {
      const { xM, yM } = stagePxToMeters(p.px, p.py);
      let vx = null;
      let vy = null;
      let v = null;
      if (idx > 0) {
        const prev = sorted[idx - 1];
        const dt = p.t - prev.t;
        if (Math.abs(dt) > 1e-5) {
          const prevM = stagePxToMeters(prev.px, prev.py);
          vx = (xM - prevM.xM) / dt;
          vy = (yM - prevM.yM) / dt;
          v = Math.hypot(vx, vy);
        }
      }
      return { idx: idx + 1, t: p.t, x: xM, y: yM, vx, vy, v, px: p.px, py: p.py, ref: p };
    });
  }

  function setTime(t) {
    const dur = getDuration();
    currentTime = clamp(t, 0, Math.max(0.01, dur));
    if (mode === 'video' && videoEl && Number.isFinite(videoEl.duration)) {
      try {
        videoEl.currentTime = currentTime;
      } catch (_) {}
    }
    syncScrubberUI();
    renderStage();
  }

  function getDuration() {
    if (mode === 'video' && videoEl && Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
      return videoEl.duration;
    }
    return DEMO_DURATION;
  }

  function togglePlay() {
    if (mode === 'video' && videoEl) {
      if (videoEl.paused) {
        videoEl.play().then(() => {
          playing = true;
          startFpsSampling();
          updatePlayButton();
        }).catch(() => {});
      } else {
        videoEl.pause();
        playing = false;
        updatePlayButton();
      }
      return;
    }
    playing = !playing;
    if (playing && currentTime >= DEMO_DURATION - 0.01) {
      currentTime = 0;
    }
    lastFrameTs = performance.now();
    updatePlayButton();
  }

  function stepFrame(dir) {
    if (playing) {
      if (mode === 'video' && videoEl) videoEl.pause();
      playing = false;
      updatePlayButton();
    }
    const fps = mode === 'video' ? videoFps : DEMO_FPS;
    const dt = 1 / fps;
    setTime(currentTime + dir * dt);
  }

  function startDemoMode() {
    if (videoEl) {
      try { videoEl.pause(); } catch (_) {}
    }
    fpsSampleToken += 1;
    playing = false;
    mode = 'demo';
    videoName = 'Örnek İki Boyutta Hareket (Eğik) Videosu (g = 10 m/s²)';
    duration = DEMO_DURATION;
    scalePxPerM = DEMO_SCALE_PX_PER_M;
    currentTime = 0;
    points = [];

    const scaleInput = modalEl?.querySelector('#vtScaleInput');
    if (scaleInput) scaleInput.value = String(scalePxPerM);
    const nameEl = modalEl?.querySelector('#vtSourceLabel');
    if (nameEl) nameEl.textContent = videoName;

    updatePlayButton();
    syncScrubberUI();
    updateDataPanel();
    renderStage();
    onAnnounce?.('Örnek İki Boyutta Hareket (Eğik) Videosu yüklendi. Topun üzerine tıklayarak kare kare izle.');
  }

  function startFpsSampling() {
    if (!videoEl || typeof videoEl.requestVideoFrameCallback !== 'function') return;
    const token = ++fpsSampleToken;
    let samples = [];
    const sample = (_now, metadata) => {
      if (token !== fpsSampleToken || !videoEl || !metadata || !Number.isFinite(metadata.mediaTime)) return;
      samples.push({ time: metadata.mediaTime, frames: metadata.presentedFrames });
      if (samples.length >= 12) {
        const first = samples[0];
        const last = samples[samples.length - 1];
        const elapsed = last.time - first.time;
        const frameDelta = last.frames - first.frames;
        if (elapsed > 0.05 && frameDelta > 0) {
          videoFps = clamp(frameDelta / elapsed, 1, 240);
          renderStage();
        }
        samples = [];
      }
      if (!videoEl.paused && !videoEl.ended) {
        videoEl.requestVideoFrameCallback(sample);
      }
    };
    videoEl.requestVideoFrameCallback(sample);
  }

  function handleFileUpload(file) {
    if (!file) return;
    fpsSampleToken += 1;
    videoFps = DEMO_FPS;
    revokeVideoUrl();
    videoObjectUrl = URL.createObjectURL(file);
    if (!videoEl) {
      videoEl = document.createElement('video');
      videoEl.playsInline = true;
      videoEl.muted = true;
      videoEl.preload = 'auto';
      videoEl.addEventListener('loadedmetadata', () => {
        duration = Number.isFinite(videoEl.duration) ? videoEl.duration : 1;
        currentTime = 0;
        videoFps = DEMO_FPS;
        startFpsSampling();
        syncScrubberUI();
        renderStage();
      });
      videoEl.addEventListener('seeked', () => renderStage());
      videoEl.addEventListener('ended', () => {
        playing = false;
        updatePlayButton();
      });
    }
    videoEl.src = videoObjectUrl;
    videoEl.load();
    mode = 'video';
    playing = false;
    points = [];
    videoName = file.name || 'Yerel Video';
    const nameEl = modalEl?.querySelector('#vtSourceLabel');
    if (nameEl) nameEl.textContent = videoName;
    updatePlayButton();
    updateDataPanel();
    onAnnounce?.(`Video yüklendi: ${videoName}`);
  }

  function exportCSV() {
    const rows = computePointMetrics();
    if (!rows.length) {
      onAnnounce?.('CSV indirmek için önce en az bir nokta işaretleyin.');
      return;
    }
    const header = 'nokta,t_s,x_m,y_m,vx_m_s,vy_m_s,v_m_s';
    const lines = rows.map((r) => [
      r.idx,
      r.t.toFixed(4),
      r.x.toFixed(4),
      r.y.toFixed(4),
      r.vx === null ? '' : r.vx.toFixed(4),
      r.vy === null ? '' : r.vy.toFixed(4),
      r.v === null ? '' : r.v.toFixed(4)
    ].join(','));
    const csv = [header, ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const simCode = (getActiveSim?.()?.code || 'video_tracker').replace(/[^a-zA-Z0-9_-]/g, '_');
    a.download = `${simCode}_tracker.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onAnnounce?.(`${rows.length} nokta CSV olarak indirildi.`);
  }

  function drawDemoScene(ctx, t) {
    // Lab wall background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, stageH);
    bgGrad.addColorStop(0, '#121822');
    bgGrad.addColorStop(1, '#1A2332');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, stageW, stageH);

    // 1m calibration grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= stageW; x += DEMO_SCALE_PX_PER_M / 2) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, stageH); ctx.stroke();
    }
    for (let y = stageH; y >= 0; y -= DEMO_SCALE_PX_PER_M / 2) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(stageW, y); ctx.stroke();
    }

    // Floor line
    ctx.fillStyle = '#253142';
    ctx.fillRect(0, stageH - 14, stageW, 14);
    ctx.strokeStyle = 'rgba(184, 255, 207, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, stageH - 14);
    ctx.lineTo(stageW, stageH - 14);
    ctx.stroke();

    // 1-meter calibration stick on wall
    const rx = 560;
    const ry = 42;
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(rx, ry, DEMO_SCALE_PX_PER_M, 8);
    ctx.fillStyle = '#15171A';
    for (let k = 0; k < 5; k++) {
      if (k % 2 === 0) ctx.fillRect(rx + k * 20, ry, 20, 8);
    }
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.fillStyle = '#F59E0B';
    ctx.fillText('1.00 m (100 px)', rx - 2, ry - 6);

    // Subtle stroboscopic ghosts
    for (let st = 0; st < t; st += 0.10) {
      const m = demoBallMeters(st);
      const gx = m.x * DEMO_SCALE_PX_PER_M;
      const gy = stageH - m.y * DEMO_SCALE_PX_PER_M;
      ctx.fillStyle = 'rgba(20, 184, 166, 0.20)';
      ctx.beginPath();
      ctx.arc(gx, gy, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Current projectile sphere
    const pos = demoBallMeters(t);
    const bx = pos.x * DEMO_SCALE_PX_PER_M;
    const by = stageH - pos.y * DEMO_SCALE_PX_PER_M;
    const ballGrad = ctx.createRadialGradient(bx - 4, by - 4, 2, bx, by, 13);
    ballGrad.addColorStop(0, '#FFF5CC');
    ballGrad.addColorStop(0.45, '#FF6B1A');
    ballGrad.addColorStop(1, '#B32D00');
    ctx.fillStyle = ballGrad;
    ctx.beginPath();
    ctx.arc(bx, by, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  function renderStage() {
    if (!modalEl) return;
    const canvas = modalEl.querySelector('#vtStageCanvas');
    if (!canvas) return;
    if (canvas.width !== stageW || canvas.height !== stageH) {
      canvas.width = stageW;
      canvas.height = stageH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, stageW, stageH);

    if (mode === 'video' && videoEl && videoEl.readyState >= 2) {
      // Letterbox-fit video into 720x420
      const vw = videoEl.videoWidth || stageW;
      const vh = videoEl.videoHeight || stageH;
      const scale = Math.min(stageW / vw, stageH / vh);
      const dw = vw * scale;
      const dh = vh * scale;
      const dx = (stageW - dw) * 0.5;
      const dy = (stageH - dh) * 0.5;
      ctx.fillStyle = '#0D1117';
      ctx.fillRect(0, 0, stageW, stageH);
      ctx.drawImage(videoEl, dx, dy, dw, dh);
    } else {
      drawDemoScene(ctx, currentTime);
    }

    // Draw tracked trajectory & numbered crosshairs
    const sorted = [...points].sort((a, b) => a.t - b.t);
    if (sorted.length > 1) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      sorted.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.px, p.py);
        else ctx.lineTo(p.px, p.py);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }

    sorted.forEach((p, idx) => {
      const num = idx + 1;
      ctx.strokeStyle = '#B8FFCF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p.px - 9, p.py); ctx.lineTo(p.px + 9, p.py);
      ctx.moveTo(p.px, p.py - 9); ctx.lineTo(p.px, p.py + 9);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(p.px, p.py, 5.5, 0, Math.PI * 2);
      ctx.strokeStyle = '#14B8A6';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = '700 11px "Space Mono", monospace';
      ctx.fillStyle = '#0D1117';
      ctx.fillRect(p.px + 8, p.py - 18, 24, 14);
      ctx.fillStyle = '#F59E0B';
      ctx.fillText(`#${num}`, p.px + 10, p.py - 7);
    });

    if (document.activeElement === canvas) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cursorX - 9, cursorY);
      ctx.lineTo(cursorX + 9, cursorY);
      ctx.moveTo(cursorX, cursorY - 9);
      ctx.lineTo(cursorX, cursorY + 9);
      ctx.strokeStyle = '#07110f';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // HUD timecode overlay
    const frameIdx = Math.round(currentTime * (mode === 'video' ? videoFps : DEMO_FPS));
    ctx.fillStyle = 'rgba(13, 17, 23, 0.78)';
    ctx.fillRect(10, 10, 210, 24);
    ctx.font = '700 11.5px "Space Mono", monospace';
    ctx.fillStyle = '#B8FFCF';
    ctx.fillText(`t = ${currentTime.toFixed(3)} s · Kare ${frameIdx}`, 18, 26);
  }

  function renderGraph(rows, qReg, lReg) {
    if (!modalEl) return;
    const canvas = modalEl.querySelector('#vtGraphCanvas');
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.clientWidth || 320;
    const cssH = canvas.clientHeight || 168;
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

    const padL = 38;
    const padR = 14;
    const padT = 16;
    const padB = 24;
    const w = Math.max(40, cssW - padL - padR);
    const h = Math.max(40, cssH - padT - padB);

    // Axes
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + h);
    ctx.lineTo(padL + w, padT + h);
    ctx.stroke();

    if (!rows.length) {
      ctx.font = '500 11px "Space Mono", monospace';
      ctx.fillStyle = 'rgba(203, 213, 225, 0.6)';
      ctx.fillText('Video üzerinde topa tıklayın → grafik çizilir', padL + 8, padT + h * 0.5);
      ctx.restore();
      return;
    }

    const ts = rows.map((r) => r.t);
    const vs = rows.map((r) => (graphAxis === 'y' ? r.y : r.x));
    const tMin = Math.min(...ts);
    const tMax = Math.max(tMin + 0.1, ...ts);
    const vMin = Math.min(0, ...vs);
    const vMax = Math.max(vMin + 0.5, ...vs) * 1.08;

    const mapX = (t) => padL + ((t - tMin) / (tMax - tMin)) * w;
    const mapY = (v) => padT + h - ((v - vMin) / (vMax - vMin)) * h;

    // Fitted curve
    if (graphAxis === 'y' && qReg) {
      ctx.strokeStyle = '#14B8A6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 50; i++) {
        const t = tMin + (i / 50) * (tMax - tMin);
        const pred = qReg.a * t * t + qReg.b * t + qReg.c;
        const px = mapX(t);
        const py = clamp(mapY(pred), padT, padT + h);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else if (graphAxis === 'x' && lReg) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mapX(tMin), clamp(mapY(lReg.slope * tMin + lReg.intercept), padT, padT + h));
      ctx.lineTo(mapX(tMax), clamp(mapY(lReg.slope * tMax + lReg.intercept), padT, padT + h));
      ctx.stroke();
    }

    // Data points
    rows.forEach((r) => {
      const px = mapX(r.t);
      const py = mapY(graphAxis === 'y' ? r.y : r.x);
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Axis labels
    ctx.font = '600 10px "Space Mono", monospace';
    ctx.fillStyle = '#B8FFCF';
    ctx.fillText(graphAxis === 'y' ? 'y (m)' : 'x (m)', 4, 12);
    ctx.fillText('t (s)', cssW - 34, cssH - 6);
    ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
    ctx.fillText(vMax.toFixed(1), 4, padT + 6);
    ctx.fillText(vMin.toFixed(1), 4, padT + h);
    ctx.fillText(tMax.toFixed(2), padL + w - 24, cssH - 6);

    ctx.restore();
  }

  function updateDataPanel() {
    if (!modalEl) return;
    const rows = computePointMetrics();
    const ts = rows.map((r) => r.t);
    const xs = rows.map((r) => r.x);
    const ys = rows.map((r) => r.y);
    const qReg = quadraticRegression(ts, ys);
    const lReg = linearRegression(ts, xs);

    const gEl = modalEl.querySelector('#vtRegG');
    const vxEl = modalEl.querySelector('#vtRegVx');
    if (gEl) {
      gEl.innerHTML = qReg
        ? formatMathHTML(`${qReg.gEst.toFixed(2)} m/s² (R²=${qReg.r2.toFixed(3)})`)
        : '≥3 nokta gerekli';
    }
    if (vxEl) {
      vxEl.innerHTML = lReg
        ? formatMathHTML(`${lReg.slope.toFixed(2)} m/s (R²=${lReg.r2.toFixed(3)})`)
        : '≥2 nokta gerekli';
    }

    const tbody = modalEl.querySelector('#vtTableBody');
    if (tbody) {
      if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--tf7-mut,#50565E);padding:12px;">Henüz nokta yok — video karesine tıklayın.</td></tr>';
      } else {
        tbody.innerHTML = rows.map((r, i) => `
          <tr>
            <td>#${r.idx}</td>
            <td>${r.t.toFixed(3)}</td>
            <td>${r.x.toFixed(2)}</td>
            <td>${r.y.toFixed(2)}</td>
            <td>${r.v === null ? '—' : r.v.toFixed(2)}</td>
            <td><button type="button" class="tf7-vt-del-row" data-vt-del="${i}" title="Noktayı sil">×</button></td>
          </tr>
        `).join('');
        tbody.querySelectorAll('[data-vt-del]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.getAttribute('data-vt-del'));
            const targetRef = rows[idx]?.ref;
            if (targetRef) {
              const pIdx = points.indexOf(targetRef);
              if (pIdx >= 0) points.splice(pIdx, 1);
              updateDataPanel();
              renderStage();
            }
          });
        });
      }
    }

    renderGraph(rows, qReg, lReg);
  }

  function updatePlayButton() {
    const btn = modalEl?.querySelector('#btnVtPlay');
    if (btn) {
      btn.textContent = playing ? 'Duraklat' : 'Oynat';
      btn.classList.toggle('active', playing);
    }
  }

  function syncScrubberUI() {
    if (!modalEl) return;
    const dur = getDuration();
    const scrub = modalEl.querySelector('#vtScrubber');
    const lbl = modalEl.querySelector('#vtTimeLabel');
    if (scrub) {
      scrub.max = String(dur.toFixed(3));
      scrub.value = String(currentTime.toFixed(3));
    }
    if (lbl) {
      lbl.textContent = `${currentTime.toFixed(2)}s / ${dur.toFixed(2)}s`;
    }
  }

  function loop(ts) {
    if (!isOpen) return;
    if (playing) {
      if (mode === 'video' && videoEl) {
        currentTime = videoEl.currentTime || 0;
        syncScrubberUI();
      } else {
        const dt = lastFrameTs ? Math.min(0.08, (ts - lastFrameTs) / 1000) : 0;
        currentTime += dt;
        if (currentTime >= DEMO_DURATION) {
          currentTime = DEMO_DURATION;
          playing = false;
          updatePlayButton();
        }
        syncScrubberUI();
      }
      renderStage();
    }
    lastFrameTs = ts;
    rafId = requestAnimationFrame(loop);
  }

  function ensureModal() {
    ensureStyles();
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'videoTrackerModal';
    modalEl.className = 'tf7-cm-backdrop';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-label', 'Video Hareket Analizi');
    modalEl.addEventListener('click', (ev) => {
      if (ev.target === modalEl) close();
    });
    document.body.appendChild(modalEl);
    return modalEl;
  }

  function buildUI() {
    const root = ensureModal();
    root.innerHTML = `
      <div class="tf7-cm-dialog">
        <div class="tf7-cm-header">
          <div>
            <div class="tf7-cm-title">Video Hareket Analizi — Kare Kare İnceleme</div>
            <div id="vtSourceLabel" class="tf7-cm-sub">${escapeHTML(videoName)}</div>
          </div>
          <button type="button" id="btnCloseVideoTracker" class="tf7-cm-close">Kapat</button>
        </div>
        <div class="tf7-vt-body">
          <div class="tf7-vt-left">
            <div class="tf7-vt-toolbar">
              <button type="button" id="btnVtUpload" class="tf7-vt-btn">Video Yükle</button>
              <input type="file" id="vtFileInput" aria-label="Video seç" accept="video/*,.mp4,.webm,.mov" hidden />
              <button type="button" id="btnVtDemo" class="tf7-vt-btn primary">Örnek İki Boyutta Hareket (Eğik) Videosu</button>
              <button type="button" id="btnVtClear" class="tf7-vt-btn">Noktaları Temizle</button>
              <button type="button" id="btnVtCsv" class="tf7-vt-btn">CSV İndir</button>
            </div>
            <div class="tf7-vt-stage-wrap">
              <canvas id="vtStageCanvas" tabindex="0" aria-label="Hareket izleme alanı" aria-describedby="vtKeys" class="tf7-vt-canvas" width="${stageW}" height="${stageH}"></canvas>
            </div>
            <div class="tf7-vt-toolbar">
              <button type="button" id="btnVtPlay" class="tf7-vt-btn">Oynat</button>
              <button type="button" id="btnVtPrev" class="tf7-vt-btn">-1 Kare</button>
              <button type="button" id="btnVtNext" class="tf7-vt-btn">+1 Kare</button>
              <label style="display:inline-flex;align-items:center;gap:5px;font:600 11.5px var(--tf7-mono,monospace);margin-left:auto;">
                <span>Ölçek (px/m):</span>
                <input type="number" id="vtScaleInput" class="tf7-vt-scale-input" min="5" max="2000" step="1" value="${scalePxPerM}" />
              </label>
              <label style="display:inline-flex;align-items:center;gap:5px;font:600 11.5px var(--tf7-sans,sans-serif);cursor:pointer;">
                <input type="checkbox" id="chkVtAutoStep" ${autoStepOnClick ? 'checked' : ''} style="accent-color:var(--tf7-orange,#0F6B63);" />
                <span>Tıklayınca +1 Kare</span>
              </label>
            </div>
            <div class="tf7-vt-scrubber">
              <span id="vtTimeLabel">0.00s / ${DEMO_DURATION.toFixed(2)}s</span>
              <input type="range" id="vtScrubber" min="0" max="${DEMO_DURATION}" step="0.005" value="0" style="flex:1;accent-color:var(--tf7-orange,#0F6B63);" />
            </div>
            <div class="tf7-vt-hint">
              Cismin merkezine tıklayın veya <span id="vtKeys">izleme alanında oklarla ilerleyip Enter ile nokta ekleyin. Shift ile 10 piksel ilerleyin.</span>
              <output id="vtCursor" aria-label="İşaretçi konumu">${cursorX}, ${cursorY} px</output>
            </div>
          </div>

          <div class="tf7-vt-right">
            <div class="tf7-vt-reg-cards">
              <div class="tf7-vt-card">
                <div class="tf7-vt-card-label">Kuadratik Regresyon (g)</div>
                <div id="vtRegG" class="tf7-vt-card-val">≥3 nokta gerekli</div>
              </div>
              <div class="tf7-vt-card">
                <div class="tf7-vt-card-label">Lineer Regresyon (v_x)</div>
                <div id="vtRegVx" class="tf7-vt-card-val">≥2 nokta gerekli</div>
              </div>
            </div>

            <div class="tf7-vt-graph-box">
              <div class="tf7-vt-graph-head">
                <span style="font:700 11px var(--tf7-mono,monospace);color:#B8FFCF;">CANLI KONUM-ZAMAN GRAFİĞİ</span>
                <div style="display:flex;gap:4px;">
                  <button type="button" class="tf7-vt-btn${graphAxis === 'y' ? ' active' : ''}" data-vt-axis="y" style="padding:3px 8px;font-size:11px;">y(t)</button>
                  <button type="button" class="tf7-vt-btn${graphAxis === 'x' ? ' active' : ''}" data-vt-axis="x" style="padding:3px 8px;font-size:11px;">x(t)</button>
                </div>
              </div>
              <canvas id="vtGraphCanvas" class="tf7-vt-graph-canvas"></canvas>
            </div>

            <div class="tf7-vt-table-wrap">
              <table class="tf7-vt-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>t (s)</th>
                    <th>x (m)</th>
                    <th>y (m)</th>
                    <th>v (m/s)</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody id="vtTableBody"></tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    root.querySelector('#btnCloseVideoTracker')?.addEventListener('click', close);
    root.querySelector('#btnVtUpload').addEventListener('click', () => root.querySelector('#vtFileInput').click());
    root.querySelector('#vtFileInput')?.addEventListener('change', (ev) => {
      const f = ev.target?.files?.[0];
      if (f) handleFileUpload(f);
    });
    root.querySelector('#btnVtDemo')?.addEventListener('click', startDemoMode);
    root.querySelector('#btnVtPlay')?.addEventListener('click', togglePlay);
    root.querySelector('#btnVtPrev')?.addEventListener('click', () => stepFrame(-1));
    root.querySelector('#btnVtNext')?.addEventListener('click', () => stepFrame(1));
    root.querySelector('#btnVtClear')?.addEventListener('click', () => {
      points = [];
      updateDataPanel();
      renderStage();
      onAnnounce?.('İşaretli noktalar temizlendi.');
    });
    root.querySelector('#btnVtCsv')?.addEventListener('click', exportCSV);

    const scaleInput = root.querySelector('#vtScaleInput');
    scaleInput?.addEventListener('input', () => {
      const val = Number(scaleInput.value);
      if (Number.isFinite(val) && val >= 5 && val <= 2000) {
        scalePxPerM = val;
        updateDataPanel();
      }
    });

    const chkAuto = root.querySelector('#chkVtAutoStep');
    chkAuto?.addEventListener('change', () => {
      autoStepOnClick = Boolean(chkAuto.checked);
    });

    const scrub = root.querySelector('#vtScrubber');
    scrub?.addEventListener('input', () => {
      if (playing) {
        if (mode === 'video' && videoEl) videoEl.pause();
        playing = false;
        updatePlayButton();
      }
      setTime(Number(scrub.value) || 0);
    });

    root.querySelectorAll('[data-vt-axis]').forEach((btn) => {
      btn.addEventListener('click', () => {
        graphAxis = btn.getAttribute('data-vt-axis') === 'x' ? 'x' : 'y';
        root.querySelectorAll('[data-vt-axis]').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-vt-axis') === graphAxis);
        });
        updateDataPanel();
      });
    });

    const canvas = root.querySelector('#vtStageCanvas');
    canvas.addEventListener('focus', renderStage);
    canvas.addEventListener('blur', renderStage);
    canvas.addEventListener('click', (ev) => {
      const rect = canvas.getBoundingClientRect();
      const px = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * stageW;
      const py = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * stageH;
      cursorX = clamp(Math.round(px), 0, stageW - 1);
      cursorY = clamp(Math.round(py), 0, stageH - 1);
      root.querySelector('#vtCursor').textContent = cursorX + ', ' + cursorY + ' px';
      markPoint(px, py);
    });
  }

  function open() {
    const root = ensureModal();
    if (!isOpen) openerEl = captureFocusOpener();
    isOpen = true;
    root.style.display = 'flex';
    buildUI();
    focusDialogInitial(root, root.querySelector('#btnCloseVideoTracker'));
    window.addEventListener('keydown', onKeyDown, true);
    syncScrubberUI();
    updateDataPanel();
    renderStage();
    lastFrameTs = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function close() {
    const wasOpen = isOpen;
    isOpen = false;
    playing = false;
    fpsSampleToken += 1;
    cancelAnimationFrame(rafId);
    rafId = 0;
    if (videoEl) {
      try { videoEl.pause(); } catch (_) {}
    }
    window.removeEventListener('keydown', onKeyDown, true);
    if (modalEl) modalEl.style.display = 'none';
    if (wasOpen) restoreFocusOpener(openerEl);
    openerEl = null;
  }

  function destroy() {
    close();
    revokeVideoUrl();
    if (videoEl) {
      videoEl.src = '';
      videoEl = null;
    }
    if (modalEl) {
      modalEl.remove();
      modalEl = null;
    }
  }

  return { open, close, destroy };
}
