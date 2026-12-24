/**
 * Grade 9 TYMM Physics — Shared 2D Diorama & Apparatus Visual Kit
 * Pure Canvas 2D helpers compatible with LabCanvas2D (light & dark themes).
 */
import { clamp } from '../../core/math.js';
import { PALETTE, drawRichCtxText } from '../../core/canvas2d.js';

export function drawSkyBackdrop(ctx, x, y, w, h, opts = {}) {
  const {
    mode = 'daylight',
    t = 0,
    dark = false,
    horizonFrac = 0.76,
    radius = 12
  } = opts;

  ctx.save();
  if (radius > 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.clip();
  }

  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (mode === 'storm') {
    g.addColorStop(0, dark ? '#0b1220' : '#1e293b');
    g.addColorStop(0.58, dark ? '#162032' : '#334155');
    g.addColorStop(1, dark ? '#111827' : '#475569');
  } else if (mode === 'altitude') {
    g.addColorStop(0, dark ? '#070b1a' : '#0f3460');
    g.addColorStop(0.45, dark ? '#112240' : '#2563eb');
    g.addColorStop(1, dark ? '#1e3a5f' : '#bae6fd');
  } else if (mode === 'space') {
    g.addColorStop(0, '#040814');
    g.addColorStop(0.6, '#0b1426');
    g.addColorStop(1, '#111d35');
  } else if (mode === 'winter') {
    g.addColorStop(0, dark ? '#0f1d2e' : '#cbd5e1');
    g.addColorStop(0.6, dark ? '#162a3d' : '#e2e8f0');
    g.addColorStop(1, dark ? '#1e3547' : '#f1f5f9');
  } else if (mode === 'stadium') {
    g.addColorStop(0, dark ? '#0d1a28' : '#dbeafe');
    g.addColorStop(0.68, dark ? '#152536' : '#eff6ff');
    g.addColorStop(1, dark ? '#132a20' : '#dcfce7');
  } else if (mode === 'coast') {
    g.addColorStop(0, dark ? '#0b1b2b' : '#bae6fd');
    g.addColorStop(0.65, dark ? '#12293d' : '#e0f2fe');
    g.addColorStop(1, dark ? '#1d2d24' : '#fef3c7');
  } else {
    g.addColorStop(0, dark ? '#0d1726' : '#dceeff');
    g.addColorStop(0.68, dark ? '#152236' : '#f0f7ff');
    g.addColorStop(1, dark ? '#192938' : '#e2e8f0');
  }

  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  if (mode === 'space') {
    ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
    for (let i = 0; i < 28; i++) {
      const sx = x + ((i * 97 + 19) % 100) * 0.01 * w;
      const sy = y + ((i * 53 + 11) % 85) * 0.01 * h;
      const r = i % 5 === 0 ? 1.5 : 0.9;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mode === 'daylight' || mode === 'altitude' || mode === 'coast' || mode === 'stadium') {
    // Subtle drifting clouds
    ctx.fillStyle = dark ? 'rgba(226, 232, 240, 0.07)' : 'rgba(255, 255, 255, 0.58)';
    for (let i = 0; i < 3; i++) {
      const span = w + 160;
      const cx = x + (((i * 0.34 * w) + t * (8 + i * 3)) % span) - 80;
      const cy = y + h * (0.16 + i * 0.11);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 38, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 22, cy - 5, 24, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 22, cy - 3, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (horizonFrac < 1 && mode !== 'space') {
    const hy = y + h * horizonFrac;
    ctx.fillStyle = mode === 'storm'
      ? (dark ? 'rgba(15, 23, 42, 0.75)' : 'rgba(30, 41, 59, 0.45)')
      : (dark ? 'rgba(15, 23, 42, 0.42)' : 'rgba(100, 116, 139, 0.16)');
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, hy + 14);
    ctx.quadraticCurveTo(x + w * 0.25, hy - 14, x + w * 0.52, hy + 8);
    ctx.quadraticCurveTo(x + w * 0.78, hy + 22, x + w, hy - 4);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export function drawGlassVessel(ctx, x, y, w, h, opts = {}) {
  const {
    fillFrac = 0.62,
    fluidColor = 'rgba(14, 165, 233, 0.44)',
    fluidTopColor = 'rgba(56, 189, 248, 0.72)',
    t = 0,
    waveAmp = 2.4,
    bubbles = 0,
    ticks = 4,
    label = '',
    dark = false
  } = opts;

  const f = clamp(fillFrac, 0, 0.96);
  const surfY = y + h * (1 - f);
  const inset = 3;

  ctx.save();

  // Clip interior for fluid
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + inset, y + inset, w - inset * 2, h - inset * 2, [2, 2, 10, 10]);
  ctx.clip();

  // Interior subtle glass tint
  ctx.fillStyle = dark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(255, 255, 255, 0.45)';
  ctx.fillRect(x, y, w, h);

  if (f > 0.01) {
    const fg = ctx.createLinearGradient(x, surfY, x, y + h);
    fg.addColorStop(0, fluidTopColor);
    fg.addColorStop(1, fluidColor);
    ctx.fillStyle = fg;

    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, surfY);
    const steps = Math.max(10, Math.round(w / 10));
    for (let i = 0; i <= steps; i++) {
      const px = x + (i / steps) * w;
      const py = surfY + Math.sin(i * 0.55 + t * 3.1) * waveAmp;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    // Bright meniscus highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const px = x + (i / steps) * w;
      const py = surfY + Math.sin(i * 0.55 + t * 3.1) * waveAmp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Optional rising bubbles
    if (bubbles > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      const colH = Math.max(12, y + h - surfY - 8);
      for (let i = 0; i < bubbles; i++) {
        const bx = x + 12 + ((i * 29 + 7) % Math.max(12, Math.round(w - 24)));
        const prog = ((t * (0.45 + (i % 3) * 0.14) + i * 0.23) % 1);
        const by = y + h - 8 - prog * colH;
        const br = 1.8 + (i % 3) * 0.9;
        ctx.beginPath();
        ctx.arc(bx + Math.sin(t * 4 + i) * 2.5, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

    // Specular dual-stripe vertical reflection bar & base glass crescent
  const glassSheen = ctx.createLinearGradient(x + 6, y, x + 19, y);
  glassSheen.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
  glassSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glassSheen;
  ctx.fillRect(x + 6, y + 6, 12, h - 14);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.fillRect(x + 21, y + 10, 2.2, Math.max(4, h - 22));
  ctx.strokeStyle = dark ? 'rgba(224, 242, 254, 0.30)' : 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + h - 3);
  ctx.lineTo(x + w - 12, y + h - 3);
  ctx.stroke();
  ctx.restore();

  // Outer glass rim & walls
  ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.72)' : 'rgba(51, 65, 85, 0.68)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, [3, 3, 12, 12]);
  ctx.stroke();

  // Top pouring lip
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(x - 4, y);
  ctx.lineTo(x + w + 4, y);
  ctx.stroke();

  // Graduation tick marks
  if (ticks > 0) {
    ctx.strokeStyle = dark ? 'rgba(226, 232, 240, 0.45)' : 'rgba(30, 41, 59, 0.45)';
    ctx.lineWidth = 1.2;
    for (let i = 1; i <= ticks; i++) {
      const ty = y + h - (i / (ticks + 1)) * h;
      const len = i % 2 === 0 ? 11 : 6;
      ctx.beginPath();
      ctx.moveTo(x + w - len - 3, ty);
      ctx.lineTo(x + w - 3, ty);
      ctx.stroke();
    }
  }

  if (label) {
    ctx.font = '700 11px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = dark ? '#e2e8f0' : '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawRichCtxText(ctx, label, x + w * 0.5, y + h + 13, w + 16);
  }

  ctx.restore();
  return { surfY };
}

export function drawThermalSource(ctx, x, y, w, h, opts = {}) {
  const { powerNorm = 0.65, t = 0, kind = 'coil' } = opts;
  const p = clamp(powerNorm, 0, 1);

  ctx.save();
  // Brushed stainless laboratory stove / burner body
  const baseG = ctx.createLinearGradient(x, y + h * 0.35, x, y + h);
  baseG.addColorStop(0, '#475569');
  baseG.addColorStop(0.28, '#283548');
  baseG.addColorStop(1, '#0f172a');
  ctx.fillStyle = baseG;
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(x, y + h * 0.35, w, h * 0.65, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(x + 6, y + h * 0.35 + 1.5, Math.max(4, w - 12), 1.8);

  if (kind === 'flame') {
    const flameH = (12 + p * 24) * (0.94 + 0.08 * Math.sin(t * 14));
    const cx = x + w * 0.5;
    const baseY = y + h * 0.35;
    // Outer orange flame
    ctx.fillStyle = `rgba(249, 115, 22, ${0.45 + p * 0.5})`;
    ctx.beginPath();
    ctx.moveTo(cx - 11, baseY);
    ctx.quadraticCurveTo(cx - 13, baseY - flameH * 0.6, cx + Math.sin(t * 11) * 2, baseY - flameH);
    ctx.quadraticCurveTo(cx + 13, baseY - flameH * 0.6, cx + 11, baseY);
    ctx.closePath();
    ctx.fill();
    // Inner blue hot core
    ctx.fillStyle = `rgba(56, 189, 248, ${0.55 + p * 0.42})`;
    ctx.beginPath();
    ctx.moveTo(cx - 5.5, baseY);
    ctx.quadraticCurveTo(cx - 6, baseY - flameH * 0.35, cx, baseY - flameH * 0.56);
    ctx.quadraticCurveTo(cx + 6, baseY - flameH * 0.35, cx + 5.5, baseY);
    ctx.closePath();
    ctx.fill();
  } else {
    // Glowing electric spiral plate
    const glowR = Math.round(110 + p * 145);
    const glowG = Math.round(50 + p * 90);
    const glowB = Math.round(45 + p * 15);
    if (p > 0.08) {
      const aura = ctx.createRadialGradient(x + w * 0.5, y + h * 0.3, 4, x + w * 0.5, y + h * 0.3, w * 0.62);
      aura.addColorStop(0, `rgba(251, 146, 60, ${p * 0.45})`);
      aura.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(x - 14, y - 16, w + 28, h + 16);
    }

    const coils = Math.max(4, Math.floor(w / 14));
    ctx.strokeStyle = `rgb(${glowR}, ${glowG}, ${glowB})`;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < coils; i++) {
      const cx = x + 10 + (i / Math.max(1, coils - 1)) * (w - 20);
      ctx.moveTo(cx - 4, y + h * 0.32);
      ctx.arc(cx, y + h * 0.32, 4, Math.PI, 0, false);
    }
    ctx.stroke();

    // Heat shimmer waves rising into vessel
    if (p > 0.12) {
      ctx.strokeStyle = `rgba(249, 115, 22, ${0.22 + p * 0.45})`;
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 3; i++) {
        const wx = x + w * (0.25 + i * 0.25);
        const phase = t * 4.5 + i * 1.4;
        ctx.beginPath();
        ctx.moveTo(wx + Math.sin(phase) * 2.5, y + 3);
        ctx.quadraticCurveTo(wx - Math.sin(phase + 1) * 3, y - 4, wx + Math.sin(phase + 2) * 2.5, y - 10);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

export function drawMicroLens(ctx, cx, cy, r, opts = {}) {
  const {
    phase = 'liquid',
    tempNorm = 0.5,
    t = 0,
    dark = false,
    title = 'Tanecik Görünümü'
  } = opts;

  ctx.save();
  // Lens shadow & backdrop
  ctx.shadowColor = 'rgba(0, 0, 0, 0.24)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = dark ? '#0b1322' : '#f8fafc';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
  ctx.clip();

  const temp = clamp(tempNorm, 0, 1);
  const particleColor = phase === 'solid'
    ? '#38bdf8'
    : (phase === 'melting'
      ? '#60a5fa'
      : (phase === 'gas' ? '#fb923c' : `rgb(${Math.round(56 + temp * 185)}, ${Math.round(165 - temp * 55)}, ${Math.round(240 - temp * 165)})`));

  if (phase === 'solid' || phase === 'melting') {
    const cols = 4;
    const rows = 3;
    const spacing = r * 0.38;
    const vib = phase === 'solid' ? 1.4 + temp * 2.5 : 3.2;
    const pts = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const idx = row * cols + col;
        const bx = cx + (col - (cols - 1) / 2) * spacing + (row % 2 === 1 ? spacing * 0.22 : -spacing * 0.22);
        const by = cy + (row - (rows - 1) / 2) * (spacing * 0.85);
        const drift = phase === 'melting' && row === 0 ? Math.sin(t * 2 + idx) * 6 : 0;
        pts.push({
          x: bx + Math.sin(t * 7 + idx * 1.9) * vib + drift,
          y: by + Math.cos(t * 6.5 + idx * 2.3) * vib - (phase === 'melting' && row === 0 ? 4 : 0),
          broken: phase === 'melting' && row === 0
        });
      }
    }
    ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(59, 130, 246, 0.28)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i].broken) continue;
      for (let j = i + 1; j < pts.length; j++) {
        if (pts[j].broken) continue;
        if (Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) < spacing * 1.25) {
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.stroke();
        }
      }
    }
    for (const p of pts) {
      const pg = ctx.createRadialGradient(p.x - 1.5, p.y - 1.6, 0.5, p.x, p.y, 4.6);
      pg.addColorStop(0, '#e0f2fe');
      pg.addColorStop(0.45, particleColor);
      pg.addColorStop(1, '#0f172a');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const count = phase === 'gas' ? 11 : 14;
    const speed = phase === 'gas' ? 2.8 + temp * 3.4 : 0.8 + temp * 2.1;
    const pr = phase === 'gas' ? 3.8 : 4.3;
    for (let i = 0; i < count; i++) {
      const ang = i * 2.39996 + t * speed * (i % 2 === 0 ? 0.9 : -0.75);
      const rad = (phase === 'gas' ? 0.78 : 0.68) * r * (0.28 + ((i * 37) % 100) / 140);
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang * 1.13 + i) * rad * (phase === 'gas' ? 0.92 : 0.74) + (phase === 'liquid' ? r * 0.14 : 0);
      if (phase === 'gas') {
        const vx = -Math.sin(ang) * 9;
        const vy = Math.cos(ang * 1.13 + i) * 7;
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.42)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - vx, py - vy);
        ctx.stroke();
      }
      ctx.fillStyle = particleColor;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Lens glare highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.28, cy - r * 0.34, r * 0.42, r * 0.2, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Metallic turned bezel ring with specular rim
  const rimG = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  rimG.addColorStop(0, dark ? '#cbd5e1' : '#64748b');
  rimG.addColorStop(0.5, dark ? '#475569' : '#334155');
  rimG.addColorStop(1, '#0f172a');
  ctx.strokeStyle = rimG;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 1.2, -Math.PI * 0.85, -Math.PI * 0.15);
  ctx.stroke();

  if (title) {
    ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = dark ? '#cbd5e1' : '#1e293b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    drawRichCtxText(ctx, title, cx, cy + r + 6, r * 2.5);
  }
  ctx.restore();
}

export function drawFlowStreamlines(ctx, pts, opts = {}) {
  if (!Array.isArray(pts) || pts.length < 2) return;
  const norm = pts
    .map((p) => (Array.isArray(p) ? { x: Number(p[0]), y: Number(p[1]) } : p))
    .filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y));
  if (norm.length < 2) return;
  const {
    t = 0,
    speed = 1.4,
    color = PALETTE.cyan,
    width = 1.8,
    alpha = 0.72,
    chevrons = 3
  } = opts;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(norm[0].x, norm[0].y);
  for (let i = 1; i < norm.length; i++) {
    ctx.lineTo(norm[i].x, norm[i].y);
  }
  ctx.stroke();

  // Compute polyline length for moving flow chevrons
  let totalLen = 0;
  const segLens = [];
  for (let i = 1; i < norm.length; i++) {
    const l = Math.hypot(norm[i].x - norm[i - 1].x, norm[i].y - norm[i - 1].y);
    segLens.push(l);
    totalLen += l;
  }
  if (totalLen > 12 && chevrons > 0) {
    ctx.globalAlpha = Math.min(1, alpha + 0.2);
    for (let c = 0; c < chevrons; c++) {
      const target = (((t * speed * 0.35) + c / chevrons) % 1) * totalLen;
      let acc = 0;
      for (let i = 0; i < segLens.length; i++) {
        if (acc + segLens[i] >= target) {
          const u = (target - acc) / Math.max(1e-4, segLens[i]);
          const px = norm[i].x + (norm[i + 1].x - norm[i].x) * u;
          const py = norm[i].y + (norm[i + 1].y - norm[i].y) * u;
          const ang = Math.atan2(norm[i + 1].y - norm[i].y, norm[i + 1].x - norm[i].x);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(-4, -3.5);
          ctx.lineTo(3, 0);
          ctx.lineTo(-4, 3.5);
          ctx.stroke();
          ctx.restore();
          break;
        }
        acc += segLens[i];
      }
    }
  }
  ctx.restore();
}

export function drawInstrumentPill(ctx, x, y, label, value, opts = {}) {
  const {
    accent = PALETTE.emerald,
    dark = false,
    align = 'center',
    minWidth = 104
  } = opts;

  ctx.save();
  const text = label ? `${label}: ${value}` : String(value ?? '');
  const tf = typeof ctx.getTransform === 'function' ? ctx.getTransform() : null;
  const dprX = tf && Math.hypot(tf.a, tf.b) > 0.01 ? Math.hypot(tf.a, tf.b) : 1;
  const canvasW = ctx.canvas && ctx.canvas.width > 0 ? ctx.canvas.width / dprX : 0;
  let fs = 11.5;
  ctx.font = `700 ${fs}px "Outfit", system-ui, sans-serif`;
  let measured = ctx.measureText(text).width + 20;
  const maxW = canvasW > 0 ? Math.max(96, canvasW - 14) : Infinity;
  if (measured > maxW) {
    fs = Math.max(8, fs * (maxW / measured));
    ctx.font = `700 ${fs}px "Outfit", system-ui, sans-serif`;
    measured = Math.min(maxW, ctx.measureText(text).width + 16);
  }
  const w = Math.min(maxW, Math.max(minWidth, measured));
  const h = 26;
  let rx = align === 'left' ? x : (align === 'right' ? x - w : x - w * 0.5);
  if (canvasW > 0 && (!tf || (Math.abs(tf.e) < 0.5 && Math.abs(tf.b) < 0.01))) {
    rx = Math.max(6, Math.min(rx, Math.max(6, canvasW - w - 6)));
  }
  const ry = y - h * 0.5;

  ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.24)' : 'rgba(15, 23, 42, 0.08)';
  ctx.beginPath();
  ctx.roundRect(rx, ry + 1.8, w, h, 8);
  ctx.fill();
  ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.96)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(rx, ry, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(rx + 8, ry + 0.9);
  ctx.lineTo(rx + w - 8, ry + 0.9);
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(rx + 2, ry + 5, 3, h - 10, 2);
  ctx.fill();

  ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawRichCtxText(ctx, text, rx + w * 0.5 + 2, y + 0.5, Math.max(24, w - 12));
  ctx.restore();
}

/**
 * Soft elliptical contact shadow under lab apparatus so objects sit solidly on surfaces.
 */
export function drawContactShadow(ctx, cx, cy, rx, ry = 6, alpha = 0.28) {
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, 4));
  g.addColorStop(0, `rgba(2, 6, 23, ${alpha})`);
  g.addColorStop(0.65, `rgba(2, 6, 23, ${(alpha * 0.45).toFixed(3)})`);
  g.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * High-contrast, classroom-legible (6-7 m) top question or bottom status banner.
 */
export function drawStatusBanner(ctx, cx, cy, maxW, text, opts = {}) {
  const {
    mode = 'neutral', // 'neutral' | 'ok' | 'warn' | 'fail'
    accent = PALETTE.cyan,
    dark = false,
    fontSize = 12
  } = opts;

  ctx.save();
  ctx.font = `700 ${fontSize}px "Outfit", system-ui, sans-serif`;
  const padX = 26;
  const w = Math.min(maxW, Math.max(220, ctx.measureText(text).width + padX * 2));
  const h = 30;
  const rx = cx - w * 0.5;
  const ry = cy - h * 0.5;

  let fill = dark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(255, 255, 255, 0.96)';
  let stroke = accent;
  let fg = dark ? '#f8fafc' : '#0f172a';

  if (mode === 'ok') {
    fill = dark ? 'rgba(6, 78, 59, 0.90)' : 'rgba(236, 253, 245, 0.97)';
    stroke = PALETTE.emerald;
    fg = dark ? '#6ee7b7' : '#065f46';
  } else if (mode === 'warn') {
    fill = dark ? 'rgba(69, 26, 3, 0.90)' : 'rgba(255, 251, 235, 0.97)';
    stroke = PALETTE.amber;
    fg = dark ? '#fde68a' : '#78350f';
  } else if (mode === 'fail') {
    fill = dark ? 'rgba(69, 10, 10, 0.90)' : 'rgba(254, 242, 242, 0.97)';
    stroke = PALETTE.red;
    fg = dark ? '#fecaca' : '#991b1b';
  }

  ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
  ctx.shadowBlur = 8;
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(rx, ry, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawRichCtxText(ctx, text, cx, cy + 0.5, w - 24);
  ctx.restore();
}

const _labPhotoCache = new Map();

/**
 * Loads and caches a photorealistic asset (e.g. assets/unit1/*.webp or assets/scientists/portraits/*.jpg)
 * safely for both browser (file:// or HTTP) and headless Node test runs.
 */
export function getLabPhoto(srcPath, lab) {
  if (!srcPath || typeof Image !== 'function') return null;
  let entry = _labPhotoCache.get(srcPath);
  if (!entry) {
    entry = { src: srcPath, img: null, loaded: false, failed: false };
    _labPhotoCache.set(srcPath, entry);
  }
  if (entry.failed) return null;
  if (!entry.img) {
    const img = new Image();
    img.onload = () => {
      entry.loaded = true;
      lab?.onMaterialReady?.();
    };
    img.onerror = () => {
      entry.failed = true;
    };
    img.src = srcPath;
    entry.img = img;
  }
  return (entry.loaded || (entry.img.complete && entry.img.naturalWidth > 0)) ? entry.img : null;
}

/**
 * Draws a cached photo with aspect-preserving 'cover' or 'contain' crop, rounded frame,
 * optional studio drop shadow, scrim, and crisp border.
 */
export function drawLabPhoto(ctx, img, x, y, w, h, opts = {}) {
  if (!img || typeof ctx.drawImage !== 'function' || w <= 2 || h <= 2) return false;
  const {
    fit = 'cover',
    radius = 12,
    alpha = 1,
    scrim = 0,
    borderColor = null,
    borderWidth = 1.6,
    shadow = true,
    bgFill = null
  } = opts;
  const nw = img.naturalWidth || img.width || 1;
  const nh = img.naturalHeight || img.height || 1;
  const imgAspect = nw / nh;
  const boxAspect = w / h;

  ctx.save();
  if (shadow) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = bgFill || 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  }

  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();

  if (bgFill) {
    ctx.fillStyle = bgFill;
    ctx.fillRect(x, y, w, h);
  }

  ctx.globalAlpha = alpha;
  if (fit === 'contain') {
    let dw = w;
    let dh = h;
    if (imgAspect > boxAspect) {
      dh = w / imgAspect;
    } else {
      dw = h * imgAspect;
    }
    ctx.drawImage(img, x + (w - dw) * 0.5, y + (h - dh) * 0.5, dw, dh);
  } else {
    let sx = 0, sy = 0, sw = nw, sh = nh;
    if (imgAspect > boxAspect) {
      sw = nh * boxAspect;
      sx = (nw - sw) * 0.5;
    } else {
      sh = nw / boxAspect;
      sy = (nh - sh) * 0.5;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }
  ctx.globalAlpha = 1;

  if (scrim > 0) {
    ctx.fillStyle = `rgba(9, 13, 22, ${scrim})`;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();

  if (borderColor) {
    ctx.save();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = borderWidth;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.stroke();
    ctx.restore();
  }
  return true;
}

/**
 * Computes a guaranteed-safe, inset-aware 3-zone layout (header, hero body, footer)
 * strictly inside the visible open canvas stage so nothing ever overlaps HUD panels or each other.
 */
export function getStageLayout(lab, opts = {}) {
  const ins = lab.insets || { top: 76, right: 276, bottom: 40, left: 4 };
  const padX = opts.padX ?? opts.pad ?? (lab.width < 700 ? 4 : 6);
  const padY = opts.padY ?? opts.pad ?? (lab.height < 520 ? 4 : 6);
  const x = ins.left + padX;
  const y = ins.top + padY;
  // Two-column instruments reserve a fixed readout even while a split
  // pane is collapsing and the previous viewport's insets still apply.
  const w = Math.max(opts.minWidth ?? 120, lab.width - ins.left - ins.right - padX * 2);
  const h = Math.max(120, lab.height - ins.top - ins.bottom - padY * 2);
  const vScale = h < 360 ? Math.max(0.65, h / 360) : 1;
  const rawHeaderH = opts.headerH ?? 30;
  const rawFooterH = opts.footerH ?? 34;
  const rawGap = opts.gap ?? 6;
  const headerH = rawHeaderH > 0 ? Math.round(rawHeaderH * vScale) : 0;
  const footerH = rawFooterH > 0 ? Math.round(rawFooterH * vScale) : 0;
  const gap = Math.round(rawGap * vScale);
  const bodyY = y + (headerH > 0 ? headerH + gap : 0);
  const bodyH = Math.max(80, h - (headerH > 0 ? headerH + gap : 0) - (footerH > 0 ? footerH + gap : 0));
  return {
    x, y, w, h, gap,
    header: { x, y, w, h: headerH },
    body: { x, y: bodyY, w, h: bodyH },
    footer: { x, y: bodyY + bodyH + gap, w, h: footerH }
  };
}

/**
 * Word-wraps text cleanly inside maxW without ever overflowing or squishing horizontally.
 * Returns the bottom Y coordinate after the last drawn line.
 */
export function drawWrappedText(ctx, text, x, y, maxW, lineH = 16, maxLines = 4) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  if (!words.length) return y;
  const lines = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${cur} ${words[i]}`;
    if (ctx.measureText(test).width <= maxW) {
      cur = test;
    } else {
      lines.push(cur);
      cur = words[i];
      if (lines.length >= maxLines - 1) {
        const rest = [cur, ...words.slice(i + 1)].join(' ');
        cur = rest;
        break;
      }
    }
  }
  lines.push(cur);
  let cy = y;
  lines.slice(0, maxLines).forEach((ln) => {
    ctx.fillText(ln, x, cy, maxW);
    cy += lineH;
  });
  return cy;
}

/**
 * Draws a cached local studio icon (e.g. Icons8 3D-fluency PNG under assets/icons8/)
 * with crisp high-DPI smoothing and subtle drop shadow. Safely falls back in headless Node
 * or before image load finishes.
 */
export function drawStudioIcon(ctx, iconKey, cx, cy, size, lab, fallbackFn = null) {
  if (!iconKey || size <= 2) {
    fallbackFn?.();
    return false;
  }
  const img = getLabPhoto(`assets/icons8/${iconKey}.png`, lab);
  if (!img || typeof ctx.drawImage !== 'function') {
    fallbackFn?.();
    return false;
  }
  ctx.save();
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.drawImage(img, cx - size * 0.5, cy - size * 0.5, size, size);
  ctx.restore();
  return true;
}

/**
 * Draws a sleek, full-width header bar strictly inside layout.header.
 */
export function drawStageHeader(ctx, rect, title, opts = {}) {
  const { accent = '#0ea5e9', badge = '', dark = false, iconKey = null, lab = null } = opts;
  ctx.save();
  // Soft elevation shadow
  ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.36)' : 'rgba(15, 23, 42, 0.08)';
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y + 2, rect.w, rect.h, 10);
  ctx.fill();

  const bg = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  if (dark) {
    bg.addColorStop(0, 'rgba(30, 41, 59, 0.92)');
    bg.addColorStop(1, 'rgba(15, 23, 42, 0.92)');
  } else {
    bg.addColorStop(0, 'rgba(255, 255, 255, 0.97)');
    bg.addColorStop(1, 'rgba(241, 245, 249, 0.95)');
  }
  ctx.fillStyle = bg;
  ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.stroke();

  // Top hairline specular highlight
  if (rect.w > 24) {
    ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.95)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(rect.x + 10, rect.y + 1.1);
    ctx.lineTo(rect.x + rect.w - 10, rect.y + 1.1);
    ctx.stroke();
  }

  // Left accent bar
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(rect.x + 1, rect.y + 6, 4, rect.h - 12, 2);
  ctx.fill();

  let iconOffset = 0;
  if (iconKey && lab && rect.w >= 260) {
    const iconSize = Math.min(22, Math.max(16, rect.h - 10));
    const drew = drawStudioIcon(ctx, iconKey, rect.x + 22, rect.y + rect.h * 0.5, iconSize, lab);
    if (drew) iconOffset = 26;
  }

  let badgeW = 0;
  if (badge) {
    ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
    badgeW = Math.min(180, ctx.measureText(badge).width + 20);
    const bx = rect.x + rect.w - badgeW - 8;
    const by = rect.y + 6;
    ctx.fillStyle = `${accent}24`;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(bx, by, badgeW, rect.h - 12, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, bx + badgeW * 0.5, rect.y + rect.h * 0.5 + 0.5, badgeW - 10);
  }

  ctx.font = '700 12px "Outfit", system-ui, sans-serif';
  ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const textX = rect.x + 14 + iconOffset;
  const maxTextW = Math.max(24, rect.w - 26 - iconOffset - (badgeW > 0 ? badgeW + 14 : 0));
  ctx.fillText(title, textX, rect.y + rect.h * 0.5 + 0.5, maxTextW);
  ctx.restore();
}

/**
 * Draws a crisp, structured bottom telemetry/status dock strictly inside layout.footer.
 * Accepts an array of { label, value, accent } items so measurements sit cleanly in one row with zero overlap.
 */
export function drawStageFooter(ctx, rect, items = [], opts = {}) {
  const { dark = false, accent = '#10b981', message = '' } = opts;
  ctx.save();
  // Soft elevation shadow
  ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.36)' : 'rgba(15, 23, 42, 0.08)';
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y + 2, rect.w, rect.h, 10);
  ctx.fill();

  const bg = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  if (dark) {
    bg.addColorStop(0, 'rgba(30, 41, 59, 0.92)');
    bg.addColorStop(1, 'rgba(15, 23, 42, 0.92)');
  } else {
    bg.addColorStop(0, 'rgba(255, 255, 255, 0.97)');
    bg.addColorStop(1, 'rgba(241, 245, 249, 0.95)');
  }
  ctx.fillStyle = bg;
  ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.stroke();

  if (rect.w > 24) {
    ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(255, 255, 255, 0.94)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(rect.x + 10, rect.y + 1.1);
    ctx.lineTo(rect.x + rect.w - 10, rect.y + 1.1);
    ctx.stroke();
  }

  if (items.length > 0) {
    const colW = rect.w / items.length;
    items.forEach((it, idx) => {
      const cx = rect.x + idx * colW;
      if (idx > 0) {
        ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(15, 23, 42, 0.1)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, rect.y + 8);
        ctx.lineTo(cx, rect.y + rect.h - 8);
        ctx.stroke();
      }
      const cAccent = it.accent || accent;
      // Glowing micro-LED status indicator
      ctx.fillStyle = `${cAccent}38`;
      ctx.beginPath();
      ctx.arc(cx + 12, rect.y + rect.h * 0.5, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cAccent;
      ctx.beginPath();
      ctx.arc(cx + 12, rect.y + rect.h * 0.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.arc(cx + 11.1, rect.y + rect.h * 0.5 - 1.0, 1.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '600 9.5px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = dark ? '#94a3b8' : '#64748b';
      ctx.fillText(it.label, cx + 22, rect.y + 12, colW - 28);

      ctx.font = '700 11.5px "JetBrains Mono", "Outfit", monospace';
      ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
      ctx.fillText(it.value, cx + 22, rect.y + 26, colW - 28);
    });
  } else if (message) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(rect.x + 1, rect.y + 7, 4, rect.h - 14, 2);
    ctx.fill();
    ctx.font = '600 11.5px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = dark ? '#e2e8f0' : '#1e293b';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(message, rect.x + 14, rect.y + rect.h * 0.5 + 0.5, rect.w - 24);
  }
  ctx.restore();
}

/**
 * Draws a clean horizontal progress/telemetry bar inside a docked inspector panel.
 */
export function drawMetricBar(ctx, x, y, w, label, valueText, frac, opts = {}) {
  const { accent = '#0ea5e9', dark = false } = opts;
  const f = Math.max(0, Math.min(1, Number(frac) || 0));
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.font = '600 10.5px "Outfit", system-ui, sans-serif';
  ctx.fillStyle = dark ? '#94a3b8' : '#475569';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 7, w * 0.62);

  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w, y + 7, w * 0.38);

  const barY = y + 18;
  ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(15, 23, 42, 0.08)';
  ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.18)' : 'rgba(15, 23, 42, 0.10)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.roundRect(x, barY, w, 7.5, 3.75);
  ctx.fill();
  ctx.stroke();

  if (f > 0.01) {
    const fw = Math.max(7.5, w * f);
    const fg = ctx.createLinearGradient(x, barY, x + fw, barY);
    fg.addColorStop(0, accent);
    fg.addColorStop(1, `${accent}cc`);
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.roundRect(x, barY, fw, 7.5, 3.75);
    ctx.fill();
    if (fw > 10) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.fillRect(x + 3, barY + 1.1, fw - 6, 1.4);
    }
  }
  ctx.restore();
}
