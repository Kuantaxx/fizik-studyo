import { EKIN_MOUTH, FIZ_EYES, followGuide } from './home_speech.js';
import { EKIN_GRADE_TIPS } from './ekin_tips.js';
import { createTurkishNarratorController } from './turkish_narrator.js';
import { PROJECTS } from './science_fair.js';
// ============================================================================
// TYMM Fizik — 2B Ana Sayfa Kontrolcüsü
// 20 çevrimdışı tema, 8 düzen arketipi, 20 Canvas 2D fizik şeması
// ============================================================================

import { createCatalogueMatcher } from './catalogue.js';
import { enrichmentBadgeText, supportBadgeText } from '../sims/index.js';
import { LabCanvas2D, formatMathHTML } from './canvas2d.js';
import { getEkinCutoutUrl } from './city_webgl/portraits_loader.js';
import { makeFizFullSvg } from './fiz_mascot.js';
import { getCampusIconEmblem } from './city_webgl/campus_icons.js';
import { bindFontScaleControls } from './ui_font_scale.js';
import {
  SIGNATURE_HOME_DESIGN_ID,
  HOME_DESIGN_STORAGE_KEY,
  HOME_TONE_STORAGE_KEY,
  DEFAULT_HOME_DESIGN_ID,
  HOME_ARCHETYPES,
  getHomeDesignById,
  getHomeDesign
} from './home_designs_catalog.js';
import {
  BRAND_ROSETTE_SVG as BRAND_ASTROLABE_SVG,
  UI_ICONS,
  VIEW_MODE_ICONS,
  SIGNATURE_STAGES,
  SIGNATURE_SCHOLARS
} from './home_signature_atlas.js';

const DAILY_SIM_CODE = 'FİZ.10.2.4';
const FALLBACK_RESUME_CODE = 'FİZ.12.1.4';
const CATALOG_VIEW_STORAGE_KEY = 'tymm_home_catalog_view_v1';

const GRADE_CHIPS = [
  { key: 'all', label: 'Tümü' },
  { key: '9', label: '9. Sınıf' },
  { key: '10', label: '10. Sınıf' },
  { key: '11', label: '11. Sınıf' },
  { key: '12', label: '12. Sınıf' },
  { key: 'enrichment', label: 'Zenginleştirme' },
  { key: 'support', label: 'Destekleme' },
  { key: 'plan', label: '★ Ders Planım' },
  { key: 'recent', label: 'Son İncelenenler' }
];

const GRADE_VAR = {
  9: 'var(--g9)',
  10: 'var(--g10)',
  11: 'var(--g11)',
  12: 'var(--g12)',
  enrichment: '#F59E0B',
  support: '#0EA5E9'
};

const FIZ_FULL_SVG = makeFizFullSvg('hero-default', { mood: 'idle', width: 128, height: 165, decorative: false, animated: false });

const SEARCH_ICON_SVG = `<svg class="search-icon" viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><circle cx="9" cy="9" r="5.8" stroke="currentColor" stroke-width="1.8"/><path d="M13.4 13.4L17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const ARROW_RIGHT_SVG = `<svg class="icon-arrow" viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true"><path d="M3.5 8H12.5M9 4.5L12.5 8L9 11.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const PLAY_ICON_SVG = `<svg class="icon-play" viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M4.5 3.2L12.6 8L4.5 12.8V3.2Z"/></svg>`;
const SUN_ICON_SVG = `<svg class="theme-ico" viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="3.6" stroke="currentColor" stroke-width="1.7"/><path d="M10 2.5V4.3M10 15.7V17.5M2.5 10H4.3M15.7 10H17.5M4.7 4.7L6 6M14 14L15.3 15.3M15.3 4.7L14 6M6 14L4.7 15.3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const MOON_ICON_SVG = `<svg class="theme-ico" viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden="true"><path d="M16.2 12.6A6.5 6.5 0 0 1 7.4 3.8a6.8 6.8 0 1 0 8.8 8.8Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const FLASK_ICON_SVG = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" aria-hidden="true"><path d="M7.5 3.2H12.5M8.5 3.2V7.8L4.7 14.3A1.7 1.7 0 0 0 6.2 16.8H13.8A1.7 1.7 0 0 0 15.3 14.3L11.5 7.8V3.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.4 12.6H13.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
const BOOKMARK_ICON_SVG = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true"><path d="M5.5 3.8A1.3 1.3 0 0 1 6.8 2.5H13.2A1.3 1.3 0 0 1 14.5 3.8V17L10 13.7L5.5 17V3.8Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
const CHEVRON_LEFT_SVG = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true"><path d="M9.8 3.6L5.4 8L9.8 12.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const CHEVRON_RIGHT_SVG = `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true"><path d="M6.2 3.6L10.6 8L6.2 12.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const BENTO_DAILY_ART_SVG = `<img class="bento-art-img" src="assets/home/bento-daily.jpg" alt="" loading="lazy" decoding="async" />`;
const BENTO_RESUME_ART_SVG = `<img class="bento-art-img" src="assets/home/bento-resume.jpg" alt="" loading="lazy" decoding="async" />`;
const BENTO_CITY_ART_SVG = `<img class="bento-art-img" src="assets/home/bento-city.jpg" alt="" loading="lazy" decoding="async" />`;

function readSavedDesignId() {
  try {
    const raw = window.localStorage?.getItem(HOME_DESIGN_STORAGE_KEY);
    const found = getHomeDesignById(raw);
    if (found) return found.id;
  } catch (_) {
    // Ignore storage access failures in private/file modes
  }
  return DEFAULT_HOME_DESIGN_ID;
}

function writeSavedDesignId(id) {
  try {
    window.localStorage?.setItem(HOME_DESIGN_STORAGE_KEY, id);
  } catch (_) {
    // Ignore storage access failures
  }
}

function readSavedToneOverride() {
  try {
    const raw = window.localStorage?.getItem(HOME_TONE_STORAGE_KEY);
    return raw === 'inverted' ? 'inverted' : '';
  } catch (_) {
    // Ignore storage access failures
  }
  return '';
}

function writeSavedToneOverride(value) {
  try {
    if (value === 'inverted') {
      window.localStorage?.setItem(HOME_TONE_STORAGE_KEY, 'inverted');
    } else {
      window.localStorage?.removeItem(HOME_TONE_STORAGE_KEY);
    }
  } catch (_) {
    // Ignore storage access failures
  }
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function readSavedCatalogView() {
  try {
    const saved = window.localStorage?.getItem(CATALOG_VIEW_STORAGE_KEY);
    if (saved === 'list' || saved === 'grid') return saved;
  } catch (_) {
    // Ignore storage access failures
  }
  return 'grid';
}

function writeSavedCatalogView(view) {
  try {
    if (view === 'list' || view === 'grid') {
      window.localStorage?.setItem(CATALOG_VIEW_STORAGE_KEY, view);
    }
  } catch (_) {
    // Ignore storage access failures
  }
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

// ============================================================================
// MAIN CONTROLLER FACTORY
// ============================================================================

export function createHomeTF7({
  rootEl,
  getSims,
  getAppState,
  getCatalogueMetadata,
  getCurriculumLabel,
  getVisitedSims,
  getVisitedCodes,
  getLastVisitedSim,
  onSelectSim,
  onOpenFair,
  onTogglePlan,
  onOpenSandbox,
  onOpenMissions,
  onResumeLastSim,
  onOpenCity,
  onOpenCampus,
  onOpenMuseum,
  onOpenTua,
  onOpenTy100,
  onPreloadCity,
  onPreloadMuseum,
  onToggleTheme
}) {
  let mounted = false;
  let guideNarrator = null;
  let guideState = 'idle';
  let guideSource = 'efHero';
  let dossierHoverTimer;
  let guideKey = 'all';
  let running = false;
  let homeEl = null;
  let activeDesign = getHomeDesign(readSavedDesignId());
  let activeLayout = activeDesign.legacyLayout;
  let toneOverride = readSavedToneOverride();
  let catalogView = readSavedCatalogView();
  let layoutResizeRaf = 0;
  let kbActiveIndex = -1;
  let suggestActiveIndex = -1;
  let classMode = false;
  let deferredInstallPrompt = null;
  try {
    classMode = window.localStorage?.getItem('tymm_home_class_mode_v1') === '1';
  } catch (_) {
    classMode = false;
  }

  function isSignatureDesign() {
    return Boolean(activeDesign?.isSignature || activeDesign?.id === SIGNATURE_HOME_DESIGN_ID);
  }

  function selectHeroChapter() {}

  let activeDropdownEl = null;
  let lastDossierTriggerEl = null;

  function closeAllThemeDropdowns({ restoreFocus = false } = {}) {
    if (!homeEl) {
      activeDropdownEl = null;
      return;
    }
    const prev = activeDropdownEl;
    homeEl.querySelectorAll('.tf7-theme-dd.is-open').forEach((dd) => {
      dd.classList.remove('is-open', 'align-left');
      dd.querySelector('.tf7-dd-btn')?.setAttribute('aria-expanded', 'false');
      const menu = dd.querySelector('.tf7-dd-menu');
      if (menu) menu.hidden = true;
    });
    activeDropdownEl = null;
    if (restoreFocus && prev) {
      prev.querySelector('.tf7-dd-btn')?.focus();
    }
  }

  function openThemeDropdown(ddEl, { focusActive = false } = {}) {
    if (!ddEl) return;
    closeAllThemeDropdowns();
    const btn = ddEl.querySelector('.tf7-dd-btn');
    const menu = ddEl.querySelector('.tf7-dd-menu');
    if (!btn || !menu) return;
    menu.hidden = false;
    ddEl.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    activeDropdownEl = ddEl;
    const rect = menu.getBoundingClientRect();
    if (rect.left < 8) {
      ddEl.classList.add('align-left');
    } else if (rect.right > window.innerWidth - 8) {
      ddEl.classList.remove('align-left');
    }
    const activeOpt = menu.querySelector('.tf7-dd-opt.is-active') || menu.querySelector('.tf7-dd-opt');
    activeOpt?.scrollIntoView({ block: 'nearest' });
    if (focusActive) activeOpt?.focus();
  }

  function handleDocumentPointerDown(e) {
    if (!activeDropdownEl) return;
    if (!activeDropdownEl.contains(e.target)) {
      closeAllThemeDropdowns();
    }
  }

  let thumbRefreshTimer = null;
  function scheduleThumbRefresh() {
    if (thumbRefreshTimer) return;
    thumbRefreshTimer = window.setTimeout(() => {
      thumbRefreshTimer = null;
      refreshVisibleThumbs();
    }, 60);
  }

  function refreshVisibleThumbs() {
    if (!homeEl) return;
    const grid = homeEl.querySelector('#homeGrid');
    if (!grid) return;
    const cards = grid.querySelectorAll('.home-card');
    const vh = typeof window !== 'undefined' ? window.innerHeight : 1000;
    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      if (rect.bottom < -160 || rect.top > vh + 240) return;
      const slot = card.querySelector('.unit-canvas-slot');
      const meta = cardMetaMap.get(slot);
      if (!slot || !meta) return;
      const canvas = ensureThumbCanvas(slot);
      if (canvas) renderRealSimThumb(canvas, meta);
    });
  }

  function setCatalogView(nextView, { persist = true } = {}) {
    const resolved = nextView === 'list' ? 'list' : 'grid';
    catalogView = resolved;
    if (persist) writeSavedCatalogView(resolved);
    if (!homeEl) return;
    const grid = homeEl.querySelector('#homeGrid');
    if (grid) {
      grid.dataset.view = resolved;
    }
    homeEl.querySelectorAll('[data-catalog-view]').forEach((btn) => {
      const act = btn.dataset.catalogView === resolved;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-pressed', String(act));
    });
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => refreshVisibleThumbs());
    }
  }
  void onToggleTheme;

  // Real LabCanvas2D HiDPI thumbnail cache + IntersectionObserver
  let cardObserver = null;
  const cardMetaMap = new WeakMap();
  const thumbCache = new Map();
  let thumbLab = null;
  let activeThumbRenderKey = '';

  function getResolvedSurface() {
    const nativeSurface = activeDesign.defaultSurface === 'light' ? 'light' : 'dark';
    if (toneOverride === 'inverted') {
      return nativeSurface === 'dark' ? 'light' : 'dark';
    }
    return nativeSurface;
  }

  function getActiveThumbTheme() {
    return getResolvedSurface() === 'dark' ? 'midnight' : 'okul-lab';
  }

  function getThumbDpr() {
    if (typeof window === 'undefined') return 2;
    return Math.min(2, Math.max(1.5, Number(window.devicePixelRatio) || 1.5));
  }

  function ensureThumbLab() {
    if (thumbLab) return thumbLab;
    if (typeof document === 'undefined') return null;
    const dpr = getThumbDpr();
    const logW = 768;
    const logH = 432;
    const off = document.createElement('canvas');
    off.width = Math.round(logW * dpr);
    off.height = Math.round(logH * dpr);
    const lab = new LabCanvas2D(off);
    lab.dpr = dpr;
    lab.width = logW;
    lab.height = logH;
    lab.insets = { top: 8, right: 8, bottom: 8, left: 8 };
    lab.theme = getActiveThumbTheme();
    lab.showGrid = true;
    lab.showVectors = true;
    lab.showLabels = true;
    lab.reducedMotion = true;
    lab.onMaterialReady = () => {
      if (activeThumbRenderKey) thumbCache.delete(activeThumbRenderKey);
      else thumbCache.clear();
      if (typeof window !== 'undefined') scheduleThumbRefresh();
    };
    thumbLab = lab;
    return thumbLab;
  }

  function ensureThumbCanvas(slot) {
    if (!slot) return null;
    const dpr = getThumbDpr();
    const rect = slot.getBoundingClientRect?.();
    const rawW = Math.round((rect?.width || slot.clientWidth || 360));
    const rawH = Math.round((rect?.height || slot.clientHeight || 202));
    const cssW = Math.max(320, rawW);
    const cssH = Math.max(180, rawH);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    let canvas = slot.querySelector('canvas.unit-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'unit-canvas';
      canvas.width = targetW;
      canvas.height = targetH;
      canvas.setAttribute('aria-hidden', 'true');
      slot.appendChild(canvas);
    } else if (Math.abs(canvas.width - targetW) > 8 || Math.abs(canvas.height - targetH) > 8) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    return canvas;
  }

  function renderRealSimThumb(targetCanvas, meta) {
    if (!targetCanvas || !meta) return;
    const sim = meta.sim;
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const labTheme = getActiveThumbTheme();
    const cacheKey = sim?.code ? `${labTheme}|${sim.code}|${targetCanvas.width}x${targetCanvas.height}` : '';
    if (cacheKey && thumbCache.has(cacheKey)) {
      const snap = thumbCache.get(cacheKey);
      ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      ctx.drawImage(snap, 0, 0, targetCanvas.width, targetCanvas.height);
      meta.drawnOnce = true;
      meta.theme = labTheme;
      return;
    }

    if (sim && typeof sim.render2D === 'function') {
      const lab = ensureThumbLab();
      if (lab) {
        try {
          const st = { t: 0, finished: false };
          if (Array.isArray(sim.screens) && sim.screens.length > 0) {
            st.activeScreen = sim.screens[0].id;
          }
          (sim.controls || []).forEach((c) => {
            st[c.id] = c.default;
          });
          if (typeof sim.init === 'function') sim.init(st);
          if (typeof sim.update === 'function') {
            for (let i = 0; i < 15; i++) {
              st.t += 0.03;
              sim.update(st, 0.03);
              if (st.finished) break;
            }
          }
          const dpr = getThumbDpr();
          const logW = 768;
          const logH = 432;
          lab.dpr = dpr;
          lab.width = logW;
          lab.height = logH;
          lab.theme = labTheme;
          lab.canvas.width = Math.round(logW * dpr);
          lab.canvas.height = Math.round(logH * dpr);
          lab.insets = { top: 10, right: 10, bottom: 10, left: 10 };
          lab.zoom = 1.0;
          lab.panX = 0;
          lab.panY = 0;
          lab.frameOffsetWorld = { x: 0, y: 0 };
          lab.showVectors = true;
          lab.showFBD = false;
          lab.showRayDecomp = false;
          lab.showRuler = false;
          lab.showProtractor = false;
          activeThumbRenderKey = cacheKey;
          lab.beginFrame();
          sim.render2D(lab, st);
          lab.endFrame();
          activeThumbRenderKey = '';

          const snap = document.createElement('canvas');
          snap.width = targetCanvas.width;
          snap.height = targetCanvas.height;
          const sctx = snap.getContext('2d');
          if (sctx) {
            sctx.imageSmoothingEnabled = true;
            sctx.imageSmoothingQuality = 'high';
            const srcW = lab.canvas.width;
            const srcH = lab.canvas.height;
            const srcAspect = srcW / Math.max(1, srcH);
            const dstAspect = snap.width / Math.max(1, snap.height);
            let sx = 0, sy = 0, sw = srcW, sh = srcH;
            if (srcAspect > dstAspect) {
              sw = srcH * dstAspect;
              sx = (srcW - sw) * 0.5;
            } else {
              sh = srcW / dstAspect;
              sy = (srcH - sh) * 0.5;
            }
            sctx.drawImage(lab.canvas, sx, sy, sw, sh, 0, 0, snap.width, snap.height);
            if (cacheKey) {
              thumbCache.set(cacheKey, snap);
              if (thumbCache.size > 96) thumbCache.delete(thumbCache.keys().next().value);
            }
            ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
            ctx.drawImage(snap, 0, 0, targetCanvas.width, targetCanvas.height);
            meta.drawnOnce = true;
            meta.theme = labTheme;
            return;
          }
        } catch (_) {
          // Fallback background if a sim needs live DOM
        }
      }
    }

    const isDarkLab = labTheme === 'dark' || labTheme === 'midnight' || labTheme === 'chalkboard' || labTheme === 'blueprint' || labTheme === 'monochrome-pure';
    ctx.fillStyle = isDarkLab ? '#0B1220' : '#F4F8F7';
    ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
    meta.drawnOnce = true;
    meta.theme = labTheme;
  }

  function getDailySim() {
    const sims = getSims?.() || [];
    if (!sims.length) return null;
    return sims.find((s) => s.code === DAILY_SIM_CODE) || sims[0];
  }

  function getResumeOrSuggestedSim() {
    const last = getLastVisitedSim?.();
    if (last) return { sim: last, isResume: true };
    const sims = getSims?.() || [];
    if (!sims.length) return { sim: null, isResume: false };
    const suggested = sims.find((s) => s.code === FALLBACK_RESUME_CODE) || sims.find((s) => s.code !== DAILY_SIM_CODE) || sims[0];
    return { sim: suggested, isResume: false };
  }

  function launchDailySim() {
    const daily = getDailySim();
    if (daily) onSelectSim?.(daily);
  }

  function audioControls(prefix, target) {
    return `
      <div class="ef-audio-controls">
        <button type="button" id="${prefix}Audio" data-state="idle" aria-describedby="${target}">
          <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
            <path class="ef-play" d="M3 2v12l11-6z"/>
            <path class="ef-pause" d="M3 2h4v12H3zm6 0h4v12H9z"/>
          </svg>
          <span>Ekin’den dinle</span>
        </button>
        <button type="button" id="${prefix}Stop" class="ef-audio-stop" hidden aria-label="Anlatımı durdur" title="Anlatımı durdur">
          <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><rect x="2" y="2" width="12" height="12" rx="2"/></svg>
        </button>
      </div>`;
  }

  let stopMotion;
  function updateGuideAudio(state, audio) {
    stopMotion?.();
    if(guideSource==='efHero'){
      const speaking=state==='playing'||state==='paused';
      EKIN_GRADE_TIPS[guideKey]?.dialogue?.forEach((line,i)=>{
        if(!line.displayText)return;
        const phrase=homeEl.querySelector(`#efHeroMessage [data-turn="${i}"] [data-phrase]`);
        if(phrase)phrase.textContent=speaking?line.text:line.displayText;
      });
    }
    stopMotion = state === 'playing' && guideSource === 'efHero'
      ? followGuide(homeEl, audio, guideKey) : undefined;
    guideState = state;
    const player = homeEl.querySelector('#' + guideSource + 'Audio');
    player.dataset.state = state;
    const labels = { idle: 'Ekin’den dinle', loading: 'İptal et', playing: 'Duraklat', paused: 'Devam et', ended: 'Tekrar dinle', error: 'Tekrar dene' };
    player.querySelector('span').textContent = labels[state];
    homeEl.querySelector('#' + guideSource + 'Stop').hidden = state !== 'playing' && state !== 'paused';
    homeEl.querySelector('#' + guideSource + 'AudioStatus').textContent = state === 'error'
      ? 'Ses başlatılamadı. Cihazındaki Türkçe ses ayarlarını kontrol et.'
      : state === 'loading' ? 'Ses hazırlanıyor…' : '';
  }

  function stopGuideAudio() {
    if (guideState === 'idle') return;
    if (guideState === 'ended' || guideState === 'error') updateGuideAudio('idle');
    else guideNarrator.stop(true);
  }

  function toggleGuideAudio(source) {
    if (source !== guideSource) {
      stopGuideAudio();
      guideSource = source;
    }
    if (guideState === 'loading') return stopGuideAudio();
    if (guideState === 'playing' || guideState === 'paused') return guideNarrator.togglePause();
    guideNarrator ??= createTurkishNarratorController({ onPlaybackChange: updateGuideAudio });
    if (source === 'dossier') {
      const code = homeEl.querySelector('#btnDossierLaunch').dataset.dossierCode;
      const sim = getSims?.()?.find(item => item.code === code);
      if (sim) guideNarrator.narratePreview(sim);
    } else {
      const tip = EKIN_GRADE_TIPS[guideKey] || EKIN_GRADE_TIPS.all;
      guideNarrator.narrateGuide(tip.text, guideKey);
    }
  }

  function tipMarkup(tip, count) {
    if (!tip.dialogue) return escapeHtml(tip.text.replace('{COUNT}', String(count)));
    return tip.dialogue.map((line, i) => {
      const label = line.speaker === tip.dialogue[i - 1]?.speaker ? ' '
        : `${i ? '<br>' : ''}<strong>${escapeHtml(line.speaker)}</strong> · `;
      return `<span data-turn="${i}">${label}<span data-phrase>${escapeHtml(line.displayText??line.text)}</span></span>`;
    }).join('');
  }

  function setEkinTip(gradeKey) {
    if (!homeEl) return;
    const key = String(gradeKey);
    const tip = EKIN_GRADE_TIPS[key] || EKIN_GRADE_TIPS.all;
    const spk = homeEl.querySelector('#efHeroSpeaker');
    if (key !== guideKey) stopGuideAudio();
    guideKey = key;
    const txt = homeEl.querySelector('#efHeroMessage');
    const topicsEl = homeEl.querySelector('#efHeroTopics');
    const sims = getSims?.() || [];
    if (spk) spk.textContent = tip.speaker;
    // Keep the active transcript spans attached when the catalogue refreshes.
    if (txt && (!tip.dialogue || !txt.querySelector('[data-turn]'))) {
      txt.innerHTML = tipMarkup(tip, sims.length);
    }
    if (topicsEl) {
      const topics = tip.topics ?? [...new Set(sims.filter(sim => String(sim.grade) === key).map(sim => sim.theme))];
      topicsEl.innerHTML = topics
        .map((t) => `<button type="button" class="ef-topic-chip" data-ef-topic="${escapeHtml(t)}"><span>${escapeHtml(t)}</span></button>`)
        .join('');
    }
    homeEl.querySelectorAll('[data-ef-grade]').forEach((btn) => {
      const act = btn.dataset.efGrade === key;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-pressed', String(act));
    });
    const exploreLbl = homeEl.querySelector('#btnHeroExploreLabel');
    if (exploreLbl) {
      exploreLbl.textContent = !/^\d+$/.test(key)
        ? 'Deney Dolabını Aç'
        : `${key}. Sınıf Deneyleri`;
    }
    const fizHost = homeEl.querySelector('#efHeroFiz');
    if (fizHost) {
      const nextMood = key === 'all' ? 'idle' : (key === 'plan' ? 'guiding' : 'active');
      if (fizHost.dataset.mood !== nextMood) {
        fizHost.dataset.mood = nextMood;
        fizHost.innerHTML = makeFizFullSvg('hero-stage', { mood: nextMood, width: 128, height: 165, decorative: false, animated: false }) + FIZ_EYES;
      }
    }
  }

  function applySearchValue(rawValue, sourceEl = null) {
    const value = String(rawValue ?? '');
    const state = getAppState?.();
    if (state) state.homeSearch = value;
    const primary = homeEl?.querySelector('#homeSearch');
    const bentoInput = homeEl?.querySelector('#bentoHeroSearch');
    if (primary && primary !== sourceEl && primary.value !== value) primary.value = value;
    if (bentoInput && bentoInput !== sourceEl && bentoInput.value !== value) bentoInput.value = value;
    renderRackGrid();
  }

  function selectGrade(gradeKey) {
    const grade = String(gradeKey || 'all');
    const state = getAppState?.();
    if (state) {
      state.homeGrade = grade;
      state.homeTheme = 'all';
    }
    syncGradeChips();
    renderUnitPills();
    renderRackGrid();
  }

  function announceDesign(text) {
    const liveEl = homeEl?.querySelector('#tf7DesignLive');
    if (!liveEl) return;
    liveEl.textContent = '';
    window.requestAnimationFrame(() => {
      if (liveEl) liveEl.textContent = text;
    });
  }

  function syncDesignChrome() {
    if (!homeEl) return;
    const surface = getResolvedSurface();
    const isDark = surface === 'dark';
    const isInverted = toneOverride === 'inverted';
    activeLayout = 'optik';

    homeEl.dataset.layout = 'optik';
    homeEl.dataset.design = activeDesign.id;
    homeEl.dataset.surface = surface;
    if (classMode) homeEl.dataset.classMode = 'on';
    else delete homeEl.dataset.classMode;
    const classBtn = homeEl.querySelector('#btnHomeClassMode');
    if (classBtn) {
      classBtn.classList.toggle('is-active', classMode);
      classBtn.setAttribute('aria-pressed', String(classMode));
    }
    if (isInverted) {
      homeEl.dataset.toneOverride = 'inverted';
    } else {
      delete homeEl.dataset.toneOverride;
    }

    const homeGrid = homeEl.querySelector('#homeGrid');
    if (homeGrid) {
      homeGrid.dataset.view = catalogView;
    }

    const btn = homeEl.querySelector('#btnHomeThemeToggle');
    if (btn) {
      btn.classList.toggle('is-dark', isDark);
      btn.setAttribute('aria-pressed', String(isDark));
      const nextLabel = isDark ? 'Aydınlık moda geç' : 'Karanlık moda geç';
      btn.title = nextLabel;
      btn.setAttribute('aria-label', nextLabel);
      const ico = btn.querySelector('.tf7-theme-ico');
      const lbl = btn.querySelector('.tf7-theme-lbl');
      if (ico) ico.innerHTML = isDark ? SUN_ICON_SVG : MOON_ICON_SVG;
      if (lbl) lbl.textContent = isDark ? 'Aydınlık' : 'Karanlık';
    }

    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => refreshVisibleThumbs());
    }
  }

  function setDesign(idOrLegacy, options = {}) {
    const { announce = true } = options;
    const next = getHomeDesign(idOrLegacy);
    if (!next) return activeDesign;
    const changed = next.id !== activeDesign.id || toneOverride !== '';
    activeDesign = next;
    activeLayout = next.legacyLayout;
    toneOverride = '';
    writeSavedDesignId(activeDesign.id);
    writeSavedToneOverride('');
    if (homeEl) {
      syncDesignChrome();
      renderRackGrid();
      if (announce && changed) {
        const arch = HOME_ARCHETYPES[activeDesign.archetype]?.label || '';
        announceDesign(`Tasarım seçildi: ${activeDesign.num} ${activeDesign.name}, ${arch}`);
      }
    }
    return activeDesign;
  }

  function toggleSurfacePolarity() {
    toneOverride = toneOverride === 'inverted' ? '' : 'inverted';
    writeSavedToneOverride(toneOverride);
    syncDesignChrome();
    renderRackGrid();
    const isDarkNow = getResolvedSurface() === 'dark';
    const surfaceText = isSignatureDesign()
      ? (isDarkNow ? 'Derin Rasathane' : 'Müze Taşı')
      : (isDarkNow ? 'koyu' : 'açık');
    announceDesign(`${activeDesign.name} için ${surfaceText} yüzey etkinleştirildi.`);
  }

  function setSurfaceDark(wantDark) {
    const nativeDark = activeDesign.defaultSurface !== 'light';
    const nextOverride = Boolean(wantDark) === nativeDark ? '' : 'inverted';
    if (nextOverride === toneOverride) return;
    toneOverride = nextOverride;
    writeSavedToneOverride(toneOverride);
    if (homeEl) {
      syncDesignChrome();
      renderRackGrid();
    }
  }

  function setLayout(nextLayout) {
    if (typeof nextLayout !== 'string') return;
    setDesign(nextLayout, { showToast: false, announce: false });
  }

  // --------------------------------------------------------------------------
  // INITIAL MOUNT
  // --------------------------------------------------------------------------

  function ensureMounted() {
    if (mounted || !rootEl) return;

    const sims = getSims?.() || [];
    const totalCount = sims.length;
    const countByGrade = { all: totalCount, 9: 0, 10: 0, 11: 0, 12: 0, enrichment: 0, support: 0 };
    for (const s of sims) {
      if (countByGrade[s.grade] !== undefined) countByGrade[s.grade]++;
      if (s.enrichment) countByGrade.enrichment++;
      if (s.support) countByGrade.support++;
    }

    const gradeChipsMarkup = GRADE_CHIPS.map((g) => {
      const countBadge = g.key === 'plan'
        ? `<span class="fchip-count" id="homePlanCount">0</span>`
        : g.key === 'recent'
          ? `<span class="fchip-count" id="homeRecentCount">0</span>`
          : `<span class="fchip-count">${countByGrade[g.key] ?? 0}</span>`;
      return `<button type="button" class="fchip home-grade-btn" data-home-grade="${g.key}" aria-pressed="${g.key === 'all'}"><span>${g.label}</span>${countBadge}</button>`;
    }).join('');

    const railGradesMarkup = GRADE_CHIPS.map((g) => {
      const dot = GRADE_VAR[g.key] ? `<span class="grade-dot" style="--dot: ${GRADE_VAR[g.key]}" aria-hidden="true"></span>` : '';
      const countBadge = g.key === 'plan'
        ? `<span class="rail-count" data-rail-plan-count>0</span>`
        : g.key === 'recent'
          ? `<span class="rail-count" data-rail-recent-count>0</span>`
          : `<span class="rail-count">${countByGrade[g.key] ?? 0}</span>`;
      return `<button type="button" class="rail-grade-btn" data-rail-grade="${g.key}" aria-pressed="${g.key === 'all'}"><span class="rail-grade-left">${dot}<span>${g.label}</span></span>${countBadge}</button>`;
    }).join('');

    const initialSurface = getResolvedSurface();
    const isInverted = toneOverride === 'inverted';
    const sigGradeCounts = { '9': 0, '10': 0, '11': 0, '12': 0 };
    (getSims?.() || []).forEach((s) => {
      const key = String(s.grade);
      if (key in sigGradeCounts) sigGradeCounts[key] += 1;
    });

    const dialCounts = {
      9: sigGradeCounts['9'] || 0,
      10: sigGradeCounts['10'] || 0,
      11: sigGradeCounts['11'] || 0,
      12: sigGradeCounts['12'] || 0
    };

    const gradeDialsMarkup = ['9', '10', '11', '12'].map((g) => `
      <button type="button" class="spine-dial ef-grade-btn" data-ef-grade="${g}" data-grade="${g}" aria-pressed="false">
        <span class="spine-dial-bar" aria-hidden="true"></span>
        <span class="spine-dial-lbl">${g}. Sınıf</span>
        <span class="spine-dial-cnt">${dialCounts[g] || 0}</span>
      </button>
    `).join('');

    const stagesPlatesMarkup = SIGNATURE_STAGES.map((stage) => `
      <button type="button" class="campus-world-plate" data-portal-action="${escapeHtml(stage.action)}">
        <img src="${escapeHtml(stage.image)}" alt="${escapeHtml(stage.alt)}" decoding="sync" fetchpriority="high" />
        <span class="campus-world-overlay">
          <strong class="campus-world-title">${escapeHtml(stage.title)}</strong>
          ${stage.caption ? `<span class="campus-world-cap">${escapeHtml(stage.caption)}</span>` : ''}
        </span>
      </button>
    `).join('');

    const scholarCardsMarkup = SIGNATURE_SCHOLARS.map((scholar) => `
      <button type="button" class="hall-plaque" data-scholar-code="${escapeHtml(scholar.simCode)}" title="${escapeHtml(scholar.summary)}">
        <span class="hall-plaque-media">
          <img src="${escapeHtml(scholar.portrait)}" alt="${escapeHtml(scholar.name)}" loading="lazy" decoding="async" />
        </span>
        <span class="hall-plaque-body">
          <span class="hall-plaque-meta">
            <span class="hall-plaque-years">${escapeHtml(scholar.years)}</span>
            <span class="hall-plaque-field">${escapeHtml(scholar.field)}</span>
          </span>
          <span class="sig-scholar-name hall-plaque-name">${escapeHtml(scholar.name)}</span>
          <span class="hall-plaque-sim">${escapeHtml(scholar.simTitle)}</span>
        </span>
      </button>
    `).join('');

    const initialPreviewSim = getDailySim() || sims[0] || null;

    rootEl.innerHTML = `
      <div id="tf7Home" class="tf7-home campus-hybrid-home" data-design="${escapeHtml(activeDesign.id)}" data-layout="optik" data-surface="${initialSurface}"${isInverted ? ' data-tone-override="inverted"' : ''}>
        <!-- A. HERO CAMPUS / THEME WINDOW (10 DISTINCT THEMES · NO LIVE BENCH · NO DISCOVERY SECTION) -->
        <section id="tf7Hero" class="campus-window" aria-labelledby="homeTitle">
          <div class="campus-backdrop" aria-hidden="true">
            <img
              src="assets/home/turkiye-relief-stage.jpg"
              alt=""
              class="campus-backdrop-img"
              fetchpriority="high"
              decoding="async"
            />
            <div class="campus-backdrop-scrim"></div>
          </div>

          <div class="campus-window-inner">
            <!-- TOP COMMAND HUD WITH 10-THEME MENU -->
            <header id="tf7Nav" class="campus-hud glass-panel">
              <a href="#tf7Hero" class="hud-brand" aria-label="Fizik Laboratuvarı · Başa dön">
                ${BRAND_ASTROLABE_SVG}
                <span class="hud-brand-text">
                  <strong>Fizik Laboratuvarı</strong>
                  <span>9–12. Sınıf Fizik</span>
                </span>
              </a>

              <nav class="hud-nav" aria-label="Kampüs bölümleri">
                <a href="#tf7Rack" class="hud-nav-btn active" data-nav-experiments="true">Deney Dolabı</a>
                <button type="button" id="btnHomeOpenMuseum" class="hud-nav-btn">Bilim İnsanları Müzesi</button>
                <button type="button" id="btnHeroSandbox" class="hud-nav-btn">Deneyap Atölyesi</button>
                <button type="button" id="btnHomeMissions" class="hud-nav-btn">Görevler</button>
                <button type="button" id="btnHomeResumeSim" class="hud-nav-btn hud-nav-resume" hidden>Son Deney</button>
              </nav>

              <div class="hud-actions">
                <div class="hud-font-ctrl" role="group" aria-label="Yazı boyutu ayarı">
                  <button type="button" id="btnHomeFontDec" class="hud-font-btn" data-font-step="-1" title="Yazıyı küçült" aria-label="Yazıyı küçült">A−</button>
                  <button type="button" id="btnHomeFontReset" class="hud-font-val" data-font-reset="1" title="Varsayılan yazı boyutuna dön (100%)" aria-label="Yazı boyutunu sıfırla">100%</button>
                  <button type="button" id="btnHomeFontInc" class="hud-font-btn" data-font-step="1" title="Yazıyı büyüt" aria-label="Yazıyı büyüt">A+</button>
                </div>

                <button type="button" id="btnHomeThemeToggle" class="hud-lamp-btn${initialSurface === 'dark' ? ' is-dark' : ''}" aria-pressed="${initialSurface === 'dark'}" title="${initialSurface === 'dark' ? 'Aydınlık moda geç' : 'Karanlık moda geç'}" aria-label="${initialSurface === 'dark' ? 'Aydınlık moda geç' : 'Karanlık moda geç'}">
                  <span class="tf7-theme-ico" aria-hidden="true">${initialSurface === 'dark' ? SUN_ICON_SVG : MOON_ICON_SVG}</span>
                  <span class="tf7-theme-lbl">${initialSurface === 'dark' ? 'Aydınlık' : 'Karanlık'}</span>
                </button>

                <button type="button" id="btnHomeClassMode" class="hud-class-btn${classMode ? ' is-active' : ''}" aria-pressed="${classMode}" title="Akıllı tahta ve ders sunumu için Sınıf Modu" aria-label="Sınıf Modunu aç veya kapat">
                  <svg viewBox="0 0 20 20" width="14" height="14" fill="none" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="10" rx="1.8" stroke="currentColor" stroke-width="1.6"/><path d="M7 16.5h6M10 13.5v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
                  <span>Sınıf Modu</span>
                </button>

                <button type="button" id="btnHomeOpenCity" class="hud-city-cta">
                  ${getCampusIconEmblem('observatory', 'currentColor', 'sm')}
                  <span>Lise Kampüsü</span>
                </button>
              </div>
            </header>

            <!-- 3-ZONE ADAPTIVE HERO STAGE (ADAPTS ARCHITECTURE ACROSS ALL 10 THEMES!) -->
            <div id="tf7HeroInner" class="campus-stage">
              <!-- LEFT / GUIDE WING: EKİN & FİZ KAMPÜS REHBERİ -->
              <aside id="tf7EkinFiz" class="campus-ekin-pod glass-panel" aria-label="Ekin ve FİZ Kampüs Rehberi">
                <div class="campus-ekin-stage">
                  <svg class="spine-reticle" viewBox="0 0 240 240" fill="none" aria-hidden="true">
                    <circle cx="120" cy="120" r="102" stroke="currentColor" stroke-opacity="0.2" stroke-width="1" stroke-dasharray="3 6"/>
                    <circle cx="120" cy="120" r="70" stroke="currentColor" stroke-opacity="0.24" stroke-width="1"/>
                  </svg>
                  <div class="spine-ekin-img">
                    <div class="guide-portrait">
                      <img src="${getEkinCutoutUrl().startsWith('data:') ? getEkinCutoutUrl() : `${getEkinCutoutUrl()}?v=9.46.98`}" alt="Ekin — Lise Fizik Laboratuvar Rehberi"
                        width="512" height="1024" fetchpriority="high" decoding="sync"/>
                      ${EKIN_MOUTH}
                    </div>
                  </div>
                  <div class="spine-fiz-figure" id="efHeroFiz" data-mood="idle" title="FİZ — Deney Robotu">
                    ${FIZ_FULL_SVG}${FIZ_EYES}
                  </div>
                  <div class="spine-floor-shadow" aria-hidden="true"></div>
                </div>

                <div class="campus-ekin-console">
                  <div class="spine-ekin-top">
                    <span id="efHeroSpeaker" class="spine-speaker">${escapeHtml(EKIN_GRADE_TIPS.all.speaker)}</span>
                    ${audioControls('efHero', 'efHeroMessage')}
                  </div>
                  <div id="efHeroAudioStatus" class="ef-audio-status" role="status"></div>
                  <p id="efHeroMessage" class="spine-msg" aria-live="polite">
                    ${tipMarkup(EKIN_GRADE_TIPS.all, totalCount)}
                  </p>
                  <div class="spine-dials" role="group" aria-label="Ekin ve FİZ hızlı sınıf seçimi">
                    ${gradeDialsMarkup}
                  </div>
                  <div id="efHeroTopics" class="spine-topics" aria-label="Öne çıkan üniteler">
                    ${EKIN_GRADE_TIPS.all.topics.map((t) => `<button type="button" class="ef-topic-chip" data-ef-topic="${escapeHtml(t)}"><span>${escapeHtml(t)}</span></button>`).join('')}
                  </div>
                </div>
              </aside>

              <!-- CENTER WINDOW: TITLE · SEARCH · PRIMARY LAUNCHERS -->
              <div class="campus-centerpiece">
                <div class="campus-masthead">
                <span class="campus-eyebrow">MEB TYMM · 9–12. SINIF</span>
                <h1 id="homeTitle" class="campus-title">Fizik Laboratuvarı</h1>
                <p class="campus-lead">
                  Kavramları gözlemleyerek, deneyerek ve ölçerek öğren.
                </p>
                </div>

                <div class="campus-launcher-bar">
                <div class="campus-search-wrap">
                  <div class="campus-search-bar glass-panel">
                    ${SEARCH_ICON_SVG}
                    <input
                      id="homeSearch"
                      type="search"
                      placeholder="Deney, konu veya kazanım kodu ara (FİZ.12.3.6)…"
                      autocomplete="off"
                      aria-label="Fizik deneyi ara"
                      aria-autocomplete="list"
                      aria-controls="homeSearchSuggest"
                      aria-expanded="false"
                    >
                    <span class="search-kbd-group" aria-hidden="true"><kbd>⌘K</kbd><kbd>/</kbd></span>
                  </div>
                  <div id="homeSearchSuggest" class="campus-search-suggest glass-panel" role="listbox" aria-label="Anlık arama önerileri" hidden></div>
                </div>

                <div class="campus-quick-topics" role="group" aria-label="Hızlı konu aramaları">
                  <button type="button" class="quick-topic-chip" data-quick-topic="Serbest Düşme">Serbest Düşme</button>
                  <button type="button" class="quick-topic-chip" data-quick-topic="Ohm">Ohm Yasası</button>
                  <button type="button" class="quick-topic-chip" data-quick-topic="Mercek">Mercekler</button>
                  <button type="button" class="quick-topic-chip" data-quick-topic="Eğik Atış">Eğik Atış</button>
                  <button type="button" class="quick-topic-chip" data-quick-topic="Dalga">Dalgalar</button>
                </div>

                <div class="campus-hero-actions">
                  <button type="button" id="btnHeroDailySim" class="campus-cta-primary campus-cta-daily">
                    ${PLAY_ICON_SVG}
                    <span class="cta-daily-copy">
                      <span id="btnHeroDailyLabel">Günün Deneyi</span>
                      <span id="btnHeroDailyMeta" class="cta-daily-meta">10. Sınıf · Enerji · ~10 dk</span>
                    </span>
                  </button>
                  <a id="btnHeroExplore" href="#tf7Rack" class="campus-cta-ghost glass-panel">
                    <span id="btnHeroExploreLabel">Deney Dolabını Aç</span>
                  </a>
                  <button type="button" id="btnHeroResumeCard" class="campus-cta-ghost campus-cta-resume glass-panel" data-bento-resume="true">
                    <span id="btnHeroResumeLabel">Kaldığım Yer</span>
                  </button>
                </div>

                <div class="campus-progress-strip glass-panel" aria-label="Deney ilerleme özeti">
                  <div class="progress-strip-top">
                    <span id="homeProgressText">0 / ${totalCount} deney incelendi</span>
                    <strong id="homeProgressPct">%0</strong>
                  </div>
                  <div class="progress-strip-track" role="progressbar" id="homeProgressBar" aria-valuemin="0" aria-valuemax="${totalCount}" aria-valuenow="0">
                    <span class="progress-strip-fill" id="homeProgressFill" style="width: 0%"></span>
                  </div>
                </div>
                </div>
              </div>

              <!-- RIGHT WING: FİZİK ŞEHRİ + BİLİM TARİHİ MÜZESİ VİTRİNİ -->
              <aside class="campus-worlds-pod glass-panel" aria-label="Kampüs ve Bilim İnsanları Müzesi vitrini">
                <div class="worlds-pod-head">
                  <span class="worlds-pod-kicker">KEŞİF MEKÂNLARI</span>
                  <button type="button" class="worlds-pod-link" data-portal-action="missions">
                    <span>Görevler</span>
                    ${UI_ICONS.arrowUpRight}
                  </button>
                </div>

                <div class="campus-worlds-stack">
                  ${stagesPlatesMarkup}
                </div>

                <div class="tf7-bento-row campus-quick-trio" aria-label="Hızlı erişim modülleri">
                  <button type="button" class="bento-tile campus-trio-card is-daily" data-bento-daily="true">
                    <span class="bento-tile-copy">
                      <span class="bento-tile-kicker">Günün Deneyi</span>
                      <strong class="bento-tile-title" id="bentoDailyTitle"></strong>
                    </span>
                    <span class="bento-tile-art" aria-hidden="true">${BENTO_DAILY_ART_SVG}</span>
                  </button>

                  <button type="button" class="bento-tile campus-trio-card is-resume" data-bento-resume="true">
                    <span class="bento-tile-copy">
                      <span class="bento-tile-kicker" id="bentoResumeKicker">Önerilen Deney</span>
                      <strong class="bento-tile-title" id="bentoResumeTitle"></strong>
                    </span>
                    <span class="bento-tile-art" aria-hidden="true">${BENTO_RESUME_ART_SVG}</span>
                  </button>

                  <button type="button" class="bento-tile campus-trio-card is-city" data-portal-action="city">
                    <span class="bento-tile-copy">
                      <span class="bento-tile-kicker">Lise Kampüsü</span>
                      <strong class="bento-tile-title">Kampüs, Vadi ve Park</strong>
                    </span>
                    <span class="bento-tile-art" aria-hidden="true">${BENTO_CITY_ART_SVG}</span>
                  </button>
                </div>
              </aside>
            </div>

            <a href="#tf7Rack" id="btnHeroScrollCue" class="campus-scroll-cue" aria-label="Deney Dolabına kaydır">
              <span>Deney Dolabı</span>
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </a>
          </div>
        </section>

        <!-- B. LOWER SEAMLESS DECK (DENEYLER + LIVE DOSSIER + 5x2 BİLİME YÖN VERENLER) -->
        <main id="studioWorkspace" class="campus-lower-deck">
          <div class="campus-lower-inner">
            <!-- 1. MASTER-DETAIL SPECIMEN WORKBENCH (DENEYLER + CANLI DOSYA İNCELEYİCİ) -->
            <section id="tf7Rack" class="ws-specimen-bench" aria-labelledby="homeCatalogTitle">
              <div class="ws-bench-header" id="tf7RackHead">
                <div class="ws-bench-title-row">
                  <h2 id="homeCatalogTitle" class="tf7-sr-only" tabindex="-1">Deney Dolabı</h2>
                  <div id="tf7Count" class="ws-count-pill" aria-live="polite" hidden></div>
                </div>
              </div>

              <!-- UNIFIED FILTER + VIEW ROW (VİTRİN / DİZİN ALWAYS MERGED WITH GRADE PILLS!) -->
              <div class="ws-filter-bar">
                <div class="ws-grade-rail" role="group" aria-label="Sınıf filtresi">
                  ${gradeChipsMarkup}
                </div>
                <div class="ws-view-toggle" role="group" aria-label="Katalog görünümü">
                  <button type="button" class="ws-view-btn${catalogView === 'grid' ? ' active' : ''}" data-catalog-view="grid" aria-pressed="${catalogView === 'grid'}">${VIEW_MODE_ICONS.grid}<span>Vitrin</span></button>
                  <button type="button" class="ws-view-btn${catalogView === 'list' ? ' active' : ''}" data-catalog-view="list" aria-pressed="${catalogView === 'list'}">${VIEW_MODE_ICONS.list}<span>Dizin</span></button>
                </div>
              </div>

              <div id="homeUnitPills" class="ws-unit-ribbon" role="group" aria-label="Ünite filtresi"></div>

              <details id="homeProjects" class="ws-projects-strip" aria-label="Ünite projeleri ve bilim şenliği">
                <summary class="ws-projects-summary">
                  <span class="ws-projects-kicker">Ünite Projeleri &amp; Bilim Şenliği</span>
                  <span class="ws-projects-badge" id="homeProjectsCount">${PROJECTS.length} proje</span>
                  <span class="ws-projects-chevron" aria-hidden="true">▾</span>
                </summary>
                <div class="ws-projects-grid">
                  ${PROJECTS.map(p => `<button type="button" class="fair-launch" id="homeFair${p.id?.replace('.', '-') || (p.unit === 1 ? '' : p.unit)}" data-project="${p.id || p.unit}">
                    <strong>${p.name}</strong><span>${p.grade || 9}. sınıf · ${p.unit}. ünite</span><span>${p.stations.length} istasyon →</span>
                  </button>`).join('')}
                </div>
              </details>
              <div class="ws-master-detail">
                <div id="homeGrid" class="ws-specimen-grid" role="list" data-view="${catalogView}"></div>

                <div id="studioDossierBackdrop" class="studio-dossier-backdrop" hidden></div>
                <!-- LIVE STICKY LAB DOSSIER INSPECTOR (BOTTOM SHEET ON TABLET/MOBILE) -->
                <aside id="studioDossier" class="studio-dossier" aria-label="Seçili deney dosyası">
                  <div class="dossier-head">
                    <span id="dossierCode" class="dossier-code">${escapeHtml(initialPreviewSim?.code || 'FİZ.10.2.4')}</span>
                    <span class="dossier-head-right">
                      <span id="dossierGrade" class="dossier-grade">${initialPreviewSim ? `${initialPreviewSim.grade}. Sınıf` : '10. Sınıf'}</span>
                      <button type="button" id="btnDossierClose" class="dossier-close-btn" aria-label="Önizlemeyi kapat" title="Kapat">✕</button>
                    </span>
                  </div>
                  <h3 id="dossierTitle" class="dossier-title">${escapeHtml(initialPreviewSim?.title || 'Mekanik Enerjinin Korunumu')}</h3>
                  <span id="dossierTheme" class="dossier-theme">${escapeHtml(initialPreviewSim?.theme || 'Enerji')}</span>

                  ${audioControls('dossier', 'dossierTitle dossierContext')}
                  <div id="dossierAudioStatus" class="ef-audio-status" role="status"></div>

                  <div class="dossier-block">
                    <span class="dossier-lbl">Kazanım ve Amaç</span>
                    <p id="dossierOutcome" class="dossier-text">${escapeHtml(initialPreviewSim?.outcome || initialPreviewSim?.description || 'Bir deneyin üzerine gelerek kazanımını ve günlük hayat bağlamını burada hemen incele.')}</p>
                  </div>

                  <div class="dossier-block">
                    <span class="dossier-lbl">Günlük Hayat Bağlamı</span>
                    <p id="dossierContext" class="dossier-text">${escapeHtml(initialPreviewSim?.context || initialPreviewSim?.probe?.question || 'Deneyi açtığında canlı ölçüm tabloları, adım adım rehber ve etkileşimli görünüm hazır gelir.')}</p>
                  </div>

                  <div class="dossier-actions">
                    <button type="button" id="btnDossierLaunch" class="dossier-launch-btn" data-dossier-code="${escapeHtml(initialPreviewSim?.code || DAILY_SIM_CODE)}">
                      ${PLAY_ICON_SVG}
                      <span>Deneyi Başlat</span>
                    </button>
                    <button type="button" id="btnDossierPlan" class="dossier-plan-btn" data-dossier-code="${escapeHtml(initialPreviewSim?.code || DAILY_SIM_CODE)}" aria-pressed="false" title="Ders Planına Ekle / Çıkar">
                      <span class="dossier-plan-star" aria-hidden="true">☆</span>
                      <span class="dossier-plan-lbl">Ders Planım</span>
                    </button>
                  </div>
                  <p class="dossier-kb-hint" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> / <kbd>J</kbd><kbd>K</kbd> gezin · <kbd>Enter</kbd> başlat · <kbd>/</kbd> ara</p>
                </aside>
              </div>
            </section>

            <!-- 2. FULL 5x2 BİLİME YÖN VERENLER MÜZE DUVARI -->
            <section id="wsScholars" class="ws-hall-sec" aria-labelledby="sigLineageTitle">
              <div class="ws-sec-head">
                <div>
                  <h2 id="sigLineageTitle" class="ws-sec-title">Bilime Yön Verenler</h2>
                </div>
              </div>
              <div class="sig-lineage-track hall-grid" role="region" aria-label="Bilim insanları seçkisi">
                ${scholarCardsMarkup}
              </div>
            </section>

            <footer class="ws-footer" aria-label="Uygulama indirme ve telif bilgisi">
              <div class="ws-footer-apps">
                <div class="ws-footer-apps-head">
                  <div class="ws-footer-title-row">
                    <strong>Uygulamayı İndir</strong>
                    <span class="ws-offline-ready" role="status"><span class="ws-offline-dot" aria-hidden="true"></span>Çevrimdışı Çalışmaya Hazır</span>
                    <button type="button" id="btnPwaInstall" class="ws-pwa-install-btn" hidden>Uygulamayı Kur</button>
                  </div>
                  <span>Pardus ETAP akıllı tahta, masaüstü ve mobil platformlar</span>
                </div>
                <div class="ws-store-badges" role="group" aria-label="Platform indirme seçenekleri">
                  <button type="button" class="store-badge" data-store-badge="pardus" aria-label="Pardus ETAP için indir">
                    <svg class="store-badge-ico" viewBox="0 0 28 28" width="24" height="24" fill="none" aria-hidden="true">
                      <rect x="2" y="2" width="24" height="24" rx="6" fill="#F5A623" fill-opacity="0.18" stroke="#F5A623" stroke-width="1.4"/>
                      <circle cx="9.6" cy="10.2" r="2.1" fill="#F5A623"/>
                      <circle cx="14" cy="8.4" r="2.1" fill="#F5A623"/>
                      <circle cx="18.4" cy="10.2" r="2.1" fill="#F5A623"/>
                      <path d="M9.4 17.6c0-2.6 2.1-4.5 4.6-4.5s4.6 1.9 4.6 4.5c0 1.4-1.1 2.4-2.5 2.4h-4.2c-1.4 0-2.5-1-2.5-2.4Z" fill="#F5A623"/>
                    </svg>
                    <span class="store-badge-copy">
                      <span class="store-badge-sub">Akıllı Tahta · .deb</span>
                      <strong class="store-badge-name">Pardus ETAP</strong>
                    </span>
                  </button>

                  <button type="button" class="store-badge" data-store-badge="windows" aria-label="Windows için indir">
                    <svg class="store-badge-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                      <path d="M3 4.8 11.2 3.7v7.6H3V4.8Zm9.4-1.3L21 2.3v9h-8.6v-7.8ZM3 12.6h8.2v7.7L3 19.2v-6.6Zm9.4 0H21v9.1l-8.6-1.2v-7.9Z" fill="#38BDF8"/>
                    </svg>
                    <span class="store-badge-copy">
                      <span class="store-badge-sub">Masaüstü için</span>
                      <strong class="store-badge-name">Windows</strong>
                    </span>
                  </button>

                  <button type="button" class="store-badge" data-store-badge="google-play" aria-label="Google Play'den edin">
                    <svg class="store-badge-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                      <path d="M3.6 2.6c-.4.4-.6 1-.6 1.7v15.4c0 .7.2 1.3.6 1.7l9.2-9.4L3.6 2.6Z" fill="#38BDF8"/>
                      <path d="M16 8.8 5.2 2.5c-.6-.3-1.2-.3-1.6.1l9.2 9.4 3.2-3.2Z" fill="#34D399"/>
                      <path d="m16 15.2-3.2-3.2-9.2 9.4c.4.4 1 .4 1.6.1L16 15.2Z" fill="#F87171"/>
                      <path d="M20.4 10.9 16 8.8l-3.2 3.2 3.2 3.2 4.4-2.1c.9-.5.9-1.7 0-2.2Z" fill="#FBBF24"/>
                    </svg>
                    <span class="store-badge-copy">
                      <span class="store-badge-sub">Android için</span>
                      <strong class="store-badge-name">Google Play</strong>
                    </span>
                  </button>

                  <button type="button" class="store-badge" data-store-badge="app-store" aria-label="App Store'dan indir">
                    <svg class="store-badge-ico" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
                      <path d="M16.4 12.7c0-2.1 1.7-3.2 1.8-3.3-1-1.4-2.5-1.6-3-1.6-1.3-.1-2.5.8-3.1.8-.7 0-1.7-.7-2.7-.7-1.4 0-2.7.8-3.4 2.1-1.5 2.5-.4 6.3 1 8.3.7 1 1.5 2.1 2.6 2.1 1 0 1.4-.7 2.7-.7 1.3 0 1.6.7 2.7.7 1.1 0 1.8-1 2.5-2 .8-1.1 1.1-2.2 1.1-2.3 0-.1-2.2-.8-2.2-3.4ZM14.3 6.3c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6 1 .1 1.9-.5 2.5-1.2Z"/>
                    </svg>
                    <span class="store-badge-copy">
                      <span class="store-badge-sub">iOS ve macOS</span>
                      <strong class="store-badge-name">App Store</strong>
                    </span>
                  </button>

                  <button type="button" class="store-badge" data-store-badge="app-gallery" aria-label="AppGallery ile keşfet">
                    <svg class="store-badge-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
                      <rect x="3" y="4" width="18" height="17" rx="4.5" fill="#E11D48"/>
                      <path d="M9 9.2c0 1.8 1.3 3.2 3 3.2s3-1.4 3-3.2" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/>
                      <circle cx="9" cy="8.4" r="0.9" fill="#FFFFFF"/>
                      <circle cx="15" cy="8.4" r="0.9" fill="#FFFFFF"/>
                    </svg>
                    <span class="store-badge-copy">
                      <span class="store-badge-sub">Huawei için</span>
                      <strong class="store-badge-name">AppGallery</strong>
                    </span>
                  </button>
                </div>
                <p id="wsFooterDownloadNote" class="ws-footer-dl-note" role="status" aria-live="polite" hidden></p>
              </div>

              <div class="ws-footer-bar">
                <div class="ws-footer-left">
                  ${BRAND_ASTROLABE_SVG}
                  <span>Fizik Laboratuvarı · MEB 9–12. Sınıf</span>
                </div>
                <div class="ws-footer-copyright">© 2026 Uzm. Fiz. Öğr. Hasan BOZKURT</div>
                <div class="ws-footer-right">
                  <a href="assets/scientists/licenses.html" class="ws-footer-link">Kaynaklar ve Lisanslar</a>
                  <a href="#tf7Hero" class="ws-footer-link">Başa dön</a>
                </div>
              </div>
            </footer>
          </div>
        </main>
        <div id="tf7DesignLive" class="tf7-sr-only" aria-live="polite"></div>
      </div>
    `;

    homeEl = rootEl.querySelector('#tf7Home');
    mounted = true;

    syncDesignChrome();
    bindEvents();
    setupCardObserver();
  }

  // Master-Detail Live Dossier Inspector (pure DOM update on hover/focus — 0 GPU cost)
  function updateDossier(code) {
    if (!code || !homeEl) return;
    const sim = (getSims?.() || []).find((s) => s.code === code);
    if (!sim) return;
    const codeEl = homeEl.querySelector('#dossierCode');
    const gradeEl = homeEl.querySelector('#dossierGrade');
    const titleEl = homeEl.querySelector('#dossierTitle');
    const themeEl = homeEl.querySelector('#dossierTheme');
    const outEl = homeEl.querySelector('#dossierOutcome');
    const ctxEl = homeEl.querySelector('#dossierContext');
    const launchEl = homeEl.querySelector('#btnDossierLaunch');
    const planEl = homeEl.querySelector('#btnDossierPlan');
    const dossier = homeEl.querySelector('#studioDossier');
    if (code !== launchEl.dataset.dossierCode) {
      if (guideSource === 'dossier') stopGuideAudio();
      dossier.scrollTop = 0;
    }
    if (codeEl) codeEl.textContent = getCurriculumLabel ? getCurriculumLabel(sim) : sim.code;
    if (gradeEl) gradeEl.textContent = `${sim.grade}. Sınıf`;
    if (titleEl) titleEl.innerHTML = formatMathHTML(sim.title);
    if (themeEl) themeEl.textContent = sim.theme || 'Genel Fizik';
    if (outEl) outEl.innerHTML = formatMathHTML(sim.outcome || sim.description || '');
    if (ctxEl) ctxEl.innerHTML = formatMathHTML(sim.context || sim.probe?.question || 'Deneyi başlattığında canlı grafik, ölçüm defteri ve etkileşimli görünüm hazır açılır.');
    if (launchEl) launchEl.dataset.dossierCode = sim.code;
    if (planEl) {
      const st = getAppState?.() || {};
      const inPlan = Array.isArray(st.lessonPlan) && st.lessonPlan.includes(sim.code);
      planEl.dataset.dossierCode = sim.code;
      planEl.setAttribute('aria-pressed', String(inPlan));
      planEl.classList.toggle('is-planned', inPlan);
      const starSpan = planEl.querySelector('.dossier-plan-star');
      const lblSpan = planEl.querySelector('.dossier-plan-lbl');
      if (starSpan) starSpan.textContent = inPlan ? '★' : '☆';
      if (lblSpan) lblSpan.textContent = inPlan ? 'Planda' : 'Planla';
    }
    dossier.dataset.grade = String(sim.grade || '');
  }

  function closeDossierSheet({ restoreFocus = true } = {}) {
    const dossier = homeEl.querySelector('#studioDossier');
    const backdrop = homeEl.querySelector('#studioDossierBackdrop');
    if (guideSource === 'dossier') stopGuideAudio();
    const wasOpen = Boolean(dossier?.classList.contains('is-sheet-open'));
    dossier?.classList.remove('is-sheet-open');
    if (backdrop) backdrop.hidden = true;
    const prev = lastDossierTriggerEl;
    lastDossierTriggerEl = null;
    if (restoreFocus && wasOpen && prev && document.body.contains(prev)) {
      prev.focus?.({ preventScroll: true });
    }
  }

  function hideSearchSuggest() {
    const box = homeEl?.querySelector('#homeSearchSuggest');
    const inp = homeEl?.querySelector('#homeSearch');
    if (box) box.hidden = true;
    if (inp) inp.setAttribute('aria-expanded', 'false');
    suggestActiveIndex = -1;
  }

  function renderSearchSuggest(rawQuery) {
    if (!homeEl) return;
    const box = homeEl.querySelector('#homeSearchSuggest');
    const inp = homeEl.querySelector('#homeSearch');
    if (!box || !inp) return;
    const q = String(rawQuery || '').trim();
    if (!q) {
      hideSearchSuggest();
      return;
    }
    const matcher = createCatalogueMatcher(q);
    const matches = (getSims?.() || []).filter(matcher).slice(0, 6);
    if (!matches.length) {
      box.innerHTML = `<div class="suggest-empty">Eşleşen deney bulunamadı.</div>`;
      box.hidden = false;
      inp.setAttribute('aria-expanded', 'true');
      suggestActiveIndex = -1;
      return;
    }
    suggestActiveIndex = -1;
    box.innerHTML = matches.map((s, idx) => {
      const codeLbl = getCurriculumLabel ? getCurriculumLabel(s) : s.code;
      return `<button type="button" class="suggest-item" role="option" data-suggest-idx="${idx}" data-suggest-code="${escapeHtml(s.code)}" aria-selected="false">
        <span class="suggest-dot" style="--dot:${GRADE_VAR[s.grade] || 'var(--accent)'}" aria-hidden="true"></span>
        <span class="suggest-body">
          <strong>${formatMathHTML(s.title)}</strong>
          <span>${escapeHtml(codeLbl)} · ${escapeHtml(s.grade)}. Sınıf · ${escapeHtml(s.theme || 'Fizik')}</span>
        </span>
      </button>`;
    }).join('');
    box.hidden = false;
    inp.setAttribute('aria-expanded', 'true');
  }

  function setClassMode(next) {
    classMode = Boolean(next);
    try {
      if (classMode) window.localStorage?.setItem('tymm_home_class_mode_v1', '1');
      else window.localStorage?.removeItem('tymm_home_class_mode_v1');
    } catch (_) {
      // Ignore storage errors
    }
    syncDesignChrome();
    if (classMode) {
      document.documentElement?.requestFullscreen?.().catch(() => {});
      announceDesign('Sınıf Modu etkinleştirildi.');
    } else {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      announceDesign('Sınıf Modu kapatıldı.');
    }
  }

  function scrollToRack() {
    const title = homeEl?.querySelector('#homeCatalogTitle');
    const rack = homeEl?.querySelector('#tf7Rack');
    (title || rack)?.scrollIntoView?.({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    title?.focus?.({ preventScroll: true });
  }

  function updateKbCardHighlight(nextIdx) {
    const grid = homeEl?.querySelector('#homeGrid');
    if (!grid) return;
    const cards = [...grid.querySelectorAll('.home-card[data-sim-code]')];
    if (!cards.length) return;
    const clamped = Math.max(0, Math.min(cards.length - 1, nextIdx));
    kbActiveIndex = clamped;
    cards.forEach((c, i) => c.classList.toggle('is-kb-active', i === clamped));
    const activeCard = cards[clamped];
    activeCard.scrollIntoView?.({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    updateDossier(activeCard.dataset.simCode);
  }

  function bindEvents() {
    homeEl.querySelector('#btnHomeResumeSim')?.addEventListener('click', () => {
      const last = getLastVisitedSim?.();
      if (last) onResumeLastSim?.(last);
    });

    homeEl.querySelector('[data-nav-experiments]')?.addEventListener('click', () => {
      selectGrade('all');
      applySearchValue('');
    });

    const bindHoverPreload = (el, fn) => {
      if (!el || typeof fn !== 'function') return;
      const trigger = () => fn();
      el.addEventListener('pointerenter', trigger, { once: true, passive: true });
      el.addEventListener('focus', trigger, { once: true, passive: true });
    };
    const btnOpenCity = homeEl.querySelector('#btnHomeOpenCity');
    const btnOpenMuseum = homeEl.querySelector('#btnHomeOpenMuseum');
    btnOpenCity?.addEventListener('click', () => onOpenCity?.());
    btnOpenMuseum?.addEventListener('click', () => onOpenMuseum?.());
    bindHoverPreload(btnOpenMuseum, onPreloadMuseum);
    homeEl.querySelector('#btnHeroSandbox')?.addEventListener('click', () => onOpenSandbox?.());
    homeEl.querySelector('#btnHomeMissions')?.addEventListener('click', () => onOpenMissions?.());
    homeEl.querySelector('#btnHeroDailySim')?.addEventListener('click', launchDailySim);

    homeEl.querySelector('#btnHomeThemeToggle')?.addEventListener('click', toggleSurfacePolarity);
    homeEl.querySelector('#btnHomeClassMode')?.addEventListener('click', () => setClassMode(!classMode));
    bindFontScaleControls(homeEl);

    homeEl.querySelector('#btnHeroExplore')?.addEventListener('click', (e) => {
      e.preventDefault();
      scrollToRack();
    });
    homeEl.querySelector('#btnHeroScrollCue')?.addEventListener('click', (e) => {
      e.preventDefault();
      scrollToRack();
    });

    const pwaBtn = homeEl.querySelector('#btnPwaInstall');
    pwaBtn?.addEventListener('click', async () => {
      if (deferredInstallPrompt) {
        try {
          deferredInstallPrompt.prompt();
          await deferredInstallPrompt.userChoice;
        } catch (_) {
          // Ignore cancelled prompt
        }
        deferredInstallPrompt = null;
        pwaBtn.hidden = true;
      }
    });

    const suggestBox = homeEl.querySelector('#homeSearchSuggest');
    suggestBox?.addEventListener('click', (e) => {
      const item = e.target.closest('[data-suggest-code]');
      if (!item) return;
      const code = item.dataset.suggestCode;
      const sim = (getSims?.() || []).find((s) => s.code === code);
      hideSearchSuggest();
      if (sim) onSelectSim?.(sim);
    });

    const STORE_BADGE_NOTES = {
      pardus: 'Pardus ETAP 19/23 akıllı tahtalar için .deb kurulum paketi ve taşınabilir sürüm dağıtım klasöründe hazırdır.',
      windows: 'Windows masaüstünde tarayıcı adres çubuğundaki "Uygulamayı Yükle" simgesinden tek tıkla kurabilirsiniz.',
      'google-play': 'Android cihazlarda Chrome menüsünden "Ana Ekrana Ekle / Uygulamayı Yükle" ile çevrimdışı uygulama olarak kurabilirsiniz.',
      'app-store': 'iPhone, iPad ve macOS cihazlarda Safari "Paylaş → Ana Ekrana Ekle" seçeneğiyle doğrudan uygulama gibi kullanabilirsiniz.',
      'app-gallery': 'Huawei cihazlarda tarayıcı menüsünden "Ana Ekrana Ekle" seçeneğiyle çevrimdışı uygulama olarak kurabilirsiniz.'
    };
    const dlNoteEl = homeEl.querySelector('#wsFooterDownloadNote');
    homeEl.querySelectorAll('[data-store-badge]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.storeBadge;
        if (dlNoteEl && STORE_BADGE_NOTES[key]) {
          dlNoteEl.textContent = STORE_BADGE_NOTES[key];
          dlNoteEl.hidden = false;
        }
      });
    });

    // Shortcut tiles (Bento + Workspace top daily trigger)
    homeEl.querySelectorAll('[data-bento-daily]').forEach((btn) => {
      btn.addEventListener('click', launchDailySim);
    });

    homeEl.querySelectorAll('[data-bento-resume]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const { sim, isResume } = getResumeOrSuggestedSim();
        if (!sim) return;
        if (isResume && onResumeLastSim) onResumeLastSim(sim);
        else onSelectSim?.(sim);
      });
    });


    homeEl.querySelectorAll('[data-sig-grade-jump]').forEach((bay) => {
      bay.addEventListener('click', () => {
        const grade = bay.dataset.sigGradeJump;
        if (grade) selectGrade(grade);
        const title = homeEl.querySelector('#homeCatalogTitle');
        title?.scrollIntoView?.({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
        title?.focus?.({ preventScroll: true });
      });
    });

    const lineageTrack = homeEl.querySelector('.sig-lineage-track');
    const scrollLineage = (dir) => {
      if (!lineageTrack) return;
      const step = Math.max(220, Math.round(lineageTrack.clientWidth * 0.72));
      lineageTrack.scrollBy({
        left: dir * step,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth'
      });
    };
    homeEl.querySelector('#btnLineagePrev')?.addEventListener('click', () => scrollLineage(-1));
    homeEl.querySelector('#btnLineageNext')?.addEventListener('click', () => scrollLineage(1));
    lineageTrack?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-scholar-code]');
      if (!btn) return;
      const code = btn.dataset.scholarCode;
      const sims = getSims?.() || [];
      const match = sims.find((s) => s.code === code);
      if (match) onSelectSim?.(match);
    });

    homeEl.querySelectorAll('[data-catalog-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setCatalogView(btn.dataset.catalogView || 'grid');
      });
    });

    homeEl.querySelectorAll('[data-portal-action]').forEach((card) => {
      const action = card.dataset.portalAction;
      if (action === 'tua' || action === 'ty100') bindHoverPreload(card, onPreloadCity);
      else if (action === 'museum') bindHoverPreload(card, onPreloadMuseum);
      card.addEventListener('click', () => {
        if (action === 'city') onOpenCity?.();
        else if (action === 'campus') onOpenCampus?.();
        else if (action === 'museum') onOpenMuseum?.();
        else if (action === 'tua') onOpenTua?.();
        else if (action === 'ty100') onOpenTy100?.();
        else if (action === 'sandbox') onOpenSandbox?.();
        else if (action === 'missions') onOpenMissions?.();
      });
    });

    for (const prefix of ['efHero', 'dossier']) {
      const play = homeEl.querySelector('#' + prefix + 'Audio');
      play.addEventListener('click', () => toggleGuideAudio(prefix));
      homeEl.querySelector('#' + prefix + 'Stop').addEventListener('click', () => {
        stopGuideAudio();
        play.focus({ preventScroll: true });
      });
    }

    // Ekin & FİZ quick grade picker
    homeEl.querySelectorAll('[data-ef-grade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectGrade(btn.dataset.efGrade || 'all');
      });
    });

    // Ekin & FİZ unit topic quick-filter chips
    homeEl.querySelector('#efHeroTopics')?.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-ef-topic]');
      if (!chip) return;
      const topic = chip.dataset.efTopic || 'all';
      const state = getAppState?.();
      if (state) state.homeTheme = topic;
      renderUnitPills();
      renderRackGrid();
      homeEl.querySelector('#tf7Rack')?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start'
      });
    });

    homeEl.querySelector('.campus-quick-topics')?.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-quick-topic]');
      if (!chip) return;
      const q = chip.dataset.quickTopic || '';
      applySearchValue(q);
      homeEl.querySelector('#tf7Rack')?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start'
      });
    });

    // Synced search inputs (toolbar #homeSearch + bento inline #bentoHeroSearch)
    [homeEl.querySelector('#homeSearch'), homeEl.querySelector('#bentoHeroSearch')]
      .filter(Boolean)
      .forEach((inputEl) => {
        inputEl.addEventListener('input', () => {
          applySearchValue(inputEl.value, inputEl);
          if (inputEl.id === 'homeSearch') renderSearchSuggest(inputEl.value);
        });
        inputEl.addEventListener('focus', () => {
          if (inputEl.id === 'homeSearch' && inputEl.value.trim()) renderSearchSuggest(inputEl.value);
        });
        inputEl.addEventListener('blur', () => {
          if (inputEl.id === 'homeSearch') window.setTimeout(() => hideSearchSuggest(), 160);
        });
        inputEl.addEventListener('keydown', (e) => {
          if (inputEl.id === 'homeSearch') {
            const box = homeEl.querySelector('#homeSearchSuggest');
            const items = box && !box.hidden ? [...box.querySelectorAll('[data-suggest-code]')] : [];
            if (e.key === 'ArrowDown' && items.length) {
              e.preventDefault();
              suggestActiveIndex = (suggestActiveIndex + 1) % items.length;
              items.forEach((it, i) => {
                it.classList.toggle('is-active', i === suggestActiveIndex);
                it.setAttribute('aria-selected', String(i === suggestActiveIndex));
              });
              return;
            }
            if (e.key === 'ArrowUp' && items.length) {
              e.preventDefault();
              suggestActiveIndex = (suggestActiveIndex - 1 + items.length) % items.length;
              items.forEach((it, i) => {
                it.classList.toggle('is-active', i === suggestActiveIndex);
                it.setAttribute('aria-selected', String(i === suggestActiveIndex));
              });
              return;
            }
            if (e.key === 'Enter' && items.length) {
              e.preventDefault();
              const chosen = items[suggestActiveIndex >= 0 ? suggestActiveIndex : 0];
              const sim = (getSims?.() || []).find((s) => s.code === chosen?.dataset.suggestCode);
              hideSearchSuggest();
              if (sim) onSelectSim?.(sim);
              return;
            }
          }
          if (e.key === 'Escape') {
            hideSearchSuggest();
            if (inputEl.value) {
              applySearchValue('');
            } else {
              inputEl.blur();
            }
          }
        });
      });

    // Toolbar grade filter chips + Workspace sidebar grade items
    homeEl.querySelectorAll('.home-grade-btn').forEach((btn) => {
      btn.addEventListener('click', () => selectGrade(btn.dataset.homeGrade || 'all'));
    });

    homeEl.querySelectorAll('[data-rail-grade]').forEach((btn) => {
      btn.addEventListener('click', () => selectGrade(btn.dataset.railGrade || 'all'));
    });

    const openDossierSheet = (code, triggerEl = null) => {
      if (code) updateDossier(code);
      const dossier = homeEl.querySelector('#studioDossier');
      const backdrop = homeEl.querySelector('#studioDossierBackdrop');
      if (!dossier) return;
      lastDossierTriggerEl = triggerEl || document.activeElement;
      dossier.classList.add('is-sheet-open');
      if (backdrop) backdrop.hidden = false;
      homeEl.querySelector('#btnDossierClose')?.focus?.({ preventScroll: true });
    };

    homeEl.querySelector('#btnDossierClose')?.addEventListener('click', () => closeDossierSheet({ restoreFocus: true }));
    homeEl.querySelector('#studioDossierBackdrop')?.addEventListener('click', () => closeDossierSheet({ restoreFocus: true }));

    homeEl.querySelector('#btnDossierLaunch')?.addEventListener('click', (e) => {
      const code = e.currentTarget.dataset.dossierCode;
      const sim = (getSims?.() || []).find((s) => s.code === code);
      closeDossierSheet({ restoreFocus: false });
      if (sim) onSelectSim?.(sim);
    });

    homeEl.querySelector('#btnDossierPlan')?.addEventListener('click', (e) => {
      const code = e.currentTarget.dataset.dossierCode;
      if (!code) return;
      onTogglePlan?.(code);
      updateDossier(code);
    });

    // Delegated card grid clicks + hover/focus dossier sync
    const grid = homeEl.querySelector('#homeGrid');
    if (grid) {
      grid.addEventListener('pointerover', (e) => {
        const card = e.target.closest('.home-card[data-sim-code]');
        if (!card || card.contains(e.relatedTarget) || e.pointerType === 'touch') return;
        // Passing over another card on the way to the player should not change the selection.
        clearTimeout(dossierHoverTimer);
        dossierHoverTimer = setTimeout(() => updateDossier(card.dataset.simCode), 160);
      }, { passive: true });
      grid.addEventListener('pointerleave', () => clearTimeout(dossierHoverTimer));
      grid.addEventListener('focusin', (e) => {
        clearTimeout(dossierHoverTimer);
        const card = e.target.closest('.home-card[data-sim-code]');
        if (card) updateDossier(card.dataset.simCode);
      });
      grid.addEventListener('click', (e) => {
        const starBtn = e.target.closest('.home-card-star');
        if (starBtn) {
          e.stopPropagation();
          const code = starBtn.dataset.planCode;
          if (code) onTogglePlan?.(code);
          return;
        }

        const previewBtn = e.target.closest('.home-card-preview');
        if (previewBtn) {
          e.stopPropagation();
          const code = previewBtn.dataset.previewCode || previewBtn.closest('.home-card')?.dataset.simCode;
          if (code) openDossierSheet(code, previewBtn);
          return;
        }

        const resetBtn = e.target.closest('[data-tf7-reset-filters]');
        if (resetBtn) {
          applySearchValue('');
          selectGrade('all');
          return;
        }

        const trigger = e.target.closest('.home-card-launch, .unit-title-btn, .unit-screen');
        if (!trigger) return;
        const card = trigger.closest('.home-card');
        const code = trigger.dataset.launchCode || card?.dataset.simCode;
        if (!code) return;
        const sims = getSims?.() || [];
        const sim = sims.find((s) => s.code === code);
        if (sim) onSelectSim?.(sim);
      });
    }
  }

  function setupCardObserver() {
    if (typeof IntersectionObserver === 'undefined') return;
    if (cardObserver) cardObserver.disconnect();

    cardObserver = new IntersectionObserver(
      (entries) => {
        const activeTheme = getActiveThumbTheme();
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const slot = entry.target;
          const meta = cardMetaMap.get(slot);
          if (meta && (!meta.drawnOnce || meta.theme !== activeTheme)) {
            const canvas = ensureThumbCanvas(slot);
            if (canvas) renderRealSimThumb(canvas, meta);
          }
        }
      },
      { rootMargin: '260px 0px', threshold: 0.01 }
    );
  }

  // --------------------------------------------------------------------------
  // PARTIAL DOM UPDATES
  // --------------------------------------------------------------------------

  function syncTheme() {
    if (!homeEl) return;
    const prevSurface = homeEl.dataset.surface;
    const nextSurface = getResolvedSurface();
    syncDesignChrome();

    if (prevSurface && prevSurface !== nextSurface && mounted) {
      const grid = homeEl.querySelector('#homeGrid');
      if (grid && grid.children.length > 0) {
        renderRackGrid();
      }
    }
  }

  function syncBentoTiles() {
    if (!homeEl) return;
    const daily = getDailySim();
    const dailyTitle = homeEl.querySelector('#bentoDailyTitle');
    if (dailyTitle) dailyTitle.textContent = daily ? daily.title : 'Deneyi Aç';
    const dailyMeta = homeEl.querySelector('#btnHeroDailyMeta');
    const dailyBtn = homeEl.querySelector('#btnHeroDailySim');
    if (daily) {
      if (dailyMeta) dailyMeta.textContent = `${daily.grade}. Sınıf · ${daily.theme || 'Fizik'} · ~10 dk`;
      if (dailyBtn) dailyBtn.title = `Günün Deneyi: ${daily.title}`;
    }

    const totalSims = (getSims?.() || []).length;
    const readVisited = getVisitedSims || getVisitedCodes;
    const visitedRaw = readVisited?.();
    const visitedCount = visitedRaw instanceof Set ? visitedRaw.size : (Array.isArray(visitedRaw) ? visitedRaw.length : 0);
    const pct = totalSims > 0 ? Math.min(100, Math.round((visitedCount / totalSims) * 100)) : 0;
    const pText = homeEl.querySelector('#homeProgressText');
    const pPct = homeEl.querySelector('#homeProgressPct');
    const pBar = homeEl.querySelector('#homeProgressBar');
    const pFill = homeEl.querySelector('#homeProgressFill');
    if (pText) pText.textContent = `${visitedCount} / ${totalSims} deney incelendi`;
    if (pPct) pPct.textContent = `%${pct}`;
    if (pBar) {
      pBar.setAttribute('aria-valuemax', String(totalSims));
      pBar.setAttribute('aria-valuenow', String(visitedCount));
    }
    if (pFill) pFill.style.width = `${pct}%`;

    const { sim: resumeSim, isResume } = getResumeOrSuggestedSim();
    const kickerEl = homeEl.querySelector('#bentoResumeKicker');
    const resumeTitle = homeEl.querySelector('#bentoResumeTitle');
    if (kickerEl) kickerEl.textContent = isResume ? 'Kaldığım Yer' : 'Önerilen Deney';
    if (resumeTitle) resumeTitle.textContent = resumeSim ? resumeSim.title : 'Deney Seç';
    homeEl.querySelectorAll('[data-resume-kicker]').forEach((el) => {
      el.textContent = isResume ? 'Kaldığım yer' : 'Önerilen deney';
    });
    homeEl.querySelectorAll('[data-resume-title]').forEach((el) => {
      el.textContent = resumeSim ? resumeSim.title : 'Deney seç';
    });
    const heroResumeBtn = homeEl.querySelector('#btnHeroResumeCard');
    if (heroResumeBtn) {
      const resumeCode = resumeSim ? (getCurriculumLabel ? getCurriculumLabel(resumeSim) : resumeSim.code) : '';
      const hint = isResume && resumeSim
        ? `Kaldığım Yer: ${resumeCode} — ${resumeSim.title}`
        : (resumeSim ? `Kaldığım Yer (önerilen: ${resumeCode} — ${resumeSim.title})` : 'Kaldığım Yer');
      heroResumeBtn.title = hint;
      heroResumeBtn.setAttribute('aria-label', hint);
    }
  }

  function syncNavState() {
    if (!homeEl) return;
    const resumeBtn = homeEl.querySelector('#btnHomeResumeSim');
    if (resumeBtn) {
      const last = getLastVisitedSim?.();
      resumeBtn.hidden = !last;
      if (last) {
        resumeBtn.title = `Son deney: ${last.title}`;
        resumeBtn.textContent = 'Son Deney';
      }
    }
    syncBentoTiles();
    syncTheme();
  }

  function syncGradeChips() {
    if (!homeEl) return;
    const state = getAppState?.() || {};
    const activeGrade = String(state.homeGrade ?? 'all');
    setEkinTip(activeGrade);
    const planLen = Array.isArray(state.lessonPlan) ? state.lessonPlan.length : 0;
    const readVisitedSims = getVisitedSims || getVisitedCodes;
    const recentLen = Array.isArray(readVisitedSims?.()) ? readVisitedSims().length : 0;

    const planCountEl = homeEl.querySelector('#homePlanCount');
    if (planCountEl) planCountEl.textContent = String(planLen);
    homeEl.querySelectorAll('[data-rail-plan-count]').forEach((el) => {
      el.textContent = String(planLen);
    });
    const recentCountEl = homeEl.querySelector('#homeRecentCount');
    if (recentCountEl) recentCountEl.textContent = String(recentLen);
    homeEl.querySelectorAll('[data-rail-recent-count]').forEach((el) => {
      el.textContent = String(recentLen);
    });

    homeEl.querySelectorAll('.home-grade-btn').forEach((btn) => {
      const isAct = btn.dataset.homeGrade === activeGrade;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-pressed', String(isAct));
    });

    homeEl.querySelectorAll('[data-rail-grade]').forEach((btn) => {
      const isAct = btn.dataset.railGrade === activeGrade;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-pressed', String(isAct));
    });
  }

  function renderUnitPills() {
    if (!homeEl) return;
    const container = homeEl.querySelector('#homeUnitPills');
    if (!container) return;

    const sims = getSims?.() || [];
    const state = getAppState?.() || {};
    const activeGrade = String(state.homeGrade ?? 'all');
    const activeTheme = state.homeTheme || 'all';

    if (activeGrade === 'plan' || activeGrade === 'recent') {
      container.innerHTML = '';
      return;
    }

    const scoped = activeGrade === 'all'
      ? sims
      : activeGrade === 'enrichment'
        ? sims.filter((s) => Boolean(s.enrichment))
        : activeGrade === 'support'
          ? sims.filter((s) => Boolean(s.support))
          : sims.filter((s) => String(s.grade) === activeGrade);
    const themeCounts = new Map();
    for (const s of scoped) {
      const t = s.theme || 'Genel';
      themeCounts.set(t, (themeCounts.get(t) || 0) + 1);
    }

    if (themeCounts.size <= 1) {
      container.innerHTML = '';
      return;
    }

    const pills = [
      `<button type="button" class="unit-pill${activeTheme === 'all' ? ' active' : ''}" data-unit="all" aria-pressed="${activeTheme === 'all'}">Tüm Üniteler</button>`
    ];
    for (const [theme, count] of themeCounts.entries()) {
      const isAct = activeTheme === theme;
      pills.push(
        `<button type="button" class="unit-pill${isAct ? ' active' : ''}" data-unit="${escapeHtml(theme)}" aria-pressed="${isAct}">${escapeHtml(theme)} <span class="unit-pill-count">${count}</span></button>`
      );
    }
    container.innerHTML = pills.join('');

    container.querySelectorAll('.unit-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        const st = getAppState?.();
        const unit = pill.dataset.unit || 'all';
        if (st) st.homeTheme = unit;
        renderUnitPills();
        renderRackGrid();
        const escaped = (typeof CSS !== 'undefined' && CSS.escape)
          ? CSS.escape(unit)
          : unit.replace(/["\\]/g, '\\$&');
        container.querySelector(`.unit-pill[data-unit="${escaped}"]`)?.focus();
      });
    });
  }

  function getFilteredSims() {
    const sims = getSims?.() || [];
    const state = getAppState?.() || {};
    const activeGrade = String(state.homeGrade ?? 'all');
    const activeTheme = state.homeTheme || 'all';
    const planSet = new Set(Array.isArray(state.lessonPlan) ? state.lessonPlan : []);
    const matcher = createCatalogueMatcher(state.homeSearch || '');

    if (activeGrade === 'recent') {
      const readVisitedSims = getVisitedSims || getVisitedCodes;
      const visitedList = Array.isArray(readVisitedSims?.()) ? readVisitedSims() : [];
      const simByCode = new Map(sims.map((s) => [s.code, s]));
      const ordered = [];
      for (let i = visitedList.length - 1; i >= 0; i -= 1) {
        const sim = simByCode.get(visitedList[i]);
        if (sim && matcher(sim)) ordered.push(sim);
      }
      return ordered;
    }

    return sims.filter((s) => {
      if (activeGrade === 'plan') {
        if (!planSet.has(s.code)) return false;
      } else {
        if (activeGrade === 'enrichment') {
          if (!s.enrichment) return false;
        } else if (activeGrade === 'support') {
          if (!s.support) return false;
        } else if (activeGrade !== 'all' && String(s.grade) !== activeGrade) {
          return false;
        }
        if (activeTheme !== 'all' && (s.theme || 'Genel') !== activeTheme) return false;
      }
      return matcher(s);
    });
  }

  function renderRackGrid() {
    if (!homeEl) return;
    const grid = homeEl.querySelector('#homeGrid');
    if (!grid) return;

    const sims = getSims?.() || [];
    clearTimeout(dossierHoverTimer);
    const filtered = getFilteredSims();
    const selected = homeEl.querySelector('#btnDossierLaunch').dataset.dossierCode;
    if (!filtered.some(sim => sim.code === selected)) {
      if (filtered.length) updateDossier(filtered[0].code);
      else if (guideSource === 'dossier') stopGuideAudio();
    }
    const state = getAppState?.() || {};
    const planSet = new Set(Array.isArray(state.lessonPlan) ? state.lessonPlan : []);
    const readVisitedSims = getVisitedSims || getVisitedCodes;
    const visitedRaw = readVisitedSims?.();
    const visitedSet = visitedRaw instanceof Set ? visitedRaw : new Set(Array.isArray(visitedRaw) ? visitedRaw : []);
    const isUnfiltered =
      String(state.homeGrade ?? 'all') === 'all' &&
      (state.homeTheme || 'all') === 'all' &&
      !String(state.homeSearch || '').trim();

    const projects = homeEl.querySelector('#homeProjects');
    if (projects) {
      const units = new Set(filtered.filter(sim => sim.study).map(sim => sim.projectUnit || 1));
      const showAllProjects = isUnfiltered;
      projects.hidden = !showAllProjects && !units.size;
      let visibleCount = 0;
      projects.querySelectorAll('[data-project]').forEach(button => {
        const unit = button.dataset.project.includes('.') ? button.dataset.project : Number(button.dataset.project);
        const isHidden = projects.hidden || (!showAllProjects && !units.has(unit));
        button.hidden = isHidden;
        if (!isHidden) visibleCount += 1;
        button.onclick = () => onOpenFair?.(unit);
      });
      const countBadge = projects.querySelector('#homeProjectsCount');
      if (countBadge) countBadge.textContent = `${visibleCount} proje`;
      if (!showAllProjects && visibleCount > 0 && visibleCount <= 2) {
        projects.open = true;
      } else if (showAllProjects) {
        projects.open = false;
      }
    }
    kbActiveIndex = -1;
    const countEl = homeEl.querySelector('#tf7Count');
    const headEl = homeEl.querySelector('#tf7RackHead');
    const isFiltered = filtered.length !== sims.length;
    if (countEl) {
      countEl.hidden = !isFiltered;
      countEl.textContent = isFiltered ? `${filtered.length} / ${sims.length}` : '';
    }
    if (headEl) {
      headEl.classList.toggle('has-count', isFiltered);
    }

    if (cardObserver) {
      cardObserver.disconnect();
    }

    if (!filtered.length) {
      const noSearch = !String(state.homeSearch || '').trim();
      const isPlanEmpty = String(state.homeGrade) === 'plan' && noSearch;
      const isRecentEmpty = String(state.homeGrade) === 'recent' && noSearch;
      const emptyTitle = isPlanEmpty
        ? 'Ders planında henüz deney yok.'
        : isRecentEmpty
          ? 'Henüz incelediğin bir deney yok.'
          : 'Aramayla eşleşen deney bulunamadı.';
      const emptyBody = isPlanEmpty
        ? 'Herhangi bir deney kartındaki yer imine basarak ders akışını oluşturabilirsin.'
        : isRecentEmpty
          ? 'Herhangi bir deneyi açtığında en son incelediklerin burada kronolojik olarak listelenir.'
          : 'Farklı bir anahtar kelime dene veya sınıf/ünite filtrelerini sıfırla.';
      grid.innerHTML = `
        <div class="rack-empty" role="status">
          <strong>${emptyTitle}</strong>
          <p>${emptyBody}</p>
          <button type="button" class="btn primary small" data-tf7-reset-filters>Filtreleri Sıfırla</button>
        </div>
      `;
      return;
    }

    // In Observatory (unfiltered), promote last-visited or daily sim to slot 0 without changing card count.
    let ordered = filtered;
    let featuredCode = null;
    let featuredLabel = '';
    if (activeDesign.archetype === 'cockpit' && isUnfiltered) {
      const last = getLastVisitedSim?.();
      const candidate = last || getDailySim() || filtered[0];
      const idx = candidate ? filtered.findIndex((s) => s.code === candidate.code) : -1;
      if (idx >= 0) {
        featuredCode = filtered[idx].code;
        featuredLabel = last ? 'Kaldığın Yerden Devam Et' : 'Öne Çıkan Deney';
        if (idx > 0) {
          ordered = [filtered[idx], ...filtered.slice(0, idx), ...filtered.slice(idx + 1)];
        }
      }
    }

    const frag = document.createDocumentFragment();

    ordered.forEach((sim) => {
      const dotColor = GRADE_VAR[sim.grade] || 'var(--accent)';
      const codeLabel = getCurriculumLabel ? getCurriculumLabel(sim) : sim.code;
      const metaSummary = getCatalogueMetadata ? getCatalogueMetadata(sim) : `${sim.grade}. sınıf · ${sim.theme || ''}`;
      const desc = sim.outcome || sim.context || sim.description || metaSummary;
      const inPlan = planSet.has(sim.code);
      const isVisited = visitedSet.has(sim.code);
      const isFeatured = Boolean(featuredCode && sim.code === featuredCode);
      const enrichText = enrichmentBadgeText(sim, { compact: true });
      const enrichCls = sim.enrichmentOnly ? (sim.fenLisesi ? 'enrich-pill is-fl' : 'enrich-pill') : 'enrich-pill is-inline';
      const supportText = supportBadgeText(sim, { compact: true });
      const supportCls = sim.supportOnly ? 'support-pill' : 'support-pill is-inline';

      const card = document.createElement('article');
      card.className = `unit home-card${isFeatured ? ' is-featured' : ''}`;
      card.setAttribute('role', 'listitem');
      card.dataset.simCode = sim.code;
      card.dataset.grade = String(sim.grade || '');

      card.innerHTML = `
        <div class="unit-screen" title="Deneyi aç: ${escapeHtml(sim.title)}">
          <div class="unit-canvas-slot" aria-hidden="true"></div>
        </div>

        <div class="unit-body">
          <div class="unit-code-row">
            <span class="unit-meta-left">
              ${isFeatured
                ? `<span class="unit-featured-badge">${PLAY_ICON_SVG}<span>${featuredLabel}</span></span>`
                : `<span class="grade-dot" style="--dot: ${dotColor}" aria-hidden="true"></span>`}
              <span class="unit-code">${escapeHtml(codeLabel)}</span>
              ${enrichText ? `<span class="${enrichCls}" title="${escapeHtml(sim.enrichmentRef || enrichmentBadgeText(sim))}">${escapeHtml(enrichText)}</span>` : ''}
              ${supportText ? `<span class="${supportCls}" title="${escapeHtml(sim.supportRef || supportBadgeText(sim))}">${escapeHtml(supportText)}</span>` : ''}
              ${isVisited && !isFeatured ? '<span class="visited-pill">İncelendi</span>' : ''}
            </span>
            <button
              type="button"
              class="favsw home-card-star${inPlan ? ' on' : ''}"
              data-plan-code="${escapeHtml(sim.code)}"
              aria-pressed="${inPlan}"
              aria-label="${inPlan ? 'Ders planından çıkar' : 'Ders planına ekle'}: ${escapeHtml(sim.title)}"
              title="${inPlan ? 'Ders planından çıkar' : 'Ders planına ekle'}"
            >${BOOKMARK_ICON_SVG}</button>
          </div>
          <h3 class="unit-title">
            <button type="button" class="unit-title-btn" data-launch-code="${escapeHtml(sim.code)}">${formatMathHTML(sim.title)}</button>
          </h3>
          <p class="unit-desc">${formatMathHTML(desc)}</p>
        </div>

        <div class="unit-foot">
          <span class="tag">${escapeHtml(sim.theme || '')}</span>
          <span class="unit-foot-actions">
            <button
              type="button"
              class="home-card-preview"
              data-preview-code="${escapeHtml(sim.code)}"
              aria-label="Deneyi önizle: ${escapeHtml(sim.title)}"
            >Önizle</button>
            <button
              type="button"
              class="unit-launch-link home-card-launch"
              data-launch-code="${escapeHtml(sim.code)}"
              aria-label="Deneyi aç: ${escapeHtml(sim.title)}"
            ><span>Aç</span>${ARROW_RIGHT_SVG}</button>
          </span>
        </div>
      `;

      const slot = card.querySelector('.unit-canvas-slot');
      if (slot) {
        const meta = { sim, drawnOnce: false, theme: null };
        cardMetaMap.set(slot, meta);
        if (cardObserver) {
          cardObserver.observe(slot);
        } else {
          const canvas = ensureThumbCanvas(slot);
          if (canvas) renderRealSimThumb(canvas, meta);
        }
      }

      frag.appendChild(card);
    });

    grid.innerHTML = '';
    grid.appendChild(frag);
  }

  // --------------------------------------------------------------------------
  // GLOBAL SHORTCUTS
  // --------------------------------------------------------------------------

  function handleGlobalKeydown(e) {
    if (!running || !homeEl || !document.body.contains(homeEl)) return;
    if (e.key === 'Escape') {
      const openSheet = homeEl.querySelector('#studioDossier.is-sheet-open');
      if (openSheet) {
        e.preventDefault();
        closeDossierSheet();
        return;
      }
      if (activeDropdownEl) {
        e.preventDefault();
        closeAllThemeDropdowns({ restoreFocus: true });
        return;
      }
    }
    if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
      const searchInput = homeEl.querySelector('#homeSearch');
      if (searchInput) {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) {
      return;
    }
    if (e.key === '/') {
      const searchInput = homeEl.querySelector('#homeSearch');
      if (searchInput) {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      }
      return;
    }
    const lower = e.key.toLowerCase();
    if (lower === 'j' || e.key === 'ArrowDown') {
      const grid = homeEl.querySelector('#homeGrid');
      const cards = grid ? grid.querySelectorAll('.home-card[data-sim-code]') : [];
      if (cards.length) {
        e.preventDefault();
        updateKbCardHighlight(kbActiveIndex < 0 ? 0 : kbActiveIndex + 1);
      }
      return;
    }
    if (lower === 'k' || e.key === 'ArrowUp') {
      if (kbActiveIndex >= 0) {
        e.preventDefault();
        updateKbCardHighlight(kbActiveIndex - 1);
      }
      return;
    }
    if (e.key === 'Enter' && kbActiveIndex >= 0 && tag === 'body') {
      const cards = homeEl.querySelectorAll('#homeGrid .home-card[data-sim-code]');
      const activeCard = cards[kbActiveIndex];
      const code = activeCard?.dataset.simCode;
      const sim = (getSims?.() || []).find((s) => s.code === code);
      if (sim) {
        e.preventDefault();
        onSelectSim?.(sim);
      }
    }
  }

  // --------------------------------------------------------------------------
  // PUBLIC CONTROLLER API
  // --------------------------------------------------------------------------

  function render() {
    ensureMounted();
    if (!homeEl) return;

    syncNavState();
    syncGradeChips();

    const state = getAppState?.() || {};
    const desired = state.homeSearch || '';
    const primary = homeEl.querySelector('#homeSearch');
    const bentoInput = homeEl.querySelector('#bentoHeroSearch');
    if (primary && document.activeElement !== primary && primary.value !== desired) primary.value = desired;
    if (bentoInput && document.activeElement !== bentoInput && bentoInput.value !== desired) bentoInput.value = desired;

    renderUnitPills();
    renderRackGrid();
  }

  function handleBeforeInstallPrompt(e) {
    e.preventDefault();
    deferredInstallPrompt = e;
    const pwaBtn = homeEl?.querySelector('#btnPwaInstall');
    if (pwaBtn) pwaBtn.hidden = false;
  }

  function handleAppInstalled() {
    deferredInstallPrompt = null;
    const pwaBtn = homeEl?.querySelector('#btnPwaInstall');
    if (pwaBtn) pwaBtn.hidden = true;
  }

  function start() {
    ensureMounted();
    if (running) return;
    running = true;
    window.addEventListener('pagehide', stopGuideAudio);
    window.addEventListener('keydown', handleGlobalKeydown);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    document.addEventListener('pointerdown', handleDocumentPointerDown);
  }

  function stop() {
    if (!running) return;
    running = false;
    clearTimeout(dossierHoverTimer);
    window.removeEventListener('pagehide', stopGuideAudio);
    stopGuideAudio();
    window.removeEventListener('keydown', handleGlobalKeydown);
    window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.removeEventListener('appinstalled', handleAppInstalled);
    document.removeEventListener('pointerdown', handleDocumentPointerDown);
    closeAllThemeDropdowns({ restoreFocus: false });
    if (layoutResizeRaf) {
      window.cancelAnimationFrame(layoutResizeRaf);
      layoutResizeRaf = 0;
    }
  }

  return {
    render,
    start,
    stop,
    stopGuideAudio,
    syncTheme,
    setLayout,
    setDesign,
    getSurfaceDark: () => getResolvedSurface() === 'dark',
    setSurfaceDark,
    selectHeroChapter
  };
}
