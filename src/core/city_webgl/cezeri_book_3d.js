/**
 * Konsept 3: 3B Cezeri Açılır Mekanik Kitabı — Birebir Görsel + 2.5D Etkileşimli Sahne
 * Yüksek çözünürlüklü stüdyo görseli (assets/home/cezeri-book-stage.jpg) üzerinde
 * 2.5D paralaks, yakınlaştırma/kaydırma, canlı ışık parçacıkları ve tıklanabilir sıcak noktalar.
 */

const STAGE_IMAGE_URL = './assets/home/cezeri-book-stage.jpg';

const CHAPTERS = [
  {
    grade: '9',
    title: '9. Sınıf · Kuvvet, Akışkanlar ve Isı',
    shortLabel: '9. Sınıf',
    cezeriNote: 'El-Cezeri’nin su kaldırma dişlileri, sarkaç kolları ve mekanik denge düzenekleri.',
    hotspot: { x: 64.5, y: 47.0, label: 'Sarkaç & Dişli Çarklar (9. Sınıf)' },
    tabSpot: { x: 81.5, y: 48.5 },
    zoom: { scale: 1.55, ox: 64, oy: 48 }
  },
  {
    grade: '10',
    title: '10. Sınıf · Elektrik, Dalgalar ve Optik',
    shortLabel: '10. Sınıf',
    cezeriNote: 'Cam prizmadan kırılan gökkuşağı tayfı, mercekler ve elektrik devreleri.',
    hotspot: { x: 32.8, y: 29.5, label: 'Kırılma Prizması & Tayf (10. Sınıf)' },
    tabSpot: { x: 79.8, y: 58.2 },
    zoom: { scale: 1.62, ox: 34, oy: 36 }
  },
  {
    grade: '11',
    title: '11. Sınıf · Dinamik, İtme ve Manyetizma',
    shortLabel: '11. Sınıf',
    cezeriNote: 'Eğik atış, momentum aktarımı ve elektromanyetik indüksiyon mekanizmaları.',
    hotspot: { x: 40.5, y: 55.0, label: 'Dinamik Çark & İtme (11. Sınıf)' },
    tabSpot: { x: 77.6, y: 67.5 },
    zoom: { scale: 1.55, ox: 43, oy: 52 }
  },
  {
    grade: '12',
    title: '12. Sınıf · Çembersel, Atom ve Kuantum',
    shortLabel: '12. Sınıf',
    cezeriNote: 'Altın usturlap küresi, açısal momentum ve modern atom-kuantum modelleri.',
    hotspot: { x: 49.5, y: 27.5, label: 'Altın Usturlap Küresi (12. Sınıf)' },
    tabSpot: { x: 75.3, y: 76.8 },
    zoom: { scale: 1.60, ox: 49, oy: 32 }
  }
];

const EXTRA_SPOTS = [
  { id: 'sandbox', x: 18.5, y: 12.5, label: 'Serbest Lab · Pergel & Mercek' },
  { id: 'missions', x: 94.5, y: 42.0, label: 'Görevler & Keşif Senaryoları' }
];

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function createCezeriBook3D({
  hostEl,
  getSims,
  onSelectSim,
  onExit,
  onOpenCity,
  onOpenMuseum,
  onOpenTurkiye,
  onOpenSandbox,
  onOpenMissions
} = {}) {
  let isOpen = false;
  let isDisposed = false;
  let rafId = null;
  let isDay = !document.body.classList.contains('theme-midnight');
  let activeGrade = '9';
  let drawerOpen = true;
  let searchQuery = '';
  let selectedUnit = 'all';
  let customImageUrl = null;
  let camState = { scale: 1.0, ox: 50, oy: 50, tiltX: 0, tiltY: 0 };
  let targetTilt = { x: 0, y: 0 };

  const initialCount = (typeof getSims === 'function' ? getSims()?.length : 0) || 131;
  hostEl.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'cezeri-3d-shell is-photostage';
  root.innerHTML = `
    <div class="photostage-viewport" id="czViewport">
      <div class="photostage-plane" id="czPlane">
        <img class="photostage-img" id="czStageImg" src="${STAGE_IMAGE_URL}" alt="3B Cezeri Açılır Mekanik Kitabı" decoding="async" />
        <canvas class="photostage-fx" id="czFxCanvas"></canvas>
        <div class="photostage-hotspots" id="czHotspots">
          ${CHAPTERS.map((ch) => `
            <button type="button" class="stage-pin${ch.grade === '9' ? ' is-active' : ''}" data-pin-grade="${ch.grade}" style="left:${ch.hotspot.x}%;top:${ch.hotspot.y}%" title="${escapeHtml(ch.hotspot.label)}">
              <span class="stage-pin-ring"></span>
              <span class="stage-pin-core">${ch.grade}</span>
              <span class="stage-pin-tag">${escapeHtml(ch.shortLabel)}</span>
            </button>
            <button type="button" class="stage-tab-hit" data-pin-grade="${ch.grade}" style="left:${ch.tabSpot.x}%;top:${ch.tabSpot.y}%" title="${escapeHtml(ch.shortLabel)} sekmesini aç" aria-label="${escapeHtml(ch.shortLabel)}"></button>
          `).join('')}
          ${EXTRA_SPOTS.map((sp) => `
            <button type="button" class="stage-pin stage-pin-alt" data-pin-action="${sp.id}" style="left:${sp.x}%;top:${sp.y}%" title="${escapeHtml(sp.label)}">
              <span class="stage-pin-ring"></span>
              <span class="stage-pin-core">✦</span>
              <span class="stage-pin-tag">${escapeHtml(sp.label.split('·')[0].trim())}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="photostage-missing hidden" id="czMissingCard">
        <div class="photostage-missing-box">
          <strong>Stüdyo Görseli Bekleniyor</strong>
          <p>Üretilen Cezeri görselini <code>assets/home/cezeri-book-stage.jpg</code> olarak kaydedin veya aşağıdan seçin:</p>
          <label class="m3d-btn m3d-btn-primary" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;">
            <span>Görseli Seç / Yükle</span>
            <input type="file" accept="image/*" id="czFilePicker" hidden />
          </label>
        </div>
      </div>
    </div>

    <header class="m3d-hud-top cezeri-topbar">
      <div class="m3d-brand">
        <span class="m3d-brand-dot" aria-hidden="true"></span>
        <div>
          <strong>3B Cezeri Açılır Kitabı</strong>
          <small>Kitab-ül Hiyel · 9–12. Sınıf Mekanik Atlası</small>
        </div>
      </div>

      <div class="m3d-search-wrap">
        <input type="search" class="m3d-search-input" placeholder="${initialCount} deneyde ara (ör. sarkaç, ohm, FİZ.11)…" aria-label="Deney ara" />
      </div>

      <div class="m3d-top-actions">
        <button type="button" class="m3d-btn" data-action="sandbox">🧪 Serbest Lab</button>
        <button type="button" class="m3d-btn" data-action="missions">🧭 Görevler</button>
        <button type="button" class="m3d-btn" data-action="turkiye">🗺️ Türkiye Haritası</button>
        <button type="button" class="m3d-btn" data-action="museum">🏛️ Bilim Müzesi</button>
        <button type="button" class="m3d-btn m3d-city-switch" data-action="city">🏙️ 3B Şehir</button>
        <button type="button" class="m3d-btn" data-action="theme" title="Açık / Koyu Tema">☀️ Gündüz</button>
        <button type="button" class="m3d-btn m3d-btn-primary" data-action="exit">← Katalog</button>
      </div>
    </header>

    <aside class="cezeri-drawer" aria-label="Bölüm ve Deney Çekmecesi">
      <div class="cezeri-drawer-head">
        <div>
          <span class="cezeri-kicker" id="czDrawerKicker">BÖLÜM I</span>
          <h2 id="czDrawerTitle">9. Sınıf · Kuvvet, Akışkanlar ve Isı</h2>
          <p id="czDrawerNote"></p>
        </div>
        <button type="button" class="cezeri-drawer-toggle" id="czDrawerToggle" title="Paneli gizle/göster">▾</button>
      </div>
      <div class="cezeri-unit-pills" id="czUnitPills"></div>
      <div class="cezeri-sim-list" id="czSimList"></div>
    </aside>

    <footer class="cezeri-bottom-bar">
      <div class="cezeri-chapter-tabs" role="tablist" aria-label="Sınıf Sekmeleri">
        ${CHAPTERS.map((ch) => `
          <button type="button" class="cezeri-tab-btn${ch.grade === '9' ? ' is-active' : ''}" data-grade="${ch.grade}">
            <span>${ch.shortLabel}</span>
          </button>
        `).join('')}
        <button type="button" class="cezeri-tab-btn" data-grade="all">Tümü (${initialCount})</button>
      </div>
      <div class="cezeri-view-actions">
        <button type="button" class="m3d-btn" data-action="resetCam">⟲ Tam Görünüm</button>
      </div>
    </footer>
  `;
  hostEl.appendChild(root);

  const stageImg = root.querySelector('#czStageImg');
  const planeEl = root.querySelector('#czPlane');
  const fxCanvas = root.querySelector('#czFxCanvas');
  const missingCard = root.querySelector('#czMissingCard');
  const filePicker = root.querySelector('#czFilePicker');
  const searchInput = root.querySelector('.m3d-search-input');
  const drawerEl = root.querySelector('.cezeri-drawer');
  const drawerKicker = root.querySelector('#czDrawerKicker');
  const drawerTitle = root.querySelector('#czDrawerTitle');
  const drawerNote = root.querySelector('#czDrawerNote');
  const unitPillsEl = root.querySelector('#czUnitPills');
  const simListEl = root.querySelector('#czSimList');
  const themeBtn = root.querySelector('[data-action="theme"]');

  stageImg.addEventListener('load', () => {
    missingCard.classList.add('hidden');
  });
  stageImg.addEventListener('error', () => {
    if (!customImageUrl) missingCard.classList.remove('hidden');
  });

  filePicker?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (customImageUrl) URL.revokeObjectURL(customImageUrl);
    customImageUrl = URL.createObjectURL(file);
    stageImg.src = customImageUrl;
    missingCard.classList.add('hidden');
  });

  function syncThemeUI() {
    root.classList.toggle('is-night', !isDay);
    if (themeBtn) themeBtn.textContent = isDay ? '☀️ Gündüz' : '🌙 Gece';
  }

  function applyPlaneTransform() {
    planeEl.style.transformOrigin = `${camState.ox}% ${camState.oy}%`;
    planeEl.style.transform = `perspective(1400px) rotateX(${camState.tiltY.toFixed(2)}deg) rotateY(${camState.tiltX.toFixed(2)}deg) scale(${camState.scale.toFixed(3)})`;
  }

  function renderDrawer() {
    const allSims = typeof getSims === 'function' ? (getSims() || []) : [];
    const q = searchQuery.trim().toLowerCase();
    const ch = CHAPTERS.find((c) => c.grade === activeGrade);

    if (q) {
      drawerKicker.textContent = 'ARAMA SONUÇLARI';
      drawerTitle.textContent = `"${searchQuery.trim()}" için deneyler`;
      drawerNote.textContent = 'Tüm 9–12. sınıf simülasyonları içinde eşleşenler.';
    } else if (activeGrade === 'all') {
      drawerKicker.textContent = 'TÜM KATALOG';
      drawerTitle.textContent = `TYMM Fizik Atlası (${allSims.length} Deney)`;
      drawerNote.textContent = 'Kitaptaki düzeneklere veya sekmelere tıklayarak ilgili sınıfa odaklanın.';
    } else if (ch) {
      drawerKicker.textContent = `${ch.shortLabel.toUpperCase()} · KİTAB-ÜL HİYEL`;
      drawerTitle.textContent = ch.title;
      drawerNote.textContent = ch.cezeriNote;
    }

    const gradeSims = allSims.filter((s) => (q || activeGrade === 'all' ? true : String(s.grade) === String(activeGrade)));
    const units = ['all', ...Array.from(new Set(gradeSims.map((s) => s.theme).filter(Boolean)))];
    if (!units.includes(selectedUnit)) selectedUnit = 'all';

    unitPillsEl.innerHTML = units.slice(0, 8).map((u) => `
      <button type="button" class="cezeri-unit-pill${u === selectedUnit ? ' is-active' : ''}" data-unit="${escapeHtml(u)}">
        ${u === 'all' ? 'Tümü' : escapeHtml(u)}
      </button>
    `).join('');

    const filtered = gradeSims.filter((s) => {
      if (selectedUnit !== 'all' && s.theme !== selectedUnit) return false;
      if (!q) return true;
      return `${s.code || ''} ${s.title || ''} ${s.theme || ''} ${s.outcome || ''}`.toLowerCase().includes(q);
    });

    if (!filtered.length) {
      simListEl.innerHTML = `<div class="cezeri-empty">Bu filtrede deney bulunamadı.</div>`;
      return;
    }

    simListEl.innerHTML = filtered.slice(0, 60).map((s) => `
      <button type="button" class="cezeri-sim-card" data-sim-code="${escapeHtml(s.code)}">
        <div class="cezeri-sim-top">
          <span class="cezeri-sim-code">${escapeHtml(s.code)}</span>
          <span class="cezeri-sim-grade">${escapeHtml(s.grade)}. Sınıf</span>
        </div>
        <strong class="cezeri-sim-title">${escapeHtml(s.title)}</strong>
        <span class="cezeri-sim-theme">${escapeHtml(s.theme || '')}</span>
      </button>
    `).join('');
  }

  function switchChapter(grade, shouldZoom = true) {
    if (!grade) return;
    activeGrade = String(grade);
    selectedUnit = 'all';
    root.querySelectorAll('.cezeri-tab-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.grade === activeGrade));
    root.querySelectorAll('[data-pin-grade]').forEach((p) => p.classList.toggle('is-active', p.dataset.pinGrade === activeGrade));
    const ch = CHAPTERS.find((c) => c.grade === activeGrade);
    if (shouldZoom && ch) {
      camState.scale = ch.zoom.scale;
      camState.ox = ch.zoom.ox;
      camState.oy = ch.zoom.oy;
    } else if (activeGrade === 'all') {
      camState.scale = 1.0;
      camState.ox = 50;
      camState.oy = 50;
    }
    applyPlaneTransform();
    renderDrawer();
  }

  // Subtle sunlit dust motes on FX canvas
  const motes = Array.from({ length: 28 }, (_, i) => ({
    x: (i * 0.137) % 1,
    y: (i * 0.293) % 1,
    r: 1.1 + (i % 3) * 0.7,
    vx: 0.008 + (i % 5) * 0.003,
    vy: -0.006 - (i % 4) * 0.003,
    phase: i * 0.7
  }));

  function animateFx(nowMs) {
    if (!isOpen || isDisposed) return;
    rafId = requestAnimationFrame(animateFx);

    camState.tiltX += (targetTilt.x - camState.tiltX) * 0.08;
    camState.tiltY += (targetTilt.y - camState.tiltY) * 0.08;
    applyPlaneTransform();

    const w = fxCanvas.clientWidth || 1280;
    const h = fxCanvas.clientHeight || 720;
    if (fxCanvas.width !== w || fxCanvas.height !== h) {
      fxCanvas.width = w;
      fxCanvas.height = h;
    }
    const ctx = fxCanvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    const t = nowMs * 0.001;
    motes.forEach((m) => {
      const px = ((m.x + t * m.vx) % 1) * w;
      const py = ((m.y + t * m.vy + 10) % 1) * h;
      const alpha = 0.22 + 0.22 * Math.sin(t * 1.8 + m.phase);
      ctx.beginPath();
      ctx.arc(px, py, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 232, 179, ${alpha.toFixed(2)})`;
      ctx.fill();
    });
  }

  function onPointerMove(e) {
    const rect = root.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / (rect.height || 1)) * 2 - 1;
    targetTilt.x = nx * 1.8;
    targetTilt.y = -ny * 1.4;
  }

  function onWheel(e) {
    e.preventDefault();
    camState.scale = Math.max(1.0, Math.min(2.1, camState.scale - e.deltaY * 0.0012));
    applyPlaneTransform();
  }

  root.addEventListener('pointermove', onPointerMove);
  planeEl.addEventListener('wheel', onWheel, { passive: false });

  root.addEventListener('click', (e) => {
    const pinGrade = e.target.closest('[data-pin-grade]');
    if (pinGrade) {
      switchChapter(pinGrade.dataset.pinGrade, true);
      return;
    }
    const pinAct = e.target.closest('[data-pin-action]');
    if (pinAct) {
      if (pinAct.dataset.pinAction === 'sandbox') onOpenSandbox?.();
      else if (pinAct.dataset.pinAction === 'missions') onOpenMissions?.();
      return;
    }
    const btn = e.target.closest('[data-action]');
    if (btn) {
      const act = btn.dataset.action;
      if (act === 'exit') onExit?.();
      else if (act === 'city') onOpenCity?.();
      else if (act === 'museum') onOpenMuseum?.();
      else if (act === 'turkiye') onOpenTurkiye?.();
      else if (act === 'sandbox') onOpenSandbox?.();
      else if (act === 'missions') onOpenMissions?.();
      else if (act === 'theme') {
        isDay = !isDay;
        syncThemeUI();
      } else if (act === 'resetCam') {
        camState.scale = 1.0;
        camState.ox = 50;
        camState.oy = 50;
        applyPlaneTransform();
      }
      return;
    }
    const tabBtn = e.target.closest('.cezeri-tab-btn');
    if (tabBtn) {
      switchChapter(tabBtn.dataset.grade, true);
      return;
    }
    const unitBtn = e.target.closest('.cezeri-unit-pill');
    if (unitBtn) {
      selectedUnit = unitBtn.dataset.unit || 'all';
      renderDrawer();
      return;
    }
    const simCard = e.target.closest('.cezeri-sim-card');
    if (simCard) {
      const code = simCard.dataset.simCode;
      const allSims = typeof getSims === 'function' ? (getSims() || []) : [];
      const sim = allSims.find((s) => s.code === code);
      if (sim) onSelectSim?.(sim);
    }
  });

  root.querySelector('#czDrawerToggle')?.addEventListener('click', () => {
    drawerOpen = !drawerOpen;
    drawerEl.classList.toggle('is-collapsed', !drawerOpen);
  });

  searchInput?.addEventListener('input', () => {
    searchQuery = searchInput.value || '';
    renderDrawer();
  });

  return {
    async open() {
      if (isDisposed) return;
      isDay = !document.body.classList.contains('theme-midnight');
      syncThemeUI();
      renderDrawer();
      applyPlaneTransform();
      isOpen = true;
      if (!rafId) rafId = requestAnimationFrame(animateFx);
    },
    close() {
      isOpen = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    dispose() {
      isDisposed = true;
      this.close();
      if (customImageUrl) URL.revokeObjectURL(customImageUrl);
      root.removeEventListener('pointermove', onPointerMove);
      planeEl.removeEventListener('wheel', onWheel);
      hostEl.innerHTML = '';
    }
  };
}
