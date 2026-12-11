/**
 * 9. Sınıf Fizik — Akışkanlar (Katı Basıncı, Sıvı Basıncı, Açık Hava, Arşimet, Bernoulli)
 * TYMM: FİZ.9.3.1, FİZ.9.3.2, FİZ.9.3.4, FİZ.9.3.5, FİZ.9.3.7
 */
import { CONST, clamp, deg2rad, lerp, fmt, barometerColumn } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { addBench, addBeakerWithFluid, addInstrumentDisplay, customMat, makeHelixSpring, orientCylinderSegment, pbrMat } from '../../core/rigs3d_helpers.js';

export function barometerTube(state) {
  const fluidRho = Number(state.fluidRho);
  const { pressure, height, length } = barometerColumn({ ...state, fluidRho });
  return { pressure, height, length, tubeLength: 1.15 * CONST.rho_hg / fluidRho };
}

const VENTURI_INLET_DIAMETER = 0.20;
const WATER_VAPOR_PRESSURE_20C = 2340; // Pa, absolute

function venturiThroat(state, diameter = state.d2) {
  const speed = state.v1 * (VENTURI_INLET_DIAMETER / diameter) ** 2;
  const pressure = state.p1kPa * 1000 + 0.5 * CONST.rho_water * (state.v1 ** 2 - speed ** 2);
  return { speed, pressure, valid: pressure >= WATER_VAPOR_PRESSURE_20C };
}

export const GRADE9_FLUIDS = [
  /* =========================================================================
   * 1. FİZ.9.3.1 — Katı Basıncı ve Sünger Zemin Çökmesi
   * ========================================================================= */
  {
    code: 'FİZ.9.3.1',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    title: 'Katı Basıncı ve Zemin Çökmesi',
    skill: 'FBAB8 • Bilimsel Çıkarım Yapma',
    outcome: 'Katı bir cismin zemine uyguladığı basıncın dik kuvvet ile doğru, temas yüzey alanı ile ters orantılı olduğunu analiz eder.',
    context: 'Kar ayakkabısının kara batmaması veya bıçağın keskin yüzeyinin küçük olması gibi günlük olayları sünger zemin üzerindeki çökme miktarını gözlemleyerek incelemek.',
    steps: [
      'Tahmin Et: Aynı kütleye sahip bir bloğu daha dar bir yüzeye koyarsan ağırlığı ve zemine yaptığı basınç nasıl değişir?',
      'Gözle: Kütleyi sabit tutup temas alanını yarıya indir; sonra alanı sabit tutup kütleyi ve zemin eğimini değiştirerek basınç ve çökme miktarını kaydet.',
      'Açıkla: Ağırlık ile katı basıncı arasındaki farkı, eğim arttıkça basıncın nasıl etkilendiğini dik kuvvet bileşeniyle birlikte açıkla.'
    ],
    misconception: 'Katı basıncının ağırlıkla aynı kavram olduğu sanılır; oysa aynı ağırlıktaki bir cisim daha dar bir yüzey üzerine konulduğunda ağırlığı değişmezken basıncı artar.',
    boundary: 'Rijit homojen blok ve doğrusal elastik sünger zemin varsayılır; eğik düzlemde bloğun kaymaması için yeterli statik sürtünme bulunduğu kabul edilir.',
    legend: [
      { color: PALETTE.orange, label: 'Ağırlık (G)' },
      { color: PALETTE.emerald, label: 'Zemin Tepkisi (N)' },
      { color: PALETTE.amber, label: 'Sünger Çökmesi' }
    ],
    controls: [
      { id: 'mass', label: 'Blok Kütlesi', min: 1, max: 20, step: 1, default: 8, unit: 'kg' },
      { id: 'area', label: 'Temas Alanı', min: 0.05, max: 0.50, step: 0.05, default: 0.20, unit: 'm²' },
      { id: 'inclineDeg', label: 'Zemin Eğimi', min: 0, max: 45, step: 5, default: 0, unit: '°' }
    ],
    presets: [
      { label: 'Geniş Taban', values: { mass: 10, area: 0.50, inclineDeg: 0 } },
      { label: 'Dar Taban', values: { mass: 10, area: 0.05, inclineDeg: 0 } },
      { label: 'Eğik Düzlem (30°)', values: { mass: 12, area: 0.20, inclineDeg: 30 } }
    ],
    probe: {
      question: 'Yatay sünger zemin üzerindeki bir bloğun kütlesi 2 katına çıkarılıp temas yüzey alanı yarıya indirilirse zemine uyguladığı basınç nasıl değişir?',
      options: ['Değişmez', '2 katına çıkar', '4 katına çıkar', 'Yarıya iner'],
      correct: 2,
      explanation: 'Katı basıncı yüzeye dik kuvvet ile doğru, temas yüzey alanı ile ters orantılıdır. Ağırlık iki katına çıkıp temas alanı yarıya indiğinde basınç 4 katına çıkar.'
    },
    init() {},
    update() {},
    render2D(lab, state) {
      lab.setView(0, 0.3, 15);
      const ctx = lab.ctx;
      const c = lab.colors;

      const G = state.mass * CONST.g;
      const alpha = deg2rad(state.inclineDeg);
      const N = G * Math.cos(alpha);
      const P = N / state.area; // Pa

      // Visual sponge depression proportional to pressure (clamped cleanly)
      const sink = clamp((P / 3500) * 0.72, 0.04, 0.85);
      const blockW = clamp(0.9 + state.area * 5.8, 1.1, 3.9);
      const blockH = clamp(1.0 + state.mass * 0.075, 1.1, 2.5);

      const benchY = -2.35;
      const hingeX = -4.0;
      const hingeY = -1.95;
      const plankLenW = 8.2;
      const midAlongW = 4.0; // at alpha=0, block sits centered at x = 0
      const pivot = lab.toScreen(hingeX, hingeY);
      const sc = lab.scale;

      // Laboratory workbench underneath the hinged incline ramp
      lab.drawLabBench(benchY, -7.2, 7.2, { thickness: 0.42, ticks: true });

      // Metallic hinge pedestal at left end + telescoping vertical support strut when tilted
      const pedTop = lab.toScreen(hingeX, hingeY);
      const pedBot = lab.toScreen(hingeX, benchY);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(pedBot.x, pedBot.y + 1, 20, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      const pedGrad = ctx.createLinearGradient(pedTop.x - 14, 0, pedTop.x + 14, 0);
      pedGrad.addColorStop(0, '#334155');
      pedGrad.addColorStop(0.45, '#94a3b8');
      pedGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = pedGrad;
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pedTop.x - 14, pedBot.y);
      ctx.lineTo(pedTop.x - 6, pedTop.y);
      ctx.lineTo(pedTop.x + 6, pedTop.y);
      ctx.lineTo(pedTop.x + 14, pedBot.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Vertical steel support jack under the elevated right side of the ramp
      if (state.inclineDeg > 0) {
        const jackAlong = plankLenW - 0.75;
        const jackX = hingeX + jackAlong * Math.cos(alpha);
        const jackTopY = hingeY + jackAlong * Math.sin(alpha);
        const jTop = lab.toScreen(jackX, jackTopY);
        const jBot = lab.toScreen(jackX, benchY);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
        ctx.beginPath();
        ctx.ellipse(jBot.x, jBot.y + 1, 18, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = c.metal;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(jTop.x, jTop.y);
        ctx.lineTo(jBot.x, jBot.y);
        ctx.stroke();
        ctx.fillStyle = c.metalDark;
        ctx.fillRect(jBot.x - 14, jBot.y - 5, 28, 5);
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(jTop.x, jTop.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.save();
      ctx.translate(pivot.x, pivot.y);
      ctx.rotate(-alpha);
      // Shift local origin to block center along plank (midAlongW) so local drawing stays symmetric
      ctx.translate(midAlongW * sc, 0);

      // Brushed metallic base plank under sponge
      const plankW = plankLenW * sc;
      const plankH = 0.40 * sc;
      const plankGrad = ctx.createLinearGradient(0, 0, 0, plankH);
      plankGrad.addColorStop(0, lab.isDark ? '#64748b' : '#cbd5e1');
      plankGrad.addColorStop(0.5, lab.isDark ? '#334155' : '#94a3b8');
      plankGrad.addColorStop(1, lab.isDark ? '#1e293b' : '#475569');
      ctx.fillStyle = plankGrad;
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-midAlongW * sc - 6, 0, plankW + 6, plankH, 4);
      ctx.fill();
      ctx.stroke();

      // Elastic sponge cushion with 3D foam gradient & smooth depression profile beneath the block
      const spongeH = 1.25 * sc;
      const halfBlockPx = (blockW * sc) * 0.5;
      const sinkPx = sink * sc;
      const spongeW = 7.0 * sc;

      const spGrad = ctx.createLinearGradient(0, -spongeH, 0, 0);
      if (lab.isDark) {
        spGrad.addColorStop(0, '#eab308');
        spGrad.addColorStop(0.6, '#ca8a04');
        spGrad.addColorStop(1, '#854d0e');
      } else {
        spGrad.addColorStop(0, '#fef08a');
        spGrad.addColorStop(0.55, '#fde047');
        spGrad.addColorStop(1, '#eab308');
      }
      ctx.fillStyle = spGrad;
      ctx.strokeStyle = lab.isDark ? '#facc15' : '#a16207';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-spongeW / 2, 0);
      ctx.lineTo(-spongeW / 2, -spongeH);
      ctx.lineTo(-halfBlockPx - 24, -spongeH);
      ctx.quadraticCurveTo(-halfBlockPx - 6, -spongeH, -halfBlockPx, -spongeH + sinkPx);
      ctx.lineTo(halfBlockPx, -spongeH + sinkPx);
      ctx.quadraticCurveTo(halfBlockPx + 6, -spongeH, halfBlockPx + 24, -spongeH);
      ctx.lineTo(spongeW / 2, -spongeH);
      ctx.lineTo(spongeW / 2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Graduated compression depth scale ticks on right edge of sponge
      ctx.strokeStyle = lab.isDark ? 'rgba(226,232,240,0.55)' : 'rgba(15,23,42,0.45)';
      ctx.lineWidth = 1.2;
      const scaleX = spongeW / 2 + 10;
      ctx.beginPath();
      ctx.moveTo(scaleX, -spongeH);
      ctx.lineTo(scaleX, 0);
      for (let k = 0; k <= 5; k++) {
        const ty = -spongeH + (spongeH * k) / 5;
        ctx.moveTo(scaleX, ty);
        ctx.lineTo(scaleX + (k % 2 === 0 ? 8 : 5), ty);
      }
      ctx.stroke();

      // Foam pores texture
      ctx.fillStyle = lab.isDark ? 'rgba(0,0,0,0.22)' : 'rgba(161, 98, 7, 0.18)';
      for (let px = -spongeW * 0.44; px <= spongeW * 0.44; px += 22) {
        const localSink = Math.abs(px) < halfBlockPx ? sinkPx : 0;
        const yMid = -spongeH * 0.45 + localSink * 0.5;
        ctx.beginPath();
        ctx.arc(px, yMid, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Metallic mass block resting inside the indentation with specular bevel
      const bW = blockW * sc;
      const bH = blockH * sc;
      const bTopY = -spongeH + sinkPx - bH;
      const grad = ctx.createLinearGradient(-bW / 2, bTopY, bW / 2, bTopY + bH);
      grad.addColorStop(0, '#60a5fa');
      grad.addColorStop(0.45, '#3b82f6');
      grad.addColorStop(1, '#1e40af');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(-bW / 2, bTopY, bW, bH, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Top machined specular rim on block
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(-bW / 2 + 4, bTopY + 2, bW - 8, Math.max(3, bH * 0.11));

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 12.5px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`${state.mass} kg`, -bW / 2 + 8, bTopY + 8);

      // Machined steel center pin where force vectors originate
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(0, bTopY + bH * 0.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Pressure-intensity contact heatmap glow under base S
      const pNorm = clamp(P / 2400, 0.15, 1.0);
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.35 + pNorm * 0.45})`;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-bW / 2, -spongeH + sinkPx + 2);
      ctx.lineTo(bW / 2, -spongeH + sinkPx + 2);
      ctx.stroke();

      // Highlight sharp contact boundary S line
      ctx.strokeStyle = PALETTE.red;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-bW / 2, -spongeH + sinkPx);
      ctx.lineTo(bW / 2, -spongeH + sinkPx);
      ctx.stroke();
      ctx.restore();

      // Brass hinge pin drawn cleanly on top of plank pivot
      ctx.save();
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(pedTop.x, pedTop.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // World position of block center for true physical vectors
      const localCenterY = 1.25 - sink + blockH * 0.5;
      const bxW = hingeX + midAlongW * Math.cos(alpha) - localCenterY * Math.sin(alpha);
      const byW = hingeY + midAlongW * Math.sin(alpha) + localCenterY * Math.cos(alpha);

      // Direct drag handle on right edge of block to stretch/narrow contact area S on canvas
      const edgeX = bxW + (blockW * 0.5) * Math.cos(alpha);
      const edgeY = byW + (blockW * 0.5) * Math.sin(alpha);
      lab.registerHandle('contact_area', edgeX, edgeY, (wx, wy) => {
        const proj = (wx - bxW) * Math.cos(alpha) + (wy - byW) * Math.sin(alpha);
        const halfW = clamp(Math.abs(proj), 0.55, 1.95);
        const estArea = (halfW * 2 - 0.9) / 5.8;
        state.area = clamp(Math.round(estArea * 20) / 20, 0.05, 0.50);
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.red, radius: 13 });

      const vScale = 0.015;
      // Weight G always straight down
      lab.drawVector(bxW, byW, 0, -G * vScale, { color: PALETTE.orange, label: 'G', width: 3.1 });
      // Normal reaction N perpendicular to surface
      lab.drawVector(bxW, byW, -N * vScale * Math.sin(alpha), N * vScale * Math.cos(alpha), {
        color: PALETTE.emerald,
        label: 'N',
        width: 3.1
      });

      if (state.inclineDeg > 0) {
        lab.drawAngleArc(hingeX, hingeY, 2.0, 0, alpha, 'α', PALETTE.slate);
      }

      // Scalar pressure readout badge (never drawn as a force vector!)
      lab.queueLabel(`Basınç: ${fmt(P, 0)} Pa`, 4.2, 2.6, { color: PALETTE.amber });
      lab.queueLabel(`Temas Alanı: ${fmt(state.area, 2)} m²`, -4.0, -2.5, { color: PALETTE.red });
    },
    measure(state) {
      const G = state.mass * CONST.g;
      const N = G * Math.cos(deg2rad(state.inclineDeg));
      const P = N / state.area;
      return {
        metrics: [
          { label: 'Katı Basıncı', value: fmt(P, 1), unit: 'Pa' },
          { label: 'Dik Kuvvet', value: fmt(N, 1), unit: 'N' },
          { label: 'Ağırlık', value: fmt(G, 1), unit: 'N' },
          { label: 'Temas Alanı', value: fmt(state.area, 2), unit: 'm²' }
        ],
        headers: ['m (kg)', 'α (°)', 'N (N)', 'S (m²)', 'P (Pa)'],
        row: [fmt(state.mass, 0), fmt(state.inclineDeg, 0), fmt(N, 1), fmt(state.area, 2), fmt(P, 1)],
        plot: {
          title: 'Katı Basıncı – Temas Alanı',
          xLabel: 'Temas Alanı (m²)',
          yLabel: 'Basınç (Pa)',
          xMin: 0.05,
          xMax: 0.50,
          yMin: 0,
          yMax: Math.ceil((N / 0.05) * 1.1),
          color: PALETTE.amber,
          curveFn: (sVal) => N / Math.max(0.04, sVal),
          point: { x: state.area, y: P }
        }
      };
    }
  },

  /* =========================================================================
   * 2. FİZ.9.3.2 — Durgun Sıvılarda Basınç ve Pascal Bileşik Kabı
   * ========================================================================= */
  {
    code: 'FİZ.9.3.2',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    title: 'Sıvı Basıncı ve Bileşik Kaplar',
    skill: 'FBAB8 • Bilimsel Çıkarım Yapma',
    outcome: 'Durgun sıvılarda basıncın derinlik, sıvı özkütlesi ve yer çekimi ivmesi ile doğru orantılı olduğunu; kabın şekline bağlı olmadığını gösterir.',
    context: 'Farklı geometrilerdeki 4 bileşik kap (geniş silindir, dar boru, eğik boru, konik huni) tabandan birleşiktir. Basınç sondasını yatayda hareket ettirerek aynı derinlikte basıncın değişmediğini keşfedin.',
    steps: [
      'Tahmin Et: Aynı derinlikteki su basıncı geniş bir kapta mı, yoksa dar bir kapta mı daha büyüktür? Önce tahminini yaz.',
      'Gözle: Sondayı aynı derinlikte farklı şekilli kaplar arasında gezdir; ardından derinliği, sıvı türünü ve yer çekimini değiştirip ölçümleri karşılaştır.',
      'Açıkla: Durgun sıvı basıncının hangi değişkenlere bağlı olduğunu, kabın şeklinden neden etkilenmediğini verilerinle açıkla.'
    ],
    misconception: 'Geniş kapta daha fazla sıvı bulunduğu için aynı derinlikteki sıvı basıncının daha büyük olduğu sanılır (Hidrostatik Paradoks); oysa basınç yalnızca derinliğe, sıvı özkütlesine ve yer çekimine bağlıdır.',
    boundary: 'Sıkıştırılamaz, homojen ve durgun (statik) sıvı varsayılır; kılcallık ve yüzey gerilimi ihmal edilir.',
    legend: [
      { color: PALETTE.cyan, label: 'Durgun Sıvı' },
      { color: PALETTE.red, label: 'Basınç Sondası' },
      { color: PALETTE.amber, label: 'Derinlik (h)' }
    ],
    controls: [
      { id: 'depth', label: 'Sonda Derinliği', min: 0.1, max: 2.0, step: 0.01, default: 1.2, unit: 'm' },
      {
        id: 'density',
        label: 'Sıvı Türü',
        type: 'select',
        default: 1000,
        options: [
          { value: 800, label: 'Zeytinyağı (800)' },
          { value: 1000, label: 'Saf Su (1000)' },
          { value: 1260, label: 'Gliserin (1260)' },
          { value: 13600, label: 'Cıva (13600)' }
        ]
      },
      {
        id: 'gravity',
        label: 'Yer Çekimi',
        type: 'select',
        default: 9.81,
        options: [
          { value: 9.81, label: 'Dünya (9.81 m/s²)' },
          { value: 3.71, label: 'Mars (3.71 m/s²)' },
          { value: 1.62, label: 'Ay (1.62 m/s²)' }
        ]
      }
    ],
    presets: [
      { label: 'Su (1.0 m)', values: { depth: 1.0, density: 1000, gravity: 9.81 } },
      { label: 'Cıva (0.76 m)', values: { depth: 0.76, density: 13600, gravity: 9.81 } },
      { label: 'Ay Yüzeyinde Su', values: { depth: 1.5, density: 1000, gravity: 1.62 } }
    ],
    probe: {
      question: 'Tabanları birleşik 4 farklı şekilli kap aynı seviyeye kadar suyla doludur. Kapların tabanlarındaki sıvı basınçları nasıl sıralanır?',
      options: [
        'En geniş kapta en büyüktür',
        'En dar boruda en büyüktür',
        'Eğik boruda en küçüktür',
        'Dört kabın tabanında da birbirine eşittir'
      ],
      correct: 3,
      explanation: 'Durgun sıvılarda basınç yalnızca derinlik, sıvı özkütlesi ve yer çekimi ivmesine bağlıdır; kabın şekline veya sıvı miktarına bağlı değildir. Dört kolda da dikey sıvı derinliği ve özkütle aynı olduğundan taban basınçları eşittir.'
    },
    init(state) {
      state.probeX = -4.2;
    },
    update() {},
    render2D(lab, state) {
      lab.setView(0.7, 0.1, 19.8);
      const ctx = lab.ctx;
      const c = lab.colors;

      const baseBottom = -3.0;
      const baseTop = -2.25;
      const surfaceY = 2.25; // total fluid height = 4.5 world units representing 2.0 m
      const mToW = (surfaceY - baseTop) / 2.0; // 2.25 world units per meter

      // Fluid tint by density (top bright -> bottom deeper hydrostatic glow)
      const fluidTop = state.density >= 10000
        ? 'rgba(203, 213, 225, 0.85)'
        : state.density === 800
          ? 'rgba(250, 204, 21, 0.42)'
          : state.density === 1260
            ? 'rgba(196, 181, 253, 0.44)'
            : 'rgba(56, 189, 248, 0.40)';
      const fluidBot = state.density >= 10000
        ? 'rgba(100, 116, 139, 0.92)'
        : state.density === 800
          ? 'rgba(202, 138, 4, 0.62)'
          : state.density === 1260
            ? 'rgba(124, 58, 237, 0.62)'
            : 'rgba(2, 132, 199, 0.66)';

      // 4 Pascal vessel outlines in world coordinates (bottom connected from x=-6.4 to x=6.4)
      const vessels = [
        // 1. Wide cylinder (x: -5.4 to -3.0)
        [[-5.4, baseTop], [-5.4, 3.0], [-3.0, 3.0], [-3.0, baseTop]],
        // 2. Narrow tube (x: -1.6 to -0.8)
        [[-1.6, baseTop], [-1.6, 3.0], [-0.8, 3.0], [-0.8, baseTop]],
        // 3. Tilted tube (bottom x: 0.6 to 1.5, top shifted right +1.4)
        [[0.6, baseTop], [2.0, 3.0], [2.9, 3.0], [1.5, baseTop]],
        // 4. Flared funnel (bottom x: 4.5 to 5.3, top x: 3.7 to 6.1)
        [[4.5, baseTop], [3.7, 3.0], [6.1, 3.0], [5.3, baseTop]]
      ];

      lab.drawLabBench(baseBottom, -7.8, 9.8, { thickness: 0.44, ticks: true });

      // Draw fluid fill inside connecting manifold + 4 vessels up to surfaceY
      ctx.save();
      const m1 = lab.toScreen(-6.2, baseTop);
      const m2 = lab.toScreen(6.2, baseBottom);
      const topSurfP = lab.toScreen(0, surfaceY);

      // Soft contact shadow under glass manifold on oak bench
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.fillRect(m1.x - 4, m2.y - 2, m2.x - m1.x + 8, 5);

      const hydroGrad = ctx.createLinearGradient(0, topSurfP.y, 0, m2.y);
      hydroGrad.addColorStop(0, fluidTop);
      hydroGrad.addColorStop(1, fluidBot);
      ctx.fillStyle = hydroGrad;
      ctx.fillRect(m1.x, m1.y, m2.x - m1.x, m2.y - m1.y);

      const drawClippedFluid = (pts) => {
        ctx.save();
        ctx.beginPath();
        pts.forEach(([wx, wy], i) => {
          const p = lab.toScreen(wx, wy);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        ctx.clip();
        const topP = lab.toScreen(-8, surfaceY);
        const botP = lab.toScreen(8, baseTop);
        ctx.fillStyle = hydroGrad;
        ctx.fillRect(topP.x, topP.y, botP.x - topP.x, botP.y - topP.y);
        // Subtle specular meniscus highlight at liquid surface
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(topP.x, topP.y + 1);
        ctx.lineTo(botP.x, topP.y + 1);
        ctx.stroke();

        // Borosilicate vertical specular glass highlight bar along left inner wall
        const p0 = lab.toScreen(pts[0][0], pts[0][1]);
        const p1 = lab.toScreen(pts[1][0], pts[1][1]);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(p0.x + 6, p0.y - 4);
        ctx.lineTo(p1.x + 6, p1.y + 6);
        ctx.stroke();
        ctx.restore();
      };
      vessels.forEach(drawClippedFluid);

      // Machined brass end-cap flanges on left & right of bottom manifold
      const brassGrad = ctx.createLinearGradient(0, m1.y, 0, m2.y);
      brassGrad.addColorStop(0, '#fde68a');
      brassGrad.addColorStop(0.45, '#d97706');
      brassGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = brassGrad;
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(m1.x - 9, m1.y - 2, 10, m2.y - m1.y + 4, 2);
      ctx.roundRect(m2.x - 1, m1.y - 2, 10, m2.y - m1.y + 4, 2);
      ctx.fill();
      ctx.stroke();

      // Draw crisp borosilicate glass walls with open mouths connecting manifold to all 4 vessels
      ctx.strokeStyle = lab.isDark ? 'rgba(226,232,240,0.74)' : 'rgba(51,65,85,0.68)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      // Bottom, left, and right walls of manifold
      ctx.beginPath();
      ctx.moveTo(m1.x, m1.y);
      ctx.lineTo(m1.x, m2.y);
      ctx.lineTo(m2.x, m2.y);
      ctx.lineTo(m2.x, m1.y);
      // Top manifold segments ONLY between vessel openings (so vessels genuinely communicate!)
      for (const [xa, xb] of [[-6.2, -5.4], [-3.0, -1.6], [-0.8, 0.6], [1.5, 4.5], [5.3, 6.2]]) {
        const pa = lab.toScreen(xa, baseTop);
        const pb = lab.toScreen(xb, baseTop);
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
      }
      ctx.stroke();
      vessels.forEach((pts) => {
        ctx.beginPath();
        const p0 = lab.toScreen(pts[0][0], pts[0][1]);
        const p1 = lab.toScreen(pts[1][0], pts[1][1]);
        const p2 = lab.toScreen(pts[2][0], pts[2][1]);
        const p3 = lab.toScreen(pts[3][0], pts[3][1]);
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.moveTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.stroke();
      });

      // Graduated depth scale ticks (0.0 m to 2.0 m) etched on left side of wide cylinder
      ctx.fillStyle = c.textMuted;
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let dm = 0; dm <= 20; dm += 2) {
        const hVal = dm / 10;
        const wy = surfaceY - hVal * mToW;
        const tp = lab.toScreen(-5.4, wy);
        const major = dm % 5 === 0;
        ctx.strokeStyle = major ? c.axis : c.gridMajor;
        ctx.lineWidth = major ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(tp.x, tp.y);
        ctx.lineTo(tp.x - (major ? 10 : 5), tp.y);
        ctx.stroke();
        if (major) {
          ctx.fillText(`${hVal.toFixed(1)}m`, tp.x - 13, tp.y);
        }
      }

      // Equal surface level dashed line across all 4 vessels
      const sL = lab.toScreen(-6.6, surfaceY);
      const sR = lab.toScreen(6.6, surfaceY);
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(sL.x, sL.y);
      ctx.lineTo(sR.x, sR.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      lab.queueLabel('Eşit Sıvı Seviyesi', -5.8, surfaceY + 0.65, { color: PALETTE.cyan });

      // Pressure probe position clamped inside the 4 vessels' actual wall geometry at probeY
      const probeY = surfaceY - state.depth * mToW;
      const clampProbeX = (wx, wy) => {
        const u = clamp((wy - baseTop) / (3.0 - baseTop), 0, 1);
        const vesselRanges = [
          [-5.2, -3.2],
          [-1.44, -0.96],
          [0.76 + 1.4 * u, 1.34 + 1.4 * u],
          [4.66 - 0.8 * u, 5.14 + 0.8 * u]
        ];
        let bestX = vesselRanges[0][0];
        let bestDist = Infinity;
        for (const [lo, hi] of vesselRanges) {
          const clamped = clamp(wx, lo, hi);
          const dist = Math.abs(wx - clamped);
          if (dist < bestDist) { bestDist = dist; bestX = clamped; }
        }
        return bestX;
      };
      const probeX = clampProbeX(state.probeX ?? -4.2, probeY);

      // Vertical depth dimension bracket next to probe
      const dTop = lab.toScreen(probeX, surfaceY);
      const dBot = lab.toScreen(probeX, probeY);
      ctx.save();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(dTop.x, dTop.y);
      ctx.lineTo(dBot.x, dBot.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Isobar horizontal line at probe depth
      const isoL = lab.toScreen(-6.2, probeY);
      const isoR = lab.toScreen(6.2, probeY);
      ctx.strokeStyle = PALETTE.red;
      ctx.globalAlpha = 0.45;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(isoL.x, isoL.y);
      ctx.lineTo(isoR.x, isoR.y);
      ctx.stroke();
      ctx.restore();

      // Analog pressure gauge mounted on a steel stand on the right of the bench
      const gaugeX = 8.05;
      const gaugeY = 1.25;
      const pLiquid = state.depth * state.density * state.gravity;
      const maxGaugeKPa = Math.max(25, Math.ceil((2.0 * state.density * state.gravity) / 1000));

      const sp = lab.toScreen(probeX, probeY);
      const gStandTop = lab.toScreen(gaugeX, gaugeY - 1.2);
      const gStandBot = lab.toScreen(gaugeX, baseBottom);
      const gPort = lab.toScreen(gaugeX - 1.25, gaugeY);
      const hosePeak = lab.toScreen((probeX + gaugeX) * 0.5, 3.65);

      ctx.save();
      // Contact shadow under gauge stand
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.ellipse(gStandBot.x, gStandBot.y + 1, 22, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Steel gauge stand
      ctx.strokeStyle = c.metal;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(gStandTop.x, gStandTop.y);
      ctx.lineTo(gStandBot.x, gStandBot.y);
      ctx.stroke();
      ctx.fillStyle = c.metalDark;
      ctx.fillRect(gStandBot.x - 18, gStandBot.y - 6, 36, 6);

      // Flexible capillary hose connecting probe sensor to analog pressure gauge
      ctx.strokeStyle = lab.isDark ? 'rgba(248, 113, 113, 0.78)' : 'rgba(220, 38, 38, 0.78)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.bezierCurveTo(sp.x, hosePeak.y, hosePeak.x, hosePeak.y, gPort.x, gPort.y);
      ctx.stroke();

      // Machined brass diaphragm pressure probe head
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      lab.drawAnalogGauge(gaugeX, gaugeY, 1.32, pLiquid / 1000, maxGaugeKPa, 'P_sıvı', 'kPa', PALETTE.red, false);

      if (lab.scale < 27) {
        lab.queueLabel(`Sonda · ${fmt(state.depth, 2)} m · ${fmt(pLiquid / 1000, 2)} kPa`,
          0, baseBottom - 0.70, { color: PALETTE.amber });
      } else {
        lab.queueLabel(`Derinlik: ${fmt(state.depth, 2)} m`, probeX + 0.9, (surfaceY + probeY) * 0.5, { color: PALETTE.amber });
        lab.queueLabel(`Sıvı basıncı: ${fmt(pLiquid / 1000, 2)} kPa`, probeX, probeY - 0.75, { color: PALETTE.red });
      }

      // Draggable pressure probe handle (snapped inside the 4 communicating vessels at probe depth)
      lab.registerHandle('depthProbe', probeX, probeY, (wx, wy) => {
        const newDepth = clamp((surfaceY - wy) / mToW, 0.1, 2.0);
        state.depth = Math.round(newDepth * 100) / 100;
        const nextY = surfaceY - state.depth * mToW;
        state.probeX = clampProbeX(wx, nextY);
        if (state.syncUI) state.syncUI();
      }, { color: PALETTE.red, radius: 13 });
    },
    measure(state) {
      const pLiquid = state.depth * state.density * state.gravity;
      const pAtm = state.gravity > 9 ? CONST.P_atm : (state.gravity > 3 ? 610 : 0);
      const pTotal = pAtm + pLiquid;
      return {
        metrics: [
          { label: 'Sıvı Basıncı', value: fmt(pLiquid / 1000, 2), unit: 'kPa' },
          { label: 'Toplam Basınç', value: fmt(pTotal / 1000, 2), unit: 'kPa' },
          { label: 'Derinlik', value: fmt(state.depth, 2), unit: 'm' },
          { label: 'Özkütle', value: fmt(state.density, 0), unit: 'kg/m³' }
        ],
        headers: ['h (m)', 'd (kg/m³)', 'g (m/s²)', 'P_sıvı (kPa)', 'P_top (kPa)'],
        row: [fmt(state.depth, 2), fmt(state.density, 0), fmt(state.gravity, 2), fmt(pLiquid / 1000, 2), fmt(pTotal / 1000, 2)],
        plot: {
          title: 'Sıvı Basıncı – Derinlik',
          xLabel: 'Derinlik (m)',
          yLabel: 'Sıvı basıncı (kPa)',
          xMin: 0,
          xMax: 2.0,
          yMin: 0,
          yMax: Math.ceil((2.0 * state.density * state.gravity) / 1000 * 1.15),
          color: PALETTE.cyan,
          curveFn: (hv) => (hv * state.density * state.gravity) / 1000,
          point: { x: state.depth, y: pLiquid / 1000 }
        }
      };
    }
  },

  /* =========================================================================
   * 3. FİZ.9.3.4 — Açık Hava Basıncı ve Torricelli Barometresi
   * ========================================================================= */
  {
    code: 'FİZ.9.3.4',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    title: 'Açık Hava Basıncı ve Barometre',
    skill: 'KB2.10 • Çıkarım Yapma',
    outcome: 'Açık hava basıncının rakım arttıkça nasıl değiştiğini ve borunun eğimi değişse bile dikey sıvı yüksekliğinin neden sabit kaldığını gözlemler.',
    context: 'Torricelli barometresinde sıvı sütununun yüksekliğini farklı rakım, eğim ve sıvılar için karşılaştırın.',
    steps: [
      'Tahmin Et: Bir barometre borusunu yana eğersen borudaki cıva sütununun dikey yüksekliği ve boru boyunca uzunluğu nasıl değişir?',
      'Gözle: Önce boru eğimini değiştir, ardından rakımı yükselt ve barometre sıvısını değiştirerek sütun yüksekliğini karşılaştır.',
      'Açıkla: Dikey yüksekliğin neden yalnız açık hava basıncı ve sıvı özkütlesine bağlı olduğunu, cıva yerine su kullanılmasının etkisini yorumla.'
    ],
    misconception: 'Barometre borusu yana eğildiğinde dikey cıva yüksekliğinin de azalacağı veya artacağı sanılır; oysa hidrostatik denge yalnızca dikey yüksekliğe bağlıdır.',
    boundary: 'Sıcaklığı sabit atmosfer varsayılır. Sıvının buhar basıncı ihmal edilir. Deniz seviyesinde cıva sütunu yaklaşık 76 cm olur. Su seçildiğinde daha uzun bir boru kendi ölçeğinde çizilir.',
    legend: [
      { color: PALETTE.blue, label: 'Açık Hava Basıncı' },
      { color: PALETTE.slate, label: 'Sıvı Sütunu' },
      { color: PALETTE.emerald, label: 'Dikey Yükseklik (h)' }
    ],
    controls: [
      { id: 'altitude', label: 'Rakım', min: 0, max: 5000, step: 250, default: 0, unit: 'm' },
      { id: 'tiltDeg', label: 'Boru Eğimi', min: 0, max: 45, step: 5, default: 0, unit: '°' },
      {
        id: 'fluidRho',
        label: 'Barometre Sıvısı',
        type: 'select',
        default: 13600,
        options: [
          { value: 13600, label: 'Cıva (13600 kg/m³)' },
          { value: 1000, label: 'Saf Su (1000 kg/m³)' }
        ]
      }
    ],
    presets: [
      { label: 'Deniz Seviyesi', values: { altitude: 0, tiltDeg: 0, fluidRho: 13600 } },
      { label: 'Eğimli Boru (35°)', values: { altitude: 0, tiltDeg: 35, fluidRho: 13600 } },
      { label: 'Erciyes (4000 m)', values: { altitude: 4000, tiltDeg: 0, fluidRho: 13600 } }
    ],
    probe: {
      question: 'Deniz seviyesinde dikey duran ve sıvı sütunu için yeterince uzun olan Torricelli barometre borusu düşeyle 30° açı yapacak biçimde eğilirse cıva sütununun dikey yüksekliği (h) nasıl değişir?',
      options: [
        'Azalır',
        'Artar',
        'Değişmez (76 cm kalır), ancak boru içindeki sıvı uzunluğu artar',
        'Tümüyle çanağa boşalır'
      ],
      correct: 2,
      explanation: 'Açık hava basıncını dengeleyen sıvı basıncı yalnızca dikey yüksekliğe bağlıdır. Boru eğildiğinde dikey yükseklik (76 cm) sabit kalır, ancak aynı dikey yüksekliği sağlamak için boru içindeki sıvı sütununun uzunluğu artar.'
    },
    render2D(lab, state) {
      lab.setView(0.5, 0.8, 17.5, '', 10);
      const ctx = lab.ctx;
      const c = lab.colors;

      const { pressure: P0, height: hMeters, length: colLenM, tubeLength: tubeLenM } = barometerTube(state);
      const tiltRad = deg2rad(state.tiltDeg);

      const basinY = -2.8;
      const poolSurfaceY = -1.75;
      const mToW = 6.21 / tubeLenM;

      lab.drawLabBench(basinY, -7.8, 8.6, { thickness: 0.42, ticks: true });

      // Soft contact shadows under glass basin & gauge stand
      const basinShadowP = lab.toScreen(0, basinY);
      const bStandBot = lab.toScreen(6.2, basinY);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.ellipse(basinShadowP.x, basinShadowP.y + 1, 3.65 * lab.scale, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(bStandBot.x, bStandBot.y + 1, 22, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Borosilicate glass mercury/water basin
      const isHg = state.fluidRho >= 10000;
      const fluidHex = isHg ? '#94a3b8' : '#06b6d4';
      const basinH = 1.55;
      const basinFillFrac = (poolSurfaceY - basinY) / basinH;
      lab.drawGlassBeaker(0, basinY, 7.2, basinH, basinFillFrac, fluidHex);

      // Retort stand post & brass clamp gripping the Torricelli barometer tube
      const clampH = 3.35;
      const clampX = clampH * Math.sin(tiltRad);
      const clampY = poolSurfaceY + clampH * Math.cos(tiltRad);
      const rPostX = -3.95;
      const rPostBot = lab.toScreen(rPostX, basinY);
      const rPostTop = lab.toScreen(rPostX, poolSurfaceY + 4.9);
      const rArmP = lab.toScreen(rPostX, clampY);
      const rGripP = lab.toScreen(clampX, clampY);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.beginPath();
      ctx.ellipse(rPostBot.x, rPostBot.y + 1, 20, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.metal;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(rPostBot.x, rPostBot.y);
      ctx.lineTo(rPostTop.x, rPostTop.y);
      ctx.stroke();
      ctx.fillStyle = c.metalDark;
      ctx.fillRect(rPostBot.x - 16, rPostBot.y - 6, 32, 6);
      // Horizontal clamp rod + brass bosshead
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rArmP.x, rArmP.y);
      ctx.lineTo(rGripP.x, rGripP.y);
      ctx.stroke();
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.4;
      ctx.fillRect(rArmP.x - 6, rArmP.y - 6, 12, 12);
      ctx.strokeRect(rArmP.x - 6, rArmP.y - 6, 12, 12);
      ctx.restore();

      // Analog barometer dial gauge mounted on a brass/steel stand on the right
      const baroX = 6.2;
      const baroY = 1.05;
      const bStandTop = lab.toScreen(baroX, baroY - 1.3);
      ctx.save();
      ctx.strokeStyle = c.metal;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bStandTop.x, bStandTop.y);
      ctx.lineTo(bStandBot.x, bStandBot.y);
      ctx.stroke();
      ctx.fillStyle = c.metalDark;
      ctx.fillRect(bStandBot.x - 18, bStandBot.y - 6, 36, 6);
      ctx.restore();

      lab.drawAnalogGauge(baroX, baroY, 1.35, P0 / 1000, 120, 'P_0', 'kPa', PALETTE.blue, false);

      // Atmospheric pressure force arrows pushing down perpendicular to open liquid surface
      lab.drawVector(-2.4, poolSurfaceY + 1.45, 0, -1.25, { color: PALETTE.blue, label: 'F_atm', width: 2.8 });
      lab.drawVector(2.4, poolSurfaceY + 1.45, 0, -1.25, { color: PALETTE.blue, width: 2.8 });

      // Tilted glass barometer tube pivoted at (0, poolSurfaceY)
      const piv = lab.toScreen(0, poolSurfaceY);
      const tubeW = 0.60 * lab.scale;
      const tubeLenPx = tubeLenM * mToW * lab.scale;
      const colLenPx = colLenM * mToW * lab.scale;
      const subPx = 0.72 * lab.scale;

      ctx.save();
      ctx.translate(piv.x, piv.y);
      ctx.rotate(tiltRad);

      // Vacuum interior of tube
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.80)' : 'rgba(241, 245, 249, 0.88)';
      ctx.beginPath();
      ctx.roundRect(-tubeW / 2, -tubeLenPx, tubeW, tubeLenPx + subPx, [12, 12, 0, 0]);
      ctx.fill();

      const inset = Math.min(2.5, tubeW * 0.1);
      const left = -tubeW / 2 + inset;
      const right = -left;
      const slope = Math.tan(tiltRad);
      const meniscusY = x => -colLenPx - x * slope;
      const liquidFill = ctx.createLinearGradient(left, 0, right, 0);
      const shades = isHg ? ['#475569', '#e2e8f0', '#64748b'] : ['#0284c7', '#7dd3fc', '#0369a1'];
      shades.forEach((shade, i) => liquidFill.addColorStop(i / 2, shade));
      ctx.fillStyle = liquidFill;
      ctx.beginPath();
      ctx.moveTo(left, meniscusY(left));
      ctx.lineTo(right, meniscusY(right));
      ctx.lineTo(right, subPx);
      ctx.lineTo(left, subPx);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(left, meniscusY(left));
      ctx.lineTo(right, meniscusY(right));
      ctx.stroke();

      // Mark tenths of a metre for mercury and whole metres for water.
      const tickStep = isHg ? 0.10 : 1;
      ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.58)' : 'rgba(15, 23, 42, 0.52)';
      ctx.lineWidth = 1.1;
      for (let i = 1; i * tickStep < tubeLenM; i++) {
        const ty = -i * tickStep * mToW * lab.scale;
        ctx.beginPath();
        ctx.moveTo(tubeW / 2 - 2, ty);
        ctx.lineTo(tubeW / 2 - Math.min(tubeW * 0.5, i % 2 === 0 ? 10 : 6), ty);
        ctx.stroke();
      }

      // Vertical borosilicate glass specular glare strip
      const glare = ctx.createLinearGradient(-tubeW / 2 + 3, 0, -tubeW / 2 + 10, 0);
      glare.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
      glare.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glare;
      ctx.fillRect(-tubeW / 2 + 3, -tubeLenPx + 8, 7, tubeLenPx + subPx - 12);

      // Glass tube outline
      ctx.strokeStyle = c.glassStroke;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-tubeW / 2, -tubeLenPx, tubeW, tubeLenPx + subPx, [12, 12, 0, 0]);
      ctx.stroke();
      ctx.restore();

      // Direct drag handle on tube top tip to adjust tiltDeg directly on canvas
      const tubeTipX = tubeLenM * mToW * Math.sin(tiltRad);
      const tubeTipY = poolSurfaceY + tubeLenM * mToW * Math.cos(tiltRad);
      lab.registerHandle('tube_tilt', tubeTipX, tubeTipY, (wx, wy) => {
        const dx = wx;
        const dy = wy - poolSurfaceY;
        const ang = Math.atan2(dx, dy) * 180 / Math.PI;
        state.tiltDeg = clamp(Math.round(ang / 5) * 5, 0, 45);
        if (state.syncUI) state.syncUI();
      }, { radius: 18, color: PALETTE.emerald, hint: 'Boru Eğimi' });

      // Vertical height measurement line h (stays constant regardless of tilt!)
      const hWorld = hMeters * mToW;
      const hTopY = poolSurfaceY + hWorld;
      const rulerX = -4.6;
      const rTop = lab.toScreen(rulerX, hTopY);
      const rBot = lab.toScreen(rulerX, poolSurfaceY);
      const tipX = colLenM * mToW * Math.sin(tiltRad);
      const tipP = lab.toScreen(tipX, hTopY);

      ctx.save();
      // Horizontal projection from liquid meniscus to vertical ruler
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(tipP.x, tipP.y);
      ctx.lineTo(rTop.x, rTop.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Vertical height bracket
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(rBot.x, rBot.y);
      ctx.lineTo(rTop.x, rTop.y);
      ctx.moveTo(rTop.x - 7, rTop.y);
      ctx.lineTo(rTop.x + 7, rTop.y);
      ctx.moveTo(rBot.x - 7, rBot.y);
      ctx.lineTo(rBot.x + 7, rBot.y);
      ctx.stroke();
      ctx.restore();

      const hLabel = isHg ? `${fmt(hMeters * 100, 1)} cm` : `${fmt(hMeters, 2)} m`;
      lab.queueLabel(`h = ${hLabel}`, rulerX - 0.15, (poolSurfaceY + hTopY) * 0.5, { color: PALETTE.emerald });
      lab.queueLabel(isHg ? 'Cıva · 10 cm/çentik' : 'Su · 1 m/çentik', 5.9, 4.25,
        { color: c.text, plain: true });

      if (colLenM < tubeLenM - 0.04) {
        const vacX = (tubeLenM - 0.12) * mToW * Math.sin(tiltRad);
        const vacY = poolSurfaceY + (tubeLenM - 0.12) * mToW * Math.cos(tiltRad);
        lab.queueLabel('Torricelli Boşluğu', vacX + 2.3, vacY, { color: c.textMuted });
      }
      if (state.tiltDeg > 2) {
        lab.drawAngleArc(0, poolSurfaceY, 1.8, Math.PI / 2 - tiltRad, Math.PI / 2, 'θ', PALETTE.amber);
      }
    },
    measure(state) {
      const { pressure: P0, height: hMeters, length, tubeLength } = barometerTube(state);
      const isHg = state.fluidRho >= 10000;
      const displayLength = value => isHg ? fmt(value * 100, 1) : fmt(value, 2);
      const lengthUnit = isHg ? 'cm' : 'm';
      return {
        metrics: [
          { label: 'Açık Hava Basıncı', value: fmt(P0 / 1000, 2), unit: 'kPa' },
          { label: 'Dikey Yükseklik', value: displayLength(hMeters), unit: lengthUnit },
          { label: 'Boru İçi Sıvı Uzunluğu', value: displayLength(length), unit: lengthUnit },
          { label: 'Boru Uzunluğu', value: displayLength(tubeLength), unit: lengthUnit }
        ],
        headers: ['z (m)', 'P₀ (kPa)', 'θ (°)', 'h_dikey (cm)', 'L_boru (cm)'],
        row: [fmt(state.altitude, 0), fmt(P0 / 1000, 2), fmt(state.tiltDeg, 0), fmt(hMeters * 100, 1), fmt(length * 100, 1)],
        plot: {
          title: 'Açık Hava Basıncı – Rakım',
          xLabel: 'Rakım (m)',
          yLabel: 'Basınç (kPa)',
          xMin: 0,
          xMax: 5000,
          yMin: 50,
          yMax: 105,
          color: PALETTE.blue,
          curveFn: (altitude) => barometerColumn({ ...state, altitude }).pressure / 1000,
          point: { x: state.altitude, y: P0 / 1000 }
        }
      };
    }
  },

  /* =========================================================================
   * 4. FİZ.9.3.5 — Arşimet Kaldırma Kuvveti, Dinamometre ve Taşma Kabı
   * ========================================================================= */
  {
    code: 'FİZ.9.3.5',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    supports3D: true,
    title: 'Arşimet Kaldırma Kuvveti',
    skill: 'FBAB7 • Deney Yapma',
    outcome: 'Kaldırma kuvvetinin batan hacim ve sıvı özkütlesine bağlı olduğunu ve taşan sıvının ağırlığına eşit olduğunu doğrular.',
    context: 'Bir cismin sıvıda yüzme, askıda kalma ve batma durumlarını özkütle karşılaştırmasıyla incelemek ve dinamometre gerilmesinin daldırma oranıyla nasıl değiştiğini gözlemlemek.',
    steps: [
      'Tahmin Et: Su yüzeyinde yüzen bir bloğa etki eden kaldırma kuvveti ağırlığından büyük müdür, yoksa eşit midir?',
      'Gözle: Cisim özkütlesini sıvıdan küçük, eşit ve büyük değerlere ayarla; daldırma oranını ve dinamometre/yay okumalarını karşılaştır.',
      'Açıkla: Yüzme, askıda kalma ve batma durumlarının her birinde kaldırma kuvveti, ağırlık ve yer değiştiren sıvı ağırlığı ilişkisini açıkla.'
    ],
    misconception: 'Yüzen bir cisme etki eden kaldırma kuvvetinin ağırlığından büyük olduğu sanılır; oysa yüzen ve askıda kalan cisimlerde dengeden dolayı kaldırma kuvveti ağırlığa eşittir.',
    boundary: 'Akışkan durgun, cisim homojendir. Her ayarda taşma kabı başlangıç seviyesinden yeniden değerlendirilir. Tablodaki veriler denge durumuna aittir.',
    legend: [
      { color: PALETTE.orange, label: 'Ağırlık (G)' },
      { color: PALETTE.cyan, label: 'Kaldırma Kuvveti' },
      { color: PALETTE.emerald, label: 'Dinamometre (T)' }
    ],
    controls: [
      { id: 'volL', label: 'Cisim Hacmi', min: 0.5, max: 4.0, step: 0.5, default: 2.0, unit: 'L' },
      { id: 'rhoObj', label: 'Cisim Özkütlesi', min: 300, max: 3200, step: 100, default: 1600, unit: 'kg/m³' },
      { id: 'rhoFluid', label: 'Sıvı Özkütlesi', min: 600, max: 2000, step: 100, default: 1000, unit: 'kg/m³' },
      { id: 'immersion', label: 'Daldırma Oranı', min: 0, max: 100, step: 5, default: 100, unit: '%', visibleWhen: (st) => st.suspendMode === 'dynamo' },
      {
        id: 'suspendMode',
        label: 'Deney Düzeni',
        type: 'select',
        default: 'free',
        options: [
          { value: 'free', label: 'Serbest' },
          { value: 'dynamo', label: 'Dinamometreye Asılı' }
        ]
      }
    ],
    presets: [
      { label: 'Yüzme (Tahta)', values: { volL: 2.0, rhoObj: 600, rhoFluid: 1000, immersion: 100, suspendMode: 'free' } },
      { label: 'Askıda Kalma', values: { volL: 2.0, rhoObj: 1000, rhoFluid: 1000, immersion: 100, suspendMode: 'free' } },
      { label: 'Batma (Taş)', values: { volL: 2.0, rhoObj: 2200, rhoFluid: 1000, immersion: 100, suspendMode: 'free' } },
      { label: 'Dinamometre', values: { volL: 2.0, rhoObj: 1800, rhoFluid: 1000, immersion: 75, suspendMode: 'dynamo' } },
      { label: 'Alüminyum Blok', values: { volL: 2.0, rhoObj: 2700, rhoFluid: 1000, immersion: 100, suspendMode: 'dynamo' } },
      { label: 'Gliserin (1260)', values: { volL: 2.0, rhoObj: 1260, rhoFluid: 1260, immersion: 100, suspendMode: 'free' } }
    ],
    probe: {
      question: 'Ağırlığı 20 N olan bir tahta blok su yüzeyinde dengede yüzmektedir. Suyun bloğa uyguladığı kaldırma kuvveti kaç N’dur?',
      options: ['0 N', '10 N', '20 N', '20 N’dan büyüktür'],
      correct: 2,
      explanation: 'Yüzen bir cisim düşey doğrultuda dengede olduğundan yukarı yönlü kaldırma kuvveti, aşağı yönlü ağırlık kuvvetine büyüklükçe tam eşittir (20 N).'
    },
    init(state) {
      state.settleU = 1;
      state.dripTimer = 0;
      state.finished = true;
      const maxF = state.rhoObj < state.rhoFluid ? state.rhoObj / state.rhoFluid : 1.0;
      state._lastDisplaced = state.volL * (state.suspendMode === 'dynamo' ? Math.min((state.immersion || 0) / 100, maxF) : maxF);
    },
    onControlChange(state, reason, playing) {
      const maxF = state.rhoObj < state.rhoFluid ? state.rhoObj / state.rhoFluid : 1.0;
      const curDisplaced = state.volL * (state.suspendMode === 'dynamo' ? Math.min((state.immersion || 0) / 100, maxF) : maxF);
      if (state.suspendMode === 'dynamo') {
        state.settleU = 1;
        state.dripTimer = curDisplaced > (state._lastDisplaced ?? 0) + 1e-4 ? 0.65 : 0;
        state.finished = state.dripTimer <= 0;
      } else {
        const animate = playing || reason === 'replay';
        state.settleU = animate ? 0 : 1;
        state.dripTimer = 0;
        state.finished = !animate;
      }
      state._lastDisplaced = curDisplaced;
    },
    update(state, dt) {
      if (state.dripTimer > 0) {
        state.dripTimer = Math.max(0, state.dripTimer - dt);
      }
      if (!state.finished) {
        if (state.suspendMode === 'free') {
          state.settleU = Math.min(1, (state.settleU || 0) + dt * 1.15);
        } else {
          state.settleU = 1;
        }
        if (state.settleU >= 1 && !(state.dripTimer > 0)) state.finished = true;
      }
    },
    render2D(lab, state) {
      lab.setView(0.4, 0.3, 18);
      const ctx = lab.ctx;
      const c = lab.colors;

      const Vm3 = state.volL * 0.001;
      const G = Vm3 * state.rhoObj * CONST.g;

      let subFrac = 0;
      let regime = '';
      if (state.suspendMode === 'free') {
        if (state.rhoObj < state.rhoFluid) {
          subFrac = state.rhoObj / state.rhoFluid;
          regime = 'YÜZME DURUMU';
        } else if (state.rhoObj === state.rhoFluid) {
          subFrac = 1.0;
          regime = 'ASKIDA KALMA';
        } else {
          subFrac = 1.0;
          regime = 'BATMA DURUMU';
        }
      } else {
        const reqFrac = state.immersion / 100;
        const maxFloatFrac = state.rhoObj < state.rhoFluid ? state.rhoObj / state.rhoFluid : 1.0;
        subFrac = Math.min(reqFrac, maxFloatFrac);
        regime = reqFrac > maxFloatFrac ? 'YÜZME (İp Gevşek)' : 'DİNAMOMETRE DENGESİ';
      }

      const equilibriumBuoyancy = Vm3 * subFrac * state.rhoFluid * CONST.g;
      const T = state.suspendMode === 'dynamo' ? Math.max(0, G - equilibriumBuoyancy) : 0;

      const groundY = -3.4;
      lab.drawLabBench(groundY, -8.5, 8.5, { thickness: 0.44, ticks: true });

      // Main borosilicate overflow beaker (x: -4.8 to 0.8, y: -3.4 to 1.4)
      const tankL = -4.8;
      const tankR = 0.8;
      const tankTop = 1.4;
      const waterY = 0.65;
      const tankCX = (tankL + tankR) * 0.5;
      const tankW = tankR - tankL;
      const tankH = tankTop - groundY;
      const fluidHex = state.rhoFluid >= 1500 ? '#8b5cf6' : state.rhoFluid <= 800 ? '#eab308' : '#06b6d4';

      // Soft contact shadows under main tank & catch beaker on oak bench
      const tankSh = lab.toScreen(tankCX, groundY);
      const bkSh = lab.toScreen(3.7, groundY);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.ellipse(tankSh.x, tankSh.y + 1, (tankW * 0.52) * lab.scale, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(bkSh.x, bkSh.y + 1, 1.45 * lab.scale, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      lab.drawGlassBeaker(tankCX, groundY, tankW, tankH, (waterY - groundY) / tankH, fluidHex, { label: 'Taşma Kabı' });

      // Object block geometry (with smooth damped settling from water surface in free mode)
      const bSize = clamp(1.1 + Math.cbrt(state.volL) * 0.55, 1.3, 2.1);
      const u = clamp(state.settleU ?? 1, 0, 1);
      let objCenterY;
      if (state.suspendMode === 'free') {
        let targetY;
        if (state.rhoObj < state.rhoFluid) {
          targetY = waterY - (subFrac - 0.5) * bSize;
        } else if (state.rhoObj === state.rhoFluid) {
          targetY = -1.25;
        } else {
          targetY = groundY + bSize * 0.5 + 0.04;
        }
        const startY = waterY + bSize * 0.51;
        const ease = 1 - Math.pow(1 - u, 3);
        objCenterY = lerp(startY, targetY, ease);
      } else {
        objCenterY = waterY + bSize * 0.5 - subFrac * bSize;
      }

      const curSubFrac = state.suspendMode === 'free'
        ? clamp((waterY - (objCenterY - bSize * 0.5)) / bSize, 0, 1)
        : subFrac;
      const curVSub = Vm3 * curSubFrac;
      const curFk = curVSub * state.rhoFluid * CONST.g;
      const Nfloor = state.suspendMode === 'free' && u >= 1 && state.rhoObj > state.rhoFluid
        ? Math.max(0, G - curFk)
        : 0;
      const overflowH = clamp((curVSub / 0.004) * 2.2, 0, 2.2);
      const isDripping = overflowH > 0.05 && (state.suspendMode === 'free' ? (u > 0 && u < 0.99) : (state.dripTimer || 0) > 0);

      // Glass overflow spout emerging cleanly from right wall at waterY
      const sp1 = lab.toScreen(tankR, waterY + 0.08);
      const sp2 = lab.toScreen(tankR + 1.6, waterY - 0.48);
      ctx.save();
      if (isDripping) {
        ctx.strokeStyle = `${fluidHex}bb`;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sp1.x, sp1.y - 4);
        ctx.lineTo(sp2.x, sp2.y - 4);
        ctx.stroke();
      }
      ctx.strokeStyle = lab.isDark ? 'rgba(226,232,240,0.78)' : 'rgba(51,65,85,0.72)';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sp1.x, sp1.y);
      ctx.lineTo(sp2.x, sp2.y);
      ctx.moveTo(sp1.x, sp1.y - 10);
      ctx.lineTo(sp2.x + 2, sp2.y - 9);
      ctx.stroke();

      // Continuous parabolic displaced water stream pouring cleanly into catch beaker while overflowing
      if (isDripping) {
        const dropTop = lab.toScreen(tankR + 1.55, waterY - 0.48);
        const dropBot = lab.toScreen(3.15, groundY + overflowH);
        ctx.strokeStyle = `${fluidHex}cc`;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(dropTop.x, dropTop.y);
        ctx.quadraticCurveTo(dropBot.x, dropTop.y + 12, dropBot.x, dropBot.y);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(dropTop.x - 1, dropTop.y + 2);
        ctx.quadraticCurveTo(dropBot.x - 1, dropTop.y + 12, dropBot.x - 1, dropBot.y - 2);
        ctx.stroke();
      }
      ctx.restore();

      // Right-hand graduated borosilicate catch beaker (x: 2.3 to 5.1)
      const bkCX = 3.7;
      const bkW = 2.8;
      const bkH = 2.6;
      lab.drawGlassBeaker(bkCX, groundY, bkW, bkH, clamp(overflowH / bkH, 0, 0.92), fluidHex, { label: 'Ölçekli Kap' });

      lab.queueLabel(`Taşan: ${fmt(curVSub * 1000, 2)} L`, 3.7, -0.25, { color: PALETTE.cyan });
      lab.queueLabel(`Taşan Ağırlık: ${fmt(curFk, 1)} N`, 3.7, -1.05, { color: PALETTE.cyan });

      // Realistic tubular spring-scale dynamometer housing with visible calibrated spring & needle
      if (state.suspendMode === 'dynamo') {
        const ceilY = 4.85;
        // Laboratory retort stand vertical post & horizontal crossbar with contact shadow
        const postBot = lab.toScreen(-5.8, groundY);
        const postTop = lab.toScreen(-5.8, ceilY + 0.15);
        const armEnd = lab.toScreen(tankCX + 0.8, ceilY + 0.15);
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
        ctx.beginPath();
        ctx.ellipse(postBot.x, postBot.y + 1, 24, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = c.metal;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(postBot.x, postBot.y);
        ctx.lineTo(postTop.x, postTop.y);
        ctx.lineTo(armEnd.x, armEnd.y);
        ctx.stroke();
        ctx.fillStyle = c.metalDark;
        ctx.fillRect(postBot.x - 20, postBot.y - 6, 40, 6);
        // Brass bosshead clamp at top corner
        ctx.fillStyle = '#d97706';
        ctx.fillRect(postTop.x - 6, postTop.y - 6, 12, 12);
        ctx.restore();

        const dynTop = ceilY + 0.05;
        const dynBot = 3.10;
        const pDynT = lab.toScreen(tankCX, dynTop);
        const pDynB = lab.toScreen(tankCX, dynBot);
        const dynW = 0.92 * lab.scale;
        const dynH = pDynB.y - pDynT.y;

        ctx.save();
        // Tubular anodized metallic dynamometer body
        const bodyGrad = ctx.createLinearGradient(pDynT.x - dynW / 2, 0, pDynT.x + dynW / 2, 0);
        bodyGrad.addColorStop(0, '#334155');
        bodyGrad.addColorStop(0.32, '#94a3b8');
        bodyGrad.addColorStop(0.55, '#cbd5e1');
        bodyGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = bodyGrad;
        ctx.strokeStyle = c.metalDark;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(pDynT.x - dynW / 2, pDynT.y, dynW, dynH, 8);
        ctx.fill();
        ctx.stroke();

        // Brass top & bottom end-caps
        ctx.fillStyle = '#d97706';
        ctx.fillRect(pDynT.x - dynW / 2 + 2, pDynT.y, dynW - 4, 8);
        ctx.fillRect(pDynT.x - dynW / 2 + 2, pDynB.y - 8, dynW - 4, 8);

        // Recessed calibrated scale window
        const winW = dynW * 0.52;
        const winH = dynH - 22;
        const winY = pDynT.y + 11;
        ctx.fillStyle = lab.isDark ? '#0f172a' : '#f8fafc';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(pDynT.x - winW / 2, winY, winW, winH, 3);
        ctx.fill();
        ctx.stroke();

        // Scale graduation ticks inside window
        ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.55)' : 'rgba(15, 23, 42, 0.55)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 8; i++) {
          const ty = winY + 5 + ((winH - 10) * i) / 8;
          ctx.beginPath();
          ctx.moveTo(pDynT.x + winW / 2 - 2, ty);
          ctx.lineTo(pDynT.x + winW / 2 - (i % 2 === 0 ? 8 : 5), ty);
          ctx.stroke();
        }

        // Visible internal calibrated spring & moving red pointer proportional to tension T
        const maxScaleN = Math.max(100, G * 1.1);
        const tFrac = clamp(T / maxScaleN, 0.06, 0.92);
        const ptrY = winY + 6 + (winH - 12) * tFrac;
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pDynT.x - 2, winY + 2);
        const nCoils = 7;
        for (let k = 1; k <= nCoils; k++) {
          const sy = lerp(winY + 4, ptrY - 2, k / nCoils);
          ctx.lineTo(pDynT.x - 2 + (k % 2 === 0 ? 4 : -4), sy);
        }
        ctx.lineTo(pDynT.x - 2, ptrY);
        ctx.stroke();

        // Red horizontal pointer marker bar
        ctx.fillStyle = PALETTE.red;
        ctx.fillRect(pDynT.x - winW / 2 + 2, ptrY - 2, winW - 4, 4);
        ctx.restore();

        // Suspension spring/rod from dynamometer hook down to object block
        lab.drawSpring(tankCX, dynBot, tankCX, objCenterY + bSize * 0.5, 7, 0.22, PALETTE.emerald);
        lab.queueLabel(`Dinamometre: ${fmt(T, 1)} N`, tankCX - 1.35, (dynTop + dynBot) * 0.5, { color: PALETTE.emerald });
      }

      // Draw object block
      const objColor = state.rhoObj < state.rhoFluid ? '#d97706' : state.rhoObj === state.rhoFluid ? '#6366f1' : '#475569';
      lab.drawBlock(tankCX, objCenterY, bSize, bSize, { color: objColor });
      lab.queueLabel(`ρ = ${state.rhoObj} kg/m³`, tankCX - bSize * 0.66, objCenterY + bSize * 0.56,
        { color: c.text, plain: true });
      const fScale = 0.025;
      lab.drawVector(tankCX - bSize * 0.36, objCenterY, 0, -G * fScale, { color: PALETTE.orange, label: 'G', width: 3.0 });
      if (curFk > 0.1) {
        lab.drawVector(tankCX + bSize * 0.36, objCenterY, 0, curFk * fScale, { color: PALETTE.cyan, label: 'F_k', width: 3.0 });
      }
      if (T > 0.1) {
        lab.drawVector(tankCX, objCenterY + bSize * 0.5, 0, T * fScale, { color: PALETTE.emerald, label: 'T', width: 2.8 });
      }
      if (Nfloor > 0.1) {
        lab.drawVector(tankCX - bSize * 0.52, groundY, 0, Nfloor * fScale, { color: PALETTE.slate, label: 'N', width: 2.6 });
      }

      // Direct drag handle on the object block to submerge into fluid or lift out directly on canvas
      lab.registerHandle('submerged_block', tankCX, objCenterY, (wx, wy) => {
        const topY = waterY + bSize * 0.5 + 0.35;
        const botY = waterY - bSize * 0.5;
        const frac = clamp((topY - wy) / (topY - botY), 0, 1);
        const prevImm = state.immersion;
        state.immersion = Math.round(frac * 20) * 5;
        if (state.suspendMode === 'free' && state.immersion < 100) {
          state.suspendMode = 'dynamo';
        }
        if (state.suspendMode === 'dynamo' && state.immersion > prevImm) {
          state.dripTimer = 0.65;
          state.finished = false;
        }
        if (state.syncUI) state.syncUI();
      }, { radius: 22, color: PALETTE.cyan, hint: 'Daldır / Çıkar' });

      lab.queueLabel(u < 1 && state.suspendMode === 'free' ? 'Dengeye geçiş' : regime, tankCX, 3.85, { color: PALETTE.indigo });
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([2.7, 3.4, 7.1], [0, 1.55, 0]);
      addBench(vp, 6.6, 2.65, 0);
      const frame = pbrMat(vp, 'darkSteel');
      const steel = pbrMat(vp, 'steel');
      const brass = pbrMat(vp, 'brass');
      const glass = customMat(vp, { color: 0x8bb9cd, transparent: true, opacity: 0.13, roughness: 0.13, depthWrite: false });
      const liquid = customMat(vp, { color: 0x0ea5e9, transparent: true, opacity: 0.47, roughness: 0.08, depthWrite: false });
      const meniscus = customMat(vp, { color: 0x69d6eb, transparent: true, opacity: 0.6, roughness: 0.06, depthWrite: false });
      const box = (material, size, position, parent = vp.simRoot) => {
        const m = new THREE.Mesh(vp.track(new THREE.BoxGeometry(...size)), material);
        m.position.set(...position);
        m.castShadow = !material.transparent;
        m.receiveShadow = true;
        parent.add(m);
        return m;
      };

      const tankX = -1.08;
      const tankW = 2.85;
      const tankD = 1.62;
      const waterTop = 1.6;
      const tankFloor = 0.19;
      const tankTop = 1.92;
      box(frame, [3.06, 0.16, 1.82], [tankX, 0.09, 0]);
      box(glass, [tankW, 0.04, tankD], [tankX, tankFloor - 0.02, 0]);
      for (const z of [-tankD / 2, tankD / 2]) {
        box(glass, [tankW, tankTop - tankFloor, 0.035], [tankX, (tankTop + tankFloor) / 2, z]);
        box(steel, [tankW + 0.07, 0.045, 0.06], [tankX, tankTop, z]);
        for (const x of [tankX - tankW / 2, tankX + tankW / 2]) {
          box(frame, [0.06, tankTop - 0.12, 0.06], [x, (tankTop + 0.12) / 2, z]);
        }
      }
      for (const x of [tankX - tankW / 2, tankX + tankW / 2]) {
        box(glass, [0.035, tankTop - tankFloor, tankD], [x, (tankTop + tankFloor) / 2, 0]);
        box(steel, [0.06, 0.045, tankD], [x, tankTop, 0]);
      }
      const water = box(liquid, [tankW - 0.065, waterTop - tankFloor, tankD - 0.065], [tankX, (waterTop + tankFloor) / 2, 0]);
      water.renderOrder = 1;
      const surface = box(meniscus, [tankW - 0.068, 0.012, tankD - 0.068], [tankX, waterTop, 0]);
      surface.renderOrder = 2;

      const cupX = 1.72;
      const cupY = 0.08;
      const cup = addBeakerWithFluid(vp, vp.simRoot, cupX, cupY, 0, 0.46, 1.34, 0x0ea5e9);
      box(frame, [1.10, 0.08, 1.12], [cupX, cupY / 2, 0]);
      const spoutStart = tankX + tankW / 2;
      const spout = box(steel, [1.28, 0.045, 0.25], [(spoutStart + cupX) / 2 - 0.04, waterTop - 0.10, 0]);
      spout.rotation.z = -0.14;
      for (const z of [-0.125, 0.125]) {
        const edge = box(steel, [1.28, 0.075, 0.028], [spout.position.x, spout.position.y + 0.045, z]);
        edge.rotation.z = spout.rotation.z;
      }
      const drip = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.025, 0.025, 1, 10)), meniscus);
      vp.simRoot.add(drip);

      const blockMat = pbrMat(vp, 'steel', 0x64748b);
      const block = box(blockMat, [1, 1, 1], [tankX, waterTop + 0.4, 0]);
      vp.registerDragHandle3D?.(block, {
        id: 'blockDrag',
        controlId: 'immersion',
        label: 'Daldırma Oranı',
        unit: '%',
        axis: 'y',
        min: 0,
        max: 100,
        step: 5,
        onDrag: (_pt, _vp, proj, startVal) => clamp(Math.round((startVal - proj * 85) / 5) * 5, 0, 100)
      });
      const badge = box(brass, [0.28, 0.10, 0.014], [0, 0, 0.507], block);
      badge.castShadow = false;
      const rack = new THREE.Group();
      vp.simRoot.add(rack);
      box(frame, [0.40, 0.08, 0.65], [tankX - 1.63, 0.04, -0.68], rack);
      box(steel, [0.06, 3.65, 0.06], [tankX - 1.63, 1.86, -0.68], rack);
      box(steel, [1.63, 0.06, 0.06], [tankX - 0.815, 3.62, -0.68], rack);
      box(steel, [0.06, 0.06, 0.71], [tankX, 3.62, -0.325], rack);
      const housing = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.6, 20, 1, true)), glass);
      housing.position.set(tankX, 3.27, 0);
      rack.add(housing);
      box(brass, [0.23, 0.055, 0.23], [tankX, 3.58, 0], rack);
      const spring = makeHelixSpring(vp, 9, 0.071, 0.012, 0xfbbf24);
      rack.add(spring);
      const cord = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.022, 0.022, 1, 10)), frame);
      rack.add(cord);
      const display = addInstrumentDisplay(vp, vp.simRoot, [1.55, 2.70, -0.38], 2.15, 0.82);
      return {
        tankX, tankFloor, waterTop, cup, cupX, cupY, water, surface, block, blockMat, rack, spring, cord, drip, display,
        arrowG: vp.makeArrow3D(0xf97316, 0.04),
        arrowFk: vp.makeArrow3D(0x06b6d4, 0.04),
        arrowT: vp.makeArrow3D(0x10b981, 0.036),
        arrowN: vp.makeArrow3D(0xa78bfa, 0.036)
      };
    },
    update3D(vp, ctx, state) {
      if (!ctx?.block) return;
      const volume = state.volL * 0.001;
      const weight = volume * state.rhoObj * CONST.g;
      const floatingFraction = Math.min(1, state.rhoObj / state.rhoFluid);
      const suspended = state.suspendMode === 'dynamo';
      const targetFraction = suspended ? Math.min(state.immersion / 100, floatingFraction) : floatingFraction;
      const side = Math.cbrt(state.volL / 2) * 0.84;
      const { tankX, tankFloor, waterTop } = ctx;
      const sinks = state.rhoObj > state.rhoFluid;
      let targetY = waterTop + (0.5 - targetFraction) * side;
      if (!suspended && sinks) targetY = tankFloor + side * 0.5;
      if (!suspended && state.rhoObj === state.rhoFluid) targetY = (waterTop + tankFloor) / 2;
      const u = clamp(state.settleU ?? 1, 0, 1);
      const cy = suspended ? targetY : lerp(waterTop + side * 0.51, targetY, 1 - (1 - u) ** 3);
      const subFraction = clamp((waterTop - (cy - side / 2)) / side, 0, 1);
      const displaced = state.volL * subFraction;
      const buoyancy = displaced * 0.001 * state.rhoFluid * CONST.g;
      const tension = suspended ? Math.max(0, weight - buoyancy) : 0;
      const normal = !suspended && sinks && cy - side / 2 <= tankFloor + 0.005 ? Math.max(0, weight - buoyancy) : 0;
      const fluidColor = state.rhoFluid >= 1500 ? 0x6366f1 : state.rhoFluid <= 800 ? 0xeab308 : 0x0ea5e9;
      ctx.water.material.color.setHex(fluidColor);
      ctx.surface.material.color.setHex(fluidColor);
      ctx.cup.fluidMat.color.setHex(fluidColor);
      ctx.cup.fluid.visible = displaced > 0.005;
      const receivedHeight = displaced / 4 * 1.16;
      ctx.cup.fluid.position.y = ctx.cupY + 0.07 + receivedHeight * 0.5;
      ctx.cup.fluid.scale.y = Math.max(0.001, receivedHeight);
      const overflow = (suspended ? (state.dripTimer || 0) > 0 : (u > 0 && u < 0.99)) && displaced > 0.01;
      ctx.drip.visible = overflow;
      if (overflow) orientCylinderSegment(vp.THREE, ctx.drip, ctx.cupX - 0.10, waterTop - 0.20, 0, ctx.cupX - 0.10, ctx.cupY + 0.07 + receivedHeight, 0);
      ctx.block.scale.setScalar(side);
      ctx.block.position.set(tankX, cy, 0);
      ctx.blockMat.color.setHex(state.rhoObj < 900 ? 0xb87429 : state.rhoObj <= 1200 ? 0x438d80 : 0x566377);
      ctx.rack.visible = suspended;
      if (suspended) {
        const springLength = 0.31 + clamp(tension / 130, 0, 1) * 0.24;
        const springEnd = 3.53 - springLength;
        ctx.spring.position.set(tankX, 3.53 - springLength / 2, 0);
        ctx.spring.scale.y = springLength;
        ctx.cord.visible = tension > 0.01;
        if (ctx.cord.visible) orientCylinderSegment(vp.THREE, ctx.cord, tankX, springEnd, 0, tankX, cy + side / 2, 0);
      }
      const scaled = force => force * 0.013;
      const vectors = vp.showVectors !== false;
      ctx.arrowG.set([tankX - side * 0.21, cy, 0.86], [0, vectors ? -scaled(weight) : 0, 0]);
      ctx.arrowFk.set([tankX + side * 0.10, cy, 0.86], [0, vectors ? scaled(buoyancy) : 0, 0]);
      ctx.arrowT.set([tankX + side * 0.42, cy, 0.86], [0, vectors ? scaled(tension) : 0, 0]);
      ctx.arrowN.set([tankX + side * 0.42, cy, 0.86], [0, vectors ? scaled(normal) : 0, 0]);
      const reading = `${fmt(displaced, 2)} L   ·   ${fmt(buoyancy, 1)} N`;
      const support = suspended ? `Dinamometre  ${fmt(tension, 1)} N` : sinks ? `Taban tepkisi  ${fmt(normal, 1)} N` : 'Serbest cisim';
      ctx.display.paint(`${reading}|${support}`, g => {
        g.textAlign = 'center';
        g.fillStyle = '#a5e8f7';
        g.font = '600 31px system-ui';
        g.fillText('Taşan hacim ve kaldırma', 256, 48);
        g.fillStyle = '#f4f8ff';
        g.font = '600 40px system-ui';
        g.fillText(reading, 256, 107);
        g.fillStyle = '#b5c5db';
        g.font = '500 30px system-ui';
        g.fillText(support, 256, 160);
      });
    },
    render3D(vp, ctx, state) {
      return this.update3D(vp, ctx, state);
    },
    measure(state) {
      const Vm3 = state.volL * 0.001;
      const G = Vm3 * state.rhoObj * CONST.g;
      const maxFloatFrac = state.rhoObj < state.rhoFluid ? state.rhoObj / state.rhoFluid : 1.0;
      const subFrac = state.suspendMode === 'free'
        ? maxFloatFrac
        : Math.min(state.immersion / 100, maxFloatFrac);
      const vSub = Vm3 * subFrac;
      const Fk = vSub * state.rhoFluid * CONST.g;
      const T = state.suspendMode === 'dynamo' ? Math.max(0, G - Fk) : 0;
      const Nfloor = state.suspendMode === 'free' && state.rhoObj > state.rhoFluid ? Math.max(0, G - Fk) : 0;
      const thirdMetric = state.suspendMode === 'dynamo'
        ? { label: 'Dinamometre', value: fmt(T, 2), unit: 'N' }
        : { label: 'Taban Tepkisi', value: fmt(Nfloor, 2), unit: 'N' };

      return {
        metrics: [
          { label: 'Kaldırma Kuvveti', value: fmt(Fk, 2), unit: 'N' },
          { label: 'Ağırlık', value: fmt(G, 2), unit: 'N' },
          thirdMetric,
          { label: 'Batan Hacim', value: fmt(vSub * 1000, 2), unit: 'L' }
        ],
        headers: ['V (L)', 'd_cisim (kg/m³)', 'd_sıvı (kg/m³)', 'V_batan (L)', 'G (N)', 'F_k (N)',
          state.suspendMode === 'dynamo' ? 'Dinamometre (N)' : 'Taban tepkisi (N)'],
        row: [fmt(state.volL, 1), fmt(state.rhoObj, 0), fmt(state.rhoFluid, 0), fmt(vSub * 1000, 2),
          fmt(G, 2), fmt(Fk, 2), thirdMetric.value],
        plot: {
          title: 'Kaldırma Kuvveti – Özkütle',
          xLabel: 'Sıvı Özkütlesi (kg/m³)',
          yLabel: 'Kaldırma kuvveti (N)',
          xMin: 600,
          xMax: 2000,
          yMin: 0,
          yMax: Math.ceil(Math.max(G, Vm3 * 2000 * CONST.g) * 1.15),
          color: PALETTE.cyan,
          curveFn: (dS) => {
            const mf = state.rhoObj < dS ? state.rhoObj / dS : 1.0;
            const sf = state.suspendMode === 'free' ? mf : Math.min(state.immersion / 100, mf);
            return Vm3 * sf * dS * CONST.g;
          },
          primaryLabel: 'Kaldırma kuvveti',
          secondaryLabel: 'Cismin ağırlığı',
          secondaryFn: () => G,
          secondaryColor: PALETTE.orange,
          point: { x: state.rhoFluid, y: Fk }
        }
      };
    }
  },

  /* =========================================================================
   * 5. FİZ.9.3.7 — Bernoulli İlkesi ve Venturi Borusu
   * ========================================================================= */
  {
    code: 'FİZ.9.3.7',
    grade: 9,
    theme: 'Akışkanlar',
    mode: '2d',
    supports3D: true,
    title: 'Bernoulli ve Venturi Borusu',
    skill: 'FBAB10 • Tümevarımsal Akıl Yürütme',
    outcome: 'Kesit alanı daralan akışkan borusunda akış hızının arttığını ve buna bağlı olarak statik basıncın düştüğünü analiz eder.',
    context: 'Venturi akış ölçerde boru daraldığında çeper basıncının ve suyun süratinin nasıl değişeceğini tahmin edin, sonra ölçüm göstergelerini okuyun.',
    steps: [
      'Tahmin Et: Yatay borunun daralan boğazından geçen akışkanın hızı ve boru duvarına yaptığı basınç nasıl değişir?',
      'Gözle: Darboğaz çapını küçültüp giriş hızı ve basıncını değiştirerek manometre sütunlarını ve hız okumalarını karşılaştır.',
      'Açıkla: Kesit alanı daraldıkça hız ile basınç arasındaki ters ilişkiyi süreklilik ve Bernoulli ilkeleriyle açıkla.'
    ],
    misconception: 'Borunun daralan kısmında suyun sıkıştığı için basıncın artacağı sanılır; oysa Bernoulli ilkesine göre akış hızı arttığı için statik basınç düşer.',
    boundary: 'Yatay boruda kararlı, sürtünmesiz su akışı varsayılır. Sütunlar mutlak basınç göstergesidir. Suyun buharlaşabildiği ayarlarda modelin sınırına ulaşılır.',
    legend: [
      { color: PALETTE.cyan, label: 'Akışkan ve Manometre' },
      { color: PALETTE.emerald, label: 'Akış Hızı' },
      { color: PALETTE.red, label: 'Basınç Farkı' }
    ],
    controls: [
      { id: 'd2', label: 'Darboğaz Çapı', min: 0.08, max: 0.20, step: 0.01, default: 0.11, unit: 'm' },
      { id: 'v1', label: 'Giriş Hızı', min: 0.5, max: 3.5, step: 0.25, default: 1.5, unit: 'm/s' },
      { id: 'p1kPa', label: 'Giriş Basıncı', min: 140, max: 220, step: 5, default: 165, unit: 'kPa' }
    ],
    presets: [
      { label: 'Belirgin Darboğaz', values: { d2: 0.10, v1: 1.75, p1kPa: 165 } },
      { label: 'Düz Boru', values: { d2: 0.20, v1: 1.5, p1kPa: 165 } },
      { label: 'Yüksek Hızlı Akış', values: { d2: 0.11, v1: 2.75, p1kPa: 185 } }
    ],
    probe: {
      question: 'Yatay borunun dar bölümünde suyun sürati ve boru çeperine uyguladığı basınç nasıl değişir?',
      options: ['Sürat artar, basınç azalır.', 'Sürat ve basınç artar.', 'Sürat azalır, basınç artar.', 'Sürat ve basınç değişmez.'],
      correct: 0,
      explanation: 'Su dar bölümde daha hızlı akar. Hızın arttığı bölgede çeper basıncı daha düşüktür.'
    },
    init(state) {
      state.particles = Array.from({ length: 28 }, (_, i) => ({
        x: -7.5 + (i / 28) * 15,
        lane: ((i % 5) - 2) * 0.36
      }));
    },
    update(state, dt) {
      const D1 = VENTURI_INLET_DIAMETER;
      const A1 = Math.PI * Math.pow(D1 * 0.5, 2);
      const radiusAt = (x) => {
        const t = Math.exp(-(x * x) / 4.2);
        return lerp(D1 * 0.5, state.d2 * 0.5, t);
      };
      if (!state.particles || !venturiThroat(state).valid) return;
      for (const p of state.particles) {
        const r = radiusAt(p.x);
        const A = Math.PI * r * r;
        const vLocal = state.v1 * (A1 / A);
        p.x += vLocal * 1.45 * dt;
        if (p.x > 7.5) p.x -= 15.0;
      }
    },
    render2D(lab, state) {
      lab.setView(0, 0.5, 18);
      const ctx = lab.ctx;
      const c = lab.colors;

      const D1 = VENTURI_INLET_DIAMETER;
      const { speed: v2, pressure: P2, valid } = venturiThroat(state);
      const P1 = state.p1kPa * 1000;

      const pipeY = -1.45;
      const benchY = -3.45;
      const halfHAt = (x) => {
        const t = Math.exp(-(x * x) / 4.2);
        return lerp(1.35, 1.35 * (state.d2 / D1), t);
      };

      // Laboratory workbench and metallic support pedestals with soft contact shadows under Venturi tube
      lab.drawLabBench(benchY, -8.5, 8.5, { thickness: 0.42, ticks: true });
      ctx.save();
      [-5.6, 5.6].forEach((sx) => {
        const pTop = lab.toScreen(sx, pipeY - halfHAt(sx));
        const pBot = lab.toScreen(sx, benchY);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
        ctx.beginPath();
        ctx.ellipse(pBot.x, pBot.y + 1, 22, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = c.metal;
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(pTop.x, pTop.y);
        ctx.lineTo(pBot.x, pBot.y);
        ctx.stroke();
        ctx.fillStyle = c.metalDark;
        ctx.fillRect(pBot.x - 16, pBot.y - 6, 32, 6);
        // Pipe saddle collar
        ctx.fillStyle = '#d97706';
        ctx.fillRect(pTop.x - 10, pTop.y - 3, 20, 6);
      });
      ctx.restore();

      // Draw Venturi pipe fluid interior, laminar streamlines, specular glass highlight & contour
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const x = -7.5 + (15 * i) / 80;
        const p = lab.toScreen(x, pipeY + halfHAt(x));
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      for (let i = 80; i >= 0; i--) {
        const x = -7.5 + (15 * i) / 80;
        const p = lab.toScreen(x, pipeY - halfHAt(x));
        ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();

      const pPipeTop = lab.toScreen(0, pipeY + 1.35);
      const pPipeBot = lab.toScreen(0, pipeY - 1.35);
      const pipeGrad = ctx.createLinearGradient(0, pPipeTop.y, 0, pPipeBot.y);
      pipeGrad.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
      pipeGrad.addColorStop(0.5, 'rgba(6, 182, 212, 0.24)');
      pipeGrad.addColorStop(1, 'rgba(2, 132, 199, 0.48)');
      ctx.fillStyle = pipeGrad;
      ctx.fill();

      // Bernoulli streamline paths colored by local velocity / throat pressure drop
      const slL = lab.toScreen(-7.5, pipeY);
      const slR = lab.toScreen(7.5, pipeY);
      const slGrad = ctx.createLinearGradient(slL.x, 0, slR.x, 0);
      const throatCol = !valid ? 'rgba(239, 68, 68, 0.72)' : 'rgba(16, 185, 129, 0.52)';
      const endCol = lab.isDark ? 'rgba(56, 189, 248, 0.32)' : 'rgba(2, 132, 199, 0.30)';
      slGrad.addColorStop(0, endCol);
      slGrad.addColorStop(0.5, throatCol);
      slGrad.addColorStop(1, endCol);
      ctx.strokeStyle = slGrad;
      ctx.lineWidth = 1.6;
      for (const lane of [-0.55, 0, 0.55]) {
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const x = -7.5 + (15 * i) / 60;
          const p = lab.toScreen(x, pipeY + lane * halfHAt(x));
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }

      // Cavitation vapor bubble cue inside throat when P2 < vapor pressure
      if (!valid) {
        const thR = halfHAt(0);
        const thP = lab.toScreen(0, pipeY);
        const cavGrad = ctx.createRadialGradient(thP.x, thP.y, 4, thP.x, thP.y, thR * lab.scale * 1.6);
        cavGrad.addColorStop(0, 'rgba(245, 158, 11, 0.42)');
        cavGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = cavGrad;
        ctx.beginPath();
        ctx.ellipse(thP.x, thP.y, thR * lab.scale * 1.8, thR * lab.scale * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
        for (let b = -3; b <= 3; b++) {
          const bp = lab.toScreen(b * 0.32, pipeY + ((b * 37) % 5 - 2) * 0.11 * thR);
          ctx.beginPath();
          ctx.arc(bp.x, bp.y, 3.2 + (Math.abs(b) % 2) * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Upper glass specular reflection curve
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const x = -7.4 + (14.8 * i) / 60;
        const p = lab.toScreen(x, pipeY + halfHAt(x) * 0.84);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();

      // Glass pipe wall outline
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const x = -7.5 + (15 * i) / 80;
        const p = lab.toScreen(x, pipeY + halfHAt(x));
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      for (let i = 80; i >= 0; i--) {
        const x = -7.5 + (15 * i) / 80;
        const p = lab.toScreen(x, pipeY - halfHAt(x));
        ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.strokeStyle = c.glassStroke;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Machined brass inlet & outlet pipe flanges with bolts
      [-7.5, 7.5].forEach((fx) => {
        const fT = lab.toScreen(fx, pipeY + 1.55);
        const fB = lab.toScreen(fx, pipeY - 1.55);
        const fGrad = ctx.createLinearGradient(0, fT.y, 0, fB.y);
        fGrad.addColorStop(0, '#fde68a');
        fGrad.addColorStop(0.5, '#d97706');
        fGrad.addColorStop(1, '#78350f');
        ctx.fillStyle = fGrad;
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(fT.x - 6, fT.y, 12, fB.y - fT.y, 3);
        ctx.fill();
        ctx.stroke();
      });

      // Animated fluid tracer particles following streamlines
      if (valid && state.particles) {
        for (const pt of state.particles) {
          const hh = halfHAt(pt.x);
          const wy = pipeY + pt.lane * hh;
          const sp = lab.toScreen(pt.x, wy);
          const speedRatio = (1.35 / hh) ** 2;
          ctx.fillStyle = speedRatio > 1.35 ? PALETTE.emerald : PALETTE.blue;
          ctx.beginPath();
          ctx.ellipse(sp.x, sp.y, 4 + Math.min(3, speedRatio) * 2.4, 3.0, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // The three absolute-pressure indicators use one linear zero and range.
      const pressureBase = pipeY + 1.48;
      const levelAt = pressure => pressureBase + pressure / 240000 * 4.0;
      const atmDatumY = levelAt(CONST.P_atm);
      const dLeft = lab.toScreen(-5.4, atmDatumY);
      const dRight = lab.toScreen(5.4, atmDatumY);
      ctx.save();
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.45)' : 'rgba(71, 85, 105, 0.40)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(dLeft.x, dLeft.y);
      ctx.lineTo(dRight.x, dRight.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      lab.queueLabel('P_atm', -5.95, atmDatumY, { color: c.textMuted, size: 10 });

      const drawManometer = (mx, pPa, tag) => {
        const topWallY = pipeY + halfHAt(mx);
        const tubeTopY = 4.2;
        const isSubAtm = pPa < CONST.P_atm;
        const freeSurfY = levelAt(pPa);
        const wTube = 0.44;

        const tl = lab.toScreen(mx - wTube / 2, tubeTopY);
        const br = lab.toScreen(mx + wTube / 2, topWallY);
        const fTop = lab.toScreen(mx - wTube / 2 + 0.03, freeSurfY);
        // Liquid column extends continuously down to the actual pipe wall junction (zero air gap!)
        const fBot = lab.toScreen(mx + wTube / 2 - 0.03, topWallY);

        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.58)' : 'rgba(255, 255, 255, 0.76)';
        ctx.fillRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);

        // Volumetric liquid column with meniscus (amber tint if sub-atmospheric vacuum)
        const colGrad = ctx.createLinearGradient(fTop.x, 0, fBot.x, 0);
        if (isSubAtm) {
          colGrad.addColorStop(0, 'rgba(217, 119, 6, 0.82)');
          colGrad.addColorStop(0.5, 'rgba(251, 191, 36, 0.72)');
          colGrad.addColorStop(1, 'rgba(217, 119, 6, 0.86)');
        } else {
          colGrad.addColorStop(0, 'rgba(2, 132, 199, 0.84)');
          colGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.76)');
          colGrad.addColorStop(1, 'rgba(2, 132, 199, 0.88)');
        }
        ctx.fillStyle = colGrad;
        ctx.fillRect(fTop.x, fTop.y, fBot.x - fTop.x, fBot.y - fTop.y);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fTop.x, fTop.y + 1);
        ctx.lineTo(fBot.x, fTop.y + 1);
        ctx.stroke();

        // Graduated scale ticks along piezometer glass wall
        ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.45)' : 'rgba(15, 23, 42, 0.40)';
        ctx.lineWidth = 1;
        for (let k = 1; k <= 7; k++) {
          const ty = lerp(br.y, tl.y, k / 8);
          ctx.beginPath();
          ctx.moveTo(br.x - 1, ty);
          ctx.lineTo(br.x - (k % 2 === 0 ? 8 : 5), ty);
          ctx.stroke();
        }

        // Brass compression fitting collar at pipe junction
        ctx.fillStyle = '#d97706';
        ctx.fillRect(tl.x - 2, br.y - 4, (br.x - tl.x) + 4, 6);

        ctx.strokeStyle = c.glassStroke;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tl.x, tl.y);
        ctx.lineTo(tl.x, br.y);
        ctx.moveTo(br.x, br.y);
        ctx.lineTo(br.x, tl.y);
        ctx.lineTo(tl.x, tl.y);
        ctx.stroke();

        const compact = lab.scale < 27;
        const reading = compact ? tag : `${tag}: ${fmt(pPa / 1000, 1)} kPa`;
        lab.queueLabel(reading, mx, tubeTopY + 0.42, {
          color: isSubAtm ? PALETTE.amber : PALETTE.cyan,
          size: compact ? 10 : undefined
        });
      };

      drawManometer(-4.6, P1, 'P₁');
      if (valid) drawManometer(0, P2, 'P₂');
      drawManometer(4.6, P1, 'P₃');

      // Brass pressure tap stems connecting to two analog Bourdon dial gauges (Inlet P₁ & Throat P₂)
      const g1X = -2.30;
      const g2X = 2.30;
      const gY = 2.72;
      const gR = 0.72;
      const tap1Bot = lab.toScreen(-3.1, pipeY + halfHAt(-3.1));
      const tap1Top = lab.toScreen(g1X, gY - gR);
      const tap2Bot = lab.toScreen(0.55, pipeY + halfHAt(0.55));
      const tap2Top = lab.toScreen(g2X, gY - gR);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(tap1Bot.x, tap1Bot.y);
      ctx.lineTo(tap1Top.x, tap1Top.y);
      ctx.moveTo(tap2Bot.x, tap2Bot.y);
      ctx.lineTo(tap2Top.x, tap2Top.y);
      ctx.stroke();
      ctx.restore();

      lab.drawAnalogGauge(g1X, gY, gR, P1 / 1000, 240, 'P_1', 'kPa', PALETTE.cyan, false);
      if (valid) lab.drawAnalogGauge(g2X, gY, gR, P2 / 1000, 240, 'P_2', 'kPa', PALETTE.red, false);
      if (!valid) {
        lab.queueLabel('Kavitasyon sınırı: Buharlaşma', 0, 3.3, { color: PALETTE.amber });
      } else if (lab.scale < 27) {
        lab.queueLabel(`P₁ = P₃ ${fmt(P1 / 1000, 1)} · P₂ ${fmt(P2 / 1000, 1)} kPa`,
          0, 4.58, { color: c.text, bold: true });
      }

      if (valid) {
        const vScale = 2.7 / Math.max(3.5, v2);
        const speedArrow = { color: PALETTE.emerald, width: 2.8 };
        lab.drawVector(-6, pipeY, state.v1 * vScale, 0, { ...speedArrow, label: 'v₁' });
        lab.drawVector(-1.1, pipeY, v2 * vScale, 0, { ...speedArrow, label: 'v₂' });
        lab.drawVector(4, pipeY, state.v1 * vScale, 0, { ...speedArrow, label: 'v₃' });
      }
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([0.85, 3.55, 8.2], [0, 1.47, 0]);
      addBench(vp, 7.1, 2.55, 0);
      const root = vp.simRoot;
      const yCenter = 0.83;
      const halfSpan = 3.04;
      const steel = pbrMat(vp, 'steel');
      const frame = pbrMat(vp, 'darkSteel');
      const brass = pbrMat(vp, 'brass');
      const glass = customMat(vp, {
        color: 0xb7d7ed, transparent: true, opacity: 0.21, roughness: 0.12, depthWrite: false, side: THREE.DoubleSide
      });
      const water = customMat(vp, {
        color: 0x269dbf, transparent: true, opacity: 0.41, roughness: 0.23, depthWrite: false
      });
      const meniscusMat = customMat(vp, { color: 0x087895, roughness: 0.24 });
      const mesh = (geometry, material, xyz = [0, 0, 0]) => {
        const part = new THREE.Mesh(vp.track(geometry), material);
        part.position.set(...xyz);
        part.castShadow = !material.transparent;
        part.receiveShadow = true;
        root.add(part);
        return part;
      };
      const box = (size, material, xyz) => mesh(new THREE.BoxGeometry(...size), material, xyz);
      box([6.54, 0.085, 1.54], frame, [0, 0.047, 0]);
      const rail = box([6.2, 0.034, 0.07], steel, [0, 0.106, 0.57]);
      rail.castShadow = false;
      for (const x of [-2.57, 2.57]) {
        box([0.6, 0.1, 0.84], steel, [x, 0.13, 0]);
        box([0.19, 0.45, 0.26], frame, [x, 0.38, 0]);
        const collar = mesh(new THREE.TorusGeometry(0.5, 0.045, 12, 36), brass, [x, yCenter, 0]);
        collar.rotation.y = Math.PI / 2;
      }
      for (const x of [-halfSpan, halfSpan]) {
        const fitting = mesh(new THREE.TorusGeometry(0.48, 0.064, 12, 36), brass, [x, yCenter, 0]);
        fitting.rotation.y = Math.PI / 2;
        const rim = mesh(new THREE.TorusGeometry(0.53, 0.023, 10, 32), frame, [x, yCenter, 0]);
        rim.rotation.y = Math.PI / 2;
        for (let i = 0; i < 6; i++) {
          const angle = i * Math.PI / 3;
          const bolt = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.028, 6), steel,
            [x, yCenter + 0.52 * Math.sin(angle), 0.52 * Math.cos(angle)]);
          bolt.rotation.z = Math.PI / 2;
        }
      }
      const axial = 52;
      const radial = 32;
      const makeSurface = (material, order) => {
        const vertices = new Float32Array((axial + 1) * (radial + 1) * 3);
        const indices = [];
        for (let i = 0; i < axial; i++) {
          for (let j = 0; j < radial; j++) {
            const a = i * (radial + 1) + j;
            const b = a + radial + 1;
            indices.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        geo.setIndex(indices);
        const surface = mesh(geo, material, [0, yCenter, 0]);
        surface.frustumCulled = false;
        surface.renderOrder = order;
        return surface;
      };
      const pipe = makeSurface(glass, 4);
      const fluid = makeSurface(water, 2);
      const edgeMat = vp.track(new THREE.LineBasicMaterial({
        color: 0x216b86, transparent: true, opacity: 0.65, toneMapped: false
      }));
      const sheenMat = vp.track(new THREE.LineBasicMaterial({
        color: 0xdaf7ff, transparent: true, opacity: 0.84, toneMapped: false
      }));
      const outlines = [1.26, -1.26, 0.62].map((angle, i) => {
        const geometry = vp.track(new THREE.BufferGeometry());
        geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((axial + 1) * 3), 3));
        const line = new THREE.Line(geometry, i === 2 ? sheenMat : edgeMat);
        line.frustumCulled = false;
        line.renderOrder = 5;
        line.position.y = yCenter;
        root.add(line);
        return { geometry, angle };
      });
      const tracks = [-2.19, 0, 2.19].map(x => {
        box([0.39, 2.49, 0.065], frame, [x + 0.045, 2.0, -0.16]);
        for (let i = 0; i <= 10; i++) {
          box([i % 5 === 0 ? 0.113 : 0.058, 0.011, 0.013], steel,
            [x + 0.182, 0.91 + 0.205 * i, -0.115]);
        }
        const tube = mesh(new THREE.CylinderGeometry(0.105, 0.105, 2.38, 22), glass, [x, 2.02, 0]);
        tube.renderOrder = 4;
        const fitting = mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 18), brass, [x, 1.3, 0]);
        const column = mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 20), water, [x, 1, 0]);
        column.renderOrder = 3;
        const top = mesh(new THREE.CylinderGeometry(0.083, 0.083, 0.012, 20), meniscusMat, [x, 1, 0]);
        return { x, fitting, column, top };
      });
      const tracerGeo = vp.track(new THREE.SphereGeometry(0.038, 10, 7));
      const tracerMat = customMat(vp, { color: 0x086d92, emissive: 0x1da1c2, emissiveIntensity: 0.26 });
      const tracers = Array.from({ length: 28 }, () => {
        const dot = new THREE.Mesh(tracerGeo, tracerMat);
        root.add(dot);
        return dot;
      });
      const display = addInstrumentDisplay(vp, root, [0, 3.52, -0.3], 3.29, 0.74);
      return { pipe, fluid, outlines, tracks, tracers, display, axial, radial, yCenter, halfSpan, lastDiameter: null };
    },
    update3D(_vp, ctx, state) {
      if (!ctx?.pipe) return;
      const throat = venturiThroat(state);
      const inputPressure = state.p1kPa * 1000;
      const ratio = state.d2 / VENTURI_INLET_DIAMETER;
      const radiusAt = x => 0.47 * lerp(1, ratio, Math.exp(-(x * x) / 4.2));
      const { yCenter, halfSpan, axial, radial } = ctx;
      if (ctx.lastDiameter !== state.d2) {
        for (const [surface, clearance] of [[ctx.pipe, 0], [ctx.fluid, 0.018]]) {
          const xyz = surface.geometry.attributes.position;
          for (let i = 0; i <= axial; i++) {
            const fraction = i / axial;
            const radius = radiusAt(15 * fraction - 7.5) - clearance;
            for (let j = 0; j <= radial; j++) {
              const theta = j * Math.PI * 2 / radial;
              xyz.setXYZ(i * (radial + 1) + j, (2 * fraction - 1) * halfSpan,
                Math.sin(theta) * radius, Math.cos(theta) * radius);
            }
          }
          xyz.needsUpdate = true;
          surface.geometry.computeVertexNormals();
        }
        for (const { geometry, angle } of ctx.outlines) {
          const xyz = geometry.attributes.position;
          for (let i = 0; i <= axial; i++) {
            const fraction = i / axial;
            const radius = radiusAt(15 * fraction - 7.5) + 0.004;
            xyz.setXYZ(i, (2 * fraction - 1) * halfSpan, Math.sin(angle) * radius, Math.cos(angle) * radius);
          }
          xyz.needsUpdate = true;
        }
        ctx.lastDiameter = state.d2;
      }

      ctx.tracks.forEach(({ x, column, fitting, top }, i) => {
        const tapY = yCenter + radiusAt(x / halfSpan * 7.5);
        const lineStart = 1.32;
        fitting.scale.y = Math.max(0.075, lineStart - tapY + 0.075);
        fitting.position.y = (tapY + lineStart) / 2;
        const pressure = i === 1 ? throat.pressure : inputPressure;
        const level = lineStart + pressure / 240000 * 1.83;
        column.visible = top.visible = i !== 1 || throat.valid;
        column.scale.y = Math.max(0.01, level - lineStart);
        column.position.y = (level + lineStart) / 2;
        top.position.y = level;
      });
      ctx.fluid.material.color.setHex(throat.valid ? 0x269dbf : 0xd97706);

      ctx.tracers.forEach((dot, i) => {
        const p = state.particles?.[i];
        dot.visible = throat.valid && Boolean(p);
        if (!dot.visible) return;
        const radius = radiusAt(p.x);
        dot.position.set(p.x / 7.5 * halfSpan, yCenter + p.lane * radius * 0.81, ((i % 3) - 1) * radius * 0.29);
      });
      const pressures = throat.valid
        ? `P₁ ${fmt(inputPressure / 1000, 1)}  ·  P₂ ${fmt(throat.pressure / 1000, 1)} kPa`
        : `P₁ ${fmt(inputPressure / 1000, 1)} kPa  ·  Kavitasyon sınırı`;
      const sizes = `D₂ ${fmt(state.d2, 2)} m   ·   v₁ ${fmt(state.v1, 2)} m/s`;
      ctx.display.paint(`${pressures}|${sizes}`, g => {
        g.textAlign = 'center';
        g.fillStyle = '#ddf6ff';
        g.font = '600 27px system-ui';
        g.fillText(pressures, 256, 44);
        g.fillStyle = '#90c4e3';
        g.font = '500 24px system-ui';
        g.fillText(sizes, 256, 85);
      });
    },
    render3D(vp, ctx, state) {
      return this.update3D(vp, ctx, state);
    },
    measure(state) {
      const D1 = VENTURI_INLET_DIAMETER;
      const { speed: v2, pressure: P2, valid } = venturiThroat(state);
      const P1 = state.p1kPa * 1000;
      const dP = (P1 - P2) / 1000;
      const Q = Math.PI * (D1 * 0.5) ** 2 * state.v1 * 1000; // L/s

      return {
        metrics: [
          { label: 'Darboğaz Hızı', value: valid ? fmt(v2, 2) : '—', unit: valid ? 'm/s' : '' },
          { label: 'Darboğaz Basıncı', value: valid ? fmt(P2 / 1000, 2) : 'Kavitasyon sınırı', unit: valid ? 'kPa' : '' },
          { label: 'Basınç Düşüşü', value: valid ? fmt(dP, 2) : '—', unit: valid ? 'kPa' : '' },
          { label: 'Hacimsel Debi', value: fmt(Q, 1), unit: 'L/s' }
        ],
        headers: ['D₂ (m)', 'v₁ (m/s)', 'v₂ (m/s)', 'P₁ (kPa)', 'P₂ (kPa)', 'ΔP (kPa)'],
        row: [fmt(state.d2, 2), fmt(state.v1, 2), valid ? fmt(v2, 2) : '—', fmt(state.p1kPa, 1), valid ? fmt(P2 / 1000, 2) : '—', valid ? fmt(dP, 2) : '—'],
        plot: {
          title: 'Darboğaz Basıncı – Boru Çapı',
          xLabel: 'Darboğaz Çapı (m)',
          yLabel: 'P₂ (kPa)',
          xMin: 0.08,
          xMax: 0.20,
          yMin: 0,
          yMax: state.p1kPa + 10,
          color: PALETTE.red,
          curveFn: (dVal) => {
            const result = venturiThroat(state, dVal);
            return result.valid ? result.pressure / 1000 : NaN;
          },
          point: valid ? { x: state.d2, y: P2 / 1000 } : null
        }
      };
    }
  }
];
