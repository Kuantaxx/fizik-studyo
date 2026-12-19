import { drawLens } from './lens.js';
import { createVersionedStorage } from './city_store.js';
import { stations } from './stations.js';
export function installFieldLab(shell, api) {
  const panel = shell.querySelector('#fieldLab');
  const find = (id) => panel.querySelector('#' + id);
  const store = createVersionedStorage('ege_lab_notes', { fallback: () => ({}) });
  const notes = store.read() || {};
  const notebook=createVersionedStorage('ege_measurements',{fallback:()=>[]});
  const records=Array.isArray(notebook.read())?notebook.read():[];
  function record(title,value){
    records.unshift({title,value});
    records.splice(60);
    notebook.write(records);
    renderNotes();
  }
  function renderNotes(){
    find('log').replaceChildren(...records.map(({title,value})=>{
      const row=document.createElement('li');
      row.textContent=title+' · '+value;
      return row;
    }));
  }
  const day = Math.floor(Date.now() / 86400000);
  let route = false;
  let selected = day % stations.length,
    trial = null,
    history = [],
    nextSample = 0;
  const station = () => stations[selected];
  const format = (x) => Number(x.toFixed(3)).toLocaleString('tr');
  const settings = { rate: 1, step: 0, gravity: 9.81, friction: 0.7, density: 1.225, temp: 20 };
  panel.innerHTML = `
    <div class="field-head"><strong>Bilim Kordonu</strong><button id="fieldClose" aria-label="Kapat">×</button></div>
    <small id="progress"></small>
    <label>Deney istasyonu<select id="station">${stations.map((s, i) => `<option value="${i}">${i + 1} · ${s.name}</option>`).join('')}</select></label>
    <div class="field-row"><button id="go">Yakından gör</button><button id="walk">Burada yürü</button><button id="map">Harita</button></div>
    <div class="field-row"><button id="drive">Sürüşe başla</button><button id="route">Mini haritada rota çiz</button></div>
    <dialog id="mapList" aria-label="Fizik Şehri haritası">
      <div class="field-head"><strong>Fizik Şehri</strong><button id="mapClose">Kapat</button></div>
      <div class="map-body"><section><h3>Kampüs</h3><div id="west"></div></section>
      <section><h3>Bilim Kordonu</h3><div id="east"></div></section></div>
    </dialog>
    <details><summary>İlk gezi ve rehber</summary><p>Haritadan bir durak seç. Yaklaşmak için “Yakından gör”, yürümek için “Burada yürü” düğmesini kullan. E ile istasyonu aç. Tahmin yaz, deneyi çalıştır ve değişimin yönünü yorumla. 3B modeller şematiktir.</p></details>
    <button id="ride">Hız trenine bin</button>
    <div class="lab-task"><p id="task"></p><button id="askGuide">Rehbere sor</button><p id="hint" role="status" hidden></p></div>
    <label>Çalışma biçimi<select id="challenge"><option value="free">Serbest deney</option><option value="target">Hedefe ulaş</option></select></label>
    <small id="target"></small>
    <label><span id="parameter"></span><input type="range" id="variable"></label>
    <label id="guessLabel">Tahmin<input id="guess" inputmode="decimal" placeholder="Sayısal değer"></label>
    <div class="field-row"><button id="run">Deneyi çalıştır</button><button id="repeat">Sıfırla</button></div>
    <p id="result" role="status"></p>
    <canvas id="lens" hidden width="300" height="124" aria-label="İstasyonun şematik fizik görünümü"></canvas>
    <div id="compare" hidden><label>Değişkeni artırırsan sonuç ne olur?<select id="conclusion"><option value="">Yorumunu seç</option><option value="1">Artar</option><option value="-1">Azalır</option><option value="0">Değişmez</option></select></label><button id="save">Sonucu kaydet</button></div>
    <button id="room">Başarı odam</button>
    <button id="myLab">Kişisel laboratuvarım</button>
    <details id="journal"><summary>Deney defterim</summary><div id="notes"></div><h4>Son ölçümler</h4><ol id="log"></ol></details>
    <details><summary>Fizik gözlüğü ve zaman</summary>
      <button id="vectors">Vektörleri aç / kapat</button>
      <label>Zaman<select id="time"><option value="1">Normal</option><option value=".25">Ağır çekim</option><option value="0">Duraklat</option></select></label>
      <button id="frame">Bir kare ilerlet</button>
      <canvas id="trace" width="280" height="68" aria-label="Monoray sürat grafiği"></canvas>
      <small id="traceText"></small>
    </details>
    <div id="environment"></div><div id="classroom"></div>`;
  renderNotes();
  find('drive').onclick=()=>{close();api.drive();};
  function hint(){
    const s=station();
    const start=s.solve(s.low,settings);
    const end=s.solve(s.high,settings);
    find('hint').hidden=false;
    find('hint').textContent='İki uç değeri karşılaştır. '+s.low+' '+s.unit+' için '+format(start)+' '+s.output+', '+s.high+' '+s.unit+' için '+format(end)+' '+s.output+' buluyorum. Aradaki bir değeri sen dene.';
    find('hint').scrollIntoView({block:'nearest'});
  }
  find('askGuide').onclick=hint;
  function progress() {
    const done = stations.filter((s) => notes[s.id]);
    find('progress').textContent =
      `Günün deneyi · ${stations[day % stations.length].name}  /  ${done.length}⁄${stations.length} tamamlandı`;
    find('notes').textContent =
      done.map((s) => s.name + ' · ' + notes[s.id]).join(' • ') || 'İlk ölçümünü kaydet.';
  }
  function goal() {
    const s = station();
    const n = Math.round((s.high - s.low) / s.step);
    const step = 1 + ((selected * 3 + day) % Math.max(1, n - 1));
    return s.solve(s.low + step * s.step, settings);
  }
  find('challenge').onchange = reset;
  function reset() {
    find('lens').hidden = true;
    find('hint').hidden=true;
    find('target').textContent =
      find('challenge').value === 'target'
        ? 'Hedef ' + format(goal()) + ' ' + station().output + ' · Tolerans %3'
        : '';
    trial = null;
    find('compare').hidden = true;
    find('conclusion').value = '';
    find('guess').value = '';
    find('result').textContent = '';
    find('parameter').textContent =
      station().parameter + ' · ' + find('variable').value + ' ' + station().unit;
  }
  function select(i, focus = true) {
    selected = i;
    const s = station();
    find('ride').hidden = i !== 0;
    find('station').value = i;
    find('task').textContent =
      ['Mühendis Ece', 'Öğretmen Deniz', 'Araştırmacı Can'][i % 3] + ' · ' + s.question + '  ' + s.formula;
    Object.assign(find('variable'), { min: s.low, max: s.high, step: s.step, value: s.initial });
    find('guessLabel').firstChild.nodeValue = 'Tahmin (' + s.output + ')';
    reset();
    if (focus) api.focus(s);
  }
  const open = () => {
    panel.hidden = false;
    shell.querySelector('#fieldButton').setAttribute('aria-expanded','true');
    panel.scrollTop = 0;
    api.hideQuests();
    progress();
  };
  const close = () => {
    panel.hidden = true;
    shell.querySelector('#fieldButton').setAttribute('aria-expanded','false');
    find('mapList').close();
  };
  shell.querySelector('#fieldButton').onclick = () => (panel.hidden ? open() : close());
  find('fieldClose').onclick = close;
  find('station').onchange = (e) => select(+e.target.value);
  find('go').onclick = () => {
    api.focus(station());
    close();
  };
  find('walk').onclick = () => {
    api.walk(station());
    close();
  };
  find('map').onclick = () => find('mapList').showModal();
  find('mapClose').onclick = () => find('mapList').close();
  find('route').onclick = () => {
    route = !route;
    find('route').textContent = route ? 'Rotayı kaldır' : 'Mini haritada rota çiz';
    if (route) {
      api.route();
      close();
    }
  };
  for (const c of api.campus()) {
    const b = document.createElement('button');
    b.textContent = c.name;
    b.onclick = () => {
      close();
      api.visit(c.id);
    };
    find('west').append(b);
  }
  stations.forEach((s, i) => {
    const b = document.createElement('button');
    b.textContent = s.name;
    b.onclick = () => {
      select(i);
      find('mapList').close();
    };
    find('east').append(b);
  });
  find('ride').onclick = () => {
    api.ride(+find('variable').value);
    close();
  };
  find('room').onclick = () => {
    api.room(stations.map((s) => !!notes[s.id]));
    close();
  };
  find('myLab').onclick = () => {
    close();
    api.lab();
  };
  find('variable').oninput = reset;
  find('repeat').onclick = () => select(selected, false);
  find('run').onclick = () => {
    const raw = find('guess').value.trim().replace(',', '.');
    if (!raw || !Number.isFinite(+raw)) {
      find('result').textContent = 'Önce sayısal bir tahmin yaz.';
      return;
    }
    const s = station(),
      x = +find('variable').value,
      y = s.solve(x, settings);
    api.run(s, x, y);
    trial = { x, y, guess: +raw, direction: Math.sign(s.solve(s.high, settings) - s.solve(s.low, settings)) };
    find('result').textContent =
      `Model sonucu ${format(y)} ${s.output} · Mutlak fark ${format(Math.abs(y - trial.guess))} ${s.output}`;
    drawLens(find('lens'), s, x, y, settings);
    find('lens').hidden = false;
    if (find('challenge').value === 'target' && Math.abs(y - goal()) > goal() * 0.03) {
      find('result').textContent += ' · Hedefe yaklaşmak için değişkeni ayarla.';
      find('compare').hidden = true;
      trial = null;
      return;
    }
    find('compare').hidden = false;
    find('result').scrollIntoView({ block: 'nearest' });
  };
  find('save').onclick = () => {
    if (!trial) return;
    if (find('conclusion').value !== String(trial.direction)) {
      find('result').textContent = 'Formüle tekrar bak. İkinci bir değer deneyip karşılaştırabilirsin.';
      return;
    }
    const s = station();
    notes[s.id] = format(trial.x) + ' ' + s.unit + ' → ' + format(trial.y) + ' ' + s.output;
    store.write(notes);
    record(s.name,'Tahmin '+format(trial.guess)+' '+s.output+' · '+notes[s.id]);
    api.complete(s.id,trial);
    progress();
    find('result').textContent = 'Doğru yorum! ' + notes[s.id] + ' defterine eklendi.';
    find('compare').hidden = true;
  };
  find('vectors').onclick = api.vectors;
  find('time').onchange = (e) => {
    settings.rate = +e.target.value;
  };
  find('frame').onclick = () => {
    settings.rate = 0;
    find('time').value = '0';
    settings.step = 1 / 60;
  };
  select(selected, false);
  return {
    get route() {
      return route;
    },
    open,
    close,
    settings,
    reset,
    select,
    station,
    record,hint,
    find,
    sample(t, v) {
      if (panel.hidden || t < nextSample) return;
      nextSample = t + 0.2;
      history.push(v);
      if (history.length > 70) history.shift();
      const c = find('trace').getContext('2d');
      c.clearRect(0, 0, 280, 68);
      c.strokeStyle = '#16b8a0';
      c.lineWidth = 2;
      c.beginPath();
      history.forEach((speed, i) => c.lineTo(i * 4, 66 - speed * 1.7));
      c.stroke();
      find('traceText').textContent =
        'Monoray · ' + format(v) + ' m/s · Son ' + history.length + ' örnek · Ölçek 0–38 m/s';
    }
  };
}
