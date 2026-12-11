/**
 * On-demand single-flight loader for the local bundled Three.js runtime
 * (`vendor/three-lab-bundle.js`), keeping startup non-blocking under both
 * HTTP/HTTPS (code-split ESM) and offline `file://` (IIFE) execution while
 * preserving strict CSP (`script-src 'self'`, zero external CDNs).
 */

export const DEFAULT_THREE_SRC = 'vendor/three-lab-bundle.js';

let pendingPromise = null;

export function getThree() {
  return typeof globalThis !== 'undefined' && globalThis.THREE ? globalThis.THREE : null;
}

export function resolveThreeUrl(src = DEFAULT_THREE_SRC) {
  if (!src || src.includes('?')) return src;
  if (typeof document !== 'undefined' && typeof document.querySelector === 'function') {
    const versioned = document.querySelector('link[href*="?v="], script[src*="?v="]');
    const attr = versioned?.getAttribute?.('href') || versioned?.getAttribute?.('src') || '';
    const match = attr.match(/[?&]v=([^&#]+)/);
    if (match?.[1]) return `${src}?v=${match[1]}`;
  }
  return src;
}

export function ensureThree({ src = DEFAULT_THREE_SRC } = {}) {
  const loaded = getThree();
  if (loaded) return Promise.resolve(loaded);
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return Promise.resolve(null);
  }
  if (pendingPromise) return pendingPromise;

  const targetUrl = resolveThreeUrl(src);
  const promise = new Promise((resolve) => {
    let script = typeof document.querySelector === 'function'
      ? document.querySelector('script[data-three-loader="true"], script[src*="vendor/three-lab-bundle.js"]')
      : null;

    if (script && script.dataset?.threeState === 'failed') {
      script.remove?.();
      script = null;
    }

    const created = !script;
    if (!script) {
      script = document.createElement('script');
      script.src = targetUrl;
      script.async = true;
      if (script.dataset) script.dataset.threeLoader = 'true';
    }

    const finish = (ok) => {
      const three = ok ? getThree() : null;
      if (three) {
        if (script.dataset) script.dataset.threeState = 'loaded';
        resolve(three);
      } else {
        if (script.dataset) script.dataset.threeState = 'failed';
        if (created) script.remove?.();
        if (pendingPromise === promise) pendingPromise = null;
        resolve(null);
      }
    };

    if (typeof script.addEventListener === 'function') {
      script.addEventListener('load', () => finish(true), { once: true });
      script.addEventListener('error', () => finish(false), { once: true });
    } else {
      script.onload = () => finish(true);
      script.onerror = () => finish(false);
    }

    if (created) {
      const host = document.head || document.documentElement || document.body;
      if (!host) {
        finish(false);
        return;
      }
      host.appendChild(script);
    }
  });

  pendingPromise = promise;
  return promise;
}

export function preloadThree(options) {
  void ensureThree(options);
}

export function resetThreeLoaderForTests() {
  pendingPromise = null;
}
