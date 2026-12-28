/**
 * Shared studio-lab 2D drawing and plot utilities for MEB TYMM Zenginleştirme and Ek Deney simulations.
 * Designed for crisp, physically grounded rendering in both dark and light themes without `roundRect`
 * or expensive `shadowBlur` dependencies.
 */
import { clamp } from '../core/math.js';
import { PALETTE, drawRichCtxText, measureRichText } from '../core/canvas2d.js';

export const DEG = Math.PI / 180;

const LIGHT_TEXT = {
  [PALETTE.emerald]: '#047857',
  [PALETTE.red]: '#b91c1c',
  [PALETTE.amber]: '#92400e',
  [PALETTE.cyan]: '#0e7490',
  [PALETTE.blue]: '#1d4ed8',
  [PALETTE.orange]: '#9a3412',
  [PALETTE.indigo]: '#3730a3',
  [PALETTE.violet]: '#5b21b6',
  [PALETTE.slate]: '#334155',
  '#22c55e': '#15803d',
  '#34d399': '#047857',
  '#86efac': '#15803d',
  '#38bdf8': '#0369a1',
  '#67e8f9': '#0e7490',
  '#fbbf24': '#92400e',
  '#f59e0b': '#92400e',
  '#eab308': '#854d0e',
  '#fde68a': '#92400e',
  '#fef3c7': '#92400e',
  '#f472b6': '#be185d',
  '#a78bfa': '#6d28d9',
  '#2dd4bf': '#0f766e',
  '#f87171': '#b91c1c',
  '#fecaca': '#b91c1c'
};

function finite(...vals) {
  for (let i = 0; i < vals.length; i++) {
    if (!Number.isFinite(vals[i])) return false;
  }
  return true;
}

function parseHexRgb(hex) {
  if (typeof hex !== 'string') return null;
  const clean = hex.trim();
  const m = clean.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const h = m[1].length === 3
    ? m[1].split('').map((c) => c + c).join('')
    : m[1];
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixHex(hex, targetRgb, t) {
  const rgb = parseHexRgb(hex);
  if (!rgb) return hex;
  const k = clamp(t, 0, 1);
  const r = Math.round(rgb[0] + (targetRgb[0] - rgb[0]) * k);
  const g = Math.round(rgb[1] + (targetRgb[1] - rgb[1]) * k);
  const b = Math.round(rgb[2] + (targetRgb[2] - rgb[2]) * k);
  return `rgb(${r}, ${g}, ${b})`;
}

export function rgbaFromHex(hex, alpha, fallback = 'rgba(56, 189, 248, 0.25)') {
  const rgb = parseHexRgb(hex);
  if (!rgb) return fallback;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${clamp(alpha, 0, 1)})`;
}

export function toneColor(color, dark) {
  if (dark || typeof color !== 'string') return color;
  const direct = LIGHT_TEXT[color] || LIGHT_TEXT[color.toLowerCase()];
  if (direct) return direct;
  const rgb = parseHexRgb(color);
  if (rgb) {
    const lum = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
    if (lum > 0.62) return mixHex(color, [15, 23, 42], 0.58);
  }
  return color;
}

export function rrect(ctx, x, y, w, h, r = 8) {
  if (!finite(x, y, w, h)) return;
  const rw = Math.abs(w);
  const rh = Math.abs(h);
  const rx = w < 0 ? x + w : x;
  const ry = h < 0 ? y + h : y;
  const rad = Math.max(0, Math.min(r || 0, rw * 0.5, rh * 0.5));
  ctx.beginPath();
  ctx.moveTo(rx + rad, ry);
  ctx.arcTo(rx + rw, ry, rx + rw, ry + rh, rad);
  ctx.arcTo(rx + rw, ry + rh, rx, ry + rh, rad);
  ctx.arcTo(rx, ry + rh, rx, ry, rad);
  ctx.arcTo(rx, ry, rx + rw, ry, rad);
  ctx.closePath();
}

export function drawContactShadow(ctx, cx, cy, rx, ry, alpha = 0.28) {
  if (!finite(cx, cy, rx, ry) || rx <= 0.5 || ry <= 0.5) return;
  const rMax = Math.max(rx, ry);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(rx / rMax, ry / rMax);
  const g = ctx.createRadialGradient(0, 0, rMax * 0.08, 0, 0, rMax);
  g.addColorStop(0, `rgba(2, 6, 23, ${clamp(alpha, 0, 0.75)})`);
  g.addColorStop(0.55, `rgba(2, 6, 23, ${clamp(alpha * 0.48, 0, 0.5)})`);
  g.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rMax, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawAtmosphere(ctx, x, y, w, h, topColor, midColor, botColor, midStop = 0.55) {
  if (!finite(x, y, w, h) || w <= 0 || h <= 0) return;
  ctx.save();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, topColor);
  if (midColor) g.addColorStop(clamp(midStop, 0.05, 0.95), midColor);
  g.addColorStop(1, botColor);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

const METAL_STOPS = {
  steel: ['#f1f5f9', '#cbd5e1', '#94a3b8', '#64748b', '#cbd5e1'],
  dark: ['#475569', '#334155', '#1e293b', '#0f172a', '#334155'],
  anodized: ['#334155', '#1e293b', '#131c2e', '#0b1120', '#263449'],
  brass: ['#fef3c7', '#f59e0b', '#d97706', '#92400e', '#fcd34d'],
  copper: ['#fed7aa', '#ea580c', '#c2410c', '#7c2d12', '#fb923c'],
  aluminum: ['#f8fafc', '#e2e8f0', '#cbd5e1', '#94a3b8', '#e2e8f0']
};

export function drawMetalRect(ctx, x, y, w, h, opts = {}) {
  if (!finite(x, y, w, h) || Math.abs(w) < 0.5 || Math.abs(h) < 0.5) return;
  const {
    tone = 'steel',
    base = null,
    dir = 'v',
    radius = 4,
    rivets = false,
    rivetInset = 5,
    bevel = true,
    sheen = true,
    stroke = null,
    lineWidth = 1.1,
    shadow = 0
  } = opts;
  const baseRgb = base ? parseHexRgb(base) : null;
  const stops = baseRgb
    ? [
        mixHex(base, [255, 255, 255], 0.42),
        mixHex(base, [255, 255, 255], 0.16),
        base,
        mixHex(base, [2, 6, 23], 0.34),
        mixHex(base, [255, 255, 255], 0.12)
      ]
    : (METAL_STOPS[tone] || METAL_STOPS.steel);
  ctx.save();
  if (shadow > 0) {
    rrect(ctx, x, y + Math.max(1.5, shadow), w, h, radius);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.28)';
    ctx.fill();
  }
  const g = dir === 'h'
    ? ctx.createLinearGradient(x, y, x + w, y)
    : ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, stops[0]);
  g.addColorStop(0.24, stops[1]);
  g.addColorStop(0.56, stops[2]);
  g.addColorStop(0.86, stops[3]);
  g.addColorStop(1, stops[4]);
  rrect(ctx, x, y, w, h, radius);
  ctx.fillStyle = g;
  ctx.fill();

  if (sheen && w > 8 && h > 5) {
    const isDarkTone = baseRgb
      ? (0.2126 * baseRgb[0] + 0.7152 * baseRgb[1] + 0.0722 * baseRgb[2]) / 255 < 0.42
      : (tone === 'dark' || tone === 'anodized');
    ctx.save();
    ctx.clip();
    if (dir === 'v') {
      ctx.fillStyle = isDarkTone ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.38)';
      ctx.fillRect(x, y + 1, w, Math.max(1.4, h * 0.19));
      ctx.fillStyle = 'rgba(2, 6, 23, 0.22)';
      ctx.fillRect(x, y + h - Math.max(1.2, h * 0.16), w, Math.max(1.2, h * 0.16));
      // Subtle brushed horizontal micro-grain striations
      if (h >= 12 && w >= 24) {
        const step = h > 52 ? 4.2 : 3.0;
        ctx.strokeStyle = isDarkTone ? 'rgba(226, 232, 240, 0.055)' : 'rgba(15, 23, 42, 0.055)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        for (let gy = y + 3; gy < y + h - 2; gy += step) {
          ctx.moveTo(x + 1, gy);
          ctx.lineTo(x + w - 1, gy);
        }
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = isDarkTone ? 'rgba(255, 255, 255, 0.13)' : 'rgba(255, 255, 255, 0.36)';
      ctx.fillRect(x + w * 0.12, y, Math.max(1.5, w * 0.16), h);
      ctx.fillStyle = 'rgba(2, 6, 23, 0.18)';
      ctx.fillRect(x + w - Math.max(1.2, w * 0.13), y, Math.max(1.2, w * 0.13), h);
      if (w >= 12 && h >= 24) {
        const step = w > 52 ? 4.2 : 3.0;
        ctx.strokeStyle = isDarkTone ? 'rgba(226, 232, 240, 0.052)' : 'rgba(15, 23, 42, 0.052)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        for (let gx = x + 3; gx < x + w - 2; gx += step) {
          ctx.moveTo(gx, y + 1);
          ctx.lineTo(gx, y + h - 1);
        }
        ctx.stroke();
      }
    }
    // Fine inner top-left bevel gleam & bottom-right shadow seam
    ctx.strokeStyle = isDarkTone ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.62)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x + 1.2, y + h - 2);
    ctx.lineTo(x + 1.2, y + 1.2);
    ctx.lineTo(x + w - 2, y + 1.2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.24)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(x + w - 1.2, y + 2);
    ctx.lineTo(x + w - 1.2, y + h - 1.2);
    ctx.lineTo(x + 2, y + h - 1.2);
    ctx.stroke();
    ctx.restore();
  }

  if (bevel) {
    rrect(ctx, x + 0.5, y + 0.5, Math.max(0, w - 1), Math.max(0, h - 1), Math.max(0, radius - 0.5));
    ctx.strokeStyle = stroke || (tone === 'dark' || tone === 'anodized'
      ? 'rgba(148, 163, 184, 0.38)'
      : 'rgba(15, 23, 42, 0.32)');
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  if (rivets && w >= rivetInset * 3.2 && h >= rivetInset * 3.2) {
    const rr = clamp(Math.min(w, h) * 0.065, 1.5, 2.8);
    const pts = [
      [x + rivetInset, y + rivetInset],
      [x + w - rivetInset, y + rivetInset],
      [x + rivetInset, y + h - rivetInset],
      [x + w - rivetInset, y + h - rivetInset]
    ];
    for (const [rx, ry] of pts) {
      ctx.beginPath();
      ctx.arc(rx, ry + 0.5, rr, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(rx, ry, rr * 0.86, 0, Math.PI * 2);
      ctx.fillStyle = tone === 'brass' ? '#fde68a' : '#cbd5e1';
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawBrassPin(ctx, x, y, r = 5, tone = 'brass') {
  if (!finite(x, y, r) || r <= 0.5) return;
  const palettes = {
    brass: ['#fef9c3', '#f59e0b', '#78350f'],
    steel: ['#f8fafc', '#94a3b8', '#334155'],
    copper: ['#ffedd5', '#ea580c', '#7c2d12'],
    red: ['#fecaca', '#ef4444', '#7f1d1d'],
    black: ['#94a3b8', '#334155', '#020617'],
    cyan: ['#cffafe', '#06b6d4', '#164e63'],
    emerald: ['#d1fae5', '#10b981', '#064e3b']
  };
  const [hi, mid, lo] = palettes[tone] || palettes.brass;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + Math.max(1, r * 0.22), r * 1.08, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
  ctx.fill();

  const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.08, x, y, r);
  g.addColorStop(0, hi);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, lo);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = Math.max(0.8, r * 0.16);
  ctx.stroke();

  if (r >= 3.6) {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.42, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawStatusLED(ctx, x, y, r = 4.2, color = '#22c55e', on = true, dark = true) {
  if (!finite(x, y, r) || r <= 0.5) return;
  ctx.save();
  if (on) {
    const halo = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 3.1);
    halo.addColorStop(0, rgbaFromHex(color, dark ? 0.58 : 0.38));
    halo.addColorStop(0.55, rgbaFromHex(color, dark ? 0.18 : 0.11));
    halo.addColorStop(1, rgbaFromHex(color, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r + 1.35, 0, Math.PI * 2);
  ctx.fillStyle = dark ? '#334155' : '#64748b';
  ctx.fill();

  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.34, r * 0.1, x, y, r);
  if (on) {
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.32, mixHex(color, [255, 255, 255], 0.35));
    g.addColorStop(0.75, color);
    g.addColorStop(1, mixHex(color, [2, 6, 23], 0.55));
  } else {
    g.addColorStop(0, mixHex(color, [148, 163, 184], 0.55));
    g.addColorStop(0.6, mixHex(color, [15, 23, 42], 0.72));
    g.addColorStop(1, '#0f172a');
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

export function drawShadedSphere(ctx, x, y, r, baseHex = '#38bdf8', opts = {}) {
  if (!finite(x, y, r) || r <= 0.4) return;
  const { glow = 0, rim = true, stroke = null, specular = 0.72 } = opts;
  ctx.save();
  if (glow > 0) {
    const gr = r * (1.8 + glow * 1.1);
    const hg = ctx.createRadialGradient(x, y, r * 0.25, x, y, gr);
    hg.addColorStop(0, rgbaFromHex(baseHex, clamp(0.42 * glow, 0, 0.72)));
    hg.addColorStop(0.6, rgbaFromHex(baseHex, clamp(0.14 * glow, 0, 0.35)));
    hg.addColorStop(1, rgbaFromHex(baseHex, 0));
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(x, y, gr, 0, Math.PI * 2);
    ctx.fill();
  }
  const g = ctx.createRadialGradient(
    x - r * 0.34,
    y - r * 0.36,
    r * 0.08,
    x,
    y,
    r
  );
  g.addColorStop(0, mixHex(baseHex, [255, 255, 255], 0.68));
  g.addColorStop(0.34, baseHex);
  g.addColorStop(0.82, mixHex(baseHex, [8, 15, 32], 0.48));
  g.addColorStop(1, rim ? mixHex(baseHex, [203, 213, 225], 0.14) : mixHex(baseHex, [2, 6, 23], 0.68));
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(0.8, r * 0.08);
    ctx.stroke();
  }
  if (rim && r >= 6) {
    ctx.strokeStyle = mixHex(baseHex, [255, 255, 255], 0.52);
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = clamp(r * 0.09, 0.9, 2.2);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.84, 0.25, 1.32);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (specular > 0 && r >= 4) {
    ctx.fillStyle = `rgba(255, 255, 255, ${clamp(specular, 0, 1)})`;
    ctx.beginPath();
    ctx.ellipse(x - r * 0.32, y - r * 0.36, r * 0.24, r * 0.14, -0.6, 0, Math.PI * 2);
    ctx.fill();
    if (r >= 9) {
      ctx.fillStyle = `rgba(255, 255, 255, ${clamp(specular * 0.65, 0, 0.72)})`;
      ctx.beginPath();
      ctx.arc(x - r * 0.14, y - r * 0.50, r * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawDigitalMeter(ctx, x, y, w, h, opts = {}) {
  if (!finite(x, y, w, h) || w < 24 || h < 20) return;
  const {
    title = '',
    value = '0.0',
    unit = '',
    sub = '',
    accent = PALETTE.emerald,
    dark = true,
    ledOn = true,
    jacks = false,
    radius = 9
  } = opts;
  ctx.save();
  // Dual-layer studio elevation shadow
  rrect(ctx, x, y + 6, w, h, radius);
  ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.28)' : 'rgba(15, 23, 42, 0.10)';
  ctx.fill();
  rrect(ctx, x, y + 2.5, w, h, radius);
  ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.52)' : 'rgba(15, 23, 42, 0.22)';
  ctx.fill();

  // Outer CNC-anodized bezel
  const body = ctx.createLinearGradient(x, y, x, y + h);
  if (dark) {
    body.addColorStop(0, '#475569');
    body.addColorStop(0.18, '#263244');
    body.addColorStop(0.6, '#151e2d');
    body.addColorStop(1, '#0a101b');
  } else {
    body.addColorStop(0, '#ffffff');
    body.addColorStop(0.22, '#edf2f6');
    body.addColorStop(1, '#c8d3df');
  }
  rrect(ctx, x, y, w, h, radius);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.38)' : 'rgba(51, 65, 85, 0.34)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Top specular hairline
  ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + radius, y + 1.2);
  ctx.lineTo(x + w - radius, y + 1.2);
  ctx.stroke();

  const headerH = title ? clamp(h * 0.26, 14, 20) : 5;
  if (title) {
    ctx.font = `700 ${clamp(h * 0.15, 9.8, 11.2)}px "Outfit", system-ui, sans-serif`;
    ctx.fillStyle = dark ? '#cbd5e1' : '#334155';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    drawRichCtxText(ctx, title, x + 9, y + headerH * 0.55, Math.max(20, w - 28));
    drawStatusLED(ctx, x + w - 11, y + headerH * 0.55, 2.7, accent, ledOn, dark);
  }

  // Recessed dark LCD display
  const padX = 7;
  const footH = jacks ? 13 : (sub ? clamp(h * 0.22, 13, 18) : 7);
  const lcdX = x + padX;
  const lcdY = y + headerH + 1;
  const lcdW = Math.max(12, w - padX * 2);
  const lcdH = Math.max(14, h - headerH - footH - 2);
  const lcdGrad = ctx.createLinearGradient(lcdX, lcdY, lcdX, lcdY + lcdH);
  lcdGrad.addColorStop(0, '#040914');
  lcdGrad.addColorStop(0.5, '#091426');
  lcdGrad.addColorStop(1, '#0d1b30');
  rrect(ctx, lcdX, lcdY, lcdW, lcdH, 5);
  ctx.fillStyle = lcdGrad;
  ctx.fill();
  ctx.strokeStyle = rgbaFromHex(accent, 0.36, 'rgba(56, 189, 248, 0.35)');
  ctx.lineWidth = 1;
  ctx.stroke();

  // Recessed LCD backlight bloom, micro-scanlines & diagonal glass gloss
  ctx.save();
  rrect(ctx, lcdX + 0.5, lcdY + 0.5, lcdW - 1, lcdH - 1, 4.5);
  ctx.clip();
  const bloom = ctx.createRadialGradient(
    lcdX + lcdW * 0.5, lcdY + lcdH * 0.52, 2,
    lcdX + lcdW * 0.5, lcdY + lcdH * 0.52, Math.max(lcdW, lcdH) * 0.68
  );
  bloom.addColorStop(0, rgbaFromHex(accent, ledOn ? 0.18 : 0.05));
  bloom.addColorStop(1, rgbaFromHex(accent, 0));
  ctx.fillStyle = bloom;
  ctx.fillRect(lcdX, lcdY, lcdW, lcdH);
  if (lcdH >= 16) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.18)';
    for (let sy = lcdY + 2; sy < lcdY + lcdH; sy += 3) {
      ctx.fillRect(lcdX, sy, lcdW, 1);
    }
  }
  const insetShadow = ctx.createLinearGradient(lcdX, lcdY, lcdX, lcdY + Math.min(7, lcdH * 0.35));
  insetShadow.addColorStop(0, 'rgba(2, 6, 23, 0.52)');
  insetShadow.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = insetShadow;
  ctx.fillRect(lcdX, lcdY, lcdW, Math.min(7, lcdH * 0.35));
  ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
  ctx.beginPath();
  ctx.moveTo(lcdX, lcdY);
  ctx.lineTo(lcdX + lcdW * 0.62, lcdY);
  ctx.lineTo(lcdX + lcdW * 0.34, lcdY + lcdH);
  ctx.lineTo(lcdX, lcdY + lcdH);
  ctx.closePath();
  ctx.fill();

  const text = unit ? `${value} ${unit}` : String(value);
  const baseFont = clamp(lcdH * 0.52, 10, 17.5);
  const lcdFamily = '"JetBrains Mono", ui-monospace, monospace';
  ctx.font = `800 ${baseFont}px ${lcdFamily}`;
  const tw = measureRichText(ctx, text, baseFont, '800', lcdFamily).width;
  const fitFont = tw > lcdW - 10 ? Math.max(8.5, baseFont * ((lcdW - 10) / tw)) : baseFont;
  ctx.font = `800 ${fitFont}px ${lcdFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = rgbaFromHex(accent, 0.34, 'rgba(56, 189, 248, 0.34)');
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 0.8;
  ctx.fillStyle = mixHex(accent, [255, 255, 255], 0.22);
  drawRichCtxText(ctx, text, lcdX + lcdW * 0.5, lcdY + lcdH * 0.52, Math.max(16, lcdW - 8));
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.restore();

  if (jacks) {
    const jy = y + h - 6.8;
    drawBrassPin(ctx, x + w * 0.32, jy, 3.6, 'red');
    drawBrassPin(ctx, x + w * 0.68, jy, 3.6, 'black');
  } else if (sub) {
    ctx.font = `600 ${clamp(h * 0.145, 9.8, 10.6)}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.fillStyle = dark ? '#94a3b8' : '#475569';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawRichCtxText(ctx, sub, x + w * 0.5, y + h - footH * 0.5, Math.max(16, w - 12));
  }
  ctx.restore();
}

export function drawWoodBox(ctx, x, y, w, h, opts = {}) {
  if (!finite(x, y, w, h) || w <= 2 || h <= 2) return;
  const { tone = 'spruce', radius = 6, grains = 10, cleats = true, shadow = 4 } = opts;
  const tones = {
    spruce: ['#d6a468', '#be874b', '#9a6532', '#73471f'],
    walnut: ['#8b5a34', '#6f4525', '#543219', '#3b210f'],
    oak: ['#c8985f', '#ac7c46', '#8b5f31', '#694420']
  };
  const [c0, c1, c2, c3] = tones[tone] || tones.spruce;
  ctx.save();
  if (shadow > 0) {
    rrect(ctx, x + 1, y + shadow, w, h, radius);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.30)';
    ctx.fill();
  }
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, c0);
  g.addColorStop(0.28, c1);
  g.addColorStop(0.76, c2);
  g.addColorStop(1, c3);
  rrect(ctx, x, y, w, h, radius);
  ctx.fillStyle = g;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Top deck bevel lip
  ctx.fillStyle = 'rgba(255, 245, 224, 0.24)';
  ctx.fillRect(x, y, w, Math.max(2, Math.min(5, h * 0.12)));
  ctx.fillStyle = 'rgba(28, 12, 3, 0.22)';
  ctx.fillRect(x, y + h - Math.max(2, Math.min(5, h * 0.14)), w, Math.max(2, Math.min(5, h * 0.14)));

  // Deterministic subtle woodgrain fibers
  ctx.lineWidth = 1;
  for (let i = 1; i <= grains; i++) {
    const gy = y + (h * i) / (grains + 1);
    const amp = 1.1 + ((i * 7) % 3) * 0.7;
    const freq = 0.018 + ((i * 3) % 4) * 0.004;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(59, 28, 8, 0.16)' : 'rgba(254, 243, 199, 0.09)';
    ctx.beginPath();
    const steps = 14;
    for (let s = 0; s <= steps; s++) {
      const gx = x + (w * s) / steps;
      const off = Math.sin(gx * freq + i * 1.4) * amp;
      if (s === 0) ctx.moveTo(gx, gy + off);
      else ctx.lineTo(gx, gy + off);
    }
    ctx.stroke();
  }
  ctx.restore();

  rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, Math.max(0, radius - 0.5));
  ctx.strokeStyle = 'rgba(42, 20, 6, 0.58)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  if (cleats && w > 40 && h > 22) {
    const cs = 7;
    ctx.fillStyle = 'rgba(217, 119, 6, 0.65)';
    ctx.fillRect(x + 2, y + 2, cs, 2.5);
    ctx.fillRect(x + w - cs - 2, y + 2, cs, 2.5);
    ctx.fillRect(x + 2, y + h - 4.5, cs, 2.5);
    ctx.fillRect(x + w - cs - 2, y + h - 4.5, cs, 2.5);
  }
  ctx.restore();
}

export function drawOpticalRail(ctx, x1, x2, y, h = 16, dark = true, ticks = 30) {
  const left = Math.min(x1, x2);
  const w = Math.abs(x2 - x1);
  if (!finite(left, y, w, h) || w < 12) return;
  ctx.save();
  // Leveling feet
  const footW = clamp(w * 0.045, 10, 22);
  drawContactShadow(ctx, left + footW * 1.1, y + h + 5, footW * 1.0, 3.5, 0.30);
  drawContactShadow(ctx, left + w - footW * 1.1, y + h + 5, footW * 1.0, 3.5, 0.30);
  drawMetalRect(ctx, left + footW * 0.6, y + h - 1, footW, 6, { tone: 'dark', radius: 2, sheen: false });
  drawMetalRect(ctx, left + w - footW * 1.6, y + h - 1, footW, 6, { tone: 'dark', radius: 2, sheen: false });

  // Main extruded aluminum rail beam
  drawMetalRect(ctx, left, y, w, h, { tone: dark ? 'dark' : 'anodized', radius: 3, shadow: 3 });
  // Recessed extruded center T-slot channel
  ctx.fillStyle = 'rgba(2, 6, 23, 0.44)';
  ctx.fillRect(left + 4, y + h * 0.44, w - 8, Math.max(2, h * 0.19));
  ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
  ctx.fillRect(left + 4, y + h * 0.63, w - 8, 0.9);
  // Satin anodized upper track strip
  drawMetalRect(ctx, left + 2, y + 1, w - 4, Math.max(2.5, h * 0.24), {
    tone: 'steel',
    radius: 1.5,
    bevel: false
  });

  // Etched scale graduations
  const n = Math.max(6, Math.round(ticks));
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.56)';
  for (let i = 1; i < n; i++) {
    const tx = left + 8 + ((w - 16) * i) / n;
    const major = i % 5 === 0;
    ctx.lineWidth = major ? 1.1 : 0.7;
    ctx.beginPath();
    ctx.moveTo(tx, y + h * 0.42);
    ctx.lineTo(tx, y + h * (major ? 0.90 : 0.68));
    ctx.stroke();
  }
  // End bumper caps
  drawMetalRect(ctx, left - 2, y - 2, 6, h + 4, { tone: 'steel', dir: 'h', radius: 2 });
  drawMetalRect(ctx, left + w - 4, y - 2, 6, h + 4, { tone: 'steel', dir: 'h', radius: 2 });
  ctx.restore();
}

export function drawGlassSlab(ctx, x, y, w, h, opts = {}) {
  if (!finite(x, y, w, h) || w < 2 || h < 2) return;
  const { tint = '#38bdf8', radius = 4, dark = true, opacity = 1, streaks = true } = opts;
  ctx.save();
  // Subtle underside grounding cast
  rrect(ctx, x + 2, y + 3, w, h, radius);
  ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.26)' : 'rgba(15, 23, 42, 0.12)';
  ctx.fill();

  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, rgbaFromHex(tint, (dark ? 0.28 : 0.30) * opacity));
  g.addColorStop(0.38, rgbaFromHex(tint, (dark ? 0.13 : 0.16) * opacity));
  g.addColorStop(0.72, rgbaFromHex(tint, (dark ? 0.22 : 0.24) * opacity));
  g.addColorStop(1, rgbaFromHex(tint, (dark ? 0.34 : 0.36) * opacity));
  rrect(ctx, x, y, w, h, radius);
  ctx.fillStyle = g;
  ctx.fill();

  if (streaks && w > 12 && h > 16) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = `rgba(255, 255, 255, ${(dark ? 0.14 : 0.32) * opacity})`;
    const s1 = w * 0.14;
    ctx.beginPath();
    ctx.moveTo(x + s1, y);
    ctx.lineTo(x + s1 + Math.max(5, w * 0.14), y);
    ctx.lineTo(x + s1 - h * 0.18 + Math.max(5, w * 0.14), y + h);
    ctx.lineTo(x + s1 - h * 0.18, y + h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(255, 255, 255, ${(dark ? 0.08 : 0.20) * opacity})`;
    const s2 = w * 0.56;
    ctx.beginPath();
    ctx.moveTo(x + s2, y);
    ctx.lineTo(x + s2 + Math.max(3, w * 0.06), y);
    ctx.lineTo(x + s2 - h * 0.18 + Math.max(3, w * 0.06), y + h);
    ctx.lineTo(x + s2 - h * 0.18, y + h);
    ctx.closePath();
    ctx.fill();

    // Inner bright top & left refraction bevel
    ctx.strokeStyle = `rgba(224, 242, 254, ${(dark ? 0.48 : 0.78) * opacity})`;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(x + 1.5, y + h - 2);
    ctx.lineTo(x + 1.5, y + 1.5);
    ctx.lineTo(x + w - 2, y + 1.5);
    ctx.stroke();
    // Secondary bottom-right Fresnel tinted bounce edge
    ctx.strokeStyle = rgbaFromHex(tint, (dark ? 0.46 : 0.42) * opacity);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 3, y + h - 1.6);
    ctx.lineTo(x + w - 1.6, y + h - 1.6);
    ctx.lineTo(x + w - 1.6, y + 3);
    ctx.stroke();
    ctx.restore();
  }

  rrect(ctx, x, y, w, h, radius);
  ctx.strokeStyle = rgbaFromHex(tint, dark ? 0.78 : 0.85);
  ctx.lineWidth = 1.65;
  ctx.stroke();
  ctx.restore();
}

export function drawPill(ctx, x, y, text, color, dark, opts = {}) {
  const { fontSize = 11.2, padX = 11, height = 24, mono = false, align = 'center', dot = false, maxWidth = Infinity } = opts;
  if (!finite(x, y)) return { x: 0, y: 0, w: 0, h: 0 };
  ctx.save();
  const tf = typeof ctx.getTransform === 'function' ? ctx.getTransform() : null;
  const dprX = tf && Math.hypot(tf.a, tf.b) > 0.01 ? Math.hypot(tf.a, tf.b) : 1;
  const dprY = tf && Math.hypot(tf.c, tf.d) > 0.01 ? Math.hypot(tf.c, tf.d) : 1;
  const canvasW = ctx.canvas && ctx.canvas.width > 0 ? ctx.canvas.width / dprX : 0;
  const canvasH = ctx.canvas && ctx.canvas.height > 0 ? ctx.canvas.height / dprY : 0;
  const compactViewport = canvasH > 0 && canvasH < 430;
  const effHeight = compactViewport ? Math.min(height, 19) : height;
  const effPadX = compactViewport ? Math.min(padX, 8) : padX;
  const effMaxW = Number.isFinite(maxWidth)
    ? (canvasW > 0 ? Math.min(maxWidth, Math.max(80, canvasW - 12)) : maxWidth)
    : (canvasW > 0 ? Math.max(80, canvasW - 12) : Infinity);
  const pillFamily = mono ? '"JetBrains Mono", ui-monospace, monospace' : '"Outfit", system-ui, sans-serif';
  let fs = compactViewport ? Math.min(fontSize, 8.8) : fontSize;
  const dotPad = dot ? (compactViewport ? 8 : 10) : 0;
  let tw = measureRichText(ctx, text, fs, '700', pillFamily).width;
  if (Number.isFinite(effMaxW) && effMaxW > 40 && tw + effPadX * 2 + dotPad > effMaxW) {
    const ratio = Math.max(0.62, (effMaxW - effPadX * 2 - dotPad) / Math.max(1, tw));
    fs = Math.max(7.0, fs * ratio);
    tw = measureRichText(ctx, text, fs, '700', pillFamily).width;
  }
  ctx.font = `700 ${fs}px ${pillFamily}`;
  const w = Number.isFinite(effMaxW) ? Math.min(effMaxW, tw + effPadX * 2 + dotPad) : (tw + effPadX * 2 + dotPad);
  let left = align === 'left' ? x : align === 'right' ? x - w : x - w * 0.5;
  let top = y - effHeight * 0.5;
  if (canvasW > 0 && (!tf || (Math.abs(tf.e) < 0.5 && Math.abs(tf.b) < 0.01))) {
    left = clamp(left, 6, Math.max(6, canvasW - w - 6));
  }
  if (canvasH > 0 && (!tf || (Math.abs(tf.f) < 0.5 && Math.abs(tf.c) < 0.01))) {
    top = clamp(top, 3, Math.max(3, canvasH - effHeight - 2));
  }
  const cy = top + effHeight * 0.5;
  const rad = effHeight * 0.5;

  // Soft elevation shadow
  rrect(ctx, left, top + 2, w, effHeight, rad);
  ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.42)' : 'rgba(15, 23, 42, 0.13)';
  ctx.fill();

  const bg = ctx.createLinearGradient(left, top, left, top + effHeight);
  if (dark) {
    bg.addColorStop(0, 'rgba(30, 41, 59, 0.94)');
    bg.addColorStop(1, 'rgba(15, 23, 42, 0.94)');
  } else {
    bg.addColorStop(0, 'rgba(255, 255, 255, 0.97)');
    bg.addColorStop(1, 'rgba(241, 245, 249, 0.96)');
  }
  rrect(ctx, left, top, w, effHeight, rad);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = dark ? rgbaFromHex(color, 0.86, color) : color;
  ctx.lineWidth = 1.45;
  ctx.stroke();

  // Delicate upper inner highlight
  ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(left + rad * 0.85, top + 1.3);
  ctx.lineTo(left + w - rad * 0.85, top + 1.3);
  ctx.stroke();

  if (dot) {
    drawStatusLED(ctx, left + effPadX + 2, cy, 2.8, color, true, dark);
  }

  ctx.fillStyle = toneColor(color, dark);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawRichCtxText(ctx, text, left + w * 0.5 + dotPad * 0.45, cy + 0.5, Math.max(24, w - effPadX * 2 - dotPad));
  ctx.restore();
  return { x: left, y: top, w, h: effHeight };
}

/** Draws a top or bottom HUD banner pill strictly inside lab.insets and registers it as an obstacle */
export function drawStagePill(lab, edge, text, color, dark, opts = {}) {
  if (!lab || !lab.ctx) return null;
  const ins = lab.insets || { top: 0, right: 0, bottom: 0, left: 0 };
  const h = opts.height ?? 21;
  const leftBound = ins.left + 10;
  const rightBound = Math.max(leftBound + 120, lab.width - ins.right - 10);
  const cx = (leftBound + rightBound) * 0.5;
  const maxWidth = rightBound - leftBound;
  const y = edge === 'bottom'
    ? Math.min(lab.height - h * 0.5 - 4, lab.height - ins.bottom - h * 0.5 - 4)
    : Math.max(h * 0.5 + 4, ins.top + h * 0.5 + 4);
  const rect = drawPill(lab.ctx, cx, y, text, color, dark, { ...opts, align: 'center', maxWidth });
  if (rect && rect.w > 0) lab.addObstacle?.(rect.x, rect.y, rect.w, rect.h);
  return rect;
}

export function drawCard(ctx, x, y, w, h, dark, opts = {}) {
  if (!finite(x, y, w, h) || w <= 0 || h <= 0) return;
  const { radius = 10, border = null, fill = null, title = null, accent = null } = opts;
  ctx.save();
  // Elevation shadow
  rrect(ctx, x, y + 3, w, h, radius);
  ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.40)' : 'rgba(15, 23, 42, 0.11)';
  ctx.fill();

  rrect(ctx, x, y, w, h, radius);
  if (fill) {
    ctx.fillStyle = fill;
  } else {
    const bg = ctx.createLinearGradient(x, y, x, y + h);
    if (dark) {
      bg.addColorStop(0, 'rgba(22, 33, 54, 0.88)');
      bg.addColorStop(1, 'rgba(11, 18, 34, 0.88)');
    } else {
      bg.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
      bg.addColorStop(1, 'rgba(241, 245, 249, 0.92)');
    }
    ctx.fillStyle = bg;
  }
  ctx.fill();

  // Top hairline specular edge
  if (w > radius * 2.2) {
    ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(255, 255, 255, 0.90)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + radius, y + 1.1);
    ctx.lineTo(x + w - radius, y + 1.1);
    ctx.stroke();
  }

  if (accent && h > 16) {
    ctx.save();
    rrect(ctx, x, y, w, h, radius);
    ctx.clip();
    const washH = Math.min(28, h * 0.34);
    const wash = ctx.createLinearGradient(x, y, x, y + washH);
    wash.addColorStop(0, rgbaFromHex(accent, dark ? 0.16 : 0.11));
    wash.addColorStop(1, rgbaFromHex(accent, 0));
    ctx.fillStyle = wash;
    ctx.fillRect(x, y, w, washH);
    ctx.fillStyle = accent;
    ctx.fillRect(x, y, w, 2.8);
    ctx.restore();
  }

  if (title && h > 24) {
    ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = accent ? toneColor(accent, dark) : (dark ? '#cbd5e1' : '#334155');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    drawRichCtxText(ctx, title, x + 11, y + (accent ? 7.5 : 7), Math.max(16, w - 22));
  }

  rrect(ctx, x, y, w, h, radius);
  ctx.strokeStyle = border || (dark ? 'rgba(148, 163, 184, 0.30)' : 'rgba(15, 23, 42, 0.18)');
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.restore();
}

/** Framed matte studio drafting/apparatus board with ambient dome highlight, micro-grid & brass corner bolts */
export function drawStudioBoard(ctx, x, y, w, h, dark, opts = {}) {
  if (!finite(x, y, w, h) || w < 24 || h < 24) return;
  const {
    radius = 12,
    accent = '#38bdf8',
    gridStep = 24,
    bolts = true,
    topTint = null,
    botTint = null,
    bezel = 4
  } = opts;
  ctx.save();
  // Grounded soft double elevation shadow
  rrect(ctx, x - 1, y + 6, w + 2, h + 1, radius + 2);
  ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.42)' : 'rgba(15, 23, 42, 0.12)';
  ctx.fill();
  rrect(ctx, x, y + 3, w, h, radius);
  ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.36)' : 'rgba(15, 23, 42, 0.08)';
  ctx.fill();
  // Outer machined bezel
  drawMetalRect(ctx, x, y, w, h, { tone: dark ? 'anodized' : 'aluminum', radius, bevel: true, sheen: true, rivets: false });
  // Inner studio deck surface
  const ix = x + bezel, iy = y + bezel, iw = Math.max(8, w - bezel * 2), ih = Math.max(8, h - bezel * 2);
  const ir = Math.max(3, radius - bezel * 0.6);
  ctx.save();
  rrect(ctx, ix, iy, iw, ih, ir);
  const bg = ctx.createLinearGradient(ix, iy, ix, iy + ih);
  bg.addColorStop(0, topTint || (dark ? '#0f1b2e' : '#f8fbff'));
  bg.addColorStop(1, botTint || (dark ? '#09111f' : '#e8eff8'));
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.clip();
  // Soft overhead studio key-light bloom
  const dome = ctx.createRadialGradient(
    ix + iw * 0.48, iy + ih * 0.16, 8,
    ix + iw * 0.48, iy + ih * 0.34, Math.max(iw, ih) * 0.72
  );
  dome.addColorStop(0, rgbaFromHex(accent, dark ? 0.13 : 0.09));
  dome.addColorStop(0.55, dark ? 'rgba(148, 163, 184, 0.03)' : 'rgba(255, 255, 255, 0.25)');
  dome.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = dome;
  ctx.fillRect(ix, iy, iw, ih);
  // Blueprint / engineering micro-grid
  if (gridStep >= 10) {
    ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.065)' : 'rgba(30, 58, 95, 0.065)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    for (let gx = ix + gridStep; gx < ix + iw; gx += gridStep) {
      ctx.moveTo(gx, iy);
      ctx.lineTo(gx, iy + ih);
    }
    for (let gy = iy + gridStep; gy < iy + ih; gy += gridStep) {
      ctx.moveTo(ix, gy);
      ctx.lineTo(ix + iw, gy);
    }
    ctx.stroke();
    const maj = gridStep * 4;
    ctx.strokeStyle = rgbaFromHex(accent, dark ? 0.11 : 0.12);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let gx = ix + maj; gx < ix + iw; gx += maj) {
      ctx.moveTo(gx, iy);
      ctx.lineTo(gx, iy + ih);
    }
    for (let gy = iy + maj; gy < iy + ih; gy += maj) {
      ctx.moveTo(ix, gy);
      ctx.lineTo(ix + iw, gy);
    }
    ctx.stroke();
  }
  ctx.restore();
  // Inner crisp recessed border
  rrect(ctx, ix, iy, iw, ih, ir);
  ctx.strokeStyle = dark ? 'rgba(56, 189, 248, 0.22)' : 'rgba(30, 41, 59, 0.20)';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (bolts && w >= 64 && h >= 48) {
    const bi = bezel + 7;
    drawBrassPin(ctx, x + bi, y + bi, 3.0, 'brass');
    drawBrassPin(ctx, x + w - bi, y + bi, 3.0, 'brass');
    drawBrassPin(ctx, x + bi, y + h - bi, 3.0, 'brass');
    drawBrassPin(ctx, x + w - bi, y + h - bi, 3.0, 'brass');
  }
  ctx.restore();
}

export function drawWirePath(lab, pts, color = null, width = 2.8) {
  if (!Array.isArray(pts) || pts.length < 2) return;
  const ctx = lab.ctx;
  const dark = lab.isDark;
  const screenPts = pts.map(([wx, wy]) => lab.toScreen(wx, wy)).filter((p) => finite(p.x, p.y));
  if (screenPts.length < 2) return;
  const main = color || (dark ? '#cbd5e1' : '#334155');

  const trace = (oy = 0) => {
    ctx.beginPath();
    for (let i = 0; i < screenPts.length; i++) {
      const p = screenPts[i];
      if (i === 0) ctx.moveTo(p.x, p.y + oy);
      else ctx.lineTo(p.x, p.y + oy);
    }
  };

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Lift shadow
  trace(1.8);
  ctx.strokeStyle = dark ? 'rgba(2, 6, 23, 0.45)' : 'rgba(15, 23, 42, 0.18)';
  ctx.lineWidth = width + 1.8;
  ctx.stroke();

  // Outer insulation outline
  trace(0);
  ctx.strokeStyle = dark ? 'rgba(2, 6, 23, 0.72)' : 'rgba(15, 23, 42, 0.42)';
  ctx.lineWidth = width + 1.3;
  ctx.stroke();

  // Main jacket
  trace(0);
  ctx.strokeStyle = main;
  ctx.lineWidth = width;
  ctx.stroke();

  // Inner specular glint
  trace(-0.4);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = Math.max(0.75, width * 0.28);
  ctx.stroke();
  ctx.restore();
}

const RES_BAND_PALETTE = [
  '#1e293b', '#7c2d12', '#dc2626', '#ea580c', '#eab308',
  '#16a34a', '#2563eb', '#7c3aed', '#64748b', '#f8fafc'
];

function resistorBandColors(ohmVal) {
  if (!Number.isFinite(ohmVal) || ohmVal <= 0) {
    return ['#7c2d12', '#1e293b', '#dc2626', '#d97706'];
  }
  if (ohmVal < 10) {
    const tenths = Math.max(1, Math.round(ohmVal * 10));
    const d1 = Math.floor(tenths / 10);
    const d2 = tenths % 10;
    return [RES_BAND_PALETTE[d1 % 10], RES_BAND_PALETTE[d2 % 10], '#d97706', '#d97706'];
  }
  const rInt = Math.max(10, Math.round(ohmVal));
  const str = String(rInt);
  const d1 = Number(str[0]) || 1;
  const d2 = Number(str[1]) || 0;
  const mult = Math.max(0, str.length - 2);
  return [RES_BAND_PALETTE[d1 % 10], RES_BAND_PALETTE[d2 % 10], RES_BAND_PALETTE[mult % 10], '#d97706'];
}

export function drawResistorSymbol(lab, x1, y1, x2, y2, label, opts = {}) {
  const { color = PALETTE.amber, ampPx = 7.8, labelSide = 1, tempFrac = 0, ohmVal = null, variable = false } = opts;
  const ctx = lab.ctx;
  const dark = lab.isDark;
  const p1 = lab.toScreen(x1, y1);
  const p2 = lab.toScreen(x2, y2);
  if (!finite(p1.x, p1.y, p2.x, p2.y)) return;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 6) return;
  const ang = Math.atan2(dy, dx);
  const bodyLen = Math.min(len * 0.68, 76);
  const bodyH = clamp((ampPx + 2.6) * 2, 16, 25);
  const lead = (len - bodyLen) * 0.5;
  const capW = Math.min(12, bodyLen * 0.20);
  const bands = resistorBandColors(ohmVal);

  ctx.save();
  ctx.translate(p1.x, p1.y);
  ctx.rotate(ang);

  // Warm infrared Joule heat glow halo
  if (tempFrac > 0.04) {
    const t = clamp(tempFrac, 0, 1);
    const hg = ctx.createRadialGradient(len * 0.5, 0, bodyH * 0.2, len * 0.5, 0, bodyLen * 0.78);
    hg.addColorStop(0, `rgba(249, 115, 22, ${0.52 * t})`);
    hg.addColorStop(0.55, `rgba(239, 68, 68, ${0.22 * t})`);
    hg.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(len * 0.5, 0, bodyLen * 0.78, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tinned metallic axial lead wires with shadow and specular sheen
  ctx.lineCap = 'round';
  ctx.strokeStyle = dark ? 'rgba(2, 6, 23, 0.45)' : 'rgba(15, 23, 42, 0.18)';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(0, 1.4);
  ctx.lineTo(lead + 2, 1.4);
  ctx.moveTo(lead + bodyLen - 2, 1.4);
  ctx.lineTo(len, 1.4);
  ctx.stroke();

  ctx.strokeStyle = dark ? '#cbd5e1' : '#64748b';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(lead + 2, 0);
  ctx.moveTo(lead + bodyLen - 2, 0);
  ctx.lineTo(len, 0);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(1, -0.6);
  ctx.lineTo(lead + 1, -0.6);
  ctx.moveTo(lead + bodyLen - 1, -0.6);
  ctx.lineTo(len - 1, -0.6);
  ctx.stroke();

  // Underside contact shadow for ceramic dog-bone body
  ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.48)' : 'rgba(15, 23, 42, 0.22)';
  rrect(ctx, lead, -bodyH * 0.5 + 2.6, capW, bodyH, 5);
  ctx.fill();
  rrect(ctx, lead + bodyLen - capW, -bodyH * 0.5 + 2.6, capW, bodyH, 5);
  ctx.fill();
  rrect(ctx, lead + capW * 0.7, -bodyH * 0.41 + 2.6, bodyLen - capW * 1.4, bodyH * 0.82, 3);
  ctx.fill();

  // Authentic tan/beige ceramic axial resistor body (warms toward orange-red under Joule heating)
  const cerGrad = ctx.createLinearGradient(0, -bodyH * 0.5, 0, bodyH * 0.5);
  const hot = tempFrac > 0.4;
  cerGrad.addColorStop(0, hot ? '#fed7aa' : '#fef3c7');
  cerGrad.addColorStop(0.28, hot ? '#fdba74' : '#e7d5b5');
  cerGrad.addColorStop(0.75, hot ? '#c2410c' : '#b89f78');
  cerGrad.addColorStop(1, '#785a32');

  // Dog-bone silhouette: narrower central barrel + bulged ceramic end-caps
  const barrelX = lead + capW * 0.72;
  const barrelW = Math.max(8, bodyLen - capW * 1.44);
  const barrelH = bodyH * 0.82;
  ctx.fillStyle = cerGrad;
  rrect(ctx, barrelX, -barrelH * 0.5, barrelW, barrelH, 3);
  ctx.fill();
  rrect(ctx, lead, -bodyH * 0.5, capW, bodyH, 5);
  ctx.fill();
  rrect(ctx, lead + bodyLen - capW, -bodyH * 0.5, capW, bodyH, 5);
  ctx.fill();

  // 4 IEC color-code bands across the ceramic barrel
  const bandW = Math.max(3.0, barrelW * 0.115);
  const bandPositions = [0.14, 0.34, 0.54, 0.78];
  ctx.save();
  rrect(ctx, barrelX, -barrelH * 0.5, barrelW, barrelH, 3);
  ctx.clip();
  for (let bi = 0; bi < 4; bi++) {
    const bx = barrelX + barrelW * bandPositions[bi];
    ctx.fillStyle = bands[bi];
    ctx.fillRect(bx, -barrelH * 0.5, bandW, barrelH);
  }
  // Cylindrical glossy highlight along upper ridge
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.fillRect(barrelX, -barrelH * 0.38, barrelW, barrelH * 0.22);
  ctx.restore();

  // Specular highlights on bulged end-caps
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  rrect(ctx, lead + 1.5, -bodyH * 0.38, capW - 3, bodyH * 0.22, 2);
  ctx.fill();
  rrect(ctx, lead + bodyLen - capW + 1.5, -bodyH * 0.38, capW - 3, bodyH * 0.22, 2);
  ctx.fill();

  // Crisp ceramic contour strokes
  ctx.strokeStyle = dark ? 'rgba(15, 23, 42, 0.82)' : 'rgba(120, 90, 50, 0.72)';
  ctx.lineWidth = 1.25;
  rrect(ctx, barrelX, -barrelH * 0.5, barrelW, barrelH, 3);
  ctx.stroke();
  rrect(ctx, lead, -bodyH * 0.5, capW, bodyH, 5);
  ctx.stroke();
  rrect(ctx, lead + bodyLen - capW, -bodyH * 0.5, capW, bodyH, 5);
  ctx.stroke();

  // Optional diagonal rheostat / variable-resistor arrow
  if (variable) {
    const ax1 = len * 0.5 - bodyLen * 0.36;
    const ay1 = bodyH * 0.78;
    const ax2 = len * 0.5 + bodyLen * 0.36;
    const ay2 = -bodyH * 0.78;
    const aAng = Math.atan2(ay2 - ay1, ax2 - ax1);
    ctx.strokeStyle = dark ? '#34d399' : '#047857';
    ctx.fillStyle = dark ? '#34d399' : '#047857';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(ax1, ay1);
    ctx.lineTo(ax2, ay2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ax2, ay2);
    ctx.lineTo(ax2 - Math.cos(aAng - 0.45) * 7, ay2 - Math.sin(aAng - 0.45) * 7);
    ctx.lineTo(ax2 - Math.cos(aAng + 0.45) * 7, ay2 - Math.sin(aAng + 0.45) * 7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  if (label) {
    const mx = (p1.x + p2.x) * 0.5;
    const my = (p1.y + p2.y) * 0.5;
    const nx = (-dy / len) * (ampPx + 18.5) * labelSide;
    const ny = (dx / len) * (ampPx + 18.5) * labelSide;
    const lx = mx + nx;
    const ly = my + ny;
    ctx.save();
    const resFamily = '"JetBrains Mono", ui-monospace, monospace';
    ctx.font = `700 10.2px ${resFamily}`;
    const tw = measureRichText(ctx, label, 10.2, '700', resFamily).width;
    const pw = tw + 10;
    const ph = 16.5;
    rrect(ctx, lx - pw * 0.5, ly - ph * 0.5, pw, ph, 5);
    ctx.fillStyle = dark ? 'rgba(11, 18, 34, 0.84)' : 'rgba(255, 255, 255, 0.90)';
    ctx.fill();
    ctx.strokeStyle = rgbaFromHex(color, dark ? 0.48 : 0.42, 'rgba(148,163,184,0.35)');
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = dark ? '#f1f5f9' : '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawRichCtxText(ctx, label, lx, ly + 0.5);
    ctx.restore();
  }
}

export function drawDimBracket(ctx, x1, y1, x2, y2, text, color, dark, offsetPx = 0) {
  if (!finite(x1, y1, x2, y2)) return;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const ax = x1 + px * offsetPx;
  const ay = y1 + py * offsetPx;
  const bx = x2 + px * offsetPx;
  const by = y2 + py * offsetPx;
  const tx = px * 5;
  const ty = py * 5;
  const strokeCol = toneColor(color, dark);

  ctx.save();
  // Subtle witness extension guides
  if (Math.abs(offsetPx) > 6) {
    const gap = Math.sign(offsetPx) * 3;
    ctx.save();
    ctx.setLineDash([2.5, 2.5]);
    ctx.strokeStyle = rgbaFromHex(color, dark ? 0.36 : 0.42, strokeCol);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1 + px * gap, y1 + py * gap);
    ctx.lineTo(ax, ay);
    ctx.moveTo(x2 + px * gap, y2 + py * gap);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.moveTo(ax - tx, ay - ty);
  ctx.lineTo(ax + tx, ay + ty);
  ctx.moveTo(bx - tx, by - ty);
  ctx.lineTo(bx + tx, by + ty);
  ctx.stroke();

  if (len > 20) {
    const ah = 4.6;
    const aw = 2.4;
    ctx.fillStyle = strokeCol;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + ux * ah + px * aw, ay + uy * ah + py * aw);
    ctx.lineTo(ax + ux * ah - px * aw, ay + uy * ah - py * aw);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - ux * ah + px * aw, by - uy * ah + py * aw);
    ctx.lineTo(bx - ux * ah - px * aw, by - uy * ah - py * aw);
    ctx.closePath();
    ctx.fill();
  }

  if (text) {
    let mx = (ax + bx) * 0.5 + px * 13 * (offsetPx < 0 ? -1 : 1);
    let my = (ay + by) * 0.5 + py * 13 * (offsetPx < 0 ? -1 : 1);
    const dimFamily = '"JetBrains Mono", ui-monospace, monospace';
    ctx.font = `700 10.2px ${dimFamily}`;
    const tw = measureRichText(ctx, text, 10.2, '700', dimFamily).width;
    const pw = tw + 8;
    const ph = 15.5;
    const tf = typeof ctx.getTransform === 'function' ? ctx.getTransform() : null;
    const dprX = tf && Math.hypot(tf.a, tf.b) > 0.01 ? Math.hypot(tf.a, tf.b) : 1;
    const dprY = tf && Math.hypot(tf.c, tf.d) > 0.01 ? Math.hypot(tf.c, tf.d) : 1;
    const canvasW = ctx.canvas && ctx.canvas.width > 0 ? ctx.canvas.width / dprX : 0;
    const canvasH = ctx.canvas && ctx.canvas.height > 0 ? ctx.canvas.height / dprY : 0;
    if (canvasW > 0 && (!tf || (Math.abs(tf.e) < 0.5 && Math.abs(tf.b) < 0.01))) {
      mx = clamp(mx, pw * 0.5 + 4, Math.max(pw * 0.5 + 4, canvasW - pw * 0.5 - 4));
    }
    if (canvasH > 0 && (!tf || (Math.abs(tf.f) < 0.5 && Math.abs(tf.c) < 0.01))) {
      my = clamp(my, ph * 0.5 + 4, Math.max(ph * 0.5 + 4, canvasH - ph * 0.5 - 4));
    }
    rrect(ctx, mx - pw * 0.5, my - ph * 0.5, pw, ph, 4);
    ctx.fillStyle = dark ? 'rgba(11, 18, 34, 0.84)' : 'rgba(255, 255, 255, 0.90)';
    ctx.fill();
    ctx.strokeStyle = rgbaFromHex(color, 0.42, strokeCol);
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.fillStyle = strokeCol;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawRichCtxText(ctx, text, mx, my + 0.5);
  }
  ctx.restore();
}

export function drawArrowPx(ctx, x1, y1, x2, y2, color, width = 2.2, head = 7, opts = {}) {
  if (!finite(x1, y1, x2, y2)) return;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ang = Math.atan2(dy, dx);
  const sx = x2 - Math.cos(ang) * (head * 0.68);
  const sy = y2 - Math.sin(ang) * (head * 0.68);

  ctx.save();
  ctx.lineCap = 'round';
  if (opts.outline !== false && width >= 2) {
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.28)';
    ctx.lineWidth = width + 1.8;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(sx, sy);
    ctx.stroke();
  }
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(sx, sy);
  ctx.stroke();

  if (width >= 2.6) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
    ctx.lineWidth = Math.max(0.7, width * 0.24);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(sx, sy);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(ang - 0.42) * head, y2 - Math.sin(ang - 0.42) * head);
  ctx.lineTo(x2 - Math.cos(ang) * (head * 0.72), y2 - Math.sin(ang) * (head * 0.72));
  ctx.lineTo(x2 - Math.cos(ang + 0.42) * head, y2 - Math.sin(ang + 0.42) * head);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function sampleBounds(fn, xMin, xMax, includeY = [], steps = 60) {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= steps; i++) {
    const x = xMin + ((xMax - xMin) * i) / steps;
    const y = fn(x);
    if (Number.isFinite(y)) {
      if (y < lo) lo = y;
      if (y > hi) hi = y;
    }
  }
  for (const y of includeY) {
    if (Number.isFinite(y)) {
      if (y < lo) lo = y;
      if (y > hi) hi = y;
    }
  }
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return { yMin: 0, yMax: 1 };
  const span = Math.max(1e-4, hi - lo);
  const pad = span * 0.14;
  return { yMin: lo - pad, yMax: hi + pad };
}

export function safeFrac(val, min, max) {
  return clamp((val - min) / Math.max(1e-9, max - min), 0, 1);
}
