import { compareReadings } from './zirve/reactions.js';
import { measurementBook, renderBookList } from './measurement_book.js';
import { visibleOnScreen } from './screen_visibility.js';
import { prepareCourseTrial } from '../sims/course_projects.js';
/**
 * TYMM Fizik Laboratuvarı — Main Spatial Floating Studio Controller
 */
import { prepareTrial } from '../sims/grade9/unit_projects.js';
import { createScienceFair, PROJECTS } from './science_fair.js';
import { mountStudySheet, restoreStudy } from './study_sheet.js';
import { exhibitStyle, getTopicCategory } from './exhibit_style.js';
import { renderSafetySigns } from './safety_signs.js';
import { bindFontScaleControls } from './ui_font_scale.js';
import { initUiLangShell } from './i18n_shell.js';
import { LabCanvas2D, formatMathHTML, formatFormulaDisplayHTML } from './canvas2d.js';
import { LabViewport3D } from './engine3d.js';
import { ensureThree, getThree, preloadThree } from './three_loader.js';
import { getSmartboardLaunchHints, getShared3DQualityMode, setShared3DQualityMode } from './city_webgl/smartboard_and_touch.js';
import { drawOscilloscope, drawTimeSeriesOscilloscope } from './oscilloscope.js';
import { supportsMicroView, drawMicroscopicOverlay2D } from './micro_view.js';
import {
  computeCurveFit,
  AnnotationLayer,
  PhysicsAudioEngine,
  encodeSimURL,
  decodeSimURL
} from './lab_tools.js';
import { MAX_QR_BYTES, renderQRCodeSVG } from './qr.js';
import { drawVirtualSensorProbe } from './studio_features.js';
import {
  TimelineRecorder,
  PhotogateSystem,
  drawPhotogates2D,
  computeProbeReading,
  computeEnergyBreakdown,
  computeObserverFrame,
  resolveInclineAngleRad,
  isOpticsSim
} from './sim_enhancements.js';
import {
  create3DProbeController,
  createExperimentReportController
} from './advanced_features.js';
import { catalogueMetadata, catalogueViewLabel, createCatalogueMatcher } from './catalogue.js';
import { createLabAudioEngine } from './audio_fx.js';
import { createSocraticMissionsController } from './socratic_missions.js';
import { createEkinFizCompanion } from './companion_ekin_fiz.js';
import { createTurkishNarratorController } from './turkish_narrator.js';
import { createEventSnapController, createPinNotesController, createCommandPalette } from './stage_ux_tools.js';
import { openSchoolCampus } from './school_campus.js';
import { guides as zirveGuides } from './zirve/guides.js';
import { bindGuidePreference, createZirveHome } from './zirve/home.js';
import { lessonRoute, lessonUrl, linkedExperiment, siteRoot } from './zirve/routes.js';
import {
  announceA11y,
  initUnitConverterDrawer,
  initOfflinePwaSupport
} from './extra_lab_tools.js';
import { SIM_CATALOG_MANIFEST } from '../sims/catalog_manifest.js';
import { resolveEnvPresetMatches, LEGACY_SIM_CODES, PREVIOUS_SIM_CODES, REVISED_SIM_CODES, canonicalSimCode, evidenceQuestion, curriculumCode, curriculumLabel, enrichmentBadgeText, supportBadgeText } from '../sims/meta_helpers.js';

const ALL_SIMS = SIM_CATALOG_MANIFEST.map((m) => ({ ...m }));
let simRuntimePromise = null;
let simRuntimeLoaded = false;
let pendingSimLoadSeq = 0;

function ensureSimRuntime() {
  if (simRuntimeLoaded) return Promise.resolve(ALL_SIMS);
  if (!simRuntimePromise) {
    simRuntimePromise = import('../sims/index.js').then((mod) => {
      ALL_SIMS.splice(0, ALL_SIMS.length, ...mod.ALL_SIMS);
      simRuntimeLoaded = true;
      if (typeof window !== 'undefined') window.__ALL_SIMS__ = ALL_SIMS;
      return ALL_SIMS;
    }).catch((err) => {
      simRuntimePromise = null;
      throw err;
    });
  }
  return simRuntimePromise;
}

if (typeof window !== 'undefined') {
  window.__ALL_SIMS__ = ALL_SIMS;
  window.__ensureSimRuntime__ = ensureSimRuntime;
}

const catalogueCodes = new Set(ALL_SIMS.map(sim => sim.code));

function readCatalogueValue(key, deserialize, migrate) {
  try {
    const current = localStorage.getItem(`${key}_v3`);
    if (current !== null) return deserialize(current);
    const previous = localStorage.getItem(`${key}_v2`);
    const raw = previous ?? localStorage.getItem(key);
    return raw === null ? null : migrate(deserialize(raw), previous !== null ? PREVIOUS_SIM_CODES : LEGACY_SIM_CODES);
  } catch (_) {
    return null;
  }
}

function loadSavedSimList(key) {
  try {
    const list = readCatalogueValue(key, JSON.parse, (value, aliases) =>
      Array.isArray(value) ? value.map(code => aliases.get(code) ?? code) : []);
    return Array.isArray(list) ? [...new Set(list.map(canonicalSimCode).filter(code => catalogueCodes.has(code)))] : [];
  } catch (_) {
    return [];
  }
}

function loadLessonPlan() { return loadSavedSimList('tymm_lesson_plan'); }

function saveLessonPlan(list) {
  try {
    localStorage.setItem('tymm_lesson_plan_v3', JSON.stringify(list));
    return true;
  } catch (_) {
    return false;
  }
}

function loadVisitedSims() { return loadSavedSimList('tymm_visited_sims'); }

let lastVisitedSimCodeMemory = '';

function getLastVisitedSimCode() {
  try {
    const last = canonicalSimCode(readCatalogueValue('tymm_last_sim', value => value, (code, aliases) => aliases.get(code) ?? code));
    if (catalogueCodes.has(last)) return last;
  } catch (_) {}
  return catalogueCodes.has(lastVisitedSimCodeMemory) ? lastVisitedSimCodeMemory : '';
}

function recordVisitedSimulation(simOrCode) {
  const code = typeof simOrCode === 'string' ? simOrCode.trim() : simOrCode?.code;
  if (!code) return;
  lastVisitedSimCodeMemory = code;
  try {
    const visited = loadVisitedSims().filter((c) => c !== code);
    visited.push(code);
    localStorage.setItem('tymm_visited_sims_v3', JSON.stringify(visited));
    localStorage.setItem('tymm_last_sim_v3', code);
  } catch (_) {}
  homeCityCtrl?.refreshCounts?.();
}

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}


const controlNumber = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 4, useGrouping: false });

function formatControlValue(value, unit) {
  return controlNumber.format(value) + (unit ? ' ' + formatMathHTML(unit) : '');
}

const SVG_PAUSE = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="5" x2="8" y2="19"/><line x1="16" y1="5" x2="16" y2="19"/></svg>';
const SVG_PLAY = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
const SVG_CLOSE_14 = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
const SVG_SCREEN_LAB = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="18" x2="12" y2="21"/></svg>';

const dom = {
  homeView: document.getElementById('homeView'),
  btnGoHome: document.getElementById('btnGoHome'),
  btnBookmarkSim: document.getElementById('btnBookmarkSim'),
  simGuideModal: document.getElementById('simGuideModal'),
  qrShareModal: document.getElementById('qrShareModal'),
  qrSimCode: document.getElementById('qrSimCode'),
  qrSvgWrap: document.getElementById('qrSvgWrap'),
  qrUrlInput: document.getElementById('qrUrlInput'),
  btnCloseQrModal: document.getElementById('btnCloseQrModal'),
  btnCopyQrUrl: document.getElementById('btnCopyQrUrl'),
  guideCode: document.getElementById('guideCode'),
  guideTheme: document.getElementById('guideTheme'),
  guideTitle: document.getElementById('guideTitle'),
  guideReader: document.getElementById('guideReader'),
  guideOutcome: document.getElementById('guideOutcome'),
  guideContext: document.getElementById('guideContext'),
  guideScenarioBox: document.getElementById('guideScenarioBox'),
  guideMisconception: document.getElementById('guideMisconception'),
  guideMisconceptionBox: document.getElementById('guideMisconceptionBox'),
  guideGravityBox: document.getElementById('guideGravityBox'),
  guideGravityText: document.getElementById('guideGravityText'),
  guideSteps: document.getElementById('guideSteps'),
  btnCloseGuide: document.getElementById('btnCloseGuide'),
  btnGuideEnter: document.getElementById('btnGuideEnter'),
  btnGuideStart: document.getElementById('btnGuideStart'),
  btnOpenGuide: document.getElementById('btnOpenGuide'),
  simScreenTabs: document.getElementById('simScreenTabs'),
  guideScreenChooser: document.getElementById('guideScreenChooser'),
  guideScreenCards: document.getElementById('guideScreenCards'),
  canvas2D: document.getElementById('canvas2D'),
  viewport3D: document.getElementById('viewport3D'),
  drawCanvas: document.getElementById('drawCanvas'),
  activeCodePill: document.getElementById('activeCodePill'),
  activeTitlePill: document.getElementById('activeTitlePill'),
  viewModeSwitch: document.getElementById('viewModeSwitch'),
  viewModeBtns: Array.from(document.querySelectorAll('.view-mode-btn')),
  btnOpenCatalog: document.getElementById('btnOpenCatalog'),
  btnCloseCatalog: document.getElementById('btnCloseCatalog'),
  catalogBackdrop: document.getElementById('catalogBackdrop'),
  catalogDrawer: document.getElementById('catalogDrawer'),
  catalogSearch: document.getElementById('catalogSearch'),
  catalogThemeFilter: document.getElementById('catalogThemeFilter'),
  catalogProgramFilter: document.getElementById('catalogProgramFilter'),
  catalogList: document.getElementById('catalogList'),
  btnPrevSim: document.getElementById('btnPrevSim'),
  btnNextSim: document.getElementById('btnNextSim'),
  gradePills: Array.from(document.querySelectorAll('.grade-pill')),
  btnToggleVectors: document.getElementById('btnToggleVectors'),
  btnToggleFBD: document.getElementById('btnToggleFBD'),
  btnToggleGrid: document.getElementById('btnToggleGrid'),
  btnToggleLabels: document.getElementById('btnToggleLabels'),
  btnToggleSlowMo: document.getElementById('btnToggleSlowMo'),
  btnRailStep: document.getElementById('btnRailStep'),
  btnRailPinNote: document.getElementById('btnRailPinNote'),
  btnRailSnapshot: document.getElementById('btnRailSnapshot'),
  btnToggleRuler: document.getElementById('btnToggleRuler'),
  btnToggleProtractor: document.getElementById('btnToggleProtractor'),
  btnToggleStopwatch: document.getElementById('btnToggleStopwatch'),
  btnToggleDraw: document.getElementById('btnToggleDraw'),
  btnToggleAudio: document.getElementById('btnToggleAudio'),
  btnShareLink: document.getElementById('btnShareLink'),
  stopwatchHud: document.getElementById('stopwatchHud'),
  stopwatchDisplay: document.getElementById('stopwatchDisplay'),
  stopwatchLap: document.getElementById('stopwatchLap'),
  btnSwStartStop: document.getElementById('btnSwStartStop'),
  btnSwLap: document.getElementById('btnSwLap'),
  btnSwReset: document.getElementById('btnSwReset'),
  drawToolbar: document.getElementById('drawToolbar'),
  penSwatches: Array.from(document.querySelectorAll('.pen-swatch')),
  btnDrawUndo: document.getElementById('btnDrawUndo'),
  btnDrawClear: document.getElementById('btnDrawClear'),
  btnDrawClose: document.getElementById('btnDrawClose'),
  toastNotice: document.getElementById('toastNotice'),
  gmodeBtns: Array.from(document.querySelectorAll('.gmode-btn')),
  btnGhostGraph: document.getElementById('btnGhostGraph'),
  regressionSummary: document.getElementById('regressionSummary'),
  btnZoomIn: document.getElementById('btnZoomIn'),
  btnResetZoom: document.getElementById('btnResetZoom'),
  btnZoomOut: document.getElementById('btnZoomOut'),
  btnSnapshot: document.getElementById('btnSnapshot'),
  themeSelect: document.getElementById('themeSelect'),
  btnFocusMode: document.getElementById('btnFocusMode'),
  legendDock: document.getElementById('legendDock'),
  safetySignsHud: document.getElementById('safetySignsHud'),
  guideSafetySigns: document.getElementById('guideSafetySigns'),
  stageTouchControls: document.getElementById('stageTouchControls'),
  telemetryHud: document.getElementById('telemetryHud'),
  btnToggleTelemetry: document.getElementById('btnToggleTelemetry'),
  controlCard: document.getElementById('controlCard'),
  btnToggleControls: document.getElementById('btnToggleControls'),
  btnReopenControls: document.getElementById('btnReopenControls'),
  skillBadge: document.getElementById('skillBadge'),
  controlsList: document.getElementById('controlsList'),
  presetsRow: document.getElementById('presetsRow'),
  envPresetBar: document.getElementById('envPresetBar'),
  metricsGrid: document.getElementById('metricsGrid'),
  metricsSummary: document.getElementById('metricsSummary'),
  metricsAdditional: document.getElementById('metricsAdditional'),
  scopeCanvas: document.getElementById('scopeCanvas'),
  graphEmpty: document.getElementById('simGraphEmpty'),
  btnPlayPause: document.getElementById('btnPlayPause'),
  playPauseIcon: document.getElementById('playPauseIcon'),
  playPauseLabel: document.getElementById('playPauseLabel'),
  btnStep: document.getElementById('btnStep'),
  btnReset: document.getElementById('btnReset'),
  splitSpeedSelect: document.getElementById('splitSpeedSelect'),
  btnRecordPoint: document.getElementById('btnRecordPoint'),
  recordCountBadge: document.getElementById('recordCountBadge'),
  btnOpenInquiry: document.getElementById('btnOpenInquiry'),
  btnCloseInquiry: document.getElementById('btnCloseInquiry'),
  inquiryModal: document.getElementById('inquiryModal'),
  modalCode: document.getElementById('modalCode'),
  modalTitle: document.getElementById('modalTitle'),
  modalOutcome: document.getElementById('modalOutcome'),
  modalContext: document.getElementById('modalContext'),
  modalMisconception: document.getElementById('modalMisconception'),
  modalSteps: document.getElementById('modalSteps'),
  modalBoundary: document.getElementById('modalBoundary'),
  modalTabs: Array.from(document.querySelectorAll('.m-tab')),
  modalPanes: Array.from(document.querySelectorAll('.m-pane')),
  dataTableHead: document.getElementById('dataTableHead'),
  dataTableBody: document.getElementById('dataTableBody'),
  dataEmptyState: document.getElementById('dataEmptyState'),
  btnModalAutoSweep: document.getElementById('btnModalAutoSweep'),
  btnExportCSV: document.getElementById('btnExportCSV'),
  btnClearData: document.getElementById('btnClearData'),
  probeQuestion: document.getElementById('probeQuestion'),
  probeOptions: document.getElementById('probeOptions'),
  probeFeedback: document.getElementById('probeFeedback'),
  btnSmartboardMode: document.getElementById('btnSmartboardMode'),
  btnToggleSensorProbe: document.getElementById('btnToggleSensorProbe'),
  btnToggleEnergy: document.getElementById('btnToggleEnergy'),
  btnToggleMicroView: document.getElementById('btnToggleMicroView'),
  instrumentHud: document.getElementById('instrumentHud'),
  btnResetPhotogates: document.getElementById('btnResetPhotogates'),
  btnTogglePhotogate: document.getElementById('btnTogglePhotogate'),
  energyHud: document.getElementById('energyHud'),
  energyTotalReadout: document.getElementById('energyTotalReadout'),
  energyBarsWrap: document.getElementById('energyBarsWrap'),
  frameHud: document.getElementById('frameHud'),
  frameHudLabel: document.getElementById('frameHudLabel'),
  frameCustomWrap: document.getElementById('frameCustomWrap'),
  frameCustomSpeed: document.getElementById('frameCustomSpeed'),
  frameCustomVal: document.getElementById('frameCustomVal'),
  btnResetFrameGround: document.getElementById('btnResetFrameGround'),
  observerFrameSelect: document.getElementById('observerFrameSelect'),
  timelineBar: document.getElementById('timelineBar'),
  btnToggleTimeline: document.getElementById('btnToggleTimeline'),
  timelineEventBadge: document.getElementById('timelineEventBadge'),
  btnStepBack: document.getElementById('btnStepBack'),
  btnStepForward: document.getElementById('btnStepForward'),
  timelineSlider: document.getElementById('timelineSlider'),
  timelineEvents: document.getElementById('timelineEvents'),
  timelineTimeLabel: document.getElementById('timelineTimeLabel'),
  timelineEventChip: document.getElementById('timelineEventChip'),
  btnPoeCompare: document.getElementById('btnPoeCompare'),
  guidePoeBox: document.getElementById('guidePoeBox'),
  guidePoeQuestion: document.getElementById('guidePoeQuestion'),
  guidePoeOptions: document.getElementById('guidePoeOptions'),
  qrOptParams: document.getElementById('qrOptParams'),
  qrOptPoe: document.getElementById('qrOptPoe')
};

const lab2D = new LabCanvas2D(dom.canvas2D);
let vp3D = new LabViewport3D(null);
let experimentViewportPromise = null;
let experimentViewportFailed = false;
let viewport3DRequestSeq = 0;

function simSupports3D(sim) {
  return Boolean(sim) && (typeof sim.setup3D === 'function' || typeof sim.render3D === 'function');
}

function canUse3D() {
  return !experimentViewportFailed && !vp3D.webglFailed;
}
const annotationLayer = new AnnotationLayer(dom.drawCanvas);
const audioEngine = new PhysicsAudioEngine();
const labAudioFx = createLabAudioEngine();
const timeline = new TimelineRecorder(360);
const photogates = new PhotogateSystem();
let _timelineSyncKey = '';
let sandboxLabCtrl = null;
let socraticMissionsCtrl = null;
let ekinFizCompanion = null;
let videoRecorderCtrl = null;
let narratorCtrl = null;
let arLabCtrl = null;
let classroomSessionModal = null;
let paramSweepModal = null;
let eventSnapCtrl = null;
let pinNotesCtrl = null;
let commandPaletteCtrl = null;
let syncSpeedUIExternal = null;
let toggleThemeExternal = null;
let steppingPhysics = false;
let handlingStageInput = false;
let rigState = null;
let steppedFrameDuration = 0;

const appState = {
  gradeFilter: 'all',
  themeFilter: 'all',
  searchQuery: '',
  homeGrade: 'all',
  homeTheme: 'all',
  homeSearch: '',
  learningMode: 'simulation',
  skipModeChoice: false,
  activeSim: null,
  simState: {},
  ctx3D: null,
  viewMode: '2d',
  playing: false,
  speed: 1,
  theme: 'okul-lab',
  _themeTokens: { accent: '#38bdf8', textMuted: '#94a3b8', textPrimary: '#f8fafc' },
  renderDirtyFrames: 2,
  _loopRunning: false,
  _catalogRendered: false,
  graphMode: 'model',
  ghostGraph: null,
  microViewActive: false,
  fitMode: 'auto',
  timeSeries: [],
  visibleMetrics: [],
  sensorProbe: { active: false, wx: 1.5, wy: 0.8 },
  energyHudOpen: false,
  timelineOpen: false,
  observerFrame: 'ground',
  observerVx: 2,
  poePredictions: {},
  smartboardMode: false,
  lessonPlan: loadLessonPlan(),
  swRunning: false,
  swElapsed: 0,
  swLastLap: 0,
  swLapDuration: null,
  toastTimer: null,
  measurementGroups: new Map(),
  measurementKey: '',
  recordedRows: [],
  recordedPlotPts: [],
  recordedFit: null,
  telemetrySchemaKey: '',
  telemetryNodes: [],
  lastFrameTime: 0
};

function showToast(msg) {
  if (!dom.toastNotice) return;
  dom.toastNotice.textContent = msg;
  dom.toastNotice.classList.remove('hidden');
  if (appState.toastTimer) clearTimeout(appState.toastTimer);
  appState.toastTimer = setTimeout(() => {
    dom.toastNotice.classList.add('hidden');
  }, 2400);
}

function debounce(fn, wait = 120) {
  let timer = 0;
  return (...args) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { timer = 0; fn(...args); }, wait);
  };
}

function filteredSims() {
  const matchesQuery = createCatalogueMatcher(appState.searchQuery);
  const pf = appState.programFilter || 'all';
  return ALL_SIMS.filter((s) => {
    if (appState.gradeFilter !== 'all' && String(s.grade) !== String(appState.gradeFilter)) return false;
    if (appState.themeFilter !== 'all' && s.theme !== appState.themeFilter) return false;
    if (pf === 'anadolu' && s.fenLisesi) return false;
    if (pf === 'fen' && !s.fenLisesi) return false;
    if (pf === 'destek' && !(s.support || s.supportOnly || s.code.includes('-destek'))) return false;
    if (pf === 'derin' && !s.deepening) return false;
    if (pf === 'zengin' && !(s.enrichment || s.enrichmentOnly || s.code.includes('-zengin'))) return false;
    return matchesQuery(s);
  });
}

function updateThemeDropdown() {
  const themes = new Set();
  ALL_SIMS.forEach((s) => {
    if (appState.gradeFilter === 'all' || String(s.grade) === String(appState.gradeFilter)) {
      themes.add(s.theme);
    }
  });
  const cur = appState.themeFilter;
  dom.catalogThemeFilter.innerHTML = '<option value="all">Tüm Üniteler</option>';
  Array.from(themes).forEach((th) => {
    const opt = document.createElement('option');
    opt.value = th;
    opt.textContent = th;
    dom.catalogThemeFilter.appendChild(opt);
  });
  dom.catalogThemeFilter.value = themes.has(cur) ? cur : 'all';
  appState.themeFilter = dom.catalogThemeFilter.value;
}

function syncCatalogGradeFilter() {
  dom.gradePills.forEach((button) => {
    const active = button.dataset.grade === appState.gradeFilter;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function resetCatalogFilters() {
  appState.searchQuery = '';
  appState.gradeFilter = 'all';
  appState.themeFilter = 'all';
  appState.programFilter = 'all';
  dom.catalogSearch.value = '';
  if (dom.catalogProgramFilter) dom.catalogProgramFilter.value = 'all';
  syncCatalogGradeFilter();
  updateThemeDropdown();
  renderCatalog();
  dom.catalogSearch.focus();
}

function renderCatalog() {
  const list = filteredSims();
  dom.catalogList.replaceChildren();
  document.getElementById('catalogResultCount').textContent = `${list.length} deney`;
  document.getElementById('btnResetCatalogFilter').hidden = !appState.searchQuery.trim()
    && appState.themeFilter === 'all' && appState.gradeFilter === 'all' && (appState.programFilter || 'all') === 'all';

  if (list.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Aramanızla eşleşen deney bulunamadı.';
    dom.catalogList.appendChild(empty);
    return;
  }

  let groupTitle = '';
  let groupList;
  list.forEach((sim) => {
    const title = `${sim.grade}. Sınıf · ${sim.theme}`;
    if (title !== groupTitle) {
      const section = document.createElement('section');
      const heading = document.createElement('h2');
      heading.className = 'cat-group-title';
      heading.textContent = title;
      groupList = document.createElement('ul');
      groupList.className = 'catalog-group-list';
      section.append(heading, groupList);
      dom.catalogList.appendChild(section);
      groupTitle = title;
    }

    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.simCode = sim.code;
    const active = appState.activeSim?.code === sim.code;
    button.className = `cat-item${active ? ' active' : ''}`;
    if (active) button.setAttribute('aria-current', 'true');
    const enrichText = enrichmentBadgeText(sim, { compact: true });
    const enrichCls = sim.enrichmentOnly ? (sim.fenLisesi ? 'enrich-pill is-fl' : 'enrich-pill') : 'enrich-pill is-inline';
    const supportText = supportBadgeText(sim, { compact: true });
    const supportCls = sim.supportOnly ? 'support-pill' : 'support-pill is-inline';
    button.innerHTML = `
      <span class="cat-item-content">
        <span class="cat-item-title">${formatMathHTML(sim.title)}</span>
        <span class="cat-item-sub">${escapeHTML([`${sim.grade}. sınıf`, sim.theme].filter(Boolean).join(' · '))}${enrichText ? ` <span class="${enrichCls}" title="${escapeHTML(sim.deepeningRef || sim.enrichmentRef || enrichmentBadgeText(sim))}">${escapeHTML(enrichText)}</span>` : ''}${supportText ? ` <span class="${supportCls}" title="${escapeHTML(sim.supportRef || supportBadgeText(sim))}">${escapeHTML(supportText)}</span>` : ''}</span>
      </span>
      <span class="code-badge">${escapeHTML(curriculumLabel(sim))}</span>
    `;
    button.addEventListener('click', () => {
      closeCatalog();
      selectSimulation(sim);
    });
    item.appendChild(button);
    groupList.appendChild(item);
  });
}

let pendingSimToLoad = null;
let pendingSharedExperiment = null;
let resumeGuidedExperiment = false;

function refreshThemeTokensCache() {
  if (typeof getComputedStyle !== 'function') return;
  const styles = getComputedStyle(document.documentElement);
  appState._themeTokens = {
    accent: styles.getPropertyValue('--accent').trim() || '#38bdf8',
    textMuted: styles.getPropertyValue('--text-muted').trim() || '#94a3b8',
    textPrimary: styles.getPropertyValue('--text-primary').trim() || '#f8fafc'
  };
}

function requestRender(frames = 2) {
  appState.renderDirtyFrames = Math.max(appState.renderDirtyFrames || 0, frames);
  if (dom.homeView && !dom.homeView.classList.contains('hidden')) return;
  if (!appState._loopRunning) {
    appState._loopRunning = true;
    appState.lastFrameTime = 0;
    requestAnimationFrame(animationLoop);
  }
}

vp3D.onControlsChange = () => requestRender(18);
lab2D.onMaterialReady = () => requestRender(2);
window.addEventListener('tymm:sprite-loaded', () => requestRender(3));
if (dom.canvas2D) {
  dom.canvas2D.addEventListener('pointerdown', () => requestRender(4), { passive: true });
  dom.canvas2D.addEventListener('pointermove', (e) => {
    if (e.buttons || lab2D._hoverHandle) requestRender(2);
  }, { passive: true });
  dom.canvas2D.addEventListener('wheel', () => requestRender(3), { passive: true });
}

function setPlayState(playing, refreshMeasurements = true) {
  const wasPlaying = appState.playing;
  appState.playing = Boolean(playing);
  if (refreshMeasurements && wasPlaying && !appState.playing) refreshFrameMeasurements();
  if (dom.playPauseIcon && dom.playPauseLabel) {
    dom.playPauseIcon.innerHTML = appState.playing ? SVG_PAUSE : SVG_PLAY;
    const label = appState.playing ? 'Duraklat' : 'Başlat';
    dom.playPauseLabel.textContent = label;
    dom.btnPlayPause.setAttribute('aria-label', label);
  }
  requestRender(2);
}

function syncBookmarkUI() {
  if (dom.btnBookmarkSim && appState.activeSim) {
    const inPlan = appState.lessonPlan.includes(appState.activeSim.code);
    dom.btnBookmarkSim.classList.toggle('bookmarked', inPlan);
    dom.btnBookmarkSim.setAttribute('aria-pressed', String(inPlan));
  }
}

function toggleLessonPlan(code, opts = {}) {
  if (!code) return;
  const idx = appState.lessonPlan.indexOf(code);
  if (idx >= 0) {
    appState.lessonPlan.splice(idx, 1);
  } else {
    appState.lessonPlan.push(code);
  }
  const saved = saveLessonPlan(appState.lessonPlan);
  const change = idx >= 0 ? 'ders planından çıkarıldı' : 'ders planına eklendi';
  if (!opts?.silent) {
    showToast(saved ? `${code} ${change}` : 'Ders planındaki değişiklik kaydedilemedi. Yalnızca bu sayfada geçerli.');
  }
  syncBookmarkUI();
}


const experimentWorkspace = document.querySelectorAll([
  '.skip-link[href="#stageRoot"]', '#stageRoot', '.app-topbar', '#simScreenTabs', '.stage-tool-rail',
  '#telemetryHud', '#stopwatchHud', '#drawToolbar', '#instrumentHud', '#timelineBar',
  '#safetySignsHud', '#stageTouchControls', '#controlCard', '.transport-bar'
].join(', '));

function setExperimentWorkspaceInactive(inactive) {
  if (inactive) ekinFizCompanion?.dismissReactions();
  experimentWorkspace.forEach((element) => { element.inert = inactive; });
}


function visitStation(code) {
  setLearningMode('task', false);
  if (pendingSimToLoad) closeGuideModal();
  closeHomeView();
  if (document.body.classList.contains('focus-mode')) dom.btnFocusMode.click();
  loadSimulation(ALL_SIMS.find(sim => sim.code === code));
  setInspectorGraphOnly(false);
  setInspectorOpen(true);
  handleResize();
  dom.controlsList.querySelector('.fair-switch')?.focus();
}

const fairs = new Map(PROJECTS.map(project => [project.id || project.unit, createScienceFair(visitStation, () => {
  const sim = appState.activeSim;
  if (sim?.study && (sim.projectUnit || 1) === (project.id || project.unit)) loadSimulation(sim);
}, project)]));
const fairFor = sim => fairs.get(sim.projectUnit || 1);

const THEME_META_COLORS = {
  'okul-lab': '#0f6b63',
  sepia: '#9a3f06',
  projector: '#1746b3',
  chalkboard: '#14261e',
  blueprint: '#0b1b33',
  'monochrome-pure': '#09090b',
  midnight: '#0a0f18'
};
const HOME_THEME_COLOR = '#080d14';

let homeShowcaseCtrl = null;
function resumeHomeIfVisible() {
  if (!dom.homeView || dom.homeView.classList.contains('hidden')) return;
  if (document.querySelector('#schoolCampus[open], #sandboxLabModal:not(.hidden), #socraticHubModal:not(.hidden), #modeChooser[open]')) return;
  if (homeCityCtrl?.isOpen?.()) return;
  homeShowcaseCtrl?.start?.();
}

if (typeof document !== 'undefined') {
  const modeDlg = document.getElementById('modeChooser');
  modeDlg?.addEventListener('close', () => queueMicrotask(resumeHomeIfVisible));
  const homeSoftLockWatch = new MutationObserver(() => {
    if (dom.homeView && !dom.homeView.classList.contains('hidden')) resumeHomeIfVisible();
  });
  for (const id of ['sandboxLabModal', 'socraticHubModal']) {
    const el = document.getElementById(id);
    if (el) homeSoftLockWatch.observe(el, { attributes: true, attributeFilter: ['class'] });
  }
}

function createLegacyHomeProxy(opts) {
  let real = null;
  let wantRender = false;
  let wantStart = false;
  ensureLegacyHomeCss();
  import('./home_tf7.js').then(({ createHomeTF7 }) => {
    real = createHomeTF7(opts);
    if (typeof window !== 'undefined') window.__homeShowcase__ = real;
    if (wantRender) real.render();
    if (wantStart) real.start();
  }).catch((err) => console.error('Klasik ana sayfa yüklenemedi:', err));
  return {
    render() { if (real) real.render(); else wantRender = true; },
    start() { if (real) real.start(); else wantStart = true; },
    stop() { wantStart = false; real?.stop?.(); },
    stopGuideAudio() { real?.stopGuideAudio?.(); },
    syncTheme(t) { real?.syncTheme?.(t); },
  };
}

function ensureHomeShowcase10() {
  if (!homeShowcaseCtrl) {
    const rootEl = document.getElementById('homeShowcaseRoot');
    const route = new URLSearchParams(location.search);
    const classic = ['katalog', 'klasik'].includes(route.get('gorunum'));
    if (rootEl && !classic && typeof window.HTMLDialogElement?.prototype.showModal === 'function') {
      homeShowcaseCtrl = createZirveHome({
        rootEl,
        registry: ALL_SIMS,
        getVisitedSims: loadVisitedSims,
        createGuide(code) {
          ensureSimRuntime().catch(() => {});
          const guide = document.querySelector('#modeChooser .mode-guide').cloneNode(true);
          renderExperimentGuide(guide, ALL_SIMS.find(sim => sim.code === code));
          return guide;
        },
        getPlan: () => appState.lessonPlan,
        onBookmark: toggleLessonPlan,
        async onStart(code, screen, opts = {}) {
          try {
            await ensureSimRuntime();
          } catch (err) {
            console.error('Deney çalışma zamanı yüklenemedi:', err);
            return;
          }
          const sim = ALL_SIMS.find(item => item.code === code);
          if (!sim) return;
          closeHomeView();
          const targetView = opts?.switching ? (appState.viewMode || '2d') : '2d';
          if (!opts?.switching && !appState.smartboardMode) setLearningMode('simulation', false);
          loadSimulation(sim, screen ? { screen } : null, targetView);
          document.getElementById('stageRoot')?.focus({ preventScroll: true });
        },
        onReturn() {
          stopActiveExperimentMedia();
          openClassicCatalog();
        },
        onCampus(id) {
          if (id === 'scientists') return openMuseumHomepage();
          if (id === 'tua') return openTuaHomepage();
          if (id === 'technology') return openTy100Homepage();
          if (id === 'workshop') return openSandbox3DHomepage();
          return openCampusHomepage(id);
        },
        onWorkshop: () => sandboxLabCtrl?.open('mechanics', '2d'),
        onMissions: () => socraticMissionsCtrl?.open('missions')
      });
      window.__homeShowcase__ = homeShowcaseCtrl;
    } else if (rootEl) {
      homeShowcaseCtrl = createLegacyHomeProxy({
        rootEl,
        getSims: () => ALL_SIMS,
        getAppState: () => appState,
        getVisitedSims: () => (typeof loadVisitedSims === 'function' ? loadVisitedSims() : []),
        onSelectSim: (sim, question) => selectSimulation(sim, question),
        onOpenFair: unit => {
          homeShowcaseCtrl.stopGuideAudio();
          fairs.get(unit).open();
        },
        onTogglePlan: (code) => {
          toggleLessonPlan(code);
          homeShowcaseCtrl?.render();
        },
        onOpenSandbox: () => {
          homeShowcaseCtrl.stopGuideAudio();
          sandboxLabCtrl?.open?.();
        },
        onOpenMissions: () => {
          homeShowcaseCtrl.stopGuideAudio();
          socraticMissionsCtrl?.open?.('missions');
        },
        onOpenCity: openCampusHomepage,
        onOpenCampus: openCampusHomepage,
        onOpenMuseum: () => openMuseumHomepage(),
        onOpenTua: () => openTuaHomepage(),
        onOpenTy100: () => openTy100Homepage(),
        onPreloadCity: () => preloadHomeCity(),
        onPreloadMuseum: () => preloadHomeMuseum(),
        onToggleTheme: () => toggleThemeExternal?.(),
        onResumeLastSim: (sim) => {
          const target = sim || appState.activeSim;
          if (target) resumeLastExperiment(target);
        },
        getLastVisitedSim: () => {
          const code = getLastVisitedSimCode();
          return ALL_SIMS.find((item) => item.code === code) || null;
        },
        getCatalogueMetadata: (sim) => catalogueMetadata(sim),
        getCatalogueViewLabel: (sim) => catalogueViewLabel(sim),
        getCurriculumLabel: (sim) => curriculumLabel(sim)
      });
      if (typeof window !== 'undefined') window.__homeShowcase__ = homeShowcaseCtrl;
    }
  }
  return homeShowcaseCtrl;
}

function stopActiveExperimentMedia() {
  setPlayState(false);
  labAudioFx.stopAll();
  arLabCtrl?.stop?.();
  narratorCtrl?.stop?.(true);
  if (videoRecorderCtrl?.isRecording?.()) videoRecorderCtrl.stop();
}

let homeCityCtrl = null;
let fieldContext = null;
function enterFieldExperiment(sim, link) {
  closeHomeView(true);
  fieldContext = { code: sim.code };
  loadSimulation(sim, link.params);
  showTaskPanel();
  const context = document.getElementById('fieldContext');
  context.hidden = false;
  context.querySelector('strong').textContent = link.title + ' · ' + link.reading;
  context.querySelector('p').textContent = link.note || '';
  context.querySelector('p').hidden = !link.note;
  context.querySelector('button').onclick = async () => {
    setPlayState(false);
    await openCityHomepage();
    if (homeCityCtrl?.isOpen()) homeCityCtrl.resumeField();
  };
  dom.controlsList.parentElement.scrollTop = 0;
  context.querySelector('button').focus({preventScroll:true});
}
let homeCityModulePromise = null;
let homeCityOpenSeq = 0;

function getStylesheetVersionSuffix() {
  if (typeof document === 'undefined') return '';
  const base = document.querySelector('link[rel="stylesheet"][href*="?v="]');
  const match = base?.getAttribute('href')?.match(/(\?v=[^&"']+)/);
  return match ? match[1] : '';
}

function ensureLazyStylesheet(id, href) {
  if (typeof document === 'undefined' || !document.head) return;
  const existing = document.getElementById(id);
  if (existing) {
    if (existing.media !== 'all') existing.media = 'all';
    return;
  }
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = `${href}${getStylesheetVersionSuffix()}`;
  document.head.appendChild(link);
}

function ensureLegacyHomeCss() {
  ensureLazyStylesheet('legacyHomeTf7Css', 'css/home-tf7.css');
  ensureLazyStylesheet('legacyHomeOptikCss', 'css/home-optik.css');
  ensureLazyStylesheet('legacyStudentHomeCss', 'css/student-home.css');
}

function ensureHomeCityCss() {
  ensureLazyStylesheet('homeCityStylesheet', 'css/home-city-webgl.css');
}

function ensureSandboxCss() {
  ensureLazyStylesheet('sandboxStylesheet', 'css/sandbox.css');
  ensureLazyStylesheet('sandboxCircuitStylesheet', 'css/sandbox_circuit.css');
}

function loadHomeCityModule() {
  ensureHomeCityCss();
  if (!homeCityModulePromise) {
    homeCityModulePromise = import('./home_city_webgl.js').catch((err) => {
      homeCityModulePromise = null;
      throw err;
    });
  }
  return homeCityModulePromise;
}

function preloadHomeCity() {
  preloadThree();
  loadHomeCityModule().catch(() => {});
}

function preloadHomeMuseum() {
  preloadThree();
  loadHomeCityModule()
    .then((mod) => mod.preloadMuseumInteriorModule?.())
    .catch(() => {});
}

async function ensureHomeCityWebGL() {
  if (homeCityCtrl) {
    await ensureThree();
    return homeCityCtrl;
  }
  const rootEl = document.getElementById('homeCityRoot');
  if (!rootEl) return null;
  const [, { createHomeCityWebGL }] = await Promise.all([ensureThree(), loadHomeCityModule()]);
  if (!homeCityCtrl) {
    homeCityCtrl = createHomeCityWebGL({
      rootEl,
      getSims: () => ALL_SIMS,
      getVisitedSims: () => loadVisitedSims(),
      onSelectSim: (sim, link) => {
        if (link) return enterFieldExperiment(sim, link);
        homeCityCtrl?.close?.();
        selectSimulation(sim);
      },
      onOpenCampus: openCampusHomepage,
      onBackToClassic: () => {
        homeCityCtrl?.close?.();
        openClassicCatalog();
      },
      onOpenSandbox: () => {
        homeCityCtrl?.close?.();
        sandboxLabCtrl?.open?.();
      },
      onOpenMissions: () => {
        homeCityCtrl?.close?.();
        socraticMissionsCtrl?.open?.('missions');
      },
      onOpenRepair: () => document.getElementById('btnOpenChallenges')?.click(),
      getCurriculumLabel: (sim) => curriculumLabel(sim)
    });
    if (typeof window !== 'undefined') window.__homeCity__ = homeCityCtrl;
  }
  return homeCityCtrl;
}

const CITY_RELOAD_RETRY_KEY = 'tymm_city_reload_retry';

function clearCityReloadRetry() {
  try {
    sessionStorage.removeItem(CITY_RELOAD_RETRY_KEY);
  } catch (_) {}
}

function recoverCityModuleLoadError(label, err) {
  console.error(`${label} yüklenemedi:`, err);
  let shouldReload = false;
  if (typeof window !== 'undefined' && /^https?:$/i.test(window.location?.protocol || '') && navigator.onLine !== false) {
    try {
      if (sessionStorage.getItem(CITY_RELOAD_RETRY_KEY) !== '1') {
        sessionStorage.setItem(CITY_RELOAD_RETRY_KEY, '1');
        shouldReload = true;
      }
    } catch (_) {}
  }
  if (shouldReload) {
    showToast(`${label} güncelleniyor, sayfa yenileniyor…`);
    window.setTimeout(() => window.location.reload(), 120);
    return;
  }
  openClassicCatalog();
  showToast(`${label} yüklenemedi. Sayfayı zorunlu yenileyip (Cmd+Shift+R / Ctrl+Shift+R) tekrar deneyin.`);
}

function openCampusHomepage(destination = 'kampus') {
  if (homeCityCtrl?.isOpen?.()) homeCityCtrl.close();
  homeCityOpenSeq += 1;
  homeShowcaseCtrl?.stop();
  homeShowcaseCtrl?.stopGuideAudio?.();
  setExperimentWorkspaceInactive(true);
  openSchoolCampus({
    sims: ALL_SIMS,
    destination,
    onSelect: sim => {
      if (homeShowcaseCtrl?.enterFromCampus) homeShowcaseCtrl.enterFromCampus(sim);
      else selectSimulation(sim);
    },
    onLeave: (hasAction) => {
      if (!hasAction) homeShowcaseCtrl?.start();
    },
    destinations: {
      museum: () => openCityHomepage('museum'),
      scientists: () => openCityHomepage('museum'),
      scientist: (scientistId) => openCityHomepage('museum', scientistId),
      tua: () => openCityHomepage('tua'),
      technology: () => openCityHomepage('ty100'),
      workshop: () => openCityHomepage('sandbox'),
      missions: () => socraticMissionsCtrl?.open?.('missions')
    }
  });
}

async function openCityHomepage(campusInterior = null, subTarget = null) {
  if (!campusInterior) return openCampusHomepage();
  const seq = ++homeCityOpenSeq;
  ensureHomeCityCss();
  homeShowcaseCtrl?.stop?.();
  try {
    const ctrl = await ensureHomeCityWebGL();
    if (seq !== homeCityOpenSeq || !ctrl) return;
    clearCityReloadRetry();
    setExperimentWorkspaceInactive(true);
    ctrl.openCampusInterior(campusInterior, subTarget);
  } catch (err) {
    if (seq !== homeCityOpenSeq) return;
    recoverCityModuleLoadError('Fizik Mekânı', err);
  }
}

async function openMuseumHomepage(scientistId = null) {
  const seq = ++homeCityOpenSeq;
  ensureHomeCityCss();
  homeShowcaseCtrl?.stop?.();
  try {
    preloadHomeMuseum();
    const ctrl = await ensureHomeCityWebGL();
    if (seq !== homeCityOpenSeq || !ctrl) return;
    clearCityReloadRetry();
    setExperimentWorkspaceInactive(true);
    ctrl.openMuseum?.(scientistId);
  } catch (err) {
    if (seq !== homeCityOpenSeq) return;
    recoverCityModuleLoadError('Bilim Müzesi', err);
  }
}

async function openTuaHomepage() {
  const seq = ++homeCityOpenSeq;
  ensureHomeCityCss();
  homeShowcaseCtrl?.stop?.();
  try {
    const ctrl = await ensureHomeCityWebGL();
    if (seq !== homeCityOpenSeq || !ctrl) return;
    clearCityReloadRetry();
    setExperimentWorkspaceInactive(true);
    ctrl.openTua?.('overview');
  } catch (err) {
    if (seq !== homeCityOpenSeq) return;
    recoverCityModuleLoadError('Uzay Ajansı', err);
  }
}

async function openTy100Homepage() {
  const seq = ++homeCityOpenSeq;
  ensureHomeCityCss();
  homeShowcaseCtrl?.stop?.();
  try {
    const ctrl = await ensureHomeCityWebGL();
    if (seq !== homeCityOpenSeq || !ctrl) return;
    clearCityReloadRetry();
    setExperimentWorkspaceInactive(true);
    ctrl.openTy100?.(null);
  } catch (err) {
    if (seq !== homeCityOpenSeq) return;
    recoverCityModuleLoadError('Teknoloji Müzesi', err);
  }
}

async function openSandbox3DHomepage() {
  const seq = ++homeCityOpenSeq;
  ensureHomeCityCss();
  homeShowcaseCtrl?.stop?.();
  try {
    const ctrl = await ensureHomeCityWebGL();
    if (seq !== homeCityOpenSeq || !ctrl) return;
    clearCityReloadRetry();
    setExperimentWorkspaceInactive(true);
    ctrl.openSandbox3D?.('pendulum');
  } catch (err) {
    if (seq !== homeCityOpenSeq) return;
    recoverCityModuleLoadError('Deneyap 3B Atölyesi', err);
  }
}

if (typeof window !== 'undefined') {
  window.__openCityHome__ = openCampusHomepage;
}

function openClassicCatalog() {
  homeCityOpenSeq += 1;
  if (!dom.homeView) return;
  homeCityCtrl?.close?.();
  dom.homeView.classList.remove('lab3d-mode', 'hidden');
  dom.homeView.removeAttribute('aria-hidden');
  if ('inert' in dom.homeView) dom.homeView.inert = false;
  document.body.classList.add('home-open');
  setExperimentWorkspaceInactive(true);
  const showcase = ensureHomeShowcase10();
  if (showcase) {
    showcase.render();
    showcase.start();
  }
  if (document.documentElement.dataset.zirveHome === '1') {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', HOME_THEME_COLOR);
  }
}

function focusHomeCatalogue(smooth = false) {
  const title = document.getElementById('homeCatalogTitle');
  if (!title) return;
  title.focus({ preventScroll: true });
  title.scrollIntoView({ block: 'start', behavior: smooth && !appState.reducedMotion ? 'smooth' : 'instant' });
}


window.__openClassicCatalog__ = openClassicCatalog;


function closeHomeView(keepSession = false) {
  homeCityOpenSeq += 1;
  homeCityCtrl?.close?.(keepSession === true);
  homeShowcaseCtrl?.stop?.();
  if (dom.homeView) {
    dom.homeView.classList.add('hidden');
    dom.homeView.setAttribute('aria-hidden', 'true');
    if ('inert' in dom.homeView) dom.homeView.inert = true;
    document.body.classList.remove('home-open');
    setExperimentWorkspaceInactive(false);
  }
  const activeMetaColor = THEME_META_COLORS[appState.theme] || '#0f6b63';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', activeMetaColor);
  syncStageLayout(true);
  requestRender(2);
}

function renderExperimentSteps(list, sim) {
  const steps = sim.steps?.length ? sim.steps : sim.inquiry?.steps;
  const instructions = steps?.length ? steps : [
    'Deneyde değiştireceğin ayarı seç ve sonucu tahmin et.',
    'Deneyi çalıştır ve ölçümleri izle.',
    'Bir ayarı değiştirerek deneyi tekrarla ve sonuçları karşılaştır.'
  ];
  list.replaceChildren(...instructions.map((step, index) => {
    const li = document.createElement('li');
    const prefix = String.fromCharCode(97 + index) + ') ';
    const text = step.startsWith(prefix) ? step.slice(prefix.length) : step;
    const phase = text.match(/^(Tahmin Et|Gözle(?: \(Kontrollü Deney\))?|Açıkla):\s*/);
    li.innerHTML = formatMathHTML(phase ? text.slice(phase[0].length) : text);
    if (phase) {
      const heading = document.createElement('strong');
      heading.textContent = phase[1] + ' ';
      li.prepend(heading);
    }
    return li;
  }));
}

function renderExperimentGuide(panel, sim) {
  renderExperimentSteps(panel.querySelector('ol'), sim);
  const background = panel.querySelector('details');
  background.open = false;
  background.hidden = !(sim.context || sim.probe?.question || sim.outcome);
  panel.querySelector('#modeScenario').innerHTML = formatMathHTML(sim.context || sim.probe?.question || '');
  panel.querySelector('#modeGoal').innerHTML = formatMathHTML(sim.outcome || '');
}

function openGuideModal(sim, shared = null, resume = false) {
  if (!dom.simGuideModal || !sim) return;
  pendingSimToLoad = sim;
  bindGuidePreference(document.getElementById('guideOnLaunch'));
  const fairGuide = document.getElementById('guideFair');
  fairGuide.hidden = !sim.study;
  if (sim.study) {
    const fair = fairFor(sim);
    fairGuide.textContent = fair.project.name + ' · ' + fair.project.stations.length + ' istasyonu keşfet →';
    fairGuide.onclick = () => fair.open();
  }
  pendingSharedExperiment = shared;
  resumeGuidedExperiment = resume;
  if (dom.guideCode) dom.guideCode.textContent = curriculumLabel(sim);
  if (dom.guideTheme) dom.guideTheme.textContent = `${sim.grade}. Sınıf • ${sim.theme}`;
  const curriculumRoute = document.getElementById('guideCurriculumRoute');
  if (curriculumRoute) {
    const routeParts = [];
    if (sim.deepeningRef) routeParts.push(sim.deepeningRef);
    if (sim.enrichmentRef) routeParts.push(sim.enrichmentRef);
    if (sim.supportRef) routeParts.push(sim.supportRef);
    curriculumRoute.textContent = routeParts.join(' · ');
    curriculumRoute.hidden = !curriculumRoute.textContent;
  }
  const guideEnrich = document.getElementById('guideEnrichmentBadge');
  if (guideEnrich) {
    const fullBadge = enrichmentBadgeText(sim);
    guideEnrich.textContent = fullBadge;
    guideEnrich.title = sim.deepeningRef || sim.enrichmentRef || fullBadge;
    guideEnrich.classList.toggle('hidden', !fullBadge);
    guideEnrich.classList.toggle('is-fl', Boolean(sim.enrichmentOnly && sim.fenLisesi));
    guideEnrich.classList.toggle('is-inline', Boolean(sim.enrichment && !sim.enrichmentOnly));
  }
  const guideSupport = document.getElementById('guideSupportBadge');
  if (guideSupport) {
    const fullSupport = supportBadgeText(sim);
    guideSupport.textContent = fullSupport;
    guideSupport.title = sim.supportRef || fullSupport;
    guideSupport.classList.toggle('hidden', !fullSupport);
    guideSupport.classList.toggle('is-inline', Boolean(sim.support && !sim.supportOnly));
  }
  if (dom.guideTitle) dom.guideTitle.innerHTML = formatMathHTML(sim.title);
  if (dom.guideOutcome) dom.guideOutcome.innerHTML = formatMathHTML(sim.outcome || '');
  if (dom.guideSafetySigns) {
    renderSafetySigns(dom.guideSafetySigns, sim, { compact: false, tooltipPlacement: 'bottom' });
  }

  if (dom.guideContext) {
    dom.guideContext.innerHTML = formatMathHTML(sim.context || sim.probe?.question || sim.outcome);
  }

  if (dom.guideMisconception && dom.guideMisconceptionBox) {
    if (sim.misconception) {
      dom.guideMisconception.innerHTML = formatMathHTML(evidenceQuestion(sim));
      dom.guideMisconceptionBox.classList.remove('hidden');
    } else {
      dom.guideMisconceptionBox.classList.add('hidden');
    }
  }

  if (dom.guideGravityBox && dom.guideGravityText) {
    const gCtrl = (sim.controls || []).find((c) => (c.id === 'g' || c.id === 'gravity') && Number.isFinite(Number(c.default)));
    const usesGravityTheme = ['Kuvvet ve Hareket', 'Akışkanlar', 'Enerji'].includes(sim.theme);
    const usesModernOrEM = ['Elektrik ve Manyetizma', 'Optik', 'Dalgalar', 'Madde ve Doğası', 'Modern Fizik'].includes(sim.theme);
    const simCodeBlob = [sim.init, sim.update, sim.measure].filter(Boolean).map((fn) => String(fn)).join('\n');
    const usesExact981 = (gCtrl && Math.abs(Number(gCtrl.default) - 9.81) < 0.05) || (!gCtrl && usesGravityTheme && /\b9\.81?\b/.test(simCodeBlob));
    if (gCtrl || usesGravityTheme) {
      if (usesExact981) {
        dom.guideGravityText.innerHTML = 'Bu deneyde yer çekimi ivmesi gerçek Dünya yüzey ortalaması olan <strong>g = 9,81 m/s²</strong> ile hesaplanır. Lise fiziği el hesaplarında kolaylık için genellikle <strong>g = 10 m/s²</strong> alınır.';
      } else {
        dom.guideGravityText.innerHTML = 'Bu deneyde yer çekimi ivmesi varsayılan olarak <strong>g = 10 m/s²</strong> alınır. Gerçekte Dünya yüzeyinde ortalama değer <strong>g ≈ 9,81 m/s²</strong> olup enlem ve rakıma göre küçük farklılıklar gösterir.';
      }
      dom.guideGravityBox.classList.remove('hidden');
    } else if (usesModernOrEM) {
      dom.guideGravityText.innerHTML = 'Lise fiziğinde hesaplama kolaylığı için sabitler yuvarlatılmış kullanılır: <strong>c = 3×10⁸ m/s</strong>, <strong>k = 9×10⁹ N·m²/C²</strong>, <strong>h·c = 1240 eV·nm</strong>, <strong>e = 1,6×10⁻¹⁹ C</strong>. Gerçek SI ölçümlerinde çok küçük ondalık farklar bulunur.';
      dom.guideGravityBox.classList.remove('hidden');
    } else {
      dom.guideGravityBox.classList.add('hidden');
    }
  }

  if (dom.guideSteps) renderExperimentSteps(dom.guideSteps, sim);
  const sourceList = document.getElementById('guideSources');
  const sources = [
    { label: 'MEB · Güncel TYMM Fizik Dersi Öğretim Programı', url: 'https://tymm.meb.gov.tr/ogretim-programlari/ders/fizik-dersi' },
    ...(sim.sources || [])
  ];
  const isSafeHttpUrl = (raw) => {
    try {
      const u = new URL(String(raw || ''), typeof location !== 'undefined' ? location.origin : 'https://tymm.meb.gov.tr');
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch {
      return false;
    }
  };
  sourceList.replaceChildren(...sources.filter(({ url }) => isSafeHttpUrl(url)).map(({ label, url }) => {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = label;
    li.append(link);
    return li;
  }));
  sourceList.classList.toggle('hidden', !sources.length);
  const related = document.getElementById('guideRelated');
  const outcome = curriculumCode(sim);
  const variants = ALL_SIMS.filter(item => item !== sim
    && (curriculumCode(item) === outcome || sim.relatedCodes?.includes(item.code)));
  related.replaceChildren(...variants.map(item => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 't-btn';
    button.innerHTML = formatMathHTML(item.title);
    button.addEventListener('click', () => openGuideModal(item));
    return button;
  }));
  related.classList.toggle('hidden', !variants.length);

  // PhET-Style Opening Screen Chooser
  if (dom.guideScreenChooser && dom.guideScreenCards) {
    if (sim.screens && sim.screens.length > 0) {
      dom.guideScreenChooser.classList.remove('hidden');
      dom.guideScreenCards.innerHTML = '';
      appState.pendingScreen = resume || shared
        ? appState.simState.activeScreen
        : (taskModeEnabled() && sim.study && fairFor(sim).store.data.drafts[sim.code]?.values.screen) || sim.screens[0].id;

      sim.screens.forEach((scr) => {
        const card = document.createElement('div');
        card.className = `chooser-card ${scr.id === appState.pendingScreen ? 'selected' : ''}`;
        card.setAttribute('data-screen-id', scr.id);
        card.innerHTML = `
          <div class="chooser-card-head">
            <div class="chooser-card-title-wrap">
              <span class="chooser-card-icon">${SVG_SCREEN_LAB}</span>
              <span class="chooser-card-title">${escapeHTML(scr.label)}</span>
            </div>
            <span class="chooser-card-kicker">${escapeHTML(scr.kicker || '')}</span>
          </div>
          <div class="chooser-card-desc">${escapeHTML(scr.desc || '')}</div>
          <button type="button" class="chooser-card-btn" data-launch-screen="${scr.id}">
            <span>${escapeHTML(scr.label)} ile Başlat</span>
          </button>
        `;

        card.addEventListener('click', (ev) => {
          dom.guideScreenCards.querySelectorAll('.chooser-card').forEach((c) => c.classList.remove('selected'));
          card.classList.add('selected');
          appState.pendingScreen = scr.id;
          if (ev.target.closest('.chooser-card-btn')) {
            enterGuidedExperiment(true);
          }
        });
        dom.guideScreenCards.appendChild(card);
      });
    } else {
      dom.guideScreenChooser.classList.add('hidden');
      appState.pendingScreen = null;
    }
  }

  // POE (Tahmin Et -> Dene -> Açıkla) pre-experiment hypothesis picker
  if (dom.guidePoeBox && dom.guidePoeQuestion && dom.guidePoeOptions) {
    const p = sim.probe;
    if (p && p.question && Array.isArray(p.options) && p.options.length > 0) {
      dom.guidePoeBox.classList.remove('hidden');
      dom.guidePoeQuestion.innerHTML = formatMathHTML(p.question);
      dom.guidePoeOptions.innerHTML = '';
      const savedIdx = appState.poePredictions[sim.code];
      p.options.forEach((opt, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `poe-opt-btn${savedIdx === idx ? ' selected' : ''}`;
        b.setAttribute('aria-pressed', String(savedIdx === idx));
        b.innerHTML = `${String.fromCharCode(65 + idx)}) ${formatMathHTML(opt)}`;
        b.addEventListener('click', () => {
          appState.poePredictions[sim.code] = idx;
          dom.guidePoeOptions.querySelectorAll('.poe-opt-btn').forEach(option => {
            option.classList.toggle('selected', option === b);
            option.setAttribute('aria-pressed', String(option === b));
          });
          syncPoePill();
          showToast('Tahminin kaydedildi; şimdi deneyi çalıştırıp gözlemle.');
        });
        dom.guidePoeOptions.appendChild(b);
      });
    } else {
      dom.guidePoeBox.classList.add('hidden');
    }
  }

  showStudioDialog(dom.simGuideModal);
  dom.guideReader.scrollTop = 0;
}

function closeGuideModal() {
  hideStudioDialog(dom.simGuideModal);
  pendingSimToLoad = null;
  pendingSharedExperiment = null;
  resumeGuidedExperiment = false;
  appState.pendingScreen = null;
}

function enterGuidedExperiment(playing) {
  const target = pendingSimToLoad;
  if (!target) return;
  const shared = pendingSharedExperiment;
  const selectedScreen = appState.pendingScreen;
  const resume = resumeGuidedExperiment;
  closeGuideModal();
  closeHomeView();
  if (!resume) {
    loadSimulation(target, { ...shared?.overrides, screen: selectedScreen }, shared?.viewMode);
  } else if (selectedScreen) {
    setSimScreen(target, selectedScreen);
  }
  setPlayState(playing);
}

function selectSimulation(sim, question) {
  if (!sim) return;
  if (typeof sim === 'string') {
    const raw = sim.trim();
    const normalize = (c) => c.replace(/İ/g, 'I').toUpperCase();
    const canonical = canonicalSimCode([...REVISED_SIM_CODES.keys()].find(code => normalize(code) === normalize(raw)) ?? raw);
    sim = ALL_SIMS.find((s) => normalize(s.code) === normalize(canonical)) || sim;
  }
  if (!sim || typeof sim !== 'object') return;
  document.getElementById('catalogLinkNotice').hidden = true;
  chooseExperimentMode(sim, question);
}

function chooseExperimentMode(sim, question) {
  homeShowcaseCtrl?.stopGuideAudio();
  ensureSimRuntime().catch(() => {});
  const dialog = document.getElementById('modeChooser');
  const open = async mode => {
    try {
      await ensureSimRuntime();
    } catch (err) {
      console.error('Deney çalışma zamanı yüklenemedi:', err);
      return;
    }
    const live = ALL_SIMS.find((item) => item.code === sim.code) || sim;
    closeHomeView();
    const same = !question && appState.activeSim?.code === live.code && simRuntimeLoaded && Boolean(appState.simState);
    if (!appState.smartboardMode) setLearningMode(mode, Boolean(same));
    if (!same) loadSimulation(live, question?.values);
  };
  if (appState.smartboardMode || appState.skipModeChoice) {
    open(appState.learningMode);
    return;
  }
  const starter = dialog.querySelector('#modeStarter');
  starter.hidden = !question;
  starter.textContent = question?.step || '';
  const project = sim.study && fairFor(sim).project;
  const station = project && project.stations.find(s => s.code === sim.code);
  dialog.querySelector('#modeGrade').textContent = sim.grade + '. sınıf · ' + sim.theme + ' · ' + curriculumLabel(sim);
  dialog.querySelector('#modeExperiment').innerHTML = formatMathHTML(sim.title);
  renderExperimentGuide(dialog.querySelector('.mode-guide'), sim);
  dialog.querySelector('#modeTaskHint').textContent = station
    ? project.name + ' · ' + (station.index + 1) + '. istasyonda kanıt topla ve portfolyonu oluştur.'
    : 'Deneye özel hedefi incele, ölçüm yap ve sonucunu kontrol et.';
  const remember = dialog.querySelector('input');
  remember.checked = false;
  dialog.querySelector('.mode-close').onclick = () => dialog.close();
  for (const button of dialog.querySelectorAll('[data-choose]')) {
    const image = button.querySelector('img');
    const src = `assets/lab/units/${sim.grade}-${sim.curriculumUnit}-${button.dataset.choose}.webp`;
    if (image.getAttribute('src') !== src) {
      image.onerror = () => {
        image.onerror = null;
        image.src = image.dataset.fallback;
      };
      image.src = src;
    }
    button.onclick = () => {
      appState.skipModeChoice = remember.checked;
      dialog.close();
      open(button.dataset.choose);
    };
  }
  dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector('[data-choose="simulation"]').focus({ preventScroll: true });
}

async function resumeLastExperiment(sim) {
  if (!sim) return;
  document.getElementById('catalogLinkNotice').hidden = true;
  try {
    await ensureSimRuntime();
  } catch (err) {
    console.error('Deney çalışma zamanı yüklenemedi:', err);
    return;
  }
  const live = ALL_SIMS.find((item) => item.code === sim.code) || sim;
  closeHomeView();
  if (appState.activeSim?.code !== live.code || !appState.simState) {
    loadSimulation(live);
    setPlayState(false);
  }
  handleResize();
  dom.btnOpenCatalog.focus({ preventScroll: true });
}

function controlMax(c, state = appState.simState) {
  return c.maxFor?.(state) ?? c.max;
}

function numericControlValue(c, value, state) {
  const n = c.integer ? Math.round(value) : value;
  return Math.min(controlMax(c, state), Math.max(c.min, n));
}

function applyControlValue(sim, c, newVal, reason = c.id) {
  if (c.type !== 'select') newVal = numericControlValue(c, newVal, appState.simState);
  if (sim !== appState.activeSim || Object.is(appState.simState[c.id], newVal)) return;
  const from = appState.simState[c.id];
  appState.simState[c.id] = newVal;
  finishControlChange(sim, [reason], { control: c, from });
}

lab2D.onHandleInput = (applyInput) => {
  const sim = appState.activeSim;
  if (!sim) return;
  const st = appState.simState;
  const before = (sim.controls || []).map(({ id }) => [id, st[id]]);
  handlingStageInput = true;
  try {
    applyInput();
  } finally {
    handlingStageInput = false;
  }
  const changed = before.filter(([id, value]) => !Object.is(st[id], value)).map(([id]) => id);
  if (changed.length) {
    const control = sim.controls.find(c => c.id === changed[0]);
    finishControlChange(sim, changed, { control, from: before.find(([id]) => id === control.id)[1] });
  }
  else {
    syncControlsFromState();
    requestRender(2);
  }
};

lab2D.onHandleRelease = (applyRelease) => {
  const sim = appState.activeSim;
  if (!sim) return;
  let outcome;
  handlingStageInput = true;
  try {
    outcome = applyRelease();
  } finally {
    handlingStageInput = false;
  }
  syncControlsFromState();
  if (outcome === 'play' && !appState.playing && !appState.simState?.finished) {
    setPlayState(true, false);
    ekinFizCompanion?.observe('release', {metrics: appState.visibleMetrics});
  } else {
    requestRender(2);
  }
};

function finishControlChange(sim, reasons, edit) {
  const before = appState.visibleMetrics;
  if (photogates.active) photogates.resetMeasurements();
  const st = appState.simState;
  const preservesFinished = Array.isArray(reasons) && reasons.length > 0 && reasons.every(
    (id) => Boolean((sim.controls || []).find((c) => c.id === id)?.preserveOnFinish)
  );
  // Restart completed experiments with the newly selected parameters.
  const isFinished = Boolean(st.done || st.landed || st.collided || st.stopped || st.exploded || st.tripped || st.finished);
  if (isFinished && !preservesFinished && typeof sim.init === 'function') {
    const saved = {};
    (sim.controls || []).forEach((ctrl) => { saved[ctrl.id] = st[ctrl.id]; });
    st.t = 0;
    st.finished = false;
    sim.init(st);
    Object.assign(st, saved);
    photogates?.resetMeasurements?.();
    timeline?.reset?.(st, appState.visibleMetrics, 0);
  }
  if (typeof sim.onControlChange === 'function') {
    for (const reason of reasons) sim.onControlChange(st, reason, appState.playing);
  }
  syncControlsFromState();
  if (edit && sim === appState.activeSim) ekinFizCompanion?.controlChanged({
    ...edit, to: st[edit.control.id], before, after: appState.visibleMetrics, changedIds: reasons
  });
}

function buildStageTouchControls(sim) {
  if (!dom.stageTouchControls) return;
  dom.stageTouchControls.replaceChildren();
  dom.stageTouchControls.scrollLeft = 0;
  const activeScr = appState.simState ? appState.simState.activeScreen : null;
  const ctrls = (sim.controls || []).filter(c => visibleOnScreen(activeScr, c.screen)).slice(0, 5);

  ctrls.forEach((c) => {
    const chip = document.createElement('div');
    chip.className = 'touch-chip';
    chip.dataset.touchChip = c.id;
    if (typeof c.visibleWhen === 'function') {
      chip.hidden = !c.visibleWhen(appState.simState);
    }
    const shortLbl = c.shortLabel || c.label.replace(/\s*\([^)]*\)\s*/g, '').slice(0, 14).trim() || c.id;

    if (c.type === 'select') {
      const opts = c.options || [];
      const curOpt = opts.find((o) => String(o.value) === String(appState.simState[c.id])) || opts[0];
      chip.innerHTML = `
        <button type="button" class="touch-chip-body select-mode" data-touch-ctrl="${c.id}" title="Değiştirmek için dokunun">
          <span class="touch-chip-lbl">${formatMathHTML(shortLbl)}:</span>
          <span class="touch-chip-val" data-touch-val="${c.id}">${formatMathHTML(curOpt ? curOpt.label : '')}</span>
        </button>
      `;
      const btn = chip.querySelector('button');
      btn.addEventListener('click', () => {
        if (!opts.length) return;
        const idx = opts.findIndex((o) => String(o.value) === String(appState.simState[c.id]));
        const nextOpt = opts[(idx + 1) % opts.length];
        applyControlValue(sim, c, nextOpt.value);
      });
    } else {
      const step = c.step || 1;
      const decimals = String(step).includes('.') ? String(step).split('.')[1].length : 0;
      const clampStep = (v) => {
        const clamped = Math.max(c.min, Math.min(c.max, v));
        const snapped = Math.round((clamped - c.min) / step) * step + c.min;
        return Number(Math.max(c.min, Math.min(c.max, snapped)).toFixed(decimals));
      };

      chip.innerHTML = `
        <button type="button" class="touch-step-btn" data-dir="-1" aria-label="${escapeHTML(c.label)} azalt">−</button>
        <div class="touch-chip-body" data-touch-ctrl="${c.id}" title="Sağa/sola sürükleyerek değiştirin (Çift tık: sıfırla)">
          <span class="touch-chip-lbl">${formatMathHTML(shortLbl)}</span>
          <span class="touch-chip-val" data-touch-val="${c.id}">${formatControlValue(appState.simState[c.id], c.unit)}</span>
        </div>
        <button type="button" class="touch-step-btn" data-dir="1" aria-label="${escapeHTML(c.label)} artır">+</button>
      `;

      const [btnDec, body, btnInc] = [chip.children[0], chip.children[1], chip.children[2]];
      btnDec.addEventListener('click', () => applyControlValue(sim, c, clampStep(Number(appState.simState[c.id]) - step)));
      btnInc.addEventListener('click', () => applyControlValue(sim, c, clampStep(Number(appState.simState[c.id]) + step)));

      let dragStartX = 0;
      let dragStartVal = 0;
      let dragging = false;
      body.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        dragging = true;
        dragStartX = e.clientX;
        dragStartVal = Number(appState.simState[c.id]);
        chip.classList.add('scrubbing');
        body.setPointerCapture(e.pointerId);
      });
      body.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - dragStartX;
        const range = Math.max(1e-6, controlMax(c) - c.min);
        const nextVal = clampStep(dragStartVal + (dx / 150) * range);
        if (nextVal !== appState.simState[c.id]) {
          applyControlValue(sim, c, nextVal);
        }
      });
      const stopDrag = () => {
        dragging = false;
        chip.classList.remove('scrubbing');
      };
      body.addEventListener('pointerup', stopDrag);
      body.addEventListener('pointercancel', stopDrag);
      body.addEventListener('dblclick', () => applyControlValue(sim, c, c.default));
      body.tabIndex = 0;
      body.setAttribute('role', 'slider');
      body.setAttribute('aria-label', c.label);
      body.setAttribute('aria-valuemin', String(c.min));
      body.setAttribute('aria-valuemax', String(controlMax(c)));
      body.setAttribute('aria-valuenow', String(appState.simState[c.id]));
      body.addEventListener('keydown', (e) => {
        const cur = Number(appState.simState[c.id]);
        const delta = e.shiftKey && !c.integer ? step / 10 : step;
        let next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = cur + delta;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = cur - delta;
        else if (e.key === 'Home') next = c.min;
        else if (e.key === 'End') next = c.max;
        if (next === null) return;
        e.preventDefault();
        applyControlValue(sim, c, e.shiftKey ? Math.min(c.max, Math.max(c.min, next)) : clampStep(next));
        body.setAttribute('aria-valuenow', String(appState.simState[c.id]));
      });
    }
    dom.stageTouchControls.appendChild(chip);
  });
}

function taskModeEnabled() {
  return appState.learningMode === 'task' && !appState.smartboardMode;
}

function showTaskPanel() {
  if (document.body.classList.contains('focus-mode')) dom.btnFocusMode.click();
  setInspectorGraphOnly(false);
  if (dom.controlCard.dataset.inspectorTab === 'graph') {
    document.querySelector('[data-inspector-tab="all"]')?.click();
  }
  setInspectorOpen(true);
  dom.controlsList.parentElement.scrollTop = 0;
  handleResize();
}

// A mode change replaces only the controls. Reloading a simulation would reset
// the clock, plots, measurement table, selected screen and annotations.
function setLearningMode(mode, refresh = true) {
  if (appState.smartboardMode) document.getElementById('btnPresentationExit').click();
  const changed = appState.learningMode !== mode;
  appState.learningMode = mode;
  document.body.dataset.learningMode = mode;
  for (const button of document.querySelectorAll('[data-learning]')) {
    button.setAttribute('aria-pressed', String(button.dataset.learning === mode));
  }
  if (!refresh || !appState.activeSim) return;
  if (changed) buildControlsUI(appState.activeSim);
  if (taskModeEnabled()) showTaskPanel();
  else handleResize();
}

function mountMission(sim) {
  const mission = socraticMissionsCtrl?.missionFor(sim.code);
  if (!mission || mission.study) return;
  const card = document.createElement(sim.study ? 'details' : 'section');
  card.className = 'mission-card';
  const title = document.createElement(card.tagName === 'DETAILS' ? 'summary' : 'strong');
  title.textContent = (card.tagName === 'DETAILS' ? 'Ek görev · ' : '') + mission.title;
  const brief = document.createElement('p');
  brief.textContent = mission.brief;
  const verify = document.createElement('button');
  verify.type = 'button';
  verify.textContent = 'Ölç ve görevi kontrol et';
  verify.addEventListener('click', recordCurrentMeasurement);
  const result = document.createElement('div');
  result.className = 'mission-result';
  result.setAttribute('role', 'status');
  if (mission.earned) result.textContent = '✓ Rozet kazanıldı · ' + mission.badgeName;
  else if (mission.hint) result.textContent = mission.hint;
  card.append(title, brief);
  card.append(verify);
  card.append(result);
  dom.controlsList.prepend(card);
}

function syncMissionResult(sim) {
  const result = dom.controlsList.querySelector('.mission-result');
  const mission = socraticMissionsCtrl?.missionFor(sim.code);
  if (result && mission) result.textContent = mission.earned
    ? '✓ Rozet kazanıldı · ' + mission.badgeName
    : mission.hint || 'Ölçüm kaydedildi. Hedefe ulaşmak için ayarlarını yeniden dene.';
}

function syncPresentationPrompt() {
  const prompt = document.getElementById('presentationPrompt');
  const sim = appState.activeSim;
  const predict = document.body.classList.contains('predicting');
  const task = document.body.classList.contains('projecting-task');
  prompt.hidden = !sim || (!predict && !task);
  if (prompt.hidden) return;
  const mission = socraticMissionsCtrl.missionFor(sim.code);
  const station = sim.study && fairFor(sim).project.stations.find(s => s.code === sim.code);
  prompt.querySelector('strong').textContent = task ? (station?.title || mission.title) : 'Önce tahmin et';
  prompt.querySelector('p').textContent = task ? (station?.brief || mission.brief) : sim.steps[0].replace(/^Tahmin Et:\s*/i, '');
}

let refreshStudySheet;

function buildControlsUI(sim) {
  dom.controlsList.innerHTML = '';
  const setSliderFill = (inp, val, min, max) => {
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    inp.style.setProperty('--pct', `${Math.max(0, Math.min(100, pct))}%`);
  };

  const activeScr = appState.simState ? appState.simState.activeScreen : null;
  const activeControls = (sim.controls || []).filter((c) => visibleOnScreen(activeScr, c.screen));
  const splitAdvanced = activeControls.length > 6;
  let advDrawer = null;
  if (splitAdvanced) {
    advDrawer = document.createElement('details');
    advDrawer.className = 'advanced-controls-drawer';
    const sum = document.createElement('summary');
    sum.textContent = `Gelişmiş Ayarlar (+${activeControls.length - 5})`;
    advDrawer.appendChild(sum);
  }
  activeControls.forEach((c, idx) => {
    const row = document.createElement('div');
    row.className = 'ctrl-row';
    row.dataset.ctrlRow = c.id;
    row.style.setProperty('--i', String(idx));
    if (typeof c.visibleWhen === 'function') {
      row.hidden = !c.visibleWhen(appState.simState);
    }

    if (c.type === 'select') {
      row.innerHTML = `
        <div class="ctrl-top"><span>${formatMathHTML(c.label)}</span></div>
        <select class="ctrl-select" data-ctrl-id="${c.id}" aria-label="${escapeHTML(c.label)}">
          ${(c.options || []).map((o) => `<option value="${o.value}" ${String(o.value) === String(appState.simState[c.id]) ? 'selected' : ''}>${escapeHTML(o.label)}</option>`).join('')}
        </select>
      `;
      const sel = row.querySelector('select');
      sel.addEventListener('change', () => {
        const option = c.options[sel.selectedIndex];
        if (option) applyControlValue(sim, c, option.value);
      });
    } else {
      const val = appState.simState[c.id];
      row.innerHTML = `
        <div class="ctrl-top">
          <span>${formatMathHTML(c.label)}</span>
          <span class="ctrl-val" data-val-for="${c.id}">${formatControlValue(val, c.unit)}</span>
        </div>
        <input type="range" class="ctrl-range" data-ctrl-id="${c.id}" aria-label="${escapeHTML(c.label)}" min="${c.min}" max="${controlMax(c)}" step="${c.step}" value="${val}" />
      `;
      const inp = row.querySelector('input');
      setSliderFill(inp, val, c.min, controlMax(c));
      inp.addEventListener('input', () => {
        applyControlValue(sim, c, Number(inp.value));
      });
      inp.addEventListener('dblclick', () => {
        applyControlValue(sim, c, c.default);
      });
      // Shift + ok tuşları: ince adım (step/10)
      inp.addEventListener('keydown', (e) => {
        if (!e.shiftKey || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault();
        const dir = (e.key === 'ArrowRight' || e.key === 'ArrowUp') ? 1 : -1;
        const fine = Number(c.step || 1) / (c.integer ? 1 : 10);
        const next = Math.min(c.max, Math.max(c.min, Number(appState.simState[c.id]) + dir * fine));
        applyControlValue(sim, c, Number(next.toFixed(6)));
      });
      // Değer rozetine tıklayıp sayıyı doğrudan yazma
      const badge = row.querySelector('.ctrl-val');
      badge.tabIndex = 0;
      badge.setAttribute('role', 'button');
      badge.title = 'Değeri yazmak için tıklayın';
      const startEdit = () => {
        if (badge.querySelector('input')) return;
        const ed = document.createElement('input');
        ed.type = 'number';
        ed.className = 'ctrl-val-edit';
        ed.min = c.min; ed.max = controlMax(c); ed.step = c.integer ? '1' : 'any';
        ed.value = appState.simState[c.id];
        ed.setAttribute('aria-label', `${c.label} değeri`);
        ed.style.width = '6em';
        badge.textContent = '';
        badge.appendChild(ed);
        ed.focus(); ed.select();
        let done = false;
        const finish = (commit) => {
          if (done) return; done = true;
          const n = Number(String(ed.value).replace(',', '.'));
          if (commit && ed.value !== '' && Number.isFinite(n)) {
            applyControlValue(sim, c, n);
          }
          badge.textContent = formatControlValue(appState.simState[c.id], c.unit);
        };
        ed.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); finish(true); badge.focus(); }
          else if (e.key === 'Escape') { e.preventDefault(); finish(false); badge.focus(); }
          e.stopPropagation();
        });
        ed.addEventListener('blur', () => finish(true));
      };
      badge.addEventListener('click', startEdit);
      badge.addEventListener('keydown', (e) => {
        if (e.target === badge && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); startEdit(); }
      });
    }
    if (splitAdvanced && idx >= 5 && advDrawer) {
      advDrawer.appendChild(row);
    } else {
      dom.controlsList.appendChild(row);
    }
  });
  if (advDrawer) dom.controlsList.appendChild(advDrawer);

  refreshStudySheet = null;
  if (taskModeEnabled()) {
    if (sim.study) restoreStudy(sim, appState.simState, fairFor(sim).store);
    mountMission(sim);
    refreshStudySheet = mountStudySheet(dom.controlsList, sim, appState.simState,
      id => setSimScreen(sim, id),
      () => socraticMissionsCtrl?.checkMissionLive(sim.measure(appState.simState)), fairFor(sim), trial => {
        setPlayState(false, false);
        if (sim.grade > 9) {
          if (trial.screen) setSimScreen(sim, trial.screen);
          prepareCourseTrial(sim, appState.simState, trial);
        } else prepareTrial(sim, appState.simState, trial);
        photogates?.resetMeasurements?.();
        timeline?.reset?.(appState.simState, appState.visibleMetrics, 0);
        syncControlsFromState();
        requestRender(2);
      });
  }

  // Presets (always re-initialize cleanly with preset values so kinematic/collision sims immediately run!)
  dom.presetsRow.innerHTML = '';
  (sim.presets || []).forEach((pr) => {
    if (!visibleOnScreen(activeScr, pr.screen)) {
      return;
    }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'preset-chip';
    b.innerHTML = formatMathHTML(pr.label);
    b.addEventListener('click', () => {
      Object.assign(appState.simState, pr.values);
      appState.simState.t = 0;
      appState.simState.finished = false;
      if (typeof sim.init === 'function') {
        sim.init(appState.simState);
        Object.assign(appState.simState, pr.values);
      }
      if (typeof sim.onControlChange === 'function') sim.onControlChange(appState.simState, 'preset', appState.playing);
      if (pr.targetScreen) setSimScreen(sim, pr.targetScreen);
      photogates?.resetMeasurements?.();
      timeline?.reset?.(appState.simState, appState.visibleMetrics, 0);
      syncControlsFromState();
      ekinFizCompanion?.observe('preset', { label: pr.label, changedIds: Object.keys(pr.values) });
    });
    dom.presetsRow.appendChild(b);
  });

  buildEnvPresetBar(sim);
  buildStageTouchControls(sim);
}

function buildEnvPresetBar(sim) {
  if (!dom.envPresetBar) return;
  dom.envPresetBar.innerHTML = '';
  const matches = resolveEnvPresetMatches(sim, appState.simState);
  if (!matches.length) {
    dom.envPresetBar.classList.add('hidden');
    return;
  }
  dom.envPresetBar.classList.remove('hidden');
  matches.forEach(({ grp, ctrl, options }) => {
    const lbl = document.createElement('span');
    lbl.className = 'env-preset-lbl';
    lbl.textContent = `${grp.label}:`;
    dom.envPresetBar.appendChild(lbl);
    options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'env-preset-chip';
      btn.dataset.envCtrl = ctrl.id;
      btn.dataset.envVal = String(opt.value);
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        applyControlValue(sim, ctrl, opt.value);
      });
      dom.envPresetBar.appendChild(btn);
    });
  });
  syncEnvPresetBarState(sim);
}

function syncEnvPresetBarState(sim) {
  if (!dom.envPresetBar || dom.envPresetBar.classList.contains('hidden')) return;
  const st = appState.simState || {};
  dom.envPresetBar.querySelectorAll('.env-preset-chip').forEach((btn) => {
    const id = btn.dataset.envCtrl;
    const targetVal = Number(btn.dataset.envVal);
    const curVal = Number(st[id]);
    const isAct = Number.isFinite(targetVal) && Number.isFinite(curVal)
      ? Math.abs(curVal - targetVal) < 1e-8
      : String(st[id]) === String(btn.dataset.envVal);
    btn.classList.toggle('active', isAct);
    btn.setAttribute('aria-pressed', String(isAct));
  });
}

function syncControlsFromState(refreshMeasurements = true) {
  const sim = appState.activeSim;
  if (!sim) return;
  (sim.controls || []).forEach((c) => {
    const vis = typeof c.visibleWhen === 'function' ? Boolean(c.visibleWhen(appState.simState)) : true;
    const row = dom.controlsList.querySelector(`[data-ctrl-row="${c.id}"]`);
    if (row) row.hidden = !vis;
    const el = dom.controlsList.querySelector(`[data-ctrl-id="${c.id}"]`);
    if (el) {
      const max = controlMax(c);
      if (c.maxFor) {
        el.max = max;
        el.title = c.min + ' … ' + max + ' ' + c.unit;
      }
      el.value = appState.simState[c.id];
      if (c.type !== 'select' && max > c.min) {
        const pct = ((Number(appState.simState[c.id]) - c.min) / (max - c.min)) * 100;
        el.style.setProperty('--pct', `${Math.max(0, Math.min(100, pct))}%`);
      }
    }
    const badge = dom.controlsList.querySelector(`[data-val-for="${c.id}"]`);
    if (badge) badge.innerHTML = formatControlValue(appState.simState[c.id], c.unit);

    if (dom.stageTouchControls) {
      const chip = dom.stageTouchControls.querySelector(`[data-touch-chip="${c.id}"]`);
      if (chip) chip.hidden = !vis;
      const touch = chip?.querySelector('[data-touch-ctrl]');
      if (touch) {
        touch.setAttribute('aria-valuenow', appState.simState[c.id]);
        if (c.maxFor) touch.setAttribute('aria-valuemax', controlMax(c));
      }
      const tVal = dom.stageTouchControls.querySelector(`[data-touch-val="${c.id}"]`);
      if (tVal) {
        if (c.type === 'select') {
          const opt = (c.options || []).find((o) => String(o.value) === String(appState.simState[c.id]));
          tVal.innerHTML = formatMathHTML(opt ? opt.label : String(appState.simState[c.id]));
        } else {
          tVal.innerHTML = formatControlValue(appState.simState[c.id], c.unit);
        }
      }
    }
  });
  refreshStudySheet?.();
  syncEnvPresetBarState(sim);
  if (refreshMeasurements) updateMetricsAndPlot();
}

function renderLegend(sim) {
  dom.legendDock.replaceChildren();
  dom.legendDock.classList.remove('is-open');
  const menu = document.getElementById('sceneKeyMenu');
  const list = document.getElementById('sceneKeyList');
  list.replaceChildren();
  const activeScr = appState.simState ? appState.simState.activeScreen : null;
  const filtered = (sim.legend || []).filter(item => visibleOnScreen(activeScr, item.screen));
  if (filtered.length === 0) {
    dom.legendDock.classList.add('hidden');
    menu.hidden = true;
    menu.open = false;
    return;
  }
  dom.legendDock.classList.remove('hidden');
  menu.hidden = false;

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'legend-toggle-btn';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'Renk göstergesini aç veya kapat');
  const safeCssColor = (raw) => {
    const s = String(raw || '').trim();
    return /^(#[0-9a-f]{3,8}|rgba?\([^;{}]+\)|hsla?\([^;{}]+\)|var\(--[a-z0-9_-]+\)|[a-z]{3,20})$/i.test(s) ? s : '#0f766e';
  };
  const dotsHtml = filtered.slice(0, 5).map((item) => {
    const col = safeCssColor(item.color);
    return `<span class="legend-dot" style="background:${col};color:${col}"></span>`;
  }).join('');
  toggle.innerHTML = `<span class="legend-mini-dots" aria-hidden="true">${dotsHtml}</span><span class="legend-toggle-lbl">Gösterge</span><span class="legend-chevron" aria-hidden="true">▾</span>`;

  const popover = document.createElement('div');
  popover.className = 'legend-popover';
  popover.setAttribute('role', 'region');
  popover.setAttribute('aria-label', 'Simülasyon renk açıklamaları');

  filtered.forEach((item) => {
    const col = safeCssColor(item.color);
    const pill = document.createElement('div');
    pill.className = 'legend-pill';
    pill.innerHTML = `<span class="legend-dot" style="background:${col};color:${col}"></span><span>${formatMathHTML(item.label)}</span>`;
    popover.appendChild(pill);
    const entry = document.createElement('li');
    entry.append(...Array.from(pill.children, (child) => child.cloneNode(true)));
    list.appendChild(entry);
  });

  toggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = dom.legendDock.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });
  if (!dom.legendDock._outsideBound) {
    dom.legendDock._outsideBound = true;
    document.addEventListener('click', (e) => {
      if (dom.legendDock.classList.contains('is-open') && !dom.legendDock.contains(e.target)) {
        dom.legendDock.classList.remove('is-open');
        dom.legendDock.querySelector('.legend-toggle-btn')?.setAttribute('aria-expanded', 'false');
      }
    });
  }

  dom.legendDock.append(toggle, popover);
}

function renderInquiryModal(sim) {
  dom.modalCode.textContent = curriculumLabel(sim);
  document.getElementById('poeEvidence').classList.add('hidden');
  dom.modalTitle.innerHTML = formatMathHTML(sim.title);
  dom.modalOutcome.innerHTML = formatMathHTML(sim.outcome || '');
  dom.modalContext.innerHTML = formatMathHTML(sim.context || sim.probe?.question || '');
  dom.modalMisconception.innerHTML = formatMathHTML(evidenceQuestion(sim));
  dom.modalBoundary.innerHTML = formatMathHTML(sim.boundary || '');
  dom.modalSteps.innerHTML = (sim.steps || []).map((s) => `<li>${formatMathHTML(s)}</li>`).join('');

  // Probe
  const p = sim.probe;
  if (p) {
    dom.probeQuestion.innerHTML = formatMathHTML(p.question);
    dom.probeOptions.innerHTML = '';
    dom.probeFeedback.classList.add('hidden');
    (p.options || []).forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'probe-opt-btn';
      btn.innerHTML = `${String.fromCharCode(65 + idx)}) ${formatMathHTML(opt)}`;
      btn.addEventListener('click', () => {
        const allBtns = dom.probeOptions.querySelectorAll('.probe-opt-btn');
        allBtns.forEach((b, bi) => {
          b.classList.remove('correct', 'wrong');
          if (bi === idx) b.classList.add(idx === p.correct ? 'correct' : 'wrong');
        });
        dom.probeFeedback.classList.remove('hidden');
        dom.probeFeedback.innerHTML = (idx === p.correct ? 'Doğru. ' : 'Tekrar değerlendir. ') + formatMathHTML(p.explanation || evidenceQuestion(sim));
      });
      dom.probeOptions.appendChild(btn);
    });
  }
}

function measurementSchema(m) {
  return JSON.stringify([appState.activeSim.code, appState.simState.activeScreen,
    m.headers, m.plot?.title, m.plot?.xLabel, m.plot?.yLabel]);
}

function useMeasurementGroup(m) {
  const key = measurementSchema(m);
  if (appState.measurementKey === key) return false;
  if (!appState.measurementGroups.has(key)) {
    appState.measurementGroups.set(key, measurementBook().group(key));
  }
  const group = appState.measurementGroups.get(key);
  appState.measurementKey = key;
  appState.recordedRows = group.rows;
  appState.recordedPlotPts = group.points;
  appState.timeSeries = [];
  return true;
}

function renderDataTable(m = appState.activeSim?.measure(appState.simState)) {
  if (!m) return;
  useMeasurementGroup(m);
  dom.dataTableHead.innerHTML = `<tr>${(m.headers || []).map((h) => `<th scope="col">${formatMathHTML(h)}</th>`).join('')}</tr>`;
  dom.dataTableBody.innerHTML = appState.recordedRows
    .map((r) => `<tr>${r.map((v) => `<td>${formatMathHTML(v)}</td>`).join('')}</tr>`)
    .join('');
  if (dom.dataEmptyState) {
    dom.dataEmptyState.classList.toggle('hidden', appState.recordedRows.length > 0);
  }
  const reg = computeCurveFit(appState.recordedPlotPts, appState.fitMode);
  appState.recordedFit = reg;
  if (dom.regressionSummary) {
    if (reg) {
      const pct = Math.round(reg.r2 * 100);
      const pattern = reg.patternName || reg.label || 'Örüntü';
      dom.regressionSummary.classList.remove('hidden');
      dom.regressionSummary.innerHTML = `
        <span>Veriye uydurulan model (n=${reg.n}):</span>
        <strong>${formatFormulaDisplayHTML(pattern)}</strong>
        <span>Uyum: <strong>%${pct}</strong></span>
        <span class="muted-note">${formatMathHTML(reg.hint || '')}</span>
      `;
    } else {
      dom.regressionSummary.classList.add('hidden');
    }
  }
  if (!dom.inquiryModal.classList.contains('hidden') && document.getElementById('tab-data').classList.contains('active')) {
    renderSharedBook();
  }
  const rowCount = appState.recordedRows.length;
  document.getElementById('measurementTableCount').textContent = `${rowCount} kayıt`;
  document.getElementById('measurementTableRegion').tabIndex = rowCount ? 0 : -1;
  dom.recordCountBadge.textContent = String(rowCount);
  dom.btnExportCSV.disabled = dom.btnClearData.disabled = rowCount === 0;
}

function appendMeasurement(m) {
  if (!Array.isArray(m.headers) || !m.headers.length || !Array.isArray(m.row) || m.row.length !== m.headers.length) return;
  const book=measurementBook();
  if(!book.lab(appState.activeSim,appState.measurementKey,m)) showToast('Ölçüm oturumda kaldı. Deney Defteri’nden yedek indir.');
  appState.recordedRows.push(m.row.map(cell => String(cell ?? '—')));
  const point = m.plot?.point;
  if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) {
    appState.recordedPlotPts.push({ x: point.x, y: point.y });
  }
}

function recordCurrentMeasurement() {
  const sim = appState.activeSim;
  if (!sim) return;
  const m = sim.measure(appState.simState);
  useMeasurementGroup(m);
  const rows = appState.recordedRows;
  const count = rows.length;
  appendMeasurement(m);
  if (rows.length > count) ekinFizCompanion?.observe('record', {
    headers: m.headers, prior: rows.at(-2), last: rows.at(-1), metrics: normalizeMetricItems(m),
    schema: appState.measurementKey
  });
  if (taskModeEnabled()) {
    socraticMissionsCtrl?.checkMissionLive(m);
    syncMissionResult(sim);
  }
  renderDataTable(m);
  updateMetricsAndPlot(m);
  return m;
}

function autoSweepMeasurements() {
  const sim = appState.activeSim;
  if (!sim) return;
  const live = appState.simState;
  const baseline = sim.measure(live);
  const sliders = (sim.controls || []).filter((c) => c.type !== 'select' &&
    visibleOnScreen(live.activeScreen, c.screen) &&
    (typeof c.visibleWhen !== 'function' || c.visibleWhen(live)));
  if (!baseline.plot || !sliders.length) {
    showToast('Bu deneyde otomatik nokta taraması için uygun sürgü ve grafik bulunmuyor.');
    return;
  }

  const schema = measurementSchema(baseline);
  const { syncUI, ...state } = live;
  const sample = (control, value) => {
    const copy = structuredClone(state);
    copy[control.id] = value;
    sim.onControlChange?.(copy, control.id);
    return sim.measure(copy);
  };
  for (const slider of sliders) {
    const steps = Math.floor((slider.max - slider.min) / slider.step + 1e-8);
    const values = [...new Set(Array.from({ length: 5 }, (_, index) =>
      Number((slider.min + Math.round(steps * index / 4) * slider.step).toPrecision(12))
    ))];
    const samples = values.map((value) => sample(slider, value)).filter((m) =>
      measurementSchema(m) === schema && Number.isFinite(m.plot?.point?.x) &&
      Number.isFinite(m.plot.point?.y)
    );
    if (new Set(samples.map((m) => m.plot.point.x)).size < 2) continue;
    useMeasurementGroup(baseline);
    samples.forEach(appendMeasurement);
    renderDataTable(baseline);
    updateMetricsAndPlot(baseline);
    showToast(`${samples.length} ölçüm kaydedildi · ${slider.label}`);
    return;
  }
  showToast('Bu grafiğin yatay ekseni sürgülerle değişmiyor. Deneyi çalıştırıp ölçüm alın.');
}

function exportCSV() {
  const sim = appState.activeSim;
  if (!sim) return;
  const m = sim.measure(appState.simState);
  useMeasurementGroup(m);
  if (!appState.recordedRows.length) return;
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    (m.headers || []).map(esc).join(','),
    ...appState.recordedRows.map((r) => r.map(esc).join(','))
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const screen = appState.simState.activeScreen;
  a.download = `${sim.code}${screen ? '_' + screen : ''}_veriler.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function syncPoePill() {
  if (!dom.btnPoeCompare) return;
  const sim = appState.activeSim;
  const hasPred = Boolean(sim && appState.poePredictions[sim.code] !== undefined);
  dom.btnPoeCompare.classList.toggle('hidden', !hasPred);
}

function buildScreenTabsUI(sim) {
  if (!dom.simScreenTabs) return;
  document.body.classList.toggle('has-screen-tabs', Boolean(sim?.screens?.length));
  if (!sim?.screens?.length) {
    dom.simScreenTabs.classList.add('hidden');
    dom.simScreenTabs.innerHTML = '';
    return;
  }
  dom.simScreenTabs.classList.remove('hidden');
  dom.simScreenTabs.innerHTML = '';
  const currentScreen = appState.simState ? (appState.simState.activeScreen || sim.screens[0].id) : sim.screens[0].id;

  sim.screens.forEach((scr, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `screen-tab-btn ${scr.id === currentScreen ? 'active' : ''}`;
    btn.setAttribute('data-screen-id', scr.id);
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(scr.id === currentScreen));
    btn.setAttribute('title', `${scr.label} [${idx + 1}]`);
    btn.innerHTML = `<span class="screen-tab-icon">${SVG_SCREEN_LAB}</span> <span>${escapeHTML(scr.label)}</span>`;
    btn.addEventListener('click', () => {
      setSimScreen(sim, scr.id);
    });
    dom.simScreenTabs.appendChild(btn);
  });
}

function setSimScreen(sim, screenId) {
  if (appState.activeSim !== sim || !sim.screens?.some(({ id }) => id === screenId)) return;
  if (appState.simState.activeScreen === screenId) return;
  ekinFizCompanion?.dismissReactions();
  appState.simState.activeScreen = screenId;
  refreshScreenUI(sim);
  updateMetricsAndPlot();
}

function refreshScreenUI(sim) {
  const screenId = appState.simState.activeScreen;
  if (dom.simScreenTabs) {
    dom.simScreenTabs.querySelectorAll('.screen-tab-btn').forEach((b) => {
      const isAct = b.getAttribute('data-screen-id') === screenId;
      b.classList.toggle('active', isAct);
      b.setAttribute('aria-selected', String(isAct));
    });
  }
  buildControlsUI(sim);
  renderLegend(sim);
  appState.timeSeries = [];
  syncStageLayout(true);
}

function syncInitExperimentViewportIfLoaded() {
  if (vp3D.isReady) return true;
  if (!canUse3D() || !dom.viewport3D) return false;
  const THREE = getThree();
  if (!THREE) return false;
  vp3D.container = dom.viewport3D;
  vp3D.THREE = THREE;
  vp3D.reducedMotion = appState.reducedMotion;
  vp3D.theme = appState.theme;
  const ok = vp3D._initSafe();
  if (!ok && vp3D.webglFailed) experimentViewportFailed = true;
  if (ok) {
    vp3D.setTheme(appState.theme);
    if (vp3D.controls) vp3D.controls.enableDamping = !appState.reducedMotion;
  }
  return ok;
}

function ensureExperimentViewport() {
  if (syncInitExperimentViewportIfLoaded()) return Promise.resolve(true);
  if (!canUse3D() || !dom.viewport3D) return Promise.resolve(false);
  if (experimentViewportPromise) return experimentViewportPromise;
  vp3D.reducedMotion = appState.reducedMotion;
  vp3D.setTheme(appState.theme);
  experimentViewportPromise = vp3D.ensureReady(dom.viewport3D)
    .then((ready) => {
      const ok = Boolean(ready && vp3D.simRoot);
      if (!ok && vp3D.webglFailed) experimentViewportFailed = true;
      if (ok && vp3D.controls) vp3D.controls.enableDamping = !appState.reducedMotion;
      return ok;
    })
    .finally(() => {
      experimentViewportPromise = null;
    });
  return experimentViewportPromise;
}

function showSimLoadErrorBanner(sim, urlOverrides, viewMode) {
  document.getElementById('simLoadErrorBanner')?.remove();
  const banner = document.createElement('div');
  banner.id = 'simLoadErrorBanner';
  banner.setAttribute('role', 'alert');
  banner.style.cssText = 'position:fixed;left:50%;top:72px;transform:translateX(-50%);z-index:95;display:flex;align-items:center;gap:12px;padding:10px 16px;border-radius:12px;background:var(--bg-surface,#faf8f4);color:var(--text-primary,#1a1815);border:1px solid var(--border-strong,rgba(0,0,0,0.16));box-shadow:0 12px 30px rgba(0,0,0,0.2);font:500 13px var(--font-sans,sans-serif);';
  banner.innerHTML = `
    <span>Bu simülasyon yüklenemedi</span>
    <button type="button" class="t-btn primary" id="btnRetrySimLoad">Tekrar dene</button>
  `;
  document.body.appendChild(banner);
  banner.querySelector('#btnRetrySimLoad')?.addEventListener('click', () => {
    banner.remove();
    loadSimulation(sim, urlOverrides, viewMode);
  });
}

function loadSimulation(sim, urlOverrides = null, viewMode = null, resetControls = false) {
  if (!sim) return;
  if (!simRuntimeLoaded || (typeof sim.render2D !== 'function' && typeof sim.setup3D !== 'function')) {
    const seq = ++pendingSimLoadSeq;
    const targetCode = sim.code;
    ensureSimRuntime().then(() => {
      if (seq !== pendingSimLoadSeq) return;
      const live = ALL_SIMS.find((s) => s.code === targetCode) || ALL_SIMS[0];
      if (live) loadSimulation(live, urlOverrides, viewMode, resetControls);
    }).catch((err) => {
      console.error('Deney çalışma zamanı yüklenemedi:', err);
    });
    return;
  }
  pendingSimLoadSeq += 1;
  if (fieldContext && fieldContext.code !== sim.code) {
    fieldContext = null;
    document.getElementById('fieldContext').hidden = true;
    homeCityCtrl?.close?.();
  }
  if (taskModeEnabled() && sim.study && !resetControls) {
    urlOverrides = { ...fairFor(sim).store.data.drafts[sim.code]?.values, ...urlOverrides };
  }
  if (!dom.homeView || dom.homeView.classList.contains('hidden')) {
    recordVisitedSimulation(sim.code);
  }
  setPlayState(false, false);
  arLabCtrl?.stop?.();
  narratorCtrl?.stop?.(true);
  if (videoRecorderCtrl?.isRecording?.()) videoRecorderCtrl.stop();
  steppedFrameDuration = 0;
  appState.activeSim = sim;
  const finish = exhibitStyle(sim);
  lab2D.exhibitStyle = finish;
  vp3D.setExhibitStyle(finish);
  const stage = document.getElementById('stageRoot');
  stage?.style.setProperty('--exhibit-light-metal', finish.lightMetal);
  stage?.style.setProperty('--exhibit-dark-metal', finish.darkMetal);
  ekinFizCompanion?.setSimulation(sim);
  const relatedButton = document.getElementById('btnRelatedExperiments');
  const family = sim.supplementary ? sim.outcomeCode : sim.code;
  const count = ALL_SIMS.filter((other) => other.code !== sim.code &&
    (other.supplementary ? other.outcomeCode : other.code) === family).length;
  const sameUnit = ALL_SIMS.filter((other) => other.grade === sim.grade && other.theme === sim.theme && other.code !== sim.code);
  const relatedLabel = count ? 'İlgili deneyler' : 'Ünite deneyleri';
  relatedButton.querySelector('.related-label').textContent = relatedLabel;
  relatedButton.querySelector('.related-number').textContent = count || sameUnit.length;
  relatedButton.querySelector('.related-topic').textContent = sim.theme;
  relatedButton.title = relatedLabel + ' · ' + sim.theme;
  relatedButton.setAttribute('aria-label', relatedLabel + ' (' + (count || sameUnit.length) + ')');
  if (!resetControls) {
    setInspectorGraphOnly(false);
    setInspectorTab('all');
    setGraphCollapsed(window.innerWidth < 1280 || window.innerHeight < 600);
  }
  appState.measurementKey = '';
  appState.recordedRows = [];
  appState.recordedPlotPts = [];
  appState.timeSeries = [];
  appState.telemetrySchemaKey = '';
  appState.telemetryNodes = [];
  eventSnapCtrl?.reset();
  pinNotesCtrl?.setSimCode(sim.code);
  lab2D.resetView();

  const st = {
    t: 0,
    syncUI: () => {
      if (!handlingStageInput) syncControlsFromState(!steppingPhysics);
    }
  };
  if (sim.screens && sim.screens.length > 0) {
    const screen = urlOverrides?.screen || urlOverrides?.activeScreen;
    st.activeScreen = sim.screens.find((item) => item.id === screen)?.id || sim.screens[0].id;
  }
  (sim.controls || []).forEach((c) => {
    let val = c.default;
    const override = urlOverrides?.[c.id];
    if (override !== undefined && String(override).trim() !== '') {
      if (c.type === 'select') {
        val = c.options.find((option) => String(option.value) === String(override))?.value ?? c.default;
      } else if (Number.isFinite(Number(override))) {
        val = numericControlValue(c, Number(override), st);
      }
    }
    st[c.id] = val;
  });
  try {
    if (typeof sim.init === 'function') sim.init(st);

    document.getElementById('simLoadErrorBanner')?.remove();
  } catch (err) {
    console.error('Simülasyon başlatılamadı:', err);
    showSimLoadErrorBanner(sim, urlOverrides, viewMode);
  }
  appState.simState = st;

  document.getElementById('activeCover')?.setAttribute('src', `assets/zirve/scenes/${sim.code.slice(4)}.webp`);
  if (dom.homeView?.classList.contains('hidden')) {
    document.title = `${sim.title} — Fizik Atlası`;
  }
  dom.activeCodePill.textContent = curriculumLabel(sim);
  dom.activeTitlePill.innerHTML = formatMathHTML(sim.shortTitle || sim.title);
  dom.activeTitlePill.title = sim.title;
  if (dom.skillBadge) {
    dom.skillBadge.textContent = sim.skill || '';
    dom.skillBadge.title = sim.skill ? `Deney becerisi: ${sim.skill}` : '';
    dom.skillBadge.classList.toggle('hidden', !sim.skill);
  }
  const enrichEl = document.getElementById('enrichmentBadge');
  if (enrichEl) {
    const badgeLabel = enrichmentBadgeText(sim, { compact: true });
    enrichEl.textContent = badgeLabel;
    enrichEl.title = sim.deepeningRef || sim.enrichmentRef || enrichmentBadgeText(sim);
    enrichEl.classList.toggle('hidden', !badgeLabel);
    enrichEl.classList.toggle('is-fl', Boolean(sim.enrichmentOnly && sim.fenLisesi));
    enrichEl.classList.toggle('is-inline', Boolean(sim.enrichment && !sim.enrichmentOnly));
  }
  const supportEl = document.getElementById('supportBadge');
  if (supportEl) {
    const supportLabel = supportBadgeText(sim, { compact: true });
    supportEl.textContent = supportLabel;
    supportEl.title = sim.supportRef || supportBadgeText(sim);
    supportEl.classList.toggle('hidden', !supportLabel);
    supportEl.classList.toggle('is-inline', Boolean(sim.support && !sim.supportOnly));
  }
  announceA11y(`${curriculumLabel(sim)} ${sim.title} yüklendi`);

  const has2D = typeof sim.render2D === 'function';
  const has3D = simSupports3D(sim) && canUse3D();
  const defaultMode = (sim.mode === '3d' && has3D) ? '3d' : (has2D ? '2d' : '3d');

  if (dom.viewModeSwitch) {
    dom.viewModeSwitch.classList.toggle('hidden', !(has2D && has3D));
  }
  applyViewMode(sim, viewMode || defaultMode);

  buildScreenTabsUI(sim);
  buildControlsUI(sim);
  if (appState.smartboardMode) syncPresentationPrompt();
  if (taskModeEnabled()) showTaskPanel();
  dom.controlsList.parentElement.scrollTop = 0;
  syncPoePill();
  renderLegend(sim);
  if (dom.safetySignsHud) {
    renderSafetySigns(dom.safetySignsHud, sim, { compact: true, tooltipPlacement: 'top' });
  }
  renderInquiryModal(sim);
  renderDataTable();
  appState._catalogRendered = false;
  syncBookmarkUI();
  photogates.resetMeasurements();
  const forwardTrack = ['FİZ.10.1.1', 'FİZ.10.1.2', 'FİZ.10.1.3', 'FİZ.11.1.3'].includes(sim.code);
  photogates.gateAx = forwardTrack ? 3 : -1.6;
  photogates.gateBx = forwardTrack ? 9 : 1.6;
  appState.observerFrame = 'ground';
  appState.ghostGraph = null;
  appState.microViewActive = false;
  syncGhostGraphUI();
  syncMicroViewUI(sim);
  syncLayerModes(sim);
  updateMetricsAndPlot();
  timeline.reset(appState.simState, appState.visibleMetrics, 0);
  syncInstrumentHudUI();
  syncObserverFrameUI(sim, appState.simState, appState.visibleMetrics);
  syncTimelineUI();
  classroomSessionModal?.refreshFromActiveSim?.();
  syncStageLayout(true);
  // Give long controls priority on entry. An explicit graph choice survives reset.
  const params = dom.controlsList.parentElement;
  if (!resetControls && !dom.controlCard.classList.contains('is-graph-collapsed') &&
      params.clientHeight && params.scrollHeight > params.clientHeight + 2) {
    setGraphCollapsed(true);
  }
}

function syncLayerModes(sim) {
  const target = sim || appState.activeSim;
  lab2D.showRayDecomp = Boolean(lab2D.showFBD && isOpticsSim(target));
  lab2D.fbdAxisAngleRad = lab2D.showFBD ? resolveInclineAngleRad(target, appState.simState) : 0;
  vp3D.showFBD = lab2D.showFBD;
  if (dom.btnToggleFBD) {
    const title = isOpticsSim(target)
      ? 'Işın Ayrıştırma (Gerçek / Sanal Uzantı) [F]'
      : 'Kuvvet Şeması ve Bileşenler [F]';
    dom.btnToggleFBD.title = title;
  }
}

function syncInstrumentHudUI() {
  const gateSupported = typeof appState.activeSim?.photogateX === 'function';
  if (!gateSupported) photogates.active = false;
  const anyActive = Boolean(appState.sensorProbe.active || photogates.active);
  if (dom.instrumentHud) {
    dom.instrumentHud.classList.toggle('hidden', !anyActive);
    dom.instrumentHud.querySelectorAll('[data-inst-mode]').forEach((btn) => {
      const m = btn.dataset.instMode;
      if (m === 'photogate') btn.disabled = !gateSupported;
      const on = (m === 'probe' && appState.sensorProbe.active) || (m === 'photogate' && photogates.active);
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
  }
  if (dom.btnResetPhotogates) {
    dom.btnResetPhotogates.classList.toggle('hidden', !photogates.active);
  }
  if (dom.btnTogglePhotogate) {
    dom.btnTogglePhotogate.disabled = !gateSupported;
    dom.btnTogglePhotogate.title = gateSupported ? 'İlk cismin yatay geçiş süresi ve ortalama sürati' : 'Bu deneyde yatay geçiş ölçümü yok';
    dom.btnTogglePhotogate.classList.toggle('active', photogates.active);
    dom.btnTogglePhotogate.setAttribute('aria-pressed', String(photogates.active));
  }
}

function syncEnergyHud(sim, state, items) {
  const data = computeEnergyBreakdown(sim, state, items);
  appState.energyAvailable = Boolean(data.available);
  if (dom.btnToggleEnergy) {
    dom.btnToggleEnergy.disabled = false;
    dom.btnToggleEnergy.setAttribute('aria-disabled', String(!data.available));
    dom.btnToggleEnergy.classList.toggle('active', appState.energyHudOpen && data.available);
    dom.btnToggleEnergy.setAttribute('aria-pressed', String(appState.energyHudOpen && data.available));
    dom.btnToggleEnergy.classList.toggle('is-unavailable', !data.available);
    dom.btnToggleEnergy.style.opacity = data.available ? '' : '0.52';
  }
  if (!dom.energyHud || !dom.energyBarsWrap || !dom.energyTotalReadout) return;
  const visible = Boolean(appState.energyHudOpen && data.available);
  dom.energyHud.classList.toggle('hidden', !visible);
  if (!visible) return;
  if (dom.telemetryHud) {
    const tRect = dom.telemetryHud.getBoundingClientRect();
    if (tRect.bottom > 0) dom.energyHud.style.top = `${Math.round(tRect.bottom + 8)}px`;
  }

  const fmtJ = (v) => (v >= 1000 ? `${(v / 1000).toFixed(2)} kJ` : `${v.toFixed(1)} J`);
  dom.energyTotalReadout.innerHTML = formatMathHTML(`E_top = ${fmtJ(data.total)}`);
  const cols = [
    { key: 'ek', label: 'E_k', color: '#10b981', val: data.ek },
    { key: 'ep', label: 'E_p', color: '#38bdf8', val: data.ep },
    { key: 'eSpring', label: 'E_yay', color: '#8b5cf6', val: data.eSpring },
    { key: 'eHeat', label: 'E_ısı', color: '#f59e0b', val: data.eHeat },
    { key: 'eElec', label: 'E_el', color: '#f43f5e', val: data.eElec }
  ].filter((c) => c.val > 0.001 || c.key === 'ek' || c.key === 'ep');

  if (dom.energyBarsWrap.childElementCount !== cols.length || dom.energyBarsWrap.dataset.keys !== cols.map(c => c.key).join('|')) {
    dom.energyBarsWrap.dataset.keys = cols.map(c => c.key).join('|');
    dom.energyBarsWrap.innerHTML = cols.map((c) => `
      <div class="energy-bar-col" data-ebar="${c.key}">
        <div class="energy-bar-track">
          <div class="energy-bar-fill" style="background:${c.color}"></div>
        </div>
        <span class="energy-bar-lbl">${formatMathHTML(c.label)}</span>
        <span class="energy-bar-num">0 J</span>
      </div>
    `).join('');
  }

  for (const c of cols) {
    const col = dom.energyBarsWrap.querySelector(`[data-ebar="${c.key}"]`);
    if (!col) continue;
    const pct = Math.max(0, Math.min(100, data.total ? (c.val / data.total) * 100 : 0));
    col.querySelector('.energy-bar-fill').style.height = `${pct.toFixed(1)}%`;
    col.querySelector('.energy-bar-num').textContent = fmtJ(c.val);
  }
}

function syncObserverFrameUI(sim, state, items) {
  const frame = computeObserverFrame(appState.observerFrame, appState.observerVx, sim, state, items);
  lab2D.frameOffsetWorld = { x: frame.dx, y: frame.dy };
  vp3D.setReferenceFrameOffset?.(frame.dx, frame.dy);
  if (dom.observerFrameSelect && dom.observerFrameSelect.value !== appState.observerFrame) {
    dom.observerFrameSelect.value = appState.observerFrame;
  }
  if (!dom.frameHud) return;
  const active = appState.observerFrame !== 'ground';
  dom.frameHud.classList.toggle('hidden', !active);
  if (!active) return;
  if (dom.frameHudLabel) dom.frameHudLabel.textContent = `Gözlemci: ${frame.label}`;
  if (dom.frameCustomWrap) dom.frameCustomWrap.classList.toggle('hidden', appState.observerFrame !== 'custom');
  if (dom.frameCustomVal) dom.frameCustomVal.textContent = `${Number(appState.observerVx).toFixed(1).replace('.', ',')} m/s`;
}

function renderStopwatchLap() {
  if (!dom.stopwatchLap) return;
  dom.stopwatchLap.textContent = appState.swLapDuration === null
    ? '' : `Δt = ${appState.swLapDuration.toFixed(2).replace('.', ',')} s`;
}

function seekTimelineTo(idx) {
  const sim = appState.activeSim;
  if (!sim || !timeline.frames.length) return;
  setPlayState(false, false);
  const previousScreen = appState.simState.activeScreen;
  const frame = timeline.seek(idx, appState.simState);
  if (!frame) return;
  if (previousScreen !== appState.simState.activeScreen) {
    refreshScreenUI(sim);
  }
  appState.swElapsed = frame.swElapsed;
  appState.swLastLap = frame.swLastLap;
  appState.swLapDuration = frame.swLapDuration;
  renderStopwatchLap();
  if (dom.stopwatchDisplay) {
    dom.stopwatchDisplay.textContent = `${appState.swElapsed.toFixed(2).replace('.', ',').padStart(5, '0')} s`;
  }
  // Recorded state already contains the integrated model. A control change restarts it.
  photogates.resetMeasurements();
  syncControlsFromState(true);
  requestRender(2);
  syncTimelineUI();
}

function syncTimelineUI() {
  const count = timeline.frames.length;
  const evtCount = timeline.events.length;
  if (dom.timelineEventBadge) {
    dom.timelineEventBadge.textContent = String(evtCount);
    dom.timelineEventBadge.classList.toggle('hidden', evtCount === 0);
  }
  if (dom.btnToggleTimeline) {
    dom.btnToggleTimeline.classList.toggle('active', appState.timelineOpen);
    dom.btnToggleTimeline.setAttribute('aria-pressed', String(appState.timelineOpen));
  }
  document.body.classList.toggle('timeline-open', Boolean(appState.timelineOpen));
  if (!dom.timelineBar) return;
  dom.timelineBar.classList.toggle('hidden', !appState.timelineOpen);
  if (!appState.timelineOpen) return;

  const maxIdx = Math.max(0, count - 1);
  if (dom.timelineSlider) {
    dom.timelineSlider.max = String(maxIdx);
    dom.timelineSlider.value = String(timeline.cursor);
  }
  const curFrame = timeline.frames[timeline.cursor];
  const lastFrame = timeline.frames[maxIdx];
  if (dom.timelineTimeLabel) {
    const ct = (curFrame?.t || 0).toFixed(2).replace('.', ',');
    const tt = (lastFrame?.t || 0).toFixed(2).replace('.', ',');
    dom.timelineTimeLabel.textContent = `${ct} / ${tt} s`;
  }
  if (dom.btnStepBack) dom.btnStepBack.disabled = timeline.cursor <= 0;

  const key = `${count}|${evtCount}`;
  if (dom.timelineEvents && key !== _timelineSyncKey) {
    _timelineSyncKey = key;
    dom.timelineEvents.innerHTML = '';
    if (maxIdx > 0) {
      for (const ev of timeline.events) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'timeline-event-dot';
        dot.style.left = `${(ev.idx / maxIdx) * 100}%`;
        dot.style.background = ev.color;
        dot.title = `${ev.t.toFixed(2)} s · ${ev.label}`;
        dot.addEventListener('click', () => seekTimelineTo(ev.idx));
        dom.timelineEvents.appendChild(dot);
      }
    }
  }
  if (dom.timelineEventChip) {
    const nextEvt = timeline.events.find((e) => e.idx > timeline.cursor) || timeline.events[0];
    if (nextEvt) {
      dom.timelineEventChip.classList.remove('hidden');
      dom.timelineEventChip.textContent = `${nextEvt.label} (${nextEvt.t.toFixed(1)}s)`;
      dom.timelineEventChip.dataset.targetIdx = String(nextEvt.idx);
    } else {
      dom.timelineEventChip.classList.add('hidden');
    }
  }
}

function applyViewMode(sim, mode) {
  if (!sim) return Promise.resolve(false);
  const has2D = typeof sim.render2D === 'function';
  const has3D = simSupports3D(sim) && canUse3D();
  let requestedMode = '2d';
  if (mode === 'split' && has2D && has3D) requestedMode = 'split';
  else if (mode === '3d' && has3D) requestedMode = '3d';
  else if (!has2D && has3D) requestedMode = '3d';

  const needs3D = requestedMode === '3d' || requestedMode === 'split';
  let pending3DPromise = null;
  let targetMode = requestedMode;
  if (needs3D && !syncInitExperimentViewportIfLoaded()) {
    const reqSeq = ++viewport3DRequestSeq;
    targetMode = has2D ? '2d' : '3d';
    if (dom.viewport3D) dom.viewport3D.setAttribute('aria-busy', 'true');
    pending3DPromise = ensureExperimentViewport().then((ok) => {
      dom.viewport3D?.removeAttribute('aria-busy');
      if (reqSeq !== viewport3DRequestSeq || appState.activeSim !== sim) return false;
      if (ok && vp3D.simRoot) {
        applyViewMode(sim, requestedMode);
        return true;
      }
      if (dom.viewModeSwitch) {
        dom.viewModeSwitch.classList.toggle('hidden', !(has2D && simSupports3D(sim) && canUse3D()));
      }
      showToast?.('3B görünüm yüklenemedi. 2B görünümde devam ediliyor.');
      return false;
    });
  } else {
    viewport3DRequestSeq += 1;
    dom.viewport3D?.removeAttribute('aria-busy');
  }
  appState.viewMode = targetMode;
  document.body.dataset.viewMode = targetMode;
  syncTelemetryControls(usingCompactViewport);
  const zoomTitle = {
    '2d': 'Yakınlaştırmayı sıfırla',
    '3d': '3B kamera açısını sıfırla',
    split: '2B ve 3B görünümünü sıfırla'
  }[targetMode];
  if (targetMode === '2d') {
    dom.btnResetZoom.textContent = `${Math.round(lab2D.zoom * 100)}%`;
  } else {
    dom.btnResetZoom.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>';
  }
  dom.btnResetZoom.title = zoomTitle;
  dom.btnResetZoom.setAttribute('aria-label', targetMode === '2d'
    ? `${dom.btnResetZoom.textContent} · ${zoomTitle}` : zoomTitle);

  const is2DVisible = targetMode === '2d' || targetMode === 'split';
  const is3DVisible = targetMode === '3d' || targetMode === 'split';
  const stageRoot = document.getElementById('stageRoot');
  if (stageRoot) stageRoot.classList.toggle('split-view', targetMode === 'split');

  dom.canvas2D.classList.toggle('active', is2DVisible);
  dom.viewport3D.classList.toggle('active', is3DVisible);
  dom.canvas2D.setAttribute('aria-label', `2B şema · ${sim.title}`);
  dom.viewport3D.setAttribute('aria-label', `3B düzenek · ${sim.title}`);

  if (dom.viewModeBtns) {
    dom.viewModeBtns.forEach((btn) => {
      const act = btn.dataset.view === targetMode;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-pressed', String(act));
    });
  }

  if (!is3DVisible) vp3D.onHandleHover?.(null);
  if (rigState && rigState !== appState.simState) {
    vp3D.clear();
    appState.ctx3D = null;
    rigState = null;
  }
  if (is3DVisible && vp3D.simRoot && !rigState) {
    appState.ctx3D = sim.setup3D?.(vp3D, appState.simState) || {};
    vp3D.mountBenchControls3D?.(sim, appState.simState);
    rigState = appState.simState;
  }
  probe3DCtrl?.refresh?.();
  syncStageLayout(true);
  requestRender(2);
  return pending3DPromise || Promise.resolve(targetMode === requestedMode);
}

function normalizeMetricItems(m) {
  if (Array.isArray(m.metrics) && m.metrics.length > 0) {
    return m.metrics.map((it) => ({
      label: String(it.label ?? ''),
      value: String(it.value ?? '—'),
      energyKind: it.energyKind,
      joules: it.joules,
      unit: String(it.unit ?? '')
    }));
  }
  if (Array.isArray(m.headers) && Array.isArray(m.row) && m.headers.length > 0) {
    return m.headers.map((h, i) => ({
      label: String(h ?? ''),
      value: String(m.row[i] ?? '—'),
      unit: ''
    }));
  }
  return [];
}

function syncTelemetryControls(compact) {
  const button = dom.btnToggleTelemetry;
  const hud = dom.telemetryHud;
  const hasAdditional = dom.metricsAdditional.childElementCount > 0;
  const expanded = compact
    ? hasAdditional && hud.classList.contains('show-all-metrics')
    : !hud.classList.contains('collapsed');
  button.disabled = compact && !hasAdditional;
  button.setAttribute('aria-controls', compact ? dom.metricsAdditional.id : dom.metricsGrid.id);
  button.setAttribute('aria-expanded', String(expanded));
  const canFocusMetrics = compact ? expanded : appState.viewMode !== 'split';
  dom.metricsGrid.tabIndex = canFocusMetrics ? 0 : -1;
  button.querySelector('.telemetry-title').textContent = compact && hasAdditional
    ? (expanded ? 'Daha az göster' : 'Tüm ölçümler')
    : 'Ölçümler';
  button.title = compact && hasAdditional
    ? (expanded ? 'Temel ölçümleri göster [T]' : 'Tüm ölçümleri göster [T]')
    : 'Ölçümleri aç veya kapat [T]';
}

function updateMetricsAndPlot(m, forceTimeSample = false) {
  const sim = appState.activeSim;
  if (!sim || typeof sim.measure !== 'function') return;
  m ??= sim.measure(appState.simState);
  if (useMeasurementGroup(m)) {
    renderDataTable(m);
  }
  const items = normalizeMetricItems(m);
  appState.visibleMetrics = items;
  probe3DCtrl?.refresh?.();

  // Retain measurement elements when their labels are unchanged.
  const schemaKey = `${sim.code}::${items.map((it) => it.label).join('|')}`;
  if (schemaKey !== appState.telemetrySchemaKey) {
    dom.metricsSummary.replaceChildren();
    dom.metricsAdditional.replaceChildren();
    dom.metricsGrid.scrollLeft = 0;
    dom.metricsGrid.scrollTop = 0;
    dom.telemetryHud.classList.remove('show-all-metrics');
    const activeScr = appState.simState ? appState.simState.activeScreen : null;
    const activeLegend = (sim.legend || []).filter((lg) => visibleOnScreen(activeScr, lg.screen));
    const normWords = (txt) => String(txt || '')
      .toLocaleLowerCase('tr-TR')
      .replace(/[^a-zçğıöşü0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4);
    const resolveMetricColor = (it) => {
      if (it.color) return it.color;
      if (!activeLegend.length) return '';
      const words = normWords(it.label);
      for (const lg of activeLegend) {
        if (!lg.color) continue;
        const lgText = String(lg.label || '').toLocaleLowerCase('tr-TR');
        if (words.some((w) => lgText.includes(w))) return lg.color;
      }
      return '';
    };
    appState.telemetryNodes = items.map((it, index) => {
      const box = document.createElement('div');
      box.className = 'metric-box';
      box.dataset.metricTone = String(index % 6);
      const matchedColor = resolveMetricColor(it);
      if (matchedColor) box.style.setProperty('--metric-accent', matchedColor);

      const lbl = document.createElement('span');
      lbl.className = 'metric-lbl';
      lbl.innerHTML = formatMathHTML(it.label);

      const val = document.createElement('strong');
      val.className = 'metric-val';
      const number = document.createElement('span');
      number.className = 'metric-number';
      const unit = document.createElement('span');
      unit.className = 'metric-unit';
      val.append(number, ' ', unit);

      box.appendChild(lbl);
      box.appendChild(val);
      (index < 2 ? dom.metricsSummary : dom.metricsAdditional).appendChild(box);
      return { number, unit, lastKey: null };
    });
    appState.telemetrySchemaKey = schemaKey;
    syncTelemetryControls(usingCompactViewport);
  }

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const node = appState.telemetryNodes[i];
    if (!node) continue;
    const trDisplayVal = typeof it.value === 'string'
      ? it.value.replace(/(\d)\.(\d)/g, '$1,$2')
      : (typeof it.value === 'number' && Number.isFinite(it.value) ? controlNumber.format(it.value) : it.value);
    const valKey = `${trDisplayVal}\u0000${it.unit}`;
    if (valKey !== node.lastKey) {
      node.number.innerHTML = formatMathHTML(trDisplayVal);
      node.unit.innerHTML = formatMathHTML(it.unit);
      node.unit.hidden = !it.unit;
      node.lastKey = valKey;
    }
  }

  const hasPlot = Boolean(m.plot);
  if (dom.graphEmpty.hidden !== hasPlot) {
    dom.graphEmpty.hidden = hasPlot;
    dom.scopeCanvas.closest('.graph-frame').hidden = !hasPlot;
    document.getElementById('graphValues').hidden = !hasPlot;
    const modeSelector = dom.graphEmpty.parentElement.querySelector('.graph-mode-seg');
    modeSelector.hidden = !hasPlot;
    if (dom.btnGhostGraph) dom.btnGhostGraph.hidden = !hasPlot;
    document.getElementById('btnPresentationGraph').textContent = hasPlot ? 'Grafiği büyüt' : 'Veri tablosu';
    document.getElementById('simGraphHeading').textContent = hasPlot ? 'Canlı grafik' : 'Veri tablosu';
    document.getElementById('graphButtonLabel').textContent = hasPlot ? 'Grafik' : 'Veriler';
  }
  if (m.plot) {
    const y = Number.isFinite(m.plot.point?.y) ? m.plot.point.y : NaN;
    const tNow = appState.simState.simT ?? appState.simState.tLocal ?? appState.simState.t ?? 0;
    let last = appState.timeSeries.at(-1);
    if (last && tNow < last.t) {
      appState.timeSeries = [];
      last = null;
    }
    const shouldSample = !last || (tNow === last.t
      ? !Object.is(last.y, y)
      : forceTimeSample || !appState.playing || tNow - last.t >= 0.04 ||
        Number.isFinite(y) !== Number.isFinite(last.y));
    if (shouldSample) {
      appState.timeSeries.push({ t: tNow, y });
      if (appState.timeSeries.length > 260) appState.timeSeries.shift();
    }
    renderMeasurementGraph(dom.scopeCanvas, m.plot, appState.theme);
  } else if (dom.scopeCanvas) {
    dom.scopeCanvas.getContext('2d')?.clearRect(0, 0, dom.scopeCanvas.width, dom.scopeCanvas.height);
  }
  requestRender(1);
  syncEnergyHud(sim, appState.simState, items);
  syncObserverFrameUI(sim, appState.simState, items);
  syncTimelineUI();
  audioEngine.update(sim, appState.simState, m, appState.playing);
  labAudioFx.syncSimulationAudio(sim, appState.simState, appState.playing);
  return m;
}

function getGraphIdentity() {
  return `${appState.activeSim?.code ?? ''}:${appState.simState?.activeScreen ?? ''}`;
}

function syncGhostGraphUI() {
  if (!dom.btnGhostGraph) return;
  const active = Boolean(
    appState.ghostGraph &&
    appState.ghostGraph.identity === getGraphIdentity() &&
    appState.ghostGraph.mode === appState.graphMode
  );
  dom.btnGhostGraph.classList.toggle('active', active);
  dom.btnGhostGraph.setAttribute('aria-pressed', String(active));
  dom.btnGhostGraph.textContent = active ? 'Temizle' : 'Sabitle';
  dom.btnGhostGraph.title = active
    ? 'Sabitlenen hayalet grafiği temizle'
    : 'Mevcut eğriyi arka plana sabitle (Hayalet Grafik)';
}

function captureGhostCurve() {
  const sim = appState.activeSim;
  if (!sim || typeof sim.measure !== 'function') return false;
  const m = sim.measure(appState.simState);
  if (!m || !m.plot) return false;
  const identity = getGraphIdentity();
  if (appState.graphMode === 'time') {
    if (appState.timeSeries.length < 2) return false;
    appState.ghostGraph = {
      identity,
      mode: 'time',
      points: appState.timeSeries.map((p) => ({ x: p.t, y: p.y }))
    };
    return true;
  }
  const p = m.plot;
  if (typeof p.curveFn !== 'function') return false;
  const points = [];
  const steps = 110;
  const xMin = Number(p.xMin ?? 0);
  const xMax = Number(p.xMax ?? 10);
  let finiteCount = 0;
  for (let i = 0; i <= steps; i++) {
    const x = xMin + ((xMax - xMin) * i) / steps;
    const y = p.curveFn(x);
    if (Number.isFinite(y)) {
      points.push({ x, y });
      finiteCount += 1;
    } else {
      points.push(null);
    }
  }
  if (finiteCount < 2) return false;
  appState.ghostGraph = {
    identity,
    mode: 'model',
    points
  };
  return true;
}

function syncMicroViewUI(sim) {
  if (!dom.btnToggleMicroView) return;
  const supported = Boolean(sim && supportsMicroView(getTopicCategory(sim)));
  dom.btnToggleMicroView.hidden = !supported;
  const active = Boolean(supported && appState.microViewActive);
  dom.btnToggleMicroView.classList.toggle('active', active);
  dom.btnToggleMicroView.setAttribute('aria-pressed', String(active));
}

function renderMeasurementGraph(canvas, plot, theme, dimensions = {}) {
  const interactive = canvas === dom.scopeCanvas;
  const identity = interactive ? getGraphIdentity() : null;
  const ghost = interactive && appState.ghostGraph && appState.ghostGraph.identity === identity && appState.ghostGraph.mode === appState.graphMode
    ? appState.ghostGraph
    : null;
  const options = {
    interactive,
    identity,
    presentation: interactive && appState.smartboardMode,
    finish: interactive && !appState.highContrast ? lab2D.exhibitStyle : null,
    ghost,
    ...dimensions
  };
  if (appState.graphMode === 'time') {
    drawTimeSeriesOscilloscope(canvas, appState.timeSeries, plot.timeLabel || plot.yLabel || 'Değişken', theme, options);
  } else {
    drawOscilloscope(canvas, plot, theme, appState.recordedPlotPts, {
      ...options,
      fit: appState.recordedFit
    });
  }
}

function getExperimentReportData() {
  const { activeSim: sim, simState: state, viewMode } = appState;
  if (!sim) return null;
  const measurement = updateMetricsAndPlot(undefined, true);
  if (!measurement) return null;
  const stageImg = captureStageDataUrl();
  let scopeImg = '';
  if (measurement.plot) {
    const graph = document.createElement('canvas');
    renderMeasurementGraph(graph, measurement.plot, 'daylight', { width: 640, height: 352, dpr: 2 });
    scopeImg = graph.toDataURL('image/png');
  }
  return {
    sim, stageImg, scopeImg,
    pollSnap: classroomSessionModal?.getPollSnapshot(),
    modeLabel: { '2d': '2B', '3d': '3B', split: '2B+3B' }[viewMode],
    screenLabel: sim.screens?.find(screen => screen.id === state.activeScreen)?.label,
    time: state.simT ?? state.tLocal ?? state.t,
    graphLabel: appState.graphMode === 'time' ? 'Zaman grafiği' : 'Model grafiği',
    graphTitle: appState.graphMode === 'time' ? (measurement.plot?.timeLabel || measurement.plot?.yLabel) : measurement.plot?.title,
    metrics: appState.visibleMetrics,
    headers: measurement.headers || [],
    rows: appState.recordedRows
  };
}

function stepPhysics(dt) {
  const sim = appState.activeSim;
  if (!sim) return;
  const effDt = Math.min(0.05, dt) * appState.speed;
  let advanced = 0;
  if (photogates.active && photogates.prevT === null) photogates.step(sim, appState.simState);
  const steps = Math.max(1, Math.ceil(effDt * 60));
  const subDt = effDt / steps;
  const snapEventActive = Boolean(eventSnapCtrl && eventSnapCtrl.getMode?.() !== 'off');
  const snapshotPrimitives = (st) => {
    const out = {};
    for (const k in st) {
      const v = st[k];
      if (typeof v === 'number' || typeof v === 'boolean') out[k] = v;
    }
    return out;
  };
  let pausedBySnap = false;
  steppingPhysics = true;
  try {
    for (let i = 0; i < steps; i++) {
      const prevSnap = snapEventActive ? snapshotPrimitives(appState.simState) : null;
      advanced += subDt;
      if (appState.swRunning) appState.swElapsed += subDt;
      appState.simState.t += subDt;
      sim.update?.(appState.simState, subDt);
      photogates.step(sim, appState.simState, subDt);
      if (snapEventActive && eventSnapCtrl) {
        const mNow = typeof sim.measure === 'function' ? sim.measure(appState.simState) : null;
        const hit = eventSnapCtrl.checkStep(sim, appState.simState, prevSnap, mNow);
        if (hit && !appState.playing) {
          pausedBySnap = true;
          break;
        }
      }
      if (appState.simState.finished) break;
    }
  } finally {
    steppingPhysics = false;
  }
  timeline.capture(appState.simState, appState.visibleMetrics, appState.swElapsed,
    Boolean(appState.simState.finished || pausedBySnap), appState.swLastLap, appState.swLapDuration);
  if (pausedBySnap) {
    refreshFrameMeasurements();
  } else if (appState.simState.finished && appState.playing) {
    setPlayState(false, false);
    refreshFrameMeasurements();
    ekinFizCompanion?.observe('finish');
  }
  return advanced;
}

function animationLoop(ts) {
  const dt = appState.lastFrameTime ? (ts - appState.lastFrameTime) / 1000 : 0.016;
  appState.lastFrameTime = ts;

  const homeOpen = dom.homeView && !dom.homeView.classList.contains('hidden');
  const sim = appState.activeSim;
  if (!sim || homeOpen || (!appState.playing && appState.renderDirtyFrames <= 0)) {
    appState._loopRunning = false;
    return;
  }

  if (appState.renderDirtyFrames > 0) {
    appState.renderDirtyFrames -= 1;
  }

  try {
    const frameDuration = steppedFrameDuration + (appState.playing ? stepPhysics(dt) : 0);
    steppedFrameDuration = 0;
    // Pointer input can displace water while physics is paused. Redraw through
    // the end of the brief stream, including the first frame without it.
    if (appState.simState?.dragPourUntil > performance.now()) requestRender(1);
    renderExperimentFrame(sim, frameDuration);

    // Throttle DOM telemetry, stopwatch & oscilloscope updates to ~14Hz (70ms) during playback.
    if (appState.playing && (!appState._lastScopeTs || ts - appState._lastScopeTs >= 70)) {
      appState._lastScopeTs = ts;
      refreshFrameMeasurements();
    }
  } catch (err) {
    console.error('Animation loop error:', err);
    appState.playing = false;
  }

  if (appState.playing || appState.renderDirtyFrames > 0) {
    requestAnimationFrame(animationLoop);
  } else {
    appState._loopRunning = false;
  }
}

function refreshFrameMeasurements() {
  if (appState.swRunning && dom.stopwatchDisplay) {
    dom.stopwatchDisplay.textContent = `${appState.swElapsed.toFixed(2).replace('.', ',').padStart(5, '0')} s`;
  }
  updateMetricsAndPlot(undefined, !appState.playing);
}

function renderExperimentFrame(sim, dt = 0) {
  syncLayerModes(sim);
  const frame = computeObserverFrame(appState.observerFrame, appState.observerVx, sim, appState.simState, appState.visibleMetrics);
  lab2D.frameOffsetWorld = { x: frame.dx, y: frame.dy };
  vp3D.setReferenceFrameOffset?.(frame.dx, frame.dy);

  const show2D = appState.viewMode === '2d' || appState.viewMode === 'split';
  const show3D = appState.viewMode === '3d' || appState.viewMode === 'split';

  if (show3D && vp3D.simRoot) {
    if (typeof sim.update3D === 'function') {
      sim.update3D(vp3D, appState.ctx3D, appState.simState, dt);
    } else if (typeof sim.render3D === 'function') {
      sim.render3D(vp3D, appState.simState, appState.ctx3D, dt);
    }
    vp3D.syncBenchControls3D?.(appState.simState);
    vp3D.render();
  }
  if (show2D) {
    lab2D.exhibitHighContrast = document.documentElement.dataset.a11yContrast === 'more';
    lab2D.beginFrame();
    try {
      if (typeof sim.render2D === 'function') {
        sim.render2D(lab2D, appState.simState);
      }
      if (appState.sensorProbe.active) {
        const probeReading = computeProbeReading(sim, appState.simState, appState.visibleMetrics, appState.sensorProbe.wx, appState.sensorProbe.wy);
        drawVirtualSensorProbe(lab2D, appState.sensorProbe, probeReading);
      }
      if (photogates.active) {
        drawPhotogates2D(lab2D, photogates);
      }
      if (appState.microViewActive && supportsMicroView(getTopicCategory(sim))) {
        drawMicroscopicOverlay2D(lab2D, sim, appState.simState, getTopicCategory(sim));
      }
    } finally {
      lab2D.endFrame();
    }
  }
}

function captureStageDataUrl() {
  const sim = appState.activeSim;
  if (!sim) return '';
  try {
    renderExperimentFrame(sim, steppedFrameDuration);
    steppedFrameDuration = 0;
    const canvas2D = dom.canvas2D;
    const canvas3D = vp3D.renderer?.domElement;
    if (appState.viewMode !== '2d') vp3D.render?.();
    if (appState.viewMode === '3d') return canvas3D?.toDataURL('image/png') || '';
    if (appState.viewMode !== 'split' || !canvas3D) return canvas2D.toDataURL('image/png');

    const rect2D = canvas2D.getBoundingClientRect();
    const rect3D = dom.viewport3D.getBoundingClientRect();
    const ratio = canvas2D.width / rect2D.width;
    const x3D = Math.round((rect3D.left - rect2D.left) * ratio);
    const y3D = Math.round((rect3D.top - rect2D.top) * ratio);
    const width3D = Math.round(rect3D.width * ratio);
    const height3D = Math.round(rect3D.height * ratio);
    const out = document.createElement('canvas');
    out.width = Math.max(canvas2D.width, x3D + width3D);
    out.height = Math.max(canvas2D.height, y3D + height3D);
    const ctx = out.getContext('2d');
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg-canvas').trim() || '#090d16';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas2D, 0, 0);
    vp3D.render?.();
    ctx.drawImage(canvas3D, x3D, y3D, width3D, height3D);
    return out.toDataURL('image/png');
  } catch (_) {
    return '';
  }
}

const stageBottomBars = [
  document.querySelector('.transport-bar'),
  dom.stageTouchControls,
  document.getElementById('stopwatchHud')
];
const sceneToolGroup = document.getElementById('stageToolRail') || document.querySelector('.stage-tool-rail, .topbar-tool-group');
const sceneToolHome = sceneToolGroup?.parentElement || document.body;
const compactSceneTools = document.getElementById('compactSceneTools');
const compactTransportTools = document.getElementById('compactTransportTools');
const transportBar = stageBottomBars[0];
const transportActions = [
  ['speedControlWrap', 'btnRecordPoint'],
  ['btnExportReport', 'legendDock'],
  ['btnToggleTimeline', 'legendDock'],
  ['btnRelatedExperiments', 'relatedSlot']
].map(([action, before]) => [document.getElementById(action), document.getElementById(before)]);

function syncCompactTools(width, height) {
  const mobileScene = width <= 900;
  const zoomCap = document.getElementById('stageZoomCapsule');
  if (sceneToolGroup && compactSceneTools) {
    if (mobileScene) {
      if (compactSceneTools.hidden) compactSceneTools.hidden = false;
      if (sceneToolGroup.parentElement !== compactSceneTools) {
        compactSceneTools.append(sceneToolGroup);
      }
      if (zoomCap && zoomCap.parentElement !== sceneToolHome) {
        sceneToolHome.append(zoomCap);
      }
    } else {
      if (!compactSceneTools.hidden) compactSceneTools.hidden = true;
      if (sceneToolGroup.parentElement !== sceneToolHome) {
        if (zoomCap && zoomCap.parentElement === sceneToolHome) {
          sceneToolHome.insertBefore(sceneToolGroup, zoomCap);
        } else {
          sceneToolHome.append(sceneToolGroup);
        }
      }
      if (zoomCap && zoomCap.parentElement !== sceneToolHome) {
        sceneToolHome.append(zoomCap);
      }
    }
  }
  const mobileTransport = width <= 900;
  if (compactTransportTools.hidden === !mobileTransport) return;
  compactTransportTools.hidden = !mobileTransport;
  for (const [action, before] of transportActions) {
    if (mobileTransport) compactTransportTools.append(action);
    else if (before.id === 'relatedSlot') before.append(action);
    else transportBar.insertBefore(action, before);
  }
}

let usingCompactViewport = null;
let usingShortViewport = false;
let geometryKey = '';

function setGraphCollapsed(collapsed) {
  dom.controlCard.classList.toggle('is-graph-collapsed', collapsed);
  window.dispatchEvent(new CustomEvent('tymm:graph-collapse', { detail: { collapsed } }));
}

function setInspectorTab(tab = 'all') {
  const card = dom.controlCard;
  card.dataset.inspectorTab = tab;
  card.querySelectorAll('[data-inspector-tab]').forEach(btn => {
    const selected = btn.dataset.inspectorTab === tab;
    btn.classList.toggle('active', selected);
    btn.setAttribute('aria-selected', String(selected));
  });
  card.querySelector('.inspector-scroll').scrollTop = 0;
  if (tab === 'graph' && card.classList.contains('is-graph-collapsed')) {
    setGraphCollapsed(false);
  }
}

function setInspectorGraphOnly(on) {
  dom.controlCard.classList.toggle('graph-only', on);
  document.getElementById('btnGraphParameters').hidden = !on;
  document.getElementById('inspectorPaneLabel').textContent = on ? 'Grafik' : 'Ayarlar';
  const label = on ? 'Ayarlar · Deney değişkenlerini göster' : 'Ayarlar · Deney değişkenlerini aç veya kapat';
  dom.btnReopenControls.setAttribute('aria-label', label);
  dom.btnReopenControls.title = label;
  dom.controlCard.setAttribute('aria-label', on ? 'Canlı deney grafiği' : 'Deney ayarları ve grafik');
}

function setInspectorOpen(open) {
  dom.controlCard.classList.toggle('collapsed', !open);
  dom.controlCard.inert = !open;
  dom.btnReopenControls.classList.toggle('active', open);
  dom.btnReopenControls.setAttribute('aria-expanded', String(open));
}

let _stageSettleRaf = 0;
let _stageSettleTimer = 0;
function syncStageLayout(force = false) {
  if (force) {
    geometryKey = '';
    if (vp3D) vp3D._resizeKey = null;
  }
  handleResize();
  if (_stageSettleRaf) cancelAnimationFrame(_stageSettleRaf);
  _stageSettleRaf = requestAnimationFrame(() => {
    _stageSettleRaf = 0;
    handleResize();
    requestRender(2);
  });
  if (_stageSettleTimer) clearTimeout(_stageSettleTimer);
  _stageSettleTimer = setTimeout(() => {
    _stageSettleTimer = 0;
    handleResize();
    requestRender(2);
  }, 180);
}

function handleResize() {
  const stage = document.getElementById('stageRoot');
  const vv = window.visualViewport;
  const vpW = Math.round(vv?.width || window.innerWidth || 960);
  const vpH = Math.round(vv?.height || window.innerHeight || 600);
  const docStyle = document.documentElement.style;
  const nextAppVh = `${vpH}px`;
  if (docStyle.getPropertyValue('--app-vh') !== nextAppVh) {
    docStyle.setProperty('--app-vh', nextAppVh);
  }
  const w = Math.max(1, Math.round(stage?.clientWidth || vpW));
  const h = Math.max(1, Math.round(stage?.clientHeight || vpH));
  const compact = w <= 900;
  // Keep the canvas insets aligned with the landscape sheet in zirve-workspace.css.
  const sideSheet = compact && w >= 460 && h <= 600 && w > h;
  const bottomInspector = compact && !sideSheet;
  syncCompactTools(w, h);
  if (usingCompactViewport !== compact) {
    setInspectorGraphOnly(false);
    if (usingCompactViewport !== null) setInspectorTab('all');
    setInspectorOpen(!compact);
    usingCompactViewport = compact;
    syncTelemetryControls(compact);
  }
  if (!compact && h <= 520 && !usingShortViewport) {
    dom.telemetryHud.classList.add('collapsed');
    syncTelemetryControls(compact);
  }
  usingShortViewport = h <= 520;

  const focus = document.body.classList.contains('focus-mode');
  const inspectorOpen = !focus && !dom.controlCard.classList.contains('collapsed');
  const ctrlCount = appState.activeSim?.controls?.length || 0;
  document.body.classList.toggle('inspector-closed', !inspectorOpen);
  document.body.classList.toggle('compact-inspector', h <= 820 || ctrlCount >= 5 || compact);

  const visibleBox = (el) => el?.offsetHeight ? el.getBoundingClientRect() : null;
  const topbar = visibleBox(document.querySelector('.app-topbar'));
  const shell = document.body.style;
  const topbarAtTop = Boolean(topbar && topbar.top < h * 0.35);
  const headerHeight = topbarAtTop ? `${Math.ceil(topbar.bottom)}px` : '0px';
  const transportBox = visibleBox(transportBar);
  const transportAtBottom = Boolean(transportBox && transportBox.top > h * 0.55);
  const transportTop = transportAtBottom ? transportBox.top : h;
  const inspectorEndInset = `${Math.ceil(h - transportTop + 6)}px`;
  if (shell.getPropertyValue('--live-header-height') !== headerHeight) {
    shell.setProperty('--live-header-height', headerHeight);
  }
  if (shell.getPropertyValue('--live-inspector-end') !== inspectorEndInset) {
    shell.setProperty('--live-inspector-end', inspectorEndInset);
  }
  const tabs = visibleBox(dom.simScreenTabs);
  const tabsLimit = tabs ? `${Math.ceil(tabs.bottom + 4)}px` : '';
  if (shell.getPropertyValue('--live-tabs-bottom') !== tabsLimit) {
    shell.setProperty('--live-tabs-bottom', tabsLimit);
  }
  if (appState.activeSim) {
    const title = `Deney listesini aç · ${appState.activeSim.title}`;
    if (dom.btnOpenCatalog.title !== title) dom.btnOpenCatalog.title = title;
  }
  const telemetryBox = focus ? null : visibleBox(dom.telemetryHud);
  const stripTop = Math.ceil((tabs && tabs.top < h * 0.35 ? tabs.bottom : 0) || (topbarAtTop ? topbar.bottom : 0) || 42);
  const nextStripTop = `${stripTop}px`;
  if (shell.getPropertyValue('--live-strip-top') !== nextStripTop) {
    shell.setProperty('--live-strip-top', nextStripTop);
  }

  const telemetrySafeBottom = telemetryBox
    ? Math.min(telemetryBox.bottom, stripTop + (compact ? 64 : 74))
    : 0;
  const stageTopPx = Math.ceil(Math.max(
    topbar?.bottom || 0,
    tabs?.bottom || 0,
    telemetrySafeBottom
  ));
  const nextStageTop = `${stageTopPx}px`;
  if (shell.getPropertyValue('--live-stage-top') !== nextStageTop) {
    shell.setProperty('--live-stage-top', nextStageTop);
  }
  const top = stageTopPx + (compact ? 4 : 2);
  const barsTop = stageBottomBars.reduce((topmost, el) => {
    if (focus && el === dom.stageTouchControls) return topmost;
    return Math.min(topmost, visibleBox(el)?.top ?? h);
  }, h);
  const inspector = visibleBox(dom.controlCard);
  const bottom = Math.ceil(h - Math.min(barsTop, inspectorOpen && bottomInspector && inspector
    ? h - (dom.controlCard.offsetHeight + parseFloat(getComputedStyle(dom.controlCard).bottom))
    : h) + (compact ? 4 : 2));
  const floatingRail = (!compact && sceneToolGroup && !transportBar?.contains(sceneToolGroup))
    ? visibleBox(sceneToolGroup)
    : null;
  const left = focus ? 4 : (floatingRail ? Math.ceil(floatingRail.right + 2) : (compact ? 4 : 2));
  const right = inspectorOpen && !bottomInspector
    ? dom.controlCard.offsetWidth + (sideSheet ? parseFloat(getComputedStyle(dom.controlCard).right) + 6 : 2)
    : (compact ? 4 : 2);
  const split = appState.viewMode === 'split';
  let pane2D = { x: 0, y: 0, width: w, height: h };
  let pane3D = pane2D;
  let insets = { top, bottom, left, right };
  if (split) {
    const stacked = w <= 768 && h > w;
    const gap = w <= 900 ? 6 : 6;
    const width = Math.max(2, w - left - right);
    const height = Math.max(2, h - top - bottom);
    const firstWidth = stacked ? width : Math.max(1, Math.floor((width - gap) / 2));
    const firstHeight = stacked ? Math.max(1, Math.floor((height - gap) / 2)) : height;
    pane2D = { x: left, y: top, width: firstWidth, height: firstHeight };
    pane3D = {
      x: left + (stacked ? 0 : firstWidth + gap),
      y: top + (stacked ? firstHeight + gap : 0),
      width: stacked ? width : Math.max(1, width - firstWidth - gap),
      height: stacked ? Math.max(1, height - firstHeight - gap) : height
    };
    insets = { top: h <= 520 ? 22 : 24, bottom: 4, left: 4, right: 4 };
  }
  const nextKey = [w, h, split, ...Object.values(pane2D), ...Object.values(pane3D),
    top, bottom, left, right, window.devicePixelRatio].join('|');

  if (nextKey !== geometryKey) {
    geometryKey = nextKey;
    if (split) {
      for (const [name, pane] of [['2d', pane2D], ['3d', pane3D]]) {
        for (const [key, value] of Object.entries(pane)) {
          stage.style.setProperty(`--pane-${name}-${key}`, `${value}px`);
        }
      }
      const probe = document.getElementById('probe3DHud');
      probe.style.setProperty('--probe-left', `${pane3D.x + 8}px`);
      probe.style.setProperty('--probe-bottom', `${h - pane3D.y - pane3D.height + 8}px`);
      probe.style.setProperty('--probe-width', `${Math.max(1, pane3D.width - 16)}px`);
    }
    const bufferChanged = lab2D.resize(pane2D.width, pane2D.height);
    lab2D.insets = insets;
    if (w !== annotationLayer.width || h !== annotationLayer.height) annotationLayer.resize(w, h);
    requestRender(2);
  }
  if (appState.viewMode !== '2d' && vp3D.resize(pane3D.width, pane3D.height, insets)) requestRender(2);
}

const dialogOpeners = new Map();

function dialogControls(dialog) {
  return [...dialog.querySelectorAll('button, input, select, textarea, a[href], summary, [tabindex]')]
    .filter(element => element.tabIndex >= 0 && !element.disabled && element.getClientRects().length > 0
      && getComputedStyle(element).visibility === 'visible');
}

function showStudioDialog(dialog, preferredFocus) {
  if (!dialogOpeners.has(dialog)) {
    const opener = document.activeElement;
    dialogOpeners.set(dialog, opener?.closest('details.sim-menu')?.querySelector('summary') ?? opener);
  }
  dialog.classList.remove('hidden');
  (preferredFocus ?? dialogControls(dialog)[0])?.focus();
}

function hideStudioDialog(dialog) {
  const opener = dialogOpeners.get(dialog);
  dialogOpeners.delete(dialog);
  dialog.classList.add('hidden');
  if (opener?.getClientRects().length) opener.focus();
}

function renderBookReflection(book) {
  const section = document.getElementById('bookReflection');
  const sim = appState.activeSim;
  const [record, previous] = book.records.filter((r) =>
    r.source === 'lab' && r.simCode === sim?.code && r.schema === appState.measurementKey);
  const headers = record?.headers;
  const last = record?.row;
  const prior = previous?.row;
  const pair = compareReadings(headers, prior, last);
  section.hidden = !pair;
  if (section.hidden) {
    const input = document.getElementById('bookObservation');
    input.value = '';
    input.onchange = input.oninput = null;
    return;
  }
  document.getElementById('bookQuestion').textContent = zirveGuides[sim.code]?.prompt || sim.title;
  document.getElementById('bookCompare').textContent = 'Son iki ölçümün · ' + pair;
  const input = document.getElementById('bookObservation');
  const status = document.getElementById('bookObservationStatus');
  if (input.value !== (record.reflection || '')) input.value = record.reflection || '';
  status.textContent = '';
  input.oninput = () => {
    status.textContent = book.annotate(record, input.value) ? 'Defterim güncellendi' : 'Not bu oturumda saklandı. Yedek için JSON indir.';
  };
  input.onchange = () => renderBookList(document.getElementById('bookEntries'),
    document.getElementById('bookCurrent').checked ? sim.code : null);
}

function renderSharedBook() {
  const book=measurementBook();
  renderBookReflection(book);
  const root=document.getElementById('sharedBook');
  if(book.pending.size)root.open=true;
  const filter=document.getElementById('bookCurrent').checked;
  const list=document.getElementById('bookEntries');
  const count=renderBookList(list,filter?appState.activeSim?.code:null);
  document.getElementById('bookCount').textContent=' · '+count;
  document.getElementById('bookRetry').hidden=!book.pending.size;
  document.getElementById('bookCSV').disabled=!book.records.length;
  document.getElementById('bookJSON').disabled=!book.records.length && !Object.keys(book.notes).length;
  document.getElementById('bookStatus').textContent=book.pending.size?
    'Cihaza kaydedilemedi. Sayfayı kapatmadan yedek indir.':
    'Son '+book.limit+' ölçüm saklanır. CSV ve JSON tüm defteri içerir. Temizle yalnızca aşağıdaki deney tablosunu siler.';
}
function activateInquiryTab(tab) {
  if (tab === 'data') renderSharedBook();
  dom.modalTabs.forEach(item => {
    const active = tab === item.dataset.tab;
    item.classList.toggle('active', active);
    item.setAttribute('aria-selected', String(active));
    item.tabIndex = active ? 0 : -1;
  });
  dom.modalPanes.forEach(pane => pane.classList.toggle('active', pane.id === `tab-${tab}`));
}

function openInquiryModal(tab) {
  if (tab) activateInquiryTab(tab);
  else renderSharedBook();
  showStudioDialog(dom.inquiryModal);
}

let sharedDialogSim = null;

function closeQrModal() {
  hideStudioDialog(dom.qrShareModal);
  sharedDialogSim = null;
}

function refreshQrModal() {
  const sim = sharedDialogSim;
  if (!sim) return;
  const active = sim === appState.activeSim;
  const url = encodeSimURL(sim, active ? appState.simState : {}, {
    includeParams: active && dom.qrOptParams.checked,
    viewMode: active ? appState.viewMode : undefined,
    poe: dom.qrOptPoe.checked
  });
  const reachable = /^https?:$/.test(location.protocol)
    && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const fits = new TextEncoder().encode(url).length <= MAX_QR_BYTES;
  const hint = document.getElementById('qrShareHint');
  if (!reachable) {
    hint.textContent = 'Bu oturum yalnız bu cihazdan açılır. Sınıf bağlantısı için macOS’ta Fizik-Stüdyo.command, Pardus’ta tymm-fizik-laboratuvari veya Fizik-Studyo-Pardus.sh dosyasını --lan seçeneğiyle başlatın.';
  } else if (!fits) {
    hint.textContent = 'Bağlantı karekod için uzun. Ayarları kaldırın veya bağlantıyı kopyalayın.';
  } else {
    hint.textContent = 'Aynı bağlantıya erişebilen öğrenciler karekodu okutarak deneyi açabilir.';
  }
  dom.qrSimCode.textContent = curriculumLabel(sim);
  document.getElementById('qrExperimentTitle').innerHTML = formatMathHTML(sim.title);
  dom.qrSvgWrap.innerHTML = reachable && fits ? renderQRCodeSVG(url) : '';
  dom.qrUrlInput.value = url;
}

function openShareDialog(sim) {
  if (!sim) return;
  sharedDialogSim = sim;
  dom.qrOptParams.disabled = sim !== appState.activeSim;
  refreshQrModal();
  showStudioDialog(dom.qrShareModal);
}

function renderCatalogRecentStrip() {
  const strip = document.getElementById('catalogRecentStrip');
  if (!strip) return;
  const visited = loadVisitedSims().slice(-5).reverse();
  const sims = visited.map((c) => ALL_SIMS.find((s) => s.code === c)).filter(Boolean);
  if (!sims.length) {
    strip.hidden = true;
    strip.innerHTML = '';
    return;
  }
  strip.hidden = false;
  strip.innerHTML = `<span class="catalog-recent-lbl">Son:</span>` + sims.map((s) =>
    `<button type="button" class="catalog-recent-chip" data-recent-sim="${escapeHTML(s.code)}" title="${escapeHTML(s.title)}">${escapeHTML(s.title)}</button>`
  ).join('');
}

function switchWorkspaceExperiment(next, related = false) {
  const showcase = ensureHomeShowcase10();
  if (!showcase?.switchExperiment || !appState.activeSim) return false;
  const button = related ? document.getElementById('btnRelatedExperiments') : dom.btnOpenCatalog;
  if (button.getAttribute('aria-expanded') === 'true') return true;
  const state = appState.simState;
  const resume = appState.playing;
  if (resume) setPlayState(false);
  button.setAttribute('aria-controls', 'zirveSwitcher');
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-expanded', 'true');
  showcase.switchExperiment(appState.activeSim.code, next?.code, related).finally(() => {
    button.setAttribute('aria-expanded', 'false');
    if (resume && appState.simState === state && dom.homeView.classList.contains('hidden')) {
      setPlayState(true);
    }
  });
  return true;
}

function openCatalog() {
  if (switchWorkspaceExperiment()) return;
  if (!appState._catalogRendered) {
    renderCatalog();
    appState._catalogRendered = true;
  }
  renderCatalogRecentStrip();
  dom.catalogBackdrop.classList.remove('hidden');
  dom.btnOpenCatalog.setAttribute('aria-expanded', 'true');
  showStudioDialog(dom.catalogDrawer, dom.catalogSearch);
}

function closeCatalog() {
  hideStudioDialog(dom.catalogDrawer);
  dom.catalogBackdrop.classList.add('hidden');
  dom.btnOpenCatalog.setAttribute('aria-expanded', 'false');
}

function navigateSim(delta) {
  const list = filteredSims();
  if (!list.length) return;
  const idx = list.findIndex((s) => s.code === (appState.activeSim && appState.activeSim.code));
  const next = idx < 0
    ? (delta < 0 ? list.at(-1) : list[0])
    : list[(idx + delta + list.length) % list.length];
  if (!switchWorkspaceExperiment(next)) selectSimulation(next);
}

function bindEvents() {
  const chooser = document.getElementById('modeChooser');
  chooser.addEventListener('keydown', event => event.stopPropagation());
  chooser.querySelector('#modeBackground').addEventListener('toggle', event => {
    if (chooser.open && event.target.open) event.target.scrollIntoView({ block: 'nearest' });
  });
  document.querySelectorAll('[data-learning]').forEach(button => {
    button.addEventListener('click', () => {
      if (button.dataset.learning === appState.learningMode && appState.activeSim) {
        appState.skipModeChoice = false;
        chooseExperimentMode(appState.activeSim);
      } else setLearningMode(button.dataset.learning);
    });
  });
  let _resizeRaf = 0;
  const scheduleLayout = () => {
    if (_resizeRaf) return;
    _resizeRaf = requestAnimationFrame(() => {
      _resizeRaf = 0;
      handleResize();
      updateMetricsAndPlot();
    });
  };
  window.addEventListener('resize', scheduleLayout);
  window.visualViewport?.addEventListener('resize', scheduleLayout);
  window.addEventListener('orientationchange', () => syncStageLayout(true));
  if (typeof ResizeObserver === 'function') {
    const resizeObserver = new ResizeObserver(scheduleLayout);
    [document.getElementById('stageRoot'), document.querySelector('.app-topbar'), dom.telemetryHud, dom.simScreenTabs, dom.legendDock, dom.controlCard,
      dom.scopeCanvas, ...stageBottomBars].filter(Boolean).forEach((el) => resizeObserver.observe(el));
  }

  if (dom.btnGoHome) {
    dom.btnGoHome.addEventListener('click', () => {
      if (history.state?.zirveSim && homeShowcaseCtrl?.enterFromCampus) {
        history.back();
        return;
      }
      stopActiveExperimentMedia();
      if (decodeSimURL() || linkedExperiment(lessonRoute(location), ALL_SIMS)) {
        if (location.protocol !== 'file:') history.replaceState(null, '', siteRoot(location.href));
      }
      openClassicCatalog();
    });
  }

  if (dom.btnOpenGuide) {
    dom.btnOpenGuide.addEventListener('click', () => {
      document.getElementById('studentToolsMenu')?.removeAttribute('open');
      if (appState.activeSim) openGuideModal(appState.activeSim, null, true);
    });
  }

  if (dom.viewModeBtns) {
    dom.viewModeBtns.forEach((btn) => {
      if (btn.dataset.view === '3d' || btn.dataset.view === 'split') {
        const warmThree = () => preloadThree();
        btn.addEventListener('pointerenter', warmThree, { once: true, passive: true });
        btn.addEventListener('focus', warmThree, { once: true, passive: true });
      }
      btn.addEventListener('click', () => {
        if (appState.activeSim) {
          applyViewMode(appState.activeSim, btn.dataset.view);
        }
      });
    });
  }

  if (dom.btnCloseGuide) {
    dom.btnCloseGuide.addEventListener('click', closeGuideModal);
  }
  if (dom.simGuideModal) {
    dom.simGuideModal.addEventListener('click', (e) => {
      if (e.target === dom.simGuideModal) closeGuideModal();
    });
  }

  dom.btnGuideEnter?.addEventListener('click', () => enterGuidedExperiment(false));
  dom.btnGuideStart?.addEventListener('click', () => enterGuidedExperiment(true));

  dom.btnOpenCatalog.addEventListener('click', openCatalog);
  dom.btnCloseCatalog.addEventListener('click', closeCatalog);
  dom.catalogBackdrop.addEventListener('click', closeCatalog);
  document.getElementById('btnResetCatalogFilter')?.addEventListener('click', resetCatalogFilters);

  const onCatSearch = debounce(() => {
    appState.searchQuery = dom.catalogSearch.value;
    renderCatalog();
  }, 120);
  dom.catalogSearch.addEventListener('input', onCatSearch);
  dom.catalogThemeFilter.addEventListener('change', () => {
    appState.themeFilter = dom.catalogThemeFilter.value;
    renderCatalog();
  });
  if (dom.catalogProgramFilter) {
    dom.catalogProgramFilter.addEventListener('change', () => {
      appState.programFilter = dom.catalogProgramFilter.value;
      renderCatalog();
    });
  }
  const btnClassroomFocus = document.getElementById('btnClassroomFocusMode');
  if (btnClassroomFocus) {
    const setClassroomMode = (on, persist = true) => {
      document.documentElement.dataset.classroomMode = on ? '1' : '0';
      btnClassroomFocus.classList.toggle('active', on);
      btnClassroomFocus.setAttribute('aria-pressed', String(on));
      if (persist) { try { localStorage.setItem('tymm_classroom_mode', on ? '1' : '0'); } catch (_) {} }
    };
    try { setClassroomMode(localStorage.getItem('tymm_classroom_mode') === '1', false); } catch (_) {}
    btnClassroomFocus.addEventListener('click', () => {
      const next = document.documentElement.dataset.classroomMode !== '1';
      setClassroomMode(next, true);
      showToast(next ? 'Odaklanmış Sınıf Modu açıldı (9–12. sınıf deneyleri)' : 'Odaklanmış Sınıf Modu kapatıldı');
    });
  }

  dom.gradePills.forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.gradeFilter = btn.dataset.grade;
      appState.themeFilter = 'all';
      syncCatalogGradeFilter();
      updateThemeDropdown();
      renderCatalog();
    });
  });

  dom.btnPrevSim?.addEventListener('click', () => navigateSim(-1));
  dom.btnNextSim?.addEventListener('click', () => navigateSim(1));

  dom.btnToggleVectors.addEventListener('click', () => {
    if (appState.viewMode === '3d') { showToast('Vektör okları 2B veya 2B+3B görünümde aktiftir'); return; }
    lab2D.showVectors = !lab2D.showVectors;
    dom.btnToggleVectors.classList.toggle('active', lab2D.showVectors);
    dom.btnToggleVectors.setAttribute('aria-pressed', String(lab2D.showVectors));
    requestRender(2);
    showToast(lab2D.showVectors ? 'Vektör okları açıldı' : 'Vektör okları gizlendi');
  });
  dom.btnToggleGrid.addEventListener('click', () => {
    if (appState.viewMode === '3d') { showToast('Koordinat ızgarası 2B veya 2B+3B görünümde aktiftir'); return; }
    lab2D.showGrid = !lab2D.showGrid;
    dom.btnToggleGrid.classList.toggle('active', lab2D.showGrid);
    dom.btnToggleGrid.setAttribute('aria-pressed', String(lab2D.showGrid));
    requestRender(2);
    showToast(lab2D.showGrid ? 'Koordinat ızgarası açıldı' : 'Koordinat ızgarası gizlendi');
  });
  dom.btnToggleLabels?.addEventListener('click', () => {
    if (appState.viewMode === '3d') { showToast('Sahne etiketleri 2B veya 2B+3B görünümde aktiftir'); return; }
    lab2D.showLabels = !lab2D.showLabels;
    dom.btnToggleLabels.classList.toggle('active', lab2D.showLabels);
    dom.btnToggleLabels.setAttribute('aria-pressed', String(lab2D.showLabels));
    requestRender(2);
    showToast(lab2D.showLabels ? 'Sahne etiketleri açıldı' : 'Sahne etiketleri gizlendi');
  });
  const syncSlowMoBtn = () => {
    const isSlow = appState.speed <= 0.25;
    dom.btnToggleSlowMo?.classList.toggle('active', isSlow);
    dom.btnToggleSlowMo?.setAttribute('aria-pressed', String(isSlow));
  };
  dom.btnToggleSlowMo?.addEventListener('click', () => {
    const nextSpeed = appState.speed <= 0.25 ? 1 : 0.25;
    appState.speed = nextSpeed;
    if (dom.splitSpeedSelect) dom.splitSpeedSelect.value = String(nextSpeed);
    syncSlowMoBtn();
    showToast(nextSpeed <= 0.25 ? 'Ağır çekim açıldı (0,25×)' : 'Normal hız (1×)');
  });
  dom.splitSpeedSelect?.addEventListener('change', syncSlowMoBtn);
  dom.btnRailStep?.addEventListener('click', () => {
    document.getElementById('btnStep')?.click();
  });
  dom.btnRailPinNote?.addEventListener('click', () => {
    const pinBtn = document.getElementById('btnTogglePinNotes');
    if (!pinBtn) return;
    pinBtn.click();
    requestAnimationFrame(() => {
      const on = pinBtn.classList.contains('active') || pinBtn.getAttribute('aria-pressed') === 'true';
      dom.btnRailPinNote?.classList.toggle('active', on);
      dom.btnRailPinNote?.setAttribute('aria-pressed', String(on));
    });
  });
  dom.btnRailSnapshot?.addEventListener('click', () => {
    dom.btnSnapshot?.click();
  });
  dom.btnToggleRuler.addEventListener('click', () => {
    if (appState.viewMode === '3d') { showToast('Metrik cetvel 2B veya 2B+3B görünümde aktiftir'); return; }
    lab2D.showRuler = !lab2D.showRuler;
    dom.btnToggleRuler.classList.toggle('active', lab2D.showRuler);
    dom.btnToggleRuler.setAttribute('aria-pressed', String(lab2D.showRuler));
    requestRender(2);
    showToast(lab2D.showRuler ? 'Metrik cetvel açıldı — sahnede sürükleyin' : 'Metrik cetvel kapatıldı');
  });
  dom.btnToggleProtractor.addEventListener('click', () => {
    if (appState.viewMode === '3d') { showToast('Açıölçer 2B veya 2B+3B görünümde aktiftir'); return; }
    lab2D.showProtractor = !lab2D.showProtractor;
    dom.btnToggleProtractor.classList.toggle('active', lab2D.showProtractor);
    dom.btnToggleProtractor.setAttribute('aria-pressed', String(lab2D.showProtractor));
    requestRender(2);
    showToast(lab2D.showProtractor ? '360° açıölçer açıldı — sahnede sürükleyin' : 'Açıölçer kapatıldı');
  });
  lab2D.onZoomChange = (z) => {
    if (appState.viewMode === '2d') {
      const percent = `${Math.round(z * 100)}%`;
      dom.btnResetZoom.textContent = percent;
      dom.btnResetZoom.setAttribute('aria-label', `${percent} · Yakınlaştırmayı sıfırla`);
    }
    requestRender(2);
  };
  const applyStageZoom = (factor) => {
    if (appState.viewMode !== '2d') vp3D.zoomBy(factor);
    if (appState.viewMode !== '3d') lab2D.zoomBy(factor);
    requestRender(3);
  };
  dom.btnZoomIn?.addEventListener('click', () => applyStageZoom(1.18));
  dom.btnZoomOut?.addEventListener('click', () => applyStageZoom(1 / 1.18));
  dom.btnResetZoom.addEventListener('click', () => {
    if (appState.viewMode !== '2d') vp3D.resetCamera();
    if (appState.viewMode !== '3d') lab2D.resetView();
    requestRender(3);
  });
  dom.btnSnapshot.addEventListener('click', () => {
    const sim = appState.activeSim;
    const dataUrl = captureStageDataUrl();
    if (dataUrl) {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${(sim ? sim.code : 'fizik_lab').replace(/[^a-zA-Z0-9._-]/g, '_')}.png`;
      a.click();
    }
  });

  // #5 Doğrudan WebM Video Kaydı, #8 9→12 Kavram Haritası
  const btnRecordVideo = document.getElementById('btnRecordVideo');
  const btnOpenConceptMap = document.getElementById('btnOpenConceptMap');
  const btnTopPrevSim = document.getElementById('btnTopPrevSim');
  const btnTopNextSim = document.getElementById('btnTopNextSim');
  btnTopPrevSim?.addEventListener('click', () => navigateSim(-1));
  btnTopNextSim?.addEventListener('click', () => navigateSim(1));
  let _videoRecorderInst = null;
  let _videoRecorderPromise = null;
  const ensureVideoRecorder = () => {
    if (_videoRecorderInst) return Promise.resolve(_videoRecorderInst);
    if (!_videoRecorderPromise) {
      _videoRecorderPromise = import('./studio_power_tools.js').then(({ createCanvasVideoRecorder }) => {
        _videoRecorderInst = createCanvasVideoRecorder({
          getActiveCanvas: () => {
            if (appState.viewMode === '3d') return dom.viewport3D?.querySelector('canvas') || dom.canvas2D;
            return dom.canvas2D;
          },
          getSimCode: () => appState.activeSim?.code || 'fizik_lab',
          buttonEl: btnRecordVideo,
          onAnnounce: (msg) => {
            announceA11y?.(msg);
            showToast(msg);
          }
        });
        return _videoRecorderInst;
      });
    }
    return _videoRecorderPromise;
  };
  videoRecorderCtrl = {
    isRecording: () => Boolean(_videoRecorderInst?.isRecording?.()),
    stop: () => _videoRecorderInst?.stop?.(),
    toggle: () => { void ensureVideoRecorder().then((c) => c.toggle()); }
  };
  const triggerRecord = () => {
    videoRecorderCtrl.toggle();
  };
  btnRecordVideo?.addEventListener('click', triggerRecord);
  const btnExpandGraph = document.getElementById('btnExpandGraph');
  const graphAnnotCanvas = document.getElementById('graphAnnotCanvas');
  const graphAnnotToolbar = document.getElementById('graphAnnotToolbar');
  const graphAnnotStrokesBySim = new Map();
  const graphAnnotState = {
    tool: 'pen', // 'pen' | 'highlighter' | 'line' | 'eraser'
    color: '#dc2626',
    width: 4.5,
    drawing: false,
    activeStroke: null
  };

  function getActiveGraphStrokes() {
    const key = appState.activeSim?.code || appState.activeSim?.id || 'default';
    if (!graphAnnotStrokesBySim.has(key)) graphAnnotStrokesBySim.set(key, []);
    return graphAnnotStrokesBySim.get(key);
  }

  function resolveAnnotColor(colorToken) {
    if (colorToken === 'auto') {
      return document.documentElement.dataset.theme === 'midnight' ? '#f8fafc' : '#111827';
    }
    return colorToken || '#dc2626';
  }

  function syncGraphAnnotCanvasLayout() {
    const frame = btnExpandGraph?.closest('.graph-frame');
    const scopeEl = document.getElementById('scopeCanvas');
    if (!frame || !scopeEl || !graphAnnotCanvas || !frame.classList.contains('is-expanded')) return;
    const fRect = frame.getBoundingClientRect();
    const sRect = scopeEl.getBoundingClientRect();
    const cssW = Math.max(1, Math.round(sRect.width));
    const cssH = Math.max(1, Math.round(sRect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    graphAnnotCanvas.style.left = `${Math.round(sRect.left - fRect.left)}px`;
    graphAnnotCanvas.style.top = `${Math.round(sRect.top - fRect.top)}px`;
    graphAnnotCanvas.style.width = `${cssW}px`;
    graphAnnotCanvas.style.height = `${cssH}px`;

    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (graphAnnotCanvas.width !== targetW || graphAnnotCanvas.height !== targetH) {
      graphAnnotCanvas.width = targetW;
      graphAnnotCanvas.height = targetH;
    }
    redrawGraphAnnotations();
  }

  function drawSingleStroke(ctx, st, W, H) {
    if (!st || !st.pts || !st.pts.length) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const isHL = st.tool === 'highlighter';
    ctx.strokeStyle = resolveAnnotColor(st.color);
    ctx.globalAlpha = isHL ? 0.34 : 0.96;
    ctx.lineWidth = isHL ? st.width * 3.4 : st.width;
    ctx.beginPath();
    const p0 = st.pts[0];
    if (st.tool === 'line' && st.pts.length >= 2) {
      const pEnd = st.pts[st.pts.length - 1];
      ctx.moveTo(p0[0] * W, p0[1] * H);
      ctx.lineTo(pEnd[0] * W, pEnd[1] * H);
      ctx.stroke();
      // Crisp endpoint dots for tangent/slope readability
      ctx.fillStyle = resolveAnnotColor(st.color);
      ctx.globalAlpha = 0.95;
      for (const ep of [p0, pEnd]) {
        ctx.beginPath();
        ctx.arc(ep[0] * W, ep[1] * H, Math.max(3, st.width * 0.75), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (st.pts.length === 1) {
      ctx.fillStyle = resolveAnnotColor(st.color);
      ctx.arc(p0[0] * W, p0[1] * H, (isHL ? st.width * 1.7 : st.width * 0.55), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.moveTo(p0[0] * W, p0[1] * H);
      for (let i = 1; i < st.pts.length - 1; i++) {
        const mx = ((st.pts[i][0] + st.pts[i + 1][0]) * 0.5) * W;
        const my = ((st.pts[i][1] + st.pts[i + 1][1]) * 0.5) * H;
        ctx.quadraticCurveTo(st.pts[i][0] * W, st.pts[i][1] * H, mx, my);
      }
      const last = st.pts[st.pts.length - 1];
      ctx.lineTo(last[0] * W, last[1] * H);
      ctx.stroke();
    }
    ctx.restore();
  }

  function redrawGraphAnnotations() {
    if (!graphAnnotCanvas) return;
    const ctx = graphAnnotCanvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = graphAnnotCanvas.width / dpr;
    const H = graphAnnotCanvas.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const strokes = getActiveGraphStrokes();
    for (const st of strokes) drawSingleStroke(ctx, st, W, H);
    if (graphAnnotState.activeStroke) drawSingleStroke(ctx, graphAnnotState.activeStroke, W, H);
  }

  function getNormPointerPos(ev) {
    const r = graphAnnotCanvas.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (ev.clientX - r.left) / Math.max(1, r.width)));
    const ny = Math.max(0, Math.min(1, (ev.clientY - r.top) / Math.max(1, r.height)));
    return [nx, ny];
  }

  function eraseStrokesNear(nx, ny) {
    const r = graphAnnotCanvas.getBoundingClientRect();
    const strokes = getActiveGraphStrokes();
    const hitR = 16;
    let removed = false;
    for (let i = strokes.length - 1; i >= 0; i--) {
      const st = strokes[i];
      const hit = st.pts.some(([px, py]) => Math.hypot((px - nx) * r.width, (py - ny) * r.height) <= hitR);
      if (hit) {
        strokes.splice(i, 1);
        removed = true;
      }
    }
    if (removed) redrawGraphAnnotations();
  }

  if (graphAnnotCanvas) {
    graphAnnotCanvas.dataset.tool = graphAnnotState.tool;
    graphAnnotCanvas.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0 && ev.pointerType === 'mouse') return;
      ev.preventDefault();
      graphAnnotCanvas.setPointerCapture?.(ev.pointerId);
      const [nx, ny] = getNormPointerPos(ev);
      graphAnnotState.drawing = true;
      if (graphAnnotState.tool === 'eraser') {
        eraseStrokesNear(nx, ny);
        return;
      }
      graphAnnotState.activeStroke = {
        tool: graphAnnotState.tool,
        color: graphAnnotState.color,
        width: graphAnnotState.width,
        pts: [[nx, ny]]
      };
      redrawGraphAnnotations();
    });

    graphAnnotCanvas.addEventListener('pointermove', (ev) => {
      if (!graphAnnotState.drawing) return;
      ev.preventDefault();
      const [nx, ny] = getNormPointerPos(ev);
      if (graphAnnotState.tool === 'eraser') {
        eraseStrokesNear(nx, ny);
        return;
      }
      if (!graphAnnotState.activeStroke) return;
      const pts = graphAnnotState.activeStroke.pts;
      if (graphAnnotState.tool === 'line') {
        if (pts.length < 2) pts.push([nx, ny]);
        else pts[1] = [nx, ny];
      } else {
        const last = pts[pts.length - 1];
        if (!last || Math.hypot(nx - last[0], ny - last[1]) > 0.0022) {
          pts.push([nx, ny]);
        }
      }
      redrawGraphAnnotations();
    });

    const finishStroke = (ev) => {
      if (!graphAnnotState.drawing) return;
      graphAnnotState.drawing = false;
      if (ev?.pointerId != null) {
        try { graphAnnotCanvas.releasePointerCapture?.(ev.pointerId); } catch (_) {}
      }
      if (graphAnnotState.activeStroke) {
        getActiveGraphStrokes().push(graphAnnotState.activeStroke);
        graphAnnotState.activeStroke = null;
        redrawGraphAnnotations();
      }
    };
    graphAnnotCanvas.addEventListener('pointerup', finishStroke);
    graphAnnotCanvas.addEventListener('pointercancel', finishStroke);
  }

  if (graphAnnotToolbar) {
    graphAnnotToolbar.querySelectorAll('[data-ga-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        graphAnnotState.tool = btn.dataset.gaTool || 'pen';
        if (graphAnnotCanvas) graphAnnotCanvas.dataset.tool = graphAnnotState.tool;
        graphAnnotToolbar.querySelectorAll('[data-ga-tool]').forEach((b) => {
          const on = b === btn;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', String(on));
        });
      });
    });
    graphAnnotToolbar.querySelectorAll('[data-ga-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        graphAnnotState.color = btn.dataset.gaColor || '#dc2626';
        graphAnnotToolbar.querySelectorAll('[data-ga-color]').forEach((b) => b.classList.toggle('active', b === btn));
        if (graphAnnotState.tool === 'eraser') {
          graphAnnotToolbar.querySelector('[data-ga-tool="pen"]')?.click();
        }
      });
    });
    graphAnnotToolbar.querySelectorAll('[data-ga-width]').forEach((btn) => {
      btn.addEventListener('click', () => {
        graphAnnotState.width = Number(btn.dataset.gaWidth) || 4.5;
        graphAnnotToolbar.querySelectorAll('[data-ga-width]').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
    document.getElementById('btnGraphAnnotUndo')?.addEventListener('click', () => {
      const strokes = getActiveGraphStrokes();
      if (strokes.length) {
        strokes.pop();
        redrawGraphAnnotations();
      }
    });
    document.getElementById('btnGraphAnnotClear')?.addEventListener('click', () => {
      const strokes = getActiveGraphStrokes();
      if (strokes.length) {
        strokes.length = 0;
        redrawGraphAnnotations();
        showToast('Grafik notları temizlendi.');
      }
    });
    document.getElementById('btnGraphAnnotSave')?.addEventListener('click', () => {
      const scopeEl = document.getElementById('scopeCanvas');
      if (!scopeEl || !graphAnnotCanvas) return;
      const out = document.createElement('canvas');
      out.width = Math.max(scopeEl.width, graphAnnotCanvas.width);
      out.height = Math.max(scopeEl.height, graphAnnotCanvas.height);
      const octx = out.getContext('2d');
      octx.fillStyle = document.documentElement.dataset.theme === 'midnight' ? '#111827' : '#FFFFFF';
      octx.fillRect(0, 0, out.width, out.height);
      octx.drawImage(scopeEl, 0, 0, out.width, out.height);
      octx.drawImage(graphAnnotCanvas, 0, 0, out.width, out.height);
      const a = document.createElement('a');
      const code = (appState.activeSim?.code || 'grafik').replace(/[^a-zA-Z0-9._-]+/g, '_');
      a.download = `${code}_notlu_grafik.png`;
      a.href = out.toDataURL('image/png');
      a.click();
      showToast('Notlu grafik PNG olarak indirildi.');
    });
  }

  window.addEventListener('resize', () => {
    const frame = btnExpandGraph?.closest('.graph-frame');
    if (frame?.classList.contains('is-expanded')) {
      requestAnimationFrame(syncGraphAnnotCanvasLayout);
    }
  });
  window.addEventListener('keydown', (ev) => {
    const frame = btnExpandGraph?.closest('.graph-frame');
    if (!frame?.classList.contains('is-expanded')) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      btnExpandGraph?.click();
    } else if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'z') {
      ev.preventDefault();
      document.getElementById('btnGraphAnnotUndo')?.click();
    }
  });

  btnExpandGraph?.addEventListener('click', () => {
    const frame = btnExpandGraph.closest('.graph-frame');
    if (!frame) return;
    const expanded = frame.classList.toggle('is-expanded');
    document.getElementById('btnPresentationGraph').textContent = expanded ? 'Grafiği küçült' : 'Grafiği büyüt';
    btnExpandGraph.setAttribute('aria-pressed', String(expanded));
    btnExpandGraph.textContent = expanded ? '✕' : '⤢';
    btnExpandGraph.title = expanded ? 'Grafiği Küçült (Esc)' : 'Grafiği Büyüt ve Kalemle Not Al';
    updateMetricsAndPlot();
    if (expanded) {
      requestAnimationFrame(() => {
        updateMetricsAndPlot();
        syncGraphAnnotCanvasLayout();
      });
    }
  });
  let _conceptMapInst = null;
  let _conceptMapPromise = null;
  const conceptMapModal = {
    open: () => {
      if (_conceptMapInst) return _conceptMapInst.open();
      if (!_conceptMapPromise) {
        _conceptMapPromise = import('./studio_power_tools.js').then(({ createConceptMapModal }) => {
          _conceptMapInst = createConceptMapModal({
            sims: ALL_SIMS,
            getActiveCode: () => appState.activeSim?.code || '',
            onSelectSim: (code) => {
              const target = ALL_SIMS.find((s) => s.code === code);
              if (target) selectSimulation(target);
            }
          });
          return _conceptMapInst;
        });
      }
      void _conceptMapPromise.then((m) => m.open());
    }
  };
  const triggerConceptMap = () => {
    document.getElementById('studentToolsMenu')?.removeAttribute('open');
    conceptMapModal.open();
  };
  btnOpenConceptMap?.addEventListener('click', triggerConceptMap);

  // #1 Mikrofon FFT & İvmeölçer/Eğim Köprüsü (Lazy-loaded)
  let _liveSensorsInst = null;
  let _liveSensorsPromise = null;
  const liveSensorsModal = {
    open: () => {
      if (_liveSensorsInst) return _liveSensorsInst.open();
      if (!_liveSensorsPromise) {
        _liveSensorsPromise = import('./live_sensors.js').then(({ createLiveSensorsModal }) => {
          _liveSensorsInst = createLiveSensorsModal({
            getActiveSim: () => appState.activeSim,
            getSimState: () => appState.simState,
            onApplyControl: (controlId, value) => {
              if (!appState.simState || !appState.activeSim) return;
              appState.simState[controlId] = value;
              if (typeof appState.activeSim.onControlChange === 'function') {
                appState.activeSim.onControlChange(appState.simState, controlId, appState.playing);
              }
              syncControlsFromState(true);
              updateMetricsAndPlot();
              requestRender(2);
            },
            onAnnounce: (msg) => {
              announceA11y?.(msg);
              showToast(msg);
            }
          });
          return _liveSensorsInst;
        });
      }
      void _liveSensorsPromise.then((m) => m.open());
    }
  };
  document.getElementById('btnOpenLiveSensors')?.addEventListener('click', () => {
    document.getElementById('studentToolsMenu')?.removeAttribute('open');
    liveSensorsModal.open();
  });

  // #2 Video Tracker Mini (Lazy-loaded)
  let _videoTrackerInst = null;
  let _videoTrackerPromise = null;
  const videoTrackerModal = {
    open: () => {
      if (_videoTrackerInst) return _videoTrackerInst.open();
      if (!_videoTrackerPromise) {
        _videoTrackerPromise = import('./video_tracker.js').then(({ createVideoTrackerModal }) => {
          _videoTrackerInst = createVideoTrackerModal({
            getActiveSim: () => appState.activeSim,
            onAnnounce: (msg) => {
              announceA11y?.(msg);
              showToast(msg);
            }
          });
          return _videoTrackerInst;
        });
      }
      void _videoTrackerPromise.then((m) => m.open());
    }
  };
  document.getElementById('btnOpenVideoTracker')?.addEventListener('click', () => {
    document.getElementById('studentToolsMenu')?.removeAttribute('open');
    videoTrackerModal.open();
  });

  // #3 Bozuk Düzeneği Tamir Et + #10 Günlük Fizik Bulmacası & Sertifika (Lazy-loaded)
  let _challengeHubInst = null;
  let _challengeHubPromise = null;
  const challengeHubModal = {
    open: (tab) => {
      if (_challengeHubInst) return _challengeHubInst.open(tab);
      if (!_challengeHubPromise) {
        _challengeHubPromise = import('./repair_challenges.js').then(({ createChallengeHubModal }) => {
          _challengeHubInst = createChallengeHubModal({
            sims: ALL_SIMS,
            getActiveSim: () => appState.activeSim,
            getSimState: () => appState.simState,
            onLoadChallenge: (sim, brokenValues) => {
              if (sim) loadSimulation(sim, brokenValues);
            },
            onAnnounce: (msg) => {
              announceA11y?.(msg);
              showToast(msg);
            }
          });
          return _challengeHubInst;
        });
      }
      void _challengeHubPromise.then((m) => m.open(tab));
    }
  };
  document.getElementById('btnOpenChallenges')?.addEventListener('click', () => {
    document.getElementById('studentToolsMenu')?.removeAttribute('open');
    challengeHubModal.open();
  });

  // #6 Doğal Ücretsiz Türkçe Sesli Deney Rehberi
  const btnToggleNarrator = document.getElementById('btnToggleNarrator');
  const btnQuickNarrator = document.getElementById('btnQuickNarrator');
  const syncNarratorUI = (nextOpen) => {
    const isOpen = typeof nextOpen === 'boolean'
      ? nextOpen
      : (typeof narratorCtrl?.isOpen === 'function' ? narratorCtrl.isOpen() : false);
    [btnToggleNarrator, btnQuickNarrator].forEach((b) => {
      b?.classList.toggle('active', isOpen);
      b?.setAttribute('aria-pressed', String(isOpen));
    });
  };
  narratorCtrl = createTurkishNarratorController({
    stageRoot: document.getElementById('stageRoot'),
    getActiveSim: () => appState.activeSim,
    getSimState: () => appState.simState,
    onStateChange: (isOpen) => syncNarratorUI(isOpen),
    onAnnounce: (msg) => {
      announceA11y?.(msg);
      showToast(msg);
    }
  });
  const toggleNarratorUI = () => {
    document.getElementById('studentToolsMenu')?.removeAttribute('open');
    narratorCtrl.toggle();
    syncNarratorUI();
  };
  btnToggleNarrator?.addEventListener('click', toggleNarratorUI);
  btnQuickNarrator?.addEventListener('click', toggleNarratorUI);

  // #8 3B AR Masaya Yerleştirme
  const btnToggleARMode = document.getElementById('btnToggleARMode');
  const syncARModeUI = (nextActive) => {
    const active = typeof nextActive === 'boolean'
      ? nextActive
      : (typeof arLabCtrl?.isActive === 'function' ? arLabCtrl.isActive() : false);
    btnToggleARMode?.classList.toggle('active', active);
    btnToggleARMode?.setAttribute('aria-pressed', String(active));
  };
  let _arLabInst = null;
  let _arLabPromise = null;
  const ensureArLab = () => {
    if (_arLabInst) return Promise.resolve(_arLabInst);
    if (!_arLabPromise) {
      _arLabPromise = import('./ar_and_classroom.js').then(({ createARLabController }) => {
        _arLabInst = createARLabController({
          stageRoot: document.getElementById('stageRoot'),
          getViewport3D: () => vp3D,
          getViewMode: () => appState.viewMode,
          onSwitchTo3D: async () => {
            if (appState.activeSim) {
              await applyViewMode(appState.activeSim, '3d');
              handleResize();
              requestRender(3);
            }
          },
          onStateChange: (active) => syncARModeUI(active),
          onAnnounce: (msg) => {
            announceA11y?.(msg);
            showToast(msg);
          }
        });
        return _arLabInst;
      });
    }
    return _arLabPromise;
  };
  arLabCtrl = {
    isActive: () => !!_arLabInst?.isActive?.(),
    toggle: async () => (await ensureArLab()).toggle(),
    stop: () => _arLabInst?.stop?.()
  };
  btnToggleARMode?.addEventListener('click', async () => {
    document.getElementById('teacherToolsMenu')?.removeAttribute('open');
    await arLabCtrl.toggle();
    syncARModeUI();
  });

  // #9 Sınıf İçi Canlı Oturum ve Dağılım Panosu (Lazy-loaded)
  let _classroomInst = null;
  let _classroomPromise = null;
  classroomSessionModal = {
    open: (role, triggerEl) => {
      if (_classroomInst) return _classroomInst.open(role, triggerEl);
      if (!_classroomPromise) {
        _classroomPromise = import('./ar_and_classroom.js').then(({ createClassroomSessionModal }) => {
          _classroomInst = createClassroomSessionModal({
            getActiveSim: () => appState.activeSim,
            onAnnounce: (msg) => {
              announceA11y?.(msg);
              showToast(msg);
            }
          });
          return _classroomInst;
        });
      }
      void _classroomPromise.then((m) => m.open(role, triggerEl));
    },
    isOpen: () => Boolean(_classroomInst?.isOpen?.()),
    refreshFromActiveSim: () => _classroomInst?.refreshFromActiveSim?.(),
    getPollSnapshot: () => _classroomInst?.getPollSnapshot?.() ?? null
  };
  document.getElementById('btnOpenClassroomPoll')?.addEventListener('click', () => {
    const teacherMenu = document.getElementById('teacherToolsMenu');
    teacherMenu?.removeAttribute('open');
    classroomSessionModal.open('teacher', teacherMenu?.querySelector('summary'));
  });

  // #4 Otomatik Parametre Süpürücü & Çözüm Adımları (Lazy-loaded)
  let _paramSweepInst = null;
  let _paramSweepPromise = null;
  paramSweepModal = {
    open: () => {
      if (_paramSweepInst) return _paramSweepInst.open();
      if (!_paramSweepPromise) {
        _paramSweepPromise = import('./formula_and_sweep.js').then(({ createParamSweepModal }) => {
          _paramSweepInst = createParamSweepModal({
            getActiveSim: () => appState.activeSim,
            getSimState: () => appState.simState,
            computeCurveFit,
            onPushRows: (points) => {
              if (!Array.isArray(points) || !points.length) return;
              const sim = appState.activeSim;
              let pushed = 0;
              for (const pt of points) {
                if (pt?.measure && Array.isArray(pt.measure.headers) && Array.isArray(pt.measure.row)) {
                  useMeasurementGroup(pt.measure);
                  appendMeasurement(pt.measure);
                  pushed += 1;
                } else if (Number.isFinite(pt?.x) && Number.isFinite(pt?.y)) {
                  appState.recordedPlotPts.push({ x: pt.x, y: pt.y });
                  pushed += 1;
                }
              }
              if (pushed > 0 && sim) {
                renderDataTable();
                updateMetricsAndPlot();
              }
            },
            onAnnounce: (msg) => {
              announceA11y?.(msg);
              showToast(msg);
            }
          });
          return _paramSweepInst;
        });
      }
      void _paramSweepPromise.then((m) => m.open());
    }
  };
  document.getElementById('btnOpenParamSweep')?.addEventListener('click', () => {
    document.getElementById('studentToolsMenu')?.removeAttribute('open');
    paramSweepModal.open();
  });

  // #3 Olay Tetikleyicili Otomatik Duraklatma / Ağır Çekim
  const btnCycleEventSnap = document.getElementById('btnCycleEventSnap');
  const eventSnapMenuLabel = document.getElementById('eventSnapMenuLabel');
  const EVENT_SNAP_LABELS = {
    off: 'Olay tetikleyici: Kapalı',
    pause_critical: 'Olay tetikleyici: Kritik Duraklat',
    slowmo_critical: 'Olay tetikleyici: Kritik Ağır Çekim'
  };
  const syncEventSnapUI = () => {
    const mode = eventSnapCtrl?.getMode?.() || 'off';
    const active = mode !== 'off';
    if (eventSnapMenuLabel) eventSnapMenuLabel.textContent = EVENT_SNAP_LABELS[mode] || EVENT_SNAP_LABELS.off;
    btnCycleEventSnap?.classList.toggle('active', active);
    btnCycleEventSnap?.setAttribute('aria-pressed', String(active));
  };
  eventSnapCtrl = createEventSnapController({
    stageRoot: document.getElementById('stageRoot'),
    onPause: () => {
      setPlayState(false, false);
      refreshFrameMeasurements();
    },
    onSetSlowMo: (scale) => {
      appState.speed = scale;
      syncSpeedUIExternal?.();
    },
    onAnnounce: (msg) => {
      announceA11y?.(msg);
      showToast(msg);
    }
  });
  const cycleEventSnapMode = () => {
    eventSnapCtrl.cycleMode();
    syncEventSnapUI();
  };
  btnCycleEventSnap?.addEventListener('click', cycleEventSnapMode);
  syncEventSnapUI();

  // #7 Sahneye Sabitlenebilir Öğretmen Notları
  const btnTogglePinNotes = document.getElementById('btnTogglePinNotes');
  const syncPinNotesUI = () => {
    const active = Boolean(pinNotesCtrl?.isAddMode?.());
    btnTogglePinNotes?.classList.toggle('active', active);
    btnTogglePinNotes?.setAttribute('aria-pressed', String(active));
  };
  pinNotesCtrl = createPinNotesController({
    stageRoot: document.getElementById('stageRoot'),
    getActiveCode: () => appState.activeSim?.code || '',
    onAnnounce: (msg) => {
      announceA11y?.(msg);
      showToast(msg);
      syncPinNotesUI();
    }
  });
  if (appState.activeSim?.code) pinNotesCtrl.setSimCode(appState.activeSim.code);
  const togglePinNotes = () => {
    document.getElementById('teacherToolsMenu')?.removeAttribute('open');
    pinNotesCtrl.toggleAddMode();
    syncPinNotesUI();
  };
  btnTogglePinNotes?.addEventListener('click', togglePinNotes);

  // #8 Cmd+K / Ctrl+K Hızlı Komut Paleti
  commandPaletteCtrl = createCommandPalette({
    sims: ALL_SIMS,
    onSelectSim: (code) => {
      const target = ALL_SIMS.find((s) => s.code === code);
      if (target) selectSimulation(target);
    },
    actions: [
      { label: 'Otomatik Parametre Süpürücü', subtitle: 'Seçilen sürgüyü 5–10 adımda tarayıp grafik ve R² çıkar', keywords: 'süpür sweep tarama regresyon grafik', run: () => paramSweepModal.open() },
      { label: 'Olay Tetikleyici Modunu Değiştir', subtitle: 'Tepe, dönüm, çarpışma veya hal değişiminde duraklat / ağır çekim', keywords: 'olay tetikleyici snap tepe ağır çekim duraklat', run: cycleEventSnapMode },
      { label: 'Sahneye Sabit Öğretmen Notu Ekle', subtitle: 'Sahne üzerine tıklayarak paylaşılabilir not pini yerleştir', keywords: 'not pin öğretmen açıklama etiket', run: togglePinNotes },
      { label: 'Türkçe Sesli Deney Rehberi', subtitle: 'Ekin / Ahmet doğal Türkçe sesli rehberi aç/kapat', keywords: 'ses sesli rehber ekin ahmet oku anlat', run: toggleNarratorUI },
      { label: '9→12 TYMM Kavram Haritası', subtitle: 'Sınıflar arası dikey kazanım ve kavram ağı', keywords: 'kavram harita tymm müfredat', run: triggerConceptMap },
      { label: 'Tamir Görevleri & Sertifika', subtitle: 'Bozuk düzeneği tamir et, günlük bulmaca ve sertifika', keywords: 'tamir görev bulmaca sertifika ödül', run: () => challengeHubModal.open() },
      { label: 'Deneyap Atölyesi', subtitle: 'Mekanik, elektrik devresi, optik ve ısı serbest deney masası', keywords: 'deneyap atölye serbest sandbox laboratuvar devre', run: () => document.getElementById('btnOpenSandbox')?.click() },
      { label: 'Mikrofon & Sensör Köprüsü', subtitle: 'Canlı mikrofon frekans spektrumu (FFT) ve eğim/ivme sensörü', keywords: 'mikrofon fft ses ivmeölçer sensör', run: () => liveSensorsModal.open() },
      { label: 'Video Hareket Analizi', subtitle: 'Gerçek deney videosu üzerinde kare kare hareket takibi', keywords: 'video tracker analiz takip kamera', run: () => videoTrackerModal.open() },
      { label: 'Canlı Sınıf Oturumu', subtitle: 'Aynı tarayıcıda sınıf tahmin ve dağılım oturumu', keywords: 'sınıf anket oturum öğretmen', run: () => classroomSessionModal.open() },
      { label: 'AR ile Masaya Yerleştir', subtitle: 'Düzeneği kamera görüntüsü üzerinde sergile', keywords: 'ar 3b kamera artırılmış gerçeklik', run: () => document.getElementById('btnToggleARMode')?.click() },
      { label: 'Video Kaydet', subtitle: 'Deney sahnesini doğrudan video olarak kaydet', keywords: 'video kayıt indir', run: triggerRecord },
      { label: 'Birim Çevirici & Boyut Analizi', subtitle: 'SI birimleri arası hızlı dönüşüm', keywords: 'birim çevirici si boyut', run: () => document.getElementById('btnOpenUnitTool')?.click() },
      { label: 'Açık / Koyu Tema Değiştir', subtitle: 'Açık ↔ Koyu renk modu arasında hızlı geçiş', keywords: 'tema koyu açık dark light renk modu', run: () => document.getElementById('btnQuickTheme')?.click() },
      { label: 'Renk Modu: Sistem', subtitle: 'Cihazın açık/koyu tercihini otomatik takip et', keywords: 'tema sistem otomatik auto renk modu', run: () => applyTheme('system', true) },
      { label: 'Renk Modu: Sepya', subtitle: 'Sıcak kâğıt tonu ile göz yormayan okuma', keywords: 'tema sepya sıcak okuma krem renk modu', run: () => applyTheme('sepia', true) },
      { label: 'Renk Modu: Projeksiyon', subtitle: 'Aydınlık sınıf ve projeksiyon için yüksek kontrast', keywords: 'tema projeksiyon tahta gün ışığı kontrast renk modu', run: () => applyTheme('projector', true) },
      { label: 'Renk Modu: Kara Tahta', subtitle: 'Koyu arduvaz yeşil zemin ve tebeşir vurgusu', keywords: 'tema kara tahta tebeşir chalkboard yeşil renk modu', run: () => applyTheme('chalkboard', true) },
      { label: 'Renk Modu: Blueprint', subtitle: 'Mühendislik teknik çizim mavi baskı yüzeyi', keywords: 'tema blueprint mavi baskı teknik çizim cad renk modu', run: () => applyTheme('blueprint', true) },
      { label: 'Renk Modu: Monokrom', subtitle: 'Yüksek kontrastlı saf siyah-beyaz odak modu', keywords: 'tema monokrom siyah beyaz odak achromatic renk modu', run: () => applyTheme('monochrome-pure', true) },
      { label: 'Yüksek Kontrast (AAA) Aç / Kapat', subtitle: 'Aktif temadan bağımsız 7:1+ kontrast ve belirgin kenarlıklar', keywords: 'yüksek kontrast aaa erişilebilirlik kenarlık contrast', run: () => document.getElementById('btnToggleHighContrast')?.click() },
      { label: 'Ders Sunumu · Akıllı Tahta', subtitle: 'Sınıf tahtası için büyük yazı ve tam ekran görünüm', keywords: 'akıllı tahta sunum tam ekran', run: () => document.getElementById('btnSmartboardMode')?.click() },
      { label: 'Odak Görünümü', subtitle: 'Panelleri gizleyip deney sahnesini büyüt', shortcut: 'Z', keywords: 'odak focus sade', run: () => dom.btnFocusMode?.click() }
    ]
  });
  const openCmdPalette = () => {
    document.getElementById('studentToolsMenu')?.removeAttribute('open');
    commandPaletteCtrl.open();
  };
  document.getElementById('btnOpenCmdPalette')?.addEventListener('click', openCmdPalette);

  const THEME_MODES = {
    system: { label: 'Sistem' },
    'okul-lab': { label: 'Açık', dark: false, meta: '#0f6b63' },
    sepia: { label: 'Sepya', dark: false, meta: '#9a3f06' },
    projector: { label: 'Projeksiyon', dark: false, meta: '#1746b3' },
    chalkboard: { label: 'Kara Tahta', dark: true, meta: '#14261e' },
    blueprint: { label: 'Blueprint', dark: true, meta: '#0b1b33' },
    'monochrome-pure': { label: 'Monokrom', dark: true, meta: '#09090b' },
    midnight: { label: 'Koyu', dark: true, meta: '#0a0f18' }
  };
  const DARK_LEGACY_THEMES = new Set([
    'midnight', 'dark', 'obsidian', 'chalkboard', 'blueprint',
    'amber-solar', 'phet-dark', 'cyber-matrix', 'tokyo-night',
    'academic-crimson', 'monochrome-pure'
  ]);
  const darkMQ = window.matchMedia?.('(prefers-color-scheme: dark)');
  const normalizeThemePref = (val) => {
    if (val && Object.hasOwn(THEME_MODES, val)) return val;
    return DARK_LEGACY_THEMES.has(val) ? 'midnight' : 'okul-lab';
  };
  const btnQuickTheme = document.getElementById('btnQuickTheme');
  const wsThemeMenu = document.getElementById('wsThemeMenu');
  const wsThemeSummary = document.getElementById('wsThemeSummary');
  const wsThemeSwatch = document.getElementById('wsThemeSwatch');
  const wsThemeLabel = document.getElementById('wsThemeLabel');
  const wsThemeOptions = wsThemeMenu ? [...wsThemeMenu.querySelectorAll('.ws-theme-opt[data-theme-mode]')] : [];

  const applyTheme = (val, persist = true) => {
    const pref = normalizeThemePref(val);
    const t = pref === 'system' ? (darkMQ?.matches ? 'midnight' : 'okul-lab') : pref;
    const meta = THEME_MODES[t] || THEME_MODES['okul-lab'];
    const prefLabel = THEME_MODES[pref]?.label || meta.label;
    const isDark = Boolean(meta.dark);
    appState.themePreference = pref;
    appState.theme = t;
    document.documentElement.classList.add('theme-switching');
    document.documentElement.setAttribute('data-theme', t);
    document.documentElement.setAttribute('data-theme-mode', pref);
    const isZirveHome = document.documentElement.dataset.zirveHome === '1' && dom.homeView && !dom.homeView.classList.contains('hidden');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isZirveHome ? HOME_THEME_COLOR : meta.meta);
    void document.documentElement.offsetHeight;
    lab2D.theme = t;
    vp3D.setTheme(t);
    homeShowcaseCtrl?.syncTheme?.(t);
    refreshThemeTokensCache();
    requestAnimationFrame(() => document.documentElement.classList.remove('theme-switching'));
    if (dom.themeSelect && dom.themeSelect.value !== pref) dom.themeSelect.value = pref;
    if (wsThemeLabel) wsThemeLabel.textContent = prefLabel;
    if (wsThemeSwatch) wsThemeSwatch.setAttribute('data-theme-mode', pref);
    if (wsThemeSummary) {
      const titleText = pref === 'system' ? `Renk modu: Sistem (${meta.label})` : `Renk modu: ${prefLabel}`;
      wsThemeSummary.title = titleText;
      wsThemeSummary.setAttribute('aria-label', titleText);
    }
    for (const opt of wsThemeOptions) {
      const active = opt.dataset.themeMode === pref;
      opt.classList.toggle('active', active);
      opt.setAttribute('aria-pressed', String(active));
    }
    if (btnQuickTheme) {
      btnQuickTheme.classList.toggle('active', isDark);
      btnQuickTheme.setAttribute('aria-pressed', String(isDark));
      btnQuickTheme.title = isDark ? 'Açık Temaya Geç' : 'Koyu Temaya Geç';
    }
    if (persist) {
      try { localStorage.setItem('tymm_theme', pref); } catch (_) {}
    }
    updateMetricsAndPlot();
    requestRender(2);
  };

  toggleThemeExternal = () => {
    const isDark = Boolean(THEME_MODES[appState.theme]?.dark);
    applyTheme(isDark ? 'okul-lab' : 'midnight', true);
  };

  if (btnQuickTheme) {
    btnQuickTheme.addEventListener('click', () => {
      toggleThemeExternal();
    });
  }
  bindFontScaleControls(document);
  window.addEventListener('tymm:fontscale', () => {
    requestRender(2);
  });

  if (wsThemeMenu) {
    wsThemeMenu.addEventListener('click', (event) => {
      const opt = event.target.closest('.ws-theme-opt[data-theme-mode]');
      if (!opt) return;
      applyTheme(opt.dataset.themeMode, true);
    });
  }

  if (dom.themeSelect) {
    dom.themeSelect.addEventListener('change', () => applyTheme(dom.themeSelect.value, true));
  }
  try {
    const savedTheme = localStorage.getItem('tymm_theme');
    applyTheme(savedTheme || 'system', false);
    darkMQ?.addEventListener?.('change', () => {
      if (appState.themePreference === 'system') {
        applyTheme('system', false);
      }
    });
  } catch (_) {}

  dom.btnFocusMode.addEventListener('click', () => {
    const on = document.body.classList.toggle('focus-mode');
    dom.btnFocusMode.classList.toggle('active', on);
    dom.btnFocusMode.setAttribute('aria-pressed', String(on));
    handleResize();
  });

  if (dom.btnToggleTelemetry && dom.telemetryHud) {
    dom.btnToggleTelemetry.addEventListener('click', () => {
      dom.telemetryHud.classList.toggle(usingCompactViewport ? 'show-all-metrics' : 'collapsed');
      dom.metricsGrid.scrollTop = 0;
      syncTelemetryControls(usingCompactViewport);
      handleResize();
      if (appState.energyHudOpen) syncEnergyHud(appState.activeSim, appState.simState, appState.visibleMetrics);
    });
  }

  const inspectorViewTabs = document.getElementById('inspectorViewTabs');
  inspectorViewTabs?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-inspector-tab]');
    if (!btn) return;
    setInspectorGraphOnly(false);
    setInspectorTab(btn.dataset.inspectorTab || 'all');
    handleResize();
    if (btn.dataset.inspectorTab !== 'controls') updateMetricsAndPlot();
  });

  document.getElementById('btnGraphParameters').addEventListener('click', () => {
    setInspectorGraphOnly(false);
    setInspectorTab('all');
    dom.btnReopenControls.focus();
    handleResize();
  });
  dom.btnToggleControls.addEventListener('click', () => {
    setInspectorGraphOnly(false);
    setInspectorOpen(false);
    dom.btnReopenControls.focus();
    handleResize();
  });
  dom.btnReopenControls.addEventListener('click', () => {
    const showParameters = dom.controlCard.classList.contains('graph-only') || dom.controlCard.classList.contains('collapsed');
    setInspectorGraphOnly(false);
    if (showParameters && dom.controlCard.dataset.inspectorTab === 'graph') setInspectorTab('all');
    setInspectorOpen(showParameters);
    handleResize();
  });

  dom.btnPlayPause.addEventListener('click', () => {
    if (!appState.playing && appState.simState?.finished && appState.activeSim) {
      const sim = appState.activeSim;
      const saved = {};
      (sim.controls || []).forEach((c) => { saved[c.id] = appState.simState[c.id]; });
      appState.simState.t = 0;
      appState.simState.finished = false;
      if (typeof sim.init === 'function') {
        sim.init(appState.simState);
        Object.assign(appState.simState, saved);
      }
      if (typeof sim.onControlChange === 'function') sim.onControlChange(appState.simState, 'replay', true);
      photogates?.resetMeasurements?.();
      timeline?.reset?.(appState.simState, appState.visibleMetrics, 0);
      syncControlsFromState();
      if (appState.simState.finished) {
        requestRender(2);
        return;
      }
    }
    setPlayState(!appState.playing);
    ekinFizCompanion?.observe(appState.playing ? 'start' : 'pause', {
      question: zirveGuides[appState.activeSim?.code]?.prompt, metrics: appState.visibleMetrics
    });
  });
  dom.btnStep.addEventListener('click', () => {
    setPlayState(false, false);
    steppedFrameDuration += stepPhysics(1 / 30) || 0;
    refreshFrameMeasurements();
  });
  dom.btnReset.addEventListener('click', () => {
    if (appState.activeSim) {
      const { activeScreen } = appState.simState;
      loadSimulation(appState.activeSim, { activeScreen }, appState.viewMode, true);
      ekinFizCompanion?.observe('reset');
    }
  });

  const syncSpeedUI = () => {
    if (dom.splitSpeedSelect) dom.splitSpeedSelect.value = String(appState.speed);
  };
  syncSpeedUI();
  syncSpeedUIExternal = syncSpeedUI;
  if (dom.splitSpeedSelect) {
    dom.splitSpeedSelect.addEventListener('change', () => {
      appState.speed = Number(dom.splitSpeedSelect.value);
      syncSpeedUI();
      ekinFizCompanion?.observe('speed', {speed: appState.speed});
    });
  }

  document.getElementById('btnRelatedExperiments').addEventListener('click', () => {
    document.getElementById('experimentToolsMenu').open = false;
    if (!switchWorkspaceExperiment(null, true)) openCatalog();
  });
  const openMeasurementTable = () => openInquiryModal('data');
  document.getElementById('btnOpenMeasurementTable').addEventListener('click', openMeasurementTable);
  document.getElementById('btnTelemetryData').addEventListener('click', openMeasurementTable);
  document.getElementById('graphValues').addEventListener('toggle', () => updateMetricsAndPlot());
  document.getElementById('graphSampleIndex').addEventListener('input', () => updateMetricsAndPlot());
  document.getElementById('btnOpenGraph').addEventListener('click', () => {
    if (!dom.graphEmpty.hidden) {
      openMeasurementTable();
      return;
    }
    if (document.body.classList.contains('focus-mode')) dom.btnFocusMode.click();
    const graphOnly = window.matchMedia('(max-width: 900px)').matches;
    setInspectorGraphOnly(graphOnly);
    setInspectorOpen(true);
    // Desktop has no tab strip. Keep its controls reachable when opening the plot.
    setInspectorTab('all');
    setGraphCollapsed(false);
    handleResize();
    updateMetricsAndPlot();
    const heading = document.getElementById('simGraphHeading');
    const scroll = dom.controlCard.querySelector('.inspector-scroll');
    requestAnimationFrame(() => {
      if (heading && scroll) {
        const offset = heading.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
        scroll.scrollTop = graphOnly ? 0 : scroll.scrollTop + offset - 8;
        heading.focus({preventScroll:true});
      }
    });
  });

  const simMenus = [...document.querySelectorAll('.sim-menu')];
  for (const menu of simMenus) {
    const summary = menu.querySelector('summary');
    summary.addEventListener('click', () => {
      for (const other of simMenus) {
        if (other !== menu) other.open = false;
      }
    });
    menu.addEventListener('click', event => {
      if (!event.target.closest('.sim-menu-panel button')) return;
      if (event.target.closest('.tb-font-ctrl')) return;
      const hadFocus = menu.contains(document.activeElement);
      menu.open = false;
      if (hadFocus) summary.focus();
    });
  }
  const dismissInactiveMenus = event => {
    for (const menu of simMenus) {
      if (!menu.contains(event.target)) menu.open = false;
    }
  };
  document.addEventListener('pointerdown', dismissInactiveMenus);
  document.addEventListener('focusin', dismissInactiveMenus);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const menu = simMenus.find(item => item.open);
    if (!menu) return;
    event.preventDefault();
    event.stopPropagation();
    menu.open = false;
    menu.querySelector('summary').focus();
  });

  document.getElementById('bookCurrent').onchange=renderSharedBook;
  document.getElementById('bookJSON').onclick=()=>measurementBook().download('json');
  document.getElementById('bookCSV').onclick=()=>measurementBook().download('csv');
  document.getElementById('bookRetry').onclick=()=>{measurementBook().retry();renderSharedBook();};
  dom.btnRecordPoint.addEventListener('click', recordCurrentMeasurement);
  dom.btnModalAutoSweep.addEventListener('click', autoSweepMeasurements);
  dom.btnExportCSV.addEventListener('click', exportCSV);
  dom.btnClearData.addEventListener('click', () => {
    const m = appState.activeSim?.measure(appState.simState);
    if (!m) return;
    useMeasurementGroup(m);
    measurementBook().clear(appState.measurementKey);
    ekinFizCompanion?.dismissReactions();
    appState.recordedRows.length = 0;
    socraticMissionsCtrl?.clearMissionEvidence();
    const result = dom.controlsList.querySelector('.mission-result');
    if (result && !socraticMissionsCtrl?.missionFor(appState.activeSim.code)?.earned) result.textContent = '';
    appState.recordedPlotPts.length = 0;
    renderDataTable(m);
    updateMetricsAndPlot(m);
  });

  dom.btnOpenInquiry.addEventListener('click', () => openInquiryModal());
  dom.btnCloseInquiry.addEventListener('click', () => hideStudioDialog(dom.inquiryModal));
  dom.inquiryModal.addEventListener('click', e => {
    if (e.target === dom.inquiryModal) hideStudioDialog(dom.inquiryModal);
  });

  [...dom.modalTabs].forEach((tab, index, tabs) => {
    tab.addEventListener('click', () => activateInquiryTab(tab.dataset.tab));
    tab.addEventListener('keydown', e => {
      const next = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      activateInquiryTab(tabs[next].dataset.tab);
      tabs[next].focus();
    });
  });

  // Category B: Graph Mode Switcher (Model vs Rolling Time-Series)
  dom.gmodeBtns.forEach((b) => {
    b.addEventListener('click', () => {
      dom.gmodeBtns.forEach((x) => {
        x.classList.remove('active');
        x.setAttribute('aria-pressed', 'false');
      });
      b.classList.add('active');
      b.setAttribute('aria-pressed', 'true');
      appState.graphMode = b.dataset.gmode || 'model';
      syncGhostGraphUI();
      updateMetricsAndPlot();
    });
  });

  document.getElementById('catalogRecentStrip')?.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-recent-sim]');
    if (!chip) return;
    const sim = ALL_SIMS.find((s) => s.code === chip.dataset.recentSim);
    if (sim) {
      closeCatalog();
      selectSimulation(sim);
    }
  });

  dom.catalogDrawer?.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const items = [...(dom.catalogList?.querySelectorAll('button') || [])].filter((el) => !el.hidden);
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement);
    e.preventDefault();
    if (e.key === 'ArrowDown') {
      (items[idx + 1] || items[0]).focus();
    } else {
      (items[idx - 1] || items[items.length - 1]).focus();
    }
  });

  document.getElementById('btnExportGraphPng')?.addEventListener('click', () => {
    const annotSave = document.getElementById('btnGraphAnnotSave');
    if (annotSave) {
      annotSave.click();
      return;
    }
    const scope = document.getElementById('scopeCanvas');
    if (!scope) return;
    const a = document.createElement('a');
    a.href = scope.toDataURL('image/png');
    a.download = `${(appState.activeSim?.code || 'fizik-grafik').replace(/[^a-zA-Z0-9._-]/g, '_')}.png`;
    a.click();
    showToast('Canlı grafik PNG olarak indirildi');
  });

  dom.btnGhostGraph?.addEventListener('click', () => {
    const isSameActive = Boolean(
      appState.ghostGraph &&
      appState.ghostGraph.identity === getGraphIdentity() &&
      appState.ghostGraph.mode === appState.graphMode
    );
    if (isSameActive) {
      appState.ghostGraph = null;
      showToast('Hayalet grafik temizlendi');
    } else if (captureGhostCurve()) {
      showToast('Mevcut eğri arka plana sabitlendi — parametreleri değiştirip karşılaştırın');
    } else {
      showToast('Sabitlenecek yeterli grafik verisi henüz yok');
    }
    syncGhostGraphUI();
    updateMetricsAndPlot();
  });

  // Category B: Interactive Simulation-Synced Stopwatch
  if (dom.btnToggleStopwatch && dom.stopwatchHud) {
    dom.btnToggleStopwatch.addEventListener('click', () => {
      const hidden = dom.stopwatchHud.classList.toggle('hidden');
      dom.btnToggleStopwatch.classList.toggle('active', !hidden);
      dom.btnToggleStopwatch.setAttribute('aria-pressed', String(!hidden));
    });
  }
  if (dom.btnSwStartStop) {
    dom.btnSwStartStop.addEventListener('click', () => {
      appState.swRunning = !appState.swRunning;
      dom.btnSwStartStop.textContent = appState.swRunning ? 'Durdur' : 'Başlat';
    });
  }
  if (dom.btnSwLap) {
    dom.btnSwLap.addEventListener('click', () => {
      appState.swLapDuration = Math.max(0, appState.swElapsed - appState.swLastLap);
      appState.swLastLap = appState.swElapsed;
      renderStopwatchLap();
    });
  }
  if (dom.btnSwReset) {
    dom.btnSwReset.addEventListener('click', () => {
      appState.swRunning = false;
      appState.swElapsed = 0;
      appState.swLastLap = 0;
      if (dom.btnSwStartStop) dom.btnSwStartStop.textContent = 'Başlat';
      if (dom.stopwatchDisplay) dom.stopwatchDisplay.textContent = '00,00 s';
      appState.swLapDuration = null;
      renderStopwatchLap();
    });
  }

  // Category C: Smartboard Freehand Annotation Pen
  const setDrawMode = (on) => {
    annotationLayer.setActive(on);
    if (dom.drawToolbar) dom.drawToolbar.classList.toggle('hidden', !on);
    for (const button of [dom.btnToggleDraw, document.getElementById('btnPresentationDraw')]) {
      button?.classList.toggle('active', on);
      button?.setAttribute('aria-pressed', String(on));
    }
  };
  if (dom.btnToggleDraw) {
    dom.btnToggleDraw.addEventListener('click', () => setDrawMode(!annotationLayer.active));
  }
  document.getElementById('btnPresentationDraw').addEventListener('click', () => setDrawMode(!annotationLayer.active));
  if (dom.btnDrawClose) {
    dom.btnDrawClose.addEventListener('click', () => setDrawMode(false));
  }
  if (dom.btnDrawUndo) {
    dom.btnDrawUndo.addEventListener('click', () => annotationLayer.undo());
  }
  if (dom.btnDrawClear) {
    dom.btnDrawClear.addEventListener('click', () => annotationLayer.clear());
  }
  dom.penSwatches.forEach((sw) => {
    sw.addEventListener('click', () => {
      dom.penSwatches.forEach((x) => x.classList.remove('active'));
      sw.classList.add('active');
      annotationLayer.color = sw.dataset.color || '#10b981';
    });
  });
  const drawToolBtns = document.querySelectorAll('#drawToolbar [data-draw-tool]');
  drawToolBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      drawToolBtns.forEach((x) => { x.classList.remove('active'); x.setAttribute('aria-pressed', 'false'); });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      annotationLayer.tool = btn.dataset.drawTool || 'pen';
    });
  });
  const drawWidthBtns = document.querySelectorAll('#drawToolbar [data-draw-width]');
  drawWidthBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      drawWidthBtns.forEach((x) => { x.classList.remove('active'); x.setAttribute('aria-pressed', 'false'); });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      annotationLayer.lineWidth = Number(btn.dataset.drawWidth) || 3;
    });
  });

  // Category C: Web Audio API Physics Sonifier & Procedural Lab Foley
  if (dom.btnToggleAudio) {
    const initAudioOn = labAudioFx.isEnabled();
    if (initAudioOn) {
      audioEngine.enabled = true;
      dom.btnToggleAudio.classList.add('active');
      dom.btnToggleAudio.setAttribute('aria-pressed', 'true');
    }
    dom.btnToggleAudio.addEventListener('click', () => {
      const next = !audioEngine.enabled;
      audioEngine.setEnabled(next);
      labAudioFx.setEnabled(next);
      if (next) labAudioFx.playClick();
      dom.btnToggleAudio.classList.toggle('active', next);
      dom.btnToggleAudio.setAttribute('aria-pressed', String(next));
      showToast(next ? 'Fizik ses sentezi açıldı' : 'Ses kapatıldı');
    });
  }

  // Topbar quick tools mirrored from the Araçlar menu
  const btnQuickGuide = document.getElementById('btnQuickGuide');
  const btnQuickFocus = document.getElementById('btnQuickFocus');

  btnQuickGuide?.addEventListener('click', () => {
    document.getElementById('studentToolsMenu')?.removeAttribute('open');
    dom.btnOpenGuide?.click();
  });

  if (dom.btnFocusMode && btnQuickFocus) {
    const syncQuickFocus = () => {
      const on = document.body.classList.contains('focus-mode');
      btnQuickFocus.classList.toggle('active', on);
      btnQuickFocus.setAttribute('aria-pressed', String(on));
    };
    dom.btnFocusMode.addEventListener('click', syncQuickFocus);
    btnQuickFocus.addEventListener('click', () => dom.btnFocusMode.click());
    syncQuickFocus();
  }

  // Lesson Plan / Favorites Bookmark Button in Topbar
  if (dom.btnBookmarkSim) {
    dom.btnBookmarkSim.addEventListener('click', () => {
      if (appState.activeSim) toggleLessonPlan(appState.activeSim.code);
    });
  }

  // FBD Vector Components & Optics Virtual Ray Decomposition [F]
  if (dom.btnToggleFBD) {
    dom.btnToggleFBD.addEventListener('click', () => {
      lab2D.showFBD = !lab2D.showFBD;
      if (lab2D.showFBD && !lab2D.showVectors) {
        lab2D.showVectors = true;
        dom.btnToggleVectors.classList.add('active');
        dom.btnToggleVectors.setAttribute('aria-pressed', 'true');
      }
      syncLayerModes(appState.activeSim);
      dom.btnToggleFBD.classList.toggle('active', lab2D.showFBD);
      dom.btnToggleFBD.setAttribute('aria-pressed', String(lab2D.showFBD));
      requestRender(2);
      const isOpt = isOpticsSim(appState.activeSim);
      showToast(lab2D.showFBD
        ? (isOpt ? 'Işın ayrıştırma katmanı (Gerçek / Sanal) açıldı' : 'Kuvvet Şeması ve Bileşenler açıldı')
        : (isOpt ? 'Işın ayrıştırma kapatıldı' : 'Kuvvet Şeması kapatıldı'));
    });
  }

  // Classroom Instant QR Code & URL Share Modal (with Teacher Mission Flags)
  /* Share dialog events */
  if (dom.btnShareLink) {
    dom.btnShareLink.addEventListener('click', () => {
      if (!appState.activeSim) return;
      openShareDialog(appState.activeSim);
    });
  }
  [dom.qrOptParams, dom.qrOptPoe].forEach((chk) => {
    if (chk) chk.addEventListener('change', refreshQrModal);
  });

  const presentationActions = document.getElementById('presentationActions');
  const presentationExit = document.getElementById('btnPresentationExit');
  const predictButton = document.getElementById('btnPresentationPredict');
  const taskButton = document.getElementById('btnPresentationTask');
  const graphButton = document.getElementById('btnPresentationGraph');
  function presentPrompt(kind) {
    if (kind && btnExpandGraph.getAttribute('aria-pressed') === 'true') btnExpandGraph.click();
    const predicting = kind === 'predict';
    const showingTask = kind === 'task';
    document.body.classList.toggle('predicting', predicting);
    document.body.classList.toggle('projecting-task', showingTask);
    predictButton.setAttribute('aria-pressed', String(predicting));
    predictButton.textContent = predicting ? 'Sonuçları göster' : 'Sonuçları gizle';
    taskButton.setAttribute('aria-pressed', String(showingTask));
    taskButton.textContent = showingTask ? 'Görevi kapat' : 'Görevi göster';
    syncPresentationPrompt();
    handleResize();
  }
  predictButton.onclick = () => presentPrompt(document.body.classList.contains('predicting') ? '' : 'predict');
  const quizButton = document.getElementById('btnPresentationQuiz');
  const quizOverlay = document.getElementById('presentationQuizOverlay');
  const quizQuestion = document.getElementById('pQuizQuestion');
  const quizOptions = document.getElementById('pQuizOptions');
  const quizExplain = document.getElementById('pQuizExplain');
  const quizRevealBtn = document.getElementById('btnPQuizReveal');
  const quizCloseBtn = document.getElementById('btnPQuizClose');
  let quizRevealed = false;
  const renderPresentationQuiz = () => {
    const probe = appState.activeSim?.probe;
    if (!probe || !quizOverlay || !quizQuestion || !quizOptions) return;
    quizQuestion.textContent = probe.question;
    quizOptions.innerHTML = '';
    const letters = ['A', 'B', 'C', 'D'];
    (probe.options || []).forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isCorrect = quizRevealed && idx === probe.correct;
      btn.style.cssText = 'text-align:left;padding:16px 18px;border-radius:14px;font-size:1.12rem;line-height:1.4;font-weight:600;cursor:pointer;transition:all 0.15s;border:2px solid ' +
        (isCorrect ? '#10b981;background:rgba(16,185,129,0.22);color:#ecfdf5;' : 'rgba(148,163,184,0.3);background:rgba(255,255,255,0.04);color:inherit;');
      btn.textContent = letters[idx] + ') ' + opt + (isCorrect ? '  ✓' : '');
      btn.addEventListener('click', () => {
        btn.style.borderColor = '#38bdf8';
      });
      quizOptions.appendChild(btn);
    });
    if (quizExplain) {
      quizExplain.textContent = probe.explanation || '';
      quizExplain.classList.toggle('hidden', !quizRevealed || !probe.explanation);
    }
    if (quizRevealBtn) quizRevealBtn.textContent = quizRevealed ? 'Cevabı Gizle' : 'Doğru Cevabı Aç';
  };
  const setPresentationQuizOpen = (open) => {
    if (!quizOverlay) return;
    const hasProbe = !!appState.activeSim?.probe;
    const show = open && hasProbe;
    if (show) { quizRevealed = false; renderPresentationQuiz(); }
    quizOverlay.classList.toggle('hidden', !show);
    quizButton?.setAttribute('aria-pressed', String(show));
  };
  quizButton?.addEventListener('click', () => setPresentationQuizOpen(quizOverlay?.classList.contains('hidden')));
  quizRevealBtn?.addEventListener('click', () => { quizRevealed = !quizRevealed; renderPresentationQuiz(); });
  quizCloseBtn?.addEventListener('click', () => setPresentationQuizOpen(false));
  quizOverlay?.addEventListener('click', (e) => { if (e.target === quizOverlay) setPresentationQuizOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && quizOverlay && !quizOverlay.classList.contains('hidden')) setPresentationQuizOpen(false); });
  taskButton.onclick = () => presentPrompt(document.body.classList.contains('projecting-task') ? '' : 'task');
  graphButton.onclick = () => {
    presentPrompt('');
    if (!dom.graphEmpty.hidden) {
      openMeasurementTable();
      return;
    }
    setInspectorOpen(true);
    if (dom.controlCard.dataset.inspectorTab === 'controls') setInspectorTab('all');
    setInspectorGraphOnly(window.matchMedia('(max-width: 900px)').matches);
    setGraphCollapsed(false);
    handleResize();
    btnExpandGraph.click();
    btnExpandGraph.focus({ preventScroll: true });
  };
  let previousPanel;
  const setPresentation = (on, { focus = true } = {}) => {
    if (appState.smartboardMode === on) return;
    document.getElementById('teacherToolsMenu').open = false;
    if (on) {
      previousPanel = { open: !dom.controlCard.classList.contains('collapsed'),
        graph: dom.controlCard.classList.contains('graph-only'), tab: dom.controlCard.dataset.inspectorTab || 'all',
        focus: document.body.classList.contains('focus-mode'), draw: annotationLayer.active };
      if (previousPanel.focus) dom.btnFocusMode.click();
      setInspectorGraphOnly(false);
      setInspectorTab('all');
    } else {
      if (btnExpandGraph.getAttribute('aria-pressed') === 'true') btnExpandGraph.click();
      presentPrompt('');
      setInspectorGraphOnly(previousPanel.graph);
      setInspectorTab(previousPanel.tab);
      setInspectorOpen(previousPanel.open);
      if (previousPanel.focus !== document.body.classList.contains('focus-mode')) dom.btnFocusMode.click();
      if (previousPanel.draw !== annotationLayer.active) setDrawMode(previousPanel.draw);
    }
    appState.smartboardMode = on;
    document.body.classList.toggle('smartboard-mode', on);
    dom.btnSmartboardMode.classList.toggle('active', on);
    dom.btnSmartboardMode.setAttribute('aria-pressed', String(on));
    presentationActions.hidden = !on;
    if (appState.activeSim && appState.learningMode === 'task') buildControlsUI(appState.activeSim);
    handleResize();
    updateMetricsAndPlot();
    if (focus) {
      if (on) presentationExit.focus({ preventScroll: true });
      else document.querySelector('#teacherToolsMenu summary')?.focus({ preventScroll: true });
    }
  };
  dom.btnSmartboardMode.addEventListener('click', () => setPresentation(!appState.smartboardMode));
  presentationExit.addEventListener('click', () => setPresentation(false));
  const boardHints = getSmartboardLaunchHints();
  if (boardHints.isEtap || boardHints.isBoardParam) {
    document.body.classList.add('etap-mode');
    if (boardHints.boardTier === 'faz1') document.body.classList.add('etap-faz1');
    if (boardHints.qualityHint && !getShared3DQualityMode()) {
      setShared3DQualityMode(boardHints.qualityHint);
    }
    setPresentation(true, { focus: false });
  }
  document.getElementById('btnPresentationShare').addEventListener('click', () => {
    if (appState.activeSim) openShareDialog(appState.activeSim);
  });

  // Draggable Virtual Sensor Probe [Q] & Photogate A-B Instruments
  if (dom.btnToggleSensorProbe) {
    dom.btnToggleSensorProbe.addEventListener('click', () => {
      const sim = appState.activeSim;
      if (!sim) return;
      appState.sensorProbe.active = !appState.sensorProbe.active;
      dom.btnToggleSensorProbe.classList.toggle('active', appState.sensorProbe.active);
      dom.btnToggleSensorProbe.setAttribute('aria-pressed', String(appState.sensorProbe.active));
      syncInstrumentHudUI();
      probe3DCtrl?.refresh?.();
      requestRender(2);
      if (!appState.sensorProbe.active) showToast('Ölçüm probu kapatıldı');
      else if (appState.viewMode !== '2d') showToast('Ölçümü görmek için 3B düzenekte bir parçaya dokunun');
      else showToast('Çoklu fizik probu açıldı — sahnede sürükleyin');
    });
  }

  const togglePhotogate = (forceVal) => {
    const sim = appState.activeSim;
    if (!sim) return;
    if (!sim.photogateX) return;
    photogates.active = forceVal !== undefined ? forceVal : !photogates.active;
    if (photogates.active) photogates.resetMeasurements();
    syncInstrumentHudUI();
    requestRender(2);
    showToast(photogates.active ? 'İlk cismin yatay hareketi izleniyor. Kapıları sahnede sürükleyin.' : 'Işık Kapısı kapatıldı');
  };
  dom.btnTogglePhotogate?.addEventListener('click', () => togglePhotogate());
  dom.btnResetPhotogates?.addEventListener('click', () => {
    photogates.resetMeasurements();
    requestRender(2);
    showToast('Işık Kapısı zamanları sıfırlandı');
  });
  dom.instrumentHud?.querySelectorAll('[data-inst-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.instMode;
      if (mode === 'probe') {
        appState.sensorProbe.active = !appState.sensorProbe.active;
        dom.btnToggleSensorProbe?.classList.toggle('active', appState.sensorProbe.active);
        dom.btnToggleSensorProbe?.setAttribute('aria-pressed', String(appState.sensorProbe.active));
        syncInstrumentHudUI();
        probe3DCtrl?.refresh?.();
        requestRender(2);
      } else if (mode === 'photogate') {
        togglePhotogate();
      }
    });
  });

  // Live Energy Conversion Bars [E]
  dom.btnToggleEnergy?.addEventListener('click', () => {
    if (!appState.energyAvailable) {
      showToast('Bu deneyde mekanik/elektrik enerji çubuğu bulunmuyor');
      return;
    }
    appState.energyHudOpen = !appState.energyHudOpen;
    dom.btnToggleEnergy.classList.toggle('active', appState.energyHudOpen);
    dom.btnToggleEnergy.setAttribute('aria-pressed', String(appState.energyHudOpen));
    syncEnergyHud(appState.activeSim, appState.simState, appState.visibleMetrics);
    showToast(appState.energyHudOpen ? 'Canlı enerji çubukları açıldı' : 'Canlı enerji çubukları kapatıldı');
  });

  dom.btnToggleMicroView?.addEventListener('click', () => {
    const sim = appState.activeSim;
    if (!sim || !supportsMicroView(getTopicCategory(sim))) return;
    if (appState.viewMode === '3d') {
      showToast('Mikroskobik görünüm 2B veya 2B+3B görünümde aktiftir');
      return;
    }
    appState.microViewActive = !appState.microViewActive;
    syncMicroViewUI(sim);
    requestRender(2);
    showToast(appState.microViewActive ? 'Mikroskobik parçacık görünümü açıldı' : 'Mikroskobik görünüm kapatıldı');
  });

  // Reference Frame / Observer Switcher
  dom.observerFrameSelect?.addEventListener('change', () => {
    appState.observerFrame = dom.observerFrameSelect.value || 'ground';
    syncObserverFrameUI(appState.activeSim, appState.simState, appState.visibleMetrics);
    requestRender(2);
    showToast(`Gözlemci çerçevesi: ${dom.observerFrameSelect.options[dom.observerFrameSelect.selectedIndex]?.text || appState.observerFrame}`);
  });
  dom.frameCustomSpeed?.addEventListener('input', () => {
    appState.observerVx = Number(dom.frameCustomSpeed.value) || 0;
    syncObserverFrameUI(appState.activeSim, appState.simState, appState.visibleMetrics);
    requestRender(2);
  });
  dom.btnResetFrameGround?.addEventListener('click', () => {
    appState.observerFrame = 'ground';
    syncObserverFrameUI(appState.activeSim, appState.simState, appState.visibleMetrics);
    requestRender(2);
    showToast('Yer çerçevesine dönüldü');
  });

  // Frame-by-Frame Time Scrubbing & Event Markers [Y]
  dom.btnToggleTimeline?.addEventListener('click', () => {
    appState.timelineOpen = !appState.timelineOpen;
    syncTimelineUI();
    handleResize();
    showToast(appState.timelineOpen ? 'Zaman çubuğu ve olay işaretçileri açıldı' : 'Zaman çubuğu gizlendi');
  });
  dom.timelineSlider?.addEventListener('input', () => {
    seekTimelineTo(Number(dom.timelineSlider.value));
  });
  dom.btnStepBack?.addEventListener('click', () => {
    if (timeline.cursor > 0) seekTimelineTo(timeline.cursor - 1);
  });
  dom.btnStepForward?.addEventListener('click', () => {
    if (timeline.cursor < timeline.frames.length - 1) {
      seekTimelineTo(timeline.cursor + 1);
    } else {
      dom.btnStep.click();
    }
  });
  dom.timelineEventChip?.addEventListener('click', () => {
    const targetIdx = Number(dom.timelineEventChip.dataset.targetIdx);
    if (Number.isFinite(targetIdx)) seekTimelineTo(targetIdx);
  });

  // POE Hypothesis Comparison Pill -> Opens Probe tab pre-highlighted with student's prediction!
  if (dom.btnPoeCompare) {
    dom.btnPoeCompare.addEventListener('click', () => {
      const sim = appState.activeSim;
      if (!sim) return;
      const predIdx = appState.poePredictions[sim.code];
      if (predIdx === undefined) return;
      const measurement = recordCurrentMeasurement();
      const evidence = document.getElementById('poeEvidence');
      const values = (measurement?.metrics || []).map(({ label, value, unit }) =>
        `${label} ${value}${unit ? ' ' + unit : ''}`).join(' · ');
      evidence.innerHTML = formatMathHTML(`İlk tahminin: ${sim.probe.options[predIdx]}. Gözlemin: ${values}. Ölçümü kullanarak yeniden yanıtla ve gerekçeni açıkla.`);
      evidence.classList.remove('hidden');
      openInquiryModal('probe');
    });
  }
  if (dom.btnCloseQrModal) {
    dom.btnCloseQrModal.addEventListener('click', closeQrModal);
  }
  if (dom.qrShareModal) {
    dom.qrShareModal.addEventListener('click', (e) => {
      if (e.target === dom.qrShareModal) closeQrModal();
    });
  }
  if (dom.btnCopyQrUrl && dom.qrUrlInput) {
    dom.btnCopyQrUrl.addEventListener('click', () => {
      const url = dom.qrUrlInput.value;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => {
          showToast('Deney bağlantısı panoya kopyalandı');
        }).catch(() => {
          dom.qrUrlInput.select();
          showToast('Bağlantı seçildi — kopyalayabilirsiniz');
        });
      } else {
        dom.qrUrlInput.select();
        showToast('Bağlantı seçildi — kopyalayabilirsiniz');
      }
    });
  }

  document.addEventListener('keydown', e => {
    if (classroomSessionModal?.isOpen() || e.target.closest?.('.fair-dialog, #modeChooser')) return;
    const panel = [...dialogOpeners.keys()].at(-1);
    if (!panel) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (panel === dom.catalogDrawer) closeCatalog();
      else if (panel === dom.simGuideModal) closeGuideModal();
      else if (panel === dom.qrShareModal) closeQrModal();
      else hideStudioDialog(panel);
    } else if (e.key === 'Tab') {
      const controls = dialogControls(panel);
      if (!controls.length) return;
      const index = controls.indexOf(document.activeElement);
      if (index < 0 || (e.shiftKey ? index === 0 : index === controls.length - 1)) {
        e.preventDefault();
        controls[e.shiftKey ? controls.length - 1 : 0].focus();
      }
    }
  }, true);

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || classroomSessionModal?.isOpen()) return;
    if (e.key === 'Escape') {
      closeGuideModal();
      closeQrModal();
      reportCtrl?.close?.();
      document.getElementById('ekinFizHomeModal')?.classList.add('hidden');
      const uModal = document.getElementById('unitToolModal');
      if (uModal && !uModal.classList.contains('hidden')) hideStudioDialog(uModal);
    }
    const isAnyModalOpen = () => {
      if (document.getElementById('zirveSwitcher')?.shadowRoot?.querySelector('dialog[open]')) return true;
      if (document.querySelector(
        '.modal-overlay:not(.hidden), #socraticHubModal:not(.hidden), #ekinFizHomeModal:not(.hidden), #sandboxLabModal:not(.hidden), #tf7CmdPalette.is-open, #classroomSessionModal[open]'
      )) return true;
      for (const id of ['paramSweepModal', 'liveSensorModal', 'videoTrackerModal', 'challengeHubModal', 'conceptMapModal']) {
        const el = document.getElementById(id);
        if (el && getComputedStyle(el).display !== 'none') return true;
      }
      return false;
    };
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key !== 'Escape' && (
      e.target.closest?.('input, select, textarea, [contenteditable="true"]') ||
      (e.code === 'Space' && e.target.closest?.('button, a, [role="button"], [role="tab"]')) ||
      isAnyModalOpen()
    )) return;
    if (dom.homeView && !dom.homeView.classList.contains('hidden')) return;
    if (e.code === 'Space') { e.preventDefault(); dom.btnPlayPause.click(); }
    else if (e.key === 'r' || e.key === 'R') dom.btnReset.click();
    else if (e.key === 'v' || e.key === 'V') dom.btnToggleVectors.click();
    else if (e.key === 'f' || e.key === 'F') { if (dom.btnToggleFBD) dom.btnToggleFBD.click(); }
    else if (e.key === 'g' || e.key === 'G') dom.btnToggleGrid.click();
    else if (e.key === 'm' || e.key === 'M') dom.btnToggleRuler.click();
    else if (e.key === 'p' || e.key === 'P') dom.btnToggleProtractor.click();
    else if (e.key === 'w' || e.key === 'W') { if (dom.btnToggleStopwatch) dom.btnToggleStopwatch.click(); }
    else if (e.key === 'q' || e.key === 'Q') { if (dom.btnToggleSensorProbe) dom.btnToggleSensorProbe.click(); }
    else if (e.key === 'e' || e.key === 'E') { if (dom.btnToggleEnergy && !dom.btnToggleEnergy.disabled) dom.btnToggleEnergy.click(); }
    else if (e.key === 'x' || e.key === 'X') { if (dom.btnToggleMicroView && !dom.btnToggleMicroView.hidden) dom.btnToggleMicroView.click(); }
    else if (e.key === 'y' || e.key === 'Y') { if (dom.btnToggleTimeline) dom.btnToggleTimeline.click(); }
    else if (e.key === 'ArrowLeft' && appState.timelineOpen) { e.preventDefault(); dom.btnStepBack?.click(); }
    else if (e.key === 'ArrowRight' && appState.timelineOpen) { e.preventDefault(); dom.btnStepForward?.click(); }
    else if (e.key === 'd' || e.key === 'D') { if (dom.btnToggleDraw) dom.btnToggleDraw.click(); }
    else if (e.key === 'l' || e.key === 'L') { dom.btnToggleLabels?.click(); }
    else if (e.key === 'k' || e.key === 'K') { dom.btnToggleSlowMo?.click(); }
    else if (e.key === '.') { dom.btnRailStep?.click(); }
    else if (e.key === 's' || e.key === 'S') { if (dom.btnToggleAudio) dom.btnToggleAudio.click(); }
    else if (e.key === 't' || e.key === 'T') { if (dom.btnToggleTelemetry) dom.btnToggleTelemetry.click(); }
    else if (e.key === 'z' || e.key === 'Z') dom.btnFocusMode.click();
    else if (e.key === 'u' || e.key === 'U') { if (dom.btnOpenGuide) dom.btnOpenGuide.click(); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); dom.btnZoomIn?.click(); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); dom.btnZoomOut?.click(); }
    else if (e.key === '0' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); dom.btnResetZoom?.click(); }
    else if (/^[1-9]$/.test(e.key) && appState.activeSim && appState.activeSim.screens) {
      const idx = Number(e.key) - 1;
      if (appState.activeSim.screens[idx]) {
        setSimScreen(appState.activeSim, appState.activeSim.screens[idx].id);
      }
    }
    else if (e.key === 'Escape') { closeCatalog(); closeGuideModal(); closeQrModal(); hideStudioDialog(dom.inquiryModal); setDrawMode(false); }
  });
}

let probe3DCtrl = null;
let reportCtrl = null;

function initAdvancedStudioFeatures() {
  probe3DCtrl = create3DProbeController({
    viewportEl: dom.viewport3D,
    hudEl: document.getElementById('probe3DHud'),
    getVp3D: () => vp3D,
    getSim: () => appState.activeSim,
    getState: () => appState.simState,
    getViewMode: () => appState.viewMode,
    isProbeActive: () => Boolean(appState.sensorProbe?.active),
    getPrimaryMetric: () => appState.visibleMetrics?.[0],
    onAdjustParam: (ctrl, dir) => {
      const sim = appState.activeSim;
      if (!sim || !ctrl) return;
      const step = ctrl.step || ((ctrl.max - ctrl.min) / 20);
      const cur = Number(appState.simState[ctrl.id] ?? ctrl.default);
      const next = Math.max(ctrl.min, Math.min(ctrl.max, cur + dir * step));
      applyControlValue(sim, ctrl, next);
    }
  });



  let _sandboxLabInst = null;
  let _sandboxLabPromise = null;
  const ensureSandboxLab = () => {
    ensureSandboxCss();
    if (_sandboxLabInst) return Promise.resolve(_sandboxLabInst);
    if (!_sandboxLabPromise) {
      _sandboxLabPromise = import('./sandbox_lab.js').then(({ createSandboxLabController }) => {
        _sandboxLabInst = createSandboxLabController({ showToast });
        return _sandboxLabInst;
      });
    }
    return _sandboxLabPromise;
  };
  sandboxLabCtrl = {
    open: (tab, renderer) => { void ensureSandboxLab().then((c) => c.open(tab, null, renderer)); },
    openForSim: (code) => { void ensureSandboxLab().then((c) => c.openForSim(code)); },
    close: () => _sandboxLabInst?.close?.()
  };
  const updateBadgeDot = () => {
    const dot = document.getElementById('socraticBadgeCount');
    if (!dot || !socraticMissionsCtrl) return;
    const cnt = socraticMissionsCtrl.getBadgeCount();
    dot.textContent = String(cnt);
    dot.classList.toggle('hidden', cnt <= 0);
  };
  ekinFizCompanion = createEkinFizCompanion({
    getExperimentState: () => appState.simState,
    getReadings: () => ({schema: appState.measurementKey, metrics: appState.visibleMetrics}),
    onPickGrade: (grade) => {
      const gBtn = document.querySelector(`.home-grade-btn[data-home-grade="${grade}"]`);
      if (gBtn) gBtn.click();
    },
    onOpenRandomSim: () => {
      if (!ALL_SIMS.length) return;
      const sim = ALL_SIMS[Math.floor(Math.random() * ALL_SIMS.length)];
      if (sim) selectSimulation(sim);
    },
    onOpenDailySim: () => {
      if (!ALL_SIMS.length) return;
      const now = new Date();
      const dayIndex = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
      const sim = ALL_SIMS[Math.abs(dayIndex) % ALL_SIMS.length];
      if (sim) {
        showToast(`Günün Deneyi başlatılıyor: ${sim.code} — ${sim.title}`);
        selectSimulation(sim);
      }
    },
    onOpenSandbox: () => {
      sandboxLabCtrl?.open?.();
    }
  });
  document.getElementById('btnHomeMissions')?.addEventListener('click', () => {
    socraticMissionsCtrl?.open?.('missions');
  });
  document.getElementById('btnHeroDailySim')?.addEventListener('click', () => {
    const featured = ALL_SIMS.find((s) => s.code === 'FİZ.10.2.4') || ALL_SIMS[0];
    if (featured) selectSimulation(featured);
  });
  document.getElementById('btnHeroSandbox')?.addEventListener('click', () => {
    sandboxLabCtrl?.open?.();
  });

  socraticMissionsCtrl = createSocraticMissionsController({
    getActiveSim: () => appState.activeSim,
    getSimState: () => appState.simState,
    getAllSims: () => ALL_SIMS,
    selectSimByCode: (code) => {
      const sim = ALL_SIMS.find((s) => s.code === code);
      if (!sim) return;
      closeHomeView();
      setLearningMode('task', appState.activeSim === sim);
      if (appState.activeSim !== sim) loadSimulation(sim);
      showTaskPanel();
    },
    showToast,
    onBadgeEarned: () => updateBadgeDot(),
    audioFx: labAudioFx
  });
  updateBadgeDot();

  for (const id of ['btnOpenSandbox', 'btnLab3DSandbox', 'btnHomeOpenSandbox']) {
    document.getElementById(id)?.addEventListener('click', () => {
      labAudioFx.playClick();
      if (id !== 'btnHomeOpenSandbox' && appState.activeSim?.code) {
        sandboxLabCtrl?.openForSim?.(appState.activeSim.code);
      } else {
        sandboxLabCtrl?.open('circuit');
      }
    });
  }
  document.getElementById('btnOpenSocratic')?.addEventListener('click', () => {
    labAudioFx.playClick();
    socraticMissionsCtrl?.open('socratic');
  });

  // Okabe-Ito Colorblind-Safe Accessibility Palette toggle
  const btnCb = document.getElementById('btnToggleColorblind');
  const applyColorblind = (enabled, notify = false) => {
    if (enabled) {
      document.documentElement.dataset.a11yPalette = 'cb';
    } else {
      delete document.documentElement.dataset.a11yPalette;
    }
    try { localStorage.setItem('tymm_cb_palette', enabled ? '1' : '0'); } catch (_) {}
    if (btnCb) {
      btnCb.classList.toggle('active', enabled);
      btnCb.setAttribute('aria-pressed', String(enabled));
    }
    refreshThemeTokensCache();
    requestRender(3);
    if (notify) showToast(enabled ? 'Renk körü dostu yüksek kontrast palet açıldı' : 'Standart renk paletine dönüldü');
  };
  try {
    if (localStorage.getItem('tymm_cb_palette') === '1') applyColorblind(true, false);
  } catch (_) {}
  btnCb?.addEventListener('click', () => {
    labAudioFx.playClick();
    applyColorblind(document.documentElement.dataset.a11yPalette !== 'cb', true);
  });

  // Independent WCAG AAA High-Contrast layer (synced with prefers-contrast: more unless overridden)
  const hcButtons = [...document.querySelectorAll('[data-toggle-high-contrast]')];
  const contrastMQ = window.matchMedia?.('(prefers-contrast: more)');
  const applyHighContrast = (enabled, { persist = false, notify = false } = {}) => {
    const on = Boolean(enabled);
    if (on) {
      document.documentElement.dataset.a11yContrast = 'more';
    } else {
      delete document.documentElement.dataset.a11yContrast;
    }
    appState.highContrast = on;
    vp3D.setExhibitStyle(lab2D.exhibitStyle);
    if (persist) {
      try { localStorage.setItem('tymm_hc_mode', on ? '1' : '0'); } catch (_) {}
    }
    for (const btn of hcButtons) {
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    }
    document.getElementById('wsThemeMenu')?.classList.toggle('has-hc', on);
    refreshThemeTokensCache();
    updateMetricsAndPlot();
    requestRender(3);
    if (notify) showToast(on ? 'Yüksek kontrast (AAA) katmanı açıldı' : 'Standart kontrast katmanına dönüldü');
  };
  try {
    const savedHc = localStorage.getItem('tymm_hc_mode');
    if (savedHc === '1' || savedHc === '0') {
      applyHighContrast(savedHc === '1');
    } else if (contrastMQ?.matches) {
      applyHighContrast(true);
    }
    contrastMQ?.addEventListener?.('change', (ev) => {
      try {
        if (localStorage.getItem('tymm_hc_mode') === null) {
          applyHighContrast(ev.matches);
        }
      } catch (_) {}
    });
  } catch (_) {}
  for (const btn of hcButtons) {
    btn.addEventListener('click', () => {
      labAudioFx.playClick();
      applyHighContrast(document.documentElement.dataset.a11yContrast !== 'more', { persist: true, notify: true });
    });
  }

  reportCtrl = createExperimentReportController({
    modalEl: document.getElementById('reportModal'),
    closeBtn: document.getElementById('btnCloseReportModal'),
    bodyEl: document.getElementById('reportModalBody'),
    getReportData: getExperimentReportData,
    getProgressSummary: () => ({ allSims: ALL_SIMS, visitedCodes: loadVisitedSims() }),
    getLessonPlanCodes: () => appState.lessonPlan || [],
    onToast: showToast,
    openDialog: showStudioDialog,
    closeDialog: hideStudioDialog
  });

  document.getElementById('btnExportReport')?.addEventListener('click', () => reportCtrl?.open());
  initUnitConverterDrawer(() => appState.activeSim, {
    openDialog: showStudioDialog,
    closeDialog: hideStudioDialog
  });
  initOfflinePwaSupport(showToast);

  vp3D.getControlValue = (controlId) => {
    const sim = appState.activeSim;
    const ctrl = (sim?.controls || []).find((c) => c.id === controlId);
    const v = Number(appState.simState?.[controlId] ?? ctrl?.default ?? ctrl?.min ?? 0);
    return Number.isFinite(v) ? v : 0;
  };
  vp3D.onHandleDrag = (controlId, newVal, label) => {
    const sim = appState.activeSim;
    if (!sim) return;
    if (!controlId) {
      syncControlsFromState();
      requestRender(4);
      return;
    }
    if (newVal === undefined) return;
    const ctrl = (sim.controls || []).find((c) => c.id === controlId);
    if (!ctrl) return;
    applyControlValue(sim, ctrl, newVal);
    announceA11y(`${label || ctrl.label}: ${appState.simState[controlId]} ${ctrl.unit || ''}`);
  };
  vp3D.onHandleRelease = (applyRelease) => {
    const sim = appState.activeSim;
    if (!sim) return;
    let outcome;
    handlingStageInput = true;
    try {
      outcome = applyRelease();
    } finally {
      handlingStageInput = false;
    }
    syncControlsFromState();
    if (outcome === 'play' && !appState.playing && !appState.simState?.finished) {
      setPlayState(true, false);
      ekinFizCompanion?.observe('release', {metrics: appState.visibleMetrics});
    } else {
      requestRender(4);
    }
  };

  let hoverPill3D = null;
  vp3D.onHandleHover = (text, clientX, clientY) => {
    if (!hoverPill3D && text && dom.viewport3D) {
      hoverPill3D = document.createElement('div');
      hoverPill3D.id = 'hoverPill3D';
      hoverPill3D.style.cssText = 'position:fixed;z-index:80;pointer-events:none;padding:5px 10px;border-radius:999px;background:rgba(15,23,42,0.88);color:#f8fafc;border:1px solid rgba(16,185,129,0.55);font:600 11.5px/1.2 system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,0.32);backdrop-filter:blur(6px);display:none;';
      document.body.appendChild(hoverPill3D);
    }
    if (!hoverPill3D) return;
    if (!text) {
      hoverPill3D.style.display = 'none';
      return;
    }
    hoverPill3D.innerHTML = formatMathHTML(text);
    hoverPill3D.style.display = 'block';
    const { offsetWidth, offsetHeight } = hoverPill3D;
    const left = Math.max(6, Math.min(clientX + 14, window.innerWidth - offsetWidth - 6));
    const top = Math.max(6, Math.min(clientY - 12, window.innerHeight - offsetHeight - 6));
    hoverPill3D.style.left = `${Math.round(left)}px`;
    hoverPill3D.style.top = `${Math.round(top)}px`;
  };
}

// Bootstrap Studio (supports ?sim=CODE&param=val deep links)
const pollLink = new URLSearchParams(window.location.search).has('poll');
const reducedMotionMQ = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : null;
const applyReducedMotionPref = (matches) => {
  const reduced = Boolean(matches);
  appState.reducedMotion = reduced;
  lab2D.reducedMotion = reduced;
  vp3D.reducedMotion = reduced;
  if (typeof document !== 'undefined') document.documentElement.dataset.reducedMotion = reduced ? '1' : '0';
  if (vp3D.controls) vp3D.controls.enableDamping = !reduced;
};
applyReducedMotionPref(reducedMotionMQ?.matches);
reducedMotionMQ?.addEventListener?.('change', (ev) => applyReducedMotionPref(ev.matches));

lab2D.theme = appState.theme;
vp3D.setTheme(appState.theme);
initAdvancedStudioFeatures();
bindEvents();
updateThemeDropdown();

if (ALL_SIMS.length > 0) {
  try {
    const rawPlan = new URLSearchParams(window.location.search).get('plan');
    if (rawPlan) {
      const incoming = rawPlan.split(',').map((c) => canonicalSimCode(c.trim())).filter((c) => catalogueCodes.has(c));
      if (incoming.length > 0) {
        appState.lessonPlan = [...new Set([...(appState.lessonPlan || []), ...incoming])];
        saveLessonPlan(appState.lessonPlan);
        showToast(`Paylaşılan ders planı içe aktarıldı (${incoming.length} deney).`);
      }
    }
  } catch (_) {}
  const routePath = lessonRoute(location);
  const linked = linkedExperiment(routePath, ALL_SIMS);
  if (linked && location.hash.startsWith('#/') && location.protocol !== 'file:') {
    const canonical = lessonUrl(location.href, routePath);
    canonical.search = location.search;
    history.replaceState(history.state, '', canonical);
  }
  const shared = decodeSimURL() || linked;
  // Reattach browser history handling after refreshing a Zirve experiment.
  if (linked) ensureHomeShowcase10();
  const normalize = value => value?.trim().toLocaleUpperCase('tr-TR').replaceAll('I', 'İ');
  const code = normalize(shared?.code);
  const normalized = code && !code.startsWith('FİZ.') ? `FİZ.${code}` : code;
  const aliasFor = table => [...table].find(([key]) => normalize(key) === normalized)?.[1];
  const revised = aliasFor(REVISED_SIM_CODES);
  const directMeta = ALL_SIMS.find(sim => normalize(sim.code) === normalize(revised || normalized));
  const previousMeta = [aliasFor(PREVIOUS_SIM_CODES), aliasFor(LEGACY_SIM_CODES)]
    .map(replacement => ALL_SIMS.find(sim => sim.code === canonicalSimCode(replacement))).filter(Boolean);
  if (shared?.code && (directMeta || previousMeta.length)) {
    ensureSimRuntime().then(() => {
      const direct = ALL_SIMS.find(sim => normalize(sim.code) === normalize(revised || normalized));
      const previous = [aliasFor(PREVIOUS_SIM_CODES), aliasFor(LEGACY_SIM_CODES)]
        .map(replacement => ALL_SIMS.find(sim => sim.code === canonicalSimCode(replacement))).filter(Boolean);
      const matchedPrevious = previous.find(sim => sim.controls?.some(control =>
        Object.hasOwn(shared.overrides, control.id) && !direct?.controls?.some(item => item.id === control.id)));
      const targetSim = matchedPrevious ?? direct ?? previous[0];
      if (!targetSim) return;
      closeHomeView();
      loadSimulation(targetSim, shared.overrides, shared.viewMode);
      setPlayState(false);
      if (!pollLink && shared.poe) {
        openGuideModal(targetSim, shared);
      }
    }).catch((err) => console.error('Deney çalışma zamanı yüklenemedi:', err));
  } else {
    if (shared?.code) {
      openClassicCatalog();
      const notice = document.getElementById('catalogLinkNotice');
      if (notice) {
        notice.textContent = `Deney bulunamadı: ${shared.code}. Katalogdan bir deney seçin.`;
        notice.hidden = false;
        setTimeout(() => { notice.hidden = true; }, 6500);
      }
    } else {
      const route = new URLSearchParams(window.location.search);
      const grade = route.get('sinif');
      const showCatalogue = route.get('gorunum') === 'katalog';
      const project = fairs.get(route.get('proje') || Number(route.get('senlik')));
      if (project) {
        appState.homeGrade = String(project.project.grade || 9);
        openClassicCatalog();
        project.open();
      } else if (showCatalogue) {
        if (['9', '10', '11', '12'].includes(grade)) appState.homeGrade = grade;
        openClassicCatalog();
        focusHomeCatalogue();
      } else {
        openClassicCatalog();
        if (route.get('gorunum') === 'kampus' && !pollLink) openCampusHomepage();
      }
    }
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => setTimeout(() => {
        ensureSimRuntime().catch(() => {});
      }, 1200));
    }
  }
}

if (pollLink) classroomSessionModal?.open('student');

// Expose core references for diagnostics, test automation & educational tooling
if (typeof window !== 'undefined') {
  refreshThemeTokensCache();
  window.__appState__ = appState;
  window.__ALL_SIMS__ = ALL_SIMS;
  window.__selectSimulation__ = selectSimulation;
  window.__loadSimulation__ = loadSimulation;
  window.__openGuideModal__ = openGuideModal;
  initUiLangShell();
  window.__closeGuideModal__ = closeGuideModal;
  window.__lab2D__ = lab2D;
  window.__requestRender__ = requestRender;
  document.fonts?.ready.then(() => {
    updateMetricsAndPlot();
    requestRender(2);
  });
}

// Erişilebilirlik: açık bir modal varken arka planı etkileşimden ve ekran okuyucudan gizle.
(function installModalInertGuard() {
  if (typeof document === 'undefined' || typeof MutationObserver !== 'function') return;
  const SELECTOR = '.modal-overlay, .catalog-drawer';
  const sync = () => {
    const open = [...document.querySelectorAll(SELECTOR)].filter((el) => !el.classList.contains('hidden'));
    const keep = new Set(open.map((el) => {
      let n = el;
      while (n.parentElement && n.parentElement !== document.body) n = n.parentElement;
      return n;
    }));
    for (const child of document.body.children) {
      if (child.tagName === 'SCRIPT' || child.tagName === 'DIALOG') continue;
      const shouldInert = open.length > 0 && !keep.has(child) && !child.matches(SELECTOR) && !child.matches('.drawer-backdrop, [class*="backdrop"], [class*="toast"]');
      if (shouldInert && !child.inert) { child.inert = true; child.dataset.modalInert = '1'; }
      else if (!shouldInert && child.dataset.modalInert) { child.inert = false; delete child.dataset.modalInert; }
    }
  };
  const start = () => {
    const mo = new MutationObserver(sync);
    document.querySelectorAll(SELECTOR).forEach((el) => mo.observe(el, { attributes: true, attributeFilter: ['class'] }));
    sync();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();

(function installRuntimeResilienceGuards() {
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && typeof app !== 'undefined' && app && app.playing) {
        app.playing = false;
        if (typeof syncPlayButtons === 'function') syncPlayButtons();
      }
    });
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('error', (ev) => {
      console.error('[FizikLab GlobalError]', ev.error || ev.message);
    });
    window.addEventListener('unhandledrejection', (ev) => {
      console.error('[FizikLab UnhandledRejection]', ev.reason);
    });
  }
})();
