// Keep student writing out of shared URLs, timeline frames and physics state.
import { formatMathHTML } from './canvas2d.js';

const sheets = new WeakMap();

export function restoreStudy(sim, state, store) {
  if (sheets.has(state)) return;
  const saved = store.data.drafts[sim.code];
  if (!saved) return;
  const validIds = (items, count) => new Set(items.filter(i => Number.isInteger(i) && i >= 0 && i < count));
  try {
    const notes = new Map(saved.notes);
    const drafts = new Map(saved.answers);
    if (![...drafts.values()].every(arr => Array.isArray(arr) && arr.every(a => typeof a === 'string'))) return;
    if (sim.code === 'FİZ.9.1.3') {
      const ctrl = sim.controls.find(c => c.id === 'scientistIdx' || c.id === 'scientist');
      const people = ctrl?.options || [];
      for (const name of notes.keys()) {
        if (people.length && !people.some(p => p.label.includes(name))) notes.delete(name);
      }
    }
    if (saved.discs) state.solvedDiscs = validIds(saved.discs, 6);
    if (saved.examples) state.solvedExamples = validIds(saved.examples, 16);
    if (saved.cards) state.cardProgress = new Map(saved.cards.map(([id, items]) => [id, validIds(items, 8)]));
    if (Array.isArray(saved.solvedWorlds)) state.solvedWorlds = new Set(saved.solvedWorlds.filter(x => typeof x === 'string'));
    if (Array.isArray(saved.inspectedParts)) state.inspectedParts = new Set(saved.inspectedParts.filter(x => typeof x === 'string'));
    if (Array.isArray(saved.solvedCases)) state.solvedCases = validIds(saved.solvedCases, 8);
    if (Array.isArray(saved.testedScientists)) state.testedScientists = validIds(saved.testedScientists, 6);
    if (Array.isArray(saved.solvedCards)) state.solvedCards = validIds(saved.solvedCards, 7);
    sheets.set(state, { notes, drafts });
  } catch { /* Ignore an incomplete session record. */ }
}

export function saveStudy(sim, state, store) {
  const { notes, drafts } = sheets.get(state);
  const cards = state.cardProgress instanceof Map
    ? [...state.cardProgress].filter(([, set]) => set.size).map(([id, set]) => [id, [...set]]) : [];
  const hasWork = notes.size || state.solvedDiscs?.size || state.solvedExamples?.size || cards.length ||
    state.solvedWorlds?.size || state.inspectedParts?.size || state.solvedCases?.size ||
    state.testedScientists?.size || state.solvedCards?.size ||
    [...drafts.values()].some(arr => arr.some(Boolean));
  if (!hasWork && !store.data.drafts[sim.code]) return;
  const values = Object.fromEntries(sim.controls.map(c => [c.id, state[c.id]]));
  values.screen = state.activeScreen;
  store.data.drafts[sim.code] = {
    values, notes: [...notes], answers: [...drafts],
    discs: state.solvedDiscs instanceof Set ? [...state.solvedDiscs] : undefined,
    examples: state.solvedExamples instanceof Set ? [...state.solvedExamples] : undefined,
    cards: cards.length ? cards : undefined,
    solvedWorlds: state.solvedWorlds instanceof Set ? [...state.solvedWorlds] : undefined,
    inspectedParts: state.inspectedParts instanceof Set ? [...state.inspectedParts] : undefined,
    solvedCases: state.solvedCases instanceof Set ? [...state.solvedCases] : undefined,
    testedScientists: state.testedScientists instanceof Set ? [...state.testedScientists] : undefined,
    solvedCards: state.solvedCards instanceof Set ? [...state.solvedCards] : undefined
  };
  store.save();
}

export function studySheet(sim, state) {
  if (!sheets.has(state)) sheets.set(state, { notes: new Map(), drafts: new Map() });
  const { notes, drafts } = sheets.get(state);
  const task = sim.study(state, notes);
  const key = task.key || sim.code;
  if (!drafts.has(key)) drafts.set(key, task.prompts.map(() => ''));
  const answers = drafts.get(key);
  const evidence = [...notes.values(), ...task.records];
  return {
    ...task, answers, evidence, saved: notes.has(task.capture),
    captureMeasurement() {
      if (!task.capture) return;
      if (task.observe) {
        notes.set(task.capture, task.capture + ' — ' + task.observe());
        return;
      }
      const { headers, row } = sim.measure(state);
      const observation = headers.map((label, i) => label + ' ' + row[i]).join(' · ');
      notes.set(task.capture, task.capture + ' — ' + observation);
    },
    ready: !task.missing && answers.every(answer => answer.trim()),
    text() {
      return [sim.code + ' · ' + sim.title, task.title,
        ...(task.source ? ['Kurum sayfası · ' + task.source.url] : []),
        'Gözlemler ve bilgiler', ...evidence,
        ...task.prompts.map((prompt, i) => prompt + '\n' + answers[i].trim()),
        'Öz değerlendirme', task.review
      ].join('\n\n');
    }
  };
}

function downloadSheet(sim, sheet, linkText) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([sheet.text(), linkText], { type: 'text/plain;charset=utf-8' }));
  link.download = sim.code + '-' + sheet.title + '.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

export function mountStudySheet(container, sim, state, switchScreen, complete, fair, applyTrial) {
  if (!sim.study) return null;
  const { store, project } = fair;
  const { stations, name } = project;
  const station = stations.find(s => s.code === sim.code);
  const route = document.createElement('button');
  route.type = 'button';
  route.className = 'fair-switch';
  route.onclick = () => fair.open();
  function progress() {
    route.innerHTML = `<span>${name} <b>${store.count}/${stations.length} ↗</b></span>
      <span class="fair-track">${stations.map(s => `<i class="${store.isComplete(s) ? 'done' : s === station ? 'here' : ''}"></i>`).join('')}</span>`;
  }
  progress();
  const intro = document.createElement('section');
  intro.className = 'study-intro';
  container.prepend(route, intro);
  const body = document.createElement('section');
  body.className = 'study-sheet';
  container.append(body);
  const saveNote = document.createElement('small');
  saveNote.className = 'fair-save-note';
  saveNote.setAttribute('role', 'status');
  container.append(saveNote);
  function saveDraft() {
    saveStudy(sim, state, store);
    if (saveNote.textContent !== store.message) saveNote.textContent = store.message;
  }
  let lastView;
  function refresh() {
    const sheet = studySheet(sim, state);
    const view = JSON.stringify([sheet.title, sheet.capture, sheet.evidence, sheet.missing, sheet.reading, state[sheet.choices?.id]]);
    if (!sheet.trials || view !== lastView) saveDraft();
    if (lastView === view) return;
    lastView = view;
    const expanded = body.querySelector('details')?.open || false;
    const bridgeOpen = intro.querySelector('details')?.open || false;
    const { drafts } = sheets.get(state);
    const choiceKey = 'choice-' + sim.code;
    intro.replaceChildren();
    body.replaceChildren();
    function add(parent, tag, text) {
      const el = document.createElement(tag);
      el.textContent = text;
      parent.append(el);
      return el;
    }
    function button(parent, label, action) {
      const btn = add(parent, 'button', label);
      btn.type = 'button';
      btn.addEventListener('click', action);
      return btn;
    }
    add(intro, 'strong', (station.index + 1) + '. ' + sheet.title);
    if (sheet.trials) add(intro, 'div', station.brief);
    if (project.grade && station.index && !store.data.entries[stations[station.index - 1].code]) {
      button(intro, 'Önceki çalışma eksik · ' + store.next.title + ' →', () => fair.go(store.next)).className = 'missing-station';
    }
    const prior = stations[station.index - 1];
    const previous = store.data.entries[prior?.code];
    if (previous) {
      const bridge = add(intro, 'details', '');
      bridge.open = bridgeOpen;
      add(bridge, 'summary', 'Önceki istasyondan · ' + previous.title);
      for (const answer of previous.answers) add(bridge, 'p', answer);
      if (sheet.trials) {
        for (const record of previous.evidence) add(bridge, 'p', record);
      }
      add(bridge, 'strong', station.bridge);
    }
    let plan;
    if (sheet.plan) {
      const label = add(intro, 'label', sheet.plan);
      plan = add(label, 'textarea', '');
      plan.rows = 2;
      plan.value = sheet.answers[0];
      plan.oninput = () => {
        sheet.answers[0] = plan.value;
        saveDraft();
        body.querySelector('.fair-next')?.remove();
      };
    }
    if (sheet.trials) {
      const trialBox = add(intro, 'div', '');
      trialBox.className = 'project-trials';
      add(trialBox, 'span', sheet.pending ? 'Düzeneği seç, sonucu incele ve kaydet.' : 'Gözlemler hazır. Yorumunu aşağıya yaz.');
      const choice = sheet.choices;
      let select;
      if (choice) {
        const label = add(trialBox, 'label', choice.label);
        select = add(label, 'select', '');
        for (const value of choice.options) select.add(new Option(value, value));
        select.value = drafts.get(choiceKey)?.[0] || (choice.options.includes(state[choice.id]) ? state[choice.id] : sheet.trials.at(-1).values[choice.id]);
        select.onchange = () => {
          drafts.set(choiceKey, [select.value]);
          const values = sheet.trials.at(-1).values;
          applyTrial({ values: { ...values, [choice.id]: Number(select.value) } });
        };
      }
      for (const trial of sheet.trials) {
        const saved = sheets.get(state).notes.has(trial.label);
        const btn = button(trialBox, (saved ? '✓ ' : '') + trial.label, () => {
          if (select && trial === sheet.trials.at(-1)) {
            applyTrial({ values: { ...trial.values, [choice.id]: Number(select.value) } });
          } else applyTrial(trial);
          intro.querySelector('.record-trial')?.focus({ preventScroll: true });
        });
        if (saved) btn.dataset.saved = 'true';
        btn.setAttribute('aria-pressed', String(trial.label === sheet.capture));
      }
      if (sheet.capture) {
        button(trialBox, (sheet.saved ? 'Güncelle · ' : 'Kaydet · ') + sheet.capture, () => {
          const current = studySheet(sim, state);
          if (current.capture === sheet.capture) current.captureMeasurement();
          refresh();
          (intro.querySelector('.project-trials button[aria-pressed]:not([data-saved])') || body.querySelector('textarea'))?.focus();
        }).className = 'record-trial';
      }
    } else add(intro, 'div', sheet.missing || 'Kanıtların hazır. Aşağıda kendi yorumunu yaz.');
    if (sheet.reading) {
      const readEl = add(intro, 'div', '');
      readEl.className = 'study-reading';
      readEl.innerHTML = formatMathHTML(sheet.reading);
    }
    if (!sheet.trials && sheet.capture) {
      button(body, sheet.saved ? 'Ölçümü güncelle' : 'Ölçümü çalışmama ekle', () => {
        sheet.captureMeasurement();
        refresh();
      });
    }
    if (sheet.evidence.length) {
      const details = add(body, 'details', '');
      details.open = expanded;
      add(details, 'summary', 'Kanıtlarım (' + sheet.evidence.length + ')');
      const list = add(details, 'ul', '');
      for (const item of sheet.evidence) {
        const li = add(list, 'li', '');
        li.innerHTML = formatMathHTML(item);
      }
    }
    if (sheet.source) {
      const a = add(body, 'a', sheet.key + ' kurum sayfasını incele ↗');
      a.href = sheet.source.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    if (sheet.missing && sheet.nextScreen && sheet.nextScreen !== state.activeScreen) {
      const next = sim.screens.find(screen => screen.id === sheet.nextScreen);
      button(body, next.label + ' →', () => switchScreen(next.id));
    }
    if (sheet.missing && !sheet.source) return;
    const status = document.createElement('div');
    status.setAttribute('role', 'status');
    const markEdited = () => {
      saveDraft();
      status.textContent = store.data.entries[sim.code] ? 'Taslağın değişti. Portfolyonu güncellemeyi unutma.' : '';
      body.querySelector('.fair-next')?.remove();
    };
    if (plan) plan.oninput = () => {
      sheet.answers[0] = plan.value;
      markEdited();
    };
    const fields = sheet.prompts.map((prompt, i) => {
      if (plan && i === 0) return plan;
      const label = add(body, 'label', prompt);
      const input = add(label, 'textarea', '');
      input.rows = 3;
      input.value = sheet.answers[i];
      input.addEventListener('input', () => {
        sheet.answers[i] = input.value;
        markEdited();
      });
      return input;
    });
    const draftKey = 'bridge-' + (sheet.key || sim.code);
    let cited = '';
    if (sheet.trials && prior && !previous) {
      add(body, 'div', 'Yorumun taslakta. Bağlantıyı kurmak için önce ' + prior.title + ' çalışmasını portfolyona ekle.');
      button(body, '← ' + store.next.title, () => fair.go(store.next));
      return;
    }
    if (previous) {
      if (sheet.trials) {
        const cite = add(body, 'label', 'Önceki istasyondan bir kanıt seç');
        const picker = add(cite, 'select', '');
        for (const record of previous.evidence) picker.add(new Option(record.split(' — ')[0], record));
        const saved = drafts.get(draftKey)?.[1];
        if (previous.evidence.includes(saved)) picker.value = saved;
        cited = picker.value;
        const excerpt = add(body, 'div', cited);
        excerpt.className = 'study-citation';
        picker.onchange = () => {
          cited = picker.value;
          excerpt.textContent = cited;
          drafts.set(draftKey, [drafts.get(draftKey)?.[0] || '', cited]);
          markEdited();
        };
      }
      const label = add(body, 'label', station.bridge + (sheet.trials ? '' : ' (İsteğe bağlı)'));
      const bridge = add(label, 'textarea', '');
      if (sheet.trials) fields.push(bridge);
      bridge.rows = 2;
      bridge.value = drafts.get(draftKey)?.[0] || '';
      bridge.oninput = () => {
        drafts.set(draftKey, [bridge.value, cited]);
        markEdited();
      };
    }
    add(body, 'em', sheet.review);
    if (!sheet.missing) {
      const finish = button(body, store.data.entries[sim.code] ? 'Portfolyomu güncelle' : 'Portfolyoma ekle', () => {
        const empty = fields.find(input => !input.value.trim());
        if (empty) {
          status.textContent = 'Önce boş kalan soruyu yanıtla.';
          empty.focus();
          return;
        }
        const current = studySheet(sim, state);
        const connection = drafts.get(draftKey)?.[0]?.trim();
        if (!store.submit(sim.code, current, connection, cited)) {
          status.textContent = store.failed
            ? 'Çalışman yalnızca bu sayfada. Kaydı yeniden dene veya sayfadan çıkmadan indir.'
            : 'Ölçümlerini ve önceki istasyondan seçtiğin kanıtı kontrol et.';
          saveNote.textContent = store.message;
          progress();
          return;
        }
        complete();
        progress();
        finish.textContent = 'Portfolyomu güncelle';
        if (saveNote.textContent !== store.message) saveNote.textContent = store.message;
        status.textContent = '✓ Çalışman portfolyona eklendi.';
        body.querySelector('.fair-next')?.remove();
        const next = stations.slice(station.index + 1).find(s => !store.isComplete(s)) || store.next;
        const action = button(body, next ? (next.index + 1) + '. ' + next.title + ' →' : 'Portfolyomu oluştur →', () => fair.go(next));
        action.className = 'fair-next';
        status.after(action);
        action.focus();
      });
      finish.className = 'study-finish';
    }
    body.append(status);
    button(body, 'Çalışmamı indir (.txt)', () => {
      const connection = drafts.get(draftKey)?.[0]?.trim();
      downloadSheet(sim, sheet, connection ? ['','', station.bridge, cited, connection].join('\n') : '');
    });
  }
  refresh();
  return refresh;
}
