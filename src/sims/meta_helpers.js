import { visibleOnScreen } from '../core/screen_visibility.js';

export const MERGED_CURRICULUM_OUTCOMES = new Map();

// Codes used by the previous studio release, including experiment variants and merged duplicates.
export const REVISED_SIM_CODES = new Map([
  ...MERGED_CURRICULUM_OUTCOMES,
  ['FİZ.10.1.4', 'FİZ.11.1.1'],
  ['FİZ.10.1.4-vakum', 'FİZ.11.1.1-vakum'],
  ['FİZ.10.1.5', 'FİZ.11.1.2'],
  ['FİZ.10.1.5-düşey', 'FİZ.11.1.2-dusey'],
  ['FİZ.11.1.2-düşey', 'FİZ.11.1.2-dusey'],
  ['FİZ.10.1.6', 'FİZ.11.1.3'],
  ['FİZ.10.1.6-eğik', 'FİZ.11.1.3-egik'],
  ['FİZ.11.1.3-eğik', 'FİZ.11.1.3-egik'],
  ['FİZ.10.1.7', 'FİZ.11.1.8'],
  ['FİZ.11.3.8-dispersiyon', 'FİZ.11.3.8'],
  ['FİZ.9.2.6-parkur', 'FİZ.9.2.6'],
  ['FİZ.10.1.2-zengin', 'FİZ.11.1.2-zengin'],
  ['FİZ.11.1.11-yatay', 'FİZ.11.1.10-yatay'],
  ['FİZ.11.1.11-konik', 'FİZ.11.1.9-konik'],
  ['FİZ.11.1.11-silindir', 'FİZ.11.1.9-silindir']
]);

export function canonicalSimCode(code) {
  return REVISED_SIM_CODES.get(code) ?? code;
}

export const PREVIOUS_SIM_CODES = new Map([
  ['FİZ.11.1.1', 'FİZ.11.1.4'],
  ['FİZ.11.1.2', 'FİZ.11.1.5'],
  ['FİZ.11.1.3', 'FİZ.11.1.6'],
  ['FİZ.11.1.4', 'FİZ.11.1.6'],
  ['FİZ.11.1.5', 'FİZ.11.1.8'],
  ['FİZ.11.1.6', 'FİZ.11.1.9'],
  ['FİZ.11.1.7', 'FİZ.11.1.10'],
  ['FİZ.10.3.4-lamba', 'FİZ.10.3.4'],
  ['FİZ.11.2.11-faz', 'FİZ.11.2.12'],
  ['FİZ.11.3.8-tayf', 'FİZ.12.3.6']
]);

export const LEGACY_SIM_CODES = new Map([
  ...PREVIOUS_SIM_CODES,
  ['FİZ.11.1.1', 'FİZ.11.1.1'],
  ['FİZ.11.1.2', 'FİZ.11.1.2'],
  ['FİZ.11.1.3', 'FİZ.11.1.3'],
  ['FİZ.11.1.4', 'FİZ.11.1.4'],
  ['FİZ.11.1.5', 'FİZ.11.1.9'],
  ['FİZ.11.1.6', 'FİZ.11.1.10'],
  ['FİZ.11.1.7', 'FİZ.11.1.10'],
  ['FİZ.11.1.8', 'FİZ.11.1.8'],
  ['FİZ.10.1.7', 'FİZ.11.1.2-dusey'],
  ['FİZ.10.1.8', 'FİZ.11.1.1-vakum'],
  ['FİZ.10.1.9', 'FİZ.11.1.3-egik'],
  ['FİZ.10.1.10', 'FİZ.11.1.8'],
  ['FİZ.10.3.1', 'FİZ.10.3.3'],
  ['FİZ.10.3.3', 'FİZ.10.3.4'],
  ['FİZ.11.2.6', 'FİZ.11.2.8'],
  ['FİZ.11.2.7', 'FİZ.11.2.6'],
  ['FİZ.11.2.8', 'FİZ.11.2.9'],
  ['FİZ.11.2.9', 'FİZ.11.2.10'],
  ['FİZ.11.2.10', 'FİZ.11.2.12']
]);

export function curriculumCode(sim) {
  return sim.outcomeCode || sim.code;
}

export function curriculumCodes(sim) {
  const codes = [curriculumCode(sim)];
  for (const [outcome, primary] of MERGED_CURRICULUM_OUTCOMES) {
    if (sim.code === primary) codes.push(outcome);
  }
  return codes;
}

// Guides, polls and feedback should invite another observation without disclosing the solution.
export function evidenceQuestion(sim) {
  if (sim?.misconception?.endsWith('?')) return sim.misconception;
  const control = sim?.controls?.find(c => c.label);
  return control
    ? `“${control.label}” için iki farklı ayar dene. Hangi gözlemin tahminini destekliyor veya değiştiriyor?`
    : 'Tahminini hangi iki gözlemle sınayabilirsin?';
}

export const EXPERIMENT_TRACKS = [
  { key: 'support', label: 'Destekleme' },
  { key: 'deepening', label: 'Derinleşme' },
  { key: 'enrichment', label: 'Zenginleştirme' },
];

export function curriculumLabel(sim) {
  if (sim.supplementary) {
    const track = EXPERIMENT_TRACKS.find(({ key }) => sim[key]);
    if (track) return track.label;
  }
  return curriculumCodes(sim).join(' / ');
}

export function enrichmentBadgeText(sim, { compact = false } = {}) {
  if (sim?.deepening) return 'Derinleşme';
  if (sim?.enrichmentOnly) {
    if (sim.fenLisesi) return compact ? '★ Fen Lisesi' : '★ Fen Lisesi · Zenginleştirme';
    return 'Zenginleştirme';
  }
  if (sim?.enrichment) {
    return compact ? 'Zenginleştirme' : 'Zenginleştirme içerir';
  }
  return '';
}

export function supportBadgeText(sim, { compact = false } = {}) {
  if (sim?.supportOnly) {
    return 'Destekleme';
  }
  if (sim?.support) {
    return compact ? 'Destekleme+' : 'Destekleme içerir';
  }
  return '';
}

export const ENV_PRESET_GROUPS = [
  {
    key: 'gravity',
    label: 'Ortam (g)',
    matchIds: ['g', 'gravity'],
    presets: [
      { label: 'Dünya', value: 10 },
      { label: 'Dünya Gerçek', value: 9.81 },
      { label: 'Ay', value: 1.62 },
      { label: 'Mars', value: 3.72 },
      { label: 'Jüpiter', value: 24.79 }
    ]
  },
  {
    key: 'fluid',
    label: 'Sıvı Ortamı',
    matchIds: ['rhoFluid', 'fluidDensity', 'liquidDensity'],
    presets: [
      { label: 'Su', valueKgM3: 1000 },
      { label: 'Yağ', valueKgM3: 800 },
      { label: 'Cıva', valueKgM3: 13600 },
      { label: 'Alkol', valueKgM3: 790 }
    ]
  },
  {
    key: 'medium',
    label: 'Kırıcı Ortam',
    matchIds: ['n2', 'n'],
    presets: [
      { label: 'Hava', value: 1.0 },
      { label: 'Su', value: 1.33 },
      { label: 'Cam', value: 1.52 },
      { label: 'Elmas', value: 2.42 }
    ]
  }
];

export function isControlVisible(ctrl, state) {
  if (!ctrl) return false;
  const activeScr = state?.activeScreen;
  if (!visibleOnScreen(activeScr, ctrl.screen)) {
    return false;
  }
  if (typeof ctrl.visibleWhen === 'function') {
    try {
      return Boolean(ctrl.visibleWhen(state));
    } catch {
      return true;
    }
  }
  return true;
}

export function resolveEnvPresetMatches(sim, state = {}) {
  if (!sim || !Array.isArray(sim.controls)) return [];
  const visibleControls = sim.controls.filter(c => isControlVisible(c, state));
  const matches = [];
  for (const grp of ENV_PRESET_GROUPS) {
    const ctrl = visibleControls.find((c) => grp.matchIds.includes(c.id));
    if (!ctrl) continue;
    if (ctrl.type === 'select') {
      const opts = (ctrl.options || []).map((o) => ({ label: o.label, value: o.value }));
      if (opts.length >= 2) matches.push({ grp, ctrl, options: opts });
      continue;
    }
    const min = Number(ctrl.min);
    const max = Number(ctrl.max);
    const step = Number(ctrl.step) || 0.01;
    const isGCm3 = grp.key === 'fluid' && ((ctrl.unit && ctrl.unit.includes('g/cm')) || max <= 30);
    const options = [];
    for (const p of grp.presets) {
      const raw = grp.key === 'fluid' ? (isGCm3 ? p.valueKgM3 / 1000 : p.valueKgM3) : p.value;
      // A named material or planet must match its value exactly on the control grid.
      if (!Number.isFinite(raw) || raw < min || raw > max) continue;
      const ticks = (raw - min) / step;
      if (Math.abs(ticks - Math.round(ticks)) < 1e-8) options.push({ label: p.label, value: raw });
    }
    if (options.length >= 2) matches.push({ grp, ctrl, options });
  }
  return matches;
}
