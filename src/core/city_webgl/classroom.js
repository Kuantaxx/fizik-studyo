import { stations } from './stations.js';
export function installClassroom(field, player) {
  const el = field.find;
  el('classroom').innerHTML = `<details><summary>Ortak sınıf</summary>
    <p>Yerel sınıf sunucusu gerekir. Yürüyüş konumun ve görev durumun oda ile paylaşılır.</p>
    <div id="entry"><button id="hostRoom">Sınıf oluştur</button>
    <label>Oda kodu<input id="roomCode" maxlength="8" autocomplete="off"></label>
    <button id="joinRoom">Katıl</button></div>
    <div id="roomActions" hidden><button id="assign">Seçili deneyi ata</button>
    <button id="leaveRoom">Ayrıl</button></div>
    <p role="status" id="roomStatus"></p></details>`;
  let session = null,
    teacher = false,
    seq = 0,
    timer,
    completed,
    peers = [],
    generation = 0;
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
        pos
      });
      if (id !== generation) return;
      if (data.seq !== seq) {
        seq = data.seq;
        completed = undefined;
        if (!teacher) {
          field.open();
          field.select(data.station);
        }
      }
      peers = data.members.filter((m) => m.number !== data.number && m.pos);
      const done = data.members.filter((m) => m.done).map((m) => m.number);
      el('roomStatus').textContent =
        `Oda ${session.code} · ${teacher ? 'Öğretmen' : 'Öğrenci ' + data.number} · ${stations[data.station]?.name || 'Atama bekleniyor'} · ${done.length}/${data.members.length} tamamladı` +
        (teacher && done.length ? ' · Öğrenciler ' + done.join(', ') : '');
      timer = setTimeout(() => poll(), 1300);
    } catch {
      if (id !== generation) return;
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
      el('assign').hidden = !teacher;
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
    peers: () => peers,
    complete: (id) => {
      completed = stations.findIndex((s) => s.id === id);
    }
  };
}
