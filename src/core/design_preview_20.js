/**
 * Canlı Tasarım Önizleyici (40 Konsept: 1–20 Temalar + 21–40 Tam Yerleşim Dönüşümleri)
 * Kullanıcı 1–40 arasındaki tüm tasarımları gerçek simülasyonlar üzerinde canlı deneyebilir;
 * 0 (Mevcut) ile anında varsayılana döner.
 */

const STORAGE_KEY = 'tymm_design_preview_20';

export const DESIGN_CONCEPTS = [
  // 1–20: Temalar & Yüzey Dili
  { id: 1,  tier: 'theme',  cat: '1–4 · Modern Minimal & Bilimsel Stüdyo',   name: 'Nordic Lab',          desc: 'Buz beyazı, 1px ince çizgiler',     canvasTheme: 'okul-lab',   swatch: 'linear-gradient(135deg,#FFFFFF 50%,#0284C7 50%)' },
  { id: 2,  tier: 'theme',  cat: '1–4 · Modern Minimal & Bilimsel Stüdyo',   name: 'Obsidian Pro',        desc: 'Derin grafit, cam & turkuaz',       canvasTheme: 'midnight',   swatch: 'linear-gradient(135deg,#0E121A 50%,#22D3EE 50%)' },
  { id: 3,  tier: 'theme',  cat: '1–4 · Modern Minimal & Bilimsel Stüdyo',   name: 'Swiss Precision',     desc: 'Mat alüminyum & sinyal turuncu',    canvasTheme: 'okul-lab',   swatch: 'linear-gradient(135deg,#E6E5E0 50%,#FF4F00 50%)' },
  { id: 4,  tier: 'theme',  cat: '1–4 · Modern Minimal & Bilimsel Stüdyo',   name: 'Paper & Ink',         desc: 'Fildişi kâğıt, lacivert, serif',    canvasTheme: 'sepia',      swatch: 'linear-gradient(135deg,#FAF6ED 50%,#1B2A4A 50%)' },

  { id: 5,  tier: 'theme',  cat: '5–8 · Tam Ekran Sahne & Yüzen Araçlar',    name: 'Figma Canvas',        desc: '%95 tuval, yüzen cam adacıklar',    canvasTheme: 'okul-lab',   swatch: 'linear-gradient(135deg,#FFFFFF 50%,#4F46E5 50%)' },
  { id: 6,  tier: 'theme',  cat: '5–8 · Tam Ekran Sahne & Yüzen Araçlar',    name: 'Cinema HUD',          desc: 'Karanlık sahne, alt cam kapsül',    canvasTheme: 'midnight',   swatch: 'linear-gradient(135deg,#070A10 50%,#38BDF8 50%)' },
  { id: 7,  tier: 'theme',  cat: '5–8 · Tam Ekran Sahne & Yüzen Araçlar',    name: 'Command Deck',        desc: 'Görev merkezi, neon telemetri',     canvasTheme: 'midnight',   swatch: 'linear-gradient(135deg,#071020 50%,#4ADE80 50%)' },
  { id: 8,  tier: 'theme',  cat: '5–8 · Tam Ekran Sahne & Yüzen Araçlar',    name: 'Zen Focus',           desc: 'Sakin tuval, köşe ayar kartı',      canvasTheme: 'okul-lab',   swatch: 'linear-gradient(135deg,#FAFAFA 50%,#0D9488 50%)' },

  { id: 9,  tier: 'theme',  cat: '9–12 · Eğitim, Sınıf & Modüler Kartlar',   name: 'PhET Next-Gen',       desc: 'Pastel kartlar, iri sürgüler',      canvasTheme: 'okul-lab',   swatch: 'linear-gradient(135deg,#F6F9FF 50%,#2563EB 50%)' },
  { id: 10, tier: 'theme',  cat: '9–12 · Eğitim, Sınıf & Modüler Kartlar',   name: 'Chalkboard Studio',   desc: 'Yeşil kara tahta & ahşap şerit',    canvasTheme: 'chalkboard', swatch: 'linear-gradient(135deg,#162B22 50%,#FDE047 50%)' },
  { id: 11, tier: 'theme',  cat: '9–12 · Eğitim, Sınıf & Modüler Kartlar',   name: 'Blueprint CAD',       desc: 'Mavi kopya & teknik ızgara',        canvasTheme: 'blueprint',  swatch: 'linear-gradient(135deg,#0B2242 50%,#38BDF8 50%)' },
  { id: 12, tier: 'theme',  cat: '9–12 · Eğitim, Sınıf & Modüler Kartlar',   name: 'Playful Bento',       desc: 'Modüler Bento kart ızgarası',       canvasTheme: 'okul-lab',   swatch: 'linear-gradient(135deg,#E8ECF2 50%,#6366F1 50%)' },

  { id: 13, tier: 'theme',  cat: '13–16 · Veri Odaklı & Mühendislik Tezgâhı', name: 'Desmos Split',       desc: '50/50 ekran, büyük canlı grafik',   canvasTheme: 'okul-lab',   swatch: 'linear-gradient(135deg,#FFFFFF 50%,#2F72DC 50%)' },
  { id: 14, tier: 'theme',  cat: '13–16 · Veri Odaklı & Mühendislik Tezgâhı', name: 'Oscilloscope Bench', desc: 'Cihaz paneli, fosfor yeşili LED',   canvasTheme: 'midnight',   swatch: 'linear-gradient(135deg,#161A1D 50%,#39FF88 50%)' },
  { id: 15, tier: 'theme',  cat: '13–16 · Veri Odaklı & Mühendislik Tezgâhı', name: 'Notebook Lab',       desc: 'Deney föyü & defter kenarı',        canvasTheme: 'okul-lab',   swatch: 'linear-gradient(135deg,#FDFDFB 50%,#DC2626 50%)' },
  { id: 16, tier: 'theme',  cat: '13–16 · Veri Odaklı & Mühendislik Tezgâhı', name: 'Ribbon Studio',      desc: 'Üst araç şeridi, geniş sahne',      canvasTheme: 'okul-lab',   swatch: 'linear-gradient(135deg,#F3F4F6 50%,#1D4ED8 50%)' },

  { id: 17, tier: 'theme',  cat: '17–20 · Fütüristik, Dokunmatik & Editoryal', name: 'Glassmorphism Aurora', desc: 'Aurora gece mavisi buzlu cam',   canvasTheme: 'midnight',   swatch: 'linear-gradient(135deg,#0C162D 50%,#A78BFA 50%)' },
  { id: 18, tier: 'theme',  cat: '17–20 · Fütüristik, Dokunmatik & Editoryal', name: 'Smartboard Touch',   desc: 'Akıllı tahta iri düğmeler',        canvasTheme: 'projector',  swatch: 'linear-gradient(135deg,#FFFFFF 50%,#0F766E 50%)' },
  { id: 19, tier: 'theme',  cat: '17–20 · Fütüristik, Dokunmatik & Editoryal', name: 'Warm Clay Soft UI',  desc: 'Sıcak kil tonu 3B yumuşak UI',     canvasTheme: 'sepia',      swatch: 'linear-gradient(135deg,#EDE8DF 50%,#C25934 50%)' },
  { id: 20, tier: 'theme',  cat: '17–20 · Fütüristik, Dokunmatik & Editoryal', name: 'Editorial Science',  desc: 'Siyah-beyaz-zümrüt dergi dili',    canvasTheme: 'okul-lab',   swatch: 'linear-gradient(135deg,#111111 50%,#059669 50%)' },

  // 21–40: Tam Yerleşim & Mimari Dönüşümler
  { id: 21, tier: 'layout', cat: '21–24 · Sol Panel & Ters Simetri',          name: 'Left Workbench',      desc: 'Kontroller SOLDA, araçlar SAĞDA',       canvasTheme: 'okul-lab',   swatch: 'linear-gradient(90deg,#0E7490 42%,#FBF9F5 42%)' },
  { id: 22, tier: 'layout', cat: '21–24 · Sol Panel & Ters Simetri',          name: 'Left Dark Studio',    desc: 'Sol panel, üst yatay araç, sağ alt KPI', canvasTheme: 'midnight',  swatch: 'linear-gradient(90deg,#7C3AED 42%,#111118 42%)' },
  { id: 23, tier: 'layout', cat: '21–24 · Sol Panel & Ters Simetri',          name: 'Dual-Rail Cockpit',   desc: 'Sol dikey KPI, üst araç, sağ panel',    canvasTheme: 'midnight',   swatch: 'linear-gradient(90deg,#F59E0B 30%,#091324 30%)' },
  { id: 24, tier: 'layout', cat: '21–24 · Sol Panel & Ters Simetri',          name: 'Left Wide + Top Play', desc: 'Sol geniş grafik, üst oynatma, alt KPI', canvasTheme: 'okul-lab', swatch: 'linear-gradient(90deg,#047857 42%,#F6F5F0 42%)' },

  { id: 25, tier: 'layout', cat: '25–28 · Alt Tezgâh & Yatay Laboratuvar',    name: 'Bottom Lab Bench',    desc: 'Sağ panel yok! Altta yatay tezgâh',     canvasTheme: 'okul-lab',   swatch: 'linear-gradient(180deg,#FFFFFF 55%,#2563EB 55%)' },
  { id: 26, tier: 'layout', cat: '25–28 · Alt Tezgâh & Yatay Laboratuvar',    name: 'Dark DAW Console',    desc: 'Karanlık alt mikser & 3 sütun sürgü',   canvasTheme: 'midnight',   swatch: 'linear-gradient(180deg,#13161B 55%,#F97316 55%)' },
  { id: 27, tier: 'layout', cat: '25–28 · Alt Tezgâh & Yatay Laboratuvar',    name: 'Projector Bottom',    desc: 'Üst yatay araç, sağ üst KPI, alt panel', canvasTheme: 'projector', swatch: 'linear-gradient(180deg,#EFF6FF 55%,#1D4ED8 55%)' },
  { id: 28, tier: 'layout', cat: '25–28 · Alt Tezgâh & Yatay Laboratuvar',    name: 'Retro Lab Deck',      desc: 'Analog alt konsol, sol üst kadranlar',  canvasTheme: 'sepia',      swatch: 'linear-gradient(180deg,#EFECE3 55%,#D9480F 55%)' },

  { id: 29, tier: 'layout', cat: '29–32 · Yüzen Adacıklar & Spatial Dock',    name: 'macOS Spatial Dock',  desc: 'Üst cam ada, alt Dock, sol KPI kartı',  canvasTheme: 'okul-lab',   swatch: 'linear-gradient(135deg,#FFFFFF 50%,#007AFF 50%)' },
  { id: 30, tier: 'layout', cat: '29–32 · Yüzen Adacıklar & Spatial Dock',    name: 'Midnight Glass Pods', desc: 'Ayrı gece-cam podlar, üst yatay araç',  canvasTheme: 'midnight',   swatch: 'linear-gradient(135deg,#060B18 50%,#38BDF8 50%)' },
  { id: 31, tier: 'layout', cat: '29–32 · Yüzen Adacıklar & Spatial Dock',    name: 'Floating Left Card',  desc: 'Sol yüzen adaçayı kart, sağ araç hapı', canvasTheme: 'okul-lab',   swatch: 'linear-gradient(135deg,#F2FBF7 50%,#059669 50%)' },
  { id: 32, tier: 'layout', cat: '29–32 · Yüzen Adacıklar & Spatial Dock',    name: 'Corner HUD Minimal',  desc: '4 köşe mini kart, alt-sol yatay araç',  canvasTheme: 'okul-lab',   swatch: 'linear-gradient(135deg,#FFF1F2 50%,#F43F5E 50%)' },

  { id: 33, tier: 'layout', cat: '33–36 · Ters Barlar & Görev Çubuğu',        name: 'Bottom OS Taskbar',   desc: 'Ana bar EN ALTTA, oynatma EN ÜSTTE!',   canvasTheme: 'midnight',   swatch: 'linear-gradient(180deg,#38BDF8 35%,#0F172A 35%)' },
  { id: 34, tier: 'layout', cat: '33–36 · Ters Barlar & Görev Çubuğu',        name: 'Inverted Top-Play',   desc: 'Üstte oynatma, en altta ölçüm şeridi',  canvasTheme: 'okul-lab',   swatch: 'linear-gradient(180deg,#6D28D9 35%,#FAF9FF 35%)' },
  { id: 35, tier: 'layout', cat: '33–36 · Ters Barlar & Görev Çubuğu',        name: 'Top Tool Ribbon',     desc: 'Üst yatay araç şeridi, sol alt KPI',    canvasTheme: 'okul-lab',   swatch: 'linear-gradient(180deg,#3F6212 35%,#F5F5F4 35%)' },
  { id: 36, tier: 'layout', cat: '33–36 · Ters Barlar & Görev Çubuğu',        name: '2-Column Palette',    desc: 'Photoshop 2 sütun araç paleti, kömür',  canvasTheme: 'midnight',   swatch: 'linear-gradient(90deg,#3B82F6 35%,#1E1E1E 35%)' },

  { id: 37, tier: 'layout', cat: '37–40 · Editoryal, Brutalist & Tiyatro',    name: 'Swiss Poster Grid',   desc: '0px köşe, 2px siyah ızgara, sol KPI',   canvasTheme: 'okul-lab',   swatch: 'linear-gradient(135deg,#FFFFFF 50%,#E11D48 50%)' },
  { id: 38, tier: 'layout', cat: '37–40 · Editoryal, Brutalist & Tiyatro',    name: 'Brutalist Neo-Lab',   desc: 'Hardal sarı, sert gölge, sol yüzen',    canvasTheme: 'okul-lab',   swatch: 'linear-gradient(135deg,#FEF08A 50%,#111111 50%)' },
  { id: 39, tier: 'layout', cat: '37–40 · Editoryal, Brutalist & Tiyatro',    name: 'Academic Split 45/55', desc: 'Geniş 2 sütunlu föy + alt yatay araç', canvasTheme: 'sepia',      swatch: 'linear-gradient(90deg,#FBF8F3 55%,#881337 55%)' },
  { id: 40, tier: 'layout', cat: '37–40 · Editoryal, Brutalist & Tiyatro',    name: 'Ultra-Wide Theater',  desc: 'Siyah sahne, sol üst KPI, sağ alt kart', canvasTheme: 'midnight',  swatch: 'linear-gradient(135deg,#06080D 50%,#F59E0B 50%)' }
];

export function initDesignPreview20({ getCurrentThemePref, applyPreviewTheme, onLayoutChange } = {}) {
  if (typeof document === 'undefined') return null;
  if (document.getElementById('dp20Dock')) return null;

  let activeId = 0;
  let activeFilter = 'layout'; // Yeni 21–40 tam yerleşim tasarımlarını öne çıkar
  let savedOriginalTheme = null;

  const dock = document.createElement('div');
  dock.id = 'dp20Dock';
  dock.setAttribute('aria-label', 'Canlı Tasarım Önizleyici');

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.id = 'dp20ToggleBtn';
  toggleBtn.className = 'dp20-pill';
  toggleBtn.setAttribute('aria-expanded', 'false');
  toggleBtn.title = '40 Sayfa Tasarımını Canlı Dene';
  toggleBtn.innerHTML = '<span>Tasarım Önizle</span><span class="dp20-pill-badge" id="dp20Badge">0/40</span>';

  const panel = document.createElement('section');
  panel.id = 'dp20Panel';
  panel.className = 'dp20-panel';
  panel.hidden = true;
  panel.setAttribute('aria-label', '40 Tasarım Konsepti Seçici');

  panel.innerHTML = `
    <div class="dp20-head">
      <div class="dp20-head-info">
        <span class="dp20-head-title" id="dp20ActiveName">Mevcut Tasarım (Varsayılan)</span>
        <span class="dp20-head-sub" id="dp20ActiveDesc">21–40 arası tam yerleşim + renk dönüşümlerini dene</span>
      </div>
      <div class="dp20-nav">
        <button type="button" class="dp20-btn" id="dp20Prev" title="Önceki Tasarım (Alt+←)">◀</button>
        <button type="button" class="dp20-btn" id="dp20Next" title="Sonraki Tasarım (Alt+→)">▶</button>
        <button type="button" class="dp20-btn is-reset" id="dp20Reset" title="Mevcut varsayılan tasarıma dön">Mevcut</button>
        <button type="button" class="dp20-btn" id="dp20Close" aria-label="Kapat">✕</button>
      </div>
    </div>
    <div class="dp20-tabs" role="tablist" aria-label="Tasarım grupları">
      <button type="button" class="dp20-tab active" data-dp-filter="layout" aria-selected="true">21–40 Tam Yerleşim (Yeni)</button>
      <button type="button" class="dp20-tab" data-dp-filter="theme" aria-selected="false">1–20 Temalar</button>
      <button type="button" class="dp20-tab" data-dp-filter="all" aria-selected="false">Tümü (40)</button>
    </div>
    <div class="dp20-grid-wrap" id="dp20GridWrap"></div>
  `;

  const gridWrap = panel.querySelector('#dp20GridWrap');

  function renderGrid() {
    gridWrap.innerHTML = '';
    const filtered = activeFilter === 'all'
      ? DESIGN_CONCEPTS
      : DESIGN_CONCEPTS.filter((c) => c.tier === activeFilter);

    const groups = new Map();
    for (const item of filtered) {
      if (!groups.has(item.cat)) groups.set(item.cat, []);
      groups.get(item.cat).push(item);
    }

    for (const [catName, items] of groups.entries()) {
      const sec = document.createElement('div');
      const h = document.createElement('div');
      h.className = 'dp20-cat-title';
      h.textContent = catName;
      const grid = document.createElement('div');
      grid.className = 'dp20-grid';
      for (const item of items) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `dp20-card${item.id === activeId ? ' active' : ''}`;
        card.dataset.dpId = String(item.id);
        card.setAttribute('aria-pressed', String(item.id === activeId));
        card.innerHTML = `
          <span class="dp20-swatch" style="background:${item.swatch}" aria-hidden="true"></span>
          <span class="dp20-card-txt">
            <span class="dp20-card-name">${item.id}. ${item.name}</span>
            <span class="dp20-card-desc">${item.desc}</span>
          </span>
        `;
        card.addEventListener('click', () => setConcept(item.id));
        grid.appendChild(card);
      }
      sec.append(h, grid);
      gridWrap.appendChild(sec);
    }
  }

  renderGrid();

  dock.append(toggleBtn, panel);
  document.body.appendChild(dock);

  const badgeEl = toggleBtn.querySelector('#dp20Badge');
  const nameEl = panel.querySelector('#dp20ActiveName');
  const descEl = panel.querySelector('#dp20ActiveDesc');

  function setConcept(id, persist = true) {
    const nextId = Number(id) || 0;
    if (nextId > 0 && activeId === 0 && savedOriginalTheme === null) {
      savedOriginalTheme = typeof getCurrentThemePref === 'function' ? getCurrentThemePref() : 'okul-lab';
    }
    activeId = nextId;

    if (activeId >= 1 && activeId <= DESIGN_CONCEPTS.length) {
      const item = DESIGN_CONCEPTS[activeId - 1];
      document.documentElement.setAttribute('data-design-preview', String(activeId));
      if (typeof applyPreviewTheme === 'function') {
        applyPreviewTheme(item.canvasTheme);
      }
      badgeEl.textContent = `${activeId}/40`;
      toggleBtn.classList.add('is-active');
      nameEl.textContent = `#${item.id} · ${item.name}`;
      descEl.textContent = item.desc;
    } else {
      activeId = 0;
      document.documentElement.removeAttribute('data-design-preview');
      if (savedOriginalTheme !== null && typeof applyPreviewTheme === 'function') {
        applyPreviewTheme(savedOriginalTheme);
        savedOriginalTheme = null;
      }
      badgeEl.textContent = '0/40';
      toggleBtn.classList.remove('is-active');
      nameEl.textContent = 'Mevcut Tasarım (Varsayılan)';
      descEl.textContent = '21–40 arası tam yerleşim + renk dönüşümlerini dene';
    }

    panel.querySelectorAll('.dp20-card').forEach((card) => {
      const isCur = Number(card.dataset.dpId) === activeId;
      card.classList.toggle('active', isCur);
      card.setAttribute('aria-pressed', String(isCur));
    });

    if (persist) {
      try {
        if (activeId > 0) sessionStorage.setItem(STORAGE_KEY, String(activeId));
        else sessionStorage.removeItem(STORAGE_KEY);
      } catch (_) {}
    }

    if (typeof onLayoutChange === 'function') {
      requestAnimationFrame(() => onLayoutChange());
    }
  }

  panel.querySelectorAll('.dp20-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeFilter = tab.dataset.dpFilter || 'layout';
      panel.querySelectorAll('.dp20-tab').forEach((t) => {
        const on = t === tab;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', String(on));
      });
      renderGrid();
    });
  });

  toggleBtn.addEventListener('click', () => {
    const open = panel.hidden;
    panel.hidden = !open;
    toggleBtn.setAttribute('aria-expanded', String(open));
  });

  panel.querySelector('#dp20Close').addEventListener('click', () => {
    panel.hidden = true;
    toggleBtn.setAttribute('aria-expanded', 'false');
  });

  panel.querySelector('#dp20Reset').addEventListener('click', () => setConcept(0));
  panel.querySelector('#dp20Prev').addEventListener('click', () => {
    const next = activeId <= 1 ? DESIGN_CONCEPTS.length : activeId - 1;
    setConcept(next);
  });
  panel.querySelector('#dp20Next').addEventListener('click', () => {
    const next = activeId >= DESIGN_CONCEPTS.length ? 1 : activeId + 1;
    setConcept(next);
  });

  document.addEventListener('keydown', (e) => {
    if (!e.altKey || panel.hidden) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = activeId >= DESIGN_CONCEPTS.length ? 1 : activeId + 1;
      setConcept(next);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = activeId <= 1 ? DESIGN_CONCEPTS.length : activeId - 1;
      setConcept(next);
    }
  });

  try {
    const saved = Number(sessionStorage.getItem(STORAGE_KEY) || 0);
    if (saved >= 1 && saved <= DESIGN_CONCEPTS.length) {
      setConcept(saved, false);
    }
  } catch (_) {}

  return { setConcept, getActiveId: () => activeId };
}
