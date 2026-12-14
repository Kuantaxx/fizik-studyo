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
export function paintExhibit(ctx, x, y, width, height, style, dark, compact) {
  const tint = dark ? style.lightMetal : style.darkMetal;
  const side = Math.min(width * 0.19, 194);
  const floor = y + height * 0.79;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();

  const pool = ctx.createRadialGradient(x + width * 0.49, y + height * 0.26, 1,
    x + width * 0.49, y + height * 0.26, Math.max(width * 0.69, height * 0.8));
  pool.addColorStop(0, dark ? style.darkWall : '#ffffff');
  pool.addColorStop(1, dark ? '#0d141b' : style.lightWall);
  ctx.fillStyle = pool;
  ctx.fillRect(x, y, width, height);

  const lower = ctx.createLinearGradient(0, floor, 0, y + height);
  lower.addColorStop(0, dark ? 'rgba(4, 8, 12, .04)' : 'rgba(26, 48, 54, .015)');
  lower.addColorStop(1, dark ? 'rgba(4, 8, 12, .47)' : 'rgba(26, 48, 54, .10)');
  ctx.fillStyle = lower;
  ctx.fillRect(x, floor, width, height * 0.21);

  if (!compact && height > 115 && width > 240) {
    for (const direction of [1, -1]) {
      ctx.save();
      ctx.translate(direction > 0 ? x : x + width, y + height * 0.54);
      ctx.scale(direction, 1);
      const panel = ctx.createLinearGradient(0, 0, side, 0);
      panel.addColorStop(0, dark ? 'rgba(0, 0, 0, .34)' : 'rgba(32, 57, 58, .08)');
      panel.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = panel;
      ctx.fillRect(0, -height * 0.54, side, height);
      ctx.strokeStyle = tint;
      ctx.globalAlpha = dark ? 0.19 : 0.20;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const u of [0.19, 0.38, 0.68]) {
        ctx.moveTo(side * u, -height * 0.41);
        ctx.lineTo(side * u, height * 0.36);
      }
      ctx.stroke();
      ctx.globalAlpha = dark ? 0.25 : 0.27;
      ctx.beginPath();
      const span = Math.min(height * 0.24, 88);
      for (let index = 0; index < 7; index++) {
        const row = (index - 3) * span / 3;
        const left = side * 0.2;
        const right = side * 0.68;
        if (style.motif === 'aperture' || style.motif === 'field') {
          const radius = 13 + index * Math.min(side * 0.074, 10);
          ctx.moveTo(left + radius, 0);
          ctx.ellipse(left, 0, radius, radius * (style.motif === 'field' ? 0.62 : 1.35), 0, 0, Math.PI * 2);
        } else if (style.motif === 'waves') {
          ctx.moveTo(left, row);
          ctx.bezierCurveTo(left + side * 0.15, row - 15, right - side * 0.15, row + 15, right, row);
        } else {
          ctx.moveTo(left, row);
          ctx.lineTo(index % 2 === 0 ? right : right - side * 0.12, row);
          if (style.motif === 'terminals') {
            ctx.moveTo(left + 3, row);
            ctx.arc(left, row, 3, 0, Math.PI * 2);
          }
        }
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  const seam = ctx.createLinearGradient(x, 0, x + width, 0);
  seam.addColorStop(0, 'transparent');
  seam.addColorStop(0.21, tint);
  seam.addColorStop(0.79, tint);
  seam.addColorStop(1, 'transparent');
  ctx.globalAlpha = dark ? 0.26 : 0.22;
  ctx.fillStyle = seam;
  ctx.fillRect(x, floor, width, 1);
  ctx.restore();
}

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
