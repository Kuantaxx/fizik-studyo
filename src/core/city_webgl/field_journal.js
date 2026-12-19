// Keep earlier text-only notebook entries readable alongside structured trials.
export function journalCSV(records, stations) {
  const rows = [
    [
      'Kayıt',
      'İstasyon',
      'Kazanım',
      'Girdi',
      'Birim',
      'İkinci değişken',
      'Değer',
      'Birim',
      'Tahmin',
      'Sonuç',
      'Birim',
      'g (m/s²)',
      'μ',
      'ρ hava (kg/m³)',
      'Sıcaklık (°C)',
      'Açıklama'
    ]
  ];
  records.forEach((r, index) => {
    const s = stations.find((st) => st.id === r.id);
    rows.push([
      records.length - index,
      r.title,
      s?.code,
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
const labels = {
  gravity: 'Yer çekimi (m/s²)',
  friction: 'Sürtünme katsayısı',
  density: 'Hava yoğunluğu (kg/m³)',
  temp: 'Sıcaklık (°C)'
};
const quantities = {
  park: 'Sürat',
  race: 'Fren mesafesi',
  air: 'Kaldırma kuvveti',
  port: 'Taşan hacim',
  bridge: 'Halat gerilmesi',
  sport: 'Menzil',
  scope: 'Büyütme',
  grid: 'Güç',
  dam: 'Basınç',
  hospital: 'Derinlik',
  sound: 'Dalga boyu',
  quantum: 'Enerji',
  quake: 'Periyot',
  rocket: 'Net ivme',
  wind_power: 'Güç',
  wave_resonance: 'Dalga boyu'
};
const numbers = new Intl.NumberFormat('tr', { maximumFractionDigits: 3 });
const format = (n) => (Number.isFinite(n) ? numbers.format(n) : '—');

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
    s.name + ' · ' + (recent.length ? 'Son ' + recent.length + ' ölçüm' : 'Henüz ölçüm yok');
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
  const output = (quantities[s.id] || 'Sonuç') + ' (' + s.output + ')';
  const reference = complete
    ? 'Model eğrisi ' + recent.length + '. ölçümün koşullarına göre çizildi.'
    : 'Model için koşul bilgisi eksik.';
  const legend = mixed ? ' Daire aynı koşulları, kare farklı koşulları gösterir.' : '';
  const thresholds = s.id === 'wind_power' ? ' Üretim 3 m/s hızda başlar, 22 m/s hızda durur.' : '';
  table.createCaption().textContent = reference + legend + thresholds;
  canvas.setAttribute(
    'aria-label',
    [
      s.name,
      s.parameter + ' (' + s.unit + ')',
      output,
      reference + legend + thresholds,
      'Ölçümler aşağıdaki tabloda.'
    ].join(' · ')
  );
  const header = table.createTHead().insertRow();
  const names = [
    'Ölçüm',
    s.parameter + ' (' + s.unit + ')',
    ...fields.map((k) => (k === 'secondary' ? s.secondary.label + ' (' + s.secondary.unit + ')' : labels[k])),
    'Tahmin (' + s.output + ')',
    'Sonuç (' + s.output + ')'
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
    key.setAttribute('aria-label', 'Ölçüm ' + (i + 1) + (same(r) ? ', aynı koşullar' : ', farklı koşullar'));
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
