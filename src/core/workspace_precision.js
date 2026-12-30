/* ============================================================================
 * TYMM Fizik — Hassas Ölçü Aleti (Precision Instrument) Workspace Controller
 * Non-destructively transforms the workspace into the Precision Instrument UX:
 * - Docks #ekinFizDock, "Sahne" trigger, and horizontal #stageZoomCapsule into footer.transport-bar
 * - Turns #stageToolRail into a labeled 2-column Precision Tray with live badge & keyboard focus
 * - Wraps #graphAnnotToolbar behind a compact "Çiz" toggle button
 * - Adds collapsible Live Graph toggle (expands Parameters to full right panel)
 * - Adds draggable right-inspector width splitter (260px–460px, keyboard + persisted)
 * - Adds measurement record pulse feedback & direct Data Table open on badge click
 * - Preserves 100% of existing DOM IDs, event listeners, and 8 classroom themes
 * ============================================================================ */
(function () {
  function parseTitle(rawTitle) {
    const clean = (rawTitle || '').trim();
    if (!clean) return { label: '', key: '' };
    const m = clean.match(/^(.*?)\s*\[([^\]]+)\]\s*$/);
    if (m) return { label: m[1].trim(), key: m[2].trim() };
    return { label: clean, key: '' };
  }

  function enhanceRailButtons(rail) {
    if (!rail || rail.dataset.precisionEnhanced === '1') return;
    rail.dataset.precisionEnhanced = '1';
    const buttons = rail.querySelectorAll('.rail-btn');
    buttons.forEach((btn) => {
      if (btn.querySelector('.pr-rail-lbl')) return;
      const { label, key } = parseTitle(btn.getAttribute('title') || btn.getAttribute('aria-label') || '');
      if (!label) return;
      const lbl = document.createElement('span');
      lbl.className = 'pr-rail-lbl';
      lbl.textContent = label;
      btn.appendChild(lbl);
      if (key) {
        const kbd = document.createElement('span');
        kbd.className = 'pr-rail-kbd';
        kbd.setAttribute('aria-hidden', 'true');
        kbd.setAttribute('translate', 'no');
        kbd.textContent = key;
        btn.appendChild(kbd);
      }
    });
  }

  function setupInspectorResizer(controlCard) {
    if (!controlCard || document.getElementById('precisionInspectorResizer')) return;
    const STORAGE_KEY = 'tymm_precision_inspector_w';
    const MIN_W = 260;
    const MAX_W = 460;
    const DEFAULT_W = 300;

    const applyWidth = (px, persist) => {
      const clamped = Math.round(Math.max(MIN_W, Math.min(MAX_W, px)));
      document.documentElement.style.setProperty('--inspector-w', clamped + 'px');
      resizer.setAttribute('aria-valuenow', String(clamped));
      if (persist) {
        try {
          localStorage.setItem(STORAGE_KEY, String(clamped));
        } catch (_) {}
      }
    };

    const resizer = document.createElement('div');
    resizer.id = 'precisionInspectorResizer';
    resizer.className = 'pr-inspector-resizer';
    resizer.setAttribute('role', 'separator');
    resizer.setAttribute('aria-orientation', 'vertical');
    resizer.setAttribute('aria-label', 'Sağ panel genişliğini ayarla');
    resizer.setAttribute('aria-valuemin', String(MIN_W));
    resizer.setAttribute('aria-valuemax', String(MAX_W));
    resizer.setAttribute('tabindex', '0');
    resizer.title = 'Panel genişliğini sürükleyerek ayarla (çift tıkla sıfırla)';
    controlCard.prepend(resizer);

    try {
      const saved = parseInt(localStorage.getItem(STORAGE_KEY) || '', 10);
      if (Number.isFinite(saved) && saved >= MIN_W && saved <= MAX_W && window.innerWidth > 900) {
        applyWidth(saved, false);
      } else {
        resizer.setAttribute('aria-valuenow', String(DEFAULT_W));
      }
    } catch (_) {
      resizer.setAttribute('aria-valuenow', String(DEFAULT_W));
    }

    let dragging = false;
    const onMove = (e) => {
      if (!dragging) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      applyWidth(window.innerWidth - clientX, false);
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      document.body.classList.remove('pr-resizing');
      const current = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--inspector-w'), 10);
      if (Number.isFinite(current)) applyWidth(current, true);
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    resizer.addEventListener('pointerdown', (e) => {
      if (window.innerWidth <= 900) return;
      e.preventDefault();
      dragging = true;
      document.body.classList.add('pr-resizing');
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });

    resizer.addEventListener('dblclick', () => {
      applyWidth(DEFAULT_W, true);
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    });

    resizer.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home') return;
      e.preventDefault();
      const current = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--inspector-w'), 10) || DEFAULT_W;
      const next = e.key === 'Home' ? DEFAULT_W : current + (e.key === 'ArrowLeft' ? 16 : -16);
      applyWidth(next, true);
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    });
  }

  function announceStatus(message) {
    if (!document.body || !message) return;
    let live = document.getElementById('precisionLiveStatus');
    if (!live) {
      live = document.createElement('div');
      live.id = 'precisionLiveStatus';
      live.className = 'pr-sr-live';
      live.setAttribute('role', 'status');
      live.setAttribute('aria-live', 'polite');
      live.setAttribute('aria-atomic', 'true');
      document.body.appendChild(live);
    }
    live.textContent = '';
    requestAnimationFrame(() => {
      live.textContent = message;
    });
  }

  function setupRecordFeedback() {
    const recordBtn = document.getElementById('btnRecordPoint');
    const badge = document.getElementById('recordCountBadge');
    if (!recordBtn) return;

    recordBtn.addEventListener('click', () => {
      recordBtn.classList.remove('is-recorded-pulse');
      void recordBtn.offsetWidth;
      recordBtn.classList.add('is-recorded-pulse');
      setTimeout(() => {
        const count = badge ? badge.textContent.trim() : '';
        if (count) announceStatus('Ölçüm kaydedildi, toplam ' + count + ' kayıt.');
      }, 40);
    });

    if (!document.getElementById('btnPrecisionDataTable')) {
      const tableBtn = document.createElement('button');
      tableBtn.type = 'button';
      tableBtn.id = 'btnPrecisionDataTable';
      tableBtn.className = 't-btn precision-table-btn';
      tableBtn.title = 'Defterim · Ölçümlerimi karşılaştır';
      tableBtn.setAttribute('aria-label', 'Defterim · Veri tablosunu aç');
      tableBtn.innerHTML =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="9" x2="9" y2="21"/>' +
        '</svg>';
      tableBtn.addEventListener('click', () => {
        const tblBtn = document.getElementById('btnOpenMeasurementTable');
        if (tblBtn) tblBtn.click();
      });
      recordBtn.insertAdjacentElement('afterend', tableBtn);
    }
  }

  function initPrecisionWorkspace() {
    if (!document.body) return;
    document.body.classList.add('precision-ui');

    const rail = document.getElementById('stageToolRail');
    const zoomCap = document.getElementById('stageZoomCapsule');
    const footer = document.querySelector('footer.transport-bar');
    const moreMenu = document.getElementById('experimentToolsMenu');
    const controlCard = document.getElementById('controlCard');

    if (rail) {
      enhanceRailButtons(rail);
    }

    if (rail && footer && !document.getElementById('btnPrecisionSahne')) {
      const rightCluster = document.createElement('div');
      rightCluster.id = 'precisionBottomRight';
      rightCluster.className = 'precision-bottom-right';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'btnPrecisionSahne';
      btn.className = 'precision-sahne-trigger';
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', 'stageToolRail');
      btn.title = 'Sahne katmanları ve ölçüm araçlarını aç / kapat';
      btn.innerHTML =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>' +
        '</svg>' +
        '<span>Sahne</span>' +
        '<span class="precision-sahne-count" id="precisionSahneCount">0</span>';

      rightCluster.appendChild(btn);

      if (moreMenu && moreMenu.parentElement === footer) {
        footer.insertBefore(rightCluster, moreMenu);
      } else {
        footer.appendChild(rightCluster);
      }

      const origZoomParent = zoomCap ? zoomCap.parentElement : null;
      const syncDesktopDocks = () => {
        const isDesktop = window.innerWidth > 900;
        if (zoomCap) {
          if (isDesktop && zoomCap.parentElement !== rightCluster) {
            rightCluster.appendChild(zoomCap);
          } else if (!isDesktop && origZoomParent && zoomCap.parentElement === rightCluster) {
            origZoomParent.appendChild(zoomCap);
          }
        }
        const ekinDock = document.getElementById('ekinFizDock');
        if (ekinDock) {
          if (isDesktop && ekinDock.parentElement !== rightCluster) {
            rightCluster.insertBefore(ekinDock, btn);
          } else if (!isDesktop && ekinDock.parentElement === rightCluster) {
            document.body.appendChild(ekinDock);
          }
        }
      };

      syncDesktopDocks();
      window.addEventListener('resize', () => requestAnimationFrame(syncDesktopDocks));
      window.addEventListener('load', syncDesktopDocks, { once: true });
      if (typeof ResizeObserver !== 'undefined') {
        const rootResizeObs = new ResizeObserver(() => requestAnimationFrame(syncDesktopDocks));
        rootResizeObs.observe(document.documentElement);
      }

      if (origZoomParent && typeof MutationObserver !== 'undefined') {
        const zoomObs = new MutationObserver(() => {
          if (window.innerWidth > 900 && zoomCap && zoomCap.parentElement !== rightCluster) {
            rightCluster.appendChild(zoomCap);
          }
        });
        zoomObs.observe(origZoomParent, { childList: true });
      }

      if (typeof MutationObserver !== 'undefined') {
        const bodyObs = new MutationObserver(() => {
          const ekinDock = document.getElementById('ekinFizDock');
          if (ekinDock && window.innerWidth > 900 && ekinDock.parentElement !== rightCluster) {
            rightCluster.insertBefore(ekinDock, btn);
          }
        });
        bodyObs.observe(document.body, { childList: true });
      }

      const countEl = btn.querySelector('#precisionSahneCount');
      const syncCount = () => {
        const active = rail.querySelectorAll('.rail-btn.active:not([hidden]):not(:disabled):not(#btnToggleSlowMo):not(#btnRailPinNote), .rail-btn[aria-pressed="true"]:not([hidden]):not(:disabled):not(#btnToggleSlowMo):not(#btnRailPinNote)').length;
        if (countEl) countEl.textContent = String(active);
      };
      const setOpen = (open, restoreFocus) => {
        rail.classList.toggle('is-tray-open', open);
        btn.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', String(open));
        syncCount();
        if (open) {
          const firstBtn = rail.querySelector('.rail-btn:not([hidden]):not(:disabled)');
          if (firstBtn) requestAnimationFrame(() => firstBtn.focus());
        } else if (restoreFocus) {
          btn.focus();
        }
      };
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        setOpen(!rail.classList.contains('is-tray-open'), false);
      });
      document.addEventListener('click', (e) => {
        if (!rail.classList.contains('is-tray-open')) return;
        if (!e.target.closest('#stageToolRail') && !e.target.closest('#btnPrecisionSahne')) {
          setOpen(false, false);
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && rail.classList.contains('is-tray-open')) {
          setOpen(false, true);
        }
      });
      rail.addEventListener('click', () => setTimeout(syncCount, 0));

      if (typeof MutationObserver !== 'undefined') {
        const railObs = new MutationObserver(syncCount);
        railObs.observe(rail, {
          subtree: true,
          attributes: true,
          attributeFilter: ['class', 'aria-pressed', 'hidden']
        });
      }
      syncCount();
    }

    const graphActions = document.querySelector('#simGraphSection .graph-head-actions');
    const graphFrame = document.querySelector('#simGraphSection .graph-frame');
    if (graphActions && graphFrame && !document.getElementById('btnPrecisionGraphPen')) {
      const penBtn = document.createElement('button');
      penBtn.type = 'button';
      penBtn.id = 'btnPrecisionGraphPen';
      penBtn.className = 'precision-graph-pen-btn';
      penBtn.setAttribute('aria-pressed', 'false');
      penBtn.title = 'Grafik kalem ve not araçlarını aç / kapat';
      penBtn.textContent = 'Çiz';
      graphActions.prepend(penBtn);
      penBtn.addEventListener('click', () => {
        const open = graphFrame.classList.toggle('is-annot-open');
        penBtn.classList.toggle('is-open', open);
        penBtn.setAttribute('aria-pressed', String(open));
      });
    }

    const graphHeadRow = document.querySelector('#simGraphSection .graph-head-row');
    const graphHeading = document.getElementById('simGraphHeading');
    if (controlCard && graphHeadRow && graphHeading && !document.getElementById('btnPrecisionGraphToggle')) {
      const titleRow = document.createElement('div');
      titleRow.className = 'pr-graph-title-row';

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.id = 'btnPrecisionGraphToggle';
      toggleBtn.className = 'precision-graph-toggle-btn';
      toggleBtn.setAttribute('aria-controls', 'simGraphSection');

      graphHeadRow.insertBefore(titleRow, graphHeading);
      titleRow.appendChild(graphHeading);
      titleRow.appendChild(toggleBtn);

      const applyGraphCollapsed = (collapsed, announce) => {
        controlCard.classList.toggle('is-graph-collapsed', collapsed);
        toggleBtn.setAttribute('aria-expanded', String(!collapsed));
        toggleBtn.title = collapsed ? 'Canlı grafik alanını aç' : 'Canlı grafik alanını kapat (ayarları genişlet)';
        toggleBtn.innerHTML = collapsed
          ? '<span>Göster</span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>'
          : '<span>Gizle</span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
        if (announce) {
          announceStatus(collapsed ? 'Canlı grafik gizlendi, ayarlar genişletildi.' : 'Canlı grafik açıldı.');
        }
        if (!collapsed) {
          requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
        }
      };

      applyGraphCollapsed(window.innerWidth < 1280 || window.innerHeight < 600, false);

      window.addEventListener('tymm:graph-collapse', (e) => {
        const nextCollapsed = e?.detail && typeof e.detail.collapsed === 'boolean' ? e.detail.collapsed : true;
        applyGraphCollapsed(nextCollapsed, false);
      });

      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        applyGraphCollapsed(!controlCard.classList.contains('is-graph-collapsed'), true);
      });
      graphHeading.addEventListener('click', () => {
        if (controlCard.classList.contains('is-graph-collapsed')) {
          applyGraphCollapsed(false, true);
        }
      });

      const openGraphBtn = document.getElementById('btnOpenGraph');
      if (openGraphBtn) {
        openGraphBtn.addEventListener('click', () => {
          if (controlCard.classList.contains('is-graph-collapsed')) {
            applyGraphCollapsed(false, true);
          }
        });
      }

      if (typeof MutationObserver !== 'undefined') {
        const cardObs = new MutationObserver(() => {
          if (controlCard.classList.contains('graph-only') && controlCard.classList.contains('is-graph-collapsed')) {
            applyGraphCollapsed(false, false);
          }
        });
        cardObs.observe(controlCard, { attributes: true, attributeFilter: ['class'] });
      }
    }

    document.querySelectorAll('.sim-code, #activeCodePill, #topbarSimCode, #telemetryHud .metric-val').forEach((el) => {
      el.setAttribute('translate', 'no');
    });

    // Platform-aware shortcut badge (⌘K on macOS/iOS, Ctrl+K on Windows/Linux/Pardus)
    const isApple = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
    document.querySelectorAll('.topbar-cmd-kbd').forEach((kbd) => {
      kbd.textContent = isApple ? '⌘K' : 'Ctrl+K';
      kbd.setAttribute('translate', 'no');
    });

    // Sync aria-keyshortcuts from [Key] title hints for screen readers
    const KEY_MAP = { 'Boşluk': 'Space', Esc: 'Escape', '←': 'ArrowLeft', '→': 'ArrowRight' };
    document.querySelectorAll('button[title]').forEach((btn) => {
      if (btn.hasAttribute('aria-keyshortcuts')) return;
      const m = (btn.getAttribute('title') || '').match(/\[([^\]]+)\]/);
      if (!m) return;
      const raw = m[1].trim();
      btn.setAttribute('aria-keyshortcuts', KEY_MAP[raw] || raw);
    });

    // Keep browser theme-color synced with active classroom theme & contrast mode
    const syncThemeColor = () => {
      const meta = document.querySelector('meta[name="theme-color"]');
      if (!meta) return;
      if (document.documentElement.dataset.zirveHome === '1' && document.body.classList.contains('home-open')) {
        meta.setAttribute('content', '#080d14');
        return;
      }
      const bg =
        getComputedStyle(document.body).getPropertyValue('--tf7-panel').trim() ||
        getComputedStyle(document.documentElement).getPropertyValue('--tf7-panel').trim();
      if (bg) meta.setAttribute('content', bg);
    };
    syncThemeColor();
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(syncThemeColor).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme', 'data-a11y-contrast', 'data-zirve-home']
      });
    }

    // Escape closes any open topbar/footer <details class="sim-menu"> when no modal is open
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (document.querySelector('.modal-overlay:not(.hidden), #catalogDrawer:not(.hidden), #presentationQuizOverlay:not(.hidden)')) {
        return;
      }
      const openMenu = document.querySelector('details.sim-menu[open]');
      if (!openMenu) return;
      openMenu.removeAttribute('open');
      openMenu.querySelector('summary')?.focus();
    });

    setupInspectorResizer(controlCard);
    setupRecordFeedback();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPrecisionWorkspace);
  } else {
    initPrecisionWorkspace();
  }
})();
