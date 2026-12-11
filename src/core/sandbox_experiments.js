import { CONST, clamp, fmt, wavelengthToColor } from './math.js';
import { drawApparatusBench, drawMeter, drawRadiationSource, drawVacuumTube, drawFurnaceAperture } from './sandbox_apparatus.js';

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
    ['wien', 'Siyah cisim tayfı']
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
  return { id, type, x, y, wavelength: 365, intensity: 80, metal: 'sodium', voltage: 0, temperature: 4200, ...values };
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
  if (preset === 'wien') state.elements = [make('furnace', 450, 270, { temperature: 5800 })];
  else if (preset === 'metals') state.elements = [
    make('source', 185, 180, { wavelength: 300 }), make('tube', 665, 180),
    make('source', 185, 360, { wavelength: 300 }), make('tube', 665, 360, { metal: 'zinc' })
  ];
  else state.elements = [
    make('source', 175, 258, { wavelength: ['stopping', 'flux'].includes(preset) ? 315 : 550, intensity: preset === 'flux' ? 50 : 80 }),
    make('tube', 655, 258, { voltage: preset === 'stopping' ? -1.2 : 0 })
  ];
  state.selectedId = state.elements[0].id;
}

function panel(ctx, x, y, w, h, fill, line = '#3c586c', radius = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function instrumentText(ctx, text, x, y, color, size = 15, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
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
  ctx.bezierCurveTo(x1 + 18, y1, x2 - 16, y2, x2 + 5, y2);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#10212a';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
}

export function renderGas(ctx, w, h, state, pal) {
  drawApparatusBench(ctx, w, h, pal, 'gas');
  const g = gasGeometry(state.volume);
  const { left, right, top, bottom, pistonX } = g;
  const pressure = gasPressure(state.volume, state.temperature, state.amount);
  ctx.save();
  ctx.shadowColor = '#000a';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 8;
  panel(ctx, left - 33, top - 27, right - left + 61, bottom - top + 57, '#14252e', '#14252e', 25);
  ctx.restore();
  const metal = ctx.createLinearGradient(0, top, 0, bottom);
  metal.addColorStop(0, '#d7e3e3');
  metal.addColorStop(.07, '#89a0a7');
  metal.addColorStop(.13, '#4a6879');
  metal.addColorStop(.57, '#6e8d9a');
  metal.addColorStop(.86, '#334d5e');
  metal.addColorStop(1, '#a9bdc0');
  panel(ctx, left - 30, top - 26, right - left + 54, bottom - top + 52, metal, '#91aebe', 24);
  panel(ctx, left - 3, top - 4, right - left + 8, bottom - top + 8, '#142f3c', '#d4e4e185', 12);
  panel(ctx, left, top, right - left, bottom - top, '#102731', '#537483', 9);
  for(const x of [left-12,right+9]) for(const y of [top-10, (top+bottom)/2,bottom+10]) {
    ctx.fillStyle='#becbcc';ctx.strokeStyle='#304654';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.arc(x,y,5.2,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-2.8,y+1.8);ctx.lineTo(x+2.8,y-1.8);ctx.stroke();
  }
  const glow = ctx.createLinearGradient(left, top, pistonX, bottom);
  glow.addColorStop(0, '#396474');
  glow.addColorStop(.31, '#244959');
  glow.addColorStop(.79, '#173744');
  glow.addColorStop(1, '#143341');
  ctx.fillStyle = glow;
  ctx.fillRect(left + 1, top + 2, pistonX - left, bottom - top - 4);
  const shaftY = (top + bottom) / 2;
  const shaft = ctx.createLinearGradient(0, shaftY - 8, 0, shaftY + 9);
  shaft.addColorStop(0, '#485762');
  shaft.addColorStop(.22, '#d4e5e8');
  shaft.addColorStop(.42, '#a5b6bd');
  shaft.addColorStop(.81, '#697e8c');
  shaft.addColorStop(1, '#283e4d');
  ctx.fillStyle = shaft;
  ctx.fillRect(pistonX + 18, shaftY - 8, right - pistonX - 10, 17);
  panel(ctx, right - 3, shaftY - 17, 16, 34, '#354958', '#829aa7', 4);
  panel(ctx, pistonX, top + 3, 22, bottom - top - 6, '#08171d', '#27434b', 6);
  const piston = ctx.createLinearGradient(pistonX, 0, pistonX + 20, 0);
  piston.addColorStop(0, '#7895a0');
  piston.addColorStop(.12, '#d7e5e3');
  piston.addColorStop(.27, '#a1b5ba');
  piston.addColorStop(.78, '#617782');
  piston.addColorStop(1, '#b8c8c8');
  panel(ctx, pistonX + 1, top + 9, 19, bottom - top - 18, piston, '#7799a7', 3);
  panel(ctx, pistonX + 2, shaftY - 17, 18, 34, '#c18c56', '#ffdb9a', 3);
  for (let y = shaftY - 9; y <= shaftY + 10; y += 6) {
    ctx.strokeStyle = '#432d20b0'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pistonX + 5, y); ctx.lineTo(pistonX + 17, y); ctx.stroke();
  }
  const reflection = ctx.createLinearGradient(0, top, 0, bottom);
  reflection.addColorStop(0, '#e1f5fa5b');
  reflection.addColorStop(.18, '#d7f6ff09');
  reflection.addColorStop(.72, '#d7f6ff00');
  reflection.addColorStop(1, '#a9d8e751');
  panel(ctx, left + 1, top + 1, right - left - 2, bottom - top - 2, reflection, '#adc7d457', 8);
  const railY = bottom + 32;
  panel(ctx, left, railY, right - left, 25, '#182c36', '#6d8792', 3);
  ctx.strokeStyle = '#a8bec1';ctx.lineWidth=1;
  ctx.beginPath();
  for(let v=3;v<=30;v+=1) {
    const x=gasGeometry(v).pistonX;
    ctx.moveTo(x,railY + 2);ctx.lineTo(x,railY + (v%5===0?12:6));
  }
  ctx.stroke();
  for(let v=5;v<=30;v+=5) instrumentText(ctx, String(v), gasGeometry(v).pistonX, railY+21, '#c9dbdc', 8, 'center');
  instrumentText(ctx, 'L', right-10, railY+20, '#c9dbdc', 10, 'center');
  ctx.strokeStyle = '#ffcf85'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(pistonX, railY - 5); ctx.lineTo(pistonX, railY + 10); ctx.stroke();
  instrumentText(ctx, `${fmt(state.volume, 1)} L`, pistonX, bottom + 80, pal.text, 18, 'center');

  if (state.molecules) {
    const travel = state.t * Math.sqrt(state.temperature / 300);
    const ping = (phase, distance, span) => {
      const u = phase + distance / (2 * span);
      return (1 - Math.abs(2 * (u - Math.floor(u)) - 1)) * span;
    };
    const spanX = pistonX - left - 27;
    const spanY = bottom - top - 16;

    for (let i = 0; i < Math.max(2, Math.round(state.amount * 55)); i++) {
      const x = left + 8 + ping(i * 0.618, travel * (44 + (i % 9) * 9.6), spanX);
      const y = top + 8 + ping(i * 0.377, -travel * (37 + (i % 4) * 14), spanY);
      ctx.fillStyle = '#72c9d1';
      ctx.beginPath(); ctx.arc(x, y, 2.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ddfff0';
      ctx.beginPath(); ctx.arc(x-.65, y-.7, 1.15, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (state.sensor) {
    drawSensorLead(ctx, 176, 192, 191, 169, '#91c5bb');
    drawMeter(ctx, 41, 154, 135, 73, 'Manometre', `${fmt(pressure, 2)} kPa`, '#9de8d4');
  }
  if (state.thermometer) {
    drawSensorLead(ctx, 176, 287, 191, 304, '#d5a972');
    drawMeter(ctx, 41, 249, 135, 73, 'Termometre', `${state.temperature} K`, '#ffd49d');
  }
  instrumentText(ctx, 'PV = nRT', left, 70, pal.text, 24);
  if (state.molecules) instrumentText(ctx, 'Tanecik hareketi temsili', right, 69, pal.textMuted, 14, 'right');
}

export function renderQuantum(ctx, w, h, state, pal) {
  drawApparatusBench(ctx, w, h, pal, 'quantum');
  const { links } = linkedTubes(state);
  for (const { source, tube } of links) {
    if (!source.intensity) continue;
    ctx.save();
    ctx.strokeStyle = source.wavelength < 380 ? '#c18cff' : source.wavelength > 750 ? '#b44742' : wavelengthToColor(source.wavelength);
    ctx.globalAlpha = source.intensity / 100;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(source.x + 38, source.y);
    ctx.lineTo(tube ? tube.x - 62 : w, source.y);
    ctx.stroke();
    ctx.restore();
  }
  for (const item of state.elements) {
    const { x, y } = item;
    const line = item.id === state.selectedId ? '#80e3ef' : '#597a8d';
    if (item.type === 'source') {
      const beam = item.wavelength < 380 ? '#c18cff' : item.wavelength > 750 ? '#b44742' : wavelengthToColor(item.wavelength);
      drawRadiationSource(ctx, x, y, item.intensity ? beam : null, item.id === state.selectedId);
      instrumentText(ctx, `${item.wavelength} nm`, x, y+52, pal.text, 15, 'center');
    } else if (item.type === 'tube') {
      const sources = links.filter(l => l.tube === item).map(l => l.source);
      const { current, maxEnergy } = photoelectricSignal(item, sources);
      drawVacuumTube(ctx, x, y, item.id === state.selectedId);
      if (maxEnergy > 0) {
        ctx.fillStyle = '#77eaff';
        for(const source of sources) {
          const available=CONST.hc_eVnm/source.wavelength-CATHODES[item.metal][1];
          if(available<=0 || source.intensity===0)continue;
          const count=Math.max(1,Math.round(source.intensity/16));
          for(let i=0;i<count;i++) {
            const u=(state.t*0.8+i/count)%1;
            const e=available*(i+0.5)/count;
            const finalEnergy=e+item.voltage;
            let fraction;
            if(finalEnergy<=0) fraction=4*u*(1-u)*e/-item.voltage;
            else {
              const start=Math.sqrt(e), end=Math.sqrt(finalEnergy);
              fraction=(2*start*u+(end-start)*u*u)/(start+end);
            }
            ctx.beginPath();ctx.arc(x-52+fraction*104,y+((i%5)-2)*6,2.6,0,Math.PI*2);ctx.fill();
          }
        }
      }
      instrumentText(ctx, `${CATHODES[item.metal][0]} · ${fmt(current, 2)} mA`, x, y + 72, pal.text, 16, 'center');
    } else {
      const { peakNm: peak } = blackbodyReading(item.temperature);
      const body = ctx.createLinearGradient(0, y - 86, 0, y + 86);
      body.addColorStop(0, '#8298a4');
      body.addColorStop(.09, '#425a69');
      body.addColorStop(.86, '#192c39');
      body.addColorStop(1, '#3d5362');
      ctx.save();
      ctx.shadowColor = '#0009'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 7;
      panel(ctx, x-162, y-86, 324, 172, body, line, 12);
      ctx.restore();
      panel(ctx, x-53, y-64, 207, 138, '#0d2028', '#7f9ba5', 5);
      drawFurnaceAperture(ctx, x-105, y, item.temperature);
      ctx.strokeStyle='#6b8ca5'; ctx.beginPath(); ctx.moveTo(x-45,y-53); ctx.lineTo(x-45,y+51); ctx.lineTo(x+143,y+51); ctx.stroke();
      const maxNm = 4000;
      const xFor = n => x-45+(n-200)/(maxNm-200)*188;
      const yFor = n => y+51-82*relativeBlackbodySpectrum(n,peak);
      instrumentText(ctx,'Bağıl tayf',x-40,y-42,'#acc7d7',12);
      instrumentText(ctx,'200',x-45,y+65,'#acc7d7',10);
      instrumentText(ctx,`${maxNm} nm`,x+143,y+65,'#acc7d7',10,'right');
      ctx.strokeStyle='#5eead4'; ctx.lineWidth=2.3; ctx.beginPath();
      for(let i=0;i<=130;i++) {
        const n=200+i/130*(maxNm-200);
        ctx[i?'lineTo':'moveTo'](xFor(n),yFor(n));
      }
      ctx.stroke();
      ctx.fillStyle='#ffca72'; ctx.beginPath(); ctx.arc(xFor(peak),yFor(peak),4,0,Math.PI*2); ctx.fill();
      instrumentText(ctx,`${item.temperature} K · Tepe ${fmt(peak,0)} nm`,x-81,y+85,'#d4e6f1',15);
    }
  }
  if (links.some(link => !link.tube && link.source.intensity > 0)) {
    instrumentText(ctx, 'Kaynağı katotla aynı hizaya getir.', 36, 55, pal.textMuted);
  }
}
