/**
 * TYMM Sanal Fizik Laboratuvarı — Küresel Yazı Boyutu Kontrolcüsü
 * Anasayfa ve tüm simülasyon ekranlarında okunabilirliği artırmak için
 * 88% – 130% aralığında senkronize yazı ölçeği sağlar.
 */
export const FONT_SCALE_STEPS = Object.freeze([0.88, 0.94, 1.0, 1.1, 1.2, 1.3]);
const STORAGE_KEY = 'tymm_font_scale';

function normalizeScale(raw) {
  const num = Number(raw);
  if (!Number.isFinite(num)) return 1.0;
  let best = FONT_SCALE_STEPS[0];
  let bestDiff = Infinity;
  for (const step of FONT_SCALE_STEPS) {
    const diff = Math.abs(step - num);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = step;
    }
  }
  return best;
}

export function getSavedFontScale() {
  if (typeof window === 'undefined') return 1.0;
  try {
    return normalizeScale(window.localStorage.getItem(STORAGE_KEY) ?? 1.0);
  } catch (_) {
    return 1.0;
  }
}

export function syncFontScaleUI(scale) {
  if (typeof document === 'undefined') return;
  const idx = FONT_SCALE_STEPS.indexOf(scale);
  const pct = `${Math.round(scale * 100)}%`;
  document.querySelectorAll('[data-font-reset]').forEach((el) => {
    el.textContent = pct;
    el.setAttribute('aria-pressed', String(scale !== 1.0));
  });
  document.querySelectorAll('[data-font-step="-1"]').forEach((el) => {
    el.disabled = idx <= 0;
  });
  document.querySelectorAll('[data-font-step="1"]').forEach((el) => {
    el.disabled = idx >= FONT_SCALE_STEPS.length - 1;
  });
}

export function applyFontScale(rawScale, { persist = true, notify = true } = {}) {
  const scale = normalizeScale(rawScale);
  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty('--ui-font-scale', String(scale));
    document.documentElement.dataset.fontScale = String(Math.round(scale * 100));
    syncFontScaleUI(scale);
  }
  if (typeof window !== 'undefined') {
    window.__tymmFontScale = scale;
    if (persist) {
      try { window.localStorage.setItem(STORAGE_KEY, String(scale)); } catch (_) {}
    }
    if (notify) {
      window.dispatchEvent(new CustomEvent('tymm:fontscale', { detail: { scale } }));
    }
  }
  return scale;
}

export function stepFontScale(delta) {
  const cur = normalizeScale(typeof window !== 'undefined' && window.__tymmFontScale ? window.__tymmFontScale : getSavedFontScale());
  const idx = Math.max(0, FONT_SCALE_STEPS.indexOf(cur));
  const nextIdx = Math.max(0, Math.min(FONT_SCALE_STEPS.length - 1, idx + (delta > 0 ? 1 : -1)));
  return applyFontScale(FONT_SCALE_STEPS[nextIdx]);
}

export function bindFontScaleControls(root = typeof document !== 'undefined' ? document : null) {
  if (!root) return;
  applyFontScale(getSavedFontScale(), { persist: false, notify: false });
  root.querySelectorAll('[data-font-step]').forEach((btn) => {
    if (btn.dataset.fontBound === '1') return;
    btn.dataset.fontBound = '1';
    btn.addEventListener('click', () => {
      const dir = Number(btn.dataset.fontStep) || 0;
      if (dir !== 0) stepFontScale(dir);
    });
  });
  root.querySelectorAll('[data-font-reset]').forEach((btn) => {
    if (btn.dataset.fontBound === '1') return;
    btn.dataset.fontBound = '1';
    btn.addEventListener('click', () => {
      applyFontScale(1.0);
    });
  });
  syncFontScaleUI(getSavedFontScale());
}
