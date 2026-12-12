const FOCUSABLE_SELECTOR = 'button, input, select, textarea, a[href], summary, [tabindex]';

export function getFocusableControls(container) {
  if (!container) return [];
  return [...container.querySelectorAll(FOCUSABLE_SELECTOR)].filter((el) => (
    el.tabIndex >= 0
    && !el.disabled
    && el.getClientRects().length > 0
    && getComputedStyle(el).visibility === 'visible'
  ));
}

export function captureFocusOpener(fallback = null) {
  const active = typeof document !== 'undefined' ? document.activeElement : null;
  const target = (typeof HTMLElement !== 'undefined' && active instanceof HTMLElement)
    ? active
    : fallback;
  return target?.closest?.('details.sim-menu')?.querySelector?.('summary') ?? target ?? null;
}

export function focusDialogInitial(container, preferred = null) {
  const controls = getFocusableControls(container);
  const target = (preferred && controls.includes(preferred)) ? preferred : controls[0];
  target?.focus?.({ preventScroll: true });
}

export function trapDialogTabKey(event, container) {
  if (event.key !== 'Tab' || !container) return false;
  event.stopPropagation();
  const controls = getFocusableControls(container);
  if (!controls.length) {
    event.preventDefault();
    return true;
  }
  const first = controls[0];
  const last = controls[controls.length - 1];
  const index = controls.indexOf(document.activeElement);
  if (index < 0 || (event.shiftKey ? index === 0 : index === controls.length - 1)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
  return true;
}

export function restoreFocusOpener(opener) {
  if (!opener || typeof opener.focus !== 'function') return;
  if (opener.isConnected === false) return;
  if (typeof opener.getClientRects === 'function' && opener.getClientRects().length === 0) return;
  try {
    opener.focus({ preventScroll: true });
  } catch (_) {
    // Ignore focus restore failure on detached or inert controls
  }
}
