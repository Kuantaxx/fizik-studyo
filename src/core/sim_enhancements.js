/**
 * FİZİK STÜDYO — Gelişmiş Simülasyon Yetenekleri (5–10)
 * 5. Sahne Üstü Sürüklenebilir Enstrümanlar (Alan/Nokta Probu + Işık Kapısı A–B)
 * 6. Doğrudan Tut-Çek Kurulum (2B Evrensel Sahne Tutamakları)
 * 7. Kare Kare Geri Sarma ve Olay İşaretçileri (Time Scrubbing & Event Markers)
 * 8. Canlı Enerji Dönüşüm Çubukları (Ek, Ep, Eyay, Eısı, Etop)
 * 9. Referans Çerçevesi (Gözlemci) Seçici (Yer, Cisim 1, Kütle Merkezi, Sabit Hız)
 * 10. Kuvvet ve Işın Ayrıştırma Yardımcıları (Eğik Düzlem / Optik Uzantı)
 */
import { clamp, fmt, CONST } from './math.js';
import { drawRichText } from './canvas2d.js';

function num(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function parseMetricNum(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val !== 'string') return null;
  const cleaned = val.replace(',', '.').match(/[-+]?\d*\.?\d+/);
  if (!cleaned) return null;
  const n = Number(cleaned[0]);
  return Number.isFinite(n) ? n : null;
}

export function isOpticsSim(sim) {
  if (!sim) return false;
  if (sim.theme === 'Optik') return true;
  return /^FİZ\.(9\.1\.3|11\.3\.)/.test(String(sim.code || ''));
}

const INCLINE_SIM_CODES = new Set(['FİZ.9.3.1', 'FİZ.11.1.5', 'FİZ.12.1.5', 'FİZ.12.2.6']);

export function resolveInclineAngleRad(sim, state) {
  if (!sim || !state) return 0;
  const code = String(sim.code || '');
  if (!INCLINE_SIM_CODES.has(code)) return 0;
  if (code === 'FİZ.12.2.6' && state.system !== 'incline') return 0;
  const rawDeg = code === 'FİZ.9.3.1'
    ? state.inclineDeg
    : (state.alpha ?? state.theta ?? state.angle ?? state.angleDeg);
  const deg = num(rawDeg, 0);
  if (!Number.isFinite(deg) || Math.abs(deg) < 1 || Math.abs(deg) > 85) return 0;
  return (deg * Math.PI) / 180;
}

/**
 * Extract primary/secondary body kinematics from simulation state & metrics
 */
export function extractPrimaryBody(sim, state, metrics = []) {
  if (!state) return { x: 0, y: 0, vx: 0, vy: 0, m1: 1, hasMotion: false, hasSecond: false, x2: 0, vx2: 0, m2: 1 };
  const x = num(state.x ?? state.x1 ?? state.pos ?? state.pos1 ?? state.cartX ?? state.ballX ?? state.bx, NaN);
  const y = num(state.y ?? state.y1 ?? state.h ?? state.hNow ?? state.ballY ?? state.by, 0);
  const vx = num(state.vx ?? state.vx1 ?? state.v ?? state.v1 ?? state.speed, NaN);
  const vy = num(state.vy ?? state.vy1, 0);
  const m1 = Math.max(0.05, num(state.m1 ?? state.m ?? state.mass, 1));
  const x2 = num(state.x2 ?? state.pos2, NaN);
  const vx2 = num(state.vx2 ?? state.v2, 0);
  const m2 = Math.max(0.05, num(state.m2, 1));

  let resolvedX = Number.isFinite(x) ? x : NaN;
  let resolvedVx = Number.isFinite(vx) ? vx : 0;

  // Fallback to angular oscillation or metric readout if cartesian x isn't explicit
  if (!Number.isFinite(resolvedX)) {
    if (Number.isFinite(state.theta) && state.L && state.t > 0) {
      resolvedX = num(state.L, 1) * Math.sin(num(state.theta));
    } else if (Array.isArray(metrics)) {
      const posM = metrics.find((it) => /konum|yer değiştirme|mesafe|uzanım|\bx\b/i.test(String(it.label || '')));
      const velM = metrics.find((it) => /hız|\bv\b/i.test(String(it.label || '')));
      const px = posM ? parseMetricNum(posM.value) : null;
      const pv = velM ? parseMetricNum(velM.value) : null;
      if (px !== null) resolvedX = px;
      if (pv !== null && !Number.isFinite(vx)) resolvedVx = pv;
    }
  }

  const hasMotion = Boolean(
    sim && (
      ['Kuvvet ve Hareket', 'Enerji', 'Dalgalar'].includes(sim.theme) ||
      Number.isFinite(x) || Number.isFinite(vx) ||
      ['v', 'vx', 'v0', 'x', 'h0', 'omega', 'angle', 'L'].some((k) => k in state)
    )
  );

  return {
    x: Number.isFinite(resolvedX) ? resolvedX : 0,
    y: Number.isFinite(y) ? y : 0,
    vx: resolvedVx,
    vy,
    m1,
    hasMotion,
    hasSecond: Number.isFinite(x2),
    x2: Number.isFinite(x2) ? x2 : 0,
    vx2,
    m2
  };
}

/* ============================================================================
 * FEATURE 5: Domain-Aware Spatial Sensor Probe & Photogate (Işık Kapısı A–B)
 * ============================================================================ */

export function computeProbeReading(sim, state, metrics, wx, wy) {
  if (!sim || !state) return { label: 'Konum Probu', value: '—', detail: '' };

  if (typeof sim.probeAt === 'function') {
    const custom = sim.probeAt(state, wx, wy);
    if (custom) return custom;
  }

  const theme = sim.theme || '';
  const code = String(sim.code || '');
  const g = num(state.g, CONST.g);

  // 1. Akışkanlar & Basınç
  if (theme === 'Akışkanlar' || code.startsWith('FİZ.9.3')) {
    const rho = num(state.rho ?? state.rhoFluid ?? state.density ?? 1000, 1000);
    const surfaceY = num(state.surfaceY ?? state.hFluid ?? state.H ?? state.h ?? 2.2, 2.2);
    const depth = Math.max(0, surfaceY - wy);
    const pAtm = 101.325;
    const pHydro = (rho * g * depth) / 1000; // kPa
    const pTotal = pAtm + pHydro;
    return {
      label: depth > 0.02 ? `Sıvı İçi Basınç (h = ${fmt(depth, 2)} m)` : 'Hava / Açık Yüzey Basıncı',
      value: `${fmt(pTotal, 1)} kPa`,
      detail: depth > 0.02
        ? `P_sıvı: ${fmt(pHydro, 2)} kPa · ρ = ${fmt(rho, 0)} kg/m³`
        : `P₀ = 101,3 kPa · Prob (${fmt(wx, 1)}, ${fmt(wy, 1)})`
    };
  }

  // 2. Elektrik ve Manyetizma
  if (theme === 'Elektrik' || theme === 'Elektrik ve Manyetizma') {
    const q1 = num(state.q1 ?? state.q, NaN);
    const q2 = num(state.q2, NaN);
    if (Number.isFinite(q1)) {
      const d1 = num(state.d, 3) * 0.5;
      const x1 = Number.isFinite(q2) ? -d1 : 0;
      const r1 = Math.max(0.35, Math.hypot(wx - x1, wy));
      const e1 = (8.99e3 * Math.abs(q1)) / (r1 * r1);
      let eTotal = e1;
      if (Number.isFinite(q2)) {
        const r2 = Math.max(0.35, Math.hypot(wx - d1, wy));
        eTotal += (8.99e3 * Math.abs(q2)) / (r2 * r2);
      }
      return {
        label: 'Yerel Elektrik Alanı |E|',
        value: `${fmt(eTotal, 0)} N/C`,
        detail: `Uzaklık r = ${fmt(r1, 2)} m`
      };
    }
    const B = num(state.B, NaN);
    const I = num(state.I ?? state.current, NaN);
    if (Number.isFinite(B) || Number.isFinite(I)) {
      const rWire = Math.max(0.25, Math.hypot(wx, wy));
      const bLocal = Number.isFinite(B) ? B : (2e-4 * Math.abs(I)) / rWire * 1000;
      return {
        label: 'Yerel Manyetik Alan |B|',
        value: `${fmt(bLocal, 2)} mT`,
        detail: `r = ${fmt(rWire, 2)} m · I = ${fmt(Number.isFinite(I) ? I : 0, 1)} A`
      };
    }
    const V = num(state.V ?? state.eps ?? state.voltage, 12);
    const R = Math.max(0.5, num(state.R ?? state.Req ?? 4, 4));
    const cur = V / R;
    return {
      label: 'Devre Probu (Gerilim / Akım)',
      value: `${fmt(V, 1)} V · ${fmt(cur, 2)} A`,
      detail: `Güç P = ${fmt(V * cur, 1)} W · Konum (${fmt(wx, 1)}, ${fmt(wy, 1)})`
    };
  }

  // 3. Dalgalar & Optik
  if (theme === 'Dalgalar' || isOpticsSim(sim)) {
    if (isOpticsSim(sim)) {
      const dist = Math.max(0.25, Math.hypot(wx + 2.5, wy));
      const power = num(state.intensity ?? state.P ?? 80, 80);
      const lux = (power * 12) / (dist * dist);
      return {
        label: 'Işın / Aydınlanma Probu',
        value: `${fmt(lux, 0)} lx`,
        detail: `Eksen farkı Δy = ${fmt(wy, 2)} m · x = ${fmt(wx, 2)} m`
      };
    }
    const A = num(state.A ?? state.amp ?? 1.0, 1.0);
    const f = num(state.f ?? state.freq ?? 1.0, 1.0);
    const lambda = Math.max(0.2, num(state.lambda ?? 2.0, 2.0));
    const yWave = A * Math.sin((2 * Math.PI * wx) / lambda - 2 * Math.PI * f * num(state.t, 0));
    return {
      label: 'Anlık Dalga Uzanımı y(x,t)',
      value: `${fmt(yWave, 2)} m`,
      detail: `x = ${fmt(wx, 2)} m · f = ${fmt(f, 1)} Hz · λ = ${fmt(lambda, 2)} m`
    };
  }

  // 4. Madde ve Doğası / Isı
  if (theme === 'Madde ve Doğası' || code.startsWith('FİZ.9.4')) {
    const T0 = num(state.T ?? state.T1 ?? state.T0 ?? 25, 25);
    const T2 = num(state.T2 ?? state.Tenv ?? 20, 20);
    const u = clamp((wx + 4) / 8, 0, 1);
    const localT = T0 + (T2 - T0) * u;
    return {
      label: 'Sıcaklık Sensörü T(x)',
      value: `${fmt(localT, 1)} °C`,
      detail: `${fmt(localT + 273.15, 1)} K · x = ${fmt(wx, 1)} m`
    };
  }

  // 5. Mekanik, Enerji & Yer çekimi (varsayılan)
  const m0 = metrics?.[0];
  const primary = extractPrimaryBody(sim, state, metrics);
  const relDist = Math.hypot(wx - primary.x, wy - primary.y);
  const ePotPerKg = g * Math.max(0, wy);
  return {
    label: m0 ? m0.label : 'Konum & Alan Probu',
    value: m0 ? [m0.value, m0.unit].filter(Boolean).join(' ') : `${fmt(ePotPerKg, 1)} J/kg`,
    detail: `g·y = ${fmt(ePotPerKg, 1)} J/kg · Cisme uzaklık ${fmt(relDist, 2)} m`
  };
}

export class PhotogateSystem {
  constructor() {
    this.active = false;
    this.gateAx = -1.6;
    this.gateBx = 1.6;
    this.crossA = null;
    this.crossB = null;
    this.flashA = 0;
    this.flashB = 0;
    this.lastDeltaT = null;
    this.lastSpeed = null;
    this.prevBodyX = null;
    this.prevT = null;
  }

  resetMeasurements() {
    this.crossA = null;
    this.crossB = null;
    this.flashA = 0;
    this.flashB = 0;
    this.lastDeltaT = null;
    this.lastSpeed = null;
    this.prevBodyX = null;
    this.prevT = null;
  }

  step(sim, state, dt = 0) {
    if (!this.active || !sim || !state) return;
    if (this.flashA > 0) this.flashA = Math.max(0, this.flashA - dt * 2.2);
    if (this.flashB > 0) this.flashB = Math.max(0, this.flashB - dt * 2.2);
    const body = extractPrimaryBody(sim, state);
    const xNow = body.x;
    const tNow = num(state.t, 0);
    if (this.prevBodyX !== null && this.prevT !== null && tNow > this.prevT && xNow !== this.prevBodyX) {
      const checkGate = (gx) => {
        const dPrev = this.prevBodyX - gx;
        const dCurr = xNow - gx;
        if ((dPrev <= 0 && dCurr > 0) || (dPrev >= 0 && dCurr < 0) || (Math.abs(dCurr) < 0.02 && Math.abs(dPrev) >= 0.02)) {
          const frac = clamp((gx - this.prevBodyX) / (xNow - this.prevBodyX), 0, 1);
          return this.prevT + frac * (tNow - this.prevT);
        }
        return null;
      };
      const tA = checkGate(this.gateAx);
      if (tA !== null) {
        this.crossA = tA;
        this.flashA = 1;
      }
      const tB = checkGate(this.gateBx);
      if (tB !== null) {
        this.crossB = tB;
        this.flashB = 1;
      }
      if (this.crossA !== null && this.crossB !== null && (tA !== null || tB !== null)) {
        const dT = Math.abs(this.crossB - this.crossA);
        if (dT > 1e-4) {
          this.lastDeltaT = dT;
          this.lastSpeed = Math.abs(this.gateBx - this.gateAx) / dT;
        }
      }
    }
    this.prevBodyX = xNow;
    this.prevT = tNow;
  }
}

export function drawPhotogates2D(lab, pg) {
  if (!lab || !pg || !pg.active) return;
  const ctx = lab.ctx;
  const topPx = clamp((lab.insets?.top ?? 102) + 16, 16, Math.max(20, lab.height * 0.42));
  const botPx = Math.max(topPx + 24, lab.height - (lab.insets?.bottom ?? 78) - 24);
  const topW = lab.toWorld(lab.width * 0.5, topPx).y;
  const botW = lab.toWorld(lab.width * 0.5, botPx).y;
  const drawGate = (id, gx, label, color, flash, crossT) => {
    const pTop = lab.toScreen(gx, topW);
    const pBot = lab.toScreen(gx, botW);
    ctx.save();
    // Laser beam
    ctx.strokeStyle = flash > 0.05 ? '#f43f5e' : color;
    ctx.globalAlpha = flash > 0.05 ? 0.95 : 0.62;
    ctx.lineWidth = flash > 0.05 ? 3.2 : 1.8;
    ctx.setLineDash(flash > 0.05 ? [] : [5, 4]);
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pBot.x, pBot.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Gate posts at top and bottom
    for (const py of [pTop.y, pBot.y]) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = lab.isDark ? '#1e293b' : '#334155';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(pTop.x - 10, py - 7, 20, 14, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = flash > 0.05 ? '#f43f5e' : color;
      ctx.beginPath();
      ctx.arc(pTop.x, py, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Label pill above bottom post
    const tag = crossT !== null ? `${label} · ${fmt(crossT, 2)}s` : `${label} (x=${fmt(gx, 1)})`;
    ctx.fillStyle = lab.isDark ? 'rgba(9,13,22,0.92)' : 'rgba(255,255,255,0.95)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.3;
    const tw = Math.max(78, tag.length * 6.8 + 14);
    const bx = clamp(pBot.x - tw / 2, 6, Math.max(6, lab.width - tw - 6));
    const by = pBot.y + 11;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 21, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    drawRichText(ctx, tag, bx + tw / 2, by + 11, 10, '700', 'center');
    ctx.restore();

    lab.registerHandle(id, gx, (topW + botW) * 0.5, (nwx) => {
      if (id === 'photogate_A') pg.gateAx = clamp(nwx, -18, 18);
      else pg.gateBx = clamp(nwx, -18, 18);
    }, { color, radius: 15, hint: `${label} ⇄` });
  };

  drawGate('photogate_A', pg.gateAx, 'Kapı A', '#06b6d4', pg.flashA, pg.crossA);
  drawGate('photogate_B', pg.gateBx, 'Kapı B', '#8b5cf6', pg.flashB, pg.crossB);

  // Connecting bridge card between Gate A and Gate B
  const pA = lab.toScreen(pg.gateAx, topW);
  const pB = lab.toScreen(pg.gateBx, topW);
  const midX = clamp((pA.x + pB.x) * 0.5, 115, Math.max(115, lab.width - 115));
  const dx = Math.abs(pg.gateBx - pg.gateAx);
  const txt = pg.lastDeltaT !== null
    ? `Δx = ${fmt(dx, 2)} m · Δt = ${fmt(pg.lastDeltaT, 2)} s · v_ort = ${fmt(pg.lastSpeed, 2)} m/s`
    : `Işık Kapısı Δx = ${fmt(dx, 2)} m · Cisim geçişini bekliyor`;

  ctx.save();
  ctx.strokeStyle = 'rgba(139, 92, 246, 0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(pA.x, pA.y);
  ctx.lineTo(pB.x, pB.y);
  ctx.stroke();

  const cw = Math.min(lab.width - 24, Math.max(210, txt.length * 6.3 + 18));
  const rx = clamp(midX - cw / 2, 8, Math.max(8, lab.width - cw - 8));
  const ry = Math.max(8, pA.y - 30);
  ctx.fillStyle = lab.isDark ? 'rgba(9,13,22,0.92)' : 'rgba(255,255,255,0.95)';
  ctx.strokeStyle = '#8b5cf6';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(rx, ry, cw, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = lab.isDark ? '#f8fafc' : '#0f172a';
  drawRichText(ctx, txt, rx + cw / 2, ry + 11, 10, '700', 'center');
  ctx.restore();
}

/* ============================================================================
 * FEATURE 7: Time Scrubbing & Automatic Event Marker Detection
 * ============================================================================ */

function clonePlainValue(val, depth = 0, seen = null) {
  if (val === null || typeof val !== 'object') return typeof val === 'function' ? undefined : val;
  if (depth > 3) return undefined;
  const s = seen || new WeakSet();
  if (s.has(val)) return undefined;
  if (val.isObject3D || val.nodeType) return undefined;
  s.add(val);
  if (Array.isArray(val)) {
    const len = Math.min(val.length, 512);
    const out = new Array(len);
    for (let i = 0; i < len; i++) out[i] = clonePlainValue(val[i], depth + 1, s);
    return out;
  }
  if (ArrayBuffer.isView(val)) {
    return Array.from(val.subarray(0, 512));
  }
  const proto = Object.getPrototypeOf(val);
  if (proto !== Object.prototype && proto !== null) return undefined;
  const out = {};
  for (const k of Object.keys(val)) {
    if (k === 'syncUI' || k.startsWith('_three') || k.startsWith('_cache')) continue;
    const cv = clonePlainValue(val[k], depth + 1, s);
    if (cv !== undefined) out[k] = cv;
  }
  return out;
}

export function cloneSimSnapshot(state) {
  return clonePlainValue(state, 0) || {};
}

export class TimelineRecorder {
  constructor(maxFrames = 360) {
    this.maxFrames = maxFrames;
    this.frames = [];
    this.events = [];
    this.cursor = 0;
  }

  reset(state, metrics = [], swElapsed = 0) {
    this.frames = [];
    this.events = [];
    this.cursor = 0;
    if (state) {
      this._pushFrame(state, metrics, swElapsed);
    }
  }

  _pushFrame(state, metrics, swElapsed) {
    const snap = cloneSimSnapshot(state);
    const body = extractPrimaryBody(null, state, metrics);
    const frame = {
      t: num(state.t, 0),
      swElapsed: num(swElapsed, 0),
      vy: body.vy,
      vx: body.vx,
      y: body.y,
      x: body.x,
      finished: Boolean(state.finished),
      tripped: Boolean(state.fuseBlown || state.tripped || state.shortCircuit),
      snap
    };
    const prev = this.frames[this.frames.length - 1];
    this.frames.push(frame);
    const idx = this.frames.length - 1;
    if (prev) this._detectEvent(prev, frame, idx);

    if (this.frames.length > this.maxFrames) {
      // Keep index 0 and drop oldest middle frame that is not a pinned event when possible
      const eventIndices = new Set(this.events.map((e) => e.idx));
      let dropIdx = 1;
      for (let i = 1; i < this.frames.length - 1; i++) {
        if (!eventIndices.has(i)) { dropIdx = i; break; }
      }
      this.frames.splice(dropIdx, 1);
      this.events = this.events
        .filter((e) => e.idx !== dropIdx)
        .map((e) => (e.idx > dropIdx ? { ...e, idx: e.idx - 1 } : e));
    }
    this.cursor = this.frames.length - 1;
  }

  _detectEvent(prev, curr, idx) {
    const lastEvt = this.events[this.events.length - 1];
    const minGap = lastEvt ? curr.t - lastEvt.t : 999;

    if (!prev.finished && curr.finished) {
      this.events.push({ idx, t: curr.t, type: 'finish', color: '#10b981', label: 'Deney tamamlandı' });
      return;
    }
    if (!prev.tripped && curr.tripped) {
      this.events.push({ idx, t: curr.t, type: 'collision', color: '#f43f5e', label: 'Koruma / Sigorta eşiği' });
      return;
    }
    if (minGap < 0.25) return;

    const dvx = Math.abs(curr.vx - prev.vx);
    const dvy = Math.abs(curr.vy - prev.vy);
    const vxFlip = prev.vx * curr.vx < -0.04;
    const vyFlipDown = prev.vy > 0.05 && curr.vy <= 0.05;
    const vyBounce = prev.vy < -0.25 && curr.vy > 0.15;

    if (vyBounce || (vxFlip && dvx > 0.35) || dvy > 1.8) {
      this.events.push({ idx, t: curr.t, type: 'collision', color: '#f43f5e', label: 'Çarpışma / Sıçrama' });
    } else if (vyFlipDown && idx > 2) {
      this.events.push({ idx, t: curr.t, type: 'peak', color: '#f59e0b', label: 'Tepe noktası' });
    }
  }

  capture(state, metrics = [], swElapsed = 0, force = false) {
    if (!state) return;
    // Truncate future frames if user scrubbed backward and hit play
    if (this.cursor < this.frames.length - 1) {
      this.frames = this.frames.slice(0, this.cursor + 1);
      this.events = this.events.filter((e) => e.idx <= this.cursor);
    }
    const last = this.frames[this.frames.length - 1];
    const tNow = num(state.t, 0);
    if (!force && last && (tNow - last.t < 0.045) && !(state.finished && !last.finished)) return;
    this._pushFrame(state, metrics, swElapsed);
  }

  seek(idx, targetState) {
    if (!this.frames.length) return null;
    const safeIdx = clamp(Math.round(idx), 0, this.frames.length - 1);
    this.cursor = safeIdx;
    const frame = this.frames[safeIdx];
    if (targetState && frame?.snap) {
      const keepSync = targetState.syncUI;
      const cloned = cloneSimSnapshot(frame.snap);
      for (const k of Object.keys(targetState)) {
        if (k !== 'syncUI' && !(k in cloned)) delete targetState[k];
      }
      Object.assign(targetState, cloned);
      if (keepSync) targetState.syncUI = keepSync;
    }
    return frame;
  }
}

/* ============================================================================
 * FEATURE 8: Live Energy Conversion Breakdown (Ek, Ep, Eyay, Eısı, Etop)
 * ============================================================================ */

export function computeEnergyBreakdown(sim, state, metrics = [], tracker = null) {
  if (!sim || !state) return { available: false };

  let ek = 0;
  let ep = 0;
  let eSpring = 0;
  let eHeat = 0;
  let eElec = 0;
  let explicitAny = false;

  for (const it of (metrics || [])) {
    const lbl = String(it.label || '').toLocaleLowerCase('tr-TR');
    const unit = String(it.unit || '');
    const v = parseMetricNum(it.value);
    if (v === null || v < 0) continue;
    const scale = unit.includes('kJ') ? 1000 : 1;
    if (lbl.includes('kinetik')) { ek = v * scale; explicitAny = true; }
    else if (lbl.includes('yay') && lbl.includes('pot')) { eSpring = v * scale; explicitAny = true; }
    else if (lbl.includes('potansiyel')) { ep = v * scale; explicitAny = true; }
    else if (lbl.includes('ısı') || lbl.includes('kayıp')) { eHeat = v * scale; explicitAny = true; }
    else if (lbl.includes('elektrik') && unit.includes('J')) { eElec = v * scale; explicitAny = true; }
  }

  // Analytical fallback from simState when explicit energy metrics aren't emitted
  if (!explicitAny) {
    const g = num(state.g, CONST.g);
    const m = Math.max(0, num(state.m1 ?? state.m ?? state.mass, NaN));
    const speed1 = Number.isFinite(num(state.vx, NaN)) || Number.isFinite(num(state.vy, NaN))
      ? Math.hypot(num(state.vx, 0), num(state.vy, 0))
      : Math.abs(num(state.v ?? state.v1, 0));
    if (Number.isFinite(m) && m > 0) {
      ek = 0.5 * m * speed1 * speed1;
      const m2 = num(state.m2, 0);
      const v2 = Math.abs(num(state.v2 ?? state.vx2, 0));
      if (m2 > 0) ek += 0.5 * m2 * v2 * v2;

      const h = num(state.y ?? state.h ?? state.hNow ?? state.h0, NaN);
      if (Number.isFinite(h) && h > 0) ep = m * g * h;
    }

    const kSp = num(state.k, NaN);
    const dx = num(state.x ?? state.dx ?? state.stretch ?? state.extension, NaN);
    if (Number.isFinite(kSp) && kSp > 0 && Number.isFinite(dx)) {
      eSpring = 0.5 * kSp * dx * dx;
      if (Number.isFinite(m) && Number.isFinite(num(state.v, NaN))) {
        ek = 0.5 * m * Math.pow(num(state.v, 0), 2);
      }
    }

    // Electrical Joule energy P * t
    if (sim.theme === 'Elektrik' || sim.theme === 'Elektrik ve Manyetizma') {
      const V = num(state.V ?? state.eps, NaN);
      const R = num(state.R, NaN);
      const t = Math.max(0, num(state.simT ?? state.tLocal ?? state.t, 0));
      if (Number.isFinite(V) && Number.isFinite(R) && R > 0 && t > 0) {
        eElec = ((V * V) / R) * t;
      }
    }
  }

  const mechNow = ek + ep + eSpring;
  if (tracker) {
    if (tracker.simCode !== sim.code || num(state.simT ?? state.tLocal ?? state.t, 0) <= 0.001) {
      tracker.simCode = sim.code;
      tracker.peakTotal = Math.max(mechNow + eHeat + eElec, 0);
    } else if (eHeat === 0 && mechNow < tracker.peakTotal && tracker.peakTotal > 1e-4) {
      eHeat = Math.max(0, tracker.peakTotal - mechNow);
    } else {
      tracker.peakTotal = Math.max(tracker.peakTotal || 0, mechNow + eHeat + eElec);
    }
  }

  const total = Math.max(mechNow + eHeat + eElec, tracker?.peakTotal || 0);
  const relevantTheme = ['Enerji', 'Kuvvet ve Hareket', 'Elektrik', 'Elektrik ve Manyetizma', 'Madde ve Doğası'].includes(sim.theme);
  const available = explicitAny || (relevantTheme && total > 1e-4);

  return {
    available,
    ek,
    ep,
    eSpring,
    eHeat,
    eElec,
    total: Math.max(total, 1e-6)
  };
}

/* ============================================================================
 * FEATURE 9: Observer Reference Frame Switcher (Yer / Cisim / KM / Sabit Hız)
 * ============================================================================ */

export function computeObserverFrame(mode, customVx, sim, state, metrics = []) {
  const body = extractPrimaryBody(sim, state, metrics);
  if (mode === 'ground' || !mode) {
    return { mode: 'ground', dx: 0, dy: 0, vObsX: 0, relVx: body.vx, label: 'Yer (Sabit)' };
  }
  const t = num(state?.t, 0);
  if (mode === 'body1') {
    return {
      mode: 'body1',
      dx: body.x,
      dy: 0,
      vObsX: body.vx,
      relVx: 0,
      label: `Cisim 1 (v_göz=${fmt(body.vx, 1)} m/s)`
    };
  }
  if (mode === 'com') {
    const cx = body.hasSecond
      ? (body.m1 * body.x + body.m2 * body.x2) / (body.m1 + body.m2)
      : body.x;
    const cvx = body.hasSecond
      ? (body.m1 * body.vx + body.m2 * body.vx2) / (body.m1 + body.m2)
      : body.vx;
    return {
      mode: 'com',
      dx: cx,
      dy: 0,
      vObsX: cvx,
      relVx: body.vx - cvx,
      label: `Kütle Merkezi (v_KM=${fmt(cvx, 1)} m/s)`
    };
  }
  // Custom constant-velocity Galilean observer
  const vObs = num(customVx, 0);
  return {
    mode: 'custom',
    dx: vObs * t,
    dy: 0,
    vObsX: vObs,
    relVx: body.vx - vObs,
    label: `v₀=${fmt(vObs, 1)} m/s · v'=${fmt(body.vx - vObs, 1)} m/s`
  };
}
