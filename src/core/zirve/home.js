import { places } from './places.js';
import { covers } from './covers.js';
import { guides } from './guides.js';
import { icons } from './icons.js';
import { template } from './template.js';
import { createCatalogueMatcher } from '../catalogue.js';

const skipGuideKey = 'tymm_skip_experiment_guide';
let skipGuide = false;
try {
  skipGuide = localStorage.getItem(skipGuideKey) === '1';
} catch {
  // In private browsing the preference can still be changed for this tab.
}

function setSkipGuide(skip) {
  skipGuide = skip;
  try {
    if (skip) localStorage.setItem(skipGuideKey, '1');
    else localStorage.removeItem(skipGuideKey);
  } catch {
    // Keep the in-memory value when storage is disabled.
  }
}

export function bindGuidePreference(input) {
  input.checked = !skipGuide;
  input.onchange = () => setSkipGuide(!input.checked);
}

export function createZirveHome({
  rootEl,
  registry,
  createGuide,
  getPlan,
  getVisitedSims,
  onBookmark,
  onStart,
  onReturn,
  onCampus,
  onWorkshop,
  onMissions,
}) {
  const viewport = rootEl.parentElement;
  rootEl.dataset.zirve = '4';
  const root = rootEl.attachShadow({ mode: 'open' });
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = document.getElementById('zirveStyles').href;
  root.innerHTML = template;
  root.prepend(style);
  const panelWatch = new MutationObserver(() => {
    rootEl.toggleAttribute('data-dialog', Boolean(root.querySelector('dialog[open]')));
  });
  root
    .querySelectorAll('dialog')
    .forEach((panel) => panelWatch.observe(panel, { attributes: true, attributeFilter: ['open'] }));
  const sims = registry.map(({ code, title, grade, theme, fenLisesi, support, enrichment }) => ({
    code,
    title,
    grade,
    theme,
    fenLisesi,
    tags: [support && 'Destekleme', enrichment && 'Zenginleştirme'].filter(Boolean),
    ...guides[code],
  }));
  let active = false;
  function icon(name, size = 20) {
    const data =
      icons[name] ||
      icons[
        {
          waves: 'waves-horizontal',
          grid: 'grid-2x2',
          filter: 'funnel',
          layers: 'layers-3',
          'more-horizontal': 'ellipsis',
          'check-circle': 'circle-check',
          'bar-chart': 'chart-column',
        }[name]
      ] ||
      icons.circle;
    return (
      '<svg aria-hidden="true" width="' +
      size +
      '" height="' +
      size +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' +
      data
        .map(
          ([tag, attrs]) =>
            '<' +
            tag +
            ' ' +
            Object.entries(attrs)
              .map(([k, v]) => k + '="' + v + '"')
              .join(' ') +
            '/>',
        )
        .join('') +
      '</svg>'
    );
  }
  const $ = (s) => root.querySelector(s),
    lib = $('#library'),
    overview = $('#covers');
  let switchingFrom = null;
  const isSaved = (code) => getPlan().includes(code);
  function syncPins() {
    root
      .querySelectorAll('[data-pin]')
      .forEach((b) => b.setAttribute('aria-pressed', String(isSaved(b.dataset.pin))));
    repaintPin();
  }
  function toggle(code) {
    onBookmark(code);
    syncPins();
    if (inUnit() && lib.open && $('#only').matches('[aria-pressed=true]')) pictureList();
    return isSaved(code);
  }
  const norm = (s) =>
    s
      .toLocaleLowerCase('tr')
      .normalize('NFD')
      .replace(/\p{Mark}/gu, '')
      .replaceAll('ı', 'i')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const hints = {
    '11.1.4': 'kuvvet dinamometre',
    '10.3.3': 'gerilim voltmetre ampermetre',
    '10.1.3-fren': 'fren tepki araba otomobil durma mesafesi',
    '11.1.9-zengin': 'yarış araba pist kanat',
    '10.4.6-doppler': 'ambulans siren',
    '11.1.3-egik': 'basketbol atış top',
    '9.3.5': 'gemi yüzme batma su kaldırma',
    '11.1.1-vakum': 'taş tüy vakum',
    '10.3.4-lamba': 'ampul pil',
  };
  const hay = sims.map((s) =>
    norm([s.code, s.title, s.theme, s.prompt, s.tags, hints[s.code.slice(4)]].join(' ')),
  );
  function search(q = '') {
    if (!q.trim()) return sims;
    const direct = sims.find((s) => norm(s.code) === norm(q) || norm(s.code.slice(4)) === norm(q));
    if (direct) return [direct];
    const terms = norm(q).split(' ');
    const matchesCatalogue = createCatalogueMatcher(q);
    return sims
      .filter((s, i) => terms.every((t) => hay[i].includes(t)) || matchesCatalogue(registry[i]))
      .sort((a, b) => Number(norm(b.title).includes(norm(q))) - Number(norm(a.title).includes(norm(q))));
  }
  function sheet(title, html) {
    lib.innerHTML = `<div class="shell"><header><h2 id="sTitle">${title}</h2><button aria-label="Kapat">${icon('x')}</button></header>${html}</div>`;
    lib.setAttribute('aria-labelledby', 'sTitle');
    lib.querySelector('header button').onclick = () => lib.close();
    lib.onclick = (e) => {
      if (e.target === lib) lib.close();
    };
    if (!lib.open) lib.showModal();
  }
  function catalog({ grade = 0, theme = '', q = '', only = false } = {}) {
    sheet(
      switchingFrom ? 'Deney değiştir' : only ? 'Kaydedilenler' : 'Deney ara',
      `<div class="query">${icon('search')}<input type="search" aria-label="Deney ara" placeholder="Konu veya deney kodu ara"></div>
 <div class="filters"><select aria-label="Sınıf"><option value="0">Tüm sınıflar</option>${[9, 10, 11, 12].map((n) => `<option value="${n}">${n}. sınıf</option>`).join('')}</select><select aria-label="Ünite"></select></div>
 <small role="status"></small><div class="rows"></div>`,
    );
    const [g, t] = lib.querySelectorAll('select'),
      input = lib.querySelector('input'),
      rows = lib.querySelector('.rows');
    let scope;
    const recent = switchingFrom ? getVisitedSims().slice(-5).reverse() : [];
    if (switchingFrom) {
      scope = document.createElement('select');
      scope.setAttribute('aria-label', 'Program ve deney türü');
      for (const [value, label] of [
        ['', 'Tüm deneyler'], ['recent', 'Son açılanlar'], ['saved', 'Kaydedilenler'],
        ['common', 'Ortak program'], ['science', 'Fen Lisesi'], ['Destekleme', 'Destekleme'],
        ['Zenginleştirme', 'Zenginleştirme'],
      ]) scope.add(new Option(label, value));
      scope.onchange = show;
      t.after(scope);
    }
    function inScope(s) {
      switch (scope?.value) {
        case 'recent': return recent.includes(s.code);
        case 'saved': return isSaved(s.code);
        case 'common': return !s.fenLisesi;
        case 'science': return s.fenLisesi;
        default: return !scope?.value || s.tags.includes(scope.value);
      }
    }
    g.value = grade || 0;
    input.value = q;
    function units() {
      const themes = [
        ...new Set(sims.filter((s) => !+g.value || s.grade === +g.value).map((s) => s.theme)),
      ];
      t.innerHTML =
        '<option value="">Tüm üniteler</option>' + themes.map((u) => `<option>${u}</option>`).join('');
      t.value = themes.includes(theme) ? theme : '';
    }
    function show() {
      const results = search(input.value).filter(
        (s) =>
          inScope(s) && (!only || isSaved(s.code)) &&
          (!+g.value || s.grade === +g.value) &&
          (!t.value || s.theme === t.value),
      );
      if (scope?.value === 'recent') results.sort((a, b) => recent.indexOf(a.code) - recent.indexOf(b.code));
      lib.querySelector('[role=status]').textContent = results.length + ' deney';
      rows.innerHTML =
        results
          .map(
            (s) =>
              `<div><button data-play="${s.code}"><img class="found" src="${illustration(s)}" alt="" loading="lazy" width="96" height="60"><span><small>${s.grade}. sınıf · ${s.theme} ${badges(s)}</small>${s.title}</span>${icon('arrow-up-right', 16)}</button><button data-pin="${s.code}" aria-label="Kaydet · ${s.title}" aria-pressed="${isSaved(s.code)}">${icon('bookmark', 19)}</button></div>`,
          )
          .join('') ||
        `<p>${only && !getPlan().length ? 'Deneylerin yanındaki yer imi simgesine dokunarak buraya ekleyebilirsin.' : 'Eşleşme yok. Farklı bir sözcük deneyebilir veya filtreleri kaldırabilirsin.'}</p><button data-clear>Tüm deneyleri göster</button>`;
      rows.scrollTop = 0;
      if (switchingFrom) {
        const current = rows.querySelector(`[data-play="${CSS.escape(switchingFrom)}"]`);
        if (current) {
          current.setAttribute('aria-current', 'true');
          current.querySelector('small').append(' · Açık deney');
          if (!input.value) current.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
      }
    }
    units();
    show();
    g.onchange = () => {
      theme = '';
      units();
      show();
    };
    input.oninput = t.onchange = show;
    input.onkeydown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        lib.close();
        return;
      }
      if (e.key === 'Enter') rows.querySelector('[data-play]')?.click();
    };
    rows.onclick = async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.play) {
        if (switchingFrom === b.dataset.play) return lib.close();
        await launch(b.dataset.play);
        if (only) show();
      } else if (b.dataset.pin) {
        const saved = toggle(b.dataset.pin);
        b.setAttribute('aria-pressed', String(saved));
        if (only || scope?.value === 'saved') show();
      } else catalog();
    };
    if (!only && !grade && !theme && (!switchingFrom || !tiny.matches)) input.focus();
  }
  function saved() {
    catalog({ only: true });
  }
  function discover() {
    sheet(
      'Keşfet',
      `<div class="rows">${[...places, ['missions', 'Görevler', 'book-open'], ['catalog', 'Klasik katalog ve ders planı', 'layers']].map(([id, name, sym]) => `<button data-place="${id}">${icon(sym)}<span>${name}</span>${icon('arrow-up-right', 17)}</button>`).join('')}</div>`,
    );
    lib.querySelector('.rows').insertAdjacentHTML(
      'beforeend',
      '<label class="guide-preference"><input type="checkbox">Deney açarken yönergeyi göster</label>',
    );
    bindGuidePreference(lib.querySelector('.guide-preference input'));
    lib.querySelectorAll('[data-place]').forEach((b) => (b.onclick = () => visit(b.dataset.place)));
  }
  function campus() {
    return visit('kampus');
  }
  const brief = $('#brief');
  // The workspace keeps the home view hidden and inert. Reuse its actual dialogs
  // in a separate shadow root so cancelling a switch never reloads the experiment.
  const switcher = document.createElement('div');
  switcher.id = 'zirveSwitcher';
  const switchRoot = switcher.attachShadow({ mode: 'open' });
  const switchStyle = style.cloneNode();
  const switchStyleReady = new Promise((resolve) => {
    switchStyle.onload = switchStyle.onerror = resolve;
  });
  switchRoot.append(switchStyle);
  switchRoot.addEventListener('keydown', (event) => event.stopPropagation());
  document.body.append(switcher);

  async function switchExperiment(current, next) {
    if (switchingFrom || lib.open || brief.open) return;
    switchingFrom = current;
    switchRoot.append(lib, brief);
    try {
      // A shared experiment link can initialize the home styles on the first click.
      await switchStyleReady;
      if (!viewport.classList.contains('hidden')) return;
      if (next) {
        await launch(next);
      } else {
        catalog();
        await new Promise((resolve) => lib.addEventListener('close', resolve, { once: true }));
      }
    } finally {
      root.append(lib, brief);
      switchingFrom = null;
    }
  }
  function badges(s) {
    return s.tags
      .map(
        (name) =>
          '<span class="route ' + (name === 'Destekleme' ? 'support' : 'enrich') + '">' + name + '</span>',
      )
      .join('');
  }
  async function confirmExperiment(s) {
    const { code } = s;
    brief.innerHTML =
      '<div class="intro-photo"><img' +
      ' alt="" src="' +
      illustration(s) +
      '"><button class="round" aria-label="Yönergeyi kapat">' +
      icon('x') +
      '</button><div><small>' +
      s.grade +
      '. sınıf · ' +
      s.theme +
      '</small><h2 id="briefTitle">' +
      s.title +
      '</h2></div></div>' +
      '<div class="brief-copy"><div class="brief-actions">' +
      '<label class="guide-preference"><input type="checkbox"><span>Bir daha gösterme' +
      '<small>Bu cihazdaki tüm deneyler için geçerli.</small></span></label>' +
      '<button class="yellow">' + playIcon + ' Deneyi başlat</button></div></div>';
    // Keep the classic guide's structure and content inside Zirve's shadow root.
    const guide = createGuide(code);
    const heading = guide.querySelector('h3');
    heading.insertAdjacentHTML('afterbegin', icon('book-open', 18));
    const line = document.createElement('div');
    line.className = 'brief-line';
    heading.replaceWith(line);
    line.append(heading);
    line.insertAdjacentHTML('beforeend', badges(s));
    brief.querySelector('.brief-copy').prepend(guide);
    brief.querySelector('.round').onclick = () => brief.close('cancel');
    brief.querySelector('.yellow').onclick = () => brief.close('start');
    brief.onclick = (e) => {
      if (e.target === brief) brief.close('cancel');
    };
    brief.returnValue = '';
    const done = new Promise((resolve) =>
      brief.addEventListener('close', () => resolve(brief.returnValue), { once: true }),
    );
    brief.showModal();
    brief.scrollTop = 0;
    if ((await done) !== 'start') return false;
    if (brief.querySelector('.guide-preference input').checked) setSkipGuide(true);
    return true;
  }
  async function launch(code) {
    const s = sims.find((s) => s.code === code);
    if (!s || brief.open || (!active && !switchingFrom)) return;
    if (!skipGuide && !(await confirmExperiment(s))) return;
    if (!active && !switchingFrom) return;
    closePanels();
    const url = new URL(location.href);
    url.search = '';
    url.hash = '';
    url.searchParams.set('sim', code);
    url.searchParams.set('view', '2d');
    if (s.screen) url.searchParams.set('screen', s.screen);
    if (location.protocol !== 'file:') {
      if (switchingFrom) {
        const state = history.state?.zirveSim ? { ...history.state, zirveSim: code } : history.state;
        history.replaceState(state, '', url);
      } else history.pushState({ zirveSim: code }, '', url);
    }
    onStart(code, s.screen);
  }
  function closePanels() {
    for (const panel of [brief, viewer, lib, overview]) if (panel.open) panel.close();
    closeClasses();
  }
  function workshop() {
    closePanels();
    onWorkshop();
  }
  function visit(id) {
    closePanels();
    if (id === 'missions') return onMissions();
    if (id === 'catalog') {
      location.assign('?gorunum=klasik');
      return;
    }
    onCampus(id);
  }
  const scenes = covers.map(([art, id, a, b, question, tag, value, caption, task, ask, reason, info]) => ({
    art,
    id,
    a,
    b,
    question,
    tag,
    value,
    caption,
    task,
    ask,
    reason,
    info,
    ...sims.find((s) => s.code === 'FİZ.' + id),
  }));
  const $$ = (selector) => [...root.querySelectorAll(selector)];
  const menu = $('#subjects'),
    stage = $('.stage');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const num = (x) => String(x).padStart(2, '0');
  let selected = 0,
    grade = 9;
  $$('[data-icon]').forEach((i) => (i.outerHTML = icon(i.dataset.icon, i.dataset.size)));
  $('#total').textContent = sims.length;
  function repaintPin() {
    const s = scenes[selected],
      button = $('#pin'),
      on = isSaved(s.code);
    button.dataset.pin = s.code;
    button.innerHTML = icon(on ? 'bookmark-check' : 'bookmark', 22);
    button.title = on ? 'Kaydedilenlerden çıkar' : 'Deneyi kaydet';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', on);
  }
  let snackTimer;
  function toast(msg) {
    const el = $('#snack');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(snackTimer);
    snackTimer = setTimeout(() => el.classList.remove('show'), 2100);
  }
  const art = $('.art');
  const cache = new Map();
  const wrap = (n) => (n + scenes.length) % scenes.length;
  const indexes = (g) => scenes.map((s, i) => (s.grade === g ? i : -1)).filter((i) => i !== -1);
  const sizeFor = (s) => sims.filter((t) => t.grade === s.grade && t.theme === s.theme).length;

  const gradeMemory = {};
  let intent = 0,
    serial = 0;
  function imageFor(index) {
    if (cache.has(index)) return cache.get(index);
    const img = new Image();
    img.alt = '';
    img.className = scenes[index].art;
    img.decoding = 'async';
    img.src = 'assets/zirve/' + img.className + '.webp';
    const ready = img.decode().then(() => img);
    cache.set(index, ready);
    ready.catch(() => cache.delete(index));
    if (cache.size > 6) cache.delete(cache.keys().next().value);
    return ready;
  }
  function glide(node, keyframes, duration, delay = 0) {
    return node.animate(keyframes, {
      duration,
      delay,
      easing: 'cubic-bezier(.22,.7,.15,1)',
      fill: 'backwards',
    });
  }
  function placeImage(img, animate, dir) {
    const prior = art.lastElementChild;
    img.getAnimations().forEach((a) => a.cancel());
    img.style.viewTransitionName = '';
    if (prior === img) {
      art.replaceChildren(img);
      return;
    }
    if (!animate || !prior) {
      art.replaceChildren(img);
      return;
    }
    // Keep the previous exposure underneath until the incoming one is opaque.
    art.append(img);
    const dissolve = img.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 710,
      easing: 'cubic-bezier(.38,0,.19,1)',
    });
    glide(
      img,
      [{ transform: 'translate3d(' + dir * 0.48 + '%,0,0) scale(1.022)' }, { transform: 'none' }],
      1050,
    );
    dissolve.onfinish = () => {
      if (art.lastElementChild === img) art.replaceChildren(img);
    };
    while (art.childElementCount > 4) art.firstElementChild.remove();
  }
  function showRail(s, animate) {
    const group = $('#cards'),
      different = +group.dataset.grade !== s.grade;
    $$('[data-level]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.level === s.grade));
    if (different) {
      group.dataset.grade = s.grade;
      group.innerHTML = indexes(s.grade)
        .map((k, j) => {
          const t = scenes[k];
          return `<button class="tile" data-scene="${k}" aria-label="${s.grade}. sınıf · ${t.theme} · ${t.title}"><img src="assets/zirve/previews/${t.art}.webp" alt=""><span><small>${num(j + 1)} &nbsp; / &nbsp; ${sizeFor(t)} DENEY</small><strong>${t.theme}</strong></span>${icon('arrow-up-right', 18)}</button>`;
        })
        .join('');
      $$('#cards .tile').forEach((b, j) => {
        const k = +b.dataset.scene;
        b.onpointerenter = b.onfocus = () => imageFor(k);
        b.onclick = () => {
          openUnit(scenes[k]);
        };
        if (animate)
          glide(
            b,
            [
              { opacity: 0.25, transform: 'translateY(8px)' },
              { opacity: 1, transform: 'none' },
            ],
            450,
            j * 30,
          );
      });
    }
    $$('#cards .tile').forEach((b) => {
      const on = +b.dataset.scene === selected,
        t = scenes[+b.dataset.scene];
      b.setAttribute('aria-pressed', on);
      b.title = t.theme + ' · ' + sizeFor(t) + ' deneyi gör';
    });
  }
  const ctx = document.createElement('canvas').getContext('2d');
  function fit(s) {
    ctx.font = '590 100px Archivo';
    ctx.letterSpacing = '-5.5px';
    const em = Math.max(ctx.measureText(s.a).width, ctx.measureText(s.b).width) / 100;
    stage.style.setProperty('--fit', em.toFixed(3));
  }
  document.fonts.load('590 100px Archivo', 'Bilimsel Araştırma İvmesi').then(() => fit(scenes[selected]));
  function fadePrevious(dir) {
    const copy = $('#lead'),
      lead = $('#lead');
    stage.querySelector('.previous')?.remove();
    const opacity = Number(getComputedStyle(lead.querySelector('h1')).opacity);
    if (opacity < 0.2) return;
    const prev = lead.cloneNode(true);
    prev.removeAttribute('id');
    prev.className = 'copy previous';
    prev.inert = true;
    prev.setAttribute('aria-hidden', 'true');
    prev.style.cssText =
      'position:absolute;pointer-events:none;left:' +
      (copy.getBoundingClientRect().left - stage.getBoundingClientRect().left) +
      'px;top:' +
      (copy.getBoundingClientRect().top - stage.getBoundingClientRect().top) +
      'px;width:' +
      copy.offsetWidth +
      'px;--fit:' +
      stage.style.getPropertyValue('--fit');
    stage.append(prev);
    const exit = prev.animate(
      [
        { opacity, transform: 'none' },
        { opacity: 0, transform: 'translateY(' + -9 * dir + 'px)' },
      ],
      { duration: 160, easing: 'ease-in', fill: 'forwards' },
    );
    exit.onfinish = () => prev.remove();
  }
  async function change(i, move = false, updateUrl = true) {
    const target = wrap(i),
      dir = i >= selected ? 1 : -1,
      request = ++serial;
    intent = target;
    let img;
    try {
      img = await imageFor(target);
    } catch {
      if (request === serial) {
        intent = selected;
        toast('Kapak yüklenemedi. Tekrar dene.');
      }
      return;
    }
    if (request !== serial) return;
    const animate = move && !reduce.matches;
    const s = scenes[target];
    if (animate && $('#lead h1')) fadePrevious(dir);
    const oldPosition = $('.actions').getBoundingClientRect().top;
    selected = target;
    grade = s.grade;
    gradeMemory[s.grade] = target;
    stage.dataset.image = s.art;
    placeImage(img, animate, dir);
    fit(s);
    $('#lead').innerHTML =
      `<button class="eyebrow" title="Ünitedeki deneyleri gör"><span>${s.grade}. SINIF</span><i></i>${s.theme.toLocaleUpperCase('tr')} ${icon('chevron-right', 15)}</button>
 <h1>${s.a}<br>${s.b}</h1><p>${s.question}</p>`;
    $('.eyebrow').onclick = () => openUnit(s);
    $('#unit-open').innerHTML =
      '<span class="minis">' +
      unitExperiments(s)
        .slice(0, 3)
        .map((t) => '<img alt="" src="' + illustration(t) + '">')
        .join('') +
      '</span>' +
      sizeFor(s) +
      ' deneyi gör ' +
      icon('arrow-up-right', 17);
    $('#unit-open').onclick = () => openUnit(s);
    $('#note').innerHTML =
      `<span class="point">${icon('plus', 16)}</span><span class="wire"></span><span class="tag"><b>${s.tag.toLocaleUpperCase('tr')}</b><span>${s.value}</span></span>`;
    $('#note').setAttribute('aria-label', s.caption + ' · Deney notunu aç');
    $('#start').innerHTML = playIcon + ' Deneyi incele';
    $('#hero-tag').innerHTML = badges(s);
    $('#num').textContent = num(target + 1);
    $('.last').textContent = num(scenes.length);
    $('.gauge span').style.width = ((target + 1) * 100) / scenes.length + '%';
    showRail(s, animate);
    repaintPin();
    if (move && viewport.scrollTop > 5)
      viewport.scrollTo({ top: 0, behavior: animate ? 'smooth' : 'instant' });
    if (animate) {
      const delta = oldPosition - $('.actions').getBoundingClientRect().top;
      const incoming = [
        { opacity: 0, transform: 'translate3d(0,' + dir * 12 + 'px,0)' },
        { opacity: 1, transform: 'none' },
      ];
      for (const node of [$('.actions'), $('#note')]) node.getAnimations().forEach((a) => a.cancel());
      if (Math.abs(delta) > 1)
        glide($('.actions'), [{ transform: 'translateY(' + delta + 'px)' }, { transform: 'none' }], 480);
      glide($('#hero-tag'), incoming, 365, 108);
      glide($('.eyebrow'), incoming, 390, 130);
      glide($('#lead h1'), incoming, 470, 148);
      glide($('#lead p'), incoming, 460, 192);
      glide($('#note'), [{ opacity: 0 }, { opacity: 1 }], 420, 210);
    }
    const u = new URL(location.href);
    if (updateUrl) {
      u.search = '';
      u.hash = '';
    }
    if (target) u.searchParams.set('s', s.art);
    else u.searchParams.delete('s');
    if (updateUrl && location.protocol !== 'file:') {
      u.searchParams.delete('sinif');
      history.replaceState(null, '', u);
    }
    document.title = s.grade + '. sınıf · ' + s.theme + ' — Fizik Atlası';
    setTimeout(() => {
      if (serial === request && !navigator.connection?.saveData) {
        imageFor(wrap(target + 1));
        imageFor(wrap(target - 1));
      }
    }, 420);
  }
  $$('[data-level]').forEach(
    (b) =>
      (b.onclick = () => {
        const g = +b.dataset.level;
        if (g !== scenes[intent].grade) change(gradeMemory[g] ?? indexes(g)[0], true);
      }),
  );

  function guide() {
    const s = scenes[selected];
    sheet(
      'Ekin ve Fiz',
      `<section class="guides"><div class="guide-title"><small>${s.grade}. sınıf · ${s.theme}</small><strong>${s.title}</strong></div>
 <div><img src="assets/ekin_avatar.webp" alt=""><span><b>Ekin</b>${s.task}</span></div>
 <div><img src="assets/fiz-portrait.webp" alt=""><span><b>Fiz</b>${s.ask}</span></div>
 <details><summary>Açıklamayı gör</summary><p>${s.reason}</p></details><button class="yellow">Deneyi incele ${icon('arrow-up-right', 18)}</button></section>`,
    );
    $('.guides button').onclick = () => {
      lib.close();
      launch(s.code);
    };
  }
  function fillMenu(g) {
    grade = g;
    const units = [...new Set(sims.filter((s) => s.grade === g).map((s) => s.theme))];
    menu.innerHTML = `<div class="grades">${[9, 10, 11, 12].map((n) => `<button data-g="${n}" aria-pressed="${n === g}">${n}. sınıf</button>`).join('')}</div>
 <div class="units">${units.map((u, i) => `<button data-u="${i}"><img class="unit-img" src="assets/zirve/previews/${scenes[indexes(g)[i]].art}.webp" alt="">${u} <span>${sims.filter((s) => s.grade === g && s.theme === u).length}</span>${icon('chevron-right', 15)}</button>`).join('')}</div>
 <button id="whole">${g}. sınıfın tüm deneyleri ${icon('arrow-right', 17)}</button><a href="?gorunum=kapaklar" data-covers>Tüm ünite kapakları ${icon('grid-2x2', 17)}</a>`;
    $$('[data-g]').forEach(
      (b) =>
        (b.onclick = () => {
          fillMenu(+b.dataset.g);
          $('[data-g="' + grade + '"]').focus({ preventScroll: true });
        }),
    );
    $$('[data-u]').forEach(
      (b) =>
        (b.onclick = () => {
          const k = indexes(g)[+b.dataset.u];
          closeClasses();
          openUnit(scenes[k]);
        }),
    );
    $('#whole').onclick = () => {
      closeClasses();
      catalog({ grade });
    };
  }
  function closeClasses() {
    menu.hidden = true;
    $('#classes').setAttribute('aria-expanded', 'false');
  }
  function classes() {
    if (!menu.hidden) return closeClasses();
    fillMenu(scenes[selected].grade);
    menu.hidden = false;
    $('#classes').setAttribute('aria-expanded', 'true');
    $('[data-g="' + grade + '"]').focus({ preventScroll: true });
  }
  $('#classes').onclick = classes;
  function openMobile() {
    const items = [
      ['layers', 'Sınıflar', classes],
      ['search', 'Tüm deneyler', () => catalog()],
      ['school', 'Lise Kampüsü', campus],
      ['flask-conical', 'Deneyap Atölyesi', workshop],
      ['trees', 'Fizik Parkı', () => visit('park')],
      ['compass', 'Keşfet', discover],
      ['bookmark', 'Kaydedilenler', saved],
      ['book-open', 'Ekin ve Fiz', guide],
    ];
    sheet(
      'Fizik Atlası',
      `<div class="rows">${items.map(([ic, title], i) => `<button data-m="${i}">${icon(ic)}<span>${title}</span>${icon('arrow-right', 18)}</button>`).join('')}</div>`,
    );
    $$('[data-m]').forEach(
      (b) =>
        (b.onclick = (e) => {
          e.stopPropagation();
          lib.close();
          items[+b.dataset.m][2]();
        }),
    );
  }
  $('#hamb').onclick = openMobile;
  root.addEventListener('click', (e) => {
    if (!menu.hidden && !e.target.closest('#classes,#subjects') && e.target.isConnected) closeClasses();
  });
  root.addEventListener('focusin', (e) => {
    if (!menu.hidden && !e.target.closest('#classes,#subjects')) closeClasses();
  });
  $('#prev').onclick = () => change(intent - 1, true);
  $('#next').onclick = () => change(intent + 1, true);
  $('#pin').onclick = () =>
    toast(toggle(scenes[selected].code) ? 'Deney kaydedildi' : 'Kaydedilenlerden çıkarıldı');

  $('#start').onclick = () => launch(scenes[selected].code);
  $$('[data-all]').forEach((b) => (b.onclick = () => catalog()));
  $('[data-campus]').onclick = campus;
  $('[data-workshop]').onclick = workshop;
  $('[data-park]').onclick = () => visit('park');
  $('[data-explore]').onclick = discover;
  $('[data-saved]').onclick = saved;
  $('[data-guide]').onclick = guide;
  function openFact() {
    const s = scenes[selected];
    sheet(
      s.caption,
      `<section class="facts"><div class="band" style="background-image:url(assets/zirve/${s.art}.webp)"><span>${s.tag}</span><strong>${s.value}</strong></div><p>${s.info}</p><button class="yellow">Deneyi incele ${icon('arrow-up-right', 18)}</button></section>`,
    );
    $('.facts button').onclick = () => {
      lib.close();
      launch(s.code);
    };
  }
  $('#note').onclick = openFact;
  document.addEventListener('keydown', (e) => {
    if (
      !active ||
      e.defaultPrevented ||
      viewport.inert ||
      document.querySelector(
        'dialog[open],.modal-overlay:not(.hidden),#sandboxLabModal.is-open,#socraticHubModal:not(.hidden)',
      )
    )
      return;
    const target = e.composedPath()[0];
    if (target !== document.body && !root.contains(target)) return;
    if (e.ctrlKey || e.metaKey || e.altKey || brief.open || overview.open || lib.open || viewer.open)
      return;
    if (!menu.hidden) {
      if (e.key === 'Escape') {
        closeClasses();
        (matchMedia('(max-width:949px)').matches ? $('#hamb') : $('#classes')).focus();
      }
      return;
    }
    if (target.matches('input,select,textarea')) {
      if (e.key === 'Escape' && !target.value) target.blur();
      return;
    }
    if (inUnit()) {
      if (e.key === 'Escape') return returnHome();
      if (e.key === '/') {
        e.preventDefault();
        $('#within').focus();
        return;
      }
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        openUnit(scenes[wrap(intent + (e.key === 'ArrowLeft' ? -1 : 1))]);
      }
      return;
    }
    if (e.key === '/') {
      e.preventDefault();
      catalog();
    }
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      change(intent + (e.key === 'ArrowLeft' ? -1 : 1), true);
    }
  });
  let start;
  stage.addEventListener(
    'touchstart',
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  stage.addEventListener(
    'touchend',
    (e) => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX,
        dy = e.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > 65 && Math.abs(dy) < Math.abs(dx) * 0.45) change(intent + (dx < 0 ? 1 : -1), true);
      start = null;
    },
    { passive: true },
  );
  const deck = $('#unit'),
    landing = $('#landing'),
    viewer = $('#viewer');
  const illustration = (sim) => 'assets/zirve/scenes/' + sim.code.slice(4) + '.webp';
  const unitExperiments = (s) => sims.filter((x) => x.grade === s.grade && x.theme === s.theme);
  const inUnit = () => !deck.hidden;
  let filtered = [],
    previewIndex = 0,
    routeNo = 0,
    swap = null;
  const tiny = matchMedia('(max-width:600px)');
  function searchLabel() {
    $('#within').placeholder = tiny.matches ? 'Ara' : 'Ünitede ara';
  }
  tiny.addEventListener('change', searchLabel);
  searchLabel();
  const unitUrl = (s) => '?unite=' + s.art;
  const playIcon =
    '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M5 4.8C5 2.6 6.6 2 8.2 3L20 10.1q2.7 1.8 0 3.7L8.2 21Q5 22.6 5 19Z"/></svg>';
  function rememberControl(sim) {
    return `<button class="remember" data-pin="${sim.code}" aria-pressed="${isSaved(sim.code)}" aria-label="Kaydet · ${sim.title}" title="Kaydet">${icon('bookmark', 19)}</button>`;
  }
  function pictureList(animate = false) {
    const group = unitExperiments(scenes[selected]),
      q = $('#within').value.trim(),
      match = q ? new Set(search(q)) : null;
    filtered = group.filter(
      (sim) =>
        (!$('#kind').value || sim.tags.includes($('#kind').value)) &&
        (!match || match.has(sim)) &&
        (!$('#only').matches('[aria-pressed=true]') || isSaved(sim.code)),
    );
    $('#tally').textContent = filtered.length;
    $('#grid').innerHTML =
      filtered
        .map(
          (sim, i) => `<article class="study" style="--delay:${Math.min(i, 5) * 44}ms">
 <button class="study-open" data-play="${sim.code}" aria-label="Deneyi aç · ${sim.title}">
 <div class="still"><img src="${illustration(sim)}" alt="" loading="eager" width="609" height="400" decoding="async"><span class="watch">${playIcon} Deneyi incele</span></div>
 <div class="summary"><small>DENEY ${num(group.indexOf(sim) + 1)}${badges(sim)}</small><h3>${sim.title}</h3><p>${sim.prompt}</p></div>
 </button>
 <button class="inspect" title="Önizlemeyi büyüt" data-viewer="${i}" aria-label="Önizlemeyi büyüt · ${sim.title}">${icon('maximize-2', 17)}</button>
 ${rememberControl(sim)}</article>`,
        )
        .join('') ||
      `<div class="no-results"><h3>${!q && !$('#kind').value ? 'Bu ünitede henüz kayıtlı deneyin yok.' : 'Bu aramayla eşleşen deney yok.'}</h3><button id="clearUnit">Ünitenin tüm deneylerini göster ${icon('arrow-right', 18)}</button></div>`;
    $('#grid').classList.toggle('flow', animate && !reduce.matches);
  }
  function fillUnit(s, animate) {
    const n = indexes(s.grade).indexOf(selected) + 1;
    const titles =
      s.theme === 'Fizik Bilimi ve Kariyer Keşfi' ? 'Fizik Bilimi ve<br>Kariyer Keşfi' : s.theme;
    $('#banner').innerHTML = `<img src="assets/zirve/${s.art}.webp" class="panorama ${s.art}" alt="">
 <div class="banner-text"><button id="return">${icon('arrow-left', 18)} Üniteler</button>
 <div class="unit-headline"><small>${s.grade}. SINIF &nbsp; / &nbsp; ${num(n)}. ÜNİTE</small>
 <h1 tabindex="-1">${titles}</h1></div></div>
 <div class="steps"><button class="round" data-dir="-1" aria-label="Önceki ünite" title="${scenes[wrap(selected - 1)].theme}">${icon('arrow-left', 22)}</button><button class="round" data-dir="1" aria-label="Sonraki ünite" title="${scenes[wrap(selected + 1)].theme}">${icon('arrow-right', 22)}</button></div>`;
    $('#return').onclick = returnHome;
    $$('[data-dir]').forEach(
      (b) => (b.onclick = () => openUnit(scenes[wrap(intent + Number(b.dataset.dir))])),
    );
    $('#only').setAttribute('aria-pressed', 'false');
    $('#kind').value = '';
    $('#within').value = '';
    pictureList(animate);
  }
  let previewTicket = 0;
  viewer.addEventListener('close', () => ++previewTicket);
  async function preview(i) {
    const ticket = ++previewTicket;
    previewIndex = (i + filtered.length) % filtered.length;
    const s = filtered[previewIndex];
    let prev = viewer.open ? viewer.querySelector('.fullview:not(.last-cover)') : null;
    const pic = new Image();
    pic.src = illustration(s);
    try {
      await pic.decode();
    } catch {
      toast('Kapak yüklenemedi.');
      return;
    }
    if (
      ticket !== previewTicket ||
      !inUnit() ||
      filtered[previewIndex] !== s ||
      brief.open ||
      overview.open
    )
      return;
    if (prev) prev = viewer.querySelector('.fullview:not(.last-cover)');
    const focused = root.activeElement.dataset.step;
    viewer.innerHTML = `<div class="zoom-head"><span>${s.grade}. sınıf · ${s.theme} ${badges(s)}</span><button class="zoom-key" aria-pressed="false" aria-label="Kapağı büyüt" title="Yakınlaştır">${icon('plus', 18)}</button><button aria-label="Önizlemeyi kapat" data-dismiss>${icon('x', 21)}</button></div>
 <div class="zoom-pane"><button class="scale-toggle" aria-label="Kapağa yakınlaş" aria-pressed="false"><img class="fullview" width="609" height="400" src="${illustration(s)}" alt="${s.title} deneyinin kapağı"></button></div>
 <div class="zoom-foot"><div aria-live="polite"><h2 id="viewTitle">${s.title}</h2><p>${s.prompt}</p></div>
 <div class="v-controls"><button data-step="-1" aria-label="Önceki deney" ${filtered.length === 1 ? 'disabled' : ''}>${icon('arrow-left')}</button><span>${previewIndex + 1} / ${filtered.length}</span><button data-step="1" aria-label="Sonraki deney" ${filtered.length === 1 ? 'disabled' : ''}>${icon('arrow-right')}</button>
 <button class="yellow" data-play="${s.code}">${playIcon} Deneyi incele</button></div></div>`;
    const full = viewer.querySelector('.fullview');
    if (prev && !reduce.matches) {
      const layer = $('.scale-toggle');
      layer.prepend(prev);
      prev.classList.add('last-cover');
      prev.setAttribute('aria-hidden', 'true');
      glide(full, [{ opacity: 0 }, { opacity: 1 }], 410).finished.finally(() => prev.remove());
      glide(
        $('#viewTitle').parentElement,
        [
          { opacity: 0.1, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'none' },
        ],
        370,
      );
    }
    if (focused) viewer.querySelector('[data-step="' + focused + '"]')?.focus({ preventScroll: true });
    const next = new Image();
    next.src = illustration(filtered[(previewIndex + 1) % filtered.length]);
    if (!viewer.open) viewer.showModal();
  }
  viewer.onclick = (e) => {
    if (e.target === viewer || e.target.closest('[data-dismiss]')) return viewer.close();
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.matches('.scale-toggle,.zoom-key')) {
      const pane = $('.zoom-pane'),
        b = $('.scale-toggle');
      const zoom = pane.classList.toggle('enlarged');
      const pos = pane.getBoundingClientRect();
      const ratioX = btn === b && e.detail ? (e.clientX - pos.left) / pos.width : 0.5,
        ratioY = btn === b && e.detail ? (e.clientY - pos.top) / pos.height : 0.5;
      b.setAttribute('aria-pressed', zoom);
      b.setAttribute('aria-label', zoom ? 'Önizlemeyi küçült' : 'Kapağa yakınlaş');
      const toggle = $('.zoom-key');
      toggle.setAttribute('aria-pressed', zoom);
      toggle.title = zoom ? 'Uzaklaştır' : 'Yakınlaştır';
      toggle.setAttribute('aria-label', toggle.title);
      toggle.innerHTML = zoom ? '−' : icon('plus', 18);
      if (zoom) {
        pane.scrollLeft = pane.scrollWidth * ratioX - pane.clientWidth / 2;
        pane.scrollTop = pane.scrollHeight * ratioY - pane.clientHeight / 2;
      }
      return;
    }
    if (btn.dataset.play) launch(btn.dataset.play);
    if (btn.dataset.step) preview(previewIndex + Number(btn.dataset.step));
  };
  viewer.onkeydown = (e) => {
    if (brief.open || overview.open) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const active = root.activeElement.dataset.step;
      preview(previewIndex + (e.key === 'ArrowLeft' ? -1 : 1));
      if (active) viewer.querySelector('[data-step="' + active + '"]').focus({ preventScroll: true });
    }
  };
  $('#grid').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'clearUnit') {
      $('#kind').value = '';
      $('#within').value = '';
      $('#only').setAttribute('aria-pressed', false);
      pictureList();
      return;
    }
    if (b.dataset.play) launch(b.dataset.play);
    if (b.dataset.viewer !== undefined) preview(+b.dataset.viewer);
    if (b.dataset.pin) {
      toast(toggle(b.dataset.pin) ? 'Deney kaydedildi' : 'Kaydedilenlerden çıkarıldı');
      if ($('#only').matches('[aria-pressed=true]')) pictureList();
    }
  };
  $('#only').onclick = (e) => {
    const b = e.currentTarget;
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
    pictureList();
  };
  $('#kind').onchange = () => pictureList(true);
  $('#within').oninput = () => pictureList();
  $('#within').onkeydown = (e) => {
    if (e.key === 'Enter' && filtered.length) launch(filtered[0].code);
  };
  async function navigate(index, unit, push = true, instant = false) {
    const token = ++routeNo,
      s = scenes[index];
    ++previewTicket;
    intent = index;
    const beforeUnit = inUnit();

    const preload = unit
      ? unitExperiments(s)
          .slice(0, 6)
          .map((sim) => {
            const pic = new Image();
            pic.src = illustration(sim);
            return pic.decode().catch(() => {});
          })
      : [];
    await Promise.all([imageFor(index).catch(() => {}), ...preload]);
    if (token !== routeNo) return;
    const commit = async () => {
      if (token !== routeNo) return;
      await change(index, false, false);
      if (token !== routeNo) return;
      landing.hidden = unit;
      deck.hidden = !unit;
      $('#home').classList.toggle('browsing', unit);
      if (unit) fillUnit(s, !instant);
      else $('#grid').replaceChildren();
      viewport.scrollTo({ top: 0, behavior: 'instant' });
      if (push && location.protocol !== 'file:') {
        if (unit && !beforeUnit) history.pushState({ fromStudio: true }, '', unitUrl(s));
        else if (unit) history.replaceState(history.state, '', unitUrl(s));
        else history.replaceState(null, '', index ? '?s=' + s.art : location.pathname);
      }
      if (!instant) {
        const focus = unit ? $('.unit-headline h1') : $('[data-scene="' + index + '"]');
        focus?.focus({ preventScroll: true });
      }
    };
    if (!instant && !reduce.matches && document.startViewTransition) {
      swap?.skipTransition();
      const transition = (swap = document.startViewTransition(commit));
      transition.ready.catch(() => {});
      await transition.finished;
      if (swap === transition) swap = null;
    } else {
      await commit();
      if (!instant && !reduce.matches)
        glide(
          unit ? deck : landing,
          [
            { opacity: 0.25, transform: 'translateY(10px)' },
            { opacity: 1, transform: 'none' },
          ],
          470,
        );
    }
  }
  function openUnit(s) {
    return navigate(scenes.indexOf(s), true);
  }
  function returnHome() {
    if (history.state?.fromStudio) {
      history.back();
      return;
    }
    navigate(selected, false);
  }
  function loadRoute(instant = false) {
    const q = new URL(location.href).searchParams;
    const k = scenes.findIndex((s) => s.art === (q.get('unite') || q.get('s')));
    const index = k >= 0 ? k : (indexes(Number(q.get('sinif')))[0] ?? 0);
    return navigate(index, k !== -1 && q.has('unite'), false, instant);
  }
  function showCovers() {
    closeClasses();
    overview.innerHTML =
      '<header><h2 id="coverTitle">Ünite kapakları</h2><button class="round" aria-label="Kapat">' +
      icon('x') +
      '</button></header>' +
      [9, 10, 11, 12]
        .map(
          (g) =>
            '<h3>' +
            g +
            '. sınıf</h3><div class="shelf">' +
            indexes(g)
              .map((i, n) => {
                const s = scenes[i];
                return (
                  '<button class="tile" data-unit="' +
                  i +
                  '"><img src="assets/zirve/previews/' +
                  s.art +
                  '.webp" alt=""><span><small>' +
                  num(n + 1) +
                  ' / ' +
                  sizeFor(s) +
                  ' DENEY</small><strong>' +
                  s.theme +
                  '</strong></span>' +
                  icon('arrow-up-right', 18) +
                  '</button>'
                );
              })
              .join('') +
            '</div>',
        )
        .join('');
    overview.onclick = (e) => {
      const link = e.target.closest('[data-unit]');
      if (link) {
        overview.close();
        openUnit(scenes[+link.dataset.unit]);
      } else if (e.target === overview || e.target.closest('header button')) overview.close();
    };
    overview.showModal();
    overview.scrollTop = 0;
  }
  root.addEventListener('click', (e) => {
    if (!e.target.closest('[data-covers]') || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    showCovers();
  });
  window.addEventListener('popstate', (e) => {
    closePanels();
    if (e.state?.zirveSim) {
      const sim = sims.find((s) => s.code === e.state.zirveSim);
      if (sim) onStart(sim.code, sim.screen);
      return;
    }
    if (viewport.classList.contains('hidden')) {
      onReturn();
      return;
    }
    const q = new URL(location.href).searchParams;
    if (!q.has('sim')) loadRoute();
  });
  let initialized = false;
  return {
    switchExperiment,
    render() {
      if (initialized) {
        syncPins();
        if (inUnit() && $('#only').matches('[aria-pressed=true]')) pictureList();
        return;
      }
      initialized = true;
      loadRoute(true).then(() => {
        if (new URL(location.href).searchParams.get('gorunum') === 'kapaklar') showCovers();
      });
    },
    start() {
      active = true;
    },
    stop() {
      active = false;
      closePanels();
      swap?.skipTransition();
    },
    stopGuideAudio() {},
    enterFromCampus(sim) {
      active = true;
      return launch(sim.code);
    },
  };
}
