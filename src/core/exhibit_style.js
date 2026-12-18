// Exhibit finishes are decorative. They neither encode data nor set world units.
const FINISHES = {
  mechanics: ['#ecc084', '#805020', '#182528', '#ebefed', 'rails'],
  energy: ['#ffc583', '#93431c', '#292023', '#f6ede2', 'rails'],
  optics: ['#8cdef0', '#176172', '#132431', '#e8f3f6', 'aperture'],
  waves: ['#a5c9ff', '#31599b', '#17243b', '#eaf0f9', 'waves'],
  fluids: ['#84dbc9', '#186457', '#112a2b', '#e5f2ed', 'levels'],
  thermo: ['#ffa98b', '#974333', '#2f2328', '#f7ece6', 'levels'],
  electricity: ['#ffd488', '#805715', '#24291e', '#f2f1e2', 'terminals'],
  magnetism: ['#91e4cf', '#12685b', '#132b29', '#e4f2ec', 'field'],
  modern: ['#c8b6ff', '#605091', '#231e35', '#f0ecf8', 'aperture'],
  science: ['#abbfd9', '#4e6380', '#182634', '#edf1f4', 'rails']
};

export const EXHIBIT_STYLES = Object.freeze(Object.fromEntries(
  Object.entries(FINISHES).map(([id, [lightMetal, darkMetal, darkWall, lightWall, motif]]) =>
    [id, Object.freeze({ id, lightMetal, darkMetal, darkWall, lightWall, motif })])
));

export function exhibitStyle(sim) {
  const code = sim.outcomeCode || sim.code || '';
  const topic = getTopicCategory(sim);
  if (sim.theme === 'Fizik Bilimi ve Kariyer Keşfi') return EXHIBIT_STYLES.science;
  if (code.startsWith('FİZ.12.4.')) {
    if (code.startsWith('FİZ.12.4.4')) return EXHIBIT_STYLES.electricity;
    if (code.startsWith('FİZ.12.4.5')) return EXHIBIT_STYLES.magnetism;
    return EXHIBIT_STYLES.modern;
  }
  if (sim.theme === 'Optik' || code.startsWith('FİZ.11.3.')) return EXHIBIT_STYLES.optics;
  if (sim.theme === 'Akışkanlar' || sim.code === 'FİZ.10.3.1') return EXHIBIT_STYLES.fluids;
  if (code.startsWith('FİZ.9.4.')) return EXHIBIT_STYLES.thermo;
  if (sim.theme === 'Enerji') return EXHIBIT_STYLES.energy;
  if (sim.theme === 'Dalgalar') return code.startsWith('FİZ.12.3.6') ? EXHIBIT_STYLES.optics : EXHIBIT_STYLES.waves;
  return EXHIBIT_STYLES[topic] ?? EXHIBIT_STYLES.mechanics;
}

// Peripheral panel details leave the center clear for the model and its labels.
export function getTopicCategory(sim) {
  const code = String(sim.code || '');
  const text = `${sim.theme || ''} ${sim.title || ''}`.toLowerCase();
  if (code === 'FİZ.9.1.1') return 'thermo';
  if (code === 'FİZ.9.1.2') return 'electricity';
  if (code === 'FİZ.9.1.3') return 'optics';
  if (code === 'FİZ.9.1.4') return 'modern';
  if (text.includes('optik') || text.includes('ayna') || text.includes('mercek') || text.includes('ışık') || text.includes('kırılma') || text.includes('prizma') || text.includes('renk')) {
    return 'optics';
  }
  if (text.includes('manyet') || text.includes('indüksiyon') || text.includes('bobin') || text.includes('pusula')) {
    return 'magnetism';
  }
  if (text.includes('elektrik') || text.includes('devre') || text.includes('direnç') || text.includes('ohm') || text.includes('sığa') || text.includes('akım')) {
    return 'electricity';
  }
  if (text.includes('dalga') || text.includes('ses') || text.includes('harmonik') || text.includes('girişim') || text.includes('kırınım')) {
    return 'waves';
  }
  if (text.includes('akışkan') || text.includes('basınç') || text.includes('kaldırma') || text.includes('arşimet') || text.includes('bernoulli')) {
    return 'fluids';
  }
  if (text.includes('ısı') || text.includes('sıcaklık') || text.includes('termo') || text.includes('genleşme')) {
    return 'thermo';
  }
  if (text.includes('kepler') || text.includes('yörünge') || text.includes('atom') || text.includes('modern') || text.includes('kuantum') || text.includes('fotoelektrik') || text.includes('radyoaktif')) {
    return 'modern';
  }
  return 'mechanics';
}
