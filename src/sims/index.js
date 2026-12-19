import { visibleOnScreen } from '../core/screen_visibility.js';
import { withCourseProject, buildCourseProjects } from './course_projects.js';
/**
 * TYMM Fizik Laboratuvarı v2 — Unified Modular Simulation Registry (Grades 9-12)
 * Sorted canonically by official MEB TYMM code: FİZ.<grade>.<unit>.<outcome>
 * Enforces official MEB TYMM unit themes and FBAB (Fizik Bilimi Alan Becerileri) tags.
 */
import { GRADE9_SIMS } from './grade9/index.js';
import { GRADE10_SIMS } from './grade10/index.js';
import { GRADE11_SIMS } from './grade11/index.js';
import { GRADE12_SIMS } from './grade12/index.js';
import { attachDefault3DRig } from '../core/rigs3d_registry.js';

const MERGED_CURRICULUM_OUTCOMES = new Map();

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

const MERGED_DUPLICATE_CODES = new Set([
  ...MERGED_CURRICULUM_OUTCOMES.keys(),
  'FİZ.11.3.8-dispersiyon',
  'FİZ.9.2.6-parkur'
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

const OFFICIAL_TYMM_THEME = {
  '9.1': 'Fizik Bilimi ve Kariyer Keşfi',
  '9.2': 'Kuvvet ve Hareket',
  '9.3': 'Akışkanlar',
  '9.4': 'Enerji',
  '10.1': 'Kuvvet ve Hareket',
  '10.2': 'Enerji',
  '10.3': 'Elektrik',
  '10.4': 'Dalgalar',
  '11.1': 'Kuvvet ve Hareket',
  '11.2': 'Elektrik ve Manyetizma',
  '11.3': 'Optik',
  '12.1': 'Kuvvet ve Hareket',
  '12.2': 'Enerji',
  '12.3': 'Dalgalar',
  '12.4': 'Madde ve Doğası'
};

function parseTymmCode(code) {
  const m = String(code || '').match(/(\d+)\.(\d+)(?:\.(\d+))?/);
  if (!m) return [99, 99, 99];
  return [Number(m[1]), Number(m[2]), Number(m[3] || 99)];
}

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

export function curriculumLabel(sim) {
  if (sim.enrichmentOnly) return `${curriculumCode(sim)} · Derinleşme`;
  if (sim.supportOnly) return `${curriculumCode(sim)} · Destekleme`;
  if (sim.supplementary) return 'Ek deney';
  const base = curriculumCodes(sim).join(' / ');
  if (sim.outcomeCode && sim.code.includes('-')) {
    const suffix = sim.code.slice(sim.code.indexOf('-') + 1);
    return `${base} (${suffix})`;
  }
  return base;
}

export function enrichmentBadgeText(sim, { compact = false } = {}) {
  if (sim?.enrichmentOnly) {
    if (sim.fenLisesi) return compact ? '★ Fen Lisesi' : '★ Fen Lisesi · Zenginleştirme';
    return 'Zenginleştirme';
  }
  if (sim?.enrichment) {
    return compact ? 'Derinleşme+' : 'Zenginleştirme içerir';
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

const TYMM_CLEAN_TITLES = {
  'FİZ.9.1.1-yontem': 'Bilimsel Yöntem ve Kontrollü Deney',
  'FİZ.9.3.2-uboru': 'U-Borusu ve Sıvı Basıncı',
  'FİZ.9.3.5-tasirma': 'Taşırma Kabı ve Kaldırma Kuvveti',
  'FİZ.9.3.7-kanat': 'Bernoulli İlkesi: Kanat ve Çatı',
  'FİZ.9.4.4-buzsu': 'Buz–Su Karışımında Isıl Denge',
  'FİZ.10.1.2': 'İvme ve Hız Değişimi (Bir Boyutta Sabit İvmeli Hareket)',
  'FİZ.10.1.3': 'Yatay Doğrultuda Sabit İvmeli Hareket Grafikleri',
  'FİZ.10.3.4-lamba': 'Lamba Parlaklığı ve Elektriksel Güç',
  'FİZ.10.3.4-olcum': 'Ampermetre ve Voltmetre Bağlantısı',
  'FİZ.10.4.6-ses': 'Ses Dalgaları ve Rezonans',
  'FİZ.11.1.1': 'Serbest Düşme',
  'FİZ.11.1.1-vakum': 'Vakumda Serbest Düşme',
  'FİZ.11.1.2': 'Yer Çekimi İvmesi Ölçümü',
  'FİZ.11.1.2-dusey': 'Düşey Doğrultuda Serbest Düşme ve İlk Hız',
  'FİZ.11.1.3': 'İki Boyutta Sabit İvmeli Hareket (Yatay İlk Hız)',
  'FİZ.11.1.3-egik': 'İki Boyutta Sabit İvmeli Hareket (Eğik İlk Hız)',
  'FİZ.11.1.5-asansor': 'Asansörde Dinamometre',
  'FİZ.11.1.6': 'Statik ve Kinetik Sürtünme',
  'FİZ.11.1.7': 'Sürtünme Kuvveti ve Temas Alanı',
  'FİZ.11.1.10-yatay': 'Düzgün Çembersel Hareket: Yatay Viraj',
  'FİZ.11.1.9-konik': 'Düzgün Çembersel Hareket: Konik Sarkaç',
  'FİZ.11.1.9-silindir': 'Düzgün Çembersel Hareket: Döner Silindir',
  'FİZ.11.2.8-paralel': 'Paralel Teller Arası Manyetik Kuvvet',
  'FİZ.11.2.11-ray': 'Manyetik Alanda Kayan Çubuk',
  'FİZ.11.2.13-iletim': 'Elektrik İletim Hattı ve Transformatör',
  'FİZ.11.3.3': 'Küresel Aynalar: 4 Temel Özel Işın',
  'FİZ.11.3.4': 'Küresel Aynalar: Odak Keşfi ve Görüntü',
  'FİZ.11.3.8': 'Prizmalar ve Birleşik Sistemlerde Işın Yolu',
  'FİZ.11.3.9': 'Mercekler: Odak Keşfi ve Görüntü',
  'FİZ.11.3.10': 'Mercekler: Görüntü Hesabı ve Büyüteç',
  'FİZ.11.3.10-goz': 'Göz Kusurları ve Mercekler',
  'FİZ.12.2.1': 'Yay Sabiti Deneyi (Hooke Yasası)',
  'FİZ.12.2.2': 'Yay Sabiti ve Geri Çağırıcı Kuvvet (Hooke Yasası)'
};

// Minimum logical width of workbenches with fixed-size readouts or scales.
const PANEL_WIDTHS = new Map([
  ['9.1.4', 540], ['9.2.4-zengin', 660], ['9.3.5-zengin', 590],
  ['9.4.4', 510], ['9.4.6-zengin', 560], ['10.2.5', 620], ['10.3.4-zengin', 660],
  ['10.3.5-zengin', 640], ['10.3.7', 650], ['10.4.2-destek', 510],
  ['11.1.2-zengin', 595], ['11.1.10-zengin', 660], ['11.2.4-zengin', 630],
  ['11.2.11-ray', 550], ['11.2.11-zengin', 535], ['11.2.13-iletim', 575],
  ['11.3.5-zengin', 610], ['11.3.10-zengin', 660], ['12.1.3-zengin', 625],
  ['12.2.2-zengin', 625], ['12.2.6-zengin', 640], ['12.3.5-zengin', 650],
  ['12.4.4-destek', 540], ['12.4.7-rutherford', 700], ['12.4.8-radyoaktivite', 645]
]);

function normalizeTymmMeta(sim) {
  const [grade, unit] = parseTymmCode(curriculumCode(sim));
  const officialTheme = OFFICIAL_TYMM_THEME[`${grade}.${unit}`];
  if (officialTheme) {
    sim.grade = grade;
    sim.curriculumUnit = unit;
    sim.theme = officialTheme;
  }
  if (Object.hasOwn(TYMM_CLEAN_TITLES, sim.code)) {
    sim.title = TYMM_CLEAN_TITLES[sim.code];
  }
  const width = PANEL_WIDTHS.get(sim.code.slice(4));
  if (width) {
    const draw = sim.render2D;
    sim.render2D = function(lab, state) {
      if (!lab.drawFittedPanel) return draw.call(this, lab, state);
      return lab.drawFittedPanel(width, panel => draw.call(this, panel, state));
    };
  }
  return attachDefault3DRig(sim);
}

export const ALL_SIMS = [
  ...GRADE9_SIMS,
  ...GRADE10_SIMS,
  ...GRADE11_SIMS,
  ...GRADE12_SIMS
]
  .filter(sim => !MERGED_DUPLICATE_CODES.has(sim.code))
  .map(normalizeTymmMeta)
  .map(withCourseProject)
  .sort((a, b) => {
    const [ga, ta, oa] = parseTymmCode(curriculumCode(a));
    const [gb, tb, ob] = parseTymmCode(curriculumCode(b));
    return (ga - gb) || (ta - tb) || (oa - ob) || (Number(Boolean(a.outcomeCode)) - Number(Boolean(b.outcomeCode)));
  });

export const COURSE_PROJECTS = buildCourseProjects(ALL_SIMS);

// Spiral curriculum cross-links (9 -> 10 -> 11 -> 12) enriching relatedCodes for every simulation
const SPIRAL_THEME_ANCHORS = {
  'Fizik Bilimi ve Kariyer Keşfi': ['FİZ.9.1.1', 'FİZ.9.1.2', 'FİZ.9.2.1'],
  'Kuvvet ve Hareket': ['FİZ.9.2.4', 'FİZ.10.1.3', 'FİZ.11.1.4', 'FİZ.12.1.3'],
  'Akışkanlar': ['FİZ.9.3.2', 'FİZ.9.3.5', 'FİZ.9.3.7'],
  'Enerji': ['FİZ.9.4.1', 'FİZ.10.2.4', 'FİZ.12.2.5'],
  'Elektrik': ['FİZ.10.3.3', 'FİZ.10.3.4', 'FİZ.11.2.1'],
  'Elektrik ve Manyetizma': ['FİZ.10.3.3', 'FİZ.11.2.4', 'FİZ.11.2.11'],
  'Dalgalar': ['FİZ.10.4.2', 'FİZ.10.4.5', 'FİZ.12.3.3'],
  'Optik': ['FİZ.11.3.2', 'FİZ.11.3.5', 'FİZ.12.3.6'],
  'Madde ve Doğası': ['FİZ.12.4.1', 'FİZ.12.4.2', 'FİZ.12.4.7']
};
const VALID_CODES = new Set(ALL_SIMS.map((s) => s.code));
for (let i = 0; i < ALL_SIMS.length; i++) {
  const sim = ALL_SIMS[i];
  const links = new Set((sim.relatedCodes || []).filter((c) => c !== sim.code && VALID_CODES.has(c)));
  // Link outcome siblings (e.g. core <-> destek / zengin / variant)
  const baseOut = curriculumCode(sim);
  if (baseOut !== sim.code && VALID_CODES.has(baseOut)) links.add(baseOut);
  for (const other of ALL_SIMS) {
    if (other.code !== sim.code && curriculumCode(other) === baseOut && links.size < 4) {
      links.add(other.code);
    }
  }
  // Link adjacent same-grade/same-theme neighbor + vertical spiral anchor
  for (const neighbor of [ALL_SIMS[i - 1], ALL_SIMS[i + 1]]) {
    if (neighbor && neighbor.grade === sim.grade && neighbor.theme === sim.theme && links.size < 4) {
      links.add(neighbor.code);
    }
  }
  for (const anchor of (SPIRAL_THEME_ANCHORS[sim.theme] || [])) {
    if (anchor !== sim.code && VALID_CODES.has(anchor) && links.size < 4) {
      links.add(anchor);
    }
  }
  sim.relatedCodes = [...links].slice(0, 4);
}

const ENV_PRESET_GROUPS = [
  {
    key: 'gravity',
    label: 'Ortam (g)',
    matchIds: ['g', 'gravity'],
    presets: [
      { label: 'Dünya (9,81)', value: 9.81 },
      { label: 'Sınav (10)', value: 10 },
      { label: 'Ay (1,62)', value: 1.62 },
      { label: 'Mars (3,72)', value: 3.72 },
      { label: 'Jüpiter (24,79)', value: 24.79 }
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
      { label: 'Hava (1,00)', value: 1.0 },
      { label: 'Su (1,33)', value: 1.33 },
      { label: 'Cam (1,52)', value: 1.52 },
      { label: 'Elmas (2,42)', value: 2.42 }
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
