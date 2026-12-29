const EXPO_HALL_IDS = new Set([
  'metrology', 'hydro', 'observatory', 'particle',
  'seismic_expo', 'medical_physics', 'teknofest', 'materials',
  'photonics', 'fusion', 'museum', 'acoustics'
]);

// The campus owns a WebGL context only while its dialog is open. Keep the
// catalogue and application navigation in the host, outside the 3D renderer.
export function openSchoolCampus({ sims, onSelect, onLeave, destinations, destination = 'kampus' }) {
  if (document.getElementById('schoolCampus')) return;
  if (!EXPO_HALL_IDS.has(destination) && Object.hasOwn(destinations, destination)) {
    onLeave(true);
    destinations[destination]?.();
    return;
  }
  const dialog = document.createElement('dialog');
  dialog.id = 'schoolCampus';
  dialog.setAttribute('aria-label', 'Lise Kampüsü');
  dialog.innerHTML = `
    <button type="button" class="school-home">‹ Ana sayfa</button>
    <iframe title="Lise Kampüsü, Bilim ve Teknoloji Vadisi ve Fizik Parkı"></iframe>
    <dialog aria-labelledby="schoolTopic">
      <header><h2 id="schoolTopic"></h2><button type="button" aria-label="Kampüse dön">✕</button></header>
      <input type="search" placeholder="Deney ara" aria-label="Deney ara">
      <div class="school-list"></div>
    </dialog>`;
  const frame = dialog.querySelector('iframe');
  const panel = dialog.querySelector('dialog');
  const search = panel.querySelector('input');
  const list = panel.querySelector('.school-list');
  const setCampusPaused = (paused) => {
    try { frame.contentWindow?.dispatchEvent(new CustomEvent('campus-pause', { detail: Boolean(paused) })); } catch (_) {}
  };
  const leave = (action) => {
    const expoDlg = document.getElementById('campusExpoDialog');
    if (expoDlg) {
      if (expoDlg.open) expoDlg.close();
      expoDlg.remove();
    }
    try { frame.contentWindow?.dispatchEvent(new CustomEvent('campus-dispose')); } catch (_) {}
    frame.src = 'about:blank';
    if (panel.open) panel.close();
    dialog.close();
    dialog.remove();
    onLeave(Boolean(action));
    action?.();
  };
  dialog.querySelector('.school-home').onclick = () => leave();
  dialog.oncancel = event => {
    event.preventDefault();
    leave();
  };
  panel.querySelector('button').onclick = () => panel.close();
  panel.onclose = () => frame.focus();
  function visitedSimCodes() {
    try {
      const raw = localStorage.getItem('tymm_visited_sims_v3');
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (_) { return new Set(); }
  }
  function catalogue(title, filter) {
    const choices = sims.filter(filter);
    const seen = visitedSimCodes();
    panel.querySelector('h2').textContent = title;
    search.value = '';
    search.oninput = () => {
      list.replaceChildren();
      const query = search.value.trim().toLocaleLowerCase('tr');
      const groups = new Map();
      for (const sim of choices) {
        const topic = sim.grade + '. sınıf · ' + sim.theme;
        if (!(topic + ' ' + sim.title + ' ' + sim.code).toLocaleLowerCase('tr').includes(query)) continue;
        const key = sim.theme || (sim.grade + '. sınıf');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push({ sim, topic });
      }
      const multiGroup = groups.size > 1;
      for (const [themeName, items] of groups) {
        if (multiGroup) {
          const heading = document.createElement('div');
          heading.className = 'school-theme';
          heading.style.cssText = 'font:700 11px/1.3 system-ui;letter-spacing:.04em;text-transform:uppercase;opacity:.72;margin:10px 2px 4px';
          const doneInGroup = items.filter(({ sim }) => seen.has(sim.code)).length;
          heading.textContent = doneInGroup ? `${themeName} (${doneInGroup}/${items.length})` : themeName;
          list.append(heading);
        }
        for (const { sim, topic } of items) {
          const button = document.createElement('button');
          button.type = 'button';
          const isSeen = seen.has(sim.code);
          const label = document.createElement('small');
          label.textContent = isSeen ? `${topic} · ✓ İncelendi` : topic;
          button.append(label, sim.title);
          button.onclick = () => leave(() => onSelect(sim));
          list.append(button);
        }
      }
      if (!list.childElementCount) list.textContent = 'Eşleşen deney bulunamadı.';
      list.scrollTop = 0;
    };
    search.oninput();
    panel.showModal();
    search.focus();
  }
  async function handleExpoVisit(detail) {
    try {
      const { openCampusExhibition } = await import('./campus_exhibitions.js');
      if (!dialog.isConnected) return;
      setCampusPaused(true);
      let switchingHall = false;
      openCampusExhibition(detail, {
        onClose: () => {
          try { frame.contentWindow?.dispatchEvent(new CustomEvent('campus-expo-progress')); } catch (_) {}
          if (!switchingHall) {
            setCampusPaused(false);
            frame.focus();
          }
        },
        onOpenSim: (simCode) => {
          const target = sims.find(s => s.code === simCode);
          if (target) leave(() => onSelect(target));
        },
        onOpenRelatedHall: detail === 'museum' && Object.hasOwn(destinations, 'museum')
          ? () => { switchingHall = true; leave(destinations.museum); }
          : detail === 'hydro'
            ? () => { switchingHall = true; queueMicrotask(() => handleExpoVisit('acoustics')); }
            : detail === 'acoustics'
              ? () => { switchingHall = true; queueMicrotask(() => handleExpoVisit('hydro')); }
              : null,
        relatedHallLabel: detail === 'hydro'
          ? 'Akustik ve Ses Fiziği →'
          : detail === 'acoustics'
            ? 'Dalga Havuzu →'
            : 'Bilim İnsanları Müzesi →',
        onOpenScientist: Object.hasOwn(destinations, 'scientist')
          ? (scientistId) => { switchingHall = true; leave(() => destinations.scientist(scientistId)); }
          : null
      });
    } catch (err) {
      setCampusPaused(false);
      console.error('Sergi salonu yüklenemedi:', err);
    }
  }
  frame.addEventListener('campus-visit', ({ detail }) => {
    if (detail === 'home') leave();
    else if (detail && typeof detail === 'object' && detail.type === 'sim') {
      const target = sims.find(s => s.code === detail.code);
      if (target) leave(() => onSelect(target));
    } else if (detail && typeof detail === 'object' && detail.type === 'grade-theme') {
      const g = Number(detail.grade), th = detail.theme;
      catalogue(g + '. Sınıf · ' + th, sim => Number(sim.grade) === g && sim.theme === th);
    } else if ([9, 10, 11, 12].includes(detail)) {
      catalogue(detail + '. Sınıf Deneyleri', sim => Number(sim.grade) === detail);
    } else if (typeof detail === 'string' && EXPO_HALL_IDS.has(detail)) {
      handleExpoVisit(detail);
    } else if (Object.hasOwn(destinations, detail)) {
      leave(destinations[detail]);
    }
  });
  frame.addEventListener('campus-board', ({ detail }) => {
    const hide = Boolean(detail);
    dialog.querySelector('.school-home').hidden = hide;
  });
  const area = ['park', 'vadi'].includes(destination) ? '#' + destination : '';
  frame.src = 'assets/campus/index.html' + area;
  document.body.append(dialog);
  dialog.showModal();
  frame.focus();
  if (EXPO_HALL_IDS.has(destination)) handleExpoVisit(destination);
}
