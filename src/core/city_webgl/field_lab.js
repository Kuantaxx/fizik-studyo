import { journalCSV, renderComparison } from './field_journal.js';
import { drawLens } from './lens.js';
import { createVersionedStorage } from './city_store.js';
import { stations, stationComparison } from './stations.js';
export function installFieldLab(shell, api) {
  const panel = shell.querySelector('#fieldLab');
  const find = (id) => shell.querySelector('#' + id);
  const store = createVersionedStorage('ege_lab_notes', { fallback: () => ({}) });
  const notes = store.read() || {};
  const notebook = createVersionedStorage('ege_measurements', { fallback: () => [] });
  const records = Array.isArray(notebook.read()) ? notebook.read() : [];
  // Earlier bridge trials stored weight (N). Preserve the measured tension
  // by using the equivalent mass at the gravity recorded with each trial.
  for (const r of records) {
    if (r.id === 'bridge' && !r.secondaryUnit) {
      r.secondary = (r.secondary ?? 1000) / (r.gravity || 9.81);
      r.secondaryUnit = 'kg';
    }
  }
  function record(title, value, data = {}) {
    records.unshift({ title, value, ...data });
    records.splice(60);
    notebook.write(records);
    renderNotes();
  }
  function renderNotes() {
    renderComparison(find, records, station());
    find('exportNotes').disabled = !records.length;
    find('log').replaceChildren(
      ...records.map(({ title, value }) => {
        const row = document.createElement('li');
        row.textContent = title + ' · ' + value;
        return row;
      })
    );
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
    <p id="classBanner" role="status" hidden>Öğretmen simülasyonu duraklattı.</p>
    <nav class="field-tabs" aria-label="Kordon bölümleri">
      <button data-page="experiment">Deney</button><button data-page="environment">Çevre</button>
      <button data-page="journal">Defter</button><button data-page="classroom">Sınıf</button>
    </nav>
    <section id="experiment">
    <small id="progress"></small>
    <div class="field-row"><select id="gradeFilter" aria-label="Sınıf düzeyi"><option value="">Tüm sınıflar</option>
      ${[9, 10, 11, 12].map((n) => `<option value="${n}">${n}. sınıf</option>`).join('')}</select>
      <button id="nextStop">Sonraki durak →</button></div>
    <label>Deney istasyonu<select id="station">${stations.map((s, i) => `<option value="${i}">${i + 1} · ${s.name}</option>`).join('')}</select></label>
    <small id="curriculum"></small><div class="field-row"><button id="go">Yakından gör</button><button id="walk">Burada yürü</button></div>
    <dialog id="mapList" aria-label="Fizik Şehri haritası">
      <div class="field-head"><strong>Fizik Şehri</strong><button id="mapClose">Kapat</button></div>
      <label>Konu<select id="mapFilter"><option value="">Tüm konular</option>${[...new Set(stations.map((s) => s.topic))].map((t) => `<option>${t}</option>`).join('')}</select></label>
      <button id="zoomMap">Haritayı büyüt</button><div class="map-window"><canvas id="districtMap" width="920" height="432" role="img" aria-label="Kampüsler ve Kordon istasyonları" aria-describedby="mapSummary"></canvas></div>
      <p id="mapSummary" role="status"></p>
      <div class="map-body"><section><h3>Kampüs</h3><div id="west"></div></section>
      <section><h3>Bilim Kordonu</h3><div id="east"></div></section></div>
    </dialog>
    <details><summary>İlk gezi ve rehber</summary><p>Gezi menüsünden haritayı aç ve bir durak seç. Yaklaşmak için “Yakından gör”, yürümek için “Burada yürü” düğmesini kullan. E ile istasyonu aç. Tahmin yaz, deneyi çalıştır ve değişimin yönünü yorumla. 3B modeller şematiktir.</p></details>
    <button id="ride">Hız trenine bin</button>
    <div class="lab-task"><p id="task"></p><button id="askGuide">İpucu</button><p id="hint" role="status" hidden></p></div>
    <label>Çalışma biçimi<select id="challenge"><option value="free">Serbest deney</option><option value="target">Hedefe ulaş</option></select></label>
    <small id="target"></small>
    <label><span id="parameter"></span><input type="range" id="variable"></label>
    <label id="extraInput" hidden><span id="secondLabel"></span><input type="range" id="secondary"></label>
    <button id="conditions" hidden></button>
    <label id="guessLabel">Tahmin<input id="guess" inputmode="decimal" placeholder="Sayısal değer"></label>
    <div class="field-row"><button id="run">Deneyi çalıştır</button><button id="repeat">Sıfırla</button></div>
    <p id="result" role="status"></p>
    <details id="model" hidden><summary>Modeli ve formülü incele</summary><p id="formula"></p></details>
    <canvas id="lens" role="img" aria-describedby="result" hidden width="300" height="124" aria-label="İstasyonun şematik fizik görünümü"></canvas>
    <div id="compare" hidden><label><span id="prediction"></span><select id="conclusion"><option value="">Yorumunu seç</option><option value="1">Artar</option><option value="-1">Azalır</option><option value="0">Değişmez</option></select></label><button id="save">Sonucu kaydet</button></div>
    <button id="fullLab">Tam laboratuvarda incele →</button>
    <div class="field-row"><button id="room">Başarı odam</button><button id="myLab">Kişisel laboratuvarım</button></div>
    </section>
    <section id="journal" hidden><h3 id="historyTitle"></h3>
      <canvas width="640" height="292" id="plot" role="img" aria-describedby="historyTable" aria-label="Son beş denemenin sonuçları, ayrıntılar tabloda"></canvas>
      <div class="table-wrap"><table id="historyTable"></table></div>
      <button id="exportNotes">Ölçümleri indir (CSV)</button>
      <h4>Tamamlanan deneyler</h4><div id="notes"></div><h4>Son ölçümler</h4><ol id="log"></ol></section>
    <section id="environmentPage" hidden>
    <div id="environment"></div>
    <details><summary>Fizik gözlüğü ve zaman</summary>
      <button id="vectors">Vektörleri aç / kapat</button>
      <label>Zaman<select id="time"><option value="1">Normal</option><option value=".25">Ağır çekim</option><option value="0">Duraklat</option></select></label>
      <button id="frame">Bir kare ilerlet</button>
      <canvas id="trace" width="280" height="68" aria-label="Monoray sürat grafiği"></canvas>
      <small id="traceText"></small>
    </details>
    </section><section id="classroom" hidden></section>`;
  function page(id) {
    for (const button of panel.querySelectorAll('[data-page]')) {
      const key = button.dataset.page;
      const section = find(key === 'environment' ? 'environmentPage' : key);
      button.setAttribute('aria-controls', section.id);
      button.setAttribute('aria-pressed', String(key === id));
      section.hidden = key !== id;
      const details = section.querySelector('details');
      if (details && key === id && key !== 'experiment') details.open = true;
    }
    if (id === 'journal') renderNotes();
    panel.scrollTop = 0;
  }
  panel.querySelectorAll('[data-page]').forEach((b) => (b.onclick = () => page(b.dataset.page)));
  find('exportNotes').onclick = () => {
    const url = URL.createObjectURL(
      new Blob([journalCSV(records, stations)], { type: 'text/csv;charset=utf-8' })
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'kordon-olcumler.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  find('fullLab').onclick = () => api.fullLab(station().simCode);
  const filtered = () =>
    stations.filter((s) => !find('gradeFilter').value || s.grade === +find('gradeFilter').value);
  function applyFilter() {
    const list = filtered();
    for (const [i, option] of Array.from(find('station').options).entries())
      option.hidden = !list.includes(stations[i]);
    return list;
  }
  find('gradeFilter').onchange = () => select(stations.indexOf(applyFilter()[0]));
  find('nextStop').onclick = () => {
    const list = filtered();
    select(stations.indexOf(list[(list.indexOf(station()) + 1) % list.length]));
  };
  const tools = find('quayTools'),
    menu = find('quayMenu');
  function showMenu(show) {
    menu.hidden = !show;
    tools.setAttribute('aria-expanded', String(show));
  }
  tools.onclick = () => {
    showMenu(menu.hidden);
    (menu.hidden ? tools : find('map')).focus({ preventScroll: true });
  };
  shell.addEventListener('click', (e) => {
    if (!menu.hidden && !tools.contains(e.target)) {
      if (menu.contains(document.activeElement)) tools.focus({ preventScroll: true });
      showMenu(false);
    }
  });
  shell.addEventListener('focusin', (e) => {
    if (!menu.hidden && !menu.contains(e.target) && e.target !== tools) showMenu(false);
  });
  function formula(show) {
    find('model').open = false;
    find('model').hidden = !show;
    find('formula').textContent = show ? station().formula : '';
  }
  const environmentControls = {
    park: 'planet',
    bridge: 'planet',
    sport: 'planet',
    rocket: 'planet',
    dam: 'planet',
    race: 'mu',
    air: 'rho',
    sound: 'temp',
    wind_power: 'rho'
  };
  find('conditions').onclick = () => {
    page('environment');
    find(environmentControls[station().id]).focus();
  };
  renderNotes();
  find('drive').onclick = () => {
    close();
    api.drive();
  };
  function hint() {
    const s = station();
    find('hint').hidden = false;
    find('hint').textContent = s.hint;
    find('hint').scrollIntoView({ block: 'nearest' });
  }
  find('askGuide').onclick = hint;
  function progress() {
    const done = stations.filter((s) => notes[s.id]);
    find('progress').textContent =
      `Günün deneyi · ${stations[day % stations.length].name}  /  ${done.length}⁄${stations.length} tamamlandı`;
    find('notes').textContent =
      done.map((s) => s.name + ' · ' + notes[s.id]).join(' • ') ||
      'Bir deneyi tamamlamak için sonucu yorumla ve kaydet.';
  }
  function goal() {
    const s = station();
    if (s.id === 'wind_power') return s.solve(3 + (day % 9) * 0.5, settings);
    const n = Math.round((s.high - s.low) / s.step);
    const step = 1 + ((selected * 3 + day) % Math.max(1, n - 1));
    return s.solve(s.low + step * s.step, settings);
  }
  find('challenge').onchange = reset;
  function reset() {
    formula(false);
    const control = environmentControls[station().id];
    const gravity = 'g = ' + format(settings.gravity) + ' m/s²';
    const values = {
      planet: gravity,
      mu: 'μ = ' + format(settings.friction) + ' · ' + gravity,
      rho: 'ρ = ' + format(settings.density) + ' kg/m³',
      temp: format(settings.temp) + ' °C'
    };
    find('conditions').hidden = !control;
    if (control) find('conditions').textContent = values[control] + ' · Çevrede değiştir';
    const extra = station().secondary;
    settings.secondary = extra ? +find('secondary').value : undefined;
    find('extraInput').hidden = !extra;
    if (extra)
      find('secondLabel').textContent = extra.label + ' · ' + format(settings.secondary) + ' ' + extra.unit;
    find('lens').hidden = true;
    find('hint').hidden = true;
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
    if (!filtered().includes(s)) {
      find('gradeFilter').value = '';
      applyFilter();
    }
    find('curriculum').textContent = s.grade + '. sınıf · ' + s.code + ' · ' + s.topic;
    find('task').textContent = s.question;
    if (s.secondary) {
      const { min, max, step, initial } = s.secondary;
      Object.assign(find('secondary'), { min, max, step, value: initial });
    }
    Object.assign(find('variable'), { min: s.low, max: s.high, step: s.step, value: s.initial });
    find('guessLabel').firstChild.nodeValue = 'Tahmin (' + s.output + ')';
    reset();
    if (focus) api.focus(s);
  }
  const open = () => {
    panel.hidden = false;
    page('experiment');
    shell.querySelector('#fieldButton').setAttribute('aria-expanded', 'true');
    panel.scrollTop = 0;
    find('station').focus({ preventScroll: true });
    api.hideQuests();
    progress();
  };
  const close = () => {
    showMenu(false);
    const hadFocus = panel.contains(document.activeElement);
    panel.hidden = true;
    shell.querySelector('#fieldButton').setAttribute('aria-expanded', 'false');
    find('mapList').close();
    if (hadFocus) shell.querySelector('#fieldButton').focus({ preventScroll: true });
  };
  shell.querySelector('#fieldButton').onclick = () => (panel.hidden ? open() : close());
  find('fieldClose').onclick = close;
  find('station').onchange = (e) => select(+e.target.value);
  find('overlook').onclick = () => {
    api.overlook();
    close();
  };
  find('go').onclick = () => {
    api.focus(station());
    close();
  };
  find('walk').onclick = () => {
    api.walk(station());
    close();
  };
  const map = find('districtMap');
  const sites = [
    ...api.campus().map((c) => ({
      campusId: c.id,
      name: c.name,
      x: c.pos[0],
      z: c.pos[2],
      visit: () => {
        close();
        api.visit(c.id);
      }
    })),
    ...stations.map((s, i) => ({
      ...s,
      visit: () => {
        select(i);
        find('mapList').close();
      }
    }))
  ];
  const px = (x) => (x + 206) * 1.92,
    py = (z) => (z + 210) * 1.12;
  function drawMap() {
    const ctx = map.getContext('2d');
    ctx.fillStyle = '#0b3949';
    ctx.fillRect(0, 0, 920, 432);
    ctx.strokeStyle = '#215263';
    ctx.lineWidth = 1;
    for (let x = 0; x < 920; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 432);
      ctx.stroke();
    }
    for (let y = 0; y < 432; y += 43) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(920, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#44807c';
    ctx.lineWidth = 10;
    // Render the same raster the pedestrian route planner uses.
    const terrain = api.terrain();
    if (terrain) {
      for (let z = -210; z <= 174; z += 2)
        for (let x = -205; x < 254; x += 2) {
          const t = terrain.tile(x, z);
          if (!t) continue;
          ctx.fillStyle = t === 1 ? '#327369' : '#265458';
          ctx.fillRect(px(x), py(z), 4, 2.5);
        }
    }
    ctx.beginPath();
    ctx.moveTo(px(125), py(28));
    ctx.lineTo(px(221), py(28));
    ctx.moveTo(px(221), py(-175));
    ctx.lineTo(px(221), py(144));
    ctx.stroke();
    const pos = api.position(),
      goal = station();
    if (pos) {
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = '#ffca70';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px(pos.x), py(pos.z));
      const path = api.path(pos, goal) || [];
      for (const [x, z] of path) ctx.lineTo(px(x), py(z));
      if (path.length) ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffca70';
      ctx.beginPath();
      ctx.arc(px(pos.x), py(pos.z), 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 16px system-ui';
    ctx.textAlign = 'center';
    const count = stations.filter(
      (s) => !find('mapFilter').value || s.topic === find('mapFilter').value
    ).length;
    find('mapSummary').textContent =
      'Seçili durak · ' +
      goal.name +
      ' · ' +
      count +
      ' istasyon. Haritayı büyütebilir veya aşağıdaki listeden seçim yapabilirsin.';
    sites.forEach((c) => {
      c.width = 0;
      if (c.topic && find('mapFilter').value && c.topic !== find('mapFilter').value) return;
      const i = stations.findIndex((s) => s.id === c.id),
        x = px(c.x),
        y = py(c.z) + (c.campusId === 'museum' ? -22 : 0);
      const w = i < 0 ? Math.min(165, ctx.measureText(c.name).width + 24) : 44;
      ctx.fillStyle = c.id === goal.id ? '#ffca70' : notes[c.id] ? '#69dfbc' : '#f0f4ed';
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - 19, w, 38, 3);
      ctx.fill();
      ctx.fillStyle = '#123846';
      ctx.fillText(i < 0 ? c.name : i + 1, x, y, w - 8);
      c.width = w;
      c.cy = y;
    });
  }
  find('mapFilter').onchange = () => {
    for (const [i, b] of Array.from(find('east').children).entries())
      b.hidden = !!find('mapFilter').value && stations[i].topic !== find('mapFilter').value;
    drawMap();
  };
  find('zoomMap').onclick = () => {
    const zoom = map.classList.toggle('zoom');
    find('zoomMap').textContent = zoom ? 'Haritayı küçült' : 'Haritayı büyüt';
    map.parentElement.scrollLeft = zoom ? map.parentElement.scrollWidth : 0;
  };
  map.onclick = (e) => {
    const rect = map.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * 920) / rect.width,
      y = ((e.clientY - rect.top) * 432) / rect.height;
    // Zoom the compact overview before hit testing so neighbouring targets
    // never shrink below 44 CSS pixels on a phone.
    if (rect.width < 920) {
      find('zoomMap').click();
      map.parentElement.scrollLeft = (x * map.clientWidth) / 920 - rect.width / 2;
      return;
    }
    sites
      .find(
        (c) =>
          c.width &&
          Math.abs(px(c.x) - x) <= Math.max(c.width / 2, (22 * 920) / rect.width) &&
          Math.abs(c.cy - y) <= Math.max(19, (22 * 432) / rect.height)
      )
      ?.visit();
  };
  find('map').onclick = () => {
    open();
    drawMap();
    find('mapList').showModal();
    if (map.clientWidth < 920 && !map.classList.contains('zoom')) find('zoomMap').click();
  };
  find('mapClose').onclick = () => find('mapList').close();
  find('route').onclick = () => {
    route = !route;
    find('route').textContent = route ? 'Rotayı kaldır' : 'Rota çiz';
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
    b.textContent = i + 1 + ' · ' + s.name;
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
  find('secondary').oninput = find('variable').oninput = reset;
  find('repeat').onclick = () => select(selected, false);
  find('run').onclick = () => {
    formula(false);
    trial = null;
    find('lens').hidden = find('compare').hidden = true;
    find('conclusion').value = '';
    const raw = find('guess').value.trim().replace(',', '.');
    if (!raw || !Number.isFinite(+raw) || Math.abs(+raw) > 1e12) {
      find('result').textContent = 'Önce sayısal bir tahmin yaz.';
      return;
    }
    const s = station(),
      x = +find('variable').value,
      y = s.solve(x, settings);
    api.run(s, x, y);
    formula(true);
    const { from, to, direction } = stationComparison(s, x, settings);
    find('prediction').textContent =
      s.parameter +
      ' ' +
      format(from) +
      ' ' +
      s.unit +
      ' değerinden ' +
      format(to) +
      ' ' +
      s.unit +
      ' değerine çıktığında diğer koşullar sabitken sonuç ne olur?';
    trial = {
      x,
      y,
      secondary: settings.secondary,
      secondaryUnit: s.secondary?.unit,
      gravity: settings.gravity,
      density: settings.density,
      friction: settings.friction,
      temp: settings.temp,
      guess: +raw,
      direction
    };
    record(s.name, format(x) + ' ' + s.unit + ' → ' + format(y) + ' ' + s.output, { id: s.id, ...trial });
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

    api.complete(s.id, trial);
    trial = null;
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
    get visible() {
      return !panel.hidden;
    },
    get route() {
      return route;
    },
    open,
    close,
    settings,
    reset,
    select,
    station,
    record,
    hint,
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
