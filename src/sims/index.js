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
  ['FİZ.9.2.6-parkur', 'FİZ.9.2.6']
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
  'FİZ.10.1.2': 'Sabit İvmeli Doğrusal Hareket',
  'FİZ.10.1.3': 'Sabit İvmeli Hareket Grafikleri',
  'FİZ.10.3.4-lamba': 'Lamba Parlaklığı ve Elektriksel Güç',
  'FİZ.10.3.4-olcum': 'Ampermetre ve Voltmetre Bağlantısı',
  'FİZ.10.4.6-ses': 'Ses Dalgaları ve Rezonans',
  'FİZ.11.1.1': 'Serbest Düşme',
  'FİZ.11.1.1-vakum': 'Vakumda Serbest Düşme',
  'FİZ.11.1.2': 'Yer Çekimi İvmesi Ölçümü',
  'FİZ.11.1.2-dusey': 'Düşey Atış',
  'FİZ.11.1.3': 'Yatay Atış (İki Boyutta Sabit İvmeli Hareket)',
  'FİZ.11.1.3-egik': 'Eğik Atış',
  'FİZ.11.1.5-asansor': 'Asansörde Dinamometre',
  'FİZ.11.1.6': 'Statik ve Kinetik Sürtünme',
  'FİZ.11.1.7': 'Sürtünme ve Temas Alanı',
  'FİZ.11.1.11-yatay': 'Yatay Viraj',
  'FİZ.11.1.11-konik': 'Konik Sarkaç',
  'FİZ.11.1.11-silindir': 'Döner Silindir',
  'FİZ.11.2.8-paralel': 'Paralel Teller Arası Manyetik Kuvvet',
  'FİZ.11.2.11-ray': 'Manyetik Alanda Kayan Çubuk',
  'FİZ.11.2.13-iletim': 'Elektrik İletim Hattı ve Transformatör',
  'FİZ.11.3.3': 'Küresel Aynalar: 4 Temel Özel Işın',
  'FİZ.11.3.4': 'Küresel Aynalar: Odak Keşfi ve Görüntü',
  'FİZ.11.3.8': 'Prizmalarda Işın Yolu ve Renkler',
  'FİZ.11.3.9': 'Mercekler: Odak Keşfi ve Görüntü',
  'FİZ.11.3.10': 'Mercekler: Görüntü Hesabı ve Büyüteç',
  'FİZ.11.3.10-goz': 'Göz Kusurları ve Mercekler',
  'FİZ.12.2.1': 'Hooke Yasası: Yay Sabiti Keşfi',
  'FİZ.12.2.2': 'Hooke Yasası: Germe–Sıkıştırma ve Enerji'
};

function normalizeTymmMeta(sim) {
  const [grade, unit] = parseTymmCode(curriculumCode(sim));
  const officialTheme = OFFICIAL_TYMM_THEME[`${grade}.${unit}`];
  if (officialTheme) {
    sim.grade = grade;
    sim.theme = officialTheme;
  }
  if (Object.hasOwn(TYMM_CLEAN_TITLES, sim.code)) {
    sim.title = TYMM_CLEAN_TITLES[sim.code];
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
  .sort((a, b) => {
    const [ga, ta, oa] = parseTymmCode(curriculumCode(a));
    const [gb, tb, ob] = parseTymmCode(curriculumCode(b));
    return (ga - gb) || (ta - tb) || (oa - ob) || (Number(Boolean(a.outcomeCode)) - Number(Boolean(b.outcomeCode)));
  });
