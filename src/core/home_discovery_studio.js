// ============================================================================
// TYMM Fizik — Keşif Laboratuvarı Kontrolcüsü (7 Etkileşimli Mod)
// ============================================================================

import {
  escHtml,
  loadDiscoveryProgress,
  resetDiscoveryProgress,
  createLawColliderMod,
  createLawBreakerMod,
  createHistoricalDuelsMod,
  createForensicsMod
} from './home_discovery_core.js';
import {
  createInkPhysicsMod,
  createPhysicsMetroMod,
  createRealityOverlayMod
} from './home_discovery_interactive.js';
import { DISCOVERY_MODE_ICONS } from './home_signature_atlas.js';
import { canonicalSimCode, REVISED_SIM_CODES } from '../sims/index.js';

export const DISCOVERY_MODES = [
  { id: 'collide', label: 'Çarpıştır', subtitle: 'İki yasayı yan yana izle', factory: createLawColliderMod },
  { id: 'break-laws', label: 'Doğayı boz', subtitle: 'Temel sabitleri değiştir', factory: createLawBreakerMod },
  { id: 'duels', label: 'Düello', subtitle: 'Rakip teorileri sına', factory: createHistoricalDuelsMod },
  { id: 'forensics', label: 'Vaka çöz', subtitle: 'Kanıttan yasayı çıkar', factory: createForensicsMod },
  { id: 'sketch', label: 'Çiz ve bırak', subtitle: 'Rampa, ayna ve yük', factory: createInkPhysicsMod },
  { id: 'metro', label: 'Metro', subtitle: 'Bağlantılı deney ağı', factory: createPhysicsMetroMod },
  { id: 'reality', label: 'Gerçek dünya', subtitle: 'Ses, video ve sensör', factory: createRealityOverlayMod }
];

function normalizeSimCode(code) {
  return String(code || '').trim().replace(/İ/g, 'I').toUpperCase();
}

export function resolveDiscoveryModeId(modeId) {
  const clean = String(modeId || '').trim().toLowerCase();
  const match = DISCOVERY_MODES.find((m) => m.id === clean);
  return match ? match.id : DISCOVERY_MODES[0].id;
}

export function createHomeDiscoveryStudio({
  hostEl,
  getSims,
  getVisitedCodes,
  onSelectSim,
  onMissingSimCode,
  onModeChange,
  initialDark = true
}) {
  if (!hostEl) {
    return {
      start() {},
      stop() {},
      setTheme() {},
      openMode() {},
      getActiveMode: () => DISCOVERY_MODES[0],
      setInspectorOpen() {},
      isInspectorOpen: () => true,
      focusActiveTab() {},
      resize() {},
      destroy() {}
    };
  }

  let isDark = Boolean(initialDark);
  let activeId = DISCOVERY_MODES[0].id;
  let running = false;
  let inspectorOpen = true;
  let resizeRafA = 0;
  let resizeRafB = 0;
  const instances = new Map();

  function formatModeSubtitle(mode) {
    if (mode.id === 'metro') {
      const count = (getSims?.() || []).length;
      if (count > 0) return `${count} deneylik ağ`;
    }
    return mode.subtitle;
  }

  hostEl.innerHTML = `
    <div class="sd-shell" data-sd-shell>
      <nav class="sd-rail" aria-label="Keşif modülleri">
        <div class="sd-tabs" role="tablist" aria-label="Etkileşimli keşif modları">
          ${DISCOVERY_MODES.map((m, i) => `
            <button
              type="button"
              id="sdTab-${m.id}"
              class="sd-tab${i === 0 ? ' active' : ''}"
              role="tab"
              data-sd-tab="${m.id}"
              aria-selected="${i === 0}"
              aria-controls="sdPane-${m.id}"
              tabindex="${i === 0 ? '0' : '-1'}"
            >
              <span class="sd-tab-ico">${DISCOVERY_MODE_ICONS[m.id] || ''}</span>
              <span class="sd-tab-copy">
                <span class="sd-tab-head"><span class="sd-tab-title">${escHtml(m.label)}</span><span class="sd-tab-badge" data-sd-badge="${m.id}" hidden></span></span>
                <span class="sd-tab-sub">${escHtml(formatModeSubtitle(m))}</span>
              </span>
            </button>
          `).join('')}
        </div>
        <div class="sd-rail-foot" data-sd-rail-foot>
          <div class="sd-label-row">
            <span class="sd-label">Keşif görevleri</span>
            <span class="sd-mono" data-sd-total-prog>0 / 24</span>
          </div>
          <div class="sd-progress-track" aria-hidden="true"><div class="sd-progress-fill" data-sd-total-bar></div></div>
          <button type="button" class="sd-rail-reset" data-sd-reset-progress>İlerlemeyi sıfırla</button>
        </div>
      </nav>
      <div class="sd-deck" data-sd-deck></div>
    </div>
  `;

  const shellEl = hostEl.querySelector('[data-sd-shell]');
  const deckEl = hostEl.querySelector('[data-sd-deck]');
  const tabsList = [...hostEl.querySelectorAll('[data-sd-tab]')];

  function scheduleResize() {
    if (resizeRafA) window.cancelAnimationFrame(resizeRafA);
    if (resizeRafB) window.cancelAnimationFrame(resizeRafB);
    resizeRafA = window.requestAnimationFrame(() => {
      resizeRafA = 0;
      instances.get(activeId)?.ctrl.resize?.();
      resizeRafB = window.requestAnimationFrame(() => {
        resizeRafB = 0;
        instances.get(activeId)?.ctrl.resize?.();
      });
    });
  }

  function setBadge(id, text, show) {
    const el = hostEl.querySelector(`[data-sd-badge="${id}"]`);
    if (!el) return;
    el.hidden = !show;
    if (show) el.textContent = text;
  }

  function syncModeBadges() {
    const prog = loadDiscoveryProgress();
    const collideDone = Object.values(prog.collideGoals || {}).filter(Boolean).length;
    const breakDone = Object.values(prog.breakGoals || {}).filter(Boolean).length;
    const duelCount = Object.keys(prog.duelVotes || {}).length;
    const sketchDone = Object.values(prog.sketchSolved || {}).filter(Boolean).length;
    const sims = getSims?.() || [];
    const visited = getVisitedCodes?.() || new Set();
    const metroDone = sims.filter((s) => visited.has(s.code)).length;

    setBadge('collide', `${collideDone}/6`, collideDone > 0);
    setBadge('break-laws', `${breakDone}/6`, breakDone > 0);
    setBadge('duels', `${duelCount}/7`, duelCount > 0);
    setBadge('forensics', String(prog.forensicsSolved), prog.forensicsSolved > 0);
    setBadge('sketch', `${sketchDone}/5`, sketchDone > 0);
    setBadge('metro', `${metroDone}/${sims.length}`, sims.length > 0 && metroDone > 0);
    setBadge('reality', `%${prog.motionBestMatch}`, prog.motionBestMatch > 0);

    const totalDone = collideDone + breakDone + duelCount + sketchDone;
    const totalMax = 24;
    const totalEl = hostEl.querySelector('[data-sd-total-prog]');
    const barEl = hostEl.querySelector('[data-sd-total-bar]');
    if (totalEl) totalEl.textContent = `${totalDone} / ${totalMax}`;
    if (barEl) barEl.style.width = `${Math.round((totalDone / totalMax) * 100)}%`;
  }

  let resetArmed = false;
  let resetTimer = 0;
  const resetBtnEl = hostEl.querySelector('[data-sd-reset-progress]');
  resetBtnEl?.addEventListener('click', () => {
    if (!resetArmed) {
      resetArmed = true;
      resetBtnEl.classList.add('is-armed');
      resetBtnEl.textContent = 'Emin misin? Tekrar tıkla';
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        resetArmed = false;
        resetBtnEl.classList.remove('is-armed');
        resetBtnEl.textContent = 'İlerlemeyi sıfırla';
      }, 4000);
      return;
    }
    window.clearTimeout(resetTimer);
    resetArmed = false;
    resetBtnEl.classList.remove('is-armed');
    resetBtnEl.textContent = 'İlerlemeyi sıfırla';
    resetDiscoveryProgress();
    for (const entry of instances.values()) {
      entry.ctrl.refresh?.();
    }
    syncModeBadges();
  });

  function syncModeSubtitles() {
    tabsList.forEach((tab) => {
      const meta = DISCOVERY_MODES.find((m) => m.id === tab.dataset.sdTab);
      const subEl = tab.querySelector('.sd-tab-sub');
      if (meta && subEl) subEl.textContent = formatModeSubtitle(meta);
    });
    syncModeBadges();
  }

  function openSimCode(code) {
    const raw = String(code || '').trim();
    if (!raw) return;
    const sims = getSims?.() || [];
    const norm = normalizeSimCode(raw);
    const revisedKey = [...REVISED_SIM_CODES.keys()].find((key) => normalizeSimCode(key) === norm);
    const canonical = canonicalSimCode(revisedKey ?? raw);
    const normCanonical = normalizeSimCode(canonical);
    const match = sims.find(
      (s) => s.code === raw || normalizeSimCode(s.code) === norm || normalizeSimCode(s.code) === normCanonical
    );
    if (match) {
      onSelectSim?.(match);
    } else {
      onMissingSimCode?.(raw);
    }
  }

  function ensureInstance(id) {
    const resolved = resolveDiscoveryModeId(id);
    if (instances.has(resolved)) return instances.get(resolved);
    const meta = DISCOVERY_MODES.find((m) => m.id === resolved) || DISCOVERY_MODES[0];
    const pane = document.createElement('div');
    pane.className = 'sd-pane';
    pane.id = `sdPane-${meta.id}`;
    pane.dataset.sdPane = meta.id;
    pane.setAttribute('role', 'tabpanel');
    pane.setAttribute('aria-labelledby', `sdTab-${meta.id}`);
    pane.innerHTML = `
      <div class="sd-stage"></div>
      <aside class="sd-panel" id="sdInspector-${meta.id}" aria-label="${escHtml(meta.label)} kontrolleri"></aside>
    `;
    deckEl.appendChild(pane);
    const ctrl = meta.factory({
      stageEl: pane.querySelector('.sd-stage'),
      panelEl: pane.querySelector('.sd-panel'),
      isDark,
      getSims,
      getVisitedCodes,
      onSelectSim: (sim) => onSelectSim?.(sim),
      onOpenSimCode: openSimCode,
      onProgressChange: syncModeBadges
    });
    const entry = { pane, ctrl, meta };
    instances.set(meta.id, entry);
    return entry;
  }

  function syncActivePlayback() {
    for (const [id, entry] of instances.entries()) {
      const isAct = id === activeId;
      entry.pane.hidden = !isAct;
      if (isAct && running && !document.hidden) {
        entry.ctrl.start?.();
        entry.ctrl.refresh?.();
      } else {
        entry.ctrl.stop?.();
        entry.ctrl.stopStreams?.();
      }
    }
  }

  function selectMode(id, { silent = false } = {}) {
    const resolved = resolveDiscoveryModeId(id);
    const meta = DISCOVERY_MODES.find((m) => m.id === resolved) || DISCOVERY_MODES[0];
    activeId = meta.id;
    ensureInstance(activeId);
    tabsList.forEach((tab) => {
      const isAct = tab.dataset.sdTab === activeId;
      tab.classList.toggle('active', isAct);
      tab.setAttribute('aria-selected', String(isAct));
      tab.setAttribute('tabindex', isAct ? '0' : '-1');
    });
    syncActivePlayback();
    scheduleResize();
    if (!silent) onModeChange?.(meta);
    return meta;
  }

  tabsList.forEach((tab, idx) => {
    tab.addEventListener('click', () => selectMode(tab.dataset.sdTab));
    tab.addEventListener('keydown', (e) => {
      const isNext = e.key === 'ArrowRight' || e.key === 'ArrowDown';
      const isPrev = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
      if (!isNext && !isPrev && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault();
      let nextIdx = idx;
      if (isNext) nextIdx = (idx + 1) % tabsList.length;
      else if (isPrev) nextIdx = (idx - 1 + tabsList.length) % tabsList.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabsList.length - 1;
      const target = tabsList[nextIdx];
      target.focus?.();
      selectMode(target.dataset.sdTab);
    });
  });

  let ro = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(() => {
      if (running) instances.get(activeId)?.ctrl.resize?.();
    });
    ro.observe(deckEl);
  }

  const onVisChange = () => {
    if (document.hidden) {
      for (const entry of instances.values()) {
        entry.ctrl.stop?.();
      }
    } else {
      syncActivePlayback();
    }
  };
  document.addEventListener('visibilitychange', onVisChange);

  function start() {
    running = true;
    syncModeSubtitles();
    ensureInstance(activeId);
    syncActivePlayback();
    scheduleResize();
  }

  function stop() {
    running = false;
    if (resizeRafA) { window.cancelAnimationFrame(resizeRafA); resizeRafA = 0; }
    if (resizeRafB) { window.cancelAnimationFrame(resizeRafB); resizeRafB = 0; }
    for (const entry of instances.values()) {
      entry.ctrl.stop?.();
      entry.ctrl.stopStreams?.();
    }
  }

  function setTheme(nextDark) {
    const val = Boolean(nextDark);
    if (val === isDark) return;
    isDark = val;
    for (const entry of instances.values()) {
      entry.ctrl.setTheme?.(isDark);
    }
  }

  function setInspectorOpen(next) {
    inspectorOpen = Boolean(next);
    shellEl?.classList.toggle('is-inspector-hidden', !inspectorOpen);
    scheduleResize();
  }

  function focusActiveTab() {
    const activeTab = tabsList.find((t) => t.dataset.sdTab === activeId) || tabsList[0];
    activeTab?.focus?.({ preventScroll: true });
  }

  function getActiveMode() {
    return DISCOVERY_MODES.find((m) => m.id === activeId) || DISCOVERY_MODES[0];
  }

  function destroy() {
    window.clearTimeout(resetTimer);
    stop();
    ro?.disconnect();
    document.removeEventListener('visibilitychange', onVisChange);
    for (const entry of instances.values()) {
      entry.ctrl.destroy?.();
    }
    instances.clear();
  }

  return {
    start,
    stop,
    setTheme,
    openMode: (id, opts) => selectMode(id, opts),
    getActiveMode,
    setInspectorOpen,
    isInspectorOpen: () => inspectorOpen,
    focusActiveTab,
    toggleActivePause: () => instances.get(activeId)?.ctrl.togglePause?.(),
    getActiveCanvas: () => instances.get(activeId)?.pane.querySelector('canvas') || null,
    resize: () => instances.get(activeId)?.ctrl.resize?.(),
    destroy
  };
}
