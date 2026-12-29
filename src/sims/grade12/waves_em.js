/**
 * 12. Sınıf TYMM Fizik — Dalga Mekaniği ve Elektromanyetik Dalgalar
 * FİZ.12.3.1 (2B/3B), FİZ.12.3.4 (2B/3B), FİZ.12.3.5 (3B)
 */
import { CONST, rippleWavelength, clamp, deg2rad, rad2deg, fmt, sci, wavelengthToColor, sincSquared, screenSinTheta } from '../../core/math.js';
import { PALETTE, drawRichCtxText } from '../../core/canvas2d.js';
import { addBench, addContactAO, addInstrumentDisplay, addOpticalFringePlate, pbrMat } from '../../core/rigs3d_helpers.js';

function resolve3DRenderArgs(sim, vp, ctxOrState, maybeState, key) {
  const hasSecond = maybeState && typeof maybeState === 'object';
  const ctx3D = hasSecond
    ? (ctxOrState?.[key] ? ctxOrState : (maybeState?.[key] ? maybeState : (sim._ctx3D || vp?._ctx3D)))
    : (sim._ctx3D || vp?._ctx3D);
  const state = hasSecond ? (ctxOrState?.[key] ? maybeState : ctxOrState) : ctxOrState;
  return { ctx3D, state };
}

function singleSlitProfile(state) {
  const lambdaMm = state.lambda * 1e-6;
  const theta = Math.asin(lambdaMm / state.w);
  const minimumMm = state.L * 1000 * Math.tan(theta);
  return {
    theta,
    minimumMm,
    extentMm: Math.max(18, minimumMm * 1.35),
    intensityAt: (yMm) => sincSquared(Math.PI * state.w * screenSinTheta(yMm, state.L) / lambdaMm)
  };
}

const RIPPLE_SCALE = 0.84;
const APERTURE_SAMPLES = 24;
let lastApertureField;

// Each cell stores the complex sum of equal-phase slit wavelets so animation only rotates phase.
function apertureField(slits, lambda, rows, cols, width, height, centerY) {
  const key = [slits, lambda, rows, cols, width, height, centerY].join('|');
  if (lastApertureField?.key === key) return lastApertureField;
  const k = 2 * Math.PI / lambda;
  const real = new Float32Array(rows * cols);
  const imaginary = new Float32Array(rows * cols);
  for (let row = 0; row < rows; row++) {
    const y = centerY + height * (0.5 - (row + 0.5) / rows);
    for (let col = 0; col < cols; col++) {
      const x = width * (col + 0.5) / cols;
      const i = row * cols + col;
      for (let sample = 0; sample < APERTURE_SAMPLES; sample++) {
        const sourceY = slits * ((sample + 0.5) / APERTURE_SAMPLES - 0.5);
        const r = Math.hypot(x, y - sourceY);
        const weight = (x / r) / (APERTURE_SAMPLES * Math.sqrt(1 + r * 0.35));
        real[i] += Math.cos(k * r) * weight;
        imaginary[i] += Math.sin(k * r) * weight;
      }
    }
  }
  const surface = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(cols, rows) : null;
  const surfaceCtx = surface?.getContext('2d');
  const image = surfaceCtx?.createImageData(cols, rows);
  lastApertureField = { key, real, imaginary, surface, surfaceCtx, image };
  return lastApertureField;
}

const SPECTRUM_BANDS = {
  radyo: {
    name: 'Radyo Dalgaları',
    lambdaM: 3.0,
    lambdaStr: '3.0 m',
    freqStr: '100 MHz',
    energyStr: '4.14×10⁻⁷ eV',
    usage: 'Radyo, televizyon ve telsiz',
    visLambda: 4.4,
    colorHex: 0xef4444,
    colorCss: '#ef4444',
    order: 1
  },
  mikrodalga: {
    name: 'Mikrodalga',
    lambdaM: 0.03,
    lambdaStr: '3.0 cm',
    freqStr: '10 GHz',
    energyStr: '4.14×10⁻⁵ eV',
    usage: 'Radar, uydu ve mikrodalga fırın',
    visLambda: 3.6,
    colorHex: 0xf97316,
    colorCss: '#f97316',
    order: 2
  },
  kizilotesi: {
    name: 'Kızılötesi',
    lambdaM: 1e-5,
    lambdaStr: '10 μm',
    freqStr: '30 THz',
    energyStr: '0.124 eV',
    usage: 'Termal kamera ve uzaktan kumanda',
    visLambda: 3.0,
    colorHex: 0xdc2626,
    colorCss: '#dc2626',
    order: 3
  },
  gorunur: {
    name: 'Görünür Işık',
    lambdaM: 5.5e-7,
    lambdaStr: '550 nm',
    freqStr: '545 THz',
    energyStr: '2.25 eV',
    usage: 'Görme ve optik fiber',
    visLambda: 2.4,
    colorHex: 0x22c55e,
    colorCss: '#22c55e',
    order: 4
  },
  morotesi: {
    name: 'Morötesi',
    lambdaM: 2.5e-7,
    lambdaStr: '250 nm',
    freqStr: '1200 THz',
    energyStr: '4.96 eV',
    usage: 'Sterilizasyon ve güneş ışını',
    visLambda: 1.9,
    colorHex: 0x8b5cf6,
    colorCss: '#8b5cf6',
    order: 5
  },
  xisin: {
    name: 'X Işını',
    lambdaM: 1e-10,
    lambdaStr: '0.10 nm',
    freqStr: '3.0×10¹⁸ Hz',
    energyStr: '12.4 keV',
    usage: 'Tıbbi röntgen ve güvenlik tarama',
    visLambda: 1.45,
    colorHex: 0x06b6d4,
    colorCss: '#06b6d4',
    order: 6
  },
  gama: {
    name: 'Gama Işını',
    lambdaM: 1e-12,
    lambdaStr: '1.0 pm',
    freqStr: '3.0×10²⁰ Hz',
    energyStr: '1.24 MeV',
    usage: 'Radyoterapi ve nükleer tıp',
    visLambda: 1.15,
    colorHex: 0xec4899,
    colorCss: '#ec4899',
    order: 7
  }
};

export const GRADE12_WAVES_EM = [
  // =========================================================================
  // FİZ.12.3.1 — Doğrusal Su Dalgalarında Kırınım
  // =========================================================================
  {
    code: 'FİZ.12.3.1',
    grade: 12,
    theme: 'Dalgalar',
    mode: '2d',
    supports3D: true,
    title: 'Su Dalgalarında Kırınım',
    skill: 'FBAB10 • Tümevarımsal Akıl Yürütme',
    outcome: 'Dalga leğeninde doğrusal su dalgalarının dar bir yarıktan geçerken bükülme (kırınım) koşulunu yarık genişliği ve dalga boyu ölçümlerine dayanarak geneller.',
    context: 'Liman dalgakıranlarından geçen deniz dalgalarının açıklıktan sonra yanlara doğru dairesel biçimde yayılmasını ışıklı laboratuvar dalga leğeninde inceleyin.',
    steps: [
      'Tahmin Et: Doğrusal su dalgaları dar bir yarıktan geçerken ne zaman belirgin biçimde bükülür? Geçiş sırasında dalga boyu veya frekans değişir mi?',
      'Gözle: Yarık genişliğini, dalga süratini (derinliği) ve kaynak frekansını değiştirerek λ/w oranına göre kırınım desenini izle.',
      'Açıkla: Hangi açıklıkta dalgaların en belirgin biçimde yayıldığını gözledin? Dalga boyuyla karşılaştır.'
    ],
    misconception: 'Yarıktan geçen su dalgalarının dalga boyunun veya frekansının değiştiği ya da sabit derinlikte frekans artınca süratin arttığı sanılır; oysa sürat yalnızca derinliğe bağlıdır, frekans artınca dalga boyu kısalır (λ = v / f).',
    boundary: 'Aynı su ortamında tek bir açıklıktan geçen dalgalar modellenir. Sönüm ihmal edilir.',
    legend: [
      { color: PALETTE.cyan, label: 'Gelen Dalga Cepheleri' },
      { color: '#38bdf8', label: 'Kırınıma Uğrayan Dalgalar' },
      { color: PALETTE.amber, label: 'Yarık Engeli' }
    ],
    controls: [
      { id: 'w', label: 'Yarık Genişliği', min: 0.4, max: 3.6, step: 0.2, default: 1.2, unit: 'cm' },
      { id: 'v', label: 'Dalga Sürati', min: 1.2, max: 5.0, step: 0.1, default: 2.8, unit: 'cm/s' },
      { id: 'freq', label: 'Kaynak Frekansı', min: 1.0, max: 4.0, step: 0.2, default: 2.0, unit: 'Hz' }
    ],
    presets: [
      { label: 'Belirgin Kırınım', values: { w: 0.8, v: 3.2, freq: 2.0 } },
      { label: 'Sınır Koşulu', values: { w: 1.4, v: 2.8, freq: 2.0 } },
      { label: 'Doğrusal Geçiş', values: { w: 3.4, v: 2.1, freq: 3.0 } }
    ],
    probe: {
      question: 'Sabit derinlikli dalga leğeninde doğrusal su dalgaları engeldeki yarıktan geçerken çok az bükülüyor. Kırınımın daha belirgin olması için ne yapılmalıdır?',
      options: [
        'Yarık genişliği büyütülmeli ve dalga boyu küçültülmelidir.',
        'Yarık genişliği küçültülmeli veya dalga boyu büyütülmelidir.',
        'Kaynak frekansı çok artırılmalıdır.',
        'Dalga genliği artırılmalıdır.'
      ],
      correct: 1,
      explanation: 'Dalga boyu yarık genişliğine yaklaştıkça veya yarık genişliğini aştıkça dalgalar yarıktan sonra daha geniş açılara bükülür.'
    },
    init(state) {
      state.wavePhase = 0;
    },
    update(state, dt) {
      state.wavePhase = (state.wavePhase + dt * state.freq * Math.PI * 2) % (Math.PI * 2);
    },
    render2D(lab, state) {
      lab.setView(0, -0.1, 12.6);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;

      const tankL = -5.4;
      const tankR = 5.4;
      const tankTop = 2.85;
      const tankBot = -2.65;
      const barrierX = -1.6;
      const halfW = state.w * RIPPLE_SCALE * 0.5;

      // Grounded laboratory bench under illuminated ripple tank
      lab.drawLabBench(tankBot - 0.35, -5.85, 5.85, { thickness: 0.34, ticks: false });

      // Illuminated studio ripple tank basin
      const pTL = lab.toScreen(tankL, tankTop);
      const pBR = lab.toScreen(tankR, tankBot);
      const tankW = pBR.x - pTL.x;
      const tankH = pBR.y - pTL.y;

      ctx.save();
      // Brushed anodized aluminum outer ripple-tank frame + 4 corner brass hex bolts
      const frameGrad = ctx.createLinearGradient(pTL.x - 8, pTL.y - 8, pBR.x + 8, pBR.y + 8);
      frameGrad.addColorStop(0, '#475569');
      frameGrad.addColorStop(0.5, '#94a3b8');
      frameGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = frameGrad;
      ctx.beginPath();
      ctx.roundRect(pTL.x - 8, pTL.y - 8, tankW + 16, tankH + 16, 11);
      ctx.fill();
      [[pTL.x - 3, pTL.y - 3], [pBR.x + 3, pTL.y - 3], [pTL.x - 3, pBR.y + 3], [pBR.x + 3, pBR.y + 3]].forEach(([bx, by]) => {
        const bg = ctx.createRadialGradient(bx - 1, by - 1, 0.4, bx, by, 3.8);
        bg.addColorStop(0, '#fef08a');
        bg.addColorStop(0.65, '#d97706');
        bg.addColorStop(1, '#78350f');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, 3.4, 0, Math.PI * 2);
        ctx.fill();
      });

      const waterGrad = ctx.createLinearGradient(pTL.x, pTL.y, pBR.x, pBR.y);
      waterGrad.addColorStop(0, lab.isDark ? '#082f49' : '#0c4a6e');
      waterGrad.addColorStop(0.5, lab.isDark ? '#0c4a6e' : '#0369a1');
      waterGrad.addColorStop(1, lab.isDark ? '#072236' : '#075985');
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.roundRect(pTL.x, pTL.y, tankW, tankH, 8);
      ctx.fill();

      ctx.beginPath();
      ctx.roundRect(pTL.x + 2, pTL.y + 2, tankW - 4, tankH - 4, 6);
      ctx.clip();

      // Subtle overhead studio caustic sheen
      const sheen = ctx.createRadialGradient(
        pTL.x + tankW * 0.45, pTL.y + tankH * 0.35, 20,
        pTL.x + tankW * 0.45, pTL.y + tankH * 0.35, tankW * 0.65
      );
      sheen.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
      sheen.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(pTL.x, pTL.y, tankW, tankH);

      const effLambda = rippleWavelength(state);
      const visLambda = effLambda * RIPPLE_SCALE;
      const phaseShift = state.wavePhase / (Math.PI * 2) * visLambda;
      const paddleX = tankL + 0.35 + Math.sin(state.wavePhase) * 0.08;
      const edge = lab.toScreen(barrierX, tankTop);
      const bottom = lab.toScreen(tankR, tankBot);
      const cols = 105;
      const rows = 80;
      const field = apertureField(2 * halfW, visLambda, rows, cols,
        tankR - barrierX, tankTop - tankBot, (tankTop + tankBot) * 0.5);
      const cos = Math.cos(state.wavePhase);
      const sin = Math.sin(state.wavePhase);
      if (field.surface && field.image) {
        const pixels = field.image.data;
        for (let i = 0; i < field.real.length; i++) {
          const height = field.real[i] * cos + field.imaginary[i] * sin;
          const tone = clamp(0.49 + height * 0.68, 0, 1);
          pixels[4 * i] = 8 + 168 * tone ** 2;
          pixels[4 * i + 1] = 31 + 195 * tone;
          pixels[4 * i + 2] = 54 + 183 * tone;
          pixels[4 * i + 3] = 255;
        }
        field.surfaceCtx.putImageData(field.image, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(field.surface, edge.x, edge.y, bottom.x - edge.x, bottom.y - edge.y);
      } else {
        const colors = ['#0c263e', '#103953', '#15516b', '#22778b', '#4ba3b4', '#94e2ed'];
        const dx = (bottom.x - edge.x) / cols;
        const dy = (bottom.y - edge.y) / rows;
        for (let i = 0; i < field.real.length; i++) {
          const height = field.real[i] * cos + field.imaginary[i] * sin;
          ctx.fillStyle = colors[clamp(Math.floor(3 + height * 5.3), 0, colors.length - 1)];
          ctx.fillRect(edge.x + (i % cols) * dx, edge.y + Math.floor(i / cols) * dy, dx + 0.2, dy + 0.2);
        }
      }

      // Plane crests and troughs meet the aperture field at the same phase.
      for (let wx = barrierX + phaseShift - 0.5 * visLambda; wx >= paddleX; wx -= 0.5 * visLambda) {
        if (wx >= barrierX) continue;
        const top = lab.toScreen(wx, tankTop);
        const end = lab.toScreen(wx, tankBot);
        const crest = Math.cos(2 * Math.PI * (wx - barrierX) / visLambda - state.wavePhase) > 0;
        ctx.strokeStyle = crest ? '#b9eff7' : '#276185';
        ctx.lineWidth = crest ? 2 : 1.3;
        ctx.setLineDash(crest ? [] : [3, 4]);
        ctx.beginPath();
        ctx.moveTo(top.x, top.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Motorized linear wave-generator paddle on left
      const padT = lab.toScreen(paddleX, tankTop - 0.12);
      const padB = lab.toScreen(paddleX, tankBot + 0.12);
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(padT.x - 5, padT.y, 10, padB.y - padT.y, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Multi-layer anodized aluminum ripple tank outer bezel with inner glass bevel
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.roundRect(pTL.x, pTL.y + 2, tankW, tankH, 9);
      ctx.stroke();
      ctx.strokeStyle = lab.isDark ? '#475569' : '#334155';
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      ctx.roundRect(pTL.x, pTL.y, tankW, tankH, 8);
      ctx.stroke();
      ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.38)' : 'rgba(226, 232, 240, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(pTL.x + 1.5, pTL.y + 1.5, tankW - 3, tankH - 3, 7);
      ctx.stroke();

      // Anodized barrier jaws with beveled brass edge highlights
      const drawJaw = (y1, y2) => {
        const j1 = lab.toScreen(barrierX, y1);
        const j2 = lab.toScreen(barrierX, y2);
        const jawGrad = ctx.createLinearGradient(j1.x - 7, 0, j1.x + 7, 0);
        jawGrad.addColorStop(0, '#64748b');
        jawGrad.addColorStop(0.45, '#1e293b');
        jawGrad.addColorStop(1, '#090d16');
        ctx.fillStyle = jawGrad;
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.3;
        ctx.fillRect(j1.x - 7, j1.y, 14, j2.y - j1.y);
        ctx.strokeRect(j1.x - 7, j1.y, 14, j2.y - j1.y);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.fillRect(j1.x - 5.5, j1.y + 1, 2, Math.max(0, j2.y - j1.y - 2));
      };
      drawJaw(tankTop - 0.05, halfW);
      drawJaw(-halfW, tankBot + 0.05);
      ctx.restore();

      // Direct draggable handle on top slit jaw to adjust slit width w
      lab.registerHandle('slit_width', barrierX, halfW, (_wx, wy) => {
        const nw = clamp(Math.round(Math.abs(wy) * 10 / RIPPLE_SCALE) / 5, 0.4, 3.6);
        state.w = nw;
        if (state.syncUI) state.syncUI();
      }, { radius: 18, color: PALETTE.amber, hint: 'Yarık Genişliği' });

      lab.queueLabel('Dalga Üreteci', tankL + 0.65, tankTop + 0.25, { color: PALETTE.amber });
      lab.queueLabel(`Yarık: ${fmt(state.w, 1)} cm`, barrierX, tankTop + 0.25, { color: PALETTE.amber });

    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([1.52, 6.24, 8.08], [0, 0.35, 0]);
      vp.makeStudioBench(9.4, 5.0, -0.11);

      const glassMat = pbrMat(vp, 'glass');
      const ironMat = pbrMat(vp, 'castIron');
      const darkMat = pbrMat(vp, 'darkSteel');
      const steelMat = pbrMat(vp, 'steel');
      const brassMat = pbrMat(vp, 'brass');
      const root = new THREE.Group();
      vp.simRoot.add(root);

      // Grounded cast-iron diffraction ripple tank with deep abyssal floor bed & leveling feet
      addContactAO(vp, root, 0, -0.105, 0, 9.16, 4.86);
      const tray = new THREE.Mesh(vp.track(new THREE.BoxGeometry(8.86, 0.18, 4.66)), ironMat);
      tray.position.set(0, 0.0, 0);
      tray.castShadow = true;
      tray.receiveShadow = true;
      const innerBed = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(8.46, 0.03, 4.30)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x082032, roughness: 0.72, metalness: 0.12 }))
      );
      innerBed.position.set(0, 0.10, 0);
      innerBed.receiveShadow = true;
      const frontRuler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(8.2, 0.018, 0.16)), pbrMat(vp, 'ruler'));
      frontRuler.position.set(0, 0.095, 2.30);
      const beach = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.38, 4.24)), darkMat);
      beach.position.set(4.14, 0.30, 0);
      root.add(tray, innerBed, frontRuler, beach);

      // 4 clear glass walls + dark-steel vertical corner posts, brass finial nuts & perimeter rim rails
      const wallFBGeo = vp.track(new THREE.BoxGeometry(8.72, 0.76, 0.065));
      const wallLRGeo = vp.track(new THREE.BoxGeometry(0.065, 0.76, 4.52));
      const wallF = new THREE.Mesh(wallFBGeo, glassMat); wallF.position.set(0, 0.46, 2.26);
      const wallB = new THREE.Mesh(wallFBGeo, glassMat); wallB.position.set(0, 0.46, -2.26);
      const wallL = new THREE.Mesh(wallLRGeo, glassMat); wallL.position.set(-4.36, 0.46, 0);
      const wallR = new THREE.Mesh(wallLRGeo, glassMat); wallR.position.set(4.36, 0.46, 0);
      root.add(wallF, wallB, wallL, wallR);

      const postGeo = vp.track(new THREE.BoxGeometry(0.16, 0.86, 0.16));
      const nutGeo = vp.track(new THREE.CylinderGeometry(0.056, 0.056, 0.05, 6));
      const footGeo = vp.track(new THREE.CylinderGeometry(0.14, 0.17, 0.04, 16));
      for (const sx of [-4.38, 4.38]) {
        for (const sz of [-2.28, 2.28]) {
          const post = new THREE.Mesh(postGeo, darkMat);
          post.position.set(sx, 0.48, sz);
          post.castShadow = true;
          post.receiveShadow = true;
          const nut = new THREE.Mesh(nutGeo, brassMat);
          nut.position.set(sx, 0.935, sz);
          const foot = new THREE.Mesh(footGeo, brassMat);
          foot.position.set(sx * 0.94, -0.09, sz * 0.92);
          root.add(post, nut, foot);
        }
      }
      const rimFBGeo = vp.track(new THREE.BoxGeometry(8.84, 0.055, 0.11));
      const rimLRGeo = vp.track(new THREE.BoxGeometry(0.11, 0.055, 4.64));
      for (const ry of [0.11, 0.865]) {
        const rF = new THREE.Mesh(rimFBGeo, steelMat); rF.position.set(0, ry, 2.27);
        const rB = new THREE.Mesh(rimFBGeo, steelMat); rB.position.set(0, ry, -2.27);
        const rL = new THREE.Mesh(rimLRGeo, steelMat); rL.position.set(-4.37, ry, 0);
        const rR = new THREE.Mesh(rimLRGeo, steelMat); rR.position.set(4.37, ry, 0);
        rF.castShadow = true; rB.castShadow = true;
        root.add(rF, rB, rL, rR);
      }

      // Adjustable slit-aperture overhead clamp bridge & micrometer brass knobs at x = -1.2
      const barrierX = -1.2;
      for (const sz of [-2.28, 2.28]) {
        const clampPost = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.28, 0.24, 0.22)), darkMat);
        clampPost.position.set(barrierX, 0.95, sz);
        clampPost.castShadow = true;
        const thumb = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.082, 0.082, 0.09, 16)), brassMat);
        thumb.position.set(barrierX, 1.11, sz);
        root.add(clampPost, thumb);
      }
      for (const gx of [-0.075, 0.075]) {
        const rod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.024, 0.024, 4.68, 12)), steelMat);
        rod.rotation.x = Math.PI / 2;
        rod.position.set(barrierX + gx, 1.00, 0);
        rod.castShadow = true;
        root.add(rod);
      }

      const jawTop = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 0.78, 1.0)), brassMat);
      const jawBot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.18, 0.78, 1.0)), brassMat);
      jawTop.castShadow = true; jawTop.receiveShadow = true;
      jawBot.castShadow = true; jawBot.receiveShadow = true;
      const saddleGeo = vp.track(new THREE.BoxGeometry(0.26, 0.12, 0.22));
      const jawCapTop = new THREE.Mesh(saddleGeo, darkMat);
      const jawCapBot = new THREE.Mesh(saddleGeo, darkMat);
      const jawTipGeo = vp.track(new THREE.BoxGeometry(0.20, 0.80, 0.045));
      const jawTipTop = new THREE.Mesh(jawTipGeo, steelMat);
      const jawTipBot = new THREE.Mesh(jawTipGeo, steelMat);
      root.add(jawTop, jawBot, jawCapTop, jawCapBot, jawTipTop, jawTipBot);

      // Reciprocating motor-driven wave dipper paddle on left edge
      const motorMount = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.32, 0.28, 1.05)), ironMat);
      motorMount.position.set(-4.36, 0.96, 0);
      motorMount.castShadow = true;
      const motorCyl = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.17, 0.17, 0.44, 20)), darkMat);
      motorCyl.rotation.z = Math.PI / 2;
      motorCyl.position.set(-4.36, 1.16, 0);
      motorCyl.castShadow = true;
      const motorBand = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.175, 0.02, 10, 22)), brassMat);
      motorBand.rotation.y = Math.PI / 2;
      motorBand.position.set(-4.36, 1.16, 0);
      const motorLed = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.038, 10, 10)), pbrMat(vp, 'glow', 0xf59e0b));
      motorLed.position.set(-4.32, 1.05, 0.42);
      const motorCam = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.11, 0.045, 16)), brassMat);
      motorCam.rotation.z = Math.PI / 2;
      motorCam.position.set(-4.11, 1.16, 0);
      root.add(motorMount, motorCyl, motorBand, motorLed, motorCam);

      const paddle = new THREE.Group();
      const paddleBlade = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.14, 0.72, 4.18)), steelMat);
      paddleBlade.castShadow = true;
      paddleBlade.receiveShadow = true;
      const paddleCap = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.20, 0.08, 4.24)), brassMat);
      paddleCap.position.y = 0.37;
      paddle.add(paddleBlade, paddleCap);
      for (const lz of [-1.45, 0, 1.45]) {
        const arm = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.026, 0.026, 0.56, 10)), steelMat);
        arm.rotation.z = Math.PI / 2;
        arm.position.set(-0.28, 0.41, lz);
        paddle.add(arm);
      }
      paddle.position.set(-3.9, 0.5, 0);
      root.add(paddle);

      // Smooth vertex-colored shaded undulating water surface (deep troughs -> glowing cyan crests)
      const nx = 64;
      const nz = 36;
      const waterGeo = vp.track(new THREE.PlaneGeometry(8.2, 4.2, nx, nz));
      waterGeo.rotateX(-Math.PI / 2);
      waterGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(waterGeo.attributes.position.count * 3), 3));
      const waterMat = vp.track(new THREE.MeshStandardMaterial({
        vertexColors: true, roughness: 0.18, metalness: 0.08, transparent: true, opacity: 0.90, side: THREE.DoubleSide
      }));
      const water = new THREE.Mesh(waterGeo, waterMat);
      water.position.set(0, 0.45, 0);
      water.receiveShadow = true;
      root.add(water);

      const ctx3D = { jawTop, jawBot, jawCapTop, jawCapBot, jawTipTop, jawTipBot, motorCam, paddle, waterGeo };
      this._ctx3D = ctx3D;
      return ctx3D;
    const _simPtLight = new THREE.PointLight(0xfb923c, 0.9, 10);
    _simPtLight.position.set(1.8, 2.8, 2.4);
    root.add(_simPtLight);
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D || !ctx3D.waterGeo) return;
      const halfW = state.w * 0.72 * 0.5;
      const tankHalfZ = 2.1;
      const jawLen = Math.max(0.2, tankHalfZ - halfW);
      const barrierX = -1.2;

      ctx3D.jawTop.scale.z = jawLen;
      ctx3D.jawTop.position.set(barrierX, 0.54, -(halfW + jawLen * 0.5));
      ctx3D.jawBot.scale.z = jawLen;
      ctx3D.jawBot.position.set(barrierX, 0.54, (halfW + jawLen * 0.5));
      if (ctx3D.jawCapTop && ctx3D.jawCapBot) {
        ctx3D.jawCapTop.position.set(barrierX, 0.98, -(halfW + jawLen * 0.5));
        ctx3D.jawCapBot.position.set(barrierX, 0.98, (halfW + jawLen * 0.5));
      }
      if (ctx3D.jawTipTop && ctx3D.jawTipBot) {
        ctx3D.jawTipTop.position.set(barrierX, 0.54, -halfW);
        ctx3D.jawTipBot.position.set(barrierX, 0.54, halfW);
      }
      ctx3D.paddle.position.x = -3.9 + Math.sin(state.wavePhase) * 0.08;
      if (ctx3D.motorCam) ctx3D.motorCam.rotation.x = state.wavePhase;

      const effLambda = rippleWavelength(state);
      const k = (2 * Math.PI) / (effLambda * 0.72);
      const pos = ctx3D.waterGeo.attributes.position;
      const col = ctx3D.waterGeo.attributes.color;
      const sources = [-0.75, -0.375, 0, 0.375, 0.75].map((s) => s * halfW);

      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const lz = pos.getZ(i);
        let y = 0;
        if (lx <= barrierX) {
          y = 0.14 * Math.cos(k * (lx - barrierX) - state.wavePhase);
        } else {
          let sum = 0;
          for (const sz of sources) {
            const r = Math.hypot(lx - barrierX, lz - sz);
            sum += Math.cos(k * r - state.wavePhase) / Math.sqrt(r + 0.5);
          }
          y = 0.16 * (sum / sources.length);
        }
        pos.setY(i, y);
        if (col) {
          const u = clamp(y / 0.15, -1, 1);
          if (u >= 0) {
            col.setXYZ(i, 0.055 + 0.80 * u, 0.62 + 0.35 * u, 0.86 + 0.14 * u);
          } else {
            const t = -u;
            col.setXYZ(i, 0.055 * (1 - 0.5 * t), 0.62 - 0.36 * t, 0.86 - 0.42 * t);
          }
        }
      }
      pos.needsUpdate = true;
      if (col) col.needsUpdate = true;
      ctx3D.waterGeo.computeVertexNormals();
    },
    render3D(vp, ctxOrState, maybeState) {
      const { ctx3D, state } = resolve3DRenderArgs(this, vp, ctxOrState, maybeState, 'waterGeo');
      if (ctx3D && state) this.update3D(vp, ctx3D, state);
    },
    measure(state) {
      const effLambda = rippleWavelength(state);
      const speed = effLambda * state.freq;
      const ratio = effLambda / state.w;
      const minimumAngle = ratio <= 1 ? rad2deg(Math.asin(ratio)) : null;
      const status = ratio >= 1.0 ? 'Çok Belirgin Kırınım' : ratio >= 0.5 ? 'Orta Düzey Kırınım' : 'Zayıf Kırınım';

      const calcI = (deg) => sincSquared(Math.PI * Math.sin(deg2rad(deg)) / ratio);

      return {
        metrics: [
          { label: 'Dalga Boyu', value: fmt(effLambda, 2), unit: 'cm' },
          { label: 'Dalga Sürati (v)', value: fmt(speed, 2), unit: 'cm/s' },
          { label: 'Dalga Boyu / Yarık', value: fmt(ratio, 2), unit: '' },
          { label: 'İlk Minimum', value: minimumAngle === null ? 'Oluşmaz' : fmt(minimumAngle, 1), unit: minimumAngle === null ? '' : '°' },
          { label: 'Kırınım Durumu', value: status, unit: '' }
        ],
        headers: ['Yarık (cm)', 'Dalga Boyu (cm)', 'Frekans (Hz)', 'Sürat (cm/s)', 'İlk Minimum (°)'],
        row: [fmt(state.w, 2), fmt(effLambda, 2), fmt(state.freq, 1), fmt(speed, 2), minimumAngle === null ? '—' : fmt(minimumAngle, 1)],
        plot: {
          title: 'Açısal Şiddet Dağılımı',
          xLabel: 'Açı (°)',
          yLabel: 'Bağıl şiddet',
          xMin: -90,
          xMax: 90,
          yMin: 0,
          yMax: 1.08,
          color: PALETTE.cyan,
          curveFn: calcI,
          point: minimumAngle === null ? null : { x: minimumAngle, y: calcI(minimumAngle) }
        }
      };
    }
  },

  // =========================================================================
  // FİZ.12.3.4 — Işıkta Tek Yarıkta Kırınım Deneyi
  // =========================================================================
  {
    code: 'FİZ.12.3.4',
    grade: 12,
    theme: 'Dalgalar',
    mode: '2d',
    supports3D: true,
    title: 'Işıkta Kırınım ve Tek Yarık Deneyi',
    skill: 'FBAB7 • Deney Yapma',
    outcome: 'Tek renkli ışığın dar bir yarıktan geçerken oluşturduğu kırınım desenini ve merkezî aydınlık saçak genişliğinin yarık genişliği, dalga boyu ve ekran uzaklığına bağlılığını deneyle belirler.',
    context: 'Lazer ışığı mikrometrik tek yarıktan geçirildiğinde ekranda keskin bir gölge yerine merkezde en geniş ve en parlak ana saçak ile yanlarda azalan parlaklıkta kırınım saçakları oluşturur.',
    steps: [
      'Tahmin Et: Tek bir yarığı daralttıkça ekrandaki merkezî aydınlık saçak daralır mı, yoksa genişler mi?',
      'Gözle: Yarık genişliğini küçült; dalga boyu ve ekran uzaklığını değiştirip merkezî saçak genişliğini yan saçaklarla karşılaştır.',
      'Açıkla: Yarık genişliğiyle merkezî aydınlık bölgenin genişliği arasında nasıl bir ilişki var?'
    ],
    misconception: 'Yarık daraltıldıkça ekrandaki aydınlık bölgenin de daralacağı düşünülür; oysa ışık dalga özelliği gereği dar yarıktan daha geniş açıya kırılarak merkezî saçağı büyütür.',
    boundary: 'Fraunhofer uzak alan kırınım modeli kullanılmıştır. Düzenek çizimi şematiktir.',
    legend: [
      { color: PALETTE.red, label: 'Lazer Demeti' },
      { color: PALETTE.emerald, label: 'Işık Şiddeti Dağılımı' },
      { color: PALETTE.cyan, label: 'Merkezî Aydınlık' }
    ],
    controls: [
      { id: 'lambda', label: 'Dalga Boyu', min: 380, max: 720, step: 5, default: 530, unit: 'nm' },
      { id: 'w', label: 'Yarık Genişliği', min: 0.06, max: 0.36, step: 0.02, default: 0.14, unit: 'mm' },
      { id: 'L', label: 'Ekran Uzaklığı', min: 0.8, max: 2.8, step: 0.1, default: 1.6, unit: 'm' }
    ],
    presets: [
      { label: 'Yeşil Lazer', values: { lambda: 530, w: 0.14, L: 1.6 } },
      { label: 'Dar Yarık', values: { lambda: 650, w: 0.08, L: 2.2 } },
      { label: 'Geniş Yarık', values: { lambda: 420, w: 0.32, L: 1.2 } }
    ],
    probe: {
      question: 'Tek yarıkta kırınım deneyinde yarık genişliği yarıya indirilirse merkezî aydınlık saçağın genişliği nasıl değişir?',
      options: [
        'Yarıya iner.',
        'Değişmez.',
        'İki katına çıkar.',
        'Dört katına çıkar.'
      ],
      correct: 2,
      explanation: 'Işıkta tek yarık kırınımında saçak genişliği yarık genişliğiyle ters orantılıdır; yarık yarıya daraltıldığında kırınım artar ve merkezî saçak iki katına genişler.'
    },
    init(state) {
      state.tPhase = 0;
    },
    update(state, dt) {
      state.tPhase = (state.tPhase + dt * 3.0) % (Math.PI * 20);
    },
    render2D(lab, state) {
      lab.setView(0.75, 0, 13, '', 6.9);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const waveColor = wavelengthToColor(state.lambda);
      const barrierX = -2.1;
      const screenX = 1.4 + (state.L - 0.8) * 0.9;

      // Precision graduated optical bench rail
      lab.drawLabBench(-2.8, -5.8, screenX + 2.4, { thickness: 0.36, ticks: true });

      // Machined rail post mounts
      const drawMount = (wx, topY) => {
        const pT = lab.toScreen(wx, topY);
        const pB = lab.toScreen(wx, -2.8);
        ctx.save();
        const postGrad = ctx.createLinearGradient(pT.x - 4, 0, pT.x + 4, 0);
        postGrad.addColorStop(0, '#334155');
        postGrad.addColorStop(0.45, '#e2e8f0');
        postGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = postGrad;
        ctx.fillRect(pT.x - 3.5, pT.y, 7, pB.y - pT.y - 8);
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(pB.x - 14, pB.y - 10, 28, 10, [3, 3, 0, 0]);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };
      drawMount(-5.35, -0.15);
      drawMount(barrierX, -2.55);
      drawMount(screenX + 0.18, -2.55);

      // Volumetric laser beam glow & incident rays
      const bL = lab.toScreen(-5.05, 0);
      const bR = lab.toScreen(barrierX - 0.06, 0);
      const bHalf = 0.72 * lab.scale;
      ctx.save();
      const bGrad = ctx.createLinearGradient(0, bL.y - bHalf, 0, bL.y + bHalf);
      bGrad.addColorStop(0, 'rgba(0,0,0,0)');
      bGrad.addColorStop(0.3, waveColor);
      bGrad.addColorStop(0.7, waveColor);
      bGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bGrad;
      ctx.globalAlpha = lab.isDark ? 0.2 : 0.13;
      ctx.fillRect(bL.x, bL.y - bHalf, bR.x - bL.x, bHalf * 2);
      ctx.restore();

      [-0.55, 0, 0.55].forEach((ry) => {
        lab.drawLightRay(-5.05, ry, barrierX - 0.08, ry, { color: waveColor });
      });
      // Animated coherent wavefronts marching toward the slit + Huygens arcs after the slit
      const tPh = Number(state.tPhase || 0);
      ctx.save();
      ctx.strokeStyle = waveColor;
      ctx.lineWidth = 1.5;
      const wfStep = 0.42;
      const wfOff = ((tPh / (Math.PI * 2)) % 1) * wfStep;
      for (let wx = -4.95 + wfOff; wx < barrierX - 0.14; wx += wfStep) {
        const p1 = lab.toScreen(wx, 0.66);
        const p2 = lab.toScreen(wx, -0.66);
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      const spSlit = lab.toScreen(barrierX + 0.05, 0);
      const maxArcR = Math.max(0.4, (screenX - barrierX - 0.15) * lab.scale);
      const arcStep = 0.48 * lab.scale;
      const arcOff = ((tPh / (Math.PI * 2)) % 1) * arcStep;
      for (let r = arcOff + 10; r < maxArcR; r += arcStep) {
        ctx.globalAlpha = clamp(0.36 * (1 - r / (maxArcR * 1.15)), 0.05, 0.36);
        ctx.beginPath();
        ctx.arc(spSlit.x, spSlit.y, r, -0.52, 0.52);
        ctx.stroke();
      }
      ctx.restore();
      lab.drawLaserHousing(-5.15, 0, 0, waveColor);

      // Adjustable single-slit micrometer jaws
      const slitHalf = 0.08 + state.w * 1.15;
      const bT1 = lab.toScreen(barrierX, 2.7);
      const bT2 = lab.toScreen(barrierX, slitHalf);
      const bB1 = lab.toScreen(barrierX, -slitHalf);
      const bB2 = lab.toScreen(barrierX, -2.7);
      ctx.save();
      const jawGrad = ctx.createLinearGradient(bT1.x - 6, 0, bT1.x + 6, 0);
      jawGrad.addColorStop(0, '#475569');
      jawGrad.addColorStop(0.5, '#1e293b');
      jawGrad.addColorStop(1, '#09090b');
      ctx.fillStyle = jawGrad;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.fillRect(bT1.x - 5, bT1.y, 10, bT2.y - bT1.y);
      ctx.strokeRect(bT1.x - 5, bT1.y, 10, bT2.y - bT1.y);
      ctx.fillRect(bB1.x - 5, bB1.y, 10, bB2.y - bB1.y);
      ctx.strokeRect(bB1.x - 5, bB1.y, 10, bB2.y - bB1.y);

      const spC = lab.toScreen(barrierX, 0);
      const sGlow = ctx.createRadialGradient(spC.x, spC.y, 1, spC.x, spC.y, 14);
      sGlow.addColorStop(0, '#ffffff');
      sGlow.addColorStop(0.45, waveColor);
      sGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sGlow;
      ctx.beginPath();
      ctx.arc(spC.x, spC.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Interactive handle to adjust single slit width directly
      lab.registerHandle('single_slit_w', barrierX, slitHalf, (_wx, wy) => {
        const half = clamp(Math.abs(wy), 0.14, 0.52);
        const nw = clamp(Math.round(((half - 0.08) / 1.15) * 50) / 50, 0.06, 0.36);
        state.w = nw;
        if (state.syncUI) state.syncUI();
      }, { radius: 16, color: PALETTE.amber, hint: 'Yarık Mikrometresi' });

      // Diffracted real rays reaching the screen (never dashed — dashed is reserved for virtual extensions)
      [-1.8, -0.9, 0, 0.9, 1.8].forEach((ty) => {
        lab.drawLightRay(barrierX + 0.05, 0, screenX - 0.06, ty, {
          color: waveColor, dashed: false, chevron: ty === 0
        });
      });

      const profile = singleSlitProfile(state);
      lab.drawFringeScreen(screenX, 2.65, { ...profile, color: waveColor, markerMm: profile.minimumMm });
      lab.queueLabel(`Yarık: ${fmt(state.w, 2)} mm`, barrierX, 2.95, { color: PALETTE.amber });
      lab.queueLabel(`Merkezî saçak: ${fmt(2 * profile.minimumMm, 2)} mm`, screenX, 2.97, { color: PALETTE.cyan });
      lab.queueLabel(`±${fmt(profile.extentMm, 1)} mm`, screenX + 0.6, -3.03, { color: c.textMuted });
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([-2.9, 4.1, 6.6], [0.15, 0.75, 0]);
      vp.makeStudioBench(8.8, 3.8, 0);
      const ironMat = pbrMat(vp, 'castIron');
      const darkMat = pbrMat(vp, 'darkSteel');
      const steelMat = pbrMat(vp, 'steel');
      const brassMat = pbrMat(vp, 'brass');
      const copperMat = pbrMat(vp, 'copper');
      const addSolid = (geo, mat, x, y, z, parent = vp.simRoot, cast = true) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = cast;
        m.receiveShadow = true;
        parent.add(m);
        return m;
      };

      // Cast-iron optical breadboard table, brass edge trims, twin translation rails & ruler
      const rail = addSolid(vp.track(new THREE.BoxGeometry(7.84, 0.14, 3.22)), ironMat, 0.2, 0.07, 0);
      addContactAO(vp, vp.simRoot, 0.2, 0.004, 0, 8.16, 3.52);
      for (const ez of [-1.61, 1.61]) {
        addSolid(vp.track(new THREE.BoxGeometry(7.88, 0.036, 0.05)), brassMat, 0.2, 0.135, ez, vp.simRoot, false);
      }
      for (const rz of [-1.09, 1.09]) {
        const gRail = addSolid(vp.track(new THREE.CylinderGeometry(0.032, 0.032, 7.64, 14)), steelMat, 0.2, 0.165, rz);
        gRail.rotation.z = Math.PI / 2;
      }
      addSolid(vp.track(new THREE.BoxGeometry(7.35, 0.016, 0.14)), pbrMat(vp, 'ruler'), 0.2, 0.148, 1.44, vp.simRoot, false);
      const boltGeo = vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.036, 6));
      for (const bx of [-3.54, 3.94]) {
        for (const bz of [-1.42, 1.42]) addSolid(boltGeo, steelMat, bx, 0.154, bz, vp.simRoot, false);
      }

      // Tunable laboratory laser source with cooling fins, collar mount & collimator nozzle
      addSolid(vp.track(new THREE.BoxGeometry(0.76, 0.08, 0.64)), ironMat, -2.95, 0.18, 0);
      addContactAO(vp, vp.simRoot, -2.95, 0.144, 0, 0.98, 0.84);
      for (const lx of [-3.22, -2.68]) {
        for (const lz of [-0.22, 0.22]) addSolid(boltGeo, brassMat, lx, 0.232, lz, vp.simRoot, false);
      }
      const laserPost = addSolid(vp.track(new THREE.CylinderGeometry(0.072, 0.105, 0.50, 16)), brassMat, -2.95, 0.44, 0);
      addSolid(vp.track(new THREE.CylinderGeometry(0.11, 0.115, 0.08, 16)), darkMat, -2.95, 0.45, 0);
      const laserBody = addSolid(vp.track(new THREE.CylinderGeometry(0.18, 0.18, 0.96, 24)), darkMat, -2.95, 0.72, 0);
      laserBody.rotation.z = Math.PI / 2;
      const finGeo = vp.track(new THREE.TorusGeometry(0.205, 0.022, 8, 26));
      for (const fx of [-3.26, -3.14, -3.02, -2.90, -2.78, -2.66]) {
        const fin = addSolid(finGeo, steelMat, fx, 0.72, 0, vp.simRoot, false);
        fin.rotation.y = Math.PI / 2;
      }
      const rearCap = addSolid(vp.track(new THREE.CylinderGeometry(0.16, 0.18, 0.10, 20)), ironMat, -3.47, 0.72, 0);
      rearCap.rotation.z = Math.PI / 2;
      const pwrLed = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(0.028, 10, 8)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.85, roughness: 0.2 }))
      );
      pwrLed.position.set(-3.46, 0.79, 0.11);
      vp.simRoot.add(pwrLed);
      const nozzle = addSolid(vp.track(new THREE.CylinderGeometry(0.125, 0.165, 0.12, 20)), brassMat, -2.44, 0.72, 0);
      nozzle.rotation.z = Math.PI / 2;
      const laserEmitMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.0 }));
      const laserEmit = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.095, 14, 12)), laserEmitMat);
      laserEmit.position.set(-2.38, 0.72, 0);
      vp.simRoot.add(laserEmit);
      const inputBeamMat = vp.track(new THREE.MeshBasicMaterial({ color: 0x22c55e }));
      const inputBeam = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.83, 0.024, 0.10)), inputBeamMat);
      inputBeam.position.set(-2.01, 0.72, 0);
      const inputGlowMat = vp.track(new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.28, depthWrite: false }));
      const inputGlow = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.82, 0.068, 0.18)), inputGlowMat);
      inputGlow.position.set(-2.01, 0.72, 0);
      vp.simRoot.add(inputBeam, inputGlow);

      // Fixed micrometer portal gantry & twin sliding brass knife-edge slit barriers
      const makeSlitJaw = (edgeSign) => {
        const jaw = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10, 1.35, 1.5)), brassMat);
        jaw.castShadow = true;
        jaw.receiveShadow = true;
        addSolid(vp.track(new THREE.BoxGeometry(0.13, 1.36, 0.08)), steelMat, 0, 0, edgeSign * 0.73, jaw, false);
        addSolid(vp.track(new THREE.BoxGeometry(0.15, 0.08, 1.48)), darkMat, 0, 0.65, 0, jaw, false);
        vp.simRoot.add(jaw);
        return jaw;
      };
      const barrierTop = makeSlitJaw(1);
      const barrierBot = makeSlitJaw(-1);
      for (const z of [-1.52, 1.52]) {
        addSolid(vp.track(new THREE.BoxGeometry(0.46, 0.09, 0.34)), darkMat, -1.60, 0.185, z * 0.88);
        addSolid(vp.track(new THREE.BoxGeometry(0.16, 1.48, 0.12)), darkMat, -1.60, 0.90, z);
        addContactAO(vp, vp.simRoot, -1.60, 0.144, z * 0.88, 0.64, 0.52);
      }
      addSolid(vp.track(new THREE.BoxGeometry(0.18, 0.09, 3.22)), ironMat, -1.60, 1.66, 0);
      // Differential micrometer adjuster drum mounted on front gantry cheek
      const micro = addSolid(vp.track(new THREE.CylinderGeometry(0.068, 0.075, 0.34, 16)), copperMat, -1.60, 0.85, 1.72);
      micro.rotation.x = Math.PI / 2;
      const microKnob = addSolid(vp.track(new THREE.CylinderGeometry(0.088, 0.088, 0.14, 18)), brassMat, -1.60, 0.85, 1.92);
      microKnob.rotation.x = Math.PI / 2;

      const nx = 44, nz = 36;
      const surfGeo = vp.track(new THREE.PlaneGeometry(4.2, 3.0, nx, nz));
      surfGeo.rotateX(-Math.PI / 2);
      const surfMat = vp.track(new THREE.MeshStandardMaterial({
        color: 0x22c55e, wireframe: true, transparent: true, opacity: 0.75
      }));
      const surf = new THREE.Mesh(surfGeo, surfMat);
      surf.position.set(0.6, 0.65, 0);
      vp.simRoot.add(surf);

      // Framed sliding viewing screen carriage with rail rider shoes, gussets & readout risers
      const screen = new THREE.Group();
      addSolid(vp.track(new THREE.BoxGeometry(0.14, 1.65, 3.2)), darkMat, 0, 0, 0, screen);
      for (const sy of [-0.82, 0.82]) addSolid(vp.track(new THREE.BoxGeometry(0.19, 0.055, 3.26)), brassMat, 0, sy, 0, screen, false);
      for (const sz of [-1.61, 1.61]) addSolid(vp.track(new THREE.BoxGeometry(0.19, 1.70, 0.055)), ironMat, 0, 0, sz, screen, false);
      const thumbGeo = vp.track(new THREE.CylinderGeometry(0.052, 0.052, 0.12, 14));
      for (const z of [-1.09, 1.09]) {
        addSolid(vp.track(new THREE.BoxGeometry(0.56, 0.13, 0.44)), ironMat, 0.04, -0.76, z, screen);
        const tk = addSolid(thumbGeo, brassMat, 0.04, -0.75, z + Math.sign(z) * 0.26, screen, false);
        tk.rotation.x = Math.PI / 2;
        const gusset = addSolid(vp.track(new THREE.BoxGeometry(0.07, 0.68, 0.07)), darkMat, 0.22, -0.48, z, screen, false);
        gusset.rotation.z = 0.52;
        addContactAO(vp, screen, 0.04, -0.805, z, 0.78, 0.66);
      }
      for (const rz of [-0.58, 0.58]) {
        addSolid(vp.track(new THREE.CylinderGeometry(0.026, 0.03, 0.24, 10)), steelMat, 0, 0.94, rz + 0.1, screen, false);
      }
      const fringes = addOpticalFringePlate(vp, screen, 2.99, 1.45);
      fringes.front.position.x = -0.073;
      vp.simRoot.add(screen);
      const readout = addInstrumentDisplay(vp, vp.simRoot, [2.0, 2.05, 0.1], 2.0, 0.47);

      const ctx3D = { rail, laserPost, laserBody, surf, surfGeo, surfMat, barrierTop, barrierBot, laserEmitMat, inputBeamMat, inputGlowMat, screen, fringes, readout };
      this._ctx3D = ctx3D;
      const _simPtLight = new THREE.PointLight(0x93c5fd, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      vp.simRoot.add(_simPtLight);
      return ctx3D;
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D || !ctx3D.surfGeo) return;
      const waveCol = wavelengthToColor(state.lambda);
      ctx3D.surfMat.color.set(waveCol);
      ctx3D.inputBeamMat?.color.set(waveCol);
      ctx3D.inputGlowMat?.color.set(waveCol);
      if (ctx3D.laserEmitMat) {
        ctx3D.laserEmitMat.color.set(waveCol);
        ctx3D.laserEmitMat.emissive.set(waveCol);
      }
      const halfSlit = 0.08 + state.w * 0.9;
      ctx3D.barrierTop.position.set(-1.6, 0.85, -(halfSlit + 0.75));
      ctx3D.barrierBot.position.set(-1.6, 0.85, (halfSlit + 0.75));
      const screenX=1.12+0.68*state.L;
      ctx3D.screen.position.set(screenX,0.95,0);
      const length=screenX+1.52;
      ctx3D.surf.position.x=-1.56+length/2;
      ctx3D.surf.scale.x=length/4.2;
      const profile=singleSlitProfile(state);
      ctx3D.fringes.paint([state.lambda,state.w,state.L].join('/'),{
        ...profile,markerMm:profile.minimumMm,color:waveCol
      });
      ctx3D.readout.sprite.position.x=screenX;
      const value=fmt(2*profile.minimumMm,2);
      ctx3D.readout.paint(value,g=>{
        g.fillStyle='#d6f9ef';
        g.font='650 42px system-ui';
        g.fillText(`Merkezî saçak  ${value} mm`,25,78,462);
      });

      const k = 9.0 / (0.6 + ((state.lambda - 380) / 340) * 0.7);
      const lScale = clamp(0.75 + Number(state.L || 1.6) * 0.22, 0.85, 1.35);
      const pos = ctx3D.surfGeo.attributes.position;
      const slitPts = [-0.6, 0, 0.6].map((f) => f * halfSlit);
      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const lz = pos.getZ(i) / lScale;
        const dx = (lx + 2.1) * length / 4.2;
        let sum = 0;
        for (const sz of slitPts) {
          const r = Math.hypot(dx, lz - sz);
          sum += Math.sin(k * r - state.tPhase) / Math.sqrt(r + 0.45);
        }
        pos.setY(i, 0.16 * (sum / slitPts.length));
      }
      pos.needsUpdate = true;
    },
    render3D(vp, ctxOrState, maybeState) {
      const { ctx3D, state } = resolve3DRenderArgs(this, vp, ctxOrState, maybeState, 'surfGeo');
      if (ctx3D && state) this.update3D(vp, ctx3D, state);
    },
    measure(state) {
      const { minimumMm, theta, extentMm, intensityAt } = singleSlitProfile(state);
      const centralMm = 2 * minimumMm;
      const theta1Deg = rad2deg(theta);

      return {
        metrics: [
          { label: 'Merkezî Saçak', value: fmt(centralMm, 2), unit: 'mm' },
          { label: 'İlk Minimum Uzaklığı', value: fmt(minimumMm, 2), unit: 'mm' },
          { label: '1. Karanlık Açı', value: fmt(theta1Deg, 3), unit: '°' },
          { label: 'Dalga Boyu', value: fmt(state.lambda, 0), unit: 'nm' }
        ],
        headers: ['Dalga Boyu (nm)', 'Yarık Genişliği (mm)', 'Ekran Uzaklığı (m)', 'Merkezî Saçak (mm)', 'İlk Minimum (mm)'],
        row: [fmt(state.lambda, 0), fmt(state.w, 2), fmt(state.L, 1), fmt(centralMm, 2), fmt(minimumMm, 2)],
        plot: {
          title: 'Işık Şiddeti Dağılımı',
          xLabel: 'Ekran Konumu (mm)',
          yLabel: 'Bağıl şiddet',
          xMin: -extentMm,
          xMax: extentMm,
          yMin: 0,
          yMax: 1.08,
          color: wavelengthToColor(state.lambda),
          curveFn: intensityAt,
          point: { x: 0, y: 1.0 }
        }
      };
    }
  },

  // =========================================================================
  // FİZ.12.3.5 — Elektromanyetik Dalgaları Sınıflandırma ve 3B Yayılım (3D WebGL)
  // =========================================================================
  {
    code: 'FİZ.12.3.5',
    grade: 12,
    theme: 'Dalgalar',
    mode: '3d',
    supports3D: true,
    title: 'Elektromanyetik Dalga Spektrumu',
    skill: 'FBAB2 • Sınıflandırma',
    outcome: 'Elektromanyetik spektrumdaki (tayftaki) dalgaları dalga boyu, frekans, enerji ve kullanım alanlarına göre sınıflandırır; 3B modelde elektrik ve manyetik alanların yayılma yönüne dikliğini inceler.',
    context: 'Radyo dalgalarından gama ışınlarına kadar tüm elektromanyetik dalgalar boşlukta aynı süratle yayılan dik elektrik ve manyetik alan salınımlarıdır; ancak dalga boyu, frekans ve foton enerjileri bakımından farklı tayf gruplarına ayrılırlar.',
    steps: [
      'Tahmin Et: Boşlukta radyo dalgaları, görünür ışık ve X ışınlarından hangisi daha hızlı yayılır? Enerjileri nasıl sıralanır?',
      'Gözle: Tayf bantlarını sırayla seçip elektrik/manyetik alan yönelimlerini, dalga boyu, frekans ve foton enerjilerini karşılaştır.',
      'Açıkla: Tüm elektromanyetik dalgaların boşlukta aynı c hızıyla yayıldığını, frekans arttıkça dalga boyu ve enerjinin nasıl değiştiğini açıkla.'
    ],
    misconception: 'Radyo dalgalarının X ışınlarından daha yavaş yayıldığı veya elektrik ve manyetik alanların faz farkı taşıdığı sanılır; oysa boşlukta tüm elektromanyetik dalgalar aynı ışık süratiyle ilerler ve alanlar eş fazlıdır.',
    boundary: 'Boşlukta yayılan doğrusal kutuplanmış düzlem elektromanyetik dalga modeli kullanılmıştır; 3B görselleştirmede dalga boyları okunabilir ölçeğe sıkıştırılmıştır.',
    legend: [
      { color: PALETTE.red, label: 'Elektrik Alan' },
      { color: PALETTE.blue, label: 'Manyetik Alan' },
      { color: PALETTE.emerald, label: 'Yayılma Yönü' }
    ],
    controls: [
      {
        id: 'spektrumBand',
        type: 'select',
        label: 'Tayf Bandı',
        default: 'gorunur',
        options: [
          { value: 'radyo', label: '1. Radyo Dalgaları' },
          { value: 'mikrodalga', label: '2. Mikrodalga' },
          { value: 'kizilotesi', label: '3. Kızılötesi' },
          { value: 'gorunur', label: '4. Görünür Işık' },
          { value: 'morotesi', label: '5. Morötesi' },
          { value: 'xisin', label: '6. X Işını' },
          { value: 'gama', label: '7. Gama Işını' }
        ]
      },
      { id: 'E0', label: 'Alan Genliği', min: 10, max: 120, step: 5, default: 60, unit: 'V/m' },
      { id: 'speedVis', label: 'Animasyon Hızı', min: 0.2, max: 2.5, step: 0.1, default: 1.0, unit: '×' }
    ],
    presets: [
      { label: 'Radyo Yayını', values: { spektrumBand: 'radyo', E0: 50, speedVis: 1.0 } },
      { label: 'Görünür Işık', values: { spektrumBand: 'gorunur', E0: 60, speedVis: 1.0 } },
      { label: 'Tıbbi X Işını', values: { spektrumBand: 'xisin', E0: 85, speedVis: 1.2 } },
      { label: 'Gama Işını', values: { spektrumBand: 'gama', E0: 100, speedVis: 1.4 } }
    ],
    probe: {
      question: 'Elektromanyetik tayf Radyo dalgalarından Gama ışınlarına doğru sıralandığında boşluktaki yayılma sürati, frekans ve foton enerjisi nasıl değişir?',
      options: [
        'Sürat artar, frekans ve enerji azalır.',
        'Sürat değişmez, frekans ve foton enerjisi artar.',
        'Dalga boyu büyür, frekans sabit kalır.',
        'Elektrik alan kaybolur, yalnızca manyetik alan kalır.'
      ],
      correct: 1,
      explanation: 'Tüm elektromanyetik dalgalar boşlukta aynı ışık süratiyle ilerler; tayfta radyo bölgesinden gama bölgesine gidildikçe dalga boyu kısalır, frekans ve foton enerjisi artar.'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      const band = SPECTRUM_BANDS[state.spektrumBand] || SPECTRUM_BANDS.gorunur;
      state.phase = (state.phase + dt * 3.4 * state.speedVis * SPECTRUM_BANDS.gorunur.visLambda / band.visLambda) % (2 * Math.PI);
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([4.0, 4.45, 7.95], [0.55, 1.65, 0]);

      const yCenter = 1.65;
      const N = 25;
      const xMin = -4.2;
      const xMax = 4.2;

      addBench(vp, 9.38, 3.72, 0);
      const frameMat = pbrMat(vp, 'darkSteel');
      const ironMat = pbrMat(vp, 'castIron');
      const steelMat = pbrMat(vp, 'steel');
      const brassMat = pbrMat(vp, 'brass');
      const copperMat = pbrMat(vp, 'copper');
      const ceramicMat = pbrMat(vp, 'ceramic');
      const paneMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x153743, roughness: 0.83 }));
      const addSolid = (geo, mat, x, y, z, cast = true) => {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(x, y, z);
        mesh.castShadow = cast;
        mesh.receiveShadow = true;
        vp.simRoot.add(mesh);
        return mesh;
      };
      const part = (sizes, x, y, z, mat) => addSolid(vp.track(new THREE.BoxGeometry(...sizes)), mat, x, y, z);

      // Slate backdrop grid panel with outer brass trim, gusseted feet & riser stanchions
      part([8.98, 3.13, 0.085], 0, 1.60, -1.63, paneMat).userData.backingPanel = true;
      const boltGeo = vp.track(new THREE.CylinderGeometry(0.032, 0.032, 0.04, 6));
      for (const x of [-4.48, 4.48]) {
        part([0.11, 3.26, 0.16], x, 1.65, -1.63, frameMat);
        part([0.04, 3.24, 0.03], x * 0.99, 1.65, -1.545, brassMat);
        part([0.52, 0.13, 1.24], x, 0.065, -1.22, ironMat);
        const strut = part([0.07, 0.96, 0.07], x, 0.48, -1.26, frameMat);
        strut.rotation.x = -0.68;
        addContactAO(vp, vp.simRoot, x, 0.004, -1.22, 0.78, 1.48);
        for (const bz of [-0.74, -1.64]) {
          addSolid(boltGeo, brassMat, x, 0.145, bz, false);
        }
        for (const by of [0.22, 3.08]) {
          const cb = addSolid(boltGeo, brassMat, x, by, -1.54, false);
          cb.rotation.x = Math.PI / 2;
        }
      }
      for (const y of [0.08, 3.21]) {
        part([9.08, 0.095, 0.18], 0, y, -1.63, frameMat);
        part([8.94, 0.03, 0.03], 0, y + (y < 1 ? 0.05 : -0.05), -1.545, brassMat);
      }
      const gridVertices = [];
      for (let x = -4; x <= 4; x++) gridVertices.push(x, 0.18, -1.575, x, 3.07, -1.575);
      for (let y = 0.31; y < 3.07; y += 0.32) gridVertices.push(-4.38, y, -1.575, 4.38, y, -1.575);
      const gridGeometry = vp.track(new THREE.BufferGeometry());
      gridGeometry.setAttribute('position', new THREE.Float32BufferAttribute(gridVertices, 3));
      vp.simRoot.add(new THREE.LineSegments(gridGeometry, vp.track(new THREE.LineBasicMaterial({ color: 0x466875, toneMapped: false }))));
      for (const rx of [-1.02, 1.02]) {
        addSolid(vp.track(new THREE.CylinderGeometry(0.042, 0.05, 0.42, 12)), steelMat, rx, 3.41, -1.56);
        addSolid(vp.track(new THREE.CylinderGeometry(0.075, 0.08, 0.06, 14)), brassMat, rx, 3.28, -1.56);
      }
      part([2.45, 0.06, 0.07], 0, 3.56, -1.56, ironMat);
      const display = addInstrumentDisplay(vp, vp.simRoot, [0, 3.92, -1.47], 3.10, 0.88);

      // Left Hertzian RF dipole transmitter mast (offset rear support holding dipole at x = -4.40)
      const bandMat = vp.track(new THREE.MeshStandardMaterial({
        color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.15
      }));
      const txX = -4.38;
      addSolid(vp.track(new THREE.CylinderGeometry(0.30, 0.34, 0.09, 24)), ironMat, txX, 0.045, 0);
      addContactAO(vp, vp.simRoot, txX, 0.004, 0, 0.88, 0.88);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        addSolid(boltGeo, brassMat, txX + 0.23 * Math.cos(a), 0.105, 0.23 * Math.sin(a), false);
      }
      addSolid(vp.track(new THREE.CylinderGeometry(0.055, 0.068, 1.62, 16)), frameMat, txX - 0.12, 0.86, -0.14);
      addSolid(vp.track(new THREE.CylinderGeometry(0.088, 0.092, 0.07, 16)), brassMat, txX - 0.12, 0.96, -0.14);
      part([0.22, 0.08, 0.20], txX - 0.06, yCenter, -0.07, ceramicMat);
      part([0.24, 0.32, 0.26], txX, yCenter, 0, frameMat);
      const txRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.11, 0.022, 10, 24)), bandMat);
      txRing.rotation.y = Math.PI / 2;
      txRing.position.set(txX + 0.125, yCenter, 0);
      vp.simRoot.add(txRing);
      for (const dir of [-1, 1]) {
        addSolid(vp.track(new THREE.CylinderGeometry(0.068, 0.068, 0.11, 16)), ceramicMat, txX, yCenter + dir * 0.21, 0);
        addSolid(vp.track(new THREE.CylinderGeometry(0.026, 0.026, 1.06, 14)), steelMat, txX, yCenter + dir * 0.78, 0);
        addSolid(vp.track(new THREE.SphereGeometry(0.062, 16, 12)), brassMat, txX, yCenter + dir * 1.32, 0);
      }
      const txCharge = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.068, 16, 12)), bandMat);
      txCharge.position.set(txX, yCenter, 0);
      vp.simRoot.add(txCharge);
      const originCollar = addSolid(vp.track(new THREE.TorusGeometry(0.13, 0.018, 10, 24)), brassMat, xMin, yCenter, 0);
      originCollar.rotation.y = Math.PI / 2;

      // Right open-loop electromagnetic detector stanchion encircling arrowC cleanly
      const rxX = 4.38;
      addSolid(vp.track(new THREE.CylinderGeometry(0.28, 0.32, 0.09, 24)), ironMat, rxX, 0.045, 0);
      addContactAO(vp, vp.simRoot, rxX, 0.004, 0, 0.84, 0.84);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        addSolid(boltGeo, brassMat, rxX + 0.21 * Math.cos(a), 0.105, 0.21 * Math.sin(a), false);
      }
      addSolid(vp.track(new THREE.CylinderGeometry(0.05, 0.062, 0.98, 16)), steelMat, rxX, 0.56, 0);
      addSolid(vp.track(new THREE.CylinderGeometry(0.082, 0.086, 0.07, 16)), brassMat, rxX, 0.72, 0);
      part([0.24, 0.20, 0.24], rxX, 1.09, 0, frameMat);
      const rxLed = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.032, 12, 10)), bandMat);
      rxLed.position.set(rxX, 1.11, 0.128);
      vp.simRoot.add(rxLed);
      const rxLoop = addSolid(vp.track(new THREE.TorusGeometry(0.45, 0.028, 12, 36)), copperMat, rxX, yCenter, 0);
      rxLoop.rotation.y = Math.PI / 2;
      addSolid(vp.track(new THREE.CylinderGeometry(0.042, 0.048, 0.09, 12)), brassMat, rxX, 1.21, 0);

      // Front benchtop graduated wavelength scale rail
      part([8.66, 0.055, 0.24], 0, 0.0275, 1.56, ironMat);
      addSolid(vp.track(new THREE.BoxGeometry(8.48, 0.016, 0.14)), pbrMat(vp, 'ruler'), 0, 0.062, 1.56, false);
      addContactAO(vp, vp.simRoot, 0, 0.004, 1.56, 8.88, 0.42);
      const tickPinGeo = vp.track(new THREE.BoxGeometry(0.028, 0.05, 0.08));
      for (let x = -4; x <= 4; x++) {
        addSolid(tickPinGeo, x === 0 ? copperMat : brassMat, x, 0.08, 1.47, false);
      }
      for (const ex of [-4.29, 4.29]) {
        part([0.12, 0.095, 0.28], ex, 0.0475, 1.56, brassMat);
      }

      const axisGeo = vp.track(new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(xMin - 0.18, yCenter, 0),
        new THREE.Vector3(xMax + 0.5, yCenter, 0)
      ]));
      const axisMat = vp.track(new THREE.LineBasicMaterial({ color: 0xc0d7e4, toneMapped: false }));
      vp.simRoot.add(new THREE.Line(axisGeo, axisMat));

      const arrowC = vp.makeArrow3D(0x10b981, 0.048);
      arrowC.set([xMax + 0.12, yCenter, 0], [0.66, 0, 0]);
      vp.addSceneLabel('c', [xMax + 0.75, yCenter + 0.30, 0], '#34d399');
      vp.addSceneLabel('E', [xMin, yCenter + 1.60, 0], '#f87171');
      vp.addSceneLabel('cB', [xMin, yCenter, 1.75], '#60a5fa');

      const arrowsE = [];
      const arrowsB = [];
      const xs = [];
      for (let i = 0; i < N; i++) {
        const x = xMin + ((xMax - xMin) * i) / (N - 1);
        xs.push(x);
        arrowsE.push(vp.makeArrow3D(0xef4444, 0.022));
        arrowsB.push(vp.makeArrow3D(0x3b82f6, 0.022));
      }

      const curvePts = 140;
      const ePos = new Float32Array(curvePts * 3);
      const bPos = new Float32Array(curvePts * 3);
      const eGeo = vp.track(new THREE.BufferGeometry());
      const bGeo = vp.track(new THREE.BufferGeometry());
      eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
      bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));

      const eMat = vp.track(new THREE.LineBasicMaterial({ color: 0xf87171, toneMapped: false }));
      const bMat = vp.track(new THREE.LineBasicMaterial({ color: 0x60a5fa, toneMapped: false }));
      const eLine = new THREE.Line(eGeo, eMat);
      const bLine = new THREE.Line(bGeo, bMat);
      eLine.frustumCulled = false;
      bLine.frustumCulled = false;
      vp.simRoot.add(eLine, bLine);

      const sheets = [0xfd6f72, 0x619fff].map(color => {
        const surface = vp.track(new THREE.BufferGeometry());
        surface.setAttribute('position', new THREE.BufferAttribute(new Float32Array(curvePts * 6), 3));
        const triangles = [];
        for (let i = 0; i < curvePts - 1; i++) {
          const k = 2 * i;
          triangles.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
        surface.setIndex(triangles);
        const m = vp.track(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
        const mesh = new THREE.Mesh(surface, m);
        mesh.frustumCulled = false;
        vp.simRoot.add(mesh);
        return surface;
      });
      const _simPtLight = new THREE.PointLight(0x93c5fd, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      vp.simRoot.add(_simPtLight);
      return { yCenter, xMin, xMax, xs, arrowsE, arrowsB, eGeo, bGeo, curvePts, sheets, display, bandMat, txCharge };
    },
    update3D(vp, ctx3D, state) {
      if (!ctx3D || !ctx3D.arrowsE) return;
      const { yCenter, xMin, xMax, xs, arrowsE, arrowsB, eGeo, bGeo, curvePts, sheets, display, bandMat, txCharge } = ctx3D;
      const band = SPECTRUM_BANDS[state.spektrumBand] || SPECTRUM_BANDS.gorunur;

      const k = (2 * Math.PI) / band.visLambda;
      const amp = 1.38 * state.E0 / 120;

      if (bandMat) {
        const cVal = band.colorHex ?? band.color ?? '#38bdf8';
        bandMat.color.set(cVal);
        bandMat.emissive.set(cVal);
      }
      if (txCharge) {
        const s0 = Math.sin(k * xMin - state.phase);
        txCharge.position.y = yCenter + clamp(amp * s0 * 0.85, -1.12, 1.12);
      }

      for (let i = 0; i < xs.length; i++) {
        const x = xs[i];
        const s = Math.sin(k * x - state.phase);
        const val = amp * s;
        arrowsE[i].set([x, yCenter, 0], [0, val, 0]);
        arrowsB[i].set([x, yCenter, 0], [0, 0, val]);
      }

      const eArr = eGeo.attributes.position.array;
      const bArr = bGeo.attributes.position.array;
      for (let i = 0; i < curvePts; i++) {
        const x = xMin + ((xMax - xMin) * i) / (curvePts - 1);
        const val = amp * Math.sin(k * x - state.phase);
        eArr[i * 3] = x;
        eArr[i * 3 + 1] = yCenter + val;
        eArr[i * 3 + 2] = 0;

        bArr[i * 3] = x;
        bArr[i * 3 + 1] = yCenter;
        bArr[i * 3 + 2] = val;
        sheets?.[0].attributes.position.setXYZ(i * 2, x, yCenter, 0);
        sheets?.[0].attributes.position.setXYZ(i * 2 + 1, x, yCenter + val, 0);
        sheets?.[1].attributes.position.setXYZ(i * 2, x, yCenter, 0);
        sheets?.[1].attributes.position.setXYZ(i * 2 + 1, x, yCenter, val);
      }
      eGeo.attributes.position.needsUpdate = true;
      bGeo.attributes.position.needsUpdate = true;
      sheets?.forEach(sheet => sheet.attributes.position.needsUpdate = true);
      display?.paint(band.name, g => {
        g.font = '650 39px system-ui';
        g.fillStyle = '#effbfa';
        g.fillText(band.name, 26, 60);
        g.font = '500 35px system-ui';
        g.fillStyle = '#9de2e9';
        g.fillText(`λ ${band.lambdaStr}  ·  ${band.freqStr}`, 26, 114, 460);
      });
    },
    render2D(lab, state) {
      lab.setView(0, -0.1, 12.6);
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const band = SPECTRUM_BANDS[state.spektrumBand] || SPECTRUM_BANDS.gorunur;
      const k = (2 * Math.PI) / band.visLambda;
      const amp = 0.46 + (state.E0 / 120) * 0.96;
      const baseY = 0.68;
      const xStart = -4.65;
      const xEnd = 5.15;

      // Studio Electromagnetic Wave Propagation Chamber
      const chTL = lab.toScreen(-5.65, 2.72);
      const chBR = lab.toScreen(5.65, -0.95);
      const chW = chBR.x - chTL.x;
      const chH = chBR.y - chTL.y;

      ctx.save();
      const bgGrad = ctx.createLinearGradient(chTL.x, chTL.y, chBR.x, chBR.y);
      bgGrad.addColorStop(0, lab.isDark ? 'rgba(9, 14, 28, 0.92)' : 'rgba(15, 23, 42, 0.94)');
      bgGrad.addColorStop(1, lab.isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(30, 41, 59, 0.94)');
      ctx.fillStyle = bgGrad;
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.8;
      // Anodized outer chamber chassis bezel + recessed corner brackets
      const bezelGrad = ctx.createLinearGradient(chTL.x, chTL.y, chBR.x, chBR.y);
      bezelGrad.addColorStop(0, lab.isDark ? '#475569' : '#64748b');
      bezelGrad.addColorStop(0.5, lab.isDark ? '#1e293b' : '#334155');
      bezelGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = bezelGrad;
      ctx.beginPath();
      ctx.roundRect(chTL.x - 6, chTL.y - 6, chW + 12, chH + 12, 13);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.45)' : 'rgba(51, 65, 85, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.fillStyle = bgGrad;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(chTL.x, chTL.y, chW, chH, 9);
      ctx.fill();
      ctx.stroke();

      // Diagonal borosilicate viewing-glass specular sheen
      const sheenGrad = ctx.createLinearGradient(chTL.x, chTL.y, chTL.x + chW * 0.42, chTL.y + chH * 0.55);
      sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
      sheenGrad.addColorStop(0.55, 'rgba(226, 232, 240, 0.025)');
      sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sheenGrad;
      ctx.beginPath();
      ctx.moveTo(chTL.x + 9, chTL.y + 1);
      ctx.lineTo(chTL.x + chW * 0.36, chTL.y + 1);
      ctx.lineTo(chTL.x + chW * 0.14, chTL.y + chH - 1);
      ctx.lineTo(chTL.x + 9, chTL.y + chH - 1);
      ctx.closePath();
      ctx.fill();

      // 4 machined corner hex mounting bolts on bezel
      for (const [bx, by] of [
        [chTL.x + 6, chTL.y + 6], [chBR.x - 6, chTL.y + 6],
        [chTL.x + 6, chBR.y - 6], [chBR.x - 6, chBR.y - 6]
      ]) {
        ctx.fillStyle = '#94a3b8';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(bx, by, 3.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx - 2, by - 1);
        ctx.lineTo(bx + 2, by + 1);
        ctx.stroke();
      }

      // Subtle oscilloscope reference grid inside wave chamber
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      for (let gx = -4; gx <= 4; gx += 1) {
        const p1 = lab.toScreen(gx, 2.6);
        const p2 = lab.toScreen(gx, -0.85);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      [-0.2, 0.72, 1.65].forEach((gy) => {
        const p1 = lab.toScreen(-5.45, gy);
        const p2 = lab.toScreen(5.45, gy);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      });

      // Dipole oscillating EM transmitter mast on far left
      const antP = lab.toScreen(-5.15, baseY);
      const antOsc = Math.sin(-state.phase) * 14;
      const antGlow = ctx.createRadialGradient(antP.x, antP.y, 2, antP.x, antP.y, 34);
      antGlow.addColorStop(0, band.colorCss);
      antGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = antGlow;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(antP.x, antP.y, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Shielded RF oscillator generator pedestal anchored to chamber floor
      const genW = 30;
      const genTopY = Math.min(chBR.y - 22, antP.y + 42);
      const genH = Math.max(20, chBR.y - genTopY - 2);
      const genGrad = ctx.createLinearGradient(antP.x - genW * 0.5, genTopY, antP.x + genW * 0.5, genTopY);
      genGrad.addColorStop(0, '#334155');
      genGrad.addColorStop(0.45, '#64748b');
      genGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = genGrad;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(antP.x - genW * 0.5, genTopY, genW, genH, [4, 4, 1, 1]);
      ctx.fill();
      ctx.stroke();
      // Cooling louver slots & dual status indicator LEDs
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.lineWidth = 1.2;
      for (let ly = genTopY + 10; ly < chBR.y - 6; ly += 4.5) {
        ctx.beginPath();
        ctx.moveTo(antP.x - 9, ly);
        ctx.lineTo(antP.x + 9, ly);
        ctx.stroke();
      }
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(antP.x - 7, genTopY + 5, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = band.colorCss;
      ctx.beginPath(); ctx.arc(antP.x + 7, genTopY + 5, 2, 0, Math.PI * 2); ctx.fill();
      // Coaxial brass feed bushing
      ctx.fillStyle = '#eab308';
      ctx.fillRect(antP.x - 4.5, genTopY - 5, 9, 5.5);

      // Expanding RF emission pulse arcs radiating rightward from dipole
      for (let ri = 0; ri < 3; ri++) {
        const prog = ((state.phase / (Math.PI * 2)) + ri / 3) % 1;
        const rad = 12 + prog * 34;
        ctx.strokeStyle = band.colorCss;
        ctx.globalAlpha = (1 - prog) * 0.45;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(antP.x, antP.y, rad, -0.58, 0.58);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Stepped chrome dipole antenna rods + ribbed ceramic feed insulators
      const rodGrad = ctx.createLinearGradient(antP.x - 2.5, 0, antP.x + 2.5, 0);
      rodGrad.addColorStop(0, '#64748b');
      rodGrad.addColorStop(0.5, '#f8fafc');
      rodGrad.addColorStop(1, '#334155');
      ctx.fillStyle = rodGrad;
      ctx.fillRect(antP.x - 2.2, antP.y - 38, 4.4, genTopY - 4 - (antP.y - 38));
      for (const off of [-24, -15, 15, 24]) {
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.roundRect(antP.x - 5.2, antP.y + off - 2.2, 10.4, 4.4, 1.8);
        ctx.fill();
        ctx.stroke();
      }
      // Brass corona end-cap spheres
      for (const capY of [antP.y - 39, antP.y + 37]) {
        const capG = ctx.createRadialGradient(antP.x - 1.2, capY - 1.2, 0.6, antP.x, capY, 4.4);
        capG.addColorStop(0, '#fef08a');
        capG.addColorStop(0.6, '#d97706');
        capG.addColorStop(1, '#78350f');
        ctx.fillStyle = capG;
        ctx.beginPath();
        ctx.arc(antP.x, capY, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Oscillating dipole charge dot
      ctx.fillStyle = band.colorCss;
      ctx.beginPath();
      ctx.arc(antP.x, antP.y - antOsc, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Opposite right-side RF/optical receiver horn & photodiode detector assembly
      const rxP = lab.toScreen(xEnd + 0.24, baseY);
      const rxPostG = ctx.createLinearGradient(rxP.x + 1, 0, rxP.x + 8, 0);
      rxPostG.addColorStop(0, '#334155');
      rxPostG.addColorStop(0.5, '#cbd5e1');
      rxPostG.addColorStop(1, '#1e293b');
      ctx.fillStyle = rxPostG;
      ctx.fillRect(rxP.x + 2, rxP.y + 10, 6, Math.max(8, chBR.y - rxP.y - 16));
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.roundRect(rxP.x - 7, chBR.y - 8, 24, 6.5, [2.5, 2.5, 0, 0]);
      ctx.fill();
      ctx.stroke();
      // Flared conical collector horn
      const hornG = ctx.createLinearGradient(0, rxP.y - 19, 0, rxP.y + 19);
      hornG.addColorStop(0, '#94a3b8');
      hornG.addColorStop(0.45, '#475569');
      hornG.addColorStop(1, '#1e293b');
      ctx.fillStyle = hornG;
      ctx.beginPath();
      ctx.moveTo(rxP.x - 10, rxP.y - 19);
      ctx.lineTo(rxP.x + 2, rxP.y - 9);
      ctx.lineTo(rxP.x + 2, rxP.y + 9);
      ctx.lineTo(rxP.x - 10, rxP.y + 19);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Active glowing receiver photodiode aperture ellipse
      const rxGlow = ctx.createRadialGradient(rxP.x - 8, rxP.y, 1, rxP.x - 8, rxP.y, 18);
      rxGlow.addColorStop(0, band.colorCss);
      rxGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rxGlow;
      ctx.globalAlpha = 0.42 + 0.22 * Math.abs(Math.sin(k * xEnd - state.phase));
      ctx.beginPath();
      ctx.arc(rxP.x - 8, rxP.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = band.colorCss;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(rxP.x - 10, rxP.y, 3.6, 17.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Shielded detector body + 3 micro signal pips
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(rxP.x + 1, rxP.y - 11, 13, 22, 3);
      ctx.fill();
      ctx.stroke();
      ['#22c55e', '#38bdf8', band.colorCss].forEach((col, idx) => {
        ctx.fillStyle = col;
        ctx.fillRect(rxP.x + 4.5, rxP.y - 6.5 + idx * 5.2, 6, 2.8);
      });

      // Propagation axis c
      const axL = lab.toScreen(xStart, baseY);
      const axR = lab.toScreen(xEnd + 0.15, baseY);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(axL.x, axL.y);
      ctx.lineTo(axR.x, axR.y);
      ctx.stroke();

      // Translucent filled B-field oblique plane (Z-axis perspective)
      ctx.beginPath();
      ctx.moveTo(axL.x, axL.y);
      for (let i = 0; i <= 140; i++) {
        const wx = xStart + ((xEnd - xStart) * i) / 140;
        const val = amp * 0.72 * Math.sin(k * wx - state.phase);
        const sp = lab.toScreen(wx + val * 0.42, baseY - val * 0.42);
        ctx.lineTo(sp.x, sp.y);
      }
      ctx.lineTo(lab.toScreen(xEnd, baseY).x, axL.y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(59, 130, 246, 0.16)';
      ctx.fill();

      // Individual B-field oblique vectors (perpendicular to E and propagation)
      const nVec = 30;
      for (let i = 0; i <= nVec; i++) {
        const wx = xStart + ((xEnd - xStart) * i) / nVec;
        const val = amp * 0.72 * Math.sin(k * wx - state.phase);
        if (Math.abs(val) < 0.08) continue;
        const p0 = lab.toScreen(wx, baseY);
        const p1 = lab.toScreen(wx + val * 0.42, baseY - val * 0.42);
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }

      // B-field envelope curve
      ctx.strokeStyle = PALETTE.blue;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const wx = xStart + ((xEnd - xStart) * i) / 140;
        const val = amp * 0.72 * Math.sin(k * wx - state.phase);
        const sp = lab.toScreen(wx + val * 0.42, baseY - val * 0.42);
        if (i === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y);
      }
      ctx.stroke();

      // Translucent filled E-field vertical plane
      ctx.beginPath();
      ctx.moveTo(axL.x, axL.y);
      for (let i = 0; i <= 140; i++) {
        const wx = xStart + ((xEnd - xStart) * i) / 140;
        const val = amp * Math.sin(k * wx - state.phase);
        const sp = lab.toScreen(wx, baseY + val);
        ctx.lineTo(sp.x, sp.y);
      }
      ctx.lineTo(lab.toScreen(xEnd, baseY).x, axL.y);
      ctx.closePath();
      ctx.fillStyle = `${band.colorCss}28`;
      ctx.fill();

      // Individual E-field vertical vectors with arrowheads
      for (let i = 0; i <= nVec; i++) {
        const wx = xStart + ((xEnd - xStart) * i) / nVec;
        const val = amp * Math.sin(k * wx - state.phase);
        if (Math.abs(val) < 0.08) continue;
        const p0 = lab.toScreen(wx, baseY);
        const p1 = lab.toScreen(wx, baseY + val);
        ctx.strokeStyle = PALETTE.red;
        ctx.globalAlpha = 0.78;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        // Tiny arrowhead tip
        const dir = val > 0 ? -1 : 1; // screen Y inverted
        ctx.fillStyle = PALETTE.red;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p1.x - 3, p1.y - dir * 5);
        ctx.lineTo(p1.x + 3, p1.y - dir * 5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // E-field luminous envelope curve
      ctx.strokeStyle = PALETTE.red;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const wx = xStart + ((xEnd - xStart) * i) / 140;
        const val = amp * Math.sin(k * wx - state.phase);
        const sp = lab.toScreen(wx, baseY + val);
        if (i === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y);
      }
      ctx.stroke();

      // Wavelength λ caliper bracket aligned strictly to two successive E-field crests (sin(k·x − φ) = 1)
      const rawCrest = (state.phase + Math.PI * 0.5) / k;
      const nStart = Math.ceil((xStart + 0.35 - rawCrest) / band.visLambda);
      const c1 = rawCrest + nStart * band.visLambda;
      const c2 = c1 + band.visLambda;
      if (c2 < xEnd - 0.3) {
        const pC1 = lab.toScreen(c1, baseY + amp + 0.18);
        const pC2 = lab.toScreen(c2, baseY + amp + 0.18);
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pC1.x, pC1.y + 5); ctx.lineTo(pC1.x, pC1.y - 4);
        ctx.moveTo(pC1.x, pC1.y); ctx.lineTo(pC2.x, pC2.y);
        ctx.moveTo(pC2.x, pC2.y + 5); ctx.lineTo(pC2.x, pC2.y - 4);
        ctx.stroke();
        ctx.fillStyle = PALETTE.amber;
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`λ = ${band.lambdaStr}`, (pC1.x + pC2.x) * 0.5, Math.max(pC1.y - 8, chTL.y + 46));
      }

      // E ⊥ B ⊥ c Orthogonal Triad Badge (top-left of chamber)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(chTL.x + 12, chTL.y + 10, 184, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawRichCtxText(ctx, 'E ⊥ B ⊥ c  •  c = 3×10⁸ m/s', chTL.x + 12 + 92, chTL.y + 22);

      // Bottom EM Spectrum Classification Ribbon (7 bands + frequency/energy gradient rail)
      const keys = Object.keys(SPECTRUM_BANDS);
      const barL = lab.toScreen(-5.55, -1.65);
      const barR = lab.toScreen(5.55, -2.55);
      const totalBW = barR.x - barL.x;
      const bw = totalBW / keys.length;
      const bh = barR.y - barL.y;

      // Frequency & Energy directional scale header above ribbon
      ctx.fillStyle = c.textMuted;
      const tightEm = lab.width < 760;
      ctx.font = `600 ${tightEm ? 8.2 : 9.5}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(tightEm ? '← Uzun λ' : '← Uzun Dalga Boyu (λ↑)', barL.x + 2, barL.y - 8);
      ctx.textAlign = 'right';
      ctx.fillText(tightEm ? 'Yüksek f, E →' : 'Yüksek Frekans ve Enerji (f↑, E↑) →', barR.x - 2, barL.y - 8);

      keys.forEach((key, idx) => {
        const b = SPECTRUM_BANDS[key];
        const x0 = barL.x + idx * bw;
        const isSel = key === state.spektrumBand;
        ctx.fillStyle = b.colorCss;
        ctx.globalAlpha = isSel ? 0.96 : (lab.isDark ? 0.30 : 0.24);
        ctx.beginPath();
        ctx.roundRect(x0 + 2, barL.y, bw - 4, bh, 6);
        ctx.fill();
        if (isSel) {
          ctx.globalAlpha = 1;
          ctx.strokeStyle = lab.isDark ? '#ffffff' : '#0f172a';
          ctx.lineWidth = 2.4;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        const isLightBand = isSel && (b.key === 'gorunur' || b.order === 4);
        const isNarrowSpec = lab.width < 520;
        ctx.fillStyle = isLightBand ? '#052e16' : (isSel ? '#ffffff' : (lab.isDark ? '#ffffff' : '#0f172a'));
        ctx.font = `${isSel ? '700' : '600'} ${isNarrowSpec ? '8.2' : '10'}px "Outfit", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.name.split(' ')[0], x0 + bw * 0.5, barL.y + bh * (isNarrowSpec && !isSel ? 0.5 : 0.36));
        if (!isNarrowSpec || isSel) {
          ctx.fillStyle = isLightBand ? '#052e16' : (isSel ? '#fef08a' : (lab.isDark ? 'rgba(226, 232, 240, 0.78)' : '#334155'));
          ctx.font = `600 ${isNarrowSpec ? '7.2' : '8.5'}px "JetBrains Mono", monospace`;
          drawRichCtxText(ctx, b.freqStr, x0 + bw * 0.5, barL.y + bh * 0.72);
        }
      });
      ctx.restore();

      lab.drawVector(3.85, 2.32, 1.35, 0, { color: PALETTE.emerald, label: 'c (Yayılma)' });
      lab.queueLabel(`${band.name} • ${band.energyStr} • ${band.usage}`, 0, -1.25, { color: band.colorCss });

      lab.registerHandle(
        'em_amp',
        -2.2,
        baseY + amp,
        (_wx, wy) => {
          const frac = (wy - baseY - 0.46) / 0.96;
          state.E0 = clamp(Math.round((frac * 120) / 5) * 5, 10, 120);
          state.syncUI?.();
        },
        { radius: 17, color: PALETTE.cyan, hint: 'Genlik E₀' }
      );
    },
    measure(state) {
      const band = SPECTRUM_BANDS[state.spektrumBand] || SPECTRUM_BANDS.gorunur;
      const B0_nT = (state.E0 / CONST.c) * 1e9;
      const intensity = 0.5 * CONST.c * CONST.eps0 * state.E0 * state.E0;
      const k = (2 * Math.PI) / band.visLambda;

      return {
        metrics: [
          { label: 'Tayf Bandı', value: band.name, unit: '' },
          { label: 'Dalga Boyu', value: band.lambdaStr, unit: '' },
          { label: 'Frekans', value: band.freqStr, unit: '' },
          { label: 'Foton Enerjisi', value: band.energyStr, unit: '' },
          { label: 'Kullanım Alanı', value: band.usage, unit: '' },
          { label: 'Manyetik Alan', value: fmt(B0_nT, 1), unit: 'nT' }
        ],
        headers: ['Tayf Bandı', 'Dalga Boyu', 'Frekans', 'Foton Enerjisi', 'Kullanım Alanı', 'Şiddet (W/m²)'],
        row: [band.name, band.lambdaStr, band.freqStr, band.energyStr, band.usage, fmt(intensity, 2)],
        plot: {
          title: 'E ve cB Alan Bileşenleri',
          xLabel: 'Konum (görsel ölçek)',
          yLabel: 'Elektrik alan (V/m)',
          xMin: -4,
          xMax: 4,
          yMin: -130,
          yMax: 130,
          color: band.colorCss,
          curveFn: (xv) => state.E0 * Math.sin(k * xv - state.phase),
          point: { x: 0, y: state.E0 * Math.sin(-state.phase) }
        }
      };
    }
  }
];
