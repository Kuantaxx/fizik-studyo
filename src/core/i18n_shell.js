/**
 * Lightweight, reversible TR / EN UI shell switcher for international demos & jury reviews.
 * Defaults strictly to 'tr' so Turkish classroom behavior and tests remain untouched.
 * Supports `?lang=en` URL parameter or `localStorage.tymm_ui_lang`.
 */

const STORAGE_KEY = 'tymm_ui_lang';

const ID_TEXT_EN = {
  btnGoHome: { span: 'Home', title: 'Return to Home' },
  btnOpenCmdPalette: { sel: '.topbar-search-lbl', text: 'Search Experiments', title: 'Quick Search Experiments & Concepts (⌘K / Ctrl+K)' },
  btnQuickFocus: { sel: '.tb-focus-lbl', text: 'Focus', title: 'Fullscreen Focus Mode [Z]' },
  btnQuickGuide: { sel: '.tb-pill-lbl', text: 'Guide', title: 'Experiment Guide & Prediction [U]' },
  btnQuickNarrator: { sel: '.tb-pill-lbl', text: 'Voice', title: 'Turkish Voice Guide' },
  btnReopenControls: { sel: '.compact-parameters-label', text: 'Controls', title: 'Toggle Right Controls Panel' },
  btnToggleHighContrast: { span: 'High contrast (AAA)' },
  btnToggleColorblind: { span: 'Colorblind-safe palette' },
  btnBookmarkSim: { span: 'Add / remove lesson bookmark' },
  btnShareLink: { span: 'QR code & share link' },
  btnSmartboardMode: { span: 'Classroom Presentation' },
  btnClassroomFocusMode: { span: 'Focused Classroom Mode' },
  btnSnapshot: { span: 'Download stage snapshot' },
  btnRecordVideo: { span: 'Record video' },
  btnOpenClassroomPoll: { span: 'Live classroom session' },
  btnTogglePinNotes: { span: 'Pin teacher note on stage' },
  btnToggleARMode: { span: 'Place on desk (AR)' },
  btnOpenGuide: { span: 'Experiment guide' },
  btnToggleNarrator: { span: 'Voice experiment guide' },
  btnOpenParamSweep: { span: 'Auto parameter sweep' },
  btnOpenUnitTool: { span: 'Unit converter' },
  btnOpenSandbox: { span: 'Deneyap Workshop' },
  btnOpenSocratic: { span: 'Missions & concept checks' },
  btnOpenConceptMap: { span: 'Grades 9→12 concept map' },
  btnOpenChallenges: { span: 'Repair tasks & certificate' },
  btnOpenLiveSensors: { span: 'Mic & sensor bridge' },
  btnOpenVideoTracker: { span: 'Video motion tracker' },
  btnToggleAudio: { span: 'Experiment sound' },
  btnFocusMode: { span: 'Focus view' },
  inspectorPaneLabel: { text: 'Controls' },
  simGraphHeading: { text: 'Live Graph' },
  btnGhostGraph: { text: 'Pin' },
  btnPlayPause: { sel: '#playPauseLabel', text: 'Play' },
  btnReset: { span: 'Reset' },
  btnRecordPoint: { span: 'Record data' },
  btnOpenGraph: { span: 'Graph' },
  btnToggleTelemetry: { sel: '.telemetry-title', text: 'Measurements' },
  btnPresentationPredict: { text: 'Hide results' },
  btnPresentationQuiz: { text: 'Class question' },
  btnPresentationTask: { text: 'Show task' },
  btnPresentationGraph: { text: 'Expand graph' },
  btnPresentationDraw: { text: 'Draw' },
  btnPresentationShare: { text: 'QR Code' },
  btnPresentationExit: { text: 'Exit presentation' }
};

const EXACT_TEXT_EN = new Map([
  ['Öğretmen', 'Teacher'],
  ['Araçlar', 'Tools'],
  ['Sistem', 'System'],
  ['Açık', 'Light'],
  ['Koyu', 'Dark'],
  ['Sepya', 'Sepia'],
  ['Projeksiyon', 'Projector'],
  ['Kara Tahta', 'Chalkboard'],
  ['Monokrom', 'Monochrome'],
  ['Yazı Boyutu', 'Font Size'],
  ['Renk Modu', 'Color Theme'],
  ['Erişilebilirlik', 'Accessibility'],
  ['Dil / Language', 'Language / Dil'],
  ['Tümü', 'All'],
  ['Kontroller', 'Controls'],
  ['Grafik', 'Graph'],
  ['Zaman (t)', 'Time (t)'],
  ['Hız', 'Speed'],
  ['Simülasyon', 'Simulation'],
  ['Görev', 'Task'],
  ['2B', '2D'],
  ['2B+3B', '2D+3D'],
  ['3B', '3D'],
  ['Grafik değerlerini incele', 'Inspect graph values'],
  ['Sık Kullanılan', 'Frequent'],
  ['Öğretim', 'Learning'],
  ['Ölçüm & Analiz', 'Measurement & Analysis'],
  ['Ses', 'Audio'],
  ['9. Sınıf', 'Grade 9'],
  ['10. Sınıf', 'Grade 10'],
  ['11. Sınıf', 'Grade 11'],
  ['12. Sınıf', 'Grade 12'],
  ['Tümü (193)', 'All (193)'],
  ['3B Fizik Şehri', '3D Physics City'],
  ['Bilim Tarihi Müzesi', 'Science History Museum'],
  ['Deneyap Atölyesi', 'Deneyap Workshop']
]);

let currentLang = 'tr';
let homeObserver = null;
const shadowRoots = new Set();
const shadowObservers = new WeakMap();
const originalTextMap = new WeakMap();
let isTranslatingShadow = false;

const ZIRVE_TEXT_EN = new Map([
  // Header / Nav
  ['Fizik Atlası', 'Physics Atlas'],
  ['Ana sayfa', 'Home'],
  ['Sınıflar', 'Grades'],
  ['Lise Kampüsü', 'High School Campus'],
  ['Deneyap', 'Deneyap'],
  ['Fizik Parkı', 'Physics Park'],
  ['Keşfet', 'Explore'],
  ['İçeriğe atla', 'Skip to content'],
  // Hero / Rail / Unit / Catalog
  ['Deneyi incele', 'Explore experiment'],
  ['Deneyi başlat', 'Start experiment'],
  ['Üniteler', 'Units'],
  ['Tüm deneyler', 'All experiments'],
  ['Tümü', 'All'],
  ['9. sınıf', 'Grade 9'],
  ['10. sınıf', 'Grade 10'],
  ['11. sınıf', 'Grade 11'],
  ['12. sınıf', 'Grade 12'],
  ['Deneyler', 'Experiments'],
  ['Destekleme', 'Support'],
  ['Zenginleştirme', 'Enrichment'],
  ['Fen Lisesi', 'Science High'],
  ['Tüm sınıflar', 'All grades'],
  ['Tüm üniteler', 'All units'],
  ['Ortak program', 'Core curriculum'],
  ['Kaydedilenler', 'Saved'],
  ['Son incelenenler', 'Recently viewed'],
  ['Tüm deneyleri göster', 'Show all experiments'],
  ['Deney ara', 'Search experiments'],
  // Keşfet groups, places & guide prefs
  ['3B Dünyalar ve Atölyeler', '3D Worlds & Workshops'],
  ['Müzeler ve Uzay', 'Museums & Space'],
  ['Tematik Sergi Salonları', 'Thematic Exhibition Halls'],
  ['Görevler ve Görünüm', 'Missions & View'],
  ['Görevler', 'Missions'],
  ['Klasik katalog ve ders planı', 'Classic catalog & lesson plan'],
  ['Deneyap 3B Atölyesi', 'Deneyap 3D Workshop'],
  ['Bilim İnsanları Müzesi', 'Scientists Museum'],
  ['Bilim Eserleri Müzesi', 'Science Artifacts Museum'],
  ['Uzay Ajansı', 'Space Agency'],
  ['Türkiye Yüzyılı Teknoloji Merkezi', 'Century of Türkiye Tech Center'],
  ['Bilim ve Teknoloji Vadisi', 'Science & Technology Valley'],
  ['Deney açarken yönergeyi göster', 'Show guide when opening an experiment'],
  ['Bir daha gösterme', "Don't show again"],
  ['Bu cihazdaki tüm deneyler için geçerli.', 'Applies to all experiments on this device.'],
  ['Açık deney', 'Open experiment'],
  ['Ünitenin tüm deneylerini göster', 'Show all unit experiments'],
  ['Bu ünitede henüz kayıtlı deneyin yok.', 'No saved experiments in this unit yet.'],
  ['Bu aramayla eşleşen deney yok.', 'No experiments match this search.'],
  ['Eşleşme yok. Farklı bir sözcük deneyebilir veya filtreleri kaldırabilirsin.', 'No matches found. Try another keyword or clear filters.'],
  ['Deneylerin yanındaki yer imi simgesine dokunarak buraya ekleyebilirsin.', 'Tap the bookmark icon next to experiments to save them here.'],
  ['Yakından bak', 'Take a closer look'],
  // 9 official MEB TYMM themes
  ['Fizik Bilimi ve Kariyer Keşfi', 'Physics & Career Discovery'],
  ['Kuvvet ve Hareket', 'Force and Motion'],
  ['Akışkanlar', 'Fluids'],
  ['Enerji', 'Energy'],
  ['Elektrik', 'Electricity'],
  ['Elektrik ve Manyetizma', 'Electricity and Magnetism'],
  ['Dalgalar', 'Waves'],
  ['Optik', 'Optics'],
  ['Madde ve Doğası', 'Matter and Its Nature']
]);

const ZIRVE_ATTR_EN = new Map([
  ['Ünitede ara…', 'Search in unit…'],
  ['Konu veya deney kodu ara…', 'Search topic or code…'],
  ['Ünitede deney ara', 'Search experiments in unit'],
  ['Deney ara', 'Search experiments'],
  ['Deney ara (/)', 'Search experiments (/)'],
  ['Kaydedilenler', 'Saved'],
  ['Menü', 'Menu'],
  ['Önceki ünite', 'Previous unit'],
  ['Sonraki ünite', 'Next unit'],
  ['Deneyi kaydet', 'Save experiment'],
  ['Kaydedilenlerden çıkar', 'Remove from saved'],
  ['Yalnızca kaydedilenler', 'Saved only'],
  ['Sınıf', 'Grade'],
  ['Ünite', 'Unit'],
  ['Program ve deney türü', 'Program & experiment type'],
  ['Deney türü', 'Experiment type'],
  ['Yönergeyi kapat', 'Close guide'],
  ['15 ünite kapağını birlikte gör', 'Browse all 15 unit covers'],
  ['Ana menü', 'Main navigation'],
  ['Seçili deney', 'Featured experiment'],
  ['Slayt gösterisi', 'Slideshow'],
  ['Sınıf seçimi', 'Grade selection'],
  ['Sınıf ve ünite seç', 'Select grade and unit'],
  ['Ekin ve Fiz ile deneye hazırlan', 'Prepare with Ekin & Fiz'],
  ['Ekin ve Fiz', 'Ekin & Fiz']
]);

const ZIRVE_PATTERNS_EN = [
  [/^(\d+)\s+deneyi\s+gör$/i, '$1 experiments'],
  [/^(\d+)\s+deney$/i, '$1 experiments'],
  [/^(\d+)\s*\/\s*(\d+)\s+DENEY$/i, '$1 / $2 EXPS'],
  [/^DENEY\s+(\d+)$/i, 'EXP $1'],
  [/^(\d+)\.\s*SINIF$/i, 'GRADE $1'],
  [/^(\d+)\.\s*SINIF\s*\/\s*(\d+)\.\s*ÜNİTE$/i, 'GRADE $1 / UNIT $2'],
  [/^Son:\s*(.+)$/i, 'Resume: $1']
];

const ZIRVE_TEXT_EN_LOWER = new Map(
  [...ZIRVE_TEXT_EN.entries()].map(([tr, en]) => [tr.toLocaleLowerCase('tr'), en])
);

function mapZirveText(trimmed) {
  const exact = ZIRVE_TEXT_EN.get(trimmed);
  if (exact) return exact;
  const lower = trimmed.toLocaleLowerCase('tr');
  const caseMatch = ZIRVE_TEXT_EN_LOWER.get(lower);
  if (caseMatch && trimmed === trimmed.toLocaleUpperCase('tr')) {
    return caseMatch.toLocaleUpperCase('en');
  }
  for (const [re, rep] of ZIRVE_PATTERNS_EN) {
    if (re.test(trimmed)) return trimmed.replace(re, rep);
  }
  return null;
}

function translateZirveAttrs(el, attr, dataKey, toEn) {
  if (!el.hasAttribute(attr) && el.dataset[dataKey] === undefined) return;
  if (toEn) {
    const val = el.dataset[dataKey] !== undefined ? el.dataset[dataKey] : el.getAttribute(attr);
    if (!val) return;
    const mapped = ZIRVE_ATTR_EN.get(val.trim());
    if (mapped) {
      if (el.dataset[dataKey] === undefined) el.dataset[dataKey] = val;
      if (el.getAttribute(attr) !== mapped) el.setAttribute(attr, mapped);
    }
  } else if (el.dataset[dataKey] !== undefined) {
    const orig = el.dataset[dataKey];
    if (el.getAttribute(attr) !== orig) el.setAttribute(attr, orig);
    delete el.dataset[dataKey];
  }
}

export function translateZirveRoot(root, toEn) {
  if (!root || isTranslatingShadow) return;
  isTranslatingShadow = true;
  try {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const parentTag = node.parentElement?.tagName;
      if (parentTag === 'STYLE' || parentTag === 'SCRIPT') continue;
      if (toEn) {
        const raw = originalTextMap.has(node) ? originalTextMap.get(node) : node.nodeValue;
        const trimmed = (raw || '').trim();
        if (!trimmed) continue;
        const mapped = mapZirveText(trimmed);
        if (mapped) {
          if (!originalTextMap.has(node)) originalTextMap.set(node, raw);
          const leading = raw.match(/^\s*/)[0];
          const trailing = raw.match(/\s*$/)[0];
          const next = leading + mapped + trailing;
          if (node.nodeValue !== next) node.nodeValue = next;
        }
      } else if (originalTextMap.has(node)) {
        const orig = originalTextMap.get(node);
        if (node.nodeValue !== orig) node.nodeValue = orig;
        originalTextMap.delete(node);
      }
    }

    const els = root.querySelectorAll('[placeholder], [aria-label], [title], [data-i18n-ph-tr], [data-i18n-aria-tr], [data-i18n-title-tr]');
    for (const el of els) {
      translateZirveAttrs(el, 'placeholder', 'i18nPhTr', toEn);
      translateZirveAttrs(el, 'aria-label', 'i18nAriaTr', toEn);
      translateZirveAttrs(el, 'title', 'i18nTitleTr', toEn);
    }
  } finally {
    isTranslatingShadow = false;
  }
}

function collectShadowRoots() {
  for (const id of ['homeShowcaseRoot', 'zirveSwitcher']) {
    const sr = document.getElementById(id)?.shadowRoot;
    if (sr) shadowRoots.add(sr);
  }
  return shadowRoots;
}

export function observeUiLangRoot(root) {
  if (!root || typeof MutationObserver !== 'function') return;
  shadowRoots.add(root);
  if (!shadowObservers.has(root)) {
    const obs = new MutationObserver(() => {
      if (currentLang === 'en' && !isTranslatingShadow) {
        translateZirveRoot(root, true);
      }
    });
    obs.observe(root, { childList: true, subtree: true });
    shadowObservers.set(root, obs);
  }
  if (currentLang === 'en') {
    translateZirveRoot(root, true);
  }
}

function resolveInitialLang() {
  try {
    const params = new URLSearchParams(window.location.search || '');
    const q = (params.get('lang') || '').trim().toLowerCase();
    if (q === 'en' || q === 'tr') return q;
    const saved = (localStorage.getItem(STORAGE_KEY) || '').trim().toLowerCase();
    if (saved === 'en' || saved === 'tr') return saved;
  } catch (_) {}
  return 'tr';
}

function setNodeText(el, enText, toEn) {
  if (!el) return;
  if (toEn) {
    if (el.dataset.i18nTr === undefined) el.dataset.i18nTr = el.textContent;
    el.textContent = enText;
  } else if (el.dataset.i18nTr !== undefined) {
    el.textContent = el.dataset.i18nTr;
  }
}

function setNodeTitle(el, enTitle, toEn) {
  if (!el || !enTitle) return;
  if (toEn) {
    if (el.dataset.i18nTitleTr === undefined && el.hasAttribute('title')) {
      el.dataset.i18nTitleTr = el.getAttribute('title') || '';
    }
    el.setAttribute('title', enTitle);
  } else if (el.dataset.i18nTitleTr !== undefined) {
    el.setAttribute('title', el.dataset.i18nTitleTr);
  }
}

function translateExactElements(root, toEn) {
  if (!root) return;
  const targets = root.querySelectorAll('summary, .sim-menu-heading, .inspector-tab-btn, .gmode-btn, .view-mode-btn, .transport-speed-lbl, .ws-theme-opt span:last-child, .ws-theme-lbl, button, [role="tab"]');
  for (const el of targets) {
    if (el.children.length > 0) continue;
    if (toEn) {
      const raw = (el.textContent || '').trim();
      const mapped = EXACT_TEXT_EN.get(raw);
      if (mapped) {
        if (el.dataset.i18nTr === undefined) el.dataset.i18nTr = el.textContent;
        el.textContent = mapped;
      }
    } else if (el.dataset.i18nTr !== undefined) {
      el.textContent = el.dataset.i18nTr;
    }
  }
}

export function applyUiLang(lang) {
  const next = lang === 'en' ? 'en' : 'tr';
  const toEn = next === 'en';
  currentLang = next;

  if (typeof document === 'undefined') return next;
  document.documentElement.lang = next;
  document.documentElement.dataset.uiLang = next;

  if (toEn) {
    if (!document.documentElement.dataset.titleTr) {
      document.documentElement.dataset.titleTr = document.title;
    }
    document.title = 'Physics Atlas — 193 Interactive 2D/3D Physics Simulations';
  } else if (document.documentElement.dataset.titleTr) {
    document.title = document.documentElement.dataset.titleTr;
  }

  for (const [id, spec] of Object.entries(ID_TEXT_EN)) {
    const el = document.getElementById(id);
    if (!el) continue;
    if (spec.title) setNodeTitle(el, spec.title, toEn);
    if (spec.text && !spec.sel) {
      setNodeText(el, spec.text, toEn);
    } else if (spec.sel) {
      setNodeText(el.querySelector(spec.sel), spec.text, toEn);
    } else if (spec.span) {
      const sp = el.querySelector('span:not(.btn-svg-wrap):not(.tb-badge-dot):not(.sim-menu-kbd):not(.count-badge)');
      setNodeText(sp || el, spec.span, toEn);
    }
  }

  translateExactElements(document, toEn);
  for (const sr of collectShadowRoots()) {
    translateZirveRoot(sr, toEn);
  }

  const toggleBtn = document.getElementById('btnToggleUiLang');
  if (toggleBtn) {
    toggleBtn.setAttribute('aria-pressed', String(toEn));
    const lbl = toggleBtn.querySelector('span');
    if (lbl) lbl.textContent = toEn ? 'Language: English (Switch to TR)' : 'Dil: Türkçe (English UI)';
  }

  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch (_) {}

  return next;
}

export function getUiLang() {
  return currentLang;
}

export function initUiLangShell() {
  if (typeof document === 'undefined') return;
  const toggleBtn = document.getElementById('btnToggleUiLang');
  if (toggleBtn && !toggleBtn.dataset.i18nBound) {
    toggleBtn.dataset.i18nBound = '1';
    toggleBtn.addEventListener('click', () => {
      applyUiLang(currentLang === 'en' ? 'tr' : 'en');
    });
  }

  const initial = resolveInitialLang();
  if (initial === 'en') {
    applyUiLang('en');
  }

  for (const sr of collectShadowRoots()) {
    observeUiLangRoot(sr);
  }

  const homeRoot = document.getElementById('homeShowcaseRoot');
  if (homeRoot && typeof MutationObserver === 'function' && !homeObserver) {
    homeObserver = new MutationObserver(() => {
      if (currentLang === 'en') translateExactElements(homeRoot, true);
    });
    homeObserver.observe(homeRoot, { childList: true, subtree: true });
  }

  window.__setUiLang__ = applyUiLang;
  window.__getUiLang__ = getUiLang;
}
