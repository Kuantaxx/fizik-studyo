/**
 * Konsept 4: 3B Türkiye Kabartma Fizik Haritası — Birebir Görsel + 2.5D Etkileşimli Sahne
 * Yüksek çözünürlüklü stüdyo görseli (assets/home/turkiye-relief-stage.jpg) üzerinde
 * 2.5D paralaks, yakınlaştırma, canlı lazer/uydu parıltısı ve 8 tıklanabilir bölge pini.
 */

const STAGE_IMAGE_URL = './assets/home/turkiye-relief-stage.jpg';

const REGIONS = [
  {
    id: 'istanbul',
    name: 'İstanbul · Boğaz Köprüsü & Kandilli',
    shortLabel: 'İstanbul',
    grade: '9',
    themeKeywords: ['Kuvvet', 'Hareket', 'Dalga', 'Dayanıklılık'],
    institution: 'Kandilli Rasathanesi & Boğaz Asma Köprüsü',
    story: 'Asma köprü halatlarındaki gerilme dengesi ve sismik dalga izleme istasyonları.',
    pin: { x: 26.2, y: 36.8 },
    zoom: { scale: 1.75, ox: 26, oy: 38 }
  },
  {
    id: 'izmir',
    name: 'Kuzey / Ege · Rüzgâr Enerjisi Türbinleri',
    shortLabel: 'Rüzgâr Üssü',
    grade: '11',
    themeKeywords: ['Dinamik', 'Çembersel', 'Tork', 'İtme'],
    institution: 'Rüzgâr Türbinleri & İvme Laboratuvarı',
    story: 'Açısal momentum, tork ve aerodinamik kanat dinamiği ile temiz enerji üretimi.',
    pin: { x: 38.2, y: 36.2 },
    zoom: { scale: 1.72, ox: 38, oy: 38 }
  },
  {
    id: 'ankara',
    name: 'Ankara · ASELSAN & TENMAK Merkezi',
    shortLabel: 'Ankara',
    grade: '12',
    themeKeywords: ['Atom', 'Kuantum', 'Modern', 'Manyetizma', 'Elektrik'],
    institution: 'ASELSAN · TENMAK · TÜBİTAK',
    story: 'Radar elektromanyetik dalgaları, parçacık hızlandırıcı ve yarı iletken fiziği.',
    pin: { x: 45.0, y: 41.5 },
    zoom: { scale: 1.65, ox: 45, oy: 42 }
  },
  {
    id: 'konya',
    name: 'Konya · Karapınar Güneş Tarlası',
    shortLabel: 'Konya GES',
    grade: '10',
    themeKeywords: ['Optik', 'Işık', 'Elektrik', 'Enerji'],
    institution: 'Karapınar Güneş Enerjisi Santrali (GES)',
    story: 'Odaklayıcı aynalar, ışık yansıması-kırılması ve fotovoltaik verim.',
    pin: { x: 42.6, y: 54.5 },
    zoom: { scale: 1.80, ox: 43, oy: 55 }
  },
  {
    id: 'gap',
    name: 'Şanlıurfa · Atatürk Barajı & Türbin',
    shortLabel: 'Atatürk Barajı',
    grade: '9',
    themeKeywords: ['Akışkan', 'Basınç', 'Kaldırma', 'Enerji'],
    institution: 'Atatürk Barajı Hidroelektrik Santrali',
    story: 'Derinliğe bağlı sıvı basıncı, Bernoulli akışı ve potansiyel enerji dönüşümü.',
    pin: { x: 64.5, y: 49.5 },
    zoom: { scale: 1.78, ox: 65, oy: 50 }
  },
  {
    id: 'erzurum',
    name: 'Erzurum · DAG Doğu Anadolu Gözlemevi',
    shortLabel: 'DAG Gözlemevi',
    grade: '10',
    themeKeywords: ['Optik', 'Dalga', 'Atom', 'Modern'],
    institution: 'DAG 4m Teleskop & Astrofizik Merkezi',
    story: '3170 m rakımda uyarlanabilir optik aynalarla kızılötesi gökyüzü gözlemi.',
    pin: { x: 72.2, y: 42.5 },
    zoom: { scale: 1.78, ox: 72, oy: 42 }
  },
  {
    id: 'van',
    name: 'Van Gölü · Akışkan & Basınç Havzası',
    shortLabel: 'Van Gölü',
    grade: '9',
    themeKeywords: ['Akışkan', 'Basınç', 'Isı', 'Sıcaklık'],
    institution: 'Doğu Anadolu Hidroloji & Atmosfer İstasyonu',
    story: 'Yüksek rakımda açık hava basıncı, sıvı kaldırma kuvveti ve ısıl denge.',
    pin: { x: 78.8, y: 46.8 },
    zoom: { scale: 1.70, ox: 78, oy: 47 }
  },
  {
    id: 'tua',
    name: 'Yörünge · TUA Türksat Haberleşme Uydusu',
    shortLabel: 'TUA Uydu',
    grade: '11',
    themeKeywords: ['Kütle', 'Çembersel', 'Kepler', 'Elektromanyetik'],
    institution: 'Türkiye Uzay Ajansı (TUA)',
    story: 'Kepler yasaları, merkezcil kuvvet ve jeosenkron uydu yörünge mekaniği.',
    pin: { x: 57.5, y: 18.8 },
    zoom: { scale: 1.55, ox: 57, oy: 24 }
  }
];

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function createTurkiyeRelief3D({
  hostEl,
  getSims,
  onSelectSim,
  onExit,
  onOpenCity,
  onOpenMuseum,
  onOpenCezeri,
  onOpenSandbox,
  onOpenMissions
} = {}) {
  let isOpen = false;
  let isDisposed = false;
  let rafId = null;
  let isDay = !document.body.classList.contains('theme-midnight');
  let activeGrade = 'all';
  let activeRegionId = null;
  let drawerOpen = true;
  let searchQuery = '';
  let customImageUrl = null;
  let camState = { scale: 1.0, ox: 50, oy: 50, tiltX: 0, tiltY: 0 };
  let targetTilt = { x: 0, y: 0 };

  const initialCount = (typeof getSims === 'function' ? getSims()?.length : 0) || 131;
  hostEl.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'turkiye-3d-shell is-photostage';
  root.innerHTML = `
    <div class="photostage-viewport" id="trViewport">
      <div class="photostage-plane" id="trPlane">
        <img class="photostage-img" id="trStageImg" src="${STAGE_IMAGE_URL}" alt="3B Türkiye Kabartma Fizik Haritası" decoding="async" />
        <canvas class="photostage-fx" id="trFxCanvas"></canvas>
        <div class="photostage-hotspots" id="trHotspots">
          ${REGIONS.map((reg) => `
            <button type="button" class="stage-pin" data-region="${reg.id}" style="left:${reg.pin.x}%;top:${reg.pin.y}%" title="${escapeHtml(reg.name)}">
              <span class="stage-pin-ring"></span>
              <span class="stage-pin-core">${reg.grade}</span>
              <span class="stage-pin-tag">${escapeHtml(reg.shortLabel)}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="photostage-missing hidden" id="trMissingCard">
        <div class="photostage-missing-box">
          <strong>Stüdyo Görseli Bekleniyor</strong>
          <p>Üretilen Türkiye Haritası görselini <code>assets/home/turkiye-relief-stage.jpg</code> olarak kaydedin veya aşağıdan seçin:</p>
          <label class="m3d-btn m3d-btn-primary" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;">
            <span>Görseli Seç / Yükle</span>
            <input type="file" accept="image/*" id="trFilePicker" hidden />
          </label>
        </div>
      </div>
    </div>

    <header class="m3d-hud-top turkiye-topbar">
      <div class="m3d-brand">
        <span class="m3d-brand-dot" aria-hidden="true"></span>
        <div>
          <strong>3B Türkiye Fizik Haritası</strong>
          <small>Ulusal Kurumlar & Kabartma Deney Atlası</small>
        </div>
      </div>

      <div class="m3d-search-wrap">
        <input type="search" class="m3d-search-input" placeholder="${initialCount} deney veya istasyon ara (ör. optik, baraj, FİZ.12)…" aria-label="Deney ara" />
      </div>

      <div class="m3d-top-actions">
        <button type="button" class="m3d-btn" data-action="sandbox">🧪 Serbest Lab</button>
        <button type="button" class="m3d-btn" data-action="missions">🧭 Görevler</button>
        <button type="button" class="m3d-btn" data-action="cezeri">📖 Cezeri Kitabı</button>
        <button type="button" class="m3d-btn" data-action="museum">🏛️ Bilim Müzesi</button>
        <button type="button" class="m3d-btn m3d-city-switch" data-action="city">🏙️ 3B Şehir</button>
        <button type="button" class="m3d-btn" data-action="theme" title="Açık / Koyu Tema">☀️ Gündüz</button>
        <button type="button" class="m3d-btn m3d-btn-primary" data-action="exit">← Katalog</button>
      </div>
    </header>

    <aside class="cezeri-drawer turkiye-drawer" aria-label="Bölge ve Deney Çekmecesi">
      <div class="cezeri-drawer-head">
        <div>
          <span class="cezeri-kicker" id="trDrawerKicker">TÜRKİYE FİZİK ATLASI</span>
          <h2 id="trDrawerTitle">8 İstasyon · ${initialCount} Deney</h2>
          <p id="trDrawerNote">Haritadaki istasyonlara tıklayarak bölgenin fizik bağlamını ve deneylerini açın.</p>
        </div>
        <button type="button" class="cezeri-drawer-toggle" id="trDrawerToggle" title="Paneli gizle/göster">▾</button>
      </div>

      <div class="turkiye-region-chips" id="trRegionChips">
        ${REGIONS.map((r) => `
          <button type="button" class="turkiye-region-chip" data-region="${r.id}">
            <span>${escapeHtml(r.shortLabel)}</span>
          </button>
        `).join('')}
      </div>

      <div class="cezeri-sim-list" id="trSimList"></div>
    </aside>

    <footer class="cezeri-bottom-bar">
      <div class="cezeri-chapter-tabs" role="tablist" aria-label="Sınıf Filtresi">
        <button type="button" class="cezeri-tab-btn is-active" data-grade="all">Tümü (${initialCount})</button>
        <button type="button" class="cezeri-tab-btn" data-grade="9">9. Sınıf</button>
        <button type="button" class="cezeri-tab-btn" data-grade="10">10. Sınıf</button>
        <button type="button" class="cezeri-tab-btn" data-grade="11">11. Sınıf</button>
        <button type="button" class="cezeri-tab-btn" data-grade="12">12. Sınıf</button>
      </div>
      <div class="cezeri-view-actions">
        <button type="button" class="m3d-btn" data-action="resetCam">⟲ Haritayı Ortala</button>
      </div>
    </footer>
  `;
  hostEl.appendChild(root);

  const stageImg = root.querySelector('#trStageImg');
  const planeEl = root.querySelector('#trPlane');
  const fxCanvas = root.querySelector('#trFxCanvas');
  const missingCard = root.querySelector('#trMissingCard');
  const filePicker = root.querySelector('#trFilePicker');
  const searchInput = root.querySelector('.m3d-search-input');
  const drawerEl = root.querySelector('.turkiye-drawer');
  const drawerKicker = root.querySelector('#trDrawerKicker');
  const drawerTitle = root.querySelector('#trDrawerTitle');
  const drawerNote = root.querySelector('#trDrawerNote');
  const simListEl = root.querySelector('#trSimList');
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
    const reg = REGIONS.find((r) => r.id === activeRegionId);

    if (q) {
      drawerKicker.textContent = 'ARAMA SONUÇLARI';
      drawerTitle.textContent = `"${searchQuery.trim()}"`;
      drawerNote.textContent = `${allSims.length || initialCount} deney ve 8 istasyon arasında eşleşenler.`;
    } else if (reg) {
      drawerKicker.textContent = `${reg.grade}. SINIF · ${reg.institution.toUpperCase()}`;
      drawerTitle.textContent = reg.name;
      drawerNote.textContent = reg.story;
    } else if (activeGrade !== 'all') {
      drawerKicker.textContent = `${activeGrade}. SINIF FİZİK`;
      drawerTitle.textContent = `${activeGrade}. Sınıf Deneyleri`;
      drawerNote.textContent = 'Bu sınıfa ait deneyler aşağıda listeleniyor.';
    } else {
      drawerKicker.textContent = 'TÜRKİYE FİZİK ATLASI';
      drawerTitle.textContent = `8 İstasyon · ${allSims.length} Deney`;
      drawerNote.textContent = 'Haritadaki istasyonlara tıklayarak bölgenin fizik bağlamını ve deneylerini açın.';
    }

    root.querySelectorAll('.turkiye-region-chip, .stage-pin').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.region === activeRegionId);
    });

    let filtered = allSims;
    if (q) {
      filtered = allSims.filter((s) =>
        `${s.code || ''} ${s.title || ''} ${s.theme || ''} ${s.outcome || ''}`.toLowerCase().includes(q)
      );
    } else if (reg) {
      const kws = reg.themeKeywords.map((k) => k.toLowerCase());
      const matched = allSims.filter((s) => {
        const hay = `${s.theme || ''} ${s.title || ''} ${s.outcome || ''}`.toLowerCase();
        return String(s.grade) === reg.grade || kws.some((k) => hay.includes(k));
      });
      filtered = matched.sort((a, b) => {
        const aScore = (String(a.grade) === reg.grade ? 2 : 0) + (kws.some((k) => `${a.theme} ${a.title}`.toLowerCase().includes(k)) ? 3 : 0);
        const bScore = (String(b.grade) === reg.grade ? 2 : 0) + (kws.some((k) => `${b.theme} ${b.title}`.toLowerCase().includes(k)) ? 3 : 0);
        return bScore - aScore;
      });
    } else if (activeGrade !== 'all') {
      filtered = allSims.filter((s) => String(s.grade) === String(activeGrade));
    }

    if (!filtered.length) {
      simListEl.innerHTML = `<div class="cezeri-empty">Bu filtrede deney bulunamadı.</div>`;
      return;
    }

    simListEl.innerHTML = filtered.slice(0, 50).map((s) => `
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

  function focusRegion(regionId) {
    const reg = REGIONS.find((r) => r.id === regionId);
    if (!reg) {
      activeRegionId = null;
      camState.scale = 1.0;
      camState.ox = 50;
      camState.oy = 50;
    } else {
      activeRegionId = reg.id;
      activeGrade = 'all';
      root.querySelectorAll('.cezeri-tab-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.grade === 'all'));
      camState.scale = reg.zoom.scale;
      camState.ox = reg.zoom.ox;
      camState.oy = reg.zoom.oy;
    }
    applyPlaneTransform();
    renderDrawer();
  }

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

    // Subtle animated satellite link arc to Ankara & Erzurum laser shimmer
    const t = nowMs * 0.001;
    const satX = w * 0.575;
    const satY = h * 0.188;
    const ankX = w * 0.450;
    const ankY = h * 0.415;

    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -t * 24;
    ctx.strokeStyle = 'rgba(226, 190, 107, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(satX, satY);
    ctx.quadraticCurveTo(w * 0.49, h * 0.24, ankX, ankY);
    ctx.stroke();
    ctx.restore();
  }

  function onPointerMove(e) {
    const rect = root.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / (rect.height || 1)) * 2 - 1;
    targetTilt.x = nx * 1.6;
    targetTilt.y = -ny * 1.2;
  }

  function onWheel(e) {
    e.preventDefault();
    camState.scale = Math.max(1.0, Math.min(2.2, camState.scale - e.deltaY * 0.0012));
    applyPlaneTransform();
  }

  root.addEventListener('pointermove', onPointerMove);
  planeEl.addEventListener('wheel', onWheel, { passive: false });

  root.addEventListener('click', (e) => {
    const regTarget = e.target.closest('[data-region]');
    if (regTarget) {
      const rid = regTarget.dataset.region;
      focusRegion(activeRegionId === rid ? null : rid);
      return;
    }
    const btn = e.target.closest('[data-action]');
    if (btn) {
      const act = btn.dataset.action;
      if (act === 'exit') onExit?.();
      else if (act === 'city') onOpenCity?.();
      else if (act === 'museum') onOpenMuseum?.();
      else if (act === 'cezeri') onOpenCezeri?.();
      else if (act === 'sandbox') onOpenSandbox?.();
      else if (act === 'missions') onOpenMissions?.();
      else if (act === 'theme') {
        isDay = !isDay;
        syncThemeUI();
      } else if (act === 'resetCam') {
        focusRegion(null);
      }
      return;
    }
    const tabBtn = e.target.closest('.cezeri-tab-btn');
    if (tabBtn) {
      activeGrade = tabBtn.dataset.grade || 'all';
      activeRegionId = null;
      camState.scale = 1.0;
      camState.ox = 50;
      camState.oy = 50;
      applyPlaneTransform();
      root.querySelectorAll('.cezeri-tab-btn').forEach((b) => b.classList.toggle('is-active', b === tabBtn));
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

  root.querySelector('#trDrawerToggle')?.addEventListener('click', () => {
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
