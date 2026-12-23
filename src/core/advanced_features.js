import { visibleOnScreen } from './screen_visibility.js';
import { formatMathHTML } from './canvas2d.js';

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const formatReportMath = formatMathHTML;

/* ============================================================================
 * 3B SAHNE İÇİ SANAL SENSÖR & ETKİLEŞİM
 * ============================================================================ */
export function create3DProbeController({
  viewportEl,
  hudEl,
  getVp3D,
  getSim,
  getState,
  getViewMode,
  isProbeActive,
  getPrimaryMetric,
  onAdjustParam
}) {
  if (!viewportEl || !hudEl) return { refresh() {}, hide() {} };

  let pinned = false;
  let lastMetricText = null;
  let hitState = null;
  let hitScreen;

  function hide() {
    hudEl.classList.add('hidden');
    pinned = false;
    hitState = null;
  }

  function refreshMetric() {
    const holder = hudEl.querySelector('.probe3d-metric');
    const metric = getPrimaryMetric();
    if (!holder) return;
    const text = metric ? `${metric.label}: ${[metric.value, metric.unit].filter(Boolean).join(' ')}` : '';
    if (lastMetricText !== text) {
      holder.innerHTML = formatReportMath(text);
      lastMetricText = text;
    }
  }

  let _raycaster = null;
  let _ndcVec = null;
  let _hoverRaf = 0;

  function updateHudFromHit(clientX, clientY) {
    const vp3D = getVp3D();
    const sim = getSim();
    const mode = getViewMode();
    if (!vp3D || !vp3D.THREE || !vp3D.renderer || !vp3D.camera || !vp3D.simRoot) return;
    if (mode !== '3d' && mode !== 'split') return;

    const THREE = vp3D.THREE;
    const rect = vp3D.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    if (!_ndcVec) _ndcVec = new THREE.Vector2();
    if (!_raycaster) _raycaster = new THREE.Raycaster();
    _ndcVec.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    _raycaster.setFromCamera(_ndcVec, vp3D.camera);
    const hits = _raycaster.intersectObjects(vp3D.simRoot.children, true);
    const validHit = hits.find((h) => h.object && h.object.visible && !h.object.userData?.isBench)
      || hits.find((h) => h.object && h.object.visible);
    if (!validHit) {
      if (!pinned) hide();
      return;
    }

    const lastHitWorld = validHit.point;
    const geomType = validHit.object.geometry?.type || 'Bileşen';
    const partNames = {
      SphereGeometry: 'Küresel Parça / Cisim',
      CylinderGeometry: 'Silindirik Gövde / Ray',
      BoxGeometry: 'Prizmatik Gövde / Kütle',
      TorusGeometry: 'Halka / Bobin Sarımı',
      ConeGeometry: 'Konik Uç / Başlık',
      PlaneGeometry: 'Dalga / Yüzey Alanı',
      TubeGeometry: 'Yay / Akım İletkeni'
    };
    const lastPartLabel = validHit.object.userData?.partLabel || partNames[geomType] || '3B Deney Bileşeni';

    const state = getState();
    hitState = state;
    const activeScr = state?.activeScreen;
    hitScreen = activeScr;
    const sliders = (sim?.controls || []).filter((c) => (
      c && c.type !== 'select' && typeof c.min === 'number'
      && visibleOnScreen(activeScr, c.screen)
    ));
    const c0 = sliders[0] || null;

    hudEl.classList.remove('hidden');
    hudEl.innerHTML = `
      <div class="probe3d-head">
        <span class="probe3d-badge">3B Sensör</span>
        <span class="probe3d-part">${formatMathHTML(lastPartLabel)}</span>
      </div>
      <div class="probe3d-coords">Sahne Konumu: (${lastHitWorld.x.toFixed(2)}, ${lastHitWorld.y.toFixed(2)}, ${lastHitWorld.z.toFixed(2)})</div>
      <div class="probe3d-metric"></div>
      ${c0 ? `
        <div class="probe3d-nudge">
          <span>${formatReportMath(c0.label)}</span>
          <div class="probe3d-nudge-btns">
            <button type="button" data-nudge="-1" aria-label="Azalt">−</button>
            <button type="button" data-nudge="1" aria-label="Artır">+</button>
          </div>
        </div>
      ` : ''}
    `;

    lastMetricText = null;
    refreshMetric();
    hudEl.querySelectorAll('button[data-nudge]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (c0 && typeof onAdjustParam === 'function') {
          onAdjustParam(c0, Number(btn.dataset.nudge));
          updateHudFromHit(clientX, clientY);
        }
      });
    });
  }

  viewportEl.addEventListener('pointermove', (e) => {
    if (!isProbeActive() || pinned || _hoverRaf) return;
    const cx = e.clientX, cy = e.clientY;
    _hoverRaf = requestAnimationFrame(() => {
      _hoverRaf = 0;
      updateHudFromHit(cx, cy);
    });
  });

  viewportEl.addEventListener('pointerleave', () => {
    if (_hoverRaf) {
      cancelAnimationFrame(_hoverRaf);
      _hoverRaf = 0;
    }
    if (!pinned) hide();
  });

  viewportEl.addEventListener('click', (e) => {
    if (!isProbeActive()) return;
    if (pinned) hide();
    else {
      updateHudFromHit(e.clientX, e.clientY);
      pinned = !hudEl.classList.contains('hidden');
    }
  });

  return {
    refresh() {
      const m = getViewMode();
      if ((m !== '3d' && m !== 'split') || !isProbeActive() || hitState !== getState() || hitScreen !== hitState?.activeScreen) hide();
      else refreshMetric();
    },
    hide
  };
}

/* ============================================================================
 * DENEY FÖYÜ / PDF & GÖRSEL RAPOR ÇIKTISI
 * ============================================================================ */
export function createExperimentReportController({
  modalEl,
  closeBtn,
  bodyEl,
  getReportData,
  getProgressSummary,
  getLessonPlanCodes,
  onToast,
  openDialog,
  closeDialog
}) {
  let openerEl = null;

  function readStorageJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && 'data' in parsed ? parsed.data : parsed;
    } catch (_) {
      return fallback;
    }
  }

  function buildKarneHtml(sim) {
    const summary = typeof getProgressSummary === 'function' ? getProgressSummary() : null;
    const allSims = Array.isArray(summary?.allSims) ? summary.allSims : [];
    const visitedArr = Array.isArray(summary?.visitedCodes)
      ? summary.visitedCodes
      : (readStorageJson('tymm_visited_sims_v3', []) || []);
    const visitedSet = new Set(visitedArr);
    const badges = readStorageJson('tymm_badges', []);
    const repairSolved = readStorageJson('tymm_repair_solved_v1', []);
    const passport = readStorageJson('fizik_studyo_museum_passport_v1', { visited: [], solvedQuests: [] });
    const tuaQuests = readStorageJson('fizik_tua_quests_v1', []);
    const ty100Visited = readStorageJson('fizik_ty100_visited_v1', []);

    const grades = [9, 10, 11, 12].map((g) => {
      const inGrade = allSims.filter((s) => Number(s.grade) === g);
      const done = inGrade.filter((s) => visitedSet.has(s.code)).length;
      const total = inGrade.length || 1;
      const pct = Math.round((done / total) * 100);
      return { grade: g, done, total: inGrade.length, pct };
    });
    const totalSims = allSims.length || 174;
    const totalDone = visitedSet.size;
    const overallPct = Math.round((totalDone / Math.max(1, totalSims)) * 100);
    const museumVisitedCount = Array.isArray(passport?.visited) ? passport.visited.length : 0;
    const museumQuestCount = Array.isArray(passport?.solvedQuests) ? passport.solvedQuests.length : 0;
    const badgeCount = Array.isArray(badges) ? badges.length : 0;
    const repairCount = Array.isArray(repairSolved) ? repairSolved.length : 0;
    const tuaCount = Array.isArray(tuaQuests) ? tuaQuests.length : 0;
    const ty100Count = Array.isArray(ty100Visited) ? ty100Visited.length : 0;

    const completedList = allSims
      .filter((s) => visitedSet.has(s.code))
      .slice(-18)
      .reverse();

    return `
      <div class="rpt-printable" id="rptKarneSheet">
        <div class="rpt-head-bar">
          <div class="rpt-head-brand">
            <img src="assets/icon_app.svg" alt="" class="rpt-brand-icon" width="44" height="44" />
            <div>
              <div class="rpt-kicker">MEB TYMM Sanal Fizik Laboratuarı · Öğrenci Öğrenme Karnesi</div>
              <h3 class="rpt-title">9–12. Sınıf Fizik Deney ve Keşif İlerleme Raporu</h3>
              <p class="rpt-outcome">Tamamlanan simülasyonlar, Sokratik görev rozetleri, arıza laboratuvarı ve 3B kampüs keşif özeti.</p>
            </div>
          </div>
          <div class="rpt-date">${new Date().toLocaleDateString('tr-TR')}</div>
        </div>

        <div class="rpt-student-meta">
          <label class="rpt-field"><span>Öğrenci Adı Soyadı</span><input type="text" id="rptKarneName" placeholder="Ad Soyad…" /></label>
          <label class="rpt-field"><span>Sınıf / Şube</span><input type="text" id="rptKarneClass" placeholder="${sim?.grade ? `${sim.grade}/A` : '10/A'}" /></label>
          <label class="rpt-field"><span>Okul / Öğretmen</span><input type="text" id="rptKarneSchool" placeholder="Okul adı…" /></label>
        </div>

        <div class="rpt-metrics-strip">
          <div class="rpt-metric"><span>Genel TYMM İlerlemesi</span><strong>${totalDone} / ${totalSims} <span class="rpt-unit">(%${overallPct})</span></strong></div>
          <div class="rpt-metric"><span>Sokratik Görev Rozetleri</span><strong>${badgeCount} <span class="rpt-unit">rozet</span></strong></div>
          <div class="rpt-metric"><span>Hata Avcısı Görevleri</span><strong>${repairCount} <span class="rpt-unit">çözüldü</span></strong></div>
          <div class="rpt-metric"><span>3B Bilim Müzesi</span><strong>${museumVisitedCount} / 50 <span class="rpt-unit">(${museumQuestCount} görev)</span></strong></div>
          <div class="rpt-metric"><span>TUA &amp; TY100 Kampüs</span><strong>${tuaCount} TUA · ${ty100Count} TY100</strong></div>
        </div>

        <section class="rpt-karne-grades">
          <h4>Sınıf Bazlı Kazanım Tamamlama</h4>
          <div class="rpt-karne-grid">
            ${grades.map((g) => `
              <div class="rpt-karne-row">
                <div class="rpt-karne-row-top">
                  <strong>${g.grade}. Sınıf Fiziği</strong>
                  <span>${g.done} / ${g.total} deney (%${g.pct})</span>
                </div>
                <div class="rpt-karne-track"><span style="width:${g.pct}%"></span></div>
              </div>
            `).join('')}
          </div>
        </section>

        <div class="rpt-table-wrap">
          <h4>Son İncelenen Deneyler (${totalDone} Toplam)</h4>
          ${completedList.length > 0 ? `
            <table class="rpt-table">
              <thead><tr><th scope="col">Kazanım Kodu</th><th scope="col">Sınıf</th><th scope="col">Deney Başlığı</th><th scope="col">Tema</th></tr></thead>
              <tbody>${completedList.map((s) => `
                <tr><td>${escapeHTML(s.code)}</td><td>${escapeHTML(s.grade)}. Sınıf</td><td>${formatReportMath(s.title)}</td><td>${escapeHTML(s.theme || '—')}</td></tr>
              `).join('')}</tbody>
            </table>
          ` : '<p class="rpt-empty">Henüz tamamlanmış deney kaydı bulunmuyor. Deneyleri açıp keşfettikçe karneniz otomatik güncellenir.</p>'}
        </div>

        <div class="rpt-karne-sign">
          <div><span>Öğrenci İmzası</span><div class="rpt-sign-line"></div></div>
          <div><span>Fizik Öğretmeni Değerlendirmesi &amp; İmza</span><div class="rpt-sign-line"></div></div>
        </div>
      </div>
    `;
  }

  function open(initialTab = 'sheet') {
    if (!modalEl || !bodyEl) return;
    const data = getReportData();
    if (!data) return;
    openerEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const { sim, rows, stageImg, scopeImg, metrics, headers,
      modeLabel, screenLabel, time, graphLabel, graphTitle } = data;
    const timeLabel = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(time);

    const { pollSnap } = data;
    const hasPoll = pollSnap && (!pollSnap.simCode || pollSnap.simCode === sim.code) && pollSnap.total > 0;
    const pollHtml = hasPoll ? `
      <section class="rpt-poll-card" aria-label="Sınıf İçi Ön Tahmin Dağılımı">
        <div class="rpt-poll-head">
          <h4>Sınıf İçi Ön Tahmin Dağılımı · Oturum #${escapeHTML(pollSnap.sessionCode || '—')}</h4>
          <span>Toplam ${pollSnap.total} Öğrenci Yanıtı</span>
        </div>
        <p class="rpt-poll-q">${formatReportMath(pollSnap.question || '')}</p>
        <div class="rpt-poll-bars">
          ${pollSnap.options.map((o, idx) => `
            <div class="rpt-poll-row${pollSnap.revealCorrect && idx === pollSnap.correctIdx ? ' is-correct' : ''}">
              <div class="rpt-poll-row-top">
                <span><strong>${escapeHTML(o.key)})</strong> ${formatReportMath(o.text)}${pollSnap.revealCorrect && idx === pollSnap.correctIdx ? ' ✓' : ''}</span>
                <span class="rpt-poll-stat">${o.count} oy · %${o.pct}</span>
              </div>
              <div class="rpt-poll-track"><span style="width:${o.pct}%;background:${pollSnap.revealCorrect && idx === pollSnap.correctIdx ? '#10b981' : o.color};"></span></div>
            </div>
          `).join('')}
        </div>
      </section>
    ` : '';

    let currentTab = initialTab === 'karne' ? 'karne' : 'sheet';

    const renderTab = () => {
      const sheetHtml = `
        <div class="rpt-printable" id="rptPrintableSheet">
          <div class="rpt-head-bar">
            <div class="rpt-head-brand">
              <img src="assets/icon_app.svg" alt="" class="rpt-brand-icon" width="44" height="44" />
              <div>
                <div class="rpt-kicker">MEB TYMM Sanal Fizik Laboratuarı · Öğrenci Deney Föyü</div>
                <h3 class="rpt-title">${escapeHTML(sim.code)} — ${formatReportMath(sim.title)}</h3>
                <p class="rpt-outcome">${formatReportMath(sim.outcome || '')}</p>
                <p class="rpt-context">${[modeLabel, screenLabel, `Deney süresi ${timeLabel} s`].filter(Boolean).map(escapeHTML).join(' · ')}</p>
              </div>
            </div>
            <div class="rpt-date">${new Date().toLocaleDateString('tr-TR')}</div>
          </div>

          <div class="rpt-student-meta">
            <label class="rpt-field"><span>Öğrenci Adı Soyadı</span><input type="text" id="rptStudentName" placeholder="Ad Soyad…" /></label>
            <label class="rpt-field"><span>Sınıf / Şube</span><input type="text" id="rptStudentClass" placeholder="${sim.grade ? `${sim.grade}/A` : '10/A'}" /></label>
            <label class="rpt-field"><span>Okul No</span><input type="text" id="rptStudentNo" placeholder="—" /></label>
          </div>

          ${pollHtml}

          <div class="rpt-media-grid">
            ${stageImg ? `<figure class="rpt-img-card"><figcaption>Deney düzeneği · ${escapeHTML(modeLabel)}</figcaption><img src="${stageImg}" alt="${escapeHTML(modeLabel)} deney sahnesi" /></figure>` : ''}
            ${scopeImg ? `<figure class="rpt-img-card"><figcaption>${formatReportMath(graphLabel)} · ${formatReportMath(graphTitle)}</figcaption><img src="${scopeImg}" alt="${escapeHTML(graphLabel + ' — ' + graphTitle)}" /></figure>` : ''}
          </div>

          <div class="rpt-metrics-strip">
            ${metrics.map((it) => `
              <div class="rpt-metric">
                <span>${formatReportMath(it.label)}</span>
                <strong>${formatReportMath(it.value)}${it.unit ? ` <span class="rpt-unit">${formatReportMath(it.unit)}</span>` : ''}</strong>
              </div>
            `).join('')}
          </div>

          <div class="rpt-table-wrap">
            <h4>Kaydedilen Ölçüm Tablosu (${rows.length} Kayıt)</h4>
            ${rows.length > 0 ? `
              <div class="rpt-table-scroll" tabindex="0" aria-label="Kaydedilen ölçüm tablosu">
                <table class="rpt-table">
                  <thead><tr>${headers.map((h) => `<th scope="col">${formatReportMath(h)}</th>`).join('')}</tr></thead>
                  <tbody>${rows.map((r) => `<tr>${r.map((cell) => `<td>${formatReportMath(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
                </table>
              </div>
            ` : '<p class="rpt-empty">Henüz ölçüm kaydedilmedi — sahnedeki “Ölçümü kaydet” düğmesiyle veri ekleyebilirsiniz.</p>'}
          </div>

          ${sim?.steps?.[0] ? `<section class="rpt-notes-section"><h4>Tahmin Et (TGA Ön Tahmin)</h4><p>${formatReportMath(sim.steps[0].replace(/^Tahmin Et:\s*/i, ''))}</p></section>` : ''}

          <section class="rpt-notes-section">
            <h4>Gözlem, Hipotez Değerlendirmesi ve Sonuç</h4>
            <textarea id="rptStudentNotes" class="rpt-notes-input" rows="3" placeholder="Deneyden elde ettiğiniz fiziksel sonucu ve hipotezinizle karşılaştırmasını buraya yazın (yazdırırken otomatik olarak A4 föye basılır)…"></textarea>
            <div id="rptStudentNotesPrint" class="rpt-notes-print" aria-hidden="true"></div>
          </section>
        </div>
      `;

      const planCount = typeof getLessonPlanCodes === 'function' ? (getLessonPlanCodes() || []).length : 0;
      bodyEl.innerHTML = `
        <div class="rpt-mode-tabs" role="tablist" aria-label="Rapor görünümü">
          <button type="button" role="tab" class="t-btn${currentTab === 'sheet' ? ' primary' : ''}" data-rpt-tab="sheet" aria-selected="${currentTab === 'sheet'}">Deney Föyü</button>
          <button type="button" role="tab" class="t-btn${currentTab === 'karne' ? ' primary' : ''}" data-rpt-tab="karne" aria-selected="${currentTab === 'karne'}">Öğrenme Karnesi (A4)</button>
        </div>

        ${currentTab === 'karne' ? buildKarneHtml(sim) : sheetHtml}

        <div class="rpt-actions">
          <button type="button" class="t-btn primary" id="btnPrintReport">A4 Yazdır / PDF Kaydet</button>
          ${currentTab === 'sheet' ? '<button type="button" class="t-btn" id="btnDownloadReportImg">Sahne Görüntüsünü İndir</button>' : ''}
          ${planCount > 0 ? `<button type="button" class="t-btn" id="btnShareLessonPlan">Ders Planını Paylaş (${planCount})</button>` : ''}
        </div>
      `;

      bodyEl.querySelectorAll('[data-rpt-tab]').forEach((b) => {
        b.addEventListener('click', () => {
          const next = b.getAttribute('data-rpt-tab') || 'sheet';
          if (next === currentTab) return;
          currentTab = next;
          renderTab();
        });
      });

      const notesInput = bodyEl.querySelector('#rptStudentNotes');
      const notesPrint = bodyEl.querySelector('#rptStudentNotesPrint');
      const syncNotesPrint = () => {
        if (notesPrint) {
          notesPrint.textContent = notesInput?.value?.trim() || '';
        }
      };
      notesInput?.addEventListener('input', syncNotesPrint);
      syncNotesPrint();

      bodyEl.querySelector('#btnPrintReport')?.addEventListener('click', async () => {
        syncNotesPrint();
        const images = Array.from(bodyEl.querySelectorAll('img'));
        await Promise.allSettled(images.map(image => image.decode()));
        window.print();
      });

      bodyEl.querySelector('#btnDownloadReportImg')?.addEventListener('click', () => {
        if (!stageImg) return;
        const a = document.createElement('a');
        a.href = stageImg;
        a.download = `${(sim.code || 'deney').replace(/\s+/g, '_')}_rapor.png`;
        a.click();
        onToast?.('Deney sahne görüntüsü indirildi');
      });

      bodyEl.querySelector('#btnShareLessonPlan')?.addEventListener('click', async () => {
        const codes = typeof getLessonPlanCodes === 'function' ? (getLessonPlanCodes() || []) : [];
        if (!codes.length) return;
        const url = `${window.location.origin}${window.location.pathname}?plan=${encodeURIComponent(codes.join(','))}`;
        try {
          await navigator.clipboard.writeText(url);
          onToast?.(`Ders planı bağlantısı kopyalandı (${codes.length} deney).`);
        } catch (_) {
          window.prompt('Ders planı bağlantısını kopyalayın:', url);
        }
      });
    };

    renderTab();
    const preferredFocus = closeBtn || bodyEl.querySelector('#btnPrintReport');
    if (typeof openDialog === 'function') {
      openDialog(modalEl, preferredFocus);
    } else {
      modalEl.classList.remove('hidden');
      preferredFocus?.focus?.({ preventScroll: true });
    }
  }

  function close() {
    if (!modalEl || modalEl.classList.contains('hidden')) return;
    if (typeof closeDialog === 'function') {
      closeDialog(modalEl);
    } else {
      modalEl.classList.add('hidden');
      if (openerEl?.isConnected) openerEl.focus({ preventScroll: true });
    }
    openerEl = null;
  }

  closeBtn?.addEventListener('click', close);
  modalEl?.addEventListener('click', (e) => { if (e.target === modalEl) close(); });

  return { open, close };
}
