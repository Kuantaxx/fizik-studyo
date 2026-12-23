/**
 * Decoupled, Zustand-compatible city state store and versioned localStorage cache.
 * Follows React state isolation & composition contracts:
 * - { state, actions, meta } interface decouples UI layers from underlying storage/implementation.
 * - subscribe(selector, listener, isEqual) notifies strictly when the derived slice changes.
 * - `transient` holds high-frequency per-frame values (camera pose, FPS, DPR) with zero fan-out.
 * - Explicit `hudMode` discriminant ('overview' | 'walk' | 'museum' | 'smartboard') avoids boolean sprawl.
 */

export const HUD_MODES = Object.freeze({
  OVERVIEW: 'overview',
  WALK: 'walk',
  MUSEUM: 'museum',
  SMARTBOARD: 'smartboard'
});

const memoryStorageCache = new Map();

export function createVersionedStorage(key, { version = 1, fallback, migrate } = {}) {
  const defaultValue = () => (typeof fallback === 'function' ? fallback() : fallback);

  function read() {
    if (memoryStorageCache.has(key)) return memoryStorageCache.get(key);
    let value = defaultValue();
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(key);
        if (raw != null) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.__v === version && 'data' in parsed) {
            value = parsed.data;
          } else if (typeof migrate === 'function') {
            value = migrate(parsed);
          } else {
            value = parsed;
          }
        }
      }
    } catch (_) {
      value = defaultValue();
    }
    memoryStorageCache.set(key, value);
    return value;
  }

  function write(data) {
    memoryStorageCache.set(key, data);
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem(key, JSON.stringify({ __v: version, data }));
      return true;
    } catch {
      // The current session can still read and export this copy.
      return false;
    }
  }

  function clearCache() {
    memoryStorageCache.delete(key);
  }

  return { key, version, read, write, clearCache };
}

export function clearVersionedStorageCache() {
  memoryStorageCache.clear();
}

/**
 * Schedules non-urgent UI updates (search filtering, drawer list rebuilds) to keep
 * WebGL camera drag and text input responsive (vanilla counterpart of startTransition).
 */
export function createDeferredScheduler(fn) {
  let scheduled = false;
  let timerId = 0;
  let rafId = 0;
  let lastArgs = null;

  const flush = () => {
    scheduled = false;
    timerId = 0;
    rafId = 0;
    const args = lastArgs;
    lastArgs = null;
    fn(...(args || []));
  };

  function schedule(...args) {
    lastArgs = args;
    if (scheduled) return;
    scheduled = true;
    if (typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(flush);
    } else {
      timerId = setTimeout(flush, 0);
    }
  }

  function cancel() {
    if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
    if (timerId) clearTimeout(timerId);
    rafId = 0;
    timerId = 0;
    scheduled = false;
    lastArgs = null;
  }

  return { schedule, flush, cancel };
}

export function createCityStore(initialOverrides = {}) {
  let state = {
    open: false,
    hudMode: HUD_MODES.OVERVIEW,
    activeCityId: null,
    hoveredCityId: null,
    lightingMode: 'day',
    weatherMode: 'clear',
    fxTier: 'full',
    physicsLayer: false,
    interiorCutaway: false,
    autoTour: false,
    holoVisible: false,
    searchQuery: '',
    ...initialOverrides
  };

  // High-frequency values updated inside the render loop without notifying UI subscribers.
  const transient = {
    dprTier: 0,
    avgFrameMs: 16.6,
    nearbyMonumentId: null,
    cameraYaw: 0
  };

  const listeners = new Set();

  function getState() {
    return state;
  }

  function setState(partial) {
    const patch = typeof partial === 'function' ? partial(state) : partial;
    if (!patch || typeof patch !== 'object') return;
    let changed = false;
    for (const key of Object.keys(patch)) {
      if (!Object.is(state[key], patch[key])) {
        changed = true;
        break;
      }
    }
    if (!changed) return;
    const prev = state;
    state = { ...state, ...patch };
    for (const sub of listeners) {
      const nextSlice = sub.selector(state);
      if (!sub.isEqual(sub.current, nextSlice)) {
        const prevSlice = sub.current;
        sub.current = nextSlice;
        sub.listener(nextSlice, prevSlice);
      }
    }
    void prev;
  }

  function subscribe(selector, listener, isEqual = Object.is) {
    const entry = {
      selector,
      listener,
      isEqual,
      current: selector(state)
    };
    listeners.add(entry);
    return () => listeners.delete(entry);
  }

  function deriveHudMode({ museumOpen, smartboard, walk }) {
    if (museumOpen) return HUD_MODES.MUSEUM;
    if (smartboard) return HUD_MODES.SMARTBOARD;
    if (walk) return HUD_MODES.WALK;
    return HUD_MODES.OVERVIEW;
  }

  const actions = {
    setOpen: (open) => setState({ open: Boolean(open) }),
    setHudMode: (hudMode) => setState({ hudMode }),
    syncHudMode: (flags) => setState({ hudMode: deriveHudMode(flags) }),
    setActiveCity: (activeCityId) => setState({ activeCityId: activeCityId || null }),
    setHoveredCity: (hoveredCityId) => setState({ hoveredCityId: hoveredCityId || null }),
    setLighting: (lightingMode) => setState({ lightingMode }),
    setWeather: (weatherMode) => setState({ weatherMode }),
    setFxTier: (fxTier) => setState({ fxTier }),
    setPhysicsLayer: (physicsLayer) => setState({ physicsLayer: Boolean(physicsLayer) }),
    setInteriorCutaway: (interiorCutaway) => setState({ interiorCutaway: Boolean(interiorCutaway) }),
    setAutoTour: (autoTour) => setState({ autoTour: Boolean(autoTour) }),
    setHoloVisible: (holoVisible) => setState({ holoVisible: Boolean(holoVisible) }),
    setSearchQuery: (searchQuery) => setState({ searchQuery: String(searchQuery || '') }),
    destroy: () => listeners.clear()
  };

  return {
    get state() {
      return state;
    },
    getState,
    setState,
    subscribe,
    actions,
    meta: {
      transient,
      modes: HUD_MODES
    }
  };
}
