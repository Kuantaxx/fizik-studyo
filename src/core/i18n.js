/**
 * TYMM Fizik Laboratuvarı — Lightweight Bilingual i18n & Physics Glossary Layer (TR / EN)
 * Zero-dependency foundation for international classrooms, bilingual terminology lookup,
 * and future multi-locale UI switching without modifying core Turkish experiment strings.
 */

export const SUPPORTED_LOCALES = ['tr', 'en'];

let currentLocale = 'tr';

export function getLocale() {
  return currentLocale;
}

export function setLocale(locale) {
  if (SUPPORTED_LOCALES.includes(locale)) {
    currentLocale = locale;
  }
  return currentLocale;
}

export const THEME_I18N = {
  'Fizik Bilimi ve Kariyer Keşfi': { tr: 'Fizik Bilimi ve Kariyer Keşfi', en: 'Physics & Career Discovery' },
  'Kuvvet ve Hareket': { tr: 'Kuvvet ve Hareket', en: 'Force and Motion' },
  'Akışkanlar': { tr: 'Akışkanlar', en: 'Fluids' },
  'Enerji': { tr: 'Enerji', en: 'Energy' },
  'Elektrik': { tr: 'Elektrik', en: 'Electricity' },
  'Elektrik ve Manyetizma': { tr: 'Elektrik ve Manyetizma', en: 'Electricity and Magnetism' },
  'Dalgalar': { tr: 'Dalgalar', en: 'Waves' },
  'Optik': { tr: 'Optik', en: 'Optics' },
  'Madde ve Doğası': { tr: 'Madde ve Doğası', en: 'Matter and Its Nature' }
};

export const UI_STRINGS = {
  tr: {
    'app.title': 'TYMM Sanal Fizik Laboratuvarı',
    'nav.catalog': 'Deney Kataloğu',
    'nav.home': 'Ana Sayfa',
    'nav.guide': 'Deney Yönergesi',
    'transport.play': 'Başlat',
    'transport.pause': 'Duraklat',
    'transport.step': 'Adım',
    'transport.reset': 'Sıfırla',
    'transport.record': 'Ölçümü kaydet',
    'screen.explore': 'Keşfet',
    'screen.lab': 'Laboratuvar',
    'report.print': 'A4 Yazdır / PDF Kaydet',
    'report.sharePlan': 'Ders Planını Paylaş',
    'poe.predict': 'Tahmin Et',
    'poe.observe': 'Gözle',
    'poe.explain': 'Açıkla',
    'model.assumptions': 'Model Varsayımları ve Sınırlar'
  },
  en: {
    'app.title': 'TYMM Virtual Physics Laboratory',
    'nav.catalog': 'Experiment Catalog',
    'nav.home': 'Home',
    'nav.guide': 'Experiment Guide',
    'transport.play': 'Play',
    'transport.pause': 'Pause',
    'transport.step': 'Step',
    'transport.reset': 'Reset',
    'transport.record': 'Record Measurement',
    'screen.explore': 'Explore',
    'screen.lab': 'Lab',
    'report.print': 'Print A4 / Save PDF',
    'report.sharePlan': 'Share Lesson Plan',
    'poe.predict': 'Predict',
    'poe.observe': 'Observe',
    'poe.explain': 'Explain',
    'model.assumptions': 'Model Assumptions & Limits'
  }
};

export const PHYSICS_GLOSSARY = [
  { tr: 'Konum', en: 'Position', symbol: 'x', unit: 'm' },
  { tr: 'Yer değiştirme', en: 'Displacement', symbol: 'Δx', unit: 'm' },
  { tr: 'Alınan yol', en: 'Distance', symbol: 'd', unit: 'm' },
  { tr: 'Sürat', en: 'Speed', symbol: 'v', unit: 'm/s' },
  { tr: 'Hız', en: 'Velocity', symbol: 'v⃗', unit: 'm/s' },
  { tr: 'İvme', en: 'Acceleration', symbol: 'a⃗', unit: 'm/s²' },
  { tr: 'Kuvvet', en: 'Force', symbol: 'F⃗', unit: 'N' },
  { tr: 'Kütle', en: 'Mass', symbol: 'm', unit: 'kg' },
  { tr: 'Ağırlık', en: 'Weight', symbol: 'G⃗', unit: 'N' },
  { tr: 'Sürtünme kuvveti', en: 'Friction force', symbol: 'fₛ, fₖ', unit: 'N' },
  { tr: 'Normal kuvvet', en: 'Normal force', symbol: 'N', unit: 'N' },
  { tr: 'Merkezcil ivme', en: 'Centripetal acceleration', symbol: 'aₘ', unit: 'm/s²' },
  { tr: 'Merkezcil kuvvet', en: 'Centripetal force', symbol: 'Fₘ', unit: 'N' },
  { tr: 'Tork', en: 'Torque', symbol: 'τ', unit: 'N·m' },
  { tr: 'Momentum', en: 'Momentum', symbol: 'p⃗', unit: 'kg·m/s' },
  { tr: 'İtme', en: 'Impulse', symbol: 'I⃗', unit: 'N·s' },
  { tr: 'İş', en: 'Work', symbol: 'W', unit: 'J' },
  { tr: 'Güç', en: 'Power', symbol: 'P', unit: 'W' },
  { tr: 'Kinetik enerji', en: 'Kinetic energy', symbol: 'Eₖ', unit: 'J' },
  { tr: 'Potansiyel enerji', en: 'Potential energy', symbol: 'Eₚ', unit: 'J' },
  { tr: 'Yay sabiti', en: 'Spring constant', symbol: 'k', unit: 'N/m' },
  { tr: 'Basınç', en: 'Pressure', symbol: 'P', unit: 'Pa' },
  { tr: 'Kaldırma kuvveti', en: 'Buoyant force', symbol: 'Fₖ', unit: 'N' },
  { tr: 'Özkütle', en: 'Density', symbol: 'ρ', unit: 'kg/m³' },
  { tr: 'Isı', en: 'Heat', symbol: 'Q', unit: 'J' },
  { tr: 'Sıcaklık', en: 'Temperature', symbol: 'T', unit: 'K' },
  { tr: 'Öz ısı', en: 'Specific heat capacity', symbol: 'c', unit: 'J/(kg·K)' },
  { tr: 'Elektrik yükü', en: 'Electric charge', symbol: 'q', unit: 'C' },
  { tr: 'Elektrik alanı', en: 'Electric field', symbol: 'E⃗', unit: 'N/C' },
  { tr: 'Elektrik akımı', en: 'Electric current', symbol: 'I', unit: 'A' },
  { tr: 'Potansiyel farkı', en: 'Voltage / Potential difference', symbol: 'V', unit: 'V' },
  { tr: 'Direnç', en: 'Resistance', symbol: 'R', unit: 'Ω' },
  { tr: 'Sığa', en: 'Capacitance', symbol: 'C', unit: 'F' },
  { tr: 'Manyetik alan', en: 'Magnetic field', symbol: 'B⃗', unit: 'T' },
  { tr: 'Manyetik akı', en: 'Magnetic flux', symbol: 'Φ', unit: 'Wb' },
  { tr: 'İndüksiyon gerilimi', en: 'Induced EMF', symbol: 'ε', unit: 'V' },
  { tr: 'Dalga boyu', en: 'Wavelength', symbol: 'λ', unit: 'm' },
  { tr: 'Frekans', en: 'Frequency', symbol: 'f', unit: 'Hz' },
  { tr: 'Periyot', en: 'Period', symbol: 'T', unit: 's' },
  { tr: 'Genlik', en: 'Amplitude', symbol: 'A', unit: 'm' },
  { tr: 'Kırılma indisi', en: 'Refractive index', symbol: 'n', unit: '—' },
  { tr: 'Odak uzaklığı', en: 'Focal length', symbol: 'f', unit: 'm' },
  { tr: 'Sınır açısı', en: 'Critical angle', symbol: 'θₛ', unit: '°' },
  { tr: 'Kırınım', en: 'Diffraction', symbol: '—', unit: '—' },
  { tr: 'Girişim', en: 'Interference', symbol: '—', unit: '—' },
  { tr: 'İş fonksiyonu', en: 'Work function', symbol: 'φ', unit: 'eV' },
  { tr: 'Foton enerjisi', en: 'Photon energy', symbol: 'E', unit: 'eV' },
  { tr: 'Yarı ömür', en: 'Half-life', symbol: 'T₁/₂', unit: 's' }
];

export function t(key, locale = currentLocale) {
  const dict = UI_STRINGS[locale] || UI_STRINGS.tr;
  return dict[key] ?? UI_STRINGS.tr[key] ?? key;
}

export function themeLabel(themeTr, locale = currentLocale) {
  const entry = THEME_I18N[themeTr];
  if (!entry) return themeTr;
  return entry[locale] || entry.tr;
}

export function lookupGlossary(query) {
  const q = String(query || '').trim().toLocaleLowerCase('tr-TR');
  if (!q) return PHYSICS_GLOSSARY;
  return PHYSICS_GLOSSARY.filter((item) =>
    item.tr.toLocaleLowerCase('tr-TR').includes(q) ||
    item.en.toLowerCase().includes(q) ||
    item.symbol.toLowerCase().includes(q)
  );
}
