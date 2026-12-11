/**
 * Konsept 3: Tek Odalı 3B Bilim Tarihi Müzesi Rotundası
 * Aydınlık traverten, koyu turkuaz (#0F6B63) ve pirinç (#C6A25E) mimarili dairesel sergi salonu.
 * Merkezde Foucault sarkacı, kubbede Gündüz/Gece geçişi, çevrede 9-12. sınıf kemer nişleri ve bilim insanı sergileri.
 */
import {
  SCIENCE_MUSEUM_SCIENTISTS,
  MUSEUM_DISCIPLINE_FILTERS,
  getScientistCategory
} from './special_campuses.js';
import {
  getScientistPortraitUrl,
  ensureScientistPortraitsForCanvas
} from './portraits_loader.js';
import { detectDevicePerfProfile } from './smartboard_and_touch.js';
import { ensureThree, getThree } from '../three_loader.js';

const GRADE_ZONES = [
  { grade: '9', label: '9. Sınıf Kemeri', sub: 'Kuvvet, Akışkanlar ve Isı', angle: -Math.PI * 0.75, color: '#0F6B63' },
  { grade: '10', label: '10. Sınıf Kemeri', sub: 'Elektrik, Dalgalar ve Optik', angle: -Math.PI * 0.25, color: '#0284C7' },
  { grade: '11', label: '11. Sınıf Kemeri', sub: 'Dinamik, İtme ve Manyetizma', angle: Math.PI * 0.25, color: '#D97706' },
  { grade: '12', label: '12. Sınıf Kemeri', sub: 'Çembersel, Atom ve Kuantum', angle: Math.PI * 0.75, color: '#7C3AED' }
];

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getSimGrade(sc) {
  const m = String(sc?.simCode || '').match(/FİZ\.(\d+)\./);
  return m ? m[1] : null;
}

function buildCompassFloorTexture(THREE, isDay) {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const cx = S / 2;
  const cy = S / 2;

  ctx.fillStyle = isDay ? '#efeae0' : '#161d29';
  ctx.fillRect(0, 0, S, S);

  // Subtle marble veins
  ctx.strokeStyle = isDay ? 'rgba(180, 168, 148, 0.22)' : 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    ctx.beginPath();
    ctx.moveTo((i * 73) % S, 0);
    ctx.bezierCurveTo(cx + Math.sin(i) * 200, S * 0.35, cx - Math.cos(i) * 220, S * 0.7, (i * 137) % S, S);
    ctx.stroke();
  }

  // Concentric travertine & teal rings
  const rings = [460, 420, 310, 210, 120];
  rings.forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = idx % 2 === 0 ? '#0F6B63' : '#C6A25E';
    ctx.lineWidth = idx === 0 ? 12 : 6;
    ctx.stroke();
  });

  // 16-point compass star
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rOuter = i % 2 === 0 ? 305 : 220;
    const aL = a - 0.11;
    const aR = a + 0.11;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(aL) * 76, cy + Math.sin(aL) * 76);
    ctx.lineTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#0F6B63' : '#C6A25E';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(aR) * 76, cy + Math.sin(aR) * 76);
    ctx.lineTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#149488' : '#E2BE6B';
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildDomeTexture(THREE, isDay) {
  const W = 1024;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  if (isDay) {
    grad.addColorStop(0, '#dbeafe');
    grad.addColorStop(0.55, '#eef6f8');
    grad.addColorStop(1, '#f4efe6');
  } else {
    grad.addColorStop(0, '#040814');
    grad.addColorStop(0.55, '#0b1833');
    grad.addColorStop(1, '#1a2c4e');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  if (!isDay) {
    let seed = 4219;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = rnd() < 0.3 ? '#fde68a' : '#e0f2fe';
      ctx.globalAlpha = 0.4 + rnd() * 0.6;
      ctx.beginPath();
      ctx.arc(rnd() * W, rnd() * H * 0.9, 0.8 + rnd() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  ctx.strokeStyle = isDay ? 'rgba(15, 107, 99, 0.34)' : 'rgba(234, 179, 8, 0.25)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const x = (i / 12) * W;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  ctx.strokeStyle = isDay ? 'rgba(198, 162, 94, 0.45)' : 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 2.5;
  for (let j = 1; j < 4; j++) {
    const y = (j / 4) * H;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildAlcoveSignTexture(THREE, title, subtitle, accentHex) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 192;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#0f1f23';
  ctx.fillRect(0, 0, 768, 192);
  ctx.strokeStyle = '#C6A25E';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 752, 176);

  ctx.fillStyle = accentHex;
  ctx.fillRect(24, 24, 14, 144);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 44px Outfit, system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 62, 74);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 28px Outfit, system-ui, sans-serif';
  ctx.fillText(subtitle, 62, 128);

  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildPortraitTexture(THREE, sc) {
  const W = 256;
  const H = 320;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const drawFallback = () => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, sc.origin === 'turk-islam' ? '#0f5c56' : '#1e3a5f');
    g.addColorStop(1, '#0f172a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const initials = sc.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    ctx.fillStyle = '#e2be6b';
    ctx.font = '700 72px Outfit, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials, W / 2, H * 0.42);
  };

  drawFallback();

  const drawBanner = () => {
    ctx.fillStyle = 'rgba(10, 18, 24, 0.86)';
    ctx.fillRect(0, H - 64, W, 64);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 18px Outfit, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sc.name, W / 2, H - 39, W - 18);
    ctx.fillStyle = '#e2be6b';
    ctx.font = '500 13px Outfit, system-ui, sans-serif';
    ctx.fillText(sc.era || '', W / 2, H - 17, W - 18);
  };
  drawBanner();

  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;

  if (typeof Image !== 'undefined') {
    ensureScientistPortraitsForCanvas()
      .then(() => {
        const src = getScientistPortraitUrl(sc.id);
        if (!src) return;
        const img = new Image();
        img.onload = () => {
          ctx.clearRect(0, 0, W, H);
          const iw = img.naturalWidth || 1;
          const ih = img.naturalHeight || 1;
          const scale = Math.max(W / iw, (H - 64) / ih);
          const dw = iw * scale;
          const dh = ih * scale;
          ctx.drawImage(img, (W - dw) / 2, 0, dw, dh);
          drawBanner();
          tex.needsUpdate = true;
        };
        img.src = src;
      })
      .catch(() => {});
  }
  return tex;
}

export function createMuseumRotunda3D({ hostEl, getSims, onSelectSim, onExit, onOpenCity }) {
  let openState = false;
  let webglReady = false;
  let animId = 0;

  let overlayEl = null;
  let canvasEl = null;
  let cardEl = null;
  let toastEl = null;
  let searchEl = null;
  let searchListEl = null;

  let THREE = null;
  let scene = null;
  let camera = null;
  let renderer = null;
  let raycaster = null;
  let clock = null;

  let hemiLight = null;
  let dirLight = null;
  let fillLight = null;
  let domeMat = null;
  let floorMat = null;
  let dayDomeTex = null;
  let nightDomeTex = null;
  let dayFloorTex = null;
  let nightFloorTex = null;
  let foucaultPivot = null;

  let skyMode = (typeof document !== 'undefined' && ['midnight', 'dark', 'obsidian', 'chalkboard', 'blueprint', 'amber-solar', 'phet-dark', 'cyber-matrix', 'tokyo-night', 'academic-crimson', 'monochrome-pure'].includes(document.documentElement?.dataset?.theme)) ? 'night' : 'day';
  let activeGrade = 'all';
  let activeDisc = 'all';
  let activeIndex = -1;

  const exhibitNodes = [];
  const pickMeshes = [];

  // Orbit + smooth camera state around the circular Rotunda
  const cam = {
    yaw: 0,
    pitch: 0.14,
    radius: 13.5,
    targetX: 0,
    targetY: 2.4,
    targetZ: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    downX: 0,
    downY: 0,
    moved: false,
    keys: new Set(),
    tween: null
  };

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl?.classList.remove('show'), 2800);
  }

  function applySkyMode(mode) {
    skyMode = mode === 'night' ? 'night' : 'day';
    const isDay = skyMode === 'day';
    if (overlayEl) {
      overlayEl.dataset.skyMode = skyMode;
      const btn = overlayEl.querySelector('#btnRotundaSky');
      if (btn) {
        btn.textContent = isDay ? '☀️ Gündüz Kubbesi' : '🌌 Gece Kubbesi';
        btn.setAttribute('aria-pressed', String(isDay));
      }
    }
    if (scene) {
      const hex = isDay ? 0xe5eded : 0x101722;
      scene.background.setHex(hex);
      if (scene.fog) scene.fog.color.setHex(hex);
    }
    if (renderer) renderer.toneMappingExposure = isDay ? 1.18 : 1.08;
    if (hemiLight) hemiLight.intensity = isDay ? 1.45 : 0.95;
    if (dirLight) dirLight.intensity = isDay ? 1.65 : 1.05;
    if (fillLight) fillLight.intensity = isDay ? 0.75 : 0.5;
    if (domeMat && dayDomeTex && nightDomeTex) {
      domeMat.map = isDay ? dayDomeTex : nightDomeTex;
      domeMat.needsUpdate = true;
    }
    if (floorMat && dayFloorTex && nightFloorTex) {
      floorMat.map = isDay ? dayFloorTex : nightFloorTex;
      floorMat.needsUpdate = true;
    }
  }

  function applyCamera() {
    if (!camera) return;
    const cx = cam.targetX + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.radius;
    const cy = Math.max(1.4, cam.targetY + Math.sin(cam.pitch) * cam.radius);
    const cz = cam.targetZ + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.radius;
    camera.position.set(cx, cy, cz);
    camera.lookAt(cam.targetX, cam.targetY, cam.targetZ);
  }

  function flyTo(targetX, targetY, targetZ, yaw, pitch, radius) {
    cam.tween = {
      start: performance.now(),
      dur: 650,
      from: { tx: cam.targetX, ty: cam.targetY, tz: cam.targetZ, yaw: cam.yaw, pitch: cam.pitch, r: cam.radius },
      to: { tx: targetX, ty: targetY, tz: targetZ, yaw, pitch, r: radius }
    };
  }

  function resetRotundaView() {
    hideCard();
    flyTo(0, 2.4, 0, 0, 0.14, 13.5);
  }

  function showCard(idx) {
    const node = exhibitNodes[idx];
    if (!node || !cardEl) return;
    activeIndex = idx;
    const sc = node.sc;
    const sims = getSims?.() || [];
    const matchedSim = sims.find((s) => s.code === sc.simCode) || sims.find((s) => s.code === sc.fallbackCode);

    cardEl.querySelector('#r3dOrigin').textContent = sc.originLabel || '';
    cardEl.querySelector('#r3dEra').textContent = sc.era || '';
    cardEl.querySelector('#r3dName').textContent = sc.name || '';
    cardEl.querySelector('#r3dField').textContent = sc.field || '';
    cardEl.querySelector('#r3dQuote').textContent = sc.quote ? `“${sc.quote}”` : '';
    cardEl.querySelector('#r3dSummary').textContent = sc.summary || '';
    cardEl.querySelector('#r3dHighlight').textContent = sc.highlight ? `Öne Çıkan Katkı: ${sc.highlight}` : '';

    const img = cardEl.querySelector('#r3dPortrait');
    const url = getScientistPortraitUrl(sc.id);
    if (url) {
      img.src = url;
      img.hidden = false;
    } else {
      img.hidden = true;
    }

    const openBtn = cardEl.querySelector('#btnRotundaOpenSim');
    if (matchedSim) {
      openBtn.hidden = false;
      openBtn.textContent = `${matchedSim.code} · İlgili Deneyi Aç →`;
      openBtn.onclick = () => onSelectSim?.(matchedSim);
    } else {
      openBtn.hidden = true;
    }

    const counter = overlayEl?.querySelector('#rotundaCounter');
    if (counter) counter.textContent = `${idx + 1} / ${exhibitNodes.length}`;

    cardEl.classList.add('open');
    cardEl.setAttribute('aria-hidden', 'false');
  }

  function hideCard() {
    activeIndex = -1;
    if (!cardEl) return;
    cardEl.classList.remove('open');
    cardEl.setAttribute('aria-hidden', 'true');
  }

  function focusExhibit(idx) {
    const node = exhibitNodes[idx];
    if (!node) return;
    showCard(idx);
    // Position camera inside the rotunda looking toward this curved perimeter exhibit
    const lookYaw = node.angle;
    flyTo(node.pos.x * 0.72, 2.3, node.pos.z * 0.72, lookYaw + Math.PI, 0.08, 6.4);
  }

  function stepExhibit(delta) {
    if (!exhibitNodes.length) return;
    const next = activeIndex < 0 ? 0 : (activeIndex + delta + exhibitNodes.length) % exhibitNodes.length;
    focusExhibit(next);
  }

  function applyFilters() {
    if (overlayEl) {
      overlayEl.querySelectorAll('[data-rdisc]').forEach((b) => b.classList.toggle('active', b.dataset.rdisc === activeDisc));
      overlayEl.querySelectorAll('[data-rgrade]').forEach((b) => b.classList.toggle('active', b.dataset.rgrade === activeGrade));
    }
    let count = 0;
    let firstIdx = -1;
    for (const node of exhibitNodes) {
      const okDisc = activeDisc === 'all' || node.category === activeDisc;
      const okGrade = activeGrade === 'all' || getSimGrade(node.sc) === activeGrade;
      const ok = okDisc && okGrade;
      if (ok) {
        count++;
        if (firstIdx < 0) firstIdx = node.index;
      }
      if (node.frameMat) node.frameMat.emissiveIntensity = ok ? 0.35 : 0.02;
      if (node.portraitMat) node.portraitMat.color.setHex(ok ? 0xffffff : 0x556070);
    }
    return { count, firstIdx };
  }

  function ensureMounted() {
    if (overlayEl && hostEl.contains(overlayEl)) return;
    overlayEl = document.createElement('div');
    overlayEl.id = 'scienceMuseum3DOverlay';
    overlayEl.className = 'museum3d-overlay rotunda-3d-overlay hidden';
    overlayEl.dataset.skyMode = skyMode;
    overlayEl.setAttribute('aria-hidden', 'true');
    overlayEl.innerHTML = `
      <canvas class="museum3d-canvas" aria-label="3 Boyutlu Bilim Tarihi Müzesi Rotundası"></canvas>

      <header class="museum3d-topbar">
        <div class="museum3d-top-left">
          <button type="button" id="btnRotundaExit" class="m3d-btn m3d-exit">← Ana Sayfa</button>
          ${onOpenCity ? '<button type="button" id="btnRotundaOpenCity" class="m3d-btn m3d-city-switch" title="Klasik 3B Fizik Şehrine Geç">🏙️ 3B Şehir</button>' : ''}
          <div class="m3d-search-wrap">
            <input type="search" id="rotundaSearch" placeholder="Bilim insanı ara..." autocomplete="off" />
            <div id="rotundaSearchList" class="m3d-search-list" aria-hidden="true"></div>
          </div>
        </div>

        <div class="museum3d-wings" role="group" aria-label="Rotunda bölümleri">
          <button type="button" class="m3d-wing active" data-rw="center">Rotunda & Sarkaç</button>
          <button type="button" class="m3d-wing" data-rw="9">9. Sınıf</button>
          <button type="button" class="m3d-wing" data-rw="10">10. Sınıf</button>
          <button type="button" class="m3d-wing" data-rw="11">11. Sınıf</button>
          <button type="button" class="m3d-wing" data-rw="12">12. Sınıf</button>
        </div>

        <div class="museum3d-tour">
          <button type="button" id="btnRotundaSky" class="m3d-btn m3d-sky-btn" aria-pressed="${skyMode === 'day'}">${skyMode === 'day' ? '☀️ Gündüz Kubbesi' : '🌌 Gece Kubbesi'}</button>
          <button type="button" id="btnRotundaPrev" class="m3d-btn" title="Önceki Sergi">◀</button>
          <span id="rotundaCounter" class="m3d-counter">0 / 24</span>
          <button type="button" id="btnRotundaNext" class="m3d-btn" title="Sonraki Sergi">▶</button>
        </div>
      </header>

      <div class="m3d-discipline-bar" role="group" aria-label="Konu filtresi">
        ${MUSEUM_DISCIPLINE_FILTERS.map((f) => `<button type="button" class="m3d-disc-btn ${f.id === 'all' ? 'active' : ''}" data-rdisc="${f.id}"><span>${f.label}</span></button>`).join('')}
      </div>

      <div id="rotundaToast" class="m3d-toast" role="status" aria-live="polite"></div>

      <aside id="rotundaCard" class="m3d-info-card" aria-hidden="true">
        <div class="m3d-card-head">
          <span id="r3dOrigin" class="m3d-origin"></span>
          <span id="r3dEra" class="m3d-era"></span>
          <button type="button" id="btnRotundaCardClose" class="m3d-card-close" aria-label="Kapat">✕</button>
        </div>
        <div class="m3d-card-hero">
          <img id="r3dPortrait" class="m3d-portrait-img" alt="" decoding="async" />
          <div>
            <h2 id="r3dName" class="m3d-name"></h2>
            <div id="r3dField" class="m3d-field"></div>
          </div>
        </div>
        <blockquote id="r3dQuote" class="m3d-quote"></blockquote>
        <p id="r3dSummary" class="m3d-summary"></p>
        <div id="r3dHighlight" class="m3d-highlight"></div>
        <div class="m3d-card-actions">
          <button type="button" id="btnRotundaCardPrev" class="m3d-sub-btn">◀ Önceki</button>
          <button type="button" id="btnRotundaOpenSim" class="m3d-sim-btn">İlgili Deneyi Aç →</button>
          <button type="button" id="btnRotundaCardNext" class="m3d-sub-btn">Sonraki ▶</button>
        </div>
      </aside>

      <div class="museum3d-walk-dock">
        <span class="m3d-hint"><strong>Sürükle:</strong> Rotundayı 360° Döndür · <strong>Tekerlek:</strong> Yakınlaş · <strong>Tablo / Kemer Tıkla:</strong> İncele</span>
      </div>
    `;
    hostEl.appendChild(overlayEl);

    canvasEl = overlayEl.querySelector('.museum3d-canvas');
    cardEl = overlayEl.querySelector('#rotundaCard');
    toastEl = overlayEl.querySelector('#rotundaToast');
    searchEl = overlayEl.querySelector('#rotundaSearch');
    searchListEl = overlayEl.querySelector('#rotundaSearchList');

    overlayEl.querySelector('#btnRotundaExit').addEventListener('click', () => close());
    overlayEl.querySelector('#btnRotundaOpenCity')?.addEventListener('click', () => {
      close(false);
      onOpenCity?.();
    });
    overlayEl.querySelector('#btnRotundaSky').addEventListener('click', () => {
      applySkyMode(skyMode === 'day' ? 'night' : 'day');
    });
    overlayEl.querySelector('#btnRotundaCardClose').addEventListener('click', hideCard);
    overlayEl.querySelector('#btnRotundaPrev').addEventListener('click', () => stepExhibit(-1));
    overlayEl.querySelector('#btnRotundaNext').addEventListener('click', () => stepExhibit(1));
    overlayEl.querySelector('#btnRotundaCardPrev').addEventListener('click', () => stepExhibit(-1));
    overlayEl.querySelector('#btnRotundaCardNext').addEventListener('click', () => stepExhibit(1));

    overlayEl.querySelectorAll('[data-rw]').forEach((btn) => {
      btn.addEventListener('click', () => {
        overlayEl.querySelectorAll('[data-rw]').forEach((b) => b.classList.toggle('active', b === btn));
        const rw = btn.dataset.rw;
        if (rw === 'center') {
          activeGrade = 'all';
          applyFilters();
          resetRotundaView();
          return;
        }
        activeGrade = rw;
        const { count, firstIdx } = applyFilters();
        showToast(`🎓 ${rw}. Sınıf kemeri: ${count} sergi vurgulandı.`);
        if (firstIdx >= 0) focusExhibit(firstIdx);
        else {
          const z = GRADE_ZONES.find((g) => g.grade === rw);
          if (z) flyTo(Math.sin(z.angle) * 6, 2.5, Math.cos(z.angle) * 6, z.angle + Math.PI, 0.12, 8.5);
        }
      });
    });

    overlayEl.querySelectorAll('[data-rdisc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeDisc = btn.dataset.rdisc || 'all';
        const { count } = applyFilters();
        if (activeDisc !== 'all') showToast(`🔦 ${btn.textContent}: ${count} sergi vurgulandı.`);
      });
    });

    const renderSearch = () => {
      const q = searchEl.value.trim().toLocaleLowerCase('tr-TR');
      const hits = exhibitNodes
        .filter((n) => !q || `${n.sc.name} ${n.sc.field} ${n.sc.highlight}`.toLocaleLowerCase('tr-TR').includes(q))
        .slice(0, 10);
      if (!hits.length || !q) {
        searchListEl.classList.remove('open');
        searchListEl.setAttribute('aria-hidden', 'true');
        return;
      }
      searchListEl.innerHTML = hits.map((n) => `
        <button type="button" class="m3d-search-item" data-ridx="${n.index}">
          <span class="m3d-si-dot ${n.sc.origin}"></span>
          <span class="m3d-si-name">${escapeHtml(n.sc.name)}</span>
          <span class="m3d-si-meta">${escapeHtml(n.sc.era)}</span>
        </button>
      `).join('');
      searchListEl.querySelectorAll('[data-ridx]').forEach((b) => {
        b.addEventListener('click', () => {
          searchListEl.classList.remove('open');
          searchEl.value = '';
          focusExhibit(Number(b.dataset.ridx));
        });
      });
      searchListEl.classList.add('open');
      searchListEl.setAttribute('aria-hidden', 'false');
    };
    searchEl.addEventListener('input', renderSearch);

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
  }

  function buildRotundaScene() {
    const R = 22.0;
    const wallH = 11.2;

    dayFloorTex = buildCompassFloorTexture(THREE, true);
    nightFloorTex = buildCompassFloorTexture(THREE, false);
    floorMat = new THREE.MeshStandardMaterial({
      map: skyMode === 'day' ? dayFloorTex : nightFloorTex,
      roughness: 0.28,
      metalness: 0.08
    });

    const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 72), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const travertineMat = new THREE.MeshStandardMaterial({ color: 0xf1ebe0, roughness: 0.72, metalness: 0.04 });
    const tealMat = new THREE.MeshStandardMaterial({ color: 0x0f6b63, roughness: 0.42, metalness: 0.14 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9b563, roughness: 0.24, metalness: 0.88 });
    const darkSlateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.2 });

    // Circular Rotunda Perimeter Wall (Open interior cylinder)
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(R, R, wallH, 64, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xf3eee4, roughness: 0.76, side: THREE.BackSide })
    );
    wall.position.y = wallH * 0.5;
    scene.add(wall);

    // Lower teal wainscot band + brass cornice rings
    const dado = new THREE.Mesh(
      new THREE.CylinderGeometry(R - 0.06, R - 0.06, 1.3, 64, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x0f5c56, roughness: 0.5, side: THREE.BackSide })
    );
    dado.position.y = 0.65;
    scene.add(dado);

    for (const ry of [1.32, wallH - 0.4]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R - 0.18, 0.12, 12, 72), brassMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      scene.add(ring);
    }

    // 12 Architectural Travertine Columns + Teal Spandrel Panels around the Rotunda
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const px = Math.sin(a) * (R - 0.85);
      const pz = Math.cos(a) * (R - 0.85);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, wallH - 0.6, 20), travertineMat);
      col.position.set(px, (wallH - 0.6) * 0.5, pz);
      col.castShadow = true;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.46, 0.45, 20), brassMat);
      cap.position.set(px, wallH - 0.65, pz);
      scene.add(col, cap);
    }

    // Sunlit / Starry Rotunda Dome Ceiling
    dayDomeTex = buildDomeTexture(THREE, true);
    nightDomeTex = buildDomeTexture(THREE, false);
    domeMat = new THREE.MeshBasicMaterial({ map: skyMode === 'day' ? dayDomeTex : nightDomeTex, side: THREE.BackSide });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), domeMat);
    dome.position.y = wallH - 0.2;
    scene.add(dome);

    // 6 Brass Meridian Ribs across the Dome
    for (let i = 0; i < 6; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(R - 0.25, 0.08, 8, 48, Math.PI), brassMat);
      rib.position.y = wallH - 0.2;
      rib.rotation.y = (i / 6) * Math.PI;
      scene.add(rib);
    }

    // 4 Grade Zone Header Plaques
    for (const gz of GRADE_ZONES) {
      const sx = Math.sin(gz.angle) * (R - 1.15);
      const sz = Math.cos(gz.angle) * (R - 1.15);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, 1.7),
        new THREE.MeshBasicMaterial({ map: buildAlcoveSignTexture(THREE, gz.label, gz.sub, gz.color) })
      );
      sign.position.set(sx, 7.6, sz);
      sign.lookAt(0, 7.6, 0);
      scene.add(sign);
    }

    // CENTRAL FOUCAULT PENDULUM & COMPASS PIT
    const pit = new THREE.Group();
    const pitBase = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.45, 48), darkSlateMat);
    pitBase.position.y = 0.22;
    const pitRim = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.11, 12, 48), brassMat);
    pitRim.rotation.x = Math.PI / 2;
    pitRim.position.y = 0.46;
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.05, 8, 48), tealMat);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.47;
    pit.add(pitBase, pitRim, innerRing);

    foucaultPivot = new THREE.Group();
    foucaultPivot.position.y = wallH + 6.0;
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, wallH + 3.9, 10), brassMat);
    cable.position.y = -(wallH + 3.9) * 0.5;
    const bob = new THREE.Mesh(new THREE.SphereGeometry(0.68, 28, 28), brassMat);
    bob.position.y = -(wallH + 3.9);
    bob.castShadow = true;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 16), brassMat);
    tip.rotation.x = Math.PI;
    tip.position.y = -(wallH + 3.9) - 0.85;
    foucaultPivot.add(cable, bob, tip);
    pit.add(foucaultPivot);
    scene.add(pit);

    // CURATED CIRCULAR EXHIBIT RING (24 exhibits evenly spaced around the Rotunda perimeter)
    exhibitNodes.length = 0;
    pickMeshes.length = 0;
    const featured = SCIENCE_MUSEUM_SCIENTISTS.slice(0, 24);
    const counter = overlayEl?.querySelector('#rotundaCounter');
    if (counter) counter.textContent = `0 / ${featured.length}`;

    featured.forEach((sc, idx) => {
      const angle = (idx / featured.length) * Math.PI * 2;
      const exR = R - 2.3;
      const x = Math.sin(angle) * exR;
      const z = Math.cos(angle) * exR;

      const group = new THREE.Group();
      group.position.set(x, 0, z);
      group.lookAt(0, 0, 0);

      // Pedestal
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.35, 0.9), travertineMat);
      plinth.position.y = 0.675;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      group.add(plinth);

      // Portrait frame
      const frameMat = new THREE.MeshStandardMaterial({
        color: 0xd9b563,
        emissive: 0x0f6b63,
        emissiveIntensity: 0.25,
        roughness: 0.25,
        metalness: 0.85
      });
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.6, 0.14), frameMat);
      frame.position.set(0, 3.15, -0.15);
      group.add(frame);

      const portraitMat = new THREE.MeshBasicMaterial({ map: buildPortraitTexture(THREE, sc) });
      const portrait = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 2.36), portraitMat);
      portrait.position.set(0, 3.15, -0.06);
      portrait.userData.exhibitIndex = idx;
      group.add(portrait);
      pickMeshes.push(portrait);

      // Small glass vitrine top with brass artifact orb
      const vitrine = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.72, 0.65),
        new THREE.MeshPhysicalMaterial
          ? new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.28, roughness: 0.08 })
          : new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.3 })
      );
      vitrine.position.set(0, 1.72, 0.15);
      const artifact = new THREE.Mesh(
        idx % 3 === 0 ? new THREE.OctahedronGeometry(0.19) : (idx % 3 === 1 ? new THREE.TorusGeometry(0.16, 0.05, 10, 24) : new THREE.IcosahedronGeometry(0.18)),
        brassMat
      );
      artifact.position.set(0, 1.72, 0.15);
      group.add(vitrine, artifact);

      scene.add(group);
      exhibitNodes.push({
        index: idx,
        sc,
        category: getScientistCategory(sc),
        angle,
        pos: { x, z },
        frameMat,
        portraitMat,
        artifact
      });
    });
  }

  function initWebGL() {
    if (webglReady) return;
    THREE = getThree();
    if (!THREE || !canvasEl) return;

    const deviceProfile = detectDevicePerfProfile();
    renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: !deviceProfile.isPhone, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, deviceProfile.maxDpr || 2));
    renderer.shadowMap.enabled = true;
    if (THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe5eded);
    scene.fog = new THREE.Fog(0xe5eded, 32, 72);

    camera = new THREE.PerspectiveCamera(54, 16 / 10, 0.15, 140);
    raycaster = new THREE.Raycaster();
    clock = new THREE.Clock();

    hemiLight = new THREE.HemisphereLight(0xfffaf0, 0x6b7280, 1.45);
    dirLight = new THREE.DirectionalLight(0xfff7e6, 1.65);
    dirLight.position.set(8, 22, 10);
    dirLight.castShadow = true;
    fillLight = new THREE.DirectionalLight(0x99f6e4, 0.75);
    fillLight.position.set(-10, 8, -12);
    scene.add(hemiLight, dirLight, fillLight);

    buildRotundaScene();
    applySkyMode(skyMode);
    applyCamera();

    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    canvasEl.addEventListener('wheel', onWheel, { passive: false });

    webglReady = true;
    handleResize();
  }

  function onPointerDown(ev) {
    cam.dragging = true;
    cam.moved = false;
    cam.lastX = ev.clientX;
    cam.lastY = ev.clientY;
    cam.downX = ev.clientX;
    cam.downY = ev.clientY;
    cam.tween = null;
  }

  function onPointerMove(ev) {
    if (!cam.dragging) return;
    const dx = ev.clientX - cam.lastX;
    const dy = ev.clientY - cam.lastY;
    cam.lastX = ev.clientX;
    cam.lastY = ev.clientY;
    if (Math.hypot(ev.clientX - cam.downX, ev.clientY - cam.downY) > 5) cam.moved = true;
    cam.yaw -= dx * 0.0055;
    cam.pitch = Math.max(-0.08, Math.min(0.65, cam.pitch + dy * 0.0045));
    applyCamera();
  }

  function onPointerUp(ev) {
    if (!cam.dragging) return;
    cam.dragging = false;
    if (!cam.moved && canvasEl && raycaster && camera) {
      const rect = canvasEl.getBoundingClientRect();
      const ndc = {
        x: ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        y: -((ev.clientY - rect.top) / rect.height) * 2 + 1
      };
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(pickMeshes, false);
      if (hits.length && typeof hits[0].object?.userData?.exhibitIndex === 'number') {
        focusExhibit(hits[0].object.userData.exhibitIndex);
      }
    }
  }

  function onWheel(ev) {
    ev.preventDefault();
    cam.tween = null;
    cam.radius = Math.max(4.5, Math.min(18.5, cam.radius + ev.deltaY * 0.01));
    applyCamera();
  }

  function onKeyDown(ev) {
    if (!openState) return;
    if (ev.code === 'Escape') {
      if (cardEl?.classList.contains('open')) hideCard();
      else close();
      return;
    }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(ev.code)) {
      cam.keys.add(ev.code);
    }
  }

  function onKeyUp(ev) {
    cam.keys.delete(ev.code);
  }

  function handleResize() {
    if (!webglReady || !overlayEl || !renderer || !camera) return;
    const w = overlayEl.clientWidth || window.innerWidth;
    const h = overlayEl.clientHeight || window.innerHeight;
    if (w < 10 || h < 10) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function animate() {
    if (!openState || !webglReady) return;
    animId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    if (foucaultPivot) {
      foucaultPivot.rotation.z = Math.sin(elapsed * 0.92) * 0.16;
      foucaultPivot.rotation.y = elapsed * 0.04;
    }
    for (const node of exhibitNodes) {
      if (node.artifact) node.artifact.rotation.y += dt * 0.85;
    }

    if (cam.tween) {
      const p = Math.min(1, (performance.now() - cam.tween.start) / cam.tween.dur);
      const e = 1 - Math.pow(1 - p, 3);
      const { from, to } = cam.tween;
      cam.targetX = from.tx + (to.tx - from.tx) * e;
      cam.targetY = from.ty + (to.ty - from.ty) * e;
      cam.targetZ = from.tz + (to.tz - from.tz) * e;
      let dYaw = ((to.yaw - from.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (dYaw < -Math.PI) dYaw += Math.PI * 2;
      cam.yaw = from.yaw + dYaw * e;
      cam.pitch = from.pitch + (to.pitch - from.pitch) * e;
      cam.radius = from.r + (to.r - from.r) * e;
      applyCamera();
      if (p >= 1) cam.tween = null;
    } else if (cam.keys.size) {
      if (cam.keys.has('KeyA') || cam.keys.has('ArrowLeft')) cam.yaw += dt * 1.1;
      if (cam.keys.has('KeyD') || cam.keys.has('ArrowRight')) cam.yaw -= dt * 1.1;
      if (cam.keys.has('KeyW') || cam.keys.has('ArrowUp')) cam.radius = Math.max(4.5, cam.radius - dt * 6);
      if (cam.keys.has('KeyS') || cam.keys.has('ArrowDown')) cam.radius = Math.min(18.5, cam.radius + dt * 6);
      applyCamera();
    }

    renderer.render(scene, camera);
  }

  function finishOpen() {
    initWebGL();
    handleResize();
    resetRotundaView();
    if (webglReady && !animId) {
      clock?.getDelta();
      animate();
    }
  }

  function open() {
    ensureMounted();
    overlayEl.classList.remove('hidden');
    overlayEl.setAttribute('aria-hidden', 'false');
    openState = true;
    if (webglReady || getThree()) {
      finishOpen();
      return Promise.resolve();
    }
    return ensureThree().then(() => {
      if (!openState) return;
      finishOpen();
    });
  }

  function close(triggerCallback = true) {
    openState = false;
    cam.keys.clear();
    if (animId) {
      cancelAnimationFrame(animId);
      animId = 0;
    }
    if (overlayEl) {
      overlayEl.classList.add('hidden');
      overlayEl.setAttribute('aria-hidden', 'true');
    }
    if (triggerCallback) onExit?.();
  }

  function dispose() {
    close(false);
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    if (renderer?.dispose) renderer.dispose();
    renderer = null;
    scene = null;
    camera = null;
    webglReady = false;
    overlayEl?.remove();
    overlayEl = null;
  }

  return { open, close, isOpen: () => openState, focusExhibit, dispose };
}
