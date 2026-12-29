/**
 * Ekin & FİZ — Fizik Stüdyo Canlı Laboratuvar Rehberi
 * Ekin (ana karakter · lise fizik rehberi) ve FİZ (deney robotu)
 * hem 3B anasayfa kürsüsünde hem de tüm deneylerde etkileşimli destek sunar.
 */
import { formatMathHTML } from './canvas2d.js';
import { portraits, presentSpeaker } from './zirve/companions.js';
import { guides } from './zirve/guides.js';
import { covers } from './zirve/covers.js';
import { makeFizAvatarSvg } from './fiz_mascot.js';
import { captureFocusOpener, focusDialogInitial, restoreFocusOpener, trapDialogTabKey } from './dialog_focus.js';

export const EKIN_SVG = `<img class="ef-char-img ef-ekin-img" src="assets/ekin_avatar.webp?v=9.46.98" width="36" height="36" alt="Ekin" decoding="async" />`;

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
      transition: border-color 160ms cubic-bezier(0.23, 1, 0.32, 1), background-color 160ms cubic-bezier(0.23, 1, 0.32, 1), transform 160ms cubic-bezier(0.23, 1, 0.32, 1);
    }
    @media (hover: hover) and (pointer: fine) {
      .ef-toggle:hover {
        border-color: var(--accent, #0f766e);
        background: var(--bg-elevated, #ede8dd);
        transform: translateY(-1px);
      }
    }
    .ef-toggle:active {
      transform: translateY(0);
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
      transform-origin: bottom left;
      animation: efCardIn 190ms cubic-bezier(0.23, 1, 0.32, 1);
    }
    @keyframes efCardIn {
      from {
        opacity: 0;
        transform: translateY(4px) scale(0.97);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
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
    .ef-welcome-card .ef-duo-avatars svg,
    .ef-welcome-card .ef-duo-avatars img {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      box-shadow: 0 0 0 2px #14171c;
      display: block;
      object-fit: cover;
    }
    .ef-welcome-card .ef-duo-avatars > * + * {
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
      .ef-welcome-card .ef-home-avatars svg,
      .ef-welcome-card .ef-home-avatars img {
        width: 34px;
        height: 34px;
      }
    }
    .ef-dock button:focus-visible,
    .ef-home-sheet button:focus-visible,
    .ef-welcome-card button:focus-visible {
      outline: 2px solid var(--accent, #4CE0D6);
      outline-offset: 2px;
    }
    @media (prefers-reduced-motion: reduce) {
      .ef-dock *,
      .ef-home-sheet *,
      .ef-welcome-card {
        animation: none !important;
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
  let fizMessage = '';

  // 1) In-simulation collapsible corner dock
  const dock = document.createElement('section');
  dock.id = 'ekinFizDock';
  dock.className = 'ef-dock';
  dock.setAttribute('aria-label', 'Ekin ve FİZ Deney Yardımcısı');
  dock.innerHTML = `
    <div id="efCard" class="ef-card hidden" role="region" aria-label="Deney rehberi">
      <div class="ef-card-head">
        <div class="ef-tabs" role="tablist" aria-label="Rehber seç">
          <button type="button" class="ef-tab" data-ef-tab="ekin" id="efEkinTab" role="tab" aria-controls="efBody">Ekin</button>
          <button type="button" class="ef-tab" data-ef-tab="fiz" id="efFizTab" role="tab" aria-controls="efBody">Fiz</button>
        </div>
        <button type="button" class="ef-close" id="efCloseBtn" aria-label="Rehberi kapat"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12m0-12L6 18"/></svg></button>
      </div>
      <div class="ef-body" id="efBody" role="tabpanel" tabindex="0">
        <div class="ef-avatar"><img alt="" width="84" height="100"></div>
        <div class="ef-text-col" aria-live="polite" aria-atomic="true"></div>
      </div>
    </div>
    <button type="button" class="ef-toggle" id="efToggleBtn" aria-label="Ekin ve Fiz" aria-expanded="false" aria-controls="efCard" title="Ekin ve Fiz ile deneyi incele">
      <span class="ef-toggle-ico"><img src="assets/ekin_avatar.webp" alt=""><img src="assets/fiz-portrait.webp" alt=""></span>
      <span>Ekin ve Fiz</span>
    </button>
  `;
  document.body.appendChild(dock);

  const cardEl = dock.querySelector('#efCard');
  const bodyEl = dock.querySelector('#efBody');
  const toggleBtn = dock.querySelector('#efToggleBtn');
  const compactBtn = document.getElementById('efCompactBtn');
  const tabs = [...dock.querySelectorAll('.ef-tab')];
  const copy = bodyEl.querySelector('.ef-text-col');
  const image = bodyEl.querySelector('img');
  const step = (i) => activeSim?.steps?.[i]?.replace(/^[^:]{1,20}:\s*/, '');

  function renderDock(animate = false) {
    for (const tab of tabs) {
      const selected = tab.dataset.efTab === activeSpeaker;
      tab.classList.toggle('active', selected);
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected) bodyEl.setAttribute('aria-labelledby', tab.id);
    }
    const cover = covers.find(([, id]) => 'FİZ.' + id === activeSim?.code);
    const question = cover?.[4].question || guides[activeSim?.code]?.prompt || step(0);
    const task = cover?.[5] || step(1) || activeSim?.context || activeSim?.outcome;
    const hint = cover?.[4].hint || step(2) || 'Tek bir ayarı değiştir. Önceki ölçümünle ne fark görüyorsun?';
    const ekin = activeSpeaker === 'ekin';
    const message = ekin ? question : fizMessage || hint;
    const note = ekin ? task : activeSim?.misconception || question;
    copy.innerHTML = `
      <strong class="ef-speaker">${ekin ? 'Ekin soruyor' : 'Fiz’den ipucu'}</strong>
      <p class="ef-msg">${formatMathHTML(message || 'Deneyde hangi değişkeni incelemek istersin?')}</p>
      ${note ? '<p class="ef-note">' + formatMathHTML(note) + '</p>' : ''}
    `;
    cardEl.scrollTop = 0;
    presentSpeaker(image, copy.querySelector('.ef-msg'), activeSpeaker, animate);
  }

  function setOpen(open, focus = false, animate = false) {
    isOpen = open;
    cardEl.classList.toggle('hidden', !open);
    toggleBtn.setAttribute('aria-expanded', String(open));
    compactBtn?.setAttribute('aria-expanded', String(open));
    if (open) {
      renderDock(animate);
      if (focus) dock.querySelector('.ef-tab.active').focus({preventScroll:true});
    } else if (focus) {
      const target = toggleBtn.offsetWidth ? toggleBtn : document.querySelector('#experimentToolsMenu summary');
      target?.focus({preventScroll:true});
    }
  }
  toggleBtn.addEventListener('click', (e) => setOpen(!isOpen, true, e.detail > 0));
  compactBtn?.addEventListener('click', (e) => {
    compactBtn.closest('details').open = false;
    setOpen(true, true, e.detail > 0);
  });
  dock.querySelector('#efCloseBtn').addEventListener('click', () => setOpen(false, true));
  for (const tab of tabs) {
    tab.addEventListener('click', (event) => {
      if (activeSpeaker === tab.dataset.efTab) return;
      activeSpeaker = tab.dataset.efTab;
      renderDock(event.detail > 0);
    });
  }
  dock.addEventListener('keydown', (event) => {
    if (!isOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false, true);
    } else if (tabs.includes(event.target) && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs[1] : tabs.find(t => t !== event.target);
      next.click();
      next.focus({preventScroll:true});
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (isOpen && !dock.contains(event.target) && !compactBtn?.contains(event.target)) setOpen(false);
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
          <div class="ef-home-avatars">${EKIN_SVG}${makeFizAvatarSvg('home-modal', { mood: 'guiding', size: 42 })}</div>
          <div>
            <div style="font-size:16px;font-weight:500;">Ekin &amp; FİZ</div>
            <div style="font-size:12.5px;color:var(--text-secondary);">Fizik Laboratuvarı · Deney Rehberi</div>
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
        <button type="button" class="t-btn" id="efHomeSandbox">Deneyap Atölyesi</button>
        <button type="button" class="t-btn primary" id="efHomeRandom">Önerilen Deneyi Aç</button>
      </div>
    </div>
  `;
  document.body.appendChild(homeOverlay);

  let homeOpener = null;
  const closeHomeGuide = () => {
    if (homeOverlay.classList.contains('hidden')) return;
    homeOverlay.classList.add('hidden');
    restoreFocusOpener(homeOpener);
    homeOpener = null;
  };
  homeOverlay.querySelector('#efHomeClose').addEventListener('click', closeHomeGuide);
  homeOverlay.addEventListener('click', (e) => { if (e.target === homeOverlay) closeHomeGuide(); });
  window.addEventListener('keydown', (e) => {
    if (homeOverlay.classList.contains('hidden')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeHomeGuide();
      return;
    }
    trapDialogTabKey(e, homeOverlay);
  }, true);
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
        <div class="ef-duo-avatars">${EKIN_SVG}${makeFizAvatarSvg('welcome', { mood: 'guiding', size: 34 })}</div>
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
        <button type="button" class="ef-welcome-btn" id="efWelcomeSandbox">Deneyap Atölyesi</button>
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
      fizMessage = '';
      activeSpeaker = 'ekin';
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
      if (homeOverlay.classList.contains('hidden')) homeOpener = captureFocusOpener();
      homeOverlay.classList.remove('hidden');
      focusDialogInitial(homeOverlay, homeOverlay.querySelector('#efHomeClose'));
    },
    closeHomeGuide,
    dismissWelcome,
    showWelcome,
    isWelcomeOpen: () => !welcomePopup.classList.contains('hidden')
  };
}
