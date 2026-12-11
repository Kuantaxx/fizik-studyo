/**
 * TYMM Fizik Laboratuvarı v2 — 10. Sınıf Ek Simülasyonlar
 * MEB TYMM 2024:
 *  - FİZ.10.1.3-fren    : Tepki Süresi ve Durma Mesafesi
 *  - FİZ.10.2.4-yay     : Esneklik Potansiyel Enerjisi ve Yay Fırlatıcı
 *  - FİZ.10.3.3-direnc  : İletkenin Direnci ve Reosta
 *  - FİZ.10.3.4-lamba   : Lamba Parlaklığı, Elektriksel Güç ve Kısa Devre
 *  - FİZ.10.4.4-girisim : Yay Atmalarının Girişimi
 *  - FİZ.10.4.6-ses     : Ses Dalgaları: Yükseklik, Şiddet, Tını ve Diyapazon Rezonansı
 */
import { CONST, clamp, fmt } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';

const G = CONST.g || 9.81;
const C_SOUND = CONST.c_sound_air || 343;

/* ---------------------------------------------------------------------------
 * Shared drawing helpers (pure Canvas2D, zero external dependencies)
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

function drawGlassPanel(ctx, x, y, w, h, isDark) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.82)' : 'rgba(255, 255, 255, 0.88)';
  ctx.fill();
  ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

/* ---------------------------------------------------------------------------
 * Constants for Sim 1 (Braking) & Sim 3 (Resistivity) & Sim 6 (Sound)
 * --------------------------------------------------------------------------- */
const ROAD_SURFACES = {
  dry: { name: 'Kuru Asfalt', decel: 7.5, roadColor: '#2c323b', sheen: 0.0, tag: 'Yüksek Tutuş' },
  wet: { name: 'Islak Asfalt', decel: 4.2, roadColor: '#273647', sheen: 0.25, tag: 'Orta Tutuş' },
  ice: { name: 'Buzlu Yol', decel: 1.6, roadColor: '#5c85a6', sheen: 0.48, tag: 'Düşük Tutuş' }
};

const WIRE_MATERIALS = {
  copper: { name: 'Bakır', rho: 1.68e-8, color: '#d97745', darkColor: '#b4532a', hi: '#fdba74' },
  aluminum: { name: 'Alüminyum', rho: 2.82e-8, color: '#cbd5e1', darkColor: '#94a3b8', hi: '#f8fafc' },
  tungsten: { name: 'Tungsten', rho: 5.60e-8, color: '#7c8ca3', darkColor: '#475569', hi: '#cbd5e1' },
  nichrome: { name: 'Nikel-Krom', rho: 1.10e-6, color: '#9c8369', darkColor: '#6b5744', hi: '#d6c3ae' }
};

const TIMBRE_PROFILES = {
  fork: { name: 'Diyapazon', harmonics: [1.0], color: PALETTE.cyan },
  flute: { name: 'Flüt', harmonics: [1.0, 0.36, 0.14, 0.05], color: PALETTE.emerald },
  violin: { name: 'Keman', harmonics: [1.0, 0.62, 0.42, 0.28, 0.18, 0.10], color: PALETTE.amber }
};

function evalTimbreWave(profileKey, phaseRad) {
  const hs = (TIMBRE_PROFILES[profileKey] || TIMBRE_PROFILES.fork).harmonics;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < hs.length; i++) {
    sum += hs[i] * Math.sin((i + 1) * phaseRad);
    norm += hs[i];
  }
  return norm > 0 ? sum / norm : 0;
}

function solveLampCircuit(topology, V, R, switchClosed) {
  const safeR = Math.max(1, R);
  // Returns { rEq, iTotal, pTotal, shorted, lamps: [{ id, v, i, p, lit, shorted }] }
  if (topology === 'series') {
    if (!switchClosed) {
      return {
        rEq: Infinity,
        iTotal: 0,
        pTotal: 0,
        shorted: false,
        lamps: [
          { id: 'L1', v: 0, i: 0, p: 0, shorted: false },
          { id: 'L2', v: 0, i: 0, p: 0, shorted: false }
        ]
      };
    }
    const rEq = 2 * safeR;
    const iTotal = V / rEq;
    const vEach = V * 0.5;
    const pEach = vEach * iTotal;
    return {
      rEq,
      iTotal,
      pTotal: V * iTotal,
      shorted: false,
      lamps: [
        { id: 'L1', v: vEach, i: iTotal, p: pEach, shorted: false },
        { id: 'L2', v: vEach, i: iTotal, p: pEach, shorted: false }
      ]
    };
  }

  if (topology === 'parallel') {
    const i1 = V / safeR;
    const i2 = switchClosed ? V / safeR : 0;
    const iTotal = i1 + i2;
    const rEq = switchClosed ? safeR * 0.5 : safeR;
    return {
      rEq,
      iTotal,
      pTotal: V * iTotal,
      shorted: false,
      lamps: [
        { id: 'L1', v: V, i: i1, p: V * i1, shorted: false },
        { id: 'L2', v: switchClosed ? V : 0, i: i2, p: V * i2, shorted: false }
      ]
    };
  }

  if (topology === 'mixed') {
    // L1 in main branch, L2 and L3 in parallel; switch controls L3
    const rPar = switchClosed ? safeR * 0.5 : safeR;
    const rEq = safeR + rPar;
    const iTotal = V / rEq;
    const v1 = iTotal * safeR;
    const vPar = iTotal * rPar;
    const i2 = vPar / safeR;
    const i3 = switchClosed ? vPar / safeR : 0;
    return {
      rEq,
      iTotal,
      pTotal: V * iTotal,
      shorted: false,
      lamps: [
        { id: 'L1', v: v1, i: iTotal, p: v1 * iTotal, shorted: false },
        { id: 'L2', v: vPar, i: i2, p: vPar * i2, shorted: false },
        { id: 'L3', v: switchClosed ? vPar : 0, i: i3, p: vPar * i3, shorted: false }
      ]
    };
  }

  // 'short': L1 and L2 in series, bypass switch across L2
  if (switchClosed) {
    const rEq = safeR;
    const iTotal = V / rEq;
    return {
      rEq,
      iTotal,
      pTotal: V * iTotal,
      shorted: true,
      lamps: [
        { id: 'L1', v: V, i: iTotal, p: V * iTotal, shorted: false },
        { id: 'L2', v: 0, i: 0, p: 0, shorted: true }
      ]
    };
  }
  const rEq = 2 * safeR;
  const iTotal = V / rEq;
  const vEach = V * 0.5;
  return {
    rEq,
    iTotal,
    pTotal: V * iTotal,
    shorted: false,
    lamps: [
      { id: 'L1', v: vEach, i: iTotal, p: vEach * iTotal, shorted: false },
      { id: 'L2', v: vEach, i: iTotal, p: vEach * iTotal, shorted: false }
    ]
  };
}

export const GRADE10_EXTRA_SIMS = [
  /* =========================================================================
   * 1. FİZ.10.1.3-fren — Tepki Süresi ve Durma Mesafesi
   * ========================================================================= */
  {
    code: 'FİZ.10.1.3-fren',
    grade: 10,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Tepki Süresi ve Durma Mesafesi',
    relatedCodes: ['FİZ.10.1.1', 'FİZ.10.1.2'],
    skill: 'FBAB8 • Bilimsel Muhakeme ve Grafik Okuma',
    outcome: 'Bir aracın tehlikeyi fark edip duruncaya kadar aldığı toplam yolun, sabit hızlı tepki aşaması ile düzgün yavaşlayan frenleme aşamasından oluştuğunu analiz eder; ilk sürat, tepki süresi ve yol koşulunun durma mesafesine etkisini değerlendirir.',
    context: 'Kuru, ıslak ve buzlu yollarda aniden beliren engele karşı aracın tepki ve frenleme mesafelerinin incelenmesi.',
    steps: [
      'Tahmin Et: Aracın ilk süratini iki katına çıkardığında toplam durma mesafesi iki katına mı çıkar, yoksa daha fazla mı artar?',
      'Gözle: Tepki süresi ve yol yüzeyini sabit tutup sürati iki katına çıkar; ardından ıslak/buzlu zeminde tepki ve fren mesafelerini ayrı ayrı kaydet.',
      'Açıkla: Tepki mesafesinin süratle doğrusal, fren mesafesinin ise süratin karesiyle arttığını hız–zaman grafiği üzerinden açıkla.'
    ],
    misconception: 'Sürücünün tehlikeyi gördüğü anda aracın hemen yavaşlamaya başladığı ve ilk sürat iki katına çıkınca durma mesafesinin de yalnızca iki katına çıkacağı düşünülür. Oysa tepki süresince araç sabit süratle ilerler, fren mesafesi ise ilk süratin karesiyle orantılı büyür.',
    boundary: 'Yol yatay ve düzdür; frenleme süresince yavaşlama ivmesi yol yüzeyine bağlı sabit bir değer alır, hava direnci ihmal edilir.',
    legend: [
      { color: PALETTE.amber, label: 'Tepki Mesafesi (Sabit Hız)' },
      { color: PALETTE.red, label: 'Fren Mesafesi (Yavaşlama)' },
      { color: PALETTE.emerald, label: 'Anlık Hız' }
    ],
    controls: [
      {
        id: 'surface',
        label: 'Yol Yüzeyi',
        type: 'select',
        default: 'dry',
        options: [
          { value: 'dry', label: 'Kuru Asfalt' },
          { value: 'wet', label: 'Islak Asfalt' },
          { value: 'ice', label: 'Buzlu Yol' }
        ]
      },
      { id: 'v0', label: 'İlk Sürat', min: 10, max: 35, step: 1, default: 20, unit: 'm/s' },
      { id: 'tReact', label: 'Tepki Süresi', min: 0.2, max: 1.5, step: 0.1, default: 0.6, unit: 's' },
      { id: 'obstacleDist', label: 'Engel Mesafesi', min: 20, max: 100, step: 5, default: 45, unit: 'm' }
    ],
    presets: [
      { label: 'Kuru Asfalt (Güvenli)', values: { surface: 'dry', v0: 20, tReact: 0.5, obstacleDist: 50 } },
      { label: 'Islak Yol (Sınırda)', values: { surface: 'wet', v0: 20, tReact: 0.7, obstacleDist: 65 } },
      { label: 'Buzlu Yol (Çarpışma Riski)', values: { surface: 'ice', v0: 22, tReact: 0.8, obstacleDist: 70 } }
    ],
    probe: {
      question: 'Kuru yolda sabit yavaşlama ile fren yapan bir aracın ilk sürati iki katına çıkarılırsa, frenleme aşamasında aldığı yol nasıl değişir?',
      options: [
        'Değişmez.',
        'İki katına çıkar.',
        'Dört katına çıkar.',
        'Yarıya düşer.'
      ],
      correct: 2,
      explanation: 'Aynı yavaşlama ivmesinde frenleme süresi iki katına, ortalama sürat de iki katına çıktığı için frenleme mesafesi dört katına yükselir.'
    },
    init(st) {
      st.t = 0;
      st.x = 0;
      st.v = st.v0;
      st.phase = 'react';
      st.collided = false;
      st.stopped = false;
      st.wheelAngle = 0;
      st.finished = false;
    },
    onControlChange(st) {
      this.init(st);
    },
    update(st, dt) {
      const surf = ROAD_SURFACES[st.surface] || ROAD_SURFACES.dry;
      const aBrake = surf.decel;
      if (st.collided || st.stopped) return;

      const tBrake = st.v0 / aBrake;
      const tStop = st.tReact + tBrake;
      const tNow = Math.max(0, st.t);
      const evalMotion = (tVal) => {
        if (tVal <= st.tReact) {
          return { phase: 'react', v: st.v0, x: st.v0 * tVal };
        }
        const tau = Math.min(tVal - st.tReact, tBrake);
        return {
          phase: 'brake',
          v: Math.max(0, st.v0 - aBrake * tau),
          x: st.v0 * st.tReact + st.v0 * tau - 0.5 * aBrake * tau * tau
        };
      };

      const cur = evalMotion(tNow);
      st.phase = cur.phase;
      st.v = cur.v;
      st.x = cur.x;
      st.wheelAngle = st.x / 0.36;

      const stopLimit = st.obstacleDist - 1.8;
      if (st.x >= stopLimit && st.v > 0.15) {
        const xReact = st.v0 * st.tReact;
        let tHit = tNow;
        if (stopLimit <= xReact) {
          tHit = Math.max(0, stopLimit / st.v0);
        } else {
          const disc = Math.max(0, st.v0 * st.v0 - 2 * aBrake * (stopLimit - xReact));
          tHit = st.tReact + Math.max(0, (st.v0 - Math.sqrt(disc)) / aBrake);
        }
        const hit = evalMotion(tHit);
        st.t = tHit;
        st.phase = hit.phase;
        st.x = stopLimit;
        st.v = hit.v;
        st.wheelAngle = st.x / 0.36;
        st.collided = true;
        st.finished = true;
        return;
      }

      if (tNow >= tStop || (st.phase === 'brake' && st.v <= 0.001)) {
        st.t = tStop;
        const done = evalMotion(tStop);
        st.phase = 'brake';
        st.x = done.x;
        st.v = 0;
        st.wheelAngle = st.x / 0.36;
        st.stopped = true;
        st.finished = true;
      }
    },
    render2D(lab, st) {
      const surf = ROAD_SURFACES[st.surface] || ROAD_SURFACES.dry;
      const aBrake = surf.decel;
      const xReact = st.v0 * st.tReact;
      const tBrake = st.v0 / aBrake;
      const xBrake = (st.v0 * st.v0) / (2 * aBrake);
      const xTotal = xReact + xBrake;
      const spanX = Math.max(st.obstacleDist + 16, xTotal + 14, 70);

      lab.setView(spanX * 0.48, 3.6, spanX * 1.12, 'm', 14.5);
      const ctx = lab.ctx;
      const dark = lab.isDark;

      const pLeft = lab.toScreen(-8.5, 0);
      const pRight = lab.toScreen(spanX + 4, 0);
      const roadY = pLeft.y;
      const roadH = 44;

      // Soft horizon sky mist fading cleanly into canvas top (no hard sticker box)
      ctx.save();
      const skyTop = lab.toScreen(0, 10.5).y;
      const skyGrad = ctx.createLinearGradient(0, skyTop, 0, roadY);
      if (dark) {
        skyGrad.addColorStop(0, 'rgba(15, 23, 42, 0)');
        skyGrad.addColorStop(1, 'rgba(30, 41, 59, 0.38)');
      } else {
        skyGrad.addColorStop(0, 'rgba(224, 242, 254, 0)');
        skyGrad.addColorStop(0.55, 'rgba(226, 240, 246, 0.30)');
        skyGrad.addColorStop(1, 'rgba(220, 232, 236, 0.56)');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(pLeft.x, skyTop, pRight.x - pLeft.x, roadY - skyTop);

      // Subtle distant hills silhouette & understated roadside guardrail
      ctx.save();
      ctx.beginPath();
      ctx.rect(pLeft.x, skyTop, Math.max(0, pRight.x - pLeft.x), Math.max(0, roadY - skyTop));
      ctx.clip();
      const hillGrad = ctx.createLinearGradient(0, roadY - 42, 0, roadY);
      hillGrad.addColorStop(0, dark ? 'rgba(51, 65, 85, 0.16)' : 'rgba(148, 163, 184, 0.13)');
      hillGrad.addColorStop(1, dark ? 'rgba(30, 41, 59, 0.28)' : 'rgba(186, 202, 208, 0.24)');
      ctx.fillStyle = hillGrad;
      ctx.beginPath();
      ctx.moveTo(pLeft.x, roadY);
      const hillSpan = Math.max(1, pRight.x - pLeft.x);
      for (let i = 0; i <= 36; i++) {
        const f = i / 36;
        const hx = pLeft.x + f * hillSpan;
        const hy = roadY - 12 - 12 * Math.sin(f * Math.PI * 3.1 + 0.4) - 6 * Math.cos(f * Math.PI * 6.7);
        ctx.lineTo(hx, hy);
      }
      ctx.lineTo(pRight.x, roadY);
      ctx.closePath();
      ctx.fill();
      // Subtle guardrail posts & horizontal corrugated rail
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = dark ? '#94a3b8' : '#64748b';
      const postStep = Math.max(28, hillSpan / 22);
      for (let gxPost = pLeft.x + 12; gxPost < pRight.x; gxPost += postStep) {
        ctx.fillRect(gxPost - 1.2, roadY - 11, 2.4, 8);
      }
      const railGrad = ctx.createLinearGradient(0, roadY - 11, 0, roadY - 6);
      railGrad.addColorStop(0, dark ? '#94a3b8' : '#cbd5e1');
      railGrad.addColorStop(0.5, dark ? '#475569' : '#64748b');
      railGrad.addColorStop(1, dark ? '#cbd5e1' : '#e2e8f0');
      ctx.fillStyle = railGrad;
      ctx.fillRect(pLeft.x, roadY - 10.5, hillSpan, 3.6);
      ctx.restore();

      // Asphalt road deck with depth shading & seeded mineral aggregate grain
      ctx.fillStyle = surf.roadColor;
      ctx.fillRect(pLeft.x, roadY, pRight.x - pLeft.x, roadH);
      const deckShade = ctx.createLinearGradient(0, roadY, 0, roadY + roadH);
      deckShade.addColorStop(0, 'rgba(15, 23, 42, 0.22)');
      deckShade.addColorStop(0.28, 'rgba(255, 255, 255, 0.04)');
      deckShade.addColorStop(1, 'rgba(2, 6, 23, 0.34)');
      ctx.fillStyle = deckShade;
      ctx.fillRect(pLeft.x, roadY, pRight.x - pLeft.x, roadH);
      const grainW = Math.max(1, pRight.x - pLeft.x);
      for (let gi = 0; gi < 90; gi++) {
        const rx = ((gi * 73.13 + 17) % 100) / 100;
        const ry = ((gi * 41.77 + 29) % 100) / 100;
        ctx.fillStyle = (gi % 2 === 0)
          ? 'rgba(255, 255, 255, 0.08)'
          : 'rgba(15, 23, 42, 0.16)';
        ctx.fillRect(pLeft.x + rx * grainW, roadY + 4 + ry * (roadH - 8), 2, 1.3);
      }
      if (st.surface === 'ice') {
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.34)';
        ctx.lineWidth = 1.1;
        for (let ii = 0; ii < 8; ii++) {
          const ix = pLeft.x + ((ii + 0.4) / 8) * grainW;
          ctx.beginPath();
          ctx.moveTo(ix - 12, roadY + roadH - 6);
          ctx.lineTo(ix + 10, roadY + 7);
          ctx.stroke();
        }
      }

      // Wet / icy sheen overlay
      if (surf.sheen > 0) {
        const sheenGrad = ctx.createLinearGradient(0, roadY, 0, roadY + roadH);
        sheenGrad.addColorStop(0, `rgba(186, 230, 253, ${surf.sheen})`);
        sheenGrad.addColorStop(0.5, `rgba(125, 211, 252, ${surf.sheen * 0.35})`);
        sheenGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
        ctx.fillStyle = sheenGrad;
        ctx.fillRect(pLeft.x, roadY, pRight.x - pLeft.x, roadH);
      }

      // Road curbs
      ctx.fillStyle = dark ? '#475569' : '#94a3b8';
      ctx.fillRect(pLeft.x, roadY - 3, pRight.x - pLeft.x, 3);
      ctx.fillRect(pLeft.x, roadY + roadH, pRight.x - pLeft.x, 4);

      // Dashed lane line
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(pLeft.x, roadY + roadH * 0.5);
      ctx.lineTo(pRight.x, roadY + roadH * 0.5);
      ctx.stroke();
      ctx.setLineDash([]);

      // Shaded reaction zone & braking zone bands along road
      const px0 = lab.toScreen(0, 0).x;
      const pxReact = lab.toScreen(xReact, 0).x;
      const pxStop = lab.toScreen(xTotal, 0).x;
      const pxCar = lab.toScreen(st.x, 0).x;

      ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
      ctx.fillRect(px0, roadY, Math.max(0, pxReact - px0), 10);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.30)';
      ctx.fillRect(pxReact, roadY, Math.max(0, pxStop - pxReact), 10);

      // Braking dual tire skid marks behind car when braking
      if (st.x > xReact) {
        ctx.strokeStyle = st.surface === 'ice' ? 'rgba(224, 242, 254, 0.58)' : 'rgba(15, 23, 42, 0.72)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(pxReact, roadY + 11);
        ctx.lineTo(pxCar, roadY + 11);
        ctx.moveTo(pxReact, roadY + 17);
        ctx.lineTo(pxCar, roadY + 17);
        ctx.stroke();
      }

      // Crisp zone divider labels along road edge
      if (pxReact - px0 > 44) {
        ctx.fillStyle = dark ? '#fcd34d' : '#92400e';
        ctx.font = '700 9.5px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('Tepki', (px0 + pxReact) * 0.5, roadY - 12);
      }
      if (pxStop - pxReact > 44) {
        ctx.fillStyle = dark ? '#fca5a5' : '#991b1b';
        ctx.font = '700 9.5px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('Fren', (pxReact + pxStop) * 0.5, roadY - 12);
      }

      // Distance ticks below road
      const stepM = spanX > 80 ? 20 : 10;
      ctx.font = '600 10px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#94a3b8' : '#475569';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let m = 0; m <= spanX; m += stepM) {
        const tx = lab.toScreen(m, 0).x;
        ctx.fillRect(tx - 0.5, roadY + roadH + 4, 1.2, 6);
        ctx.fillText(`${m} m`, tx, roadY + roadH + 12);
      }

      // Hazard obstacle A-frame barrier at obstacleDist
      const pObs = lab.toScreen(st.obstacleDist, 0);
      // Ground cast shadow
      ctx.fillStyle = 'rgba(2, 6, 23, 0.36)';
      ctx.beginPath();
      ctx.ellipse(pObs.x + 4, roadY + 2, 13, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      // Support leg struts
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(pObs.x - 8, roadY + 1);
      ctx.lineTo(pObs.x - 4, roadY - 28);
      ctx.moveTo(pObs.x + 8, roadY + 1);
      ctx.lineTo(pObs.x + 4, roadY - 28);
      ctx.stroke();
      // Reflective striped column body
      ctx.save();
      drawRoundedRect(ctx, pObs.x - 6, roadY - 31, 12, 31, 2);
      ctx.fillStyle = '#dc2626';
      ctx.fill();
      ctx.clip();
      ctx.fillStyle = '#f8fafc';
      for (let sy = roadY - 36; sy < roadY + 8; sy += 10) {
        ctx.beginPath();
        ctx.moveTo(pObs.x - 9, sy);
        ctx.lineTo(pObs.x + 9, sy - 5);
        ctx.lineTo(pObs.x + 9, sy);
        ctx.lineTo(pObs.x - 9, sy + 5);
        ctx.closePath();
        ctx.fill();
      }
      const barBevel = ctx.createLinearGradient(pObs.x - 6, 0, pObs.x + 6, 0);
      barBevel.addColorStop(0, 'rgba(255,255,255,0.28)');
      barBevel.addColorStop(0.55, 'rgba(255,255,255,0)');
      barBevel.addColorStop(1, 'rgba(15,23,42,0.42)');
      ctx.fillStyle = barBevel;
      ctx.fillRect(pObs.x - 6, roadY - 31, 12, 31);
      ctx.restore();
      ctx.strokeStyle = dark ? '#cbd5e1' : '#334155';
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, pObs.x - 6, roadY - 31, 12, 31, 2);
      ctx.stroke();
      // Warning triangle above barrier with exclamation glyph
      ctx.beginPath();
      ctx.moveTo(pObs.x, roadY - 50);
      ctx.lineTo(pObs.x - 11, roadY - 33.5);
      ctx.lineTo(pObs.x + 11, roadY - 33.5);
      ctx.closePath();
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(pObs.x - 1.1, roadY - 44.5, 2.2, 6);
      ctx.beginPath();
      ctx.arc(pObs.x, roadY - 36.4, 1.3, 0, Math.PI * 2);
      ctx.fill();

      // Car using shared photorealistic LabCanvas2D road cart primitive
      const isBraking = st.phase === 'brake' && !st.stopped;
      const carWorldW = clamp(66 / Math.max(1e-3, lab.scale), 4.0, 14.5);
      const carWorldH = carWorldW * 0.48;
      const carCenterX = st.x - carWorldW * 0.42;

      // Forward warm headlight cone illuminating braking corridor
      const pHead = lab.toScreen(carCenterX + carWorldW * 0.48, carWorldH * 0.44);
      const beamLen = Math.max(24, Math.min(96, pObs.x - pHead.x));
      if (beamLen > 8 && !st.collided) {
        const hlGrad = ctx.createLinearGradient(pHead.x, pHead.y, pHead.x + beamLen, pHead.y);
        hlGrad.addColorStop(0, dark ? 'rgba(254, 249, 195, 0.34)' : 'rgba(254, 240, 138, 0.22)');
        hlGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
        ctx.fillStyle = hlGrad;
        ctx.beginPath();
        ctx.moveTo(pHead.x, pHead.y - 3);
        ctx.lineTo(pHead.x + beamLen, roadY - 18);
        ctx.lineTo(pHead.x + beamLen, roadY + 8);
        ctx.lineTo(pHead.x, pHead.y + 3);
        ctx.closePath();
        ctx.fill();
      }
      // Subtle reaction-phase perception beacon above driver cabin
      if (st.phase === 'react' && st.v > 0.2) {
        const pAlert = lab.toScreen(carCenterX + carWorldW * 0.05, carWorldH * 1.25);
        const pulseR = 7 + 2.5 * Math.sin((st.t || 0) * 16);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pAlert.x, pAlert.y - 4, Math.max(2, pulseR), 0, Math.PI * 2);
        ctx.stroke();
      }
      // Friction tire smoke puffs (or icy spray particles) during active braking
      if (isBraking && st.v > 0.6) {
        const pRearWheel = lab.toScreen(carCenterX - carWorldW * 0.30, 0);
        const intensity = clamp(st.v / Math.max(5, st.v0), 0.2, 1);
        for (let si = 0; si < 4; si++) {
          const age = ((st.t || 0) * 4.5 + si * 0.25) % 1;
          const sx = pRearWheel.x - age * 28;
          const sy = roadY - 2 - age * 11 - Math.sin(si * 2.1) * 2;
          const sr = Math.max(1.5, (st.surface === 'ice' ? 2.2 : 3.5) + age * (st.surface === 'ice' ? 3.5 : 7.5));
          ctx.fillStyle = st.surface === 'ice'
            ? `rgba(224, 242, 254, ${((1 - age) * 0.45 * intensity).toFixed(3)})`
            : `rgba(203, 213, 225, ${((1 - age) * 0.36 * intensity).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Brake tail light glow behind car when braking or stopped
      if (isBraking || st.stopped) {
        const pTail = lab.toScreen(carCenterX - carWorldW * 0.48, carWorldH * 0.52);
        const bl = ctx.createRadialGradient(pTail.x, pTail.y, 1, pTail.x, pTail.y, 18);
        bl.addColorStop(0, 'rgba(239, 68, 68, 0.96)');
        bl.addColorStop(0.45, 'rgba(239, 68, 68, 0.38)');
        bl.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = bl;
        ctx.beginPath();
        ctx.arc(pTail.x, pTail.y, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      lab.drawCart(carCenterX, 0, carWorldW, carWorldH, {
        style: 'road',
        color: st.collided ? '#ef4444' : '#2563eb',
        wheelAngle: st.wheelAngle
      });

      // Vectors (positioned cleanly above car roof so they never collide with car or road)
      if (lab.showVectors && st.v > 0.2) {
        const vLen = clamp(st.v * 0.28, 1.8, 9.5);
        const vecY1 = Math.max(carWorldH * 1.32, 34 / Math.max(1e-3, lab.scale));
        lab.drawVector(carCenterX + carWorldW * 0.15, vecY1, vLen, 0, { color: PALETTE.emerald, label: 'Hız' });
        if (isBraking) {
          const aLen = clamp(aBrake * 0.78, 1.8, 7.5);
          const vecY2 = vecY1 + Math.max(1.2, 24 / Math.max(1e-3, lab.scale));
          lab.drawVector(carCenterX - carWorldW * 0.1, vecY2, -aLen, 0, { color: PALETTE.red, label: 'Fren Kuvveti' });
        }
      }

      // Inset mini v-t graph with shaded reaction rectangle + braking triangle
      const pTopRight = lab.toScreen(spanX * 0.96, 9.8);
      const gw = 176;
      const gh = 92;
      const gx = pTopRight.x - gw;
      const gy = pTopRight.y;
      drawGlassPanel(ctx, gx, gy, gw, gh, dark);
      if (Array.isArray(lab._obstacles)) {
        lab._obstacles.push({ x: gx, y: gy, w: gw, h: gh });
      }

      const padL = 24;
      const padR = 12;
      const padT = 20;
      const padB = 18;
      const plotW = gw - padL - padR;
      const plotH = gh - padT - padB;
      const tEnd = Math.max(st.tReact + tBrake, 2.0);
      const mapX = (tVal) => gx + padL + clamp(tVal / tEnd, 0, 1) * plotW;
      const mapY = (vVal) => gy + padT + (1 - clamp(vVal / Math.max(st.v0 * 1.15, 10), 0, 1)) * plotH;

      // Title
      ctx.font = '700 10px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Hız – Zaman (Alan: Durma Yolu)', gx + 10, gy + 6);

      // Shaded reaction rectangle
      const xR0 = mapX(0);
      const xR1 = mapX(st.tReact);
      const xR2 = mapX(st.tReact + tBrake);
      const yV0 = mapY(st.v0);
      const y0 = mapY(0);

      ctx.fillStyle = 'rgba(245, 158, 11, 0.30)';
      ctx.fillRect(xR0, yV0, xR1 - xR0, y0 - yV0);

      // Shaded braking triangle
      ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.beginPath();
      ctx.moveTo(xR1, y0);
      ctx.lineTo(xR1, yV0);
      ctx.lineTo(xR2, y0);
      ctx.closePath();
      ctx.fill();

      // Axes
      ctx.strokeStyle = dark ? '#64748b' : '#94a3b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xR0, gy + padT);
      ctx.lineTo(xR0, y0);
      ctx.lineTo(gx + gw - padR, y0);
      ctx.stroke();

      // Curve
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(xR0, yV0);
      ctx.lineTo(xR1, yV0);
      ctx.lineTo(xR2, y0);
      ctx.stroke();

      // Current time marker
      const curX = mapX(Math.min(st.t, st.tReact + tBrake));
      const curY = mapY(st.v);
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath();
      ctx.arc(curX, curY, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Status readout via queueLabel
      const statusText = st.collided
        ? `Engele Çarptı · Gereken Durma Yolu: ${fmt(xTotal, 1)} m`
        : st.stopped
          ? `Güvenli Duruş · Kalan Mesafe: ${fmt(Math.max(0, st.obstacleDist - st.x), 1)} m`
          : `${surf.name} · ${st.phase === 'react' ? 'Tepki Aşaması' : 'Frenleme Aşaması'}`;
      lab.queueLabel(
        statusText,
        spanX * 0.28,
        8.6,
        { color: st.collided ? PALETTE.red : (st.stopped ? PALETTE.emerald : PALETTE.amber) }
      );
      ctx.restore();
    },
    measure(st) {
      const surf = ROAD_SURFACES[st.surface] || ROAD_SURFACES.dry;
      const aBrake = surf.decel;
      const xReact = st.v0 * st.tReact;
      const tBrake = st.v0 / aBrake;
      const xBrake = (st.v0 * st.v0) / (2 * aBrake);
      const xTotal = xReact + xBrake;
      const safe = xTotal <= st.obstacleDist - 1.8;
      return {
        metrics: [
          { label: 'Tepki Mesafesi', value: fmt(xReact, 1), unit: 'm' },
          { label: 'Fren Mesafesi', value: fmt(xBrake, 1), unit: 'm' },
          { label: 'Toplam Durma Yolu', value: fmt(xTotal, 1), unit: 'm' },
          { label: 'Anlık Sürat', value: fmt(st.v, 1), unit: 'm/s' },
          { label: 'Durum', value: st.collided ? 'Çarpışma' : (safe ? 'Güvenli' : 'Riskli'), unit: '' }
        ],
        headers: ['Yüzey', 'İlk Sürat (m/s)', 'Tepki (s)', 'Tepki Yolu (m)', 'Fren Yolu (m)', 'Durma Yolu (m)'],
        row: [surf.name, fmt(st.v0, 0), fmt(st.tReact, 1), fmt(xReact, 1), fmt(xBrake, 1), fmt(xTotal, 1)],
        plot: {
          title: 'Hız – Zaman Grafiği',
          xLabel: 'Zaman (s)',
          yLabel: 'Sürat (m/s)',
          xMin: 0,
          xMax: Math.max(3, Math.ceil((st.tReact + tBrake) * 1.15)),
          yMin: 0,
          yMax: Math.ceil(st.v0 * 1.2),
          color: PALETTE.emerald,
          curveFn: (t) => {
            if (t <= st.tReact) return st.v0;
            return Math.max(0, st.v0 - aBrake * (t - st.tReact));
          },
          point: { x: Math.min(st.t, st.tReact + tBrake), y: st.v }
        }
      };
    }
  },

  /* =========================================================================
   * 2. FİZ.10.2.4-yay — Esneklik Potansiyel Enerjisi ve Yay Fırlatıcı
   * ========================================================================= */
  {
    code: 'FİZ.10.2.4-yay',
    grade: 10,
    theme: 'Enerji',
    mode: '2d',
    supports3D: false,
    title: 'Esneklik Potansiyel Enerjisi ve Yay Fırlatıcı',
    relatedCodes: ['FİZ.10.2.2', 'FİZ.10.2.3'],
    skill: 'Enerji Dönüşümü Modelleme',
    outcome: 'Sıkıştırılmış bir yayda depolanan esneklik potansiyel enerjisinin yay sabitine ve sıkışma miktarına bağlılığını inceler; fırlatma sırasında kinetik enerjiye ve sürtünme nedeniyle ısıya dönüşümünü toplam enerji korunumu üzerinden yorumlar.',
    context: 'Sıkıştırılan bir yayın yatay pistteki bloğu fırlatması ve enerji çubuklarının anlık takibi.',
    steps: [
      'Bloğu doğrudan sahne üzerinde sola çekerek veya sürgü ile yayın sıkışma miktarını ayarla.',
      'Fırlatma boyunca esneklik potansiyel enerjisinin kinetik enerjiye dönüşümünü canlı enerji çubuklarından izle.',
      'Yüzey sürtünmesini sıfırdan artırarak mekanik enerjinin bir kısmının ısıya dönüştüğünü ve bloğun durma mesafesinin kısaldığını gözlemle.'
    ],
    misconception: 'Yayın sıkışma miktarı iki katına çıkarıldığında depolanan enerjinin de iki katına çıkacağı sanılır. Sıkışma arttıkça yay kuvveti de doğrusal büyüdüğünden depolanan esneklik enerjisi sıkışma miktarının karesiyle orantılı olarak dört katına çıkar.',
    boundary: 'Yay kütlesiz ve ideal kabul edilir; blok yay denge konumunu geçtiğinde yaydan ayrılır ve yalnızca yüzey sürtünmesi etkisinde ilerler.',
    legend: [
      { color: PALETTE.violet, label: 'Esneklik Potansiyel Enerjisi' },
      { color: PALETTE.emerald, label: 'Kinetik Enerji' },
      { color: PALETTE.orange, label: 'Isıya Dönüşen Enerji' }
    ],
    controls: [
      { id: 'k', label: 'Yay Sabiti', min: 50, max: 400, step: 10, default: 180, unit: 'N/m' },
      { id: 'm', label: 'Blok Kütlesi', min: 0.5, max: 4.0, step: 0.1, default: 1.2, unit: 'kg' },
      { id: 'x0', label: 'Sıkışma Miktarı', min: 0.10, max: 0.60, step: 0.02, default: 0.40, unit: 'm' },
      { id: 'mu', label: 'Sürtünme Katsayısı', min: 0.0, max: 0.50, step: 0.02, default: 0.12, unit: '' }
    ],
    presets: [
      { label: 'Sürtünmesiz Pist', values: { k: 200, m: 1.0, x0: 0.40, mu: 0.0 } },
      { label: 'Sürtünmeli Fırlatma', values: { k: 180, m: 1.2, x0: 0.42, mu: 0.15 } },
      { label: 'Sert Yay – Ağır Blok', values: { k: 360, m: 2.5, x0: 0.50, mu: 0.10 } }
    ],
    probe: {
      question: 'Özdeş bir yay önce 20 cm, sonra 40 cm sıkıştırılarak aynı blok fırlatılıyor. İkinci durumda yayda depolanan enerji ilk duruma göre kaç katıdır?',
      options: [
        'Aynıdır.',
        '2 katıdır.',
        '4 katıdır.',
        '8 katıdır.'
      ],
      correct: 2,
      explanation: 'Sıkışma miktarı iki katına çıktığında hem ortalama yay kuvveti hem de kuvvetin uygulandığı yol iki katına çıktığından depolanan enerji dört katına çıkar.'
    },
    init(st) {
      st.x = -st.x0;
      st.v = 0;
      st.eTotal0 = 0.5 * st.k * st.x0 * st.x0;
      st.eThermal = 0;
      st.released = true;
      st.stopped = false;
      st.finished = false;
    },
    onControlChange(st) {
      this.init(st);
    },
    update(st, dt) {
      if (st.stopped) return;
      const sub = 12;
      const h = dt / sub;
      const fFricMag = st.mu * st.m * G;

      for (let i = 0; i < sub; i++) {
        const fSpring = st.x < 0 ? -st.k * st.x : 0;
        let fNet = fSpring;

        if (st.v > 1e-4) {
          fNet -= fFricMag;
        } else if (Math.abs(st.v) <= 1e-4) {
          if (fSpring > fFricMag) {
            fNet = fSpring - fFricMag;
          } else {
            st.v = 0;
            st.stopped = true;
            st.finished = true;
            break;
          }
        }

        const a = fNet / Math.max(0.1, st.m);
        const vNext = st.v + a * h;

        if (st.v > 0 && vNext <= 0) {
          const dxStop = st.x >= 0
            ? (st.v * st.v) / Math.max(1e-6, 2 * (fFricMag / st.m))
            : 0.5 * st.v * h * (st.v / Math.max(1e-9, st.v - vNext));
          st.x += dxStop;
          if (fFricMag > 0) {
            st.eThermal = Math.min(st.eTotal0, st.eThermal + fFricMag * dxStop);
          }
          st.v = 0;
          st.stopped = true;
          st.finished = true;
          break;
        }

        const dx = 0.5 * (st.v + vNext) * h;
        st.x += dx;
        st.v = Math.max(0, vNext);
        if (dx > 0 && fFricMag > 0) {
          st.eThermal = Math.min(st.eTotal0, st.eThermal + fFricMag * dx);
        }

        if (st.x >= 3.05) {
          st.x = 3.05;
          st.stopped = true;
          st.finished = true;
          break;
        }
      }
    },
    render2D(lab, st) {
      lab.setView(1.05, 0.85, 4.9, 'm', 2.75);
      const ctx = lab.ctx;
      const dark = lab.isDark;

      const wallX = -1.15;
      const eqX = 0.0;
      const springEndX = Math.min(eqX, st.x);

      const pWall = lab.toScreen(wallX, 0);
      const pTrackEnd = lab.toScreen(3.35, 0);
      const floorY = pWall.y;

      // Photorealistic laboratory benchtop beneath the launcher track
      lab.drawLabBench(0, wallX - 0.22, 3.48, { thickness: 0.34, ticks: true });

      ctx.save();
      // Friction surface texture strip when mu > 0
      if (st.mu > 0.005) {
        ctx.strokeStyle = dark ? 'rgba(249, 115, 22, 0.55)' : 'rgba(234, 88, 12, 0.52)';
        ctx.lineWidth = 1.6;
        for (let sx = pWall.x; sx < pTrackEnd.x; sx += 10) {
          ctx.beginPath();
          ctx.moveTo(sx, floorY + 2);
          ctx.lineTo(sx - 4, floorY + 8);
          ctx.stroke();
        }
      }

      // Left rigid metallic anchor wall with bevel & hatching
      const wallTop = lab.toScreen(wallX, 1.25).y;
      const wallH = floorY - wallTop + Math.max(14, 0.34 * lab.scale);
      const wallGrad = ctx.createLinearGradient(pWall.x - 18, 0, pWall.x, 0);
      wallGrad.addColorStop(0, dark ? '#1e293b' : '#64748b');
      wallGrad.addColorStop(0.55, dark ? '#475569' : '#94a3b8');
      wallGrad.addColorStop(1, dark ? '#334155' : '#cbd5e1');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(pWall.x - 18, wallTop, 18, wallH);
      ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(pWall.x - 18, wallTop, 18, wallH);
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.45)' : 'rgba(51, 65, 85, 0.45)';
      ctx.lineWidth = 1.2;
      for (let hy = wallTop + 8; hy < wallTop + wallH - 4; hy += 11) {
        ctx.beginPath();
        ctx.moveTo(pWall.x - 18, hy);
        ctx.lineTo(pWall.x, hy - 8);
        ctx.stroke();
      }

      // Equilibrium dashed vertical marker (x = 0)
      const pEq = lab.toScreen(eqX, 0);
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.5)' : 'rgba(71, 85, 105, 0.5)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(pEq.x, floorY - 82);
      ctx.lineTo(pEq.x, floorY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '600 10px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#94a3b8' : '#475569';
      ctx.textAlign = 'center';
      ctx.fillText('Denge Konumu', pEq.x, floorY - 94);

      // Ruler distance labels cleanly below the oak benchtop
      const benchThickPx = Math.max(14, 0.34 * lab.scale);
      ctx.font = '600 10px ui-monospace, Menlo, monospace';
      ctx.fillStyle = dark ? '#94a3b8' : '#475569';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let rx = 0; rx <= 3.01; rx += 1.0) {
        const pr = lab.toScreen(rx, 0);
        ctx.fillText(`${rx.toFixed(0)} m`, pr.x, floorY + benchThickPx + 6);
      }

      // Block dimensions in world units
      const blockW = clamp(0.42 + st.m * 0.055, 0.44, 0.68);
      const blockH = clamp(0.38 + st.m * 0.045, 0.40, 0.58);
      const blockCx = st.x + blockW * 0.5;
      const blockCy = blockH * 0.5;

      // Photorealistic 3D-shaded helical coil spring
      const springY = blockCy;
      lab.drawSpring(wallX, springY, springEndX, springY, 11, clamp(0.22 + (st.k - 50) * 0.00025, 0.22, 0.32), st.x < -0.02 ? PALETTE.violet : null);

      // Machined spring contact plate
      const pSprEnd = lab.toScreen(springEndX, springY);
      ctx.fillStyle = dark ? '#cbd5e1' : '#475569';
      ctx.strokeStyle = dark ? '#1e293b' : '#f8fafc';
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, pSprEnd.x - 3, pSprEnd.y - 16, 6, 32, 2);
      ctx.fill();
      ctx.stroke();

      // Photorealistic machined metallic mass block
      lab.drawBlock(blockCx, blockCy, blockW, blockH, {
        color: '#2563eb',
        label: `${fmt(st.m, 1)} kg`
      });

      // Register draggable handle on the block to adjust compression x0
      lab.registerHandle(
        'spring_block',
        blockCx,
        blockCy,
        (wx) => {
          const newCompression = clamp(-(wx - blockW * 0.5), 0.10, 0.60);
          st.x0 = Math.round(newCompression * 50) / 50;
          st.x = -st.x0;
          st.v = 0;
          st.eTotal0 = 0.5 * st.k * st.x0 * st.x0;
          st.eThermal = 0;
          st.stopped = false;
          st.finished = false;
          if (st.syncUI) st.syncUI();
        },
        { radius: 18, color: PALETTE.violet, hint: 'Sıkıştırmak için sola çek' }
      );

      // Vectors
      if (lab.showVectors) {
        if (st.v > 0.1) {
          lab.drawVector(blockCx, blockH + 0.18, clamp(st.v * 0.16, 0.25, 0.95), 0, {
            color: PALETTE.emerald,
            label: 'Hız'
          });
        }
        if (st.x < -0.02) {
          const fSpr = -st.k * st.x;
          lab.drawVector(st.x, blockCy, clamp(fSpr * 0.005, 0.2, 0.85), 0, {
            color: PALETTE.violet,
            label: 'Yay Kuvveti'
          });
        }
      }

      // Live Energy Bar Chart Panel (top right)
      const eSpring = st.x < 0 ? 0.5 * st.k * st.x * st.x : 0;
      const eKin = 0.5 * st.m * st.v * st.v;
      const eTherm = clamp(st.eThermal, 0, st.eTotal0);
      const eMax = Math.max(st.eTotal0, 1);

      const pPanel = lab.toScreen(3.32, 2.02);
      const pw = 188;
      const ph = 110;
      const px = pPanel.x - pw;
      const py = pPanel.y;
      drawGlassPanel(ctx, px, py, pw, ph, dark);
      if (Array.isArray(lab._obstacles)) {
        lab._obstacles.push({ x: px, y: py, w: pw, h: ph });
      }

      ctx.font = '700 10px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`Enerji Dağılımı (Toplam: ${fmt(st.eTotal0, 1)} J)`, px + 10, py + 7);

      const bars = [
        { name: 'Yay', val: eSpring, color: PALETTE.violet },
        { name: 'Kinetik', val: eKin, color: PALETTE.emerald },
        { name: 'Isı', val: eTherm, color: PALETTE.orange },
        { name: 'Toplam', val: eSpring + eKin + eTherm, color: PALETTE.cyan }
      ];
      const barBaseY = py + ph - 22;
      const barMaxH = 58;
      bars.forEach((b, idx) => {
        const bxPos = px + 16 + idx * 42;
        const bhVal = clamp(b.val / eMax, 0, 1) * barMaxH;
        ctx.fillStyle = dark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)';
        drawRoundedRect(ctx, bxPos, barBaseY - barMaxH, 26, barMaxH, 4);
        ctx.fill();

        if (bhVal > 1) {
          ctx.fillStyle = b.color;
          drawRoundedRect(ctx, bxPos, barBaseY - bhVal, 26, bhVal, 4);
          ctx.fill();
        }
        ctx.font = '600 9.5px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(b.name, bxPos + 13, barBaseY + 4);
      });

      lab.queueLabel(
        st.stopped
          ? (st.v > 0.05
            ? `Pist Sonuna Ulaştı · Sürat: ${fmt(st.v, 2)} m/s`
            : `Blok Durdu · Alınan Yol: ${fmt(st.x + st.x0, 2)} m`)
          : `Anlık Sürat: ${fmt(st.v, 2)} m/s`,
        0.55,
        1.78,
        { color: PALETTE.emerald }
      );
      ctx.restore();
    },
    measure(st) {
      const eSpring = st.x < 0 ? 0.5 * st.k * st.x * st.x : 0;
      const eKin = 0.5 * st.m * st.v * st.v;
      const eTherm = clamp(st.eThermal, 0, st.eTotal0);
      const maxForce = st.k * st.x0;
      return {
        metrics: [
          { label: 'İlk Yay Enerjisi', value: fmt(st.eTotal0, 2), unit: 'J' },
          { label: 'Anlık Yay Enerjisi', value: fmt(eSpring, 2), unit: 'J' },
          { label: 'Kinetik Enerji', value: fmt(eKin, 2), unit: 'J' },
          { label: 'Isı Kaybı', value: fmt(eTherm, 2), unit: 'J' },
          { label: 'Anlık Sürat', value: fmt(st.v, 2), unit: 'm/s' }
        ],
        headers: ['Yay Sabiti (N/m)', 'Sıkışma (m)', 'İlk Enerji (J)', 'Kinetik (J)', 'Isı (J)', 'Sürat (m/s)'],
        row: [fmt(st.k, 0), fmt(st.x0, 2), fmt(st.eTotal0, 2), fmt(eKin, 2), fmt(eTherm, 2), fmt(st.v, 2)],
        plot: {
          title: 'Yay Kuvveti – Sıkışma Miktarı Grafiği',
          xLabel: 'Sıkışma Miktarı (m)',
          yLabel: 'Yay Kuvveti (N)',
          xMin: 0,
          xMax: 0.65,
          yMin: 0,
          yMax: Math.ceil(st.k * 0.65 * 1.15),
          color: PALETTE.violet,
          curveFn: (x) => st.k * Math.max(0, x),
          point: { x: st.x0, y: maxForce }
        }
      };
    }
  },

  /* =========================================================================
   * 3. FİZ.10.3.3-direnc — İletkenin Direnci ve Reosta
   * ========================================================================= */
  {
    code: 'FİZ.10.3.3-direnc',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    title: 'İletkenin Direnci ve Reosta',
    relatedCodes: ['FİZ.10.3.3', 'FİZ.10.3.2'],
    skill: 'FBAB7 • Deney Tasarlama ve Değişken Kontrolü',
    outcome: 'Bir iletkenin elektrik direncinin yapıldığı maddenin cinsine, uzunluğuna ve kesit alanına bağlı olduğunu deneysel olarak keşfeder; reosta sürgüsünün devre akımını ve lamba parlaklığını nasıl kontrol ettiğini açıklar.',
    context: 'Farklı metal tellerden yapılmış sürgülü reosta ile devredeki akım şiddetinin ve lamba parlaklığının ayarlanması.',
    steps: [
      'Tahmin Et: Aynı malzemeden daha kalın bir tel daha fazla madde içerdiğine göre direnci daha mı büyük olur, daha mı küçük?',
      'Gözle: Tel malzemesi, aktif tel uzunluğu ve kesit alanını tek tek değiştirerek direnç ve akım değişimlerini kaydet.',
      'Açıkla: İletken direncinin özdirenç, uzunluk ve kesit alanına bağlılığını reostanın pratik çalışma ilkesiyle birlikte açıkla.'
    ],
    misconception: 'Daha kalın bir telin daha fazla madde içerdiği için daha büyük direnç göstereceği düşünülür. Gerçekte kesit alanı büyüdükçe yüklerin geçebileceği yol genişler ve iletkenin direnci azalır.',
    boundary: 'Sıcaklığın özdirenç üzerindeki etkisi ihmal edilir; üreteç iç direnci sıfır, seri bağlı kontrol lambasının direnci sabit kabul edilir.',
    legend: [
      { color: PALETTE.amber, label: 'Elektrik Akımı' },
      { color: PALETTE.indigo, label: 'Reosta Sürgüsü (Aktif Uzunluk)' },
      { color: PALETTE.emerald, label: 'Ampermetre Okuması' }
    ],
    controls: [
      {
        id: 'material',
        label: 'İletken Malzeme',
        type: 'select',
        default: 'tungsten',
        options: [
          { value: 'copper', label: 'Bakır' },
          { value: 'aluminum', label: 'Alüminyum' },
          { value: 'tungsten', label: 'Tungsten' },
          { value: 'nichrome', label: 'Nikel-Krom' }
        ]
      },
      { id: 'length', label: 'Aktif Tel Uzunluğu', min: 1, max: 20, step: 0.5, default: 8, unit: 'm' },
      { id: 'area', label: 'Kesit Alanı', min: 0.05, max: 1.00, step: 0.05, default: 0.20, unit: 'mm²' },
      { id: 'voltage', label: 'Üreteç Gerilimi', min: 3, max: 24, step: 1, default: 12, unit: 'V' }
    ],
    presets: [
      { label: 'Bakır Tel (Yüksek Akım)', values: { material: 'copper', length: 8, area: 0.25, voltage: 12 } },
      { label: 'Tungsten Reosta (Dengeli)', values: { material: 'tungsten', length: 8, area: 0.20, voltage: 12 } },
      { label: 'Nikel-Krom (Yüksek Direnç)', values: { material: 'nichrome', length: 6, area: 0.40, voltage: 12 } }
    ],
    probe: {
      question: 'Aynı maddeden yapılmış bir iletken telin boyu yarıya indirilir ve kesit alanı iki katına çıkarılırsa direnci nasıl değişir?',
      options: [
        'Değişmez.',
        'Yarıya düşer.',
        'Dörtte birine düşer.',
        'Dört katına çıkar.'
      ],
      correct: 2,
      explanation: 'Direnç uzunlukla doğru, kesit alanıyla ters orantılıdır. Uzunluğun yarıya inmesi ve kesit alanının iki katına çıkması direnci dörtte birine düşürür.'
    },
    init(st) {
      st.phase = 0;
    },
    onControlChange() {},
    update(st, dt) {
      const mat = WIRE_MATERIALS[st.material] || WIRE_MATERIALS.tungsten;
      const rWire = (mat.rho * st.length) / (st.area * 1e-6);
      const rBulb = 2.0;
      const current = st.voltage / (rWire + rBulb);
      st.phase += clamp(current * 16, 4, 140) * dt;
    },
    render2D(lab, st) {
      lab.setView(0, 0.1, 12.0, '', 7.0);
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const mat = WIRE_MATERIALS[st.material] || WIRE_MATERIALS.tungsten;
      const rWire = (mat.rho * st.length) / (st.area * 1e-6);
      const rBulb = 2.0;
      const current = st.voltage / (rWire + rBulb);
      const bulbPower = current * current * rBulb;
      const brightness = clamp(bulbPower / 24, 0, 1);

      const leftX = -3.85;
      const rightX = 3.85;
      const topY = 1.60;
      const botY = -1.75;

      const rheoLeft = -2.25;
      const rheoRight = 2.25;
      const frac = clamp((st.length - 1) / 19, 0, 1);
      const sliderX = rheoLeft + frac * (rheoRight - rheoLeft);

      // Insulated laboratory circuit panel with brass mounting screws
      lab.drawCircuitPanel(-5.25, 2.95, 5.25, -2.65);

      const pTL = lab.toScreen(leftX, topY);
      const pBL = lab.toScreen(leftX, botY);
      const pBR = lab.toScreen(rightX, botY);
      const pRheoL = lab.toScreen(rheoLeft, topY);
      const pRheoR = lab.toScreen(rheoRight, topY);
      const pSlide = lab.toScreen(sliderX, topY);
      const pSlideTop = lab.toScreen(sliderX, topY + 0.72);
      const pTRTop = lab.toScreen(rightX, topY + 0.72);

      // Cylindrical wire / rheostat body (height scales with cross-section area!)
      const cylH = clamp(12 + st.area * 28, 14, 40);
      const cylW = pRheoR.x - pRheoL.x;
      const cylY = pRheoL.y - cylH * 0.5;

      ctx.save();
      // Main metallic circuit wires (terminated cleanly at battery terminals and rheostat wiper)
      const pBatTop = lab.toScreen(leftX, 0.78);
      const pBatBot = lab.toScreen(leftX, -0.78);
      ctx.strokeStyle = lab.colors.metal;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      // Left wire up from battery (+) to rheostat left
      ctx.moveTo(pBatTop.x, pBatTop.y);
      ctx.lineTo(pTL.x, pTL.y);
      ctx.lineTo(pRheoL.x, pRheoL.y);
      // Wiper out from top of slider arrow to right side, down to bottom, back to battery (−)
      ctx.moveTo(pSlide.x, cylY - 12);
      ctx.lineTo(pSlideTop.x, pSlideTop.y);
      ctx.lineTo(pTRTop.x, pTRTop.y);
      ctx.lineTo(pBR.x, pBR.y);
      ctx.lineTo(pBL.x, pBL.y);
      ctx.lineTo(pBatBot.x, pBatBot.y);
      ctx.stroke();

      // Animated directional current chevrons along active loop
      const chevronSpeed = 0.06;
      lab.drawCurrentChevrons([[leftX, 0.85], [leftX, topY], [rheoLeft, topY]], chevronSpeed, PALETTE.amber, st.phase);
      lab.drawCurrentChevrons([[sliderX, topY + 0.72], [rightX, topY + 0.72], [rightX, 0.85]], chevronSpeed, PALETTE.amber, st.phase);
      lab.drawCurrentChevrons([[rightX, -0.85], [rightX, botY], [0.95, botY]], chevronSpeed, PALETTE.amber, st.phase);
      lab.drawCurrentChevrons([[-0.95, botY], [leftX, botY], [leftX, -0.85]], chevronSpeed, PALETTE.amber, st.phase);

      // Full cylinder (inactive portion dimmer)
      const cylGrad = ctx.createLinearGradient(0, cylY, 0, cylY + cylH);
      cylGrad.addColorStop(0, mat.hi);
      cylGrad.addColorStop(0.45, mat.color);
      cylGrad.addColorStop(1, mat.darkColor);

      ctx.globalAlpha = 0.42;
      drawRoundedRect(ctx, pRheoL.x, cylY, cylW, cylH, cylH * 0.35);
      ctx.fillStyle = cylGrad;
      ctx.fill();
      ctx.globalAlpha = 1.0;

      // Active current-carrying portion (from left to slider)
      const activeW = Math.max(8, pSlide.x - pRheoL.x);
      drawRoundedRect(ctx, pRheoL.x, cylY, activeW, cylH, cylH * 0.35);
      ctx.fillStyle = cylGrad;
      ctx.fill();
      ctx.strokeStyle = dark ? '#e2e8f0' : '#1e293b';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Subtle thermal glow on active wire when current is high
      if (current > 1.2) {
        const glowA = clamp((current - 1.2) / 6, 0, 0.38);
        ctx.fillStyle = `rgba(251, 146, 60, ${glowA})`;
        drawRoundedRect(ctx, pRheoL.x, cylY, activeW, cylH, cylH * 0.35);
        ctx.fill();
      }

      // End caps & stainless rail bar for rheostat
      ctx.strokeStyle = dark ? '#94a3b8' : '#475569';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(pRheoL.x - 4, pSlideTop.y);
      ctx.lineTo(pRheoR.x + 4, pSlideTop.y);
      ctx.stroke();

      // Sliding wiper contact arrow
      ctx.fillStyle = PALETTE.indigo;
      ctx.beginPath();
      ctx.moveTo(pSlide.x, cylY - 2);
      ctx.lineTo(pSlide.x - 8, cylY - 14);
      ctx.lineTo(pSlide.x + 8, cylY - 14);
      ctx.closePath();
      ctx.fill();

      // Key brass binding-post circuit terminals
      lab.drawCircuitTerminal(leftX, topY, PALETTE.red);
      lab.drawCircuitTerminal(leftX, botY, PALETTE.blue);
      lab.drawCircuitTerminal(rheoLeft, topY, PALETTE.amber);
      lab.drawCircuitTerminal(rheoRight, topY, PALETTE.slate);
      lab.drawCircuitTerminal(rightX, topY + 0.72, PALETTE.emerald);
      lab.drawCircuitTerminal(rightX, botY, PALETTE.slate);

      // Register draggable rheostat handle
      lab.registerHandle(
        'rheostat_slider',
        sliderX,
        topY + 0.72,
        (wx) => {
          const f = clamp((wx - rheoLeft) / (rheoRight - rheoLeft), 0, 1);
          st.length = Math.round((1 + f * 19) * 2) / 2;
          if (st.syncUI) st.syncUI();
        },
        { radius: 16, color: PALETTE.indigo, hint: `Sürgü: ${fmt(st.length, 1)} m` }
      );

      // Photorealistic 3D Cylindrical DC Battery on left wire
      lab.drawBattery(leftX, 0, {
        voltage: st.voltage,
        label: `${fmt(st.voltage, 0)} V`,
        halfH: 0.78
      });

      // Photorealistic Analog Ammeter Dial Gauge on right wire
      lab.drawAnalogGauge(rightX, 0, 0.74, current, 12, 'Ampermetre', 'A', PALETTE.emerald, false);

      // Photorealistic Incandescent Laboratory Bulb seated on bottom wire
      const rBulbWorld = 0.48;
      lab.drawIncandescentBulb(0, botY + rBulbWorld * 1.42, rBulbWorld, brightness, {
        label: 'Kontrol Lambası'
      });

      // Labels
      lab.queueLabel(`${mat.name} Tel · Direnç: ${fmt(rWire, 2)} Ω`, 0, 0.52, { color: PALETTE.indigo });
      ctx.restore();
    },
    measure(st) {
      const mat = WIRE_MATERIALS[st.material] || WIRE_MATERIALS.tungsten;
      const rWire = (mat.rho * st.length) / (st.area * 1e-6);
      const rBulb = 2.0;
      const current = st.voltage / (rWire + rBulb);
      const bulbPower = current * current * rBulb;
      const yMax = Math.max(2, Math.ceil(((mat.rho * 20) / (st.area * 1e-6)) * 1.15));
      return {
        metrics: [
          { label: 'Malzeme', value: mat.name, unit: '' },
          { label: 'Tel Direnci', value: fmt(rWire, 2), unit: 'Ω' },
          { label: 'Devre Akımı', value: fmt(current, 2), unit: 'A' },
          { label: 'Lamba Gücü', value: fmt(bulbPower, 1), unit: 'W' }
        ],
        headers: ['Malzeme', 'Uzunluk (m)', 'Kesit (mm²)', 'Tel Direnci (Ω)', 'Akım (A)', 'Lamba Gücü (W)'],
        row: [mat.name, fmt(st.length, 1), fmt(st.area, 2), fmt(rWire, 2), fmt(current, 2), fmt(bulbPower, 1)],
        plot: {
          title: 'İletken Direnci – Uzunluk Grafiği',
          xLabel: 'Aktif Tel Uzunluğu (m)',
          yLabel: 'Tel Direnci (Ω)',
          xMin: 0,
          xMax: 20,
          yMin: 0,
          yMax,
          color: PALETTE.indigo,
          curveFn: (len) => (mat.rho * Math.max(0, len)) / (st.area * 1e-6),
          point: { x: st.length, y: rWire }
        }
      };
    }
  },

  /* =========================================================================
   * 4. FİZ.10.3.4-lamba — Lamba Parlaklığı, Elektriksel Güç ve Kısa Devre
   * ========================================================================= */
  {
    code: 'FİZ.10.3.4-lamba',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    title: 'Lamba Parlaklığı, Elektriksel Güç ve Kısa Devre',
    relatedCodes: ['FİZ.10.3.4', 'FİZ.10.3.3'],
    skill: 'KB2.7 • Devre Analizi ve Güç Karşılaştırma',
    outcome: 'Seri, paralel ve karışık bağlı devrelerde özdeş lambaların parlaklıklarını elektriksel güç üzerinden karşılaştırır; anahtar açma-kapama ve kısa devre olaylarının devredeki lamba parlaklıklarına etkisini açıklar.',
    context: 'Çok lambalı devrelerde parlaklık değişimleri, kısa devre etkisi ve elektriksel enerji tüketiminin izlenmesi.',
    steps: [
      'Tahmin Et: Paralel bağlı iki özdeş lambadan birini anahtarla söndürürsen diğer lambanın parlaklığı değişir mi?',
      'Gözle: Seri, paralel ve karışık devrelerde anahtarı açıp kapatarak her lambanın gerilim, akım ve güç (parlaklık) değerlerini karşılaştır.',
      'Açıkla: Özdeş lambalarda parlaklığın elektriksel güçle ilişkisini ve seri–paralel devrelerde anahtar etkisinin neden farklılaştığını açıkla.'
    ],
    misconception: 'Paralel bağlı kollardan biri anahtarla kapatıldığında diğer koldaki lambanın daha parlak yanacağı düşünülür. İdeal bir üreteçte paralel kolların her biri doğrudan üreteç gerilimini gördüğünden diğer lambanın parlaklığı değişmez.',
    boundary: 'Üreteç ideal ve iç direnci sıfırdır; bağlantı kablolarının ve kapalı anahtarın direnci ihmal edilir, lambalar özdeş kabul edilir.',
    legend: [
      { color: PALETTE.amber, label: 'Elektrik Akımı ve Lamba Işıması' },
      { color: PALETTE.emerald, label: 'Kontrol Anahtarı' },
      { color: PALETTE.red, label: 'Kısa Devre Yolu' }
    ],
    controls: [
      {
        id: 'topology',
        label: 'Devre Bağlantısı',
        type: 'select',
        default: 'mixed',
        options: [
          { value: 'series', label: 'Seri Bağlantı' },
          { value: 'parallel', label: 'Paralel Bağlantı' },
          { value: 'mixed', label: 'Karışık Bağlantı' },
          { value: 'short', label: 'Kısa Devre Deneyi' }
        ]
      },
      {
        id: 'switchState',
        label: 'Anahtar Durumu',
        type: 'select',
        default: 'closed',
        options: [
          { value: 'closed', label: 'Kapalı' },
          { value: 'open', label: 'Açık' }
        ]
      },
      { id: 'voltage', label: 'Kaynak Gerilimi', min: 6, max: 24, step: 2, default: 12, unit: 'V' },
      { id: 'lampR', label: 'Lamba Direnci', min: 4, max: 24, step: 2, default: 12, unit: 'Ω' }
    ],
    presets: [
      { label: 'Seri Devre (Eşit Parlaklık)', values: { topology: 'series', switchState: 'closed', voltage: 12, lampR: 12 } },
      { label: 'Paralel Devre (Tam Parlaklık)', values: { topology: 'parallel', switchState: 'closed', voltage: 12, lampR: 12 } },
      { label: 'Karışık Devre (Anahtar Kapalı)', values: { topology: 'mixed', switchState: 'closed', voltage: 12, lampR: 12 } },
      { label: 'Kısa Devre (L2 Söner)', values: { topology: 'short', switchState: 'closed', voltage: 12, lampR: 12 } }
    ],
    probe: {
      question: 'İki özdeş lamba seri bağlıyken ikinci lambanın uçları dirençsiz bir tel ile birleştirilirse (kısa devre) birinci lambanın parlaklığı nasıl değişir?',
      options: [
        'Söner.',
        'Azalır.',
        'Değişmez.',
        'Artar; üreteç geriliminin tamamı birinci lambaya uygulanır.'
      ],
      correct: 3,
      explanation: 'Akım dirençsiz kısa devre yolunu tercih ederek ikinci lambayı atlar; böylece devrenin eşdeğer direnci azalır ve birinci lambanın elektriksel gücü artarak çok daha parlak yanar.'
    },
    init(st) {
      st.phase = 0;
      st.energyJ = 0;
    },
    onControlChange(st) {
      st.energyJ = 0;
    },
    update(st, dt) {
      const sol = solveLampCircuit(st.topology, st.voltage, st.lampR, st.switchState === 'closed');
      st.phase += clamp(sol.iTotal * 22, 0, 150) * dt;
      st.energyJ += sol.pTotal * dt;
    },
    render2D(lab, st) {
      lab.setView(0, 0.05, 12.2, '', 7.2);
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const swClosed = st.switchState === 'closed';
      const sol = solveLampCircuit(st.topology, st.voltage, st.lampR, swClosed);
      const maxRefPower = 36; // 36 W gives full visual saturation

      // Insulated laboratory circuit panel with brass mounting screws
      lab.drawCircuitPanel(-5.35, 3.05, 5.45, -2.55);

      const wireCol = lab.colors.metal;
      const drawWire = (pts, color, width = 3.1) => {
        ctx.strokeStyle = color || wireCol;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        pts.forEach((pt, idx) => {
          const sp = lab.toScreen(pt[0], pt[1]);
          if (idx === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        });
        ctx.stroke();
      };

      const drawKnifeSwitch = (wx, wy, closed, labelText) => {
        const pL = lab.toScreen(wx - 0.42, wy);
        const pR = lab.toScreen(wx + 0.42, wy);
        ctx.save();
        ctx.fillStyle = dark ? '#172a36' : '#eef5f5';
        drawRoundedRect(ctx, pL.x - 4, pL.y - 16, pR.x - pL.x + 8, 32, 5);
        ctx.fill();

        // Brass binding-post terminals on switch
        lab.drawCircuitTerminal(wx - 0.42, wy, PALETTE.emerald);
        lab.drawCircuitTerminal(wx + 0.42, wy, PALETTE.emerald);

        // Knife lever arm
        ctx.strokeStyle = closed ? PALETTE.emerald : PALETTE.red;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        if (closed) ctx.lineTo(pR.x, pR.y);
        else ctx.lineTo(pR.x - 4, pR.y - 18);
        ctx.stroke();

        ctx.font = '700 10px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(labelText, (pL.x + pR.x) * 0.5, pL.y + 11);
        ctx.restore();

        // Interactive drag handle to toggle switch
        lab.registerHandle(
          'circuit_switch',
          wx,
          wy,
          (_x, wyDrag) => {
            const wantClosed = wyDrag < wy + 0.12;
            const nextState = wantClosed ? 'closed' : 'open';
            if (st.switchState !== nextState) {
              st.switchState = nextState;
              if (st.syncUI) st.syncUI();
            }
          },
          { radius: 16, color: PALETTE.emerald, hint: 'Anahtarı aç/kapat' }
        );
      };

      ctx.save();

      // Left battery on every topology at x = -3.95, y = 0 (terminals at y = ±0.78)
      const batX = -3.95;
      const batHalfH = 0.78;
      const topY = 1.55;
      const botY = -1.92;
      const rightX = 2.45;
      const rBulb = 0.40;
      const chevronSpeed = 0.05;

      if (st.topology === 'series') {
        const upLoop = [[batX, batHalfH], [batX, topY], [rightX, topY], [rightX, botY], [batX, botY], [batX, -batHalfH]];
        drawWire(upLoop);
        if (swClosed) {
          lab.drawCurrentChevrons([[batX, batHalfH + 0.05], [batX, topY], [-1.6 - rBulb * 0.85, topY]], chevronSpeed, PALETTE.amber, st.phase);
          lab.drawCurrentChevrons([[-1.6 + rBulb * 0.85, topY], [0.95 - rBulb * 0.85, topY]], chevronSpeed, PALETTE.amber, st.phase);
          lab.drawCurrentChevrons([[0.95 + rBulb * 0.85, topY], [rightX, topY], [rightX, botY], [0.05, botY]], chevronSpeed, PALETTE.amber, st.phase);
          lab.drawCurrentChevrons([[-0.95, botY], [batX, botY], [batX, -batHalfH - 0.05]], chevronSpeed, PALETTE.amber, st.phase);
        }
        lab.drawCircuitTerminal(batX, topY, PALETTE.red);
        lab.drawCircuitTerminal(batX, botY, PALETTE.blue);
        lab.drawCircuitTerminal(rightX, topY, PALETTE.slate);
        lab.drawCircuitTerminal(rightX, botY, PALETTE.slate);

        drawKnifeSwitch(-0.45, botY, swClosed, swClosed ? 'Anahtar (Kapalı)' : 'Anahtar (Açık)');
        lab.drawIncandescentBulb(-1.6, topY + rBulb * 1.42, rBulb, sol.lamps[0].p / maxRefPower, {
          label: `L1 · ${fmt(sol.lamps[0].p, 1)} W`
        });
        lab.drawIncandescentBulb(0.95, topY + rBulb * 1.42, rBulb, sol.lamps[1].p / maxRefPower, {
          label: `L2 · ${fmt(sol.lamps[1].p, 1)} W`
        });
      } else if (st.topology === 'parallel') {
        // Two clean horizontal parallel branches so wires terminate directly at bulb socket posts (never crossing glass!)
        const parL = -2.35;
        const parR = 2.45;
        const branch2Y = -0.35;
        drawWire([[batX, batHalfH], [batX, topY], [parR, topY], [parR, botY], [batX, botY], [batX, -batHalfH]]);
        drawWire([[parL, topY], [parL, branch2Y], [parR, branch2Y]]);

        lab.drawCurrentChevrons([[batX, batHalfH + 0.05], [batX, topY], [parL, topY]], chevronSpeed, PALETTE.amber, st.phase);
        lab.drawCurrentChevrons([[parL, topY], [0.05 - rBulb * 0.85, topY]], chevronSpeed * 0.75, PALETTE.amber, st.phase);
        lab.drawCurrentChevrons([[0.05 + rBulb * 0.85, topY], [parR, topY], [parR, branch2Y]], chevronSpeed * 0.75, PALETTE.amber, st.phase);
        if (swClosed) {
          lab.drawCurrentChevrons([[parL, topY], [parL, branch2Y], [-1.55, branch2Y]], chevronSpeed * 0.75, PALETTE.amber, st.phase);
          lab.drawCurrentChevrons([[0.95 + rBulb * 0.85, branch2Y], [parR, branch2Y]], chevronSpeed * 0.75, PALETTE.amber, st.phase);
        }
        lab.drawCurrentChevrons([[parR, branch2Y], [parR, botY], [batX, botY], [batX, -batHalfH - 0.05]], chevronSpeed, PALETTE.amber, st.phase);

        lab.drawCircuitTerminal(batX, topY, PALETTE.red);
        lab.drawCircuitTerminal(batX, botY, PALETTE.blue);
        lab.drawCircuitTerminal(parL, topY, PALETTE.amber);
        lab.drawCircuitTerminal(parR, branch2Y, PALETTE.amber);
        lab.drawCircuitTerminal(parR, topY, PALETTE.slate);
        lab.drawCircuitTerminal(parR, botY, PALETTE.slate);

        drawKnifeSwitch(-0.95, branch2Y, swClosed, swClosed ? 'Kol Anahtarı (Kapalı)' : 'Kol Anahtarı (Açık)');
        lab.drawIncandescentBulb(0.05, topY + rBulb * 1.42, rBulb, sol.lamps[0].p / maxRefPower, {
          label: `L1 · ${fmt(sol.lamps[0].p, 1)} W`
        });
        lab.drawIncandescentBulb(0.95, branch2Y + rBulb * 1.42, rBulb, sol.lamps[1].p / maxRefPower, {
          label: `L2 · ${fmt(sol.lamps[1].p, 1)} W`
        });
      } else if (st.topology === 'mixed') {
        // L1 in main upper branch, L2 and L3 on two clean horizontal parallel branches (zero wires crossing bulb glass!)
        const splitX = -0.70;
        const joinX = 2.65;
        const branch2Y = -0.35;
        const rMix = 0.38;
        drawWire([[batX, batHalfH], [batX, topY], [joinX, topY], [joinX, botY], [batX, botY], [batX, -batHalfH]]);
        drawWire([[splitX, topY], [splitX, branch2Y], [joinX, branch2Y]]);

        lab.drawCurrentChevrons([[batX, batHalfH + 0.05], [batX, topY], [-2.35 - rMix * 0.85, topY]], chevronSpeed, PALETTE.amber, st.phase);
        lab.drawCurrentChevrons([[-2.35 + rMix * 0.85, topY], [splitX, topY]], chevronSpeed, PALETTE.amber, st.phase);
        lab.drawCurrentChevrons([[splitX, topY], [1.0 - rMix * 0.85, topY]], chevronSpeed * (swClosed ? 0.55 : 1.0), PALETTE.amber, st.phase);
        lab.drawCurrentChevrons([[1.0 + rMix * 0.85, topY], [joinX, topY], [joinX, branch2Y]], chevronSpeed * (swClosed ? 0.55 : 1.0), PALETTE.amber, st.phase);
        if (swClosed) {
          lab.drawCurrentChevrons([[splitX, topY], [splitX, branch2Y], [-0.20, branch2Y]], chevronSpeed * 0.55, PALETTE.amber, st.phase);
          lab.drawCurrentChevrons([[1.55 + rMix * 0.85, branch2Y], [joinX, branch2Y]], chevronSpeed * 0.55, PALETTE.amber, st.phase);
        }
        lab.drawCurrentChevrons([[joinX, branch2Y], [joinX, botY], [batX, botY], [batX, -batHalfH - 0.05]], chevronSpeed, PALETTE.amber, st.phase);

        lab.drawCircuitTerminal(batX, topY, PALETTE.red);
        lab.drawCircuitTerminal(batX, botY, PALETTE.blue);
        lab.drawCircuitTerminal(splitX, topY, PALETTE.amber);
        lab.drawCircuitTerminal(joinX, branch2Y, PALETTE.amber);
        lab.drawCircuitTerminal(joinX, topY, PALETTE.slate);
        lab.drawCircuitTerminal(joinX, botY, PALETTE.slate);

        drawKnifeSwitch(0.25, branch2Y, swClosed, swClosed ? 'L3 Anahtarı (Kapalı)' : 'L3 Anahtarı (Açık)');
        lab.drawIncandescentBulb(-2.35, topY + rMix * 1.42, rMix, sol.lamps[0].p / maxRefPower, {
          label: `L1 · ${fmt(sol.lamps[0].p, 1)} W`
        });
        lab.drawIncandescentBulb(1.0, topY + rMix * 1.42, rMix, sol.lamps[1].p / maxRefPower, {
          label: `L2 · ${fmt(sol.lamps[1].p, 1)} W`
        });
        lab.drawIncandescentBulb(1.55, branch2Y + rMix * 1.42, rMix, sol.lamps[2].p / maxRefPower, {
          label: `L3 · ${fmt(sol.lamps[2].p, 1)} W`
        });
      } else {
        // Short circuit topology
        const outer = [[batX, batHalfH], [batX, topY], [rightX, topY], [rightX, botY], [batX, botY], [batX, -batHalfH]];
        const bypass = [[-0.05, topY], [-0.05, 0.15], [2.25, 0.15], [2.25, topY]];
        drawWire(outer);
        drawWire(bypass, swClosed ? PALETTE.red : wireCol, swClosed ? 3.8 : 2.6);

        const r1 = 0.42;
        const r2 = 0.38;
        if (swClosed) {
          lab.drawCurrentChevrons([[batX, batHalfH + 0.05], [batX, topY], [-1.95 - r1 * 0.85, topY]], chevronSpeed, PALETTE.red, st.phase);
          lab.drawCurrentChevrons([[-1.95 + r1 * 0.85, topY], [-0.05, topY], [-0.05, 0.15], [2.25, 0.15], [2.25, topY], [rightX, topY], [rightX, botY], [batX, botY], [batX, -batHalfH - 0.05]], chevronSpeed, PALETTE.red, st.phase);
        } else {
          lab.drawCurrentChevrons([[batX, batHalfH + 0.05], [batX, topY], [-1.95 - r1 * 0.85, topY]], chevronSpeed, PALETTE.amber, st.phase);
          lab.drawCurrentChevrons([[-1.95 + r1 * 0.85, topY], [1.1 - r2 * 0.85, topY]], chevronSpeed, PALETTE.amber, st.phase);
          lab.drawCurrentChevrons([[1.1 + r2 * 0.85, topY], [rightX, topY], [rightX, botY], [batX, botY], [batX, -batHalfH - 0.05]], chevronSpeed, PALETTE.amber, st.phase);
        }

        lab.drawCircuitTerminal(batX, topY, PALETTE.red);
        lab.drawCircuitTerminal(batX, botY, PALETTE.blue);
        lab.drawCircuitTerminal(-0.05, topY, swClosed ? PALETTE.red : PALETTE.amber);
        lab.drawCircuitTerminal(2.25, topY, swClosed ? PALETTE.red : PALETTE.amber);
        lab.drawCircuitTerminal(rightX, topY, PALETTE.slate);
        lab.drawCircuitTerminal(rightX, botY, PALETTE.slate);

        drawKnifeSwitch(1.1, 0.15, swClosed, swClosed ? 'Kısa Devre Yolu (Kapalı)' : 'Kısa Devre Yolu (Açık)');
        lab.drawIncandescentBulb(-1.95, topY + r1 * 1.42, r1, sol.lamps[0].p / maxRefPower, {
          label: `L1 · ${fmt(sol.lamps[0].p, 1)} W`
        });
        lab.drawIncandescentBulb(1.1, topY + r2 * 1.42, r2, sol.lamps[1].p / maxRefPower, {
          label: swClosed ? 'L2 (Kısa Devre!)' : `L2 · ${fmt(sol.lamps[1].p, 1)} W`
        });
      }

      // Photorealistic 3D Cylindrical DC Battery on left wire
      lab.drawBattery(batX, 0, {
        voltage: st.voltage,
        label: `${fmt(st.voltage, 0)} V`,
        halfH: 0.78
      });

      // Digital kWh Energy Meter card cleanly docked on right side (zero overlap with circuit wires/switch)
      const pMeter = lab.toScreen(5.55, 0.55);
      const mw = 136;
      const mh = 76;
      const mx = pMeter.x - mw;
      const my = pMeter.y;
      drawGlassPanel(ctx, mx, my, mw, mh, dark);
      if (Array.isArray(lab._obstacles)) {
        lab._obstacles.push({ x: mx, y: my, w: mw, h: mh });
      }
      const tenHourKwh = (sol.pTotal * 10) / 1000;
      ctx.font = '700 10px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = PALETTE.cyan;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('ELEKTRİK SAYACI', mx + 10, my + 8);
      ctx.font = '700 13px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
      ctx.fillText(`Güç: ${fmt(sol.pTotal, 1)} W`, mx + 10, my + 26);
      ctx.font = '600 10.5px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
      ctx.fillText(`Anlık: ${fmt(st.energyJ, 0)} J`, mx + 10, my + 45);
      ctx.fillText(`10 Saat: ${fmt(tenHourKwh, 3)} kWh`, mx + 10, my + 60);

      lab.queueLabel(
        sol.shorted
          ? `Kısa Devre! L2 Söndü · L1 Gücü: ${fmt(sol.lamps[0].p, 1)} W`
          : `Ana Kol Akımı: ${fmt(sol.iTotal, 2)} A · Toplam Güç: ${fmt(sol.pTotal, 1)} W`,
        -0.4,
        -2.95,
        { color: sol.shorted ? PALETTE.red : PALETTE.amber }
      );
      ctx.restore();
    },
    measure(st) {
      const sol = solveLampCircuit(st.topology, st.voltage, st.lampR, st.switchState === 'closed');
      const tenHourKwh = (sol.pTotal * 10) / 1000;
      const rEqDisplay = Number.isFinite(sol.rEq) ? fmt(sol.rEq, 1) : 'Açık';
      const maxPlotY = Number.isFinite(sol.rEq) && sol.rEq > 0 ? Math.ceil(((24 * 24) / sol.rEq) * 1.15) : 60;
      return {
        metrics: [
          { label: 'Eşdeğer Direnç', value: rEqDisplay, unit: Number.isFinite(sol.rEq) ? 'Ω' : '' },
          { label: 'Ana Kol Akımı', value: fmt(sol.iTotal, 2), unit: 'A' },
          { label: 'Toplam Güç', value: fmt(sol.pTotal, 1), unit: 'W' },
          { label: '10 Saatlik Enerji', value: fmt(tenHourKwh, 3), unit: 'kWh' }
        ],
        headers: ['Gerilim (V)', 'Eşdeğer Direnç (Ω)', 'Akım (A)', 'Toplam Güç (W)', '10 saat Tüketim (kWh)'],
        row: [fmt(st.voltage, 0), rEqDisplay, fmt(sol.iTotal, 2), fmt(sol.pTotal, 1), fmt(tenHourKwh, 3)],
        plot: {
          title: 'Toplam Elektriksel Güç – Gerilim Grafiği',
          xLabel: 'Kaynak Gerilimi (V)',
          yLabel: 'Toplam Güç (W)',
          xMin: 0,
          xMax: 24,
          yMin: 0,
          yMax: Math.max(20, maxPlotY),
          color: PALETTE.amber,
          curveFn: (v) => (Number.isFinite(sol.rEq) && sol.rEq > 0 ? (v * v) / sol.rEq : 0),
          point: { x: st.voltage, y: sol.pTotal }
        }
      };
    }
  },

  /* =========================================================================
   * 5. FİZ.10.4.4-girisim — Yay Atmalarının Girişimi
   * ========================================================================= */
  {
    code: 'FİZ.10.4.4-girisim',
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    title: 'Yay Atmalarının Girişimi',
    relatedCodes: ['FİZ.10.4.4', 'FİZ.10.4.2'],
    skill: 'FBAB8 • Dalga Üst Üste Binme Analizi',
    outcome: 'Zıt yönlerde ilerleyen iki yay atmasının karşılaştığında anlık genliklerinin üst üste binerek yapıcı veya yıkıcı girişim oluşturduğunu, karşılaşma sonrasında ise birbirlerini bozmadan yollarına devam ettiklerini açıklar.',
    context: 'Gergin bir yay üzerinde karşılıklı ilerleyen iki atmanın çakışma anı ve parçacık hız vektörlerinin incelenmesi.',
    steps: [
      'Tahmin Et: Eşit genlikli baş yukarı ve baş aşağı iki atma karşılaşıp yayı anlık düzleştirdiğinde birbirini yok eder mi?',
      'Gözle: Aynı yönlü ve zıt yönlü atmaları farklı genlik ve genişliklerle çarpıştır; karşılaşma anını ve sonrasını izle.',
      'Açıkla: Yapıcı ve yıkıcı girişim (üst üste binme) ilkesini, atmaların karşılaşmadan sonra neden ilk şekilleriyle yoluna devam ettiğini açıkla.'
    ],
    misconception: 'Eşit genlikli baş yukarı ve baş aşağı iki atma karşılaşıp yayı anlık olarak düzleştirdiğinde atmaların tamamen yok olduğu sanılır. Oysa o anda yay parçacıkları hâlâ kinetik enerjiye ve düşey hıza sahiptir; bu nedenle atmalar şekillerini koruyarak birbirinin içinden geçer.',
    boundary: 'Yay homojen ve sürtünmesizdir; enerji kaybı ve dispersiyon ihmal edilerek doğrusal üst üste binme ilkesi uygulanır.',
    legend: [
      { color: PALETTE.cyan, label: '1. Atma (Sağa İlerleyen)' },
      { color: PALETTE.violet, label: '2. Atma (Sola İlerleyen)' },
      { color: PALETTE.emerald, label: 'Bileşke Yay Profili' }
    ],
    controls: [
      {
        id: 'dir1',
        label: '1. Atma Yönü',
        type: 'select',
        default: 'up',
        options: [
          { value: 'up', label: 'Baş Yukarı' },
          { value: 'down', label: 'Baş Aşağı' }
        ]
      },
      {
        id: 'dir2',
        label: '2. Atma Yönü',
        type: 'select',
        default: 'up',
        options: [
          { value: 'up', label: 'Baş Yukarı' },
          { value: 'down', label: 'Baş Aşağı' }
        ]
      },
      { id: 'amp1', label: '1. Atma Genliği', min: 0.4, max: 2.0, step: 0.1, default: 1.4, unit: 'm' },
      { id: 'amp2', label: '2. Atma Genliği', min: 0.4, max: 2.0, step: 0.1, default: 1.2, unit: 'm' },
      { id: 'width', label: 'Atma Genişliği', min: 0.5, max: 1.6, step: 0.1, default: 0.9, unit: 'm' }
    ],
    presets: [
      { label: 'Yapıcı Girişim (Güçlenme)', values: { dir1: 'up', dir2: 'up', amp1: 1.4, amp2: 1.4, width: 0.9 } },
      { label: 'Tam Sönümleme (Yıkıcı)', values: { dir1: 'up', dir2: 'down', amp1: 1.5, amp2: 1.5, width: 0.9 } },
      { label: 'Kısmi Yıkıcı Girişim', values: { dir1: 'up', dir2: 'down', amp1: 1.6, amp2: 0.8, width: 0.8 } }
    ],
    probe: {
      question: 'Eşit genlikli baş yukarı ve baş aşağı iki yay atması tam üst üste geldiğinde yay anlık olarak düzleşir. Bu andan hemen sonra ne gerçekleşir?',
      options: [
        'İki atma birbirini tamamen yok eder ve yay hareketsiz kalır.',
        'Atmalar geriye yansıyarak geldikleri yöne döner.',
        'Atmalar şekillerini ve yönlerini koruyarak birbirinin içinden geçip ilerlemeye devam eder.',
        'Yalnızca büyük genlikli olan atma yoluna devam eder.'
      ],
      correct: 2,
      explanation: 'Tam sönümleme anında yay parçacıklarının düşey hızı sıfır değildir; enerji kinetik biçimde taşınır ve atmalar birbirini bozmadan yollarına devam eder.'
    },
    init(st) {
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t += dt;
    },
    render2D(lab, st) {
      lab.setView(0, 0, 12.2, 'm', 6.4);
      const ctx = lab.ctx;
      const dark = lab.isDark;

      const speed = 2.6;
      const startOffset = 2.35;
      const cycleT = (2 * startOffset + 2.4) / speed;
      const tMod = st.t % cycleT;
      const c1 = -startOffset + speed * tMod;
      const c2 = startOffset - speed * tMod;
      const s1 = st.dir1 === 'up' ? 1 : -1;
      const s2 = st.dir2 === 'up' ? 1 : -1;
      const a1 = s1 * st.amp1;
      const a2 = s2 * st.amp2;
      const w = Math.max(0.35, st.width);

      const evalP1 = (x) => a1 * Math.exp(-Math.pow((x - c1) / w, 2));
      const evalP2 = (x) => a2 * Math.exp(-Math.pow((x - c2) / w, 2));
      const evalVy = (x) => {
        const y1 = evalP1(x);
        const y2 = evalP2(x);
        const vy1 = y1 * ((2 * (x - c1) * speed) / (w * w));
        const vy2 = y2 * ((-2 * (x - c2) * speed) / (w * w));
        return vy1 + vy2;
      };

      ctx.save();
      // Subtle coordinate grid and equilibrium axis
      const pL = lab.toScreen(-5.8, 0);
      const pR = lab.toScreen(5.8, 0);
      ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(100, 116, 139, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(pL.x, pL.y);
      ctx.lineTo(pR.x, pR.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Midpoint vertical marker (x = 0)
      const pTop0 = lab.toScreen(0, 2.9);
      const pBot0 = lab.toScreen(0, -2.9);
      ctx.strokeStyle = dark ? 'rgba(245, 158, 11, 0.24)' : 'rgba(217, 119, 6, 0.24)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pTop0.x, pTop0.y);
      ctx.lineTo(pBot0.x, pBot0.y);
      ctx.stroke();

      // Machined metallic end clamps with brass anchor pins
      for (const endX of [-5.8, 5.8]) {
        const pe = lab.toScreen(endX, 0);
        const clGrad = ctx.createLinearGradient(pe.x - 6, pe.y - 18, pe.x + 6, pe.y + 18);
        clGrad.addColorStop(0, dark ? '#94a3b8' : '#cbd5e1');
        clGrad.addColorStop(0.5, dark ? '#475569' : '#64748b');
        clGrad.addColorStop(1, dark ? '#1e293b' : '#334155');
        ctx.fillStyle = clGrad;
        drawRoundedRect(ctx, pe.x - 6, pe.y - 18, 12, 36, 3.5);
        ctx.fill();
        ctx.strokeStyle = dark ? '#cbd5e1' : '#1e293b';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(pe.x, pe.y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = PALETTE.amber;
        ctx.fill();
      }

      const samples = 180;
      const drawCurve = (fn, color, lineW, dashed) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = lineW;
        if (dashed) ctx.setLineDash([6, 5]);
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const x = -5.8 + (11.6 * i) / samples;
          const sp = lab.toScreen(x, fn(x));
          if (i === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        }
        ctx.stroke();
        ctx.restore();
      };

      // Calibrated amplitude reference hairlines & center axis ticks
      const pRailL = lab.toScreen(-6.05, -2.35);
      const pRailR = lab.toScreen(6.05, -2.35);
      const railBar = ctx.createLinearGradient(0, pRailL.y, 0, pRailL.y + 8);
      railBar.addColorStop(0, dark ? '#475569' : '#94a3b8');
      railBar.addColorStop(1, dark ? '#0f172a' : '#475569');
      // Vertical brushed-steel stanchion posts connecting both end clamps down to the optical rail
      for (const endX of [-5.8, 5.8]) {
        const pe = lab.toScreen(endX, 0);
        const postTop = pe.y + 17;
        const postH = Math.max(0, pRailL.y - postTop + 1);
        const pGrad = ctx.createLinearGradient(pe.x - 3, 0, pe.x + 3, 0);
        pGrad.addColorStop(0, dark ? '#334155' : '#64748b');
        pGrad.addColorStop(0.5, dark ? '#94a3b8' : '#cbd5e1');
        pGrad.addColorStop(1, dark ? '#1e293b' : '#475569');
        ctx.fillStyle = pGrad;
        ctx.fillRect(pe.x - 2.6, postTop, 5.2, postH);
        ctx.fillStyle = dark ? '#334155' : '#475569';
        drawRoundedRect(ctx, pe.x - 7, pRailL.y - 3, 14, 4, 1.5);
        ctx.fill();
      }
      ctx.fillStyle = railBar;
      drawRoundedRect(ctx, pRailL.x, pRailL.y, Math.max(4, pRailR.x - pRailL.x), 7, 3);
      ctx.fill();
      const pMidX = lab.toScreen(0, 0).x;
      const pEqY = lab.toScreen(0, 0).y;
      ctx.save();
      for (const ay of [-2, -1, 1, 2]) {
        const py = lab.toScreen(0, ay).y;
        ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(71, 85, 105, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pRailL.x + 10, py);
        ctx.lineTo(pRailR.x - 10, py);
        ctx.stroke();
        ctx.strokeStyle = dark ? 'rgba(203, 213, 225, 0.55)' : 'rgba(51, 65, 85, 0.55)';
        ctx.beginPath();
        ctx.moveTo(pMidX - 4, py);
        ctx.lineTo(pMidX + 4, py);
        ctx.stroke();
      }
      ctx.restore();

      const fillPulseArea = (fn, fillColor) => {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const x = -5.8 + (11.6 * i) / samples;
          const sp = lab.toScreen(x, fn(x));
          if (i === 0) ctx.moveTo(sp.x, pEqY);
          ctx.lineTo(sp.x, sp.y);
        }
        const spEnd = lab.toScreen(5.8, 0);
        ctx.lineTo(spEnd.x, pEqY);
        ctx.closePath();
        ctx.fillStyle = fillColor;
        ctx.fill();
        ctx.restore();
      };

      // Translucent area ribbons beneath component & resultant waves
      fillPulseArea(evalP1, dark ? 'rgba(6, 182, 212, 0.12)' : 'rgba(8, 145, 178, 0.11)');
      fillPulseArea(evalP2, dark ? 'rgba(139, 92, 246, 0.12)' : 'rgba(124, 58, 237, 0.11)');
      fillPulseArea((x) => evalP1(x) + evalP2(x), dark ? 'rgba(16, 185, 129, 0.18)' : 'rgba(5, 150, 105, 0.15)');

      // Dashed individual pulses
      drawCurve(evalP1, PALETTE.cyan, 1.9, true);
      drawCurve(evalP2, PALETTE.violet, 1.9, true);

      // Bold glowing resultant superposition
      drawCurve((x) => evalP1(x) + evalP2(x), dark ? 'rgba(16, 185, 129, 0.30)' : 'rgba(16, 185, 129, 0.22)', 8.8, false);
      drawCurve((x) => evalP1(x) + evalP2(x), PALETTE.emerald, 3.2, false);
      drawCurve((x) => evalP1(x) + evalP2(x), 'rgba(255, 255, 255, 0.38)', 1.0, false);

      // Sampled spring beads with transverse displacement tethers & specular shading
      for (let bx = -4.8; bx <= 4.81; bx += 0.6) {
        const ySum = evalP1(bx) + evalP2(bx);
        const pb = lab.toScreen(bx, ySum);
        if (Math.abs(pb.y - pEqY) > 2.5) {
          ctx.strokeStyle = dark ? 'rgba(16, 185, 129, 0.32)' : 'rgba(5, 150, 105, 0.28)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pb.x, pEqY);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        }
        const beadG = ctx.createRadialGradient(pb.x - 1.2, pb.y - 1.2, 0.4, pb.x, pb.y, 4);
        beadG.addColorStop(0, '#ffffff');
        beadG.addColorStop(0.55, dark ? '#a7f3d0' : '#0f766e');
        beadG.addColorStop(1, dark ? '#064e3b' : '#0f172a');
        ctx.beginPath();
        ctx.arc(pb.x, pb.y, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = beadG;
        ctx.fill();

        if (lab.showVectors) {
          const vy = evalVy(bx);
          if (Math.abs(vy) > 0.35) {
            lab.drawVector(bx, ySum, 0, clamp(vy * 0.14, -1.2, 1.2), {
              color: PALETTE.amber
            });
          }
        }
      }

      // Direction arrows for the two incoming pulses
      if (lab.showVectors) {
        if (c1 > -5.2 && c1 < 5.2) {
          lab.drawVector(c1, a1 + (s1 > 0 ? 0.35 : -0.35), 0.9, 0, { color: PALETTE.cyan, label: '1. Atma' });
        }
        if (c2 > -5.2 && c2 < 5.2) {
          lab.drawVector(c2, a2 + (s2 > 0 ? 0.35 : -0.35), -0.9, 0, { color: PALETTE.violet, label: '2. Atma' });
        }
      }

      const overlapping = Math.abs(c1 - c2) < w * 1.6;
      const sameDir = s1 === s2;
      const status = overlapping
        ? (sameDir ? 'Yapıcı Girişim (Güçlenme Anı)' : 'Yıkıcı Girişim (Sönümleme Anı)')
        : 'Karşılıklı İlerleyen Atmalar';
      lab.queueLabel(status, 0, 2.75, { color: overlapping ? (sameDir ? PALETTE.emerald : PALETTE.amber) : PALETTE.cyan });
      ctx.restore();
    },
    measure(st) {
      const speed = 2.6;
      const startOffset = 2.35;
      const cycleT = (2 * startOffset + 2.4) / speed;
      const tMod = st.t % cycleT;
      const s1 = st.dir1 === 'up' ? 1 : -1;
      const s2 = st.dir2 === 'up' ? 1 : -1;
      const a1 = s1 * st.amp1;
      const a2 = s2 * st.amp2;
      const w = Math.max(0.35, st.width);

      const yMidAt = (t) => {
        const c1 = -startOffset + speed * t;
        const c2 = startOffset - speed * t;
        return a1 * Math.exp(-Math.pow(c1 / w, 2)) + a2 * Math.exp(-Math.pow(c2 / w, 2));
      };
      const yNow = yMidAt(tMod);
      const peakOverlap = a1 + a2;
      const yBound = Math.max(2.2, Math.ceil((st.amp1 + st.amp2) * 1.15));

      return {
        metrics: [
          { label: 'Orta Nokta Uzanımı', value: fmt(yNow, 2), unit: 'm' },
          { label: 'Çakışma Tepe Değeri', value: fmt(peakOverlap, 2), unit: 'm' },
          { label: 'Girişim Türü', value: s1 === s2 ? 'Yapıcı' : 'Yıkıcı', unit: '' },
          { label: 'Atma Sürati', value: fmt(speed, 1), unit: 'm/s' }
        ],
        headers: ['Zaman (s)', '1. Genlik (m)', '2. Genlik (m)', 'Orta Uzanım (m)', 'Girişim'],
        row: [fmt(tMod, 2), fmt(a1, 1), fmt(a2, 1), fmt(yNow, 2), s1 === s2 ? 'Yapıcı' : 'Yıkıcı'],
        plot: {
          title: 'Orta Nokta Uzanımı – Zaman Grafiği',
          xLabel: 'Zaman (s)',
          yLabel: 'Orta Nokta Uzanımı (m)',
          xMin: 0,
          xMax: Number(cycleT.toFixed(2)),
          yMin: -yBound,
          yMax: yBound,
          color: PALETTE.emerald,
          curveFn: yMidAt,
          point: { x: tMod, y: yNow }
        }
      };
    }
  },

  /* =========================================================================
   * 6. FİZ.10.4.6-ses — Ses Dalgaları: Yükseklik, Şiddet, Tını ve Rezonans
   * ========================================================================= */
  {
    code: 'FİZ.10.4.6-ses',
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    title: 'Ses Dalgaları: Yükseklik, Şiddet, Tını ve Diyapazon Rezonansı',
    relatedCodes: ['FİZ.10.4.6', 'FİZ.10.4.1', 'FİZ.10.4.4-ortam'],
    skill: 'FBAB2 • Dalga Özelliklerini Ayırt Etme',
    outcome: 'Sesin yüksekliğini frekansla, şiddetini genlikle, tınısını ise kaynağa özgü dalga biçimiyle ilişkilendirir; iki diyapazon arasındaki rezonans olayının frekans eşleşmesine bağlılığını analiz eder.',
    context: 'Farklı müzik aletlerinin osiloskop dalga biçimlerinin karşılaştırılması ve iki diyapazon arasında rezonans deneyi.',
    steps: [
      'Tahmin Et: Aynı notayı çalan flüt ve kemanın sesi neden farklı duyulur? İki diyapazon arasında güçlü enerji aktarımı ne zaman gerçekleşir?',
      'Gözle: Tını modunda ses kaynağı, frekans ve genliği değiştirip osiloskop eğrisini izle; rezonans modunda 2. diyapazon frekansını 1. ile eşleştir.',
      'Açıkla: Sesin yüksekliği, şiddeti ve tınısı arasındaki farkları ile diyapazon rezonansının gerçekleşme koşulunu açıkla.'
    ],
    misconception: 'Sesin yüksekliği (incelik-kalınlık) ile sesin şiddeti (gürlük) sıkça birbirine karıştırılır. Yükseklik yalnızca frekansa, şiddet ise dalganın genliğine bağlıdır.',
    boundary: 'Ses havada sabit süratle yayılır; ortam sıcaklığı 20 °C kabul edilir ve duvar yansımaları ihmal edilir.',
    legend: [
      { color: PALETTE.cyan, label: 'Ses Basınç Dalgaları' },
      { color: PALETTE.emerald, label: 'Osiloskop Dalga Biçimi' },
      { color: PALETTE.amber, label: 'Rezonans Tepkisi' }
    ],
    controls: [
      {
        id: 'expMode',
        label: 'Deney Modu',
        type: 'select',
        default: 'timbre',
        options: [
          { value: 'timbre', label: 'Osiloskop ve Tını' },
          { value: 'resonance', label: 'Diyapazon Rezonansı' }
        ]
      },
      {
        id: 'instrument',
        label: 'Ses Kaynağı (Tını)',
        visibleWhen: (st) => (st.expMode || 'timbre') === 'timbre',
        type: 'select',
        default: 'violin',
        options: [
          { value: 'fork', label: 'Diyapazon (Saf Ses)' },
          { value: 'flute', label: 'Flüt' },
          { value: 'violin', label: 'Keman' }
        ]
      },
      { id: 'freq1', label: 'Kaynak Frekansı', min: 220, max: 660, step: 10, default: 440, unit: 'Hz' },
      { id: 'amp', label: 'Ses Şiddeti (Genlik)', min: 0.20, max: 1.00, step: 0.05, default: 0.75, unit: '' },
      { id: 'freq2', label: '2. Diyapazon Frekansı', visibleWhen: (st) => st.expMode === 'resonance', min: 220, max: 660, step: 10, default: 440, unit: 'Hz' }
    ],
    presets: [
      { label: 'Diyapazon (Saf La)', values: { expMode: 'timbre', instrument: 'fork', freq1: 440, amp: 0.70, freq2: 440 } },
      { label: 'Keman Tınısı', values: { expMode: 'timbre', instrument: 'violin', freq1: 440, amp: 0.75, freq2: 440 } },
      { label: 'Tam Rezonans', values: { expMode: 'resonance', instrument: 'fork', freq1: 440, amp: 0.80, freq2: 440 } },
      { label: 'Uyumsuz Frekans (Rezonans Yok)', values: { expMode: 'resonance', instrument: 'fork', freq1: 440, amp: 0.80, freq2: 560 } }
    ],
    probe: {
      question: 'Aynı notayı aynı gürlükte çalan bir flüt ile bir kemanın sesini gözlerimiz kapalıyken ayırt edebilmemizi sağlayan ses özelliği hangisidir?',
      options: [
        'Sesin yüksekliği',
        'Sesin şiddeti',
        'Sesin tınısı',
        'Sesin yayılma sürati'
      ],
      correct: 2,
      explanation: 'Aynı frekans ve genlikteki sesler, kaynağına özgü üst ton bileşenleri nedeniyle farklı dalga biçimlerine sahiptir; bu ayırt edici özelliğe tını denir.'
    },
    init(st) {
      st.t = 0;
    },
    onControlChange() {},
    update(st, dt) {
      st.t += dt;
    },
    render2D(lab, st) {
      lab.setView(0, 0, 11.6, '', 6.5);
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const Q = 18;
      const detune = (st.freq1 - st.freq2) / (st.freq2 / Q);
      const resGain = 1 / Math.sqrt(1 + detune * detune);

      ctx.save();
      if (st.expMode === 'timbre') {
        const prof = TIMBRE_PROFILES[st.instrument] || TIMBRE_PROFILES.violin;

        // Top acoustic propagation chamber frame (strictly clips bands, particles & wavefront arcs)
        const chRect = lab.drawScienceFrame(-5.2, 2.38, 5.3, 0.56, { deep: true, accent: prof.color, radius: 12 });
        const pSrc = lab.toScreen(-4.15, 1.50);
        const pMic = lab.toScreen(4.15, 1.50);
        const waveLeft = pSrc.x + 28;
        const waveRight = pMic.x - 26;
        const waveSpan = Math.max(24, waveRight - waveLeft);
        const kWave = (2 * Math.PI * (st.freq1 / 220)) / Math.max(60, waveSpan * 0.55);
        const omegaT = st.t * 9.5;
        const vib = evalTimbreWave(st.instrument, -omegaT) * st.amp * 5.2;

        const nCols = 34;
        const nRows = 7;
        const bandH = clamp(Math.min(lab.scale * 1.06, chRect.h - 32), 26, 66);

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(chRect.x + 1.5, chRect.y + 1.5, Math.max(2, chRect.w - 3), Math.max(2, chRect.h - 3), 10.5);
        ctx.clip();
        // Shaded longitudinal pressure bands + oscillating air molecules aligned strictly in phase
        for (let b = 0; b < 44; b++) {
          const u = b / 44;
          const bx = waveLeft + u * waveSpan;
          const phase = kWave * (bx - waveLeft) - omegaT;
          const dens = -Math.sin(phase) * st.amp;
          if (dens > 0.05) {
            const atten = 1 - u * 0.42;
            ctx.fillStyle = lab._withAlpha(prof.color, clamp(dens * atten * (dark ? 0.14 : 0.10), 0, 0.18));
            ctx.fillRect(bx, pSrc.y - bandH * 0.54, waveSpan / 44 + 1, bandH * 1.08);
          }
        }
        const dispAmp = clamp(st.amp * (waveSpan / nCols) * 0.56, 0.5, 9.5);
        for (let c = 0; c < nCols; c++) {
          const u = (c + 0.5) / nCols;
          const xEq = waveLeft + u * waveSpan;
          const atten = 1 - u * 0.35;
          const ph = kWave * (xEq - waveLeft) - omegaT;
          const dx = evalTimbreWave(st.instrument, ph) * dispAmp * atten;
          const comp = clamp(0.5 - 0.5 * Math.sin(ph) * st.amp, 0.15, 1);
          ctx.fillStyle = dark
            ? `rgba(186, 230, 253, ${(0.18 + comp * 0.44).toFixed(2)})`
            : `rgba(15, 31, 35, ${(0.13 + comp * 0.36).toFixed(2)})`;
          for (let r = 0; r < nRows; r++) {
            const yFrac = (r + 0.5) / nRows - 0.5;
            const jitterY = Math.sin(c * 2.7 + r * 4.1) * 2.1;
            ctx.beginPath();
            ctx.arc(xEq + dx, pSrc.y + yFrac * bandH + jitterY, 1.12 + comp * 0.48, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // Subtle travelling wavefront crest arcs confined inside propagation band
        const ringSpacing = clamp((2 * Math.PI) / Math.max(0.01, kWave), 28, 120);
        const shift = ((omegaT / (2 * Math.PI)) * ringSpacing) % ringSpacing;
        ctx.save();
        ctx.beginPath();
        ctx.rect(waveLeft - 2, pSrc.y - bandH * 0.56, waveSpan + 4, bandH * 1.12);
        ctx.clip();
        for (let r = shift; r < waveSpan; r += ringSpacing) {
          const alpha = clamp((1 - r / waveSpan) * (0.16 + 0.34 * st.amp), 0.04, 0.50);
          ctx.strokeStyle = lab._withAlpha(prof.color, alpha);
          ctx.lineWidth = 1.3 + st.amp * 0.9;
          ctx.beginPath();
          ctx.arc(pSrc.x + 12, pSrc.y, Math.max(8, r + 18), -0.45, 0.45);
          ctx.stroke();
        }
        ctx.restore();
        ctx.restore();

        // Studio acoustic driver cabinet + flexing speaker diaphragm + dust cap
        const cabGrad = ctx.createLinearGradient(pSrc.x - 30, pSrc.y - 30, pSrc.x + 12, pSrc.y + 30);
        cabGrad.addColorStop(0, '#475569');
        cabGrad.addColorStop(0.5, '#1e293b');
        cabGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = cabGrad;
        ctx.strokeStyle = dark ? '#64748b' : '#475569';
        ctx.lineWidth = 1.25;
        drawRoundedRect(ctx, pSrc.x - 30, pSrc.y - 29, 34, 58, 6);
        ctx.fill();
        ctx.stroke();
        // Voice-coil diaphragm cone flexing horizontally with live timbre wave
        const coneGrad = ctx.createLinearGradient(pSrc.x + 2, pSrc.y - 26, pSrc.x + 2, pSrc.y + 26);
        coneGrad.addColorStop(0, '#94a3b8');
        coneGrad.addColorStop(0.45, '#334155');
        coneGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(pSrc.x + 2, pSrc.y - 12);
        ctx.lineTo(pSrc.x + 17 + vib * 0.55, pSrc.y - 26);
        ctx.lineTo(pSrc.x + 17 + vib * 0.55, pSrc.y + 26);
        ctx.lineTo(pSrc.x + 2, pSrc.y + 12);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // Glowing dust cap dome
        ctx.fillStyle = prof.color;
        ctx.beginPath();
        ctx.ellipse(pSrc.x + 14 + vib * 0.8, pSrc.y, 4.5, 9.5, 0, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.fill();
        // Tiny power LED on speaker body
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(pSrc.x - 19, pSrc.y - 18, 2.4, 0, Math.PI * 2);
        ctx.fill();
        const subLblY = Math.min(pSrc.y + 39, chRect.y + chRect.h - 7);
        ctx.fillStyle = dark ? '#94a3b8' : '#475569';
        ctx.font = '700 8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('KAYNAK', pSrc.x - 13, subLblY);

        // Studio condenser microphone with metallic body, brass ring & wire-mesh grille
        const micGrad = ctx.createLinearGradient(0, pMic.y - 12, 0, pMic.y + 12);
        micGrad.addColorStop(0, '#94a3b8');
        micGrad.addColorStop(0.45, '#334155');
        micGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = micGrad;
        drawRoundedRect(ctx, pMic.x - 6, pMic.y - 11, 34, 22, 6);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // Slim muted-brass collar ring
        ctx.fillStyle = '#a16207';
        ctx.fillRect(pMic.x - 9, pMic.y - 11, 3, 22);
        // Rounded acoustic mesh capsule
        const meshGrad = ctx.createRadialGradient(pMic.x - 16, pMic.y - 4, 1, pMic.x - 12, pMic.y, 13);
        meshGrad.addColorStop(0, '#e2e8f0');
        meshGrad.addColorStop(0.55, '#64748b');
        meshGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = meshGrad;
        ctx.beginPath();
        ctx.arc(pMic.x - 10, pMic.y, 11, Math.PI * 0.5, Math.PI * 1.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.lineWidth = 0.8;
        for (let gy = -6; gy <= 6; gy += 4) {
          ctx.beginPath();
          ctx.moveTo(pMic.x - 19, pMic.y + gy);
          ctx.lineTo(pMic.x - 10, pMic.y + gy);
          ctx.stroke();
        }
        // Coaxial lead curving downward from microphone to oscilloscope
        ctx.strokeStyle = dark ? '#475569' : '#64748b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pMic.x + 28, pMic.y);
        ctx.quadraticCurveTo(pMic.x + 40, pMic.y, pMic.x + 40, pMic.y + 34);
        ctx.stroke();
        ctx.fillStyle = dark ? '#94a3b8' : '#475569';
        ctx.font = '700 8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('MİKROFON', pMic.x + 6, Math.min(pMic.y + 39, chRect.y + chRect.h - 7));

        // Signal pressure annotations (Sıkışma / Seyrelme)
        ctx.fillStyle = dark ? '#94a3b8' : '#4c6268';
        ctx.font = '600 8.5px "Outfit", system-ui, sans-serif';
        ctx.fillText('Boyuna basınç dalgası (sıkışma ve seyrelme bölgeleri)', (waveLeft + waveRight) * 0.5, chRect.y + chRect.h - 7);

        // Bottom left: Recessed anodized CRT/digital oscilloscope housing with dual-pass glowing trace
        const pOscTL = lab.toScreen(-5.2, 0.25);
        const pOscBR = lab.toScreen(2.65, -2.85);
        const ow = Math.max(40, pOscBR.x - pOscTL.x);
        const oh = Math.max(40, pOscBR.y - pOscTL.y);
        const bezGrad = ctx.createLinearGradient(pOscTL.x, pOscTL.y, pOscTL.x, pOscBR.y);
        bezGrad.addColorStop(0, '#334155');
        bezGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = bezGrad;
        drawRoundedRect(ctx, pOscTL.x - 5, pOscTL.y - 5, ow + 10, oh + 10, 13);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        const scrGrad = ctx.createRadialGradient(pOscTL.x + ow * 0.5, pOscTL.y + oh * 0.5, 10, pOscTL.x + ow * 0.5, pOscTL.y + oh * 0.5, ow * 0.65);
        scrGrad.addColorStop(0, '#091926');
        scrGrad.addColorStop(1, '#02060d');
        ctx.fillStyle = scrGrad;
        drawRoundedRect(ctx, pOscTL.x, pOscTL.y, ow, oh, 8);
        ctx.fill();

        // Scope graticule (minor + brighter center crosshairs)
        const midY = pOscTL.y + oh * 0.5;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.13)';
        ctx.lineWidth = 0.9;
        for (let i = 1; i < 10; i++) {
          const gx = pOscTL.x + (ow * i) / 10;
          ctx.beginPath(); ctx.moveTo(gx, pOscTL.y + 4); ctx.lineTo(gx, pOscBR.y - 4); ctx.stroke();
        }
        for (let j = 1; j < 6; j++) {
          const gy = pOscTL.y + (oh * j) / 6;
          ctx.beginPath(); ctx.moveTo(pOscTL.x + 4, gy); ctx.lineTo(pOscBR.x - 4, gy); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.30)';
        ctx.beginPath(); ctx.moveTo(pOscTL.x + 4, midY); ctx.lineTo(pOscBR.x - 4, midY); ctx.stroke();

        // Live glowing phosphor waveform (outer bloom + core + white-hot spine)
        const maxPixAmp = oh * 0.37 * st.amp;
        const timeWindow = 0.009;
        const pts = 180;
        const traceWave = () => {
          ctx.beginPath();
          for (let i = 0; i <= pts; i++) {
            const frac = i / pts;
            const xPix = pOscTL.x + 8 + frac * (ow - 16);
            const phase = 2 * Math.PI * st.freq1 * (frac * timeWindow - st.t * 0.008);
            const yPix = midY - evalTimbreWave(st.instrument, phase) * maxPixAmp;
            if (i === 0) ctx.moveTo(xPix, yPix);
            else ctx.lineTo(xPix, yPix);
          }
        };
        ctx.strokeStyle = lab._withAlpha(prof.color, 0.28);
        ctx.lineWidth = 7.5;
        traceWave(); ctx.stroke();
        ctx.strokeStyle = prof.color;
        ctx.lineWidth = 2.6;
        traceWave(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 0.9;
        traceWave(); ctx.stroke();

        // Oscilloscope HUD strip (CH1 trigger status)
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(pOscTL.x + 13, pOscTL.y + 13, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`CH1 · OSİLOSKOP   ${fmt(st.freq1, 0)} Hz · 0.9 ms/div`, pOscTL.x + 21, pOscTL.y + 13);

        // Bottom right: FFT harmonic spectrum analyzer with vertical gradients & peak caps
        const pSpecTL = lab.toScreen(3.0, 0.25);
        const pSpecBR = lab.toScreen(5.3, -2.85);
        const sw = Math.max(40, pSpecBR.x - pSpecTL.x);
        const sh = Math.max(40, pSpecBR.y - pSpecTL.y);
        lab.drawScienceFrame(3.0, 0.25, 5.3, -2.85, { accent: prof.color, accentBar: true, radius: 10 });
        if (Array.isArray(lab._obstacles)) {
          lab._obstacles.push({ x: pSpecTL.x, y: pSpecTL.y, w: sw, h: sh });
        }

        ctx.font = '700 10px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(`Harmonikler (${prof.name})`, pSpecTL.x + 10, pSpecTL.y + 10);

        const hs = prof.harmonics;
        const barAreaW = Math.max(20, sw - 22);
        const slotW = barAreaW / Math.max(hs.length, 4);
        const barW = Math.max(5, Math.min(20, slotW - 5));
        const baseSpecY = pSpecBR.y - 24;
        const maxSpecH = Math.max(16, sh - 58);
        ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(71, 85, 105, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(pSpecTL.x + 10, baseSpecY); ctx.lineTo(pSpecBR.x - 10, baseSpecY); ctx.stroke();

        hs.forEach((hVal, idx) => {
          const bx = pSpecTL.x + 11 + idx * slotW + (slotW - barW) * 0.5;
          const bh = Math.max(2, hVal * maxSpecH);
          const bg = ctx.createLinearGradient(0, baseSpecY - bh, 0, baseSpecY);
          bg.addColorStop(0, lab._shadeColor(prof.color, 32));
          bg.addColorStop(1, lab._withAlpha(prof.color, 0.42));
          ctx.fillStyle = bg;
          drawRoundedRect(ctx, bx, baseSpecY - bh, barW, bh, 3);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(bx + 1, baseSpecY - bh, Math.max(2, barW - 2), 2);
          ctx.font = '600 8.5px "JetBrains Mono", monospace';
          ctx.fillStyle = dark ? '#94a3b8' : '#475569';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(`f${idx + 1}`, bx + barW * 0.5, baseSpecY + 5);
        });

        lab.queueLabel(
          `${prof.name} · Frekans: ${fmt(st.freq1, 0)} Hz · Dalga Boyu: ${fmt(C_SOUND / st.freq1, 2)} m`,
          0,
          2.76,
          { color: prof.color, bold: true }
        );
      } else {
        // Resonance mode: Helmholtz wooden boxes, metallic machined tuning forks with vibration blur, vibrating air molecules, retort stand & coupling bar
        const benchY = -1.85;
        lab.drawLabBench(benchY, -5.4, 5.4, { thickness: 0.36 });

        const drawTuningFork = (wx, freq, vibAmp, color, title) => {
          const pBench = lab.toScreen(wx, benchY);
          const boxW = 92;
          const boxH = 38;
          const boxY = pBench.y - boxH - 3;

          // Rubber acoustic isolation feet
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(pBench.x - boxW * 0.42, pBench.y - 4, 12, 4);
          ctx.fillRect(pBench.x + boxW * 0.42 - 12, pBench.y - 4, 12, 4);

          // Wooden Helmholtz resonance box with grain lines & recessed bevel
          const woodGrad = ctx.createLinearGradient(pBench.x - boxW * 0.5, boxY, pBench.x - boxW * 0.5, boxY + boxH);
          woodGrad.addColorStop(0, dark ? '#b45309' : '#f59e0b');
          woodGrad.addColorStop(0.35, dark ? '#92400e' : '#d97706');
          woodGrad.addColorStop(1, dark ? '#451a03' : '#92400e');
          ctx.fillStyle = woodGrad;
          ctx.strokeStyle = dark ? '#fbbf24' : '#78350f';
          ctx.lineWidth = 1.6;
          drawRoundedRect(ctx, pBench.x - boxW * 0.5, boxY, boxW, boxH, 4);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 237, 213, 0.16)';
          ctx.lineWidth = 1;
          for (let g = 6; g < boxH - 4; g += 7) {
            ctx.beginPath(); ctx.moveTo(pBench.x - boxW * 0.47, boxY + g); ctx.lineTo(pBench.x + boxW * 0.47, boxY + g); ctx.stroke();
          }

          // Deep shaded rectangular acoustic aperture
          const cavGrad = ctx.createLinearGradient(0, boxY + 8, 0, boxY + 29);
          cavGrad.addColorStop(0, '#0c0a09');
          cavGrad.addColorStop(1, dark ? '#292524' : '#451a03');
          ctx.fillStyle = cavGrad;
          ctx.fillRect(pBench.x - 28, boxY + 8, 56, 21);
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
          ctx.strokeRect(pBench.x - 28, boxY + 8, 56, 21);

          // Brass mounting ferrule collar
          ctx.fillStyle = '#d97706';
          drawRoundedRect(ctx, pBench.x - 8, boxY - 6, 16, 6, 2);
          ctx.fill();

          const tineH = clamp(104 * (440 / clamp(freq, 260, 720)) ** 0.35, 82, 118);
          const vibOff = Math.sin(st.t * 36) * vibAmp * 8;
          const strokeFork = (offset, width, strokeCol) => {
            ctx.strokeStyle = strokeCol;
            ctx.lineWidth = width;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(pBench.x - 17 - offset, boxY - tineH);
            ctx.quadraticCurveTo(pBench.x - 17, boxY - 27, pBench.x, boxY - 25);
            ctx.quadraticCurveTo(pBench.x + 17, boxY - 27, pBench.x + 17 + offset, boxY - tineH);
            ctx.stroke();
          };

          // Clean hairline vibration tick arcs flanking outer upper tine tips
          if (vibAmp > 0.08) {
            const tipY = boxY - tineH + 14;
            const nTicks = vibAmp > 0.45 ? 2 : 1;
            ctx.save();
            ctx.lineCap = 'round';
            for (let ti = 1; ti <= nTicks; ti++) {
              const alpha = clamp(vibAmp * (ti === 1 ? 0.65 : 0.34), 0.10, 0.68);
              const radTick = 9 + ti * 6 + vibAmp * 2.5;
              ctx.strokeStyle = lab._withAlpha(color, alpha);
              ctx.lineWidth = ti === 1 ? 1.5 : 1.1;
              ctx.beginPath();
              ctx.arc(pBench.x - 16, tipY, radTick, Math.PI * 0.78, Math.PI * 1.22);
              ctx.stroke();
              ctx.beginPath();
              ctx.arc(pBench.x + 16, tipY, radTick, -Math.PI * 0.22, Math.PI * 0.22);
              ctx.stroke();
            }
            ctx.restore();
          }

          // Stem & satin-machined metallic U-tines
          const stemGrad = ctx.createLinearGradient(pBench.x - 24, 0, pBench.x + 24, 0);
          stemGrad.addColorStop(0, lab._shadeColor(color, -26));
          stemGrad.addColorStop(0.35, lab._shadeColor(color, 32));
          stemGrad.addColorStop(0.65, color);
          stemGrad.addColorStop(1, lab._shadeColor(color, -32));
          ctx.strokeStyle = stemGrad;
          ctx.lineWidth = 6.5;
          ctx.beginPath();
          ctx.moveTo(pBench.x, boxY - 4);
          ctx.lineTo(pBench.x, boxY - 26);
          ctx.stroke();
          strokeFork(vibOff, 6.2, stemGrad);
          strokeFork(vibOff - 0.6, 1.5, 'rgba(255, 255, 255, 0.52)');

          lab.queueLabel(`${title} (${fmt(freq, 0)} Hz)`, wx, benchY - 0.70, { color });
        };

        // Travelling compression arcs + oscillating air-particle coupling band between forks
        const pF1 = lab.toScreen(-2.6, 0.15);
        const pF2 = lab.toScreen(2.6, 0.15);
        const span = Math.max(24, pF2.x - pF1.x - 42);
        const ringStep = clamp(38 * (440 / st.freq1), 22, 62);
        const shift = (st.t * 105) % ringStep;
        for (let c = 0; c < 18; c++) {
          const u = (c + 0.5) / 18;
          const bx = pF1.x + 22 + u * span;
          const ph = (2 * Math.PI * (bx - pF1.x)) / ringStep - (2 * Math.PI * shift) / ringStep;
          const dx = Math.cos(ph) * st.amp * 5.2;
          ctx.fillStyle = dark ? 'rgba(103, 232, 249, 0.36)' : 'rgba(2, 132, 199, 0.34)';
          for (let r = -2; r <= 2; r++) {
            ctx.beginPath();
            ctx.arc(bx + dx, pF1.y + r * 14, 1.7, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        for (let r = 24 + shift; r < span + 10; r += ringStep) {
          const alpha = clamp((1 - r / (span + 10)) * (0.25 + 0.65 * st.amp), 0.05, 0.85);
          ctx.strokeStyle = `rgba(6, 182, 212, ${alpha})`;
          ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.arc(pF1.x + 16, pF1.y, r, -0.48, 0.48);
          ctx.stroke();
        }

        drawTuningFork(-2.6, st.freq1, st.amp, PALETTE.cyan, '1. Diyapazon');
        drawTuningFork(2.6, st.freq2, st.amp * resGain, resGain > 0.7 ? PALETTE.amber : PALETTE.slate, '2. Diyapazon');

        // Retort stand holding the shaded ping-pong ball next to Fork 2's right tine
        const pBench2 = lab.toScreen(2.6, benchY);
        const tineH2 = clamp(104 * (440 / clamp(st.freq2, 260, 720)) ** 0.35, 82, 118);
        const tineTipX = pBench2.x + 17;
        const tineTipY = pBench2.y - 41 - tineH2 + 12;
        const stringLen = 68;
        const pivotYWorld = lab.toWorld ? lab.toWorld(0, tineTipY - stringLen).y : (benchY + (pBench2.y - (tineTipY - stringLen)) / lab.scale);
        const pivotXWorld = lab.toWorld ? lab.toWorld(tineTipX + 9.5, 0).x : (2.6 + 26.5 / lab.scale);
        lab.drawRetortStand(4.45, benchY, Math.max(2.2, pivotYWorld - benchY + 0.25), {
          footWidth: 1.25, footOffset: -0.18,
          clamps: [{ y: pivotYWorld, toX: pivotXWorld - 0.08 }]
        });

        const pPivot = lab.toScreen(pivotXWorld, pivotYWorld);
        const swingWave = Math.abs(Math.sin(st.t * 17));
        const kickAngle = resGain * st.amp * (0.35 + 0.32 * swingWave);
        const ballX = pPivot.x + Math.sin(kickAngle) * stringLen;
        const ballY = pPivot.y + Math.cos(kickAngle) * stringLen;
        ctx.strokeStyle = dark ? '#e2e8f0' : '#475569';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(pPivot.x, pPivot.y); ctx.lineTo(ballX, ballY); ctx.stroke();

        // Impact ripple rings when ball strikes vibrating tine during resonance
        if (resGain > 0.35 && swingWave < 0.22) {
          ctx.strokeStyle = lab._withAlpha(PALETTE.amber, 0.72);
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(tineTipX + 2, tineTipY, 7 + swingWave * 38, -0.9, 0.9); ctx.stroke();
        }
        lab.drawParticleSphere(ballX, ballY, 9, '#f59e0b', {
          screenCoords: true, glow: resGain > 0.7, glowAlpha: 0.34, ringColor: dark ? '#fef3c7' : '#92400e'
        });

        // Inline visual resonance coupling gauge bar near top
        const pct = Math.round(resGain * 100);
        const meterCol = pct >= 85 ? PALETTE.emerald : (pct >= 35 ? PALETTE.amber : PALETTE.red);
        const pML = lab.toScreen(-2.2, 2.02);
        const pMR = lab.toScreen(2.2, 2.02);
        const mw = Math.max(40, pMR.x - pML.x);
        ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(226, 232, 240, 0.9)';
        ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.32)' : 'rgba(100, 116, 139, 0.35)';
        ctx.lineWidth = 1.2;
        drawRoundedRect(ctx, pML.x, pML.y - 6, mw, 12, 6);
        ctx.fill();
        ctx.stroke();
        const fillW = Math.max(4, (mw - 4) * resGain);
        const mg = ctx.createLinearGradient(pML.x, 0, pML.x + fillW, 0);
        mg.addColorStop(0, lab._shadeColor(meterCol, -18));
        mg.addColorStop(1, lab._shadeColor(meterCol, 28));
        ctx.fillStyle = mg;
        drawRoundedRect(ctx, pML.x + 2, pML.y - 4, fillW, 8, 4);
        ctx.fill();

        const statusMsg = pct >= 85
          ? `Güçlü Rezonans! Enerji Aktarımı: %${pct}`
          : pct >= 35
            ? `Zayıf Rezonans · Enerji Aktarımı: %${pct}`
            : `Frekanslar Uyumsuz · Rezonans Tepkisi: %${pct}`;
        lab.queueLabel(statusMsg, 0, 2.58, { color: meterCol, bold: true });
      }
      ctx.restore();
    },
    measure(st) {
      const Q = 18;
      const detune = (st.freq1 - st.freq2) / (st.freq2 / Q);
      const resGain = 1 / Math.sqrt(1 + detune * detune);
      const wavelength = C_SOUND / st.freq1;
      const soundDb = 80 + 20 * Math.log10(Math.max(0.05, st.amp));
      const prof = TIMBRE_PROFILES[st.instrument] || TIMBRE_PROFILES.violin;

      if (st.expMode === 'resonance') {
        return {
          metrics: [
            { label: '1. Diyapazon', value: fmt(st.freq1, 0), unit: 'Hz' },
            { label: '2. Diyapazon', value: fmt(st.freq2, 0), unit: 'Hz' },
            { label: 'Rezonans Tepkisi', value: fmt(resGain * 100, 0), unit: '%' },
            { label: 'Dalga Boyu', value: fmt(wavelength, 2), unit: 'm' }
          ],
          headers: ['1. Frekans (Hz)', '2. Frekans (Hz)', 'Rezonans (%)', 'Dalga Boyu (m)'],
          row: [fmt(st.freq1, 0), fmt(st.freq2, 0), fmt(resGain * 100, 1), fmt(wavelength, 2)],
          plot: {
            title: 'Rezonans Tepkisi – Kaynak Frekansı Grafiği',
            xLabel: 'Kaynak Frekansı (Hz)',
            yLabel: '2. Diyapazon Tepkisi (%)',
            xMin: 220,
            xMax: 660,
            yMin: 0,
            yMax: 110,
            color: PALETTE.amber,
            curveFn: (f) => 100 / Math.sqrt(1 + Math.pow((f - st.freq2) / (st.freq2 / Q), 2)),
            point: { x: st.freq1, y: resGain * 100 }
          }
        };
      }

      const tSampleMs = (st.t * 1000) % 10;
      const ySample = st.amp * evalTimbreWave(st.instrument, 2 * Math.PI * st.freq1 * (tSampleMs / 1000));
      return {
        metrics: [
          { label: 'Kaynak Tınısı', value: prof.name, unit: '' },
          { label: 'Frekans (Yükseklik)', value: fmt(st.freq1, 0), unit: 'Hz' },
          { label: 'Ses Düzeyi', value: fmt(soundDb, 0), unit: 'dB' },
          { label: 'Dalga Boyu', value: fmt(wavelength, 2), unit: 'm' }
        ],
        headers: ['Kaynak', 'Frekans (Hz)', 'Genlik', 'Ses Düzeyi (dB)', 'Dalga Boyu (m)'],
        row: [prof.name, fmt(st.freq1, 0), fmt(st.amp, 2), fmt(soundDb, 0), fmt(wavelength, 2)],
        plot: {
          title: 'Osiloskop Dalga Biçimi (Basınç – Zaman)',
          xLabel: 'Zaman (ms)',
          yLabel: 'Bağıl Genlik',
          xMin: 0,
          xMax: 10,
          yMin: -1.2,
          yMax: 1.2,
          color: prof.color,
          curveFn: (ms) => st.amp * evalTimbreWave(st.instrument, 2 * Math.PI * st.freq1 * (ms / 1000)),
          point: { x: tSampleMs, y: ySample }
        }
      };
    }
  }
];
