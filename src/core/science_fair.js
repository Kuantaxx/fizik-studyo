import { buildCourseProjects } from '../sims/course_projects.js';
import { SIM_CATALOG_MANIFEST } from '../sims/catalog_manifest.js';
import { UNIT_PROJECTS } from '../sims/grade9/unit_projects.js';

const COURSE_PROJECTS = buildCourseProjects(SIM_CATALOG_MANIFEST);

export const STATIONS = [
  ['FİZ.9.1.1', 'Gözlem', 'Sergiyi aç', 'İki olayı gözlemle. Üç disiplinle bağ kur ve fiziği kendi sözlerinle tanımla.', ''],
  ['FİZ.9.1.2', 'Sınıflandırma', 'Müzeyi düzenle', 'İki olayı aynı vitrinde, birini ayrı sergile. Seçimlerini gerekçelendir.', 'Tanımındaki hangi etkileşim seçtiğin iki olayda da var?'],
  ['FİZ.9.1.3', 'Bilim tarihi', 'Gazeteyi hazırla', 'İki araştırmacının nasıl kanıt topladığını karşılaştır. Bir bulgunun bugünkü etkisini yaz.', 'Müzendeki bir olayı araştırmak için kimin yöntemini kullanırdın?'],
  ['FİZ.9.1.4', 'Kariyer', 'Bir mesleği tanıt', 'Bir kurum seç. Sorunu araştır, kaynağını değerlendir ve kendi gelişim hedefini belirle.', 'İncelediğin yöntemlerden hangisi seçtiğin kurumda işe yarayabilir?']
].map(([code, name, title, brief, bridge], index) => ({ code, name, title, brief, bridge, index }));

const KEY = 'fizik-studyo.festival.v1';
const fresh = () => ({ title: '', author: '', reflection: '', drafts: {}, entries: {} });
const esc = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const emptyTitle = 'Bilim portfolyom';
const closingQuestion = 'İlk fizik tanımına dön. Hangi gözlem, araştırmacı veya meslek fikrini değiştirdi? Şimdi neyi araştırmak istersin?';

const festival = {
  unit: 1, name: 'Fizik Bilim Şenliği', product: emptyTitle, closing: closingQuestion, stations: STATIONS,
  brief: 'Bir fizik gözleminden yola çık, araştırmacıların izini sür ve bir mesleği keşfet. Dört çalışmanı kendi bilim portfolyonda birleştir.'
};
export const PROJECTS = [festival, ...UNIT_PROJECTS, ...COURSE_PROJECTS];

function load(storage, key) {
  try {
    const data = JSON.parse(storage.getItem(key));
    if (data?.drafts && data.entries && ['title', 'author', 'reflection'].every(key => typeof data[key] === 'string')) return data;
  } catch {}
  return null;
}

export function createFairStore(session, local, project = festival) {
  const key = project === festival ? KEY : 'fizik-studyo.project.' + (project.grade || 9) + '.' + project.unit + '.v1';
  const { stations } = project;
  const remembered = load(local, key);
  let data = remembered || load(session, key) || fresh();
  let keep = Boolean(remembered);
  let failed = false;
  function isComplete(station) {
    const entry = data.entries[station.code];
    if (!entry) return false;
    if (project === festival || !station.index) return true;
    const prior = data.entries[stations[station.index - 1].code];
    return Boolean(entry.connection?.trim() && prior?.evidence?.includes(entry.cited));
  }
  function save() {
    try {
      (keep ? local : session).setItem(key, JSON.stringify(data));
      failed = false;
    } catch { failed = true; }
    return !failed;
  }
  return {
    get data() { return data; },
    get keep() { return keep; },
    get message() {
      if (failed) return 'Tarayıcı kayda izin vermedi. Sayfadan çıkmadan çalışmanı indir.';
      return keep ? 'Bu tarayıcıyı kullananlar çalışmanı görebilir.' : 'Sekmeyi kapatana kadar taslakların burada kalır.';
    },
    get failed() { return failed; },
    isComplete,
    get count() { return stations.filter(isComplete).length; },
    get next() { return stations.find(s => !isComplete(s)); },
    save,
    remember(value) {
      if (keep === value) return;
      keep = value;
      if (!save()) {
        keep = !value;
        return;
      }
      try { (keep ? session : local)?.removeItem(key); }
      catch {
        // Local data takes precedence on reload while it still exists.
        keep = true;
        failed = true;
      }
    },
    clear() {
      data = fresh();
      keep = failed = false;
      for (const storage of [session, local]) {
        try { storage?.removeItem(key); } catch { failed = true; }
      }
    },
    submit(code, sheet, connection = '', cited = '') {
      const index = stations.findIndex(s => s.code === code);
      if (!sheet.ready || index < 0) return false;
      if (project !== festival && index > 0) {
        const prior = data.entries[stations[index - 1].code];
        if (!connection.trim() || !prior?.evidence?.includes(cited)) return false;
      }
      data.entries[code] = {
        title: sheet.title, connection, cited, evidence: [...sheet.evidence], prompts: [...sheet.prompts],
        answers: sheet.answers.map(answer => answer.trim()), source: sheet.source?.url || ''
      };
      // Retain a valid submission in memory for export if persistence fails.
      return save();
    }
  };
}

const palette = ['#63e6c6', '#f6c96c', '#c9b3ff', '#85d6ff'];
// Small diagrams shared by the station chooser and the offline report.
const projectSymbols = {
  2: [
    'M18 62a42 42 0 0 1 84 0H18zm42 0 19-31M30 50l6 2m24-30v8m30 20-6 2',
    'M22 58h76L86 46m12 12L86 70M22 58V12L10 24m12-12 12 12M22 58l76-46',
    'M10 60h100M18 66h84M26 38h68l-12-12m12 12L82 50M68 18H26l10-10M26 18l10 10',
    'M18 64h58l26-46H44zm0 0 84-46-16-1m16 1-8 14',
    'M15 41a17 17 0 1 0 34 0 17 17 0 1 0-34 0m56 0a17 17 0 1 0 34 0 17 17 0 1 0-34 0M32 9h56L78 2m10 7-10 7',
    'M30 18h60a23 23 0 0 1 0 46H30a23 23 0 0 1 0-46Zm0 11h60a12 12 0 0 1 0 24H30a12 12 0 0 1 0-24ZM60 12v24',
    'M14 70h94M60 12a29 29 0 1 0 .01 0M60 41V12m0 29 26 12m-26-12L36 57M13 33h12M8 43h17'
  ],
  3: [
    'M10 69h100M29 62h62V33H29zm31-52v39L48 38m12 11 12-11',
    'M15 12v57h90V12M15 26h90M60 10v44m-8 0a8 8 0 1 0 16 0 8 8 0 1 0-16 0',
    'M16 20v48h88V20M36 20v32h24V20M16 34h20m24 4h44M26 34V10m55 28V8L70 19M81 8l11 11',
    'M10 48v22h100V48M10 59h100M48 64V15a9 9 0 0 1 18 0v49M48 26h18M77 15h11m-11 12h7m-7 12h11',
    'M60 10v18M38 28h44v32H38zM8 42h104M50 76V55l-6 6m26 15V55l-6 6',
    'M24 29h72v28H24zM60 6v24L50 20m10 10 10-10M60 78V40l-10 10m10-10 10 10',
    'M6 14h22l20 16h24l20-16h22M6 68h22l20-16h24l20 16h22M14 41h85l-8-7m8 7-8 7'
  ],
  4: [
    'M32 10v38a13 13 0 1 0 16 0V10a8 8 0 0 0-16 0M40 60V24M66 18h30M66 32h19M66 46h30M66 60h19',
    'M16 16v52h88V16M16 35h88M48 76V48l-8 8m32 20V48l-8 8',
    'M60 6v70M29 23l62 36M29 59l62-36M49 14l11 9 11-9M49 68l11-9 11 9M30 37l14-5-3-14M90 45l-14 5 3 14',
    'M14 9v60h94M18 14q26 26 84 26M18 65q26-25 84-25',
    'M14 68h92M32 56C10 40 52 30 32 12M60 56C38 40 80 30 60 12M88 56C66 40 108 30 88 12',
    'M10 40 60 8l50 32M22 33v38h76V33M34 34v26h52V34L60 18zM46 60V40h25v20'
  ]
};
const STATION_PHOTOS = {
  observe: 'assets/stations/station-observe.jpg',
  motion: 'assets/stations/station-motion.jpg',
  fluids: 'assets/stations/station-fluids.jpg',
  heat: 'assets/stations/station-heat.jpg',
  optics: 'assets/stations/station-optics.jpg',
  waves: 'assets/stations/station-waves.jpg',
  magnetism: 'assets/stations/station-magnetism.jpg',
  career: 'assets/stations/station-career.jpg'
};
const STATION_PHOTO_KEYS = ['observe', 'motion', 'optics', 'career', 'fluids', 'heat', 'waves', 'magnetism'];

function pickStationPhoto(station, unit, grade) {
  const text = `${station?.name || ''} ${station?.title || ''} ${station?.brief || ''}`.toLocaleLowerCase('tr');
  if (grade === 9 && unit === 1) {
    return [STATION_PHOTOS.observe, STATION_PHOTOS.motion, STATION_PHOTOS.optics, STATION_PHOTOS.career][station.index % 4];
  }
  if (/basınç|sıvı|kaldırma|akışkan|bernoulli|barometre|pascal/.test(text)) return STATION_PHOTOS.fluids;
  if (/ısı|sıcaklık|kalorimetre|genleşme|termometre|hal değişim|enerji/.test(text)) return STATION_PHOTOS.heat;
  if (/dalga|ses|girişim|kırınım|rezonans|frekans|deprem|yay/.test(text)) return STATION_PHOTOS.waves;
  if (/manyet|mıknatıs|indüksiyon|bobin|elektromanyet|transformatör|faraday/.test(text)) return STATION_PHOTOS.magnetism;
  if (/optik|ışık|ayna|mercek|prizma|kırılma|tarih|müze/.test(text)) return STATION_PHOTOS.optics;
  if (/elektrik|devre|akım|atom|kuantum|fotoelektrik|nükleer|uzay|kariyer|meslek|yörünge/.test(text)) return STATION_PHOTOS.career;
  if (/kuvvet|hareket|ivme|hız|vektör|newton|atış|momentum|dairesel|tork|denge|sarkaç/.test(text)) return STATION_PHOTOS.motion;
  if (/gözlem|ölçüm|sınıfla|birim/.test(text)) return STATION_PHOTOS.observe;
  if (grade === 9 && unit === 2) return STATION_PHOTOS.motion;
  if (grade === 9 && unit === 3) return STATION_PHOTOS.fluids;
  if (grade === 9 && unit === 4) return STATION_PHOTOS.heat;
  return STATION_PHOTOS[STATION_PHOTO_KEYS[(station.index + unit) % STATION_PHOTO_KEYS.length]];
}

function stationCardVisual(station, unit, grade) {
  const src = pickStationPhoto(station, unit, grade);
  return `<span class="fair-station-media" aria-hidden="true"><img class="fair-station-img" src="${src}" alt="" loading="lazy" decoding="async" /></span>`;
}

function illustration(index, unit, grade) {
  const art = [
    '<circle cx="49" cy="37" r="24"/><circle cx="49" cy="37" r="17" opacity=".4"/><path d="m66 54 20 19m-52-36h8l6-11 6 22 5-11h6"/>',
    '<path d="M15 20h25v25H15zm0 38h25M50 20h25v25H50zm0 38h25"/><circle cx="98" cy="33" r="14"/><path d="M85 58h26"/>',
    '<path d="M36 62 61 15l26 47zM9 35h41l24 6m0 0 37-20m-37 20 39-6m-39 6 39 8m-39-8 36 22"/>',
    '<circle cx="60" cy="41" r="21"/><ellipse cx="60" cy="41" rx="51" ry="13" transform="rotate(-27 60 41)"/><circle cx="97" cy="16" r="5" fill="currentColor"/><path d="M24 12v12m-6-6h12m62 41v10m-5-5h10"/>'
  ];
  return `<svg aria-hidden="true" viewBox="0 0 120 82" width="116" height="79" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6" style="color:${palette[index % palette.length]}">${grade > 9 ? art[index % art.length] : unit === 1 ? art[index] : `<path d="${projectSymbols[unit][index]}"/>`}</svg>`;
}

// One script-free document for the preview, offline HTML file and print dialog.
export function portfolioHTML(data, project = festival) {
  const { product, stations, unit, name, grade = 9 } = project;
  const title = data.title.trim() || product;
  const parts = stations.map(({ code, name, index, bridge }) => {
    const entry = data.entries[code];
    if (!entry) return '';
    return `<section><header>${illustration(index, unit, grade)}<div><small>${String(index+1).padStart(2,'0')} &nbsp; / &nbsp; ${esc(name)} · ${code}</small>
      <h2>${esc(entry.title)}</h2></div></header>
      ${entry.prompts.map((p, i) => `<h3>${esc(p)}</h3><p>${esc(entry.answers[i])}</p>`).join('')}
      ${entry.cited ? '<aside><strong>Önceki istasyondan seçtiğim kanıt</strong><br>' + esc(entry.cited) + '</aside>' : ''}
      ${entry.connection ? '<h3>' + esc(bridge) + '</h3><p>' + esc(entry.connection) + '</p>' : ''}
      <aside><strong>Kanıtlarım</strong><ul>${entry.evidence.map(e => '<li>' + esc(e) + '</li>').join('')}</ul>
      ${entry.source ? 'Kurum sayfası · ' + esc(entry.source) : ''}</aside></section>`;
  }).join('');
  return `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(title)}</title><style>
  *{box-sizing:border-box}body{margin:0 auto;max-width:840px;color:#183345;font:16px/1.55 system-ui,sans-serif;overflow-wrap:anywhere}
  main{padding:clamp(16px,5vw,46px)}article{background:#102d41;color:white;padding:32px;border-radius:15px}
  small,strong{font-weight:700;color:#096a63}article small{color:#80f1d4}h1,h2{line-height:1.15;margin:10px 0;letter-spacing:-.03em}
  h1{font-size:clamp(28px,6vw,44px)}h2{font-size:23px}h3{font-size:15px;margin:18px 0 4px;color:#2b5364}p{white-space:pre-wrap;margin:0 0 14px}
  section{margin-top:30px}header{display:flex;align-items:center;gap:15px}svg{background:#102d41;flex:none;width:76px;height:60px;border-radius:10px}
  aside{background:#eff7f6;border-left:4px solid #268477;padding:14px 18px;font-size:14px}ul{padding-left:16px;margin:6px 0}li+li{margin-top:6px}
  footer{margin-top:30px;border-top:2px solid #268477;padding-top:16px}
  @media print{@page{size:A4;margin:16mm}main{padding:0}body{font-size:11pt;print-color-adjust:exact;-webkit-print-color-adjust:exact}
  header,h3,h2{break-after:avoid}li,p,footer{break-inside:avoid}section+section{break-before:page}section{margin-top:14px}}
  </style><main><article><small>${name.toLocaleUpperCase('tr')} · ${grade}. SINIF / ${unit}. ÜNİTE</small><h1 id="title">${esc(title)}</h1><div id="author">${esc(data.author)}</div></article>
  ${parts}<footer><h2>${project === festival ? 'Şenlikten bana kalan' : 'Proje kararım'}</h2><p id="reflection">${esc(data.reflection)}</p></footer></main></html>`;
}

function storage(name) {
  try { return window[name]; } catch { return null; }
}

export function createScienceFair(visit, reset, project = festival) {
  const { unit, stations, name, product, closing, grade = 9 } = project;
  const store = createFairStore(storage('sessionStorage'), storage('localStorage'), project);
  let dialog;
  function go(station) {
    dialog?.close();
    if (station) visit(station.code);
    else open(true);
  }
  function open(portfolio = false) {
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.className = 'fair-dialog';
      dialog.setAttribute('aria-labelledby', 'fairTitle');
      dialog.addEventListener('keydown', event => event.stopPropagation());
      dialog.addEventListener('close', () => {
        if (!dialog.open) dialog.remove();
      });
    }
    if (!dialog.isConnected) document.body.append(dialog);
    const { data, next, count } = store;
    const final = portfolio && !next;
    dialog.innerHTML = `
      <div class="fair-top"><div><small>${grade}. SINIF &nbsp; / &nbsp; ${unit}. ÜNİTE · ${stations.length} İSTASYON</small>
      <h2 id="fairTitle">${final ? product : name}</h2></div>
      <button class="fair-close" aria-label="Kapat" autofocus>×</button></div>
      <div class="fair-content"></div>
      <div class="fair-store"><label><input type="checkbox" ${store.keep ? 'checked' : ''}> Bu cihazda sakla</label>
      <span role="status"></span><button class="fair-clear">${project === festival ? 'Yeni şenlik' : 'Yeni proje'}</button></div>`;
    const find = selector => dialog.querySelector(selector);
    const body = find('.fair-content');
    find('.fair-close').onclick = () => dialog.close();
    find('.fair-store span').textContent = store.message;
    find('.fair-store input').onchange = e => {
      store.remember(e.target.checked);
      e.target.checked = store.keep;
      find('.fair-store span').textContent = store.message;
      const note = document.querySelector('.fair-save-note');
      if (note) note.textContent = store.message;
    };
    find('.fair-clear').onclick = () => {
      if (!window.confirm(name + ' için tüm taslaklar ve portfolyo silinsin mi? İndirdiğin dosyalar korunur.')) return;
      store.clear();
      reset();
      open();
    };
    if (!final) {
      body.innerHTML = `<p>${project.brief}${grade > 9 ? ' Her istasyonda önceki kaydını kullan. Son ürünün “' + product + '”.' : ''}</p>
        <div class="fair-route ${project !== festival ? 'project-route' : ''}">${stations.map(s => {
          const done = store.isComplete(s);
          return `<button class="fair-station" data-station="${s.index}" style="--tone:${palette[s.index % palette.length]}">
          <small>${String(s.index+1).padStart(2,'0')} &nbsp; ${grade > 9 ? s.code : s.name}</small>${stationCardVisual(s, unit, grade)}
          <strong>${esc(s.title)}</strong><span>${esc(s.brief)}</span>
          <b>${done ? '✓ Düzenle' : data.entries[s.code] ? 'Kanıtı güncelle →' : data.drafts[s.code] ? 'Devam et →' : 'İstasyona git →'}</b></button>`;
        }).join('')}${stations.length === 7 ? `<div class="project-product"><small>ÜNİTE SONUNDA</small><strong>${product}</strong><span>${closing}</span></div>` : ''}</div>
        <div class="fair-bottom"><div><strong>${count} / ${stations.length} istasyon tamamlandı</strong>
        <span>${next ? 'Portfolyon için ' + (stations.length-count) + ' çalışma daha ekle.' : 'Başlık ve kapanış yazını ekleyebilirsin.'}</span></div>
        <button class="fair-primary">${next ? (next.index+1) + '. istasyona git →' : 'Portfolyomu oluştur →'}</button></div>`;
      body.querySelectorAll('[data-station]').forEach(btn => btn.onclick = () => go(stations[btn.dataset.station]));
      find('.fair-primary').onclick = () => go(next);
    } else {
      body.innerHTML = `<div class="fair-editor"><div><button class="fair-back">← İstasyonları düzenle</button>
        <label>Portfolyo başlığı<input id="fair-title" maxlength="120" placeholder="${product}"></label>
        <label>Adım veya rumuzum (isteğe bağlı)<input id="fair-author" maxlength="80" autocomplete="off"></label>
        <label>${project === festival ? 'Şenlikten bana kalan' : 'Proje kararım'}<span>${closing}</span><textarea rows="5" id="fair-reflection"></textarea></label>
        <button class="fair-primary">Portfolyomu indir (.html)</button>
        <button class="fair-print">Yazdır / PDF olarak kaydet</button>
        <span role="status"></span></div><iframe title="Bilim portfolyosu önizlemesi"></iframe></div>`;
      find('.fair-back').onclick = () => open();
      const frame = find('iframe');
      const syncPreview = key => {
        const live = frame.contentDocument?.getElementById(key);
        if (live) live.textContent = data[key].trim() || (key === 'title' ? product : '');
      };
      const fields = ['title', 'author', 'reflection'];
      frame.onload = () => fields.forEach(syncPreview);
      frame.srcdoc = portfolioHTML(data, project);
      const feedback = find('.fair-editor [role=status]');
      for (const key of fields) {
        const field = find('#fair-' + key);
        field.value = data[key];
        field.oninput = () => {
          data[key] = field.value;
          syncPreview(key);
          feedback.textContent = '';
          store.save();
          find('.fair-store span').textContent = store.message;
        };
      }
      function ready() {
        if (data.reflection.trim()) return true;
        feedback.textContent = 'Portfolyonu bitirmek için kapanış yazını ekle.';
        find('#fair-reflection').focus();
        return false;
      }
      find('.fair-primary').onclick = () => {
        if (!ready()) return;
        const link = document.createElement('a');
        link.download = project === festival ? 'Fizik-Bilim-Portfolyom.html' : `Fizik-${grade}-Unite-${unit}-Portfolyom.html`;
        link.href = URL.createObjectURL(new Blob([portfolioHTML(data, project)], { type: 'text/html;charset=utf-8' }));
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 10000);
        feedback.textContent = 'Dosyanı internet olmadan da tarayıcıda açabilirsin.';
      };
      find('.fair-print').onclick = () => { if (ready()) frame.contentWindow.print(); };
    }
    if (!dialog.open) dialog.showModal();
    else find('.fair-close').focus();
    dialog.scrollTop = 0;
  }
  return { store, open, go, project };
}
