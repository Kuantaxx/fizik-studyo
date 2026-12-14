// ============================================================================
// TYMM Fizik — Ayrı Tam Ekran Keşif Laboratuvarı Sayfası (#discoveryView)
// ============================================================================

import { escHtml } from './home_discovery_core.js';
import {
  DISCOVERY_MODES,
  resolveDiscoveryModeId,
  createHomeDiscoveryStudio
} from './home_discovery_studio.js';
import { BRAND_ROSETTE_SVG, UI_ICONS } from './home_signature_atlas.js';

export function createDiscoveryPage({
  rootEl,
  getSims,
  getVisitedCodes,
  onSelectSim,
  onMissingSimCode,
  onClose,
  onToggleTheme,
  onModeChange,
  initialDark = true
}) {
  if (!rootEl) {
    return {
      open() {},
      close() {},
      isOpen: () => false,
      setTheme() {},
      getMode: () => DISCOVERY_MODES[0].id,
      destroy() {}
    };
  }

  let mounted = false;
  let openState = false;
  let isDark = Boolean(initialDark);
  let pseudoFullscreen = false;
  let lastFullscreenExitAt = 0;
  let currentModeId = DISCOVERY_MODES[0].id;
  let studio = null;

  let modeLabelEl = null;
  let btnBack = null;
  let btnPanel = null;
  let btnTheme = null;
  let btnFs = null;

  function isNativeFullscreen() {
    return Boolean(typeof document !== 'undefined' && document.fullscreenElement && (rootEl.contains(document.fullscreenElement) || document.fullscreenElement === rootEl));
  }

  function isFullscreenActive() {
    return pseudoFullscreen || isNativeFullscreen();
  }

  function syncThemeButton() {
    if (!btnTheme) return;
    const label = isDark ? 'Müze Taşı açık temaya geç' : 'Derin Rasathane koyu temaya geç';
    btnTheme.setAttribute('aria-pressed', String(isDark));
    btnTheme.setAttribute('aria-label', label);
    btnTheme.title = label;
    btnTheme.innerHTML = `${isDark ? UI_ICONS.sun : UI_ICONS.moon}<span class="dp-btn-text">${isDark ? 'Açık' : 'Koyu'}</span>`;
  }

  function syncPanelButton() {
    if (!btnPanel || !studio) return;
    const shown = studio.isInspectorOpen();
    btnPanel.setAttribute('aria-expanded', String(shown));
    btnPanel.setAttribute('aria-label', shown ? 'Kontrol panelini gizle' : 'Kontrol panelini göster');
    btnPanel.title = shown ? 'Akıllı tahta odağı için paneli gizle' : 'Kontrol panelini aç';
    btnPanel.innerHTML = `${UI_ICONS.panelToggle}<span class="dp-btn-text">${shown ? 'Paneli gizle' : 'Paneli aç'}</span>`;
  }

  function syncFsButton() {
    if (!btnFs) return;
    const active = isFullscreenActive();
    rootEl.classList.toggle('is-fullscreen', active);
    btnFs.setAttribute('aria-pressed', String(active));
    btnFs.setAttribute('aria-label', active ? 'Tam ekrandan çık' : 'Tam ekran aç');
    btnFs.title = active ? 'Tam ekrandan çık' : 'Tam ekran';
    btnFs.innerHTML = `${active ? UI_ICONS.shrink : UI_ICONS.expand}<span class="dp-btn-text">${active ? 'Çık' : 'Tam ekran'}</span>`;
  }

  function exitFullscreen() {
    pseudoFullscreen = false;
    if (isNativeFullscreen()) {
      try {
        document.exitFullscreen?.()?.catch?.(() => {});
      } catch (_) {}
    }
    lastFullscreenExitAt = Date.now();
    syncFsButton();
    studio?.resize();
  }

  function toggleFullscreen() {
    if (isFullscreenActive()) {
      exitFullscreen();
      return;
    }
    if (typeof rootEl.requestFullscreen === 'function') {
      try {
        const res = rootEl.requestFullscreen();
        if (res && typeof res.catch === 'function') {
          res.then(() => {
            syncFsButton();
            studio?.resize();
          }).catch(() => {
            pseudoFullscreen = true;
            syncFsButton();
            studio?.resize();
          });
          return;
        }
      } catch (_) {}
    }
    pseudoFullscreen = true;
    syncFsButton();
    studio?.resize();
  }

  function handleModeChanged(meta) {
    currentModeId = meta.id;
    if (modeLabelEl) modeLabelEl.textContent = meta.label;
    onModeChange?.(meta);
  }

  function onFullscreenChange() {
    if (!isNativeFullscreen() && !pseudoFullscreen) {
      lastFullscreenExitAt = Date.now();
    }
    syncFsButton();
    studio?.resize();
  }

  function onKeyDown(e) {
    if (!openState) return;
    const tag = e.target?.tagName;
    const isInteractiveFocus = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || e.target?.isContentEditable;
    if (!isInteractiveFocus && !e.ctrlKey && !e.metaKey && !e.altKey && /^[1-7]$/.test(e.key)) {
      const targetMode = DISCOVERY_MODES[Number(e.key) - 1];
      if (targetMode) {
        e.preventDefault();
        studio?.openMode?.(targetMode.id);
      }
      return;
    }
    if (e.key === ' ' || e.code === 'Space') {
      if (!isInteractiveFocus) {
        e.preventDefault();
        studio?.toggleActivePause?.();
      }
      return;
    }
    if (e.key !== 'Escape') return;
    if (isFullscreenActive()) {
      e.preventDefault();
      exitFullscreen();
      return;
    }
    if (Date.now() - lastFullscreenExitAt < 280) return;
    e.preventDefault();
    onClose?.();
  }

  function ensureMounted() {
    if (mounted) return;
    rootEl.dataset.surface = isDark ? 'dark' : 'light';
    rootEl.innerHTML = `
      <header class="dp-topbar">
        <div class="dp-topbar-start">
          <button type="button" id="btnDiscoveryBack" class="dp-back-btn" aria-label="Anasayfaya dön">
            ${UI_ICONS.backArrow}
            <span>Anasayfa</span>
          </button>
          <span class="dp-divider" aria-hidden="true"></span>
          <div class="dp-heading">
            <span class="dp-mark">${BRAND_ROSETTE_SVG}</span>
            <h1 class="dp-title">Keşif Laboratuvarı</h1>
            <span id="discoveryModeLabel" class="dp-mode-label" aria-live="polite">${escHtml(DISCOVERY_MODES[0].label)}</span>
          </div>
        </div>
        <div class="dp-topbar-actions">
          <button type="button" id="btnDiscoverySnapshot" class="dp-tool-btn" aria-label="Sahneyi PNG olarak indir" title="Sahneyi PNG olarak indir">PNG Al</button>
          <button type="button" id="btnDiscoveryPanel" class="dp-tool-btn" aria-expanded="true"></button>
          <button type="button" id="btnDiscoveryTheme" class="dp-tool-btn" aria-pressed="${isDark}"></button>
          <button type="button" id="btnDiscoveryFullscreen" class="dp-tool-btn" aria-pressed="false"></button>
        </div>
      </header>
      <div class="dp-body" data-dp-studio></div>
    `;

    btnBack = rootEl.querySelector('#btnDiscoveryBack');
    modeLabelEl = rootEl.querySelector('#discoveryModeLabel');
    btnPanel = rootEl.querySelector('#btnDiscoveryPanel');
    btnTheme = rootEl.querySelector('#btnDiscoveryTheme');
    btnFs = rootEl.querySelector('#btnDiscoveryFullscreen');
    const hostEl = rootEl.querySelector('[data-dp-studio]');

    studio = createHomeDiscoveryStudio({
      hostEl,
      getSims,
      getVisitedCodes,
      onSelectSim,
      onMissingSimCode,
      onModeChange: handleModeChanged,
      initialDark: isDark
    });

    btnBack?.addEventListener('click', () => onClose?.());
    rootEl.querySelector('#btnDiscoverySnapshot')?.addEventListener('click', () => {
      const cvs = studio?.getActiveCanvas?.();
      if (!cvs || typeof cvs.toDataURL !== 'function') return;
      try {
        const a = document.createElement('a');
        a.href = cvs.toDataURL('image/png');
        a.download = `kesif-${currentModeId || 'sahne'}.png`;
        a.click();
      } catch {
        // Tainted canvas guard
      }
    });
    btnPanel?.addEventListener('click', () => {
      studio?.setInspectorOpen(!studio.isInspectorOpen());
      syncPanelButton();
    });
    btnTheme?.addEventListener('click', () => {
      if (typeof onToggleTheme === 'function') {
        onToggleTheme(!isDark);
      } else {
        setTheme(!isDark);
      }
    });
    btnFs?.addEventListener('click', toggleFullscreen);

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFullscreenChange);

    syncThemeButton();
    syncPanelButton();
    syncFsButton();
    mounted = true;
  }

  function open(modeId = currentModeId, { focusBack = false, silentMode = false } = {}) {
    ensureMounted();
    const resolved = resolveDiscoveryModeId(modeId);
    currentModeId = resolved;
    rootEl.dataset.surface = isDark ? 'dark' : 'light';
    rootEl.classList.remove('hidden');
    rootEl.setAttribute('aria-hidden', 'false');
    if ('inert' in rootEl) rootEl.inert = false;
    openState = true;
    const meta = studio.openMode(resolved, { silent: silentMode });
    if (modeLabelEl && meta) modeLabelEl.textContent = meta.label;
    studio.start();
    syncThemeButton();
    syncPanelButton();
    syncFsButton();
    if (focusBack) {
      btnBack?.focus?.({ preventScroll: true });
    } else {
      studio.focusActiveTab();
    }
  }

  function close() {
    if (!openState && rootEl.classList.contains('hidden')) return;
    if (isFullscreenActive()) exitFullscreen();
    openState = false;
    studio?.stop();
    rootEl.classList.add('hidden');
    rootEl.setAttribute('aria-hidden', 'true');
    if ('inert' in rootEl) rootEl.inert = true;
  }

  function setTheme(nextDark) {
    const val = Boolean(nextDark);
    isDark = val;
    rootEl.dataset.surface = isDark ? 'dark' : 'light';
    studio?.setTheme(isDark);
    syncThemeButton();
  }

  function destroy() {
    close();
    document.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('fullscreenchange', onFullscreenChange);
    studio?.destroy();
    studio = null;
    mounted = false;
  }

  return {
    open,
    close,
    isOpen: () => openState,
    setTheme,
    getMode: () => currentModeId,
    setInspectorOpen: (next) => {
      ensureMounted();
      studio?.setInspectorOpen(next);
      syncPanelButton();
    },
    destroy
  };
}
