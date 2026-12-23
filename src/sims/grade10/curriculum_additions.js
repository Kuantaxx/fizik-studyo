/**
 * TYMM Fizik Laboratuvarı v2 — 10. Sınıf Müfredat Tamamlayıcı Simülasyonlar
 * MEB TYMM 2024:
 *  - FİZ.10.1.1-bagil      : Nehirde Bağıl Hareket ve Akıntı Sürüklenmesi
 *  - FİZ.10.3.4-olcum      : Ampermetre ve Voltmetre Bağlantısı (Doğru vs Hatalı Bağlama)
 *  - FİZ.10.4.5-stroboskop : Su Dalgalarında Stroboskop ve Dalga Boyu Ölçümü
 */
import { CONST, clamp, fmt } from '../../core/math.js';
import { PALETTE, drawRichCtxText, measureRichText } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';

const DEG2RAD = Math.PI / 180;

/* ---------------------------------------------------------------------------
 * Shared Canvas2D helpers
 * --------------------------------------------------------------------------- */
function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawBadge(ctx, x, y, text, color, isDark) {
  ctx.save();
  ctx.font = '700 11.5px "Outfit", system-ui, sans-serif';
  const tw = measureRichText(ctx, text, 11.5, '700', '"Outfit", system-ui, sans-serif').width;
  const padX = 12;
  const w = tw + padX * 2;
  const h = 26;
  drawRoundedRect(ctx, x - w * 0.5, y - h * 0.5 + 2, w, h, 13);
  ctx.fillStyle = isDark ? 'rgba(2, 6, 23, 0.36)' : 'rgba(15, 23, 42, 0.10)';
  ctx.fill();

  const bg = ctx.createLinearGradient(0, y - h * 0.5, 0, y + h * 0.5);
  if (isDark) {
    bg.addColorStop(0, 'rgba(30, 41, 59, 0.92)');
    bg.addColorStop(1, 'rgba(15, 23, 42, 0.92)');
  } else {
    bg.addColorStop(0, 'rgba(255, 255, 255, 0.97)');
    bg.addColorStop(1, 'rgba(241, 245, 249, 0.94)');
  }
  drawRoundedRect(ctx, x - w * 0.5, y - h * 0.5, w, h, 13);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  if (w > 28) {
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5 + 12, y - h * 0.5 + 1.1);
    ctx.lineTo(x + w * 0.5 - 12, y - h * 0.5 + 1.1);
    ctx.stroke();
  }
  const lightTextMap = {
    [PALETTE.emerald]: '#047857',
    [PALETTE.red]: '#b91c1c',
    [PALETTE.amber]: '#92400e',
    [PALETTE.cyan]: '#0e7490',
    [PALETTE.blue]: '#1d4ed8',
    [PALETTE.orange]: '#9a3412',
    [PALETTE.violet]: '#5b21b6'
  };
  ctx.fillStyle = isDark ? color : (lightTextMap[color] || color);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawRichCtxText(ctx, text, x, y + 0.5);
  ctx.restore();
}

function drawWire(lab, pts, color = null, width = 3.0) {
  const ctx = lab.ctx;
  const screenPts = pts.map(([wx, wy]) => lab.toScreen(wx, wy));
  if (screenPts.length < 2) return;
  const trace = (oy = 0) => {
    ctx.beginPath();
    screenPts.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y + oy);
      else ctx.lineTo(p.x, p.y + oy);
    });
  };
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  trace(1.6);
  ctx.strokeStyle = lab.isDark ? 'rgba(2, 6, 23, 0.44)' : 'rgba(15, 23, 42, 0.16)';
  ctx.lineWidth = width + 1.6;
  ctx.stroke();
  trace(0);
  ctx.strokeStyle = color || lab.colors.metal;
  ctx.lineWidth = width;
  ctx.stroke();
  trace(-0.45);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = Math.max(0.7, width * 0.26);
  ctx.stroke();
  ctx.restore();
}

/* ---------------------------------------------------------------------------
 * Physics Solvers
 * --------------------------------------------------------------------------- */
function solveRiverMotion(vBoat, angleDeg, vRiver, width) {
  const rad = angleDeg * DEG2RAD;
  const vy = Math.max(0.1, vBoat * Math.sin(rad));
  const vxBoat = vBoat * Math.cos(rad);
  const vxGround = vRiver + vxBoat;
  const vGround = Math.hypot(vxGround, vy);
  const tCross = width / vy;
  const driftX = vxGround * tCross;
  const totalDist = vGround * tCross;
  return { rad, vy, vxBoat, vxGround, vGround, tCross, driftX, totalDist };
}

const R_AMMETER = 0.05;     // Ω (gerçekçi çok düşük iç direnç)
const R_VOLTMETER = 10000;  // Ω (gerçekçi çok yüksek iç direnç)
const R_SOURCE = 0.25;      // Ω (üreteç ve bağlantı hatlarının iç direnci)

function solveMeterCircuit(wiring, voltage, resistance) {
  const V = Math.max(0.1, Number(voltage) || 12);
  const R = Math.max(1, Number(resistance) || 12);

  if (wiring === 'ammeter_parallel') {
    // Ampermetre lambaya (ve voltmetreye) paralel bağlanırsa akım düşük dirençli ampermetreden akar!
    const rPar = 1 / (1 / R_AMMETER + 1 / R + 1 / R_VOLTMETER);
    const rEq = R_SOURCE + rPar;
    const iTotal = V / rEq;
    const vNode = iTotal * rPar;
    const iAmmeter = vNode / R_AMMETER;
    const iLamp = vNode / R;
    const pLamp = vNode * iLamp;
    return {
      rEq,
      iTotal,
      iAmmeter,
      vVoltmeter: vNode,
      vLamp: vNode,
      iLamp,
      pLamp,
      shortCircuit: true,
      openEffect: false,
      statusText: 'KISA DEVRE! AŞIRI AKIM — SİGORTA UYARISI'
    };
  }

  if (wiring === 'voltmeter_series') {
    // Voltmetre ana kola seri bağlanırsa 10 kΩ iç direnç akımı mA düzeyine düşürür, lamba söner!
    const rEq = R_SOURCE + R_AMMETER + R + R_VOLTMETER;
    const iTotal = V / rEq;
    const vVoltmeter = iTotal * R_VOLTMETER;
    const vLamp = iTotal * R;
    const pLamp = vLamp * iTotal;
    return {
      rEq,
      iTotal,
      iAmmeter: iTotal,
      vVoltmeter,
      vLamp,
      iLamp: iTotal,
      pLamp,
      shortCircuit: false,
      openEffect: true,
      statusText: 'VOLTMETRE SERİ! AKIM ≈ 0 mA — LAMBA SÖNER'
    };
  }

  // Doğru bağlama: Ampermetre seri, Voltmetre lambaya paralel
  const rPar = (R * R_VOLTMETER) / (R + R_VOLTMETER);
  const rEq = R_SOURCE + R_AMMETER + rPar;
  const iTotal = V / rEq;
  const vLamp = iTotal * rPar;
  const iLamp = vLamp / R;
  const pLamp = vLamp * iLamp;
  return {
    rEq,
    iTotal,
    iAmmeter: iTotal,
    vVoltmeter: vLamp,
    vLamp,
    iLamp,
    pLamp,
    shortCircuit: false,
    openEffect: false,
    statusText: 'DOĞRU BAĞLAMA — GÜVENLİ VE HASSAS ÖLÇÜM'
  };
}

const STROB_DEPTHS = {
  shallow: { name: 'Sığ Ortam', vCm: 24, waterTop: '#38bdf8', waterBot: '#0284c7', waterDarkTop: '#0c4a6e', waterDarkBot: '#082f49' },
  medium: { name: 'Orta Derinlik', vCm: 36, waterTop: '#0ea5e9', waterBot: '#0369a1', waterDarkTop: '#075985', waterDarkBot: '#082f49' },
  deep: { name: 'Derin Ortam', vCm: 48, waterTop: '#0284c7', waterBot: '#1e3a8a', waterDarkTop: '#0c4a6e', waterDarkBot: '#0f172a' }
};

function solveStroboscope(fWave, slits, fStrob, depthKey) {
  const depth = STROB_DEPTHS[depthKey] || STROB_DEPTHS.medium;
  const n = Math.max(2, Number(slits) || 4);
  const fMeas = n * fStrob;
  const lambdaCm = depth.vCm / Math.max(0.5, fWave);
  const kHarmonic = Math.round(fWave / Math.max(0.1, fMeas));
  const fApparent = fWave - kHarmonic * fMeas;
  const isFrozen = Math.abs(fApparent) <= 0.25;
  const isFundamental = isFrozen && kHarmonic === 1;
  const fTargetStrob = fWave / n;
  return {
    depth,
    n,
    vCm: depth.vCm,
    fMeas,
    lambdaCm,
    kHarmonic,
    fApparent,
    isFrozen,
    isFundamental,
    fTargetStrob
  };
}

export const GRADE10_CURRICULUM_ADDITIONS = [
  /* =========================================================================
   * 1. FİZ.10.1.1-bagil — Nehirde Bağıl Hareket ve Akıntı Sürüklenmesi
   * ========================================================================= */
  {
    code: 'FİZ.10.1.1-bagil',
    outcomeCode: 'FİZ.10.1.1',
    supplementary: true,
    grade: 10,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: false,
    title: 'Nehirde Bağıl Hareket ve Akıntı Sürüklenmesi',
    formula: 't = d / (v_suya·sinθ)  |  Δx = (v_akıntı + v_suya·cosθ)·t  |  v_yere = √(vₓ² + v_y²)',
    skill: 'Vektörel Toplama ve Bağıl Hareket Analizi',
    outcome: 'Sabit hızlı akıntıya sahip bir nehirde hareket eden yüzücü veya teknenin yere göre hızını vektörel olarak belirler; karşı kıyıya geçiş süresinin akıntı hızından bağımsız olduğunu ve akıntı sürüklenmesini analiz eder.',
    context: 'Genişliği d olan bir nehirde sağa doğru v_akıntı hızıyla akan suda, suya göre v_suya hızı ve θ açısıyla karşı kıyıya yönelen teknenin hareketinin ve sürüklenme miktarının incelenmesi.',
    guide: [
      'Dik Yönelme (90°) önayarında akıntı hızını 0’dan 6 m/s’ye artır; karşı kıyıya geçiş süresi t’nin hiç değişmediğini, yalnızca Δx sürüklenmesinin büyüdüğünü gözlemle.',
      'Yönelme açısını 90°’nin üzerine çıkararak (akıntıya karşı) teknenin tam karşıdaki K noktasına çıkabildiği açıyı yakala (v_akıntı + v_suya·cosθ = 0).',
      'Tekne üzerindeki uç uca eklenen v_suya, v_akıntı ve bileşke v_yere hız vektörlerinin gerçek rota çizgisiyle çakıştığını doğrula.',
      'Nehir genişliğini artırarak hem geçiş süresinin hem de sürüklenme mesafesinin genişlikle doğru orantılı arttığını incele.'
    ],
    steps: [
      'Dik Yönelme (90°) önayarında akıntı hızını 0’dan 6 m/s’ye artır; karşı kıyıya geçiş süresi t’nin hiç değişmediğini, yalnızca Δx sürüklenmesinin büyüdüğünü gözlemle.',
      'Yönelme açısını 90°’nin üzerine çıkararak (akıntıya karşı) teknenin tam karşıdaki K noktasına çıkabildiği açıyı yakala (v_akıntı + v_suya·cosθ = 0).',
      'Tekne üzerindeki uç uca eklenen v_suya, v_akıntı ve bileşke v_yere hız vektörlerinin gerçek rota çizgisiyle çakıştığını doğrula.',
      'Nehir genişliğini artırarak hem geçiş süresinin hem de sürüklenme mesafesinin genişlikle doğru orantılı arttığını incele.'
    ],
    misconception: 'Akıntı hızı arttığında teknenin karşı kıyıya daha geç (veya daha erken) ulaşacağı düşünülür. Oysa akıntı kıyılara paralel olduğu için karşı kıyıya dik hız bileşenini (v_suya·sinθ) değiştirmez; dolayısıyla geçiş süresi t akıntı hızından bağımsızdır.',
    boundary: 'Akıntı hızı nehrin her noktasında sabit ve kıyılara paraleldir; teknenin suya göre hızı sabittir ve ivmelenme süresi ihmal edilir.',
    legend: [
      { color: PALETTE.cyan, label: 'Suya Göre Hız (v_suya)' },
      { color: PALETTE.amber, label: 'Akıntı Hızı (v_akıntı)' },
      { color: PALETTE.emerald, label: 'Yere Göre Hız (v_yere)' },
      { color: PALETTE.red, label: 'Sürüklenme (Δx)' }
    ],
    controls: [
      { id: 'vBoat', label: 'Suya Göre Hız', min: 2, max: 10, step: 0.5, default: 5, unit: 'm/s' },
      { id: 'angleDeg', label: 'Yönelme Açısı', min: 30, max: 150, step: 1, default: 90, unit: '°' },
      { id: 'vRiver', label: 'Akıntı Hızı', min: 0, max: 6, step: 0.5, default: 3, unit: 'm/s' },
      { id: 'width', label: 'Nehir Genişliği', min: 20, max: 80, step: 5, default: 40, unit: 'm' }
    ],
    presets: [
      { label: 'Dik Yönelme', values: { vBoat: 5, angleDeg: 90, vRiver: 3, width: 40 } },
      { label: 'Tam Karşıya Çıkış', values: { vBoat: 6, angleDeg: 120, vRiver: 3, width: 40 } },
      { label: 'Akıntı Yönünde Sürüklenme', values: { vBoat: 6, angleDeg: 60, vRiver: 4, width: 50 } },
      { label: 'Durgun Su', values: { vBoat: 5, angleDeg: 90, vRiver: 0, width: 40 } }
    ],
    probe: {
      question: 'Suya göre sabit hızla kıyıya dik (θ = 90°) yüzen bir yüzücünün bulunduğu nehirde akıntı hızı iki katına çıkarsa, karşı kıyıya ulaşma süresi (t) ve sürüklenme mesafesi (Δx) nasıl değişir?',
      options: [
        't artar, Δx değişmez.',
        't değişmez, Δx iki katına çıkar.',
        'Hem t hem Δx iki katına çıkar.',
        't yarıya iner, Δx artar.'
      ],
      correct: 1,
      explanation: 'Karşı kıyıya geçiş süresi t = d / (v_suya·sin90°) = d / v_suya olup akıntı hızına bağlı değildir. Sürüklenme ise Δx = v_akıntı · t olduğundan akıntı hızı iki katına çıkınca Δx iki katına çıkar.'
    },
    init(st) {
      st.t = 0;
      st.boatT = 0;
      st.pauseTimer = 0;
      st.waterPhase = 0;
    },
    onControlChange(st) {
      st.t = 0;
      st.boatT = 0;
      st.pauseTimer = 0;
    },
    update(st, dt) {
      const sol = solveRiverMotion(st.vBoat, st.angleDeg, st.vRiver, st.width);
      st.waterPhase = (st.waterPhase + st.vRiver * dt * 0.45) % 1000;
      const curT = Number.isFinite(st.boatT) ? st.boatT : 0;
      if (curT < sol.tCross) {
        st.boatT = Math.min(sol.tCross, curT + dt);
      } else {
        st.pauseTimer += dt;
        if (st.pauseTimer >= 1.4) {
          st.boatT = 0;
          st.pauseTimer = 0;
        }
      }
    },
    measure(st) {
      const sol = solveRiverMotion(st.vBoat, st.angleDeg, st.vRiver, st.width);
      const xMaxDrift = Math.max(15, Math.abs((6 + sol.vxBoat) * sol.tCross), Math.abs(sol.vxBoat * sol.tCross));
      const yMinPlot = Math.min(-10, Math.floor(Math.min(0, sol.vxBoat * sol.tCross) / 10) * 10 - 5);
      const yMaxPlot = Math.max(15, Math.ceil(Math.max(10, (6 + sol.vxBoat) * sol.tCross) / 10) * 10 + 5);
      return {
        metrics: [
          { label: 'Karşı Kıyı Süresi (t)', value: fmt(sol.tCross, 2), unit: 's' },
          { label: 'Sürüklenme (Δx)', value: `${sol.driftX >= 0 ? '+' : ''}${fmt(sol.driftX, 1)}`, unit: 'm' },
          { label: 'Yere Göre Hız (v_yere)', value: fmt(sol.vGround, 2), unit: 'm/s' },
          { label: 'Dik Hız Bileşeni (v_y)', value: fmt(sol.vy, 2), unit: 'm/s' }
        ],
        headers: ['v_suya (m/s)', 'θ (°)', 'v_akıntı (m/s)', 't (s)', 'Δx (m)', 'v_yere (m/s)'],
        row: [
          fmt(st.vBoat, 1),
          fmt(st.angleDeg, 0),
          fmt(st.vRiver, 1),
          fmt(sol.tCross, 2),
          fmt(sol.driftX, 1),
          fmt(sol.vGround, 2)
        ],
        plot: {
          title: 'Akıntı Sürüklenmesi – Akıntı Hızı',
          xLabel: 'Akıntı Hızı v_akıntı (m/s)',
          yLabel: 'Sürüklenme Δx (m)',
          xMin: 0,
          xMax: 6,
          yMin: Number.isFinite(yMinPlot) ? yMinPlot : -40,
          yMax: Number.isFinite(yMaxPlot) ? Math.max(yMaxPlot, yMinPlot + 10) : Math.max(40, xMaxDrift),
          color: PALETTE.red,
          curveFn: (va) => (va + sol.vxBoat) * sol.tCross,
          point: { x: st.vRiver, y: sol.driftX }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 12.6, '', 7.4);
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const sol = solveRiverMotion(st.vBoat, st.angleDeg, st.vRiver, st.width);

      const yBotBank = -2.05;
      const yTopBank = 2.05;
      const riverWorldH = yTopBank - yBotBank; // 4.1 world units represents st.width meters
      const worldPerMeter = riverWorldH / st.width;

      // Keep both start O and landing L cleanly inside [-4.8, 4.8]
      const rawDriftW = sol.driftX * worldPerMeter;
      const spanLimit = 8.4;
      const horizCompress = Math.abs(rawDriftW) > spanLimit ? spanLimit / Math.abs(rawDriftW) : 1.0;
      const effScaleX = worldPerMeter * horizCompress;
      const driftW = sol.driftX * effScaleX;
      const xStart = clamp(-driftW * 0.45, -4.1, 4.1);
      const xTargetK = xStart;
      const xLandL = xStart + driftW;

      const frac = clamp((Number.isFinite(st.boatT) ? st.boatT : (st.t || 0)) / Math.max(0.01, sol.tCross), 0, 1);
      const boatX = xStart + driftW * frac;
      const boatY = yBotBank + riverWorldH * frac;

      // 1. River water body
      const pTopL = lab.toScreen(-6.4, yTopBank);
      const pBotR = lab.toScreen(6.4, yBotBank);
      ctx.save();
      const waterGrad = ctx.createLinearGradient(0, pTopL.y, 0, pBotR.y);
      if (dark) {
        waterGrad.addColorStop(0, '#0c4a6e');
        waterGrad.addColorStop(0.5, '#075985');
        waterGrad.addColorStop(1, '#0c4a6e');
      } else {
        waterGrad.addColorStop(0, '#7dd3fc');
        waterGrad.addColorStop(0.5, '#38bdf8');
        waterGrad.addColorStop(1, '#7dd3fc');
      }
      ctx.fillStyle = waterGrad;
      ctx.fillRect(pTopL.x, pTopL.y, pBotR.x - pTopL.x, pBotR.y - pTopL.y);

      // Animated current streamlines
      const streamRows = [-1.45, -0.75, 0.0, 0.75, 1.45];
      ctx.strokeStyle = dark ? 'rgba(186, 230, 253, 0.24)' : 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (let r = 0; r < streamRows.length; r++) {
        const wy = streamRows[r];
        const rowShift = ((st.waterPhase * 1.4 + r * 1.1) % 2.4);
        for (let wx = -6.8 + rowShift; wx < 6.4; wx += 2.4) {
          const sp1 = lab.toScreen(wx, wy);
          const sp2 = lab.toScreen(wx + 0.95, wy);
          ctx.beginPath();
          ctx.moveTo(sp1.x, sp1.y);
          ctx.lineTo(sp2.x, sp2.y);
          ctx.stroke();
          if (st.vRiver > 0.1) {
            ctx.beginPath();
            ctx.moveTo(sp2.x - 5, sp2.y - 3);
            ctx.lineTo(sp2.x, sp2.y);
            ctx.lineTo(sp2.x - 5, sp2.y + 3);
            ctx.stroke();
          }
        }
      }

      // 2. Top & bottom riverbanks
      const pTopEdge = lab.toScreen(-6.4, 3.7);
      const pBotEdge = lab.toScreen(6.4, -3.7);
      const bankGradTop = ctx.createLinearGradient(0, pTopEdge.y, 0, pTopL.y);
      bankGradTop.addColorStop(0, dark ? '#14532d' : '#86efac');
      bankGradTop.addColorStop(0.82, dark ? '#166534' : '#4ade80');
      bankGradTop.addColorStop(1, dark ? '#78350f' : '#d97706');
      ctx.fillStyle = bankGradTop;
      ctx.fillRect(pTopL.x, pTopEdge.y, pBotR.x - pTopL.x, pTopL.y - pTopEdge.y);

      const bankGradBot = ctx.createLinearGradient(0, pBotR.y, 0, pBotEdge.y);
      bankGradBot.addColorStop(0, dark ? '#78350f' : '#d97706');
      bankGradBot.addColorStop(0.18, dark ? '#166534' : '#4ade80');
      bankGradBot.addColorStop(1, dark ? '#14532d' : '#86efac');
      ctx.fillStyle = bankGradBot;
      ctx.fillRect(pTopL.x, pBotR.y, pBotR.x - pTopL.x, pBotEdge.y - pBotR.y);

      // Crisp shoreline borders
      ctx.strokeStyle = dark ? '#92400e' : '#b45309';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(pTopL.x, pTopL.y);
      ctx.lineTo(pBotR.x, pTopL.y);
      ctx.moveTo(pTopL.x, pBotR.y);
      ctx.lineTo(pBotR.x, pBotR.y);
      ctx.stroke();

      // 3. Starting pier (O) at bottom bank
      const pO = lab.toScreen(xStart, yBotBank);
      ctx.fillStyle = dark ? '#78350f' : '#92400e';
      ctx.strokeStyle = dark ? '#d97706' : '#451a03';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, pO.x - 16, pO.y - 5, 32, 18, 3);
      ctx.fill();
      ctx.stroke();

      // 4. Reference perpendicular line O -> K and actual trajectory O -> L
      const pK = lab.toScreen(xTargetK, yTopBank);
      const pL = lab.toScreen(xLandL, yTopBank);
      ctx.strokeStyle = dark ? 'rgba(226, 232, 240, 0.32)' : 'rgba(15, 23, 42, 0.30)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(pO.x, pO.y);
      ctx.lineTo(pK.x, pK.y);
      ctx.stroke();

      // Actual path (ground frame)
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(pO.x, pO.y);
      ctx.lineTo(pL.x, pL.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Markers at O, K, L
      const drawMarker = (pt, col, label, dy) => {
        ctx.fillStyle = col;
        ctx.strokeStyle = dark ? '#0f172a' : '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = '700 11.5px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, pt.x, pt.y + dy);
      };
      drawMarker(pO, PALETTE.cyan, 'O (İskele)', 22);
      drawMarker(pK, PALETTE.slate, 'K (Karşı)', -18);
      if (Math.abs(pL.x - pK.x) > 18) {
        drawMarker(pL, PALETTE.red, 'L (Çıkış)', -18);
      } else {
        drawMarker(pL, PALETTE.emerald, 'Karşı kıyı', -18);
      }

      // Drift Δx dimension bracket along top bank
      if (Math.abs(pL.x - pK.x) > 10) {
        const dimY = pTopL.y - 36;
        ctx.strokeStyle = PALETTE.red;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(pK.x, dimY);
        ctx.lineTo(pL.x, dimY);
        ctx.moveTo(pK.x, dimY - 5);
        ctx.lineTo(pK.x, dimY + 5);
        ctx.moveTo(pL.x, dimY - 5);
        ctx.lineTo(pL.x, dimY + 5);
        ctx.stroke();
        ctx.font = '700 11.5px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = PALETTE.red;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`Δx = ${sol.driftX >= 0 ? '+' : ''}${fmt(sol.driftX, 1)} m`, (pK.x + pL.x) * 0.5, dimY - 4);
      }

      // River width dimension on far left
      const pDimBot = lab.toScreen(-5.45, yBotBank);
      const pDimTop = lab.toScreen(-5.45, yTopBank);
      ctx.strokeStyle = dark ? 'rgba(226,232,240,0.6)' : 'rgba(15,23,42,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pDimBot.x, pDimBot.y);
      ctx.lineTo(pDimTop.x, pDimTop.y);
      ctx.moveTo(pDimBot.x - 5, pDimBot.y);
      ctx.lineTo(pDimBot.x + 5, pDimBot.y);
      ctx.moveTo(pDimTop.x - 5, pDimTop.y);
      ctx.lineTo(pDimTop.x + 5, pDimTop.y);
      ctx.stroke();
      ctx.font = '700 11px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`d = ${st.width} m`, pDimBot.x + 8, (pDimBot.y + pDimTop.y) * 0.5);

      // 5. Boat / swimmer hull oriented along heading θ (v_suya direction)
      const pBoat = lab.toScreen(boatX, boatY);
      ctx.save();
      ctx.translate(pBoat.x, pBoat.y);
      ctx.rotate(-sol.rad); // Canvas Y-down, world angle CCW from +x
      // Boat wake
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-18, -6);
      ctx.lineTo(-30, -11);
      ctx.moveTo(-18, 6);
      ctx.lineTo(-30, 11);
      ctx.stroke();
      // Photorealistic top-down motorboat sprite (with procedural hull fallback)
      const boatDrawn = drawSimSprite(ctx, 'motorboat_top', 0, 0, 58, {
        maxH: 26,
        anchorY: 'center',
        shadow: true,
        shadowBlur: 6,
        shadowOffsetY: 3
      });
      if (!boatDrawn) {
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.quadraticCurveTo(10, -10, -16, -9);
        ctx.lineTo(-18, 9);
        ctx.quadraticCurveTo(10, 10, 20, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = PALETTE.cyan;
        drawRoundedRect(ctx, -9, -5, 14, 10, 3);
        ctx.fill();
      }
      ctx.restore();

      // 6. Tip-to-tail velocity vectors at boat position
      if (lab.showVectors) {
        const vScale = 0.24;
        const bx = sol.vxBoat * vScale;
        const by = sol.vy * vScale;
        const rx = st.vRiver * vScale;
        lab.drawVector(boatX, boatY, bx, by, {
          color: PALETTE.cyan,
          label: `v_suya = ${fmt(st.vBoat, 1)} m/s`
        });
        if (st.vRiver > 0.05) {
          lab.drawVector(boatX + bx, boatY + by, rx, 0, {
            color: PALETTE.amber,
            label: `v_akıntı = ${fmt(st.vRiver, 1)} m/s`
          });
        }
        lab.drawVector(boatX, boatY, bx + rx, by, {
          color: PALETTE.emerald,
          label: `v_yere = ${fmt(sol.vGround, 1)} m/s`
        });
      }

      // Status pill at bottom center
      const pBanner = lab.toScreen(0, -3.15);
      const badgeMsg = Math.abs(sol.driftX) < 0.4
        ? `Tam Karşıya Çıkış! t = ${fmt(sol.tCross, 2)} s · Δx ≈ 0 m`
        : `Geçiş süresi ${fmt(sol.tCross, 2)} s · Sürüklenme ${sol.driftX >= 0 ? '+' : ''}${fmt(sol.driftX, 1)} m`;
      drawBadge(ctx, pBanner.x, pBanner.y, badgeMsg, Math.abs(sol.driftX) < 0.4 ? PALETTE.emerald : PALETTE.cyan, dark);

      ctx.restore();
    }
  },

  /* =========================================================================
   * 2. FİZ.10.3.4-olcum — Ampermetre ve Voltmetre Bağlantısı (Doğru vs Hatalı)
   * ========================================================================= */
  {
    code: 'FİZ.10.3.4-olcum',
    outcomeCode: 'FİZ.10.3.4',
    supplementary: true,
    grade: 10,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    title: 'Ampermetre ve Voltmetre Bağlantısı',
    formula: 'I = V / R_eş  |  R_A = 0.05 Ω (Seri)  |  R_V = 10 000 Ω (Paralel)',
    skill: 'FBAB12 • Devre Ölçüm Aletlerini Doğru Bağlama ve Hata Analizi',
    outcome: 'Bir elektrik devresinde akım şiddetini ölçen ampermetrenin devreye seri, potansiyel farkı ölçen voltmetrenin devre elemanına paralel bağlanması gerektiğini iç dirençleri üzerinden açıklar; hatalı bağlantıların sonuçlarını analiz eder.',
    context: 'Ampermetre ve voltmetreyi farklı biçimlerde bağladığında ölçümler nasıl değişir?',
    guide: [
      'Doğru Bağlama modunda ampermetrenin ana kola seri, voltmetrenin lambaya paralel bağlandığını ve lambanın tam parlaklıkta yandığını gözlemle.',
      'Bağlantı türünü "Ampermetre Paralel — Hatalı!" yap: düşük iç dirençli ampermetrenin lambayı kısa devre yaptığını, akımın aşırı yükseldiğini ve lambanın söndüğünü incele.',
      'Bağlantı türünü "Voltmetre Seri — Hatalı!" yap: 10 000 Ω iç direnç yüzünden devre akımının mA düzeyine düştüğünü, lambanın yanmadığını ama voltmetrenin neredeyse pil gerilimini okuduğunu gör.',
      'Kaynak gerilimi ve lamba direncini değiştirerek her üç durumda I–V grafiğinin eğimini karşılaştır.'
    ],
    steps: [
      'Tahmin Et: Voltmetreyi devreye seri veya ampermetreyi lambaya paralel bağlarsan akım ve lamba parlaklığı nasıl etkilenir?',
      'Gözle: Doğru bağlantı ile iki hatalı bağlantı düzenini sırayla seçip ampermetre, voltmetre ve lamba durumlarını karşılaştır.',
      'Açıkla: İdeal ampermetrenin çok küçük, voltmetrenin çok büyük iç dirence sahip olmasının doğru bağlama kuralını nasıl belirlediğini açıkla.'
    ],
    misconception: 'Voltmetrenin devreye seri bağlandığında sıfır göstereceği ya da ampermetrenin paralel bağlandığında yalnızca akımı ölçmeye devam edeceği sanılır. Oysa seri voltmetre çok büyük iç direnciyle akımı neredeyse keser (lamba söner) ve pil gerilimini okur; paralel ampermetre ise çok küçük iç direnciyle kısa devre oluşturarak aşırı akım çeker.',
    boundary: 'Gerçekçi laboratuvar ölçüm aletleri modellenmiştir: R_A = 0.05 Ω, R_V = 10 000 Ω ve üreteç/hat iç direnci r_iç = 0.25 Ω alınmıştır.',
    legend: [
      { color: PALETTE.emerald, label: 'Ampermetre (R_A = 0.05 Ω)' },
      { color: PALETTE.blue, label: 'Voltmetre (R_V = 10 kΩ)' },
      { color: PALETTE.amber, label: 'Normal Akım Yönü' },
      { color: PALETTE.red, label: 'Kısa Devre / Aşırı Akım' }
    ],
    controls: [
      {
        id: 'wiring',
        label: 'Bağlantı Düzeni',
        type: 'select',
        default: 'correct',
        options: [
          { value: 'correct', label: 'Doğru Bağlama (A Seri, V Paralel)' },
          { value: 'ammeter_parallel', label: 'Ampermetre Paralel — Hatalı!' },
          { value: 'voltmeter_series', label: 'Voltmetre Seri — Hatalı!' }
        ]
      },
      { id: 'voltage', label: 'Kaynak Gerilimi', min: 6, max: 24, step: 1, default: 12, unit: 'V' },
      { id: 'resistance', label: 'Lamba Direnci', min: 4, max: 24, step: 1, default: 12, unit: 'Ω' }
    ],
    presets: [
      { label: 'Doğru Bağlama', values: { wiring: 'correct', voltage: 12, resistance: 12 } },
      { label: 'Hata 1: Ampermetre Paralel', values: { wiring: 'ammeter_parallel', voltage: 12, resistance: 12 } },
      { label: 'Hata 2: Voltmetre Seri', values: { wiring: 'voltmeter_series', voltage: 12, resistance: 12 } },
      { label: 'Yüksek Gerilim', values: { wiring: 'correct', voltage: 24, resistance: 6 } }
    ],
    probe: {
      question: 'İç direnci çok büyük olan bir voltmetre, bir lambanın bulunduğu basit elektrik devresine yanlışlıkla SERİ bağlanırsa ne gözlemlenir?',
      options: [
        'Lamba çok parlak yanar ve voltmetre sıfır gösterir.',
        'Kısa devre oluşur ve sigorta atar.',
        'Lamba yanmaz, voltmetre üreteç gerilimini okur.',
        'Lamba normal yanar, voltmetre akım şiddetini ölçer.'
      ],
      correct: 2,
      explanation: 'Voltmetrenin iç direnci çok büyük (≈10 kΩ) olduğu için seri bağlandığında devre akımını mA düzeyine düşürür; lamba ışık veremez, üreteç geriliminin neredeyse tamamı voltmetre uçlarında görülür.'
    },
    init(st) {
      st.phase = 0;
      st.blink = 0;
    },
    onControlChange(st) {
      st.blink = 0;
    },
    update(st, dt) {
      const sol = solveMeterCircuit(st.wiring, st.voltage, st.resistance);
      const flowSpeed = sol.shortCircuit ? 95 : clamp(sol.iTotal * 22, 0, 70);
      st.phase += flowSpeed * dt;
      st.blink += dt;
    },
    measure(st) {
      const sol = solveMeterCircuit(st.wiring, st.voltage, st.resistance);
      const power = sol.pLamp < 0.001
        ? { value: fmt(sol.pLamp * 1e6, 2), unit: 'µW' }
        : sol.pLamp < 1
          ? { value: fmt(sol.pLamp * 1e3, 2), unit: 'mW' }
          : { value: fmt(sol.pLamp, 2), unit: 'W' };
      const iDisp = sol.iAmmeter < 0.05 ? `${fmt(sol.iAmmeter * 1000, 2)} mA` : `${fmt(sol.iAmmeter, 2)} A`;
      const maxSol = solveMeterCircuit(st.wiring, 24, st.resistance);
      const yMaxPlot = Math.max(0.01, maxSol.iTotal * 1.15);
      return {
        lampPowerW: sol.pLamp,
        metrics: [
          { label: 'Ampermetre (I_A)', value: sol.iAmmeter < 0.05 ? fmt(sol.iAmmeter * 1000, 2) : fmt(sol.iAmmeter, 2), unit: sol.iAmmeter < 0.05 ? 'mA' : 'A' },
          { label: 'Voltmetre (V_V)', value: fmt(sol.vVoltmeter, 2), unit: 'V' },
          { label: 'Lamba Gücü (P)', ...power },
          { label: 'Eşdeğer Direnç', value: sol.rEq > 1000 ? fmt(sol.rEq / 1000, 2) : fmt(sol.rEq, 2), unit: sol.rEq > 1000 ? 'kΩ' : 'Ω' }
        ],
        headers: ['Bağlantı', 'V (V)', 'R (Ω)', 'Ampermetre', 'Voltmetre (V)', 'Lamba Gücü (W)'],
        row: [
          st.wiring === 'correct' ? 'Doğru' : (st.wiring === 'ammeter_parallel' ? 'A Paralel (Hata)' : 'V Seri (Hata)'),
          fmt(st.voltage, 0),
          fmt(st.resistance, 0),
          iDisp,
          fmt(sol.vVoltmeter, 2),
          fmt(sol.pLamp, sol.pLamp < 0.001 ? 9 : sol.pLamp < 1 ? 5 : 2)
        ],
        plot: {
          title: 'Devre Ana Kol Akımı – Kaynak Gerilimi Grafiği',
          xLabel: 'Kaynak Gerilimi V (V)',
          yLabel: 'Ana Kol Akımı I (A)',
          xMin: 0,
          xMax: 24,
          yMin: 0,
          yMax: yMaxPlot,
          color: sol.shortCircuit ? PALETTE.red : (sol.openEffect ? PALETTE.blue : PALETTE.emerald),
          curveFn: (v) => solveMeterCircuit(st.wiring, v, st.resistance).iTotal,
          point: { x: st.voltage, y: sol.iTotal }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0.05, 12.4, '', 7.4);
      lab.drawStudioBay({ mode: 'heat' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const sol = solveMeterCircuit(st.wiring, st.voltage, st.resistance);

      // Laboratory circuit board
      lab.drawCircuitPanel(-5.45, 3.15, 5.45, -2.65);
      {
        const pTL = lab.toScreen(-5.45, 3.15);
        const pBR = lab.toScreen(5.45, -2.65);
        const glowCol = sol.shortCircuit
          ? 'rgba(239, 68, 68, 0.14)'
          : (sol.openEffect ? 'rgba(59, 130, 246, 0.11)' : 'rgba(16, 185, 129, 0.10)');
        ctx.save();
        const wash = ctx.createRadialGradient(
          (pTL.x + pBR.x) * 0.5, (pTL.y + pBR.y) * 0.5, 16,
          (pTL.x + pBR.x) * 0.5, (pTL.y + pBR.y) * 0.5, Math.max(90, (pBR.x - pTL.x) * 0.55)
        );
        wash.addColorStop(0, glowCol);
        wash.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = wash;
        ctx.fillRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y);
        ctx.fillStyle = dark ? '#64748b' : '#94a3b8';
        for (const [sx, sy] of [[pTL.x + 11, pTL.y + 11], [pBR.x - 11, pTL.y + 11], [pTL.x + 11, pBR.y - 11], [pBR.x - 11, pBR.y - 11]]) {
          ctx.beginPath(); ctx.arc(sx, sy, 3.0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      const batX = -4.15;
      const batHalfH = 0.72;
      const topY = 1.60;
      const botY = -1.75;
      const rightX = 3.75;
      const bulbX = 1.25;
      const rBulb = 0.42;
      const bulbTermL = bulbX - 0.82 * rBulb;
      const bulbTermR = bulbX + 0.82 * rBulb;
      const bulbCenterY = topY + rBulb * 1.42;
      const meterR = 0.66;
      const maxRefPower = 24;
      const brightness = clamp(sol.pLamp / maxRefPower, 0, 1.15);

      if (st.wiring === 'correct') {
        const amX = -1.75;
        const parL = -0.25;
        const parR = 2.75;
        const parY = -0.10;

        // Main outer loop (connects cleanly to battery ±0.72, ammeter left/right, and bulb socket posts)
        drawWire(lab, [[batX, batHalfH], [batX, topY], [amX - meterR, topY]]);
        drawWire(lab, [[amX + meterR, topY], [bulbTermL, topY]]);
        drawWire(lab, [[bulbTermR, topY], [rightX, topY], [rightX, botY], [batX, botY], [batX, -batHalfH]]);

        // Parallel voltmeter branch across bulb
        drawWire(lab, [[parL, topY], [parL, parY], [bulbX - meterR, parY]], PALETTE.blue, 2.5);
        drawWire(lab, [[bulbX + meterR, parY], [parR, parY], [parR, topY]], PALETTE.blue, 2.5);

        // Animated current chevrons along main loop
        const chevSpd = 0.05;
        lab.drawCurrentChevrons([[batX, batHalfH + 0.05], [batX, topY], [amX - meterR - 0.04, topY]], chevSpd, PALETTE.amber, st.phase);
        lab.drawCurrentChevrons([[amX + meterR + 0.04, topY], [bulbTermL - 0.04, topY]], chevSpd, PALETTE.amber, st.phase);
        lab.drawCurrentChevrons([[bulbTermR + 0.04, topY], [rightX, topY], [rightX, botY], [batX, botY], [batX, -batHalfH - 0.05]], chevSpd, PALETTE.amber, st.phase);

        // Terminals
        lab.drawCircuitTerminal(batX, topY, PALETTE.red);
        lab.drawCircuitTerminal(batX, botY, PALETTE.blue);
        lab.drawCircuitTerminal(parL, topY, PALETTE.blue);
        lab.drawCircuitTerminal(parR, topY, PALETTE.blue);
        lab.drawCircuitTerminal(rightX, topY, PALETTE.slate);
        lab.drawCircuitTerminal(rightX, botY, PALETTE.slate);

        // Gauges
        lab.drawAnalogGauge(amX, topY, meterR, sol.iAmmeter, 6, 'A (Seri)', 'A', PALETTE.emerald);
        lab.drawAnalogGauge(bulbX, parY, meterR, sol.vVoltmeter, 24, 'V (Paralel)', 'V', PALETTE.blue);
      } else if (st.wiring === 'ammeter_parallel') {
        const parL = -0.35;
        const parR = 2.85;
        const parAmY = -0.05;
        const parVY = -1.75;

        // Main outer loop
        drawWire(lab, [[batX, batHalfH], [batX, topY], [bulbTermL, topY]]);
        drawWire(lab, [[bulbTermR, topY], [rightX, topY], [rightX, botY], [batX, botY], [batX, -batHalfH]]);

        // Faulty parallel ammeter branch (short-circuit path highlighted in red!)
        drawWire(lab, [[parL, topY], [parL, parAmY], [bulbX - meterR, parAmY]], PALETTE.red, 3.6);
        drawWire(lab, [[bulbX + meterR, parAmY], [parR, parAmY], [parR, topY]], PALETTE.red, 3.6);

        // Voltmeter connected across source/node cleanly on the left branch
        const vmX = -2.15;
        drawWire(lab, [[-2.95, topY], [-2.95, parAmY], [vmX - meterR * 0.92, parAmY]], PALETTE.blue, 2.3);
        drawWire(lab, [[vmX + meterR * 0.92, parAmY], [-1.35, parAmY], [-1.35, botY]], PALETTE.blue, 2.3);

        // Heavy red short-circuit current chevrons bypassing the bulb
        const chevSpd = 0.08;
        lab.drawCurrentChevrons([[batX, batHalfH + 0.05], [batX, topY], [parL, topY], [parL, parAmY], [bulbX - meterR - 0.05, parAmY]], chevSpd, PALETTE.red, st.phase);
        lab.drawCurrentChevrons([[bulbX + meterR + 0.05, parAmY], [parR, parAmY], [parR, topY], [rightX, topY], [rightX, botY], [batX, botY], [batX, -batHalfH - 0.05]], chevSpd, PALETTE.red, st.phase);

        lab.drawCircuitTerminal(batX, topY, PALETTE.red);
        lab.drawCircuitTerminal(batX, botY, PALETTE.blue);
        lab.drawCircuitTerminal(parL, topY, PALETTE.red);
        lab.drawCircuitTerminal(parR, topY, PALETTE.red);
        lab.drawCircuitTerminal(-2.95, topY, PALETTE.blue);
        lab.drawCircuitTerminal(-1.35, botY, PALETTE.blue);
        lab.drawCircuitTerminal(rightX, topY, PALETTE.slate);
        lab.drawCircuitTerminal(rightX, botY, PALETTE.slate);

        lab.drawAnalogGauge(bulbX, parAmY, meterR, Math.min(sol.iAmmeter, 60), 60, 'A (PARALEL!)', 'A', PALETTE.red);
        lab.drawAnalogGauge(vmX, parAmY, meterR * 0.92, sol.vVoltmeter, 24, 'V', 'V', PALETTE.blue);

        // Pulsing fuse warning badge inside top-left panel
        const pulse = 0.55 + 0.45 * Math.sin(st.blink * 8);
        ctx.save();
        ctx.globalAlpha = pulse;
        const pWarn = lab.toScreen(-1.7, 2.62);
        drawBadge(ctx, pWarn.x, pWarn.y, 'SİGORTA UYARISI: AŞIRI AKIM!', PALETTE.red, dark);
        ctx.restore();
      } else {
        // voltmeter_series: Voltmeter in series on top branch, Ammeter in series on bottom branch
        const vmX = -1.75;
        const amX = 0.10;

        drawWire(lab, [[batX, batHalfH], [batX, topY], [vmX - meterR, topY]]);
        drawWire(lab, [[vmX + meterR, topY], [bulbTermL, topY]]);
        drawWire(lab, [[bulbTermR, topY], [rightX, topY], [rightX, botY], [amX + meterR, botY]]);
        drawWire(lab, [[amX - meterR, botY], [batX, botY], [batX, -batHalfH]]);

        lab.drawCircuitTerminal(batX, topY, PALETTE.red);
        lab.drawCircuitTerminal(batX, botY, PALETTE.blue);
        lab.drawCircuitTerminal(rightX, topY, PALETTE.slate);
        lab.drawCircuitTerminal(rightX, botY, PALETTE.slate);

        lab.drawAnalogGauge(vmX, topY, meterR, sol.vVoltmeter, 24, 'V (SERİ!)', 'V', PALETTE.blue);
        lab.drawAnalogGauge(amX, botY, meterR, sol.iAmmeter, 6, 'A (≈0 A)', 'A', PALETTE.emerald);

        const pInfo = lab.toScreen(-1.5, 0.05);
        drawBadge(ctx, pInfo.x, pInfo.y, `R_V = 10 000 Ω → I = ${fmt(sol.iTotal * 1000, 2)} mA`, PALETTE.blue, dark);
      }

      // Draw battery & incandescent bulb on top so terminals stay crisp
      lab.drawBattery(batX, 0, { voltage: st.voltage, halfH: batHalfH, label: 'Üreteç' });
      lab.drawIncandescentBulb(bulbX, bulbCenterY, rBulb, brightness, {
        label: sol.shortCircuit
          ? 'Lamba (Kısa Devre!)'
          : (sol.openEffect ? 'Lamba (Sönük)' : `Lamba · ${fmt(sol.pLamp, 1)} W`)
      });

      // Bottom status badge
      const pStatus = lab.toScreen(0, -3.12);
      const statusCol = sol.shortCircuit ? PALETTE.red : (sol.openEffect ? PALETTE.amber : PALETTE.emerald);
      drawBadge(ctx, pStatus.x, pStatus.y, sol.statusText, statusCol, dark);
      const wModes = ['correct', 'ammeter_parallel', 'voltmeter_series'];
      const wIdx = Math.max(0, wModes.indexOf(st.wiring));
      lab.registerScrubHandle(
        'meter_v',
        -4.0,
        0,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.voltage;
          st.voltage = clamp(Math.round(base - dyPx / 10), 6, 24);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'y', hint: '↕ Gerilim V', getValue: () => st.voltage }
      );
      lab.registerScrubHandle(
        'meter_r',
        0,
        -1.6,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.resistance;
          st.resistance = clamp(Math.round(base + dxPx / 10), 4, 24);
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'x', hint: '⇄ Direnç R (Ω)', getValue: () => st.resistance }
      );
      lab.registerScrubHandle(
        'meter_wiring',
        0,
        2.2,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : wIdx;
          st.wiring = wModes[clamp(Math.round(base + dxPx / 48), 0, wModes.length - 1)];
          this?.onControlChange?.(st);
          st.syncUI?.();
        },
        { radius: 20, color: statusCol, axis: 'x', hint: '⇄ Bağlantı türü', getValue: () => wIdx }
      );
    }
  },

  /* =========================================================================
   * 3. FİZ.10.4.5-stroboskop — Su Dalgalarında Stroboskop ve Dalga Boyu Ölçümü
   * ========================================================================= */
  {
    code: 'FİZ.10.4.5-stroboskop',
    outcomeCode: 'FİZ.10.4.5',
    supplementary: true,
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    supports3D: false,
    title: 'Su Dalgalarında Stroboskop ve Dalga Boyu Ölçümü',
    formula: 'f_dalga = n · f_stroboskop  |  v = λ · f_dalga',
    skill: 'Periyodik Hareketi Dondurarak Dalga Boyu Ölçme',
    outcome: 'Dalga leğeninde ilerleyen doğrusal su dalgalarının dalga boyunu stroboskop yardımıyla ölçer; yarık sayısı, stroboskop frekansı, kaynak frekansı ve su derinliği arasındaki ilişkileri analiz eder.',
    context: 'Dalga leğeninde ilerleyen su dalgalarının dönen yarıklı stroboskop diskinden gözlemlenerek durgun görüntünün yakalanması ve dalga boyunun cetvelle ölçülmesi.',
    guide: [
      'Durgun Görüntü önayarında n = 4 yarık ve fₛ = 3.0 Hz iken f_ölç = n·fₛ = 12 Hz olduğunu ve stroboskop penceresinde dalgaların tamamen durduğunu gözlemle.',
      'Stroboskop frekansını 2.7 Hz’e düşürerek dalgaların ileri kaydığını, 3.4 Hz’e çıkararak ise geriye gidiyormuş gibi göründüğünü (stroboskopik yanılsama) incele.',
      'Su derinliğini Sığ → Orta → Derin olarak değiştir: kaynak frekansı sabitken yayılma hızı v arttığı için ölçülen dalga boyu λ’nın büyüdüğünü cetvel üzerinde doğrula.',
      'Yarık sayısını n = 6 yap ve dalgaları yeniden durdurmak için gereken yeni fₛ = f_d / n değerini bul.'
    ],
    steps: [
      'Durgun Görüntü önayarında n = 4 yarık ve fₛ = 3.0 Hz iken f_ölç = n·fₛ = 12 Hz olduğunu ve stroboskop penceresinde dalgaların tamamen durduğunu gözlemle.',
      'Stroboskop frekansını 2.7 Hz’e düşürerek dalgaların ileri kaydığını, 3.4 Hz’e çıkararak ise geriye gidiyormuş gibi göründüğünü (stroboskopik yanılsama) incele.',
      'Su derinliğini Sığ → Orta → Derin olarak değiştir: kaynak frekansı sabitken yayılma hızı v arttığı için ölçülen dalga boyu λ’nın büyüdüğünü cetvel üzerinde doğrula.',
      'Yarık sayısını n = 6 yap ve dalgaları yeniden durdurmak için gereken yeni fₛ = f_d / n değerini bul.'
    ],
    misconception: 'Stroboskop frekansı artırıldığında su dalgalarının gerçek frekansının veya dalga boyunun değiştiği sanılır. Oysa stroboskop yalnızca gözlem aracını (yarık geçiş frekansını) değiştirir; dalgaların gerçek hızı yalnızca ortamın derinliğine, frekansı ise yalnızca dalga kaynağına bağlıdır.',
    boundary: 'Dalga leğeninde derinlik her noktada sabittir; sönümlenme ve kenar yansımaları ihmal edilmiştir.',
    legend: [
      { color: PALETTE.cyan, label: 'Gerçek İlerleyen Su Dalgaları' },
      { color: PALETTE.emerald, label: 'Durgun Görüntü' },
      { color: PALETTE.amber, label: 'Ölçülen Dalga Boyu (λ)' }
    ],
    controls: [
      { id: 'fWave', label: 'Kaynak Frekansı', min: 4, max: 16, step: 0.5, default: 12, unit: 'Hz' },
      {
        id: 'slits',
        label: 'Yarık Sayısı',
        type: 'select',
        default: '4',
        options: [
          { value: '2', label: '2 Yarık' },
          { value: '4', label: '4 Yarık' },
          { value: '6', label: '6 Yarık' },
          { value: '8', label: '8 Yarık' }
        ]
      },
      { id: 'fStrob', label: 'Stroboskop Frekansı', min: 0.5, max: 6.0, step: 0.1, default: 3.0, unit: 'Hz' },
      {
        id: 'depth',
        label: 'Su Derinliği',
        type: 'select',
        default: 'medium',
        options: [
          { value: 'shallow', label: 'Sığ (v = 24 cm/s)' },
          { value: 'medium', label: 'Orta (v = 36 cm/s)' },
          { value: 'deep', label: 'Derin (v = 48 cm/s)' }
        ]
      }
    ],
    presets: [
      { label: 'Durgun Görüntü', values: { fWave: 12, slits: '4', fStrob: 3.0, depth: 'medium' } },
      { label: 'İleri Kayma', values: { fWave: 12, slits: '4', fStrob: 2.7, depth: 'medium' } },
      { label: 'Geriye Kayma', values: { fWave: 12, slits: '4', fStrob: 3.4, depth: 'medium' } },
      { label: 'Derin Ortam', values: { fWave: 12, slits: '6', fStrob: 2.0, depth: 'deep' } }
    ],
    probe: {
      question: '4 yarıklı bir stroboskop saniyede 3 devir (fₛ = 3 Hz) döndürüldüğünde dalga leğenindeki su dalgaları ilk kez durgun görünüyor ve ardışık iki tepe arası 3 cm ölçülüyor. Su dalgalarının yayılma hızı kaç cm/s’dir?',
      options: [
        '12 cm/s',
        '24 cm/s',
        '36 cm/s',
        '48 cm/s'
      ],
      correct: 2,
      explanation: 'Dalga frekansı f_d = n · fₛ = 4 · 3 = 12 Hz bulunur. Yayılma hızı v = λ · f_d = 3 · 12 = 36 cm/s olur.'
    },
    init(st) {
      st.realPhase = 0;
      st.apparentPhase = 0;
      st.diskAngle = 0;
    },
    onControlChange() {
      // Keep continuous phase so user smoothly tunes fStrob to freeze waves
    },
    update(st, dt) {
      const sol = solveStroboscope(st.fWave, st.slits, st.fStrob, st.depth);
      st.realPhase = (st.realPhase + st.fWave * dt * 0.45) % 1000;
      st.apparentPhase = (st.apparentPhase + sol.fApparent * dt * 0.75) % 1000;
      st.diskAngle = (st.diskAngle + 2 * Math.PI * st.fStrob * dt * 0.35) % (2 * Math.PI);
    },
    measure(st) {
      const sol = solveStroboscope(st.fWave, st.slits, st.fStrob, st.depth);
      const slipMag = Math.abs(sol.fApparent);
      const curveSlip = (fs) => {
        const fm = sol.n * fs;
        const k = Math.round(st.fWave / Math.max(0.1, fm));
        return Math.abs(st.fWave - k * fm);
      };
      let maxPlotY = 4;
      for (let fs = 0.5; fs <= 6.0; fs += 0.2) {
        maxPlotY = Math.max(maxPlotY, curveSlip(fs));
      }
      return {
        metrics: [
          { label: 'Ölçüm Frekansı', value: fmt(sol.fMeas, 1), unit: 'Hz' },
          { label: 'Görünür Kayma (f_gör)', value: `${sol.fApparent >= 0 ? '+' : ''}${fmt(sol.fApparent, 2)}`, unit: 'Hz' },
          { label: 'Dalga Boyu (λ)', value: fmt(sol.lambdaCm, 2), unit: 'cm' },
          { label: 'Yayılma Hızı (v)', value: fmt(sol.vCm, 0), unit: 'cm/s' }
        ],
        headers: ['f_d (Hz)', 'n', 'fₛ (Hz)', 'Frekans (Hz)', 'λ (cm)', 'v (cm/s)'],
        row: [
          fmt(st.fWave, 1),
          String(sol.n),
          fmt(st.fStrob, 1),
          fmt(sol.fMeas, 1),
          fmt(sol.lambdaCm, 2),
          fmt(sol.vCm, 0)
        ],
        plot: {
          title: 'Görünür Kayma Hızı – Stroboskop Frekansı',
          xLabel: 'Stroboskop Frekansı fₛ (Hz)',
          yLabel: 'Görünür Kayma |f_gör| (Hz)',
          xMin: 0.5,
          xMax: 6.0,
          yMin: 0,
          yMax: Math.ceil(maxPlotY * 1.15),
          color: sol.isFrozen ? PALETTE.emerald : PALETTE.cyan,
          curveFn: curveSlip,
          point: { x: st.fStrob, y: slipMag }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 12.6, '', 7.4);
      lab.drawStudioBay({ mode: 'waves' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const sol = solveStroboscope(st.fWave, st.slits, st.fStrob, st.depth);

      // Grounded laboratory workbench beneath the wave tank and stroboscope stand
      const benchYWorld = -2.92;
      lab.drawLabBench(benchYWorld, -6.1, 6.1, { thickness: 0.34 });
      const pBench = lab.toScreen(0, benchYWorld);

      // Wave tank bounds in world coordinates (left-to-center-right)
      const tankL = -5.65;
      const tankR = 1.95;
      const tankT = 2.45;
      const tankB = -1.75;
      const tankW = tankR - tankL; // 7.6 world units -> represents 16 cm!
      const cmSpan = 16;
      const worldPerCm = tankW / cmSpan;
      const lambdaW = sol.lambdaCm * worldPerCm;

      const pTL = lab.toScreen(tankL, tankT);
      const pBR = lab.toScreen(tankR, tankB);
      const pxW = pBR.x - pTL.x;
      const pxH = pBR.y - pTL.y;

      ctx.save();
      // Contact shadow & rubber-tipped aluminum leveling feet supporting wave tank on bench
      const shTank = ctx.createRadialGradient((pTL.x + pBR.x) * 0.5, pBench.y, 12, (pTL.x + pBR.x) * 0.5, pBench.y, pxW * 0.54);
      shTank.addColorStop(0, dark ? 'rgba(0,0,0,0.48)' : 'rgba(15,23,42,0.18)');
      shTank.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = shTank;
      ctx.fillRect(pTL.x - 10, pBench.y - 5, pxW + 20, 10);
      for (const fx of [pTL.x + 28, pBR.x - 28]) {
        ctx.fillStyle = dark ? '#475569' : '#64748b';
        ctx.fillRect(fx - 5, pBR.y + 5, 10, Math.max(4, pBench.y - pBR.y - 9));
        ctx.fillStyle = dark ? '#1e293b' : '#334155';
        drawRoundedRect(ctx, fx - 12, pBench.y - 5, 24, 5, 2);
        ctx.fill();
      }

      // 1. Wave tank outer acrylic frame with subtle rim highlight
      drawRoundedRect(ctx, pTL.x - 6, pTL.y - 6, pxW + 12, pxH + 12, 10);
      ctx.fillStyle = dark ? '#1e293b' : '#cbd5e1';
      ctx.fill();
      ctx.strokeStyle = dark ? '#475569' : '#64748b';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, pTL.x - 4, pTL.y - 4, pxW + 8, pxH + 8, 8);
      ctx.stroke();

      // Clip inside tank for water & wavefronts
      ctx.save();
      drawRoundedRect(ctx, pTL.x, pTL.y, pxW, pxH, 6);
      ctx.clip();

      // Water base gradient by depth
      const wGrad = ctx.createLinearGradient(0, pTL.y, 0, pBR.y);
      wGrad.addColorStop(0, dark ? sol.depth.waterDarkTop : sol.depth.waterTop);
      wGrad.addColorStop(1, dark ? sol.depth.waterDarkBot : sol.depth.waterBot);
      ctx.fillStyle = wGrad;
      ctx.fillRect(pTL.x, pTL.y, pxW, pxH);

      // Helper to render linear wave crests inside a given x-range
      const drawCrests = (phaseVal, alphaBoost, accentCol) => {
        const shiftW = (((phaseVal % 1) + 1) % 1) * lambdaW;
        const startX = tankL - lambdaW + shiftW;
        const crestHalfPx = Math.max(4, lambdaW * lab.scale * 0.24);
        for (let wx = startX; wx <= tankR + lambdaW; wx += lambdaW) {
          const sp = lab.toScreen(wx, 0);
          const g = ctx.createLinearGradient(sp.x - crestHalfPx, 0, sp.x + crestHalfPx, 0);
          g.addColorStop(0, 'rgba(255,255,255,0)');
          g.addColorStop(0.5, accentCol || `rgba(224, 242, 254, ${alphaBoost})`);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g;
          ctx.fillRect(sp.x - crestHalfPx, pTL.y, crestHalfPx * 2, pxH);

          // Thin bright crest ridge
          ctx.strokeStyle = `rgba(255, 255, 255, ${alphaBoost * 0.85})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(sp.x, pTL.y);
          ctx.lineTo(sp.x, pBR.y);
          ctx.stroke();
        }
      };

      // Top half of tank: Real moving waves (continuous naked-eye view)
      const splitY = (pTL.y + pBR.y) * 0.5;
      ctx.save();
      ctx.beginPath();
      ctx.rect(pTL.x, pTL.y, pxW, splitY - pTL.y);
      ctx.clip();
      drawCrests(st.realPhase, 0.45, null);
      ctx.restore();

      // Bottom half of tank: Stroboscope observation window (moves at f_apparent!)
      ctx.save();
      ctx.beginPath();
      ctx.rect(pTL.x, splitY, pxW, pBR.y - splitY);
      ctx.clip();
      ctx.fillStyle = sol.isFrozen
        ? (dark ? 'rgba(16, 185, 129, 0.14)' : 'rgba(16, 185, 129, 0.12)')
        : (dark ? 'rgba(15, 23, 42, 0.28)' : 'rgba(15, 23, 42, 0.10)');
      ctx.fillRect(pTL.x, splitY, pxW, pBR.y - splitY);
      drawCrests(st.apparentPhase, sol.isFrozen ? 0.82 : 0.65, sol.isFrozen ? 'rgba(167, 243, 208, 0.65)' : null);
      ctx.restore();

      // Divider line between Naked-Eye view and Stroboscope view
      ctx.strokeStyle = sol.isFrozen ? PALETTE.emerald : (dark ? '#94a3b8' : '#334155');
      ctx.lineWidth = 2.0;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(pTL.x, splitY);
      ctx.lineTo(pBR.x, splitY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Vibrating wave generator bar on left edge
      const vibOffset = Math.sin(st.realPhase * 2 * Math.PI) * 3.5;
      ctx.fillStyle = PALETTE.amber;
      ctx.fillRect(pTL.x + 2 + vibOffset, pTL.y + 6, 7, pxH - 12);

      // View labels inside tank
      ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      drawRoundedRect(ctx, pTL.x + 16, pTL.y + 8, 178, 20, 5);
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.fillText('Çıplak Göz (Gerçek Dalgalar)', pTL.x + 24, pTL.y + 13);

      ctx.fillStyle = sol.isFrozen ? 'rgba(6, 78, 59, 0.85)' : 'rgba(15, 23, 42, 0.78)';
      drawRoundedRect(ctx, pTL.x + 16, splitY + 8, 198, 20, 5);
      ctx.fill();
      ctx.fillStyle = sol.isFrozen ? '#6ee7b7' : '#fde68a';
      ctx.fillText(
        sol.isFrozen ? 'Stroboskop Bakışı (DURGUN!)' : 'Stroboskop Bakışı (Kayan)',
        pTL.x + 24,
        splitY + 13
      );

      // Wavelength λ caliper between two adjacent apparent crests in bottom half
      const shiftApp = (((st.apparentPhase % 1) + 1) % 1) * lambdaW;
      let c1 = tankL + 2.2 * worldPerCm;
      const kIdx = Math.ceil((c1 - (tankL - lambdaW + shiftApp)) / lambdaW);
      c1 = tankL - lambdaW + shiftApp + kIdx * lambdaW;
      const c2 = c1 + lambdaW;
      if (c2 < tankR - 0.25) {
        const pC1 = lab.toScreen(c1, -0.88);
        const pC2 = lab.toScreen(c2, -0.88);
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(pC1.x, pC1.y);
        ctx.lineTo(pC2.x, pC2.y);
        ctx.moveTo(pC1.x, pC1.y - 8);
        ctx.lineTo(pC1.x, pC1.y + 8);
        ctx.moveTo(pC2.x, pC2.y - 8);
        ctx.lineTo(pC2.x, pC2.y + 8);
        ctx.stroke();

        const midX = (pC1.x + pC2.x) * 0.5;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        drawRoundedRect(ctx, midX - 42, pC1.y - 26, 84, 20, 5);
        ctx.fill();
        ctx.font = '700 11px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = PALETTE.amber;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`λ = ${fmt(sol.lambdaCm, 2)} cm`, midX, pC1.y - 16);
      }
      ctx.restore(); // end tank clip

      // 2. Centimeter ruler along bottom of wave tank
      const rTop = pBR.y + 10;
      const rH = 26;
      drawRoundedRect(ctx, pTL.x, rTop, pxW, rH, 4);
      ctx.fillStyle = dark ? '#1e293b' : '#fef3c7';
      ctx.fill();
      ctx.strokeStyle = dark ? '#475569' : '#d97706';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.strokeStyle = dark ? '#cbd5e1' : '#78350f';
      ctx.fillStyle = dark ? '#cbd5e1' : '#78350f';
      ctx.font = '600 9.5px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      for (let cm = 0; cm <= cmSpan; cm++) {
        const sp = lab.toScreen(tankL + cm * worldPerCm, tankB);
        const major = cm % 2 === 0;
        ctx.lineWidth = major ? 1.4 : 0.9;
        ctx.beginPath();
        ctx.moveTo(sp.x, rTop);
        ctx.lineTo(sp.x, rTop + (major ? 10 : 6));
        ctx.stroke();
        if (major && cm < cmSpan) {
          ctx.fillText(`${cm}`, sp.x, rTop + rH - 2);
        }
      }
      ctx.textAlign = 'right';
      ctx.fillText('cm', pBR.x - 4, rTop + rH - 2);

      // 3. Rotating Slotted Stroboscope Disk mounted on a grounded cast-iron bench stand
      const pDisk = lab.toScreen(4.15, 0.45);
      const diskR = 1.48 * lab.scale;

      // Ground contact shadow & weighted cast-iron base seated flush on workbench
      const shStand = ctx.createRadialGradient(pDisk.x, pBench.y, 4, pDisk.x, pBench.y, diskR * 0.72);
      shStand.addColorStop(0, dark ? 'rgba(0,0,0,0.48)' : 'rgba(15,23,42,0.18)');
      shStand.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = shStand;
      ctx.fillRect(pDisk.x - diskR * 0.72, pBench.y - 5, diskR * 1.44, 10);

      // Vertical chrome retort pole connecting disk axle to cast-iron base
      const poleGrad = ctx.createLinearGradient(pDisk.x - 6, 0, pDisk.x + 6, 0);
      poleGrad.addColorStop(0, dark ? '#475569' : '#64748b');
      poleGrad.addColorStop(0.42, dark ? '#e2e8f0' : '#f8fafc');
      poleGrad.addColorStop(1, dark ? '#1e293b' : '#475569');
      ctx.fillStyle = poleGrad;
      ctx.strokeStyle = dark ? '#334155' : '#475569';
      ctx.lineWidth = 1.1;
      drawRoundedRect(ctx, pDisk.x - 6, pDisk.y + 8, 12, Math.max(20, pBench.y - (pDisk.y + 8) - 8), 3);
      ctx.fill();
      ctx.stroke();

      // Cast-iron weighted foot seated on bench
      const baseGrad = ctx.createLinearGradient(0, pBench.y - 10, 0, pBench.y);
      baseGrad.addColorStop(0, dark ? '#475569' : '#64748b');
      baseGrad.addColorStop(1, dark ? '#0f172a' : '#1e293b');
      ctx.fillStyle = baseGrad;
      ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
      ctx.lineWidth = 1.3;
      drawRoundedRect(ctx, pDisk.x - 42, pBench.y - 10, 84, 10, 4);
      ctx.fill();
      ctx.stroke();

      // Rotating disk body with n radial slits
      ctx.save();
      ctx.translate(pDisk.x, pDisk.y);
      ctx.rotate(st.diskAngle);

      ctx.fillStyle = dark ? '#0f172a' : '#1e293b';
      ctx.strokeStyle = sol.isFrozen ? PALETTE.emerald : PALETTE.cyan;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, diskR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cut out n slits
      const slitW = Math.max(5, (diskR * 0.16) * (4 / Math.max(2, sol.n)));
      for (let i = 0; i < sol.n; i++) {
        const ang = (i * 2 * Math.PI) / sol.n;
        ctx.save();
        ctx.rotate(ang);
        ctx.fillStyle = dark ? '#38bdf8' : '#e0f2fe';
        drawRoundedRect(ctx, -slitW * 0.5, -diskR + 3, slitW, diskR * 0.46, 2);
        ctx.fill();
        ctx.restore();
      }

      // Machined brass axle hub
      const hubG = ctx.createRadialGradient(-3, -3, 1, 0, 0, 12);
      hubG.addColorStop(0, '#fef9c3');
      hubG.addColorStop(0.55, '#f59e0b');
      hubG.addColorStop(1, '#78350f');
      ctx.fillStyle = hubG;
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Stroboscope disk label (positioned cleanly above disk, clear of pole)
      ctx.font = '700 11px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`Stroboskop (${sol.n} Yarık)`, pDisk.x, pDisk.y - diskR - 30);
      ctx.font = '600 10.5px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#94a3b8' : '#475569';
      drawRichCtxText(ctx, `Ölçülen frekans ${fmt(sol.fMeas, 1)} Hz`, pDisk.x, pDisk.y - diskR - 14);

      // Top / bottom status badge
      const pTopBadge = lab.toScreen(-1.85, 3.05);
      if (sol.isFrozen) {
        const frozenMsg = sol.isFundamental
          ? `Durgun görüntü · ${fmt(st.fWave, 1)} Hz`
          : `DURGUN GÖRÜNTÜ (Alt Harmonik k=${sol.kHarmonic} · Hedef fₛ = ${fmt(sol.fTargetStrob, 2)} Hz)`;
        drawBadge(ctx, pTopBadge.x, pTopBadge.y, frozenMsg, PALETTE.emerald, dark);
      } else {
        const dirText = sol.fApparent > 0 ? 'İleri Kayıyor →' : '← Geriye Kayıyor';
        drawBadge(
          ctx,
          pTopBadge.x,
          pTopBadge.y,
          `${dirText} (f_gör = ${fmt(sol.fApparent, 2)} Hz · Durdurmak için fₛ = ${fmt(sol.fTargetStrob, 2)} Hz)`,
          PALETTE.amber,
          dark
        );
      }

      ctx.restore();
    }
  }
];
