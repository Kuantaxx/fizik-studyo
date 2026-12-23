import { renderComparison } from './field_journal.js';
import { installScenarios } from './field_scenarios.js';
import { districts, quayEast } from './district_layout.js';
import { drawLens } from './lens.js';
import { measurementBook, renderBookList } from '../measurement_book.js';
import { stations, stationComparison } from './stations.js';
import { getFieldLocale, setFieldLocale, t, fieldNumber as format } from './field_i18n.js';
import './field_strings.js';
export function installFieldLab(shell, api) {
  const panel = shell.querySelector('#fieldLab');
  const find = (id) => shell.querySelector('#' + id);
  const book = measurementBook();
  const { records, notes, pending } = book;
  function storageStatus() {
    find('storageStatus').textContent = '';
    find('storageAlert').hidden = pending.size === 0;
    if (pending.size && panel.hidden) api.storageWarning(t('field.title'), t('field.error'));
  }
  function record(title, value, data = {}) {
    book.add({ source: 'city', title, value, ...data });
    storageStatus();
    renderNotes();
  }
  const lastBrake = () => records.find((r) => r.scenario === 'brake' && Number.isFinite(r.speed));
  function renderNotes() {
    find('roadLab').hidden = !lastBrake();
    find('storageLimit').textContent = t('field.limit', { limit: book.limit });
    renderComparison(find, records, station());
    find('exportNotes').disabled = !records.length;
    find('exportJSON').disabled = !records.length && !Object.keys(notes).length;
    renderBookList(find('log'));
  }
  const day = Math.floor(Date.now() / 86400000);
  let route = false;
  let selected = day % stations.length,
    trial = null,
    history = [],
    nextSample = 0;
  const station = () => stations[selected];

  const settings = { rate: 1, step: 0, gravity: 10, friction: 0.7, density: 1.225, temp: 20 };
  panel.innerHTML = `
    <div class="field-head"><strong data-msg="title"></strong><select id="fieldLocale" aria-label="Dil / Language"><option value="tr">TR</option><option value="en">EN</option></select><button type="button" id="fieldClose" data-aria="close">×</button></div>
    <p id="classBanner" role="status" hidden data-msg="paused"></p>
    <nav class="field-tabs" data-aria="tabs">
      <button type="button" data-page="experiment" data-msg="experiment"></button><button type="button" data-page="environment" data-msg="environment"></button>
      <button type="button" data-page="journal" data-msg="journal"></button><button type="button" data-page="classroom" data-msg="class"></button>
    </nav>
    <div id="storageStatus" role="status"></div>
    <aside id="storageAlert" hidden>
      <p role="alert" data-msg="error"></p>
      <button type="button" id="retryStorage" data-msg="retry"></button>
      <button type="button" id="backupCSV">CSV</button>
      <button type="button" id="backupJSON">JSON</button>
    </aside>
    <section id="experiment">
    <small id="progress"></small>
    <div class="field-row" id="scenarioTools">
      <select id="scenario" data-aria="scenario">
        <option value="direct" data-msg="scenario"></option>
        <option value="rain" data-msg="rain"></option>
        <option value="energy" data-msg="energy"></option>
        <option value="drive" data-msg="road"></option>
        <option value="impact" data-msg="impact"></option>
        <option value="cargo" data-msg="cargo"></option>
      </select>
      <button type="button" id="startScenario" hidden data-msg="begin"></button>
    </div>
    <small id="scenarioHint" role="status"></small>
    <div class="field-row"><select id="gradeFilter" data-aria="grades"><option value="" data-msg="allGrades"></option>
      ${[9, 10, 11, 12].map((n) => `<option value="${n}">${n}. sınıf</option>`).join('')}</select>
      <button type="button" id="nextStop" data-msg="next"></button></div>
    <label><span data-msg="station"></span><select id="station">${stations.map((s, i) => `<option value="${i}">${i + 1} · ${s.name}</option>`).join('')}</select></label>
    <small id="curriculum"></small><div class="field-row"><button type="button" id="go" data-msg="go"></button><button type="button" id="walk" data-msg="walk"></button></div>
    <dialog id="mapList" data-aria="mapLabel">
      <div class="field-head"><strong data-msg="mapTitle"></strong><button type="button" id="mapClose" data-msg="close"></button></div>
      <label><span data-msg="topic"></span><select id="mapFilter"><option value="" data-msg="topics"></option>${[...new Set(stations.map((s) => s.topic))].map((t) => `<option>${t}</option>`).join('')}</select></label>
      <button type="button" id="zoomMap">Haritayı büyüt</button><div class="map-window"><canvas id="districtMap" width="920" height="432" role="img" data-aria="overview" aria-describedby="mapSummary"></canvas></div>
      <p id="mapSummary" role="status"></p>
      <div class="map-body"><section><h3 data-msg="campus"></h3><div id="west"></div></section>
      <section><h3 data-msg="title"></h3><div id="east"></div></section></div>
    </dialog>
    <details><summary data-msg="intro"></summary><p data-msg="help"></p></details>
    <button type="button" id="ride" data-msg="ride"></button>
    <div class="lab-task"><p id="task"></p><button type="button" id="askGuide" data-msg="hint"></button><p id="hint" role="status" hidden></p></div>
    <label><span data-msg="mode"></span><select id="challenge"><option value="free" data-msg="free"></option><option value="target" data-msg="target"></option></select></label>
    <small id="target"></small>
    <label><span id="parameter"></span><input type="range" id="variable"></label>
    <label id="extraInput" hidden><span id="secondLabel"></span><input type="range" id="secondary"></label>
    <button type="button" id="conditions" hidden></button>
    <label id="guessLabel">Tahmin<input id="guess" inputmode="decimal" placeholder="Sayısal değer"></label>
    <div class="field-row"><button type="button" id="run" data-msg="run"></button><button type="button" id="repeat" data-msg="reset"></button></div>
    <p id="result" role="status"></p>
    <button type="button" id="rainRepeat" hidden data-msg="wetButton"></button>
    <details id="model" hidden><summary data-msg="model"></summary><p id="formula"></p></details>
    <canvas id="lens" role="img" aria-describedby="result" hidden width="300" height="124" aria-label="İstasyonun şematik fizik görünümü"></canvas>
    <div id="compare" hidden><label><span id="prediction"></span><select id="conclusion"><option value="" data-msg="choose"></option><option value="1" data-msg="more"></option><option value="-1" data-msg="less"></option><option value="0" data-msg="same"></option></select></label><button type="button" id="save" data-msg="save"></button></div>
    <button type="button" id="fullLab" data-msg="full"></button>
    <div class="field-row"><button type="button" id="room" data-msg="room"></button><button type="button" id="myLab" data-msg="lab"></button></div>
    </section>
    <section id="journal" hidden><button type="button" id="roadLab" hidden data-msg="roadLab"></button><h3 id="historyTitle"></h3>
      <canvas width="640" height="292" id="plot" role="img" aria-describedby="historyTable" data-aria="plot"></canvas>
      <div class="table-wrap"><table id="historyTable"></table></div>
      <p id="storageLimit"></p>
      <button type="button" id="exportNotes" data-msg="csv"></button> <button type="button" id="exportJSON" data-msg="json"></button>
      <h4 data-msg="completed"></h4><div id="notes"></div><h4 data-msg="recent"></h4><ol id="log"></ol></section>
    <section id="environmentPage" hidden>
    <div id="environment"></div>
    <details><summary data-msg="timeTitle"></summary>
      <button type="button" id="vectors" data-msg="vectors"></button>
      <label><span data-msg="time"></span><select id="time"><option value="1" data-msg="normal"></option><option value=".25" data-msg="slow"></option><option value="0" data-msg="pause"></option></select></label>
      <button type="button" id="frame" data-msg="step"></button>
      <canvas id="trace" width="280" height="68" data-aria="trace"></canvas>
      <small id="traceText"></small>
    </details>
    </section><section id="classroom" hidden></section>`;
  let resultKey = '',
    resultValues = {},
    missed = false;
  function report(key, values = {}) {
    resultKey = key;
    resultValues = values;
    const resEl = find('result');
    resEl.classList.remove('is-exact', 'is-close', 'is-miss');
    let text = values;
    let extra = '';
    if (key === 'field.result') {
      const diff = Math.abs(values.y - values.guess);
      const pct = Math.abs(values.y) > 1e-9 ? (diff / Math.abs(values.y)) * 100 : diff === 0 ? 0 : null;
      text = {
        value: format(values.y) + ' ' + station().output,
        difference: format(diff) + ' ' + station().output
      };
      if (pct !== null) {
        extra = ' (' + (getFieldLocale() === 'en' ? format(pct, 1) + '%' : '%' + format(pct, 1)) + ')';
        resEl.classList.add(pct <= 1 ? 'is-exact' : pct <= 10 ? 'is-close' : 'is-miss');
      }
    }
    resEl.textContent = key ? t(key, text) + extra + (missed ? ' · ' + t('field.miss') : '') : '';
  }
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
  find('exportNotes').onclick = find('backupCSV').onclick = () => book.download('csv');
  find('exportJSON').onclick = find('backupJSON').onclick = () => book.download('json');
  find('retryStorage').onclick = () => {
    book.retry();
    storageStatus();
    if (!pending.size) {
      if (resultKey === 'field.session') report('');
      find('storageStatus').textContent = t('field.restored');
    }
  };
  find('fullLab').onclick = () => {
    const s = station(),
      x = +find('variable').value;
    api.fullLab(s, x, { ...settings }, find('lens').hidden ? null : s.solve(x, settings));
  };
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
  function syncCompletionMarks() {
    stations.forEach((s, i) => {
      const prefix = (notes[s.id] ? '✓ ' : '') + (i + 1) + ' · ' + s.name;
      const opt = find('station').options[i];
      if (opt) opt.textContent = prefix;
      const stop = find('east').children[i];
      if (stop) {
        const location = document.createElement('small');
        location.textContent = districts[s.district][getFieldLocale()];
        stop.replaceChildren(document.createTextNode(prefix), location);
        stop.style.borderInlineStart =
          '4px solid #' + districts[s.district].color.toString(16).padStart(6, '0');
      }
    });
  }
  function progress() {
    const done = stations.filter((s) => notes[s.id]);
    find('progress').textContent = t('field.progress', {
      name: stations[day % stations.length].name,
      done: done.length,
      total: stations.length
    });
    find('notes').textContent = done.map((s) => s.name + ' · ' + notes[s.id]).join(' • ') || t('field.empty');
    syncCompletionMarks();
  }
  function goal() {
    const s = station();
    if (s.id === 'wind_power') return s.solve(3 + (day % 9) * 0.5, settings);
    const n = Math.round((s.high - s.low) / s.step);
    const step = 1 + ((selected * 3 + day) % Math.max(1, n - 1));
    return s.solve(s.low + step * s.step, settings);
  }
  find('challenge').onchange = reset;
  function describe() {
    const s = station();
    find('curriculum').textContent = t('field.grade', { n: s.grade }) + ' · ' + s.code + ' · ' + s.topic;
    find('curriculum').textContent += ' · ' + districts[s.district][getFieldLocale()];
    find('task').textContent = s.question;
    find('guessLabel').firstChild.nodeValue = t('field.guess') + ' (' + s.output + ')';
    find('parameter').textContent = s.parameter + ' · ' + format(+find('variable').value) + ' ' + s.unit;
    const control = environmentControls[station().id];
    const gravity = 'g = ' + format(settings.gravity) + ' m/s²';
    const values = {
      planet: gravity,
      mu: 'μ = ' + format(settings.friction) + ' · ' + gravity,
      rho: 'ρ = ' + format(settings.density) + ' kg/m³',
      temp: format(settings.temp) + ' °C'
    };
    find('conditions').hidden = !control;
    if (control) find('conditions').textContent = values[control] + ' · ' + t('field.adjust');
    const extra = station().secondary;
    settings.secondary = extra ? +find('secondary').value : undefined;
    find('extraInput').hidden = !extra;
    if (extra)
      find('secondLabel').textContent = extra.label + ' · ' + format(settings.secondary) + ' ' + extra.unit;

    find('target').textContent =
      find('challenge').value === 'target'
        ? t('field.goal', { value: format(goal()) + ' ' + station().output })
        : '';
  }
  function reset() {
    describe();
    formula(false);
    missed = false;
    trial = null;
    find('lens').hidden = true;
    find('hint').hidden = true;
    find('compare').hidden = true;
    find('conclusion').value = '';
    find('guess').value = '';
    report('');
  }
  let scenarios;
  function select(i, focus = true) {
    scenarios?.clear();
    selected = i;
    const s = station();
    find('ride').hidden = i !== 0;
    find('station').value = i;
    if (!filtered().includes(s)) {
      find('gradeFilter').value = '';
      applyFilter();
    }
    if (s.secondary) {
      const { min, max, step, initial } = s.secondary;
      Object.assign(find('secondary'), { min, max, step, value: initial });
    }
    Object.assign(find('variable'), { min: s.low, max: s.high, step: s.step, value: s.initial });
    reset();
    if (focus) api.focus(s);
  }
  const open = () => {
    panel.hidden = false;
    storageStatus();
    renderNotes();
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
      id: s.id,
      x: s.x,
      z: s.z,
      get topic() {
        return s.topic;
      },
      visit: () => {
        select(i);
        find('mapList').close();
      }
    }))
  ];
  const px = (x) => (x + 206) * 1.77,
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
        for (let x = -205; x <= quayEast; x += 2) {
          const t = terrain.tile(x, z);
          if (!t) continue;
          ctx.fillStyle = t === 1 ? '#327369' : '#265458';
          ctx.fillRect(px(x), py(z), 4, 2.5);
        }
    }
    ctx.beginPath();
    ctx.moveTo(px(125), py(28));
    ctx.lineTo(px(221), py(28));
    ctx.moveTo(px(266), py(-242));
    ctx.lineTo(px(221), py(-242));
    ctx.lineTo(px(221), py(156));
    ctx.lineTo(px(180), py(156));
    ctx.lineTo(px(180), py(72));
    ctx.lineTo(px(124), py(72));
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
    find('mapSummary').textContent = t('field.summary', { name: goal.name, count });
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
    find('zoomMap').textContent = t(zoom ? 'field.shrink' : 'field.zoom');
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
    find('route').textContent = t(route ? 'field.clearRoute' : 'field.route');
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
  find('guess').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      find('run').click();
    }
  });
  find('repeat').onclick = () => select(selected, false);
  find('run').onclick = () => {
    formula(false);
    trial = null;
    find('lens').hidden = find('compare').hidden = true;
    find('conclusion').value = '';
    missed = false;
    const raw = find('guess').value.trim().replace(',', '.');
    if (!raw || !Number.isFinite(+raw) || Math.abs(+raw) > 1e12) {
      report('field.invalid');
      return;
    }
    const s = station(),
      x = +find('variable').value,
      y = s.solve(x, settings);
    api.run(s, x, y);
    formula(true);
    const { from, to, direction } = stationComparison(s, x, settings);
    prediction(s, from, to);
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
    const targetVal = goal();
    missed = find('challenge').value === 'target' && Math.abs(y - targetVal) > Math.max(1e-6, Math.abs(targetVal) * 0.03);
    report('field.result', { y, guess: trial.guess });
    scenarios.observe(s, trial);
    drawLens(find('lens'), s, x, y, settings);
    find('lens').hidden = false;

    if (missed) trial = null;
    find('compare').hidden = missed;
    find(pending.size ? 'storageAlert' : 'result').scrollIntoView({ block: 'start' });
  };
  find('save').onclick = () => {
    if (!trial) return;
    if (find('conclusion').value !== String(trial.direction)) {
      report('field.again');
      return;
    }
    const s = station();
    notes[s.id] = format(trial.x) + ' ' + s.unit + ' → ' + format(trial.y) + ' ' + s.output;
    book.saveNotes();
    storageStatus();

    api.complete(s.id, trial);
    trial = null;
    progress();
    report(pending.size ? 'field.session' : 'field.saved', { value: notes[s.id] });
    if (pending.size) find('storageAlert').scrollIntoView({ block: 'start' });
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
  function prediction(s, from, to) {
    find('prediction').textContent = t('field.question', {
      label: s.parameter,
      from: format(from) + ' ' + s.unit,
      to: format(to) + ' ' + s.unit
    });
  }
  function translate() {
    panel.lang = getFieldLocale();
    panel.setAttribute('aria-label', t('field.title'));
    find('quayMenu').lang = panel.lang;
    find('quayTools').lang = panel.lang;
    find('quayMenu').setAttribute('aria-label', t('field.explore'));
    const mode = find('cityLearningMode');
    mode.setAttribute('aria-label', t('field.modeLabel'));
    mode.lang = panel.lang;
    mode.options[0].textContent = t('field.freeCity');
    mode.options[1].textContent = t('field.lesson');
    find('fieldButtonLabel').textContent = t('field.open');
    find('quayTools').title = t('field.explore');
    find('cityDailyLabel').textContent = t('field.dailyLabel');
    find('cityDailyAction').textContent = t('field.dailyAction');
    find('cityDailyTitle').textContent = stations[day % stations.length].name;
    find('fieldLocale').value = panel.lang;
    panel.querySelectorAll('[data-msg]').forEach((el) => (el.textContent = t('field.' + el.dataset.msg)));
    panel
      .querySelectorAll('[data-aria]')
      .forEach((el) => el.setAttribute('aria-label', t('field.' + el.dataset.aria)));
    find('guess').placeholder = t('field.number');
    find('trace').setAttribute('aria-describedby', 'traceText');
    for (const [id, k] of Object.entries({
      quayToolsLabel: 'tools',
      map: 'map',
      drive: 'drive',
      overlook: 'view',
      route: route ? 'clearRoute' : 'route',
      zoomMap: map.classList.contains('zoom') ? 'shrink' : 'zoom'
    })) {
      find(id).textContent = t('field.' + k);
    }
    for (const o of find('gradeFilter').options)
      if (o.value) o.textContent = t('field.grade', { n: o.value });
    syncCompletionMarks();
    [...new Set(stations.map((s) => s.topic))].forEach(
      (topic, i) => (find('mapFilter').options[i + 1].textContent = topic)
    );
    describe();
    progress();
    renderNotes();
    if (!find('hint').hidden) find('hint').textContent = station().hint;
    if (!find('lens').hidden) {
      const s = station(),
        x = +find('variable').value;
      find('formula').textContent = s.formula;
      drawLens(find('lens'), s, x, s.solve(x, settings), settings);
      const { from, to } = stationComparison(s, x, settings);
      prediction(s, from, to);
    }
    report(resultKey, resultValues);
    if (find('storageStatus').textContent) find('storageStatus').textContent = t('field.restored');
  }
  find('fieldLocale').onchange = (event) => {
    setFieldLocale(event.target.value);
    translate();
    scenarios.refresh();
    api.refreshLanguage();
  };
  scenarios = installScenarios({ find, select, record, settings, page, lastBrake }, api);
  select(selected, false);
  translate();
  return {
    page,
    setLesson(enabled) {
      if (enabled && find('scenario').value === 'cargo') scenarios.clear();
      find('scenario').querySelector('[value=cargo]').hidden = enabled;
      find('scenario').querySelector('[value=cargo]').disabled = enabled;
    },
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
    sample(elapsed, v) {
      if (panel.hidden || find('environmentPage').hidden || elapsed < nextSample) return;
      nextSample = elapsed + 0.2;
      history.push(v);
      if (history.length > 70) history.shift();
      const c = find('trace').getContext('2d');
      c.clearRect(0, 0, 280, 68);
      c.strokeStyle = '#16b8a0';
      c.lineWidth = 2;
      c.beginPath();
      history.forEach((speed, i) => c.lineTo(i * 4, 66 - speed * 1.7));
      c.stroke();
      find('traceText').textContent = t('field.sample', { speed: format(v), count: history.length });
    }
  };
}
