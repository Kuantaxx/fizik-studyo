/**
 * Dual-mode lazy portrait loader for HTTP/HTTPS and offline file:// execution.
 * - Over HTTP/HTTPS: points directly at binary image files under assets/ (zero upfront JS bloat,
 *   same-origin so WebGL CanvasTexture uploads remain untainted, cached lazily by sw.js).
 * - Over file://: injects classic data-URI wrapper scripts under vendor/ on demand so local
 *   double-click launches can still draw portraits onto WebGL CanvasTextures without CORS taint.
 */

const scriptPromises = new Map();

function isFileProtocol() {
  return typeof location !== 'undefined' && location.protocol === 'file:';
}

function loadClassicScriptOnce(relPath) {
  if (typeof document === 'undefined') return Promise.resolve(false);
  const existing = scriptPromises.get(relPath);
  if (existing) return existing;
  const promise = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = relPath;
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
  scriptPromises.set(relPath, promise);
  return promise;
}

export function getScientistPortraitUrl(id) {
  if (!id) return '';
  if (isFileProtocol()) {
    const map = globalThis.__SCIENTIST_PORTRAITS__;
    if (map && map[id]) return map[id];
  }
  return `assets/scientists/portraits/${encodeURIComponent(id)}.jpg`;
}

const PORTRAIT_PACK_SCRIPTS = [
  'vendor/scientist-portraits-1.js',
  'vendor/scientist-portraits-2.js',
  'vendor/scientist-portraits-3.js',
  'vendor/scientist-portraits-4.js',
];

export async function ensureScientistPortraitsForCanvas() {
  if (!isFileProtocol()) return null;
  if (globalThis.__SCIENTIST_PORTRAITS__ && Object.keys(globalThis.__SCIENTIST_PORTRAITS__).length >= 50) {
    return globalThis.__SCIENTIST_PORTRAITS__;
  }
  await Promise.all(PORTRAIT_PACK_SCRIPTS.map((rel) => loadClassicScriptOnce(rel)));
  return globalThis.__SCIENTIST_PORTRAITS__ || null;
}

export function getEkinCutoutUrl() {
  if (isFileProtocol() && globalThis.__EKIN_PORTRAIT__?.cutout) {
    return globalThis.__EKIN_PORTRAIT__.cutout;
  }
  return 'assets/ekin_cutout.webp';
}

export async function ensureEkinCutoutForCanvas() {
  if (!isFileProtocol()) return 'assets/ekin_cutout.webp';
  if (globalThis.__EKIN_PORTRAIT__?.cutout) return globalThis.__EKIN_PORTRAIT__.cutout;
  await loadClassicScriptOnce('vendor/ekin-portrait.js');
  return globalThis.__EKIN_PORTRAIT__?.cutout || 'assets/ekin_cutout.webp';
}

export function preloadScientistPortraits() {
  if (isFileProtocol()) {
    PORTRAIT_PACK_SCRIPTS.forEach((rel) => void loadClassicScriptOnce(rel));
  }
}
