import { stations } from './stations.js';
import { registerFieldStrings, t, fieldNumber, getFieldLocale } from './field_i18n.js';

registerFieldStrings({
  'class.initial': [
    'Seçilen sürgü ve çevre değerleri başlangıç ayarı olarak gönderilir. Öğrenciler bunları değiştirip deneyebilir.',
    'Students start with your parameters and conditions and can change them to investigate.'
  ],
  'class.restore': ['Atanan ayarlara dön', 'Restore assigned settings'],
  'class.average': ['Ortalama mutlak tahmin hatası', 'Mean absolute prediction error'],
  'class.title': ['Ortak sınıf', 'Shared classroom'],
  'class.notice': [
    'Yerel sınıf sunucusu gerekir. Şehirdeki konumun ve görev durumun odayla, tahminin ve deney ölçümün öğretmenle paylaşılır.',
    'Requires a local classroom server. Your position and progress are shared with the room. Your teacher can also see your prediction and measurement.'
  ],
  'class.hostRoom': ['Sınıf oluştur', 'Create room'],
  'class.code': ['Oda kodu', 'Room code'],
  'class.joinRoom': ['Katıl', 'Join'],
  'class.assign': ['Seçili deneyi ata', 'Assign selected experiment'],
  'class.pause': ['Sınıfı duraklat', 'Pause class'],
  'class.resume': ['Devam ettir', 'Resume'],
  'class.downloadRoom': ['Sonuçları indir', 'Download results'],
  'class.leave': ['Ayrıl', 'Leave'],
  'class.close': ['Sınıfı kapat', 'Close room'],
  'class.search': ['Sınıf sunucusu aranıyor…', 'Looking for a classroom server…'],
  'class.offline': [
    'Ortak sınıf için öğretmenin yerel sınıf sunucusundan bağlan. Tek başına deney yapmaya devam edebilirsin.',
    'To join a room, connect through your teacher’s local classroom server. You can still run experiments on your own.'
  ],
  'class.done': ['Tamam', 'Done'],
  'class.waiting': ['Bekliyor', 'Pending'],
  'class.student': ['Öğrenci', 'Student'],
  'class.station': ['İstasyon', 'Station'],
  'class.input': ['Girdi', 'Input'],
  'class.unit': ['Birim', 'Unit'],
  'class.guess': ['Tahmin', 'Prediction'],
  'class.result': ['Sonuç', 'Result'],
  'class.status': ['Durum', 'Status'],
  'class.variable': ['İkinci değişken', 'Second variable'],
  'class.value': ['Değer', 'Value'],
  'class.room': ['Oda', 'Room'],
  'class.teacher': ['Öğretmen', 'Teacher'],
  'class.unassigned': ['Atama bekleniyor', 'Waiting for an assignment'],
  'class.completed': ['{done}/{total} tamamladı', '{done}/{total} completed'],
  'class.students': ['Öğrenciler', 'Students'],
  'class.reconnecting': ['Sınıfa yeniden bağlanılıyor…', 'Reconnecting to the room…'],
  'class.ended': ['Sınıf bağlantısı sona erdi.', 'Classroom session ended.'],
  'class.limited': [
    'Sınıf açma sınırına ulaşıldı. {seconds} saniye sonra yeniden dene.',
    'Room creation limit reached. Try again in {seconds} seconds.'
  ],
  'class.error': [
    'Oda kodunu ve yerel sunucuyu kontrol et. Sunucu komutu → node scripts/city_classroom.mjs',
    'Check the room code and local server. Server command → node scripts/city_classroom.mjs'
  ]
});

export function installClassroom(field, player) {
  const el = field.find;
  el('classroom').innerHTML = `<details><summary id="roomTitle"></summary>
    <p id="roomPrivacy"></p>
    <div id="entry"><button id="hostRoom"></button>
    <label><span id="roomCodeLabel"></span><input id="roomCode" maxlength="8" autocomplete="off"></label>
    <button id="joinRoom"></button></div>
    <div id="roomActions" hidden><p id="classSetup"></p><button id="restoreTask" hidden></button><button id="assign"></button>
    <button id="classPause"></button>
    <button id="downloadRoom"></button>
    <button id="leaveRoom"></button></div>
    <p role="status" id="roomStatus"></p><div id="results"></div></details>`;
  const availability = document.createElement('p');
  availability.setAttribute('role', 'status');
  let availabilityKey = 'class.search';
  el('classroom').prepend(availability);
  const controls = el('classroom').querySelector('details');
  controls.hidden = true;
  async function checkServer() {
    try {
      if (location.protocol === 'file:') throw Error();
      const response = await fetch('/city-class', { cache: 'no-store', signal: AbortSignal.timeout(3500) });
      if (!response.ok || (await response.json()).service !== 'city-class') throw Error();
      availability.hidden = true;
      controls.hidden = false;
    } catch {
      availabilityKey = 'class.offline';
      availability.textContent = t(availabilityKey);
    }
  }
  let session = null,
    teacher = false,
    seq = 0,
    timer,
    completed,
    peers = [],
    generation = 0;
  let paused = false,
    trial = null,
    roster = [],
    initial = null,
    assigned = null,
    failures = 0;
  let number, statusKey, statusValues;
  function setStatus(key, values) {
    statusKey = key;
    statusValues = values;
    renderStatus();
  }
  function renderStatus() {
    if (statusKey || !session) {
      el('roomStatus').textContent = statusKey ? t(statusKey, statusValues) : '';
      return;
    }
    const done = roster.filter((m) => m.done).map((m) => m.number);
    const role = teacher ? t('class.teacher') : t('class.student') + ' ' + number;
    const stationName = stations[assigned]?.name || t('class.unassigned');
    const progress = t('class.completed', { done: done.length, total: roster.length });
    el('roomStatus').textContent =
      `${t('class.room')} ${session.code} · ${role} · ${stationName} · ${progress}` +
      (teacher && done.length ? ' · ' + t('class.students') + ' ' + done.join(', ') : '');
  }
  function renderResults() {
    if (!teacher) return;
    const results = roster.filter((m) => m.done && m.result);
    const error = results.reduce((a, m) => a + Math.abs(m.result.guess - m.result.y), 0) / results.length;
    const summary = results.length
      ? t('class.average') + ' · ' + fieldNumber(error) + ' ' + (stations[assigned]?.output || '') + '\n'
      : '';
    el('results').textContent =
      summary +
      rows()
        .map((r) => {
          const measurement =
            r[5] === ''
              ? r[7]
              : `${t('class.guess')} ${fieldNumber(r[4])} → ${fieldNumber(r[5])} ${r[6]}` +
                (r[9] !== '' ? ` · ${r[8]} ${fieldNumber(r[9])} ${r[10]}` : '');
          return `${t('class.student')} ${r[0]} · ${measurement}`;
        })
        .join('\n');
  }
  function refreshLanguage() {
    availability.textContent = t(availabilityKey);
    el('classSetup').textContent = t('class.initial');
    el('restoreTask').textContent = t('class.restore');
    el('roomTitle').textContent = t('class.title');
    el('roomPrivacy').textContent = t('class.notice');
    el('roomCodeLabel').textContent = t('class.code');
    for (const id of ['hostRoom', 'joinRoom', 'assign', 'downloadRoom'])
      el(id).textContent = t('class.' + id);
    el('leaveRoom').textContent = t(teacher ? 'class.close' : 'class.leave');
    el('classPause').textContent = t(paused ? 'class.resume' : 'class.pause');
    renderResults();
    renderStatus();
  }
  refreshLanguage();
  checkServer();
  function setPause(next) {
    paused = next;
    field.settings.classPaused = next;
    el('classPause').textContent = t(paused ? 'class.resume' : 'class.pause');
    el('classBanner').hidden = !paused;
    el('run').disabled = el('save').disabled = paused;
  }
  function rows() {
    const s = stations[assigned];
    return roster.map((m) => [
      m.number,
      s?.name || '—',
      m.result?.x ?? '',
      s?.unit || '',
      m.result?.guess ?? '',
      m.result?.y ?? '',
      s?.output || '',
      t(m.done ? 'class.done' : 'class.waiting'),
      s?.secondary?.label || '',
      m.result?.secondary ?? '',
      s?.secondary?.unit || ''
    ]);
  }
  el('downloadRoom').onclick = () => {
    const data = [
      [
        'student',
        'station',
        'input',
        'unit',
        'guess',
        'result',
        'unit',
        'status',
        'variable',
        'value',
        'unit'
      ].map((key) => t('class.' + key)),
      ...rows()
    ];
    const csvCell = (v) => {
      let cell = String(v ?? '');
      if (typeof v === 'string' && /^\s*[=+@-]/.test(cell)) cell = "'" + cell;
      return '"' + cell.replaceAll('"', '""') + '"';
    };
    const url = URL.createObjectURL(
      new Blob(['\ufeff' + data.map((row) => row.map(csvCell).join(';')).join('\r\n')], {
        type: 'text/csv;charset=utf-8'
      })
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = (getFieldLocale() === 'en' ? 'physics-class-' : 'fizik-sinifi-') + seq + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  el('classPause').onclick = () => poll('pause');
  async function send(payload) {
    const res = await fetch('/city-class', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(6000)
    });
    if (res.status === 429 && payload.action === 'create') {
      const seconds = Number(res.headers.get('Retry-After')) || 60;
      throw Object.assign(new Error('HTTP 429'), { retryAfter: seconds });
    }
    if (!res.ok) throw Error();
    return res.json();
  }
  function leave() {
    generation++;
    clearTimeout(timer);
    if (session) send({ ...session, action: 'leave' }).catch(() => {});
    session = null;
    seq = 0;
    completed = undefined;
    peers = [];
    failures = 0;
    assigned = initial = trial = null;
    el('restoreTask').hidden = true;
    roster = [];
    el('results').textContent = '';
    setPause(false);
    el('entry').hidden = false;
    el('roomActions').hidden = true;
    setStatus(null);
  }
  function restoreTask() {
    if (assigned == null) return;
    field.open();
    field.select(assigned);
    if (!initial) return;
    for (const [id, value] of Object.entries({
      planet: initial.gravity,
      mu: initial.mu,
      rho: initial.density,
      temp: initial.temp,
      weather: initial.weather,
      variable: initial.x,
      secondary: initial.secondary
    }))
      if (value != null) el(id).value = value;
    el('weather').dispatchEvent(new Event('input', { bubbles: true }));
    field.reset();
  }
  el('restoreTask').onclick = restoreTask;
  async function poll(action = 'sync') {
    clearTimeout(timer);
    const id = ++generation;
    const pos = player();
    try {
      const data = await send({
        ...session,
        action,
        station: stations.indexOf(field.station()),
        initial:
          action === 'assign'
            ? {
                x: +el('variable').value,
                secondary: field.settings.secondary,
                gravity: field.settings.gravity,
                mu: +el('mu').value,
                density: field.settings.density,
                temp: field.settings.temp,
                weather: field.settings.weather
              }
            : undefined,
        seq,
        completed,
        trial,
        paused: !paused,
        pos
      });
      if (id !== generation) return;
      failures = 0;
      assigned = data.station;
      if (paused !== data.paused) setPause(data.paused);
      if (data.seq !== seq) {
        trial = null;
        seq = data.seq;
        completed = undefined;
        if (!teacher) {
          initial = data.initial;
          el('restoreTask').hidden = !initial;
          restoreTask();
        }
      }
      const prior = new Map(peers.map((m) => [m.number, m.pos]));
      peers = data.members
        .filter((m) => m.number !== data.number && m.pos)
        .map((m) => ({ ...m, target: m.pos, pos: prior.get(m.number) || [...m.pos] }));
      roster = data.members;
      number = data.number;
      renderResults();
      setStatus(null);
      // Keep teacher commands and saves immediate, and limit periodic traffic
      // to one request a second even with a full room of moving students.
      timer = setTimeout(() => poll(), pos || peers.length || assigned != null ? 1000 : 1500);
    } catch {
      if (id !== generation) return;
      if (++failures < 3) {
        setStatus('class.reconnecting');
        timer = setTimeout(() => poll(), failures * 1000);
        return;
      }
      leave();
      setStatus('class.ended');
    }
  }
  async function enter(create) {
    const id = ++generation;
    el('entry').hidden = true;
    setStatus(null);
    try {
      const info = await send({
        action: create ? 'create' : 'join',
        code: el('roomCode').value.trim().toUpperCase()
      });
      if (id !== generation) {
        send({ ...info, action: 'leave' }).catch(() => {});
        return;
      }
      session = info;
      teacher = create;
      el('classSetup').hidden = !teacher;
      el('roomActions').hidden = false;
      el('assign').hidden = el('classPause').hidden = el('downloadRoom').hidden = !teacher;
      el('leaveRoom').textContent = t(teacher ? 'class.close' : 'class.leave');
      poll();
    } catch (error) {
      if (id !== generation) return;
      el('entry').hidden = false;
      if (error.retryAfter) setStatus('class.limited', { seconds: error.retryAfter });
      else setStatus('class.error');
    }
  }
  el('hostRoom').onclick = () => enter(true);
  el('joinRoom').onclick = () => enter(false);
  el('roomCode').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      enter(false);
    }
  });
  el('assign').onclick = () => poll('assign');
  el('leaveRoom').onclick = leave;
  return {
    leave,
    refreshLanguage,
    peers: (dt) => {
      for (const peer of peers) {
        const dx = peer.target[0] - peer.pos[0],
          dz = peer.target[1] - peer.pos[1];
        const k = Math.hypot(dx, dz) > 16 ? 1 : 1 - Math.exp(-8 * dt);
        if (Math.hypot(dx, dz) > 0.015) peer.yaw = Math.atan2(-dx, -dz);
        peer.step = Math.hypot(dx, dz) * k;
        peer.pos[0] += dx * k;
        peer.pos[1] += dz * k;
      }
      return peers;
    },
    complete: (id, measurement) => {
      if (teacher || !session || stations[assigned]?.id !== id || paused) return;
      const { gravity, density, friction, temp } = field.settings;
      trial = { ...measurement, gravity, density, friction, temp };
      completed = assigned;
      poll();
    }
  };
}
