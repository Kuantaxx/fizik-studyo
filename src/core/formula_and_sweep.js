/**
 * TYMM Fizik Stüdyo — Canlı Adım Adım Formül Çözücü (#2) & Otomatik Parametre Süpürücü (#4)
 *
 * TF-7 tasarım diliyle tam uyumlu iki bağımsız modül:
 *  1. createFormulaSolverPanel({ getActiveSim, getSimState, onAnnounce })
 *     -> { open, close, toggle, refresh, isOpen }
 *  2. createParamSweepModal({ getActiveSim, getSimState, computeCurveFit, onPushRows, onAnnounce })
 *     -> { open, close }
 */

import {
  CONST, bankedTurnBalance, conicalPendulum, deg2rad, ledCircuit, liquidHeating,
  rad2deg, solveOptics, solveSnell, workbenchForces
} from './math.js';

const STYLE_ID = 'tf7-formula-sweep-styles';
const SWEEP_SAMPLE_SECONDS = 1;
const SWEEP_SAMPLE_STEPS = 60;

/* ============================================================================
 * ORTAK YARDIMCILAR
 * ============================================================================ */

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmt(val, maxDec = 2) {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  if (typeof val !== 'number') return String(val);
  if (!Number.isFinite(val)) return '∞';
  const abs = Math.abs(val);
  if (abs > 0 && (abs >= 1e6 || abs < 1e-3)) {
    return val.toExponential(Math.min(2, maxDec));
  }
  const fixed = val.toFixed(maxDec);
  return fixed.replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '');
}

function fmtSigned(val, maxDec = 3) {
  const s = fmt(Math.abs(val), maxDec);
  return val < 0 ? `−${s}` : s;
}

function parseNumericMetric(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : NaN;
  const s = String(raw ?? '').trim();
  if (!s || s === '—' || s === '-' || /^yok$/i.test(s) || /^nan$/i.test(s)) return NaN;
  // Birden fazla sayı / aralık / oran içeren metinleri ele ("12.0V / 3.00A", "8.72–17.84", "1 : 3 : 5")
  if (/[/:–]/.test(s)) return NaN;
  let norm = s
    .replace(/\u2212/g, '-')
    .replace(/^[≈~%+\s]+/, '')
    .replace(/%$/, '')
    .trim();
  // Bilimsel gösterim: "3.0×10^18" veya "1.0x10^-10"
  norm = norm.replace(/([+-]?\d+(?:[.,]\d+)?)\s*[×x]\s*10\^?\s*([+-]?\d+)/i, '$1e$2');
  // Türkçe ondalık virgül
  if (norm.includes(',') && !norm.includes('.')) {
    norm = norm.replace(',', '.');
  }
  if (!/^[+-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(norm)) return NaN;
  const n = Number(norm);
  return Number.isFinite(n) ? n : NaN;
}

function isControlVisible(ctrl, state) {
  if (!ctrl) return false;
  const activeScr = state?.activeScreen;
  if (ctrl.screen && activeScr && activeScr !== 'combined' && ctrl.screen !== activeScr) {
    return false;
  }
  if (typeof ctrl.visibleWhen === 'function') {
    try {
      return Boolean(ctrl.visibleWhen(state));
    } catch {
      return true;
    }
  }
  return true;
}

function isNumericControl(ctrl) {
  return (
    ctrl &&
    ctrl.type !== 'select' &&
    typeof ctrl.min === 'number' &&
    typeof ctrl.max === 'number' &&
    Number.isFinite(ctrl.min) &&
    Number.isFinite(ctrl.max) &&
    ctrl.max > ctrl.min
  );
}

function formatControlDisplay(ctrl, state) {
  const val = state?.[ctrl.id] !== undefined ? state[ctrl.id] : ctrl.default;
  if (ctrl.type === 'select' && Array.isArray(ctrl.options)) {
    const opt = ctrl.options.find((o) => String(o.value) === String(val));
    return opt ? opt.label : String(val ?? '—');
  }
  const num = Number(val);
  const unit = ctrl.unit ? ` ${ctrl.unit}` : '';
  if (Number.isFinite(num)) {
    const dec = typeof ctrl.step === 'number' && ctrl.step < 1
      ? Math.min(3, Math.max(1, String(ctrl.step).split('.')[1]?.length || 2))
      : 2;
    return `${fmt(num, dec)}${unit}`;
  }
  return `${String(val ?? '—')}${unit}`;
}

function numCtrl(state, id, fallback = 0) {
  const n = Number(state?.[id]);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Canlı sahneye dokunmadan izole simülasyon kopyası üretir,
 * Seçili koşulları başlangıçtan itibaren bir simülasyon saniyesi boyunca çalıştırır.
 */
function runIsolatedSimulation(sim, liveState, overrideId = null, overrideVal = undefined) {
  const savedControls = {};
  for (const c of sim.controls || []) {
    const liveVal = liveState?.[c.id];
    savedControls[c.id] = liveVal !== undefined ? liveVal : c.default;
  }
  if (overrideId !== null) {
    savedControls[overrideId] = overrideVal;
  }

  let copy = { t: 0, finished: false, syncUI() {} };
  if (liveState?.activeScreen !== undefined) {
    copy.activeScreen = liveState.activeScreen;
  } else if (Array.isArray(sim.screens) && sim.screens.length > 0) {
    copy.activeScreen = sim.screens[0].id;
  }
  Object.assign(copy, savedControls);

  try {
    if (typeof sim.init === 'function') {
      const ret = sim.init(copy);
      if (ret && typeof ret === 'object' && ret !== copy) {
        copy = ret;
      }
      // init() bazı simülasyonlarda varsayılanları sıfırlayabilir; seçilen parametreleri koru
      Object.assign(copy, savedControls);
      if (liveState?.activeScreen !== undefined) {
        copy.activeScreen = liveState.activeScreen;
      }
    }
    if (overrideId !== null && typeof sim.onControlChange === 'function') {
      sim.onControlChange(copy, overrideId, false);
    }
    if (typeof sim.update === 'function') {
      const dt = SWEEP_SAMPLE_SECONDS / SWEEP_SAMPLE_STEPS;
      for (let i = 0; i < SWEEP_SAMPLE_STEPS && !copy.finished; i++) {
        copy.t = (i + 1) * dt;
        sim.update(copy, dt);
      }
    }
    return sim.measure?.(copy) ?? null;
  } catch {
    return null;
  }
}

/* ============================================================================
 * TF-7 STİL ENJEKSİYONU (TEK SEFERLİK)
 * ============================================================================ */

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    /* === #2 Canlı Adım Adım Formül Çözücü (TF-7) === */
    #tf7FormulaSolver {
      position: fixed;
      right: calc(var(--inspector-w, 340px) + 16px);
      bottom: 68px;
      z-index: 920;
      width: min(410px, calc(100vw - var(--inspector-w, 340px) - 32px));
      max-height: min(74vh, 580px);
      display: none;
      flex-direction: column;
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      border-top: 3px solid var(--tf7-orange, #0F6B63);
      border-radius: var(--tf7-r, 4px);
      box-shadow: var(--tf7-elev-lg, 0 8px 24px rgba(21, 23, 26, 0.16));
      font-family: var(--tf7-sans, 'Archivo', system-ui, sans-serif);
      overflow: hidden;
    }
    body.inspector-closed #tf7FormulaSolver {
      right: 16px;
      width: min(410px, calc(100vw - 28px));
    }
    @media (max-width: 900px) {
      #tf7FormulaSolver {
        right: 16px;
        width: min(410px, calc(100vw - 28px));
      }
    }
    #tf7FormulaSolver.is-open {
      display: flex;
    }
    .tf7-fs-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px;
      background: var(--tf7-panel2, #E9E6DD);
      border-bottom: 1px solid var(--tf7-seam, #CFCAC0);
    }
    .tf7-fs-head-left {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .tf7-fs-kicker {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-fs-code {
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-size: 10.5px;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: 3px;
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      color: var(--tf7-orange, #0F6B63);
    }
    .tf7-fs-title {
      font-size: 13.5px;
      font-weight: 700;
      color: var(--tf7-ink, #15171A);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .tf7-fs-close {
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      color: var(--tf7-ink, #15171A);
      border-radius: var(--tf7-r, 4px);
      padding: 4px 9px;
      font: 700 12px var(--tf7-sans, 'Archivo', sans-serif);
      cursor: pointer;
      flex-shrink: 0;
    }
    .tf7-fs-close:hover {
      background: var(--tf7-hover, #E0DCD1);
    }
    .tf7-fs-body {
      padding: 11px 12px 13px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .tf7-fs-sec {
      background: var(--tf7-panel2, #E9E6DD);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      border-radius: var(--tf7-r, 4px);
      padding: 8px 10px;
    }
    .tf7-fs-sec-head {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 6px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-fs-step-num {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 17px;
      height: 17px;
      border-radius: 3px;
      background: var(--tf7-orange-bg, #0F6B63);
      color: #FFFFFF;
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-size: 10.5px;
      font-weight: 700;
    }
    .tf7-fs-givens {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }
    .tf7-fs-chip {
      display: inline-flex;
      align-items: baseline;
      gap: 5px;
      padding: 3px 7px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      font-size: 11.5px;
    }
    .tf7-fs-chip-k {
      color: var(--tf7-mut, #50565E);
      font-weight: 600;
    }
    .tf7-fs-chip-v {
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-size: 11.5px;
      font-weight: 700;
      color: var(--tf7-ink, #15171A);
    }
    .tf7-fs-formula-box {
      padding: 6px 8px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel, #F3F1EB);
      border-left: 3px solid var(--tf7-orange, #0F6B63);
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-size: 12px;
      font-weight: 700;
      color: var(--tf7-ink, #15171A);
      margin-bottom: 6px;
      line-height: 1.45;
      word-break: break-word;
    }
    .tf7-fs-note {
      font-size: 11.5px;
      color: var(--tf7-orange, #0F6B63);
      font-weight: 600;
      margin-bottom: 6px;
      line-height: 1.35;
    }
    .tf7-fs-steps {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .tf7-fs-step-line {
      padding: 5px 7px;
      border-radius: 3px;
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      font-size: 12px;
      line-height: 1.45;
      color: var(--tf7-ink2, #32373D);
    }
    .tf7-fs-step-label {
      display: block;
      font-size: 10.5px;
      font-weight: 700;
      color: var(--tf7-mut, #50565E);
      margin-bottom: 1px;
    }
    .tf7-fs-step-math {
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-size: 11.5px;
      color: var(--tf7-ink, #15171A);
      word-break: break-word;
    }
    .tf7-fs-results {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(162px, 1fr));
      gap: 6px;
    }
    .tf7-fs-res-badge {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 6px 8px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
    }
    .tf7-fs-res-label {
      font-size: 11px;
      font-weight: 600;
      color: var(--tf7-mut, #50565E);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .tf7-fs-res-val {
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-size: 13px;
      font-weight: 700;
      color: var(--tf7-orange, #0F6B63);
    }
    .tf7-fs-empty {
      font-size: 12px;
      color: var(--tf7-mut, #50565E);
      padding: 6px 2px;
    }

    /* === #4 Otomatik Parametre Süpürücü Modalı (TF-7) === */
    #paramSweepModal .tf7-ps-dialog {
      width: min(980px, 96vw);
      max-height: 90vh;
    }
    .tf7-ps-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: 10px 14px;
      padding: 12px 18px;
      background: var(--tf7-panel2, #E9E6DD);
      border-bottom: 1px solid var(--tf7-seam, #CFCAC0);
    }
    .tf7-ps-field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 170px;
      flex: 1 1 190px;
    }
    .tf7-ps-field.tf7-ps-steps-field {
      flex: 0 0 auto;
      min-width: auto;
    }
    .tf7-ps-label {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-ps-select {
      height: 34px;
      padding: 0 9px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      font: 600 12.5px var(--tf7-sans, 'Archivo', sans-serif);
      cursor: pointer;
    }
    .tf7-ps-seg {
      display: inline-flex;
      gap: 4px;
    }
    .tf7-ps-seg-btn {
      height: 34px;
      min-width: 40px;
      padding: 0 10px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      font: 700 12.5px var(--tf7-mono, 'Space Mono', monospace);
      cursor: pointer;
    }
    .tf7-ps-seg-btn:hover {
      background: var(--tf7-hover, #E0DCD1);
    }
    .tf7-ps-seg-btn.active {
      background: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
      border-color: var(--tf7-active-bg, #15171A);
    }
    .tf7-ps-run-btn {
      height: 34px;
      padding: 0 16px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-orange, #0F6B63);
      background: var(--tf7-orange-bg, #0F6B63);
      color: #FFFFFF;
      font: 700 12.5px var(--tf7-sans, 'Archivo', sans-serif);
      cursor: pointer;
      white-space: nowrap;
    }
    .tf7-ps-run-btn:hover {
      background: var(--tf7-orange-hover, #DF4200);
    }
    .tf7-ps-run-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .tf7-ps-content {
      display: grid;
      grid-template-columns: minmax(250px, 0.9fr) minmax(320px, 1.35fr);
      gap: 14px;
      padding: 14px 18px;
      overflow-y: auto;
      flex: 1;
      min-height: 290px;
    }
    @media (max-width: 760px) {
      .tf7-ps-content {
        grid-template-columns: 1fr;
      }
    }
    .tf7-ps-card {
      display: flex;
      flex-direction: column;
      background: var(--tf7-panel2, #E9E6DD);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      border-radius: var(--tf7-r, 4px);
      overflow: hidden;
    }
    .tf7-ps-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 11px;
      border-bottom: 1px solid var(--tf7-seam, #CFCAC0);
      font-size: 11.5px;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-ps-table-wrap {
      overflow: auto;
      max-height: 340px;
      flex: 1;
      background: var(--tf7-panel, #F3F1EB);
    }
    .tf7-ps-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    .tf7-ps-table th,
    .tf7-ps-table td {
      padding: 7px 10px;
      border-bottom: 1px solid var(--tf7-seam, #CFCAC0);
      text-align: left;
    }
    .tf7-ps-table th {
      position: sticky;
      top: 0;
      background: var(--tf7-panel2, #E9E6DD);
      font-size: 11px;
      font-weight: 700;
      color: var(--tf7-ink2, #32373D);
    }
    .tf7-ps-table td.mono {
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-size: 12px;
    }
    .tf7-ps-table td.idx {
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      color: var(--tf7-mut, #50565E);
      width: 34px;
    }
    .tf7-ps-chart-wrap {
      padding: 10px;
      background: var(--tf7-panel, #F3F1EB);
      display: flex;
      flex-direction: column;
      gap: 8px;
      flex: 1;
    }
    .tf7-ps-canvas {
      width: 100%;
      height: 270px;
      display: block;
      border-radius: 3px;
    }
    .tf7-ps-fit-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 7px 10px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel2, #E9E6DD);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      font-size: 11.5px;
    }
    .tf7-ps-fit-eq {
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-weight: 700;
      color: var(--tf7-ink, #15171A);
    }
    .tf7-ps-fit-r2 {
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 3px;
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      color: var(--tf7-orange, #0F6B63);
    }
    .tf7-ps-fit-mode {
      display: inline-flex;
      gap: 4px;
    }
    .tf7-ps-fit-pill {
      padding: 2px 7px;
      border-radius: 3px;
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink2, #32373D);
      font: 600 11px var(--tf7-sans, 'Archivo', sans-serif);
      cursor: pointer;
    }
    .tf7-ps-fit-pill.active {
      background: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
      border-color: var(--tf7-active-bg, #15171A);
    }
    .tf7-ps-footer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 11px 18px;
      background: var(--tf7-panel2, #E9E6DD);
      border-top: 1px solid var(--tf7-seam, #CFCAC0);
    }
    .tf7-ps-status {
      font-size: 12px;
      color: var(--tf7-mut, #50565E);
    }
    .tf7-ps-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .tf7-ps-btn {
      height: 32px;
      padding: 0 12px;
      border-radius: var(--tf7-r, 4px);
      border: 1px solid var(--tf7-seam-strong, #A8A295);
      background: var(--tf7-panel, #F3F1EB);
      color: var(--tf7-ink, #15171A);
      font: 700 12px var(--tf7-sans, 'Archivo', sans-serif);
      cursor: pointer;
    }
    .tf7-ps-btn:hover:not(:disabled) {
      background: var(--tf7-hover, #E0DCD1);
    }
    .tf7-ps-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
    .tf7-ps-btn-accent {
      background: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
      border-color: var(--tf7-active-bg, #15171A);
    }
    .tf7-ps-btn-accent:hover:not(:disabled) {
      opacity: 0.92;
    }
    .tf7-ps-empty {
      padding: 26px 14px;
      text-align: center;
      font-size: 12.5px;
      color: var(--tf7-mut, #50565E);
      line-height: 1.5;
    }
  `;
  document.head.appendChild(style);
}

/* ============================================================================
 * #2 — CANLI ADIM ADIM FORMÜL ÇÖZÜCÜ ŞABLON MOTORU
 * ============================================================================ */

const PHOTOELECTRIC_W0 = { Cs: 2.14, Na: 2.28, K: 2.30, Ca: 2.87, Zn: 4.30, Cu: 4.70, Pt: 5.65 };
const PLANET_G = { earth: 9.81, moon: 1.62, mars: 3.72, jupiter: 24.79 };
const MEDIUM_N = { water: 1.33, glass: 1.50, diamond: 2.42, oil: 1.47, air: 1.00 };
const HOOK_K = { a: 20, b: 40, c: 75 };
const RESISTIVITY_MAP = { copper: 1.68e-8, aluminum: 2.82e-8, tungsten: 5.6e-8, nichrome: 1.1e-6, iron: 9.71e-8 };

export function buildPhysicsSolution(sim, state, measure) {
  const code = String(sim?.code || '');
  const t = numCtrl(state, 't', 0);
  const g0 = CONST.g;

  // --- 11.1.1 / 11.1.2 / 11.1.3 / 11.1.8: Serbest Düşme, Atışlar & Limit Hız ---
  if (code === 'FİZ.11.1.1' || code === 'FİZ.11.1.2') {
    const H = numCtrl(state, 'H', 45);
    const g = numCtrl(state, 'g', 10);
    const tFlight = Math.sqrt((2 * Math.max(0, H)) / Math.max(0.1, g));
    const tEff = Math.min(t, tFlight);
    const dh = 0.5 * g * tEff * tEff;
    const vNow = g * tEff;
    const vHit = Math.sqrt(2 * g * Math.max(0, H));
    return {
      formula: 'h = ½·g·t²   |   v = g·t   |   t_uçuş = √(2H / g)',
      steps: [
        { label: 'Uçuş Süresi', math: `t_uçuş = √(2 × ${fmt(H)} / ${fmt(g)}) = √(${fmt((2 * H) / g)}) = ${fmt(tFlight)} s` },
        { label: 'Yere Çarpma Hızı', math: `v_son = √(2 × ${fmt(g)} × ${fmt(H)}) = ${fmt(vHit)} m/s` },
        { label: `Anlık Durum (t = ${fmt(tEff)} s)`, math: `Δh = ½ × ${fmt(g)} × (${fmt(tEff)})² = ${fmt(dh)} m  ⇒  v = ${fmt(vNow)} m/s` }
      ]
    };
  }

  if (code === 'FİZ.11.1.1-vakum') {
    const H = numCtrl(state, 'H', 6);
    const g = PLANET_G[state?.planet] || 9.81;
    const vacuum = Number(state?.vacuum ?? 1) === 1;
    const tFall = Math.sqrt((2 * H) / g);
    const vHit = g * tFall;
    const vLimF = Math.sqrt(g / 2.2);
    const tFeather = vacuum ? tFall : (vLimF / g) * Math.acosh(Math.exp((g * H) / (vLimF * vLimF)));
    const steps = [
      { label: vacuum ? 'Serbest Düşme Süresi (Bilye ve Tüy)' : 'Bilye Serbest Düşme Süresi', math: `t_bilye = √(2 × ${fmt(H)} / ${fmt(g)}) = ${fmt(tFall)} s` },
      { label: 'Bilye Çarpma Sürati', math: `v = ${fmt(g)} × ${fmt(tFall)} = ${fmt(vHit)} m/s` }
    ];
    if (!vacuum) {
      steps.push({
        label: 'Hava Ortamında Tüy Düşüşü (Karesel Direnç)',
        math: `v_limit,tüy = ${fmt(vLimF)} m/s  ⇒  t_tüy = ${fmt(tFeather)} s (Δt = +${fmt(tFeather - tFall)} s)`
      });
    }
    return {
      formula: vacuum
        ? 't = √(2H / g)   |   v = √(2gH)'
        : 't_bilye = √(2H / g)   |   F_direnç = k·v² (Havalı ortamda tüy yavaşlar)',
      note: vacuum
        ? 'Vakumda hava direnci yoktur; tüm cisimler kütleden bağımsız aynı g ivmesiyle düşer.'
        : 'Hava dolu ortamda tüy üzerindeki hava direnci düşüşü geciktirir; yalnızca bilye vakum serbest düşmesine yakın hareket eder.',
      steps
    };
  }

  if (code === 'FİZ.11.1.2-düşey') {
    const v0 = numCtrl(state, 'v0', 20);
    const h0 = numCtrl(state, 'h0', 10);
    const g = numCtrl(state, 'g', 10);
    const tPeak = Math.max(0, v0 / g);
    const hMax = h0 + (v0 > 0 ? (v0 * v0) / (2 * g) : 0);
    const tFlight = (v0 + Math.sqrt(Math.max(0, v0 * v0 + 2 * g * h0))) / g;
    return {
      formula: 'y(t) = h₀ + v₀·t − ½·g·t²   |   v(t) = v₀ − g·t   |   h_max = h₀ + v₀²/(2g)',
      steps: [
        { label: 'Tepe Noktası Süresi ve Yüksekliği', math: `t_tepe = ${fmt(v0)} / ${fmt(g)} = ${fmt(tPeak)} s  ⇒  h_max = ${fmt(h0)} + (${fmt(v0)})²/(2×${fmt(g)}) = ${fmt(hMax)} m` },
        { label: 'Toplam Uçuş Süresi', math: `t_uçuş = (${fmt(v0)} + √(${fmt(v0 * v0)} + 2×${fmt(g)}×${fmt(h0)})) / ${fmt(g)} = ${fmt(tFlight)} s` }
      ]
    };
  }

  if (code === 'FİZ.11.1.3') {
    const v0x = numCtrl(state, 'v0x', 18);
    const H = numCtrl(state, 'H', 35);
    const g = numCtrl(state, 'g', 10);
    const tFlight = Math.sqrt((2 * Math.max(0, H)) / Math.max(0.1, g));
    const range = v0x * tFlight;
    const tEff = Math.min(t, tFlight);
    const vy = g * tEff;
    const vMag = Math.hypot(v0x, vy);
    return {
      formula: 't_uçuş = √(2H / g)   |   x_menzil = v₀x·t_uçuş   |   v = √(v₀x² + (g·t)²)',
      steps: [
        { label: 'Düşey Hareketten Uçuş Süresi', math: `t_uçuş = √(2 × ${fmt(H)} / ${fmt(g)}) = ${fmt(tFlight)} s` },
        { label: 'Yatay Menzil (v_x sabit)', math: `x = ${fmt(v0x)} × ${fmt(tFlight)} = ${fmt(range)} m` },
        { label: `Bileşke Hız (t = ${fmt(tEff)} s)`, math: `v_y = ${fmt(g)}×${fmt(tEff)} = ${fmt(vy)} m/s  ⇒  v = √(${fmt(v0x)}² + ${fmt(vy)}²) = ${fmt(vMag)} m/s` }
      ]
    };
  }

  if (code === 'FİZ.11.1.3-eğik') {
    const v0 = numCtrl(state, 'v0', 18);
    const theta = numCtrl(state, 'theta', 45);
    const h0 = numCtrl(state, 'h0', 0);
    const g = g0;
    const vx = v0 * Math.cos(deg2rad(theta));
    const vy = v0 * Math.sin(deg2rad(theta));
    const hMax = h0 + (vy * vy) / (2 * g);
    const tFlight = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * h0))) / g;
    const range = vx * tFlight;
    return {
      formula: 'v₀x = v₀·cosθ, v₀y = v₀·sinθ   |   h_max = h₀ + v₀y²/(2g)   |   R = v₀x·t_uçuş',
      steps: [
        { label: 'İlk Hız Bileşenleri', math: `v₀x = ${fmt(v0)}·cos(${fmt(theta)}°) = ${fmt(vx)} m/s  |  v₀y = ${fmt(v0)}·sin(${fmt(theta)}°) = ${fmt(vy)} m/s` },
        { label: 'Maksimum Yükseklik', math: `h_max = ${fmt(h0)} + (${fmt(vy)})² / (2×${fmt(g)}) = ${fmt(hMax)} m` },
        { label: 'Uçuş Süresi ve Menzil', math: `t_uçuş = ${fmt(tFlight)} s  ⇒  R = ${fmt(vx)} × ${fmt(tFlight)} = ${fmt(range)} m` }
      ]
    };
  }

  if (code === 'FİZ.11.1.8') {
    const m = numCtrl(state, 'm', 75);
    const A = numCtrl(state, 'A', 0.8);
    const Cd = numCtrl(state, 'Cd', 1);
    const rho = 1.225;
    const mg = m * g0;
    const denom = Math.max(1e-6, rho * Cd * A);
    const vLim = Math.sqrt((2 * mg) / denom);
    return {
      formula: 'F_hava = ½·ρ·C_d·A·v²   |   v_limit = √(2·m·g / (ρ·C_d·A))',
      steps: [
        { label: 'Ağırlık (Denge Şartı: F_hava = m·g)', math: `G = ${fmt(m)} × ${fmt(g0)} = ${fmt(mg)} N` },
        { label: 'Limit Hız Hesabı (ρ = 1.225 kg/m³)', math: `v_limit = √(2 × ${fmt(mg)} / (1.225 × ${fmt(Cd)} × ${fmt(A)})) = ${fmt(vLim)} m/s` }
      ]
    };
  }

  // --- 11.1.4 / 11.1.5 / 11.1.6: Atwood, Eğik Düzlem, Asansör, Sürtünme ---
  if (code === 'FİZ.11.1.4') {
    const m1 = numCtrl(state, 'm1', 4);
    const m2 = numCtrl(state, 'm2', 2.5);
    const muS = numCtrl(state, 'muS', 0.35);
    const muK = numCtrl(state, 'muK', 0.25);
    const muKEff = Math.min(muK, muS);
    const G2 = m2 * g0;
    const fsMax = muS * m1 * g0;
    const fk = muKEff * m1 * g0;
    const moves = G2 > fsMax;
    const a = moves ? Math.max(0, (G2 - fk) / (m1 + m2)) : 0;
    const T = m2 * (g0 - a);
    return {
      formula: 'F_net = m₂·g − f_k = (m₁ + m₂)·a   |   T = m₂·(g − a)',
      steps: [
        { label: 'Çeken Ağırlık ve Statik Eşik', math: `m₂g = ${fmt(m2)}×${fmt(g0)} = ${fmt(G2)} N  |  f_s,max = ${fmt(muS)}×${fmt(m1)}×${fmt(g0)} = ${fmt(fsMax)} N` },
        { label: moves ? 'Sistem İvmesi (m₂g > f_s,max)' : 'Denge Durumu (m₂g ≤ f_s,max)', math: moves ? `a = (${fmt(G2)} − ${fmt(fk)}) / (${fmt(m1)} + ${fmt(m2)}) = ${fmt(a)} m/s²` : 'Cisim harekete geçmez ⇒ a = 0 m/s²' },
        { label: 'İp Gerilmesi', math: `T = ${fmt(m2)} × (${fmt(g0)} − ${fmt(a)}) = ${fmt(T)} N` }
      ]
    };
  }

  if (code === 'FİZ.11.1.5') {
    const alpha = numCtrl(state, 'alpha', 30);
    const m = numCtrl(state, 'm', 4);
    const muS = numCtrl(state, 'muS', 0.45);
    const muK = numCtrl(state, 'muK', 0.3);
    const muKEff = Math.min(muK, muS);
    const rad = deg2rad(alpha);
    const gPar = m * g0 * Math.sin(rad);
    const N = m * g0 * Math.cos(rad);
    const fsMax = muS * N;
    const fk = muKEff * N;
    const slides = gPar > fsMax;
    const a = slides ? Math.max(0, (gPar - fk) / m) : 0;
    return {
      formula: 'G_∥ = m·g·sinα   |   N = m·g·cosα   |   a = g·(sinα − μ_k·cosα)',
      steps: [
        { label: 'Ağırlık Bileşenleri', math: `G_∥ = ${fmt(m)}×${fmt(g0)}×sin(${fmt(alpha)}°) = ${fmt(gPar)} N  |  N = ${fmt(N)} N` },
        { label: 'Sürtünme Kontrolü', math: `f_s,max = ${fmt(muS)}×${fmt(N)} = ${fmt(fsMax)} N  |  f_k = ${fmt(muKEff)}×${fmt(N)} = ${fmt(fk)} N` },
        { label: 'Net İvme', math: slides ? `a = (${fmt(gPar)} − ${fmt(fk)}) / ${fmt(m)} = ${fmt(a)} m/s²` : `G_∥ ≤ f_s,max ⇒ Kayma yok (a = 0 m/s²)` }
      ]
    };
  }

  if (code === 'FİZ.11.1.5-asansor') {
    const m = numCtrl(state, 'm', 60);
    const a = numCtrl(state, 'a', 2.6);
    const G = m * g0;
    const N = Math.max(0, m * (g0 + a));
    return {
      formula: 'N = m·(g + a)   |   G = m·g   (Yukarı yön +)',
      steps: [
        { label: 'Gerçek Ağırlık', math: `G = ${fmt(m)} × ${fmt(g0)} = ${fmt(G)} N` },
        { label: 'Görünür Ağırlık (Dinamometre)', math: `N = ${fmt(m)} × (${fmt(g0)} ${a >= 0 ? '+' : '−'} ${fmt(Math.abs(a))}) = ${fmt(N)} N (${fmt(N / g0)} kg)` }
      ]
    };
  }

  if (code === 'FİZ.11.1.6') {
    const fApp = numCtrl(state, 'fApp', 20);
    const m = numCtrl(state, 'm', 5);
    const muS = numCtrl(state, 'muS', 0.6);
    const muK = numCtrl(state, 'muK', 0.35);
    const muKEff = Math.min(muK, muS);
    const N = m * g0;
    const fsMax = muS * N;
    const fk = muKEff * N;
    const moving = fApp > fsMax;
    const a = moving ? Math.max(0, (fApp - fk) / m) : 0;
    return {
      formula: 'f_s,max = μ_s·N   |   f_k = μ_k·N   |   a = (F − f_k) / m',
      note: 'Sürtünme kuvveti temas yüzeyinin alanına bağlı değildir; yalnızca N ve sürtünme katsayısına bağlıdır.',
      steps: [
        { label: 'Normal Kuvvet ve Eşikler', math: `N = ${fmt(m)}×${fmt(g0)} = ${fmt(N)} N  ⇒  f_s,max = ${fmt(fsMax)} N,  f_k = ${fmt(fk)} N` },
        { label: moving ? 'Hareket Hâli (F > f_s,max)' : 'Durgun Hâl (F ≤ f_s,max)', math: moving ? `a = (${fmt(fApp)} − ${fmt(fk)}) / ${fmt(m)} = ${fmt(a)} m/s²` : `f_s = F = ${fmt(fApp)} N  ⇒  F_net = 0, a = 0 m/s²` }
      ]
    };
  }

  // --- 11.1.9 / 11.1.10 / 11.1.11: Çembersel Hareket & Virajlar ---
  if (code === 'FİZ.11.1.9') {
    const r = numCtrl(state, 'r', 2.4);
    const omega = numCtrl(state, 'omega', 2);
    const m = numCtrl(state, 'm', 1.5);
    const isCut = Number(state?.cut) === 1;
    const v = omega * r;
    const ac = isCut ? 0 : omega * omega * r;
    const Fc = isCut ? 0 : m * ac;
    const T = omega > 0 ? (2 * Math.PI) / omega : Infinity;
    return {
      formula: isCut
        ? 'İp Kesildi: F_net = 0   |   a_m = 0   |   v = ω·r (Teğet sabit hız)'
        : 'v = ω·r   |   a_m = ω²·r = v²/r   |   F_m = m·a_m   |   T = 2π/ω',
      note: isCut
        ? 'İp kesildiğinde merkezcil kuvvet sıfırlanır; cisim eylemsizlik gereği koptuğu noktadan teğet doğrultuda sabit hızla düz gider.'
        : undefined,
      steps: isCut
        ? [
            { label: 'Teğetsel Hız (Korunur)', math: `v = ${fmt(omega)} × ${fmt(r)} = ${fmt(v)} m/s` },
            { label: 'Merkezcil İvme ve Kuvvet (İp Koptu)', math: 'F_m = 0 N  ⇒  a_m = 0 m/s² (Doğrusal sabit hızlı hareket)' }
          ]
        : [
            { label: 'Çizgisel Hız ve Periyot', math: `v = ${fmt(omega)} × ${fmt(r)} = ${fmt(v)} m/s  |  T = 2π / ${fmt(omega)} = ${fmt(T)} s` },
            { label: 'Merkezcil İvme ve Kuvvet', math: `a_m = (${fmt(omega)})² × ${fmt(r)} = ${fmt(ac)} m/s²  ⇒  F_m = ${fmt(m)} × ${fmt(ac)} = ${fmt(Fc)} N` }
          ]
    };
  }

  if (code === 'FİZ.11.1.10') {
    const theta = numCtrl(state, 'theta', 25);
    const r = numCtrl(state, 'r', 40);
    const v = numCtrl(state, 'v', 13.5);
    const muS = numCtrl(state, 'muS', 0.25);
    const { idealSpeed: vIdeal, centripetal: ac, minSpeed, maxSpeed } = bankedTurnBalance({ theta, r, v, muS });
    return {
      formula: 'v_ideal = √(r·g·tanθ)   |   a_m = v² / r',
      steps: [
        { label: 'Sürtünmesiz İdeal Viraj Hızı', math: `v_ideal = √(${fmt(r)} × ${fmt(g0)} × tan(${fmt(theta)}°)) = ${fmt(vIdeal)} m/s` },
        { label: 'Merkezcil İvme ve Güvenli Sürat Aralığı', math: `a_m = (${fmt(v)})² / ${fmt(r)} = ${fmt(ac)} m/s²  |  ${fmt(minSpeed)} ≤ v ≤ ${fmt(maxSpeed)} m/s` }
      ]
    };
  }

  if (code === 'FİZ.11.1.11-yatay') {
    const r = numCtrl(state, 'r', 50);
    const v = numCtrl(state, 'v', 16);
    const mu = numCtrl(state, 'mu', 0.7);
    const m = numCtrl(state, 'm', 1200);
    const vMax = Math.sqrt(mu * g0 * r);
    const Fm = (m * v * v) / r;
    const fsMax = mu * m * g0;
    return {
      formula: 'F_m = m·v² / r ≤ f_s,max = μ·m·g   ⇒   v_max = √(μ·g·r)',
      steps: [
        { label: 'Güvenli Hız Sınırı', math: `v_max = √(${fmt(mu)} × ${fmt(g0)} × ${fmt(r)}) = ${fmt(vMax)} m/s` },
        { label: 'Kuvvet Karşılaştırması', math: `F_m = ${fmt(m)}×(${fmt(v)})²/${fmt(r)} = ${fmt(Fm / 1000)} kN  vs  f_s,max = ${fmt(fsMax / 1000)} kN` }
      ]
    };
  }

  if (code === 'FİZ.11.1.11-konik') {
    const L = numCtrl(state, 'L', 2.2);
    const omega = numCtrl(state, 'omega', 3);
    const m = numCtrl(state, 'm', 1.5);
    const { criticalOmega, orbiting, theta, radius, tension } = conicalPendulum({ L, omega, m });
    if (!orbiting) {
      return {
        formula: 'ω_kritik = √(g/L)   |   θ = 0   |   T = m·g',
        steps: [
          { label: 'Dikey Denge', math: `ω = ${fmt(omega)} rad/s ≤ ω_kritik = ${fmt(criticalOmega)} rad/s ⇒ θ = 0°, r = 0 m` },
          { label: 'İp Gerilmesi', math: `T = ${fmt(m)} × ${fmt(g0)} = ${fmt(tension, 1)} N` }
        ]
      };
    }
    return {
      formula: 'cosθ = g / (ω²·L)   |   r = L·sinθ   |   T = m·ω²·L',
      steps: [
        { label: 'Koni Açısı ve Yarıçap', math: `cosθ = ${fmt(g0)} / (${fmt(omega)}²×${fmt(L)}) = ${fmt(Math.cos(theta), 3)}  ⇒  θ = ${fmt(rad2deg(theta), 1)}°, r = ${fmt(radius)} m` },
        { label: 'İp Gerilmesi', math: `T = ${fmt(m)} × (${fmt(omega)})² × ${fmt(L)} = ${fmt(tension, 1)} N` }
      ]
    };
  }

  if (code === 'FİZ.11.1.11-silindir') {
    const r = numCtrl(state, 'r', 3.5);
    const omega = numCtrl(state, 'omega', 2.8);
    const mu = numCtrl(state, 'mu', 0.45);
    const m = numCtrl(state, 'm', 60);
    const N = m * omega * omega * r;
    const fsMax = mu * N;
    const wMin = Math.sqrt(g0 / Math.max(1e-5, mu * r));
    return {
      formula: 'N = m·ω²·r   |   μ·N ≥ m·g   ⇒   ω_min = √(g / (μ·r))',
      steps: [
        { label: 'Duvar Normal Kuvveti ve Sürtünme', math: `N = ${fmt(m)}×(${fmt(omega)})²×${fmt(r)} = ${fmt(N, 0)} N  ⇒  f_s,max = ${fmt(fsMax, 0)} N` },
        { label: 'Kritik Açısal Hız', math: `ω_min = √(${fmt(g0)} / (${fmt(mu)}×${fmt(r)})) = ${fmt(wMin)} rad/s` }
      ]
    };
  }

  // --- 9.2.* & 10.1.*: Vektörler & Kinematik ---
  if (code === 'FİZ.9.2.2') {
    const m1 = numCtrl(state, 'm1', 4);
    const m2 = numCtrl(state, 'm2', 3);
    const F1 = numCtrl(state, 'F1', 6);
    const F2 = numCtrl(state, 'F2', 8);
    const theta = numCtrl(state, 'theta', 90);
    const R = Math.sqrt(F1 * F1 + F2 * F2 + 2 * F1 * F2 * Math.cos(deg2rad(theta)));
    return {
      formula: 'm_top = m₁ + m₂ (Skaler)   |   R = √(F₁² + F₂² + 2·F₁·F₂·cosθ) (Vektörel)',
      steps: [
        { label: 'Skaler Toplam', math: `m_top = ${fmt(m1)} + ${fmt(m2)} = ${fmt(m1 + m2)} kg` },
        { label: 'Kosinüs Teoremi ile Bileşke', math: `R = √(${fmt(F1)}² + ${fmt(F2)}² + 2×${fmt(F1)}×${fmt(F2)}×cos${fmt(theta)}°) = ${fmt(R)} N` }
      ]
    };
  }

  if (code === 'FİZ.9.2.3') {
    const F1 = numCtrl(state, 'F1', 6);
    const k = numCtrl(state, 'k', 1.5);
    const F2 = numCtrl(state, 'F2', -4);
    const mass = numCtrl(state, 'mass', 2);
    const eqOn = state?.equilibrant === 'on';
    const kF1 = k * F1;
    const R = kF1 + F2;
    const Fnet = eqOn ? 0 : R;
    const a = Fnet / Math.max(0.1, mass);
    return {
      formula: eqOn ? 'R = k·F₁ + F₂   |   F_dengeleyici = −R   ⇒   F_net = 0' : 'F_net = k·F₁ + F₂   |   a = F_net / m',
      note: eqOn ? 'Dengeleyici kuvvet (−R) etkin: Net kuvvet sıfırlandığından sistem dengededir (a = 0 m/s²).' : undefined,
      steps: [
        {
          label: eqOn ? 'Skaler Çarpım, Bileşke ve Dengeleyici (−R)' : 'Skaler Çarpım ve Bileşke',
          math: eqOn
            ? `k·F₁ = ${fmt(k)}×${fmt(F1)} = ${fmt(kF1)} N  |  R = ${fmt(R)} N  ⇒  −R = ${fmt(-R)} N,  F_net = 0 N`
            : `k·F₁ = ${fmt(k)}×${fmt(F1)} = ${fmt(kF1)} N  ⇒  F_net = ${fmt(kF1)} + (${fmt(F2)}) = ${fmt(Fnet)} N`
        },
        { label: 'İvme', math: `a = ${fmt(Fnet)} / ${fmt(mass)} = ${fmt(a)} m/s²` }
      ]
    };
  }

  if (code === 'FİZ.9.2.4') {
    const magA = numCtrl(state, 'magA', 6);
    const angA = numCtrl(state, 'angA', 25);
    const magB = numCtrl(state, 'magB', 5);
    const angB = numCtrl(state, 'angB', 115);
    const rx = magA * Math.cos(deg2rad(angA)) + magB * Math.cos(deg2rad(angB));
    const ry = magA * Math.sin(deg2rad(angA)) + magB * Math.sin(deg2rad(angB));
    const R = Math.hypot(rx, ry);
    const angR = (Math.atan2(ry, rx) * 180) / Math.PI;
    return {
      formula: 'R_x = A·cosθ_A + B·cosθ_B   |   R_y = A·sinθ_A + B·sinθ_B   |   |R| = √(R_x² + R_y²)',
      steps: [
        { label: 'Yatay ve Düşey Bileşenler', math: `R_x = ${fmt(magA)}·cos${fmt(angA)}° + ${fmt(magB)}·cos${fmt(angB)}° = ${fmt(rx)} N  |  R_y = ${fmt(ry)} N` },
        { label: 'Bileşke Büyüklük ve Açı', math: `|R| = √((${fmt(rx)})² + (${fmt(ry)})²) = ${fmt(R)} N  |  θ_R = ${fmt(angR, 1)}°` }
      ]
    };
  }

  if (code === 'FİZ.9.2.6') {
    const angleDeg = numCtrl(state, 'angleDeg', 90);
    const r = numCtrl(state, 'radius', 4);
    const dur = numCtrl(state, 'duration', 10);
    const isAuto = String(state?.motionMode || 'auto') === 'auto';
    const tEff = isAuto ? (angleDeg / 360) * dur : dur;
    const rad = deg2rad(angleDeg);
    const path = r * rad;
    const disp = 2 * r * Math.abs(Math.sin(rad / 2));
    return {
      formula: 'Alınan Yol: s = r·θ   |   |Δx| = 2·r·sin(θ/2)   |   v_sürat = s/t, |v_ort| = |Δx|/t',
      note: isAuto ? `Otomatik tur modunda geçen süre t = (θ / 360°) × T = ${fmt(tEff)} s olarak hesaplanır.` : undefined,
      steps: [
        { label: 'Alınan Yol ve Yer Değiştirme', math: `s = ${fmt(r)} × ${fmt(rad, 3)} = ${fmt(path)} m  |  |Δx| = 2×${fmt(r)}×sin(${fmt(angleDeg / 2)}°) = ${fmt(disp)} m` },
        { label: 'Ortalama Sürat ve Hız', math: tEff > 0
          ? `v_sürat = ${fmt(path)}/${fmt(tEff, 4)} = ${fmt(path / tEff)} m/s  |  |v_ort| = ${fmt(disp / tEff)} m/s`
          : 'Başlangıç anında geçen süre sıfırdır. Ortalama sürat ve hız tanımsızdır.' }
      ]
    };
  }

  if (code === 'FİZ.10.1.1') {
    const vA = numCtrl(state, 'vA', 12);
    const vB = numCtrl(state, 'vB', 6);
    const xB0 = numCtrl(state, 'xB0', 36);
    const vRel = vA - vB;
    const tMeet = vRel > 0 ? xB0 / vRel : Infinity;
    return {
      formula: 'x_A = v_A·t   |   x_B = x_B0 + v_B·t   |   t_karşılaşma = x_B0 / (v_A − v_B)',
      steps: [
        { label: 'Bağıl Hız ve Karşılaşma', math: `v_bağıl = ${fmt(vA)} − ${fmt(vB)} = ${fmt(vRel)} m/s  ⇒  t_k = ${vRel > 0 ? `${fmt(xB0)}/${fmt(vRel)} = ${fmt(tMeet)} s` : 'Yetişemez'}` },
        { label: `Anlık Konumlar (t = ${fmt(t)} s)`, math: `x_A = ${fmt(vA * t)} m  |  x_B = ${fmt(xB0)} + ${fmt(vB)}×${fmt(t)} = ${fmt(xB0 + vB * t)} m` }
      ]
    };
  }

  if (code === 'FİZ.10.1.2') {
    const v0 = numCtrl(state, 'v0', 2);
    const a = numCtrl(state, 'a', 2.5);
    const vNow = v0 + a * t;
    const dx = v0 * t + 0.5 * a * t * t;
    const vAvg = (v0 + vNow) / 2;
    return {
      formula: 'v = v₀ + a·t   |   Δx = v₀·t + ½·a·t²   |   v_ort = (v₀ + v) / 2',
      steps: [
        { label: `Anlık Hız (t = ${fmt(t)} s)`, math: `v = ${fmt(v0)} + ${fmt(a)} × ${fmt(t)} = ${fmt(vNow)} m/s` },
        { label: 'Yer Değiştirme ve Ortalama Hız', math: `Δx = ${fmt(v0)}×${fmt(t)} + ½×${fmt(a)}×(${fmt(t)})² = ${fmt(dx)} m  |  v_ort = ${fmt(vAvg)} m/s` }
      ]
    };
  }

  if (code === 'FİZ.10.1.3-fren') {
    const v0 = numCtrl(state, 'v0', 20);
    const tR = numCtrl(state, 'tReact', 0.6);
    const decelMap = { dry: 7.5, wet: 4.2, ice: 1.6 };
    const aBrake = decelMap[state?.surface] || 7.5;
    const dReact = v0 * tR;
    const dBrake = (v0 * v0) / (2 * aBrake);
    return {
      formula: 'x_tepki = v₀·t_tepki   |   x_fren = v₀² / (2·a_fren)   |   x_toplam = x_tepki + x_fren',
      steps: [
        { label: 'Tepki Mesafesi', math: `x_tepki = ${fmt(v0)} × ${fmt(tR)} = ${fmt(dReact)} m` },
        { label: `Fren (a = ${fmt(aBrake)} m/s²) ve Toplam Durma Mesafesi`, math: `x_fren = (${fmt(v0)})² / (2×${fmt(aBrake)}) = ${fmt(dBrake)} m  ⇒  x_top = ${fmt(dReact + dBrake)} m` }
      ]
    };
  }

  // --- 9.3.*: Basınç, Pascal, Arşimet, Bernoulli ---
  if (code === 'FİZ.9.3.1') {
    const m = numCtrl(state, 'mass', 8);
    const A = numCtrl(state, 'area', 0.2);
    const inc = numCtrl(state, 'inclineDeg', 0);
    const Fn = m * g0 * Math.cos(deg2rad(inc));
    const P = Fn / Math.max(1e-4, A);
    return {
      formula: 'F_⊥ = m·g·cosθ   |   P = F_⊥ / A',
      steps: [
        { label: 'Yüzeye Dik Kuvvet', math: `F_⊥ = ${fmt(m)} × ${fmt(g0)} × cos(${fmt(inc)}°) = ${fmt(Fn)} N` },
        { label: 'Katı Basıncı', math: `P = ${fmt(Fn)} / ${fmt(A)} = ${fmt(P, 1)} Pa` }
      ]
    };
  }

  if (code === 'FİZ.9.3.2') {
    const h = numCtrl(state, 'depth', 1.2);
    const rho = numCtrl(state, 'density', 1000);
    const g = numCtrl(state, 'gravity', 9.81);
    const pAtm = g <= 2 ? 0 : g <= 5 ? 0.61 : 101.325;
    const pLiq = (rho * g * h) / 1000;
    const pTot = pAtm + pLiq;
    return {
      formula: 'P_sıvı = ρ·g·h   |   P_toplam = P₀ + ρ·g·h',
      steps: [
        { label: 'Sıvı Basıncı', math: `P_sıvı = ${fmt(rho, 0)} × ${fmt(g)} × ${fmt(h)} = ${fmt(rho * g * h, 0)} Pa = ${fmt(pLiq)} kPa` },
        { label: `Toplam Basınç (P₀ = ${fmt(pAtm)} kPa)`, math: `P_toplam = ${fmt(pAtm)} + ${fmt(pLiq)} = ${fmt(pTot)} kPa` }
      ]
    };
  }

  if (code === 'FİZ.9.3.2-uboru') {
    const h1 = numCtrl(state, 'h1', 20);
    const rho1 = numCtrl(state, 'rho1', 1000);
    const rho2 = numCtrl(state, 'rho2', 800);
    const h2 = (rho1 * h1) / Math.max(1, rho2);
    const pRef = (rho1 * g0 * (h1 / 100)) / 1000;
    return {
      formula: 'ρ₁·g·h₁ = ρ₂·g·h₂   ⇒   h₂ = (ρ₁ / ρ₂)·h₁',
      steps: [
        { label: 'Basınç Eşitliğinden Sağ Kol', math: `h₂ = (${fmt(rho1, 0)} / ${fmt(rho2, 0)}) × ${fmt(h1)} = ${fmt(h2)} cm` },
        { label: 'Taban Referans Basıncı', math: `P = ${fmt(rho1, 0)} × ${fmt(g0)} × ${fmt(h1 / 100)} = ${fmt(pRef)} kPa` }
      ]
    };
  }

  if (code === 'FİZ.9.3.3') {
    const f1 = numCtrl(state, 'f1', 400);
    const a1 = numCtrl(state, 'a1', 0.02);
    const a2 = numCtrl(state, 'a2', 0.4);
    const h1 = numCtrl(state, 'h1', 0.25);
    const P = f1 / Math.max(1e-4, a1);
    const f2 = P * a2;
    const h2 = h1 * (a1 / Math.max(1e-4, a2));
    return {
      formula: 'P = F₁ / A₁ = F₂ / A₂   |   F₂ = F₁·(A₂ / A₁)   |   A₁·h₁ = A₂·h₂',
      steps: [
        { label: 'Pascal Basıncı ve Çıkış Kuvveti', math: `P = ${fmt(f1)} / ${fmt(a1)} = ${fmt(P / 1000)} kPa  ⇒  F₂ = ${fmt(f1)} × (${fmt(a2)}/${fmt(a1)}) = ${fmt(f2, 0)} N` },
        { label: 'Hacim ve İş Korunumu', math: `h₂ = ${fmt(h1)} × (${fmt(a1)}/${fmt(a2)}) = ${fmt(h2 * 100)} cm  |  W = F₁·h₁ = ${fmt(f1 * h1)} J` }
      ]
    };
  }

  if (code === 'FİZ.9.3.4' || code === 'FİZ.9.3.4-manometre') {
    if (code === 'FİZ.9.3.4-manometre') {
      const pGas = numCtrl(state, 'pGas', 120);
      const pAtm = numCtrl(state, 'pAtm', 101);
      const rho = state?.fluid === 'water' ? 1000 : 13600;
      const dP = state?.mode === 'closed' ? pGas : pGas - pAtm;
      const dh = (dP * 1000) / (rho * g0);
      return {
        formula: state?.mode === 'closed' ? 'P_gaz = ρ·g·Δh' : 'P_gaz − P_0 = ρ·g·Δh   ⇒   Δh = ΔP / (ρ·g)',
        steps: [
          { label: 'Basınç Farkı', math: state?.mode === 'closed' ? `ΔP = P_gaz = ${fmt(pGas)} kPa` : `ΔP = ${fmt(pGas)} − ${fmt(pAtm)} = ${fmt(dP)} kPa` },
          { label: 'Sıvı Sütunu Farkı', math: `Δh = ${fmt(dP * 1000, 0)} / (${fmt(rho, 0)}×${fmt(g0)}) = ${fmt(dh * 100)} cm` }
        ]
      };
    }
    const alt = numCtrl(state, 'altitude', 0);
    const rho = numCtrl(state, 'fluidRho', 13600);
    const pAtm = 101325 * Math.pow(Math.max(0.1, 1 - 2.25577e-5 * alt), 5.25588);
    const hVert = pAtm / (rho * g0);
    return {
      formula: 'P_0 = ρ·g·h_dikey   ⇒   h_dikey = P_0 / (ρ·g)',
      steps: [
        { label: 'Rakıma Bağlı Açık Hava Basıncı', math: `h_rakım = ${fmt(alt, 0)} m  ⇒  P₀ ≈ ${fmt(pAtm / 1000)} kPa` },
        { label: 'Dikey Sıvı Yüksekliği (Eğimden Bağımsız)', math: `h = ${fmt(pAtm, 0)} / (${fmt(rho, 0)}×${fmt(g0)}) = ${fmt(hVert * 100)} cm` }
      ]
    };
  }

  if (code.startsWith('FİZ.9.3.5') || code === 'FİZ.9.3.6') {
    if (code === 'FİZ.9.3.6') {
      const rhoL = numCtrl(state, 'rhoL', 1000);
      const depth = numCtrl(state, 'depth', 0.8);
      const blockH = numCtrl(state, 'blockH', 0.8);
      const area = numCtrl(state, 'area', 0.5);
      const fTop = rhoL * g0 * depth * area;
      const fBot = rhoL * g0 * (depth + blockH) * area;
      return {
        formula: 'F_k = F_alt − F_üst = ρ_sıvı·g·(h_alt − h_üst)·A = ρ_sıvı·V_batan·g',
        steps: [
          { label: 'Üst ve Alt Yüzey Basınç Kuvvetleri', math: `F_üst = ${fmt(fTop / 1000)} kN  |  F_alt = ${fmt(fBot / 1000)} kN` },
          { label: 'Kaldırma Kuvveti', math: `F_k = ${fmt(fBot / 1000)} − ${fmt(fTop / 1000)} = ${fmt((fBot - fTop) / 1000)} kN` }
        ]
      };
    }
    const volL = numCtrl(state, 'volL', 2);
    const rhoObj = numCtrl(state, 'rhoObj', 1600);
    const rhoFluid = numCtrl(state, 'rhoFluid', 1000);
    const V = volL / 1000;
    const G = rhoObj * V * g0;
    const vSub = rhoObj < rhoFluid ? V * (rhoObj / rhoFluid) : V;
    const Fk = rhoFluid * vSub * g0;
    return {
      formula: 'G = ρ_cisim·V·g   |   F_k = ρ_sıvı·V_batan·g',
      steps: [
        { label: 'Cisim Ağırlığı', math: `G = ${fmt(rhoObj, 0)} × ${fmt(V, 4)} × ${fmt(g0)} = ${fmt(G)} N` },
        { label: 'Arşimet Kaldırma Kuvveti', math: `F_k = ${fmt(rhoFluid, 0)} × ${fmt(vSub, 4)} × ${fmt(g0)} = ${fmt(Fk)} N` }
      ]
    };
  }

  if (code === 'FİZ.9.3.7' || code === 'FİZ.9.3.7-kanat') {
    if (code === 'FİZ.9.3.7-kanat') {
      const isRoof = state?.scene === 'roof';
      const vAir = numCtrl(state, 'vAir', 42);
      const rho = numCtrl(state, 'rhoAir', 1.2);
      const camber = numCtrl(state, 'camber', 8);
      const area = isRoof ? 10.0 : 12.0;
      const vTop = isRoof
        ? vAir * (1 + 0.014 * camber)
        : vAir * (1 + 0.022 * camber);
      const vBot = isRoof ? 0 : vAir * (1 - 0.008 * camber);
      const dP = 0.5 * rho * (vTop * vTop - vBot * vBot);
      const fLiftKN = (dP * area) / 1000;
      return {
        formula: isRoof
          ? 'P_iç − P_üst = ½·ρ·(v_üst² − 0²)   |   F_kaldırma = ΔP·A (A = 10 m²)'
          : 'P_alt − P_üst = ½·ρ·(v_üst² − v_alt²)   |   F_kaldırma = ΔP·A (A = 12 m²)',
        note: isRoof
          ? 'Fırtınada çatı sahnesinde evin içindeki durgun havanın hızı v_alt = 0 m/s alınır.'
          : undefined,
        steps: [
          { label: 'Yüzey Hava Hızları', math: `v_üst = ${fmt(vTop, 1)} m/s  |  v_alt = ${fmt(vBot, 1)} m/s` },
          { label: 'Bernoulli Basınç Farkı ve Kaldırma Kuvveti', math: `ΔP = ½ × ${fmt(rho)} × (${fmt(vTop, 1)}² − ${fmt(vBot, 1)}²) = ${fmt(dP, 0)} Pa  ⇒  F = ${fmt(fLiftKN)} kN` }
        ]
      };
    }
    const d1 = 0.2;
    const d2 = numCtrl(state, 'd2', 0.11);
    const v1 = numCtrl(state, 'v1', 1.5);
    const p1 = numCtrl(state, 'p1kPa', 165);
    const v2 = v1 * Math.pow(d1 / Math.max(0.01, d2), 2);
    const dPkPa = (0.5 * 1000 * (v2 * v2 - v1 * v1)) / 1000;
    const p2 = p1 - dPkPa;
    return {
      formula: 'A₁·v₁ = A₂·v₂   |   P₁ + ½·ρ·v₁² = P₂ + ½·ρ·v₂²',
      steps: [
        { label: 'Süreklilik Denkleminden Darboğaz Hızı', math: `v₂ = ${fmt(v1)} × (${fmt(d1)}/${fmt(d2)})² = ${fmt(v2)} m/s` },
        { label: 'Bernoulli Basınç Düşüşü', math: `ΔP = ½×1000×(${fmt(v2)}² − ${fmt(v1)}²) = ${fmt(dPkPa)} kPa  ⇒  P₂ = ${fmt(p2)} kPa` }
      ]
    };
  }

  // --- 9.4.*: Isı, Öz Isı, Hal Değişimi, Kalorimetre, İletim ---
  if (code === 'FİZ.9.4.1') {
    const qKJ = numCtrl(state, 'qKJ', 80);
    const mA = numCtrl(state, 'mA', 1);
    const mB = numCtrl(state, 'mB', 2.5);
    const cB = numCtrl(state, 'cB', 4184);
    const { heatKJ, tA, tB } = liquidHeating({ qKJ, mA, mB, cB });
    const heatJ = heatKJ * 1000;
    return {
      formula: 'Q = m·c·ΔT   ⇒   ΔT = Q / (m·c)',
      note: heatKJ < qKJ ? 'Örneklerden biri sıvı modelinin sıcaklık sınırına ulaştığında ısı aktarımı durur.' : undefined,
      steps: [
        { label: 'Kap A (Su, c = 4184 J/kg·K)', math: `ΔT_A = ${fmt(heatJ, 0)} / (${fmt(mA)}×4184) = ${fmt(tA - 20)} °C` },
        { label: 'Kap B', math: `ΔT_B = ${fmt(heatJ, 0)} / (${fmt(mB)}×${fmt(cB, 0)}) = ${fmt(tB - 20)} °C` }
      ]
    };
  }

  if (code === 'FİZ.9.4.2') {
    const P = numCtrl(state, 'power', 400);
    const m = numCtrl(state, 'mass', 1);
    const timeS = numCtrl(state, 'timeS', 60);
    const Q = P * timeS;
    const dTSu = Q / (m * 4184);
    const dTCu = Q / (m * 385);
    return {
      formula: 'Q = P·t   |   ΔT = Q / (m·c)   |   C = m·c',
      steps: [
        { label: 'Aktarılan Isı Enerjisi', math: `Q = ${fmt(P, 0)} × ${fmt(timeS, 1)} = ${fmt(Q / 1000)} kJ` },
        { label: 'Öz Isı Karşılaştırması', math: `Su: ΔT = ${fmt(dTSu)} °C (c=4184)  |  Bakır: ΔT = ${fmt(dTCu)} °C (c=385)` }
      ]
    };
  }

  if (code === 'FİZ.9.4.3') {
    const m = numCtrl(state, 'mass', 0.5);
    const qKJ = numCtrl(state, 'qKJ', 200);
    const qMelt = m * 334;
    const qBoil = m * 2260;
    return {
      formula: 'Q_sıcaklık = m·c·ΔT   |   Q_erime = m·L_e   |   Q_buharlaşma = m·L_b',
      note: 'Hâl değişimi sırasında verilen ısı sıcaklığı değil, moleküller arası potansiyel enerjiyi artırır.',
      steps: [
        { label: 'Buzun Tamamen Erimesi İçin Gerekli Isı', math: `Q_e = ${fmt(m)} × 334 = ${fmt(qMelt)} kJ` },
        { label: 'Suyun Tamamen Buharlaşması İçin', math: `Q_b = ${fmt(m)} × 2260 = ${fmt(qBoil)} kJ  |  Anlık Q = ${fmt(qKJ)} kJ` }
      ]
    };
  }

  if (code === 'FİZ.9.4.4' || code === 'FİZ.9.4.4-buzsu') {
    if (code === 'FİZ.9.4.4-buzsu') {
      const mw = numCtrl(state, 'mWater', 0.8);
      const tw = numCtrl(state, 'tWater', 40);
      const mi = numCtrl(state, 'mIce', 0.3);
      const ti = numCtrl(state, 'tIce', -10);
      const qHotMax = mw * 4.184 * tw;
      const qIceZero = mi * 2.1 * Math.abs(ti);
      const qMeltAll = mi * 334;
      return {
        formula: 'Q_verilen = Q_alınan   |   m_su·c_su·(T_su − T_d) = m_buz·c_buz·|T_buz| + m_buz·L_e + m_buz·c_su·T_d',
        steps: [
          { label: 'Suyun 0°C’ye Kadar Verebileceği Isı', math: `Q_su = ${fmt(mw)}×4.184×${fmt(tw)} = ${fmt(qHotMax)} kJ` },
          { label: 'Buzu 0°C’ye Getirme + Eritme Isısı', math: `Q_buz = ${fmt(qIceZero)} + ${fmt(qMeltAll)} = ${fmt(qIceZero + qMeltAll)} kJ` }
        ]
      };
    }
    const m1 = numCtrl(state, 'm1', 1);
    const t1 = numCtrl(state, 't1', 85);
    const m2 = numCtrl(state, 'm2', 2);
    const t2 = numCtrl(state, 't2', 20);
    const c1 = numCtrl(state, 'c1', 4184);
    const c2 = 4184;
    const td = (m1 * c1 * t1 + m2 * c2 * t2) / Math.max(1e-6, m1 * c1 + m2 * c2);
    return {
      formula: 'm₁·c₁·(T₁ − T_d) = m₂·c₂·(T_d − T₂)   ⇒   T_d = (m₁c₁T₁ + m₂c₂T₂)/(m₁c₁ + m₂c₂)',
      steps: [
        { label: 'Isıl Denge Sıcaklığı', math: `T_d = (${fmt(m1)}×${fmt(c1, 0)}×${fmt(t1)} + ${fmt(m2)}×4184×${fmt(t2)}) / (${fmt(m1 * c1 + m2 * c2, 0)}) = ${fmt(td, 1)} °C` }
      ]
    };
  }

  if (code === 'FİZ.9.4.5') {
    const modeIdx = Math.max(0, Math.min(2, Math.round(numCtrl(state, 'modeIdx', 0))));
    const tHot = numCtrl(state, 'tHot', 600);
    const T0 = 300;
    const dT = Math.max(0, tHot - T0);
    if (modeIdx === 0) {
      const k = numCtrl(state, 'kMat', 401);
      const A = 0.01;
      const L = Math.max(1e-4, numCtrl(state, 'length', 0.5));
      const P = (k * A * dT) / L;
      const Rth = L / Math.max(1e-6, k * A);
      return {
        formula: 'ΔQ / Δt = k·A·ΔT / L   (Fourier Yasası · A = 0.01 m², T₀ = 300 K)',
        steps: [
          { label: 'İletimle Isı Aktarım Gücü', math: `P = (${fmt(k, 0)} × 0.01 × (${fmt(tHot, 0)} − 300)) / ${fmt(L)} = ${fmt(P, 1)} W` },
          { label: 'Isıl Direnç', math: `R_ısıl = ${fmt(L)} / (${fmt(k, 0)} × 0.01) = ${fmt(Rth, 3)} K/W` }
        ]
      };
    }
    if (modeIdx === 1) {
      const h = 25;
      const A = 0.05;
      const P = h * A * dT;
      return {
        formula: 'P = h·A·(T_s − T₀)   (Newton Taşınım Yasası · h = 25 W/m²·K, A = 0.05 m²)',
        note: 'Konveksiyonda ısınan akışkanın özkütlesi azalarak yükselir ve maddenin toplu hareketiyle ısı taşınır.',
        steps: [
          { label: 'Sıcaklık Farkı', math: `ΔT = ${fmt(tHot, 0)} − 300 = ${fmt(dT, 0)} K` },
          { label: 'Konveksiyonla Net Aktarım Gücü', math: `P = 25 × 0.05 × ${fmt(dT, 0)} = ${fmt(P, 1)} W` }
        ]
      };
    }
    const eps = 0.85;
    const sigma = 5.670374419e-8;
    const A = 0.05;
    const P = eps * sigma * A * (Math.pow(tHot, 4) - Math.pow(T0, 4));
    return {
      formula: 'P = ε·σ·A·(T_s⁴ − T₀⁴)   (Stefan–Boltzmann · ε = 0.85, A = 0.05 m²)',
      note: 'Işıma (radyasyon) elektromanyetik dalgalarla gerçekleşir; maddesel ortam olmadan boşlukta da yayılır.',
      steps: [
        { label: 'Dördüncü Kuvvet Farkı', math: `T_s⁴ − T₀⁴ = (${fmt(tHot, 0)})⁴ − 300⁴` },
        { label: 'Net Işıma Gücü (σ = 5.67×10⁻⁸ W/m²·K⁴)', math: `P = 0.85 × 5.67×10⁻⁸ × 0.05 × (${fmt(tHot, 0)}⁴ − 300⁴) = ${fmt(P, 1)} W` }
      ]
    };
  }

  if (code === 'FİZ.9.4.6') {
    const k = numCtrl(state, 'kMat', 0.72);
    const A = numCtrl(state, 'area', 2);
    const d = numCtrl(state, 'thickCm', 10) / 100;
    const tH = numCtrl(state, 'tHot', 60);
    const tC = numCtrl(state, 'tCold', 0);
    const dT = Math.abs(tH - tC);
    const P = (k * A * dT) / Math.max(1e-4, d);
    return {
      formula: 'ΔQ / Δt = k·A·ΔT / d   |   R_ısıl = d / (k·A)',
      steps: [
        { label: 'Isı İletim Hızı (Fourier Yasası)', math: `P = (${fmt(k)} × ${fmt(A)} × ${fmt(dT)}) / ${fmt(d)} = ${fmt(P, 1)} W` },
        { label: 'Isıl Direnç', math: `R_ısıl = ${fmt(d)} / (${fmt(k)} × ${fmt(A)}) = ${fmt(d / Math.max(1e-6, k * A), 3)} K/W` }
      ]
    };
  }

  // --- 10.2.* & 12.1.* & 12.2.*: İş, Güç, Enerji, Hooke, Tork, Momentum ---
  if (code === 'FİZ.10.2.1') {
    const F = numCtrl(state, 'F', 60);
    const theta = numCtrl(state, 'theta', 30);
    const m = numCtrl(state, 'm', 12);
    const mu = numCtrl(state, 'mu', 0.25);
    const { Fx, N, friction, isSliding, fNet } = workbenchForces({ F, theta, m, mu, v: numCtrl(state, 'v') });
    return {
      formula: 'F_x = F·cosθ   |   N = max(0, m·g − F·sinθ)   |   F_net = F_x + f_sürtünme',
      steps: [
        { label: 'Yatay Çekme ve Normal Kuvvet', math: `F_x = ${fmt(F)}·cos${fmt(theta)}° = ${fmt(Fx)} N  |  N = ${fmt(N)} N` },
        { label: isSliding ? 'Kinetik Sürtünme ve Net Kuvvet' : 'Statik Sürtünme ve Net Kuvvet', math: `F_net = ${fmt(Fx)} + (${fmt(friction)}) = ${fmt(fNet)} N` }
      ]
    };
  }

  if (code === 'FİZ.10.2.2') {
    const m = numCtrl(state, 'm', 500);
    const h = numCtrl(state, 'h', 20);
    const P = numCtrl(state, 'P', 10000);
    const W = m * g0 * h;
    const tLift = W / Math.max(1, P);
    const vLift = P / Math.max(1, m * g0);
    return {
      formula: 'W = m·g·h   |   P = W / t = F·v',
      steps: [
        { label: 'Yapılan Toplam İş', math: `W = ${fmt(m, 0)} × ${fmt(g0)} × ${fmt(h)} = ${fmt(W / 1000)} kJ` },
        { label: 'Çıkış Süresi ve Kaldırma Hızı', math: `t = ${fmt(W, 0)} / ${fmt(P, 0)} = ${fmt(tLift)} s  |  v = ${fmt(vLift)} m/s` }
      ]
    };
  }

  if (code === 'FİZ.10.2.4' || code === 'FİZ.12.2.5') {
    const h0 = numCtrl(state, 'h0', 2.4);
    const m = numCtrl(state, 'm', 2);
    const E0 = m * g0 * h0;
    const vBottom = Math.sqrt(2 * g0 * h0);
    return {
      formula: 'E_p = m·g·h   |   E_k = ½·m·v²   |   E_mek = E_p + E_k (Sürtünmesizde sabit)',
      steps: [
        { label: 'Başlangıç Potansiyel Enerjisi', math: `E_p0 = ${fmt(m)} × ${fmt(g0)} × ${fmt(h0)} = ${fmt(E0)} J` },
        { label: 'En Alt Nokta İdeal Sürati (μ = 0)', math: `v_max = √(2 × ${fmt(g0)} × ${fmt(h0)}) = ${fmt(vBottom)} m/s` }
      ]
    };
  }

  if (code === 'FİZ.12.2.1') {
    const k = HOOK_K[state?.yay] || 20;
    const m = numCtrl(state, 'kutle', 1);
    const cekme = numCtrl(state, 'cekme', 0);
    const Ftot = m * g0 + cekme;
    const x = Ftot / k;
    return {
      formula: 'F = k·x (Hooke Yasası)   |   F_top = m·g + F_çekme   ⇒   x = F_top / k',
      steps: [
        { label: 'Yaya Etkiyen Toplam Kuvvet', math: `F_top = ${fmt(m)}×${fmt(g0)} + ${fmt(cekme)} = ${fmt(Ftot)} N` },
        { label: 'Denge Uzanımı', math: `x = ${fmt(Ftot)} / ${fmt(k)} = ${fmt(x, 3)} m` }
      ]
    };
  }

  if (code === 'FİZ.12.2.3') {
    const k = numCtrl(state, 'k', 120);
    const x0 = numCtrl(state, 'x0', 0.4);
    const m = numCtrl(state, 'm', 1.5);
    const Fmax = k * x0;
    const Ees = 0.5 * k * x0 * x0;
    const vExit = Math.sqrt((2 * Ees) / Math.max(0.05, m));
    return {
      formula: 'F_max = k·x₀   |   E_es = ½·k·x₀²   |   ½·k·x₀² = ½·m·v² ⇒ v = x₀·√(k/m)',
      steps: [
        { label: 'Maksimum Yay Kuvveti ve Esneklik Enerjisi', math: `F_max = ${fmt(k)}×${fmt(x0)} = ${fmt(Fmax)} N  |  E_es = ½×${fmt(k)}×(${fmt(x0)})² = ${fmt(Ees)} J` },
        { label: 'Ayrılma Hızı (Enerji Dönüşümü)', math: `v = ${fmt(x0)} × √(${fmt(k)} / ${fmt(m)}) = ${fmt(vExit)} m/s` }
      ]
    };
  }

  if (code === 'FİZ.12.2.4') {
    const v0 = numCtrl(state, 'v0', 8);
    const muK = numCtrl(state, 'muK', 0.3);
    const m = numCtrl(state, 'm', 4);
    const fk = muK * m * g0;
    const Ek0 = 0.5 * m * v0 * v0;
    const d = Ek0 / Math.max(1e-4, fk);
    return {
      formula: 'f_k = μ_k·m·g   |   W_s = −f_k·d = −½·m·v₀²   ⇒   d = v₀² / (2·μ_k·g)',
      steps: [
        { label: 'Kinetik Sürtünme ve İlk Kinetik Enerji', math: `f_k = ${fmt(muK)}×${fmt(m)}×${fmt(g0)} = ${fmt(fk)} N  |  E_k0 = ½×${fmt(m)}×(${fmt(v0)})² = ${fmt(Ek0)} J` },
        { label: 'Durma Mesafesi', math: `d = (${fmt(v0)})² / (2 × ${fmt(muK)} × ${fmt(g0)}) = ${fmt(d)} m` }
      ]
    };
  }

  if (code === 'FİZ.12.1.1') {
    const r1 = numCtrl(state, 'r1', 2);
    const F = numCtrl(state, 'F', 30);
    const theta = numCtrl(state, 'theta', 90);
    const m2 = numCtrl(state, 'm2', 3);
    const r2 = numCtrl(state, 'r2', 2);
    const tau1 = r1 * F * Math.sin(deg2rad(theta));
    const tau2 = r2 * m2 * g0;
    return {
      formula: 'τ = r·F·sinθ   |   Στ = τ₂ − τ₁',
      steps: [
        { label: 'Uygulanan Kuvvet Torku', math: `τ₁ = ${fmt(r1)} × ${fmt(F)} × sin(${fmt(theta)}°) = ${fmt(tau1)} N·m` },
        { label: 'Ağırlık Torku ve Net Tork', math: `τ₂ = ${fmt(r2)} × ${fmt(m2)} × ${fmt(g0)} = ${fmt(tau2)} N·m  ⇒  Στ = ${fmt(tau2 - tau1)} N·m` }
      ]
    };
  }

  if (code === 'FİZ.12.1.3') {
    const m1 = numCtrl(state, 'm1', 2);
    const v1 = numCtrl(state, 'v1i', 4);
    const m2 = numCtrl(state, 'm2', 2);
    const v2 = numCtrl(state, 'v2i', 0);
    const pTot = m1 * v1 + m2 * v2;
    const Ek = 0.5 * m1 * v1 * v1 + 0.5 * m2 * v2 * v2;
    return {
      formula: 'p_top = m₁·v₁ + m₂·v₂ (Korunur)   |   I = F·Δt = Δp',
      steps: [
        { label: 'Toplam İlk Momentum', math: `p_top = ${fmt(m1)}×${fmt(v1)} + ${fmt(m2)}×${fmt(v2)} = ${fmt(pTot)} kg·m/s` },
        { label: 'Başlangıç Kinetik Enerjisi', math: `E_k = ½×${fmt(m1)}×(${fmt(v1)})² + ½×${fmt(m2)}×(${fmt(v2)})² = ${fmt(Ek)} J` }
      ]
    };
  }

  // --- 10.3.*: Elektrik, Ohm Yasası, Devreler ---
  if (code === 'FİZ.10.3.1' || code === 'FİZ.10.3.2' || code === 'FİZ.10.3.3') {
    const V = code === 'FİZ.10.3.1' ? numCtrl(state, 'drive', 6) : numCtrl(state, 'V', 12);
    const R = code === 'FİZ.10.3.1' ? numCtrl(state, 'resistance', 4) : numCtrl(state, 'R', 10);
    const I = V / Math.max(0.01, R);
    const P = V * I;
    return {
      formula: 'V = I·R   ⇒   I = V / R   |   P = V·I = V² / R',
      steps: [
        { label: 'Ohm Yasası ile Akım', math: `I = ${fmt(V)} / ${fmt(R)} = ${fmt(I)} A` },
        { label: 'Elektriksel Güç', math: `P = ${fmt(V)} × ${fmt(I)} = ${fmt(P)} W` }
      ]
    };
  }

  if (code === 'FİZ.10.3.3-direnc') {
    const rho = RESISTIVITY_MAP[state?.material] || 5.6e-8;
    const L = numCtrl(state, 'length', 8);
    const A_mm2 = numCtrl(state, 'area', 0.2);
    const V = numCtrl(state, 'voltage', 12);
    const Rwire = (rho * L) / (A_mm2 * 1e-6);
    return {
      formula: 'R = ρ·(L / A)   |   I = V / R_eş',
      steps: [
        { label: 'Tel Direnci (Pouillet Yasası)', math: `R_tel = (${fmt(rho, 2)}) × (${fmt(L)} / (${fmt(A_mm2)}×10⁻⁶)) = ${fmt(Rwire)} Ω` },
        { label: 'Gerilim İlişkisi', math: `V = ${fmt(V)} V uygulanırken R_tel arttıkça devre akımı azalır.` }
      ]
    };
  }

  if (code === 'FİZ.10.3.4') {
    const conn = String(state?.conn || 'mixed');
    const V = numCtrl(state, 'V', 24);
    const R1 = numCtrl(state, 'R1', 4);
    const R2 = numCtrl(state, 'R2', 6);
    const R3 = numCtrl(state, 'R3', 12);
    let Req = R1 + R2 + R3;
    let eqMath = `R_eş = ${fmt(R1)} + ${fmt(R2)} + ${fmt(R3)} = ${fmt(Req)} Ω`;
    if (conn === 'parallel') {
      const invReq = 1 / R1 + 1 / R2 + 1 / R3;
      Req = 1 / invReq;
      eqMath = `1/R_eş = 1/${fmt(R1)} + 1/${fmt(R2)} + 1/${fmt(R3)} = ${fmt(invReq, 3)} Ω⁻¹  ⇒  R_eş = ${fmt(Req)} Ω`;
    } else if (conn === 'mixed') {
      const rPar = (R2 * R3) / (R2 + R3);
      Req = R1 + rPar;
      eqMath = `R_eş = R₁ + (R₂·R₃)/(R₂+R₃) = ${fmt(R1)} + ${fmt(rPar)} = ${fmt(Req)} Ω`;
    }
    const I = V / Math.max(0.01, Req);
    const P = V * I;
    return {
      formula: 'R_seri = ΣR_i   |   1/R_par = Σ(1/R_i)   |   I_ana = V / R_eş',
      steps: [
        { label: 'Eşdeğer Direnç', math: eqMath },
        { label: 'Ana Kol Akımı ve Toplam Güç', math: `I_ana = ${fmt(V)} / ${fmt(Req)} = ${fmt(I)} A  |  P = ${fmt(V)}×${fmt(I)} = ${fmt(P)} W` }
      ]
    };
  }

  if (code === 'FİZ.10.3.6') {
    const Ifuse = numCtrl(state, 'I_fuse', 16);
    const Ptot = numCtrl(state, 'oven', 0) + numCtrl(state, 'iron', 0) + numCtrl(state, 'kettle', 0);
    const isShort = Number(state?.shortCircuit) === 1;
    const Iload = Ptot / 220;
    const I = Iload + (isShort ? 120 : 0);
    const tripped = I > Ifuse;
    return {
      formula: 'P_top = ΣP_i   |   I_talep = P_top / V (+ I_kısa devre, V = 220 V)',
      note: isShort ? 'Kısa devre arızası etkin: Sıfıra yakın direnç nedeniyle +120 A kısa devre akımı oluşur ve sigorta hattı anında keser.' : undefined,
      steps: [
        {
          label: 'Toplam Güç ve Akım Talebi',
          math: isShort
            ? `P_top = ${fmt(Ptot, 0)} W  ⇒  I_yük = ${fmt(Iload)} A,  I_talep = ${fmt(Iload)} + 120 = ${fmt(I)} A`
            : `P_top = ${fmt(Ptot, 0)} W  ⇒  I = ${fmt(Ptot, 0)} / 220 = ${fmt(I)} A`
        },
        {
          label: 'Sigorta Kontrolü',
          math: `I_talep (${fmt(I)} A) ${tripped ? '>' : '≤'} I_sigorta (${fmt(Ifuse)} A)  ⇒  ${tripped ? (isShort ? 'SİGORTA ATAR (Kısa Devre)' : 'SİGORTA ATAR') : 'GÜVENLİ'}`
        }
      ]
    };
  }

  // --- 11.2.*: Elektrik Alan, Manyetizma, Faraday, Transformatör ---
  if (code === 'FİZ.11.2.1') {
    const q1 = numCtrl(state, 'q1', 4);
    const q2 = numCtrl(state, 'q2', -6);
    const d = numCtrl(state, 'd', 2.4);
    const k = 8.98755e9;
    const F = (k * Math.abs(q1 * 1e-6 * q2 * 1e-6)) / Math.max(1e-4, d * d);
    return {
      formula: 'F = k·|q₁·q₂| / d²   (k = 8.99×10⁹ N·m²/C²)',
      steps: [
        { label: 'Coulomb Kuvveti', math: `F = 8.99×10⁹ × |${fmt(q1)}×10⁻⁶ × ${fmt(q2)}×10⁻⁶| / (${fmt(d)})² = ${fmt(F * 1000)} mN` },
        { label: 'Etkileşim Yönü', math: q1 * q2 < 0 ? 'Zıt işaretli yükler ⇒ Çekme kuvveti' : 'Aynı işaretli yükler ⇒ İtme kuvveti' }
      ]
    };
  }

  if (code === 'FİZ.11.2.5') {
    const I = numCtrl(state, 'I', 12);
    const r = numCtrl(state, 'r', 1.8);
    const B_uT = (2e-7 * Math.abs(I) / Math.max(0.05, r)) * 1e6;
    return {
      formula: 'B = (μ₀·I) / (2π·r)   (μ₀/2π = 2×10⁻⁷ T·m/A)',
      steps: [
        { label: 'Düz Telin Manyetik Alanı', math: `B = (2×10⁻⁷ × ${fmt(Math.abs(I))}) / ${fmt(r)} = ${fmt(B_uT)} μT` }
      ]
    };
  }

  if (code === 'FİZ.11.2.6') {
    const I = numCtrl(state, 'I', 4);
    const N = numCtrl(state, 'N', 400);
    const L = numCtrl(state, 'L', 0.25);
    const mu0 = 4 * Math.PI * 1e-7;
    const B_mT = (mu0 * (N / Math.max(0.01, L)) * I) * 1e3;
    return {
      formula: 'B = μ₀·(N / L)·I   (μ₀ = 4π×10⁻⁷ T·m/A)',
      steps: [
        { label: 'Birim Uzunluk Sarım Sayısı', math: `n = N/L = ${fmt(N, 0)} / ${fmt(L)} = ${fmt(N / L, 0)} sarım/m` },
        { label: 'Bobin İçi Manyetik Alan', math: `B = 4π×10⁻⁷ × ${fmt(N / L, 0)} × ${fmt(I)} = ${fmt(B_mT)} mT` }
      ]
    };
  }

  if (code === 'FİZ.11.2.8') {
    const B = numCtrl(state, 'B', 1);
    const I = numCtrl(state, 'I', 4);
    const L = numCtrl(state, 'L', 0.6);
    const theta = numCtrl(state, 'theta', 90);
    const F = B * I * L * Math.sin(deg2rad(theta));
    return {
      formula: 'F = B·I·L·sinθ',
      steps: [
        { label: 'Tele Etkiyen Manyetik Kuvvet', math: `F = ${fmt(B)} × ${fmt(I)} × ${fmt(L)} × sin(${fmt(theta)}°) = ${fmt(F)} N` }
      ]
    };
  }

  if (code === 'FİZ.11.2.8-paralel') {
    const I1 = numCtrl(state, 'I1', 12);
    const I2 = numCtrl(state, 'I2', 12);
    const dCm = numCtrl(state, 'd', 6);
    const L = numCtrl(state, 'L', 2);
    const dM = dCm / 100;
    const fPerM = (2e-7 * Math.abs(I1 * I2)) / Math.max(0.005, dM);
    return {
      formula: 'F / L = (μ₀·I₁·I₂) / (2π·d)',
      steps: [
        { label: 'Birim Uzunluk Kuvveti', math: `F/L = (2×10⁻⁷ × ${fmt(Math.abs(I1))} × ${fmt(Math.abs(I2))}) / ${fmt(dM)} = ${fmt(fPerM * 1000, 3)} mN/m` },
        { label: 'Toplam Kuvvet', math: `F = ${fmt(fPerM * 1000, 3)} × ${fmt(L)} = ${fmt(fPerM * L * 1000)} mN` }
      ]
    };
  }

  if (code === 'FİZ.11.2.10') {
    const B = numCtrl(state, 'B', 1);
    const A = numCtrl(state, 'A', 0.1);
    const theta = numCtrl(state, 'thetaDeg', 30);
    const phi = B * A * Math.cos(deg2rad(theta));
    return {
      formula: 'Φ = B·A·cosθ',
      steps: [
        { label: 'Manyetik Akı', math: `Φ = ${fmt(B)} × ${fmt(A)} × cos(${fmt(theta)}°) = ${fmt(phi, 4)} Wb (${fmt(phi * 1000, 1)} mWb)` }
      ]
    };
  }

  if (code === 'FİZ.11.2.11' || code === 'FİZ.11.2.11-ray') {
    if (code === 'FİZ.11.2.11-ray') {
      const B = numCtrl(state, 'B', 1);
      const L = numCtrl(state, 'L', 0.6);
      const R = numCtrl(state, 'R', 2);
      const v0 = numCtrl(state, 'v0', 6);
      const isLenz = state?.mode === 'lenz';
      const v = isLenz && Number.isFinite(Number(state?.v)) ? Number(state.v) : v0;
      const eps = B * L * v;
      const I = eps / Math.max(0.05, R);
      const P = eps * I;
      const Flenz = B * I * L;
      return {
        formula: isLenz
          ? 'ε = B·L·v(t)   |   I = ε / R   |   F_Lenz = B·I·L   |   v(t) = v₀·e^(−B²L²t / mR)'
          : 'ε = B·L·v   |   I = ε / R   |   F_Lenz = B·I·L',
        note: isLenz
          ? 'Serbest Bırak (Lenz Freni) modu etkin: Manyetik frenleme kuvveti çubuğu üstel olarak yavaşlatır; hesaplamalar anlık hız v(t) üzerinden yapılır.'
          : undefined,
        steps: [
          { label: isLenz ? `İndüksiyon EMK ve Akımı (Anlık v = ${fmt(v)} m/s)` : 'İndüksiyon EMK ve Akımı', math: `ε = ${fmt(B)}×${fmt(L)}×${fmt(v)} = ${fmt(eps)} V  ⇒  I = ${fmt(eps)}/${fmt(R)} = ${fmt(I)} A` },
          { label: 'Lamba Gücü ve Lenz Fren Kuvveti', math: `P = ${fmt(P)} W  |  F_Lenz = ${fmt(B)}×${fmt(I)}×${fmt(L)} = ${fmt(Flenz)} N` }
        ]
      };
    }
    const vMag = numCtrl(state, 'vMag', 2);
    const N = numCtrl(state, 'N', 200);
    const B0 = numCtrl(state, 'B0', 0.5);
    return {
      formula: 'ε = −N · (ΔΦ / Δt)   (Faraday–Lenz Yasası)',
      note: 'Eksi işareti (Lenz Yasası), indüklenen akımın kendisini oluşturan akı değişimine karşı koyduğunu gösterir.',
      steps: [
        { label: 'Parametre Etkisi', math: `N = ${fmt(N, 0)} sarım, B₀ = ${fmt(B0)} T, v = ${fmt(vMag)} m/s ⇒ Hız ve sarım arttıkça |ε| doğrusal artar.` }
      ]
    };
  }

  if (code === 'FİZ.11.2.12') {
    const f = numCtrl(state, 'freq', 1.5);
    const B = numCtrl(state, 'B', 0.5);
    const N = numCtrl(state, 'N', 100);
    const omega = 2 * Math.PI * f;
    const A = 0.025;
    const epsMax = N * B * A * omega;
    const epsRms = epsMax / Math.SQRT2;
    return {
      formula: 'ω = 2π·f   |   ε_max = N·B·A·ω   |   ε_etkin = ε_max / √2',
      steps: [
        { label: 'Açısal Hız', math: `ω = 2π × ${fmt(f)} = ${fmt(omega)} rad/s` },
        { label: 'Tepe ve Etkin Gerilim', math: `ε_max = ${fmt(epsMax)} V  ⇒  ε_etkin = ${fmt(epsMax)} / √2 = ${fmt(epsRms)} V` }
      ]
    };
  }

  if (code === 'FİZ.11.2.13' || code === 'FİZ.11.2.13-iletim') {
    if (code === 'FİZ.11.2.13-iletim') {
      const P_MW = numCtrl(state, 'P_plant', 50);
      const ratio = numCtrl(state, 'ratio', 15);
      const Rline = numCtrl(state, 'R_line', 10);
      const Vline_kV = 10 * ratio;
      const Iline = (P_MW * 1e6) / (Vline_kV * 1e3);
      const Ploss_MW = (Iline * Iline * Rline) / 1e6;
      const eff = Math.max(0, (1 - Ploss_MW / P_MW) * 100);
      return {
        formula: 'I_hat = P / V_hat   |   P_kayıp = I_hat²·R_hat   |   η = (1 − P_kayıp/P) × 100',
        steps: [
          { label: 'Yükseltilen Gerilim ve Hat Akımı', math: `V_hat = ${fmt(Vline_kV, 0)} kV  ⇒  I_hat = ${fmt(P_MW)} MW / ${fmt(Vline_kV, 0)} kV = ${fmt(Iline, 0)} A` },
          { label: 'Isıl Kayıp ve Verim', math: `P_kayıp = (${fmt(Iline, 0)})² × ${fmt(Rline)} = ${fmt(Ploss_MW)} MW  ⇒  η = %${fmt(eff, 1)}` }
        ]
      };
    }
    const Vp = numCtrl(state, 'Vp', 120);
    const Np = numCtrl(state, 'Np', 200);
    const Ns = numCtrl(state, 'Ns', 400);
    const RL = numCtrl(state, 'RL', 60);
    const Vs = Vp * (Ns / Math.max(1, Np));
    const Is = Vs / Math.max(0.1, RL);
    const Ip = Is * (Ns / Math.max(1, Np));
    return {
      formula: 'V_s / V_p = N_s / N_p = I_p / I_s   |   P_p = P_s (İdeal)',
      steps: [
        { label: 'İkincil Gerilim', math: `V_s = ${fmt(Vp)} × (${fmt(Ns, 0)} / ${fmt(Np, 0)}) = ${fmt(Vs)} V` },
        { label: 'İkincil ve Birincil Akımlar', math: `I_s = ${fmt(Vs)} / ${fmt(RL)} = ${fmt(Is)} A  ⇒  I_p = ${fmt(Is)} × (${fmt(Ns, 0)}/${fmt(Np, 0)}) = ${fmt(Ip)} A` }
      ]
    };
  }

  // --- 10.4.* & 12.3.1-4: Dalgalar (Özellikle v = sabit, λ = v / f!) ---
  if (code === 'FİZ.10.4.1') {
    const L = numCtrl(state, 'L', 1.5);
    const m = numCtrl(state, 'm', 1.5);
    const k = numCtrl(state, 'k', 15);
    const Tp = 2 * Math.PI * Math.sqrt(L / g0);
    const Ts = 2 * Math.PI * Math.sqrt(m / Math.max(0.1, k));
    return {
      formula: 'T_sarkaç = 2π·√(L / g)   |   T_yay = 2π·√(m / k)',
      steps: [
        { label: 'Basit Sarkaç Periyodu (Kütleden Bağımsız)', math: `T_sarkaç = 2π × √(${fmt(L)} / ${fmt(g0)}) = ${fmt(Tp)} s` },
        { label: 'Yay Sarkacı Periyodu (Yer Çekiminden Bağımsız)', math: `T_yay = 2π × √(${fmt(m)} / ${fmt(k)}) = ${fmt(Ts)} s` }
      ]
    };
  }

  if (code === 'FİZ.10.4.2' || code === 'FİZ.10.4.3') {
    if (code === 'FİZ.10.4.3' && state?.medium === 'vacuum') {
      return {
        formula: 'Mekanik Dalga (Ses): Boşlukta yayılmaz   |   EM Dalga (Işık): c ≈ 3×10⁸ m/s',
        note: 'Vakum ortamında maddesel ortam bulunmadığından mekanik dalga olan ses alıcıya ulaşamaz; elektromanyetik dalga olan ışık boşlukta yayılır.',
        steps: [
          { label: 'Ses Dalgası (Mekanik)', math: 'Maddesel ortam yok ⇒ Ses yayılmaz (v_ses = 0, alıcıda sinyal yok)' },
          { label: 'Işık Dalgası (Elektromanyetik)', math: 'Boşlukta yayılır ⇒ c ≈ 3.00×10⁸ m/s' }
        ]
      };
    }
    if (code === 'FİZ.10.4.3' && state?.medium === 'air') {
      return {
        formula: 'Havada Ses (Mekanik): v ≈ 343 m/s   |   Havada Işık (EM): c ≈ 3×10⁸ m/s',
        note: 'Hava ortamında hem mekanik (ses) hem elektromanyetik (ışık) dalgalar yayılır; ışık sesten çok daha hızlı ulaşır.',
        steps: [
          { label: 'Ses ve Işık Süratleri', math: 'v_ses ≈ 343 m/s (Boyuna mekanik)  |  c ≈ 3.00×10⁸ m/s (Enine EM)' }
        ]
      };
    }
    if (code === 'FİZ.10.4.3' && state?.medium === 'waterSurface') {
      return {
        formula: 'Su Yüzeyi Dalgası = Enine (Düşey) + Boyuna (Yatay) Titreşim',
        note: 'Su yüzeyi dalgasındaki tanecikler hem yatay hem düşey doğrultuda salınarak yaklaşık dairesel yörünge çizer.',
        steps: [
          { label: 'Tanecik Hareketi', math: 'Yüzey taneciği enerjiyi iletirken ortalama konumunda kalır.' }
        ]
      };
    }
    const f = numCtrl(state, 'f', 1.5);
    const v = numCtrl(state, 'v', 6);
    const lam = v / Math.max(0.05, f);
    const T = 1 / Math.max(0.05, f);
    return {
      formula: 'v = sabit (ortam değişmedikçe)   |   λ = v / f   |   T = 1 / f',
      note: 'Dalganın hızı (v) yalnızca ortama bağlıdır; frekans (f) artırıldığında hız değişmez, dalga boyu (λ) azalır.',
      steps: [
        { label: 'Dalga Boyu', math: `λ = v / f = ${fmt(v)} / ${fmt(f)} = ${fmt(lam)} m` },
        { label: 'Periyot', math: `T = 1 / f = 1 / ${fmt(f)} = ${fmt(T)} s` }
      ]
    };
  }

  if (code === 'FİZ.10.4.4') {
    const F = numCtrl(state, 'F', 36);
    const mu1 = numCtrl(state, 'mu1', 0.25);
    const v1 = Math.sqrt(F / Math.max(0.01, mu1));
    const isFree = state?.scenario === 'free';
    return {
      formula: 'v = √(F / μ)   (Gergin telde sürat yalnızca germe kuvvetine ve birim boy kütlesine bağlıdır)',
      steps: [
        { label: 'Teldeki Yayılma Sürati', math: `v = √(${fmt(F)} / ${fmt(mu1)}) = ${fmt(v1)} m/s` },
        { label: isFree ? 'Serbest Uçta Yansıma' : 'Sabit Uçta Yansıma', math: isFree ? 'r = +1 ⇒ Yansıyan atma baş yukarı (ters dönmeden) geri döner' : 'r = −1 ⇒ Yansıyan atma baş aşağı (ters dönerek) geri döner' }
      ]
    };
  }

  if (code === 'FİZ.10.4.5') {
    const h1 = numCtrl(state, 'h1', 0.36);
    const h2 = numCtrl(state, 'h2', 0.09);
    const f = numCtrl(state, 'f', 1);
    const theta1 = numCtrl(state, 'theta1', 35);
    const v1 = Math.sqrt(g0 * h1);
    const lam1 = v1 / Math.max(0.1, f);
    if (state?.scenario === 'reflection') {
      return {
        formula: 'θ_yansıma = θ_gelme   |   v = √(g·h)   |   λ = v / f',
        note: 'Düz engelden yansımada ortam derinliği değişmediğinden dalganın sürati (v), frekansı (f) ve dalga boyu (λ) sabit kalır.',
        steps: [
          { label: 'Yansıma Yasası', math: `θ_yansıma = θ_gelme = ${fmt(theta1, 1)}°` },
          { label: 'Ortam Sürati ve Dalga Boyu', math: `v = √(${fmt(g0)}×${fmt(h1)}) = ${fmt(v1)} m/s  |  λ = ${fmt(v1)}/${fmt(f)} = ${fmt(lam1)} m` }
        ]
      };
    }
    const v2 = Math.sqrt(g0 * h2);
    const lam2 = v2 / Math.max(0.1, f);
    const sin2 = (v2 / Math.max(1e-4, v1)) * Math.sin(deg2rad(theta1));
    const theta2 = Math.abs(sin2) <= 1 ? (Math.asin(sin2) * 180) / Math.PI : NaN;
    return {
      formula: 'v = √(g·h)   |   λ = v / f (f sabit)   |   sinθ₁ / sinθ₂ = v₁ / v₂ = λ₁ / λ₂',
      note: 'Su dalgası ortam değiştirirken frekans (f) sabit kalır; derinlik değiştikçe v ve λ orantılı değişir.',
      steps: [
        { label: 'Ortam Hızları ve Dalga Boyları', math: `v₁ = ${fmt(v1)} m/s (λ₁=${fmt(lam1)} m)  |  v₂ = ${fmt(v2)} m/s (λ₂=${fmt(lam2)} m)` },
        { label: 'Kırılma Açısı', math: Number.isFinite(theta2) ? `sinθ₂ = (${fmt(v2)}/${fmt(v1)})·sin(${fmt(theta1)}°) ⇒ θ₂ = ${fmt(theta2, 1)}°` : 'Tam yansıma oluşur' }
      ]
    };
  }

  if (code === 'FİZ.10.4.7') {
    const dist = numCtrl(state, 'dist', 90);
    const depth = numCtrl(state, 'depth', 15);
    const vP = numCtrl(state, 'vP', 6.5);
    const vS = numCtrl(state, 'vS', 3.6);
    const dHip = Math.hypot(dist, depth);
    const tP = dHip / Math.max(0.1, vP);
    const tS = dHip / Math.max(0.1, vS);
    return {
      formula: 'd = √(x² + h²)   |   t_P = d / v_P   |   t_S = d / v_S   |   Δt = t_S − t_P',
      steps: [
        { label: 'Odak Uzaklığı', math: `d = √(${fmt(dist)}² + ${fmt(depth)}²) = ${fmt(dHip)} km` },
        { label: 'P ve S Varış Farkı', math: `t_P = ${fmt(tP)} s,  t_S = ${fmt(tS)} s  ⇒  Δt = ${fmt(tS - tP)} s` }
      ]
    };
  }

  if (code === 'FİZ.12.3.1') {
    const w = numCtrl(state, 'w', 1.2);
    const v = numCtrl(state, 'v', 2.8);
    const f = numCtrl(state, 'freq', 2);
    const lam = numCtrl(state, 'lambda', v / f);
    const speed = lam * f;
    const ratio = lam / Math.max(0.05, w);
    const pattern = ratio >= 1 ? 'Çok belirgin kırınım' : ratio >= 0.5 ? 'Orta düzey kırınım' : 'Zayıf kırınım';
    return {
      formula: 'λ = v / f   |   λ / w büyüdükçe kırınım belirginleşir',
      note: 'Su derinliği sabitken dalga sürati (v) sabittir; f azaltılırsa λ = v/f büyür ve kırınım belirginleşir.',
      steps: [
        { label: 'Dalga Boyu', math: `λ = v / f = ${fmt(speed)} / ${fmt(f)} = ${fmt(lam)} cm` },
        { label: 'Kırınım Oranı', math: `λ / w = ${fmt(lam)} / ${fmt(w)} = ${fmt(ratio)}  ⇒  ${pattern}` }
      ]
    };
  }

  if (code === 'FİZ.12.3.2') {
    const v = numCtrl(state, 'v', 2.2);
    const f = numCtrl(state, 'freq', 2.2);
    const d = numCtrl(state, 'd', 3.6);
    const px = numCtrl(state, 'px', 1.2);
    const py = numCtrl(state, 'py', 2);
    const dy = py - (-1.1);
    const lam = v / Math.max(0.1, f);
    const r1 = Math.hypot(px + d / 2, dy);
    const r2 = Math.hypot(px - d / 2, dy);
    const ds = Math.abs(r1 - r2);
    const ratio = ds / lam;
    return {
      formula: 'v = sabit   |   λ = v / f   |   Δs = |r₁ − r₂|   (Katar: n·λ, Düğüm: (n−½)·λ)',
      note: 'Derinlik sabit olduğundan v = sabit; kaynak frekansı değiştiğinde λ = v/f değişir ve girişim çizgi sayısı değişir.',
      steps: [
        { label: 'Dalga Boyu (v sabit)', math: `λ = v / f = ${fmt(v)} / ${fmt(f)} = ${fmt(lam)} cm` },
        { label: 'Yol Farkı ve Girişim Katı', math: `Δs = |${fmt(r1)} − ${fmt(r2)}| = ${fmt(ds)} cm  ⇒  Δs / λ = ${fmt(ratio)} λ` }
      ]
    };
  }

  if (code === 'FİZ.12.3.3') {
    const lamNm = numCtrl(state, 'lambda', 530);
    const dMm = numCtrl(state, 'd', 0.24);
    const L = numCtrl(state, 'L', 1.6);
    const dxMm = ((lamNm * 1e-9 * L) / Math.max(1e-6, dMm * 1e-3)) * 1e3;
    const fTHz = (3e8 / (lamNm * 1e-9)) / 1e12;
    return {
      formula: 'Δx = (λ·L) / d   |   c = λ·f (v = c = sabit)',
      steps: [
        { label: 'Saçak Aralığı (Young)', math: `Δx = (${fmt(lamNm, 0)}×10⁻⁹ × ${fmt(L)}) / (${fmt(dMm)}×10⁻³) = ${fmt(dxMm)} mm` },
        { label: 'Işık Frekansı', math: `f = c / λ = 3×10⁸ / (${fmt(lamNm, 0)}×10⁻⁹) = ${fmt(fTHz, 0)} THz` }
      ]
    };
  }

  if (code === 'FİZ.12.3.4') {
    const lamNm = numCtrl(state, 'lambda', 530);
    const wMm = numCtrl(state, 'w', 0.14);
    const L = numCtrl(state, 'L', 1.6);
    const y1Mm = ((lamNm * 1e-9 * L) / Math.max(1e-6, wMm * 1e-3)) * 1e3;
    return {
      formula: 'y₁ = (λ·L) / w   |   Δx_merkez = 2·y₁ = 2·λ·L / w',
      steps: [
        { label: '1. Karanlık Saçak Uzaklığı', math: `y₁ = (${fmt(lamNm, 0)}×10⁻⁹ × ${fmt(L)}) / (${fmt(wMm)}×10⁻³) = ${fmt(y1Mm)} mm` },
        { label: 'Merkezî Aydınlık Saçak Genişliği', math: `Δx_merkez = 2 × ${fmt(y1Mm)} = ${fmt(2 * y1Mm)} mm` }
      ]
    };
  }

  // --- 11.3.*: Optik (Aynalar, Mercekler, Snell, Aydınlanma, Fiber) ---
  if (code === 'FİZ.11.3.1') {
    const I = numCtrl(state, 'I', 160);
    const d = numCtrl(state, 'd', 1.6);
    const alpha = numCtrl(state, 'alpha', 0);
    const phi = 4 * Math.PI * I;
    const E = (I / Math.max(0.01, d * d)) * Math.cos(deg2rad(alpha));
    return {
      formula: 'Φ = 4π·I   |   E = (I / d²)·cosα',
      steps: [
        { label: 'Toplam Işık Akısı', math: `Φ = 4π × ${fmt(I, 0)} = ${fmt(phi, 0)} lm` },
        { label: 'Aydınlanma Şiddeti', math: `E = (${fmt(I, 0)} / (${fmt(d)})²) × cos(${fmt(alpha)}°) = ${fmt(E)} lx` }
      ]
    };
  }

  if (code === 'FİZ.11.3.2') {
    const th = numCtrl(state, 'thetaI', 35);
    const dObj = numCtrl(state, 'dObj', 2.8);
    const hObj = numCtrl(state, 'hObj', 1.5);
    const steps = [];
    const screen = state?.activeScreen || sim.screens[0].id;
    const reflectionFormula = 'θ_yansıma = θ_gelme';
    const imageFormula = 'd_g = d_c   |   h_g = h_c';
    if (screen !== 'image') steps.push({ label: 'Yansıma Yasası', math: `θ_r = θ_i = ${fmt(th)}°` });
    if (screen !== 'reflection') steps.push({ label: 'Sanal Görüntü ve Simetri', math: `d_g = d_c = ${fmt(dObj)} m  |  h_g = h_c = ${fmt(hObj)} m` });
    const formula = screen === 'combined' ? `${reflectionFormula}   |   ${imageFormula}`
      : screen === 'image' ? imageFormula : reflectionFormula;
    return { formula, steps };
  }

  if (code === 'FİZ.11.3.4' || code === 'FİZ.11.3.9') {
    const isMirror = code === 'FİZ.11.3.4';
    const isDiverging = isMirror ? state?.mirrorType === 'convex' : state?.lensType === 'concave';
    const fAbs = numCtrl(state, 'f', 2);
    const fSigned = isDiverging ? -fAbs : fAbs;
    const screen = state?.activeScreen || sim.screens[0].id;
    if (screen === 'rays') {
      return {
        formula: isMirror ? '|R| = 2·|f|' : 'F: Odak noktası   |   2F: Odak uzaklığının iki katı',
        steps: [
          { label: 'Asal Eksene Paralel Işın', math: isDiverging
            ? 'Çıkan ışının geriye doğru uzantısı sanal odaktan geçer.'
            : 'Çıkan ışın gerçek odaktan geçer.' },
          { label: isMirror ? 'Küre Merkezi' : 'Optik Merkez', math: isMirror
            ? 'Merkez, tepe noktasından odak uzaklığının iki katı uzaktadır.'
            : 'Optik merkezden geçen ışın ince mercek modelinde doğrultusunu korur.' }
        ]
      };
    }
    const dc = numCtrl(state, 'dObj', 4.4);
    const hc = numCtrl(state, 'hObj', 1.3);
    const { dImg: dg, magnification: m, hImg } = solveOptics(fSigned, dc, hc);
    const hg = Math.abs(hImg);
    return {
      formula: '1 / f = 1 / d_c + 1 / d_g   |   m = −d_g / d_c   |   h_g = |m|·h_c',
      note: isDiverging
        ? `${isMirror ? 'Tümsek ayna' : 'Kalın kenarlı mercek'} için odak negatif alınır (f = −${fmt(fAbs)} m); görüntü daima sanal ve küçüktür.`
        : `${isMirror ? 'Çukur ayna' : 'İnce kenarlı mercek'} için odak pozitiftir (f = +${fmt(fAbs)} m).`,
      steps: [
        { label: 'Görüntü Uzaklığı (İnce Mercek / Ayna Denklemi)', math: `1/d_g = 1/(${fmtSigned(fSigned)}) − 1/${fmt(dc)}  ⇒  d_g = ${Number.isFinite(dg) ? `${fmt(dg)} m (${dg > 0 ? 'Gerçek' : 'Sanal'})` : '∞ (Odakta)'}` },
        { label: 'Büyütme ve Görüntü Boyu', math: Number.isFinite(m) ? `m = −(${fmt(dg)}) / ${fmt(dc)} = ${fmt(m)}  ⇒  h_g = ${fmt(hg)} m (${m < 0 ? 'Ters' : 'Düz'})` : 'Işınlar paralel çıkar' }
      ]
    };
  }

  if (code === 'FİZ.11.3.5') {
    const thetaI = numCtrl(state, 'thetaI', 35);
    const n1 = numCtrl(state, 'n1', 1);
    const n2 = numCtrl(state, 'n2', 1.5);
    const { sinR, isTIR: tir, thetaRDeg: thetaR, criticalDeg: thetaC } = solveSnell(n1, n2, thetaI);
    return {
      formula: 'n₁·sinθ₁ = n₂·sinθ₂   |   sinθ_sınır = n₂ / n₁  (n₁ > n₂)',
      steps: [
        { label: 'Snell Kırılma Hesabı', math: `sinθ₂ = (${fmt(n1)}/${fmt(n2)}) × sin(${fmt(thetaI)}°) = ${fmt(sinR, 3)}  ⇒  ${tir ? 'TAM YANSIMA (sinθ₂ > 1)' : `θ₂ = ${fmt(thetaR, 1)}°`}` },
        { label: 'Sınır Açısı', math: Number.isFinite(thetaC) ? `θ_sınır = arcsin(${fmt(n2)}/${fmt(n1)}) = ${fmt(thetaC, 1)}°` : 'n₁ ≤ n₂ olduğundan tam yansıma / sınır açısı yoktur' }
      ]
    };
  }

  if (code === 'FİZ.11.3.6') {
    const hReal = numCtrl(state, 'hReal', 2.6);
    const nObs = numCtrl(state, 'nObs', 1);
    const nMed = MEDIUM_N[state?.medium] || 1.33;
    const hApp = hReal * (nObs / nMed);
    return {
      formula: 'h_görünür = h_gerçek · (n_gözlemci / n_ortam)',
      steps: [
        { label: 'Görünür Derinlik', math: `h_gör = ${fmt(hReal)} × (${fmt(nObs)} / ${fmt(nMed)}) = ${fmt(hApp)} m  (Kayma: ${fmt(Math.abs(hReal - hApp))} m)` }
      ]
    };
  }

  if (code === 'FİZ.11.3.7') {
    const nCore = numCtrl(state, 'nCore', 1.56);
    const nClad = numCtrl(state, 'nClad', 1.36);
    const { criticalDeg } = solveSnell(nCore, nClad, 0);
    if (criticalDeg === null) {
      return {
        formula: 'Tam yansıma koşulu: n_çekirdek > n_kabuk',
        steps: [
          { label: 'Kırılma İndisleri', math: `n_çekirdek = ${fmt(nCore)} ≤ n_kabuk = ${fmt(nClad)} ⇒ Tam yansıma sınır açısı yoktur.` }
        ]
      };
    }
    const na = Math.sqrt(nCore ** 2 - nClad ** 2);
    return {
      formula: 'θ_sınır = arcsin(n_kılıf / n_çekirdek)   |   NA = √(n_çekirdek² − n_kılıf²)',
      steps: [
        { label: 'Tam Yansıma Sınır Açısı', math: `θ_sınır = arcsin(${fmt(nClad)} / ${fmt(nCore)}) = ${fmt(criticalDeg, 1)}°` },
        { label: 'Sayısal Açıklık (NA)', math: `NA = √(${fmt(nCore)}² − ${fmt(nClad)}²) = ${fmt(na)}` }
      ]
    };
  }

  // --- 12.4.*: Modern Fizik ---
  if (code === 'FİZ.12.4.1') {
    const T = numCtrl(state, 'T', 3200);
    const lamMax = 2.89777e6 / Math.max(100, T);
    const ePeak = 1239.84 / lamMax;
    const fluxKW = (5.67037e-8 * Math.pow(T, 4)) / 1000;
    return {
      formula: 'λ_max = b / T (Wien)   |   E_f = h·c / λ   |   I = σ·T⁴ (Stefan–Boltzmann)',
      steps: [
        { label: 'Wien Kayma Yasası', math: `λ_max = 2.898×10⁶ / ${fmt(T, 0)} = ${fmt(lamMax, 0)} nm` },
        { label: 'Tepe Foton Enerjisi ve Işıma Akısı', math: `E_f = 1240 / ${fmt(lamMax, 0)} = ${fmt(ePeak)} eV  |  I = ${fmt(fluxKW, 0)} kW/m²` }
      ]
    };
  }

  if (code === 'FİZ.12.4.2') {
    const lam = numCtrl(state, 'lambda', 360);
    const W0 = PHOTOELECTRIC_W0[state?.metal] || 2.28;
    const Ef = 1239.84 / Math.max(10, lam);
    const EkMax = Math.max(0, Ef - W0);
    const lam0 = 1239.84 / W0;
    return {
      formula: 'E_f = h·c / λ   |   E_k,max = E_f − E₀   |   e·V_kesme = E_k,max',
      note: 'Foton enerjisi yalnızca dalga boyuna (frekansa) bağlıdır; ışık şiddeti yalnızca elektron sayısını (akımı) etkiler.',
      steps: [
        { label: 'Gelen Foton Enerjisi (h·c ≈ 1240 eV·nm)', math: `E_f = 1240 / ${fmt(lam, 0)} = ${fmt(Ef)} eV   (Eşik: λ₀ = 1240 / ${fmt(W0)} = ${fmt(lam0, 0)} nm)` },
        { label: 'Einstein Fotoelektrik Denklemi', math: Ef > W0 ? `E_k,max = ${fmt(Ef)} − ${fmt(W0)} = ${fmt(EkMax)} eV  ⇒  V_kesme = −${fmt(EkMax)} V` : `E_f (${fmt(Ef)} eV) < E₀ (${fmt(W0)} eV) ⇒ Elektron sökülemez (E_k,max = 0)` }
      ]
    };
  }

  if (code === 'FİZ.12.4.3') {
    const lam = numCtrl(state, 'lambdaNm', 540);
    const Ef = CONST.hc_eVnm / lam;
    return {
      formula: 'E_f = h·c / λ   |   E_f ≥ E_g (yarı iletkende taşıyıcı oluşumu)',
      note: 'Silisyum algılayıcı modeli, yaklaşık 1100 nm kesim dalga boyu ve dalga boyuna bağlı bir tayf yanıtı kullanır.',
      steps: [
        { label: 'Foton Enerjisi', math: `E_f = 1240 / ${fmt(lam, 0)} = ${fmt(Ef)} eV` }
      ]
    };
  }

  if (code === 'FİZ.12.4.4') {
    const Eg = numCtrl(state, 'Eg', 2);
    const V = numCtrl(state, 'voltage', 2.2);
    const lam = CONST.hc_eVnm / Eg;
    const { currentMA, junctionVoltage, lit } = ledCircuit(V, Eg);
    return {
      formula: 'V_kaynak = V_eklem + I·R   |   λ = h·c / E_g',
      steps: [
        { label: 'Devre Akımı', math: `I = (V_kaynak − V_eklem) / 100 Ω = ${fmt(currentMA)} mA (V_eklem = ${fmt(junctionVoltage)} V)` },
        { label: 'Görünür Işıma', math: lit
          ? `LED yanıyor: λ = 1240 / ${fmt(Eg)} = ${fmt(lam, 0)} nm`
          : 'LED sönük: Akım görünür ışıma eşiğini aşmıyor (0,3 mA).'
        }
      ]
    };
  }

  if (code === 'FİZ.12.4.8-radyoaktivite') {
    const half = numCtrl(state, 'yariOmur', 3);
    const k = Math.LN2 / Math.max(0.1, half);
    const nHalf = t / Math.max(0.1, half);
    const nExpect = 100 * Math.pow(0.5, nHalf);
    return {
      formula: 'N(t) = N₀ · (½)^(t / T_½)   |   λ = ln(2) / T_½',
      steps: [
        { label: 'Bozunma Sabiti ve Geçen Yarı Ömür', math: `λ = 0.693 / ${fmt(half)} = ${fmt(k, 3)} s⁻¹  |  t / T_½ = ${fmt(nHalf)}` },
        { label: 'Kuramsal Kalan Çekirdek', math: `N(${fmt(t)}) = 100 × (½)^(${fmt(nHalf)}) = ${fmt(nExpect, 1)}` }
      ]
    };
  }

  // --- EVRENSEL AKILLI ÖZET (Diğer tüm simülasyonlar için) ---
  const metrics = Array.isArray(measure?.metrics) ? measure.metrics : [];
  const activeCtrls = (sim?.controls || []).filter((c) => isControlVisible(c, state));
  const inputSummary = activeCtrls.slice(0, 3).map((c) => `${c.label} = ${formatControlDisplay(c, state)}`).join(', ');
  const outputSummary = metrics.slice(0, 3).map((m) => `${m.label} = ${m.value}${m.unit ? ` ${m.unit}` : ''}`).join('  |  ');

  const steps = [];
  if (inputSummary) {
    steps.push({ label: 'Giriş Değişkenleri', math: inputSummary });
  }
  if (outputSummary) {
    steps.push({ label: 'Canlı Ölçüm Eşleştirmesi', math: outputSummary });
  }
  if (!steps.length && sim?.outcome) {
    steps.push({ label: 'Kazanım Bağlamı', math: sim.outcome });
  }

  return {
    formula: sim?.formula || `${sim?.theme || 'Fizik Modeli'} — Canlı Parametre ↔ Çıktı İlişkisi`,
    steps
  };
}

/* ============================================================================
 * 1. EXPORT: CANLI ADIM ADIM FORMÜL ÇÖZÜCÜ PANELİ (ÖZELLİK #2)
 * ============================================================================ */

export function createFormulaSolverPanel({ getActiveSim, getSimState, onAnnounce } = {}) {
  let panelEl = null;
  let openState = false;
  let displayedBody = '';

  function ensurePanel() {
    ensureStyles();
    if (panelEl) return panelEl;
    panelEl = document.createElement('aside');
    panelEl.id = 'tf7FormulaSolver';
    panelEl.setAttribute('role', 'region');
    panelEl.setAttribute('aria-label', 'Canlı Adım Adım Formül Çözücü');
    panelEl.innerHTML = `
      <div class="tf7-fs-head">
        <div class="tf7-fs-head-left">
          <div class="tf7-fs-kicker">
            <span class="tf7-fs-code" hidden></span>
            <span>CANLI FORMÜL ÇÖZÜCÜ</span>
          </div>
          <div class="tf7-fs-title"></div>
        </div>
        <button type="button" class="tf7-fs-close" data-fs-close="1" aria-label="Formül çözücüyü kapat">Kapat</button>
      </div>
      <div class="tf7-fs-body"></div>
    `;
    panelEl.querySelector('[data-fs-close]').addEventListener('click', close);
    document.body.appendChild(panelEl);

    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && openState) close();
    });
    return panelEl;
  }

  function updateBody(html) {
    if (html === displayedBody) return;
    displayedBody = html;
    panelEl.querySelector('.tf7-fs-body').innerHTML = html;
  }

  function refresh(liveMeasurement) {
    if (!openState || !panelEl) return;
    const sim = getActiveSim?.();
    const state = getSimState?.();
    const code = panelEl.querySelector('.tf7-fs-code');
    const title = panelEl.querySelector('.tf7-fs-title');
    const nextCode = sim && state ? (sim.code || 'FİZ') : '';
    const nextTitle = sim && state ? (sim.title || 'Deney') : 'Aktif deney seçilmedi';
    if (code.textContent !== nextCode) code.textContent = nextCode;
    code.hidden = !nextCode;
    if (title.textContent !== nextTitle) title.textContent = nextTitle;
    title.title = nextTitle;

    if (!sim || !state) {
      updateBody('<div class="tf7-fs-empty">Adım adım sayısal çözümü görmek için bir simülasyon açın.</div>');
      return;
    }

    let measure = liveMeasurement;
    if (measure === undefined) {
      try {
        measure = sim.measure?.(state);
      } catch {
        measure = null;
      }
    }

    const activeCtrls = (sim.controls || []).filter((c) => isControlVisible(c, state));
    const givensHtml = activeCtrls.length
      ? activeCtrls.map((c) => `
          <span class="tf7-fs-chip">
            <span class="tf7-fs-chip-k">${escapeHTML(c.label)}:</span>
            <span class="tf7-fs-chip-v">${escapeHTML(formatControlDisplay(c, state))}</span>
          </span>
        `).join('')
      : '<div class="tf7-fs-empty">Bu deneyde ayarlanabilir parametre bulunmuyor.</div>';

    const sol = buildPhysicsSolution(sim, state, measure);
    const stepsHtml = (sol.steps || []).map((st) => `
      <div class="tf7-fs-step-line">
        <span class="tf7-fs-step-label">${escapeHTML(st.label)}</span>
        <span class="tf7-fs-step-math">${escapeHTML(st.math)}</span>
      </div>
    `).join('');

    const metrics = Array.isArray(measure?.metrics) ? measure.metrics : [];
    const resultsHtml = metrics.length
      ? metrics.slice(0, 6).map((m) => `
          <div class="tf7-fs-res-badge">
            <span class="tf7-fs-res-label" title="${escapeHTML(m.label)}">${escapeHTML(m.label)}</span>
            <span class="tf7-fs-res-val">${escapeHTML(String(m.value ?? '—'))}${m.unit ? ` ${escapeHTML(m.unit)}` : ''}</span>
          </div>
        `).join('')
      : '<div class="tf7-fs-empty">Ölçüm çıktısı bulunamadı.</div>';

    updateBody(`
        <section class="tf7-fs-sec">
          <div class="tf7-fs-sec-head"><span class="tf7-fs-step-num">1</span> Verilenler</div>
          <div class="tf7-fs-givens">${givensHtml}</div>
        </section>

        <section class="tf7-fs-sec">
          <div class="tf7-fs-sec-head"><span class="tf7-fs-step-num">2</span> Bağıntı ve Ara İşlemler</div>
          <div class="tf7-fs-formula-box">${escapeHTML(sol.formula || '')}</div>
          ${sol.note ? `<div class="tf7-fs-note">${escapeHTML(sol.note)}</div>` : ''}
          <div class="tf7-fs-steps">${stepsHtml}</div>
        </section>

        <section class="tf7-fs-sec">
          <div class="tf7-fs-sec-head"><span class="tf7-fs-step-num">3</span> Sonuç</div>
          <div class="tf7-fs-results">${resultsHtml}</div>
        </section>
    `);
  }

  function open() {
    const el = ensurePanel();
    openState = true;
    el.classList.add('is-open');
    refresh();
    onAnnounce?.('Canlı formül çözücü açıldı.');
  }

  function close() {
    openState = false;
    if (panelEl) panelEl.classList.remove('is-open');
    onAnnounce?.('Canlı formül çözücü kapatıldı.');
  }

  function toggle() {
    if (openState) close();
    else open();
  }

  function isOpen() {
    return openState;
  }

  return { open, close, toggle, refresh, isOpen };
}

/* ============================================================================
 * 2. EXPORT: OTOMATİK PARAMETRE SÜPÜRÜCÜ MODALI (ÖZELLİK #4)
 * ============================================================================ */

function formatFitEquation(fit) {
  if (!fit) return '';
  if (fit.mode === 'linear' && Number.isFinite(fit.m) && Number.isFinite(fit.b)) {
    const sign = fit.b >= 0 ? '+' : '−';
    return `y = ${fmt(fit.m, 3)}·x ${sign} ${fmt(Math.abs(fit.b), 3)}`;
  }
  if (fit.mode === 'quadratic' && Number.isFinite(fit.a) && Number.isFinite(fit.b) && Number.isFinite(fit.c)) {
    const sB = fit.b >= 0 ? '+' : '−';
    const sC = fit.c >= 0 ? '+' : '−';
    return `y = ${fmt(fit.a, 3)}·x² ${sB} ${fmt(Math.abs(fit.b), 3)}·x ${sC} ${fmt(Math.abs(fit.c), 3)}`;
  }
  if (fit.mode === 'inverse' && Number.isFinite(fit.a) && Number.isFinite(fit.b)) {
    const sB = fit.b >= 0 ? '+' : '−';
    return `y = ${fmt(fit.a, 3)} / x ${sB} ${fmt(Math.abs(fit.b), 3)}`;
  }
  if (fit.mode === 'exponential' && Number.isFinite(fit.a) && Number.isFinite(fit.b)) {
    return `y = ${fmt(fit.a, 3)}·e^(${fmt(fit.b, 3)}·x)`;
  }
  return fit.patternName || fit.label || 'Eğri Uydurma';
}

function selectCurveFit(computeCurveFit, pts, fitMode) {
  if (typeof computeCurveFit !== 'function' || !Array.isArray(pts) || pts.length < 2) {
    return null;
  }
  const xy = pts.map((p) => ({ x: p.x, y: p.y })).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  if (xy.length < 2) return null;

  try {
    return computeCurveFit(xy, fitMode);
  } catch {
    return null;
  }
}

export function generateSweepValues(ctrl, count) {
  const span = ctrl.max - ctrl.min;
  const step = ctrl.step > 0 ? ctrl.step : span / (count - 1);
  const lastPosition = Math.floor(span / step + 1e-9);
  const samples = Math.min(count, lastPosition + 1);
  return Array.from({ length: samples }, (_, index) => {
    const position = Math.round(lastPosition * index / Math.max(1, samples - 1));
    return Number((ctrl.min + position * step).toPrecision(14));
  });
}

function findMetric(measurement, spec) {
  return measurement?.metrics?.find((metric) => metric.label === spec.label && (metric.unit || '') === spec.unit);
}

export function createParamSweepModal({
  getActiveSim,
  getSimState,
  computeCurveFit,
  onPushRows,
  onAnnounce
} = {}) {
  let modalEl = null;
  let selectedParamId = '';
  let selectedMetricIdx = 0;
  let stepCount = 7;
  let fitMode = 'auto'; // 'auto' | 'linear' | 'quadratic'
  let lastResults = [];
  let lastMeta = null;
  let keyHandler = null;

  function ensureModal() {
    ensureStyles();
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'paramSweepModal';
    modalEl.className = 'tf7-cm-backdrop';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-label', 'Otomatik Parametre Süpürücü');
    modalEl.addEventListener('click', (ev) => {
      if (ev.target === modalEl) close();
    });
    document.body.appendChild(modalEl);

    keyHandler = (ev) => {
      if (ev.key === 'Escape' && modalEl && modalEl.style.display === 'flex') {
        close();
      }
    };
    window.addEventListener('keydown', keyHandler);
    return modalEl;
  }

  function getCandidateMetrics(sim, liveState) {
    // Çıktı etiketleri ve birimleri simülasyon moduna göre değişebilir.
    let mLive = null;
    try {
      mLive = typeof sim.measure === 'function' ? sim.measure(liveState) : null;
    } catch {
      mLive = null;
    }
    const probe = runIsolatedSimulation(sim, liveState);
    const baseList = Array.isArray(probe?.metrics) && probe.metrics.length
      ? probe.metrics
      : (Array.isArray(mLive?.metrics) ? mLive.metrics : []);

    const out = [];
    baseList.forEach((mt, idx) => {
      const spec = { idx, label: mt.label, unit: mt.unit || '' };
      const nProbe = parseNumericMetric(mt?.value);
      const nLive = parseNumericMetric(findMetric(mLive, spec)?.value);
      if (Number.isFinite(nProbe) || Number.isFinite(nLive)) {
        out.push(spec);
      }
    });
    return out;
  }

  function getNumericControls(sim, liveState) {
    return (sim?.controls || []).filter((ctrl) => isNumericControl(ctrl) && isControlVisible(ctrl, liveState));
  }

  function drawSweepChart(canvas, points, meta, fit) {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(260, Math.round(rect.width || 460));
    const cssH = Math.max(220, Math.round(rect.height || 270));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cs = window.getComputedStyle(document.documentElement);
    const bg = cs.getPropertyValue('--tf7-panel').trim() || '#F3F1EB';
    const gridCol = cs.getPropertyValue('--tf7-seam').trim() || '#CFCAC0';
    const ink = cs.getPropertyValue('--tf7-ink').trim() || '#15171A';
    const mut = cs.getPropertyValue('--tf7-mut').trim() || '#50565E';
    const accent = cs.getPropertyValue('--tf7-orange').trim() || '#0F6B63';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cssW, cssH);

    if (!points.length) {
      ctx.fillStyle = mut;
      ctx.font = '600 12.5px Archivo, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Grafiği çizmek için "Süpürmeyi Çalıştır" düğmesine basın.', cssW / 2, cssH / 2);
      return;
    }

    const pad = { left: 56, right: 20, top: 20, bottom: 42 };
    const plotW = Math.max(40, cssW - pad.left - pad.right);
    const plotH = Math.max(40, cssH - pad.top - pad.bottom);

    let xMin = Math.min(...points.map((p) => p.x));
    let xMax = Math.max(...points.map((p) => p.x));
    let yMin = Math.min(...points.map((p) => p.y));
    let yMax = Math.max(...points.map((p) => p.y));

    if (Math.abs(xMax - xMin) < 1e-9) { xMin -= 1; xMax += 1; }
    if (Math.abs(yMax - yMin) < 1e-9) {
      const padY = Math.abs(yMin) > 1e-4 ? Math.abs(yMin) * 0.15 : 1;
      yMin -= padY;
      yMax += padY;
    } else {
      const yPad = (yMax - yMin) * 0.1;
      yMin -= yPad;
      yMax += yPad;
    }

    const sx = (x) => pad.left + ((x - xMin) / (xMax - xMin)) * plotW;
    const sy = (y) => pad.top + plotH - ((y - yMin) / (yMax - yMin)) * plotH;

    // Izgara çizgileri & eksen değerleri
    ctx.strokeStyle = gridCol;
    ctx.lineWidth = 1;
    ctx.font = '600 10.5px "Space Mono", ui-monospace, monospace';
    ctx.fillStyle = mut;

    const ticks = 4;
    for (let i = 0; i <= ticks; i++) {
      const frac = i / ticks;
      const yv = yMin + (yMax - yMin) * frac;
      const py = sy(yv);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(pad.left + plotW, py);
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(fmt(yv, 2), pad.left - 7, py);

      const xv = xMin + (xMax - xMin) * frac;
      const px = sx(xv);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, pad.top + plotH);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(fmt(xv, 2), px, pad.top + plotH + 7);
    }

    // Eksen çerçevesi
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();

    // Eğri uydurma çizgisi (varsa)
    if (fit && typeof fit.predict === 'function') {
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      let started = false;
      const samples = 90;
      for (let i = 0; i <= samples; i++) {
        const xv = xMin + ((xMax - xMin) * i) / samples;
        const yv = fit.predict(xv);
        if (!Number.isFinite(yv)) { started = false; continue; }
        const px = sx(xv);
        const py = Math.max(pad.top - 10, Math.min(pad.top + plotH + 10, sy(yv)));
        if (!started) { ctx.moveTo(px, py); started = true; }
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    } else if (points.length >= 2) {
      // Eğri uydurma yoksa noktaları hafif çizgiyle birleştir
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      points.forEach((p, idx) => {
        const px = sx(p.x);
        const py = sy(p.y);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Veri noktaları
    for (const p of points) {
      const px = sx(p.x);
      const py = sy(p.y);
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = ink;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = accent;
      ctx.stroke();
    }

    // Eksen başlıkları
    ctx.fillStyle = ink;
    ctx.font = '700 11.5px Archivo, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const xTitle = meta ? `${meta.xLabel}${meta.xUnit ? ` (${meta.xUnit})` : ''}` : 'Parametre';
    ctx.fillText(xTitle, pad.left + plotW / 2, cssH - 4);

    ctx.save();
    ctx.translate(13, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const yTitle = meta ? `${meta.yLabel}${meta.yUnit ? ` (${meta.yUnit})` : ''}` : 'Çıktı';
    ctx.fillText(yTitle, 0, 0);
    ctx.restore();
  }

  function runSweep() {
    const sim = getActiveSim?.();
    const liveState = getSimState?.();
    if (!sim || !liveState) return;

    const ctrls = getNumericControls(sim, liveState);
    const ctrl = ctrls.find((c) => c.id === selectedParamId) || ctrls[0];
    const metrics = getCandidateMetrics(sim, liveState);
    const metricSpec = metrics.find((m) => m.idx === selectedMetricIdx) || metrics[0];

    if (!ctrl || !metricSpec) {
      lastResults = [];
      lastMeta = null;
      onAnnounce?.('Bu deneyde parametre süpürmesi için uygun sayısal kontrol ve çıktı bulunamadı.');
      render();
      return;
    }

    selectedParamId = ctrl.id;
    selectedMetricIdx = metricSpec.idx;

    const values = generateSweepValues(ctrl, stepCount);
    const points = [];

    for (const xVal of values) {
      const measure = runIsolatedSimulation(sim, liveState, ctrl.id, xVal);
      const mt = findMetric(measure, metricSpec);
      const yVal = parseNumericMetric(mt?.value);
      if (!Number.isFinite(yVal)) continue;

      points.push({
        x: xVal,
        y: yVal,
        xFormatted: fmt(xVal, 3),
        yFormatted: fmt(yVal, 3),
        xLabel: ctrl.label,
        xUnit: ctrl.unit || '',
        yLabel: metricSpec.label,
        yUnit: metricSpec.unit || '',
        controlId: ctrl.id,
        metricLabel: metricSpec.label,
        measure
      });
    }

    lastResults = points;
    lastMeta = {
      simCode: sim.code || 'FİZ',
      simTitle: sim.title || '',
      controlId: ctrl.id,
      xLabel: ctrl.label,
      xUnit: ctrl.unit || '',
      yLabel: metricSpec.label,
      yUnit: metricSpec.unit || '',
      attemptedCount: values.length
    };

    onAnnounce?.(`Parametre süpürmesi tamamlandı: ${points.length} veri noktası üretildi.`);
    render();
  }

  function downloadCSV() {
    if (!lastResults.length || !lastMeta) return;
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const xHead = `${lastMeta.xLabel}${lastMeta.xUnit ? ` (${lastMeta.xUnit})` : ''}`;
    const yHead = `${lastMeta.yLabel}${lastMeta.yUnit ? ` (${lastMeta.yUnit})` : ''}`;
    const lines = [
      [esc('#'), esc(xHead), esc(yHead)].join(','),
      ...lastResults.map((p, i) => [i + 1, esc(p.x), esc(p.y)].join(','))
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeCode = String(lastMeta.simCode).replace(/[^a-zA-Z0-9._-]/g, '_');
    a.href = url;
    a.download = `${safeCode}_supurme_${lastMeta.controlId}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    onAnnounce?.('Parametre süpürme verileri CSV olarak indirildi.');
  }

  function pushToDataTable() {
    if (!lastResults.length) return;
    onPushRows?.(lastResults.map((p) => ({ ...p })));
    onAnnounce?.(`${lastResults.length} süpürme verisi deney tablosuna aktarıldı.`);
  }

  function render() {
    const root = ensureModal();
    const sim = getActiveSim?.();
    const liveState = getSimState?.();

    const ctrls = sim && liveState ? getNumericControls(sim, liveState) : [];
    const metrics = sim && liveState ? getCandidateMetrics(sim, liveState) : [];

    if (ctrls.length && !ctrls.some((c) => c.id === selectedParamId)) {
      selectedParamId = ctrls[0].id;
    }
    if (metrics.length && !metrics.some((m) => m.idx === selectedMetricIdx)) {
      selectedMetricIdx = metrics[0].idx;
    }

    const canRun = ctrls.length > 0 && metrics.length > 0;
    const fit = selectCurveFit(computeCurveFit, lastResults, fitMode);

    const paramOptions = ctrls.length
      ? ctrls.map((c) => `
          <option value="${escapeHTML(c.id)}"${c.id === selectedParamId ? ' selected' : ''}>
            ${escapeHTML(c.label)} (${fmt(c.min)} → ${fmt(c.max)}${c.unit ? ` ${escapeHTML(c.unit)}` : ''})
          </option>
        `).join('')
      : '<option value="">Sayısal parametre yok</option>';

    const metricOptions = metrics.length
      ? metrics.map((m) => `
          <option value="${m.idx}"${m.idx === selectedMetricIdx ? ' selected' : ''}>
            ${escapeHTML(m.label)}${m.unit ? ` (${escapeHTML(m.unit)})` : ''}
          </option>
        `).join('')
      : '<option value="">Sayısal çıktı yok</option>';

    const stepsButtons = [5, 7, 10].map((n) => `
      <button type="button" class="tf7-ps-seg-btn${stepCount === n ? ' active' : ''}" data-ps-steps="${n}">${n}</button>
    `).join('');

    const xColTitle = lastMeta
      ? `${lastMeta.xLabel}${lastMeta.xUnit ? ` (${lastMeta.xUnit})` : ''}`
      : 'Parametre';
    const yColTitle = lastMeta
      ? `${lastMeta.yLabel}${lastMeta.yUnit ? ` (${lastMeta.yUnit})` : ''}`
      : 'Çıktı';

    const tableBodyHtml = lastResults.length
      ? `
        <table class="tf7-ps-table">
          <thead>
            <tr>
              <th>#</th>
              <th>${escapeHTML(xColTitle)}</th>
              <th>${escapeHTML(yColTitle)}</th>
            </tr>
          </thead>
          <tbody>
            ${lastResults.map((p, idx) => `
              <tr>
                <td class="idx">${idx + 1}</td>
                <td class="mono">${escapeHTML(p.xFormatted)}</td>
                <td class="mono">${escapeHTML(p.yFormatted)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `
      : `<div class="tf7-ps-empty">${
          canRun
            ? 'Parametre, çıktı ve adım sayısını seçin. Her deneme başlangıçtan bir simülasyon saniyesi boyunca veya deney bitene kadar çalışır.'
            : 'Bu simülasyonda otomatik süpürme için uygun sayısal kontrol veya çıktı bulunmuyor.'
        }</div>`;

    const fitBarHtml = fit
      ? `
        <div class="tf7-ps-fit-bar">
          <span class="tf7-ps-fit-eq">${escapeHTML(formatFitEquation(fit))}</span>
          <span class="tf7-ps-fit-r2">R² = ${Number.isFinite(fit.r2) ? fit.r2.toFixed(4) : '—'}</span>
        </div>
      `
      : (lastResults.length
        ? `<div class="tf7-ps-fit-bar"><span class="tf7-ps-status">Ölçülen çıktı sabit veya eğri uydurma için yetersiz değişim gösteriyor.</span></div>`
        : '');

    const fitModeButtons = typeof computeCurveFit === 'function'
      ? ['auto', 'linear', 'quadratic'].map((m) => {
          const lbl = m === 'auto' ? 'Oto' : (m === 'linear' ? 'Doğrusal' : 'Karesel');
          return `<button type="button" class="tf7-ps-fit-pill${fitMode === m ? ' active' : ''}" data-ps-fit="${m}">${lbl}</button>`;
        }).join('')
      : '';

    root.innerHTML = `
      <div class="tf7-cm-dialog tf7-ps-dialog">
        <div class="tf7-cm-header">
          <div>
            <div class="tf7-cm-title">Otomatik Parametre Süpürücü</div>
            <div class="tf7-cm-sub">${escapeHTML(sim ? `${sim.code} · ${sim.title}` : 'Aktif deney yok')}</div>
          </div>
          <button type="button" id="btnCloseParamSweep" class="tf7-cm-close">Kapat</button>
        </div>

        <div class="tf7-ps-toolbar">
          <label class="tf7-ps-field">
            <span class="tf7-ps-label">Değiştirilecek Parametre</span>
            <select id="psParamSelect" class="tf7-ps-select" ${ctrls.length ? '' : 'disabled'}>
              ${paramOptions}
            </select>
          </label>
          <label class="tf7-ps-field">
            <span class="tf7-ps-label">Ölçülecek Çıktı</span>
            <select id="psMetricSelect" class="tf7-ps-select" ${metrics.length ? '' : 'disabled'}>
              ${metricOptions}
            </select>
          </label>
          <div class="tf7-ps-field tf7-ps-steps-field">
            <span class="tf7-ps-label">Adım Sayısı</span>
            <div class="tf7-ps-seg">${stepsButtons}</div>
          </div>
          <button type="button" id="btnRunParamSweep" class="tf7-ps-run-btn" ${canRun ? '' : 'disabled'}>
            Süpürmeyi Çalıştır
          </button>
        </div>

        <div class="tf7-ps-content">
          <div class="tf7-ps-card">
            <div class="tf7-ps-card-head">
              <span>Veri Tablosu</span>
              <span style="font-family:var(--tf7-mono,monospace);">${lastResults.length} nokta</span>
            </div>
            <div class="tf7-ps-table-wrap">${tableBodyHtml}</div>
          </div>

          <div class="tf7-ps-card">
            <div class="tf7-ps-card-head">
              <span>2B Grafik & Eğri Uydurma</span>
              <div class="tf7-ps-fit-mode">${fitModeButtons}</div>
            </div>
            <div class="tf7-ps-chart-wrap">
              <canvas id="psSweepCanvas" class="tf7-ps-canvas"></canvas>
              ${fitBarHtml}
            </div>
          </div>
        </div>

        <div class="tf7-ps-footer">
          <span class="tf7-ps-status">
            ${lastMeta ? `${lastMeta.attemptedCount} geçerli ayardan ${lastResults.length} sayısal ölçüm alındı.` : ''}
          </span>
          <div class="tf7-ps-actions">
            <button type="button" id="btnSweepCsv" class="tf7-ps-btn" ${lastResults.length ? '' : 'disabled'}>CSV İndir</button>
            <button type="button" id="btnSweepPush" class="tf7-ps-btn tf7-ps-btn-accent" ${lastResults.length ? '' : 'disabled'}>Deney Tablosuna Aktar</button>
          </div>
        </div>
      </div>
    `;

    root.querySelector('#btnCloseParamSweep')?.addEventListener('click', close);
    root.querySelector('#psParamSelect')?.addEventListener('change', (ev) => {
      selectedParamId = ev.target.value;
    });
    root.querySelector('#psMetricSelect')?.addEventListener('change', (ev) => {
      selectedMetricIdx = Number(ev.target.value);
    });
    root.querySelectorAll('[data-ps-steps]').forEach((btn) => {
      btn.addEventListener('click', () => {
        stepCount = Number(btn.getAttribute('data-ps-steps')) || 7;
        render();
      });
    });
    root.querySelectorAll('[data-ps-fit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        fitMode = btn.getAttribute('data-ps-fit') || 'auto';
        render();
      });
    });
    root.querySelector('#btnRunParamSweep')?.addEventListener('click', runSweep);
    root.querySelector('#btnSweepCsv')?.addEventListener('click', downloadCSV);
    root.querySelector('#btnSweepPush')?.addEventListener('click', pushToDataTable);

    const canvas = root.querySelector('#psSweepCanvas');
    requestAnimationFrame(() => drawSweepChart(canvas, lastResults, lastMeta, fit));
  }

  function pickDefaultMetric(sim, liveState, ctrl, metrics) {
    if (!ctrl || !metrics.length) return 0;
    const values = generateSweepValues(ctrl, 2);
    const mLow = runIsolatedSimulation(sim, liveState, ctrl.id, values[0]);
    const mHigh = runIsolatedSimulation(sim, liveState, ctrl.id, values.at(-1));
    for (const m of metrics) {
      const y1 = parseNumericMetric(findMetric(mLow, m)?.value);
      const y2 = parseNumericMetric(findMetric(mHigh, m)?.value);
      if (Number.isFinite(y1) && Number.isFinite(y2) && Math.abs(y2 - y1) > 1e-6) {
        return m.idx;
      }
    }
    return metrics[0].idx;
  }

  function open() {
    const root = ensureModal();
    const sim = getActiveSim?.();
    const liveState = getSimState?.();
    if (!lastMeta || !sim || lastMeta.simCode !== sim.code) {
      lastResults = [];
      lastMeta = null;
      const ctrls = sim && liveState ? getNumericControls(sim, liveState) : [];
      const metrics = sim && liveState ? getCandidateMetrics(sim, liveState) : [];
      selectedParamId = ctrls[0]?.id || '';
      selectedMetricIdx = ctrls[0] ? pickDefaultMetric(sim, liveState, ctrls[0], metrics) : (metrics[0]?.idx ?? 0);
    }
    root.style.display = 'flex';
    render();
    onAnnounce?.('Otomatik parametre süpürücü açıldı.');
  }

  function close() {
    if (modalEl) modalEl.style.display = 'none';
  }

  return { open, close };
}
