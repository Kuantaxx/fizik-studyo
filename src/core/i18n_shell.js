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
