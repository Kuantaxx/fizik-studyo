/**
 * TYMM Fizik Stüdyo — Stage UX & Productivity Tools (TF-7)
 *  #3 Olay Tetikleyicili Otomatik Duraklatma / Ağır Çekim (createEventSnapController)
 *  #7 Sahneye Sabitlenebilir Öğretmen Notları & Paylaşım (createPinNotesController)
 *  #8 Cmd+K / Ctrl+K Hızlı Komut Paleti (createCommandPalette)
 */
import { formatMathHTML } from './canvas2d.js';
import { captureFocusOpener, restoreFocusOpener, trapDialogTabKey } from './dialog_focus.js';

const STYLE_ID = 'tf7-stage-ux-tools-styles';
const PIN_STORAGE_KEY = 'tymm_pin_notes_v1';

const SNAP_MODES = ['off', 'pause_critical', 'slowmo_critical'];
const SNAP_MODE_META = {
  off: {
    label: 'Kapalı',
    shortLabel: 'Olay Yakala: Kapalı',
    badge: 'KAPALI'
  },
  pause_critical: {
    label: 'Kritik Anda Duraklat',
    shortLabel: 'Kritik Duraklat',
    badge: 'DURAKLAT'
  },
  slowmo_critical: {
    label: 'Kritik Anda 0,15× Ağır Çekim',
    shortLabel: 'Kritik 0,15×',
    badge: '0,15× AĞIR'
  }
};

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function nowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

/**
 * Turkish-aware search normalizer (İ/I/ı -> i, Ş/ş -> s, Ğ/ğ -> g, Ü/ü -> u, Ö/ö -> o, Ç/ç -> c).
 */
function normalizeTR(text) {
  return String(text ?? '')
    .replace(/[İIı]/g, 'i')
    .replace(/[Şş]/g, 's')
    .replace(/[Ğğ]/g, 'g')
    .replace(/[Üü]/g, 'u')
    .replace(/[Öö]/g, 'o')
    .replace(/[Çç]/g, 'c')
    .normalize('NFKD')
    .replace(/\p{Mark}/gu, '')
    .toLowerCase();
}

function encodeBase64Utf8(data) {
  const json = JSON.stringify(data);
  if (typeof TextEncoder !== 'undefined' && typeof btoa === 'function') {
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(json, 'utf8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
  }
  return '';
}

function decodeBase64Utf8(encoded) {
  if (!encoded || typeof encoded !== 'string') return null;
  try {
    let b64 = encoded.trim().replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    let json = '';
    if (typeof atob === 'function' && typeof TextDecoder !== 'undefined') {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      json = new TextDecoder().decode(bytes);
    } else if (typeof Buffer !== 'undefined') {
      json = Buffer.from(b64, 'base64').toString('utf8');
    } else {
      return null;
    }
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function ensureStyles() {
  if (typeof document === 'undefined' || !document.head) return;
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    /* ===== TF-7 Event Snap Floating Badge (#3) ===== */
    .tf7-snap-badge {
      position: fixed;
      top: calc(var(--live-header-height, var(--topbar-h, 52px)) + 10px);
      right: calc(var(--inspector-w, 340px) + 14px);
      z-index: 29;
      display: none;
      align-items: center;
      gap: 7px;
      padding: 5px 10px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      border-left: 3px solid var(--tf7-orange, #0F6B63);
      color: var(--tf7-ink, #15171A);
      font-family: var(--tf7-mono, 'Space Mono', ui-monospace, Menlo, monospace);
      font-size: 11px;
      line-height: 1.25;
      letter-spacing: 0.02em;
      box-shadow: var(--tf7-elev, 0 2px 10px rgba(21, 23, 26, 0.08));
      cursor: pointer;
      user-select: none;
      transition: background 160ms ease, border-color 160ms ease, box-shadow 180ms ease, transform 160ms ease;
    }
    body.inspector-closed #tf7EventSnapBadge {
      right: 14px;
    }
    @media (max-width: 900px) {
      #tf7EventSnapBadge {
        right: 14px;
      }
    }
    body.home-open #tf7EventSnapBadge {
      display: none !important;
    }
    .tf7-snap-badge.is-visible {
      display: inline-flex;
    }
    .tf7-snap-badge:hover {
      background: var(--tf7-panel2, #E9E6DD);
      border-color: var(--tf7-orange, #0F6B63);
    }
    .tf7-snap-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--tf7-orange-bg, #0F6B63);
      flex: 0 0 auto;
    }
    .tf7-snap-badge.is-slowmo-active .tf7-snap-dot {
      background: #F59E0B;
      box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.28);
    }
    .tf7-snap-badge.is-triggered {
      background: var(--tf7-orange-bg, #0F6B63);
      border-color: var(--tf7-orange, #0F6B63);
      color: #FFFFFF;
      box-shadow: 0 0 0 3px var(--tf7-accent-ring, rgba(15, 107, 99, 0.26)), var(--tf7-elev-lg, 0 8px 24px rgba(21, 23, 26, 0.14));
      transform: translateY(-1px);
    }
    .tf7-snap-badge.is-triggered .tf7-snap-dot {
      background: var(--tf7-phos, #A7F3D0);
    }
    .tf7-snap-badge-tag {
      font-weight: 700;
      text-transform: uppercase;
    }
    .tf7-snap-badge-msg {
      font-family: var(--tf7-sans, 'Archivo', system-ui, sans-serif);
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0;
    }

    /* ===== TF-7 Stage Pin Notes (#7) ===== */
    .tf7-pins-layer {
      position: absolute;
      inset: 0;
      z-index: 24;
      pointer-events: none;
      overflow: hidden;
    }
    .tf7-pins-layer.is-add-mode {
      pointer-events: auto;
      cursor: crosshair;
      background: rgba(20, 184, 166, 0.05);
      box-shadow: inset 0 0 0 2px rgba(20, 184, 166, 0.45);
    }
    .tf7-pin-note {
      position: absolute;
      transform: translate(-10px, -10px);
      min-width: 158px;
      max-width: 236px;
      pointer-events: auto;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      border-top: 3px solid var(--tf7-orange, #0F6B63);
      box-shadow: var(--tf7-elev-lg, 0 8px 24px rgba(21, 23, 26, 0.14));
      color: var(--tf7-ink, #15171A);
      font-family: var(--tf7-sans, 'Archivo', system-ui, sans-serif);
      z-index: 2;
    }
    .tf7-pin-note.is-dragging {
      z-index: 10;
      box-shadow: 0 10px 28px rgba(15, 107, 99, 0.24);
      border-color: var(--tf7-orange, #0F6B63);
    }
    .tf7-pin-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 4px 6px;
      background: rgba(20, 184, 166, 0.24);
      border-bottom: 1px solid var(--tf7-seam, #CFCAC0);
      cursor: grab;
      user-select: none;
      touch-action: none;
    }
    html[data-theme="midnight"] .tf7-pin-head {
      background: rgba(20, 184, 166, 0.16);
    }
    .tf7-pin-note.is-dragging .tf7-pin-head {
      cursor: grabbing;
    }
    .tf7-pin-title {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-family: var(--tf7-mono, 'Space Mono', ui-monospace, Menlo, monospace);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: var(--tf7-ink, #15171A);
      text-transform: uppercase;
    }
    .tf7-pin-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--tf7-orange-bg, #0F6B63);
      border: 1.5px solid var(--tf7-phos, #A7F3D0);
      flex: 0 0 auto;
    }
    .tf7-pin-del {
      appearance: none;
      border: 1px solid transparent;
      background: transparent;
      color: var(--tf7-mut, #50565E);
      width: 20px;
      height: 20px;
      border-radius: var(--tf7-r, 4px);
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-size: 13px;
      line-height: 1;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0;
    }
    .tf7-pin-del:hover {
      background: var(--tf7-orange-bg, #0F6B63);
      color: #FFFFFF;
    }
    .tf7-pin-body {
      padding: 7px 8px;
      font-size: 12.5px;
      line-height: 1.4;
      color: var(--tf7-ink, #15171A);
      min-height: 28px;
      max-height: 140px;
      overflow-y: auto;
      outline: none;
      white-space: pre-wrap;
      word-break: break-word;
      cursor: text;
    }
    .tf7-pin-body:empty::before {
      content: attr(data-placeholder);
      color: var(--tf7-mut, #50565E);
      opacity: 0.78;
      pointer-events: none;
    }
    .tf7-pin-body:focus {
      background: var(--tf7-panel2, #E9E6DD);
    }
    .tf7-pins-bar {
      position: fixed;
      left: 12px;
      bottom: 96px;
      z-index: 29;
      display: none;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      padding: 5px 7px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      border-left: 3px solid var(--tf7-orange, #0F6B63);
      box-shadow: var(--tf7-elev, 0 2px 10px rgba(21, 23, 26, 0.08));
      font-family: var(--tf7-sans, 'Archivo', system-ui, sans-serif);
      pointer-events: auto;
    }
    body.home-open .tf7-pins-bar {
      display: none !important;
    }
    .tf7-pins-bar.is-visible {
      display: inline-flex;
    }
    .tf7-pins-count {
      font-family: var(--tf7-mono, 'Space Mono', ui-monospace, Menlo, monospace);
      font-size: 10.5px;
      font-weight: 700;
      color: var(--tf7-ink, #15171A);
      padding: 2px 6px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel2, #E9E6DD);
      border: 1px solid var(--tf7-seam, #CFCAC0);
    }
    .tf7-pins-btn {
      appearance: none;
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel2, #E9E6DD);
      color: var(--tf7-ink, #15171A);
      border-radius: var(--tf7-r, 4px);
      padding: 4px 8px;
      font-family: var(--tf7-sans, 'Archivo', system-ui, sans-serif);
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
    }
    .tf7-pins-btn:hover {
      background: var(--tf7-hover, #E0DCD1);
      border-color: var(--tf7-ink, #15171A);
    }
    .tf7-pins-btn.is-active {
      background: var(--tf7-orange-bg, #0F6B63);
      border-color: var(--tf7-orange, #0F6B63);
      color: #FFFFFF;
    }
    .tf7-pins-btn.is-danger:hover {
      background: var(--tf7-orange-bg, #0F6B63);
      border-color: var(--tf7-orange, #0F6B63);
      color: #FFFFFF;
    }

    /* ===== TF-7 Quick Command Palette (#8) ===== */
    #tf7CmdPalette {
      position: fixed;
      inset: 0;
      z-index: 9999;
      display: none;
      align-items: flex-start;
      justify-content: center;
      padding: min(10vh, 84px) 16px 24px;
      background: rgba(15, 18, 22, 0.56);
      backdrop-filter: blur(3px);
      -webkit-backdrop-filter: blur(3px);
      font-family: var(--tf7-sans, 'Archivo', system-ui, sans-serif);
    }
    #tf7CmdPalette.is-open {
      display: flex;
    }
    .tf7-cmd-dialog {
      width: 100%;
      max-width: 640px;
      max-height: min(74vh, 580px);
      display: flex;
      flex-direction: column;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      border-top: 3px solid var(--tf7-orange, #0F6B63);
      box-shadow: var(--tf7-elev-lg, 0 8px 24px rgba(21, 23, 26, 0.28));
      color: var(--tf7-ink, #15171A);
      overflow: hidden;
    }
    .tf7-cmd-input-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 11px 14px;
      background: var(--tf7-panel2, #E9E6DD);
      border-bottom: 1px solid var(--tf7-seam-strong, #A8A295);
    }
    .tf7-cmd-icon {
      flex: 0 0 auto;
      color: var(--tf7-orange, #0F6B63);
      display: inline-flex;
      align-items: center;
    }
    .tf7-cmd-input {
      flex: 1 1 auto;
      min-width: 0;
      border: none;
      background: transparent;
      color: var(--tf7-ink, #15171A);
      font-family: var(--tf7-sans, 'Archivo', system-ui, sans-serif);
      font-size: 14.5px;
      font-weight: 500;
      outline: none;
    }
    .tf7-cmd-input::placeholder {
      color: var(--tf7-mut, #50565E);
    }
    .tf7-cmd-stat {
      flex: 0 0 auto;
      font-family: var(--tf7-mono, 'Space Mono', ui-monospace, Menlo, monospace);
      font-size: 10.5px;
      color: var(--tf7-mut, #50565E);
      padding: 2px 6px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam, #CFCAC0);
    }
    .tf7-cmd-list {
      flex: 1 1 auto;
      overflow-y: auto;
      padding: 6px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .tf7-cmd-group {
      padding: 7px 8px 3px;
      font-family: var(--tf7-mono, 'Space Mono', ui-monospace, Menlo, monospace);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-cmd-item {
      width: 100%;
      appearance: none;
      border: 1px solid transparent;
      background: transparent;
      color: var(--tf7-ink, #15171A);
      border-radius: var(--tf7-r, 4px);
      padding: 8px 10px;
      text-align: left;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      transition: background 100ms ease, border-color 100ms ease;
    }
    .tf7-cmd-item:hover,
    .tf7-cmd-item.is-active {
      background: var(--tf7-panel2, #E9E6DD);
      border-color: var(--tf7-orange, #0F6B63);
    }
    .tf7-cmd-item-main {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
      flex: 1 1 auto;
    }
    .tf7-cmd-badge {
      flex: 0 0 auto;
      font-family: var(--tf7-mono, 'Space Mono', ui-monospace, Menlo, monospace);
      font-size: 10.5px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel2, #E9E6DD);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      color: var(--tf7-ink, #15171A);
    }
    .tf7-cmd-badge.is-action {
      background: var(--tf7-orange-bg, #0F6B63);
      border-color: var(--tf7-orange, #0F6B63);
      color: #FFFFFF;
    }
    .tf7-cmd-item.is-active .tf7-cmd-badge:not(.is-action) {
      border-color: var(--tf7-orange, #0F6B63);
      color: var(--tf7-orange, #0F6B63);
    }
    .tf7-cmd-text {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .tf7-cmd-title {
      font-size: 13px;
      font-weight: 600;
      color: var(--tf7-ink, #15171A);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .tf7-cmd-sub {
      font-size: 11px;
      color: var(--tf7-mut, #50565E);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .tf7-cmd-formula {
      font-family: var(--tf7-mono, 'Space Mono', ui-monospace, Menlo, monospace);
      font-size: 10.5px;
      color: var(--tf7-ink2, #32373D);
    }
    .tf7-cmd-kbd {
      flex: 0 0 auto;
      font-family: var(--tf7-mono, 'Space Mono', ui-monospace, Menlo, monospace);
      font-size: 10px;
      padding: 2px 6px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      color: var(--tf7-mut, #50565E);
    }
    .tf7-cmd-empty {
      padding: 28px 16px;
      text-align: center;
      font-size: 13px;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-cmd-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 7px 12px;
      background: var(--tf7-panel2, #E9E6DD);
      border-top: 1px solid var(--tf7-seam, #CFCAC0);
      font-family: var(--tf7-mono, 'Space Mono', ui-monospace, Menlo, monospace);
      font-size: 10px;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-cmd-hints {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }
  `;
  document.head.appendChild(style);
}

/* ============================================================================
 * 1. OLAY TETİKLEYİCİLİ OTOMATİK DURAKLATMA / AĞIR ÇEKİM (Özellik #3)
 * ============================================================================ */

function readFiniteNumber(obj, keys) {
  if (!obj || typeof obj !== 'object') return null;
  for (const key of keys) {
    const v = obj[key];
    if (typeof v === 'number' && Number.isFinite(v)) return v;
  }
  return null;
}

function isThermalSim(sim) {
  if (!sim) return true; // allow generic T in standalone/test calls
  const hay = normalizeTR(`${sim.theme || ''} ${sim.title || ''} ${sim.unit || ''}`);
  return (
    hay.includes('isi') ||
    hay.includes('sicaklik') ||
    hay.includes('hal degisim') ||
    hay.includes('erime') ||
    hay.includes('kaynama') ||
    hay.includes('termo')
  );
}

function extractTemperature(sim, state, measured) {
  const direct = readFiniteNumber(state, ['tempC', 'temperature', 'temp', 'tWater', 'celsius']);
  if (direct !== null) return direct;

  if (isThermalSim(sim)) {
    const tState = readFiniteNumber(state, ['T']);
    if (tState !== null) return tState;
  }

  if (measured && typeof measured === 'object') {
    const directMeasured = readFiniteNumber(measured, ['tempC', 'temperature', 'temp']);
    if (directMeasured !== null) return directMeasured;
    if (isThermalSim(sim)) {
      const tMeasured = readFiniteNumber(measured, ['T']);
      if (tMeasured !== null) return tMeasured;
    }
    const entries = measured?.metrics || measured?.cards;
    if (Array.isArray(entries)) {
      for (const card of entries) {
        if (!card) continue;
        const unit = String(card.unit || '');
        const label = normalizeTR(card.label || '');
        if (unit.includes('°C') || (unit.includes('C') && label.includes('sicaklik'))) {
          const parsed = Number(String(card.value ?? '').replace(',', '.').replace(/[^\d.+-]/g, ''));
          if (Number.isFinite(parsed)) return parsed;
        }
      }
    }
  }
  return null;
}

function hasCompletionFlagTransition(state, prevState) {
  const boolFlags = [
    'finished',
    'collided',
    'collision',
    'stopped',
    'landed',
    'impacted',
    'hit',
    'done',
    'reachedGround'
  ];
  for (const flag of boolFlags) {
    if (Boolean(state[flag]) && !Boolean(prevState[flag])) {
      return true;
    }
  }
  const countKeys = ['collisionCount', 'collisions', 'bounceCount', 'bounces'];
  for (const key of countKeys) {
    if (
      typeof state[key] === 'number' &&
      typeof prevState[key] === 'number' &&
      state[key] > prevState[key]
    ) {
      return true;
    }
  }
  return false;
}

function crossedZero(prevVal, currVal, eps = 0.015) {
  if (prevVal === null || currVal === null) return false;
  if (Math.abs(prevVal) <= eps) return false;
  return (prevVal > eps && currVal <= 0) || (prevVal < -eps && currVal >= 0);
}

export function createEventSnapController({ onPause, onSetSlowMo, onAnnounce, stageRoot } = {}) {
  const COOLDOWN_MS = 1500;
  const SLOWMO_FACTOR = 0.15;
  const SLOWMO_DURATION_MS = 2500;

  let mode = 'off';
  let slowMoTimer = null;
  let slowMoActive = false;
  let flashTimer = null;
  let lastTriggerMsg = '';
  let lastMeasuredTemp = null;
  let activePlateauTarget = null;
  let badgeEl = null;

  const cooldownByEvent = new Map();

  function ensureBadge() {
    if (typeof document === 'undefined') return null;
    if (badgeEl && badgeEl.isConnected) return badgeEl;
    ensureStyles();

    const host = document.body || stageRoot || document.getElementById('stageRoot');
    if (!host) return null;

    badgeEl = document.createElement('button');
    badgeEl.type = 'button';
    badgeEl.id = 'tf7EventSnapBadge';
    badgeEl.className = 'tf7-snap-badge';
    badgeEl.title = 'Olay yakalama modunu değiştir';
    badgeEl.setAttribute('aria-live', 'polite');
    badgeEl.addEventListener('click', () => {
      cycleMode();
    });
    host.appendChild(badgeEl);
    renderBadge();
    return badgeEl;
  }

  function renderBadge() {
    if (typeof document === 'undefined') return;
    if (!badgeEl && mode === 'off') return;
    const el = ensureBadge();
    if (!el) return;

    const meta = SNAP_MODE_META[mode] || SNAP_MODE_META.off;
    el.classList.toggle('is-visible', mode !== 'off');
    el.classList.toggle('is-slowmo-active', slowMoActive);

    const statusText = lastTriggerMsg || meta.label;
    el.innerHTML = `
      <span class="tf7-snap-dot" aria-hidden="true"></span>
      <span class="tf7-snap-badge-tag">${formatMathHTML(meta.badge)}</span>
      <span class="tf7-snap-badge-msg">${formatMathHTML(statusText)}</span>
    `;
  }

  function flashBadge(message) {
    lastTriggerMsg = message;
    const el = ensureBadge();
    renderBadge();
    if (!el) return;

    el.classList.add('is-triggered');
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(() => {
      flashTimer = null;
      lastTriggerMsg = '';
      if (badgeEl) {
        badgeEl.classList.remove('is-triggered');
        renderBadge();
      }
    }, 1800);
  }

  function clearSlowMoTimer(restoreNormal = false) {
    if (slowMoTimer) {
      clearTimeout(slowMoTimer);
      slowMoTimer = null;
    }
    if (slowMoActive) {
      slowMoActive = false;
      if (restoreNormal) {
        onSetSlowMo?.(1.0);
      }
      renderBadge();
    }
  }

  function canTrigger(eventKey, now) {
    const prevTs = cooldownByEvent.get(eventKey) ?? -Infinity;
    return now - prevTs >= COOLDOWN_MS;
  }

  function detectEvent(sim, state, prevState, measured) {
    // Skip if simulation time just reset backwards
    if (
      (typeof state.t === 'number' && typeof prevState.t === 'number' && state.t < prevState.t) ||
      (typeof state.simT === 'number' && typeof prevState.simT === 'number' && state.simT < prevState.simT)
    ) {
      lastMeasuredTemp = null;
      activePlateauTarget = null;
      return null;
    }

    // 1. Completion / collision / stop flag transition (false -> true)
    if (hasCompletionFlagTransition(state, prevState)) {
      return { key: 'completed', label: 'Olay Tamamlandı!' };
    }

    // 2. Vertical velocity zero-crossing (apex / peak point)
    const prevVy = readFiniteNumber(prevState, ['vy', 'v_y', 'velY', 'yVel', 'ballVy']);
    const currVy = readFiniteNumber(state, ['vy', 'v_y', 'velY', 'yVel', 'ballVy']);
    if (crossedZero(prevVy, currVy)) {
      return { key: 'apex_vy', label: 'Tepe Noktası Yakalandı!' };
    }

    // 3. Horizontal or 1D velocity zero-crossing (turning / stopping point)
    const prevVx = readFiniteNumber(prevState, ['vx', 'v_x', 'velX', 'xVel', 'v', 'vel', 'velocity']);
    const currVx = readFiniteNumber(state, ['vx', 'v_x', 'velX', 'xVel', 'v', 'vel', 'velocity']);
    if (crossedZero(prevVx, currVx)) {
      return { key: 'turning_v', label: 'Dönüm / Durma Noktası!' };
    }

    // 4. Phase-change plateau at 0 °C or 100 °C
    const currT = extractTemperature(sim, state, measured);
    const prevTFromState = extractTemperature(sim, prevState, null);
    const prevT = prevTFromState !== null ? prevTFromState : lastMeasuredTemp;
    if (currT !== null) {
      lastMeasuredTemp = currT;
    }

    if (currT !== null && prevT !== null) {
      const targets = [0, 100];
      let matchedTarget = null;
      for (const target of targets) {
        const nearNow = Math.abs(currT - target) <= 0.6;
        const wasOutside = Math.abs(prevT - target) > 0.6;
        const crossedTarget =
          (prevT < target - 0.1 && currT >= target - 0.5) ||
          (prevT > target + 0.1 && currT <= target + 0.5);
        const flatAtTarget = nearNow && Math.abs(currT - prevT) <= 0.08;

        if ((nearNow && (wasOutside || crossedTarget)) || (flatAtTarget && activePlateauTarget !== target)) {
          matchedTarget = target;
          break;
        }
      }

      if (matchedTarget !== null) {
        activePlateauTarget = matchedTarget;
        return {
          key: `phase_plateau_${matchedTarget}`,
          label: 'Hâl Değişimi Platosu!'
        };
      }

      if (
        activePlateauTarget !== null &&
        Math.abs(currT - activePlateauTarget) > 1.2
      ) {
        activePlateauTarget = null;
      }
    }

    return null;
  }

  function triggerEvent(event, now) {
    cooldownByEvent.set(event.key, now);

    if (mode === 'pause_critical') {
      onPause?.(event);
    } else if (mode === 'slowmo_critical') {
      if (slowMoTimer) clearTimeout(slowMoTimer);
      slowMoActive = true;
      onSetSlowMo?.(SLOWMO_FACTOR, event);
      slowMoTimer = setTimeout(() => {
        slowMoTimer = null;
        slowMoActive = false;
        onSetSlowMo?.(1.0);
        renderBadge();
      }, SLOWMO_DURATION_MS);
    }

    flashBadge(event.label);
    onAnnounce?.(event.label);
    return { ...event, mode, timestamp: now };
  }

  function checkStep(sim, state, prevState, measured) {
    if (mode === 'off' || !state || !prevState) return null;
    const event = detectEvent(sim, state, prevState, measured);
    if (!event) return null;

    const now = nowMs();
    if (!canTrigger(event.key, now)) return null;

    return triggerEvent(event, now);
  }

  function setMode(nextMode) {
    if (!SNAP_MODES.includes(nextMode)) return mode;
    if (mode !== nextMode) {
      clearSlowMoTimer(true);
      mode = nextMode;
      lastTriggerMsg = '';
      renderBadge();
      onAnnounce?.(`Olay yakalama: ${SNAP_MODE_META[mode].label}`);
    }
    return mode;
  }

  function cycleMode() {
    const idx = SNAP_MODES.indexOf(mode);
    const next = SNAP_MODES[(idx + 1) % SNAP_MODES.length];
    return setMode(next);
  }

  function getMode() {
    return mode;
  }

  function reset() {
    cooldownByEvent.clear();
    lastMeasuredTemp = null;
    activePlateauTarget = null;
    lastTriggerMsg = '';
    if (flashTimer) {
      clearTimeout(flashTimer);
      flashTimer = null;
    }
    clearSlowMoTimer(true);
    if (badgeEl) {
      badgeEl.classList.remove('is-triggered');
      renderBadge();
    }
  }

  return {
    cycleMode,
    setMode,
    getMode,
    reset,
    checkStep
  };
}

/* ============================================================================
 * 2. SAHNEYE SABİTLENEBİLİR ÖĞRETMEN NOTLARI (Özellik #7)
 * ============================================================================ */

const FORBIDDEN_PIN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_URL_PINS_LEN = 16384;
const MAX_PINS_PER_SIM = 20;
const MAX_PIN_TEXT_LEN = 600;

function canonicalizeSimCode(rawCode) {
  const trimmed = String(rawCode ?? '').trim();
  if (!trimmed || trimmed.length > 64) return '';
  if (FORBIDDEN_PIN_KEYS.has(trimmed)) return '';
  if (/^\d+(?:\.\d+)+(?:-[A-Za-z0-9çğıöşüÇĞİÖŞÜ_-]+)?$/.test(trimmed)) {
    return `FİZ.${trimmed}`;
  }
  if (/^f[iİIı]z\./i.test(trimmed)) {
    return `FİZ.${trimmed.slice(4)}`;
  }
  return trimmed;
}

function sanitizePinNote(raw, fallbackIdx = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const xPct = clamp(Number(raw.xPct), 3, 97);
  const yPct = clamp(Number(raw.yPct), 5, 95);
  if (!Number.isFinite(xPct) || !Number.isFinite(yPct)) return null;
  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim().slice(0, 64)
      : `pin_${Date.now().toString(36)}_${fallbackIdx}_${Math.random().toString(36).slice(2, 6)}`;
  const text = typeof raw.text === 'string' ? raw.text.slice(0, MAX_PIN_TEXT_LEN) : '';
  return { id, xPct, yPct, text };
}

function readPinStore() {
  const empty = Object.create(null);
  if (typeof localStorage === 'undefined') return empty;
  try {
    const raw = localStorage.getItem(PIN_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return empty;
    const out = Object.create(null);
    for (const [rawCode, list] of Object.entries(parsed)) {
      if (FORBIDDEN_PIN_KEYS.has(rawCode) || !Array.isArray(list)) continue;
      const code = canonicalizeSimCode(rawCode);
      if (!code || FORBIDDEN_PIN_KEYS.has(code)) continue;
      const clean = list
        .slice(0, MAX_PINS_PER_SIM)
        .map((item, idx) => sanitizePinNote(item, idx))
        .filter(Boolean);
      if (clean.length) out[code] = clean;
    }
    return out;
  } catch {
    return empty;
  }
}

function writePinStore(store) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(PIN_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function createPinNotesController({ stageRoot, getActiveCode, onAnnounce } = {}) {
  let store = readPinStore();
  let activeCode = canonicalizeSimCode(getActiveCode?.() || '');
  let addMode = false;
  let layerEl = null;
  let barEl = null;
  let dragState = null;

  function mergeNotesIntoStore(rawCode, incomingList) {
    if (FORBIDDEN_PIN_KEYS.has(String(rawCode ?? '').trim())) return 0;
    const code = canonicalizeSimCode(rawCode);
    if (!code || FORBIDDEN_PIN_KEYS.has(code)) return 0;
    const cleanIncoming = incomingList
      .slice(0, MAX_PINS_PER_SIM)
      .map((n, i) => sanitizePinNote(n, i))
      .filter(Boolean);
    if (!cleanIncoming.length) return 0;

    const existing = Array.isArray(store[code]) ? store[code] : [];
    const merged = existing.slice(0, MAX_PINS_PER_SIM);
    const seenIds = new Set(merged.map((n) => n.id));
    let added = 0;
    for (const note of cleanIncoming) {
      if (merged.length >= MAX_PINS_PER_SIM) break;
      if (seenIds.has(note.id)) continue;
      seenIds.add(note.id);
      merged.push(note);
      added += 1;
    }
    if (merged.length) {
      store[code] = merged;
    }
    return added;
  }

  function loadFromUrlPins() {
    if (typeof window === 'undefined' || !window.location) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const rawPins = params.get('pins');
      if (!rawPins || rawPins.length > MAX_URL_PINS_LEN) return;
      const decoded = decodeBase64Utf8(rawPins);
      if (!decoded) return;

      const simParam = canonicalizeSimCode(params.get('sim') || activeCode || getActiveCode?.() || '');
      let loadedCount = 0;

      if (Array.isArray(decoded)) {
        if (simParam) {
          loadedCount += mergeNotesIntoStore(simParam, decoded);
        }
      } else if (decoded && typeof decoded === 'object') {
        if (Array.isArray(decoded.notes)) {
          const targetCode = canonicalizeSimCode(decoded.code || simParam || '');
          if (targetCode) {
            loadedCount += mergeNotesIntoStore(targetCode, decoded.notes);
          }
        } else {
          for (const [rawCode, list] of Object.entries(decoded)) {
            if (FORBIDDEN_PIN_KEYS.has(rawCode) || !Array.isArray(list)) continue;
            loadedCount += mergeNotesIntoStore(rawCode, list);
          }
        }
      }

      if (loadedCount > 0) {
        writePinStore(store);
        onAnnounce?.(`Paylaşılan bağlantıdan ${loadedCount} sabit öğretmen notu yüklendi.`);
      }
    } catch {
      // Ignore malformed URL parameter
    }
  }

  function resolveStage() {
    if (stageRoot) return stageRoot;
    if (typeof document !== 'undefined') return document.getElementById('stageRoot');
    return null;
  }

  function getCurrentCode() {
    if (activeCode) return activeCode;
    const fromGetter = canonicalizeSimCode(getActiveCode?.() || '');
    if (fromGetter) activeCode = fromGetter;
    return activeCode;
  }

  function getNotesForCurrent() {
    const code = getCurrentCode();
    if (!code || FORBIDDEN_PIN_KEYS.has(code)) return [];
    return store[code] || [];
  }

  function setNotesForCurrent(nextList) {
    const code = getCurrentCode();
    if (!code || FORBIDDEN_PIN_KEYS.has(code)) return;
    if (nextList.length) {
      store[code] = nextList.slice(0, MAX_PINS_PER_SIM);
    } else {
      delete store[code];
    }
    writePinStore(store);
  }

  function ensureElements() {
    const host = resolveStage();
    if (!host || typeof document === 'undefined') return false;
    ensureStyles();

    if (!layerEl || !layerEl.isConnected) {
      layerEl = document.createElement('div');
      layerEl.id = 'tf7PinNotesLayer';
      layerEl.className = 'tf7-pins-layer';
      layerEl.addEventListener('click', handleLayerClick);
      host.appendChild(layerEl);
    }

    if (!barEl || !barEl.isConnected) {
      barEl = document.createElement('div');
      barEl.id = 'tf7PinNotesBar';
      barEl.className = 'tf7-pins-bar';
      (document.body || host).appendChild(barEl);
    }

    return true;
  }

  function handleLayerClick(e) {
    if (!addMode) return;
    if (e.target !== layerEl) return;
    const host = resolveStage();
    if (!host) return;
    const code = getCurrentCode();
    if (!code) return;

    const rect = host.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const xPct = Number(clamp(((e.clientX - rect.left) / rect.width) * 100, 4, 96).toFixed(2));
    const yPct = Number(clamp(((e.clientY - rect.top) / rect.height) * 100, 6, 94).toFixed(2));

    const newNote = sanitizePinNote({ xPct, yPct, text: '' });
    if (!newNote) return;

    const list = [...getNotesForCurrent(), newNote];
    setNotesForCurrent(list);
    render(newNote.id);
    onAnnounce?.('Sahneye yeni öğretmen notu sabitlendi.');
  }

  function startDrag(e, note, pinEl) {
    const host = resolveStage();
    if (!host) return;
    e.preventDefault();
    e.stopPropagation();

    const rect = host.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const initXPct = note.xPct;
    const initYPct = note.yPct;

    dragState = { note, pinEl };
    pinEl.classList.add('is-dragging');

    const handleEl = e.currentTarget;
    if (handleEl && typeof handleEl.setPointerCapture === 'function') {
      try {
        handleEl.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors
      }
    }

    function onMove(ev) {
      if (!rect.width || !rect.height) return;
      const dxPct = ((ev.clientX - startX) / rect.width) * 100;
      const dyPct = ((ev.clientY - startY) / rect.height) * 100;
      note.xPct = Number(clamp(initXPct + dxPct, 3, 97).toFixed(2));
      note.yPct = Number(clamp(initYPct + dyPct, 5, 95).toFixed(2));
      pinEl.style.left = `${note.xPct}%`;
      pinEl.style.top = `${note.yPct}%`;
    }

    function onUp() {
      pinEl.classList.remove('is-dragging');
      dragState = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      writePinStore(store);
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  function renderBar(notes) {
    if (!barEl) return;
    const showBar = addMode || notes.length > 0;
    barEl.classList.toggle('is-visible', showBar);
    if (!showBar) {
      barEl.innerHTML = '';
      return;
    }

    barEl.innerHTML = `
      <span class="tf7-pins-count">${notes.length} NOT</span>
      <button type="button" class="tf7-pins-btn${addMode ? ' is-active' : ''}" data-pin-toggle>
        Not Ekle: ${addMode ? 'Açık' : 'Kapalı'}
      </button>
      <button type="button" class="tf7-pins-btn" data-pin-share>Notlu Linki Kopyala</button>
      <button type="button" class="tf7-pins-btn is-danger" data-pin-clear>Temizle</button>
    `;

    barEl.querySelector('[data-pin-toggle]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleAddMode();
    });
    barEl.querySelector('[data-pin-share]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      copyShareLink();
    });
    barEl.querySelector('[data-pin-clear]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      clearForCurrent();
    });
  }

  function render(focusNoteId = null) {
    if (!ensureElements()) return;
    const notes = getNotesForCurrent();

    layerEl.classList.toggle('is-add-mode', addMode);
    layerEl.innerHTML = '';

    notes.forEach((note, idx) => {
      const pinEl = document.createElement('div');
      pinEl.className = 'tf7-pin-note';
      pinEl.dataset.pinId = note.id;
      pinEl.style.left = `${note.xPct}%`;
      pinEl.style.top = `${note.yPct}%`;

      const headEl = document.createElement('div');
      headEl.className = 'tf7-pin-head';
      headEl.title = 'Sürükleyerek taşı';

      const titleEl = document.createElement('span');
      titleEl.className = 'tf7-pin-title';
      titleEl.innerHTML = `<span class="tf7-pin-dot" aria-hidden="true"></span><span>NOT #${idx + 1}</span>`;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'tf7-pin-del';
      delBtn.title = 'Notu sil';
      delBtn.setAttribute('aria-label', 'Notu sil');
      delBtn.textContent = '×';
      delBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const remaining = getNotesForCurrent().filter((item) => item.id !== note.id);
        setNotesForCurrent(remaining);
        render();
        onAnnounce?.('Sabit not silindi.');
      });

      headEl.appendChild(titleEl);
      headEl.appendChild(delBtn);
      headEl.addEventListener('pointerdown', (e) => startDrag(e, note, pinEl));

      const bodyEl = document.createElement('div');
      bodyEl.className = 'tf7-pin-body';
      bodyEl.contentEditable = 'true';
      bodyEl.spellcheck = false;
      bodyEl.setAttribute('role', 'textbox');
      bodyEl.setAttribute('aria-label', `Öğretmen notu ${idx + 1}`);
      bodyEl.setAttribute('data-placeholder', 'Öğretmen notu yaz...');
      bodyEl.textContent = note.text;

      bodyEl.addEventListener('click', (e) => e.stopPropagation());
      bodyEl.addEventListener('pointerdown', (e) => e.stopPropagation());
      bodyEl.addEventListener('keydown', (e) => {
        const isCmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
        if (isCmdK) return;
        e.stopPropagation();
        if (e.key === 'Escape') {
          bodyEl.blur();
        }
      });
      bodyEl.addEventListener('input', () => {
        note.text = (bodyEl.textContent || '').slice(0, MAX_PIN_TEXT_LEN);
        writePinStore(store);
      });
      bodyEl.addEventListener('blur', () => {
        note.text = (bodyEl.textContent || '').trim().slice(0, MAX_PIN_TEXT_LEN);
        writePinStore(store);
      });

      pinEl.appendChild(headEl);
      pinEl.appendChild(bodyEl);
      layerEl.appendChild(pinEl);

      if (focusNoteId && note.id === focusNoteId) {
        requestAnimationFrame(() => bodyEl.focus());
      }
    });

    renderBar(notes);
  }

  function toggleAddMode(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !addMode;
    addMode = next;
    render();
    onAnnounce?.(
      addMode
        ? 'Sabit not ekleme açık: Sahneye tıklayarak öğretmen notu bırakın.'
        : 'Sabit not ekleme kapatıldı.'
    );
    return addMode;
  }

  function isAddMode() {
    return addMode;
  }

  function setSimCode(code) {
    activeCode = canonicalizeSimCode(code || getActiveCode?.() || '');
    render();
  }

  async function copyShareLink() {
    const code = getCurrentCode();
    const notes = getNotesForCurrent();
    if (!notes.length) {
      onAnnounce?.('Paylaşmak için önce sahneye en az bir not ekleyin.');
      return '';
    }
    if (typeof window === 'undefined' || !window.location) return '';

    const url = new URL(window.location.href);
    if (code) url.searchParams.set('sim', code);
    const payload = { code, notes };
    url.searchParams.set('pins', encodeBase64Utf8(payload));
    const shareUrl = url.toString();

    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied && typeof document !== 'undefined') {
      try {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }

    onAnnounce?.(
      copied
        ? `Notlu bağlantı panoya kopyalandı (${notes.length} not).`
        : 'Notlu bağlantı hazırlandı.'
    );
    return shareUrl;
  }

  function clearForCurrent() {
    const code = getCurrentCode();
    if (!code) return;
    delete store[code];
    writePinStore(store);
    render();
    onAnnounce?.('Bu deneydeki sabit notlar temizlendi.');
  }

  // Hydrate shared URL pins on boot and render initial pins if stage exists
  loadFromUrlPins();
  if (typeof document !== 'undefined' && resolveStage()) {
    render();
  }

  return {
    toggleAddMode,
    isAddMode,
    setSimCode,
    copyShareLink,
    clearForCurrent
  };
}

/* ============================================================================
 * 3. CMD+K / CTRL+K HIZLI KOMUT PALETİ (Özellik #8)
 * ============================================================================ */

function extractFormulaText(sim) {
  if (!sim || typeof sim !== 'object') return '';
  if (typeof sim.formula === 'string') return sim.formula;
  if (Array.isArray(sim.formulas)) return sim.formulas.join(' · ');
  if (typeof sim.formulas === 'string') return sim.formulas;
  return '';
}

function getActionLabel(act) {
  return String(act?.label || act?.title || act?.name || 'Araç');
}

function runActionCallback(act) {
  if (!act) return;
  if (typeof act.run === 'function') return act.run();
  if (typeof act.onSelect === 'function') return act.onSelect();
  if (typeof act.action === 'function') return act.action();
  if (typeof act.handler === 'function') return act.handler();
}

export function createCommandPalette({ sims = [], actions = [], onSelectSim } = {}) {
  let backdropEl = null;
  let inputEl = null;
  let listEl = null;
  let statEl = null;

  let isOpen = false;
  let activeIndex = 0;
  let visibleItems = [];
  let lastFocusedEl = null;

  const simIndexCache = new WeakMap();

  function resolveSims() {
    const list = typeof sims === 'function' ? sims() : sims;
    return Array.isArray(list) ? list : [];
  }

  function resolveActions() {
    const list = typeof actions === 'function' ? actions() : actions;
    return Array.isArray(list) ? list : [];
  }

  function getSimSearchEntry(sim) {
    if (simIndexCache.has(sim)) return simIndexCache.get(sim);
    const formula = extractFormulaText(sim);
    const gradeStr = sim.grade !== undefined && sim.grade !== null ? `${sim.grade} ${sim.grade}. sinif` : '';
    const codeNorm = normalizeTR(sim.code || '');
    const titleNorm = normalizeTR(sim.title || '');
    const themeNorm = normalizeTR(sim.theme || '');
    const formulaNorm = normalizeTR(formula);
    const extraNorm = normalizeTR(`${sim.outcome || ''} ${sim.skill || ''} ${sim.unit || ''}`);
    const full = `${codeNorm} ${titleNorm} ${gradeStr} ${themeNorm} ${formulaNorm} ${extraNorm}`.trim();
    const entry = { codeNorm, titleNorm, themeNorm, formulaNorm, full, formula };
    simIndexCache.set(sim, entry);
    return entry;
  }

  function scoreItem(item, words, queryNorm) {
    if (!words.length) return 0;
    if (item.kind === 'action') {
      const labelNorm = item.labelNorm;
      if (labelNorm === queryNorm) return 1000;
      if (labelNorm.startsWith(queryNorm)) return 750;
      if (words.every((w) => labelNorm.includes(w))) return 620;
      return 480;
    }

    const e = item.entry;
    if (e.codeNorm === queryNorm) return 1100;
    if (e.codeNorm.startsWith(queryNorm)) return 850;
    if (e.titleNorm.startsWith(queryNorm)) return 700;
    if (words.every((w) => e.titleNorm.includes(w))) return 560;
    if (words.every((w) => e.themeNorm.includes(w))) return 420;
    if (e.formulaNorm && words.every((w) => e.formulaNorm.includes(w))) return 380;
    return 250;
  }

  function queryItems(rawQuery) {
    const queryNorm = normalizeTR(rawQuery).trim();
    const words = queryNorm ? queryNorm.split(/\s+/).filter(Boolean) : [];
    const allActions = resolveActions();
    const allSims = resolveSims();

    const matchedActions = [];
    for (const act of allActions) {
      if (!act) continue;
      const label = getActionLabel(act);
      const sub = String(act.description || act.subtitle || act.category || '');
      const kw = Array.isArray(act.keywords)
        ? act.keywords.join(' ')
        : String(act.keywords || act.tags || '');
      const labelNorm = normalizeTR(label);
      const full = `${labelNorm} ${normalizeTR(sub)} ${normalizeTR(kw)} ${normalizeTR(act.shortcut || act.kbd || '')}`;
      if (!words.length || words.every((w) => full.includes(w))) {
        const item = {
          kind: 'action',
          action: act,
          label,
          sub,
          shortcut: String(act.shortcut || act.kbd || ''),
          labelNorm
        };
        item.score = scoreItem(item, words, queryNorm);
        matchedActions.push(item);
      }
    }

    const matchedSims = [];
    for (const sim of allSims) {
      if (!sim) continue;
      const entry = getSimSearchEntry(sim);
      if (!words.length || words.every((w) => entry.full.includes(w))) {
        const item = {
          kind: 'sim',
          sim,
          entry
        };
        item.score = scoreItem(item, words, queryNorm);
        matchedSims.push(item);
      }
    }

    if (words.length) {
      matchedActions.sort((a, b) => b.score - a.score);
      matchedSims.sort((a, b) => b.score - a.score);
    }

    const simLimit = words.length ? 60 : 28;
    const totalMatches = matchedActions.length + matchedSims.length;

    return {
      actions: matchedActions,
      sims: matchedSims.slice(0, simLimit),
      totalSims: allSims.length,
      totalActions: allActions.length,
      matchedSimsCount: matchedSims.length,
      totalMatches,
      hasQuery: words.length > 0
    };
  }

  function ensureModal() {
    if (typeof document === 'undefined') return null;
    if (backdropEl && backdropEl.isConnected) return backdropEl;
    ensureStyles();

    backdropEl = document.createElement('div');
    backdropEl.id = 'tf7CmdPalette';
    backdropEl.setAttribute('role', 'dialog');
    backdropEl.setAttribute('aria-modal', 'true');
    backdropEl.setAttribute('aria-label', 'Hızlı Komut Paleti');

    backdropEl.innerHTML = `
      <div class="tf7-cmd-dialog">
        <div class="tf7-cmd-input-wrap">
          <span class="tf7-cmd-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="7"></circle>
              <line x1="20" y1="20" x2="16.2" y2="16.2"></line>
            </svg>
          </span>
          <input
            type="text"
            class="tf7-cmd-input"
            placeholder="Deney kodu (FİZ.11.3.4), konu, formül veya deney aracı ara..."
            autocomplete="off"
            spellcheck="false"
            aria-label="Deney veya deney aracı ara"
          />
          <span class="tf7-cmd-stat"></span>
        </div>
        <div class="tf7-cmd-list" role="listbox" aria-label="Arama sonuçları"></div>
        <div class="tf7-cmd-footer">
          <div class="tf7-cmd-hints">
            <span>↑↓ Gezin</span>
            <span>↵ Çalıştır</span>
            <span>ESC Kapat</span>
          </div>
          <span>⌘K / CTRL+K</span>
        </div>
      </div>
    `;

    inputEl = backdropEl.querySelector('.tf7-cmd-input');
    listEl = backdropEl.querySelector('.tf7-cmd-list');
    statEl = backdropEl.querySelector('.tf7-cmd-stat');

    backdropEl.addEventListener('mousedown', (e) => {
      if (e.target === backdropEl) close();
    });

    inputEl.addEventListener('input', () => {
      activeIndex = 0;
      renderResults(inputEl.value);
    });

    inputEl.addEventListener('keydown', handlePaletteKeyDown);

    document.body.appendChild(backdropEl);
    return backdropEl;
  }

  function updateActiveHighlight(scrollIntoView = true) {
    if (!listEl) return;
    const rows = listEl.querySelectorAll('.tf7-cmd-item');
    rows.forEach((row, idx) => {
      const selected = idx === activeIndex;
      row.classList.toggle('is-active', selected);
      row.setAttribute('aria-selected', selected ? 'true' : 'false');
      if (selected && scrollIntoView) {
        row.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function executeItem(item) {
    if (!item) return;
    close();
    if (item.kind === 'sim') {
      onSelectSim?.(item.sim.code, item.sim);
    } else if (item.kind === 'action') {
      runActionCallback(item.action);
    }
  }

  function renderResults(queryText) {
    if (!listEl || !statEl) return;
    const res = queryItems(queryText);

    visibleItems = [];
    const fragments = [];

    if (res.actions.length) {
      fragments.push(`<div class="tf7-cmd-group">Deney Araçları (${res.actions.length})</div>`);
      for (const item of res.actions) {
        const idx = visibleItems.length;
        visibleItems.push(item);
        const kbdHtml = item.shortcut
          ? `<span class="tf7-cmd-kbd">${escapeHTML(item.shortcut)}</span>`
          : '';
        const subHtml = item.sub
          ? `<span class="tf7-cmd-sub">${formatMathHTML(item.sub)}</span>`
          : '';
        fragments.push(`
          <button type="button" class="tf7-cmd-item" role="option" data-cmd-idx="${idx}">
            <span class="tf7-cmd-item-main">
              <span class="tf7-cmd-badge is-action">ARAÇ</span>
              <span class="tf7-cmd-text">
                <span class="tf7-cmd-title">${formatMathHTML(item.label)}</span>
                ${subHtml}
              </span>
            </span>
            ${kbdHtml}
          </button>
        `);
      }
    }

    if (res.sims.length) {
      const simHeader = res.hasQuery
        ? `TYMM Simülasyonları (${res.matchedSimsCount})`
        : `TYMM Simülasyonları (${res.totalSims} deneyden ilk ${res.sims.length})`;
      fragments.push(`<div class="tf7-cmd-group">${simHeader}</div>`);
      for (const item of res.sims) {
        const idx = visibleItems.length;
        visibleItems.push(item);
        const s = item.sim;
        const metaParts = [];
        if (s.grade !== undefined && s.grade !== null) metaParts.push(`${s.grade}. Sınıf`);
        if (s.theme) metaParts.push(s.theme);
        const rawFormula = item.entry.formula
          ? item.entry.formula.slice(0, 64).replace(/[_^]\{[^}]*$/, '')
          : '';
        const formulaSnippet = rawFormula
          ? ` · <span class="tf7-cmd-formula">${formatMathHTML(rawFormula)}</span>`
          : '';
        fragments.push(`
          <button type="button" class="tf7-cmd-item" role="option" data-cmd-idx="${idx}">
            <span class="tf7-cmd-item-main">
              <span class="tf7-cmd-badge">${escapeHTML(s.code || 'SİM')}</span>
              <span class="tf7-cmd-text">
                <span class="tf7-cmd-title">${formatMathHTML(s.title || s.code || 'Deney')}</span>
                <span class="tf7-cmd-sub">${formatMathHTML(metaParts.join(' · '))}${formulaSnippet}</span>
              </span>
            </span>
            <span class="tf7-cmd-kbd">AÇ</span>
          </button>
        `);
      }
    }

    if (!visibleItems.length) {
      listEl.innerHTML = `<div class="tf7-cmd-empty">"${escapeHTML(queryText)}" için eşleşen deney veya deney aracı bulunamadı.</div>`;
    } else {
      listEl.innerHTML = fragments.join('');
    }

    statEl.textContent = res.hasQuery
      ? `${res.totalMatches} eşleşme`
      : `${res.totalSims} deney · ${res.totalActions} araç`;

    if (activeIndex >= visibleItems.length) {
      activeIndex = Math.max(0, visibleItems.length - 1);
    }

    listEl.querySelectorAll('.tf7-cmd-item').forEach((row) => {
      const idx = Number(row.getAttribute('data-cmd-idx'));
      row.addEventListener('mouseenter', () => {
        activeIndex = idx;
        updateActiveHighlight(false);
      });
      row.addEventListener('click', () => {
        executeItem(visibleItems[idx]);
      });
    });

    updateActiveHighlight(false);
  }

  function handlePaletteKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!visibleItems.length) return;
      activeIndex = (activeIndex + 1) % visibleItems.length;
      updateActiveHighlight(true);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!visibleItems.length) return;
      activeIndex = (activeIndex - 1 + visibleItems.length) % visibleItems.length;
      updateActiveHighlight(true);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (visibleItems[activeIndex]) {
        executeItem(visibleItems[activeIndex]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  }

  function open() {
    const root = ensureModal();
    if (!root) return;
    if (!isOpen) {
      lastFocusedEl = captureFocusOpener();
    }
    isOpen = true;
    activeIndex = 0;
    root.classList.add('is-open');
    if (inputEl) {
      inputEl.value = '';
      renderResults('');
      requestAnimationFrame(() => {
        inputEl?.focus();
      });
    }
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    if (backdropEl) {
      backdropEl.classList.remove('is-open');
    }
    restoreFocusOpener(lastFocusedEl);
    lastFocusedEl = null;
  }

  function toggle() {
    if (isOpen) close();
    else open();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', (e) => {
      const key = String(e.key || '').toLowerCase();
      if ((e.metaKey || e.ctrlKey) && !e.altKey && key === 'k') {
        e.preventDefault();
        e.stopPropagation();
        toggle();
        return;
      }
      if (isOpen && e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
        return;
      }
      if (isOpen) {
        trapDialogTabKey(e, backdropEl);
      }
    }, true);
  }

  return {
    open,
    close,
    toggle
  };
}
