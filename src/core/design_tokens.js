// Read application colors once per theme. Optical wavelengths, force vectors
// and other physical encodings belong to the simulation palettes.
const LIGHT_THEMES = new Set(['phet-light', 'daylight', 'nordic', 'sepia', 'projector', 'okul-lab']);
const TOKENS = {
  canvas: '--bg-canvas',
  surface: '--bg-surface',
  elevated: '--bg-elevated',
  text: '--text-primary',
  muted: '--text-muted',
  accent: '--accent',
  border: '--border-subtle',
  borderStrong: '--border-strong',
  graphGrid: '--graph-grid',
  graphAxis: '--graph-axis',
  graphPrimary: '--graph-primary',
  graphSecondary: '--graph-secondary',
  bench: '--bench-background',
  // Unified Figma Architectural Maquette UI tokens (legacy keys kept for compatibility)
  panel: '--tf7-panel',
  panel2: '--tf7-panel2',
  hover: '--tf7-hover',
  seam: '--tf7-seam',
  seamStrong: '--tf7-seam-strong',
  ink: '--tf7-ink',
  ink2: '--tf7-ink2',
  orange: '--tf7-orange',
  yellow: '--tf7-yellow',
  radius: '--tf7-r',
  fontSans: '--tf7-sans',
  fontMono: '--tf7-mono',
  // Semantic aliases decoupled from literal color names (e.g. orange -> accentPrimary)
  accentPrimary: '--accent-primary',
  accentTint: '--accent-tint',
  surfacePanel: '--surface-panel',
  surfacePanelAlt: '--surface-panel-alt',
  surfaceHover: '--surface-hover',
  borderSeam: '--border-seam',
  borderSeamStrong: '--border-seam-strong',
  textInk: '--text-ink',
  textInkSecondary: '--text-ink-secondary'
};

const SEMANTIC_LEGACY_MAP = {
  accentPrimary: 'orange',
  accentTint: 'yellow',
  surfacePanel: 'panel',
  surfacePanelAlt: 'panel2',
  surfaceHover: 'hover',
  borderSeam: 'seam',
  borderSeamStrong: 'seamStrong',
  textInk: 'ink',
  textInkSecondary: 'ink2'
};

function withSemanticAliases(base) {
  return {
    ...base,
    accentPrimary: base.orange,
    accentTint: base.yellow,
    surfacePanel: base.panel,
    surfacePanelAlt: base.panel2,
    surfaceHover: base.hover,
    borderSeam: base.seam,
    borderSeamStrong: base.seamStrong,
    textInk: base.ink,
    textInkSecondary: base.ink2
  };
}

const LIGHT_FALLBACK = withSemanticAliases({
  light: true, canvas: '#f1f5f4', surface: '#ffffff', elevated: '#f2f6f5',
  text: '#0f1f23', muted: '#24383d', accent: '#0f6b63',
  border: '#dce4e2', borderStrong: '#b7c7c4',
  graphGrid: '#dce4e2', graphAxis: '#2f454b', graphPrimary: '#0f6b63', graphSecondary: '#a35602',
  bench: '#183036',
  panel: '#F8FAF9', panel2: '#EEF3F2', hover: '#E1EAE8',
  seam: 'rgba(15, 31, 35, 0.12)', seamStrong: 'rgba(15, 31, 35, 0.24)',
  ink: '#0F1F23', ink2: '#2D4247', orange: '#0F6B63', yellow: '#E0F2EF',
  radius: '10px',
  fontSans: "'Outfit', system-ui, -apple-system, 'Segoe UI', sans-serif",
  fontMono: "'JetBrains Mono', ui-monospace, Menlo, monospace"
});
const DARK_FALLBACK = withSemanticAliases({
  light: false, canvas: '#0a0f18', surface: '#111827', elevated: '#172133',
  text: '#f3f6fa', muted: '#b6c5d8', accent: '#14b8a6',
  border: 'rgba(226, 232, 240, 0.10)', borderStrong: 'rgba(226, 232, 240, 0.22)',
  graphGrid: '#243247', graphAxis: '#b0c0d4', graphPrimary: '#2dd4bf', graphSecondary: '#fbbf24',
  bench: '#111827',
  panel: '#111827', panel2: '#172133', hover: '#213049',
  seam: 'rgba(226, 232, 240, 0.12)', seamStrong: 'rgba(45, 212, 191, 0.34)',
  ink: '#F3F6FA', ink2: '#C8D3E1', orange: '#2DD4BF', yellow: '#134E4A',
  radius: '10px',
  fontSans: "'Outfit', system-ui, -apple-system, 'Segoe UI', sans-serif",
  fontMono: "'JetBrains Mono', ui-monospace, Menlo, monospace"
});
const PROJECTOR_FALLBACK = withSemanticAliases({
  ...LIGHT_FALLBACK, canvas: '#ffffff', surface: '#ffffff', elevated: '#f1f5f9',
  text: '#09090b', muted: '#334155', accent: '#1746b3',
  border: 'rgba(15, 23, 42, 0.18)', borderStrong: 'rgba(15, 23, 42, 0.36)',
  panel: '#FFFFFF', panel2: '#F1F5F9', hover: '#E2E8F0',
  seam: 'rgba(15, 23, 42, 0.22)', seamStrong: 'rgba(15, 23, 42, 0.44)',
  ink: '#09090B', ink2: '#1E293B',
  graphGrid: '#d5dee8', graphAxis: '#334155',
  graphPrimary: '#1746b3', graphSecondary: '#934500', orange: '#1746B3', yellow: '#DBEAFE'
});

const cache = new Map();
let previousRoot;

export function getStudioTheme(theme) {
  const root = globalThis.document?.documentElement;
  if (root !== previousRoot) {
    cache.clear();
    previousRoot = root;
  }
  const active = root?.dataset.theme;
  const name = theme || active || 'okul-lab';
  const palette = root?.dataset.a11yPalette;
  const contrast = root?.dataset.a11yContrast;
  const key = `${name}|${active}|${palette}|${contrast}`;
  if (cache.has(key)) return cache.get(key);

  const fallback = name === 'projector' ? PROJECTOR_FALLBACK
    : LIGHT_THEMES.has(name) ? LIGHT_FALLBACK : DARK_FALLBACK;
  if (!root || typeof globalThis.getComputedStyle !== 'function') return fallback;

  // Reports can request a light theme while the application itself is dark.
  let probe;
  if (name !== active) {
    probe = root.ownerDocument.createElement('div');
    probe.hidden = true;
    probe.dataset.theme = name;
    if (palette) probe.dataset.a11yPalette = palette;
    if (contrast) probe.dataset.a11yContrast = contrast;
    root.ownerDocument.body?.append(probe);
  }
  const style = getComputedStyle(probe || root);
  const light = style.colorScheme === 'light' ? true : style.colorScheme === 'dark' ? false : fallback.light;
  const themeTokens = { ...fallback, light };
  for (const [role, token] of Object.entries(TOKENS)) {
    if (role in SEMANTIC_LEGACY_MAP) continue;
    themeTokens[role] = style.getPropertyValue(token).trim() || fallback[role];
  }
  for (const [semantic, legacy] of Object.entries(SEMANTIC_LEGACY_MAP)) {
    themeTokens[semantic] = style.getPropertyValue(TOKENS[semantic]).trim() || themeTokens[legacy];
  }
  probe?.remove();
  cache.set(key, themeTokens);
  return themeTokens;
}
