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

  // Specular vertical reflection bar on left glass wall
  const glassSheen = ctx.createLinearGradient(x + 6, y, x + 18, y);
  glassSheen.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
  glassSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glassSheen;
  ctx.fillRect(x + 6, y + 6, 12, h - 14);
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
  // Base stove / burner body
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y + h * 0.35, w, h * 0.65, 6);
  ctx.fill();
  ctx.stroke();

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
    ctx.fillStyle = particleColor;
    for (const p of pts) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.4, 0, Math.PI * 2);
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

  // Metallic rim
  ctx.strokeStyle = dark ? '#64748b' : '#334155';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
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
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.stroke();

  // Compute polyline length for moving flow chevrons
  let totalLen = 0;
  const segLens = [];
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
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
          const px = pts[i].x + (pts[i + 1].x - pts[i].x) * u;
          const py = pts[i].y + (pts[i + 1].y - pts[i].y) * u;
          const ang = Math.atan2(pts[i + 1].y - pts[i].y, pts[i + 1].x - pts[i].x);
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
  ctx.font = '700 11.5px "Outfit", system-ui, sans-serif';
  const measured = ctx.measureText(text).width + 20;
  const w = Math.max(minWidth, measured);
  const h = 26;
  const rx = align === 'left' ? x : (align === 'right' ? x - w : x - w * 0.5);
  const ry = y - h * 0.5;

  ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(rx, ry, w, h, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(rx + 2, ry + 5, 3, h - 10, 2);
  ctx.fill();

  ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawRichCtxText(ctx, text, rx + w * 0.5 + 2, y + 0.5, w - 12);
  ctx.restore();
}
