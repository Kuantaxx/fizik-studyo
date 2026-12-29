import * as studioArt from '../studio_illustration.js';
/**
 * 9. Sınıf Fizik — Fizik Bilimi ve Isı-Sıcaklık
 * TYMM: FİZ.9.1.1, FİZ.9.4.1, FİZ.9.4.6
 */
import { CONST, clamp, lerp, fmt, sci, liquidHeating } from '../../core/math.js';
import { PALETTE, drawRichText, drawRichCtxText } from '../../core/canvas2d.js';
import { addBench, addInstrumentDisplay, customMat, pbrMat } from '../../core/rigs3d_helpers.js';
import { drawSkyBackdrop, drawFlowStreamlines, drawInstrumentPill, drawStudioIcon } from './g9_visual_kit.js';

const THUNDER_SCENE_UNITS_PER_KM = 1.65;
const SOLAR_REF_POWER_W = 420; // W at 100% intensity and d = 1.0 m (inverse-square model)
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
    prompt: 'Olay 4: Buzun erimesi ve taneciklerin düzeni',
    phenomenon: 'Buz erirken çevreden enerji alır. Sabit basınçta saf buz ve su birlikte dengedeyken sıcaklık değişmez.',
    clue: 'Isı aktarımı, hâl değişimi ve moleküller arası etkileşimler.',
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

const DISC_ICON_KEYS = ['astronomy', 'biology', 'art', 'chemistry', 'math', 'music'];

function drawDisciplineMiniIcon(ctx, x, y, idx, color, lab = null) {
  const iconKey = DISC_ICON_KEYS[idx];
  const drew = drawStudioIcon(ctx, iconKey, x, y, 26, lab);
  if (drew) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (idx === 0) {
    // Astronomi: orbit ring & star
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 4.5, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (idx === 1) {
    // Biyoloji: eye + focal pupil
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.quadraticCurveTo(0, -6.5, 9, 0);
    ctx.quadraticCurveTo(0, 6.5, -9, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (idx === 2) {
    // Görsel Sanatlar: prism + beam
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(7.5, 6);
    ctx.lineTo(-7.5, 6);
    ctx.closePath();
    ctx.stroke();
  } else if (idx === 3) {
    // Kimya: Erlenmeyer flask
    ctx.beginPath();
    ctx.moveTo(-2.5, -7);
    ctx.lineTo(2.5, -7);
    ctx.lineTo(2.5, -2);
    ctx.lineTo(7.5, 6.5);
    ctx.lineTo(-7.5, 6.5);
    ctx.lineTo(-2.5, -2);
    ctx.closePath();
    ctx.stroke();
  } else if (idx === 4) {
    // Matematik: axes & curve
    ctx.beginPath();
    ctx.moveTo(-7, -6);
    ctx.lineTo(-7, 6);
    ctx.lineTo(7, 6);
    ctx.moveTo(-5, 4);
    ctx.quadraticCurveTo(0, 2, 6, -5);
    ctx.stroke();
  } else {
    // Müzik: tuning fork / acoustic wave
    ctx.beginPath();
    ctx.moveTo(-4, -7);
    ctx.lineTo(-4, -1);
    ctx.arc(0, -1, 4, Math.PI, 0, true);
    ctx.lineTo(4, -7);
    ctx.moveTo(0, 3);
    ctx.lineTo(0, 7);
    ctx.stroke();
  }
  ctx.restore();
}

function renderDisciplines911(lab, state) {
  const ctx = lab.ctx;
  const isDark = lab.isDark;
  const caseIdx = clamp(Math.round(Number(state.caseIdx) || 0), 0, DISCIPLINES_911.length - 1);
  const guess = Number.isFinite(Number(state.guessDisc)) ? Math.round(Number(state.guessDisc)) : -1;
  const item = DISCIPLINES_911[caseIdx];
  const solved = state.solvedDiscs instanceof Set ? state.solvedDiscs : new Set();
  const isCorrect = guess === caseIdx;
  const hasGuess = guess >= 0 && guess < DISCIPLINES_911.length;

  const bgCard = isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.94)';
  const borderMuted = isDark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(15, 23, 42, 0.14)';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textSub = isDark ? '#cbd5e1' : '#334155';

  // Top phenomenon prompt card
  const topCenter = lab.toScreen(0, 2.72);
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
  ctx.fillText(`OLAY KARTI ${caseIdx + 1} / 6  ·  İPUCU: ${item.clue.toUpperCase()}`, topCenter.x, topCenter.y - 23);
  ctx.font = '600 13px "Outfit", system-ui, sans-serif';
  ctx.fillStyle = textMain;
  const lines = wrapCanvasLines(ctx, item.phenomenon, cardW - 44).slice(0, 2);
  lines.forEach((ln, i) => ctx.fillText(ln, topCenter.x, topCenter.y + (lines.length === 1 ? 8 : i * 18)));

  // Inductive mind-map: central hub + 6 clickable TYMM discipline nodes
  const hub = lab.toScreen(0, -0.25);
  const nodeCoords = [
    [-4.65, 0.98], [-5.0, -0.25], [-4.65, -1.48],
    [4.65, 0.98], [5.0, -0.25], [4.65, -1.48]
  ];
  const nodeW = Math.min(204, (lab.width - 250) / 2);
  const nodeH = 54;

  DISCIPLINES_911.forEach((disc, idx) => {
    const [wx, wy] = nodeCoords[idx];
    const np = lab.toScreen(wx, wy);
    const isSolved = solved.has(idx);
    const isPicked = hasGuess && guess === idx;
    const edgeColor = isSolved ? PALETTE.emerald : (isPicked && !isCorrect ? PALETTE.amber : borderMuted);

    ctx.save();
    ctx.strokeStyle = isSolved ? disc.color : edgeColor;
    ctx.lineWidth = isSolved ? 2.6 : 1.3;
    if (!isSolved) ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(np.x + (wx < 0 ? nodeW / 2 : -nodeW / 2), np.y);
    ctx.lineTo(hub.x + (wx < 0 ? -80 : 80), hub.y);
    ctx.stroke();
    ctx.restore();

    // Soft elevation shadow + frosted gradient card
    ctx.fillStyle = isDark ? 'rgba(2, 6, 23, 0.36)' : 'rgba(15, 23, 42, 0.08)';
    ctx.beginPath();
    ctx.roundRect(np.x - nodeW / 2, np.y - nodeH / 2 + 2.5, nodeW, nodeH, 10);
    ctx.fill();
    ctx.fillStyle = isSolved
      ? (isDark ? 'rgba(16, 185, 129, 0.16)' : 'rgba(16, 185, 129, 0.12)')
      : (isPicked && !isCorrect ? (isDark ? 'rgba(245, 158, 11, 0.16)' : 'rgba(245, 158, 11, 0.12)') : bgCard);
    ctx.strokeStyle = isSolved ? disc.color : edgeColor;
    ctx.lineWidth = isSolved || isPicked ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.roundRect(np.x - nodeW / 2, np.y - nodeH / 2, nodeW, nodeH, 10);
    ctx.fill();
    ctx.stroke();

    if (nodeW > 30) {
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(np.x - nodeW / 2 + 10, np.y - nodeH / 2 + 1.1);
      ctx.lineTo(np.x + nodeW / 2 - 10, np.y - nodeH / 2 + 1.1);
      ctx.stroke();
    }

    drawDisciplineMiniIcon(ctx, np.x - nodeW / 2 + 22, np.y, idx, disc.color, lab);

    ctx.textAlign = 'left';
    ctx.font = '700 12.5px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = textMain;
    ctx.fillText(isSolved ? `✓ ${disc.short}` : disc.short, np.x - nodeW / 2 + 40, np.y - (isSolved ? 8 : 0));
    if (isSolved) {
      ctx.font = '500 10.5px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = textSub;
      ctx.fillText(disc.pillar, np.x - nodeW / 2 + 40, np.y + 10);
    }

    const pick = lab.toWorld(np.x + nodeW / 2 - 16, np.y);
    lab.registerHandle(`disc_pick_${idx}`, pick.x, pick.y, () => {}, {
      radius: 22,
      color: disc.color,
      hint: `Seç: ${disc.short}`,
      onRelease: () => {
        state.guessDisc = idx;
        if (!(state.solvedDiscs instanceof Set)) state.solvedDiscs = new Set();
        if (idx === caseIdx) state.solvedDiscs.add(caseIdx);
        state.syncUI?.();
      }
    });
  });

  // Central inductive definition hub
  const hubR = 78;
  ctx.fillStyle = isDark ? 'rgba(2, 6, 23, 0.42)' : 'rgba(15, 23, 42, 0.10)';
  ctx.beginPath();
  ctx.arc(hub.x, hub.y + 4, hubR, 0, Math.PI * 2);
  ctx.fill();

  const hubG = ctx.createRadialGradient(hub.x - 16, hub.y - 22, 6, hub.x, hub.y, hubR);
  if (isDark) {
    hubG.addColorStop(0, '#1e293b');
    hubG.addColorStop(1, '#0f172a');
  } else {
    hubG.addColorStop(0, '#ffffff');
    hubG.addColorStop(1, '#e6fffa');
  }
  ctx.fillStyle = hubG;
  ctx.strokeStyle = solved.size >= 3 ? PALETTE.emerald : borderMuted;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(hub.x, hub.y, hubR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (solved.size > 0) {
    ctx.strokeStyle = PALETTE.emerald;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(hub.x, hub.y, hubR + 5, -Math.PI / 2, -Math.PI / 2 + (solved.size / 6) * Math.PI * 2);
    ctx.stroke();
  }

  if (hubR >= 68) {
    drawStudioIcon(ctx, 'physics', hub.x, hub.y - 50, 26, lab);
  }

  ctx.textAlign = 'center';
  ctx.font = '800 13px "Outfit", system-ui, sans-serif';
  ctx.fillStyle = isDark ? '#5eead4' : '#0f766e';
  ctx.fillText('FİZİK BİLİMİ', hub.x, hub.y - 24);
  ctx.font = '600 10.5px "Outfit", system-ui, sans-serif';
  ctx.fillStyle = textMain;
  const hubCopy = solved.size >= 3
    ? 'Bu olayların ortak yanı ne? Kendi fizik tanımını yaz.'
    : `Tümevarım: ${solved.size}/6 bağ kuruldu. Üç olayın ortak yönünü bul.`;
  wrapCanvasLines(ctx, hubCopy, hubR * 1.65).forEach((ln, i, arr) => {
    ctx.fillText(ln, hub.x, hub.y - 2 + (i - (arr.length - 1) / 2) * 13 + 12);
  });

  // Bottom feedback strip
  const bot = lab.toScreen(0, -3.08);
  const stripW = Math.min(lab.width - 36, 680);
  let stripText = 'Yukarıdaki olayı incele ve tuvaldeki ilgili disiplin düğümüne tıkla.';
  if (isCorrect) {
    stripText = `✓ Doğru: ${item.name} · Ortak fizik ekseni: ${item.pillar}`;
  } else if (hasGuess) {
    stripText = `Tekrar dene: ${DISCIPLINES_911[guess].short} yerine ipucundaki temel sürece odaklan.`;
  }
  drawMissionBadge911(ctx, bot.x, bot.y, stripW, stripText, isCorrect, isDark);
  ctx.restore();
}

export const GRADE9_HEAT_SCIENCE = [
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
      { label: 'Kütle Etkisi', values: { qKJ: 100, mA: 1.0, mB: 2.5, cB: 4184 } },
      { label: 'Öz Isı', values: { qKJ: 80, mA: 1.5, mB: 1.5, cB: 1970 } },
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

        // Power LED with glowing halo & knurled rotary temperature control knob on hotplate front panel
        const panelY = hL.y + hh * 0.58;
        if (state.qKJ > 0) {
          const ledHalo = ctx.createRadialGradient(hL.x + 22, panelY, 1, hL.x + 22, panelY, 11);
          ledHalo.addColorStop(0, 'rgba(239, 68, 68, 0.58)');
          ledHalo.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = ledHalo;
          ctx.beginPath();
          ctx.arc(hL.x + 22, panelY, 11, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = state.qKJ > 0 ? '#ef4444' : '#475569';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(hL.x + 22, panelY, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const knobX = hR.x - 26;
        const knobGrad = ctx.createRadialGradient(knobX - 2.5, panelY - 2.5, 1, knobX, panelY, 9.5);
        knobGrad.addColorStop(0, '#475569');
        knobGrad.addColorStop(0.65, '#1e293b');
        knobGrad.addColorStop(1, '#020617');
        ctx.fillStyle = knobGrad;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(knobX, panelY, 9.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        const knobAng = -Math.PI * 0.75 + heatFrac * Math.PI * 1.5;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(knobX, panelY);
        ctx.lineTo(knobX + Math.cos(knobAng) * 6.8, panelY + Math.sin(knobAng) * 6.8);
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(knobX, panelY, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Fluid fill tinted subtly warmer with temperature
        const hotness = clamp((tempC - 20) / 80, 0, 1);
        const rCol = Math.round(lerp(6, 239, hotness));
        const gCol = Math.round(lerp(182, 88, hotness));
        const bCol = Math.round(lerp(212, 68, hotness));
        const fluidHex = `#${toHex2(rCol)}${toHex2(gCol)}${toHex2(bCol)}`;

        // Borosilicate graduated glass beaker with volumetric fluid & meniscus
        lab.drawGlassBeaker(cx, baseY, bw, bh, clamp(fillH / bh, 0.25, 0.90), fluidHex);
        // Sıcaklık arttıkça hızlanan konveksiyon/ısı akış çizgileri
        if (state.qKJ > 0) {
          const pBotH = lab.toScreen(cx, baseY + 0.12);
          const pTopH = lab.toScreen(cx, baseY + fillH - 0.15);
          for (const ox of [-0.45, 0.45]) {
            const pX = lab.toScreen(cx + ox, 0).x;
            drawFlowStreamlines(ctx, [
              [pX, pBotH.y],
              [pX + (ox < 0 ? -6 : 6), (pBotH.y + pTopH.y) * 0.5],
              [pX, pTopH.y]
            ], {
              t: state.t || 0,
              speed: 18 + hotness * 42,
              color: PALETTE.amber,
              width: 1.5,
              alpha: 0.46,
              chevrons: 2
            });
          }
        }

        // Moving 3D-shaded molecules inside liquid (kinetic energy scales with T)
        ctx.save();
        const activeCount = Math.max(8, Math.round(mass * 8));
        for (let i = 0; i < Math.min(activeCount, (mols || []).length); i++) {
          const m = mols[i];
          const mx = cx - bw / 2 + 0.25 + m.u * (bw - 0.5);
          const my = baseY + 0.22 + m.v * (fillH - 0.42);
          const sp = lab.toScreen(mx, my);
          const mg = ctx.createRadialGradient(sp.x - 1.5, sp.y - 1.5, 0.4, sp.x, sp.y, 4.4);
          mg.addColorStop(0, '#f8fafc');
          mg.addColorStop(0.35, `rgb(${Math.min(255, rCol + 45)}, ${Math.min(255, gCol + 45)}, ${Math.min(255, bCol + 45)})`);
          mg.addColorStop(1, `rgb(${Math.max(0, rCol - 55)}, ${Math.max(0, gCol - 55)}, ${Math.max(0, bCol - 55)})`);
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 4.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Photorealistic capillary glass thermometer beside beaker with dual-collar stainless bracket arm
        const tx = cx + bw / 2 + 0.72;
        const tBot = baseY + 0.1;
        const tH = bh + 0.35;
        const clipL = lab.toScreen(cx + bw / 2, baseY + bh - 0.25);
        const clipR = lab.toScreen(tx, baseY + bh - 0.25);
        ctx.save();
        const armGrad = ctx.createLinearGradient(0, clipL.y - 2.6, 0, clipL.y + 2.6);
        armGrad.addColorStop(0, '#f1f5f9');
        armGrad.addColorStop(0.5, '#94a3b8');
        armGrad.addColorStop(1, '#334155');
        ctx.fillStyle = armGrad;
        ctx.fillRect(clipL.x - 2, clipL.y - 2.2, Math.max(4, clipR.x - clipL.x + 2), 4.4);
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.roundRect(clipL.x - 4, clipL.y - 5, 8, 10, 2);
        ctx.roundRect(clipR.x - 5, clipR.y - 5, 10, 10, 2);
        ctx.fill();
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
      {
        const pComp = lab.toScreen(-0.45, 3.35);
        drawInstrumentPill(ctx, pComp.x, pComp.y, 'Eşit Q → Farklı ΔT', `ΔT_A=${fmt(tA - 20, 1)}°C · ΔT_B=${fmt(tB - 20, 1)}°C`, {
          accent: PALETTE.amber,
          dark: lab.isDark,
          align: 'center'
        });
      }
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
      { label: 'Tuğla Duvar', values: { kMat: 0.72, thickCm: 10, area: 2.0, tHot: 60, tCold: 0 } },
      { label: 'Çelik Levha', values: { kMat: 50.0, thickCm: 10, area: 2.0, tHot: 60, tCold: 0 } }
    ],
    probe: {
      question: 'Aynı sıcaklık farkı ve aynı yüzey alanına sahip duvarlardan hangisinde birim zamandaki ısı kaybı EN AZ olur?',
      options: [
        'İnce paslanmaz çelik levha',
        'Kalın donatılı beton duvar',
        'İnce tek katmanlı cam pencere',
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
      const wallW = lerp(2.05, 5.9, (state.thickCm - 2) / 38);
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
      // Soft contact shadow along bench beneath conduction apparatus
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse((hotL.x + coldR.x) * 0.5, hotR.y + 2, (coldR.x - hotL.x) * 0.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Brushed steel bench clamps & brass anchor bolts
      for (const cxB of [hotL.x + 12, hotR.x - 12, coldL.x + 12, coldR.x - 12]) {
        const clG = ctx.createLinearGradient(cxB - 6, hotR.y - 6, cxB + 6, hotR.y + 1);
        clG.addColorStop(0, '#64748b');
        clG.addColorStop(1, '#1e293b');
        ctx.fillStyle = clG;
        ctx.beginPath();
        ctx.roundRect(cxB - 6.5, hotR.y - 6, 13, 7, 2);
        ctx.fill();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(cxB, hotR.y - 2.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Hot chamber background & borosilicate chamber frame
      const hotG = ctx.createLinearGradient(hotL.x, hotL.y, hotR.x, hotR.y);
      hotG.addColorStop(0, lab.isDark ? 'rgba(239, 68, 68, 0.34)' : 'rgba(239, 68, 68, 0.20)');
      hotG.addColorStop(1, lab.isDark ? 'rgba(185, 28, 28, 0.14)' : 'rgba(254, 202, 202, 0.24)');
      ctx.fillStyle = hotG;
      ctx.beginPath();
      ctx.roundRect(hotL.x, hotL.y, hotR.x - hotL.x, hotR.y - hotL.y, [8, 2, 2, 8]);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? 'rgba(248, 113, 113, 0.62)' : 'rgba(220, 38, 38, 0.50)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Glowing vertical electric heater coil along left wall of Hot Chamber
      const hCoilX = hotL.x + 14;
      const hotGlow = clamp((state.tHot - 20) / 80, 0.15, 1);
      ctx.save();
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 8 + hotGlow * 8;
      ctx.strokeStyle = `rgba(251, 146, 60, ${0.45 + 0.55 * hotGlow})`;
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
      ctx.restore();

      // Cold chamber background & borosilicate chamber frame
      const coldG = ctx.createLinearGradient(coldL.x, coldL.y, coldR.x, coldR.y);
      coldG.addColorStop(0, lab.isDark ? 'rgba(37, 99, 235, 0.14)' : 'rgba(191, 219, 254, 0.24)');
      coldG.addColorStop(1, lab.isDark ? 'rgba(59, 130, 246, 0.34)' : 'rgba(59, 130, 246, 0.20)');
      ctx.fillStyle = coldG;
      ctx.beginPath();
      ctx.roundRect(coldL.x, coldL.y, coldR.x - coldL.x, coldR.y - coldL.y, [2, 8, 8, 2]);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? 'rgba(96, 165, 250, 0.62)' : 'rgba(37, 99, 235, 0.50)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Finned aluminum heatsink along right wall of Cold Chamber
      const sinkX = coldR.x - 16;
      const sinkG = ctx.createLinearGradient(sinkX - 6, 0, sinkX + 14, 0);
      sinkG.addColorStop(0, lab.isDark ? '#475569' : '#64748b');
      sinkG.addColorStop(0.5, lab.isDark ? '#94a3b8' : '#cbd5e1');
      sinkG.addColorStop(1, lab.isDark ? '#334155' : '#475569');
      ctx.fillStyle = sinkG;
      ctx.beginPath();
      ctx.roundRect(sinkX + 6, coldL.y + 14, 8, (coldR.y - coldL.y) - 28, 2);
      ctx.fill();
      for (let i = 0; i < 6; i++) {
        const fy = lerp(coldL.y + 22, coldR.y - 22, i / 5);
        ctx.beginPath();
        ctx.roundRect(sinkX - 6, fy - 2, 14, 4, 1.5);
        ctx.fill();
      }
      // Subtle frost crystals on heatsink ONLY when T₂ ≤ 0 °C (strictly physically accurate!)
      if (state.tCold <= 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(224, 242, 254, 0.90)';
        ctx.shadowColor = '#bae6fd';
        ctx.shadowBlur = 5;
        for (let i = 0; i < 6; i++) {
          const fy = lerp(coldL.y + 22, coldR.y - 22, i / 5);
          ctx.beginPath();
          ctx.arc(sinkX - 7, fy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Conducting wall / metallic rod with live temperature-color gradient (hot -> cold)
      const wTL = lab.toScreen(-halfW, halfH);
      const wBR = lab.toScreen(halfW, -halfH);
      const slabW = wBR.x - wTL.x;
      const slabH = wBR.y - wTL.y;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.30)';
      ctx.shadowBlur = 10;
      const grad = ctx.createLinearGradient(wTL.x, 0, wBR.x, 0);
      grad.addColorStop(0, '#ef4444');
      grad.addColorStop(0.5, '#f59e0b');
      grad.addColorStop(1, '#3b82f6');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(wTL.x, wTL.y, slabW, slabH, 3);
      ctx.fill();
      ctx.restore();

      // Material-specific subtle surface texture overlay inside slab
      ctx.save();
      ctx.beginPath();
      ctx.rect(wTL.x, wTL.y, slabW, slabH);
      ctx.clip();
      studioArt.surface(ctx,state.kMat>=20?'alloy':'rock',wTL.x,wTL.y,slabW,slabH,.62);
      for(const x of [wTL.x,wTL.x+slabW-4]){
        studioArt.metal(ctx,x,wTL.y,4,slabH,true);
        for(const y of [wTL.y+6,wTL.y+slabH-6])studioArt.collar(ctx,x+2,y,4,6);
      }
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
      for(const y of [wTL.y,wTL.y+slabH-4]){
        studioArt.metal(ctx,wTL.x,y,slabW,4);
        for(const d of [.11,.89])studioArt.collar(ctx,wTL.x+slabW*d,y+2,3,4);
      }

      // 3 Live wax/temperature probes mounted along the top edge of the conducting slab
      const probeFracs = compact && slabW < 75 ? [0.5] : [0.2, 0.5, 0.8];
      for (const u of probeFracs) {
        const pxW = lerp(-halfW, halfW, u);
        const localT = state.tHot - dT * u;
        const pTop = lab.toScreen(pxW, halfH);
        const melted = localT >= 45;

        studioArt.tubeFeedthrough(ctx,pTop.x,pTop.y,-1,7);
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

      // Animated heat flux streamlines & chevrons moving from Hot -> Cold
      const rows = [-halfH * 0.55, 0, halfH * 0.55];
      const phase = state.fluxPhase || 0;
      if (dT > 0) {
        const xFL = lab.toScreen(-halfW + 0.15, 0).x;
        const xFR = lab.toScreen(halfW - 0.15, 0).x;
        for (const ry of rows) {
          const fy = lab.toScreen(0, ry).y;
          drawFlowStreamlines(ctx, [[xFL, fy], [xFR, fy]], {
            t: phase,
            speed: clamp(P * 0.18 + 25, 24, 96),
            color: '#ffffff',
            width: 2.0,
            alpha: 0.72,
            chevrons: 3
          });
        }
      }
      {
        const pFourier = lab.toScreen(-7.8, halfH + 1.85);
        const pSlabTop = lab.toScreen(0, halfH);
        drawInstrumentPill(ctx, pFourier.x, Math.min(pFourier.y, pSlabTop.y - 50), 'Fourier Akısı', `k=${fmt(state.kMat, 2)} · ΔT=${fmt(dT, 0)}°C`, {
          accent: P > 400 ? PALETTE.red : PALETTE.amber,
          dark: lab.isDark,
          align: 'left'
        });
      }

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
