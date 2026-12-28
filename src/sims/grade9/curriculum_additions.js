/**
 * 9. Sınıf Fizik — Müfredat Ek Simülasyonları (MEB TYMM)
 * - FİZ.9.1.1-yontem: Bilimsel Yöntem, Kontrollü Deney ve Ölçme Duyarlılığı
 * - FİZ.9.3.1-adezyon: Adezyon, Kohezyon, Yüzey Gerilimi ve Kılcallık
 * - FİZ.9.4.2-genlesme: Katılarda Isıl Genleşme: Çubuk, Bimetal Şerit ve Halka–Küre
 */
import { CONST, clamp, lerp, deg2rad, fmt } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { drawInstrumentPill } from './g9_visual_kit.js';

const G = CONST.g || 10;

/* ============================================================================
 * Shared Helpers
 * ============================================================================ */

function drawBadgeBox(ctx, x, y, w, h, text, accent, isDark, passed = true) {
  ctx.save();
  ctx.fillStyle = passed
    ? (isDark ? 'rgba(16, 185, 129, 0.20)' : 'rgba(16, 185, 129, 0.14)')
    : (isDark ? 'rgba(245, 158, 11, 0.20)' : 'rgba(245, 158, 11, 0.15)');
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - w * 0.5, y - h * 0.5, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
  ctx.font = '700 11px "Outfit", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

const pendulumVariables = { mass: 'Kütle', length: 'İp boyu', angle: 'Açı' };

function pendulumTrialKey(st) {
  // Only the selected independent variable may differ between the two trials.
  const fixed = Object.keys(pendulumVariables).filter(id => id !== st.hypothesis);
  return [st.hypothesis, st.resolution, ...fixed.map(id => st[id])].join('|');
}

function restartPendulum(st) {
  st.phase = 0;
  st.cycles = 0;
  st.comparison = null;
  if (st.referenceTrial?.key !== pendulumTrialKey(st)) st.referenceTrial = null;
}

function recordPendulumTrial(st, period) {
  const resolution = Number(st.resolution);
  const trial = {
    key: pendulumTrialKey(st),
    value: Number(st[st.hypothesis]),
    ticks: Math.round(period / resolution)
  };
  const first = st.referenceTrial;
  if (!first || first.key !== trial.key) {
    st.referenceTrial = trial;
    return;
  }
  if (first.value === trial.value) return;
  if (st.hypothesis === 'length') {
    st.comparison = first.ticks === trial.ticks
      ? 'Fark ölçülemedi. Daha hassas kronometreyle tekrar dene.'
      : 'İp boyu arttıkça ölçülen periyot arttı.';
  } else {
    st.comparison = st.hypothesis === 'angle'
      ? 'Küçük açı modelinde açı değişti, periyot aynı kaldı.'
      : 'Kütle değişti, ölçülen periyot aynı kaldı.';
  }
}

function pendulumFeedback(st) {
  if (!pendulumVariables[st.hypothesis]) return 'Önce bir hipotez seç.';
  if (st.comparison) return st.comparison;
  if (!st.referenceTrial) return 'İlk ölçüm için bir tam salınım bekle.';
  if (st.referenceTrial.value === Number(st[st.hypothesis])) {
    return 'Yalnızca seçtiğin değişkeni değiştir.';
  }
  return 'İkinci ölçüm için bir tam salınım bekle.';
}

const CAPILLARY_LIQUIDS = {
  water: {
    name: 'Saf Su',
    rho: 1000,
    gamma20: 0.0728,
    dGammaDT: -0.000155,
    thetaDeg: 0,
    colorTop: '#38bdf8',
    colorBot: '#0284c7',
    meniscus: 'concave',
    relation: 'Adezyon > Kohezyon (İçbükey • Yükselme)'
  },
  alcohol: {
    name: 'Etil Alkol',
    rho: 789,
    gamma20: 0.0223,
    dGammaDT: -0.000083,
    thetaDeg: 0,
    colorTop: '#a78bfa',
    colorBot: '#6d28d9',
    meniscus: 'concave',
    relation: 'Adezyon > Kohezyon (İçbükey • Yükselme)'
  },
  mercury: {
    name: 'Cıva (Hg)',
    rho: 13546,
    gamma20: 0.4865,
    dGammaDT: -0.000205,
    thetaDeg: 140,
    colorTop: '#cbd5e1',
    colorBot: '#64748b',
    meniscus: 'convex',
    relation: 'Kohezyon > Adezyon (Dışbükey • Alçalma)'
  }
};

function evalCapillary(liquidKey, radiusMm, tempC) {
  const liq = CAPILLARY_LIQUIDS[liquidKey] || CAPILLARY_LIQUIDS.water;
  const T = clamp(Number(tempC) || 20, 10, 80);
  const rMm = clamp(Number(radiusMm) || 0.5, 0.3, 1.5);
  const gamma = Math.max(0.005, liq.gamma20 + liq.dGammaDT * (T - 20));
  const cosTheta = Math.cos(deg2rad(liq.thetaDeg));
  const h1_m = (2 * gamma * cosTheta) / (liq.rho * G * (rMm * 1e-3));
  const h1_mm = h1_m * 1000;
  return {
    liq,
    gamma,
    cosTheta,
    h1_mm,
    h2_mm: h1_mm / 2,
    h3_mm: h1_mm / 3
  };
}

const EXPANSION_METALS = {
  steel: { name: 'Çelik', alpha: 12e-6, colorA: '#94a3b8', colorB: '#475569' },
  copper: { name: 'Bakır', alpha: 17e-6, colorA: '#fb923c', colorB: '#c2410c' },
  aluminum: { name: 'Alüminyum', alpha: 23e-6, colorA: '#e2e8f0', colorB: '#94a3b8' }
};

export const GRADE9_CURRICULUM_ADDITIONS = [
  /* =========================================================================
   * 1. FİZ.9.1.1-yontem — Bilimsel Yöntem, Kontrollü Deney ve Ölçme Duyarlılığı
   * ========================================================================= */
  {
    code: 'FİZ.9.1.1-yontem',
    outcomeCode: 'FİZ.9.1.1',
    supplementary: true,
    grade: 9,
    theme: 'Fizik Bilimi ve Kariyer Keşfi',
    mode: '2d',
    title: 'Bilimsel Yöntem, Kontrollü Deney ve Ölçme Duyarlılığı',
    formula: 'T = 2π √(L / g)',
    skill: 'FBAB5 • Kontrollü Deney ve Değişken Kontrolü',
    outcome: 'Bir hipotezi test etmek için bağımsız, bağımlı ve sabit tutulan değişkenleri belirler; ölçme aracının duyarlılığının bağıl hataya etkisini analiz eder.',
    context: 'Hipotez: "Basit sarkacın salınım periyodu kütleye mi, ip boyuna mı, yoksa küçük başlangıç açısına mı bağlıdır?" Değişkenleri tek tek değiştirip farklı kronometre duyarlılıklarıyla ölçüm yaparak bilimsel sonuca ulaşın.',
    guide: [
      '1. Tahmin et: Deneye başlamadan önce "Hipotezin" menüsünden sarkaç periyodunu etkilediğini düşündüğün değişkeni seç.',
      '2. Gözle: Bir tam salınım ölç. Yalnızca hipotezindeki değişkeni değiştirerek ikinci bir tam salınım ölç.',
      '3. Açıkla: İki periyodu karşılaştır. Farklı kronometre çözünürlükleriyle deneyi tekrarla ve yuvarlama hatasını yorumla.'
    ],
    steps: [
      'Tahmin Et: Ölçüm yapmadan önce periyodun kütleye, ip boyuna mı yoksa küçük açıya mı bağlı olduğuna dair hipotez seç.',
      'Gözle (Kontrollü Deney): Bir tam salınım ölç. Yalnızca hipotezindeki değişkeni değiştir ve bir tam salınım daha ölç.',
      'Açıkla: Kronometre duyarlılığını ±0.1 s, ±0.01 s ve ±0.001 s yapıp topladığın verilerle hipotezinin doğrulanıp doğrulanmadığını açıkla.'
    ],
    misconception: 'Farklı kütlelerle ölçüm yaparken ip uzunluğunu ve bırakma açısını nasıl seçmelisin?',
    boundary: 'Ek (destekleyici) modül: Çekirdek MEB TYMM FİZ.9.1.1 kazanımına ek olarak kontrollü deney ve ölçme duyarlılığı pratiği sunar. Küçük açılar (θ ≤ 20°), sürtünmesiz ortam ve kütlesiz ip varsayılır; hesaplama kolaylığı için g = 10 m/s² alınır (gerçek Dünya ortalaması ≈ 9,81 m/s²).',
    sources: [
      { label: 'MEB TYMM — 9. Sınıf Fizik 1. Ünite (FİZ.9.1.1)', url: 'https://tymm.meb.gov.tr/fizik-dersi/unite/43' }
    ],
    legend: [
      { color: PALETTE.cyan, label: 'Bağımsız Değişken: İp Boyu (L)' },
      { color: PALETTE.amber, label: 'Kontrol Değişkeni: Kütle (m)' },
      { color: PALETTE.emerald, label: 'Bağımlı Değişken: Periyot (T)' }
    ],
    controls: [
      {
        id: 'hypothesis',
        label: 'Hipotezin',
        type: 'select',
        default: 'none',
        options: [
          { value: 'none', label: 'Hipotez seç (tahmin et)...' },
          { value: 'mass', label: 'Kütle arttıkça periyot değişir' },
          { value: 'length', label: 'İp boyu arttıkça periyot artar' },
          { value: 'angle', label: 'Küçük açı (≤ 20°) periyodu değiştirir' }
        ]
      },
      { id: 'length', label: 'İp Boyu', min: 0.4, max: 2.4, step: 0.1, default: 1.0, unit: 'm' },
      { id: 'mass', label: 'Sarkaç Kütlesi', min: 0.2, max: 2.0, step: 0.2, default: 1.0, unit: 'kg' },
      { id: 'angle', label: 'Başlangıç Açısı', min: 5, max: 20, step: 1, default: 12, unit: '°' },
      {
        id: 'resolution',
        label: 'Kronometre Duyarlılığı',
        type: 'select',
        default: 0.01,
        options: [
          { value: 0.1, label: '0.1 s (Kaba Kronometre)' },
          { value: 0.01, label: '0.01 s (Standart Dijital)' },
          { value: 0.001, label: '0.001 s (Hassas Fotokapı)' }
        ]
      }
    ],
    presets: [
      { label: 'Kütle Testi A', values: { length: 1.0, mass: 0.4, angle: 12, resolution: 0.01 } },
      { label: 'Kütle Testi B', values: { length: 1.0, mass: 1.8, angle: 12, resolution: 0.01 } },
      { label: 'Baz İp Boyu', values: { length: 0.5, mass: 1.0, angle: 12, resolution: 0.001 } },
      { label: '4× İp Boyu', values: { length: 2.0, mass: 1.0, angle: 12, resolution: 0.001 } },
      { label: 'Kaba Ölçüm', values: { length: 1.2, mass: 1.0, angle: 15, resolution: 0.1 } }
    ],
    probe: {
      question: 'Bir öğrenci basit sarkacın periyodunun ip boyuna bağlılığını araştırırken hangi değişkeni bağımsız, hangisini sabit tutulan (kontrol) değişken seçmelidir?',
      options: [
        'Bağımsız: İp boyu, Sabit tutulan: Kütle ve başlangıç açısı',
        'Bağımsız: Periyot, Sabit tutulan: İp boyu',
        'Bağımsız: Kütle, Sabit tutulan: Periyot',
        'Tüm değişkenler aynı anda değiştirilmelidir'
      ],
      correct: 0,
      explanation: 'Kontrollü deneyde yalnızca etkisi araştırılan tek bir değişken (bağımsız değişken: ip boyu) değiştirilir; kütle ve başlangıç açısı sabit tutulur.'
    },
    init(st) {
      restartPendulum(st);
    },
    onControlChange(st, id) {
      if (id !== 'scrub') restartPendulum(st);
    },
    update(st, dt) {
      const L = clamp(Number(st.length) || 1.0, 0.4, 2.4);
      const omega = Math.sqrt(G / L);
      const previousCycles = st.cycles;
      st.phase = (st.phase || 0) + omega * dt;
      st.cycles = Math.floor(st.phase / (Math.PI * 2) + 1e-10);
      if (previousCycles === 0 && st.cycles >= 1 && pendulumVariables[st.hypothesis]) {
        recordPendulumTrial(st, 2 * Math.PI / omega);
      }
    },
    measure(st) {
      const L = clamp(Number(st.length) || 1.0, 0.4, 2.4);
      const m = clamp(Number(st.mass) || 1.0, 0.2, 2.0);
      const ang = clamp(Number(st.angle) || 12, 5, 20);
      const res = clamp(Number(st.resolution) || 0.01, 0.001, 0.1);
      const decimals = res <= 0.001 ? 3 : (res <= 0.01 ? 2 : 1);
      const tTrue = 2 * Math.PI * Math.sqrt(L / G);
      const tMeas = Math.round(tTrue / res) * res;
      const relErr = (Math.abs(tMeas - tTrue) / tTrue) * 100;
      return {
        metrics: [
          { label: 'Ölçülen Periyot (T)', value: fmt(tMeas, decimals), unit: 's' },
          { label: 'Gerçek Periyot', value: fmt(tTrue, 3), unit: 's' },
          { label: 'Bağıl Ölçüm Hatası', value: fmt(relErr, 2), unit: '%' },
          { label: 'Kontrollü deney', value: pendulumFeedback(st), unit: '' }
        ],
        headers: ['İp Boyu L (m)', 'Kütle m (kg)', 'Açı θ (°)', 'Duyarlılık (s)', 'Ölçülen T (s)', 'Bağıl Hata (%)'],
        row: [fmt(L, 1), fmt(m, 1), fmt(ang, 0), String(res), fmt(tMeas, decimals), fmt(relErr, 2)],
        plot: {
          title: 'İp Boyu ve Periyot',
          xLabel: 'İp Boyu L (m)',
          yLabel: 'Periyot T (s)',
          xMin: 0.4,
          xMax: 2.4,
          yMin: 1.0,
          yMax: 3.4,
          color: PALETTE.emerald,
          curveFn: (lv) => 2 * Math.PI * Math.sqrt(lv / G),
          point: { x: L, y: tTrue }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0.1, 16);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const L = clamp(Number(st.length) || 1.0, 0.4, 2.4);
      const m = clamp(Number(st.mass) || 1.0, 0.2, 2.0);
      const theta0 = deg2rad(clamp(Number(st.angle) || 12, 5, 20));
      const res = clamp(Number(st.resolution) || 0.01, 0.001, 0.1);
      const decimals = res <= 0.001 ? 3 : (res <= 0.01 ? 2 : 1);
      const tTrue = 2 * Math.PI * Math.sqrt(L / G);
      const tMeas = Math.round(tTrue / res) * res;
      const relErr = (Math.abs(tMeas - tTrue) / tTrue) * 100;
      const theta = theta0 * Math.cos(st.phase || 0);

      lab.drawLabBench(-3.2, -7.6, 7.6, { thickness: 0.42, ticks: true });

      // Pendulum stand
      const pivotX = -2.2;
      const pivotY = 2.45;
      const standX = -5.2;
      lab.drawRetortStand(standX, -3.18, pivotY + 3.40, {
        footWidth: 2.35,
        footOffset: 0.45,
        rodWidth: 0.18,
        clamps: [{ y: pivotY + 0.06, toX: pivotX + 0.18 }]
      });

      const visL = lerp(1.65, 4.55, (L - 0.4) / 2.0);
      const bobX = pivotX + visL * Math.sin(theta);
      const bobY = pivotY - visL * Math.cos(theta);
      const bobR = lerp(0.24, 0.48, (m - 0.2) / 1.8);

      const pPivot = lab.toScreen(pivotX, pivotY);
      const pBob = lab.toScreen(bobX, bobY);

      ctx.save();
      // Vertical brushed-aluminum calibration meter-stick anchored beside retort rod
      const pRulTop = lab.toScreen(-4.32, 2.48);
      const pRulBot = lab.toScreen(-4.32, -3.18);
      const rulH = Math.max(20, pRulBot.y - pRulTop.y);
      const rulG = ctx.createLinearGradient(pRulTop.x - 4.5, 0, pRulTop.x + 4.5, 0);
      rulG.addColorStop(0, lab.isDark ? '#475569' : '#94a3b8');
      rulG.addColorStop(0.5, lab.isDark ? '#cbd5e1' : '#f1f5f9');
      rulG.addColorStop(1, lab.isDark ? '#334155' : '#64748b');
      ctx.fillStyle = rulG;
      ctx.strokeStyle = lab.isDark ? '#64748b' : '#475569';
      ctx.lineWidth = 0.9;
      ctx.fillRect(pRulTop.x - 4.5, pRulTop.y, 9, rulH);
      ctx.strokeRect(pRulTop.x - 4.5, pRulTop.y, 9, rulH);
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(pRulTop.x - 5.2, pRulTop.y - 2, 10.4, 4);
      ctx.fillRect(pRulTop.x - 5.2, pRulBot.y - 3, 10.4, 3.5);
      ctx.strokeStyle = lab.isDark ? '#0f172a' : '#334155';
      ctx.lineWidth = 0.85;
      for (let i = 0; i <= 28; i++) {
        const ty = pRulBot.y - 5 - (i / 28) * (rulH - 10);
        const maj = i % 5 === 0;
        ctx.beginPath();
        ctx.moveTo(pRulTop.x + 4.2, ty);
        ctx.lineTo(pRulTop.x + (maj ? -1.5 : 1.0), ty);
        ctx.stroke();
      }

      // Benchtop U-shaped infrared optical photogate beneath equilibrium vertical
      const pBenchEq = lab.toScreen(pivotX, -3.18);
      const gateTriggered = Math.abs(bobX - pivotX) < 0.24;
      const pgBaseG = ctx.createLinearGradient(0, pBenchEq.y - 11, 0, pBenchEq.y);
      pgBaseG.addColorStop(0, '#475569');
      pgBaseG.addColorStop(1, '#0f172a');
      ctx.fillStyle = pgBaseG;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pBenchEq.x - 22, pBenchEq.y - 10, 44, 10, [3, 3, 0, 0]);
      ctx.fill();
      ctx.stroke();
      // Left & right IR turret arms + glowing emitter lenses
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#64748b';
      ctx.beginPath();
      ctx.roundRect(pBenchEq.x - 20, pBenchEq.y - 28, 7, 19, [2, 2, 0, 0]);
      ctx.roundRect(pBenchEq.x + 13, pBenchEq.y - 28, 7, 19, [2, 2, 0, 0]);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = gateTriggered ? '#ef4444' : 'rgba(239, 68, 68, 0.42)';
      ctx.lineWidth = gateTriggered ? 2.0 : 1.1;
      ctx.setLineDash(gateTriggered ? [] : [3, 3]);
      ctx.beginPath();
      ctx.moveTo(pBenchEq.x - 13, pBenchEq.y - 22);
      ctx.lineTo(pBenchEq.x + 13, pBenchEq.y - 22);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = gateTriggered ? '#22d3ee' : '#22c55e';
      ctx.beginPath();
      ctx.arc(pBenchEq.x, pBenchEq.y - 5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      // Brass flange bolts + side BNC socket jack
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(pBenchEq.x - 15, pBenchEq.y - 5, 1.5, 0, Math.PI * 2);
      ctx.arc(pBenchEq.x + 15, pBenchEq.y - 5, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(pBenchEq.x + 21.5, pBenchEq.y - 7.5, 5, 5);

      // Reference vertical dashed line & amplitude arc
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(71, 85, 105, 0.35)';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.4;
      const pVertBot = lab.toScreen(pivotX, pivotY - visL - 0.35);
      ctx.beginPath();
      ctx.moveTo(pPivot.x, pPivot.y);
      ctx.lineTo(pVertBot.x, pVertBot.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Engraved translucent laboratory protractor arc beneath pivot (-30°..+30°)
      const protR = clamp(lab.scale * 0.72, 24, 44);
      const maxSpanRad = (30 * Math.PI) / 180;
      ctx.fillStyle = lab.isDark ? 'rgba(148, 163, 184, 0.09)' : 'rgba(15, 31, 35, 0.05)';
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.40)' : 'rgba(71, 85, 105, 0.36)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pPivot.x, pPivot.y);
      ctx.arc(pPivot.x, pPivot.y, protR, Math.PI * 0.5 - maxSpanRad, Math.PI * 0.5 + maxSpanRad);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      for (let d = -30; d <= 30; d += 5) {
        const ra = Math.PI * 0.5 + (d * Math.PI) / 180;
        const tLen = d % 10 === 0 ? 5.5 : 3;
        ctx.beginPath();
        ctx.moveTo(pPivot.x + Math.cos(ra) * (protR - tLen), pPivot.y + Math.sin(ra) * (protR - tLen));
        ctx.lineTo(pPivot.x + Math.cos(ra) * protR, pPivot.y + Math.sin(ra) * protR);
        ctx.stroke();
      }

      // Oscillation sweep arc + subtle dashed symmetric turning-point ghost bobs
      const rPxGhost = Math.max(4, bobR * lab.scale);
      ctx.strokeStyle = lab.isDark ? 'rgba(56, 189, 248, 0.42)' : 'rgba(15, 107, 99, 0.38)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(pPivot.x, pPivot.y, Math.max(6, visL * lab.scale), Math.PI * 0.5 - theta0, Math.PI * 0.5 + theta0);
      ctx.stroke();
      ctx.strokeStyle = lab.isDark ? 'rgba(245, 158, 11, 0.24)' : 'rgba(180, 83, 9, 0.22)';
      ctx.lineWidth = 1.15;
      ctx.setLineDash([3, 3]);
      for (const sgn of [-1, 1]) {
        const pg = lab.toScreen(pivotX + visL * Math.sin(sgn * theta0), pivotY - visL * Math.cos(sgn * theta0));
        ctx.beginPath();
        ctx.arc(pg.x, pg.y, rPxGhost, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // String
      ctx.strokeStyle = lab.isDark ? '#e2e8f0' : '#334155';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(pPivot.x, pPivot.y);
      ctx.lineTo(pBob.x, pBob.y);
      ctx.stroke();

      // Machined pivot chuck pin
      ctx.fillStyle = lab.isDark ? '#94a3b8' : '#334155';
      ctx.beginPath();
      ctx.roundRect(pPivot.x - 5.5, pPivot.y - 7, 11, 7.5, 2);
      ctx.fill();
      ctx.fillStyle = lab.isDark ? '#2dd4bf' : '#0f6b63';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(pPivot.x, pPivot.y, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Brass/amber pendulum bob (scaled with mass m)
      const rPx = bobR * lab.scale;
      const bobG = ctx.createRadialGradient(pBob.x - rPx * 0.3, pBob.y - rPx * 0.3, 2, pBob.x, pBob.y, rPx);
      bobG.addColorStop(0, '#fde68a');
      bobG.addColorStop(0.55, '#f59e0b');
      bobG.addColorStop(1, '#92400e');
      ctx.fillStyle = bobG;
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.6;
      // Machined brass screw-eyelet bail connecting cord to bob top
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pBob.x, pBob.y - rPx - 2.2, 3.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = bobG;
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(pBob.x, pBob.y, rPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Crisp upper-left metallic specular highlight dot
      ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.beginPath();
      ctx.ellipse(pBob.x - rPx * 0.34, pBob.y - rPx * 0.34, rPx * 0.22, rPx * 0.13, -0.65, 0, Math.PI * 2);
      ctx.fill();

      // Benchtop Digital Chronometer Unit harmonized with okul-lab & midnight
      const pChrono = lab.toScreen(3.9, 0.35);
      const cw = 216;
      const ch = 178;
      const cx0 = pChrono.x - cw * 0.5;
      const cy0 = pChrono.y - ch * 0.5;
      // Shielded coaxial BNC sync cable linking photogate to benchtop chronometer
      const benchScrY = lab.toScreen(0, -3.18).y;
      const bncX = cx0 + 28;
      const bncY = cy0 + ch + 2;
      ctx.strokeStyle = lab.isDark ? '#334155' : '#475569';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(pBenchEq.x + 26, pBenchEq.y - 5);
      ctx.bezierCurveTo(pBenchEq.x + 88, pBenchEq.y - 2, bncX - 42, benchScrY + 1, bncX, bncY + 2);
      ctx.stroke();
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(255, 255, 255, 0.38)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.fillStyle = '#eab308';
      ctx.fillRect(bncX - 3.5, cy0 + ch - 1, 7, 6);

      // Brushed-steel tilt-stand cradle legs & rubber leveling feet grounding chronometer on bench
      if (benchScrY > cy0 + ch + 4) {
        const legH = benchScrY - (cy0 + ch);
        for (const [lxTop, lxBot] of [[cx0 + 44, cx0 + 30], [cx0 + cw - 44, cx0 + cw - 30]]) {
          ctx.strokeStyle = lab.isDark ? '#64748b' : '#475569';
          ctx.lineWidth = 5.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(lxTop, cy0 + ch - 1);
          ctx.lineTo(lxBot, benchScrY - 3);
          ctx.stroke();
          ctx.strokeStyle = lab.isDark ? '#cbd5e1' : '#94a3b8';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.roundRect(lxBot - 11, benchScrY - 5, 22, 5, [2.5, 2.5, 0, 0]);
          ctx.fill();
        }
        // Horizontal stabilizer crossbar strut between cradle legs
        const barY = cy0 + ch + legH * 0.56;
        ctx.strokeStyle = lab.isDark ? '#475569' : '#64748b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx0 + 37, barY);
        ctx.lineTo(cx0 + cw - 37, barY);
        ctx.stroke();
      }

      // Top tactile start/stop and reset crown push-buttons with knurled grip grooves
      ctx.fillStyle = lab.isDark ? '#14b8a6' : '#0f6b63';
      ctx.beginPath(); ctx.roundRect(cx0 + 28, cy0 - 7, 30, 8, [3, 3, 0, 0]); ctx.fill();
      ctx.fillStyle = lab.isDark ? '#475569' : '#94a3b8';
      ctx.beginPath(); ctx.roundRect(cx0 + cw - 58, cy0 - 7, 30, 8, [3, 3, 0, 0]); ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 0.8;
      for (let gx = 4; gx <= 26; gx += 4.4) {
        ctx.beginPath();
        ctx.moveTo(cx0 + 28 + gx, cy0 - 6); ctx.lineTo(cx0 + 28 + gx, cy0 - 1);
        ctx.moveTo(cx0 + cw - 58 + gx, cy0 - 6); ctx.lineTo(cx0 + cw - 58 + gx, cy0 - 1);
        ctx.stroke();
      }
      // Subtle elevation shadow + chassis
      ctx.fillStyle = lab.isDark ? 'rgba(2, 6, 23, 0.38)' : 'rgba(15, 31, 35, 0.07)';
      ctx.beginPath(); ctx.roundRect(cx0, cy0 + 3, cw, ch, 12); ctx.fill();
      ctx.fillStyle = lab.isDark ? '#0f1928' : '#ffffff';
      ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.22)' : '#b4c7c3';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(cx0, cy0, cw, ch, 12); ctx.fill(); ctx.stroke();
      // Recessed corner chassis micro-screws
      for (const [sxC, syC] of [
        [cx0 + 8, cy0 + 8], [cx0 + cw - 8, cy0 + 8],
        [cx0 + 8, cy0 + ch - 8], [cx0 + cw - 8, cy0 + ch - 8]
      ]) {
        ctx.fillStyle = lab.isDark ? '#475569' : '#94a3b8';
        ctx.beginPath();
        ctx.arc(sxC, syC, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Header + subtle phase-synced active LED indicator
      const ledOn = Math.cos(theta * 3) > 0;
      ctx.fillStyle = ledOn ? (lab.isDark ? '#2dd4bf' : '#0f6b63') : (lab.isDark ? '#334155' : '#cbd5e1');
      ctx.beginPath(); ctx.arc(cx0 + 18, cy0 + 16, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = lab.isDark ? '#94a3b8' : '#4c6268';
      ctx.font = '700 9.5px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`DİJİTAL KRONOMETRE (±${res} s)`, pChrono.x + 4, cy0 + 19);

      // Recessed LCD readout screen (live cycle stopwatch + locked cycle readout)
      const cycleDone = (st.cycles || 0) >= 1;
      const cycleFrac = clamp(((st.phase || 0) % (Math.PI * 2)) / (Math.PI * 2), 0, 1);
      const liveElapsed = cycleFrac * tTrue;
      const lcdVal = cycleDone ? tMeas : Math.round(liveElapsed / res) * res;
      ctx.fillStyle = lab.isDark ? '#062019' : '#ecfdf5';
      ctx.strokeStyle = cycleDone
        ? (lab.isDark ? 'rgba(52, 211, 153, 0.72)' : '#10b981')
        : (lab.isDark ? 'rgba(20, 184, 166, 0.45)' : '#86c5b8');
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(cx0 + 16, cy0 + 30, cw - 32, 52, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = cycleDone
        ? (lab.isDark ? '#34d399' : '#0f5132')
        : (lab.isDark ? '#67e8f9' : '#0369a1');
      ctx.font = '700 23px "JetBrains Mono", ui-monospace, Menlo, monospace';
      ctx.fillText(`${fmt(lcdVal, decimals)} s`, pChrono.x, cy0 + 57);
      // Cycle sweep progress bar at bottom edge of LCD
      ctx.fillStyle = lab.isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(15, 23, 42, 0.08)';
      ctx.fillRect(cx0 + 22, cy0 + 73, cw - 44, 4);
      ctx.fillStyle = cycleDone ? PALETTE.emerald : PALETTE.cyan;
      ctx.fillRect(cx0 + 22, cy0 + 73, (cw - 44) * (cycleDone ? 1 : cycleFrac), 4);

      ctx.fillStyle = c.text;
      ctx.font = '600 11px "Outfit", system-ui, sans-serif';
      ctx.fillText(cycleDone ? `Gerçek T = ${fmt(tTrue, 3)} s (Kilitli)` : '1. Salınım ölçülüyor...', pChrono.x, cy0 + 101);
      ctx.fillStyle = relErr < 0.5 ? (lab.isDark ? '#34d399' : '#0f6b63') : PALETTE.amber;
      ctx.fillText(`Bağıl Hata: %${fmt(relErr, 2)}`, pChrono.x, cy0 + 120);
      ctx.fillStyle = lab.isDark ? '#94a3b8' : '#4c6268';
      ctx.fillText(`Salınım Sayısı: ${st.cycles || 0}`, pChrono.x, cy0 + 139);

      const trialCount = st.comparison ? 2 : st.referenceTrial ? 1 : 0;
      const variable = pendulumVariables[st.hypothesis] || 'Hipotez';
      ctx.fillStyle = c.text;
      ctx.fillText(`${variable} · Ölçüm ${trialCount}/2`, pChrono.x, cy0 + 160);
      ctx.restore();

      // Compact benchtop Trial 1 vs Trial 2 comparison slip when a hypothesis is active
      if (pendulumVariables[st.hypothesis] && st.referenceTrial) {
        const unitMap = { mass: 'kg', length: 'm', angle: '°' };
        const uStr = unitMap[st.hypothesis] || '';
        const t1 = fmt(st.referenceTrial.value, st.hypothesis === 'angle' ? 0 : 1);
        const t1Per = fmt(st.referenceTrial.ticks * res, decimals);
        const curV = fmt(st[st.hypothesis], st.hypothesis === 'angle' ? 0 : 1);
        const pSlip = lab.toScreen(3.9, -2.52);
        drawInstrumentPill(
          ctx,
          pSlip.x,
          pSlip.y,
          `Deneme 1: ${t1}${uStr}→${t1Per}s`,
          st.comparison ? `Deneme 2: ${curV}${uStr}→${fmt(tMeas, decimals)}s` : `${curV}${uStr} bekleniyor`,
          { accent: st.comparison ? PALETTE.emerald : PALETTE.cyan, dark: lab.isDark }
        );
      }

      const pTop = lab.toScreen(0, lab.width < 520 ? 4.35 : 3.55);
      const complete = Boolean(st.comparison);
      drawBadgeBox(ctx, pTop.x, pTop.y, Math.min(490, Math.max(220, lab.width - 36)), 28,
        pendulumFeedback(st), complete ? PALETTE.emerald : PALETTE.amber, lab.isDark, complete);

      lab.queueLabel(`L = ${fmt(L, 1)} m`, pivotX - 1.35, pivotY - visL * 0.5, { color: PALETTE.cyan });
      lab.queueLabel(`m = ${fmt(m, 1)} kg`, bobX, bobY - bobR - 0.35, { color: PALETTE.amber });
      lab.queueLabel(`θ₀ = ${fmt(st.angle, 0)}°`, pivotX + 0.85, pivotY - 0.55, { color: c.text });
      lab.registerScrubHandle(
        'pend_length',
        pivotX,
        pivotY - visL * 0.5,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.length;
          st.length = clamp(Number((Math.round((base + dyPx / 90) * 10) / 10).toFixed(1)), 0.4, 2.4);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'y', hint: '↕ İp boyu L (m)', getValue: () => st.length }
      );
      lab.registerScrubHandle(
        'pend_angle',
        bobX,
        bobY,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.angle;
          st.angle = clamp(Math.round(base + dxPx / 12), 5, 20);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ Açı θ₀ (°)', getValue: () => st.angle }
      );
      lab.registerScrubHandle(
        'pend_mass',
        bobX + 0.9,
        bobY,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.mass;
          st.mass = clamp(Number((Math.round((base - dyPx / 100) * 5) / 5).toFixed(1)), 0.2, 2.0);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 18, color: PALETTE.emerald, axis: 'y', hint: '↕ Kütle m (kg)', getValue: () => st.mass }
      );
    }
  },

  /* =========================================================================
   * 2. FİZ.9.3.1-adezyon — Adezyon, Kohezyon, Yüzey Gerilimi ve Kılcallık
   * ========================================================================= */
  {
    code: 'FİZ.9.3.1-adezyon',
    outcomeCode: 'FİZ.9.3.1',
    supplementary: true,
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    supports3D: false,
    title: 'Adezyon, Kohezyon, Yüzey Gerilimi ve Kılcallık',
    formula: 'h = (2 γ cosθ) / (ρ g r)',
    skill: 'FBAB8 • Bilimsel Model ve Çıkarım Yapma',
    outcome: 'Adezyon ve kohezyon kuvvetlerinin menisküs şekli ile kılcal borudaki yükselme/alçalma üzerindeki etkisini, boru yarıçapı ve sıcaklığa bağlı olarak analiz eder.',
    context: 'Aynı cam kaba daldırılan r, 2r ve 3r yarıçaplı üç kılcal boruda Su, Etil Alkol ve Cıvanın davranışını karşılaştırın; sıcaklık artışının yüzey gerilimini nasıl düşürdüğünü keşfedin.',
    guide: [
      '1. Su seçiliyken üç borudaki yükseklikleri (h₁, h₂, h₃) karşılaştırın ve en ince boruda yükselmenin en fazla (h ∝ 1/r) olduğunu doğrulayın.',
      '2. Sıvıyı Cıva yapın; Kohezyon > Adezyon olduğu için menisküsün dışbükey döndüğünü ve sıvının boruda alçaldığını (h < 0) gözlemleyin.',
      '3. Sıcaklığı 20 °C’den 80 °C’ye çıkarın; yüzey gerilimi γ azaldığı için kılcal yükselmenin nasıl düştüğünü ölçün.'
    ],
    steps: [
      'Su ve Cıva arasında geçiş yaparak içbükey/dışbükey menisküs ve yükselme/alçalma farkını karşılaştırın.',
      'Referans yarıçapı (r) değiştirip üç boruda h₁ : h₂ : h₃ = 1 : 1/2 : 1/3 oranını doğrulayın.',
      'Sıcaklığı artırarak yüzey geriliminin (γ) azalmasını ve kılcal yüksekliğin düşüşünü inceleyin.'
    ],
    misconception: 'Kılcal boruda her sıvının daima yükseleceği sanılır; oysa Cıva gibi kohezyonu camla yaptığı adezyondan büyük sıvılar boruda yükselmez, aksine alçalır.',
    boundary: 'Boru yarıçapları milimetre düzeyindedir; cam-sıvı temas açısı sabit (Su/Alkol 0°, Cıva 140°) kabul edilir.',
    legend: [
      { color: PALETTE.cyan, label: 'Adezyon (Sıvı–Cam)' },
      { color: PALETTE.amber, label: 'Kohezyon (Sıvı–Sıvı)' },
      { color: PALETTE.emerald, label: 'Kılcal Yükseklik (h ∝ 1/r)' }
    ],
    controls: [
      {
        id: 'liquid',
        label: 'Sıvı Türü',
        type: 'select',
        default: 'water',
        options: [
          { value: 'water', label: 'Saf Su (Adezyon > Kohezyon)' },
          { value: 'alcohol', label: 'Etil Alkol (Düşük γ)' },
          { value: 'mercury', label: 'Cıva (Kohezyon > Adezyon)' }
        ]
      },
      { id: 'radiusMm', label: 'İnce Boru Yarıçapı', min: 0.3, max: 1.5, step: 0.1, default: 0.5, unit: 'mm' },
      { id: 'tempC', label: 'Sıvı Sıcaklığı', min: 10, max: 80, step: 5, default: 20, unit: '°C' }
    ],
    presets: [
      { label: 'Su — Yükselme', values: { liquid: 'water', radiusMm: 0.5, tempC: 20 } },
      { label: 'Sıcak Su — Düşük γ', values: { liquid: 'water', radiusMm: 0.5, tempC: 75 } },
      { label: 'Etil Alkol', values: { liquid: 'alcohol', radiusMm: 0.4, tempC: 20 } },
      { label: 'Cıva — Kılcal Alçalma', values: { liquid: 'mercury', radiusMm: 0.4, tempC: 20 } }
    ],
    probe: {
      question: 'Aynı sıcaklıktaki suya daldırılan r ve 2r yarıçaplı cam kılcal borulardaki yükselme miktarları oranı h₁ / h₂ kaçtır?',
      options: ['1 / 2', '1', '2', '4'],
      correct: 2,
      explanation: 'Jurin yasasına göre h = (2γ cosθ)/(ρgr) olduğundan kılcal yükselme yarıçapla ters orantılıdır: yarıçap yarıya inerse yükselme 2 katına çıkar (h₁ / h₂ = 2).'
    },
    init(st) {
      st.anim = 0;
    },
    update(st, dt) {
      st.anim = (st.anim || 0) + dt;
    },
    measure(st) {
      const rMm = clamp(Number(st.radiusMm) || 0.5, 0.3, 1.5);
      const T = clamp(Number(st.tempC) || 20, 10, 80);
      const res = evalCapillary(st.liquid, rMm, T);
      const isMercury = st.liquid === 'mercury';
      return {
        metrics: [
          { label: 'İnce Boru (r)', value: fmt(res.h1_mm, 1), unit: 'mm' },
          { label: 'Orta / Geniş (2r, 3r)', value: `${fmt(res.h2_mm, 1)} / ${fmt(res.h3_mm, 1)}`, unit: 'mm' },
          { label: 'Yüzey Gerilimi (γ)', value: fmt(res.gamma * 1000, 1), unit: 'mN/m' },
          { label: 'Menisküs', value: isMercury ? 'Dışbükey (Alçalma)' : 'İçbükey (Yükselme)', unit: '' }
        ],
        headers: ['Sıvı', 'T (°C)', 'γ (mN/m)', 'r (mm)', 'h₁ (mm)', 'h₂ (mm)', 'h₃ (mm)'],
        row: [res.liq.name, fmt(T, 0), fmt(res.gamma * 1000, 1), fmt(rMm, 1), fmt(res.h1_mm, 1), fmt(res.h2_mm, 1), fmt(res.h3_mm, 1)],
        plot: {
          title: `Boru Yarıçapı – Yükseklik · ${res.liq.name}`,
          xLabel: 'Boru Yarıçapı r (mm)',
          yLabel: 'Kılcal Yükseklik h (mm)',
          xMin: 0.3,
          xMax: 1.5,
          yMin: isMercury ? -22 : 0,
          yMax: isMercury ? 2 : 55,
          color: isMercury ? PALETTE.amber : PALETTE.cyan,
          curveFn: (rv) => evalCapillary(st.liquid, rv, T).h1_mm,
          point: { x: rMm, y: res.h1_mm }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0.15, 16);
      const ctx = lab.ctx;
      const c = lab.colors;
      const rMm = clamp(Number(st.radiusMm) || 0.5, 0.3, 1.5);
      const T = clamp(Number(st.tempC) || 20, 10, 80);
      const { liq, gamma, h1_mm, h2_mm, h3_mm } = evalCapillary(st.liquid, rMm, T);
      const isMercury = st.liquid === 'mercury';

      lab.drawStudioBay({ mode: 'fluids' });
      lab.drawLabBench(-3.2, -7.6, 7.6, { thickness: 0.42, ticks: true });

      // Wide glass beaker containing reservoir liquid
      const bkL = -5.6;
      const bkR = 1.6;
      const bkBot = -2.98;
      const bkTop = 0.25;
      const surfY = -0.95; // Reservoir liquid free surface in world units
      const pBkTL = lab.toScreen(bkL, bkTop);
      const pBkBR = lab.toScreen(bkR, bkBot);
      const pSurfL = lab.toScreen(bkL + 0.08, surfY);
      const pSurfR = lab.toScreen(bkR - 0.08, surfY);

      ctx.save();
      // Soft contact shadow under glass beaker on bench
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse((pBkTL.x + pBkBR.x) * 0.5, pBkBR.y + 3, (pBkBR.x - pBkTL.x) * 0.49, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle translucent back wall of borosilicate reservoir
      const glassWallG = ctx.createLinearGradient(pBkTL.x, 0, pBkBR.x, 0);
      glassWallG.addColorStop(0, lab.isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(255, 255, 255, 0.55)');
      glassWallG.addColorStop(0.18, lab.isDark ? 'rgba(15, 23, 42, 0.18)' : 'rgba(226, 232, 240, 0.25)');
      glassWallG.addColorStop(0.88, lab.isDark ? 'rgba(15, 23, 42, 0.20)' : 'rgba(226, 232, 240, 0.28)');
      glassWallG.addColorStop(1, lab.isDark ? 'rgba(226, 232, 240, 0.18)' : 'rgba(255, 255, 255, 0.58)');
      ctx.fillStyle = glassWallG;
      ctx.beginPath();
      ctx.roundRect(pBkTL.x, pBkTL.y, pBkBR.x - pBkTL.x, pBkBR.y - pBkTL.y, [2, 2, 10, 10]);
      ctx.fill();

      // Reservoir liquid fill
      const liqG = ctx.createLinearGradient(0, pSurfL.y, 0, pBkBR.y);
      liqG.addColorStop(0, liq.colorTop);
      liqG.addColorStop(1, liq.colorBot);
      ctx.fillStyle = liqG;
      ctx.globalAlpha = isMercury ? 0.92 : 0.74;
      ctx.beginPath();
      ctx.roundRect(pSurfL.x, pSurfL.y, pSurfR.x - pSurfL.x, pBkBR.y - pSurfL.y - 3, [0, 0, 8, 8]);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Liquid surface sheen line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pSurfL.x + 2, pSurfL.y + 1);
      ctx.lineTo(pSurfR.x - 2, pSurfL.y + 1);
      ctx.stroke();

      // Anodized tube holder rail above beaker
      const railL = lab.toScreen(-4.85, 2.15);
      const railR = lab.toScreen(1.05, 1.98);
      const railG = ctx.createLinearGradient(0, railL.y, 0, railR.y);
      railG.addColorStop(0, '#64748b');
      railG.addColorStop(0.45, '#94a3b8');
      railG.addColorStop(1, '#334155');
      ctx.fillStyle = railG;
      ctx.beginPath();
      ctx.roundRect(railL.x, railL.y, railR.x - railL.x, Math.max(7, railR.y - railL.y), 3);
      ctx.fill();

      // Three glass capillary tubes: r, 2r, 3r
      const mmToWorld = 0.062; // 50 mm -> 3.1 world units
      const tubes = [
        { cx: -4.1, halfW: 0.16, hMm: h1_mm, tag: `r (${fmt(rMm, 1)} mm)` },
        { cx: -2.0, halfW: 0.30, hMm: h2_mm, tag: `2r (${fmt(rMm * 2, 1)} mm)` },
        { cx: 0.25, halfW: 0.44, hMm: h3_mm, tag: `3r (${fmt(rMm * 3, 1)} mm)` }
      ];
      const tubeTopY = 2.65;
      const tubeBotY = -2.45;

      tubes.forEach((tb) => {
        const colTopY = clamp(surfY + tb.hMm * mmToWorld, tubeBotY + 0.15, tubeTopY - 0.12);
        const pTL = lab.toScreen(tb.cx - tb.halfW, tubeTopY);
        const pBR = lab.toScreen(tb.cx + tb.halfW, tubeBotY);
        const pColTop = lab.toScreen(tb.cx, colTopY);
        const tw = pBR.x - pTL.x;

        // Clear background inside tube above liquid
        const tubeBgG = ctx.createLinearGradient(pTL.x, 0, pBR.x, 0);
        tubeBgG.addColorStop(0, lab.isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(255, 255, 255, 0.92)');
        tubeBgG.addColorStop(0.5, lab.isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(241, 245, 249, 0.85)');
        tubeBgG.addColorStop(1, lab.isDark ? 'rgba(100, 116, 139, 0.26)' : 'rgba(226, 232, 240, 0.90)');
        ctx.fillStyle = tubeBgG;
        ctx.fillRect(pTL.x, pTL.y, tw, pColTop.y - pTL.y);

        // Liquid column inside tube
        ctx.fillStyle = liqG;
        ctx.globalAlpha = isMercury ? 0.95 : 0.88;
        ctx.beginPath();
        const menDepth = Math.min(12, tw * 0.38);
        if (isMercury) {
          // Convex meniscus (curves UP in center)
          ctx.moveTo(pTL.x, pColTop.y + menDepth * 0.5);
          ctx.quadraticCurveTo(pTL.x + tw * 0.5, pColTop.y - menDepth, pTL.x + tw, pColTop.y + menDepth * 0.5);
        } else {
          // Concave meniscus (curves DOWN in center)
          ctx.moveTo(pTL.x, pColTop.y - menDepth * 0.5);
          ctx.quadraticCurveTo(pTL.x + tw * 0.5, pColTop.y + menDepth, pTL.x + tw, pColTop.y - menDepth * 0.5);
        }
        ctx.lineTo(pTL.x + tw, pBR.y);
        ctx.lineTo(pTL.x, pBR.y);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;

        // Cylindrical glass specular highlight streak along tube
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.fillRect(pTL.x + Math.max(1.5, tw * 0.14), pTL.y + 2, Math.max(1.5, tw * 0.16), pBR.y - pTL.y - 4);

        // Meniscus highlight curve
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        if (isMercury) {
          ctx.moveTo(pTL.x + 1, pColTop.y + menDepth * 0.5);
          ctx.quadraticCurveTo(pTL.x + tw * 0.5, pColTop.y - menDepth, pTL.x + tw - 1, pColTop.y + menDepth * 0.5);
        } else {
          ctx.moveTo(pTL.x + 1, pColTop.y - menDepth * 0.5);
          ctx.quadraticCurveTo(pTL.x + tw * 0.5, pColTop.y + menDepth, pTL.x + tw - 1, pColTop.y - menDepth * 0.5);
        }
        ctx.stroke();

        // Glass tube walls + flared rim lip
        ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.78)' : 'rgba(51, 65, 85, 0.78)';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(pTL.x - 2, pTL.y);
        ctx.lineTo(pTL.x, pTL.y);
        ctx.lineTo(pTL.x, pBR.y);
        ctx.moveTo(pBR.x + 2, pTL.y);
        ctx.lineTo(pBR.x, pTL.y);
        ctx.lineTo(pBR.x, pBR.y);
        ctx.stroke();

        lab.queueLabel(`${fmt(tb.hMm, 1)} mm`, tb.cx, colTopY + (isMercury ? -0.35 : 0.35), {
          color: isMercury ? PALETTE.amber : PALETTE.emerald
        });
        lab.queueLabel(tb.tag, tb.cx, tubeTopY + 0.32, { color: c.text });
      });

      // Outer beaker glass contour + left/right specular reflection strips
      ctx.strokeStyle = lab.isDark ? '#cbd5e1' : '#334155';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pBkTL.x, pBkTL.y);
      ctx.lineTo(pBkTL.x, pBkBR.y - 8);
      ctx.quadraticCurveTo(pBkTL.x, pBkBR.y, pBkTL.x + 8, pBkBR.y);
      ctx.lineTo(pBkBR.x - 8, pBkBR.y);
      ctx.quadraticCurveTo(pBkBR.x, pBkBR.y, pBkBR.x, pBkBR.y - 8);
      ctx.lineTo(pBkBR.x, pBkTL.y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(pBkTL.x + 6, pBkTL.y + 8, 5, pBkBR.y - pBkTL.y - 20);

      // Reservoir reference dashed line (h = 0 mm)
      ctx.strokeStyle = lab.isDark ? 'rgba(248, 250, 252, 0.48)' : 'rgba(15, 23, 42, 0.45)';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(pBkTL.x - 16, pSurfL.y);
      ctx.lineTo(pBkBR.x + 14, pSurfR.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Magnifier Close-up Window on right showing Meniscus + Adhesion/Cohesion Vectors
      const pMag = lab.toScreen(4.6, 0.55);
      const magR = 1.85 * lab.scale;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 5;
      const bezelG = ctx.createLinearGradient(pMag.x - magR, pMag.y - magR, pMag.x + magR, pMag.y + magR);
      bezelG.addColorStop(0, isMercury ? '#fbbf24' : '#38bdf8');
      bezelG.addColorStop(0.5, '#64748b');
      bezelG.addColorStop(1, '#1e293b');
      ctx.fillStyle = bezelG;
      ctx.beginPath();
      ctx.arc(pMag.x, pMag.y, magR + 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const magBgG = ctx.createRadialGradient(pMag.x - magR * 0.25, pMag.y - magR * 0.3, 6, pMag.x, pMag.y, magR);
      magBgG.addColorStop(0, lab.isDark ? '#1e293b' : '#ffffff');
      magBgG.addColorStop(1, lab.isDark ? '#0b1120' : '#e2e8f0');
      ctx.fillStyle = magBgG;
      ctx.strokeStyle = isMercury ? PALETTE.amber : PALETTE.cyan;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(pMag.x, pMag.y, magR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.arc(pMag.x, pMag.y, magR - 2, 0, Math.PI * 2);
      ctx.clip();
      const mw = magR * 1.05;
      // Glass walls inside magnifier
      ctx.fillStyle = lab.isDark ? 'rgba(148, 163, 184, 0.24)' : 'rgba(148, 163, 184, 0.36)';
      ctx.fillRect(pMag.x - magR, pMag.y - magR, magR - mw * 0.5, magR * 2);
      ctx.fillRect(pMag.x + mw * 0.5, pMag.y - magR, magR - mw * 0.5, magR * 2);
      // Liquid inside magnifier
      ctx.fillStyle = liqG;
      ctx.beginPath();
      if (isMercury) {
        ctx.moveTo(pMag.x - mw * 0.5, pMag.y + 18);
        ctx.quadraticCurveTo(pMag.x, pMag.y - 24, pMag.x + mw * 0.5, pMag.y + 18);
      } else {
        ctx.moveTo(pMag.x - mw * 0.5, pMag.y - 18);
        ctx.quadraticCurveTo(pMag.x, pMag.y + 24, pMag.x + mw * 0.5, pMag.y - 18);
      }
      ctx.lineTo(pMag.x + mw * 0.5, pMag.y + magR);
      ctx.lineTo(pMag.x - mw * 0.5, pMag.y + magR);
      ctx.closePath();
      ctx.fill();
      // Lens specular highlight arc
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pMag.x, pMag.y, magR - 10, -Math.PI * 0.82, -Math.PI * 0.45);
      ctx.stroke();
      ctx.restore();

      // Force vectors in magnifier (Adhesion toward glass wall, Cohesion toward liquid center)
      const wallX = 4.6 - 0.92;
      const wallY = 0.55 + (isMercury ? -0.25 : 0.25);
      lab.drawVector(wallX, wallY, -0.82, 0.22, { color: PALETTE.cyan, label: 'F_A' });
      lab.drawVector(wallX, wallY, isMercury ? 0.95 : 0.48, isMercury ? -0.72 : -0.38, { color: PALETTE.amber, label: 'F_K' });

      ctx.restore();

      const pTop = lab.toScreen(0, 3.65);
      drawBadgeBox(
        ctx,
        pTop.x,
        pTop.y,
        460,
        28,
        `${liq.name} (${fmt(T, 0)} °C) • γ = ${fmt(gamma * 1000, 1)} mN/m • ${liq.relation}`,
        isMercury ? PALETTE.amber : PALETTE.cyan,
        lab.isDark,
        !isMercury
      );
      lab.queueLabel('Menisküs Yakın Çekim', 4.6, 2.75, { color: isMercury ? PALETTE.amber : PALETTE.cyan });
      lab.queueLabel(`Temas Açısı θ = ${liq.thetaDeg}°`, 4.6, -1.75, { color: c.text });
      lab.queueLabel('h = 0 (Dış Yüzey)', -6.3, surfY, { color: c.text });
    }
  },

  /* =========================================================================
   * 3. FİZ.9.4.2-genlesme — Katılarda Isıl Genleşme: Çubuk, Bimetal ve Halka–Küre
   * ========================================================================= */
  {
    code: 'FİZ.9.4.2-genlesme',
    outcomeCode: 'FİZ.9.4.2',
    supplementary: true,
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    supports3D: false,
    title: 'Katılarda Isıl Genleşme: Çubuk, Bimetal ve Halka–Küre',
    formula: 'ΔL = L₀ · α · ΔT',
    skill: 'FBAB9 • Deneysel Veri ve Mühendislik Uygulaması',
    outcome: 'Katı maddelerin sıcaklık değişimiyle boyca, yüzeyce ve hacimce genleşmesini malzeme cinsine (α) ve ilk boyuta (L₀) bağlı olarak inceler; bimetal termostat ve halka–küre deneylerini açıklar.',
    context: 'Üç klasik ısıl genleşme deneyini tek laboratuvarda inceleyin: Boyca genleşme çubuğu, bimetal termostat şeridi ve Gravesande halka–küre düzeneği.',
    guide: [
      '1. Çubuk modunda Çelik, Bakır ve Alüminyum seçerek aynı ΔT altında en fazla uzayan metalin α’sı en büyük olan Alüminyum olduğunu görün.',
      '2. Bimetal Termostat modunda sıcaklığı eşik sıcaklığın üstüne çıkarın; şeridin α’sı küçük olan Çelik tarafına bükülerek devreyi nasıl kestiğini gözlemleyin.',
      '3. Halka–Küre modunda küreyi ısıtarak çapının 50.00 mm halka açıklığını aştığı kritik sıcaklıkta halkadan geçemediğini doğrulayın.'
    ],
    steps: [
      'Çubuk modunda farklı metallerin aynı ΔT için uzama miktarlarını (ΔL) karşılaştırın.',
      'Bimetal şerit modunda termostatın devreyi kestiği eşik sıcaklığı metal çiftine göre test edin.',
      'Gravesande halka–küre deneyinde soğuk ve sıcak kürenin halkadan geçiş durumunu inceleyin.'
    ],
    misconception: 'Bimetal şerit ısıtıldığında genleşme katsayısı büyük olan metal tarafına büküleceği sanılır; oysa büyük α’lı metal daha çok uzadığı için şerit α’sı küçük olan metal tarafına doğru bükülür.',
    boundary: 'Doğrusal genleşme katsayısı α verilen sıcaklık aralığında sabit kabul edilir; görsel uzamalar net gözlem için ölçeklendirilmiştir.',
    legend: [
      { color: PALETTE.orange, label: 'Isıtma / Genleşme (ΔT > 0)' },
      { color: PALETTE.cyan, label: 'Soğutma / Büzülme (ΔT < 0)' },
      { color: PALETTE.emerald, label: 'Termostat / Geçiş Durumu' }
    ],
    controls: [
      {
        id: 'mode',
        label: 'Deney Düzeneği',
        type: 'select',
        default: 'rod',
        options: [
          { value: 'rod', label: 'Boyca Genleşme Çubuğu' },
          { value: 'bimetal', label: 'Bimetal Termostat Şeridi' },
          { value: 'ring', label: 'Gravesande Halka–Küre' }
        ]
      },
      {
        id: 'material',
        label: 'Metal Malzeme',
        type: 'select',
        default: 'copper',
        options: [
          { value: 'steel', label: 'Çelik (α = 12×10⁻⁶ /°C)' },
          { value: 'copper', label: 'Bakır (α = 17×10⁻⁶ /°C)' },
          { value: 'aluminum', label: 'Alüminyum (α = 23×10⁻⁶ /°C)' }
        ]
      },
      { id: 'deltaT', label: 'Sıcaklık Değişimi', min: -40, max: 200, step: 5, default: 100, unit: '°C' },
      { id: 'L0', label: 'İlk Boy', min: 0.5, max: 2.0, step: 0.1, default: 1.0, unit: 'm', visibleWhen: (st) => st.mode === 'rod' }
    ],
    presets: [
      { label: 'Çubuk — Alüminyum', values: { mode: 'rod', material: 'aluminum', deltaT: 150, L0: 1.5 } },
      { label: 'Bimetal — Devre Kesildi', values: { mode: 'bimetal', material: 'copper', deltaT: 120, L0: 1.0 } },
      { label: 'Halka–Küre — Soğuk', values: { mode: 'ring', material: 'copper', deltaT: 0, L0: 1.0 } },
      { label: 'Halka–Küre — Sıcak', values: { mode: 'ring', material: 'copper', deltaT: 140, L0: 1.0 } }
    ],
    probe: {
      question: 'Üstte Bakır (α = 17×10⁻⁶ /°C), altta Çelik (α = 12×10⁻⁶ /°C) bulunan bimetal şerit ısıtıldığında hangi yöne bükülür?',
      options: [
        'Yukarıya (Bakır tarafına)',
        'Aşağıya (Çelik tarafına)',
        'Bükülmez, yalnızca düz uzar',
        'Önce yukarı sonra aşağı bükülür'
      ],
      correct: 1,
      explanation: 'Bakırın genleşme katsayısı çelikten büyük olduğu için ısındığında bakır daha çok uzar ve şerit daha az uzayan çelik tarafına (aşağıya) doğru bükülür.'
    },
    init(st) {
      st.phase = 0;
      st.ringDrop = 0;
    },
    onControlChange(st) {
      st.ringDrop = 0;
    },
    update(st, dt) {
      st.phase = (st.phase || 0) + dt;
      if ((st.mode || 'rod') === 'ring') {
        st.ringDrop = Math.min(1, (st.ringDrop || 0) + dt / 1.25);
      }
    },
    measure(st) {
      const mode = st.mode || 'rod';
      const mat = EXPANSION_METALS[st.material] || EXPANSION_METALS.copper;
      const dT = clamp(Number(st.deltaT) ?? 100, -40, 200);
      const L0 = clamp(Number(st.L0) || 1.0, 0.5, 2.0);

      if (mode === 'rod') {
        const dLMm = L0 * mat.alpha * dT * 1000;
        return {
          metrics: [
            { label: 'Boy Değişimi (ΔL)', value: fmt(dLMm, 2), unit: 'mm' },
            { label: 'Son Boy (L)', value: fmt(L0 * 1000 + dLMm, 2), unit: 'mm' },
            { label: 'Genleşme Katsayısı (α)', value: fmt(mat.alpha * 1e6, 0), unit: '×10⁻⁶ /°C' },
            { label: 'Durum', value: dT > 0 ? 'Genleşme' : (dT < 0 ? 'Büzülme' : 'Denge'), unit: '' }
          ],
          headers: ['Malzeme', 'L₀ (m)', 'ΔT (°C)', 'ΔL (mm)'],
          row: [mat.name, fmt(L0, 1), fmt(dT, 0), fmt(dLMm, 2)],
          plot: {
            title: `Boyca Genleşme · ${mat.name}`,
            xLabel: 'Sıcaklık Değişimi ΔT (°C)',
            yLabel: 'Boy Değişimi ΔL (mm)',
            xMin: -40,
            xMax: 200,
            yMin: -2.0,
            yMax: 10.0,
            color: PALETTE.orange,
            curveFn: (tv) => L0 * mat.alpha * tv * 1000,
            point: { x: dT, y: dLMm }
          }
        };
      }

      if (mode === 'bimetal') {
        const topMat = st.material === 'steel' ? EXPANSION_METALS.aluminum : mat;
        const botMat = EXPANSION_METALS.steel;
        const dAlpha = topMat.alpha - botMat.alpha;
        const deflectMm = dAlpha * dT * 1.4e4; // representative tip deflection in mm
        const threshDT = 6.0 / (dAlpha * 1.4e4);
        const circuitOpen = deflectMm >= 6.0;
        return {
          metrics: [
            { label: 'Üst / Alt Metal', value: `${topMat.name} / ${botMat.name}`, unit: '' },
            { label: 'Uç Sapması', value: fmt(deflectMm, 2), unit: 'mm' },
            { label: 'Bükülme Yönü', value: dT > 0 ? 'Çelik Tarafı (Aşağı)' : (dT < 0 ? `${topMat.name} Tarafı (Yukarı)` : 'Düz'), unit: '' },
            { label: 'Termostat Devresi', value: circuitOpen ? `KESİLDİ (Eşik ≈ ${fmt(threshDT, 0)} °C)` : `KAPALI (Eşik ≈ ${fmt(threshDT, 0)} °C)`, unit: '' }
          ],
          headers: ['Çift', 'ΔT (°C)', 'Sapma (mm)', 'Devre'],
          row: [`${topMat.name}/${botMat.name}`, fmt(dT, 0), fmt(deflectMm, 2), circuitOpen ? 'Açık' : 'Kapalı'],
          plot: {
            title: `Bimetal Sapma – Sıcaklık · ${topMat.name} ve ${botMat.name}`,
            xLabel: 'Sıcaklık Değişimi ΔT (°C)',
            yLabel: 'Uç Sapması (mm)',
            xMin: -40,
            xMax: 200,
            yMin: -8,
            yMax: 35,
            color: PALETTE.amber,
            curveFn: (tv) => dAlpha * tv * 1.4e4,
            point: { x: dT, y: deflectMm }
          }
        };
      }

      // Gravesande Ring & Ball
      const dRing = 50.00;
      const d0 = 49.94;
      const dBall = d0 * (1 + mat.alpha * dT);
      const passes = dBall < dRing;
      return {
        metrics: [
          { label: 'Küre Çapı (D)', value: fmt(dBall, 3), unit: 'mm' },
          { label: 'Halka İç Çapı', value: fmt(dRing, 2), unit: 'mm' },
          { label: 'Açıklık (Dₕ − D)', value: fmt(dRing - dBall, 3), unit: 'mm' },
          { label: 'Geçiş Durumu', value: passes ? 'HALKADAN GEÇER' : 'GEÇEMEZ (Takılır)', unit: '' }
        ],
        headers: ['Malzeme', 'ΔT (°C)', 'Küre Çapı (mm)', 'Durum'],
        row: [mat.name, fmt(dT, 0), fmt(dBall, 3), passes ? 'Geçer' : 'Geçemez'],
        plot: {
          title: `Küre Çapı – Sıcaklık Değişimi · ${mat.name}`,
          xLabel: 'Sıcaklık Değişimi ΔT (°C)',
          yLabel: 'Küre Çapı D (mm)',
          xMin: -40,
          xMax: 200,
          yMin: 49.85,
          yMax: 50.25,
          color: passes ? PALETTE.emerald : PALETTE.red,
          curveFn: (tv) => d0 * (1 + mat.alpha * tv),
          point: { x: dT, y: dBall }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0.1, 16);
      const ctx = lab.ctx;
      const c = lab.colors;
      const mode = st.mode || 'rod';
      const mat = EXPANSION_METALS[st.material] || EXPANSION_METALS.copper;
      const dT = clamp(Number(st.deltaT) ?? 100, -40, 200);
      const L0 = clamp(Number(st.L0) || 1.0, 0.5, 2.0);
      const t = st.phase || 0;

      lab.drawLabBench(-3.1, -7.6, 7.6, { thickness: 0.42, ticks: true });

      if (mode === 'rod') {
        const dLMm = L0 * mat.alpha * dT * 1000;
        const leftX = -5.6;
        const rodY = 0.35;
        const baseVisL = lerp(4.2, 7.4, (L0 - 0.5) / 1.5);
        const visDelta = clamp(dLMm * 0.22, -0.6, 1.85);
        const rightX = leftX + baseVisL + visDelta;

        // Fixed anchor clamp on left
        lab.drawBlock(leftX - 0.35, -1.25, 0.72, 3.7, { color: '#334155' });
        lab.drawBlock(leftX - 0.35, -2.95, 1.4, 0.26, { color: '#1e293b' });

        // Roller support near right end
        const rolX = leftX + baseVisL - 0.4;
        lab.drawBlock(rolX, -1.55, 0.35, 3.1, { color: '#475569' });

        const pRL = lab.toScreen(leftX, rodY + 0.32);
        const pRR = lab.toScreen(rightX, rodY - 0.32);
        const pOrigR = lab.toScreen(leftX + baseVisL, rodY);

        ctx.save();
        // Metal rod with thermal tint
        const rodG = ctx.createLinearGradient(0, pRL.y, 0, pRR.y);
        rodG.addColorStop(0, dT > 40 ? '#fca5a5' : (dT < 0 ? '#bae6fd' : mat.colorA));
        rodG.addColorStop(0.5, mat.colorA);
        rodG.addColorStop(1, mat.colorB);
        ctx.fillStyle = rodG;
        ctx.strokeStyle = lab.isDark ? '#e2e8f0' : '#334155';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(pRL.x, pRL.y, pRR.x - pRL.x, pRR.y - pRL.y, 4);
        ctx.fill();
        ctx.stroke();

        // Original length reference dashed line
        ctx.strokeStyle = PALETTE.cyan;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pOrigR.x, pRL.y - 18);
        ctx.lineTo(pOrigR.x, pRR.y + 18);
        ctx.stroke();
        ctx.setLineDash([]);

        // Heater flames or ice blocks underneath rod
        for (let i = 0; i < 4; i++) {
          const fx = lerp(leftX + 0.9, leftX + baseVisL - 0.8, i / 3);
          const pf = lab.toScreen(fx, rodY - 0.85);
          if (dT > 0) {
            const fh = 12 + (dT / 200) * 20 + Math.sin(t * 14 + i) * 3;
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.ellipse(pf.x, pf.y, 7, fh * 0.55, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.ellipse(pf.x, pf.y + 2, 3.5, fh * 0.3, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (dT < 0) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 1.2;
            ctx.fillRect(pf.x - 10, pf.y - 6, 20, 14);
            ctx.strokeRect(pf.x - 10, pf.y - 6, 20, 14);
          }
        }
        ctx.restore();

        lab.drawAnalogGauge(5.35, 1.15, 1.12, dLMm, 10, 'Mikrometre', 'mm', dT >= 0 ? PALETTE.orange : PALETTE.cyan, true);
        const pTop = lab.toScreen(0, 3.45);
        drawBadgeBox(
          ctx,
          pTop.x,
          pTop.y,
          440,
          28,
          `${mat.name} (α=${fmt(mat.alpha * 1e6, 0)}×10⁻⁶) | L₀=${fmt(L0, 1)} m | ΔT=${fmt(dT, 0)} °C → ΔL = ${fmt(dLMm, 2)} mm`,
          dT >= 0 ? PALETTE.orange : PALETTE.cyan,
          lab.isDark,
          true
        );
        lab.queueLabel('Sabit Mesnet', leftX - 0.35, 1.1, { color: c.text });
        lab.queueLabel(`ΔL = ${fmt(dLMm, 2)} mm (Görsel 100×)`, rightX, rodY + 0.95, { color: dT >= 0 ? PALETTE.orange : PALETTE.cyan });
      } else if (mode === 'bimetal') {
        const topMat = st.material === 'steel' ? EXPANSION_METALS.aluminum : mat;
        const botMat = EXPANSION_METALS.steel;
        const dAlpha = topMat.alpha - botMat.alpha;
        const deflectMm = dAlpha * dT * 1.4e4;
        const threshDT = 6.0 / (dAlpha * 1.4e4);
        const bend = clamp((dAlpha * dT) * 1450, -0.85, 2.35);
        const circuitOpen = deflectMm >= 6.0;

        // Left mounting post
        const anchorX = -5.2;
        const anchorY = 0.65;
        lab.drawBlock(anchorX - 0.3, -1.2, 0.65, 3.8, { color: '#334155' });

        // Draw curved bimetal strip from anchorX to right
        const segs = 28;
        const stripLen = 6.8;
        const tipX = anchorX + stripLen;
        const tipY = anchorY - bend * 0.95;

        ctx.save();
        // Top metal layer (larger alpha)
        ctx.strokeStyle = topMat.colorA;
        ctx.lineWidth = 10;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const wx = anchorX + u * stripLen;
          const wy = anchorY + 0.11 - bend * u * u * 0.95;
          const p = lab.toScreen(wx, wy);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();

        // Bottom metal layer (smaller alpha - steel)
        ctx.strokeStyle = botMat.colorB;
        ctx.lineWidth = 10;
        ctx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const wx = anchorX + u * stripLen;
          const wy = anchorY - 0.11 - bend * u * u * 0.95;
          const p = lab.toScreen(wx, wy);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();

        // Contact terminal at (tipX, anchorY + 0.15) — touches when dT < 80 °C
        const contX = tipX + 0.05;
        const contY = anchorY + 0.05;
        const pCont = lab.toScreen(contX, contY);
        ctx.fillStyle = circuitOpen ? '#64748b' : PALETTE.emerald;
        ctx.beginPath();
        ctx.arc(pCont.x, pCont.y, 7, 0, Math.PI * 2);
        ctx.fill();

        // Simple thermostat indicator circuit wire + bulb on right
        const pBulb = lab.toScreen(4.6, 0.75);
        const pRightWire = lab.toScreen(4.6, -2.0);
        const pLeftWire = lab.toScreen(anchorX, -2.0);
        const pAnch = lab.toScreen(anchorX, anchorY);
        ctx.strokeStyle = circuitOpen ? '#64748b' : PALETTE.emerald;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(pCont.x, pCont.y);
        ctx.lineTo(pBulb.x, pCont.y);
        ctx.lineTo(pBulb.x, pRightWire.y);
        ctx.lineTo(pLeftWire.x, pLeftWire.y);
        ctx.lineTo(pAnch.x, pAnch.y);
        ctx.stroke();
        ctx.restore();

        // Thermostat indicator bulb
        lab.drawIncandescentBulb(4.6, 0.15, 0.65, circuitOpen ? 0.0 : 0.92);

        const pTop = lab.toScreen(0, 3.45);
        drawBadgeBox(
          ctx,
          pTop.x,
          pTop.y,
          465,
          28,
          circuitOpen
            ? `✓ TERMOSTAT DEVREYİ KESTİ (ΔT=${fmt(dT, 0)} °C ≥ ${fmt(threshDT, 0)} °C) — Küçük α (${botMat.name}) tarafına büküldü`
            : `◎ DEVRE KAPALI / ISITIYOR (ΔT=${fmt(dT, 0)} °C < ${fmt(threshDT, 0)} °C) — Devreyi kesmek için sıcaklığı artır`,
          circuitOpen ? PALETTE.emerald : PALETTE.amber,
          lab.isDark,
          circuitOpen
        );
        lab.queueLabel(`Üst: ${topMat.name} (Büyük α)`, -1.8, anchorY + 0.95, { color: PALETTE.orange });
        lab.queueLabel(`Alt: ${botMat.name} (Küçük α)`, -1.8, tipY - 0.85, { color: c.text });
        lab.queueLabel(circuitOpen ? 'Isıtıcı Kapalı' : 'Isıtıcı Açık', 4.6, 1.35, { color: circuitOpen ? PALETTE.red : PALETTE.emerald });
      } else {
        // Gravesande Ring & Ball Experiment
        const dRing = 50.00;
        const d0 = 49.94;
        const dBall = d0 * (1 + mat.alpha * dT);
        const passes = dBall < dRing;

        // Ring stand at y = 0.0
        const standX = -3.8;
        const ringCX = -0.6;
        const ringY = -0.1;
        const ringVisR = 1.15;
        lab.drawBlock(standX, -1.5, 0.30, 3.2, { color: '#475569' });
        lab.drawBlock(standX, -2.96, 1.6, 0.25, { color: '#334155' });
        lab.drawBlock((standX + ringCX - ringVisR) * 0.5, ringY, Math.abs(ringCX - ringVisR - standX), 0.18, { color: '#64748b' });

        // Ball visual radius crosses ringVisR at the exact 50.00 mm threshold
        const ballVisR = ringVisR * clamp(1.0 + (dBall - dRing) * 0.75, 0.88, 1.14);
        // Single physical lowering test: descends smoothly once, passing through or resting stably on the ring
        const dropProg = clamp(st.ringDrop ?? 1, 0, 1);
        const eased = 1 - (1 - dropProg) * (1 - dropProg);
        const startY = ringY + 1.55;
        const targetY = passes ? ringY - 1.45 : ringY + ballVisR * 0.85;
        const ballY = lerp(startY, targetY, eased);

        const pRing = lab.toScreen(ringCX, ringY);
        const pBall = lab.toScreen(ringCX, ballY);
        const rRingPx = ringVisR * lab.scale;
        const rBallPx = ballVisR * lab.scale;

        ctx.save();
        // Back half of metallic ring
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.ellipse(pRing.x, pRing.y, rRingPx, rRingPx * 0.28, 0, Math.PI, Math.PI * 2);
        ctx.stroke();

        // Chain holding the metal ball
        const pTopHook = lab.toScreen(ringCX, 2.7);
        ctx.strokeStyle = lab.isDark ? '#cbd5e1' : '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pTopHook.x, pTopHook.y);
        ctx.lineTo(pBall.x, pBall.y - rBallPx);
        ctx.stroke();

        // Metal sphere
        const spG = ctx.createRadialGradient(pBall.x - rBallPx * 0.3, pBall.y - rBallPx * 0.3, 3, pBall.x, pBall.y, rBallPx);
        spG.addColorStop(0, dT > 40 ? '#fde68a' : '#f1f5f9');
        spG.addColorStop(0.5, dT > 40 ? '#f97316' : mat.colorA);
        spG.addColorStop(1, dT > 40 ? '#991b1b' : mat.colorB);
        ctx.fillStyle = spG;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pBall.x, pBall.y, rBallPx, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Front half of metallic ring (gives 3D pass-through illusion!)
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.ellipse(pRing.x, pRing.y, rRingPx, rRingPx * 0.28, 0, 0, Math.PI);
        ctx.stroke();
        ctx.restore();

        lab.drawThermometer(4.8, -2.5, 4.3, 20 + dT, -30, 230);
        const pTop = lab.toScreen(0, 3.45);
        drawBadgeBox(
          ctx,
          pTop.x,
          pTop.y,
          465,
          28,
          passes
            ? `✓ KÜRE HALKADAN GEÇER: D = ${fmt(dBall, 3)} mm < D_halka = ${fmt(dRing, 2)} mm`
            : `✗ GENLEŞTİ — HALKADAN GEÇEMEZ: D = ${fmt(dBall, 3)} mm ≥ ${fmt(dRing, 2)} mm`,
          passes ? PALETTE.emerald : PALETTE.red,
          lab.isDark,
          passes
        );
        lab.queueLabel(`Halka İç Çapı: ${fmt(dRing, 2)} mm`, ringCX + 2.35, ringY, { color: c.text });
        lab.queueLabel(`Küre: ${fmt(dBall, 3)} mm`, ringCX - 2.3, ballY, { color: passes ? PALETTE.emerald : PALETTE.orange });
        lab.queueLabel(`T = ${fmt(20 + dT, 0)} °C`, 4.8, 2.3, { color: PALETTE.orange });
      }
    }
  }
];
