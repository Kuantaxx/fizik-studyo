import * as studioArt from '../studio_illustration.js';
import { waveProfile } from '../../core/math.js';
/**
 * TYMM 10. Sınıf Fizik — Ek Resmi MEB TYMM Simülasyonları (13 Modül)
 * FİZ.10.1.3, FİZ.11.1.2, FİZ.10.2.2, FİZ.10.2.3, FİZ.10.2.5,
 * FİZ.10.3.2, FİZ.10.3.4, FİZ.10.3.6, FİZ.10.3.7,
 * FİZ.10.4.3, FİZ.10.4.4, FİZ.10.4.5, FİZ.10.4.7
 */
import { CONST, clamp, deg2rad, rad2deg, fmt, sci, waterWaveRefraction, craneLift, seismicTravel, seismicSignalAt, stringPulse, constantAcceleration } from '../../core/math.js';
import { SURFACE_AMPLITUDE, surfaceWaveParticle } from './wave_media.js';
import { PALETTE, drawRichText, drawRichCtxText } from '../../core/canvas2d.js';
import { getStageLayout, drawStageHeader } from '../grade9/g9_visual_kit.js';
import { drawSimSprite } from '../realistic_sprites.js';
import { drawMetalRect, drawWoodBox, drawGlassSlab, drawDigitalMeter, drawBrassPin, drawStatusLED, drawContactShadow, rgbaFromHex } from '../enrichment_helpers.js';

const _rcdHumanAssets = {
  normal: { src: 'assets/rcd_human.png', img: null, loaded: false, failed: false },
  shock: { src: 'assets/rcd_human_shock.png', img: null, loaded: false, failed: false }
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
  // Pass 1: subtle drop shadow
  trace(1.6);
  ctx.strokeStyle = lab.isDark ? 'rgba(2, 6, 23, 0.48)' : 'rgba(15, 23, 42, 0.18)';
  ctx.lineWidth = width + 1.6;
  ctx.stroke();
  // Pass 2: main insulated jacket
  trace(0);
  ctx.strokeStyle = color || lab.colors.metal;
  ctx.lineWidth = width;
  ctx.stroke();
  // Pass 3: thin top-left specular highlight filament
  trace(-0.45);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
  ctx.lineWidth = Math.max(0.7, width * 0.28);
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
        // Outer soft glow halo
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.24;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, radius * 2.0, 0, Math.PI * 2);
        ctx.fill();
        // Saturated bead body
        ctx.globalAlpha = 0.96;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, radius, 0, Math.PI * 2);
        ctx.fill();
        // Micro bright specular core dot
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(sp.x - radius * 0.28, sp.y - radius * 0.28, Math.max(0.9, radius * 0.34), 0, Math.PI * 2);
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

  const compactBV = h < 60;
  ctx.fillStyle = '#451a03';
  drawRichText(ctx, '+', cx, topY + 6 + (h - 12) * 0.17, compactBV ? 9.5 : 11, '800', 'center');
  ctx.fillStyle = '#93c5fd';
  drawRichText(ctx, '−', cx, botY - (compactBV ? 9.5 : 14), compactBV ? 9.5 : 11, '800', 'center');

  if (label) {
    ctx.fillStyle = '#f8fafc';
    drawRichText(ctx, label, cx, topY + h * (compactBV ? 0.52 : 0.56), compactBV ? 7.8 : 9.5, '700', 'center');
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
    plate(-27, 16, 54, 4, 'rgba(2, 6, 23, 0.24)', 2);
    const wG = ctx.createLinearGradient(-27, -9, -4, 13);
    wG.addColorStop(0, '#7dd3fc');
    wG.addColorStop(1, '#0284c7');
    plate(-27, -9, 23, 22, wG);
    line([[-25, -5], [-21, -7], [-17, -5], [-13, -7], [-9, -5]], '#e0f2fe', 1.5);
    const damG = ctx.createLinearGradient(-9, -17, 13, 15);
    damG.addColorStop(0, lab.isDark ? '#cbd5e1' : '#64748b');
    damG.addColorStop(1, darkSteel);
    ctx.fillStyle = damG;
    ctx.beginPath();
    ctx.moveTo(-9, -17); ctx.lineTo(0, -17); ctx.lineTo(13, 15); ctx.lineTo(-9, 15); ctx.closePath();
    ctx.fill();
    line([[-3, -5], [13, -5], [21, 4], [27, 4]], '#eff8fa', 4);
    line([[13, 4], [20, 10], [26, 10]], '#38bdf8', 2);
    plate(-27, 14, 54, 4, darkSteel);
  } else if (kind === 'wind' || kind === 'turbine') {
    const wind = kind === 'wind';
    const y = wind ? -4 : -2;
    plate(-18, 18, 36, 3.5, 'rgba(2, 6, 23, 0.22)', 2);
    plate(-18, 16, 36, 4, darkSteel);
    if (wind) {
      line([[0, 16], [0, y]], steel, 4);
      line([[-27, -9], [-21, -9], [-17, -11]], '#5ab1c7', 1.6);
      line([[-29, 2], [-23, 2], [-19, 0]], '#5ab1c7', 1.6);
    } else {
      plate(-24, -14, 45, 29, darkSteel, 7);
      const tG = ctx.createLinearGradient(-19, -11, -19, 12);
      tG.addColorStop(0, lab.isDark ? '#9fb8c4' : '#647f8c');
      tG.addColorStop(1, darkSteel);
      plate(-19, -11, 39, 23, tG, 6);
      plate(-16, -10, 33, 1.4, 'rgba(255,255,255,0.28)', 1);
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
    disk(-1, -1, 1.2, 'rgba(255,255,255,0.55)');
    ctx.restore();
  } else if (kind === 'solar') {
    const sg = ctx.createRadialGradient(0, 0, 6, 0, 0, 26);
    sg.addColorStop(0, 'rgba(251, 191, 36, 0.50)');
    sg.addColorStop(1, 'rgba(251, 191, 36, 0)');
    disk(0, 0, 26, sg);
    const coreG = ctx.createRadialGradient(-3, -3, 2, 0, 0, 11);
    coreG.addColorStop(0, '#fef08a');
    coreG.addColorStop(1, '#d97706');
    disk(0, 0, 11, coreG);
    ctx.save();
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      line([[0, -15], [0, -22]], '#d97706', 2.5);
    }
    ctx.restore();
  } else if (kind === 'panel') {
    plate(-20, 16.5, 38, 3.2, 'rgba(2, 6, 23, 0.22)', 2);
    line([[-15, 9], [-18, 17], [16, 17], [12, 10]], steel, 3);
    ctx.save();
    ctx.transform(1, 0, -0.26, 1, 0, 0);
    plate(-25, -13, 50, 27, darkSteel);
    const pvG = ctx.createLinearGradient(-23, -11, 23, 12);
    pvG.addColorStop(0, '#0ea5e9');
    pvG.addColorStop(0.45, '#0369a1');
    pvG.addColorStop(1, '#1e3a8a');
    plate(-23, -11, 46, 23, pvG);
    plate(-22, -10, 44, 4, 'rgba(255,255,255,0.18)', 1);
    for (const x of [-12, 0, 12]) line([[x, -10], [x, 11]], '#83bddc', 1);
    line([[-22, 0], [22, 0]], '#83bddc', 1);
    ctx.restore();
  } else if (kind === 'heater') {
    plate(-23, 17.5, 46, 3.5, 'rgba(2, 6, 23, 0.22)', 2);
    plate(-23, -12, 46, 27, darkSteel, 5);
    plate(-19, -8, 38, 19, '#172b38', 4);
    const hg = ctx.createRadialGradient(0, 1, 3, 0, 1, 20);
    hg.addColorStop(0, 'rgba(251, 146, 60, 0.34)');
    hg.addColorStop(1, 'rgba(251, 146, 60, 0)');
    disk(0, 1, 20, hg);
    line([[-16, 2], [-11, -5], [-7, 6], [-2, -5], [3, 6], [8, -5], [13, 6], [17, 0]], '#fb923c', 3.0);
    line([[-16, 2], [-11, -5], [-7, 6], [-2, -5], [3, 6], [8, -5], [13, 6], [17, 0]], '#fef08a', 1.1);
    plate(-19, 15, 8, 4, steel);
    plate(11, 15, 8, 4, steel);
  } else {
    const bg = ctx.createRadialGradient(0, -4, 3, 0, -4, 22);
    bg.addColorStop(0, kind === 'led' ? 'rgba(52, 211, 153, 0.42)' : 'rgba(251, 191, 36, 0.45)');
    bg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    disk(0, -4, 22, bg);
    const bulbG = ctx.createRadialGradient(-3.5, -7.5, 2, 0, -4, 12);
    bulbG.addColorStop(0, '#fefce8');
    bulbG.addColorStop(1, kind === 'led' ? '#10b981' : '#f59e0b');
    disk(0, -4, 11.5, bulbG);
    disk(-4, -8, 3, '#ffffff');
    line([[-4, 2], [-3, -4], [3, -4], [4, 2]], '#67784a', 1.4);
    plate(-7, 5, 14, 11, darkSteel);
    for (let y = 7; y < 15; y += 3) line([[-6, y], [6, y]], '#92a8b4', 1);
    plate(-4, 15, 8, 3, steel);
  }
  ctx.restore();
}

function drawInstrumentCase(lab, x, y, width, height, radius = 8) {
  const { ctx } = lab;
  ctx.save();
  // Subtle elevation drop shadow
  ctx.fillStyle = lab.isDark ? 'rgba(2, 6, 23, 0.36)' : 'rgba(15, 23, 42, 0.08)';
  ctx.beginPath();
  ctx.roundRect(x, y + 2.5, width, height, radius);
  ctx.fill();

  const paint = ctx.createLinearGradient(0, y, 0, y + height);
  paint.addColorStop(0, lab.isDark ? '#203743' : '#ffffff');
  paint.addColorStop(1, lab.isDark ? '#112029' : '#e5eff0');
  ctx.fillStyle = paint;
  ctx.strokeStyle = lab.isDark ? 'rgba(100, 140, 160, 0.42)' : '#9db6bd';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
  ctx.stroke();

  // Top hairline specular glint
  if (width > radius * 2.4) {
    ctx.strokeStyle = lab.isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x + radius, y + 1.1);
    ctx.lineTo(x + width - radius, y + 1.1);
    ctx.stroke();
  }
  ctx.restore();
}

export const GRADE10_EXTRA_TYMM = [
  /* =========================================================================
   * 1. FİZ.10.1.3 — Sabit İvmeli Hareket Grafikleri (x-t, v-t, a-t Eşzamanlı)
   * ========================================================================= */
  {
    code: 'FİZ.10.1.3',
    photogateX: s => constantAcceleration(s).x,
    grade: 10,
    theme: 'Kuvvet ve Hareket',
    mode: '2d',
    title: 'Yatay Doğrultuda Sabit İvmeli Hareket Grafikleri',
    skill: 'FBAB8 • Çoklu Grafik Temsili ve Alan–Eğim İlişkisi',
    outcome: 'Sabit ivmeli hareket eden cismin konum-zaman, hız-zaman ve ivme-zaman grafiklerini eşzamanlı olarak çizer; eğim ve alan ilişkilerini yorumlar.',
    context: 'Bir laboratuvar aracının doğrusal pistteki hareketini x-t, v-t ve a-t grafikleri üzerinde anlık teğet eğimi ve taralı alanlarla eşzamanlı incelemek.',
    steps: [
      'Tahmin Et: İlk hız (v₀) ve sabit ivme (a) değerlerini ayarlayarak aracın pist üzerindeki hareketini başlatın.',
      'Gözle: Aynı an için konum grafiğindeki teğetin eğimini ve hız grafiğinde okuduğun değeri kaydet.',
      'Açıkla: Hız grafiğinin altındaki işaretli alanı yer değiştirme ölçümünle karşılaştır. Hangi ilişkiyi önerirsin?',
      'Açıkla: Negatif ivme seçerek yavaşlama ve yön değiştirme anında v-t grafiğinin zaman eksenini kestiği noktayı inceleyin.'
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
      question: 'İlk hızı v₀ = 4 m/s ve sabit ivmesi a = 2 m/s² olan bir aracın 0-6 s aralığında v-t grafiği altında kalan alan (yer değiştirme Δx) kaç metredir?',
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
      lab.drawStudioBay({ mode: 'mechanics' });

      const t = state.simT;
      const T = state.tMax;
      const { v0, a } = state;
      const { x: xNow, v: vNow, min, max, positionAt, velocityAt } = constantAcceleration(state);
      const xPad = Math.max(10, (max - min) * 0.15);
      const trMin = min - xPad;
      const trMax = max + xPad;
      const mapTrackX = value => -9.2 + (value - trMin) * 18.4 / (trMax - trMin);

      // A linear encoder bed supplies the position shared by all three traces.
      lab.drawLabBench(deck, -9.8, 9.8, { thickness: 0.52, material: 'steel' });
      const plate = lab.toScreen(-9.7, deck - 0.21);
      const plateEnd = lab.toScreen(9.7, deck - 0.21);
      ctx.save();
      ctx.fillStyle = '#122b32';
      ctx.fillRect(plate.x, plate.y, plateEnd.x - plate.x, 4);
      ctx.fillStyle = '#62cdbc';
      for (let x = plate.x + 3; x < plateEnd.x - 2; x += 6) ctx.fillRect(x, plate.y + 1, 1, 2);
      ctx.restore();
      // Anodized end-stop bumpers & background optical photogate stanchions
      ctx.save();
      for (const side of [-1, 1]) {
        const bp = lab.toScreen(side * 9.55, deck);
        const bGrad = ctx.createLinearGradient(bp.x - 5, bp.y - 16, bp.x + 5, bp.y);
        bGrad.addColorStop(0, lab.isDark ? '#64748b' : '#94a3b8');
        bGrad.addColorStop(1, lab.isDark ? '#1e293b' : '#334155');
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.roundRect(bp.x - 5, bp.y - 15, 10, 15, [2, 2, 0, 0]);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(bp.x - side * 5 - (side > 0 ? 2 : 0), bp.y - 12, 2.5, 9);
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(bp.x, bp.y - 4, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const gx of [-6.0, 0, 6.0]) {
        const gp = lab.toScreen(gx, deck);
        const pgG = ctx.createLinearGradient(gp.x - 3.5, 0, gp.x + 3.5, 0);
        pgG.addColorStop(0, lab.isDark ? '#64748b' : '#94a3b8');
        pgG.addColorStop(0.5, lab.isDark ? '#334155' : '#475569');
        pgG.addColorStop(1, lab.isDark ? '#0f172a' : '#334155');
        ctx.fillStyle = pgG;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.roundRect(gp.x - 3.5, gp.y - 21, 7, 21, [2.5, 2.5, 0, 0]);
        ctx.fill();
        ctx.stroke();
        ctx.save();
        ctx.fillStyle = '#22d3ee';
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 7;
        ctx.beginPath();
        ctx.arc(gp.x, gp.y - 17, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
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

      const pTrackCar = lab.toScreen(cartX, deck);
      const carDir = Math.abs(vNow) > 0.05 ? vNow : (v0 || 1);
      const trackCarDrawn = drawSimSprite(ctx, 'ev_car', pTrackCar.x, pTrackCar.y + 1, clamp(2.45 * lab.scale * 1.25, 70, 145), {
        maxH: clamp(0.96 * lab.scale * 1.45, 28, 62),
        anchorY: 'bottom',
        flipX: carDir < 0,
        shadow: true,
        shadowBlur: 7,
        shadowOffsetY: 2
      });
      if (!trackCarDrawn) {
        lab.drawCart(cartX, deck, 2.45, 0.96, {
          style: 'road',
          color: PALETTE.cyan,
          travel: cartX - mapTrackX(0),
          facing: carDir
        });
      }

      // Origin marker on track (high-contrast studio datum badge)
      const x0Screen = lab.toScreen(mapTrackX(0), deck);
      ctx.save();
      ctx.strokeStyle = lab.isDark ? 'rgba(56, 189, 248, 0.72)' : c.axis;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x0Screen.x, x0Screen.y - 34);
      ctx.lineTo(x0Screen.x, x0Screen.y + 11);
      ctx.stroke();
      ctx.setLineDash([]);
      // Fiducial datum diamond at deck surface
      ctx.fillStyle = lab.isDark ? '#38bdf8' : '#0284c7';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0Screen.x, x0Screen.y - 4);
      ctx.lineTo(x0Screen.x + 4, x0Screen.y);
      ctx.lineTo(x0Screen.x, x0Screen.y + 4);
      ctx.lineTo(x0Screen.x - 4, x0Screen.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Frosted high-contrast x = 0 badge below rail groove
      const bx0 = x0Screen.x - 21;
      const by0 = x0Screen.y + 11.5;
      ctx.fillStyle = lab.isDark ? 'rgba(2, 6, 23, 0.45)' : 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.roundRect(bx0, by0 + 1.5, 42, 17, 5);
      ctx.fill();
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.96)';
      ctx.strokeStyle = lab.isDark ? 'rgba(56, 189, 248, 0.55)' : 'rgba(15, 23, 42, 0.28)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(bx0, by0, 42, 17, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = lab.isDark ? '#f8fafc' : '#0f172a';
      drawRichText(ctx, 'x = 0', x0Screen.x, by0 + 8.5, 9.8, '700', 'center');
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
        ctx.fillStyle = lab.isDark ? (color === PALETTE.blue ? '#60a5fa' : color) : c.text;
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
      lab.registerScrubHandle(
        'graph_v0',
        0,
        stacked ? 5.45 - 6.65 : -2,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.v0;
          state.v0 = clamp(Math.round(base - dyPx / 10), -10, 14);
          state.simT = 0;
          state.finished = false;
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.emerald, axis: 'y', hint: '↕ İlk hız v₀', getValue: () => state.v0 }
      );
      lab.registerScrubHandle(
        'graph_a',
        stacked ? 0 : 6.6,
        stacked ? 5.45 - 2 * 6.65 : -2,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.a;
          state.a = clamp(Math.round((base - dyPx / 18) * 2) / 2, -5, 6);
          state.simT = 0;
          state.finished = false;
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.orange, axis: 'y', hint: '↕ İvme a', getValue: () => state.a }
      );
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
        headers: ['t (s)', 't_max (s)', 'v₀ (m/s)', 'a (m/s²)', 'v (m/s)', 'x (m)', 'x(t_max) (m)', 'Δv (m/s)'],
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
    title: 'Yer Çekimi İvmesi Ölçümü',
    skill: 'FBAB8 • Kütleden Bağımsızlık ve Doğrusallaştırma (h - t²)',
    outcome: 'Serbest düşen bir cismin fotokapılardan geçiş verilerini kullanarak yer çekimi ivmesini belirler.',
    context: 'Bir deney kulesindeki dört fotokapıdan konum ve zaman ölçümleri alarak düşüş hareketini modelle.',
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
      { label: 'Varsayılan', values: { H: 45, mass: 2.0, g: 10.0 } },
      { label: 'Dünya Gerçek', values: { H: 45, mass: 5.0, g: 9.81 } },
      { label: 'Ay Yüzeyi', values: { H: 40, mass: 2.0, g: 1.62 } }
    ],
    probe: {
      question: 'Serbest düşme deneyinde çizilen h - t² doğrusallaştırma grafiğinin eğimi 5,0 m/s² ölçüldüğüne göre ortamın yer çekimi ivmesi g kaç m/s² dir?',
      options: ['2,50 m/s²', '5,00 m/s²', '10,0 m/s²', '20,0 m/s²'],
      correct: 2,
      explanation: 'Serbest düşmede ilk 1 saniyede alınan yol (t² = 1 s² için h = 5,0 m) yer çekimi ivmesinin yarısına eşittir; dolayısıyla doğrunun eğiminin iki katı ortamın yer çekimi ivmesini (2 · 5,0 = 10,0 m/s²) verir.'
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

      // Subtle vertical chamber backdrop reflecting environment gravity (Earth / Mars / Moon)
      const chTL = lab.toScreen(towerX - 2.35, yBot + (stacked ? 10.45 : 10.85));
      const chBR = lab.toScreen(towerX + 1.45, yBot);
      const envTint = g < 2.5
        ? (lab.isDark ? ['rgba(148,163,184,0.10)', 'rgba(15,23,42,0.03)'] : ['rgba(100,116,139,0.12)', 'rgba(241,245,249,0.18)'])
        : g < 5.0
          ? (lab.isDark ? ['rgba(234,88,12,0.12)', 'rgba(15,23,42,0.03)'] : ['rgba(234,88,12,0.10)', 'rgba(255,247,237,0.18)'])
          : (lab.isDark ? ['rgba(56,189,248,0.09)', 'rgba(15,23,42,0.02)'] : ['rgba(14,165,233,0.08)', 'rgba(240,249,255,0.20)']);
      ctx.save();
      const chGrad = ctx.createLinearGradient(0, chTL.y, 0, chBR.y);
      chGrad.addColorStop(0, envTint[0]);
      chGrad.addColorStop(1, envTint[1]);
      ctx.fillStyle = chGrad;
      ctx.beginPath();
      ctx.roundRect(chTL.x, chTL.y, chBR.x - chTL.x, chBR.y - chTL.y, [8, 8, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? 'rgba(148,163,184,0.18)' : 'rgba(100,116,139,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Specular vertical highlight streak inside drop column
      const tubeL = lab.toScreen(towerX - 0.92, yTop);
      const tubeR = lab.toScreen(towerX + 0.92, yBot);
      const specGrad = ctx.createLinearGradient(tubeL.x, 0, tubeR.x, 0);
      specGrad.addColorStop(0, 'rgba(255,255,255,0.09)');
      specGrad.addColorStop(0.22, 'rgba(255,255,255,0.02)');
      specGrad.addColorStop(0.85, 'rgba(148,163,184,0.02)');
      specGrad.addColorStop(1, 'rgba(255,255,255,0.06)');
      ctx.fillStyle = specGrad;
      ctx.fillRect(tubeL.x, tubeL.y, tubeR.x - tubeL.x, tubeR.y - tubeL.y);

      // Compact environment tag inside top-left of drop chamber
      const envName = g < 2.5 ? 'AY' : (g < 5.0 ? 'MARS' : 'DÜNYA');
      ctx.fillStyle = lab.isDark ? 'rgba(15,23,42,0.78)' : 'rgba(255,255,255,0.88)';
      ctx.strokeStyle = lab.isDark ? 'rgba(148,163,184,0.32)' : 'rgba(100,116,139,0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(chTL.x + 8, chTL.y + 7, 108, 18, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.textMuted;
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${envName} · ${fmt(g, 2)} m/s²`, chTL.x + 14, chTL.y + 16);

      // Vertical plumb drop guide axis
      const axisTop = lab.toScreen(towerX, yTop);
      const axisBot = lab.toScreen(towerX, yBot);
      ctx.strokeStyle = lab.isDark ? 'rgba(148,163,184,0.22)' : 'rgba(71,85,105,0.22)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(axisTop.x, axisTop.y);
      ctx.lineTo(axisBot.x, axisBot.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Alt darbe emici kauçuk iniş pedi + üst/alt optik zamanlama sensör modülleri + taban kaidesi
      const pPadTL = lab.toScreen(towerX - 0.72, yBot + 0.34);
      const pPadBR = lab.toScreen(towerX + 0.72, yBot);
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(pPadTL.x, pPadTL.y, pPadBR.x - pPadTL.x, pPadBR.y - pPadTL.y, [3, 3, 0, 0]);
      ctx.fill();
      ctx.stroke();
      for (const yGate of [yBot + 0.55, yTop - 0.45]) {
        const pg = lab.toScreen(towerX + 0.86, yGate);
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.roundRect(pg.x - 5, pg.y - 6, 12, 12, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath(); ctx.arc(pg.x, pg.y, 2.0, 0, Math.PI * 2); ctx.fill();
      }
      // Read head clamps sit on a single anodized metrology column.
      const pTop = lab.toScreen(towerX - 1.85, yTop);
      const pBot = lab.toScreen(towerX - 1.15, yBot);
      const tw = pBot.x - pTop.x;
      const th = pBot.y - pTop.y;
      const column = ctx.createLinearGradient(pTop.x, 0, pBot.x, 0);
      column.addColorStop(0, '#264247');
      column.addColorStop(0.30, '#60828a');
      column.addColorStop(0.52, '#1c353b');
      column.addColorStop(1, '#24474e');
      ctx.fillStyle = column;
      ctx.fillRect(pTop.x, pTop.y, tw, th);
      for (const [index, fraction] of [0.75, 0.5, 0.25, 0].entries()) {
        const gate = lab.toScreen(towerX, mapDropY(H * (1 - fraction)));
        const passed = hDrop >= H * (1 - fraction) && tEff > 0;
        ctx.fillStyle = '#1b333b';
        ctx.fillRect(pTop.x - 2, gate.y - 4, gate.x - pTop.x - 6, 8);
        ctx.fillStyle = passed ? '#80dec9' : '#d0aa74';
        ctx.fillRect(pTop.x + 2, gate.y - 1, gate.x - pTop.x - 10, 2);
        if (tw > 9) {
          ctx.font = '600 8px "JetBrains Mono", monospace';
          ctx.fillText(String(index + 1), pTop.x + 2, gate.y - 6);
        }
      }

      // Left vertical height scale ticks from release point (0 m) down to H
      ctx.strokeStyle = lab.isDark ? 'rgba(148,163,184,0.62)' : 'rgba(51,65,85,0.65)';
      ctx.fillStyle = c.textMuted;
      ctx.font = '600 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let ti = 0; ti <= 8; ti++) {
        const frac = ti / 8;
        const tp = lab.toScreen(towerX - 1.85, mapDropY(frac * H));
        const major = ti % 2 === 0;
        ctx.lineWidth = major ? 1.3 : 0.8;
        ctx.beginPath();
        ctx.moveTo(tp.x - (major ? 6 : 3.5), tp.y);
        ctx.lineTo(tp.x, tp.y);
        ctx.stroke();
        if (major) ctx.fillText(`${fmt(frac * H, 0)}`, tp.x - 8, tp.y);
      }

      // Bolted tower base flange + brass anchor bolts + diagonal gusset
      const flGrad = ctx.createLinearGradient(0, pBot.y - 11, 0, pBot.y);
      flGrad.addColorStop(0, '#64748b');
      flGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = flGrad;
      ctx.beginPath();
      ctx.roundRect(pTop.x - 10, pBot.y - 10, tw + 20, 10, [3, 3, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(pTop.x - 5, pBot.y - 11.5, 2.2, 0, Math.PI * 2);
      ctx.arc(pBot.x + 5, pBot.y - 11.5, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Cushioned impact landing pad & brass rim beneath drop lane
      const padW = 46;
      const padGrad = ctx.createLinearGradient(axisBot.x - padW * 0.5, 0, axisBot.x + padW * 0.5, 0);
      padGrad.addColorStop(0, '#1e293b');
      padGrad.addColorStop(0.5, '#475569');
      padGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = padGrad;
      ctx.beginPath();
      ctx.roundRect(axisBot.x - padW * 0.5, axisBot.y - 6, padW, 6, [3, 3, 0, 0]);
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(axisBot.x - padW * 0.36, axisBot.y - 7.5, padW * 0.72, 2);
      // Dynamic ground contact shadow directly tied to falling height
      const prog = clamp(hDrop / Math.max(1e-4, H), 0, 1);
      ctx.fillStyle = `rgba(0,0,0,${0.12 + prog * 0.44})`;
      ctx.beginPath();
      ctx.ellipse(axisBot.x, axisBot.y - 6.5, 6 + prog * 11, 1.8 + prog * 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
      if (prog >= 0.995) {
        ctx.strokeStyle = 'rgba(16,185,129,0.58)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(axisBot.x, axisBot.y - 6, 17, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      }

      // Brass tower cap, gusseted cantilever release arm & copper solenoid head
      const pRel = lab.toScreen(towerX, yTop + 0.28);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(pTop.x - 2, pTop.y - 4, tw + 4, 4);
      ctx.strokeStyle = c.metalLight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pBot.x, pTop.y + 14);
      ctx.lineTo((pBot.x + pRel.x) * 0.58, pRel.y + 3);
      ctx.stroke();
      const armGrad = ctx.createLinearGradient(0, pRel.y - 4, 0, pRel.y + 4);
      armGrad.addColorStop(0, '#cbd5e1');
      armGrad.addColorStop(1, '#334155');
      ctx.fillStyle = armGrad;
      ctx.beginPath();
      ctx.roundRect(pTop.x - 1, pRel.y - 3.5, pRel.x - pTop.x + 12, 7, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Copper coil head
      const coilGrad = ctx.createLinearGradient(pRel.x - 10, 0, pRel.x + 10, 0);
      coilGrad.addColorStop(0, '#92400e');
      coilGrad.addColorStop(0.5, '#f59e0b');
      coilGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = coilGrad;
      ctx.beginPath();
      ctx.roundRect(pRel.x - 10, pRel.y - 6, 20, 12, 3);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();
      const relCol = state.simT < 0.04 ? PALETTE.red : PALETTE.emerald;
      ctx.save();
      ctx.shadowColor = relCol;
      ctx.shadowBlur = 7;
      ctx.fillStyle = relCol;
      ctx.beginPath();
      ctx.arc(pRel.x, pRel.y, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Equal-time stroboscopic ghost spheres illustrating uniform acceleration spacing
      const ballRadPx = 8.5 + Math.sqrt(state.mass) * 1.8;
      for (let si = 1; si <= 6; si++) {
        const ts = (si / 7) * tFall;
        if (ts >= tEff - 0.04) break;
        const ys = mapDropY(0.5 * g * ts * ts);
        const sp = lab.toScreen(towerX, ys);
        const alpha = 0.14 + (si / 6) * 0.24;
        ctx.fillStyle = lab.isDark ? `rgba(96,165,250,${alpha})` : `rgba(37,99,235,${alpha})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, ballRadPx * 0.62, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = lab.isDark ? `rgba(147,197,253,${alpha + 0.14})` : `rgba(30,64,175,${alpha + 0.14})`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      // 4 Photogates at 0.25H, 0.50H, 0.75H, 1.00H with laser bloom & machined emitter/detector collars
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
        ctx.save();
        ctx.shadowColor = gCol;
        ctx.shadowBlur = gate.passed ? 10 : 6;
        ctx.strokeStyle = gCol;
        ctx.globalAlpha = gate.passed ? 0.34 : 0.22;
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(pL.x + 3, pL.y);
        ctx.lineTo(pR.x - 3, pR.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.lineWidth = gate.passed ? 2.4 : 1.6;
        ctx.setLineDash(gate.passed ? [] : [5, 4]);
        ctx.beginPath();
        ctx.moveTo(pL.x + 3, pL.y);
        ctx.lineTo(pR.x - 3, pR.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Clamp collar gripping rail + machined emitter & receiver blocks
        ctx.fillStyle = '#334155';
        ctx.fillRect(pL.x - 10, pL.y - 7.5, 12, 15);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(pL.x + 2, pL.y - 3, 3.5, 6);
        ctx.strokeStyle = c.metalLight;
        ctx.lineWidth = 1.1;
        ctx.strokeRect(pL.x - 10, pL.y - 7.5, 12, 15);

        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(pR.x - 2, pR.y - 7, 14, 14, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#d97706';
        ctx.fillRect(pR.x - 4.5, pR.y - 3, 3, 6);

        ctx.fillStyle = gCol;
        ctx.beginPath();
        ctx.arc(pR.x + 5, pR.y, 2.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pR.x + 4.3, pR.y - 0.8, 0.95, 0, Math.PI * 2);
        ctx.fill();

        const txt = gate.passed
          ? `F_${gate.idx}: ${fmt(gate.hd, 1)} m | t=${fmt(gate.tg, 2)} s`
          : `F_${gate.idx}: ${fmt(gate.hd, 1)} m`;
        ctx.font = '600 10px "Inter", system-ui, sans-serif';
        const pillW = ctx.measureText(txt.replace(/_/g, '')).width + 13;
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(255, 255, 255, 0.95)';
        ctx.strokeStyle = gate.passed ? 'rgba(16,185,129,0.52)' : (lab.isDark ? 'rgba(148,163,184,0.28)' : 'rgba(100,116,139,0.28)');
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(pR.x + 15, pR.y - 8, pillW, 16, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = gCol;
        ctx.beginPath();
        ctx.roundRect(pR.x + 15, pR.y - 8, 3, 16, [4, 0, 0, 4]);
        ctx.fill();
        ctx.fillStyle = gate.passed ? (lab.isDark ? '#6ee7b7' : '#064e3b') : (lab.isDark ? '#e2e8f0' : '#0f172a');
        drawRichText(ctx, txt, pR.x + 22, pR.y, 10, '600', 'left');
      }

      ctx.restore();
      const ballY = mapDropY(hDrop);
      lab.drawMechanicsBody(towerX, ballY, 0, { minPx: ballRadPx });

      // Vectors on ball
      if (vNow > 0.3 && state.simT < tFall) {
        lab.drawVector(towerX - 0.5, ballY, 0, -clamp(vNow * 0.08, 0.5, 2.2), { color: PALETTE.emerald, label: 'v' });
      }
      lab.drawVector(towerX + 0.5, ballY, 0, -clamp(g * 0.14, 0.4, 1.8), { color: PALETTE.orange, label: 'g' });

      // Right side: h - t^2 Linearization Plotter with gridlines, slope triangle & live tracking marker
      const pTL = lab.toScreen(stacked ? -5.6 : 1.6, stacked ? -1.3 : 5.2);
      const pBR = lab.toScreen(stacked ? 5.6 : 9.8, stacked ? -10.5 : -5.2);
      const caseW = pBR.x - pTL.x;
      const caseH = pBR.y - pTL.y;
      const gw = Math.max(40, caseW - 60);
      const padTop = Math.min(36, caseH * 0.24);
      const gx = pTL.x + 40, gy = pTL.y + padTop, gh = Math.max(24, pBR.y - gy - 46);
      const t2Max = (2 * H) / g;

      ctx.save();
      drawInstrumentCase(lab, pTL.x, pTL.y, caseW, caseH);
      ctx.fillStyle = c.text;
      drawRichText(ctx, 'Düşme Mesafesi – Zaman²', (pTL.x + pBR.x) * 0.5, pTL.y + 15, 12, '700', 'center');

      // Recessed inner plot screen
      const scrGrad = ctx.createLinearGradient(0, gy, 0, gy + gh);
      scrGrad.addColorStop(0, lab.isDark ? 'rgba(2, 6, 23, 0.72)' : 'rgba(241, 245, 249, 0.90)');
      scrGrad.addColorStop(1, lab.isDark ? 'rgba(15, 23, 42, 0.62)' : 'rgba(255, 255, 255, 0.96)');
      ctx.fillStyle = scrGrad;
      ctx.beginPath();
      ctx.roundRect(gx, gy, gw, gh, 4);
      ctx.fill();

      // Subtle quartile gridlines & numeric axis ticks
      ctx.font = '600 8.5px "JetBrains Mono", monospace';
      for (let gi = 1; gi <= 4; gi++) {
        const f = gi / 4;
        const yLine = gy + gh - f * gh;
        const xLine = gx + f * gw;
        ctx.strokeStyle = lab.isDark ? 'rgba(148,163,184,0.16)' : 'rgba(100,116,139,0.20)';
        ctx.lineWidth = 0.9;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(gx, yLine); ctx.lineTo(gx + gw, yLine);
        ctx.moveTo(xLine, gy); ctx.lineTo(xLine, gy + gh);
        ctx.stroke();
        ctx.setLineDash([]);
        if (gi === 2 || gi === 4) {
          ctx.fillStyle = c.textMuted;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(fmt(f * H, 0), gx - 5, yLine);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(fmt(f * t2Max, 1), xLine, gy + gh + 4);
        }
      }

      // Shaded rise/run slope triangle (0.25 -> 0.75) highlighting m = Δh / Δt² = g / 2
      const sx1 = gx + 0.25 * gw, sy1 = gy + 0.75 * gh;
      const sx2 = gx + 0.75 * gw, sy2 = gy + 0.25 * gh;
      ctx.fillStyle = lab.isDark ? 'rgba(56,189,248,0.12)' : 'rgba(14,165,233,0.11)';
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? 'rgba(103,232,249,0.45)' : 'rgba(20,123,154,0.45)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 2]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (gw > 95 && gh > 70) {
        ctx.fillStyle = lab.isDark ? '#7dd3fc' : '#0369a1';
        drawRichText(ctx, 'Δt²', (sx1 + sx2) * 0.5, sy1 + 8, 9, '600', 'center');
        drawRichText(ctx, 'Δh', sx2 + 12, (sy1 + sy2) * 0.5, 9, '600', 'left');
      }

      // Axes
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx, gy + gh);
      ctx.lineTo(gx + gw, gy + gh);
      ctx.stroke();

      ctx.fillStyle = c.textMuted;
      drawRichText(ctx, 'h (m)', gx + 4, gy + 8, 9.5, '600', 'left');
      drawRichText(ctx, 't² (s²)', gx + gw, gy + gh + 16, 9.5, '600', 'right');

      // Fit line h = (g/2) t^2 with soft bloom
      const fitCol = lab.isDark ? '#67e8f9' : '#0e7490';
      ctx.save();
      ctx.shadowColor = fitCol;
      ctx.shadowBlur = lab.isDark ? 8 : 3;
      ctx.strokeStyle = fitCol;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(gx, gy + gh);
      ctx.lineTo(gx + gw, gy);
      ctx.stroke();
      ctx.restore();

      // Measured photogate points with subtle dashed projection ticks
      for (const gate of gates) {
        if (!gate.passed) continue;
        const sx = gx + ((gate.tg * gate.tg) / Math.max(1e-4, t2Max)) * gw;
        const sy = gy + gh - (gate.hd / H) * gh;
        ctx.strokeStyle = 'rgba(16,185,129,0.42)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(gx, sy); ctx.lineTo(sx, sy);
        ctx.lineTo(sx, gy + gh);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = PALETTE.emerald;
        ctx.beginPath();
        ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Live falling-body tracking cursor along fit line
      const curU = clamp((tEff * tEff) / Math.max(1e-4, t2Max), 0, 1);
      const curX = gx + curU * gw;
      const curY = gy + gh - curU * gh;
      ctx.fillStyle = lab.isDark ? 'rgba(56,189,248,0.28)' : 'rgba(14,116,144,0.22)';
      ctx.beginPath();
      ctx.arc(curX, curY, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(curX, curY, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Slope callout pill
      const pillCX = (pTL.x + pBR.x) * 0.5;
      ctx.fillStyle = lab.isDark ? 'rgba(15,23,42,0.84)' : 'rgba(224,242,254,0.88)';
      ctx.strokeStyle = lab.isDark ? 'rgba(103,232,249,0.34)' : 'rgba(14,116,144,0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pillCX - Math.min(118, caseW * 0.44), pBR.y - 26, Math.min(236, caseW * 0.88), 19, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.text;
      drawRichText(ctx, `Eğim: ${fmt(g / 2, 2)} m/s²  ·  g = ${fmt(g, 2)} m/s²`, pillCX, pBR.y - 16.5, 10.5, '700', 'center');
      ctx.restore();

      const dropSpan = stacked ? 10.05 : 10.4;
      lab.registerHandle(
        'tower_height',
        towerX,
        yTop,
        (_wx, wy) => {
          state.H = clamp(Math.round((((wy - yBot) / dropSpan) * 80) / 5) * 5, 20, 80);
          state.simT = 0;
          state.finished = false;
          state.syncUI?.();
        },
        { radius: 18, color: PALETTE.cyan, hint: 'Kule yüksekliği H' }
      );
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
    title: 'İş ve Güç',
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
      { label: 'Standart', values: { m: 500, h: 20, P: 10000 } },
      { label: 'Yüksek Güç', values: { m: 500, h: 20, P: 20000 } },
      { label: 'Ağır Yük', values: { m: 1500, h: 30, P: 30000 } }
    ],
    probe: {
      question: '10 kW gücündeki bir kule vinç, 500 kg kütleli bir yükü sabit hızla (g = 10 m/s²) 20 m yüksekliğe kaç saniyede çıkarır?',
      options: ['5 s', '10 s', '20 s', '25 s'],
      correct: 1,
      explanation: 'Yük W = mgh = 500 × 10 × 20 = 100 kJ potansiyel enerji kazanır. Motor saniyede 10 kJ iş yaptığından kaldırma süresi 100 / 10 = 10 s olur.'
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
      lab.drawStudioBay({ mode: 'mechanics' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const { G, Wtot, yNow, Wnow } = craneLift(state);

      const groundY = -5.2;
      const jibY = 4.6;
      const loadX = 1.6;
      const mapH = (hm) => groundY + 0.9 + (hm / 40) * (jibY - groundY - 2.3);

      lab.drawGround(groundY, -10, 10);
      // Reinforced crane anchor plinth with ballast blocks & drop-zone pallet pad
      ctx.save();
      const plL = lab.toScreen(-6.85, groundY);
      const plR = lab.toScreen(-3.95, groundY);
      const plW = Math.max(36, plR.x - plL.x);
      const plG = ctx.createLinearGradient(0, plL.y - 12, 0, plL.y);
      plG.addColorStop(0, lab.isDark ? '#64748b' : '#94a3b8');
      plG.addColorStop(1, lab.isDark ? '#1e293b' : '#475569');
      ctx.fillStyle = plG;
      ctx.beginPath();
      ctx.roundRect(plL.x, plL.y - 11, plW, 11, [3, 3, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? 'rgba(203, 213, 225, 0.45)' : 'rgba(30, 41, 59, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
      for (let bi = 0; bi < 6; bi++) {
        const bx = plL.x + 5 + ((plW - 10) * bi) / 5;
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(bx, plL.y - 8, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      const ldL = lab.toScreen(loadX - 1.25, groundY);
      const ldR = lab.toScreen(loadX + 1.25, groundY);
      const ldW = Math.max(32, ldR.x - ldL.x);
      ctx.fillStyle = lab.isDark ? '#334155' : '#64748b';
      ctx.beginPath();
      ctx.roundRect(ldL.x, ldL.y - 7, ldW, 7, [2, 2, 0, 0]);
      ctx.fill();
      for (let si = 0; si < 5; si++) {
        ctx.fillStyle = si % 2 === 0 ? '#f59e0b' : '#0f172a';
        ctx.fillRect(ldL.x + 2 + ((ldW - 4) * si) / 5, ldL.y - 3, (ldW - 4) / 5, 2.5);
      }
      ctx.restore();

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

      // Stepped reinforced-concrete crane footing pad, steel baseplate & anchor bolts
      const pFootC = lab.toScreen(mastX, groundY);
      const mastSpan = Math.abs(pM2.x - pM1.x);
      const padGrad = ctx.createLinearGradient(0, pFootC.y - 12, 0, pFootC.y + 4);
      padGrad.addColorStop(0, lab.isDark ? '#64748b' : '#94a3b8');
      padGrad.addColorStop(1, lab.isDark ? '#1e293b' : '#475569');
      ctx.fillStyle = padGrad;
      ctx.strokeStyle = lab.isDark ? '#94a3b8' : '#334155';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(pFootC.x - mastSpan * 0.92, pFootC.y - 9, mastSpan * 1.84, 11, [3, 3, 1, 1]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#eab308';
      for (const fx of [-0.72, -0.32, 0.32, 0.72]) {
        ctx.beginPath();
        ctx.arc(pFootC.x + mastSpan * fx, pFootC.y - 4.5, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      // Corner gusset brace fins tying mast legs into footing
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(pM1.x, pM1.y - 9); ctx.lineTo(pM1.x - 10, pM1.y - 9); ctx.lineTo(pM1.x, pM1.y - 24);
      ctx.moveTo(pM2.x, pM2.y - 9); ctx.lineTo(pM2.x + 10, pM2.y - 9); ctx.lineTo(pM2.x, pM2.y - 24);
      ctx.closePath();
      ctx.fill();

      // Horizontal ring collars across mast lattice bays & slewing turntable bearing beneath jib
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.4;
      for (let i = 1; i < 8; i++) {
        const yRing = groundY + (i / 8) * (jibY + 1.4 - groundY);
        const rL = lab.toScreen(mastX - 0.55, yRing);
        const rR = lab.toScreen(mastX + 0.55, yRing);
        ctx.beginPath();
        ctx.moveTo(rL.x, rL.y); ctx.lineTo(rR.x, rR.y);
        ctx.stroke();
      }
      const pSlew = lab.toScreen(mastX, jibY - 0.14);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(pSlew.x - mastSpan * 0.62, pSlew.y - 4, mastSpan * 1.24, 8, 2);
      ctx.fill();
      ctx.stroke();

      // Horizontal Jib Warren Lattice Truss & Counterweight
      const pJibL = lab.toScreen(-8.6, jibY);
      const pJibR = lab.toScreen(4.6, jibY);
      const pJibTopL = lab.toScreen(-8.35, jibY + 0.44);
      const pJibTopR = lab.toScreen(4.35, jibY + 0.44);
      const pApex = lab.toScreen(mastX, jibY + 1.6);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(pJibTopL.x, pJibTopL.y);
      ctx.lineTo(pJibTopR.x, pJibTopR.y);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const jibSegs = 14;
      for (let ji = 0; ji < jibSegs; ji++) {
        const jibSpanX = (pJibR.x - 4) - (pJibL.x + 4);
        const bx0 = (pJibL.x + 4) + jibSpanX * (ji / jibSegs);
        const bx1 = (pJibL.x + 4) + jibSpanX * ((ji + 1) / jibSegs);
        const txM = (bx0 + bx1) * 0.5;
        ctx.moveTo(bx0, pJibL.y);
        ctx.lineTo(txM, pJibTopL.y);
        ctx.lineTo(bx1, pJibL.y);
      }
      ctx.stroke();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(pJibL.x, pJibL.y);
      ctx.lineTo(pJibR.x, pJibR.y);
      ctx.stroke();
      // Jib tip steel pulley sheave & cathead aviation warning beacon
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(pJibR.x - 2, pJibR.y + 2, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(pApex.x, pApex.y - 3, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.beginPath(); ctx.arc(pApex.x, pApex.y - 3, 7.5, 0, Math.PI * 2); ctx.fill();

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
      // Stacked ballast slab division seams & yellow safety stripe bar
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.58)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pCW.x - 6, pCW.y - 12); ctx.lineTo(pCW.x - 6, pCW.y + 12);
      ctx.moveTo(pCW.x + 6, pCW.y - 12); ctx.lineTo(pCW.x + 6, pCW.y + 12);
      ctx.stroke();
      ctx.fillStyle = '#eab308';
      ctx.fillRect(pCW.x - 17.5, pCW.y + 6.5, 35, 4.5);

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

      // Trolley, cable (drawn behind pulley & flush with load top edge), pulley, and realistic cargo load
      const loadY = mapH(yNow);
      lab.drawCord(loadX, jibY - 0.15, loadX, loadY + 0.56, c.metal);
      lab.drawPulley(loadX, jibY - 0.15, 0.32, yNow * 2.4);
      const pLoad = lab.toScreen(loadX, loadY);
      const cargoDrawn = drawSimSprite(ctx, 'cargo_container', pLoad.x, pLoad.y - 2, clamp(2.25 * lab.scale, 68, 148), {
        maxH: clamp(1.32 * lab.scale, 40, 86),
        shadow: true,
        shadowBlur: 8,
        shadowOffsetY: 3
      });
      if (!cargoDrawn) {
        lab.drawBlock(loadX, loadY, 1.7, 1.2, { color: PALETTE.blue, label: `${state.m} kg` });
      } else {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(pLoad.x - 30, pLoad.y - 9, 60, 18, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 10.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${state.m} kg`, pLoad.x, pLoad.y + 0.5);
        ctx.restore();
      }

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
      const darkG = lab.isDark;
      ctx.fillStyle = darkG ? '#102f38' : 'rgba(255, 255, 255, 0.95)';
      ctx.strokeStyle = darkG ? '#577985' : '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(top.x, top.y, gaugeW, gaugeH, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = darkG ? '#395967' : '#e2e8f0';
      ctx.beginPath();
      ctx.roundRect(centerX - barW / 2, barTop, barW, barH, 4);
      ctx.fill();
      ctx.fillStyle = darkG ? '#ffc66d' : '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(centerX - barW / 2, barTop + barH * (1 - progress), barW, Math.max(2, barH * progress), 4);
      ctx.fill();
      ctx.fillStyle = darkG ? '#e3f0f1' : '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '650 11px system-ui, sans-serif';
      ctx.fillText('Yapılan iş', centerX, top.y + gaugeH * 0.12, gaugeW - pad * 2);
      ctx.fillText(`${fmt(Wnow / 1000, 1)} kJ`, centerX, top.y + gaugeH * 0.80, gaugeW - pad * 2);
      ctx.fillStyle = darkG ? '#b3cbd1' : '#475569';
      ctx.font = '600 9px system-ui, sans-serif';
      ctx.fillText(`/ ${fmt(Wtot / 1000, 1)} kJ`, centerX, top.y + gaugeH * 0.92, gaugeW - pad * 2);
      ctx.restore();

      const hSpan = jibY - groundY - 2.3;
      lab.registerHandle(
        'target_height',
        loadX,
        mapH(state.h),
        (_wx, wy) => {
          state.h = clamp(Math.round(((wy - (groundY + 0.9)) / hSpan) * 40), 5, 40);
          state.simT = 0;
          state.finished = false;
          state.syncUI?.();
        },
        { radius: 17, color: PALETTE.emerald, hint: 'Hedef yükseklik h' }
      );
    },
    measure(state) {
      const { G, Wtot, vLift, tTotal, yNow, Wnow } = craneLift(state);
      return {
        metrics: [
          { label: 'Kaldırma Hızı', value: fmt(vLift, 2), unit: 'm/s' },
          { label: 'Halat Gerilmesi', value: fmt(G / 1000, 2), unit: 'kN' },
          { label: 'Anlık İş', value: fmt(Wnow / 1000, 1), unit: 'kJ', energyKind: 'ep', joules: Wnow },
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
    title: 'Enerji Biçimleri ve Dönüşüm Zinciri',
    skill: 'FBAB9 • Enerji Dönüşümü ve Korunum Modellemesi',
    outcome: 'Enerjinin bir biçimden diğerine dönüşümünü (potansiyel, kinetik, elektrik, ışık ve ısı) kayıp enerjilerle birlikte enerji akış diyagramında açıklar.',
    context: 'Hidroelektrik, rüzgâr veya güneş kaynağından elde edilen enerjinin jeneratör üzerinden lamba ya da ısıtıcıya aktarılırken nasıl bölündüğünü izlemek.',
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
          { value: 'wind', label: 'Rüzgâr Türbini' },
          { value: 'solar', label: 'Güneş Paneli' }
        ]
      },
      { id: 'P_in', label: 'Giriş Gücü', min: 100, max: 1000, step: 50, default: 500, unit: 'W' },
      { id: 'runHours', label: 'Günlük Çalışma Süresi', min: 1, max: 24, step: 1, default: 5, unit: 'saat' },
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
      explanation: 'Elektrik gücü P_el = 500·0,75 = 375 W. Işık diyodu gücü P_ışık = 375·0,80 = 300 W. Toplam ısı kaybı = 500 - 300 = 200 W (enerji korunur).'
    },
    init(state) {
      state.phase = 0;
      state.elapsedS = 0;
      state.eUsefulJ = 0;
      state.eLossJ = 0;
    },
    update(state, dt) {
      const step = Math.min(0.05, Math.max(0, Number(dt) || 0));
      const srcEta = state.source === 'hydro' ? 0.78 : (state.source === 'wind' ? 0.42 : 0.22);
      const loadEta = state.loadType === 'led' ? 0.80 : (state.loadType === 'incandescent' ? 0.10 : 0.95);
      const pUseful = state.P_in * srcEta * loadEta;
      const pLoss = state.P_in - pUseful;
      state.phase += step * (1.2 + state.P_in / 400);
      state.elapsedS = (state.elapsedS || 0) + step;
      state.eUsefulJ = (state.eUsefulJ || 0) + pUseful * step;
      state.eLossJ = (state.eLossJ || 0) + pLoss * step;
    },
    render2D(lab, state) {
      const { ctx, colors: c } = lab;
      const dark = Boolean(lab.isDark);
      lab.setView(0, 0, 22, '', 11.4);
      lab.drawStudioBay({ mode: 'mechanics' });

      const sourceEta = { hydro: 0.78, wind: 0.42, solar: 0.22 }[state.source] ?? 0.78;
      const loadEta = { led: 0.80, incandescent: 0.10, heater: 0.95 }[state.loadType] ?? 0.80;
      const input = clamp(Number(state.P_in) || 500, 100, 1000);
      const electrical = input * sourceEta;
      const useful = electrical * loadEta;
      const sourceLoss = input - electrical;
      const loadLoss = electrical - useful;
      const totalEtaPct = sourceEta * loadEta * 100;
      const pFrac = clamp((input - 100) / 900, 0, 1);
      const elFrac = clamp(electrical / 780, 0, 1);
      const useFrac = clamp(useful / 750, 0, 1);
      const phase = Number(state.phase) || 0;

      const teal = dark ? '#38bdf8' : '#0284c7';
      const gold = dark ? '#fbbf24' : '#b45309';
      const green = dark ? '#34d399' : '#047857';
      const heatCol = dark ? '#fb923c' : '#c2410c';

      const srcTitle = { hydro: 'Hidroelektrik Baraj', wind: 'Rüzgâr Türbini', solar: 'Fotovoltaik Panel' }[state.source] || 'Kaynak';
      const loadTitle = { led: 'Işık Diyodu (%80)', incandescent: 'Akkor Lamba (%10)', heater: 'Elektrikli Isıtıcı (%95)' }[state.loadType] || 'Alıcı';

      // Unified Flagship Studio Stage Layout
      const L = getStageLayout(lab, { headerH: 50, footerH: 58, padX: 16, padY: 10, gap: 10 });
      const { x: bx, y: by, w: bw, h: bh } = L.body;
      const compact = bw < 620 || bh < 250;
      const uScale = clamp(Math.min(bw / 760, bh / 285), 0.60, 1.28);

      // 1) Flagship Studio Header
      drawStageHeader(ctx, L.header, `${srcTitle} → ${loadTitle}`, {
        subtitle: `Giriş ${fmt(input, 0)} W  ·  Elektrik ${fmt(electrical, 0)} W  ·  Faydalı ${fmt(useful, 0)} W  ·  Isı Kaybı ${fmt(sourceLoss + loadLoss, 0)} W`,
        badge: `%${fmt(totalEtaPct, 1)} Verim`,
        accent: green,
        dark
      });

      // 2) Atmospheric Overhead Spotlight & Grounded Walnut Studio Workbench
      ctx.save();
      const spotG = ctx.createRadialGradient(bx + bw * 0.5, by + bh * 0.25, 18, bx + bw * 0.5, by + bh * 0.5, Math.max(bw, bh) * 0.72);
      spotG.addColorStop(0, dark ? 'rgba(56,189,248,0.10)' : 'rgba(56,189,248,0.06)');
      spotG.addColorStop(0.55, dark ? 'rgba(30,41,59,0.20)' : 'rgba(226,232,240,0.22)');
      spotG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spotG;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 12);
      ctx.fill();
      ctx.restore();

      const benchH = clamp(20 * uScale, 15, 24);
      const benchY = by + bh - benchH - 8;
      drawWoodBox(ctx, bx + 6, benchY, bw - 12, benchH, { tone: dark ? 'walnut' : 'spruce', radius: 5, grains: 8, cleats: true, shadow: 6 });
      drawBrassPin(ctx, bx + 20, benchY + benchH * 0.5, 3, 'brass');
      drawBrassPin(ctx, bx + bw - 20, benchY + benchH * 0.5, 3, 'brass');

      const srcX = bx + bw * 0.19;
      const genX = bx + bw * 0.51;
      const loadX = bx + bw * 0.83;

      // Power balance. Each branch uses the same linear W-to-pixel scale.
      if (bh >= 455 && bw >= 650) {
        const y = by + 68;
        const band = Math.min(54, bh * .092);
        const a = band * sourceEta;
        const b = band * sourceEta * loadEta;
        ctx.save();
        function ribbon(x0, x1, y0, y1, width, left, right) {
          const mid = (x0 + x1) / 2;
          const grad = ctx.createLinearGradient(x0, 0, x1, 0);
          grad.addColorStop(0, left); grad.addColorStop(1, right);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.bezierCurveTo(mid, y0, mid, y1, x1, y1);
          ctx.lineTo(x1, y1 + width);
          ctx.bezierCurveTo(mid, y1 + width, mid, y0 + width, x0, y0 + width);
          ctx.closePath(); ctx.fill();
        }
        ctx.globalAlpha = dark ? .65 : .76;
        ribbon(srcX, genX, y, y, a, teal, gold);
        ribbon(genX, loadX, y, y, b, gold, green);
        ribbon(srcX, genX, y + a, y + band + 34, band - a, teal, heatCol);
        ribbon(genX, loadX, y + b, y + band + 34, a - b, gold, heatCol);
        ribbon(genX, loadX, y + band + 34, y + band + 34 + a - b, band - a, heatCol, heatCol);
        ctx.globalAlpha = 1;
        ctx.font = '650 14px system-ui';
        ctx.textAlign = 'center';
        ctx.fillStyle = lab.colors.text;
        for (const [x, label, watts] of [[srcX,'Giriş',input],[genX,'Elektrik',electrical],[loadX,'Faydalı',useful]]) {
          ctx.fillText(label + '  ' + fmt(watts,1) + ' W', x, y - 14);
        }
        ctx.fillStyle = heatCol;
        ctx.fillText('Isı kaybı  ' + fmt(sourceLoss + loadLoss,1) + ' W', loadX, y + band*2 - b + 56);
        ctx.restore();
      }

      // Helper: realistic rising translucent thermal loss plumes
      const drawHeatPlumes = (cx, baseY, lossW, maxW) => {
        const ratio = clamp(lossW / Math.max(1, maxW), 0, 1);
        if (ratio < 0.03) return;
        const count = Math.max(2, Math.round(2 + ratio * 4));
        const plumeH = (24 + ratio * 54) * uScale;
        ctx.save();
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) * 0.5) * 14 * uScale;
          const drift = (phase * (1.2 + ratio * 1.4) + i * 1.37) % 1;
          ctx.beginPath();
          for (let s = 0; s <= 12; s++) {
            const u = s / 12;
            const y = baseY - u * plumeH;
            const x = cx + spread + Math.sin(u * Math.PI * 2.5 - phase * 4.2 + i * 1.7) * (5 + u * 5.5) * uScale;
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          const g = ctx.createLinearGradient(cx, baseY, cx, baseY - plumeH);
          g.addColorStop(0, `rgba(249,115,22,${(0.22 + ratio * 0.45).toFixed(2)})`);
          g.addColorStop(0.65, `rgba(239,68,68,${(0.12 + ratio * 0.28).toFixed(2)})`);
          g.addColorStop(1, 'rgba(239,68,68,0)');
          ctx.strokeStyle = g;
          ctx.lineWidth = (1.7 + ratio * 1.8) * uScale;
          ctx.lineCap = 'round';
          ctx.stroke();

          const my = baseY - drift * plumeH;
          const mx = cx + spread + Math.sin(drift * 6 + i) * 5.5 * uScale;
          ctx.fillStyle = `rgba(251,146,60,${((1 - drift) * (0.30 + ratio * 0.48)).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(mx, my, (1.8 + ratio * 1.5) * uScale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };

      // 3) MECHANICAL DRIVE SHAFT OR DC CABLE (Left -> Center) & INSULATED POWER CABLES (Center -> Right)
      const shaftY = benchY - 46 * uScale;
      const genW = 132 * uScale;
      const genH = 88 * uScale;
      const genTop = benchY - genH;

      if (state.source === 'hydro' || state.source === 'wind') {
        const sx1 = srcX + (state.source === 'hydro' ? 46 : 12) * uScale;
        const sx2 = genX - genW * 0.5;
        drawMetalRect(ctx, sx1, shaftY - 4.5 * uScale, Math.max(12, sx2 - sx1), 9 * uScale, { tone: 'steel', dir: 'v', radius: 2 });
        ctx.save();
        ctx.beginPath();
        ctx.rect(sx1, shaftY - 4.5 * uScale, Math.max(12, sx2 - sx1), 9 * uScale);
        ctx.clip();
        ctx.strokeStyle = 'rgba(15,23,42,0.45)';
        ctx.lineWidth = 2.2 * uScale;
        const step = 14 * uScale;
        const shift = (phase * 32) % step;
        for (let x = sx1 - step; x < sx2 + step; x += step) {
          ctx.beginPath();
          ctx.moveTo(x + shift, shaftY - 6 * uScale);
          ctx.lineTo(x + shift + 6 * uScale, shaftY + 6 * uScale);
          ctx.stroke();
        }
        ctx.restore();
        const midX = (sx1 + sx2) * 0.5;
        drawMetalRect(ctx, midX - 5 * uScale, shaftY + 4 * uScale, 10 * uScale, benchY - (shaftY + 4 * uScale), { tone: 'dark', dir: 'h', radius: 2 });
        drawMetalRect(ctx, midX - 9 * uScale, shaftY - 8 * uScale, 18 * uScale, 16 * uScale, { tone: 'brass', dir: 'v', radius: 3 });
        drawBrassPin(ctx, midX, shaftY, 3 * uScale, 'steel');
      } else {
        const cx1 = srcX + 42 * uScale;
        const cy1 = benchY - 26 * uScale;
        const cx2 = genX - genW * 0.5;
        const cy2 = benchY - 24 * uScale;
        ctx.save();
        ctx.strokeStyle = teal;
        ctx.lineWidth = 4.2 * uScale;
        ctx.beginPath();
        ctx.moveTo(cx1, cy1);
        ctx.quadraticCurveTo((cx1 + cx2) * 0.5, benchY - 6 * uScale, cx2, cy2);
        ctx.stroke();
        for (let k = 0; k < 4; k++) {
          const u = (phase * (0.45 + pFrac * 0.55) + k / 4) % 1;
          const qx = (1 - u) * (1 - u) * cx1 + 2 * (1 - u) * u * ((cx1 + cx2) * 0.5) + u * u * cx2;
          const qy = (1 - u) * (1 - u) * cy1 + 2 * (1 - u) * u * (benchY - 6 * uScale) + u * u * cy2;
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(qx, qy, 3.2 * uScale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Catenary Insulated Copper Power Cables (Center -> Right Load)
      const wireX1 = genX + genW * 0.5;
      const wireY1 = benchY - 30 * uScale;
      const wireX2 = loadX - 38 * uScale;
      const wireY2 = benchY - 22 * uScale;
      const wireMidX = (wireX1 + wireX2) * 0.5;
      const wireSagY = benchY - 4 * uScale;
      ctx.save();
      ctx.strokeStyle = dark ? '#64748b' : '#475569';
      ctx.lineWidth = 3.6 * uScale;
      ctx.beginPath();
      ctx.moveTo(wireX1, wireY1 + 10 * uScale);
      ctx.quadraticCurveTo(wireMidX, wireSagY + 7 * uScale, wireX2, wireY2 + 8 * uScale);
      ctx.stroke();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 4.6 * uScale;
      ctx.beginPath();
      ctx.moveTo(wireX1, wireY1);
      ctx.quadraticCurveTo(wireMidX, wireSagY - 2 * uScale, wireX2, wireY2);
      ctx.stroke();
      const pulseCount = Math.max(3, Math.round(3 + elFrac * 4));
      for (let k = 0; k < pulseCount; k++) {
        const u = (phase * (0.45 + elFrac * 0.85) + k / pulseCount) % 1;
        const px = (1 - u) * (1 - u) * wireX1 + 2 * (1 - u) * u * wireMidX + u * u * wireX2;
        const py = (1 - u) * (1 - u) * wireY1 + 2 * (1 - u) * u * (wireSagY - 2 * uScale) + u * u * wireY2;
        ctx.fillStyle = 'rgba(251,191,36,0.38)';
        ctx.beginPath(); ctx.arc(px, py, 6.2 * uScale, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(px, py, 3.0 * uScale, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // 4) LEFT STATION — Flagship Physical Energy Source
      if (state.source === 'hydro') {
        const damX = srcX - 66 * uScale;
        const damW = 56 * uScale;
        const damH = 114 * uScale;
        const damTop = benchY - damH;
        const waterH = (damH - 14 * uScale) * (0.42 + pFrac * 0.48);
        const waterTop = benchY - 8 * uScale - waterH;

        drawContactShadow(ctx, damX + damW * 0.5, benchY + 1, damW * 0.65, 4, 0.34);
        // Animated turquoise reservoir water behind glass wall
        ctx.save();
        const wGrad = ctx.createLinearGradient(0, waterTop, 0, benchY - 6 * uScale);
        wGrad.addColorStop(0, 'rgba(56,189,248,0.88)');
        wGrad.addColorStop(1, 'rgba(3,105,161,0.96)');
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.moveTo(damX + 4, benchY - 6 * uScale);
        ctx.lineTo(damX + 4, waterTop);
        for (let sx = 4; sx <= damW - 10; sx += 5) {
          ctx.lineTo(damX + sx, waterTop + Math.sin(phase * 3.8 + sx * 0.25) * 2.2 * uScale);
        }
        ctx.lineTo(damX + damW - 10, benchY - 6 * uScale);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        drawGlassSlab(ctx, damX, damTop, damW - 10 * uScale, damH, { tint: '#38bdf8', radius: 4, dark, opacity: 0.72, streaks: true });
        drawMetalRect(ctx, damX + damW - 12 * uScale, damTop, 12 * uScale, damH, { tone: 'steel', dir: 'h', radius: 3, bolts: true });

        // Pressurized brass sluice nozzle & parabolic jet
        const nozX = damX + damW;
        const nozY = benchY - 68 * uScale;
        drawMetalRect(ctx, nozX - 3 * uScale, nozY - 6 * uScale, 14 * uScale, 12 * uScale, { tone: 'brass', dir: 'v', radius: 2 });

        const wheelCx = srcX + 28 * uScale;
        const wheelCy = shaftY;
        const wheelR = 33 * uScale;
        ctx.save();
        const jetGrad = ctx.createLinearGradient(nozX + 8 * uScale, nozY, wheelCx - 4 * uScale, wheelCy - 18 * uScale);
        jetGrad.addColorStop(0, 'rgba(186,230,253,0.96)');
        jetGrad.addColorStop(1, 'rgba(14,165,233,0.75)');
        ctx.strokeStyle = jetGrad;
        ctx.lineWidth = (4.8 + pFrac * 6.5) * uScale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(nozX + 9 * uScale, nozY);
        ctx.quadraticCurveTo(nozX + 24 * uScale, nozY, wheelCx - 4 * uScale, wheelCy - wheelR * 0.56);
        ctx.stroke();
        for (let d = 0; d < 7; d++) {
          const u = (phase * (1.8 + pFrac * 1.4) + d / 7) % 1;
          const dx = wheelCx - 6 * uScale + Math.cos(-0.6 + d * 0.35) * u * 26 * uScale;
          const dy = wheelCy - wheelR * 0.4 + u * 34 * uScale;
          ctx.fillStyle = `rgba(186,230,253,${(1 - u).toFixed(2)})`;
          ctx.beginPath(); ctx.arc(dx, dy, (1.8 + (1 - u) * 2.2) * uScale, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        // Pelton turbine stand + 12-bucket bronze/steel runner
        drawMetalRect(ctx, wheelCx - 7 * uScale, wheelCy, 14 * uScale, benchY - wheelCy, { tone: 'dark', dir: 'h', radius: 2 });
        ctx.save();
        ctx.translate(wheelCx, wheelCy);
        ctx.rotate(phase * (1.6 + pFrac * 2.6));
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 4.2 * uScale;
        ctx.beginPath(); ctx.arc(0, 0, wheelR * 0.78, 0, Math.PI * 2); ctx.stroke();
        for (let i = 0; i < 12; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI * 2) / 12);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2.4 * uScale;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(wheelR * 0.85, 0); ctx.stroke();
          ctx.fillStyle = '#d97706';
          ctx.beginPath(); ctx.arc(wheelR * 0.92, 0, 5.2 * uScale, -0.8, 2.2); ctx.fill();
          ctx.restore();
        }
        drawBrassPin(ctx, 0, 0, 8 * uScale, 'brass');
        ctx.restore();
      } else if (state.source === 'wind') {
        const mastX = srcX + 10 * uScale;
        const hubY = benchY - 104 * uScale;
        const bladeR = 47 * uScale;
        ctx.save();
        const streamCount = Math.round(4 + pFrac * 4);
        for (let i = 0; i < streamCount; i++) {
          const sy = hubY - 46 * uScale + (i / Math.max(1, streamCount - 1)) * 92 * uScale;
          const u = (phase * (0.9 + pFrac * 1.4) + i * 0.29) % 1;
          const sx = srcX - 96 * uScale + u * 86 * uScale;
          const len = (24 + pFrac * 26) * uScale;
          const wGrad = ctx.createLinearGradient(sx - len, sy, sx, sy);
          wGrad.addColorStop(0, 'rgba(56,189,248,0)');
          wGrad.addColorStop(1, dark ? 'rgba(125,211,252,0.75)' : 'rgba(2,132,199,0.58)');
          ctx.strokeStyle = wGrad;
          ctx.lineWidth = (1.6 + pFrac * 1.2) * uScale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sx - len, sy);
          ctx.quadraticCurveTo(sx - len * 0.5, sy + Math.sin(phase * 3 + i) * 4 * uScale, sx, sy);
          ctx.stroke();
        }
        ctx.restore();
        drawContactShadow(ctx, mastX, benchY + 1, 28 * uScale, 4, 0.34);
        drawMetalRect(ctx, mastX - 24 * uScale, benchY - 10 * uScale, 48 * uScale, 10 * uScale, { tone: 'dark', dir: 'v', radius: 3, bolts: true });
        drawMetalRect(ctx, mastX - 6 * uScale, hubY, 12 * uScale, benchY - 10 * uScale - hubY, { tone: 'steel', dir: 'h', radius: 2 });
        drawMetalRect(ctx, mastX - 10 * uScale, hubY - 9 * uScale, 28 * uScale, 18 * uScale, { tone: 'anodized', dir: 'v', radius: 6 });

        ctx.save();
        ctx.translate(mastX - 4 * uScale, hubY);
        ctx.rotate(phase * (1.8 + pFrac * 3.0));
        for (let i = 0; i < 3; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI * 2) / 3);
          const bGrad = ctx.createLinearGradient(0, 0, 8 * uScale, -bladeR);
          bGrad.addColorStop(0, '#f8fafc');
          bGrad.addColorStop(1, '#94a3b8');
          ctx.fillStyle = bGrad;
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, -4 * uScale);
          ctx.quadraticCurveTo(8 * uScale, -bladeR * 0.42, 2 * uScale, -bladeR);
          ctx.quadraticCurveTo(-3 * uScale, -bladeR * 0.55, -2.5 * uScale, -4 * uScale);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        drawBrassPin(ctx, 0, 0, 7.5 * uScale, 'brass');
        ctx.restore();
      } else {
        const sunX = srcX - 58 * uScale;
        const sunY = benchY - 122 * uScale;
        const panCx = srcX + 8 * uScale;
        const panCy = benchY - 48 * uScale;
        ctx.save();
        const rayAlpha = 0.14 + pFrac * 0.24;
        const rayGrad = ctx.createLinearGradient(sunX, sunY, panCx, panCy);
        rayGrad.addColorStop(0, `rgba(253,224,71,${rayAlpha.toFixed(2)})`);
        rayGrad.addColorStop(1, 'rgba(251,191,36,0.03)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(sunX - 10 * uScale, sunY + 12 * uScale);
        ctx.lineTo(sunX + 18 * uScale, sunY - 8 * uScale);
        ctx.lineTo(panCx + 42 * uScale, panCy - 12 * uScale);
        ctx.lineTo(panCx - 40 * uScale, panCy + 18 * uScale);
        ctx.closePath();
        ctx.fill();
        for (let i = 0; i < 6; i++) {
          const u = (phase * (0.85 + pFrac * 0.9) + i / 6) % 1;
          const off = ((i % 3) - 1) * 16 * uScale;
          const px = sunX + (panCx - sunX + off) * u;
          const py = sunY + (panCy - sunY - off * 0.35) * u;
          ctx.fillStyle = `rgba(254,240,138,${(0.95 - u * 0.65).toFixed(2)})`;
          ctx.beginPath(); ctx.arc(px, py, (2.2 + pFrac * 1.5) * uScale, 0, Math.PI * 2); ctx.fill();
        }
        const sunHalo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, (24 + pFrac * 16) * uScale);
        sunHalo.addColorStop(0, '#fef08a');
        sunHalo.addColorStop(0.45, 'rgba(251,191,36,0.75)');
        sunHalo.addColorStop(1, 'rgba(251,191,36,0)');
        ctx.fillStyle = sunHalo;
        ctx.beginPath(); ctx.arc(sunX, sunY, (24 + pFrac * 16) * uScale, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(sunX, sunY, 12 * uScale, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        drawContactShadow(ctx, panCx, benchY + 1, 24 * uScale, 4, 0.34);
        drawMetalRect(ctx, panCx - 18 * uScale, benchY - 9 * uScale, 36 * uScale, 9 * uScale, { tone: 'dark', dir: 'v', radius: 3, bolts: true });
        drawMetalRect(ctx, panCx - 4.5 * uScale, panCy, 9 * uScale, benchY - 9 * uScale - panCy, { tone: 'steel', dir: 'h', radius: 2 });
        ctx.save();
        ctx.translate(panCx, panCy);
        ctx.rotate(-0.42);
        const pw = 92 * uScale;
        const ph = 48 * uScale;
        drawMetalRect(ctx, -pw * 0.5 - 4, -ph * 0.5 - 4, pw + 8, ph + 8, { tone: 'aluminum', dir: 'v', radius: 5 });
        const cellGrad = ctx.createLinearGradient(-pw * 0.5, -ph * 0.5, pw * 0.5, ph * 0.5);
        cellGrad.addColorStop(0, '#1e3a8a');
        cellGrad.addColorStop(0.5, '#1d4ed8');
        cellGrad.addColorStop(1, '#172554');
        ctx.fillStyle = cellGrad;
        ctx.fillRect(-pw * 0.5, -ph * 0.5, pw, ph);
        ctx.strokeStyle = 'rgba(226,232,240,0.48)';
        ctx.lineWidth = 1;
        for (let gx = -2; gx <= 2; gx++) {
          ctx.beginPath(); ctx.moveTo(gx * (pw / 6), -ph * 0.5); ctx.lineTo(gx * (pw / 6), ph * 0.5); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(-pw * 0.5, 0); ctx.lineTo(pw * 0.5, 0); ctx.stroke();
        drawGlassSlab(ctx, -pw * 0.5, -ph * 0.5, pw, ph, { tint: '#93c5fd', radius: 2, dark, opacity: 0.32, streaks: true });
        ctx.restore();
      }

      // 5) CENTER STATION — Flagship Copper-Wound Generator / MPPT Inverter + Integrated Digital Wattmeter
      drawHeatPlumes(genX, genTop - 4 * uScale, sourceLoss, 800);
      drawContactShadow(ctx, genX, benchY + 1, genW * 0.54, 5, 0.38);
      drawMetalRect(ctx, genX - genW * 0.5, genTop, genW, genH - 5 * uScale, { tone: 'anodized', dir: 'v', radius: 8, bolts: true });
      // Machined top cooling radiator fins
      for (let f = -4; f <= 4; f++) {
        drawMetalRect(ctx, genX + f * 11 * uScale - 2.5 * uScale, genTop - 6 * uScale, 5 * uScale, 7 * uScale, { tone: 'steel', dir: 'h', radius: 1 });
      }
      // Left spinning copper armature viewport (or MPPT LEDs for solar)
      const winX = genX - genW * 0.27;
      const winY = genTop + genH * 0.48;
      if (state.source !== 'solar') {
        ctx.save();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(winX, winY, 21 * uScale, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2.8 * uScale;
        ctx.stroke();
        ctx.translate(winX, winY);
        ctx.rotate(phase * (2.2 + pFrac * 3.0));
        for (let k = 0; k < 4; k++) {
          ctx.rotate(Math.PI / 2);
          drawMetalRect(ctx, -4 * uScale, -16 * uScale, 8 * uScale, 12 * uScale, { tone: 'brass', dir: 'h', radius: 2 });
        }
        drawBrassPin(ctx, 0, 0, 5 * uScale, 'steel');
        ctx.restore();
      } else {
        drawMetalRect(ctx, winX - 18 * uScale, winY - 22 * uScale, 36 * uScale, 44 * uScale, { tone: 'dark', dir: 'v', radius: 5 });
        for (let b = 0; b < 4; b++) {
          drawStatusLED(ctx, winX, winY + 13 * uScale - b * 9 * uScale, 3.6 * uScale, '#34d399', elFrac >= (b + 0.5) / 4, dark);
        }
      }
      // Recessed Digital Wattmeter on right half of generator chassis
      drawDigitalMeter(ctx, genX - 2 * uScale, genTop + 12 * uScale, genW * 0.47, genH - 28 * uScale, {
        title: 'ELEKTRİK',
        value: fmt(electrical, 0),
        unit: 'W',
        accent: gold,
        dark,
        ledOn: true,
        radius: 6
      });
      drawBrassPin(ctx, genX + genW * 0.5, wireY1, 4.2 * uScale, 'brass');
      drawBrassPin(ctx, genX + genW * 0.5, wireY1 + 10 * uScale, 4.2 * uScale, 'steel');

      // 6) RIGHT STATION — Flagship Physical Output Load (LED / Incandescent / Heater)
      if (state.loadType === 'led') {
        const domeCy = benchY - 64 * uScale;
        drawHeatPlumes(loadX, domeCy - 30 * uScale, loadLoss, 500);
        ctx.save();
        const glowR = (46 + useFrac * 82) * uScale;
        const lightGrad = ctx.createRadialGradient(loadX, domeCy, 6 * uScale, loadX, domeCy, glowR);
        lightGrad.addColorStop(0, `rgba(236,253,245,${(0.48 + useFrac * 0.50).toFixed(2)})`);
        lightGrad.addColorStop(0.42, `rgba(52,211,153,${(0.20 + useFrac * 0.34).toFixed(2)})`);
        lightGrad.addColorStop(1, 'rgba(52,211,153,0)');
        ctx.fillStyle = lightGrad;
        ctx.beginPath(); ctx.arc(loadX, domeCy, glowR, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        drawContactShadow(ctx, loadX, benchY + 1, 34 * uScale, 4, 0.36);
        drawMetalRect(ctx, loadX - 32 * uScale, benchY - 12 * uScale, 64 * uScale, 12 * uScale, { tone: 'dark', dir: 'v', radius: 4, bolts: true });
        for (let k = 0; k < 4; k++) {
          drawMetalRect(ctx, loadX - 24 * uScale, benchY - (20 + k * 7) * uScale, 48 * uScale, 5.5 * uScale, { tone: k % 2 === 0 ? 'aluminum' : 'steel', dir: 'v', radius: 2 });
        }
        drawGlassSlab(ctx, loadX - 24 * uScale, domeCy - 24 * uScale, 48 * uScale, 42 * uScale, { tint: '#34d399', radius: 22 * uScale, dark, opacity: 0.72, streaks: true });
        ctx.save();
        ctx.fillStyle = '#a7f3d0';
        ctx.beginPath(); ctx.roundRect(loadX - 12 * uScale, benchY - 56 * uScale, 24 * uScale, 10 * uScale, 3); ctx.fill();
        ctx.restore();
      } else if (state.loadType === 'incandescent') {
        const bulbCy = benchY - 74 * uScale;
        drawHeatPlumes(loadX, bulbCy - 28 * uScale, loadLoss, 500);
        ctx.save();
        const lightR = (30 + useFrac * 48) * uScale;
        const halo = ctx.createRadialGradient(loadX, bulbCy, 5, loadX, bulbCy, lightR);
        halo.addColorStop(0, `rgba(254,240,138,${(0.38 + elFrac * 0.45).toFixed(2)})`);
        halo.addColorStop(0.55, `rgba(251,146,60,${(0.16 + elFrac * 0.24).toFixed(2)})`);
        halo.addColorStop(1, 'rgba(251,146,60,0)');
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(loadX, bulbCy, lightR, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        drawContactShadow(ctx, loadX, benchY + 1, 32 * uScale, 4, 0.36);
        drawMetalRect(ctx, loadX - 28 * uScale, benchY - 14 * uScale, 56 * uScale, 14 * uScale, { tone: 'dark', dir: 'v', radius: 4, bolts: true });
        drawMetalRect(ctx, loadX - 15 * uScale, benchY - 44 * uScale, 30 * uScale, 30 * uScale, { tone: 'brass', dir: 'h', radius: 4 });
        ctx.save();
        ctx.fillStyle = dark ? 'rgba(254,243,199,0.16)' : 'rgba(255,251,235,0.68)';
        ctx.strokeStyle = dark ? 'rgba(251,191,36,0.58)' : 'rgba(180,83,9,0.48)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(loadX, bulbCy, 28 * uScale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = (2.2 + elFrac * 1.4) * uScale;
        ctx.beginPath();
        ctx.moveTo(loadX - 9 * uScale, benchY - 44 * uScale);
        ctx.lineTo(loadX - 9 * uScale, bulbCy + 2 * uScale);
        for (let s = 0; s <= 6; s++) {
          ctx.lineTo(loadX - 9 * uScale + (s / 6) * 18 * uScale, bulbCy - 6 * uScale + (s % 2 === 0 ? -5 : 5) * uScale);
        }
        ctx.lineTo(loadX + 9 * uScale, benchY - 44 * uScale);
        ctx.stroke();
        ctx.restore();
      } else {
        const hW = 84 * uScale;
        const hH = 78 * uScale;
        const hTop = benchY - hH;
        ctx.save();
        const irR = (50 + useFrac * 70) * uScale;
        const irGrad = ctx.createRadialGradient(loadX, hTop + hH * 0.45, 10, loadX, hTop + hH * 0.45, irR);
        irGrad.addColorStop(0, `rgba(249,115,22,${(0.34 + useFrac * 0.44).toFixed(2)})`);
        irGrad.addColorStop(0.55, `rgba(239,68,68,${(0.14 + useFrac * 0.22).toFixed(2)})`);
        irGrad.addColorStop(1, 'rgba(239,68,68,0)');
        ctx.fillStyle = irGrad;
        ctx.beginPath(); ctx.arc(loadX, hTop + hH * 0.45, irR, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        drawHeatPlumes(loadX, hTop - 2 * uScale, useful, 750);
        drawContactShadow(ctx, loadX, benchY + 1, hW * 0.56, 4, 0.36);
        drawMetalRect(ctx, loadX - hW * 0.5, hTop, hW, hH - 4 * uScale, { tone: 'steel', dir: 'v', radius: 8, bolts: true });
        ctx.save();
        ctx.fillStyle = '#1c1917';
        ctx.beginPath(); ctx.roundRect(loadX - hW * 0.4, hTop + 10 * uScale, hW * 0.8, hH - 24 * uScale, 5); ctx.fill();
        for (let r = 0; r < 3; r++) {
          const ry = hTop + (21 + r * 17) * uScale;
          ctx.strokeStyle = `rgba(255,${Math.round(130 - useFrac * 60)},40,${(0.58 + useFrac * 0.42).toFixed(2)})`;
          ctx.lineWidth = (3.4 + useFrac * 2.0) * uScale;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(loadX - hW * 0.34, ry); ctx.lineTo(loadX + hW * 0.34, ry); ctx.stroke();
        }
        ctx.restore();
      }

      // 7) FLAGSHIP BOTTOM FOOTER: Clean Energy Conservation Bar + Daily kWh Readout
      const barLeft = L.footer.x + 10;
      const barW = L.footer.w - 20;
      const barTop = L.footer.y + 18;
      const barH = 14;
      const uFracBar = clamp(useful / Math.max(1, input), 0, 1);
      const sLossBar = clamp(sourceLoss / Math.max(1, input), 0, 1);

      ctx.save();
      ctx.fillStyle = dark ? 'rgba(15,23,42,0.72)' : 'rgba(248,250,252,0.90)';
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(L.footer.x, L.footer.y, L.footer.w, L.footer.h, 10); ctx.fill(); ctx.stroke();

      ctx.fillStyle = c.text;
      drawRichText(
        ctx,
        `Güç dengesi   ${fmt(useful, 0)} W yararlı + ${fmt(sourceLoss, 0)} W kaynak kaybı + ${fmt(loadLoss, 0)} W alıcı kaybı = ${fmt(input, 0)} W`,
        barLeft,
        barTop - 6,
        compact ? 8.8 : 10.5,
        '700',
        'left', barW
      );

      ctx.save();
      ctx.beginPath(); ctx.roundRect(barLeft, barTop, barW, barH, 5); ctx.clip();
      const wUse = barW * uFracBar;
      const wSrcL = barW * sLossBar;
      const wLoadL = Math.max(0, barW - wUse - wSrcL);
      ctx.fillStyle = green; ctx.fillRect(barLeft, barTop, wUse, barH);
      ctx.fillStyle = '#f59e0b'; ctx.fillRect(barLeft + wUse, barTop, wSrcL, barH);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(barLeft + wUse + wSrcL, barTop, wLoadL, barH);
      ctx.fillStyle = 'rgba(255,255,255,0.24)'; ctx.fillRect(barLeft, barTop, barW, 4);
      ctx.restore();

      const hrs = clamp(Number(state.runHours ?? 5), 1, 24);
      ctx.fillStyle = c.textMuted;
      drawRichText(
        ctx,
        `Günlük (${fmt(hrs, 0)} saat):  Giriş ${fmt((input * hrs) / 1000, 2)} kWh  ·  Faydalı ${fmt((useful * hrs) / 1000, 2)} kWh  ·  Isı kaybı ${fmt(((input - useful) * hrs) / 1000, 2)} kWh`,
        L.footer.x + L.footer.w * 0.5,
        barTop + barH + 13,
        compact ? 8.5 : 9.8,
        '600',
        'center'
      );
      ctx.restore();

      // 8) Direct Manipulation Scrub Handles on Each Physical Apparatus
      const sources = ['hydro', 'wind', 'solar'];
      const loads = ['led', 'incandescent', 'heater'];
      const sIdx = Math.max(0, sources.indexOf(state.source));
      const lIdx = Math.max(0, loads.indexOf(state.loadType));
      const wSrc = lab.toWorld(srcX, benchY - 58 * uScale);
      const wGen = lab.toWorld(genX, benchY - 44 * uScale);
      const wLoad = lab.toWorld(loadX, benchY - 54 * uScale);
      lab.registerScrubHandle(
        'chain_power',
        wSrc.x,
        wSrc.y,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.P_in;
          state.P_in = clamp(Math.round((base - dyPx * 4.5) / 50) * 50, 100, 1000);
          state.syncUI?.();
        },
        { radius: 24, color: teal, axis: 'y', hint: '↕ Giriş gücü (W)', getValue: () => state.P_in }
      );
      lab.registerScrubHandle(
        'chain_source',
        wGen.x,
        wGen.y,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : sIdx;
          state.source = sources[clamp(Math.round(base + dxPx / 48), 0, sources.length - 1)];
          state.syncUI?.();
        },
        { radius: 22, color: gold, axis: 'x', hint: '⇄ Kaynak seç', getValue: () => sIdx }
      );
      lab.registerScrubHandle(
        'chain_load',
        wLoad.x,
        wLoad.y,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : lIdx;
          state.loadType = loads[clamp(Math.round(base + dxPx / 48), 0, loads.length - 1)];
          state.syncUI?.();
        },
        { radius: 22, color: green, axis: 'x', hint: '⇄ Alıcı seç', getValue: () => lIdx }
      );
    },
    measure(state) {
      const srcEta = state.source === 'hydro' ? 0.78 : (state.source === 'wind' ? 0.42 : 0.22);
      const loadEta = state.loadType === 'led' ? 0.80 : (state.loadType === 'incandescent' ? 0.10 : 0.95);
      const P_in = state.P_in;
      const P_el = P_in * srcEta;
      const P_useful = P_el * loadEta;
      const P_loss = P_in - P_useful;
      const etaTot = srcEta * loadEta * 100;
      const hrs = clamp(Number(state.runHours ?? 5), 1, 24);
      const eInKwh = (P_in * hrs) / 1000;
      const eUsefulKwh = (P_useful * hrs) / 1000;
      const eLossKwh = (P_loss * hrs) / 1000;
      return {
        metrics: [
          { label: 'Giriş Gücü', value: fmt(P_in, 0), unit: 'W' },
          { label: 'Elektrik Gücü', value: fmt(P_el, 1), unit: 'W' },
          { label: 'Faydalı Çıkış', value: fmt(P_useful, 1), unit: 'W' },
          { label: 'Isı Kaybı', value: fmt(P_loss, 1), unit: 'W' },
          { label: 'Toplam Verim', value: fmt(etaTot, 1), unit: '%' },
          { label: `Günlük Enerji (${fmt(hrs, 0)} sa)`, value: fmt(eUsefulKwh, 2), unit: `kWh (kayıp ${fmt(eLossKwh, 2)})` },
          { label: 'Toplam Giriş Enerjisi', value: fmt(eInKwh, 2), unit: 'kWh' }
        ],
        headers: ['Kaynak', 'Cihaz', 'P_gir (W)', 'P_el (W)', 'P_fay (W)', 'Verim (%)'],
        row: [
          ({ hydro: 'Hidroelektrik', wind: 'Rüzgâr', solar: 'Güneş' }[state.source] || state.source),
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
    title: 'Yenilenebilen ve Yenilenemeyen Enerji Kaynakları',
    skill: 'FBAB12 • Santral Verimi, Rüzgâr Gücü ve Çevresel Etki',
    outcome: 'Yenilenebilen ve yenilenemeyen enerji kaynaklarını özellikleri, avantajları ve dezavantajları açısından karşılaştırır.',
    context: 'Bir bölgenin elektrik ihtiyacını karşılamak için farklı üretim yöntemlerini incele. Hidrojen bir enerji taşıyıcısıdır. Çevresel etkisi nasıl üretildiğine bağlıdır.',
    steps: [
      'Rüzgâr hızı iki katına çıktığında türbin gücünün nasıl değişeceğini tahmin et.',
      'Kaynak şiddetini ve ünite sayısını değiştir. Her düzeneğin gücünü, verimini ve örnek emisyon değerini kaydet.',
      'İki farklı kaynağın süreklilik ve çevresel etki açısından avantajlarını ve dezavantajlarını karşılaştır.'
    ],
    misconception: 'Sabit güç katsayısında rüzgâr hızı iki katına çıkarsa türbinin gücü sekiz katına çıkar.',
    boundary: 'Rüzgâr ve gelgit türbinlerinde örnek güç katsayıları sırasıyla 0,42 ve 0,40 alınır. Günlük enerji, gücün 24 saat sabit kaldığı varsayımına dayanır. CO₂ değerleri temsilîdir. Hidrojenin üretiminden doğan salım hesaba katılmaz.',
    legend: [
      { color: PALETTE.emerald, label: 'Yenilenebilir (7)' },
      { color: '#34d399', label: 'Enerji taşıyıcısı (1)' },
      { color: PALETTE.red, label: 'Fosil Yakıtlar (3)' },
      { color: '#c084fc', label: 'Nükleer Enerji (1)' }
    ],
    controls: [
      {
        id: 'plant',
        label: 'Enerji Kaynağı / Santral',
        type: 'select',
        default: 'wind',
        options: [
          { value: 'wind', label: 'Rüzgâr Enerjisi (Yenilenebilir)' },
          { value: 'solar', label: 'Güneş Enerjisi · PV (Yenilenebilir)' },
          { value: 'hydro', label: 'Hidroelektrik · Hidrolik (Yenilenebilir)' },
          { value: 'geothermal', label: 'Jeotermal Enerji (Yenilenebilir)' },
          { value: 'biomass', label: 'Biyokütle / Biyogaz (Yenilenebilir)' },
          { value: 'wave', label: 'Dalga Enerjisi (Yenilenebilir)' },
          { value: 'tidal', label: 'Gelgit · Medcezir (Yenilenebilir)' },
          { value: 'hydrogen', label: 'Hidrojen · Yakıt Hücresi (Enerji Taşıyıcısı)' },
          { value: 'thermal', label: 'Kömür · Termik (Yenilenemeyen)' },
          { value: 'oil', label: 'Petrol · Fuel-Oil (Yenilenemeyen)' },
          { value: 'natural_gas', label: 'Doğal Gaz Çevrim (Yenilenemeyen)' },
          { value: 'nuclear', label: 'Nükleer · Uranyum/Toryum (Yenilenemeyen)' }
        ]
      },
      { id: 'resource', label: 'Kaynak Şiddeti', min: 3, max: 15, step: 0.5, default: 10, unit: 'svy' },
      { id: 'units', label: 'Ünite Sayısı', min: 1, max: 5, step: 1, default: 2, unit: 'adet' }
    ],
    presets: [
      { label: 'Rüzgâr', values: { plant: 'wind', resource: 10, units: 2 } },
      { label: 'Güneş Tarlası', values: { plant: 'solar', resource: 10, units: 3 } },
      { label: 'Jeotermal', values: { plant: 'geothermal', resource: 10, units: 2 } },
      { label: 'Gelgit', values: { plant: 'tidal', resource: 10, units: 2 } },
      { label: 'Hidrojen Hücresi', values: { plant: 'hydrogen', resource: 10, units: 2 } },
      { label: 'Nükleer Santral', values: { plant: 'nuclear', resource: 10, units: 2 } },
      { label: 'Petrol Santrali', values: { plant: 'oil', resource: 10, units: 2 } },
      { label: 'Kömürlü Termik', values: { plant: 'thermal', resource: 10, units: 2 } }
    ],
    probe: {
      question: 'Bir rüzgâr türbininde rüzgâr hızı 5 m/s değerinden 10 m/s değerine çıkarsa türbinin ürettiği elektriksel güç kaç katına çıkar?',
      options: ['2 katına', '4 katına', '8 katına', '16 katına'],
      correct: 2,
      explanation: 'Rüzgâr hızı 2 katına çıktığında birim zamanda kanatlardan geçen hava kütlesi 2 katına ve birim kütlenin kinetik enerjisi 4 katına çıktığından türbin gücü 2 · 4 = 8 katına çıkar.'
    },
    init(state) {
      state.angle = 0;
      state.tidalAngle = 0;
      state.animT = 0;
      state.omega = 0.6 + (state.resource ?? 10) * 0.26;
      state.particles = [];
      state.lastPlant = state.plant || 'wind';
    },
    update(state, dt) {
      const step = clamp(dt || 0, 0, 0.05);
      state.animT = (state.animT || 0) + step;
      const r = clamp(state.resource ?? 10, 3, 15);
      const plant = state.plant || 'wind';

      const gust = plant === 'wind' ? (1 + 0.07 * Math.sin(state.animT * 1.9) + 0.03 * Math.sin(state.animT * 4.7)) : 1;
      const targetOmega = plant === 'wind'
        ? (0.45 + Math.pow(r / 10, 1.35) * 2.7) * gust
        : plant === 'hydro' || plant === 'tidal'
          ? 0.9 + r * 0.34
          : plant === 'wave'
            ? 0.8 + r * 0.24
            : plant === 'nuclear' || plant === 'natural_gas'
              ? 1.2 + r * 0.32
              : 0.7 + r * 0.22;
      if (!Number.isFinite(state.omega)) state.omega = targetOmega;
      const inertiaRate = plant === 'wind' ? 1.8 : (plant === 'hydro' || plant === 'tidal' ? 2.6 : 2.2);
      state.omega += (targetOmega - state.omega) * Math.min(1, step * inertiaRate);
      state.angle = (state.angle || 0) + state.omega * step;
      if (plant === 'tidal') state.tidalAngle += state.omega * step * 1.6 * Math.sin(state.animT * 0.7);

      if (!Array.isArray(state.particles) || state.lastPlant !== plant) {
        state.particles = [];
        state.lastPlant = plant;
      }

      const pool = state.particles;
      const maxP = 38;
      if (pool.length < maxP) {
        for (let i = pool.length; i < maxP; i++) {
          const seed = (i * 0.6180339887) % 1;
          if (plant === 'wind') {
            pool.push({ x: seed, y: 0.14 + ((i * 0.29) % 0.66), vx: 0.14 + r * 0.022, vy: 0, life: seed, size: 1.5 + (i % 3) * 0.7 });
          } else if (plant === 'hydro') {
            const ang = -0.9 + seed * 2.2;
            const spd = 0.12 + (r / 15) * 0.24 * (0.6 + seed * 0.6);
            pool.push({ x: 0.64, y: 0.80, vx: Math.cos(ang) * spd, vy: -Math.abs(Math.sin(ang)) * spd - 0.08, life: seed, size: 1.8 + (i % 3) * 0.9 });
          } else if (plant === 'solar') {
            pool.push({ x: seed, y: i % 4, vx: 0.38 + r * 0.028, vy: 0, life: seed, size: 2.2 + (i % 2) * 1.1 });
          } else if (plant === 'geothermal') {
            const isWell = i % 2 === 0;
            pool.push({
              x: isWell ? 0.28 : 0.66,
              y: isWell ? (0.86 - seed * 0.34) : (0.42 - seed * 0.32),
              vx: isWell ? 0 : 0.04 + seed * 0.03,
              vy: -(isWell ? (0.16 + r * 0.015) : (0.09 + r * 0.009)),
              life: seed,
              size: isWell ? 2.4 + (i % 3) * 0.8 : 9.0 + (i % 4) * 2.4,
              kind: isWell ? 'well' : 'vapor'
            });
          } else if (plant === 'biomass') {
            const isBubble = i % 2 === 0;
            pool.push({
              x: isBubble ? (0.26 + (seed - 0.5) * 0.14) : 0.71,
              y: isBubble ? (0.78 - seed * 0.18) : (0.30 - seed * 0.24),
              vx: isBubble ? 0 : 0.055 + (seed - 0.5) * 0.02,
              vy: -(isBubble ? (0.09 + r * 0.008) : (0.08 + r * 0.008)),
              life: seed,
              size: isBubble ? 2.2 + (i % 3) * 0.8 : 7.5 + (i % 3) * 2.0,
              kind: isBubble ? 'gas' : 'plume'
            });
          } else if (plant === 'wave') {
            const isOrbital = i % 2 === 0;
            pool.push({
              x: 0.08 + seed * 0.72,
              y: isOrbital ? (0.64 + (i % 3) * 0.08) : 0.54,
              vx: isOrbital ? 0 : 0.08 + (seed - 0.5) * 0.14,
              vy: isOrbital ? 0 : -(0.12 + (r / 15) * 0.16 * seed),
              life: seed,
              size: isOrbital ? 2.4 : 1.7 + (i % 3) * 0.7,
              kind: isOrbital ? 'orb' : 'spray'
            });
          } else if (plant === 'tidal') {
            pool.push({
              x: seed * 0.86,
              y: 0.58 + ((i * 0.19) % 0.26),
              vx: 0.16 + r * 0.020,
              vy: 0,
              life: seed,
              size: 1.6 + (i % 3) * 0.8,
              kind: i % 3 === 0 ? 'cav' : 'flow'
            });
          } else if (plant === 'hydrogen') {
            const mode = i % 3;
            pool.push({
              x: mode === 0 ? (0.22 + seed * 0.20) : (mode === 1 ? seed : 0.68 + (seed - 0.5) * 0.04),
              y: mode === 0 ? (0.54 + (seed - 0.5) * 0.16) : (mode === 1 ? 0 : (0.44 - seed * 0.28)),
              vx: mode === 0 ? (0.20 + r * 0.02) : (mode === 1 ? (0.25 + r * 0.02) : 0.03),
              vy: mode === 2 ? -(0.09 + r * 0.008) : 0,
              life: seed,
              size: mode === 2 ? (7.0 + (i % 3) * 1.8) : 2.6,
              kind: mode === 0 ? 'h2' : (mode === 1 ? 'elec' : 'h2o')
            });
          } else if (plant === 'oil') {
            const isFlame = i % 2 === 0;
            pool.push({
              x: isFlame ? (0.37 + seed * 0.18) : 0.67,
              y: isFlame ? (0.72 + (seed - 0.5) * 0.08) : (0.26 - seed * 0.22),
              vx: isFlame ? (0.22 + r * 0.018) : 0.075 + (seed - 0.5) * 0.025,
              vy: isFlame ? 0 : -(0.08 + r * 0.008),
              life: seed,
              size: isFlame ? 2.8 + (i % 2) * 1.1 : 8.2 + (i % 4) * 2.2,
              kind: isFlame ? 'oil_flame' : 'smoke'
            });
          } else if (plant === 'natural_gas') {
            const isJet = i % 2 === 0;
            pool.push({
              x: isJet ? (0.26 + seed * 0.22) : 0.69,
              y: isJet ? (0.68 + (seed - 0.5) * 0.06) : (0.26 - seed * 0.22),
              vx: isJet ? (0.36 + r * 0.025) : 0.065 + (seed - 0.5) * 0.02,
              vy: isJet ? 0 : -(0.095 + r * 0.009),
              life: seed,
              size: isJet ? 2.6 + (i % 2) * 1.1 : 7.5 + (i % 3) * 2.0,
              kind: isJet ? 'flame' : 'exhaust'
            });
          } else if (plant === 'nuclear') {
            const isCore = i % 2 === 0;
            pool.push({
              x: isCore ? seed : 0.67,
              y: isCore ? 0 : (0.42 - seed * 0.34),
              vx: isCore ? (0.24 + r * 0.022) : 0.042 + (seed - 0.5) * 0.025,
              vy: isCore ? 0 : -(0.08 + r * 0.009) * (0.75 + seed * 0.5),
              life: seed,
              size: isCore ? 2.5 : 11.0 + (i % 4) * 2.4,
              kind: isCore ? 'coolant' : 'steam'
            });
          } else {
            const isStack = i % 2 === 0;
            pool.push({
              x: isStack ? 0.20 : 0.67,
              y: isStack ? 0.24 : 0.44,
              vx: (isStack ? 0.075 : 0.045) + (seed - 0.5) * 0.025,
              vy: -(0.08 + r * 0.008) * (0.75 + seed * 0.5),
              life: seed,
              size: (isStack ? 6.8 : 10.5) + (i % 4) * 2.2,
              kind: isStack ? 'flue' : 'steam'
            });
          }
        }
      }

      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        p.life += step * (plant === 'hydro' || plant === 'wave' ? 1.15 : plant === 'solar' ? 0.85 : 0.46);
        if (plant === 'wind') {
          const wake = p.x > 0.42 && Math.abs(p.y - 0.41) < 0.28;
          const baseVx = (0.14 + r * 0.024) * (wake ? 0.56 : 1.0);
          p.vx += (baseVx - p.vx) * Math.min(1, step * 5);
          p.vy = wake ? Math.sin(state.animT * 5.2 + i * 1.3) * 0.055 : Math.sin(state.animT * 1.4 + i) * 0.01;
          p.x += p.vx * step;
          p.y += p.vy * step;
          if (p.x > 0.90) {
            p.x = -0.04;
            p.y = 0.14 + ((i * 0.37 + state.animT * 0.11) % 0.66);
            p.vx = 0.14 + r * 0.024;
          }
        } else if (plant === 'hydro') {
          p.vy += 0.58 * step;
          p.x += p.vx * step;
          p.y += p.vy * step;
          if (p.y > 0.91 || p.life > 1.0) {
            const seed = ((i * 0.73 + state.animT * 1.9) % 1);
            const ang = -1.25 + seed * 2.1;
            const spd = 0.10 + (r / 15) * 0.24 * (0.55 + seed * 0.65);
            p.x = 0.64 + (seed - 0.5) * 0.04;
            p.y = 0.80 + (seed - 0.5) * 0.03;
            p.vx = Math.cos(ang) * spd;
            p.vy = -Math.abs(Math.sin(ang)) * spd - 0.07;
            p.life = 0;
          }
        } else if (plant === 'solar') {
          p.x += (0.36 + r * 0.032) * step;
          if (p.x > 1.0) { p.x = 0; p.life = 0; }
        } else if (plant === 'geothermal') {
          if (p.kind === 'well') {
            p.y += p.vy * step;
            if (p.y < 0.46) { p.y = 0.88; p.life = 0; }
          } else {
            p.vx += (0.045 + 0.02 * Math.sin(state.animT * 2.0 + i) - p.vx) * Math.min(1, step * 2.5);
            p.x += p.vx * step;
            p.y += p.vy * step;
            if (p.life > 1.0 || p.y < -0.06) {
              const seed = ((i * 0.61 + state.animT * 1.1) % 1);
              p.x = 0.66 + (seed - 0.5) * 0.04;
              p.y = 0.42;
              p.vx = 0.035 + (seed - 0.5) * 0.02;
              p.vy = -(0.085 + r * 0.009) * (0.75 + seed * 0.5);
              p.life = 0;
            }
          }
        } else if (plant === 'biomass') {
          if (p.kind === 'gas') {
            p.y += p.vy * step;
            p.x += Math.sin(state.animT * 3.8 + i) * 0.02 * step;
            if (p.y < 0.57) {
              const seed = ((i * 0.53 + state.animT * 0.8) % 1);
              p.x = 0.26 + (seed - 0.5) * 0.14;
              p.y = 0.80;
              p.life = 0;
            }
          } else {
            p.vx += (0.055 + 0.018 * Math.sin(state.animT * 2.2 + i) - p.vx) * Math.min(1, step * 2.5);
            p.x += p.vx * step;
            p.y += p.vy * step;
            if (p.life > 1.0 || p.y < -0.06) {
              const seed = ((i * 0.67 + state.animT * 1.0) % 1);
              p.x = 0.71 + (seed - 0.5) * 0.02;
              p.y = 0.30;
              p.vx = 0.05 + (seed - 0.5) * 0.02;
              p.vy = -(0.075 + r * 0.008) * (0.8 + seed * 0.45);
              p.life = 0;
            }
          }
        } else if (plant === 'wave') {
          if (p.kind === 'spray') {
            p.vy += 0.52 * step;
            p.x += p.vx * step;
            p.y += p.vy * step;
            if (p.y > 0.62 || p.life > 1.0) {
              const seed = ((i * 0.79 + state.animT * 1.7) % 1);
              p.x = 0.38 + (seed - 0.5) * 0.20;
              p.y = 0.55;
              p.vx = (seed - 0.35) * (0.14 + r * 0.01);
              p.vy = -(0.10 + (r / 15) * 0.20 * (0.5 + seed * 0.6));
              p.life = 0;
            }
          }
        } else if (plant === 'tidal') {
          const dir = Math.sin(state.animT * 0.7) >= 0 ? 1 : -1;
          const speed = (0.16 + r * 0.022) * (0.55 + 0.45 * Math.abs(Math.cos(state.animT * 0.7)));
          p.x += dir * speed * step;
          p.y += Math.sin(state.animT * 4.2 + i) * 0.015 * step;
          if (p.x > 0.86) p.x = 0.0;
          if (p.x < 0.0) p.x = 0.86;
        } else if (plant === 'hydrogen') {
          if (p.kind === 'h2') {
            p.x += (0.20 + r * 0.022) * step;
            if (p.x > 0.42) { p.x = 0.20; p.life = 0; }
          } else if (p.kind === 'elec') {
            p.x = (p.x + (0.28 + r * 0.025) * step) % 1.0;
          } else {
            p.x += 0.035 * step;
            p.y += p.vy * step;
            if (p.life > 1.0 || p.y < 0.08) {
              const seed = ((i * 0.61 + state.animT * 1.2) % 1);
              p.x = 0.68 + (seed - 0.5) * 0.04;
              p.y = 0.46;
              p.vy = -(0.08 + r * 0.008) * (0.75 + seed * 0.45);
              p.life = 0;
            }
          }
        } else if (plant === 'oil') {
          if (p.kind === 'oil_flame') {
            p.x += p.vx * step;
            if (p.x > 0.55) {
              const seed = ((i * 0.73 + state.animT * 2.1) % 1);
              p.x = 0.37;
              p.y = 0.72 + (seed - 0.5) * 0.08;
              p.life = 0;
            }
          } else {
            p.vx += (0.075 + 0.022 * Math.sin(state.animT * 2.1 + i) - p.vx) * Math.min(1, step * 2.5);
            p.x += p.vx * step;
            p.y += p.vy * step;
            if (p.life > 1.0 || p.y < -0.06) {
              const seed = ((i * 0.67 + state.animT * 0.9) % 1);
              p.x = 0.67 + (seed - 0.5) * 0.025;
              p.y = 0.26;
              p.vx = 0.065 + (seed - 0.5) * 0.02;
              p.vy = -(0.08 + r * 0.008) * (0.75 + seed * 0.5);
              p.life = 0;
            }
          }
        } else if (plant === 'natural_gas') {
          if (p.kind === 'flame') {
            p.x += p.vx * step;
            if (p.x > 0.48) {
              const seed = ((i * 0.71 + state.animT * 2.3) % 1);
              p.x = 0.26;
              p.y = 0.68 + (seed - 0.5) * 0.06;
              p.life = 0;
            }
          } else {
            p.vx += (0.065 + 0.02 * Math.sin(state.animT * 2.4 + i) - p.vx) * Math.min(1, step * 2.5);
            p.x += p.vx * step;
            p.y += p.vy * step;
            if (p.life > 1.0 || p.y < -0.06) {
              const seed = ((i * 0.63 + state.animT * 1.1) % 1);
              p.x = 0.69 + (seed - 0.5) * 0.025;
              p.y = 0.26;
              p.vx = 0.06 + (seed - 0.5) * 0.02;
              p.vy = -(0.095 + r * 0.009) * (0.75 + seed * 0.45);
              p.life = 0;
            }
          }
        } else if (plant === 'nuclear') {
          if (p.kind === 'coolant') {
            p.x = (p.x + (0.24 + r * 0.022) * step) % 1.0;
          } else {
            p.vx += (0.042 + 0.018 * Math.sin(state.animT * 1.9 + i) - p.vx) * Math.min(1, step * 2.5);
            p.x += p.vx * step;
            p.y += p.vy * step;
            if (p.life > 1.0 || p.y < -0.08) {
              const seed = ((i * 0.67 + state.animT * 0.9) % 1);
              p.x = 0.67 + (seed - 0.5) * 0.035;
              p.y = 0.42;
              p.vx = 0.035 + (seed - 0.5) * 0.022;
              p.vy = -(0.075 + r * 0.009) * (0.75 + seed * 0.5);
              p.life = 0;
            }
          }
        } else {
          const isStack = p.kind === 'flue';
          p.vx += ((isStack ? 0.085 : 0.05) + 0.02 * Math.sin(state.animT * 2.1 + i) - p.vx) * Math.min(1, step * 2.5);
          p.x += p.vx * step;
          p.y += p.vy * step;
          if (p.life > 1.0 || p.y < -0.08 || p.x > 0.98) {
            const seed = ((i * 0.67 + state.animT * 0.9) % 1);
            p.x = (isStack ? 0.20 : 0.67) + (seed - 0.5) * 0.03;
            p.y = isStack ? 0.24 : 0.44;
            p.vx = (isStack ? 0.065 : 0.038) + (seed - 0.5) * 0.025;
            p.vy = -(0.075 + r * 0.0085) * (0.75 + seed * 0.5);
            p.life = 0;
          }
        }
      }
    },
    render2D(lab, state) {
      lab.setView(0, 0, 22);
      const ctx = lab.ctx;
      const dark = lab.isDark;

      const rVal = clamp(state.resource ?? 10, 3, 15);
      const nUnits = clamp(Math.round(state.units ?? 2), 1, 5);
      const plant = state.plant || 'wind';
      const ang = state.angle || 0;
      const animT = state.animT || state.t || 0;
      const omega = Number.isFinite(state.omega) ? state.omega : (0.6 + rVal * 0.25);

      const order = ['wind', 'solar', 'hydro', 'geothermal', 'biomass', 'wave', 'tidal', 'hydrogen', 'thermal', 'oil', 'natural_gas', 'nuclear'];
      const all = order.map((k) => ({ key: k, ...calcPlant(k, rVal, nUnits) }));
      const cur = all.find((x) => x.key === plant) || all[0];

      const L = getStageLayout(lab, { headerH: 50, footerH: 50, padX: 14, padY: 10, gap: 10 });
      const compact = L.body.w < 580 || L.body.h < 225;

      // 1) Flagship Studio Header
      const subMap = {
        wind: `Hava akışı ${cur.resText} · Rotor ataletiyle dönüyor · Rüzgâr gücü hızın küpüyle artar`,
        solar: `Güneş ışınımı ${cur.resText} · Fotovoltaik silisyum hücreler doğrudan elektrik üretir`,
        hydro: `Su debisi ${cur.resText} · 45 m düşü yüksekliğiyle Pelton çarkı yüksek verimle döner`,
        geothermal: `Yer altı ısısı ${cur.resText} · Magma kaynaklı sıcak buhar türbini kesintisiz döndürür`,
        biomass: `Biyogaz akışı ${cur.resText} · Organik atık fermantasyonuyla döngüsel karbonlu üretim`,
        wave: `Dalga yüksekliği ${cur.resText} · Deniz dalgalarının mekanik salınımı elektrik üretir`,
        tidal: `Gelgit akıntısı ${cur.resText} · Ay çekimiyle çift yönlü su altı türbini yüksek verimle döner`,
        hydrogen: `H₂ beslemesi ${cur.resText} · PEM yakıt hücresi elektrik ve saf su buharı (H₂O) üretir`,
        thermal: `Kömür beslemesi ${cur.resText} · Yüksek karbon salımı (900 g/kWh) ve ısıl kayıplar`,
        oil: `Fuel-oil akışı ${cur.resText} · Sıvı fosil yakıt püskürtmeli kazan ve yüksek karbon salımı`,
        natural_gas: `Gaz akışı ${cur.resText} · Kombine çevrimli gaz + buhar türbiniyle %58 verim`,
        nuclear: `Fisyon çekirdeği ${cur.resText} · Uranyum/toryum çekirdek tepkimesi ve saf su buharı`
      };
      drawStageHeader(ctx, L.header, `${cur.name} · Dinamik Enerji Üretim Sahnesi`, {
        subtitle: subMap[plant] || subMap.wind,
        badge: `${fmt(cur.P / 1000, 2)} MW · %${cur.eta}`,
        accent: cur.color,
        dark
      });

      const { x: bodyX, y: bodyY, w: bodyW, h: bodyH } = L.body;
      const rightW = compact ? clamp(bodyW * 0.44, 190, 260) : clamp(bodyW * 0.40, 255, 345);
      const vpX = bodyX;
      const vpY = bodyY;
      const vpW = Math.max(200, bodyW - rightW - 14);
      const vpH = bodyH;

      // 2) LEFT STAGE: Studio-Grade Physical Plant Diorama + Live Grid Substation
      ctx.save();
      drawMetalRect(ctx, vpX - 3, vpY - 3, vpW + 6, vpH + 6, { tone: dark ? 'dark' : 'anodized', radius: 12, bolts: true });

      const skyG = ctx.createLinearGradient(0, vpY, 0, vpY + vpH);
      if (plant === 'thermal' || plant === 'oil') {
        skyG.addColorStop(0, dark ? '#24131a' : '#fecaca');
        skyG.addColorStop(0.55, dark ? '#182030' : '#e2e8f0');
        skyG.addColorStop(1, dark ? '#0b1120' : '#94a3b8');
      } else if (plant === 'solar') {
        skyG.addColorStop(0, dark ? '#0c2340' : '#38bdf8');
        skyG.addColorStop(0.62, dark ? '#16334a' : '#bae6fd');
        skyG.addColorStop(1, dark ? '#1e293b' : '#fef3c7');
      } else if (plant === 'geothermal') {
        skyG.addColorStop(0, dark ? '#0f172a' : '#7dd3fc');
        skyG.addColorStop(0.48, dark ? '#1e293b' : '#e0f2fe');
        skyG.addColorStop(1, dark ? '#450a0a' : '#7c2d12');
      } else if (plant === 'nuclear') {
        skyG.addColorStop(0, dark ? '#14122b' : '#ddd6fe');
        skyG.addColorStop(0.60, dark ? '#1e293b' : '#e2e8f0');
        skyG.addColorStop(1, dark ? '#0f172a' : '#cbd5e1');
      } else if (plant === 'tidal') {
        skyG.addColorStop(0, dark ? '#020617' : '#0f172a');
        skyG.addColorStop(0.42, dark ? '#0c2340' : '#1e3a5f');
        skyG.addColorStop(1, dark ? '#082f49' : '#0369a1');
      } else if (plant === 'biomass' || plant === 'hydrogen') {
        skyG.addColorStop(0, dark ? '#0a221c' : '#bbf7d0');
        skyG.addColorStop(0.62, dark ? '#122b26' : '#ecfdf5');
        skyG.addColorStop(1, dark ? '#0f172a' : '#cbd5e1');
      } else {
        skyG.addColorStop(0, dark ? '#082036' : '#7dd3fc');
        skyG.addColorStop(0.64, dark ? '#0f2b42' : '#e0f2fe');
        skyG.addColorStop(1, dark ? '#111c2b' : '#cbd5e1');
      }
      ctx.fillStyle = skyG;
      ctx.beginPath(); ctx.roundRect(vpX, vpY, vpW, vpH, 9); ctx.fill();
      ctx.clip();

      const vx = (u) => vpX + u * vpW;
      const vy = (v) => vpY + v * vpH;
      const groundY = vy(0.87);
      studioArt.landscape(ctx,vpX,vpY,vpW,groundY-vpY,dark,.55);

      // Soft drifting atmospheric clouds & distant mountain horizon (for open-air scenes)
      if (plant !== 'hydrogen') {
        const cloudCol = dark ? 'rgba(226,232,240,0.06)' : 'rgba(255,255,255,0.48)';
        ctx.fillStyle = cloudCol;
        for (let ci = 0; ci < 3; ci++) {
          const cx = vpX + (((ci * 0.36 + animT * (0.012 + (plant === 'wind' ? rVal * 0.002 : 0))) % 1.24) - 0.12) * vpW;
          const cy = vy(0.14 + (ci % 2) * 0.11);
          const cw = 26 + ci * 9;
          ctx.beginPath();
          ctx.arc(cx, cy, cw * 0.42, 0, Math.PI * 2);
          ctx.arc(cx + cw * 0.38, cy - 3, cw * 0.50, 0, Math.PI * 2);
          ctx.arc(cx + cw * 0.78, cy + 1, cw * 0.36, 0, Math.PI * 2);
          ctx.fill();
        }
        if (plant !== 'wave' && plant !== 'tidal') {
          const mY = plant === 'geothermal' ? vy(0.56) : groundY;
          ctx.fillStyle = dark ? 'rgba(30,41,59,0.52)' : 'rgba(100,116,139,0.20)';
          ctx.beginPath();
          ctx.moveTo(vpX, mY);
          ctx.lineTo(vx(0.14), mY - vpH * 0.18);
          ctx.lineTo(vx(0.34), mY - vpH * 0.09);
          ctx.lineTo(vx(0.56), mY - vpH * 0.22);
          ctx.lineTo(vx(0.78), mY - vpH * 0.12);
          ctx.lineTo(vpX + vpW, mY - vpH * 0.16);
          ctx.lineTo(vpX + vpW, mY);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Reusable studio helper: Step-Up Substation Transformer + High-Voltage Pylon + Live Grid Energy Pulses
      const drawGridSubstation = (fromX, fromY, baseY) => {
        const subX = vx(0.84), subW = 24, subH = 26;
        const pyX = vx(0.925), pyTop = baseY - Math.min(vpH * 0.44, 118);
        const powerNorm = clamp(cur.P / 5000, 0.15, 1.0);

        // Underground/overhead feed bus from generator to step-up transformer
        ctx.strokeStyle = dark ? '#475569' : '#334155';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(fromX, fromY);
        ctx.lineTo(subX, baseY - 10);
        ctx.stroke();

        // Animated energy pulse travelling from plant to transformer
        const pulseT = (animT * (0.9 + powerNorm * 1.8)) % 1;
        const px1 = fromX + (subX - fromX) * pulseT;
        const py1 = fromY + (baseY - 10 - fromY) * pulseT;
        ctx.save();
        ctx.shadowColor = cur.color; ctx.shadowBlur = 9;
        ctx.fillStyle = cur.color;
        ctx.beginPath(); ctx.arc(px1, py1, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Concrete substation pad & finned steel step-up transformer
        ctx.fillStyle = dark ? '#334155' : '#64748b';
        ctx.fillRect(subX - 3, baseY - 4, subW + 6, 5);
        studioArt.metal(ctx,subX-6,baseY-2,subW+12,6);
        for(const x of [subX,subX+subW-7])studioArt.knurl(ctx,x,baseY+4,7,6);
      const trDrawn = drawSimSprite(ctx, 'substation_transformer', subX + subW * 0.5, baseY - 2, subW * 1.48, {
          maxH: subH + 14,
          anchorY: 'bottom',
        });
        if (!trDrawn) {
          const trG = ctx.createLinearGradient(subX, 0, subX + subW, 0);
          trG.addColorStop(0, '#334155'); trG.addColorStop(0.5, '#64748b'); trG.addColorStop(1, '#1e293b');
          ctx.fillStyle = trG;
          ctx.beginPath(); ctx.roundRect(subX, baseY - subH - 3, subW, subH, 3); ctx.fill();
          // Cooling radiator fins
          ctx.strokeStyle = 'rgba(203,213,225,0.45)'; ctx.lineWidth = 1;
          for (let fi = 4; fi < subW - 3; fi += 4) {
            ctx.beginPath(); ctx.moveTo(subX + fi, baseY - subH + 1); ctx.lineTo(subX + fi, baseY - 6); ctx.stroke();
          }
          // Ceramic HV bushings on top of transformer
          for (const bxOff of [6, 12, 18]) {
            ctx.fillStyle = '#d97706';
            ctx.fillRect(subX + bxOff - 1.5, baseY - subH - 10, 3, 7);
          }
        }

        // Steel Lattice High-Voltage Transmission Pylon
        ctx.strokeStyle = dark ? '#94a3b8' : '#475569';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pyX - 11, baseY); ctx.lineTo(pyX - 3, pyTop);
        ctx.moveTo(pyX + 11, baseY); ctx.lineTo(pyX + 3, pyTop);
        ctx.moveTo(pyX - 14, pyTop + 14); ctx.lineTo(pyX + 14, pyTop + 14);
        ctx.moveTo(pyX - 11, pyTop + 30); ctx.lineTo(pyX + 11, pyTop + 30);
        // Lattice cross braces
        for (let li = 0; li < 4; li++) {
          const yA = baseY - (li / 4) * (baseY - pyTop);
          const yB = baseY - ((li + 1) / 4) * (baseY - pyTop);
          const wA = 11 - (li / 4) * 8;
          const wB = 11 - ((li + 1) / 4) * 8;
          ctx.moveTo(pyX - wA, yA); ctx.lineTo(pyX + wB, yB);
          ctx.moveTo(pyX + wA, yA); ctx.lineTo(pyX - wB, yB);
        }
        ctx.stroke();

        // Live catenary power lines from transformer -> pylon -> offscreen grid
        ctx.strokeStyle = dark ? 'rgba(226,232,240,0.55)' : 'rgba(30,41,59,0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(subX + 12, baseY - subH - 10);
        ctx.quadraticCurveTo((subX + pyX) * 0.5, pyTop + 26, pyX - 13, pyTop + 14);
        ctx.moveTo(pyX + 13, pyTop + 14);
        ctx.quadraticCurveTo(vpX + vpW, pyTop + 22, vpX + vpW + 6, pyTop + 10);
        ctx.stroke();

        // Glowing grid-export indicator LED on pylon top
        const ledGlow = 0.55 + 0.45 * Math.sin(animT * (3 + powerNorm * 5));
        ctx.save();
        ctx.fillStyle = cur.color;
        ctx.globalAlpha = ledGlow;
        ctx.beginPath(); ctx.arc(pyX, pyTop - 2, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };

      // Top-left unit-array active LED indicator strip
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.82)';
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.28)' : 'rgba(15,23,42,0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(vpX + 9, vpY + 8, 18 + nUnits * 13 + 38, 19, 6); ctx.fill(); ctx.stroke();
      for (let ui = 0; ui < nUnits; ui++) {
        drawStatusLED(ctx, vpX + 19 + ui * 13, vpY + 17.5, 3.8, cur.color, true, dark);
      }
      ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
      drawRichText(ctx, `${nUnits} ÜNİTE`, vpX + 20 + nUnits * 13, vpY + 17.5, 8.0, '700', 'left');
      ctx.restore();

      const pool = Array.isArray(state.particles) ? state.particles : [];

      if (plant === 'wind') {
        const hillG = ctx.createLinearGradient(0, vy(0.74), 0, vpY + vpH);
        hillG.addColorStop(0, dark ? '#134e4a' : '#34d399');
        hillG.addColorStop(1, dark ? '#064e3b' : '#047857');
        ctx.fillStyle = hillG;
        ctx.beginPath();
        ctx.moveTo(vpX, vpY + vpH);
        ctx.lineTo(vpX, vy(0.83));
        ctx.quadraticCurveTo(vx(0.30), vy(0.75), vx(0.58), vy(0.82));
        ctx.quadraticCurveTo(vx(0.82), vy(0.86), vpX + vpW, vy(0.82));
        ctx.lineTo(vpX + vpW, vpY + vpH);
        ctx.closePath();
        ctx.fill();

        const bgPositions = [0.14, 0.25, 0.62, 0.72];
        for (let bi = 0; bi < Math.min(nUnits - 1, bgPositions.length); bi++) {
          const bx = vx(bgPositions[bi]);
          const bScale = bi % 2 === 0 ? 0.44 : 0.35;
          const bBaseY = vy(0.81);
          const bHubY = bBaseY - vpH * 0.35 * bScale;
          ctx.strokeStyle = dark ? 'rgba(203,213,225,0.45)' : 'rgba(71,85,105,0.42)';
          ctx.lineWidth = 3 * bScale;
          ctx.beginPath(); ctx.moveTo(bx, bBaseY); ctx.lineTo(bx, bHubY); ctx.stroke();
          ctx.save();
          ctx.translate(bx, bHubY);
          ctx.rotate(ang * (0.94 + bi * 0.04) + bi * 1.1);
          for (let k = 0; k < 3; k++) {
            ctx.rotate((Math.PI * 2) / 3);
            ctx.fillStyle = dark ? 'rgba(226,232,240,0.45)' : 'rgba(51,65,85,0.42)';
            ctx.beginPath();
            ctx.moveTo(0, 0); ctx.lineTo(-2.5 * bScale, -vpH * 0.14 * bScale);
            ctx.lineTo(0, -vpH * 0.28 * bScale); ctx.lineTo(2.5 * bScale, -vpH * 0.12 * bScale);
            ctx.closePath(); ctx.fill();
          }
          ctx.restore();
        }

        for (const p of pool) {
          const px = vx(p.x), py = vy(p.y);
          const inWake = p.x > 0.42 && Math.abs(p.y - 0.41) < 0.28;
          const streak = (14 + rVal * 2.1) * (inWake ? 0.55 : 1.0);
          ctx.strokeStyle = inWake
            ? (dark ? 'rgba(56,189,248,0.48)' : 'rgba(2,132,199,0.45)')
            : (dark ? 'rgba(186,230,253,0.42)' : 'rgba(14,165,233,0.38)');
          ctx.lineWidth = p.size * 0.85;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px - streak, py - p.vy * 28);
          ctx.quadraticCurveTo(px - streak * 0.4, py + (inWake ? Math.sin(animT * 7 + p.y * 20) * 4 : 0), px, py);
          ctx.stroke();
        }

        const sway = Math.sin(animT * 3.1) * (rVal / 15) * 2.2;
        const mastX = vx(0.42);
        const hubX = mastX + sway;
        const hubY = vy(0.41);
        const bladeR = Math.min(vpW * 0.22, vpH * 0.30);

        drawContactShadow(ctx, mastX, groundY + 2, 28, 5, 0.38);
        // Concrete anchor foundation collar
        ctx.fillStyle = '#475569';
        ctx.beginPath(); ctx.roundRect(mastX - 15, groundY - 6, 30, 8, [3, 3, 0, 0]); ctx.fill();

        const twG = ctx.createLinearGradient(mastX - 10, 0, mastX + 10, 0);
        twG.addColorStop(0, '#94a3b8'); twG.addColorStop(0.42, '#f8fafc'); twG.addColorStop(1, '#475569');
        ctx.fillStyle = twG;
        ctx.beginPath();
        ctx.moveTo(mastX - 10, groundY - 5); ctx.lineTo(mastX + 10, groundY - 5);
        ctx.lineTo(hubX + 4.5, hubY + 4); ctx.lineTo(hubX - 4.5, hubY + 4);
        ctx.closePath(); ctx.fill();
        // Service access door & tower section flange rings
        ctx.fillStyle = '#334155';
        ctx.beginPath(); ctx.roundRect(mastX - 3, groundY - 19, 6, 12, 2); ctx.fill();
        ctx.strokeStyle = 'rgba(51,65,85,0.35)'; ctx.lineWidth = 1;
        for (const fFrac of [0.33, 0.66]) {
          const fy = groundY - (groundY - hubY) * fFrac;
          const fw = 10 - fFrac * 5.2;
          ctx.beginPath(); ctx.moveTo(mastX - fw, fy); ctx.lineTo(mastX + fw, fy); ctx.stroke();
        }

        // Aerodynamic nacelle with aviation warning beacon
        const nacG = ctx.createLinearGradient(0, hubY - 8, 0, hubY + 8);
        nacG.addColorStop(0, '#475569'); nacG.addColorStop(1, '#1e293b');
        ctx.fillStyle = nacG;
        ctx.beginPath(); ctx.roundRect(hubX - 16, hubY - 8, 28, 15, 5); ctx.fill();
        const beaconOn = Math.sin(animT * 4.5) > 0;
        ctx.fillStyle = beaconOn ? '#ef4444' : '#7f1d1d';
        ctx.beginPath(); ctx.arc(hubX - 10, hubY - 10, 2.4, 0, Math.PI * 2); ctx.fill();

        if (omega > 1.8) {
          const blurAlpha = clamp((omega - 1.8) * 0.045, 0, 0.14);
          ctx.strokeStyle = dark ? `rgba(226,232,240,${blurAlpha})` : `rgba(148,163,184,${blurAlpha * 1.3})`;
          ctx.lineWidth = bladeR * 0.22;
          ctx.beginPath(); ctx.arc(hubX, hubY, bladeR * 0.72, 0, Math.PI * 2); ctx.stroke();
        }

        ctx.save();
        ctx.translate(hubX, hubY);
        ctx.rotate(ang);
        for (let i = 0; i < 3; i++) {
          ctx.rotate((Math.PI * 2) / 3);
          studioArt.rotorBlade(ctx,bladeR);
        }
        ctx.restore();

        const noseG = ctx.createRadialGradient(hubX - 2, hubY - 2, 1, hubX, hubY, 9);
        noseG.addColorStop(0, '#ffffff'); noseG.addColorStop(1, '#475569');
        ctx.fillStyle = noseG;
        ctx.beginPath(); ctx.arc(hubX, hubY, 8.5, 0, Math.PI * 2); ctx.fill();
        studioArt.collar(ctx,hubX,hubY,8.1,6);
        studioArt.dome(ctx,hubX,hubY,6.7,'#d9e5e6');

        drawGridSubstation(mastX + 12, groundY - 6, groundY);

      } else if (plant === 'solar') {
        const sunX = vx(0.74), sunY = vy(0.19);
        const sunR = 14 + rVal * 0.85;
        const glowG = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 3.8);
        glowG.addColorStop(0, 'rgba(253,224,71,0.95)');
        glowG.addColorStop(0.35, 'rgba(251,191,36,0.38)');
        glowG.addColorStop(1, 'rgba(251,191,36,0)');
        ctx.fillStyle = glowG;
        ctx.beginPath(); ctx.arc(sunX, sunY, sunR * 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();

        const sandG = ctx.createLinearGradient(0, groundY, 0, vpY + vpH);
        sandG.addColorStop(0, dark ? '#1e293b' : '#d6d3d1');
        sandG.addColorStop(1, dark ? '#0f172a' : '#a8a29e');
        ctx.fillStyle = sandG;
        ctx.fillRect(vpX, groundY, vpW, vpY + vpH - groundY);

        const pCx = vx(0.38), pCy = vy(0.65);
        const pw = Math.min(vpW * 0.48, 195), ph = Math.min(vpH * 0.26, 74);

        for (let lane = 0; lane < 4; lane++) {
          const tx = pCx - pw * 0.34 + lane * (pw * 0.22);
          const ty = pCy - ph * 0.15 + lane * 4;
          ctx.strokeStyle = 'rgba(251,191,36,0.22)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(sunX - 10, sunY + 10); ctx.lineTo(tx, ty); ctx.stroke();
        }
        for (const p of pool) {
          const lane = p.y % 4;
          const tx = pCx - pw * 0.34 + lane * (pw * 0.22);
          const ty = pCy - ph * 0.15 + lane * 4;
          const t = clamp(p.x, 0, 1);
          const px = (sunX - 10) + (tx - (sunX - 10)) * t;
          const py = (sunY + 10) + (ty - (sunY + 10)) * t;
          ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.arc(px, py, p.size, 0, Math.PI * 2); ctx.fill();
          if (t > 0.88) {
            const flash = (1 - t) / 0.12;
            ctx.fillStyle = `rgba(125,211,252,${0.70 * flash})`;
            ctx.beginPath(); ctx.arc(tx, ty, 7.5 * (1.2 - flash * 0.4), 0, Math.PI * 2); ctx.fill();
          }
        }

        drawContactShadow(ctx, pCx, groundY + 2, pw * 0.48, 6, 0.32);
        // DC->AC Inverter cabinet
        ctx.fillStyle = '#334155'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(vx(0.68), groundY - 26, 22, 26, 3); ctx.fill(); ctx.stroke();
        drawStatusLED(ctx, vx(0.68) + 11, groundY - 18, 2.8, PALETTE.amber, true, dark);

        const solarDrawn = drawSimSprite(ctx, 'solar_panel_array', pCx, groundY + 4, {
          targetW: Math.min(vpW * 0.52, 214),
          maxH: Math.max(groundY - vy(0.42), 96),
          anchorY: 'bottom',
        });
        if (!solarDrawn) {
          // Steel tracker pedestal fallback
          ctx.strokeStyle = '#64748b'; ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(pCx - pw * 0.24, pCy + ph * 0.38); ctx.lineTo(pCx - pw * 0.28, groundY);
          ctx.moveTo(pCx + pw * 0.22, pCy + ph * 0.42); ctx.lineTo(pCx + pw * 0.26, groundY);
          ctx.stroke();

          ctx.save();
          ctx.translate(pCx, pCy);
          ctx.rotate(-0.24);
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.roundRect(-pw * 0.5, -ph * 0.5, pw, ph, 5); ctx.fill(); ctx.stroke();

          const cellG = ctx.createLinearGradient(-pw * 0.5, -ph * 0.5, pw * 0.5, ph * 0.5);
          cellG.addColorStop(0, '#0c4a6e'); cellG.addColorStop(0.5, '#1d4ed8'); cellG.addColorStop(1, '#1e3a8a');
          ctx.fillStyle = cellG;
          ctx.fillRect(-pw * 0.47, -ph * 0.44, pw * 0.94, ph * 0.88);

          ctx.strokeStyle = 'rgba(186,230,253,0.45)'; ctx.lineWidth = 1;
          for (let gx = -3; gx <= 3; gx++) {
            ctx.beginPath(); ctx.moveTo((gx * pw * 0.47) / 4, -ph * 0.44); ctx.lineTo((gx * pw * 0.47) / 4, ph * 0.44); ctx.stroke();
          }
          for (let gy = -1; gy <= 1; gy++) {
            ctx.beginPath(); ctx.moveTo(-pw * 0.47, gy * ph * 0.22); ctx.lineTo(pw * 0.47, gy * ph * 0.22); ctx.stroke();
          }
          const glintX = ((animT * 0.45) % 1.4 - 0.2) * pw - pw * 0.5;
          ctx.fillStyle = 'rgba(255,255,255,0.18)';
          ctx.beginPath();
          ctx.moveTo(glintX, -ph * 0.44); ctx.lineTo(glintX + 22, -ph * 0.44);
          ctx.lineTo(glintX + 6, ph * 0.44); ctx.lineTo(glintX - 16, ph * 0.44);
          ctx.closePath(); ctx.fill();
          ctx.restore();
        }

        drawGridSubstation(vx(0.68) + 22, groundY - 12, groundY);

      } else if (plant === 'hydro') {
        const resTop = vy(0.28 + (15 - rVal) * 0.012);
        const damL = vx(0.32), damR = vx(0.50);
        const resG = ctx.createLinearGradient(0, resTop, 0, groundY);
        resG.addColorStop(0, '#0ea5e9'); resG.addColorStop(1, '#0369a1');
        ctx.fillStyle = resG;
        ctx.beginPath();
        ctx.moveTo(vpX, groundY + 30); ctx.lineTo(vpX, resTop);
        for (let u = 0; u <= 1; u += 0.1) {
          ctx.lineTo(vpX + u * (damL - vpX + 10), resTop + Math.sin(u * 10 + animT * 3.2) * 2.5);
        }
        ctx.lineTo(damL + 10, groundY + 30); ctx.closePath(); ctx.fill();

        const damG = ctx.createLinearGradient(damL, 0, damR + 14, 0);
        damG.addColorStop(0, '#64748b'); damG.addColorStop(0.5, '#cbd5e1'); damG.addColorStop(1, '#334155');
        ctx.fillStyle = damG;
        ctx.beginPath();
        ctx.moveTo(damL, vy(0.22)); ctx.lineTo(damL + 22, vy(0.22));
        ctx.lineTo(damR + 14, groundY); ctx.lineTo(damL, groundY);
        ctx.closePath(); ctx.fill();
        ctx.save();ctx.clip();
        studioArt.surface(ctx,'plaster',damL,vy(.22),damR-damL+14,groundY-vy(.22),.82);
        ctx.restore();
        studioArt.surface(ctx,'water',vpX,resTop,damL-vpX,groundY-resTop,.63);
        studioArt.metal(ctx,damL-3,vy(.22)-2,28,6);
        // Dam spillway parapet & inspection gallery lines
        ctx.strokeStyle = 'rgba(15,23,42,0.28)'; ctx.lineWidth = 1;
        for (const df of [0.38, 0.62]) {
          const dy = vy(0.22) + (groundY - vy(0.22)) * df;
          ctx.beginPath(); ctx.moveTo(damL + 2, dy); ctx.lineTo(damL + 22 + df * (damR - damL - 8), dy); ctx.stroke();
        }

        const penStart = { x: damL + 12, y: vy(0.46) };
        const turbX = vx(0.64), turbY = vy(0.77);
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 14; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(penStart.x, penStart.y); ctx.lineTo(turbX - 12, turbY - 8); ctx.stroke();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8;
        ctx.setLineDash([12, 8]); ctx.lineDashOffset = -animT * (26 + rVal * 5);
        ctx.beginPath(); ctx.moveTo(penStart.x, penStart.y); ctx.lineTo(turbX - 12, turbY - 8); ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#0284c7';
        ctx.fillRect(damR, groundY - 5, vx(0.80) - damR, vpY + vpH - groundY + 10);
        ctx.fillStyle = dark ? '#1e293b' : '#64748b';
        ctx.fillRect(vx(0.78), groundY - 2, vpX + vpW - vx(0.78), vpY + vpH - groundY + 6);

        for (const p of pool) {
          const px = vx(p.x), py = vy(p.y);
          const alpha = clamp(1 - p.life, 0, 1) * 0.85;
          ctx.fillStyle = `rgba(186,230,253,${alpha})`;
          ctx.beginPath(); ctx.arc(px, py, p.size, 0, Math.PI * 2); ctx.fill();
        }

        // Cutaway bronze/steel Pelton turbine housing
        const rTurb = Math.min(vpW * 0.082, 23);
        ctx.fillStyle = 'rgba(15,23,42,0.72)'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(turbX, turbY, rTurb + 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.save();ctx.translate(turbX,turbY);ctx.rotate(ang*1.7);
        studioArt.turbineRing(ctx,0,0,rTurb,12,(rTurb)*.72);
        studioArt.dome(ctx,0,0,(rTurb)*.246);
        ctx.restore();

        drawGridSubstation(turbX + rTurb + 4, turbY - 6, groundY);

      } else if (plant === 'geothermal') {
        const surfY = vy(0.56);
        const rockG = ctx.createLinearGradient(0, surfY, 0, vpY + vpH);
        rockG.addColorStop(0, dark ? '#44403c' : '#78716c');
        rockG.addColorStop(0.52, dark ? '#292524' : '#57534e');
        rockG.addColorStop(1, '#7c2d12');
        ctx.fillStyle = rockG;
        ctx.fillRect(vpX, surfY, vpW, vpY + vpH - surfY);
        // Surface grass crust
        ctx.fillStyle = dark ? '#14532d' : '#22c55e';
        ctx.fillRect(vpX, surfY - 3, vpW, 5);

        const magPulse = 0.85 + 0.15 * Math.sin(animT * 3.4);
        const magG = ctx.createRadialGradient(vx(0.30), vy(0.96), 8, vx(0.30), vy(0.96), vpW * 0.46);
        magG.addColorStop(0, `rgba(253,186,116,${0.94 * magPulse})`);
        magG.addColorStop(0.42, `rgba(234,88,12,${0.76 * magPulse})`);
        magG.addColorStop(1, 'rgba(124,45,18,0)');
        ctx.fillStyle = magG;
        ctx.fillRect(vpX, vy(0.72), vpW, vy(1.0) - vy(0.72));

        // Reinjection well & Production well with flanged wellheads
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(vx(0.14), surfY - 8); ctx.lineTo(vx(0.14), vy(0.86)); ctx.stroke();
        ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(vx(0.28), vy(0.88)); ctx.lineTo(vx(0.28), vy(0.40)); ctx.lineTo(vx(0.46), vy(0.40)); ctx.stroke();

        // Bolted stainless-steel cyclone flash separator
        const sepX = vx(0.28), sepY = vy(0.44);
        const sepDrawn = drawSimSprite(ctx, 'geothermal_separator', sepX, surfY + 1, 0, {
          targetH: Math.max(46, surfY - (sepY - 26)),
          anchorY: 'bottom',
        });
        if (!sepDrawn) {
          const sepG = ctx.createLinearGradient(sepX - 14, 0, sepX + 14, 0);
          sepG.addColorStop(0, '#475569'); sepG.addColorStop(0.5, '#cbd5e1'); sepG.addColorStop(1, '#334155');
          ctx.fillStyle = sepG; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.roundRect(sepX - 14, sepY - 22, 28, 36, 10); ctx.fill(); ctx.stroke();
        }

        // Turbine hall & condenser
        const hallX = vx(0.44), hallW = vpW * 0.30, hallH = surfY - vy(0.36);
        ctx.fillStyle = dark ? '#334155' : '#64748b';
        studioArt.turbineHall(ctx,hallX,vy(0.36),hallW,hallH);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.roundRect(hallX + 8, vy(0.40), hallW * 0.56, hallH * 0.66, 4); ctx.fill();

        const tx = hallX + 8 + hallW * 0.28, ty = vy(0.46);
        ctx.save();ctx.translate(tx,ty);ctx.rotate(ang*2);
        studioArt.turbineRing(ctx,0,0,Math.min(24,hallH*.26),12,(Math.min(24,hallH*.26))*.72);
        studioArt.dome(ctx,0,0,(Math.min(24,hallH*.26))*.246);
        ctx.restore();

        for (const p of pool) {
          const px = vx(p.x), py = vy(p.y);
          if (p.kind === 'well') {
            ctx.fillStyle = 'rgba(253,186,116,0.88)';
            ctx.beginPath(); ctx.arc(px, py, p.size, 0, Math.PI * 2); ctx.fill();
          } else {
            const rad = p.size * (0.85 + p.life * 1.45);
            const alpha = clamp(Math.sin(p.life * Math.PI), 0, 1) * 0.42;
            ctx.fillStyle = `rgba(241,245,249,${alpha})`;
            ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
          }
        }

        drawGridSubstation(hallX + hallW, surfY - 12, surfY);

      } else if (plant === 'biomass') {
        ctx.fillStyle = dark ? '#14532d' : '#4ade80';
        ctx.fillRect(vpX, groundY, vpW, vpY + vpH - groundY);

        // Agricultural feedstock hopper on far left
        ctx.fillStyle = '#78716c';
        ctx.beginPath();
        ctx.moveTo(vx(0.06), vy(0.64)); ctx.lineTo(vx(0.14), vy(0.64));
        ctx.lineTo(vx(0.12), groundY - 6); ctx.lineTo(vx(0.08), groundY - 6);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(vx(0.12), vy(0.76)); ctx.lineTo(vx(0.20), vy(0.72)); ctx.stroke();

        // Geodesic anaerobic biodigester dome
        const domeX = vx(0.28), domeR = Math.min(vpW * 0.15, 52);
        const bioDrawn = drawSimSprite(ctx, 'biodigester_dome', domeX, groundY + 2, domeR * 2.28, {
          maxH: domeR * 1.56,
          anchorY: 'bottom',
        });
        if (!bioDrawn) {
          const domeG = ctx.createRadialGradient(domeX - domeR * 0.25, groundY - domeR * 0.55, 6, domeX, groundY, domeR);
          domeG.addColorStop(0, '#4ade80'); domeG.addColorStop(0.65, '#15803d'); domeG.addColorStop(1, '#14532d');
          ctx.fillStyle = domeG;
          ctx.beginPath(); ctx.arc(domeX, groundY - 12, domeR, Math.PI, 0); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#334155';
          ctx.fillRect(domeX - domeR, groundY - 14, domeR * 2, 14);
          ctx.fillStyle = 'rgba(22,101,52,0.88)';
          ctx.beginPath(); ctx.roundRect(domeX - domeR * 0.55, groundY - domeR * 0.55, domeR * 1.1, domeR * 0.42, 6); ctx.fill();
        }

        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(domeX + domeR * 0.72, groundY - domeR * 0.52);
        ctx.lineTo(vx(0.50), groundY - domeR * 0.52);
        ctx.lineTo(vx(0.50), vy(0.64));
        ctx.stroke();

        const bx = vx(0.47), bw = vpW * 0.29, bh = groundY - vy(0.54);
        ctx.fillStyle = dark ? '#334155' : '#64748b';
        studioArt.turbineHall(ctx,bx,vy(.54),bw,bh);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.roundRect(bx + 8, vy(0.60), bw * 0.55, bh * 0.62, 4); ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.fillRect(vx(0.69), vy(0.30), 12, vy(0.55) - vy(0.30));

        const gx = bx + 8 + bw * 0.275, gy = vy(0.71);
        ctx.save();ctx.translate(gx,gy);ctx.rotate(ang*1.6);
        studioArt.turbineRing(ctx,0,0,Math.min(26,bh*.24),12,(Math.min(26,bh*.24))*.72);
        studioArt.dome(ctx,0,0,(Math.min(26,bh*.24))*.246);
        ctx.restore();

        for (const p of pool) {
          const px = vx(p.x), py = vy(p.y);
          if (p.kind === 'gas') {
            ctx.fillStyle = 'rgba(187,247,208,0.82)';
            ctx.beginPath(); ctx.arc(px, py, p.size, 0, Math.PI * 2); ctx.fill();
          } else {
            const rad = p.size * (0.8 + p.life * 1.35);
            const alpha = clamp(Math.sin(p.life * Math.PI), 0, 1) * 0.34;
            ctx.fillStyle = `rgba(226,232,240,${alpha})`;
            ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
          }
        }

        drawGridSubstation(bx + bw, groundY - 12, groundY);

      } else if (plant === 'wave') {
        const waveAmp = 5 + rVal * 1.15;
        const baseSeaY = vy(0.56);
        const waveAt = (u) => baseSeaY + waveProfile(u, animT, rVal);

        const seaG = ctx.createLinearGradient(0, baseSeaY - waveAmp, 0, vpY + vpH);
        seaG.addColorStop(0, '#0ea5e9'); seaG.addColorStop(0.45, '#0369a1'); seaG.addColorStop(1, '#082f49');
        ctx.fillStyle = seaG;
        ctx.beginPath();
        ctx.moveTo(vpX, vpY + vpH);
        for (let i = 0; i <= 40; i++) {
          const u = (i / 40) * 0.80;
          ctx.lineTo(vx(u), waveAt(u));
        }
        ctx.lineTo(vx(0.80), vpY + vpH);
        ctx.closePath(); ctx.fill();

        ctx.strokeStyle = 'rgba(224,242,254,0.85)'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const u = (i / 40) * 0.80;
          if (i === 0) ctx.moveTo(vx(u), waveAt(u)); else ctx.lineTo(vx(u), waveAt(u));
        }
        ctx.stroke();

        // Shore embankment on right for substation
        ctx.fillStyle = dark ? '#1e293b' : '#64748b';
        ctx.beginPath();
        ctx.moveTo(vx(0.76), vpY + vpH); ctx.lineTo(vx(0.80), vy(0.54));
        ctx.lineTo(vpX + vpW, vy(0.54)); ctx.lineTo(vpX + vpW, vpY + vpH);
        ctx.closePath(); ctx.fill();

        const buoyU = 0.42;
        const buoyX = vx(buoyU);
        const buoyY = waveAt(buoyU);
        const slope = (waveAt(buoyU + 0.02) - waveAt(buoyU - 0.02)) / (vpW * 0.04);
        const tilt = clamp(Math.atan(slope), -0.45, 0.45);

        // Seabed anchor block & hydraulic tether + subsea power cable to shore
        ctx.fillStyle = '#334155';
        ctx.fillRect(buoyX - 12, vpY + vpH - 12, 24, 12);
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(buoyX, vpY + vpH - 10); ctx.lineTo(buoyX, buoyY + 12); ctx.stroke();

        ctx.save();
        ctx.translate(buoyX, buoyY);
        ctx.rotate(tilt);
        const buoyDrawn = drawSimSprite(ctx, 'wave_buoy', 0, 16, 46, {
          maxH: 76,
          anchorY: 'bottom',
        });
        if (!buoyDrawn) {
          const buoyG = ctx.createLinearGradient(0, -12, 0, 12);
          buoyG.addColorStop(0, '#fbbf24'); buoyG.addColorStop(1, '#d97706');
          ctx.fillStyle = buoyG; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.roundRect(-24, -12, 48, 22, 8); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#1e293b';
          ctx.beginPath(); ctx.roundRect(-10, -32, 20, 22, 4); ctx.fill();
        }
        ctx.save(); ctx.translate(0, buoyDrawn ? -26 : -22); ctx.rotate(ang * 2.2);
        for (let k = 0; k < 4; k++) {
          ctx.rotate(Math.PI / 2);
          ctx.fillStyle = '#2dd4bf'; ctx.fillRect(-1.5, -7, 3, 7);
        }
        ctx.restore();
        ctx.restore();

        for (const p of pool) {
          if (p.kind === 'orb') {
            const ox = vx(p.x) + Math.cos(p.x * 10 - animT * (2.2 + rVal * 0.16)) * (waveAmp * 0.42);
            const oy = vy(p.y) + Math.sin(p.x * 10 - animT * (2.2 + rVal * 0.16)) * (waveAmp * 0.42);
            ctx.fillStyle = 'rgba(186,230,253,0.45)';
            ctx.beginPath(); ctx.arc(ox, oy, p.size, 0, Math.PI * 2); ctx.fill();
          } else {
            const alpha = clamp(1 - p.life, 0, 1) * 0.85;
            ctx.fillStyle = `rgba(224,242,254,${alpha})`;
            ctx.beginPath(); ctx.arc(vx(p.x), vy(p.y), p.size, 0, Math.PI * 2); ctx.fill();
          }
        }

        drawGridSubstation(buoyX + 12, vpY + vpH - 10, vy(0.54));

      } else if (plant === 'tidal') {
        const moonX = vx(0.70), moonY = vy(0.18);
        const mG = ctx.createRadialGradient(moonX - 3, moonY - 3, 2, moonX, moonY, 17);
        mG.addColorStop(0, '#fef9c3'); mG.addColorStop(0.8, '#e2e8f0'); mG.addColorStop(1, '#94a3b8');
        ctx.fillStyle = mG;
        ctx.beginPath(); ctx.arc(moonX, moonY, 15, 0, Math.PI * 2); ctx.fill();
        // Subtle lunar craters
        ctx.fillStyle = 'rgba(100,116,139,0.28)';
        ctx.beginPath(); ctx.arc(moonX - 4, moonY + 3, 3.2, 0, Math.PI * 2); ctx.arc(moonX + 5, moonY - 4, 2.2, 0, Math.PI * 2); ctx.fill();

        const tideShift = Math.sin(animT * 0.7) * 14;
        const leftSeaY = vy(0.45) - tideShift;
        const rightSeaY = vy(0.45) + tideShift;

        const seaG = ctx.createLinearGradient(0, vy(0.42), 0, vpY + vpH);
        seaG.addColorStop(0, '#0284c7'); seaG.addColorStop(1, '#082f49');
        ctx.fillStyle = seaG;
        ctx.fillRect(vpX, leftSeaY, vpW * 0.44, vpY + vpH - leftSeaY);
        ctx.fillRect(vx(0.44), rightSeaY, vpW * 0.36, vpY + vpH - rightSeaY);

        studioArt.surface(ctx,'water',vpX,leftSeaY,vpW*.41,groundY-leftSeaY,.5);
        studioArt.surface(ctx,'water',vx(.44),rightSeaY,vpW*.35,groundY-rightSeaY,.5);
        // Tidal barrage concrete dam wall with underwater Venturi sluice
        const damX = vx(0.41), damW = 26;
        ctx.fillStyle = '#475569';
        ctx.fillRect(damX, vy(0.32), damW, vy(0.58) - vy(0.32));
        ctx.fillRect(damX, vy(0.80), damW, vpY + vpH - vy(0.80));
        // Right shore wall for substation
        ctx.fillStyle = '#334155';
        ctx.fillRect(vx(0.79), vy(0.52), vpX + vpW - vx(0.79), vpY + vpH - vy(0.52));

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(vpX, groundY, vpW, vpY + vpH - groundY);

        studioArt.turbineHall(ctx,damX-11,vy(.28),damW+22,vy(.56)-vy(.28));
        studioArt.metal(ctx,damX,vy(.8),damW,groundY-vy(.8));
        const dir = Math.sin(animT * 0.7) >= 0 ? 1 : -1;
        for (const p of pool) {
          const px = vx(p.x), py = vy(p.y);
          ctx.strokeStyle = p.kind === 'cav' ? 'rgba(224,242,254,0.68)' : 'rgba(56,189,248,0.48)';
          ctx.lineWidth = p.size;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px - dir * (12 + rVal * 1.4), py);
          ctx.lineTo(px, py);
          ctx.stroke();
        }

        const turbX = damX + damW * 0.5, turbY = vy(0.69);
        ctx.save();ctx.translate(turbX,turbY);ctx.rotate(state.tidalAngle);
        studioArt.turbineRing(ctx,0,0,Math.min(20,vpH*.103),12,(Math.min(20,vpH*.103))*.72);
        studioArt.dome(ctx,0,0,(Math.min(20,vpH*.103))*.246);
        ctx.restore();

        drawGridSubstation(damX + damW, vy(0.42), vy(0.52));

      } else if (plant === 'hydrogen') {
        ctx.fillStyle = dark ? '#1e293b' : '#cbd5e1';
        ctx.fillRect(vpX, groundY, vpW, vpY + vpH - groundY);

        // Cryogenic H2 pressurized cylinder tank with brass valve
        const tankX = vx(0.16), tankY = vy(0.44), tankW = 36, tankH = groundY - vy(0.44);
        const h2Drawn = drawSimSprite(ctx, 'hydrogen_tank', tankX, groundY + 2, 0, {
          targetH: tankH + 14,
          anchorY: 'bottom',
        });
        if (!h2Drawn) {
          const tkG = ctx.createLinearGradient(tankX - tankW * 0.5, 0, tankX + tankW * 0.5, 0);
          tkG.addColorStop(0, '#0284c7'); tkG.addColorStop(0.45, '#7dd3fc'); tkG.addColorStop(1, '#0369a1');
          ctx.fillStyle = tkG;
          ctx.beginPath(); ctx.roundRect(tankX - tankW * 0.5, tankY, tankW, tankH, [16, 16, 4, 4]); ctx.fill();
          ctx.fillStyle = '#d97706';
          ctx.fillRect(tankX - 6, tankY - 8, 12, 8);
        }
        ctx.fillStyle = '#0f172a';
        drawRichText(ctx, 'H₂', tankX, tankY + tankH * 0.48, 11, '800', 'center');

        // PEM Fuel Cell Stack with anodized end-plates & bipolar plates
        const fcX = vx(0.38), fcY = vy(0.44), fcW = vpW * 0.24, fcH = groundY - vy(0.48);
        studioArt.fuelStack(ctx,fcX,fcY,fcW,fcH);
        for(const u of [.19,.78]){
          studioArt.metal(ctx,fcX+fcW*u-3,fcY+fcH,6,groundY-fcY-fcH);
          studioArt.metal(ctx,fcX+fcW*u-9,groundY-3,18,3);
        }
        studioArt.metal(ctx,tankX+5,vy(.65),fcX-tankX-5,6);
        // External gold electron busbar arch
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(fcX + fcW * 0.25, fcY);
        ctx.lineTo(fcX + fcW * 0.25, vy(0.24));
        ctx.lineTo(fcX + fcW * 0.75, vy(0.24));
        ctx.lineTo(fcX + fcW * 0.75, fcY);
        ctx.stroke();

        // Pure H2O vapor exhaust stack
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(fcX + fcW, vy(0.60));
        ctx.lineTo(vx(0.68), vy(0.60));
        ctx.lineTo(vx(0.68), vy(0.46));
        ctx.stroke();

        for (const p of pool) {
          if (p.kind === 'h2') {
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath(); ctx.arc(vx(p.x), vy(p.y), p.size, 0, Math.PI * 2); ctx.fill();
          } else if (p.kind === 'elec') {
            const ex = fcX + fcW * (0.25 + p.x * 0.50);
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(ex, vy(0.24), p.size, 0, Math.PI * 2); ctx.fill();
          } else {
            const rad = p.size * (0.75 + p.life * 1.4);
            const alpha = clamp(Math.sin(p.life * Math.PI), 0, 1) * 0.45;
            ctx.fillStyle = `rgba(224,242,254,${alpha})`;
            ctx.beginPath(); ctx.arc(vx(p.x), vy(p.y), rad, 0, Math.PI * 2); ctx.fill();
          }
        }

        drawGridSubstation(fcX + fcW, groundY - 12, groundY);

      } else if (plant === 'oil') {
        ctx.fillStyle = dark ? '#1e293b' : '#94a3b8';
        ctx.fillRect(vpX, groundY, vpW, vpY + vpH - groundY);

        const tkX = vx(0.11), tkW = vpW * 0.18, tkH = groundY - vy(0.56);
        const oilTankDrawn = drawSimSprite(ctx, 'oil_storage_tank', tkX + tkW * 0.5, groundY + 2, tkW * 1.16, {
          maxH: tkH * 1.14,
          anchorY: 'bottom',
        });
        if (!oilTankDrawn) {
          const tkG = ctx.createLinearGradient(tkX, 0, tkX + tkW, 0);
          tkG.addColorStop(0, '#475569'); tkG.addColorStop(0.45, '#cbd5e1'); tkG.addColorStop(1, '#334155');
          ctx.fillStyle = tkG;
          ctx.beginPath(); ctx.roundRect(tkX, vy(0.56), tkW, tkH, [6, 6, 0, 0]); ctx.fill();
          ctx.fillStyle = '#f97316';
          ctx.fillRect(tkX + 2, vy(0.68), tkW - 4, 6);
        }

        ctx.strokeStyle = '#334155'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(tkX + tkW, vy(0.76)); ctx.lineTo(vx(0.35), vy(0.76)); ctx.stroke();

        const bx = vx(0.34), bw = vpW * 0.27, bh = groundY - vy(0.52);
        ctx.fillStyle = dark ? '#334155' : '#475569';
        studioArt.turbineHall(ctx,bx,vy(.52),bw,bh);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.roundRect(bx + 8, vy(0.62), bw - 16, bh * 0.56, 4); ctx.fill();

        ctx.fillStyle = '#475569';
        ctx.fillRect(vx(0.65), vy(0.26), 14, groundY - vy(0.26));
        ctx.fillStyle = '#f97316';
        ctx.fillRect(vx(0.65), vy(0.30), 14, 7);

        for (const p of pool) {
          const px = vx(p.x), py = vy(p.y);
          if (p.kind === 'oil_flame') {
            ctx.fillStyle = 'rgba(251,146,60,0.90)';
            ctx.beginPath(); ctx.ellipse(px, py, p.size * 2.0, p.size * 0.9, 0, 0, Math.PI * 2); ctx.fill();
          } else {
            const rad = p.size * (0.8 + p.life * 1.5);
            const alpha = clamp(Math.sin(p.life * Math.PI), 0, 1) * 0.48;
            ctx.fillStyle = dark ? `rgba(148,163,184,${alpha})` : `rgba(71,85,105,${alpha})`;
            ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
          }
        }

        drawGridSubstation(bx + bw, groundY - 12, groundY);

      } else if (plant === 'natural_gas') {
        ctx.fillStyle = dark ? '#1e293b' : '#94a3b8';
        ctx.fillRect(vpX, groundY, vpW, vpY + vpH - groundY);

        const gx = vx(0.14), gw = vpW * 0.42, gh = groundY - vy(0.52);
        ctx.fillStyle = dark ? '#334155' : '#475569';
        studioArt.turbineHall(ctx,gx,vy(.52),gw,gh);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.roundRect(gx + gw * 0.24, vy(0.58), gw * 0.56, gh * 0.55, 5); ctx.fill();

        const hrsgDrawn = drawSimSprite(ctx, 'gas_turbine_unit', vx(0.66), groundY + 2, vpW * 0.25, {
          maxH: groundY - vy(0.24),
          anchorY: 'bottom',
        });
        if (!hrsgDrawn) {
          ctx.fillStyle = '#475569';
          ctx.beginPath(); ctx.roundRect(vx(0.59), vy(0.42), vpW * 0.18, groundY - vy(0.42), [4, 4, 0, 0]); ctx.fill();
          ctx.fillStyle = '#64748b';
          ctx.fillRect(vx(0.67), vy(0.26), 14, vy(0.43) - vy(0.26));
        }

        for (const p of pool) {
          const px = vx(p.x), py = vy(p.y);
          if (p.kind === 'flame') {
            ctx.fillStyle = 'rgba(96,165,250,0.88)';
            ctx.beginPath(); ctx.ellipse(px, py, p.size * 2.2, p.size * 0.9, 0, 0, Math.PI * 2); ctx.fill();
          } else {
            const rad = p.size * (0.8 + p.life * 1.35);
            const alpha = clamp(Math.sin(p.life * Math.PI), 0, 1) * 0.30;
            ctx.fillStyle = `rgba(226,232,240,${alpha})`;
            ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
          }
        }

        const cx = vx(0.21), cy = vy(0.68);
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang * 2.4);
        for (let k = 0; k < 8; k++) {
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#60a5fa'; ctx.fillRect(-1.8, -14, 3.6, 14);
        }
        ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        drawGridSubstation(vx(0.77), groundY - 12, groundY);

      } else if (plant === 'nuclear') {
        ctx.fillStyle = dark ? '#1e293b' : '#94a3b8';
        ctx.fillRect(vpX, groundY, vpW, vpY + vpH - groundY);

        const ctCx = vx(0.67), ctTopY = vy(0.42);
        for (const p of pool) {
          if (p.kind !== 'steam') continue;
          const px = vx(p.x), py = vy(p.y);
          const rad = p.size * (0.85 + p.life * 1.55);
          const alpha = clamp(Math.sin(p.life * Math.PI), 0, 1) * 0.44;
          ctx.fillStyle = `rgba(248,250,252,${alpha})`;
          ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
        }

        const domeX = vx(0.26), domeR = Math.min(vpW * 0.15, 50);
        const domeG = ctx.createLinearGradient(domeX - domeR, 0, domeX + domeR, 0);
        domeG.addColorStop(0, '#64748b'); domeG.addColorStop(0.45, '#cbd5e1'); domeG.addColorStop(1, '#334155');
        ctx.fillStyle = domeG;
        ctx.beginPath();
        ctx.arc(domeX, vy(0.56), domeR, Math.PI, 0);
        ctx.lineTo(domeX + domeR, groundY);
        ctx.lineTo(domeX - domeR, groundY);
        ctx.closePath(); ctx.fill();

        ctx.save();ctx.clip();
        studioArt.surface(ctx,'plaster',domeX-domeR,vy(.56)-domeR,domeR*2,groundY-vy(.56)+domeR,.61);
        for(let k=0;k<7;k++)studioArt.metal(ctx,domeX-domeR,vy(.56)+k*(groundY-vy(.56))/7,2*domeR,2);
        ctx.restore();
        studioArt.metal(ctx,domeX-domeR-3,vy(.56),2*domeR+6,5);
        const coreW = domeR * 0.92, coreH = (groundY - vy(0.56)) * 0.72;
        const coreX = domeX - coreW * 0.5, coreY = vy(0.62);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.roundRect(coreX, coreY, coreW, coreH, 8); ctx.fill();

        const glowA = 0.35 + (rVal / 15) * 0.55;
        const cherG = ctx.createRadialGradient(domeX, coreY + coreH * 0.62, 3, domeX, coreY + coreH * 0.62, coreW * 0.75);
        cherG.addColorStop(0, `rgba(192,132,252,${glowA})`);
        cherG.addColorStop(0.5, `rgba(56,189,248,${glowA * 0.75})`);
        cherG.addColorStop(1, 'rgba(15,23,42,0)');
        ctx.fillStyle = cherG;
        ctx.fillRect(coreX + 3, coreY + 3, coreW - 6, coreH - 6);

        const rodDrop = (1 - (rVal - 3) / 12) * (coreH * 0.48);
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2.6;
        for (const off of [-0.24, 0, 0.24]) {
          ctx.beginPath();
          ctx.moveTo(domeX + coreW * off, coreY + 4);
          ctx.lineTo(domeX + coreW * off, coreY + 14 + rodDrop);
          ctx.stroke();
        }

        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(domeX + domeR - 2, vy(0.72));
        ctx.lineTo(ctCx - 24, vy(0.72));
        ctx.stroke();
        for (const p of pool) {
          if (p.kind !== 'coolant') continue;
          const cxLoop = (domeX + domeR) + p.x * (ctCx - 24 - (domeX + domeR));
          ctx.fillStyle = '#c084fc';
          ctx.beginPath(); ctx.arc(cxLoop, vy(0.72), p.size, 0, Math.PI * 2); ctx.fill();
        }

        const towerDrawn = drawSimSprite(ctx, 'nuclear_cooling_tower', ctCx, groundY + 2, 74, {
          maxH: groundY - ctTopY + 8,
          anchorY: 'bottom',
        });
        if (!towerDrawn) {
          const ctG = ctx.createLinearGradient(ctCx - 30, 0, ctCx + 30, 0);
          ctG.addColorStop(0, '#475569'); ctG.addColorStop(0.45, '#94a3b8'); ctG.addColorStop(1, '#1e293b');
          ctx.fillStyle = ctG;
          ctx.beginPath();
          ctx.moveTo(ctCx - 30, groundY);
          ctx.quadraticCurveTo(ctCx - 15, (groundY + ctTopY) * 0.5, ctCx - 19, ctTopY);
          ctx.lineTo(ctCx + 19, ctTopY);
          ctx.quadraticCurveTo(ctCx + 15, (groundY + ctTopY) * 0.5, ctCx + 30, groundY);
          ctx.closePath(); ctx.fill();
        }

        drawGridSubstation(ctCx + 24, groundY - 12, groundY);

      } else {
        ctx.fillStyle = dark ? '#1e293b' : '#94a3b8';
        ctx.fillRect(vpX, groundY, vpW, vpY + vpH - groundY);

        const stackX = vx(0.20), stackTopY = vy(0.24);
        const ctCx = vx(0.67), ctTopY = vy(0.44);
        for (const p of pool) {
          const px = vx(p.x), py = vy(p.y);
          const rad = p.size * (0.8 + p.life * 1.55);
          const alpha = clamp(Math.sin(p.life * Math.PI), 0, 1) * (p.kind === 'flue' ? 0.52 : 0.36);
          ctx.fillStyle = p.kind === 'flue'
            ? (dark ? `rgba(148,163,184,${alpha})` : `rgba(71,85,105,${alpha})`)
            : `rgba(241,245,249,${alpha})`;
          ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
        }

        const chimDrawn = drawSimSprite(ctx, 'industrial_chimney', stackX, groundY + 2, 0, {
          targetH: groundY - stackTopY + 6,
          anchorY: 'bottom',
        });
        if (!chimDrawn) {
          const stG = ctx.createLinearGradient(stackX - 10, 0, stackX + 10, 0);
          stG.addColorStop(0, '#64748b'); stG.addColorStop(0.5, '#cbd5e1'); stG.addColorStop(1, '#334155');
          ctx.fillStyle = stG;
          ctx.beginPath();
          ctx.moveTo(stackX - 11, groundY); ctx.lineTo(stackX + 11, groundY);
          ctx.lineTo(stackX + 6, stackTopY); ctx.lineTo(stackX - 6, stackTopY);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(stackX - 7, stackTopY + 8, 14, 7);
          ctx.fillRect(stackX - 8, stackTopY + 23, 16, 7);
        }

        const bhX = vx(0.29), bhW = vpW * 0.26, bhH = groundY - vy(0.52);
        ctx.fillStyle = dark ? '#334155' : '#475569';
        studioArt.turbineHall(ctx,bhX,vy(.52),bhW,bhH);
        const flameFlicker = 0.8 + 0.2 * Math.sin(animT * 14);
        const fG = ctx.createRadialGradient(bhX + bhW * 0.5, vy(0.75), 2, bhX + bhW * 0.5, vy(0.75), bhW * 0.42);
        fG.addColorStop(0, `rgba(254,240,138,${0.95 * flameFlicker})`);
        fG.addColorStop(0.5, `rgba(249,115,22,${0.85 * flameFlicker})`);
        fG.addColorStop(1, 'rgba(239,68,68,0)');
        ctx.fillStyle = fG;
        ctx.beginPath(); ctx.roundRect(bhX + bhW * 0.16, vy(0.64), bhW * 0.68, bhH * 0.52, 4); ctx.fill();

        const ctDrawn = drawSimSprite(ctx, 'nuclear_cooling_tower', ctCx, groundY + 2, 74, {
          maxH: groundY - ctTopY + 8,
          anchorY: 'bottom',
        });
        if (!ctDrawn) {
          const ctG = ctx.createLinearGradient(ctCx - 30, 0, ctCx + 30, 0);
          ctG.addColorStop(0, '#475569'); ctG.addColorStop(0.45, '#94a3b8'); ctG.addColorStop(1, '#1e293b');
          ctx.fillStyle = ctG;
          ctx.beginPath();
          ctx.moveTo(ctCx - 30, groundY);
          ctx.quadraticCurveTo(ctCx - 15, (groundY + ctTopY) * 0.5, ctCx - 19, ctTopY);
          ctx.lineTo(ctCx + 19, ctTopY);
          ctx.quadraticCurveTo(ctCx + 15, (groundY + ctTopY) * 0.5, ctCx + 30, groundY);
          ctx.closePath(); ctx.fill();
        }

        drawGridSubstation(ctCx + 24, groundY - 12, groundY);
      }
      ctx.restore();

      // 3) RIGHT STAGE: Twin Anodized OLED Readouts + 12-Source SCADA Comparison Panel
      const rx = vpX + vpW + 14;
      const oledH = clamp(vpH * 0.22, 56, 72);
      const halfW = (rightW - 8) * 0.5;

      drawDigitalMeter(ctx, rx, vpY, halfW, oledH, {
        title: 'ÇIKIŞ GÜCÜ',
        value: fmt(cur.P / 1000, 2),
        unit: 'MW',
        sub: `${fmt(cur.P, 0)} kW`,
        accent: cur.color,
        dark,
        ledOn: true,
        radius: 9
      });
      drawDigitalMeter(ctx, rx + halfW + 8, vpY, halfW, oledH, {
        title: 'VERİM / CO₂',
        value: `%${cur.eta}`,
        unit: '',
        sub: cur.co2 > 0 ? `${cur.co2} g/kWh` : '0 g/kWh',
        accent: cur.co2 >= 400 ? PALETTE.red : (cur.co2 > 0 ? PALETTE.amber : PALETTE.emerald),
        dark,
        ledOn: true,
        radius: 9
      });

      const compY = vpY + oledH + 8;
      const compH = Math.max(130, vpH - oledH - 8);
      const maxP = Math.max(500, ...all.map((item) => item.P));

      ctx.save();
      drawInstrumentCase(lab, rx, compY, rightW, compH, 10);
      ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
      drawRichText(ctx, '12 ELEKTRİK ÜRETİM YÖNTEMİ', rx + rightW * 0.5, compY + 12, compact ? 6.8 : 8.0, '700', 'center');

      const topPad = 21;
      const rowH = (compH - topPad - 6) / all.length;
      const nameColW = clamp(rightW * 0.30, 62, 86);
      const valColW = clamp(rightW * 0.30, 64, 88);
      const barStartX = rx + 16 + nameColW;
      const barMaxW = Math.max(24, rightW - (barStartX - rx) - valColW - 8);

      all.forEach((item, i) => {
        const yy = compY + topPad + (i + 0.5) * rowH;
        const selected = item.key === plant;
        const barCol = item.color;
        if (i === 8) {
          ctx.strokeStyle = dark ? 'rgba(148,163,184,0.28)' : 'rgba(15,23,42,0.18)';
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(rx + 8, compY + topPad + i * rowH);
          ctx.lineTo(rx + rightW - 8, compY + topPad + i * rowH);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (selected) {
          ctx.fillStyle = rgbaFromHex(barCol, dark ? 0.25 : 0.14);
          ctx.strokeStyle = barCol;
          ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.roundRect(rx + 5, yy - rowH * 0.45, rightW - 10, rowH * 0.90, 4); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = item.isRen ? PALETTE.emerald : (item.key === 'nuclear' ? '#c084fc' : PALETTE.red);
        ctx.beginPath(); ctx.arc(rx + 11, yy, 2.4, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = dark ? '#f1f5f9' : '#0f172a';
        const fontSz = compact ? 7.0 : (rowH >= 20 ? 8.3 : 7.6);
        drawRichText(ctx, item.name, rx + 17, yy, fontSz, selected ? '800' : '600', 'left');

        const valW = Math.max(3, barMaxW * (item.P / maxP));
        ctx.fillStyle = dark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.10)';
        ctx.beginPath(); ctx.roundRect(barStartX, yy - 2.5, barMaxW, 5, 2.5); ctx.fill();
        ctx.fillStyle = barCol;
        ctx.beginPath(); ctx.roundRect(barStartX, yy - 2.5, valW, 5, 2.5); ctx.fill();

        ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
        drawRichText(ctx, `${fmt(item.P / 1000, 2)} MW · %${item.eta}`, rx + rightW - 8, yy, fontSz - 0.5, '700', 'right');
      });
      ctx.restore();

      // 4) Docked Bottom Telemetry Footer
      const f = L.footer;
      ctx.save();
      ctx.fillStyle = dark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.12)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(f.x, f.y, f.w, f.h, 10); ctx.fill(); ctx.stroke();

      const dailyMWh = (cur.P * 24) / 1000;
      const cols = [
        { k: 'KAYNAK TÜRÜ', v: cur.renewable, col: plant === 'hydrogen' ? cur.color : cur.isRen ? PALETTE.emerald : (plant === 'nuclear' ? '#c084fc' : PALETTE.red) },
        { k: 'KAYNAK GİRDİSİ', v: cur.resText, col: cur.color },
        { k: 'ÜNİTE SAYISI', v: `${nUnits} adet`, col: PALETTE.cyan },
        { k: 'GÜNLÜK ÜRETİM', v: `${fmt(dailyMWh, 1)} MWh`, col: PALETTE.amber }
      ];
      const colW = f.w / cols.length;
      cols.forEach((item, idx) => {
        const cxCol = f.x + idx * colW + colW * 0.5;
        if (idx > 0) {
          ctx.strokeStyle = dark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.10)';
          ctx.beginPath(); ctx.moveTo(f.x + idx * colW, f.y + 8); ctx.lineTo(f.x + idx * colW, f.y + f.h - 8); ctx.stroke();
        }
        ctx.fillStyle = dark ? '#94a3b8' : '#64748b';
        drawRichText(ctx, item.k, cxCol, f.y + 15, compact ? 7.4 : 8.4, '700', 'center');
        ctx.fillStyle = dark ? item.col : (item.col === PALETTE.amber ? '#b45309' : item.col === PALETTE.cyan ? '#0e7490' : item.col);
        drawRichText(ctx, item.v, cxCol, f.y + 34, compact ? 8.2 : 9.8, '700', 'center');
      });
      ctx.restore();

      const resW = lab.toWorld(vpX + vpW * 0.44, vpY + vpH * 0.42);
      lab.registerScrubHandle(
        'plant_resource',
        resW.x,
        resW.y,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.resource;
          state.resource = clamp(Math.round((base + dxPx / 16) * 2) / 2, 3, 15);
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ Kaynak şiddeti', getValue: () => state.resource }
      );
      const unitW = lab.toWorld(vpX + vpW * 0.44, vpY + vpH * 0.72);
      lab.registerScrubHandle(
        'plant_units',
        unitW.x,
        unitW.y,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.units;
          state.units = clamp(Math.round(base - dyPx / 36), 1, 5);
          state.syncUI?.();
        },
        { radius: 20, color: PALETTE.emerald, axis: 'y', hint: '↕ Ünite sayısı', getValue: () => state.units }
      );
    },
    measure(state) {
      const meta = calcPlant(state.plant, state.resource, state.units);
      const calc = r => calcPlant(state.plant, r, state.units).P;
      const P = meta.P;
      const dailyMWh = (P * 24) / 1000;
      return {
        metrics: [
          { label: 'Çıkış Gücü', value: fmt(P, 0), unit: 'kW' },
          { label: 'Verim', value: fmt(meta.eta, 0), unit: '%' },
          { label: 'Karbon Salımı', value: fmt(meta.co2, 0), unit: 'g/kWh' },
          { label: 'Günlük Üretim', value: fmt(dailyMWh, 1), unit: 'MWh' },
          { label: 'Kaynak Türü', value: meta.renewable, unit: '' },
          { label: 'Ünite Sayısı', value: fmt(state.units, 0), unit: 'adet' }
        ],
        headers: ['Santral', 'Şiddet', 'Ünite', 'P (kW)', 'Verim (%)', 'CO₂ (g/kWh)'],
        row: [
          meta.name,
          fmt(state.resource, 1),
          fmt(state.units, 0),
          fmt(P, 0),
          fmt(meta.eta, 0),
          fmt(meta.co2, 0)
        ],
        plot: {
          title: 'Santral Güç Eğrisi',
          xLabel: 'Kaynak Şiddeti',
          yLabel: 'Güç (kW)',
          xMin: 0,
          xMax: 15,
          yMin: 0,
          yMax: Math.max(500, calc(15) * 1.1),
          color: meta.color,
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
    title: 'Elektrik Yükünün Hareketi ve Akım',
    skill: 'FBAB8 • Mikroskobik Yük Taşıyıcıları ve Akım Yönü',
    outcome: 'Metal iletkenlerde serbest elektronların sürüklenme hareketini ve elektrolit sıvılarda pozitif-negatif iyonların zıt yönlü hareketini elektrik akımıyla ilişkilendirir.',
    context: 'Bakır bir tel içindeki elektron sürüklenme hızı (v_d) ile tuzlu su (NaCl) elektrolit kabındaki katyon ve anyon göçünü mikroskobik düzeyde karşılaştırmak.',
    steps: [
      'Tahmin Et: Düğmeye bastığında lamba anında yanıyorsa metal teldeki elektronlar ışık hızıyla mı ilerler? Sıvı elektrolitte yükü ne taşır?',
      'Gözle: Metal iletken ve iyonik sıvı ortamlarını seç; gerilim ve direnci değiştirerek negatif/pozitif taşıyıcıların hareket yönlerini ve akımı incele.',
      'Açıkla: Geleneksel akım yönü ile elektronların ve iyonların hareket yönlerini ayırt et; sürüklenme hızı ile elektrik alanı etkisini karşılaştır.'
    ],
    misconception: 'Metal telde elektrik akımı ışık hızıyla giden elektronlardan oluşur yanılgısı; elektrik alanı çok hızlı yayılır ancak elektronların sürüklenme hızı v_d saniyede milimetrenin kesri kadardır.',
    boundary: 'Bakır tel için kesit alanı A = 1 mm² ve serbest elektron yoğunluğu n = 8.5×10²⁸ m⁻³ alınmıştır.',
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
      state.electricalJ = 0;
    },
    update(state, dt) {
      const I = state.V / state.R;
      state.electricalJ += state.V * I * dt;
      state.phase += dt * I * 0.55;
    },
    render2D(lab, state) {
      lab.setView(0, 0, 22);
      lab.drawStudioBay({ mode: 'em' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const I = state.V / state.R;

      // Top battery terminals (+ on left, - on right)
      const pL = lab.toScreen(-8.2, 0);
      const pR = lab.toScreen(8.2, 0);
      const isDark = lab.isDark;
      const compactWire = lab.width < 520;
      const drawEllipse = (cx, cy, rx, ry) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(Math.max(0.01, rx), Math.max(0.01, ry));
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.restore();
      };
      const drawBadgePill = (text, x, y, textColor, align = 'center', fontSize = 11.2, borderColor = null) => {
        ctx.save();
        ctx.font = `700 ${fontSize}px "Inter", system-ui, sans-serif`;
        const tw = typeof ctx.measureText === 'function' ? ctx.measureText(text).width : text.length * fontSize * 0.6;
        const padX = compactWire ? 7 : 9;
        const bh = fontSize + 9;
        const bw = Math.max(24, tw + padX * 2);
        const bx = align === 'left' ? x : align === 'right' ? x - bw : x - bw * 0.5;
        const by = y - bh * 0.5;
        ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.36)' : 'rgba(15, 23, 42, 0.12)';
        ctx.shadowBlur = 7;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.82)' : 'rgba(255, 255, 255, 0.88)';
        ctx.strokeStyle = borderColor || (isDark ? 'rgba(148, 163, 184, 0.32)' : 'rgba(100, 116, 139, 0.28)');
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, Math.min(9, bh * 0.5));
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.stroke();
        ctx.fillStyle = textColor;
        drawRichText(ctx, text, bx + bw * 0.5, y + 0.3, fontSize, '700', 'center');
        ctx.restore();
      };

      // Subtle ambient studio glow behind the conduction apparatus
      ctx.save();
      const midX = (pL.x + pR.x) * 0.5;
      const midY = pL.y;
      const ambR = Math.max(40, (pR.x - pL.x) * 0.58);
      const ambGrad = ctx.createRadialGradient(midX, midY, ambR * 0.08, midX, midY, ambR);
      if (state.medium === 'metal') {
        ambGrad.addColorStop(0, isDark ? 'rgba(245, 158, 11, 0.14)' : 'rgba(217, 119, 6, 0.10)');
        ambGrad.addColorStop(0.55, isDark ? 'rgba(59, 130, 246, 0.07)' : 'rgba(59, 130, 246, 0.05)');
      } else {
        ambGrad.addColorStop(0, isDark ? 'rgba(6, 182, 212, 0.16)' : 'rgba(14, 165, 233, 0.11)');
        ambGrad.addColorStop(0.58, isDark ? 'rgba(16, 185, 129, 0.06)' : 'rgba(6, 182, 212, 0.04)');
      }
      ambGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = ambGrad;
      ctx.fillRect(midX - ambR, midY - ambR * 0.65, ambR * 2, ambR * 1.3);
      ctx.restore();

      // Conventional Current Arrow I (always Left + -> Right -)
      lab.drawVector(-3.0, 4.4, 6.0, 0, { color: PALETTE.amber, label: 'I' });

      const iNorm = clamp(I / 12, 0, 1);

      if (state.medium === 'metal') {
        // 3D Cylindrical Metallic Copper Wire Cutaway with Specular Ribbons & Terminal Clamp Collars
        const pTL = lab.toScreen(-8.0, 2.4);
        const pBR = lab.toScreen(8.0, -2.4);
        const cylW = Math.max(20, pBR.x - pTL.x);
        const cylH = Math.max(20, pBR.y - pTL.y);
        const cylR = Math.min(18, cylH * 0.22);
        const clampW = Math.max(12, Math.min(26, cylW * 0.042));

        ctx.save();
        // Ground contact shadow ellipse underneath copper conductor
        const shGrad = ctx.createRadialGradient(midX, pBR.y + 13, 6, midX, pBR.y + 13, cylW * 0.52);
        shGrad.addColorStop(0, isDark ? 'rgba(0, 0, 0, 0.52)' : 'rgba(15, 23, 42, 0.24)');
        shGrad.addColorStop(0.7, isDark ? 'rgba(0, 0, 0, 0.18)' : 'rgba(15, 23, 42, 0.08)');
        shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = shGrad;
        drawEllipse(midX, pBR.y + 13, cylW * 0.52, Math.max(6, cylH * 0.11));
        ctx.fill();

        // Outer metallic feed bus leads extending into clamps
        const leadH = Math.max(8, cylH * 0.16);
        for (const [lx, lw, c0, c1] of [
          [pTL.x - clampW - 22, 24, '#7f1d1d', '#ef4444'],
          [pBR.x + clampW - 2, 24, '#1e3a8a', '#3b82f6'],
        ]) {
          const lg = ctx.createLinearGradient(0, midY - leadH * 0.5, 0, midY + leadH * 0.5);
          lg.addColorStop(0, c0);
          lg.addColorStop(0.35, c1);
          lg.addColorStop(1, c0);
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.roundRect(lx, midY - leadH * 0.5, lw, leadH, 4);
          ctx.fill();
        }

        // Main cylindrical copper body with elevation shadow
        ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(120, 53, 15, 0.26)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 6;
        const cuGrad = ctx.createLinearGradient(0, pTL.y, 0, pBR.y);
        cuGrad.addColorStop(0, isDark ? 'rgba(120, 53, 15, 0.88)' : 'rgba(146, 64, 14, 0.72)');
        cuGrad.addColorStop(0.14, isDark ? 'rgba(217, 119, 6, 0.58)' : 'rgba(245, 158, 11, 0.48)');
        cuGrad.addColorStop(0.28, isDark ? 'rgba(253, 230, 138, 0.28)' : 'rgba(254, 243, 199, 0.54)');
        cuGrad.addColorStop(0.52, isDark ? 'rgba(30, 20, 14, 0.78)' : 'rgba(255, 247, 237, 0.58)');
        cuGrad.addColorStop(0.82, isDark ? 'rgba(146, 64, 14, 0.56)' : 'rgba(180, 83, 9, 0.44)');
        cuGrad.addColorStop(1, isDark ? 'rgba(69, 26, 3, 0.92)' : 'rgba(120, 53, 15, 0.76)');
        ctx.fillStyle = cuGrad;
        ctx.beginPath();
        ctx.roundRect(pTL.x, pTL.y, cylW, cylH, cylR);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        // Clipped interior cutaway sheen, horizontal copper wall rims & faint E-field chevrons
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(pTL.x, pTL.y, cylW, cylH, cylR);
        ctx.clip();

        // Top and bottom thick brushed copper cutaway walls
        const wallH = Math.max(6, cylH * 0.085);
        const topWall = ctx.createLinearGradient(0, pTL.y, 0, pTL.y + wallH);
        topWall.addColorStop(0, '#92400e');
        topWall.addColorStop(0.45, '#fcd34d');
        topWall.addColorStop(1, '#b45309');
        ctx.fillStyle = topWall;
        ctx.fillRect(pTL.x, pTL.y, cylW, wallH);

        const botWall = ctx.createLinearGradient(0, pBR.y - wallH, 0, pBR.y);
        botWall.addColorStop(0, '#b45309');
        botWall.addColorStop(0.5, '#78350f');
        botWall.addColorStop(1, '#451a03');
        ctx.fillStyle = botWall;
        ctx.fillRect(pTL.x, pBR.y - wallH, cylW, wallH);

        // Specular glossy highlight ribbons
        const specGrad = ctx.createLinearGradient(0, pTL.y + wallH + 2, 0, pTL.y + wallH + cylH * 0.22);
        specGrad.addColorStop(0, isDark ? 'rgba(254, 243, 199, 0.28)' : 'rgba(255, 255, 255, 0.62)');
        specGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = specGrad;
        ctx.fillRect(pTL.x, pTL.y + wallH + 2, cylW, cylH * 0.22);

        // Soft diagonal studio glass reflection streak
        ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(255, 255, 255, 0.22)';
        ctx.beginPath();
        ctx.moveTo(pTL.x + cylW * 0.16, pTL.y);
        ctx.lineTo(pTL.x + cylW * 0.28, pTL.y);
        ctx.lineTo(pTL.x + cylW * 0.14, pBR.y);
        ctx.lineTo(pTL.x + cylW * 0.02, pBR.y);
        ctx.closePath();
        ctx.fill();

        // Faint directional electric field (E: + -> -) guide chevrons
        if (I > 0.05) {
          ctx.strokeStyle = isDark ? 'rgba(251, 191, 36, 0.13)' : 'rgba(180, 83, 9, 0.14)';
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (let ex = -5.2; ex <= 5.3; ex += 2.6) {
            for (const ey of [-1.2, 0, 1.2]) {
              const ep = lab.toScreen(ex, ey);
              ctx.beginPath();
              ctx.moveTo(ep.x - 10, ep.y);
              ctx.lineTo(ep.x + 8, ep.y);
              ctx.moveTo(ep.x + 3, ep.y - 4.5);
              ctx.lineTo(ep.x + 8.5, ep.y);
              ctx.lineTo(ep.x + 3, ep.y + 4.5);
              ctx.stroke();
            }
          }
        }

        // Subtle interstitial crystal lattice connector lines
        ctx.strokeStyle = isDark ? 'rgba(248, 113, 113, 0.11)' : 'rgba(185, 28, 28, 0.11)';
        ctx.lineWidth = 1;
        for (let row = -1.2; row <= 1.3; row += 1.2) {
          const rpL = lab.toScreen(-7.4, row);
          const rpR = lab.toScreen(7.4, row);
          ctx.beginPath();
          ctx.moveTo(rpL.x, rpL.y);
          ctx.lineTo(rpR.x, rpR.y);
          ctx.stroke();
        }
        ctx.restore();

        // Outer metallic copper outline rim
        const rimGrad = ctx.createLinearGradient(0, pTL.y, 0, pBR.y);
        rimGrad.addColorStop(0, '#fcd34d');
        rimGrad.addColorStop(0.5, '#d97706');
        rimGrad.addColorStop(1, '#78350f');
        ctx.strokeStyle = rimGrad;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(pTL.x, pTL.y, cylW, cylH, cylR);
        ctx.stroke();

        // Anodized crimson (+) left and cobalt (-) right clamp collars with bolts
        const collars = [
          { x: pTL.x - clampW * 0.45, cTop: '#fca5a5', cMid: '#dc2626', cBot: '#7f1d1d', edge: '#fecaca', sym: '+' },
          { x: pBR.x - clampW * 0.55, cTop: '#93c5fd', cMid: '#2563eb', cBot: '#1e3a8a', edge: '#bfdbfe', sym: '−' },
        ];
        for (const cl of collars) {
          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
          ctx.shadowBlur = 8;
          ctx.shadowOffsetY = 3;
          const cg = ctx.createLinearGradient(0, pTL.y - 5, 0, pBR.y + 5);
          cg.addColorStop(0, cl.cBot);
          cg.addColorStop(0.24, cl.cTop);
          cg.addColorStop(0.52, cl.cMid);
          cg.addColorStop(0.84, cl.cBot);
          cg.addColorStop(1, '#0f172a');
          ctx.fillStyle = cg;
          ctx.strokeStyle = cl.edge;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.roundRect(cl.x, pTL.y - 5, clampW, cylH + 10, 6);
          ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.shadowBlur = 0;
          ctx.shadowOffsetY = 0;
          ctx.stroke();

          // Upper & lower recessed stainless collar bolts
          for (const by of [pTL.y + 8, pBR.y - 8]) {
            const bx = cl.x + clampW * 0.5;
            const bg = ctx.createRadialGradient(bx - 1, by - 1, 0.4, bx, by, 3.2);
            bg.addColorStop(0, '#f8fafc');
            bg.addColorStop(1, '#475569');
            ctx.fillStyle = bg;
            ctx.beginPath();
            ctx.arc(bx, by, 3, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#ffffff';
          drawRichText(ctx, cl.sym, cl.x + clampW * 0.5, midY, compactWire ? 10 : 12.5, '800', 'center');
          ctx.restore();
        }

        // Fixed 3D radially shaded copper lattice + ions with subtle thermal jitter
        const ionR = compactWire ? 6.8 : 10.6;
        const jitterAmp = (0.025 + iNorm * 0.045) * lab.scale;
        let ionIdx = 0;
        for (let col = -6.4; col <= 6.5; col += 2.1) {
          for (let row = -1.2; row <= 1.3; row += 1.2) {
            ionIdx++;
            const base = lab.toScreen(col, row);
            const jx = Math.sin(state.phase * 4.2 + ionIdx * 2.13) * jitterAmp;
            const jy = Math.cos(state.phase * 3.7 + ionIdx * 1.47) * jitterAmp;
            const sx = base.x + jx;
            const sy = base.y + jy;

            // Warm lattice halo
            const halo = ctx.createRadialGradient(sx, sy, ionR * 0.4, sx, sy, ionR * 1.85);
            halo.addColorStop(0, isDark ? 'rgba(239, 68, 68, 0.34)' : 'rgba(220, 38, 38, 0.24)');
            halo.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(sx, sy, ionR * 1.85, 0, Math.PI * 2);
            ctx.fill();

            // 3D glossy red-copper ion orb
            const ig = ctx.createRadialGradient(sx - ionR * 0.34, sy - ionR * 0.36, ionR * 0.1, sx, sy, ionR);
            ig.addColorStop(0, '#fecaca');
            ig.addColorStop(0.38, '#ef4444');
            ig.addColorStop(0.85, '#991b1b');
            ig.addColorStop(1, '#450a0a');
            ctx.fillStyle = ig;
            ctx.beginPath();
            ctx.arc(sx, sy, ionR, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(254, 202, 202, 0.48)';
            ctx.lineWidth = 0.9;
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            drawRichText(ctx, '+', sx, sy + 0.2, compactWire ? 7.8 : 11.5, '800', 'center');
          }
        }

        // Drifting free electrons moving RIGHT -> LEFT (- to +) with glowing velocity trails
        const eLanes = [-1.80, -0.60, 0.60, 1.80];
        const eR = compactWire ? 4.2 : 6.0;
        const trailPx = (compactWire ? 10 : 18) * (0.28 + iNorm * 0.95);
        for (let i = 0; i < 20; i++) {
          const laneY = eLanes[i % eLanes.length];
          const xRaw = -7.5 + (((i * 2.25 - state.phase * 1.6) % 15) + 15) % 15;
          const yRaw = laneY + Math.sin(state.phase * 3.5 + i * 1.7) * 0.10;
          const sp = lab.toScreen(xRaw, yRaw);

          // Fading motion streak trailing to the right
          if (I > 0.05) {
            const txEnd = Math.min(pBR.x - clampW * 0.6, sp.x + trailPx);
            if (txEnd > sp.x + 2) {
              const tg = ctx.createLinearGradient(sp.x, sp.y, txEnd, sp.y);
              tg.addColorStop(0, isDark ? 'rgba(96, 165, 250, 0.72)' : 'rgba(37, 99, 235, 0.56)');
              tg.addColorStop(1, 'rgba(59, 130, 246, 0)');
              ctx.strokeStyle = tg;
              ctx.lineWidth = eR * 0.95;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(sp.x, sp.y);
              ctx.lineTo(txEnd, sp.y);
              ctx.stroke();
            }
          }

          // Electric blue radial bloom
          const bloom = ctx.createRadialGradient(sp.x, sp.y, eR * 0.2, sp.x, sp.y, eR * 2.2);
          bloom.addColorStop(0, isDark ? 'rgba(125, 211, 252, 0.58)' : 'rgba(59, 130, 246, 0.34)');
          bloom.addColorStop(1, 'rgba(59, 130, 246, 0)');
          ctx.fillStyle = bloom;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, eR * 2.2, 0, Math.PI * 2);
          ctx.fill();

          // 3D glossy electron sphere
          const eg = ctx.createRadialGradient(sp.x - eR * 0.34, sp.y - eR * 0.36, eR * 0.08, sp.x, sp.y, eR);
          eg.addColorStop(0, '#e0f2fe');
          eg.addColorStop(0.4, '#38bdf8');
          eg.addColorStop(0.82, '#1d4ed8');
          eg.addColorStop(1, '#1e3a8a');
          ctx.fillStyle = eg;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, eR, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          drawRichText(ctx, '−', sp.x, sp.y - 0.1, compactWire ? 6.5 : 9.5, '800', 'center');
        }
        ctx.restore();

        lab.drawVector(2.2, -3.6, -4.4, 0, { color: PALETTE.blue, label: 'v_d' });
      } else {
        // Shadowed Borosilicate Electrolyte Glass Tank
        const pTL = lab.toScreen(-8.2, 2.8);
        const pBR = lab.toScreen(8.2, -3.2);
        const tW = Math.max(20, pBR.x - pTL.x);
        const tH = Math.max(20, pBR.y - pTL.y);
        const surfY = pTL.y + tH * 0.11;

        ctx.save();
        // Floor contact shadow under glass tank
        const baseSh = ctx.createRadialGradient(midX, pBR.y + 11, 8, midX, pBR.y + 11, tW * 0.52);
        baseSh.addColorStop(0, isDark ? 'rgba(0, 0, 0, 0.52)' : 'rgba(15, 23, 42, 0.22)');
        baseSh.addColorStop(0.75, isDark ? 'rgba(0, 0, 0, 0.14)' : 'rgba(15, 23, 42, 0.06)');
        baseSh.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = baseSh;
        drawEllipse(midX, pBR.y + 11, tW * 0.52, Math.max(6, tH * 0.09));
        ctx.fill();

        // Outer glass vessel silhouette shadow & frosted backdrop
        ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.48)' : 'rgba(14, 116, 144, 0.18)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 5;
        const glassBg = ctx.createLinearGradient(pTL.x, pTL.y, pBR.x, pBR.y);
        glassBg.addColorStop(0, isDark ? 'rgba(30, 41, 59, 0.58)' : 'rgba(241, 245, 249, 0.72)');
        glassBg.addColorStop(1, isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(224, 242, 254, 0.55)');
        ctx.fillStyle = glassBg;
        ctx.beginPath();
        ctx.roundRect(pTL.x, pTL.y, tW, tH, 12);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        // Clipped electrolyte solution, animated wavy meniscus, electrolysis micro-bubbles & diagonal sheen
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(pTL.x + 2, pTL.y + 2, Math.max(1, tW - 4), Math.max(1, tH - 4), 10);
        ctx.clip();

        ctx.beginPath();
        ctx.moveTo(pTL.x, surfY);
        const waveAmp = 2.0 + iNorm * 1.4;
        for (let s = 0; s <= 40; s++) {
          const frac = s / 40;
          const wx = pTL.x + tW * frac;
          const wy = surfY + Math.sin(frac * Math.PI * 5 + state.phase * 2.2) * waveAmp
            + Math.cos(frac * Math.PI * 9 - state.phase * 1.5) * (waveAmp * 0.35);
          ctx.lineTo(wx, wy);
        }
        ctx.lineTo(pBR.x, pBR.y);
        ctx.lineTo(pTL.x, pBR.y);
        ctx.closePath();

        const liqGrad = ctx.createLinearGradient(0, surfY, 0, pBR.y);
        if (isDark) {
          liqGrad.addColorStop(0, 'rgba(34, 211, 238, 0.34)');
          liqGrad.addColorStop(0.28, 'rgba(6, 182, 212, 0.24)');
          liqGrad.addColorStop(0.75, 'rgba(14, 116, 144, 0.32)');
          liqGrad.addColorStop(1, 'rgba(8, 51, 68, 0.58)');
        } else {
          liqGrad.addColorStop(0, 'rgba(103, 232, 249, 0.42)');
          liqGrad.addColorStop(0.32, 'rgba(34, 211, 238, 0.24)');
          liqGrad.addColorStop(0.78, 'rgba(6, 182, 212, 0.30)');
          liqGrad.addColorStop(1, 'rgba(14, 116, 144, 0.42)');
        }
        ctx.fillStyle = liqGrad;
        ctx.fill();

        // Luminous wavy meniscus crest line
        ctx.beginPath();
        for (let s = 0; s <= 40; s++) {
          const frac = s / 40;
          const wx = pTL.x + tW * frac;
          const wy = surfY + Math.sin(frac * Math.PI * 5 + state.phase * 2.2) * waveAmp
            + Math.cos(frac * Math.PI * 9 - state.phase * 1.5) * (waveAmp * 0.35);
          if (s === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.strokeStyle = isDark ? 'rgba(165, 243, 252, 0.78)' : 'rgba(255, 255, 255, 0.90)';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Subtle thick borosilicate glass bottom reflection edge
        const botGlass = ctx.createLinearGradient(0, pBR.y - 10, 0, pBR.y);
        botGlass.addColorStop(0, 'rgba(255, 255, 255, 0)');
        botGlass.addColorStop(1, isDark ? 'rgba(165, 243, 252, 0.22)' : 'rgba(14, 116, 144, 0.24)');
        ctx.fillStyle = botGlass;
        ctx.fillRect(pTL.x, pBR.y - 10, tW, 10);

        // Diagonal borosilicate glass sheen bands
        ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(255, 255, 255, 0.28)';
        ctx.beginPath();
        ctx.moveTo(pTL.x + tW * 0.08, pTL.y);
        ctx.lineTo(pTL.x + tW * 0.19, pTL.y);
        ctx.lineTo(pTL.x + tW * 0.05, pBR.y);
        ctx.lineTo(pTL.x - tW * 0.06, pBR.y);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(pTL.x + tW * 0.23, pTL.y);
        ctx.lineTo(pTL.x + tW * 0.265, pTL.y);
        ctx.lineTo(pTL.x + tW * 0.125, pBR.y);
        ctx.lineTo(pTL.x + tW * 0.09, pBR.y);
        ctx.closePath();
        ctx.fill();

        // Deterministic rising electrolysis micro-bubbles hugging anode & cathode when current flows
        if (I > 0.05) {
          const aBase = lab.toScreen(-7.2, 0).x;
          const kBase = lab.toScreen(7.2, 0).x;
          const colH = Math.max(12, pBR.y - surfY - 12);
          for (let side = 0; side < 2; side++) {
            const count = side === 0 ? 10 : 12;
            const ex = side === 0 ? aBase + 8 : kBase - 8;
            for (let b = 0; b < count; b++) {
              const prog = ((b / count) + state.phase * (0.28 + (b % 3) * 0.07)) % 1;
              const by = pBR.y - 10 - prog * colH;
              const drift = Math.sin(state.phase * 4.5 + b * 2.1 + side) * 3.8 + (side === 0 ? 1 : -1) * (b % 3) * 2.8;
              const br = (1.6 + (b % 3) * 0.9) * (0.75 + iNorm * 0.35);
              ctx.fillStyle = isDark ? 'rgba(224, 242, 254, 0.34)' : 'rgba(255, 255, 255, 0.68)';
              ctx.strokeStyle = isDark ? 'rgba(165, 243, 252, 0.68)' : 'rgba(8, 145, 178, 0.48)';
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.arc(ex + drift, by, br, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
          }
        }
        ctx.restore();

        // 3D metallic-shaded Anode (+, left) & Cathode (-, right) electrode plates with top clamp mounts
        const aTop = lab.toScreen(-7.2, 2.55), aBot = lab.toScreen(-7.2, -2.65);
        const kTop = lab.toScreen(7.2, 2.55), kBot = lab.toScreen(7.2, -2.65);
        const plateW = compactWire ? 9 : 13;
        const electrodes = [
          { top: aTop, bot: aBot, cL: '#7f1d1d', cHi: '#fca5a5', cMid: '#dc2626', cR: '#450a0a', cap: '#ef4444', sym: '+' },
          { top: kTop, bot: kBot, cL: '#1e3a8a', cHi: '#93c5fd', cMid: '#2563eb', cR: '#172554', cap: '#3b82f6', sym: '−' },
        ];
        for (const el of electrodes) {
          const ph = Math.max(12, el.bot.y - el.top.y);
          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.30)';
          ctx.shadowBlur = 7;
          ctx.shadowOffsetX = 2;
          const pg = ctx.createLinearGradient(el.top.x - plateW * 0.5, 0, el.top.x + plateW * 0.5, 0);
          pg.addColorStop(0, el.cL);
          pg.addColorStop(0.32, el.cHi);
          pg.addColorStop(0.62, el.cMid);
          pg.addColorStop(1, el.cR);
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.roundRect(el.top.x - plateW * 0.5, el.top.y, plateW, ph, 4);
          ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.shadowBlur = 0;
          ctx.shadowOffsetX = 0;

          // Anodized brass-slate clamp cap gripping top tank wall
          const capW = plateW + 8;
          ctx.fillStyle = el.cap;
          ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(15,23,42,0.28)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(el.top.x - capW * 0.5, pTL.y - 7, capW, 14, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          drawRichText(ctx, el.sym, el.top.x, pTL.y, 9.5, '800', 'center');
          ctx.restore();
        }

        // Crisp glass tank frame rim
        const frameGrad = ctx.createLinearGradient(pTL.x, pTL.y, pTL.x, pBR.y);
        frameGrad.addColorStop(0, isDark ? 'rgba(165, 243, 252, 0.65)' : 'rgba(14, 116, 144, 0.62)');
        frameGrad.addColorStop(0.5, isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(6, 182, 212, 0.42)');
        frameGrad.addColorStop(1, isDark ? 'rgba(103, 232, 249, 0.72)' : 'rgba(15, 118, 110, 0.68)');
        ctx.strokeStyle = frameGrad;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(pTL.x, pTL.y, tW, tH, 12);
        ctx.stroke();

        // Helper for 3D hydrated electrolyte ions with soft wake trail
        const ionRad = compactWire ? 7.0 : 9.4;
        const wakePx = (compactWire ? 9 : 15) * (0.25 + iNorm * 0.85);
        const drawHydratedIon = (sx, sy, dir, cHi, cMid, cDeep, haloRgb, label) => {
          if (I > 0.05) {
            const wx = sx - dir * wakePx;
            const wg = ctx.createLinearGradient(sx, sy, wx, sy);
            wg.addColorStop(0, `rgba(${haloRgb}, 0.44)`);
            wg.addColorStop(1, `rgba(${haloRgb}, 0)`);
            ctx.strokeStyle = wg;
            ctx.lineWidth = ionRad * 0.9;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(wx, sy);
            ctx.stroke();
          }

          // Hydration shell radial aura + dashed ring
          const hg = ctx.createRadialGradient(sx, sy, ionRad * 0.7, sx, sy, ionRad * 1.75);
          hg.addColorStop(0, `rgba(${haloRgb}, 0.28)`);
          hg.addColorStop(1, `rgba(${haloRgb}, 0)`);
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(sx, sy, ionRad * 1.75, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = isDark ? 'rgba(224, 242, 254, 0.26)' : 'rgba(14, 116, 144, 0.26)';
          ctx.lineWidth = 0.9;
          ctx.setLineDash([2.5, 2.5]);
          ctx.beginPath();
          ctx.arc(sx, sy, ionRad + 3.0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // 3D glossy shaded orb
          const og = ctx.createRadialGradient(sx - ionRad * 0.34, sy - ionRad * 0.36, ionRad * 0.1, sx, sy, ionRad);
          og.addColorStop(0, cHi);
          og.addColorStop(0.4, cMid);
          og.addColorStop(1, cDeep);
          ctx.fillStyle = og;
          ctx.beginPath();
          ctx.arc(sx, sy, ionRad, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          drawRichText(ctx, label, sx, sy + 0.2, compactWire ? 7.2 : 8.6, '700', 'center');
        };

        // Na+ Cations moving Left -> Right (toward Cathode -)
        for (let i = 0; i < 12; i++) {
          const lane = (i % 3) - 1;
          const xRaw = -6.2 + (((i * 2.1 + state.phase * 1.1) % 12.4) + 12.4) % 12.4;
          const bob = Math.sin(state.phase * 2.4 + i * 1.3) * 0.08;
          const sp = lab.toScreen(xRaw, lane * 1.35 + 0.35 + bob);
          drawHydratedIon(sp.x, sp.y, 1, '#fecaca', '#ef4444', '#7f1d1d', '239, 68, 68', 'Na⁺');
        }

        // Cl- Anions moving Right -> Left (toward Anode +)
        for (let i = 0; i < 12; i++) {
          const lane = (i % 3) - 1;
          const xRaw = -6.2 + (((i * 2.1 - state.phase * 1.1) % 12.4) + 12.4) % 12.4;
          const bob = Math.cos(state.phase * 2.2 + i * 1.6) * 0.08;
          const sp = lab.toScreen(xRaw, lane * 1.35 - 0.35 + bob);
          drawHydratedIon(sp.x, sp.y, -1, '#bfdbfe', '#3b82f6', '#1e3a8a', '59, 130, 246', 'Cl⁻');
        }
        ctx.restore();

        lab.drawVector(-4.0, -4.2, 3.2, 0, { color: PALETTE.red, label: 'Na⁺' });
        lab.drawVector(4.0, -4.2, -3.2, 0, { color: PALETTE.blue, label: 'Cl⁻' });
      }

      // Terminal badge pills positioned clearly above apparatus corners without overlapping analog ammeter
      const badgeY = state.medium === 'metal' ? 3.12 : 3.42;
      const pTermL = lab.toScreen(-8.0, badgeY);
      const pTermR = lab.toScreen(!compactWire ? 5.95 : 8.0, badgeY);
      drawBadgePill(
        state.medium === 'metal' ? '+ Uç' : '+ Anot',
        pTermL.x, pTermL.y,
        isDark ? '#fca5a5' : '#b91c1c',
        'left',
        compactWire ? 10 : 11.2,
        isDark ? 'rgba(248, 113, 113, 0.42)' : 'rgba(220, 38, 38, 0.32)'
      );
      drawBadgePill(
        state.medium === 'metal' ? '− Uç' : '− Katot',
        pTermR.x, pTermR.y,
        isDark ? '#93c5fd' : '#1d4ed8',
        'right',
        compactWire ? 10 : 11.2,
        isDark ? 'rgba(96, 165, 250, 0.42)' : 'rgba(37, 99, 235, 0.32)'
      );
      drawBadgePill(
        `Akım Şiddeti: ${fmt(I, 2)} A`,
        midX, lab.toScreen(0, 5.4).y,
        isDark ? '#fef3c7' : '#92400e',
        'center',
        compactWire ? 10.5 : 11.8,
        isDark ? 'rgba(251, 191, 36, 0.42)' : 'rgba(217, 119, 6, 0.34)'
      );

      // Live analog ammeter showing circuit current
      lab.drawAnalogGauge(7.6, lab.width < 520 ? 5.65 : 4.4, 1.15, I, 12, 'A', 'A', PALETTE.emerald, false);
      lab.registerScrubHandle(
        'cond_voltage',
        -7.6,
        0,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.V;
          state.V = clamp(Math.round(base - dyPx / 9), 2, 24);
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'y', hint: '↕ Gerilim V', getValue: () => state.V }
      );
      lab.registerScrubHandle(
        'cond_res',
        0,
        0,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.R;
          state.R = clamp(Math.round(base + dxPx / 12), 6, 20);
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'x', hint: '⇄ Direnç R', getValue: () => state.R }
      );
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
          { label: 'Direnç', value: fmt(state.R, 0), unit: 'Ω' },
          { label: 'Aktarılan Elektrik Enerjisi', value: fmt(state.electricalJ, 2), unit: 'J', energyKind: 'eElec', joules: state.electricalJ }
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
    title: 'Dirençlerin Seri, Paralel ve Birleşik Bağlanması',
    skill: 'FBAB8 • Eşdeğer Direnç, Gerilim ve Akım Paylaşımı',
    outcome: 'Üç direncin seri, paralel ve birleşik (karışık) bağlanmasında eşdeğer direnci (R_eş), ana kol akımını ve her direnç üzerindeki gerilim-akım dağılımını hesaplar.',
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
      { label: 'Karışık', values: { conn: 'mixed', V: 24, R1: 4, R2: 6, R3: 12 } },
      { label: 'Seri', values: { conn: 'series', V: 22, R1: 4, R2: 6, R3: 12 } },
      { label: 'Paralel', values: { conn: 'parallel', V: 12, R1: 6, R2: 6, R3: 6 } }
    ],
    probe: {
      question: '24 V ideal bir üretece R₁ = 4 Ω direnci seri, R₂ = 6 Ω ve R₃ = 12 Ω dirençleri kendi aralarında paralel bağlanmıştır. R_eş ve ana kol akımı I nedir?',
      options: ['6 Ω ve 4 A', '10 Ω ve 2,4 A', '22 Ω ve 1,09 A', '8 Ω ve 3 A'],
      correct: 3,
      explanation: 'Paralel kol R₂₃ = (6·12)/(6+12) = 4 Ω. Toplam eşdeğer direnç R_eş = 4 + 4 = 8 Ω ve ana kol akımı I = 24 / 8 = 3 A olur.'
    },
    init(state) {
      state.phase = 0;
    },
    update(state, dt) {
      state.phase += dt;
    },
    render2D(lab, state) {
      lab.setView(0, 0, 17.6, '', 9.6);
      lab.drawStudioBay({ mode: 'em' });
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
      {
        const { ctx } = lab;
        const pTL = lab.toScreen(-8.65, 4.85);
        const pBR = lab.toScreen(8.65, -4.75);
        const cx = (pTL.x + pBR.x) * 0.5;
        const cy = (pTL.y + pBR.y) * 0.5;
        const rW = Math.max(100, (pBR.x - pTL.x) * 0.58);
        ctx.save();
        const amb = ctx.createRadialGradient(cx, cy, 18, cx, cy, rW);
        amb.addColorStop(0, lab.isDark ? 'rgba(56, 189, 248, 0.11)' : 'rgba(14, 165, 233, 0.08)');
        amb.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = amb;
        ctx.fillRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y);
        ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.05)';
        ctx.lineWidth = 1;
        for (let gx = pTL.x + 28; gx < pBR.x - 16; gx += 28) {
          ctx.beginPath(); ctx.moveTo(gx, pTL.y + 8); ctx.lineTo(gx, pBR.y - 8); ctx.stroke();
        }
        for (let gy = pTL.y + 28; gy < pBR.y - 16; gy += 28) {
          ctx.beginPath(); ctx.moveTo(pTL.x + 8, gy); ctx.lineTo(pBR.x - 8, gy); ctx.stroke();
        }
        ctx.fillStyle = lab.isDark ? '#64748b' : '#94a3b8';
        for (const [sx, sy] of [[pTL.x + 11, pTL.y + 11], [pBR.x - 11, pTL.y + 11], [pTL.x + 11, pBR.y - 11], [pBR.x - 11, pBR.y - 11]]) {
          ctx.beginPath(); ctx.arc(sx, sy, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)'; ctx.lineWidth = 0.8; ctx.stroke();
        }
        ctx.restore();
      }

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
        const key = `R${i + 1}`;
        lab.registerScrubHandle(
          `res_r${i + 1}`,
          x,
          y,
          (dxPx, _dyPx, startVal) => {
            const base = Number.isFinite(startVal) ? startVal : resistors[i];
            state[key] = clamp(Math.round(base + dxPx / 10), 2, 24);
            state.syncUI?.();
          },
          { radius: 20, color, axis: 'x', hint: `⇄ R${i + 1}`, getValue: () => state[key] }
        );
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
      lab.registerScrubHandle(
        'battery_v',
        batteryX,
        0,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.V;
          state.V = clamp(Math.round((base - dyPx / 8) / 2) * 2, 6, 36);
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'y', hint: '↕ V', getValue: () => state.V }
      );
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
        headers: ['Bağlantı', 'V (V)', 'R_eş (Ω)', 'I_ana (A)', 'I₂ (A)', 'I₃ (A)'],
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
      question: '220 V şebekeye bağlı 16 A’lık bir sigorta hattında aynı anda en fazla kaç Watt toplam güçte cihaz güvenle çalıştırılabilir?',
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
      lab.drawStudioBay({ mode: 'electricity' });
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

      // Fuse / Circuit Breaker box at (-4.3, 3.2) with DIN-rail clamps & status LED
      const pF1 = lab.toScreen(-5.4, 3.2);
      const pF2 = lab.toScreen(-3.2, 3.2);
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.30)';
      ctx.shadowBlur = 9;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = '#334155';
      ctx.fillRect(pF1.x - 10, pF1.y - 9, 6, 18);
      ctx.fillRect(pF2.x + 4, pF1.y - 9, 6, 18);
      const fuseGrad = ctx.createLinearGradient(0, pF1.y - 18, 0, pF1.y + 18);
      fuseGrad.addColorStop(0, lab.isDark ? '#273649' : '#ffffff');
      fuseGrad.addColorStop(1, lab.isDark ? '#0f172a' : '#e2e8f0');
      ctx.fillStyle = fuseGrad;
      ctx.strokeStyle = tripped ? PALETTE.red : PALETTE.emerald;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(pF1.x - 4, pF1.y - 18, pF2.x - pF1.x + 8, 36, 6);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();

      // Breaker arm (closed vs open) + brass terminals & status LED
      ctx.fillStyle = '#fbbf24';
      for (const tx of [pF1.x + 2, pF2.x - 2]) {
        ctx.beginPath();
        ctx.arc(tx, pF1.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = tripped ? PALETTE.red : PALETTE.emerald;
      ctx.beginPath();
      ctx.arc((pF1.x + pF2.x) * 0.5, pF1.y + 11, 2.8, 0, Math.PI * 2);
      ctx.fill();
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
        { x: -1.5, name: 'Fırın', sprite: 'kitchen_oven', P: state.oven, I: I1, color: PALETTE.orange },
        { x: 1.95, name: 'Ütü', sprite: 'steam_iron', P: state.iron, I: I2, color: PALETTE.violet },
        { x: 5.4, name: 'Su ısıtıcı', sprite: 'electric_kettle', P: state.kettle, I: I3, color: PALETTE.cyan }
      ];

      for (const app of appliances) {
        const active = app.P > 0 && !tripped;
        drawWire(lab, [[app.x, 3.2], [app.x, -2.8]], active ? app.color : PALETTE.slate, 2.4);
        if (active) {
          drawCarrierDots(lab, [[app.x, 3.2], [app.x, -2.8]], 0.85 * Math.sin(state.phase), 1.1, app.color, 3.4);
        }
        const pBox = lab.toScreen(app.x, 0.2);
        const boxHalf = clamp(lab.scale * 1.64, 16, 58);
        const boxHeight = clamp(lab.scale * 1.93, 24, 52);
        const innerW = boxHalf * 1.66;
        ctx.save();
        if (active) {
          const glowR = Math.max(boxHalf, boxHeight) * 1.05;
          const ag = ctx.createRadialGradient(pBox.x, pBox.y - boxHeight * 0.18, 4, pBox.x, pBox.y - boxHeight * 0.18, glowR);
          ag.addColorStop(0, rgbaFromHex(app.color, lab.isDark ? 0.26 : 0.18));
          ag.addColorStop(1, rgbaFromHex(app.color, 0));
          ctx.fillStyle = ag;
          ctx.beginPath();
          ctx.arc(pBox.x, pBox.y - boxHeight * 0.18, glowR, 0, Math.PI * 2);
          ctx.fill();
        }
        studioArt.applianceStand(ctx,pBox.x,pBox.y,boxHalf,boxHeight);
        const appDrawn = drawSimSprite(ctx, app.sprite, pBox.x, pBox.y - boxHeight * 0.22, {
          targetW: boxHalf * 1.68,
          maxH: boxHeight * 1.32,
          alpha: active ? 1 : 0.84,
        });
        if (appDrawn) {
          // Compact power/current telemetry badge under photorealistic appliance
          const badgeW = Math.max(innerW + 10, 68);
          const badgeH = 30;
          const badgeY = pBox.y + boxHeight * 0.44;
          ctx.fillStyle = lab.isDark ? 'rgba(12, 28, 38, 0.92)' : 'rgba(248, 250, 252, 0.94)';
          ctx.strokeStyle = active ? app.color : c.metal;
          ctx.lineWidth = 1.35;
          ctx.beginPath();
          ctx.roundRect(pBox.x - badgeW * 0.5, badgeY, badgeW, badgeH, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = active ? PALETTE.emerald : '#64748b';
          ctx.beginPath();
          ctx.arc(pBox.x + badgeW * 0.5 - 6.5, badgeY + 7, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = c.text;
          ctx.font = '700 9.5px system-ui, sans-serif';
          ctx.fillText(app.name, pBox.x - 2, badgeY + 9, badgeW - 14);
          ctx.fillStyle = active ? app.color : c.textMuted;
          ctx.font = '700 9px "JetBrains Mono", monospace';
          ctx.fillText(`${app.P}W · ${fmt(active ? app.I : 0, 1)}A`, pBox.x, badgeY + 21.5, badgeW - 6);
        } else {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 3;
          const boxGrad = ctx.createLinearGradient(0, pBox.y - boxHeight, 0, pBox.y + boxHeight);
          boxGrad.addColorStop(0, lab.isDark ? '#2a4152' : '#ffffff');
          boxGrad.addColorStop(1, lab.isDark ? '#12222c' : '#dce7ec');
          ctx.fillStyle = boxGrad;
          ctx.strokeStyle = active ? app.color : c.metal;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(pBox.x - boxHalf, pBox.y - boxHeight, 2 * boxHalf, boxHeight * 2, 7);
          ctx.fill();
          ctx.shadowColor = 'transparent';
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pBox.x - boxHalf + 6, pBox.y - boxHeight + 1.2);
          ctx.lineTo(pBox.x + boxHalf - 6, pBox.y - boxHeight + 1.2);
          ctx.stroke();
          const lcdGrad = ctx.createLinearGradient(0, pBox.y - boxHeight * 0.27, 0, pBox.y + boxHeight * 0.32);
          lcdGrad.addColorStop(0, '#0c1c26');
          lcdGrad.addColorStop(1, '#163544');
          ctx.fillStyle = lcdGrad;
          ctx.beginPath();
          ctx.roundRect(pBox.x - innerW / 2, pBox.y - boxHeight * 0.27, innerW, boxHeight * 0.59, 3);
          ctx.fill();
          ctx.strokeStyle = active ? rgbaFromHex(app.color, 0.55) : 'rgba(148, 163, 184, 0.25)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = active ? PALETTE.emerald : '#64748b';
          if (active) {
            ctx.shadowColor = PALETTE.emerald;
            ctx.shadowBlur = 6;
          }
          ctx.beginPath();
          ctx.arc(pBox.x + boxHalf - 8, pBox.y - boxHeight + 8, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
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
        }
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
      ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(226, 232, 240, 0.85)';
      ctx.beginPath();
      ctx.roundRect(pGL.x, pGL.y - 9, gW, 18, 5);
      ctx.fill();
      const fillW = Math.max(0, clamp(loadRatio, 0, 1) * gW);
      if (fillW > 2) {
        const barGrad = ctx.createLinearGradient(pGL.x, pGL.y - 9, pGL.x, pGL.y + 9);
        barGrad.addColorStop(0, lineColor);
        barGrad.addColorStop(1, rgbaFromHex(lineColor, 0.65));
        ctx.fillStyle = barGrad;
        ctx.beginPath();
        ctx.roundRect(pGL.x, pGL.y - 9, fillW, 18, 5);
        ctx.fill();
      }
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(15, 23, 42, 0.16)';
      ctx.lineWidth = 1;
      for (let ti = 1; ti < 4; ti++) {
        const tx = pGL.x + (gW * ti) / 4;
        ctx.beginPath(); ctx.moveTo(tx, pGL.y - 8); ctx.lineTo(tx, pGL.y + 8); ctx.stroke();
      }
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(pGL.x, pGL.y - 9, gW, 18, 5);
      ctx.stroke();
      ctx.fillStyle = c.text;
      ctx.font = '650 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${fmt(I_dem, 1)} A / ${state.I_fuse} A`, (pGL.x + pGR.x) * 0.5, pGL.y + 21, gW);
      ctx.restore();
      lab.registerHandle(
        'fuse_limit',
        -5.8 + ((state.I_fuse - 10) / 22) * 11.8,
        -4.5,
        (wx) => {
          state.I_fuse = clamp(Math.round((10 + ((wx + 5.8) / 11.8) * 22) / 2) * 2, 10, 32);
          state.syncUI?.();
        },
        { radius: 18, color: lineColor, hint: 'Sigorta sınırı (A)' }
      );
      lab.registerScrubHandle(
        'load_oven',
        -3.8,
        0.8,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.oven;
          state.oven = clamp(Math.round((base - dyPx * 14) / 500) * 500, 0, 3000);
          state.syncUI?.();
        },
        { radius: 20, color: PALETTE.orange, axis: 'y', hint: '↕ Fırın gücü (W)', getValue: () => state.oven }
      );
      lab.registerScrubHandle(
        'load_kettle',
        3.8,
        0.8,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.kettle;
          state.kettle = clamp(Math.round((base - dyPx * 10) / 200) * 200, 0, 2200);
          state.syncUI?.();
        },
        { radius: 20, color: PALETTE.amber, axis: 'y', hint: '↕ Su ısıtıcı (W)', getValue: () => state.kettle }
      );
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
        'Cihazın çalışma sıcaklığını',
        'Şebeke frekansındaki değişimi',
        'Yalnızca faz telindeki gerilim artışını',
        'Faz ve nötr akımları arasındaki farkı'
      ],
      correct: 3,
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
      lab.drawStudioBay({ mode: 'em' });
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
          title: rcdTripped ? 'AÇMA ÖNCESİ FARK AKIMI (ΔI₀)' : 'FARK AKIMI',
          value: `${fmt(deltaShown, 1)} mA`,
          sub: !hasRCD ? 'Röle Devre Dışı' : (rcdTripped ? 'Anlık: 0.0 mA · 30 mA Aşıldı · Röle Açtı' : 'Eşik: 30 mA · İzleniyor'),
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

        const narrowCard = cw < 236;
        const tightH = ch < 46;
        const valInk = lab.isDark
          ? card.accent
          : (card.accent === PALETTE.emerald ? '#047857' : card.accent === PALETTE.amber ? '#b45309' : card.accent === PALETTE.cyan ? '#0e7490' : '#b91c1c');
        // Title (Outfit)
        ctx.fillStyle = c.textMuted;
        ctx.font = `700 ${tightH ? 6.8 : narrowCard ? 7.2 : 8.8}px "Outfit", system-ui, sans-serif`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        drawRichCtxText(ctx, card.title, p1.x + 9, p1.y + ch * 0.24, Math.max(24, cw - 15));

        // Big numeric readout (JetBrains Mono)
        ctx.fillStyle = valInk;
        ctx.font = `800 ${tightH ? 9.4 : narrowCard ? 10.6 : 13.5}px "JetBrains Mono", monospace`;
        const valY = p1.y + ch * (tightH ? 0.62 : narrowCard ? 0.50 : 0.56);
        drawRichCtxText(ctx, card.value, p1.x + 9, valY, Math.max(24, (narrowCard && !tightH) ? cw - 16 : cw * 0.44));

        // Status subtitle (side-by-side when card height is tight or card is wide)
        ctx.fillStyle = c.text;
        if (narrowCard && !tightH) {
          ctx.font = '600 7.1px "Outfit", system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(card.sub, p1.x + 9, p1.y + ch * 0.76, Math.max(24, cw - 16));
        } else {
          ctx.font = `600 ${tightH ? 6.8 : 8.5}px "Outfit", system-ui, sans-serif`;
          ctx.textAlign = 'right';
          ctx.fillText(card.sub, p2.x - 8, valY, Math.max(24, cw * 0.46));
        }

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
        ctx.fillStyle = rcdTripped ? '#b91c1c' : '#047857';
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

      studioArt.surface(ctx,'alloy',pM1.x,pM1.y,mw,mh,.36);
      studioArt.metal(ctx,pM1.x-4,pM2.y+footH-3,mw+8,6);
      studioArt.metal(ctx,pM1.x-7,pM1.y+mh+footH,mw+14,9);
      for(const x of [pM1.x+4,pM1.x+mw-16])studioArt.knurl(ctx,x,pM1.y+mh+footH+9,12,5);
      const wmDrawn = drawSimSprite(ctx, 'washing_machine', pM1.x + mw * 0.5, pM1.y + mh * 0.5 + footH * 0.35, mw * 1.03, {
        maxH: mh + footH + 4,
        shadow: voltage <= 1,
        shadowBlur: 10,
        shadowOffsetY: 3
      });
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;

      if (wmDrawn) {
        // Subtle hazard red frame & tint when metal chassis is energized
        if (voltage > 1) {
          const vNorm = clamp(voltage / 220, 0.25, 1);
          const haloPulse = 0.65 + 0.35 * Math.sin(t * 5.0);
          ctx.fillStyle = `rgba(239, 68, 68, ${(0.18 * vNorm * haloPulse).toFixed(2)})`;
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.roundRect(pM1.x + 1, pM1.y + 1, mw - 2, mh - 2, 7);
          ctx.fill();
          ctx.stroke();
        }
        // Live digital OLED readout overlaid on washing machine control display
        const oledX = pM1.x + mw * 0.63;
        const oledY = pM1.y + mh * 0.032;
        const oledW = mw * 0.29;
        const oledH = Math.max(13, mh * 0.095);
        ctx.fillStyle = '#050b12';
        ctx.strokeStyle = voltage > 1 ? '#ef4444' : '#334155';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(oledX, oledY, oledW, oledH, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = rcdTripped ? '#34d399' : (voltage > 1 ? '#f87171' : '#38bdf8');
        ctx.font = '800 8.2px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(rcdTripped ? 'KESİLDİ' : (voltage > 1 ? `${fmt(voltage, 0)} V!` : '220 V'), oledX + oledW * 0.5, oledY + oledH * 0.53);

        studioArt.drum(ctx,pM1.x+mw*.5,pM1.y+mh*.48,Math.min(mw*.272,mh*.221),isEnergized?t*2.2:0);
      } else {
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
      }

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

        const rodTxt = 'Bakır Topraklama Kazığı (4 Ω)';
        const rodY = (pRodT.y + pRodB.y) * 0.56;
        ctx.font = '700 9.6px "Outfit", system-ui, sans-serif';
        const rodLblW = ctx.measureText(rodTxt).width + 10;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.beginPath();
        ctx.roundRect(pRodT.x - 16 - rodLblW + 5, rodY - 8, rodLblW, 16, 4);
        ctx.fill();
        ctx.fillStyle = '#86efac';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(rodTxt, pRodT.x - 16, rodY);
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
      // assets/rcd_human.png is 560x840 with fingertips at x=73/560 (13.0%) -> 55*svgU on 420-unit canvas
      const svgLeftW = mRightW - 55 * svgU;
      const svgRightW = svgLeftW + 420 * svgU;
      const svgTopW = floorY + 606 * svgU;
      const svgBotW = floorY - (620 - 606) * svgU;
      const svgToWorld = (sx, sy) => [svgLeftW + sx * svgU, floorY + (606 - sy) * svgU];

      const hx = svgLeftW + 238 * svgU;
      const [, handY] = svgToWorld(55, 198);
      const handX = mRightW;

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
          [mRightW, handY],
          svgToWorldJ(68, 202),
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
      const rcdNow = Number(state.rcd) === 1 ? 1 : 0;
      const gndNow = Number(state.ground) === 1 ? 1 : 0;
      lab.registerScrubHandle(
        'body_res',
        hx,
        0,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.R_body;
          state.R_body = clamp(Math.round((base - dyPx * 18) / 100) * 100, 500, 5000);
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.cyan, axis: 'y', hint: '↕ Vücut direnci (Ω)', getValue: () => state.R_body }
      );
      lab.registerScrubHandle(
        'safety_rcd',
        -5.6,
        1.0,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : rcdNow;
          state.rcd = clamp(Math.round(base + dxPx / 48), 0, 1);
          state.syncUI?.();
        },
        { radius: 20, color: rcdNow ? PALETTE.emerald : PALETTE.red, axis: 'x', hint: '⇄ Kaçak akım rölesi', getValue: () => rcdNow }
      );
      lab.registerScrubHandle(
        'safety_ground',
        0,
        -3.2,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : gndNow;
          state.ground = clamp(Math.round(base + dxPx / 48), 0, 1);
          state.syncUI?.();
        },
        { radius: 20, color: gndNow ? PALETTE.emerald : PALETTE.amber, axis: 'x', hint: '⇄ Topraklama hattı', getValue: () => gndNow }
      );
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
      { label: 'Yüksek Frekans', values: { medium: 'particles', A: 1.1, f: 2.0, v: 5.0 } },
      { label: 'Hızlı Ortam', values: { medium: 'particles', A: 0.6, f: 1.0, v: 8.5 } }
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
      lab.drawStudioBay({ mode: 'wave' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const isDark = lab.isDark;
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
        const leftX = points[0].x;
        const rightX = points[points.length - 1].x;
        const tankW = Math.max(10, rightX - leftX);
        const orbit = lab.toScreen(0, level);
        const orbitR = Math.max(2, zoom * SURFACE_AMPLITUDE * lab.scale);

        ctx.save();
        // Multi-stop deep-ocean water column
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        points.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
        ctx.lineTo(rightX, bottom);
        ctx.lineTo(leftX, bottom);
        ctx.closePath();
        const liquid = ctx.createLinearGradient(0, orbit.y - 28, 0, bottom);
        if (isDark) {
          liquid.addColorStop(0, '#38bdf8');
          liquid.addColorStop(0.18, '#0284c7');
          liquid.addColorStop(0.58, '#0c4a6e');
          liquid.addColorStop(1, '#082032');
        } else {
          liquid.addColorStop(0, '#67e8f9');
          liquid.addColorStop(0.24, '#38bdf8');
          liquid.addColorStop(0.66, '#7dd3fc');
          liquid.addColorStop(1, '#e0f2fe');
        }
        ctx.fillStyle = liquid;
        ctx.fill();

        // Clipped diagonal caustic sunlight shafts & decaying subsurface wave orbits
        ctx.save();
        ctx.clip();
        for (const [fX, wFrac, alpha] of [[0.14, 0.11, 0.13], [0.42, 0.15, 0.16], [0.71, 0.12, 0.11]]) {
          const sx = leftX + tankW * fX + Math.sin(state.simT * 1.4 + fX * 8) * 10;
          const rayW = tankW * wFrac;
          const rg = ctx.createLinearGradient(sx, orbit.y - 30, sx - rayW * 0.7, bottom);
          rg.addColorStop(0, isDark ? `rgba(186, 230, 253, ${alpha})` : `rgba(255, 255, 255, ${alpha + 0.18})`);
          rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.moveTo(sx, orbit.y - 36);
          ctx.lineTo(sx + rayW, orbit.y - 36);
          ctx.lineTo(sx + rayW * 0.25, bottom);
          ctx.lineTo(sx - rayW * 0.9, bottom);
          ctx.closePath();
          ctx.fill();
        }

        // Two decaying subsurface orbital paths illustrating exponential wave attenuation with depth
        for (const [depth, decay] of [[0.78, 0.56], [1.46, 0.30]]) {
          const subCenter = lab.toScreen(0, level - depth);
          const subR = Math.max(1.5, orbitR * decay);
          ctx.strokeStyle = isDark ? 'rgba(186, 230, 253, 0.32)' : 'rgba(7, 89, 133, 0.28)';
          ctx.lineWidth = 1.1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.arc(subCenter.x, subCenter.y, subR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          for (const xOff of [-2.4, 0, 2.4]) {
            const { dx: sdx, dy: sdy } = surfaceWaveParticle(xOff, state.simT);
            const pp = lab.toScreen(xOff + zoom * sdx * decay, level - depth + zoom * sdy * decay);
            ctx.fillStyle = isDark ? 'rgba(224, 242, 254, 0.65)' : 'rgba(3, 105, 161, 0.55)';
            ctx.beginPath();
            ctx.arc(pp.x, pp.y, xOff === 0 ? 4.0 : 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();

        // Luminous glowing water surface rim
        ctx.save();
        ctx.shadowColor = isDark ? '#38bdf8' : 'rgba(2, 132, 199, 0.45)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        points.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
        ctx.strokeStyle = isDark ? '#a5f3fc' : '#0369a1';
        ctx.lineWidth = 2.8;
        ctx.stroke();
        ctx.restore();

        // Shaded main circular surface-orbit ring + delicate crosshair
        const orbBg = ctx.createRadialGradient(orbit.x, orbit.y, 1, orbit.x, orbit.y, orbitR);
        orbBg.addColorStop(0, isDark ? 'rgba(251, 146, 60, 0.20)' : 'rgba(249, 115, 22, 0.16)');
        orbBg.addColorStop(1, 'rgba(251, 146, 60, 0.03)');
        ctx.fillStyle = orbBg;
        ctx.beginPath();
        ctx.arc(orbit.x, orbit.y, orbitR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isDark ? 'rgba(248, 250, 252, 0.28)' : 'rgba(15, 23, 42, 0.24)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(orbit.x - orbitR * 0.72, orbit.y);
        ctx.lineTo(orbit.x + orbitR * 0.72, orbit.y);
        ctx.moveTo(orbit.x, orbit.y - orbitR * 0.72);
        ctx.lineTo(orbit.x, orbit.y + orbitR * 0.72);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(orbit.x, orbit.y, orbitR, 0, 2 * Math.PI);
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = c.text;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.setLineDash([]);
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

        // Sealed rounded vacuum/air experimental test chamber
        const chTL = lab.toScreen(-4.65, 1.92);
        const chBR = lab.toScreen(4.65, -1.92);
        const chW = Math.max(20, chBR.x - chTL.x);
        const chH = Math.max(20, chBR.y - chTL.y);
        const chCX = (chTL.x + chBR.x) * 0.5;
        const chCY = (chTL.y + chBR.y) * 0.5;
        ctx.save();
        ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.45)' : 'rgba(15, 23, 42, 0.16)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 4;
        const chGrad = ctx.createRadialGradient(chCX, chCY, chH * 0.08, chCX, chCY, Math.max(chW, chH) * 0.65);
        if (vacuum) {
          chGrad.addColorStop(0, isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(30, 41, 59, 0.16)');
          chGrad.addColorStop(1, isDark ? 'rgba(2, 6, 23, 0.98)' : 'rgba(15, 23, 42, 0.28)');
        } else {
          chGrad.addColorStop(0, isDark ? 'rgba(14, 116, 144, 0.24)' : 'rgba(186, 230, 253, 0.44)');
          chGrad.addColorStop(1, isDark ? 'rgba(15, 23, 42, 0.68)' : 'rgba(224, 242, 254, 0.68)');
        }
        ctx.fillStyle = chGrad;
        ctx.beginPath();
        ctx.roundRect(chTL.x, chTL.y, chW, chH, 16);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(chTL.x, chTL.y, chW, chH, 16);
        ctx.clip();
        if (!vacuum) {
          // 36 gently drifting air-molecule speckles conveying mechanical medium
          for (let m = 0; m < 36; m++) {
            const fx = ((m * 0.2718 + 0.07) % 0.88) + 0.06;
            const fy = ((m * 0.618 + 0.11) % 0.84) + 0.08;
            const mx = chTL.x + chW * fx + Math.sin(state.simT * 2.1 + m * 1.9) * 5.5;
            const my = chTL.y + chH * fy + Math.cos(state.simT * 1.8 + m * 2.3) * 4.2;
            ctx.fillStyle = isDark ? 'rgba(125, 211, 252, 0.34)' : 'rgba(2, 132, 199, 0.28)';
            ctx.beginPath();
            ctx.arc(mx, my, 1.6 + (m % 3) * 0.65, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // Subtle angled glass sheen highlight
        ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.035)' : 'rgba(255, 255, 255, 0.26)';
        ctx.beginPath();
        ctx.moveTo(chTL.x + chW * 0.12, chTL.y);
        ctx.lineTo(chTL.x + chW * 0.24, chTL.y);
        ctx.lineTo(chTL.x + chW * 0.08, chBR.y);
        ctx.lineTo(chTL.x - chW * 0.04, chBR.y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = vacuum
          ? (isDark ? 'rgba(148, 163, 184, 0.45)' : 'rgba(71, 85, 105, 0.42)')
          : (isDark ? 'rgba(56, 189, 248, 0.48)' : 'rgba(2, 132, 199, 0.45)');
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(chTL.x, chTL.y, chW, chH, 16);
        ctx.stroke();

        // Divider hairline separating acoustic & electromagnetic lanes
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.20)' : 'rgba(71, 85, 105, 0.18)';
        ctx.lineWidth = 1.1;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(chTL.x + 14, chCY);
        ctx.lineTo(chBR.x - 14, chCY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        for (const [y, color, glowRgb, label] of [
          [1.08, PALETTE.cyan, '6, 182, 212', 'Ses'],
          [-1.08, PALETTE.amber, '245, 158, 11', 'Işık'],
        ]) {
          const transmits = y < 0 || !vacuum;
          lab.drawBlock(-4.0, y, 0.60, 0.60, { color: '#426074' });
          lab.drawBlock(4.0, y, 0.60, 0.60, { color: transmits ? color : '#687a84' });
          if (transmits) {
            lab.drawLightRay(-3.65, y, 3.65, y, { color, chevron: true });
            const dot = lab.toScreen(-3.55 + ((state.simT * 0.75) % 1) * 7.10, y);
            ctx.save();
            const dg = ctx.createRadialGradient(dot.x, dot.y, 1, dot.x, dot.y, 16);
            dg.addColorStop(0, `rgba(${glowRgb}, 0.72)`);
            dg.addColorStop(0.5, `rgba(${glowRgb}, 0.24)`);
            dg.addColorStop(1, `rgba(${glowRgb}, 0)`);
            ctx.fillStyle = dg;
            ctx.beginPath();
            ctx.arc(dot.x, dot.y, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(dot.x, dot.y, 4.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(dot.x - 1.2, dot.y - 1.2, 1.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            // Fading blocked sound ripple arcs extinguishing beside the acoustic source in vacuum
            const emitP = lab.toScreen(-3.62, y);
            ctx.save();
            for (let rIdx = 0; rIdx < 3; rIdx++) {
              const frac = (state.simT * 0.9 + rIdx / 3) % 1;
              const rad = Math.max(2, 6 + frac * 26);
              ctx.strokeStyle = `rgba(${glowRgb}, ${((1 - frac) * 0.55).toFixed(2)})`;
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.arc(emitP.x, emitP.y, rad, -0.58, 0.58);
              ctx.stroke();
            }
            ctx.restore();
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

      // Dual shadowed acrylic wave tank chambers with brushed anodized oscillator driver housings
      const pBox1TL = lab.toScreen(-9.2, 4.35);
      const pBox1BR = lab.toScreen(9.6, 0.85);
      const pBox2TL = lab.toScreen(-9.2, -0.85);
      const pBox2BR = lab.toScreen(9.6, -4.15);
      const isCompact = lab.width < 520;
      const drvW = isCompact ? 15 : 23;

      ctx.save();
      // Soft radial ambient laboratory wash behind chambers
      const bgCX = (pBox1TL.x + pBox1BR.x) * 0.5;
      const bgCY = (pBox1TL.y + pBox2BR.y) * 0.5;
      const bgR = Math.max(40, (pBox1BR.x - pBox1TL.x) * 0.60);
      const bgAmb = ctx.createRadialGradient(bgCX, bgCY, bgR * 0.08, bgCX, bgCY, bgR);
      bgAmb.addColorStop(0, isDark ? 'rgba(56, 189, 248, 0.10)' : 'rgba(14, 165, 233, 0.07)');
      bgAmb.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bgAmb;
      ctx.fillRect(bgCX - bgR, bgCY - bgR * 0.65, bgR * 2, bgR * 1.3);

      const chambers = [
        {
          tl: pBox1TL, br: pBox1BR,
          bgTop: isDark ? 'rgba(8, 47, 73, 0.56)' : 'rgba(224, 242, 254, 0.62)',
          bgMid: isDark ? 'rgba(15, 23, 42, 0.68)' : 'rgba(248, 250, 252, 0.86)',
          bgBot: isDark ? 'rgba(6, 78, 99, 0.42)' : 'rgba(207, 250, 254, 0.56)',
          border: isDark ? 'rgba(56, 189, 248, 0.44)' : 'rgba(2, 132, 199, 0.38)',
          led: '#38bdf8',
        },
        {
          tl: pBox2TL, br: pBox2BR,
          bgTop: isDark ? 'rgba(6, 78, 59, 0.48)' : 'rgba(209, 250, 229, 0.56)',
          bgMid: isDark ? 'rgba(15, 23, 42, 0.68)' : 'rgba(248, 250, 252, 0.86)',
          bgBot: isDark ? 'rgba(6, 95, 70, 0.36)' : 'rgba(209, 250, 229, 0.48)',
          border: isDark ? 'rgba(52, 211, 153, 0.44)' : 'rgba(5, 150, 105, 0.38)',
          led: '#34d399',
        },
      ];

      for (const ch of chambers) {
        const cw = Math.max(12, ch.br.x - ch.tl.x);
        const chH = Math.max(12, ch.br.y - ch.tl.y);
        ctx.save();
        ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.46)' : 'rgba(15, 23, 42, 0.14)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 4;
        const cg = ctx.createLinearGradient(0, ch.tl.y, 0, ch.br.y);
        cg.addColorStop(0, ch.bgTop);
        cg.addColorStop(0.5, ch.bgMid);
        cg.addColorStop(1, ch.bgBot);
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.roundRect(ch.tl.x, ch.tl.y, cw, chH, 10);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        // Clipped interior calibration grid, diagonal glass sheen & inner-right anechoic foam wedges
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(ch.tl.x, ch.tl.y, cw, chH, 10);
        ctx.clip();

        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.10)' : 'rgba(71, 85, 105, 0.10)';
        ctx.lineWidth = 0.8;
        for (const fy of [0.22, 0.78]) {
          const gy = ch.tl.y + chH * fy;
          ctx.beginPath();
          ctx.moveTo(ch.tl.x, gy);
          ctx.lineTo(ch.br.x - 14, gy);
          ctx.stroke();
        }
        const tickCount = isCompact ? 10 : 18;
        for (let ti = 1; ti < tickCount; ti++) {
          const tx = ch.tl.x + (cw - 14) * (ti / tickCount);
          const tl = ti % 3 === 0 ? 7 : 4;
          ctx.beginPath();
          ctx.moveTo(tx, ch.tl.y);
          ctx.lineTo(tx, ch.tl.y + tl);
          ctx.moveTo(tx, ch.br.y);
          ctx.lineTo(tx, ch.br.y - tl);
          ctx.stroke();
        }

        // Diagonal specular acrylic highlight
        ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.032)' : 'rgba(255, 255, 255, 0.34)';
        ctx.beginPath();
        ctx.moveTo(ch.tl.x + cw * 0.14, ch.tl.y);
        ctx.lineTo(ch.tl.x + cw * 0.24, ch.tl.y);
        ctx.lineTo(ch.tl.x + cw * 0.15, ch.br.y);
        ctx.lineTo(ch.tl.x + cw * 0.05, ch.br.y);
        ctx.closePath();
        ctx.fill();

        // 7 inner-right charcoal anechoic foam damper wedges
        const wedgeN = 7;
        const wedgeH = chH / wedgeN;
        const wedgeDepth = isCompact ? 9 : 14;
        ctx.fillStyle = isDark ? '#0f172a' : '#334155';
        ctx.beginPath();
        ctx.moveTo(ch.br.x, ch.tl.y);
        for (let wi = 0; wi < wedgeN; wi++) {
          const wy0 = ch.tl.y + wi * wedgeH;
          ctx.lineTo(ch.br.x - wedgeDepth, wy0 + wedgeH * 0.5);
          ctx.lineTo(ch.br.x - 2, wy0 + wedgeH);
        }
        ctx.lineTo(ch.br.x, ch.br.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(15, 23, 42, 0.30)';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // Top anodized rail glint
        ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.72)';
        ctx.fillRect(ch.tl.x + 8, ch.tl.y + 1, Math.max(0, cw - 16), 2.2);
        ctx.restore();

        // Chamber frame stroke
        ctx.strokeStyle = ch.border;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(ch.tl.x, ch.tl.y, cw, chH, 10);
        ctx.stroke();

        // Brushed-slate left mechanical oscillator driver housing with LED & louvers
        const dx = ch.tl.x - drvW - 2;
        const dy = ch.tl.y + 4;
        const dh = Math.max(16, chH - 8);
        ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;
        const dg = ctx.createLinearGradient(dx, dy, dx + drvW, dy);
        dg.addColorStop(0, '#0f172a');
        dg.addColorStop(0.38, '#334155');
        dg.addColorStop(0.75, '#1e293b');
        dg.addColorStop(1, '#0f172a');
        ctx.fillStyle = dg;
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.55)' : '#475569';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(dx, dy, drvW, dh, 5);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.stroke();

        // Cooling louver vents
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
        ctx.lineWidth = 1;
        for (let lv = 0; lv < 4; lv++) {
          const ly = dy + dh - 10 - lv * 4.5;
          if (ly > dy + 16) {
            ctx.beginPath();
            ctx.moveTo(dx + 3.5, ly);
            ctx.lineTo(dx + drvW - 3.5, ly);
            ctx.stroke();
          }
        }
        // Status LED with radial glow
        const ledX = dx + drvW * 0.5;
        const ledY = dy + 10;
        const ledG = ctx.createRadialGradient(ledX, ledY, 0.5, ledX, ledY, 7);
        ledG.addColorStop(0, ch.led);
        ledG.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = ledG;
        ctx.beginPath();
        ctx.arc(ledX, ledY, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ledX, ledY, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Top panel: Transverse Wave at y = 2.6
      const yT0 = 2.6;
      const pTL = lab.toScreen(-9.0, yT0);
      const pTR = lab.toScreen(9.4, yT0);
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pTL.x, pTL.y);
      ctx.lineTo(pTR.x, pTR.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Translucent gradient wave displacement ribbon relative to equilibrium line yT0
      const pTopEnv = lab.toScreen(0, yT0 + Math.max(0.2, A));
      const pBotEnv = lab.toScreen(0, yT0 - Math.max(0.2, A));
      const ribGrad = ctx.createLinearGradient(0, pTopEnv.y, 0, pBotEnv.y);
      ribGrad.addColorStop(0, isDark ? 'rgba(56, 189, 248, 0.34)' : 'rgba(2, 132, 199, 0.24)');
      ribGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.02)');
      ribGrad.addColorStop(1, isDark ? 'rgba(34, 211, 238, 0.34)' : 'rgba(14, 165, 233, 0.24)');
      ctx.fillStyle = ribGrad;
      ctx.beginPath();
      ctx.moveTo(pTL.x, pTL.y);
      for (let i = 0; i <= 120; i++) {
        const xW = -9.0 + (18.4 * i) / 120;
        const yW = yT0 + A * Math.sin(k * xW - omega * t);
        const sp = lab.toScreen(xW, yW);
        ctx.lineTo(sp.x, sp.y);
      }
      ctx.lineTo(pTR.x, pTR.y);
      ctx.closePath();
      ctx.fill();

      // Vertical chrome slot track, drive rod & radial-shaded amber piston collar at x = -9.0
      const slotTop = lab.toScreen(-9.0, yT0 + 1.4).y;
      const slotBot = lab.toScreen(-9.0, yT0 - 1.4).y;
      ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(100, 116, 139, 0.35)';
      ctx.beginPath();
      ctx.roundRect(pTL.x - 2.5, slotTop, 5, Math.max(6, slotBot - slotTop), 2.5);
      ctx.fill();

      const yDrvT = yT0 + A * Math.sin(k * (-9.0) - omega * t);
      const pPistT = lab.toScreen(-9.0, yDrvT);
      const rodGrad = ctx.createLinearGradient(0, pPistT.y - 2.5, 0, pPistT.y + 2.5);
      rodGrad.addColorStop(0, '#64748b');
      rodGrad.addColorStop(0.45, '#f8fafc');
      rodGrad.addColorStop(1, '#334155');
      ctx.strokeStyle = rodGrad;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pBox1TL.x - 8, pPistT.y);
      ctx.lineTo(pPistT.x, pPistT.y);
      ctx.stroke();

      const pistG = ctx.createRadialGradient(pPistT.x - 2, pPistT.y - 2, 0.8, pPistT.x, pPistT.y, 6.8);
      pistG.addColorStop(0, '#fef3c7');
      pistG.addColorStop(0.45, '#f59e0b');
      pistG.addColorStop(1, '#92400e');
      ctx.fillStyle = pistG;
      ctx.beginPath();
      ctx.arc(pPistT.x, pPistT.y, 6.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.65)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // 3-layer luminous glowing transverse wave stroke
      const traceTransverse = () => {
        ctx.beginPath();
        for (let i = 0; i <= 120; i++) {
          const xW = -9.0 + (18.4 * i) / 120;
          const yW = yT0 + A * Math.sin(k * xW - omega * t);
          const sp = lab.toScreen(xW, yW);
          if (i === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        }
      };
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(34, 211, 238, 0.22)' : 'rgba(2, 132, 199, 0.16)';
      ctx.lineWidth = 11;
      traceTransverse();
      ctx.stroke();
      ctx.shadowColor = isDark ? '#22d3ee' : 'rgba(2, 132, 199, 0.45)';
      ctx.shadowBlur = 9;
      ctx.strokeStyle = isDark ? '#38bdf8' : '#0284c7';
      ctx.lineWidth = 3.6;
      traceTransverse();
      ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.strokeStyle = isDark ? '#e0f2fe' : '#7dd3fc';
      ctx.lineWidth = 1.2;
      traceTransverse();
      ctx.stroke();
      ctx.restore();

      // Discrete 3D glossy particles on transverse wave + vertical crimson excursion track bar
      const N = 31;
      const xTrackT = 0.2;
      const yTrackT = yT0 + A * Math.sin(k * xTrackT - omega * t);
      const pGuideTop = lab.toScreen(xTrackT, yT0 + A);
      const pGuideBot = lab.toScreen(xTrackT, yT0 - A);
      ctx.strokeStyle = isDark ? 'rgba(248, 113, 113, 0.58)' : 'rgba(220, 38, 38, 0.52)';
      ctx.lineWidth = 1.7;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(pGuideTop.x, pGuideTop.y); ctx.lineTo(pGuideBot.x, pGuideBot.y); ctx.stroke();
      ctx.setLineDash([]);
      // End-stop caps on vertical excursion track
      ctx.beginPath();
      ctx.moveTo(pGuideTop.x - 5, pGuideTop.y); ctx.lineTo(pGuideTop.x + 5, pGuideTop.y);
      ctx.moveTo(pGuideBot.x - 5, pGuideBot.y); ctx.lineTo(pGuideBot.x + 5, pGuideBot.y);
      ctx.stroke();

      for (let i = 0; i < N; i++) {
        const xW = -9.0 + (18.4 * i) / (N - 1);
        const yW = yT0 + A * Math.sin(k * xW - omega * t);
        const sp = lab.toScreen(xW, yW);
        const isTrack = i === 15;
        const r = isTrack ? (isCompact ? 6.2 : 7.6) : (isCompact ? 3.2 : 4.2);
        if (isTrack) {
          const rg = ctx.createRadialGradient(sp.x, sp.y, r * 0.3, sp.x, sp.y, r * 2.3);
          rg.addColorStop(0, 'rgba(239, 68, 68, 0.56)');
          rg.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(sp.x, sp.y, r * 2.3, 0, Math.PI * 2); ctx.fill();
        }
        const pg = ctx.createRadialGradient(sp.x - r * 0.35, sp.y - r * 0.35, r * 0.1, sp.x, sp.y, r);
        if (isTrack) {
          pg.addColorStop(0, '#fee2e2');
          pg.addColorStop(0.42, '#ef4444');
          pg.addColorStop(1, '#7f1d1d');
        } else {
          pg.addColorStop(0, '#ecfeff');
          pg.addColorStop(0.45, '#06b6d4');
          pg.addColorStop(1, '#155e75');
        }
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
        ctx.fill();
        if (isTrack) {
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
        }
      }

      // Label & arrowheaded wavelength bracket with pill readout
      const isNarrowTrans = lab.width < 520;
      ctx.fillStyle = isDark ? PALETTE.cyan : '#0e7490';
      drawRichText(ctx, isNarrowTrans ? 'ENİNE DALGA' : 'ENİNE DALGA (Titreşim ⊥ Yayılma)', lab.toScreen(-9.0, 4.95).x, lab.toScreen(-9.0, 4.95).y, isNarrowTrans ? 9.5 : 11.5, '700', 'left');
      const lamL = lab.toScreen(-lambda * 0.5, 4.65);
      const lamR = lab.toScreen(lambda * 0.5, 4.65);
      const lamMid = (lamL.x + lamR.x) * 0.5;
      ctx.strokeStyle = isDark ? PALETTE.amber : '#b45309';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(lamL.x, lamL.y + 6); ctx.lineTo(lamL.x, lamL.y);
      ctx.lineTo(lamR.x, lamR.y); ctx.lineTo(lamR.x, lamR.y + 6);
      if (lamR.x - lamL.x > 22) {
        ctx.moveTo(lamL.x + 5, lamL.y - 3); ctx.lineTo(lamL.x, lamL.y); ctx.lineTo(lamL.x + 5, lamL.y + 3);
        ctx.moveTo(lamR.x - 5, lamR.y - 3); ctx.lineTo(lamR.x, lamR.y); ctx.lineTo(lamR.x - 5, lamR.y + 3);
      }
      ctx.stroke();
      const lamText = `λ = ${fmt(lambda, 1)} m`;
      const lamY = lamL.y - (isNarrowTrans ? 9 : 11);
      ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 251, 235, 0.90)';
      ctx.strokeStyle = isDark ? 'rgba(251, 191, 36, 0.45)' : 'rgba(180, 83, 9, 0.35)';
      ctx.lineWidth = 1;
      const lamPillW = isNarrowTrans ? 58 : 70;
      ctx.beginPath();
      ctx.roundRect(lamMid - lamPillW * 0.5, lamY - 8, lamPillW, 16, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isDark ? PALETTE.amber : '#92400e';
      drawRichText(ctx, lamText, lamMid, lamY + 0.2, isNarrowTrans ? 9.0 : 10.2, '700', 'center');

      // Bottom panel: Longitudinal Wave at y = -2.5 with vertical-faded volumetric compression & rarefaction bands
      const yL0 = -2.5;
      ctx.fillStyle = isDark ? PALETTE.emerald : '#047857';
      const isNarrowWave = lab.width < 520;
      const longLabel = isNarrowWave ? 'BOYUNA DALGA (Titreşim ∥ Yayılma)' : 'BOYUNA DALGA (Titreşim ∥ Yayılma — Sıkışma & Seyrelme)';
      drawRichText(ctx, longLabel, lab.toScreen(-9.0, -0.32).x, lab.toScreen(-9.0, -0.32).y, isNarrowWave ? 9.5 : 11.5, '700', 'left');

      const bandTopY = lab.toScreen(0, yL0 + 1.50).y;
      const bandBotY = lab.toScreen(0, yL0 - 1.50).y;
      const compBandGrad = ctx.createLinearGradient(0, bandTopY, 0, bandBotY);
      compBandGrad.addColorStop(0, 'rgba(16, 185, 129, 0)');
      compBandGrad.addColorStop(0.5, isDark ? 'rgba(16, 185, 129, 0.34)' : 'rgba(5, 150, 105, 0.26)');
      compBandGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
      const rareBandGrad = ctx.createLinearGradient(0, bandTopY, 0, bandBotY);
      rareBandGrad.addColorStop(0, 'rgba(245, 158, 11, 0)');
      rareBandGrad.addColorStop(0.5, isDark ? 'rgba(245, 158, 11, 0.14)' : 'rgba(217, 119, 6, 0.11)');
      rareBandGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');

      for (let s = 0; s < 72; s++) {
        const xA = -9.0 + (18.4 * s) / 72;
        const xB = -9.0 + (18.4 * (s + 1)) / 72;
        const comp = -Math.cos(k * ((xA + xB) * 0.5) - omega * t);
        const pAx = lab.toScreen(xA, yL0).x;
        const pBx = lab.toScreen(xB, yL0).x;
        if (comp > 0.04) {
          ctx.fillStyle = compBandGrad;
          ctx.globalAlpha = comp;
          ctx.fillRect(pAx, bandTopY, pBx - pAx + 1, bandBotY - bandTopY);
        } else if (comp < -0.06) {
          ctx.fillStyle = rareBandGrad;
          ctx.globalAlpha = -comp;
          ctx.fillRect(pAx, bandTopY, pBx - pAx + 1, bandBotY - bandTopY);
        }
      }
      ctx.globalAlpha = 1;

      // Subtle horizontal lane guide lines for longitudinal rows
      ctx.strokeStyle = isDark ? 'rgba(52, 211, 153, 0.13)' : 'rgba(5, 150, 105, 0.14)';
      ctx.lineWidth = 0.9;
      for (let row = -1; row <= 1; row++) {
        const ry = lab.toScreen(0, yL0 + row * 0.72).y;
        ctx.beginPath();
        ctx.moveTo(pBox2TL.x + 6, ry);
        ctx.lineTo(pBox2BR.x - 14, ry);
        ctx.stroke();
      }

      // Reciprocating chrome push-rod & brushed-brass 3D plunger plate at left of longitudinal chamber
      // Clamp longitudinal amplitude so k * aLong <= 0.8 (prevents unphysical particle crossing)
      const aLong = Math.min(A * 0.35, 0.8 / Math.max(0.01, k));
      const dxPist = aLong * Math.sin(k * (-9.0) - omega * t);
      const pPistL1 = lab.toScreen(-9.0 + dxPist, yL0 + 1.38);
      const pPistL2 = lab.toScreen(-9.0 + dxPist, yL0 - 1.38);
      const pMidLY = (pPistL1.y + pPistL2.y) * 0.5;
      const pushG = ctx.createLinearGradient(0, pMidLY - 3, 0, pMidLY + 3);
      pushG.addColorStop(0, '#475569');
      pushG.addColorStop(0.45, '#f8fafc');
      pushG.addColorStop(1, '#334155');
      ctx.strokeStyle = pushG;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(pBox2TL.x - 8, pMidLY);
      ctx.lineTo(pPistL1.x, pMidLY);
      ctx.stroke();

      const plungG = ctx.createLinearGradient(pPistL1.x - 4, 0, pPistL1.x + 4, 0);
      plungG.addColorStop(0, '#92400e');
      plungG.addColorStop(0.42, '#fde68a');
      plungG.addColorStop(0.75, '#f59e0b');
      plungG.addColorStop(1, '#78350f');
      ctx.fillStyle = plungG;
      ctx.beginPath();
      ctx.roundRect(pPistL1.x - 4, pPistL1.y, 8, Math.max(10, pPistL2.y - pPistL1.y), 3);
      ctx.fill();

      const NL = 37;
      const xEqTrackL = -9.0 + (18.4 * 18) / (NL - 1);
      const dxTrackL = aLong * Math.sin(k * xEqTrackL - omega * t);
      // Horizontal crimson excursion guide with end-stop caps for tracked middle particle
      const pHGLeft = lab.toScreen(xEqTrackL - aLong, yL0);
      const pHGRight = lab.toScreen(xEqTrackL + aLong, yL0);
      ctx.strokeStyle = isDark ? 'rgba(248, 113, 113, 0.58)' : 'rgba(220, 38, 38, 0.52)';
      ctx.lineWidth = 1.7;
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(pHGLeft.x, pHGLeft.y); ctx.lineTo(pHGRight.x, pHGRight.y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(pHGLeft.x, pHGLeft.y - 5); ctx.lineTo(pHGLeft.x, pHGLeft.y + 5);
      ctx.moveTo(pHGRight.x, pHGRight.y - 5); ctx.lineTo(pHGRight.x, pHGRight.y + 5);
      ctx.stroke();

      for (let i = 0; i < NL; i++) {
        const xEq = -9.0 + (18.4 * i) / (NL - 1);
        const dx = aLong * Math.sin(k * xEq - omega * t);
        const xW = xEq + dx;
        const isTrackCol = i === 18;
        for (let row = -1; row <= 1; row++) {
          const sp = lab.toScreen(xW, yL0 + row * 0.72);
          const isTrack = isTrackCol && row === 0;
          const r = isTrack ? (isCompact ? 6.2 : 7.6) : (isCompact ? 3.2 : 4.2);
          if (isTrack) {
            const rg = ctx.createRadialGradient(sp.x, sp.y, r * 0.3, sp.x, sp.y, r * 2.3);
            rg.addColorStop(0, 'rgba(239, 68, 68, 0.56)');
            rg.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = rg;
            ctx.beginPath(); ctx.arc(sp.x, sp.y, r * 2.3, 0, Math.PI * 2); ctx.fill();
          }
          const pg = ctx.createRadialGradient(sp.x - r * 0.35, sp.y - r * 0.35, r * 0.1, sp.x, sp.y, r);
          if (isTrack) {
            pg.addColorStop(0, '#fee2e2');
            pg.addColorStop(0.42, '#ef4444');
            pg.addColorStop(1, '#7f1d1d');
          } else {
            pg.addColorStop(0, '#d1fae5');
            pg.addColorStop(0.45, '#10b981');
            pg.addColorStop(1, '#065f46');
          }
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
          ctx.fill();
          if (isTrack) {
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
          }
        }
      }

      // Bottom Brushed Dark-Slate Wave Energy Instrument Console (E ∝ A²·f²)
      const pEL = lab.toScreen(-9.2, -5.05);
      const pER = lab.toScreen(9.6, -5.05);
      const eBarW = Math.max(40, pER.x - pEL.x);
      ctx.save();
      ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.52)' : 'rgba(15, 23, 42, 0.22)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 4;
      const conGrad = ctx.createLinearGradient(0, pEL.y - 15, 0, pEL.y + 15);
      conGrad.addColorStop(0, '#1e293b');
      conGrad.addColorStop(0.5, '#0f172a');
      conGrad.addColorStop(1, '#020617');
      ctx.fillStyle = conGrad;
      ctx.strokeStyle = isDark ? 'rgba(251, 191, 36, 0.56)' : 'rgba(217, 119, 6, 0.62)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(pEL.x, pEL.y - 15, eBarW, 30, 9);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.stroke();

      // Subtle metallic top bezel sheen
      ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.fillRect(pEL.x + 10, pEL.y - 13.5, Math.max(0, eBarW - 20), 1.6);

      const eFrac = clamp(Erel / 9.0, 0, 1);
      const barLeft = pEL.x + eBarW * (isCompact ? 0.34 : 0.26);
      const barWidth = eBarW * (isCompact ? 0.44 : 0.56);
      const barFillW = barWidth * eFrac;

      // Recessed dark groove track
      ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.beginPath();
      ctx.roundRect(barLeft, pEL.y - 5.5, barWidth, 11, 5.5);
      ctx.fill();

      if (barFillW > 1) {
        const eG = ctx.createLinearGradient(barLeft, 0, barLeft + barWidth, 0);
        eG.addColorStop(0, '#22d3ee');
        eG.addColorStop(0.52, '#f59e0b');
        eG.addColorStop(1, '#ef4444');
        ctx.save();
        ctx.shadowColor = eFrac > 0.65 ? 'rgba(239, 68, 68, 0.62)' : 'rgba(245, 158, 11, 0.55)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = eG;
        ctx.beginPath();
        ctx.roundRect(barLeft, pEL.y - 5.5, barFillW, 11, Math.min(5.5, barFillW * 0.5));
        ctx.fill();
        ctx.restore();

        // Top gloss stripe along filled energy gauge
        ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.beginPath();
        ctx.roundRect(barLeft + 2, pEL.y - 4.2, Math.max(0, barFillW - 4), 3, 1.5);
        ctx.fill();

        // Active glowing tip marker
        const tipX = barLeft + barFillW;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(tipX, pEL.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // 10 etched segment tick notches
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.55)';
      ctx.lineWidth = 1.1;
      for (let seg = 1; seg < 10; seg++) {
        const sx = barLeft + (barWidth * seg) / 10;
        ctx.beginPath();
        ctx.moveTo(sx, pEL.y - 5.5);
        ctx.lineTo(sx, pEL.y + 5.5);
        ctx.stroke();
      }

      ctx.fillStyle = '#f1f5f9';
      drawRichText(ctx, 'Bağıl enerji', pEL.x + 12, pEL.y + 0.3, isCompact ? 9.4 : 10.8, '700', 'left');
      ctx.fillStyle = '#fcd34d';
      drawRichText(ctx, fmt(Erel, 2), pER.x - 12, pEL.y + 0.3, isCompact ? 9.6 : 11.2, '700', 'right');
      ctx.restore();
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
      lab.registerScrubHandle(
        'wave_amp',
        0,
        2.2,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.A;
          state.A = clamp(Math.round((base - dyPx / 90) * 10) / 10, 0.2, 1.2);
          state.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'y', hint: '↕ Genlik A', getValue: () => state.A }
      );
      lab.registerScrubHandle(
        'wave_freq',
        7.0,
        4.95,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.f;
          state.f = clamp(Math.round((base + dxPx / 60) * 10) / 10, 0.5, 2.5);
          state.syncUI?.();
        },
        { radius: 20, color: PALETTE.amber, axis: 'x', hint: '⇄ Frekans f', getValue: () => state.f }
      );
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
      { id: 'F', label: 'Germe Kuvveti', min: 10, max: 100, step: 1, default: 36, unit: 'N' },
      { id: 'mu1', label: 'Birim Uzunluk Kütlesi', min: 0.1, max: 1.0, step: 0.01, default: 0.25, unit: 'kg/m' }
    ],
    presets: [
      { label: 'Sabit Uçta Yansıma', values: { scenario: 'fixed', F: 36, mu1: 0.25 } },
      { label: 'Serbest Uçta Yansıma', values: { scenario: 'free', F: 36, mu1: 0.25 } },
      { label: 'Yüksek Gerilim', values: { scenario: 'fixed', F: 81, mu1: 0.25 } },
      { label: 'Ağır Tel', values: { scenario: 'free', F: 36, mu1: 0.64 } }
    ],
    probe: {
      question: 'Germe kuvveti F = 36 N ve birim uzunluk kütlesi μ = 0,25 kg/m olan gergin bir telde oluşturulan atmanın yayılma sürati kaç m/s’dir?',
      options: ['6 m/s', '9 m/s', '12 m/s', '14,4 m/s'],
      correct: 2,
      explanation: 'Germe kuvvetinin birim uzunluk kütlesine oranı 36 / 0,25 = 144 m²/s² olup bu değerin karekökü teldeki atmanın yayılma süratini (12 m/s) verir.'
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
      lab.drawStudioBay({ mode: 'wave' });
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
      // Left metallic tension clamp post, finial cap, bolted footing shoe & harmonic pulse exciter unit
      const pPostTop = lab.toScreen(-9.4, 3.2);
      const pPostBot = lab.toScreen(-9.4, -3.95);
      drawMetalPost(pPostTop.x - 10, pPostTop.y, 12, pPostBot.y - pPostTop.y, false);
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.roundRect(pPostTop.x - 13, pPostTop.y - 5, 18, 5.5, 2);
      ctx.roundRect(pPostBot.x - 16, pPostBot.y - 7, 24, 7.5, [2.5, 2.5, 0, 0]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(pPostBot.x - 11, pPostBot.y - 3.3, 1.7, 0, Math.PI * 2);
      ctx.arc(pPostBot.x + 3, pPostBot.y - 3.3, 1.7, 0, Math.PI * 2);
      ctx.fill();
      // Vertical micro-graduated amplitude scale ticks tucked along right face of left post
      ctx.strokeStyle = lab.isDark ? 'rgba(203, 213, 225, 0.36)' : 'rgba(51, 65, 85, 0.36)';
      ctx.lineWidth = 0.9;
      for (let ay = -3; ay <= 3.01; ay += 0.5) {
        const ty = lab.toScreen(-9.4, ay).y;
        const maj = Math.abs(ay % 1) < 0.01;
        ctx.beginPath();
        ctx.moveTo(pPostTop.x + 2, ty);
        ctx.lineTo(pPostTop.x + (maj ? 8.5 : 5.2), ty);
        ctx.stroke();
      }
      // Electromagnetic harmonic wave exciter housing & knurled tension collar at left terminal (y = 0)
      const excG = ctx.createLinearGradient(pL.x - 26, pL.y - 16, pL.x - 2, pL.y + 16);
      excG.addColorStop(0, '#475569');
      excG.addColorStop(0.5, '#1e293b');
      excG.addColorStop(1, '#0f172a');
      ctx.fillStyle = excG;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pL.x - 22, pL.y - 17, 16, 34, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.lineWidth = 0.9;
      for (let ly = -10; ly <= 10; ly += 4) {
        ctx.beginPath(); ctx.moveTo(pL.x - 19, pL.y + ly); ctx.lineTo(pL.x - 9, pL.y + ly); ctx.stroke();
      }
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath(); ctx.arc(pL.x - 14, pL.y - 13, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(pL.x - 6, pL.y - 5, 6, 10);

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

        // Right-hand anchor post with finial cap, bolted shoe & brass strain-relief collar
        const pRTop = lab.toScreen(9.4, 3.2);
        const pRBot = lab.toScreen(9.4, -3.95);
        drawMetalPost(pRTop.x - 2, pRTop.y, 12, pRBot.y - pRTop.y, false);
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.roundRect(pRTop.x - 5, pRTop.y - 5, 18, 5.5, 2);
        ctx.roundRect(pRBot.x - 8, pRBot.y - 7, 24, 7.5, [2.5, 2.5, 0, 0]);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(pRBot.x - 3, pRBot.y - 3.3, 1.7, 0, Math.PI * 2);
        ctx.arc(pRBot.x + 11, pRBot.y - 3.3, 1.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ca8a04';
        ctx.strokeStyle = '#713f12';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.roundRect(pR.x - 4, pR.y - 6.5, 13, 13, 2);
        ctx.fill();
        ctx.stroke();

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
        ? `v₁ = ${fmt(v1, 1)} m/s  ·  v₂ = ${fmt(v2, 1)} m/s`
        : `Tel sürati ${fmt(v1, 1)} m/s`;
      const reflection = isJunction
        ? `Yansıma ${fmt(rCoef, 2)}  ·  İletim ${fmt(tCoef, 2)}`
        : (scenario === 'fixed'
          ? 'Sabit uçta yansıma · yansıyan atma baş aşağı'
          : 'Serbest uçta yansıma · yansıyan atma baş yukarı');
      lab.queueLabel(speed, 0, 4.2, { color: c.text, bold: true });
      lab.queueLabel(reflection, 0, -4.75, { color: c.text });
      ctx.restore();
      lab.registerScrubHandle(
        'string_tension',
        xBnd,
        0,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.F;
          state.F = clamp(Math.round(base + dxPx * 0.5), 10, 100);
          state.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ Gerilme F (N)', getValue: () => state.F }
      );
      lab.registerScrubHandle(
        'string_mu',
        -6.5,
        0,
        (_dxPx, dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : state.mu1;
          state.mu1 = clamp(Math.round((base - dyPx / 150) * 100) / 100, 0.1, 1.0);
          state.syncUI?.();
        },
        { radius: 20, color: PALETTE.cyan, axis: 'y', hint: '↕ Yoğunluk μ₁', getValue: () => state.mu1 }
      );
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
    boundary: 'Model sığ suda ilerleyen dalgalarla sınırlıdır. Su derinliği her bölge içinde sabit kabul edilir.',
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
      lab.drawStudioBay({ mode: 'wave' });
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
      const isDark = lab.isDark;
      const tankW = Math.max(20, pBR.x - pTL.x);
      const tankH = Math.max(20, pBR.y - pTL.y);
      const halfLW = Math.max(1, pMidT.x - pTL.x);
      const halfRW = Math.max(1, pBR.x - pMidT.x);
      const pad = 12;

      // Shadowed brushed anodized aluminum ripple tank outer chassis frame
      ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.56)' : 'rgba(15, 23, 42, 0.28)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      const chassisGrad = ctx.createLinearGradient(pTL.x - pad, pTL.y - pad, pBR.x + pad, pBR.y + pad);
      if (isDark) {
        chassisGrad.addColorStop(0, '#334155');
        chassisGrad.addColorStop(0.28, '#1e293b');
        chassisGrad.addColorStop(0.65, '#334155');
        chassisGrad.addColorStop(1, '#0f172a');
      } else {
        chassisGrad.addColorStop(0, '#e2e8f0');
        chassisGrad.addColorStop(0.32, '#cbd5e1');
        chassisGrad.addColorStop(0.68, '#94a3b8');
        chassisGrad.addColorStop(1, '#cbd5e1');
      }
      ctx.fillStyle = chassisGrad;
      ctx.beginPath();
      ctx.roundRect(pTL.x - pad, pTL.y - pad, tankW + pad * 2, tankH + pad * 2, 13);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.45)' : 'rgba(71, 85, 105, 0.48)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Inner chamfered bevel glint
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(pTL.x - pad + 2, pTL.y - pad + 2, tankW + pad * 2 - 4, tankH + pad * 2 - 4, 11);
      ctx.stroke();

      // Four radially shaded stainless corner socket bolts
      const bolts = [
        [pTL.x - pad * 0.52, pTL.y - pad * 0.52],
        [pBR.x + pad * 0.52, pTL.y - pad * 0.52],
        [pTL.x - pad * 0.52, pBR.y + pad * 0.52],
        [pBR.x + pad * 0.52, pBR.y + pad * 0.52],
      ];
      for (const [bx, by] of bolts) {
        const bg = ctx.createRadialGradient(bx - 1.1, by - 1.1, 0.4, bx, by, 3.6);
        bg.addColorStop(0, '#f8fafc');
        bg.addColorStop(0.6, '#94a3b8');
        bg.addColorStop(1, '#334155');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(bx - 1.7, by - 1.2);
        ctx.lineTo(bx + 1.7, by + 1.2);
        ctx.stroke();
      }

      // Rich depth-coded backlit shadowgraph water linear gradients (darker = deeper, brighter = shallower)
      const d1 = clamp(state.h1 / 0.50, 0, 1);
      const d2 = clamp(state.h2 / 0.50, 0, 1);
      const waterGrad1 = ctx.createLinearGradient(pTL.x, pTL.y, pMidT.x, pMidB.y);
      if (isDark) {
        waterGrad1.addColorStop(0, `rgba(14, 116, 144, ${(0.36 + d1 * 0.34).toFixed(2)})`);
        waterGrad1.addColorStop(0.5, `rgba(6, 95, 128, ${(0.46 + d1 * 0.34).toFixed(2)})`);
        waterGrad1.addColorStop(1, `rgba(8, 47, 73, ${(0.64 + d1 * 0.28).toFixed(2)})`);
      } else {
        waterGrad1.addColorStop(0, `rgba(103, 232, 249, ${(0.34 + d1 * 0.32).toFixed(2)})`);
        waterGrad1.addColorStop(0.5, `rgba(34, 211, 238, ${(0.28 + d1 * 0.38).toFixed(2)})`);
        waterGrad1.addColorStop(1, `rgba(8, 145, 178, ${(0.32 + d1 * 0.42).toFixed(2)})`);
      }
      ctx.fillStyle = waterGrad1;
      ctx.fillRect(pTL.x, pTL.y, halfLW, tankH);

      if (barrier) {
        // Machined hatched slate baffle region behind reflecting mirror wall
        const bafGrad = ctx.createLinearGradient(pMidT.x, pMidT.y, pBR.x, pBR.y);
        bafGrad.addColorStop(0, isDark ? '#1e293b' : '#cbd5e1');
        bafGrad.addColorStop(1, isDark ? '#0f172a' : '#94a3b8');
        ctx.fillStyle = bafGrad;
        ctx.fillRect(pMidT.x, pMidT.y, halfRW, tankH);
        ctx.save();
        ctx.beginPath();
        ctx.rect(pMidT.x, pMidT.y, halfRW, tankH);
        ctx.clip();
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(51, 65, 85, 0.18)';
        ctx.lineWidth = 1.2;
        for (let hx = pMidT.x - tankH; hx < pBR.x + tankH; hx += 16) {
          ctx.beginPath();
          ctx.moveTo(hx, pBR.y);
          ctx.lineTo(hx + tankH, pMidT.y);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        const waterGrad2 = ctx.createLinearGradient(pMidT.x, pMidT.y, pBR.x, pBR.y);
        if (isDark) {
          waterGrad2.addColorStop(0, `rgba(5, 150, 105, ${(0.34 + d2 * 0.34).toFixed(2)})`);
          waterGrad2.addColorStop(0.5, `rgba(6, 95, 70, ${(0.46 + d2 * 0.34).toFixed(2)})`);
          waterGrad2.addColorStop(1, `rgba(6, 78, 59, ${(0.64 + d2 * 0.28).toFixed(2)})`);
        } else {
          waterGrad2.addColorStop(0, `rgba(110, 231, 183, ${(0.34 + d2 * 0.30).toFixed(2)})`);
          waterGrad2.addColorStop(0.5, `rgba(52, 211, 153, ${(0.28 + d2 * 0.36).toFixed(2)})`);
          waterGrad2.addColorStop(1, `rgba(5, 150, 105, ${(0.30 + d2 * 0.40).toFixed(2)})`);
        }
        ctx.fillStyle = waterGrad2;
        ctx.fillRect(pMidT.x, pMidT.y, halfRW, tankH);
      }

      // Clipped frosted acrylic submerged refraction plate on the shallower side
      const shallowLeft = state.h1 < state.h2 - 0.01;
      const shallowRight = state.h2 < state.h1 - 0.01;
      if (!barrier && (shallowLeft || shallowRight)) {
        const sX1 = shallowLeft ? pTL.x : pMidT.x;
        const sW = shallowLeft ? halfLW : halfRW;
        ctx.save();
        ctx.beginPath();
        ctx.rect(sX1, pTL.y, sW, tankH);
        ctx.clip();
        ctx.fillStyle = isDark ? 'rgba(226, 232, 240, 0.11)' : 'rgba(255, 255, 255, 0.28)';
        ctx.fillRect(sX1, pTL.y, sW, tankH);
        ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = 1;
        for (let gx = sX1 - tankH; gx < sX1 + sW + tankH; gx += 22) {
          ctx.beginPath();
          ctx.moveTo(gx, pBR.y);
          ctx.lineTo(gx + tankH, pTL.y);
          ctx.stroke();
        }
        // Chamfered submerged glass step highlight adjacent to x = 0
        const bevelX = shallowLeft ? pMidT.x - 6 : pMidT.x;
        const bevG = ctx.createLinearGradient(bevelX, 0, bevelX + 6, 0);
        bevG.addColorStop(0, shallowLeft ? 'rgba(255,255,255,0)' : 'rgba(255,255,255,0.48)');
        bevG.addColorStop(1, shallowLeft ? 'rgba(255,255,255,0.48)' : 'rgba(255,255,255,0)');
        ctx.fillStyle = bevG;
        ctx.fillRect(bevelX, pTL.y, 6, tankH);
        ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.20)' : 'rgba(255, 255, 255, 0.60)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(sX1 + 2, pTL.y + 2, Math.max(0, sW - 4), Math.max(0, tankH - 4));
        ctx.restore();
      }

      // Overhead halogen shadowgraph lamp radial hotspot glow & subtle perimeter vignette
      const pMidC = lab.toScreen(0, yMid);
      ctx.save();
      ctx.beginPath();
      ctx.rect(pTL.x, pTL.y, barrier ? halfLW : tankW, tankH);
      ctx.clip();
      const lampX = barrier ? pTL.x + halfLW * 0.56 : pMidC.x;
      const lampR = Math.max(30, tankW * 0.54);
      const lampG = ctx.createRadialGradient(lampX, pMidC.y, lampR * 0.04, lampX, pMidC.y, lampR);
      lampG.addColorStop(0, isDark ? 'rgba(224, 242, 254, 0.16)' : 'rgba(255, 255, 255, 0.34)');
      lampG.addColorStop(0.55, 'rgba(255, 255, 255, 0.04)');
      lampG.addColorStop(1, isDark ? 'rgba(2, 6, 23, 0.42)' : 'rgba(15, 23, 42, 0.14)');
      ctx.fillStyle = lampG;
      ctx.fillRect(pTL.x, pTL.y, tankW, tankH);
      ctx.restore();

      // Subtle engraved circular protractor dial at boundary incidence point (0, yMid)
      const dialR = Math.max(18, Math.min(tankH * 0.34, halfLW * 0.48));
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(248, 250, 252, 0.18)' : 'rgba(15, 23, 42, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(pMidC.x, pMidC.y, dialR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pMidC.x, pMidC.y, dialR * 0.72, 0, Math.PI * 2);
      ctx.setLineDash([2.5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let deg = 0; deg < 360; deg += 15) {
        const rad = deg2rad(deg);
        const major = deg % 45 === 0;
        const rIn = dialR * (major ? 0.84 : 0.91);
        ctx.beginPath();
        ctx.moveTo(pMidC.x + Math.cos(rad) * rIn, pMidC.y + Math.sin(rad) * rIn);
        ctx.lineTo(pMidC.x + Math.cos(rad) * dialR, pMidC.y + Math.sin(rad) * dialR);
        ctx.stroke();
      }
      ctx.restore();

      // Draw animated parallel shadowgraph wavefronts with exact phase continuity along boundary x = 0!
      // A common magnification keeps the wavefront phase continuous at the interface.
      const worldLamScale = 2.4;
      const drawFronts = (xMin, xMax, angleRad, lamW, color, crestCore) => {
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
        const stepPx = step * lab.scale;
        const shift = (state.phase % 1) * step;
        const limit = Math.ceil(Math.hypot(9.6, (yTop - yBot) / 2) / step) + 1;

        for (let n = -limit; n <= limit; n++) {
          // Offset dark shadowgraph trough band halfway between crests
          const dT = (n - 0.5) * step + shift;
          const tA = lab.toScreen(kx * dT - tx * 18, yMid + ky * dT - ty * 18);
          const tB = lab.toScreen(kx * dT + tx * 18, yMid + ky * dT + ty * 18);
          ctx.strokeStyle = isDark ? 'rgba(2, 6, 23, 0.24)' : 'rgba(15, 23, 42, 0.11)';
          ctx.globalAlpha = 1;
          ctx.lineWidth = Math.max(1, Math.min(8, stepPx * 0.34));
          ctx.beginPath();
          ctx.moveTo(tA.x, tA.y);
          ctx.lineTo(tB.x, tB.y);
          ctx.stroke();

          // Luminous water caustic crest bloom + crisp bright filament
          const d = n * step + shift;
          const cxW = kx * d;
          const cyW = yMid + ky * d;
          const pA = lab.toScreen(cxW - tx * 18, cyW - ty * 18);
          const pB = lab.toScreen(cxW + tx * 18, cyW + ty * 18);
          ctx.strokeStyle = color;
          ctx.globalAlpha = isDark ? 0.30 : 0.26;
          ctx.lineWidth = Math.max(1.5, Math.min(8.5, stepPx * 0.58));
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.lineTo(pB.x, pB.y);
          ctx.stroke();

          ctx.globalAlpha = 0.96;
          ctx.lineWidth = Math.max(1.1, Math.min(2.6, stepPx * 0.24));
          ctx.stroke();

          if (stepPx > 14) {
            ctx.strokeStyle = crestCore;
            ctx.globalAlpha = isDark ? 0.72 : 0.62;
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }

          // Wave-crest propagation chevrons along (kx, ky)
          const tickLen = Math.min(0.28, step * 0.32);
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.45;
          ctx.globalAlpha = 0.78;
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

      drawFronts(-9.6, 0, th1, lam1, PALETTE.cyan, '#ecfeff');
      if (!reflected) {
        drawFronts(0, 9.6, th2, lam2, PALETTE.emerald, '#ecfdf5');
      } else {
        drawFronts(-9.6, 0, Math.PI - th1, lam1, PALETTE.red, '#fee2e2');
      }

      // Detailed oscillating brass plane-wave mechanical dipper blade & central eccentric motor puck
      const dipOff = Math.sin(state.phase * Math.PI * 2) * 0.14;
      const dipCXW = -7.7 + dipOff * Math.cos(th1);
      const dipCYW = yMid - dipOff * Math.sin(th1);
      const pDip1 = lab.toScreen(dipCXW + 1.25 * Math.sin(th1), dipCYW + 1.25 * Math.cos(th1));
      const pDip2 = lab.toScreen(dipCXW - 1.25 * Math.sin(th1), dipCYW - 1.25 * Math.cos(th1));
      const pDipC = lab.toScreen(dipCXW, dipCYW);
      const pArmL = lab.toScreen(dipCXW + 0.65 * Math.sin(th1) - 0.72 * Math.cos(th1), dipCYW + 0.65 * Math.cos(th1) + 0.72 * Math.sin(th1));
      const pArmR = lab.toScreen(dipCXW - 0.65 * Math.sin(th1) - 0.72 * Math.cos(th1), dipCYW - 0.65 * Math.cos(th1) + 0.72 * Math.sin(th1));
      const pDipL = lab.toScreen(dipCXW + 0.65 * Math.sin(th1), dipCYW + 0.65 * Math.cos(th1));
      const pDipR = lab.toScreen(dipCXW - 0.65 * Math.sin(th1), dipCYW - 0.65 * Math.cos(th1));

      ctx.save();
      // Support linkage rods
      ctx.strokeStyle = isDark ? '#cbd5e1' : '#475569';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pArmL.x, pArmL.y); ctx.lineTo(pDipL.x, pDipL.y);
      ctx.moveTo(pArmR.x, pArmR.y); ctx.lineTo(pDipR.x, pDipR.y);
      ctx.stroke();

      // Ripple glow halo around oscillating blade
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
      ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(pDip1.x, pDip1.y); ctx.lineTo(pDip2.x, pDip2.y); ctx.stroke();

      // Shadowed brass dipper bar
      ctx.shadowColor = 'rgba(0, 0, 0, 0.40)';
      ctx.shadowBlur = 7;
      ctx.shadowOffsetY = 2;
      const dipGrad = ctx.createLinearGradient(pDip1.x, pDip1.y, pDip2.x, pDip2.y);
      dipGrad.addColorStop(0, '#b45309');
      dipGrad.addColorStop(0.35, '#fde68a');
      dipGrad.addColorStop(0.65, '#f59e0b');
      dipGrad.addColorStop(1, '#92400e');
      ctx.strokeStyle = dipGrad;
      ctx.lineWidth = 6.2;
      ctx.beginPath(); ctx.moveTo(pDip1.x, pDip1.y); ctx.lineTo(pDip2.x, pDip2.y); ctx.stroke();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Central eccentric vibrator motor puck
      const puckG = ctx.createRadialGradient(pDipC.x - 1.8, pDipC.y - 1.8, 0.8, pDipC.x, pDipC.y, 6.2);
      puckG.addColorStop(0, '#f8fafc');
      puckG.addColorStop(0.5, '#64748b');
      puckG.addColorStop(1, '#0f172a');
      ctx.fillStyle = puckG;
      ctx.beginPath();
      ctx.arc(pDipC.x, pDipC.y, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // Polished metallic reflecting mirror strip (barrier) or crisp refraction interface line at x = 0
      if (barrier) {
        const mirG = ctx.createLinearGradient(pMidT.x - 4, 0, pMidT.x + 3, 0);
        mirG.addColorStop(0, '#e0f2fe');
        mirG.addColorStop(0.45, '#94a3b8');
        mirG.addColorStop(1, '#1e293b');
        ctx.fillStyle = mirG;
        ctx.fillRect(pMidT.x - 3.5, pMidT.y, 6.5, tankH);
      } else {
        ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.92)' : '#0f172a';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(pMidT.x, pMidT.y); ctx.lineTo(pMidB.x, pMidB.y); ctx.stroke();
      }

      // Normal line N
      const pNL = lab.toScreen(-9.6, yMid);
      const pNR = lab.toScreen(9.6, yMid);
      ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.56)' : 'rgba(15, 23, 42, 0.48)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(pNL.x, pNL.y); ctx.lineTo(pNR.x, pNR.y); ctx.stroke();
      ctx.setLineDash([]);

      // Inner tank glass border with subtle top recessed shadow
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.50)' : 'rgba(51, 65, 85, 0.52)';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(pTL.x, pTL.y, tankW, tankH);

      // Compact panes keep each glassmorphic label pill inside its own half of the tank.
      const compactLabels = tankW < 340;
      const firstLabel = compactLabels
        ? `1. Ortam · λ₁=${fmt(lam1, 2)} m`
        : `1. Ortam · h₁=${fmt(state.h1, 2)} m · λ₁=${fmt(lam1, 2)} m`;
      const secondLabel = compactLabels
        ? `2. Ortam · λ₂=${fmt(lam2, 2)} m`
        : `2. Ortam · h₂=${fmt(state.h2, 2)} m · λ₂=${fmt(lam2, 2)} m`;
      const labelFont = compactLabels ? 9.4 : 10.6;
      const drawGlassPill = (text, cx, cy, maxW, accent) => {
        ctx.save();
        ctx.font = `700 ${labelFont}px "Inter", system-ui, sans-serif`;
        const tw = typeof ctx.measureText === 'function' ? ctx.measureText(text).width : text.length * labelFont * 0.58;
        const pw = Math.min(Math.max(20, maxW), tw + (compactLabels ? 10 : 16));
        const ph = compactLabels ? 17 : 20;
        ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.84)';
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(cx - pw * 0.5, cy - ph * 0.5, pw, ph, ph * 0.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = c.text;
        drawRichText(ctx, text, cx, cy + 0.3, labelFont, '700', 'center');
        ctx.restore();
      };
      drawGlassPill(firstLabel, (pTL.x + pMidT.x) * 0.5, pTL.y + 15, halfLW - 8, isDark ? 'rgba(56, 189, 248, 0.45)' : 'rgba(2, 132, 199, 0.35)');
      drawGlassPill(
        barrier ? 'Düz engel' : isTIR ? 'Tam yansıma' : secondLabel,
        (pMidT.x + pBR.x) * 0.5, pMidT.y + 15, halfRW - 8,
        barrier ? 'rgba(148, 163, 184, 0.45)' : isTIR ? 'rgba(248, 113, 113, 0.50)' : (isDark ? 'rgba(52, 211, 153, 0.45)' : 'rgba(5, 150, 105, 0.35)')
      );

      if (!barrier) {
        // Upgraded Bottom Side-View Depth Cross-Section Inset
        const csTL = lab.toScreen(-9.6, -4.05);
        const csMid = lab.toScreen(0, -4.05);
        const csBR = lab.toScreen(9.6, -5.65);
        const csW = Math.max(20, csBR.x - csTL.x);
        const csH = Math.max(12, csBR.y - csTL.y);
        const csLW = Math.max(1, csMid.x - csTL.x);
        const csRW = Math.max(1, csBR.x - csMid.x);

        ctx.save();
        ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(15, 23, 42, 0.16)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 3;
        ctx.fillStyle = isDark ? '#0b1220' : '#f1f5f9';
        ctx.beginPath();
        ctx.roundRect(csTL.x, csTL.y, csW, csH, 8);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        // Clipped water columns, frosted hatched riser slabs & animated rippled water surface
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(csTL.x + 1.5, csTL.y + 1.5, Math.max(1, csW - 3), Math.max(1, csH - 3), 7);
        ctx.clip();

        const waterInset = Math.min(7, csH * 0.20);
        const availH = Math.max(0, csH - waterInset - 2);
        const depthScale = availH / 0.50;
        const h1Px = clamp(state.h1 * depthScale, 0, availH);
        const h2Px = clamp(state.h2 * depthScale, 0, availH);
        const surfTop = csTL.y + waterInset;

        // Left & right water vertical gradients
        const wg1 = ctx.createLinearGradient(0, surfTop, 0, surfTop + Math.max(2, h1Px));
        wg1.addColorStop(0, isDark ? 'rgba(56, 189, 248, 0.72)' : 'rgba(34, 211, 238, 0.64)');
        wg1.addColorStop(1, isDark ? 'rgba(8, 145, 178, 0.52)' : 'rgba(8, 145, 178, 0.44)');
        ctx.fillStyle = wg1;
        ctx.fillRect(csTL.x, surfTop, csLW, h1Px);

        const wg2 = ctx.createLinearGradient(0, surfTop, 0, surfTop + Math.max(2, h2Px));
        wg2.addColorStop(0, isDark ? 'rgba(52, 211, 153, 0.72)' : 'rgba(52, 211, 153, 0.62)');
        wg2.addColorStop(1, isDark ? 'rgba(5, 150, 105, 0.52)' : 'rgba(5, 150, 105, 0.44)');
        ctx.fillStyle = wg2;
        ctx.fillRect(csMid.x, surfTop, csRW, h2Px);

        // Submerged frosted acrylic riser glass blocks with diagonal hatch & top bevel rim
        for (const [rx, rw, hp] of [[csTL.x, csLW, h1Px], [csMid.x, csRW, h2Px]]) {
          const slabY = surfTop + hp;
          const slabH = Math.max(0, csBR.y - slabY);
          if (slabH > 1) {
            const sg = ctx.createLinearGradient(0, slabY, 0, csBR.y);
            sg.addColorStop(0, isDark ? 'rgba(148, 163, 184, 0.46)' : 'rgba(100, 116, 139, 0.36)');
            sg.addColorStop(1, isDark ? 'rgba(51, 65, 85, 0.72)' : 'rgba(71, 85, 105, 0.54)');
            ctx.fillStyle = sg;
            ctx.fillRect(rx, slabY, rw, slabH);
            ctx.save();
            ctx.beginPath();
            ctx.rect(rx, slabY, rw, slabH);
            ctx.clip();
            ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.16)' : 'rgba(255, 255, 255, 0.34)';
            ctx.lineWidth = 1;
            for (let hx = rx - slabH; hx < rx + rw + slabH; hx += 12) {
              ctx.beginPath();
              ctx.moveTo(hx, csBR.y);
              ctx.lineTo(hx + slabH, slabY);
              ctx.stroke();
            }
            ctx.restore();
            ctx.fillStyle = isDark ? 'rgba(226, 232, 240, 0.48)' : 'rgba(255, 255, 255, 0.76)';
            ctx.fillRect(rx, slabY, rw, 1.8);
          }
        }

        // Animated rippled sinusoidal water surface curve with crisp specular rim
        ctx.beginPath();
        const segs = 64;
        for (let i = 0; i <= segs; i++) {
          const frac = i / segs;
          const wx = csTL.x + csW * frac;
          const lamCur = frac < 0.5 ? Math.max(0.25, lam1) : Math.max(0.25, lam2);
          const wy = surfTop + Math.sin((frac * 18) / lamCur - state.phase * Math.PI * 2) * 1.8;
          if (i === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.strokeStyle = isDark ? 'rgba(224, 242, 254, 0.88)' : 'rgba(255, 255, 255, 0.94)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Center divider hairline at x = 0
        ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.36)' : 'rgba(15, 23, 42, 0.30)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(csMid.x, csTL.y);
        ctx.lineTo(csMid.x, csBR.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Outer cross-section frame rim
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.48)' : 'rgba(100, 116, 139, 0.50)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(csTL.x, csTL.y, csW, csH, 8);
        ctx.stroke();

        const depthLabel = (depth, other, index) => {
          const label = depth === other ? 'Eşit' : (depth > other ? 'Derin' : 'Sığ');
          return `${compactLabels ? '' : 'Yan Kesit · '}h${index}=${fmt(depth * 100, 0)} cm · ${label}`;
        };
        const sectionLabelY = (csBR.y + csTL.y) * 0.5 + 1;
        drawGlassPill(depthLabel(state.h1, state.h2, '₁'), (csTL.x + csMid.x) * 0.5, sectionLabelY, csLW - 8, isDark ? 'rgba(56, 189, 248, 0.42)' : 'rgba(8, 145, 178, 0.34)');
        drawGlassPill(depthLabel(state.h2, state.h1, '₂'), (csMid.x + csBR.x) * 0.5, sectionLabelY, csRW - 8, isDark ? 'rgba(52, 211, 153, 0.42)' : 'rgba(5, 150, 105, 0.34)');
        ctx.restore();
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
      lab.registerHandle(
        'wave_angle',
        -incoming * Math.cos(th1),
        yMid + incoming * Math.sin(th1),
        (wx, wy) => {
          const dx = Math.max(0.2, -wx);
          const dy = Math.max(0, wy - yMid);
          state.theta1 = clamp(Math.round((Math.atan2(dy, dx) * 180) / Math.PI), 0, 70);
          state.syncUI?.();
        },
        { radius: 18, color: PALETTE.amber, hint: 'Gelme açısı θ₁' }
      );
      if (!barrier) {
        lab.registerScrubHandle(
          'depth_h2',
          5.2,
          yMid,
          (_dxPx, dyPx, startVal) => {
            const base = Number.isFinite(startVal) ? startVal : state.h2;
            state.h2 = clamp(Math.round((base - dyPx / 260) * 100) / 100, 0.05, 0.5);
            state.syncUI?.();
          },
          { radius: 22, color: PALETTE.emerald, axis: 'y', hint: '↕ Derinlik h₂', getValue: () => state.h2 }
        );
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
        headers: ['h₁ (m)', 'h₂ (m)', 'v₁ (m/s)', 'v₂ (m/s)', 'θ₁ (°)', 'θ₂ (°)'],
        row: [fmt(state.h1, 2), fmt(state.h2, 2), fmt(v1, 2), isTIR ? '—' : fmt(v2, 2), fmt(state.theta1, 0), isTIR ? 'Tam Yansıma' : fmt(th2Deg, 1)],
        plot: {
          title: 'Kırılma Açısı Grafiği',
          xLabel: 'θ₁ (°)',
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
      question: 'P dalgası hızı v_P = 6 km/s ve S dalgası hızı v_S = 3 km/s olan bir bölgede sismograf, P ve S dalgaları arasında Δt = 15 s gecikme ölçerse odak uzaklığı R kaç km’dir?',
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
      lab.drawStudioBay({ mode: 'wave' });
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
      // Soft atmospheric horizon sky strip above ground surface
      const skyH = 26;
      const atmoG = ctx.createLinearGradient(0, pCrustTL.y - skyH, 0, pCrustTL.y);
      atmoG.addColorStop(0, lab.isDark ? 'rgba(14, 116, 144, 0)' : 'rgba(125, 211, 252, 0)');
      atmoG.addColorStop(1, lab.isDark ? 'rgba(14, 116, 144, 0.24)' : 'rgba(125, 211, 252, 0.36)');
      ctx.fillStyle = atmoG;
      ctx.fillRect(pCrustTL.x, pCrustTL.y - skyH, crustW, skyH);

      // Steel cross-section diorama tray outer frame lip
      ctx.strokeStyle = lab.isDark ? '#475569' : '#64748b';
      ctx.lineWidth = 3.2;
      ctx.strokeRect(pCrustTL.x - 1.5, pCrustTL.y - 1.5, crustW + 3, crustH + 3);

      ctx.fillStyle = crustGrad;
      ctx.fillRect(pCrustTL.x, pCrustTL.y, crustW, crustH);

      // Subtle layered turf & organic topsoil surface ribbon
      const turfG = ctx.createLinearGradient(0, pCrustTL.y - 3, 0, pCrustTL.y + 6.5);
      turfG.addColorStop(0, lab.isDark ? '#3f6212' : '#4d7c0f');
      turfG.addColorStop(0.55, lab.isDark ? '#365314' : '#65a30d');
      turfG.addColorStop(1, '#5c4033');
      ctx.fillStyle = turfG;
      ctx.fillRect(pCrustTL.x, pCrustTL.y - 2, crustW, 8);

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

      studioArt.surface(ctx,'rock',pCrustTL.x,pCrustTL.y+4,crustW,crustH-4,.78);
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

      // Jagged oblique tectonic fault-line fracture trace crossing hypocenter focus
      ctx.save();
      const faultPts = [
        [-28, -42], [-18, -25], [-9, -14], [0, 0], [11, 16], [19, 29], [31, 46]
      ];
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.34)';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      faultPts.forEach(([dxF, dyF], i) => {
        if (i === 0) ctx.moveTo(pHypo.x + dxF, pHypo.y + dyF);
        else ctx.lineTo(pHypo.x + dxF, pHypo.y + dyF);
      });
      ctx.stroke();
      ctx.strokeStyle = 'rgba(30, 18, 14, 0.78)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Secondary micro-splinter fracture branches
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(30, 18, 14, 0.56)';
      ctx.beginPath();
      ctx.moveTo(pHypo.x - 9, pHypo.y - 14); ctx.lineTo(pHypo.x + 6, pHypo.y - 24);
      ctx.moveTo(pHypo.x + 11, pHypo.y + 16); ctx.lineTo(pHypo.x - 5, pHypo.y + 28);
      ctx.stroke();
      // Left borehole graduated ruler hatch marks (unlabeled mirror ticks)
      ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.44)' : 'rgba(15, 23, 42, 0.40)';
      ctx.lineWidth = 1;
      for (let kmL = 5; kmL <= 60; kmL += 5) {
        const dyL = pCrustTL.y + kmL * pxPerKm;
        if (dyL < pCrustBR.y - 4) {
          ctx.beginPath();
          ctx.moveTo(pCrustTL.x, dyL);
          ctx.lineTo(pCrustTL.x + (kmL % 15 === 0 ? 7 : 3.8), dyL);
          ctx.stroke();
        }
      }
      // Subtle horizontal sedimentary micro-bedding dashes across strata
      ctx.strokeStyle = 'rgba(30, 20, 16, 0.14)';
      ctx.lineWidth = 1;
      for (let bi = 0; bi < 18; bi++) {
        const bxB = pCrustTL.x + ((bi * 97 + 29) % Math.max(20, Math.round(crustW - 36))) + 10;
        const byB = pCrustTL.y + ((bi * 53 + 19) % Math.max(18, Math.round(crustH - 22))) + 12;
        ctx.beginPath();
        ctx.moveTo(bxB, byB);
        ctx.lineTo(bxB + 14 + (bi % 3) * 7, byB + (bi % 2 === 0 ? 1 : -1));
        ctx.stroke();
      }
      ctx.restore();

      // Deterministic geological rock speckle & depth scale ticks along right wall of crust block
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      for (let g = 0; g < 36; g++) {
        const gx = pCrustTL.x + ((g * 83 + 17) % Math.max(12, Math.round(crustW - 12))) + 6;
        const gy = pCrustTL.y + ((g * 47 + 11) % Math.max(12, Math.round(crustH - 12))) + 6;
        ctx.fillRect(gx, gy, g % 3 === 0 ? 4 : 2.5, 1.8);
      }
      ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.52)' : 'rgba(15, 23, 42, 0.45)';
      ctx.font = '600 8.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      for (const km of [15, 30, 45]) {
        const dy = pCrustTL.y + km * pxPerKm;
        if (dy < pCrustBR.y - 6) {
          ctx.beginPath(); ctx.moveTo(pCrustBR.x, dy); ctx.lineTo(pCrustBR.x - 6, dy); ctx.stroke();
          const dTxt = `-${km} km`;
          const dw = ctx.measureText(dTxt).width + 6;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.80)';
          ctx.beginPath();
          ctx.roundRect(pCrustBR.x - 6 - dw, dy - 6, dw, 12, 3);
          ctx.fill();
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(dTxt, pCrustBR.x - 9, dy + 3);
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
      const staSpriteW = clamp(lab.scale * 2.25, 36, 62);
      studioArt.metal(ctx,stationX-stationW*.76,pSta.y,stationW*1.52,6);
      for(const d of [-1,1])studioArt.knurl(ctx,stationX+d*stationW*.58-3,pSta.y+6,6,10,true);
      const staSpriteDrawn = drawSimSprite(ctx, 'seismic_station', stationX, pSta.y + 1, {
        targetW: staSpriteW,
        anchorY: 'bottom',
      });
      if (!staSpriteDrawn) {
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
      }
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

      // Live P/S arrival beacon LED above station antenna
      const beaconX = staSpriteDrawn ? stationX + staSpriteW * 0.16 : stationX + stationW * 0.25;
      studioArt.metal(ctx,stationX-stationW*.74,pSta.y-2,stationW*1.48,5);
      for(const d of [-1,1])studioArt.collar(ctx,stationX+d*stationW*.58,pSta.y+1,3.4,4);
      const beaconY = staSpriteDrawn ? pSta.y - staSpriteW * 0.78 : pSta.y - stationH * 1.88;
      if (!staSpriteDrawn) {
        ctx.strokeStyle = lab.isDark ? '#cbd5e1' : '#334155';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(stationX + stationW * 0.25, pSta.y - stationH * 1.25);
        ctx.lineTo(stationX + stationW * 0.25, pSta.y - stationH * 1.85);
        ctx.stroke();
      }
      const beaconCol = t >= tS ? '#ef4444' : t >= tP ? '#22d3ee' : '#94a3b8';
      if (t >= tP) {
        ctx.fillStyle = t >= tS ? 'rgba(239,68,68,0.34)' : 'rgba(34,211,238,0.34)';
        ctx.beginPath();
        ctx.arc(beaconX, beaconY, 6.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = beaconCol;
      ctx.beginPath();
      ctx.arc(beaconX, beaconY, 3.0, 0, Math.PI * 2);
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
      lab.registerHandle(
        'quake_station',
        staX,
        surfY,
        (wx) => {
          state.dist = clamp(Math.round(((wx - epiX) / kmScale) / 5) * 5, 20, 180);
          state.syncUI?.();
        },
        { radius: 18, color: PALETTE.cyan, hint: 'İstasyon uzaklığı' }
      );
      lab.registerHandle(
        'quake_depth',
        hypoX,
        hypoY,
        (_wx, wy) => {
          state.depth = clamp(Math.round(((surfY - wy) / kmScale) / 5) * 5, 5, 40);
          state.syncUI?.();
        },
        { radius: 18, color: PALETTE.red, hint: 'Odak derinliği' }
      );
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

// Shared by the drawing, the 3D readout, the table and the power curve. P is in kW.
function calcPlant(type, r, n) {
  if (type === 'wind') {
    const A = Math.PI * 25 * 25;
    const P = n * 0.5 * 1.225 * A * Math.pow(r, 3) * 0.42 / 1000;
    return { P, eta: 42, co2: 0, renewable: 'Yenilenebilir', isRen: true, color: PALETTE.cyan, name: 'Rüzgâr', resText: `${fmt(r, 1)} m/s` };
  }
  if (type === 'solar') {
    const P = (n * r * 70 * 3000 * 0.22) / 1000;
    return { P, eta: 22, co2: 0, renewable: 'Yenilenebilir', isRen: true, color: PALETTE.amber, name: 'Güneş', resText: `${fmt(r * 70, 0)} W/m²` };
  }
  if (type === 'hydro') {
    const P = (n * 1000 * CONST.g * (r * 0.9) * 45 * 0.88) / 1000;
    return { P, eta: 88, co2: 0, renewable: 'Yenilenebilir', isRen: true, color: '#38bdf8', name: 'Hidroelektrik', resText: `${fmt(r * 0.9, 1)} m³/s` };
  }
  if (type === 'geothermal') {
    const P = n * r * 290 * 0.18;
    return { P, eta: 18, co2: 38, renewable: 'Yenilenebilir', isRen: true, color: '#fb923c', name: 'Jeotermal', resText: `${fmt(120 + r * 12, 0)} °C` };
  }
  if (type === 'biomass') {
    const P = n * r * 210 * 0.32;
    return { P, eta: 32, co2: 230, renewable: 'Yenilenebilir', isRen: true, color: '#4ade80', name: 'Biyokütle', resText: `${fmt(r * 14, 0)} m³/dk` };
  }
  if (type === 'wave') {
    const H = r * 0.28;
    const P = n * 42 * H * H * 0.48;
    return { P, eta: 48, co2: 0, renewable: 'Yenilenebilir', isRen: true, color: '#2dd4bf', name: 'Dalga', resText: `${fmt(H, 1)} m` };
  }
  if (type === 'tidal') {
    const v = r * 0.28;
    const P = n * 0.5 * 1025 * 45 * Math.pow(v, 3) * 0.40 / 1000;
    return { P, eta: 40, co2: 0, renewable: 'Yenilenebilir', isRen: true, color: '#06b6d4', name: 'Gelgit', resText: `${fmt(v, 1)} m/s` };
  }
  if (type === 'hydrogen') {
    const P = n * r * 18 * 33.3 * 0.60;
    return { P, eta: 60, co2: 0, renewable: 'Enerji taşıyıcısı', isRen: false, color: '#34d399', name: 'Hidrojen', resText: `${fmt(r * 18, 0)} kg/sa` };
  }
  if (type === 'oil') {
    const P = n * r * 260 * 0.40;
    return { P, eta: 40, co2: 650, renewable: 'Yenilenemeyen (Fosil)', isRen: false, color: '#f97316', name: 'Petrol', resText: `${fmt(r * 20, 0)} L/dk` };
  }
  if (type === 'natural_gas') {
    const P = n * r * 260 * 0.58;
    return { P, eta: 58, co2: 450, renewable: 'Yenilenemeyen (Fosil)', isRen: false, color: '#60a5fa', name: 'Doğal Gaz', resText: `${fmt(r * 22, 0)} m³/dk` };
  }
  if (type === 'nuclear') {
    const P = n * r * 950 * 0.34;
    return { P, eta: 34, co2: 12, renewable: 'Yenilenemeyen', isRen: false, color: '#c084fc', name: 'Nükleer', resText: `%${fmt(r * 6.67, 0)} güç` };
  }
  const P = n * r * 260 * 0.36;
  return { P, eta: 36, co2: 900, renewable: 'Yenilenemeyen (Fosil)', isRen: false, color: PALETTE.red, name: 'Kömür', resText: `${fmt(r * 26, 0)} kg/dk` };
}
