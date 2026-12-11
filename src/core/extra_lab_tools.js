/**
 * TYMM Fizik Stüdyo — Features 4, 5, 6 Module:
 *  4. Opt-in Hızlı Birim Çevirici ve Boyut Analizi Çekmecesi
 *  5. ARIA Erişilebilirlik Duyuru Kanalı
 *  6. PWA Çevrimdışı Paket Kaydı + Akıllı Tahta Yerel Sınıf Paketi (.json) Dışa/İçe Aktarım
 */

// ── Feature 5: ARIA Live Announcer ──
let _a11yTimer = null;
export function announceA11y(text) {
  const region = document.getElementById('a11yLiveRegion');
  if (!region || !text) return;
  region.textContent = '';
  clearTimeout(_a11yTimer);
  _a11yTimer = setTimeout(() => {
    region.textContent = String(text);
  }, 40);
}

// ── Feature 4: Opt-In SI Unit Converter & Dimensional Analysis Drawer ──
const UNIT_CATEGORIES = {
  energy: {
    label: 'Enerji',
    units: {
      J: { name: 'Joule (J)', factor: 1 },
      kJ: { name: 'Kilojoule (kJ)', factor: 1e3 },
      eV: { name: 'Elektronvolt (eV)', factor: 1.602176634e-19 },
      kWh: { name: 'Kilovatsaat (kWh)', factor: 3.6e6 },
      cal: { name: 'Kalori (cal)', factor: 4.184 }
    },
    dim: '[M¹ · L² · T⁻²]',
    si: '1 J = 1 kg·m²/s²'
  },
  pressure: {
    label: 'Basınç',
    units: {
      Pa: { name: 'Pascal (Pa)', factor: 1 },
      kPa: { name: 'Kilopascal (kPa)', factor: 1e3 },
      atm: { name: 'Atmosfer (atm)', factor: 101325 },
      mmHg: { name: 'Milimetre Cıva (mmHg)', factor: 133.3223874 },
      bar: { name: 'Bar', factor: 1e5 }
    },
    dim: '[M¹ · L⁻¹ · T⁻²]',
    si: '1 Pa = 1 kg/(m·s²)'
  },
  speed: {
    label: 'Hız / Sürat',
    units: {
      ms: { name: 'm/s', factor: 1 },
      kmh: { name: 'km/sa', factor: 1 / 3.6 },
      cFrac: { name: 'Işık Hızı (c)', factor: 299792458 }
    },
    dim: '[L¹ · T⁻¹]',
    si: '1 m/s = 3,6 km/sa'
  },
  temp: {
    label: 'Sıcaklık',
    units: {
      C: { name: 'Santigrat (°C)', isTemp: true },
      K: { name: 'Kelvin (K)', isTemp: true },
      F: { name: 'Fahrenhayt (°F)', isTemp: true }
    },
    dim: '[Θ¹]',
    si: 'T(K) = T(°C) + 273,15'
  },
  wave: {
    label: 'Frekans / Açısal Hız',
    units: {
      Hz: { name: 'Hertz (Hz / dev/s)', factor: 1 },
      rads: { name: 'rad/s', factor: 1 / (2 * Math.PI) },
      rpm: { name: 'Devir/Dakika (rpm)', factor: 1 / 60 }
    },
    dim: '[T⁻¹]',
    si: 'ω = 2π·f'
  },
  elec: {
    label: 'Elektrik & Manyetizma',
    units: {
      V: { name: 'Volt (V)', factor: 1 },
      mV: { name: 'Milivolt (mV)', factor: 1e-3 },
      kV: { name: 'Kilovolt (kV)', factor: 1e3 }
    },
    dim: '[M¹ · L² · T⁻³ · I⁻¹]',
    si: '1 V = 1 J/C = 1 kg·m²/(A·s³)'
  }
};

function convertTemp(val, from, to) {
  let c = val;
  if (from === 'K') c = val - 273.15;
  else if (from === 'F') c = (val - 32) * (5 / 9);
  if (to === 'K') return c + 273.15;
  if (to === 'F') return c * (9 / 5) + 32;
  return c;
}

function fmtSci(n) {
  if (!Number.isFinite(n)) return '—';
  const a = Math.abs(n);
  if (a === 0) return '0';
  if (a >= 1e-3 && a < 1e6) return Number(n.toPrecision(6)).toString();
  return n.toExponential(4);
}

export function initUnitConverterDrawer(getActiveSim) {
  const btnOpen = document.getElementById('btnOpenUnitTool');
  const modal = document.getElementById('unitToolModal');
  const btnClose = document.getElementById('btnCloseUnitTool');
  const catSel = document.getElementById('unitCatSelect');
  const fromSel = document.getElementById('unitFromSelect');
  const toSel = document.getElementById('unitToSelect');
  const inpVal = document.getElementById('unitInputVal');
  const outRes = document.getElementById('unitResultText');
  const dimInfo = document.getElementById('unitDimInfo');
  const activeSimInfo = document.getElementById('unitActiveSimDim');
  if (!btnOpen || !modal) return;

  const populateCats = () => {
    catSel.innerHTML = Object.entries(UNIT_CATEGORIES)
      .map(([k, v]) => `<option value="${k}">${v.label}</option>`)
      .join('');
  };

  const populateUnits = () => {
    const cat = UNIT_CATEGORIES[catSel.value] || UNIT_CATEGORIES.energy;
    const opts = Object.entries(cat.units)
      .map(([k, u]) => `<option value="${k}">${u.name}</option>`)
      .join('');
    fromSel.innerHTML = opts;
    toSel.innerHTML = opts;
    if (toSel.options.length > 1) toSel.selectedIndex = 1;
    compute();
  };

  const compute = () => {
    const cat = UNIT_CATEGORIES[catSel.value] || UNIT_CATEGORIES.energy;
    const v = parseFloat(inpVal.value);
    const fKey = fromSel.value;
    const tKey = toSel.value;
    let out = NaN;
    if (Number.isFinite(v)) {
      if (catSel.value === 'temp') {
        out = convertTemp(v, fKey, tKey);
      } else {
        const base = v * (cat.units[fKey]?.factor || 1);
        out = base / (cat.units[tKey]?.factor || 1);
      }
    }
    const resStr = Number.isFinite(out) ? `${fmtSci(out)} ${tKey === 'ms' ? 'm/s' : tKey === 'kmh' ? 'km/sa' : tKey === 'rads' ? 'rad/s' : tKey}` : '—';
    outRes.textContent = resStr;
    dimInfo.textContent = `Boyut Analizi: ${cat.dim}  •  SI Tanımı: ${cat.si}`;
    const sim = typeof getActiveSim === 'function' ? getActiveSim() : null;
    if (sim && activeSimInfo) {
      const units = (sim.controls || []).map((c) => c.unit).filter(Boolean);
      activeSimInfo.textContent = units.length
        ? `${sim.code} parametre birimleri: ${[...new Set(units)].join(', ')}`
        : `${sim.code}: Boyutsuz / kategorik deney parametreleri`;
    }
  };

  populateCats();
  populateUnits();

  let unitOpener = null;
  const closeUnitModal = () => {
    modal.classList.add('hidden');
    if (unitOpener?.isConnected) unitOpener.focus({ preventScroll: true });
    unitOpener = null;
  };
  btnOpen.addEventListener('click', () => {
    unitOpener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    modal.classList.remove('hidden');
    compute();
    (btnClose || modal.querySelector('input, select, button'))?.focus?.({ preventScroll: true });
  });
  btnClose?.addEventListener('click', closeUnitModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeUnitModal();
  });
  catSel?.addEventListener('change', populateUnits);
  fromSel?.addEventListener('change', compute);
  toSel?.addEventListener('change', compute);
  inpVal?.addEventListener('input', compute);
}

// ── Feature 6: PWA Offline Service Worker, Install Prompt & Offline Badge ──
export function initOfflinePwaSupport(showToast) {
  const pill = document.getElementById('offlineStatusPill');
  const btnInstall = document.getElementById('btnInstallPwa');
  let deferredInstallPrompt = null;
  let offlineReady = false;

  const syncNetwork = () => {
    if (!pill) return;
    const online = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
    pill.hidden = online && !offlineReady;
    pill.textContent = online ? 'Çevrimdışı hazır' : (offlineReady ? 'Çevrimdışı mod' : 'Bağlantı yok');
    pill.classList.toggle('is-offline', !online);
  };
  syncNetwork();

  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
      syncNetwork();
      showToast?.('Ağ bağlantısı geri geldi');
    });
    window.addEventListener('offline', () => {
      syncNetwork();
      showToast?.(offlineReady ? 'Yerel önbellek kullanılıyor' : 'Ağ bağlantısı kesildi');
    });

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (btnInstall) {
        btnInstall.classList.remove('hidden');
        btnInstall.style.display = '';
        btnInstall.removeAttribute('aria-hidden');
      }
    });

    if (btnInstall) {
      btnInstall.addEventListener('click', async () => {
        if (!deferredInstallPrompt) {
          showToast?.('Uygulama zaten kurulu veya tarayıcı kurulum istemi hazır değil');
          return;
        }
        try {
          deferredInstallPrompt.prompt();
          const choice = await deferredInstallPrompt.userChoice;
          if (choice?.outcome === 'accepted') {
            showToast?.('TYMM Fizik Laboratuvarı cihaza kuruluyor');
            btnInstall.classList.add('hidden');
          } else {
            showToast?.('Uygulama kurulumu iptal edildi');
          }
        } catch (_) {
          showToast?.('Kurulum penceresi açılamadı');
        } finally {
          deferredInstallPrompt = null;
        }
      });
    }

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      if (btnInstall) {
        btnInstall.classList.add('hidden');
      }
      showToast?.('TYMM Fizik Laboratuvarı kuruldu.');
    });

    if ('serviceWorker' in navigator && window.isSecureContext && window.location?.protocol?.startsWith('http')) {
      const checkController = () => {
        offlineReady = Boolean(navigator.serviceWorker.controller);
        syncNetwork();
      };
      navigator.serviceWorker.addEventListener('controllerchange', checkController);
      checkController();
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .catch((error) => console.warn('Çevrimdışı önbellek etkinleştirilemedi:', error));
    }
  }
}

export function exportLessonPackageJSON(codes, activeSimCode, simState) {
  const payload = {
    app: 'TYMM Fizik Laboratuvarı',
    version: '9.20.0',
    exportedAt: new Date().toISOString(),
    bookmarks: codes || [],
    activeSimCode: activeSimCode || null,
    activeState: simState ? Object.fromEntries(
      Object.entries(simState).filter(([, v]) => typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean')
    ) : null
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `fizik-studyo-ders-paketi-${activeSimCode || 'lab'}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
