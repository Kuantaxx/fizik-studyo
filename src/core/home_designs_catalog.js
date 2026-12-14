// ============================================================================
// TYMM Fizik — 2B Ana Sayfa İmza Tasarımı ve 20 Alternatif Tema Kataloğu
// Varsayılan imza deneyim (Spektrum Lab) + 4 kategori, 8 yapısal düzen
// ============================================================================

export const SIGNATURE_HOME_DESIGN_ID = 'spektrum-lab';
export const HOME_DESIGN_STORAGE_KEY = 'tymm_home_design_v5';
export const HOME_TONE_STORAGE_KEY = 'tymm_home_tone_override_v3';
export const DEFAULT_HOME_DESIGN_ID = 'tf7-bento';

export const CLASSIC_TF7_DESIGNS = [
  {
    index: 0,
    num: 'TF7',
    id: 'tf7-bento',
    name: 'Bento Kampüs',
    shortName: 'tf7 · Bento',
    category: 'klasik',
    defaultSurface: 'light',
    archetype: 'bento',
    legacyLayout: 'bento',
    fx: 'none',
    fxLabel: 'Klasik yüzey',
    fontStyle: 'display',
    isClassic: true,
    description: 'Orijinal tf7 modüler Bento kampüs düzeni.',
    swatches: ['#f4f7f6', '#ffffff', '#0f766e', '#ea580c']
  },
  {
    index: 1,
    num: 'TF7',
    id: 'tf7-observatory',
    name: 'Gözlemevi Kokpiti',
    shortName: 'tf7 · Gözlemevi',
    category: 'klasik',
    defaultSurface: 'dark',
    archetype: 'observatory',
    legacyLayout: 'observatory',
    fx: 'none',
    fxLabel: 'Klasik yüzey',
    fontStyle: 'display',
    isClassic: true,
    description: 'Orijinal tf7 koyu gözlemevi kokpiti düzeni.',
    swatches: ['#0b1220', '#111b2e', '#14b8a6', '#f59e0b']
  },
  {
    index: 2,
    num: 'TF7',
    id: 'tf7-workspace',
    name: 'Çalışma Alanı',
    shortName: 'tf7 · Çalışma',
    category: 'klasik',
    defaultSurface: 'light',
    archetype: 'workspace',
    legacyLayout: 'workspace',
    fx: 'none',
    fxLabel: 'Klasik yüzey',
    fontStyle: 'display',
    isClassic: true,
    description: 'Orijinal tf7 kenar çubuklu çalışma alanı düzeni.',
    swatches: ['#f4f7f6', '#ffffff', '#0f766e', '#0284c7']
  }
];

export const HOME_CATEGORIES = [
  { key: 'all', label: 'Tümü' },
  { key: 'gozlemevi', label: 'Gözlemevi' },
  { key: 'donanim', label: 'Donanım' },
  { key: 'miras', label: 'Miras ve Atölye' },
  { key: 'mimari', label: 'Mimari ve Stüdyo' }
];

export const HOME_ARCHETYPES = {
  cockpit: {
    key: 'cockpit',
    label: 'Öne Çıkanlı',
    desc: 'Tam genişlik üst çubuk, dengeli giriş ve 2 sütunlu öne çıkan ilk kart'
  },
  'dual-console': {
    key: 'dual-console',
    label: 'İkili Panel',
    desc: 'Çerçeveli giriş ve rehber panelleri, keskin kenarlı 3 sütunlu katalog'
  },
  rail: {
    key: 'rail',
    label: 'Sol Ray',
    desc: 'Sabit sol sınıf rayı, kompakt giriş bandı ve düzenli ızgara'
  },
  'cinema-center': {
    key: 'cinema-center',
    label: 'Merkez Başlık',
    desc: 'Ortalanmış tipografik giriş ve altında yatay rehber şeridi'
  },
  'reversed-hero': {
    key: 'reversed-hero',
    label: 'Ters Bölünme',
    desc: 'Solda Ekin ve FİZ rehber paneli, sağda ana başlık ve eylemler'
  },
  bento: {
    key: 'bento',
    label: 'Modüler Bento',
    desc: 'Hızlı aramalı modüler giriş ve üçlü kısayol satırı'
  },
  'showcase-2col': {
    key: 'showcase-2col',
    label: '2 Sütun Geniş',
    desc: 'Daha geniş deney önizlemeleri sunan ferah iki sütunlu yerleşim'
  },
  'compact-4col': {
    key: 'compact-4col',
    label: '4 Sütun Dizin',
    desc: 'Hızlı tarama için açıklaması gizlenmiş yoğun dört sütunlu katalog'
  }
};

export const LEGACY_LAYOUT_DEFAULT_DESIGN = {
  observatory: 'tf7-observatory',
  'rasathane-tezgah': SIGNATURE_HOME_DESIGN_ID,
  workspace: 'tf7-workspace',
  bento: 'tf7-bento'
};

export const HOME_DESIGNS = [
  {
    index: 0,
    num: '00',
    id: SIGNATURE_HOME_DESIGN_ID,
    isSignature: true,
    name: 'Mizan Galerisi',
    shortName: 'Mizan',
    category: 'gozlemevi',
    defaultSurface: 'dark',
    archetype: 'cockpit',
    legacyLayout: 'observatory',
    fx: 'prism-dispersion',
    fxLabel: 'Stüdyo galerisi ve ayrı keşif sayfası',
    fontStyle: 'display',
    description: 'Derin Rasathane koyu ve Müze Taşı açık yüzeyli ferah galeri; yedi keşif modülü ayrı tam ekran sayfada.',
    swatches: ['#07110F', '#0C1A17', '#D8AD55', '#4CE0D6']
  },
  {
    index: 0,
    num: '01',
    id: 'kandilli-gozlemevi',
    name: 'Kandilli Arduvaz',
    shortName: 'Kandilli',
    category: 'gozlemevi',
    defaultSurface: 'dark',
    archetype: 'cockpit',
    legacyLayout: 'observatory',
    fx: 'orbital-telemetry',
    fxLabel: 'Kepler yörüngeleri',
    fontStyle: 'display',
    description: 'Mat koyu arduvaz zemin, kırık beyaz metin ve soluk mineral yeşil vurgu.',
    swatches: ['#101419', '#171d24', '#6ab8a8', '#c8a86b']
  },
  {
    index: 1,
    num: '02',
    id: 'fircalanmis-celik',
    name: 'Mat Alüminyum',
    shortName: 'Alüminyum',
    category: 'mimari',
    defaultSurface: 'light',
    archetype: 'dual-console',
    legacyLayout: 'observatory',
    fx: 'chladni-plate',
    fxLabel: 'Chladni düğüm çizgileri',
    fontStyle: 'display',
    description: 'Fırçalanmış açık alüminyum tonu, antrasit yazı ve sinyal turuncusu vurgu.',
    swatches: ['#e8eaec', '#f7f8f9', '#a63208', '#272c32']
  },
  {
    index: 2,
    num: '03',
    id: 'seramik-muze-galeri',
    name: 'Traverten Galeri',
    shortName: 'Traverten',
    category: 'mimari',
    defaultSurface: 'light',
    archetype: 'showcase-2col',
    legacyLayout: 'observatory',
    fx: 'double-slit',
    fxLabel: 'Çift yarık dalga cepheleri',
    fontStyle: 'serif',
    description: 'Sıcak traverten kağıt yüzeyi, tırnaklı başlıklar ve koyu mühür kırmızısı.',
    swatches: ['#efeae1', '#faf8f3', '#84201c', '#634f34']
  },
  {
    index: 3,
    num: '04',
    id: 'bento-kampus-pro',
    name: 'Aydınlık Kampüs',
    shortName: 'Kampüs',
    category: 'mimari',
    defaultSurface: 'light',
    archetype: 'bento',
    legacyLayout: 'bento',
    fx: 'venturi-streamlines',
    fxLabel: 'Venturi akım çizgileri',
    fontStyle: 'display',
    description: 'Sınıf ve akıllı tahta için nötr kırık beyaz zemin ve derin petrol yeşili.',
    swatches: ['#f2f4f5', '#ffffff', '#0e5b63', '#96381e']
  },
  {
    index: 4,
    num: '05',
    id: 'mavi-kopya',
    name: 'Prusya Siyanotip',
    shortName: 'Siyanotip',
    category: 'donanim',
    defaultSurface: 'dark',
    archetype: 'rail',
    legacyLayout: 'workspace',
    fx: 'blueprint-vectors',
    fxLabel: 'Vektör izdüşümleri',
    fontStyle: 'display',
    description: 'Kareli teknik ozalit mavisi, soğuk beyaz tipografi ve mat hardal çizgiler.',
    swatches: ['#11253a', '#17304a', '#e5b958', '#dce8f5']
  },
  {
    index: 5,
    num: '06',
    id: 'kara-tahta-derslik',
    name: 'Mat Kara Tahta',
    shortName: 'Kara Tahta',
    category: 'miras',
    defaultSurface: 'dark',
    archetype: 'rail',
    legacyLayout: 'workspace',
    fx: 'standing-waves',
    fxLabel: 'Duran dalga harmonikleri',
    fontStyle: 'serif',
    description: 'Derslik yeşili mat tahta yüzeyi, tebeşir beyazı metin ve soluk sarı vurgu.',
    swatches: ['#15241e', '#1c2f27', '#dfc06b', '#a8cad8']
  },
  {
    index: 6,
    num: '07',
    id: 'ceviz-pirinc-atoly',
    name: 'Ceviz ve Pirinç',
    shortName: 'Ceviz & Pirinç',
    category: 'miras',
    defaultSurface: 'dark',
    archetype: 'showcase-2col',
    legacyLayout: 'observatory',
    fx: 'pendulum-wave',
    fxLabel: 'Sarkaç dizisi',
    fontStyle: 'serif',
    description: 'Koyu ceviz rengi zemin, sıcak krem okuma metni ve mat pirinç aksan.',
    swatches: ['#18120e', '#221a14', '#d6aa5a', '#dfd1b8']
  },
  {
    index: 7,
    num: '08',
    id: 'buzul-fizik-evi',
    name: 'Kuzey Eskiz',
    shortName: 'Kuzey Eskiz',
    category: 'mimari',
    defaultSurface: 'light',
    archetype: 'bento',
    legacyLayout: 'bento',
    fx: 'crystal-lattice',
    fxLabel: 'Kübik kristal kafes',
    fontStyle: 'display',
    description: 'Serin gri-mavi eskiz kağıdı, beyaz kartlar ve koyu kobalt vurgu.',
    swatches: ['#edf1f5', '#fafcfd', '#1a467a', '#295b6e']
  },
  {
    index: 8,
    num: '09',
    id: 'cern-dedektor',
    name: 'Grafit Konsol',
    shortName: 'Grafit',
    category: 'donanim',
    defaultSurface: 'dark',
    archetype: 'dual-console',
    legacyLayout: 'observatory',
    fx: 'bubble-chamber',
    fxLabel: 'İz odası eğrileri',
    fontStyle: 'display',
    description: 'Renksiz koyu grafit paneller, yüksek kontrastlı beyaz ve mat amber vurgu.',
    swatches: ['#121315', '#1a1c20', '#dfa645', '#9fb0c4']
  },
  {
    index: 9,
    num: '10',
    id: 'prizma-karanlik-oda',
    name: 'Mürekkep Baskı',
    shortName: 'Mürekkep',
    category: 'gozlemevi',
    defaultSurface: 'light',
    archetype: 'cinema-center',
    legacyLayout: 'observatory',
    fx: 'prism-dispersion',
    fxLabel: 'Üçgen prizma kırılması',
    fontStyle: 'serif',
    description: 'Kitap baskı kağıdı, çini siyahı başlıklar ve ölçülü çivit detaylar.',
    swatches: ['#f6f4ef', '#ffffff', '#1b2b4b', '#5a6270']
  },
  {
    index: 10,
    num: '11',
    id: 'cezeri-usturlap',
    name: 'Fildişi Yazma',
    shortName: 'Fildişi',
    category: 'miras',
    defaultSurface: 'light',
    archetype: 'reversed-hero',
    legacyLayout: 'observatory',
    fx: 'astrolabe-gears',
    fxLabel: 'Dişli ve usturlap yayları',
    fontStyle: 'serif',
    description: 'Mat fildişi kağıt tonu, koyu mürekkep kahvesi ve yanık kehribar vurgu.',
    swatches: ['#f1eadc', '#faf6ee', '#704210', '#185a56']
  },
  {
    index: 11,
    num: '12',
    id: 'osiloskop-crt',
    name: 'Koyu Adaçayı',
    shortName: 'Adaçayı',
    category: 'donanim',
    defaultSurface: 'dark',
    archetype: 'rail',
    legacyLayout: 'workspace',
    fx: 'oscilloscope-lissajous',
    fxLabel: 'Lissajous eğrisi',
    fontStyle: 'display',
    description: 'Koyu mat füme-yeşil gövde ve göz yormayan yumuşak adaçayı çizgileri.',
    swatches: ['#101512', '#171f1a', '#7cc79a', '#b3c478']
  },
  {
    index: 12,
    num: '13',
    id: 'lazer-optik-masasi',
    name: 'Karbon Optik',
    shortName: 'Karbon',
    category: 'donanim',
    defaultSurface: 'dark',
    archetype: 'showcase-2col',
    legacyLayout: 'observatory',
    fx: 'laser-diffraction',
    fxLabel: 'Tek yarık kırınım zarfı',
    fontStyle: 'display',
    description: 'Düz mat karbon siyahı, nötr gri kenarlıklar ve yumuşatılmış kırmızı vurgu.',
    swatches: ['#121213', '#1b1b1d', '#e87a76', '#a7aeb8']
  },
  {
    index: 13,
    num: '14',
    id: 'devre-anakart',
    name: 'Milimetrik Defter',
    shortName: 'Milimetrik',
    category: 'donanim',
    defaultSurface: 'light',
    archetype: 'compact-4col',
    legacyLayout: 'observatory',
    fx: 'pcb-pulses',
    fxLabel: 'Ortogonal bağlantı yolları',
    fontStyle: 'display',
    description: 'İnce kareli açık defter kağıdı, koyu laboratuvar yeşili ve mat bakır.',
    swatches: ['#f0f2ed', '#fafbf8', '#19553b', '#7d5010']
  },
  {
    index: 14,
    num: '15',
    id: 'kuantum-kriyostat',
    name: 'Sıcak Obsidyen',
    shortName: 'Obsidyen',
    category: 'gozlemevi',
    defaultSurface: 'dark',
    archetype: 'cockpit',
    legacyLayout: 'observatory',
    fx: 'bohr-spectral',
    fxLabel: 'Bohr enerji kabukları',
    fontStyle: 'display',
    description: 'Sıcak siyah mat yüzey, dengeli gri hiyerarşi ve soluk pirinç-altın ton.',
    swatches: ['#111112', '#1a1a1c', '#d4ae6a', '#95b7c9']
  },
  {
    index: 15,
    num: '16',
    id: 'tesla-bobini',
    name: 'Kireçtaşı Stüdyo',
    shortName: 'Kireçtaşı',
    category: 'donanim',
    defaultSurface: 'light',
    archetype: 'bento',
    legacyLayout: 'bento',
    fx: 'magnetic-dipole',
    fxLabel: 'Manyetik dipol çizgileri',
    fontStyle: 'display',
    description: 'Açık sıcak taş grisi, keskin yüzey ayrımı ve derin çivit mavisi.',
    swatches: ['#ecebe7', '#f9f8f6', '#2e3d74', '#7a4524']
  },
  {
    index: 16,
    num: '17',
    id: 'kutup-manyetosfer',
    name: 'Koyu Petrol',
    shortName: 'Petrol',
    category: 'gozlemevi',
    defaultSurface: 'dark',
    archetype: 'cinema-center',
    legacyLayout: 'observatory',
    fx: 'aurora-curtain',
    fxLabel: 'Harmonik alan konturları',
    fontStyle: 'display',
    description: 'Düşük doygunluklu koyu petrol zemini, kırık beyaz ve soluk deniz grisi.',
    swatches: ['#0f171b', '#162228', '#78bfa8', '#92b4c7']
  },
  {
    index: 17,
    num: '18',
    id: 'anadolu-gozlem-evi',
    name: 'Anadolu Kumtaşı',
    shortName: 'Kumtaşı',
    category: 'miras',
    defaultSurface: 'light',
    archetype: 'reversed-hero',
    legacyLayout: 'observatory',
    fx: 'gravity-lensing',
    fxLabel: 'Bükülen jeodezik ızgara',
    fontStyle: 'serif',
    description: 'Soluk kumtaşı zemin, koyu kahverengi metin ve pişmiş toprak vurgusu.',
    swatches: ['#f0e7dc', '#faf5ef', '#82351b', '#264d56']
  },
  {
    index: 18,
    num: '19',
    id: 'solar-korona',
    name: 'Bazalt ve Bakır',
    shortName: 'Bazalt',
    category: 'gozlemevi',
    defaultSurface: 'dark',
    archetype: 'cockpit',
    legacyLayout: 'observatory',
    fx: 'solar-corona',
    fxLabel: 'Işınsal güneş şeması',
    fontStyle: 'display',
    description: 'Sıcak koyu bazalt tonu, bej okuma yazıları ve mat yanık bakır vurgu.',
    swatches: ['#15110f', '#201a17', '#e28f54', '#d9b56e']
  },
  {
    index: 19,
    num: '20',
    id: 'derin-okyanus-akustik',
    name: 'Deniz Haritası',
    shortName: 'Harita',
    category: 'gozlemevi',
    defaultSurface: 'light',
    archetype: 'compact-4col',
    legacyLayout: 'observatory',
    fx: 'sonar-bathymetry',
    fxLabel: 'Eş derinlik eğrileri',
    fontStyle: 'display',
    description: 'Hidrografi kağıdı tonu, koyu lacivert metin ve derin deniz mavisi vurgu.',
    swatches: ['#ecf0f1', '#f9fbfb', '#104a61', '#8b3630']
  }
];

HOME_DESIGNS.forEach((design, idx) => {
  design.index = idx;
});

export const ALL_HOME_DESIGNS = [...CLASSIC_TF7_DESIGNS, ...HOME_DESIGNS];
const DESIGN_BY_ID = new Map(ALL_HOME_DESIGNS.map((d) => [d.id, d]));

export function getHomeDesignById(id) {
  if (!id || typeof id !== 'string') return null;
  return DESIGN_BY_ID.get(id) || null;
}

export function getHomeDesign(idOrLegacy) {
  if (typeof idOrLegacy === 'string') {
    const exact = DESIGN_BY_ID.get(idOrLegacy);
    if (exact) return exact;
    const mappedId = LEGACY_LAYOUT_DEFAULT_DESIGN[idOrLegacy];
    if (mappedId && DESIGN_BY_ID.has(mappedId)) {
      return DESIGN_BY_ID.get(mappedId);
    }
  }
  return DESIGN_BY_ID.get(DEFAULT_HOME_DESIGN_ID) || CLASSIC_TF7_DESIGNS[0];
}

export function stepHomeDesign(currentId, delta = 1) {
  const current = getHomeDesign(currentId);
  const len = ALL_HOME_DESIGNS.length;
  const curIdx = ALL_HOME_DESIGNS.findIndex((d) => d.id === current.id);
  const nextIndex = (((curIdx < 0 ? 0 : curIdx) + delta) % len + len) % len;
  return ALL_HOME_DESIGNS[nextIndex];
}

export function pickRandomHomeDesign(currentId) {
  const current = getHomeDesign(currentId);
  const len = ALL_HOME_DESIGNS.length;
  if (len <= 1) return current;
  const curIdx = ALL_HOME_DESIGNS.findIndex((d) => d.id === current.id);
  let nextIndex = curIdx;
  while (nextIndex === curIdx) {
    nextIndex = Math.floor(Math.random() * len);
  }
  return ALL_HOME_DESIGNS[nextIndex];
}

export function getHomeCategoryCounts() {
  const counts = { all: HOME_DESIGNS.length };
  for (const cat of HOME_CATEGORIES) {
    if (cat.key !== 'all') counts[cat.key] = 0;
  }
  for (const design of HOME_DESIGNS) {
    counts[design.category] = (counts[design.category] || 0) + 1;
  }
  return counts;
}

export function getHomeSurfaceCounts() {
  let light = 0;
  let dark = 0;
  for (const design of HOME_DESIGNS) {
    if (design.defaultSurface === 'light') light++;
    else dark++;
  }
  return { light, dark };
}

export function filterHomeDesigns(category = 'all', query = '') {
  const cat = category || 'all';
  const q = String(query || '').trim().toLocaleLowerCase('tr');
  return HOME_DESIGNS.filter((d) => {
    if (cat !== 'all' && d.category !== cat) return false;
    if (!q) return true;
    const archLabel = HOME_ARCHETYPES[d.archetype]?.label || '';
    const surfaceLabel = d.defaultSurface === 'light' ? 'açık aydınlık' : 'koyu';
    const hay = `${d.num} ${d.name} ${d.description} ${d.fxLabel} ${archLabel} ${surfaceLabel}`.toLocaleLowerCase('tr');
    return hay.includes(q);
  });
}
