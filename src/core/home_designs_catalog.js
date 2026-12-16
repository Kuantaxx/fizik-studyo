// ============================================================================
// TYMM Fizik — 11 Seçkin 2B Ana Sayfa Teması Kataloğu
// Varsayılan: #01 İki Kanatlı Ansiklopedi Açılımı + 10 özel mimari tema (menüden tek tıkla geçiş)
// Tüm temalarda canlı optik düzenek ve keşif modülü bölümü kapalıdır.
// ============================================================================

export const SIGNATURE_HOME_DESIGN_ID = 'iki-kanatli-ansiklopedi';
export const HOME_DESIGN_STORAGE_KEY = 'tymm_home_design_v8';
export const HOME_TONE_STORAGE_KEY = 'tymm_home_tone_override_v5';
export const DEFAULT_HOME_DESIGN_ID = 'iki-kanatli-ansiklopedi';

export const HOME_DESIGNS = Object.freeze([
  Object.freeze({
    index: 0,
    num: '01',
    id: 'iki-kanatli-ansiklopedi',
    isSignature: true,
    isClassic: false,
    name: 'İki Kanatlı Ansiklopedi Açılımı',
    shortName: 'Ansiklopedi',
    group: 'Grup D · Varsayılan',
    category: 'muze',
    defaultSurface: 'light',
    archetype: 'kodeks',
    legacyLayout: 'optik',
    fx: 'none',
    fxLabel: 'Çift sayfa kodeks',
    fontStyle: 'serif',
    description: 'Cilt gölgeli açık iki sayfalık kitap düzeni, kitap kâğıdı dokusu ve yakut bordo vurgular.',
    swatches: ['#FBF8F1', '#82242A', '#175950']
  }),
  Object.freeze({
    index: 1,
    num: '02',
    id: 'hibrit-kampus',
    isSignature: true,
    isClassic: false,
    name: 'Hibrit 3B Kampüs',
    shortName: '3B Kampüs',
    group: 'Grup F',
    category: 'gozlemevi',
    defaultSurface: 'dark',
    archetype: 'hibrit',
    legacyLayout: 'optik',
    fx: 'none',
    fxLabel: '3B kampüs penceresi',
    fontStyle: 'display',
    description: 'Tam ekran 3B Fizik Şehri üzerinde yüzen koyu buzlu cam Ekin & FİZ ve 3B mekân vitrini.',
    swatches: ['#091216', '#4CE0D6', '#E6B85C']
  }),
  Object.freeze({
    index: 2,
    num: '03',
    id: 'sokratik-rehber',
    isSignature: true,
    isClassic: false,
    name: 'Sokratik Rehber Konsolu',
    shortName: 'Sokratik Rehber',
    group: 'Grup B',
    category: 'karakter',
    defaultSurface: 'light',
    archetype: 'sokratik',
    legacyLayout: 'optik',
    fx: 'none',
    fxLabel: 'Rehber konsolu',
    fontStyle: 'display',
    description: 'Adaçayı yeşili ve çam tonlarında Ekin & FİZ soru-rehber konsolu odaklı sakin tasarım.',
    swatches: ['#EDF3EF', '#143A30', '#B4691E']
  }),
  Object.freeze({
    index: 3,
    num: '04',
    id: 'mese-tezgah',
    isSignature: true,
    isClassic: false,
    name: 'Meşe Laboratuvar Tezgâhı',
    shortName: 'Meşe Tezgâh',
    group: 'Grup B',
    category: 'karakter',
    defaultSurface: 'light',
    archetype: 'mese',
    legacyLayout: 'optik',
    fx: 'none',
    fxLabel: 'Doğal meşe tezgâh',
    fontStyle: 'serif',
    description: 'Doğal meşe ahşap tezgâh üzerinde parşömen deney föyleri, pirinç detaylar ve petrol vurgular.',
    swatches: ['#6B4A2E', '#FAF4E6', '#0F5E58']
  }),
  Object.freeze({
    index: 4,
    num: '05',
    id: 'milimetrik-foy',
    isSignature: true,
    isClassic: false,
    name: 'Milimetrik Laboratuvar Föyü',
    shortName: 'Milimetrik Föy',
    group: 'Grup C',
    category: 'muhendislik',
    defaultSurface: 'light',
    archetype: 'foy',
    legacyLayout: 'optik',
    fx: 'none',
    fxLabel: 'Kareli defter',
    fontStyle: 'serif',
    description: 'Açık krem milimetrik kareli defter kâğıdı, mavi mürekkep ve renkli sınıf ayraç çizgileri.',
    swatches: ['#FBF9F2', '#1D4ED8', '#B45309']
  }),
  Object.freeze({
    index: 5,
    num: '06',
    id: 'muze-galeri',
    isSignature: true,
    isClassic: false,
    name: 'Bilim Müzesi Galeri Koridoru',
    shortName: 'Müze Galerisi',
    group: 'Grup D',
    category: 'muze',
    defaultSurface: 'light',
    archetype: 'galeri',
    legacyLayout: 'optik',
    fx: 'none',
    fxLabel: 'Sergi kaideleri',
    fontStyle: 'serif',
    description: 'Kireçtaşı galeri duvarı, bronz vurgular ve üç sergileme kaidesi üzerinde küratöryel akış.',
    swatches: ['#F4F1EA', '#1C4B42', '#8B6914']
  }),
  Object.freeze({
    index: 6,
    num: '07',
    id: 'optik-cam-bento',
    isSignature: true,
    isClassic: false,
    name: 'Asimetrik Optik Cam Bento',
    shortName: 'Optik Bento',
    group: 'Grup E',
    category: 'moduler',
    defaultSurface: 'light',
    archetype: 'bento',
    legacyLayout: 'optik',
    fx: 'none',
    fxLabel: 'Modüler cam ızgara',
    fontStyle: 'display',
    description: 'Kristal açık gri ve indigo tonlarında yüksek yoğunluklu asimetrik cam bento ızgarası.',
    swatches: ['#E8EDF4', '#4338CA', '#0D9488']
  }),
  Object.freeze({
    index: 7,
    num: '08',
    id: 'akilli-baslatici',
    isSignature: true,
    isClassic: false,
    name: 'Odaklanmış Akıllı Başlatıcı',
    shortName: 'Akıllı Başlatıcı',
    group: 'Grup E',
    category: 'moduler',
    defaultSurface: 'light',
    archetype: 'baslatici',
    legacyLayout: 'optik',
    fx: 'none',
    fxLabel: 'Merkez arama',
    fontStyle: 'display',
    description: 'Sıfır dikkat dağıtıcı: Merkezde dev arama kartı, Ekin & FİZ ve altında 3B mekânlar.',
    swatches: ['#F3F6FA', '#1D4ED8', '#059669']
  }),
  Object.freeze({
    index: 8,
    num: '09',
    id: 'neo-brutalist-zine',
    isSignature: true,
    isClassic: false,
    name: 'Neo-Brutalist Akademik Zine',
    shortName: 'Neo-Brutalist',
    group: 'Grup F',
    category: 'ozel',
    defaultSurface: 'light',
    archetype: 'brutalist',
    legacyLayout: 'optik',
    fx: 'none',
    fxLabel: 'Sert baskı',
    fontStyle: 'display',
    description: 'Kalın siyah çerçeveler, sert ofset gölgeler, laboratuvar sarısı, mercan ve kobalt enerjisi.',
    swatches: ['#FDF9EE', '#F7D749', '#2563EB']
  }),
  Object.freeze({
    index: 9,
    num: '10',
    id: 'anadolu-traverten',
    isSignature: true,
    isClassic: false,
    name: 'Anadolu Traverten & Terracotta',
    shortName: 'Traverten',
    group: 'Grup F',
    category: 'ozel',
    defaultSurface: 'light',
    archetype: 'traverten',
    legacyLayout: 'optik',
    fx: 'none',
    fxLabel: 'Doğal taş atölye',
    fontStyle: 'serif',
    description: '3B Traverten Türkiye Rölyefi ile tam uyumlu sıcak taş, pişmiş toprak ve zeytin yeşili atölye.',
    swatches: ['#F5EDE2', '#B94A2B', '#2D5A47']
  }),
  Object.freeze({
    index: 10,
    num: '11',
    id: 'eink-baski',
    isSignature: true,
    isClassic: false,
    name: 'E-Ink Akademik Baskı Modu',
    shortName: 'E-Ink Baskı',
    group: 'Grup F',
    category: 'ozel',
    defaultSurface: 'light',
    archetype: 'eink',
    legacyLayout: 'optik',
    fx: 'none',
    fxLabel: 'Saf kâğıt',
    fontStyle: 'serif',
    description: 'Projektör ve güneşli sınıflarda jilet gibi okunan saf kâğıt, saf siyah ve tek zümrüt vurgu.',
    swatches: ['#FAF9F5', '#111111', '#0D6B5F']
  })
]);

export const OPTIK_TEZGAH_DESIGN = HOME_DESIGNS[0];
export const CLASSIC_TF7_DESIGNS = HOME_DESIGNS;
export const ALL_HOME_DESIGNS = HOME_DESIGNS;

export const HOME_CATEGORIES = [
  { key: 'all', label: 'Tümü' }
];

export const HOME_ARCHETYPES = {
  hibrit: { key: 'hibrit', label: 'Hibrit 3B Kampüs', desc: 'Tam ekran 3B şehir sahnesi ve yüzen cam paneller' },
  sokratik: { key: 'sokratik', label: 'Sokratik Rehber', desc: 'Ekin & FİZ soru-rehber odaklı sakin yerleşim' },
  mese: { key: 'mese', label: 'Meşe Laboratuvar Tezgâhı', desc: 'Doğal meşe ahşap tezgâh, parşömen föyler ve pirinç çerçeveler' },
  foy: { key: 'foy', label: 'Milimetrik Föy', desc: 'Kareli laboratuvar defteri ve renkli ayraçlar' },
  galeri: { key: 'galeri', label: 'Müze Galerisi', desc: 'Kireçtaşı sergi koridoru ve üçlü kaide vitrini' },
  kodeks: { key: 'kodeks', label: 'Ansiklopedi Açılımı', desc: 'Cilt gölgeli çift sayfa akademik kodeks' },
  bento: { key: 'bento', label: 'Optik Cam Bento', desc: 'Asimetrik modüler cam bento ızgarası' },
  baslatici: { key: 'baslatici', label: 'Akıllı Başlatıcı', desc: 'Merkezde dev arama ve hızlı erişim kartları' },
  brutalist: { key: 'brutalist', label: 'Neo-Brutalist Zine', desc: 'Kalın çerçeve, sert gölge ve canlı baskı' },
  traverten: { key: 'traverten', label: 'Anadolu Traverten', desc: 'Doğal taş, pişmiş toprak ve zeytin yeşili' },
  eink: { key: 'eink', label: 'E-Ink Baskı', desc: 'Yüksek kontrastlı saf kâğıt okunurluk modu' }
};

export const LEGACY_LAYOUT_DEFAULT_DESIGN = {
  'optik-tezgah': DEFAULT_HOME_DESIGN_ID,
  observatory: DEFAULT_HOME_DESIGN_ID,
  'rasathane-tezgah': DEFAULT_HOME_DESIGN_ID,
  workspace: DEFAULT_HOME_DESIGN_ID,
  bento: 'optik-cam-bento',
  'spektrum-lab': DEFAULT_HOME_DESIGN_ID,
  'tf7-bento': DEFAULT_HOME_DESIGN_ID
};

export function getHomeDesignById(id) {
  if (!id) return null;
  const key = String(id).trim();
  const direct = HOME_DESIGNS.find((d) => d.id === key);
  if (direct) return direct;
  const mappedId = LEGACY_LAYOUT_DEFAULT_DESIGN[key];
  if (mappedId) return HOME_DESIGNS.find((d) => d.id === mappedId) || HOME_DESIGNS[0];
  return null;
}

export function getHomeDesign(idOrLegacy) {
  return getHomeDesignById(idOrLegacy) || HOME_DESIGNS[0];
}

export function stepHomeDesign(currentId, delta = 1) {
  const cur = getHomeDesign(currentId);
  const idx = (cur.index + delta + HOME_DESIGNS.length) % HOME_DESIGNS.length;
  return HOME_DESIGNS[idx];
}

export function pickRandomHomeDesign(excludeId) {
  const pool = HOME_DESIGNS.filter((d) => d.id !== excludeId);
  return pool[Math.floor(Math.random() * pool.length)] || HOME_DESIGNS[0];
}

export function getHomeCategoryCounts() {
  return { all: HOME_DESIGNS.length };
}

export function getHomeSurfaceCounts() {
  let light = 0;
  let dark = 0;
  HOME_DESIGNS.forEach((d) => {
    if (d.defaultSurface === 'dark') dark += 1;
    else light += 1;
  });
  return { light, dark };
}

export function filterHomeDesigns() {
  return HOME_DESIGNS;
}
