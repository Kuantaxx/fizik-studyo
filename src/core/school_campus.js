// The campus owns a WebGL context only while its dialog is open. Keep the
// catalogue and application navigation in the host, outside the 3D renderer.
export function openSchoolCampus({ sims, onSelect, onLeave, destinations }) {
  if (document.getElementById('schoolCampus')) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'schoolCampus';
  dialog.setAttribute('aria-label', '3B Lise Kampüsü');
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
  const leave = (action) => {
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
  const collections = {
    catalogue: ['Deney Dolabı', () => true],
    energy: ['Enerji deneyleri', sim => sim.theme === 'Enerji'],
    waves: ['Dalga deneyleri', sim => sim.theme === 'Dalgalar'],
    aviation: ['Uçuş ve aerodinamik', sim => /kanat|hava direnci|bernoulli|açık hava basıncı/i.test(sim.title)],
    seismic: ['Deprem ve titreşim', sim => /deprem|rezonans|enine ve boyuna|harmonik hareket/i.test(sim.title)],
    orbit: ['Gök mekaniği ve gözlem', sim => /kepler|kütle çekim|yörünge|uydu|gezegenlerde çekim|teleskop|elektromanyetik dalga spektrumu/i.test(sim.title)],
    pendulum: ['Sarkaç ve zaman', sim => /sarkaç|periyot/i.test(sim.title)],
    matter: ['Madde ve parçacıklar', sim => sim.theme === 'Madde ve Doğası']
  };
  function catalogue(title, filter) {
    const choices = sims.filter(filter);
    panel.querySelector('h2').textContent = title;
    search.value = '';
    search.oninput = () => {
      list.replaceChildren();
      const query = search.value.trim().toLocaleLowerCase('tr');
      for (const sim of choices) {
        const topic = sim.grade + '. sınıf · ' + sim.theme;
        if (!(topic + ' ' + sim.title + ' ' + sim.code).toLocaleLowerCase('tr').includes(query)) continue;
        const button = document.createElement('button');
        button.type = 'button';
        const label = document.createElement('small');
        label.textContent = topic;
        button.append(label, sim.title);
        button.onclick = () => leave(() => onSelect(sim));
        list.append(button);
      }
      if (!list.childElementCount) list.textContent = 'Eşleşen deney bulunamadı.';
      list.scrollTop = 0;
    };
    search.oninput();
    panel.showModal();
    search.focus();
  }
  frame.addEventListener('campus-visit', ({ detail }) => {
    if (detail === 'home') leave();
    else if (detail && typeof detail === 'object' && detail.type === 'sim') {
      const target = sims.find(s => s.code === detail.code);
      if (target) leave(() => onSelect(target));
    } else if (detail && typeof detail === 'object' && detail.type === 'grade-theme') {
      const g = Number(detail.grade), th = detail.theme;
      catalogue(g + '. Sınıf · ' + th, sim => Number(sim.grade) === g && sim.theme === th);
    } else if (Object.hasOwn(collections, detail)) catalogue(...collections[detail]);
    else if ([9, 10, 11, 12].includes(detail)) catalogue(detail + '. Sınıf Deneyleri', sim => Number(sim.grade) === detail);
    else if (Object.hasOwn(destinations, detail)) leave(destinations[detail]);
  });
  frame.addEventListener('campus-board', ({ detail }) => {
    const hide = Boolean(detail);
    dialog.querySelector('.school-home').hidden = hide;
  });
  frame.src = 'assets/campus/index.html';
  document.body.append(dialog);
  dialog.showModal();
  frame.focus();
}
