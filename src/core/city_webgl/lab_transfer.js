import { CONST, ROAD_SURFACES } from '../math.js';
import { fieldNumber as fmt, registerFieldStrings, t } from './field_i18n.js';

registerFieldStrings({
  'transfer.park': [
    'Sürtünmesiz rayda, Dünya’da en alt noktadaki sürati ölç.',
    'Measure speed at the bottom of the frictionless track on Earth.'
  ],
  'transfer.race': [
    'Yavaşlama şehirde {field} m/s², laboratuvarda {a} m/s². Yalnız fren mesafesini karşılaştır. Toplam yola tepki mesafesi de eklenir.',
    'Deceleration is {field} m/s² in the city and {a} m/s² in the lab. Compare braking distance only. Total distance includes reaction time.'
  ],
  'transfer.air': [
    'Hava süratini ve yoğunluğunu karşılaştır. Şehir modeli 10 m², bu kanat 12 m² (kaldırma 1,2× olur) ve sonuç kN cinsinden.',
    'Compare air speed and density. The city model uses 10 m² whereas this wing is 12 m² (1.2× lift), reported in kN.'
  ],
  'transfer.port': [
    'Kütleyi yaklaşık 1/{scale} ölçeğine küçülttük. Cismi suya bırak ve yüzerken batan hacmi litre olarak ölç.',
    'Mass is scaled to about 1/{scale}. Place the object in the water and measure displaced volume in litres while floating.'
  ],
  'transfer.bridge': [
    'İki eşit vektör halat doğrultularını gösteriyor. Çizimde 1 N yaklaşık {scale} N kuvveti temsil eder.',
    'Two equal vectors show the cable directions. Each 1 N in this diagram represents about {scale} N.'
  ],
  'transfer.sport': [
    'Aynı yükseklikten atış ve iniş için başlangıç yüksekliği sıfır.',
    'Launch height is zero so the projectile lands at the same elevation.'
  ],
  'transfer.scope': [
    'Odak uzaklıkları milimetreden santimetreye çevrildi. İki odağın oranını incele.',
    'Focal lengths were converted from millimetres to centimetres. Compare their ratio.'
  ],
  'transfer.grid': [
    'Paralel devrede tek lambanın gücünü karşılaştır. Gerilim 1/{u}, direnç 1/{r} ölçeğinde.',
    'Compare the power of one lamp in parallel. Voltage scale is 1/{u} and resistance scale is 1/{r}.'
  ],
  'transfer.dam': [
    'Sonda derinliği 1/{scale} ölçeğinde. Aynı sıvı ve yer çekiminde gösterge basıncı da aynı oranda değişir.',
    'Probe depth uses a 1/{scale} scale. Gauge pressure scales in the same proportion for the same liquid and gravity.'
  ],
  'transfer.hospital': [
    'Hesaplanan derinlik cm olarak aktarıldı. Laboratuvar 1540 m/s ses süratiyle yankı süresini ölçüyor.',
    'Calculated depth was converted to cm. The lab measures echo time at a sound speed of 1540 m/s.'
  ],
  'transfer.sound': [
    'Diyapazon frekansını karşılaştır. Şehirde ses sürati {cityV} m/s (sıcaklığa bağlı), laboratuvarda sabit 343 m/s (20 °C).',
    'Compare tuning fork frequency. Sound speed is {cityV} m/s in the city (temperature-dependent) and fixed at 343 m/s (20 °C) in the lab.'
  ],
  'transfer.quantum': [
    'Seçilen dalga boyunda tek fotonun enerjisini karşılaştır. Işık şiddeti ayrı bir ayardır.',
    'Compare single-photon energy at the selected wavelength. Intensity is a separate control.'
  ],
  'transfer.quake': [
    'Katın doğal frekansı zemine uygulandı. Üç farklı binanın tepkisini karşılaştır.',
    'The floor’s natural frequency drives the ground. Compare the responses of three different buildings.'
  ],
  'transfer.rocket': [
    'Su roketinde ilk itkinin kütleye oranını yaklaşık eşleştirdik. Uçuşta hem itki hem kütle değişir.',
    'Initial thrust per mass was approximately matched on the water rocket. Both thrust and mass change during flight.'
  ],
  'transfer.wind_power': [
    'Tek türbinde hızın etkisini karşılaştır. Burada rotor yarıçapı 25 m, güç sınırı ve fırtına duruşu yok.',
    'Compare speed effects on one turbine. This model uses a 25 m radius with no power cap or storm shutdown.'
  ],
  'transfer.wave_resonance': [
    'Enine dalgada frekans ve yayılma süratinin dalga boyuna etkisini incele.',
    'Explore how frequency and propagation speed affect transverse wavelength.'
  ],
  'transfer.rounded': ['Laboratuvar ayarına uyarlandı', 'Adjusted to lab controls']
});

function mapInputs(s, x, state, info) {
  const second = state.secondary ?? s.secondary?.initial;
  switch (s.id) {
    case 'park':
      return { h0: x, mu: 0 };
    case 'race': {
      const surface = state.weather === 'rain' ? 'wet' : 'dry';
      info.field = fmt(state.gravity * state.friction);
      info.a = fmt(ROAD_SURFACES[surface].decel);
      return { v0: x, surface };
    }
    case 'air':
      return { scene: 'airfoil', vAir: x, rhoAir: state.density };
    case 'port': {
      // Keep a floating body within the tank's 0.5–4 L volume range.
      info.scale = x < 200 ? 200 : x < 500 ? 500 : 1000;
      const grams = (x * 1000) / info.scale;
      const volL = Math.ceil(grams / 350) * 0.5;
      return { suspendMode: 'free', volL, rhoObj: grams / volL, rhoFluid: second };
    }
    case 'bridge':
      info.scale = fmt(s.solve(x, state) / 5);
      return { magA: 5, magB: 5, angA: x, angB: 180 - x, viewMode: 'comp' };
    case 'sport':
      return { v0: x, theta: second, h0: 0, g: state.gravity };
    case 'scope':
      return { inst: 'telescope', f1: x / 10, f2: second / 10 };
    case 'grid':
      info.u = x <= 24 ? 1 : x <= 100 ? 5 : 10;
      info.r = second <= 24 ? 1 : 5;
      return { topology: 'parallel', switchState: 'closed', voltage: x / info.u, lampR: second / info.r };
    case 'dam':
      info.scale = x <= 2 ? 1 : x <= 20 ? 10 : 20;
      return { depth: x / info.scale, density: second, gravity: state.gravity };
    case 'hospital':
      return { depthCm: s.solve(x, state) / 10 };
    case 'sound':
      info.cityV = fmt(331 + 0.6 * (state.temp ?? 20), 1);
      return { expMode: 'timbre', instrument: 'fork', freq1: x };
    case 'quantum':
      return { lambda: x };
    case 'quake':
      return { isolator: 0, fGround: 1 / s.solve(x, state) };
    case 'rocket': {
      // Invert the water lab's initial thrust 2 Cd A Δp for an 8 mm nozzle.
      // Choose a water fill that keeps the pressure in the available range.
      const thrustPerKg = (x * 1000) / second;
      const waterFrac = thrustPerKg < 15 ? 0.65 : 0.4;
      const mass = 0.1 + CONST.rho_water * 0.002 * waterFrac;
      const pressureBar = (thrustPerKg * mass) / (2 * 0.88 * Math.PI * 0.004 ** 2 * 1e5);
      return { pressureBar, nozzleMm: 8, waterFrac, dryMassG: 100 };
    }
    case 'wind_power':
      return { plant: 'wind', resource: x, units: 1 };
    case 'wave_resonance':
      return { waveType: 'transverse', f: x, v: second };
    default:
      throw new RangeError('Unknown field station ' + s.id);
  }
}

function fitControl(c, value) {
  if (c.type === 'select') {
    const exact = c.options.find((o) => String(o.value) === String(value));
    if (exact) return exact.value;
    // The hydrostatics lab exposes discrete liquid densities and gravities.
    if (Number.isFinite(value) && c.options.every((o) => Number.isFinite(Number(o.value)))) {
      return c.options.reduce((a, b) => (Math.abs(b.value - value) < Math.abs(a.value - value) ? b : a))
        .value;
    }
    throw new RangeError('Unknown lab option ' + c.id);
  }
  const stepped = c.min + Math.round((value - c.min) / c.step) * c.step;
  return Math.min(c.max, Math.max(c.min, Number(stepped.toFixed(8))));
}

export function createLabTransfer(s, x, settings, sim) {
  if (sim.code !== s.simCode) throw new RangeError('Lab mismatch for ' + s.id);
  const info = {},
    params = {},
    changes = [];
  const inputs = mapInputs(s, x, settings, info);
  for (const [key, raw] of Object.entries(inputs)) {
    const c = sim.controls.find((item) => item.id === key);
    if (!c || (typeof raw !== 'string' && !Number.isFinite(raw)))
      throw new RangeError('Invalid lab input ' + key);
    const value = fitControl(c, raw);
    params[key] = value;
    if (Math.abs(Number(value) - Number(raw)) > 1e-8)
      changes.push(
        fmt(raw) +
          ' → ' +
          fmt(Number(value)) +
          ' ' +
          (c.unit || { density: 'kg/m³', gravity: 'm/s²' }[key] || c.id)
      );
  }
  const note =
    t('transfer.' + s.id, info) +
    (changes.length ? ' ' + t('transfer.rounded') + ' · ' + changes.join(', ') : '');
  return { params, note, adjusted: changes.length > 0 };
}
