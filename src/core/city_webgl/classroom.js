import { stations } from './stations.js';
export function installClassroom(field, player) {
  const el = field.find;
  el('classroom').innerHTML = `<details><summary>Ortak sınıf</summary>
    <p>Yerel sınıf sunucusu gerekir. Şehirdeki konumun ve görev durumun odayla, tahminin ve deney ölçümün öğretmenle paylaşılır.</p>
    <div id="entry"><button id="hostRoom">Sınıf oluştur</button>
    <label>Oda kodu<input id="roomCode" maxlength="8" autocomplete="off"></label>
    <button id="joinRoom">Katıl</button></div>
    <div id="roomActions" hidden><button id="assign">Seçili deneyi ata</button>
    <button id="classPause">Sınıfı duraklat</button>
    <button id="downloadRoom">Sonuçları indir</button>
    <button id="leaveRoom">Ayrıl</button></div>
    <p role="status" id="roomStatus"></p><div id="results"></div></details>`;
  const availability = document.createElement('p');
  availability.setAttribute('role', 'status');
  availability.textContent = 'Sınıf sunucusu aranıyor…';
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
      availability.textContent =
        'Ortak sınıf için öğretmenin yerel sınıf sunucusundan bağlan. Tek başına deney yapmaya devam edebilirsin.';
    }
  }
  checkServer();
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
    assigned = null,
    failures = 0;
  function setPause(next) {
    paused = next;
    field.settings.classPaused = next;
    el('classPause').textContent = paused ? 'Devam ettir' : 'Sınıfı duraklat';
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
      m.done ? 'Tamam' : 'Bekliyor',
      s?.secondary?.label || '',
      m.result?.secondary ?? '',
      s?.secondary?.unit || ''
    ]);
  }
  el('downloadRoom').onclick = () => {
    const data = [
      [
        'Öğrenci',
        'İstasyon',
        'Girdi',
        'Birim',
        'Tahmin',
        'Sonuç',
        'Birim',
        'Durum',
        'İkinci değişken',
        'Değer',
        'Birim'
      ],
      ...rows()
    ];
    const url = URL.createObjectURL(
      new Blob(['\ufeff' + data.map((row) => row.join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'fizik-sinifi-' + seq + '.csv';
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
    assigned = trial = null;
    roster = [];
    el('results').textContent = '';
    setPause(false);
    el('entry').hidden = false;
    el('roomActions').hidden = true;
    el('roomStatus').textContent = '';
  }
  async function poll(action = 'sync') {
    clearTimeout(timer);
    const id = ++generation;
    const pos = player();
    try {
      const data = await send({
        ...session,
        action,
        station: stations.indexOf(field.station()),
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
          field.open();
          field.select(data.station);
        }
      }
      const prior = new Map(peers.map((m) => [m.number, m.pos]));
      peers = data.members
        .filter((m) => m.number !== data.number && m.pos)
        .map((m) => ({ ...m, target: m.pos, pos: prior.get(m.number) || [...m.pos] }));
      roster = data.members;
      if (teacher)
        el('results').textContent = rows()
          .map(
            (r) =>
              'Öğrenci ' +
              r[0] +
              ' · ' +
              (r[5] !== ''
                ? 'Tahmin ' +
                  r[4] +
                  ' → ' +
                  Number(r[5].toFixed(3)) +
                  ' ' +
                  r[6] +
                  (r[9] !== '' ? ' · ' + r[8] + ' ' + r[9] + ' ' + r[10] : '')
                : r[7])
          )
          .join('\n');
      const done = data.members.filter((m) => m.done).map((m) => m.number);
      el('roomStatus').textContent =
        `Oda ${session.code} · ${teacher ? 'Öğretmen' : 'Öğrenci ' + data.number} · ${stations[data.station]?.name || 'Atama bekleniyor'} · ${done.length}/${data.members.length} tamamladı` +
        (teacher && done.length ? ' · Öğrenciler ' + done.join(', ') : '');
      timer = setTimeout(() => poll(), pos || peers.length ? 350 : 1000);
    } catch {
      if (id !== generation) return;
      if (++failures < 3) {
        el('roomStatus').textContent = 'Sınıfa yeniden bağlanılıyor…';
        timer = setTimeout(() => poll(), 700);
        return;
      }
      leave();
      el('roomStatus').textContent = 'Sınıf bağlantısı sona erdi.';
    }
  }
  async function enter(create) {
    const id = ++generation;
    el('entry').hidden = true;
    try {
      const info = await send({
        action: create ? 'create' : 'join',
        code: el('roomCode').value.trim().toUpperCase()
      });
      if (id !== generation) return;
      session = info;
      teacher = create;
      el('roomActions').hidden = false;
      el('assign').hidden = el('classPause').hidden = el('downloadRoom').hidden = !teacher;
      el('leaveRoom').textContent = teacher ? 'Sınıfı kapat' : 'Ayrıl';
      poll();
    } catch {
      if (id !== generation) return;
      el('entry').hidden = false;
      el('roomStatus').textContent =
        'Oda kodunu ve yerel sunucuyu kontrol et. Sunucu komutu → node scripts/city_classroom.mjs';
    }
  }
  el('hostRoom').onclick = () => enter(true);
  el('joinRoom').onclick = () => enter(false);
  el('assign').onclick = () => poll('assign');
  el('leaveRoom').onclick = leave;
  return {
    leave,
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
