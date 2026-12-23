import { brakingDistance, solveMovingProjectile, solveCompoundOptic, wavelength } from '../math.js';
import { stationSite } from './district_layout.js';
import { turbineKW } from './grid.js';
import { registerFieldStrings, t } from './field_i18n.js';

registerFieldStrings({
  'station.unit.times': ['kat', '×'],
  'station.unit.count': ['adet', 'photons'],
  'station.topic.motion': ['Hareket', 'Motion'],
  'station.topic.fluids': ['Akışkanlar', 'Fluids'],
  'station.topic.waves': ['Dalga ve optik', 'Waves and optics'],
  'station.topic.energy': ['Enerji', 'Energy'],
  'station.park.name': ['Lunapark', 'Amusement park'],
  'station.park.parameter': ['Yükseklik', 'Height'],
  'station.park.question': [
    'Sürtünmesiz rayda durgun araç tabanda hangi sürate ulaşır?',
    'A car starts at rest on a frictionless track. What speed does it reach at the bottom?'
  ],
  'station.park.hint': [
    'Yüksekliği dört katına çıkarırsan tabandaki sürat iki katına çıkar.',
    'Quadrupling the height doubles the speed at the bottom.'
  ],
  'station.race.name': ['Yarış pisti', 'Race track'],
  'station.race.parameter': ['Sürat', 'Speed'],
  'station.race.question': [
    'Yatay pistte fren mesafesini bul. Tepki süresi hariç.',
    'Find the braking distance on a level track. Exclude reaction time.'
  ],
  'station.race.hint': [
    'Başlangıç sürati iki katına çıktığında frenlerin dört kat enerji dağıtması gerekir.',
    'Doubling the initial speed means the brakes must dissipate four times as much energy.'
  ],
  'station.air.name': ['Havalimanı', 'Airport'],
  'station.air.parameter': ['Hava sürati', 'Airspeed'],
  'station.air.question': [
    '10 m² kanat ve 0,8 kaldırma katsayısı için kuvveti bul.',
    'Find the lift on a wing with an area of 10 m² and a lift coefficient of 0.8.'
  ],
  'station.air.hint': [
    'Aynı kanat için hava süratini iki katına çıkar. Kaldırma kuvveti kaç kat artar?',
    'Double the airspeed over the same wing. By what factor does the lift increase?'
  ],
  'station.port.name': ['Liman', 'Harbour'],
  'station.port.parameter': ['Toplam kütle', 'Total mass'],
  'station.port.question': [
    'Yüzen teknenin taşırdığı sıvının hacmi nedir?',
    'What volume of liquid does the floating boat displace?'
  ],
  'station.port.hint': [
    'Tekne kendi ağırlığı kadar su taşırır. Deniz suyunu (yaklaşık 1025 kg/m³) tatlı suyla (yaklaşık 1000 kg/m³) karşılaştır.',
    'The displaced water weighs as much as the boat. Compare seawater (about 1025 kg/m³) with fresh water (about 1000 kg/m³).'
  ],
  'station.port.secondary': ['Sıvı yoğunluğu', 'Liquid density'],
  'station.bridge.name': ['Asma köprü', 'Suspension bridge'],
  'station.bridge.parameter': ['Halat açısı', 'Cable angle'],
  'station.bridge.question': [
    'Yükü taşıyan iki simetrik halatın yatayla açısını değiştir. Tek halatın gerilmesi nedir?',
    'Two symmetric cables support a load. Change their angle to the horizontal. What is the tension in each cable?'
  ],
  'station.bridge.hint': [
    'İki halatın düşey bileşenleri yükü dengeler. Yataya yaklaştıkça gerilme artar.',
    'The vertical components of the two tensions balance the weight. Tension increases as the cables approach the horizontal.'
  ],
  'station.bridge.secondary': ['Yük kütlesi', 'Load mass'],
  'station.sport.name': ['Spor alanı', 'Sports field'],
  'station.sport.parameter': ['Atış sürati', 'Launch speed'],
  'station.sport.question': [
    'Eğik atılan top aynı yüksekliğe döndüğünde menzili nedir? Hava direncini ihmal et.',
    'How far does the ball travel horizontally before returning to its launch height? Ignore air resistance.'
  ],
  'station.sport.hint': [
    '30° ve 60° atışlarını karşılaştır. Menzilleri eşit olsa da uçuş süreleri farklıdır.',
    'Compare shots at 30° and 60°. They have equal ranges but different flight times.'
  ],
  'station.sport.secondary': ['Atış açısı', 'Launch angle'],
  'station.scope.name': ['Gözlemevi', 'Observatory'],
  'station.scope.parameter': ['Objektif odağı', 'Objective focal length'],
  'station.scope.question': [
    'Teleskobun açısal büyütmesinin büyüklüğünü hesapla.',
    'Calculate the magnitude of the angular magnification of the telescope.'
  ],
  'station.scope.hint': [
    'Aynı objektifte daha kısa odaklı göz merceği daha büyük görüntü verir.',
    'With the same objective lens, a shorter eyepiece focal length gives greater magnification.'
  ],
  'station.scope.secondary': ['Göz merceği odağı', 'Eyepiece focal length'],
  'station.grid.name': ['Dağıtım merkezi', 'Power substation'],
  'station.grid.parameter': ['Gerilim', 'Voltage'],
  'station.grid.question': ['Dirençte harcanan güç nedir?', 'How much power does the resistor dissipate?'],
  'station.grid.hint': [
    'Gerilimi sabit tut. Direnci artırınca akım ve güç nasıl değişiyor?',
    'Hold the voltage constant. What happens to current and power as you increase resistance?'
  ],
  'station.grid.secondary': ['Direnç', 'Resistance'],
  'station.dam.name': ['Baraj', 'Dam'],
  'station.dam.parameter': ['Derinlik', 'Depth'],
  'station.dam.question': [
    'Sıvının oluşturduğu gösterge basıncını hesapla.',
    'Calculate the gauge pressure due to the liquid.'
  ],
  'station.dam.hint': [
    'Derinlik ikiye katlanınca üzerindeki sıvı sütununun ağırlığı da ikiye katlanır. Bu değer sıvı (gösterge) basıncıdır; mutlak basınç için açık hava basıncı (P₀ ≈ 101,3 kPa) eklenir.',
    'Doubling the depth doubles the weight of the liquid column above the same area. This is gauge pressure; add atmospheric pressure (P₀ ≈ 101.3 kPa) for absolute pressure.'
  ],
  'station.dam.secondary': ['Sıvı yoğunluğu', 'Liquid density'],
  'station.hospital.name': ['Hastane', 'Hospital'],
  'station.hospital.parameter': ['Yankı süresi', 'Echo time'],
  'station.hospital.question': [
    'Yansıtıcı dokunun derinliği nedir?',
    'How deep is the tissue that reflects the sound?'
  ],
  'station.hospital.hint': [
    'Yankı hem gidiş hem dönüş süresini içerir. Tek yönlü yolun süresini bul.',
    'The echo time includes the trip out and back. Find the time for a one-way trip.'
  ],
  'station.hospital.secondary': ['Ses sürati', 'Speed of sound'],
  'station.sound.name': ['Konser salonu', 'Concert hall'],
  'station.sound.parameter': ['Frekans', 'Frequency'],
  'station.sound.question': ['Havadaki sesin dalga boyunu bul.', 'Find the wavelength of sound in air.'],
  'station.sound.hint': [
    'Aynı ortamda bir saniyeye daha fazla titreşim sığarsa iki tepe arasındaki mesafe kısalır.',
    'In the same medium, more oscillations per second mean a shorter distance between crests.'
  ],
  'station.sound.formula': ['λ ≈ (331 + 0,6T)/f', 'λ ≈ (331 + 0.6T)/f'],
  'station.quantum.name': ['Kuantum merkezi', 'Quantum centre'],
  'station.quantum.parameter': ['Dalga boyu', 'Wavelength'],
  'station.quantum.question': [
    'Aynı dalga boyundaki fotonların toplam enerjisi nedir?',
    'What is the total energy of photons that all have this wavelength?'
  ],
  'station.quantum.hint': [
    'Kısa dalga boyu yüksek frekans demektir. Foton sayısını (N) artırmak toplam enerjiyi (ışık şiddetini) artırır, ancak tek bir fotonun enerjisini (hc/λ) değiştirmez.',
    'A shorter wavelength means a higher frequency. Increasing photon count (N) raises total energy (intensity), but never changes the energy of a single photon (hc/λ).'
  ],
  'station.quantum.secondary': ['Foton sayısı', 'Number of photons'],
  'station.quake.name': ['Deprem merkezi', 'Earthquake centre'],
  'station.quake.parameter': ['Kat rijitliği', 'Storey stiffness'],
  'station.quake.question': [
    'Tek katın doğal periyodunu bul.',
    'Find the natural period of a single-storey building.'
  ],
  'station.quake.hint': [
    'Daha rijit bir yapı aynı yer değiştirmede daha büyük geri çağırıcı kuvvet üretir.',
    'For the same displacement, a stiffer structure produces a larger restoring force.'
  ],
  'station.quake.secondary': ['Kat kütlesi', 'Storey mass'],
  'station.rocket.name': ['Uzay üssü', 'Spaceport'],
  'station.rocket.parameter': ['İtki', 'Thrust'],
  'station.rocket.question': [
    'Roketin ilk net ivmesini bul.',
    'Find the initial net acceleration of the rocket.'
  ],
  'station.rocket.hint': [
    'Kalkışta itkinin önce ağırlığı yenmesi gerekir. Kalan kuvvet kütleyi ivmelendirir.',
    'At launch, the thrust must first overcome the weight. The remaining force accelerates the rocket.'
  ],
  'station.rocket.secondary': ['Kalkış kütlesi', 'Launch mass'],
  'station.wind_power.name': ['Rüzgâr parkı', 'Wind farm'],
  'station.wind_power.parameter': ['Rüzgâr', 'Wind speed'],
  'station.wind_power.question': [
    'Bir türbinin model gücünü bul.',
    'What power does the model predict for one turbine?'
  ],
  'station.wind_power.hint': [
    'Rüzgâr hızlandığında hem geçen hava kütlesi hem de birim kütlenin enerjisi artar.',
    'As wind speed rises, both the mass of air flowing through the rotor each second and its energy per unit mass increase.'
  ],
  'station.wind_power.formula': [
    '3 ≤ v < 22 m/s için P = min(2400, 4,6 (ρ/1,225) v³) kW. Diğer hızlarda P = 0.',
    'For 3 ≤ v < 22 m/s, P = min(2400, 4.6 (ρ/1.225) v³) kW. At all other speeds, P = 0.'
  ],
  'station.wave_resonance.name': ['Dalga tankı', 'Wave tank'],
  'station.wave_resonance.parameter': ['Frekans', 'Frequency'],
  'station.wave_resonance.question': [
    'Sabit yayılma süratinde dalga boyunu hesapla.',
    'Calculate the wavelength at a constant wave speed.'
  ],
  'station.wave_resonance.hint': [
    'Bir saniyede üretilen dalga sayısı artarken aynı mesafeye daha çok dalga sığar.',
    'At the same wave speed, a higher frequency fits more waves into the same distance.'
  ],
  'station.wave_resonance.secondary': ['Yayılma sürati', 'Wave speed']
});

const radians = (x) => (x * Math.PI) / 180;
const seawaterDensity = 1025;
const controls = {
  port: ['kg/m³', 800, 1300, 25, seawaterDensity],
  bridge: ['kg', 20, 200, 10, 100],
  sport: ['°', 20, 70, 5, 45],
  scope: ['mm', 10, 50, 5, 20],
  grid: ['Ω', 10, 100, 5, 20],
  dam: ['kg/m³', 800, 1300, 25, 1000],
  hospital: ['m/s', 1400, 1600, 10, 1540],
  quantum: ['adet', 1, 10, 1, 1],
  quake: ['kg', 500, 2000, 100, 1000],
  rocket: ['kg', 750, 1200, 50, 1000],
  wave_resonance: ['m/s', 5, 20, 0.5, 13.5]
};

function secondaryControl(id) {
  if (!controls[id]) return null;
  const [unit, min, max, step, initial] = controls[id];
  return {
    get label() {
      return t('station.' + id + '.secondary');
    },
    get unit() {
      return unit === 'adet' ? t('station.unit.count') : unit;
    },
    min,
    max,
    step,
    initial
  };
}

// id, simulation code, topic, input unit, min, max, step, initial, output unit, formula, solver
const rows = [
  [
    'park',
    'FİZ.10.2.4',
    'motion',
    'm',
    1,
    20,
    1,
    8,
    'm/s',
    'v = √(2gh)',
    (x, s) => Math.sqrt(2 * s.gravity * x)
  ],
  [
    'race',
    'FİZ.10.1.3-fren',
    'motion',
    'm/s',
    2,
    30,
    1,
    14,
    'm',
    'd = v²/(2μg)',
    (x, s) => brakingDistance(x, s.friction * s.gravity)
  ],
  [
    'air',
    'FİZ.9.3.7-kanat',
    'fluids',
    'm/s',
    5,
    50,
    1,
    20,
    'N',
    'L = ½ρv²SC',
    (x, s) => 4 * s.density * x * x
  ],
  [
    'port',
    'FİZ.9.3.5',
    'fluids',
    'kg',
    100,
    2000,
    50,
    600,
    'm³',
    'V = m / ρ',
    (x, s) => x / (s?.secondary ?? seawaterDensity)
  ],
  [
    'bridge',
    'FİZ.9.2.4',
    'motion',
    '°',
    10,
    80,
    5,
    30,
    'N',
    'T = mg / (2 sin θ)',
    (x, s) => (s.gravity * (s.secondary ?? 100)) / (2 * Math.sin(radians(x)))
  ],
  [
    'sport',
    'FİZ.11.1.3-egik',
    'motion',
    'm/s',
    2,
    16,
    1,
    8,
    'm',
    'R = v² sin(2θ) / g',
    (x, s) => solveMovingProjectile(0, x, s.secondary ?? 45, 0, s.gravity).xGround
  ],
  [
    'scope',
    'FİZ.11.3.10-zengin',
    'waves',
    'mm',
    100,
    1200,
    50,
    500,
    'kat',
    'M = fₒ / fₑ',
    (x, s) => solveCompoundOptic('telescope', x / 10, (s?.secondary ?? 20) / 10, 0).magAbs
  ],
  [
    'grid',
    'FİZ.10.3.4-lamba',
    'energy',
    'V',
    10,
    240,
    10,
    120,
    'W',
    'P = U²/R',
    (x, s) => (x * x) / (s?.secondary ?? 20)
  ],
  [
    'dam',
    'FİZ.9.3.2',
    'fluids',
    'm',
    1,
    30,
    1,
    10,
    'kPa',
    'p = ρgh / 1000 (kPa)',
    (x, s) => (x * s.gravity * (s.secondary ?? 1000)) / 1000
  ],
  [
    'hospital',
    'FİZ.12.3.7-zengin',
    'waves',
    'µs',
    10,
    200,
    10,
    80,
    'mm',
    'd = vt/2',
    (x, s) => ((s?.secondary ?? 1540) * x) / 2000
  ],
  [
    'sound',
    'FİZ.10.4.6-ses',
    'waves',
    'Hz',
    100,
    1000,
    10,
    440,
    'm',
    null,
    (x, s) => wavelength(331 + 0.6 * s.temp, x)
  ],
  [
    'quantum',
    'FİZ.12.4.2',
    'waves',
    'nm',
    400,
    700,
    10,
    500,
    'eV',
    'E ≈ N × 1240/λ (λ nm, E eV)',
    (x, s) => (1240 * (s?.secondary ?? 1)) / x
  ],
  [
    'quake',
    'FİZ.10.4.6',
    'motion',
    'kN/m',
    10,
    200,
    10,
    40,
    's',
    'T = 2π√(m/k)',
    (x, s) => 2 * Math.PI * Math.sqrt((s?.secondary ?? 1000) / (x * 1000))
  ],
  [
    'rocket',
    'FİZ.12.1.4-zengin',
    'motion',
    'kN',
    12,
    40,
    1,
    20,
    'm/s²',
    'a = F/m − g',
    (x, s) => (x * 1000) / (s.secondary ?? 1000) - s.gravity
  ],
  ['wind_power', 'FİZ.10.2.5', 'energy', 'm/s', 0, 25, 0.5, 5, 'kW', null, (x, s) => turbineKW(x, s.density)],
  [
    'wave_resonance',
    'FİZ.10.4.2',
    'waves',
    'Hz',
    0.7,
    2,
    0.1,
    1,
    'm',
    'λ = v / f',
    (x, s) => wavelength(s?.secondary ?? 13.5, x)
  ]
];
// Compare adjacent settings even at the end of a slider or on a power plateau.
export function stationComparison(s, x, settings) {
  const from = Math.min(x, s.high - s.step);
  const to = from + s.step;
  return { from, to, direction: Math.sign(s.solve(to, settings) - s.solve(from, settings)) };
}
// Keep the same station objects when changing languages. The 3D scene and
// classroom use these references to identify the active experiment.
export const stations = rows.map(
  ([id, simCode, topic, unit, low, high, step, initial, output, formula, solve]) => ({
    id,
    simCode,
    code: simCode.split('-')[0],
    grade: Number(simCode.split('.')[1]),
    get topic() {
      return t('station.topic.' + topic);
    },
    get name() {
      return t('station.' + id + '.name');
    },
    get parameter() {
      return t('station.' + id + '.parameter');
    },
    get question() {
      return t('station.' + id + '.question');
    },
    get hint() {
      return t('station.' + id + '.hint');
    },
    get formula() {
      return formula ?? t('station.' + id + '.formula');
    },
    get output() {
      return output === 'kat' ? t('station.unit.times') : output;
    },
    secondary: secondaryControl(id),
    unit,
    low,
    high,
    step,
    initial,
    solve,
    ...stationSite(id)
  })
);
