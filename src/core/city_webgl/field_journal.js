import { fieldNumber, t, registerFieldStrings } from './field_i18n.js';

registerFieldStrings({
  'journal.gravity': ['Yer çekimi (m/s²)', 'Gravity (m/s²)'],
  'journal.friction': ['Sürtünme katsayısı', 'Friction coefficient'],
  'journal.density': ['Hava yoğunluğu (kg/m³)', 'Air density (kg/m³)'],
  'journal.temp': ['Sıcaklık (°C)', 'Temperature (°C)'],
  'journal.park': ['Sürat', 'Speed'],
  'journal.race': ['Fren mesafesi', 'Braking distance'],
  'journal.air': ['Kaldırma kuvveti', 'Lift'],
  'journal.port': ['Taşan hacim', 'Displaced volume'],
  'journal.bridge': ['Halat gerilmesi', 'Cable tension'],
  'journal.sport': ['Menzil', 'Range'],
  'journal.scope': ['Büyütme', 'Magnification'],
  'journal.grid': ['Güç', 'Power'],
  'journal.dam': ['Basınç', 'Pressure'],
  'journal.hospital': ['Derinlik', 'Depth'],
  'journal.sound': ['Dalga boyu', 'Wavelength'],
  'journal.quantum': ['Enerji', 'Energy'],
  'journal.quake': ['Periyot', 'Period'],
  'journal.rocket': ['Net ivme', 'Net acceleration'],
  'journal.wind_power': ['Güç', 'Power'],
  'journal.wave_resonance': ['Dalga boyu', 'Wavelength'],
  'journal.entry': ['Kayıt', 'Entry'],
  'journal.station': ['İstasyon', 'Station'],
  'journal.code': ['Kazanım', 'Learning outcome'],
  'journal.input': ['Girdi', 'Input'],
  'journal.unit': ['Birim', 'Unit'],
  'journal.secondary': ['İkinci değişken', 'Second variable'],
  'journal.value': ['Değer', 'Value'],
  'journal.guess': ['Tahmin', 'Prediction'],
  'journal.result': ['Sonuç', 'Result'],
  'journal.rho': ['ρ hava (kg/m³)', 'Air density (kg/m³)'],
  'journal.description': ['Açıklama', 'Description'],
  'journal.reading': ['Ölçüm', 'Reading'],
  'journal.empty': ['Henüz ölçüm yok', 'No readings yet'],
  'journal.missing': ['Model için koşul bilgisi eksik.', 'Model conditions are missing.'],
  'journal.conditions': [
    ' Daire aynı koşulları, kare farklı koşulları gösterir.',
    ' Circles indicate the same conditions and squares indicate different conditions.'
  ],
  'journal.cutoff': [
    ' Üretim 3 m/s hızda başlar, 22 m/s hızda durur.',
    ' Generation starts at 3 m/s and stops at 22 m/s.'
  ],
  'journal.below': ['Ölçümler aşağıdaki tabloda.', 'See the readings in the table below.'],
  'journal.same': [', aynı koşullar', ', same conditions'],
  'journal.different': [', farklı koşullar', ', different conditions'],
  'journal.recent': ['Son {count} ölçüm', 'Recent readings · {count}'],
  'journal.curve': [
    'Model eğrisi {count}. ölçümün koşullarına göre çizildi.',
    'The model curve uses conditions from reading {count}.'
  ]
});

// Keep text-only entries and preserve the assumptions of older experiments.
export function readMeasurements(saved) {
  if (!Array.isArray(saved)) return [];
  return saved
    .filter((r) => r && typeof r === 'object' && !Array.isArray(r))
    .map((r) => {
      // Legacy bridge trials supplied a weight in newtons, not a mass.
      if (r.id === 'bridge' && !r.secondaryUnit)
        return { ...r, secondary: (r.secondary ?? 1000) / (r.gravity || 10), secondaryUnit: 'kg' };
      const legacy = { port: 1000, quantum: 1, wave_resonance: 13.5 };
      if (r.secondary == null && Object.hasOwn(legacy, r.id)) return { ...r, secondary: legacy[r.id] };
      return r;
    });
}

export function journalJSON(records, completed, stations) {
  const measurements = records.map((r) => {
    const s = stations.find((st) => st.id === r.id);
    if (!s) return r;
    return {
      ...r,
      simCode: s.simCode,
      inputUnit: s.unit,
      outputUnit: s.output,
      secondaryUnit: s.secondary?.unit
    };
  });
  return JSON.stringify({ version: 1, completed, measurements }, null, 2);
}

export function journalCSV(records, stations) {
  const rows = [
    [
      t('journal.entry'),
      t('journal.station'),
      t('journal.code'),
      t('journal.input'),
      t('journal.unit'),
      t('journal.secondary'),
      t('journal.value'),
      t('journal.unit'),
      t('journal.guess'),
      t('journal.result'),
      t('journal.unit'),
      'g (m/s²)',
      'μ',
      t('journal.rho'),
      t('journal.temp'),
      t('journal.description')
    ]
  ];
  records.forEach((r, index) => {
    const s = stations.find((st) => st.id === r.id);
    rows.push([
      records.length - index,
      s?.name ?? r.title,
      s?.code ?? r.simCode,
      r.x,
      s?.unit,
      s?.secondary?.label,
      r.secondary,
      s?.secondary?.unit,
      r.guess,
      r.y,
      s?.output,
      r.gravity,
      r.friction,
      r.density,
      r.temp,
      r.value
    ]);
  });
  return (
    '\uFEFF' +
    rows
      .map((row) =>
        row
          .map((v) => {
            let cell = String(v ?? '');
            if (typeof v === 'string' && /^\s*[=+@-]/.test(cell)) cell = "'" + cell;
            return '"' + cell.replaceAll('"', '""') + '"';
          })
          .join(';')
      )
      .join('\r\n')
  );
}

// Only parameters entering the station's equation affect comparability.
const environment = {
  gravity: ['park', 'race', 'bridge', 'sport', 'dam', 'rocket'],
  friction: ['race'],
  density: ['air', 'wind_power'],
  temp: ['sound']
};
const format = (n) => (Number.isFinite(n) ? fieldNumber(n) : '—');

// Evaluate the actual model, not a fit through the observations. The two
// open upper ends at cut-in and cut-out must never connect across a jump.
function modelSegments(s, state) {
  const edges = [s.low];
  if (s.id === 'wind_power') {
    for (const v of [3, 22]) if (s.low < v && v <= s.high) edges.push(v);
  }
  edges.push(s.high);
  return edges.slice(1).map((end, i) => {
    const start = edges[i];
    const limit = i < edges.length - 2 ? end - 1e-8 : end;
    return Array.from({ length: 121 }, (_, j) => {
      const x = start + ((limit - start) * j) / 120;
      return [x, s.solve(x, state)];
    }).filter(([, y]) => Number.isFinite(y));
  });
}

export function renderComparison(find, records, s) {
  const recent = records
    .filter((r) => r?.id === s.id && Number.isFinite(r.x) && Number.isFinite(r.y))
    .slice(0, 5)
    .reverse();
  find('historyTitle').textContent =
    s.name + ' · ' + (recent.length ? t('journal.recent', { count: recent.length }) : t('journal.empty'));
  const table = find('historyTable'),
    canvas = find('plot');
  table.replaceChildren();
  canvas.hidden = table.hidden = !recent.length;
  if (!recent.length) return;
  const fields = Object.keys(environment).filter((k) => environment[k].includes(s.id));
  if (s.secondary) fields.unshift('secondary');
  const last = recent.at(-1);
  const same = (r) => fields.every((key) => r[key] === last[key]);
  const mixed = !recent.every(same);
  const complete = fields.every((key) => Number.isFinite(last[key]));
  const segments = complete ? modelSegments(s, last) : [];
  const output = t('journal.' + s.id) + ' (' + s.output + ')';
  const reference = complete ? t('journal.curve', { count: recent.length }) : t('journal.missing');
  const legend = mixed ? t('journal.conditions') : '';
  const thresholds = s.id === 'wind_power' ? t('journal.cutoff') : '';
  table.createCaption().textContent = reference + legend + thresholds;
  canvas.setAttribute(
    'aria-label',
    [
      s.name,
      s.parameter + ' (' + s.unit + ')',
      output,
      reference + legend + thresholds,
      t('journal.below')
    ].join(' · ')
  );
  const header = table.createTHead().insertRow();
  const names = [
    t('journal.reading'),
    s.parameter + ' (' + s.unit + ')',
    ...fields.map((k) =>
      k === 'secondary' ? s.secondary.label + ' (' + s.secondary.unit + ')' : t('journal.' + k)
    ),
    t('journal.guess') + ' (' + s.output + ')',
    t('journal.result') + ' (' + s.output + ')'
  ];
  for (const title of names) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = title;
    header.append(cell);
  }
  const body = table.createTBody();
  recent.forEach((r, i) => {
    const row = body.insertRow();
    const key = document.createElement('th');
    key.scope = 'row';
    key.textContent = (same(r) ? '● ' : '■ ') + (i + 1);
    key.setAttribute(
      'aria-label',
      t('journal.reading') + ' ' + (i + 1) + (same(r) ? t('journal.same') : t('journal.different'))
    );
    row.append(key);
    for (const value of [r.x, ...fields.map((k) => r[k]), r.guess, r.y])
      row.insertCell().textContent = format(value);
  });

  const c = canvas.getContext('2d');
  if (!c) return;
  const ys = [...recent.map((r) => r.y), ...segments.flat().map((p) => p[1])];
  const bottom = Math.min(0, ...ys),
    peak = Math.max(0.001, ...ys);
  const low = Math.min(s.low, ...recent.map((r) => r.x)),
    high = Math.max(s.high, ...recent.map((r) => r.x));
  const px = (x) => 100 + (506 * (x - low)) / (high - low),
    py = (y) => 215 - (166 * (y - bottom)) / (peak - bottom);
  c.fillStyle = '#f6f7fa';
  c.fillRect(0, 0, 640, 292);
  c.font = '600 22px sans-serif';
  c.fillStyle = '#19334a';
  c.textAlign = 'left';
  c.fillText(output, 12, 26, 570);
  c.textAlign = 'right';
  c.fillText(s.parameter + ' (' + s.unit + ')', 616, 285, 470);
  c.font = '21px sans-serif';
  for (const v of [bottom, (bottom + peak) / 2, peak]) {
    c.fillStyle = '#19334a';
    c.fillText(format(v), 89, py(v) + 7, 82);
    c.fillStyle = '#c9d1dc';
    c.fillRect(px(low), py(v), 506, 2);
  }
  c.textAlign = 'center';
  const ticks = [low, (low + high) / 2, high];
  if (s.id === 'wind_power') for (const t of [3, 22]) if (t > low && t < high) ticks.push(t);
  for (const x of ticks) {
    c.fillStyle = '#19334a';
    c.fillText(format(x), px(x), 249, 64);
    c.fillStyle = '#bdc9d8';
    c.fillRect(px(x), 49, 1.5, 174);
  }
  c.fillStyle = '#617387';
  c.fillRect(px(low), 49, 2, 167);
  c.fillRect(px(low), py(0), 506, 2);
  c.strokeStyle = '#145bb8';
  c.lineWidth = 4;
  for (const points of segments) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(px(x), py(y)) : c.moveTo(px(x), py(y))));
    c.stroke();
  }
  // Keep the alternative-condition marker visible behind a coincident dot.
  c.strokeStyle = 'white';
  c.lineWidth = 2.5;
  for (const r of recent.slice().sort((a, b) => Number(same(a)) - Number(same(b)))) {
    const x = px(r.x),
      y = py(r.y);
    c.beginPath();
    if (same(r)) {
      c.fillStyle = '#073974';
      c.arc(x, y, 8, 0, Math.PI * 2);
    } else {
      c.fillStyle = '#ab450e';
      c.rect(x - 11, y - 11, 22, 22);
    }
    c.fill();
    c.stroke();
  }
}
