/**
 * TYMM Fizik Şehri — Akıllı Tahta (Smartboard) Çizim/Lazer Katmanı & Tablet/Mobil Dokunmatik Kontroller
 * Zero external dependencies. Clean Pointer Events support for smartboards, Apple Pencil, tablets, and mobile.
 */

import { createVersionedStorage } from './city_store.js';

export const SHARED_3D_QUALITY_KEY = 'fizik_studyo_3d_quality_v1';
const LEGACY_MUSEUM_QUALITY_KEY = 'fizik_studyo_museum_quality_v1';

export const SHARED_3D_QUALITY_PRESETS = Object.freeze({
  high:     { label: 'Yüksek',  maxDpr: 2.0,  shadowMapSize: 2048, defaultPostFx: true,  shadowsEnabled: true },
  balanced: { label: 'Dengeli', maxDpr: 1.25, shadowMapSize: 1024, defaultPostFx: false, shadowsEnabled: true },
  board:    { label: 'Tahta',   maxDpr: 1.0,  shadowMapSize: 1024, defaultPostFx: false, shadowsEnabled: false }
});

const shared3DQualityStorage = createVersionedStorage(SHARED_3D_QUALITY_KEY, {
  version: 1,
  fallback: () => null,
  migrate: (raw) => (SHARED_3D_QUALITY_PRESETS[raw] ? raw : null)
});

const legacyMuseumQualityStorage = createVersionedStorage(LEGACY_MUSEUM_QUALITY_KEY, {
  version: 1,
  fallback: () => null,
  migrate: (raw) => (SHARED_3D_QUALITY_PRESETS[raw] ? raw : null)
});

export function getShared3DQualityMode() {
  if (typeof window === 'undefined') return null;
  const val = shared3DQualityStorage.read();
  if (val && SHARED_3D_QUALITY_PRESETS[val]) return val;
  const legacyVal = legacyMuseumQualityStorage.read();
  return legacyVal && SHARED_3D_QUALITY_PRESETS[legacyVal] ? legacyVal : null;
}

export function setShared3DQualityMode(mode) {
  if (!SHARED_3D_QUALITY_PRESETS[mode]) return null;
  shared3DQualityStorage.write(mode);
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent('fizik:3d-quality-changed', { detail: { mode } }));
    } catch (_) {}
  }
  return mode;
}

let _cachedEtapSession = null;

export function getSmartboardLaunchHints() {
  if (typeof window === 'undefined') {
    return { isEtap: false, isBoardParam: false, boardTier: null, qualityHint: null };
  }
  if (_cachedEtapSession) return _cachedEtapSession;
  let isEtap = false;
  let isBoardParam = false;
  let boardTier = null;
  let qualityHint = null;
  try {
    const params = new URLSearchParams(window.location?.search || '');
    if (params.get('etap') === '1') isEtap = true;
    if (params.get('board') === '1' || isEtap) isBoardParam = true;
    const tier = (params.get('tier') || '').toLowerCase();
    if (tier === 'faz1' || tier === 'faz2' || tier === 'faz3') boardTier = tier;
    const q = (params.get('quality') || '').toLowerCase();
    if (SHARED_3D_QUALITY_PRESETS[q]) qualityHint = q;
  } catch (_) {}
  _cachedEtapSession = { isEtap, isBoardParam, boardTier, qualityHint };
  return _cachedEtapSession;
}

export function detectDevicePerfProfile() {
  if (typeof window === 'undefined') {
    return {
      isTouch: false,
      isPhone: false,
      isTablet: false,
      isSmartboard: false,
      isEtap: false,
      is4K: false,
      boardTier: null,
      maxDpr: 1.5,
      shadowMapSize: 2048,
      defaultPostFx: true,
      shadowsEnabled: true,
      qualityMode: 'high'
    };
  }
  const w = window.innerWidth || 1280;
  const screenW = Math.max(w, window.screen?.width || 0);
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const hasTouch = coarse || ('ontouchstart' in window) || ((navigator.maxTouchPoints || 0) > 0);
  const cores = navigator.hardwareConcurrency || 8;
  const lowCores = cores <= 4;
  const memGb = Number(navigator.deviceMemory) || 0;
  const isPhone = w <= 680;
  const hints = getSmartboardLaunchHints();
  const is4K = w >= 2560 || screenW >= 3000;
  const isSmartboard = Boolean(hints.isEtap || hints.isBoardParam || (!isPhone && w >= 1200 && hasTouch));
  const isTablet = !isPhone && !isSmartboard && (w <= 1080 || hasTouch);

  const boardTier = hints.boardTier || (
    isSmartboard
      ? ((memGb > 0 && memGb <= 4) || cores <= 2 ? 'faz1' : (is4K || (memGb >= 12 && cores >= 8) ? 'faz3' : 'faz2'))
      : null
  );

  let maxDpr = isPhone ? 1.0 : (isTablet || lowCores ? 1.15 : 1.5);
  let shadowMapSize = (isPhone || isTablet || lowCores) ? 1024 : 2048;
  let defaultPostFx = !isPhone && !(isTablet && lowCores);
  let shadowsEnabled = !isPhone;
  let qualityMode = isPhone ? 'board' : ((isTablet || lowCores) ? 'balanced' : 'high');

  if (isSmartboard) {
    if (boardTier === 'faz1') {
      qualityMode = 'board';
      maxDpr = 1.0;
      shadowMapSize = 512;
      defaultPostFx = false;
      shadowsEnabled = false;
    } else if (boardTier === 'faz3' || is4K) {
      // Cap effective 3D buffer on 4K Faz 3 panels so Intel UHD/Iris stays at 60 FPS
      qualityMode = 'balanced';
      maxDpr = Math.min(1.15, w >= 2560 ? 1.0 : 1.15);
      shadowMapSize = 1024;
      defaultPostFx = false;
      shadowsEnabled = true;
    } else {
      qualityMode = 'balanced';
      maxDpr = 1.15;
      shadowMapSize = 1024;
      defaultPostFx = false;
      shadowsEnabled = true;
    }
  }

  const userMode = getShared3DQualityMode() || hints.qualityHint;
  if (userMode && SHARED_3D_QUALITY_PRESETS[userMode]) {
    const p = SHARED_3D_QUALITY_PRESETS[userMode];
    qualityMode = userMode;
    const cap = isPhone ? 1.25 : (is4K && isSmartboard ? 1.25 : 2.0);
    maxDpr = Math.min(cap, p.maxDpr);
    shadowMapSize = (boardTier === 'faz1' && userMode === 'board') ? 512 : p.shadowMapSize;
    defaultPostFx = !isPhone && boardTier !== 'faz1' && p.defaultPostFx;
    shadowsEnabled = p.shadowsEnabled;
  }

  return {
    isTouch: hasTouch,
    isPhone,
    isTablet,
    isSmartboard,
    isEtap: hints.isEtap,
    is4K,
    boardTier,
    maxDpr,
    shadowMapSize,
    defaultPostFx,
    shadowsEnabled,
    qualityMode
  };
}

/**
 * Classroom Smartboard Annotation & Laser Pointer Overlay for the 3D City.
 * Modes: 'pen' (freehand smooth ink), 'arrow' (physics vector arrow), 'laser' (fading red-ember pointer).
 */
export function createCityBoardOverlay(shellEl, { onActiveChange } = {}) {
  if (!shellEl) return null;

  const canvas = document.createElement('canvas');
  canvas.className = 'city-board-canvas';
  canvas.setAttribute('aria-label', '3B Şehir Akıllı Tahta Çizim Katmanı');
  canvas.setAttribute('aria-hidden', 'true');
  shellEl.appendChild(canvas);

  const toolbar = document.createElement('div');
  toolbar.id = 'cityBoardToolbar';
  toolbar.className = 'city-board-toolbar';
  toolbar.setAttribute('role', 'toolbar');
  toolbar.setAttribute('aria-label', 'Akıllı tahta çizim araçları');
  toolbar.setAttribute('aria-hidden', 'true');
  toolbar.setAttribute('inert', '');
  toolbar.innerHTML = `
    <div class="cbt-group" role="group" aria-label="Çizim aracı">
      <button type="button" class="cbt-btn active" data-tool="pen" aria-pressed="true" title="Serbest Kalem">Kalem</button>
      <button type="button" class="cbt-btn" data-tool="arrow" aria-pressed="false" title="Vektör Oku Çiz">Ok</button>
      <button type="button" class="cbt-btn" data-tool="laser" aria-pressed="false" title="Geçici Lazer İşaretçi">Lazer</button>
    </div>
    <span class="cbt-sep" aria-hidden="true"></span>
    <div class="cbt-colors" role="group" aria-label="Kalem rengi">
      <button type="button" class="cbt-swatch active" data-color="#FF4D00" style="--sw:#FF4D00" aria-label="Turuncu" aria-pressed="true"></button>
      <button type="button" class="cbt-swatch" data-color="#0EA5E9" style="--sw:#0EA5E9" aria-label="Mavi" aria-pressed="false"></button>
      <button type="button" class="cbt-swatch" data-color="#10B981" style="--sw:#10B981" aria-label="Yeşil" aria-pressed="false"></button>
      <button type="button" class="cbt-swatch" data-color="#FACC15" style="--sw:#FACC15" aria-label="Sarı" aria-pressed="false"></button>
    </div>
    <span class="cbt-sep" aria-hidden="true"></span>
    <div class="cbt-group" role="group" aria-label="Çizgi kalınlığı">
      <button type="button" class="cbt-btn active" data-width="3.5" aria-pressed="true" title="İnce Kalem">İnce</button>
      <button type="button" class="cbt-btn" data-width="6.5" aria-pressed="false" title="Kalın Kalem">Kalın</button>
    </div>
    <span class="cbt-sep" aria-hidden="true"></span>
    <div class="cbt-group">
      <button type="button" class="cbt-btn" data-action="undo" title="Son çizimi geri al">Geri Al</button>
      <button type="button" class="cbt-btn" data-action="clear" title="Tüm çizimleri temizle">Temizle</button>
      <button type="button" class="cbt-btn cbt-close" data-action="close" title="Çizim katmanını kapat (ESC)">Bitir</button>
    </div>
  `;
  shellEl.appendChild(toolbar);

  const ctx = canvas.getContext('2d');
  let active = false;
  let tool = 'pen';
  let color = '#FF4D00';
  let lineWidth = 3.5;
  let drawing = false;
  let activePointerId = null;
  let strokes = [];
  let currentStroke = null;
  let laserTrail = [];
  let laserRaf = 0;

  function resize() {
    const rect = shellEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redraw();
    }
  }

  function drawArrowHead(c, x1, y1, x2, y2, w) {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const headLen = Math.max(12, w * 3.4);
    c.beginPath();
    c.moveTo(x2, y2);
    c.lineTo(x2 - headLen * Math.cos(ang - 0.45), y2 - headLen * Math.sin(ang - 0.45));
    c.moveTo(x2, y2);
    c.lineTo(x2 - headLen * Math.cos(ang + 0.45), y2 - headLen * Math.sin(ang + 0.45));
    c.stroke();
  }

  function renderStroke(st) {
    if (!ctx || !st || !st.pts.length) return;
    ctx.save();
    ctx.strokeStyle = st.color;
    ctx.lineWidth = st.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 3;

    if (st.tool === 'arrow') {
      const a = st.pts[0];
      const b = st.pts[st.pts.length - 1];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      if (Math.hypot(b.x - a.x, b.y - a.y) > 8) {
        drawArrowHead(ctx, a.x, a.y, b.x, b.y, st.width);
      }
    } else {
      ctx.beginPath();
      const pts = st.pts;
      ctx.moveTo(pts[0].x, pts[0].y);
      if (pts.length === 1) {
        ctx.lineTo(pts[0].x + 0.5, pts[0].y + 0.5);
      } else {
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i].x + pts[i + 1].x) * 0.5;
          const my = (pts[i].y + pts[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function redraw() {
    if (!ctx) return;
    const rect = shellEl.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width + 2, rect.height + 2);
    for (const st of strokes) renderStroke(st);
    if (currentStroke) renderStroke(currentStroke);

    // Fading glowing laser trail
    const now = performance.now();
    laserTrail = laserTrail.filter((p) => now - p.t < 1050);
    if (laserTrail.length > 1) {
      for (let i = 1; i < laserTrail.length; i++) {
        const p0 = laserTrail[i - 1];
        const p1 = laserTrail[i];
        const life = Math.max(0, 1 - (now - p1.t) / 1050);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 59, 48, ${life * 0.92})`;
        ctx.shadowColor = `rgba(255, 77, 0, ${life})`;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2.5 + life * 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        ctx.restore();
      }
      const head = laserTrail[laserTrail.length - 1];
      const headLife = Math.max(0, 1 - (now - head.t) / 1050);
      ctx.save();
      ctx.fillStyle = `rgba(255, 255, 255, ${headLife})`;
      ctx.shadowColor = 'rgba(255, 45, 0, 0.95)';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function tickLaser() {
    laserRaf = 0;
    redraw();
    if (laserTrail.length > 0) {
      laserRaf = requestAnimationFrame(tickLaser);
    }
  }

  function getPos(ev) {
    const rect = canvas.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  }

  function onPointerDown(ev) {
    if (!active) return;
    ev.preventDefault();
    ev.stopPropagation();
    resize();
    drawing = true;
    activePointerId = ev.pointerId;
    canvas.setPointerCapture?.(ev.pointerId);
    const p = getPos(ev);
    if (tool === 'laser') {
      laserTrail.push({ x: p.x, y: p.y, t: performance.now() });
      if (!laserRaf) laserRaf = requestAnimationFrame(tickLaser);
    } else {
      currentStroke = { tool, color, width: lineWidth, pts: [p] };
      redraw();
    }
  }

  function onPointerMove(ev) {
    if (!active || !drawing || ev.pointerId !== activePointerId) return;
    ev.preventDefault();
    const p = getPos(ev);
    if (tool === 'laser') {
      laserTrail.push({ x: p.x, y: p.y, t: performance.now() });
      if (!laserRaf) laserRaf = requestAnimationFrame(tickLaser);
    } else if (currentStroke) {
      if (tool === 'arrow') {
        currentStroke.pts = [currentStroke.pts[0], p];
      } else {
        const last = currentStroke.pts[currentStroke.pts.length - 1];
        if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= 2.2) {
          currentStroke.pts.push(p);
        }
      }
      redraw();
    }
  }

  function onPointerUp(ev) {
    if (!drawing || ev.pointerId !== activePointerId) return;
    drawing = false;
    activePointerId = null;
    if (currentStroke) {
      strokes.push(currentStroke);
      currentStroke = null;
      redraw();
    }
  }

  function setActive(next) {
    active = Boolean(next);
    canvas.classList.toggle('active', active);
    canvas.setAttribute('aria-hidden', String(!active));
    toolbar.classList.toggle('open', active);
    toolbar.setAttribute('aria-hidden', String(!active));
    toolbar.toggleAttribute('inert', !active);
    if (active) resize();
    onActiveChange?.(active);
  }

  toolbar.addEventListener('click', (ev) => {
    const btn = ev.target.closest('button');
    if (!btn) return;
    if (btn.dataset.tool) {
      tool = btn.dataset.tool;
      toolbar.querySelectorAll('[data-tool]').forEach((b) => {
        const on = b.dataset.tool === tool;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    } else if (btn.dataset.color) {
      color = btn.dataset.color;
      toolbar.querySelectorAll('[data-color]').forEach((b) => {
        const on = b.dataset.color === color;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    } else if (btn.dataset.width) {
      lineWidth = Number(btn.dataset.width) || 3.5;
      toolbar.querySelectorAll('[data-width]').forEach((b) => {
        const on = b.dataset.width === btn.dataset.width;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    } else if (btn.dataset.action === 'undo') {
      strokes.pop();
      redraw();
    } else if (btn.dataset.action === 'clear') {
      strokes = [];
      laserTrail = [];
      redraw();
    } else if (btn.dataset.action === 'close') {
      setActive(false);
    }
  });

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp, { passive: true });
  canvas.addEventListener('pointercancel', onPointerUp, { passive: true });

  return {
    isActive: () => active,
    setActive,
    toggle: () => setActive(!active),
    getCanvas: () => canvas,
    hasStrokes: () => strokes.length > 0,
    clear: () => { strokes = []; laserTrail = []; redraw(); },
    resize,
    dispose: () => {
      if (laserRaf) cancelAnimationFrame(laserRaf);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.remove();
      toolbar.remove();
    }
  };
}

