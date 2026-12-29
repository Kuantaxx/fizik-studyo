import { EXPERIMENT_TRACKS } from '../../sims/meta_helpers.js';
import { experimentPath, galleryRoute, galleryUrl, lessonRoute, lessonUrl, linkedExperiment } from './routes.js';
import { places } from './places.js';
import { portraits, presentSpeaker } from './companions.js';
import { covers } from './covers.js';
import { guides } from './guides.js';
import { icons } from './icons.js';
import { template } from './template.js';
import { createCatalogueMatcher } from '../catalogue.js';
import { observeUiLangRoot } from '../i18n_shell.js';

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
  if (!input) return;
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
  rootEl.style.visibility = 'hidden';
  const revealHome = () => {
    rootEl.style.visibility = '';
  };
  style.addEventListener('load', revealHome, { once: true });
  style.addEventListener('error', revealHome, { once: true });
  setTimeout(revealHome, 350);
  if (document.body.classList.contains('etap-faz1')) rootEl.dataset.lowGpu = '1';
  root.innerHTML = template;
  root.prepend(style);
  observeUiLangRoot(root);
  const panelWatch = new MutationObserver(() => {
    rootEl.toggleAttribute('data-dialog', Boolean(root.querySelector('dialog[open]')));
  });
  root
    .querySelectorAll('dialog')
    .forEach((panel) => panelWatch.observe(panel, { attributes: true, attributeFilter: ['open'] }));
  const norm = (s) =>
    String(s || '')
      .toLocaleLowerCase('tr')
      .normalize('NFD')
      .replace(/\p{Mark}/gu, '')
      .replaceAll('ı', 'i')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const sims = registry.map((sim) => {
    const { code, title, grade, theme, fenLisesi, supplementary } = sim;
    const tracks = EXPERIMENT_TRACKS.filter(({ key }) => sim[key]);
    const merged = {
      code,
      title,
      grade,
      theme,
      fenLisesi,
      family: supplementary ? sim.outcomeCode : code,
      tags: tracks.map(({ label }) => label),
      section: supplementary ? tracks[0] : null,
      ...guides[code],
    };
    merged._normTitle = norm(merged.title);
    merged._normCode = norm(merged.code);
    merged._normShortCode = norm(merged.code.slice(4));
    return merged;
  });
  let active = false;
  function icon(name, size = 20) {
    const data = icons[name] || icons.circle;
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
    const plan = getPlan();
    const savedSet = new Set(plan);
    root
      .querySelectorAll('[data-pin]')
      .forEach((b) => b.setAttribute('aria-pressed', String(savedSet.has(b.dataset.pin))));
    const badge = root.querySelector('.pin-count');
    if (badge) {
      badge.hidden = !plan.length;
      badge.textContent = plan.length > 99 ? '99+' : String(plan.length);
    }
    repaintPin();
  }
  function toggle(code) {
    onBookmark(code, { silent: true });
    syncPins();
    if (inUnit() && lib.open && $('#only').matches('[aria-pressed=true]')) pictureList();
    return isSaved(code);
  }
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
    const trimmed = q.trim();
    if (!trimmed) return sims;
    const nq = norm(trimmed);
    if (!nq) return [];
    const direct = sims.find((s) => s._normCode === nq || s._normShortCode === nq);
    if (direct) return [direct];
    const terms = nq.split(' ');
    const matchesCatalogue = createCatalogueMatcher(trimmed);
    return sims
      .filter((s, i) => terms.every((t) => hay[i].includes(t)) || matchesCatalogue(registry[i]))
      .sort((a, b) => Number(b._normTitle.includes(nq)) - Number(a._normTitle.includes(nq)));
  }
  function bindBackdropClose(dialog, onClose) {
    let downOnBackdrop = false;
    dialog.addEventListener('pointerdown', (e) => {
      downOnBackdrop = e.target === dialog;
    });
    dialog.onclick = (e) => {
      if (e.target === dialog && downOnBackdrop) {
        downOnBackdrop = false;
        onClose();
      } else if (e.target === dialog) {
        downOnBackdrop = false;
      }
    };
  }
  function sheet(title, html) {
    lib.innerHTML = `<div class="shell"><header><h2 id="sTitle">${title}</h2><button aria-label="Kapat">${icon('x')}</button></header>${html}</div>`;
    lib.setAttribute('aria-labelledby', 'sTitle');
    lib.querySelector('header button').onclick = () => lib.close();
    bindBackdropClose(lib, () => lib.close());
    if (!lib.open) lib.showModal();
  }
  function catalog({ grade = 0, theme = '', q = '', only = false } = {}) {
    sheet(
      switchingFrom ? 'Deney değiştir' : only ? 'Kaydedilenler' : 'Deney ara',
      `<div class="query">${icon('search')}<input type="search" name="q" autocomplete="off" aria-label="Deney ara" placeholder="Konu veya deney kodu ara…"></div>
 <div class="filters"><select aria-label="Sınıf"><option value="0">Tüm sınıflar</option>${[9, 10, 11, 12].map((n) => `<option value="${n}">${n}. sınıf</option>`).join('')}</select><select aria-label="Ünite"></select></div>
 <small role="status"></small><div class="rows"></div>`,
    );
    const [g, t] = lib.querySelectorAll('select'),
      input = lib.querySelector('input'),
      rows = lib.querySelector('.rows');
    const visitedList = getVisitedSims();
    const visitedSet = new Set(visitedList);
    const recent = visitedList.slice(-8).reverse();
    const scope = document.createElement('select');
    scope.setAttribute('aria-label', 'Program ve deney türü');
    for (const [value, label] of [
      ['', 'Tüm deneyler'], ['recent', 'Son açılanlar'], ['saved', 'Kaydedilenler'],
      ['common', 'Ortak program'], ['science', 'Fen Lisesi'],
      ...EXPERIMENT_TRACKS.map(({ label }) => [label, label]),
    ]) scope.add(new Option(label, value));
    if (only) scope.value = 'saved';
    scope.onchange = show;
    t.after(scope);
    function inScope(s) {
      switch (scope.value) {
        case 'recent': return visitedSet.has(s.code) && recent.includes(s.code);
        case 'saved': return isSaved(s.code);
        case 'common': return !s.fenLisesi;
        case 'science': return s.fenLisesi;
        default: return !scope.value || s.tags.includes(scope.value);
      }
    }
    g.value = String(grade || 0);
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
      if (scope.value === 'recent') results.sort((a, b) => recent.indexOf(a.code) - recent.indexOf(b.code));
      lib.querySelector('[role=status]').textContent = results.length + ' deney';
      rows.innerHTML =
        results
          .map(
            (s) =>
              `<div><button data-play="${s.code}"><img class="found" src="${illustration(s)}" alt="" loading="lazy" decoding="async" width="96" height="60"><span><small>${s.grade}. sınıf · ${s.theme} · <span class="row-code">${s.code}</span> ${badges(s)}${visitedSet.has(s.code) ? ' <span class="visited-mark" title="Daha önce incelendi">✓</span>' : ''}</small>${s.title}</span>${icon('arrow-up-right', 16)}</button><button data-pin="${s.code}" aria-label="Kaydet · ${s.title}" aria-pressed="${isSaved(s.code)}">${icon('bookmark', 19)}</button></div>`,
          )
          .join('') ||
        `<p>${only && !getPlan().length ? 'Deneylerin yanındaki yer imi simgesine dokunarak buraya ekleyebilirsin.' : 'Eşleşme yok. Farklı bir sözcük deneyebilir veya filtreleri kaldırabilirsin.'}</p><button data-clear>Tüm deneyleri göster</button>`;
      rows.scrollTop = 0;
      if (switchingFrom) {
        const current = rows.querySelector(`[data-play="${CSS.escape(switchingFrom)}"]`);
        if (current) {
          current.setAttribute('aria-current', 'true');
          current.querySelector('small').append(' · Açık deney');
          if (!input.value) current.scrollIntoView({ block: 'center', behavior: 'auto' });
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
        if (only || scope.value === 'saved') show();
      } else catalog();
    };
    if (!only && !grade && !theme && !tiny.matches) input.focus();
  }
  function saved() {
    catalog({ only: true });
  }
  function discover() {
    const groupMeta = [
      ['worlds', '3B Dünyalar ve Atölyeler'],
      ['museums', 'Müzeler ve Uzay'],
      ['exhibitions', 'Tematik Sergi Salonları'],
    ];
    const sections = groupMeta
      .map(([gk, gTitle]) => {
        const items = places.filter((p) => p[3] === gk);
        if (!items.length) return '';
        return `<div class="places-group"><h3>${gTitle}</h3>${items
          .map(
            ([id, name, sym, , desc]) =>
              `<button data-place="${id}">${icon(sym)}<span class="place-copy"><strong>${name}</strong>${desc ? `<small class="places-desc">${desc}</small>` : ''}</span>${icon('arrow-up-right', 17)}</button>`,
          )
          .join('')}</div>`;
      })
      .join('');
    sheet(
      'Keşfet',
      `<div class="rows places-rows">${sections}<div class="places-group"><h3>Görevler ve Görünüm</h3><button data-place="missions">${icon('book-open')}<span class="place-copy"><strong>Görevler</strong><small class="places-desc">Adım adım fizik görevleri ve keşif rozetleri</small></span>${icon('arrow-up-right', 17)}</button><button data-place="catalog">${icon('layers')}<span class="place-copy"><strong>Klasik katalog ve ders planı</strong><small class="places-desc">Eski görünüm ve tahmin soruları</small></span>${icon('arrow-up-right', 17)}</button></div></div>`,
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
  let switcher = null;
  let switchRoot = null;
  let switchStyleReady = null;
  function ensureSwitcher() {
    if (switcher) return;
    switcher = document.createElement('div');
    switcher.id = 'zirveSwitcher';
    switchRoot = switcher.attachShadow({ mode: 'open' });
    const switchStyle = style.cloneNode();
    switchStyleReady = new Promise((resolve) => {
      switchStyle.onload = switchStyle.onerror = resolve;
      setTimeout(resolve, 350);
    });
    switchRoot.append(switchStyle);
    switchRoot.addEventListener('keydown', (event) => event.stopPropagation());
    observeUiLangRoot(switchRoot);
    document.body.append(switcher);
  }

  function relatedExperiments(code) {
    const current = sims.find((s) => s.code === code);
    const peers = sims.filter((s) => s.family === current.family && s !== current);
    const byUnit = peers.length === 0;
    const list = byUnit ? unitExperiments(current).filter((s) => s !== current) : peers;
    const groups = [null, ...EXPERIMENT_TRACKS].map((track) => {
      const items = list.filter((s) => s.section === track);
      if (!items.length) return '';
      const title = track?.label || (byUnit ? 'Ünitedeki diğer deneyler' : 'Ana deney');
      return `<h3 class="track-heading ${track?.key || ''}">${title}</h3>` +
        items.map((s) => `<div><button data-play="${s.code}"><img class="found" src="${illustration(s)}" width="96" height="60" alt="" decoding="async"><span>${s.title}<small>${s.prompt}</small></span>${icon('arrow-up-right',16)}</button></div>`).join('');
    });
    sheet(byUnit ? current.theme : 'İlgili deneyler', `<p class="related-source">${current.title}</p><div class="rows related-rows">${groups.join('')}</div>`);
    lib.querySelector('.rows').onclick = (event) => {
      const button = event.target.closest('[data-play]');
      if (button) launch(button.dataset.play);
    };
  }
  async function switchExperiment(current, next, related = false) {
    if (switchingFrom || lib.open || brief.open) return;
    ensureSwitcher();
    switchingFrom = current;
    switchRoot.append(lib, brief);
    try {
      await switchStyleReady;
      if (!viewport.classList.contains('hidden')) return;
      if (next) {
        await launch(next);
      } else {
        if (related) relatedExperiments(current);
        else catalog();
        await new Promise((resolve) => lib.addEventListener('close', resolve, { once: true }));
      }
    } finally {
      root.append(lib, brief);
      switchingFrom = null;
    }
  }
  function badges(s) {
    return EXPERIMENT_TRACKS.filter(({ label }) => s.tags.includes(label))
      .map(({ key, label }) => '<span class="route ' + key + '">' + label + '</span>')
      .join('');
  }
  // Both crops share the focal point of the original 609 × 400 artwork.
  const photoFocus = {
    'FİZ.12.4.1': '50% 43%', 'FİZ.9.2.1-kumpas': '50% 56%',
    'FİZ.10.3.4': '50% 52%', 'FİZ.11.3.5': '50% 48%',
  };
  const focalPoint = (s) => photoFocus[s.code] || '50% 50%';
  async function confirmExperiment(s) {
    const { code } = s;
    brief.innerHTML =
      '<div class="intro-photo" style="--focus:' + focalPoint(s) + '"><img width="609" height="400" decoding="async"' +
      ' alt="" src="' +
      illustration(s) +
      '"><button class="round" aria-label="Yönergeyi kapat">' +
      icon('x') +
      '</button><div><small>' +
      s.grade +
      '. sınıf · ' +
      s.theme +
      '</small><h2 id="briefTitle" tabindex="-1">' +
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
    bindBackdropClose(brief, () => brief.close('cancel'));
    brief.returnValue = '';
    const done = new Promise((resolve) =>
      brief.addEventListener('close', () => resolve(brief.returnValue), { once: true }),
    );
    brief.showModal();
    brief.scrollTop = 0;
    brief.querySelector('#briefTitle').focus({ preventScroll: true });
    if ((await done) !== 'start') return false;
    if (brief.querySelector('.guide-preference input').checked) setSkipGuide(true);
    return true;
  }
  async function launch(code) {
    const s = sims.find((s) => s.code === code);
    if (!s || brief.open || (!active && !switchingFrom)) return;
    if (!skipGuide && !(await confirmExperiment(s))) return;
    if (!active && !switchingFrom) return;
    const isSwitching = Boolean(switchingFrom);
    closePanels();
    const url = lessonUrl(location.href, experimentPath(s));
    if (location.protocol !== 'file:') {
      if (isSwitching) {
        const state = history.state?.zirveSim ? { ...history.state, zirveSim: code } : history.state;
        history.replaceState(state, '', url);
      } else {
        rememberGallery(inUnit() ? code : null);
        history.pushState({ zirveSim: code }, '', url);
      }
    }
    onStart(code, s.screen, { switching: isSwitching });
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
  const scenes = covers.map(([art, id, a, b, prediction, task, ask, reason]) => ({
    art,
    id,
    a,
    b,
    prediction,
    task,
    ask,
    reason,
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
    try {
      if (typeof el.showPopover === 'function' && !el.matches(':popover-open')) el.showPopover();
    } catch {}
    el.classList.add('show');
    clearTimeout(snackTimer);
    snackTimer = setTimeout(() => {
      el.classList.remove('show');
      try {
        if (typeof el.hidePopover === 'function' && el.matches(':popover-open')) el.hidePopover();
      } catch {}
    }, 2100);
  }
  const art = $('.art');
  const cache = new Map();
  const wrap = (n) => (n + scenes.length) % scenes.length;
  const indexes = (g) => scenes.map((s, i) => (s.grade === g ? i : -1)).filter((i) => i !== -1);
  const sizeFor = (s) => sims.filter((t) => t.grade === s.grade && t.theme === s.theme).length;

  const gradeMemory = {};
  let intent = 0,
    serial = 0;
  const coverSrcset = (name) =>
    `assets/zirve/covers-800/${name}.webp 800w, assets/zirve/${name}.webp 1817w`;
  function imageFor(index) {
    if (cache.has(index)) return cache.get(index);
    const img = new Image();
    img.alt = '';
    img.className = scenes[index].art;
    img.width = 1817;
    img.height = 866;
    img.decoding = 'async';
    img.fetchPriority = index === intent ? 'high' : 'low';
    img.sizes = '(max-width: 760px) min(185vw, 970px), (max-aspect-ratio: 4/3) max(100vw, 142vh), 100vw';
    img.srcset = coverSrcset(img.className);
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
      duration: 340,
      easing: 'cubic-bezier(.38,0,.19,1)',
    });
    glide(
      img,
      [{ transform: 'translate3d(' + dir * 0.32 + '%,0,0) scale(1.014)' }, { transform: 'none' }],
      510,
    );
    dissolve.onfinish = () => {
      if (art.lastElementChild === img) art.replaceChildren(img);
    };
    while (art.childElementCount > 4) art.firstElementChild.remove();
  }
  function syncResumePill() {
    const btn = $('#resume-last');
    if (!btn) return;
    const list = getVisitedSims();
    const lastCode = list.length ? list[list.length - 1] : null;
    const lastSim = lastCode ? sims.find((s) => s.code === lastCode) : null;
    if (!lastSim) {
      btn.hidden = true;
      return;
    }
    btn.hidden = false;
    btn.title = 'Kaldığın yerden devam et: ' + lastSim.title;
    btn.innerHTML = icon('book-open', 14) + '<span>Son: ' + lastSim.title + '</span>';
    btn.onclick = () => launch(lastSim.code);
  }
  // Keep a small decoded first frame ready while the full card is loading.
  const thumbnails = new Map();
  function thumbnail(art) {
    if (!thumbnails.has(art)) {
      const image = new Image(320, 180);
      image.alt = '';
      image.fetchPriority = 'low';
      image.src = 'assets/zirve/previews/' + art + '.webp';
      thumbnails.set(art, image);
    }
    return thumbnails.get(art);
  }
  function warmThumbnails() {
    if (navigator.connection?.saveData) return;
    for (const scene of scenes) thumbnail(scene.art).decode().catch(() => {});
  }
  if ('requestIdleCallback' in window) window.requestIdleCallback(warmThumbnails, { timeout: 1400 });
  else setTimeout(warmThumbnails, 600);

  function showRail(s, animate) {
    const group = $('#cards'),
      different = +group.dataset.grade !== s.grade;
    $$('[data-level]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.level === s.grade));
    if (different) {
      group.dataset.grade = s.grade;
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', s.grade + '. sınıf üniteleri');
      group.innerHTML = indexes(s.grade)
        .map((k, j) => {
          const t = scenes[k];
          return `<button class="tile" data-scene="${k}"><span><small>${j + 1}. Ünite · ${sizeFor(t)} deney</small><strong>${t.theme}</strong></span>${icon('arrow-up-right', 18)}</button>`;
        })
        .join('');
      $$('#cards .tile').forEach((b, j) => {
        const k = +b.dataset.scene;
        const art = scenes[k].art;
        const preview = thumbnail(art).cloneNode();
        b.prepend(preview);
        const sharp = new Image(800, 381);
        sharp.alt = '';
        sharp.src = 'assets/zirve/covers-800/' + art + '.webp';
        sharp.decode().then(() => {
          if (!b.isConnected) return;
          preview.replaceWith(sharp);
          if (!reduce.matches) {
            sharp.before(preview);
            const fade = glide(sharp, [{ opacity: 0 }, { opacity: 1 }], 200);
            fade.onfinish = fade.oncancel = () => preview.remove();
          }
        }).catch(() => {}); // Keep the preview when offline.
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
            270,
            j * 25,
          );
      });
    }
    $$('#cards .tile').forEach((b) => {
      const on = +b.dataset.scene === selected,
        t = scenes[+b.dataset.scene];
      if (on) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
      b.title = t.theme + ' · ' + sizeFor(t) + ' deneyi gör';
    });
    syncResumePill();
  }
  const ctx = document.createElement('canvas').getContext('2d');
  function fit(s) {
    ctx.font = '590 100px Archivo';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '-5.5px';
    const em = Math.max(ctx.measureText(s.a).width, ctx.measureText(s.b).width) / 100;
    stage.style.setProperty('--fit', em.toFixed(3));
  }
  document.fonts.load('590 100px Archivo', 'Bilimsel Araştırma İvmesi').then(() => fit(scenes[selected]));
  function fadePrevious(dir) {
    const lead = $('#lead');
    const prevHeading = lead.querySelector('h1');
    if (!prevHeading) return;
    stage.querySelector('.previous')?.remove();
    const opacity = Number(getComputedStyle(prevHeading).opacity);
    if (opacity < 0.2) return;
    const leadRect = lead.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const width = lead.offsetWidth;
    const prev = lead.cloneNode(true);
    prev.removeAttribute('id');
    prev.removeAttribute('aria-live');
    prev.className = 'copy previous';
    prev.inert = true;
    prev.setAttribute('aria-hidden', 'true');
    prev.style.cssText =
      'position:absolute;pointer-events:none;left:' +
      (leadRect.left - stageRect.left) +
      'px;top:' +
      (leadRect.top - stageRect.top) +
      'px;width:' +
      width +
      'px;--fit:' +
      stage.style.getPropertyValue('--fit');
    stage.append(prev);
    const exit = prev.animate(
      [
        { opacity, transform: 'none' },
        { opacity: 0, transform: 'translateY(' + -5 * dir + 'px)' },
      ],
      { duration: 105, easing: 'ease-in', fill: 'forwards' },
    );
    exit.onfinish = () => prev.remove();
  }
  const scrub = $('.gauge input');
  scrub.max = String(scenes.length);
  function syncGauge(index) {
    const scene = scenes[index];
    scrub.value = String(index + 1);
    scrub.setAttribute('aria-valuetext', scene.grade + '. sınıf · ' + scene.theme);
    $('.gauge span').style.transform = 'scaleX(' + (index + 1) / scenes.length + ')';
  }
  let scrubTimer;
  scrub.oninput = () => {
    const index = Number(scrub.value) - 1;
    syncGauge(index);
    if (intent !== index) change(index, true, true, true);
  };
  // Keep controls mounted so a keyboard user can try either answer without losing focus.
  const speaker = $('.speaker');
  const partner = $('.partner');
  const speakerButton = $('.speaker .portrait');
  const choices = $$('.answers [data-choice]');
  const { ekin, fiz } = portraits;
  const predictionPanel = $('.prediction');
  function showPrediction(prediction) {
    const labels = {
      question: 'Ekin soruyor',
      hint: 'Fiz’den ipucu',
      retry: 'Fiz · Bir de böyle düşün',
      explanation: 'Fiz · Doğru tahmin!',
    };
    // Stack the four lines in one grid cell to reserve the tallest response at any text size.
    const lines = Object.keys(labels).map((key) => {
      const line = document.createElement('p');
      line.dataset.line = key;
      line.textContent = prediction[key];
      return line;
    });
    speaker.querySelector('.lines').replaceChildren(...lines);
    $('.answers').setAttribute('aria-label', prediction.question);
    choices.forEach((button, i) => {
      button.textContent = prediction.choices[i];
      button.onclick = (event) => speak(i === prediction.correct ? 'explanation' : 'retry', i, event.detail > 0);
    });
    function speak(key, choice = null, animate = true) {
      const asking = key === 'question';
      const ready = key === 'explanation';
      predictionPanel.dataset.response = key;
      const portrait = speaker.querySelector('img');

      speakerButton.title = asking ? 'Ekin’in görevini gör' : 'Ekin’in sorusuna dön';
      speakerButton.setAttribute('aria-label', speakerButton.title);
      if (asking) speakerButton.setAttribute('aria-haspopup', 'dialog');
      else speakerButton.removeAttribute('aria-haspopup');
      speakerButton.onclick = asking ? guide : (event) => speak('question', null, event.detail > 0);
      speaker.querySelector('strong').textContent = labels[key];
      for (const line of lines) line.setAttribute('aria-hidden', String(line.dataset.line !== key));
      choices.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(choice === i));
        button.classList.toggle('correct', choice === i && key === 'explanation');
      });
      const action = { question: 'Fiz’den ipucu', hint: 'Soruya dön', retry: 'Tekrar dene', explanation: 'Görevi gör' };
      partner.querySelector('img').src = asking ? fiz : ekin;
      partner.querySelector('.reply').textContent = action[key];
      partner.setAttribute('aria-label', action[key] + (asking ? ' al' : ready ? ' · Ekin’in görevi' : ' · Ekin’in sorusu'));
      if (ready) partner.setAttribute('aria-haspopup', 'dialog');
      else partner.removeAttribute('aria-haspopup');
      partner.onclick = ready ? guide : (event) => speak(asking ? 'hint' : 'question', null, event.detail > 0);
      presentSpeaker(portrait, speaker.querySelector('.lines'), asking ? 'ekin' : ready ? 'success' : 'fiz', animate);
    }
    speak('question', null, false);
  }
  function paintSlideContent(target, s, animate) {
    selected = target;
    grade = s.grade;
    gradeMemory[s.grade] = target;
    $('#classes span').textContent = s.grade + '. sınıf';
    $('#classes').setAttribute('aria-label', s.grade + '. sınıf · Sınıflar ve üniteler');
    stage.dataset.image = s.art;
    fit(s);
    $('#lead').innerHTML =
      `<button class="eyebrow" title="Ünitedeki deneyleri gör"><span>${s.grade}. SINIF</span><i></i><b>${s.theme.toLocaleUpperCase('tr')}</b><span class="mobile-count">${sizeFor(s)} deney</span>${icon('chevron-right', 15)}</button>
 <h1>${s.a}<br>${s.b}</h1>`;
    showPrediction(s.prediction);
    $('.eyebrow').onclick = () => openUnit(s);
    $('#unit-open').innerHTML =
      '<span class="minis">' +
      unitExperiments(s)
        .slice(0, 3)
        .map((t) => '<img alt="" width="40" height="35" decoding="async" loading="lazy" src="' + illustration(t) + '">')
        .join('') +
      '</span>' +
      sizeFor(s) +
      ' deneyi gör ' +
      icon('arrow-right', 17);
    $('#unit-open').onclick = () => openUnit(s);
    $('#start').innerHTML = playIcon + ' Deneyi incele';
    $('#hero-tag').innerHTML = badges(s);
    $('#num').textContent = num(target + 1);
    $('.last').textContent = num(scenes.length);
    syncGauge(target);
    showRail(s, animate);
    repaintPin();
  }
  async function change(i, move = false, updateUrl = true, scrubbing = false) {
    clearTimeout(scrubTimer);
    const target = wrap(i),
      dir = i >= selected ? 1 : -1,
      request = ++serial,
      s = scenes[target],
      isInitialPaint = !move && !$('#lead h1');
    intent = target;
    if (isInitialPaint) {
      paintSlideContent(target, s, false);
    }
    let img;
    try {
      img = await imageFor(target);
    } catch {
      if (request === serial) {
        if (!isInitialPaint) intent = selected;
        syncGauge(selected);
        toast('Kapak yüklenemedi. Tekrar dene.');
      }
      return;
    }
    if (request !== serial || (updateUrl && !active)) return;
    const animate = move && !reduce.matches;
    if (isInitialPaint) {
      placeImage(img, false, dir);
    } else {
      const oldPosition = $('.actions').getBoundingClientRect().top;
      if (animate && $('#lead h1')) fadePrevious(dir);
      placeImage(img, animate, dir);
      paintSlideContent(target, s, animate);
      if (move && viewport.scrollTop > 5)
        viewport.scrollTo({ top: 0, behavior: animate ? 'smooth' : 'auto' });
      if (animate) {
        const delta = oldPosition - $('.actions').getBoundingClientRect().top;
        const incoming = [
          { opacity: 0, transform: 'translate3d(0,' + dir * 7 + 'px,0)' },
          { opacity: 1, transform: 'none' },
        ];
        $('.actions').getAnimations().forEach((a) => a.cancel());
        if (Math.abs(delta) > 1)
          glide($('.actions'), [{ transform: 'translateY(' + delta + 'px)' }, { transform: 'none' }], 280);
        glide($('#hero-tag'), incoming, 210, 60);
        glide($('.eyebrow'), incoming, 220, 72);
        glide($('#lead h1'), incoming, 265, 86);
        glide($('.prediction'), incoming, 260, 112);
      }
    }
    if (updateUrl && location.protocol !== 'file:') {
      // The slider can emit hundreds of input events while dragging in WebKit.
      const commitCover = () => {
        if (serial === request && active && !inUnit())
          history.replaceState(null, '', galleryUrl(location.href, target ? s : null, false));
      };
      if (scrubbing) scrubTimer = setTimeout(commitCover, 150);
      else commitCover();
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

  $('.levels').addEventListener('keydown', (e) => {
    const buttons = Array.from($$('[data-level]'));
    const i = buttons.indexOf(e.target);
    if (i < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: buttons.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const button = buttons[(next + buttons.length) % buttons.length];
    button.focus({ preventScroll: true });
    button.click();
  });

  function guide() {
    const s = scenes[selected];
    sheet(
      'Ekin ve Fiz',
      `<section class="guides"><div class="guide-title"><small>${s.grade}. sınıf · ${s.theme}</small><strong>${s.title}</strong></div>
 <div><img src="assets/ekin_avatar.webp" width="64" height="64" decoding="async" alt=""><span><b>Ekin’in görevi</b>${s.task}</span></div>
 <div><img src="assets/fiz-portrait.webp" width="64" height="64" decoding="async" alt=""><span><b>Fiz soruyor</b>${s.ask}</span></div>
 <details><summary>Açıklamayı gör</summary><p>${s.reason}</p></details><button class="yellow">Deneyi incele ${icon('arrow-right', 18)}</button></section>`,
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
 <div class="units">${units.map((u, i) => {
   const unitSceneIdx = indexes(g).find((idx) => scenes[idx].theme === u) ?? indexes(g)[i];
   return `<button data-u="${i}" data-scene-idx="${unitSceneIdx}"><img class="unit-img" src="assets/zirve/previews/${scenes[unitSceneIdx].art}.webp" width="60" height="36" loading="lazy" decoding="async" alt="">${u} <span>${sims.filter((s) => s.grade === g && s.theme === u).length}</span>${icon('chevron-right', 15)}</button>`;
 }).join('')}</div>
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
          const k = Number(b.dataset.sceneIdx);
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
  menu.addEventListener('keydown', (event) => {
    const buttons = $$('[data-g]');
    const index = buttons.indexOf(event.target);
    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: buttons.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    buttons[(next + buttons.length) % buttons.length].click();
  });
  function openMobile() {
    const items = [
      ['layers', 'Sınıflar', classes],
      ['search', 'Tüm deneyler', () => catalog()],
      ['school', 'Lise Kampüsü', campus],
      ['flask-conical', 'Deneyap 3B Atölyesi', workshop],
      ['park', 'Fizik Parkı', () => visit('park')],
      ['compass', 'Keşfet', discover],
      ['bookmark', 'Kaydedilenler', saved],
      ['book-open', 'Ekin ve Fiz', guide],
    ];
    sheet(
      'Fizik Atlası',
      `<div class="rows">${items.map(([ic, title], i) => `<button data-m="${i}">${icon(ic)}<span>${title}</span>${icon('arrow-right', 18)}</button>`).join('')}</div>`,
    );
    $('#hamb').setAttribute('aria-expanded', 'true');
    lib.addEventListener('close', () => $('#hamb').setAttribute('aria-expanded', 'false'), { once: true });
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
        $('#classes').focus({ preventScroll: true });
      }
      return;
    }
    const isEl = target instanceof Element;
    if (isEl && target.matches('input,select,textarea')) {
      if (e.key === 'Escape') {
        if (target.value && target.id === 'within') {
          target.value = '';
          pictureList();
        } else {
          target.blur();
        }
      }
      return;
    }
    const inNavGroup = isEl && Boolean(target.closest('#cards, .levels, #grid'));
    if (inUnit()) {
      if (e.key === 'Escape') return returnHome();
      if (e.key === '/') {
        e.preventDefault();
        $('#within').focus();
        return;
      }
      if (!inNavGroup && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        openUnit(scenes[wrap(intent + (e.key === 'ArrowLeft' ? -1 : 1))]);
      }
      return;
    }
    if (e.key === '/') {
      e.preventDefault();
      catalog();
    }
    if (!inNavGroup && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      change(intent + (e.key === 'ArrowLeft' ? -1 : 1), true);
    }
  });
  let start;
  stage.addEventListener(
    'touchstart',
    (e) => {
      start = e.target !== scrub && e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  stage.addEventListener(
    'touchcancel',
    () => {
      start = null;
    },
    { passive: true },
  );
  stage.addEventListener(
    'touchend',
    (e) => {
      if (!start) return;
      const touch = [...e.changedTouches].find((t) => t.identifier === start.identifier);
      if (touch) {
        const dx = touch.clientX - start.clientX,
          dy = touch.clientY - start.clientY;
        if (Math.abs(dx) > 65 && Math.abs(dy) < Math.abs(dx) * 0.45) change(intent + (dx < 0 ? 1 : -1), true);
      }
      start = null;
    },
    { passive: true },
  );
  const deck = $('#unit'),
    landing = $('#landing'),
    viewer = $('#viewer');
  const illustration = (sim) => 'assets/zirve/scenes/' + sim.code.slice(4) + '.webp';
  // Keep simulation codes and the toolbar sequence stable. Group only the unit gallery.
  const unitExperiments = (s) => sims
    .filter((x) => x.grade === s.grade && x.theme === s.theme)
    .sort((a, b) => EXPERIMENT_TRACKS.indexOf(a.section) - EXPERIMENT_TRACKS.indexOf(b.section));
  const inUnit = () => !deck.hidden;
  let filtered = [],
    previewIndex = 0,
    routeNo = 0,
    swap = null;
  const tiny = matchMedia('(max-width:600px)');
  function searchLabel() {
    $('#within').placeholder = tiny.matches ? 'Ara…' : 'Ünitede ara…';
  }
  tiny.addEventListener('change', searchLabel);
  searchLabel();
  const playIcon =
    '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M5 4.8C5 2.6 6.6 2 8.2 3L20 10.1q2.7 1.8 0 3.7L8.2 21Q5 22.6 5 19Z"/></svg>';
  function rememberControl(sim) {
    return `<button class="remember" data-pin="${sim.code}" aria-pressed="${isSaved(sim.code)}" aria-label="Kaydet · ${sim.title}" title="Kaydet">${icon('bookmark', 19)}</button>`;
  }
  function pictureList(animate = false) {
    const group = unitExperiments(scenes[selected]),
      q = $('#within').value.trim(),
      match = q ? new Set(search(q)) : null,
      kindVal = $('#kind').value,
      visitedSet = new Set(getVisitedSims());
    filtered = group.filter(
      (sim) =>
        (!kindVal || (kindVal === 'Fen Lisesi' ? sim.fenLisesi : sim.tags.includes(kindVal))) &&
        (!match || match.has(sim)) &&
        (!$('#only').matches('[aria-pressed=true]') || isSaved(sim.code)),
    );
    $('#tally').textContent = filtered.length;
    const singleTrack = EXPERIMENT_TRACKS.some(({ label }) => kindVal === label);
    const sectionOf = (item) => singleTrack ? null : item.section;
    const counts = new Map();
    for (const item of filtered) {
      const section = sectionOf(item);
      counts.set(section, (counts.get(section) || 0) + 1);
    }
    function sectionHeading(sim, index) {
      const track = sectionOf(sim);
      if (!track || filtered[index - 1]?.section === track) return '';
      return `<h3 class="track-heading ${track.key}">${track.label}<span>${counts.get(track)} deney</span></h3>`;
    }
    $('#grid').innerHTML =
      filtered
        .map(
          (sim, i) => `${sectionHeading(sim, i)}<article class="study" data-section-size="${counts.get(sectionOf(sim))}" style="--delay:${Math.min(i, 5) * 44}ms">
 <div class="still" style="--focus:${focalPoint(sim)}"><img src="${illustration(sim)}" alt="" loading="eager" width="609" height="400" decoding="async"><span class="watch">${playIcon} Deneyi incele</span></div>
 <div class="summary"><div class="summary-head"><small>DENEY ${num(group.indexOf(sim) + 1)}${badges(sim)}${visitedSet.has(sim.code) ? ' <span class="visited-mark" title="Daha önce incelendi">✓</span>' : ''}</small>${rememberControl(sim)}</div><h3><button class="study-open" data-play="${sim.code}" aria-label="Deneyi aç · ${sim.title}">${sim.title}</button></h3><p>${sim.prompt}</p></div>
 <button class="inspect" title="Önizlemeyi büyüt" data-viewer="${i}" aria-label="Önizlemeyi büyüt · ${sim.title}">${icon('maximize-2', 17)}</button>
</article>`,
        )
        .join('') ||
      `<div class="no-results"><h3>${!q && !kindVal ? 'Bu ünitede henüz kayıtlı deneyin yok.' : 'Bu aramayla eşleşen deney yok.'}</h3><button id="clearUnit">Ünitenin tüm deneylerini göster ${icon('arrow-right', 18)}</button></div>`;
    $('#grid').classList.toggle('flow', animate && !reduce.matches);
  }
  function rememberGallery(code, tile) {
    if (location.protocol === 'file:') return;
    const gallery = { top: viewport.scrollTop, code, tile };
    if (inUnit()) {
      gallery.kind = $('#kind').value;
      gallery.query = $('#within').value;
      gallery.saved = $('#only').getAttribute('aria-pressed') === 'true';
    }
    history.replaceState({ ...history.state, gallery }, '');
  }
  function fillUnit(s, animate, saved) {
    const n = indexes(s.grade).indexOf(selected) + 1;
    const titles =
      s.theme === 'Fizik Bilimi ve Kariyer Keşfi' ? 'Fizik Bilimi ve<br>Kariyer Keşfi' : s.theme;
    $('#banner').innerHTML = `<img src="assets/zirve/${s.art}.webp" srcset="${coverSrcset(s.art)}" sizes="100vw" width="1817" height="866" decoding="async" class="panorama ${s.art}" alt="">
 <div class="banner-text"><button id="return">${icon('arrow-left', 18)} Üniteler</button>
 <div class="unit-headline"><small>${s.grade}. SINIF / ${num(n)}. ÜNİTE</small>
 <h1 tabindex="-1">${titles}</h1></div></div>
 <div class="steps"><button class="round" data-dir="-1" aria-label="Önceki ünite" title="${scenes[wrap(selected - 1)].theme}">${icon('arrow-left', 22)}</button><button class="round" data-dir="1" aria-label="Sonraki ünite" title="${scenes[wrap(selected + 1)].theme}">${icon('arrow-right', 22)}</button></div>`;
    $('#return').onclick = returnHome;
    $$('[data-dir]').forEach(
      (b) => (b.onclick = () => openUnit(scenes[wrap(intent + Number(b.dataset.dir))])),
    );
    $('#only').setAttribute('aria-pressed', Boolean(saved?.saved));
    $('#kind').value = saved?.kind || '';
    $('#within').value = saved?.query || '';
    pictureList(animate);
  }
  let previewTicket = 0;
  viewer.addEventListener('close', () => ++previewTicket);
  async function preview(i) {
    if (!filtered.length) return;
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
    const focused = root.activeElement?.dataset?.step;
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
  let viewerDownOnBackdrop = false;
  viewer.addEventListener('pointerdown', (e) => {
    viewerDownOnBackdrop = e.target === viewer;
  });
  viewer.onclick = (e) => {
    if ((e.target === viewer && viewerDownOnBackdrop) || e.target.closest('[data-dismiss]')) {
      viewerDownOnBackdrop = false;
      return viewer.close();
    }
    if (e.target === viewer) {
      viewerDownOnBackdrop = false;
      return;
    }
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
      toggle.innerHTML = icon(zoom ? 'minus' : 'plus', 18);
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
    if (brief.open || overview.open || filtered.length <= 1) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      preview(previewIndex + (e.key === 'ArrowLeft' ? -1 : 1));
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
    const saved = !push && history.state?.gallery;
    if (push && unit && !beforeUnit) rememberGallery(null, root.activeElement?.dataset.scene);

    const preload = unit
      ? unitExperiments(s)
          .slice(0, 6)
          .map((sim) => {
            const pic = new Image();
            pic.src = illustration(sim);
            return pic.decode().catch(() => {});
          })
      : [];
    if (!instant && preload.length) {
      await Promise.race([Promise.all(preload), new Promise((r) => setTimeout(r, 120))]);
    }
    if (!instant && !active) return;
    if (token !== routeNo) return;
    const commit = async () => {
      if (token !== routeNo) return;
      await change(index, false, false);
      if (token !== routeNo || (!instant && !active)) return;
      landing.hidden = unit;
      deck.hidden = !unit;
      $('#home').classList.toggle('browsing', unit);
      rootEl.dataset.paused = unit || !active ? '1' : '0';
      const navHome = root.querySelector('.logo');
      if (navHome) {
        if (unit) navHome.removeAttribute('aria-current');
        else navHome.setAttribute('aria-current', 'page');
      }
      const skip = root.querySelector('#skipToMain');
      if (skip) skip.setAttribute('href', unit ? '#unit' : '#landing');
      if (unit) fillUnit(s, !instant, saved);
      else $('#grid').replaceChildren();
      viewport.scrollTop = saved?.top ?? 0;
      if (push && location.protocol !== 'file:') {
        const url = galleryUrl(location.href, unit || index ? s : null, unit);
        if (unit && !beforeUnit) history.pushState({ fromStudio: true }, '', url);
        else history.replaceState(unit && history.state?.fromStudio ? { fromStudio: true } : null, '', url);
      }
      if (!instant || saved) {
        const previous = unit
          ? saved?.code && $('#grid [data-play="' + CSS.escape(saved.code) + '"]')
          : saved?.tile && $('[data-scene="' + CSS.escape(saved.tile) + '"]');
        const focus = previous || (unit ? $('.unit-headline h1') : $('#lead .eyebrow'));
        focus?.focus({ preventScroll: true });
        if (previous) {
          const rect = previous.getBoundingClientRect();
          if (rect.bottom < $('.head').offsetHeight || rect.top > innerHeight)
            previous.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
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
    const url = new URL(location.href);
    const { index, unit, migrate } = galleryRoute(url, scenes);
    if ((migrate || url.hash.startsWith('#/')) && url.protocol !== 'file:' && !url.searchParams.has('sim')) {
      history.replaceState(history.state, '', galleryUrl(url, scenes[index], unit));
    }
    return navigate(index, unit, false, instant);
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
                  '"><img src="assets/zirve/covers-800/' +
                  s.art +
                  '.webp" width="320" height="180" loading="lazy" decoding="async" alt=""><span><small>' +
                  (n + 1) +
                  '. Ünite · ' +
                  sizeFor(s) +
                  ' deney</small><strong>' +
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
    bindBackdropClose(overview, () => overview.close());
    overview.onclick = (e) => {
      const link = e.target.closest('[data-unit]');
      if (link) {
        overview.close();
        openUnit(scenes[+link.dataset.unit]);
      } else if (e.target.closest('header button')) overview.close();
    };
    overview.showModal();
    overview.scrollTop = 0;
  }
  root.addEventListener('click', (e) => {
    if (e.target.closest('#skipToMain')) {
      e.preventDefault();
      const main = inUnit() ? deck : landing;
      main.tabIndex = -1;
      main.focus();
      return;
    }
    const homeLink = e.target.closest('a[href="index.html"]');
    if (homeLink && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault();
      if (inUnit()) returnHome();
      else navigate(0, false);
      return;
    }
    if (!e.target.closest('[data-covers]') || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    showCovers();
  });
  window.addEventListener('popstate', (e) => {
    closePanels();
    const code = e.state?.zirveSim || linkedExperiment(lessonRoute(location), sims)?.code;
    if (code) {
      const sim = sims.find((s) => s.code === code);
      if (sim) onStart(sim.code, sim.screen);
      return;
    }
    if (viewport.classList.contains('hidden')) {
      onReturn();
      if (!new URL(location.href).searchParams.has('sim')) loadRoute(true);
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
        syncResumePill();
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
      document.documentElement.dataset.zirveHome = '1';
      rootEl.dataset.paused = inUnit() ? '1' : '0';
      if (document.body.classList.contains('etap-faz1')) rootEl.dataset.lowGpu = '1';
      else delete rootEl.dataset.lowGpu;
    },
    stop() {
      active = false;
      ++serial;
      ++routeNo;
      ++previewTicket;
      cache.clear();
      delete document.documentElement.dataset.zirveHome;
      rootEl.dataset.paused = '1';
      closePanels();
      swap?.skipTransition();
    },
    stopGuideAudio() {},
    syncTheme() {},
    enterFromCampus(sim) {
      active = true;
      return launch(sim.code);
    },
  };
}
