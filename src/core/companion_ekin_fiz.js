/**
 * Ekin & FİZ — Fizik Stüdyo Canlı Laboratuvar Rehberi
 * Ekin (ana karakter · lise fizik rehberi) ve FİZ (deney robotu)
 * hem 3B anasayfa kürsüsünde hem de 110 deneyin tamamında etkileşimli destek sunar.
 */

export const EKIN_SVG = `
<svg viewBox="0 0 48 48" width="34" height="34" fill="none" aria-hidden="true">
  <circle cx="24" cy="24" r="24" fill="#edf3f1"/>
  <path d="M10 46c1.6-7.6 6.4-11.5 14-11.5S36.4 38.4 38 46H10z" fill="#faf8f4" stroke="#2c2824" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M20.5 34.5l3.5 7 3.5-7" fill="#0f6b63" stroke="#2c2824" stroke-width="1.1" stroke-linejoin="round"/>
  <path d="M13.5 21.5c0-7.2 4.8-12.5 10.5-12.5s10.5 5.3 10.5 12.5v4.5c0 1.6-.8 2.8-1.8 3.4V24H15.3v5.4c-1-.6-1.8-1.8-1.8-3.4v-4.5z" fill="#322c26"/>
  <rect x="16.5" y="13.5" width="15" height="17.5" rx="7.5" fill="#f2d5bc" stroke="#2c2824" stroke-width="1.2"/>
  <rect x="17" y="18.6" width="6.2" height="4.8" rx="2" fill="#e6f5f3" fill-opacity="0.72" stroke="#0f6b63" stroke-width="1.2"/>
  <rect x="24.8" y="18.6" width="6.2" height="4.8" rx="2" fill="#e6f5f3" fill-opacity="0.72" stroke="#0f6b63" stroke-width="1.2"/>
  <line x1="23.2" y1="20.8" x2="24.8" y2="20.8" stroke="#0f6b63" stroke-width="1.2"/>
  <circle cx="20.1" cy="21" r="1.1" fill="#2c2824"/>
  <circle cx="27.9" cy="21" r="1.1" fill="#2c2824"/>
  <path d="M21.2 26.2c1.5 1.1 4.1 1.1 5.6 0" stroke="#995d44" stroke-width="1.2" stroke-linecap="round"/>
  <path d="M16 17.5c1.9-3.9 5.6-5.4 9-5.4 3.4 0 6.1 1.7 7 4.9-3-.5-5.5-2-7.6-3-2.5 1.4-5.2 2.7-8.4 3.5z" fill="#322c26"/>
</svg>`;

function makeFizAvatarSvg(uid) {
  const bgId = `fizAvBg-${uid}`;
  const tealId = `fizAvTeal-${uid}`;
  return `
<svg viewBox="0 0 48 48" width="34" height="34" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="${bgId}" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#E6F4F1"/>
      <stop offset="100%" stop-color="#D8EAE5"/>
    </linearGradient>
    <linearGradient id="${tealId}" x1="12" y1="12" x2="36" y2="20" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#149488"/>
      <stop offset="100%" stop-color="#0A4F4A"/>
    </linearGradient>
  </defs>
  <circle cx="24" cy="24" r="24" fill="url(#${bgId})"/>
  <line x1="24" y1="12.5" x2="24" y2="7.2" stroke="#B6914A" stroke-width="1.6" stroke-linecap="round"/>
  <circle cx="24" cy="6.2" r="2.3" fill="#D9480F" stroke="#1C222B" stroke-width="0.9"/>
  <circle cx="23.2" cy="5.4" r="0.7" fill="#FFE4D1"/>
  <rect x="8.5" y="19.5" width="2.8" height="7" rx="1.4" fill="#C6A25E" stroke="#1C222B" stroke-width="0.9"/>
  <rect x="36.7" y="19.5" width="2.8" height="7" rx="1.4" fill="#C6A25E" stroke="#1C222B" stroke-width="0.9"/>
  <rect x="10.8" y="12.5" width="26.4" height="20.5" rx="9" fill="#FAF8F3" stroke="#1C222B" stroke-width="1.2"/>
  <path d="M16 12.5h16c3.2 0 5.1 1.9 5.2 4.8H10.8c.1-2.9 2-4.8 5.2-4.8z" fill="url(#${tealId})" stroke="#1C222B" stroke-width="1"/>
  <rect x="13.5" y="18.2" width="21" height="11.8" rx="5.2" fill="#0F172A" stroke="#1C222B" stroke-width="1"/>
  <path d="M16.5 19.6h15" stroke="#FFFFFF" stroke-opacity="0.2" stroke-width="0.9" stroke-linecap="round"/>
  <rect x="17.8" y="21.4" width="3.6" height="4.4" rx="1.8" fill="#2DD4BF"/>
  <circle cx="19" cy="22.8" r="0.7" fill="#FFFFFF"/>
  <rect x="26.6" y="21.4" width="3.6" height="4.4" rx="1.8" fill="#2DD4BF"/>
  <circle cx="27.8" cy="22.8" r="0.7" fill="#FFFFFF"/>
  <path d="M21.2 27.3c1.5 1.1 4.1 1.1 5.6 0" stroke="#5EEAD4" stroke-width="1.2" stroke-linecap="round"/>
  <rect x="18" y="34" width="12" height="3.2" rx="1.6" fill="#C6A25E" stroke="#1C222B" stroke-width="0.9"/>
  <path d="M14.5 38.2c2.5-1.2 16.5-1.2 19 0l-1.5 5.3h-16l-1.5-5.3z" fill="#FAF8F3" stroke="#1C222B" stroke-width="1.1"/>
  <path d="M18.5 41h11" stroke="#2DD4BF" stroke-width="1.3" stroke-linecap="round"/>
</svg>`;
}

export const FIZ_SVG = makeFizAvatarSvg('default');

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function injectCompanionStyles() {
  if (document.getElementById('ekinFizStyles')) return;
  const style = document.createElement('style');
  style.id = 'ekinFizStyles';
  style.textContent = `
    .ef-dock {
      position: fixed;
      left: 12px;
      bottom: 12px;
      z-index: 36;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
      font-family: var(--font-sans, "Outfit", system-ui, sans-serif);
    }
    body.focus-mode .ef-dock,
    body.smartboard-mode .ef-dock,
    body.home-open .ef-dock {
      display: none !important;
    }
    .ef-toggle {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 36px;
      padding: 0 12px 0 6px;
      border-radius: var(--r-md, 8px);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.10));
      background: var(--bg-surface, #fdfbf7);
      color: var(--text-primary, #1f1b16);
      box-shadow: var(--glass-shadow, 0 2px 8px rgba(31, 27, 22, 0.06));
      font-size: 12.5px;
      font-weight: 500;
      cursor: pointer;
      transition: border-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1)), background-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
    }
    .ef-toggle:hover {
      border-color: var(--accent, #0f766e);
      background: var(--bg-elevated, #ede8dd);
    }
    .ef-toggle-ico {
      width: 24px;
      height: 24px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .ef-toggle-ico svg,
    .ef-toggle-ico img { width: 24px; height: 24px; border-radius: 6px; object-fit: cover; }
    .ef-status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--accent, #0f766e);
    }
    .ef-card {
      width: min(296px, calc(100vw - 24px));
      max-height: calc(100dvh - 120px);
      border-radius: var(--r-lg, 12px);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.10));
      background: var(--bg-surface, #fdfbf7);
      color: var(--text-primary, #1f1b16);
      box-shadow: 0 8px 24px rgba(15, 13, 10, 0.12);
      overflow-x: hidden;
      overflow-y: auto;
    }
    @media (min-width: 901px) {
      .ef-card {
        margin-left: 52px;
      }
    }
    .ef-card.hidden { display: none; }
    .ef-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 12px;
      border-bottom: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      background: var(--bg-elevated, #ede8dd);
    }
    .ef-tabs {
      display: inline-flex;
      gap: 4px;
    }
    .ef-tab {
      height: 26px;
      padding: 0 10px;
      border-radius: var(--r-sm, 6px);
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-secondary, #575046);
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
    }
    .ef-tab.active {
      background: var(--bg-surface, #fdfbf7);
      border-color: var(--border-subtle, rgba(31, 27, 22, 0.10));
      color: var(--text-primary, #1f1b16);
    }
    .ef-close {
      width: 26px;
      height: 26px;
      border-radius: var(--r-sm, 6px);
      border: none;
      background: transparent;
      color: var(--text-muted, #756c60);
      font-size: 16px;
      cursor: pointer;
      display: grid;
      place-items: center;
    }
    .ef-close:hover { background: var(--bg-hover, #e4ded0); color: var(--text-primary, #1f1b16); }
    .ef-body {
      padding: 12px;
      display: flex;
      gap: 10px;
      align-items: flex-start;
    }
    .ef-avatar { width: 36px; height: 36px; border-radius: 8px; overflow: hidden; flex-shrink: 0; }
    .ef-avatar svg,
    .ef-avatar img { width: 36px; height: 36px; display: block; border-radius: 8px; object-fit: cover; }
    .ef-text-col {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
      flex: 1;
    }
    .ef-speaker {
      font-size: 12px;
      font-weight: 500;
      color: var(--accent, #0f766e);
    }
    .ef-msg {
      margin: 0;
      font-size: 12.5px;
      line-height: 1.48;
      color: var(--text-primary, #1f1b16);
    }
    .ef-note {
      margin: 0;
      padding: 8px 10px;
      border-radius: var(--r-sm, 6px);
      background: var(--bg-elevated, #ede8dd);
      border-left: 2px solid var(--accent, #0f766e);
      font-size: 12px;
      line-height: 1.45;
      color: var(--text-secondary, #575046);
    }
    .ef-home-overlay {
      position: fixed;
      inset: 0;
      z-index: 88;
      background: rgba(15, 13, 10, 0.44);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .ef-home-overlay.hidden { display: none; }
    .ef-home-sheet {
      width: min(540px, 94vw);
      border-radius: var(--r-xl, 16px);
      background: var(--bg-surface, #fdfbf7);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.10));
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
      padding: 20px 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      color: var(--text-primary, #1f1b16);
    }
    .ef-home-pair {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .ef-home-avatars {
      display: inline-flex;
      gap: 6px;
      flex-shrink: 0;
    }
    .ef-home-avatars svg,
    .ef-home-avatars img { width: 42px; height: 42px; border-radius: 10px; object-fit: cover; }
    .ef-home-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }
    .ef-home-choice {
      text-align: left;
      padding: 10px 12px;
      border-radius: var(--r-md, 8px);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.10));
      background: var(--bg-elevated, #ede8dd);
      color: var(--text-primary, #1f1b16);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      gap: 2px;
      transition: border-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1)), background-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
    }
    .ef-home-choice:hover {
      border-color: var(--accent, #0f766e);
      background: var(--bg-hover, #e4ded0);
    }
    .ef-home-choice strong { font-size: 13px; font-weight: 500; }
    .ef-home-choice span { font-size: 12px; color: var(--text-secondary, #575046); }
    @media (max-width: 1100px) {
      .ef-dock {
        left: 12px;
        bottom: 108px;
      }
      .ef-card {
        max-height: calc(100dvh - 180px);
      }
    }
    @media (max-width: 900px) {
      .ef-dock { display: none; }
    }
    /* Homepage Entrance Greeting Popup (#efWelcomePopup — Obsidian Studio Corner Card) */
    .ef-welcome-card {
      position: fixed;
      left: 300px;
      right: auto;
      bottom: 28px;
      transform: none;
      z-index: 62;
      width: min(332px, calc(100vw - 328px));
      border-radius: 14px;
      background: rgba(20, 23, 28, 0.90);
      border: 1px solid rgba(255, 255, 255, 0.11);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28), 0 16px 40px rgba(0, 0, 0, 0.36);
      backdrop-filter: blur(20px) saturate(140%);
      -webkit-backdrop-filter: blur(20px) saturate(140%);
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      color: #f4f5f7;
      font-family: var(--font-sans, system-ui, sans-serif);
      transition: opacity 200ms ease, transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    .ef-welcome-card .ef-welcome-title { color: #f4f5f7; }
    .ef-welcome-card .ef-welcome-sub { color: #2dd4bf; }
    .ef-welcome-card .ef-welcome-msg { color: #a7b0be; }
    .ef-welcome-card .ef-welcome-mute { color: #8c95a3; }
    .ef-welcome-card .ef-welcome-mute:hover { color: #f4f5f7; }
    .ef-welcome-card .ef-close { color: #9ba3b0; }
    .ef-welcome-card .ef-close:hover { background: rgba(255, 255, 255, 0.08); color: #f4f5f7; }
    .ef-welcome-card .ef-welcome-btn {
      background: rgba(255, 255, 255, 0.06);
      border-color: rgba(255, 255, 255, 0.12);
      color: #f4f5f7;
    }
    .ef-welcome-card .ef-welcome-btn:hover {
      background: rgba(255, 255, 255, 0.12);
    }
    .ef-welcome-card .ef-welcome-btn.is-primary {
      background: #14b8a6;
      border-color: #14b8a6;
      color: #041514;
      font-weight: 600;
    }
    .ef-welcome-card .ef-duo-avatars {
      display: inline-flex;
      align-items: center;
      flex-shrink: 0;
    }
    .ef-welcome-card .ef-duo-avatars svg {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      box-shadow: 0 0 0 2px #14171c;
      display: block;
    }
    .ef-welcome-card .ef-duo-avatars svg + svg {
      margin-left: -10px;
    }
    .ef-welcome-card button {
      touch-action: manipulation;
    }
    .ef-welcome-card .ef-close {
      width: 34px;
      height: 34px;
      flex-shrink: 0;
    }
    .ef-welcome-card.hidden {
      display: none;
    }
    body:not(.home-open) .ef-welcome-card,
    body.lab3d-drawer-open .ef-welcome-card {
      display: none !important;
    }
    .ef-welcome-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .ef-welcome-title {
      font-size: 13.5px;
      font-weight: 700;
      letter-spacing: -0.01em;
      color: var(--text-primary, #1f1b16);
    }
    .ef-welcome-sub {
      font-size: 11px;
      font-weight: 600;
      color: var(--accent, #0f766e);
    }
    .ef-welcome-msg {
      margin: 0;
      font-size: 12.5px;
      line-height: 1.48;
      color: var(--text-secondary, #575046);
    }
    .ef-welcome-grades {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 6px;
    }
    .ef-welcome-grade {
      height: 30px;
      border-radius: 8px;
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.12));
      background: var(--bg-elevated, #ede8dd);
      color: var(--text-primary, #1f1b16);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: border-color 140ms ease, background-color 140ms ease, color 140ms ease;
    }
    .ef-welcome-grade:hover {
      border-color: var(--accent, #0f766e);
      background: var(--accent-soft, rgba(15, 118, 110, 0.12));
      color: var(--accent, #0f766e);
    }
    .ef-welcome-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .ef-welcome-actions {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .ef-welcome-btn {
      height: 30px;
      padding: 0 11px;
      border-radius: 8px;
      border: 1px solid var(--border-strong, rgba(31, 27, 22, 0.16));
      background: var(--bg-elevated, #ede8dd);
      color: var(--text-primary, #1f1b16);
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .ef-welcome-btn.is-primary {
      background: var(--accent, #0f766e);
      border-color: var(--accent, #0f766e);
      color: var(--accent-fg, #ffffff);
    }
    .ef-welcome-mute {
      border: none;
      background: transparent;
      color: var(--text-muted, #787166);
      font-size: 11px;
      cursor: pointer;
      padding: 4px 2px;
    }
    .ef-welcome-mute:hover {
      color: var(--text-primary, #1f1b16);
      text-decoration: underline;
    }
    @media (max-width: 959px) {
      .ef-welcome-card {
        left: 12px;
        right: 12px;
        transform: none;
        bottom: 72px;
        width: auto;
        padding: 12px 14px;
        gap: 9px;
      }
      .ef-welcome-card .ef-close {
        width: 44px;
        height: 44px;
      }
      .ef-welcome-card .ef-home-avatars svg {
        width: 34px;
        height: 34px;
      }
    }
    .ef-dock button:focus-visible,
    .ef-home-sheet button:focus-visible,
    .ef-welcome-card button:focus-visible {
      outline: 2px solid var(--tf7-orange, #0F6B63);
      outline-offset: 2px;
    }
    @media (prefers-reduced-motion: reduce) {
      .ef-dock *,
      .ef-home-sheet *,
      .ef-welcome-card {
        transition-duration: 0.01ms !important;
      }
    }
  `;
  document.head.appendChild(style);
}

export function createEkinFizCompanion({ onPickGrade, onOpenRandomSim, onOpenDailySim, onOpenSandbox } = {}) {
  injectCompanionStyles();

  let activeSim = null;
  let activeSpeaker = 'ekin'; // 'ekin' | 'fiz'
  let isOpen = false;
  let fizMessage = 'Sürgüleri oynat veya deneyi başlat; ölçümleri birlikte izleyelim.';

  // 1) In-simulation collapsible corner dock
  const dock = document.createElement('section');
  dock.id = 'ekinFizDock';
  dock.className = 'ef-dock';
  dock.setAttribute('aria-label', 'Ekin ve FİZ Deney Yardımcısı');
  dock.innerHTML = `
    <div id="efCard" class="ef-card hidden" role="region" aria-live="polite">
      <div class="ef-card-head">
        <div class="ef-tabs" role="tablist">
          <button type="button" class="ef-tab active" data-ef-tab="ekin" role="tab" aria-selected="true">Ekin</button>
          <button type="button" class="ef-tab" data-ef-tab="fiz" role="tab" aria-selected="false">FİZ</button>
        </div>
        <button type="button" class="ef-close" id="efCloseBtn" aria-label="Yardımcıyı gizle"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
      </div>
      <div class="ef-body" id="efBody"></div>
    </div>
    <button type="button" class="ef-toggle" id="efToggleBtn" aria-expanded="false" aria-controls="efCard" title="Ekin ve FİZ deney yardımcısını aç/kapat">
      <span class="ef-toggle-ico">${makeFizAvatarSvg('dock-btn')}</span>
      <span>Ekin &amp; FİZ</span>
      <span class="ef-status-dot" aria-hidden="true"></span>
    </button>
  `;
  document.body.appendChild(dock);

  const cardEl = dock.querySelector('#efCard');
  const bodyEl = dock.querySelector('#efBody');
  const toggleBtn = dock.querySelector('#efToggleBtn');
  const closeBtn = dock.querySelector('#efCloseBtn');
  const formatSimpleMath = (s) => escapeHtml(s).replace(/([A-Za-zığüşöçİĞÜŞÖÇ])_([A-Za-z0-9ığüşöçİĞÜŞÖÇ]+)/g, '$1<sub>$2</sub>');

  function renderDock() {
    dock.querySelectorAll('.ef-tab').forEach((btn) => {
      const act = btn.dataset.efTab === activeSpeaker;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-selected', String(act));
    });

    if (activeSpeaker === 'ekin') {
      const ctx = activeSim?.context || activeSim?.outcome || 'Bu deneyde değişkenleri değiştirip sonucun grafikte nasıl davrandığını inceleyebilirsin.';
      const tip = activeSim?.misconception
        ? `Dikkat: ${activeSim.misconception}`
        : (activeSim?.steps?.[0] ? `İlk adım: ${activeSim.steps[0]}` : 'İlk ölçüm için alttaki Başlat düğmesine bas.');
      bodyEl.innerHTML = `
        <div class="ef-avatar">${EKIN_SVG}</div>
        <div class="ef-text-col">
          <span class="ef-speaker">Ekin · Fizik Rehberi</span>
          <p class="ef-msg">${formatSimpleMath(ctx)}</p>
          <p class="ef-note">${formatSimpleMath(tip)}</p>
        </div>
      `;
    } else {
      const stepHint = activeSim?.steps?.[0]
        ? `Öneri: ${activeSim.steps[0]}`
        : 'Ölçüm düğmesiyle birkaç nokta kaydedip eğriyi karşılaştır.';
      bodyEl.innerHTML = `
        <div class="ef-avatar">${makeFizAvatarSvg('dock-card')}</div>
        <div class="ef-text-col">
          <span class="ef-speaker">FİZ · Deney Robotu</span>
          <p class="ef-msg">${formatSimpleMath(fizMessage)}</p>
          <p class="ef-note">${formatSimpleMath(stepHint)}</p>
        </div>
      `;
    }
  }

  const setOpen = (open) => {
    isOpen = !!open;
    cardEl.classList.toggle('hidden', !isOpen);
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) renderDock();
  };

  toggleBtn.addEventListener('click', () => setOpen(!isOpen));
  closeBtn.addEventListener('click', () => setOpen(false));
  dock.querySelectorAll('.ef-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSpeaker = btn.dataset.efTab;
      renderDock();
    });
  });

  // 2) Guide opened explicitly from the room or its menu
  const homeOverlay = document.createElement('div');
  homeOverlay.id = 'ekinFizHomeModal';
  homeOverlay.className = 'ef-home-overlay hidden';
  homeOverlay.setAttribute('role', 'dialog');
  homeOverlay.setAttribute('aria-modal', 'true');
  homeOverlay.setAttribute('aria-label', 'Ekin ve FİZ Laboratuvar Rehberi');
  homeOverlay.innerHTML = `
    <div class="ef-home-sheet">
      <div class="ef-home-pair" style="justify-content:space-between;">
        <div class="ef-home-pair">
          <div class="ef-home-avatars">${EKIN_SVG}${makeFizAvatarSvg('home-modal')}</div>
          <div>
            <div style="font-size:16px;font-weight:500;">Ekin &amp; FİZ</div>
            <div style="font-size:12.5px;color:var(--text-secondary);">TYMM Fizik Laboratuvarı · Deney Rehberi</div>
          </div>
        </div>
        <button type="button" class="ef-close" id="efHomeClose" aria-label="Rehberi kapat"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
      </div>
      <p style="margin:0;font-size:13.5px;line-height:1.5;color:var(--text-secondary);">
        Merhaba. Ben <strong>Ekin</strong>, yanımdaki deney robotu <strong>FİZ</strong>. Hangi sınıfın laboratuvar masasına geçelim? Deney sırasında sol alttaki <strong>Ekin &amp; FİZ</strong> düğmesinden her an ipucu alabilirsin.
      </p>
      <div class="ef-home-grid">
        <button type="button" class="ef-home-choice" data-ef-grade="9">
          <strong>9. Sınıf Masası</strong>
          <span>Kuvvet, Arşimet ve ısı</span>
        </button>
        <button type="button" class="ef-home-choice" data-ef-grade="10">
          <strong>10. Sınıf Masası</strong>
          <span>Hareket, salınım ve elektrik</span>
        </button>
        <button type="button" class="ef-home-choice" data-ef-grade="11">
          <strong>11. Sınıf Masası</strong>
          <span>Atışlar, limit hız ve optik</span>
        </button>
        <button type="button" class="ef-home-choice" data-ef-grade="12">
          <strong>12. Sınıf Masası</strong>
          <span>Jiroskop, dalga ve modern fizik</span>
        </button>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button type="button" class="t-btn" id="efHomeSandbox">Serbest Lab</button>
        <button type="button" class="t-btn primary" id="efHomeRandom">Önerilen Deneyi Aç</button>
      </div>
    </div>
  `;
  document.body.appendChild(homeOverlay);

  let homeOpener = null;
  const closeHomeGuide = () => {
    if (homeOverlay.classList.contains('hidden')) return;
    homeOverlay.classList.add('hidden');
    if (homeOpener?.isConnected) homeOpener.focus({ preventScroll: true });
    homeOpener = null;
  };
  homeOverlay.querySelector('#efHomeClose').addEventListener('click', closeHomeGuide);
  homeOverlay.addEventListener('click', (e) => { if (e.target === homeOverlay) closeHomeGuide(); });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !homeOverlay.classList.contains('hidden')) {
      e.preventDefault();
      e.stopPropagation();
      closeHomeGuide();
    }
  });
  homeOverlay.querySelectorAll('[data-ef-grade]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeHomeGuide();
      onPickGrade?.(Number(btn.dataset.efGrade));
    });
  });
  homeOverlay.querySelector('#efHomeSandbox').addEventListener('click', () => {
    closeHomeGuide();
    onOpenSandbox?.();
  });
  homeOverlay.querySelector('#efHomeRandom').addEventListener('click', () => {
    closeHomeGuide();
    onOpenRandomSim?.();
  });

  // 3) Homepage Entrance Greeting Popup (#efWelcomePopup)
  const WELCOME_DISMISS_KEY = 'tymm_welcome_dismissed';
  let welcomeDismissed = false;
  try {
    welcomeDismissed = sessionStorage.getItem(WELCOME_DISMISS_KEY) === '1'
      || localStorage.getItem(WELCOME_DISMISS_KEY) === '1';
  } catch {}

  const welcomePopup = document.createElement('aside');
  welcomePopup.id = 'efWelcomePopup';
  welcomePopup.className = 'ef-welcome-card hidden';
  welcomePopup.setAttribute('role', 'dialog');
  welcomePopup.setAttribute('aria-label', 'Ekin ve FİZ Hoş Geldin Rehberi');
  welcomePopup.innerHTML = `
    <div class="ef-welcome-head">
      <div class="ef-home-pair">
        <div class="ef-duo-avatars">${EKIN_SVG}${makeFizAvatarSvg('welcome')}</div>
        <div>
          <div class="ef-welcome-title">Ekin ve FİZ</div>
          <div class="ef-welcome-sub">Laboratuvar rehberin</div>
        </div>
      </div>
      <button type="button" class="ef-close" id="efWelcomeClose" aria-label="Karşılama penceresini kapat">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    </div>
    <p class="ef-welcome-msg">
      Bir masaya dokun ya da günün deneyiyle hemen başla.
    </p>
    <div class="ef-welcome-foot">
      <button type="button" class="ef-welcome-mute" id="efWelcomeMute">Bir daha gösterme</button>
      <div class="ef-welcome-actions">
        <button type="button" class="ef-welcome-btn" id="efWelcomeSandbox">Serbest Lab</button>
        <button type="button" class="ef-welcome-btn is-primary" id="efWelcomeDaily">Günün Deneyi</button>
      </div>
    </div>
  `;
  document.body.appendChild(welcomePopup);

  const dismissWelcome = (persistLocal = false) => {
    welcomeDismissed = true;
    welcomePopup.classList.add('hidden');
    try {
      sessionStorage.setItem(WELCOME_DISMISS_KEY, '1');
      if (persistLocal) localStorage.setItem(WELCOME_DISMISS_KEY, '1');
    } catch {}
  };

  const showWelcome = (force = false) => {
    if (force) {
      welcomeDismissed = false;
      try {
        sessionStorage.removeItem(WELCOME_DISMISS_KEY);
        localStorage.removeItem(WELCOME_DISMISS_KEY);
      } catch {}
    }
    if (!welcomeDismissed) welcomePopup.classList.remove('hidden');
  };

  welcomePopup.querySelector('#efWelcomeClose').addEventListener('click', () => dismissWelcome(false));
  welcomePopup.querySelector('#efWelcomeMute').addEventListener('click', () => dismissWelcome(true));
  welcomePopup.querySelectorAll('[data-ef-welcome-grade]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dismissWelcome(false);
      onPickGrade?.(Number(btn.dataset.efWelcomeGrade));
    });
  });
  welcomePopup.querySelector('#efWelcomeSandbox').addEventListener('click', () => {
    dismissWelcome(false);
    onOpenSandbox?.();
  });
  welcomePopup.querySelector('#efWelcomeDaily').addEventListener('click', () => {
    dismissWelcome(false);
    (onOpenDailySim || onOpenRandomSim)?.();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !welcomePopup.classList.contains('hidden')) {
      dismissWelcome(false);
    }
  });

  renderDock();

  return {
    setSimulation(sim) {
      activeSim = sim || null;
      fizMessage = sim
        ? `${sim.code} hazır. Parametreleri değiştirip sağdaki canlı grafiği gözlemle.`
        : 'Sürgüleri oynat veya deneyi başlat; ölçümleri birlikte izleyelim.';
      if (isOpen) renderDock();
    },
    react(message) {
      if (!message) return;
      fizMessage = message;
      activeSpeaker = 'fiz';
      if (isOpen) renderDock();
    },
    openHomeGuide() {
      dismissWelcome(false);
      homeOpener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      homeOverlay.classList.remove('hidden');
      homeOverlay.querySelector('#efHomeClose')?.focus({ preventScroll: true });
    },
    dismissWelcome,
    showWelcome,
    isWelcomeOpen: () => !welcomePopup.classList.contains('hidden')
  };
}
