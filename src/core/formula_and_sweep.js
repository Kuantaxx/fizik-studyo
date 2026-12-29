import { solveIceWaterEquilibrium } from './ice_water.js';
/**
 * TYMM Fizik Stüdyo — Canlı Adım Adım Formül Çözücü (#2) & Otomatik Parametre Süpürücü (#4)
 *
 * TF-7 tasarım diliyle tam uyumlu iki bağımsız modül:
 *  1. createFormulaSolverPanel({ getActiveSim, getSimState, onAnnounce })
 *     -> { open, close, toggle, refresh, isOpen }
 *  2. createParamSweepModal({ getActiveSim, getSimState, computeCurveFit, onPushRows, onAnnounce })
 *     -> { open, close }
 */
import { dispersionCauchyIndex } from '../sims/grade11/extra_tymm_b.js';
import { isControlVisible } from '../sims/meta_helpers.js';
import { evalBallastAt, solveWallThermal } from '../sims/grade9/enrichment_tymm.js';
import { formatMathHTML, formatFormulaDisplayHTML, drawRichCtxText } from './canvas2d.js';
import { captureFocusOpener, focusDialogInitial, restoreFocusOpener, trapDialogTabKey } from './dialog_focus.js';

import {
  CONST, uTubeBalance, airfoilFlow, PLANETS, bankedTurnBalance, conicalPendulum, deg2rad, ledCircuit, liquidHeating,
  rad2deg, solveOptics, solveSnell, workbenchForces, electromagnetState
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
      padding: 8px 10px;
      border-radius: var(--tf7-r, 4px);
      background: var(--tf7-panel, #F3F1EB);
      border-left: 3px solid var(--tf7-orange, #0F6B63);
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-variant-numeric: tabular-nums;
      font-size: 12.5px;
      font-weight: 700;
      color: var(--tf7-ink, #15171A);
      margin-bottom: 6px;
      line-height: 1.65;
      word-break: break-word;
    }
    .math-eq-group {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 10px;
    }
    .math-eq-chip {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 2px;
      padding: 2px 7px;
      border-radius: 4px;
      background: var(--tf7-panel2, rgba(21, 23, 26, 0.05));
      border: 1px solid var(--tf7-seam, #CFCAC0);
    }
    .math-frac {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      vertical-align: middle;
      margin: 0 0.22em;
      line-height: 1.1;
      font-size: 0.9em;
    }
    .math-frac-compact {
      font-size: 0.76em;
      margin: 0 0.14em;
      line-height: 1.02;
    }
    .math-num {
      padding: 0 3px 1px;
      border-bottom: 1.25px solid currentColor;
      text-align: center;
    }
    .math-den {
      padding: 1px 3px 0;
      text-align: center;
    }
    .math-sqrt {
      display: inline-flex;
      align-items: stretch;
      vertical-align: middle;
      margin: 0 0.14em;
    }
    .math-sqrt-sign {
      font-size: 1.15em;
      line-height: 1;
      padding-right: 1px;
      display: inline-flex;
      align-items: flex-end;
    }
    .math-radicand {
      border-top: 1.3px solid currentColor;
      padding: 1px 3px 0 2px;
      line-height: 1.2;
      display: inline-flex;
      align-items: center;
    }
    .math-vec {
      position: relative;
      display: inline-block;
      padding-top: 0.14em;
    }
    .math-vec::before {
      content: '→';
      position: absolute;
      top: -0.52em;
      left: 50%;
      transform: translateX(-50%);
      font-size: 0.62em;
      line-height: 1;
      font-style: normal;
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
      padding: 6px 8px;
      border-radius: 3px;
      background: var(--tf7-panel, #F3F1EB);
      border: 1px solid var(--tf7-seam, #CFCAC0);
      font-size: 12px;
      line-height: 1.6;
      color: var(--tf7-ink2, #32373D);
    }
    .tf7-fs-step-label {
      display: block;
      font-size: 10.5px;
      font-weight: 700;
      color: var(--tf7-mut, #50565E);
      margin-bottom: 2px;
    }
    .tf7-fs-step-math {
      display: block;
      font-family: var(--tf7-mono, 'Space Mono', monospace);
      font-variant-numeric: tabular-nums;
      font-size: 11.5px;
      color: var(--tf7-ink, #15171A);
      line-height: 1.65;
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

const MEDIUM_N = { water: 1.33, glass: 1.50, diamond: 2.42, oil: 1.47, air: 1.00 };
const HOOK_K = { a: 20, b: 40, c: 75 };
const RESISTIVITY_MAP = { copper: 1.68e-8, aluminum: 2.82e-8, tungsten: 5.6e-8, nichrome: 1.1e-6, iron: 9.71e-8 };

export function buildPhysicsSolution(sim, state, measure) {
  const code = String(sim?.code || '');
  const choice = id => {
    const ctrl = sim.controls?.find(item => item.id === id);
    return ctrl?.options?.find(item => item.value === (state?.[id] ?? ctrl.default))?.label ?? '—';
  };
  const t = numCtrl(state, 't', 0);
  const g0 = CONST.g;

  // --- 11.1.1 / 11.1.2 / 11.1.3 / 11.1.8: Serbest Düşme, Atışlar & Limit Hız ---
  if (code === 'FİZ.11.1.1' || code === 'FİZ.11.1.2') {
    const H = numCtrl(state, 'H', 45);
    const g = numCtrl(state, 'g', 10);
    const tFlight = Math.sqrt((2 * Math.max(0, H)) / Math.max(0.1, g));
    const tEff = Math.min(numCtrl(state, 'simT', t), tFlight);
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
    const g = (PLANETS[state?.planet] || PLANETS.earth).g;
    const vacuum = Number(state?.vacuum ?? 1) === 1;
    const tFall = Math.sqrt((2 * H) / g);
    const vHit = g * tFall;
    const vLimF = Math.sqrt(g / 2.2);
    const tFeather = vacuum ? tFall : (vLimF / g) * Math.acosh(Math.exp((g * H) / (vLimF * vLimF)));
    const steps = [
      { label: vacuum ? 'Serbest Düşme Süresi (Bilye ve Tüy)' : 'Bilye Serbest Düşme Süresi', math: `t_bilye = √(2 × ${fmt(H)} / ${fmt(g)}) = ${fmt(tFall)} s` },
      { label: 'Bilye Çarpma Sürati', math: `v = √(2 × ${fmt(g)} × ${fmt(H)}) ≈ ${fmt(vHit)} m/s` }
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

  if (code === 'FİZ.11.1.2-dusey') {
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
    const tEff = Math.min(numCtrl(state, 'simT', t), tFlight);
    const vy = -g * tEff;
    const vMag = Math.hypot(v0x, vy);
    return {
      formula: 't_uçuş = √(2H / g)   |   x_menzil = v₀x·t_uçuş   |   v = √(v₀x² + (g·t)²)',
      steps: [
        { label: 'Düşey Hareketten Uçuş Süresi', math: `t_uçuş = √(2 × ${fmt(H)} / ${fmt(g)}) = ${fmt(tFlight)} s` },
        { label: 'Yatay Menzil (v_x sabit)', math: `x = ${fmt(v0x)} × √(2 × ${fmt(H)} / ${fmt(g)}) ≈ ${fmt(range)} m` },
        { label: `Bileşke Hız (t = ${fmt(tEff)} s)`, math: `v_y = −${fmt(g)}×${fmt(tEff)} = ${fmt(vy)} m/s  ⇒  |v| = √(${fmt(v0x)}² + (${fmt(vy)})²) = ${fmt(vMag)} m/s` }
      ]
    };
  }

  if (code === 'FİZ.11.1.3-egik') {
    const v0 = numCtrl(state, 'v0', 18);
    const theta = numCtrl(state, 'theta', 45);
    const h0 = numCtrl(state, 'h0', 0);
    const g = numCtrl(state, 'g', 10.0);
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
    if (state.lawMode === 'first') {
      const v0 = numCtrl(state, 'v0', 4);
      const muK = numCtrl(state, 'muK', 0.25);
      const elapsed = numCtrl(state, 'simT');
      const v = numCtrl(state, 'v', Math.max(0, v0 - muK * g0 * elapsed));
      const a = numCtrl(state, 'a', v > 1e-6 ? -muK * g0 : 0);
      return {
        formula: 'ΣF = m·a   |   ΣF = 0 ise hız sabittir',
        steps: [
          { label: 'Anlık Hız', math: `v = max(0, ${fmt(v0)} − ${fmt(muK)} × ${fmt(g0)} × ${fmt(elapsed)}) = ${fmt(v)} m/s` },
          { label: v > 1e-6 ? 'Hareket Sırasında' : 'Durduktan Sonra', math: `a = ${fmt(a)} m/s²   |   |ΣF| = m₁·|a| = ${fmt(m1 * Math.abs(a))} N` }
        ]
      };
    }
    if (state.lawMode === 'third') {
      const force = numCtrl(state, 'fPush', 25);
      return {
        formula: 'F₁→₂ = −F₂→₁   |   |a| = |F| / m',
        steps: [
          { label: 'Birinci Cisim (Sola)', math: `|a₁| = ${fmt(force)} / ${fmt(m1)} = ${fmt(force / m1)} m/s²` },
          { label: 'İkinci Cisim (Sağa)', math: `|a₂| = ${fmt(force)} / ${fmt(m2)} = ${fmt(force / m2)} m/s²` }
        ]
      };
    }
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

  // --- 11.1.9 / 11.1.10: Düzgün Çembersel Hareket & Virajlar ---
  if (code === 'FİZ.11.1.9') {
    const r = numCtrl(state, 'r', 2.4);
    const omega = numCtrl(state, 'omega', 2);
    const m = numCtrl(state, 'm', 1.5);
    const isCutMode = state?.activeScreen === 'cut' || Number(state?.cut) === 1;
    const isCut = isCutMode && Number(state?.cut) === 1;
    const v = omega * r;
    const ac = isCut ? 0 : omega * omega * r;
    const Fc = isCut ? 0 : m * ac;
    const T = omega > 0 ? (2 * Math.PI) / omega : Infinity;
    if (!isCutMode) {
      return {
        formula: 'v = ω·r = 2π·r / T   |   r ⊥ v (90°)   |   |v| = sabit',
        note: 'Düzgün çembersel hareket yapan tüm cisimlerde yörünge yarıçapı sabit, çizgisel hız vektörü her noktada yörüngeye teğet ve yarıçapa diktir.',
        steps: [
          { label: 'Yörünge Çevresi ve Periyot', math: `2π·r = 2π × ${fmt(r)} = ${fmt(2 * Math.PI * r)} m  |  T = 2π / ${fmt(omega)} = ${fmt(T)} s` },
          { label: 'Çizgisel Sürat (Sabit Büyüklük, Değişen Yön)', math: `v = ω·r = ${fmt(omega)} × ${fmt(r)} = ${fmt(v)} m/s` }
        ]
      };
    }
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
    if (state?.activeScreen !== 'banked') {
      const r = numCtrl(state, 'rModel', 1.5);
      const T = numCtrl(state, 'period', 2.0);
      const m = numCtrl(state, 'mass', 2.0);
      const f = 1 / Math.max(0.1, T);
      const omega = (2 * Math.PI) / Math.max(0.1, T);
      const v = omega * r;
      const ac = omega * omega * r;
      const Fm = m * ac;
      return {
        formula: 'f = 1/T  |  ω = 2π/T  |  v = ω·r = 2πr/T  |  a_m = v²/r = ω²·r  |  F_m = m·a_m',
        steps: [
          { label: 'Frekans ve Açısal Hız', math: `f = 1 / ${fmt(T)} = ${fmt(f)} Hz  |  ω = 2π / ${fmt(T)} = ${fmt(omega)} rad/s` },
          { label: 'Çizgisel Sürat ve Merkezcil İvme', math: `v = ${fmt(omega)} × ${fmt(r)} = ${fmt(v)} m/s  |  a_m = (${fmt(v)})² / ${fmt(r)} = ${fmt(ac)} m/s²` },
          { label: 'Merkezcil Kuvvet', math: `F_m = ${fmt(m)} × ${fmt(ac)} = ${fmt(Fm)} N` }
        ]
      };
    }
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

  if (code === 'FİZ.11.1.10-yatay') {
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

  if (code === 'FİZ.11.1.9-konik') {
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

  if (code === 'FİZ.11.1.9-silindir') {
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
    const component = v => Math.abs(v) < 1e-10 ? 0 : v;
    const rx = component(magA * Math.cos(deg2rad(angA)) + magB * Math.cos(deg2rad(angB)));
    const ry = component(magA * Math.sin(deg2rad(angA)) + magB * Math.sin(deg2rad(angB)));
    const R = Math.hypot(rx, ry);
    const degrees = (rad2deg(Math.atan2(ry, rx)) + 360) % 360;
    const angle = R < 1e-9 ? 'Tanımsız' : `${fmt((Math.round(degrees * 10) % 3600) / 10, 1)}°`;
    return {
      formula: 'R_x = A·cosθ_A + B·cosθ_B   |   R_y = A·sinθ_A + B·sinθ_B   |   |R| = √(R_x² + R_y²)',
      steps: [
        { label: 'Yatay ve Düşey Bileşenler', math: `R_x = ${fmt(magA)}·cos${fmt(angA)}° + ${fmt(magB)}·cos${fmt(angB)}° = ${fmt(rx)} N  |  R_y = ${fmt(ry)} N` },
        { label: 'Bileşke Büyüklük ve Açı', math: `|R| = √((${fmt(rx)})² + (${fmt(ry)})²) = ${fmt(R)} N  |  θ_R = ${angle}` }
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
    const tNow = numCtrl(state, 'simT', t);
    const vRel = vA - vB;
    const tMeet = vRel > 0 ? xB0 / vRel : Infinity;
    return {
      formula: 'x_A = v_A·t   |   x_B = x_B0 + v_B·t   |   t_karşılaşma = x_B0 / (v_A − v_B)',
      steps: [
        { label: 'Bağıl Hız ve Karşılaşma', math: `v_bağıl = ${fmt(vA)} − ${fmt(vB)} = ${fmt(vRel)} m/s  ⇒  t_k = ${vRel > 0 ? `${fmt(xB0)}/${fmt(vRel)} = ${fmt(tMeet)} s` : 'Yetişemez'}` },
        { label: `Anlık Konumlar (t = ${fmt(tNow)} s)`, math: `x_A = ${fmt(vA * tNow)} m  |  x_B = ${fmt(xB0)} + ${fmt(vB)}×${fmt(tNow)} = ${fmt(xB0 + vB * tNow)} m` }
      ]
    };
  }

  if (code === 'FİZ.10.1.2') {
    const v0 = numCtrl(state, 'v0', 2);
    const a = numCtrl(state, 'a', 2.5);
    const tNow = numCtrl(state, 'simT', t);
    const vNow = v0 + a * tNow;
    const dx = v0 * tNow + 0.5 * a * tNow * tNow;
    const vAvg = (v0 + vNow) / 2;
    return {
      formula: 'v = v₀ + a·t   |   Δx = v₀·t + ½·a·t²   |   v_ort = (v₀ + v) / 2',
      steps: [
        { label: `Anlık Hız (t = ${fmt(tNow)} s)`, math: `v = ${fmt(v0)} + ${fmt(a)} × ${fmt(tNow)} = ${fmt(vNow)} m/s` },
        { label: 'Yer Değiştirme ve Ortalama Hız', math: `Δx = ${fmt(v0)}×${fmt(tNow)} + ½×${fmt(a)}×(${fmt(tNow)})² = ${fmt(dx)} m  |  v_ort = ${fmt(vAvg)} m/s` }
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
    const g = numCtrl(state, 'gravity', 10);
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
    const refY = numCtrl(state, 'refY', 0);
    const { h2, pLeft, pRight } = uTubeBalance({ h1, rho1, rho2, refY });
    const pRef = (rho1 * g0 * (h1 / 100)) / 1000;
    return {
      formula: 'ρ₁·g·h₁ = ρ₂·g·h₂   ⇒   h₂ = (ρ₁ / ρ₂)·h₁',
      steps: [
        { label: 'Basınç Eşitliğinden Sağ Kol', math: `h₂ = (${fmt(rho1, 0)} / ${fmt(rho2, 0)}) × ${fmt(h1)} = ${fmt(h2)} cm` },
        { label: 'Sıvıların temas düzeyindeki gösterge basıncı', math: `P = ${fmt(rho1, 0)} × ${fmt(g0)} × ${fmt(h1 / 100)} = ${fmt(1000 * pRef)} Pa ≈ ${fmt(pRef)} kPa` },
        { label: `Seçilen seviye (y = ${fmt(refY)} cm)`, math: `P_sol = ${fmt(pLeft, 4)} kPa  |  P_sağ = ${fmt(pRight, 4)} kPa` }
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
        { label: 'Pascal Basıncı ve Çıkış Kuvveti', math: `P = ${fmt(f1)} / ${fmt(a1)} = ${fmt(P)} Pa ≈ ${fmt(P / 1000)} kPa  ⇒  F₂ = ${fmt(f1)} × (${fmt(a2)}/${fmt(a1)}) = ${fmt(f2, 0)} N` },
        { label: 'Hacim ve İş Korunumu', math: `h₂ = ${fmt(h1)} m × (${fmt(a1, 4)}/${fmt(a2, 4)}) ≈ ${fmt(h2 * 100)} cm  |  W = F₁·h₁ = ${fmt(f1 * h1)} J` }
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
    const pAtm = CONST.P_atm * Math.exp(-alt / 8400);
    const hVert = 0.76 * (pAtm / CONST.P_atm) * (CONST.rho_hg / rho);
    return {
      formula: 'P_0 = ρ·g·h_dikey   ⇒   h_dikey = P_0 / (ρ·g)   (1 atm = 76 cm Hg)',
      steps: [
        { label: 'Rakıma Bağlı Açık Hava Basıncı', math: `h_rakım = ${fmt(alt, 0)} m  ⇒  P₀ ≈ ${fmt(pAtm / 1000)} kPa` },
        { label: 'Dikey Sıvı Yüksekliği (Eğimden Bağımsız)', math: `h = 76 cm × (P₀ / P_atm) × (13600 / ${fmt(rho, 0)}) = ${fmt(hVert * 100)} cm` }
      ]
    };
  }

  if (code === 'FİZ.9.3.5' || code === 'FİZ.9.3.6') {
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
    const isDynamo = state?.suspendMode === 'dynamo';
    const immersion = Math.max(0, Math.min(100, numCtrl(state, 'immersion', 100))) / 100;
    const V = volL / 1000;
    const G = rhoObj * V * g0;
    const maxFloatFrac = rhoObj < rhoFluid ? rhoObj / Math.max(1, rhoFluid) : 1;
    const subFrac = isDynamo ? Math.min(immersion, maxFloatFrac) : maxFloatFrac;
    const vSub = V * subFrac;
    const Fk = rhoFluid * vSub * g0;
    const support = Math.max(0, G - Fk);
    const steps = [
      { label: 'Cisim Ağırlığı', math: `G = ${fmt(rhoObj, 0)} × ${fmt(V, 4)} × ${fmt(g0)} = ${fmt(G)} N` },
      { label: 'Arşimet Kaldırma Kuvveti', math: `F_k = ${fmt(rhoFluid, 0)} × ${fmt(vSub, 4)} × ${fmt(g0)} = ${fmt(Fk)} N` }
    ];
    if (isDynamo) {
      steps.push({ label: 'Dinamometre Okuması', math: `T = G − F_k = ${fmt(support)} N` });
    } else if (rhoObj > rhoFluid) {
      steps.push({ label: 'Taban Tepki Kuvveti', math: `N = G − F_k = ${fmt(support)} N` });
    }
    return {
      formula: isDynamo
        ? 'G = ρ_cisim·V·g   |   F_k = ρ_sıvı·V_batan·g   |   T = G − F_k'
        : 'G = ρ_cisim·V·g   |   F_k = ρ_sıvı·V_batan·g',
      steps
    };
  }

  if (code === 'FİZ.9.3.7' || code === 'FİZ.9.3.7-kanat') {
    if (code === 'FİZ.9.3.7-kanat') {
      const rho = numCtrl(state, 'rhoAir', 1.2);
      const vAir = numCtrl(state, 'vAir', 42);
      const { isRoof, vTop, vBot, deltaP: dP, fLift } = airfoilFlow(state);
      const fLiftKN = fLift / 1000;
      const vRef = isRoof ? vAir : vBot;
      return {
        formula: isRoof
          ? 'P_iç − P_üst = ½·ρ·(v_üst² − v_rüzgâr²)   |   F_kaldırma = ΔP·A (A = 10 m²)'
          : 'P_alt − P_üst = ½·ρ·(v_üst² − v_alt²)   |   F_kaldırma = ΔP·A (A = 12 m²)',
        note: isRoof
          ? 'Fırtınada evin içindeki durgun hava açık hava basıncına (P_∞) yakındır; çatı üzerindeki basınç farkı ΔP = ½·ρ·(v_üst² − v_rüzgâr²) ile bulunur.'
          : undefined,
        steps: [
          { label: 'Yüzey Hava Hızları', math: isRoof ? `v_üst = ${fmt(vTop, 1)} m/s  |  v_rüzgâr = ${fmt(vAir, 1)} m/s` : `v_üst = ${fmt(vTop, 1)} m/s  |  v_alt = ${fmt(vBot, 1)} m/s` },
          { label: 'Bernoulli Basınç Farkı ve Kaldırma Kuvveti', math: `ΔP = ½ × ${fmt(rho)} × (${fmt(vTop, 1)}² − ${fmt(vRef, 1)}²) = ${fmt(dP, 0)} Pa  ⇒  F = ${fmt(fLiftKN)} kN` }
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
        { label: 'Bernoulli Basınç Düşüşü', math: `ΔP = ½×1000×(${fmt(v2)}² − ${fmt(v1)}²) ≈ ${fmt(1000 * dPkPa)} Pa ≈ ${fmt(dPkPa)} kPa  ⇒  P₂ = ${fmt(p2)} kPa` }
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
      const eq = solveIceWaterEquilibrium(mw, tw, mi, ti);
      const melt = eq.phaseDir === 'melt';
      const full = eq.regime.startsWith('full');
      const phaseHeat = eq.mPhaseChange * 334;
      const balance = melt
        ? 'Q_su = Q_buz + m_eriyen·L' + (full ? ' + (m_su + m_buz)·c_su·T_d' : '')
        : 'Q_su + m_donan·L' + (full ? ' + (m_su + m_buz)·c_buz·|T_d|' : '') + ' = Q_buz';
      return {
        formula: balance,
        steps: [
          { label: 'Suyun 0 °C’ye soğuması', math: `Q_su = ${fmt(mw)}×4.184×${fmt(tw)} = ${fmt(qHotMax)} kJ` },
          { label: 'Buzun 0 °C’ye ısınması', math: `Q_buz = ${fmt(mi)}×2.1×${fmt(Math.abs(ti))} = ${fmt(qIceZero)} kJ` },
          { label: melt ? 'Eriyen buz' : 'Donan su', math: `m·L = ${fmt(eq.mPhaseChange, 4)}×334 ≈ ${fmt(phaseHeat)} kJ` },
          { label: eq.regimeLabel, math: `T_d = ${fmt(eq.tEq)} °C` }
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
    const phi = numCtrl(state, 'phi', 0);
    const tau2 = r2 * Math.cos(phi) * m2 * g0;
    return {
      formula: 'τ = r·F·sinθ   |   Στ = τ₂ − τ₁',
      steps: [
        { label: 'Uygulanan Kuvvet Torku', math: `τ₁ = ${fmt(r1)} × ${fmt(F)} × sin(${fmt(theta)}°) = ${fmt(tau1)} N·m` },
        { label: 'Ağırlık Torku ve Net Tork', math: `τ₂ = ${fmt(r2)} × cos(${fmt(rad2deg(phi))}°) × ${fmt(m2)} × ${fmt(g0)} = ${fmt(tau2)} N·m  ⇒  Στ = ${fmt(tau2 - tau1)} N·m` }
      ]
    };
  }

  if (code === 'FİZ.12.1.3') {
    const m1 = Math.max(0.1, numCtrl(state, 'm1', 2));
    const v1 = numCtrl(state, 'v1i', 4);
    const m2 = Math.max(0.1, numCtrl(state, 'm2', 2));
    const v2 = numCtrl(state, 'v2i', 0);
    const e = Math.max(0, Math.min(1, numCtrl(state, 'e', 1)));
    const dtS = Math.max(0.001, numCtrl(state, 'contactMs', 50) * 1e-3);
    const mSum = m1 + m2;
    const pTot = m1 * v1 + m2 * v2;
    const v1f = (m1 * v1 + m2 * v2 - m2 * e * (v1 - v2)) / mSum;
    const v2f = (m1 * v1 + m2 * v2 + m1 * e * (v1 - v2)) / mSum;
    const impulse = m1 * (v1f - v1);
    const fAvg = impulse / dtS;
    const Ek1 = 0.5 * m1 * v1 * v1 + 0.5 * m2 * v2 * v2;
    const Ek2 = 0.5 * m1 * v1f * v1f + 0.5 * m2 * v2f * v2f;
    const dEk = Ek2 - Ek1;
    return {
      formula: 'p_top = m₁v₁ + m₂v₂   |   e = (v₂′ − v₁′)/(v₁ − v₂)   |   I = F_ort·Δt = Δp',
      steps: [
        { label: 'Toplam Momentum (Korunur)', math: `p_top = ${fmt(m1)}×${fmt(v1)} + ${fmt(m2)}×${fmt(v2)} = ${fmt(pTot)} kg·m/s` },
        { label: `Çarpışma Sonrası Hızlar (e = ${fmt(e)})`, math: `v₁′ = ${fmt(v1f)} m/s  |  v₂′ = ${fmt(v2f)} m/s` },
        { label: `İtme ve Ortalama Kuvvet (Δt = ${fmt(dtS * 1000, 0)} ms)`, math: `I₁ = Δp₁ = ${fmt(impulse)} N·s  ⇒  F_ort = ${fmt(fAvg, 1)} N` },
        { label: 'Kinetik Enerji Değişimi', math: `Eₖ,ilk = ${fmt(Ek1)} J  →  Eₖ,son = ${fmt(Ek2)} J  (ΔEₖ = ${fmt(dEk)} J)` }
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
    const Rlamp = 2;
    const current = V / (Rwire + Rlamp);
    return {
      formula: 'R = ρ·(L / A)   |   I = V / R_eş',
      steps: [
        { label: 'Tel Direnci (Pouillet Yasası)', math: `R_tel = (${fmt(rho, 2)}) × (${fmt(L)} / (${fmt(A_mm2)}×10⁻⁶)) = ${fmt(Rwire, 4)} Ω` },
        { label: 'Seri bağlı 2 Ω lambadan geçen akım', math: `I = V / (R_tel + R_lamba) = ${fmt(V)} / (${fmt(Rwire, 4)} + ${Rlamp}) ≈ ${fmt(current)} A` },
        { label: 'Lamba gücü', math: `P = I²·R_lamba ≈ ${fmt(current ** 2 * Rlamp, 1)} W` }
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
    const k = CONST.k_e;
    const F = (k * Math.abs(q1 * 1e-6 * q2 * 1e-6)) / Math.max(1e-4, d * d);
    return {
      formula: 'F = k·|q₁·q₂| / d²   (k = 9×10⁹ N·m²/C²)',
      steps: [
        { label: 'Coulomb Kuvveti', math: `F = 9×10⁹ × |${fmt(q1)}×10⁻⁶ × ${fmt(q2)}×10⁻⁶| / (${fmt(d)})² = ${fmt(F * 1000)} mN` },
        { label: 'Etkileşim Yönü', math: q1 * q2 === 0 ? 'En az bir yük sıfır olduğundan Coulomb kuvveti yoktur.' : q1 * q2 < 0 ? 'Zıt işaretli yükler ⇒ Çekme kuvveti' : 'Aynı işaretli yükler ⇒ İtme kuvveti' }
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
      formula: '|F| / L = μ₀·|I₁·I₂| / (2π·d)',
      note: I1 * I2 === 0 ? 'Akımlardan biri sıfırsa teller arasında manyetik kuvvet oluşmaz.'
        : I1 * I2 > 0 ? 'Aynı yönlü akımlar birbirini çeker.' : 'Zıt yönlü akımlar birbirini iter.',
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
    const RL = state?.lesson === 'advanced' ? numCtrl(state, 'RL', 60) : 60;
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
    const screen = state?.activeScreen || sim.screens[0].id;
    if (screen === 'periscope') {
      return {
        formula: 'θ_yansıma = θ_gelme = 45°   |   İki paralel ayna ⇒ ışın doğrultusunu korur',
        steps: [
          { label: 'Üst ve Alt Ayna Yansımaları', math: 'θ₁ = θ₁′ = 45° (90° sapma)  ⇒  θ₂ = θ₂′ = 45° (90° geri dönüş)' },
          { label: 'Periskop Görüntüsü', math: 'Görüntü düz, sanal ve cisimle aynı doğrultuda gözlemciye ulaşır.' }
        ]
      };
    }
    const th = numCtrl(state, 'thetaI', 35);
    const dObj = numCtrl(state, 'dObj', 2.8);
    const hObj = numCtrl(state, 'hObj', 1.5);
    const steps = [];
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
        { label: 'Sınır Açısı', math: Number.isFinite(thetaC) ? `sin(θ_sınır) = ${fmt(n2)}/${fmt(n1)} ⇒ θ_sınır = ${fmt(thetaC, 1)}°` : 'n₁ ≤ n₂ olduğundan tam yansıma / sınır açısı yoktur' }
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
      formula: 'sin(θ_sınır) = n_kılıf / n_çekirdek   |   NA = √(n_çekirdek² − n_kılıf²)',
      steps: [
        { label: 'Tam Yansıma Sınır Açısı', math: `sin(θ_sınır) = ${fmt(nClad)} / ${fmt(nCore)} ⇒ θ_sınır = ${fmt(criticalDeg, 1)}°` },
        { label: 'Sayısal Açıklık (NA)', math: `NA = √(${fmt(nCore)}² − ${fmt(nClad)}²) = ${fmt(na)}` }
      ]
    };
  }

  // --- 12.4.*: Modern Fizik ---
  if (code === 'FİZ.12.4.1') {
    const T = numCtrl(state, 'T', 3200);
    const lamMax = 2.89777e6 / Math.max(100, T);
    const ePeak = 1240 / lamMax;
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
    const Ef = 1240 / Math.max(10, lam);
    const EkMax = Math.max(0, Ef - W0);
    const lam0 = 1240 / W0;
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
      formula: 'N(t) = N₀ · (½)^(t / T_½)',
      steps: [
        { label: 'Bozunma Sabiti ve Geçen Yarı Ömür', math: `λ = 0.693 / ${fmt(half)} = ${fmt(k, 3)} s⁻¹  |  t / T_½ = ${fmt(nHalf)}` },
        { label: 'Kuramsal Kalan Çekirdek', math: `N(${fmt(t)}) = 100 × (½)^(${fmt(nHalf)}) = ${fmt(nExpect, 1)}` }
      ]
    };
  }

  if (code === 'FİZ.9.1.1') {
    if (state.activeScreen === 'synthesis') {
      return { formula: 'Fizik; madde, enerji, uzay ve zaman arasındaki etkileşimleri inceleyen temel bilimdir.', steps: [] };
    }
    const wIdx = Math.round(numCtrl(state, 'worldIdx', 0));
    const mOut = (measure ?? sim.measure(state)).metrics || [];
    if (wIdx === 0) {
      const L = numCtrl(state, 'stringLen', 52);
      const f = 9588 / Math.max(20, L);
      return {
        formula: 'f ∝ 1 / L   (Etkin tel boyu kısaldıkça titreşim frekansı artar)',
        steps: [
          { label: 'Etkin Tel Boyu ve Frekans', math: `L = ${fmt(L, 0)} cm  ⇒  f ≈ ${fmt(f, 0)} Hz` },
          { label: 'Ortak Fizik Unsurları', math: 'Madde (çelik tel) · Enerji (ses dalgası) · Uzay (L) · Zaman (T = 1/f)' }
        ]
      };
    }
    if (wIdx === 1) {
      const d = numCtrl(state, 'objDist', 2.2);
      const fp = numCtrl(state, 'lensFocus', 38);
      return {
        formula: '1 / f = 1 / d_cisim + 1 / d_retina   (Göz Merceği Uyumu)',
        steps: [
          { label: 'Odaklama Durumu', math: `Cisim uzaklığı = ${fmt(d, 1)} m  |  Mercek ayarı = %${fmt(fp, 0)}` },
          { label: 'Retina Görüntüsü', math: `${mOut[2]?.label || 'Netlik'}: ${mOut[2]?.value || '—'} ${mOut[2]?.unit || ''}` }
        ]
      };
    }
    if (wIdx === 3) {
      const T = numCtrl(state, 'tempC', 24);
      return {
        formula: 'T(K) = t(°C) + 273,15   (Bu modelde sıcaklık arttıkça şeker daha hızlı çözünür)',
        steps: [
          { label: 'Su Sıcaklığı ve Hız', math: `T = ${fmt(T, 0)} °C  ⇒  ${mOut[1]?.label} = ${mOut[1]?.value} ${mOut[1]?.unit || ''}` }
        ]
      };
    }
    return {
      formula: 'Madde · Enerji · Uzay · Zaman (Altı Disiplinde Ortak Fizik Yasaları)',
      steps: [
        { label: 'Canlı Ölçüm', math: mOut.slice(0, 3).map(x => `${x.label}: ${x.value} ${x.unit}`).join('  |  ') || 'Disiplin gözlemi aktif.' }
      ]
    };
  }

  if (code === 'FİZ.9.1.1-yontem') {
    const L = Math.max(0.05, numCtrl(state, 'length', 1));
    const m = numCtrl(state, 'mass', 1);
    const ang = numCtrl(state, 'angle', 12);
    const res = Math.max(0.001, numCtrl(state, 'resolution', 0.01));
    const T = 2 * Math.PI * Math.sqrt(L / g0);
    const tMeas = Math.round(T / res) * res;
    const errPct = (Math.abs(tMeas - T) / T) * 100;
    return {
      formula: 'T = 2π·√(L / g)   |   Bağıl Hata = |T_ölç − T| / T × 100',
      steps: [
        { label: 'Kuramsal Sarkaç Periyodu', math: `T = 2π·√(${fmt(L)} / ${fmt(g0)}) = ${fmt(T, 3)} s` },
        { label: `Ölçüm Çözünürlüğü (±${res} s)`, math: `T_ölç = ${tMeas.toFixed(res < 0.01 ? 3 : res < 0.1 ? 2 : 1)} s  ⇒  Hata = %${fmt(errPct, 2)}` },
        { label: 'Kontrol Değişkenleri', math: `m = ${fmt(m, 1)} kg, θ = ${fmt(ang, 0)}° (küçük açıda T bağımsızdır)` }
      ]
    };
  }

  if (code === 'FİZ.9.1.2') {
    const screen = state?.activeScreen || sim.screens?.[0]?.id || 'teardown';
    const dIdx = Math.round(numCtrl(state, 'deviceIdx', 0)) + 1;
    const cIdx = Math.round(numCtrl(state, 'caseIdx', 0)) + 1;
    const loadPct = numCtrl(state, 'loadPct', 65);
    return {
      formula: 'Fiziğin 8 Alt Dalı: Mekanik · Termodinamik · Elektromanyetizma · Optik · Katı Hâl · Atom · Nükleer · YEPF',
      steps: [
        {
          label: screen === 'classify' ? 'Sınıflandırılan Olay' : 'İncelenen Teknoloji Kesiti',
          math: screen === 'classify'
            ? `Olay #${cIdx} / 8`
            : `Cihaz #${dIdx} / 7  |  Çalışma Gücü = %${fmt(loadPct, 0)}`
        },
        { label: 'Sınıflandırma Kriteri', math: 'Aynı cihaz içinde birden fazla fizik alt dalı birlikte çalışır; ayrım fiziksel olaya göre yapılır.' }
      ]
    };
  }

  if (code === 'FİZ.9.1.3') {
    const screen = state?.activeScreen || sim.screens?.[0]?.id || 'bench';
    const scIdx = Math.max(0, Math.min(5, Math.round(numCtrl(state, 'scientistIdx', 0))));
    const mOut = (measure ?? sim.measure(state)).metrics || [];
    if (screen === 'compare') {
      return {
        formula: 'Bilimsel Yöntem: Gözlem · Hipotez · Kontrollü Deney · Kanıta Dayalı Çıkarım',
        steps: [
          { label: 'Karşılaştırma Özeti', math: mOut.slice(0, 3).map(x => `${x.label}: ${x.value} ${x.unit}`).join('  |  ') || 'Bilim insanları karşılaştırması' }
        ]
      };
    }
    if (scIdx === 0) {
      const dImg = numCtrl(state, 'screenCm', 28);
      return {
        formula: '|hᵢ| / hₒ = dᵢ / dₒ   (İbnülheysem · Karanlık Oda)',
        steps: [
          { label: 'Perde Uzaklığı', math: `dᵢ = ${fmt(dImg, 0)} cm  ⇒  |hᵢ| = 12 × ${fmt(dImg, 0)} / 30 = ${fmt(12 * dImg / 30, 1)} cm` },
          { label: 'Ölçüm', math: mOut.slice(1, 3).map(x => `${x.label}: ${x.value} ${x.unit}`).join('  |  ') }
        ]
      };
    }
    if (scIdx === 1) {
      const gPct = numCtrl(state, 'goldPct', 70);
      return {
        formula: 'ρ = m / V   (Hâzinî · Hikmet Terazisi Hidrostatik Tartım)',
        steps: [
          { label: 'Altın–Gümüş Alaşımı', math: `Altın oranı = %${fmt(gPct, 0)}  |  Gümüş = %${fmt(100 - gPct, 0)}` },
          { label: 'Özkütle Ölçümü', math: mOut.slice(1, 3).map(x => `${x.label}: ${x.value} ${x.unit}`).join('  |  ') }
        ]
      };
    }
    if (scIdx === 2) {
      const flow = numCtrl(state, 'flowPct', 65);
      return {
        formula: 'x(θ) = r·cosθ + √(L² − r²·sin²θ)   (El-Cezerî · Krank–Piston Pompası)',
        steps: [
          { label: 'Su Debisi', math: `Debi = %${fmt(flow, 0)}  ⇒  Çark dönmesi doğrusal piston hareketine çevrilir` },
          { label: 'Ölçüm', math: mOut.slice(1, 3).map(x => `${x.label}: ${x.value} ${x.unit}`).join('  |  ') }
        ]
      };
    }
    if (scIdx === 3) {
      const ang = numCtrl(state, 'rampDeg', 20);
      const aRamp = (5 / 7) * g0 * Math.sin(deg2rad(ang));
      const d1 = 0.5 * aRamp;
      return {
        formula: 'a = (5/7)·g·sinθ (dolu küre)   |   dₙ = (2n − 1)·d₁  (1 : 3 : 5)',
        steps: [
          { label: 'Galileo Eğik Düzlem İvmesi', math: `a = (5/7)×${fmt(g0)}×sin(${fmt(ang, 0)}°) = ${fmt(aRamp)} m/s²` },
          { label: 'Eşit Sürede Alınan Yollar', math: `d₁ = ${fmt(d1)} m,  d₂ = ${fmt(3 * d1)} m,  d₃ = ${fmt(5 * d1)} m` }
        ]
      };
    }
    if (scIdx === 4) {
      const apex = numCtrl(state, 'prismDeg', 45);
      return {
        formula: 'n₁·sinθ₁ = n₂(λ)·sinθ₂   (Newton · Prizma Kırılması ve Tayf)',
        steps: [
          { label: 'Prizma Tepe Açısı', math: `A = ${fmt(apex, 0)}°  ⇒  Mor ışık kırmızıdan daha fazla kırılır` },
          { label: 'Ölçüm', math: mOut.slice(1, 3).map(x => `${x.label}: ${x.value} ${x.unit}`).join('  |  ') }
        ]
      };
    }
    const f13 = numCtrl(state, 'lightFreq', 74);
    const eEv = f13 * 0.04136;
    return {
      formula: 'E_foton = h·f   |   Eₖ,max = h·f − W₀   (Einstein · Fotoelektrik)',
      steps: [
        { label: 'Foton Enerjisi', math: `f = ${fmt(f13 / 10, 1)}×10¹⁴ Hz  ⇒  E = ${fmt(eEv, 2)} eV (W₀ = 2.30 eV)` },
        { label: 'Fotoelektron', math: mOut.slice(1, 3).map(x => `${x.label}: ${x.value} ${x.unit}`).join('  |  ') }
      ]
    };
  }

  if (code === 'FİZ.9.1.4') {
    if (state.activeScreen === 'career') {
      return { formula: 'Kararını kurumun çalışma alanı ve birincil kaynak güvenilirliği ile gerekçelendir.', steps: [] };
    }
    const mIdx = Math.round(numCtrl(state, 'missionIdx', 0));
    const mOut = (measure ?? sim.measure(state)).metrics || [];
    const formulas = [
      'R = c·Δt / 2   (ASELSAN · AESA Radar Yankı Süresi)',
      'Δf / f₀ ≈ 10⁻¹⁵   (TÜBİTAK UME · Atom Saati Kararlılığı)',
      'I = I₀·e^(−μ·x)   (TENMAK · Radyasyon Zırhlama Soğurması)',
      'v = √(GM / r)   |   T = 2πr / v   (TUA · Millî Uydu Yörüngesi)',
      't = d / c   (NASA · Derin Uzay Işık Gecikmesi)',
      'Δt = d / c   (ESA · Galileo Uydu Navigasyonu)',
      'E_top = 2·E_demet   (CERN · Büyük Hadron Çarpıştırıcısı)'
    ];
    return {
      formula: formulas[mIdx] || formulas[0],
      steps: [
        { label: 'Görev Telemetrisi', math: mOut.slice(0, 3).map(x => `${x.label}: ${x.value} ${x.unit}`).join('  |  ') }
      ]
    };
  }

  if (code === 'FİZ.9.2.1') {
    const idx = Math.max(0, Math.min(4, Math.round(numCtrl(state, 'derived', 0))));
    const m = numCtrl(state, 'mVal', 5);
    const l = Math.max(0.1, numCtrl(state, 'lVal', 4));
    const ts = Math.max(0.1, numCtrl(state, 'tVal', 2));
    const defs = [
      { name: 'Kuvvet (F = m·l / t²)', val: (m * l) / (ts * ts), unit: 'N (kg·m/s²)', usesM: true },
      { name: 'Basınç (P = m / (l·t²))', val: m / (l * ts * ts), unit: 'Pa (kg/(m·s²))', usesM: true },
      { name: 'Enerji / İş (E = m·l² / t²)', val: (m * l * l) / (ts * ts), unit: 'J (kg·m²/s²)', usesM: true },
      { name: 'Güç (P = m·l² / t³)', val: (m * l * l) / (ts * ts * ts), unit: 'W (kg·m²/s³)', usesM: true },
      { name: 'Sürat (v = l / t)', val: l / ts, unit: 'm/s', usesM: false }
    ];
    const d = defs[idx] || defs[0];
    return {
      formula: 'Türetilmiş Nicelik = Mᵃ · Lᵇ · Tᶜ (SI Temel Birimleri)',
      steps: [
        { label: 'Temel Girdiler', math: d.usesM ? `m = ${fmt(m)} kg,  l = ${fmt(l)} m,  t = ${fmt(ts)} s` : `l = ${fmt(l)} m,  t = ${fmt(ts)} s` },
        { label: d.name, math: `Sonuç = ${fmt(d.val)} ${d.unit}` }
      ]
    };
  }

  if (code === 'FİZ.9.2.5') {
    const fKey = String(state?.force || 'strong');
    const map = {
      strong: { name: 'Güçlü Nükleer', rel: '1', range: '≈ 10⁻¹⁵ m', carrier: 'Gluon (g)' },
      electric: { name: 'Elektromanyetik', rel: '≈ 10⁻²', range: 'Sonsuz (∝ 1/r²)', carrier: 'Foton (γ)' },
      weak: { name: 'Zayıf Nükleer', rel: '≈ 10⁻⁶', range: '≈ 10⁻¹⁸ m', carrier: 'W±, Z⁰' },
      gravity: { name: 'Kütle Çekim', rel: '≈ 10⁻³⁹', range: 'Sonsuz (∝ 1/r²)', carrier: 'Kütle-enerji' }
    };
    const item = map[fKey] || map.strong;
    return {
      formula: 'F_güçlü > F_EM > F_zayıf > F_kütle çekim (çekirdek ölçeğinde)',
      steps: [
        { label: `Seçili Etkileşim: ${item.name}`, math: `Bağıl Şiddet: ${item.rel}  |  Menzil: ${item.range}` },
        { label: 'Etkileşim Aracısı / Kaynağı', math: item.carrier }
      ]
    };
  }

  if (code === 'FİZ.9.2.7') {
    return {
      formula: 'Nitel Sınıflandırma (Matematiksel model kullanılmaz)',
      steps: [
        { label: 'Öteleme', math: 'Cisim yönünü değiştirmeden bir noktadan diğerine yer değiştirir.' },
        { label: 'Dönme', math: 'Cisim sabit bir merkez/eksen çevresinde çembersel iz çizer.' },
        { label: 'Titreşim', math: 'Cisim bir denge konumu çevresinde düzenli gidip gelir.' },
        { label: 'Bileşik (Yuvarlanma)', math: 'Kaymadan yuvarlanan tekerlek hem ötelenir hem döner.' }
      ]
    };
  }

  if (code === 'FİZ.9.3.5-tasirma') {
    const rhoObj = numCtrl(state, 'rhoObj', 1600);
    const rhoFluid = numCtrl(state, 'rhoFluid', 1000);
    const volM3 = numCtrl(state, 'volL', 1.5) * 1e-3;
    const tethered = state?.mode === 'tethered';
    const G = rhoObj * volM3 * g0;
    const isFloating = !tethered && rhoObj < rhoFluid;
    const vSub = isFloating ? volM3 * (rhoObj / Math.max(1, rhoFluid)) : volM3;
    const Fk = rhoFluid * vSub * g0;
    const rawDelta = G - Fk;
    const scaleDelta = Math.abs(rawDelta) < 0.005 ? 0 : rawDelta;
    const statusNote = scaleDelta === 0
      ? 'Ağırlaşma yok'
      : scaleDelta > 0
        ? 'Batar, kap ağırlaşır'
        : 'İple bağlı hafif cisim, kap hafifler (ΔG = −T)';
    return {
      formula: 'Fₖ = ρ_sıvı · V_batan · g = G_taşan   |   ΔG_kap = G_cisim − G_taşan',
      steps: [
        { label: 'Cisim Ağırlığı ve Kaldırma Kuvveti', math: `G = ${fmt(G)} N  |  Fₖ = G_taşan = ${fmt(Fk)} N` },
        { label: 'Taşırma Kabı Ağırlaşması', math: `ΔG = ${fmt(G)} − ${fmt(Fk)} = ${scaleDelta > 0 ? '+' : ''}${fmt(scaleDelta)} N (${statusNote})` }
      ]
    };
  }

  if (code === 'FİZ.10.1.3') {
    const v0 = numCtrl(state, 'v0', 4);
    const a = numCtrl(state, 'a', 2);
    const tMax = Math.max(0.1, numCtrl(state, 'tMax', 6));
    const tEff = Math.min(numCtrl(state, 'simT', t), tMax);
    const vEnd = v0 + a * tMax;
    const xEnd = v0 * tMax + 0.5 * a * tMax * tMax;
    const vNow = v0 + a * tEff;
    const xNow = v0 * tEff + 0.5 * a * tEff * tEff;
    return {
      formula: 'v(t) = v₀ + a·t   |   x(t) = v₀·t + ½·a·t²   |   Alan(v–t) = Δx',
      steps: [
        { label: `Gözlem Sonu (t = ${fmt(tMax, 1)} s)`, math: `v = ${fmt(vEnd)} m/s  |  Δx = ${fmt(xEnd)} m` },
        { label: `Anlık Değerler (t = ${fmt(tEff)} s)`, math: `v(${fmt(tEff)}) = ${fmt(vNow)} m/s  |  x(${fmt(tEff)}) = ${fmt(xNow)} m` }
      ]
    };
  }

  if (code === 'FİZ.10.2.3') {
    const pIn = numCtrl(state, 'P_in', 500);
    const srcEff = { hydro: 0.78, wind: 0.42, solar: 0.22 }[state?.source] ?? 0.78;
    const loadEff = { led: 0.80, incandescent: 0.08, heater: 0.95 }[state?.loadType] ?? 0.80;
    const pEl = pIn * srcEff;
    const pOut = pEl * loadEff;
    const etaTot = srcEff * loadEff * 100;
    return {
      formula: 'P_elk = η₁·P_giriş   |   P_faydalı = η₂·P_elk   |   η_top = η₁·η₂',
      steps: [
        { label: 'Elektrik Üretim Aşaması', math: `P_elk = ${fmt(srcEff, 2)} × ${fmt(pIn, 0)} = ${fmt(pEl, 1)} W` },
        { label: 'Faydalı Çıkış ve Kayıp', math: `P_faydalı = ${fmt(pOut, 1)} W  |  Kayıp = ${fmt(pIn - pOut, 1)} W  |  η_top = %${fmt(etaTot, 1)}` }
      ]
    };
  }

  if (code === 'FİZ.10.2.5') {
    const mOut = measure?.metrics || [];
    const pStr = mOut[0] ? `${mOut[0].value} ${mOut[0].unit || ''}`.trim() : '—';
    const etaStr = mOut[1] ? `${mOut[1].value}${mOut[1].unit || ''}`.trim() : '—';
    const dayStr = mOut[3] ? `${mOut[3].value} ${mOut[3].unit || ''}`.trim() : '—';
    const units = Math.round(numCtrl(state, 'units', 2));
    return {
      formula: state.plant === 'wind'
        ? 'P_toplam = N·½·ρ·A·v³·Cₚ   |   E_günlük = P_toplam × 24 saat'
        : 'P_toplam = N·P_ünite   |   E_günlük = P_toplam × 24 saat',
      steps: [
        { label: 'Santral Çıkışı ve Verim', math: `P_çıkış (${units} ünite) = ${pStr}  |  Verim = %${etaStr.replace('%', '')}` },
        { label: 'Günlük Enerji Üretimi', math: `E_günlük = ${dayStr}` }
      ]
    };
  }

  if (code === 'FİZ.10.3.4-lamba') {
    const V = state?.switchState === 'open' ? 0 : numCtrl(state, 'voltage', 12);
    const R = Math.max(0.5, numCtrl(state, 'lampR', 12));
    const topo = String(state?.topology || 'mixed');
    const rEq = topo === 'series' ? 3 * R : topo === 'parallel' ? R / 3 : topo === 'short' ? R : 1.5 * R;
    const I = V / rEq;
    const P = V * I;
    return {
      formula: 'I = V / R_eş   |   P = V·I = I²·R   |   E = P·t',
      steps: [
        { label: `Eşdeğer Direnç (${topo})`, math: `R_eş = ${fmt(rEq, 1)} Ω  ⇒  I_ana = ${fmt(V, 1)} / ${fmt(rEq, 1)} = ${fmt(I)} A` },
        { label: 'Toplam Güç ve 10 Saatlik Enerji', math: `P = ${fmt(P, 1)} W  |  E₁₀ₛ = ${fmt((P * 10) / 1000, 3)} kWh` }
      ]
    };
  }

  if (code === 'FİZ.10.3.4-olcum') {
    const V = numCtrl(state, 'voltage', 12);
    const R = Math.max(0.5, numCtrl(state, 'resistance', 12));
    const mOut = measure?.metrics || [];
    const iStr = mOut[0] ? `${mOut[0].value} ${mOut[0].unit}` : `${fmt(V / R)} A`;
    const vStr = mOut[1] ? `${mOut[1].value} ${mOut[1].unit}` : `${fmt(V)} V`;
    return {
      formula: 'Ampermetre seri (R_A → 0)   |   Voltmetre paralel (R_V → ∞)   |   I = V / R_eş',
      steps: [
        { label: 'Kaynak ve Yük', math: `V = ${fmt(V, 1)} V,  R_lamba = ${fmt(R, 1)} Ω  (${choice('wiring')})` },
        { label: 'Ölçü Aleti Okumaları', math: `I_A = ${iStr}  |  V_V = ${vStr}` }
      ]
    };
  }

  if (code === 'FİZ.10.3.5') {
    const R = Math.max(0.5, numCtrl(state, 'R', 6));
    const conn = String(state?.connection || 'series');
    const vLoad = conn === 'series' ? 3.0 : conn === 'seriesOpposed' ? 0 : 1.5;
    const iMain = vLoad / R;
    const iCell = conn === 'parallel' ? iMain / 2 : iMain;
    const hours = iCell > 1e-4 ? 2.0 / iCell : Infinity;
    return {
      formula: 'V_seri = ε₁ + ε₂   |   V_paralel = ε   |   t_ömür = Q_pil / I_pil',
      steps: [
        { label: 'Yük Gerilimi ve Akım', math: `V = ${fmt(vLoad)} V  ⇒  I_ana = ${fmt(iMain)} A  |  I_pil = ${fmt(iCell, 3)} A` },
        { label: 'Kuramsal Pil Ömrü (2 Ah)', math: Number.isFinite(hours) ? `t = 2.0 Ah / ${fmt(iCell, 3)} A = ${fmt(hours)} saat` : 'Akım sıfır (t → ∞)' }
      ]
    };
  }

  if (code === 'FİZ.10.3.7') {
    const fault = Number(state?.fault ?? 1) === 1;
    const ground = Number(state?.ground ?? 1) === 1;
    const rcd = Number(state?.rcd ?? 1) === 1;
    const rBody = Math.max(100, numCtrl(state, 'R_body', 1500));
    const mOut = measure?.metrics || [];
    return {
      formula: 'ΔI = |I_faz − I_nötr|   |   I_vücut = V_gövde / R_vücut   |   KAR Eşiği: 30 mA',
      steps: [
        { label: 'Güvenlik Durumu', math: `Kaçak: ${fault ? 'Var' : 'Yok'}  |  Toprak (4 Ω): ${ground ? 'Bağlı' : 'Yok'}  |  KAR: ${rcd ? 'Etkin' : 'Kapalı'}` },
        { label: `Ölçülen Değerler (R_vücut = ${fmt(rBody, 0)} Ω)`, math: mOut.slice(0, 3).map((x) => `${x.label}: ${x.value} ${x.unit}`).join('  |  ') }
      ]
    };
  }

  if (code === 'FİZ.10.4.4-ortam') {
    const isLight = state?.signal === 'light';
    const speeds = isLight
      ? { vacuum: 299792458, air: 299702547, water: 225407863, glass: 203940448 }
      : { vacuum: 0, air: 343, water: 1482, glass: 5640 };
    const vA = speeds[state?.mediumA] ?? 343;
    const vB = speeds[state?.mediumB] ?? 1482;
    const tA = vA > 0 ? (10 / vA) : Infinity;
    const tB = vB > 0 ? (10 / vB) : Infinity;
    return {
      formula: isLight ? 'v = c / n   |   t = d / v (d = 10 m)' : 't = d / v   |   Ses boşlukta yayılmaz (v_katı > v_sıvı > v_gaz)',
      steps: [
        { label: 'Yayılma Süratleri', math: `v_A = ${vA > 0 ? vA.toLocaleString('en-US') : '0'} m/s  |  v_B = ${vB > 0 ? vB.toLocaleString('en-US') : '0'} m/s` },
        { label: '10 m Varış Süresi', math: isLight ? `t_A = ${fmt(tA * 1e9, 1)} ns  |  t_B = ${fmt(tB * 1e9, 1)} ns` : `t_A = ${Number.isFinite(tA) ? `${fmt(tA * 1e3, 2)} ms` : 'Yayılmaz'}  |  t_B = ${Number.isFinite(tB) ? `${fmt(tB * 1e3, 2)} ms` : 'Yayılmaz'}` }
      ]
    };
  }

  if (code === 'FİZ.10.4.4-girisim') {
    const a1 = numCtrl(state, 'amp1', 1.4) * (state?.dir2 && state?.dir1 === 'down' ? -1 : 1);
    const a2 = numCtrl(state, 'amp2', 1.2) * (state?.dir2 === 'down' ? -1 : 1);
    const ySum = a1 + a2;
    return {
      formula: 'y_bileşke(x, t) = y₁(x, t) + y₂(x, t) (Üst Üste Binme İlkesi)',
      steps: [
        { label: 'İşaretli Atma Genlikleri', math: `A₁ = ${fmt(a1)} m  |  A₂ = ${fmt(a2)} m` },
        { label: 'Tam Çakışma Anı Uzanımı', math: `A_top = ${fmt(a1)} + (${fmt(a2)}) = ${fmt(ySum)} m (${a1 * a2 >= 0 ? 'Yapıcı' : 'Yıkıcı'} girişim)` }
      ]
    };
  }

  if (code === 'FİZ.10.4.6') {
    const fg = numCtrl(state, 'fGround', 1.8);
    const A0 = numCtrl(state, 'A0', 0.12);
    const iso = Number(state?.isolator ?? 0) === 1;
    return {
      formula: 'M(f) = 1 / √[(1 − (f/f₀)²)² + (2ζ·f/f₀)²]   |   Rezonans: f = f₀',
      steps: [
        { label: 'Zemin Zorlaması', math: `f_zemin = ${fmt(fg)} Hz  |  A₀ = ${fmt(A0)} m  |  İzolatör: ${iso ? 'Açık (sönüm yüksek)' : 'Kapalı'}` },
        { label: 'Kat Yanıtları', math: (measure?.metrics || []).slice(1, 5).map((x) => `${x.label}: ${x.value} ${x.unit}`).join('  |  ') }
      ]
    };
  }

  if (code === 'FİZ.10.4.6-ses') {
    const f1 = Math.max(1, numCtrl(state, 'freq1', 440));
    const vSound = 343;
    const lam = vSound / f1;
    const isResonance = state?.expMode === 'resonance';
    const f2 = numCtrl(state, 'freq2', 440);
    return {
      formula: isResonance
        ? 'λ = v_ses / f (v_ses ≈ 343 m/s)   |   Rezonans: f₁ = f₂'
        : 'λ = v_ses / f (v_ses ≈ 343 m/s)   |   T = 1 / f',
      steps: [
        { label: 'Dalga Boyu', math: `λ = 343 / ${fmt(f1, 0)} = ${fmt(lam)} m` },
        isResonance
          ? { label: 'Rezonans / Vuru Farkı', math: `f₁ = ${fmt(f1, 0)} Hz,  f₂ = ${fmt(f2, 0)} Hz  ⇒  |f₁ − f₂| = ${fmt(Math.abs(f1 - f2), 0)} Hz` }
          : { label: 'Periyot ve Genlik', math: `T = 1 / ${fmt(f1, 0)} = ${fmt(1000 / f1, 2)} ms  |  Genlik = %${fmt(numCtrl(state, 'amp', 0.7) * 100, 0)}` }
      ]
    };
  }

  if (code === 'FİZ.11.1.7') {
    const m = numCtrl(state, 'm', 4);
    const muK = numCtrl(state, 'muK', 0.3);
    const area = { wide: 0.24, medium: 0.12, narrow: 0.06 }[state?.orient] ?? 0.24;
    const N = m * g0;
    const fk = muK * N;
    const P = N / area;
    return {
      formula: 'fₖ = μₖ · N (temas alanından bağımsız)   |   P = N / A',
      steps: [
        { label: 'Normal ve Kinetik Sürtünme Kuvveti', math: `N = ${fmt(N, 1)} N  ⇒  fₖ = ${fmt(muK, 2)} × ${fmt(N, 1)} = ${fmt(fk)} N` },
        { label: 'Taban Basıncı', math: `A = ${fmt(area, 2)} m²  ⇒  P = ${fmt(N, 1)} / ${fmt(area, 2)} = ${fmt(P, 1)} Pa` }
      ]
    };
  }

  if (code === 'FİZ.11.2.2') {
    const q1 = numCtrl(state, 'q1', 5);
    const q2 = numCtrl(state, 'q2', -5);
    const px = numCtrl(state, 'px', 0);
    const py = numCtrl(state, 'py', 1.6);
    const mOut = measure?.metrics || [];
    return {
      formula: 'E⃗ = k·q₁/r₁² r̂₁ + k·q₂/r₂² r̂₂   |   |E⃗| = √(Eₓ² + Eᵧ²)',
      steps: [
        { label: 'Yükler ve Test Noktası', math: `q₁ = ${fmt(q1, 1)} μC,  q₂ = ${fmt(q2, 1)} μC  |  P(${fmt(px, 1)}, ${fmt(py, 1)}) m` },
        { label: 'Bileşke Elektrik Alanı', math: mOut.slice(0, 4).map((x) => `${x.label}: ${x.value} ${x.unit}`).join('  |  ') }
      ]
    };
  }

  if (code === 'FİZ.11.2.3') {
    const E0 = numCtrl(state, 'E0', 30);
    const intact = Number(state?.cageIntact ?? 1) === 1;
    const eps0 = 8.854e-12;
    const sigmaMax = 2 * eps0 * (E0 * 1e3) * 1e6;
    return {
      formula: 'E_iç = 0 (kapalı ideal iletken kabuk)   |   σ_max = 2ε₀·E₀',
      steps: [
        { label: 'Zırhlama Durumu', math: `Dış Alan E₀ = ${fmt(E0, 0)} kV/m  ⇒  İç Alan ≈ ${intact ? '0.0' : fmt(E0 * 0.45, 1)} kV/m` },
        { label: 'En Büyük Yüzey Yük Yoğunluğu', math: `σ_max = ${fmt(sigmaMax)} μC/m²` }
      ]
    };
  }

  if (code === 'FİZ.11.2.4') {
    const r = Math.max(0.4, numCtrl(state, 'dist', 2.8));
    const mDip = numCtrl(state, 'mStrength', 3);
    const mOut = measure?.metrics || [];
    return {
      formula: 'B_eksen = (μ₀ / 2π)·(m / r³)   |   F_dipol ∝ m² / r⁴',
      steps: [
        { label: 'Dipol Parametreleri', math: `m = ${fmt(mDip, 1)} A·m²  |  Mesafe r = ${fmt(r, 1)} m  (${state?.config === 'repel' ? 'İtme' : 'Çekme'})` },
        { label: 'Alan ve Etkileşim Kuvveti', math: mOut.slice(1, 3).map((x) => `${x.label}: ${x.value} ${x.unit}`).join('  |  ') }
      ]
    };
  }

  if (code === 'FİZ.11.2.7') {
    const { active: on, result } = electromagnetState(state ?? {});
    const dev = state?.device === 'relay' ? 'Elektromekanik röle' : 'Hurda vinci';
    return {
      formula: 'B_bobin = μ·n·I   |   Akım kesildiğinde geçici manyetizma sona erer',
      steps: [
        { label: 'Düzenek ve Bobin Durumu', math: `${dev}  |  Bobin Akımı: ${on ? 'Etkin (manyetik çekim var)' : 'Kesik (alan yok)'}` },
        { label: 'Mekanik Çıktı', math: result }
      ]
    };
  }

  if (code === 'FİZ.11.2.9') {
    const I = numCtrl(state, 'I', 4);
    const B = numCtrl(state, 'B', 0.8);
    const N = numCtrl(state, 'N', 60);
    const mOut = measure?.metrics || [];
    const tMaxStr = mOut[1] ? `${mOut[1].value} ${mOut[1].unit}` : '—';
    const tNowStr = mOut[0] ? `${mOut[0].value} ${mOut[0].unit}` : '—';
    return {
      formula: 'τ = N·B·I·A·cosθ   |   F_kenar = N·B·I·L',
      steps: [
        { label: 'Bobin Parametreleri', math: `N = ${fmt(N, 0)} sarım,  B = ${fmt(B)} T,  I = ${fmt(I)} A  |  Komütatör: ${choice('komutator')}` },
        { label: 'Maksimum ve Anlık Tork', math: `τ_max = ${tMaxStr}  |  τ_anlık = ${tNowStr}` }
      ]
    };
  }

  if (code === 'FİZ.11.3.3') {
    const fMag = numCtrl(state, 'fMag', 1.8);
    const isConcave = state?.mirrorType !== 'convex';
    const R = 2 * fMag;
    return {
      formula: 'R = 2·f   |   Paralel ışın ↔ Odak (F)   |   Merkez (M) → Kendi üzerinden',
      steps: [
        { label: isConcave ? 'Çukur (Yakınsak) Ayna' : 'Tümsek (Iraksak) Ayna', math: `f = ${isConcave ? '+' : '−'}${fmt(fMag)} m  ⇒  R = 2f = ${fmt(R)} m` },
        { label: 'Odak Özelliği', math: isConcave ? 'Gerçek odak (ayna önünde)' : 'Sanal odak (ayna arkasında)' }
      ]
    };
  }

  if (code === 'FİZ.11.3.8') {
    const screen = state?.activeScreen || sim.screens?.[0]?.id || 'prisms';
    if (screen === 'prisms') {
      const n = numCtrl(state, 'n', 1.35);
      const thC = n > 1 ? (Math.asin(1 / n) * 180) / Math.PI : 90;
      return {
        formula: 'n₁·sinθ₁ = n₂·sinθ₂   |   sinθ_sınır = 1 / n',
        steps: [
          { label: 'Kırıcılık İndisi', math: `n = ${fmt(n)}  |  Düzenek: ${choice('layout')}` },
          { label: 'Tam Yansıma Sınır Açısı', math: `sin(θ_sınır) = 1/${fmt(n)} ⇒ θ_sınır = ${fmt(thC, 1)}°` }
        ]
      };
    }
    const matN = dispersionCauchyIndex(state?.material, 580);
    const th1 = numCtrl(state, 'theta1', 58);
    const apex = numCtrl(state, 'apex', 60);
    const thC = matN > 1 ? (Math.asin(1 / matN) * 180) / Math.PI : 90;
    return {
      formula: 'n₁·sinθ₁ = n₂·sinθ₂   |   sinθ_sınır = 1 / n   |   δ = θ₁ + θ₄ − A',
      steps: [
        { label: 'Prizma ve Giriş Açısı', math: `n(580 nm) ≈ ${fmt(matN, 4)} (${choice('material')}),  Tepe Açısı A = ${fmt(apex, 0)}°,  θ₁ = ${fmt(th1, 0)}°` },
        { label: 'Tam Yansıma Sınır Açısı', math: `sin(θ_sınır) = 1/${fmt(matN, 4)} ⇒ θ_sınır = ${fmt(thC, 1)}°` }
      ]
    };
  }

  if (code === 'FİZ.11.3.10') {
    const fMag = Math.max(0.1, numCtrl(state, 'fMag', 1.8));
    const f = state?.lensType === 'concave' ? -fMag : fMag;
    const dObj = Math.max(0.05, numCtrl(state, 'dObj', 1.1));
    const hObj = numCtrl(state, 'hObj', 0.9);
    const denom = 1 / f - 1 / dObj;
    const dImg = Math.abs(denom) > 1e-5 ? 1 / denom : Infinity;
    const mag = Number.isFinite(dImg) ? -dImg / dObj : Infinity;
    return {
      formula: '1/f = 1/dₒ + 1/dᵢ   |   m = −dᵢ / dₒ = hᵢ / hₒ',
      steps: [
        { label: 'İnce Kenarlı / Kalın Kenarlı Denklem', math: `1/dᵢ = 1/(${fmt(f)}) − 1/${fmt(dObj)}  ⇒  dᵢ = ${Number.isFinite(dImg) ? `${fmt(dImg)} m` : '∞ (odakta)'}` },
        { label: 'Büyütme ve Görüntü Boyu', math: Number.isFinite(mag) ? `m = ${fmt(mag)}×  |  hᵢ = ${fmt(Math.abs(mag * hObj))} m (${dImg > 0 ? 'Gerçek, ters' : 'Sanal, düz'})` : 'Işınlar paralel çıkar.' }
      ]
    };
  }

  if (code === 'FİZ.11.3.10-goz') {
    const D = numCtrl(state, 'diopter', 0);
    const objDist = numCtrl(state, 'objDist', 4);
    const fLens = Math.abs(D) > 0.01 ? 1 / D : Infinity;
    return {
      formula: 'D = 1 / f (diyoptri, f metre)   |   Miyop: ıraksak (−D) · Hipermetrop: yakınsak (+D)',
      steps: [
        { label: 'Gözlük Merceği Odak Uzaklığı', math: `D = ${fmt(D)} D  ⇒  f = ${Number.isFinite(fLens) ? `${fmt(fLens)} m` : '∞ (gözlüksüz)'}` },
        { label: `Cisim Uzaklığı (${fmt(objDist, 1)} m)`, math: (measure?.metrics || []).map((x) => `${x.label}: ${x.value} ${x.unit}`).slice(0, 4).join('  |  ') }
      ]
    };
  }

  if (code === 'FİZ.12.1.2') {
    const m1 = numCtrl(state, 'm1', 6);
    const x1 = numCtrl(state, 'x1', 1.5);
    const m2 = numCtrl(state, 'm2', 10);
    const x2 = numCtrl(state, 'x2', 4.5);
    const mBeam = numCtrl(state, 'mBeam', 8);
    const L = 6;
    const mTot = Math.max(0.1, m1 + m2 + mBeam);
    const xKm = (m1 * x1 + m2 * x2 + mBeam * (L * 0.5)) / mTot;
    const gTot = mTot * g0;
    const n2 = (gTot * xKm) / L;
    const n1 = gTot - n2;
    return {
      formula: 'x_KM = Σ(mᵢ·xᵢ) / Σmᵢ   |   ΣF = 0,  Στ = 0',
      steps: [
        { label: 'Kütle Merkezi (L = 6 m)', math: `x_KM = (${fmt(m1)}×${fmt(x1)} + ${fmt(m2)}×${fmt(x2)} + ${fmt(mBeam)}×3) / ${fmt(mTot)} = ${fmt(xKm)} m` },
        { label: 'Destek Tepkileri (ΣG = ' + fmt(gTot, 1) + ' N)', math: `N₁ = ${fmt(n1, 1)} N  |  N₂ = ${fmt(n2, 1)} N` }
      ]
    };
  }

  if (code === 'FİZ.12.1.4') {
    const mode = String(state?.mode || 'elastic');
    const m1 = Math.max(0.1, numCtrl(state, 'm1', 2));
    const m2 = Math.max(0.1, numCtrl(state, 'm2', 2));
    const v0 = numCtrl(state, 'v0', 5);
    const b = numCtrl(state, 'impactB', 0.35);
    const p0 = mode === 'explosion' ? 0 : m1 * v0;
    const Ek0 = mode === 'explosion' ? 0 : 0.5 * m1 * v0 * v0;
    const modeLabels = {
      central_elastic: 'Merkezi Esnek (1B)',
      central_inelastic: 'Merkezi Esnek Olmayan (1B)',
      elastic: 'Merkezi Olmayan Esnek (2B)',
      inelastic: 'Merkezi Olmayan Esnek Olmayan (2B)',
      explosion: 'İç Patlama (p_ilk = 0)'
    };
    const isInel = mode === 'central_inelastic' || mode === 'inelastic';
    const vCommon = p0 / (m1 + m2);
    const EkInel = 0.5 * (m1 + m2) * vCommon * vCommon;
    const is2D = mode === 'elastic' || mode === 'inelastic';
    const bText = is2D ? `  (b = ${fmt(b)} m)` : '';
    return {
      formula: 'Σp⃗_ilk = Σp⃗_son  (Σpₓ ve Σpᵧ ayrı ayrı korunur)',
      steps: [
        { label: `Mod: ${modeLabels[mode] || mode}`, math: `Σpₓ = ${fmt(p0)} kg·m/s  |  Σpᵧ = 0.00 kg·m/s${bText}` },
        { label: isInel ? 'Kenetlenme Sonrası Ortak Hız ve Enerji' : 'Enerji İlişkisi', math: isInel ? `v_ort = ${fmt(vCommon)} m/s  |  Eₖ: ${fmt(Ek0, 1)} J → ${fmt(EkInel, 1)} J` : (mode === 'explosion' ? 'm₁v⃗₁ + m₂v⃗₂ = 0 (zıt yönlü eşit büyüklükte momentumlar)' : `Eₖ,ilk = Eₖ,son = ${fmt(Ek0, 1)} J (esnek çarpışma)`) }
      ]
    };
  }

  if (code === 'FİZ.12.1.5') {
    const theta = numCtrl(state, 'theta', 25);
    const L = Math.max(0.2, numCtrl(state, 'L', 5));
    const m = numCtrl(state, 'mass', 2);
    const r = Math.max(0.05, numCtrl(state, 'radius', 0.25));
    const sinT = Math.sin(deg2rad(theta));
    const aSphere = (g0 * sinT) / 1.4;
    const aCyl = (g0 * sinT) / 1.5;
    const aRing = (g0 * sinT) / 2.0;
    const tSphere = Math.sqrt((2 * L) / Math.max(1e-4, aSphere));
    return {
      formula: 'a = g·sinθ / (1 + c)   [c = I / (m·r²): küre 2/5, silindir 1/2, halka 1]',
      steps: [
        { label: 'Yuvarlanma İvmeleri', math: `Küre: ${fmt(aSphere)} m/s²  |  Silindir: ${fmt(aCyl)} m/s²  |  Halka: ${fmt(aRing)} m/s²` },
        { label: 'Dolu Küre Eylemsizliği ve Varış Süresi', math: `I₁ = ⅖·${fmt(m)}·(${fmt(r)})² = ${fmt(0.4 * m * r * r, 3)} kg·m²  |  t₁ = ${fmt(tSphere)} s` }
      ]
    };
  }

  if (code === 'FİZ.12.1.6') {
    const r = Math.max(0.1, numCtrl(state, 'r', 1.5));
    const m = numCtrl(state, 'm', 1.5);
    const L = numCtrl(state, 'L', 8);
    const iBody = 0.8;
    const I = iBody + 2 * m * r * r;
    const w = L / I;
    const Ek = 0.5 * I * w * w;
    return {
      formula: 'L = I·ω = sabit   |   I = I₀ + 2·m·r²   |   Eₖ,dönme = ½·I·ω²',
      steps: [
        { label: 'Eylemsizlik Momenti ve Açısal Hız', math: `I = ${fmt(I)} kg·m²  ⇒  ω = ${fmt(L)} / ${fmt(I)} = ${fmt(w)} rad/s` },
        { label: 'Dönme Kinetik Enerjisi', math: `Eₖ = ½·${fmt(I)}·(${fmt(w)})² = ${fmt(Ek, 1)} J` }
      ]
    };
  }

  if (code === 'FİZ.12.2.2') {
    const k = numCtrl(state, 'k', 80);
    const x = numCtrl(state, 'x', 0.3);
    const fYay = -k * x;
    const Ep = 0.5 * k * x * x;
    return {
      formula: 'F_yay = −k·x   |   Eₚ = ½·k·x²',
      steps: [
        { label: 'Geri Çağırıcı Yay Kuvveti', math: `F_yay = −${fmt(k, 0)} × (${fmt(x)}) = ${fmt(fYay, 1)} N` },
        { label: 'Esneklik Potansiyel Enerjisi', math: `Eₚ = ½ × ${fmt(k, 0)} × (${fmt(x)})² = ${fmt(Ep)} J` }
      ]
    };
  }

  if (code === 'FİZ.12.2.6') {
    const isIncline = state?.system !== 'pulley';
    const m = numCtrl(state, 'm', 10);
    const theta = numCtrl(state, 'theta', 30);
    const mu = numCtrl(state, 'mu', 0.15);
    const nRopes = Math.max(1, numCtrl(state, 'nRopes', 4));
    const G = m * g0;
    if (isIncline) {
      const rad = deg2rad(theta);
      const F = G * (Math.sin(rad) + mu * Math.cos(rad));
      const ima = 1 / Math.max(1e-4, Math.sin(rad));
      const ama = G / Math.max(1e-4, F);
      const eta = (ama / ima) * 100;
      return {
        formula: 'F = mg(sinθ + μcosθ)   |   η = (AMA / IMA) × 100',
        steps: [
          { label: 'Çekme Kuvveti (Eğik Düzlem)', math: `F = ${fmt(G, 1)}·(sin${fmt(theta, 0)}° + ${fmt(mu)}·cos${fmt(theta, 0)}°) = ${fmt(F, 1)} N` },
          { label: 'Kazanç ve Verim', math: `IMA = ${fmt(ima)},  AMA = ${fmt(ama)}  ⇒  η = %${fmt(eta, 1)}` }
        ]
      };
    }
    const mOut = measure?.metrics || [];
    return {
      formula: 'IMA = n (ip sayısı)   |   AMA = G / F   |   η = (AMA / IMA) × 100',
      steps: [
        { label: `Palanga (n = ${fmt(nRopes, 0)} ip, G = ${fmt(G, 1)} N)`, math: mOut.slice(0, 4).map((x) => `${x.label}: ${x.value} ${x.unit}`).join('  |  ') }
      ]
    };
  }

  if (code === 'FİZ.12.3.5') {
    const E0 = numCtrl(state, 'E0', 60);
    const B0nT = (E0 / CONST.c) * 1e9;
    const mOut = measure?.metrics || [];
    return {
      formula: 'c = λ·f   |   E = h·f = h·c / λ   |   B₀ = E₀ / c',
      steps: [
        { label: `Bant: ${mOut[0]?.value || state?.spektrumBand}`, math: `λ = ${mOut[1]?.value || '—'}  |  f = ${mOut[2]?.value || '—'}  |  E = ${mOut[3]?.value || '—'}` },
        { label: 'Manyetik Alan Genliği', math: `B₀ = ${fmt(E0, 1)} / (3×10⁸) ≈ ${fmt(B0nT * 1e-9)} T ≈ ${fmt(B0nT, 1)} nT` }
      ]
    };
  }

  if (code === 'FİZ.12.3.6') {
    if (state?.viewMode === 'rgb') {
      const rPct = numCtrl(state, 'rPct', 100);
      const gPct = numCtrl(state, 'gPct', 100);
      const bPct = numCtrl(state, 'bPct', 100);
      return {
        formula: 'Toplamsal Işık Karışımı: Kırmızı (R) + Yeşil (G) + Mavi (B) = Beyaz',
        steps: [
          { label: 'RGB Kanal Yoğunlukları', math: `R: %${fmt(rPct, 0)}  |  G: %${fmt(gPct, 0)}  |  B: %${fmt(bPct, 0)}` },
          { label: 'Bileşke Renk', math: measure?.metrics?.[0]?.value ? `${measure.metrics[0].label}: ${measure.metrics[0].value}` : 'Işık dalgaları toplamsal olarak birleşir.' }
        ]
      };
    }
    const lamNm = Math.max(380, numCtrl(state, 'lambda', 550));
    const fTHz = 3e5 / lamNm;
    const eEv = 1240 / lamNm;
    const nBase = numCtrl(state, 'nBase', 1.52);
    return {
      formula: 'f = c / λ   |   E (eV) ≈ 1240 / λ (nm)   |   Cauchy: n(λ) = n₀ + B/λ²',
      steps: [
        { label: `Işık Dalga Boyu (λ = ${fmt(lamNm, 0)} nm)`, math: `f = ${fmt(fTHz, 0)} THz  |  E = ${fmt(eEv)} eV` },
        { label: `Optik Mod (${choice('viewMode')})`, math: `Taban indisi n₀ = ${fmt(nBase)}  |  n(λ) = ${measure?.metrics?.[3]?.value || '—'}` }
      ]
    };
  }

  if (code === 'FİZ.12.3.7') {
    const metrics = (measure?.metrics ? measure : sim.measure(state))?.metrics || [];
    const [signal, frequency, wavelength, echo, ionizing] = metrics;
    if (!signal || !frequency || !wavelength || !echo || !ionizing) {
      return { formula: 'v = λ·f   |   Elektromanyetik dalgalar boşlukta ışık hızıyla yayılır.', steps: [] };
    }
    const steps = [{
      label: signal.value,
      math: `f = ${frequency.value} ${frequency.unit}` + (wavelength.unit ? `  |  λ ≈ ${wavelength.value} ${wavelength.unit}` : '  |  Yakın alan modeli')
    }];
    if (echo.value !== '—') steps.push({ label: 'Yankı süresi', math: `t = 2d / v = ${echo.value}` });
    steps.push({ label: 'İyonlaştırıcı mı?', math: ionizing.value });
    return { formula: 'v = λ·f   |   Elektromanyetik dalgalar boşlukta ışık hızıyla yayılır.', steps };
  }

  if (code === 'FİZ.12.4.5') {
    const tcMap = { ybco: 92, mgb2: 39, nbti: 9.2, hg: 4.2 };
    const Tc = tcMap[state?.material] ?? 92;
    const T = numCtrl(state, 'tempK', 77);
    const B = numCtrl(state, 'fieldB', 0.01);
    const ratio = T < Tc ? 1 - (T / Tc) * (T / Tc) : 0;
    return {
      formula: 'Bc(T) = Bc(0)·[1 − (T / T_c)²]   |   T < T_c ve B < Bc₁ ⇒ R = 0, B_iç = 0',
      steps: [
        { label: 'Sıcaklık Faktörü', math: `T = ${fmt(T, 1)} K,  T_c = ${fmt(Tc, 1)} K  ⇒  1 − (T/T_c)² = ${fmt(ratio, 3)}` },
        { label: `Uygulanan Alan (B = ${fmt(B, 3)} T)`, math: (measure?.metrics || []).slice(1, 5).map((x) => `${x.label}: ${x.value} ${x.unit}`).join('  |  ') }
      ]
    };
  }

  if (code === 'FİZ.12.4.6') {
    const p = sim._particle(state);
    const steps = [{ label: p.category, math: `Yük = ${p.chargeStr}  |  Spin kuantum sayısı = ${p.spin}` }];
    if (p.massMeV === null) {
      steps.push({ label: 'Bozonlar', math: 'Foton ve gluon kütlesizdir. W, Z ve Higgs bozonlarının kütleleri farklıdır.' });
    } else {
      const energy = numCtrl(state, 'energyGeV', 2) * 1000;
      steps.push(
        { label: 'Durgun kütle ve enerji', math: `m₀ = ${p.massMeV} MeV/c²  ⇒  E₀ = ${p.massMeV} MeV` },
        { label: 'Lorentz çarpanı', math: `γ = E / E₀ = ${energy} / ${p.massMeV} ≈ ${fmt(energy / p.massMeV)}` }
      );
    }
    return { formula: 'Baryon = qqq   |   Mezon = qq̄   |   E₀ = m₀·c²', steps };
  }

  if (code === 'FİZ.12.4.7') {
    const atoms = { h: [1, 0], he: [2, 2], li: [3, 4] };
    const [Z, N] = atoms[state?.atom] || [2, 2];
    const eCount = state?.charge === 'positive' ? Z - 1 : Z;
    const netQ = Z - eCount;
    return {
      formula: 'A = Z + N   |   q_net = (Z − e⁻)·e   |   p⁺ = uud (+1e), n⁰ = udd (0)',
      steps: [
        { label: 'Nükleon ve Kütle Numarası', math: `Z = ${Z},  N = ${N}  ⇒  A = ${Z + N}` },
        { label: 'Net Elektrik Yükü', math: `q_net = (${Z} − ${eCount})·e = ${netQ > 0 ? `+${netQ}` : netQ} e` }
      ]
    };
  }

  if (code === 'FİZ.12.4.8') {
    const isFission = state?.reaction !== 'fusion';
    const rod = numCtrl(state, 'controlRod', 62.5);
    const tempMK = numCtrl(state, 'tempMK', 150);
    return {
      formula: 'ΔE = Δm · c²   (1 u · c² ≈ 931.5 MeV)',
      steps: [
        { label: isFission ? 'Fisyon (U-235 + n → Ba-141 + Kr-92 + 3n)' : 'Füzyon (D + T → He-4 + n)', math: isFission ? `Δm ≈ 0.215 u  ⇒  ΔE ≈ 200 MeV  |  Çubuk: %${fmt(rod, 1)}` : `Δm ≈ 0.0189 u  ⇒  ΔE ≈ 17.6 MeV  |  Plazma: ${fmt(tempMK, 0)} MK` },
        { label: 'Canlı Durum', math: (measure?.metrics || []).slice(0, 2).map((x) => `${x.label}: ${x.value} ${x.unit}`).join('  |  ') }
      ]
    };
  }

  /* --- 17 ZENGİNLEŞTİRME (*-zengin) SİMÜLASYONU --- */
  if (code === 'FİZ.9.2.4-zengin') {
    const k1 = numCtrl(state, 'k1', 1.5);
    const angA = numCtrl(state, 'angA', 20);
    const k2 = numCtrl(state, 'k2', 1);
    const angB = numCtrl(state, 'angB', 110);
    const k3 = numCtrl(state, 'k3', -1);
    const angC = numCtrl(state, 'angC', 210);
    const ax = k1 * 4 * Math.cos(deg2rad(angA));
    const ay = k1 * 4 * Math.sin(deg2rad(angA));
    const bx = k2 * 3 * Math.cos(deg2rad(angB));
    const by = k2 * 3 * Math.sin(deg2rad(angB));
    const cx = k3 * 3 * Math.cos(deg2rad(angC));
    const cy = k3 * 3 * Math.sin(deg2rad(angC));
    const rx = ax + bx + cx;
    const ry = ay + by + cy;
    const rMag = Math.hypot(rx, ry);
    const rDeg = rMag > 1e-4 ? (rad2deg(Math.atan2(ry, rx)) + 360) % 360 : 0;
    return {
      formula: 'R⃗ = k₁A⃗ + k₂B⃗ + k₃C⃗   |   |R⃗| = √(Rₓ² + R_y²)   (|A⃗|=4, |B⃗|=3, |C⃗|=3 br)',
      steps: [
        { label: 'Yatay Bileşen Toplamı (Rₓ)', math: `Rₓ = ${fmt(ax, 2)} + (${fmt(bx, 2)}) + (${fmt(cx, 2)}) = ${fmt(rx, 2)} br` },
        { label: 'Düşey Bileşen Toplamı (R_y)', math: `R_y = ${fmt(ay, 2)} + (${fmt(by, 2)}) + (${fmt(cy, 2)}) = ${fmt(ry, 2)} br` },
        { label: 'Bileşke Büyüklük ve Yön', math: `|R⃗| = √(${fmt(rx, 2)}² + ${fmt(ry, 2)}²) = ${fmt(rMag, 2)} br   (θ = ${rMag > 0.01 ? `${fmt(rDeg, 1)}°` : '—'})` }
      ]
    };
  }

  if (code === 'FİZ.9.3.5-zengin') {
    const isFish = state?.model === 'fish';
    const depth = numCtrl(state, 'curDepth', numCtrl(state, 'depth', 10));
    const rho = numCtrl(state, 'waterRho', 1025);
    const s = evalBallastAt(state, depth);
    const acc = Math.abs(s.effAcc) < 0.005 ? 0 : s.effAcc;
    return {
      formula: isFish
        ? 'P = P₀ + ρgh   |   P·V_kese = sabit   |   F_k = ρ · V_batan · g'
        : 'm_top = m_gövde + m_safra   |   F_k = ρ · V_batan · g',
      steps: [
        { label: 'Mutlak Dış Basınç', math: `P = ${CONST.P_atm} + ${fmt(rho, 0)}·${fmt(CONST.g)}·${fmt(s.depthM, 3)} ≈ ${fmt(s.pAbs / 1000, 1)} kPa (${fmt(s.pAbs / CONST.P_atm)} atm)` },
        { label: 'Kaldırma Kuvveti ve Ağırlık', math: `F_k = ${fmt(s.effBuoyant / 1000)} kN (V_batan = ${fmt(s.effVDisp, 3)} m³)   |   G = ${fmt(s.weight / 1000)} kN` },
        { label: 'Net Düşey İvme', math: s.onBottom
          ? `N = G − F_k = ${fmt(s.normal / 1000)} kN   |   a = (F_k + N − G) / m_top = 0 m/s²`
          : `a = (F_k − G) / m_top = ${fmt(acc)} m/s²` }
      ]
    };
  }

  if (code === 'FİZ.9.4.6-zengin') {
    const key = state?.mat || 'eps';
    const insCm = numCtrl(state, 'insCm', 6);
    const tIn = state?.t > 0 && Number.isFinite(state.tInDyn) ? state.tInDyn : numCtrl(state, 'tIn', 22);
    const tOut = numCtrl(state, 'tOut', 0);
    const { mat, dIns, rIns, rTotal: rTot, uVal, flux: q, savingPct: savePct } = solveWallThermal(key, insCm, tIn, tOut);
    return {
      formula: 'R_top = R_yüzey + Σ(d / k)   |   U = 1 / R_top   |   q = U · (T_iç − T_dış)',
      steps: [
        { label: `Yalıtım Direnci (${mat.name})`, math: key === 'none' ? 'd_yal = 0 m  ⇒  R_yal = 0.00 m²K/W' : `R_yal = ${fmt(dIns, 3)} / ${mat.k} = ${fmt(rIns, 2)} m²K/W   ⇒   R_top = ${fmt(rTot, 2)} m²K/W` },
        { label: 'Isı Geçirgenlik Katsayısı (U)', math: `U = 1 / ${fmt(rTot, 2)} = ${fmt(uVal, 2)} W/(m²·K)` },
        { label: 'Isı Akısı ve Tasarruf', math: `|q| = ${fmt(uVal, 2)} · |${fmt(tIn, 0)} − (${fmt(tOut, 0)})| = ${fmt(Math.abs(q), 1)} W/m²   (Tasarruf: %${fmt(savePct, 0)})` }
      ]
    };
  }

  if (code === 'FİZ.11.1.2-zengin') {
    const p = PLANETS[state?.planet] || PLANETS.earth;
    const h = numCtrl(state, 'h', 15);
    const vCart = numCtrl(state, 'vCart', 6);
    const tFall = Math.sqrt((2 * h) / p.g);
    const vy = p.g * tFall;
    const vHit = Math.hypot(vCart, vy);
    const range = vCart * tFall;
    return {
      formula: 't = √(2h / g)   |   v_y = g·t   |   x = v_araba · t   |   v = √(v_araba² + v_y²)',
      steps: [
        { label: `Düşüş Süresi (${p.name}, g = ${p.g} m/s²)`, math: `t = √(2 · ${fmt(h, 1)} / ${p.g}) = ${fmt(tFall, 2)} s` },
        { label: 'Yatay Menzil (Yer Gözlemcisi)', math: `x = ${fmt(vCart, 1)} · ${fmt(tFall, 2)} = ${fmt(range, 2)} m` },
        { label: 'Yere Çarpma Hızı', math: `v_y = ${fmt(vy, 2)} m/s   ⇒   v = √(${fmt(vCart, 1)}² + ${fmt(vy, 2)}²) = ${fmt(vHit, 2)} m/s` }
      ]
    };
  }

  if (code === 'FİZ.10.3.3-zengin') {
    const mats = {
      copper: { name: 'Bakır (Cu)', alpha: 0.00393 },
      aluminum: { name: 'Alüminyum (Al)', alpha: 0.00429 },
      tungsten: { name: 'Tungsten (W)', alpha: 0.00450 },
      nichrome: { name: 'Nikrom', alpha: 0.00040 },
      carbon: { name: 'Karbon (NTC)', alpha: -0.00050 }
    };
    const mat = mats[state?.mat] || mats.copper;
    const r0 = numCtrl(state, 'r0', 100);
    const tempC = numCtrl(state, 'tempC', 80);
    const dT = tempC - 20;
    const rT = Math.max(0.1, r0 * (1 + mat.alpha * dT));
    const pct = ((rT - r0) / r0) * 100;
    return {
      formula: 'R(T) = R₀ · [1 + α · (T − T₀)]   (T₀ = 20 °C)',
      steps: [
        { label: `Sıcaklık Farkı (${mat.name})`, math: `ΔT = ${fmt(tempC, 0)} − 20 = ${dT >= 0 ? '+' : ''}${fmt(dT, 0)} °C   |   α = ${mat.alpha} °C⁻¹` },
        { label: 'Güncel Direnç Değeri', math: `R(${fmt(tempC, 0)} °C) = ${fmt(r0, 0)} · [1 + (${mat.alpha})·(${fmt(dT, 0)})] = ${fmt(rT, 2)} Ω` },
        { label: 'Bağıl Değişim', math: `ΔR / R₀ = ${pct >= 0 ? '+' : ''}${fmt(pct, 1)}%` }
      ]
    };
  }

  if (code === 'FİZ.10.3.4-zengin') {
    const V = numCtrl(state, 'V', 12);
    const r1 = numCtrl(state, 'r1', 10);
    const r2 = numCtrl(state, 'r2', 20);
    const r3 = numCtrl(state, 'r3', 15);
    const rx = numCtrl(state, 'rx', 30);
    const g1 = 1 / r1, g2 = 1 / r2, g3 = 1 / r3, gx = 1 / rx, gg = 1 / 50;
    const a11 = g1 + g3 + gg, a22 = g2 + gx + gg;
    const det = a11 * a22 - gg * gg;
    const va = (V * g1 * a22 + V * g2 * gg) / det;
    const vb = (a11 * V * g2 + gg * V * g1) / det;
    const vDiff = va - vb;
    const iG = vDiff * gg;
    const rxBal = (r2 * r3) / r1;
    const iTot = (V - va) * g1 + (V - vb) * g2;
    return {
      formula: 'R₁ / R₃ = R₂ / Rₓ   ⇒   R_x,denge = (R₂ · R₃) / R₁   (R_G = 50 Ω)',
      steps: [
        { label: 'Denge Direnci Koşulu', math: `R_x,denge = (${fmt(r2, 1)} · ${fmt(r3, 1)}) / ${fmt(r1, 1)} = ${fmt(rxBal, 2)} Ω   (Mevcut Rₓ = ${fmt(rx, 1)} Ω)` },
        { label: 'Köprü Gerilim Farkı ve I_G', math: `V_AB = ${fmt(va, 2)} − ${fmt(vb, 2)} = ${fmt(vDiff, 2)} V   ⇒   I_G = ${fmt(iG * 1000, 1)} mA` },
        { label: 'Toplam Akım ve Eşdeğer Direnç', math: `I_top = ${fmt(iTot, 2)} A   |   R_eş = ${fmt(V / Math.max(1e-6, iTot), 2)} Ω` }
      ]
    };
  }

  if (code === 'FİZ.10.3.5-zengin') {
    const emf = numCtrl(state, 'emf', 12);
    const rInt = numCtrl(state, 'rInt', 2);
    const rLoad = numCtrl(state, 'rLoad', 2);
    const capAh = numCtrl(state, 'capAh', 6);
    const i = emf / Math.max(0.05, rInt + rLoad);
    const vTerm = emf - i * rInt;
    const pLoad = i * i * rLoad;
    const pMax = (emf * emf) / (4 * rInt);
    const eff = (rLoad / (rInt + rLoad)) * 100;
    const hours = capAh / Math.max(0.01, i);
    return {
      formula: 'I = ε / (r + R)   |   V_uç = ε − I·r   |   P_yük = I²·R   |   P_maks = ε² / (4r)',
      steps: [
        { label: 'Devre Akımı ve Uç Gerilimi', math: `I = ${fmt(emf, 1)} / (${fmt(rInt, 1)} + ${fmt(rLoad, 1)}) = ${fmt(i, 2)} A   ⇒   V_uç = ${fmt(vTerm, 2)} V` },
        { label: 'Yük Gücü ve Maksimum Güç', math: `P_yük = ${fmt(pLoad, 2)} W   (R = r iken P_maks = ${fmt(pMax, 2)} W)` },
        { label: 'Verim ve Batarya Süresi', math: `η = %${fmt(eff, 1)}   |   t = ${fmt(capAh, 1)} / ${fmt(i, 2)} = ${fmt(hours, 2)} saat` }
      ]
    };
  }

  if (code === 'FİZ.10.4.6-zengin') {
    const mats = {
      nylon: { name: 'Naylon', mu: 0.00055 },
      steel: { name: 'Çelik', mu: 0.00085 },
      bronze: { name: 'Bronz', mu: 0.00220 },
      wound: { name: 'Sarımlı Bas', mu: 0.00480 }
    };
    const mat = mats[state?.mat] || mats.steel;
    const L = numCtrl(state, 'length', 0.65);
    const T = numCtrl(state, 'tension', 80);
    const n = Math.max(1, Math.round(numCtrl(state, 'harmonic', 1)));
    const v = Math.sqrt(T / mat.mu);
    const lambda = (2 * L) / n;
    const f = (n * v) / (2 * L);
    return {
      formula: 'v = √(F / μ)   |   λ_n = 2L / n   |   f_n = n · v / (2L)',
      steps: [
        { label: `Dalga Hızı (${mat.name}, μ = ${fmt(mat.mu * 1000, 2)} g/m)`, math: `v = √(${fmt(T, 0)} / ${mat.mu}) = ${fmt(v, 1)} m/s` },
        { label: `${n}. Harmonik Dalga Boyu`, math: `λ_${n} = 2 · ${fmt(L, 2)} / ${n} = ${fmt(lambda, 3)} m` },
        { label: 'Titreşim Frekansı', math: `f_${n} = ${n} · ${fmt(v, 1)} / (2 · ${fmt(L, 2)}) = ${fmt(f, 1)} Hz` }
      ]
    };
  }

  if (code === 'FİZ.11.1.10-zengin') {
    const R = numCtrl(state, 'radius', 100);
    const ang = numCtrl(state, 'angle', 12);
    const muS = numCtrl(state, 'muS', 0.5);
    const vKmh = numCtrl(state, 'speedKmh', 100);
    const th = deg2rad(ang);
    const sT = Math.sin(th), cT = Math.cos(th);
    const v = vKmh / 3.6;
    const vIdeal = Math.sqrt(Math.max(0, CONST.g * R * Math.tan(th))) * 3.6;
    const minNum = sT - muS * cT;
    const vMin = minNum > 0 ? Math.sqrt((CONST.g * R * minNum) / (cT + muS * sT)) * 3.6 : 0;
    const vMax = Math.sqrt((CONST.g * R * (sT + muS * cT)) / Math.max(0.05, cT - muS * sT)) * 3.6;
    const muK = Math.max(0.08, muS * 0.72);
    const dAbs = (v * v) / (2 * muS * CONST.g);
    const dLock = (v * v) / (2 * muK * CONST.g);
    return {
      formula: 'v_maks = √[gR·(sinθ + μₛcosθ)/(cosθ − μₛsinθ)]   |   d_fren = v² / (2μg)',
      steps: [
        { label: 'Sürtünmesiz İdeal Viraj Sürati', math: `v_ideal = √(${fmt(CONST.g, 2)}·${fmt(R, 0)}·tan${fmt(ang, 0)}°) = ${fmt(vIdeal, 1)} km/sa` },
        { label: 'Güvenli Sürat Aralığı', math: `${fmt(vMin, 1)} km/sa ≤ v (${fmt(vKmh, 0)}) ≤ ${fmt(vMax, 1)} km/sa` },
        { label: 'ABS ve Kilitli Fren Mesafesi', math: `d_ABS = ${fmt(dAbs, 1)} m (μₛ=${fmt(muS, 2)})  |  d_kilitli = ${fmt(dLock, 1)} m (μₖ=${fmt(muK, 2)})  ⇒  Δd = ${fmt(dLock - dAbs, 1)} m` }
      ]
    };
  }

  if (code === 'FİZ.11.2.4-zengin') {
    const key = state?.mat || 'ferro';
    const bExt = numCtrl(state, 'bExt', 40);
    const tempC = numCtrl(state, 'tempC', 30);
    const tempK = tempC + 273.15;
    let muR = 1;
    let mRel = 0;
    let phase = 'Diyamanyetik';
    if (key === 'dia') {
      muR = 0.99983;
      mRel = -0.22 * (bExt / 100);
      phase = 'Diyamanyetik (χ ≈ −1.66×10⁻⁴)';
    } else if (key === 'para') {
      const cf = 298.15 / tempK;
      muR = 1 + 0.000022 * cf;
      mRel = 0.36 * (bExt / 100) * cf;
      phase = 'Paramanyetik (Curie yasası: χ ∝ 1/T)';
    } else {
      const tc = key === 'nickel' ? 358 : 770;
      const tcK = tc + 273.15;
      if (tempC < tc) {
        const sNorm = Math.min(1, Math.sqrt(Math.max(0, 1 - tempK / tcK)) / Math.sqrt(1 - 298.15 / tcK));
        const sat = Math.tanh(bExt / 18);
        mRel = sNorm * sat;
        muR = 1 + ((key === 'nickel' ? 480 : 1200) * sNorm) / (1 + bExt / 24);
        phase = `Ferromanyetik (T < T_C = ${tc} °C)`;
      } else {
        const cw = 65 / (tempC - tc + 65);
        mRel = 0.16 * (bExt / 100) * cw;
        muR = 1 + 0.003 * cw;
        phase = `Paramanyetik Faz (T ≥ T_C = ${tc} °C)`;
      }
    }
    return {
      formula: 'B_iç = μᵣ · B₀   |   μᵣ = 1 + χ   |   Ferromanyetik → Paramanyetik (T ≥ T_C)',
      steps: [
        { label: 'Manyetik Faz ve Sıcaklık', math: `${phase}   |   T = ${fmt(tempC, 0)} °C (${fmt(tempK, 1)} K)` },
        { label: 'Bağıl Geçirgenlik (μᵣ)', math: `μᵣ = ${muR >= 10 ? fmt(muR, 1) : fmt(muR, 5)}   |   Dış alan B₀ = ${fmt(bExt, 0)} mT` },
        { label: 'Normalize Mıknatıslanma', math: `M_bağıl = ${mRel >= 0 ? '+' : ''}${fmt(mRel, 3)}` }
      ]
    };
  }

  if (code === 'FİZ.11.3.5-zengin') {
    const media = {
      water: { name: 'Saf Su', n: 1.33 },
      sugar20: { name: 'Şeker (%20)', n: 1.36 },
      sugar50: { name: 'Şeker (%50)', n: 1.42 },
      glass: { name: 'Crown Cam', n: 1.52 },
      flint: { name: 'Flint Cam', n: 1.65 },
      diamond: { name: 'Elmas', n: 2.42 }
    };
    const med = media[state?.medium] || media.glass;
    const inc = numCtrl(state, 'incDeg', 45);
    const thick = numCtrl(state, 'thickCm', 6);
    const iRad = deg2rad(inc);
    const rRad = Math.asin(Math.max(-1, Math.min(1, Math.sin(iRad) / med.n)));
    const rDeg = rad2deg(rRad);
    const dCm = thick * (Math.sin(iRad - rRad) / Math.max(0.05, Math.cos(rRad)));
    const pathCm = thick / Math.max(0.05, Math.cos(rRad));
    return {
      formula: 'n₁·sin i = n₂·sin r   |   Δx = d · sin(i − r) / cos r',
      steps: [
        { label: `Snell Yasası (${med.name}, n = ${med.n})`, math: `sin r = sin(${fmt(inc, 0)}°) / ${med.n}  ⇒  r = ${fmt(rDeg, 2)}°` },
        { label: 'Yanal Kayma Miktarı (Δx)', math: `Δx = ${fmt(thick, 1)} · sin(${fmt(inc - rDeg, 2)}°) / cos(${fmt(rDeg, 2)}°) = ${fmt(dCm, 2)} cm` },
        { label: 'Ortam İçi Yol ve Işık Hızı', math: `L_yol = ${fmt(pathCm, 2)} cm   |   v = c / n = ${fmt(3 / med.n, 2)}×10⁸ m/s` }
      ]
    };
  }

  if (code === 'FİZ.11.3.10-zengin') {
    const isScope = (state?.inst || 'telescope') === 'telescope';
    const f1 = numCtrl(state, 'f1', 60);
    const f2 = numCtrl(state, 'f2', 5);
    const tube = numCtrl(state, 'tube', 16);
    const fObj = isScope ? f1 : f1 / 20;
    const mag = isScope ? fObj / f2 : (tube / fObj) * (25 / f2);
    const len = isScope ? fObj + f2 : fObj + tube + f2;
    return {
      formula: isScope
        ? '|M| = f_obj / f_ok   |   L = f_obj + f_ok   (Kepler Teleskobu)'
        : '|M| = (L_tüp / f_obj) · (25 / f_ok)   |   L = f_obj + L_tüp + f_ok',
      steps: isScope
        ? [
            { label: 'Açısal Büyütme', math: `|M| = ${fmt(fObj, 1)} / ${fmt(f2, 1)} = ${fmt(mag, 1)}×` },
            { label: 'Afokal Tüp Uzunluğu', math: `L = ${fmt(fObj, 1)} + ${fmt(f2, 1)} = ${fmt(len, 1)} cm` }
          ]
        : [
            { label: 'Objektif ve Oküler Büyütmesi', math: `M_obj = ${fmt(tube, 1)} / ${fmt(fObj, 2)} = ${fmt(tube / fObj, 1)}×   |   M_ok = 25 / ${fmt(f2, 1)} = ${fmt(25 / f2, 1)}×` },
            { label: 'Toplam Büyütme ve Sistem Boyu', math: `|M| = ${fmt(mag, 1)}×   |   L = ${fmt(len, 1)} cm` }
          ]
    };
  }

  if (code === 'FİZ.12.1.3-zengin') {
    const mG = numCtrl(state, 'mGram', 20);
    const m = mG / 1000;
    const M = numCtrl(state, 'mBlock', 2);
    const v0 = numCtrl(state, 'v0', 260);
    const L = numCtrl(state, 'length', 1.5);
    const vCom = (m * v0) / (m + M);
    const ek0 = 0.5 * m * v0 * v0;
    const ek1 = 0.5 * (m + M) * vCom * vCom;
    const h = (vCom * vCom) / (2 * CONST.g);
    const lossPct = (M / (m + M)) * 100;
    const thDeg = rad2deg(Math.acos(Math.max(-1, Math.min(1, 1 - h / L))));
    return {
      formula: 'm·v₀ = (m + M)·v_ort   |   ½(m + M)v_ort² = (m + M)gh   |   cos θ = 1 − h / L',
      steps: [
        { label: 'Momentum Korunumu (Esnek Olmayan)', math: `v_ort = (${fmt(m, 3)} · ${fmt(v0, 0)}) / (${fmt(m + M, 3)}) = ${fmt(vCom, 2)} m/s` },
        { label: 'Yükselme ve Sapma Açısı', math: `h = ${fmt(vCom, 2)}² / (2·${fmt(CONST.g, 2)}) = ${fmt(h * 100, 1)} cm   ⇒   θ_maks = ${fmt(thDeg, 1)}°` },
        { label: 'Isıya Dönüşen Kinetik Enerji', math: `E_k0 = ${fmt(ek0, 1)} J → E_k1 = ${fmt(ek1, 1)} J   (Kayıp: %${fmt(lossPct, 1)})` }
      ]
    };
  }

  if (code === 'FİZ.12.2.2-zengin') {
    const cfg = state?.config || 'series';
    const k1 = numCtrl(state, 'k1', 120);
    const k2 = numCtrl(state, 'k2', 240);
    const k3 = numCtrl(state, 'k3', 180);
    const mass = numCtrl(state, 'mass', 3);
    const F = mass * CONST.g;
    const kEq = cfg === 'parallel'
      ? k1 + k2
      : cfg === 'mixed'
        ? ((k1 + k2) * k3) / (k1 + k2 + k3)
        : (k1 * k2) / (k1 + k2);
    const xEq = F / kEq;
    const ep = 0.5 * kEq * xEq * xEq;
    const fStr = cfg === 'parallel'
      ? 'k_eş = k₁ + k₂   |   F = k_eş · x   |   E_p = ½ k_eş x²'
      : cfg === 'mixed'
        ? '1/k_eş = 1/(k₁ + k₂) + 1/k₃   |   F = k_eş · x   |   E_p = ½ k_eş x²'
        : 'k_eş = (k₁ · k₂) / (k₁ + k₂)   |   F = k_eş · x   |   E_p = ½ k_eş x²';
    return {
      formula: fStr,
      steps: [
        { label: 'Eşdeğer Yay Sabiti (k_eş)', math: cfg === 'parallel' ? `k_eş = ${fmt(k1, 0)} + ${fmt(k2, 0)} = ${fmt(kEq, 1)} N/m` : cfg === 'mixed' ? `k₁₂ = ${fmt(k1 + k2, 0)} N/m  ⇒  k_eş = ${fmt(kEq, 1)} N/m` : `k_eş = (${fmt(k1, 0)}·${fmt(k2, 0)}) / (${fmt(k1 + k2, 0)}) = ${fmt(kEq, 1)} N/m` },
        { label: 'Denge Uzaması (Hooke Yasası)', math: `x = (${fmt(mass, 1)}·${fmt(CONST.g, 2)}) / ${fmt(kEq, 1)} = ${fmt(xEq * 100, 1)} cm` },
        { label: 'Depolanan Esneklik Enerjisi', math: `E_p = ½ · ${fmt(kEq, 1)} · ${fmt(xEq, 3)}² = ${fmt(ep, 2)} J` }
      ]
    };
  }

  if (code === 'FİZ.12.2.6-zengin') {
    const profiles = {
      city: { name: 'Şehir İçi', evAux: 5, rw: 0.72, iceIdle: 16, iceDrive: 8, w100: 10.5 },
      mixed: { name: 'Karma', evAux: 4, rw: 0.44, iceIdle: 9, iceDrive: 7, w100: 12.5 },
      highway: { name: 'Otoyol', evAux: 3, rw: 0.14, iceIdle: 3, iceDrive: 7, w100: 16.0 }
    };
    const p = profiles[state?.driveMode] || profiles.mixed;
    const eIn = numCtrl(state, 'energyIn', 50);
    const regen = numCtrl(state, 'regenPct', 18);
    const baseBrake = Math.round(18 * p.rw);
    const gain = Math.max(0, Math.min(baseBrake, regen * p.rw * 0.55));
    const evPct = Math.max(62, Math.min(92, 100 - (6 + 5 + 8 + p.evAux + (baseBrake - gain))));
    const icePct = 100 - (33 + 27 + p.iceIdle + p.iceDrive + 2);
    const evUse = eIn * (evPct / 100);
    const iceUse = eIn * (icePct / 100);
    return {
      formula: 'η = (E_faydalı / E_giriş) · 100   |   Menzil = (E_faydalı / Tüketim) · 100',
      steps: [
        { label: `Net Verim (${p.name})`, math: `Elektrikli: %${fmt(evPct, 1)} (+%${fmt(gain, 1)} rejenerasyon)   |   Benzinli: %${fmt(icePct, 0)}` },
        { label: 'Tekerleğe Aktarılan Enerji', math: `EV: ${fmt(evUse, 1)} kWh   |   Benzinli: ${fmt(iceUse, 1)} kWh   (Giriş: ${fmt(eIn, 0)} kWh)` },
        { label: 'Tahmini Menzil Karşılaştırması', math: `EV: ${fmt((evUse / p.w100) * 100, 0)} km   vs   Benzinli: ${fmt((iceUse / p.w100) * 100, 0)} km (${fmt(evPct / icePct, 1)}×)` }
      ]
    };
  }

  if (code === 'FİZ.12.3.5-zengin') {
    const i0 = numCtrl(state, 'i0', 100);
    const useMid = state?.useMid === 'on';
    const ang2 = numCtrl(state, 'ang2', 45);
    const ang3 = numCtrl(state, 'ang3', 90);
    const i1 = 0.5 * i0;
    const i2 = useMid ? i1 * Math.pow(Math.cos(deg2rad(ang2)), 2) : i1;
    const dAng = useMid ? (ang3 - ang2) : ang3;
    const i3 = i2 * Math.pow(Math.cos(deg2rad(dAng)), 2);
    return {
      formula: 'I₁ = I₀ / 2   |   I = I_önceki · cos²θ   (Malus Yasası)',
      steps: [
        { label: '1. Polarizör (Doğal Işık)', math: `I₁ = ${fmt(i0, 0)} / 2 = ${fmt(i1, 1)} W/m²` },
        { label: useMid ? '2. Ara Polarizör (θ₂)' : 'Ara Polarizör Kapalı', math: useMid ? `I₂ = ${fmt(i1, 1)} · cos²(${fmt(ang2, 0)}°) = ${fmt(i2, 1)} W/m²` : `Doğrudan analizöre ulaşır: I = ${fmt(i1, 1)} W/m²` },
        { label: 'Analizör Çıkış Şiddeti (I₃)', math: `I₃ = ${fmt(i2, 1)} · cos²(${fmt(dAng, 0)}°) = ${fmt(i3, 1)} W/m²   (Geçirgenlik: %${fmt(i0 > 0 ? (i3 / i0) * 100 : 0, 1)})` }
      ]
    };
  }

  if (code === 'FİZ.12.4.4-zengin') {
    const vbb = numCtrl(state, 'vbb', 2.2);
    const vcc = numCtrl(state, 'vcc', 9);
    const rbK = numCtrl(state, 'rbKohm', 20);
    const rc = numCtrl(state, 'rcOhm', 300);
    const beta = numCtrl(state, 'beta', 100);
    const icSat = Math.max(0, (vcc - 0.2) / rc);
    let ib = 0, ic = 0, vce = vcc, regime = 'Kesim (OFF)';
    if (vbb > 0.7) {
      ib = (vbb - 0.7) / (rbK * 1000);
      if (beta * ib < icSat) {
        ic = beta * ib;
        vce = vcc - ic * rc;
        regime = 'Aktif (Yükselteç)';
      } else {
        ic = icSat;
        vce = 0.2;
        regime = 'Doyum (ON)';
      }
    }
    const pMw = ic * ic * rc * 1000;
    return {
      formula: 'I_B = (V_BB − 0.7) / R_B   |   I_C = β · I_B ≤ (V_CC − 0.2) / R_C   |   V_CE = V_CC − I_C·R_C',
      steps: [
        { label: `Çalışma Bölgesi: ${regime}`, math: vbb > 0.7 ? `I_B = (${fmt(vbb, 2)} − 0.7) / ${fmt(rbK, 0)} kΩ = ${fmt(ib * 1e6, 1)} µA` : `V_BB = ${fmt(vbb, 2)} V ≤ 0.7 V  ⇒  I_B = 0 µA` },
        { label: 'Kollektör Akımı ve Doyum Sınırı', math: `I_C = ${fmt(ic * 1e3, 2)} mA   (I_C,doy = ${fmt(icSat * 1e3, 2)} mA, β = ${fmt(beta, 0)}×)` },
        { label: 'Çıkış Gerilimi ve Yük Gücü', math: `V_CE = ${fmt(vce, 2)} V   |   P_yük = I_C² · R_C = ${fmt(pMw, 1)} mW` }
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
    if (title.dataset.rawTitle !== nextTitle) {
      title.dataset.rawTitle = nextTitle;
      title.innerHTML = formatMathHTML(nextTitle);
    }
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
            <span class="tf7-fs-chip-k">${formatMathHTML(c.label)}:</span>
            <span class="tf7-fs-chip-v">${formatMathHTML(formatControlDisplay(c, state))}</span>
          </span>
        `).join('')
      : '<div class="tf7-fs-empty">Bu deneyde ayarlanabilir parametre bulunmuyor.</div>';

    const sol = buildPhysicsSolution(sim, state, measure);
    const stepsHtml = (sol.steps || []).map((st) => `
      <div class="tf7-fs-step-line">
        <span class="tf7-fs-step-label">${formatMathHTML(st.label)}</span>
        <span class="tf7-fs-step-math">${formatFormulaDisplayHTML(st.math)}</span>
      </div>
    `).join('');

    const metrics = Array.isArray(measure?.metrics) ? measure.metrics : [];
    const resultsHtml = metrics.length
      ? metrics.slice(0, 6).map((m) => `
          <div class="tf7-fs-res-badge">
            <span class="tf7-fs-res-label" title="${escapeHTML(m.label)}">${formatMathHTML(m.label)}</span>
            <span class="tf7-fs-res-val">${formatMathHTML(String(m.value ?? '—'))}${m.unit ? ` ${formatMathHTML(m.unit)}` : ''}</span>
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
          <div class="tf7-fs-formula-box">${formatFormulaDisplayHTML(sol.formula || '')}</div>
          ${sol.note ? `<div class="tf7-fs-note">${formatMathHTML(sol.note)}</div>` : ''}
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
  let openerEl = null;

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
      if (!modalEl || modalEl.style.display !== 'flex') return;
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        close();
        return;
      }
      trapDialogTabKey(ev, modalEl);
    };
    window.addEventListener('keydown', keyHandler, true);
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
    drawRichCtxText(ctx, xTitle, pad.left + plotW / 2, cssH - 4, plotW);

    ctx.save();
    ctx.translate(13, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const yTitle = meta ? `${meta.yLabel}${meta.yUnit ? ` (${meta.yUnit})` : ''}` : 'Çıktı';
    drawRichCtxText(ctx, yTitle, 0, 0, plotH);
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
              <th>${formatMathHTML(xColTitle)}</th>
              <th>${formatMathHTML(yColTitle)}</th>
            </tr>
          </thead>
          <tbody>
            ${lastResults.map((p, idx) => `
              <tr>
                <td class="idx">${idx + 1}</td>
                <td class="mono">${formatMathHTML(p.xFormatted)}</td>
                <td class="mono">${formatMathHTML(p.yFormatted)}</td>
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
          <span class="tf7-ps-fit-eq">${formatFormulaDisplayHTML(formatFitEquation(fit))}</span>
          <span class="tf7-ps-fit-r2">R<sup>2</sup> = ${Number.isFinite(fit.r2) ? fit.r2.toFixed(4) : '—'}</span>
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
    if (root.style.display !== 'flex') openerEl = captureFocusOpener();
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
    focusDialogInitial(root, root.querySelector('#btnCloseParamSweep'));
    onAnnounce?.('Otomatik parametre süpürücü açıldı.');
  }

  function close() {
    const wasOpen = Boolean(modalEl && modalEl.style.display === 'flex');
    if (modalEl) modalEl.style.display = 'none';
    if (wasOpen) restoreFocusOpener(openerEl);
    openerEl = null;
  }

  return { open, close };
}
