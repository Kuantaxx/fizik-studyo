/**
 * TYMM Fizik Laboratuvarı v2 — 11. Sınıf Müfredat Tamamlayıcı Simülasyonlar
 * MEB TYMM 2024:
 *  - FİZ.11.2.11-ozinduksiyon : Özindüksiyon Akımı ve Bobin (RL Devresi)
 *  - FİZ.11.3.1-golge         : Tam Gölge, Yarı Gölge ve Tutulmalar
 */
import { clamp, fmt } from '../../core/math.js';
import { PALETTE, drawRichCtxText, measureRichText } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';
import { drawWirePath } from '../enrichment_helpers.js';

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
  const w = tw + 24;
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
  const lightMap = {
    [PALETTE.emerald]: '#047857',
    [PALETTE.cyan]: '#0e7490',
    [PALETTE.amber]: '#92400e',
    [PALETTE.blue]: '#1d4ed8',
    [PALETTE.red]: '#b91c1c',
    [PALETTE.orange]: '#9a3412'
  };
  ctx.fillStyle = isDark ? color : (lightMap[color] || color);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawRichCtxText(ctx, text, x, y + 0.5);
  ctx.restore();
}

function drawWire(lab, pts, color = null, width = 3.0) {
  drawWirePath(lab, pts, color, width);
}

export function solveRL(L, R, V, switchState, t, iStart) {
  const ind = Math.max(0.1, Number(L) || 2);
  const res = Math.max(1, Number(R) || 8);
  const volt = Math.max(1, Number(V) || 12);
  const tau = ind / res;
  const iMax = volt / res;
  const tt = Math.max(0, Number(t) || 0);
  const i0 = Number.isFinite(iStart) ? iStart : (switchState === 'closed' ? 0 : iMax);

  if (switchState === 'closed') {
    const exp = Math.exp(-tt / tau);
    const current = iMax + (i0 - iMax) * exp;
    const dIdt = (iMax - current) / tau;
    const emf = -ind * dIdt;
    return { L: ind, R: res, V: volt, tau, iMax, current, dIdt, emf, isTransient: Math.abs(emf) > 0.25 };
  }
  const exp = Math.exp(-tt / tau);
  const current = i0 * exp;
  const dIdt = -current / tau;
  const emf = -ind * dIdt;
  return { L: ind, R: res, V: volt, tau, iMax, current, dIdt, emf, isTransient: Math.abs(emf) > 0.25 };
}

export function solveShadow(mode, rSource, rObj, dSrcObj, dObjScr) {
  const isPoint = mode === 'point';
  const rS = isPoint ? 0 : Math.max(0.1, Number(rSource) || 0.8);
  const rO = Math.max(0.2, Number(rObj) || 1.2);
  const d1 = Math.max(1.0, Number(dSrcObj) || 4.0);
  const d2 = Math.max(1.0, Number(dObjScr) || 4.0);

  const rPenumbra = rO + ((rO + rS) * d2) / d1;
  const rUmbraSigned = rO + ((rO - rS) * d2) / d1;
  const hasUmbra = rUmbraSigned > 0.02;
  const hasAnnular = !isPoint && rUmbraSigned < -0.02;
  const rUmbra = hasUmbra ? rUmbraSigned : 0;
  const rAntumbra = hasAnnular ? Math.abs(rUmbraSigned) : 0;
  const dApex = rS > rO ? (rO * d1) / (rS - rO) : Infinity;

  let status = 'Tam + Yarı Gölge';
  if (isPoint) status = 'Yalnızca Tam Gölge';
  else if (mode === 'solar') {
    if (hasUmbra) status = 'Tam Güneş Tutulması (Gölge Konisi Dünya’da)';
    else if (hasAnnular) status = 'Halkalı Güneş Tutulması (Uzantı Koni)';
    else status = 'Sınırda Tam / Halkalı Tutulma';
  } else if (mode === 'lunar') {
    status = hasUmbra ? 'Tam Ay Tutulması (Ay Tam Gölgede)' : 'Kısmi / Yarı Gölgeli Ay Tutulması';
  } else if (hasAnnular) {
    status = 'Halkalı (Antumbra) Gölge — Tam Gölge Sona Erdi';
  }

  return {
    isPoint,
    rS,
    rO,
    d1,
    d2,
    rUmbra,
    rUmbraSigned,
    rPenumbra,
    rAntumbra,
    hasUmbra,
    hasAnnular,
    dApex,
    status
  };
}

export const GRADE11_SELF_INDUCTION_SHADOW = [
  {
    code: 'FİZ.11.2.11-ozinduksiyon',
    outcomeCode: 'FİZ.11.2.11',
    supplementary: true,
    grade: 11,
    theme: 'Elektrik ve Manyetizma',
    mode: '2d',
    supports3D: false,
    title: 'Özindüksiyon Akımı ve Bobin',
    formula: 'ε_öz = −L · (ΔI/Δt)  |  I_maks = V / R  |  τ = L / R',
    skill: 'FBAB8 • Değişen Akımın Oluşturduğu Özindüksiyon EMK Analizi',
    outcome: 'Bir bobinden geçen akım değiştiğinde bobinin kendi manyetik akısındaki değişime karşı koyan bir özindüksiyon elektromotor kuvveti (ε_öz) oluşturduğunu ve RL devresinin zaman sabitini analiz eder.',
    context: 'Anahtar kapatıldığında akımın neden aniden yükselmediğini ve anahtar açıldığında bobine paralel bağlı lambanın neden kısa süre parlayıp söndüğünü inceleme.',
    guide: [
      'Anahtarı "Kapalı (Akım Artışı)" konumuna al: akımın kararlı değerine hemen değil belirli bir zaman sabitiyle yükseldiğini ve galvanometrenin negatif (−) özindüksiyon EMK gösterdiğini gözlemle.',
      'Akım kararlı değere ulaştıktan sonra (ΔI/Δt ≈ 0) özindüksiyon EMK’sının sıfıra düştüğünü doğrula.',
      'Anahtarı "Açık (Sönümleme)" konumuna al: bobinin akımın düşmesini engelleyecek yönde pozitif (+) özindüksiyon EMK ürettiğini ve paralel lambanın anlık parlayıp söndüğünü incele.',
      'Özindüksiyon katsayısı L’yi artırarak τ zaman sabitinin ve geçiş süresinin uzadığını grafikte gözlemle.'
    ],
    steps: [
      'Tahmin Et: Akım taşıyan bir bobin devresinde anahtar kapatıldığında veya açıldığında özindüksiyon EMK ne zaman oluşur ve akım sabitlendiğinde değeri kaç olur?',
      'Gözle: Anahtarı "Kapalı" konumuna alıp akımın yükselişini ve (−) özindüksiyon EMK’sının kararlı durumda sıfırlanmasını izle; ardından "Açık" konuma alıp (+) EMK ve L artışının geçiş süresine etkisini kaydet.',
      'Açıkla: ε_öz = −L·(ΔI/Δt) bağıntısına göre özindüksiyon EMK’sının yalnızca akım değişirken oluştuğunu ve Lenz yasasıyla değişime nasıl karşı koyduğunu açıkla.'
    ],
    misconception: 'Özindüksiyon akımının devre akımı varken her zaman var olduğu sanılır. Oysa özindüksiyon EMK yalnızca akım DEĞİŞİRKEN (ΔI/Δt ≠ 0) oluşur; sabit doğru akımda (kararlı durum) bobin ideal tel gibi davranır ve ε_öz = 0 olur.',
    boundary: 'Bobinin iç omik direnci toplam R içine dahil edilmiştir; anahtar açıldığında akım bobine paralel bağlı R değerli gösterge lambası üzerinden sönümlenir.',
    legend: [
      { color: PALETTE.cyan, label: 'Bobin Manyetik Alanı (B)' },
      { color: PALETTE.amber, label: 'Devre Akımı (I)' },
      { color: PALETTE.emerald, label: 'Özindüksiyon EMK (ε_öz)' }
    ],
    controls: [
      {
        id: 'switchState',
        label: 'Anahtar Durumu',
        type: 'select',
        default: 'closed',
        options: [
          { value: 'closed', label: 'Kapalı (Akım Artışı)' },
          { value: 'open', label: 'Açık (Sönümleme Flaşı)' }
        ]
      },
      { id: 'inductance', label: 'Özindüksiyon Katsayısı', min: 0.5, max: 5.0, step: 0.5, default: 2.0, unit: 'H' },
      { id: 'resistance', label: 'Devre / Lamba Direnci', min: 2, max: 20, step: 1, default: 8, unit: 'Ω' },
      { id: 'voltage', label: 'Üreteç Gerilimi', min: 6, max: 24, step: 2, default: 12, unit: 'V' }
    ],
    presets: [
      { label: 'Anahtar Kapama', values: { switchState: 'closed', inductance: 2.0, resistance: 8, voltage: 12 } },
      { label: 'Anahtar Açma', values: { switchState: 'open', inductance: 3.0, resistance: 6, voltage: 18 } },
      { label: 'Büyük Bobin', values: { switchState: 'closed', inductance: 5.0, resistance: 5, voltage: 10 } },
      { label: 'Küçük Bobin', values: { switchState: 'closed', inductance: 0.5, resistance: 10, voltage: 12 } }
    ],
    probe: {
      question: 'Özindüksiyon katsayısı L = 2 H olan bir bobinden geçen akım 0,5 saniyede 4 A değerinden 1 A değerine düzgün olarak düşüyor. Bobinde oluşan ortalama özindüksiyon EMK’sı kaç volttur?',
      options: [
        '6 V',
        '12 V',
        '16 V',
        '24 V'
      ],
      correct: 1,
      explanation: 'ε_öz = −L · (ΔI / Δt) = −2 · ((1 − 4) / 0,5) = −2 · (−6) = +12 V. Pozitif işaret EMK’nın azalan akımla aynı yönde olduğunu gösterir.'
    },
    init(st) {
      st.simTime = 0;
      st.lastSwitch = st.switchState;
      const iMax = (Number(st.voltage) || 12) / Math.max(1, Number(st.resistance) || 8);
      st.iStart = st.switchState === 'closed' ? 0 : iMax;
      st.phase = 0;
    },
    onControlChange(st, controlId) {
      // The canvas handle can apply a switch before the shared input handler.
      if (controlId === 'switchState' && st.switchState === st.lastSwitch) return;
      const iMax = (Number(st.voltage) || 12) / Math.max(1, Number(st.resistance) || 8);
      if (st.switchState !== st.lastSwitch && controlId !== 'preset') {
        const prev = solveRL(st.inductance, st.resistance, st.voltage, st.lastSwitch, st.simTime, st.iStart);
        st.iStart = prev.current;
        st.simTime = 0;
        st.lastSwitch = st.switchState;
      } else {
        st.lastSwitch = st.switchState;
        st.simTime = 0;
        st.iStart = st.switchState === 'closed' ? 0 : iMax;
      }
    },
    update(st, dt) {
      st.simTime += dt;
      const sol = solveRL(st.inductance, st.resistance, st.voltage, st.switchState, st.simTime, st.iStart);
      st.phase += clamp(sol.current * 18, 0, 65) * dt;
    },
    measure(st) {
      const sol = solveRL(st.inductance, st.resistance, st.voltage, st.switchState, st.simTime, st.iStart);
      const tMaxPlot = Math.max(0.5, sol.tau * 5, st.simTime);
      const tPlot = Math.min(tMaxPlot, Math.max(0, st.simTime));
      const curveFn = (tx) => solveRL(st.inductance, st.resistance, st.voltage, st.switchState, tx, st.iStart).current;
      return {
        metrics: [
          { label: 'Anlık Akım I(t)', value: fmt(sol.current, 2), unit: 'A' },
          { label: 'Özindüksiyon ε_öz', value: `${sol.emf >= 0 ? '+' : ''}${fmt(sol.emf, 2)}`, unit: 'V' },
          { label: 'Zaman Sabiti (τ)', value: fmt(sol.tau, 2), unit: 's' },
          { label: 'Kararlı Akım (V/R)', value: fmt(sol.iMax, 2), unit: 'A' }
        ],
        headers: ['Anahtar', 'L (H)', 'R (Ω)', 'τ (s)', 'I(t) (A)', 'ε_öz (V)'],
        row: [
          st.switchState === 'closed' ? 'Kapalı' : 'Açık',
          fmt(st.inductance, 1),
          fmt(st.resistance, 0),
          fmt(sol.tau, 2),
          fmt(sol.current, 2),
          `${sol.emf >= 0 ? '+' : ''}${fmt(sol.emf, 2)}`
        ],
        plot: {
          title: 'Bobin Akımı Geçiş Rejimi Grafiği',
          xLabel: 'Zaman t (s)',
          yLabel: 'Akım I (A)',
          xMin: 0,
          xMax: tMaxPlot,
          yMin: 0,
          yMax: Math.max(1, sol.iMax * 1.15),
          color: st.switchState === 'closed' ? PALETTE.emerald : PALETTE.amber,
          curveFn,
          point: { x: tPlot, y: curveFn(tPlot) }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0.05, 12.6, '', 7.4);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const sol = solveRL(st.inductance, st.resistance, st.voltage, st.switchState, st.simTime, st.iStart);

      lab.drawCircuitPanel(-5.55, 3.05, 5.55, -2.55);

      const batX = -4.25;
      const batHalfH = 0.72;
      const topY = 1.65;
      const botY = -1.65;
      const midY = 0.05;
      const rightX = 3.75;
      const swL = -2.75;
      const swR = -1.45;
      const coilX = 1.35;
      const bulbX = 1.35;
      const rBulb = 0.40;

      drawWire(lab, [[batX, batHalfH], [batX, topY], [swL, topY]]);
      drawWire(lab, [[swR, topY], [coilX - 1.55, topY]]);
      drawWire(lab, [[coilX + 1.55, topY], [rightX, topY], [rightX, botY], [batX, botY], [batX, -batHalfH]]);

      drawWire(lab, [[coilX - 1.75, topY], [coilX - 1.75, midY], [bulbX - 0.82 * rBulb, midY]], PALETTE.slate, 2.4);
      drawWire(lab, [[bulbX + 0.82 * rBulb, midY], [coilX + 1.75, midY], [coilX + 1.75, topY]], PALETTE.slate, 2.4);

      if (sol.current > 0.06) {
        const chevSpd = 0.045;
        if (st.switchState === 'closed') {
          lab.drawCurrentChevrons([[batX, batHalfH], [batX, topY], [coilX - 1.55, topY]], chevSpd, PALETTE.amber, st.phase);
          lab.drawCurrentChevrons([[coilX + 1.55, topY], [rightX, topY], [rightX, botY], [batX, botY], [batX, -batHalfH]], chevSpd, PALETTE.amber, st.phase);
        } else {
          lab.drawCurrentChevrons([
            [coilX + 1.55, topY],
            [coilX + 1.75, topY],
            [coilX + 1.75, midY],
            [bulbX + 0.82 * rBulb, midY]
          ], chevSpd, PALETTE.emerald, st.phase);
          lab.drawCurrentChevrons([
            [bulbX - 0.82 * rBulb, midY],
            [coilX - 1.75, midY],
            [coilX - 1.75, topY],
            [coilX - 1.55, topY]
          ], chevSpd, PALETTE.emerald, st.phase);
        }
      }

      const pSwL = lab.toScreen(swL, topY);
      const pSwR = lab.toScreen(swR, topY);
      ctx.save();
      ctx.strokeStyle = st.switchState === 'closed' ? PALETTE.emerald : PALETTE.red;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pSwL.x, pSwL.y);
      if (st.switchState === 'closed') {
        ctx.lineTo(pSwR.x, pSwR.y);
      } else {
        ctx.lineTo(pSwR.x - 10, pSwR.y - 34);
      }
      ctx.stroke();
      ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(st.switchState === 'closed' ? 'Anahtar Kapalı' : 'Anahtar Açık', (pSwL.x + pSwR.x) * 0.5, pSwL.y - 44);
      ctx.restore();

      lab.drawCircuitTerminal(batX, topY, PALETTE.red);
      lab.drawCircuitTerminal(batX, botY, PALETTE.blue);
      lab.drawCircuitTerminal(swL, topY, PALETTE.amber);
      lab.drawCircuitTerminal(swR, topY, PALETTE.amber);
      lab.drawCircuitTerminal(coilX - 1.75, topY, PALETTE.slate);
      lab.drawCircuitTerminal(coilX + 1.75, topY, PALETTE.slate);

      const pC = lab.toScreen(coilX, topY);
      const coilW = 2.8 * lab.scale;
      const coilH = 0.72 * lab.scale;
      const bNorm = clamp(sol.current / Math.max(0.5, sol.iMax), 0, 1);

      ctx.save();
      if (bNorm > 0.04) {
        ctx.strokeStyle = dark
          ? `rgba(56, 189, 248, ${0.18 + bNorm * 0.65})`
          : `rgba(2, 132, 199, ${0.18 + bNorm * 0.62})`;
        ctx.lineWidth = 1.6 + bNorm * 1.1;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -st.phase * 1.2;
        for (const dy of [-0.46, 0, 0.46]) {
          const fy = pC.y + dy * coilH;
          ctx.beginPath();
          ctx.moveTo(pC.x - coilW * 0.65, fy);
          ctx.lineTo(pC.x + coilW * 0.65, fy);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      const coreG = ctx.createLinearGradient(0, pC.y - coilH * 0.34, 0, pC.y + coilH * 0.34);
      coreG.addColorStop(0, '#94a3b8');
      coreG.addColorStop(0.5, '#cbd5e1');
      coreG.addColorStop(1, '#475569');
      ctx.fillStyle = coreG;
      drawRoundedRect(ctx, pC.x - coilW * 0.56, pC.y - coilH * 0.34, coilW * 1.12, coilH * 0.68, 4);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const turns = 11;
      for (let i = 0; i < turns; i++) {
        const tx = pC.x - coilW * 0.46 + (i / (turns - 1)) * coilW * 0.92;
        const turnG = ctx.createLinearGradient(tx - 6, 0, tx + 6, 0);
        turnG.addColorStop(0, '#7c2d12');
        turnG.addColorStop(0.42, '#fdba74');
        turnG.addColorStop(1, '#9a3412');
        ctx.fillStyle = turnG;
        ctx.strokeStyle = '#431407';
        ctx.lineWidth = 1.0;
        drawRoundedRect(ctx, tx - 5, pC.y - coilH * 0.52, 10, coilH * 1.04, 4);
        ctx.fill();
        ctx.stroke();
      }
      ctx.font = '700 11px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(`Bobin (L = ${fmt(sol.L, 1)} H)`, pC.x, pC.y - coilH * 0.52 - 14);
      ctx.restore();

      lab.drawBattery(batX, 0, { voltage: sol.V, halfH: batHalfH, label: 'Üreteç' });
      const bulbGlow = st.switchState === 'open'
        ? clamp(Math.abs(sol.emf) / Math.max(4, sol.V * 0.6), 0, 1.35)
        : clamp(sol.current / Math.max(0.5, sol.iMax) * 0.75, 0, 0.95);
      lab.drawIncandescentBulb(bulbX, midY + rBulb * 1.42, rBulb, bulbGlow, {
        label: st.switchState === 'open' && sol.isTransient
          ? 'Lamba (ε_öz Parlaması!)'
          : `Lamba (R = ${fmt(sol.R, 0)} Ω)`
      });

      lab.drawAnalogGauge(-1.55, botY, 0.66, sol.current, Math.max(2, Math.ceil(sol.iMax * 1.2)), 'Akım I', 'A', PALETTE.amber);
      lab.drawAnalogGauge(1.35, botY, 0.66, Math.abs(sol.emf), Math.max(6, Math.ceil(sol.V * 1.2)), sol.emf >= 0 ? 'ε_öz (+)' : 'ε_öz (−)', 'V', PALETTE.emerald);

      const pStatus = lab.toScreen(0, -3.05);
      const statusText = st.switchState === 'closed'
        ? (sol.isTransient
          ? `Akım Artıyor · ε_öz = ${fmt(sol.emf, 2)} V (Artışa Karşı Koyar)`
          : `Kararlı Durum · I = ${fmt(sol.current, 2)} A · ε_öz ≈ 0 V`)
        : (sol.isTransient
          ? `Sönümleme! ε_öz = +${fmt(sol.emf, 2)} V (Akımı Korur — Lamba Parlar!)`
          : 'Akım Tamamen Sönümlendi · I ≈ 0 A');
      drawBadge(ctx, pStatus.x, pStatus.y, statusText, sol.isTransient ? PALETTE.emerald : PALETTE.cyan, dark);

      const swStates = ['closed', 'open'];
      lab.registerScrubHandle(
        'rl_switch',
        (swL + swR) * 0.5,
        topY,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : (st.switchState === 'open' ? 1 : 0);
          const idx = clamp(Math.round(base - dyPx / 28), 0, 1);
          if (swStates[idx] !== st.switchState) {
            st.switchState = swStates[idx];
            this?.onControlChange?.(st);
            st.syncUI?.();
          }
        },
        {
          radius: 22,
          color: st.switchState === 'closed' ? PALETTE.emerald : PALETTE.red,
          axis: 'y',
          hint: '↕ Anahtar (Aç/Kapat)',
          getValue: () => (st.switchState === 'open' ? 1 : 0)
        }
      );
      lab.registerScrubHandle(
        'rl_voltage',
        batX,
        0,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.voltage;
          const next = clamp(Math.round((base - dyPx / 12) / 2) * 2, 6, 24);
          if (next !== st.voltage) {
            st.voltage = next;
            this?.onControlChange?.(st);
            st.syncUI?.();
          }
        },
        { radius: 22, color: PALETTE.amber, axis: 'y', hint: '↕ Gerilim V', getValue: () => st.voltage }
      );
      lab.registerScrubHandle(
        'rl_inductance',
        coilX,
        topY,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.inductance;
          const next = clamp(Math.round((base + dxPx / 26) * 2) / 2, 0.5, 5.0);
          if (next !== st.inductance) {
            st.inductance = next;
            this?.onControlChange?.(st);
            st.syncUI?.();
          }
        },
        { radius: 24, color: PALETTE.cyan, axis: 'x', hint: '⇄ İndüktans L (H)', getValue: () => st.inductance }
      );
    }
  },

  {
    code: 'FİZ.11.3.1-golge',
    outcomeCode: 'FİZ.11.3.1',
    supplementary: true,
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    supports3D: false,
    title: 'Tam Gölge, Yarı Gölge ve Tutulmalar',
    formula: 'R_tam = R_e + (R_e − R_k)·(d₂/d₁)  |  R_yarı = R_e + (R_e + R_k)·(d₂/d₁)',
    skill: 'FBAB5 • Doğrusal Işık Yayılımı ve Gölge Konisi Geometrisi',
    outcome: 'Noktasal ve küresel ışık kaynakları arkasındaki saydam olmayan engellerin oluşturduğu tam gölge, yarı gölge ve halkalı gölge alanlarını ışın çizimleriyle analiz eder; Güneş ve Ay tutulmalarını modeller.',
    context: 'Optik ray üzerinde ışık kaynağı, opak küresel engel ve perde arasındaki mesafelerin değişimiyle gölge boyutlarının ve tutulma türlerinin incelenmesi.',
    guide: [
      'Noktasal Kaynak modunda engel veya perdeyi kaydırarak yalnızca keskin kenarlı Tam Gölge oluştuğunu gözlemle.',
      'Küresel Kaynak moduna geç: iç teğet ışınların Tam Gölgeyi, dış teğet ışınların ise Yarı Gölgeyi nasıl sınırlandırdığını incele.',
      'Kaynak yarıçapını (R_k) engel yarıçapından (R_e) büyük yapıp perdeyi uzaklaştır: tam gölge konisinin ucu kapandığında halkalı (antumbra) gölgeye geçişi gör.',
      'Güneş Tutulması ve Ay Tutulması önayarlarıyla gök cisimlerinin gölge konisi içindeki konumlarını karşılaştır.'
    ],
    steps: [
      'Tahmin Et: Küresel ışık kaynağının yarıçapı büyütülürse perde üzerindeki tam gölge ve yarı gölge alanları nasıl değişir?',
      'Gözle: Noktasal ve Küresel Kaynak modlarında iç/dış teğet ışınları incele; R_k > R_e yapıp perdeyi uzaklaştırarak halkalı gölgeyi ve Güneş/Ay Tutulması önayarlarını gözlemle.',
      'Açıkla: Işığın doğrusal yayılması ve iç-dış teğet ışınların geometrisiyle küresel kaynak büyüdükçe tam gölgenin neden küçüldüğünü, yarı gölgenin ise neden büyüdüğünü açıkla.'
    ],
    misconception: 'Işık kaynağının büyüklüğünün gölgeyi her zaman büyüttüğü sanılır. Oysa küresel kaynak büyüdükçe yarı gölge büyür, ancak iç teğet ışınlar içeri eğildiği için TAM GÖLGE küçülür ve hatta belirli bir mesafeden sonra yok olur.',
    boundary: 'Işık homojen ortamda doğrusal yayılır; kırınım (ışığın kenarlardan bükülmesi) ve atmosferik saçılma ihmal edilmiştir.',
    legend: [
      { color: PALETTE.amber, label: 'Sınır Işınları (İç/Dış Teğet)' },
      { color: '#0f172a', label: 'Tam Gölge (Umbra)' },
      { color: PALETTE.slate, label: 'Yarı Gölge (Penumbra)' }
    ],
    controls: [
      {
        id: 'mode',
        label: 'Deney Düzeni',
        type: 'select',
        default: 'spherical',
        options: [
          { value: 'point', label: 'Noktasal Işık Kaynağı' },
          { value: 'spherical', label: 'Küresel Işık Kaynağı' },
          { value: 'solar', label: 'Güneş Tutulması Modeli' },
          { value: 'lunar', label: 'Ay Tutulması Modeli' }
        ]
      },
      { id: 'rSource', label: 'Kaynak Yarıçapı', min: 0.2, max: 1.8, step: 0.1, default: 0.8, unit: 'birim' },
      { id: 'rObj', label: 'Engel Yarıçapı', min: 0.4, max: 1.6, step: 0.1, default: 1.0, unit: 'birim' },
      { id: 'dSrcObj', label: 'Kaynak–Engel Uzaklığı', min: 2.0, max: 6.0, step: 0.2, default: 3.6, unit: 'birim' },
      { id: 'dObjScr', label: 'Engel–Perde Uzaklığı', min: 2.0, max: 6.0, step: 0.2, default: 3.6, unit: 'birim' }
    ],
    presets: [
      { label: 'Küresel Kaynak', values: { mode: 'spherical', rSource: 0.8, rObj: 1.0, dSrcObj: 3.6, dObjScr: 3.6 } },
      { label: 'Noktasal Kaynak', values: { mode: 'point', rSource: 0.8, rObj: 1.0, dSrcObj: 3.6, dObjScr: 3.6 } },
      { label: 'Halkalı Gölge', values: { mode: 'spherical', rSource: 1.5, rObj: 0.8, dSrcObj: 2.8, dObjScr: 5.2 } },
      { label: 'Güneş Tutulması', values: { mode: 'solar', rSource: 1.6, rObj: 0.7, dSrcObj: 4.4, dObjScr: 2.8 } },
      { label: 'Ay Tutulması', values: { mode: 'lunar', rSource: 1.3, rObj: 1.2, dSrcObj: 3.8, dObjScr: 3.8 } }
    ],
    probe: {
      question: 'Küresel bir ışık kaynağı, opak küresel bir engel ve perde aynı eksen üzerindedir. Işık kaynağının yarıçapı (R_k) artırılırsa perdedeki tam gölge ve yarı gölge alanları nasıl değişir?',
      options: [
        'Hem tam gölge hem yarı gölge büyür.',
        'Tam gölge büyür, yarı gölge küçülür.',
        'Tam gölge küçülür, yarı gölge büyür.',
        'Tam gölge değişmez, yarı gölge küçülür.'
      ],
      correct: 2,
      explanation: 'Kaynak büyüdükçe dış teğet ışınlar daha geniş açıyla saçıldığı için yarı gölge büyür; iç teğet ışınlar ise eksene doğru daraldığı için tam gölge küçülür.'
    },
    init(st) { st.pulseT = 0; },
    onControlChange() {},
    update(st, dt) { st.pulseT = (st.pulseT || 0) + clamp(dt || 0, 0, 0.05); },
    measure(st) {
      const s = solveShadow(st.mode, st.rSource, st.rObj, st.dSrcObj, st.dObjScr);
      return {
        metrics: [
          { label: 'Tam Gölge Yarıçapı', value: fmt(s.rUmbra, 2), unit: 'birim' },
          { label: 'Yarı Gölge Yarıçapı', value: fmt(s.rPenumbra, 2), unit: 'birim' },
          { label: 'Olay Türü', value: s.hasAnnular ? 'Halkalı' : (s.isPoint ? 'Sadece Tam' : 'Tam + Yarı'), unit: '' },
          { label: 'd₁ / d₂ Oranı', value: fmt(s.d1 / s.d2, 2), unit: '' }
        ],
        headers: ['Mod', 'R_k', 'R_e', 'd₁', 'R_tam', 'R_yarı'],
        row: [
          st.mode === 'point' ? 'Noktasal' : (st.mode === 'solar' ? 'Güneş Tut.' : (st.mode === 'lunar' ? 'Ay Tut.' : 'Küresel')),
          fmt(s.rS, 1),
          fmt(s.rO, 1),
          fmt(s.d1, 1),
          fmt(s.rUmbra, 2),
          fmt(s.rPenumbra, 2)
        ],
        plot: {
          title: 'Yarı Gölge Yarıçapı – Perde Uzaklığı',
          xLabel: 'Engel–Perde Uzaklığı d₂',
          yLabel: 'Gölge Yarıçapı',
          xMin: 1,
          xMax: 6,
          yMin: 0,
          yMax: Math.max(3, solveShadow(st.mode, st.rSource, st.rObj, st.dSrcObj, 6).rPenumbra * 1.1),
          color: PALETTE.amber,
          curveFn: (d2) => solveShadow(st.mode, st.rSource, st.rObj, st.dSrcObj, d2).rPenumbra,
          point: { x: s.d2, y: s.rPenumbra }
        }
      };
    },
    render2D(lab, st) {
      lab.setView(0, 0, 12.6, '', 7.4);
      const isSpace = st.mode === 'solar' || st.mode === 'lunar';
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const s = solveShadow(st.mode, st.rSource, st.rObj, st.dSrcObj, st.dObjScr);

      if (!isSpace) {
        lab.drawStudioBay({ mode: 'optics' });
        lab.drawLabBench(-2.65, -6.1, 6.1, { thickness: 0.32 });
      }

      const xSrc = -4.95;
      const maxSpan = 7.3;
      const scaleD = maxSpan / (s.d1 + s.d2);
      const xObj = xSrc + s.d1 * scaleD;
      const xScr = xSrc + (s.d1 + s.d2) * scaleD;
      const yAxis = 0.25;
      const rScale = 0.66;

      const rS_w = s.rS * rScale;
      const rO_w = s.rO * rScale;
      const rU_w = clamp(s.rUmbra * rScale, 0, 2.65);
      const rP_w = clamp(s.rPenumbra * rScale, 0, 2.85);

      const pSrc = lab.toScreen(xSrc, yAxis);
      const pObj = lab.toScreen(xObj, yAxis);
      const pScr = lab.toScreen(xScr, yAxis);

      ctx.save();
      if (!isSpace) {
        const pBench = lab.toScreen(0, -2.65);
        const railL = lab.toScreen(-5.55, -2.25);
        const railR = lab.toScreen(2.75, -2.25);
        const railW = railR.x - railL.x;
        // CNC brushed aluminum optical rail with specular top lip & T-slot channel
        const railG = ctx.createLinearGradient(0, railL.y, 0, railL.y + 18);
        railG.addColorStop(0, dark ? '#94a3b8' : '#cbd5e1');
        railG.addColorStop(0.28, dark ? '#475569' : '#94a3b8');
        railG.addColorStop(0.72, dark ? '#334155' : '#64748b');
        railG.addColorStop(1, dark ? '#1e293b' : '#475569');
        ctx.fillStyle = railG;
        drawRoundedRect(ctx, railL.x, railL.y, railW, 18, 4);
        ctx.fill();
        ctx.fillStyle = dark ? '#0f172a' : '#334155';
        ctx.fillRect(railL.x + 8, railL.y + 7, Math.max(0, railW - 16), 3.5);
        ctx.strokeStyle = dark ? 'rgba(226,232,240,0.45)' : 'rgba(15,23,42,0.35)';
        ctx.lineWidth = 1;
        for (let i = 1; i < 20; i++) {
          const tx = railL.x + (i / 20) * railW;
          ctx.beginPath();
          ctx.moveTo(tx, railL.y + 1);
          ctx.lineTo(tx, railL.y + (i % 5 === 0 ? 6 : 4));
          ctx.stroke();
        }
        for (const px of [pSrc.x, pObj.x, pScr.x]) {
          const postG = ctx.createLinearGradient(px - 4.5, 0, px + 4.5, 0);
          postG.addColorStop(0, '#334155');
          postG.addColorStop(0.45, '#cbd5e1');
          postG.addColorStop(1, '#1e293b');
          ctx.fillStyle = postG;
          ctx.fillRect(px - 4.5, pSrc.y, 9, railL.y - pSrc.y);
          const carG = ctx.createLinearGradient(px - 16, railL.y - 8, px + 16, railL.y + 8);
          carG.addColorStop(0, '#475569');
          carG.addColorStop(0.5, '#1e293b');
          carG.addColorStop(1, '#0f172a');
          ctx.fillStyle = carG;
          drawRoundedRect(ctx, px - 16, railL.y - 8, 32, 15, 3.5);
          ctx.fill();
          const knobG = ctx.createRadialGradient(px - 1, railL.y - 1, 0.5, px, railL.y, 4.5);
          knobG.addColorStop(0, '#fef08a');
          knobG.addColorStop(0.55, '#d97706');
          knobG.addColorStop(1, '#78350f');
          ctx.fillStyle = knobG;
          ctx.beginPath();
          ctx.arc(px, railL.y, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = dark ? 'rgba(0,0,0,0.35)' : 'rgba(15,23,42,0.12)';
        ctx.fillRect(railL.x, pBench.y - 4, railW, 6);
      }

      const pObjTop = lab.toScreen(xObj, yAxis + rO_w);
      const pObjBot = lab.toScreen(xObj, yAxis - rO_w);
      const pScrPenT = lab.toScreen(xScr, yAxis + rP_w);
      const pScrPenB = lab.toScreen(xScr, yAxis - rP_w);

      // Soft volumetric light cone from source to obstacle
      const coneG = ctx.createLinearGradient(pSrc.x, yAxis, pObj.x, yAxis);
      coneG.addColorStop(0, dark ? 'rgba(253, 224, 71, 0.24)' : 'rgba(245, 158, 11, 0.16)');
      coneG.addColorStop(1, dark ? 'rgba(253, 224, 71, 0.04)' : 'rgba(245, 158, 11, 0.02)');
      ctx.fillStyle = coneG;
      ctx.beginPath();
      ctx.moveTo(pSrc.x, pSrc.y - rS_w * lab.scale);
      ctx.lineTo(pObjTop.x, pObjTop.y);
      ctx.lineTo(pObjBot.x, pObjBot.y);
      ctx.lineTo(pSrc.x, pSrc.y + rS_w * lab.scale);
      ctx.closePath();
      ctx.fill();

      const penG = ctx.createLinearGradient(pObj.x, pObj.y, pScr.x, pScr.y);
      penG.addColorStop(0, dark ? 'rgba(100, 116, 139, 0.34)' : 'rgba(71, 85, 105, 0.22)');
      penG.addColorStop(1, dark ? 'rgba(71, 85, 105, 0.18)' : 'rgba(71, 85, 105, 0.10)');
      ctx.fillStyle = penG;
      ctx.beginPath();
      ctx.moveTo(pObjTop.x, pObjTop.y);
      ctx.lineTo(pScrPenT.x, pScrPenT.y);
      ctx.lineTo(pScrPenB.x, pScrPenB.y);
      ctx.lineTo(pObjBot.x, pObjBot.y);
      ctx.closePath();
      ctx.fill();

      if (s.hasUmbra || s.isPoint) {
        const pScrUmbT = lab.toScreen(xScr, yAxis + rU_w);
        const pScrUmbB = lab.toScreen(xScr, yAxis - rU_w);
        ctx.fillStyle = isSpace ? 'rgba(2, 6, 23, 0.80)' : (dark ? 'rgba(2, 6, 23, 0.72)' : 'rgba(15, 23, 42, 0.45)');
        ctx.beginPath();
        ctx.moveTo(pObjTop.x, pObjTop.y);
        ctx.lineTo(pScrUmbT.x, pScrUmbT.y);
        ctx.lineTo(pScrUmbB.x, pScrUmbB.y);
        ctx.lineTo(pObjBot.x, pObjBot.y);
        ctx.closePath();
        ctx.fill();
      } else if (Number.isFinite(s.dApex)) {
        const xApex = xSrc + (s.d1 + s.dApex) * scaleD;
        const pApex = lab.toScreen(Math.min(xScr, xApex), yAxis);
        ctx.fillStyle = isSpace ? 'rgba(2, 6, 23, 0.80)' : 'rgba(15, 23, 42, 0.45)';
        ctx.beginPath();
        ctx.moveTo(pObjTop.x, pObjTop.y);
        ctx.lineTo(pApex.x, pApex.y);
        ctx.lineTo(pObjBot.x, pObjBot.y);
        ctx.closePath();
        ctx.fill();
      }

      const pSrcTop = lab.toScreen(xSrc, yAxis + rS_w);
      const pSrcBot = lab.toScreen(xSrc, yAxis - rS_w);
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.65;
      const pulseT = st.pulseT || 0;
      const drawRayPhotons = (a, b) => {
        ctx.save();
        ctx.setLineDash([]);
        for (let k = 0; k < 2; k++) {
          const u = (((pulseT * 0.55) + k * 0.5) % 1 + 1) % 1;
          const px = a.x + (b.x - a.x) * u;
          const py = a.y + (b.y - a.y) * u;
          ctx.fillStyle = 'rgba(251, 191, 36, 0.42)';
          ctx.beginPath(); ctx.arc(px, py, 5.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      };
      if (s.isPoint) {
        for (const [pEdge, pEnd] of [[pObjTop, pScrPenT], [pObjBot, pScrPenB]]) {
          ctx.beginPath();
          ctx.moveTo(pSrc.x, pSrc.y);
          ctx.lineTo(pEdge.x, pEdge.y);
          ctx.lineTo(pEnd.x, pEnd.y);
          ctx.stroke();
          drawRayPhotons(pSrc, pEnd);
        }
      } else {
        const pScrUmbT = lab.toScreen(xScr, yAxis + s.rUmbraSigned * rScale);
        const pScrUmbB = lab.toScreen(xScr, yAxis - s.rUmbraSigned * rScale);
        const endT = { x: pScrUmbT.x, y: clamp(pScrUmbT.y, 20, lab.height - 20) };
        const endB = { x: pScrUmbB.x, y: clamp(pScrUmbB.y, 20, lab.height - 20) };
        ctx.beginPath();
        ctx.moveTo(pSrcTop.x, pSrcTop.y);
        ctx.lineTo(pObjTop.x, pObjTop.y);
        ctx.lineTo(endT.x, endT.y);
        ctx.moveTo(pSrcBot.x, pSrcBot.y);
        ctx.lineTo(pObjBot.x, pObjBot.y);
        ctx.lineTo(endB.x, endB.y);
        ctx.stroke();
        drawRayPhotons(pSrcTop, endT);
        drawRayPhotons(pSrcBot, endB);

        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
        ctx.beginPath();
        ctx.moveTo(pSrcTop.x, pSrcTop.y);
        ctx.lineTo(pObjBot.x, pObjBot.y);
        ctx.lineTo(pScrPenB.x, pScrPenB.y);
        ctx.moveTo(pSrcBot.x, pSrcBot.y);
        ctx.lineTo(pObjTop.x, pObjTop.y);
        ctx.lineTo(pScrPenT.x, pScrPenT.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (s.isPoint) {
        const g = ctx.createRadialGradient(pSrc.x, pSrc.y, 2, pSrc.x, pSrc.y, 22);
        g.addColorStop(0, '#fef9c3');
        g.addColorStop(0.35, '#f59e0b');
        g.addColorStop(1, 'rgba(245,158,11,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pSrc.x, pSrc.y, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pSrc.x, pSrc.y, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const srPx = Math.max(10, rS_w * lab.scale);
        const sunGlow = ctx.createRadialGradient(pSrc.x, pSrc.y, srPx * 0.65, pSrc.x, pSrc.y, srPx * 1.55);
        sunGlow.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
        sunGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = sunGlow;
        ctx.beginPath();
        ctx.arc(pSrc.x, pSrc.y, srPx * 1.55, 0, Math.PI * 2);
        ctx.fill();
        const sunDrawn = drawSimSprite(ctx, 'sun_star', pSrc.x, pSrc.y, srPx * 2.04, {
          anchorY: 'center'
        });
        if (!sunDrawn) {
          const sg = ctx.createRadialGradient(pSrc.x - srPx * 0.25, pSrc.y - srPx * 0.25, 2, pSrc.x, pSrc.y, srPx * 1.15);
          sg.addColorStop(0, '#fef9c3');
          sg.addColorStop(0.55, '#fbbf24');
          sg.addColorStop(1, '#d97706');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(pSrc.x, pSrc.y, srPx, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const orPx = Math.max(12, rO_w * lab.scale);
      const objSprite = st.mode === 'lunar' ? 'planet_earth' : (isSpace ? 'moon_globe' : 'chrome_sphere');
      const objDrawn = drawSimSprite(ctx, objSprite, pObj.x, pObj.y, orPx * 2.04, {
        anchorY: 'center',
        shadow: true,
        shadowBlur: 8,
        shadowOffsetY: 3
      });
      if (!objDrawn) {
        const og = ctx.createRadialGradient(pObj.x - orPx * 0.35, pObj.y - orPx * 0.25, 2, pObj.x, pObj.y, orPx);
        if (st.mode === 'lunar') {
          og.addColorStop(0, '#60a5fa');
          og.addColorStop(0.65, '#1d4ed8');
          og.addColorStop(1, '#0f172a');
        } else {
          og.addColorStop(0, '#94a3b8');
          og.addColorStop(0.55, '#334155');
          og.addColorStop(1, '#020617');
        }
        ctx.fillStyle = og;
        ctx.strokeStyle = isSpace ? '#64748b' : '#1e293b';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pObj.x, pObj.y, orPx, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = dark ? '#e2e8f0' : '#f8fafc';
      ctx.strokeStyle = dark ? '#475569' : '#334155';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, pScr.x - 5, pScr.y - 2.35 * lab.scale, 10, 4.7 * lab.scale, 3);
      ctx.fill();
      ctx.stroke();

      // Front-view Shadow Inset Card
      const pCard = lab.toScreen(4.55, 0.25);
      const cW = Math.min(198, 3.3 * lab.scale);
      const cH = Math.min(228, cW + 38);
      drawRoundedRect(ctx, pCard.x - cW * 0.5, pCard.y - cH * 0.5, cW, cH, 14);
      ctx.fillStyle = isSpace ? 'rgba(15, 23, 42, 0.92)' : (dark ? '#1e293b' : '#ffffff');
      ctx.fill();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = '700 11px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = (isSpace || dark) ? '#f8fafc' : '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(cW < 120 ? 'Ön görünüm' : 'Perde Ön Görünümü', pCard.x, pCard.y - cH * 0.5 + 18, cW - 8);

      const previewR = Math.min(72, cW * 0.36);
      const pRatio = previewR / Math.max(2.6, s.rPenumbra);
      const penPx = clamp(s.rPenumbra * pRatio, 10, previewR);
      const umbPx = clamp(s.rUmbra * pRatio, 0, penPx);
      const antPx = clamp(s.rAntumbra * pRatio, 0, penPx);

      ctx.fillStyle = s.isPoint ? '#020617' : (isSpace ? '#64748b' : '#94a3b8');
      ctx.beginPath();
      ctx.arc(pCard.x, pCard.y + 8, penPx, 0, Math.PI * 2);
      ctx.fill();
      if (s.hasUmbra || s.isPoint) {
        ctx.fillStyle = '#020617';
        ctx.beginPath();
        ctx.arc(pCard.x, pCard.y + 8, umbPx, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.hasAnnular) {
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(pCard.x, pCard.y + 8, antPx, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(pCard.x, pCard.y + 8, penPx, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '600 10px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = (isSpace || dark) ? '#cbd5e1' : '#334155';
      drawRichCtxText(ctx,
        s.isPoint ? 'Tam gölge' : (s.hasAnnular ? 'Halkalı gölge' : `R_tam=${fmt(s.rUmbra, 2)} · R_yarı=${fmt(s.rPenumbra, 2)}`),
        pCard.x, pCard.y + cH * 0.5 - 14, cW - 8
      );

      ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = (isSpace || dark) ? '#e2e8f0' : '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(st.mode === 'solar' || st.mode === 'lunar' ? 'Güneş' : 'Kaynak', pSrc.x, pSrc.y + Math.max(24, rS_w * lab.scale + 16));
      ctx.fillText(st.mode === 'solar' ? 'Ay' : (st.mode === 'lunar' ? 'Dünya' : 'Engel'), pObj.x, pObj.y + Math.max(26, rO_w * lab.scale + 16));
      ctx.fillText(st.mode === 'solar' ? 'Dünya' : (st.mode === 'lunar' ? 'Ay' : 'Perde'), pScr.x, pScr.y - 2.35 * lab.scale - 10);

      const pBadge = lab.toScreen(-1.3, 3.05);
      drawBadge(ctx, pBadge.x, pBadge.y, s.status, s.hasAnnular ? PALETTE.amber : PALETTE.cyan, isSpace || dark);

      ctx.restore();

      lab.registerScrubHandle(
        'shadow_d1',
        xSrc,
        yAxis,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.dSrcObj;
          const next = clamp(Math.round((base - dxPx / 26) * 5) / 5, 2.0, 6.0);
          if (next !== st.dSrcObj) {
            st.dSrcObj = next;
            this?.onControlChange?.(st);
            st.syncUI?.();
          }
        },
        { radius: 24, color: PALETTE.amber, axis: 'x', hint: '⇄ Kaynak–Engel (d₁)', getValue: () => st.dSrcObj }
      );
      lab.registerScrubHandle(
        'shadow_rObj',
        xObj,
        yAxis + rO_w,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.rObj;
          const next = clamp(Math.round((base - dyPx / 32) * 10) / 10, 0.4, 1.6);
          if (next !== st.rObj) {
            st.rObj = next;
            this?.onControlChange?.(st);
            st.syncUI?.();
          }
        },
        { radius: 20, color: PALETTE.cyan, axis: 'y', hint: '↕ Engel Yarıçapı (Rₑ)', getValue: () => st.rObj }
      );
      lab.registerScrubHandle(
        'shadow_d2',
        xScr,
        yAxis,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.dObjScr;
          const next = clamp(Math.round((base + dxPx / 26) * 5) / 5, 2.0, 6.0);
          if (next !== st.dObjScr) {
            st.dObjScr = next;
            this?.onControlChange?.(st);
            st.syncUI?.();
          }
        },
        { radius: 22, color: PALETTE.emerald, axis: 'x', hint: '⇄ Engel–Perde (d₂)', getValue: () => st.dObjScr }
      );
    }
  }
];
