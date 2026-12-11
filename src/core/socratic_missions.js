import { curriculumLabel } from '../sims/index.js';

/**
 * TYMM FİZİK LAB — Sokratik Rehber, Senaryolu Görevler/Rozetler ve TYMM Kavram Testi
 * 3 Sekmeli Cam Efektli (Glassmorphic) Etkileşimli Laboratuvar Asistanı (#socraticHubModal)
 */

const BADGE_STORAGE_KEY = 'tymm_badges';

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseMetricNumber(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : NaN;
  if (val == null) return NaN;
  const cleaned = String(val).trim().replace('−', '-').replace(',', '.');
  const match = cleaned.match(/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?(?=$|\s)/i);
  return match ? Number(match[0]) : NaN;
}

function findMetricNum(measured, labelPart) {
  const list = measured?.metrics || [];
  const needle = String(labelPart || '').toLowerCase();
  const hit = list.find((m) => String(m.label || '').toLowerCase().includes(needle));
  return hit ? parseMetricNumber(hit.value) : NaN;
}

function getNumericControls(sim) {
  return (sim?.controls || []).filter(
    (c) => (!c.type || c.type === 'range' || c.type === 'number') && typeof c.min === 'number' && typeof c.max === 'number'
  );
}

function getControlKey(ctrl) {
  return ctrl?.id || ctrl?.key || '';
}

function buildSafeState(sim, rawState) {
  const st = { ...(rawState || {}) };
  for (const c of sim?.controls || []) {
    const k = getControlKey(c);
    if (!k) continue;
    if (st[k] === undefined) {
      if (c.default !== undefined) st[k] = c.default;
      else if (c.type === 'select' && Array.isArray(c.options) && c.options[0]) {
        st[k] = typeof c.options[0] === 'object' ? c.options[0].value : c.options[0];
      } else if (typeof c.min === 'number' && typeof c.max === 'number') {
        st[k] = Number(((c.min + c.max) / 2).toFixed(3));
      }
    }
  }
  return st;
}

function safeMeasure(sim, st) {
  if (!sim || typeof sim.measure !== 'function') return { metrics: [] };
  try {
    return sim.measure(st) || { metrics: [] };
  } catch (_) {
    return { metrics: [] };
  }
}

function evaluateAfterEvolution(sim, baseDefaults, overrides, frames = 60) {
  const st = { t: 0, syncUI() {}, ...baseDefaults, ...overrides };
  try {
    sim.init?.(st);
    const dt = 1 / 60;
    for (let i = 0; i < frames; i++) {
      if (st.finished) break;
      st.t += dt;
      sim.update?.(st, dt);
    }
    return safeMeasure(sim, st);
  } catch {
    return { metrics: [] };
  }
}

/* ============================================================================
 * 12 SENARYOLU LABORATUVAR GÖREVİ (9–12. SINIF, CANLI DOĞRULAMALI)
 * ============================================================================ */
const MISSIONS = [
  {
    id: 'm_9_density',
    code: 'FİZ.9.3.6',
    grade: 9,
    title: 'Kaldırma Kuvveti Mühendisi',
    badgeName: 'Arşimet Ustası',
    badgeIcon: 'Ar',
    brief: 'Sıvı özkütlesi ve prizma boyutlarını ayarlayarak kaldırma kuvvetini en az 12,0 kN düzeyine çıkar.',
    check(st, measured) {
      const fk = findMetricNum(measured, 'kaldırma');
      const calc = ((Number(st.rhoL) || 1000) * 9.81 * (Number(st.blockH) || 0.8) * (Number(st.area) || 0.5)) / 1000;
      const val = Number.isFinite(fk) ? fk : calc;
      return val >= 12.0;
    }
  },
  {
    id: 'm_9_pascal',
    evidenceControls: ['a1', 'a2'],
    code: 'FİZ.9.3.3',
    grade: 9,
    title: 'Hidrolik Kuvvet Çarpanı',
    badgeName: 'Pascal Presi',
    badgeIcon: 'Ps',
    brief: 'Hidrolik preste büyük ve küçük piston alanlarını ayarlayarak kuvvet kazancını (A₂ / A₁) en az 4× yap.',
    check(st, measured) {
      const a1 = Number(st.a1);
      const a2 = Number(st.a2);
      if (a1 > 0 && a2 > 0) return a2 / a1 >= 4;
      const fOut = findMetricNum(measured, 'çıkış kuvveti');
      const f1 = Number(st.f1) || 100;
      return Number.isFinite(fOut) && fOut >= f1 * 4;
    }
  },
  {
    id: 'm_9_heat',
    code: 'FİZ.9.4.1',
    grade: 9,
    title: 'Isıl Artış ve Öz Isı Hedefi',
    badgeName: 'Kalorimetre Kâşifi',
    badgeIcon: 'Q',
    brief: 'Aktarılan ısıyı (Q) artırıp kütleleri ayarlayarak Kap A veya Kap B sıcaklığını en az 50 °C yap.',
    check(st, measured) {
      const tA = findMetricNum(measured, 'kap a sıcak');
      const tB = findMetricNum(measured, 'kap b sıcak');
      return (Number(st.qKJ) || 0) > 0 && ((Number.isFinite(tA) && tA >= 50) || (Number.isFinite(tB) && tB >= 50));
    }
  },
  {
    id: 'm_10_proj',
    code: 'FİZ.11.1.3-eğik',
    grade: 11,
    title: 'Maksimum Menzil Açısı (45°)',
    badgeName: 'Balistik Nişancı',
    badgeIcon: 'At',
    brief: 'Eğik atışta yer seviyesinden (h₀ = 0 m) maksimum menzili veren 45° açıyı ayarla ve ilk hızı ≥ 20 m/s yap.',
    check(st) {
      const theta = Number(st.theta);
      const v0 = Number(st.v0);
      const h0 = Number(st.h0 ?? 0);
      return Number.isFinite(theta) && Math.abs(theta - 45) <= 1 && v0 >= 20 && h0 <= 0.5;
    }
  },
  {
    id: 'm_10_work',
    code: 'FİZ.10.2.1',
    grade: 10,
    title: 'Tam Yatay Çekiş ve Maksimum İş',
    badgeName: 'İş ve Enerji Uzmanı',
    badgeIcon: 'W',
    brief: 'Çekme açısını 0° yapıp yatay kuvvet bileşenini maksimize et (F ≥ 60 N).',
    check(st) {
      const theta = Number(st.theta);
      const F = Number(st.F);
      return Number.isFinite(theta) && Math.abs(theta) <= 0.5 && F >= 60;
    }
  },
  {
    id: 'm_10_ohm',
    code: 'FİZ.10.3.3',
    grade: 10,
    title: 'Hassas 2,0 A Akım Kalibrasyonu',
    badgeName: 'Ohm Devre Ustası',
    badgeIcon: 'Ω',
    brief: 'Potansiyel fark (V) ve direnci (R) ayarlayarak devre akımını tam 2,0 A (±0,15 A) değerine getir.',
    check(st, measured) {
      const iMeas = findMetricNum(measured, 'akım');
      const iCalc = Number(st.R) > 0 ? Number(st.V) / Number(st.R) : NaN;
      const I = Number.isFinite(iMeas) ? iMeas : iCalc;
      return Number.isFinite(I) && Math.abs(I - 2.0) <= 0.15;
    }
  },
  {
    id: 'm_11_coulomb',
    evidenceControls: ['q1', 'q2'],
    code: 'FİZ.11.2.1',
    grade: 11,
    title: 'Elektrostatik Çekim Kuvveti',
    badgeName: 'Coulomb Gözlemcisi',
    badgeIcon: 'q',
    brief: 'Zıt işaretli iki noktasal yük (q₁ · q₂ < 0) seçerek çekim kuvveti oluştur.',
    check(st) {
      const q1 = Number(st.q1);
      const q2 = Number(st.q2);
      return Number.isFinite(q1) && Number.isFinite(q2) && q1 * q2 < 0;
    }
  },
  {
    id: 'm_11_mirror',
    code: 'FİZ.11.3.4',
    grade: 11,
    title: 'Çukur Aynada Büyütülmüş Sanal Görüntü',
    badgeName: 'Optik Tasarımcı',
    badgeIcon: 'f',
    brief: '2. Görüntü Oluşumu sekmesine geçip çukur ayna seçerek cismi odak ile tepe noktası arasına (d_cisim < f) yerleştirip sanal ve düz görüntü oluştur.',
    check(st) {
      const f = Number(st.f);
      const dObj = Number(st.dObj);
      return st.mirrorType === 'concave' && f > 0 && dObj > 0 && dObj < f;
    }
  },
  {
    id: 'm_11_snell',
    code: 'FİZ.11.3.5',
    grade: 11,
    title: 'Fiber Optik Tam Yansıma',
    badgeName: 'Snell Işık Ustası',
    badgeIcon: 'n',
    brief: 'Çok yoğun ortamdan az yoğun ortama (n₁ > n₂) geçerken gelme açısını sınır açısından büyük yaparak Tam Yansıma elde et.',
    check(st) {
      const n1 = Number(st.n1);
      const n2 = Number(st.n2);
      const thetaI = Number(st.thetaI);
      if (!(n1 > n2 && n2 > 0 && Number.isFinite(thetaI))) return false;
      const thetaC = (Math.asin(n2 / n1) * 180) / Math.PI;
      return thetaI > thetaC;
    }
  },
  {
    id: 'm_12_torque',
    code: 'FİZ.12.1.1',
    grade: 12,
    title: 'Dönme Dengesi',
    badgeName: 'Tork Dengecisi',
    badgeIcon: 'τ',
    brief: 'Kuvvet, açı ve kol uzunluklarını ayarlayarak net torku sıfırla (|Στ| ≤ 0,5 N·m).',
    check(st, measured) {
      const netMeas = findMetricNum(measured, 'net tork');
      if (Number.isFinite(netMeas)) return Math.abs(netMeas) <= 0.5;
      const r1 = Number(st.r1) || 0;
      const F = Number(st.F) || 0;
      const th = ((Number(st.theta) || 0) * Math.PI) / 180;
      const m2 = Number(st.m2) || 0;
      const r2 = Number(st.r2) || 0;
      return Math.abs(r1 * F * Math.sin(th) - m2 * 9.81 * r2) <= 0.5;
    }
  },
  {
    id: 'm_12_shm',
    code: 'FİZ.12.2.1',
    grade: 12,
    title: 'Yay Dengesi ve Uzanım Kalibrasyonu',
    badgeName: 'Hooke & Harmonik',
    badgeIcon: 'k',
    brief: 'Yay sertliği, kütle ve ek kuvveti ayarlayarak denge uzanımını en az 0,60 m düzeyine çıkar.',
    check(st, measured) {
      const xEq = findMetricNum(measured, 'denge uzan');
      return Number.isFinite(xEq) && xEq >= 0.6;
    }
  },
  {
    id: 'm_12_photo',
    evidenceControls: ['lambda'],
    code: 'FİZ.12.4.2',
    grade: 12,
    title: 'Fotoelektrik Eşik Aşımı',
    badgeName: 'Kuantum Fotoncusu',
    badgeIcon: 'hν',
    brief: 'Dalga boyunu eşik dalga boyunun altına düşürerek katottan elektron kopar ve pozitif fotoakım (I > 0 mA) ölç.',
    check(st, measured) {
      const iPhoto = findMetricNum(measured, 'fotoakım');
      const ek = findMetricNum(measured, 'e_k');
      return Number.isFinite(iPhoto) && iPhoto > 0 && (!Number.isFinite(ek) || ek > 0);
    }
  }
];

/* ============================================================================
 * DİNAMİK TYMM ORANTISAL MUHAKEME SORU ÜRETİCİ
 * ============================================================================ */
export function generateYksQuestionsForSim(sim, rawState) {
  if (!sim) return [];
  const activeScreen = sim.screens?.find(screen => screen.id === rawState?.activeScreen) || sim.screens?.[0];
  const questions = [];
  const nativeQ = activeScreen?.poe || activeScreen?.probe || sim.poe || sim.probe;
  if (nativeQ?.question && Array.isArray(nativeQ.options) && nativeQ.options.length >= 2
      && Number.isInteger(nativeQ.correct) && nativeQ.options[nativeQ.correct] !== undefined) {
    questions.push({
      id: `native_${sim.code}`,
      tag: 'Kavram Testi',
      question: nativeQ.question,
      options: nativeQ.options,
      correct: nativeQ.correct,
      explain: nativeQ.explain || nativeQ.explanation || sim.outcome || ''
    });
  }

  const defaults = buildSafeState(sim, { activeScreen: activeScreen?.id });
  const controls = getNumericControls(sim).filter(control =>
    control.max > control.min && (control.visibleWhen?.(defaults) ?? true));
  const fixed = new Intl.NumberFormat('tr-TR', { maximumSignificantDigits: 7, useGrouping: false });
  const display = value => Math.abs(value) >= 1e7 || (value && Math.abs(value) < 1e-4)
    ? value.toExponential(3).replace('.', ',')
    : fixed.format(value);

  for (const control of controls) {
    const key = getControlKey(control);
    const step = control.step || (control.max - control.min) / 100;
    const atFraction = fraction => {
      const value = control.min + Math.floor((control.max - control.min) * fraction / step + 1e-9) * step;
      return Math.max(control.min, Math.min(control.max, Number(value.toPrecision(13))));
    };
    const x1 = atFraction(0.25);
    const x2 = atFraction(0.75);
    if (!(x2 > x1)) continue;
    const before = evaluateAfterEvolution(sim, defaults, { [key]: x1 });
    const after = evaluateAfterEvolution(sim, defaults, { [key]: x2 });
    const comparable = (before.metrics || []).find(metric => {
      const counterpart = after.metrics?.find(item => item.label === metric.label && item.unit === metric.unit);
      const a = parseMetricNumber(metric.value);
      const b = parseMetricNumber(counterpart?.value);
      return metric.label && metric.label !== control.label
        && Number.isFinite(a) && Number.isFinite(b)
        && Math.abs(a - b) > Math.max(Math.abs(a), Math.abs(b), Number.MIN_VALUE) * 0.001;
    });
    if (!comparable) continue;
    const a = parseMetricNumber(comparable.value);
    const b = parseMetricNumber(after.metrics.find(item =>
      item.label === comparable.label && item.unit === comparable.unit).value);
    const inputUnit = control.unit ? ` ${control.unit}` : '';
    const unit = comparable.unit ? ` ${comparable.unit}` : '';
    questions.push({
      id: `dyn_${sim.code}_${key}`,
      tag: 'Deney Verisiyle Karşılaştırma',
      question: `“${sim.title}” deneyinde iki koşuyu da başlangıçtan başlat. Diğer ayarlar varsayılan değerlerindeyken “${control.label}” ${display(x1)}${inputUnit} yerine ${display(x2)}${inputUnit} olursa, 1 s sonra “${comparable.label}” nasıl değişir?`,
      options: ['Artar', 'Azalır', 'Aynı kalır'],
      correct: b > a ? 0 : 1,
      explain: `Bu iki ayarda ölçülen değer sırasıyla ${display(a)}${unit} ve ${display(b)}${unit}.`
    });
    if (questions.filter(question => question.tag === 'Deney Verisiyle Karşılaştırma').length === 2) break;
  }
  return questions;
}

/* ============================================================================
 * STİL ENJEKSİYONU (GLASSMORPHIC FLOATING DRAWER/MODAL)
 * ============================================================================ */
function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById('socraticHubStyles')) return;
  const style = document.createElement('style');
  style.id = 'socraticHubStyles';
  style.textContent = `
    #socraticHubModal {
      position: fixed;
      inset: 0;
      z-index: 9500;
      display: flex;
      justify-content: flex-end;
      align-items: stretch;
      background: rgba(15, 13, 10, 0.44);
      transition: opacity 180ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
      font-family: var(--font-sans, "Outfit", system-ui, sans-serif);
    }
    #socraticHubModal.hidden {
      display: none !important;
    }
    .soc-drawer {
      width: min(560px, 96vw);
      height: 100%;
      display: flex;
      flex-direction: column;
      background: var(--bg-surface, #fdfbf7);
      color: var(--text-primary, #1f1b16);
      border-left: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      box-shadow: -8px 0 24px rgba(0, 0, 0, 0.14);
    }
    .soc-header {
      padding: 16px 20px;
      border-bottom: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .soc-title-wrap h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 500;
      color: var(--text-primary, #1f1b16);
      letter-spacing: 0;
    }
    .soc-subtitle {
      font-size: 12px;
      color: var(--text-muted, #756c60);
      margin-top: 2px;
    }
    .soc-header-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .soc-badge-pill {
      padding: 4px 8px;
      border-radius: var(--r-sm, 6px);
      background: var(--bg-elevated, #ede8dd);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      color: var(--text-secondary, #575046);
      font-family: var(--font-mono, "JetBrains Mono", monospace);
      font-size: 12px;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .soc-close-btn {
      width: 32px;
      height: 32px;
      border-radius: var(--r-md, 8px);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      background: var(--bg-elevated, #ede8dd);
      color: var(--text-primary, #1f1b16);
      cursor: pointer;
      font-size: 16px;
      display: grid;
      place-items: center;
      transition: background-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
    }
    .soc-close-btn:hover { background: var(--bg-hover, #e4ded0); }
    .soc-tabs {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      padding: 12px 20px;
      border-bottom: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      background: var(--bg-canvas, #f4f1ea);
    }
    .soc-tab-btn {
      padding: 8px 12px;
      border-radius: var(--r-md, 8px);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      background: var(--bg-surface, #fdfbf7);
      color: var(--text-secondary, #575046);
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: background-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1)), border-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1)), color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
    }
    .soc-tab-btn.active {
      background: var(--accent, #0f766e);
      border-color: var(--accent, #0f766e);
      color: var(--accent-fg, #ffffff);
    }
    .soc-body {
      flex: 1;
      overflow-y: auto;
      padding: 16px 20px 24px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .soc-card {
      background: var(--bg-elevated, #ede8dd);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      border-radius: var(--r-lg, 12px);
      padding: 16px;
    }
    .soc-card.accent {
      border-color: var(--accent, #0f766e);
      background: var(--accent-soft, rgba(15, 118, 110, 0.10));
    }
    .soc-card.warn {
      border-left: 2px solid var(--danger, #c43235);
    }
    .soc-card.success {
      border-left: 2px solid var(--accent, #0f766e);
    }
    .soc-stepper {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }
    .soc-step-pill {
      padding: 8px;
      border-radius: var(--r-md, 8px);
      font-size: 12px;
      font-weight: 500;
      text-align: center;
      background: var(--bg-elevated, #ede8dd);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      color: var(--text-muted, #756c60);
    }
    .soc-step-pill.active {
      border-color: var(--accent, #0f766e);
      color: var(--accent, #0f766e);
      background: var(--accent-soft, rgba(15, 118, 110, 0.10));
    }
    .soc-step-pill.done {
      border-color: var(--accent, #0f766e);
      color: var(--text-primary, #1f1b16);
      background: var(--accent-soft, rgba(15, 118, 110, 0.10));
    }
    .soc-live-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-top: 12px;
    }
    .soc-metric-box {
      background: var(--bg-surface, #fdfbf7);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      border-radius: var(--r-md, 8px);
      padding: 12px;
    }
    .soc-metric-lbl {
      font-size: 12px;
      color: var(--text-muted, #756c60);
      letter-spacing: 0;
    }
    .soc-metric-val {
      font-family: var(--font-mono, "JetBrains Mono", monospace);
      font-size: 16px;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
      color: var(--accent, #0f766e);
      margin-top: 4px;
    }
    .soc-btn-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 12px;
    }
    .soc-btn {
      padding: 8px 12px;
      border-radius: var(--r-md, 8px);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      background: var(--bg-surface, #fdfbf7);
      color: var(--text-primary, #1f1b16);
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: background-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1)), border-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1)), color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
    }
    .soc-btn:hover { border-color: var(--border-strong, rgba(31, 27, 22, 0.18)); background: var(--bg-hover, #e4ded0); }
    .soc-btn.primary {
      background: var(--accent, #0f766e);
      border-color: var(--accent, #0f766e);
      color: var(--accent-fg, #ffffff);
    }
    .soc-btn.primary:hover { filter: brightness(1.05); }
    .soc-btn.selected {
      border-color: var(--accent, #0f766e);
      background: var(--accent-soft, rgba(15, 118, 110, 0.10));
      color: var(--accent, #0f766e);
    }
    .soc-btn.sm { padding: 4px 12px; font-size: 12px; }
    .soc-mission-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .soc-mission-card {
      background: var(--bg-elevated, #ede8dd);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      border-radius: var(--r-lg, 12px);
      padding: 12px 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .soc-mission-card.earned {
      border-left: 2px solid var(--accent, #0f766e);
    }
    .soc-mission-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .soc-tag {
      font-family: var(--font-mono, "JetBrains Mono", monospace);
      font-size: 11px;
      padding: 2px 8px;
      border-radius: var(--r-sm, 6px);
      background: var(--bg-surface, #fdfbf7);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      color: var(--text-secondary, #575046);
      font-weight: 500;
    }
    .soc-tag.earned {
      background: var(--accent-soft, rgba(15, 118, 110, 0.10));
      border-color: var(--accent, #0f766e);
      color: var(--accent, #0f766e);
    }
    .soc-progress-track {
      height: 6px;
      border-radius: 3px;
      background: var(--bg-surface, #fdfbf7);
      overflow: hidden;
      margin-top: 8px;
    }
    .soc-progress-fill {
      height: 100%;
      background: var(--accent, #0f766e);
      transition: transform 240ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
    }
    .soc-yks-opt {
      width: 100%;
      text-align: left;
      padding: 12px;
      border-radius: var(--r-md, 8px);
      border: 1px solid var(--border-subtle, rgba(31, 27, 22, 0.09));
      background: var(--bg-surface, #fdfbf7);
      color: var(--text-primary, #1f1b16);
      font-size: 13px;
      cursor: pointer;
      transition: background-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1)), border-color 150ms var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
      margin-top: 8px;
    }
    .soc-yks-opt:hover:not(:disabled) {
      border-color: var(--accent, #0f766e);
      background: var(--bg-hover, #e4ded0);
    }
    .soc-yks-opt.correct {
      border-color: var(--accent, #0f766e);
      background: var(--accent-soft, rgba(15, 118, 110, 0.10));
      color: var(--text-primary, #1f1b16);
    }
    .soc-yks-opt.wrong {
      border-color: var(--danger, #c43235);
      background: var(--danger-soft, rgba(196, 50, 53, 0.09));
      color: var(--text-primary, #1f1b16);
    }
    .soc-p { margin: 8px 0 0; font-size: 13px; line-height: 1.5; color: var(--text-secondary, #575046); }
    .soc-h4 { margin: 0; font-size: 14px; font-weight: 500; color: var(--text-primary, #1f1b16); }
    .soc-filter-row { display: flex; gap: 8px; flex-wrap: wrap; }
  `;
  document.head.appendChild(style);
}

/* ============================================================================
 * ANA KONTROLCÜ: createSocraticMissionsController
 * ============================================================================ */
export function createSocraticMissionsController({
  getActiveSim,
  getSimState,
  getAllSims,
  selectSimByCode,
  showToast,
  onBadgeEarned,
  audioFx
} = {}) {
  let modalEl = null;
  let activeTab = 'socratic';
  let lastFocused = null;
  let gradeFilter = 'all';

  // Per-sim Socratic Inquiry session memory
  const inquiryMap = new Map();

  // YKS Quiz session state
  let yksDeckSimCode = '';
  let yksQuestions = [];
  let yksIdx = 0;
  let yksAnswered = null;
  let yksScore = { correct: 0, total: 0 };

  // Persisted Badges
  function loadBadges() {
    try {
      const raw = localStorage.getItem(BADGE_STORAGE_KEY);
      const arr = JSON.parse(raw || '[]');
      return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [];
    } catch (_) {
      return [];
    }
  }

  let earnedBadges = new Set(loadBadges());

  function saveBadges() {
    try {
      localStorage.setItem(BADGE_STORAGE_KEY, JSON.stringify([...earnedBadges]));
    } catch (_) {}
  }

  function getBadges() {
    return MISSIONS.filter((m) => earnedBadges.has(m.id)).map((m) => ({
      id: m.id,
      code: m.code,
      grade: m.grade,
      badgeName: m.badgeName,
      badgeIcon: m.badgeIcon,
      title: m.title
    }));
  }

  function getBadgeCount() {
    return earnedBadges.size;
  }

  function awardMission(mission) {
    if (!mission || earnedBadges.has(mission.id)) return false;
    earnedBadges.add(mission.id);
    saveBadges();
    audioFx?.playSuccess?.();
    showToast?.(`Rozet kazanıldı: ${mission.badgeName} (${mission.code})`);
    onBadgeEarned?.(mission, getBadges());
    if (modalEl && !modalEl.classList.contains('hidden')) {
      render();
    }
    return true;
  }

  function checkMissionLive(measured) {
    const sim = getActiveSim?.();
    if (!sim || !measured) return null;
    const rawSt = getSimState?.() || {};
    const st = buildSafeState(sim, rawSt);

    const matching = MISSIONS.filter((m) => m.code === sim.code && !earnedBadges.has(m.id));
    for (const mission of matching) {
      try {
        const changed = sim.controls.some(control => (!mission.evidenceControls || mission.evidenceControls.includes(control.id))
          && String(st[control.id]) !== String(control.default));
        if (changed && mission.check(st, measured)) {
          awardMission(mission);
          return mission;
        }
      } catch (_) {}
    }
    return null;
  }

  function getInquiryState(simCode) {
    if (!inquiryMap.has(simCode)) {
      inquiryMap.set(simCode, {
        stage: 1,
        hypothesis: null,
        beforeSnap: null,
        afterSnap: null,
        reflectionText: '',
        showMisconception: false,
        showMisconceptionAnswer: false,
        showOutcome: false
      });
    }
    return inquiryMap.get(simCode);
  }

  function getPrimaryPair(sim, st) {
    const numCtrls = getNumericControls(sim);
    const ctrl = numCtrls.find(item => item.id === sim?.inquiryPair?.control)
      || numCtrls[0] || sim?.controls?.[0] || null;
    const ctrlKey = getControlKey(ctrl);
    const varVal = ctrlKey ? st[ctrlKey] : undefined;
    const measured = safeMeasure(sim, st);
    const metrics = measured.metrics || [];
    const metric = metrics.find(item => item.label === sim?.inquiryPair?.metric)
      ?? metrics.find(item => Number.isFinite(parseMetricNumber(item.value))
        && item.label !== ctrl?.label && (!ctrl?.unit || item.unit !== ctrl.unit))
      ?? metrics.find(item => item.label !== ctrl?.label && (!ctrl?.unit || item.unit !== ctrl.unit))
      ?? null;
    return {
      ctrl,
      ctrlKey,
      varVal,
      varNum: parseMetricNumber(varVal),
      metric,
      metricNum: metric ? parseMetricNumber(metric.value) : NaN,
      measured
    };
  }

  function buildReflectionQuestion(inq) {
    const b = inq.beforeSnap;
    const a = inq.afterSnap;
    if (!b || !a) return '';

    const dVar = a.varNum - b.varNum;
    const dMet = a.metricNum - b.metricNum;
    const tol = Math.max(1e-4, Math.abs(b.metricNum) * 0.01);

    let trend;
    if (!Number.isFinite(dMet) || Math.abs(dMet) <= tol) {
      trend = 'degismez';
    } else if (dMet > 0) {
      trend = 'artar';
    } else {
      trend = 'azalir';
    }

    const dirVarText =
      Number.isFinite(dVar) && Math.abs(dVar) > 1e-6
        ? dVar > 0
          ? `"${a.varLabel}" artırıldığında`
          : `"${a.varLabel}" azaltıldığında`
        : `"${a.varLabel}" değiştirildiğinde`;

    let socraticPrompt = '';
    if (trend === 'artar') {
      socraticPrompt = `${dirVarText} ölçülen "${a.metricLabel}" değeri arttı (${b.metricVal} → ${a.metricVal} ${a.metricUnit}). Bu artış doğrusal mı yoksa eğrisel mi? Grafikteki eğriye bakıp bir ara değer daha ölçerek kontrol et.`;
    } else if (trend === 'azalir') {
      socraticPrompt = `${dirVarText} ölçülen "${a.metricLabel}" değeri azaldı (${b.metricVal} → ${a.metricVal} ${a.metricUnit}). Bu azalış ters orantılı mı yoksa sabit eğimli mi? Değeri yarıya indirip veya iki katına çıkarıp oranı incele.`;
    } else {
      socraticPrompt = `${dirVarText} ölçülen "${a.metricLabel}" değeri değişmedi (${a.metricVal} ${a.metricUnit}). Bu büyüklük neden bu değişkenden bağımsız olabilir? Başka bir kontrolü değiştirip gözlemle.`;
    }

    if (inq.hypothesis) {
      const matched =
        (dVar >= 0 && inq.hypothesis === trend) ||
        (dVar < 0 &&
          ((inq.hypothesis === 'artar' && trend === 'azalir') ||
            (inq.hypothesis === 'azalir' && trend === 'artar') ||
            (inq.hypothesis === 'degismez' && trend === 'degismez')));
      const hypNote = matched
        ? 'İlk hipotezinle uyumlu bir gözlem yakaladın.'
        : 'Gözlemin ilk hipotezinden farklı çıktı; fizikte önemli keşifler bu farkları sorgulayarak başlar.';
      return `${hypNote} ${socraticPrompt}`;
    }
    return socraticPrompt;
  }

  function ensureModal() {
    if (typeof document === 'undefined') return null;
    ensureStyles();
    if (!modalEl) {
      modalEl = document.getElementById('socraticHubModal');
      if (!modalEl) {
        modalEl = document.createElement('div');
        modalEl.id = 'socraticHubModal';
        modalEl.className = 'hidden';
        modalEl.setAttribute('role', 'dialog');
        modalEl.setAttribute('aria-modal', 'true');
        modalEl.setAttribute('aria-label', 'Sokratik Laboratuvar Asistanı ve Görevler');
        document.body.appendChild(modalEl);

        modalEl.addEventListener('click', (e) => {
          if (e.target === modalEl) close();
        });
        window.addEventListener('keydown', (e) => {
          if (!modalEl || modalEl.classList.contains('hidden')) return;
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            close();
            return;
          }
          if (e.key === 'Tab') {
            const focusable = Array.from(modalEl.querySelectorAll(
              'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )).filter((el) => el.offsetParent !== null);
            if (!focusable.length) {
              e.preventDefault();
              return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }
        });
      }
    }
    return modalEl;
  }

  function renderSocraticTab(sim, st) {
    if (!sim) {
      return `<div class="soc-card"><p class="soc-p">Sokratik rehberi kullanmak için önce bir deney simülasyonu seç.</p></div>`;
    }
    const inq = getInquiryState(sim.code);
    const pair = getPrimaryPair(sim, st);
    const varLabel = pair.ctrl?.label || 'Birincil Değişken';
    const varUnit = pair.ctrl?.unit || '';
    const varDisplay = pair.varVal !== undefined ? `${pair.varVal} ${varUnit}`.trim() : '—';
    const metricLabel = pair.metric?.label || 'Ölçülen Değer';
    const metricUnit = pair.metric?.unit || '';
    const metricDisplay = pair.metric ? `${pair.metric.value} ${metricUnit}`.trim() : '—';

    return `
      <div class="soc-card accent">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span class="soc-tag">${escapeHTML(curriculumLabel(sim))}</span>
          <button type="button" class="soc-btn sm" id="btnSocResetLoop">Döngüyü Sıfırla</button>
        </div>
        <h4 class="soc-h4" style="margin-top:6px;">${escapeHTML(sim.title || '')}</h4>
        <div class="soc-live-grid">
          <div class="soc-metric-box">
            <div class="soc-metric-lbl">Birincil Değişken · ${escapeHTML(varLabel)}</div>
            <div class="soc-metric-val">${escapeHTML(varDisplay)}</div>
          </div>
          <div class="soc-metric-box">
            <div class="soc-metric-lbl">Canlı Ölçüm · ${escapeHTML(metricLabel)}</div>
            <div class="soc-metric-val">${escapeHTML(metricDisplay)}</div>
          </div>
        </div>
      </div>

      <div class="soc-stepper">
        <div class="soc-step-pill ${inq.stage === 1 ? 'active' : inq.stage > 1 ? 'done' : ''}">1. Hipotez Kur</div>
        <div class="soc-step-pill ${inq.stage === 2 ? 'active' : inq.stage > 2 ? 'done' : ''}">2. Gözlemle</div>
        <div class="soc-step-pill ${inq.stage === 3 ? 'active' : ''}">3. Doğrula</div>
      </div>

      <div class="soc-card">
        <h4 class="soc-h4">1. Aşama — Hipotezini Oluştur</h4>
        <p class="soc-p">
          Sürgüye dokunmadan önce tahmin et: <b>${escapeHTML(varLabel)}</b> değerini artırırsan
          <b>${escapeHTML(metricLabel)}</b> nasıl değişir?
        </p>
        <div class="soc-btn-row">
          <button type="button" class="soc-btn ${inq.hypothesis === 'artar' ? 'selected' : ''}" data-hyp="artar" aria-pressed="${inq.hypothesis === 'artar'}">Artar</button>
          <button type="button" class="soc-btn ${inq.hypothesis === 'azalir' ? 'selected' : ''}" data-hyp="azalir" aria-pressed="${inq.hypothesis === 'azalir'}">Azalır</button>
          <button type="button" class="soc-btn ${inq.hypothesis === 'degismez' ? 'selected' : ''}" data-hyp="degismez" aria-pressed="${inq.hypothesis === 'degismez'}">Değişmez</button>
        </div>
      </div>

      <div class="soc-card ${inq.stage === 2 ? 'accent' : ''}">
        <h4 class="soc-h4">2. Aşama — Değişkeni Değiştirip Gözlemle</h4>
        <p class="soc-p">
          ${
            inq.beforeSnap
              ? `Başlangıç kaydın alındı: <b>${escapeHTML(inq.beforeSnap.varLabel)} = ${escapeHTML(String(inq.beforeSnap.varVal))} ${escapeHTML(inq.beforeSnap.varUnit)}</b> → <b>${escapeHTML(inq.beforeSnap.metricLabel)} = ${escapeHTML(String(inq.beforeSnap.metricVal))} ${escapeHTML(inq.beforeSnap.metricUnit)}</b>. Şimdi kontrol panelinden sürgüyü değiştir ve gözlemini kaydet.`
              : `Önce yukarıdan hipotezini seç veya mevcut durumu kaydetmek için "Gözlemimi Kaydet" düğmesine tıkla.`
          }
        </p>
        <div class="soc-btn-row">
          <button type="button" class="soc-btn primary" id="btnSocRecordObs">Gözlemimi Kaydet</button>
          <button type="button" class="soc-btn" id="btnSocRefreshLive">Canlı Değeri Yenile</button>
        </div>
      </div>

      ${
        inq.afterSnap
          ? `
        <div class="soc-card success">
          <h4 class="soc-h4">3. Aşama — Sokratik Yansıtma & İlişkiyi Doğrula</h4>
          <p class="soc-p">${escapeHTML(inq.reflectionText)}</p>
          <div class="soc-live-grid">
            <div class="soc-metric-box">
              <div class="soc-metric-lbl">Önce</div>
              <div class="soc-metric-val" style="font-size:13.5px;">${escapeHTML(`${inq.beforeSnap.varVal} ${inq.beforeSnap.varUnit} → ${inq.beforeSnap.metricVal} ${inq.beforeSnap.metricUnit}`)}</div>
            </div>
            <div class="soc-metric-box">
              <div class="soc-metric-lbl">Sonra</div>
              <div class="soc-metric-val" style="font-size:13.5px;">${escapeHTML(`${inq.afterSnap.varVal} ${inq.afterSnap.varUnit} → ${inq.afterSnap.metricVal} ${inq.afterSnap.metricUnit}`)}</div>
            </div>
          </div>
          ${
            sim.outcome
              ? `
            <div class="soc-btn-row">
              <button type="button" class="soc-btn sm" id="btnSocToggleOutcome">${inq.showOutcome ? 'Kazanım Özetini Gizle' : 'Kazanım Özetini Gör'}</button>
            </div>
            ${inq.showOutcome ? `<p class="soc-p" style="color:var(--text-primary);">${escapeHTML(sim.outcome)}</p>` : ''}
          `
              : ''
          }
        </div>
      `
          : ''
      }

      <div class="soc-card warn">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <h4 class="soc-h4">Kavram Yanılgısı Kontrolü</h4>
          <button type="button" class="soc-btn sm" id="btnSocMisconception">Kavram Yanılgısı Kontrolü</button>
        </div>
        ${
          inq.showMisconception
            ? `
          <p class="soc-p">
            <b>Sokratik Soru:</b> Bu konuda öğrenciler sıkça bir yanılgıya düşer. Deneydeki ölçümlerine dayanarak kendi açıklamanı kurduktan sonra aşağıdaki bilimsel notu incele:
          </p>
          <p class="soc-p" style="color:var(--text-primary);">${escapeHTML(sim.misconception || 'Değişkenler arasındaki ilişkiyi yalnızca ezberlemek yerine kontrol panelinden tek tek test et.')}</p>
        `
            : `<p class="soc-p">Yaygın bir kavram yanılgısına karşı kendi anlayışını sınamak için düğmeye tıkla.</p>`
        }
      </div>

      ${
        Array.isArray(sim.steps) && sim.steps.length
          ? `
        <div class="soc-card">
          <h4 class="soc-h4">Deney Yönerge Adımları</h4>
          <ol class="soc-p" style="padding-left:18px;margin-top:6px;">
            ${sim.steps.map((step) => `<li style="margin-bottom:4px;">${escapeHTML(step)}</li>`).join('')}
          </ol>
        </div>
      `
          : ''
      }
    `;
  }

  function renderMissionsTab(sim) {
    const earnedCount = earnedBadges.size;
    const pct = Math.round((earnedCount / MISSIONS.length) * 100);
    const filtered = gradeFilter === 'all' ? MISSIONS : MISSIONS.filter((m) => String(m.grade) === String(gradeFilter));

    return `
      <div class="soc-card accent">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h4 class="soc-h4">Laboratuvar Rozet İlerlemesi</h4>
          <span class="soc-badge-pill">${earnedCount} / ${MISSIONS.length}</span>
        </div>
        <div class="soc-progress-track">
          <div class="soc-progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="soc-filter-row" style="margin-top:10px;">
          ${['all', '9', '10', '11', '12']
            .map(
              (g) =>
                `<button type="button" class="soc-btn sm ${gradeFilter === g ? 'selected' : ''}" data-grade="${g}">${
                  g === 'all' ? 'Tümü (12)' : `${g}. Sınıf`
                }</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="soc-mission-list">
        ${filtered
          .map((m) => {
            const isEarned = earnedBadges.has(m.id);
            const isCurrent = sim?.code === m.code;
            return `
              <div class="soc-mission-card ${isEarned ? 'earned' : ''}">
                <div class="soc-mission-top">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span class="soc-tag">${m.grade}. Sınıf</span>
                    <span class="soc-tag">${escapeHTML(m.code)}</span>
                    ${isCurrent ? `<span class="soc-tag" style="background:var(--accent-soft);border-color:var(--accent);color:var(--accent);">Aktif Deney</span>` : ''}
                  </div>
                  <span class="soc-tag ${isEarned ? 'earned' : ''}">${isEarned ? escapeHTML(m.badgeName) : 'Bekliyor'}</span>
                </div>
                <h4 class="soc-h4">${escapeHTML(m.title)}</h4>
                <p class="soc-p" style="margin-top:0;">${escapeHTML(m.brief)} Sonucu Deney Defteri'ne kaydet.</p>
                <div class="soc-btn-row" style="margin-top:4px;">
                  <button type="button" class="soc-btn sm" data-goto-code="${escapeHTML(m.code)}">Deneye Git</button>
                  <button type="button" class="soc-btn sm primary" data-verify-id="${escapeHTML(m.id)}">Görevi Doğrula</button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function ensureYksDeck(sim, st, force = false) {
    if (!sim) {
      yksQuestions = [];
      yksDeckSimCode = '';
      return;
    }
    const deckKey = `${sim.code}:${st?.activeScreen || ''}`;
    if (force || yksDeckSimCode !== deckKey) {
      yksDeckSimCode = deckKey;
      yksQuestions = generateYksQuestionsForSim(sim, st);
      yksIdx = 0;
      yksAnswered = null;
    }
  }

  function renderYksTab(sim, st) {
    if (!sim) {
      return `<div class="soc-card"><p class="soc-p">Kavram testi için önce bir deney simülasyonu seç.</p></div>`;
    }
    ensureYksDeck(sim, st, false);
    const q = yksQuestions[yksIdx];

    if (!q) {
      return `<div class="soc-card"><p class="soc-p">Bu simülasyon için dinamik soru üretilemedi. Başka bir deney seçebilirsin.</p></div>`;
    }

    return `
      <div class="soc-card accent">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span class="soc-tag">${escapeHTML(curriculumLabel(sim))} · Soru ${yksIdx + 1} / ${yksQuestions.length}</span>
          <span class="soc-badge-pill">Skor: ${yksScore.correct} / ${yksScore.total}</span>
        </div>
        <div style="margin-top:8px;font-size:12px;color:var(--text-muted);">${escapeHTML(q.tag)}</div>
        <h4 class="soc-h4" style="margin-top:6px;line-height:1.45;">${escapeHTML(q.question)}</h4>

        <div style="margin-top:10px;">
          ${q.options
            .map((opt, idx) => {
              let cls = 'soc-yks-opt';
              if (yksAnswered !== null) {
                if (idx === q.correct) cls += ' correct';
                else if (idx === yksAnswered && idx !== q.correct) cls += ' wrong';
              }
              return `
                <button type="button" class="${cls}" data-yks-opt="${idx}" ${yksAnswered !== null ? 'disabled' : ''}>
                  <b>${String.fromCharCode(65 + idx)})</b> ${escapeHTML(opt)}
                </button>
              `;
            })
            .join('')}
        </div>

        ${
          yksAnswered !== null
            ? `
          <div class="soc-card ${yksAnswered === q.correct ? 'success' : 'warn'}" style="margin-top:12px;">
            <h4 class="soc-h4">${yksAnswered === q.correct ? 'Doğru cevap' : 'Tekrar düşünelim'}</h4>
            <p class="soc-p">${escapeHTML(q.explain)}</p>
          </div>
        `
            : ''
        }

        <div class="soc-btn-row" style="margin-top:12px;justify-content:space-between;">
          <button type="button" class="soc-btn sm" id="btnYksRegen">Yeni Sorular Üret</button>
          <button type="button" class="soc-btn sm primary" id="btnYksNext">${
            yksIdx + 1 < yksQuestions.length ? 'Sonraki Soru' : 'Başa Dön'
          }</button>
        </div>
      </div>
    `;
  }

  function render() {
    const el = ensureModal();
    if (!el) return;
    const sim = getActiveSim?.();
    const st = buildSafeState(sim, getSimState?.());

    let contentHtml = '';
    if (activeTab === 'socratic') contentHtml = renderSocraticTab(sim, st);
    else if (activeTab === 'missions') contentHtml = renderMissionsTab(sim);
    else contentHtml = renderYksTab(sim, st);

    el.innerHTML = `
      <div class="soc-drawer">
        <div class="soc-header">
          <div class="soc-title-wrap">
            <h3>Sokratik Asistan ve Görevler</h3>
            <div class="soc-subtitle">${escapeHTML(sim ? `${sim.code} — ${sim.title}` : 'TYMM Fizik Laboratuvarı')}</div>
          </div>
          <div class="soc-header-right">
            <span class="soc-badge-pill">${earnedBadges.size} / ${MISSIONS.length}</span>
            <button type="button" class="soc-close-btn" id="btnSocClose" aria-label="Kapat"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
          </div>
        </div>

        <div class="soc-tabs" role="tablist" aria-label="Asistan bölümleri">
          <button type="button" role="tab" id="socTabSocratic" aria-controls="socTabBody" aria-selected="${activeTab === 'socratic'}" tabindex="${activeTab === 'socratic' ? 0 : -1}" class="soc-tab-btn ${activeTab === 'socratic' ? 'active' : ''}" data-tab="socratic">Sokratik Rehber</button>
          <button type="button" role="tab" id="socTabMissions" aria-controls="socTabBody" aria-selected="${activeTab === 'missions'}" tabindex="${activeTab === 'missions' ? 0 : -1}" class="soc-tab-btn ${activeTab === 'missions' ? 'active' : ''}" data-tab="missions">Görevler (${earnedBadges.size}/${MISSIONS.length})</button>
          <button type="button" role="tab" id="socTabYks" aria-controls="socTabBody" aria-selected="${activeTab === 'yks'}" tabindex="${activeTab === 'yks' ? 0 : -1}" class="soc-tab-btn ${activeTab === 'yks' ? 'active' : ''}" data-tab="yks">Kavram Testi</button>
        </div>

        <div id="socTabBody" class="soc-body" role="tabpanel" aria-labelledby="socTab${activeTab === 'socratic' ? 'Socratic' : activeTab === 'missions' ? 'Missions' : 'Yks'}">${contentHtml}</div>
      </div>
    `;

    bindEvents(sim, st);
  }

  function bindEvents(sim, st) {
    if (!modalEl) return;

    modalEl.querySelector('#btnSocClose')?.addEventListener('click', close);

    modalEl.querySelectorAll('.soc-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab || 'socratic';
        render();
        modalEl.querySelector('.soc-tab-btn.active')?.focus();
      });
      btn.addEventListener('keydown', (event) => {
        const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        const tabs = [...modalEl.querySelectorAll('.soc-tab-btn')];
        const index = tabs.indexOf(btn);
        let nextIndex = index;
        if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = tabs.length - 1;
        activeTab = tabs[nextIndex]?.dataset.tab || activeTab;
        render();
        modalEl.querySelector('.soc-tab-btn.active')?.focus();
      });
    });

    // Socratic Tab Events
    if (activeTab === 'socratic' && sim) {
      const inq = getInquiryState(sim.code);
      const pair = getPrimaryPair(sim, st);

      modalEl.querySelector('#btnSocResetLoop')?.addEventListener('click', () => {
        inquiryMap.delete(sim.code);
        render();
      });

      modalEl.querySelectorAll('[data-hyp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          inq.hypothesis = btn.dataset.hyp;
          inq.beforeSnap = {
            varLabel: pair.ctrl?.label || 'Değişken',
            varVal: pair.varVal ?? '—',
            varNum: pair.varNum,
            varUnit: pair.ctrl?.unit || '',
            metricLabel: pair.metric?.label || 'Ölçüm',
            metricVal: pair.metric?.value ?? '—',
            metricNum: pair.metricNum,
            metricUnit: pair.metric?.unit || ''
          };
          inq.afterSnap = null;
          inq.stage = 2;
          render();
        });
      });

      modalEl.querySelector('#btnSocRecordObs')?.addEventListener('click', () => {
        const freshSt = buildSafeState(sim, getSimState?.());
        const freshPair = getPrimaryPair(sim, freshSt);
        const snap = {
          varLabel: freshPair.ctrl?.label || 'Değişken',
          varVal: freshPair.varVal ?? '—',
          varNum: freshPair.varNum,
          varUnit: freshPair.ctrl?.unit || '',
          metricLabel: freshPair.metric?.label || 'Ölçüm',
          metricVal: freshPair.metric?.value ?? '—',
          metricNum: freshPair.metricNum,
          metricUnit: freshPair.metric?.unit || ''
        };

        if (!inq.beforeSnap) {
          inq.beforeSnap = snap;
          inq.stage = 2;
          showToast?.('Başlangıç gözlemi kaydedildi. Şimdi sürgüyü değiştirip tekrar tıkla.');
          render();
          return;
        }

        if (
          Number.isFinite(snap.varNum) &&
          Number.isFinite(inq.beforeSnap.varNum) &&
          Math.abs(snap.varNum - inq.beforeSnap.varNum) < 1e-6
        ) {
          showToast?.(`Önce "${snap.varLabel}" sürgüsünü değiştir, sonra gözlemini kaydet.`);
          return;
        }

        inq.afterSnap = snap;
        inq.reflectionText = buildReflectionQuestion(inq);
        inq.stage = 3;
        audioFx?.playSuccess?.();
        render();
      });

      modalEl.querySelector('#btnSocRefreshLive')?.addEventListener('click', () => render());

      modalEl.querySelector('#btnSocMisconception')?.addEventListener('click', () => {
        inq.showMisconception = !inq.showMisconception;
        render();
      });

      modalEl.querySelector('#btnSocToggleOutcome')?.addEventListener('click', () => {
        inq.showOutcome = !inq.showOutcome;
        render();
      });
    }

    // Missions Tab Events
    if (activeTab === 'missions') {
      modalEl.querySelectorAll('[data-grade]').forEach((btn) => {
        btn.addEventListener('click', () => {
          gradeFilter = btn.dataset.grade || 'all';
          render();
        });
      });

      modalEl.querySelectorAll('[data-goto-code]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const code = btn.dataset.gotoCode;
          if (code) {
            selectSimByCode?.(code);
            close();
            showToast?.(`${code} deneyine geçildi. Görevi tamamlamak için parametreleri ayarla.`);
          }
        });
      });

      modalEl.querySelectorAll('[data-verify-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const m = MISSIONS.find((x) => x.id === btn.dataset.verifyId);
          if (!m) return;
          const active = getActiveSim?.();
          if (!active || active.code !== m.code) {
            selectSimByCode?.(m.code);
            showToast?.(`Önce ${m.code} deneyine geçildi. Kontrol panelinden hedefi ayarla ve tekrar doğrula.`);
            render();
            return;
          }
          if (earnedBadges.has(m.id)) {
            showToast?.(`Bu rozet kazanıldı: ${m.badgeName}`);
          } else {
            showToast?.('Hedefe ulaşmak için ilgili değişkenleri ayarla ve Deney Defteri\'nde ölçüm kaydet.');
          }
        });
      });
    }

    // YKS Tab Events
    if (activeTab === 'yks' && sim) {
      modalEl.querySelectorAll('[data-yks-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (yksAnswered !== null) return;
          const idx = Number(btn.dataset.yksOpt);
          const q = yksQuestions[yksIdx];
          if (!q) return;
          yksAnswered = idx;
          yksScore.total++;
          if (idx === q.correct) {
            yksScore.correct++;
            audioFx?.playSuccess?.();
          }
          render();
        });
      });

      modalEl.querySelector('#btnYksNext')?.addEventListener('click', () => {
        if (yksQuestions.length === 0) return;
        yksIdx = (yksIdx + 1) % yksQuestions.length;
        yksAnswered = null;
        render();
      });

      modalEl.querySelector('#btnYksRegen')?.addEventListener('click', () => {
        ensureYksDeck(sim, buildSafeState(sim, getSimState?.()), true);
        render();
      });
    }
  }

  function open(tab = 'socratic') {
    activeTab = ['socratic', 'missions', 'yks'].includes(tab) ? tab : 'socratic';
    const el = ensureModal();
    if (!el) return;
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    el.classList.remove('hidden');
    render();
    const initial = el.querySelector('.soc-tab-btn.active') || el.querySelector('button, [href], input, select, textarea');
    initial?.focus?.();
  }

  function close() {
    modalEl?.classList.add('hidden');
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
    lastFocused = null;
  }

  return {
    open,
    close,
    checkMissionLive,
    getBadges,
    getBadgeCount
  };
}
