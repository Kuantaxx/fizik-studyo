const designs = {
  olcum: {
    context: '9. sınıf / Akışkanlar',
    headline: 'Derine indikçe ne değişir?',
    description: 'Sondayı suyun içinde aşağı indir. İki kapta aynı derinlikte ölçülen sıvı basıncını karşılaştır.',
    title: 'Sıvı basıncı ve bileşik kaplar',
    code: 'FİZ.9.3.2',
    labels: ['Sol kap', 'Sağ kap'],
    variable: 'Sonda derinliği', range: [0.3, 2.4, 0.05, 1.2],
    unit: 'kPa', variableUnit: 'm', spokenUnit: 'metre',
    precision: 2, measure: depth => [9.81 * depth, 9.81 * depth],
    draw: drawVessels,
  },
  tahta: {
    context: '10. sınıf / Elektrik',
    headline: 'Aynı pil, iki farklı devre.',
    description: 'Gerilimi değiştir. Aynı iki direnç seri ve paralel bağlandığında devrenin çektiği toplam akımı karşılaştır.',
    title: 'Seri ve paralel bağlantı',
    code: 'FİZ.10.3.4-destek',
    labels: ['Seri devre', 'Paralel devre'],
    variable: 'Kaynak gerilimi', range: [2, 18, 1, 12],
    unit: 'A', variableUnit: 'V', spokenUnit: 'volt',
    precision: 2, measure: voltage => [voltage / 10, voltage / 4 + voltage / 6],
    draw: drawCircuits,
  },
  dizin: {
    context: '9–12. sınıf / TYMM',
    headline: 'Sınıfını seç, deneyini aç.',
    description: 'Sınıfına göre konuları ve deneyleri bul. Örnek düzenekte sağ kuvvetin yerini değiştirerek torkları dengele.',
    title: 'Dik kuvvetle tork',
    code: 'FİZ.12.1.1-destek',
    labels: ['Sol tork', 'Sağ tork'],
    variable: 'Sağ kuvvetin uzaklığı', range: [0.5, 3, 0.1, 2],
    unit: 'N·m', variableUnit: 'm', spokenUnit: 'metre',
    precision: 1, measure: distance => [60, 30 * distance],
    draw: drawTorque,
  },
};

const get = id => document.getElementById(id);
const variant = new URLSearchParams(location.search).get('tasarim');
const key = Object.hasOwn(designs, variant) ? variant : 'olcum';
const design = designs[key];
document.querySelector('.site').id = key;
for (const link of document.querySelectorAll('[data-view]')) {
  if (link.dataset.view === key) link.setAttribute('aria-current', 'page');
  else link.removeAttribute('aria-current');
}

get('context').textContent = design.context;
get('headline').textContent = design.headline;
get('description').textContent = design.description;
get('figure-title').textContent = design.title;
get('figure-code').textContent = design.code;
get('label-a').textContent = design.labels[0];
get('label-b').textContent = design.labels[1];
get('variable-label').textContent = design.variable;
get('open-experiment').href = '../../index.html?sim=' + encodeURIComponent(design.code) + '&view=2d';
if (key === 'dizin') {
  const levels = document.querySelector('.levels');
  get('levels-title').textContent = 'Sınıf dizini';
  get('levels-description').textContent = '174 deney';
  document.querySelector('.instrument').before(levels);
}

const slider = get('variable');
[slider.min, slider.max, slider.step, slider.value] = design.range;
const canvas = get('diagram');
const diagramHeight = key === 'tahta' ? 195 : 310;
canvas.width = 1440;
canvas.height = diagramHeight * 2;
const ctx = canvas.getContext('2d');

const format = (value, digits) => value.toLocaleString('tr-TR', {
  minimumFractionDigits: digits, maximumFractionDigits: digits,
});
function update() {
  const value = Number(slider.value);
  const digits = design.range[2] === 1 ? 0 : design.precision;
  get('variable-value').textContent = format(value, digits) + ' ' + design.variableUnit;
  slider.setAttribute('aria-valuetext', format(value, digits) + ' ' + design.spokenUnit);
  const measurements = design.measure(value).map(item => format(item, design.precision));
  for (const [index, id] of ['reading-a', 'reading-b'].entries()) {
    const unit = document.createElement('small');
    unit.textContent = design.unit;
    get(id).replaceChildren(measurements[index] + ' ', unit);
  }
  const difference = Math.round((value - 2) * 100) / 100;
  const balance = difference === 0 ? ' Dönme dengesi var.' : difference > 0
    ? ' Sağ tork daha büyük.' : ' Sol tork daha büyük.';
  get('measurement-status').textContent =
    design.labels.map((label, index) => label + ' ' + measurements[index] + ' ' + design.unit).join('. ') +
    '.' + (key === 'dizin' ? balance : '');
  if (ctx) {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 720, diagramHeight);
    design.draw(value, balance.trim());
  }
}
slider.addEventListener('input', update);
document.fonts.ready.then(update);
update();

function line(points, color, width = 2, dash = []) {
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  for (const [index, [x, y]] of points.entries()) {
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

function fill(points, color) {
  ctx.beginPath();
  for (const [index, [x, y]] of points.entries()) {
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function label(value, x, y, color, size = 20, align = 'left') {
  ctx.font = '500 ' + size + 'px Outfit, system-ui';
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}

function dot(x, y, color, radius = 5) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fill();
}

function grid(color, height) {
  for (let x = 0; x <= 720; x += 24) line([[x, 0], [x, height]], color, 1);
  for (let y = 0; y < height; y += 24) line([[0, y], [720, y]], color, 1);
}

function drawVessels(depth) {
  const ink = '#c8dfd5';
  const water = '#1b7269';
  const signal = '#f1c478';
  grid('#254741', 310);
  fill([[115,90],[229,90],[229,229],[490,229],[490,90],[600,90],[570,255],[527,280],[162,280],[115,255]], water);
  line([[115,48],[115,255],[162,280],[527,280],[570,255],[608,48]], ink, 3);
  line([[229,48],[229,229],[490,229],[490,48]], ink, 3);
  line([[115,90],[229,90]], '#78e1ce', 3);
  line([[490,90],[600,90]], '#78e1ce', 3);
  const probeY = 90 + depth * 62;
  line([[165,90],[556,90]], '#78e1ce', 1, [4, 7]);
  line([[170,probeY],[545,probeY]], signal, 2, [6,6]);
  line([[170,50],[170,probeY]], signal, 3);
  line([[545,50],[545,probeY]], signal, 3);
  dot(170, probeY, signal, 7);
  dot(545, probeY, signal, 7);
  line([[78,90],[78,probeY]], ink);
  line([[69,90],[88,90]], ink);
  line([[69,probeY],[88,probeY]], ink);
  label('h', 58, 97 + (probeY-90)/2, ink, 22, 'right');
  label('Su yüzeyi', 360, 74, ink, 19, 'center');
  label('Aynı derinlik', 360, probeY + 28, signal, 23, 'center');
}

function drawCircuits() {
  grid('#e8dfc7', 195);
  line([[360,0],[360,195]], '#b3ab89', 1);
  const wire = '#344329';
  const resistor = '#96402c';
  for (const x of [46, 402]) {
    line([[x + 60,165],[x,165],[x,47],[x + 44,47]], wire, 3);
    line([[x + 60,152],[x + 60,178]], wire, 3);
    line([[x + 70,157],[x + 70,173]], wire, 3);
    label('+', x + 46, 153, wire, 17);
  }
  line([[116,165],[318,165],[318,47],[268,47]], wire, 3);
  line([[156,47],[202,47]], wire, 3);
  for (const [x, value] of [[90,'4 Ω'],[202,'6 Ω']]) {
    ctx.strokeStyle = resistor;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, 35, 66, 24);
    label(value, x + 33, 27, resistor, 17, 'center');
  }
  line([[446,47],[511,47],[511,110],[552,110]], wire, 3);
  line([[511,47],[552,47]], wire, 3);
  line([[618,47],[674,47],[674,165],[472,165]], wire, 3);
  line([[618,110],[674,110]], wire, 3);
  for (const [y, value] of [[47,'4 Ω'],[110,'6 Ω']]) {
    ctx.strokeStyle = resistor;
    ctx.lineWidth = 3;
    ctx.strokeRect(552, y - 12, 66, 24);
    label(value, 585, y - 20, resistor, 17, 'center');
  }
  for (const [x, y] of [[511,47],[674,110]]) dot(x, y, wire);
  label('Seri', 182, 115, wire, 29, 'center');
  label('Paralel', 579, 152, wire, 26, 'center');
}

function drawTorque(distance, balance) {
  grid('#32475b', 310);
  const ink = '#d7e5ec';
  const signal = '#f5cb78';
  const center = 360;
  const beam = 122;
  const left = center - 249;
  const right = center + distance * 83;
  fill([[center,beam],[center-44,225],[center+44,225]], '#48657f');
  line([[55,beam],[665,beam]], ink, 8);
  dot(center, beam, '#92e2d1', 10);
  for (const [x, force] of [[left,'20 N'],[right,'30 N']]) {
    line([[x,42],[x,110]], signal, 4);
    fill([[x,118],[x-9,101],[x+9,101]], signal);
    label(force, x, 32, signal, 24, 'center');
    line([[x,127],[x,181]], ink, 1, [4,4]);
    line([[x,170],[center,170]], ink, 2);
    line([[x,163],[x,177]], ink, 2);
  }
  label('3,0 m', (left + center) / 2, 199, ink, 21, 'center');
  label(format(distance, 1) + ' m', (right + center) / 2, 199, ink, 21, 'center');
  line([[282,226],[438,226]], ink);
  label(balance, center, 273, signal, 26, 'center');
}
