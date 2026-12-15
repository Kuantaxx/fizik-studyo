/**
 * 9. Sınıf Fizik — Fizik Bilimi ve Isı-Sıcaklık
 * TYMM: FİZ.9.1.1, FİZ.9.4.1, FİZ.9.4.6
 */
import { CONST, clamp, lerp, fmt, sci, liquidHeating } from '../../core/math.js';
import { PALETTE, drawRichText, drawRichCtxText } from '../../core/canvas2d.js';
import { addBench, addInstrumentDisplay, customMat, pbrMat } from '../../core/rigs3d_helpers.js';

const THUNDER_SCENE_UNITS_PER_KM = 1.65;
const SOLAR_REF_POWER_W = 420; // W at 100% intensity and d = 1.0 m (inverse-square model)
const SOLAR_GOAL_W = 250;
const STORM_SAFE_KM = 3.0;
const BALLOON_GOAL_M = 40;

function solarOutputWatts(intensityPct, panelDistM) {
  const pFrac = clamp((Number(intensityPct) || 75) / 100, 0.15, 1.0);
  const d = clamp(Number(panelDistM) || 1.2, 1.0, 3.0);
  return clamp((pFrac * SOLAR_REF_POWER_W) / (d * d), 0, 450);
}

function rotorAngularSpeed(watts) {
  return 2.0 + clamp(watts / 320, 0.05, 1.4) * 14;
}

function drawMissionBadge911(ctx, x, y, w, text, passed, isDark) {
  ctx.save();
  const h = 28;
  const rx = x - w * 0.5;
  const ry = y - h * 0.5;
  ctx.fillStyle = passed
    ? (isDark ? 'rgba(16, 185, 129, 0.22)' : 'rgba(16, 185, 129, 0.16)')
    : (isDark ? 'rgba(245, 158, 11, 0.22)' : 'rgba(245, 158, 11, 0.16)');
  ctx.strokeStyle = passed ? PALETTE.emerald : PALETTE.amber;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(rx, ry, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = passed
    ? (isDark ? '#6ee7b7' : '#065f46')
    : (isDark ? '#fde68a' : '#92400e');
  ctx.font = '700 11.5px "Outfit", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawRichCtxText(ctx, text, x, y + 0.5, Math.max(24, w - 12));
  ctx.restore();
}

const SCENES_911 = [
  {
    name: 'Güneşten Harekete',
    pillars: 'Işık → Elektrik → Hareket (Enerji & Mühendislik)',
    color: PALETTE.amber
  },
  {
    name: 'Yıldırım ve Gök Gürültüsü',
    pillars: 'Işık ve Ses Hızı • Uzaklık–Süre (Meteoroloji)',
    color: PALETTE.cyan
  },
  {
    name: 'Isınan Hava Balonu',
    pillars: 'Sıcaklık → Özkütle Farkı → Yükselme (Kimya)',
    color: PALETTE.orange
  }
];

const DISCIPLINES_911 = [
  {
    name: 'Astronomi ve Uzay Bilimleri',
    short: 'Astronomi',
    prompt: 'Olay 1: Gezegen yörüngeleri ve yıldız ışığı tayfı',
    phenomenon: 'Gezegenler Güneş çevresinde eliptik yörüngede döner; teleskoplar yıldızların ışığını çözümleyerek bileşimlerini belirler.',
    clue: 'Kütle çekimi, yörünge hareketi ve elektromanyetik ışık spektrumu.',
    pillar: 'Uzay – Zaman & Enerji',
    color: PALETTE.indigo
  },
  {
    name: 'Biyoloji',
    short: 'Biyoloji',
    prompt: 'Olay 2: Gözde odaklama ve sinir sinyalleri',
    phenomenon: 'Göz merceği ışığı retina üzerine odaklar; sinir hücreleri elektriksel uyarılarla beyne bilgi taşır.',
    clue: 'Canlı sistemlerde optik odaklama ve elektriksel potansiyel farkı.',
    pillar: 'Madde – Enerji',
    color: PALETTE.emerald
  },
  {
    name: 'Görsel Sanatlar',
    short: 'Görsel Sanatlar',
    prompt: 'Olay 3: Perspektif, ışık–gölge ve renk yansıması',
    phenomenon: 'Ressamlar ışık–gölge ve perspektifle derinlik verir; boya pigmentleri belirli dalga boylarındaki ışığı yansıtır.',
    clue: 'Işığın doğrusal yayılımı, yansıma ve renk algısı.',
    pillar: 'Enerji – Madde',
    color: PALETTE.orange
  },
  {
    name: 'Kimya',
    short: 'Kimya',
    prompt: 'Olay 4: Hâl değişimi ve atom bağ enerjileri',
    phenomenon: 'Isıtılan buzun tanecik hareketi artar, bağlar zayıflar ve sıvıya dönüşür; atom elektronları enerji düzeyleri arasında geçer.',
    clue: 'Isı, sıcaklık, özkütle değişimi ve atomik enerji etkileşimleri.',
    pillar: 'Madde – Enerji',
    color: PALETTE.amber
  },
  {
    name: 'Matematik',
    short: 'Matematik',
    prompt: 'Olay 5: Hareketin grafik ve denklemle ifadesi',
    phenomenon: 'Bir aracın konum–zaman ölçümleri grafiğe dökülür; eğim ve oranlarla doğa olayları evrensel denklemlere dönüştürülür.',
    clue: 'Ölçüm verilerinin grafik, oran ve modelleme diliyle ifade edilmesi.',
    pillar: 'Uzay – Zaman (Modelleme)',
    color: PALETTE.blue
  },
  {
    name: 'Müzik',
    short: 'Müzik',
    prompt: 'Olay 6: Tel gerginliği ve sesin inceliği',
    phenomenon: 'Gitar veya bağlama teli kısaltılıp gerildiğinde titreşim frekansı artar ve daha tiz bir nota duyulur.',
    clue: 'Mekanik titreşim, rezonans ve ses dalgalarının yayılması.',
    pillar: 'Enerji – Zaman',
    color: PALETTE.cyan
  }
];

const BALLOON_RHO_OUT = 1.20;
function balloonTempC(intensityPct) {
  const pFrac = clamp((Number(intensityPct) || 75) / 100, 0.15, 1.0);
  return 25 + pFrac * 95;
}
function balloonDeltaRhoFromTemp(tempC) {
  const rhoIn = BALLOON_RHO_OUT * ((20 + 273.15) / (tempC + 273.15));
  return BALLOON_RHO_OUT - rhoIn;
}

function wrapCanvasLines(ctx, text, maxW) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width <= maxW || !cur) {
      cur = next;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function renderDisciplines911(lab, state) {
  const ctx = lab.ctx;
  const isDark = lab.isDark;
  const caseIdx = clamp(Math.round(Number(state.caseIdx) || 0), 0, DISCIPLINES_911.length - 1);
  const guess = Number.isFinite(Number(state.guessDisc)) ? Math.round(Number(state.guessDisc)) : -1;
  const item = DISCIPLINES_911[caseIdx];
  const solved = state.solvedDiscs instanceof Set ? state.solvedDiscs : new Set();
  if (guess === caseIdx) solved.add(caseIdx);
  const isCorrect = guess === caseIdx;
  const hasGuess = guess >= 0 && guess < DISCIPLINES_911.length;

  const bgCard = isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.94)';
  const borderMuted = isDark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(15, 23, 42, 0.14)';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textSub = isDark ? '#cbd5e1' : '#334155';

  // Top phenomenon prompt card
  const topCenter = lab.toScreen(0, 2.75);
  const cardW = Math.min(lab.width - 36, 700);
  const cardH = 82;
  ctx.save();
  ctx.fillStyle = bgCard;
  ctx.strokeStyle = isCorrect ? PALETTE.emerald : (hasGuess ? PALETTE.amber : borderMuted);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(topCenter.x - cardW / 2, topCenter.y - cardH / 2, cardW, cardH, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 11px "Outfit", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillText(`OLAY KARTI ${caseIdx + 1} / 6  ·  İPUCU: ${item.clue.toUpperCase()}`, topCenter.x, topCenter.y - 24);
  ctx.font = '600 13px "Outfit", system-ui, sans-serif';
  ctx.fillStyle = textMain;
  const lines = wrapCanvasLines(ctx, item.phenomenon, cardW - 44).slice(0, 2);
  lines.forEach((ln, i) => ctx.fillText(ln, topCenter.x, topCenter.y + (lines.length === 1 ? 8 : i * 18)));

  // Inductive mind-map: central hub + 6 official TYMM discipline nodes
  const hub = lab.toScreen(0, -0.22);
  const nodeCoords = [
    [-4.65, 0.95], [-4.95, -0.22], [-4.65, -1.39],
    [4.65, 0.95], [4.95, -0.22], [4.65, -1.39]
  ];
  const nodeW = Math.min(188, (lab.width - 260) / 2);
  const nodeH = 48;

  DISCIPLINES_911.forEach((disc, idx) => {
    const [wx, wy] = nodeCoords[idx];
    const np = lab.toScreen(wx, wy);
    const isSolved = solved.has(idx);
    const isPicked = hasGuess && guess === idx;
    const edgeColor = isSolved ? PALETTE.emerald : (isPicked && !isCorrect ? PALETTE.amber : borderMuted);

    ctx.save();
    ctx.strokeStyle = isSolved ? disc.color : edgeColor;
    ctx.lineWidth = isSolved ? 2.4 : 1.3;
    if (!isSolved) ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(np.x + (wx < 0 ? nodeW / 2 : -nodeW / 2), np.y);
    ctx.lineTo(hub.x + (wx < 0 ? -78 : 78), hub.y);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = isSolved
      ? (isDark ? 'rgba(16, 185, 129, 0.16)' : 'rgba(16, 185, 129, 0.12)')
      : (isPicked && !isCorrect ? (isDark ? 'rgba(245, 158, 11, 0.16)' : 'rgba(245, 158, 11, 0.12)') : bgCard);
    ctx.strokeStyle = isSolved ? disc.color : edgeColor;
    ctx.lineWidth = isSolved || isPicked ? 2 : 1.2;
    ctx.beginPath();
    ctx.roundRect(np.x - nodeW / 2, np.y - nodeH / 2, nodeW, nodeH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '700 12px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = textMain;
    ctx.fillText(isSolved ? `✓ ${disc.short}` : disc.short, np.x, np.y - (isSolved ? 8 : 0));
    if (isSolved) {
      ctx.font = '500 10px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = textSub;
      ctx.fillText(disc.pillar, np.x, np.y + 9);
    }
  });

  // Central inductive definition hub
  const hubR = 76;
  ctx.fillStyle = isDark ? '#0f172a' : '#f0fdfa';
  ctx.strokeStyle = solved.size >= 3 ? PALETTE.emerald : borderMuted;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(hub.x, hub.y, hubR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (solved.size > 0) {
    ctx.strokeStyle = PALETTE.emerald;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(hub.x, hub.y, hubR + 5, -Math.PI / 2, -Math.PI / 2 + (solved.size / 6) * Math.PI * 2);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.font = '800 13px "Outfit", system-ui, sans-serif';
  ctx.fillStyle = isDark ? '#5eead4' : '#0f766e';
  ctx.fillText('FİZİK BİLİMİ', hub.x, hub.y - 26);
  ctx.font = '600 10.5px "Outfit", system-ui, sans-serif';
  ctx.fillStyle = textMain;
  const hubCopy = solved.size >= 3
    ? 'Madde, enerji, uzay ve zaman arasındaki etkileşimleri inceleyen temel bilim.'
    : `Tümevarım: ${solved.size}/6 bağ kuruldu. En az 3 olay eşleştirip tanımı aç.`;
  wrapCanvasLines(ctx, hubCopy, hubR * 1.65).forEach((ln, i, arr) => {
    ctx.fillText(ln, hub.x, hub.y - 2 + (i - (arr.length - 1) / 2) * 13 + 12);
  });

  // Bottom feedback strip
  const bot = lab.toScreen(0, -3.05);
  const stripW = Math.min(lab.width - 36, 680);
  let stripText = 'Aşağıdaki seçiciden bu olayın doğrudan kesiştiği disiplini tahmin edin.';
  if (isCorrect) {
    stripText = `✓ Doğru: ${item.name} · Ortak fizik ekseni: ${item.pillar}`;
  } else if (hasGuess) {
    stripText = `Tekrar deneyin: ${DISCIPLINES_911[guess].short} yerine ipucundaki temel sürece odaklanın.`;
  }
  drawMissionBadge911(ctx, bot.x, bot.y, stripW, stripText, isCorrect, isDark);
  ctx.restore();
}

export const GRADE9_HEAT_SCIENCE = [
  /* =========================================================================
   * 1. FİZ.9.1.1 — Fizik Biliminin Doğası
   * ========================================================================= */
  {
    code: 'FİZ.9.1.1',
    grade: 9,
    theme: 'Fizik Bilimi ve Kariyer Keşfi',
    mode: '2d',
    title: 'Fizik Bilimi ve Diğer Disiplinler',
    skill: 'FBAB10 • Tümevarımsal Akıl Yürütme',
    outcome: 'Fizik biliminin astronomi, biyoloji, görsel sanatlar, kimya, matematik ve müzik gibi disiplinlerle ilişkilerini belirleyerek fizik biliminin tanımına tümevarımsal akıl yürütmeyle ulaşır.',
    context: 'Gözümüzün odaklanması, gitar telinin tizleşmesi, yıldırım sesinin gecikmesi ve gezegen yörüngeleri hangi ortak temel bilimin alanıdır?',
    screens: [
      { id: 'events', label: '1. Doğa Olayları' },
      { id: 'disciplines', label: '2. Disiplinler ve Tanım' }
    ],
    steps: [
      'Tahmin et: Yıldırım çaktığında ışığın mı yoksa sesin mi daha önce ulaşacağını ve uzaklık iki katına çıkınca gecikmenin nasıl değişeceğini öngör; ardından sahnede gözlemle.',
      'Gözle: Güneş paneli ve sıcak hava balonunda kaynak şiddetini değiştirerek enerji dönüşümü ile özkütle farkını (Δρ) karşılaştır.',
      'Açıkla (Tümevarım): "2. Disiplinler ve Tanım" sekmesinde 6 disipline ait olay kartlarını eşleştir; ortak eksenlerden yola çıkarak fizik bilimini kendi cümlelerinle tanımla.'
    ],
    misconception: 'Fiziğin yalnızca cansız cisimlerin itilip çekilmesiyle veya soyut hesaplamalarla ilgili olduğu sanılır; oysa fizik, müzikten biyolojiye kadar madde, enerji, uzay ve zaman arasındaki tüm etkileşimleri inceler.',
    boundary: '20 °C havada ses sürati 343 m/s, ışık sürati ~3×10⁸ m/s alınır. Güneş paneli çıkış gücü nitel ilişkiyi gösteren temsili bir değerdir; balon özkütlesi ideal gaz oranıyla hesaplanır.',
    sources: [
      { label: 'MEB TYMM · FİZ.9.1.1 Fizik Bilimi ve Kariyer Keşfi', url: 'https://tymm.meb.gov.tr/fizik-dersi/unite/43' }
    ],
    legend: [
      { color: PALETTE.amber, label: 'Enerji Kaynağı' },
      { color: PALETTE.cyan, label: 'Dalga / Akım' },
      { color: PALETTE.emerald, label: 'Mekanik / Doğru Eşleşme' }
    ],
    controls: [
      {
        id: 'sceneIdx',
        label: 'Olay Sahnesi',
        type: 'select',
        default: 0,
        visibleWhen: (st) => (st.activeScreen || 'events') === 'events',
        options: SCENES_911.map((s, idx) => ({ value: idx, label: s.name }))
      },
      { id: 'intensity', label: 'Kaynak Şiddeti', min: 20, max: 100, step: 5, default: 75, unit: '%', visibleWhen: (st) => (st.activeScreen || 'events') === 'events' && Math.round(Number(st.sceneIdx) || 0) !== 1 },
      { id: 'panelDist', label: 'Işık Kaynağı Mesafesi (d)', min: 1.0, max: 3.0, step: 0.1, default: 1.2, unit: 'm', visibleWhen: (st) => (st.activeScreen || 'events') === 'events' && Math.round(Number(st.sceneIdx) || 0) === 0 },
      { id: 'distance', label: 'Gözlem Uzaklığı', min: 1.0, max: 6.0, step: 0.1, default: 3.0, unit: 'km', visibleWhen: (st) => (st.activeScreen || 'events') === 'events' && Math.round(Number(st.sceneIdx) || 0) === 1 },
      {
        id: 'caseIdx',
        label: 'Olay Kartı (Disiplin Gizli)',
        type: 'select',
        default: 0,
        visibleWhen: (st) => st.activeScreen === 'disciplines',
        options: DISCIPLINES_911.map((d, idx) => ({ value: idx, label: d.prompt }))
      },
      {
        id: 'guessDisc',
        label: 'İlişkili Disiplin Tahminin',
        type: 'select',
        default: -1,
        visibleWhen: (st) => st.activeScreen === 'disciplines',
        options: [{ value: -1, label: '— Disiplin seçin —' }, ...DISCIPLINES_911.map((d, idx) => ({ value: idx, label: d.name }))]
      }
    ],
    presets: [
      { label: 'Güneş Paneli · Mühendislik', values: { sceneIdx: 0, intensity: 90, panelDist: 1.1, distance: 2.0 } },
      { label: 'Uzak Yıldırım · Meteoroloji (4.5 km)', values: { sceneIdx: 1, intensity: 80, panelDist: 1.2, distance: 4.5 } },
      { label: 'Sıcak Hava Balonu · Kimya', values: { sceneIdx: 2, intensity: 85, panelDist: 1.2, distance: 3.0 } }
    ],
    probe: {
      question: 'Gitar telinin titreşimi (müzik), göz merceğinin ışığı odaklaması (biyoloji) ve gezegen yörüngeleri (astronomi) hangi ortak kapsamda fizik biliminin konusudur?',
      options: [
        'Yalnızca canlı metabolizması',
        'Madde, enerji, uzay ve zaman arasındaki etkileşimler',
        'Yalnızca kimyasal bağ tepkimeleri',
        'Yalnızca gök cisimlerinin yörüngeleri'
      ],
      correct: 1,
      explanation: 'Fizik bilimi; farklı disiplinlerde karşılaşılan doğa olaylarındaki madde, enerji, uzay ve zaman etkileşimlerini gözlem ve deneyle inceler.'
    },
    init(state) {
      state.rotorAng = 0;
      state.solvedDiscs = state.solvedDiscs instanceof Set ? state.solvedDiscs : new Set();
      const pFrac = clamp((state.intensity || 75) / 100, 0.15, 1.0);
      state.balloonY = lerp(-1.5, 2.0, clamp((pFrac - 0.25) / 0.75, 0, 1));
      state.finished = false;
    },
    onControlChange(state, id) {
      if (id === 'guessDisc' || id === 'caseIdx') {
        if (!(state.solvedDiscs instanceof Set)) state.solvedDiscs = new Set();
        const cIdx = clamp(Math.round(Number(state.caseIdx) || 0), 0, DISCIPLINES_911.length - 1);
        if (Math.round(Number(state.guessDisc)) === cIdx) state.solvedDiscs.add(cIdx);
        return;
      }
      state.t = 0;
      const pFrac = clamp((state.intensity || 75) / 100, 0.15, 1.0);
      state.balloonY = lerp(-1.5, 2.0, clamp((pFrac - 0.25) / 0.75, 0, 1));
      state.finished = false;
    },
    update(state, dt) {
      if (state.activeScreen === 'disciplines') return;
      const sIdx = clamp(Math.round(Number(state.sceneIdx) || 0), 0, 2);
      const powerFrac = clamp((state.intensity || 75) / 100, 0.15, 1.0);
      const watts = solarOutputWatts(state.intensity, state.panelDist);
      state.rotorAng = (state.rotorAng || 0) + dt * rotorAngularSpeed(watts);
      const targetY = lerp(-1.5, 2.0, clamp((powerFrac - 0.25) / 0.75, 0, 1));
      state.balloonY = lerp(state.balloonY ?? -1.2, targetY, clamp(dt * 2.5, 0, 1));
      if (sIdx === 1) {
        const tSound = (Number(state.distance || 3.0) * 1000) / CONST.c_sound_air;
        if (state.t >= tSound) {
          state.t = tSound;
          state.finished = true;
        }
      }
    },
    render2D(lab, state) {
      lab.setView(0, 0.2, 16);
      lab.drawStudioBay({ mode: 'mechanics' });
      if (state.activeScreen === 'disciplines') {
        renderDisciplines911(lab, state);
        return;
      }
      const ctx = lab.ctx;
      const c = lab.colors;
      const sIdx = clamp(Math.round(Number(state.sceneIdx) || 0), 0, 2);
      const t = state.t || 0;
      const pFrac = clamp((state.intensity || 75) / 100, 0.15, 1.0);

      if (sIdx !== 0) lab.drawLabBench(-3.1, -7.8, 7.8, { thickness: 0.42, ticks: true });

      if (sIdx === 0) {
        const panelDist = clamp(Number(state.panelDist) || 1.2, 1.0, 3.0);
        const watts = solarOutputWatts(state.intensity, panelDist);
        const goalMet = watts >= SOLAR_GOAL_W;
        const benchY = -3.10;
        const panX = -2.68;
        const panY = -1.44;
        const motX = 2.77;
        const motY = 0.27;
        const angle = 0.33;
        const panelHalf = 1.72;
        const distNorm = (panelDist - 1.0) / 2.0;
        const sunX = lerp(-4.55, -6.35, distNorm);
        const sunY = lerp(1.55, 2.65, distNorm);
        const pSun = lab.toScreen(sunX, sunY);
        const pPan = lab.toScreen(panX, panY);
        const pMot = lab.toScreen(motX, motY);
        const px = lab.scale;
        lab.drawCircuitPanel(-7.74, 3.75, 7.74, -3.16);
        lab.drawLabBench(benchY, -7.48, 7.48, { thickness: 0.33, ticks: true, material: 'steel' });

        ctx.save();
        const sunHalo = ctx.createRadialGradient(pSun.x, pSun.y, 0, pSun.x, pSun.y, px * 1.15);
        sunHalo.addColorStop(0, '#ffdc63');
        sunHalo.addColorStop(0.45, `rgba(250, 204, 21, ${0.3 + pFrac * 0.5})`);
        sunHalo.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = sunHalo;
        ctx.beginPath();
        ctx.arc(pSun.x, pSun.y, px * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f5b91f';
        ctx.beginPath();
        ctx.arc(pSun.x, pSun.y, px * 0.38, 0, Math.PI * 2);
        ctx.fill();

        // Rays land on the four cell columns as the panel and beam scale together.
        for (let r = 0; r < 4; r++) {
          const u = (r - 1.5) / 2;
          const sx = sunX + 0.18 + u * 0.32;
          const sy = sunY - 0.22;
          const ex = panX + u * panelHalf * Math.cos(angle) - 0.13 * Math.sin(angle);
          const ey = panY + u * panelHalf * Math.sin(angle) + 0.13 * Math.cos(angle);
          lab.drawLightRay(sx, sy, ex, ey, { color: PALETTE.amber, chevron: r === 1 });
          const phase = (t * (0.9 + pFrac * 0.9) + r * 0.25) % 1;
          const packet = lab.toScreen(lerp(sx, ex, phase), lerp(sy, ey, phase));
          ctx.fillStyle = '#fff7c0';
          ctx.beginPath();
          ctx.arc(packet.x, packet.y, Math.max(1.5, px * 0.075), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        lab.drawBlock(panX, (benchY + panY) / 2, 0.19, panY - benchY, { color: '#5d7683' });
        lab.drawBlock(panX, benchY + 0.10, 0.91, 0.20, { color: '#35515e' });
        lab.drawBlock(motX, (benchY + motY) / 2, 0.31, motY - benchY, { color: '#5d7683' });
        lab.drawBlock(motX, benchY + 0.10, 0.97, 0.20, { color: '#35515e' });

        ctx.save();
        ctx.translate(pPan.x, pPan.y);
        ctx.rotate(-angle);
        ctx.fillStyle = '#243e4a';
        ctx.strokeStyle = '#b9d2df';
        ctx.lineWidth = 1.8;
        const panelH = px * 0.31;
        ctx.beginPath();
        ctx.roundRect(-panelHalf * px, -panelH / 2, panelHalf * px * 2, panelH, 3);
        ctx.fill();
        ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const cellW = panelHalf * px / 4;
          ctx.fillStyle = i % 2 ? '#266d9a' : '#3084ab';
          ctx.fillRect(-panelHalf * px + i * cellW + 1.3, -panelH * 0.32, cellW - 2.6, panelH * 0.64);
        }
        ctx.restore();

        const wireConfigs = [
          { wireY: -2.48, wireColor: '#b45309', panOff: 0.28, motOff: -0.10 },
          { wireY: -2.70, wireColor: '#264b5c', panOff: 0.52, motOff: 0.10 }
        ];
        for (const { wireY, wireColor, panOff, motOff } of wireConfigs) {
          const startX = panX + panOff * Math.cos(angle) + 0.14 * Math.sin(angle);
          const startY = panY + panOff * Math.sin(angle) - 0.14 * Math.cos(angle);
          const joints = [
            [startX, startY],
            [startX + 0.18, wireY],
            [motX + motOff, wireY],
            [motX + motOff, motY - 0.24]
          ];
          ctx.save();
          ctx.strokeStyle = wireColor;
          ctx.lineWidth = Math.max(1.4, px * 0.047);
          ctx.beginPath();
          joints.forEach(([x, y], i) => {
            const p = lab.toScreen(x, y);
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(pMot.x, pMot.y);
        const rim = clamp(px * 0.11, 2, 7);
        ctx.strokeStyle = '#587586';
        ctx.lineWidth = rim;
        ctx.beginPath();
        ctx.arc(0, 0, px * 1.34, 0, Math.PI * 2);
        ctx.stroke();
        const ang = state.rotorAng || 0;
        for (let b = 0; b < 3; b++) {
          ctx.save();
          ctx.rotate(ang + (b * Math.PI * 2) / 3);
          ctx.fillStyle = '#168b77';
          ctx.beginPath();
          ctx.ellipse(px * 0.68, 0, px * 0.56, px * 0.16, 0.10, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#22404c';
        ctx.strokeStyle = '#c4e0df';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(0, 0, px * 0.29, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        const gaugeY = 1.52;
        const gaugeRadius = 1.02;
        // Connect power-meter tap lead from motor pedestal cleanly into bottom of Güç wattmeter
        ctx.save();
        const pTap0 = lab.toScreen(3.45, -2.55);
        const pTap1 = lab.toScreen(5.62, -2.55);
        const pTap2 = lab.toScreen(5.62, gaugeY - gaugeRadius);
        ctx.strokeStyle = goalMet ? PALETTE.emerald : PALETTE.amber;
        ctx.lineWidth = Math.max(1.8, px * 0.055);
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(pTap0.x, pTap0.y);
        ctx.lineTo(pTap1.x, pTap1.y);
        ctx.lineTo(pTap2.x, pTap2.y);
        ctx.stroke();
        ctx.restore();
        lab.drawAnalogGauge(5.62, gaugeY, gaugeRadius, watts, 450, 'Güç', 'W', goalMet ? PALETTE.emerald : PALETTE.amber, false);
        const pBadge = lab.toScreen(-0.15, 3.68);
        drawMissionBadge911(
          ctx,
          pBadge.x,
          pBadge.y,
          310,
          goalMet
            ? `✓ GÖREV BAŞARILI: ${fmt(watts, 0)} W ≥ ${SOLAR_GOAL_W} W (I ∝ 1/d²)`
            : `◎ GÖREV: Güç ≥ ${SOLAR_GOAL_W} W Üret (${fmt(watts, 0)} W • Ayarlanıyor)`,
          goalMet,
          lab.isDark
        );
        lab.queueLabel(`Işık (d=${fmt(panelDist, 1)} m, 1/d²=${fmt(1 / (panelDist * panelDist), 2)})`, sunX + 0.5, sunY + 0.95, { color: '#b45309' });
        lab.queueLabel('Fotovoltaik panel', panX, -0.52, { color: PALETTE.blue });
        lab.queueLabel('Motor ve pervane', 3.45, -1.65, { color: PALETTE.emerald });
      } else if (sIdx === 1) {
        // SCENE 1: Lightning Flash vs Expanding Sonic Shockwave -> Observer Tower (Space & Time!)
        const stormX = -4.8;
        const stormY = 2.3;
        const obsX = stormX + state.distance * THUNDER_SCENE_UNITS_PER_KM;
        const soundDelay = (state.distance * 1000) / CONST.c_sound_air;
        const stormSafe = state.distance >= STORM_SAFE_KM;
        const cycle = t % Math.max(4.5, soundDelay + 1.5);
        const flashOn = cycle < 0.35;
        const waveR = cycle * CONST.c_sound_air / 1000 * THUNDER_SCENE_UNITS_PER_KM;

        const pStorm = lab.toScreen(stormX, stormY);
        const pGround = lab.toScreen(stormX, -3.1);
        const pObs = lab.toScreen(obsX, -3.1);

        ctx.save();
        // Storm cloud silhouette
        ctx.fillStyle = lab.isDark ? '#334155' : '#64748b';
        [[-36, 0, 26], [0, -10, 34], [38, 2, 25]].forEach(([ox, oy, rr]) => {
          ctx.beginPath();
          ctx.arc(pStorm.x + ox, pStorm.y + oy, rr, 0, Math.PI * 2);
          ctx.fill();
        });

        // Instant lightning bolt (light reaches observer almost instantaneously!)
        ctx.strokeStyle = flashOn ? '#fef08a' : 'rgba(250, 204, 21, 0.32)';
        ctx.lineWidth = flashOn ? 4.5 : 2.0;
        ctx.beginPath();
        ctx.moveTo(pStorm.x, pStorm.y + 18);
        ctx.lineTo(pStorm.x - 16, pStorm.y + 72);
        ctx.lineTo(pStorm.x + 12, pStorm.y + 92);
        ctx.lineTo(pStorm.x - 8, pGround.y);
        ctx.stroke();

        // Expanding acoustic thunder shockwave ring traveling from strike point
        const rPx = waveR * lab.scale;
        if (rPx > 6 && rPx < 680) {
          ctx.strokeStyle = PALETTE.cyan;
          ctx.lineWidth = 3.2;
          ctx.globalAlpha = clamp(1 - rPx / 680, 0.15, 0.92);
          ctx.beginPath();
          ctx.arc(pStorm.x, pGround.y - 88, rPx, -Math.PI * 0.55, 0.08);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Draggable Observatory Tower at obsX
        const hitSound = cycle >= soundDelay - 1e-9;
        ctx.fillStyle = hitSound ? '#10b981' : '#475569';
        ctx.fillRect(pObs.x - 12, pObs.y - 86, 24, 86);
        ctx.strokeStyle = hitSound ? '#6ee7b7' : '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.strokeRect(pObs.x - 12, pObs.y - 86, 24, 86);
        // Sensor dome
        ctx.fillStyle = hitSound ? '#34d399' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(pObs.x, pObs.y - 88, 12, Math.PI, 0);
        ctx.fill();
        ctx.restore();

        lab.registerHandle('obs_tower', obsX, -1.6, (wx) => {
          const dist = clamp((wx - stormX) / THUNDER_SCENE_UNITS_PER_KM, 1.0, 6.0);
          state.distance = Math.round(dist * 5) / 5;
          if (state.syncUI) state.syncUI();
        }, { color: PALETTE.cyan, radius: 16 });

        const pBadge = lab.toScreen(0.2, 3.55);
        drawMissionBadge911(
          ctx,
          pBadge.x,
          pBadge.y,
          355,
          stormSafe
            ? `✓ GÜVENLİ MESAFE: d = 343·${fmt(soundDelay, 1)}s = ${fmt(state.distance, 1)} km (≥ 3.0 km)`
            : `◎ FIRTINA UYARISI: d = ${fmt(state.distance, 1)} km (< 3.0 km • Uzaklaştır)`,
          stormSafe,
          lab.isDark
        );

        lab.drawAnalogGauge(5.8, 1.75, 0.94, Math.min(soundDelay, cycle), Math.max(5, soundDelay * 1.15), 'Ses Gecikmesi', 's', PALETTE.cyan, false);
        lab.queueLabel(`Işık Anında • Δt = d / 343 = ${fmt(soundDelay, 2)} s`, -0.2, 2.55, { color: PALETTE.cyan });
        lab.queueLabel(`Gözlem Kulesi (${fmt(state.distance, 1)} km)`, obsX, -0.35, { color: PALETTE.emerald });
      } else {
        // SCENE 2: Hot-Air Balloon -> Thermal Agitation -> Density Drop -> Lift!
        const by = state.balloonY ?? lerp(-1.5, 2.0, clamp((pFrac - 0.25) / 0.75, 0, 1));
        const visBy = lerp(-1.25, 1.15, clamp((by + 1.5) / 3.5, 0, 1));
        const envR = 1.48 * lab.scale;
        const skirtDrop = 1.38 * lab.scale;
        const skirtHalf = 0.48 * lab.scale;
        const pBal = lab.toScreen(0, visBy + 0.95);
        const pBask = lab.toScreen(0, visBy - 1.05);
        const tempC = 25 + pFrac * 95;
        const rhoOut = 1.20;
        const rhoIn = rhoOut * ((20 + 273.15) / (tempC + 273.15));
        const deltaRho = rhoOut - rhoIn;
        const altM = clamp((by + 1.5) * 45, 0, 160);
        const goalMet = altM >= BALLOON_GOAL_M;

        ctx.save();
        // Target 40 m dashed altitude reference line
        const targetVisY = lerp(-1.25, 1.15, clamp((BALLOON_GOAL_M / 45) / 3.5, 0, 1));
        const pGoalL = lab.toScreen(-3.6, targetVisY);
        const pGoalR = lab.toScreen(3.8, targetVisY);
        ctx.strokeStyle = goalMet ? 'rgba(16, 185, 129, 0.7)' : 'rgba(245, 158, 11, 0.7)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(pGoalL.x, pGoalL.y);
        ctx.lineTo(pGoalR.x, pGoalR.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Balloon envelope with warm multi-stop studio gradient (world-scaled so basket never overlaps)
        const envG = ctx.createRadialGradient(pBal.x - envR * 0.26, pBal.y - envR * 0.34, envR * 0.12, pBal.x, pBal.y, envR * 1.12);
        envG.addColorStop(0, '#fde047');
        envG.addColorStop(0.45, '#f97316');
        envG.addColorStop(1, '#991b1b');
        ctx.fillStyle = envG;
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pBal.x, pBal.y, envR, Math.PI * 0.85, Math.PI * 0.15, false);
        ctx.lineTo(pBal.x + skirtHalf, pBal.y + skirtDrop);
        ctx.lineTo(pBal.x - skirtHalf, pBal.y + skirtDrop);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Agitated internal air molecules (faster with higher burner intensity!)
        const molSpeed = 1.5 + pFrac * 5.0;
        for (let m = 0; m < 14; m++) {
          const mx = pBal.x + Math.sin(t * molSpeed + m * 2.1) * envR * 0.58;
          const my = pBal.y + Math.cos(t * molSpeed * 0.85 + m * 1.7) * envR * 0.52;
          ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
          ctx.beginPath();
          ctx.arc(mx, my, Math.max(2.4, lab.scale * 0.075), 0, Math.PI * 2);
          ctx.fill();
        }

        // Burner flame jet seated neatly in the throat between basket and envelope
        const throatGap = Math.max(8, pBask.y - (pBal.y + skirtDrop));
        const flameH = Math.min(throatGap * 0.82, (0.22 + pFrac * 0.34) * lab.scale + Math.sin(t * 16) * 2);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.ellipse(pBal.x, pBal.y + skirtDrop + throatGap * 0.35, Math.max(4, lab.scale * 0.15), Math.max(4, flameH * 0.5), 0, 0, Math.PI * 2);
        ctx.fill();

        // Rigging cords + wicker basket
        const baskW = 0.88 * lab.scale;
        const baskH = 0.56 * lab.scale;
        ctx.strokeStyle = lab.isDark ? '#cbd5e1' : '#475569';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pBal.x - skirtHalf * 0.82, pBal.y + skirtDrop);
        ctx.lineTo(pBask.x - baskW * 0.4, pBask.y);
        ctx.moveTo(pBal.x + skirtHalf * 0.82, pBal.y + skirtDrop);
        ctx.lineTo(pBask.x + baskW * 0.4, pBask.y);
        ctx.stroke();

        ctx.fillStyle = '#b45309';
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(pBask.x - baskW * 0.5, pBask.y, baskW, baskH, 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        const pBadge = lab.toScreen(0, 3.62);
        drawMissionBadge911(
          ctx,
          pBadge.x,
          pBadge.y,
          355,
          goalMet
            ? `✓ HEDEF İRTİFA AŞILDI: ${fmt(altM, 0)} m ≥ ${BALLOON_GOAL_M} m (Δρ=${fmt(deltaRho, 2)} kg/m³)`
            : `◎ GÖREV: Balonu h ≥ ${BALLOON_GOAL_M} m Çıkar (${fmt(altM, 0)} m • Isıyı Artır)`,
          goalMet,
          lab.isDark
        );

        lab.drawThermometer(-4.8, -2.5, 4.4, tempC, 0, 140);
        lab.drawAnalogGauge(5.4, 1.4, 0.95, altM, 160, 'İrtifa', 'm', goalMet ? PALETTE.emerald : PALETTE.orange, false);
        lab.queueLabel(`İç: ${fmt(tempC, 0)} °C • ρ_iç=${fmt(rhoIn, 2)}`, -4.8, 2.55, { color: PALETTE.orange });
        lab.queueLabel(`Hedef ${BALLOON_GOAL_M} m`, 3.1, targetVisY + 0.28, { color: goalMet ? PALETTE.emerald : PALETTE.amber });
      }

      // Bottom 4-Pillar Physics Definition Strip
      lab.queueLabel(`Odak: ${SCENES_911[sIdx].pillars}`, 0, -3.55, { color: c.text });
    },
    measure(state) {
      if (state.activeScreen === 'disciplines') {
        const caseIdx = clamp(Math.round(Number(state.caseIdx) || 0), 0, DISCIPLINES_911.length - 1);
        const guess = Number.isFinite(Number(state.guessDisc)) ? Math.round(Number(state.guessDisc)) : -1;
        const item = DISCIPLINES_911[caseIdx];
        const solved = state.solvedDiscs instanceof Set ? state.solvedDiscs : new Set();
        const count = solved.has(caseIdx) || guess === caseIdx ? Math.max(solved.size, guess === caseIdx ? 1 : 0) : solved.size;
        const status = guess < 0 ? 'Tahmin bekleniyor' : (guess === caseIdx ? 'Doğru' : 'Tekrar dene');
        return {
          metrics: [
            { label: 'Olay Kartı', value: `${caseIdx + 1} / 6`, unit: '' },
            { label: 'Eşleşme Durumu', value: status, unit: '' },
            { label: 'Ortak Eksen', value: guess === caseIdx ? item.pillar : 'Eşleştirince açılır', unit: '' },
            { label: 'Kurulan Bağ', value: `${count} / 6`, unit: 'disiplin' }
          ],
          headers: ['Olay', 'Tahmin', 'Durum', 'Ortak Eksen'],
          row: [
            `Olay ${caseIdx + 1}`,
            guess >= 0 && guess < DISCIPLINES_911.length ? DISCIPLINES_911[guess].short : '—',
            status,
            guess === caseIdx ? item.pillar : '—'
          ]
        };
      }
      const sIdx = clamp(Math.round(Number(state.sceneIdx) || 0), 0, 2);
      if (sIdx === 0) {
        const panelDist = clamp(Number(state.panelDist) || 1.2, 1.0, 3.0);
        const watts = solarOutputWatts(state.intensity, panelDist);
        const rpm = Math.round(rotorAngularSpeed(watts) * 60 / (2 * Math.PI));
        const goalMet = watts >= SOLAR_GOAL_W;
        return {
          metrics: [
            { label: 'Üretilen Güç', value: fmt(watts, 1), unit: 'W (temsili)' },
            { label: 'İlişkili Disiplin', value: 'Mühendislik', unit: '' },
            { label: 'Türbin Devri', value: String(rpm), unit: 'dev/dk' },
            { label: 'Enerji Zinciri', value: goalMet ? 'Hedef ≥ 250 W' : 'Işık→Elk.→Har.', unit: '' }
          ],
          headers: ['Şiddet (%)', 'Mesafe (m)', 'Temsili Güç (W)', 'Devir (dev/dk)'],
          row: [fmt(state.intensity, 0), fmt(panelDist, 1), fmt(watts, 1), String(rpm)],
          plot: {
            title: `Temsili Işık Şiddeti – Güç (d = ${fmt(panelDist, 1)} m)`,
            xLabel: 'Işık Şiddeti (%)',
            yLabel: 'Temsili Güç (W)',
            xMin: 20,
            xMax: 100,
            yMin: 0,
            yMax: 450,
            color: PALETTE.amber,
            curveFn: (iv) => solarOutputWatts(iv, panelDist),
            point: { x: state.intensity, y: watts }
          }
        };
      }
      if (sIdx === 1) {
        const distM = state.distance * 1000;
        const delayS = distM / CONST.c_sound_air;
        const lightUs = (distM / 299792458) * 1e6;
        return {
          metrics: [
            { label: 'Yıldırım Uzaklığı', value: fmt(state.distance, 1), unit: 'km' },
            { label: 'Işık Ulaşım Süresi', value: fmt(lightUs, 1), unit: 'µs' },
            { label: 'Ses Gecikmesi (Δt)', value: fmt(delayS, 2), unit: 's' },
            { label: 'İlişkili Disiplin', value: 'Meteoroloji', unit: '' }
          ],
          headers: ['Uzaklık (km)', 'Işık (µs)', 'Ses Gecikmesi (s)', 'Disiplin'],
          row: [fmt(state.distance, 1), fmt(lightUs, 1), fmt(delayS, 2), 'Meteoroloji'],
          plot: {
            title: 'Uzaklık – Ses Gecikmesi (v_ses = 343 m/s)',
            xLabel: 'Uzaklık (km)',
            yLabel: 'Gecikme (s)',
            xMin: 1.0,
            xMax: 6.0,
            yMin: 0,
            yMax: 20,
            color: PALETTE.cyan,
            curveFn: (dv) => (dv * 1000) / CONST.c_sound_air,
            point: { x: state.distance, y: delayS }
          }
        };
      }
      const tempC = balloonTempC(state.intensity);
      const deltaRho = balloonDeltaRhoFromTemp(tempC);
      const rhoIn = BALLOON_RHO_OUT - deltaRho;
      return {
        metrics: [
          { label: 'İç Sıcaklık', value: fmt(tempC, 0), unit: '°C' },
          { label: 'İç Hava Özkütlesi', value: fmt(rhoIn, 2), unit: 'kg/m³' },
          { label: 'Özkütle Farkı (Δρ)', value: fmt(deltaRho, 3), unit: 'kg/m³' },
          { label: 'İlişkili Disiplin', value: 'Kimya', unit: '' }
        ],
        headers: ['Sıcaklık (°C)', 'İç Özkütle (kg/m³)', 'Δρ (kg/m³)', 'Disiplin'],
        row: [fmt(tempC, 0), fmt(rhoIn, 2), fmt(deltaRho, 3), 'Kimya'],
        plot: {
          title: 'İç Sıcaklık – Özkütle Farkı (ρ_dış = 1.20 kg/m³)',
          xLabel: 'İç Sıcaklık (°C)',
          yLabel: 'Δρ (kg/m³)',
          xMin: 40,
          xMax: 125,
          yMin: 0,
          yMax: 0.36,
          color: PALETTE.orange,
          curveFn: balloonDeltaRhoFromTemp,
          point: { x: tempC, y: deltaRho }
        }
      };
    }
  },

  /* =========================================================================
   * 2. FİZ.9.4.1 — Isı, Sıcaklık, İç Enerji ve Öz Isı (Q = m·c·ΔT)
   * ========================================================================= */
  {
    code: 'FİZ.9.4.1',
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    title: 'İç Enerji, Isı ve Sıcaklık',
    skill: 'FBAB10 • Tümevarımsal Akıl Yürütme',
    outcome: 'Isı, sıcaklık ve iç enerji arasındaki ilişkiyi eşit miktarda ısı alan farklı numunelerin sıcaklık değişimlerinden çıkarır.',
    context: 'Özdeş ısıtıcılarla eşit miktarda ısı verilen iki farklı kütleli/öz ısılı sıvı kabında moleküllerin ortalama titreşim hızını ve termometre okumalarını karşılaştırmak.',
    steps: [
      'Tahmin Et: Farklı kütledeki veya farklı türdeki iki sıvıya eşit miktarda ısı verilirse son sıcaklıkları eşit olur mu?',
      'Gözle: Hedef ısıyı sabit tutup Kap A ve Kap B kütleleri ile Kap B sıvısının türünü değiştirerek sıcaklık artışlarını karşılaştır.',
      'Açıkla: İç enerji, ısı ve sıcaklık kavramları arasındaki farkı ve eşit ısının neden farklı sıcaklık değişimleri yarattığını açıkla.'
    ],
    misconception: 'Eşit ısı verilen iki cismin son sıcaklıklarının eşit olacağı veya "cismin ısısı" ifadesinin doğru olduğu sanılır; oysa ısı yalnızca aktarılan enerjidir, cismin sahip olduğu enerji iç enerjidir.',
    boundary: 'Çevreye ısı kaybı ve sıvının yaptığı iş ihmal edilir. Her kap için iç enerji artışı aktarılan ısıya eşittir. Molekül hareketleri temsili, zeytinyağı için model üst sınırı 200 °C’dir.',
    legend: [
      { color: PALETTE.red, label: 'Kap A (Saf Su)' },
      { color: PALETTE.blue, label: 'Kap B (Karşılaştırma)' },
      { color: PALETTE.amber, label: 'Aktarılan Isı' }
    ],
    controls: [
      { id: 'qKJ', label: 'Hedef Isı', min: 0, max: 200, step: 5, default: 80, unit: 'kJ' },
      { id: 'mA', label: 'Kap A Kütlesi', min: 0.5, max: 3.0, step: 0.5, default: 1.0, unit: 'kg' },
      { id: 'mB', label: 'Kap B Kütlesi', min: 0.5, max: 3.0, step: 0.5, default: 2.5, unit: 'kg' },
      {
        id: 'cB',
        label: 'Kap B Sıvısı',
        type: 'select',
        default: 4184,
        options: [
          { value: 4184, label: 'Saf Su (4184)' },
          { value: 2440, label: 'Etil Alkol (2440)' },
          { value: 1970, label: 'Zeytinyağı (1970)' }
        ]
      }
    ],
    presets: [
      { label: 'Kütle Etkisi (1 – 2.5 kg)', values: { qKJ: 100, mA: 1.0, mB: 2.5, cB: 4184 } },
      { label: 'Öz Isı (Su – Zeytinyağı)', values: { qKJ: 80, mA: 1.5, mB: 1.5, cB: 1970 } },
      { label: 'Eşit Sıcaklık Artışı', values: { qKJ: 120, mA: 1.0, mB: 1.0, cB: 4184 } }
    ],
    probe: {
      question: 'Başlangıç sıcaklıkları 20 °C olan 1 kg su ile 2 kg suya özdeş ısıtıcılarla eşit miktarda ısı veriliyor. Son durum için hangisi doğrudur?',
      options: [
        '1 kg suyun sıcaklık artışı 2 kg suyun 2 katı olur',
        '2 kg suyun sıcaklık artışı 1 kg suyun 2 katı olur',
        'İç enerjileri değişmez',
        'İkisinin de son sıcaklığı eşit olur'
      ],
      correct: 0,
      explanation: 'Eşit miktarda ısı aktarıldığında aynı öz ısıya sahip maddelerden kütlesi yarıya düşenin sıcaklık artışı 2 katına çıkar.'
    },
    init(state) {
      const makeMols = (count) => Array.from({ length: count }, (_, i) => ({
        u: ((i * 37) % 100) / 100,
        v: ((i * 53 + 17) % 100) / 100,
        ang: (i * 2.39996) % (Math.PI * 2)
      }));
      state.molsA = makeMols(18);
      state.molsB = makeMols(26);
    },
    update(state, dt) {
      const { tA, tB } = liquidHeating(state);

      // RMS molecular speed scales as sqrt(T_Kelvin) — amplified visually for clear contrast
      const stepMols = (mols, tempC) => {
        if (!mols) return;
        const speed = 0.52 * Math.sqrt((tempC + 273.15) / 293.15);
        for (const m of mols) {
          m.u += Math.cos(m.ang) * speed * dt;
          m.v += Math.sin(m.ang) * speed * dt;
          if (m.u < 0.06 || m.u > 0.94) { m.ang = Math.PI - m.ang; m.u = clamp(m.u, 0.06, 0.94); }
          if (m.v < 0.06 || m.v > 0.94) { m.ang = -m.ang; m.v = clamp(m.v, 0.06, 0.94); }
        }
      };
      stepMols(state.molsA, tA);
      stepMols(state.molsB, tB);
    },
    render2D(lab, state) {
      lab.setView(-0.2, -0.18, 15.9, '', 8.25);
      lab.drawStudioBay({ mode: 'heat' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const { heatKJ, tA, tB } = liquidHeating(state);
      const end = liquidHeating({ ...state, qKJ: 200 });
      const thermometerMax = Math.max(100, Math.ceil(Math.max(end.tA, end.tB) / 20) * 20);

      lab.drawLabBench(-3.2, -7.5, 7.4, { thickness: 0.44, ticks: true });

      const toHex2 = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');

      const drawBeakerUnit = (cx, mass, tempC, mols, accent, title) => {
        const bw = 3.4;
        const bh = 3.6;
        const baseY = -2.35;
        const fillH = clamp(0.85 + (mass / 3.0) * 2.35, 1.0, 3.2);

        // Electric lab hotplate heater underneath resting on oak bench with soft contact shadow
        const hL = lab.toScreen(cx - 1.95, baseY);
        const hR = lab.toScreen(cx + 1.95, baseY - 0.85);
        const hw = hR.x - hL.x;
        const hh = hR.y - hL.y;
        const heatFrac = clamp(heatKJ / 200, 0, 1);

        ctx.save();
        // Contact shadow on bench
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath();
        ctx.ellipse((hL.x + hR.x) * 0.5, hR.y + 1, hw * 0.54, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Brushed metallic hotplate chassis
        const hpGrad = ctx.createLinearGradient(hL.x, hL.y, hL.x, hR.y);
        hpGrad.addColorStop(0, lab.isDark ? '#475569' : '#cbd5e1');
        hpGrad.addColorStop(0.35, lab.isDark ? '#334155' : '#94a3b8');
        hpGrad.addColorStop(1, lab.isDark ? '#1e293b' : '#475569');
        ctx.fillStyle = hpGrad;
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(hL.x, hL.y, hw, hh, 7);
        ctx.fill();
        ctx.stroke();

        // Ceramic heating top plate
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(hL.x + 10, hL.y - 3, hw - 20, 7);

        // Glowing serpentine electric nichrome heater coil + upward radiant thermal glow
        if (state.qKJ > 0) {
          const glowGrad = ctx.createRadialGradient(
            (hL.x + hR.x) * 0.5, hL.y, 6,
            (hL.x + hR.x) * 0.5, hL.y, hw * 0.52
          );
          glowGrad.addColorStop(0, `rgba(251, 146, 60, ${0.42 * heatFrac})`);
          glowGrad.addColorStop(0.6, `rgba(239, 68, 68, ${0.18 * heatFrac})`);
          glowGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = glowGrad;
          ctx.beginPath();
          ctx.arc((hL.x + hR.x) * 0.5, hL.y, hw * 0.52, Math.PI, Math.PI * 2);
          ctx.fill();

          // Glowing nichrome coil loops across top plate
          ctx.strokeStyle = `rgba(251, 191, 36, ${0.45 + 0.55 * heatFrac})`;
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          const nLoops = 6;
          for (let i = 0; i <= nLoops; i++) {
            const x1 = lerp(hL.x + 18, hR.x - 18, i / nLoops);
            const yOff = i % 2 === 0 ? 0 : 4;
            if (i === 0) ctx.moveTo(x1, hL.y + yOff);
            else ctx.lineTo(x1, hL.y + yOff);
          }
          ctx.stroke();
        }

        // Power LED & rotary temperature control knob on hotplate front panel
        const panelY = hL.y + hh * 0.58;
        ctx.fillStyle = state.qKJ > 0 ? '#ef4444' : '#64748b';
        ctx.beginPath();
        ctx.arc(hL.x + 22, panelY, 3.8, 0, Math.PI * 2);
        ctx.fill();

        const knobX = hR.x - 26;
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(knobX, panelY, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        const knobAng = -Math.PI * 0.75 + heatFrac * Math.PI * 1.5;
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(knobX, panelY);
        ctx.lineTo(knobX + Math.cos(knobAng) * 6.5, panelY + Math.sin(knobAng) * 6.5);
        ctx.stroke();
        ctx.restore();

        // Fluid fill tinted subtly warmer with temperature
        const hotness = clamp((tempC - 20) / 80, 0, 1);
        const rCol = Math.round(lerp(6, 239, hotness));
        const gCol = Math.round(lerp(182, 88, hotness));
        const bCol = Math.round(lerp(212, 68, hotness));
        const fluidHex = `#${toHex2(rCol)}${toHex2(gCol)}${toHex2(bCol)}`;

        // Borosilicate graduated glass beaker with volumetric fluid & meniscus
        lab.drawGlassBeaker(cx, baseY, bw, bh, clamp(fillH / bh, 0.25, 0.90), fluidHex);

        // Moving 3D-shaded molecules inside liquid (kinetic energy scales with T)
        ctx.save();
        const activeCount = Math.max(8, Math.round(mass * 8));
        for (let i = 0; i < Math.min(activeCount, (mols || []).length); i++) {
          const m = mols[i];
          const mx = cx - bw / 2 + 0.25 + m.u * (bw - 0.5);
          const my = baseY + 0.22 + m.v * (fillH - 0.42);
          const sp = lab.toScreen(mx, my);
          ctx.fillStyle = `rgb(${rCol}, ${gCol}, ${bCol})`;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.beginPath();
          ctx.arc(sp.x - 1.3, sp.y - 1.3, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Photorealistic capillary glass thermometer beside beaker with mounting clip
        const tx = cx + bw / 2 + 0.72;
        const tBot = baseY + 0.1;
        const tH = bh + 0.35;
        const clipL = lab.toScreen(cx + bw / 2, baseY + bh - 0.25);
        const clipR = lab.toScreen(tx, baseY + bh - 0.25);
        ctx.save();
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(clipL.x, clipL.y);
        ctx.lineTo(clipR.x, clipR.y);
        ctx.stroke();
        ctx.restore();
        lab.drawThermometer(tx, tBot, tH, tempC, 0, thermometerMax);
        const mercY = lerp(tBot, tBot + tH, tempC / thermometerMax);

        lab.queueLabel(`${title} (${fmt(mass, 1)} kg)`, cx, baseY + bh + 1.05, { color: accent });
        lab.queueLabel(`${fmt(tempC, 1)} °C`, tx + 0.65, mercY, { color: PALETTE.red });
      };

      drawBeakerUnit(-3.75, state.mA, tA, state.molsA, PALETTE.red, 'Kap A • Su');
      const nameB = state.cB === 4184 ? 'Su' : state.cB === 2440 ? 'Alkol' : 'Yağ';
      drawBeakerUnit(2.85, state.mB, tB, state.molsB, PALETTE.blue, `Kap B · ${nameB}`);
      const stopped = heatKJ < state.qKJ;
      lab.queueLabel(stopped ? `Sıvı sınırı · ${fmt(heatKJ, 1)} kJ / kap` : `${fmt(heatKJ, 1)} kJ / kap`,
        0, -3.92, { color: PALETTE.amber });

      lab.registerScrubHandle(
        'heat_qkj',
        -3.75,
        -2.78,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.qKJ;
          state.qKJ = clamp(Math.round((base + dxPx * 0.9) / 5) * 5, 0, 200);
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ Isı Q (kJ)', getValue: () => state.qKJ }
      );
      lab.registerScrubHandle(
        'heat_mass_b',
        2.85,
        -0.8,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.mB;
          state.mB = clamp(Math.round((base - dyPx / 45) * 2) / 2, 0.5, 3.0);
          state.syncUI?.();
        },
        { radius: 20, color: PALETTE.blue, axis: 'y', hint: '↕ Kütle m_B', getValue: () => state.mB }
      );
    },
    measure(state) {
      const { heatKJ, limitKJ, tA, tB } = liquidHeating(state);
      const endKJ = Math.min(200, limitKJ);
      const end = liquidHeating({ ...state, qKJ: endKJ });
      return {
        metrics: [
          { label: 'Kap A Sıcaklığı', value: fmt(tA, 1), unit: '°C' },
          { label: 'Kap B Sıcaklığı', value: fmt(tB, 1), unit: '°C' },
          { label: 'Aktarılan Isı / Kap', value: fmt(heatKJ, 1), unit: 'kJ', energyKind: 'eHeat', joules: heatKJ * 1000 },
          { label: 'İç Enerji Artışı / Kap', value: fmt(heatKJ, 1), unit: 'kJ' }
        ],
        headers: ['Q (kJ)', 'm_A (kg)', 'T_A (°C)', 'm_B (kg)', 'c_B (J/(kg·K))', 'T_B (°C)'],
        row: [fmt(heatKJ, 1), fmt(state.mA, 1), fmt(tA, 1), fmt(state.mB, 1), fmt(state.cB, 0), fmt(tB, 1)],
        plot: {
          title: 'Sıcaklık – Aktarılan Isı',
          xLabel: 'Aktarılan Isı (kJ)',
          yLabel: 'T (°C)',
          xMin: 0,
          xMax: endKJ,
          yMin: 15,
          yMax: Math.max(35, Math.ceil(Math.max(end.tA, end.tB) / 10) * 10 + 5),
          color: PALETTE.red,
          curveFn: (qv) => liquidHeating({ ...state, qKJ: qv }).tA,
          primaryLabel: 'Kap A',
          secondaryLabel: 'Kap B',
          secondaryFn: (qv) => liquidHeating({ ...state, qKJ: qv }).tB,
          secondaryColor: PALETTE.blue,
          point: { x: heatKJ, y: tA }
        }
      };
    }
  },

  /* =========================================================================
   * 3. FİZ.9.4.6 — Katılarda Isı İletim Hızı (Fourier Yasası)
   * ========================================================================= */
  {
    code: 'FİZ.9.4.6',
    grade: 9,
    theme: 'Enerji',
    mode: '2d',
    supports3D: true,
    title: 'Katı Maddelerde Isı İletim Hızı',
    skill: 'FBAB12 • Isı İletim Hızı ve Yansıtma (KB2.15)',
    outcome: 'Katılarda ısı iletim hızını değiştiren koşulları gözlem verileriyle açıklar ve günlük yaşamdaki yalıtım seçimlerini değerlendirir.',
    context: 'Binalarda ısı yalıtımı tasarımında yalıtım köpüğü, ahşap, tuğla, cam, beton ve çelik duvarların kışın ısı kaybını nasıl etkilediğini karşılaştırmak.',
    steps: [
      'Tahmin Et: Aynı odadaki metal kapı kolunun ahşap kapıdan daha soğuk hissedilmesi sıcaklığının daha düşük olmasından mı kaynaklanır?',
      'Gözle: Duvar malzemesini, kalınlığını, yüzey alanını ve sıcaklık farkını değiştirerek birim zamandaki ısı iletim hızını kaydet.',
      'Açıkla: Isı iletim hızının kalınlık, alan, sıcaklık farkı ve malzemeye nasıl bağlı olduğunu binalardaki ısı yalıtımıyla ilişkilendirerek açıkla.'
    ],
    misconception: 'Kışın metal kapı kolunun ahşap kapıdan daha soğuk hissedilmesinin nedeni sıcaklığının daha düşük olması sanılır; oysa ikisi de oda sıcaklığındadır, metalin ısı iletim hızı çok yüksek olduğu için elimizden hızla ısı çeker.',
    boundary: 'Tek boyutlu kararlı ısı iletimi varsayılır; taşınım (konveksiyon) ve ışınım kayıpları kapsam dışındadır.',
    legend: [
      { color: PALETTE.red, label: 'Sıcak Ortam' },
      { color: PALETTE.blue, label: 'Soğuk Ortam' },
      { color: PALETTE.amber, label: 'Isı Akışı' }
    ],
    controls: [
      {
        id: 'kMat',
        label: 'Duvar Malzemesi',
        type: 'select',
        default: 0.72,
        options: [
          { value: 0.035, label: 'Yalıtım Köpüğü (0.035)' },
          { value: 0.15, label: 'Ahşap (0.15)' },
          { value: 0.72, label: 'Tuğla (0.72)' },
          { value: 1.05, label: 'Cam (1.05)' },
          { value: 1.70, label: 'Beton (1.70)' },
          { value: 50.0, label: 'Çelik (50.0)' }
        ]
      },
      { id: 'thickCm', label: 'Duvar Kalınlığı', min: 2, max: 40, step: 2, default: 10, unit: 'cm' },
      { id: 'area', label: 'Duvar Alanı', min: 0.5, max: 6.0, step: 0.5, default: 2.0, unit: 'm²' },
      { id: 'tHot', label: 'Sıcak Yüzey', min: 20, max: 100, step: 1, default: 60, unit: '°C' },
      { id: 'tCold', label: 'Soğuk Yüzey', min: -20, max: 20, step: 1, default: 0, unit: '°C' }
    ],
    presets: [
      { label: 'Yalıtımlı Duvar', values: { kMat: 0.035, thickCm: 10, area: 2.0, tHot: 24, tCold: -6 } },
      { label: 'Tuğla Duvar (10 cm)', values: { kMat: 0.72, thickCm: 10, area: 2.0, tHot: 60, tCold: 0 } },
      { label: 'Çelik Levha', values: { kMat: 50.0, thickCm: 10, area: 2.0, tHot: 60, tCold: 0 } }
    ],
    probe: {
      question: 'Aynı sıcaklık farkı ve aynı yüzey alanına sahip duvarlardan hangisinde birim zamandaki ısı kaybı EN AZ olur?',
      options: [
        'İnce çelik levha',
        'Kalın beton duvar',
        'İnce cam pencere',
        'Kalın yalıtım köpüğü paneli'
      ],
      correct: 3,
      explanation: 'Birim zamandaki ısı iletim hızı iletim katsayısı ve yüzey alanıyla doğru, duvar kalınlığıyla ters orantılıdır. Bu nedenle iletim katsayısı en küçük (yalıtım köpüğü) ve kalınlığı en büyük olan panel ısı kaybını en aza indirir.'
    },
    init(state) {
      state.fluxPhase = 0;
    },
    update(state, dt) {
      const dT = Math.max(0, state.tHot - state.tCold);
      const dx = state.thickCm / 100;
      const P = (state.kMat * state.area * dT) / dx;
      const animSpeed = 0.22 + Math.log10(1 + P) * 0.35;
      state.fluxPhase = (state.fluxPhase + animSpeed * dt) % 1;
    },
    render2D(lab, state) {
      const compact = lab.width < 640;
      lab.setView(0, -0.45, 17.4, '', 10.2);
      lab.drawStudioBay({ mode: 'thermo' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const dT = Math.max(0, state.tHot - state.tCold);
      const dx = state.thickCm / 100;
      const P = (state.kMat * state.area * dT) / dx;

      // Wall slab visual width scales with thickness (1.4 to 5.4 world units)
      const wallW = lerp(1.4, 5.4, (state.thickCm - 2) / 38);
      const wallH = lerp(3.0, 5.2, (state.area - 0.5) / 5.5);
      const halfW = wallW * 0.5;
      const halfH = wallH * 0.5;

      // Laboratory workbench underneath conduction chamber
      lab.drawLabBench(-halfH - 0.4, -8.5, 8.5, { thickness: 0.42, ticks: true });

      // Hot chamber on left, Cold chamber on right
      const hotL = lab.toScreen(-7.8, halfH + 0.4);
      const hotR = lab.toScreen(-halfW, -halfH - 0.4);
      const coldL = lab.toScreen(halfW, halfH + 0.4);
      const coldR = lab.toScreen(7.8, -halfH - 0.4);

      ctx.save();
      // Soft contact shadow along oak bench beneath conduction apparatus
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(hotL.x + 2, hotR.y - 1, coldR.x - hotL.x - 4, 5);
      // Tezgah sabitleme kelepçeleri ve pirinç cıvatalar
      for (const cxB of [hotL.x + 12, hotR.x - 12, coldL.x + 12, coldR.x - 12]) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(cxB - 6, hotR.y - 5, 12, 6);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(cxB, hotR.y - 2, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Hot chamber background & borosilicate chamber frame
      ctx.fillStyle = lab.isDark ? 'rgba(239, 68, 68, 0.22)' : 'rgba(239, 68, 68, 0.13)';
      ctx.fillRect(hotL.x, hotL.y, hotR.x - hotL.x, hotR.y - hotL.y);
      ctx.strokeStyle = lab.isDark ? 'rgba(248, 113, 113, 0.48)' : 'rgba(220, 38, 38, 0.42)';
      ctx.lineWidth = 2;
      ctx.strokeRect(hotL.x, hotL.y, hotR.x - hotL.x, hotR.y - hotL.y);

      // Glowing vertical electric heater coil along left wall of Hot Chamber
      const hCoilX = hotL.x + 14;
      const hotGlow = clamp((state.tHot - 20) / 80, 0.15, 1);
      ctx.strokeStyle = `rgba(251, 146, 60, ${0.4 + 0.6 * hotGlow})`;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const nCoils = 8;
      for (let i = 0; i <= nCoils; i++) {
        const cy = lerp(hotL.y + 18, hotR.y - 18, i / nCoils);
        const cx = hCoilX + (i % 2 === 0 ? -5 : 5);
        if (i === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.stroke();

      // Cold chamber background & borosilicate chamber frame
      ctx.fillStyle = lab.isDark ? 'rgba(59, 130, 246, 0.22)' : 'rgba(59, 130, 246, 0.13)';
      ctx.fillRect(coldL.x, coldL.y, coldR.x - coldL.x, coldR.y - coldL.y);
      ctx.strokeStyle = lab.isDark ? 'rgba(96, 165, 250, 0.48)' : 'rgba(37, 99, 235, 0.42)';
      ctx.lineWidth = 2;
      ctx.strokeRect(coldL.x, coldL.y, coldR.x - coldL.x, coldR.y - coldL.y);

      // Finned aluminum heatsink along right wall of Cold Chamber
      const sinkX = coldR.x - 16;
      ctx.fillStyle = lab.isDark ? '#64748b' : '#94a3b8';
      ctx.fillRect(sinkX + 6, coldL.y + 14, 8, (coldR.y - coldL.y) - 28);
      for (let i = 0; i < 6; i++) {
        const fy = lerp(coldL.y + 22, coldR.y - 22, i / 5);
        ctx.fillRect(sinkX - 6, fy - 2, 14, 4);
      }
      // Subtle frost crystals on heatsink ONLY when T₂ ≤ 0 °C (strictly physically accurate!)
      if (state.tCold <= 0) {
        ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
        for (let i = 0; i < 6; i++) {
          const fy = lerp(coldL.y + 22, coldR.y - 22, i / 5);
          ctx.beginPath();
          ctx.arc(sinkX - 7, fy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Conducting wall / metallic rod with live temperature-color gradient (hot -> cold)
      const wTL = lab.toScreen(-halfW, halfH);
      const wBR = lab.toScreen(halfW, -halfH);
      const slabW = wBR.x - wTL.x;
      const slabH = wBR.y - wTL.y;
      const grad = ctx.createLinearGradient(wTL.x, 0, wBR.x, 0);
      grad.addColorStop(0, '#ef4444');
      grad.addColorStop(0.5, '#f59e0b');
      grad.addColorStop(1, '#3b82f6');
      ctx.fillStyle = grad;
      ctx.fillRect(wTL.x, wTL.y, slabW, slabH);

      // Material-specific subtle surface texture overlay inside slab
      ctx.save();
      ctx.beginPath();
      ctx.rect(wTL.x, wTL.y, slabW, slabH);
      ctx.clip();
      if (state.kMat >= 20) {
        // Brushed metallic steel sheen
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
        ctx.lineWidth = 1.5;
        for (let y = wTL.y + 6; y < wBR.y; y += 8) {
          ctx.beginPath();
          ctx.moveTo(wTL.x, y);
          ctx.lineTo(wBR.x, y);
          ctx.stroke();
        }
      } else if (state.kMat <= 0.05) {
        // EPS foam beads texture
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        for (let x = wTL.x + 10; x < wBR.x; x += 16) {
          for (let y = wTL.y + 10; y < wBR.y; y += 16) {
            ctx.beginPath();
            ctx.arc(x, y, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (state.kMat === 0.72) {
        // Brick mortar courses
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.lineWidth = 1.5;
        for (let y = wTL.y + 18; y < wBR.y; y += 22) {
          ctx.beginPath();
          ctx.moveTo(wTL.x, y);
          ctx.lineTo(wBR.x, y);
          ctx.stroke();
        }
      }
      // Microscopic vibrating atomic lattice inside conducting slab (hot left vibrates strongly -> cold right calmly)
      const cols = Math.max(3, Math.min(7, Math.round(slabW / 24)));
      const latticeRows = Math.max(4, Math.min(7, Math.round(slabH / 28)));
      for (let r = 0; r < latticeRows; r++) {
        for (let col = 0; col < cols; col++) {
          const u = (col + 0.5) / cols;
          const v = (r + 0.5) / latticeRows;
          const localHeat = clamp(1 - u, 0.08, 1);
          const amp = (dT / 80) * localHeat * 4.2;
          const freq = (state.fluxPhase || 0) * Math.PI * 2 * (1 + localHeat * 3);
          const ax = wTL.x + u * slabW + Math.sin(freq + r * 1.9 + col * 2.3) * amp;
          const ay = wTL.y + v * slabH + Math.cos(freq * 1.3 + col * 1.7 + r) * amp;
          ctx.fillStyle = `rgba(255, 255, 255, ${0.24 + localHeat * 0.30})`;
          ctx.beginPath();
          ctx.arc(ax, ay, 2.6 + localHeat * 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      ctx.strokeStyle = c.metalDark;
      ctx.lineWidth = 3;
      ctx.strokeRect(wTL.x, wTL.y, slabW, slabH);

      // 3 Live wax/temperature probes mounted along the top edge of the conducting slab
      const probeFracs = compact && slabW < 75 ? [0.5] : [0.2, 0.5, 0.8];
      for (const u of probeFracs) {
        const pxW = lerp(-halfW, halfW, u);
        const localT = state.tHot - dT * u;
        const pTop = lab.toScreen(pxW, halfH);
        const melted = localT >= 45;

        // Brass probe stem inserted into top of conducting slab
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(pTop.x, pTop.y + 6);
        ctx.lineTo(pTop.x, pTop.y - 16);
        ctx.stroke();

        // Wax bead indicator (solid amber/ivory if < 45°C, softened/melting droplet if ≥ 45°C)
        ctx.fillStyle = melted ? '#fbbf24' : '#fef3c7';
        ctx.strokeStyle = melted ? '#ef4444' : '#92400e';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        if (melted) {
          ctx.ellipse(pTop.x, pTop.y - 11, 6.5, 4, 0, 0, Math.PI * 2);
        } else {
          ctx.arc(pTop.x, pTop.y - 17, 5, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.stroke();

        // Compact local temperature readout above probe
        ctx.fillStyle = lab.isDark ? '#f8fafc' : '#0f172a';
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${Math.round(localT)}°`, pTop.x, pTop.y - 26);
      }

      // Animated heat flux chevrons moving from Hot -> Cold
      const rows = [-halfH * 0.55, 0, halfH * 0.55];
      const phase = state.fluxPhase || 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (dT > 0) {
        for (const ry of rows) {
          for (let k = 0; k < 3; k++) {
            const u = (phase + k / 3) % 1;
            const wx = lerp(-halfW + 0.2, halfW - 0.2, u);
            const sp = lab.toScreen(wx, ry);
            ctx.globalAlpha = Math.sin(u * Math.PI);
            ctx.beginPath();
            ctx.moveTo(sp.x - 6, sp.y - 6);
            ctx.lineTo(sp.x + 3, sp.y);
            ctx.lineTo(sp.x - 6, sp.y + 6);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;

      // Dimension bracket for Δx below wall
      const dL = lab.toScreen(-halfW, -halfH - 1.0);
      const dR = lab.toScreen(halfW, -halfH - 1.0);
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dL.x, dL.y);
      ctx.lineTo(dR.x, dR.y);
      ctx.moveTo(dL.x, dL.y - 6);
      ctx.lineTo(dL.x, dL.y + 6);
      ctx.moveTo(dR.x, dR.y - 6);
      ctx.lineTo(dR.x, dR.y + 6);
      ctx.stroke();
      ctx.restore();

      // Live capillary thermometers inside Hot & Cold chambers
      lab.drawThermometer(-6.7, -halfH * 0.72, halfH * 1.44, state.tHot, -25, 110);
      lab.drawThermometer(6.7, -halfH * 0.72, halfH * 1.44, state.tCold, -25, 110);

      lab.queueLabel(`Sıcak: ${state.tHot} °C`, -5.0, 0, { color: PALETTE.red });
      lab.queueLabel(`Soğuk: ${state.tCold} °C`, 5.0, 0, { color: PALETTE.blue });
      lab.queueLabel(`Kalınlık: ${state.thickCm} cm`, 0, -halfH - 1.5, { color: c.text });
      lab.queueLabel(P === 0 ? 'Net akış yok' : `${fmt(P, 1)} W →`, 0, halfH + (lab.width < 520 ? 2.15 : 1.35), { color: PALETTE.amber });

      const thermBot = -halfH * 0.72;
      const thermH = halfH * 1.44;
      lab.registerHandle(
        'wall_thick',
        halfW,
        0,
        (wx) => {
          const widthW = clamp(Math.abs(wx) * 2, 1.4, 5.4);
          state.thickCm = clamp(Math.round((2 + ((widthW - 1.4) / 4.0) * 38) / 2) * 2, 2, 40);
          state.syncUI?.();
        },
        { radius: 17, color: PALETTE.amber, hint: 'Kalınlık Δx' }
      );
      lab.registerHandle(
        'hot_temp',
        -6.7,
        thermBot + ((state.tHot + 25) / 135) * thermH,
        (_wx, wy) => {
          const frac = (wy - thermBot) / Math.max(0.1, thermH);
          state.tHot = clamp(Math.round(-25 + frac * 135), 20, 100);
          state.syncUI?.();
        },
        { radius: 16, color: PALETTE.red, hint: 'Sıcak yüzey' }
      );
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([3.34, 3.27, 7.35], [0, 1.62, 0]);
      addBench(vp, 6.65, 3.25, 0);
      const root = vp.simRoot;
      const aluminum = pbrMat(vp, 'steel');
      const frame = pbrMat(vp, 'darkSteel');
      const brass = pbrMat(vp, 'brass');
      const box = (parent, mat, size, xyz) => {
        const part = new THREE.Mesh(vp.track(new THREE.BoxGeometry(...size)), mat);
        part.castShadow = true;
        part.receiveShadow = true;
        part.position.set(...xyz);
        parent.add(part);
        return part;
      };
      box(root, frame, [5.88, 0.10, 2.99], [0, 0.055, 0]);
      for (const z of [-1.29, 1.29]) {
        box(root, aluminum, [5.53, 0.048, 0.105], [0, 0.13, z]);
        for (let i = -13; i <= 13; i++) {
          box(root, frame, [0.011, 0.006, i % 5 === 0 ? 0.088 : 0.05], [i * 0.20, 0.156, z]);
        }
      }
      const faceMat = customMat(vp, { color: 0xffffff, roughness: 0.67 });
      const heatColor = customMat(vp, { color: 0xc24c24, emissive: 0xf05a24, roughness: 0.40 });
      const coldColor = customMat(vp, { color: 0x257b9b, emissive: 0x1583cb, roughness: 0.32 });
      const textures = new Map();
      for (const material of [
        { value: 0.035, base: '#d8d3b0', feature: '#aaa385', style: 'foam' },
        { value: 0.15, base: '#c39461', feature: '#8c6042', style: 'wood' },
        { value: 0.72, base: '#b65b42', feature: '#e1b998', style: 'brick' },
        { value: 1.05, base: '#8fbfc5', feature: '#d2e4e7', style: 'glass' },
        { value: 1.70, base: '#8c969a', feature: '#b5bbba', style: 'concrete' },
        { value: 50, base: '#a6b5bf', feature: '#d4e3e8', style: 'steel' }
      ]) {
        const tile = document.createElement('canvas');
        tile.width = tile.height = 128;
        const g = tile.getContext('2d');
        g.fillStyle = material.base;
        g.fillRect(0, 0, 128, 128);
        g.fillStyle = material.feature;
        if (material.style === 'brick') {
          for (let row = 0; row <= 6; row++) {
            g.fillRect(0, row * 22, 128, 2);
            for (let x = row % 2 ? 16 : 0; x <= 128; x += 32) g.fillRect(x, row * 22, 2, 22);
          }
        } else if (material.style === 'concrete' || material.style === 'foam') {
          for (let i = 0; i < 294; i++) {
            const x = (i * 47 + i * i) % 127;
            const y = (i * 73 + i * i * 2) % 127;
            g.globalAlpha = i % 3 === 0 ? 0.72 : 0.35;
            g.beginPath();
            g.arc(x, y, material.style === 'foam' ? 1.4 : 0.93, 0, Math.PI * 2);
            g.fill();
          }
        } else if (material.style === 'wood') {
          g.strokeStyle = material.feature;
          g.lineWidth = 0.9;
          for (let y = 3; y < 128; y += 5) {
            g.globalAlpha = 0.30 + 0.4 * Math.abs(Math.sin(y));
            g.beginPath();
            g.moveTo(0, y);
            g.bezierCurveTo(43, y - 5, 74, y + 7, 128, y - 1);
            g.stroke();
          }
        } else {
          g.globalAlpha = 0.32;
          for (let i = -128; i < 128; i += material.style === 'glass' ? 34 : 6) {
            g.setTransform(1, material.style === 'glass' ? 0.42 : 0.07, 0, 1, 0, 0);
            g.fillRect(0, i, 128, material.style === 'glass' ? 8 : 1);
          }
        }
        const texture = vp.track(new THREE.CanvasTexture(tile));
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        textures.set(material.value, texture);
      }
      const sample = box(root, faceMat, [1, 1, 1], [0, 1, 0]);
      const module = (plateMat, hot) => {
        const group = new THREE.Group();
        root.add(group);
        const plate = box(group, plateMat, [0.14, 1, 1], [0, 0, 0]);
        const housing = box(group, frame, [0.29, 1, 1], [hot ? -0.215 : 0.215, 0, 0]);
        const topBrace = box(group, aluminum, [0.45, 0.062, 1], [0, 0.48, 0]);
        const baseBrace = box(group, aluminum, [0.45, 0.062, 1], [0, -0.48, 0]);
        const dial = box(group, brass, [0.074, 0.27, 0.32], [hot ? -0.25 : 0.25, 0.32, 0.5]);
        const foot = box(group, frame, [0.57, 0.15, 0.58], [0, -0.5, 0]);
        return { group, plate, housing, topBrace, baseBrace, dial, foot };
      };
      const hot = module(heatColor, true);
      const cold = module(coldColor, false);
      const fluxArrows = Array.from({ length: 4 }, () => vp.makeArrow3D(0xf59e0b, 0.034));
      const display = addInstrumentDisplay(vp, root, [0, 3.54, -0.65], 3.33, 1.12);
      const _simPtLight = new THREE.PointLight(0xfb923c, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      vp.simRoot.add(_simPtLight);
      return { sample, faceMat, heatColor, coldColor, hot, cold, fluxArrows, textures, display, material: null };
    },
    update3D(vp, ctx, state) {
      if (!ctx?.sample) return;
      const depth = lerp(0.50, 2.55, (state.thickCm - 2) / 38);
      const width = Math.sqrt(clamp(state.area, 0.5, 6.0)) * 1.035;
      const centerY = width / 2 + 0.16;
      ctx.sample.scale.set(depth, width, width);
      ctx.sample.position.set(0, centerY, 0);
      if (ctx.material !== state.kMat) {
        ctx.faceMat.map = ctx.textures.get(state.kMat) || ctx.textures.get(0.72);
        ctx.faceMat.needsUpdate = true;
        ctx.material = state.kMat;
      }
      for (const [module, sign] of [[ctx.hot, -1], [ctx.cold, 1]]) {
        const { group, plate, housing, topBrace, baseBrace, dial, foot } = module;
        group.position.set(sign * (depth / 2 + 0.07), centerY, 0);
        plate.scale.set(1, width + 0.065, width + 0.065);
        housing.scale.set(1, width * 0.97, width * 0.97);
        topBrace.scale.z = baseBrace.scale.z = width + 0.13;
        topBrace.position.y = width / 2 + 0.014;
        baseBrace.position.y = -width / 2;
        foot.position.y = -centerY + 0.13;
        dial.position.y = width * 0.31;
        dial.position.z = width * 0.5 + 0.04;
      }
      ctx.heatColor.emissiveIntensity = clamp((state.tHot - 10) / 105, 0.08, 0.72);
      ctx.coldColor.emissiveIntensity = clamp((20 - state.tCold) / 65, 0.08, 0.57);
      const dT = Math.max(0, state.tHot - state.tCold);
      const power = state.kMat * state.area * dT / (state.thickCm / 100);
      const canShow = vp.showVectors !== false && power > 0;
      const phase = state.fluxPhase || 0;
      const scale = clamp(0.38 + Math.log10(1 + power) * 0.11, 0.38, 0.89);
      ctx.fluxArrows.forEach((arrow, i) => {
        const u = (phase + i * 0.25) % 1;
        const x = lerp(-depth / 2 - 0.42, depth / 2 + 0.34, u);
        const length = Math.min(scale, depth / 2 + 0.54 - x);
        arrow.set([x, centerY + width / 2 + 0.18, (i % 2 ? 1 : -1) * width * 0.31], [canShow ? length : 0, 0, 0]);
      });
      const temperatures = `${fmt(state.tHot, 0)} °C   →   ${fmt(state.tCold, 0)} °C`;
      const values = `${fmt(state.thickCm, 0)} cm   ·   ${fmt(state.area, 1)} m²   ·   ${fmt(power, 1)} W`;
      const material = this.controls.find(control => control.id === 'kMat').options.find(option => option.value === state.kMat);
      ctx.display.paint(`${state.kMat}|${temperatures}|${values}`, g => {
        g.textAlign = 'center';
        g.fillStyle = '#b6d6ef';
        g.font = '500 27px system-ui';
        g.fillText(material?.label.replace(/ \(.*$/, '') || 'Malzeme kesiti', 256, 38);
        g.fillStyle = '#fff4ec';
        g.font = '600 37px system-ui';
        g.fillText(temperatures, 256, 94);
        g.fillStyle = '#a8dbed';
        g.font = '500 29px system-ui';
        drawRichCtxText(g, values, 256, 145);
      });
    },
    render3D(vp, ctx, state) {
      return this.update3D(vp, ctx, state);
    },
    measure(state) {
      const dT = Math.max(0, state.tHot - state.tCold);
      const dx = state.thickCm / 100;
      const P = (state.kMat * state.area * dT) / dx;
      const rTh = dx / (state.kMat * state.area);
      return {
        metrics: [
          { label: 'Isı İletim Hızı', value: fmt(P, 1), unit: 'W' },
          { label: 'Sıcaklık Farkı', value: fmt(dT, 0), unit: 'K' },
          { label: 'Isıl Direnç', value: fmt(rTh, 3), unit: 'K/W' },
          { label: 'İletim Katsayısı', value: fmt(state.kMat, 3), unit: 'W/(m·K)' }
        ],
        headers: ['k (W/(m·K))', 'Δx (cm)', 'A (m²)', 'ΔT (K)', 'P (W)'],
        row: [fmt(state.kMat, 3), fmt(state.thickCm, 0), fmt(state.area, 1), fmt(dT, 0), fmt(P, 1)],
        plot: {
          title: 'Isı İletim Hızı – Kalınlık',
          xLabel: 'Kalınlık (cm)',
          yLabel: 'Isı akış hızı (W)',
          xMin: 2,
          xMax: 40,
          yMin: 0,
          yMax: Math.max(10, Math.ceil(((state.kMat * state.area * Math.max(1, dT)) / 0.02) * 1.05)),
          color: PALETTE.amber,
          curveFn: (cm) => (state.kMat * state.area * dT) / Math.max(0.02, cm / 100),
          point: { x: state.thickCm, y: P }
        }
      };
    }
  }
];
