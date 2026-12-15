// High-craft HiDPI 2D studio materials and apparatus for the Serbest Lab workbenches.
// Visual language mirrors LabCanvas2D (src/core/canvas2d.js) and adapts seamlessly to active studio themes.

import { getStudioTheme } from './design_tokens.js';
import { drawRichText, measureRichText } from './canvas2d.js';

const UNIT = Math.PI * 2;
const FONT_SANS = '"Outfit", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
const DARK_SURFACES = new Set(['optics', 'waves', 'quantum']);

export function isDarkBenchSurface(surface) {
  return DARK_SURFACES.has(surface);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function shadeColor(hex, percent) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return hex;
  let clean = hex.slice(1);
  if (clean.length === 3) clean = clean.split('').map(c => c + c).join('');
  if (clean.length < 6) return hex;
  const num = parseInt(clean.slice(0, 6), 16);
  const amt = Math.round(2.55 * percent);
  const r = clamp((num >> 16) + amt, 0, 255);
  const g = clamp(((num >> 8) & 0xff) + amt, 0, 255);
  const b = clamp((num & 0xff) + amt, 0, 255);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function withAlpha(color, alpha = 1) {
  const a = clamp(Number(alpha) || 0, 0, 1);
  if (!color || typeof color !== 'string') return `rgba(14, 165, 233, ${a.toFixed(3)})`;
  const c = color.trim();
  if (c.startsWith('#')) {
    let hex = c.slice(1);
    if (hex.length === 3 || hex.length === 4) hex = hex.slice(0, 3).split('').map(ch => ch + ch).join('');
    if (hex.length >= 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
    }
  }
  const rgb = c.match(/^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)/i);
  if (rgb) return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${a.toFixed(3)})`;
  const hsl = c.match(/^hsla?\(\s*([\d.]+(?:deg|rad|turn)?)\s*[,\s]\s*([\d.]+%)\s*[,\s]\s*([\d.]+%)/i);
  if (hsl) return `hsla(${hsl[1]}, ${hsl[2]}, ${hsl[3]}, ${a.toFixed(3)})`;
  return c;
}

function luminance(color) {
  if (!color || typeof color !== 'string') return 0.5;
  let r = 255, g = 255, b = 255;
  if (color.startsWith('#')) {
    let hex = color.slice(1);
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    if (hex.length >= 6) {
      r = parseInt(hex.slice(0, 2), 16) || 0;
      g = parseInt(hex.slice(2, 4), 16) || 0;
      b = parseInt(hex.slice(4, 6), 16) || 0;
    }
  } else if (color.startsWith('rgb')) {
    const m = color.match(/[\d.]+/g);
    if (m && m.length >= 3) { r = +m[0]; g = +m[1]; b = +m[2]; }
  }
  const lin = ch => {
    const s = ch / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastSafeInk(color, bgHex, isDark) {
  if (!color || !color.startsWith('#')) return isDark ? '#f1f5f9' : '#0f172a';
  const bgLum = luminance(bgHex);
  const ratio = ink => {
    const l = luminance(ink);
    return (Math.max(l, bgLum) + 0.05) / (Math.min(l, bgLum) + 0.05);
  };
  let candidate = color;
  const dir = isDark ? 1 : -1;
  for (let i = 1; i <= 8 && ratio(candidate) < 4.8; i++) {
    candidate = shadeColor(color, dir * i * 8);
  }
  return ratio(candidate) >= 4.2 ? candidate : (isDark ? '#f8fafc' : '#0f172a');
}

function linear(ctx, x0, y0, x1, y1, stops) {
  const ramp = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [pos, col] of stops) ramp.addColorStop(pos, col);
  return ramp;
}

function plate(ctx, x, y, width, height, radius, fill, edge, lineWidth = 1) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, width, height, radius);
  } else {
    const r = Array.isArray(radius) ? radius[0] : radius;
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }
  if (fill && fill !== 'transparent') {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function disk(ctx, x, y, radius, color, edge = null, lineWidth = 1) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, UNIT);
  if (color && color !== 'transparent') {
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function stroke(ctx, color, width, points, close = false) {
  if (!points.length) return;
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  if (close) ctx.closePath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function shape(ctx, points, fill, edge, lineWidth = 1) {
  ctx.beginPath();
  points.forEach(([x, y], index) => ctx[index ? 'lineTo' : 'moveTo'](x, y));
  ctx.closePath();
  if (fill && fill !== 'transparent') {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function print(ctx, text, x, y, color, size = 10, align = 'center', font = FONT_SANS, weight = 650) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function screw(ctx, x, y, radius = 3.2, lightSurface = false) {
  disk(ctx, x, y + 0.65, radius, lightSurface ? 'rgba(15, 23, 42, 0.20)' : 'rgba(2, 6, 23, 0.55)');
  const sg = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.35, 0.1, x, y, radius);
  sg.addColorStop(0, lightSurface ? '#f8fafc' : '#e2e8f0');
  sg.addColorStop(0.55, lightSurface ? '#94a3b8' : '#64748b');
  sg.addColorStop(1, lightSurface ? '#475569' : '#1e293b');
  disk(ctx, x, y, radius - 0.15, sg, lightSurface ? '#64748b' : '#0f172a', 0.65);
  const sl = radius * 0.56;
  stroke(ctx, lightSurface ? 'rgba(30, 41, 59, 0.55)' : 'rgba(15, 23, 42, 0.80)', Math.max(0.7, radius * 0.24), [
    [x - sl * 0.72, y + sl * 0.68],
    [x + sl * 0.72, y - sl * 0.68],
  ]);
}

// Lazy PBR texture loader matching LabCanvas2D (guarded for Node tests and file:// PNG export safety)
const textures = { oak: undefined, steel: undefined };
const patternCache = new WeakMap();

function loadAssetImage(relativePath) {
  if (typeof Image === 'undefined' || typeof document === 'undefined' || document.location?.protocol === 'file:') {
    return null;
  }
  const img = new Image();
  img.src = new URL(relativePath, document.baseURI).href;
  return img;
}

function isUsableImage(img) {
  return Boolean(img?.complete && img.naturalWidth > 0);
}

function getTexturePattern(ctx, kind) {
  if (textures[kind] === undefined) {
    textures[kind] = loadAssetImage(kind === 'oak' ? 'assets/bench_oak.jpg' : 'assets/brushed_steel.jpg');
  }
  const img = textures[kind];
  if (!isUsableImage(img) || typeof ctx.createPattern !== 'function') return null;
  let entry = patternCache.get(ctx);
  if (!entry) {
    entry = {};
    patternCache.set(ctx, entry);
  }
  if (!entry[kind]) entry[kind] = ctx.createPattern(img, 'repeat');
  return entry[kind];
}

export function getSandbox2DPalette() {
  const themeName = globalThis.document?.documentElement?.dataset?.theme || 'okul-lab';
  const sbMode = globalThis.document?.getElementById?.('sandboxLabModal')?.dataset?.sbAppearance;
  const t = getStudioTheme(themeName);
  const isProjector = themeName === 'projector' && !sbMode;
  const light = sbMode ? sbMode === 'light' : Boolean(t.light);
  return {
    themeName: sbMode === 'dark' ? 'midnight' : sbMode === 'light' ? 'okul-lab' : themeName,
    light,
    accent: light ? '#e25420' : '#f0622d',
    bg: light ? '#eaedf1' : '#13161b',
    bgGrad: light ? '#dfe3e8' : '#1a1e25',
    surface: light ? '#f5f6f8' : '#191d24',
    surfaceAlt: light ? '#e7eaee' : '#21262f',
    border: light ? 'rgba(17, 20, 24, 0.12)' : 'rgba(255, 255, 255, 0.09)',
    borderStrong: light ? 'rgba(17, 20, 24, 0.22)' : 'rgba(255, 255, 255, 0.16)',
    gridMinor: isProjector
      ? 'rgba(15, 23, 42, 0.08)'
      : light
        ? 'rgba(24, 29, 36, 0.055)'
        : 'rgba(255, 255, 255, 0.048)',
    gridMajor: isProjector
      ? 'rgba(15, 23, 42, 0.18)'
      : light
        ? 'rgba(24, 29, 36, 0.115)'
        : 'rgba(255, 255, 255, 0.105)',
    gridDot: light ? 'rgba(24, 29, 36, 0.18)' : 'rgba(255, 255, 255, 0.18)',
    text: light ? '#121417' : '#f1f3f5',
    textMuted: light ? '#4b535e' : '#a9b1bc',
    pillBg: light ? '#f7f8fa' : '#14171c',
    pillBorder: light ? 'rgba(17, 20, 24, 0.22)' : 'rgba(255, 255, 255, 0.18)',
    pillText: light ? '#121417' : '#f1f3f5',
    selection: light ? '#e25420' : '#ff7b47',
    selectionGlow: light ? 'rgba(226, 84, 32, 0.22)' : 'rgba(240, 98, 45, 0.28)',
    groundFill: isProjector ? '#e2e8f0' : light ? '#d5d8de' : '#232730',
    groundLine: isProjector ? '#0f172a' : light ? '#5f6772' : '#6c7482',
    fontSans: FONT_SANS,
    fontMono: FONT_MONO,
  };
}

/** Paints the full edge-to-edge studio backdrop + adaptive drafting grid behind the logical workbench (zero letterbox bars). */
export function drawViewportBackdrop(ctx, viewW, viewH, pal, transform, surface = 'circuit') {
  const light = pal.light;
  const maxDim = Math.max(viewW, viewH, 1);

  const grad = ctx.createRadialGradient(
    viewW * 0.45, viewH * 0.34, 24,
    viewW * 0.48, viewH * 0.5, maxDim * 0.78
  );
  grad.addColorStop(0, pal.bg);
  grad.addColorStop(1, pal.bgGrad);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Soft overhead studio key wash
  const keyWash = ctx.createRadialGradient(
    viewW * 0.44, 0, 12,
    viewW * 0.44, 0, viewH * 0.68
  );
  keyWash.addColorStop(0, light ? 'rgba(255, 255, 255, 0.58)' : 'rgba(148, 163, 184, 0.065)');
  keyWash.addColorStop(1, light ? 'rgba(255, 255, 255, 0)' : 'rgba(148, 163, 184, 0)');
  ctx.fillStyle = keyWash;
  ctx.fillRect(0, 0, viewW, viewH);

  // Subtle focus vignette
  const vig = ctx.createRadialGradient(
    viewW * 0.5, viewH * 0.5, maxDim * 0.30,
    viewW * 0.5, viewH * 0.5, maxDim * 0.80
  );
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, light ? 'rgba(15, 31, 35, 0.05)' : 'rgba(2, 6, 23, 0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, viewW, viewH);

  // Outer studio drafting grid locked to workbench coordinates
  const stepBase = surface === 'circuit' ? 28 : 40;
  let pxStep = stepBase * (transform?.scale || 1);
  while (pxStep < 18) pxStep *= 2;
  while (pxStep > 72) pxStep *= 0.5;
  const ox = transform?.x ?? 0;
  const oy = transform?.y ?? 0;

  ctx.save();
  ctx.lineWidth = 1;
  const startX = Math.floor(-ox / pxStep) - 1;
  const endX = Math.ceil((viewW - ox) / pxStep) + 1;
  const startY = Math.floor(-oy / pxStep) - 1;
  const endY = Math.ceil((viewH - oy) / pxStep) + 1;

  ctx.strokeStyle = pal.gridMinor;
  ctx.beginPath();
  for (let i = startX; i <= endX; i++) {
    if (i % 2 === 0) continue;
    const sx = Math.round(ox + i * pxStep) + 0.5;
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, viewH);
  }
  for (let j = startY; j <= endY; j++) {
    if (j % 2 === 0) continue;
    const sy = Math.round(oy + j * pxStep) + 0.5;
    ctx.moveTo(0, sy);
    ctx.lineTo(viewW, sy);
  }
  ctx.stroke();

  ctx.strokeStyle = pal.gridMajor;
  ctx.beginPath();
  for (let i = startX; i <= endX; i++) {
    if (i % 2 !== 0) continue;
    const sx = Math.round(ox + i * pxStep) + 0.5;
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, viewH);
  }
  for (let j = startY; j <= endY; j++) {
    if (j % 2 !== 0) continue;
    const sy = Math.round(oy + j * pxStep) + 0.5;
    ctx.moveTo(0, sy);
    ctx.lineTo(viewW, sy);
  }
  ctx.stroke();

  if (pxStep >= 22 && (endX - startX) * (endY - startY) <= 1400) {
    ctx.fillStyle = pal.gridDot;
    for (let i = startX; i <= endX; i += 2) {
      const sx = Math.round(ox + i * pxStep) + 0.5;
      for (let j = startY; j <= endY; j += 2) {
        const sy = Math.round(oy + j * pxStep) + 0.5;
        ctx.fillRect(sx - 1, sy - 1, 2, 2);
      }
    }
  }
  ctx.restore();
}

/** Architectural oak / steel laboratory benchtop surface matching LabCanvas2D.drawGround & drawLabBench. */
export function drawOakSurface(ctx, x, y, w, h, pal, opts = {}) {
  const dark = !pal.light;
  const oakPat = getTexturePattern(ctx, 'oak');
  const hatched = opts.hatched !== false;
  ctx.save();

  // Underside contact shadow
  ctx.fillStyle = dark ? 'rgba(2, 6, 23, 0.42)' : 'rgba(15, 23, 42, 0.14)';
  ctx.fillRect(x + 2, y + h, w - 4, 5);

  const grad = linear(ctx, 0, y, 0, y + h, dark
    ? [[0, '#334155'], [0.22, '#273446'], [1, '#141c28']]
    : [[0, '#e5cea9'], [0.26, '#d6b68a'], [1, '#b68f5e']]);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  if (oakPat) {
    ctx.save();
    ctx.globalAlpha = dark ? 0.14 : 0.42;
    ctx.translate(x, y);
    ctx.fillStyle = oakPat;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    // Soft shading veil over wood texture
    const veil = linear(ctx, 0, y, 0, y + h, dark
      ? [[0, 'rgba(15, 23, 42, 0.25)'], [1, 'rgba(2, 6, 23, 0.52)']]
      : [[0, 'rgba(255, 250, 240, 0.20)'], [0.6, 'rgba(255, 250, 240, 0)'], [1, 'rgba(68, 42, 16, 0.22)']]);
    ctx.fillStyle = veil;
    ctx.fillRect(x, y, w, h);
  }

  // Top specular chamfer strip & groove
  ctx.fillStyle = dark ? 'rgba(255, 255, 255, 0.13)' : 'rgba(255, 255, 255, 0.65)';
  ctx.fillRect(x, y + 1, w, 2.8);
  ctx.fillStyle = dark ? 'rgba(0, 0, 0, 0.28)' : 'rgba(68, 42, 16, 0.14)';
  ctx.fillRect(x, y + 4.2, w, 1.1);

  if (hatched) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y + 2, w, h - 2);
    ctx.clip();
    ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.13)' : 'rgba(92, 62, 28, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let hx = x - 12; hx < x + w + 18; hx += 12) {
      ctx.moveTo(hx, y + 2);
      ctx.lineTo(hx - 14, y + h);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Top datum rail line
  stroke(ctx, pal.groundLine || (dark ? '#64748b' : '#785a32'), 2.2, [[x, y], [x + w, y]]);

  // Optional metric scale ticks along rail
  if (opts.scalePx) {
    const step = opts.scalePx / 4;
    ctx.lineCap = 'butt';
    for (let tx = x + opts.scalePx; tx < x + w - 12; tx += step) {
      const idx = Math.round((tx - x) / step);
      const isMajor = idx % 4 === 0;
      const isHalf = !isMajor && idx % 2 === 0;
      stroke(
        ctx,
        dark
          ? (isMajor ? 'rgba(241, 245, 249, 0.78)' : 'rgba(203, 213, 225, 0.34)')
          : (isMajor ? 'rgba(41, 27, 12, 0.78)' : 'rgba(41, 27, 12, 0.32)'),
        isMajor ? 1.2 : 0.8,
        [[tx, y + 1], [tx, y + (isMajor ? 10 : isHalf ? 7 : 4.5)]]
      );
      if (isMajor && (idx / 4) % 2 === 0) {
        print(ctx, `${idx / 4} m`, tx, y + 17.5, dark ? '#e2e8f0' : '#291b0c', 8.5, 'center', FONT_MONO, 650);
      }
    }
  }

  ctx.restore();
}

/** LabCanvas2D-grade anti-aliased vector arrow with contrast halo, origin pin, and notched aerodynamic head. */
export function drawVectorArrow(ctx, x1, y1, x2, y2, color, opts = {}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 3) return;
  const dark = Boolean(opts.dark);
  const width = opts.width ?? clamp(len * 0.042, 2.4, 3.6);
  const headLen = Math.min(opts.headLen ?? clamp(len * 0.25, 9, 15.5), len * 0.48);
  const headW = headLen * 0.56;
  const angle = Math.atan2(dy, dx);
  const shaftEndX = x2 - Math.cos(angle) * (headLen * 0.78);
  const shaftEndY = y2 - Math.sin(angle) * (headLen * 0.78);

  ctx.save();
  if (opts.halo !== false) {
    ctx.strokeStyle = dark ? 'rgba(8, 14, 26, 0.78)' : 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = width + 3.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(shaftEndX, shaftEndY);
    ctx.stroke();
  }

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(shaftEndX, shaftEndY);
  ctx.stroke();

  if (opts.tailDot !== false) {
    disk(ctx, x1, y1, width * 0.82, color);
  }

  ctx.translate(x2, y2);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-headLen, -headW);
  ctx.lineTo(-headLen * 0.76, 0);
  ctx.lineTo(-headLen, headW);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (opts.halo !== false) {
    ctx.strokeStyle = dark ? 'rgba(8, 14, 26, 0.70)' : 'rgba(255, 255, 255, 0.82)';
    ctx.lineWidth = 0.95;
    ctx.stroke();
  }
  ctx.restore();
}

/** Directional chevron placed mid-ray on optical beams or along live circuit cables. */
export function drawCurrentChevron(ctx, x, y, angle, color, size = 4.5, lineWidth = 2) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-size, -size * 0.78);
  ctx.lineTo(size * 0.65, 0);
  ctx.lineTo(-size, size * 0.78);
  ctx.stroke();
  ctx.restore();
}

/** Contrast-safe rounded pill label supporting physics subscripts/superscripts via parseRichMath/drawRichText. */
export function drawPillBadge(ctx, text, cx, cy, opts = {}) {
  if (!text) return { w: 0, h: 0 };
  const dark = Boolean(opts.dark);
  const size = opts.size ?? 11;
  const weight = String(opts.weight ?? 650);
  const family = opts.mono ? FONT_MONO : FONT_SANS;
  const padX = opts.padX ?? 8;
  const padY = opts.padY ?? 4;
  const accent = opts.color || null;
  const align = opts.align || 'center';
  const rich = opts.rich !== false;

  ctx.save();
  ctx.font = `${weight} ${size}px ${family}`;
  const textW = rich ? measureRichText(ctx, text, size, weight, family).width : ctx.measureText(text).width;
  const w = Math.ceil(textW) + padX * 2;
  const h = Math.ceil(size + padY * 2);
  const rx = align === 'left' ? cx : align === 'right' ? cx - w : cx - w * 0.5;
  const ry = cy - h * 0.5;
  const r = Math.min(h * 0.48, opts.radius ?? 9);
  const bgBase = opts.bg || (dark ? '#0c1624' : '#ffffff');

  // Subtle ambient shadow
  plate(ctx, rx, ry + 1.5, w, h, r, dark ? 'rgba(2, 6, 23, 0.44)' : 'rgba(15, 23, 42, 0.10)');
  // Base pill surface
  plate(ctx, rx, ry, w, h, r, withAlpha(bgBase, dark ? 0.90 : 0.94));
  // Gentle semantic tint wash
  if (accent) {
    plate(ctx, rx, ry, w, h, r, withAlpha(accent, dark ? 0.16 : 0.095));
  }
  // Crisp hairline border
  const borderCol = opts.selected
    ? (dark ? '#fbbf24' : '#d97706')
    : accent
      ? withAlpha(accent, dark ? 0.72 : 0.58)
      : (dark ? 'rgba(148, 163, 184, 0.36)' : 'rgba(15, 31, 35, 0.18)');
  plate(ctx, rx, ry, w, h, r, null, borderCol, opts.selected ? 1.55 : 1.15);

  const ink = opts.textColor || (accent ? contrastSafeInk(accent, bgBase, dark) : (dark ? '#f1f5f9' : '#0f1f23'));
  ctx.fillStyle = ink;
  if (rich) {
    ctx.font = `${weight} ${size}px ${family}`;
    drawRichText(ctx, text, rx + w * 0.5, cy + 0.4, size, weight, 'center');
  } else {
    print(ctx, text, rx + w * 0.5, cy + 0.4, ink, size, 'center', family, weight);
  }
  ctx.restore();
  return { w, h };
}

/** Radial thermal glow halo mirroring LabCanvas2D.drawHeatGlow. */
export function drawHeatAura(ctx, x, y, radius, tempFrac = 0.65) {
  const t = clamp(tempFrac, 0, 1);
  if (radius <= 2) return;
  ctx.save();
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  if (t < 0.2) {
    const a = 0.14 + t * 0.9;
    grad.addColorStop(0, `rgba(186, 230, 253, ${a.toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(56, 189, 248, ${(a * 0.42).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  } else {
    grad.addColorStop(0, `rgba(254, 240, 138, ${(0.22 + t * 0.48).toFixed(3)})`);
    grad.addColorStop(0.42, `rgba(249, 115, 22, ${(0.14 + t * 0.32).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
  }
  disk(ctx, x, y, radius, grad);
  ctx.restore();
}

/** 3D radial-shaded satin particle sphere mirroring LabCanvas2D.drawParticleSphere. */
export function drawParticleDot(ctx, x, y, r, color, opts = {}) {
  const dark = Boolean(opts.dark);
  ctx.save();
  if (opts.glow) {
    const gr = r * (opts.glowScale ?? 1.9);
    const aura = ctx.createRadialGradient(x, y, r * 0.2, x, y, gr);
    const a = opts.glowAlpha ?? (dark ? 0.34 : 0.20);
    aura.addColorStop(0, withAlpha(color, a));
    aura.addColorStop(0.55, withAlpha(color, a * 0.3));
    aura.addColorStop(1, withAlpha(color, 0));
    disk(ctx, x, y, gr, aura);
  }
  if (opts.shadow !== false && r >= 4) {
    disk(ctx, x + r * 0.08, y + r * 0.16, r * 0.98, dark ? 'rgba(2, 6, 23, 0.38)' : 'rgba(15, 23, 42, 0.16)');
  }
  const sg = ctx.createRadialGradient(x - r * 0.32, y - r * 0.34, Math.max(0.2, r * 0.08), x, y, r);
  sg.addColorStop(0, shadeColor(color, 52));
  sg.addColorStop(0.36, shadeColor(color, 16));
  sg.addColorStop(0.78, color);
  sg.addColorStop(1, shadeColor(color, -34));
  disk(ctx, x, y, r, sg, opts.ringColor || shadeColor(color, dark ? 26 : -34), opts.ringWidth ?? Math.max(0.75, r * 0.06));
  if (r >= 5) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.46)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.30, y - r * 0.32, Math.max(0.9, r * 0.18), Math.max(0.55, r * 0.10), -0.62, 0, UNIT);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = Math.max(0.7, r * 0.05);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.78, 0.42, 1.24);
    ctx.stroke();
  }
  if (opts.label) {
    const fs = opts.fontSize ?? clamp(r * 0.95, 9, 17);
    print(ctx, opts.label, x, y + 0.9, 'rgba(15, 23, 42, 0.45)', fs, 'center', FONT_MONO, 800);
    print(ctx, opts.label, x, y + 0.2, opts.textColor || '#ffffff', fs, 'center', FONT_MONO, 800);
  }
  ctx.restore();
}

/** Miniature LabCanvas2D-style analog dial arc with live tapered needle and brass pivot cap. */
export function drawMiniAnalogDial(ctx, cx, cy, r, value, maxVal, color, dark = true, bipolar = false) {
  ctx.save();
  disk(ctx, cx, cy, r, dark ? '#08101c' : '#f8fafc', dark ? 'rgba(148, 163, 184, 0.28)' : '#cbd5e1', 0.9);
  const aStart = -Math.PI * 0.96;
  const aEnd = -Math.PI * 0.04;
  const aMid = (aStart + aEnd) * 0.5;
  const arcR = r * 0.78;
  const arcW = Math.max(1.8, r * 0.12);

  ctx.strokeStyle = withAlpha(color, 0.22);
  ctx.lineWidth = arcW;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.arc(cx, cy, arcR, aStart, aEnd);
  ctx.stroke();

  const safeMax = Math.max(1e-6, maxVal);
  const frac = bipolar
    ? clamp(0.5 + (value / safeMax) * 0.5, 0.02, 0.98)
    : clamp(Math.abs(value) / safeMax, 0, 1);
  const nAng = aStart + (aEnd - aStart) * frac;

  ctx.strokeStyle = color;
  ctx.beginPath();
  if (bipolar) ctx.arc(cx, cy, arcR, Math.min(aMid, nAng), Math.max(aMid, nAng));
  else if (frac > 0.008) ctx.arc(cx, cy, arcR, aStart, nAng);
  ctx.stroke();

  // Graduated ticks
  for (let i = 0; i <= 8; i++) {
    const a = aStart + ((aEnd - aStart) * i) / 8;
    const major = i % 2 === 0;
    const r1 = r * (major ? 0.54 : 0.63);
    const r2 = r * 0.74;
    stroke(
      ctx,
      major ? (dark ? '#e2e8f0' : '#1e293b') : (dark ? '#64748b' : '#94a3b8'),
      major ? 1.15 : 0.7,
      [[cx + Math.cos(a) * r1, cy + Math.sin(a) * r1], [cx + Math.cos(a) * r2, cy + Math.sin(a) * r2]]
    );
  }

  // Tapered needle
  const perp = nAng + Math.PI * 0.5;
  const hw = Math.max(1.2, r * 0.085);
  const tip = r * 0.70;
  shape(ctx, [
    [cx + Math.cos(perp) * hw, cy + Math.sin(perp) * hw],
    [cx + Math.cos(nAng) * tip, cy + Math.sin(nAng) * tip],
    [cx - Math.cos(perp) * hw, cy - Math.sin(perp) * hw],
  ], color);

  // Brass pivot cap
  const capR = Math.max(2.1, r * 0.14);
  const cap = linear(ctx, cx, cy - capR, cx, cy + capR, [[0, '#fde68a'], [0.5, '#f59e0b'], [1, '#b45309']]);
  disk(ctx, cx, cy, capR, cap, '#0f172a', 0.75);
  ctx.restore();
}

/** Photorealistic capillary glass thermometer mirroring LabCanvas2D.drawThermometer. */
export function drawMiniThermometer(ctx, x, yTop, height, tempC, minC = 0, maxC = 110, dark = false) {
  const yBot = yTop + height;
  const frac = clamp((tempC - minC) / Math.max(1e-6, maxC - minC), 0, 1);
  const tubeW = 13;
  const bulbR = 9.5;
  ctx.save();

  // Drop shadow
  plate(ctx, x - tubeW * 0.5 + 1.5, yTop + 2.5, tubeW, height - 8, tubeW * 0.5, dark ? 'rgba(2, 6, 23, 0.38)' : 'rgba(15, 23, 42, 0.14)');

  // Glass stem with porcelain backing
  plate(
    ctx,
    x - tubeW * 0.5,
    yTop,
    tubeW,
    height - 8,
    tubeW * 0.5,
    dark ? '#172334' : '#f8fafc',
    dark ? 'rgba(226, 232, 240, 0.70)' : '#475569',
    1.5
  );

  // Capillary groove
  const boreH = Math.max(8, height - 24);
  plate(ctx, x - 2.6, yTop + 8, 5.2, boreH, 2.6, dark ? 'rgba(8, 14, 24, 0.78)' : 'rgba(203, 213, 225, 0.72)');

  // Liquid column
  const colH = Math.max(2, boreH * frac);
  const colTop = yTop + 8 + (boreH - colH);
  const colGrad = linear(ctx, x - 3, 0, x + 3, 0, [[0, '#fca5a5'], [0.42, '#ef4444'], [1, '#b91c1c']]);
  plate(ctx, x - 2.7, colTop, 5.4, colH + 8, 2.6, colGrad);

  // Meniscus crest
  ctx.fillStyle = '#fee2e2';
  ctx.beginPath();
  ctx.ellipse(x, colTop + 0.7, 2.4, 1.0, 0, 0, UNIT);
  ctx.fill();

  // Glass bulb
  const bulbY = yBot - 4;
  const bulbGrad = ctx.createRadialGradient(x - 2.8, bulbY - 2.8, 1, x, bulbY, bulbR);
  bulbGrad.addColorStop(0, '#fecaca');
  bulbGrad.addColorStop(0.45, '#ef4444');
  bulbGrad.addColorStop(1, '#991b1b');
  disk(ctx, x, bulbY, bulbR, bulbGrad, dark ? 'rgba(226, 232, 240, 0.70)' : '#475569', 1.45);
  disk(ctx, x - 3.1, bulbY - 3.1, 2.2, 'rgba(255, 255, 255, 0.72)');

  // Specular glass stripe
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.fillRect(x - 4.4, yTop + 5, 1.7, Math.max(6, height - 20));

  // Scale graduation marks
  const ticks = 10;
  for (let i = 0; i <= ticks; i++) {
    const ty = yTop + 10 + ((boreH - 4) * (ticks - i)) / ticks;
    const major = i % 2 === 0;
    stroke(
      ctx,
      major ? (dark ? '#e2e8f0' : '#334155') : (dark ? '#64748b' : '#94a3b8'),
      major ? 1.2 : 0.8,
      [[x + tubeW * 0.5 + 1, ty], [x + tubeW * 0.5 + (major ? 7.5 : 4.5), ty]]
    );
  }
  ctx.restore();
}

let benchSurfaceCache;

export function drawApparatusBench(ctx, w, h, pal, surface = 'circuit') {
  const themePal = pal?.surface ? pal : getSandbox2DPalette();
  const hasOak = isUsableImage(textures.oak);
  const hasSteel = isUsableImage(textures.steel);
  // Prime textures lazily so oak & brushed steel load cleanly on frame 1
  if (textures.oak === undefined) getTexturePattern(ctx, 'oak');
  if (textures.steel === undefined) getTexturePattern(ctx, 'steel');

  if (typeof document === 'undefined') {
    drawBenchSurface(ctx, w, h, themePal, surface);
    return;
  }
  const key = `${w}:${h}:${surface}:${themePal.themeName}:${themePal.light}:${themePal.bg}:${themePal.accent}:${hasOak}:${hasSteel}`;
  if (benchSurfaceCache?.key !== key) {
    const off = document.createElement('canvas');
    off.width = w * 2;
    off.height = h * 2;
    const layer = off.getContext('2d');
    if (!layer) {
      drawBenchSurface(ctx, w, h, themePal, surface);
      return;
    }
    layer.scale(2, 2);
    drawBenchSurface(layer, w, h, themePal, surface);
    benchSurfaceCache = { key, canvas: off };
  }
  ctx.drawImage(benchSurfaceCache.canvas, 0, 0, w, h);
}

const SURFACE_ACCENT = {
  circuit: '#0f766e',
  optics: '#38bdf8',
  mechanics: '#10b981',
  waves: '#06b6d4',
  fields: '#6366f1',
  fluids: '#0284c7',
  heat: '#f97316',
  gas: '#14b8a6',
  quantum: '#8b5cf6',
};

function drawBenchSurface(ctx, w, h, pal, surface) {
  const light = pal.light;
  const darkCavity = isDarkBenchSurface(surface);
  const accent = SURFACE_ACCENT[surface] || pal.accent;
  const mX = 10;
  const mY = 8;
  const bw = w - mX * 2;
  const bh = h - mY * 2;
  const radius = 16;

  // Elevation shadow framing the workbench panel on top of the seamless studio backdrop
  ctx.save();
  ctx.shadowColor = light ? 'rgba(15, 31, 35, 0.10)' : 'rgba(2, 6, 23, 0.48)';
  ctx.shadowBlur = light ? 20 : 24;
  ctx.shadowOffsetY = light ? 5 : 8;
  plate(ctx, mX, mY, bw, bh, radius, darkCavity ? '#0a1220' : (light ? '#ffffff' : '#0f1826'));
  ctx.restore();

  // Architectural outer plate fill
  const panelFill = darkCavity
    ? linear(ctx, mX, mY, mX, mY + bh, surface === 'waves'
      ? [[0, '#0a1724'], [1, '#07111b']]
      : [[0, '#0a1322'], [0.55, '#0c1728'], [1, '#08101c']])
    : surface === 'circuit'
      ? linear(ctx, mX, mY, mX, mY + bh, light
        ? [[0, '#fafdfc'], [1, '#e8f1ef']]
        : [[0, '#13202d'], [1, '#0d1620']])
      : linear(ctx, mX, mY, mX, mY + bh, light
        ? [[0, '#ffffff'], [1, '#f4f8f7']]
        : [[0, '#101a2a'], [1, '#0b1320']]);

  plate(ctx, mX, mY, bw, bh, radius, panelFill);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(mX, mY, bw, bh, radius);
  ctx.clip();

  // Subtle overhead same-hue atmospheric wash
  const sheen = ctx.createRadialGradient(w * 0.46, mY, 10, w * 0.46, mY + bh * 0.25, Math.max(bw, bh) * 0.72);
  if (darkCavity) {
    sheen.addColorStop(0, withAlpha(accent, 0.11));
    sheen.addColorStop(0.55, withAlpha(accent, 0.025));
    sheen.addColorStop(1, withAlpha(accent, 0));
  } else {
    sheen.addColorStop(0, light ? withAlpha(accent, 0.055) : withAlpha(accent, 0.085));
    sheen.addColorStop(1, withAlpha(accent, 0));
  }
  ctx.fillStyle = sheen;
  ctx.fillRect(mX, mY, bw, bh);

  // Delicate architectural accent strip along top edge
  ctx.fillStyle = withAlpha(accent, darkCavity ? 0.68 : (light ? 0.78 : 0.62));
  ctx.fillRect(mX, mY, bw, 2.5);

  if (surface === 'circuit') {
    drawCircuitBoardGrid(ctx, w, h, light, mX, mY, bw, bh);
  } else if (surface === 'optics') {
    drawOpticalBreadboard(ctx, w, h, mX, mY, bw, bh);
  } else if (surface === 'quantum') {
    drawQuantumOpticalGrid(ctx, w, h, mX, mY, bw, bh);
  } else if (surface !== 'waves') {
    drawStudioPanelGrid(ctx, mX, mY, bw, bh, light, surface === 'fields' ? 36 : 40);
  }

  // Ground / laboratory oak benchtop for vertical-elevation benches
  if (surface === 'mechanics') {
    drawOakSurface(ctx, mX, h - 42, bw, 42 - mY, pal, { hatched: true, scalePx: 40 });
  } else if (surface === 'fluids') {
    drawOakSurface(ctx, mX, h - 42, bw, 42 - mY, pal, { hatched: false });
  } else if (surface === 'gas') {
    drawOakSurface(ctx, mX, h - 28, bw, 28 - mY, pal, { hatched: false });
  } else if (surface === 'heat') {
    const floorY = w < h ? h - 22 : 394;
    if (w >= h) drawOakSurface(ctx, mX, floorY, bw, 28, pal, { hatched: false });
  }

  // Soft interior vignette for dark optical cavities
  if (darkCavity) {
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.66);
    vig.addColorStop(0, 'rgba(2, 6, 23, 0)');
    vig.addColorStop(1, 'rgba(2, 6, 23, 0.36)');
    ctx.fillStyle = vig;
    ctx.fillRect(mX, mY, bw, bh);
  }
  ctx.restore();

  // Inner recessed glass rim + outer hairline border
  plate(
    ctx,
    mX + 2.5,
    mY + 2.5,
    bw - 5,
    bh - 5,
    radius - 2,
    null,
    darkCavity ? 'rgba(186, 230, 253, 0.08)' : (light ? 'rgba(255, 255, 255, 0.85)' : 'rgba(226, 232, 240, 0.06)'),
    1
  );
  plate(
    ctx,
    mX,
    mY,
    bw,
    bh,
    radius,
    null,
    darkCavity ? 'rgba(148, 163, 184, 0.28)' : (light ? '#c3d4d0' : 'rgba(226, 232, 240, 0.15)'),
    1.25
  );

  // Subtle corner fasteners strictly on the physical circuit board (matches LabCanvas2D.drawCircuitPanel)
  if (surface === 'circuit') {
    for (const sx of [mX + 14, mX + bw - 14]) {
      for (const sy of [mY + 14, mY + bh - 14]) screw(ctx, sx, sy, 3.6, light);
    }
  }
}

function drawStudioPanelGrid(ctx, x0, y0, w, h, light, step = 40) {
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = light ? 'rgba(15, 76, 72, 0.042)' : 'rgba(148, 163, 184, 0.048)';
  ctx.beginPath();
  for (let x = Math.ceil(x0 / step) * step; x < x0 + w; x += step) {
    if (Math.round(x / step) % 2 === 0) continue;
    ctx.moveTo(x + 0.5, y0);
    ctx.lineTo(x + 0.5, y0 + h);
  }
  for (let y = Math.ceil(y0 / step) * step; y < y0 + h; y += step) {
    if (Math.round(y / step) % 2 === 0) continue;
    ctx.moveTo(x0, y + 0.5);
    ctx.lineTo(x0 + w, y + 0.5);
  }
  ctx.stroke();

  ctx.strokeStyle = light ? 'rgba(15, 76, 72, 0.085)' : 'rgba(148, 163, 184, 0.098)';
  ctx.beginPath();
  for (let x = Math.ceil(x0 / step) * step; x < x0 + w; x += step) {
    if (Math.round(x / step) % 2 !== 0) continue;
    ctx.moveTo(x + 0.5, y0);
    ctx.lineTo(x + 0.5, y0 + h);
  }
  for (let y = Math.ceil(y0 / step) * step; y < y0 + h; y += step) {
    if (Math.round(y / step) % 2 !== 0) continue;
    ctx.moveTo(x0, y + 0.5);
    ctx.lineTo(x0 + w, y + 0.5);
  }
  ctx.stroke();

  ctx.fillStyle = light ? 'rgba(15, 76, 72, 0.15)' : 'rgba(148, 163, 184, 0.18)';
  for (let x = Math.ceil(x0 / (step * 2)) * (step * 2); x < x0 + w; x += step * 2) {
    for (let y = Math.ceil(y0 / (step * 2)) * (step * 2); y < y0 + h; y += step * 2) {
      ctx.fillRect(x - 0.5, y - 0.5, 2, 2);
    }
  }
  ctx.restore();
}

function drawCircuitBoardGrid(ctx, w, h, light, x0, y0, bw, bh) {
  const step = 28;
  ctx.save();
  ctx.strokeStyle = light ? 'rgba(15, 107, 99, 0.065)' : 'rgba(94, 234, 212, 0.06)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  for (let x = step; x < w - x0; x += step) {
    ctx.moveTo(x + 0.5, y0 + 2);
    ctx.lineTo(x + 0.5, y0 + bh - 2);
  }
  for (let y = step; y < h - y0; y += step) {
    ctx.moveTo(x0 + 2, y + 0.5);
    ctx.lineTo(x0 + bw - 2, y + 0.5);
  }
  ctx.stroke();

  // Breadboard snap node pads
  ctx.fillStyle = light ? 'rgba(15, 107, 99, 0.19)' : 'rgba(148, 163, 184, 0.24)';
  for (let x = step; x < w - x0 - 4; x += step) {
    for (let y = step; y < h - y0 - 4; y += step) {
      ctx.beginPath();
      ctx.arc(x, y, 1.25, 0, UNIT);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawOpticalBreadboard(ctx, w, h, x0, y0, bw, bh) {
  const step = 25;
  ctx.save();
  // Faint cm calibration grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.055)';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  for (let x = 50; x < w - 20; x += 50) { ctx.moveTo(x + 0.5, y0 + 2); ctx.lineTo(x + 0.5, y0 + bh - 2); }
  for (let y = 50; y < h - 20; y += 50) { ctx.moveTo(x0 + 2, y + 0.5); ctx.lineTo(x0 + bw - 2, y + 0.5); }
  ctx.stroke();

  // Machined M6 optical table mounting holes
  for (let x = step * 2; x < w - step; x += step) {
    for (let y = step * 2; y < h - step; y += step) {
      disk(ctx, x, y + 0.65, 1.55, 'rgba(148, 197, 226, 0.16)');
      disk(ctx, x, y, 1.45, 'rgba(3, 8, 16, 0.78)');
    }
  }

  // Subtle top & bottom metric scale ruler (100 px = 1.0 m)
  const bottomY = y0 + bh;
  ctx.fillStyle = 'rgba(2, 6, 16, 0.42)';
  ctx.fillRect(x0, bottomY - 20, bw, 20);
  stroke(ctx, 'rgba(56, 189, 248, 0.20)', 1, [[x0, bottomY - 20], [x0 + bw, bottomY - 20]]);
  for (let x = 50; x <= w - 50; x += 25) {
    const major = x % 100 === 0;
    stroke(ctx, major ? 'rgba(203, 213, 225, 0.65)' : 'rgba(148, 163, 184, 0.28)', major ? 1 : 0.7, [
      [x, bottomY - 20], [x, bottomY - (major ? 12 : 15.5)],
    ]);
    if (major) {
      print(ctx, `${(x / 100).toFixed(0)} m`, x, bottomY - 6.5, 'rgba(203, 213, 225, 0.72)', 8, 'center', FONT_MONO, 600);
    }
  }
  ctx.restore();
}

function drawQuantumOpticalGrid(ctx, w, h, x0, y0, bw, bh) {
  ctx.save();
  ctx.strokeStyle = 'rgba(139, 92, 246, 0.065)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let x = 50; x < w - 16; x += 50) { ctx.moveTo(x + 0.5, y0 + 2); ctx.lineTo(x + 0.5, y0 + bh - 2); }
  for (let y = 50; y < h - 16; y += 50) { ctx.moveTo(x0 + 2, y + 0.5); ctx.lineTo(x0 + bw - 2, y + 0.5); }
  ctx.stroke();

  for (let x = 50; x < w - 20; x += 50) {
    for (let y = 50; y < h - 20; y += 50) {
      disk(ctx, x, y, 1.3, 'rgba(196, 181, 253, 0.18)');
    }
  }
  ctx.restore();
}

function selectionRing(ctx, x, y, w, h, r, dark = true) {
  ctx.save();
  plate(ctx, x - 4, y - 4, w + 8, h + 8, r + 4, null, dark ? 'rgba(251, 191, 36, 0.30)' : 'rgba(217, 119, 6, 0.24)', 4.5);
  plate(ctx, x - 2.5, y - 2.5, w + 5, h + 5, r + 2.5, null, dark ? '#fbbf24' : '#d97706', 1.6);
  ctx.restore();
}

function instrumentChassis(ctx, width, height, selected, topTint, bodyTint, botTint, darkBoard = true, radius = 8) {
  const x = -width * 0.5;
  const y = -height * 0.5;
  ctx.save();
  ctx.shadowColor = darkBoard ? 'rgba(2, 6, 23, 0.58)' : 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = darkBoard ? 12 : 10;
  ctx.shadowOffsetX = 1.5;
  ctx.shadowOffsetY = 4;
  plate(ctx, x, y + 1, width, height, radius, '#0f172a');
  ctx.restore();

  if (selected) selectionRing(ctx, x, y, width, height, radius, darkBoard);

  const grad = linear(ctx, x, y, x, y + height, [
    [0, topTint],
    [0.36, bodyTint],
    [1, botTint],
  ]);
  plate(ctx, x, y, width, height, radius, grad, darkBoard ? 'rgba(226, 232, 240, 0.34)' : 'rgba(15, 23, 42, 0.36)', 1.25);

  const steelPat = getTexturePattern(ctx, 'steel');
  if (steelPat) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + 1, y + 1, width - 2, height - 2, radius - 1);
    ctx.clip();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = steelPat;
    ctx.fillRect(x, y, width, height);
    ctx.restore();
  }

  // Top bevel sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  plate(ctx, x + 4, y + 1.8, width - 8, 3, 1.5, 'rgba(255, 255, 255, 0.26)');
  // Recessed inner border
  plate(ctx, x + 2.5, y + 2.5, width - 5, height - 5, Math.max(2, radius - 2), null, 'rgba(255, 255, 255, 0.18)', 0.7);
}

export const CIRCUIT_INSTRUMENTS = {
  battery: ['DC kaynak', 27, 38],
  current: ['Akım kaynağı', 26, 36],
  resistor: ['Direnç', 25, 24],
  rheostat: ['Reosta', 27, 25],
  thermistor: ['NTC', 25, 26],
  ldr: ['Fotodirenç', 25, 26],
  switch: ['Anahtar', 25, 26],
  bulb: ['Ampul', 25, 27],
  led: ['LED diyot', 25, 26],
  diode: ['Diyot', 25, 24],
  motor: ['DC Motor', 26, 27],
  buzzer: ['Zil / Buzzer', 25, 26],
  fuse: ['Sigorta', 25, 24],
  capacitor: ['Kondansatör', 25, 26],
  ammeter: ['Ampermetre', 27, 34],
  voltmeter: ['Voltmetre', 27, 34],
};

export const PATCH_FINISHES = {
  red: ['#7f1d1d', '#dc2626', '#fca5a5'],
  navy: ['#0f172a', '#334155', '#94a3b8'],
  blue: ['#0c4a6e', '#0284c7', '#bae6fd'],
  amber: ['#78350f', '#d97706', '#fde68a'],
};

export function drawPatchCable(ctx, points, finish, selected) {
  const [edge, sleeve, highlight] = PATCH_FINISHES[finish] || PATCH_FINISHES.blue;
  const path = points.map(({ x, y }) => [x, y]);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Soft cable lift drop-shadow
  stroke(ctx, 'rgba(15, 23, 42, 0.26)', 10.2, path.map(([x, y]) => [x + 1.4, y + 3.2]));
  if (selected) {
    stroke(ctx, 'rgba(251, 191, 36, 0.55)', 13, path);
  }
  stroke(ctx, edge, 7.6, path);
  stroke(ctx, sleeve, 5.2, path);
  stroke(ctx, withAlpha(highlight, 0.72), 1.35, path.map(([x, y]) => [x - 0.5, y - 1.3]));
  ctx.restore();
}

export function drawBindingPost(ctx, x, y, finish, joined, highlighted) {
  const [edge, sleeve, shine] = PATCH_FINISHES[finish] || PATCH_FINISHES.navy;
  ctx.save();
  if (highlighted) {
    disk(ctx, x, y, 11.5, 'rgba(251, 191, 36, 0.36)');
    disk(ctx, x, y, 9.2, '#fbbf24');
  }
  disk(ctx, x, y + 1.4, 7.0, 'rgba(15, 23, 42, 0.34)');
  // Brass hex-collar ring
  const brass = linear(ctx, x - 6, y - 6, x + 6, y + 6, [[0, '#fde68a'], [0.55, '#b45309'], [1, '#fef08a']]);
  disk(ctx, x, y, 6.4, brass, '#451a03', 0.65);
  // Colored insulated sleeve
  const collar = linear(ctx, x - 4, y - 4, x + 4, y + 4, [[0, shine], [0.42, sleeve], [1, edge]]);
  disk(ctx, x, y, 4.9, collar);
  // Center banana socket bore
  disk(ctx, x, y, 2.7, '#090d16');
  if (joined) {
    const pin = linear(ctx, x - 2, y - 2, x + 2, y + 2, [[0, '#fef9c3'], [0.45, '#f59e0b'], [1, '#92400e']]);
    disk(ctx, x, y, 2.25, pin);
    disk(ctx, x - 0.7, y - 0.8, 0.8, '#ffffff');
  }
  ctx.restore();
}

function valueFor(comp, readout, resistance) {
  if (comp.type === 'battery') return `${comp.voltage} V`;
  if (comp.type === 'current') return `${(comp.current ?? 0).toFixed(2)} A`;
  if (comp.type === 'ammeter') return readout.invalid ? '—' : `${(Math.abs(readout.i) < 0.005 ? 0 : readout.i).toFixed(2)} A`;
  if (comp.type === 'voltmeter') return readout.invalid ? '—' : `${(Math.abs(readout.dv) < 0.005 ? 0 : readout.dv).toFixed(2)} V`;
  if (comp.type === 'switch') return comp.closed ? 'Kapalı' : 'Açık';
  if (comp.type === 'bulb') return readout.invalid ? '—' : `${readout.power.toFixed(2)} W`;
  if (comp.type === 'led') return readout.invalid ? '—' : (readout.i > 0.001 ? `${(readout.i * 1000).toFixed(0)} mA` : 'Kesim');
  if (comp.type === 'diode') return readout.invalid ? '—' : (readout.i > 0.001 ? `${readout.i.toFixed(2)} A` : 'Kesim');
  if (comp.type === 'motor') return readout.invalid ? '—' : `${Math.round(Math.abs(readout.i) * 420)} rpm`;
  if (comp.type === 'buzzer') return readout.invalid ? '—' : (Math.abs(readout.i) > 0.05 ? 'Sesli' : 'Sessiz');
  if (comp.type === 'fuse') return comp.blown ? 'Attı!' : `${(comp.rating ?? 1).toFixed(1)} A`;
  if (comp.type === 'capacitor') return `${(comp.vc ?? 0).toFixed(1)} V`;
  return `${resistance < 10 ? resistance.toFixed(1) : Math.round(resistance)} Ω`;
}

function oledScreen(ctx, text, x, y, width, height, color = '#5eead4') {
  const glass = linear(ctx, x, y - height * 0.5, x, y + height * 0.5, [
    [0, '#162436'],
    [0.24, '#070e18'],
    [0.78, '#09121e'],
    [1, '#132234'],
  ]);
  plate(ctx, x - width * 0.5, y - height * 0.5, width, height, 4, glass, 'rgba(148, 163, 184, 0.42)', 0.9);
  stroke(ctx, 'rgba(226, 232, 240, 0.16)', 0.75, [
    [x - width * 0.5 + 3, y - height * 0.5 + 1.7],
    [x + width * 0.5 - 3, y - height * 0.5 + 1.7],
  ]);
  const fontSize = Math.min(height * 0.58, (width - 5) / Math.max(2.5, text.length * 0.62));
  print(ctx, text, x, y + 0.5, color, fontSize, 'center', FONT_MONO, 700);
}

function rotaryKnob(ctx, x, y, radius, accent = '#f59e0b') {
  disk(ctx, x + 0.6, y + 1.3, radius + 0.6, 'rgba(2, 6, 23, 0.45)');
  const rim = linear(ctx, x - radius, y - radius, x + radius, y + radius, [[0, '#f1f5f9'], [0.45, accent], [1, shadeColor(accent, -46)]]);
  disk(ctx, x, y, radius, rim, 'rgba(15, 23, 42, 0.6)', 0.65);
  disk(ctx, x, y, radius * 0.68, linear(ctx, x, y - radius, x, y + radius, [[0, shadeColor(accent, 18)], [1, shadeColor(accent, -24)]]));
  stroke(ctx, '#ffffff', 1.1, [[x, y - radius * 0.72], [x, y - radius * 0.24]]);
}

export function drawCircuitInstrument(ctx, comp, readout, resistance, selected, viewScale = 1, showId = false, showLabel = true, pal = null) {
  const themePal = pal || getSandbox2DPalette();
  const darkBoard = !themePal.light;
  const [name, halfX, halfY] = CIRCUIT_INSTRUMENTS[comp.type];
  const angle = (comp.rot || 0) * Math.PI / 180;
  const value = valueFor(comp, readout, resistance);
  const meter = comp.type === 'ammeter' || comp.type === 'voltmeter';
  const source = comp.type === 'battery' || comp.type === 'current';
  const w = halfX * 2;
  const h = halfY * 2;

  ctx.save();
  ctx.translate(comp.x, comp.y);
  ctx.rotate(angle);

  if (source) {
    const isBat = comp.type === 'battery';
    const isHighV = isBat && (comp.voltage ?? 0) >= 6;
    instrumentChassis(
      ctx,
      w - 1,
      h,
      selected,
      isBat ? (isHighV ? '#1f7a72' : '#475569') : '#ea8c3c',
      isBat ? (isHighV ? '#115e59' : '#334155') : '#c2621a',
      isBat ? '#0f1f26' : '#7c2d12',
      darkBoard,
      8
    );
    // Top anodized header band with instrument code
    plate(ctx, -halfX + 1.5, -halfY + 1, w - 4, 13, [7, 7, 0, 0], 'rgba(9, 14, 24, 0.56)');
    print(ctx, isBat ? 'DC KAYNAK' : 'AKIM', 0, -halfY + 7.8, isBat ? '#ccfbf1' : '#ffedd5', 5.8, 'center', FONT_SANS, 750);
    // Live OLED readout
    oledScreen(ctx, value, 0, -9.5, w - 12, 16, isBat ? '#5eead4' : '#fde68a');
    // Brass polarity / power bar accent
    if (isBat) {
      const collar = linear(ctx, -halfX + 6, 0, halfX - 6, 0, [[0, '#fcd34d'], [0.5, '#f59e0b'], [1, '#b45309']]);
      plate(ctx, -halfX + 6, 2, w - 12, 2.6, 1.3, collar);
    }
    // Tactile rotary dial + glowing green status LED
    rotaryKnob(ctx, 10, 19, 6.2, isBat ? '#f59e0b' : '#cbd5e1');
    disk(ctx, -11.5, 19, 4.1, withAlpha(isBat ? '#2dd4bf' : '#fde047', 0.28));
    disk(ctx, -11.5, 19, 2.2, isBat ? '#2dd4bf' : '#fde047', '#0f172a', 0.6);
    disk(ctx, -12.1, 18.4, 0.8, '#ffffff');
    // Polarity signs aligned with pins (a = left, b = right)
    print(ctx, '−', -halfX + 7.2, 8.5, '#e2e8f0', 8.5, 'center', FONT_MONO, 800);
    print(ctx, '+', halfX - 7.2, 8.5, '#fecaca', 8.5, 'center', FONT_MONO, 800);
    // Tiny corner fasteners
    screw(ctx, -halfX + 5.5, halfY - 5.5, 2.0, false);
    screw(ctx, halfX - 5.5, halfY - 5.5, 2.0, false);
  } else if (meter) {
    const isAmp = comp.type === 'ammeter';
    const accent = isAmp ? '#10b981' : '#38bdf8';
    instrumentChassis(
      ctx,
      w - 1,
      h,
      selected,
      darkBoard ? '#334155' : '#475569',
      darkBoard ? '#1e293b' : '#334155',
      '#0f172a',
      darkBoard,
      8
    );
    // Live analog semicircular dial in upper half
    const readingVal = readout.invalid ? 0 : (isAmp ? readout.i : readout.dv);
    const fullScale = isAmp ? Math.max(1, Math.ceil(Math.abs(readingVal) * 1.35)) : Math.max(12, Math.ceil(Math.abs(readingVal) * 1.25 / 6) * 6);
    drawMiniAnalogDial(ctx, 0, -2, 18.5, readingVal, fullScale, accent, true, true);
    print(ctx, isAmp ? 'A' : 'V', 0, -11, withAlpha(accent, 0.92), 6.2, 'center', FONT_SANS, 800);
    // Crisp digital OLED strip in lower half
    oledScreen(ctx, value, 0, 17, w - 11, 14, isAmp ? '#6ee7b7' : '#7dd3fc');
    // Polarity signs matching terminalLabel(): ammeter a=+ b=-, voltmeter a=- b=+
    print(ctx, isAmp ? '+' : '−', -halfX + 5.6, 5.2, isAmp ? '#fca5a5' : '#cbd5e1', 7.4, 'center', FONT_MONO, 800);
    print(ctx, isAmp ? '−' : '+', halfX - 5.6, 5.2, isAmp ? '#cbd5e1' : '#fca5a5', 7.4, 'center', FONT_MONO, 800);
    for (const sx of [-halfX + 5.2, halfX - 5.2]) screw(ctx, sx, -halfY + 5.2, 1.85, false);
  } else if (comp.type === 'switch') {
    instrumentChassis(ctx, w - 2, h - 2, selected, '#475569', '#2b3a4b', '#131d29', darkBoard, 7);
    const bed = linear(ctx, 0, -13, 0, 13, [[0, '#1e2c3b'], [0.7, '#0e1722'], [1, '#1a2736']]);
    plate(ctx, -20, -14, 40, 28, 4.5, bed, 'rgba(148, 163, 184, 0.34)', 0.9);
    for (const sx of [-15.5, 15.5]) screw(ctx, sx, 8.5, 2.0, false);
    // Brass jaws
    for (const jx of [-13, 13]) {
      const jaw = linear(ctx, jx - 5, -5, jx + 5, 5, [[0, '#fde68a'], [0.55, '#d97706'], [1, '#78350f']]);
      disk(ctx, jx, 0.5, 5.0, jaw, '#451a03', 0.7);
      disk(ctx, jx, 0, 2.5, '#fef3c7');
    }
    ctx.lineCap = 'round';
    const leverY = comp.closed ? 0 : -18;
    // Contact shadow
    stroke(ctx, 'rgba(2, 6, 23, 0.55)', 7.4, [[-13, 3.2], [14, leverY + 4.2]]);
    // Copper-brass blade
    stroke(ctx, '#78350f', 5.8, [[-13, 0], [13.5, leverY]]);
    stroke(ctx, '#f59e0b', 3.6, [[-13, -0.7], [13.5, leverY - 0.7]]);
    stroke(ctx, '#fef3c7', 1.1, [[-12, -1.6], [12.5, leverY - 1.6]]);
    screw(ctx, -13, 0, 2.3, false);
    // Molded crimson insulated handle grip
    const grip = linear(ctx, 0, leverY - 4.2, 0, leverY + 4.2, [[0, '#f87171'], [0.45, '#dc2626'], [1, '#7f1d1d']]);
    plate(ctx, 7, leverY - 4.2, 13, 8.4, 3, grip, '#450a0a', 0.8);
    stroke(ctx, 'rgba(255, 255, 255, 0.45)', 0.9, [[9.2, leverY - 2.2], [17.5, leverY - 2.2]]);
  } else if (comp.type === 'bulb') {
    const glow = readout.invalid ? 0 : clamp(Math.sqrt(Math.max(0, readout.power) / 2.8), 0, 1.15);
    instrumentChassis(ctx, w - 2, h - 2, selected, '#475569', '#2b3947', '#131c27', darkBoard, 10);
    for (const sx of [-halfX + 5.8, halfX - 5.8]) {
      for (const sy of [-halfY + 5.8, halfY - 5.8]) screw(ctx, sx, sy, 1.85, false);
    }
    // Volumetric incandescent halo (matches LabCanvas2D.drawIncandescentBulb)
    if (glow > 0.02) {
      const haloR = 32 + glow * 26;
      const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, haloR);
      halo.addColorStop(0, `rgba(254, 249, 195, ${Math.min(0.88, glow * 0.72).toFixed(3)})`);
      halo.addColorStop(0.32, `rgba(251, 191, 36, ${Math.min(0.46, glow * 0.36).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(251, 191, 36, 0)');
      disk(ctx, 0, 0, haloR, halo);
    }
    // E27 brass collar mount ring
    disk(ctx, 0, 1.8, 20.8, 'rgba(2, 6, 23, 0.48)');
    const brass = linear(ctx, -18, -18, 18, 18, [[0, '#fef08a'], [0.28, '#b45309'], [0.55, '#f59e0b'], [0.82, '#78350f'], [1, '#fde68a']]);
    disk(ctx, 0, 0, 19.6, brass, '#451a03', 0.85);
    disk(ctx, 0, 0, 16.9, '#17222d');
    // Optical glass dome
    const r = 16.1;
    const glass = ctx.createRadialGradient(-4.5, -5.2, 1.2, 0, 0, r);
    if (glow > 0.04) {
      glass.addColorStop(0, `rgba(255, 253, 224, ${Math.min(0.98, 0.62 + glow * 0.36).toFixed(3)})`);
      glass.addColorStop(0.45, `rgba(253, 224, 71, ${Math.min(0.82, 0.28 + glow * 0.46).toFixed(3)})`);
      glass.addColorStop(0.85, `rgba(245, 158, 11, ${Math.min(0.52, 0.16 + glow * 0.30).toFixed(3)})`);
      glass.addColorStop(1, 'rgba(254, 240, 138, 0.55)');
    } else {
      glass.addColorStop(0, '#e0f2fe');
      glass.addColorStop(0.42, '#7da1b8');
      glass.addColorStop(0.85, '#3b566a');
      glass.addColorStop(1, '#bae6fd');
    }
    disk(ctx, 0, 0, r, glass, glow > 0.08 ? '#f59e0b' : '#bae6fd', 1.25);
    // Support posts + coiled tungsten filament
    stroke(ctx, glow > 0.08 ? '#92400e' : '#cbd5e1', 1.15, [[-8, 6.5], [-6.5, -2.5]]);
    stroke(ctx, glow > 0.08 ? '#92400e' : '#cbd5e1', 1.15, [[8, 6.5], [6.5, -2.5]]);
    if (glow > 0.08) {
      stroke(ctx, 'rgba(254, 240, 138, 0.65)', 3.6, [[-6.5, -2.5], [-4.2, -5.8], [-2.1, -0.5], [0, -5.8], [2.1, -0.5], [4.2, -5.8], [6.5, -2.5]]);
    }
    stroke(ctx, glow > 0.4 ? '#fffbeb' : glow > 0.08 ? '#ea580c' : '#334155', 1.35 + glow * 0.45, [
      [-6.5, -2.5], [-4.2, -5.8], [-2.1, -0.5], [0, -5.8], [2.1, -0.5], [4.2, -5.8], [6.5, -2.5],
    ]);
    // Tilted oval glass reflection
    ctx.save();
    ctx.translate(-5.8, -5.8);
    ctx.rotate(-0.48);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.7, 5.2, 0, 0, UNIT);
    ctx.fill();
    ctx.restore();
  } else {
    // Resistor, NTC Thermistor, LDR mounted on neat insulated carrier card
    instrumentChassis(
      ctx,
      w - 2,
      h - 2,
      selected,
      darkBoard ? '#334155' : '#f1f5f9',
      darkBoard ? '#1f2e3e' : '#dde7e5',
      darkBoard ? '#111a26' : '#c0d0cd',
      darkBoard,
      7
    );
    plate(ctx, -21, -13, 42, 26, 4, darkBoard ? '#0e1824' : '#1e2c3a', 'rgba(148, 163, 184, 0.32)', 0.8);
    // Chrome axial leads
    stroke(ctx, 'rgba(2, 6, 23, 0.55)', 4.5, [[-23, 1.8], [23, 1.8]]);
    stroke(ctx, linear(ctx, 0, -2, 0, 2, [[0, '#f8fafc'], [0.55, '#94a3b8'], [1, '#475569']]), 3.0, [[-23, 0], [23, 0]]);
    if (comp.type === 'resistor') {
      const ceramic = linear(ctx, 0, -8.5, 0, 8.5, [
        [0, '#fbf0d9'],
        [0.28, '#e3c088'],
        [0.72, '#c89957'],
        [1, '#7c5328'],
      ]);
      ctx.save();
      ctx.shadowColor = 'rgba(2, 6, 23, 0.45)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;
      plate(ctx, -16, -8.2, 32, 16.4, 7.2, ceramic, '#6b4724', 0.9);
      ctx.restore();
      const bands = ['#1c1917', '#78350f', '#dc2626', '#ea580c', '#eab308', '#16a34a', '#2563eb', '#9333ea', '#64748b', '#f8fafc'];
      const safeR = Math.max(0.1, resistance || 10);
      let exponent = Math.floor(Math.log10(safeR)) - 1;
      let digits = Math.round(safeR / 10 ** exponent);
      if (digits === 100) { digits = 10; exponent++; }
      const multiplier = exponent === -1 ? '#d4a63a' : exponent === -2 ? '#cbd5e1' : bands[exponent];
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-16, -8.2, 32, 16.4, 7.2);
      ctx.clip();
      const colors = [bands[Math.floor(digits / 10)], bands[digits % 10], multiplier, '#d4a63a'];
      colors.forEach((col, i) => {
        ctx.fillStyle = col ?? '#292524';
        ctx.fillRect(-11.4 + i * 6.5, -8.2, 3.0, 16.4);
      });
      // Glossy ceramic specular strip
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.fillRect(-13, -5.6, 26, 2.4);
      ctx.restore();
    } else if (comp.type === 'thermistor') {
      const tFrac = clamp(((comp.temp ?? 25) + 10) / 110, 0, 1);
      if (tFrac > 0.35) drawHeatAura(ctx, 0, 0, 16, tFrac * 0.7);
      const disc = ctx.createRadialGradient(-3.5, -4.5, 1, 0, 0, 10.8);
      disc.addColorStop(0, '#fca5a5');
      disc.addColorStop(0.35, '#b91c1c');
      disc.addColorStop(1, '#450a0a');
      disk(ctx, 0, 0, 10.6, disc, '#fecaca', 0.65);
      print(ctx, 'NTC', 0, 0.4, '#fff7ed', 6.4, 'center', FONT_MONO, 750);
    } else if (comp.type === 'ldr') {
      const lFrac = clamp((comp.light ?? 50) / 100, 0, 1);
      if (lFrac > 0.2) {
        const lg = ctx.createRadialGradient(0, 0, 2, 0, 0, 16.5);
        lg.addColorStop(0, `rgba(254, 249, 195, ${(lFrac * 0.42).toFixed(3)})`);
        lg.addColorStop(1, 'rgba(254, 249, 195, 0)');
        disk(ctx, 0, 0, 16.5, lg);
      }
      disk(ctx, 0, 0, 11.2, '#92400e', '#fde68a', 0.7);
      const face = ctx.createRadialGradient(-3, -3, 1, 0, 0, 9.6);
      face.addColorStop(0, '#fef3c7');
      face.addColorStop(0.7, '#eab308');
      face.addColorStop(1, '#a16207');
      disk(ctx, 0, 0, 9.5, face);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      stroke(ctx, '#7f1d1d', 1.45, [[-6.2, -4.5], [-6.2, 4], [-3.1, 4], [-3.1, -4], [0, -4], [0, 4], [3.1, 4], [3.1, -4], [6.2, -4], [6.2, 4.5]]);
    } else if (comp.type === 'led') {
      const fwd = !readout.invalid ? clamp(readout.i / 0.03, 0, 1.4) : 0;
      if (fwd > 0.03) {
        const halo = ctx.createRadialGradient(0, -1, 1, 0, -1, 22 + fwd * 8);
        halo.addColorStop(0, `rgba(52, 211, 153, ${Math.min(0.85, 0.35 + fwd * 0.4).toFixed(3)})`);
        halo.addColorStop(1, 'rgba(16, 185, 129, 0)');
        disk(ctx, 0, -1, 22 + fwd * 8, halo);
      }
      // Anode (+) left, Cathode (-) right flat notch
      stroke(ctx, '#cbd5e1', 1.6, [[-17, 0], [-9, 0]]);
      stroke(ctx, '#cbd5e1', 1.6, [[9, 0], [17, 0]]);
      const dome = ctx.createRadialGradient(-3, -4, 1, 0, -1, 11);
      dome.addColorStop(0, fwd > 0.03 ? '#ecfdf5' : '#94a3b8');
      dome.addColorStop(0.55, fwd > 0.03 ? '#10b981' : '#334155');
      dome.addColorStop(1, fwd > 0.03 ? '#065f46' : '#0f172a');
      disk(ctx, 0, -1, 10.2, dome, fwd > 0.03 ? '#6ee7b7' : '#94a3b8', 1.15);
      stroke(ctx, '#e2e8f0', 2.0, [[8.5, -6.5], [8.5, 4.5]]);
      print(ctx, '+', -13.5, -8.5, '#f87171', 8.5, 'center', FONT_MONO, 700);
      print(ctx, '−', 13.5, -8.5, '#94a3b8', 8.5, 'center', FONT_MONO, 700);
    } else if (comp.type === 'fuse') {
      stroke(ctx, '#cbd5e1', 1.8, [[-18, 0], [-12, 0]]);
      stroke(ctx, '#cbd5e1', 1.8, [[12, 0], [18, 0]]);
      const cap = linear(ctx, 0, -6, 0, 6, [[0, '#fef3c7'], [0.5, '#d97706'], [1, '#78350f']]);
      plate(ctx, -14, -5.5, 5, 11, 1.5, cap, '#451a03', 0.6);
      plate(ctx, 9, -5.5, 5, 11, 1.5, cap, '#451a03', 0.6);
      plate(ctx, -9, -4.8, 18, 9.6, 2, comp.blown ? 'rgba(239, 68, 68, 0.22)' : 'rgba(224, 242, 254, 0.25)', '#cbd5e1', 0.9);
      if (comp.blown) {
        stroke(ctx, '#ef4444', 1.4, [[-8, 0], [-3, -2]]);
        stroke(ctx, '#ef4444', 1.4, [[3, 2], [8, 0]]);
        disk(ctx, 0, 0, 2.2, 'rgba(15, 23, 42, 0.85)');
      } else {
        stroke(ctx, '#fde68a', 1.5, [[-8.5, 0], [-3, -1.8], [3, 1.8], [8.5, 0]]);
      }
    } else if (comp.type === 'capacitor') {
      stroke(ctx, '#cbd5e1', 1.9, [[-18, 0], [-4.5, 0]]);
      stroke(ctx, '#cbd5e1', 1.9, [[4.5, 0], [18, 0]]);
      const col = linear(ctx, -5, -10, 5, 10, [[0, '#93c5fd'], [0.5, '#3b82f6'], [1, '#1d4ed8']]);
      plate(ctx, -5.5, -10, 3.2, 20, 1, col, '#dbeafe', 0.7);
      plate(ctx, 2.3, -10, 3.2, 20, 1, col, '#dbeafe', 0.7);
      const chg = clamp(Math.abs(comp.vc ?? 0) / 12, 0, 1);
      if (chg > 0.05) {
        plate(ctx, -1.6, -8, 3.2, 16, 1, `rgba(56, 189, 248, ${(chg * 0.55).toFixed(3)})`);
      }
      print(ctx, `${Math.round(comp.capacitance ?? 220)}µF`, 0, -14.5, '#cbd5e1', 7.5, 'center', FONT_MONO, 700);
    } else if (comp.type === 'rheostat') {
      // Wire-wound sliding rheostat with copper coil & orange wiper cursor
      stroke(ctx, '#cbd5e1', 1.7, [[-19, 4], [19, 4]]);
      plate(ctx, -14, -1, 28, 10, 3, linear(ctx, 0, -1, 0, 9, [[0, '#d97706'], [0.5, '#92400e'], [1, '#451a03']]), '#fbbf24', 0.8);
      for (let rx = -11; rx <= 11; rx += 3.2) stroke(ctx, '#fde68a', 0.9, [[rx, -1], [rx, 9]]);
      const frac = clamp(((comp.resistance ?? 50) - 1) / 499, 0, 1);
      const wx = -11 + frac * 22;
      stroke(ctx, '#94a3b8', 1.6, [[-15, -9], [15, -9]]);
      plate(ctx, wx - 3.5, -13, 7, 7, 1.5, '#f0622d', '#fed7aa', 0.8);
      stroke(ctx, '#fbbf24', 1.5, [[wx, -6], [wx, -1]]);
    } else if (comp.type === 'diode') {
      stroke(ctx, '#cbd5e1', 1.8, [[-18, 0], [-10, 0]]);
      stroke(ctx, '#cbd5e1', 1.8, [[10, 0], [18, 0]]);
      plate(ctx, -10, -5.5, 20, 11, 2, linear(ctx, 0, -5.5, 0, 5.5, [[0, '#475569'], [0.5, '#1e293b'], [1, '#090d16']]), '#94a3b8', 0.9);
      plate(ctx, 5, -5.2, 3.2, 10.4, 0.5, '#e2e8f0');
      const on = !readout.invalid && readout.i > 0.001;
      shape(ctx, [[-4.5, -3.5], [3, 0], [-4.5, 3.5]], on ? '#38bdf8' : '#94a3b8');
      print(ctx, '+', -14, -8.5, '#f87171', 8, 'center', FONT_MONO, 700);
      print(ctx, '−', 14, -8.5, '#94a3b8', 8, 'center', FONT_MONO, 700);
    } else if (comp.type === 'motor') {
      stroke(ctx, '#cbd5e1', 1.8, [[-19, 0], [-11, 0]]);
      stroke(ctx, '#cbd5e1', 1.8, [[11, 0], [19, 0]]);
      const housing = ctx.createRadialGradient(-3, -3, 1, 0, 0, 12.5);
      housing.addColorStop(0, '#94a3b8');
      housing.addColorStop(0.6, '#475569');
      housing.addColorStop(1, '#1e293b');
      disk(ctx, 0, 0, 12, housing, '#cbd5e1', 1.1);
      const spin = (comp._spin ?? 0);
      ctx.save();
      ctx.rotate(spin);
      for (let b = 0; b < 3; b++) {
        ctx.rotate((Math.PI * 2) / 3);
        plate(ctx, -1.6, -9.5, 3.2, 9.5, 1.2, !readout.invalid && Math.abs(readout.i) > 0.01 ? '#f0622d' : '#cbd5e1');
      }
      ctx.restore();
      disk(ctx, 0, 0, 3.2, '#fbbf24', '#451a03', 0.7);
      print(ctx, 'M', 0, -15, '#cbd5e1', 7.5, 'center', FONT_MONO, 700);
    } else if (comp.type === 'buzzer') {
      stroke(ctx, '#cbd5e1', 1.8, [[-18, 0], [-10, 0]]);
      stroke(ctx, '#cbd5e1', 1.8, [[10, 0], [18, 0]]);
      const active = !readout.invalid && Math.abs(readout.i) > 0.05;
      if (active) {
        const pulse = (((typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.002) % 1 + 1) % 1;
        for (const off of [0, 0.5]) {
          const t = (pulse + off) % 1;
          disk(ctx, 0, 0, 10 + t * 14, null, `rgba(251, 191, 36, ${(0.75 * (1 - t)).toFixed(2)})`, 1.4);
        }
      }
      disk(ctx, 0, 0, 10.5, '#1e293b', active ? '#fbbf24' : '#94a3b8', 1.2);
      disk(ctx, 0, 0, 4.2, active ? '#f59e0b' : '#475569');
      disk(ctx, 0, 0, 1.8, '#090d16');
    }
  }
  ctx.restore();

  if (!showLabel) return;
  const halfHeight = Math.abs(Math.sin(angle)) * halfX + Math.abs(Math.cos(angle)) * halfY;
  const fontSize = clamp(10.5 / Math.max(0.32, viewScale), 8, 17);
  const tag = showId ? `${name} ${comp.id}` : name;
  const label = (source || meter) && Math.cos(angle) > 0.9 ? tag : `${tag} · ${value}`;
  const pillH = fontSize + 7;
  const y = fontSize > 11 && comp.type === 'bulb'
    ? comp.y - halfHeight - pillH * 0.5 - 6
    : comp.y + halfHeight + pillH * 0.5 + 6;
  drawPillBadge(ctx, label, comp.x, y, {
    dark: darkBoard,
    size: fontSize,
    padX: 7,
    padY: 3,
    radius: 7,
    selected,
    rich: false,
  });
}

export function drawOpticalMount(ctx, type, half, selected, filterColor = 'red') {
  const edge = selected ? '#fbbf24' : '#94a3b8';
  if (type === 'laser' || type === 'laser3' || type === 'white') {
    const height = type === 'laser3' ? 58 : 34;
    const width = 62;
    const beamCol = type === 'white' ? '#fef3c7' : '#fb7185';
    const x0 = -38;
    const y0 = -height * 0.5;

    ctx.save();
    // Elevation shadow
    plate(ctx, x0 + 2, y0 + 3.5, width, height, 6, 'rgba(2, 6, 23, 0.55)');
    if (selected) selectionRing(ctx, x0, y0, width, height, 6, true);

    // Anodized dark-slate laser housing (matches LabCanvas2D.drawLaserHousing)
    const body = linear(ctx, 0, y0, 0, y0 + height, type === 'white'
      ? [[0, '#64748b'], [0.35, '#334155'], [1, '#0f172a']]
      : [[0, '#475569'], [0.38, '#1e293b'], [1, '#090f1a']]);
    plate(ctx, x0, y0, width, height, 6, body, edge, selected ? 1.55 : 1.15);
    // Top specular sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(x0 + 4, y0 + 2.2, width - 8, 3);

    // Precision milled cooling fins
    for (let fx = x0 + 7; fx <= x0 + 26; fx += 4.8) {
      stroke(ctx, 'rgba(2, 6, 23, 0.65)', 1.7, [[fx, y0 + 4], [fx, y0 + height - 4]]);
      stroke(ctx, 'rgba(226, 232, 240, 0.22)', 0.7, [[fx + 1.3, y0 + 4], [fx + 1.3, y0 + height - 4]]);
    }

    // Stepped machined brass collimator nozzle(s)
    const nozzleYs = type === 'laser3' ? [-20, 0, 20] : [0];
    const nozH = type === 'laser3' ? 11 : 16;
    for (const ny of nozzleYs) {
      const noz = linear(ctx, 0, ny - nozH * 0.5, 0, ny + nozH * 0.5, [
        [0, '#fde68a'], [0.45, '#d97706'], [1, '#78350f'],
      ]);
      plate(ctx, 21, ny - nozH * 0.5, 9, nozH, [0, 3, 3, 0], noz, '#451a03', 0.8);
      // Glowing aperture lens + bloom
      const glow = ctx.createRadialGradient(30, ny, 0.5, 30, ny, 8);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.4, beamCol);
      glow.addColorStop(1, withAlpha(beamCol, 0));
      disk(ctx, 30, ny, 8, glow);
      plate(ctx, 28.5, ny - nozH * 0.24, 2.4, nozH * 0.48, 1, beamCol);
    }

    // Active indicator LED + etched title
    disk(ctx, 11, 0, 5.8, withAlpha(beamCol, 0.34));
    disk(ctx, 11, 0, 2.8, beamCol);
    disk(ctx, 10.3, -0.7, 0.95, '#ffffff');
    print(ctx, type === 'white' ? 'BEYAZ' : 'LAZER', -4, 0, 'rgba(226, 232, 240, 0.72)', 5.6, 'center', FONT_MONO, 700);
    screw(ctx, x0 + 5, y0 + height - 5, 1.8, false);
    ctx.restore();
    return true;
  }

  if (type === 'screen' || type === 'blocker' || type === 'slab' || type === 'aperture' || type === 'filter') {
    const hx = type === 'slab' ? 19 : 7.5;
    ctx.save();
    if (selected) selectionRing(ctx, -hx, -half, hx * 2, half * 2, 4, true);

    if (type === 'aperture') {
      const gap = Math.max(12, half * 0.30);
      const body = linear(ctx, -hx, 0, hx, 0, [[0, '#475569'], [0.3, '#1e293b'], [1, '#090d16']]);
      plate(ctx, -hx, -half, hx * 2, half - gap, 2.5, body, edge, 1.2);
      plate(ctx, -hx, gap, hx * 2, half - gap, 2.5, body, edge, 1.2);
      stroke(ctx, '#fbbf24', 1.5, [[-hx, -gap], [hx, -gap]]);
      stroke(ctx, '#fbbf24', 1.5, [[-hx, gap], [hx, gap]]);
    } else if (type === 'filter') {
      const tint = filterColor || 'red';
      const fCols = {
        red: ['rgba(239, 68, 68, 0.58)', '#f87171'],
        green: ['rgba(34, 197, 94, 0.56)', '#4ade80'],
        blue: ['rgba(59, 130, 246, 0.58)', '#60a5fa'],
      };
      const [fillCol, strokeCol] = fCols[tint] || fCols.red;
      plate(ctx, -hx + 1, -half, (hx - 1) * 2, half * 2, 3, fillCol, selected ? '#fbbf24' : strokeCol, 1.8);
      stroke(ctx, 'rgba(255, 255, 255, 0.45)', 1.2, [[-hx + 2.5, -half + 4], [-hx + 2.5, half - 4]]);
    } else if (type === 'slab') {
      const glass = linear(ctx, -hx, -half, hx, half, [
        [0, 'rgba(224, 242, 254, 0.48)'],
        [0.25, 'rgba(56, 189, 248, 0.20)'],
        [0.58, 'rgba(186, 230, 253, 0.28)'],
        [0.85, 'rgba(14, 165, 233, 0.22)'],
        [1, 'rgba(224, 242, 254, 0.46)'],
      ]);
      plate(ctx, -hx, -half, hx * 2, half * 2, 3, glass);
      // Internal diagonal refractive specular bands
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-hx, -half, hx * 2, half * 2, 3);
      ctx.clip();
      stroke(ctx, 'rgba(255, 255, 255, 0.34)', 7, [[-hx - 6, -half * 0.62], [hx + 6, -half * 0.26]]);
      stroke(ctx, 'rgba(255, 255, 255, 0.20)', 3.5, [[-hx - 6, half * 0.16], [hx + 6, half * 0.44]]);
      ctx.restore();
      plate(ctx, -hx, -half, hx * 2, half * 2, 3, null, selected ? '#fbbf24' : '#38bdf8', 1.85);
      stroke(ctx, 'rgba(255, 255, 255, 0.72)', 1.1, [[-hx + 1.4, -half + 3], [-hx + 1.4, half - 3]]);
    } else if (type === 'screen') {
      // Matte calibrated projection screen with bright front face
      const backing = linear(ctx, -hx, 0, hx, 0, [[0, '#f8fafc'], [0.35, '#e2e8f0'], [0.72, '#64748b'], [1, '#1e293b']]);
      plate(ctx, -hx, -half, hx * 2, half * 2, 3, backing, edge, 1.2);
      // Fine target tick graduation along screen edge
      for (let ty = -half + 10; ty <= half - 10; ty += 12) {
        const major = Math.abs(ty) < 6 || Math.round(ty / 12) % 3 === 0;
        stroke(ctx, 'rgba(15, 23, 42, 0.42)', major ? 1.1 : 0.7, [[-hx + 1, ty], [-hx + (major ? 5.5 : 3.2), ty]]);
      }
    } else {
      // Matte carbon-anodized beam blocker
      const body = linear(ctx, -hx, 0, hx, 0, [[0, '#475569'], [0.28, '#1e293b'], [1, '#090d16']]);
      plate(ctx, -hx, -half, hx * 2, half * 2, 3, body, edge, 1.25);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-hx + 1, -half + 1, hx * 2 - 2, half * 2 - 2, 2);
      ctx.clip();
      stroke(ctx, 'rgba(248, 113, 113, 0.25)', 1, Array.from({ length: 18 }, (_, i) => [i % 2 ? hx : -hx, -half + i * (half / 8)]));
      ctx.restore();
    }

    // Retaining end clamps
    for (const cy of [-half, half]) {
      plate(ctx, -hx - 4, cy - 4, hx * 2 + 8, 8, 2.5, '#1e293b', edge, 1.05);
      screw(ctx, 0, cy, 2.1, false);
    }
    ctx.restore();
    return true;
  }

  if (type === 'convex' || type === 'concave') {
    const isConvex = type === 'convex';
    const bulge = Math.min(26, Math.max(16, half * 0.34));
    const edgeX = 13.5;
    const traceLens = () => {
      ctx.beginPath();
      if (isConvex) {
        ctx.moveTo(0, -half);
        ctx.quadraticCurveTo(bulge, 0, 0, half);
        ctx.quadraticCurveTo(-bulge, 0, 0, -half);
      } else {
        ctx.moveTo(-edgeX, -half);
        ctx.lineTo(edgeX, -half);
        ctx.quadraticCurveTo(2.5, 0, edgeX, half);
        ctx.lineTo(-edgeX, half);
        ctx.quadraticCurveTo(-2.5, 0, -edgeX, -half);
      }
      ctx.closePath();
    };

    ctx.save();
    // Volumetric crown-glass fill (matches LabCanvas2D.drawGlassOptic)
    const grad = linear(ctx, -18, -half, 18, half, [
      [0, 'rgba(224, 242, 254, 0.62)'],
      [0.28, 'rgba(56, 189, 248, 0.24)'],
      [0.54, 'rgba(186, 230, 253, 0.36)'],
      [0.82, 'rgba(14, 165, 233, 0.24)'],
      [1, 'rgba(224, 242, 254, 0.56)'],
    ]);
    traceLens();
    ctx.fillStyle = grad;
    ctx.fill();

    // Diagonal internal refractive caustic glare streaks
    ctx.save();
    traceLens();
    ctx.clip();
    stroke(ctx, 'rgba(255, 255, 255, 0.44)', 4.5, [[-16, -half * 0.72], [14, -half * 0.42]]);
    stroke(ctx, 'rgba(255, 255, 255, 0.28)', 3, [[-14, half * 0.22], [14, half * 0.50]]);
    ctx.restore();

    if (selected) {
      traceLens();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
      ctx.lineWidth = 6.5;
      ctx.stroke();
    }
    traceLens();
    ctx.strokeStyle = selected ? '#fbbf24' : '#38bdf8';
    ctx.lineWidth = 2.1;
    ctx.stroke();

    // Fresnel specular rim arc
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.80)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    if (isConvex) {
      ctx.moveTo(-1, -half + 4);
      ctx.quadraticCurveTo(-bulge + 2, 0, -1, half - 4);
    } else {
      ctx.moveTo(-edgeX + 1.5, -half + 4);
      ctx.quadraticCurveTo(-1.5, 0, -edgeX + 1.5, half - 4);
    }
    ctx.stroke();

    // Optical retaining collars
    const collarW = isConvex ? 18 : 34;
    for (const cy of [-half, half]) {
      plate(ctx, -collarW * 0.5, cy - 4, collarW, 8, 2.5, '#1e293b', selected ? '#fbbf24' : '#cbd5e1', 1.1);
      if (!isConvex) {
        screw(ctx, -11, cy, 1.9, false);
        screw(ctx, 11, cy, 1.9, false);
      } else {
        screw(ctx, 0, cy, 1.9, false);
      }
    }
    ctx.restore();
    return true;
  }

  if (type === 'mirror_flat') {
    // Photorealistic plane mirror centered at reflective face x = 0 (matches LabCanvas2D.drawPhotorealisticMirror)
    const glassT = 9;
    ctx.save();
    if (selected) selectionRing(ctx, -2, -half, glassT + 10, half * 2, 3, true);
    // Dark enamel protective backing
    plate(ctx, glassT, -half, 6, half * 2, 1.5, linear(ctx, glassT, 0, glassT + 6, 0, [[0, '#334155'], [1, '#0f172a']]), '#0f172a', 0.9);
    // Authentic 45° rear hatch lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let y = -half + 6; y <= half - 6; y += 10) {
      ctx.moveTo(glassT + 6, y);
      ctx.lineTo(glassT + 14, y - 7.5);
    }
    ctx.stroke();
    // Pure silver reflective coating
    const silver = linear(ctx, 0, -half, 0, half, [
      [0, '#94a3b8'], [0.22, '#f1f5f9'], [0.42, '#ffffff'], [0.68, '#cbd5e1'], [0.88, '#f8fafc'], [1, '#64748b'],
    ]);
    ctx.fillStyle = silver;
    ctx.fillRect(glassT - 3, -half, 3, half * 2);
    // Crown glass layer
    const glass = linear(ctx, 0, -half, glassT, half, [
      [0, 'rgba(224, 242, 254, 0.52)'], [0.45, 'rgba(56, 189, 248, 0.22)'], [1, 'rgba(224, 242, 254, 0.48)'],
    ]);
    ctx.fillStyle = glass;
    ctx.fillRect(0, -half, glassT - 3, half * 2);
    // Diagonal reflection glint
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, -half, glassT, half * 2);
    ctx.clip();
    stroke(ctx, 'rgba(255, 255, 255, 0.72)', 3.5, [[-6, -half * 0.58], [14, -half * 0.34]]);
    stroke(ctx, 'rgba(255, 255, 255, 0.55)', 2.8, [[-6, half * 0.22], [14, half * 0.44]]);
    ctx.restore();
    // Front mirror face bevel line
    stroke(ctx, selected ? '#fbbf24' : '#e0f2fe', 2.2, [[0, -half], [0, half]]);
    for (const cy of [-half, half]) {
      plate(ctx, -4, cy - 4.5, glassT + 13, 9, 2.5, '#1e293b', edge, 1.1);
      screw(ctx, 4.5, cy, 2.0, false);
    }
    ctx.restore();
    return true;
  }

  if (type === 'prism') {
    const corners = Array.from({ length: 3 }, (_, i) => {
      const a = -Math.PI / 2 + (i * UNIT) / 3;
      return [Math.cos(a) * half, Math.sin(a) * half];
    });
    ctx.save();
    if (selected) {
      shape(ctx, corners, null, 'rgba(251, 191, 36, 0.34)', 6.5);
    }
    const glass = linear(ctx, -half, -half, half, half, [
      [0, 'rgba(224, 242, 254, 0.56)'],
      [0.34, 'rgba(56, 189, 248, 0.22)'],
      [0.66, 'rgba(186, 230, 253, 0.28)'],
      [1, 'rgba(224, 242, 254, 0.52)'],
    ]);
    shape(ctx, corners, glass, selected ? '#fbbf24' : '#bae6fd', 2.0);
    ctx.save();
    ctx.beginPath();
    corners.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
    ctx.closePath();
    ctx.clip();
    // Subtle spectral edge tint inside equilateral glass prism
    const prismTint = linear(ctx, -half * 0.8, 0, half * 0.8, 0, [
      [0, 'rgba(56, 189, 248, 0.14)'],
      [0.5, 'rgba(255, 255, 255, 0.04)'],
      [1, 'rgba(244, 114, 182, 0.14)'],
    ]);
    ctx.fillStyle = prismTint;
    ctx.fillRect(-half, -half, half * 2, half * 2);
    stroke(ctx, 'rgba(255, 255, 255, 0.36)', 6, [[-half * 0.45, -half * 0.72], [half * 0.48, half * 0.28]]);
    ctx.restore();
    const inner = corners.map(([x, y]) => [x * 0.87, y * 0.87]);
    shape(ctx, inner, null, 'rgba(224, 242, 254, 0.45)', 0.95);
    stroke(ctx, 'rgba(255, 255, 255, 0.80)', 1.5, [inner[0], inner[2]]);
    ctx.restore();
    return true;
  }
  if (type === 'object') {
    const h = Math.max(24, half || 55);
    ctx.save();
    // Pedestal base
    plate(ctx, -12, h * 0.5 - 4, 24, 6, 2.5, '#334155', edge, 1.1);
    // Crisp luminous object arrow pointing up
    drawVectorArrow(ctx, 0, h * 0.5 - 4, 0, -h * 0.5, selected ? '#fde047' : '#38bdf8', {
      dark: true, width: 3.2, headLen: 12, halo: true, tailDot: false,
    });
    print(ctx, 'Cisim', 0, h * 0.5 + 12, selected ? '#fde047' : '#bae6fd', 9.5, 'center', FONT_SANS, 700);
    ctx.restore();
    return true;
  }
  return false;
}

export function drawConcaveMirror(ctx, half, radius, selected) {
  const aperture = Math.min(Math.asin(clamp(half / radius, 0.1, 0.92)), 0.78);
  ctx.save();
  // Rear 45° physical hatch marks
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.62)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  const steps = Math.max(7, Math.round((half * 2) / 14));
  for (let i = 1; i < steps; i++) {
    const a = -aperture + (2 * aperture * i) / steps;
    const bx = Math.cos(a) * (radius + 9) - radius;
    const by = Math.sin(a) * (radius + 9);
    const nx = Math.cos(a);
    const ny = Math.sin(a);
    const tx = -ny;
    const ty = nx;
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + nx * 7 - tx * 6, by + ny * 7 - ty * 6);
  }
  ctx.stroke();

  if (selected) {
    ctx.beginPath();
    ctx.arc(-radius, 0, radius + 3.5, -aperture, aperture);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  // Dark protective enamel backing
  ctx.beginPath();
  ctx.arc(-radius, 0, radius + 5.5, -aperture, aperture);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Translucent curved crown-glass substrate
  ctx.beginPath();
  ctx.arc(-radius, 0, radius + 2, -aperture, aperture);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
  ctx.lineWidth = 4.2;
  ctx.stroke();

  // Bright silver reflective front arc
  ctx.beginPath();
  ctx.arc(-radius, 0, radius, -aperture, aperture);
  ctx.strokeStyle = linear(ctx, 0, -half, 0, half, [
    [0, '#94a3b8'], [0.28, '#f8fafc'], [0.5, '#ffffff'], [0.75, '#cbd5e1'], [1, '#64748b'],
  ]);
  ctx.lineWidth = 3.6;
  ctx.stroke();

  // Retaining clip caps at both tips
  for (const dir of [-1, 1]) {
    const cx = Math.cos(aperture) * (radius + 3.5) - radius;
    const cy = Math.sin(aperture) * (radius + 3.5) * dir;
    screw(ctx, cx, cy, 3.3, false);
  }
  ctx.restore();
}

export function drawConvexMirror(ctx, half, radius, selected) {
  const aperture = Math.min(Math.asin(clamp(half / radius, 0.1, 0.92)), 0.78);
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.62)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  const steps = Math.max(7, Math.round((half * 2) / 14));
  for (let i = 1; i < steps; i++) {
    const a = Math.PI - aperture + (2 * aperture * i) / steps;
    const bx = radius + Math.cos(a) * (radius - 9);
    const by = Math.sin(a) * (radius - 9);
    const nx = -Math.cos(a);
    const ny = -Math.sin(a);
    const tx = -ny;
    const ty = nx;
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + nx * 7 - tx * 6, by + ny * 7 - ty * 6);
  }
  ctx.stroke();

  if (selected) {
    ctx.beginPath();
    ctx.arc(radius, 0, radius - 3, Math.PI - aperture, Math.PI + aperture);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(radius, 0, radius - 5.5, Math.PI - aperture, Math.PI + aperture);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(radius, 0, radius - 2, Math.PI - aperture, Math.PI + aperture);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
  ctx.lineWidth = 4.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(radius, 0, radius, Math.PI - aperture, Math.PI + aperture);
  ctx.strokeStyle = linear(ctx, 0, -half, 0, half, [
    [0, '#94a3b8'], [0.28, '#f8fafc'], [0.5, '#ffffff'], [0.75, '#cbd5e1'], [1, '#64748b'],
  ]);
  ctx.lineWidth = 3.6;
  ctx.stroke();

  for (const dir of [-1, 1]) {
    const cx = radius - Math.cos(aperture) * (radius - 3.5);
    const cy = Math.sin(aperture) * (radius - 3.5) * dir;
    screw(ctx, cx, cy, 3.3, false);
  }
  ctx.restore();
}

export function drawFieldApparatus(ctx, item, selected, pal = null) {
  const themePal = pal || getSandbox2DPalette();
  const dark = !themePal.light;
  ctx.save();
  ctx.translate(item.x, item.y);

  if (item.type === 'magnet') {
    ctx.rotate((item.angle || 0) * Math.PI / 180);
    const pw = 88;
    const ph = 32;
    // Soft elevation shadow (matches LabCanvas2D.drawBarMagnet)
    plate(ctx, -pw * 0.5 + 2, -ph * 0.5 + 4, pw, ph, 7, dark ? 'rgba(2, 6, 23, 0.52)' : 'rgba(15, 23, 42, 0.22)');
    if (selected) selectionRing(ctx, -pw * 0.5, -ph * 0.5, pw, ph, 7, dark);

    // South Pole (Blue — left half)
    const sGrad = linear(ctx, 0, -ph * 0.5, 0, ph * 0.5, [[0, '#60a5fa'], [0.45, '#2563eb'], [1, '#1e3a8a']]);
    plate(ctx, -pw * 0.5, -ph * 0.5, pw * 0.5, ph, [7, 0, 0, 7], sGrad);
    // North Pole (Red — right half)
    const nGrad = linear(ctx, 0, -ph * 0.5, 0, ph * 0.5, [[0, '#f87171'], [0.45, '#ef4444'], [1, '#991b1b']]);
    plate(ctx, 0, -ph * 0.5, pw * 0.5, ph, [0, 7, 7, 0], nGrad);

    // Subtle steel grain + top specular chamfer + neutral center seam
    plate(ctx, -pw * 0.5 + 3.5, -ph * 0.5 + 2.5, pw - 7, 6.5, 3, 'rgba(255, 255, 255, 0.24)');
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(-pw * 0.5 + 4, ph * 0.5 - 3, pw - 8, 1.5);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
    ctx.fillRect(-1.5, -ph * 0.5 + 1, 3, ph - 2);
    plate(ctx, -pw * 0.5, -ph * 0.5, pw, ph, 7, null, dark ? 'rgba(255, 255, 255, 0.36)' : '#0f172a', 1.45);

    print(ctx, 'S', -pw * 0.25, 1.2, 'rgba(15, 23, 42, 0.45)', 13, 'center', FONT_MONO, 800);
    print(ctx, 'N', pw * 0.25, 1.2, 'rgba(15, 23, 42, 0.45)', 13, 'center', FONT_MONO, 800);
    print(ctx, 'S', -pw * 0.25, 0.2, '#ffffff', 13, 'center', FONT_MONO, 800);
    print(ctx, 'N', pw * 0.25, 0.2, '#ffffff', 13, 'center', FONT_MONO, 800);
  } else if (item.type === 'coil') {
    ctx.rotate((item.angle || 0) * Math.PI / 180);
    const cw = 76;
    const ch = 34;
    if (selected) selectionRing(ctx, -cw * 0.5, -ch * 0.5, cw, ch, 6, dark);
    plate(ctx, -cw * 0.5, -ch * 0.5 + 4, cw, ch - 8, 4, '#334155', '#94a3b8', 1.1);
    for (let cx = -cw * 0.38; cx <= cw * 0.38; cx += 9.5) {
      const cu = linear(ctx, cx - 3, -ch * 0.5, cx + 3, ch * 0.5, [[0, '#fef3c7'], [0.45, '#d97706'], [1, '#78350f']]);
      plate(ctx, cx - 3.2, -ch * 0.5, 6.4, ch, 3, cu, '#451a03', 0.7);
    }
    const cur = item.current ?? 6;
    print(ctx, cur >= 0 ? 'S' : 'N', -cw * 0.44, 0, '#93c5fd', 9.5, 'center', FONT_MONO, 800);
    print(ctx, cur >= 0 ? 'N' : 'S', cw * 0.44, 0, '#fca5a5', 9.5, 'center', FONT_MONO, 800);
    drawPillBadge(ctx, `Bobin · ${cur} A`, 0, ch * 0.5 + 14, { dark, color: '#f59e0b', size: 10, mono: true, selected });
  } else if (item.type === 'plate') {
    ctx.rotate((item.angle || 0) * Math.PI / 180);
    const pw = 14;
    const ph = 116;
    const pos = (item.q ?? 5) >= 0;
    const col = pos ? '#ef4444' : '#3b82f6';
    if (selected) selectionRing(ctx, -pw * 0.5, -ph * 0.5, pw, ph, 4, dark);
    plate(ctx, -pw * 0.5, -ph * 0.5, pw, ph, 3.5, linear(ctx, -pw * 0.5, 0, pw * 0.5, 0, [[0, shadeColor(col, 24)], [0.5, col], [1, shadeColor(col, -25)]]), '#e2e8f0', 1.1);
    for (let py = -ph * 0.36; py <= ph * 0.36; py += ph * 0.18) {
      print(ctx, pos ? '+' : '−', 0, py, '#ffffff', 10.5, 'center', FONT_MONO, 800);
    }
    drawPillBadge(ctx, `${pos ? '+' : ''}${item.q ?? 5} µC`, 0, ph * 0.5 + 14, { dark, color: col, size: 10, mono: true, selected });
  } else {
    const positive = item.type === 'charge_pos';
    const wire = item.type === 'wire';
    const r = wire ? 17.5 : 18.5;
    if (selected) {
      disk(ctx, 0, 0, r + 6.5, withAlpha(themePal.selection, 0.26));
      disk(ctx, 0, 0, r + 4, null, themePal.selection, 1.8);
    }
    if (wire) {
      // Copper current-carrying conductor cross-section with dark outer insulation sleeve
      disk(ctx, 0, 0, r + 10, 'rgba(56, 189, 248, 0.14)');
      disk(ctx, 0, 2.2, r, dark ? 'rgba(2, 6, 23, 0.46)' : 'rgba(15, 23, 42, 0.20)');
      disk(ctx, 0, 0, r, '#1e293b', dark ? '#94a3b8' : '#0f172a', 1.5);
      const copper = ctx.createRadialGradient(-4.5, -5, 1, 0, 0, r * 0.78);
      copper.addColorStop(0, '#fef3c7');
      copper.addColorStop(0.38, '#f59e0b');
      copper.addColorStop(0.82, '#b45309');
      copper.addColorStop(1, '#78350f');
      disk(ctx, 0, 0, r * 0.78, copper, '#451a03', 0.9);
      const cur = item.current ?? 0;
      if (cur > 0) {
        disk(ctx, 0, 0, 4.4, '#0f172a');
        disk(ctx, -1, -1, 1.4, '#e2e8f0');
      } else if (cur < 0) {
        ctx.lineCap = 'round';
        stroke(ctx, '#0f172a', 2.8, [[-5.6, -5.6], [5.6, 5.6]]);
        stroke(ctx, '#0f172a', 2.8, [[5.6, -5.6], [-5.6, 5.6]]);
      } else {
        print(ctx, '0', 0, 0.5, '#0f172a', 11, 'center', FONT_MONO, 800);
      }
    } else {
      const col = item.q === 0 ? '#64748b' : positive ? '#ef4444' : '#3b82f6';
      const sym = item.q === 0 ? '0' : positive ? '+' : '−';
      drawParticleDot(ctx, 0, 0, r, col, {
        dark,
        glow: item.q !== 0,
        glowScale: 2.1,
        glowAlpha: dark ? 0.34 : 0.22,
        label: sym,
        fontSize: 18,
      });
    }
    const signStr = !wire && item.q > 0 ? '+' : '';
    const badgeText = wire ? `I = ${item.current} A` : `${signStr}${item.q} µC`;
    const badgeCol = wire ? '#f59e0b' : positive ? '#ef4444' : '#3b82f6';
    drawPillBadge(ctx, badgeText, 0, r + 14, {
      dark,
      color: badgeCol,
      size: 10.5,
      mono: true,
      padX: 7,
      padY: 2.8,
      selected,
    });
  }
  ctx.restore();
}

export function drawMechanicalBlock(ctx, x, y, size, color, selected, pal = null, angle = 0) {
  const themePal = pal || getSandbox2DPalette();
  const dark = !themePal.light;
  const half = size * 0.5;
  const radius = clamp(size * 0.16, 5, 10);
  ctx.save();
  ctx.translate(x, y);
  if (angle) ctx.rotate(angle);

  // Tactile cast shadow (matches LabCanvas2D.drawBlock)
  plate(ctx, -half + 1.5, -half + 4.2, size, size, radius, dark ? 'rgba(2, 6, 23, 0.45)' : 'rgba(15, 23, 42, 0.20)');
  if (selected) selectionRing(ctx, -half, -half, size, size, radius, dark);

  const grad = linear(ctx, 0, -half, 0, half, [
    [0, shadeColor(color, 18)],
    [0.44, color],
    [1, shadeColor(color, -28)],
  ]);
  plate(ctx, -half, -half, size, size, radius, grad);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-half, -half, size, size, radius);
  ctx.clip();
  const steelPat = getTexturePattern(ctx, 'steel');
  if (steelPat) {
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = steelPat;
    ctx.fillRect(-half, -half, size, size);
    ctx.globalAlpha = 1;
  }
  // Top rounded specular chamfer bar
  const pad = Math.max(3, size * 0.08);
  const bevH = Math.max(4, size * 0.17);
  plate(ctx, -half + pad, -half + 2.8, size - pad * 2, bevH, Math.min(4.5, bevH * 0.45), 'rgba(255, 255, 255, 0.30)');
  // Bottom Fresnel bounce rim
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(-half + pad, half - 2.8, size - pad * 2, 1.5);
  ctx.restore();

  // Outer machined border
  plate(ctx, -half, -half, size, size, radius, null, dark ? 'rgba(255, 255, 255, 0.42)' : shadeColor(color, -40), 1.55);

  // Four corner rivets
  if (size >= 30) {
    const rOff = half - 5.6;
    for (const rx of [-rOff, rOff]) {
      for (const ry of [-rOff, rOff]) {
        disk(ctx, rx, ry + 0.5, 1.7, 'rgba(15, 23, 42, 0.32)');
        disk(ctx, rx - 0.3, ry - 0.25, 1.2, 'rgba(255, 255, 255, 0.48)');
      }
    }
  }
  ctx.restore();
}

export function drawMechanicalRamp(ctx, x, y, width, rise, selected, pal = null) {
  const themePal = pal || getSandbox2DPalette();
  const dark = !themePal.light;
  const crestY = y - rise;
  const face = [[x, y], [x, crestY], [x + width, y]];

  ctx.save();
  ctx.shadowColor = dark ? 'rgba(2, 6, 23, 0.52)' : 'rgba(15, 23, 42, 0.18)';
  ctx.shadowOffsetY = 5;
  ctx.shadowBlur = 12;
  shape(ctx, face, dark ? '#1e293b' : '#94a3b8');
  ctx.restore();

  ctx.save();
  const steel = linear(ctx, x, crestY, x + width * 0.45, y, dark
    ? [[0, '#64748b'], [0.42, '#475569'], [1, '#1e293b']]
    : [[0, '#e2e8f0'], [0.45, '#cbd5e1'], [1, '#94a3b8']]);
  shape(ctx, face, steel, selected ? themePal.selection : (dark ? '#94a3b8' : '#475569'), selected ? 2.2 : 1.35);

  // Brushed steel overlay & subtle diagonal drafting hatch
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x, crestY); ctx.lineTo(x + width, y); ctx.closePath();
  ctx.clip();
  const steelPat = getTexturePattern(ctx, 'steel');
  if (steelPat) {
    ctx.globalAlpha = dark ? 0.18 : 0.24;
    ctx.fillStyle = steelPat;
    ctx.fillRect(x, crestY, width, rise);
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(15, 23, 42, 0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let hx = x - rise; hx < x + width; hx += 14) {
    ctx.moveTo(hx, y);
    ctx.lineTo(hx + rise, crestY);
  }
  ctx.stroke();
  ctx.restore();

  // Structural recessed weight-relief gusset on larger ramps
  if (rise > 42 && width > 110) {
    const insetFace = [[x + 14, y - 16], [x + 14, crestY + 34], [x + width * 0.62, y - 16]];
    const cavity = linear(ctx, x, crestY, x + width * 0.4, y, dark
      ? [[0, '#0f172a'], [1, '#1e293b']]
      : [[0, '#b8c7d4'], [1, '#d9e3ec']]);
    shape(ctx, insetFace, cavity, dark ? 'rgba(148, 163, 184, 0.26)' : 'rgba(51, 65, 85, 0.28)', 1.0);
    screw(ctx, x + 8, crestY + 14, 2.5, !dark);
    screw(ctx, x + 8, y - 8, 2.5, !dark);
    screw(ctx, x + width * 0.69, y - 8, 2.5, !dark);
  }

  // Angle indicator wedge arc at bottom-right vertex
  if (rise > 18 && width > 56) {
    const theta = Math.atan2(rise, width);
    const arcR = clamp(Math.min(width * 0.22, 46), 18, 46);
    ctx.fillStyle = withAlpha('#f59e0b', dark ? 0.22 : 0.18);
    ctx.beginPath();
    ctx.moveTo(x + width, y);
    ctx.arc(x + width, y, arcR, Math.PI, Math.PI + theta, false);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = dark ? '#fbbf24' : '#d97706';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.arc(x + width, y, arcR, Math.PI, Math.PI + theta, false);
    ctx.stroke();
  }

  // Hardened polished sliding rail lip along slope hypotenuse
  stroke(ctx, dark ? '#0f172a' : '#334155', 4.2, [[x, crestY + 1.8], [x + width, y + 1.8]]);
  stroke(ctx, selected ? '#fde68a' : (dark ? '#e2e8f0' : '#f8fafc'), 1.9, [[x, crestY], [x + width, y]]);
  ctx.restore();
}

/** Realistic dual-pass 3D-shaded helical coil spring matching LabCanvas2D.drawSpring. */
export function drawSpring(ctx, x, y, endX, endY, selected = false, pal = null) {
  const themePal = pal || getSandbox2DPalette();
  const dark = !themePal.light;
  const dx = endX - x;
  const dy = endY - y;
  const length = Math.hypot(dx, dy);
  if (length < 8) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Machined wall/anchor bracket plate
  plate(ctx, -10, -13, 18, 26, 4.5,
    linear(ctx, -10, -13, 8, 13, dark ? [[0, '#475569'], [1, '#1e293b']] : [[0, '#cbd5e1'], [1, '#64748b']]),
    selected ? themePal.selection : (dark ? '#94a3b8' : '#334155'),
    selected ? 1.7 : 1.15
  );
  screw(ctx, -1, 0, 3.6, !dark);

  const coils = 10;
  const amp = Math.min(11, length * 0.14);
  const lead = Math.min(15, length * 0.13);
  const span = Math.max(4, length - lead * 2);
  const coilTilt = Math.min(span / (coils * 4.2), amp * 0.26);
  const wireW = clamp(amp * 0.34, 2.3, 3.8);

  const ptAt = (u, yOff = 0) => {
    const th = u * coils * UNIT;
    return [lead + u * span - Math.cos(th) * coilTilt + coilTilt, Math.sin(th) * amp + yOff, Math.cos(th)];
  };

  const drawHalf = (front, yOff = 0) => {
    const steps = coils * 14;
    ctx.beginPath();
    let active = false;
    for (let i = 0; i <= steps; i++) {
      const [px, py, pz] = ptAt(i / steps, yOff);
      if (front ? pz >= -0.06 : pz <= 0.06) {
        if (!active) { ctx.moveTo(px, py); active = true; }
        else ctx.lineTo(px, py);
      } else {
        active = false;
      }
    }
    ctx.stroke();
  };

  // Cast shadow
  ctx.strokeStyle = dark ? 'rgba(2, 6, 23, 0.44)' : 'rgba(15, 23, 42, 0.18)';
  ctx.lineWidth = wireW + 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.lineTo(lead, 3);
  for (let i = 1; i <= coils * 10; i++) {
    const [px, py] = ptAt(i / (coils * 10), 3);
    ctx.lineTo(px, py);
  }
  ctx.lineTo(length, 3);
  ctx.stroke();

  const rearCol = selected ? '#b45309' : (dark ? '#475569' : '#334155');
  const frontGrad = linear(ctx, 0, -amp, 0, amp, selected
    ? [[0, '#fef3c7'], [0.45, '#f59e0b'], [1, '#92400e']]
    : [[0, '#f8fafc'], [0.42, dark ? '#cbd5e1' : '#64748b'], [1, dark ? '#64748b' : '#334155']]);

  // Straight lead wires
  stroke(ctx, rearCol, wireW * 0.9, [[0, 0], [lead, 0]]);
  stroke(ctx, rearCol, wireW * 0.9, [[lead + span, 0], [length, 0]]);

  // Rear receding helix half-turns
  ctx.strokeStyle = rearCol;
  ctx.lineWidth = wireW * 0.88;
  drawHalf(false, 0);

  // Foreground cylindrical steel half-turns
  ctx.strokeStyle = frontGrad;
  ctx.lineWidth = wireW;
  drawHalf(true, 0);

  // Crisp top specular ridge
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.lineWidth = Math.max(0.85, wireW * 0.28);
  drawHalf(true, -0.8);

  // End mounting eyelets
  for (const ex of [0, length]) {
    disk(ctx, ex, 0, 3.1, dark ? '#0f172a' : '#f8fafc', selected ? '#f59e0b' : (dark ? '#cbd5e1' : '#475569'), 1.55);
  }
  ctx.restore();
}

export function drawTankLiquid(ctx, left, level, right, bottom, tintTop, tintBottom, rimColor, opts = {}) {
  if (bottom <= level) return;
  const width = right - left;
  const depth = bottom - level;
  const t = opts.time || 0;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, level, width, depth);
  ctx.clip();

  ctx.fillStyle = linear(ctx, left, level, left, bottom, [
    [0, tintTop],
    [0.52, tintBottom],
    [1, tintBottom],
  ]);
  ctx.fillRect(left, level, width, depth);

  // Side cylindrical glass refractive bands
  const sideRefl = linear(ctx, left, 0, right, 0, [
    [0, 'rgba(224, 242, 254, 0.34)'],
    [0.05, 'rgba(56, 189, 248, 0.08)'],
    [0.16, 'rgba(255, 255, 255, 0.16)'],
    [0.45, 'rgba(255, 255, 255, 0)'],
    [0.86, 'rgba(255, 255, 255, 0.08)'],
    [0.97, 'rgba(224, 242, 254, 0.28)'],
    [1, 'rgba(15, 23, 42, 0.24)'],
  ]);
  ctx.fillStyle = sideRefl;
  ctx.fillRect(left, level, width, depth);

  // Refractive bottom caustic glow ribbon (matches LabCanvas2D.drawGlassBeaker)
  if (depth > 22 && width > 40) {
    const cx = left + width * (0.52 + Math.sin(t * 0.9) * 0.04);
    const cGrad = ctx.createRadialGradient(cx, bottom - 6, 4, cx, bottom - 6, width * 0.44);
    cGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
    cGrad.addColorStop(0.6, 'rgba(224, 242, 254, 0.08)');
    cGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.ellipse(cx, bottom - 6, width * 0.42, Math.min(18, depth * 0.28), 0, 0, UNIT);
    ctx.fill();
  }

  // Bright subsurface meniscus wash
  const meniscusWash = linear(ctx, 0, level, 0, level + 16, [
    [0, 'rgba(224, 242, 254, 0.42)'],
    [0.35, 'rgba(186, 230, 253, 0.12)'],
    [1, 'rgba(186, 230, 253, 0)'],
  ]);
  ctx.fillStyle = meniscusWash;
  ctx.fillRect(left, level, width, Math.min(16, depth));
  ctx.restore();

  // Perspective surface meniscus ellipse & crisp front rim
  const ry = clamp(opts.meniscusRy ?? Math.min(7, width * 0.015), 2.5, 8);
  ctx.save();
  ctx.fillStyle = withAlpha(rimColor || '#38bdf8', 0.28);
  ctx.beginPath();
  ctx.ellipse(left + width * 0.5, level, Math.max(1, width * 0.5), ry, 0, 0, UNIT);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  stroke(ctx, rimColor || '#38bdf8', 1.6, [[left + 1, level], [right - 1, level]]);
  ctx.restore();
}

export function drawTankFrame(ctx, left, top, right, bottom, closed = false, pal = null) {
  const themePal = pal || getSandbox2DPalette();
  const dark = closed || !themePal.light;
  const w = right - left;
  const h = bottom - top;
  ctx.save();

  if (closed) {
    // Machined brushed-aluminum frame for the top-down ripple tank
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const sides = [[left, top], [left, bottom], [right, bottom], [right, top], [left, top]];
    stroke(ctx, 'rgba(2, 6, 23, 0.55)', 14, sides.map(([x, y]) => [x, y + 2]));
    stroke(ctx, '#1e293b', 11.5, sides);
    stroke(ctx, '#94a3b8', 8, sides);
    stroke(ctx, '#334155', 5.2, sides);
    stroke(ctx, 'rgba(224, 242, 254, 0.52)', 1.25, [
      [left + 2.5, top + 2.5], [right - 2.5, top + 2.5],
    ]);
    for (const sx of [left, right]) for (const sy of [top, bottom]) screw(ctx, sx, sy, 3.6, false);
    // Subtle ripple tank top edge metric marks (40 px = 1 m)
    for (let x = left + 40; x < right - 24; x += 20) {
      const major = (x - left) % 80 === 0;
      stroke(ctx, major ? 'rgba(241, 245, 249, 0.65)' : 'rgba(148, 163, 184, 0.32)', 0.9, [
        [x, top - 3.5], [x, top + (major ? 2.8 : 0.8)],
      ]);
    }
    ctx.restore();
    return;
  }

  // Open-top borosilicate graduated glass tank (matches LabCanvas2D.drawGlassBeaker)
  const glare = linear(ctx, left + 7, 0, left + 26, 0, [
    [0, 'rgba(255, 255, 255, 0.36)'],
    [1, 'rgba(255, 255, 255, 0)'],
  ]);
  ctx.fillStyle = glare;
  ctx.fillRect(left + 7, top + 10, 18, h - 22);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.fillRect(left + 29, top + 14, 3, h - 30);

  // Subtle right internal reflection strip
  ctx.fillStyle = 'rgba(224, 242, 254, 0.14)';
  ctx.fillRect(right - 13, top + 12, 6, h - 26);

  // Thick borosilicate base rim glow
  stroke(ctx, dark ? 'rgba(224, 242, 254, 0.34)' : 'rgba(255, 255, 255, 0.85)', 2.8, [
    [left + 12, bottom - 3], [right - 12, bottom - 3],
  ]);

  // U-shaped glass wall outline with flared pouring lips
  const glassStroke = dark ? 'rgba(226, 232, 240, 0.82)' : 'rgba(30, 41, 59, 0.78)';
  ctx.strokeStyle = dark ? 'rgba(56, 189, 248, 0.20)' : 'rgba(15, 23, 42, 0.12)';
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const traceWall = () => {
    ctx.beginPath();
    ctx.moveTo(left - 7, top - 2);
    ctx.lineTo(left, top + 5);
    ctx.lineTo(left, bottom - 12);
    ctx.quadraticCurveTo(left, bottom, left + 12, bottom);
    ctx.lineTo(right - 12, bottom);
    ctx.quadraticCurveTo(right, bottom, right, bottom - 12);
    ctx.lineTo(right, top + 5);
    ctx.lineTo(right + 7, top - 2);
  };
  traceWall();
  ctx.stroke();

  ctx.strokeStyle = glassStroke;
  ctx.lineWidth = 3.2;
  traceWall();
  ctx.stroke();

  // Graduated depth/height tick marks along right glass wall (48 px = 0.10 m)
  const pxPer5Cm = 24;
  for (let i = 1; bottom - i * pxPer5Cm > top + 18; i++) {
    const ty = bottom - i * pxPer5Cm;
    const major = i % 2 === 0;
    stroke(
      ctx,
      dark ? (major ? 'rgba(226, 232, 240, 0.68)' : 'rgba(226, 232, 240, 0.30)')
           : (major ? 'rgba(15, 23, 42, 0.60)' : 'rgba(15, 23, 42, 0.26)'),
      major ? 1.3 : 0.85,
      [[right - 4, ty], [right - (major ? 18 : 10), ty]]
    );
    if (major && i % 4 === 0) {
      print(ctx, `${(i * 0.05).toFixed(1)} m`, right - 22, ty, dark ? 'rgba(226, 232, 240, 0.72)' : 'rgba(30, 41, 59, 0.70)', 8.5, 'right', FONT_MONO, 600);
    }
  }
  ctx.restore();
}

export function drawMeter(ctx, x, y, width, height, title, value, unitColor, opts = {}) {
  const darkBoard = opts.dark !== false;
  ctx.save();
  ctx.translate(x + width * 0.5, y + height * 0.5);
  instrumentChassis(
    ctx,
    width,
    height,
    false,
    darkBoard ? '#334155' : '#ffffff',
    darkBoard ? '#1e293b' : '#eef3f2',
    darkBoard ? '#0f172a' : '#d5e1de',
    darkBoard,
    11
  );
  screw(ctx, -width * 0.5 + 8, -height * 0.5 + 8, 2.3, !darkBoard);
  screw(ctx, width * 0.5 - 8, -height * 0.5 + 8, 2.3, !darkBoard);

  if (opts.dial) {
    const r = Math.min(height * 0.36, 22);
    drawMiniAnalogDial(ctx, -width * 0.5 + r + 11, 5, r, opts.dial.value, opts.dial.max, unitColor, true, false);
    const rx = r * 0.5 + 4;
    const rw = width - r * 2 - 22;
    print(ctx, title, rx, -height * 0.26, darkBoard ? '#cbd5e1' : '#334155', Math.min(11, height * 0.17), 'center', FONT_SANS, 700);
    oledScreen(ctx, value, rx, height * 0.12, Math.max(44, rw), height * 0.42, unitColor);
  } else {
    print(ctx, title, 0, -height * 0.26, darkBoard ? '#e2e8f0' : '#1e293b', Math.min(12.5, height * 0.19), 'center', FONT_SANS, 700);
    oledScreen(ctx, value, 0, height * 0.12, width - 18, height * 0.44, unitColor);
  }

  // Power status indicator LED
  disk(ctx, width * 0.5 - 9, height * 0.5 - 8, 3.2, withAlpha(unitColor, 0.30));
  disk(ctx, width * 0.5 - 9, height * 0.5 - 8, 1.9, unitColor);
  ctx.restore();
}

export function drawWaveActuator(ctx, x, y, selected, label, phase = 0) {
  ctx.save();
  ctx.translate(x, y);
  // Subtle expanding pulse emission ring
  const pulse = (phase % 1 + 1) % 1;
  disk(ctx, 0, 0, 14 + pulse * 14, null, withAlpha(selected ? '#fbbf24' : '#5eead4', (1 - pulse) * 0.55), 1.4);

  disk(ctx, 0, 2.5, 15.5, 'rgba(2, 6, 23, 0.55)');
  if (selected) {
    disk(ctx, 0, 0, 20.5, 'rgba(251, 191, 36, 0.28)');
  }
  const steel = linear(ctx, -12, -12, 12, 12, [
    [0, '#f1f5f9'], [0.32, '#64748b'], [0.58, '#1e293b'], [0.86, '#94a3b8'], [1, '#334155'],
  ]);
  disk(ctx, 0, 0, 14.8, selected ? '#fbbf24' : '#94a3b8');
  disk(ctx, 0, 0, 13.1, steel);
  disk(ctx, 0, 0, 9.2, '#09131f');
  const core = ctx.createRadialGradient(-2, -2, 0.8, 0, 0, 7.6);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.35, selected ? '#fde68a' : '#5eead4');
  core.addColorStop(1, selected ? '#d97706' : '#0d9488');
  disk(ctx, 0, 0, 7.3, core);
  print(ctx, label, 0, 0.4, '#042f2e', 7.8, 'center', FONT_MONO, 800);
  ctx.restore();
}

export function drawProbeTip(ctx, x, y, color = '#fbbf24') {
  ctx.save();
  disk(ctx, x, y, 13, withAlpha(color, 0.16), withAlpha(color, 0.55), 1);
  stroke(ctx, withAlpha(color, 0.65), 0.9, [[x - 16, y], [x - 9, y]]);
  stroke(ctx, withAlpha(color, 0.65), 0.9, [[x + 9, y], [x + 16, y]]);
  stroke(ctx, withAlpha(color, 0.65), 0.9, [[x, y - 16], [x, y - 9]]);
  stroke(ctx, withAlpha(color, 0.65), 0.9, [[x, y + 9], [x, y + 16]]);
  disk(ctx, x + 1, y + 2, 7.8, 'rgba(2, 6, 23, 0.45)');
  const rim = linear(ctx, x - 6, y - 6, x + 6, y + 6, [[0, '#f8fafc'], [0.35, color], [1, '#1e293b']]);
  disk(ctx, x, y, 7.2, '#0f172a');
  disk(ctx, x, y, 5.8, rim);
  disk(ctx, x - 1, y - 1, 2.2, '#ffffff');
  ctx.restore();
}

const SAMPLE_FINISH = {
  cork: ['#f3d5a5', '#c89b62', '#8c6239', '#5c3d1e'],
  wood: ['#d9ad7c', '#9a6133', '#593318', '#451a03'],
  ice: ['#f0f9ff', '#bae6fdcc', '#7dd3fcb0', '#0284c7'],
  brick: ['#f29e84', '#b94a36', '#7c2d1e', '#45140c'],
  aluminum: ['#f1f5f9', '#cbd5e1', '#64748b', '#334155'],
  iron: ['#94a3b8', '#475569', '#1e293b', '#0f172a'],
  copper: ['#fed7aa', '#d97745', '#9a3412', '#5c1d0a'],
  gold: ['#fef9c3', '#eab308', '#a16207', '#713f12'],
};

export function drawMaterialSample(ctx, x, y, size, material, selected) {
  const half = size * 0.5;
  const radius = clamp(size * 0.12, 3, 8);
  const [light, body, dark, border] = SAMPLE_FINISH[material] || SAMPLE_FINISH.iron;
  ctx.save();
  ctx.translate(x, y);

  // Subtle drop shadow
  plate(ctx, -half + 1.5, -half + 3.5, size, size, radius, 'rgba(15, 23, 42, 0.24)');
  if (selected) selectionRing(ctx, -half, -half, size, size, radius, true);

  const face = linear(ctx, -half, -half, half, half, [[0, light], [0.28, body], [0.76, body], [1, dark]]);
  plate(ctx, -half, -half, size, size, radius, face);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-half + 1, -half + 1, size - 2, size - 2, Math.max(1, radius - 1));
  ctx.clip();

  if (material === 'wood') {
    const oakPat = getTexturePattern(ctx, 'oak');
    if (oakPat) {
      ctx.globalAlpha = 0.52;
      ctx.fillStyle = oakPat;
      ctx.fillRect(-half, -half, size, size);
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = 0.28;
      for (let i = 0; i < 14; i++) {
        const py = half * (0.14 * i - 0.9);
        ctx.beginPath();
        ctx.moveTo(-half, py);
        ctx.bezierCurveTo(-half * 0.35, py + Math.sin(i * 1.1) * half * 0.28, half * 0.38, py + Math.cos(i) * half * 0.24, half, py - half * 0.1);
        ctx.strokeStyle = i % 2 === 0 ? light : dark;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  } else if (material === 'ice') {
    // Crystalline internal facets & trapped micro-bubbles
    shape(ctx, [[-half, -half], [half * 0.2, -half], [-half * 0.35, half * 0.45], [-half, half * 0.1]], 'rgba(255, 255, 255, 0.34)');
    stroke(ctx, 'rgba(255, 255, 255, 0.78)', 1.15, [[-half * 0.7, -half * 0.48], [-half * 0.2, -half * 0.32], [-half * 0.34, half * 0.4], [half * 0.28, half * 0.68]]);
    stroke(ctx, 'rgba(224, 242, 254, 0.65)', 0.95, [[half * 0.64, -half * 0.62], [half * 0.22, -half * 0.18], [half * 0.46, half * 0.24]]);
    disk(ctx, -half * 0.25, half * 0.34, 2.2, 'rgba(255, 255, 255, 0.62)');
    disk(ctx, half * 0.30, -half * 0.28, 1.5, 'rgba(255, 255, 255, 0.55)');
    disk(ctx, half * 0.08, half * 0.12, 1.2, 'rgba(255, 255, 255, 0.52)');
  } else {
    const steelPat = getTexturePattern(ctx, 'steel');
    if (steelPat) {
      ctx.globalAlpha = material === 'gold' ? 0.16 : 0.26;
      ctx.fillStyle = steelPat;
      ctx.fillRect(-half, -half, size, size);
      ctx.globalAlpha = 1;
    }
    // Crisp brushed sheen diagonal bar
    stroke(ctx, 'rgba(255, 255, 255, 0.28)', Math.max(4, size * 0.16), [[-half, -half * 0.35], [half * 0.35, -half]]);
  }

  // Top bevel chamfer strip
  const pad = Math.max(2.5, size * 0.07);
  plate(ctx, -half + pad, -half + 2.2, size - pad * 2, Math.max(3, size * 0.14), 2.5, 'rgba(255, 255, 255, 0.32)');
  ctx.restore();

  plate(ctx, -half, -half, size, size, radius, null, selected ? '#fbbf24' : border, selected ? 1.8 : 1.3);
  ctx.restore();
}

export function drawFieldCompassFace(ctx, radius = 23) {
  ctx.save();
  // Elevation shadow (matches LabCanvas2D.drawAnalogGauge bezel)
  disk(ctx, 0, 2.5, radius + 3.2, 'rgba(15, 23, 42, 0.30)');
  const bezel = linear(ctx, 0, -radius - 3, 0, radius + 3, [[0, '#64748b'], [0.45, '#334155'], [1, '#0f172a']]);
  disk(ctx, 0, 0, radius + 3, bezel, '#0f172a', 0.9);
  // Subtle brass inner ring
  disk(ctx, 0, 0, radius + 0.6, null, '#d97706', 1.1);
  // Crisp ivory dial plate
  const dial = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, 2, 0, 0, radius);
  dial.addColorStop(0, '#ffffff');
  dial.addColorStop(0.75, '#f1f5f9');
  dial.addColorStop(1, '#cbd5e1');
  disk(ctx, 0, 0, radius - 0.5, dial);

  for (let i = 0; i < 24; i++) {
    const a = (i * UNIT) / 24;
    const cardinal = i % 6 === 0;
    const mid = i % 3 === 0 && !cardinal;
    const r1 = radius * (cardinal ? 0.64 : mid ? 0.72 : 0.78);
    const r2 = radius * 0.90;
    stroke(
      ctx,
      cardinal ? '#0f172a' : '#64748b',
      cardinal ? 1.3 : 0.75,
      [[Math.cos(a) * r1, Math.sin(a) * r1], [Math.cos(a) * r2, Math.sin(a) * r2]]
    );
  }
  ctx.restore();
}

export function drawRadiationSource(ctx, x, y, beamColor, selected) {
  ctx.save();
  ctx.translate(x, y);
  const w = 78;
  const h = 52;
  plate(ctx, -w * 0.5 + 2, -h * 0.5 + 4, w, h, 8, 'rgba(2, 6, 23, 0.58)');
  if (selected) selectionRing(ctx, -w * 0.5, -h * 0.5, w, h, 8, true);

  const body = linear(ctx, 0, -h * 0.5, 0, h * 0.5, [[0, '#475569'], [0.35, '#1e293b'], [1, '#0b1220']]);
  plate(ctx, -w * 0.5, -h * 0.5, w, h, 8, body, selected ? '#fbbf24' : '#64748b', 1.3);
  plate(ctx, -w * 0.5 + 4, -h * 0.5 + 2.2, w - 8, 3.5, 1.8, 'rgba(255, 255, 255, 0.22)');

  // Cooling fins
  for (let fx = -30; fx <= 4; fx += 5.6) {
    stroke(ctx, 'rgba(2, 6, 23, 0.70)', 2.1, [[fx, -17], [fx, 17]]);
    stroke(ctx, 'rgba(203, 213, 225, 0.22)', 0.75, [[fx + 1.5, -17], [fx + 1.5, 17]]);
  }
  // Machined brass optical barrel
  const barrel = linear(ctx, 0, -13, 0, 13, [[0, '#e2e8f0'], [0.28, '#94a3b8'], [0.64, '#334155'], [1, '#64748b']]);
  plate(ctx, 16, -13, 22, 26, 4, barrel, '#0f172a', 1);
  const collar = linear(ctx, 0, -15, 0, 15, [[0, '#fde68a'], [0.45, '#d97706'], [1, '#78350f']]);
  plate(ctx, 32, -15, 7, 30, 2.5, collar, '#451a03', 0.9);
  if (beamColor) {
    const glow = ctx.createRadialGradient(40, 0, 1, 40, 0, 16);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.35, beamColor);
    glow.addColorStop(1, withAlpha(beamColor, 0));
    disk(ctx, 40, 0, 16, glow);
  }
  plate(ctx, 37, -10, 4.2, 20, 2, beamColor || '#1e293b');
  screw(ctx, -31, -19, 2.2, false);
  screw(ctx, -31, 19, 2.2, false);
  disk(ctx, 11, -18, 4.2, withAlpha(beamColor ? '#34d399' : '#64748b', 0.30));
  disk(ctx, 11, -18, 2.3, beamColor ? '#34d399' : '#475569');
  ctx.restore();
}

const CATHODE_TINT = {
  sodium: ['#fef08a', '#d97706'],
  cesium: ['#fde68a', '#b45309'],
  zinc: ['#bae6fd', '#0284c7'],
  platinum: ['#f8fafc', '#64748b'],
};

export function drawVacuumTube(ctx, x, y, selected, metal = 'sodium') {
  const [catHi, catLo] = CATHODE_TINT[metal] || CATHODE_TINT.sodium;
  ctx.save();
  ctx.translate(x, y);
  const edge = selected ? '#fbbf24' : '#7dd3fc';

  // Cast shadow under insulated bench cradle
  plate(ctx, -70, 28, 144, 24, 7, 'rgba(2, 6, 23, 0.56)');
  if (selected) selectionRing(ctx, -68, -36, 136, 86, 16, true);

  // Anodized cradle base
  plate(ctx, -68, 24, 136, 25, 6,
    linear(ctx, 0, 24, 0, 49, [[0, '#334155'], [0.45, '#1e293b'], [1, '#0f172a']]),
    selected ? '#fbbf24' : '#64748b',
    1.2
  );
  for (const px of [-58, 58]) screw(ctx, px, 39, 2.6, false);
  print(ctx, 'KATOT', -42, 36.5, '#cbd5e1', 7, 'center', FONT_MONO, 650);
  print(ctx, 'ANOT', 42, 36.5, '#cbd5e1', 7, 'center', FONT_MONO, 650);

  // Evacuated quartz-glass tube envelope
  const glass = linear(ctx, 0, -36, 0, 36, [
    [0, 'rgba(224, 242, 254, 0.36)'],
    [0.14, 'rgba(56, 189, 248, 0.14)'],
    [0.48, 'rgba(15, 23, 42, 0.62)'],
    [0.84, 'rgba(30, 58, 86, 0.26)'],
    [1, 'rgba(186, 230, 253, 0.34)'],
  ]);
  plate(ctx, -64, -35, 128, 70, 24, glass, edge, 1.65);

  // Stainless end-cap ferrules
  const steel = linear(ctx, 0, -24, 0, 24, [
    [0, '#e2e8f0'], [0.24, '#94a3b8'], [0.54, '#334155'], [0.82, '#64748b'], [1, '#cbd5e1'],
  ]);
  for (const px of [-71, 57]) {
    plate(ctx, px, -24, 14, 48, 5, steel, '#64748b', 1.1);
  }
  // Curved cathode emitter plate (metal-specific sheen)
  plate(ctx, -56, -23, 7, 46, 3, linear(ctx, 0, -23, 0, 23, [[0, catHi], [1, catLo]]), '#fef3c7', 0.9);
  // Collector anode electrode
  plate(ctx, 49, -23, 7, 46, 3, linear(ctx, 0, -23, 0, 23, [[0, '#7dd3fc'], [1, '#0369a1']]), '#e0f2fe', 0.85);
  // Top dual specular quartz glass reflection bands
  stroke(ctx, 'rgba(255, 255, 255, 0.44)', 3.2, [[-44, -24], [44, -24]]);
  stroke(ctx, 'rgba(224, 242, 254, 0.22)', 1.3, [[-38, -19], [36, -19]]);
  ctx.restore();
}

export function drawFurnaceAperture(ctx, x, y, temperature) {
  ctx.save();
  ctx.translate(x, y);
  const t = clamp((temperature - 1000) / 6800, 0, 1);
  const coreHue = 12 + 34 * t;
  const coreLight = 28 + 68 * t;

  // Ambient Planck thermal bloom outside furnace port
  const bloom = ctx.createRadialGradient(0, 0, 14, 0, 0, 62);
  bloom.addColorStop(0, `hsla(${coreHue + 6}, 98%, ${Math.min(96, coreLight + 8)}%, ${(0.22 + t * 0.46).toFixed(3)})`);
  bloom.addColorStop(0.55, `hsla(${coreHue}, 94%, ${Math.max(30, coreLight - 14)}%, ${(0.10 + t * 0.20).toFixed(3)})`);
  bloom.addColorStop(1, 'rgba(251, 146, 60, 0)');
  disk(ctx, 0, 0, 62, bloom);

  disk(ctx, 0, 3, 47, 'rgba(2, 6, 23, 0.64)');
  const steel = linear(ctx, -40, -40, 40, 40, [
    [0, '#e2e8f0'], [0.24, '#94a3b8'], [0.58, '#334155'], [1, '#94a3b8'],
  ]);
  disk(ctx, 0, 0, 46, steel, '#0f172a', 1.2);
  disk(ctx, 0, 0, 37.5, '#3b2f2f', '#1e293b', 1.1);
  disk(ctx, 0, 0, 34, '#11131a');

  const glow = ctx.createRadialGradient(-3, -4, 1, 0, 0, 32.5);
  glow.addColorStop(0, `hsl(${coreHue + 8}, 100%, ${Math.min(98, coreLight + 6)}%)`);
  glow.addColorStop(0.56, `hsl(${coreHue}, 95%, ${Math.max(18, coreLight - 18)}%)`);
  glow.addColorStop(0.88, `hsl(${Math.max(0, coreHue - 8)}, 88%, ${Math.max(10, coreLight - 42)}%)`);
  glow.addColorStop(1, '#140f14');
  disk(ctx, 0, 0, 32, glow);

  for (const sx of [-28, 28]) for (const sy of [-28, 28]) screw(ctx, sx, sy, 2.9, false);
  ctx.restore();
}

const PREVIEW_DARK_PAL = {
  themeName: 'midnight',
  light: false,
  accent: '#14b8a6',
  selection: '#fbbf24',
  groundLine: '#64748b',
};

export function drawPulleySystem(ctx, pulley, blockA, blockB, selected = false, pal = null) {
  const themePal = pal || getSandbox2DPalette();
  const isDark = !themePal.light;
  const r = pulley.radius || 18;
  ctx.save();
  // Ropes first behind pulley wheel
  ctx.lineCap = 'round';
  const drawRope = (blk, sideSign) => {
    if (!blk) return;
    const tangentX = pulley.x + sideSign * r;
    const tangentY = pulley.y;
    stroke(ctx, 'rgba(15, 23, 42, 0.25)', 4, [[tangentX + 1, tangentY + 2], [blk.x + 1, blk.y - blk.size * 0.5 + 2]]);
    stroke(ctx, isDark ? '#e2e8f0' : '#475569', 2.2, [[tangentX, tangentY], [blk.x, blk.y - blk.size * 0.5]]);
  };
  if (blockA && blockB) {
    const leftA = blockA.x <= blockB.x;
    drawRope(blockA, leftA ? -1 : 1);
    drawRope(blockB, leftA ? 1 : -1);
  } else if (blockA) {
    stroke(ctx, isDark ? '#e2e8f0' : '#475569', 2.2, [[pulley.x, pulley.y], [blockA.x, blockA.y]]);
  }
  // Mounting bracket
  plate(ctx, pulley.x - 5, pulley.y - r - 10, 10, 14, 2, '#64748b', '#cbd5e1', 0.9);
  disk(ctx, pulley.x, pulley.y - r - 6, 2.2, '#e2e8f0');
  if (selected) disk(ctx, pulley.x, pulley.y, r + 6, 'rgba(251, 191, 36, 0.32)', '#fbbf24', 1.6);
  const rim = linear(ctx, pulley.x - r, pulley.y - r, pulley.x + r, pulley.y + r, [[0, '#e2e8f0'], [0.5, '#64748b'], [1, '#1e293b']]);
  disk(ctx, pulley.x, pulley.y, r, rim, selected ? '#fbbf24' : '#94a3b8', 1.4);
  disk(ctx, pulley.x, pulley.y, r * 0.72, isDark ? '#1e293b' : '#334155', '#94a3b8', 0.8);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    stroke(ctx, '#94a3b8', 1.3, [
      [pulley.x + Math.cos(a) * r * 0.66, pulley.y + Math.sin(a) * r * 0.66],
      [pulley.x - Math.cos(a) * r * 0.66, pulley.y - Math.sin(a) * r * 0.66],
    ]);
  }
  disk(ctx, pulley.x, pulley.y, 4.2, '#f59e0b', '#0f172a', 0.8);
  ctx.restore();
}

export function drawWaveShallowZone(ctx, zone, selected = false) {
  ctx.save();
  const grad = linear(ctx, zone.x, zone.y, zone.x + zone.w, zone.y + zone.h, [
    [0, 'rgba(45, 212, 191, 0.24)'],
    [0.5, 'rgba(20, 184, 166, 0.16)'],
    [1, 'rgba(13, 148, 136, 0.24)'],
  ]);
  plate(ctx, zone.x, zone.y, zone.w, zone.h, 6, grad, selected ? '#fbbf24' : 'rgba(94, 234, 212, 0.7)', selected ? 2.1 : 1.25);
  print(ctx, `Sığ (n=${(zone.n ?? 1.45).toFixed(2)})`, zone.x + zone.w * 0.5, zone.y + 13, '#ccfbf1', 9.5, 'center', FONT_MONO, 700);
  ctx.restore();
}

export function drawLabToolPreview(ctx, bench, type) {
  if (!ctx) return;
  ctx.save();
  ctx.translate(52, 42);
  if (bench === 'circuit') {
    ctx.scale(0.88, 0.88);
    drawCircuitInstrument(
      ctx,
      { type, x: 0, y: 0, voltage: 12, current: 0.3, closed: false, temp: 25, light: 60, rating: 1.0, capacitance: 220, vc: 6.4 },
      { i: 0.6, dv: 12, power: 2.2 },
      20,
      false,
      1,
      false,
      false,
      PREVIEW_DARK_PAL
    );
  } else if (bench === 'optics') {
    if (type === 'mirror_concave') drawConcaveMirror(ctx, 32, 66, false);
    else if (type === 'mirror_convex') drawConvexMirror(ctx, 32, 66, false);
    else drawOpticalMount(ctx, type, 32, false, type === 'filter' ? 'red' : undefined);
  } else if (bench === 'fields' && type !== 'compass') {
    ctx.scale(type === 'plate' ? 0.56 : 0.86, type === 'plate' ? 0.56 : 0.86);
    drawFieldApparatus(ctx, { type, x: 0, y: type === 'magnet' || type === 'coil' ? -4 : type === 'plate' ? 0 : -8, current: 6, q: type === 'charge_neg' ? -5 : 5 }, false, PREVIEW_DARK_PAL);
  } else if (bench === 'fluids') {
    drawMaterialSample(ctx, 0, 0, 48, type, false);
  } else if (type === 'block' || type === 'heavy_block' || type === 'launch_block') {
    const col = type === 'heavy_block' ? '#64748b' : type === 'launch_block' ? '#f0622d' : '#10b981';
    drawMechanicalBlock(ctx, 0, 0, type === 'heavy_block' ? 48 : 42, col, false, PREVIEW_DARK_PAL);
    if (type === 'launch_block') drawVectorArrow(ctx, -4, 0, 32, 0, '#fbbf24', { dark: true, width: 3.2, headLen: 10 });
  } else if (type === 'ramp') {
    drawMechanicalRamp(ctx, -34, 21, 68, 43, false, PREVIEW_DARK_PAL);
  } else if (type === 'spring') {
    drawSpring(ctx, -34, 0, 34, 0, false, PREVIEW_DARK_PAL);
  } else if (type === 'force') {
    drawVectorArrow(ctx, -32, 0, 32, 0, '#f43f5e', { dark: true, width: 4, headLen: 14 });
  } else if (type === 'pulley' || type === 'pendulum') {
    drawPulleySystem(ctx, { x: 0, y: -6, radius: 14 }, { x: type === 'pendulum' ? 14 : -14, y: 24, size: 14 }, type === 'pendulum' ? null : { x: 14, y: 24, size: 14 }, false, PREVIEW_DARK_PAL);
  } else if (type === 'shallow') {
    drawWaveShallowZone(ctx, { x: -34, y: -20, w: 68, h: 40, n: 1.45 }, false);
  } else if (type === 'actuator' || type === 'doppler' || type === 'plane') {
    if (type === 'plane') {
      plate(ctx, -8, -26, 12, 52, 3, linear(ctx, -8, 0, 4, 0, [[0, '#38bdf8'], [1, '#0369a1']]), '#bae6fd', 1.1);
      for (const x of [12, 22, 32]) stroke(ctx, 'rgba(56, 189, 248, 0.72)', 2, [[x, -22], [x, 22]]);
    } else {
      ctx.scale(1.45, 1.45);
      drawWaveActuator(ctx, 0, 0, false, type === 'doppler' ? 'D' : 'S', 0.25);
    }
  } else if (type === 'barrier') {
    for (const [start, end] of [[-29, -15], [-7, 7], [15, 29]]) {
      plate(ctx, -5.5, start, 11, end - start, 2.5, linear(ctx, -5.5, 0, 5.5, 0, [[0, '#e2e8f0'], [0.5, '#64748b'], [1, '#1e293b']]), '#cbd5e1', 0.9);
    }
  } else if (type === 'probe' || type === 'compass') {
    if (type === 'compass') {
      drawFieldCompassFace(ctx, 25);
      shape(ctx, [[17, 0], [0, -4.5], [0, 4.5]], '#ef4444');
      shape(ctx, [[-17, 0], [0, -4.5], [0, 4.5]], '#64748b');
      disk(ctx, 0, 0, 2.6, '#f59e0b', '#0f172a', 0.7);
    } else {
      ctx.scale(1.45, 1.45);
      drawProbeTip(ctx, 0, 0, '#fbbf24');
    }
  } else if (type === 'sensor' || type === 'thermometer') {
    const isPressure = type === 'sensor';
    drawMeter(ctx, -39, -26, 78, 52, isPressure ? 'kPa' : 'K', isPressure ? '83.1' : '300', isPressure ? '#5eead4' : '#fbbf24', { dark: true });
  } else if (type === 'molecules') {
    plate(ctx, -34, -22, 68, 44, 10, '#0c1b2a', '#38bdf8', 1.2);
    for (const [mx, my, col] of [[-20, 6, '#38bdf8'], [-10, -10, '#2dd4bf'], [4, 2, '#5eead4'], [14, 12, '#38bdf8'], [22, -9, '#fb923c']]) {
      drawParticleDot(ctx, mx, my, 4.1, col, { dark: true, glow: true, shadow: false });
    }
  } else if (bench === 'heat') {
    plate(ctx, -20, -23, 40, 47, [2, 2, 9, 9], 'rgba(224, 242, 254, 0.14)', '#cbd5e1', 1.7);
    plate(ctx, -18, -1, 36, 23, [0, 0, 8, 8], 'rgba(14, 165, 233, 0.65)');
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(0, -1, 18, 3.2, 0, 0, UNIT); ctx.stroke();
    for (let y = -12; y < 18; y += 8) stroke(ctx, 'rgba(226, 232, 240, 0.65)', 1.1, [[9, y], [16, y]]);
    if (type === 'exchange' || type === 'ice') drawMaterialSample(ctx, -5, 9, 15, type === 'ice' ? 'ice' : 'aluminum', false);
    else if (type === 'heating') stroke(ctx, '#fb923c', 3.2, [[-11, -27], [-11, 15], [7, 15]]);
    else drawMiniThermometer(ctx, -7, -26, 44, 72, 0, 100, true);
  } else if (type === 'source') {
    ctx.scale(0.86, 0.86);
    drawRadiationSource(ctx, 0, 0, '#c084fc', false);
  } else if (type === 'tube') {
    ctx.scale(0.56, 0.56);
    drawVacuumTube(ctx, 0, -5, false, 'sodium');
  } else if (type === 'furnace') {
    ctx.scale(0.68, 0.68);
    drawFurnaceAperture(ctx, 0, 0, 4400);
  } else if (type === 'spectrum') {
    plate(ctx, -36, -24, 72, 48, 8, '#0f172a', '#e879f9', 1.4);
    plate(ctx, -28, -12, 56, 10, 5, 'rgba(232,121,249,0.75)', '#f5d0fe', 0.9);
    for (const [lx, col] of [[-18, '#a855f7'], [-8, '#3b82f6'], [4, '#22d3ee'], [20, '#ef4444']]) {
      stroke(ctx, col, 2.6, [[lx, 4], [lx, 18]]);
    }
  } else if (bench === 'solidstate') {
    const colors = { ybco: '#38bdf8', niobium: '#22d3ee', silicon: '#f59e0b', silicon_n: '#38bdf8', silicon_p: '#f472b6', germanium: '#fb923c', copper: '#c87542', quartz: '#cbd5e1' };
    const c = colors[type] || '#38bdf8';
    plate(ctx, -26, 4, 52, 16, 4, '#334155', c, 1.4);
    if (type === 'ybco' || type === 'niobium') {
      plate(ctx, -18, -22, 18, 12, 2, '#ef4444', '#fff', 0.8);
      plate(ctx, 0, -22, 18, 12, 2, '#2563eb', '#fff', 0.8);
    } else {
      for (const bx of [-16, -4, 8]) disk(ctx, bx + 4, -10, 4.5, c);
    }
  } else if (bench === 'nuclear') {
    const srcCols = { alpha: '#f97316', beta: '#38bdf8', gamma: '#c084fc' };
    const shCols = { paper: '#e2e8f0', aluminum: '#94a3b8', lead: '#475569', concrete: '#78716c' };
    if (srcCols[type]) {
      plate(ctx, -26, -18, 52, 36, 7, '#1e293b', srcCols[type], 1.6);
      print(ctx, type === 'alpha' ? 'α' : type === 'beta' ? 'β⁻' : 'γ', 0, 1, srcCols[type], 18, 'center', FONT_MONO, 700);
    } else {
      plate(ctx, -10, -26, 20, 52, 3, shCols[type] || '#64748b', '#cbd5e1', 1.2);
    }
  } else if (bench === 'plasma') {
    const pCols = { proton: '#f97316', deuteron: '#facc15', alpha: '#4ade80', electron: '#38bdf8', positron: '#f472b6', neutron: '#cbd5e1' };
    const pSym = { proton: 'p⁺', deuteron: '²H⁺', alpha: 'α²⁺', electron: 'e⁻', positron: 'e⁺', neutron: 'n⁰' };
    const col = pCols[type] || '#38bdf8';
    disk(ctx, 0, 0, 20, '#0f172a', col, 2);
    print(ctx, pSym[type] || 'q', 0, 1, col, 14, 'center', FONT_MONO, 700);
  }
  ctx.restore();
}
