/**
 * TYMM Fizik Stüdyo — Power Tools Module:
 *  #2 Çoklu Deneme "Gölge İz" (Multi-Run Ghost Overlay)
 *  #5 Canvas'tan Doğrudan Video Kaydı (WebM MediaRecorder)
 *  #8 9→12 Etkileşimli Kavram Haritası ve Önkoşul Ağı
 */
import { formatMathHTML } from './canvas2d.js';
import { captureFocusOpener, focusDialogInitial, restoreFocusOpener, trapDialogTabKey } from './dialog_focus.js';

const GHOST_COLORS = ['#38bdf8', '#f59e0b', '#a855f7', '#10b981'];
const MAX_GHOST_RUNS = 4;

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function summarizeState(sim, state) {
  if (!sim || !state || !Array.isArray(sim.controls)) return '';
  const parts = [];
  for (const c of sim.controls.slice(0, 2)) {
    const val = state[c.id];
    if (val === undefined) continue;
    if (c.type === 'select' && Array.isArray(c.options)) {
      const opt = c.options.find((o) => String(o.value) === String(val));
      parts.push(opt ? opt.label : String(val));
    } else if (typeof val === 'number') {
      const unit = c.unit ? ` ${c.unit}` : '';
      const rounded = Number.isInteger(val) ? val : Number(val.toFixed(1));
      parts.push(`${rounded}${unit}`);
    }
  }
  return parts.join(' · ');
}

/* ============================================================================
 * #2 — ÇOKLU DENEME "GÖLGE İZ" (MULTI-RUN GHOST OVERLAY)
 * ============================================================================ */
export function createMultiRunGhostController({
  stageRoot,
  getCanvas2D,
  getActiveSim,
  getSimState,
  onAnnounce
}) {
  const runs = [];
  let overlayCanvas = null;
  let hudEl = null;

  function ensureLayer() {
    if (!stageRoot) return null;
    if (!overlayCanvas) {
      overlayCanvas = document.createElement('canvas');
      overlayCanvas.id = 'multiGhostCanvas';
      overlayCanvas.setAttribute('aria-hidden', 'true');
      overlayCanvas.style.cssText =
        'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:12;opacity:0.92;';
      stageRoot.appendChild(overlayCanvas);
    }
    if (!hudEl) {
      hudEl = document.createElement('div');
      hudEl.id = 'multiGhostHud';
      hudEl.className = 'tf7-ghost-hud';
      stageRoot.appendChild(hudEl);
    }
    return overlayCanvas;
  }

  function redrawOverlay() {
    const src = getCanvas2D?.();
    const layer = ensureLayer();
    if (!layer || !src) return;
    if (layer.width !== src.width || layer.height !== src.height) {
      layer.width = src.width;
      layer.height = src.height;
    }
    // Match split-view / responsive bounding box of canvas2D
    const srcStyle = window.getComputedStyle(src);
    layer.style.left = srcStyle.left;
    layer.style.top = srcStyle.top;
    layer.style.width = srcStyle.width;
    layer.style.height = srcStyle.height;
    const ctx = layer.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, layer.width, layer.height);
    if (!runs.length) {
      layer.style.display = 'none';
      if (hudEl) hudEl.style.display = 'none';
      return;
    }
    layer.style.display = 'block';
    for (const run of runs) {
      ctx.save();
      ctx.globalAlpha = 0.34;
      ctx.drawImage(run.canvas, 0, 0, layer.width, layer.height);
      ctx.restore();
    }
    renderHud();
  }

  function renderHud() {
    if (!hudEl) return;
    if (!runs.length) {
      hudEl.style.display = 'none';
      hudEl.innerHTML = '';
      return;
    }
    hudEl.style.display = 'flex';
    const itemsHtml = runs.map((run, idx) => `
      <div class="tf7-ghost-item">
        <span class="tf7-ghost-label">
          <span class="tf7-ghost-dot" style="background:${run.color};"></span>
          <span>#${idx + 1} ${formatMathHTML(run.label || 'Deneme')}</span>
        </span>
        <button type="button" class="tf7-ghost-del" data-ghost-del="${idx}" title="İzi kaldır">×</button>
      </div>
    `).join('');
    hudEl.innerHTML = `
      <div class="tf7-ghost-head">
        <span>GÖLGE İZ (${runs.length}/${MAX_GHOST_RUNS})</span>
        <button type="button" class="tf7-ghost-clear" data-ghost-clear="1">Temizle</button>
      </div>
      ${itemsHtml}
    `;
    hudEl.querySelector('[data-ghost-clear]')?.addEventListener('click', clear);
    hudEl.querySelectorAll('[data-ghost-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-ghost-del'));
        if (Number.isInteger(idx) && idx >= 0 && idx < runs.length) {
          runs.splice(idx, 1);
          redrawOverlay();
        }
      });
    });
  }

  function captureRun() {
    const src = getCanvas2D?.();
    if (!src || !src.width || !src.height) return false;
    const snap = document.createElement('canvas');
    snap.width = src.width;
    snap.height = src.height;
    const sctx = snap.getContext('2d');
    if (!sctx) return false;
    sctx.drawImage(src, 0, 0);

    const color = GHOST_COLORS[runs.length % GHOST_COLORS.length];
    const label = summarizeState(getActiveSim?.(), getSimState?.()) || `Kare ${runs.length + 1}`;
    if (runs.length >= MAX_GHOST_RUNS) runs.shift();
    runs.push({ canvas: snap, color, label });
    redrawOverlay();
    onAnnounce?.(`Gölge iz kaydedildi (${runs.length}/${MAX_GHOST_RUNS}): ${label}`);
    return true;
  }

  function clear() {
    runs.length = 0;
    redrawOverlay();
  }

  function setVisible(visible) {
    if (overlayCanvas) overlayCanvas.style.display = visible && runs.length ? 'block' : 'none';
    if (hudEl) hudEl.style.display = visible && runs.length ? 'flex' : 'none';
  }

  return { captureRun, clear, redrawOverlay, setVisible, count: () => runs.length };
}

/* ============================================================================
 * #5 — CANVAS'TAN DOĞRUDAN VİDEO KAYDI (WEBM MEDIARECORDER)
 * ============================================================================ */
export function createCanvasVideoRecorder({
  getActiveCanvas,
  getSimCode,
  buttonEl,
  onAnnounce
}) {
  let recorder = null;
  let chunks = [];
  let startTs = 0;
  let timerId = null;

  function setButtonUI(recording, elapsedSec = 0) {
    if (!buttonEl) return;
    buttonEl.setAttribute('aria-pressed', String(recording));
    buttonEl.classList.toggle('active', recording);
    buttonEl.classList.toggle('is-recording', recording);
    const span = buttonEl.querySelector('span');
    if (span) {
      if (recording) {
        const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
        const ss = String(elapsedSec % 60).padStart(2, '0');
        span.textContent = `● Kaydı durdur (${mm}:${ss})`;
      } else {
        span.textContent = 'Video kaydet (WebM)';
      }
    }
  }

  function pickMimeType() {
    if (typeof MediaRecorder === 'undefined') return '';
    const candidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    return candidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
  }

  function stop() {
    if (!recorder || recorder.state === 'inactive') return;
    clearInterval(timerId);
    timerId = null;
    recorder.stop();
    setButtonUI(false);
  }

  function start() {
    const canvas = getActiveCanvas?.();
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      onAnnounce?.('Bu tarayıcıda doğrudan video kaydı desteklenmiyor.');
      return false;
    }
    const stream = canvas.captureStream(30);
    const mimeType = pickMimeType();
    chunks = [];
    const cleanupStreamAndTimer = () => {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      stream.getTracks().forEach((t) => t.stop());
      recorder = null;
      chunks = [];
      setButtonUI(false);
    };
    try {
      try {
        recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      } catch {
        recorder = new MediaRecorder(stream);
      }
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onerror = () => {
        cleanupStreamAndTimer();
        onAnnounce?.('Video kaydı sırasında hata oluştu.');
      };
      recorder.onstop = () => {
        if (timerId) {
          clearInterval(timerId);
          timerId = null;
        }
        const blob = new Blob(chunks, { type: recorder?.mimeType || 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const safeCode = String(getSimCode?.() || 'fizik_deney').replace(/[^a-zA-Z0-9._-]/g, '_');
        a.href = url;
        a.download = `${safeCode}_kayit.webm`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        stream.getTracks().forEach((t) => t.stop());
        recorder = null;
        chunks = [];
        setButtonUI(false);
        onAnnounce?.('Deney videosu WebM olarak indirildi.');
      };
      startTs = Date.now();
      recorder.start(250);
      setButtonUI(true, 0);
      timerId = setInterval(() => {
        const sec = Math.floor((Date.now() - startTs) / 1000);
        setButtonUI(true, sec);
        if (sec >= 60) stop(); // 60s safety cap
      }, 500);
      onAnnounce?.('Video kaydı başlatıldı.');
      return true;
    } catch {
      cleanupStreamAndTimer();
      onAnnounce?.('Video kaydı başlatılamadı.');
      return false;
    }
  }

  function toggle() {
    if (recorder && recorder.state !== 'inactive') stop();
    else start();
  }

  return { start, stop, toggle, isRecording: () => Boolean(recorder && recorder.state !== 'inactive') };
}

/* ============================================================================
 * #8 — 9→12 ETKİLEŞİMLİ KAVRAM HARİTASI VE ÖNKOŞUL AĞI
 * ============================================================================ */
const CONCEPT_EDGES = [
  // Fizik Bilimi & Yöntem -> Mekanik / Modern
  ['FİZ.9.1.1', 'FİZ.9.2.1'],
  ['FİZ.9.2.1', 'FİZ.9.2.2'],
  // Kuvvet ve Hareket Omurgası (9 -> 10 -> 11 -> 12)
  ['FİZ.9.2.2', 'FİZ.9.2.4'],
  ['FİZ.9.2.4', 'FİZ.10.1.1'],
  ['FİZ.9.2.6', 'FİZ.10.1.1'],
  ['FİZ.10.1.1', 'FİZ.10.1.2'],
  ['FİZ.10.1.2', 'FİZ.11.1.1'],
  ['FİZ.11.1.1', 'FİZ.11.1.3'],
  ['FİZ.9.2.3', 'FİZ.11.1.4'],
  ['FİZ.11.1.4', 'FİZ.11.1.5'],
  ['FİZ.11.1.5', 'FİZ.11.1.6'],
  ['FİZ.11.1.6', 'FİZ.11.1.9'],
  ['FİZ.11.1.9', 'FİZ.11.1.10'],
  ['FİZ.11.1.5', 'FİZ.12.1.1'],
  ['FİZ.12.1.1', 'FİZ.12.1.2'],
  ['FİZ.11.1.4', 'FİZ.12.1.3'],
  ['FİZ.12.1.3', 'FİZ.12.1.4'],
  ['FİZ.11.1.9', 'FİZ.12.1.5'],
  ['FİZ.12.1.5', 'FİZ.12.1.6'],
  // Akışkanlar (9)
  ['FİZ.9.3.1', 'FİZ.9.3.2'],
  ['FİZ.9.3.2', 'FİZ.9.3.3'],
  ['FİZ.9.3.2', 'FİZ.9.3.5'],
  ['FİZ.9.3.5', 'FİZ.9.3.7'],
  // Enerji Omurgası (9 -> 10 -> 12)
  ['FİZ.9.4.1', 'FİZ.9.4.3'],
  ['FİZ.9.4.3', 'FİZ.9.4.4'],
  ['FİZ.9.4.1', 'FİZ.10.2.1'],
  ['FİZ.10.2.1', 'FİZ.10.2.4'],
  ['FİZ.10.2.4', 'FİZ.12.2.1'],
  ['FİZ.12.2.1', 'FİZ.12.2.3'],
  ['FİZ.10.2.4', 'FİZ.12.2.5'],
  ['FİZ.12.2.5', 'FİZ.12.2.6'],
  // Elektrik ve Manyetizma (10 -> 11)
  ['FİZ.10.3.1', 'FİZ.10.3.3'],
  ['FİZ.10.3.3', 'FİZ.10.3.4'],
  ['FİZ.10.3.4', 'FİZ.10.3.5'],
  ['FİZ.10.3.3', 'FİZ.11.2.1'],
  ['FİZ.11.2.1', 'FİZ.11.2.2'],
  ['FİZ.11.2.4', 'FİZ.11.2.5'],
  ['FİZ.11.2.5', 'FİZ.11.2.8'],
  ['FİZ.11.2.8', 'FİZ.11.2.9'],
  ['FİZ.11.2.10', 'FİZ.11.2.11'],
  ['FİZ.11.2.11', 'FİZ.11.2.12'],
  ['FİZ.11.2.12', 'FİZ.11.2.13'],
  // Dalgalar ve Optik (10 -> 11 -> 12)
  ['FİZ.10.4.1', 'FİZ.10.4.2'],
  ['FİZ.10.4.2', 'FİZ.10.4.4'],
  ['FİZ.10.4.4', 'FİZ.10.4.5'],
  ['FİZ.10.4.5', 'FİZ.11.3.5'],
  ['FİZ.11.3.2', 'FİZ.11.3.4'],
  ['FİZ.11.3.5', 'FİZ.11.3.8'],
  ['FİZ.11.3.5', 'FİZ.11.3.9'],
  ['FİZ.10.4.5', 'FİZ.12.3.1'],
  ['FİZ.12.3.1', 'FİZ.12.3.2'],
  ['FİZ.12.3.2', 'FİZ.12.3.3'],
  ['FİZ.11.3.8', 'FİZ.12.3.6'],
  ['FİZ.12.3.5', 'FİZ.12.3.7'],
  // Madde ve Doğası (9 -> 12)
  ['FİZ.9.2.5', 'FİZ.12.4.6'],
  ['FİZ.12.3.5', 'FİZ.12.4.1'],
  ['FİZ.12.4.1', 'FİZ.12.4.2'],
  ['FİZ.12.4.2', 'FİZ.12.4.3'],
  ['FİZ.12.4.6', 'FİZ.12.4.7'],
  ['FİZ.12.4.7', 'FİZ.12.4.8']
];

const THEME_COLORS = {
  'Fizik Bilimi ve Kariyer Keşfi': '#6366f1',
  'Kuvvet ve Hareket': '#0ea5e9',
  'Akışkanlar': '#06b6d4',
  'Enerji': '#f59e0b',
  'Elektrik': '#eab308',
  'Elektrik ve Manyetizma': '#ec4899',
  'Dalgalar': '#14b8a6',
  'Optik': '#8b5cf6',
  'Madde ve Doğası': '#10b981'
};

export function createConceptMapModal({ sims, onSelectSim, getActiveCode }) {
  let modalEl = null;
  let activeStrand = 'ALL';
  let searchQuery = '';
  let selectedCode = null;
  let hoveredCode = null;
  let isModalOpen = false;

  const STRANDS = [
    { id: 'ALL', label: 'Tümü (9→12)', color: '#0f6b63' },
    { id: 'Kuvvet ve Hareket', label: 'Kuvvet ve Hareket', color: '#0ea5e9' },
    { id: 'Enerji', label: 'Enerji', color: '#f59e0b' },
    { id: 'Akışkanlar', label: 'Akışkanlar', color: '#06b6d4' },
    { id: 'Elektrik', label: 'Elektrik & Manyetizma', color: '#ec4899' },
    { id: 'Dalgalar', label: 'Dalgalar', color: '#14b8a6' },
    { id: 'Optik', label: 'Optik', color: '#8b5cf6' },
    { id: 'Madde ve Doğası', label: 'Madde ve Doğası', color: '#10b981' }
  ];

  // Precompute adjacency maps for fast prerequisite / next-topic lookup
  const prereqMap = new Map();
  const nextMap = new Map();
  for (const [from, to] of CONCEPT_EDGES) {
    if (!nextMap.has(from)) nextMap.set(from, []);
    nextMap.get(from).push(to);
    if (!prereqMap.has(to)) prereqMap.set(to, []);
    prereqMap.get(to).push(from);
  }

  const simByCode = new Map();
  for (const s of sims) {
    if (!s.supplementary) simByCode.set(s.code, s);
  }

  function matchesFilters(sim) {
    if (activeStrand !== 'ALL') {
      if (activeStrand === 'Elektrik') {
        if (sim.theme !== 'Elektrik' && sim.theme !== 'Elektrik ve Manyetizma') return false;
      } else if (sim.theme !== activeStrand) {
        return false;
      }
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
      const hay = `${sim.code} ${sim.title} ${sim.theme || ''}`.toLocaleLowerCase('tr-TR');
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'conceptMapModal';
    modalEl.className = 'tf7-cm-backdrop';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-label', '9-12 TYMM Etkileşimli Kavram Haritası');
    modalEl.addEventListener('click', (ev) => {
      if (ev.target === modalEl) close();
    });
    document.body.appendChild(modalEl);
    return modalEl;
  }

  function applyHighlight(root) {
    const focusCode = hoveredCode || selectedCode || null;
    const prereqs = new Set(focusCode ? (prereqMap.get(focusCode) || []) : []);
    const nexts = new Set(focusCode ? (nextMap.get(focusCode) || []) : []);

    root.querySelectorAll('[data-cm-code]').forEach((el) => {
      const code = el.getAttribute('data-cm-code');
      const relBadge = el.querySelector('.tf7-cm-rel-badge');
      el.classList.remove('is-focused', 'is-prereq', 'is-next', 'is-dimmed');

      if (!focusCode) {
        if (relBadge) {
          relBadge.textContent = '';
          relBadge.hidden = true;
        }
        return;
      }

      if (code === focusCode) {
        el.classList.add('is-focused');
        if (relBadge) {
          relBadge.textContent = selectedCode === code ? 'Seçili' : 'İnceleniyor';
          relBadge.dataset.rel = 'focus';
          relBadge.hidden = false;
        }
      } else if (prereqs.has(code)) {
        el.classList.add('is-prereq');
        if (relBadge) {
          relBadge.textContent = 'Önkoşul';
          relBadge.dataset.rel = 'prereq';
          relBadge.hidden = false;
        }
      } else if (nexts.has(code)) {
        el.classList.add('is-next');
        if (relBadge) {
          relBadge.textContent = 'Sonraki';
          relBadge.dataset.rel = 'next';
          relBadge.hidden = false;
        }
      } else {
        el.classList.add('is-dimmed');
        if (relBadge) {
          relBadge.textContent = '';
          relBadge.hidden = true;
        }
      }
    });

    root.querySelectorAll('#cmEdgesSvg path').forEach((p) => {
      const from = p.getAttribute('data-edge-from');
      const to = p.getAttribute('data-edge-to');
      if (!focusCode) {
        p.setAttribute('stroke', 'var(--tf7-seam-strong)');
        p.setAttribute('stroke-opacity', '0.45');
        p.setAttribute('stroke-width', '1.4');
        p.setAttribute('marker-end', 'url(#cmArrowBase)');
        return;
      }
      if (to === focusCode) {
        p.setAttribute('stroke', '#f59e0b');
        p.setAttribute('stroke-opacity', '1');
        p.setAttribute('stroke-width', '2.6');
        p.setAttribute('marker-end', 'url(#cmArrowIn)');
      } else if (from === focusCode) {
        p.setAttribute('stroke', '#0ea5e9');
        p.setAttribute('stroke-opacity', '1');
        p.setAttribute('stroke-width', '2.6');
        p.setAttribute('marker-end', 'url(#cmArrowOut)');
      } else {
        p.setAttribute('stroke', 'var(--tf7-seam-strong)');
        p.setAttribute('stroke-opacity', '0.1');
        p.setAttribute('stroke-width', '1.1');
        p.setAttribute('marker-end', 'none');
      }
    });
  }

  function drawEdges(container) {
    const svg = container.querySelector('#cmEdgesSvg');
    const board = container.querySelector('#cmBoard');
    if (!svg || !board) return;
    const rect = board.getBoundingClientRect();
    const w = Math.max(1, board.scrollWidth);
    const h = Math.max(1, board.scrollHeight);
    svg.setAttribute('width', String(w));
    svg.setAttribute('height', String(h));
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);

    const defs = `
      <defs>
        <marker id="cmArrowBase" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
          <path d="M 1 2 L 9 5 L 1 8 z" fill="var(--tf7-seam-strong)" fill-opacity="0.65"></path>
        </marker>
        <marker id="cmArrowIn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#f59e0b"></path>
        </marker>
        <marker id="cmArrowOut" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#0ea5e9"></path>
        </marker>
      </defs>
    `;
    svg.innerHTML = defs;

    const nodes = new Map();
    board.querySelectorAll('[data-cm-code]').forEach((el) => {
      const r = el.getBoundingClientRect();
      nodes.set(el.getAttribute('data-cm-code'), {
        left: r.left - rect.left + board.scrollLeft,
        right: r.right - rect.left + board.scrollLeft,
        cy: r.top - rect.top + board.scrollTop + r.height * 0.5
      });
    });

    for (const [from, to] of CONCEPT_EDGES) {
      const a = nodes.get(from);
      const b = nodes.get(to);
      if (!a || !b) continue;
      const sameCol = Math.abs(a.left - b.left) < 20;
      const x1 = sameCol ? a.right - 6 : a.right;
      const y1 = a.cy;
      const x2 = sameCol ? b.right - 6 : b.left - 3;
      const y2 = b.cy;
      const dx = sameCol ? 38 : Math.max(28, Math.abs(x2 - x1) * 0.45);
      const c1x = x1 + dx;
      const c2x = sameCol ? x2 + dx : x2 - dx;

      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('data-edge-from', from);
      path.setAttribute('data-edge-to', to);
      svg.appendChild(path);
    }

    applyHighlight(container);
  }

  function renderFooter(root) {
    const footer = root.querySelector('#cmFooter');
    if (!footer) return;
    const sim = selectedCode ? simByCode.get(selectedCode) : null;
    if (!sim) {
      footer.innerHTML = `
        <div class="tf7-cm-legend">
          <span class="tf7-cm-leg-item"><i class="tf7-cm-leg-dot is-in"></i> Önkoşul (önceki kazanım)</span>
          <span class="tf7-cm-leg-item"><i class="tf7-cm-leg-dot is-focus"></i> Seçili / Açık deney</span>
          <span class="tf7-cm-leg-item"><i class="tf7-cm-leg-dot is-out"></i> Sonraki konu (devamı)</span>
        </div>
        <div class="tf7-cm-tip">Bir karta tıklayarak bağlantı zincirini sabitleyin, çift tıklayarak deneyi açın.</div>
      `;
      return;
    }

    const prereqs = (prereqMap.get(sim.code) || []).map((c) => simByCode.get(c)).filter(Boolean);
    const nexts = (nextMap.get(sim.code) || []).map((c) => simByCode.get(c)).filter(Boolean);
    const col = THEME_COLORS[sim.theme] || '#0f6b63';

    const chipHtml = (list, dir) => {
      if (!list.length) return `<span class="tf7-cm-none">${dir === 'in' ? 'Temel kazanım' : 'Son aşama'}</span>`;
      return list.map((item) => `
        <button type="button" class="tf7-cm-link-chip" data-cm-jump="${escapeHTML(item.code)}" title="${escapeHTML(item.title)}">
          <span class="tf7-cm-link-code">${escapeHTML(item.code)}</span>
          <span class="tf7-cm-link-name">${formatMathHTML(item.title)}</span>
        </button>
      `).join('');
    };

    footer.innerHTML = `
      <div class="tf7-cm-detail-main">
        <div class="tf7-cm-detail-info">
          <div class="tf7-cm-detail-badges">
            <span class="tf7-cm-detail-code">${escapeHTML(sim.code)}</span>
            <span class="tf7-cm-detail-theme" style="--node-accent:${col};">${formatMathHTML(sim.theme || '')}</span>
            <span class="tf7-cm-detail-grade">${sim.grade}. Sınıf</span>
          </div>
          <div class="tf7-cm-detail-title">${formatMathHTML(sim.title)}</div>
        </div>
        <div class="tf7-cm-detail-chains">
          <div class="tf7-cm-chain-group">
            <span class="tf7-cm-chain-lbl">← Önkoşul</span>
            <div class="tf7-cm-chain-chips">${chipHtml(prereqs, 'in')}</div>
          </div>
          <div class="tf7-cm-chain-group">
            <span class="tf7-cm-chain-lbl">Sonraki →</span>
            <div class="tf7-cm-chain-chips">${chipHtml(nexts, 'out')}</div>
          </div>
        </div>
      </div>
      <div class="tf7-cm-detail-actions">
        <button type="button" class="tf7-cm-btn-ghost" id="btnCmClearSel">Seçimi kaldır</button>
        <button type="button" class="tf7-cm-btn-primary" id="btnCmOpenSelected">Deneyi Aç →</button>
      </div>
    `;

    footer.querySelector('#btnCmClearSel')?.addEventListener('click', () => {
      selectedCode = null;
      renderFooter(root);
      applyHighlight(root);
    });
    footer.querySelector('#btnCmOpenSelected')?.addEventListener('click', () => {
      const target = sim.code;
      close();
      onSelectSim?.(target);
    });
    footer.querySelectorAll('[data-cm-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const jumpCode = btn.getAttribute('data-cm-jump');
        if (!jumpCode) return;
        const targetNode = root.querySelector(`[data-cm-code="${CSS.escape(jumpCode)}"]`);
        if (!targetNode && activeStrand !== 'ALL') {
          activeStrand = 'ALL';
          selectedCode = jumpCode;
          render();
          return;
        }
        selectedCode = jumpCode;
        renderFooter(root);
        applyHighlight(root);
        targetNode?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      });
    });
  }

  function render() {
    const root = ensureModal();
    const activeCode = getActiveCode?.() || '';
    const coreSims = sims.filter((s) => !s.supplementary && matchesFilters(s));
    const visibleCodes = new Set(coreSims.map((s) => s.code));
    const visibleEdges = CONCEPT_EDGES.filter(([a, b]) => visibleCodes.has(a) && visibleCodes.has(b)).length;
    const grades = [9, 10, 11, 12];

    const pillsHtml = STRANDS.map((st) => `
      <button type="button" class="tf7-cm-pill${activeStrand === st.id ? ' active' : ''}" data-cm-strand="${st.id}">
        <span class="tf7-cm-pill-dot" style="background:${st.color};"></span>
        <span>${escapeHTML(st.label)}</span>
      </button>
    `).join('');

    const colsHtml = grades.map((g) => {
      const list = coreSims.filter((s) => s.grade === g);
      const cards = list.map((s) => {
        const col = THEME_COLORS[s.theme] || '#0ea5e9';
        const isCurrent = s.code === activeCode;
        const inCount = (prereqMap.get(s.code) || []).length;
        const outCount = (nextMap.get(s.code) || []).length;
        const connHtml = (inCount || outCount)
          ? `<span class="tf7-cm-conn" title="${inCount} önkoşul, ${outCount} sonraki konu">${inCount ? `←${inCount}` : ''}${inCount && outCount ? ' ' : ''}${outCount ? `${outCount}→` : ''}</span>`
          : '';
        return `
          <button type="button" class="tf7-cm-node${isCurrent ? ' is-current' : ''}" data-cm-code="${escapeHTML(s.code)}" style="--node-accent:${col};">
            <div class="tf7-cm-node-top">
              <span class="tf7-cm-node-code">
                <span class="tf7-cm-dot" style="background:${col};"></span>
                <span>${escapeHTML(s.code)}</span>
              </span>
              <span class="tf7-cm-node-badges">
                ${isCurrent ? '<span class="tf7-cm-cur-badge">Açık</span>' : ''}
                <span class="tf7-cm-rel-badge" hidden></span>
              </span>
            </div>
            <div class="tf7-cm-node-title">${formatMathHTML(s.title)}</div>
            <div class="tf7-cm-node-foot">
              <span class="tf7-cm-node-theme">${formatMathHTML(s.theme || '')}</span>
              ${connHtml}
            </div>
          </button>
        `;
      }).join('');
      return `
        <div class="tf7-cm-col">
          <div class="tf7-cm-col-head">
            <span class="tf7-cm-col-title">
              <span class="tf7-cm-grade-num">${g}.</span>
              <span>Sınıf TYMM</span>
            </span>
            <span class="tf7-cm-col-count">${list.length}</span>
          </div>
          <div class="tf7-cm-col-list">
            ${cards || '<div class="tf7-cm-empty">Eşleşen deney bulunamadı</div>'}
          </div>
        </div>
      `;
    }).join('');

    root.className = 'tf7-cm-backdrop';
    root.innerHTML = `
      <div class="tf7-cm-dialog">
        <div class="tf7-cm-header">
          <div class="tf7-cm-head-left">
            <div class="tf7-cm-logo" aria-hidden="true">9→12</div>
            <div>
              <div class="tf7-cm-title">TYMM Etkileşimli Kavram Haritası</div>
              <div class="tf7-cm-sub">Kazanımlar arası önkoşul zincirini inceleyin; tıklayarak seçin, çift tıklayarak deneyi açın.</div>
            </div>
          </div>
          <div class="tf7-cm-head-right">
            <span class="tf7-cm-stats">${coreSims.length} deney · ${visibleEdges} bağlantı</span>
            ${activeCode ? '<button type="button" id="btnCmFocusActive" class="tf7-cm-focus-btn" title="Şu an açık olan deneye odaklan">Aktif Deney</button>' : ''}
            <button type="button" id="btnCloseConceptMap" class="tf7-cm-close" aria-label="Kavram Haritasını Kapat">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        </div>
        <div class="tf7-cm-toolbar">
          <div class="tf7-cm-search-wrap">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="search" id="cmSearchInput" class="tf7-cm-search" placeholder="Deney veya kod ara (ör. FİZ.10, atış, devre)…" value="${escapeHTML(searchQuery)}" aria-label="Kavram haritasında deney ara" />
          </div>
          <div class="tf7-cm-strands">
            ${pillsHtml}
          </div>
        </div>
        <div id="cmBoard" class="tf7-cm-board">
          <svg id="cmEdgesSvg" class="tf7-cm-svg"></svg>
          <div class="tf7-cm-cols">
            ${colsHtml}
          </div>
        </div>
        <div id="cmFooter" class="tf7-cm-footer"></div>
      </div>
    `;

    root.querySelector('#btnCloseConceptMap')?.addEventListener('click', close);

    const searchInput = root.querySelector('#cmSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (ev) => {
        searchQuery = ev.target.value || '';
        const pos = ev.target.selectionStart ?? searchQuery.length;
        render();
        const nextInput = root.querySelector('#cmSearchInput');
        if (nextInput) {
          nextInput.focus();
          try { nextInput.setSelectionRange(pos, pos); } catch {}
        }
      });
    }

    root.querySelector('#btnCmFocusActive')?.addEventListener('click', () => {
      if (!activeCode) return;
      if (activeStrand !== 'ALL' || searchQuery) {
        activeStrand = 'ALL';
        searchQuery = '';
        selectedCode = activeCode;
        render();
      } else {
        selectedCode = activeCode;
        renderFooter(root);
        applyHighlight(root);
      }
      requestAnimationFrame(() => {
        const node = root.querySelector(`[data-cm-code="${CSS.escape(activeCode)}"]`);
        node?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      });
    });

    root.querySelectorAll('[data-cm-strand]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeStrand = btn.getAttribute('data-cm-strand') || 'ALL';
        render();
      });
    });

    root.querySelectorAll('[data-cm-code]').forEach((btn) => {
      const code = btn.getAttribute('data-cm-code');
      btn.addEventListener('click', () => {
        selectedCode = (selectedCode === code) ? null : code;
        renderFooter(root);
        applyHighlight(root);
      });
      btn.addEventListener('dblclick', () => {
        close();
        onSelectSim?.(code);
      });
      btn.addEventListener('mouseenter', () => {
        hoveredCode = code;
        applyHighlight(root);
      });
      btn.addEventListener('mouseleave', () => {
        if (hoveredCode === code) hoveredCode = null;
        applyHighlight(root);
      });
    });

    renderFooter(root);
    requestAnimationFrame(() => drawEdges(root));
  }

  function handleResize() {
    if (isModalOpen && modalEl) drawEdges(modalEl);
  }

  let openerEl = null;

  function handleKeyDown(ev) {
    if (!isModalOpen) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      close();
      return;
    }
    trapDialogTabKey(ev, modalEl);
  }

  function open() {
    const root = ensureModal();
    if (!isModalOpen) openerEl = captureFocusOpener();
    isModalOpen = true;
    selectedCode = getActiveCode?.() || null;
    hoveredCode = null;
    root.style.display = 'flex';
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', handleKeyDown, true);
      window.addEventListener('resize', handleResize);
    }
    render();
    focusDialogInitial(root, root.querySelector('#btnCloseConceptMap'));
    if (selectedCode) {
      requestAnimationFrame(() => {
        const node = root.querySelector(`[data-cm-code="${CSS.escape(selectedCode)}"]`);
        node?.scrollIntoView({ block: 'center', inline: 'center' });
      });
    }
  }

  function close() {
    const wasOpen = isModalOpen;
    isModalOpen = false;
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('resize', handleResize);
    }
    if (modalEl) modalEl.style.display = 'none';
    if (wasOpen) restoreFocusOpener(openerEl);
    openerEl = null;
  }

  return { open, close };
}
