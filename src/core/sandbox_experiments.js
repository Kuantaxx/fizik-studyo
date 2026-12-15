import { CONST, clamp, fmt, wavelengthToColor } from './math.js';
import { renderSpectrumTube2D } from './sandbox_modern_benches.js';
import {
  drawApparatusBench,
  drawMeter,
  drawMiniThermometer,
  drawParticleDot,
  drawPillBadge,
  drawRadiationSource,
  drawVacuumTube,
  drawFurnaceAperture,
  withAlpha,
} from './sandbox_apparatus.js';

const FONT_SANS = '"Outfit", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

export const experimentLibrary = {
  circuit: [
    ['series', 'Seri devre'],
    ['parallel', 'Paralel kollar'],
    ['divider', 'Gerilim bölücü'],
    ['switch', 'Anahtarlı lamba'],
    ['current', 'Sabit akım kaynağı'],
    ['ohm', 'Ohm yasası'],
    ['bridge', 'Wheatstone köprüsü'],
    ['empty', 'Boş devre tahtası']
  ],
  optics: [
    ['bench', 'Optik tezgâhı'],
    ['focus', 'Odak ve görüntü ekranı'],
    ['mirror', 'Yansıma yasası'],
    ['prism', 'Renklerine ayrılan ışık'],
    ['slab', 'Paralel cam levha'],
    ['diverging', 'Iraksak mercek'],
    ['concaveMirror', 'Çukur aynada odak']
  ],
  mechanics: [
    ['ramp', 'Eğik düzlem'],
    ['spring', 'Yay salınımı'],
    ['collision', 'İki cismin çarpışması'],
    ['projectile', 'Yatay atış'],
    ['freefall', 'Serbest düşme']
  ],
  waves: [
    ['double', 'Çift yarık'],
    ['interference', 'Çift kaynak'],
    ['single', 'Tek yarık'],
    ['pulse', 'Tek kaynak'],
    ['antiphase', 'Zıt fazlı iki kaynak']
  ],
  fields: [
    ['dipole', 'Elektrik dipolü'],
    ['like', 'Eş işaretli yükler'],
    ['wire', 'Akım telinin alanı'],
    ['magnets', 'İki mıknatıs']
  ],
  fluids: [
    ['buoyancy', 'Yüzen ve batan cisimler'],
    ['pressure', 'Derinlik ve sıvı basıncı'],
    ['oil', 'Yağda yüzme'],
    ['mercury', 'Yoğun sıvılar']
  ],
  gas: [
    ['boyle', 'Boyle yasası'],
    ['pressure', 'Sabit hacimde ısıtma'],
    ['amount', 'Mol sayısı ve basınç']
  ],
  quantum: [
    ['sodium', 'Fotoelektrik eşik'],
    ['stopping', 'Durdurma gerilimi'],
    ['metals', 'İki metal karşılaştırması'],
    ['flux', 'Foton akısı ve fotoakım'],
    ['wien', 'Siyah cisim tayfı'],
    ['atom_spectrum', 'Atom tayfı (Balmer serisi)']
  ],
  solidstate: [
    ['ybco_meissner', 'YBCO süper iletken ve Meissner'],
    ['silicon_temp', 'Yarı iletken sıcaklık ve band'],
    ['doping_pn', 'N-tipi / P-tipi katkılı yarı iletken'],
    ['metal_vs_semi', 'Metal direnç–sıcaklık ilişkisi'],
    ['niobium_cryo', 'Niyobyum kritik sıcaklık']
  ],
  nuclear: [
    ['shielding_compare', 'α, β, γ giricilik ve zırhlama'],
    ['half_life_decay', 'Radyoaktif yarı ömür (T₁/₂)'],
    ['c14_dating', 'Karbon-14 yaş tayini (β⁻)'],
    ['i131_medical', 'Tıpta İyot-131 ve kurşun koruma'],
    ['gamma_lead', 'Gama ışınının kurşunda zayıflaması'],
    ['beta_aluminum', 'Beta ışınının alüminyumda durdurulması']
  ],
  plasma: [
    ['mass_spectrometer', 'Kütle spektrometresi (p⁺ / ²H⁺ / n⁰)'],
    ['matter_antimatter', 'Madde–antimadde (e⁻ ve e⁺)'],
    ['velocity_selector', 'Wien hız seçici (E = vB)'],
    ['cyclotron_orbit', 'Siklotron dairesel yörüngesi'],
    ['tokamak_plasma', 'Manyetik kuşatma (Plazma halkası)']
  ]
};

export const GAS_R = 8.314462618;
export const WIEN_NM_K = 2.897771955e6;
const STEFAN_BOLTZMANN = 5.670374419e-8;
const WIEN_EXPONENT = 4.965114232;

export function blackbodyReading(temperature) {
  return { peakNm: WIEN_NM_K / temperature, exitanceKw: STEFAN_BOLTZMANN * temperature ** 4 / 1000 };
}

export function relativeBlackbodySpectrum(wavelength, peakNm) {
  const ratio = peakNm / wavelength;
  return ratio ** 5 * Math.expm1(WIEN_EXPONENT) / Math.expm1(WIEN_EXPONENT * ratio);
}
export const CATHODES = { sodium: ['Sodyum', 2.28], cesium: ['Sezyum', 2.14], zinc: ['Çinko', 4.30], platinum: ['Platin', 5.65] };

export function createGasState() {
  return { t: 0, running: false, volume: 12, temperature: 300, amount: 0.45, mode: 'volume', sensor: true, thermometer: true, molecules: true };
}

export function gasPressure(volume, temperature, amount) {
  return amount * GAS_R * temperature / volume; // L · kPa = J
}

export function createQuantumState() {
  return { nextId: 1, selectedId: null, t: 0, running: true, elements: [] };
}

export function makeQuantumElement(type, id, x, y, values = {}) {
  return { id, type, x, y, wavelength: 365, intensity: 80, metal: 'sodium', voltage: type === 'spectrum' ? 14 : 0, temperature: 4200, gas: 'hydrogen', ...values };
}

export function photoelectricSignal(tube, sources) {
  const work = CATHODES[tube.metal][1];
  let current = 0;
  let maxEnergy = 0;
  for (const source of sources) {
    const energy = Math.max(0, CONST.hc_eVnm / source.wavelength - work);
    if (energy === 0 || source.intensity === 0) continue;
    maxEnergy = Math.max(maxEnergy, energy);
    // Full flux corresponds to a 12 mA saturation current in this ideal detector.
    // The retarding branch assumes a uniform distribution of axial kinetic energy.
    current += 12 * source.intensity / 100 * clamp(1 + tube.voltage / energy, 0, 1);
  }
  return { current, maxEnergy, stoppingVoltage: maxEnergy > 0 ? -maxEnergy : null, work };
}

export function linkedTubes(state) {
  const tubes = state.elements.filter(e => e.type === 'tube');
  const links = state.elements.filter(e => e.type === 'source').map(source => ({
    source,
    tube: tubes.filter(e => e.x - 62 > source.x + 39 && Math.abs(e.y - source.y) <= 25)
      .sort((a,b) => a.x - b.x)[0]
  }));
  return { tubes, links };
}

export function configureQuantum(state, preset) {
  const make = (type, x, y, values) => makeQuantumElement(type, state.nextId++, x, y, values);
  if (preset === 'wien') state.elements = [make('furnace', 450, 265, { temperature: 5800 })];
  else if (preset === 'atom_spectrum') state.elements = [
    make('spectrum', 260, 260, { gas: 'hydrogen', voltage: 14 }),
    make('spectrum', 640, 260, { gas: 'sodium', voltage: 10 }),
  ];
  else if (preset === 'metals') state.elements = [
    make('source', 185, 178, { wavelength: 300 }), make('tube', 665, 178),
    make('source', 185, 358, { wavelength: 300 }), make('tube', 665, 358, { metal: 'zinc' })
  ];
  else state.elements = [
    make('source', 175, 256, { wavelength: ['stopping', 'flux'].includes(preset) ? 315 : 550, intensity: preset === 'flux' ? 50 : 80 }),
    make('tube', 655, 256, { voltage: preset === 'stopping' ? -1.2 : 0 })
  ];
  state.selectedId = state.elements[0].id;
}

function panel(ctx, x, y, w, h, fill, line = null, radius = 12, lineWidth = 1.4) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function instrumentText(ctx, text, x, y, color, size = 15, align = 'left', family = FONT_SANS, weight = 650) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

const GAS_CHAMBER_LEFT = 215;
const GAS_PIXELS_PER_LITER = 15;

export function gasGeometry(volume) {
  return { left: GAS_CHAMBER_LEFT, right: 695, top: 122, bottom: 402, pistonX: GAS_CHAMBER_LEFT + volume * GAS_PIXELS_PER_LITER };
}

export function volumeAtPiston(x) {
  return clamp(Math.round((x - GAS_CHAMBER_LEFT) / GAS_PIXELS_PER_LITER * 10) / 10, 3, 30);
}

function drawSensorLead(ctx, x1, y1, x2, y2, color) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x1 - 4, y1);
  ctx.bezierCurveTo(x1 + 22, y1, x2 - 20, y2, x2 + 6, y2);
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.lineWidth = 8.2;
  ctx.stroke();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6.2;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

function gasTempColor(tempK) {
  const t = clamp((tempK - 150) / 850, 0, 1);
  if (t < 0.32) return '#38bdf8';
  if (t < 0.62) return '#2dd4bf';
  if (t < 0.84) return '#fb923c';
  return '#f87171';
}

export function renderGas(ctx, w, h, state, pal) {
  const dark = !pal.light;
  drawApparatusBench(ctx, w, h, pal, 'gas');
  const g = gasGeometry(state.volume);
  const { left, right, top, bottom, pistonX } = g;
  const pressure = gasPressure(state.volume, state.temperature, state.amount);
  const chamberW = right - left;
  const chamberH = bottom - top;
  const tempFrac = clamp((state.temperature - 150) / 850, 0, 1);
  const molColor = gasTempColor(state.temperature);

  // Support feet resting cleanly on the oak benchtop (y = h - 28)
  const benchY = h - 28;
  for (const fx of [left + 32, right - 68]) {
    const leg = ctx.createLinearGradient(fx, bottom + 24, fx + 36, benchY);
    leg.addColorStop(0, '#475569');
    leg.addColorStop(0.5, '#64748b');
    leg.addColorStop(1, '#1e293b');
    panel(ctx, fx, bottom + 24, 36, benchY - (bottom + 24), leg, '#0f172a', [0, 0, 4, 4], 1.1);
  }

  // Soft cast shadow behind pressure cylinder
  ctx.save();
  ctx.shadowColor = dark ? 'rgba(2, 6, 23, 0.62)' : 'rgba(15, 23, 42, 0.18)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 10;
  panel(ctx, left - 28, top - 24, chamberW + 52, chamberH + 48, '#1e293b', null, 22);
  ctx.restore();

  // Machined brushed-steel outer manifold casing
  const metal = ctx.createLinearGradient(0, top - 24, 0, bottom + 24);
  metal.addColorStop(0, dark ? '#64748b' : '#e2e8f0');
  metal.addColorStop(0.08, dark ? '#94a3b8' : '#cbd5e1');
  metal.addColorStop(0.22, dark ? '#334155' : '#94a3b8');
  metal.addColorStop(0.55, dark ? '#475569' : '#b8c7d4');
  metal.addColorStop(0.88, dark ? '#1e293b' : '#64748b');
  metal.addColorStop(1, dark ? '#475569' : '#94a3b8');
  panel(ctx, left - 28, top - 24, chamberW + 52, chamberH + 48, metal, dark ? '#94a3b8' : '#475569', 22, 1.4);

  // Slotted flange bolts on left and right collars
  for (const bx of [left - 14, right + 10]) {
    for (const by of [top - 9, (top + bottom) * 0.5, bottom + 9]) {
      ctx.beginPath();
      ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
      const bg = ctx.createRadialGradient(bx - 1.5, by - 1.5, 0.3, bx, by, 5.2);
      bg.addColorStop(0, '#f8fafc');
      bg.addColorStop(0.55, '#94a3b8');
      bg.addColorStop(1, '#334155');
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx - 2.8, by + 1.8);
      ctx.lineTo(bx + 2.8, by - 1.8);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.stroke();
    }
  }

  // Recessed interior borosilicate cylinder cavity
  panel(ctx, left - 3, top - 3, chamberW + 6, chamberH + 6, '#0b1622', 'rgba(226, 232, 240, 0.42)', 11, 1.2);
  panel(ctx, left, top, chamberW, chamberH, '#0b1926', 'rgba(100, 116, 139, 0.45)', 9, 1);

  // Subtle temperature-tinted gas volume fill left of piston
  const gasFill = ctx.createLinearGradient(left, top, pistonX, bottom);
  const densityAlpha = clamp(0.14 + (state.amount / state.volume) * 1.45, 0.14, 0.44);
  gasFill.addColorStop(0, withAlpha(molColor, densityAlpha * 1.15));
  gasFill.addColorStop(0.55, withAlpha(molColor, densityAlpha * 0.62));
  gasFill.addColorStop(1, withAlpha(molColor, densityAlpha * 0.38));
  ctx.fillStyle = '#0c1f2e';
  ctx.fillRect(left + 1, top + 1, Math.max(0, pistonX - left), chamberH - 2);
  ctx.fillStyle = gasFill;
  ctx.fillRect(left + 1, top + 1, Math.max(0, pistonX - left), chamberH - 2);

  // Faint internal depth reference ticks inside chamber
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let v = 5; v <= 25; v += 5) {
    const vx = gasGeometry(v).pistonX + 0.5;
    ctx.moveTo(vx, top + 8);
    ctx.lineTo(vx, bottom - 8);
  }
  ctx.stroke();

  // Animated 3D speed-colored gas molecules with short velocity streaks
  if (state.molecules) {
    const speedFactor = Math.sqrt(state.temperature / 300);
    const travel = state.t * speedFactor;
    const ping = (phase, distance, span) => {
      if (span <= 2) return 0;
      const u = phase + distance / (2 * span);
      return (1 - Math.abs(2 * (u - Math.floor(u)) - 1)) * span;
    };
    const spanX = Math.max(4, pistonX - left - 18);
    const spanY = chamberH - 18;
    const count = Math.max(4, Math.round(state.amount * 58));

    ctx.save();
    ctx.beginPath();
    ctx.rect(left + 2, top + 2, Math.max(0, pistonX - left - 3), chamberH - 4);
    ctx.clip();
    for (let i = 0; i < count; i++) {
      const vx = 44 + (i % 9) * 10.2;
      const vy = -(36 + (i % 5) * 13.5);
      const px = left + 9 + ping(i * 0.618, travel * vx, spanX);
      const py = top + 9 + ping(i * 0.377, travel * vy, spanY);
      const prevDt = 0.045;
      const ox = left + 9 + ping(i * 0.618, (travel - prevDt * speedFactor) * vx, spanX);
      const oy = top + 9 + ping(i * 0.377, (travel - prevDt * speedFactor) * vy, spanY);
      if (state.t > 0 && Math.hypot(px - ox, py - oy) < 26) {
        ctx.strokeStyle = withAlpha(molColor, 0.36);
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(px, py);
        ctx.stroke();
      }
      const pCol = i % 5 === 0 && tempFrac > 0.25 ? '#fde68a' : molColor;
      drawParticleDot(ctx, px, py, 3.6, pCol, { dark: true, glow: true, glowScale: 1.7, glowAlpha: 0.28, shadow: false });
    }
    ctx.restore();
  }

  // Polished chrome piston rod & guide bushing
  const shaftY = (top + bottom) * 0.5;
  const shaft = ctx.createLinearGradient(0, shaftY - 9, 0, shaftY + 9);
  shaft.addColorStop(0, '#334155');
  shaft.addColorStop(0.24, '#f8fafc');
  shaft.addColorStop(0.46, '#cbd5e1');
  shaft.addColorStop(0.82, '#475569');
  shaft.addColorStop(1, '#1e293b');
  ctx.fillStyle = shaft;
  ctx.fillRect(pistonX + 20, shaftY - 8.5, Math.max(0, right - pistonX + 22), 17);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(pistonX + 20, shaftY - 8.5, Math.max(0, right - pistonX + 22), 17);
  panel(ctx, right - 2, shaftY - 19, 26, 38, linearVert(ctx, shaftY - 19, 38, [['0', '#64748b'], ['0.5', '#334155'], ['1', '#0f172a']]), '#94a3b8', 5, 1.1);

  // Machined aluminum piston head with twin rubber O-ring seals
  panel(ctx, pistonX, top + 2, 22, chamberH - 4, '#090d16', '#334155', 5, 1);
  // Rubber O-ring bands at top & bottom sealing walls
  panel(ctx, pistonX + 2, top + 2, 18, 7, '#0f172a', '#475569', 3, 0.8);
  panel(ctx, pistonX + 2, bottom - 9, 18, 7, '#0f172a', '#475569', 3, 0.8);
  const pistonGrad = ctx.createLinearGradient(pistonX, 0, pistonX + 22, 0);
  pistonGrad.addColorStop(0, '#64748b');
  pistonGrad.addColorStop(0.22, '#f1f5f9');
  pistonGrad.addColorStop(0.55, '#94a3b8');
  pistonGrad.addColorStop(1, '#334155');
  panel(ctx, pistonX + 1.5, top + 9, 19, chamberH - 18, pistonGrad, '#cbd5e1', 2.5, 0.85);

  // Knurled brass drag grip saddle centered on piston
  const gripGrad = ctx.createLinearGradient(pistonX + 2, shaftY - 22, pistonX + 20, shaftY + 22);
  gripGrad.addColorStop(0, '#fde68a');
  gripGrad.addColorStop(0.45, '#f59e0b');
  gripGrad.addColorStop(1, '#92400e');
  panel(ctx, pistonX + 2, shaftY - 22, 18, 44, gripGrad, '#451a03', 4, 1);
  for (let gy = shaftY - 12; gy <= shaftY + 12; gy += 6) {
    ctx.strokeStyle = 'rgba(69, 26, 3, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pistonX + 5.5, gy);
    ctx.lineTo(pistonX + 16.5, gy);
    ctx.stroke();
  }
  drawPillBadge(ctx, '⇄', pistonX + 11, top - 11, { dark: true, color: '#f59e0b', size: 10, padX: 5.5, padY: 1.8, radius: 6, rich: false });

  // Cylindrical top & bottom glass reflection bands across cylinder window
  const reflection = ctx.createLinearGradient(0, top, 0, bottom);
  reflection.addColorStop(0, 'rgba(224, 242, 254, 0.34)');
  reflection.addColorStop(0.14, 'rgba(224, 242, 254, 0.06)');
  reflection.addColorStop(0.76, 'rgba(224, 242, 254, 0)');
  reflection.addColorStop(1, 'rgba(186, 230, 253, 0.24)');
  panel(ctx, left + 1, top + 1, chamberW - 2, chamberH - 2, reflection, 'rgba(186, 230, 253, 0.34)', 8, 1);

  // Precision metric volume scale rail (L)
  const railY = bottom + 30;
  panel(ctx, left, railY, chamberW, 24, dark ? '#0f172a' : '#f1f5f9', dark ? '#475569' : '#94a3b8', 5, 1.1);
  ctx.strokeStyle = dark ? '#94a3b8' : '#475569';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let v = 3; v <= 30; v += 1) {
    const vx = gasGeometry(v).pistonX + 0.5;
    ctx.moveTo(vx, railY + 1);
    ctx.lineTo(vx, railY + (v % 5 === 0 ? 11 : 6));
  }
  ctx.stroke();
  for (let v = 5; v <= 30; v += 5) {
    instrumentText(ctx, String(v), gasGeometry(v).pistonX, railY + 18, dark ? '#cbd5e1' : '#334155', 8.5, 'center', FONT_MONO, 650);
  }
  instrumentText(ctx, 'L', right - 10, railY + 17.5, dark ? '#94a3b8' : '#475569', 9.5, 'center', FONT_MONO, 700);
  // Vernier amber pointer triangle & live volume pill
  ctx.fillStyle = dark ? '#fbbf24' : '#d97706';
  ctx.beginPath();
  ctx.moveTo(pistonX, railY + 2);
  ctx.lineTo(pistonX - 6, railY - 7);
  ctx.lineTo(pistonX + 6, railY - 7);
  ctx.closePath();
  ctx.fill();
  drawPillBadge(ctx, `V = ${fmt(state.volume, 1)} L`, clamp(pistonX, left + 46, right - 46), railY + 38, {
    dark,
    color: '#14b8a6',
    size: 12,
    mono: true,
    padX: 10,
    padY: 3.5,
  });

  // Left-mounted instruments (analog+digital Bourdon manometer & capillary+digital thermometer)
  if (state.sensor) {
    drawSensorLead(ctx, 182, 194, 193, 174, '#2dd4bf');
    drawMeter(ctx, 28, 154, 154, 80, 'Manometre', `${fmt(pressure, 1)} kPa`, '#5eead4', {
      dark,
      dial: { value: pressure, max: 600 },
    });
  }
  if (state.thermometer) {
    drawSensorLead(ctx, 182, 298, 193, 314, '#fb923c');
    drawMeter(ctx, 28, 258, 154, 80, 'Termometre', `${state.temperature} K`, '#fdba74', {
      dark,
    });
    drawMiniThermometer(ctx, 199, 256, 84, state.temperature, 150, 1000, dark);
  }

  // Crisp header formula & subtle note badges
  drawPillBadge(ctx, 'PV = nRT', left, 64, {
    dark,
    color: pal.accent,
    size: 16,
    mono: true,
    weight: 700,
    padX: 12,
    padY: 5,
    align: 'left',
    radius: 10,
  });
  drawPillBadge(ctx, `n = ${fmt(state.amount, 2)} mol  ·  T = ${state.temperature} K`, left + 120, 64, {
    dark,
    size: 11.5,
    mono: true,
    padX: 9,
    padY: 4,
    align: 'left',
  });
  if (state.molecules) {
    instrumentText(ctx, 'Tanecik hareketi temsili', right, 64, pal.textMuted, 12, 'right', FONT_SANS, 550);
  }
}

function linearVert(ctx, y, h, stops) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  for (const [p, c] of stops) g.addColorStop(Number(p), c);
  return g;
}

export function renderQuantum(ctx, w, h, state, pal) {
  drawApparatusBench(ctx, w, h, pal, 'quantum');
  const { links } = linkedTubes(state);

  // Subtle horizontal optical axis rails for photoelectric setups
  const ys = [...new Set(state.elements.filter(e => e.type !== 'furnace').map(e => Math.round(e.y)))];
  for (const ry of ys) {
    ctx.save();
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.16)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(30, ry);
    ctx.lineTo(w - 30, ry);
    ctx.stroke();
    ctx.restore();
  }

  // Volumetric photon beams & animated sinusoidal wavepackets
  for (const { source, tube } of links) {
    if (!source.intensity) continue;
    const beamColor = source.wavelength < 380 ? '#c084fc' : source.wavelength > 750 ? '#ef4444' : wavelengthToColor(source.wavelength);
    const alpha = source.intensity / 100;
    const x1 = source.x + 40;
    const x2 = tube ? tube.x - 56 : w - 16;
    const span = Math.max(10, x2 - x1);

    ctx.save();
    // Soft volumetric beam cone
    const cone = ctx.createLinearGradient(x1, source.y, x2, source.y);
    cone.addColorStop(0, withAlpha(beamColor, 0.34 * alpha));
    cone.addColorStop(1, withAlpha(beamColor, 0.14 * alpha));
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(x1, source.y - 8);
    ctx.lineTo(x2, source.y - 18);
    ctx.lineTo(x2, source.y + 18);
    ctx.lineTo(x1, source.y + 8);
    ctx.closePath();
    ctx.fill();

    // Multi-pass luminous core beam
    ctx.lineCap = 'round';
    ctx.strokeStyle = withAlpha(beamColor, 0.28 * alpha);
    ctx.lineWidth = 8.5;
    ctx.beginPath(); ctx.moveTo(x1, source.y); ctx.lineTo(x2, source.y); ctx.stroke();
    ctx.strokeStyle = withAlpha(beamColor, 0.90 * alpha);
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x1, source.y); ctx.lineTo(x2, source.y); ctx.stroke();
    ctx.strokeStyle = withAlpha('#ffffff', 0.62 * alpha);
    ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(x1, source.y); ctx.lineTo(x2, source.y); ctx.stroke();

    // Animated traveling photon wavepackets scaled by intensity and frequency
    const packets = Math.max(2, Math.round(source.intensity / 15));
    const waveFreq = clamp(650 / source.wavelength, 0.85, 2.8);
    for (let i = 0; i < packets; i++) {
      const u = (state.t * 0.55 + i / packets) % 1;
      const px = x1 + u * (span - 24) + 12;
      const lane = ((i % 3) - 1) * 9;
      const py = source.y + lane;
      ctx.strokeStyle = withAlpha(beamColor, 0.92 * alpha);
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      for (let s = -11; s <= 11; s += 1.5) {
        const env = Math.cos((s / 11) * Math.PI * 0.5);
        const wy = py + Math.sin(s * 0.65 * waveFreq) * 4.2 * env * env;
        if (s === -11) ctx.moveTo(px + s, wy);
        else ctx.lineTo(px + s, wy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const item of state.elements) {
    const { x, y } = item;
    const isSel = item.id === state.selectedId;
    if (item.type === 'source') {
      const beam = item.wavelength < 380 ? '#c084fc' : item.wavelength > 750 ? '#ef4444' : wavelengthToColor(item.wavelength);
      drawRadiationSource(ctx, x, y, item.intensity ? beam : null, isSel);
      const eV = CONST.hc_eVnm / item.wavelength;
      drawPillBadge(ctx, `${item.wavelength} nm · ${eV.toFixed(2)} eV`, x, y + 46, {
        dark: true,
        color: beam,
        size: 11,
        mono: true,
        selected: isSel,
      });
    } else if (item.type === 'tube') {
      const sources = links.filter(l => l.tube === item).map(l => l.source);
      const { current, maxEnergy } = photoelectricSignal(item, sources);
      drawVacuumTube(ctx, x, y, isSel, item.metal);
      if (maxEnergy > 0) {
        for (const source of sources) {
          const available = CONST.hc_eVnm / source.wavelength - CATHODES[item.metal][1];
          if (available <= 0 || source.intensity === 0) continue;
          const count = Math.max(1, Math.round(source.intensity / 15));
          for (let i = 0; i < count; i++) {
            const u = (state.t * 0.8 + i / count) % 1;
            const e = available * (i + 0.5) / count;
            const finalEnergy = e + item.voltage;
            let fraction;
            if (finalEnergy <= 0) fraction = 4 * u * (1 - u) * e / -item.voltage;
            else {
              const start = Math.sqrt(e), end = Math.sqrt(finalEnergy);
              fraction = (2 * start * u + (end - start) * u * u) / (start + end);
            }
            const ex = x - 50 + fraction * 98;
            const ey = y + ((i % 5) - 2) * 6.5;
            // Subtle electron trail
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(ex - 8, ey);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            drawParticleDot(ctx, ex, ey, 3.2, '#38bdf8', { dark: true, glow: true, glowScale: 2.1, glowAlpha: 0.45, shadow: false });
          }
        }
      }
      const vNote = item.voltage !== 0 ? ` · ${item.voltage > 0 ? '+' : ''}${item.voltage.toFixed(1)} V` : '';
      drawPillBadge(ctx, `${CATHODES[item.metal][0]} · ${fmt(current, 2)} mA${vNote}`, x, y + 66, {
        dark: true,
        color: current > 0.01 ? '#38bdf8' : '#94a3b8',
        size: 11.5,
        mono: true,
        selected: isSel,
      });
    } else if (item.type === 'spectrum') {
      renderSpectrumTube2D(ctx, item, isSel, state.t);
    } else {
      // Insulated blackbody cavity furnace with live OLED Planck curve & visible spectrum backdrop
      const { peakNm: peak } = blackbodyReading(item.temperature);
      const body = linearVert(ctx, y - 92, 184, [['0', '#475569'], ['0.14', '#263445'], ['0.85', '#131d2b'], ['1', '#1e293b']]);
      ctx.save();
      ctx.shadowColor = 'rgba(2, 6, 23, 0.65)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 9;
      panel(ctx, x - 176, y - 92, 352, 184, body, isSel ? '#fbbf24' : '#64748b', 16, isSel ? 2 : 1.35);
      ctx.restore();
      panel(ctx, x - 172, y - 89, 344, 3, 'rgba(255, 255, 255, 0.16)', null, 2);

      // Left glowing furnace cavity aperture
      drawFurnaceAperture(ctx, x - 110, y - 2, item.temperature);

      // Right embedded OLED spectrum graph panel
      const gx = x - 48;
      const gy = y - 68;
      const gw = 208;
      const gh = 132;
      panel(ctx, gx, gy, gw, gh, '#060c16', 'rgba(148, 163, 184, 0.36)', 8, 1.1);

      const px0 = gx + 14;
      const px1 = gx + gw - 12;
      const py0 = gy + 24;
      const py1 = gy + gh - 22;
      const maxNm = 4000;
      const xFor = nm => px0 + ((nm - 200) / (maxNm - 200)) * (px1 - px0);
      const yFor = nm => py1 - (py1 - py0 - 6) * relativeBlackbodySpectrum(nm, peak);

      // Visible spectrum rainbow stripe (380–750 nm) for physical context
      const visL = xFor(380);
      const visR = xFor(750);
      const rainbow = ctx.createLinearGradient(visL, 0, visR, 0);
      rainbow.addColorStop(0, 'rgba(139, 92, 246, 0.36)');
      rainbow.addColorStop(0.24, 'rgba(59, 130, 246, 0.38)');
      rainbow.addColorStop(0.50, 'rgba(34, 197, 94, 0.38)');
      rainbow.addColorStop(0.76, 'rgba(234, 179, 8, 0.40)');
      rainbow.addColorStop(1, 'rgba(239, 68, 68, 0.38)');
      ctx.fillStyle = rainbow;
      ctx.fillRect(visL, py0, visR - visL, py1 - py0);

      // Graticule grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      for (const f of [0.25, 0.5, 0.75]) {
        const ly = py0 + f * (py1 - py0);
        ctx.moveTo(px0, ly); ctx.lineTo(px1, ly);
      }
      for (const nm of [1000, 2000, 3000]) {
        const lx = xFor(nm);
        ctx.moveTo(lx, py0); ctx.lineTo(lx, py1);
      }
      ctx.stroke();

      // Axes
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(px0, py0); ctx.lineTo(px0, py1); ctx.lineTo(px1, py1);
      ctx.stroke();

      // Shaded Planck radiation curve
      ctx.beginPath();
      ctx.moveTo(px0, py1);
      for (let i = 0; i <= 140; i++) {
        const nm = 200 + (i / 140) * (maxNm - 200);
        ctx.lineTo(xFor(nm), yFor(nm));
      }
      ctx.lineTo(px1, py1);
      ctx.closePath();
      const areaGrad = ctx.createLinearGradient(0, py0, 0, py1);
      areaGrad.addColorStop(0, 'rgba(45, 212, 191, 0.34)');
      areaGrad.addColorStop(1, 'rgba(45, 212, 191, 0.02)');
      ctx.fillStyle = areaGrad;
      ctx.fill();

      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const nm = 200 + (i / 140) * (maxNm - 200);
        ctx[i ? 'lineTo' : 'moveTo'](xFor(nm), yFor(nm));
      }
      ctx.stroke();

      // Wien peak guide line + glowing marker
      const pkX = clamp(xFor(peak), px0, px1);
      const pkY = yFor(clamp(peak, 200, maxNm));
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pkX, pkY); ctx.lineTo(pkX, py1); ctx.stroke();
      ctx.restore();
      drawParticleDot(ctx, pkX, pkY, 4.2, '#fbbf24', { dark: true, glow: true, glowScale: 2.2, shadow: false });

      instrumentText(ctx, 'Bağıl ışıma tayfı (Planck)', px0, gy + 12, '#cbd5e1', 9.5, 'left', FONT_SANS, 650);
      instrumentText(ctx, '200', px0, py1 + 11, '#94a3b8', 8.5, 'left', FONT_MONO, 600);
      instrumentText(ctx, '2000', xFor(2000), py1 + 11, '#94a3b8', 8.5, 'center', FONT_MONO, 600);
      instrumentText(ctx, '4000 nm', px1, py1 + 11, '#94a3b8', 8.5, 'right', FONT_MONO, 600);

      drawPillBadge(ctx, `${item.temperature} K  ·  λ_max = ${fmt(peak, 0)} nm`, x, y + 108, {
        dark: true,
        color: '#fbbf24',
        size: 12,
        mono: true,
        selected: isSel,
      });
    }
  }

  if (links.some(link => !link.tube && link.source.intensity > 0)) {
    drawPillBadge(ctx, 'Kaynağı katotla aynı hizaya getir', 32, 46, {
      dark: true,
      color: '#c084fc',
      size: 11.5,
      align: 'left',
      rich: false,
    });
  }
}
