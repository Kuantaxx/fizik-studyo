import { drawStudioSet } from '../core/studio_sets.js';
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
  if (sim.supplementary) return 'Ek deney';
  return curriculumCodes(sim).join(' / ');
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
  'FİZ.9.1.1': 'Fizik ve Diğer Disiplinler',
  'FİZ.9.1.1-yontem': 'Bilimsel Yöntem ve Kontrollü Deney',
  'FİZ.9.1.2': 'Fiziğin Alt Dalları',
  'FİZ.9.2.1-kumpas': 'Kumpas ve Mikrometre',
  'FİZ.9.2.4': 'Vektör Toplama ve Bileşenler',
  'FİZ.9.2.6': 'Hareket Kavramları',
  'FİZ.9.3.2-uboru': 'U-Borusu ve Sıvı Basıncı',
  'FİZ.9.3.3': 'Sıvı Basıncı ve Pascal İlkesi',
  'FİZ.9.3.5': 'Kaldırma Kuvveti',
  'FİZ.9.3.5-tasirma': 'Taşırma Kabı ve Kaldırma Kuvveti',
  'FİZ.9.3.5-zengin': 'Denizaltı ve Hava Kesesi Dengesi',
  'FİZ.9.3.6': 'Kaldırma ve Sıvı Basınç Kuvveti',
  'FİZ.9.3.7': 'Akışkanlarda Sürat ve Basınç',
  'FİZ.9.3.7-kanat': 'Kanat ve Çatıda Bernoulli İlkesi',
  'FİZ.9.3.7-destek': 'İki Kâğıt Arasında Bernoulli',
  'FİZ.9.4.1-genlesme': 'Isıl Genleşme ve Suyun Anomalisi',
  'FİZ.9.4.2-zengin': 'Termometre Ölçeklendirme',
  'FİZ.9.4.4-buzsu': 'Buz–Su Karışımında Isıl Denge',
  'FİZ.9.4.6': 'Katılarda Isı İletim Hızı',
  'FİZ.9.4.6-zengin': 'Çok Katmanlı Isı Yalıtımı',
  'FİZ.10.1.1': 'Sabit Hızlı Hareket',
  'FİZ.10.1.2': 'İvme ve Hız Değişimi',
  'FİZ.10.1.3': 'Sabit İvmeli Hareket Grafikleri',
  'FİZ.10.1.3-zengin': 'Çoklu Hareketli Grafikleri',
  'FİZ.10.2.1-destek': 'İş ve Kinetik Enerji',
  'FİZ.10.2.5': 'Enerji Kaynakları',
  'FİZ.10.3.2-destek': 'Ohm Yasası Devresi',
  'FİZ.10.3.4': 'Seri, Paralel ve Birleşik Dirençler',
  'FİZ.10.3.4-lamba': 'Lamba Parlaklığı ve Elektriksel Güç',
  'FİZ.10.3.4-olcum': 'Ampermetre ve Voltmetre',
  'FİZ.10.3.4-zengin': 'Wheatstone Köprüsü',
  'FİZ.10.3.4-destek': 'Seri ve Paralel Devre',
  'FİZ.10.3.5': 'Seri ve Paralel Üreteçler',
  'FİZ.10.4.1-zengin': 'Sarkaç ve Yay Periyodu',
  'FİZ.10.4.2-destek': 'Dalga Boyu ve Genlik',
  'FİZ.10.4.4-ortam': 'Ses ve Işığın Yayılması',
  'FİZ.10.4.6-ses': 'Ses Dalgaları ve Rezonans',
  'FİZ.11.1.1': 'Serbest Düşme',
  'FİZ.11.1.1-vakum': 'Vakumda Serbest Düşme',
  'FİZ.11.1.2': 'Yer Çekimi İvmesi',
  'FİZ.11.1.2-dusey': 'Düşey Serbest Düşme',
  'FİZ.11.1.2-zengin': 'Gezegenlerde Çekim İvmesi',
  'FİZ.11.1.2-destek': 'Serbest Düşme Grafikleri',
  'FİZ.11.1.3': 'İki Boyutta Hareket: Yatay',
  'FİZ.11.1.3-egik': 'İki Boyutta Hareket: Eğik',
  'FİZ.11.1.3-zengin': 'Hareketli Referansta Düşme',
  'FİZ.11.1.5-asansor': 'Asansörde Dinamometre',
  'FİZ.11.1.6': 'Statik ve Kinetik Sürtünme',
  'FİZ.11.1.7': 'Sürtünme ve Temas Alanı',
  'FİZ.11.1.10-yatay': 'Yatay Viraj',
  'FİZ.11.1.10-zengin': 'Sürtünmeli Eğimli Viraj',
  'FİZ.11.1.9-konik': 'Konik Sarkaç',
  'FİZ.11.1.9-silindir': 'Döner Silindir',
  'FİZ.11.2.1-elektroskop': 'Elektriklenme ve Elektroskop',
  'FİZ.11.2.4-zengin': 'Manyetik Maddeler',
  'FİZ.11.2.7': 'Elektromıknatıslar',
  'FİZ.11.2.8-paralel': 'Paralel Teller Arası Manyetik Kuvvet',
  'FİZ.11.2.11-ray': 'Manyetik Alanda Kayan Çubuk',
  'FİZ.11.2.13-iletim': 'Elektrik İletim Hattı',
  'FİZ.11.3.3': 'Küresel Aynalarda Özel Işınlar',
  'FİZ.11.3.4': 'Küresel Aynalarda Odak ve Görüntü',
  'FİZ.11.3.5-zengin': 'Yanal Kayma ve Refraktometre',
  'FİZ.11.3.8': 'Prizmalarda Işın Yolu',
  'FİZ.11.3.9': 'Merceklerde Odak ve Görüntü',
  'FİZ.11.3.10': 'Mercekler ve Büyüteç',
  'FİZ.11.3.10-goz': 'Göz Kusurları ve Mercekler',
  'FİZ.12.1.3-zengin': 'Balistik Sarkaç',
  'FİZ.12.1.4-zengin': 'Su Roketi',
  'FİZ.12.2.1': 'Yay Sabiti',
  'FİZ.12.2.1-destek': 'Yay Kuvveti ve Uzama',
  'FİZ.12.2.2': 'Yay Sabiti ve Geri Çağırıcı Kuvvet',
  'FİZ.12.2.2-zengin': 'Seri ve Paralel Yaylar',
  'FİZ.12.2.6-zengin': 'Elektrikli ve Benzinli Araç Verimi',
  'FİZ.12.3.3': 'Çift Yarıkta Girişim',
  'FİZ.12.3.4': 'Tek Yarıkta Kırınım',
  'FİZ.12.3.5-zengin': 'Işığın Polarizasyonu',
  'FİZ.12.4.2-compton': 'Compton ve de Broglie',
  'FİZ.12.4.2-destek': 'Fotoelektrik Eşik Enerjisi',
  'FİZ.12.4.3': 'Fotosel ve Fotodiyot'
};

// Minimum logical width of workbenches with fixed-size readouts or scales.
const PANEL_WIDTHS = new Map([
  ['9.1.2', 560], ['9.1.4', 540], ['9.2.4-zengin', 660], ['9.3.5-zengin', 590],
  ['9.4.4', 510], ['9.4.6-zengin', 560], ['10.2.5', 620], ['10.3.4-zengin', 660],
  ['10.3.5-zengin', 640], ['10.3.7', 650], ['10.4.2-destek', 510],
  ['11.1.10-kepler', 550], ['12.4.2-compton', 550],
  ['11.1.2-zengin', 595], ['11.1.10-zengin', 660], ['11.2.4-zengin', 630],
  ['11.2.11-ray', 550], ['11.2.11-zengin', 535], ['11.2.13-iletim', 575],
  ['11.3.5-zengin', 610], ['11.3.10-zengin', 660], ['12.1.3-zengin', 625],
  ['12.2.2-zengin', 625], ['12.2.6-zengin', 640], ['12.3.5-zengin', 650],
  ['12.4.4-destek', 540], ['12.4.7-rutherford', 700], ['12.4.8-radyoaktivite', 645]
]);

const THEME_PRIMARY_SOURCES = {
  'Fizik Bilimi ve Kariyer Keşfi': [
    { label: 'BIPM · Uluslararası Birimler Sistemi (SI) Broşürü', url: 'https://www.bipm.org/en/publications/si-brochure' },
    { label: 'TÜBİTAK Bilim Genç · Fizik ve Bilimsel Yöntem', url: 'https://bilimgenc.tubitak.gov.tr/' }
  ],
  'Kuvvet ve Hareket': [
    { label: 'PhET Interactive Simulations · Hareket ve Kuvvet', url: 'https://phet.colorado.edu/tr/simulations/filter?subjects=motion' },
    { label: 'NIST · Fiziksel Sabitler ve Mekanik Referansı', url: 'https://physics.nist.gov/cuu/Constants/' }
  ],
  'Akışkanlar': [
    { label: 'NASA Glenn Research Center · Akışkanlar ve Bernoulli', url: 'https://www.grc.nasa.gov/www/k-12/airplane/bern.html' },
    { label: 'PhET Interactive Simulations · Akışkan Basıncı ve Kaldırma', url: 'https://phet.colorado.edu/tr/simulations/under-pressure' }
  ],
  'Enerji': [
    { label: 'PhET Interactive Simulations · Enerji ve Isı Modelleri', url: 'https://phet.colorado.edu/tr/simulations/filter?subjects=work-energy-and-power' },
    { label: 'NIST · Termodinamik ve SI Enerji Birimleri', url: 'https://www.nist.gov/pml/owm/metric-si/si-units' }
  ],
  'Elektrik': [
    { label: 'PhET Interactive Simulations · Elektrik Devreleri', url: 'https://phet.colorado.edu/tr/simulations/filter?subjects=electricity-magnets-and-circuits' },
    { label: 'TÜBİTAK Bilim Genç · Elektrik ve Devre Analizi', url: 'https://bilimgenc.tubitak.gov.tr/' }
  ],
  'Elektrik ve Manyetizma': [
    { label: 'PhET Interactive Simulations · Elektrik ve Manyetizma', url: 'https://phet.colorado.edu/tr/simulations/filter?subjects=electricity-magnets-and-circuits' },
    { label: 'NIST · Elektromanyetik Temel Sabitler', url: 'https://physics.nist.gov/cuu/Constants/' }
  ],
  'Dalgalar': [
    { label: 'PhET Interactive Simulations · Dalgalar ve Ses', url: 'https://phet.colorado.edu/tr/simulations/filter?subjects=sound-and-waves' },
    { label: 'TÜBİTAK Bilim Genç · Dalga Mekaniği', url: 'https://bilimgenc.tubitak.gov.tr/' }
  ],
  'Optik': [
    { label: 'PhET Interactive Simulations · Geometrik Optik', url: 'https://phet.colorado.edu/tr/simulations/geometric-optics' },
    { label: 'NIST · Optik ve Elektromanyetik Spektrum', url: 'https://physics.nist.gov/cuu/Constants/' }
  ],
  'Madde ve Doğası': [
    { label: 'CERN · Parçacık ve Modern Fizik Eğitimi', url: 'https://home.cern/science/physics' },
    { label: 'NIST · Atomik ve Kuantum Fiziksel Sabitler', url: 'https://physics.nist.gov/cuu/Constants/' }
  ]
};

const TR_DECIMAL_UNIT_RE = /(\d+)\.(\d+)(?=\s*(?:m\b|s\b|kg\b|N\b|J\b|W\b|V\b|A\b|Ω|Hz\b|Pa\b|kPa\b|nm\b|eV\b|cm\b|mm\b|°C|K\b|°|%))/g;

function normalizeTurkishDecimals(text) {
  if (typeof text !== 'string' || !text.includes('.')) return text;
  return text.replace(TR_DECIMAL_UNIT_RE, '$1,$2');
}

function buildShortTitle(title) {
  if (typeof title !== 'string' || title.length <= 52) return '';
  let candidate = title.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  if (candidate.length <= 46) return candidate;
  const colonIdx = candidate.indexOf(':');
  if (colonIdx >= 16 && colonIdx <= 44) return candidate.slice(0, colonIdx).trim();
  const cut = candidate.slice(0, 45);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 24 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

const MISSING_SKILL_TAGS = {
  'FİZ.9.2.6-destek': 'FBAB7 • Veri Kullanma ve Model Oluşturma',
  'FİZ.9.4.3-destek': 'FBAB8 • Veriye Dayalı Tahmin ve Açıklama',
  'FİZ.10.2.1-destek': 'FBAB7 • Veri Kullanma ve Model Oluşturma',
  'FİZ.10.3.2-destek': 'FBAB8 • Veriye Dayalı Tahmin ve Açıklama',
  'FİZ.11.1.2-destek': 'FBAB7 • Veri Kullanma ve Model Oluşturma',
  'FİZ.11.3.5-destek': 'FBAB9 • Bilimsel Model Oluşturma'
};

const DIFFERENTIATION_PATCHES = {
  'FİZ.9.1.1': { support: true, supportRef: 'TYMM 9.1 · Görsel kavram desteği' },
  'FİZ.9.1.1-yontem': { enrichment: true, enrichmentRef: 'TYMM 9.1 · Kontrollü deney derinleşmesi' },
  'FİZ.10.4.6-zengin': { fenLisesi: true, enrichment: true, enrichmentOnly: true, enrichmentRef: 'Fen Lisesi · Harmonik dalga denklemi ve rezonans' },
  'FİZ.11.2.1-elektroskop': { support: true, supportRef: 'TYMM 11.2 · Kavramsal destekleme etkinliği' },
  'FİZ.11.2.3': { support: true, supportRef: 'TYMM 11.2 · Faraday kafesi görsel desteği' },
  'FİZ.11.2.4': { support: true, supportRef: 'TYMM 11.2 · Manyetik alan çizgileri desteği' }
};

const MISSING_LEGEND_MAP = {
  'FİZ.9.1.1': [
    { color: '#38bdf8', label: 'Fizik Disiplini' },
    { color: '#10b981', label: 'İlişkili Bilim Dalı' },
    { color: '#f59e0b', label: 'Etkileşim Bağlantısı' }
  ],
  'FİZ.9.1.2': [
    { color: '#38bdf8', label: 'Alt Dal' },
    { color: '#a78bfa', label: 'Teknolojik Uygulama' },
    { color: '#10b981', label: 'Ölçülen Büyüklük' }
  ],
  'FİZ.9.1.3': [
    { color: '#fbbf24', label: 'Bilim İnsanı / Dönem' },
    { color: '#38bdf8', label: 'Gözlem ve Model' },
    { color: '#f43f5e', label: 'Deneysel Kanıt' }
  ],
  'FİZ.9.1.4': [
    { color: '#38bdf8', label: 'Ulusal Merkez' },
    { color: '#a78bfa', label: 'Uluslararası Merkez' },
    { color: '#10b981', label: 'Araştırma Alanı' }
  ]
};

// Rebalance extreme option-length hints (correct >= 2x shortest & uniquely longest)
// Keys are sim codes; values map original correct substring -> balanced 4-option list (preserving correct index 0 before deterministic A/B/C/D shuffle)
const PROBE_LENGTH_PATCHES = {
  'FİZ.9.1.3': {
    options: [
      'Olayları kontrollü deneyle ölçüp kanıtlamak',
      'Yalnızca gökyüzü teleskobu ile gözlem yapmak',
      'Ölçüm yapmadan akıl yürütmeyle karar vermek',
      'Eski görüşleri sorgulamadan kabul etmek'
    ],
    correct: 0
  },
  'FİZ.9.2.1': {
    options: [
      'Elektrik akım şiddeti (A)',
      'Kuvvet büyüklüğü (N)',
      'Enerji miktarı (J)',
      'Basınç değeri (Pa)'
    ],
    correct: 0
  },
  'FİZ.9.2.2': {
    options: [
      'Kütle — Yer değiştirme',
      'Hız — İvme büyüklüğü',
      'Sürat — Sıcaklık değeri',
      'Kuvvet — Kütle büyüklüğü'
    ],
    correct: 0
  },
  'FİZ.9.3.4': {
    options: [
      'Değişmez, 76 cm kalır',
      'Birkaç santimetre azalır',
      'Birkaç santimetre artar',
      'Tümüyle çanağa boşalır'
    ],
    correct: 0
  },
  'FİZ.9.3.4-manometre': {
    options: [
      'Değişmez; dış basınç etkilemez.',
      'Azalır; dış hava seyrekleşmiştir.',
      'Sıfırlanır; denge tamamen bozulur.',
      'Artar; dış basınç düşmüştür.'
    ],
    correct: 0
  },
  'FİZ.9.3.5-tasirma': {
    options: [
      'Değişmez; ağırlığı kadar su taşırır.',
      'Ağırlığının yarısı kadar artar.',
      'Taşan suyun ağırlığı kadar azalır.',
      'Bloğun tüm ağırlığı kadar artar.'
    ],
    correct: 0
  },
  'FİZ.9.3.7-kanat': {
    options: [
      'İlk değerin dört katına çıkar.',
      'İlk değerin iki katına çıkar.',
      'İlk değerin yarısına düşer.',
      'Değişmeden aynı değerde kalır.'
    ],
    correct: 0
  },
  'FİZ.9.4.4': {
    options: [
      '20 °C – 50 °C arasında (suya yakın)',
      '50 °C – 80 °C arasında (demire yakın)',
      'Tam ortada, yaklaşık 50 °C değerinde',
      '80 °C değerinin belirgin üzerinde'
    ],
    correct: 0
  },
  'FİZ.10.1.3-fren': {
    options: [
      'İlk değerin dört katına çıkar.',
      'İlk değerin iki katına çıkar.',
      'İlk değerin yarısına düşer.',
      'Değişmeden aynı değerde kalır.'
    ],
    correct: 0
  },
  'FİZ.10.3.3-direnc': {
    options: [
      'Dörtte birine düşer.',
      'İlk değerin yarısı olur.',
      'Dört katına yükselir.',
      'Değişmez, sabit kalır.'
    ],
    correct: 0
  },
  'FİZ.11.1.9': {
    options: [
      'Koptuğu anda çembere teğet, sabit hızla düz gider.',
      'Daha büyük bir yarıçapla çembersel yörüngede döner.',
      'Merkezden dışarıya doğru dik (radyal) yönde fırlar.',
      'İçe doğru spiral çizerek kısa sürede yavaşlayıp durur.'
    ],
    correct: 0
  },
  'FİZ.11.1.9-zengin': {
    options: [
      'Kütle sabitken sürtünme arttığı için',
      'Hava direnci tamamen sıfırlandığı için',
      'Yer çekimi ivmesi küçüldüğü için',
      'Viraj dönüş yarıçapı büyüdüğü için'
    ],
    correct: 0
  },
  'FİZ.11.1.10-zengin': {
    options: [
      'Eğim boyunca yukarı (viraj dışına)',
      'Eğim boyunca aşağı (viraj içine)',
      'Tamamen düşey aşağı doğrultuda',
      'Sürtünme kuvveti sıfır değerindedir'
    ],
    correct: 0
  },
  'FİZ.11.2.11': {
    options: [
      'N kutbu (yaklaşan mıknatısı iter)',
      'S kutbu (yaklaşan mıknatısı çeker)',
      'Kutup yalnız mıknatıs durunca oluşur',
      'Bobin ucunda hiçbir kutup oluşmaz'
    ],
    correct: 0
  },
  'FİZ.11.2.11-zengin': {
    options: [
      'Değişken alanın girdap akımları',
      'Statik elektrostatik sürtünme',
      'Arşimet sıvı kaldırma kuvveti',
      'Fotoelektrik elektron salınımı'
    ],
    correct: 0
  },
  'FİZ.11.2.13-iletim': {
    options: [
      'Dörtte birine düşer.',
      'İlk değerin yarısı olur.',
      'İki katına yükselir.',
      'Değişmez, sabit kalır.'
    ],
    correct: 0
  },
  'FİZ.11.3.5': {
    options: [
      'Gelme açısı sınır açısını (41,8°) aştığında',
      'Gelme açısı 41,8° değerinden küçük olduğunda',
      'Camdan havaya geçerken tam yansıma olmaz.',
      'Gelme açısı normale dik (0°) olduğunda'
    ],
    correct: 0
  },
  'FİZ.11.3.8': {
    options: [
      'Mor ışığın camdaki kırılma indisi kırmızıdan büyüktür.',
      'Kırmızı ışık cam prizma içinde hiç kırılmadan geçer.',
      'Mor ışığın havadaki sürati kırmızıdan çok küçüktür.',
      'Mor ışık prizmaya daha büyük gelme açısıyla ulaşır.'
    ],
    correct: 0
  },
  'FİZ.12.1.4-zengin': {
    options: [
      'Su kütlesi ile hava enerjisi dengelenir.',
      'Yer çekimi ivmesi üstte azaldığı içindir.',
      'Nozul çıkış çapı sürekli genişlediği için.',
      'Suyun yoğunluğu basınçla azaldığı içindir.'
    ],
    correct: 0
  },
  'FİZ.12.2.2-bhh': {
    options: [
      'Geri çağırıcı ivme',
      'Çizgisel sürat değeri',
      'Kinetik enerji miktarı',
      'Anlık momentum değeri'
    ],
    correct: 0
  },
  'FİZ.12.3.1': {
    options: [
      'Yarık küçültülmeli veya dalga boyu büyütülmelidir.',
      'Yarık büyütülmeli ve dalga boyu küçültülmelidir.',
      'Kaynak frekansı belirgin biçimde artırılmalıdır.',
      'Dalganın tepe genliği belirgin artırılmalıdır.'
    ],
    correct: 0
  },
  'FİZ.12.4.2-compton': {
    options: [
      '180° (geri)',
      '90° (dik)',
      '0° (sapmasız)',
      '45° (dar açı)'
    ],
    correct: 0
  },
  'FİZ.12.4.5': {
    options: [
      'Direnç sıfırlanır ve manyetik alan dışlanır.',
      'Yalnızca alternatif akımı kayıpsız iletir.',
      'Cismin kütlesi sıfır değerine yaklaşır.',
      'Direnç artar ve manyetik alan içeri çekilir.'
    ],
    correct: 0
  },
  'FİZ.12.4.7-rutherford': {
    options: [
      'Pozitif yükün çok küçük çekirdekte toplandığını',
      'Pozitif yükün atoma düzgün dağıldığını',
      'Elektronların sabit yörüngede dolandığını',
      'Nötronların elektriksel olarak yüksüz olduğunu'
    ],
    correct: 0
  },
  'FİZ.12.4.8': {
    options: [
      'Nötronlar soğurulur, k azalır ve hız düşer.',
      'Daha fazla nötron üretilir ve k hızla artar.',
      'Kütle açığı Δm değeri iki katına yükselir.',
      'Zincirleme fisyon tepkimesi füzyona dönüşür.'
    ],
    correct: 0
  }
};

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
  if (!sim.shortTitle && typeof sim.title === 'string' && sim.title.length > 52) {
    sim.shortTitle = buildShortTitle(sim.title);
  }
  if ((!sim.skill || !sim.skill.trim()) && Object.hasOwn(MISSING_SKILL_TAGS, sim.code)) {
    sim.skill = MISSING_SKILL_TAGS[sim.code];
  }
  if (Object.hasOwn(DIFFERENTIATION_PATCHES, sim.code)) {
    Object.assign(sim, DIFFERENTIATION_PATCHES[sim.code]);
  }
  if ((!Array.isArray(sim.legend) || sim.legend.length === 0) && Object.hasOwn(MISSING_LEGEND_MAP, sim.code)) {
    sim.legend = MISSING_LEGEND_MAP[sim.code].map((item) => ({ ...item }));
  }
  if (sim.probe && Object.hasOwn(PROBE_LENGTH_PATCHES, sim.code)) {
    const patch = PROBE_LENGTH_PATCHES[sim.code];
    sim.probe.options = [...patch.options];
    sim.probe.correct = patch.correct;
  }
  // Link non-station sims back to their unit portfolio project for full curriculum continuity
  if (!sim.projectUnit && !sim.relatedProjectUnit && grade >= 9 && grade <= 12 && unit >= 1 && unit <= 4) {
    sim.relatedProjectUnit = `${grade}.${unit}`;
  }
  const THEME_MODEL_LIMIT_NOTES = {
    'Fizik Bilimi ve Kariyer Keşfi': 'Model varsayımı: Örneklem ve tarihsel özetler pedagojik sadeleştirme sınırları içinde sunulur.',
    'Kuvvet ve Hareket': 'Model varsayımı: Aksi belirtilmedikçe hava direnci ihmal edilir; cisimler noktasal veya rijit ideal gövde kabul edilir.',
    'Akışkanlar': 'Model varsayımı: Sıvılar sıkıştırılamaz ve kararlı (laminer) akış sınırları içinde ideal kabul edilir.',
    'Enerji': 'Model varsayımı: Sistemin dış ortamla beklenmeyen ısı ve sürtünme kayıpları aksi seçilmedikçe ihmal edilir.',
    'Elektrik': 'Model varsayımı: Bağlantı telleri dirençsiz, üreteç iç direnci ihmal edilebilir ideal devre elemanları olarak modellenir.',
    'Elektrik ve Manyetizma': 'Model varsayımı: Kenar/saçaklanma etkileri ve ortamın parazit manyetik alanları ideal yaklaşım altında ihmal edilir.',
    'Dalgalar': 'Model varsayımı: Ortam homojen, izotropik ve doğrusal dalga sönümsüzlüğü varsayımıyla geçerlidir.',
    'Optik': 'Model varsayımı: İnce mercek, paraksiyel ışın ve tek renkli ideal kaynak yaklaşımı sınırlarında geçerlidir.',
    'Madde ve Doğası': 'Model varsayımı: Atomik ve kuantum geçişler eğitim amaçlı idealize edilmiş enerji düzeyleriyle modellenir.'
  };
  const MODEL_LIMIT_RE = /sürtünmesiz|ideal|ihmal|yaklaşım|dışında|sınır|geçerli|doğrusal|küçük açı|vakum/i;
  if (!MODEL_LIMIT_RE.test(sim.boundary || '')) {
    const note = THEME_MODEL_LIMIT_NOTES[sim.theme];
    if (note) sim.boundary = sim.boundary ? `${sim.boundary} ${note}` : note;
  }
  // Normalize English decimal dots before physical units in Turkish narrative fields
  for (const field of ['outcome', 'context', 'misconception', 'boundary']) {
    if (typeof sim[field] === 'string') sim[field] = normalizeTurkishDecimals(sim[field]);
  }
  if (Array.isArray(sim.steps)) {
    sim.steps = sim.steps.map((s) => normalizeTurkishDecimals(s));
  }
  if (sim.probe) {
    if (typeof sim.probe.question === 'string') sim.probe.question = normalizeTurkishDecimals(sim.probe.question);
    if (typeof sim.probe.explanation === 'string') sim.probe.explanation = normalizeTurkishDecimals(sim.probe.explanation);
    if (Array.isArray(sim.probe.options)) {
      sim.probe.options = sim.probe.options.map((o) => normalizeTurkishDecimals(o));
    }
  }
  // Ensure every simulation has a TGA opening "Tahmin Et:" step
  const stepList = Array.isArray(sim.steps) ? sim.steps : [];
  const hasPredict = stepList.some((s) => /^\s*(?:[a-z]\)\s*)?Tahmin Et:/i.test(String(s || '')));
  if (!hasPredict) {
    const primaryCtrl = (sim.controls || []).find((c) => c && c.label);
    const predictLine = primaryCtrl
      ? `Tahmin Et: “${primaryCtrl.label}” ayarını değiştirdiğinde sahnedeki gözlem ve ölçüm değerleri nasıl değişir? Önce tahminini belirle.`
      : 'Tahmin Et: Deneyi başlatmadan önce değişkenler arasındaki ilişkiye dair ön tahminini belirle.';
    sim.steps = [predictLine, ...stepList];
  }
  // Attach theme-level authoritative sources when per-sim sources are absent
  if (!Array.isArray(sim.sources) || sim.sources.length === 0) {
    const themeSources = THEME_PRIMARY_SOURCES[sim.theme];
    if (themeSources) sim.sources = themeSources.map((src) => ({ ...src }));
  }
  // Progressive 2-stage screens (Keşfet -> Laboratuvar) for complex sims with >= 5 controls
  const ctrls = Array.isArray(sim.controls) ? sim.controls : [];
  const hasVisibleWhen = ctrls.some((c) => typeof c.visibleWhen === 'function');
  if (!sim.screens && ctrls.length >= 5 && !hasVisibleWhen) {
    sim.screens = [
      {
        id: 'explore',
        label: 'Keşfet',
        kicker: 'Temel',
        desc: 'Temel değişkenlerle olguyu sade sahnede gözlemle.'
      },
      {
        id: 'lab',
        label: 'Laboratuvar',
        kicker: 'Tam Kontrol',
        desc: 'Tüm parametrelerle kontrollü ölçüm ve karşılaştırma yap.'
      }
    ];
    ctrls.forEach((c, idx) => {
      if (idx >= 4 && !c.screen) c.screen = 'lab';
    });
  }
  // Wrap render2D with panel fitting (if configured) and automatic direct-manipulation scrub handle fallback
  const width = PANEL_WIDTHS.get(sim.code.slice(4));
  const origDraw = sim.render2D;
  if (typeof origDraw === 'function') {
    sim.render2D = function(lab, state) {
      drawStudioSet(lab,sim.code.slice(4));
      const res = (width && lab?.drawFittedPanel)
        ? lab.drawFittedPanel(width, (panel) => origDraw.call(this, panel, state))
        : origDraw.call(this, lab, state);
      if (
        lab &&
        Array.isArray(lab._handles) &&
        lab._handles.length === 0 &&
        typeof lab.registerScrubHandle === 'function' &&
        typeof lab.toWorld === 'function' &&
        lab.width >= 320 &&
        lab.height >= 240
      ) {
        const activeScr = state?.activeScreen;
        const primaryNum = ctrls.find((c) =>
          c && c.type !== 'select' &&
          Number.isFinite(Number(c.min)) &&
          Number.isFinite(Number(c.max)) &&
          visibleOnScreen(activeScr, c.screen) &&
          (typeof c.visibleWhen !== 'function' || c.visibleWhen(state))
        );
        if (primaryNum) {
          const ins = lab.insets || { top: 0, right: 0, bottom: 0, left: 0 };
          const sx = lab.width - ins.right - 34;
          const sy = lab.height - ins.bottom - 34;
          const wPt = lab.toWorld(sx, sy);
          const step = Number(primaryNum.step) || 0.1;
          const decimals = String(step).includes('.') ? String(step).split('.')[1].length : 0;
          const shortLbl = primaryNum.shortLabel || primaryNum.label.replace(/\s*\([^)]*\)\s*/g, '').slice(0, 16).trim();
          lab.registerScrubHandle(`auto_${primaryNum.id}`, wPt.x, wPt.y, (dx, _dy, startVal) => {
            const base = Number.isFinite(Number(startVal)) ? Number(startVal) : Number(state[primaryNum.id]);
            const range = Math.max(1e-6, Number(primaryNum.max) - Number(primaryNum.min));
            const raw = base + (dx / 160) * range;
            const clamped = Math.max(Number(primaryNum.min), Math.min(Number(primaryNum.max), raw));
            const snapped = Math.round((clamped - Number(primaryNum.min)) / step) * step + Number(primaryNum.min);
            state[primaryNum.id] = Number(Math.max(Number(primaryNum.min), Math.min(Number(primaryNum.max), snapped)).toFixed(decimals));
          }, {
            radius: 18,
            axis: 'x',
            hint: `${shortLbl} ⇄`,
            getValue: () => Number(state[primaryNum.id])
          });
        }
      }
      return res;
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

// Deterministically balance 4-option probe answer keys across A/B/C/D (~25% each)
// while leaving any option with positional references ("hepsi", "hiçbiri", "A ve B") untouched.
{
  const POS_REF_RE = /hepsi|hiçbiri|yukarıdaki|tümü|a ve b|b ve c/i;
  const counts = [0, 0, 0, 0];
  for (let i = 0; i < ALL_SIMS.length; i++) {
    const p = ALL_SIMS[i].probe;
    if (!p || !Array.isArray(p.options) || p.options.length !== 4) continue;
    if (!Number.isInteger(p.correct) || p.correct < 0 || p.correct > 3) continue;
    if (p.options.some((opt) => POS_REF_RE.test(String(opt || '')))) {
      counts[p.correct]++;
      continue;
    }
    // Choose the least-represented target slot deterministically
    let target = 0;
    for (let k = 1; k < 4; k++) {
      if (counts[k] < counts[target]) target = k;
    }
    const shift = (target - p.correct + 4) % 4;
    if (shift !== 0) {
      const next = new Array(4);
      for (let k = 0; k < 4; k++) {
        next[(k + shift) % 4] = p.options[k];
      }
      p.options = next;
      p.correct = target;
    }
    counts[p.correct]++;
  }
}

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
