/**
 * Compound HUD shell registry and explicit mode variant descriptors for 3D Fizik Şehri.
 * Mirrors React compound-component boundaries (CityShell.Provider / CityHud.*) over the
 * zero-dependency DOM shell, managing priority hierarchy (`data-hud-mode`), adaptive glass
 * FX tier (`data-city-fx`), keyboard focus restoration, and polite screen-reader feedback.
 */
import { HUD_MODES } from './city_store.js';

export const HUD_VARIANTS = Object.freeze({
  OverviewHud: Object.freeze({
    mode: HUD_MODES.OVERVIEW,
    label: 'Kuş bakışı şehir görünümü',
    priority: { primary: ['canvas', 'dock'], secondary: ['topbar', 'drawer', 'minimap'], utility: ['liveTools'] },
    showPins: true,
    compactTools: false
  }),
  WalkModeHud: Object.freeze({
    mode: HUD_MODES.WALK,
    label: 'Kampüs yürüyüş modu',
    priority: { primary: ['canvas', 'walkBar'], secondary: ['minimap', 'nearPrompt'], utility: ['liveTools'] },
    showPins: true,
    compactTools: true
  }),
  MuseumHud: Object.freeze({
    mode: HUD_MODES.MUSEUM,
    label: '3B Bilim Tarihi Müzesi görünümü',
    priority: { primary: ['museumCanvas', 'exhibitCard'], secondary: ['minimap'], utility: [] },
    showPins: false,
    compactTools: true
  }),
  SmartboardHud: Object.freeze({
    mode: HUD_MODES.SMARTBOARD,
    label: 'Akıllı tahta sunum modu',
    priority: { primary: ['canvas', 'dock', 'boardOverlay'], secondary: ['topbar'], utility: ['liveTools'] },
    showPins: true,
    compactTools: true
  })
});

const VARIANT_BY_MODE = new Map(Object.values(HUD_VARIANTS).map((v) => [v.mode, v]));

export function getHudVariant(mode) {
  return VARIANT_BY_MODE.get(mode) || HUD_VARIANTS.OverviewHud;
}

export function attachCityHudShell(shellEl, store) {
  if (!shellEl || !store) {
    return { announce() {}, rememberFocus() {}, restoreFocus() {}, dispose() {} };
  }

  let liveRegion = shellEl.querySelector('#cityA11yLive');
  if (!liveRegion && typeof document !== 'undefined') {
    liveRegion = document.createElement('div');
    liveRegion.id = 'cityA11yLive';
    liveRegion.className = 'sr-only';
    liveRegion.setAttribute('role', 'status');
    liveRegion.setAttribute('aria-live', 'polite');
    liveRegion.setAttribute('aria-atomic', 'true');
    shellEl.appendChild(liveRegion);
  }

  let lastTriggerEl = null;

  const applyMode = (mode) => {
    const variant = getHudVariant(mode);
    shellEl.dataset.hudMode = variant.mode;
  };

  const applyFxTier = (tier) => {
    shellEl.dataset.cityFx = tier === 'lite' ? 'lite' : 'full';
  };

  applyMode(store.getState().hudMode);
  applyFxTier(store.getState().fxTier);

  const unsubs = [
    store.subscribe((s) => s.hudMode, (mode) => {
      applyMode(mode);
      announce(getHudVariant(mode).label);
    }),
    store.subscribe((s) => s.fxTier, applyFxTier)
  ];

  function announce(message) {
    if (!liveRegion || !message) return;
    liveRegion.textContent = '';
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => {
        if (liveRegion) liveRegion.textContent = message;
      });
    } else {
      liveRegion.textContent = message;
    }
  }

  function rememberFocus(el) {
    const target = el || (typeof document !== 'undefined' ? document.activeElement : null);
    if (target && typeof target.focus === 'function' && shellEl.contains(target)) {
      lastTriggerEl = target;
    }
  }

  function restoreFocus() {
    if (lastTriggerEl && lastTriggerEl.isConnected && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus({ preventScroll: true });
    }
    lastTriggerEl = null;
  }

  return {
    announce,
    rememberFocus,
    restoreFocus,
    getVariant: () => getHudVariant(store.getState().hudMode),
    dispose() {
      for (const unsub of unsubs) unsub();
      unsubs.length = 0;
      lastTriggerEl = null;
    }
  };
}

export const CityShell = Object.freeze({
  attach: attachCityHudShell,
  variants: HUD_VARIANTS,
  getVariant: getHudVariant
});
