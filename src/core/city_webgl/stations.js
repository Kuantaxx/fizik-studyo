import { turbineKW } from './grid.js';
const radians = (x) => (x * Math.PI) / 180;
const topics = {
  park: ['FİZ.10.2.4', 'Hareket', 'Yüksekliği dört katına çıkarırsan tabandaki sürat iki katına çıkar.'],
  race: [
    'FİZ.11.1.6',
    'Hareket',
    'Başlangıç sürati iki katına çıktığında frenlerin dört kat enerji dağıtması gerekir.'
  ],
  air: [
    'FİZ.9.3.7-kanat',
    'Akışkanlar',
    'Aynı kanat için hava süratini iki katına çıkar. Kaldırma kuvveti kaç kat artar?'
  ],
  port: [
    'FİZ.9.3.5',
    'Akışkanlar',
    'Tekne kendi ağırlığı kadar su taşırır. Daha yoğun sıvıda aynı kütle daha az hacim kaplar.'
  ],
  bridge: [
    'FİZ.12.1.2',
    'Hareket',
    'İki halatın düşey bileşenleri yükü dengeler. Yataya yaklaştıkça gerilme artar.'
  ],
  sport: [
    'FİZ.11.1.3-egik',
    'Hareket',
    '30° ve 60° atışlarını karşılaştır. Menzilleri eşit olsa da uçuş süreleri farklıdır.'
  ],
  scope: [
    'FİZ.11.3.10-zengin',
    'Dalga ve optik',
    'Aynı objektifte daha kısa odaklı göz merceği daha büyük görüntü verir.'
  ],
  grid: ['FİZ.10.3.4-lamba', 'Enerji', 'Gerilimi sabit tut. Direnci artırınca akım ve güç nasıl değişiyor?'],
  dam: [
    'FİZ.9.3.2',
    'Akışkanlar',
    'Derinlik ikiye katlanınca üzerindeki sıvı sütununun ağırlığı da ikiye katlanır.'
  ],
  hospital: [
    'FİZ.10.4.4-ortam',
    'Dalga ve optik',
    'Yankı hem gidiş hem dönüş süresini içerir. Tek yönlü yolun süresini bul.'
  ],
  sound: [
    'FİZ.10.4.6-ses',
    'Dalga ve optik',
    'Aynı ortamda bir saniyeye daha fazla titreşim sığarsa iki tepe arasındaki mesafe kısalır.'
  ],
  quantum: [
    'FİZ.12.4.2',
    'Dalga ve optik',
    'Kısa dalga boyu yüksek frekans demektir. Hangi renk foton daha fazla enerji taşır?'
  ],
  quake: [
    'FİZ.10.4.7',
    'Hareket',
    'Daha rijit bir yapı aynı yer değiştirmede daha büyük geri çağırıcı kuvvet üretir.'
  ],
  rocket: [
    'FİZ.12.1.4-zengin',
    'Hareket',
    'Kalkışta itkinin önce ağırlığı yenmesi gerekir. Kalan kuvvet kütleyi ivmelendirir.'
  ],
  wind_power: [
    'FİZ.10.2.5',
    'Enerji',
    'Rüzgâr hızlandığında hem geçen hava kütlesi hem de birim kütlenin enerjisi artar.'
  ],
  wave_resonance: [
    'FİZ.10.4.5',
    'Dalga ve optik',
    'Bir saniyede üretilen dalga sayısı artarken aynı mesafeye daha çok dalga sığar.'
  ]
};
const controls = {
  port: ['Sıvı yoğunluğu', 'kg/m³', 800, 1300, 25, 1000],
  bridge: ['Yük kütlesi', 'kg', 20, 200, 10, 100],
  quantum: ['Foton sayısı', 'adet', 1, 10, 1, 1],
  wave_resonance: ['Yayılma sürati', 'm/s', 5, 20, 0.5, 13.5],
  sport: ['Atış açısı', '°', 20, 70, 5, 45],
  grid: ['Direnç', 'Ω', 10, 100, 5, 20],
  scope: ['Göz merceği odağı', 'mm', 10, 50, 5, 20],
  dam: ['Sıvı yoğunluğu', 'kg/m³', 800, 1300, 25, 1000],
  hospital: ['Ses sürati', 'm/s', 1400, 1600, 10, 1540],
  quake: ['Kat kütlesi', 'kg', 500, 2000, 100, 1000],
  rocket: ['Kalkış kütlesi', 'kg', 750, 1200, 50, 1000]
};
function metadata(id) {
  const [simCode, topic, hint] = topics[id];
  const [label, unit, min, max, step, initial] = controls[id] || [];
  return {
    simCode,
    code: simCode.split('-')[0],
    grade: Number(simCode.split('.')[1]),
    topic,
    hint,
    secondary: label ? { label, unit, min, max, step, initial } : null
  };
}
const rows = [
  [
    'park',
    'Lunapark',
    'Yükseklik',
    'm',
    1,
    20,
    1,
    8,
    'm/s',
    'Sürtünmesiz rayda durgun araç tabanda hangi sürate ulaşır?',
    'v = √(2gh)',
    (x, s) => Math.sqrt(2 * s.gravity * x)
  ],
  [
    'race',
    'Yarış pisti',
    'Sürat',
    'm/s',
    2,
    30,
    1,
    14,
    'm',
    'Yatay pistte fren mesafesini bul. Tepki süresi hariç.',
    'd = v²/(2μg)',
    (x, s) => (x * x) / (2 * s.friction * s.gravity)
  ],
  [
    'air',
    'Havalimanı',
    'Hava sürati',
    'm/s',
    5,
    50,
    1,
    20,
    'N',
    '10 m² kanat ve 0,8 kaldırma katsayısı için kuvveti bul.',
    'L = ½ρv²SC',
    (x, s) => 4 * s.density * x * x
  ],
  [
    'port',
    'Liman',
    'Toplam kütle',
    'kg',
    100,
    2000,
    50,
    600,
    'm³',
    'Yüzen teknenin taşırdığı sıvının hacmi nedir?',
    'V = m / ρ',
    (x, s) => x / (s?.secondary ?? 1000)
  ],
  [
    'bridge',
    'Asma köprü',
    'Halat açısı',
    '°',
    10,
    80,
    5,
    30,
    'N',
    'Yükü taşıyan iki simetrik halatın yatayla açısını değiştir. Tek halatın gerilmesi nedir?',
    'T = mg / (2 sin θ)',
    (x, s) => (s.gravity * (s.secondary ?? 100)) / (2 * Math.sin(radians(x)))
  ],
  [
    'sport',
    'Spor alanı',
    'Atış sürati',
    'm/s',
    2,
    16,
    1,
    8,
    'm',
    'Eğik atılan top aynı yüksekliğe döndüğünde menzili nedir? Hava direncini ihmal et.',
    'R = v² sin(2θ) / g',
    (x, s) => (x * x * Math.sin(2 * radians(s.secondary ?? 45))) / s.gravity
  ],
  [
    'scope',
    'Gözlemevi',
    'Objektif odağı',
    'mm',
    100,
    1200,
    50,
    500,
    'kat',
    'Teleskobun açısal büyütmesinin büyüklüğünü hesapla.',
    'M = fₒ / fₑ',
    (x, s) => x / (s?.secondary ?? 20)
  ],
  [
    'grid',
    'Dağıtım merkezi',
    'Gerilim',
    'V',
    10,
    240,
    10,
    120,
    'W',
    'Dirençte harcanan güç nedir?',
    'P = U²/R',
    (x, s) => (x * x) / (s?.secondary ?? 20)
  ],
  [
    'dam',
    'Baraj',
    'Derinlik',
    'm',
    1,
    30,
    1,
    10,
    'kPa',
    'Sıvının oluşturduğu gösterge basıncını hesapla.',
    'p = ρgh / 1000 (kPa)',
    (x, s) => (x * s.gravity * (s.secondary ?? 1000)) / 1000
  ],
  [
    'hospital',
    'Hastane',
    'Yankı süresi',
    'µs',
    10,
    200,
    10,
    80,
    'mm',
    'Yansıtıcı dokunun derinliği nedir?',
    'd = vt/2',
    (x, s) => ((s?.secondary ?? 1540) * x) / 2000
  ],
  [
    'sound',
    'Konser salonu',
    'Frekans',
    'Hz',
    100,
    1000,
    10,
    440,
    'm',
    'Havadaki sesin dalga boyunu bul.',
    'λ ≈ (331 + 0,6T)/f',
    (x, s) => (331 + 0.6 * s.temp) / x
  ],
  [
    'quantum',
    'Kuantum merkezi',
    'Dalga boyu',
    'nm',
    400,
    700,
    10,
    500,
    'eV',
    'Aynı dalga boyundaki fotonların toplam enerjisi nedir?',
    'E ≈ N × 1240/λ (λ nm, E eV)',
    (x, s) => (1240 * (s?.secondary ?? 1)) / x
  ],
  [
    'quake',
    'Deprem merkezi',
    'Kat rijitliği',
    'kN/m',
    10,
    200,
    10,
    40,
    's',
    'Tek katın doğal periyodunu bul.',
    'T = 2π√(m/k)',
    (x, s) => 2 * Math.PI * Math.sqrt((s?.secondary ?? 1000) / (x * 1000))
  ],
  [
    'rocket',
    'Uzay üssü',
    'İtki',
    'kN',
    12,
    40,
    1,
    20,
    'm/s²',
    'Roketin ilk net ivmesini bul.',
    'a = F/m − g',
    (x, s) => (x * 1000) / (s.secondary ?? 1000) - s.gravity
  ],
  [
    'wind_power',
    'Rüzgâr parkı',
    'Rüzgâr',
    'm/s',
    0,
    25,
    0.5,
    5,
    'kW',
    'Bir türbinin model gücünü bul.',
    '3 ≤ v < 22 m/s için P = min(2400, 4,6 (ρ/1,225) v³) kW. Diğer hızlarda P = 0.',
    (x, s) => turbineKW(x, s.density)
  ],
  [
    'wave_resonance',
    'Dalga tankı',
    'Frekans',
    'Hz',
    0.7,
    2,
    0.1,
    1,
    'm',
    'Sabit yayılma süratinde dalga boyunu hesapla.',
    'λ = v / f',
    (x, s) => (s?.secondary ?? 13.5) / x
  ]
];
// Compare adjacent settings even at the end of a slider or on a power plateau.
export function stationComparison(s, x, settings) {
  const from = Math.min(x, s.high - s.step);
  const to = from + s.step;
  return { from, to, direction: Math.sign(s.solve(to, settings) - s.solve(from, settings)) };
}
export const stations = rows.map(
  ([id, name, parameter, unit, low, high, step, initial, output, question, formula, solve], i) => ({
    id,
    ...metadata(id),
    name,
    parameter,
    unit,
    low,
    high,
    step,
    initial,
    output,
    question,
    formula,
    solve,
    x: i % 2 ? 239 : 202,
    z: -154 + 40 * Math.floor(i / 2)
  })
);
