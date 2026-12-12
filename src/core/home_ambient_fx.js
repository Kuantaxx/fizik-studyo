// ============================================================================
// TYMM Fizik — 2B Ana Sayfa Teknik Fizik Şema Motoru (Canvas 2D)
// 20 bağımlılıksız, çevrimdışı, ince çizgili (hairline) ders kitabı diyagramı.
// Neon parlama, bulanık hale ve ağır gradyan içermez; düşük kontrastla metnin
// gerisinde sakin kalır. DPR <= 2, görünüm dışı duraklatma ve reduced-motion
// için t = 4.2 sabit kare destekler.
// ============================================================================

const TAU = Math.PI * 2;
const STATIC_TIME = 4.2;
const TIME_SCALE = 0.22;
const colorCache = new Map();
let probeCtx = null;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function parseColor(input) {
  const key = String(input || '#6ab8a8').trim().toLowerCase();
  if (colorCache.has(key)) return colorCache.get(key);

  let rgb = [106, 184, 168];
  const hexMatch = key.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hexMatch) {
    const h = hexMatch[1];
    if (h.length === 3) {
      rgb = [
        parseInt(h[0] + h[0], 16),
        parseInt(h[1] + h[1], 16),
        parseInt(h[2] + h[2], 16)
      ];
    } else {
      rgb = [
        parseInt(h.slice(0, 2), 16),
        parseInt(h.slice(2, 4), 16),
        parseInt(h.slice(4, 6), 16)
      ];
    }
  } else {
    const rgbMatch = key.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/);
    if (rgbMatch) {
      rgb = [
        clamp(Math.round(Number(rgbMatch[1])), 0, 255),
        clamp(Math.round(Number(rgbMatch[2])), 0, 255),
        clamp(Math.round(Number(rgbMatch[3])), 0, 255)
      ];
    } else if (typeof document !== 'undefined') {
      if (!probeCtx) {
        const c = document.createElement('canvas');
        c.width = 1;
        c.height = 1;
        probeCtx = c.getContext('2d', { willReadFrequently: true });
      }
      if (probeCtx) {
        probeCtx.clearRect(0, 0, 1, 1);
        probeCtx.fillStyle = '#000';
        probeCtx.fillStyle = key;
        probeCtx.fillRect(0, 0, 1, 1);
        const d = probeCtx.getImageData(0, 0, 1, 1).data;
        rgb = [d[0], d[1], d[2]];
      }
    }
  }

  colorCache.set(key, rgb);
  return rgb;
}

export function hexToRgba(hex, alpha = 1) {
  const [r, g, b] = parseColor(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

// Deterministik önceden hesaplanmış geometri havuzları
const POOLS = (() => {
  const rng = mulberry32(20260421);

  const bubbleTracks = Array.from({ length: 12 }, (_, i) => ({
    angle: (i / 12) * TAU + (rng() - 0.5) * 0.22,
    dir: i % 2 === 0 ? 1 : -1,
    isSpiral: i % 3 !== 0,
    radius: 28 + rng() * 68,
    turns: 1.2 + rng() * 1.4,
    len: 170 + rng() * 210,
    alt: i % 4 === 0
  }));

  const pcbPaths = Array.from({ length: 10 }, (_, i) => {
    const horizontal = i % 2 === 0;
    const pts = [];
    let x = horizontal ? (i % 4 === 0 ? 0.02 : 0.98) : 0.14 + rng() * 0.72;
    let y = horizontal ? 0.14 + (i / 10) * 0.72 : (i % 4 === 1 ? 0.02 : 0.98);
    const sx = horizontal ? (x < 0.5 ? 1 : -1) : (rng() < 0.5 ? 1 : -1);
    const sy = horizontal ? (rng() < 0.5 ? 1 : -1) : (y < 0.5 ? 1 : -1);
    pts.push([x, y]);
    for (let s = 0; s < 4; s++) {
      const seg = 0.09 + rng() * 0.13;
      if (s % 2 === 0) {
        if (horizontal) x += sx * seg;
        else y += sy * seg;
      } else {
        const diag = 0.04 + rng() * 0.05;
        x += sx * diag;
        y += sy * diag;
      }
      pts.push([x, y]);
    }
    return { pts, alt: i % 3 === 0 };
  });

  const chladniPts = [];
  const cols = 48;
  const rows = 24;
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      chladniPts.push({
        u: (gx + 0.5) / cols,
        v: (gy + 0.5) / rows
      });
    }
  }

  return { bubbleTracks, pcbPaths, chladniPts };
})();

function solveKepler(M, e) {
  let E = M;
  for (let i = 0; i < 4; i++) {
    const f = E - e * Math.sin(E) - M;
    const fp = 1 - e * Math.cos(E);
    E -= f / Math.max(0.001, fp);
  }
  return E;
}

function drawGearOutline(ctx, cx, cy, rOuter, rInner, teeth, angle, stroke) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.beginPath();
  const step = TAU / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.2;
    const a2 = a0 + step * 0.35;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.77;
    if (i === 0) ctx.moveTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
    else ctx.lineTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
    ctx.lineTo(Math.cos(a1) * rInner, Math.sin(a1) * rInner);
    ctx.lineTo(Math.cos(a2) * rOuter, Math.sin(a2) * rOuter);
    ctx.lineTo(Math.cos(a3) * rOuter, Math.sin(a3) * rOuter);
    ctx.lineTo(Math.cos(a4) * rInner, Math.sin(a4) * rInner);
  }
  ctx.closePath();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 0.9;
  ctx.stroke();

  const rim = rInner * 0.8;
  const hub = rInner * 0.24;
  ctx.beginPath();
  ctx.arc(0, 0, rim, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, hub, 0, TAU);
  ctx.stroke();
  for (let s = 0; s < 4; s++) {
    const sa = (s / 4) * TAU;
    ctx.beginPath();
    ctx.moveTo(Math.cos(sa) * hub, Math.sin(sa) * hub);
    ctx.lineTo(Math.cos(sa) * rim, Math.sin(sa) * rim);
    ctx.stroke();
  }
  ctx.restore();
}

function drawVectorArrow(ctx, x1, y1, x2, y2, head = 7) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(ang - 0.36), y2 - head * Math.sin(ang - 0.36));
  ctx.lineTo(x2 - head * Math.cos(ang + 0.36), y2 - head * Math.sin(ang + 0.36));
  ctx.closePath();
  ctx.fill();
}

// ----------------------------------------------------------------------------
// 20 İNCE ÇİZGİLİ TEKNİK FİZİK ŞEMASI
// ----------------------------------------------------------------------------

const RENDERERS = {
  'orbital-telemetry'(ctx, w, h, t, p) {
    const cx = w * 0.72 + p.px * 6;
    const cy = h * 0.5 + p.py * 4;
    const R = Math.min(w, h) * 0.44;

    ctx.strokeStyle = p.line;
    ctx.lineWidth = 0.9;
    [0.64, 1.0, 1.32].forEach((m, i) => {
      ctx.setLineDash(i === 2 ? [3, 6] : []);
      ctx.beginPath();
      ctx.arc(cx, cy, R * m, 0, TAU);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    for (let d = 0; d < 48; d++) {
      const a = (d / 48) * TAU;
      const major = d % 4 === 0;
      ctx.strokeStyle = major ? p.accent : p.faint;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * (major ? 0.96 : 0.985), cy + Math.sin(a) * R * (major ? 0.96 : 0.985));
      ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      ctx.stroke();
    }

    const orbits = [
      { a: R * 0.84, e: 0.28, tilt: -0.32, speed: 0.42, phase: 0.4 },
      { a: R * 1.18, e: 0.34, tilt: 0.24, speed: 0.26, phase: 2.3 }
    ];
    for (const o of orbits) {
      const b = o.a * Math.sqrt(1 - o.e * o.e);
      const fx = o.a * o.e;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(o.tilt);
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.ellipse(-fx, 0, o.a, b, 0, 0, TAU);
      ctx.stroke();
      const E = solveKepler((t * o.speed + o.phase) % TAU, o.e);
      ctx.fillStyle = p.accentStrong;
      ctx.beginPath();
      ctx.arc(o.a * Math.cos(E) - fx, b * Math.sin(E), 2.4, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  },

  'bubble-chamber'(ctx, w, h, t, p) {
    const cx = w * 0.74 + p.px * 5;
    const cy = h * 0.5 + p.py * 4;
    const maxR = Math.min(w, h) * 0.54;

    ctx.lineWidth = 0.85;
    [0.24, 0.48, 0.72, 0.96].forEach((f, i) => {
      ctx.strokeStyle = p.faint;
      ctx.setLineDash(i % 2 === 1 ? [6, 8] : []);
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * f, 0, TAU);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    const drift = t * 0.04;
    for (const tr of POOLS.bubbleTracks) {
      ctx.strokeStyle = tr.alt ? p.accent : p.line;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      const baseA = tr.angle + drift * tr.dir;
      if (!tr.isSpiral) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(baseA) * tr.len, cy + Math.sin(baseA) * tr.len);
      } else {
        const scx = cx + Math.cos(baseA + tr.dir * 1.57) * tr.radius;
        const scy = cy + Math.sin(baseA + tr.dir * 1.57) * tr.radius;
        const startA = baseA - tr.dir * 1.57;
        for (let k = 0; k <= 42; k++) {
          const u = k / 42;
          const r = tr.radius * Math.exp(-u * 1.55);
          const ang = startA + tr.dir * u * tr.turns * TAU;
          const x = scx + Math.cos(ang) * r;
          const y = scy + Math.sin(ang) * r;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }
  },

  'oscilloscope-lissajous'(ctx, w, h, t, p) {
    const cx = w * 0.78 + p.px * 5;
    const cy = h * 0.48 + p.py * 4;
    const rx = Math.min(w * 0.16, 175);
    const ry = Math.min(h * 0.32, 130);
    const delta = t * 0.52;

    ctx.strokeStyle = p.faint;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(cx - rx - 18, cy);
    ctx.lineTo(cx + rx + 18, cy);
    ctx.moveTo(cx, cy - ry - 18);
    ctx.lineTo(cx, cy + ry + 18);
    ctx.stroke();

    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let i = 0; i <= 180; i++) {
      const a = (i / 180) * TAU;
      const x = cx + Math.sin(3 * a + delta) * rx;
      const y = cy + Math.sin(4 * a) * ry;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  },

  'prism-dispersion'(ctx, w, h, t, p) {
    const cx = w * 0.8 + p.px * 5;
    const cy = h * 0.36 + p.py * 4;
    const size = Math.min(w, h) * 0.22;
    const top = [cx, cy - size * 0.9];
    const left = [cx - size * 0.86, cy + size * 0.62];
    const right = [cx + size * 0.86, cy + size * 0.62];
    const entryX = cx - size * 0.39;
    const entryY = cy - size * 0.06;

    ctx.strokeStyle = p.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w * 0.08, entryY + 34 + Math.sin(t * 0.4) * 5);
    ctx.lineTo(entryX, entryY);
    ctx.stroke();

    for (let i = 0; i < 5; i++) {
      const u = i / 4;
      const exitX = cx + size * (0.28 + u * 0.16);
      const exitY = entryY + u * 24;
      const ang = 0.08 + u * 0.3;
      ctx.strokeStyle = i === 0 || i === 4 ? p.accent : p.faint;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(entryX, entryY);
      ctx.lineTo(exitX, exitY);
      ctx.lineTo(exitX + Math.cos(ang) * w * 0.28, exitY + Math.sin(ang) * w * 0.28);
      ctx.stroke();
    }

    ctx.strokeStyle = p.accentStrong;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(top[0], top[1]);
    ctx.lineTo(right[0], right[1]);
    ctx.lineTo(left[0], left[1]);
    ctx.closePath();
    ctx.stroke();
  },

  'astrolabe-gears'(ctx, w, h, t, p) {
    const cx = w * 0.8 + p.px * 5;
    const cy = h * 0.52 + p.py * 4;
    const R = Math.min(w, h) * 0.4;

    ctx.strokeStyle = p.faint;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.91, 0, TAU);
    ctx.stroke();

    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy - i * 8, R * (0.34 + i * 0.15), 0, TAU);
      ctx.stroke();
    }

    drawGearOutline(ctx, cx, cy, R * 0.56, R * 0.49, 24, t * 0.14, p.line);
    drawGearOutline(ctx, cx - R * 0.78, cy + R * 0.22, R * 0.3, R * 0.25, 14, -t * 0.24, p.accent);
  },

  'magnetic-dipole'(ctx, w, h, t, p) {
    const cx = w * 0.52 + p.px * 5;
    const cy = h * 0.48 + p.py * 4;
    const scale = Math.min(w, h) * 0.62;
    const breathe = 1 + Math.sin(t * 0.45) * 0.015;

    ctx.lineWidth = 0.9;
    [0.28, 0.44, 0.62, 0.84].forEach((s, idx) => {
      const R = scale * s * breathe;
      ctx.strokeStyle = idx === 1 ? p.accent : p.faint;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const th = 0.12 + (i / 60) * (Math.PI - 0.24);
          const r = R * Math.sin(th) * Math.sin(th);
          const x = cx + side * r * Math.sin(th);
          const y = cy + r * Math.cos(th);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    });
  },

  'laser-diffraction'(ctx, w, h, t, p) {
    const gy = h * 0.5 + p.py * 4;
    const slitX = w * 0.48;
    const screenX = w * 0.94;
    const spread = 0.08 + 0.008 * Math.sin(t * 0.5);

    ctx.strokeStyle = p.line;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(w * 0.08, gy);
    ctx.lineTo(slitX, gy);
    ctx.moveTo(slitX, gy - 58);
    ctx.lineTo(slitX, gy - 8);
    ctx.moveTo(slitX, gy + 8);
    ctx.lineTo(slitX, gy + 58);
    ctx.stroke();

    for (let m = -2; m <= 2; m++) {
      ctx.strokeStyle = m === 0 ? p.accent : p.faint;
      ctx.setLineDash(m === 0 ? [] : [4, 6]);
      ctx.beginPath();
      ctx.moveTo(slitX, gy);
      ctx.lineTo(screenX, gy + Math.tan(m * spread) * (screenX - slitX));
      ctx.stroke();
    }
    ctx.setLineDash([]);

    ctx.strokeStyle = p.accentStrong;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    for (let y = 24; y <= h - 24; y += 3) {
      const dy = (y - gy) / Math.max(80, h * 0.32);
      const beta = dy * 4.1;
      const sinc = Math.abs(beta) < 0.001 ? 1 : Math.sin(beta) / beta;
      const amp = sinc * sinc * 56;
      if (y === 24) ctx.moveTo(screenX - amp, y);
      else ctx.lineTo(screenX - amp, y);
    }
    ctx.stroke();
  },

  'bohr-spectral'(ctx, w, h, t, p) {
    const cx = w * 0.74 + p.px * 5;
    const cy = h * 0.5 + p.py * 4;
    const unit = Math.min(w, h) * 0.1;

    [1.1, 2.0, 3.0, 4.1].forEach((rm, idx) => {
      const r = unit * rm;
      ctx.strokeStyle = idx === 1 ? p.accent : p.faint;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TAU);
      ctx.stroke();

      const ang = t * (0.7 / (idx + 1)) * (idx % 2 === 0 ? 1 : -1) + idx * 1.8;
      ctx.fillStyle = idx === 1 ? p.accentStrong : p.line;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 2.3, 0, TAU);
      ctx.fill();
    });
  },

  'aurora-curtain'(ctx, w, h, t, p) {
    // Dikey parıltı şeritleri yerine sakin harmonik alan kontur çizgileri
    const count = 8;
    for (let i = 0; i < count; i++) {
      const base = h * (0.18 + (i / (count - 1)) * 0.64) + p.py * 4;
      ctx.strokeStyle = i === 3 ? p.accent : p.faint;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const u = x / w;
        const y =
          base +
          Math.sin(u * TAU * 1.4 + t * 0.4 + i * 0.42 + p.px * 0.2) * 18 +
          Math.cos(u * TAU * 0.7 - t * 0.25 + i * 0.25) * 9;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  },

  'pcb-pulses'(ctx, w, h, _t, p) {
    ctx.lineWidth = 0.95;
    ctx.lineJoin = 'miter';
    for (const path of POOLS.pcbPaths) {
      const pts = path.pts.map(([nx, ny]) => [nx * w, ny * h]);
      ctx.strokeStyle = path.alt ? p.accent : p.faint;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();

      const [ex, ey] = pts[pts.length - 1];
      ctx.beginPath();
      ctx.arc(ex, ey, 3.2, 0, TAU);
      ctx.stroke();
    }
  },

  'blueprint-vectors'(ctx, w, h, t, p) {
    const ox = w * 0.66 + p.px * 4;
    const oy = h * 0.78 + p.py * 4;
    const theta = 0.6 + 0.08 * Math.sin(t * 0.45);
    const mag = Math.min(w * 0.24, h * 0.56, 230);
    const fx = Math.cos(theta) * mag;
    const fy = -Math.sin(theta) * mag;

    ctx.strokeStyle = p.faint;
    ctx.lineWidth = 0.85;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(ox, oy, mag, -1.35, 0.12);
    ctx.moveTo(ox + fx, oy);
    ctx.lineTo(ox + fx, oy + fy);
    ctx.lineTo(ox, oy + fy);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = p.line;
    ctx.fillStyle = p.line;
    ctx.lineWidth = 1;
    drawVectorArrow(ctx, ox, oy, ox + fx, oy, 6);
    drawVectorArrow(ctx, ox, oy, ox, oy + fy, 6);

    ctx.strokeStyle = p.accentStrong;
    ctx.fillStyle = p.accentStrong;
    ctx.lineWidth = 1.25;
    drawVectorArrow(ctx, ox, oy, ox + fx, oy + fy, 7);

    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(ox, oy, 38, -theta, 0);
    ctx.stroke();
  },

  'pendulum-wave'(ctx, w, h, t, p) {
    const count = 11;
    const left = w * 0.54;
    const right = w * 0.95;
    const topY = 0;

    const bobs = [];
    ctx.lineWidth = 0.85;
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      const ax = left + u * (right - left);
      const L = h * (0.28 + u * 0.5);
      const ang = Math.sin(t * (0.7 + i * 0.06)) * 0.18;
      const bx = ax + Math.sin(ang) * L;
      const by = topY + Math.cos(ang) * L;
      bobs.push([bx, by]);
      ctx.strokeStyle = p.faint;
      ctx.beginPath();
      ctx.moveTo(ax, topY);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }

    ctx.strokeStyle = p.accent;
    ctx.beginPath();
    bobs.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();

    ctx.fillStyle = p.accentStrong;
    for (const [x, y] of bobs) {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, TAU);
      ctx.fill();
    }
  },

  'venturi-streamlines'(ctx, w, h, t, p) {
    const throatX = w * 0.56 + p.px * 8;
    const midY = h * 0.48 + p.py * 4;
    const lines = 9;

    ctx.lineWidth = 0.85;
    for (let i = 0; i < lines; i++) {
      const lane = (i / (lines - 1)) * 2 - 1;
      ctx.strokeStyle = Math.abs(lane) < 0.3 ? p.accent : p.faint;
      ctx.setLineDash([18, 12]);
      ctx.lineDashOffset = -t * 18 - i * 8;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const dx = (x - throatX) / Math.max(140, w * 0.24);
        const pinch = 1 - 0.44 * Math.exp(-dx * dx);
        const y = midY + lane * h * 0.42 * pinch;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
  },

  'gravity-lensing'(ctx, w, h, _t, p) {
    const cx = w * 0.78 + p.px * 6;
    const cy = h * 0.5 + p.py * 4;
    const rE = Math.min(w, h) * 0.22;
    const step = 44;

    const warp = (x, y) => {
      const dx = x - cx;
      const dy = y - cy;
      const r2 = dx * dx + dy * dy + rE * rE * 0.45;
      const push = (rE * rE * 0.52) / r2;
      return [x + dx * push, y + dy * push];
    };

    ctx.strokeStyle = p.faint;
    ctx.lineWidth = 0.8;
    for (let y = 0; y <= h + step; y += step) {
      ctx.beginPath();
      for (let x = w * 0.32; x <= w; x += 18) {
        const [wx, wy] = warp(x, y);
        if (x === w * 0.32) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }
    for (let x = Math.floor((w * 0.32) / step) * step; x <= w + step; x += step) {
      ctx.beginPath();
      for (let y = 0; y <= h; y += 18) {
        const [wx, wy] = warp(x, y);
        if (y === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, rE, 0, TAU);
    ctx.stroke();
  },

  'chladni-plate'(ctx, w, h, t, p) {
    const modes = [
      [3, 5],
      [2, 5],
      [4, 6]
    ];
    const cycle = (t * 0.14) % modes.length;
    const i0 = Math.floor(cycle);
    const i1 = (i0 + 1) % modes.length;
    const blend = 0.5 - 0.5 * Math.cos((cycle - i0) * Math.PI);
    const [n0, m0] = modes[i0];
    const [n1, m1] = modes[i1];

    for (const pt of POOLS.chladniPts) {
      const f0 = Math.cos(n0 * Math.PI * pt.u) * Math.cos(m0 * Math.PI * pt.v) - Math.cos(m0 * Math.PI * pt.u) * Math.cos(n0 * Math.PI * pt.v);
      const f1 = Math.cos(n1 * Math.PI * pt.u) * Math.cos(m1 * Math.PI * pt.v) - Math.cos(m1 * Math.PI * pt.u) * Math.cos(n1 * Math.PI * pt.v);
      const val = Math.abs(f0 * (1 - blend) + f1 * blend);
      if (val > 0.18) continue;
      ctx.fillStyle = val < 0.06 ? p.accent : p.faint;
      ctx.beginPath();
      ctx.arc(pt.u * w, pt.v * h, 1.15, 0, TAU);
      ctx.fill();
    }
  },

  'solar-corona'(ctx, w, h, t, p) {
    const cx = w * 0.78 + p.px * 5;
    const cy = h * 0.48 + p.py * 4;
    const rDisc = Math.min(w, h) * 0.24;

    ctx.strokeStyle = p.faint;
    ctx.lineWidth = 0.85;
    const rays = 36;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * TAU + t * 0.03;
      const len = rDisc * (i % 3 === 0 ? 1.85 : 1.42);
      ctx.strokeStyle = i % 6 === 0 ? p.accent : p.faint;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rDisc, cy + Math.sin(a) * rDisc);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.stroke();
    }

    ctx.strokeStyle = p.accentStrong;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.arc(cx, cy, rDisc, 0, TAU);
    ctx.stroke();
  },

  'crystal-lattice'(ctx, w, h, t, p) {
    const cx = w * 0.74 + p.px * 5;
    const cy = h * 0.5 + p.py * 4;
    const spacing = Math.min(w, h) * 0.19;
    const ry = t * 0.18;
    const rx = 0.48;
    const cyR = Math.cos(ry);
    const syR = Math.sin(ry);
    const cxR = Math.cos(rx);
    const sxR = Math.sin(rx);

    const nodes = [];
    for (let ix = -1; ix <= 2; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          const x1 = ix * cyR - iz * syR;
          const z1 = ix * syR + iz * cyR;
          const y2 = iy * cxR - z1 * sxR;
          const z2 = iy * sxR + z1 * cxR;
          const persp = 5.8 / (5.8 - z2 * 0.5);
          nodes.push({ x: cx + x1 * spacing * persp, y: cy + y2 * spacing * persp, ix, iy, iz });
        }
      }
    }

    ctx.strokeStyle = p.faint;
    ctx.lineWidth = 0.85;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        if (Math.abs(a.ix - b.ix) + Math.abs(a.iy - b.iy) + Math.abs(a.iz - b.iz) !== 1) continue;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    ctx.fillStyle = p.accent;
    for (const n of nodes) {
      ctx.beginPath();
      ctx.arc(n.x, n.y, 1.9, 0, TAU);
      ctx.fill();
    }
  },

  'standing-waves'(ctx, w, h, t, p) {
    const midY = h * 0.52;
    const x0 = w * 0.46;
    const span = w * 0.5;

    ctx.strokeStyle = p.faint;
    ctx.lineWidth = 0.8;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(x0, midY);
    ctx.lineTo(x0 + span, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    [
      { n: 2, amp: h * 0.24, freq: 0.9, stroke: p.accent },
      { n: 3, amp: h * 0.16, freq: 1.35, stroke: p.line }
    ].forEach((hm) => {
      const env = Math.cos(t * hm.freq);
      ctx.strokeStyle = hm.stroke;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= 96; i++) {
        const u = i / 96;
        const x = x0 + u * span;
        const y = midY + Math.sin(u * Math.PI * hm.n) * hm.amp * env;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });

    ctx.fillStyle = p.accentStrong;
    for (let k = 0; k <= 2; k++) {
      ctx.beginPath();
      ctx.arc(x0 + (k / 2) * span, midY, 2.4, 0, TAU);
      ctx.fill();
    }
  },

  'double-slit'(ctx, w, h, t, p) {
    const sx = w * 0.52;
    const cy = h * 0.5;
    const sep = Math.min(h * 0.2, 62);
    const lambda = 40;
    const phase = (t * 14) % lambda;
    const maxR = w * 0.54;

    ctx.lineWidth = 0.85;
    for (let r = phase; r < maxR; r += lambda) {
      ctx.strokeStyle = p.faint;
      ctx.beginPath();
      ctx.arc(sx, cy - sep, r, -1.18, 1.18);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx, cy + sep, r, -1.18, 1.18);
      ctx.stroke();
    }

    ctx.fillStyle = p.accentStrong;
    [cy - sep, cy + sep].forEach((sy) => {
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, TAU);
      ctx.fill();
    });
  },

  'sonar-bathymetry'(ctx, w, h, t, p) {
    const cx = w * 0.78 + p.px * 5;
    const cy = h * 0.54 + p.py * 4;
    const maxR = Math.min(w, h) * 0.72;

    ctx.lineWidth = 0.85;
    for (let ring = 1; ring <= 7; ring++) {
      const base = (ring / 7) * maxR;
      ctx.strokeStyle = ring % 3 === 0 ? p.accent : p.faint;
      ctx.beginPath();
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * TAU;
        const wob = Math.sin(a * 3 + ring * 0.65) * 11 + Math.cos(a * 5 - ring * 0.4 + t * 0.06) * 5;
        const r = base + wob;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r * 0.7;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }
};

// ----------------------------------------------------------------------------
// MOTOR FABRİKASI
// ----------------------------------------------------------------------------

export function createHomeAmbientFX(canvas) {
  const ctx = canvas?.getContext?.('2d');
  let width = 1;
  let height = 1;
  let dpr = 1;
  let mode = 'orbital-telemetry';
  let palette = { c1: '#6ab8a8', c2: '#c8a86b', ink: '#f1f3f5', isDark: true };
  let running = false;
  let visible = true;
  let rafId = 0;
  let startTs = 0;
  let elapsed = STATIC_TIME;
  let targetPx = 0;
  let targetPy = 0;
  let smoothPx = 0;
  let smoothPy = 0;
  let resizeObs = null;
  let interObs = null;

  const isReducedMotion = () =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function drawFrame(t) {
    if (!ctx || width <= 1 || height <= 1) return;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    smoothPx += (targetPx - smoothPx) * 0.06;
    smoothPy += (targetPy - smoothPy) * 0.06;

    const ink = palette.isDark ? '#e8ecf0' : '#1b2128';
    const pen = {
      faint: hexToRgba(ink, palette.isDark ? 0.075 : 0.085),
      line: hexToRgba(ink, palette.isDark ? 0.13 : 0.14),
      accent: hexToRgba(palette.c1, palette.isDark ? 0.2 : 0.2),
      accentStrong: hexToRgba(palette.c1, palette.isDark ? 0.34 : 0.32),
      px: smoothPx,
      py: smoothPy
    };

    const fn = RENDERERS[mode] || RENDERERS['orbital-telemetry'];
    fn(ctx, width, height, t * TIME_SCALE, pen);
    ctx.restore();
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.parentElement?.getBoundingClientRect?.() || canvas.getBoundingClientRect();
    const nextW = Math.max(1, Math.round(rect.width || 0));
    const nextH = Math.max(1, Math.round(rect.height || 0));
    const nextDpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    if (nextW === width && nextH === height && nextDpr === dpr) return;
    width = nextW;
    height = nextH;
    dpr = nextDpr;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    drawFrame(isReducedMotion() ? STATIC_TIME : elapsed);
  }

  function tick(ts) {
    rafId = 0;
    if (!running || !visible || (typeof document !== 'undefined' && document.hidden)) return;
    if (!startTs) startTs = ts - elapsed * 1000;
    elapsed = (ts - startTs) * 0.001;
    drawFrame(elapsed);
    rafId = window.requestAnimationFrame(tick);
  }

  function schedule() {
    if (!running || rafId || !visible || (typeof document !== 'undefined' && document.hidden)) return;
    if (isReducedMotion()) {
      smoothPx = 0;
      smoothPy = 0;
      drawFrame(STATIC_TIME);
      return;
    }
    startTs = 0;
    rafId = window.requestAnimationFrame(tick);
  }

  function handleVisibility() {
    if (typeof document === 'undefined') return;
    if (document.hidden) {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      schedule();
    }
  }

  if (typeof ResizeObserver !== 'undefined' && canvas?.parentElement) {
    resizeObs = new ResizeObserver(() => resize());
    resizeObs.observe(canvas.parentElement);
  }
  if (typeof IntersectionObserver !== 'undefined' && canvas) {
    interObs = new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible) schedule();
        else if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.01 }
    );
    interObs.observe(canvas);
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibility);
  }

  function setMode(fxKey, nextPalette = {}) {
    mode = RENDERERS[fxKey] ? fxKey : 'orbital-telemetry';
    palette = {
      c1: nextPalette.c1 || nextPalette.accent || '#6ab8a8',
      c2: nextPalette.c2 || nextPalette.accent2 || '#c8a86b',
      ink: nextPalette.ink || (nextPalette.isDark === false ? '#1b2128' : '#e8ecf0'),
      isDark: nextPalette.isDark !== false
    };
    resize();
    drawFrame(isReducedMotion() ? STATIC_TIME : elapsed);
  }

  function setPointer(nx, ny, active = true) {
    if (!active || isReducedMotion()) {
      targetPx = 0;
      targetPy = 0;
      return;
    }
    targetPx = clamp((nx - 0.5) * 2, -1, 1);
    targetPy = clamp((ny - 0.5) * 2, -1, 1);
  }

  function start() {
    if (running) {
      schedule();
      return;
    }
    running = true;
    resize();
    schedule();
  }

  function stop() {
    running = false;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function destroy() {
    stop();
    if (resizeObs) resizeObs.disconnect();
    if (interObs) interObs.disconnect();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibility);
    }
    resizeObs = null;
    interObs = null;
  }

  return { setMode, setPointer, resize, start, stop, destroy };
}
