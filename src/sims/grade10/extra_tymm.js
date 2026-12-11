/**
 * TYMM 10. Sınıf Fizik — Ek Resmi MEB TYMM Simülasyonları (13 Modül)
 * FİZ.10.1.3, FİZ.11.1.2, FİZ.10.2.2, FİZ.10.2.3, FİZ.10.2.5,
 * FİZ.10.3.2, FİZ.10.3.4, FİZ.10.3.6, FİZ.10.3.7,
 * FİZ.10.4.3, FİZ.10.4.4, FİZ.10.4.5, FİZ.10.4.7
 */
import { CONST, clamp, deg2rad, rad2deg, fmt, sci, waterWaveRefraction, craneLift, seismicTravel, seismicSignalAt, stringPulse, constantAcceleration } from '../../core/math.js';
import { SURFACE_AMPLITUDE, surfaceWaveParticle } from './wave_media.js';
import { PALETTE, drawRichText } from '../../core/canvas2d.js';

const _rcdHumanAssets = {
  normal: { src: 'assets/rcd_human.svg', img: null, loaded: false, failed: false },
  shock: { src: 'assets/rcd_human_shock.svg', img: null, loaded: false, failed: false }
};
function _loadRcdVariant(key, lab) {
  const entry = _rcdHumanAssets[key];
  if (!entry || entry.failed || typeof Image !== 'function') return null;
  if (!entry.img) {
    const img = new Image();
    img.onload = () => {
      entry.loaded = true;
      lab?.onMaterialReady?.();
    };
    img.onerror = () => {
      entry.failed = true;
    };
    img.src = entry.src;
    entry.img = img;
  }
  return (entry.loaded || (entry.img.complete && entry.img.naturalWidth > 0)) ? entry.img : null;
}
function getRcdHumanImage(lab, shocked = false) {
  if (typeof Image !== 'function') return null;
  const normalImg = _loadRcdVariant('normal', lab);
  if (!shocked) return normalImg;
  return _loadRcdVariant('shock', lab) || normalImg;
}
function _prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Helper: draw crisp metallic circuit wire polyline */
function resistorNetwork({ V, R1, R2, R3, conn }) {
  const branchR = 1 / (1 / R2 + 1 / R3);
  if (conn === 'series') {
    const Req = R1 + R2 + R3;
    const I = V / Req;
    return { Req, I, currents: [I, I, I], voltages: [I * R1, I * R2, I * R3] };
  }
  if (conn === 'parallel') {
    const Req = 1 / (1 / R1 + 1 / branchR);
    return { Req, I: V / Req, currents: [V / R1, V / R2, V / R3], voltages: [V, V, V] };
  }
  const Req = R1 + branchR;
  const I = V / Req;
  const vBranch = I * branchR;
  return { Req, I, currents: [I, vBranch / R2, vBranch / R3], voltages: [I * R1, vBranch, vBranch] };
}

function leakageCircuit(state, bodyResistance = state.R_body) {
  const hasFault = Number(state.fault) === 1;
  const hasGround = Number(state.ground) === 1;
  const hasRCD = Number(state.rcd) === 1;
  const conductance = 1 / bodyResistance + (hasGround ? 1 / 4 : 0);
  const prospectiveVoltage = hasFault ? 220 / (1 + 10 * conductance) : 0;
  const prospectiveLeak = prospectiveVoltage * conductance;
  const tripped = hasRCD && prospectiveLeak >= 0.030;
  const voltage = tripped ? 0 : prospectiveVoltage;
  return { hasFault, hasGround, hasRCD, tripped, voltage, prospectiveLeak,
    leakMa: voltage * conductance * 1000, bodyMa: voltage / bodyResistance * 1000,
    prospectiveBodyMa: prospectiveVoltage / bodyResistance * 1000 };
}

function drawWire(lab, pts, color = null, width = 2.8) {
  const ctx = lab.ctx;
  ctx.save();
  ctx.strokeStyle = color || lab.colors.metal;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach(([wx, wy], i) => {
    const p = lab.toScreen(wx, wy);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.restore();
}

/** Helper: draw animated current carrier dots along a polyline */
function drawCarrierDots(lab, pts, phase, spacingWorld = 0.9, color = PALETTE.amber, radius = 3.5) {
  const ctx = lab.ctx;
  const segs = [];
  let totalLen = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len > 1e-4) {
      segs.push({ x1, y1, x2, y2, len, start: totalLen });
      totalLen += len;
    }
  }
  if (totalLen < 1e-3) return;
  const offset = ((phase % spacingWorld) + spacingWorld) % spacingWorld;
  ctx.save();
  for (let d = offset; d < totalLen; d += spacingWorld) {
    for (const s of segs) {
      if (d >= s.start && d <= s.start + s.len) {
        const u = (d - s.start) / s.len;
        const sp = lab.toScreen(s.x1 + (s.x2 - s.x1) * u, s.y1 + (s.y2 - s.y1) * u);
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, radius * 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, radius, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
  }
  ctx.restore();
}

/** Helper: draw 3D ceramic/metallic axial resistor centered at (wx, wy) */
function drawResistorH(lab, wx, wy, halfLen, color, label) {
  const ctx = lab.ctx;
  const pL = lab.toScreen(wx - halfLen, wy);
  const pR = lab.toScreen(wx + halfLen, wy);
  const w = pR.x - pL.x;
  const cy = pL.y;
  const bodyW = w * 0.76;
  const bodyX = (pL.x + pR.x) * 0.5 - bodyW * 0.5;
  const bodyH = 18;

  ctx.save();
  // Tinned axial leads
  ctx.strokeStyle = lab.colors.metalLight;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(pL.x, cy);
  ctx.lineTo(pR.x, cy);
  ctx.stroke();

  // Subtle drop shadow + 3D cylindrical ceramic barrel
  ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 2;
  const cerGrad = ctx.createLinearGradient(0, cy - bodyH * 0.5, 0, cy + bodyH * 0.5);
  cerGrad.addColorStop(0, '#fef3c7');
  cerGrad.addColorStop(0.3, '#e7d5b5');
  cerGrad.addColorStop(0.75, '#b89f78');
  cerGrad.addColorStop(1, '#785a32');
  ctx.fillStyle = cerGrad;
  ctx.beginPath();
  ctx.roundRect(bodyX, cy - bodyH * 0.5, bodyW, bodyH, 5);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Color-coded anodized accent bands & end caps
  ctx.fillStyle = color;
  ctx.fillRect(bodyX + bodyW * 0.18, cy - bodyH * 0.46, 4.5, bodyH * 0.92);
  ctx.fillRect(bodyX + bodyW * 0.38, cy - bodyH * 0.46, 4.5, bodyH * 0.92);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(bodyX + bodyW * 0.56, cy - bodyH * 0.46, 4.0, bodyH * 0.92);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(bodyX + bodyW * 0.76, cy - bodyH * 0.46, 3.8, bodyH * 0.92);

  // Specular top highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.fillRect(bodyX + 4, cy - bodyH * 0.36, bodyW - 8, 2.2);

  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(bodyX, cy - bodyH * 0.5, bodyW, bodyH, 5);
  ctx.stroke();

  if (label) {
    ctx.fillStyle = color;
    drawRichText(ctx, label, (pL.x + pR.x) * 0.5, cy - bodyH * 0.5 - 12, 10.5, '700', 'center');
  }
  ctx.restore();
}

/** Helper: draw 3D cylindrical vertical DC battery centered at (wx, wy) with + on top */
function drawBatteryV(lab, wx, wy, label) {
  const ctx = lab.ctx;
  const pTop = lab.toScreen(wx, wy + 0.65);
  const pBot = lab.toScreen(wx, wy - 0.65);
  const h = Math.max(44, pBot.y - pTop.y);
  const w = Math.max(26, h * 0.52);
  const cx = pTop.x;
  const topY = (pTop.y + pBot.y) * 0.5 - h * 0.5;
  const botY = topY + h;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 3;

  const bodyGrad = ctx.createLinearGradient(cx - w * 0.5, 0, cx + w * 0.5, 0);
  bodyGrad.addColorStop(0, '#0f172a');
  bodyGrad.addColorStop(0.28, '#334155');
  bodyGrad.addColorStop(0.48, '#475569');
  bodyGrad.addColorStop(0.78, '#1e293b');
  bodyGrad.addColorStop(1, '#09090b');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.5, topY + 5, w, h - 10, 5);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Copper upper band
  const copGrad = ctx.createLinearGradient(cx - w * 0.5, 0, cx + w * 0.5, 0);
  copGrad.addColorStop(0, '#78350f');
  copGrad.addColorStop(0.3, '#f59e0b');
  copGrad.addColorStop(0.5, '#fde68a');
  copGrad.addColorStop(0.8, '#b45309');
  copGrad.addColorStop(1, '#451a03');
  ctx.fillStyle = copGrad;
  ctx.fillRect(cx - w * 0.5 + 1, topY + 6, w - 2, (h - 12) * 0.34);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.5, topY + 5, w, h - 10, 5);
  ctx.stroke();

  // Positive cap & Negative base
  const capW = w * 0.5;
  ctx.fillStyle = PALETTE.red;
  ctx.beginPath();
  ctx.roundRect(cx - capW * 0.5, topY, capW, 7, 2);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = PALETTE.blue;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(cx - capW * 0.5, botY - 7, capW, 7, 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#451a03';
  drawRichText(ctx, '+', cx, topY + 6 + (h - 12) * 0.17, 11, '800', 'center');
  ctx.fillStyle = '#93c5fd';
  drawRichText(ctx, '−', cx, botY - 14, 11, '800', 'center');

  if (label) {
    ctx.fillStyle = '#f8fafc';
    drawRichText(ctx, label, cx, topY + h * 0.56, 9.5, '700', 'center');
  }
  ctx.restore();
}

function drawEnergyApparatus(lab, wx, wy, size, kind, phase, accent) {
  const { ctx } = lab;
  const p = lab.toScreen(wx, wy);
  const line = (points, stroke, width = 2) => {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const plate = (x, y, w, h, fill, r = 2) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  const disk = (x, y, r, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const steel = lab.isDark ? '#96b1bd' : '#4e6975';
  const darkSteel = lab.isDark ? '#2e495a' : '#314e5f';
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(size, size);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'hydro') {
    plate(-27, -9, 23, 22, '#49a9cb');
    line([[-25, -5], [-21, -7], [-17, -5], [-13, -7], [-9, -5]], '#b7e9f5', 1.5);
    ctx.fillStyle = steel;
    ctx.beginPath();
    ctx.moveTo(-9, -17); ctx.lineTo(0, -17); ctx.lineTo(13, 15); ctx.lineTo(-9, 15); ctx.closePath();
    ctx.fill();
    line([[-3, -5], [13, -5], [21, 4], [27, 4]], '#eff8fa', 4);
    line([[13, 4], [20, 10], [26, 10]], '#4fb3d3', 2);
    plate(-27, 14, 54, 4, darkSteel);
  } else if (kind === 'wind' || kind === 'turbine') {
    const wind = kind === 'wind';
    const y = wind ? -4 : -2;
    plate(-18, 16, 36, 4, darkSteel);
    if (wind) {
      line([[0, 16], [0, y]], steel, 4);
      line([[-27, -9], [-21, -9], [-17, -11]], '#5ab1c7', 1.6);
      line([[-29, 2], [-23, 2], [-19, 0]], '#5ab1c7', 1.6);
    } else {
      plate(-24, -14, 45, 29, darkSteel, 7);
      plate(-19, -11, 39, 23, steel, 6);
      plate(20, -7, 8, 11, '#bb8345');
      for (let i = -14; i < 18; i += 5) line([[i, 9], [i, 12]], '#cad7d8', 1);
      disk(1, y, 13, '#1e3443');
    }
    ctx.save();
    ctx.translate(wind ? 0 : 1, y);
    ctx.rotate(phase * (wind ? 1.3 : 2.2));
    for (let blade = 0; blade < 3; blade++) {
      ctx.rotate(Math.PI * 2 / 3);
      line([[0, 0], [wind ? -4 : -3, wind ? -10 : -7], [1, wind ? -20 : -11]], wind ? accent : '#ecaa59', wind ? 3.5 : 2.8);
    }
    disk(0, 0, 3.7, wind ? darkSteel : '#e6bf80');
    ctx.restore();
  } else if (kind === 'solar') {
    disk(0, 0, 11, '#e9ab44');
    ctx.save();
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      line([[0, -15], [0, -22]], '#d39025', 2.5);
    }
    ctx.restore();
  } else if (kind === 'panel') {
    line([[-15, 9], [-18, 17], [16, 17], [12, 10]], steel, 3);
    ctx.save();
    ctx.transform(1, 0, -0.26, 1, 0, 0);
    plate(-25, -13, 50, 27, darkSteel);
    plate(-23, -11, 46, 23, '#1f5e8a');
    for (const x of [-12, 0, 12]) line([[x, -10], [x, 11]], '#83bddc', 1);
    line([[-22, 0], [22, 0]], '#83bddc', 1);
    ctx.restore();
  } else if (kind === 'heater') {
    plate(-23, -12, 46, 27, darkSteel, 5);
    plate(-19, -8, 38, 19, '#172b38', 4);
    line([[-16, 2], [-11, -5], [-7, 6], [-2, -5], [3, 6], [8, -5], [13, 6], [17, 0]], '#ffab67', 2.8);
    plate(-19, 15, 8, 4, steel);
    plate(11, 15, 8, 4, steel);
  } else {
    disk(0, -4, 17, kind === 'led' ? '#66c6a029' : '#f5b14e38');
    disk(0, -4, 11.5, kind === 'led' ? '#72d3af' : '#f5c66c');
    disk(-4, -8, 3, '#eff8e2');
    line([[-4, 2], [-3, -4], [3, -4], [4, 2]], '#67784a', 1.4);
    plate(-7, 5, 14, 11, darkSteel);
    for (let y = 7; y < 15; y += 3) line([[-6, y], [6, y]], '#92a8b4', 1);
    plate(-4, 15, 8, 3, steel);
  }
  ctx.restore();
}

function drawInstrumentCase(lab, x, y, width, height, radius = 8) {
  const { ctx } = lab;
  const paint = ctx.createLinearGradient(0, y, 0, y + height);
  paint.addColorStop(0, lab.isDark ? '#203743' : '#f9fcfb');
  paint.addColorStop(1, lab.isDark ? '#152630' : '#e5eff0');
  ctx.fillStyle = paint;
  ctx.strokeStyle = lab.isDark ? '#506f80' : '#9db6bd';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
  ctx.stroke();
}

export const GRADE10_EXTRA_TYMM = [
  /* =========================================================================
   * 1. FİZ.10.1.3 — Sabit İvmeli Hareket Grafikleri (x-t, v-t, a-t Eşzamanlı)
   * ========================================================================= */
  {
    code: 'FİZ.10.1.3',
    grade: 10,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Sabit İvmeli Hareket Grafikleri',
    skill: 'FBAB • Çoklu Grafik Temsili ve Alan-Eğim İlişkisi',
    outcome: 'Sabit ivmeli hareket eden cismin konum-zaman, hız-zaman ve ivme-zaman grafiklerini eşzamanlı olarak çizer; eğim ve alan ilişkilerini yorumlar.',
    context: 'Bir laboratuvar aracının doğrusal pistteki hareketini x-t, v-t ve a-t grafikleri üzerinde anlık teğet eğimi ve taralı alanlarla eşzamanlı incelemek.',
    steps: [
      'İlk hız (v_0) ve sabit ivme (a) değerlerini ayarlayarak aracın pist üzerindeki hareketini başlatın.',
      'x-t grafiğindeki teğet doğrusunun eğiminin v-t grafiğindeki anlık hız değerine eşit olduğunu gözlemleyin.',
      'v-t grafiği altında t anına kadar taranan alanın aracın yer değiştirmesine (Δx) eşit olduğunu doğrulayın.',
      'Negatif ivme seçerek yavaşlama ve yön değiştirme anında v-t grafiğinin zaman eksenini kestiği noktayı inceleyin.'
    ],
    misconception: 'v-t grafiği altında kalan alan her zaman pozitif yol verir yanılgısı; hız negatifken zaman ekseni altında kalan alan negatif yer değiştirmeyi temsil eder.',
    boundary: 'İvme tüm hareket boyunca sabit kabul edilir; sürtünme ve hava direnci ihmal edilmiştir.',
    legend: [
      { color: PALETTE.blue, label: 'Konum' },
      { color: PALETTE.emerald, label: 'Hız ve Alan' },
      { color: PALETTE.orange, label: 'İvme ve Alan' }
    ],
    controls: [
      { id: 'v0', label: 'İlk Hız', min: -10, max: 14, step: 1, default: 4, unit: 'm/s' },
      { id: 'a', label: 'Sabit İvme', min: -5, max: 6, step: 0.5, default: 2, unit: 'm/s²' },
      { id: 'tMax', label: 'Gözlem Süresi', min: 4, max: 10, step: 1, default: 6, unit: 's' }
    ],
    presets: [
      { label: 'Hızlanma', values: { v0: 2, a: 2.5, tMax: 6 } },
      { label: 'Fren ve Dönüş', values: { v0: 12, a: -3, tMax: 8 } },
      { label: 'Sabit Hız', values: { v0: 8, a: 0, tMax: 6 } }
    ],
    probe: {
      question: 'İlk hızı v_0 = 4 m/s ve sabit ivmesi a = 2 m/s^2 olan bir aracın 0-6 s aralığında v-t grafiği altında kalan alan (yer değiştirme Δx) kaç metredir?',
      options: ['36 m', '48 m', '60 m', '72 m'],
      correct: 2,
      explanation: 'Aracın hızı her saniye 2 m/s arttığından 6 s sonunda hızı 16 m/s değerine ulaşır. 0-6 s aralığında ortalama hız (4 + 16)/2 = 10 m/s olduğundan v-t grafiği altında kalan yamuk alanı 10 · 6 = 60 m bulunur.'
    },
    onControlChange(state) {
      state.simT = 0;
      state.finished = false;
    },
    init(state) {
      state.simT = 0;
      state.finished = false;
    },
    update(state, dt) {
      state.simT = Math.min(state.tMax, state.simT + dt);
      if (state.simT >= state.tMax) state.finished = true;
    },
    render2D(lab, state) {
      const { ctx, colors: c, insets } = lab;
      const width = lab.width - insets.left - insets.right;
      const height = lab.height - insets.top - insets.bottom;
      const stacked = width < 520 && height > width * 1.12;
      const deck = stacked ? 10 : 4.2;
      lab.setView(0, stacked ? 0.5 : 0, 22, '', stacked ? 25 : 12.32);

      const t = state.simT;
      const T = state.tMax;
      const { v0, a } = state;
      const { x: xNow, v: vNow, min, max, positionAt, velocityAt } = constantAcceleration(state);
      const xPad = Math.max(10, (max - min) * 0.15);
      const trMin = min - xPad;
      const trMax = max + xPad;
      const mapTrackX = value => -9.2 + (value - trMin) * 18.4 / (trMax - trMin);

      lab.drawLabBench(deck, -9.8, 9.8, { thickness: 0.42, ticks: false });
      const cartX = mapTrackX(xNow);

      ctx.save();
      for (let ts = 0; ts < t; ts += 0.4) {
        const xs = positionAt(ts);
        const ps = lab.toScreen(mapTrackX(xs), deck + 0.35);
        const fade = 0.16 + 0.48 * (ts / Math.max(0.4, t));
        ctx.fillStyle = PALETTE.blue;
        ctx.globalAlpha = fade;
        ctx.beginPath();
        ctx.arc(ps.x, ps.y, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      lab.drawCart(cartX, deck, 2.35, 0.90, { color: PALETTE.blue, travel: cartX - mapTrackX(0) });

      // Origin marker on track
      const x0Screen = lab.toScreen(mapTrackX(0), deck);
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x0Screen.x, x0Screen.y - 34);
      ctx.lineTo(x0Screen.x, x0Screen.y + 8);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = c.textMuted;
      drawRichText(ctx, 'x = 0', x0Screen.x, x0Screen.y + 18, 10, '600', 'center');
      ctx.restore();

      // Velocity & Acceleration vectors on cart
      const vVec = clamp(vNow * 0.14, -3.2, 3.2);
      const aVec = clamp(a * 0.35, -2.5, 2.5);
      if (Math.abs(vNow) > 0.2) {
        lab.drawVector(cartX, deck + 1.12, vVec, 0, { color: PALETTE.emerald, label: 'v' });
      }
      if (Math.abs(a) > 0.1) {
        lab.drawVector(cartX, deck + 1.90, aVec, 0, { color: PALETTE.orange, label: 'a' });
      }

      // 3 Synchronized Mini-Graphs below track: x-t, v-t, a-t
      const drawMiniPlot = (cxW, cyW, wW, hW, title, yLabel, yMin, yMax, fn, color, opts = {}) => {
        const pTL = lab.toScreen(cxW - wW / 2, cyW + hW / 2);
        const pBR = lab.toScreen(cxW + wW / 2, cyW - hW / 2);
        const px = pTL.x;
        const py = pTL.y;
        const pw = pBR.x - pTL.x;
        const ph = pBR.y - pTL.y;

        ctx.save();
        drawInstrumentCase(lab, px, py, pw, ph);

        const padL = Math.min(31, pw * 0.20), padR = 8;
        const padT = Math.min(24, ph * 0.24), padB = Math.min(20, ph * 0.24);
        const gx = px + padL;
        const gy = py + padT;
        const gw = pw - padL - padR;
        const gh = ph - padT - padB;

        const mapX = (tt) => gx + (tt / T) * gw;
        const mapY = (val) => gy + gh - ((val - yMin) / Math.max(1e-3, yMax - yMin)) * gh;

        // Zero axis
        const y0 = mapY(0);
        ctx.strokeStyle = c.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(gx, y0);
        ctx.lineTo(gx + gw, y0);
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx, gy + gh);
        ctx.stroke();

        // Title & y-axis label
        ctx.fillStyle = lab.isDark ? color : c.text;
        drawRichText(ctx, title, px + pw * 0.5, py + Math.min(11, padT * 0.56), pw < 112 ? 8.5 : 11, '700', 'center');
        ctx.fillStyle = c.textMuted;
        drawRichText(ctx, yLabel, px + padL * 0.55, gy + 6, 9, '600', 'center');
        drawRichText(ctx, 't (s)', gx + gw - 10, gy + gh + 10, 9, '600', 'right');

        ctx.save();
        ctx.beginPath();
        ctx.rect(gx, gy, gw, gh);
        ctx.clip();

        // Optional shaded area from 0 to t
        if (opts.shadeArea) {
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.22;
          ctx.beginPath();
          ctx.moveTo(mapX(0), y0);
          const steps = 36;
          for (let i = 0; i <= steps; i++) {
            const tt = (t * i) / steps;
            ctx.lineTo(mapX(tt), mapY(fn(tt)));
          }
          ctx.lineTo(mapX(t), y0);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Full curve (faint) + active curve up to t
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i <= 50; i++) {
          const tt = (T * i) / 50;
          const sx = mapX(tt), sy = mapY(fn(tt));
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const tt = (t * i) / 40;
          const sx = mapX(tt), sy = mapY(fn(tt));
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        // Optional tangent line on x-t
        if (opts.tangentSlope !== undefined) {
          const dtTan = T * 0.16;
          const t1 = Math.max(0, t - dtTan);
          const t2 = Math.min(T, t + dtTan);
          const yC = fn(t);
          const y1 = yC + opts.tangentSlope * (t1 - t);
          const y2 = yC + opts.tangentSlope * (t2 - t);
          ctx.strokeStyle = PALETTE.emerald;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(mapX(t1), mapY(y1));
          ctx.lineTo(mapX(t2), mapY(y2));
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Current dot
        const curX = mapX(t);
        const curY = mapY(fn(t));
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(curX, curY, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        if (opts.areaLabel && pw >= 77 && ph >= 55) {
          ctx.fillStyle = c.text;
          drawRichText(ctx, opts.areaLabel, px + pw - 8, gy + 8, pw < 120 ? 8 : 10, '700', 'right');
        }
        ctx.restore();
      };

      const vMin = Math.min(-15, v0, v0 + a * T) - 4;
      const vMax = Math.max(15, v0, v0 + a * T) + 4;
      const plotWidth = stacked ? 19.6 : 6.0;
      const plotHeight = stacked ? 5.9 : 6.4;
      const graph = (index, title, axis, lo, hi, fn, color, options) =>
        drawMiniPlot(stacked ? 0 : (index - 1) * 6.6, stacked ? 5.45 - index * 6.65 : -2,
          plotWidth, plotHeight, title, axis, lo, hi, fn, color, options);
      graph(0, 'Konum · x(t)', 'm', trMin, trMax, positionAt, PALETTE.blue,
        { tangentSlope: vNow, areaLabel: `Eğim ${fmt(vNow, 1)} m/s` });
      graph(1, 'Hız · v(t)', 'm/s', vMin, vMax, velocityAt, PALETTE.emerald,
        { shadeArea: true, areaLabel: `Δx ${fmt(xNow, 1)} m` });
      graph(2, 'İvme · a(t)', 'm/s²', -7, 7, () => a, PALETTE.orange,
        { shadeArea: true, areaLabel: `Δv ${fmt(a * t, 1)} m/s` });
    },
    measure(state) {
      const t = state.simT;
      const { x, v, positionAt, velocityAt } = constantAcceleration(state);
      const dv = state.a * t;
      const xEnd = positionAt(state.tMax);
      return {
        metrics: [
          { label: 'Süre', value: fmt(t, 2), unit: 's' },
          { label: 'Gözlem Süresi', value: fmt(state.tMax, 0), unit: 's' },
          { label: 'Konum', value: fmt(x, 2), unit: 'm' },
          { label: 'Bitiş Konumu x(t_max)', value: fmt(xEnd, 1), unit: 'm' },
          { label: 'Anlık Hız', value: fmt(v, 2), unit: 'm/s' },
          { label: 'İvme', value: fmt(state.a, 2), unit: 'm/s²' },
          { label: 'Yer Değiştirme', value: fmt(x, 2), unit: 'm' },
          { label: 'Hız Değişimi', value: fmt(dv, 2), unit: 'm/s' }
        ],
        headers: ['t (s)', 't_max (s)', 'v_0 (m/s)', 'a (m/s^2)', 'v (m/s)', 'x (m)', 'x(t_max) (m)', 'Δv (m/s)'],
        row: [fmt(t, 2), fmt(state.tMax, 0), fmt(state.v0, 1), fmt(state.a, 1), fmt(v, 2), fmt(x, 2), fmt(xEnd, 1), fmt(dv, 2)],
        plot: {
          title: 'Hız - Zaman Grafiği',
          xLabel: 't (s)',
          yLabel: 'Hız (m/s)',
          xMin: 0,
          xMax: state.tMax,
          yMin: Math.min(-40, Math.floor(Math.min(state.v0, state.v0 + state.a * state.tMax) / 10) * 10 - 10),
          yMax: Math.max(60, Math.ceil(Math.max(state.v0, state.v0 + state.a * state.tMax) / 10) * 10 + 10),
          color: PALETTE.emerald,
          curveFn: velocityAt,
          point: { x: t, y: v }
        }
      };
    }
  },

  /* =========================================================================
   * 2. FİZ.11.1.2 — Fotokapı ile Serbest Düşme Kanıt Deneyi (h - t^2)
   * ========================================================================= */
  {
    code: 'FİZ.11.1.2',
    grade: 11,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Yer Çekimi İvmesi (g) Ölçümü ve h–t²',
    skill: 'FBAB8 • Kütleden Bağımsızlık ve Doğrusallaştırma (h - t^2)',
    outcome: 'Serbest düşen cismin fotokapılardan geçiş sürelerini ölçerek yer çekimi ivmesini (g) h - t^2 grafiğinin eğiminden deneysel olarak tayin eder.',
    context: 'Dikey bir deney kulesine yerleştirilen 4 lazer fotokapı sensörüyle düşme mesafesi ile zamanın karesi arasındaki doğrusal ilişkiyi kanıtlamak.',
    steps: [
      'Tahmin Et: Kütlesi daha büyük bir küre bırakıldığında serbest düşme süresi kısalır mı? Yükseklik (h) ile t² arasında nasıl bir grafik beklersin?',
      'Gözle: Küre kütlesini, kule yüksekliğini ve ortam ivmesini değiştirerek düşüş süresi ve doğrusallaştırılmış grafik eğimini incele.',
      'Açıkla: h–t² grafiğinin eğiminden yer çekimi ivmesinin nasıl elde edildiğini ve kütlenin sonuca etkisizliğini açıkla.'
    ],
    misconception: 'Ağır cisimler serbest düşmede fotokapılardan daha kısa sürede geçer yanılgısı; hava direnci ihmal edildiğinde tüm cisimler aynı g ivmesiyle düşer.',
    boundary: 'Hava direnci ve küre yarıçapı ihmal edilir; yer çekimi ivmesi g kule boyunca sabit kabul edilir.',
    legend: [
      { color: PALETTE.red, label: 'Bekleyen Kapı' },
      { color: PALETTE.emerald, label: 'Tetiklenen Kapı' },
      { color: PALETTE.cyan, label: 'h - t² Doğrusu' }
    ],
    controls: [
      { id: 'H', label: 'Kule Yüksekliği', min: 20, max: 80, step: 5, default: 45, unit: 'm' },
      { id: 'mass', label: 'Küre Kütlesi', min: 0.5, max: 10, step: 0.5, default: 2.0, unit: 'kg' },
      {
        id: 'g',
        label: 'Ortam İvmesi',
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
      { label: 'Varsayılan (10 m/s²)', values: { H: 45, mass: 2.0, g: 10.0 } },
      { label: 'Dünya Gerçek (9,81)', values: { H: 45, mass: 5.0, g: 9.81 } },
      { label: 'Ay Yüzeyi', values: { H: 40, mass: 2.0, g: 1.62 } }
    ],
    probe: {
      question: 'Serbest düşme deneyinde çizilen h - t^2 doğrusallaştırma grafiğinin eğimi 4.9 m/s^2 ölçüldüğüne göre ortamın yer çekimi ivmesi g kaç m/s^2 dir?',
      options: ['2.45 m/s^2', '4.90 m/s^2', '9.80 m/s^2', '19.60 m/s^2'],
      correct: 2,
      explanation: 'Serbest düşmede ilk 1 saniyede alınan yol (t^2 = 1 s^2 için h = 4.9 m) yer çekimi ivmesinin yarısına eşittir; dolayısıyla doğrunun eğiminin iki katı ortamın yer çekimi ivmesini (2 · 4.9 = 9.80 m/s^2) verir.'
    },
    onControlChange(state) {
      state.simT = 0;
      state.finished = false;
    },
    init(state) {
      state.simT = 0;
      state.finished = false;
    },
    update(state, dt) {
      const tFall = Math.sqrt((2 * state.H) / state.g);
      state.simT = Math.min(tFall, state.simT + dt);
      if (state.simT >= tFall) state.finished = true;
    },
    render2D(lab, state) {
      const { left, right } = lab.insets;
      const stacked = lab.width - left - right < 520;
      lab.setView(0, 0, stacked ? 13 : 22, '', stacked ? 24 : 12.6);
      const ctx = lab.ctx;
      const c = lab.colors;

      const g = Number(state.g);
      const H = state.H;
      const tFall = Math.sqrt((2 * H) / g);
      const tEff = Math.min(state.simT, tFall);
      const hDrop = 0.5 * g * tEff * tEff;
      const vNow = g * tEff;

      // Tower coordinate mapping: yTop scales directly with H (20..80 m) so platform height matches H!
      const towerX = stacked ? -2.15 : -5.6;
      const yBot = stacked ? 0.3 : -5.2;
      const yTop = yBot + (H / 80) * (stacked ? 10.05 : 10.4);
      const mapDropY = (hd) => yTop - (hd / H) * (yTop - yBot);

      lab.drawLabBench(yBot, stacked ? -5.6 : -9.8, stacked ? 5.6 : 0.4, { thickness: 0.38, ticks: false, material: 'steel' });

      // Extruded aluminum truss tower vertical frame on left (exact height H)
      const pTop = lab.toScreen(towerX - 1.85, yTop);
      const pBot = lab.toScreen(towerX - 1.15, yBot);
      ctx.save();
      const tGrad = ctx.createLinearGradient(pTop.x, 0, pBot.x, 0);
      tGrad.addColorStop(0, lab.isDark ? '#1e293b' : '#cbd5e1');
      tGrad.addColorStop(0.5, lab.isDark ? '#334155' : '#f1f5f9');
      tGrad.addColorStop(1, lab.isDark ? '#0f172a' : '#94a3b8');
      ctx.fillStyle = tGrad;
      ctx.fillRect(pTop.x, pTop.y, pBot.x - pTop.x, pBot.y - pTop.y);
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(pTop.x, pTop.y, pBot.x - pTop.x, pBot.y - pTop.y);

      // Diagonal truss struts inside tower
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(71, 85, 105, 0.35)';
      ctx.lineWidth = 1.2;
      for (let bi = 0; bi < 6; bi++) {
        const ya = yBot + ((yTop - yBot) * bi) / 6;
        const yb = yBot + ((yTop - yBot) * (bi + 1)) / 6;
        const aL = lab.toScreen(towerX - 1.8, ya), aR = lab.toScreen(towerX - 1.2, ya);
        const bL = lab.toScreen(towerX - 1.8, yb), bR = lab.toScreen(towerX - 1.2, yb);
        ctx.beginPath();
        ctx.moveTo(aL.x, aL.y); ctx.lineTo(bR.x, bR.y);
        ctx.moveTo(aR.x, aR.y); ctx.lineTo(bL.x, bL.y);
        ctx.stroke();
      }

      // Release electromagnet arm & coil head
      const pRel = lab.toScreen(towerX, yTop + 0.25);
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pBot.x, pRel.y);
      ctx.lineTo(pRel.x, pRel.y);
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(pRel.x - 7, pRel.y - 4, 14, 8);
      ctx.fillStyle = state.simT < 0.04 ? PALETTE.red : PALETTE.emerald;
      ctx.beginPath();
      ctx.arc(pRel.x, pRel.y, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // 4 Photogates at 0.25H, 0.50H, 0.75H, 1.00H with laser bloom & anodized emitter/detector housings
      const fracs = [0.25, 0.5, 0.75, 1.0];
      const gates = fracs.map((f, idx) => {
        const hd = f * H;
        const tg = Math.sqrt((2 * hd) / g);
        const passed = state.simT >= tg - 1e-4;
        return { idx: idx + 1, hd, tg, passed, yW: mapDropY(hd) };
      });

      for (const gate of gates) {
        const pL = lab.toScreen(towerX - 1.15, gate.yW);
        const pR = lab.toScreen(towerX + 1.15, gate.yW);
        const gCol = gate.passed ? PALETTE.emerald : PALETTE.red;

        // Soft laser bloom halo
        ctx.strokeStyle = gCol;
        ctx.globalAlpha = gate.passed ? 0.32 : 0.22;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.strokeStyle = gCol;
        ctx.lineWidth = gate.passed ? 2.4 : 1.6;
        ctx.setLineDash(gate.passed ? [] : [5, 4]);
        ctx.beginPath();
        ctx.moveTo(pL.x, pL.y);
        ctx.lineTo(pR.x, pR.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Sensor boxes with glowing trigger LEDs
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 1.2;
        ctx.fillRect(pL.x - 8, pL.y - 6, 10, 12);
        ctx.strokeRect(pL.x - 8, pL.y - 6, 10, 12);
        ctx.fillRect(pR.x - 2, pR.y - 6, 12, 12);
        ctx.strokeRect(pR.x - 2, pR.y - 6, 12, 12);

        ctx.fillStyle = gCol;
        ctx.beginPath();
        ctx.arc(pR.x + 4, pR.y, 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = gate.passed ? (lab.isDark ? '#6ee7b7' : '#176044') : c.textMuted;
        const txt = gate.passed
          ? `F_${gate.idx}: ${fmt(gate.hd, 1)} m | t=${fmt(gate.tg, 2)} s`
          : `F_${gate.idx}: ${fmt(gate.hd, 1)} m`;
        drawRichText(ctx, txt, pR.x + 16, pR.y, 10, '600', 'left');
      }

      ctx.restore();
      const ballY = mapDropY(hDrop);
      lab.drawMechanicsBody(towerX, ballY, 0, { minPx: 8.5 + Math.sqrt(state.mass) * 1.8 });

      // Vectors on ball
      if (vNow > 0.3 && state.simT < tFall) {
        lab.drawVector(towerX - 0.5, ballY, 0, -clamp(vNow * 0.08, 0.5, 2.2), { color: PALETTE.emerald, label: 'v' });
      }
      lab.drawVector(towerX + 0.5, ballY, 0, -clamp(g * 0.14, 0.4, 1.8), { color: PALETTE.orange, label: 'g' });

      // Right side: h - t^2 Linearization Graph
      const pTL = lab.toScreen(stacked ? -5.6 : 1.6, stacked ? -1.3 : 5.2);
      const pBR = lab.toScreen(stacked ? 5.6 : 9.8, stacked ? -10.5 : -5.2);
      const gw = pBR.x - pTL.x - 51;
      const padTop = Math.min(33, (pBR.y - pTL.y) * 0.24);
      const gx = pTL.x + 32, gy = pTL.y + padTop, gh = Math.max(12, pBR.y - gy - 38);
      const t2Max = (2 * H) / g;

      ctx.save();
      drawInstrumentCase(lab, pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y);
      ctx.fillStyle = c.text;
      drawRichText(ctx, 'Düşme Mesafesi – Zaman²', (pTL.x + pBR.x) * 0.5, pTL.y + 13, 12, '700', 'center');

      // Axes
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx, gy + gh);
      ctx.lineTo(gx + gw, gy + gh);
      ctx.stroke();

      ctx.fillStyle = c.textMuted;
      drawRichText(ctx, 'h (m)', gx - 5, gy + 7, 10, '600', 'center');
      drawRichText(ctx, 't² (s²)', gx + gw, gy + gh + 11, 10, '600', 'right');

      // Fit line h = (g/2) t^2
      ctx.strokeStyle = lab.isDark ? '#67e8f9' : '#147b9a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(gx, gy + gh);
      ctx.lineTo(gx + gw, gy);
      ctx.stroke();

      // Measured photogate points
      for (const gate of gates) {
        if (!gate.passed) continue;
        const sx = gx + ((gate.tg * gate.tg) / Math.max(1e-4, t2Max)) * gw;
        const sy = gy + gh - (gate.hd / H) * gh;
        ctx.fillStyle = PALETTE.emerald;
        ctx.beginPath();
        ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Slope callout
      ctx.fillStyle = c.text;
      drawRichText(ctx, `Doğru Eğimi: ${fmt(g / 2, 2)} m/s²`, (pTL.x + pBR.x) * 0.5, pBR.y - 16, 11, '700', 'center');
      ctx.restore();
    },
    measure(state) {
      const g = Number(state.g);
      const tFall = Math.sqrt((2 * state.H) / g);
      const t = Math.min(state.simT, tFall);
      const hDrop = 0.5 * g * t * t;
      const v = g * t;
      const t2Max = (2 * state.H) / g;
      return {
        metrics: [
          { label: 'Geçen Süre', value: fmt(t, 2), unit: 's' },
          { label: 'Düşme Mesafesi', value: fmt(hDrop, 2), unit: 'm' },
          { label: 'Anlık Hız', value: fmt(v, 2), unit: 'm/s' },
          { label: 'Süre Karesi', value: fmt(t * t, 2), unit: 's²' },
          { label: 'Grafik Eğimi', value: fmt(g / 2, 2), unit: 'm/s²' },
          { label: 'Ölçülen g', value: fmt(g, 2), unit: 'm/s²' }
        ],
        headers: ['H (m)', 'm (kg)', 't (s)', 't² (s²)', 'Düşme mesafesi (m)', 't_son (s)', 'Eğim (m/s²)', 'g (m/s²)'],
        row: [fmt(state.H, 1), fmt(state.mass, 1), fmt(t, 2), fmt(t * t, 2), fmt(hDrop, 2),
          fmt(tFall, 2), fmt(g / 2, 2), fmt(g, 2)],
        plot: {
          title: 'Konum - Zaman Karesi',
          xLabel: 't² (s²)',
          yLabel: 'Düşülen mesafe (m)',
          xMin: 0,
          xMax: Math.max(1, t2Max),
          yMin: 0,
          yMax: state.H * 1.1,
          color: PALETTE.cyan,
          curveFn: (t2) => 0.5 * g * t2,
          point: { x: t * t, y: hDrop }
        }
      };
    }
  },

  /* =========================================================================
   * 3. FİZ.10.2.2 — Kule Vinçlerde İş, Enerji ve Mekanik Güç
   * ========================================================================= */
  {
    code: 'FİZ.10.2.2',
    grade: 10,
    theme: 'Enerji',
    mode: '2d',
    title: 'Kule Vinçte İş ve Güç',
    skill: 'FBAB9 • İş-Enerji Teoremi ve Mekanik Güç Hesabı',
    outcome: 'Sabit hızla yük kaldıran bir kule vinçte yapılan mekanik işi, kazanılan potansiyel enerjiyi ve motor gücünü nicel olarak analiz eder.',
    context: 'Bir şantiye kule vincinin farklı kütleli beton blokları belirli yüksekliğe sabit hızla kaldırma süresini ve güç gereksinimini belirlemek.',
    steps: [
      'Tahmin Et: Daha güçlü bir kule vinç aynı yükü aynı yüksekliğe çıkarırken daha fazla iş mi yapar, yoksa sadece işi daha kısa sürede mi bitirir?',
      'Gözle: Yük kütlesi ve yüksekliği sabit tutup motor gücünü değiştir; yapılan iş, çıkış süresi ve potansiyel enerji değerlerini kaydet.',
      'Açıkla: İş ile mekanik güç arasındaki farkı ayırarak yüksek gücün yük kaldırma süresine etkisini açıkla.'
    ],
    misconception: 'Daha güçlü vinç aynı yükü aynı yüksekliğe çıkarırken daha fazla iş yapar yanılgısı; yapılan iş aynıdır, güçlü vinç aynı işi daha kısa sürede tamamlar.',
    boundary: 'Yükün kalkış ve duruş ivmelenme süreleri ile makara sürtünmeleri ihmal edilir; motor verimi %100 kabul edilir.',
    legend: [
      { color: PALETTE.emerald, label: 'Halat Gerilmesi' },
      { color: PALETTE.orange, label: 'Yük Ağırlığı' },
      { color: PALETTE.amber, label: 'Kazanılan Enerji' }
    ],
    controls: [
      { id: 'm', label: 'Yük Kütlesi', min: 100, max: 2000, step: 100, default: 500, unit: 'kg' },
      { id: 'h', label: 'Yükseklik', min: 5, max: 40, step: 1, default: 20, unit: 'm' },
      { id: 'P', label: 'Motor Gücü', min: 2000, max: 40000, step: 1000, default: 10000, unit: 'W' }
    ],
    presets: [
      { label: 'Standart (10 kW)', values: { m: 500, h: 20, P: 10000 } },
      { label: 'Yüksek Güç', values: { m: 500, h: 20, P: 20000 } },
      { label: 'Ağır Yük', values: { m: 1500, h: 30, P: 30000 } }
    ],
    probe: {
      question: '10 kW gücündeki bir kule vinç, 500 kg kütleli bir yükü sabit hızla 20 m yüksekliğe kaç saniyede çıkarır? (g = 9,81 m/s²)',
      options: ['4,91 s', '9,81 s', '19,62 s', '24,53 s'],
      correct: 1,
      explanation: 'Yük W = mgh = 98,1 kJ potansiyel enerji kazanır. Motor saniyede 10 kJ iş yaptığından kaldırma süresi 98,1 / 10 = 9,81 s olur.'
    },
    onControlChange(state) {
      state.simT = 0;
      state.finished = false;
    },
    init(state) {
      state.simT = 0;
      state.finished = false;
    },
    update(state, dt) {
      const { tTotal } = craneLift(state);
      state.simT = Math.min(tTotal, state.simT + dt);
      if (state.simT >= tTotal) state.finished = true;
    },
    render2D(lab, state) {
      lab.setView(0, 0, 22);
      const ctx = lab.ctx;
      const c = lab.colors;

      const { G, Wtot, yNow, Wnow } = craneLift(state);

      const groundY = -5.2;
      const jibY = 4.6;
      const loadX = 1.6;
      const mapH = (hm) => groundY + 0.9 + (hm / 40) * (jibY - groundY - 2.3);

      lab.drawGround(groundY, -10, 10);

      // Crane Lattice Mast
      ctx.save();
      const mastX = -5.4;
      const pM1 = lab.toScreen(mastX - 0.55, groundY);
      const pM2 = lab.toScreen(mastX + 0.55, groundY);
      const pMT1 = lab.toScreen(mastX - 0.55, jibY + 1.4);
      const pMT2 = lab.toScreen(mastX + 0.55, jibY + 1.4);
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pM1.x, pM1.y);
      ctx.lineTo(pMT1.x, pMT1.y);
      ctx.moveTo(pM2.x, pM2.y);
      ctx.lineTo(pMT2.x, pMT2.y);
      // Cross-bracing
      for (let i = 0; i < 8; i++) {
        const yA = groundY + (i / 8) * (jibY + 1.4 - groundY);
        const yB = groundY + ((i + 1) / 8) * (jibY + 1.4 - groundY);
        const aL = lab.toScreen(mastX - 0.55, yA);
        const aR = lab.toScreen(mastX + 0.55, yA);
        const bL = lab.toScreen(mastX - 0.55, yB);
        const bR = lab.toScreen(mastX + 0.55, yB);
        ctx.moveTo(aL.x, aL.y);
        ctx.lineTo(bR.x, bR.y);
        ctx.moveTo(aR.x, aR.y);
        ctx.lineTo(bL.x, bL.y);
      }
      ctx.stroke();

      // Horizontal Jib & Counterweight
      const pJibL = lab.toScreen(-8.6, jibY);
      const pJibR = lab.toScreen(4.6, jibY);
      const pApex = lab.toScreen(mastX, jibY + 1.6);
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(pJibL.x, pJibL.y);
      ctx.lineTo(pJibR.x, pJibR.y);
      ctx.stroke();

      // Guy cables
      ctx.strokeStyle = c.metal;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pJibL.x + 8, pJibL.y);
      ctx.lineTo(pApex.x, pApex.y);
      ctx.lineTo(pJibR.x - 16, pJibR.y);
      ctx.stroke();

      // Counterweight block & Operator Cabin with glass window
      const pCW = lab.toScreen(-8.0, jibY - 0.45);
      const cwGrad = ctx.createLinearGradient(pCW.x - 18, pCW.y - 14, pCW.x + 18, pCW.y + 14);
      cwGrad.addColorStop(0, '#64748b');
      cwGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = cwGrad;
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 1.4;
      ctx.fillRect(pCW.x - 18, pCW.y - 12, 36, 24);
      ctx.strokeRect(pCW.x - 18, pCW.y - 12, 36, 24);

      const pCab = lab.toScreen(mastX + 0.85, jibY - 0.65);
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.roundRect(pCab.x - 10, pCab.y - 12, 22, 24, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(186, 230, 253, 0.78)';
      ctx.fillRect(pCab.x - 4, pCab.y - 8, 13, 12);
      ctx.restore();

      // Target height dashed line
      const yTargetW = mapH(state.h);
      const pT1 = lab.toScreen(-0.8, yTargetW);
      const pT2 = lab.toScreen(4.4, yTargetW);
      ctx.save();
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(pT1.x, pT1.y);
      ctx.lineTo(pT2.x, pT2.y);
      ctx.stroke();
      ctx.setLineDash([]);
      lab.queueLabel(`Hedef ${state.h} m`, 2, yTargetW + 0.64, { color: c.text });
      ctx.restore();

      // Trolley, cable (drawn behind pulley & flush with load top edge), pulley, and load
      const loadY = mapH(yNow);
      lab.drawCord(loadX, jibY - 0.15, loadX, loadY + 0.60, c.metal);
      lab.drawPulley(loadX, jibY - 0.15, 0.32, yNow * 2.4);
      lab.drawBlock(loadX, loadY, 1.7, 1.2, { color: PALETTE.blue, label: `${state.m} kg` });

      // Force vectors T and G anchored cleanly on load faces
      const fLen = clamp(G / 8000, 0.9, 2.4);
      lab.drawVector(loadX, loadY + 0.60, 0, fLen, { color: PALETTE.emerald, label: 'T' });
      lab.drawVector(loadX, loadY - 0.60, 0, -fLen, { color: PALETTE.orange, label: 'G' });

      // The energy scale keeps its rail and numbers inside the panel at every size.
      const gaugeLeft = 5.4;
      const gaugeRight = 9.55;
      const top = lab.toScreen(gaugeLeft, 3.45);
      const bottom = lab.toScreen(gaugeRight, -3.4);
      const gaugeW = bottom.x - top.x;
      const gaugeH = bottom.y - top.y;
      const pad = clamp(gaugeW * 0.12, 4, 14);
      const barW = clamp(gaugeW * 0.21, 6, 24);
      const barTop = top.y + gaugeH * 0.22;
      const barH = gaugeH * 0.49;
      const progress = clamp(Wnow / Math.max(1, Wtot), 0, 1);
      const centerX = top.x + gaugeW / 2;
      ctx.save();
      ctx.fillStyle = '#102f38';
      ctx.strokeStyle = '#577985';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(top.x, top.y, gaugeW, gaugeH, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#395967';
      ctx.fillRect(centerX - barW / 2, barTop, barW, barH);
      ctx.fillStyle = '#ffc66d';
      ctx.fillRect(centerX - barW / 2, barTop + barH * (1 - progress), barW, barH * progress);
      ctx.fillStyle = '#e3f0f1';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '650 11px system-ui, sans-serif';
      ctx.fillText('Yapılan iş', centerX, top.y + gaugeH * 0.12, gaugeW - pad * 2);
      ctx.fillText(`${fmt(Wnow / 1000, 1)} kJ`, centerX, top.y + gaugeH * 0.80, gaugeW - pad * 2);
      ctx.fillStyle = '#b3cbd1';
      ctx.font = '600 9px system-ui, sans-serif';
      ctx.fillText(`/ ${fmt(Wtot / 1000, 1)} kJ`, centerX, top.y + gaugeH * 0.92, gaugeW - pad * 2);
      ctx.restore();
    },
    measure(state) {
      const { G, Wtot, vLift, tTotal, yNow, Wnow } = craneLift(state);
      return {
        metrics: [
          { label: 'Kaldırma Hızı', value: fmt(vLift, 2), unit: 'm/s' },
          { label: 'Halat Gerilmesi', value: fmt(G / 1000, 2), unit: 'kN' },
          { label: 'Anlık İş', value: fmt(Wnow / 1000, 1), unit: 'kJ' },
          { label: 'Toplam İş', value: fmt(Wtot / 1000, 1), unit: 'kJ' },
          { label: 'Çıkış Süresi', value: fmt(tTotal, 2), unit: 's' },
          { label: 'Motor Gücü', value: fmt(state.P / 1000, 1), unit: 'kW' }
        ],
        headers: ['m (kg)', 'Hedef h (m)', 'P (kW)', 'Anlık y (m)', 'Anlık W (kJ)', 'W_top (kJ)', 'v (m/s)', 't_top (s)'],
        row: [fmt(state.m, 0), fmt(state.h, 0), fmt(state.P / 1000, 1), fmt(yNow, 2), fmt(Wnow / 1000, 1),
          fmt(Wtot / 1000, 1), fmt(vLift, 2), fmt(tTotal, 2)],
        plot: {
          title: 'İş - Yükseklik Grafiği',
          xLabel: 'y (m)',
          yLabel: 'İş (kJ)',
          xMin: 0,
          xMax: state.h,
          yMin: 0,
          yMax: Math.max(10, (Wtot / 1000) * 1.15),
          color: PALETTE.amber,
          curveFn: (yy) => (G * yy) / 1000,
          point: { x: yNow, y: Wnow / 1000 }
        }
      };
    }
  },

  /* =========================================================================
   * 4. FİZ.10.2.3 — Enerji Biçimleri ve Dönüşüm Zinciri (Sankey Akışı)
   * ========================================================================= */
  {
    code: 'FİZ.10.2.3',
    grade: 10,
    theme: 'Enerji',
    mode: '2d',
    title: 'Enerji Dönüşüm Zinciri',
    skill: 'FBAB9 • Enerji Dönüşümü ve Korunum Modellemesi',
    outcome: 'Enerjinin bir biçimden diğerine dönüşümünü (potansiyel, kinetik, elektrik, ışık ve ısı) kayıp enerjilerle birlikte enerji akış diyagramında açıklar.',
    context: 'Hidroelektrik, rüzgar veya güneş kaynağından elde edilen enerjinin jeneratör üzerinden lamba ya da ısıtıcıya aktarılırken nasıl bölündüğünü izlemek.',
    steps: [
      'Tahmin Et: Bir enerji dönüşüm zincirinde cihazın ısınmasına giden enerji yok mu olur, yoksa sistemin toplam enerjisinde kalır mı?',
      'Gözle: Enerji kaynağı, giriş gücü ve çıkış cihazını değiştirerek yararlı çıkış, ısı kaybı ve toplam verim akışını incele.',
      'Açıkla: Enerji korunumu ile verimin neden aynı kavram olmadığını, ısıya dönüşen payın verimi nasıl etkilediğini açıkla.'
    ],
    misconception: 'Dönüşüm sırasında ısıya dönüşen enerji yok olur yanılgısı; enerji asla yok olmaz, yalnızca mekanik/ışık dışındaki ısı biçimine dönüşerek çevreye yayılır.',
    boundary: 'Kararlı hal (sürekli akış) rejimi incelenir; iletim hattı direnci jeneratör verimi içine dahil edilmiştir.',
    legend: [
      { color: PALETTE.cyan, label: 'Kaynak Enerjisi' },
      { color: PALETTE.amber, label: 'Elektrik' },
      { color: PALETTE.emerald, label: 'Faydalı Çıkış' },
      { color: PALETTE.red, label: 'Isı Kaybı' }
    ],
    controls: [
      {
        id: 'source',
        label: 'Enerji Kaynağı',
        type: 'select',
        default: 'hydro',
        options: [
          { value: 'hydro', label: 'Hidroelektrik' },
          { value: 'wind', label: 'Rüzgar Türbini' },
          { value: 'solar', label: 'Güneş Paneli' }
        ]
      },
      { id: 'P_in', label: 'Giriş Gücü', min: 100, max: 1000, step: 50, default: 500, unit: 'W' },
      {
        id: 'loadType',
        label: 'Çıkış Cihazı',
        type: 'select',
        default: 'led',
        options: [
          { value: 'led', label: 'Işık Diyodu (%80)' },
          { value: 'incandescent', label: 'Akkor Lamba (%10)' },
          { value: 'heater', label: 'Isıtıcı (%95)' }
        ]
      }
    ],
    presets: [
      { label: 'Hidro + Diyot', values: { source: 'hydro', P_in: 600, loadType: 'led' } },
      { label: 'Hidro + Akkor', values: { source: 'hydro', P_in: 600, loadType: 'incandescent' } },
      { label: 'Güneş + Diyot', values: { source: 'solar', P_in: 800, loadType: 'led' } }
    ],
    probe: {
      question: 'Giriş gücü 500 W olan bir sistemde %75 verimle elektrik üretilip %80 verimli bir ışık diyodu lambaya aktarılırsa, ışık gücü ve toplam ısı kaybı sırasıyla kaç W olur?',
      options: ['300 W ışık, 200 W ısı', '375 W ışık, 125 W ısı', '400 W ışık, 100 W ısı', '250 W ışık, 250 W ısı'],
      correct: 0,
      explanation: 'Elektrik gücü P_el = 500·0.75 = 375 W. Işık diyodu gücü P_ışık = 375·0.80 = 300 W. Toplam ısı kaybı = 500 - 300 = 200 W (enerji korunur).'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      state.phase += dt * (1.2 + state.P_in / 400);
    },
    render2D(lab, state) {
      const { ctx, colors: c, insets } = lab;
      const stacked = lab.width - insets.left - insets.right < 560;
      lab.setView(0, 0, stacked ? 13.1 : 22, '', stacked ? 19.6 : 11.4);

      const sourceEta = { hydro: 0.78, wind: 0.42, solar: 0.22 }[state.source];
      const loadEta = { led: 0.80, incandescent: 0.10, heater: 0.95 }[state.loadType];
      const input = state.P_in;
      const electrical = input * sourceEta;
      const useful = electrical * loadEta;
      const sourceLoss = input - electrical;
      const loadLoss = electrical - useful;
      const teal = lab.isDark ? '#67e8f9' : '#036582';
      const gold = lab.isDark ? '#fcd34d' : '#895016';
      const green = lab.isDark ? '#6ee7b7' : '#166747';
      const heat = lab.isDark ? '#fdba74' : '#9a4330';
      const nodes = [
        {
          title: { hydro: 'Su Deposu', wind: 'Rüzgâr', solar: 'Güneş Işığı' }[state.source],
          readout: `${fmt(input, 0)} W giriş`, color: teal, kind: state.source
        },
        {
          title: state.source === 'solar' ? 'Fotovoltaik Panel' : 'Türbin ve Jeneratör',
          readout: `${fmt(electrical, 0)} W elektrik`,
          loss: `${fmt(sourceLoss, 0)} W ısı kaybı`, color: gold,
          kind: state.source === 'solar' ? 'panel' : 'turbine'
        },
        {
          title: { led: 'Işık Diyodu', incandescent: 'Akkor Lamba', heater: 'Isıtıcı' }[state.loadType],
          readout: `${fmt(useful, 0)} W yararlı güç`,
          loss: `${fmt(loadLoss, 0)} W ısı kaybı`, color: green, kind: state.loadType
        }
      ];
      const stage = stacked ? [7.1, 3.3, -0.5].map(y => [0, y]) : [-6.8, 0, 6.8].map(x => [x, 2.15]);
      const cardW = stacked ? 11.6 : 5.5;
      const cardH = stacked ? 2.85 : 4.8;
      const pipeColor = lab.isDark ? '#496677' : '#9ab6be';

      for (let i = 0; i < stage.length - 1; i++) {
        const [x1, y1] = stage[i];
        const [x2, y2] = stage[i + 1];
        const route = stacked
          ? [[x1, y1 - cardH / 2], [x2, y2 + cardH / 2]]
          : [[x1 + cardW / 2, y1], [x2 - cardW / 2, y2]];
        const ratio = i === 0 ? 1 : sourceEta;
        drawWire(lab, route, pipeColor, clamp(lab.scale * 0.29, 4, 13));
        drawWire(lab, route, nodes[i].color, clamp(lab.scale * 0.18 * ratio, 2, 9));
        if (input > 0) drawCarrierDots(lab, route, state.phase, 0.55, '#fbfdff', 2);
      }

      for (const [i, node] of nodes.entries()) {
        const [x, y] = stage[i];
        lab.drawCircuitPanel(x - cardW / 2, y + cardH / 2, x + cardW / 2, y - cardH / 2);
        drawEnergyApparatus(lab, stacked ? x - 3.55 : x, stacked ? y : y + 0.16,
          clamp(lab.scale * (stacked ? 0.06 : 0.047), 0.65, 1.42), node.kind, state.phase, node.color);
        const tx = lab.toScreen(stacked ? x - 1.7 : x, y).x;
        const p = value => lab.toScreen(x, y + value).y;
        const align = stacked ? 'left' : 'center';
        ctx.fillStyle = node.color;
        drawRichText(ctx, node.title, tx, p(stacked ? 0.83 : 1.69), 13, '700', align);
        ctx.fillStyle = c.text;
        drawRichText(ctx, node.readout, tx, p(stacked ? 0.00 : -1.22), 12, '700', align);
        if (node.loss) {
          ctx.fillStyle = heat;
          drawRichText(ctx, node.loss, tx, p(stacked ? -0.72 : -1.83), 10, '600', align);
        }
      }

      const barX = stacked ? 5.7 : 9.5;
      const barY = stacked ? [-3.08, -5.24, -7.41] : [-1.8, -3.1, -4.4];
      const rows = [
        ['Giriş gücü', input, teal],
        ['Elektrik ve ısı kaybı', electrical, gold, sourceLoss],
        [`Son denge · %${fmt(sourceEta * loadEta * 100, 1)} verim`, useful, green, sourceLoss + loadLoss]
      ];
      for (const [i, [label, val, color, loss]] of rows.entries()) {
        const left = lab.toScreen(-barX, barY[i]);
        const right = lab.toScreen(barX, barY[i]);
        const w = right.x - left.x;
        const h = clamp(lab.scale * 0.33, 7, 14);
        const filled = w * val / Math.max(1, input);
        ctx.save();
        ctx.fillStyle = c.text;
        drawRichText(ctx, label, left.x, left.y - h * 0.5 - 8, 11, '700', 'left');
        ctx.beginPath();
        ctx.roundRect(left.x, left.y - h * 0.5, w, h, 3);
        ctx.clip();
        ctx.fillStyle = lab.isDark ? '#284653' : '#d7e7e9';
        ctx.fillRect(left.x, left.y - h * 0.5, w, h);
        ctx.fillStyle = color;
        ctx.fillRect(left.x, left.y - h * 0.5, filled, h);
        if (loss > 0) {
          ctx.fillStyle = lab.isDark ? '#c56f50' : '#c38866';
          ctx.fillRect(left.x + filled, left.y - h * 0.5, w - filled, h);
        }
        ctx.restore();
      }
    },
    measure(state) {
      const srcEta = state.source === 'hydro' ? 0.78 : (state.source === 'wind' ? 0.42 : 0.22);
      const loadEta = state.loadType === 'led' ? 0.80 : (state.loadType === 'incandescent' ? 0.10 : 0.95);
      const P_in = state.P_in;
      const P_el = P_in * srcEta;
      const P_useful = P_el * loadEta;
      const P_loss = P_in - P_useful;
      const etaTot = srcEta * loadEta * 100;
      return {
        metrics: [
          { label: 'Giriş Gücü', value: fmt(P_in, 0), unit: 'W' },
          { label: 'Elektrik Gücü', value: fmt(P_el, 1), unit: 'W' },
          { label: 'Faydalı Çıkış', value: fmt(P_useful, 1), unit: 'W' },
          { label: 'Isı Kaybı', value: fmt(P_loss, 1), unit: 'W' },
          { label: 'Toplam Verim', value: fmt(etaTot, 1), unit: '%' },
          { label: 'Toplam Güç', value: fmt(P_useful + P_loss, 0), unit: 'W' }
        ],
        headers: ['Kaynak', 'Cihaz', 'P_gir (W)', 'P_el (W)', 'P_fay (W)', 'Verim (%)'],
        row: [
          ({ hydro: 'Hidroelektrik', wind: 'Rüzgar', solar: 'Güneş' }[state.source] || state.source),
          ({ led: 'LED Lamba', incandescent: 'Akkor Ampul', heater: 'Isıtıcı' }[state.loadType] || state.loadType),
          fmt(P_in, 0),
          fmt(P_el, 1),
          fmt(P_useful, 1),
          fmt(etaTot, 1)
        ],
        plot: {
          title: 'Çıkış - Giriş Gücü',
          xLabel: 'P_gir (W)',
          yLabel: 'Çıkış gücü (W)',
          xMin: 0,
          xMax: 1000,
          yMin: 0,
          yMax: 1000,
          color: PALETTE.emerald,
          primaryLabel: 'Yararlı çıkış',
          curveFn: (pin) => pin * srcEta * loadEta,
          secondaryFn: (pin) => pin,
          secondaryColor: PALETTE.slate,
          secondaryLabel: 'Kayıpsız dönüşüm',
          point: { x: P_in, y: P_useful }
        }
      };
    }
  },

  /* =========================================================================
   * 5. FİZ.10.2.5 — Yenilenebilir ve Yenilenemeyen Enerji Kaynakları & Verim
   * ========================================================================= */
  {
    code: 'FİZ.10.2.5',
    grade: 10,
    theme: 'Enerji',
    mode: '2d',
    title: 'Enerji Kaynakları ve Verim',
    skill: 'FBAB12 • Santral Verimi, Rüzgar Gücü ve Çevresel Etki',
    outcome: 'Güneş paneli, rüzgar türbini, hidroelektrik ve termik santralleri çıkış gücü, verim ve CO_2 emisyonu açısından karşılaştırır.',
    context: 'Bir bölgenin elektrik ihtiyacını karşılamak için farklı yenilenebilir ve fosil yakıtlı santrallerin güç üretimini ve karbon ayak izini analiz etmek.',
    steps: [
      'Tahmin Et: Rüzgâr hızı iki katına çıktığında rüzgâr türbininden elde edilen güç de iki katına mı çıkar? Santral verimlerini önceden sırala.',
      'Gözle: Farklı santral türlerini seç; kaynak şiddetini ve ünite sayısını değiştirerek çıkış gücü, verim ve emisyon değerlerini karşılaştır.',
      'Açıkla: Yenilenebilir ve termik kaynakların enerji verimi, güç ölçeklenmesi ve çevresel etki yönünden güçlü ve sınırlı yanlarını açıkla.'
    ],
    misconception: 'Rüzgar hızı 2 katına çıkarsa türbin gücü de 2 katına çıkar yanılgısı; hava kütlesi ve kinetik enerji birlikte arttığı için türbin gücü çok daha hızlı (8 kat) artar.',
    boundary: 'Rüzgar türbini için hava yoğunluğu ρ = 1.225 kg/m^3, rotor yarıçapı R = 25 m ve Betz altı güç katsayısı C_p = 0.42 alınmıştır.',
    legend: [
      { color: PALETTE.cyan, label: 'Rüzgar / Hidro' },
      { color: PALETTE.amber, label: 'Güneş Paneli' },
      { color: PALETTE.red, label: 'Termik Santral' }
    ],
    controls: [
      {
        id: 'plant',
        label: 'Santral Türü',
        type: 'select',
        default: 'wind',
        options: [
          { value: 'wind', label: 'Rüzgar Türbini' },
          { value: 'solar', label: 'Güneş Tarlası' },
          { value: 'hydro', label: 'Hidroelektrik' },
          { value: 'thermal', label: 'Termik Santral' }
        ]
      },
      { id: 'resource', label: 'Kaynak Şiddeti', min: 3, max: 15, step: 0.5, default: 10, unit: 'svy' },
      { id: 'units', label: 'Ünite Sayısı', min: 1, max: 5, step: 1, default: 2, unit: 'adet' }
    ],
    presets: [
      { label: 'Rüzgar (10 m/s)', values: { plant: 'wind', resource: 10, units: 2 } },
      { label: 'Güneş Tarlası', values: { plant: 'solar', resource: 10, units: 3 } },
      { label: 'Termik Santral', values: { plant: 'thermal', resource: 10, units: 2 } }
    ],
    probe: {
      question: 'Bir rüzgar türbininde rüzgar hızı 5 m/s değerinden 10 m/s değerine çıkarsa türbinin ürettiği elektriksel güç kaç katına çıkar?',
      options: ['2 katına', '4 katına', '8 katına', '16 katına'],
      correct: 2,
      explanation: 'Rüzgar hızı 2 katına çıktığında birim zamanda kanatlardan geçen hava kütlesi 2 katına ve birim kütlenin kinetik enerjisi 4 katına çıktığından türbin gücü 2 · 4 = 8 katına çıkar.'
    },
    init(state) {
      state.angle = 0;
    },
    update(state, dt) {
      state.angle += dt * (0.6 + state.resource * 0.25);
    },
    render2D(lab, state) {
      const { left, right } = lab.insets;
      const stacked = lab.width - left - right < 600;
      lab.setView(0, 0, stacked ? 13 : 22, '', stacked ? 22.5 : 12.32);
      const ctx = lab.ctx;
      const c = lab.colors;

      const calcPlant = (type, r, n) => {
        if (type === 'wind') {
          const A = Math.PI * 25 * 25;
          const P = n * 0.5 * 1.225 * A * Math.pow(r, 3) * 0.42 / 1000; // kW
          return { P, eta: 42, co2: 0, renewable: 'Evet', color: PALETTE.cyan, name: 'Rüzgar' };
        }
        if (type === 'solar') {
          const I = r * 70; // W/m^2
          const A = 3000;
          const P = (n * I * A * 0.22) / 1000; // kW
          return { P, eta: 22, co2: 0, renewable: 'Evet', color: PALETTE.amber, name: 'Güneş' };
        }
        if (type === 'hydro') {
          const Q = r * 0.9; // m^3/s
          const h = 45;
          const P = (n * 1000 * CONST.g * Q * h * 0.88) / 1000; // kW
          return { P, eta: 88, co2: 0, renewable: 'Evet', color: PALETTE.blue, name: 'Hidro' };
        }
        const P = n * r * 260 * 0.36; // kW
        return { P, eta: 36, co2: 900, renewable: 'Hayır', color: PALETTE.red, name: 'Termik' };
      };

      const all = ['wind', 'solar', 'hydro', 'thermal'].map((k) => ({ key: k, ...calcPlant(k, state.resource, state.units) }));

      const stagePoint = (x, y) => lab.toScreen(x + (stacked ? 5.35 : 0), y + (stacked ? 5.0 : 0));
      // Frame the operating plant together with its foundation.
      const stTL = stagePoint(-10.2, 5.2);
      const stBR = stagePoint(-0.4, -4.4);
      ctx.save();
      const skyG = ctx.createLinearGradient(0, stTL.y, 0, stBR.y);
      if (state.plant === 'thermal') {
        skyG.addColorStop(0, lab.isDark ? 'rgba(69, 10, 10, 0.35)' : 'rgba(254, 226, 226, 0.55)');
        skyG.addColorStop(1, lab.isDark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(226, 232, 240, 0.70)');
      } else {
        skyG.addColorStop(0, lab.isDark ? 'rgba(14, 116, 144, 0.25)' : 'rgba(186, 230, 253, 0.55)');
        skyG.addColorStop(1, lab.isDark ? 'rgba(15, 23, 42, 0.48)' : 'rgba(241, 245, 249, 0.72)');
      }
      ctx.fillStyle = skyG;
      ctx.strokeStyle = c.gridMajor || 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(stTL.x, stTL.y, stBR.x - stTL.x, stBR.y - stTL.y, 10);
      ctx.fill();
      ctx.stroke();
      ctx.clip();

      if (state.plant === 'wind') {
        const hub = stagePoint(-5.3, 1.3);
        const base = stagePoint(-5.3, -4.4);
        // Layered pale rolling hills horizon for spatial depth
        const stW = Math.max(1, stBR.x - stTL.x);
        ctx.fillStyle = lab.isDark ? 'rgba(30, 58, 72, 0.36)' : 'rgba(148, 178, 174, 0.28)';
        ctx.beginPath();
        ctx.moveTo(stTL.x, stBR.y);
        ctx.quadraticCurveTo(stTL.x + stW * 0.28, stBR.y - 54, stTL.x + stW * 0.62, stBR.y - 26);
        ctx.quadraticCurveTo(stTL.x + stW * 0.84, stBR.y - 12, stBR.x, stBR.y - 38);
        ctx.lineTo(stBR.x, stBR.y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = lab.isDark ? 'rgba(20, 42, 54, 0.52)' : 'rgba(126, 158, 152, 0.32)';
        ctx.beginPath();
        ctx.moveTo(stTL.x, stBR.y);
        ctx.quadraticCurveTo(stTL.x + stW * 0.40, stBR.y - 16, stTL.x + stW * 0.78, stBR.y - 32);
        ctx.lineTo(stBR.x, stBR.y - 20);
        ctx.lineTo(stBR.x, stBR.y);
        ctx.closePath();
        ctx.fill();
        // Two distant miniature background turbines for wind-farm scale
        for (const [bxW, byW, scB, phB] of [[-8.25, -3.55, 0.36, 0.7], [-2.15, -3.72, 0.28, 2.1]]) {
          const bBase = stagePoint(bxW, byW);
          const hPx = 112 * scB * Math.min(1, lab.scale / 29);
          const bLen = 74 * scB * Math.min(1, lab.scale / 29);
          ctx.save();
          ctx.globalAlpha = lab.isDark ? 0.30 : 0.42;
          ctx.strokeStyle = lab.isDark ? '#cbd5e1' : '#475569';
          ctx.lineWidth = Math.max(1.2, 5 * scB);
          ctx.beginPath(); ctx.moveTo(bBase.x, bBase.y + 10); ctx.lineTo(bBase.x, bBase.y - hPx); ctx.stroke();
          ctx.translate(bBase.x, bBase.y - hPx);
          ctx.rotate(state.angle * 0.92 + phB);
          ctx.lineWidth = Math.max(1, 3.2 * scB);
          for (let bi = 0; bi < 3; bi++) {
            ctx.rotate((2 * Math.PI) / 3);
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -bLen); ctx.stroke();
          }
          ctx.restore();
        }
        // Subtle aerodynamic wind streamlines
        ctx.strokeStyle = lab.isDark ? '#67e8f9' : '#0f6b63';
        ctx.lineWidth = 1.45;
        for (let wy = -2.0; wy <= 3.6; wy += 1.4) {
          const sx = -10.2 + ((state.angle * 2.1 + wy * 1.45 + 12) % 8.4);
          const pW1 = stagePoint(sx, wy);
          const pW2 = stagePoint(sx + 1.85, wy);
          ctx.globalAlpha = lab.isDark ? 0.42 : 0.38;
          ctx.beginPath();
          ctx.moveTo(pW1.x, pW1.y);
          ctx.quadraticCurveTo((pW1.x + pW2.x) * 0.5, pW1.y - 3, pW2.x, pW2.y);
          ctx.stroke();
          ctx.fillStyle = ctx.strokeStyle;
          ctx.beginPath();
          ctx.moveTo(pW2.x + 3.5, pW2.y);
          ctx.lineTo(pW2.x - 2.5, pW2.y - 2.4);
          ctx.lineTo(pW2.x - 2.5, pW2.y + 2.4);
          ctx.closePath();
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        // Tapered steel wind turbine tower with metallic shading
        const towGrad = ctx.createLinearGradient(hub.x - 11, 0, hub.x + 11, 0);
        towGrad.addColorStop(0, '#475569');
        towGrad.addColorStop(0.45, '#f8fafc');
        towGrad.addColorStop(1, '#334155');
        ctx.fillStyle = towGrad;
        ctx.beginPath();
        ctx.moveTo(base.x - 11, base.y);
        ctx.lineTo(hub.x - 5, hub.y);
        ctx.lineTo(hub.x + 5, hub.y);
        ctx.lineTo(base.x + 11, base.y);
        ctx.closePath();
        ctx.fill();
        const foundation = stagePoint(-5.3, -3.94);
        ctx.fillStyle = '#334c57';
        ctx.beginPath();
        ctx.roundRect(foundation.x - 23, foundation.y, 46, Math.max(6, base.y - foundation.y), 3);
        ctx.fill();
        // Nacelle housing
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(hub.x - 10, hub.y - 8, 22, 16, 6); ctx.fill(); ctx.stroke();

        const bladeScale = Math.min(1, lab.scale / 29);
        ctx.translate(hub.x, hub.y);
        ctx.scale(bladeScale, bladeScale);
        ctx.rotate(state.angle);
        for (let i = 0; i < 3; i++) {
          ctx.rotate((2 * Math.PI) / 3);
          const blG = ctx.createLinearGradient(-4, -40, 9, -40);
          blG.addColorStop(0, '#ffffff');
          blG.addColorStop(0.58, '#e2e8f0');
          blG.addColorStop(1, '#94a3b8');
          ctx.fillStyle = blG;
          ctx.strokeStyle = lab.isDark ? '#cbd5e1' : '#475569';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(9.5, -32, 1.8, -82);
          ctx.quadraticCurveTo(-4.5, -36, 0, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Subtle blade-tip aviation safety stripe
          ctx.strokeStyle = '#0f6b63';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(1.1, -72);
          ctx.lineTo(1.7, -80);
          ctx.stroke();
        }
        const hubGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, 10);
        hubGrad.addColorStop(0, '#ffffff');
        hubGrad.addColorStop(1, '#475569');
        ctx.fillStyle = hubGrad;
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
      } else if (state.plant === 'solar') {
        // Glowing sun with corona & animated photon rays
        const sun = stagePoint(-8.2, 3.4);
        const halo = ctx.createRadialGradient(sun.x, sun.y, 10, sun.x, sun.y, 58);
        halo.addColorStop(0, '#fef08a');
        halo.addColorStop(0.45, 'rgba(250, 204, 21, 0.45)');
        halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(sun.x, sun.y, 58, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(sun.x, sun.y, 20, 0, Math.PI * 2); ctx.fill();

        // Soft horizon terrain & subtle secondary rear PV array row for scale
        const stWS = Math.max(1, stBR.x - stTL.x);
        ctx.fillStyle = lab.isDark ? 'rgba(30, 41, 59, 0.56)' : 'rgba(182, 198, 194, 0.42)';
        ctx.beginPath();
        ctx.moveTo(stTL.x, stBR.y);
        ctx.quadraticCurveTo(stTL.x + stWS * 0.5, stBR.y - 34, stBR.x, stBR.y - 18);
        ctx.lineTo(stBR.x, stBR.y);
        ctx.closePath();
        ctx.fill();
        for (const rxW of [-8.1, -2.2]) {
          const rp = stagePoint(rxW, -3.2);
          ctx.save();
          ctx.globalAlpha = lab.isDark ? 0.36 : 0.42;
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(rp.x, rp.y); ctx.lineTo(rp.x, stBR.y); ctx.stroke();
          ctx.translate(rp.x, rp.y);
          ctx.rotate(-0.34);
          ctx.fillStyle = '#1e3a5f';
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.roundRect(-28, -9, 56, 18, 2); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
        // Steel pedestal mount, junction box & vertical DC conduit on ground
        const pMnt = stagePoint(-5.2, -4.4);
        const pCtr = stagePoint(-5.2, -1.6);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(pMnt.x, pMnt.y); ctx.lineTo(pCtr.x, pCtr.y); ctx.stroke();
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(pMnt.x + 5, pMnt.y - 6); ctx.lineTo(pCtr.x + 5, pCtr.y + 10); ctx.stroke();
        ctx.fillStyle = '#475569';
        ctx.fillRect(pMnt.x + 2, pMnt.y - 24, 9, 11);
        ctx.fillStyle = '#334155';
        ctx.fillRect(pMnt.x - 22, pMnt.y - 6, 44, 6);

        // Animated solar rays hitting angled PV array
        for (let r = 0; r < 4; r++) {
          const sx = sun.x + 12 + r * 10;
          const sy = sun.y + 18 - r * 3;
          const ex = pCtr.x - 52 + r * 34;
          const ey = pCtr.y - 16 - r * 4;
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.48)';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 5]);
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
          const u = (state.angle * 0.28 + r * 0.25) % 1;
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath(); ctx.arc(sx + (ex - sx) * u, sy + (ey - sy) * u, 3.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.setLineDash([]);

        // Tilted photovoltaic solar array with silicon cell grid & aluminum frame
        ctx.save();
        ctx.translate(pCtr.x, pCtr.y);
        ctx.rotate(-0.34);
        const pvG = ctx.createLinearGradient(-74, -22, 74, 22);
        pvG.addColorStop(0, '#1e3a8a');
        pvG.addColorStop(0.45, '#0284c7');
        pvG.addColorStop(1, '#172554');
        ctx.fillStyle = pvG;
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(-74, -22, 148, 44, 4); ctx.fill(); ctx.stroke();
        // Silicon cell grid lines
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
        ctx.lineWidth = 1.1;
        for (let gx = -50; gx <= 50; gx += 25) {
          ctx.beginPath(); ctx.moveTo(gx, -21); ctx.lineTo(gx, 21); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(-73, 0); ctx.lineTo(73, 0); ctx.stroke();
        // Fine silver micro-busbars & subtle diagonal glass reflection sheen
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
        ctx.lineWidth = 0.65;
        for (const by of [-11, 11]) {
          ctx.beginPath(); ctx.moveTo(-72, by); ctx.lineTo(72, by); ctx.stroke();
        }
        ctx.save();
        ctx.beginPath(); ctx.roundRect(-72, -20, 144, 40, 2.5); ctx.clip();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.beginPath();
        ctx.moveTo(-42, -22); ctx.lineTo(-14, -22); ctx.lineTo(-38, 22); ctx.lineTo(-66, 22);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.restore();
      } else if (state.plant === 'hydro') {
        const damL = stagePoint(-10.2, 2.2);
        const damR = stagePoint(-5.4, -4.4);
        // Deep reservoir water gradient
        const resG = ctx.createLinearGradient(0, damL.y, 0, damR.y);
        resG.addColorStop(0, 'rgba(56, 189, 248, 0.65)');
        resG.addColorStop(1, 'rgba(2, 132, 199, 0.90)');
        ctx.fillStyle = resG;
        ctx.fillRect(damL.x, damL.y, damR.x - damL.x, damR.y - damL.y);
        // Tailrace water channel on right
        const tailL = stagePoint(-4.2, -3.5);
        const tailR = stagePoint(-0.4, -4.4);
        // Subtle reservoir surface ripples & head-height dimension cue (h = 45 m)
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.58)';
        ctx.lineWidth = 1.2;
        for (let ri = 0; ri < 3; ri++) {
          const rx = damL.x + 14 + ri * 38;
          ctx.beginPath(); ctx.moveTo(rx, damL.y + 4 + ri * 6); ctx.lineTo(rx + 22, damL.y + 4 + ri * 6); ctx.stroke();
        }
        const hx = damL.x + 14;
        ctx.strokeStyle = 'rgba(241, 245, 249, 0.72)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx, damL.y + 2); ctx.lineTo(hx, tailL.y);
        ctx.moveTo(hx - 4, damL.y + 2); ctx.lineTo(hx + 4, damL.y + 2);
        ctx.moveTo(hx - 4, tailL.y); ctx.lineTo(hx + 4, tailL.y);
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 8.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('h = 45 m', hx + 5, (damL.y + tailL.y) * 0.5 + 3);
        ctx.fillStyle = 'rgba(14, 165, 233, 0.55)';
        ctx.fillRect(tailL.x, tailL.y, tailR.x - tailL.x, tailR.y - tailL.y);
        // Gentle frothy discharge streamlines in tailrace channel
        ctx.strokeStyle = 'rgba(240, 249, 255, 0.65)';
        ctx.lineWidth = 1.2;
        for (let fi = 0; fi < 3; fi++) {
          const fx = tailL.x + 18 + ((state.angle * 16 + fi * 28) % Math.max(24, tailR.x - tailL.x - 32));
          ctx.beginPath(); ctx.moveTo(fx, tailL.y + 4 + fi * 5); ctx.lineTo(fx + 16, tailL.y + 4 + fi * 5); ctx.stroke();
        }

        // Reinforced concrete gravity dam wall
        const damG = ctx.createLinearGradient(damR.x - 20, 0, damR.x + 36, 0);
        damG.addColorStop(0, '#64748b');
        damG.addColorStop(0.5, '#94a3b8');
        damG.addColorStop(1, '#334155');
        ctx.fillStyle = damG;
        ctx.beginPath();
        ctx.moveTo(damR.x - 16, damL.y - 16);
        ctx.lineTo(damR.x + 6, damL.y - 16);
        ctx.lineTo(damR.x + 34, damR.y);
        ctx.lineTo(damR.x - 16, damR.y);
        ctx.closePath();
        ctx.fill();

        // Pressurized steel penstock pipe carrying water down to turbine
        const pIn = stagePoint(-6.0, 0.4);
        const tC = stagePoint(-3.0, -3.3);
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(pIn.x, pIn.y); ctx.lineTo(tC.x, tC.y); ctx.stroke();
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 8]);
        ctx.lineDashOffset = -state.angle * 22;
        ctx.stroke();
        ctx.setLineDash([]);

        // Steel trash-rack intake screen bars at penstock mouth
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.6;
        for (let gi = -8; gi <= 8; gi += 4) {
          ctx.beginPath(); ctx.moveTo(pIn.x - 6, pIn.y + gi); ctx.lineTo(pIn.x - 1, pIn.y + gi); ctx.stroke();
        }
        // Architectural beveled concrete powerhouse enclosure above turbine runner
        ctx.fillStyle = lab.isDark ? '#334155' : '#64748b';
        ctx.fillRect(tC.x - 30, tC.y - 34, 60, Math.max(30, damR.y - (tC.y - 34)));
        ctx.fillStyle = lab.isDark ? '#475569' : '#475569';
        ctx.fillRect(tC.x - 34, tC.y - 39, 68, 6);
        // Spinning hydro turbine runner with subtle copper stator ring
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(tC.x, tC.y, 23, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(tC.x, tC.y, 19.5, 0, Math.PI * 2); ctx.stroke();
        ctx.save();
        ctx.translate(tC.x, tC.y);
        ctx.rotate(state.angle * 1.8);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3.5;
        for (let i = 0; i < 6; i++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(19, 0); ctx.stroke();
        }
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else {
        // Thermal Power Station: Boiler building + glowing furnace + hyperbolic cooling tower + CO2 plume
        const b1 = stagePoint(-9.2, -0.6);
        const b2 = stagePoint(-4.8, -4.4);
        const bldG = ctx.createLinearGradient(b1.x, 0, b2.x, 0);
        bldG.addColorStop(0, '#334155');
        bldG.addColorStop(1, '#1e293b');
        ctx.fillStyle = bldG;
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.6;
        ctx.fillRect(b1.x, b1.y, b2.x - b1.x, b2.y - b1.y);
        ctx.strokeRect(b1.x, b1.y, b2.x - b1.x, b2.y - b1.y);

        // Glowing coal furnace window inside boiler building
        const fW = (b2.x - b1.x) * 0.55;
        const fG = ctx.createRadialGradient(b1.x + (b2.x - b1.x) * 0.5, b2.y - 26, 2, b1.x + (b2.x - b1.x) * 0.5, b2.y - 26, 28);
        fG.addColorStop(0, '#fef08a');
        fG.addColorStop(0.5, '#f97316');
        fG.addColorStop(1, '#991b1b');
        ctx.fillStyle = fG;
        ctx.beginPath(); ctx.roundRect(b1.x + (b2.x - b1.x - fW) * 0.5, b2.y - 42, fW, 28, 4); ctx.fill();

        // Smokestack chimney + warning stripes
        ctx.fillStyle = '#475569';
        ctx.fillRect(b1.x + 16, b1.y - 76, 18, 76);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(b1.x + 16, b1.y - 70, 18, 8);
        ctx.fillRect(b1.x + 16, b1.y - 54, 18, 8);

        // Hyperbolic concrete cooling tower on right
        const ctB = stagePoint(-2.8, -4.4);
        const ctT = stagePoint(-2.8, 0.2);
        const ctG = ctx.createLinearGradient(ctB.x - 32, 0, ctB.x + 32, 0);
        ctG.addColorStop(0, '#475569');
        ctG.addColorStop(0.45, '#94a3b8');
        ctG.addColorStop(1, '#1e293b');
        ctx.fillStyle = ctG;
        ctx.beginPath();
        ctx.moveTo(ctB.x - 32, ctB.y);
        ctx.quadraticCurveTo(ctB.x - 16, (ctB.y + ctT.y) * 0.5, ctT.x - 20, ctT.y);
        ctx.lineTo(ctT.x + 20, ctT.y);
        ctx.quadraticCurveTo(ctB.x + 16, (ctB.y + ctT.y) * 0.5, ctB.x + 32, ctB.y);
        ctx.closePath();
        ctx.fill();

        // Insulated horizontal steam line & compact turbine-generator drum between boiler and cooling tower
        const pipeY = (b1.y + b2.y) * 0.5 - 6;
        const pipeEndX = ctB.x - 24;
        if (pipeEndX > b2.x + 4) {
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 5.5;
          ctx.beginPath(); ctx.moveTo(b2.x, pipeY); ctx.lineTo(pipeEndX, pipeY); ctx.stroke();
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1;
          ctx.strokeRect(b2.x, pipeY - 2.8, pipeEndX - b2.x, 5.6);
          const midTX = (b2.x + pipeEndX) * 0.5;
          ctx.fillStyle = '#475569';
          ctx.fillRect(midTX - 8, b2.y - 7, 3.5, 7);
          ctx.fillRect(midTX + 4.5, b2.y - 7, 3.5, 7);
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.roundRect(midTX - 12, b2.y - 26, 24, 20, 5); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(midTX, pipeY + 3); ctx.lineTo(midTX, b2.y - 26); ctx.stroke();
        }
        // Soft pale water-vapor plume drifting from hyperbolic cooling tower
        for (let i = 0; i < 5; i++) {
          const drift = ((state.angle * 14 + i * 24) % 112);
          const alpha = clamp(0.42 - drift / 280, 0.04, 0.42);
          ctx.fillStyle = lab.isDark
            ? `rgba(226, 232, 240, ${(alpha * 0.58).toFixed(2)})`
            : `rgba(255, 255, 255, ${(alpha * 0.92).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(ctT.x + drift * 0.35, ctT.y - 10 - drift * 0.52, 12 + drift * 0.16, 0, Math.PI * 2);
          ctx.fill();
        }
        // Muted warm-slate flue exhaust drifting from striped smokestack (distinct from white vapor)
        for (let i = 0; i < 6; i++) {
          const drift = ((state.angle * 18 + i * 22) % 125);
          const alpha = clamp(0.38 - drift / 340, 0.04, 0.38);
          ctx.fillStyle = lab.isDark
            ? `rgba(148, 132, 130, ${alpha.toFixed(2)})`
            : `rgba(100, 92, 92, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(b1.x + 25 + drift * 0.62, b1.y - 84 - drift * 0.40, 8.5 + drift * 0.13, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      lab.drawLabBench(stacked ? 0.6 : -4.4, stacked ? -4.85 : -10.2, stacked ? 4.95 : -0.4,
        { thickness: 0.28, ticks: false, material: 'steel' });

      const pTL = lab.toScreen(stacked ? -5.7 : 0.4, stacked ? -0.05 : 5.2);
      const pBR = lab.toScreen(stacked ? 5.7 : 10.0, stacked ? -10.4 : -5.2);
      const w = pBR.x - pTL.x;
      const h = pBR.y - pTL.y;
      const maxP = Math.max(500, ...all.map(item => item.P));
      const spectral = lab.isDark ? ['#67d9ec', '#f5bb55', '#84b6fa', '#f29982'] : ['#1e7790', '#9a6420', '#406ca0', '#a54d38'];
      ctx.save();
      drawInstrumentCase(lab, pTL.x, pTL.y, w, h, 9);
      ctx.fillStyle = c.text;
      drawRichText(ctx, 'Santrallerin Çıkış Gücü', pTL.x + w / 2, pTL.y + 15, 12, '700', 'center');
      const rowH = (h - 30) / 4;
      for (const [i, item] of all.entries()) {
        const y = pTL.y + 23 + (i + 0.5) * rowH;
        const selected = item.key === state.plant;
        if (selected) {
          ctx.fillStyle = lab.isDark ? '#314e5d' : '#d5e8e7';
          ctx.beginPath();
          ctx.roundRect(pTL.x + 5, y - rowH / 2 + 1, w - 10, rowH - 2, 4);
          ctx.fill();
        }
        ctx.fillStyle = c.text;
        drawRichText(ctx, item.name, pTL.x + 13, y - 8, 11, selected ? '800' : '600', 'left');
        drawRichText(ctx, `${fmt(item.P / 1000, 2)} MW · %${item.eta}`, pBR.x - 13, y - 8, 10, '700', 'right');
        const valueWidth = (w - 26) * item.P / maxP;
        ctx.fillStyle = lab.isDark ? '#4b6773' : '#c6d9dc';
        ctx.fillRect(pTL.x + 13, y + 4, w - 26, 5);
        ctx.fillStyle = spectral[i];
        ctx.fillRect(pTL.x + 13, y + 4, valueWidth, 5);
      }
      ctx.restore();
    },
    measure(state) {
      const calc = (r) => {
        if (state.plant === 'wind') return (state.units * 0.5 * 1.225 * Math.PI * 625 * Math.pow(r, 3) * 0.42) / 1000;
        if (state.plant === 'solar') return (state.units * r * 70 * 3000 * 0.22) / 1000;
        if (state.plant === 'hydro') return (state.units * 1000 * CONST.g * (r * 0.9) * 45 * 0.88) / 1000;
        return state.units * r * 260 * 0.36;
      };
      const P = calc(state.resource);
      const eta = state.plant === 'wind' ? 42 : (state.plant === 'solar' ? 22 : (state.plant === 'hydro' ? 88 : 36));
      const co2 = state.plant === 'thermal' ? 900 : 0;
      const dailyMWh = (P * 24) / 1000;
      return {
        metrics: [
          { label: 'Çıkış Gücü', value: fmt(P, 0), unit: 'kW' },
          { label: 'Verim', value: fmt(eta, 0), unit: '%' },
          { label: 'Karbon Salımı', value: fmt(co2, 0), unit: 'g/kWh' },
          { label: 'Günlük Üretim', value: fmt(dailyMWh, 1), unit: 'MWh' },
          { label: 'Kaynak Türü', value: state.plant === 'thermal' ? 'Fosil' : 'Yenilenebilir', unit: '' },
          { label: 'Ünite Sayısı', value: fmt(state.units, 0), unit: 'adet' }
        ],
        headers: ['Santral', 'Şiddet', 'Ünite', 'P (kW)', 'Verim (%)', 'CO_2 (g/kWh)'],
        row: [
          ({ wind: 'Rüzgar', solar: 'Güneş', hydro: 'Hidroelektrik', thermal: 'Termik' }[state.plant] || state.plant),
          fmt(state.resource, 1),
          fmt(state.units, 0),
          fmt(P, 0),
          fmt(eta, 0),
          fmt(co2, 0)
        ],
        plot: {
          title: 'Santral Güç Eğrisi',
          xLabel: 'Kaynak Şiddeti',
          yLabel: 'Güç (kW)',
          xMin: 0,
          xMax: 15,
          yMin: 0,
          yMax: Math.max(500, calc(15) * 1.1),
          color: state.plant === 'thermal' ? PALETTE.red : PALETTE.cyan,
          curveFn: (r) => calc(r),
          point: { x: state.resource, y: P }
        }
      };
    }
  },

  /* =========================================================================
   * 6. FİZ.10.3.2 — İletken ve İyonik Ortamlarda Elektrik Akımı
   * ========================================================================= */
  {
    code: 'FİZ.10.3.2',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    title: 'İletken ve İyonik Akım',
    skill: 'FBAB8 • Mikroskobik Yük Taşıyıcıları ve Akım Yönü',
    outcome: 'Metal iletkenlerde serbest elektronların sürüklenme hareketini ve elektrolit sıvılarda pozitif-negatif iyonların zıt yönlü hareketini elektrik akımıyla ilişkilendirir.',
    context: 'Bakır bir tel içindeki elektron sürüklenme hızı (v_d) ile tuzlu su (NaCl) elektrolit kabındaki katyon ve anyon göçünü mikroskobik düzeyde karşılaştırmak.',
    steps: [
      'Tahmin Et: Düğmeye bastığında lamba anında yanıyorsa metal teldeki elektronlar ışık hızıyla mı ilerler? Sıvı elektrolitte yükü ne taşır?',
      'Gözle: Metal iletken ve iyonik sıvı ortamlarını seç; gerilim ve direnci değiştirerek negatif/pozitif taşıyıcıların hareket yönlerini ve akımı incele.',
      'Açıkla: Geleneksel akım yönü ile elektronların ve iyonların hareket yönlerini ayırt et; sürüklenme hızı ile elektrik alanı etkisini karşılaştır.'
    ],
    misconception: 'Metal telde elektrik akımı ışık hızıyla giden elektronlardan oluşur yanılgısı; elektrik alanı çok hızlı yayılır ancak elektronların sürüklenme hızı v_d saniyede milimetrenin kesri kadardır.',
    boundary: 'Bakır tel için kesit alanı A = 1 mm^2 ve serbest elektron yoğunluğu n = 8.5×10^28 m^-3 alınmıştır.',
    legend: [
      { color: PALETTE.blue, label: 'Elektron / Anyon' },
      { color: PALETTE.red, label: 'Pozitif İyon' },
      { color: PALETTE.amber, label: 'Akım Yönü' }
    ],
    controls: [
      {
        id: 'medium',
        label: 'İletim Ortamı',
        type: 'select',
        default: 'metal',
        options: [
          { value: 'metal', label: 'Bakır İletken' },
          { value: 'electrolyte', label: 'Tuzlu Su Çözeltisi' }
        ]
      },
      { id: 'V', label: 'Gerilim', min: 2, max: 24, step: 1, default: 12, unit: 'V' },
      { id: 'R', label: 'Ortam Direnci', min: 2, max: 20, step: 1, default: 6, unit: 'Ω' }
    ],
    presets: [
      { label: 'Bakır Tel', values: { medium: 'metal', V: 12, R: 6 } },
      { label: 'Yüksek Akım', values: { medium: 'metal', V: 24, R: 2 } },
      { label: 'İyonik Çözelti', values: { medium: 'electrolyte', V: 12, R: 6 } }
    ],
    probe: {
      question: 'Bir iyonik elektrolit çözeltisinde 2 saniye boyunca kesitten sağa doğru 4 C pozitif iyon ve sola doğru 6 C negatif iyon geçerse, devredeki elektrik akımı kaç Amperdir?',
      options: ['1 A', '2 A', '5 A', '10 A'],
      correct: 2,
      explanation: 'Zıt yönlerde hareket eden zıt işaretli iyonlar aynı yönde elektrik akımı katkısı oluşturur. 2 saniyede toplam 4 + 6 = 10 C yük taşındığından birim zamandaki yük geçişi (akım şiddeti) 10 / 2 = 5 A olur.'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      const I = state.V / state.R;
      state.phase += dt * I * 0.55;
    },
    render2D(lab, state) {
      lab.setView(0, 0, 22);
      const ctx = lab.ctx;
      const c = lab.colors;
      const I = state.V / state.R;

      // Top battery terminals (+ on left, - on right)
      const pL = lab.toScreen(-8.2, 0);
      const pR = lab.toScreen(8.2, 0);

      // Conventional Current Arrow I (always Left + -> Right -)
      lab.drawVector(-3.0, 4.4, 6.0, 0, { color: PALETTE.amber, label: 'I' });

      if (state.medium === 'metal') {
        // 3D Metallic Copper Wire Cylinder with Specular Highlight & End Caps
        const pTL = lab.toScreen(-8.0, 2.4);
        const pBR = lab.toScreen(8.0, -2.4);
        const cylH = pBR.y - pTL.y;
        ctx.save();
        const cuGrad = ctx.createLinearGradient(0, pTL.y, 0, pBR.y);
        cuGrad.addColorStop(0, 'rgba(120, 53, 15, 0.55)');
        cuGrad.addColorStop(0.22, 'rgba(251, 191, 36, 0.35)');
        cuGrad.addColorStop(0.5, 'rgba(180, 83, 9, 0.22)');
        cuGrad.addColorStop(0.85, 'rgba(120, 53, 15, 0.48)');
        cuGrad.addColorStop(1, 'rgba(69, 26, 3, 0.65)');
        ctx.fillStyle = cuGrad;
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(pTL.x, pTL.y, pBR.x - pTL.x, cylH, 14);
        ctx.fill();
        ctx.stroke();

        // Top glossy copper reflection ribbon
        ctx.fillStyle = 'rgba(254, 243, 199, 0.22)';
        ctx.fillRect(pTL.x + 12, pTL.y + 6, pBR.x - pTL.x - 24, 5);

        // Fixed copper lattice + ions
        for (let col = -6.4; col <= 6.5; col += 2.1) {
          for (let row = -1.2; row <= 1.3; row += 1.2) {
            const sp = lab.toScreen(col, row);
            ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = PALETTE.red;
            drawRichText(ctx, '+', sp.x, sp.y, 12, '700', 'center');
          }
        }

        // Drifting free electrons moving RIGHT -> LEFT (- to +) in interstitial channels between '+' ions
        const eLanes = [-1.80, -0.60, 0.60, 1.80];
        for (let i = 0; i < 20; i++) {
          const laneY = eLanes[i % eLanes.length];
          const xRaw = -7.5 + (((i * 2.25 - state.phase * 1.6) % 15) + 15) % 15;
          const yRaw = laneY + Math.sin(state.phase * 3.5 + i * 1.7) * 0.10;
          const sp = lab.toScreen(xRaw, yRaw);
          ctx.fillStyle = PALETTE.blue;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          drawRichText(ctx, '-', sp.x, sp.y - 0.5, 10, '800', 'center');
        }
        ctx.restore();

        lab.drawVector(2.2, -3.6, -4.4, 0, { color: PALETTE.blue, label: 'v_d' });
      } else {
        // Electrolyte Glass Tank
        const pTL = lab.toScreen(-8.2, 2.8);
        const pBR = lab.toScreen(8.2, -3.2);
        ctx.save();
        ctx.fillStyle = 'rgba(6, 182, 212, 0.16)';
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y, 10);
        ctx.fill();
        ctx.stroke();

        // Anode (+, left) & Cathode (-, right) plates
        const aTop = lab.toScreen(-7.2, 2.2), aBot = lab.toScreen(-7.2, -2.6);
        const kTop = lab.toScreen(7.2, 2.2), kBot = lab.toScreen(7.2, -2.6);
        ctx.strokeStyle = PALETTE.red;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(aTop.x, aTop.y);
        ctx.lineTo(aBot.x, aBot.y);
        ctx.stroke();
        ctx.strokeStyle = PALETTE.blue;
        ctx.beginPath();
        ctx.moveTo(kTop.x, kTop.y);
        ctx.lineTo(kBot.x, kBot.y);
        ctx.stroke();

        // Na+ Cations moving Left -> Right (toward Cathode -)
        for (let i = 0; i < 12; i++) {
          const lane = (i % 3) - 1;
          const xRaw = -6.2 + (((i * 2.1 + state.phase * 1.1) % 12.4) + 12.4) % 12.4;
          const sp = lab.toScreen(xRaw, lane * 1.35 + 0.35);
          ctx.fillStyle = PALETTE.red;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          drawRichText(ctx, 'Na^+', sp.x, sp.y, 8.5, '700', 'center');
        }

        // Cl- Anions moving Right -> Left (toward Anode +)
        for (let i = 0; i < 12; i++) {
          const lane = (i % 3) - 1;
          const xRaw = -6.2 + (((i * 2.1 - state.phase * 1.1) % 12.4) + 12.4) % 12.4;
          const sp = lab.toScreen(xRaw, lane * 1.35 - 0.35);
          ctx.fillStyle = PALETTE.blue;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          drawRichText(ctx, 'Cl^-', sp.x, sp.y, 8.5, '700', 'center');
        }
        ctx.restore();

        lab.drawVector(-4.0, -4.2, 3.2, 0, { color: PALETTE.red, label: 'Na^+' });
        lab.drawVector(4.0, -4.2, -3.2, 0, { color: PALETTE.blue, label: 'Cl^-' });
      }

      // Terminal badges placed cleanly above conductor / tank corners (zero overlap with interior)
      const pTermL = lab.toScreen(-8.0, 3.25);
      const pTermR = lab.toScreen(8.0, 3.25);
      ctx.save();
      ctx.fillStyle = PALETTE.red;
      drawRichText(ctx, state.medium === 'metal' ? '+ Uç' : '+ Anot', pTermL.x, pTermL.y, 11.5, '700', 'left');
      ctx.fillStyle = PALETTE.blue;
      drawRichText(ctx, state.medium === 'metal' ? '− Uç' : '− Katot', pTermR.x, pTermR.y, 11.5, '700', 'right');
      ctx.fillStyle = c.textMuted;
      drawRichText(ctx, `Akım Şiddeti: ${fmt(I, 2)} A`, (pL.x + pR.x) * 0.5, lab.toScreen(0, 5.4).y, 12, '700', 'center');
      ctx.restore();

      // Live analog ammeter showing circuit current
      lab.drawAnalogGauge(7.6, 4.4, 1.15, I, 12, 'A', 'A', PALETTE.emerald, false);
    },
    measure(state) {
      const I = state.V / state.R;
      const nCu = 8.5e28;
      const area = 1e-6;
      const vd = I / (nCu * area * CONST.e); // m/s
      const Q10 = I * 10;
      return {
        metrics: [
          { label: 'Akım', value: fmt(I, 2), unit: 'A' },
          { label: '10 s Yük', value: fmt(Q10, 1), unit: 'C' },
          { label: 'Sürüklenme Hızı', value: state.medium === 'metal' ? fmt(vd * 1000, 3) : 'İyonik', unit: state.medium === 'metal' ? 'mm/s' : '' },
          { label: 'Yük Taşıyıcı', value: state.medium === 'metal' ? 'Serbest e⁻' : 'Na⁺ ve Cl⁻', unit: '' },
          { label: 'Gerilim', value: fmt(state.V, 0), unit: 'V' },
          { label: 'Direnç', value: fmt(state.R, 0), unit: 'Ω' }
        ],
        headers: ['Ortam', 'V (V)', 'R (Ω)', 'I (A)', 'Q_10s (C)', 'v_d (mm/s)'],
        row: [state.medium === 'metal' ? 'Bakır İletken' : 'İyonik Çözelti', fmt(state.V, 0), fmt(state.R, 0), fmt(I, 2), fmt(Q10, 1), state.medium === 'metal' ? fmt(vd * 1000, 3) : '—'],
        plot: {
          title: 'Akım - Gerilim Grafiği',
          xLabel: 'V (V)',
          yLabel: 'I (A)',
          xMin: 0,
          xMax: 24,
          yMin: 0,
          yMax: 12,
          color: PALETTE.amber,
          curveFn: (vv) => vv / state.R,
          point: { x: state.V, y: I }
        }
      };
    }
  },

  /* =========================================================================
   * 7. FİZ.10.3.4 — Dirençlerin Seri, Paralel ve Karışık Bağlanması
   * ========================================================================= */
  {
    code: 'FİZ.10.3.4',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    title: 'Seri, Paralel ve Karışık Devre',
    skill: 'FBAB8 • Eşdeğer Direnç, Gerilim ve Akım Paylaşımı',
    outcome: 'Üç direncin seri, paralel ve karışık bağlanmasında eşdeğer direnci (R_eş), ana kol akımını ve her direnç üzerindeki gerilim-akım dağılımını hesaplar.',
    context: 'Elektronik devrelerde gerilim bölücü (seri), akım bölücü (paralel) ve karma ağlarda her elemanın elektriksel yükünü belirlemek.',
    steps: [
      'Tahmin Et: Paralel bağlı bir devreye yeni bir direnç kolu eklersen eşdeğer direnç artar mı, azalır mı?',
      'Gözle: Seri, paralel ve karışık bağlantılarda aynı R₁, R₂, R₃ değerleriyle eşdeğer direnci, ana kol akımını ve kol gerilimlerini karşılaştır.',
      'Açıkla: Seri kolda akımın, paralel kollarda gerilimin nasıl paylaşıldığını ve yeni paralel kolun toplam direnci neden düşürdüğünü açıkla.'
    ],
    misconception: 'Paralel kola yeni bir direnç eklemek devrenin toplam direncini artırır yanılgısı; paralel eklenen her yeni yol akıma ek geçit açtığı için eşdeğer direnci azaltır.',
    boundary: 'Üretecin iç direnci ve bağlantı kablolarının direnci sıfır kabul edilmiştir.',
    legend: [
      { color: PALETTE.amber, label: '1. Direnç' },
      { color: PALETTE.emerald, label: '2. Direnç' },
      { color: PALETTE.cyan, label: '3. Direnç' }
    ],
    controls: [
      {
        id: 'conn',
        label: 'Bağlantı Türü',
        type: 'select',
        default: 'mixed',
        options: [
          { value: 'series', label: 'Seri Bağlı' },
          { value: 'parallel', label: 'Paralel Bağlı' },
          { value: 'mixed', label: 'Karışık Bağlı' }
        ]
      },
      { id: 'V', label: 'Kaynak Gerilimi', min: 6, max: 36, step: 2, default: 24, unit: 'V' },
      { id: 'R1', label: '1. Direnç', min: 2, max: 24, step: 1, default: 4, unit: 'Ω' },
      { id: 'R2', label: '2. Direnç', min: 2, max: 24, step: 1, default: 6, unit: 'Ω' },
      { id: 'R3', label: '3. Direnç', min: 2, max: 24, step: 1, default: 12, unit: 'Ω' }
    ],
    presets: [
      { label: 'Karışık (8 Ω)', values: { conn: 'mixed', V: 24, R1: 4, R2: 6, R3: 12 } },
      { label: 'Seri (22 Ω)', values: { conn: 'series', V: 22, R1: 4, R2: 6, R3: 12 } },
      { label: 'Paralel (2 Ω)', values: { conn: 'parallel', V: 12, R1: 6, R2: 6, R3: 6 } }
    ],
    probe: {
      question: '24 V ideal bir üretece R_1 = 4 Ω direnci seri, R_2 = 6 Ω ve R_3 = 12 Ω dirençleri kendi aralarında paralel bağlanmıştır. R_eş ve ana kol akımı I nedir?',
      options: ['22 Ω ve 1.09 A', '8 Ω ve 3 A', '6 Ω ve 4 A', '10 Ω ve 2.4 A'],
      correct: 1,
      explanation: 'Paralel kol R_23 = (6·12)/(6+12) = 4 Ω. Toplam eşdeğer direnç R_eş = 4 + 4 = 8 Ω ve ana kol akımı I = 24 / 8 = 3 A olur.'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      state.phase += dt;
    },
    render2D(lab, state) {
      lab.setView(0, 0, 19.6, '', 10.7);
      const { V, R1, R2, R3, conn } = state;
      const { I, voltages, currents } = resistorNetwork(state);
      const colors = [PALETTE.amber, PALETTE.emerald, PALETTE.cyan];
      const batteryX = -7.1;
      const returnX = 7.1;
      const top = 3.25;
      const bottom = -3.55;
      const leftNode = conn === 'mixed' ? -0.3 : -3.8;
      const rightNode = 5.8;
      lab.drawCircuitPanel(-8.65, 4.85, 8.65, -4.75);

      const drawRun = (points, current, color) => {
        drawWire(lab, points, color, 2.4);
        drawCarrierDots(lab, points, state.phase * current * 0.75, 1.35, color, 2.25);
      };
      const resistors = [R1, R2, R3];
      const drawLoad = (i, x, y, left, right) => {
        const color = colors[i];
        const half = 0.96;
        drawRun([[left, y], [x - half, y]], currents[i], color);
        drawRun([[x + half, y], [right, y]], currents[i], color);
        drawResistorH(lab, x, y, half, color);
        lab.queueLabel(`R_${i + 1} · ${resistors[i]} Ω`, x, y + 0.86, { color });
        if (lab.width >= 640) {
          lab.queueLabel(`${fmt(voltages[i], 1)} V · ${fmt(currents[i], 2)} A`, x, y - 0.83, { color });
        }
      };

      const input = [[batteryX, 0.65], [batteryX, top]];
      if (conn === 'series') {
        drawRun(input, I, PALETTE.amber);
        drawLoad(0, -4.2, top, batteryX, -2.35);
        drawLoad(1, 0, top, -2.35, 2.35);
        drawLoad(2, 4.2, top, 2.35, returnX);
        drawRun([[returnX, top], [returnX, bottom], [batteryX, bottom], [batteryX, -0.65]], I, PALETTE.blue);
      } else {
        const levels = conn === 'mixed' ? [top, -0.7] : [top, 0.65, -1.95];
        const last = levels.length - 1;
        if (conn === 'mixed') {
          drawRun(input, I, PALETTE.amber);
          drawLoad(0, -3.5, top, batteryX, leftNode);
        } else {
          drawRun([...input, [leftNode, top]], I, PALETTE.amber);
        }
        levels.forEach((y, index) => {
          const resistor = conn === 'mixed' ? index + 1 : index;
          const x = (leftNode + rightNode) * 0.5;
          drawLoad(resistor, x, y, leftNode, rightNode);
          if (index < last) {
            const remainder = currents.slice(resistor + 1).reduce((sum, current) => sum + current, 0);
            const joined = levels.slice(0, index + 1).reduce((sum, _, n) => sum + currents[conn === 'mixed' ? n + 1 : n], 0);
            drawRun([[leftNode, y], [leftNode, levels[index + 1]]], remainder, PALETTE.amber);
            drawRun([[rightNode, y], [rightNode, levels[index + 1]]], joined, PALETTE.blue);
          }
          lab.drawCircuitTerminal(leftNode, y, PALETTE.amber);
          lab.drawCircuitTerminal(rightNode, y, PALETTE.blue);
        });
        drawRun([[rightNode, levels[last]], [returnX, levels[last]], [returnX, bottom], [batteryX, bottom], [batteryX, -0.65]], I, PALETTE.blue);
      }
      drawBatteryV(lab, batteryX, 0, `${V} V`);
      lab.drawVector(0.75, bottom - 0.48, -1.55, 0, { color: PALETTE.amber, label: 'I_ana' });
    },
    measure(state) {
      const { V, conn } = state;
      const { I: Itot, Req, currents: [I1, I2, I3], voltages: [V1, V2, V3] } = resistorNetwork(state);
      return {
        metrics: [
          { label: 'Eşdeğer Direnç', value: fmt(Req, 2), unit: 'Ω' },
          { label: 'Ana Akım', value: fmt(Itot, 2), unit: 'A' },
          { label: '1. Direnç', value: `${fmt(V1, 1)}V / ${fmt(I1, 2)}A`, unit: '' },
          { label: '2. Direnç', value: `${fmt(V2, 1)}V / ${fmt(I2, 2)}A`, unit: '' },
          { label: '3. Direnç', value: `${fmt(V3, 1)}V / ${fmt(I3, 2)}A`, unit: '' },
          { label: 'Toplam Güç', value: fmt(V * Itot, 1), unit: 'W' }
        ],
        headers: ['Bağlantı', 'V (V)', 'R_eş (Ω)', 'I_ana (A)', 'I_2 (A)', 'I_3 (A)'],
        row: [({ series: 'Seri', parallel: 'Paralel', mixed: 'Karışık' }[conn] || conn), fmt(V, 0), fmt(Req, 2), fmt(Itot, 2), fmt(I2, 2), fmt(I3, 2)],
        plot: {
          title: 'Akım - Gerilim Grafiği',
          xLabel: 'V (V)',
          yLabel: 'I (A)',
          xMin: 0,
          xMax: 36,
          yMin: 0,
          yMax: Math.max(10, (36 / Req) * 1.1),
          color: PALETTE.amber,
          curveFn: (vv) => vv / Req,
          point: { x: V, y: Itot }
        }
      };
    }
  },

  /* =========================================================================
   * 8. FİZ.10.3.6 — Elektrik Akımının Tehlikeleri, Aşırı Yük ve Sigorta
   * ========================================================================= */
  {
    code: 'FİZ.10.3.6',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    title: 'Aşırı Yük ve Sigorta Koruması',
    skill: 'FBAB12 • Ev Tesisatı Paralel Yükleme ve Kısa Devre Koruması',
    outcome: 'Ev içi elektrik tesisatında paralel prizlere bağlanan cihazların çektiği toplam akımı hesaplar; aşırı yük ve kısa devre durumunda sigortanın koruyucu işlevini açıklar.',
    context: '220 V etkin gerilimli eğitim modelinde paralel yüklerin akımını ve bir aşırı akım kesicisinin davranışını incelemek.',
    steps: [
      'Tahmin Et: Evdeki prizler birbirine nasıl bağlıdır? Aynı anda fırın, ütü ve su ısıtıcı açıldığında ana kol akımı ve sigorta nasıl tepki verir?',
      'Gözle: Cihaz güçlerini sırayla artır, sigorta sınırıyla karşılaştır ve kısa devre anahtarını test ederek akım sıçramasını gözlemle.',
      'Açıkla: Sigortanın neden cihazlara paralel değil ana kola seri bağlandığını aşırı yük ve kısa devre güvenliği açısından açıkla.'
    ],
    misconception: 'Sigorta prizlerdeki cihazlara paralel bağlanır yanılgısı; sigorta ana kola seri bağlanır ki attığında tüm paralel kollardaki akımı kesebilsin.',
    boundary: 'Etkin gerilim 220 V, yükler omik kabul edilir. Kısa devre kolu 120 A beklenen akımla temsil edilir. Kesici ideal eşiktir, açma süresi ve ısınma eğrisi modellenmez.',
    legend: [
      { color: PALETTE.emerald, label: 'Güvenli Akım' },
      { color: PALETTE.amber, label: 'Yüksek Yük' },
      { color: PALETTE.red, label: 'Sigorta Attı' }
    ],
    controls: [
      { id: 'I_fuse', label: 'Sigorta Sınırı', min: 10, max: 32, step: 2, default: 16, unit: 'A' },
      { id: 'oven', label: 'Fırın Gücü', min: 0, max: 3000, step: 500, default: 1500, unit: 'W' },
      { id: 'iron', label: 'Ütü Gücü', min: 0, max: 2400, step: 400, default: 1200, unit: 'W' },
      { id: 'kettle', label: 'Su Isıtıcı', min: 0, max: 2200, step: 200, default: 0, unit: 'W' },
      {
        id: 'shortCircuit',
        label: 'Kısa Devre',
        type: 'select',
        default: 0,
        options: [
          { value: 0, label: 'Yok (Normal)' },
          { value: 1, label: 'Var (Kısa Devre)' }
        ]
      }
    ],
    presets: [
      { label: 'Güvenli Yük', values: { I_fuse: 16, oven: 1500, iron: 1200, kettle: 0, shortCircuit: 0 } },
      { label: 'Aşırı Yük', values: { I_fuse: 16, oven: 1500, iron: 1200, kettle: 2000, shortCircuit: 0 } },
      { label: 'Kısa Devre', values: { I_fuse: 16, oven: 0, iron: 0, kettle: 0, shortCircuit: 1 } }
    ],
    probe: {
      question: '220 V şebekeye bağlı 16 A lik bir sigorta hattında aynı anda en fazla kaç Watt toplam güçte cihaz güvenle çalıştırılabilir?',
      options: ['1760 W', '2200 W', '3520 W', '4400 W'],
      correct: 2,
      explanation: '220 V şebekede 16 A akım sınırına ulaşana kadar çekilebilecek en yüksek toplam güç 220 · 16 = 3520 W olur. Bu değer aşılırsa sigorta devreyi keser.'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      state.phase = (state.phase + dt * 3.2) % (2 * Math.PI);
    },
    render2D(lab, state) {
      lab.setView(0, 0, 22);
      const ctx = lab.ctx;
      const c = lab.colors;
      lab.drawCircuitPanel(-10.0, 4.65, 9.4, -5.95);
      const V = 220;
      const I1 = state.oven / V;
      const I2 = state.iron / V;
      const I3 = state.kettle / V;
      const isShort = Number(state.shortCircuit) === 1;
      const I_dem = I1 + I2 + I3 + (isShort ? 120 : 0);
      const tripped = I_dem > state.I_fuse;
      const I_actual = tripped ? 0 : I_dem;
      const loadRatio = I_dem / Math.max(1, state.I_fuse);

      const lineColor = tripped ? PALETTE.red : (loadRatio > 0.8 ? PALETTE.amber : PALETTE.emerald);

      // Main supply bus + Fuse in series on top rail (rails terminate cleanly at last branch or short-circuit line)
      const busEndX = isShort ? 8.15 : 7.24;
      const feed = [[-7.3, 0.95], [-6.65, 0.95], [-6.65, 3.2], [-5.4, 3.2]];
      drawWire(lab, feed, PALETTE.red, 3.2);
      drawWire(lab, [[-3.2, 3.2], [busEndX, 3.2]], tripped ? PALETTE.slate : lineColor, 3.0);
      // Route neutral return bus cleanly through bottom-left total-current ammeter (-7.8, -4.45) back to AC source
      drawWire(lab, [[busEndX, -2.8], [-6.65, -2.8], [-6.65, -4.45], [-7.8, -4.45], [-7.8, -0.55], [-7.3, -0.55]], PALETTE.blue, 2.8);
      // Wire Hat Aktif status indicator lamp (7.8, -4.35, r=0.68) directly between live & neutral busbars into its E27 socket terminals
      const lampX = 7.8, lampY = -4.35, lampR = 0.68;
      const lampSockY = lampY - 1.38 * lampR;
      const lampSockL = lampX - 0.82 * lampR;
      const lampSockR = lampX + 0.82 * lampR;
      drawWire(lab, [[7.24, 3.2], [7.24, lampSockY], [lampSockL, lampSockY]], tripped ? PALETTE.slate : lineColor, 2.4);
      drawWire(lab, [[busEndX, -2.8], [lampSockR + 0.35, -2.8], [lampSockR + 0.35, lampSockY], [lampSockR, lampSockY]], PALETTE.blue, 2.4);

      // Photorealistic 220 V AC Laboratory Supply
      lab.drawACSource(-8.5, 0.2, 2.4, 3.0, state.phase, 220, PALETTE.amber);

      // Fuse / Circuit Breaker box at (-4.3, 3.2)
      const pF1 = lab.toScreen(-5.4, 3.2);
      const pF2 = lab.toScreen(-3.2, 3.2);
      ctx.save();
      ctx.fillStyle = c.pillBg;
      ctx.strokeStyle = tripped ? PALETTE.red : PALETTE.emerald;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(pF1.x - 4, pF1.y - 18, pF2.x - pF1.x + 8, 36, 6);
      ctx.fill();
      ctx.stroke();

      // Breaker arm (closed vs open)
      ctx.strokeStyle = tripped ? PALETTE.red : PALETTE.emerald;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(pF1.x + 4, pF1.y);
      if (tripped) {
        ctx.lineTo(pF2.x - 10, pF1.y - 18);
      } else {
        ctx.lineTo(pF2.x - 4, pF1.y);
      }
      ctx.stroke();
      ctx.fillStyle = tripped ? PALETTE.red : PALETTE.emerald;
      lab.queueLabel(tripped ? `Sigorta attı · ${state.I_fuse} A` : `Sigorta devrede · ${state.I_fuse} A`, -3.7, 4.3, { color: c.text });
      ctx.restore();

      // 3 Parallel Appliance Branches (spaced cleanly clear of short-circuit branch at x = 8.15)
      const appliances = [
        { x: -1.5, name: 'Fırın', P: state.oven, I: I1, color: PALETTE.orange },
        { x: 1.95, name: 'Ütü', P: state.iron, I: I2, color: PALETTE.violet },
        { x: 5.4, name: 'Su ısıtıcı', P: state.kettle, I: I3, color: PALETTE.cyan }
      ];

      for (const app of appliances) {
        const active = app.P > 0 && !tripped;
        drawWire(lab, [[app.x, 3.2], [app.x, -2.8]], active ? app.color : PALETTE.slate, 2.4);
        if (active) {
          drawCarrierDots(lab, [[app.x, 3.2], [app.x, -2.8]], 0.85 * Math.sin(state.phase), 1.1, app.color, 3.4);
        }
        const pBox = lab.toScreen(app.x, 0.2);
        const boxHalf = clamp(lab.scale * 1.49, 14, 48);
        const boxHeight = clamp(lab.scale * 1.75, 20, 37);
        const innerW = boxHalf * 1.66;
        ctx.save();
        ctx.fillStyle = lab.isDark ? '#1b3440' : '#f5fafb';
        ctx.strokeStyle = active ? app.color : c.metal;
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.roundRect(pBox.x - boxHalf, pBox.y - boxHeight, 2 * boxHalf, boxHeight * 2, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#12313e';
        ctx.fillRect(pBox.x - innerW / 2, pBox.y - boxHeight * 0.27, innerW, boxHeight * 0.59);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = c.text;
        ctx.font = '650 10px system-ui, sans-serif';
        ctx.fillText(app.name, pBox.x, pBox.y - boxHeight * 0.61, innerW);
        ctx.fillStyle = '#ecf7fa';
        ctx.fillText(`${app.P} W`, pBox.x, pBox.y + boxHeight * 0.04, innerW - 2);
        ctx.fillStyle = c.textMuted;
        ctx.font = '600 9.5px system-ui, sans-serif';
        ctx.fillText(`${fmt(active ? app.I : 0, 2)} A`, pBox.x, pBox.y + boxHeight * 0.68, innerW);
        ctx.restore();
      }

      // Short-circuit fault wire if active
      if (isShort) {
        drawWire(lab, [[8.15, 3.2], [8.15, -2.8]], PALETTE.red, 3.5);
        lab.drawCircuitTerminal(8.15, 3.2, PALETTE.red);
        lab.drawCircuitTerminal(8.15, -2.8, PALETTE.red);
        lab.queueLabel('KISA DEVRE!', 8.15, 3.85, { color: PALETTE.red, bold: true });
      }

      if (!tripped && I_actual > 0.1) {
        drawCarrierDots(lab, feed, 0.85 * Math.sin(state.phase), 1.0, lineColor, 4.0);
      }

      // Live Analog Total Current Gauge (bottom-left) & Line Status Indicator Bulb (bottom-right)
      lab.drawAnalogGauge(-7.8, -4.45, 1.15, I_actual, Math.max(32, state.I_fuse), 'I_top', 'A', lineColor, false);
      lab.drawIncandescentBulb(7.8, -4.35, 0.68, tripped ? 0 : clamp(0.25 + loadRatio * 0.75, 0.2, 1.05), {
        label: tripped ? 'Kesildi' : 'Hat Aktif'
      });

      // Bottom Load Capacity Bar (centered between gauge and status bulb)
      const pGL = lab.toScreen(-5.8, -4.5);
      const pGR = lab.toScreen(6.0, -4.5);
      const gW = pGR.x - pGL.x;
      ctx.save();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.fillRect(pGL.x, pGL.y - 8, gW, 16);
      ctx.fillStyle = lineColor;
      ctx.fillRect(pGL.x, pGL.y - 8, clamp(loadRatio, 0, 1) * gW, 16);
      ctx.strokeStyle = c.axis;
      ctx.strokeRect(pGL.x, pGL.y - 8, gW, 16);
      ctx.fillStyle = c.text;
      ctx.font = '650 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${fmt(I_dem, 1)} A / ${state.I_fuse} A`, (pGL.x + pGR.x) * 0.5, pGL.y + 20, gW);
      ctx.restore();
    },
    measure(state) {
      const V = 220;
      const P_tot = state.oven + state.iron + state.kettle;
      const isShort = Number(state.shortCircuit) === 1;
      const I_dem = P_tot / V + (isShort ? 120 : 0);
      const tripped = I_dem > state.I_fuse;
      const loadPct = (I_dem / Math.max(1, state.I_fuse)) * 100;
      return {
        metrics: [
          { label: 'Gerilim', value: '220', unit: 'V' },
          { label: 'Talep Akımı', value: fmt(I_dem, 2), unit: 'A' },
          { label: 'Sigorta Sınırı', value: fmt(state.I_fuse, 0), unit: 'A' },
          { label: 'Sigorta', value: tripped ? 'ATTI (0 A)' : 'AKTİF', unit: '' },
          { label: 'Yüke Aktarılan Güç', value: fmt(tripped ? 0 : P_tot, 0), unit: 'W' },
          { label: 'Yük Oranı', value: fmt(loadPct, 0), unit: '%' }
        ],
        headers: ['I_sig (A)', 'Ayarlanan Güç (W)', 'Kısa Devre', 'I_talep (A)', 'I_hat (A)', 'P_yük (W)', 'Durum', 'Yük (%)'],
        row: [fmt(state.I_fuse, 0), fmt(P_tot, 0), isShort ? 'Var' : 'Yok', fmt(I_dem, 2), fmt(tripped ? 0 : I_dem, 2), fmt(tripped ? 0 : P_tot, 0), tripped ? 'ATTI' : 'Güvenli', fmt(loadPct, 0)],
        plot: {
          title: 'Talep Akımı – Ayarlanan Güç',
          xLabel: 'Ayarlanan güç (W)',
          yLabel: 'I (A)',
          xMin: 0,
          xMax: 7600,
          yMin: 0,
          yMax: isShort ? 160 : 40,
          color: tripped ? PALETTE.red : PALETTE.emerald,
          primaryLabel: 'Talep akımı',
          curveFn: (pp) => pp / 220 + (isShort ? 120 : 0),
          secondaryFn: () => state.I_fuse,
          secondaryColor: PALETTE.red,
          secondaryLabel: 'Sigorta sınırı',
          point: { x: P_tot, y: I_dem }
        }
      };
    }
  },

  /* =========================================================================
   * 9. FİZ.10.3.7 — Topraklama Hattı ve Kaçak Akım Rölesi (RCD)
   * ========================================================================= */
  {
    code: 'FİZ.10.3.7',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    title: 'Topraklama ve Kaçak Akım Rölesi',
    skill: 'FBAB12 • Elektriksel Güvenlik ve Kaçak Akım Analizi',
    outcome: 'Metal gövdeli elektrikli cihazlarda yalıtım arızası sonucu oluşan faz kaçağında topraklama hattının ve 30 mA kaçak akım rölesinin insan hayatını nasıl koruduğunu açıklar.',
    context: 'Çamaşır makinesi gibi metal gövdeli bir cihazda faz telinin gövdeye temas etmesi durumunda topraklama ve kaçak akım rölesinin vücut akımını güvenli seviyeye indirmesini incelemek.',
    steps: [
      'Tahmin Et: Metal gövdeli bir cihazda topraklama hattı varsa kaçak akım rölesine hâlâ neden ihtiyaç duyulur?',
      'Gözle: Yalıtım arızasını oluştur; topraklama ve kaçak akım rölesini ayrı ayrı ve birlikte devreye alarak gövde gerilimi ile vücut akımını ölç.',
      'Açıkla: Topraklamanın gövde gerilimini nasıl sınırladığını, kaçak akım rölesinin ise tehlikeli akımı hangi prensiple kestiğini açıkla.'
    ],
    misconception: 'Topraklama varsa kaçak akım rölesine gerek yoktur yanılgısı; topraklama gövde gerilimini düşürür ve kaçağı toprağa yönlendirir, kaçak akım rölesi ise fark akımına tepki veren ayrı bir koruma katmanıdır.',
    boundary: 'Model 220 V etkin gerilim, 10 Ω arıza direnci, 4 Ω toprak hattı ve 30 mA röle eşiği kullanır. Kişi gövdeye temas eder. Rölenin açma süresi ve insan vücudunun fizyolojik tepkisi modellenmez.',
    legend: [
      { color: PALETTE.red, label: 'Faz ve Kaçak' },
      { color: PALETTE.blue, label: 'Nötr Hattı' },
      { color: PALETTE.emerald, label: 'Toprak ve Röle' }
    ],
    controls: [
      {
        id: 'fault',
        label: 'Yalıtım Arızası',
        type: 'select',
        default: 1,
        options: [
          { value: 0, label: 'Normal (Kaçak Yok)' },
          { value: 1, label: 'Faz-Gövde Kaçağı' }
        ]
      },
      {
        id: 'ground',
        label: 'Topraklama',
        type: 'select',
        default: 1,
        options: [
          { value: 1, label: 'Bağlı (4 Ω)' },
          { value: 0, label: 'Yok' }
        ]
      },
      {
        id: 'rcd',
        label: 'Kaçak Akım Rölesi',
        type: 'select',
        default: 1,
        options: [
          { value: 1, label: 'Aktif (30 mA)' },
          { value: 0, label: 'Yok' }
        ]
      },
      { id: 'R_body', label: 'Vücut Direnci', min: 500, max: 5000, step: 100, default: 1500, unit: 'Ω' }
    ],
    presets: [
      { label: 'Topraklama ve Röle', values: { fault: 1, ground: 1, rcd: 1, R_body: 1500 } },
      { label: 'Korumasız Tehlike', values: { fault: 1, ground: 0, rcd: 0, R_body: 1500 } },
      { label: 'Islak Cilt + Röle', values: { fault: 1, ground: 0, rcd: 1, R_body: 500 } }
    ],
    probe: {
      question: 'Kaçak akım rölesi devredeki bir elektrik kaçağını hangi fiziksel büyüklüğü izleyerek milisaniyeler içinde algılar?',
      options: [
        'Yalnızca faz telindeki gerilim artışını',
        'Faz telinden giden akım ile nötr telinden dönen akım arasındaki farkı (I_faz - I_nötr)',
        'Cihazın çalışma sıcaklığını',
        'Şebeke frekansındaki değişimi'
      ],
      correct: 1,
      explanation: 'Kaçak akım rölesinin toroid bobini fazdan giden ve nötrden dönen akımları karşılaştırır. Toprağa veya insana kaçak oluştuğunda akımlar farklı olur. Bu ideal modelde röle 30 mA fark akımında açar.'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      state.phase += dt * 2.0;
    },
    render2D(lab, state) {
      lab.setView(0, -0.15, 22.8, '', 12.6);
      const ctx = lab.ctx;
      const c = lab.colors;

      const {
        hasFault, hasGround, hasRCD, tripped: rcdTripped,
        voltage, leakMa, bodyMa: I_body_mA, prospectiveLeak
      } = leakageCircuit(state);
      const hasContactCurrent = I_body_mA > 0;
      const isEnergized = !rcdTripped;
      const isWetFloor = state.R_body <= 1000;
      const faultArcActive = hasFault && isEnergized;
      const groundCurrentActive = hasFault && hasGround && isEnergized;
      const t = state.phase || 0;
      const deltaShown = rcdTripped ? prospectiveLeak * 1000 : leakMa;

      // Helper: mock-canvas-safe ellipse using arc + scale
      const drawEllipse = (cx, cy, rx, ry) => {
        const srx = Math.max(0.5, rx);
        const sry = Math.max(0.5, ry);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(srx, sry);
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.restore();
      };



      // =========================================================================
      // 1. ARCHITECTURAL ROOM WALL, CONCRETE SLAB & 3-LAYER SOIL CUTAWAY
      // =========================================================================
      const floorY = -2.65;
      const slabBotY = -3.18;
      const roomTL = lab.toScreen(-10.8, 5.55);
      const roomBR = lab.toScreen(10.8, floorY);
      const slabBR = lab.toScreen(10.8, slabBotY);
      const soilBR = lab.toScreen(10.8, -5.95);
      const roomW = roomBR.x - roomTL.x;
      const roomH = roomBR.y - roomTL.y;

      ctx.save();
      // Studio utility room wall gradient
      const wallGrad = ctx.createLinearGradient(0, roomTL.y, 0, roomBR.y);
      wallGrad.addColorStop(0, lab.isDark ? '#0f1924' : '#f4f7f9');
      wallGrad.addColorStop(0.65, lab.isDark ? '#152332' : '#e9eff3');
      wallGrad.addColorStop(1, lab.isDark ? '#1a2b3c' : '#dde6ec');
      ctx.fillStyle = wallGrad;
      ctx.beginPath();
      ctx.roundRect(roomTL.x, roomTL.y, roomW, soilBR.y - roomTL.y, 10);
      ctx.fill();
      ctx.clip();

      // Subtle architectural overhead spotlight cone
      const spotCx = (roomTL.x + roomBR.x) * 0.56;
      const spotGrad = ctx.createRadialGradient(spotCx, roomTL.y + roomH * 0.12, 12, spotCx, roomTL.y + roomH * 0.45, Math.max(40, roomW * 0.55));
      spotGrad.addColorStop(0, lab.isDark ? 'rgba(56, 189, 248, 0.08)' : 'rgba(255, 255, 255, 0.55)');
      spotGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = spotGrad;
      ctx.fillRect(roomTL.x, roomTL.y, roomW, roomH);

      // Architectural ceramic wall tile grid
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.07)' : 'rgba(100, 116, 139, 0.12)';
      ctx.lineWidth = 1;
      for (let gx = -10.2; gx <= 10.2; gx += 1.45) {
        const p1 = lab.toScreen(gx, 5.55);
        const p2 = lab.toScreen(gx, floorY);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }
      for (let gy = -2.2; gy <= 4.4; gy += 1.15) {
        const p1 = lab.toScreen(-10.8, gy);
        const p2 = lab.toScreen(10.8, gy);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      }

      // Molded baseboard trim
      const pBaseTop = lab.toScreen(-10.8, floorY + 0.34);
      ctx.fillStyle = lab.isDark ? '#243547' : '#cbd5e1';
      ctx.fillRect(roomTL.x, pBaseTop.y, roomW, roomBR.y - pBaseTop.y);
      ctx.fillStyle = lab.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.6)';
      ctx.fillRect(roomTL.x, pBaseTop.y, roomW, 2);

      // Reinforced concrete floor slab with aggregate flecks
      const slabH = slabBR.y - roomBR.y;
      const slabGrad = ctx.createLinearGradient(0, roomBR.y, 0, slabBR.y);
      slabGrad.addColorStop(0, lab.isDark ? '#4d5d70' : '#9aa8b8');
      slabGrad.addColorStop(0.25, lab.isDark ? '#334155' : '#6c7c8e');
      slabGrad.addColorStop(1, lab.isDark ? '#1e293b' : '#4b5a6b');
      ctx.fillStyle = slabGrad;
      ctx.fillRect(roomTL.x, roomBR.y, roomW, slabH);
      ctx.fillStyle = lab.isDark ? 'rgba(226, 232, 240, 0.14)' : 'rgba(255, 255, 255, 0.25)';
      for (let i = 0; i < 36; i++) {
        const ax = roomTL.x + ((i * 53.3 + 17) % Math.max(30, roomW - 12)) + 6;
        const ay = roomBR.y + ((i * 19.7 + 5) % Math.max(6, slabH - 4)) + 2;
        ctx.fillRect(ax, ay, 2.2, 1.8);
      }
      ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.32)' : 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(roomTL.x, roomBR.y); ctx.lineTo(roomBR.x, roomBR.y); ctx.stroke();

      // 3-Layer Stratified Earth / Soil Cutaway
      const soilH = soilBR.y - slabBR.y;
      const soilGrad = ctx.createLinearGradient(0, slabBR.y, 0, soilBR.y);
      soilGrad.addColorStop(0, lab.isDark ? '#3e291d' : '#8d6346');
      soilGrad.addColorStop(0.38, lab.isDark ? '#2d1d14' : '#704b33');
      soilGrad.addColorStop(0.75, lab.isDark ? '#221610' : '#583926');
      soilGrad.addColorStop(1, lab.isDark ? '#180f0b' : '#42291a');
      ctx.fillStyle = soilGrad;
      ctx.fillRect(roomTL.x, slabBR.y, roomW, soilH);

      // Subtle geological stratum dividers
      ctx.strokeStyle = lab.isDark ? 'rgba(180, 125, 82, 0.16)' : 'rgba(255, 235, 210, 0.18)';
      ctx.lineWidth = 1.2;
      for (const frac of [0.34, 0.68]) {
        const sy = slabBR.y + soilH * frac;
        ctx.beginPath();
        ctx.moveTo(roomTL.x, sy);
        ctx.quadraticCurveTo(roomTL.x + roomW * 0.35, sy + 5, roomTL.x + roomW * 0.65, sy - 4);
        ctx.quadraticCurveTo(roomTL.x + roomW * 0.85, sy - 7, roomBR.x, sy + 2);
        ctx.stroke();
      }
      // Mineral pebbles in soil
      ctx.fillStyle = lab.isDark ? 'rgba(194, 138, 92, 0.18)' : 'rgba(255, 240, 220, 0.18)';
      for (let i = 0; i < 28; i++) {
        const px = roomTL.x + ((i * 79.1 + 23) % Math.max(40, roomW - 20)) + 10;
        const py = slabBR.y + ((i * 37.3 + 11) % Math.max(12, soilH - 12)) + 6;
        const r = Math.max(1.2, 1.4 + (i % 3) * 0.9);
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // Crisp outer Figma architectural frame border
      ctx.save();
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.24)' : 'rgba(51, 65, 85, 0.26)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(roomTL.x, roomTL.y, roomW, soilBR.y - roomTL.y, 10);
      ctx.stroke();
      ctx.restore();

      // =========================================================================
      // 2. TOP FIGMA DESIGN SYSTEM HUD TELEMETRY BAR
      // =========================================================================
      const hudTopW = 5.30;
      const hudBotW = 3.92;
      const hudCards = [
        {
          x1: -10.35, x2: -3.75,
          title: 'GÖVDE GERİLİMİ',
          value: `${fmt(voltage, 1)} V`,
          sub: voltage > 50 ? 'Tehlikeli Dokunma Gerilimi' : (voltage > 1 ? 'Düşük Temas Gerilimi' : 'Güvenli · 0 V'),
          accent: voltage > 50 ? PALETTE.red : (voltage > 1 ? PALETTE.amber : PALETTE.emerald),
          frac: clamp(voltage / 220, 0, 1)
        },
        {
          x1: -3.45, x2: 3.45,
          title: 'FARK AKIMI (ΔI = I_faz − I_nötr)',
          value: `${fmt(deltaShown, 1)} mA`,
          sub: !hasRCD ? 'Röle Devre Dışı' : (rcdTripped ? '30 mA Eşiği Aşıldı · Röle Açtı' : 'Eşik: 30 mA · İzleniyor'),
          accent: rcdTripped ? PALETTE.emerald : (deltaShown >= 30 ? PALETTE.red : PALETTE.cyan),
          frac: clamp(deltaShown / 60, 0, 1)
        },
        {
          x1: 3.75, x2: 10.35,
          title: 'VÜCUT AKIMI (IEC 60479)',
          value: `${fmt(I_body_mA, 1)} mA`,
          sub: I_body_mA <= 0.05 ? 'Güvenli · Akım Yok' : (I_body_mA < 10 ? 'Hissedilebilir Eşik' : (I_body_mA < 30 ? 'Kas Kasılma Riski' : 'KRİTİK FİBRİLASYON RİSKİ!')),
          accent: I_body_mA <= 0.05 ? PALETTE.emerald : (I_body_mA < 30 ? PALETTE.amber : PALETTE.red),
          frac: clamp(I_body_mA / 100, 0, 1)
        }
      ];

      ctx.save();
      for (const card of hudCards) {
        const p1 = lab.toScreen(card.x1, hudTopW);
        const p2 = lab.toScreen(card.x2, hudBotW);
        const cw = p2.x - p1.x;
        const ch = p2.y - p1.y;

        ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = lab.isDark ? 'rgba(15, 25, 36, 0.90)' : 'rgba(255, 255, 255, 0.92)';
        ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.24)' : 'rgba(15, 23, 42, 0.14)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(p1.x, p1.y, cw, ch, 8);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.stroke();

        // Left accent stripe
        ctx.fillStyle = card.accent;
        ctx.beginPath();
        ctx.roundRect(p1.x + 2, p1.y + 5, 3.5, ch - 10, 2);
        ctx.fill();

        // Title (Outfit)
        ctx.fillStyle = c.textMuted;
        ctx.font = '700 8.8px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(card.title, p1.x + 12, p1.y + ch * 0.25, cw - 20);

        // Big numeric readout (JetBrains Mono)
        ctx.fillStyle = card.accent;
        ctx.font = '800 13.5px "JetBrains Mono", monospace';
        ctx.fillText(card.value, p1.x + 12, p1.y + ch * 0.56, cw * 0.44);

        // Status subtitle on right
        ctx.fillStyle = c.text;
        ctx.font = '600 8.5px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(card.sub, p2.x - 10, p1.y + ch * 0.56, cw * 0.52);

        // Micro telemetry progress bar at bottom of card
        const bx = p1.x + 12;
        const by = p2.y - 7;
        const bw = cw - 22;
        ctx.fillStyle = lab.isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.10)';
        ctx.beginPath(); ctx.roundRect(bx, by, bw, 3.5, 2); ctx.fill();
        ctx.fillStyle = card.accent;
        ctx.beginPath(); ctx.roundRect(bx, by, Math.max(3, bw * card.frac), 3.5, 2); ctx.fill();
      }
      ctx.restore();

      // =========================================================================
      // 3. POWER CABLING (220 V MAINS -> RCD -> WASHING MACHINE)
      // =========================================================================
      const phaseColor = '#ef4444';
      const neutralColor = '#3b82f6';
      const deadColor = lab.isDark ? '#475569' : '#94a3b8';

      const drawCable = (pts, color, activeFlow, speed = 1.0) => {
        drawWire(lab, pts, lab.isDark ? '#09111b' : '#334155', 5.6);
        drawWire(lab, pts, color, 3.2);
        if (activeFlow) {
          drawCarrierDots(lab, pts, t * speed, 1.05, color === phaseColor ? '#fde047' : '#bae6fd', 2.5);
        }
      };

      const feedL = [[-7.35, 1.15], [-6.60, 1.15], [-6.60, 2.30], [-5.45, 2.30]];
      const feedN = [[-7.35, -0.45], [-6.60, -0.45], [-6.60, -1.30], [-5.45, -1.30]];
      const loadL = [[-2.05, 2.30], [0.40, 2.30]];
      const loadN = [[-2.05, -1.30], [0.40, -1.30]];

      const normalFlow = isEnergized;
      drawCable(feedL, phaseColor, normalFlow, 1.3);
      drawCable(feedN, neutralColor, normalFlow, -1.3);
      drawCable(loadL, isEnergized ? phaseColor : deadColor, normalFlow, 1.3);
      drawCable(loadN, isEnergized ? neutralColor : deadColor, normalFlow, -1.3);

      // Figma AC Laboratory Supply on Left
      lab.drawACSource(-8.85, 0.35, 2.80, 3.15, t, 220, PALETTE.amber);

      // Figma Live Analog Differential Current Gauge (ΔI) in lower-left bay
      const gaugeColor = rcdTripped ? PALETTE.emerald : (deltaShown >= 30 ? PALETTE.red : PALETTE.cyan);
      lab.drawAnalogGauge(-3.75, -4.55, 1.10, Math.min(60, deltaShown), 60, 'ΔI', 'mA', gaugeColor, false);

      // =========================================================================
      // 4. INDUSTRIAL DIN-RAIL 30 mA RCD WITH TRANSPARENT TOROIDAL CORE CUTAWAY
      // =========================================================================
      const pR1 = lab.toScreen(-5.45, 3.28);
      const pR2 = lab.toScreen(-2.05, -2.10);
      const rw = pR2.x - pR1.x;
      const rh = pR2.y - pR1.y;
      const rCx = (pR1.x + pR2.x) * 0.5;

      ctx.save();
      // Brushed metal DIN rail behind RCD enclosure
      const dinTop = lab.toScreen(-5.85, 0.85);
      const dinBot = lab.toScreen(-1.65, 0.25);
      const dinGrad = ctx.createLinearGradient(0, dinTop.y, 0, dinBot.y);
      dinGrad.addColorStop(0, '#94a3b8');
      dinGrad.addColorStop(0.5, '#cbd5e1');
      dinGrad.addColorStop(1, '#475569');
      ctx.fillStyle = dinGrad;
      ctx.fillRect(dinTop.x, dinTop.y, dinBot.x - dinTop.x, dinBot.y - dinTop.y);

      // Molded industrial DIN-rail housing
      ctx.shadowColor = 'rgba(0, 0, 0, 0.30)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      const rcdGrad = ctx.createLinearGradient(pR1.x, pR1.y, pR2.x, pR2.y);
      if (hasRCD) {
        rcdGrad.addColorStop(0, lab.isDark ? '#26384d' : '#ffffff');
        rcdGrad.addColorStop(0.55, lab.isDark ? '#1a2838' : '#e8eef3');
        rcdGrad.addColorStop(1, lab.isDark ? '#111c28' : '#cfd9e3');
      } else {
        rcdGrad.addColorStop(0, lab.isDark ? '#1e293b' : '#e2e8f0');
        rcdGrad.addColorStop(1, lab.isDark ? '#0f172a' : '#cbd5e1');
      }
      ctx.fillStyle = rcdGrad;
      ctx.strokeStyle = !hasRCD ? PALETTE.slate : (rcdTripped ? PALETTE.emerald : PALETTE.cyan);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(pR1.x, pR1.y, rw, rh, 8);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();

      // Header bar + branding + LED
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(pR1.x + 4, pR1.y + 4, rw - 8, Math.max(20, rh * 0.14), 5);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 9.2px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hasRCD ? 'RCD · 30 mA' : 'RÖLE YOK', rCx - 8, pR1.y + Math.max(14, rh * 0.088));

      const ledX = pR2.x - 14;
      const ledY = pR1.y + Math.max(14, rh * 0.088);
      const ledCol = !hasRCD ? '#64748b' : (rcdTripped ? '#10b981' : (hasFault ? '#ef4444' : '#38bdf8'));
      ctx.fillStyle = ledCol;
      ctx.beginPath(); ctx.arc(ledX, ledY, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath(); ctx.arc(ledX - 1.2, ledY - 1.2, 1.3, 0, Math.PI * 2); ctx.fill();

      // Slotted brass screw terminal lugs (L/N input & output)
      for (const [wx, wy, col] of [
        [-5.45, 2.30, phaseColor], [-5.45, -1.30, neutralColor],
        [-2.05, 2.30, isEnergized ? phaseColor : deadColor], [-2.05, -1.30, isEnergized ? neutralColor : deadColor]
      ]) {
        const tp = lab.toScreen(wx, wy);
        ctx.fillStyle = '#d97706';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(tp.x, tp.y, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(tp.x - 3.2, tp.y - 2.2); ctx.lineTo(tp.x + 3.2, tp.y + 2.2); ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(tp.x, tp.y, 1.6, 0, Math.PI * 2); ctx.fill();
      }

      if (hasRCD) {
        // Transparent polycarbonate inspection window revealing toroidal core
        const winX = pR1.x + rw * 0.10;
        const winY = pR1.y + rh * 0.19;
        const winW = rw * 0.80;
        const winH = rh * 0.43;
        const winGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
        winGrad.addColorStop(0, '#070e17');
        winGrad.addColorStop(1, '#112031');
        ctx.fillStyle = winGrad;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.36)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(winX, winY, winW, winH, 6);
        ctx.fill();
        ctx.stroke();

        // Subtle glass sheen diagonal on polycarbonate window
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.beginPath();
        ctx.moveTo(winX + 4, winY + 2);
        ctx.lineTo(winX + winW * 0.45, winY + 2);
        ctx.lineTo(winX + winW * 0.15, winY + winH - 2);
        ctx.lineTo(winX + 4, winY + winH - 2);
        ctx.closePath();
        ctx.fill();

        const torCx = winX + winW * 0.46;
        const torCy = winY + winH * 0.50;
        const torR = Math.max(10, Math.min(winW, winH) * 0.33);

        // Magnetic flux imbalance glow when ΔI >= 30 mA
        if (hasFault && prospectiveLeak >= 0.03) {
          const pulse = 0.55 + 0.35 * Math.sin(t * 4.5);
          const fGlow = ctx.createRadialGradient(torCx, torCy, torR * 0.45, torCx, torCy, torR * 1.65);
          fGlow.addColorStop(0, `rgba(251, 191, 36, ${(0.50 * pulse).toFixed(2)})`);
          fGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = fGlow;
          ctx.beginPath(); ctx.arc(torCx, torCy, torR * 1.65, 0, Math.PI * 2); ctx.fill();
        }

        // 3D-shaded ferrite toroid ring
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = Math.max(5.5, torR * 0.38);
        ctx.beginPath(); ctx.arc(torCx, torCy, torR, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = Math.max(1.5, torR * 0.11);
        ctx.beginPath(); ctx.arc(torCx, torCy, torR - 1, Math.PI * 1.05, Math.PI * 1.85); ctx.stroke();

        // Phase (red) upper windings + Neutral (blue) lower windings + Sensing (amber) right windings
        for (let k = -2; k <= 2; k++) {
          const angTop = -Math.PI * 0.5 + k * 0.25;
          ctx.strokeStyle = phaseColor;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(torCx + Math.cos(angTop) * (torR - 4.8), torCy + Math.sin(angTop) * (torR - 4.8));
          ctx.lineTo(torCx + Math.cos(angTop) * (torR + 4.8), torCy + Math.sin(angTop) * (torR + 4.8));
          ctx.stroke();

          const angBot = Math.PI * 0.5 + k * 0.25;
          ctx.strokeStyle = neutralColor;
          ctx.beginPath();
          ctx.moveTo(torCx + Math.cos(angBot) * (torR - 4.8), torCy + Math.sin(angBot) * (torR - 4.8));
          ctx.lineTo(torCx + Math.cos(angBot) * (torR + 4.8), torCy + Math.sin(angBot) * (torR + 4.8));
          ctx.stroke();
        }
        for (let k = -1; k <= 1; k++) {
          const angR = k * 0.26;
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.moveTo(torCx + Math.cos(angR) * (torR - 4.8), torCy + Math.sin(angR) * (torR - 4.8));
          ctx.lineTo(torCx + Math.cos(angR) * (torR + 4.8), torCy + Math.sin(angR) * (torR + 4.8));
          ctx.stroke();
        }

        // Trip solenoid coil on right of toroid
        const solX = winX + winW * 0.78;
        const solY = torCy - 7;
        ctx.fillStyle = rcdTripped ? '#10b981' : '#d97706';
        ctx.beginPath(); ctx.roundRect(solX, solY, Math.max(8, winW * 0.14), 14, 2); ctx.fill();

        // Physical Trip Toggle (I-ON / O-OFF) + Yellow TEST button
        const swY = pR1.y + rh * 0.66;
        const swW = rw * 0.44;
        const swH = Math.max(19, rh * 0.14);
        const swX = pR1.x + rw * 0.11;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.roundRect(swX, swY, swW, swH, 4); ctx.fill();
        const handleY = rcdTripped ? swY + swH * 0.46 : swY + 2;
        ctx.fillStyle = rcdTripped ? '#ef4444' : '#10b981';
        ctx.beginPath(); ctx.roundRect(swX + 2, handleY, swW - 4, swH * 0.48, 3); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 7.8px "JetBrains Mono", monospace';
        ctx.fillText(rcdTripped ? 'O-OFF' : 'I-ON', swX + swW * 0.5, handleY + swH * 0.25);

        const tbX = pR1.x + rw * 0.61;
        const tbW = rw * 0.28;
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath(); ctx.roundRect(tbX, swY + 2, tbW, swH - 4, 3); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 7.5px "Outfit", system-ui, sans-serif';
        ctx.fillText('TEST', tbX + tbW * 0.5, swY + swH * 0.52);

        // Digital readout strip at bottom of RCD
        const lcdY = pR1.y + rh * 0.84;
        ctx.fillStyle = '#070e17';
        ctx.beginPath(); ctx.roundRect(pR1.x + 7, lcdY, rw - 14, Math.max(16, rh * 0.115), 4); ctx.fill();
        ctx.fillStyle = rcdTripped ? '#34d399' : (deltaShown >= 30 ? '#fbbf24' : '#38bdf8');
        ctx.font = '700 8.5px "JetBrains Mono", monospace';
        ctx.fillText(rcdTripped ? `AÇTI · ${fmt(deltaShown, 0)}mA` : `ΔI = ${fmt(deltaShown, 1)} mA`, rCx, lcdY + Math.max(8, rh * 0.058));
      } else {
        for (const [wy, col] of [[2.30, phaseColor], [-1.30, neutralColor]]) {
          const pA = lab.toScreen(-5.45, wy);
          const pB = lab.toScreen(-2.05, wy);
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.6;
          ctx.setLineDash([6, 4]);
          ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.fillStyle = c.textMuted;
        ctx.font = '700 10px "Outfit", system-ui, sans-serif';
        ctx.fillText('Koruma Yok', rCx, pR1.y + rh * 0.48);
        ctx.font = '600 8.6px "Outfit", system-ui, sans-serif';
        ctx.fillText('(Doğrudan Hat)', rCx, pR1.y + rh * 0.60);
      }
      ctx.restore();

      // =========================================================================
      // 5. PHOTOREALISTIC FRONT-LOAD WASHING MACHINE (WITH BRUSHED STEEL TEXTURE)
      // =========================================================================
      const mLeftW = 0.40;
      const mRightW = 5.05;
      const mTopW = 3.22;
      const mBotW = floorY + 0.14;
      const pM1 = lab.toScreen(mLeftW, mTopW);
      const pM2 = lab.toScreen(mRightW, mBotW);
      const mw = pM2.x - pM1.x;
      const mh = pM2.y - pM1.y;

      ctx.save();
      // Contact shadow on floor
      const pShad = lab.toScreen((mLeftW + mRightW) * 0.5, floorY);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      drawEllipse(pShad.x, pShad.y + 2, mw * 0.53, 5.5);
      ctx.fill();

      // Rubber leveling feet
      const footH = Math.max(4, lab.toScreen(0, floorY).y - pM2.y);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(pM1.x + mw * 0.08, pM2.y - 1, mw * 0.12, footH + 1);
      ctx.fillRect(pM2.x - mw * 0.20, pM2.y - 1, mw * 0.12, footH + 1);

      // Chassis potential hazard glow when energized with fault voltage > 1 V
      if (voltage > 1) {
        const vNorm = clamp(voltage / 220, 0.25, 1);
        const haloPulse = 0.72 + 0.28 * Math.sin(t * 5.0);
        ctx.shadowColor = `rgba(239, 68, 68, ${(0.68 * vNorm * haloPulse).toFixed(2)})`;
        ctx.shadowBlur = 24 * vNorm;
      }

      // Main enameled / stainless cabinet body
      const cabGrad = ctx.createLinearGradient(pM1.x, pM1.y, pM2.x, pM1.y);
      if (voltage > 1) {
        cabGrad.addColorStop(0, lab.isDark ? '#4a252b' : '#fee2e2');
        cabGrad.addColorStop(0.42, lab.isDark ? '#5d2e36' : '#fef2f2');
        cabGrad.addColorStop(0.88, lab.isDark ? '#3f1e24' : '#fecaca');
        cabGrad.addColorStop(1, lab.isDark ? '#2b1418' : '#fca5a5');
      } else {
        cabGrad.addColorStop(0, lab.isDark ? '#2c3d4f' : '#e2e8f0');
        cabGrad.addColorStop(0.32, lab.isDark ? '#3e5369' : '#f8fafc');
        cabGrad.addColorStop(0.82, lab.isDark ? '#283848' : '#e2e8f0');
        cabGrad.addColorStop(1, lab.isDark ? '#1a2634' : '#cbd5e1');
      }
      ctx.fillStyle = cabGrad;
      ctx.strokeStyle = voltage > 1 ? '#ef4444' : (lab.isDark ? '#64748b' : '#94a3b8');
      ctx.lineWidth = voltage > 1 ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.roundRect(pM1.x, pM1.y, mw, mh, 8);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();

      // Subtle brushed-steel studio texture overlay from assets/brushed_steel.jpg
      if (lab._steelPat) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(pM1.x + 1, pM1.y + 1, mw - 2, mh - 2, 7);
        ctx.clip();
        ctx.globalAlpha = lab.isDark ? 0.14 : 0.11;
        ctx.fillStyle = lab._steelPat;
        ctx.fillRect(pM1.x, pM1.y, mw, mh);
        ctx.restore();
      }

      // Top lid bevel + side depth edge
      ctx.fillStyle = lab.isDark ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.78)';
      ctx.fillRect(pM1.x + 4, pM1.y + 2, mw - 8, 4.5);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
      ctx.fillRect(pM2.x - 5, pM1.y + 6, 4, mh - 12);

      // Control fascia strip (top 18%)
      const fasciaH = mh * 0.18;
      const fasciaY = pM1.y + 7;
      ctx.fillStyle = '#111b27';
      ctx.beginPath();
      ctx.roundRect(pM1.x + 5, fasciaY, mw - 10, fasciaH, 4);
      ctx.fill();

      // Detergent drawer on left
      ctx.fillStyle = lab.isDark ? '#2a3c4e' : '#cbd5e1';
      ctx.strokeStyle = lab.isDark ? '#475569' : '#94a3b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pM1.x + 9, fasciaY + 4, mw * 0.25, fasciaH - 8, 3);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = lab.isDark ? '#0f172a' : '#64748b';
      ctx.fillRect(pM1.x + 13, fasciaY + fasciaH * 0.56, mw * 0.17, 3);

      // Knurled chrome rotary program dial in center
      const dialCx = pM1.x + mw * 0.49;
      const dialCy = fasciaY + fasciaH * 0.5;
      const dialR = Math.max(5.5, fasciaH * 0.34);
      const dialGrad = ctx.createRadialGradient(dialCx - 2, dialCy - 2, 1, dialCx, dialCy, dialR);
      dialGrad.addColorStop(0, '#ffffff');
      dialGrad.addColorStop(0.62, '#94a3b8');
      dialGrad.addColorStop(1, '#334155');
      ctx.fillStyle = dialGrad;
      ctx.beginPath(); ctx.arc(dialCx, dialCy, dialR, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(dialCx, dialCy); ctx.lineTo(dialCx + dialR * 0.65, dialCy - dialR * 0.55); ctx.stroke();

      // Digital OLED display on right of fascia
      const oledX = pM1.x + mw * 0.62;
      const oledW = mw * 0.31;
      ctx.fillStyle = '#050b12';
      ctx.strokeStyle = voltage > 1 ? '#ef4444' : '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(oledX, fasciaY + 4, oledW, fasciaH - 8, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = rcdTripped ? '#34d399' : (voltage > 1 ? '#f87171' : '#38bdf8');
      ctx.font = '800 8.2px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rcdTripped ? 'KESİLDİ' : (voltage > 1 ? `${fmt(voltage, 0)} V!` : '220 V'), oledX + oledW * 0.5, fasciaY + fasciaH * 0.53);

      // Multi-layer Chrome & Glass Front-Load Porthole Drum
      const pDrum = lab.toScreen(2.72, -0.02);
      const drumR = Math.max(18, Math.min(mw * 0.36, mh * 0.30));

      const bezelGrad = ctx.createLinearGradient(pDrum.x - drumR, pDrum.y - drumR, pDrum.x + drumR, pDrum.y + drumR);
      bezelGrad.addColorStop(0, '#ffffff');
      bezelGrad.addColorStop(0.32, '#94a3b8');
      bezelGrad.addColorStop(0.65, '#475569');
      bezelGrad.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = bezelGrad;
      ctx.beginPath(); ctx.arc(pDrum.x, pDrum.y, drumR + 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Rubber door gasket
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(pDrum.x, pDrum.y, drumR - 1, 0, Math.PI * 2); ctx.fill();

      // Recessed stainless drum interior
      const innerR = Math.max(10, drumR - 5.5);
      const drumInGrad = ctx.createRadialGradient(pDrum.x, pDrum.y, 2, pDrum.x, pDrum.y, innerR);
      drumInGrad.addColorStop(0, '#334155');
      drumInGrad.addColorStop(0.65, '#1e293b');
      drumInGrad.addColorStop(1, '#090e17');
      ctx.fillStyle = drumInGrad;
      ctx.beginPath(); ctx.arc(pDrum.x, pDrum.y, innerR, 0, Math.PI * 2); ctx.fill();

      // Spinning drum agitator paddles & stainless perforations
      const drumSpin = isEnergized ? t * 1.45 : 0.4;
      ctx.save();
      ctx.translate(pDrum.x, pDrum.y);
      ctx.rotate(drumSpin);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.46)';
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * innerR * 0.26, Math.sin(a) * innerR * 0.26);
        ctx.lineTo(Math.cos(a) * innerR * 0.92, Math.sin(a) * innerR * 0.92);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(203, 213, 225, 0.28)';
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * innerR * 0.62, Math.sin(a) * innerR * 0.62, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Curved glass specular crescent
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(pDrum.x, pDrum.y, innerR * 0.78, Math.PI * 1.12, Math.PI * 1.54);
      ctx.stroke();

      // Sculpted door handle latch
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(pDrum.x + drumR - 2, pDrum.y - 8, 6.5, 16, 2.5);
      ctx.fill();

      // Bottom service filter flap
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.38)' : 'rgba(71, 85, 105, 0.38)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(pM2.x - mw * 0.28, pM2.y - mh * 0.13, mw * 0.20, mh * 0.085, 2.5);
      ctx.stroke();

      // Corner Insulation-Fault Cutaway Window & Live Multi-Layer Plasma Arc
      if (hasFault) {
        const pFault = lab.toScreen(0.82, 2.30);
        const fR = Math.max(10, mw * 0.11);
        ctx.fillStyle = '#090d16';
        ctx.strokeStyle = faultArcActive ? '#ef4444' : '#f59e0b';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(pFault.x, pFault.y, fR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Frayed phase wire touching metal chassis rim
        ctx.strokeStyle = phaseColor;
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(pFault.x - fR, pFault.y);
        ctx.quadraticCurveTo(pFault.x - 2, pFault.y - 3, pFault.x + fR * 0.55, pFault.y + fR * 0.35);
        ctx.stroke();

        if (faultArcActive) {
          const arcPulse = 0.72 + 0.28 * Math.sin(t * 14);
          const arcGlow = ctx.createRadialGradient(pFault.x + 2, pFault.y + 2, 1, pFault.x + 2, pFault.y + 2, fR * 1.50);
          arcGlow.addColorStop(0, '#ffffff');
          arcGlow.addColorStop(0.35, `rgba(253, 224, 71, ${(0.90 * arcPulse).toFixed(2)})`);
          arcGlow.addColorStop(0.70, 'rgba(239, 68, 68, 0.58)');
          arcGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = arcGlow;
          ctx.beginPath(); ctx.arc(pFault.x + 2, pFault.y + 2, fR * 1.50, 0, Math.PI * 2); ctx.fill();

          ctx.strokeStyle = '#fef9c3';
          ctx.lineWidth = 1.4;
          for (let s = 0; s < 5; s++) {
            const ang = (s * 1.25) + Math.sin(t * 9 + s) * 0.45;
            const len = fR * (0.65 + 0.45 * ((s + Math.floor(t * 8)) % 2));
            ctx.beginPath();
            ctx.moveTo(pFault.x + 2, pFault.y + 2);
            ctx.lineTo(pFault.x + 2 + Math.cos(ang) * len, pFault.y + 2 + Math.sin(ang) * len);
            ctx.stroke();
          }
        }
        lab.queueLabel(faultArcActive ? 'Faz–gövde kaçağı!' : 'Arıza (enerji kesildi)', 2.72, 3.55, {
          color: faultArcActive ? PALETTE.red : PALETTE.amber,
          bold: true
        });
      }
      ctx.restore();

      // =========================================================================
      // 6. IEC 60446 YELLOW-GREEN PE GROUNDING CABLE & COPPER EARTHING ROD
      // =========================================================================
      const peStartX = 2.72;
      const peStartY = mBotW;
      const rodTopY = -3.28;
      const rodBotY = -5.45;

      ctx.save();
      const pPeLug = lab.toScreen(peStartX, peStartY);
      ctx.fillStyle = '#eab308';
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(pPeLug.x, pPeLug.y, 4.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      if (hasGround) {
        const pePath = [[peStartX, peStartY], [peStartX, rodTopY]];
        drawWire(lab, pePath, '#16a34a', 5.0);
        const pPeA = lab.toScreen(peStartX, peStartY);
        const pPeB = lab.toScreen(peStartX, rodTopY);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3.2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.moveTo(pPeA.x, pPeA.y); ctx.lineTo(pPeB.x, pPeB.y); ctx.stroke();
        ctx.setLineDash([]);

        // 3D-shaded Copper Earthing Rod + Brass Clamp
        const pRodT = lab.toScreen(peStartX, rodTopY);
        const pRodB = lab.toScreen(peStartX, rodBotY);
        const rodW = Math.max(6.5, lab.scale * 0.20);
        const cuGrad = ctx.createLinearGradient(pRodT.x - rodW * 0.5, 0, pRodT.x + rodW * 0.5, 0);
        cuGrad.addColorStop(0, '#7c2d12');
        cuGrad.addColorStop(0.35, '#f97316');
        cuGrad.addColorStop(0.55, '#fed7aa');
        cuGrad.addColorStop(1, '#7c2d12');
        ctx.fillStyle = cuGrad;
        ctx.beginPath();
        ctx.moveTo(pRodT.x - rodW * 0.5, pRodT.y);
        ctx.lineTo(pRodT.x + rodW * 0.5, pRodT.y);
        ctx.lineTo(pRodT.x + rodW * 0.45, pRodB.y - 6);
        ctx.lineTo(pRodT.x, pRodB.y + 4);
        ctx.lineTo(pRodT.x - rodW * 0.45, pRodB.y - 6);
        ctx.closePath();
        ctx.fill();

        // Brass earthing clamp
        ctx.fillStyle = '#d97706';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(pRodT.x - rodW * 0.92, pRodT.y - 3, rodW * 1.84, 8, 2);
        ctx.fill(); ctx.stroke();

        // Animated equipotential earth dispersion rings
        if (groundCurrentActive) {
          drawCarrierDots(lab, [[peStartX, peStartY], [peStartX, rodBotY]], t * 2.2, 0.55, '#86efac', 3.0);
          for (let ring = 0; ring < 3; ring++) {
            const frac = ((t * 0.75 + ring / 3) % 1);
            const rx = 14 + frac * 56;
            const ry = 8 + frac * 22;
            ctx.strokeStyle = `rgba(74, 222, 128, ${(0.72 * (1 - frac)).toFixed(2)})`;
            ctx.lineWidth = 2.0;
            drawEllipse(pRodT.x, (pRodT.y + pRodB.y) * 0.55, rx, ry);
            ctx.stroke();
          }
        }

        ctx.fillStyle = '#4ade80';
        ctx.font = '700 9.6px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText('Bakır Topraklama Kazığı (4 Ω)', pRodT.x - 16, (pRodT.y + pRodB.y) * 0.56);
      } else {
        const pStub = lab.toScreen(peStartX, peStartY - 0.36);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(pPeLug.x, pPeLug.y); ctx.lineTo(pStub.x, pStub.y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = lab.isDark ? '#94a3b8' : '#e2e8f0';
        ctx.font = '600 9.6px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Topraklama hattı bağlı değil', pPeLug.x, lab.toScreen(peStartX, -4.35).y);
      }
      ctx.restore();

      // =========================================================================
      // 7. STUDIO ILLUSTRATED HUMAN ASSET (neutral + shock dual-state SVGs) + SHOCK OVERLAY
      // =========================================================================
      const svgU = (3.55 - floorY) / (606 - 28);
      const svgLeftW = mRightW - 24 * svgU;
      const svgRightW = svgLeftW + 420 * svgU;
      const svgTopW = floorY + 606 * svgU;
      const svgBotW = floorY - (620 - 606) * svgU;
      const svgToWorld = (sx, sy) => [svgLeftW + sx * svgU, floorY + (606 - sy) * svgU];

      const hx = svgLeftW + 238 * svgU;
      const [handX, handY] = svgToWorld(24, 198);

      ctx.save();
      // Conductive wet-floor puddle reflection when R_body <= 1000 Ω
      if (isWetFloor) {
        const pPud = lab.toScreen(hx - 0.04, floorY);
        const pudRx = Math.max(30, lab.scale * 1.65);
        const pudRy = Math.max(5.5, lab.scale * 0.25);
        const pudGrad = ctx.createRadialGradient(pPud.x, pPud.y, 2, pPud.x, pPud.y, pudRx);
        pudGrad.addColorStop(0, 'rgba(56, 189, 248, 0.62)');
        pudGrad.addColorStop(0.65, 'rgba(14, 165, 233, 0.34)');
        pudGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = pudGrad;
        drawEllipse(pPud.x, pPud.y + 1, pudRx, pudRy);
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
        ctx.lineWidth = 1.1;
        drawEllipse(pPud.x - pudRx * 0.15, pPud.y, pudRx * 0.45, pudRy * 0.40);
        ctx.stroke();
        ctx.fillStyle = lab.isDark ? '#38bdf8' : '#0c4a6e';
        ctx.font = '700 9px "Outfit", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Islak Zemin', pPud.x, lab.toScreen(hx, floorY - 0.34).y);
      }

      const reducedMotion = _prefersReducedMotion();
      const jitterX = (hasContactCurrent && !reducedMotion) ? Math.sin(t * 28) * 1.5 : 0;
      const jitterW = (lab.scale > 0 && Number.isFinite(lab.scale)) ? (jitterX / lab.scale) : 0;
      const svgToWorldJ = (sx, sy) => [svgLeftW + sx * svgU + jitterW, floorY + (606 - sy) * svgU];

      // Dual grounded contact shadows aligned under lead (144..232) and trailing (248..330) sneakers
      const [leadFootW] = svgToWorld(188, 606);
      const [trailFootW] = svgToWorld(289, 606);
      const pLead = lab.toScreen(leadFootW, floorY);
      const pTrail = lab.toScreen(trailFootW, floorY);
      const shoeRxLead = Math.max(12, Math.abs(46 * svgU * lab.scale));
      const shoeRxTrail = Math.max(11, Math.abs(43 * svgU * lab.scale));
      ctx.fillStyle = lab.isDark ? 'rgba(0, 0, 0, 0.44)' : 'rgba(15, 23, 42, 0.28)';
      drawEllipse(pLead.x + jitterX * 0.25, pLead.y + 1.5, shoeRxLead, 3.8);
      ctx.fill();
      drawEllipse(pTrail.x + jitterX * 0.25, pTrail.y + 1.5, shoeRxTrail, 3.6);
      ctx.fill();

      // Render dual-state studio illustrated human vector asset aligned flush to machine & floor
      const pHumanTL = lab.toScreen(svgLeftW, svgTopW);
      const pHumanBR = lab.toScreen(svgRightW, svgBotW);
      const humanImg = getRcdHumanImage(lab, hasContactCurrent);
      if (humanImg && typeof ctx.drawImage === 'function') {
        ctx.save();
        if (hasContactCurrent) {
          ctx.shadowColor = 'rgba(239, 68, 68, 0.50)';
          ctx.shadowBlur = 14;
        }
        ctx.drawImage(
          humanImg,
          pHumanTL.x + jitterX,
          pHumanTL.y,
          pHumanBR.x - pHumanTL.x,
          pHumanBR.y - pHumanTL.y
        );
        ctx.restore();
      }

      // Synchronized internal anatomical shock current path, cardiac hazard ring & hand spark
      if (hasContactCurrent) {
        const shockPts = [
          svgToWorld(24, 198),
          svgToWorldJ(44, 202),
          svgToWorldJ(132, 210),
          svgToWorldJ(210, 160),
          svgToWorldJ(242, 212),
          svgToWorldJ(234, 312),
          svgToWorldJ(222, 344),
          svgToWorldJ(211, 466),
          svgToWorldJ(214, 570),
          svgToWorldJ(196, 604)
        ];
        drawWire(lab, shockPts, 'rgba(239, 68, 68, 0.58)', 7.0);
        drawWire(lab, shockPts, '#fde047', 2.2);
        drawCarrierDots(lab, shockPts, reducedMotion ? 0 : t * 2.5, 0.65, '#ffffff', 2.6);

        // Pulsing (or steady under reduced motion) cardiac hazard ring on left-anterior chest
        const [heartWx, heartWy] = svgToWorldJ(242, 212);
        const pHeart = lab.toScreen(heartWx, heartWy);
        const pulseR = reducedMotion ? 12 : (6 + ((t * 18) % 16));
        const pulseA = reducedMotion ? 0.88 : clamp(1 - (pulseR - 6) / 16, 0, 1);
        ctx.strokeStyle = `rgba(239, 68, 68, ${(pulseA * 0.92).toFixed(2)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(pHeart.x, pHeart.y, pulseR, 0, Math.PI * 2); ctx.stroke();

        // Hand contact discharge spark anchored flush at appliance edge (x = 24, y = 198)
        const pHandContact = lab.toScreen(handX, handY);
        const sparkR = reducedMotion ? 11 : (11 + 2.5 * Math.abs(Math.sin(t * 22)));
        const spGlow = ctx.createRadialGradient(pHandContact.x, pHandContact.y, 1, pHandContact.x, pHandContact.y, sparkR);
        spGlow.addColorStop(0, '#ffffff');
        spGlow.addColorStop(0.42, 'rgba(253, 224, 71, 0.88)');
        spGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = spGlow;
        ctx.beginPath(); ctx.arc(pHandContact.x, pHandContact.y, sparkR, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // =========================================================================
      // 8. BOTTOM SAFETY STATUS BANNER CALLOUT
      // =========================================================================
      const riskText = !hasContactCurrent
        ? (rcdTripped ? 'RÖLE AÇTI · 0,0 mA (GÜVENLİ)' : 'TEMAS AKIMI YOK · 0,0 mA')
        : (I_body_mA >= 30
          ? `TEHLİKE! Vücut Akımı: ${fmt(I_body_mA, 1)} mA`
          : `TEMAS AKIMI: ${fmt(I_body_mA, 1)} mA`);

      lab.queueLabel(riskText, hx - 0.25, -4.45, {
        color: !hasContactCurrent ? PALETTE.emerald : (I_body_mA >= 30 ? PALETTE.red : PALETTE.amber),
        bold: true
      });
    },
    measure(state) {
      const { hasFault, hasGround, hasRCD, tripped, voltage, leakMa, bodyMa, prospectiveLeak } = leakageCircuit(state);
      const relayStatus = !hasRCD ? 'Yok' : (tripped ? 'Açtı' : 'Hazır');
      return {
        metrics: [
          { label: 'Gövde Gerilimi', value: fmt(voltage, 1), unit: 'V' },
          { label: 'Fark Akımı', value: fmt(leakMa, 1), unit: 'mA' },
          { label: 'Vücut Akımı', value: fmt(bodyMa, 1), unit: 'mA' },
          { label: 'Açma Öncesi Fark', value: fmt(prospectiveLeak * 1000, 1), unit: 'mA' },
          { label: 'Röle Durumu', value: relayStatus, unit: '' }
        ],
        headers: ['Arıza', 'Toprak', 'R_vücut (Ω)', 'V_gövde (V)', 'I_vücut (mA)', 'I_fark (mA)', 'Açma Öncesi I_fark (mA)', 'Röle'],
        row: [hasFault ? 'Var' : 'Yok', hasGround ? 'Var' : 'Yok', fmt(state.R_body, 0), fmt(voltage, 1),
          fmt(bodyMa, 1), fmt(leakMa, 1), fmt(prospectiveLeak * 1000, 1), relayStatus],
        plot: {
          title: 'Temas Akımı – Vücut Direnci',
          xLabel: 'R_vücut (Ω)',
          yLabel: 'Vücut akımı (mA)',
          xMin: 500,
          xMax: 5000,
          yMin: 0,
          yMax: 450,
          color: PALETTE.red,
          primaryLabel: 'Devrenin temas akımı',
          curveFn: (rb) => leakageCircuit(state, rb).bodyMa,
          secondaryFn: hasRCD && hasFault ? (rb) => leakageCircuit(state, rb).prospectiveBodyMa : undefined,
          secondaryLabel: 'Röle açmadan önce',
          secondaryColor: PALETTE.amber,
          point: { x: state.R_body, y: bodyMa }
        }
      };
    }
  },

  /* =========================================================================
   * 10. FİZ.10.4.3 — Dalgaların Titreşim Doğrultusu ve Enerjisine Göre Sınıflandırılması
   * ========================================================================= */
  {
    code: 'FİZ.10.4.3',
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    title: 'Dalgaların Sınıflandırılması',
    skill: 'FBAB8 • Titreşim Doğrultusu ve Dalga Enerjisi İlişkisi',
    outcome: 'Enine, boyuna ve her iki titreşim bileşenini taşıyan dalgaları ayırt eder. Mekanik ve elektromanyetik dalgaları madde gereksinimine göre sınıflandırır.',
    context: 'Aynı dalga boyu (λ) ve frekansa (f) sahip bir enine dalga ile boyuna (sıkışma-seyrelme) dalgasında ortam taneciklerinin yerinde titreşerek enerji taşımasını gözlemlemek.',
    steps: [
      'Tahmin Et: Sabit bir ortamda kaynağın frekansını artırırsan dalga sürati mi artar, yoksa dalga boyu mu küçülür?',
      'Gözle: Karşılaştırma modlarını değiştir; genlik, frekans ve ortam süratini ayrı ayrı oynatıp dalga boyu ile enerji göstergesini incele.',
      'Açıkla: Dalgaların titreşim doğrultusu ve taşıdığı enerjiye göre nasıl sınıflandırıldığını, sürat–frekans–dalga boyu ilişkisini açıkla.'
    ],
    misconception: 'Dalga ilerlerken ortam tanecikleri de dalga hızıyla ileri taşınır ve frekans artınca sürat artar yanılgısı; sürat yalnızca ortama bağlıdır, ortam sabitken frekans artınca dalga boyu kısalır.',
    boundary: 'Su modunda küçük genlikli derin su dalgasının yüzey taneciği yaklaşık dairesel yörünge izler. Model sürüklenmeyi ihmal eder ve tanecik hareketini büyütür. Ses ve ışık karşılaştırmasında yayılma süreleri şematiktir.',
    legend: [
      { color: PALETTE.cyan, label: 'Enine Dalga' },
      { color: PALETTE.emerald, label: 'Boyuna Dalga' },
      { color: PALETTE.red, label: 'İzlenen Tanecik' }
    ],
    controls: [
      { id: 'medium', label: 'Karşılaştırma', type: 'select', default: 'particles', options: [
        { value: 'particles', label: 'Enine ve boyuna' }, { value: 'waterSurface', label: 'Su yüzeyi · İki bileşen' },
        { value: 'air', label: 'Havada ses ve ışık' }, { value: 'vacuum', label: 'Vakumda ses ve ışık' }
      ] },
      { id: 'A', label: 'Genlik', min: 0.2, max: 1.2, step: 0.1, default: 0.7, unit: 'm', visibleWhen: state => state.medium === 'particles' },
      { id: 'f', label: 'Frekans', min: 0.5, max: 2.5, step: 0.1, default: 1.0, unit: 'Hz', visibleWhen: state => state.medium === 'particles' },
      { id: 'v', label: 'Ortam Sürati', min: 2.5, max: 10.0, step: 0.5, default: 5.0, unit: 'm/s', visibleWhen: state => state.medium === 'particles' }
    ],
    presets: [
      { label: 'Standart', values: { medium: 'particles', A: 0.7, f: 1.0, v: 5.0 } },
      { label: 'Yüksek Frekans (Kısa λ)', values: { medium: 'particles', A: 1.1, f: 2.0, v: 5.0 } },
      { label: 'Hızlı Ortam (Uzun λ)', values: { medium: 'particles', A: 0.6, f: 1.0, v: 8.5 } }
    ],
    probe: {
      question: 'Boyuna bir dalgada (örneğin havadaki ses dalgasında) ortam taneciklerinin titreşim doğrultusu ile dalganın yayılma doğrultusu arasındaki açı kaç derecedir?',
      options: ['0° (Paralel)', '45°', '90° (Dik)', '180° (Yalnızca ters)'],
      correct: 0,
      explanation: 'Boyuna dalgalarda tanecikler dalganın ilerleme doğrultusuna paralel (0° / 180° boyunca ileri-geri) titreşerek sıkışma ve seyrelme bölgeleri oluşturur.'
    },
    init(state) {
      state.simT = 0;
    },
    update(state, dt) {
      state.simT += dt;
    },
    render2D(lab, state) {
      lab.setView(0, -0.1, 22.8);
      const ctx = lab.ctx;
      const c = lab.colors;

      if (state.medium === 'waterSurface') {
        lab.setView(0, -0.2, 13.2, '', 6.8);
        lab.drawCircuitPanel(-5.55, 2.65, 5.55, -2.70);
        const zoom = 2;
        const level = 0.1;
        const points = Array.from({ length: 121 }, (_, i) => {
          const x0 = -5 + 10 * i / 120;
          const { dx, dy } = surfaceWaveParticle(x0, state.simT);
          return lab.toScreen(x0 + zoom * dx, level + zoom * dy);
        });
        const bottom = lab.toScreen(0, -2.05).y;
        const orbit = lab.toScreen(0, level);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        points.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
        ctx.lineTo(points.at(-1).x, bottom);
        ctx.lineTo(points[0].x, bottom);
        ctx.closePath();
        const liquid = ctx.createLinearGradient(0, orbit.y - 24, 0, bottom);
        liquid.addColorStop(0, lab.isDark ? '#287895' : '#8ad4e8');
        liquid.addColorStop(1, lab.isDark ? '#0d2c46' : '#d8edf4');
        ctx.fillStyle = liquid;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        points.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
        ctx.strokeStyle = lab.isDark ? '#7be7f4' : '#086880';
        ctx.lineWidth = 2.3;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(orbit.x, orbit.y, zoom * SURFACE_AMPLITUDE * lab.scale, 0, 2 * Math.PI);
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = c.text;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();

        const { dx, dy } = surfaceWaveParticle(0, state.simT);
        lab.drawMechanicsBody(zoom * dx, level + zoom * dy, 0.10, { color: PALETTE.orange, minPx: 6 });
        lab.drawVector(-3.8, 1.82, 2.4, 0, { color: PALETTE.amber, label: 'Dalganın yayılma yönü' });
        lab.queueLabel('İzlenen yüzey taneciği', 2.40, -0.95, { color: c.text, bold: true });
        lab.queueLabel('Yatay ve düşey titreşim', 2.40, -1.44, { color: c.text });
        return;
      }
      if (state.medium !== 'particles' && state.medium) {
        const vacuum = state.medium === 'vacuum';
        lab.setView(0, 0, 12, '', 6.6);
        lab.drawCircuitPanel(-5.15, 2.65, 5.15, -2.65);
        for (const [y, color, label] of [[1.08, PALETTE.cyan, 'Ses'], [-1.08, PALETTE.amber, 'Işık']]) {
          const transmits = y < 0 || !vacuum;
          lab.drawBlock(-4.0, y, 0.60, 0.60, { color: '#426074' });
          lab.drawBlock(4.0, y, 0.60, 0.60, { color: transmits ? color : '#687a84' });
          if (transmits) {
            lab.drawLightRay(-3.65, y, 3.65, y, { color, chevron: true });
            const dot = lab.toScreen(-3.55 + ((state.simT * 0.75) % 1) * 7.10, y);
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(dot.x, dot.y, 4, 0, Math.PI * 2);
            ctx.fill();
          }
          lab.queueLabel(label, -4.0, y + 0.57);
          lab.queueLabel(transmits ? 'Alıcıya ulaşır' : 'Alıcıya ulaşmaz', 1.8, y + 0.57);
        }
        lab.queueLabel(vacuum ? 'Vakum' : 'Hava', 0, 2.21);
        return;
      }

      const { A, f } = state;
      const v = Number.isFinite(state.v) ? state.v : ((state.lambda || 5.0) * f);
      const lambda = v / Math.max(1e-4, f);
      const k = (2 * Math.PI) / lambda;
      const omega = 2 * Math.PI * f;
      const t = state.simT;
      const Erel = A * A * f * f;

      // Translucent acrylic wave tank chambers with anodized oscillator driver blocks on left
      const pBox1TL = lab.toScreen(-9.2, 4.35);
      const pBox1BR = lab.toScreen(9.6, 0.85);
      const pBox2TL = lab.toScreen(-9.2, -0.85);
      const pBox2BR = lab.toScreen(9.6, -4.15);
      ctx.save();
      ctx.fillStyle = lab.isDark ? 'rgba(6, 182, 212, 0.06)' : 'rgba(14, 165, 233, 0.06)';
      ctx.strokeStyle = lab.isDark ? 'rgba(56, 189, 248, 0.28)' : 'rgba(2, 132, 199, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pBox1TL.x, pBox1TL.y, pBox1BR.x - pBox1TL.x, pBox1BR.y - pBox1TL.y, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = lab.isDark ? 'rgba(16, 185, 129, 0.06)' : 'rgba(16, 185, 129, 0.06)';
      ctx.strokeStyle = lab.isDark ? 'rgba(52, 211, 153, 0.28)' : 'rgba(5, 150, 105, 0.28)';
      ctx.beginPath();
      ctx.roundRect(pBox2TL.x, pBox2TL.y, pBox2BR.x - pBox2TL.x, pBox2BR.y - pBox2TL.y, 8);
      ctx.fill();
      ctx.stroke();

      // Left mechanical oscillator housings for both chambers
      for (const [bTL, bBR] of [[pBox1TL, pBox1BR], [pBox2TL, pBox2BR]]) {
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(bTL.x - 22, bTL.y + 4, 20, bBR.y - bTL.y - 8, 4);
        ctx.fill();
        ctx.stroke();
      }

      // Top panel: Transverse Wave at y = 2.6
      const yT0 = 2.6;
      const pTL = lab.toScreen(-9.0, yT0);
      const pTR = lab.toScreen(9.4, yT0);
      ctx.strokeStyle = c.axis;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pTL.x, pTL.y);
      ctx.lineTo(pTR.x, pTR.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Reciprocating vertical piston head & drive rod at x = -9.0
      const yDrvT = yT0 + A * Math.sin(k * (-9.0) - omega * t);
      const pPistT = lab.toScreen(-9.0, yDrvT);
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(pBox1TL.x - 10, pPistT.y);
      ctx.lineTo(pPistT.x, pPistT.y);
      ctx.stroke();
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath(); ctx.arc(pPistT.x, pPistT.y, 5.5, 0, Math.PI * 2); ctx.fill();

      // Soft bloom + Continuous transverse curve
      ctx.strokeStyle = PALETTE.cyan;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 10;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const xW = -9.0 + (18.4 * i) / 120;
        const yW = yT0 + A * Math.sin(k * xW - omega * t);
        const sp = lab.toScreen(xW, yW);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = lab.isDark ? '#67e8f9' : '#0284c7';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Discrete particles on transverse wave with vertical oscillation guide for tracked red particle
      const N = 31;
      const xTrackT = 0.2;
      const yTrackT = yT0 + A * Math.sin(k * xTrackT - omega * t);
      const pGuideTop = lab.toScreen(xTrackT, yT0 + A);
      const pGuideBot = lab.toScreen(xTrackT, yT0 - A);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(pGuideTop.x, pGuideTop.y); ctx.lineTo(pGuideBot.x, pGuideBot.y); ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < N; i++) {
        const xW = -9.0 + (18.4 * i) / (N - 1);
        const yW = yT0 + A * Math.sin(k * xW - omega * t);
        const sp = lab.toScreen(xW, yW);
        const isTrack = i === 15;
        ctx.fillStyle = isTrack ? PALETTE.red : PALETTE.cyan;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, isTrack ? 7.0 : 3.8, 0, Math.PI * 2);
        ctx.fill();
        if (isTrack) {
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
        }
      }

      // Label & wavelength bracket
      ctx.fillStyle = PALETTE.cyan;
      drawRichText(ctx, 'ENİNE DALGA (Titreşim ⊥ Yayılma)', lab.toScreen(-9.0, 4.95).x, lab.toScreen(-9.0, 4.95).y, 11.5, '700', 'left');
      const lamL = lab.toScreen(-lambda * 0.5, 4.65);
      const lamR = lab.toScreen(lambda * 0.5, 4.65);
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(lamL.x, lamL.y + 6); ctx.lineTo(lamL.x, lamL.y);
      ctx.lineTo(lamR.x, lamR.y); ctx.lineTo(lamR.x, lamR.y + 6);
      ctx.stroke();
      ctx.fillStyle = PALETTE.amber;
      drawRichText(ctx, `λ = ${fmt(lambda, 1)} m`, (lamL.x + lamR.x) * 0.5, lamL.y - 10, 10.5, '700', 'center');

      // Bottom panel: Longitudinal Wave at y = -2.5 with volumetric compression shading
      const yL0 = -2.5;
      ctx.fillStyle = PALETTE.emerald;
      drawRichText(ctx, 'BOYUNA DALGA (Titreşim ∥ Yayılma — Sıkışma & Seyrelme)', lab.toScreen(-9.0, -0.32).x, lab.toScreen(-9.0, -0.32).y, 11.5, '700', 'left');

      // Volumetric compression glow bands where -cos(kx - wt) > 0
      for (let s = 0; s < 72; s++) {
        const xA = -9.0 + (18.4 * s) / 72;
        const xB = -9.0 + (18.4 * (s + 1)) / 72;
        const comp = -Math.cos(k * ((xA + xB) * 0.5) - omega * t);
        if (comp > 0.08) {
          const pA = lab.toScreen(xA, yL0 + 1.45);
          const pB = lab.toScreen(xB, yL0 - 1.45);
          ctx.fillStyle = PALETTE.emerald;
          ctx.globalAlpha = comp * 0.22;
          ctx.fillRect(pA.x, pA.y, pB.x - pA.x + 1, pB.y - pA.y);
        }
      }
      ctx.globalAlpha = 1;

      // Reciprocating horizontal piston plate at left of longitudinal chamber
      // Clamp longitudinal amplitude so k * aLong <= 0.8 (prevents unphysical particle crossing)
      const aLong = Math.min(A * 0.35, 0.8 / Math.max(0.01, k));
      const dxPist = aLong * Math.sin(k * (-9.0) - omega * t);
      const pPistL1 = lab.toScreen(-9.0 + dxPist, yL0 + 1.35);
      const pPistL2 = lab.toScreen(-9.0 + dxPist, yL0 - 1.35);
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(pPistL1.x, pPistL1.y); ctx.lineTo(pPistL2.x, pPistL2.y); ctx.stroke();

      const NL = 37;
      const xEqTrackL = -9.0 + (18.4 * 18) / (NL - 1);
      const dxTrackL = aLong * Math.sin(k * xEqTrackL - omega * t);
      for (let i = 0; i < NL; i++) {
        const xEq = -9.0 + (18.4 * i) / (NL - 1);
        const dx = aLong * Math.sin(k * xEq - omega * t);
        const xW = xEq + dx;
        const isTrack = i === 18;
        for (let row = -1; row <= 1; row++) {
          const sp = lab.toScreen(xW, yL0 + row * 0.72);
          ctx.fillStyle = isTrack && row === 0 ? PALETTE.red : PALETTE.emerald;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, isTrack && row === 0 ? 7.0 : 3.8, 0, Math.PI * 2);
          ctx.fill();
          if (isTrack && row === 0) {
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
          }
        }
      }

      // Bottom Wave Energy Meter Bar (E ∝ A²·f²)
      const pEL = lab.toScreen(-9.2, -5.05);
      const pER = lab.toScreen(9.6, -5.05);
      const eBarW = pER.x - pEL.x;
      ctx.fillStyle = lab.isDark ? '#090d16' : '#0f172a';
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.3;
      lab._roundRect(ctx, pEL.x, pEL.y - 14, eBarW, 28, 7);
      ctx.fill();
      ctx.stroke();

      const eFrac = clamp(Erel / 9.0, 0, 1);
      const barLeft = pEL.x + eBarW * 0.40;
      const barWidth = eBarW * 0.39;
      const eG = ctx.createLinearGradient(barLeft, 0, barLeft + barWidth, 0);
      eG.addColorStop(0, PALETTE.cyan);
      eG.addColorStop(0.55, PALETTE.amber);
      eG.addColorStop(1, PALETTE.red);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.fillRect(barLeft, pEL.y - 4, barWidth, 8);
      ctx.fillStyle = eG;
      ctx.fillRect(barLeft, pEL.y - 4, barWidth * eFrac, 8);

      ctx.fillStyle = '#f8fafc';
      drawRichText(ctx, 'Bağıl enerji', pEL.x + 10, pEL.y, 10.5, '700', 'left');
      ctx.fillStyle = PALETTE.amber;
      drawRichText(ctx, fmt(Erel, 2), pER.x - 10, pEL.y, 10.5, '700', 'right');
      ctx.restore();

      // Live oscillation velocity vectors v_t on tracked red particles (⊥ vs ∥)
      const vtT = -A * omega * Math.cos(k * xTrackT - omega * t);
      if (Math.abs(vtT) > 0.25) {
        lab.drawVector(xTrackT, yTrackT, 0, clamp(vtT * 0.16, -1.6, 1.6), { color: PALETTE.red, label: 'v_t' });
      }
      const vtL = -aLong * omega * Math.cos(k * xEqTrackL - omega * t);
      if (Math.abs(vtL) > 0.18) {
        lab.drawVector(xEqTrackL + dxTrackL, yL0, clamp(vtL * 0.35, -1.8, 1.8), 0, { color: PALETTE.red, label: 'v_t' });
      }

      // Propagation direction arrow
      lab.drawVector(5.4, 4.95, 3.2, 0, { color: PALETTE.amber, label: 'v' });
    },
    measure(state) {
      if (state.medium === 'waterSurface') {
        const t = state.simT;
        const xMin = 4 * Math.floor(t / 4);
        const { dx, dy } = surfaceWaveParticle(0, t);
        return {
          metrics: [
            { label: 'Titreşim', value: 'Yatay ve düşey' },
            { label: 'Yatay uzanım', value: fmt(dx, 3), unit: 'm' },
            { label: 'Düşey uzanım', value: fmt(dy, 3), unit: 'm' }
          ],
          headers: ['t (s)', 'Yatay uzanım (m)', 'Düşey uzanım (m)'],
          row: [fmt(t, 2), fmt(dx, 3), fmt(dy, 3)],
          plot: {
            title: 'Yüzey Taneciğinin İki Titreşim Bileşeni',
            xLabel: 'Zaman (s)', yLabel: 'Uzanım (m)',
            xMin, xMax: xMin + 4, yMin: -0.3, yMax: 0.3,
            color: PALETTE.orange, primaryLabel: 'Yatay uzanım',
            curveFn: time => surfaceWaveParticle(0, time).dx,
            point: { x: t, y: dx },
            secondaryColor: PALETTE.cyan, secondaryLabel: 'Düşey uzanım',
            secondaryFn: time => surfaceWaveParticle(0, time).dy,
            secondaryPoint: { x: t, y: dy }
          }
        };
      }
      if (state.medium === 'vacuum' || state.medium === 'air') {
        const vacuum = state.medium === 'vacuum';
        return {
          metrics: [
            { label: 'Ortam', value: vacuum ? 'Vakum' : 'Hava' },
            { label: 'Ses', value: vacuum ? 'Yayılmaz' : 'Yayılır' },
            { label: 'Işık', value: 'Yayılır' }
          ],
          headers: ['Ortam', 'Ses', 'Işık'],
          row: [vacuum ? 'Vakum' : 'Hava', vacuum ? 'Yayılmaz' : 'Yayılır', 'Yayılır']
        };
      }
      const v = Number.isFinite(state.v) ? state.v : ((state.lambda || 5.0) * state.f);
      const lambda = v / Math.max(1e-4, state.f);
      const T = 1 / state.f;
      const Erel = state.A * state.A * state.f * state.f;
      const k = (2 * Math.PI) / lambda;
      const omega = 2 * Math.PI * state.f;
      return {
        metrics: [
          { label: 'Yayılma Sürati', value: fmt(v, 2), unit: 'm/s' },
          { label: 'Dalga Boyu', value: fmt(lambda, 2), unit: 'm' },
          { label: 'Frekans', value: fmt(state.f, 1), unit: 'Hz' },
          { label: 'Periyot', value: fmt(T, 2), unit: 's' },
          { label: 'Genlik', value: fmt(state.A, 1), unit: 'm' },
          { label: 'Bağıl Enerji', value: fmt(Erel, 2), unit: '' }
        ],
        headers: ['A (m)', 'f (Hz)', 'λ (m)', 'v (m/s)', 'T (s)', 'E_bağıl'],
        row: [fmt(state.A, 1), fmt(state.f, 1), fmt(lambda, 2), fmt(v, 2), fmt(T, 2), fmt(Erel, 2)],
        plot: {
          title: 'Dalga Profili',
          xLabel: 'x (m)',
          yLabel: 'Uzanım (m)',
          xMin: -9,
          xMax: 9,
          yMin: -1.5,
          yMax: 1.5,
          color: PALETTE.cyan,
          curveFn: (xx) => state.A * Math.sin(k * xx - omega * state.simT),
          point: { x: 0.2, y: state.A * Math.sin(k * 0.2 - omega * state.simT) }
        }
      };
    }
  },

  /* =========================================================================
   * 11. FİZ.10.4.4 — Yay Dalgalarında Yayılma Sürati ve Sabit/Serbest Uçta Yansıma
   * ========================================================================= */
  {
    code: 'FİZ.10.4.4',
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    title: 'Yay Dalgaları ve Yansıma',
    skill: 'FBAB9 • Sabit ve Serbest Uç Sınır Koşulu Modellemesi',
    outcome: 'Gergin bir telde oluşturulan atmanın yayılma süratini, sabit uçta ve serbest uçta yansıma kurallarını analiz eder.',
    context: 'Germe kuvveti F ve birim uzunluk kütlesi μ olan gergin bir telde oluşturulan baş yukarı atmanın sabit uçtan ve serbest uçtan nasıl yansıdığını incelemek.',
    steps: [
      'Tahmin Et: Bir yay atması sabit uca ve serbest uca çarptığında her ikisinde de baş aşağı mı döner? Atmanın hızı neye bağlıdır?',
      'Gözle: Sabit ve serbest uç yansımalarını izle; germe kuvvetini ve birim uzunluk kütlesini değiştirerek atma hızını ölç.',
      'Açıkla: Sabit ve serbest uçtan yansıma yönlerinin neden farklı olduğunu ve yaydaki hızın ortam özelliklerine nasıl bağlı olduğunu açıkla.'
    ],
    misconception: 'Yansıyan atma her zaman ters döner yanılgısı; atma yalnızca sabit uçtan yansıdığında baş aşağı döner, serbest uçtan yansıdığında ise geldiği gibi baş yukarı geri döner.',
    boundary: 'Sönüm ihmal edilir; tüm tel boyunca germe kuvveti F sabit ve atma genliği küçük (doğrusal dalga denklemi) kabul edilir.',
    legend: [
      { color: PALETTE.cyan, label: 'Gergin Tel' },
      { color: PALETTE.red, label: 'Sabit Uç' },
      { color: PALETTE.emerald, label: 'Serbest Uç' }
    ],
    controls: [
      {
        id: 'scenario',
        label: 'Yansıma Türü',
        type: 'select',
        default: 'fixed',
        options: [
          { value: 'fixed', label: 'Sabit Uçta Yansıma' },
          { value: 'free', label: 'Serbest Uçta Yansıma' }
        ]
      },
      { id: 'F', label: 'Germe Kuvveti', min: 10, max: 100, step: 5, default: 36, unit: 'N' },
      { id: 'mu1', label: 'Birim Uzunluk Kütlesi', min: 0.1, max: 1.0, step: 0.05, default: 0.25, unit: 'kg/m' }
    ],
    presets: [
      { label: 'Sabit Uçta Yansıma', values: { scenario: 'fixed', F: 36, mu1: 0.25 } },
      { label: 'Serbest Uçta Yansıma', values: { scenario: 'free', F: 36, mu1: 0.25 } },
      { label: 'Yüksek Gerilim (Sabit Uç)', values: { scenario: 'fixed', F: 81, mu1: 0.25 } },
      { label: 'Ağır Tel (Serbest Uç)', values: { scenario: 'free', F: 36, mu1: 0.64 } }
    ],
    probe: {
      question: 'Germe kuvveti F = 36 N ve birim uzunluk kütlesi μ = 0.25 kg/m olan gergin bir telde oluşturulan atmanın yayılma sürati kaç m/s dir?',
      options: ['6 m/s', '9 m/s', '12 m/s', '14.4 m/s'],
      correct: 2,
      explanation: 'Germe kuvvetinin birim uzunluk kütlesine oranı 36 / 0.25 = 144 m^2/s^2 olup bu değerin karekökü teldeki atmanın yayılma süratini (12 m/s) verir.'
    },
    onControlChange(state) {
      state.simT = 0;
      state.finished = false;
    },
    init(state) {
      state.simT = 0;
      state.finished = false;
    },
    update(state, dt) {
      const { tCycle } = stringPulse(state);
      state.simT = Math.min(tCycle, state.simT + dt);
      if (state.simT >= tCycle) state.finished = true;
    },
    render2D(lab, state) {
      lab.setView(0, -0.22, 21.8, '', 10.8);
      const ctx = lab.ctx;
      const c = lab.colors;

      const { scenario } = state;
      const { isJunction, v1, v2, rCoef, tCoef, xBnd, evalY } = stringPulse(state);

      lab.drawScienceFrame(-9.75, 3.60, 9.75, -3.9, { deep: true, accent: '#06b6d4', accentBar: true });
      lab.drawLabBench(-3.95, -9.8, 9.8, { thickness: 0.36, ticks: true });

      // Equilibrium dashed axis & calibrated amplitude reference guides
      const pL = lab.toScreen(-9.4, 0);
      const pR = lab.toScreen(9.4, 0);
      const drawMetalPost = (xPx, yTop, wPx, hPx, hatched) => {
        const g = ctx.createLinearGradient(xPx, 0, xPx + wPx, 0);
        if (lab.isDark) {
          g.addColorStop(0, '#334155');
          g.addColorStop(0.35, '#64748b');
          g.addColorStop(0.7, '#334155');
          g.addColorStop(1, '#1e293b');
        } else {
          g.addColorStop(0, '#64748b');
          g.addColorStop(0.35, '#cbd5e1');
          g.addColorStop(0.7, '#94a3b8');
          g.addColorStop(1, '#64748b');
        }
        ctx.fillStyle = g;
        ctx.fillRect(xPx, yTop, wPx, hPx);
        if (hatched) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(xPx, yTop, wPx, hPx);
          ctx.clip();
          ctx.strokeStyle = lab.isDark ? 'rgba(15, 23, 42, 0.34)' : 'rgba(15, 31, 35, 0.22)';
          ctx.lineWidth = 1;
          for (let hy = yTop - wPx; hy < yTop + hPx + wPx; hy += 9) {
            ctx.beginPath();
            ctx.moveTo(xPx, hy);
            ctx.lineTo(xPx + wPx, hy + wPx * 0.75);
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 1.3;
        ctx.strokeRect(xPx, yTop, wPx, hPx);
        // Anchoring steel flange foot
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(xPx - 4, yTop + hPx - 5, wPx + 8, 5);
      };
      ctx.save();
      for (const ay of [-2, -1, 1, 2]) {
        const py = lab.toScreen(0, ay).y;
        ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.11)' : 'rgba(71, 85, 105, 0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pL.x + 2, py);
        ctx.lineTo(pR.x - 2, py);
        ctx.stroke();
      }
      if (isJunction) {
        const pBx = lab.toScreen(xBnd, 0).x;
        const pBTop = lab.toScreen(xBnd, 3.45).y;
        const pBBot = lab.toScreen(xBnd, -3.78).y;
        ctx.strokeStyle = lab.isDark ? 'rgba(251, 191, 36, 0.28)' : 'rgba(217, 119, 6, 0.30)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pBx, pBTop);
        ctx.lineTo(pBx, pBBot);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // Left metallic tension clamp post at x = -9.4
      const pPostTop = lab.toScreen(-9.4, 3.2);
      const pPostBot = lab.toScreen(-9.4, -3.95);
      drawMetalPost(pPostTop.x - 10, pPostTop.y, 12, pPostBot.y - pPostTop.y, false);

      ctx.strokeStyle = lab.isDark ? '#7897a6' : '#656f83';
      ctx.lineWidth = 1.35;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(pL.x, pL.y);
      ctx.lineTo(pR.x, pR.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Smooth taut wire/string pulse along the mathematical centreline (no helical coils).
      const drawTautWireRun = (from, to, color, thick) => {
        const steps = Math.max(120, Math.round((to - from) * 24));
        const wire = clamp(lab.scale * (thick ? 0.195 : 0.088), thick ? 5.2 : 2.6, thick ? 8.6 : 4.2);
        const buildPath = () => {
          ctx.beginPath();
          for (let i = 0; i <= steps; i++) {
            const f = i / steps;
            const x = from + f * (to - from);
            const sp = lab.toScreen(x, evalY(x));
            if (i === 0) ctx.moveTo(sp.x, sp.y);
            else ctx.lineTo(sp.x, sp.y);
          }
        };
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        // Soft translucent amplitude fill between wire and equilibrium axis
        ctx.save();
        buildPath();
        ctx.lineTo(lab.toScreen(to, 0).x, pL.y);
        ctx.lineTo(lab.toScreen(from, 0).x, pL.y);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.globalAlpha = lab.isDark ? 0.14 : 0.12;
        ctx.fill();
        ctx.restore();
        // Subtle contrast backing halo
        buildPath();
        ctx.strokeStyle = lab.isDark ? 'rgba(18, 37, 49, 0.85)' : 'rgba(226, 240, 241, 0.90)';
        ctx.lineWidth = wire + 2.6;
        ctx.stroke();
        // Main taut wire stroke
        buildPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = wire;
        ctx.stroke();
        // Crisp specular highlight for taut metallic/cord look
        buildPath();
        ctx.strokeStyle = lab.isDark ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = Math.max(1, wire * 0.24);
        ctx.stroke();
      };
      drawTautWireRun(-9.4, xBnd, lab.isDark ? '#73e2ec' : '#087f8c', scenario === 'thick2thin');
      lab.drawCircuitTerminal(-9.4, 0, lab.isDark ? '#73e2ec' : '#087f8c');

      if (isJunction) {
        drawTautWireRun(xBnd, 9.4, lab.isDark ? '#ffb473' : '#b65120', scenario === 'thin2thick');

        // Right-hand anchor post at x = 9.4
        const pRTop = lab.toScreen(9.4, 3.2);
        const pRBot = lab.toScreen(9.4, -3.95);
        drawMetalPost(pRTop.x - 2, pRTop.y, 12, pRBot.y - pRTop.y, false);

        // 3D Junction bead O
        lab.drawParticleSphere(xBnd, evalY(xBnd), clamp(7.2 / Math.max(1, lab.scale), 0.14, 0.30), PALETTE.amber, { glow: true });
        lab.queueLabel('Eklem O', xBnd, -2.15, { color: c.text });
      } else {
        // Fixed Wall or Free Ring Rod at x = xBnd
        const pTop = lab.toScreen(xBnd, 3.6);
        const pBot = lab.toScreen(xBnd, -3.95);
        if (scenario === 'fixed') {
          drawMetalPost(pTop.x - 2, pTop.y, 16, pBot.y - pTop.y, true);
        } else {
          // Polished 3-pass vertical chrome guide rod with end bumper stops
          const rodG = ctx.createLinearGradient(pTop.x - 3, 0, pTop.x + 3, 0);
          rodG.addColorStop(0, '#475569');
          rodG.addColorStop(0.38, '#f8fafc');
          rodG.addColorStop(1, '#334155');
          ctx.strokeStyle = rodG;
          ctx.lineWidth = 5.6;
          ctx.beginPath();
          ctx.moveTo(pTop.x, pTop.y);
          ctx.lineTo(pBot.x, pBot.y);
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(pTop.x - 6, pTop.y, 12, 6);
          ctx.fillRect(pBot.x - 6, pBot.y - 6, 12, 6);
        }

        const pEnd = lab.toScreen(xBnd, evalY(xBnd));
        ctx.fillStyle = scenario === 'fixed' ? PALETTE.red : PALETTE.emerald;
        ctx.beginPath();
        ctx.arc(pEnd.x, pEnd.y, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        lab.queueLabel(scenario === 'fixed' ? 'Sabit uç' : 'Serbest uç', xBnd - 1.2, 4.15, { color: c.text });
      }

      const speed = isJunction
        ? `v_1 = ${fmt(v1, 1)} m/s  ·  v_2 = ${fmt(v2, 1)} m/s`
        : `Tel sürati ${fmt(v1, 1)} m/s`;
      const reflection = isJunction
        ? `Yansıma ${fmt(rCoef, 2)}  ·  İletim ${fmt(tCoef, 2)}`
        : (scenario === 'fixed'
          ? 'Sabit uçta yansıma · yansıyan atma baş aşağı'
          : 'Serbest uçta yansıma · yansıyan atma baş yukarı');
      lab.queueLabel(speed, 0, 4.2, { color: c.text, bold: true });
      lab.queueLabel(reflection, 0, -4.75, { color: c.text });
      ctx.restore();
    },
    measure(state) {
      const { v1, rCoef } = stringPulse(state);
      const isFree = state.scenario === 'free';
      return {
        metrics: [
          { label: 'Tel Sürati', value: fmt(v1, 2), unit: 'm/s' },
          { label: 'Yansıma Türü', value: isFree ? 'Serbest Uç' : 'Sabit Uç', unit: '' },
          { label: 'Yansıyan Atma', value: rCoef < 0 ? 'Baş Aşağı' : 'Baş Yukarı', unit: '' },
          { label: 'Yansıma Katsayısı', value: fmt(rCoef, 2), unit: '' },
          { label: 'Germe Kuvveti', value: fmt(state.F, 0), unit: 'N' },
          { label: 'Birim Kütle', value: fmt(state.mu1, 2), unit: 'kg/m' }
        ],
        headers: ['Yansıma Türü', 'F (N)', 'μ (kg/m)', 'v (m/s)', 'r', 'Yansıyan Atma'],
        row: [isFree ? 'Serbest Uçta Yansıma' : 'Sabit Uçta Yansıma', fmt(state.F, 0), fmt(state.mu1, 2), fmt(v1, 2), fmt(rCoef, 2), rCoef < 0 ? 'Baş Aşağı' : 'Baş Yukarı'],
        plot: {
          title: 'Sürat - Kuvvet Grafiği',
          xLabel: 'F (N)',
          yLabel: 'Sürat (m/s)',
          xMin: 0,
          xMax: 100,
          yMin: 0,
          yMax: Math.max(15, Math.sqrt(100 / state.mu1) * 1.1),
          color: PALETTE.cyan,
          curveFn: (ff) => Math.sqrt(Math.max(0, ff) / state.mu1),
          point: { x: state.F, y: v1 }
        }
      };
    }
  },

  /* =========================================================================
   * 12. FİZ.10.4.5 — Su Dalgalarında Yansıma ve Kırılma: Derin-Sığ Ortam
   * ========================================================================= */
  {
    code: 'FİZ.10.4.5',
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    title: 'Su Dalgalarında Yansıma ve Kırılma',
    skill: 'FBAB10 • Tümevarımsal Akıl Yürütme',
    outcome: 'Su dalgalarında düz engelden yansıma ile farklı derinlikler arasında kırılmayı karşılaştırır.',
    context: 'Dalga leğenine düz engel yerleştirerek yansımayı, derinlik farkı oluşturarak kırılmayı inceleyin.',
    steps: [
      'Tahmin Et: Su dalgası derin ortamdan sığ ortama geçtiğinde hızı, dalga boyu ve frekansından hangileri değişir, hangisi sabit kalır?',
      'Gözle: Yansıma ve kırılma düzeneklerinde 1. ve 2. derinlikleri, gelme açısını ve frekansı değiştirerek dalga tepeleri aralığını ve yönünü ölç.',
      'Açıkla: Derinlik değişiminin kırılmaya nasıl yol açtığını ve frekansın neden yalnızca kaynağa bağlı kaldığını açıkla.'
    ],
    misconception: 'Su dalgası sığ ortama geçince frekansı azalır yanılgısı; frekans yalnızca dalga kaynağına bağlıdır ve ortam değişse de sabit kalır, değişen sürat ve dalga boyudur.',
    boundary: 'Lise dalga leğeni sığ su modeli kullanılır: yayılma sürati yalnızca derinliğe bağlıdır (v = √(g·h)). Ortam sabitken frekans değiştiğinde sürat değişmez, dalga boyu λ = v/f ters orantılı değişir. 3B yüzeyin genliği şematiktir.',
    legend: [
      { color: PALETTE.cyan, label: '1. Ortam' },
      { color: PALETTE.emerald, label: '2. Ortam' },
      { color: PALETTE.amber, label: 'Yayılma Yönü' }
    ],
    controls: [
      { id: 'scenario', label: 'Düzenek', type: 'select', default: 'refraction', options: [
        { value: 'refraction', label: 'Derinlik geçişi' }, { value: 'reflection', label: 'Düz engel' }
      ] },
      { id: 'h1', label: '1. Derinlik', min: 0.05, max: 0.50, step: 0.01, default: 0.36, unit: 'm' },
      { id: 'h2', label: '2. Derinlik', min: 0.05, max: 0.50, step: 0.01, default: 0.09, unit: 'm', visibleWhen: state => state.scenario !== 'reflection' },
      { id: 'theta1', label: 'Gelme Açısı', min: 0, max: 70, step: 1, default: 35, unit: '°' },
      { id: 'f', label: 'Kaynak Frekansı', min: 1.0, max: 4.0, step: 0.2, default: 1.0, unit: 'Hz' }
    ],
    presets: [
      { label: 'Düz Engelden Yansıma', values: { scenario: 'reflection', theta1: 35, f: 1.0 } },
      { label: 'Derin → Sığ', values: { scenario: 'refraction', h1: 0.36, h2: 0.09, theta1: 35, f: 1.0 } },
      { label: 'Sığ → Derin', values: { scenario: 'refraction', h1: 0.09, h2: 0.36, theta1: 25, f: 1.0 } },
      { label: 'Tam Yansıma', values: { scenario: 'refraction', h1: 0.05, h2: 0.36, theta1: 55, f: 1.0 } }
    ],
    probe: {
      question: 'Aynı dalga kaynağı çalışmaya devam ederken su dalgaları derin ortamdan sığ ortama geçiyor. Sürat, dalga boyu ve frekans nasıl değişir?',
      options: [
        'Sürat ve dalga boyu artar, frekans değişmez.',
        'Sürat ve dalga boyu azalır, frekans değişmez.',
        'Frekans azalır, sürat ve dalga boyu değişmez.',
        'Sürat azalır, dalga boyu artar, frekans değişmez.'
      ],
      correct: 1,
      explanation: 'Sığ tarafta dalga daha yavaş yayılır ve dalga cepheleri birbirine yaklaşır. Frekansı dalga kaynağı belirlediği için geçiş sırasında frekans değişmez.'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      state.phase += dt * state.f;
    },
    render2D(lab, state) {
      lab.setView(0, -0.25, 22.8);
      const ctx = lab.ctx;
      const c = lab.colors;

      const { v1, v2, lam1, lam2, th1, isTIR, radR: th2, criticalDeg } = waterWaveRefraction(state);
      const barrier = state.scenario === 'reflection';
      const reflected = barrier || isTIR;

      // Top-down Ripple Tank region: x in [-9.6, 9.6], y in [-3.4, 5.2], boundary at x = 0
      const yTop = 5.2;
      const yBot = -3.4;
      const yMid = (yTop + yBot) * 0.5;
      const pTL = lab.toScreen(-9.6, yTop);
      const pMidT = lab.toScreen(0, yTop);
      const pMidB = lab.toScreen(0, yBot);
      const pBR = lab.toScreen(9.6, yBot);

      ctx.save();
      // Anodized aluminum ripple tank outer chassis frame
      ctx.shadowColor = 'rgba(0, 0, 0, 0.30)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = lab.isDark ? '#1e293b' : '#cbd5e1';
      lab._roundRect(ctx, pTL.x - 10, pTL.y - 10, (pBR.x - pTL.x) + 20, (pBR.y - pTL.y) + 20, 10);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Depth-dependent translucent water shading (darker blue = deeper, lighter turquoise/glass = shallower)
      const a1 = 0.14 + state.h1 * 0.56;
      const a2 = 0.14 + state.h2 * 0.56;
      ctx.fillStyle = `rgba(6, 182, 212, ${a1.toFixed(2)})`;
      ctx.fillRect(pTL.x, pTL.y, pMidT.x - pTL.x, pMidB.y - pMidT.y);
      ctx.fillStyle = barrier ? c.gridMinor : `rgba(16, 185, 129, ${a2.toFixed(2)})`;
      ctx.fillRect(pMidT.x, pMidT.y, pBR.x - pMidT.x, pBR.y - pMidT.y);

      // Submerged acrylic glass refraction plate texture on the shallower side
      const shallowLeft = state.h1 < state.h2 - 0.01;
      const shallowRight = state.h2 < state.h1 - 0.01;
      if (!barrier && (shallowLeft || shallowRight)) {
        const sX1 = shallowLeft ? pTL.x : pMidT.x;
        const sX2 = shallowLeft ? pMidT.x : pBR.x;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
        ctx.lineWidth = 1;
        for (let gx = sX1 + 14; gx < sX2; gx += 24) {
          ctx.beginPath(); ctx.moveTo(gx, pTL.y); ctx.lineTo(gx, pBR.y); ctx.stroke();
        }
      }

      // Draw animated parallel wavefronts with exact phase continuity along boundary x = 0!
      // A common magnification keeps the wavefront phase continuous at the interface.
      const worldLamScale = 2.4;
      const drawFronts = (xMin, xMax, angleRad, lamW, color) => {
        ctx.save();
        const c1 = lab.toScreen(xMin, yTop);
        const c2 = lab.toScreen(xMax, yBot);
        ctx.beginPath();
        ctx.rect(c1.x, c1.y, c2.x - c1.x, c2.y - c1.y);
        ctx.clip();

        const kx = Math.cos(angleRad);
        const ky = -Math.sin(angleRad);
        const tx = -ky;
        const ty = kx;
        const step = lamW * worldLamScale;
        const shift = (state.phase % 1) * step;
        const limit = Math.ceil(Math.hypot(9.6, (yTop - yBot) / 2) / step) + 1;

        for (let n = -limit; n <= limit; n++) {
          const d = n * step + shift;
          const cxW = kx * d;
          const cyW = yMid + ky * d;
          const pA = lab.toScreen(cxW - tx * 18, cyW - ty * 18);
          const pB = lab.toScreen(cxW + tx * 18, cyW + ty * 18);
          // Soft luminous water caustic bloom
          ctx.strokeStyle = color;
          ctx.globalAlpha = 0.24;
          ctx.lineWidth = Math.min(6, step * lab.scale * 0.55);
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.lineTo(pB.x, pB.y);
          ctx.stroke();

          ctx.globalAlpha = 0.95;
          ctx.lineWidth = Math.min(2.2, step * lab.scale * 0.24);
          ctx.stroke();

          // Subtle wave-crest direction ticks along propagation vector (kx, ky)
          const tickLen = Math.min(0.28, step * 0.32);
          ctx.lineWidth = 1.5;
          ctx.globalAlpha = 0.72;
          for (const s of [-2.8, 0, 2.8]) {
            const wx = cxW + tx * s;
            const wy = cyW + ty * s;
            if (wx < xMin - 0.5 || wx > xMax + 0.5 || wy < yBot - 0.5 || wy > yTop + 0.5) continue;
            const p0 = lab.toScreen(wx, wy);
            const pTip = lab.toScreen(wx + kx * tickLen, wy + ky * tickLen);
            const pL = lab.toScreen(wx + kx * tickLen * 0.45 - tx * tickLen * 0.35, wy + ky * tickLen * 0.45 - ty * tickLen * 0.35);
            const pR = lab.toScreen(wx + kx * tickLen * 0.45 + tx * tickLen * 0.35, wy + ky * tickLen * 0.45 + ty * tickLen * 0.35);
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(pTip.x, pTip.y);
            ctx.moveTo(pL.x, pL.y);
            ctx.lineTo(pTip.x, pTip.y);
            ctx.lineTo(pR.x, pR.y);
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      };

      drawFronts(-9.6, 0, th1, lam1, PALETTE.cyan);
      if (!reflected) {
        drawFronts(0, 9.6, th2, lam2, PALETTE.emerald);
      } else {
        drawFronts(-9.6, 0, Math.PI - th1, lam1, PALETTE.red);
      }

      // Oscillating plane-wave mechanical dipper bar on upper-left of tank
      const dipOff = Math.sin(state.phase * Math.PI * 2) * 0.14;
      const pDip1 = lab.toScreen(-7.7 + 1.2 * Math.sin(th1) + dipOff * Math.cos(th1),
        yMid + 1.2 * Math.cos(th1) - dipOff * Math.sin(th1));
      const pDip2 = lab.toScreen(-7.7 - 1.2 * Math.sin(th1) + dipOff * Math.cos(th1),
        yMid - 1.2 * Math.cos(th1) - dipOff * Math.sin(th1));
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(pDip1.x, pDip1.y); ctx.lineTo(pDip2.x, pDip2.y); ctx.stroke();

      // Boundary line & Normal line N
      ctx.strokeStyle = barrier ? c.text : (lab.isDark ? '#ffffff' : '#0f172a');
      ctx.lineWidth = barrier ? 5 : 2.6;
      ctx.beginPath(); ctx.moveTo(pMidT.x, pMidT.y); ctx.lineTo(pMidB.x, pMidB.y); ctx.stroke();

      const pNL = lab.toScreen(-9.6, yMid);
      const pNR = lab.toScreen(9.6, yMid);
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(pNL.x, pNL.y); ctx.lineTo(pNR.x, pNR.y); ctx.stroke();
      ctx.setLineDash([]);

      // Inner tank glass border
      ctx.strokeStyle = c.gridMajor;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y);

      // Compact panes keep each label inside its own half of the tank.
      const compactLabels = pBR.x - pTL.x < 340;
      const firstLabel = compactLabels
        ? `1. Ortam · λ₁=${fmt(lam1, 2)} m`
        : `1. Ortam · h₁=${fmt(state.h1, 2)} m · λ₁=${fmt(lam1, 2)} m`;
      const secondLabel = compactLabels
        ? `2. Ortam · λ₂=${fmt(lam2, 2)} m`
        : `2. Ortam · h₂=${fmt(state.h2, 2)} m · λ₂=${fmt(lam2, 2)} m`;
      ctx.fillStyle = c.text;
      const labelFont = compactLabels ? 10 : 11;
      drawRichText(ctx, firstLabel, (pTL.x + pMidT.x) * 0.5, pTL.y + 14, labelFont, '700', 'center');
      drawRichText(ctx, barrier ? 'Düz engel' : isTIR ? 'Tam yansıma' : secondLabel,
        (pMidT.x + pBR.x) * 0.5, pMidT.y + 14, labelFont, '700', 'center');

      if (!barrier) {
        // Bottom Side-View Depth Cross-Section Inset (clearly illustrates WHY shallow side has glass slab!)
        const csTL = lab.toScreen(-9.6, -4.05);
        const csMid = lab.toScreen(0, -4.05);
        const csBR = lab.toScreen(9.6, -5.65);
        const csH = csBR.y - csTL.y;
        ctx.fillStyle = lab.isDark ? '#0f172a' : '#f1f5f9';
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 1.4;
        lab._roundRect(ctx, csTL.x, csTL.y, csBR.x - csTL.x, csH, 6);
        ctx.fill();
        ctx.stroke();

        // Water surface & depth columns in cross-section
        const waterInset = Math.min(6, csH * 0.2);
        const depthScale = Math.max(0, csH - 2 * waterInset) / 0.50;
        const h1Px = state.h1 * depthScale;
        const h2Px = state.h2 * depthScale;
        ctx.fillStyle = 'rgba(6, 182, 212, 0.52)';
        ctx.fillRect(csTL.x + 2, csTL.y + waterInset, (csMid.x - csTL.x) - 2, h1Px);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.52)';
        ctx.fillRect(csMid.x, csTL.y + waterInset, (csBR.x - csMid.x) - 2, h2Px);
        // Submerged glass block beneath shallower water
        ctx.fillStyle = lab.isDark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(100, 116, 139, 0.35)';
        ctx.fillRect(csTL.x + 2, csTL.y + waterInset + h1Px, (csMid.x - csTL.x) - 2, Math.max(0, csH - 2 * waterInset - h1Px));
        ctx.fillRect(csMid.x, csTL.y + waterInset + h2Px, (csBR.x - csMid.x) - 2, Math.max(0, csH - 2 * waterInset - h2Px));

        const depthLabel = (depth, other, index) => {
          const label = depth === other ? 'Eşit' : (depth > other ? 'Derin' : 'Sığ');
          return `${compactLabels ? '' : 'Yan Kesit · '}h${index}=${fmt(depth * 100, 0)} cm · ${label}`;
        };
        ctx.fillStyle = c.text;
        const sectionLabelY = (csBR.y + csTL.y) * 0.5;
        drawRichText(ctx, depthLabel(state.h1, state.h2, '₁'), (csTL.x + csMid.x) * 0.5, sectionLabelY, 10, '700', 'center');
        drawRichText(ctx, depthLabel(state.h2, state.h1, '₂'), (csMid.x + csBR.x) * 0.5, sectionLabelY, 10, '700', 'center');
      }
      ctx.restore();

      // Critical angle cue (θ_c) when wave travels from shallower (h1) to deeper (h2) water
      if (!barrier && state.h1 < state.h2 && criticalDeg !== null && criticalDeg > 2) {
        const thC = deg2rad(criticalDeg);
        const rayC = 3.5;
        const pC0 = lab.toScreen(-rayC * Math.cos(thC), yMid + rayC * Math.sin(thC));
        const pCM = lab.toScreen(0, yMid);
        ctx.save();
        ctx.strokeStyle = PALETTE.violet;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(pC0.x, pC0.y);
        ctx.lineTo(pCM.x, pCM.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        lab.drawAngleArc(0, yMid, 3.25, Math.PI - thC, Math.PI, `θ_c=${fmt(criticalDeg, 0)}°`, PALETTE.violet);
      }

      // Angle arcs for θ₁ and θ₂ (or θ_y) relative to Normal N
      if (state.theta1 > 3) {
        lab.drawAngleArc(0, yMid, 2.0, Math.PI - th1, Math.PI, `θ₁=${state.theta1}°`, PALETTE.amber);
        if (!reflected && th2 > 0.04) {
          lab.drawAngleArc(0, yMid, 2.0, -th2, 0, `θ₂=${fmt(rad2deg(th2), 0)}°`, PALETTE.emerald);
        } else if (reflected) {
          lab.drawAngleArc(0, yMid, 2.0, Math.PI, Math.PI + th1, `θ_y=${state.theta1}°`, PALETTE.red);
        }
      }
      lab.queueLabel('Normal (N)', -8.3, yMid - 0.52, { color: c.textMuted });

      // Propagation ray vectors (v_1 and v_2 / v_y)
      const scale = 4 / (reflected ? v1 : Math.max(v1, v2));
      const incoming = v1 * scale;
      lab.drawVector(-incoming * Math.cos(th1), yMid + incoming * Math.sin(th1),
        incoming * Math.cos(th1), -incoming * Math.sin(th1), { color: PALETTE.amber, label: 'v_1' });
      if (!reflected) {
        const transmitted = v2 * scale;
        lab.drawVector(0, yMid, transmitted * Math.cos(th2), -transmitted * Math.sin(th2), { color: PALETTE.emerald, label: 'v_2' });
      } else {
        lab.drawVector(0, yMid, -incoming * Math.cos(th1), -incoming * Math.sin(th1), { color: PALETTE.red, label: 'v_y' });
      }
    },
    measure(state) {
      const { v1, v2, lam1, lam2, isTIR, thetaRDeg: th2Deg } = waterWaveRefraction(state);
      if (state.scenario === 'reflection') {
        const angle = fmt(state.theta1, 0);
        return {
          metrics: [
            { label: 'Gelme Açısı', value: angle, unit: '°' },
            { label: 'Yansıma Açısı', value: angle, unit: '°' },
            { label: 'Dalga Sürati', value: fmt(v1, 2), unit: 'm/s' },
            { label: 'Dalga Boyu', value: fmt(lam1, 2), unit: 'm' }
          ],
          headers: ['Gelme (°)', 'Yansıma (°)', 'Sürat (m/s)', 'Dalga Boyu (m)'],
          row: [angle, angle, fmt(v1, 2), fmt(lam1, 2)],
          plot: {
            title: 'Düz Engelden Yansıma', xLabel: 'Gelme (°)', yLabel: 'Yansıma (°)',
            xMin: 0, xMax: 75, yMin: 0, yMax: 75, color: PALETTE.red,
            curveFn: deg => deg, point: { x: state.theta1, y: state.theta1 }
          }
        };
      }
      return {
        metrics: [
          { label: '1. Sürat', value: fmt(v1, 2), unit: 'm/s' },
          { label: '2. Ortamdaki sürat', value: isTIR ? '—' : fmt(v2, 2), unit: isTIR ? '' : 'm/s' },
          { label: '1. Dalga Boyu', value: fmt(lam1, 2), unit: 'm' },
          { label: '2. Ortamdaki dalga boyu', value: isTIR ? '—' : fmt(lam2, 2), unit: isTIR ? '' : 'm' },
          { label: 'Gelme Açısı', value: fmt(state.theta1, 0), unit: '°' },
          { label: 'Kırılma Açısı', value: isTIR ? 'Tam Yansıma' : fmt(th2Deg, 1), unit: isTIR ? '' : '°' }
        ],
        headers: ['h_1 (m)', 'h_2 (m)', 'v_1 (m/s)', 'v_2 (m/s)', 'θ_1 (°)', 'θ_2 (°)'],
        row: [fmt(state.h1, 2), fmt(state.h2, 2), fmt(v1, 2), isTIR ? '—' : fmt(v2, 2), fmt(state.theta1, 0), isTIR ? 'Tam Yansıma' : fmt(th2Deg, 1)],
        plot: {
          title: 'Kırılma Açısı Grafiği',
          xLabel: 'θ_1 (°)',
          yLabel: 'θ₂ (°)',
          xMin: 0,
          xMax: 75,
          yMin: 0,
          yMax: 90,
          color: PALETTE.emerald,
          curveFn: (deg) => {
            const s = (v2 / v1) * Math.sin(deg2rad(deg));
            return s > 1 + 1e-12 ? NaN : rad2deg(Math.asin(Math.min(1, s)));
          },
          point: isTIR ? null : { x: state.theta1, y: th2Deg }
        }
      };
    }
  },

  /* =========================================================================
   * 13. FİZ.10.4.7 — Deprem Modeli: Fay Hattı, P ve S Dalgaları, Sismograf
   * ========================================================================= */
  {
    code: 'FİZ.10.4.7',
    grade: 10,
    theme: 'Dalgalar',
    mode: '2d',
    title: 'Deprem Dalgaları ve Sismograf',
    skill: 'FBAB8 • Sismik Dalga Yayılımı ve Merkez Üssü Tayini',
    outcome: 'Deprem odağından (hiposantr) yayılan boyuna P ve enine S dalgalarının sürat farkını kullanarak sismograf kaydındaki Δt süresinden deprem uzaklığını hesaplar.',
    context: 'Bir fay hattında meydana gelen kırılma sonrası hızlı P dalgası ile yıkıcı S dalgasının sismoloji istasyonuna varış zaman farkından odak uzaklığını belirlemek.',
    steps: [
      'Tahmin Et: Deprem istasyonuna P ve S dalgaları aynı anda mı ulaşır? Merkez üssünden uzaklaştıkça aralarındaki süre farkı nasıl değişir?',
      'Gözle: Merkez uzaklığı, odak derinliği, P ve S hızlarını değiştirerek sismograftaki varış zamanlarını ve Δt farkını kaydet.',
      'Açıkla: P–S varış süresi farkının deprem merkez üssüne uzaklığı hesaplamada nasıl kullanıldığını odak ve merkez üssü farkıyla açıkla.'
    ],
    misconception: 'Deprem dalgaları yalnızca yer yüzeyinden (merkez üssünden) yayılır yanılgısı; deprem dalgaları yer altındaki odak noktasından (hiposantr) küresel olarak yayılır, merkez üssü odağın yüzeydeki izdüşümüdür.',
    boundary: 'Yer kabuğu homojen kabul edilir; P ve S dalga hızları derinliğe bağlı sabit alınmıştır.',
    legend: [
      { color: PALETTE.cyan, label: 'P Dalgası (Boyuna)' },
      { color: PALETTE.red, label: 'S Dalgası (Enine)' },
      { color: PALETTE.amber, label: 'Odak ve Merkez Üssü' }
    ],
    controls: [
      { id: 'dist', label: 'Merkez Uzaklığı', min: 20, max: 180, step: 5, default: 90, unit: 'km' },
      { id: 'depth', label: 'Odak Derinliği', min: 5, max: 40, step: 5, default: 15, unit: 'km' },
      { id: 'vP', label: 'P Dalgası Hızı', min: 5.5, max: 8.0, step: 0.1, default: 6.5, unit: 'km/s' },
      { id: 'vS', label: 'S Dalgası Hızı', min: 3.0, max: 4.5, step: 0.1, default: 3.6, unit: 'km/s' }
    ],
    presets: [
      { label: 'Orta Mesafe', values: { dist: 90, depth: 15, vP: 6.5, vS: 3.6 } },
      { label: 'Yakın İstasyon', values: { dist: 30, depth: 10, vP: 6.5, vS: 3.6 } },
      { label: 'Uzak İstasyon', values: { dist: 160, depth: 20, vP: 7.0, vS: 3.8 } }
    ],
    probe: {
      question: 'P dalgası hızı v_P = 6 km/s ve S dalgası hızı v_S = 3 km/s olan bir bölgede sismograf, P ve S dalgaları arasında Δt = 15 s gecikme ölçerse odak uzaklığı R kaç km dir?',
      options: ['45 km', '60 km', '90 km', '135 km'],
      correct: 2,
      explanation: 'Her 6 km mesafeyi P dalgası 1 saniyede, S dalgası ise 2 saniyede alır; yani her 6 km uzaklık için 1 s gecikme oluşur. 15 s gecikme ölçüldüğüne göre odak uzaklığı 15 · 6 = 90 km bulunur.'
    },
    onControlChange(state) {
      state.simT = 0;
      state.finished = false;
    },
    init(state) {
      state.simT = 0;
      state.finished = false;
    },
    update(state, dt) {
      const { tS } = seismicTravel(state);
      const speedMul = 4.2; // 1 real second = 4.2 seismic seconds
      const tEnd = Math.max(tS + 14, 30);
      state.simT = Math.min(tEnd, state.simT + dt * speedMul);
      if (state.simT >= tEnd) state.finished = true;
    },
    render2D(lab, state) {
      lab.setView(0, -0.30, 21.9, '', 11.8);
      const ctx = lab.ctx;
      const c = lab.colors;

      const { tP, tS, dtPS } = seismicTravel(state);
      const t = state.simT;

      // Top Crust Cross-Section: surface y = 4.0, bottom y = -0.8
      // X mapping: 0 km at x = -7.6, 180 km at x = 8.4 -> scale = 16 / 180 world/km
      const kmScale = 16 / 180;
      const surfY = 3.8;
      const epiX = -7.6;
      const hypoX = epiX;
      const hypoY = surfY - state.depth * kmScale;
      const staX = epiX + state.dist * kmScale;

      const pCrustTL = lab.toScreen(-9.6, surfY);
      const pCrustBR = lab.toScreen(9.6, -0.6);

      ctx.save();
      const crustW = pCrustBR.x - pCrustTL.x;
      const crustH = pCrustBR.y - pCrustTL.y;
      const crustGrad = ctx.createLinearGradient(0, pCrustTL.y, 0, pCrustBR.y);
      crustGrad.addColorStop(0, '#c9b48e');
      crustGrad.addColorStop(0.20, '#bba17e');
      crustGrad.addColorStop(1, '#715950');
      ctx.fillStyle = crustGrad;
      ctx.fillRect(pCrustTL.x, pCrustTL.y, crustW, crustH);

      // Layer boundaries are a cross-section illustration; wave fronts use the model's fixed speeds.
      for (const [index, frac] of [0.28, 0.52, 0.76].entries()) {
        const baseY = pCrustTL.y + frac * crustH;
        ctx.beginPath();
        ctx.moveTo(pCrustTL.x, pCrustBR.y);
        ctx.lineTo(pCrustTL.x, baseY);
        for (let i = 1; i <= 35; i++) {
          const u = i / 35;
          const ridge = Math.sin(u * 20 + index) * Math.sin(u * Math.PI) * crustH * 0.049;
          ctx.lineTo(pCrustTL.x + crustW * u, baseY + ridge);
        }
        ctx.lineTo(pCrustBR.x, pCrustBR.y);
        ctx.closePath();
        ctx.fillStyle = ['rgba(133,87,69,.25)', 'rgba(89,67,65,.27)', 'rgba(57,53,59,.25)'][index];
        ctx.fill();
      }

      // Clip expanding seismic waves to crust
      ctx.save();
      ctx.beginPath();
      ctx.rect(pCrustTL.x, pCrustTL.y, pCrustBR.x - pCrustTL.x, pCrustBR.y - pCrustTL.y);
      ctx.clip();

      const pHypo = lab.toScreen(hypoX, hypoY);
      const pxPerKm = lab.scale * kmScale;
      const rP = state.vP * t * pxPerKm;
      const rS = state.vS * t * pxPerKm;

      // P-wave leading front + trailing compression rings
      ctx.strokeStyle = PALETTE.cyan;
      ctx.globalAlpha = 0.26;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(pHypo.x, pHypo.y, rP, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      for (const off of [16, 32]) {
        if (rP - off > 8) {
          ctx.globalAlpha = 0.42 - off * 0.008;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(pHypo.x, pHypo.y, rP - off, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // S-wave leading front + trailing shear rings
      ctx.strokeStyle = PALETTE.red;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(pHypo.x, pHypo.y, rS, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 3.0;
      ctx.stroke();
      if (rS > 16) {
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(pHypo.x, pHypo.y, rS - 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      // Subtle P-wave radial compression ticks & S-wave transverse shear wavelets along advancing fronts
      if (rP > 24) {
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.72)';
        ctx.lineWidth = 1.5;
        for (let k = -2; k <= 3; k++) {
          const a = k * 0.24 - 0.08;
          ctx.beginPath();
          ctx.moveTo(pHypo.x + Math.cos(a) * (rP - 7), pHypo.y + Math.sin(a) * (rP - 7));
          ctx.lineTo(pHypo.x + Math.cos(a) * (rP + 7), pHypo.y + Math.sin(a) * (rP + 7));
          ctx.stroke();
        }
      }
      if (rS > 24) {
        ctx.strokeStyle = 'rgba(252, 165, 165, 0.78)';
        ctx.lineWidth = 1.5;
        for (let k = -2; k <= 2; k++) {
          const a = k * 0.28;
          const bx = pHypo.x + Math.cos(a) * rS;
          const by = pHypo.y + Math.sin(a) * rS;
          const tx = -Math.sin(a) * 6;
          const ty = Math.cos(a) * 6;
          ctx.beginPath();
          ctx.moveTo(bx - tx, by - ty);
          ctx.lineTo(bx + tx, by + ty);
          ctx.stroke();
        }
      }

      // Deterministic geological rock speckle & depth scale ticks along right wall of crust block
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      for (let g = 0; g < 36; g++) {
        const gx = pCrustTL.x + ((g * 83 + 17) % Math.max(12, Math.round(crustW - 12))) + 6;
        const gy = pCrustTL.y + ((g * 47 + 11) % Math.max(12, Math.round(crustH - 12))) + 6;
        ctx.fillRect(gx, gy, g % 3 === 0 ? 4 : 2.5, 1.8);
      }
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
      ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
      ctx.font = '600 8.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      for (const km of [15, 30, 45]) {
        const dy = pCrustTL.y + km * pxPerKm;
        if (dy < pCrustBR.y - 6) {
          ctx.beginPath(); ctx.moveTo(pCrustBR.x, dy); ctx.lineTo(pCrustBR.x - 6, dy); ctx.stroke();
          ctx.fillText(`-${km} km`, pCrustBR.x - 9, dy + 3);
        }
      }

      // Fault rupture plane with opposing tectonic slip-sense micro-arrows
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.36)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(pHypo.x - 24, pHypo.y - 32);
      ctx.lineTo(pHypo.x + 24, pHypo.y + 32);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 2.1;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(pHypo.x - 24, pHypo.y - 32);
      ctx.lineTo(pHypo.x + 24, pHypo.y + 32);
      ctx.stroke();
      ctx.setLineDash([]);
      // Opposing slip arrows alongside fault plane
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(pHypo.x + 12, pHypo.y - 10); ctx.lineTo(pHypo.x + 20, pHypo.y + 1);
      ctx.moveTo(pHypo.x - 12, pHypo.y + 10); ctx.lineTo(pHypo.x - 20, pHypo.y - 1);
      ctx.stroke();
      ctx.restore();

      // Layered topsoil turf band + distance scale ruler strip
      const turfGrad = ctx.createLinearGradient(0, pCrustTL.y - 3, 0, pCrustTL.y + 5);
      turfGrad.addColorStop(0, '#34d399');
      turfGrad.addColorStop(1, '#065f46');
      ctx.fillStyle = turfGrad;
      ctx.fillRect(pCrustTL.x, pCrustTL.y - 2, crustW, 6.5);
      ctx.strokeStyle = lab.isDark ? 'rgba(148,163,184,0.35)' : 'rgba(51,65,85,0.35)';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(pCrustTL.x, pCrustTL.y, crustW, crustH);

      // Glowing Hypocenter starburst & Epicenter beacon ring
      const pEpi = lab.toScreen(epiX, surfY);
      const hGlow = ctx.createRadialGradient(pHypo.x, pHypo.y, 1, pHypo.x, pHypo.y, 12);
      hGlow.addColorStop(0, 'rgba(245, 158, 11, 0.48)');
      hGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = hGlow;
      ctx.beginPath(); ctx.arc(pHypo.x, pHypo.y, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = lab.isDark ? 'rgba(251, 191, 36, 0.65)' : 'rgba(180, 83, 9, 0.62)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(pHypo.x, pHypo.y, 6.5, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = lab.isDark ? 'rgba(251, 191, 36, 0.34)' : 'rgba(180, 83, 9, 0.32)';
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(pHypo.x, pHypo.y, 10.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(pHypo.x, pHypo.y, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(pEpi.x, pEpi.y, 4.5, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#805124';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(pEpi.x, pEpi.y);
      ctx.lineTo(pHypo.x, pHypo.y);
      ctx.stroke();
      ctx.setLineDash([]);
      lab.queueLabel('Odak', hypoX + 1.7, hypoY - 0.34, { color: lab.isDark ? '#ffd38b' : '#784522' });
      lab.queueLabel('Merkez üssü', epiX + 0.65, surfY + 0.89, { color: c.text });

      // Seismic Station building at (staX, surfY)
      const pSta = lab.toScreen(staX, surfY);
      const stationW = clamp(lab.scale * 1.45, 18, 40);
      const stationH = stationW * 0.65;
      const stationX = pSta.x + 3.5 * seismicSignalAt(t, tP, tS);
      ctx.fillStyle = '#32445a';
      ctx.fillRect(stationX - stationW / 2, pSta.y - stationH, stationW, stationH);
      ctx.fillStyle = '#5a7b8c';
      ctx.beginPath();
      ctx.moveTo(stationX - stationW * 0.57, pSta.y - stationH);
      ctx.lineTo(stationX, pSta.y - stationH * 1.58);
      ctx.lineTo(stationX + stationW * 0.57, pSta.y - stationH);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = t >= tP ? '#5eead4' : '#d2e3ea';
      ctx.fillRect(stationX - stationW * 0.30, pSta.y - stationH * 0.68, stationW * 0.29, stationH * 0.33);
      lab.queueLabel(`İstasyon · ${state.dist} km`, staX, surfY + 1.55, { color: c.text });

      // Bottom Seismogram Panel: y in [-5.3, -1.2]
      const sTL = lab.toScreen(-9.4, -1.2);
      const sBR = lab.toScreen(9.4, -5.3);
      const panelW = sBR.x - sTL.x;
      const panelH = sBR.y - sTL.y;
      const inset = clamp(panelW * 0.042, 9, 27);
      const sy = sTL.y + clamp(panelH * 0.25, 15, 30);
      const sx = sTL.x + inset;
      const sw = panelW - 2 * inset;
      const sh = sBR.y - sy - clamp(panelH * 0.13, 8, 18);
      const tWin = Math.max(tS + 14, 30);

      // Telemetry dome antenna mounted on station roof
      ctx.strokeStyle = lab.isDark ? '#cbd5e1' : '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(stationX + stationW * 0.25, pSta.y - stationH * 1.25);
      ctx.lineTo(stationX + stationW * 0.25, pSta.y - stationH * 1.85);
      ctx.stroke();
      ctx.fillStyle = t >= tS ? '#ef4444' : t >= tP ? '#22d3ee' : '#94a3b8';
      ctx.beginPath();
      ctx.arc(stationX + stationW * 0.25, pSta.y - stationH * 1.88, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Recessed anodized seismograph drum-recorder frame with graduated time grid
      const drumGrad = ctx.createLinearGradient(0, sTL.y, 0, sBR.y);
      drumGrad.addColorStop(0, '#0d2630');
      drumGrad.addColorStop(0.5, '#091b23');
      drumGrad.addColorStop(1, '#06131a');
      ctx.fillStyle = drumGrad;
      ctx.strokeStyle = '#4f7a87';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(sTL.x, sTL.y, sBR.x - sTL.x, sBR.y - sTL.y, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.lineWidth = 0.85;
      const tStep = tWin > 50 ? 10 : 5;
      for (let gt = tStep; gt < tWin; gt += tStep) {
        const gx = sx + (gt / tWin) * sw;
        ctx.beginPath(); ctx.moveTo(gx, sy); ctx.lineTo(gx, sy + sh); ctx.stroke();
      }
      for (const fy of [0.22, 0.78]) {
        ctx.beginPath(); ctx.moveTo(sx, sy + sh * fy); ctx.lineTo(sx + sw, sy + sh * fy); ctx.stroke();
      }

      ctx.fillStyle = '#e3f1f2';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText('Sismograf kaydı', sx, (sTL.y + sy) / 2, sw * 0.53);
      ctx.textAlign = 'right';
      ctx.fillText(`Δt ${fmt(dtPS, 1)} s`, sx + sw, (sTL.y + sy) / 2, sw * 0.43);
      ctx.textAlign = 'left';

      const midY = sy + sh * 0.5;
      const mapTX = (tt) => sx + (tt / tWin) * sw;

      // Baseline
      ctx.strokeStyle = '#73949d';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx, midY);
      ctx.lineTo(sx + sw, midY);
      ctx.stroke();

      // Seismogram trace up to current t
      ctx.strokeStyle = PALETTE.emerald;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      const samples = 240;
      for (let i = 0; i <= samples; i++) {
        const tt = (Math.min(t, tWin) * i) / samples;
        const amp = seismicSignalAt(tt, tP, tS);
        const px = mapTX(tt);
        const py = midY - amp * (sh * 0.42);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Live oscillating seismograph stylus arm & glowing ink nib tracking current t
      const tCur = Math.min(t, tWin);
      const curX = mapTX(tCur);
      const curY = midY - seismicSignalAt(tCur, tP, tS) * (sh * 0.42);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(curX + 26, midY);
      ctx.lineTo(curX, curY);
      ctx.stroke();
      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.arc(curX, curY, 4.2, 0, Math.PI * 2);
      ctx.fill();
      // Suspended brass inertial pendulum bob stabilizing the stylus pivot
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(curX + 26, sy + 2);
      ctx.lineTo(curX + 26, midY - 6);
      ctx.stroke();
      lab.drawParticleSphere(curX + 26, midY, 5.5, '#d97706', { screenCoords: true, ringColor: '#fef3c7', ringWidth: 1.1 });

      // P and S arrival vertical markers
      const xP = mapTX(tP);
      const xS = mapTX(tS);
      ctx.strokeStyle = PALETTE.cyan;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(xP, sy);
      ctx.lineTo(xP, sy + sh);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.red;
      ctx.beginPath();
      ctx.moveTo(xS, sy);
      ctx.lineTo(xS, sy + sh);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#82e8f2';
      drawRichText(ctx, 'P', xP, sy + 5, 10, '800', 'center');
      ctx.fillStyle = '#ff9e97';
      drawRichText(ctx, 'S', xS, sy + 5, 10, '800', 'center');
      ctx.restore();
    },
    measure(state) {
      const { R, tP, tS, dtPS } = seismicTravel(state);
      const slope = 1 / state.vS - 1 / state.vP;
      return {
        metrics: [
          { label: 'Odak Uzaklığı', value: fmt(R, 1), unit: 'km' },
          { label: 'P Varış Süresi', value: fmt(tP, 2), unit: 's' },
          { label: 'S Varış Süresi', value: fmt(tS, 2), unit: 's' },
          { label: 'Zaman Farkı', value: fmt(dtPS, 2), unit: 's' },
          { label: 'P Dalgası Hızı', value: fmt(state.vP, 1), unit: 'km/s' },
          { label: 'S Dalgası Hızı', value: fmt(state.vS, 1), unit: 'km/s' }
        ],
        headers: ['d (km)', 'h (km)', 'R (km)', 't_P (s)', 't_S (s)', 'Δt (s)'],
        row: [fmt(state.dist, 0), fmt(state.depth, 0), fmt(R, 1), fmt(tP, 2), fmt(tS, 2), fmt(dtPS, 2)],
        plot: {
          title: 'Gecikme - Uzaklık Grafiği',
          xLabel: 'R (km)',
          yLabel: 'Gecikme (s)',
          xMin: 0,
          xMax: 200,
          yMin: 0,
          yMax: Math.max(25, 200 * slope * 1.15),
          color: PALETTE.amber,
          curveFn: (rr) => rr * slope,
          point: { x: R, y: dtPS }
        }
      };
    }
  }
];
