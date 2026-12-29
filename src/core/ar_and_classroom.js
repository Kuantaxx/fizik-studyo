/**
 * TYMM Fizik Stüdyo — Özellik #8 & #9:
 *  - #8: 3B AR Masaya Yerleştirme (WebXR + Canlı Kamera Üstü AR Modu)
 *  - #9: Sınıf İçi Canlı Oturum ve Dağılım Panosu
 */
import { evidenceQuestion } from '../sims/meta_helpers.js';
import { formatMathHTML } from './canvas2d.js';

const AR_STYLE_ID = 'tf7-ar-lab-styles';
const CLASSROOM_STYLE_ID = 'tf7-classroom-modal-styles';
const POLL_CHANNEL_NAME = 'tymm_classroom_poll';
const OPTION_KEYS = ['A', 'B', 'C', 'D'];
const OPTION_COLORS = {
  A: '#38bdf8',
  B: '#10b981',
  C: '#f59e0b',
  D: '#a855f7'
};

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function generateSessionCode() {
  const digits = String(Math.floor(100000 + Math.random() * 900000));
  return digits;
}

function generateVerificationCode(choice, sessionCode) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  const tail = String(sessionCode || '000').slice(-3);
  return `TYMM-${choice}-${tail}${suffix}`;
}

/* ============================================================================
 * #8 — 3B AR MASAYA YERLEŞTİRME (WebXR + CANLI KAMERA ÜSTÜ AR MODU)
 * ============================================================================ */

function injectARStyles() {
  if (typeof document === 'undefined' || document.getElementById(AR_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = AR_STYLE_ID;
  style.textContent = `
    #tf7ArVideo {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      z-index: 2;
      pointer-events: none;
      background: #020617;
    }
    #tf7ArBar {
      position: absolute;
      top: 12px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 48;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      padding: 8px 12px;
      border-radius: 13px;
      background: color-mix(in srgb, var(--bg-surface, #141415) 90%, transparent);
      border: 1px solid var(--border-strong, rgba(148, 163, 184, 0.36));
      box-shadow: 0 12px 32px rgba(2, 6, 23, 0.42);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      color: var(--text-primary, #f4f4f5);
      font-size: 12px;
      pointer-events: auto;
    }
    .tf7-ar-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--accent, #2dd4bf) 18%, transparent);
      color: var(--accent, #2dd4bf);
      font-size: 11px;
      letter-spacing: 0.02em;
    }
    .tf7-ar-dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: #ef4444;
      box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.25);
    }
    .tf7-ar-scale {
      min-width: 44px;
      text-align: center;
      font-variant-numeric: tabular-nums;
      font-weight: 600;
      color: var(--text-muted, #a1a1aa);
    }
    .tf7-ar-btn {
      appearance: none;
      border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.3));
      background: var(--bg-elevated, #22242b);
      color: var(--text-primary, #f4f4f5);
      border-radius: 8px;
      padding: 5px 10px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease;
    }
    .tf7-ar-btn:hover {
      border-color: var(--accent, #2dd4bf);
    }
    .tf7-ar-btn.danger {
      background: rgba(185, 28, 28, 0.12);
      border-color: rgba(185, 28, 28, 0.55);
      color: #b91c1c;
    }
    html[data-theme="midnight"] .tf7-ar-btn.danger,
    html[data-theme="obsidian"] .tf7-ar-btn.danger,
    html[data-theme="phet-dark"] .tf7-ar-btn.danger,
    html[data-theme="blueprint"] .tf7-ar-btn.danger,
    html[data-theme="chalkboard"] .tf7-ar-btn.danger,
    html[data-theme="monochrome-pure"] .tf7-ar-btn.danger,
    html[data-theme="cyber-matrix"] .tf7-ar-btn.danger,
    html[data-theme="amber-solar"] .tf7-ar-btn.danger,
    html[data-theme="tokyo-night"] .tf7-ar-btn.danger,
    html[data-theme="academic-crimson"] .tf7-ar-btn.danger {
      background: rgba(127, 29, 29, 0.68);
      border-color: rgba(248, 113, 113, 0.55);
      color: #fca5a5;
    }
    .tf7-ar-btn.xr {
      background: var(--tf7-active-bg, #15171A);
      border-color: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
    }
    #tf7ArAlert {
      position: absolute;
      top: 16px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 50;
      max-width: min(480px, calc(100% - 28px));
      padding: 12px 14px;
      border-radius: 12px;
      background: color-mix(in srgb, var(--bg-surface, #141415) 95%, transparent);
      border: 1px solid rgba(245, 158, 11, 0.55);
      box-shadow: 0 14px 36px rgba(2, 6, 23, 0.45);
      color: var(--text-primary, #f4f4f5);
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
      font-size: 12.5px;
      line-height: 1.45;
    }
  `;
  document.head.appendChild(style);
}

export function createARLabController({
  stageRoot,
  getViewport3D,
  getViewMode,
  onSwitchTo3D,
  onAnnounce,
  onStateChange
} = {}) {
  let active = false;
  let startingPromise = null;
  let startGeneration = 0;
  let videoEl = null;
  let barEl = null;
  let alertEl = null;
  let alertTimer = null;
  let mediaStream = null;
  let xrSession = null;
  let xrSupported = false;
  let arScale = 1.0;
  let saved3D = null;

  function handlePageHide() {
    stop();
  }

  if (typeof window !== 'undefined') {
    // Never leave the camera LED on after the page goes away.
    window.addEventListener('pagehide', handlePageHide);
  }

  function announce(msg) {
    if (typeof onAnnounce === 'function') onAnnounce(msg);
  }

  function clearAlert() {
    if (alertTimer) {
      clearTimeout(alertTimer);
      alertTimer = null;
    }
    if (alertEl) {
      alertEl.remove();
      alertEl = null;
    }
  }

  function showAlert(message) {
    if (typeof document === 'undefined') return;
    injectARStyles();
    clearAlert();
    const host = stageRoot || document.body;
    alertEl = document.createElement('div');
    alertEl.id = 'tf7ArAlert';
    alertEl.setAttribute('role', 'alert');
    alertEl.innerHTML = `
      <div>
        <strong>AR Modu Başlatılamadı</strong>
        <div style="margin-top:3px;opacity:0.9;">${escapeHTML(message)}</div>
      </div>
      <button type="button" class="tf7-ar-btn" data-ar-alert-close>Tamam</button>
    `;
    alertEl.querySelector('[data-ar-alert-close]')?.addEventListener('click', clearAlert);
    host.appendChild(alertEl);
    announce(message);
    alertTimer = setTimeout(() => {
      alertTimer = null;
      if (alertEl) clearAlert();
    }, 6500);
  }

  async function checkWebXRSupport() {
    try {
      if (typeof navigator !== 'undefined' && navigator.xr && typeof navigator.xr.isSessionSupported === 'function') {
        return await navigator.xr.isSessionSupported('immersive-ar');
      }
    } catch (_err) {
      // WebXR unavailable
    }
    return false;
  }

  function applyScale(nextScale) {
    arScale = Math.max(0.35, Math.min(2.5, Number(nextScale) || 1.0));
    const vp = getViewport3D?.();
    if (vp?.simRoot?.scale) {
      vp.simRoot.scale.set(arScale, arScale, arScale);
    }
    if (barEl) {
      const lbl = barEl.querySelector('[data-ar-scale-label]');
      if (lbl) lbl.textContent = `${arScale.toFixed(2)}x`;
    }
  }

  function resetPlacement() {
    applyScale(1.0);
    const vp = getViewport3D?.();
    if (vp?.simRoot?.position) {
      vp.simRoot.position.set(0, 0, 0);
    }
    if (vp?.controls?.reset) {
      vp.controls.reset();
    }
    announce('AR düzenek ölçeği ve konumu sıfırlandı.');
  }

  function saveAndMake3DTransparent(vp) {
    if (!vp) return;
    const renderer = vp.renderer;
    const scene = vp.scene;
    const dom = renderer?.domElement;
    const container = vp.container;

    const prevClearColor = renderer && typeof renderer.getClearColor === 'function' && vp.THREE
      ? renderer.getClearColor(new vp.THREE.Color()).clone()
      : null;
    const prevClearAlpha = renderer && typeof renderer.getClearAlpha === 'function'
      ? renderer.getClearAlpha()
      : 1;

    saved3D = {
      vp,
      background: scene ? scene.background : null,
      fog: scene ? scene.fog : null,
      stageVisible: vp.stageGroup ? vp.stageGroup.visible : true,
      prevClearColor,
      prevClearAlpha,
      domBg: dom ? dom.style.background : '',
      domBlend: dom ? dom.style.mixBlendMode : '',
      domZIndex: dom ? dom.style.zIndex : '',
      domPosition: dom ? dom.style.position : '',
      containerBg: container ? container.style.background : '',
      containerZIndex: container ? container.style.zIndex : '',
      simScale: vp.simRoot?.scale ? [vp.simRoot.scale.x, vp.simRoot.scale.y, vp.simRoot.scale.z] : [1, 1, 1],
      simPos: vp.simRoot?.position ? [vp.simRoot.position.x, vp.simRoot.position.y, vp.simRoot.position.z] : [0, 0, 0]
    };

    if (scene) {
      scene.background = null;
      scene.fog = null;
    }
    if (renderer && typeof renderer.setClearColor === 'function') {
      renderer.setClearColor(0x000000, 0);
    }
    if (vp.stageGroup) {
      vp.stageGroup.visible = false;
    }
    if (container) {
      container.style.background = 'transparent';
      if (!container.style.zIndex) container.style.zIndex = '6';
    }
    if (dom) {
      dom.style.background = 'transparent';
      dom.style.position = dom.style.position || 'relative';
      dom.style.zIndex = '6';
      // If WebGLRenderer was created with alpha:false, blend dark clear cleanly over camera feed
      const attrs = renderer?.getContextAttributes?.();
      if (attrs && attrs.alpha === false) {
        dom.style.mixBlendMode = 'screen';
      }
    }
  }

  function restore3DState() {
    if (!saved3D) return;
    const s = saved3D;
    const vp = s.vp;
    if (vp?.scene) {
      vp.scene.background = s.background;
      vp.scene.fog = s.fog;
    }
    if (vp?.renderer && typeof vp.renderer.setClearColor === 'function') {
      if (s.prevClearColor) {
        vp.renderer.setClearColor(s.prevClearColor, s.prevClearAlpha);
      } else {
        vp.renderer.setClearColor(0x000000, s.prevClearAlpha);
      }
    }
    if (vp?.stageGroup) {
      vp.stageGroup.visible = s.stageVisible;
    }
    if (vp?.simRoot?.scale) {
      vp.simRoot.scale.set(s.simScale[0], s.simScale[1], s.simScale[2]);
    }
    if (vp?.simRoot?.position) {
      vp.simRoot.position.set(s.simPos[0], s.simPos[1], s.simPos[2]);
    }
    const dom = vp?.renderer?.domElement;
    if (dom) {
      dom.style.background = s.domBg;
      dom.style.mixBlendMode = s.domBlend;
      dom.style.zIndex = s.domZIndex;
      dom.style.position = s.domPosition;
    }
    if (vp?.container) {
      vp.container.style.background = s.containerBg;
      vp.container.style.zIndex = s.containerZIndex;
    }
    saved3D = null;
  }

  async function startNativeWebXR() {
    const vp = getViewport3D?.();
    if (!vp?.renderer?.xr || !navigator.xr) {
      showAlert('Artırılmış Gerçeklik oturumu bu 3B motor bağlamında başlatılamadı; Canlı Kamera AR modu kullanılıyor.');
      return false;
    }
    try {
      xrSession = await navigator.xr.requestSession('immersive-ar', {
        optionalFeatures: ['hit-test', 'local-floor', 'dom-overlay'],
        domOverlay: barEl ? { root: barEl } : undefined
      });
      vp.renderer.xr.enabled = true;
      await vp.renderer.xr.setSession(xrSession);
      xrSession.addEventListener('end', () => {
        xrSession = null;
        if (vp?.renderer?.xr) vp.renderer.xr.enabled = false;
      });
      announce('Doğrudan 3B AR oturumu başlatıldı.');
      return true;
    } catch (_err) {
      showAlert('Artırılmış Gerçeklik oturumu açılamadı; Canlı Kamera AR modu aktif kalıyor.');
      return false;
    }
  }

  function renderARBar() {
    if (typeof document === 'undefined') return;
    const host = stageRoot || document.body;
    if (barEl) barEl.remove();

    barEl = document.createElement('div');
    barEl.id = 'tf7ArBar';
    barEl.setAttribute('role', 'toolbar');
    barEl.setAttribute('aria-label', 'AR Kontrol Çubuğu');
    barEl.innerHTML = `
      <span class="tf7-ar-badge">
        <span class="tf7-ar-dot" aria-hidden="true"></span>
        <span>AR Masaya Yerleştirme</span>
      </span>
      <button type="button" class="tf7-ar-btn" data-ar-scale-down title="Küçült">Ölçek −</button>
      <span class="tf7-ar-scale" data-ar-scale-label>${arScale.toFixed(2)}x</span>
      <button type="button" class="tf7-ar-btn" data-ar-scale-up title="Büyüt">Ölçek +</button>
      <button type="button" class="tf7-ar-btn" data-ar-reset>Sıfırla</button>
      ${xrSupported ? '<button type="button" class="tf7-ar-btn xr" data-ar-xr>Doğrudan 3B AR</button>' : ''}
      <button type="button" class="tf7-ar-btn danger" data-ar-close>AR Modunu Kapat</button>
    `;

    barEl.querySelector('[data-ar-scale-down]')?.addEventListener('click', () => applyScale(arScale - 0.15));
    barEl.querySelector('[data-ar-scale-up]')?.addEventListener('click', () => applyScale(arScale + 0.15));
    barEl.querySelector('[data-ar-reset]')?.addEventListener('click', resetPlacement);
    barEl.querySelector('[data-ar-xr]')?.addEventListener('click', startNativeWebXR);
    barEl.querySelector('[data-ar-close]')?.addEventListener('click', stop);

    host.appendChild(barEl);
  }

  async function requestCameraStream() {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      throw new Error('Tarayıcınız veya güvenli olmayan bağlantı (HTTPS dışı) kamera erişimini desteklemiyor.');
    }
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
    } catch (firstErr) {
      // Fallback to any available camera (e.g. desktop webcam)
      if (firstErr && (firstErr.name === 'NotAllowedError' || firstErr.name === 'PermissionDeniedError')) {
        throw firstErr;
      }
      return await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    }
  }

  async function start() {
    if (active) return true;
    // Re-entrancy guard: a double tap must not open two camera streams.
    if (startingPromise) return startingPromise;
    startingPromise = startInternal().finally(() => {
      startingPromise = null;
    });
    return startingPromise;
  }

  async function startInternal() {
    if (active) return true;
    const generation = ++startGeneration;
    injectARStyles();
    clearAlert();

    // Ensure 3D view mode is active first
    const mode = typeof getViewMode === 'function' ? getViewMode() : '3d';
    if (mode !== '3d' && typeof onSwitchTo3D === 'function') {
      await onSwitchTo3D();
      if (generation !== startGeneration) return false;
      await new Promise((resolve) => {
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        } else {
          setTimeout(resolve, 32);
        }
      });
    }

    const vp = getViewport3D?.();
    if (!vp || !vp.renderer || !vp.scene) {
      showAlert('3B sahne hazır değil. Lütfen önce 3B görünümün yüklendiğinden emin olun.');
      return false;
    }

    xrSupported = await checkWebXRSupport();

    let stream;
    try {
      stream = await requestCameraStream();
    } catch (err) {
      const name = err?.name || '';
      let msg = 'Kamera açılamadı. Cihazda kamera bulunamadı veya başka bir uygulama kullanıyor olabilir.';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        msg = 'Kamera izni reddedildi. AR modunu kullanmak için tarayıcı adres çubuğundan kamera izni verin.';
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        msg = 'Bu cihazda kullanılabilir bir kamera algılanamadı.';
      } else if (err?.message && /HTTPS|desteklemiyor/i.test(err.message)) {
        msg = err.message;
      }
      showAlert(msg);
      return false;
    }

    // A stop()/pagehide may have happened while getUserMedia was pending.
    if (generation !== startGeneration) {
      stream.getTracks().forEach((track) => track.stop());
      return false;
    }
    if (mediaStream && mediaStream !== stream) {
      mediaStream.getTracks().forEach((track) => track.stop());
    }
    mediaStream = stream;

    const host = stageRoot || vp.container?.parentElement || document.body;
    videoEl = document.createElement('video');
    videoEl.id = 'tf7ArVideo';
    videoEl.setAttribute('autoplay', '');
    videoEl.setAttribute('playsinline', '');
    videoEl.setAttribute('muted', '');
    videoEl.muted = true;
    videoEl.srcObject = mediaStream;
    host.insertBefore(videoEl, host.firstChild);

    try {
      await videoEl.play();
    } catch (_err) {
      // Autoplay handled by muted + playsinline
    }

    saveAndMake3DTransparent(vp);
    arScale = 1.0;
    applyScale(arScale);
    renderARBar();
    active = true;
    onStateChange?.(true);
    announce('AR Masaya Yerleştirme modu açıldı. 3B düzenek canlı kamera görüntüsü üzerine yerleştirildi.');
    return true;
  }

  function stop() {
    startGeneration += 1;
    clearAlert();
    if (xrSession) {
      try {
        xrSession.end();
      } catch (_err) {
        // Ignore XR session end error
      }
      xrSession = null;
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
    if (videoEl) {
      videoEl.srcObject = null;
      videoEl.remove();
      videoEl = null;
    }
    if (barEl) {
      barEl.remove();
      barEl = null;
    }
    restore3DState();
    const wasActive = active;
    active = false;
    if (wasActive) {
      onStateChange?.(false);
      announce('AR modu kapatıldı ve normal 3B görünüme dönüldü.');
    }
  }

  function destroy() {
    stop();
    if (typeof window !== 'undefined') {
      window.removeEventListener('pagehide', handlePageHide);
    }
  }

  function toggle() {
    if (active) {
      stop();
      return Promise.resolve(false);
    }
    return start();
  }

  return {
    start,
    stop,
    toggle,
    isActive: () => active,
    setScale: applyScale,
    resetPlacement,
    checkWebXRSupport,
    destroy
  };
}

/* ============================================================================
 * #9 — SINIF İÇİ CANLI OTURUM VE DAĞILIM PANOSU
 * ============================================================================ */

function injectClassroomStyles() {
  if (typeof document === 'undefined' || document.getElementById(CLASSROOM_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = CLASSROOM_STYLE_ID;
  style.textContent = `
    #classroomSessionModal {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      max-width: none;
      max-height: none;
      margin: 0;
      border: 0;
      z-index: 1250;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(2, 6, 23, 0.72);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      color: var(--text-primary, #f4f4f5);
      font-family: inherit;
    }
    #classroomSessionModal[open] {
      display: flex;
    }
    .tf7-cls-dialog {
      width: min(940px, 100%);
      max-height: 100%;
      overflow: auto;
      border-radius: 16px;
      background: var(--bg-surface, #141415);
      border: 1px solid var(--border-strong, rgba(148, 163, 184, 0.34));
      box-shadow: 0 24px 64px rgba(2, 6, 23, 0.56);
      display: flex;
      flex-direction: column;
    }
    .tf7-cls-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 18px;
      border-bottom: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.22));
    }
    .tf7-cls-title {
      font-size: 16px;
      font-weight: 700;
    }
    .tf7-cls-sub {
      font-size: 12px;
      color: var(--text-muted, #a1a1aa);
      margin-top: 2px;
    }
    .tf7-cls-tabs {
      display: flex;
      gap: 8px;
      padding: 10px 18px 0;
      border-bottom: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.18));
    }
    .tf7-cls-tab {
      appearance: none;
      border: 0;
      border-bottom: 2px solid transparent;
      background: transparent;
      color: var(--text-muted, #a1a1aa);
      padding: 8px 12px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .tf7-cls-tab.active {
      color: var(--accent, #2dd4bf);
      border-bottom-color: var(--accent, #2dd4bf);
    }
    .tf7-cls-body {
      padding: 16px 18px 18px;
    }
    .tf7-cls-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.35fr) minmax(240px, 0.85fr);
      gap: 16px;
    }
    @media (max-width: 760px) {
      .tf7-cls-grid {
        grid-template-columns: 1fr;
      }
    }
    .tf7-cls-card {
      background: var(--bg-elevated, #1e2027);
      border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.22));
      border-radius: 13px;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .tf7-cls-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text-muted, #a1a1aa);
    }
    .tf7-cls-qtext {
      font-size: 14.5px;
      font-weight: 600;
      line-height: 1.48;
      margin: 0;
    }
    .tf7-cls-input, .tf7-cls-textarea {
      width: 100%;
      box-sizing: border-box;
      border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.3));
      background: var(--bg-surface, #141415);
      color: var(--text-primary, #f4f4f5);
      border-radius: 9px;
      padding: 8px 10px;
      font-family: inherit;
      font-size: 13px;
    }
    .tf7-cls-textarea {
      min-height: 64px;
      resize: vertical;
    }
    .tf7-cls-bars {
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .tf7-cls-bar-item {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 8px 10px;
      border-radius: 10px;
      background: color-mix(in srgb, var(--bg-surface, #141415) 75%, transparent);
      border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.2));
      transition: border-color 0.2s ease, background 0.2s ease;
    }
    .tf7-cls-bar-item.is-correct {
      border-color: #10b981;
      background: rgba(16, 185, 129, 0.14);
    }
    .tf7-cls-bar-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 13px;
    }
    .tf7-cls-bar-label {
      display: flex;
      align-items: center;
      gap: 7px;
      font-weight: 600;
    }
    .tf7-cls-opt-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 22px;
      border-radius: 6px;
      font-size: 11.5px;
      font-weight: 700;
      color: #ffffff;
      flex-shrink: 0;
    }
    .tf7-cls-bar-stat {
      font-variant-numeric: tabular-nums;
      font-size: 12px;
      font-weight: 700;
      color: var(--text-muted, #a1a1aa);
      white-space: nowrap;
    }
    .tf7-cls-track {
      height: 10px;
      border-radius: 999px;
      background: rgba(148, 163, 184, 0.18);
      overflow: hidden;
    }
    .tf7-cls-fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .tf7-cls-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
      align-items: center;
    }
    .tf7-cls-btn {
      appearance: none;
      border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.3));
      background: var(--bg-surface, #141415);
      color: var(--text-primary, #f4f4f5);
      border-radius: 9px;
      padding: 6px 11px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .tf7-cls-btn:hover {
      border-color: var(--accent, #2dd4bf);
    }
    .tf7-cls-btn.primary {
      background: var(--tf7-active-bg, #15171A);
      border-color: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
    }
    .tf7-cls-btn.active {
      border-color: var(--tf7-active-bg, #15171A);
      background: var(--tf7-active-bg, #15171A);
      color: var(--tf7-active-fg, #FFFFFF);
    }
    .tf7-cls-code-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 12px;
      border-radius: 10px;
      background: var(--bg-surface, #141415);
      border: 1px dashed var(--border-strong, rgba(148, 163, 184, 0.4));
    }
    .tf7-cls-code {
      font-size: 22px;
      font-weight: 800;
      letter-spacing: 0.16em;
      font-variant-numeric: tabular-nums;
      color: var(--accent, #2dd4bf);
    }
    .tf7-cls-explain {
      padding: 10px 12px;
      border-radius: 10px;
      background: rgba(16, 185, 129, 0.12);
      border: 1px solid rgba(16, 185, 129, 0.35);
      font-size: 12.5px;
      line-height: 1.45;
    }
    .tf7-cls-student-opt {
      width: 100%;
      text-align: left;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 11px 12px;
      border-radius: 11px;
      border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.28));
      background: var(--bg-surface, #141415);
      color: var(--text-primary, #f4f4f5);
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .tf7-cls-student-opt.selected {
      border-color: var(--accent, #2dd4bf);
      background: color-mix(in srgb, var(--accent, #2dd4bf) 16%, transparent);
    }
    .tf7-cls-verify {
      padding: 12px 14px;
      border-radius: 11px;
      background: rgba(56, 189, 248, 0.14);
      border: 1px solid rgba(56, 189, 248, 0.42);
      font-size: 13px;
      line-height: 1.5;
    }
  `;
  document.head.appendChild(style);
}

function buildDefaultQuestion(sim) {
  const probe = sim?.probe;
  if (probe?.question && Array.isArray(probe.options) && probe.options.length >= 2
    && probe.options.length <= OPTION_KEYS.length && Number.isInteger(probe.correct)
    && probe.correct >= 0 && probe.correct < probe.options.length) {
    return {
      question: String(probe.question),
      options: probe.options.map(String),
      correctIdx: probe.correct,
      explanation: evidenceQuestion(sim)
    };
  }

  return {
    question: 'Bir değişkenin ölçüm sonucuna etkisini sınamak için deney nasıl yapılmalıdır?',
    options: [
      'İncelenen değişken değiştirilirken diğer koşullar sabit tutulmalıdır.',
      'İncelenen değişken sabit tutulup tüm diğer koşullar değiştirilmelidir.',
      'Tüm değişkenler her ölçümde farklı değerler almalıdır.'
    ],
    correctIdx: 0,
    explanation: 'Diğer koşulları sabit tutmak, ölçümdeki farkı incelenen değişkenle ilişkilendirmeyi sağlar.'
  };
}

function classroomStudentId() {
  const newId = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  const storageKey = 'tymm_poll_student_id';
  try {
    // A new tab may start with a copy of its opener's sessionStorage.
    const isReload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
    const id = isReload ? sessionStorage.getItem(storageKey) || newId : newId;
    sessionStorage.setItem(storageKey, id);
    return id;
  } catch {
    return newId;
  }
}

function emptyVotes() {
  return { A: 0, B: 0, C: 0, D: 0 };
}

export function createClassroomSessionModal({ getActiveSim, onAnnounce } = {}) {
  let modalEl = null;
  let activeTab = 'teacher';
  let opener = null;
  let hosting = false;
  let editMode = false;
  let revealCorrect = false;
  let sessionCode = generateSessionCode();
  let lastSimCode = '';
  let round = 0;
  let teacherQuestion = buildDefaultQuestion();
  let votes = emptyVotes();
  const receipts = new Map();

  let studentCode = '';
  let studentQuestion = null;
  let studentChoice = '';
  let studentReceipt = '';
  let pendingVote = false;
  let status = '';
  let timer = 0;
  const studentId = classroomStudentId();
  const channel = typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel(POLL_CHANNEL_NAME)
    : null;

  function resetStudentAnswer() {
    clearTimeout(timer);
    studentChoice = '';
    studentReceipt = '';
    pendingVote = false;
  }

  function updateStudentQuestion(payload) {
    if (payload.code !== studentCode || !Array.isArray(payload.options)
      || payload.options.length < 2 || payload.options.length > OPTION_KEYS.length) return;
    if (studentQuestion?.round !== payload.round) resetStudentAnswer();
    studentQuestion = {
      code: payload.code,
      round: payload.round,
      question: String(payload.question),
      options: payload.options.map(String)
    };
    if (!pendingVote) {
      clearTimeout(timer);
      status = '';
    }
    if (modalEl?.hasAttribute('open') && activeTab === 'student') render();
  }

  function broadcastState() {
    if (!hosting) return;
    const state = {
      type: 'sync-state',
      code: sessionCode,
      round,
      question: teacherQuestion.question,
      options: teacherQuestion.options
    };
    if (studentCode === sessionCode) updateStudentQuestion(state);
    channel?.postMessage(state);
  }

  function resetVotes() {
    round += 1;
    votes = emptyVotes();
    receipts.clear();
    revealCorrect = false;
    broadcastState();
    if (modalEl?.hasAttribute('open') && activeTab === 'teacher') render();
  }

  function refreshFromActiveSim() {
    const sim = getActiveSim?.();
    const code = sim?.code || 'default';
    if (code === lastSimCode) return;
    lastSimCode = code;
    teacherQuestion = buildDefaultQuestion(sim);
    editMode = false;
    resetVotes();
  }

  function buildShareUrl() {
    const url = new URL(document.baseURI || location.href);
    const simCode = getActiveSim?.()?.code;
    url.search = '';
    url.hash = '';
    url.searchParams.set('poll', sessionCode);
    if (simCode) url.searchParams.set('sim', simCode);
    return url.href;
  }

  function recordVote(choice) {
    if (!OPTION_KEYS.slice(0, teacherQuestion.options.length).includes(choice)) return false;
    votes[choice] += 1;
    if (modalEl?.hasAttribute('open') && activeTab === 'teacher' && !editMode) render();
    return true;
  }

  function receiveVote(message) {
    if (!hosting || message.code !== sessionCode || message.round !== round
      || typeof message.studentId !== 'string') return null;
    if (!receipts.has(message.studentId)) {
      if (!recordVote(message.choice)) return null;
      receipts.set(message.studentId, {
        choice: message.choice,
        receipt: generateVerificationCode(message.choice, sessionCode)
      });
    }
    return { ...message, ...receipts.get(message.studentId), type: 'vote-receipt' };
  }

  function receiveReceipt(message) {
    if (message.code !== studentCode || message.round !== studentQuestion?.round
      || message.studentId !== studentId || typeof message.receipt !== 'string') return;
    clearTimeout(timer);
    pendingVote = false;
    studentChoice = message.choice;
    studentReceipt = message.receipt;
    status = '';
    if (modalEl?.hasAttribute('open') && activeTab === 'student') render();
  }

  channel?.addEventListener('message', ({ data: message }) => {
    if (!message || typeof message !== 'object') return;
    if (message.type === 'sync-request' && message.code === sessionCode) broadcastState();
    if (message.type === 'sync-state') updateStudentQuestion(message);
    if (message.type === 'vote') {
      const acknowledgement = receiveVote(message);
      if (acknowledgement) channel.postMessage(acknowledgement);
    }
    if (message.type === 'vote-receipt') receiveReceipt(message);
  });

  function syncStudent(code) {
    studentCode = code.trim();
    if (!/^\d{6}$/.test(studentCode)) {
      studentQuestion = null;
      resetStudentAnswer();
      status = 'Altı haneli oturum kodunu girin.';
      render();
      return;
    }
    if (studentCode === sessionCode && hosting) {
      broadcastState();
      if (!modalEl?.hasAttribute('open')) render();
      return;
    }
    if (studentQuestion?.code !== studentCode) {
      studentQuestion = null;
      resetStudentAnswer();
    }
    status = 'Öğretmen sekmesi aranıyor…';
    render();
    clearTimeout(timer);
    timer = setTimeout(() => {
      status = 'Oturum bulunamadı. Öğretmen panosunu bu tarayıcının başka bir sekmesinde açıp kodu kontrol edin.';
      if (modalEl?.hasAttribute('open') && activeTab === 'student') render();
    }, 2500);
    channel?.postMessage({ type: 'sync-request', code: studentCode });
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    injectClassroomStyles();
    modalEl = document.createElement('dialog');
    modalEl.id = 'classroomSessionModal';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-labelledby', 'classroomSessionTitle');
    modalEl.addEventListener('cancel', (event) => {
      event.preventDefault();
      close();
    });
    modalEl.addEventListener('click', (event) => {
      if (event.target === modalEl) close();
    });
    if (typeof modalEl.showModal !== 'function') {
      modalEl.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
        if (event.key !== 'Tab') return;
        const controls = [...modalEl.querySelectorAll('button, input, select, textarea')]
          .filter(control => !control.disabled && control.getClientRects().length);
        const first = controls[0];
        const last = controls[controls.length - 1];
        const from = event.shiftKey ? first : last;
        const to = event.shiftKey ? last : first;
        if (document.activeElement === from) {
          event.preventDefault();
          to?.focus();
        }
      });
    }
    document.body.appendChild(modalEl);
    return modalEl;
  }

  function getPollSnapshot() {
    const { question, options, correctIdx, explanation } = teacherQuestion;
    const keys = OPTION_KEYS.slice(0, options.length);
    const total = keys.reduce((acc, key) => acc + votes[key], 0);
    return {
      simCode: lastSimCode, sessionCode, round, question, total, revealCorrect, correctIdx, explanation,
      options: keys.map((key, idx) => ({
        key,
        text: options[idx] || '',
        count: votes[key],
        pct: total > 0 ? Math.round(votes[key] / total * 100) : 0,
        color: OPTION_COLORS[key]
      }))
    };
  }

  function renderTeacherView() {
    const { question, options, correctIdx, explanation } = teacherQuestion;
    const keys = OPTION_KEYS.slice(0, options.length);
    const { total } = getPollSnapshot();
    const barsHtml = keys.map((key, idx) => {
      const count = votes[key] || 0;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      const isCorrect = revealCorrect && idx === correctIdx;
      return `
        <div class="tf7-cls-bar-item${isCorrect ? ' is-correct' : ''}">
          <div class="tf7-cls-bar-top">
            <span class="tf7-cls-bar-label">
              <span class="tf7-cls-opt-badge" style="background:${OPTION_COLORS[key]};">${key}</span>
              <span>${formatMathHTML(options[idx] || '')}${isCorrect ? ' ✓' : ''}</span>
            </span>
            <span class="tf7-cls-bar-stat">${count} oy · %${pct}</span>
          </div>
          <div class="tf7-cls-track">
            <div class="tf7-cls-fill" style="width:${pct}%;background:${isCorrect ? '#10b981' : OPTION_COLORS[key]};"></div>
          </div>
        </div>
      `;
    }).join('');

    const editorHtml = editMode
      ? `
        <div style="display:flex;flex-direction:column;gap:8px;">
          <textarea class="tf7-cls-textarea" data-cls-q-edit aria-label="Soru metni">${escapeHTML(question)}</textarea>
          ${keys.map((key, idx) => `
            <div style="display:flex;align-items:center;gap:6px;">
              <span class="tf7-cls-opt-badge" style="background:${OPTION_COLORS[key]};">${key}</span>
              <input type="text" class="tf7-cls-input" data-cls-opt-edit="${idx}" value="${escapeHTML(options[idx] || '')}" aria-label="${key} şıkkı" />
            </div>
          `).join('')}
          <div style="display:flex;align-items:center;gap:8px;font-size:12px;">
            <label for="clsCorrectSelect">Doğru Şık:</label>
            <select id="clsCorrectSelect" class="tf7-cls-input" style="width:auto;" data-cls-correct-select>
              ${keys.map((k, idx) => `<option value="${idx}"${idx === correctIdx ? ' selected' : ''}>${k}</option>`).join('')}
            </select>
            <button type="button" class="tf7-cls-btn primary" data-cls-save-edit>Kaydet</button>
          </div>
        </div>
      `
      : `<p class="tf7-cls-qtext">${formatMathHTML(question)}</p>`;

    return `
      <div class="tf7-cls-grid">
        <div class="tf7-cls-card">
          <div class="tf7-cls-card-head">
            <span>Kavram Sorusu & Canlı Dağılım</span>
            <span>Toplam Yanıt: <strong style="color:var(--text-primary,#f4f4f5);">${total}</strong></span>
          </div>
          ${editorHtml}
          <div class="tf7-cls-bars">${barsHtml}</div>
          ${revealCorrect && explanation ? `<div class="tf7-cls-explain"><strong>Açıklama:</strong> ${formatMathHTML(explanation)}</div>` : ''}
          <div class="tf7-cls-actions">
            <button type="button" class="tf7-cls-btn${revealCorrect ? ' active' : ''}" data-cls-reveal>
              ${revealCorrect ? 'Doğru Cevabı Gizle' : 'Doğru Cevabı Göster'}
            </button>
            <button type="button" class="tf7-cls-btn" data-cls-edit-toggle>
              ${editMode ? 'Düzenlemeyi Kapat' : 'Soruyu Düzenle'}
            </button>
            <button type="button" class="tf7-cls-btn" data-cls-reset>Sıfırla</button>
            <button type="button" class="tf7-cls-btn primary" data-cls-export-pdf title="Sınıf tahmin grafiğini yazdırılabilir Öğrenci Deney Föyüne aktar">Deney Föyüne Aktar (PDF)</button>
          </div>
          <div class="tf7-cls-actions" style="padding-top:4px;border-top:1px solid var(--border-subtle,rgba(148,163,184,0.18));">
            <span style="font-size:11.5px;color:var(--text-muted,#a1a1aa);font-weight:600;">Hızlı Sınıf Tıklayıcı:</span>
            ${keys.map((k) => `<button type="button" class="tf7-cls-btn" data-cls-quick="${k}">+1 ${k}</button>`).join('')}
          </div>
        </div>

        <div class="tf7-cls-card">
          <div class="tf7-cls-card-head">
            <span>Öğrenci Katılımı (Aynı Tarayıcı)</span>
            <button type="button" class="tf7-cls-btn" data-cls-new-code style="padding:3px 8px;font-size:11px;">Yeni Kod</button>
          </div>
          <div class="tf7-cls-code-box">
            <div>
              <div style="font-size:10.5px;color:var(--text-muted,#a1a1aa);text-transform:uppercase;letter-spacing:0.06em;">Oturum Kodu</div>
              <div class="tf7-cls-code" data-cls-session-code>${escapeHTML(sessionCode)}</div>
            </div>
            ${channel ? '<button type="button" class="tf7-cls-btn primary" data-cls-copy-link>Bağlantıyı kopyala</button>' : ''}
          </div>
          ${channel ? `<input class="tf7-cls-input" data-cls-link readonly value="${escapeHTML(buildShareUrl())}" aria-label="Öğrenci katılım bağlantısı" />` : ''}
          <div style="font-size:12px;color:var(--text-muted,#a1a1aa);line-height:1.5;">
            ${channel
              ? 'Katılım bağlantısını aynı tarayıcının yeni bir sekmesinde açın.'
              : 'Bu tarayıcıda öğrenci katılımı aynı sekmede kullanılabilir.'}
            Sınıftaki diğer yanıtları hızlı tıklayıcıyla ekleyebilirsiniz.
          </div>
        </div>
      </div>
    `;
  }

  function renderStudentView() {
    const options = studentQuestion?.options ?? [];
    const optsHtml = options.map((option, index) => {
      const key = OPTION_KEYS[index];
      const selected = studentChoice === key;
      return `
        <button type="button" class="tf7-cls-student-opt${selected ? ' selected' : ''}" data-stu-choice="${key}"
          aria-pressed="${selected}" ${pendingVote || studentReceipt ? 'disabled' : ''}>
          <span class="tf7-cls-opt-badge" style="background:${OPTION_COLORS[key]};">${key}</span>
          <span>${formatMathHTML(option)}</span>
        </button>
      `;
    }).join('');

    return `
      <div class="tf7-cls-card" style="max-width:620px;margin:0 auto;">
        <div class="tf7-cls-card-head">
          <span>Öğrenci Katılımı</span>
          <span>Aynı tarayıcı</span>
        </div>
        <form data-stu-join style="display:flex;gap:8px;align-items:center;">
          <input type="text" inputmode="numeric" class="tf7-cls-input" data-stu-code ${pendingVote ? 'disabled' : ''} value="${escapeHTML(studentCode)}" placeholder="6 haneli oturum kodu" maxlength="6" aria-label="Oturum kodu" />
          <button type="submit" class="tf7-cls-btn" ${pendingVote ? 'disabled' : ''}>Soruyu Çek</button>
        </form>
        ${studentQuestion ? `
          <p class="tf7-cls-qtext">${formatMathHTML(studentQuestion.question)}</p>
          <div style="display:flex;flex-direction:column;gap:8px;">${optsHtml}</div>
          <div class="tf7-cls-actions">
            <button type="button" class="tf7-cls-btn primary" data-stu-submit ${!studentChoice || pendingVote || studentReceipt ? 'disabled' : ''}>Yanıtı Gönder</button>
          </div>
        ` : ''}
        <div role="status">
          ${escapeHTML(status)}
          ${studentReceipt ? `
            <div class="tf7-cls-verify">
              <strong>Yanıtınız kaydedildi.</strong><br/>
              Seçiminiz: <strong>${escapeHTML(studentChoice)}</strong> · Doğrulama Kodu: <strong>${escapeHTML(studentReceipt)}</strong>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function submitStudentVote() {
    if (!studentChoice || !studentQuestion || pendingVote || studentReceipt) return;
    const vote = {
      type: 'vote',
      code: studentQuestion.code,
      round: studentQuestion.round,
      choice: studentChoice,
      studentId
    };
    if (hosting && vote.code === sessionCode) {
      const receipt = receiveVote(vote);
      if (receipt) receiveReceipt(receipt);
      return;
    }
    pendingVote = true;
    status = 'Öğretmen sekmesinin onayı bekleniyor…';
    render();
    timer = setTimeout(() => {
      pendingVote = false;
      status = 'Yanıt onaylanmadı. Öğretmen sekmesinin açık olduğunu kontrol edip tekrar deneyin.';
      if (modalEl?.hasAttribute('open') && activeTab === 'student') render();
    }, 2500);
    channel?.postMessage(vote);
  }

  function selectTab(tab) {
    activeTab = tab;
    if (tab === 'teacher') {
      hosting = true;
      broadcastState();
      render();
    } else if (studentCode || hosting) {
      syncStudent(studentCode || sessionCode);
    } else {
      render();
    }
  }

  function bindEvents(root) {
    root.querySelector('[data-cls-close]').addEventListener('click', close);
    root.querySelectorAll('[data-cls-tab]').forEach((button) => {
      button.addEventListener('click', () => selectTab(button.dataset.clsTab));
    });

    if (activeTab === 'teacher') {
      root.querySelector('[data-cls-reveal]').addEventListener('click', () => {
        revealCorrect = !revealCorrect;
        render();
      });
      root.querySelector('[data-cls-edit-toggle]').addEventListener('click', () => {
        editMode = !editMode;
        render();
        if (editMode) root.querySelector('[data-cls-q-edit]').focus();
      });
      root.querySelector('[data-cls-save-edit]')?.addEventListener('click', () => {
        const question = root.querySelector('[data-cls-q-edit]').value.trim() || teacherQuestion.question;
        const options = [...root.querySelectorAll('[data-cls-opt-edit]')]
          .map((input, index) => input.value.trim() || teacherQuestion.options[index]);
        const correctIdx = Number(root.querySelector('[data-cls-correct-select]').value);
        teacherQuestion = { question, options, correctIdx, explanation: '' };
        editMode = false;
        resetVotes();
        root.querySelector('[data-cls-edit-toggle]').focus();
        onAnnounce?.('Kavram sorusu güncellendi.');
      });
      root.querySelector('[data-cls-reset]').addEventListener('click', () => {
        resetVotes();
        onAnnounce?.('Sınıf dağılım yanıtları sıfırlandı.');
      });
      root.querySelectorAll('[data-cls-quick]').forEach((button) => {
        button.addEventListener('click', () => recordVote(button.dataset.clsQuick));
      });
      root.querySelector('[data-cls-new-code]').addEventListener('click', () => {
        const oldCode = sessionCode;
        do sessionCode = generateSessionCode(); while (sessionCode === oldCode);
        if (studentCode === oldCode) {
          studentCode = sessionCode;
          studentQuestion = null;
          resetStudentAnswer();
        }
        resetVotes();
        onAnnounce?.(`Yeni oturum kodu oluşturuldu: ${sessionCode}`);
      });
      root.querySelector('[data-cls-export-pdf]')?.addEventListener('click', () => {
        close();
        document.getElementById('btnExportReport')?.click();
        onAnnounce?.('Sınıf tahmin dağılımı Öğrenci Deney Föyüne aktarıldı.');
      });
      root.querySelector('[data-cls-copy-link]')?.addEventListener('click', async () => {
        const link = root.querySelector('[data-cls-link]');
        try {
          await navigator.clipboard.writeText(link.value);
          onAnnounce?.('Öğrenci katılım bağlantısı panoya kopyalandı.');
        } catch {
          link.select();
          onAnnounce?.('Bağlantı seçildi. Kopyalayabilirsiniz.');
        }
      });
      return;
    }

    root.querySelector('[data-stu-join]').addEventListener('submit', (event) => {
      event.preventDefault();
      syncStudent(root.querySelector('[data-stu-code]').value);
    });
    root.querySelectorAll('[data-stu-choice]').forEach((button) => {
      button.addEventListener('click', () => {
        studentChoice = button.dataset.stuChoice;
        render();
      });
    });
    root.querySelector('[data-stu-submit]')?.addEventListener('click', submitStudentVote);
  }

  function render() {
    const root = ensureModal();
    const focused = root.contains(document.activeElement) ? document.activeElement : null;
    const focusAttribute = focused && [...focused.attributes].find(({ name }) => name.startsWith('data-'));
    const dialog = root.querySelector('.tf7-cls-dialog');
    const scrollTop = dialog?.scrollTop ?? 0;
    const sim = getActiveSim?.();
    const subtitle = sim?.title || 'Fizik kavram yoklaması';

    root.innerHTML = `
      <div class="tf7-cls-dialog">
        <div class="tf7-cls-header">
          <div>
            <div class="tf7-cls-title" id="classroomSessionTitle">Sınıf İçi Canlı Oturum ve Dağılım Panosu</div>
            <div class="tf7-cls-sub">${formatMathHTML(subtitle)}</div>
          </div>
          <button type="button" class="tf7-cls-btn" data-cls-close>Kapat</button>
        </div>
        <div class="tf7-cls-tabs" role="group" aria-label="Katılım görünümü">
          <button type="button" class="tf7-cls-tab${activeTab === 'teacher' ? ' active' : ''}" aria-pressed="${activeTab === 'teacher'}" data-cls-tab="teacher">Öğretmen Panosu</button>
          <button type="button" class="tf7-cls-tab${activeTab === 'student' ? ' active' : ''}" aria-pressed="${activeTab === 'student'}" data-cls-tab="student">Öğrenci Katılımı</button>
        </div>
        <div class="tf7-cls-body">
          ${activeTab === 'teacher' ? renderTeacherView() : renderStudentView()}
        </div>
      </div>
    `;
    bindEvents(root);
    root.querySelector('.tf7-cls-dialog').scrollTop = scrollTop;
    if (focused) {
      const replacement = focusAttribute && root.querySelector(
        `[${focusAttribute.name}="${CSS.escape(focusAttribute.value)}"]:not(:disabled)`
      );
      (replacement || root.querySelector('[data-cls-close]')).focus({ preventScroll: true });
    }
  }

  function open(initialTab = 'teacher', returnFocus = document.activeElement) {
    refreshFromActiveSim();
    const root = ensureModal();
    if (!root.hasAttribute('open')) opener = returnFocus;
    if (initialTab === 'student') {
      const urlCode = new URLSearchParams(location.search).get('poll');
      if (urlCode) studentCode = urlCode;
    }
    selectTab(initialTab);
    if (!root.hasAttribute('open')) {
      if (typeof root.showModal === 'function') root.showModal();
      else root.setAttribute('open', '');
    }
    const initialFocus = initialTab === 'student' ? '[data-stu-code]' : '[data-cls-close]';
    root.querySelector(initialFocus).focus();
  }

  function close() {
    if (!modalEl?.hasAttribute('open')) return;
    if (typeof modalEl.close === 'function') modalEl.close();
    else modalEl.removeAttribute('open');
    if (opener?.getClientRects().length) opener.focus();
    opener = null;
  }

  function destroy() {
    close();
    clearTimeout(timer);
    channel?.close();
    modalEl?.remove();
    modalEl = null;
  }

  return {
    open,
    close,
    isOpen: () => Boolean(modalEl?.hasAttribute('open')),
    getPollSnapshot,
    getSessionCode: () => sessionCode,
    getVotes: () => ({ ...votes }),
    recordVote,
    resetVotes,
    refreshFromActiveSim,
    destroy
  };
}
