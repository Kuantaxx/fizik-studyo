import * as studioArt from '../studio_illustration.js';
/**
 * TYMM Fizik Laboratuvarı — 10. Sınıf Zenginleştirme / Derinleşme Simülasyonları
 * MEB Türkiye Yüzyılı Maarif Modeli Fizik 10. Sınıf Zenginleştirme Alanları & Öğretmen Kılavuz Kitabı:
 *  - FİZ.11.1.2-zengin : Gezegenlerde Çekim İvmesi ve Hareketli Referans (11. sınıf havuzuna aktarılır)
 *  - FİZ.10.3.3-zengin : Sıcaklığın Dirence Etkisi ve Direnç Renk Kodları
 *  - FİZ.10.3.4-zengin : Wheatstone (Vitston) Köprüsü Dengesi
 *  - FİZ.10.3.5-zengin : ★ EMK (ε), İç Dirençli Üreteç ve Batarya Süresi (Fen Lisesi)
 *  - FİZ.10.4.6-zengin : Gerilmiş Müzik Teli: Frekans ve Harmonikler
 */
import { clamp, fmt, solveDropFrame } from '../../core/math.js';
import { PALETTE, drawRichCtxText } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';
import { drawArrowPx, drawAtmosphere, drawBrassPin, drawCard, drawContactShadow, drawDigitalMeter, drawDimBracket, drawGlassSlab, drawMetalRect, drawPill, drawResistorSymbol, drawShadedSphere, drawStatusLED, drawWirePath, drawWoodBox, mixHex, rgbaFromHex, rrect, sampleBounds, toneColor } from '../enrichment_helpers.js';

/* ---------- 1. Planetary gravity & moving reference frame ---------- */
/* ---------- 2. Temperature coefficient of resistance & color bands ---------- */
const CONDUCTORS = {
  copper: { name: 'Bakır (Cu)', alpha: 0.00393, color: '#ea580c' },
  aluminum: { name: 'Alüminyum (Al)', alpha: 0.00429, color: '#94a3b8' },
  tungsten: { name: 'Tungsten (W)', alpha: 0.00450, color: '#f59e0b' },
  nichrome: { name: 'Nikrom', alpha: 0.00040, color: '#6366f1' },
  carbon: { name: 'Karbon (NTC)', alpha: -0.00050, color: '#10b981' }
};

const BAND_COLORS = [
  { name: 'Siyah', hex: '#111827' },
  { name: 'Kahve', hex: '#78350f' },
  { name: 'Kırmızı', hex: '#dc2626' },
  { name: 'Turuncu', hex: '#ea580c' },
  { name: 'Sarı', hex: '#eab308' },
  { name: 'Yeşil', hex: '#16a34a' },
  { name: 'Mavi', hex: '#2563eb' },
  { name: 'Mor', hex: '#7c3aed' },
  { name: 'Gri', hex: '#64748b' },
  { name: 'Beyaz', hex: '#f8fafc' }
];

function resistanceToBands(r0) {
  const val = clamp(Math.round(r0), 10, 9900);
  const exp = Math.floor(Math.log10(val)) - 1;
  const two = Math.round(val / Math.pow(10, exp));
  const d1 = clamp(Math.floor(two / 10), 1, 9);
  const d2 = clamp(two % 10, 0, 9);
  const mult = clamp(exp, 0, 4);
  return { d1, d2, mult, nominal: (d1 * 10 + d2) * Math.pow(10, mult) };
}

export function solveTempResistance(matKey, r0, tempC) {
  const mat = CONDUCTORS[matKey] || CONDUCTORS.copper;
  const dT = tempC - 20;
  const rT = Math.max(0.1, r0 * (1 + mat.alpha * dT));
  const pct = ((rT - r0) / r0) * 100;
  return { mat, dT, rT, pct, bands: resistanceToBands(r0) };
}

/* ---------- 3. Wheatstone bridge exact nodal solver ---------- */
export function solveWheatstone(V, r1, r2, r3, rx, rg = 50) {
  const g1 = 1 / r1;
  const g2 = 1 / r2;
  const g3 = 1 / r3;
  const gx = 1 / rx;
  const gg = 1 / rg;
  const a11 = g1 + g3 + gg;
  const a12 = -gg;
  const a21 = -gg;
  const a22 = g2 + gx + gg;
  const b1 = V * g1;
  const b2 = V * g2;
  const det = a11 * a22 - a12 * a21;
  const va = (b1 * a22 - b2 * a12) / det;
  const vb = (a11 * b2 - a21 * b1) / det;
  const vDiff = va - vb;
  const iG = vDiff * gg; // A (+: A -> B)
  const iTotal = (V - va) * g1 + (V - vb) * g2;
  const rEq = V / Math.max(1e-6, iTotal);
  const rxBalanced = (r2 * r3) / r1;
  const balanced = Math.abs(iG) < 1e-10;
  return { va, vb, vDiff, iG, iTotal, rEq, rxBalanced, balanced };
}

/* ---------- 4. EMF, internal resistance & battery life ---------- */
function solveInternalBattery(emf, rInt, rLoad, capAh) {
  const i = emf / Math.max(0.05, rInt + rLoad);
  const vTerm = emf - i * rInt;
  const vDrop = i * rInt;
  const pLoad = i * i * rLoad;
  const pInt = i * i * rInt;
  const pTotal = emf * i;
  const eff = (rLoad / (rInt + rLoad)) * 100;
  const hours = capAh / Math.max(0.01, i);
  const pMax = (emf * emf) / (4 * rInt);
  return { i, vTerm, vDrop, pLoad, pInt, pTotal, eff, hours, pMax };
}

/* ---------- 5. Stretched musical string harmonics ---------- */
const STRING_MATERIALS = {
  nylon: { name: 'Naylon (Gitar)', mu: 0.00055, color: '#e2e8f0' },
  steel: { name: 'Çelik (İnce Tel)', mu: 0.00085, color: '#38bdf8' },
  bronze: { name: 'Bronz (Akustik)', mu: 0.00220, color: '#f59e0b' },
  wound: { name: 'Sarımlı Bas Tel', mu: 0.00480, color: '#fb923c' }
};
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
function freqToNote(f) {
  if (!(f > 20)) return '—';
  const midi = Math.round(69 + 12 * Math.log2(f / 440));
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const oct = Math.floor(midi / 12) - 1;
  return `${name}${oct}`;
}

export function solveString(matKey, lengthM, tensionN, harmonic) {
  const mat = STRING_MATERIALS[matKey] || STRING_MATERIALS.steel;
  const n = Math.max(1, Math.round(Number(harmonic) || 1));
  const v = Math.sqrt(tensionN / mat.mu);
  const lambda = (2 * lengthM) / n;
  const f = (n * v) / (2 * lengthM);
  return { mat, n, v, lambda, f, note: freqToNote(f) };
}

export const GRADE10_ENRICHMENT_SIMS = [
  /* =========================================================================
   * 1. FİZ.11.1.2-zengin — Gezegenlerde Çekim İvmesi ve Hareketli Referans
   * ========================================================================= */
  {
    code: 'FİZ.11.1.2-zengin',
    outcomeCode: 'FİZ.11.1.2',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: false,
    enrichmentRef: 'TYMM 11.1 Kuvvet ve Hareket — Zenginleştirme: Gezegenlerde çekim ivmesi ve hareketli referans',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Gezegenlerde Çekim İvmesi ve Hareketli Referans',
    formula: 'h = ½gt²  |  x = v₀·t  |  v = √(v₀² + (gt)²)',
    skill: 'FBAB7 • Farklı Referans Sistemlerinde Düşme Hareketi Analizi',
    outcome: 'Farklı çekim ivmesine sahip gök cisimlerinde serbest düşme süresini karşılaştırır; sabit hızlı araçtan bırakılan cismin araç referansında düşey, yer referansında parabolik yörünge izlediğini gösterir.',
    context: 'TYMM 11.1 Kuvvet ve Hareket zenginleştirmesi doğrultusunda, Ay, Mars, Dünya ve Jüpiter’de sabit v₀ hızıyla giden vagon direğinden bırakılan topun iki farklı gözlemciye göre hareketi.',
    guide: [
      'Aynı h = 15 m yüksekliğinde Ay (1,62 m/s²) ile Jüpiter (24,79 m/s²) arasında geçiş yapıp düşme sürelerini karşılaştır.',
      'Vagon hızını v₀ = 0’dan 10 m/s’ye artır: düşme süresi t’nin hiç değişmediğini ve topun her zaman vagonun tam taban işaretine düştüğünü gözlemle.',
      'Kesikli parabolik izi (yerdeki gözlemci) ve vagon direğindeki düşey çizgiyi (vagondaki gözlemci) karşılaştır.'
    ],
    steps: [
      'Tahmin Et: Sabit hızla sağa giden açık vagonun direğinden bırakılan top, vagonun gerisine mi yoksa tam direğin dibine mi düşer?',
      'Gözle: Gök cismini ve vagon hızını değiştirerek düşme süresini ve çarpma noktasını izle.',
      'Açıkla: Yatayda net kuvvet sıfır olduğundan eylemsizliğin topu vagonla aynı yatay hızda nasıl taşıdığını açıkla.'
    ],
    misconception: 'Hareketli bir araçtan bırakılan cismin araç ilerlediği için geriye düşeceği düşünülür. Hava direnci ihmal edildiğinde cisim bırakıldığı anda aracın yatay hızına sahiptir ve yere düşene kadar araçla aynı yatay yolu alır.',
    boundary: 'Atmosfer sürtünmesi ve gezegen eğriliği ihmal edilmiştir; vagon sabit yatay v₀ hızıyla hareket eder.',
    legend: [
      { color: PALETTE.emerald, label: 'Yer Referansı İz (Parabol)' },
      { color: PALETTE.cyan, label: 'Araç Referansı İz (Düşey)' },
      { color: PALETTE.amber, label: 'Anlık Hız Vektörü' }
    ],
    controls: [
      {
        id: 'planet',
        label: 'Gök Cismi',
        type: 'select',
        default: 'earth',
        options: [
          { value: 'moon', label: 'Ay (1,62 m/s²)' },
          { value: 'mars', label: 'Mars (3,72 m/s²)' },
          { value: 'earth', label: 'Dünya (10 m/s²)' },
          { value: 'jupiter', label: 'Jüpiter (24,79 m/s²)' }
        ]
      },
      { id: 'h', label: 'Direk Yüksekliği', min: 4, max: 25, step: 1, default: 15, unit: 'm' },
      { id: 'vCart', label: 'Vagon Hızı', min: 0, max: 12, step: 0.5, default: 6, unit: 'm/s' }
    ],
    presets: [
      { label: 'Dünya · Hareketli Vagon', values: { planet: 'earth', h: 15, vCart: 6 } },
      { label: 'Ay · Yavaş Süzülüş', values: { planet: 'moon', h: 15, vCart: 4 } },
      { label: 'Mars · Orta Çekim', values: { planet: 'mars', h: 15, vCart: 6 } },
      { label: 'Jüpiter · Hızlı Düşüş', values: { planet: 'jupiter', h: 20, vCart: 10 } }
    ],
    probe: {
      question: 'Sabit 8 m/s yatay hızla giden trendeki bir yolcu elindeki bilyeyi serbest bırakıyor. Hava direnci yoksa bilye yere göre ve trene göre nasıl hareket eder?',
      options: [
        'İkisine göre de düşey doğru boyunca düşer.',
        'Trene göre düşey bir doğru, yere göre parabol çizer.',
        'Trene göre geriye doğru parabol, yere göre düşey düşer.',
        'Yere göre sabit hızla gider.'
      ],
      correct: 1,
      explanation: 'Bilye bırakıldığında trenle aynı 8 m/s yatay hıza sahiptir. Yatayda ivme olmadığından trene göre hep düşey hizada kalır, yere göre ise parabol çizer.'
    },
    init(st) { st.t = 0; st.dropTime = 0; st.finished = false; },
    onControlChange(st, id) { if (id !== 'scrub') this.init(st); },
    update(st, dt) {
      const { tFall } = solveDropFrame(st.planet, st.h, st.vCart);
      st.dropTime = Math.min(tFall, st.dropTime + Math.max(0, dt));
      st.finished = st.dropTime >= tFall;
    },
    measure(st) {
      const s = solveDropFrame(st.planet, st.h, st.vCart);
      const tNow = clamp(st.dropTime ?? 0, 0, s.tFall);
      const yNow = Math.max(0, st.h - 0.5 * s.p.g * tNow * tNow);
      return {
        metrics: [
          { label: 'Düşme Süresi (t)', value: fmt(s.tFall, 2), unit: 's' },
          { label: 'Yatay Yol (x)', value: fmt(s.range, 1), unit: 'm' },
          { label: 'Çarpma Hızı (v)', value: fmt(s.vHit, 1), unit: 'm/s' },
          { label: 'Çekim İvmesi (g)', value: fmt(s.p.g, 2), unit: 'm/s²' }
        ],
        headers: ['Gök Cismi', 'g (m/s²)', 'h (m)', 'v₀ (m/s)', 't (s)', 'x (m)'],
        row: [s.p.name, fmt(s.p.g, 2), fmt(st.h, 0), fmt(st.vCart, 1), fmt(s.tFall, 2), fmt(s.range, 1)],
        plot: {
          title: `Yükseklik – Zaman · ${s.p.name}`,
          xLabel: 'Zaman t (s)',
          yLabel: 'Yükseklik y (m)',
          xMin: 0,
          xMax: Math.max(0.5, s.tFall),
          yMin: 0,
          yMax: st.h * 1.08,
          color: PALETTE.emerald,
          curveFn: (t) => Math.max(0, st.h - 0.5 * s.p.g * t * t),
          point: { x: tNow, y: yNow }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 16, '', 9.0);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const s = solveDropFrame(st.planet, st.h, st.vCart);
      const tNow = clamp(Number(st.dropTime) || 0, 0, s.tFall);
      const frac = s.tFall > 1e-4 ? tNow / s.tFall : 0;

      const frame = lab.drawScienceFrame(-7.5, 4.05, 7.5, -3.55, { radius: 14 });
      const fx = frame.x, fy = frame.y, fw = frame.w, fh = frame.h;
      const gndY = lab.toScreen(0, -2.52).y;
      const skyH = Math.max(40, gndY - fy);

      ctx.save();
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.clip();

      // Distinct rich planetary atmosphere & terrain in both dark and light themes
      if (st.planet === 'moon') {
        drawAtmosphere(ctx, fx, fy, fw, skyH + 4, '#02040a', '#090f1d', '#162033', 0.65);
        for (let i = 0; i < 42; i++) {
          const sx = fx + ((i * 73 + 11) % 100) / 100 * fw;
          const sy = fy + 8 + ((i * 41 + 7) % 86) / 100 * skyH;
          ctx.fillStyle = `rgba(241, 245, 249, ${0.35 + (i % 4) * 0.16})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 0.7 + (i % 3) * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        // Distant crescent Earth hanging in the lunar sky
        const ex = fx + fw * 0.56, ey = fy + skyH * 0.24;
        drawShadedSphere(ctx, ex, ey, 16, '#38bdf8', { glow: 0.35, specular: 0.5 });
        ctx.fillStyle = '#070d19';
        ctx.beginPath();
        ctx.arc(ex + 7, ey - 3, 14.5, 0, Math.PI * 2);
        ctx.fill();

        // Regolith lunar ground with shaded craters
        const rg = ctx.createLinearGradient(0, gndY, 0, fy + fh);
        rg.addColorStop(0, '#94a3b8');
        rg.addColorStop(0.35, '#64748b');
        rg.addColorStop(1, '#334155');
        ctx.fillStyle = rg;
        ctx.fillRect(fx, gndY, fw, fy + fh - gndY);
        for (const [cxF, cyO, rx] of [[0.14, 18, 22], [0.38, 26, 30], [0.66, 17, 19], [0.86, 28, 26]]) {
          const cx = fx + fw * cxF;
          ctx.fillStyle = 'rgba(30, 41, 59, 0.42)';
          ctx.beginPath();
          ctx.ellipse(cx, gndY + cyO, rx, rx * 0.24, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.38)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(cx, gndY + cyO + 1, rx, rx * 0.22, 0, 0.1, Math.PI - 0.1);
          ctx.stroke();
        }
      } else if (st.planet === 'mars') {
        if (dark) drawAtmosphere(ctx, fx, fy, fw, skyH + 4, '#1a0a08', '#451a12', '#9a3412', 0.62);
        else drawAtmosphere(ctx, fx, fy, fw, skyH + 4, '#fdba74', '#fed7aa', '#ffedd5', 0.62);
        // Flat-topped canyon mesas along the horizon
        ctx.fillStyle = dark ? 'rgba(124, 45, 18, 0.55)' : 'rgba(194, 65, 12, 0.32)';
        ctx.beginPath();
        ctx.moveTo(fx, gndY);
        ctx.lineTo(fx + fw * 0.08, gndY - 34);
        ctx.lineTo(fx + fw * 0.24, gndY - 34);
        ctx.lineTo(fx + fw * 0.30, gndY - 12);
        ctx.lineTo(fx + fw * 0.48, gndY - 46);
        ctx.lineTo(fx + fw * 0.62, gndY - 46);
        ctx.lineTo(fx + fw * 0.70, gndY - 16);
        ctx.lineTo(fx + fw * 0.85, gndY - 28);
        ctx.lineTo(fx + fw, gndY - 8);
        ctx.lineTo(fx + fw, gndY);
        ctx.closePath();
        ctx.fill();
        const mg = ctx.createLinearGradient(0, gndY, 0, fy + fh);
        mg.addColorStop(0, '#c2410c');
        mg.addColorStop(0.5, '#9a3412');
        mg.addColorStop(1, '#431407');
        ctx.fillStyle = mg;
        ctx.fillRect(fx, gndY, fw, fy + fh - gndY);
      } else if (st.planet === 'jupiter') {
        drawAtmosphere(ctx, fx, fy, fw, skyH + 4, dark ? '#1f1209' : '#fef3c7', dark ? '#5a3118' : '#fde68a', dark ? '#92400e' : '#fdba74', 0.58);
        // Atmospheric cloud bands & iconic oval vortex
        const bands = [
          [0.18, 16, 'rgba(251, 191, 36, 0.16)'],
          [0.36, 22, 'rgba(180, 83, 9, 0.22)'],
          [0.58, 18, 'rgba(254, 243, 199, 0.18)'],
          [0.78, 24, 'rgba(154, 52, 18, 0.24)']
        ];
        for (const [yf, bh, col] of bands) {
          ctx.fillStyle = col;
          ctx.fillRect(fx, fy + skyH * yf, fw, bh);
        }
        const spotG = ctx.createRadialGradient(fx + fw * 0.54, fy + skyH * 0.62, 4, fx + fw * 0.54, fy + skyH * 0.62, 44);
        spotG.addColorStop(0, 'rgba(234, 88, 12, 0.55)');
        spotG.addColorStop(0.6, 'rgba(194, 65, 12, 0.28)');
        spotG.addColorStop(1, 'rgba(194, 65, 12, 0)');
        ctx.fillStyle = spotG;
        ctx.beginPath();
        ctx.ellipse(fx + fw * 0.54, fy + skyH * 0.62, 46, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        const jg = ctx.createLinearGradient(0, gndY, 0, fy + fh);
        jg.addColorStop(0, '#b45309');
        jg.addColorStop(0.5, '#78350f');
        jg.addColorStop(1, '#3b1c08');
        ctx.fillStyle = jg;
        ctx.fillRect(fx, gndY, fw, fy + fh - gndY);
      } else {
        if (dark) {
          drawAtmosphere(ctx, fx, fy, fw, skyH + 4, '#08203e', '#0c4a6e', '#0369a1', 0.60);
        } else {
          drawAtmosphere(ctx, fx, fy, fw, skyH + 4, '#38bdf8', '#bae6fd', '#f0f9ff', 0.56);
        }
        // Soft cumulus clouds
        ctx.fillStyle = dark ? 'rgba(186, 230, 253, 0.14)' : 'rgba(255, 255, 255, 0.82)';
        for (const [cxF, cyF, rx] of [[0.20, 0.24, 38], [0.50, 0.18, 32], [0.64, 0.34, 28]]) {
          const cx = fx + fw * cxF, cy = fy + skyH * cyF;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, 11, 0, 0, Math.PI * 2);
          ctx.ellipse(cx - rx * 0.45, cy + 3, rx * 0.55, 8, 0, 0, Math.PI * 2);
          ctx.ellipse(cx + rx * 0.48, cy + 3, rx * 0.52, 7.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Rolling emerald horizon hills
        ctx.fillStyle = dark ? 'rgba(20, 83, 45, 0.58)' : 'rgba(34, 197, 94, 0.36)';
        ctx.beginPath();
        ctx.moveTo(fx, gndY);
        for (let i = 0; i <= 24; i++) {
          const t = i / 24;
          ctx.lineTo(fx + t * fw, gndY - 12 - Math.sin(t * Math.PI * 2.4) * 14 - Math.cos(t * Math.PI * 4.2) * 5);
        }
        ctx.lineTo(fx + fw, gndY);
        ctx.closePath();
        ctx.fill();
        const eg = ctx.createLinearGradient(0, gndY, 0, fy + fh);
        eg.addColorStop(0, dark ? '#166534' : '#22c55e');
        eg.addColorStop(0.32, dark ? '#14532d' : '#15803d');
        eg.addColorStop(1, dark ? '#052e16' : '#14532d');
        ctx.fillStyle = eg;
        ctx.fillRect(fx, gndY, fw, fy + fh - gndY);
      }

      // Brushed steel railway I-beam & timber cross-ties resting on the surface
      for (let tx = fx + 10; tx < fx + fw - 8; tx += 22) {
        drawMetalRect(ctx, tx, gndY - 2, 11, 8, { tone: 'dark', radius: 1.5 });
      }
      drawMetalRect(ctx, fx, gndY - 7, fw, 6, { tone: 'steel', radius: 0, bevel: true });

      studioArt.surface(ctx,'rock',fx,gndY,fw,fy+fh-gndY,.72);
      // Horizontal range mapping for Earth-observer view (left of inset camera)
      const dropHWorld = st.h * 0.168;
      const bodyWidth = clamp(2.52 * lab.scale, 74, 152);
      const roofHeight = Math.min(bodyWidth * 140 / 437, clamp(0.97 * lab.scale, 31, 60));
      const railTop = gndY - 7;
      const deckYWorld = (lab.toScreen(0,0).y - railTop + roofHeight + 8.5) / lab.scale;
      const startXW = -5.65;
      const xScale = 0.126;
      const xSpanW = s.range * xScale;
      ctx.save();
      ctx.strokeStyle = '#d0e4df';
      ctx.fillStyle = '#f1f8ed';
      ctx.textAlign = 'center';
      ctx.font = '650 10px system-ui';
      ctx.beginPath();
      for (let i = 0; i <= 65; i += 5) {
        const tick = lab.toScreen(startXW + xScale * i, -2.46);
        const major = i % 10 === 0;
        ctx.moveTo(tick.x, tick.y);
        ctx.lineTo(tick.x, tick.y - (major ? 10 : 5));
        if (major) ctx.fillText(`${i} m`, tick.x, tick.y + 12);
      }
      ctx.stroke();
      ctx.restore();
      const cartXW = startXW + xSpanW * frac;
      const ballYW = deckYWorld + dropHWorld * (1 - frac * frac);

      const startPx = lab.toScreen(startXW, deckYWorld + dropHWorld);
      const cartPx = lab.toScreen(cartXW, deckYWorld);
      const ballPx = lab.toScreen(cartXW, ballYW);
      const topMastPx = lab.toScreen(cartXW, deckYWorld + dropHWorld + 0.25);
      const hitPx = lab.toScreen(startXW + xSpanW, deckYWorld);

      // Dashed parabolic ground-frame trajectory & stroboscopic ghost spheres
      if (s.range > 0.08) {
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        for (let i = 0; i <= 32; i++) {
          const u = i / 32;
          const pp = lab.toScreen(startXW + xSpanW * u, deckYWorld + dropHWorld * (1 - u * u));
          if (i === 0) ctx.moveTo(pp.x, pp.y);
          else ctx.lineTo(pp.x, pp.y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        for (let k = 1; k <= 5; k++) {
          const u = k / 6;
          if (u >= frac) break;
          const gp = lab.toScreen(startXW + xSpanW * u, deckYWorld + dropHWorld * (1 - u * u));
          ctx.fillStyle = `rgba(251, 191, 36, ${0.18 + u * 0.28})`;
          ctx.beginPath();
          ctx.arc(gp.x, gp.y, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Rolling lab cart with contact shadow + anodized vertical truss gantry mast
      drawContactShadow(ctx, cartPx.x, gndY - 5, 48, 5.5, 0.36);
      // Gantry mast mounted on rear of cart with cantilever release arm
      const mastX = cartPx.x - Math.min(32,bodyWidth*.29);
      const mastBase = railTop - roofHeight * .59;
      drawMetalRect(ctx, mastX-7, mastBase-8, 14, 11, {tone:'steel',radius:2});
      drawMetalRect(ctx, mastX - 3.5, topMastPx.y, 7, mastBase - topMastPx.y, { tone: 'anodized', dir: 'h', radius: 2 });
      // Diagonal gusset brace
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(mastX + 2, topMastPx.y + 22);
      ctx.lineTo(cartPx.x - 10, topMastPx.y + 4);
      ctx.stroke();
      // Overhead cantilever arm & release electromagnet coil
      drawMetalRect(ctx, mastX - 4, topMastPx.y - 3, cartPx.x - mastX + 17, 7.5, { tone: 'steel', radius: 2.5, bevel: true });
      drawMetalRect(ctx, cartPx.x - 10, topMastPx.y + 4, 20, 8, { tone: 'copper', radius: 2 });
      drawStatusLED(ctx, cartPx.x + 15, topMastPx.y + 0.8, 3.2, frac < 0.04 ? PALETTE.emerald : PALETTE.amber, true, true);
      drawBrassPin(ctx, mastX, topMastPx.y + 0.8, 3.2, 'brass');

      // Vertical reference guide line attached to moving cart
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.38)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cartPx.x, topMastPx.y + 12);
      ctx.lineTo(cartPx.x, cartPx.y);
      ctx.stroke();
      ctx.restore();

      const dropCarDrawn = drawSimSprite(ctx, 'ev_car', cartPx.x, railTop, bodyWidth, {
        maxH: clamp(0.97 * lab.scale, 31, 60),
        anchorY: 'bottom',
        shadow: true,
        shadowBlur: 7,
        shadowOffsetY: 2
      });
      if(dropCarDrawn)studioArt.alloys(ctx,'ev_car',cartPx.x,railTop,dropCarDrawn.w,cartPx.x-startPx.x);
      if (!dropCarDrawn) {
        lab.drawCart(cartXW, (lab.toScreen(0,0).y - railTop) / lab.scale, 1.9, 0.54, {
          style: 'road',
          label: st.vCart > 0 ? `${fmt(st.vCart, 0)} m/s` : 'Durgun',
          color: PALETTE.cyan,
          travel: cartXW
        });
      }

      // Target bullseye pad on cart roof + dynamic expanding shadow under falling ball
      const padY = railTop - roofHeight;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.78)';
      ctx.beginPath();
      ctx.ellipse(cartPx.x, padY, 13, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cartPx.x, padY, 7.5, 2.0, 0, 0, Math.PI * 2);
      ctx.fill();
      drawContactShadow(ctx, cartPx.x, padY, 4 + frac * 8, 1.4 + frac * 2.1, 0.12 + frac * 0.38);

      // Instantaneous velocity arrow & glossy shaded falling amber sphere
      const vyNow = s.p.g * tNow;
      if (frac > 0.03 && frac < 0.995) {
        const vLenX = clamp(st.vCart * 2.2, 0, 44);
        const vLenY = clamp(vyNow * 1.9, 6, 48);
        drawArrowPx(ctx, ballPx.x, ballPx.y, ballPx.x + vLenX, ballPx.y + vLenY, PALETTE.emerald, 2.3, 7, { outline: true });
      }
      studioArt.dome(ctx,ballPx.x,Math.min(padY-8.5,ballPx.y),8.5,'#f2aa39');

      // Height dimension bracket on start line
      drawDimBracket(ctx, startPx.x - 42, startPx.y, startPx.x - 42, padY, `h = ${fmt(st.h, 0)} m`, '#fde68a', true, 0);
      if (s.range > 0.4) {
        drawDimBracket(ctx, startPx.x, gndY + 18, hitPx.x, gndY + 18, `x = ${fmt(s.range, 1)} m`, PALETTE.cyan, true, 0);
      }

      // Right beveled "VAGON KAMERASI" picture-in-picture monitor (cart rest frame -> pure vertical fall)
      const camW = clamp(fw * 0.22, 138, 174);
      const camH = clamp(skyH * 0.68, 152, 206);
      const camX = fx + fw - camW - 14;
      const camY = fy + 16;
      drawMetalRect(ctx, camX - 4, camY - 4, camW + 8, camH + 8, { tone: 'dark', radius: 12, rivets: true, rivetInset: 5, shadow: 6 });
      ctx.fillStyle = '#040a14';
      rrect(ctx, camX, camY, camW, camH, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Camera view header + blinking red REC LED
      drawStatusLED(ctx, camX + 12, camY + 14, 3.6, '#ef4444', Math.floor(tNow * 4) % 2 === 0, true);
      ctx.font = '700 9.4px "JetBrains Mono", monospace';
      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'left';
      ctx.fillText('VAGON KAMERASI', camX + 21, camY + 17);

      // Subtle corner viewfinder reticles
      const vx1 = camX + 12, vy1 = camY + 27, vx2 = camX + camW - 12, vy2 = camY + camH - 26;
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.38)';
      ctx.lineWidth = 1.2;
      for (const [cx, cy, dx, dy] of [[vx1, vy1, 8, 8], [vx2, vy1, -8, 8], [vx1, vy2, 8, -8], [vx2, vy2, -8, -8]]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy);
        ctx.stroke();
      }
      const camMidX = camX + camW * 0.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.beginPath();
      ctx.moveTo(camMidX, vy1 + 8);
      ctx.lineTo(camMidX, vy2 - 8);
      ctx.stroke();
      ctx.setLineDash([]);
      // Target floor inside monitor
      drawMetalRect(ctx, camMidX - 28, vy2 - 8, 56, 7, { tone: 'steel', radius: 2 });
      // Vertical strobe ghosts + ball inside cart rest frame
      for (let k = 1; k <= 4; k++) {
        const u = k / 5;
        if (u >= frac) break;
        ctx.fillStyle = `rgba(251, 191, 36, ${0.18 + u * 0.28})`;
        ctx.beginPath();
        ctx.arc(camMidX, vy1 + 12 + (vy2 - vy1 - 27) * u * u, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      drawShadedSphere(ctx, camMidX, vy1 + 12 + (vy2 - vy1 - 27) * frac * frac, 7.2, '#f59e0b', { glow: 0.45 });
      ctx.font = '600 9px "Outfit", sans-serif';
      ctx.fillStyle = '#7dd3fc';
      ctx.textAlign = 'center';
      drawRichCtxText(ctx, 'Düşey serbest düşme (vₓ′ = 0)', camMidX, camY + camH - 9);

      // Top-left planet badge
      drawPill(ctx, fx + 14, fy + 22, `${s.p.name}  ·  g = ${fmt(s.p.g, 2)} m/s²`, s.p.accent, true, { align: 'left', fontSize: 10.8, height: 23, dot: true });

      ctx.restore();

      // Outer frame + bottom readout pill
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();
      const pBot = lab.toScreen(0, -3.96);
      drawPill(ctx, pBot.x, pBot.y, `t = ${fmt(tNow, 2)} / ${fmt(s.tFall, 2)} s  ·  v_y = ${fmt(vyNow, 1)} m/s  ·  Çarpma v = ${fmt(s.vHit, 1)} m/s  ·  Menzil x = ${fmt(s.range, 1)} m`, PALETTE.amber, dark, { fontSize: 10.5, height: 24 });
      ctx.restore();
      lab.registerScrubHandle(
        'ref_h',
        -4.2,
        1.2,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.h;
          st.h = clamp(Math.round(base - dyPx / 10), 4, 25);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'y', hint: '↕ Yükseklik h (m)', getValue: () => st.h }
      );
      lab.registerScrubHandle(
        'ref_vcart',
        -1.2,
        -2.0,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.vCart;
          st.vCart = clamp(Math.round((base + dxPx / 18) * 2) / 2, 0, 12);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ Araba hızı (m/s)', getValue: () => st.vCart }
      );
    }
  },

  /* =========================================================================
   * 2. FİZ.10.3.3-zengin — Sıcaklığın Dirence Etkisi ve Direnç Renk Kodları
   * ========================================================================= */
  {
    code: 'FİZ.10.3.3-zengin',
    outcomeCode: 'FİZ.10.3.3',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: false,
    enrichmentRef: 'TYMM 10.3 / MEB 10. Sınıf Zenginleştirme Kitabı (Etkinlik 3.1): Sıcaklığın dirence etkisi ve renk kodları',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    supports3D: false,
    title: 'Sıcaklık ve Direnç Renk Kodları',
    formula: 'R(T) = R₀·[1 + α·(T − 20 °C)]  |  R₀ = (10·b₁ + b₂)·10^b₃',
    skill: 'FBAB7 • Sıcaklık–Direnç İlişkisi ve Renk Kodu Okuma',
    outcome: 'Katı iletkenlerin direncinin sıcaklıkla doğrusal değişimini sıcaklık katsayısı (α) üzerinden modeller; 4 bantlı standart direnç renk kodlarını çözümler.',
    context: 'MEB 10. Sınıf Zenginleştirme Kılavuz Kitabı Etkinlik 3.1 kapsamında metallerin (α > 0) ısınınca artan, karbonun (α < 0) ise ısınınca azalan direnci ve renk bantlı nominal direnç gösterimi.',
    guide: [
      'Bakır veya Tungsten seçip sıcaklığı 20 °C’den 260 °C’ye çıkar: kafes titreşimleri arttığı için direncin belirgin biçimde yükseldiğini gözlemle.',
      'Malzemeyi Karbon (NTC) yap: negatif sıcaklık katsayısı (α < 0) nedeniyle sıcaklık arttıkça direncin düştüğünü grafikte gör.',
      'R₀ başlangıç direncini değiştirdikçe üstteki 4 bantlı seramik direncin ilk iki basamak ve çarpan renklerinin anlık güncellendiğini oku.'
    ],
    steps: [
      'Tahmin Et: Aynı sıcaklık artışında bakır telin mi yoksa ısıtıcı teli nikromun mu direnci yüzde olarak daha çok artar?',
      'Gözle: Malzemeleri sırayla seçip ohmmetre değerini ve R(T) grafiğinin eğimini kaydet.',
      'Açıkla: Sıcaklık arttıkça metal atomlarının titreşim genliğinin artması serbest elektron akışını nasıl etkiler?'
    ],
    misconception: 'Tüm katı maddelerin direncinin sıcaklıkla aynı oranda arttığı sanılır. Metallerin çoğunda direnç artarken (nikromda çok az), karbon ve yarı iletkenlerde serbest yük taşıyıcı sayısı arttığı için direnç azalır.',
    boundary: 'Doğrusal yaklaşım −20 °C ile 300 °C aralığında geçerlidir; 4. tolerans bandı ±%5 altın olarak gösterilir.',
    legend: [
      { color: PALETTE.orange, label: 'Metal (α > 0)' },
      { color: PALETTE.emerald, label: 'Karbon NTC (α < 0)' },
      { color: PALETTE.amber, label: 'Isıl Titreşim / Isıtıcı' }
    ],
    controls: [
      {
        id: 'mat',
        label: 'İletken Malzeme',
        type: 'select',
        default: 'copper',
        options: [
          { value: 'copper', label: 'Bakır (α = +0,00393 /°C)' },
          { value: 'aluminum', label: 'Alüminyum (α = +0,00429 /°C)' },
          { value: 'tungsten', label: 'Tungsten (α = +0,00450 /°C)' },
          { value: 'nichrome', label: 'Nikrom (α = +0,00040 /°C)' },
          { value: 'carbon', label: 'Karbon NTC (α = −0,00050 /°C)' }
        ]
      },
      { id: 'r0', label: '20 °C Direnci', min: 10, max: 470, step: 10, default: 100, unit: 'Ω' },
      { id: 'tempC', label: 'Sıcaklık', min: -20, max: 300, step: 5, default: 80, unit: '°C' }
    ],
    presets: [
      { label: 'Bakır Oda Sıcaklığı', values: { mat: 'copper', r0: 100, tempC: 20 } },
      { label: 'Isınan Tungsten', values: { mat: 'tungsten', r0: 100, tempC: 280 } },
      { label: 'Kararlı Nikrom Teli', values: { mat: 'nichrome', r0: 220, tempC: 250 } },
      { label: 'Karbon NTC', values: { mat: 'carbon', r0: 330, tempC: 260 } }
    ],
    probe: {
      question: '20 °C’de 100 Ω olan bir bakır tel (α ≈ 0,004 /°C) 120 °C’ye ısıtılırsa direnci yaklaşık kaç Ω olur?',
      options: ['104 Ω', '120 Ω', '140 Ω', '200 Ω'],
      correct: 2,
      explanation: 'R(120) = 100 · [1 + 0,004 · (120 − 20)] = 100 · (1 + 0,4) = 140 Ω olur.'
    },
    init(st) { st.phase = 0; },
    onControlChange() {},
    update(st, dt) { st.phase += dt; },
    measure(st) {
      const s = solveTempResistance(st.mat, st.r0, st.tempC);
      const fn = (tc) => solveTempResistance(st.mat, st.r0, tc).rT;
      const b = sampleBounds(fn, -20, 300, [st.r0, s.rT]);
      return {
        metrics: [
          { label: 'Anlık Direnç R(T)', value: fmt(s.rT, 1), unit: 'Ω' },
          { label: 'Değişim (ΔR/R₀)', value: `${s.pct >= 0 ? '+' : ''}${fmt(s.pct, 1)}`, unit: '%' },
          { label: 'Sıcaklık Farkı ΔT', value: `${s.dT >= 0 ? '+' : ''}${fmt(s.dT, 0)}`, unit: '°C' },
          { label: 'Renk Kodu', value: `${s.bands.d1}${s.bands.d2}×10^${s.bands.mult}`, unit: 'Ω' }
        ],
        headers: ['Malzeme', 'R₀ (Ω)', 'T (°C)', 'α (1/°C)', 'R(T) (Ω)', 'ΔR (%)'],
        row: [s.mat.name, fmt(st.r0, 0), fmt(st.tempC, 0), fmt(s.mat.alpha, 5), fmt(s.rT, 1), fmt(s.pct, 1)],
        plot: {
          title: `Direnç – Sıcaklık · ${s.mat.name}`,
          xLabel: 'Sıcaklık T (°C)',
          yLabel: 'Direnç R (Ω)',
          xMin: -20,
          xMax: 300,
          yMin: Math.max(0, b.yMin),
          yMax: b.yMax,
          color: s.mat.alpha < 0 ? PALETTE.emerald : PALETTE.orange,
          curveFn: fn,
          point: { x: st.tempC, y: s.rT }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 14.4, '', 8.2);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const s = solveTempResistance(st.mat, st.r0, st.tempC);
      const phase = Number(st.phase) || 0;
      const tFrac = clamp((st.tempC + 20) / 320, 0, 1);

      // Grounded electronics workbench PCB panel with corner steel bolts
      lab.drawCircuitPanel(-6.75, 3.65, 6.75, -3.22);
      const pTL = lab.toScreen(-6.75, 3.65);
      const pBR = lab.toScreen(6.75, -3.22);
      const pw = pBR.x - pTL.x;
      const ph = pBR.y - pTL.y;
      for (const [bx, by] of [[pTL.x + 13, pTL.y + 13], [pBR.x - 13, pTL.y + 13], [pTL.x + 13, pBR.y - 13], [pBR.x - 13, pBR.y - 13]]) {
        drawBrassPin(ctx, bx, by, 4.4, 'steel');
      }

      // Top zone: Photorealistic flared axial dogbone ceramic resistor with 4 color bands + gold tolerance
      const resY = pTL.y + ph * 0.28;
      const postLX = pTL.x + pw * 0.14;
      const postRX = pTL.x + pw * 0.64;
      const midX = (postLX + postRX) * 0.5;
      const bodyW = Math.min(240, (postRX - postLX) * 0.62);
      const bodyH = 48;
      const bx1 = midX - bodyW * 0.5;

      // Ambient thermal glow radiating behind resistor body at elevated temperature
      if (tFrac > 0.22) {
        const rGlow = ctx.createRadialGradient(midX, resY, 12, midX, resY, bodyW * 0.62);
        rGlow.addColorStop(0, `rgba(249, 115, 22, ${(tFrac - 0.2) * 0.36})`);
        rGlow.addColorStop(0.55, `rgba(239, 68, 68, ${(tFrac - 0.2) * 0.16})`);
        rGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = rGlow;
        ctx.beginPath();
        ctx.ellipse(midX, resY, bodyW * 0.62, 54, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft cast shadow onto panel
      drawContactShadow(ctx, midX, resY + bodyH * 0.5 + 11, bodyW * 0.52, 8, dark ? 0.45 : 0.22);

      // Machined tinned-copper axial leads
      drawMetalRect(ctx, postLX, resY - 3.5, postRX - postLX, 7, { tone: 'steel', radius: 3, bevel: true });
      drawBrassPin(ctx, postLX, resY, 8.2, 'red');
      drawBrassPin(ctx, postRX, resY, 8.2, 'black');

      // Flared ceramic dogbone body silhouette path
      const traceBody = () => {
        const capW = bodyW * 0.19;
        const hCap = bodyH * 0.5;
        const hMid = bodyH * 0.40;
        ctx.beginPath();
        ctx.moveTo(bx1 + 9, resY - hCap);
        ctx.lineTo(bx1 + capW, resY - hCap);
        ctx.quadraticCurveTo(bx1 + capW + 10, resY - hMid, bx1 + capW + 18, resY - hMid);
        ctx.lineTo(bx1 + bodyW - capW - 18, resY - hMid);
        ctx.quadraticCurveTo(bx1 + bodyW - capW - 10, resY - hMid, bx1 + bodyW - capW, resY - hCap);
        ctx.lineTo(bx1 + bodyW - 9, resY - hCap);
        ctx.quadraticCurveTo(bx1 + bodyW, resY - hCap, bx1 + bodyW, resY - hCap + 9);
        ctx.lineTo(bx1 + bodyW, resY + hCap - 9);
        ctx.quadraticCurveTo(bx1 + bodyW, resY + hCap, bx1 + bodyW - 9, resY + hCap);
        ctx.lineTo(bx1 + bodyW - capW, resY + hCap);
        ctx.quadraticCurveTo(bx1 + bodyW - capW - 10, resY + hMid, bx1 + bodyW - capW - 18, resY + hMid);
        ctx.lineTo(bx1 + capW + 18, resY + hMid);
        ctx.quadraticCurveTo(bx1 + capW + 10, resY + hMid, bx1 + capW, resY + hCap);
        ctx.lineTo(bx1 + 9, resY + hCap);
        ctx.quadraticCurveTo(bx1, resY + hCap, bx1, resY + hCap - 9);
        ctx.lineTo(bx1, resY - hCap + 9);
        ctx.quadraticCurveTo(bx1, resY - hCap, bx1 + 9, resY - hCap);
        ctx.closePath();
      };

      ctx.save();
      traceBody();
      ctx.clip();
      const cerG = ctx.createLinearGradient(0, resY - bodyH * 0.5, 0, resY + bodyH * 0.5);
      const warmTint = tFrac * 0.25;
      cerG.addColorStop(0, mixHex('#f3e3c3', [251, 146, 60], warmTint));
      cerG.addColorStop(0.24, mixHex(s.mat.color, [251, 146, 60], warmTint));
      cerG.addColorStop(0.62, mixHex('#caa46c', [234, 88, 12], warmTint));
      cerG.addColorStop(1, mixHex('#7c5a2b', [154, 52, 18], warmTint));
      ctx.fillStyle = cerG;
      ctx.fillRect(bx1, resY - bodyH * 0.52, bodyW, bodyH * 1.04);

      // 4 IEC resistor color bands wrapped cylindrically with vertical specular/shadow shading
      const b1 = BAND_COLORS[s.bands.d1];
      const b2 = BAND_COLORS[s.bands.d2];
      const b3 = BAND_COLORS[s.bands.mult];
      const bandSpecs = [
        { fx: 0.14, w: 14, hex: b1.hex, lbl: `${s.bands.d1}`, sub: b1.name },
        { fx: 0.34, w: 14, hex: b2.hex, lbl: `${s.bands.d2}`, sub: b2.name },
        { fx: 0.54, w: 14, hex: b3.hex, lbl: `×10^${s.bands.mult}`, sub: b3.name },
        { fx: 0.81, w: 12, hex: '#d4af37', lbl: '±5%', sub: 'Altın' }
      ];
      for (const bs of bandSpecs) {
        const sx = bx1 + bodyW * bs.fx - bs.w * 0.5;
        ctx.fillStyle = bs.hex;
        ctx.fillRect(sx, resY - bodyH * 0.55, bs.w, bodyH * 1.1);
      }
      // Cylindrical glossy specular & under-curve shadow overlay across body + bands
      const wrapG = ctx.createLinearGradient(0, resY - bodyH * 0.5, 0, resY + bodyH * 0.5);
      wrapG.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
      wrapG.addColorStop(0.20, 'rgba(255, 255, 255, 0.52)');
      wrapG.addColorStop(0.36, 'rgba(255, 255, 255, 0.04)');
      wrapG.addColorStop(0.70, 'rgba(15, 23, 42, 0.18)');
      wrapG.addColorStop(1, 'rgba(2, 6, 23, 0.56)');
      ctx.fillStyle = wrapG;
      ctx.fillRect(bx1, resY - bodyH * 0.52, bodyW, bodyH * 1.04);
      ctx.restore();

      traceBody();
      ctx.strokeStyle = dark ? 'rgba(254, 243, 199, 0.34)' : 'rgba(92, 64, 28, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Crisp vertical leader callouts above color bands
      for (const bs of bandSpecs) {
        const sx = bx1 + bodyW * bs.fx;
        ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.45)' : 'rgba(71, 85, 105, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, resY - bodyH * 0.5 - 1);
        ctx.lineTo(sx, resY - bodyH * 0.5 - 16);
        ctx.stroke();
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
        ctx.textAlign = 'center';
        drawRichCtxText(ctx, bs.lbl, sx, resY - bodyH * 0.5 - 29);
        ctx.font = '500 9px "Outfit", sans-serif';
        ctx.fillStyle = dark ? '#94a3b8' : '#475569';
        ctx.fillText(bs.sub, sx, resY - bodyH * 0.5 - 19);
      }
      ctx.font = '600 9.8px "Outfit", sans-serif';
      ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
      ctx.textAlign = 'center';
      ctx.fillText(`Nominal (20 °C) ≈ ${fmt(s.bands.nominal, 0)} Ω ± %5`, midX, resY + bodyH * 0.5 + 24);

      // Bottom-left dark beveled crystal-lattice microscope viewport
      const micX = pTL.x + pw * 0.08;
      const micY = pTL.y + ph * 0.53;
      const micW = pw * 0.56;
      const micH = ph * 0.37;
      drawMetalRect(ctx, micX - 4, micY - 4, micW + 8, micH + 8, { tone: 'anodized', radius: 12, rivets: true, rivetInset: 5, shadow: 5 });
      ctx.save();
      rrect(ctx, micX, micY, micW, micH, 9);
      ctx.clip();
      drawAtmosphere(ctx, micX, micY, micW, micH, '#030814', '#0b1426', tFrac > 0.4 ? '#2b1209' : '#0a192f', 0.65);

      // Bottom glowing nichrome heating coil synced to temperature
      const coilY = micY + micH - 11;
      ctx.strokeStyle = tFrac > 0.25 ? mixHex('#64748b', [249, 115, 22], tFrac) : '#475569';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i <= 36; i++) {
        const cx = micX + 16 + ((micW - 32) * i) / 36;
        const cy = coilY + Math.sin(i * Math.PI) * 4.2;
        if (i === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.stroke();

      // Vibrating positive lattice ions with thermal blur rings
      const vibAmp = 1.1 + tFrac * 5.8;
      const cols = 7, rows = 3;
      const ionCol = s.mat.color;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const ix0 = micX + ((c + 0.6) / (cols + 0.2)) * micW;
          const iy0 = micY + 26 + ((r + 0.5) / rows) * (micH - 44);
          const jx = Math.sin(phase * (5 + tFrac * 12) + c * 1.9 + r * 3.1) * vibAmp;
          const jy = Math.cos(phase * (4.7 + tFrac * 11) + c * 2.7 + r * 1.3) * vibAmp;
          if (tFrac > 0.28) {
            ctx.strokeStyle = rgbaFromHex('#fb923c', (tFrac - 0.22) * 0.34);
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(ix0, iy0, 7 + vibAmp * 0.9, 0, Math.PI * 2);
            ctx.stroke();
          }
          drawShadedSphere(ctx, ix0 + jx, iy0 + jy, 6.4, ionCol, { glow: tFrac * 0.35 });
        }
      }

      // Drifting conduction electrons with luminous wake trails
      const driftSpeed = st.mat === 'carbon' ? (32 + tFrac * 44) : clamp(70 - tFrac * 44, 18, 74);
      for (let e = 0; e < 8; e++) {
        const ex = micX + (((phase * driftSpeed + e * (micW / 8)) % (micW - 18)) + 9);
        const ey = micY + 32 + ((e * 29) % Math.max(24, micH - 56)) + Math.sin(phase * 7 + e * 2.2) * (2 + tFrac * 4.5);
        const tg = ctx.createLinearGradient(ex - 16, ey, ex, ey);
        tg.addColorStop(0, 'rgba(56, 189, 248, 0)');
        tg.addColorStop(1, 'rgba(56, 189, 248, 0.72)');
        ctx.strokeStyle = tg;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ex - 16, ey);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        drawShadedSphere(ctx, ex, ey, 3.3, '#38bdf8', { glow: 0.75 });
      }
      ctx.font = '700 9.6px "Outfit", sans-serif';
      ctx.fillStyle = '#bae6fd';
      ctx.textAlign = 'left';
      ctx.fillText(`Mikro Kristal Örgü · ${s.mat.name} (α = ${s.mat.alpha > 0 ? '+' : ''}${fmt(s.mat.alpha, 5)} /°C)`, micX + 10, micY + 15);
      ctx.restore();

      // Right benchtop digital ohmmeter with probe jacks + precision thermometer
      const meterW = clamp(pw * 0.24, 152, 194);
      const meterX = pBR.x - meterW - 18;
      const meterY = pTL.y + ph * 0.14;
      drawDigitalMeter(ctx, meterX, meterY, meterW, 92, {
        title: 'DİJİTAL OHMMETRE',
        value: fmt(s.rT, 1),
        unit: 'Ω',
        sub: `ΔR = ${s.pct >= 0 ? '+' : ''}${fmt(s.pct, 1)}% (T=${fmt(st.tempC, 0)}°C)`,
        accent: s.mat.alpha < 0 ? PALETTE.emerald : PALETTE.amber,
        dark,
        jacks: true,
        radius: 10
      });
      lab.drawThermometer(4.85, -2.65, 3.05, st.tempC, -20, 300);

      // Subtle curved lead wires connecting resistor posts to ohmmeter jacks hint
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = rgbaFromHex(PALETTE.red, 0.45);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(postRX, resY);
      ctx.lineTo(meterX, meterY + 52);
      ctx.stroke();
      ctx.restore();

      const pBot = lab.toScreen(0, -3.68);
      drawPill(ctx, pBot.x, pBot.y, `Direnç ${fmt(s.rT, 2)} Ω · ${s.mat.alpha < 0 ? 'NTC: Isındıkça direnç düşer' : 'PTC Metal: Isındıkça direnç artar'}`, s.mat.alpha < 0 ? PALETTE.emerald : PALETTE.amber, dark, { fontSize: 10.5, height: 24 });
      lab.registerScrubHandle(
        'rt_temp',
        -2.4,
        -1.2,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.tempC;
          st.tempC = clamp(Math.round((base + dxPx * 1.6) / 5) * 5, -20, 300);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.orange, axis: 'x', hint: '⇄ Sıcaklık T (°C)', getValue: () => st.tempC }
      );
      lab.registerScrubHandle(
        'rt_r0',
        -2.4,
        1.2,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.r0;
          st.r0 = clamp(Math.round((base - dyPx * 2.2) / 10) * 10, 10, 470);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'y', hint: '↕ Direnç R₀ (Ω)', getValue: () => st.r0 }
      );
    }
  },

  /* =========================================================================
   * 3. FİZ.10.3.4-zengin — Wheatstone (Vitston) Köprüsü Dengesi
   * ========================================================================= */
  {
    code: 'FİZ.10.3.4-zengin',
    outcomeCode: 'FİZ.10.3.4',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: false,
    enrichmentRef: 'TYMM 10.3 / MEB 10. Sınıf Zenginleştirme Kitabı: Wheatstone (Vitston) köprüsü dengesi',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    supports3D: false,
    title: 'Wheatstone Köprüsü ve Bilinmeyen Direnç',
    formula: 'Denge: R₁ · Rₓ = R₂ · R₃   ⇒   I_G = 0  ve  V_A = V_B',
    skill: 'FBAB10 • Köprü Devresi Dengeleme ve Hassas Direnç Ölçümü',
    outcome: 'Wheatstone köprüsünde farklı dirençlerle dengeyi araştırır ve ölçümlerinden bilinmeyen direnci tahmin eder.',
    context: 'MEB 10. Sınıf Zenginleştirme Kılavuz Kitabı kapsamında, sensörlerde ve hassas direnç ölçümünde kullanılan Wheatstone köprüsünün canlı düğüm gerilimi ve galvanometre tepkisi.',
    guide: [
      'Ayarlı direnç R₃’ü değiştirerek merkezdeki galvanometre ibresini tam sıfıra (I_G = 0 mA) getir.',
      'Denge sağlandığında A ve B düğüm potansiyellerinin eşitlendiğini (V_A = V_B) ve R₁·Rₓ = R₂·R₃ çarpımlarının tuttuğunu doğrula.',
      'Denge bozulduğunda galvanometre akımının yüksek potansiyelden düşük potansiyele nasıl yön değiştirdiğini izle.'
    ],
    steps: [
      'Tahmin Et: Birinci direnç 10 ohm, ikinci direnç 20 ohm ve bilinmeyen direnç 30 ohm iken köprüyü dengelemek için üçüncü direnç kaç ohm olmalıdır?',
      'Gözle: R₃ sürgüsünü tararken I_G–R₃ grafiğinin sıfır eksenini kestiği noktayı bul.',
      'Açıkla: Kaynak gerilimi V artırıldığında dengedeki bir köprünün dengesi neden bozulmaz?'
    ],
    misconception: 'Köprü dengedeyken (I_G = 0) devreden hiç akım geçmediği veya kaynak gerilimi değişirse dengenin bozulacağı sanılır. Oysa yan kollardan akım akmaya devam eder; yalnızca A ve B aynı potansiyelde olduğu için orta koldan akım geçmez.',
    boundary: 'Galvanometre iç direnci R_G = 50 Ω alınarak tam Kirchhoff düğüm gerilimleri çözülür.',
    legend: [
      { color: PALETTE.emerald, label: 'Denge (I_G = 0)' },
      { color: PALETTE.amber, label: 'Üst Kol Dirençleri (R₁, R₂)' },
      { color: PALETTE.cyan, label: 'Alt Kol Dirençleri (R₃, Rₓ)' },
      { color: PALETTE.red, label: 'Dengesiz Köprü Akımı' }
    ],
    controls: [
      { id: 'r1', label: 'Direnç R₁', min: 5, max: 50, step: 5, default: 10, unit: 'Ω' },
      { id: 'r2', label: 'Direnç R₂', min: 5, max: 50, step: 5, default: 20, unit: 'Ω' },
      { id: 'r3', label: 'Ayarlı Direnç R₃', min: 2, max: 60, step: 1, default: 15, unit: 'Ω' },
      { id: 'rx', label: 'Hedef Direnç Rₓ', min: 5, max: 60, step: 5, default: 30, unit: 'Ω' },
      { id: 'V', label: 'Kaynak Gerilimi', min: 4, max: 24, step: 2, default: 12, unit: 'V' }
    ],
    presets: [
      { label: 'Tam Denge', values: { r1: 10, r2: 20, r3: 15, rx: 30, V: 12 } },
      { label: 'Sola Sapma', values: { r1: 10, r2: 20, r3: 6, rx: 30, V: 12 } },
      { label: 'Sağa Sapma', values: { r1: 10, r2: 20, r3: 36, rx: 30, V: 12 } },
      { label: 'Simetrik Köprü', values: { r1: 20, r2: 20, r3: 20, rx: 20, V: 16 } }
    ],
    probe: {
      question: 'R₁ = 4 Ω, R₂ = 8 Ω ve R₃ = 5 Ω olan bir Wheatstone köprüsü dengedeyse (I_G = 0), Rₓ kaç Ω’dur?',
      options: ['2,5 Ω', '8 Ω', '10 Ω', '16 Ω'],
      correct: 2,
      explanation: 'Denge şartı R₁ · Rₓ = R₂ · R₃ ⇒ 4 · Rₓ = 8 · 5 = 40 ⇒ Rₓ = 10 Ω bulunur.'
    },
    init(st) { st.phase = 0; },
    onControlChange() {},
    update(st, dt) { st.phase += dt * 42; },
    measure(st) {
      const s = solveWheatstone(st.V, st.r1, st.r2, st.r3, st.rx);
      const fn = (r3Val) => solveWheatstone(st.V, st.r1, st.r2, r3Val, st.rx).iG * 1000;
      const b = sampleBounds(fn, 2, 60, [0, s.iG * 1000]);
      return {
        metrics: [
          { label: 'Galvanometre (I_G)', value: `${s.iG >= 0 ? '+' : ''}${fmt(s.iG * 1000, 1)}`, unit: 'mA' },
          { label: 'V_A − V_B', value: `${s.vDiff >= 0 ? '+' : ''}${fmt(s.vDiff, 2)}`, unit: 'V' },
          { label: 'Ayarlı direnç', value: fmt(st.r3, 1), unit: 'Ω' },
          { label: 'Eşdeğer R_eş', value: fmt(s.rEq, 2), unit: 'Ω' }
        ],
        headers: ['R₁ (Ω)', 'R₂ (Ω)', 'R₃ (Ω)', 'Rₓ (Ω)', 'I_G (mA)', 'V_A−V_B (V)'],
        row: [fmt(st.r1, 0), fmt(st.r2, 0), fmt(st.r3, 0), fmt(st.rx, 0), fmt(s.iG * 1000, 1), fmt(s.vDiff, 2)],
        plot: {
          title: 'Galvanometre Akımı – Ayarlı Direnç',
          xLabel: 'R₃ (Ω)',
          yLabel: 'I_G (mA)',
          xMin: 2,
          xMax: 60,
          yMin: b.yMin,
          yMax: b.yMax,
          color: s.balanced ? PALETTE.emerald : PALETTE.red,
          curveFn: fn,
          secondaryFn: () => 0,
          point: { x: st.r3, y: s.iG * 1000 }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const s = solveWheatstone(st.V, st.r1, st.r2, st.r3, st.rx);
      const phase = Number(st.phase) || 0;

      lab.drawCircuitPanel(-7.1, 3.8, 7.1, -3.35);
      const pTL = lab.toScreen(-7.1, 3.8);
      const pBR = lab.toScreen(7.1, -3.35);
      for (const [bx, by] of [[pTL.x + 13, pTL.y + 13], [pBR.x - 13, pTL.y + 13], [pTL.x + 13, pBR.y - 13], [pBR.x - 13, pBR.y - 13]]) {
        drawBrassPin(ctx, bx, by, 4.4, 'steel');
      }

      // Bridge diamond coordinates shifted slightly left for balanced right readout stack
      const nTop = [-1.45, 2.55];
      const nBot = [-1.45, -2.25];
      const nA = [-3.95, 0.15];
      const nB = [1.05, 0.15];
      const batX = -6.0;

      // Recessed diamond PCB silkscreen halo
      const pT = lab.toScreen(...nTop), pBo = lab.toScreen(...nBot), pA = lab.toScreen(...nA), pB = lab.toScreen(...nB);
      ctx.save();
      ctx.fillStyle = s.balanced
        ? (dark ? 'rgba(16, 185, 129, 0.09)' : 'rgba(16, 185, 129, 0.08)')
        : (dark ? 'rgba(56, 189, 248, 0.06)' : 'rgba(2, 132, 199, 0.05)');
      ctx.strokeStyle = s.balanced ? rgbaFromHex(PALETTE.emerald, 0.35) : (dark ? 'rgba(148,163,184,0.18)' : 'rgba(51,65,85,0.16)');
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pT.x, pT.y); ctx.lineTo(pB.x, pB.y); ctx.lineTo(pBo.x, pBo.y); ctx.lineTo(pA.x, pA.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Insulated copper supply rails & bridge legs
      drawWirePath(lab, [[batX, 0.88], [batX, nTop[1]], nTop], PALETTE.red, 3.1);
      drawWirePath(lab, [nBot, [batX, nBot[1]], [batX, -0.58]], PALETTE.cyan, 3.1);
      drawWirePath(lab, [nTop, nA], dark ? '#94a3b8' : '#475569', 2.8);
      drawWirePath(lab, [nTop, nB], dark ? '#94a3b8' : '#475569', 2.8);
      drawWirePath(lab, [nA, nBot], dark ? '#94a3b8' : '#475569', 2.8);
      drawWirePath(lab, [nB, nBot], dark ? '#94a3b8' : '#475569', 2.8);
      drawWirePath(lab, [nA, [-2.35, 0.15]], s.balanced ? PALETTE.emerald : PALETTE.amber, 2.7);
      drawWirePath(lab, [[-0.55, 0.15], nB], s.balanced ? PALETTE.emerald : PALETTE.amber, 2.7);

      // Live animated branch current chevrons scaled by true nodal currents
      const i1 = (st.V - s.va) / st.r1;
      const i2 = (st.V - s.vb) / st.r2;
      const i3 = s.va / st.r3;
      const ix = s.vb / st.rx;
      const chPh = phase * 0.04;
      lab.drawCurrentChevrons([[batX, 1.0], [batX, nTop[1]], nTop], clamp(s.iTotal * 6, 0.4, 3), PALETTE.red, chPh);
      lab.drawCurrentChevrons([nTop, nA], clamp(i1 * 8, 0.3, 2.6), PALETTE.amber, chPh);
      lab.drawCurrentChevrons([nTop, nB], clamp(i2 * 8, 0.3, 2.6), PALETTE.amber, chPh);
      lab.drawCurrentChevrons([nA, nBot], clamp(i3 * 8, 0.3, 2.6), PALETTE.cyan, chPh);
      lab.drawCurrentChevrons([nB, nBot], clamp(ix * 8, 0.3, 2.6), PALETTE.cyan, chPh);
      if (!s.balanced && Math.abs(s.iG) > 0.0008) {
        const gPts = s.iG > 0 ? [nA, [-2.35, 0.15]] : [[-2.35, 0.15], nA];
        const gPts2 = s.iG > 0 ? [[-0.55, 0.15], nB] : [nB, [-0.55, 0.15]];
        const gSpd = clamp(Math.abs(s.iG) * 45, 0.4, 3.2);
        lab.drawCurrentChevrons(gPts, gSpd, PALETTE.orange, chPh);
        lab.drawCurrentChevrons(gPts2, gSpd, PALETTE.orange, chPh);
      }

      // DC Battery + 4 shaded ceramic axial resistors
      lab.drawBattery(batX, 0.15, { voltage: st.V, label: `${fmt(st.V, 0)} V`, halfH: 0.72 });
      drawResistorSymbol(lab, nTop[0], nTop[1], nA[0], nA[1], `R₁ = ${fmt(st.r1, 0)} Ω`, { color: PALETTE.cyan, labelSide: -1 });
      drawResistorSymbol(lab, nTop[0], nTop[1], nB[0], nB[1], `R₂ = ${fmt(st.r2, 0)} Ω`, { color: PALETTE.violet, labelSide: 1 });
      drawResistorSymbol(lab, nA[0], nA[1], nBot[0], nBot[1], `R₃ = ${fmt(st.r3, 0)} Ω`, { color: PALETTE.amber, labelSide: 1 });
      drawResistorSymbol(lab, nB[0], nB[1], nBot[0], nBot[1], `Rₓ = ${fmt(st.rx, 0)} Ω`, { color: PALETTE.emerald, labelSide: -1 });
      for(const [a,b,v] of [[nTop,nA,st.r1],[nTop,nB,st.r2],[nA,nBot,st.r3],[nB,nBot,st.rx]]){
        studioArt.bridge(ctx,lab.toScreen(...a),lab.toScreen(...b),v);
      }

      for(const pt of [pT,pBo,pA,pB]){
        studioArt.collar(ctx,pt.x,pt.y,7,8,true);
        studioArt.dome(ctx,pt.x,pt.y,4,'#b9a063');
      }
      // Center precision bipolar analog galvanometer
      const maxMa = Math.max(40, Math.ceil((Math.abs(s.iG) * 1000) / 20) * 25);
      lab.drawAnalogGauge(-1.45, 0.15, 0.90, s.iG * 1000, maxMa, 'G', 'mA', s.balanced ? PALETTE.emerald : PALETTE.orange, true);

      // Machined brass junction posts & pill-backed node potentials
      for (const [pt, tone] of [[pT, 'red'], [pBo, 'cyan'], [pA, 'brass'], [pB, 'brass']]) {
        ctx.strokeStyle = dark ? 'rgba(226,232,240,0.28)' : 'rgba(15,23,42,0.22)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 10, 0, Math.PI * 2);
        ctx.stroke();
        drawBrassPin(ctx, pt.x, pt.y, 6.2, tone);
      }
      // Right telemetry stack bounds computed before placing node B pill
      const sideW = clamp((pBR.x - pTL.x) * 0.28, 178, 224);
      const sideX = pBR.x - sideW - 18;
      const sideY = pTL.y + 32;
      drawPill(ctx, pA.x - 42, pA.y, `A · ${fmt(s.va, 2)}V`, PALETTE.amber, dark, { fontSize: 9.6, height: 19, padX: 6, mono: true });
      if (pB.x + 78 > sideX) {
        drawPill(ctx, Math.min(pB.x, sideX - 42), pB.y - 24, `B · ${fmt(s.vb, 2)}V`, PALETTE.amber, dark, { fontSize: 9.0, height: 18, padX: 5, mono: true });
      } else {
        drawPill(ctx, pB.x + 42, pB.y, `B · ${fmt(s.vb, 2)}V`, PALETTE.amber, dark, { fontSize: 9.6, height: 19, padX: 6, mono: true });
      }
      drawDigitalMeter(ctx, sideX, sideY, sideW, 84, {
        title: 'KÖPRÜ AKIMI I_G',
        value: (s.iG >= 0 ? '+' : '') + fmt(s.iG * 1000, 1),
        unit: 'mA',
        sub: `V_A − V_B = ${fmt(s.vDiff, 2)} V`,
        accent: s.balanced ? PALETTE.emerald : PALETTE.orange,
        dark,
        ledOn: true,
        radius: 10
      });

      const cY = sideY + 98;
      const p1 = s.va;
      const p2 = s.vb;
      drawCard(ctx, sideX, cY, sideW, 134, dark, { title: 'Düğüm Gerilimleri', accent: s.balanced ? PALETTE.emerald : PALETTE.cyan, radius: 10 });
      ctx.font = '600 10.6px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = dark ? '#bae6fd' : '#0369a1';
      drawRichCtxText(ctx, `A noktası ${fmt(p1, 2)} V`, sideX + 12, cY + 46);
      ctx.fillStyle = dark ? '#fde68a' : '#b45309';
      drawRichCtxText(ctx, `B noktası ${fmt(p2, 2)} V`, sideX + 12, cY + 68);
      const maxP = Math.max(1, p1, p2);
      const barW = sideW - 24;
      ctx.fillStyle = dark ? 'rgba(15,23,42,0.75)' : 'rgba(203,213,225,0.6)';
      rrect(ctx, sideX + 12, cY + 78, barW, 8, 4); ctx.fill();
      rrect(ctx, sideX + 12, cY + 90, barW, 8, 4); ctx.fill();
      ctx.fillStyle = PALETTE.cyan;
      rrect(ctx, sideX + 12, cY + 78, Math.max(6, barW * (p1 / maxP)), 8, 4); ctx.fill();
      ctx.fillStyle = PALETTE.amber;
      rrect(ctx, sideX + 12, cY + 90, Math.max(6, barW * (p2 / maxP)), 8, 4); ctx.fill();

      ctx.font = '700 10.2px "JetBrains Mono", monospace';
      ctx.fillStyle = toneColor(PALETTE.emerald, dark);
      drawRichCtxText(ctx, `Galvanometre ${fmt(s.iG * 1000, 1)} mA`, sideX + 12, cY + 118);

      const pBot = lab.toScreen(0, -3.82);
      drawPill(ctx, pBot.x, pBot.y, s.balanced ? `Köprü dengede · Eşdeğer direnç ${fmt(s.rEq, 1)} Ω` : `DENGESİZ · I_G = ${fmt(s.iG * 1000, 1)} mA (${s.iG > 0 ? 'A → B' : 'B → A'}) · I_top = ${fmt(s.iTotal * 1000, 0)} mA`, s.balanced ? PALETTE.emerald : PALETTE.orange, dark, { fontSize: 10.5, height: 24 });
      lab.registerScrubHandle(
        'wb_r3',
        -2.6,
        -1.3,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.r3;
          st.r3 = clamp(Math.round(base + dxPx * 0.3), 2, 60);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.emerald, axis: 'x', hint: '⇄ Ayarlı direnç R₃', getValue: () => st.r3 }
      );
      lab.registerScrubHandle(
        'wb_rx',
        0.8,
        -1.3,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.rx;
          st.rx = clamp(Math.round((base + dxPx * 0.35) / 5) * 5, 5, 60);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.amber, axis: 'x', hint: '⇄ Bilinmeyen Rₓ', getValue: () => st.rx }
      );
    }
  },

  /* =========================================================================
   * 4. FİZ.10.3.5-zengin — EMK (ε), İç Dirençli Üreteç (★ Fen Lisesi)
   * ========================================================================= */
  {
    code: 'FİZ.10.3.5-zengin',
    outcomeCode: 'FİZ.10.3.5',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: true,
    enrichmentRef: 'TYMM 10.3 Elektrik — ★ Fen Lisesi Zenginleştirme: EMK, iç dirençli üreteç ve batarya tükenme süresi',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    supports3D: false,
    title: 'İç Dirençli Üreteç ve Batarya Süresi',
    formula: 'I = ε / (R + r)  |  V_uç = ε − I·r  |  P_yük = I²·R  |  t = Q / I',
    skill: 'FBAB10 • Gerçek Üreteç Modelleme ve Maksimum Güç Aktarımı',
    outcome: 'Pilin iç direnciyle yük direncini ayrı ayrı değiştirerek gerilim, güç ve verim ölçümlerini yorumlar.',
    context: 'Farklı yüklerle çalıştırılan bir pilin uç gerilimini, verdiği gücü ve çalışma süresini araştırıyorsun.',
    guide: [
      'Yük direnci R’yi küçült: devre akımı I arttıkça pilin uç gerilimi V_uç = ε − I·r değerinin nasıl düştüğünü voltmetrede izle.',
      'R = r yaptığında P_yük–R grafiğinde kırmızı noktanın tam zirveye (maksimum güç aktarımı, verim %50) ulaştığını doğrula.',
      'R’yi artırarak enerji veriminin η = R/(R+r) yükseldiğini ve batarya tükenme süresinin uzadığını karşılaştır.'
    ],
    steps: [
      'Tahmin Et: İç direnci 2 ohm olan 12 voltluk bir pil, hangi dış dirence en büyük elektriksel gücü aktarır?',
      'Gözle: R sürgüsünü 0,5 Ω’dan 16 Ω’a tarayarak uç gerilimini, yük gücünü ve verimi kaydet.',
      'Açıkla: Hangi yükte en yüksek gücü ölçtün? Aynı ayardaki verimi başka bir yükle karşılaştır.'
    ],
    misconception: 'Bir pilin uçları arasındaki gerilimin devreye bağlı dirençten bağımsız olarak hep etiket değerine (ε) eşit olduğu sanılır. Gerçek pillerde akım çekildikçe iç dirençte I·r kadar gerilim düşer ve uç gerilimi azalır.',
    boundary: 'Sabit iç dirençli doğrusal DC üreteç modeli kullanılır; batarya geriliminin deşarj sonundaki ani düşüşü ihmal edilir.',
    legend: [
      { color: PALETTE.red, label: 'Pil İç Kaybı' },
      { color: PALETTE.emerald, label: 'Yük Gücü' },
      { color: PALETTE.blue, label: 'Uç Gerilimi (V_uç)' }
    ],
    controls: [
      { id: 'emf', label: 'Elektromotor Kuvveti', min: 3, max: 24, step: 1, default: 12, unit: 'V' },
      { id: 'rInt', label: 'İç Direnç', min: 0.5, max: 6, step: 0.5, default: 2, unit: 'Ω' },
      { id: 'rLoad', label: 'Yük Direnci', min: 0.5, max: 16, step: 0.5, default: 2, unit: 'Ω' },
      { id: 'capAh', label: 'Batarya Kapasitesi', min: 1, max: 20, step: 1, default: 6, unit: 'Ah' }
    ],
    presets: [
      { label: 'Yük denemesi', values: { emf: 12, rInt: 2, rLoad: 2, capAh: 6 } },
      { label: 'Yüksek Verim', values: { emf: 12, rInt: 1, rLoad: 12, capAh: 6 } },
      { label: 'Ağır Yük / Gerilim Çöküşü', values: { emf: 12, rInt: 3, rLoad: 1, capAh: 6 } },
      { label: 'Büyük Akü', values: { emf: 12, rInt: 0.5, rLoad: 4, capAh: 20 } }
    ],
    probe: {
      question: 'EMK’sı ε = 12 V, iç direnci r = 2 Ω olan bir üretece R = 4 Ω’luk direnç bağlanırsa pil uçlarındaki voltmetre kaç V gösterir?',
      options: ['4 V', '8 V', '10 V', '12 V'],
      correct: 1,
      explanation: 'Akım I = 12 / (4 + 2) = 2 A olur. Uç gerilimi V_uç = ε − I·r = 12 − 2·2 = 8 V ölçülür.'
    },
    init(st) { st.phase = 0; },
    onControlChange() {},
    update(st, dt) {
      const s = solveInternalBattery(st.emf, st.rInt, st.rLoad, st.capAh);
      st.phase += clamp(s.i * 18, 8, 90) * dt;
    },
    measure(st) {
      const s = solveInternalBattery(st.emf, st.rInt, st.rLoad, st.capAh);
      const fn = (r) => solveInternalBattery(st.emf, st.rInt, r, st.capAh).pLoad;
      return {
        metrics: [
          { label: 'Uç Gerilimi (V_uç)', value: fmt(s.vTerm, 2), unit: 'V' },
          { label: 'Akım (I)', value: fmt(s.i, 2), unit: 'A' },
          { label: 'Yük Gücü (P_yük)', value: fmt(s.pLoad, 1), unit: 'W' },
          { label: 'Çalışma Süresi', value: fmt(s.hours, 1), unit: 'saat' }
        ],
        headers: ['ε (V)', 'r (Ω)', 'R (Ω)', 'I (A)', 'V_uç (V)', 'P_yük (W)', 'Verim (%)'],
        row: [fmt(st.emf, 0), fmt(st.rInt, 1), fmt(st.rLoad, 1), fmt(s.i, 2), fmt(s.vTerm, 2), fmt(s.pLoad, 1), fmt(s.eff, 0)],
        plot: {
          title: 'Yük Gücü ve Yük Direnci',
          xLabel: 'Yük Direnci R (Ω)',
          yLabel: 'Yük Gücü P_yük (W)',
          xMin: 0.5,
          xMax: 16,
          yMin: 0,
          yMax: Math.max(2, s.pMax * 1.18),
          color: Math.abs(st.rLoad - st.rInt) < 0.01 ? PALETTE.emerald : PALETTE.amber,
          curveFn: fn,
          point: { x: st.rLoad, y: s.pLoad }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.2, '', 8.6);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const s = solveInternalBattery(st.emf, st.rInt, st.rLoad, st.capAh);
      const phase = Number(st.phase) || 0;

      lab.drawCircuitPanel(-7.1, 3.78, 7.1, -3.32);
      const pTL = lab.toScreen(-7.1, 3.78);
      const pBR = lab.toScreen(7.1, -3.32);
      const pw = pBR.x - pTL.x;
      for (const [bx, by] of [[pTL.x + 13, pTL.y + 13], [pBR.x - 13, pTL.y + 13], [pTL.x + 13, pBR.y - 13], [pBR.x - 13, pBR.y - 13]]) {
        drawBrassPin(ctx, bx, by, 4.4, 'steel');
      }

      // Cutaway glass housing for real battery (ε + internal resistance r)
      const bL = lab.toScreen(-5.85, 2.58);
      const bR = lab.toScreen(-1.05, 0.35);
      drawContactShadow(ctx, (bL.x + bR.x) * 0.5, bR.y + 7, (bR.x - bL.x) * 0.48, 6.5, dark ? 0.38 : 0.18);
      drawGlassSlab(ctx, bL.x, bL.y, bR.x - bL.x, bR.y - bL.y, { tint: '#38bdf8', radius: 11, dark, opacity: 0.92 });
      // Metallic side terminal collars (− left steel, + right brass)
      drawMetalRect(ctx, bL.x - 8, (bL.y + bR.y) * 0.5 - 11, 9, 22, { tone: 'steel', radius: 2.5 });
      drawMetalRect(ctx, bR.x - 1, (bL.y + bR.y) * 0.5 - 11, 9, 22, { tone: 'brass', radius: 2.5 });
      drawPill(ctx, (bL.x + bR.x) * 0.5, bL.y - 16, 'GERÇEK ÜRETEÇ (ε, r)', PALETTE.cyan, dark, { fontSize: 9.8, height: 19, padX: 8 });

      // Thermal dissipation glow on internal resistor r
      const heatFrac = clamp(s.pInt / Math.max(8, s.pMax * 1.4), 0, 1);
      if (heatFrac > 0.06) {
        lab.drawHeatGlow(-2.55, 1.46, 0.95 + heatFrac * 0.35, heatFrac);
      }

      // Insulated circuit rails
      drawWirePath(lab, [[-5.85, 1.46], [-4.9, 1.46]], PALETTE.cyan, 3.0);
      drawWirePath(lab, [[-4.1, 1.46], [-3.45, 1.46]], PALETTE.amber, 3.0);
      const rLoadBulb = 0.44;
      const loadBulbX = 0.85;
      const loadBulbY = -1.65 + rLoadBulb * 1.42;
      const loadSockL = loadBulbX - rLoadBulb * 0.80;
      const loadSockR = loadBulbX + rLoadBulb * 0.80;
      drawWirePath(lab, [[-1.65, 1.46], [2.05, 1.46], [2.05, -1.65]], PALETTE.red, 3.0);
      drawWirePath(lab, [[2.05, -1.65], [loadSockR, -1.65]], PALETTE.red, 3.0);
      drawWirePath(lab, [[loadSockL, -1.65], [-0.45, -1.65]], PALETTE.red, 3.0);
      drawWirePath(lab, [[-2.55, -1.65], [-5.85, -1.65], [-5.85, 1.46]], PALETTE.cyan, 3.0);

      // Live current flow chevrons scaled by loop current I
      const spd = clamp(s.i * 0.85, 0.25, 3.4);
      const ph = phase * 0.035;
      lab.drawCurrentChevrons([[-1.1, 1.46], [2.05, 1.46], [2.05, -1.5]], spd, PALETTE.red, ph);
      lab.drawCurrentChevrons([[1.9, -1.65], [-0.45, -1.65]], spd, PALETTE.red, ph);
      lab.drawCurrentChevrons([[-2.65, -1.65], [-5.85, -1.65], [-5.85, 1.35]], spd, PALETTE.cyan, ph);

      // Ideal EMF source cell (photorealistic cylindrical D-cell with fallback) + internal resistor r
      const cX = lab.toScreen(-4.5, 1.46).x;
      const cY = lab.toScreen(-4.5, 1.46).y;
      const battDrawn = drawSimSprite(ctx, 'battery_cell', cX, cY, 82, {
        maxH: 38,
        anchorY: 'center',
        shadow: true,
        shadowBlur: 6,
        shadowOffsetY: 3
      });
      if (!battDrawn) {
        ctx.strokeStyle = dark ? '#e2e8f0' : '#0f172a';
        ctx.lineWidth = 4.2;
        ctx.beginPath(); ctx.moveTo(cX - 10, cY - 11); ctx.lineTo(cX - 10, cY + 11); ctx.stroke();
        ctx.strokeStyle = PALETTE.red;
        ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(cX + 6, cY - 21); ctx.lineTo(cX + 6, cY + 21); ctx.stroke();
      }
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      ctx.fillStyle = toneColor(PALETTE.cyan, dark);
      ctx.textAlign = 'center';
      ctx.fillText(`ε = ${fmt(st.emf, 1)} V`, cX - 2, cY + 34);

      drawResistorSymbol(lab, -3.45, 1.46, -1.65, 1.46, `r = ${fmt(st.rInt, 1)} Ω`, { color: PALETTE.orange, labelSide: 1, tempFrac: heatFrac });

      // External load resistor R + glowing incandescent brightness indicator lamp tapped on load side
      const loadGlow = clamp(s.pLoad / Math.max(1, s.pMax), 0, 1);
      drawResistorSymbol(lab, -2.55, -1.65, -0.45, -1.65, `R_yük = ${fmt(st.rLoad, 1)} Ω`, { color: PALETTE.emerald, labelSide: 1 });
      const pBulbBase = lab.toScreen(loadBulbX, -1.65);
      const bulbH = clamp(rLoadBulb * 2.8 * lab.scale, 38, 62);
      if (loadGlow > 0.04) {
        const bGlowR = bulbH * (0.65 + loadGlow * 0.75);
        const bGlow = ctx.createRadialGradient(pBulbBase.x, pBulbBase.y - bulbH * 0.55, 2, pBulbBase.x, pBulbBase.y - bulbH * 0.55, bGlowR);
        bGlow.addColorStop(0, `rgba(254, 240, 138, ${0.72 * loadGlow})`);
        bGlow.addColorStop(0.5, `rgba(251, 191, 36, ${0.34 * loadGlow})`);
        bGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.save();
        ctx.fillStyle = bGlow;
        ctx.beginPath();
        ctx.arc(pBulbBase.x, pBulbBase.y - bulbH * 0.55, bGlowR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const bulbDrawn = drawSimSprite(ctx, 'edison_bulb', pBulbBase.x, pBulbBase.y + 4, 0, {
        targetH: bulbH,
        anchorY: 'bottom',
        shadow: true,
        shadowBlur: 6,
        shadowOffsetY: 3
      });
      if (!bulbDrawn) {
        lab.drawIncandescentBulb(loadBulbX, loadBulbY, rLoadBulb, loadGlow, { label: '' });
      }

      // Brass terminal binding posts + Voltmeter tap across battery terminals
      const tMinus = lab.toScreen(-5.85, 1.46);
      const tPlus = lab.toScreen(-1.05, 1.46);
      drawBrassPin(ctx, tMinus.x, tMinus.y, 6.2, 'cyan');
      drawBrassPin(ctx, tPlus.x, tPlus.y, 6.2, 'red');

      // Analog ammeter & terminal voltmeter
      const iMax = Math.max(5, Math.ceil((st.emf / Math.max(0.2, st.rInt)) / 2) * 2);
      lab.drawAnalogGauge(2.05, 0.05, 0.80, s.i, iMax, 'A', 'A', PALETTE.amber, false);
      lab.drawAnalogGauge(-3.45, -0.25, 0.68, s.vTerm, Math.max(6, Math.ceil(st.emf / 3) * 3), 'V_uç', 'V', PALETTE.emerald, false);

      // Right studio telemetry deck: Digital meters + glossy dual power-split bar + segmented battery gauge
      const sideW = clamp(pw * 0.29, 186, 232);
      const sideX = pBR.x - sideW - 18;
      const sideY = pTL.y + 24;
      const halfW = (sideW - 8) * 0.5;
      drawDigitalMeter(ctx, sideX, sideY, halfW, 64, {
        title: 'UÇ GERİLİMİ',
        value: fmt(s.vTerm, 2),
        unit: 'V',
        accent: PALETTE.emerald,
        dark,
        radius: 8
      });
      drawDigitalMeter(ctx, sideX + halfW + 8, sideY, halfW, 64, {
        title: 'İÇ GERİLİM DÜŞÜMÜ',
        value: fmt(s.vDrop, 2),
        unit: 'V',
        accent: PALETTE.orange,
        dark,
        radius: 8
      });

      // Glossy power-split efficiency bar
      const pCardY = sideY + 74;
      drawCard(ctx, sideX, pCardY, sideW, 92, dark, { title: `Güç Paylaşımı · P_top = ${fmt(s.pTotal, 1)} W`, accent: PALETTE.emerald, radius: 10 });
      const barX = sideX + 12, barY = pCardY + 42, barW = sideW - 24, barH = 18;
      const effFrac = clamp(s.eff / 100, 0.02, 0.98);
      ctx.save();
      rrect(ctx, barX, barY, barW, barH, 6);
      ctx.clip();
      const gLoad = ctx.createLinearGradient(barX, 0, barX + barW * effFrac, 0);
      gLoad.addColorStop(0, '#059669');
      gLoad.addColorStop(1, '#34d399');
      ctx.fillStyle = gLoad;
      ctx.fillRect(barX, barY, barW * effFrac, barH);
      const gInt = ctx.createLinearGradient(barX + barW * effFrac, 0, barX + barW, 0);
      gInt.addColorStop(0, '#f97316');
      gInt.addColorStop(1, '#dc2626');
      ctx.fillStyle = gInt;
      ctx.fillRect(barX + barW * effFrac, barY, barW * (1 - effFrac), barH);
      // Top specular gloss strip
      ctx.fillStyle = 'rgba(255,255,255,0.24)';
      ctx.fillRect(barX, barY, barW, barH * 0.42);
      ctx.restore();
      // 50% max-power-transfer marker tick
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(barX + barW * 0.5, barY - 3);
      ctx.lineTo(barX + barW * 0.5, barY + barH + 3);
      ctx.stroke();
      ctx.font = '600 9.6px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = toneColor(PALETTE.emerald, dark);
      ctx.fillText(`Yük ${fmt(s.pLoad, 1)}W (%${fmt(s.eff, 0)})`, barX, barY + 34);
      ctx.textAlign = 'right';
      ctx.fillStyle = toneColor(PALETTE.orange, dark);
      ctx.fillText(`Isı ${fmt(s.pInt, 1)}W`, barX + barW, barY + 34);

      // Segmented battery runtime endurance gauge
      const bCardY = pCardY + 102;
      drawCard(ctx, sideX, bCardY, sideW, 76, dark, { title: `Batarya Süresi (${fmt(st.capAh, 1)} Ah)`, accent: PALETTE.cyan, radius: 10 });
      const cellX = sideX + 12, cellY = bCardY + 38, cellW = 78, cellH = 24;
      drawMetalRect(ctx, cellX, cellY, cellW, cellH, { tone: 'dark', radius: 5, stroke: '#94a3b8' });
      drawMetalRect(ctx, cellX + cellW, cellY + 7, 5, 10, { tone: 'brass', radius: 1.5 });
      const segs = 5;
      const activeSegs = clamp(Math.ceil((s.hours / 10) * segs), 1, segs);
      const segCol = activeSegs >= 4 ? '#22c55e' : activeSegs >= 2 ? '#f59e0b' : '#ef4444';
      for (let k = 0; k < activeSegs; k++) {
        ctx.fillStyle = segCol;
        rrect(ctx, cellX + 4 + k * 14.2, cellY + 4, 11.4, cellH - 8, 2);
        ctx.fill();
      }
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
      ctx.textAlign = 'right';
      ctx.fillText(`${fmt(s.hours, 1)} sa`, sideX + sideW - 12, Math.min(cellY + 17, lab.height - 32));

      const pBot = lab.toScreen(0, -3.82);
      drawPill(ctx, pBot.x, pBot.y, `Akım ${fmt(s.i, 2)} A · Uç gerilimi ${fmt(s.vTerm, 2)} V · Yük gücü ${fmt(s.pLoad, 1)} W`, PALETTE.cyan, dark, { fontSize: 10.5, height: 24 });
      lab.registerScrubHandle(
        'emf_rload',
        0.4,
        -1.2,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.rLoad;
          st.rLoad = clamp(Math.round((base + dxPx / 16) * 2) / 2, 0.5, 16);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ Yük direnci R (Ω)', getValue: () => st.rLoad }
      );
      lab.registerScrubHandle(
        'emf_val',
        -4.6,
        0.2,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.emf;
          st.emf = clamp(Math.round(base - dyPx / 10), 3, 24);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.amber, axis: 'y', hint: '↕ EMK ε (V)', getValue: () => st.emf }
      );
    }
  },

  /* =========================================================================
   * 5. FİZ.10.4.6-zengin — Gerilmiş Müzik Teli: Frekans ve Harmonikler
   * ========================================================================= */
  {
    code: 'FİZ.10.4.6-zengin',
    outcomeCode: 'FİZ.10.4.6',
    supplementary: true,
    enrichment: true,
    enrichmentOnly: true,
    fenLisesi: false,
    enrichmentRef: 'TYMM 10.4 Dalgalar — Zenginleştirme: Müzik tellerinde cins, gerginlik ve uzunluğun frekansa etkisi',
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    supports3D: false,
    title: 'Gerilmiş Telde Frekans ve Harmonikler',
    formula: 'v = √(F / μ)  |  λ_n = 2L / n  |  f_n = (n / 2L)·√(F / μ)',
    skill: 'FBAB7 • Sonometer ile Duran Dalga ve Müzik Akordu Analizi',
    outcome: 'Gerilmiş bir müzik telinde çıkan sesin frekansının tel boyu (L), gerilme kuvveti (F), doğrusal kütle yoğunluğu (μ) ve harmonik sayısına (n) bağlılığını modeller.',
    context: 'TYMM 10.4 zenginleştirme kapsamında, gitar ve bağlama gibi telli çalgılarda akort burgusunun (F), perde basmanın (L) ve tel kalınlığının (μ) perde/notayı nasıl belirlediği incelenir.',
    guide: [
      'Tel boyu L’yi yarıya indirdiğinde frekansın tam iki katına çıktığını (bir oktav tizleştiğini) gözlemle.',
      'Gerilme kuvveti F’yi 4 katına çıkardığında (ör. 25 N → 100 N) hızın ve frekansın √4 = 2 kat arttığını doğrula.',
      'Harmonik sayısını n = 1’den 5’e çıkararak düğüm (hareketsiz) ve karın (maksimum genlik) noktalarını say.'
    ],
    steps: [
      'Tahmin Et: Aynı telde bir oktav yukarı (2f) çıkmak için kuvvet F kaç katına çıkarılmalıdır?',
      'Gözle: L, F, tel cinsi ve n parametrelerini değiştirip duran dalga biçimini ve nota adını izle.',
      'Açıkla: Gerilimi sabit tutup tel türünü değiştir. Ölçümlerinden yola çıkarak bir bas teli seçimini gerekçelendir.'
    ],
    misconception: 'Telin gerginliği iki katına çıkarıldığında ses frekansının da iki katına çıkacağı sanılır. Frekans kuvvetin kareköküyle orantılı olduğundan (f ∝ √F) 2 kat kuvvet frekansı yaklaşık 1,41 kat artırır.',
    boundary: 'İdeal esnek, düzgün kesitli ve iki ucu sabit tel kabul edilmiştir; hava sönümlemesi ihmal edilir.',
    legend: [
      { color: PALETTE.cyan, label: 'Duran Dalga Zarfı' },
      { color: PALETTE.red, label: 'Düğüm Noktaları (D)' },
      { color: PALETTE.emerald, label: 'Karın Noktaları (K)' }
    ],
    controls: [
      {
        id: 'mat',
        label: 'Tel Cinsi',
        type: 'select',
        default: 'steel',
        options: [
          { value: 'nylon', label: 'Naylon (0,55 g/m)' },
          { value: 'steel', label: 'Çelik (0,85 g/m)' },
          { value: 'bronze', label: 'Bronz (2,20 g/m)' },
          { value: 'wound', label: 'Sarımlı Bas (4,80 g/m)' }
        ]
      },
      { id: 'length', label: 'Etkin Tel Boyu', min: 0.25, max: 1.0, step: 0.05, default: 0.65, unit: 'm' },
      { id: 'tension', label: 'Gerilme Kuvveti', min: 15, max: 160, step: 5, default: 80, unit: 'N' },
      {
        id: 'harmonic',
        label: 'Harmonik',
        type: 'select',
        default: '1',
        options: [
          { value: '1', label: '1. Harmonik (Temel)' },
          { value: '2', label: '2. Harmonik (1. Üst Ton)' },
          { value: '3', label: '3. Harmonik' },
          { value: '4', label: '4. Harmonik' },
          { value: '5', label: '5. Harmonik' }
        ]
      }
    ],
    presets: [
      { label: 'Gitar Çelik Tel', values: { mat: 'steel', length: 0.65, tension: 80, harmonic: '1' } },
      { label: 'Oktav Perdesi', values: { mat: 'steel', length: 0.35, tension: 80, harmonic: '1' } },
      { label: '3. Harmonik', values: { mat: 'bronze', length: 0.80, tension: 90, harmonic: '3' } },
      { label: 'Bas Tel', values: { mat: 'wound', length: 0.85, tension: 70, harmonic: '1' } }
    ],
    probe: {
      question: 'İki ucu sabit bir tel temel harmonikte 200 Hz frekansla titreşiyor. Tel boyu ve cinsi değişmeden gerilme kuvveti 4 katına çıkarılırsa temel frekans kaç Hz olur?',
      options: ['100 Hz', '283 Hz', '400 Hz', '800 Hz'],
      correct: 2,
      explanation: 'f = (1 / 2L)·√(F / μ) olduğundan F kuvveti 4 katına çıkınca frekans √4 = 2 katına çıkar: 2 · 200 = 400 Hz.'
    },
    init(st) { st.phase = 0; },
    onControlChange() {},
    update(st, dt) {
      const s = solveString(st.mat, st.length, st.tension, st.harmonic);
      st.phase += clamp(4 + s.f * 0.025, 4, 16) * dt;
    },
    measure(st) {
      const s = solveString(st.mat, st.length, st.tension, st.harmonic);
      const fn = (F) => solveString(st.mat, st.length, F, st.harmonic).f;
      const b = sampleBounds(fn, 15, 160, [0, s.f]);
      return {
        metrics: [
          { label: 'Frekans (f_n)', value: fmt(s.f, 1), unit: 'Hz' },
          { label: 'Yakın Nota', value: s.note, unit: '' },
          { label: 'Dalga Hızı (v)', value: fmt(s.v, 1), unit: 'm/s' },
          { label: 'Dalga Boyu (λ_n)', value: fmt(s.lambda * 100, 1), unit: 'cm' }
        ],
        headers: ['Tel', 'L (m)', 'F (N)', 'n', 'v (m/s)', 'λ (cm)', 'f (Hz)'],
        row: [s.mat.name, fmt(st.length, 2), fmt(st.tension, 0), String(s.n), fmt(s.v, 1), fmt(s.lambda * 100, 1), fmt(s.f, 1)],
        plot: {
          title: 'Frekans – Gerilme Kuvveti',
          xLabel: 'Gerilme Kuvveti F (N)',
          yLabel: 'Frekans f (Hz)',
          xMin: 15,
          xMax: 160,
          yMin: 0,
          yMax: Math.max(50, b.yMax),
          color: PALETTE.cyan,
          curveFn: fn,
          point: { x: st.tension, y: s.f }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 15.0, '', 8.4);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const s = solveString(st.mat, st.length, st.tension, st.harmonic);
      const phase = Number(st.phase) || 0;

      // Studio optical/acoustic wall backdrop behind grounded lab bench
      const frame = lab.drawScienceFrame(-7.1, 3.85, 7.1, -3.28, { radius: 14 });
      ctx.save();
      rrect(ctx, frame.x, frame.y, frame.w, frame.h, 14);
      ctx.clip();
      drawAtmosphere(
        ctx, frame.x, frame.y, frame.w, frame.h,
        dark ? '#0a101f' : '#f1f5f9',
        dark ? '#111827' : '#f8fafc',
        dark ? '#070b14' : '#e2e8f0',
        0.6
      );

      // Grounded studio laboratory bench top
      lab.drawLabBench(-1.45, -7.2, 4.9, { thickness: 0.42 });

      // Sonometer acoustic spruce/walnut wooden resonance box on isolation rubber feet
      const boxL = lab.toScreen(-5.85, -0.02);
      const boxR = lab.toScreen(3.75, -1.24);
      const boxW = boxR.x - boxL.x;
      const boxH = boxR.y - boxL.y;
      const benchY = lab.toScreen(0, -1.45).y;

      drawContactShadow(ctx, (boxL.x + boxR.x) * 0.5, benchY + 2, boxW * 0.49, 6, dark ? 0.48 : 0.24);
      for (const fxOff of [26, boxW - 44]) {
        drawMetalRect(ctx, boxL.x + fxOff, boxR.y - 1, 18, Math.max(6, benchY - boxR.y + 1), { tone: 'dark', radius: 3 });
      }
      drawWoodBox(ctx, boxL.x, boxL.y, boxW, boxH, {
        tone: st.mat === 'bronze' || st.mat === 'wound' ? 'walnut' : 'spruce',
        radius: 7,
        grains: 12,
        cleats: true,
        shadow: 6
      });

      // Concentric inlaid guitar rosette around shaded dark acoustic sound hole
      const holeX = boxL.x + boxW * 0.46;
      const holeY = boxL.y + boxH * 0.52;
      const holeR = Math.max(14, Math.min(26, boxH * 0.36));
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(holeX, holeY, holeR + 6, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(holeX, holeY, holeR + 3.2, 0, Math.PI * 2); ctx.stroke();
      const hg = ctx.createRadialGradient(holeX - 4, holeY - 4, 2, holeX, holeY, holeR);
      hg.addColorStop(0, '#1c120a');
      hg.addColorStop(0.7, '#0c0704');
      hg.addColorStop(1, '#020202');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(holeX, holeY, holeR, 0, Math.PI * 2); ctx.fill();

      // Etched brushed-brass millimeter ruler scale mounted on front top edge of sonometer
      drawMetalRect(ctx, boxL.x + 18, boxL.y + 4, boxW - 36, 11, { tone: 'brass', radius: 2, bevel: true });
      ctx.strokeStyle = 'rgba(28, 25, 23, 0.58)';
      ctx.lineWidth = 0.85;
      for (let i = 0; i <= 40; i++) {
        const rx = boxL.x + 24 + ((boxW - 48) * i) / 40;
        const maj = i % 5 === 0;
        ctx.beginPath();
        ctx.moveTo(rx, boxL.y + 4);
        ctx.lineTo(rx, boxL.y + (maj ? 11.5 : 8));
        ctx.stroke();
      }

      // Active vibrating span (fixed left nut -> movable right brass knife-edge bridge)
      const strYW = 0.72;
      const strY = lab.toScreen(0, strYW).y;
      const nutXW = -4.95;
      const maxSpanW = 7.4;
      const bridgeXW = nutXW + clamp((st.length - 0.25) / 0.95, 0.14, 1) * maxSpanW;
      const nutPx = lab.toScreen(nutXW, strYW);
      const brPx = lab.toScreen(bridgeXW, strYW);
      const pegPx = lab.toScreen(-5.58, 0.34);
      const pulXW = 4.35;
      const pulYW = 0.42;

      // Geared left brass tuning peg assembly
      drawMetalRect(ctx, pegPx.x - 5, pegPx.y, 10, boxL.y - pegPx.y + 3, { tone: 'brass', dir: 'h', radius: 2 });
      drawBrassPin(ctx, pegPx.x, pegPx.y, 7.5, 'brass');
      drawMetalRect(ctx, pegPx.x - 13, pegPx.y - 16, 14, 10, { tone: 'brass', radius: 4, bevel: true });

      // Fixed ebony/steel left nut & movable beveled brass knife-edge bridge
      const drawBridge = (px, tone, label) => {
        const grad = ctx.createLinearGradient(px - 10, strY, px + 10, boxL.y);
        if (tone === 'brass') {
          grad.addColorStop(0, '#fef08a');
          grad.addColorStop(0.5, '#d97706');
          grad.addColorStop(1, '#78350f');
        } else {
          grad.addColorStop(0, '#64748b');
          grad.addColorStop(0.5, '#1e293b');
          grad.addColorStop(1, '#090f1d');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(px, strY + 1);
        ctx.lineTo(px + 10, boxL.y + 1);
        ctx.lineTo(px - 10, boxL.y + 1);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 1;
        ctx.stroke();
        drawBrassPin(ctx, px, strY + 2, 2.8, 'steel');
        ctx.font = '600 9px "Outfit", sans-serif';
        ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
        ctx.textAlign = 'center';
        ctx.fillText(label, px, boxL.y - 4 + (tone === 'brass' ? 0 : 0));
      };
      drawBridge(nutPx.x, 'dark', '');
      drawBridge(brPx.x, 'brass', '');

      // Inactive tail string segments + pulley + grooved machined brass hanging tension weight
      const pulPx = lab.toScreen(pulXW, pulYW);
      const pulR = Math.max(12, Math.abs(lab.toScreen(pulXW + 0.36, pulYW).x - pulPx.x));
      ctx.strokeStyle = s.mat.color;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(pegPx.x, pegPx.y);
      ctx.lineTo(nutPx.x, strY);
      ctx.moveTo(brPx.x, strY);
      ctx.lineTo(pulPx.x, pulPx.y - pulR);
      ctx.stroke();

      lab.drawPulley(pulXW, pulYW, 0.36, st.tension * 0.04);
      const wTopY = pulPx.y + 42;
      const wH = clamp(32 + st.tension * 0.34, 34, 78);
      const wW = 40;
      ctx.strokeStyle = s.mat.color;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(pulPx.x + pulR, pulPx.y);
      ctx.lineTo(pulPx.x + pulR, wTopY);
      ctx.stroke();
      const wxC = pulPx.x + pulR;
      // Photorealistic hanging brass calibration weight (with slotted stack fallback)
      const wSpriteDrawn = drawSimSprite(ctx, 'brass_weight', wxC, wTopY - 6, 0, {
        targetH: clamp(wH * 1.18, 42, 88),
        anchorY: 'top',
        shadow: true,
        shadowBlur: 8,
        shadowOffsetY: 4
      });
      if (!wSpriteDrawn) {
        drawMetalRect(ctx, wxC - wW * 0.5, wTopY, wW, wH, { tone: 'brass', dir: 'h', radius: 5, bevel: true, shadow: 4 });
        ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
        ctx.lineWidth = 1.1;
        for (let sy = wTopY + 12; sy < wTopY + wH - 6; sy += 12) {
          ctx.beginPath();
          ctx.moveTo(wxC - wW * 0.5 + 2, sy);
          ctx.lineTo(wxC + wW * 0.5 - 2, sy);
          ctx.stroke();
        }
      }
      ctx.font = '700 9.8px "JetBrains Mono", monospace';
      ctx.fillStyle = dark ? '#fef3c7' : '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(`${fmt(st.tension, 0)} N`, wxC, wTopY + wH + 15);

      // Luminous filled standing-wave envelope ribbon + vibrating double-pass metallic string
      const spanPx = Math.max(24, brPx.x - nutPx.x);
      const ampPx = clamp(34 / Math.pow(s.n, 0.36), 14, 34);
      const osc = Math.cos(phase);
      const envG = ctx.createLinearGradient(0, strY - ampPx, 0, strY + ampPx);
      envG.addColorStop(0, rgbaFromHex(s.mat.color, dark ? 0.30 : 0.24));
      envG.addColorStop(0.5, rgbaFromHex(s.mat.color, dark ? 0.08 : 0.06));
      envG.addColorStop(1, rgbaFromHex(s.mat.color, dark ? 0.30 : 0.24));
      ctx.fillStyle = envG;
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        const x = nutPx.x + u * spanPx;
        const y = strY - ampPx * Math.abs(Math.sin(s.n * Math.PI * u));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = 80; i >= 0; i--) {
        const u = i / 80;
        const x = nutPx.x + u * spanPx;
        const y = strY + ampPx * Math.abs(Math.sin(s.n * Math.PI * u));
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();

      // Dashed upper/lower harmonic antinode boundary
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = rgbaFromHex(s.mat.color, 0.45);
      ctx.lineWidth = 1.2;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i <= 64; i++) {
          const u = i / 64;
          const x = nutPx.x + u * spanPx;
          const y = strY + sgn * ampPx * Math.sin(s.n * Math.PI * u);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Active vibrating string (glow halo + metallic body + bright specular thread)
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        const x = nutPx.x + u * spanPx;
        const y = strY - ampPx * osc * Math.sin(s.n * Math.PI * u);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rgbaFromHex(s.mat.color, 0.42);
      ctx.lineWidth = 7.5;
      ctx.stroke();
      ctx.strokeStyle = s.mat.color;
      ctx.lineWidth = st.mat === 'wound' ? 3.4 : 2.5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Shaded sphere markers on nodes (D) & live antinodes (K)
      for (let k = 0; k <= s.n; k++) {
        const nx = nutPx.x + (k / s.n) * spanPx;
        drawShadedSphere(ctx, nx, strY, 4.6, PALETTE.red, { glow: 0.45 });
      }
      for (let k = 0; k < s.n; k++) {
        const u = (k + 0.5) / s.n;
        const ax = nutPx.x + u * spanPx;
        const ay = strY - ampPx * osc * Math.sin(s.n * Math.PI * u);
        drawShadedSphere(ctx, ax, ay, 4.0, PALETTE.emerald, { glow: 0.5 });
      }

      // Length dimension bracket below box
      drawDimBracket(ctx, nutPx.x, benchY + 26, brPx.x, benchY + 26, `L = ${fmt(st.length, 2)} m  ·  λ = ${fmt(s.lambda, 2)} m`, PALETTE.cyan, dark, 0);

      // Twin studio chromatic tuner digital LCD readouts along top-right
      const narrow1046 = frame.w < 560;
      const tW = clamp(frame.w * 0.17, narrow1046 ? 86 : 108, 134);
      const tY = frame.y + 16;
      drawDigitalMeter(ctx, frame.x + frame.w - tW * 2 - 24, tY, tW, 64, {
        title: 'FREKANS',
        value: fmt(s.f, 1),
        unit: 'Hz',
        accent: PALETTE.emerald,
        dark,
        radius: 9
      });
      drawDigitalMeter(ctx, frame.x + frame.w - tW - 14, tY, tW, 64, {
        title: 'MÜZİK NOTASI',
        value: s.note,
        unit: '',
        sub: `n = ${s.n}. harmonik`,
        accent: PALETTE.amber,
        dark,
        radius: 9
      });

      if (narrow1046) {
        drawPill(ctx, frame.x + 10, frame.y + 22, s.mat.name.split(' ')[0], PALETTE.cyan, dark, { align: 'left', fontSize: 9.0, height: 19, dot: true, maxWidth: Math.max(70, frame.w - tW * 2 - 44) });
      } else {
        drawPill(ctx, frame.x + 14, frame.y + 24, `${s.mat.name}  ·  Kırmızı: Düğüm (${s.n + 1})  ·  Yeşil: Karın (${s.n})`, PALETTE.cyan, dark, { align: 'left', fontSize: 10.2, height: 22, dot: true });
      }

      ctx.restore();
      ctx.save();
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(51, 65, 85, 0.28)';
      ctx.lineWidth = 1.6;
      rrect(ctx, frame.x, frame.y, frame.w, frame.h, 14);
      ctx.stroke();

      const pBot = lab.toScreen(0, -3.74);
      drawPill(ctx, pBot.x, pBot.y, `Dalga Hızı v = ${fmt(s.v, 1)} m/s  ·  f_${s.n} = ${fmt(s.f, 1)} Hz (${s.note})  ·  λ_${s.n} = ${fmt(s.lambda, 2)} m`, PALETTE.emerald, dark, { fontSize: 10.6, height: 24 });
      ctx.restore();
      const hList = ['1', '2', '3', '4', '5'];
      const hIdx = Math.max(0, hList.indexOf(String(st.harmonic)));
      lab.registerScrubHandle(
        'str_len',
        1.8,
        0.5,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.length;
          st.length = clamp(Number((Math.round((base + dxPx / 200) * 20) / 20).toFixed(2)), 0.25, 1.0);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ Tel boyu L (m)', getValue: () => st.length }
      );
      lab.registerScrubHandle(
        'str_tension',
        4.8,
        0.5,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.tension;
          st.tension = clamp(Math.round((base - dyPx * 0.8) / 5) * 5, 15, 160);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.amber, axis: 'y', hint: '↕ Gerilme T (N)', getValue: () => st.tension }
      );
      lab.registerScrubHandle(
        'str_harm',
        -2.2,
        2.2,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : hIdx;
          st.harmonic = hList[clamp(Math.round(base + dxPx / 48), 0, hList.length - 1)];
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.emerald, axis: 'x', hint: '⇄ Harmonik n', getValue: () => hIdx }
      );
    }
  }
];
