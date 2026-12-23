import {
  drawApparatusBench,
  drawHeatAura,
  drawMaterialSample,
  drawMiniThermometer,
  drawPillBadge,
  drawTankLiquid,
  withAlpha,
} from './sandbox_apparatus.js';

const FONT_SANS = '"Outfit", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

// Constant-property classroom values. Temperatures are in °C, masses in kg, and conductances in W/K.
// Matches CONST.c_water in src/core/math.js (4184 J/(kg·K)).
const WATER_C = 4184;
const ICE_FUSION = 334000;
const WATER_VAPORIZATION = 2256000;
const BOILING_POINT = 100;
const MIN_WATER_FRACTION = 0.1;

const MATERIALS = {
  aluminum: { name: 'Alüminyum', c: 900, color: '#cbd5e1', sample: 'aluminum' },
  iron: { name: 'Demir', c: 450, color: '#64748b', sample: 'iron' },
  copper: { name: 'Bakır', c: 387, color: '#d97745', sample: null },
};

const SETUPS = {
  heating: {
    title: 'Isıtma ve kaynama',
    detail: '1 atm, kayıpsız ısıtma. Su %10 kalınca ısıtıcı kapanır.',
    massA: 0.25, massB: 0.12, tempA: 85, tempB: 20, power: 1800, conductance: 16,
  },
  exchange: {
    title: 'Metal–su kalorimetresi',
    detail: 'Su ve metal ısı alışverişi yapar. Kap yalıtılmıştır.',
    massA: 0.25, massB: 0.45, tempA: 20, tempB: 85, power: 1800, conductance: 45,
  },
  ice: {
    title: 'Buzun erimesi',
    detail: 'Buz 0 °C’de başlar. Eriyen buz suya karışır, kap yalıtılmıştır.',
    massA: 0.35, massB: 0.15, tempA: 40, tempB: 0, power: 1800, conductance: 70,
  },
  cooling: {
    title: 'Newton’ın soğuma yasası',
    detail: 'Ortam sıcaklığı sabittir. Buharlaşma ve ışınım ihmal edilir.',
    massA: 0.25, massB: 0.12, tempA: 78, tempB: 22, power: 1800, conductance: 18,
  },
};

export const HEAT_EXPERIMENTS = Object.entries(SETUPS).map(([key, value]) => [key, value.title]);
export const HEAT_STATE_KEYS = ['mode', 'massA', 'massB', 'tempA', 'tempB', 'power', 'conductance', 'material'];

export function configureHeat(state, preset) {
  const mode = Object.hasOwn(SETUPS, preset) ? preset : 'heating';
  const { massA, massB, tempA, tempB, power, conductance } = SETUPS[mode];
  Object.assign(state, { mode, massA, massB, tempA, tempB, power, conductance, material: 'aluminum', t: 0 });
  return state;
}

export function createHeatState() {
  return configureHeat({}, 'heating');
}

export function heatModelNote(state) {
  return SETUPS[state.mode].detail;
}

export function heatOptions(state) {
  if (state.mode !== 'exchange') return null;
  return {
    key: 'material',
    label: 'Metal',
    values: Object.entries(MATERIALS).map(([key, material]) => [key, material.name]),
  };
}

export function heatControls(state) {
  const ranges = [
    ['massA', 'Su kütlesi', 0.10, 1, 0.01, 'kg'],
    ['tempA', 'Suyun ilk sıcaklığı', state.mode === 'cooling' ? 45 : 5, 95, 1, '°C'],
  ];
  const extras = {
    heating: [['power', 'Isıtıcı gücü', 200, 2400, 100, 'W']],
    exchange: [
      ['massB', 'Metal kütlesi', 0.05, 1, 0.01, 'kg'],
      ['tempB', 'Metalin ilk sıcaklığı', 5, 95, 1, '°C'],
      ['conductance', 'Isı aktarımı (G)', 5, 90, 1, 'W/K'],
    ],
    ice: [
      ['massB', 'İlk buz kütlesi', 0.02, 0.50, 0.01, 'kg'],
      ['conductance', 'Isı aktarımı (G)', 5, 90, 1, 'W/K'],
    ],
    cooling: [
      ['tempB', 'Ortam sıcaklığı', 5, 45, 1, '°C'],
      ['conductance', 'Isı aktarımı (G)', 1, 35, 1, 'W/K'],
    ],
  };
  return [...ranges, ...extras[state.mode]].map(([key, label, min, max, step, unit]) => ({
    key, label, min, max, step, unit,
  }));
}

function meltedMass(state, energy, t) {
  const limit = energy / ICE_FUSION;
  if (limit <= 0 || t <= 0 || !(state.conductance > 0)) return 0;
  // d(melt)/dt = G*T/L. Energy conservation includes the changing heat capacity of the bath.
  const timeAt = (mass) => {
    const safeMass = Math.min(mass, limit * (1 - 1e-9));
    return (-(state.massA + limit) * Math.log1p(-safeMass / limit) - safeMass)
      * WATER_C / state.conductance;
  };
  if (state.massB < limit && timeAt(state.massB) <= t) return state.massB;
  let lo = 0;
  let hi = Math.min(state.massB, limit);
  for (let i = 0; i < 34; i++) {
    const mid = (lo + hi) / 2;
    if (timeAt(mid) < t) lo = mid;
    else hi = mid;
  }
  return lo;
}

export function readHeat(state, t = state.t) {
  const waterCapacity = state.massA * WATER_C;
  if (state.mode === 'heating') {
    const toBoil = waterCapacity * (BOILING_POINT - state.tempA);
    const stopAt = toBoil + state.massA * (1 - MIN_WATER_FRACTION) * WATER_VAPORIZATION;
    const energy = Math.min(t * state.power, stopAt);
    const vapor = Math.max(0, energy - toBoil) / WATER_VAPORIZATION;
    return {
      waterTemp: Math.min(BOILING_POINT, state.tempA + energy / waterCapacity),
      equilibrium: BOILING_POINT,
      energy,
      vapor,
      waterMass: state.massA - vapor,
      transfer: energy < stopAt ? state.power : 0,
      boiling: energy >= toBoil && energy < stopAt,
    };
  }
  if (state.mode === 'exchange') {
    const metalCapacity = state.massB * (MATERIALS[state.material] || MATERIALS.copper).c;
    const equilibrium = (waterCapacity * state.tempA + metalCapacity * state.tempB) / (waterCapacity + metalCapacity);
    const decay = Math.exp(-state.conductance * (1 / waterCapacity + 1 / metalCapacity) * t);
    const waterTemp = equilibrium + (state.tempA - equilibrium) * decay;
    const metalTemp = equilibrium + (state.tempB - equilibrium) * decay;
    return {
      waterTemp, metalTemp, equilibrium,
      energy: waterCapacity * (waterTemp - state.tempA),
      waterMass: state.massA,
      transfer: state.conductance * (metalTemp - waterTemp),
    };
  }
  if (state.mode === 'ice') {
    const initialEnergy = waterCapacity * state.tempA;
    const melt = meltedMass(state, initialEnergy, t);
    const waterMass = state.massA + melt;
    const waterTemp = Math.max(0, (initialEnergy - melt * ICE_FUSION) / (waterMass * WATER_C));
    const equilibrium = Math.max(0, (initialEnergy - state.massB * ICE_FUSION) / ((state.massA + state.massB) * WATER_C));
    return {
      waterTemp, waterMass, equilibrium,
      ice: state.massB - melt,
      energy: melt * ICE_FUSION,
      transfer: melt < state.massB ? state.conductance * waterTemp : 0,
    };
  }
  const waterTemp = state.tempB + (state.tempA - state.tempB) * Math.exp(-state.conductance * t / waterCapacity);
  return {
    waterTemp, waterMass: state.massA,
    equilibrium: state.tempB,
    energy: waterCapacity * (state.tempA - waterTemp),
    transfer: state.conductance * (waterTemp - state.tempB),
  };
}

export function heatReadouts(state) {
  const data = readHeat(state);
  const readings = [
    { label: 'Su sıcaklığı', value: data.waterTemp, unit: '°C', digits: 1 },
  ];
  if (state.mode === 'heating') {
    readings.push(
      { label: 'Verilen enerji', value: data.energy / 1000, unit: 'kJ', digits: 2 },
      { label: 'Kalan su', value: data.waterMass * 1000, unit: 'g', digits: 1 },
      { label: 'Oluşan buhar', value: data.vapor * 1000, unit: 'g', digits: 1 },
    );
  } else {
    if (state.mode === 'exchange') readings.push({ label: 'Metal sıcaklığı', value: data.metalTemp, unit: '°C', digits: 1 });
    if (state.mode === 'ice') readings.push({ label: 'Kalan buz', value: data.ice * 1000, unit: 'g', digits: 1 });
    readings.push(
      { label: 'Denge sıcaklığı', value: data.equilibrium, unit: '°C', digits: 1 },
      { label: state.mode === 'exchange' ? 'Suya geçen net ısı' : state.mode === 'cooling' ? 'Ortama geçen net ısı' : 'Erimeye harcanan ısı',
        value: data.energy / 1000, unit: 'kJ', digits: 2 },
    );
  }
  return readings;
}

const liquidBlue = '#38bdf8';
const hotOrange = '#fb923c';

function paint(ctx, x, y, w, h, radius, fill, stroke, thickness = 1) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = thickness;
    ctx.stroke();
  }
}

function vertical(ctx, y, h, stops) {
  const gradient = ctx.createLinearGradient(0, y, 0, y + h);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  return gradient;
}

function cable(ctx, color, width, points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const spot of points.slice(1)) ctx.lineTo(...spot);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function label(ctx, value, x, y, size, color, weight = 600, font = FONT_SANS) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillText(value, x, y);
}

function screw(ctx, x, y, r, light) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = light ? '#cbd5e1' : '#64748b';
  ctx.fill();
  ctx.strokeStyle = light ? '#64748b' : '#0f172a';
  ctx.lineWidth = 0.8;
  ctx.stroke();
}

function device(ctx, x, y, width, title, value, color, subtitle, dark) {
  ctx.save();
  ctx.shadowColor = dark ? 'rgba(2, 6, 23, 0.56)' : 'rgba(15, 23, 42, 0.14)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 7;
  paint(ctx, x, y, width, 126, 14, dark ? '#1e293b' : '#ffffff');
  ctx.restore();

  const housing = vertical(ctx, y, 126, dark
    ? [[0, '#334155'], [0.45, '#1e293b'], [1, '#0f172a']]
    : [[0, '#ffffff'], [0.55, '#f2f6f5'], [1, '#dce6e4']]);
  paint(ctx, x, y, width, 126, 14, housing, dark ? 'rgba(148, 163, 184, 0.36)' : '#b7c8c5', 1.25);
  paint(ctx, x + 3, y + 3, width - 6, 120, 11, null, dark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.90)', 0.9);

  // Subtle corner rivets
  screw(ctx, x + 10, y + 10, 2.3, !dark);
  screw(ctx, x + width - 10, y + 10, 2.3, !dark);

  // Dark embedded OLED telemetry display
  const glass = vertical(ctx, y + 36, 56, [[0, '#132234'], [0.24, '#070e18'], [0.76, '#09121e'], [1, '#122030']]);
  paint(ctx, x + 14, y + 36, width - 28, 56, 8, glass, withAlpha(color, 0.45), 1.15);
  cable(ctx, 'rgba(255, 255, 255, 0.14)', 1.1, [[x + 22, y + 42], [x + width * 0.62, y + 42]]);

  label(ctx, title, x + 20, y + 25, 14, dark ? '#e2e8f0' : '#0f1f23', 650, FONT_SANS);
  ctx.save();
  ctx.font = `700 28px ${FONT_MONO}`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x + 22, y + 65, width - 44);
  ctx.restore();
  label(ctx, subtitle, x + 16, y + 111, 12.5, dark ? '#94a3b8' : '#4c6268', 550, FONT_SANS);

  // Glowing LED pill dot
  const ledX = x + width - 25;
  ctx.beginPath();
  ctx.arc(ledX, y + 20, 6, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha(color, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ledX, y + 20, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function sensorProbe(ctx, x, y1, y2, color) {
  cable(ctx, '#0f172a', 10, [[x, y1], [x, y2]]);
  cable(ctx, '#cbd5e1', 3.4, [[x - 0.8, y1 + 3], [x - 0.8, y2]]);
  paint(ctx, x - 8, y1 - 8, 16, 20, 5, color, '#0f172a', 1.3);
  paint(ctx, x - 4.5, y2 - 4.5, 9, 10, 3.5, color, '#0f172a', 1);
}

function drawSteamWisps(ctx, cx, topY, width, t, intensity, dark) {
  if (intensity <= 0.02) return;
  ctx.save();
  ctx.lineCap = 'round';
  const count = 5;
  for (let i = 0; i < count; i++) {
    const phase = (t * (0.45 + (i % 3) * 0.12) + i / count) % 1;
    const bx = cx + (i - 2) * (width * 0.16);
    const rise = phase * 64;
    const alpha = Math.sin(phase * Math.PI) * intensity * (dark ? 0.34 : 0.42);
    ctx.strokeStyle = dark
      ? `rgba(226, 232, 240, ${alpha.toFixed(3)})`
      : `rgba(100, 116, 139, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 4 + phase * 6;
    ctx.beginPath();
    ctx.moveTo(bx, topY - rise);
    ctx.bezierCurveTo(
      bx - 12 * Math.sin(phase * 5 + i), topY - rise - 18,
      bx + 12 * Math.cos(phase * 5 + i), topY - rise - 34,
      bx + 4 * Math.sin(i * 2), topY - rise - 48
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawVessel(ctx, state, data, x, y, width, height, dark) {
  const base = y + height;
  const jacket = state.mode === 'ice' || state.mode === 'exchange';
  const load = state.mode === 'ice' ? data.waterMass + data.ice : data.waterMass;
  const initialLoad = state.massA + (state.mode === 'ice' ? state.massB : 0);
  const initialFill = 0.48 + 0.24 * Math.min(1, initialLoad);
  const liquidTop = base - height * initialFill * load / initialLoad;
  const endOfHeating = state.mode === 'heating' && data.transfer === 0;
  const tempFrac = Math.max(0, Math.min(1, data.waterTemp / 100));

  // Soft rising steam wisps for hot or boiling water
  const steamIntensity = data.boiling ? 1 : Math.max(0, (data.waterTemp - 62) / 48) * 0.65;
  drawSteamWisps(ctx, x + width * 0.5, y - 4, width, state.t, steamIntensity, dark);

  // Subtle ambient contact glow/shadow under beaker
  if (state.mode === 'heating' && !endOfHeating) {
    drawHeatAura(ctx, x + width * 0.5, base - 6, width * 0.62, Math.min(1, data.transfer / 2000));
  }
  ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.45)' : 'rgba(15, 23, 42, 0.16)';
  ctx.beginPath();
  ctx.ellipse(x + width * 0.5, base + 14, width * 0.54, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (jacket) {
    // Brushed stainless insulated calorimeter jacket sleeve with cutaway face
    const jacketMetal = ctx.createLinearGradient(x - 22, 0, x + width + 22, 0);
    for (const [stop, color] of [
      [0, '#475569'], [0.09, '#e2e8f0'], [0.22, '#94a3b8'],
      [0.50, '#475569'], [0.78, '#64748b'], [0.91, '#cbd5e1'], [1, '#334155'],
    ]) jacketMetal.addColorStop(stop, color);
    paint(ctx, x - 22, y + 32, width + 44, height - 18, 18, jacketMetal, dark ? '#94a3b8' : '#334155', 1.4);
    paint(ctx, x - 14, base + 1, width + 28, 13, 5, '#1e293b', '#64748b', 1);
    label(ctx, 'YALITIMLI KALORİMETRE', x + width * 0.5 - 64, base + 10.5, 8.2, '#cbd5e1', 700, FONT_MONO);
  } else {
    // Low-profile brushed laboratory base plate / ceramic heater pad
    const foot = vertical(ctx, base - 2, 16, [[0, '#cbd5e1'], [0.28, '#64748b'], [1, '#1e293b']]);
    paint(ctx, x - 18, base - 1, width + 36, 16, 6, foot, dark ? '#94a3b8' : '#334155', 1.25);
  }

  // Faint optical borosilicate interior glass body
  const glass = ctx.createLinearGradient(x, 0, x + width, 0);
  glass.addColorStop(0, dark ? 'rgba(224, 242, 254, 0.22)' : 'rgba(186, 230, 253, 0.44)');
  glass.addColorStop(0.14, dark ? 'rgba(15, 23, 42, 0.36)' : 'rgba(224, 242, 254, 0.22)');
  glass.addColorStop(0.84, dark ? 'rgba(15, 23, 42, 0.42)' : 'rgba(224, 242, 254, 0.24)');
  glass.addColorStop(1, dark ? 'rgba(224, 242, 254, 0.24)' : 'rgba(186, 230, 253, 0.48)');
  paint(ctx, x, y, width, height, [4, 4, 20, 20], glass);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 1, width - 4, height - 3, [3, 3, 18, 18]);
  ctx.clip();

  // Slightly warmer cyan tint as water approaches boiling
  const topTint = tempFrac > 0.65 ? 'rgba(56, 189, 248, 0.56)' : 'rgba(14, 165, 233, 0.52)';
  const botTint = tempFrac > 0.65 ? 'rgba(2, 132, 199, 0.78)' : 'rgba(3, 105, 161, 0.78)';
  drawTankLiquid(ctx, x, liquidTop, x + width, base, topTint, botTint, '#7dd3fc', { time: state.t, meniscusRy: 6.5 });

  if (state.mode === 'exchange') {
    const mat = MATERIALS[state.material];
    const side = Math.min(82, 38 + 38 * Math.cbrt(state.massB));
    const bx = x + 62;
    const by = liquidTop + 18;
    const mHeat = Math.max(0, Math.min(1, ((data.metalTemp ?? 20) - 45) / 55));
    if (mHeat > 0.1) drawHeatAura(ctx, bx + side * 0.5, by + 24, side * 0.9, mHeat * 0.75);
    if (mat.sample) {
      drawMaterialSample(ctx, bx + side * 0.5, by + 24, side * 0.74, mat.sample, false);
    } else {
      const cu = vertical(ctx, by, 48, [[0, '#fed7aa'], [0.35, '#d97745'], [1, '#7c2d12']]);
      paint(ctx, bx, by, side, 48, 7, cu, '#451a03', 1.35);
      paint(ctx, bx + 5, by + 3, side - 10, 6, 3, 'rgba(255, 255, 255, 0.30)');
    }
    sensorProbe(ctx, bx + side * 0.35, y - 14, by + 24, hotOrange);
  }

  if (state.mode === 'ice' && data.ice > 0) {
    const side = 46 * Math.cbrt(data.ice / 0.15);
    for (let i = 0; i < 3; i++) {
      const bob = Math.sin(state.t * 1.4 + i * 2.1) * 1.6;
      ctx.save();
      ctx.translate(x + 68 + i * 52, liquidTop - side * 0.14 + (i % 2) * 7 + bob);
      ctx.rotate((1 - i) * 0.22);
      if (side > 9) drawMaterialSample(ctx, 0, 0, side, 'ice', false);
      else paint(ctx, -side / 2, -side / 2, side, side, 2, '#e0f2fe', '#ffffff');
      ctx.restore();
    }
  }

  if (state.mode === 'heating') {
    const coilX = x + 46;
    const coilY = base - 18;
    const coil = [[coilX, y + 1], [coilX, coilY - 10]];
    for (let i = 0; i <= 72; i++) {
      const u = i / 72;
      coil.push([coilX + 8 + (width - 118) * u, coilY + 6.2 * Math.sin(12 * Math.PI * u)]);
    }
    ctx.save();
    if (!endOfHeating) {
      const brightness = Math.min(1, data.transfer / 1800);
      drawHeatAura(ctx, x + width * 0.44, coilY, 68, 0.35 + brightness * 0.65);
      ctx.shadowColor = `rgba(249, 115, 22, ${(0.88 * brightness).toFixed(3)})`;
      ctx.shadowBlur = 16;
    }
    cable(ctx, '#1e293b', 10.5, coil);
    cable(ctx, endOfHeating ? '#94a3b8' : '#ea580c', 5.8, coil);
    ctx.shadowBlur = 0;
    cable(ctx, endOfHeating ? '#e2e8f0' : '#fef08a', 1.6, coil.map(([px, py]) => [px - 0.8, py - 1.4]));
    ctx.restore();

    // Nucleation & rising boiling bubbles
    const bubbleCount = data.boiling ? 16 : (!endOfHeating && data.waterTemp > 55 ? 7 : 0);
    for (let i = 0; i < bubbleCount; i++) {
      const speed = data.boiling ? (0.85 + 0.14 * (i % 3)) : 0.38;
      const phase = (state.t * speed + i / Math.max(1, bubbleCount)) % 1;
      const r = (data.boiling ? 2.4 : 1.6) + (i % 3) * 1.15;
      const bx = coilX + 10 + ((i * 37) % Math.max(20, width - 126)) + Math.sin(phase * 8 + i) * 3;
      const by = base - 10 - phase * Math.max(8, base - liquidTop - 12);
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.28)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.76)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  sensorProbe(ctx, x + width - 54, y - 18, (liquidTop + base) * 0.5, liquidBlue);
  ctx.restore();

  // Integrated live capillary glass thermometer tucked along left beaker interior wall
  const thermX = state.mode === 'heating' ? x + 24 : x + 28;
  drawMiniThermometer(ctx, thermX, y + 18, height - 36, data.waterTemp, 0, 105, dark);

  // Outer borosilicate wall outline & flared rim lip
  const wallStroke = dark ? 'rgba(226, 232, 240, 0.80)' : 'rgba(30, 41, 59, 0.78)';
  ctx.strokeStyle = wallStroke;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, [4, 4, 20, 20]);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(x + width * 0.5, y + 2, width * 0.5 + 6, 10, 0, 0, Math.PI * 2);
  ctx.strokeStyle = dark ? 'rgba(203, 213, 225, 0.85)' : 'rgba(51, 65, 85, 0.78)';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x + width * 0.5, y + 1, width * 0.5 + 4, 8.2, 0, 0.14, Math.PI - 0.14);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.80)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Top probe connector caps
  paint(ctx, x + width - 62, y - 16, 16, 22, 5, liquidBlue, '#0f172a', 1.4);
  if (state.mode === 'exchange') {
    const side = Math.min(82, 38 + 38 * Math.cbrt(state.massB));
    paint(ctx, x + 62 + side * 0.35 - 8, y - 14, 16, 20, 5, hotOrange, '#0f172a', 1.4);
  }
  if (state.mode === 'heating') paint(ctx, x + 38, y - 9, 16, 15, 4, '#ea580c', '#451a03', 1.3);

  // Vertical glass specular glare stripes
  const glint = ctx.createLinearGradient(x + 6, 0, x + 28, 0);
  glint.addColorStop(0, 'rgba(255, 255, 255, 0)');
  glint.addColorStop(0.35, 'rgba(255, 255, 255, 0.38)');
  glint.addColorStop(1, 'rgba(255, 255, 255, 0)');
  paint(ctx, x + 6, y + 20, 22, height - 46, 5, glint);

  // Volumetric mL graduation marks on right wall
  for (let i = 0; i < 9; i++) {
    const gy = y + 28 + (i * (height - 60)) / 8;
    const major = i % 2 === 0;
    cable(ctx, dark ? 'rgba(226, 232, 240, 0.65)' : 'rgba(15, 23, 42, 0.52)', major ? 1.4 : 0.9, [
      [x + width - 10, gy], [x + width - (major ? 30 : 20), gy],
    ]);
  }
}

function routeSignal(ctx, color, points) {
  cable(ctx, 'rgba(15, 23, 42, 0.25)', 10.5, points.map(([px, py]) => [px, py + 2.5]));
  cable(ctx, '#0f172a', 8, points);
  cable(ctx, color, 3.2, points);
}

export function renderHeatCanvas(ctx, w, h, state, pal, dt = 0) {
  const dark = !pal.light;
  const data = readHeat(state);
  drawApparatusBench(ctx, w, h, pal, 'heat');
  const portrait = w < h;
  const y = portrait ? 112 : 134;
  const x = portrait ? 128 : 114;
  const width = portrait ? 264 : 292;
  const height = portrait ? 248 : 246;
  const instrumentW = portrait ? 208 : 292;
  const water = portrait ? [44, 412] : [502, 120];
  const auxiliary = portrait ? [268, 412] : [502, 262];
  const waterX = x + width - 54;
  const detachedProbe = portrait
    ? [[waterX, y - 10], [waterX, y - 29], [96, y - 29], [66, y + 8], [66, water[1] + 16]]
    : [[waterX, y - 10], [waterX, y - 34], [454, y - 34], [504, water[1] + 54]];

  ctx.save();
  // Active experiment title chip at top-left
  drawPillBadge(ctx, SETUPS[state.mode].title, portrait ? 30 : 34, 42, {
    dark,
    color: '#f97316',
    size: 13,
    weight: 700,
    padX: 11,
    padY: 4.5,
    align: 'left',
    rich: false,
  });

  routeSignal(ctx, '#38bdf8', detachedProbe);
  if (state.mode === 'heating' || state.mode === 'exchange') {
    const side = Math.min(82, 38 + 38 * Math.cbrt(state.massB));
    const auxX = state.mode === 'heating' ? x + 46 : x + 62 + side * 0.35;
    const route = portrait
      ? [[auxX, y - 3], [auxX, y - 50], [420, y - 50], [454, y - 8], [454, auxiliary[1] + 16]]
      : [[auxX, y - 3], [auxX, y - 52], [434, y - 52], [504, auxiliary[1] + 66]];
    routeSignal(ctx, '#fb923c', route);
  }

  drawVessel(ctx, state, data, x, y, width, height, dark);
  device(ctx, ...water, instrumentW, 'Su sıcaklığı', `${data.waterTemp.toFixed(1)} °C`, liquidBlue,
    `${(data.waterMass * 1000).toFixed(0)} g sıvı su`, dark);
  const secondary = {
    heating: ['Isıtıcı', `${data.transfer.toFixed(0)} W`, data.transfer === 0 ? 'Isıtıcı kapandı' : dt === 0 ? 'Güç ayarı' : data.boiling ? 'Kaynama sürüyor' : 'Su ısınıyor'],
    exchange: [MATERIALS[state.material].name, `${(data.metalTemp ?? 0).toFixed(1)} °C`, 'Metal sıcaklığı'],
    ice: ['Kalan buz', `${((data.ice ?? 0) * 1000).toFixed(1)} g`, 'Katı faz · 0 °C'],
    cooling: ['Ortam', `${state.tempB.toFixed(1)} °C`, 'Sabit ortam sıcaklığı'],
  }[state.mode];
  device(ctx, ...auxiliary, instrumentW, secondary[0], secondary[1], state.mode === 'ice' ? liquidBlue : hotOrange, secondary[2], dark);

  // Clean bottom model note caption
  const noteY = portrait ? h - 38 : h - 46;
  ctx.font = `500 ${portrait ? 13.5 : 13.5}px ${FONT_SANS}`;
  ctx.fillStyle = pal.textMuted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(heatModelNote(state), w * 0.5, noteY, w - 68);
  ctx.restore();
}
