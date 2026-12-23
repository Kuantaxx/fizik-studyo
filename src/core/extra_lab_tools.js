import { AUDIO_PACK_MB } from './recorded_lessons.js';
/**
 * TYMM Sanal Fizik Laboratuarı — Features 4, 5, 6 Module:
 *  4. Opt-in Hızlı Birim Çevirici ve Boyut Analizi Çekmecesi
 *  5. ARIA Erişilebilirlik Duyuru Kanalı
 *  6. PWA Çevrimdışı Paket Kaydı + Akıllı Tahta Yerel Sınıf Paketi (.json) Dışa/İçe Aktarım
 */
import { formatMathHTML } from './canvas2d.js';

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

export function initUnitConverterDrawer(getActiveSim, { openDialog, closeDialog } = {}) {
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
    const unitLabel = tKey === 'ms' ? 'm/s' : tKey === 'kmh' ? 'km/sa' : tKey === 'rads' ? 'rad/s' : tKey === 'cFrac' ? 'c' : tKey;
    const resStr = Number.isFinite(out) ? `${fmtSci(out)} ${unitLabel}` : '—';
    outRes.innerHTML = formatMathHTML(resStr);
    dimInfo.innerHTML = formatMathHTML(`Boyut Analizi: ${cat.dim}  •  SI Tanımı: ${cat.si}`);
    const sim = typeof getActiveSim === 'function' ? getActiveSim() : null;
    if (sim && activeSimInfo) {
      const units = (sim.controls || []).map((c) => c.unit).filter(Boolean);
      activeSimInfo.innerHTML = units.length
        ? formatMathHTML(`${sim.code} parametre birimleri: ${[...new Set(units)].join(', ')}`)
        : formatMathHTML(`${sim.code}: Boyutsuz / kategorik deney parametreleri`);
    }
  };

  populateCats();
  populateUnits();

  let unitOpener = null;
  const closeUnitModal = () => {
    if (typeof closeDialog === 'function') {
      closeDialog(modal);
    } else {
      modal.classList.add('hidden');
      if (unitOpener?.isConnected) unitOpener.focus({ preventScroll: true });
    }
    unitOpener = null;
  };
  btnOpen.addEventListener('click', () => {
    compute();
    const preferredFocus = btnClose || modal.querySelector('input, select, button');
    if (typeof openDialog === 'function') {
      openDialog(modal, preferredFocus);
    } else {
      unitOpener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      modal.classList.remove('hidden');
      preferredFocus?.focus?.({ preventScroll: true });
    }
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

  const packs = new Map();
  let mediaBusy = false;
  function refreshMedia(download) {
    const worker = navigator.serviceWorker?.controller;
    if (!worker || !pill || mediaBusy || typeof MessageChannel === 'undefined') return;
    const channel = new MessageChannel();
    const finish = (failed) => {
      clearTimeout(timer);
      channel.port1.close();
      mediaBusy = false;
      for (const button of packs.values()) {
        button.disabled = button.dataset.ready === 'true' || navigator.onLine === false;
      }
      if (download) showToast?.(failed ? 'İndirme tamamlanamadı. Bağlantıyı ve boş alanı kontrol edin.' : 'Çevrimdışı içerik hazır.');
    };
    mediaBusy = true;
    let timer = setTimeout(() => finish(true), 30000);
    channel.port1.onmessage = ({ data }) => {
      if (data.done || data.error) return finish(data.error);
      clearTimeout(timer);
      timer = setTimeout(() => finish(true), 30000);
      const { id, ready, total } = data;
      const title = id === 'campus' ? 'Kampüs görselleri ve modelleri' : 'Ses kayıtları';
      if (!packs.has(id)) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'tb-install-btn';
        button.addEventListener('click', event => {
          event.stopPropagation();
          refreshMedia(id);
        });
        pill.before(button);
        packs.set(id, button);
      }
      const button = packs.get(id);
      const complete = ready === total;
      const action = complete ? 'hazır' : download === id ? 'indiriliyor' : 'indir';
      button.dataset.ready = String(complete);
      button.disabled = true;
      button.textContent = `${id === 'campus' ? 'Kampüs' : 'Sesler'} · ${action} (${ready}/${total})`;
      button.title = `${title} · ${id === 'campus' ? '35' : AUDIO_PACK_MB} MB'a kadar`;
      button.setAttribute('aria-label', button.title + ' · ' + button.textContent);
    };
    worker.postMessage({ type: 'offline-media', download }, [channel.port2]);
  }
  pill?.closest('details')?.addEventListener('toggle', event => {
    if (event.target.open && offlineReady) refreshMedia();
  });

  const syncNetwork = () => {
    if (!pill) return;
    const online = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
    pill.hidden = online && !offlineReady;
    pill.textContent = online ? 'Deneyler çevrimdışı hazır' : (offlineReady ? 'Çevrimdışı mod' : 'Bağlantı yok');
    pill.classList.toggle('is-offline', !online);
    if (offlineReady) refreshMedia();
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
            showToast?.('TYMM Sanal Fizik Laboratuarı cihaza kuruluyor');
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
      showToast?.('TYMM Sanal Fizik Laboratuarı kuruldu.');
    });

    if ('serviceWorker' in navigator && window.isSecureContext && window.location?.protocol?.startsWith('http')) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      let updatePromptShown = false;
      const showUpdateBanner = () => {
        if (updatePromptShown || typeof document === 'undefined' || !document.body) return;
        updatePromptShown = true;
        if (document.getElementById('swUpdateBanner')) return;
        const bar = document.createElement('div');
        bar.id = 'swUpdateBanner';
        bar.setAttribute('role', 'status');
        bar.setAttribute('aria-live', 'polite');
        Object.assign(bar.style, {
          position: 'fixed',
          left: '50%',
          bottom: '18px',
          transform: 'translateX(-50%)',
          zIndex: '9999',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '10px 14px',
          borderRadius: '999px',
          background: 'rgba(15, 23, 42, 0.94)',
          color: '#f8fafc',
          border: '1px solid rgba(148, 163, 184, 0.35)',
          boxShadow: '0 10px 30px rgba(2, 6, 23, 0.4)',
          fontFamily: 'inherit',
          fontSize: '13px',
          fontWeight: '500'
        });
        const label = document.createElement('span');
        label.textContent = 'Yeni sürüm hazır.';
        const reloadBtn = document.createElement('button');
        reloadBtn.type = 'button';
        reloadBtn.textContent = 'Yenile';
        Object.assign(reloadBtn.style, {
          border: '0',
          borderRadius: '999px',
          padding: '5px 12px',
          background: '#38bdf8',
          color: '#0f172a',
          fontWeight: '700',
          fontSize: '12px',
          cursor: 'pointer'
        });
        reloadBtn.addEventListener('click', () => {
          reloadBtn.disabled = true;
          reloadBtn.textContent = 'Yenileniyor…';
          window.location.reload();
        });
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.setAttribute('aria-label', 'Bildirimi kapat');
        closeBtn.textContent = '✕';
        Object.assign(closeBtn.style, {
          border: '0',
          background: 'transparent',
          color: '#cbd5e1',
          fontSize: '14px',
          lineHeight: '1',
          padding: '2px 4px',
          cursor: 'pointer'
        });
        closeBtn.addEventListener('click', () => bar.remove());
        bar.append(label, reloadBtn, closeBtn);
        document.body.appendChild(bar);
      };
      const watchInstalling = (worker) => {
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && hadController) showUpdateBanner();
        });
      };
      const checkController = () => {
        offlineReady = Boolean(navigator.serviceWorker.controller);
        syncNetwork();
      };
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        checkController();
        if (hadController) showUpdateBanner();
      });
      checkController();
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          if (reg.waiting && hadController) showUpdateBanner();
          if (reg.installing) watchInstalling(reg.installing);
          reg.addEventListener('updatefound', () => watchInstalling(reg.installing));
        })
        .catch((error) => console.warn('Çevrimdışı önbellek etkinleştirilemedi:', error));
    }
  }
}

export function exportLessonPackageJSON(codes, activeSimCode, simState) {
  const payload = {
    app: 'TYMM Sanal Fizik Laboratuarı',
    version: '9.46.191',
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
