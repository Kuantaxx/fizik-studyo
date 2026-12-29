import * as studioArt from '../studio_illustration.js';
/**
 * TYMM 10. Sınıf Fizik — 1. Tema: Kuvvet ve Hareket (Kinematik)
 * Simülasyonlar: FİZ.10.1.1, FİZ.10.1.2, FİZ.11.1.1, FİZ.11.1.3
 */
import { CONST, clamp, fmt, constantAcceleration } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';
import { addBench, addContactAO, addInstrumentDisplay, customMat, orientCylinderSegment, pbrMat } from '../../core/rigs3d_helpers.js';

function niceTrackTick(worldSpan, pixelSpan) {
  const count = Math.max(3, Math.min(10, Math.floor(pixelSpan / 48)));
  const raw = worldSpan / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].find(value => value * magnitude >= raw) * magnitude;
}

function drawTrackReading(lab, x, y, radius, value, limit, label, unit, color, signed) {
  if (radius * lab.scale < 25) {
    lab.queueLabel(`${label} = ${fmt(value, 1)} ${unit}`, x, y, { color });
    return;
  }
  lab.drawAnalogGauge(x, y, radius, value, limit, label, unit, color, signed);
}

function drawTimingStraight(lab, left, right, y, depth, stripe) {
  const { ctx } = lab;
  const p = lab.toScreen(left, y);
  const end = lab.toScreen(right, y - depth);
  const w = end.x - p.x;
  const h = end.y - p.y;
  if (w <= 0 || h <= 0) return;
  ctx.save();
  // Dual soft contact shadow beneath straightaway
  ctx.fillStyle = lab.isDark ? 'rgba(2, 6, 23, 0.34)' : 'rgba(15, 23, 42, 0.10)';
  ctx.fillRect(p.x + 2, end.y, w, 5);
  ctx.fillStyle = lab.isDark ? 'rgba(2, 6, 23, 0.22)' : 'rgba(15, 23, 42, 0.06)';
  ctx.fillRect(p.x + 4, end.y + 4, w - 4, 4);

  const asphalt = ctx.createLinearGradient(0, p.y, 0, end.y);
  asphalt.addColorStop(0, '#4d5d63');
  asphalt.addColorStop(0.14, '#293b3f');
  asphalt.addColorStop(0.76, '#1c282d');
  asphalt.addColorStop(1, '#0f191e');
  ctx.fillStyle = asphalt;
  ctx.fillRect(p.x, p.y, w, h);

  // Specular top edge & subtle lower shoulder
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(p.x, p.y, w, 1);
  ctx.fillStyle = stripe;
  ctx.fillRect(p.x, p.y + 1, w, 1.2);
  ctx.globalAlpha = 0.65;
  ctx.fillRect(p.x, end.y - 1.2, w, 1.2);
  ctx.globalAlpha = 1;

  // Crisp dashed center lane marking
  if (h >= 10) {
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.28)';
    ctx.lineWidth = Math.max(1, h * 0.08);
    ctx.setLineDash([10, 12]);
    ctx.beginPath();
    ctx.moveTo(p.x + 26, p.y + h * 0.5);
    ctx.lineTo(end.x - 26, p.y + h * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Start / finish checkered gates
  const flag = Math.min(4.2, h / 4);
  for (const x of [p.x + 9, end.x - 9 - 3 * flag]) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.28)';
    ctx.fillRect(x - 1, p.y, 3 * flag + 2, h);
    for (let col = 0; col < 3; col++) {
      for (let row = 0; row < 4; row++) {
        ctx.fillStyle = (col + row) % 2 ? '#192428' : '#f8fafc';
        ctx.fillRect(x + col * flag, p.y + row * flag, flag, flag);
      }
    }
  }
  ctx.restore();
}

function drawDynamicsRail(lab, left, right, deck, depth) {
  const { ctx } = lab;
  const p = lab.toScreen(left, deck);
  const end = lab.toScreen(right, deck - depth);
  const w = end.x - p.x;
  const h = end.y - p.y;
  if (w <= 0 || h <= 0) return;
  ctx.save();
  // Soft studio contact shadow beneath rail extrusion
  ctx.fillStyle = lab.isDark ? 'rgba(2, 6, 23, 0.36)' : 'rgba(15, 23, 42, 0.11)';
  ctx.fillRect(p.x + 2, end.y, w - 4, 4.5);
  ctx.fillStyle = lab.isDark ? 'rgba(2, 6, 23, 0.20)' : 'rgba(15, 23, 42, 0.06)';
  ctx.fillRect(p.x + 5, end.y + 4, w - 10, 3.5);

  const aluminum = ctx.createLinearGradient(0, p.y, 0, end.y);
  aluminum.addColorStop(0, '#eef3f4');
  aluminum.addColorStop(0.14, '#9fb1b6');
  aluminum.addColorStop(0.32, '#394e56');
  aluminum.addColorStop(0.56, '#1f3037');
  aluminum.addColorStop(0.70, '#8ea1a7');
  aluminum.addColorStop(1, '#3d5860');
  ctx.fillStyle = aluminum;
  ctx.fillRect(p.x, p.y, w, h);

  // Recessed dovetail channel & fine specular top bevel
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.fillRect(p.x, p.y, w, 1);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
  ctx.fillRect(p.x + 4, p.y + h * 0.40, w - 8, Math.max(1.5, h * 0.18));
  ctx.fillStyle = 'rgba(226, 232, 240, 0.18)';
  ctx.fillRect(p.x + 4, p.y + h * 0.58, w - 8, 0.9);

  // Warm brass witness guide stripe
  ctx.fillStyle = '#d4af77';
  ctx.fillRect(p.x, p.y + h * 0.74, w, 1.1);

  // Laser-etched vernier sub-ticks & mounting slots
  ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
  for (let x = p.x + 8; x < end.x - 6; x += 7) {
    const major = Math.round((x - p.x) / 7) % 5 === 0;
    ctx.fillRect(x, p.y + h * 0.75, 0.9, major ? Math.max(2, h * 0.20) : Math.max(1, h * 0.11));
  }
  ctx.fillStyle = '#142128';
  for (let x = p.x + 13; x < end.x - 8; x += 21) {
    ctx.fillRect(x, p.y + h * 0.25, 3, Math.max(1, h * 0.18));
  }
  ctx.restore();
}

export const GRADE10_KINEMATICS = [
  /* =========================================================================
   * FİZ.10.1.1 — Yatay Doğruda Sabit Hızlı Hareket (Çift Dinamik Araç)
   * ========================================================================= */
  {
    code: 'FİZ.10.1.1',
    photogateX: s => s.vA * s.simT,
    grade: 10,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Yatay Doğrultuda Sabit Hızlı Hareket',
    skill: 'FBAB9 • Modelleme ve Grafik Okuma',
    outcome: 'Yatay doğrultuda sabit hızlı hareket eden cisimlerin konum-zaman ve hız-zaman ilişkilerini matematiksel model ve grafiklerle açıklar.',
    context: 'Doğrusal bir test pistinde farklı ilk konumlardan ve farklı sabit hızlarla yola çıkan A ve B otonom araçlarının karşılaşma veya yakalama noktasını öngörmek.',
    steps: [
      'Tahmin Et: Önde başlayan bir araç her zaman önde mi kalır? Konum–zaman grafiğinde daha hızlı aracı eğim mi, yükseklik mi gösterir?',
      'Gözle: A ve B araçlarının hızları ile B’nin ilk konumunu değiştir; konum–zaman ve hız–zaman grafiklerinde kesişme ve alanları izle.',
      'Açıkla: Konum–zaman grafiğinin eğimi ile hız–zaman grafiğinin altındaki alanın hangi fiziksel büyüklükleri verdiğini açıkla.'
    ],
    misconception: 'Önde başlayan araç her zaman önde kalır ya da konum-zaman grafiğinin yüksekliği hızı gösterir yanılgısı; oysa hız konum-zaman doğrusunun eğimidir.',
    boundary: 'Hızlar başlangıç anından itibaren sabittir. Araç çizimleri şematiktir; araç merkezleri pist ölçeğini izler.',
    legend: [
      { color: PALETTE.blue, label: 'Araç A' },
      { color: PALETTE.red, label: 'Araç B' },
      { color: PALETTE.emerald, label: 'Karşılaşma' }
    ],
    controls: [
      { id: 'vA', label: 'A Aracı Hızı', min: 2, max: 20, step: 0.5, default: 12, unit: 'm/s' },
      { id: 'vB', label: 'B Aracı Hızı', min: -12, max: 16, step: 0.5, default: 6, unit: 'm/s' },
      { id: 'xB0', label: 'B İlk Konumu', min: 10, max: 80, step: 2, default: 36, unit: 'm' },
      { id: 'graphMode', label: 'Grafik', type: 'select', default: 'position', preserveOnFinish: true, options: [
        { value: 'position', label: 'Konum–Zaman' }, { value: 'velocity', label: 'Hız–Zaman' }
      ] }
    ],
    presets: [
      { label: 'Yakalama', values: { vA: 12, vB: 6, xB0: 36 } },
      { label: 'Karşılıklı Hareket', values: { vA: 10, vB: -8, xB0: 72 } },
      { label: 'Eşit Hızlı', values: { vA: 10, vB: 10, xB0: 30 } }
    ],
    probe: {
      question: 'x_A0 = 0 m konumundan v_A = 12 m/s hızla ve x_B0 = 36 m konumundan v_B = 6 m/s hızla aynı yönde harekete başlayan iki araç kaç saniye sonra yan yana gelir?',
      options: ['3 s', '4 s', '6 s', '9 s'],
      correct: 2,
      explanation: 'Aradaki bağıl hız farkı saniyede 6 m (12 − 6 = 6 m/s) olduğundan 36 m mesafe 36 / 6 = 6 s içinde kapanır ve iki araç 72 m konumunda yan yana gelir.'
    },
    onControlChange(state, changedId) {
      if (changedId === 'graphMode') return;
      state.simT = 0;
      state.finished = false;
    },
    init(state) {
      state.simT = 0;
      state.tMax = 10;
      state.finished = false;
    },
    update(state, dt) {
      state.simT = Math.min(state.tMax, state.simT + dt);
      if (state.simT >= state.tMax) state.finished = true;
    },
    render2D(lab, state) {
      const ctx = lab.ctx;
      const c = lab.colors;

      const t = state.simT;
      const xA = state.vA * t;
      const dxB = state.vB * t;
      const xB = state.xB0 + dxB;
      const dv = state.vA - state.vB;
      const tMeet = Math.abs(dv) > 1e-4 ? state.xB0 / dv : -1;
      const xMeet = tMeet >= 0 && tMeet <= state.tMax ? state.vA * tMeet : null;
      const xBEnd = state.xB0 + state.vB * state.tMax;
      const trackMin = Math.min(0, Math.floor(xBEnd / 10) * 10);
      const trackMax = Math.max(120, Math.ceil(Math.max(xBEnd, state.vA * state.tMax) / 10) * 10);
      const span = trackMax - trackMin;
      const u = span / 132;
      const upper = 18 * u;
      const inset = 11 * u;
      lab.setView((trackMin + trackMax) * 0.5, 4 * u, span + 2 * inset, 'm');
      lab.drawStudioBay({ mode: 'mechanics' });
      {
        const pC = lab.toScreen((trackMin + trackMax) * 0.5, 8 * u);
        const spotR = Math.max(120, lab.width * 0.48);
        ctx.save();
        const spot = ctx.createRadialGradient(pC.x, pC.y - 40, 16, pC.x, pC.y, spotR);
        spot.addColorStop(0, lab.isDark ? 'rgba(56, 189, 248, 0.12)' : 'rgba(14, 165, 233, 0.08)');
        spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, lab.width, lab.height);
        ctx.restore();
      }
      // Each lane has its own timing strip, with the same world origin on both lanes.
      const horizon=lab.toScreen(0,upper).y;
      studioArt.landscape(ctx,0,0,lab.width,horizon,lab.isDark,.49);
      drawTimingStraight(lab, trackMin - inset * 0.52, trackMax + inset * 0.52, 0, 4.8 * u, '#77c9ee');
      drawTimingStraight(lab, trackMin - inset * 0.52, trackMax + inset * 0.52, upper, 4.8 * u, '#f5a781');

      ctx.save();
      // Subtle stroboscopic motion trails behind Cart A & Cart B (every 0.6 s)
      for (let ts = 0; ts < t; ts += 0.6) {
        const alpha = 0.14 + 0.42 * (ts / Math.max(0.6, t));
        const txA = state.vA * ts;
        const txB = state.xB0 + state.vB * ts;
        if (txA >= trackMin && txA <= trackMax) {
          const pTA = lab.toScreen(txA, 1.0 * u);
          ctx.fillStyle = PALETTE.blue;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(pTA.x, pTA.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        if (txB >= trackMin && txB <= trackMax) {
          const pTB = lab.toScreen(txB, upper + 1.0 * u);
          ctx.fillStyle = PALETTE.red;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(pTB.x, pTB.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // Metric ruler ticks every 10 m (drawn on dark asphalt test lane)
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      const tick = niceTrackTick(span, span * lab.scale);
      for (let xm = Math.ceil(trackMin / tick) * tick; xm <= trackMax; xm += tick) {
        const pt = lab.toScreen(xm, 0);
        ctx.strokeStyle = c.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x, pt.y + 8);
        ctx.stroke();
        const tLbl = `${xm}`;
        const tw = ctx.measureText(tLbl).width + 6;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
        ctx.beginPath();
        ctx.roundRect(pt.x - tw * 0.5, pt.y + 16, tw, 13, 3);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(tLbl, pt.x, pt.y + 26);
      }

      // Meeting / Overtaking vertical marker
      if (xMeet !== null) {
        const pmBot = lab.toScreen(xMeet, 0);
        const pmTop = lab.toScreen(xMeet, 30 * u);
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(pmBot.x, pmBot.y);
        ctx.lineTo(pmTop.x, pmTop.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Flag top with soft glow beacon
        ctx.save();
        ctx.shadowColor = PALETTE.emerald;
        ctx.shadowBlur = 10;
        ctx.fillStyle = PALETTE.emerald;
        ctx.beginPath();
        ctx.moveTo(pmTop.x, pmTop.y);
        ctx.lineTo(pmTop.x + 14, pmTop.y + 5);
        ctx.lineTo(pmTop.x, pmTop.y + 11);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        lab.queueLabel('x_k', xMeet, 32 * u, { color: PALETTE.emerald });
      }
      ctx.restore();

      const size = 15.6 * u;
      const height = 5.8 * u;
      const drawRoadCar = (wx, wy, sprite, facing, tag, badgeCol, travelVal) => {
        const p = lab.toScreen(wx, wy);
        const targetW = clamp(size * lab.scale * 1.58, 79, 165);
        const drawn = drawSimSprite(ctx, sprite, p.x, p.y + 1, targetW, {
          maxH: clamp(height * lab.scale * 1.75, 31, 70),
          anchorY: 'bottom',
          flipX: facing < 0,
          shadow: true,
          shadowBlur: 7,
          shadowOffsetY: 2
        });
        if(drawn)studioArt.alloys(ctx,sprite,p.x,p.y+1,drawn.w,travelVal*lab.scale,facing<0);
      if (!drawn) {
          lab.drawCart(wx, wy, size, height, { style: 'road', color: badgeCol, label: tag, travel: travelVal, facing });
        } else if (tag) {
          ctx.save();
          ctx.fillStyle = badgeCol;
          ctx.beginPath();
          ctx.arc(p.x, p.y - drawn.h - 8, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 9.5px Outfit, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tag, p.x, p.y - drawn.h - 7.5);
          ctx.restore();
        }
      };
      drawRoadCar(xA, 0, 'ev_car', state.vA, 'A', PALETTE.blue, xA);
      drawRoadCar(xB, upper, 'sports_car_red', state.vB, 'B', PALETTE.red, xB - state.xB0);
      lab.registerHandle('xB0_drag', xB, upper, (wx) => {
        state.xB0 = clamp(Math.round((wx - state.vB * t) / 2) * 2, 10, 80);
        state.simT = 0;
        state.finished = false;
        state.syncUI?.();
      }, { color: PALETTE.red, hint: 'x_B0' });

      const vScale = 0.85 * u;
      lab.drawVector(xA, 8.6 * u, state.vA * vScale, 0, { color: PALETTE.blue, label: 'v_A' });
      lab.drawVector(xB, upper + 8.6 * u, state.vB * vScale, 0, { color: PALETTE.red, label: 'v_B' });
      drawTrackReading(lab, trackMin + span * 0.3, -17 * u, 7.0 * u, state.vA, 20, 'v_A', 'm/s', PALETTE.blue, false);
      drawTrackReading(lab, trackMin + span * 0.7, -17 * u, 7.0 * u, state.vB, 20, 'v_B', 'm/s', PALETTE.red, true);
    },
    measure(state) {
      const t = state.simT;
      const xA = state.vA * t;
      const dxB = state.vB * t;
      const xB = state.xB0 + dxB;
      const dv = state.vA - state.vB;
      const tMeet = Math.abs(dv) > 1e-4 ? state.xB0 / dv : -1;
      const hasMeet = tMeet >= 0;
      const outOfWindow = hasMeet && tMeet > state.tMax;
      const xMeet = hasMeet ? state.vA * tMeet : NaN;
      const tMeetRow = !hasMeet ? 'Yok' : (outOfWindow ? `${fmt(tMeet, 2)} (> ${state.tMax} s)` : fmt(tMeet, 2));

      return {
        metrics: [
          { label: 'Süre', value: fmt(t, 2), unit: 's' },
          { label: 'A Konumu', value: fmt(xA, 1), unit: 'm' },
          { label: 'B Konumu', value: fmt(xB, 1), unit: 'm' },
          { label: 'Karşılaşma t', value: hasMeet ? fmt(tMeet, 2) : 'Yok', unit: !hasMeet ? '' : (outOfWindow ? `s (> ${state.tMax} s)` : 's') },
          { label: 'Karşılaşma x', value: hasMeet ? fmt(xMeet, 1) : '—', unit: hasMeet ? 'm' : '' },
          { label: 'A’nın B’ye Göre Hızı', value: fmt(dv, 1), unit: 'm/s' }
        ],
        headers: ['t (s)', 'v_A (m/s)', 'v_B (m/s)', 'x_A (m)', 'x_B (m)', 'tₖ (s)', 'Δx_A (m)', 'A alınan yol (m)', 'Δx_B (m)', 'B alınan yol (m)'],
        row: [fmt(t, 2), fmt(state.vA, 1), fmt(state.vB, 1), fmt(xA, 1), fmt(xB, 1), tMeetRow,
          fmt(xA, 1), fmt(Math.abs(xA), 1), fmt(dxB, 1), fmt(Math.abs(dxB), 1)],
        plot: state.graphMode === 'velocity' ? {
          title: 'Hız - Zaman Grafiği',
          xLabel: 't (s)', yLabel: 'Hız (m/s)',
          xMin: 0, xMax: state.tMax,
          yMin: Math.min(0, state.vB) - 2, yMax: Math.max(state.vA, state.vB) + 2,
          color: PALETTE.blue, primaryLabel: 'Araç A', curveFn: () => state.vA, point: { x: t, y: state.vA },
          secondaryColor: PALETTE.red, secondaryLabel: 'Araç B', secondaryFn: () => state.vB, secondaryPoint: { x: t, y: state.vB },
          timeLabel: 'A Hızı (m/s)'
        } : {
          title: 'Konum - Zaman Grafiği',
          xLabel: 't (s)',
          yLabel: 'Konum (m)',
          xMin: 0,
          xMax: state.tMax,
          yMin: Math.min(-10, Math.floor((state.xB0 + state.vB * state.tMax) / 10) * 10),
          yMax: Math.ceil(Math.max(state.vA * state.tMax, state.xB0, state.xB0 + state.vB * state.tMax) / 10) * 10 + 10,
          color: PALETTE.blue,
          primaryLabel: 'Araç A',
          curveFn: (tt) => state.vA * tt,
          secondaryFn: (tt) => state.xB0 + state.vB * tt,
          secondaryColor: PALETTE.red,
          secondaryLabel: 'Araç B',
          point: { x: t, y: xA },
          secondaryPoint: { x: t, y: xB },
          timeLabel: 'A Konumu (m)'
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.10.1.2 — Yatay Doğruda Sabit İvmeli Hareket
   * ========================================================================= */
  {
    code: 'FİZ.10.1.2',
    photogateX: s => constantAcceleration(s).x,
    grade: 10,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'İvme ve Hız Değişimi',
    skill: 'FBAB8 • Deneysel Veri ve Eğim Analizi',
    outcome: 'Sabit ivmeli doğrusal harekette konum-zaman, hız-zaman ve ivme-zaman denklemlerini ve grafiklerini ilişkilendirir.',
    context: 'Bir elektrikli aracın kalkış ivmelenmesini veya frenleme sırasında yavaşlayıp durmasını eşit zaman aralıklı konum izleriyle incelemek.',
    steps: [
      'Tahmin Et: Negatif ivmeye sahip bir cisim her zaman yavaşlar mı? Hem pozitif hem negatif ilk hız için önce tahmin yap.',
      'Gözle: İlk hız ve ivmeye aynı işaretli ve zıt işaretli değerler verip hız vektörü ile grafik eğimlerinin nasıl değiştiğini gözlemle.',
      'Açıkla: Hız ve ivmenin yönlerini karşılaştır. Hangi denemelerde sürat arttı veya azaldı?'
    ],
    misconception: 'Negatif ivme her zaman yavaşlama anlamına gelir yanılgısı; cismin hızı da negatifse negatif ivme cismin negatif yönde hızlanmasını sağlar.',
    boundary: 'İvme sabittir ve hava direnci ihmal edilir. Aracın boyu şematiktir; merkez konumu pist ölçeğini izler.',
    legend: [
      { color: PALETTE.emerald, label: 'Anlık Hız' },
      { color: PALETTE.orange, label: 'Sabit İvme' },
      { color: PALETTE.blue, label: '0.5 s Konum İzleri' }
    ],
    controls: [
      { id: 'v0', label: 'İlk Hız', min: -8, max: 18, step: 1, default: 2, unit: 'm/s' },
      { id: 'a', label: 'İvme', min: -5, max: 6, step: 0.5, default: 2.5, unit: 'm/s²' }
    ],
    presets: [
      { label: 'Durgundan Kalkış', values: { v0: 0, a: 3 } },
      { label: 'Fren ve Dönüş', values: { v0: 14, a: -3.5 } },
      { label: 'Sabit Hız', values: { v0: 10, a: 0 } }
    ],
    probe: {
      question: 'İlk hızı v₀ = 4 m/s ve sabit ivmesi a = 3 m/s² olan bir araç t = 4 s sonunda toplam kaç metre yer değiştirir?',
      options: ['16 m', '24 m', '40 m', '64 m'],
      correct: 2,
      explanation: 'Aracın hızı her saniye 3 m/s arttığından 4 s sonunda hızı 4 m/s değerinden 16 m/s değerine çıkar. Ortalama hız (4 + 16)/2 = 10 m/s olduğundan 4 s boyunca 10 · 4 = 40 m yer değiştirir.'
    },
    onControlChange(state) {
      state.simT = 0;
      state.finished = false;
    },
    init(state) {
      state.simT = 0;
      state.tMax = 8;
      state.finished = false;
    },
    update(state, dt) {
      state.simT = Math.min(state.tMax, state.simT + dt);
      if (state.simT >= state.tMax) state.finished = true;
    },
    render2D(lab, state) {
      const t = state.simT;
      const { x, v, min, max, positionAt, turnaround } = constantAcceleration(state);
      const center = (min + max) * 0.5;
      const span = Math.max(56, max - min);
      const u = span / 106;
      const trackLeft = center - span * 0.5 - 10 * u;
      const trackRight = center + span * 0.5 + 10 * u;
      lab.setView(center, 1.5 * u, span + 28 * u, 'm');
      lab.drawStudioBay({ mode: 'mechanics' });
      const { ctx, colors: c } = lab;
      {
        const pC = lab.toScreen(center, 6 * u);
        const spotR = Math.max(120, lab.width * 0.46);
        ctx.save();
        const spot = ctx.createRadialGradient(pC.x, pC.y - 36, 14, pC.x, pC.y, spotR);
        spot.addColorStop(0, lab.isDark ? 'rgba(99, 102, 241, 0.13)' : 'rgba(79, 70, 229, 0.08)');
        spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, lab.width, lab.height);
        ctx.restore();
      }
      const horizon=lab.toScreen(0,0).y;
      studioArt.landscape(ctx,0,0,lab.width,horizon,lab.isDark,.62);
      drawDynamicsRail(lab, trackLeft, trackRight, 0, 4.8 * u);
      ctx.save();

      // Başlangıç optik fotokapı kemeri (x = 0) ve pist uç tamponları
      for (const endX of [trackLeft + 2 * u, trackRight - 2 * u]) {
        const pe = lab.toScreen(endX, 0);
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(pe.x - 6, pe.y - 16, 12, 16, [2.5, 2.5, 0, 0]);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(pe.x + (endX < 0 ? 3 : -5), pe.y - 13, 2, 10);
      }
      const pO0 = lab.toScreen(0, 0);
      const pO1 = lab.toScreen(0, 12 * u);
      ctx.fillStyle = '#334155';
      ctx.fillRect(pO0.x - 7, pO0.y - 5, 14, 5);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(pO0.x - 5, pO0.y - 5);
      ctx.lineTo(pO0.x - 5, pO1.y);
      ctx.lineTo(pO0.x + 5, pO1.y);
      ctx.lineTo(pO0.x + 5, pO0.y - 5);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.blue;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pO0.x, pO0.y);
      ctx.lineTo(pO1.x, pO1.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = PALETTE.blue;
      ctx.beginPath();
      ctx.arc(pO1.x, pO1.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(pO0.x, pO1.y - 7, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Highlighted displacement ribbon Δx along track from 0 to x
      if (Math.abs(x) > 0.6) {
        const pDisp0 = lab.toScreen(0, 0.7 * u);
        const pDisp1 = lab.toScreen(x, 0.7 * u);
        ctx.strokeStyle = x >= 0 ? PALETTE.emerald : PALETTE.red;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(pDisp0.x, pDisp0.y);
        ctx.lineTo(pDisp1.x, pDisp1.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Metric ticks remain readable as the track range changes (dark asphalt lane).
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      const tick = niceTrackTick(trackRight - trackLeft, (trackRight - trackLeft) * lab.scale);
      for (let xm = Math.ceil(trackLeft / tick) * tick; xm <= trackRight; xm += tick) {
        const pt = lab.toScreen(xm, 0);
        ctx.strokeStyle = xm === 0 ? PALETTE.blue : c.axis;
        ctx.lineWidth = xm === 0 ? 2.2 : 1.1;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x, pt.y + 8);
        ctx.stroke();
        const tLbl = `${xm}m`;
        const tw = ctx.measureText(tLbl).width + 6;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
        ctx.beginPath();
        ctx.roundRect(pt.x - tw * 0.5, pt.y + 16, tw, 13, 3);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(tLbl, pt.x, pt.y + 26);
      }

      // Turnaround / braking stop flag when v0 and a have opposite signs (t_stop = -v0 / a)
      if (turnaround !== null) {
        const tStop = turnaround;
        const xStop = positionAt(tStop);
        const pSB = lab.toScreen(xStop, 0);
        const pST = lab.toScreen(xStop, 18.5 * u);
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(pSB.x, pSB.y);
        ctx.lineTo(pST.x, pST.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = PALETTE.amber;
        ctx.beginPath();
        ctx.moveTo(pST.x, pST.y);
        ctx.lineTo(pST.x + 14, pST.y + 5);
        ctx.lineTo(pST.x, pST.y + 10);
        ctx.closePath();
        ctx.fill();
        lab.queueLabel(`Dönüş · ${fmt(tStop, 1)} s`, xStop, 21.5 * u, { color: PALETTE.amber });
      }

      // Stroboscopic breadcrumb dots every 0.5 s up to current t with connecting ticker spacing ticks
      for (let ts = 0; ts <= t; ts += 0.5) {
        const xs = positionAt(ts);
        const ps = lab.toScreen(xs, 1.0 * u);
        const fade = 0.28 + 0.68 * (ts / Math.max(0.5, t));
        ctx.fillStyle = PALETTE.blue;
        ctx.globalAlpha = fade * 0.35;
        ctx.beginPath();
        ctx.arc(ps.x, ps.y, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = fade;
        ctx.beginPath();
        ctx.arc(ps.x, ps.y, 3.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.globalAlpha = fade * 0.7;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      const accelerating = v * state.a;
      const regime = state.a === 0 ? 'Sabit hız' : Math.abs(v) < 0.05 ? 'Hız sıfıra yakın' :
        accelerating > 0 ? 'Sürat artıyor' : 'Sürat azalıyor';
      const regimeColor = state.a === 0 ? PALETTE.cyan : Math.abs(v) < 0.05 ? PALETTE.amber :
        accelerating > 0 ? PALETTE.emerald : PALETTE.red;
      lab.queueLabel(regime, center, 28 * u, { color: regimeColor });
      ctx.restore();

      const pCar = lab.toScreen(x, 0);
      const carFace = Math.abs(v) > 0.05 ? v : (state.v0 || 1);
      const carDrawn = drawSimSprite(ctx, 'sports_car_red', pCar.x, pCar.y + 1, clamp(16 * u * lab.scale * 1.66, 86, 181), {
        maxH: clamp(6.1 * u * lab.scale * 1.88, 36, 75),
        anchorY: 'bottom',
        flipX: carFace < 0,
        shadow: true,
        shadowBlur: 7,
        shadowOffsetY: 2
      });
      if(carDrawn)studioArt.alloys(ctx,'sports_car_red',pCar.x,pCar.y+1,carDrawn.w,x*lab.scale,carFace<0);
      if (!carDrawn) {
        lab.drawCart(x, 0, 16 * u, 6.1 * u, {
          style: 'road',
          color: PALETTE.indigo,
          travel: x,
          facing: carFace
        });
      }
      lab.queueLabel('x = 0', 0, 14.5 * u, { color: PALETTE.blue });

      // Live velocity & acceleration vectors
      if (Math.abs(v) > 0.2) {
        lab.drawVector(x, 8.6 * u, clamp(v * 0.75, -20, 20) * u, 0, { color: PALETTE.emerald, label: 'v' });
      }
      if (Math.abs(state.a) > 0.05) {
        lab.drawVector(x, 14 * u, clamp(state.a * 2.8, -20, 20) * u, 0, { color: PALETTE.orange, label: 'a' });
      }

      // Dual live bipolar analog dials below track: Speedometer (v) & Accelerometer (a)
      const vGaugeMax = Math.max(35, Math.ceil((Math.abs(state.v0) + Math.abs(state.a) * state.tMax) / 5) * 5);
      drawTrackReading(lab, center - 19 * u, -16.5 * u, 7.8 * u, v, vGaugeMax, 'v', 'm/s', PALETTE.emerald, true);
      drawTrackReading(lab, center + 19 * u, -16.5 * u, 7.8 * u, state.a, 8, 'a', 'm/s²', PALETTE.orange, true);

      lab.registerScrubHandle(
        'init_v0',
        center - 19 * u,
        -16.5 * u,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.v0;
          state.v0 = clamp(Math.round(base + dxPx / 10), -8, 18);
          state.simT = 0;
          state.finished = false;
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.emerald, axis: 'x', hint: '⇄ İlk hız v₀', getValue: () => state.v0 }
      );
      lab.registerScrubHandle(
        'accel_a',
        center + 19 * u,
        -16.5 * u,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.a;
          state.a = clamp(Math.round((base + dxPx / 20) * 2) / 2, -5, 6);
          state.simT = 0;
          state.finished = false;
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.orange, axis: 'x', hint: '⇄ İvme a', getValue: () => state.a }
      );
    },
    measure(state) {
      const t = state.simT;
      const { x, v, velocityAt } = constantAcceleration(state);
      const vAvg = state.v0 + 0.5 * state.a * t;
      const vStart = state.v0;
      const vEnd = state.v0 + state.a * state.tMax;
      const yMinV = Math.min(-25, Math.floor(Math.min(vStart, vEnd) / 5) * 5 - 5);
      const yMaxV = Math.max(45, Math.ceil(Math.max(vStart, vEnd) / 5) * 5 + 5);
      return {
        metrics: [
          { label: 'Süre', value: fmt(t, 2), unit: 's' },
          { label: 'Yer Değiştirme', value: fmt(x, 2), unit: 'm' },
          { label: 'Anlık Hız', value: fmt(v, 2), unit: 'm/s' },
          { label: 'Ortalama Hız', value: fmt(vAvg, 2), unit: 'm/s' },
          { label: 'İvme', value: fmt(state.a, 2), unit: 'm/s²' }
        ],
        headers: ['t (s)', 'v₀ (m/s)', 'a (m/s²)', 'v (m/s)', 'Δx (m)'],
        row: [fmt(t, 2), fmt(state.v0, 1), fmt(state.a, 2), fmt(v, 2), fmt(x, 2)],
        plot: {
          title: 'Hız - Zaman Grafiği',
          xLabel: 't (s)',
          yLabel: 'Hız (m/s)',
          xMin: 0,
          xMax: state.tMax,
          yMin: yMinV,
          yMax: yMaxV,
          color: PALETTE.emerald,
          primaryLabel: 'Anlık hız',
          curveFn: velocityAt,
          secondaryFn: () => 0,
          secondaryColor: PALETTE.slate,
          secondaryLabel: 'Sıfır hız',
          point: { x: t, y: v }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.1.1 — Serbest Düşme ve Galileo Fotokapı Kulesi
   * ========================================================================= */
  {
    code: 'FİZ.11.1.1',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Serbest Düşme',
    skill: 'FBAB7 • Deney Tasarlama ve Zamanlama',
    outcome: 'Hava direncinin ihmal edildiği bir ortamda düşme hareketini ölçümlerle inceler.',
    context: 'Galileo’nun düşme deneyini fotokapı sensörleriyle tekrarla. Farklı kütlelerdeki cisimlerin geçişlerini incele.',
    steps: [
      'Tahmin Et: Hava direncinin ihmal edildiği ortamda düşen bir cismin eşit aralıklarla yerleştirilmiş üst ve alt fotokapıdan geçiş hızları nasıl değişir?',
      'Gözle: Bırakma yüksekliği, fotokapı konumları ve ortamı değiştirerek geçiş süreleri ile hız okumalarını kaydet.',
      'Açıkla: Serbest düşmede hızın ve alınan yolun zamanla nasıl arttığını, hava direncinin hareketi nasıl etkilediğini açıkla.'
    ],
    misconception: 'İki cismin düşüşünü karşılaştırmak için hangi başlangıç koşullarını aynı seçmelisin?',
    boundary: 'Hava direnci ve Dünya’nın dönmesinden kaynaklanan Coriolis etkisi ihmal edilmiştir; g yükseklik boyunca sabit alınır.',
    legend: [
      { color: PALETTE.emerald, label: 'Anlık Hız' },
      { color: PALETTE.orange, label: 'Yer Çekimi' },
      { color: PALETTE.red, label: 'Fotokapı Işını' }
    ],
    controls: [
      { id: 'H', label: 'Bırakma Yüksekliği', min: 15, max: 60, step: 1, default: 45, unit: 'm' },
      { id: 'h1', label: 'Üst Fotokapı', min: 5, max: 55, step: 1, default: 30, unit: 'm' },
      { id: 'h2', label: 'Alt Fotokapı', min: 2, max: 50, step: 1, default: 10, unit: 'm' },
      {
        id: 'g',
        label: 'Ortam',
        type: 'select',
        default: 10.0,
        options: [
          { value: 10.0, label: 'Varsayılan (10,0 m/s²)' },
          { value: 9.81, label: 'Dünya Gerçek (9,81 m/s²)' },
          { value: 3.72, label: 'Mars (3,72 m/s²)' },
          { value: 1.62, label: 'Ay (1,62 m/s²)' }
        ]
      }
    ],
    presets: [
      { label: 'Varsayılan', values: { H: 45, h1: 30, h2: 10, g: 10.0 } },
      { label: 'Dünya Gerçek', values: { H: 45, h1: 30, h2: 10, g: 9.81 } },
      { label: 'Ay Yüzeyi', values: { H: 45, h1: 30, h2: 10, g: 1.62 } }
    ],
    probe: {
      question: 'Hava direncinin ihmal edildiği ortamda (g = 10 m/s²) 45 m yükseklikten serbest bırakılan bir küre yere kaç saniyede ve hangi hızla çarpar?',
      options: ['2 s, 20 m/s', '3 s, 30 m/s', '4,5 s, 45 m/s', '9 s, 90 m/s'],
      correct: 1,
      explanation: 'Serbest düşen cisim ardışık saniyelerde 5 m, 15 m ve 25 m yol alarak toplam 45 m yolu 3 saniyede tamamlar; hızı her saniye 10 m/s arttığından yere 30 m/s hızla çarpar.'
    },
    onControlChange(state) {
      state.h1 = Math.min(state.h1, state.H - 2);
      state.h2 = Math.min(state.h2, state.h1 - 2);
      state.simT = 0;
      state.pauseT = 0;
      state.finished = false;
    },
    init(state) {
      this.onControlChange(state);
    },
    update(state, dt) {
      const tFlight = Math.sqrt((2 * state.H) / state.g);
      if (state.simT < tFlight) {
        state.simT = Math.min(tFlight, state.simT + dt);
      }
      if (state.simT >= tFlight) {
        state.simT = tFlight;
        state.finished = true;
      }
    },
    render2D(lab, state) {
      lab.setView(3, 27, 94, '', 72);
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const t = state.simT;
      const H = state.H;
      const g = state.g;
      const y = Math.max(0, H - 0.5 * g * t * t);
      const v = g * t;
      const rPx = Math.max(7, 1.5 * lab.scale);
      const radius = rPx / lab.scale;
      const boomY = H + 2 * radius;

      // Laboratory bench base + cushioned impact landing pad
      lab.drawLabBench(0, -45, 45, { thickness: 3.4, ticks: true });

      ctx.save();
      // Rubberized shock-absorbing landing mat at x = 0
      const pPadL = lab.toScreen(-5.2, 0.75);
      const pPadR = lab.toScreen(5.2, 0);
      const padG = ctx.createLinearGradient(0, pPadL.y, 0, pPadR.y);
      padG.addColorStop(0, '#475569');
      padG.addColorStop(0.5, '#334155');
      padG.addColorStop(1, '#1e293b');
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.30)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = padG;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(pPadL.x, pPadL.y, pPadR.x - pPadL.x, pPadR.y - pPadL.y, [4, 4, 1, 1]);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      // Yellow caution stripe, rubber impact ribs & optical bottom photogate sensor
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(pPadL.x + 2, pPadL.y + 1.5);
      ctx.lineTo(pPadR.x - 2, pPadL.y + 1.5);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.lineWidth = 1.1;
      for (let rx = pPadL.x + 8; rx < pPadR.x - 6; rx += 9) {
        ctx.beginPath(); ctx.moveTo(rx, pPadL.y + 3); ctx.lineTo(rx, pPadR.y - 1.5); ctx.stroke();
      }
      // Alt optik fotokapı alıcı-verici direkleri
      for (const sgn of [-1, 1]) {
        const pxG = lab.toScreen(sgn * 4.4, 0);
        const pgG = ctx.createLinearGradient(pxG.x - 3, 0, pxG.x + 3, 0);
        pgG.addColorStop(0, '#475569');
        pgG.addColorStop(0.5, '#1e293b');
        pgG.addColorStop(1, '#0f172a');
        ctx.fillStyle = pgG;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(pxG.x - 3.5, pxG.y - 19, 7, 19, [2.5, 2.5, 0, 0]);
        ctx.fill();
        ctx.stroke();
        const ledColor = y <= 1.6 ? '#22c55e' : '#ef4444';
        ctx.save();
        ctx.fillStyle = ledColor;
        ctx.shadowColor = ledColor;
        ctx.shadowBlur = 7;
        ctx.beginPath(); ctx.arc(pxG.x, pxG.y - 14, 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Open timing tower. Separate upright columns keep the release and receiver visible.
      const pTopL = lab.toScreen(-16, boomY);
      const pBotR = lab.toScreen(-8, 0);
      const towerW = pBotR.x - pTopL.x;
      const towerH = pBotR.y - pTopL.y;
      const steelWidth = Math.max(2, towerW * 0.17);
      for (const x of [pTopL.x, pBotR.x - steelWidth]) {
        const steel = ctx.createLinearGradient(x, 0, x + steelWidth, 0);
        steel.addColorStop(0, '#28424a');
        steel.addColorStop(0.38, '#bbd2d5');
        steel.addColorStop(1, '#41606a');
        ctx.fillStyle = steel;
        ctx.fillRect(x, pTopL.y, steelWidth, towerH);
      }
      for (let height = 0; height <= H; height += 5) {
        const joint = lab.toScreen(-16, height);
        ctx.fillStyle = '#243740';
        ctx.fillRect(joint.x, joint.y - 2, towerW, 4);
        ctx.fillStyle = '#abc5c9';
        ctx.fillRect(joint.x + 2, joint.y - 1, towerW - 4, 1);
      }
      const scale = lab.toScreen(-7.25, H);
      ctx.fillStyle = '#a5c4c7';
      ctx.fillRect(scale.x, scale.y, 2, pBotR.y - scale.y);

      // Bolted tower base flange on bench + brass anchor bolts
      const pFlangeL = lab.toScreen(-17.8, 1.4);
      const pFlangeR = lab.toScreen(-6.2, 0);
      const flG = ctx.createLinearGradient(0, pFlangeL.y, 0, pFlangeR.y);
      flG.addColorStop(0, '#64748b');
      flG.addColorStop(0.5, '#334155');
      flG.addColorStop(1, '#0f172a');
      ctx.fillStyle = flG;
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(pFlangeL.x, pFlangeL.y, pFlangeR.x - pFlangeL.x, pFlangeR.y - pFlangeL.y, [3, 3, 1, 1]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#eab308';
      for (const fFrac of [0.14, 0.86]) {
        ctx.beginPath();
        ctx.arc(pFlangeL.x + (pFlangeR.x - pFlangeL.x) * fFrac, (pFlangeL.y + pFlangeR.y) * 0.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cantilever aluminum release boom + electromagnetic drop head seated flush on top of sphere at y = H + 2r
      const pArm1 = lab.toScreen(-8, boomY);
      const pArm2 = lab.toScreen(1.8, boomY);
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(pArm1.x, pArm1.y);
      ctx.lineTo(pArm2.x, pArm2.y);
      ctx.stroke();

      // Exact horizontal H reference dashed line from ruler tick to sphere bottom at release
      const pHRefL = lab.toScreen(-16, H);
      const pHRefR = lab.toScreen(3.5, H);
      ctx.strokeStyle = PALETTE.amber;
      ctx.globalAlpha = 0.55;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pHRefL.x, pHRefL.y);
      ctx.lineTo(pHRefR.x, pHRefR.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Diagonal gusset brace supporting release arm
      const pGus = lab.toScreen(-8, Math.max(2, boomY - 4.2));
      const pGusTop = lab.toScreen(-2.5, boomY);
      ctx.strokeStyle = c.metal;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(pGus.x, pGus.y);
      ctx.lineTo(pGusTop.x, pGusTop.y);
      ctx.stroke();

      // Electromagnetic drop coil housing resting on boom at (0, boomY)
      const pMag = lab.toScreen(0, boomY);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.4;
      ctx.fillRect(pMag.x - 7, pMag.y - 9, 14, 9);
      ctx.strokeRect(pMag.x - 7, pMag.y - 9, 14, 9);
      // Release status LED (red when holding, emerald once released)
      ctx.fillStyle = t < 0.04 ? PALETTE.red : PALETTE.emerald;
      ctx.beginPath();
      ctx.arc(pMag.x, pMag.y - 4.5, 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Graduated metric height ticks along left tower edge
      ctx.fillStyle = c.textMuted;
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      for (let hm = 0; hm <= 60; hm += 5) {
        const pt = lab.toScreen(-16, hm);
        const isMajor = hm % 10 === 0;
        ctx.strokeStyle = isMajor ? c.axis : c.gridMajor;
        ctx.lineWidth = isMajor ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x - (isMajor ? 7 : 4), pt.y);
        ctx.stroke();
        if (isMajor) {
          ctx.fillText(`${hm} m`, pt.x - 10, pt.y + 3);
        }
      }

      // Stroboscopic motion trail (ghost spheres every 0.25 s showing h, 3h, 5h spacing)
      if (t > 0.05) {
        // Subtle vertical motion streak
        const pStart = lab.toScreen(0, H + radius);
        const pNow = lab.toScreen(0, y + radius);
        const streakGrad = ctx.createLinearGradient(0, pStart.y, 0, pNow.y);
        streakGrad.addColorStop(0, 'rgba(59, 130, 246, 0.04)');
        streakGrad.addColorStop(1, 'rgba(59, 130, 246, 0.28)');
        ctx.strokeStyle = streakGrad;
        ctx.lineWidth = rPx * 1.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pStart.x, pStart.y);
        ctx.lineTo(pNow.x, pNow.y);
        ctx.stroke();
      }
      for (let ts = 0; ts < t; ts += 0.25) {
        const ys = H - 0.5 * g * ts * ts;
        if (ys < 0) break;
        const ps = lab.toScreen(0, ys + 1.4);
        const fade = 0.18 + 0.45 * (ts / Math.max(0.25, t));
        ctx.fillStyle = PALETTE.blue;
        ctx.globalAlpha = fade;
        ctx.beginPath();
        ctx.arc(ps.x, ps.y, rPx * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 1.1;
        ctx.globalAlpha = fade * 0.9;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // Two realistic aluminum photogate frames with glowing laser beams
      const gates = [
        { h: Math.min(state.h1, H - 0.5), lbl: 'G1' },
        { h: Math.min(state.h2, H - 0.5), lbl: 'G2' }
      ];
      gates.forEach((gt, idx) => {
        const triggered = y <= gt.h;
        const color = triggered ? PALETTE.emerald : PALETTE.red;

        // Aluminum C-frame bracket bridging from tower (-8) to detector column (+10.5)
        ctx.save();
        const pArmL = lab.toScreen(-8, gt.h + 1.7);
        const pArmR = lab.toScreen(10.8, gt.h + 1.7);
        const pDetTop = lab.toScreen(10.8, gt.h + 1.7);
        const pDetBot = lab.toScreen(10.8, gt.h - 1.5);
        const pGateMid = lab.toScreen(0, gt.h);

        // Aluminum mounting arm (behind falling sphere, slender extruded bar)
        ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.52)' : 'rgba(71, 85, 105, 0.52)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(pArmL.x, pArmL.y);
        ctx.lineTo(pArmR.x, pArmR.y);
        ctx.lineTo(pDetBot.x, pDetBot.y);
        ctx.stroke();

        // Tower clamp collar on left
        const pCol = lab.toScreen(-8, gt.h);
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 1.2;
        ctx.fillRect(pCol.x - 5, pCol.y - 10, 10, 20);
        ctx.strokeRect(pCol.x - 5, pCol.y - 10, 10, 20);

        // Photodiode detector housing on right
        const pDet = lab.toScreen(10.2, gt.h);
        const detDrawn = drawSimSprite(ctx, 'optical_receiver', pDet.x + 2, pDet.y, 26, {
          maxH: 24,
          anchorY: 'center',
          flipX: true,
          shadow: true,
          shadowBlur: 6,
          shadowOffsetY: 3
        });
        if (!detDrawn) {
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = c.metalLight;
          ctx.lineWidth = 1.4;
          ctx.fillRect(pDet.x - 6, pDet.y - 9, 14, 18);
          ctx.strokeRect(pDet.x - 6, pDet.y - 9, 14, 18);
        }
        // Glowing trigger LED on detector housing
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 7;
        ctx.beginPath();
        ctx.arc(pDet.x + 2, pDet.y - 7, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Soft laser bloom glow along beam path
        const pBeamL = lab.toScreen(-7.2, gt.h);
        const pBeamR = lab.toScreen(9.6, gt.h);
        ctx.strokeStyle = color;
        ctx.globalAlpha = triggered ? 0.34 : 0.24;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(pBeamL.x, pBeamL.y);
        ctx.lineTo(pBeamR.x, pBeamR.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.restore();

        // Crisp core laser beam & anodized laser emitter housing
        lab.drawLightRay(-7.2, gt.h, 9.6, gt.h, { color, chevron: false });
        const pEmit = lab.toScreen(-8.0, gt.h);
        const emitDrawn = drawSimSprite(ctx, 'laser_emitter', pEmit.x, pEmit.y, 32, {
          maxH: 20,
          anchorY: 'center',
          shadow: true,
          shadowBlur: 6,
          shadowOffsetY: 3
        });
        if (!emitDrawn) {
          lab.drawLaserHousing(-8.0, gt.h, 0, color);
        }
        lab.registerHandle(idx === 0 ? 'h1_drag' : 'h2_drag', 10.2, gt.h, (_wx, wy) => {
          if (idx === 0) {
            state.h1 = clamp(Math.round(wy), 5, Math.min(55, state.H - 2));
            state.h2 = Math.min(state.h2, state.h1 - 2);
          } else {
            state.h2 = clamp(Math.round(wy), 2, Math.min(50, state.h1 - 2));
          }
          state.simT = 0;
          state.pauseT = 0;
          state.finished = false;
          state.syncUI?.();
        }, { color: PALETTE.red, hint: gt.lbl });
        lab.queueLabel(gt.lbl, 14.5, gt.h, { color });
      });

      // Live falling speed analog dial on right side
      lab.drawAnalogGauge(30, 26, 8.2, v, 36, 'v', 'm/s', PALETTE.emerald, false);

      // Ground contact shadow beneath falling sphere
      const pShad = lab.toScreen(0, 0.35);
      const shadFrac = clamp(1 - y / Math.max(10, H), 0.15, 1);
      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${0.32 * shadFrac})`;
      ctx.beginPath();
      ctx.ellipse(pShad.x, pShad.y, rPx * (0.5 + 0.65 * shadFrac), rPx * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const pBall = lab.toScreen(0, y + radius);
      const ballDrawn = drawSimSprite(ctx, 'chrome_sphere', pBall.x, pBall.y, rPx * 2.12, {
        anchorY: 'center',
        shadow: true,
        shadowBlur: 8,
        shadowOffsetY: 3
      });
      if (!ballDrawn) {
        lab.drawMechanicsBody(0, y + radius, radius);
      }
      lab.registerHandle('H_drag', 0, H + radius, (_wx, wy) => {
        state.H = clamp(Math.round(wy), 15, 60);
        state.h1 = Math.min(state.h1, state.H - 2);
        state.h2 = Math.min(state.h2, state.h1 - 2);
        state.simT = 0;
        state.pauseT = 0;
        state.finished = false;
        state.syncUI?.();
      }, { color: PALETTE.amber, hint: 'H' });

      // Velocity and gravity vectors
      if (v > 0.3) {
        lab.drawVector(0, y + radius, 0, -Math.min(18, v * 0.45), { color: PALETTE.emerald, label: 'v' });
      }
      lab.drawVector(4.5, y + radius, 0, -g * 0.7, { color: PALETTE.orange, label: 'g' });
    },
    measure(state) {
      const t = state.simT;
      const H = state.H;
      const g = state.g;
      const y = Math.max(0, H - 0.5 * g * t * t);
      const v = g * t;
      const tFlight = Math.sqrt((2 * H) / g);
      const t1 = state.h1 < H ? Math.sqrt((2 * (H - state.h1)) / g) : 0;
      const t2 = state.h2 < H ? Math.sqrt((2 * (H - state.h2)) / g) : 0;
      const dtGate = Math.abs(t2 - t1);

      return {
        metrics: [
          { label: 'Süre', value: fmt(t, 2), unit: 's' },
          { label: 'Yükseklik', value: fmt(y, 2), unit: 'm' },
          { label: 'Anlık Hız', value: fmt(v, 2), unit: 'm/s' },
          { label: 'Toplam Uçuş Süresi', value: fmt(tFlight, 2), unit: 's' },
          { label: 'Kapı Süresi', value: fmt(dtGate, 3), unit: 's' }
        ],
        headers: ['H (m)', 'g (m/s²)', 't (s)', 'y (m)', 'v (m/s)', 'Δt_kapı (s)'],
        row: [fmt(H, 1), fmt(g, 2), fmt(t, 2), fmt(y, 2), fmt(v, 2), fmt(dtGate, 3)],
        plot: {
          title: 'Hız - Zaman Grafiği',
          xLabel: 't (s)',
          yLabel: 'Hız (m/s)',
          xMin: 0,
          xMax: tFlight,
          yMin: 0,
          yMax: Math.max(20, Math.ceil(g * tFlight / 5) * 5),
          color: PALETTE.emerald,
          curveFn: (tt) => g * tt,
          point: { x: t, y: v }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.1.3 — İki Boyutta Sabit İvmeli Hareket (Yatay Atış)
   * ========================================================================= */
  {
    code: 'FİZ.11.1.3',
    photogateX: s => s.v0x * s.simT,
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    supports3D: true,
    title: 'İki Boyutta Sabit İvmeli Hareket: Yatay İlk Hız',
    skill: 'FBAB8 • İki Boyutta Hareketin Bağımsızlığı',
    outcome: 'Yalnızca yer çekimi etkisindeki hareketi yatayda sabit hızlı ve düşeyde sabit ivmeli hareketin bileşimi olarak modeller.',
    context: 'Aynı yükseklikten biri yatay ilk hızla harekete başlayan (A), diğeri serbest bırakılan (B) iki kürenin düşey konumlarını ve yere ulaşma zamanlarını karşılaştırın.',
    steps: [
      'Tahmin Et: Aynı yükseklikten yatayda daha hızlı fırlatılan bir cisim havada daha uzun süre mi kalır, yoksa yalnızca daha uzağa mı düşer?',
      'Gözle: Kule yüksekliğini sabit tutup yatay ilk hızı değiştir; uçuş süresi, menzil ve yatay/düşey hız bileşenlerini kaydet.',
      'Açıkla: Yatay ve düşey bileşenler için hangi ilişkiyi önerirsin? İki farklı atıştan kanıt kullan.'
    ],
    misconception: 'Yatayda daha hızlı fırlatılan cisim havada daha uzun süre kalır yanılgısı; uçuş süresi yalnızca düşey yüksekliğe ve yer çekimi ivmesine bağlıdır.',
    boundary: 'Hava sürtünmesi ve Dünya’nın eğriliği ihmal edilmiştir; yatayda ivme sıfır, düşeyde yer çekimi ivmesi etkilidir.',
    legend: [
      { color: PALETTE.red, label: 'Yatay Hız' },
      { color: PALETTE.blue, label: 'Düşey Hız' },
      { color: PALETTE.emerald, label: 'Bileşke Hız' },
      { color: PALETTE.amber, label: 'Eş Yükseklik' }
    ],
    controls: [
      { id: 'v0x', label: 'Yatay İlk Hız', min: 5, max: 32, step: 1, default: 18, unit: 'm/s' },
      { id: 'H', label: 'Kule Yüksekliği', min: 15, max: 55, step: 1, default: 35, unit: 'm' },
      { id: 'g', label: 'Yer Çekimi', min: 1.6, max: 15, step: 0.01, default: 10.0, unit: 'm/s²' }
    ],
    presets: [
      { label: 'Yatay İlk Hız', values: { v0x: 18, H: 35, g: 10 } },
      { label: 'Uzak Menzil', values: { v0x: 30, H: 35, g: 10 } },
      { label: 'Alçak Kule', values: { v0x: 20, H: 20, g: 10 } }
    ],
    probe: {
      question: 'Aynı H yüksekliğinden A cismi 20 m/s yatay hızla fırlatılırken B cismi serbest bırakılıyor. Hava direnci önemsizse yere ulaşma süreleri t_A ve t_B nasıl ilişkilidir?',
      options: ['Aynı anda ulaşırlar.', 'Kütlelere bağlıdır.', 'B önce ulaşır.', 'A önce ulaşır.'],
      correct: 0,
      explanation: 'Yatay ve düşey hareketler birbirinden bağımsızdır. Her iki cismin de düşey ilk hızı sıfır ve düşey ivmesi aynı olduğundan yere aynı sürede ulaşırlar.'
    },
    onControlChange(state) {
      state.simT = 0;
      state.pauseT = 0;
      state.finished = false;
    },
    init(state) {
      state.simT = 0;
      state.pauseT = 0;
      state.finished = false;
    },
    update(state, dt) {
      const tFlight = Math.sqrt((2 * state.H) / state.g);
      if (state.simT < tFlight) {
        state.simT = Math.min(tFlight, state.simT + dt);
      }
      if (state.simT >= tFlight) {
        state.simT = tFlight;
        state.finished = true;
      }
    },
    render2D(lab, state) {
      const tFlight = Math.sqrt((2 * state.H) / state.g);
      const R = state.v0x * tFlight;
      // Reserve space for the complete velocity triangle at the landing point.
      const vScale = .42;
      const worldW = Math.max(95, R + 32 + state.v0x * vScale);
      const below = state.g * tFlight * vScale + worldW * .055;
      const above = state.H + worldW * .075;
      lab.setView((R + state.v0x * vScale - 11) / 2, (above - below) / 2, worldW, '', above + below);
      lab.drawStudioBay({ mode: 'mechanics' });

      const ctx = lab.ctx;
      const c = lab.colors;
      const t = state.simT;
      const xA = state.v0x * t;
      const y = Math.max(0, state.H - 0.5 * state.g * t * t);
      const vx = state.v0x;
      const vy = -state.g * t;

      lab.drawLabBench(0, -18, worldW, { thickness: worldW * 0.028, ticks: true });

      // The comparison screen marks equal heights for the launched and dropped balls.
      const screenTL = lab.toScreen(-5.3, state.H);
      const screenBR = lab.toScreen(R, 0);
      const plateW = screenBR.x - screenTL.x;
      if (plateW > 35) {
        ctx.save();
        const panel = ctx.createLinearGradient(0, screenTL.y, 0, screenBR.y);
        panel.addColorStop(0, lab.isDark ? '#19333d' : '#ebf4f4');
        panel.addColorStop(1, lab.isDark ? '#152629' : '#dbeae8');
        ctx.fillStyle = panel;
        ctx.fillRect(screenTL.x, screenTL.y, plateW, screenBR.y - screenTL.y);
        ctx.strokeStyle = lab.isDark ? '#34505a' : '#b2c7c9';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        for (let level = 0; level <= 4; level++) {
          const py = lab.toScreen(0, state.H * level / 4).y;
          ctx.moveTo(screenTL.x, py);
          ctx.lineTo(screenBR.x, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Launch tower anchor plinth, optical start gate & cushioned landing target mat
      ctx.save();
      const baseL = lab.toScreen(-11.8, 0);
      const baseR = lab.toScreen(-0.4, 0);
      const baseW = Math.max(24, baseR.x - baseL.x);
      const plinthG = ctx.createLinearGradient(0, baseL.y - 8, 0, baseL.y + 2);
      plinthG.addColorStop(0, lab.isDark ? '#64748b' : '#94a3b8');
      plinthG.addColorStop(0.5, lab.isDark ? '#334155' : '#64748b');
      plinthG.addColorStop(1, lab.isDark ? '#0f172a' : '#334155');
      ctx.fillStyle = plinthG;
      ctx.beginPath();
      ctx.roundRect(baseL.x, baseL.y - 7, baseW, 8, [3, 3, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? 'rgba(203, 213, 225, 0.45)' : 'rgba(30, 41, 59, 0.42)';
      ctx.lineWidth = 1;
      ctx.stroke();
      for (let bi = 0; bi < 6; bi++) {
        const bx = baseL.x + 6 + ((baseW - 12) * bi) / 5;
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(bx, baseL.y - 3, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
      // Cushioned landing target strip centered at predicted range R
      const padL = lab.toScreen(Math.max(1.5, R - 4.4), 0);
      const padR = lab.toScreen(R + 4.4, 0);
      const padW = Math.max(28, padR.x - padL.x);
      const padG = ctx.createLinearGradient(0, padL.y - 6, 0, padL.y);
      padG.addColorStop(0, lab.isDark ? '#1e293b' : '#475569');
      padG.addColorStop(1, lab.isDark ? '#0f172a' : '#1e293b');
      ctx.fillStyle = padG;
      ctx.beginPath();
      ctx.roundRect(padL.x, padL.y - 6, padW, 6, [3, 3, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? 'rgba(56, 189, 248, 0.6)' : 'rgba(14, 165, 233, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      for (let si = -3; si <= 3; si++) {
        const sx = (padL.x + padR.x) * 0.5 + (si / 3.4) * (padW * 0.46);
        ctx.strokeStyle = si === 0 ? '#f59e0b' : 'rgba(226, 232, 240, 0.55)';
        ctx.lineWidth = si === 0 ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(sx, padL.y - 6);
        ctx.lineTo(sx, padL.y - (si === 0 ? 0.5 : 2.5));
        ctx.stroke();
      }
      // Two low-profile bench photogate reference stanchions
      for (const gx of [Math.max(3, R * 0.35), Math.max(6, R * 0.7)]) {
        const gp = lab.toScreen(gx, 0);
        ctx.fillStyle = lab.isDark ? '#475569' : '#64748b';
        ctx.fillRect(gp.x - 4, gp.y - 18, 8, 18);
        ctx.fillStyle = lab.isDark ? '#0f172a' : '#1e293b';
        ctx.fillRect(gp.x - 2, gp.y - 16, 4, 13);
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(gp.x, gp.y - 15, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Realistic steel-truss launch tower & launcher platform on bench
      const pTL = lab.toScreen(-11, state.H);
      const pBR = lab.toScreen(-1.2, 0);
      ctx.save();
      const tGrad = ctx.createLinearGradient(pTL.x, 0, pBR.x, 0);
      tGrad.addColorStop(0, lab.isDark ? '#1e293b' : '#cbd5e1');
      tGrad.addColorStop(0.5, lab.isDark ? '#0f172a' : '#f1f5f9');
      tGrad.addColorStop(1, lab.isDark ? '#1e293b' : '#94a3b8');
      ctx.fillStyle = tGrad;
      ctx.fillRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y);

      // Steel X-bracing trusses inside launch tower
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.38)' : 'rgba(71, 85, 105, 0.38)';
      ctx.lineWidth = 1.5;
      const bays = Math.max(3, Math.round(state.H / 7));
      for (let bi = 0; bi < bays; bi++) {
        const y0 = (state.H * bi) / bays;
        const y1 = (state.H * (bi + 1)) / bays;
        const bL0 = lab.toScreen(-10.7, y0);
        const bR0 = lab.toScreen(-1.5, y0);
        const bL1 = lab.toScreen(-10.7, y1);
        const bR1 = lab.toScreen(-1.5, y1);
        ctx.beginPath();
        ctx.moveTo(bL0.x, bL0.y); ctx.lineTo(bR1.x, bR1.y);
        ctx.moveTo(bR0.x, bR0.y); ctx.lineTo(bL1.x, bL1.y);
        ctx.moveTo(bL0.x, bL0.y); ctx.lineTo(bR0.x, bR0.y);
        ctx.stroke();
      }
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y);

      // Spring-plunger horizontal launcher barrel at top of tower
      const pBarL = lab.toScreen(-8.5, state.H + 1.6);
      const pBarR = lab.toScreen(-0.4, state.H + 1.6);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.6;
      ctx.fillRect(pBarL.x, pBarL.y - 5, pBarR.x - pBarL.x, 10);
      ctx.strokeRect(pBarL.x, pBarL.y - 5, pBarR.x - pBarL.x, 10);
      ctx.restore();

      lab.drawLabBench(state.H, -11.8, 0.4, { thickness: worldW * 0.017, ticks: false });
      ctx.save();

      // Full parabolic trajectory preview
      ctx.strokeStyle = PALETTE.emerald;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      for (let i = 0; i <= 50; i++) {
        const ti = (tFlight * i) / 50;
        const px = state.v0x * ti;
        const py = Math.max(0, state.H - 0.5 * state.g * ti * ti);
        const sp = lab.toScreen(px, py);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Landing target pad & range marker on ground
      const pR = lab.toScreen(R, 0);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(pR.x - 14, pR.y - 4, 28, 4);
      ctx.fillStyle = PALETTE.emerald;
      ctx.beginPath();
      ctx.arc(pR.x, pR.y - 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      lab.queueLabel('R', R, -3.5, { color: PALETTE.emerald });

      // Stroboscopic motion trails (fading ghost spheres every 0.25 s for both A & B)
      for (let ts = 0; ts < t; ts += 0.25) {
        const ys = state.H - 0.5 * state.g * ts * ts;
        if (ys < 0) break;
        const fade = 0.16 + 0.44 * (ts / Math.max(0.25, t));
        const pSA = lab.toScreen(state.v0x * ts, ys);
        const pSB = lab.toScreen(-2.2, ys);

        ctx.globalAlpha = fade;
        ctx.fillStyle = PALETTE.indigo;
        ctx.beginPath();
        ctx.arc(pSA.x, pSA.y, 5.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = PALETTE.slate;
        ctx.beginPath();
        ctx.arc(pSB.x, pSB.y, 5.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(pSA.x, pSA.y, 5.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // Horizontal laser alignment line connecting B and A at identical height y
      if (xA > 0.5) {
        lab.drawLightRay(-2.2, y, xA, y, { color: PALETTE.amber, dashed: true });
      }

      const bodyMinPx = lab.width < 440 ? 6.0 : 9.2;
      lab.drawMechanicsBody(-2.2, y, 0, { color: '#64748b', minPx: bodyMinPx, disk: true, label: 'B' });
      lab.drawMechanicsBody(xA, y, 0, { color: '#6366f1', minPx: bodyMinPx, disk: true, label: 'A' });
      lab.registerHandle('H_drag', -2.2, state.H, (_wx, wy) => {
        state.H = clamp(Math.round(wy), 15, 55);
        state.simT = 0;
        state.pauseT = 0;
        state.finished = false;
        state.syncUI?.();
      }, { color: PALETTE.amber, hint: 'H' });
      lab.registerScrubHandle('v0x_drag', -0.4, state.H + 1.6, (dx, _dy, startVal) => {
        const base = Number.isFinite(startVal) ? startVal : state.v0x;
        state.v0x = clamp(Math.round(base + dx * 0.12), 5, 32);
        state.simT = 0;
        state.pauseT = 0;
        state.finished = false;
        state.syncUI?.();
      }, { color: PALETTE.red, hint: 'v_0x', getValue: () => state.v0x });

      // Velocity vectors on A (v_x, v_y, v) and B (v_y)
      lab.drawVector(xA + 0.55, y, vx * vScale, 0, { color: PALETTE.red, label: 'v_x' });
      if (Math.abs(vy) > 0.4) {
        lab.drawVector(xA, y - 0.55, 0, vy * vScale, { color: PALETTE.blue, label: 'v_y' });
        lab.drawVector(xA + 0.42, y - 0.42, vx * vScale, vy * vScale, { color: PALETTE.emerald, label: 'v' });
        lab.drawVector(-2.2, y - 0.55, 0, vy * vScale, { color: PALETTE.blue, label: 'v_y' });
      }
    },
    measure(state) {
      const t = state.simT;
      const tFlight = Math.sqrt((2 * state.H) / state.g);
      const R = state.v0x * tFlight;
      const x = state.v0x * t;
      const y = Math.max(0, state.H - 0.5 * state.g * t * t);
      const vy = -state.g * t;
      const vMag = Math.hypot(state.v0x, vy);

      return {
        metrics: [
          { label: 'Süre', value: fmt(t, 2), unit: 's' },
          { label: 'Toplam Uçuş Süresi', value: fmt(tFlight, 2), unit: 's' },
          { label: 'Menzil', value: fmt(R, 1), unit: 'm' },
          { label: 'Yatay Hız', value: fmt(state.v0x, 1), unit: 'm/s' },
          { label: 'Düşey Hız (yukarı +)', value: fmt(vy, 1), unit: 'm/s' },
          { label: 'Sürat', value: fmt(vMag, 1), unit: 'm/s' }
        ],
        headers: ['v₀ₓ (m/s)', 'H (m)', 'tᵤ (s)', 'R (m)', 'x (m)', 'y (m)'],
        row: [fmt(state.v0x, 1), fmt(state.H, 1), fmt(tFlight, 2), fmt(R, 1), fmt(x, 1), fmt(y, 1)],
        plot: {
          title: 'Yörünge Grafiği',
          xLabel: 'x (m)',
          yLabel: 'Yükseklik (m)',
          xMin: 0,
          xMax: Math.max(20, Math.ceil(R / 5) * 5),
          yMin: 0,
          yMax: Math.ceil(state.H / 5) * 5,
          color: PALETTE.emerald,
          curveFn: (xx) => Math.max(0, state.H - (state.g * xx * xx) / (2 * state.v0x * state.v0x)),
          point: { x, y }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([0.8, 4.1, 9.0], [0, 1.42, 0]);
      addBench(vp, 8.6, 2.75, 0);
      const root = new THREE.Group();
      vp.simRoot.add(root);

      const frame = pbrMat(vp, 'darkSteel');
      const steel = pbrMat(vp, 'steel');
      const brass = pbrMat(vp, 'brass');
      const cast = pbrMat(vp, 'castIron');
      const copper = pbrMat(vp, 'copper');
      const rubber = customMat(vp, { color: 0x1e293b, roughness: 0.88, metalness: 0.06 });
      const redMat = customMat(vp, { color: 0xdc2626, roughness: 0.35, metalness: 0.2 });
      const greenLed = customMat(vp, { color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.1 });
      const amberLed = customMat(vp, { color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.95 });
      const box = (w, h, d, material, x, y, z, parent = root) => {
        const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w, h, d)), material);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
      };
      const cyl = (rt, rb, h, seg, material, x, y, z, parent = root, rx = 0, rz = 0) => {
        const mesh = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(rt, rb, h, seg)), material);
        mesh.position.set(x, y, z);
        if (rx) mesh.rotation.x = rx;
        if (rz) mesh.rotation.z = rz;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
      };
      const startX = -3.1;
      const laneZ = 0.47;

      // Grounding contact ambient occlusion shadows
      addContactAO(vp, root, startX - 0.4, 0.004, 0.15, 1.62, 2.02);
      addContactAO(vp, root, 0.30, 0.004, 0, 7.22, 0.84);
      addContactAO(vp, root, startX, 0.004, laneZ, 0.90, 0.72);

      // Tower baseplate, leveling lugs, anchor bolts and telescoping post collars
      box(1.30, 0.10, 1.71, frame, startX - 0.4, 0.05, 0.15);
      const boltGeo = vp.track(new THREE.CylinderGeometry(0.036, 0.04, 0.032, 6));
      for (const sx of [-0.56, 0.56]) {
        for (const sz of [-0.74, 0.74]) {
          const bolt = new THREE.Mesh(boltGeo, brass);
          bolt.position.set(startX - 0.4 + sx, 0.116, 0.15 + sz);
          bolt.castShadow = bolt.receiveShadow = true;
          root.add(bolt);
          box(0.14, 0.036, 0.14, rubber, startX - 0.4 + sx * 1.15, 0.018, 0.15 + sz * 1.13);
        }
      }

      // Fixed rear vertical height-scale mast clearing the moving launch carriage
      box(0.07, 3.08, 0.12, cast, startX - 1.09, 1.59, 0.15);
      box(0.014, 2.94, 0.09, pbrMat(vp, 'ruler'), startX - 1.048, 1.60, 0.15);
      box(0.13, 0.055, 0.17, brass, startX - 1.09, 3.155, 0.15);
      for (const hy of [0.5, 1.0, 1.5, 2.0, 2.5, 3.0]) {
        box(0.05, 0.018, 0.16, brass, startX - 1.055, hy, 0.15);
      }

      // Flat scoring mat and a narrow row of height-comparison fiducials.
      const mat = customMat(vp, { color: 0x26474c, roughness: 0.91 });
      const markings = customMat(vp, { color: 0x9ac5c9, roughness: 0.76 });
      box(6.94, 0.042, 0.78, mat, 0.30, 0.021, 0);
      box(6.72, 0.005, 0.018, markings, 0.30, 0.046, -0.32);
      box(6.72, 0.005, 0.018, markings, 0.30, 0.046, 0.32);
      for (let tick = 0; tick <= 40; tick++) {
        const tx = -3.12 + 6.83 * tick / 40;
        const length = tick % 5 === 0 ? 0.15 : 0.06;
        box(0.013, 0.005, length, markings, tx, 0.046, 0.31 - length / 2);
      }
      const backdrop = new THREE.Group();
      const grid = [];
      for (let level = 0; level <= 4; level++) {
        grid.push(0, 0, 0, 0, 0, 0);
      }
      const guideGeometry = vp.track(new THREE.BufferGeometry());
      guideGeometry.setAttribute('position', new THREE.Float32BufferAttribute(grid, 3));
      const heightLines = new THREE.LineSegments(guideGeometry, vp.track(new THREE.LineBasicMaterial({
        color: 0x79aeb9, transparent: true, opacity: 0.48
      })));
      heightLines.frustumCulled = false;
      backdrop.add(heightLines);
      root.add(backdrop);

      // Free-fall impact pad with rubber bullseye and brass target ring
      box(0.65, 0.055, 0.48, frame, startX, 0.0275, laneZ);
      cyl(0.19, 0.20, 0.014, 24, rubber, startX, 0.058, laneZ);
      const targetRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.16, 0.014, 10, 28)), brass);
      targetRing.rotation.x = Math.PI / 2;
      targetRing.position.set(startX, 0.064, laneZ);
      targetRing.castShadow = targetRing.receiveShadow = true;
      root.add(targetRing);
      box(0.035, 0.024, 0.46, brass, startX - 0.30, 0.062, laneZ);
      box(0.035, 0.024, 0.46, brass, startX + 0.30, 0.062, laneZ);

      // Sliding range marker stop with index knob and target fin
      const stop = box(0.18, 0.06, 0.6, brass, 0, 0.06, 0);
      cyl(0.032, 0.032, 0.055, 12, cast, 0, 0.048, 0.30, stop);
      box(0.025, 0.11, 0.06, redMat, 0, 0.065, -0.28, stop);

      const posts = [];
      for (const x of [startX - 0.84, startX - 0.20]) {
        for (const z of [-0.57, 0.78]) {
          const post = box(0.082, 1, 0.082, steel, x, 0, z);
          posts.push(post);
          box(0.15, 0.055, 0.15, cast, x, 0.125, z);
          cyl(0.066, 0.072, 0.05, 12, brass, x, 0.172, z);
        }
      }
      const braceGeometry = vp.track(new THREE.CylinderGeometry(0.022, 0.022, 1, 8));
      const braces = Array.from({ length: 4 }, () => {
        const brace = new THREE.Mesh(braceGeometry, steel);
        brace.castShadow = true;
        brace.receiveShadow = true;
        root.add(brace);
        return brace;
      });
      const launch = new THREE.Group();
      root.add(launch);
      box(1.05, 0.15, 1.56, frame, -0.43, 0, 0.09, launch);
      box(1.07, 0.04, 0.045, brass, -0.43, 0.0, -0.69, launch);
      box(1.07, 0.04, 0.045, brass, -0.43, 0.0, 0.87, launch);
      for (const lx of [-0.84, -0.20]) {
        for (const lz of [-0.57, 0.78]) {
          cyl(0.068, 0.068, 0.075, 12, brass, lx, -0.105, lz, launch);
        }
      }
      const barrel = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 0.56, 20)), brass);
      barrel.rotation.z = -Math.PI / 2;
      barrel.position.set(-0.29, 0.20, 0);
      barrel.castShadow = true;
      barrel.receiveShadow = true;
      launch.add(barrel);
      box(0.46, 0.12, 0.24, cast, -0.32, 0.11, 0, launch);
      cyl(0.155, 0.155, 0.10, 18, cast, -0.62, 0.20, 0, launch, 0, Math.PI / 2);
      cyl(0.026, 0.026, 0.24, 10, steel, -0.76, 0.20, 0, launch, 0, Math.PI / 2);
      const pullKnob = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.055, 14, 12)), redMat);
      pullKnob.position.set(-0.88, 0.20, 0);
      pullKnob.castShadow = pullKnob.receiveShadow = true;
      launch.add(pullKnob);
      cyl(0.162, 0.162, 0.065, 20, copper, -0.42, 0.20, 0, launch, 0, Math.PI / 2);
      cyl(0.162, 0.162, 0.065, 20, copper, -0.18, 0.20, 0, launch, 0, Math.PI / 2);
      cyl(0.166, 0.152, 0.055, 20, steel, -0.02, 0.20, 0, launch, 0, Math.PI / 2);
      box(0.04, 0.24, 0.035, cast, -0.06, 0.26, -0.17, launch);
      box(0.04, 0.24, 0.035, cast, -0.06, 0.26, 0.17, launch);
      box(0.055, 0.04, 0.38, cast, -0.06, 0.39, 0, launch);
      const muzzleLed = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.024, 10, 8)), greenLed);
      muzzleLed.position.set(-0.06, 0.425, 0);
      launch.add(muzzleLed);

      // Simultaneous vertical drop solenoid assembly
      box(0.47, 0.26, 0.21, steel, -0.09, 0.40, laneZ + 0.26, launch);
      box(0.13, 0.25, 0.11, brass, 0, 0.54, laneZ, launch);
      cyl(0.085, 0.085, 0.16, 16, copper, 0, 0.40, laneZ + 0.10, launch, Math.PI / 2, 0);
      box(0.17, 0.045, 0.15, cast, 0, 0.67, laneZ, launch);
      const dropLed = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.024, 10, 8)), amberLed);
      dropLed.position.set(-0.09, 0.548, laneZ + 0.26);
      launch.add(dropLed);

      const ballR = 0.13;
      const sphere = vp.track(new THREE.SphereGeometry(ballR, 22, 18));
      const ballA = new THREE.Mesh(sphere, vp.track(new THREE.MeshStandardMaterial({ color: 0x6949db, roughness: 0.27 })));
      const ballB = new THREE.Mesh(sphere, pbrMat(vp, 'steel'));
      ballA.castShadow = ballA.receiveShadow = true;
      ballB.castShadow = ballB.receiveShadow = true;
      root.add(ballA, ballB);
      const ballAAO = addContactAO(vp, root, startX, 0.061, 0, 0.34, 0.34);
      addContactAO(vp, root, startX, 0.069, laneZ, 0.32, 0.32);

      const makeLine = (color, count, opacity) => {
        const geometry = vp.track(new THREE.BufferGeometry());
        geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
        const line = new THREE.Line(geometry, vp.track(new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity })));
        line.frustumCulled = false;
        root.add(line);
        return line;
      };
      const guide = makeLine(0x4d7792, 97, 0.5);
      const trail = makeLine(0x168eaa, 97, 1);
      const hLine = makeLine(0xae5c0a, 2, 1);
      const display = addInstrumentDisplay(vp, root, [2.27, 1.62, 0.52], 2.43, 0.74);
      for (const dx of [1.48, 3.06]) {
        box(0.30, 0.045, 0.22, cast, dx, 0.0225, 0.50);
        cyl(0.022, 0.026, 1.21, 12, steel, dx, 0.65, 0.50);
        cyl(0.036, 0.036, 0.045, 12, brass, dx, 1.22, 0.50);
        box(0.18, 0.036, 0.07, brass, dx, 1.255, 0.50);
        addContactAO(vp, root, dx, 0.004, 0.50, 0.42, 0.32);
      }
      cyl(0.015, 0.015, 1.56, 10, frame, 2.27, 0.58, 0.50, root, 0, Math.PI / 2);

      const arrowVx = vp.makeArrow3D(0xe44743, 0.024);
      const arrowVy = vp.makeArrow3D(0x236bd5, 0.024);
      const arrowV = vp.makeArrow3D(0x098f68, 0.03);
      const _simPtLight = new THREE.PointLight(0xfff7ed, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      root.add(_simPtLight);
      return { THREE, startX, laneZ, ballR, posts, braces, launch, stop, ballA, ballB, ballAAO, guide, trail, hLine, heightLines, display, arrowVx, arrowVy, arrowV };
    },
    update3D(vp, ctx, state) {
      if (!ctx?.ballA) return;
      const { H, g, v0x } = state;
      const flight = Math.sqrt(2 * H / g);
      const t = Math.min(state.simT, flight);
      const range = v0x * flight;
      const scale = Math.min(6.56 / range, 3.05 / H);
      const datum = 0.055 + ctx.ballR;
      const x = ctx.startX + v0x * t * scale;
      const y = datum + Math.max(0, H - 0.5 * g * t ** 2) * scale;
      const top = datum + H * scale;
      const towerTop = top - 0.2;
      ctx.launch.position.set(ctx.startX, towerTop, 0);
      for (const post of ctx.posts) {
        post.position.y = (towerTop + 0.10) / 2;
        post.scale.y = towerTop - 0.10;
      }
      ctx.braces.forEach((brace, i) => {
        const z = i < 2 ? -0.57 : 0.78;
        const tier = i % 2;
        const y1 = 0.10 + (towerTop - 0.10) * tier / 2;
        const y2 = 0.10 + (towerTop - 0.10) * (tier + 1) / 2;
        orientCylinderSegment(ctx.THREE, brace, ctx.startX - 0.84, y1, z, ctx.startX - 0.20, y2, z);
      });
      ctx.stop.position.x = ctx.startX + range * scale;
      ctx.ballA.position.set(x, y, 0);
      ctx.ballB.position.set(ctx.startX, y, ctx.laneZ);
      if (ctx.ballAAO) ctx.ballAAO.position.x = x;
      const hPos = ctx.hLine.geometry.attributes.position;
      hPos.setXYZ(0, ctx.startX, y, ctx.laneZ);
      hPos.setXYZ(1, x, y, 0);
      hPos.needsUpdate = true;
      const updateArc = (line, time) => {
        const pos = line.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const tau = (i / (pos.count - 1)) * time;
          pos.setXYZ(i, ctx.startX + v0x * tau * scale, datum + Math.max(0, H - 0.5 * g * tau ** 2) * scale, 0);
        }
        pos.needsUpdate = true;
      };
      const geometryKey = `${H}|${g}|${v0x}`;
      if (ctx.geometryKey !== geometryKey) {
        const grid = ctx.heightLines.geometry.attributes.position;
        for (let level = 0; level <= 4; level++) {
          const y = datum + H * scale * level / 4;
          grid.setXYZ(level * 2, ctx.startX - 0.25, y, -0.4);
          grid.setXYZ(level * 2 + 1, ctx.startX + range * scale, y, -0.4);
        }
        grid.needsUpdate = true;
        updateArc(ctx.guide, flight);
        ctx.geometryKey = geometryKey;
      }
      updateArc(ctx.trail, t);
      ctx.trail.visible = t > 0.035;
      const vectorScale = Math.min(0.052, 1.20 / Math.max(v0x, Math.abs(g * t)));
      const vx = v0x * vectorScale;
      const vy = -g * t * vectorScale;
      ctx.arrowVx.set([x, y, 0], [vx, 0, 0]);
      ctx.arrowVy.set([x, y, 0], [0, vy, 0]);
      ctx.arrowV.set([x, y, 0], [vx, vy, 0]);
      ctx.display.paint(`${fmt(H, 0)}|${fmt(range, 1)}|${fmt(t, 1)}`, pen => {
        pen.fillStyle = '#94d7e8';
        pen.font = '600 33px system-ui';
        pen.fillText(`Eş yükseklik · t = ${fmt(t, 1)} s`, 25, 58);
        pen.fillStyle = '#ebf7fa';
        pen.font = '600 36px system-ui';
        pen.fillText(`H ${fmt(H, 0)} m    R ${fmt(range, 1)} m`, 25, 115);
      });
    },
    render3D(vp, state) {
      if (!vp._ctx3D) vp._ctx3D = this.setup3D(vp, state);
      this.update3D(vp, vp._ctx3D, state);
    }
  }
];
