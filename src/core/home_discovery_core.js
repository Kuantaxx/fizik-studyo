// ============================================================================
// TYMM Fizik — Keşif Laboratuvarı: Çizim Motoru ve Çekirdek 4 Mod
// 1. Çarpıştır (Yasaları eşzamanlı karşılaştır)
// 2. Doğayı boz (Evrensel sabitleri saptır)
// 3. Düello (Tarihsel rakip teoriler)
// 4. Vaka çöz (Tersine mühendislik dedektifliği)
// ============================================================================
import { measureRichText, drawRichCtxText, formatMathHTML } from './canvas2d.js';
import {
  DENSITY_METALS,
  HALFLIFE_OPTS,
  SPRING_OPTS,
  DENSE_MATERIALS,
  downloadCsvFile,
  drawBernoulliOhmPair,
  drawDopplerShiftPair,
  drawBigPlanckScene,
  drawDenseAirScene,
  drawAtomDuelHalf,
  drawOrbitsDuelHalf,
  drawBuoyancyDuelHalf,
  drawDensityCase,
  drawHalfLifeCase,
  drawSpringCase
} from './home_discovery_extras.js';

export function getStudioPalette(isDark) {
  if (isDark) {
    return {
      isDark: true,
      bg: '#07110F',
      bgCenter: '#0F221E',
      bgEdge: '#040B09',
      well: '#0C1A17',
      card: '#0C1A17',
      dot: 'rgba(216, 173, 85, 0.085)',
      grid: 'rgba(215, 228, 222, 0.06)',
      gridStrong: 'rgba(215, 228, 222, 0.16)',
      border: 'rgba(215, 228, 222, 0.12)',
      borderStrong: 'rgba(215, 228, 222, 0.26)',
      ink: '#F2F0E8',
      ink2: '#CBD4D0',
      ink3: '#92A8A1',
      cyan: '#4CE0D6',
      cyanLight: '#C6F8F4',
      cyanDark: '#0A4B47',
      cobalt: '#7AB6EA',
      cobaltSolid: '#4E94D4',
      amber: '#D8AD55',
      amberLight: '#F7E7BE',
      amberDark: '#6A4D14',
      violet: '#C2A0EE',
      violetLight: '#ECE0FB',
      violetDark: '#4D3273',
      emerald: '#69D494',
      emeraldLight: '#D0F6DF',
      emeraldDark: '#125433',
      rose: '#EE8B82',
      roseLight: '#FCDAD6',
      roseDark: '#73251F',
      teal: '#5AD8CC',
      copper: '#E69173',
      copperLight: '#FBDCD1',
      copperDark: '#68301B',
      metal: '#C4CEC9',
      metalLight: '#F2F5F3',
      metalDark: '#3A4A45',
      whiteBeam: '#F7F5EE',
      scopeBg: 'rgba(7, 17, 15, 0.86)',
      glassFill: 'rgba(76, 224, 214, 0.075)',
      glassEdge: 'rgba(182, 238, 232, 0.36)',
      shadow: 'rgba(2, 8, 7, 0.64)'
    };
  }
  return {
    isDark: false,
    bg: '#EAEFED',
    bgCenter: '#F6F9F7',
    bgEdge: '#DDE4E1',
    well: '#DDE4E1',
    card: '#FCFDFC',
    dot: 'rgba(10, 22, 19, 0.08)',
    grid: 'rgba(10, 22, 19, 0.06)',
    gridStrong: 'rgba(10, 22, 19, 0.16)',
    border: 'rgba(10, 22, 19, 0.13)',
    borderStrong: 'rgba(10, 22, 19, 0.28)',
    ink: '#0A1613',
    ink2: '#223631',
    ink3: '#3B514B',
    cyan: '#075552',
    cyanLight: '#8EDBD5',
    cyanDark: '#043230',
    cobalt: '#1D4E7D',
    cobaltSolid: '#1E4D7B',
    amber: '#66480B',
    amberLight: '#F2D89B',
    amberDark: '#3B2804',
    violet: '#593A85',
    violetLight: '#DDD0F4',
    violetDark: '#311E4D',
    emerald: '#165D3B',
    emeraldLight: '#A8E3C6',
    emeraldDark: '#093420',
    rose: '#8A2824',
    roseLight: '#F6C6C3',
    roseDark: '#4D1210',
    teal: '#07514E',
    copper: '#80341E',
    copperLight: '#F2C5B5',
    copperDark: '#461A0E',
    metal: '#3B514B',
    metalLight: '#DCE3E0',
    metalDark: '#12211D',
    whiteBeam: '#0A1613',
    scopeBg: 'rgba(244, 247, 245, 0.92)',
    glassFill: 'rgba(7, 81, 78, 0.08)',
    glassEdge: 'rgba(7, 81, 78, 0.36)',
    shadow: 'rgba(10, 22, 19, 0.14)'
  };
}

export function fmtTR(val, digits = 1) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '—';
  return num.toFixed(digits).replace('.', ',');
}

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function escHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function hexAlpha(hex, alpha) {
  const clean = String(hex || '#ffffff').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

const DISCOVERY_PROGRESS_KEY = 'fizik_studyo_discovery_progress_v1';
const DEFAULT_DISCOVERY_PROGRESS = {
  schemaVersion: 1,
  forensicsSolved: 0,
  forensicsAttempts: 0,
  forensicsStreak: 0,
  forensicsBestStreak: 0,
  forensicsTimedBest: 0,
  duelVotes: {},
  collideGoals: {},
  breakGoals: {},
  sketchSolved: {},
  motionBestMatch: 0
};

function freshDiscoveryProgress() {
  return {
    ...DEFAULT_DISCOVERY_PROGRESS,
    duelVotes: {},
    collideGoals: {},
    breakGoals: {},
    sketchSolved: {}
  };
}

export function loadDiscoveryProgress() {
  try {
    const raw = typeof globalThis !== 'undefined' && globalThis.localStorage
      ? globalThis.localStorage.getItem(DISCOVERY_PROGRESS_KEY)
      : null;
    if (!raw) return freshDiscoveryProgress();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return freshDiscoveryProgress();
    return {
      schemaVersion: 1,
      forensicsSolved: Math.max(0, Number(parsed.forensicsSolved) || 0),
      forensicsAttempts: Math.max(0, Number(parsed.forensicsAttempts) || 0),
      forensicsStreak: Math.max(0, Number(parsed.forensicsStreak) || 0),
      forensicsBestStreak: Math.max(0, Number(parsed.forensicsBestStreak) || 0),
      forensicsTimedBest: Math.max(0, Number(parsed.forensicsTimedBest) || 0),
      duelVotes: parsed.duelVotes && typeof parsed.duelVotes === 'object' ? { ...parsed.duelVotes } : {},
      collideGoals: parsed.collideGoals && typeof parsed.collideGoals === 'object' ? { ...parsed.collideGoals } : {},
      breakGoals: parsed.breakGoals && typeof parsed.breakGoals === 'object' ? { ...parsed.breakGoals } : {},
      sketchSolved: parsed.sketchSolved && typeof parsed.sketchSolved === 'object' ? { ...parsed.sketchSolved } : {},
      motionBestMatch: clamp(Math.round(Number(parsed.motionBestMatch) || 0), 0, 100)
    };
  } catch {
    return freshDiscoveryProgress();
  }
}

export function saveDiscoveryProgress(patch) {
  const cur = loadDiscoveryProgress();
  const next = {
    ...cur,
    ...(patch && typeof patch === 'object' ? patch : {}),
    duelVotes: patch?.duelVotes ? { ...patch.duelVotes } : cur.duelVotes,
    collideGoals: patch?.collideGoals ? { ...patch.collideGoals } : cur.collideGoals,
    breakGoals: patch?.breakGoals ? { ...patch.breakGoals } : cur.breakGoals,
    sketchSolved: patch?.sketchSolved ? { ...patch.sketchSolved } : cur.sketchSolved,
    schemaVersion: 1
  };
  try {
    globalThis?.localStorage?.setItem(DISCOVERY_PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // Storage quota or private-mode fallback
  }
  return next;
}

export function resetDiscoveryProgress() {
  try {
    globalThis?.localStorage?.removeItem(DISCOVERY_PROGRESS_KEY);
  } catch {
    // Storage quota or private-mode fallback
  }
  return freshDiscoveryProgress();
}

export function isReducedMotion() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
}

export function syncCanvasHiDPI(canvas, maxW = 2400, maxH = 1600) {
  const host = canvas.parentElement || canvas;
  const rect = host.getBoundingClientRect();
  const w = clamp(Math.round(rect.width || 900), 260, maxW);
  const h = clamp(Math.round(rect.height || 580), 260, maxH);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pw = Math.round(w * dpr);
  const ph = Math.round(h * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  const ctx = canvas.getContext('2d');
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h, dpr };
}

export function drawRoundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function drawStageBackdrop(ctx, w, h, p, pools = [], showDots = true) {
  const rad = Math.hypot(w, h) * 0.58;
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.44, rad * 0.04, w * 0.5, h * 0.5, rad);
  bg.addColorStop(0, p.bgCenter);
  bg.addColorStop(0.68, p.bg);
  bg.addColorStop(1, p.bgEdge);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  if (pools.length) {
    ctx.save();
    if (p.isDark) ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < pools.length; i++) {
      const [px, py, pr, col, a] = pools[i];
      if (!pr || pr <= 0) continue;
      const eff = p.isDark ? a : a * 0.42;
      const g = ctx.createRadialGradient(px, py, 0, px, py, pr);
      g.addColorStop(0, hexAlpha(col, eff));
      g.addColorStop(0.5, hexAlpha(col, eff * 0.32));
      g.addColorStop(1, hexAlpha(col, 0));
      ctx.fillStyle = g;
      ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    }
    ctx.restore();
  }

  if (showDots) {
    const step = 36;
    ctx.fillStyle = p.dot;
    ctx.beginPath();
    const ox = ((w % step) * 0.5) | 0;
    const oy = ((h % step) * 0.5) | 0;
    for (let y = oy + step; y < h - 12; y += step) {
      for (let x = ox + step; x < w - 12; x += step) {
        ctx.rect(x, y, 1.25, 1.25);
      }
    }
    ctx.fill();
  }
}

// Backwards-compatible alias calling sleek studio dot backdrop
export function drawGrid(ctx, w, h, _step, p) {
  drawStageBackdrop(ctx, w, h, p, [], true);
}

export function drawStarfield(ctx, w, h, seed, p, shiftX = 0) {
  if (!p.isDark) return;
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const tints = ['#F8FAFF', '#D6E8FF', '#FFEBD2', '#E5DCFF'];
  const count = Math.min(130, Math.round((w * h) / 4200));
  for (let i = 0; i < count; i++) {
    const depth = 0.25 + rand() * 0.75;
    const bx = rand() * w;
    const by = rand() * h;
    const x = (((bx - shiftX * depth) % w) + w) % w;
    const r = 0.45 + rand() * 1.15 * depth;
    const alpha = 0.14 + rand() * 0.58 * depth;
    ctx.fillStyle = hexAlpha(tints[i % tints.length], alpha);
    ctx.beginPath();
    ctx.arc(x, by, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawSphere(ctx, x, y, r, base, light, dark, p, glowAlpha = 0.42, lightAngle = -2.25) {
  if (r <= 0.4) return;
  if (glowAlpha > 0) {
    ctx.save();
    if (p.isDark) ctx.globalCompositeOperation = 'lighter';
    const gr = r * (p.isDark ? 3.2 : 1.9);
    const halo = ctx.createRadialGradient(x, y, r * 0.2, x, y, gr);
    halo.addColorStop(0, hexAlpha(base, p.isDark ? glowAlpha : glowAlpha * 0.26));
    halo.addColorStop(0.5, hexAlpha(base, p.isDark ? glowAlpha * 0.24 : glowAlpha * 0.08));
    halo.addColorStop(1, hexAlpha(base, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, gr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const lx = x + Math.cos(lightAngle) * r * 0.36;
  const ly = y + Math.sin(lightAngle) * r * 0.36;
  const g = ctx.createRadialGradient(lx, ly, r * 0.06, x, y, r * 1.04);
  g.addColorStop(0, light);
  g.addColorStop(0.45, base);
  g.addColorStop(0.92, dark);
  g.addColorStop(1, hexAlpha(light, p.isDark ? 0.35 : 0.15));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Sharp specular pinpoint
  ctx.fillStyle = hexAlpha('#FFFFFF', p.isDark ? 0.72 : 0.65);
  ctx.beginPath();
  ctx.arc(lx, ly, Math.max(1.1, r * 0.17), 0, Math.PI * 2);
  ctx.fill();
}

export function drawGlowBeam(ctx, x1, y1, x2, y2, color, width, p, intensity = 1) {
  if (intensity <= 0.01) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (p.isDark) ctx.globalCompositeOperation = 'lighter';

  ctx.strokeStyle = hexAlpha(color, (p.isDark ? 0.14 : 0.12) * intensity);
  ctx.lineWidth = width * 5.2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = hexAlpha(color, (p.isDark ? 0.34 : 0.28) * intensity);
  ctx.lineWidth = width * 2.4;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = hexAlpha(color, 0.96 * intensity);
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  if (p.isDark && width >= 1.5) {
    ctx.strokeStyle = hexAlpha('#FFFFFF', 0.78 * intensity);
    ctx.lineWidth = Math.max(0.75, width * 0.4);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawTaperedTrail(ctx, pts, color, maxWidth, p) {
  const n = pts.length;
  if (n < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (p.isDark) ctx.globalCompositeOperation = 'lighter';
  const bands = 14;
  for (let b = 0; b < bands; b++) {
    const i0 = Math.floor((b / bands) * (n - 1));
    const i1 = Math.min(n - 1, Math.ceil(((b + 1) / bands) * (n - 1)));
    if (i1 <= i0) continue;
    const frac = (b + 1) / bands;
    const ease = frac * frac;
    if (p.isDark && frac > 0.45) {
      ctx.strokeStyle = hexAlpha(color, ease * 0.18);
      ctx.lineWidth = maxWidth * (1.2 + frac * 2.6);
      ctx.beginPath();
      ctx.moveTo(pts[i0][0], pts[i0][1]);
      for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    }
    ctx.strokeStyle = hexAlpha(color, ease * (p.isDark ? 0.92 : 0.78));
    ctx.lineWidth = Math.max(0.7, maxWidth * (0.28 + frac * 0.72));
    ctx.beginPath();
    ctx.moveTo(pts[i0][0], pts[i0][1]);
    for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawMountPlate(ctx, x, y, width, p) {
  const h = 8;
  const g = ctx.createLinearGradient(x - width * 0.5, y - h, x - width * 0.5, y);
  g.addColorStop(0, p.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(9,9,11,0.04)');
  g.addColorStop(1, p.isDark ? 'rgba(255,255,255,0.13)' : 'rgba(9,9,11,0.12)');
  ctx.fillStyle = g;
  ctx.fillRect(x - width * 0.5, y - h, width, h);
  ctx.strokeStyle = p.isDark ? 'rgba(255,255,255,0.16)' : 'rgba(9,9,11,0.18)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (let hx = x - width * 0.5 + 4; hx < x + width * 0.5; hx += 7) {
    ctx.moveTo(hx, y);
    ctx.lineTo(hx + 4, y - h + 1);
  }
  ctx.stroke();
  ctx.strokeStyle = p.borderStrong;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - width * 0.5, y);
  ctx.lineTo(x + width * 0.5, y);
  ctx.stroke();
}

export function drawHelicalSpring(ctx, x, y1, y2, coils, radius, base, light, dark, p) {
  const lead = 11;
  const top = y1 + lead;
  const bot = Math.max(top + 24, y2 - lead);
  const span = bot - top;
  const samples = coils * 16;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // End stems
  ctx.strokeStyle = base;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(x, y1);
  ctx.lineTo(x, top);
  ctx.moveTo(x, bot);
  ctx.lineTo(x, y2);
  ctx.stroke();

  // Back half of helix (shaded darker)
  ctx.strokeStyle = p.isDark ? dark : hexAlpha(dark, 0.45);
  ctx.lineWidth = 2.4;
  for (let c = 0; c < coils; c++) {
    ctx.beginPath();
    for (let s = 0; s <= 12; s++) {
      const f = (c + 0.5 + (s / 12) * 0.5) / coils;
      const a = f * coils * Math.PI * 2;
      const sx = x + Math.sin(a) * radius;
      const sy = top + f * span + Math.cos(a) * 1.4;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }

  // Front half of helix (metallic gradient sheen)
  const mg = ctx.createLinearGradient(x - radius, 0, x + radius, 0);
  mg.addColorStop(0, dark);
  mg.addColorStop(0.32, light);
  mg.addColorStop(0.62, base);
  mg.addColorStop(1, dark);
  ctx.strokeStyle = mg;
  ctx.lineWidth = 2.9;
  for (let c = 0; c < coils; c++) {
    ctx.beginPath();
    for (let s = 0; s <= 12; s++) {
      const f = (c + (s / 12) * 0.5) / coils;
      const a = f * coils * Math.PI * 2;
      const sx = x + Math.sin(a) * radius;
      const sy = top + f * span + Math.cos(a) * 1.4;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }
  void samples;
  ctx.restore();
}

export function drawArrow(ctx, x1, y1, x2, y2, color, width = 1.9, head = 7) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 3) return;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - Math.cos(ang) * (head * 0.65), y2 - Math.sin(ang) * (head * 0.65));
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
  ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Crisp frameless optical instrument annotation (no chunky SaaS pill box)
export function drawCanvasPill(ctx, x, y, text, color, p, align = 'left') {
  ctx.save();
  ctx.font = '500 11.5px "Outfit", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  const cy = y + 9;
  if (align === 'right') {
    ctx.fillStyle = hexAlpha(color, 0.92);
    ctx.fillRect(x - 2, cy - 5, 2, 10);
    ctx.fillStyle = hexAlpha(p.ink, 0.84);
    ctx.textAlign = 'right';
    drawRichCtxText(ctx, text, x - 9, cy + 0.5);
  } else if (align === 'center') {
    const tw = measureRichText(ctx, text, 11.5, '500', '"Outfit", system-ui, sans-serif').width;
    const sx = x - tw * 0.5 - 5;
    ctx.fillStyle = hexAlpha(color, 0.92);
    ctx.fillRect(sx, cy - 5, 2, 10);
    ctx.fillStyle = hexAlpha(p.ink, 0.84);
    ctx.textAlign = 'left';
    drawRichCtxText(ctx, text, sx + 8, cy + 0.5);
  } else {
    ctx.fillStyle = hexAlpha(color, 0.92);
    ctx.fillRect(x, cy - 5, 2, 10);
    ctx.fillStyle = hexAlpha(p.ink, 0.84);
    ctx.textAlign = 'left';
    drawRichCtxText(ctx, text, x + 9, cy + 0.5);
  }
  ctx.restore();
}

export function drawRipple(ctx, x, y, r, color, alpha, p) {
  if (alpha <= 0.01 || r <= 0) return;
  ctx.save();
  if (p.isDark) ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = hexAlpha(color, alpha);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawOscilloscope(ctx, x, y, w, h, traces, p, caption = '') {
  ctx.save();
  drawRoundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = p.scopeBg;
  ctx.fill();
  ctx.strokeStyle = p.border;
  ctx.lineWidth = 1;
  ctx.stroke();

  const midY = y + h * 0.5;
  ctx.strokeStyle = p.grid;
  ctx.beginPath();
  ctx.moveTo(x + 12, midY);
  ctx.lineTo(x + w - 12, midY);
  const cols = 8;
  for (let i = 1; i < cols; i++) {
    const gx = x + (w * i) / cols;
    ctx.moveTo(gx, y + 8);
    ctx.lineTo(gx, y + h - 8);
  }
  ctx.stroke();

  const innerL = x + 16;
  const innerW = Math.max(40, w - 32);
  const amp = h * 0.34;
  for (const tr of traces) {
    const steps = 110;
    ctx.beginPath();
    let endY = midY;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const sx = innerL + f * innerW;
      const val = clamp(tr.fn(f), -1.1, 1.1);
      const sy = midY - val * amp;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
      if (i === steps) endY = sy;
    }
    if (tr.fill) {
      ctx.save();
      ctx.lineTo(innerL + innerW, midY);
      ctx.lineTo(innerL, midY);
      ctx.closePath();
      const fg = ctx.createLinearGradient(0, y + 6, 0, y + h - 6);
      fg.addColorStop(0, hexAlpha(tr.color, p.isDark ? 0.16 : 0.12));
      fg.addColorStop(0.5, hexAlpha(tr.color, 0.01));
      fg.addColorStop(1, hexAlpha(tr.color, p.isDark ? 0.16 : 0.12));
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const sx = innerL + f * innerW;
        const sy = midY - clamp(tr.fn(f), -1.1, 1.1) * amp;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
    }
    if (p.isDark) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = hexAlpha(tr.color, 0.25);
      ctx.lineWidth = (tr.width || 1.8) * 2.8;
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = hexAlpha(tr.color, tr.alpha ?? 0.92);
    ctx.lineWidth = tr.width || 1.8;
    if (tr.dash) ctx.setLineDash(tr.dash);
    ctx.stroke();
    ctx.setLineDash([]);

    // Active sweep cursor dot
    if (tr.dot !== false) {
      const lx = innerL + innerW;
      ctx.fillStyle = tr.color;
      ctx.beginPath();
      ctx.arc(lx, endY, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (caption) {
    ctx.font = '400 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = p.ink3;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    drawRichCtxText(ctx, caption, x + 14, y + 8, Math.max(24, w - 28));
  }
  ctx.restore();
}

function renderMetricsHtml(items) {
  return items
    .map(
      (it) => `
      <div class="sd-metric">
        <dt>${formatMathHTML(it.k)}</dt>
        <dd${it.c ? ` style="color:${it.c}"` : ''}>${formatMathHTML(it.v)}</dd>
      </div>`
    )
    .join('');
}

function renderDividerRail(ctx, midX, h, p) {
  const g = ctx.createLinearGradient(0, 28, 0, h - 28);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.2, p.border);
  g.addColorStop(0.8, p.border);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.strokeStyle = g;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(midX + 0.5, 24);
  ctx.lineTo(midX + 0.5, h - 24);
  ctx.stroke();
}

const EXTRA_GFX = {
  fmtTR,
  clamp,
  hexAlpha,
  drawRoundRect,
  drawStageBackdrop,
  drawSphere,
  drawGlowBeam,
  drawTaperedTrail,
  drawHelicalSpring,
  drawArrow,
  drawCanvasPill,
  drawRipple,
  renderDividerRail
};

// ============================================================================
// 1. ÇARPIŞTIR — İki yasayı ortak eksende eşzamanlı izle
// ============================================================================

export function discoveryLinkTitle(getSims, code) {
  return getSims?.()?.find(sim => sim.code === code)?.title || 'İlgili deney';
}

const COLLIDE_PAIRS = [
  {
    id: 'shm-circle',
    label: 'Çembersel ↔ Sarkaç',
    insight: 'Basit harmonik hareket, çemberde dönen noktanın düşey eksendeki iz düşümüdür.',
    hint: 'Çember üzerinde sürükleyerek faz açısını elle çevir.',
    paramLabel: 'Açısal hız ω',
    min: 0.5,
    max: 4.0,
    step: 0.1,
    def: 1.7,
    unit: ' rad/s',
    goalText: 'Periyodu 2,00 s altına indir (ω ≥ 3,2 rad/s).',
    leftCode: 'FİZ.11.1.9',
    rightCode: 'FİZ.10.4.1',
  },
  {
    id: 'optics-wave',
    label: 'Işık ↔ Su dalgası',
    insight: 'Foton da sığ suya giren dalga cephesi de yalnızca iki ortamdaki hızların oranıyla kırılır.',
    hint: 'Sahneyi sürükleyerek geliş açısını değiştir.',
    paramLabel: 'Kırılma oranı n',
    min: 1.0,
    max: 2.2,
    step: 0.05,
    def: 1.55,
    unit: '',
    goalText: 'Kırılma açısını θ₂ ≤ 22° değerine indir.',
    leftCode: 'FİZ.11.3.5',
    rightCode: 'FİZ.12.3.2',
  },
  {
    id: 'drop-proj',
    label: '2B sabit ivmeli ↔ Düşme',
    insight: 'Yatay hız ne kadar artarsa artsın yerçekimi yalnız düşeyi çeker; iki küre aynı anda çarpar.',
    hint: 'Sahneye tıklayarak bırakışı hemen tekrarla.',
    paramLabel: 'Yatay hız vₓ',
    min: 4,
    max: 26,
    step: 1,
    def: 15,
    unit: ' m/s',
    goalText: 'Yatay menzili 50 m üzerine çıkar.',
    leftCode: 'FİZ.11.1.3',
    rightCode: 'FİZ.11.1.3-egik',
  },
  {
    id: 'spring-lc',
    label: 'Yay-kütle ↔ LC devre',
    insight: 'Kütle özindüksiyona (L), yay sabiti sığanın tersine (1/C) karşılık gelir; enerji salınımları özdeştir.',
    hint: 'İki sistem aynı frekansta tam faz kilidiyle enerji aktarır.',
    paramLabel: 'Doğal frekans f',
    min: 0.25,
    max: 1.5,
    step: 0.05,
    def: 0.6,
    unit: ' Hz',
    goalText: 'Frekansı f ≥ 1,00 Hz yapıp B enerjisini %85 üstünde gör.',
    leftCode: 'FİZ.10.2.4',
    rightCode: 'FİZ.11.2.11',
  },
  {
    id: 'bernoulli-ohm',
    label: 'Bernoulli ↔ Ohm devresi',
    insight: 'Borudaki basınç farkı gerilime, debi akıma, kesit daralması dirence karşılık gelir; daralma hızı artırıp statik basıncı düşürür.',
    hint: 'Sahneyi sürükleyerek sürücü farkı (ΔP / V) değiştir.',
    paramLabel: 'Daralma oranı A₁/A₂',
    min: 1.0,
    max: 3.0,
    step: 0.1,
    def: 1.9,
    unit: '×',
    goalText: 'Daralma oranını ≥ 2,5× yapıp sürücüyü ≥ %60 seviyesine çıkar.',
    leftCode: 'FİZ.9.3.7',
    rightCode: 'FİZ.10.3.3',
  },
  {
    id: 'doppler-shift',
    label: 'Ses Doppler ↔ Işık kayması',
    insight: 'Kaynak gözlemciye yaklaştıkça dalga cepheleri sıkışır (tiz ses / maviye kayma); uzaklaştıkça açılır (pes ses / kızıla kayma).',
    hint: 'Sahneyi yatay sürükleyerek yaklaşma/uzaklaşma oranını ayarla.',
    paramLabel: 'Hız oranı β (v/c)',
    min: -0.65,
    max: 0.65,
    step: 0.05,
    def: -0.35,
    unit: '',
    goalText: 'Güçlü yaklaşmayla maviye kayma oluştur (β ≤ −0,50).',
    leftCode: 'FİZ.12.3.2',
    rightCode: 'FİZ.12.3.3',
  }
];

export function createLawColliderMod({ stageEl, panelEl, isDark: initDark, getSims, onOpenSimCode, onProgressChange }) {
  let p = getStudioPalette(initDark);
  let pair = COLLIDE_PAIRS[0];
  let param = pair.def;
  let incidenceDeg = 38;
  let dropHeight = 20;
  let flowDrive = 55;
  let sourceF0 = 440;
  let completedGoals = loadDiscoveryProgress().collideGoals;
  let phase = 0.65;
  let t = 0.85;
  let dropT = 0;
  let timeScale = 1;
  let paused = false;
  let dragging = false;
  const pinnedLogs = [];
  let raf = 0;
  let lastTs = 0;
  let tick = 0;
  let ctx = null;
  let w = 900;
  let h = 600;

  const canvas = document.createElement('canvas');
  canvas.className = 'sd-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Eşzamanlı fizik yasası karşılaştırma sahnesi');
  stageEl.appendChild(canvas);

  panelEl.innerHTML = `
    <div class="sd-group">
      <div class="sd-label">Çift seç</div>
      <div class="sd-choices" data-pair-list></div>
    </div>
    <div class="sd-group">
      <div class="sd-slider-row">
        <div class="sd-slider-head">
          <label for="sdCollideRange" data-param-label></label>
          <output class="sd-mono" data-param-val></output>
        </div>
        <input id="sdCollideRange" class="sd-range" type="range" />
      </div>
      <div class="sd-slider-row" data-sub-row>
        <div class="sd-slider-head">
          <label for="sdCollideSubRange" data-sub-label></label>
          <output class="sd-mono" data-sub-val></output>
        </div>
        <input id="sdCollideSubRange" class="sd-range" type="range" />
      </div>
      <div class="sd-seg-row" data-speed-row role="group" aria-label="Zaman hızı">
        <button type="button" class="sd-seg" data-speed="0.25">0,25×</button>
        <button type="button" class="sd-seg" data-speed="0.5">0,5×</button>
        <button type="button" class="sd-seg active" data-speed="1">1×</button>
        <button type="button" class="sd-seg" data-speed="1.5">1,5×</button>
      </div>
      <div class="sd-actions">
        <button type="button" class="sd-btn ghost" data-toggle-play>Duraklat</button>
        <button type="button" class="sd-btn ghost" data-step title="Bir küçük zaman adımı ilerlet">Adım</button>
        <button type="button" class="sd-btn ghost" data-reset>Sıfırla</button>
      </div>
    </div>
    <div class="sd-group">
      <div class="sd-label-row">
        <span class="sd-label">Anlık ölçüm</span>
        <button type="button" class="sd-mini-btn" data-pin-log>+ Kaydet</button>
      </div>
      <dl class="sd-metrics" data-readouts></dl>
      <div class="sd-mission-card" data-mission-card>
        <span class="sd-mission-tag" data-mission-tag>Görev</span>
        <span data-mission-text></span>
      </div>
      <div class="sd-log-wrap" data-log-wrap hidden>
        <div class="sd-label-row">
          <span class="sd-label">Kayıtlar</span>
          <div class="sd-sub-actions">
            <button type="button" class="sd-mini-btn" data-export-log>CSV</button>
            <button type="button" class="sd-mini-btn" data-clear-log>Temizle</button>
          </div>
        </div>
        <div class="sd-log-table" data-log-list></div>
      </div>
    </div>
    <div class="sd-group">
      <p class="sd-note" data-insight></p>
      <div class="sd-link-stack" data-links></div>
    </div>
    <p class="sd-hint" data-hint></p>
  `;

  const pairListEl = panelEl.querySelector('[data-pair-list]');
  const labelEl = panelEl.querySelector('[data-param-label]');
  const valEl = panelEl.querySelector('[data-param-val]');
  const rangeEl = panelEl.querySelector('#sdCollideRange');
  const subLabelEl = panelEl.querySelector('[data-sub-label]');
  const subValEl = panelEl.querySelector('[data-sub-val]');
  const subRangeEl = panelEl.querySelector('#sdCollideSubRange');
  const speedRowEl = panelEl.querySelector('[data-speed-row]');
  const playBtn = panelEl.querySelector('[data-toggle-play]');
  const stepBtn = panelEl.querySelector('[data-step]');
  const resetBtn = panelEl.querySelector('[data-reset]');
  const pinLogBtn = panelEl.querySelector('[data-pin-log]');
  const exportLogBtn = panelEl.querySelector('[data-export-log]');
  const clearLogBtn = panelEl.querySelector('[data-clear-log]');
  const logWrapEl = panelEl.querySelector('[data-log-wrap]');
  const missionCardEl = panelEl.querySelector('[data-mission-card]');
  const missionTagEl = panelEl.querySelector('[data-mission-tag]');
  const missionTextEl = panelEl.querySelector('[data-mission-text]');
  const logListEl = panelEl.querySelector('[data-log-list]');
  const readoutsEl = panelEl.querySelector('[data-readouts]');
  const insightEl = panelEl.querySelector('[data-insight]');
  const linksEl = panelEl.querySelector('[data-links]');
  const hintEl = panelEl.querySelector('[data-hint]');

  pairListEl.innerHTML = COLLIDE_PAIRS.map(
    (item) => `<button type="button" class="sd-choice" data-pair-id="${item.id}">${formatMathHTML(item.label)}</button>`
  ).join('');

  function fmtParam() {
    const digits = pair.step < 0.1 ? 2 : pair.step < 1 ? 1 : 0;
    return `${fmtTR(param, digits)}${pair.unit}`;
  }

  function syncMissionUI() {
    const done = Boolean(completedGoals[pair.id]);
    missionCardEl.classList.toggle('is-done', done);
    missionTagEl.textContent = done ? 'Tamamlandı' : 'Görev';
    missionTextEl.innerHTML = formatMathHTML(pair.goalText || '');
    pairListEl.querySelectorAll('[data-pair-id]').forEach((b) => {
      b.classList.toggle('is-done', Boolean(completedGoals[b.dataset.pairId]));
    });
  }

  function checkCollideMission() {
    if (completedGoals[pair.id]) return;
    let met = false;
    if (pair.id === 'shm-circle') met = param >= 3.2;
    else if (pair.id === 'optics-wave') {
      const d2 = (Math.asin(clamp(Math.sin((incidenceDeg * Math.PI) / 180) / param, -1, 1)) * 180) / Math.PI;
      met = d2 <= 22;
    } else if (pair.id === 'drop-proj') {
      met = param * Math.sqrt((2 * dropHeight) / 9.81) >= 50;
    } else if (pair.id === 'spring-lc') {
      met = param >= 1.0 && Math.sin(phase) * Math.sin(phase) >= 0.85;
    } else if (pair.id === 'bernoulli-ohm') {
      met = param >= 2.5 && flowDrive >= 60;
    } else if (pair.id === 'doppler-shift') {
      met = param <= -0.5;
    }
    if (!met) return;
    completedGoals = { ...completedGoals, [pair.id]: true };
    saveDiscoveryProgress({ collideGoals: completedGoals });
    syncMissionUI();
    onProgressChange?.();
  }

  function getSubSpec() {
    const phaseDeg = Math.round((((phase * 180) / Math.PI) % 360 + 360) % 360);
    if (pair.id === 'optics-wave') return { label: 'Geliş açısı θ₁', min: 8, max: 72, step: 1, val: Math.round(incidenceDeg), text: `${Math.round(incidenceDeg)}°` };
    if (pair.id === 'drop-proj') return { label: 'Yükseklik H', min: 10, max: 45, step: 5, val: dropHeight, text: `${dropHeight} m` };
    if (pair.id === 'bernoulli-ohm') return { label: 'Sürücü fark ΔP / V', min: 15, max: 100, step: 5, val: flowDrive, text: `%${Math.round(flowDrive)}` };
    if (pair.id === 'doppler-shift') return { label: 'Kaynak frekansı f₀', min: 220, max: 880, step: 20, val: sourceF0, text: `${Math.round(sourceF0)} Hz` };
    return { label: 'Faz açısı φ', min: 0, max: 355, step: 5, val: phaseDeg, text: `${phaseDeg}°` };
  }

  function syncSubSlider() {
    const s = getSubSpec();
    subLabelEl.innerHTML = formatMathHTML(s.label);
    subRangeEl.min = String(s.min);
    subRangeEl.max = String(s.max);
    subRangeEl.step = String(s.step);
    subRangeEl.value = String(s.val);
    subValEl.textContent = s.text;
  }

  function renderLogs() {
    const rows = pinnedLogs.filter((r) => r.pairId === pair.id);
    logWrapEl.hidden = rows.length === 0;
    logListEl.innerHTML = rows
      .map((r, i) => `<div class="sd-log-row"><span class="sd-mono">#${i + 1}</span><span>${escHtml(r.summary)}</span></div>`)
      .join('');
  }

  function captureLog() {
    let summary = '';
    if (pair.id === 'shm-circle') {
      const T = (Math.PI * 2) / param;
      const deg = Math.round((((phase * 180) / Math.PI) % 360 + 360) % 360);
      summary = `ω=${fmtTR(param, 1)} · T=${fmtTR(T, 2)} s · φ=${deg}° · y=${fmtTR(-Math.sin(phase), 2)} R`;
    } else if (pair.id === 'optics-wave') {
      const r1 = (incidenceDeg * Math.PI) / 180;
      const d2 = (Math.asin(clamp(Math.sin(r1) / param, -1, 1)) * 180) / Math.PI;
      summary = `n=${fmtTR(param, 2)} · θ₁=${Math.round(incidenceDeg)}° → θ₂=${fmtTR(d2, 1)}°`;
    } else if (pair.id === 'drop-proj') {
      const tHit = Math.sqrt((2 * dropHeight) / 9.81);
      summary = `H=${dropHeight} m · vₓ=${param} m/s · t=${fmtTR(tHit, 2)} s · R=${fmtTR(param * tHit, 1)} m`;
    } else if (pair.id === 'bernoulli-ohm') {
      const v1 = 0.8 + (flowDrive / 100) * 1.4;
      const v2 = v1 * param;
      const pDrop = clamp((v2 * v2 - v1 * v1) * 5.2, 0, 92);
      summary = `A₁/A₂=${fmtTR(param, 1)}× · ΔP=%${Math.round(flowDrive)} · v₂=${fmtTR(v2, 2)} m/s · ΔP_dar=−${fmtTR(pDrop, 1)} kPa`;
    } else if (pair.id === 'doppler-shift') {
      const fObs = sourceF0 / Math.max(0.25, 1 + param);
      const lambdaShift = Math.round(550 * Math.sqrt((1 + param) / Math.max(0.2, 1 - param)));
      summary = `β=${fmtTR(param, 2)} · f₀=${sourceF0} Hz → f=${Math.round(fObs)} Hz · λ=${lambdaShift} nm`;
    } else {
      const q = Math.cos(phase);
      summary = `f=${fmtTR(param, 2)} Hz · E=%${Math.round(q * q * 100)} · B=%${Math.round((1 - q * q) * 100)}`;
    }
    pinnedLogs.push({ pairId: pair.id, summary });
    const same = pinnedLogs.filter((r) => r.pairId === pair.id);
    if (same.length > 8) {
      const rmIdx = pinnedLogs.findIndex((r) => r.pairId === pair.id);
      if (rmIdx !== -1) pinnedLogs.splice(rmIdx, 1);
    }
    renderLogs();
  }

  function syncUI() {
    pairListEl.querySelectorAll('[data-pair-id]').forEach((b) => {
      b.classList.toggle('active', b.dataset.pairId === pair.id);
      b.classList.toggle('is-done', Boolean(completedGoals[b.dataset.pairId]));
    });
    syncMissionUI();
    speedRowEl.querySelectorAll('[data-speed]').forEach((b) => b.classList.toggle('active', Number(b.dataset.speed) === timeScale));
    labelEl.innerHTML = formatMathHTML(pair.paramLabel);
    rangeEl.min = String(pair.min);
    rangeEl.max = String(pair.max);
    rangeEl.step = String(pair.step);
    rangeEl.value = String(param);
    valEl.innerHTML = formatMathHTML(fmtParam());
    syncSubSlider();
    renderLogs();
    insightEl.textContent = pair.insight;
    hintEl.textContent = pair.id === 'spring-lc' ? 'Sol kütleyi yukarı-aşağı sürükleyerek salınım fazını elle ayarla.' : pair.hint;
    playBtn.textContent = paused ? 'Sürdür' : 'Duraklat';
    linksEl.innerHTML = `
      <button type="button" class="sd-text-link" data-open-code="${escHtml(pair.leftCode)}">${escHtml(discoveryLinkTitle(getSims, pair.leftCode))} →</button>
      <button type="button" class="sd-text-link" data-open-code="${escHtml(pair.rightCode)}">${escHtml(discoveryLinkTitle(getSims, pair.rightCode))} →</button>
    `;
  }

  function selectPair(id) {
    pair = COLLIDE_PAIRS.find((x) => x.id === id) || COLLIDE_PAIRS[0];
    param = pair.def;
    dropT = 0;
    syncUI();
    updateReadouts(true);
    render();
  }

  function updateReadouts(force = false) {
    if (!force && ++tick % 5 !== 0) return;
    if (pair.id === 'shm-circle') {
      const T = (Math.PI * 2) / param;
      const deg = (((phase * 180) / Math.PI) % 360 + 360) % 360;
      readoutsEl.innerHTML = renderMetricsHtml([
        { k: 'Ortak periyot', v: `${fmtTR(T, 2)} s`, c: p.ink },
        { k: 'Faz açısı', v: `${Math.round(deg)}°`, c: p.cyan },
        { k: 'Düşey konum', v: `${fmtTR(-Math.sin(phase), 2)} R`, c: p.amber }
      ]);
    } else if (pair.id === 'optics-wave') {
      const r1 = (incidenceDeg * Math.PI) / 180;
      const r2 = Math.asin(clamp(Math.sin(r1) / param, -1, 1));
      const d2 = (r2 * 180) / Math.PI;
      readoutsEl.innerHTML = renderMetricsHtml([
        { k: 'Geliş θ₁', v: `${Math.round(incidenceDeg)}°`, c: p.cyan },
        { k: 'Kırılma θ₂', v: `${fmtTR(d2, 1)}°`, c: p.amber },
        { k: 'Dalga oranı', v: fmtTR(1 / param, 2), c: p.emerald }
      ]);
    } else if (pair.id === 'drop-proj') {
      const g = 9.81;
      const H = dropHeight;
      const tHit = Math.sqrt((2 * H) / g);
      const cur = Math.min(dropT, tHit);
      const y = 0.5 * g * cur * cur;
      readoutsEl.innerHTML = renderMetricsHtml([
        { k: 'Geçen süre', v: `${fmtTR(cur, 2)} s`, c: p.ink },
        { k: 'İnilen yol', v: `${fmtTR(y, 1)} m`, c: p.amber },
        { k: 'Yatay menzil', v: `${fmtTR(param * cur, 1)} m`, c: p.cyan }
      ]);
    } else if (pair.id === 'bernoulli-ohm') {
      const v1 = 0.8 + (flowDrive / 100) * 1.4;
      const v2 = v1 * param;
      const pThroat = clamp(100 - (v2 * v2 - v1 * v1) * 5.2, 8, 100);
      const volts = (flowDrive / 100) * 12;
      const curA = volts / (1.2 + param * 1.8);
      readoutsEl.innerHTML = renderMetricsHtml([
        { k: 'Boğaz hızı v₂', v: `${fmtTR(v2, 2)} m/s`, c: p.cyan },
        { k: 'Boğaz basıncı', v: `${fmtTR(pThroat, 0)} kPa`, c: p.rose },
        { k: 'Eşdeğer akım', v: `${fmtTR(curA, 2)} A`, c: p.amber }
      ]);
    } else if (pair.id === 'doppler-shift') {
      const fObs = sourceF0 / Math.max(0.25, 1 + param);
      const z = Math.sqrt((1 + param) / Math.max(0.2, 1 - param)) - 1;
      const lambdaNm = Math.round(550 * (1 + z));
      readoutsEl.innerHTML = renderMetricsHtml([
        { k: 'Algılanan f', v: `${Math.round(fObs)} Hz`, c: param < 0 ? p.cyan : param > 0 ? p.rose : p.emerald },
        { k: 'Tayf dalga boyu', v: `${lambdaNm} nm`, c: p.amber },
        { k: 'Kayma z', v: `${z >= 0 ? '+' : ''}${fmtTR(z, 2)}`, c: p.ink }
      ]);
    } else {
      const q = Math.cos(phase);
      const i = -Math.sin(phase);
      const T = 1 / param;
      readoutsEl.innerHTML = renderMetricsHtml([
        { k: 'Potansiyel / E', v: `%${Math.round(q * q * 100)}`, c: p.amber },
        { k: 'Kinetik / B', v: `%${Math.round(i * i * 100)}`, c: p.cyan },
        { k: 'Periyot T', v: `${fmtTR(T, 2)} s`, c: p.ink }
      ]);
    }
    if (!dragging && (pair.id === 'shm-circle' || pair.id === 'spring-lc') && typeof document !== 'undefined' && document.activeElement !== subRangeEl) {
      const deg = Math.round((((phase * 180) / Math.PI) % 360 + 360) % 360);
      subRangeEl.value = String(Math.min(355, deg));
      subValEl.textContent = `${deg}°`;
    }
  }

  function render() {
    if (!ctx) return;
    const midX = w * 0.5;

    if (pair.id === 'bernoulli-ohm') {
      drawBernoulliOhmPair(ctx, w, h, p, { ratio: param, drive: flowDrive, t }, EXTRA_GFX);
      return;
    }
    if (pair.id === 'doppler-shift') {
      drawDopplerShiftPair(ctx, w, h, p, { beta: param, f0: sourceF0, t }, EXTRA_GFX);
      return;
    }

    if (pair.id === 'shm-circle') {
      const cy = h * 0.37;
      const r = Math.min(w * 0.16, h * 0.22, 118);
      const lx = w * 0.27;
      const rx = w * 0.72;
      const px = lx + Math.cos(phase) * r;
      const py = cy + Math.sin(phase) * r;

      drawStageBackdrop(ctx, w, h, p, [
        [px, py, r * 1.15, p.cyan, 0.16],
        [rx, py, r * 1.05, p.amber, 0.15]
      ]);
      renderDividerRail(ctx, midX, h * 0.7, p);
      drawCanvasPill(ctx, 26, 22, 'Düzgün çembersel hareket', p.cyan, p);
      drawCanvasPill(ctx, midX + 26, 22, 'Harmonik yay salınımı', p.amber, p);

      // Reticle ticks around reference circle
      ctx.strokeStyle = p.gridStrong;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let d = 0; d < 360; d += 15) {
        const a = (d * Math.PI) / 180;
        const inner = d % 90 === 0 ? r - 8 : d % 45 === 0 ? r - 5 : r - 2.5;
        ctx.moveTo(lx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(lx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.stroke();

      // Reference circle & axes
      ctx.strokeStyle = p.borderStrong;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(lx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = p.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lx - r - 18, cy);
      ctx.lineTo(lx + r + 18, cy);
      ctx.moveTo(lx, cy - r - 18);
      ctx.lineTo(lx, cy + r + 18);
      ctx.stroke();

      // Swept trailing orbit arc
      const tailSpan = 1.35;
      const steps = 28;
      const arcPts = [];
      for (let i = 0; i <= steps; i++) {
        const a = phase - tailSpan * (1 - i / steps);
        arcPts.push([lx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
      drawTaperedTrail(ctx, arcPts, p.cyan, 2.8, p);

      // Radius arm + subtle vertical sine projection leg
      ctx.strokeStyle = hexAlpha(p.cyan, 0.35);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(px, cy);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.setLineDash([]);
      drawGlowBeam(ctx, lx, cy, px, py, p.cyan, 2, p, 0.72);

      // Center pivot
      ctx.fillStyle = p.ink2;
      ctx.beginPath();
      ctx.arc(lx, cy, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Tangent velocity arrow
      const vLen = clamp(28 + param * 11, 28, 72);
      drawArrow(ctx, px, py, px - Math.sin(phase) * vLen, py + Math.cos(phase) * vLen, p.emerald, 1.9, 7);

      // Horizontal phase-lock optical laser bridge connecting circle bob to spring bob
      const bg = ctx.createLinearGradient(px, py, rx, py);
      bg.addColorStop(0, hexAlpha(p.cyan, 0.85));
      bg.addColorStop(0.5, hexAlpha(p.ink, 0.42));
      bg.addColorStop(1, hexAlpha(p.amber, 0.85));
      ctx.strokeStyle = bg;
      ctx.lineWidth = 1.35;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(px + 12, py);
      ctx.lineTo(rx - 18, py);
      ctx.stroke();
      ctx.setLineDash([]);

      // Equilibrium line on spring side
      ctx.strokeStyle = p.grid;
      ctx.beginPath();
      ctx.moveTo(rx - 52, cy);
      ctx.lineTo(rx + 52, cy);
      ctx.stroke();
      ctx.font = '400 10px "JetBrains Mono", monospace';
      ctx.fillStyle = p.ink3;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('y = 0', rx + 58, cy);

      // Vertical displacement track beside spring
      const railX = rx - 46;
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(railX, cy - r);
      ctx.lineTo(railX, cy + r);
      ctx.stroke();
      ctx.strokeStyle = p.amber;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(railX, cy);
      ctx.lineTo(railX, py);
      ctx.stroke();

      // 3D Helical spring + machined plate + metallic bob
      const anchorY = Math.max(58, cy - r - 44);
      drawMountPlate(ctx, rx, anchorY, 68, p);
      drawHelicalSpring(ctx, rx, anchorY, py - 15, 11, 16, p.amber, p.amberLight, p.amberDark, p);

      drawSphere(ctx, px, py, 10.5, p.cyan, p.cyanLight, p.cyanDark, p, 0.62);
      drawSphere(ctx, rx, py, 15, p.amber, p.amberLight, p.amberDark, p, 0.52);

      // Dual-trace phase oscilloscope along lower third
      const scH = clamp(h * 0.25, 104, 152);
      const scY = h - scH - 22;
      drawOscilloscope(
        ctx,
        26,
        scY,
        w - 52,
        scH,
        [
          { fn: (f) => -Math.sin(phase - (1 - f) * Math.PI * 3.4), color: p.cyan, width: 2.2, fill: true },
          { fn: (f) => -Math.sin(phase - (1 - f) * Math.PI * 3.4), color: p.amber, width: 1.5, dash: [6, 6] }
        ],
        p,
        'y(t) = R sin(ωt)'
      );
    } else if (pair.id === 'optics-wave') {
      const midY = h * 0.5;
      const r1 = (incidenceDeg * Math.PI) / 180;
      const r2 = Math.asin(clamp(Math.sin(r1) / param, -1, 1));
      const lx = w * 0.25;
      const rx = w * 0.75;

      drawStageBackdrop(ctx, w, h, p, [
        [lx, midY, 175, p.cyan, 0.14],
        [rx, midY, 175, p.amber, 0.12]
      ], false);

      // Left lower crown glass block
      const glassG = ctx.createLinearGradient(0, midY, 0, h);
      glassG.addColorStop(0, p.isDark ? 'rgba(92, 225, 255, 0.11)' : 'rgba(3, 105, 161, 0.11)');
      glassG.addColorStop(1, p.isDark ? 'rgba(18, 34, 54, 0.24)' : 'rgba(3, 105, 161, 0.04)');
      ctx.fillStyle = glassG;
      ctx.fillRect(0, midY, midX, h - midY);

      // Right lower shallow-water shelf
      const waterG = ctx.createLinearGradient(0, midY, 0, h);
      waterG.addColorStop(0, p.isDark ? 'rgba(255, 193, 94, 0.09)' : 'rgba(180, 83, 9, 0.09)');
      waterG.addColorStop(1, p.isDark ? 'rgba(34, 24, 12, 0.20)' : 'rgba(180, 83, 9, 0.03)');
      ctx.fillStyle = waterG;
      ctx.fillRect(midX, midY, w - midX, h - midY);

      // Optical interface specular line
      ctx.strokeStyle = p.glassEdge;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(16, midY + 0.5);
      ctx.lineTo(w - 16, midY + 0.5);
      ctx.stroke();

      // LEFT: Collimated laser ray refraction + authentic Fresnel reflection
      ctx.strokeStyle = p.gridStrong;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(lx, 56);
      ctx.lineTo(lx, h - 34);
      ctx.stroke();
      ctx.setLineDash([]);

      // Angle protractor arcs
      const arcR = 54;
      ctx.strokeStyle = hexAlpha(p.cyan, 0.5);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(lx, midY, arcR, -Math.PI * 0.5 - r1, -Math.PI * 0.5);
      ctx.stroke();
      ctx.strokeStyle = hexAlpha(p.amber, 0.55);
      ctx.beginPath();
      ctx.arc(lx, midY, arcR, Math.PI * 0.5 - r2, Math.PI * 0.5);
      ctx.stroke();

      const rayLen = Math.min(midX * 0.86, midY * 0.88);
      const sx = lx - Math.sin(r1) * rayLen;
      const sy = midY - Math.cos(r1) * rayLen;
      const reflX = lx + Math.sin(r1) * rayLen * 0.84;
      const reflY = midY - Math.cos(r1) * rayLen * 0.84;
      const tx = lx + Math.sin(r2) * rayLen;
      const ty = midY + Math.cos(r2) * rayLen;

      // Subtle Fresnel reflectivity scaling
      const fresnel = clamp(0.12 + Math.pow(1 - Math.cos(r1), 3) * 0.72 * ((param - 0.9) / 1.3), 0.04, 0.75);
      drawGlowBeam(ctx, sx, sy, lx, midY, p.cyan, 2.8, p, 1);
      drawGlowBeam(ctx, lx, midY, reflX, reflY, p.cyan, 1.7, p, fresnel);
      // Slight subtle spectral edge inside glass when n > 1.15
      if (param > 1.15 && p.isDark) {
        const disp = (param - 1) * 0.042;
        const rBlue = Math.max(0, r2 - disp);
        const rRed = r2 + disp;
        drawGlowBeam(ctx, lx, midY, lx + Math.sin(rRed) * rayLen, midY + Math.cos(rRed) * rayLen, '#FF6B8A', 2.0, p, 0.42);
        drawGlowBeam(ctx, lx, midY, lx + Math.sin(rBlue) * rayLen, midY + Math.cos(rBlue) * rayLen, '#7AA7FF', 2.0, p, 0.42);
      }
      drawGlowBeam(ctx, lx, midY, tx, ty, p.amber, 2.8, p, 1);

      // Incidence bright glint & emitter sleeve
      drawSphere(ctx, lx, midY, 4.2, p.whiteBeam, '#FFFFFF', p.cyan, p, 0.9);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.atan2(midY - sy, lx - sx));
      drawRoundRect(ctx, -16, -6, 20, 12, 3);
      ctx.fillStyle = p.metalDark;
      ctx.fill();
      ctx.strokeStyle = p.borderStrong;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      // RIGHT: Synchronized wave-front ripple tank clipped cleanly to each half
      const drawWaveHalf = (isLower) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(midX + 6, isLower ? midY + 1 : 0, w - midX - 6, isLower ? h - midY - 1 : midY - 1);
        ctx.clip();

        const ang = isLower ? r2 : r1;
        const kx = Math.sin(ang);
        const ky = Math.cos(ang);
        const pxVec = -ky;
        const pyVec = kx;
        const lambda = isLower ? 34 / param : 34;
        const drift = (t * 28) % 34;
        const phaseOffset = isLower ? drift / param : drift;
        const col = isLower ? p.amber : p.cyan;
        const beamHalf = Math.min(w * 0.16, 132);

        for (let k = -10; k <= 12; k++) {
          const d = k * lambda + phaseOffset;
          const cx = rx + kx * d;
          const cy = midY + ky * d;
          const fade = clamp(1 - Math.abs(d) / (midY * 1.15), 0.08, 1);
          const xA = cx - pxVec * beamHalf;
          const yA = cy - pyVec * beamHalf;
          const xB = cx + pxVec * beamHalf;
          const yB = cy + pyVec * beamHalf;
          const wg = ctx.createLinearGradient(xA, yA, xB, yB);
          wg.addColorStop(0, hexAlpha(col, 0));
          wg.addColorStop(0.2, hexAlpha(col, fade * 0.78));
          wg.addColorStop(0.5, hexAlpha(p.isDark ? '#FFFFFF' : col, fade * (p.isDark ? 0.92 : 0.9)));
          wg.addColorStop(0.8, hexAlpha(col, fade * 0.78));
          wg.addColorStop(1, hexAlpha(col, 0));
          ctx.strokeStyle = wg;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(xA, yA);
          ctx.lineTo(xB, yB);
          ctx.stroke();

          // Soft caustic trough ribbon
          ctx.strokeStyle = hexAlpha(col, fade * 0.14);
          ctx.lineWidth = lambda * 0.36;
          ctx.beginPath();
          ctx.moveTo(xA, yA);
          ctx.lineTo(xB, yB);
          ctx.stroke();
        }
        ctx.restore();
      };
      drawWaveHalf(false);
      drawWaveHalf(true);

      // Propagation arrow over wave tank
      drawArrow(ctx, rx - Math.sin(r1) * 90, midY - Math.cos(r1) * 90, rx - Math.sin(r1) * 26, midY - Math.cos(r1) * 26, hexAlpha(p.ink, 0.5), 1.4, 6);
      drawArrow(ctx, rx + Math.sin(r2) * 24, midY + Math.cos(r2) * 24, rx + Math.sin(r2) * 86, midY + Math.cos(r2) * 86, hexAlpha(p.ink, 0.5), 1.4, 6);

      renderDividerRail(ctx, midX, h, p);
      drawCanvasPill(ctx, 26, 22, 'Işın optiği · Cam', p.cyan, p);
      drawCanvasPill(ctx, midX + 26, 22, 'Dalga tankı · Sığ su', p.amber, p);
      ctx.font = '400 10.5px "JetBrains Mono", monospace';
      ctx.fillStyle = p.ink3;
      ctx.textAlign = 'left';
      drawRichCtxText(ctx, 'n₁ = 1,00', 26, midY - 12);
      drawRichCtxText(ctx, `n₂ = ${fmtTR(param, 2)}`, 26, midY + 18);
      drawRichCtxText(ctx, 'Derin · λ₁', midX + 26, midY - 12);
      drawRichCtxText(ctx, `Sığ · λ₂ = ${fmtTR(1 / param, 2)}λ₁`, midX + 26, midY + 18);
    } else if (pair.id === 'drop-proj') {
      const g = 9.81;
      const H = dropHeight;
      const tHit = Math.sqrt((2 * H) / g);
      const topY = 84;
      const floorY = h - 58;
      const spanY = floorY - topY;
      const dropX = w * 0.16;
      const startX = w * 0.24;
      const maxRange = 26 * tHit;
      const scaleX = (w - startX - 48) / maxRange;

      const curT = Math.min(dropT, tHit);
      const curY = topY + (0.5 * g * curT * curT / H) * spanY;
      const curX = startX + param * curT * scaleX;

      drawStageBackdrop(ctx, w, h, p, [
        [dropX, curY, 120, p.amber, 0.14],
        [curX, curY, 145, p.cyan, 0.17]
      ]);
      drawCanvasPill(ctx, 26, 22, 'Serbest düşme', p.amber, p);
      drawCanvasPill(ctx, 168, 22, 'Yatay atış · Eşzamanlı yükseklik', p.cyan, p);

      // Vertical elevation scale
      const ruleX = 52;
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ruleX, topY);
      ctx.lineTo(ruleX, floorY);
      ctx.stroke();
      ctx.font = '400 10px "JetBrains Mono", monospace';
      ctx.fillStyle = p.ink3;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let m = 0; m <= H; m += 5) {
        const my = topY + (m / H) * spanY;
        ctx.strokeStyle = p.borderStrong;
        ctx.beginPath();
        ctx.moveTo(ruleX - 5, my);
        ctx.lineTo(ruleX, my);
        ctx.stroke();
        ctx.fillText(`${m}m`, ruleX - 9, my);
      }

      // Launch shelf platform
      drawMountPlate(ctx, (dropX + startX) * 0.5, topY + 12, startX - dropX + 46, p);

      // Metallic floor plane
      const fg = ctx.createLinearGradient(0, floorY, 0, h);
      fg.addColorStop(0, p.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(9,9,11,0.06)');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.fillRect(24, floorY, w - 48, h - floorY);
      ctx.strokeStyle = p.borderStrong;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(24, floorY + 0.5);
      ctx.lineTo(w - 24, floorY + 0.5);
      ctx.stroke();

      // Ghost parabolic trajectory preview
      ctx.strokeStyle = hexAlpha(p.cyan, 0.18);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      for (let i = 0; i <= 52; i++) {
        const st = (i / 52) * tHit;
        const sx = startX + param * st * scaleX;
        const sy = topY + (0.5 * g * st * st / H) * spanY;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Strobe horizons every 0.30 s up to current time
      for (let st = 0.3; st < curT - 0.04; st += 0.3) {
        const sy = topY + (0.5 * g * st * st / H) * spanY;
        const sx = startX + param * st * scaleX;
        ctx.strokeStyle = p.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(dropX - 10, sy);
        ctx.lineTo(sx + 10, sy);
        ctx.stroke();
        ctx.fillStyle = hexAlpha(p.amber, 0.28);
        ctx.beginPath();
        ctx.arc(dropX, sy, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hexAlpha(p.cyan, 0.28);
        ctx.beginPath();
        ctx.arc(sx, sy, 6.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Live tapered trajectory trail
      const trail = [];
      const steps = 36;
      for (let i = 0; i <= steps; i++) {
        const st = (i / steps) * curT;
        trail.push([startX + param * st * scaleX, topY + (0.5 * g * st * st / H) * spanY]);
      }
      drawTaperedTrail(ctx, trail, p.cyan, 2.8, p);

      // Live horizontal sync line
      ctx.strokeStyle = hexAlpha(p.ink, 0.35);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(dropX + 12, curY);
      ctx.lineTo(curX - 12, curY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Velocity arrows while airborne
      if (dropT < tHit) {
        const vyLen = g * curT * 2.5;
        const vxLen = param * 2.1;
        drawArrow(ctx, dropX, curY, dropX, curY + vyLen, p.amber, 1.8, 6);
        drawArrow(ctx, curX, curY, curX, curY + vyLen, p.amber, 1.8, 6);
        drawArrow(ctx, curX, curY, curX + vxLen, curY, p.emerald, 1.8, 6);
      } else {
        const dtHit = dropT - tHit;
        const rr = dtHit * 110;
        const al = clamp(1 - dtHit / 0.72, 0, 0.9);
        drawRipple(ctx, dropX, floorY, rr, p.amber, al, p);
        drawRipple(ctx, curX, floorY, rr, p.cyan, al, p);
        if (al > 0.05) {
          ctx.font = '500 11px "JetBrains Mono", monospace';
          ctx.fillStyle = hexAlpha(p.ink, al * 0.9);
          ctx.textAlign = 'center';
          ctx.fillText(`t = ${fmtTR(tHit, 2)} s`, (dropX + curX) * 0.5, floorY + 26);
        }
      }

      drawSphere(ctx, dropX, curY - (dropT >= tHit ? 10 : 0), 10.5, p.amber, p.amberLight, p.amberDark, p, 0.56);
      drawSphere(ctx, curX, curY - (dropT >= tHit ? 10 : 0), 10.5, p.cyan, p.cyanLight, p.cyanDark, p, 0.6);
    } else {
      // Yay-kütle ↔ LC devre
      const q = Math.cos(phase);
      const curr = -Math.sin(phase);
      const midY = h * 0.38;
      const lx = w * 0.25;
      const rx = w * 0.74;
      const amp = Math.min(h * 0.14, 76);
      const by = midY + q * amp;

      const capX = rx - 78;
      const indX = rx + 78;

      drawStageBackdrop(ctx, w, h, p, [
        [lx, by, 130, p.amber, 0.12 + curr * curr * 0.08],
        [capX, midY, 120, p.amber, 0.05 + q * q * 0.19],
        [indX, midY, 130, p.cyan, 0.05 + curr * curr * 0.21]
      ]);
      renderDividerRail(ctx, midX, h * 0.7, p);
      drawCanvasPill(ctx, 26, 22, 'Yay – kütle salınıcı', p.amber, p);
      drawCanvasPill(ctx, midX + 26, 22, 'LC elektromanyetik devre', p.cyan, p);

      // Left: Vertical helical spring inside quiet glass guide lines
      const anchorY = midY - amp - 76;
      drawMountPlate(ctx, lx, anchorY, 82, p);
      ctx.strokeStyle = p.grid;
      ctx.beginPath();
      ctx.moveTo(lx - 48, midY);
      ctx.lineTo(lx + 48, midY);
      ctx.stroke();
      drawHelicalSpring(ctx, lx, anchorY, by - 19, 10, 18, p.amber, p.amberLight, p.amberDark, p);

      // Machined cylindrical mass block
      const bw = 54;
      const bh = 36;
      const mg = ctx.createLinearGradient(lx - bw * 0.5, by - bh * 0.5, lx + bw * 0.5, by + bh * 0.5);
      mg.addColorStop(0, p.metalLight);
      mg.addColorStop(0.5, p.metal);
      mg.addColorStop(1, p.metalDark);
      drawRoundRect(ctx, lx - bw * 0.5, by - bh * 0.5, bw, bh, 8);
      ctx.fillStyle = mg;
      ctx.fill();
      ctx.strokeStyle = hexAlpha(p.cyan, 0.22 + curr * curr * 0.55);
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillStyle = p.isDark ? '#09090B' : '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('m', lx, by + 0.5);

      if (Math.abs(curr) > 0.08) {
        drawArrow(ctx, lx + 42, by, lx + 42, by - curr * 46, p.cyan, 2, 7);
      }

      // Right: LC bus loop
      const topWire = midY - 70;
      const botWire = midY + 70;
      ctx.strokeStyle = p.borderStrong;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(capX, midY - 12);
      ctx.lineTo(capX, topWire);
      ctx.lineTo(indX, topWire);
      ctx.lineTo(indX, midY - 46);
      ctx.moveTo(indX, midY + 46);
      ctx.lineTo(indX, botWire);
      ctx.lineTo(capX, botWire);
      ctx.lineTo(capX, midY + 12);
      ctx.stroke();

      // Animated current pearls along upper & lower horizontal wires
      const wireLen = indX - capX;
      const flowShift = (((phase / (Math.PI * 2)) * 2.4) % 1 + 1) % 1;
      const pearlAlpha = clamp(Math.abs(curr) * 1.15, 0.12, 0.95);
      for (let k = 0; k < 5; k++) {
        const u = (k / 5 + (1 - flowShift) * 0.5 * Math.sin(phase) * 0.0 + (k * 0.2 + phase * 0.18)) % 1;
        const pos = ((u % 1) + 1) % 1;
        void flowShift;
        drawSphere(ctx, capX + pos * wireLen, topWire, 3.3, p.cyan, p.cyanLight, p.cyanDark, p, pearlAlpha * 0.85);
        drawSphere(ctx, indX - pos * wireLen, botWire, 3.3, p.cyan, p.cyanLight, p.cyanDark, p, pearlAlpha * 0.85);
      }

      // Parallel plate capacitor with glowing electric field lines
      const plateW = 54;
      const gap = 24;
      ctx.strokeStyle = p.amber;
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(capX - plateW * 0.5, midY - gap * 0.5);
      ctx.lineTo(capX + plateW * 0.5, midY - gap * 0.5);
      ctx.moveTo(capX - plateW * 0.5, midY + gap * 0.5);
      ctx.lineTo(capX + plateW * 0.5, midY + gap * 0.5);
      ctx.stroke();
      const eAlpha = Math.abs(q);
      if (eAlpha > 0.06) {
        const dir = q >= 0 ? 1 : -1;
        for (let k = -2; k <= 2; k++) {
          const ex = capX + k * 10;
          drawArrow(ctx, ex, midY - dir * 8, ex, midY + dir * 8, hexAlpha(p.amber, eAlpha * 0.9), 1.3, 4);
        }
      }
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillStyle = p.ink2;
      ctx.textAlign = 'center';
      ctx.fillText('C', capX - 42, midY + 1);

      // Breathing magnetic flux loops around copper solenoid inductor
      const bAlpha = Math.abs(curr);
      if (bAlpha > 0.04) {
        ctx.save();
        if (p.isDark) ctx.globalCompositeOperation = 'lighter';
        for (let ring = 1; ring <= 3; ring++) {
          ctx.strokeStyle = hexAlpha(p.cyan, (0.42 - ring * 0.1) * bAlpha);
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.ellipse(indX, midY, 18 + ring * 14 * (0.65 + 0.35 * bAlpha), 42 + ring * 9, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      drawHelicalSpring(ctx, indX, midY - 48, midY + 48, 6, 15, p.copper, p.copperLight, p.copperDark, p);
      ctx.fillStyle = p.ink2;
      ctx.fillText('L', indX + 44, midY + 1);

      // Bottom mirrored energy transfer oscilloscope
      const scH = clamp(h * 0.25, 104, 152);
      const scY = h - scH - 22;
      drawOscilloscope(
        ctx,
        26,
        scY,
        w - 52,
        scH,
        [
          { fn: (f) => Math.cos(phase - (1 - f) * Math.PI * 3.2) ** 2 * 1.6 - 0.8, color: p.amber, width: 2.1, fill: true },
          { fn: (f) => Math.sin(phase - (1 - f) * Math.PI * 3.2) ** 2 * 1.6 - 0.8, color: p.cyan, width: 2.1, fill: true }
        ],
        p,
        'Eₚ / Eₑ (amber)  ·  Eₖ / E_B (cyan)'
      );
    }
  }

  function handlePointer(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (pair.id === 'shm-circle') {
      phase = Math.atan2(y - h * 0.37, x - w * 0.27);
      updateReadouts(true);
      render();
    } else if (pair.id === 'optics-wave') {
      const lx = x < w * 0.5 ? w * 0.25 : w * 0.75;
      const dx = lx - x;
      const dy = Math.max(18, h * 0.5 - y);
      incidenceDeg = clamp((Math.atan2(dx, dy) * 180) / Math.PI, 8, 72);
      updateReadouts(true);
      render();
    } else if (pair.id === 'drop-proj') {
      dropT = 0;
      paused = false;
      playBtn.textContent = 'Duraklat';
      render();
    } else if (pair.id === 'spring-lc') {
      const midY = h * 0.38;
      const amp = Math.min(h * 0.14, 76);
      const norm = clamp((y - midY) / Math.max(24, amp), -1, 1);
      phase = Math.acos(norm);
      syncSubSlider();
      updateReadouts(true);
      render();
    } else if (pair.id === 'bernoulli-ohm') {
      flowDrive = clamp(Math.round((1 - y / Math.max(1, h)) * 100 / 5) * 5, 15, 100);
      syncSubSlider();
      updateReadouts(true);
      render();
    } else if (pair.id === 'doppler-shift') {
      const localU = x < w * 0.5 ? x / Math.max(1, w * 0.5) : (x - w * 0.5) / Math.max(1, w * 0.5);
      param = clamp(Math.round(((localU - 0.5) * 1.3) / 0.05) * 0.05, -0.65, 0.65);
      rangeEl.value = String(param);
      valEl.innerHTML = formatMathHTML(fmtParam());
      updateReadouts(true);
      render();
    }
    if (pair.id === 'shm-circle' || pair.id === 'optics-wave') syncSubSlider();
    checkCollideMission();
  }

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    canvas.setPointerCapture?.(e.pointerId);
    handlePointer(e);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (dragging && pair.id !== 'drop-proj') handlePointer(e);
  });
  const endDrag = () => { dragging = false; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  pairListEl.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-pair-id]');
    if (btn) selectPair(btn.dataset.pairId);
  });
  rangeEl.addEventListener('input', () => {
    param = Number(rangeEl.value);
    valEl.innerHTML = formatMathHTML(fmtParam());
    if (pair.id === 'drop-proj') dropT = 0;
    checkCollideMission();
    updateReadouts(true);
    render();
  });
  function advanceStep(dt) {
    t += dt;
    if (pair.id === 'shm-circle' && !dragging) phase += param * dt;
    else if (pair.id === 'spring-lc' && !dragging) {
      phase += Math.PI * 2 * param * dt;
      checkCollideMission();
    } else if (pair.id === 'drop-proj') {
      dropT += dt;
      const tHit = Math.sqrt((2 * dropHeight) / 9.81);
      if (dropT > tHit + 0.95) dropT = 0;
    }
  }

  function togglePause() {
    paused = !paused;
    playBtn.textContent = paused ? 'Sürdür' : 'Duraklat';
  }

  subRangeEl.addEventListener('input', () => {
    const v = Number(subRangeEl.value);
    if (pair.id === 'optics-wave') incidenceDeg = v;
    else if (pair.id === 'drop-proj') { dropHeight = v; dropT = 0; }
    else if (pair.id === 'bernoulli-ohm') flowDrive = v;
    else if (pair.id === 'doppler-shift') sourceF0 = v;
    else { phase = (v * Math.PI) / 180; paused = true; playBtn.textContent = 'Sürdür'; }
    syncSubSlider();
    checkCollideMission();
    updateReadouts(true);
    render();
  });
  speedRowEl.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-speed]');
    if (!b) return;
    timeScale = Number(b.dataset.speed) || 1;
    speedRowEl.querySelectorAll('[data-speed]').forEach((x) => x.classList.toggle('active', x === b));
  });
  playBtn.addEventListener('click', togglePause);
  stepBtn.addEventListener('click', () => {
    paused = true;
    playBtn.textContent = 'Sürdür';
    advanceStep(0.08 * timeScale);
    updateReadouts(true);
    render();
  });
  pinLogBtn.addEventListener('click', captureLog);
  exportLogBtn.addEventListener('click', () => {
    const rows = pinnedLogs.filter((r) => r.pairId === pair.id);
    if (!rows.length) return;
    downloadCsvFile(`carpistir-${pair.id}.csv`, [
      'No;Cift;Olcum',
      ...rows.map((r, i) => `${i + 1};"${pair.label.replace(/"/g, '""')}";"${r.summary.replace(/"/g, '""')}"`)
    ]);
  });
  clearLogBtn.addEventListener('click', () => {
    for (let i = pinnedLogs.length - 1; i >= 0; i--) {
      if (pinnedLogs[i].pairId === pair.id) pinnedLogs.splice(i, 1);
    }
    renderLogs();
  });
  resetBtn.addEventListener('click', () => {
    param = pair.def;
    incidenceDeg = 38;
    dropHeight = 20;
    flowDrive = 55;
    sourceF0 = 440;
    phase = 0.65;
    dropT = 0;
    timeScale = 1;
    paused = false;
    syncUI();
    updateReadouts(true);
    render();
  });
  linksEl.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-open-code]');
    if (btn) onOpenSimCode?.(btn.dataset.openCode);
  });

  function loop(ts) {
    const dt = lastTs ? clamp((ts - lastTs) / 1000, 0, 0.05) : 0.016;
    lastTs = ts;
    if (!paused) {
      advanceStep(dt * timeScale);
      updateReadouts(false);
    }
    render();
    raf = window.requestAnimationFrame(loop);
  }

  function resize() {
    const r = syncCanvasHiDPI(canvas);
    ctx = r.ctx;
    w = r.w;
    h = r.h;
    render();
  }

  syncUI();
  resize();
  updateReadouts(true);

  return {
    start() {
      resize();
      if (!raf) {
        lastTs = 0;
        raf = window.requestAnimationFrame(loop);
      }
    },
    stop() {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    resize,
    togglePause,
    setTheme(nextDark) {
      p = getStudioPalette(nextDark);
      updateReadouts(true);
      render();
    },
    refresh() {
      completedGoals = loadDiscoveryProgress().collideGoals;
      syncUI();
      updateReadouts(true);
      render();
    },
    destroy() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}

// ============================================================================
// 2. DOĞAYI BOZ — Evrensel sabitleri saptır
// ============================================================================

export const BREAK_MODES = [
  {
    id: 'gravity-exp',
    label: '1/rⁿ yörüngesi',
    insight: 'Evrende yalnız α = 2 için yörüngeler kapalı elips kalır; ufak sapma gezegeni rozete, çökmeye veya kaçışa iter.',
    hint: 'Uzaya tıkla veya sürükleyerek gezegenin fırlatma hız vektörünü belirle.',
    paramLabel: 'Kuvvet üssü α',
    min: 1.45,
    max: 3.15,
    step: 0.05,
    natural: 2.0,
    def: 2.35,
    unit: '',
    presets: [
      { label: '1,70 Rozet', val: 1.7 },
      { label: '2,00 Elips', val: 2.0 },
      { label: '2,40 Spiral', val: 2.4 },
      { label: '3,00 Çöküş', val: 3.0 }
    ],
    goalText: 'α = 2,00 değerine getirip kararlı Kepler yörüngesini kur.',
    quickLabel: 'Dairesel hızla fırlat',
    simCode: 'FİZ.11.1.9',
  },
  {
    id: 'inv-gravity',
    label: 'Ters yerçekimi',
    insight: 'Yerçekimi işaret değiştirdiğinde potansiyel enerji tepetaklak olur; g = 0 noktasında cisimler saf eylemsizlikle süzülür.',
    hint: 'Odaya tıklayarak yeni küre bırak.',
    paramLabel: 'Yerçekimi g',
    min: -18,
    max: 18,
    step: 1,
    natural: 9.8,
    def: -8,
    unit: ' m/s²',
    presets: [
      { label: '−12 Ters', val: -12 },
      { label: '0 Uzay', val: 0 },
      { label: '+2 Ay', val: 2 },
      { label: '+10 Dünya', val: 10 }
    ],
    goalText: 'g = 0 m/s² ayarlayıp ağırlıksız boşluğu gözlemle.',
    quickLabel: 'Yerçekimini ters çevir (±g)',
    simCode: 'FİZ.11.1.1-vakum',
  },
  {
    id: 'slow-light',
    label: 'Yavaş ışık hızı',
    insight: 'Hız ışığa yaklaştıkça gemi hareket yönünde kısalır, gemi saati yavaşlar; öndeki dalgalar mora, arkadakiler kızıla kayar.',
    hint: 'Alt köşedeki iki foton saatinin tempo farkını izle.',
    paramLabel: 'Hız oranı v / c',
    min: 0.05,
    max: 0.94,
    step: 0.01,
    natural: 0.05,
    def: 0.72,
    unit: ' c',
    presets: [
      { label: '0,10 c', val: 0.1 },
      { label: '0,50 c', val: 0.5 },
      { label: '0,87 c (γ≈2)', val: 0.87 },
      { label: '0,94 c', val: 0.94 }
    ],
    goalText: 'Lorentz çarpanını γ ≥ 2,00× seviyesine çıkar (v ≥ 0,87 c).',
    quickLabel: 'Saatleri eşitle (t = 0)',
    simCode: 'FİZ.12.3.2',
  },
  {
    id: 'neg-friction',
    label: 'Negatif sürtünme',
    insight: 'Sürtünme negatif olduğunda yüzey enerji emmek yerine diske geri pompalar; hız üstel olarak tırmanır.',
    hint: 'Diskin ivmelenmesini veya donmasını grafikten takip et.',
    paramLabel: 'Sürtünme katsayısı μ',
    min: -0.65,
    max: 0.65,
    step: 0.05,
    natural: 0.2,
    def: -0.35,
    unit: '',
    presets: [
      { label: '−0,50 Enerji', val: -0.5 },
      { label: '0 Buz', val: 0 },
      { label: '+0,20 Normal', val: 0.2 },
      { label: '+0,55 Fren', val: 0.55 }
    ],
    goalText: 'μ = 0 seçerek sürtünmesiz buz hattını yakala.',
    quickLabel: 'Diski yeniden it',
    simCode: 'FİZ.10.2.4',
  },
  {
    id: 'big-planck',
    label: 'Dev Planck sabiti',
    insight: 'Planck sabiti büyüdükçe makroskobik parçacıkların de Broglie dalga boyu uzar; tek yarıktan geçerken geniş kırınım deseni oluşur.',
    hint: 'Sahneye tıklayarak fazladan kuantum parçacık demeti gönder.',
    paramLabel: 'Planck ölçeği h / h₀',
    min: 0.15,
    max: 3.0,
    step: 0.05,
    natural: 0.15,
    def: 1.45,
    unit: '×',
    presets: [
      { label: '0,15× Klasik', val: 0.15 },
      { label: '0,80× Dar', val: 0.8 },
      { label: '1,60× Dalga', val: 1.6 },
      { label: '2,80× Bulanık', val: 2.8 }
    ],
    goalText: 'h ≥ 2,40× değerinde en az 25 dedektör vuruşu topla.',
    quickLabel: 'Histogramı temizle',
    simCode: 'FİZ.12.3.4'
  },
  {
    id: 'dense-air',
    label: 'Yoğun atmosfer',
    insight: 'Ortam özkütlesi arttıkça kaldırma kuvveti Fₖ = ρ·V_batan·g büyür; önce mantar, ardından buz ve daha yoğun cisimler havada asılı kalır.',
    hint: 'Sahneye tıklayarak dört küreyi yeniden yüzeyden bırak.',
    paramLabel: 'Ortam yoğunluğu ρ',
    min: 0,
    max: 1400,
    step: 20,
    natural: 0,
    def: 420,
    unit: ' kg/m³',
    presets: [
      { label: '0 Vakum', val: 0 },
      { label: '260 Mantar', val: 260 },
      { label: '1000 Su', val: 1000 },
      { label: '1350 Tuzlu', val: 1350 }
    ],
    goalText: 'Hem mantarı hem buzu yüzdür (ρ ≥ 920 kg/m³).',
    quickLabel: 'Küreleri yeniden bırak',
    simCode: 'FİZ.9.3.5',
  }
];

export function createLawBreakerMod({ stageEl, panelEl, isDark: initDark, getSims, onOpenSimCode, onProgressChange }) {
  let p = getStudioPalette(initDark);
  let showVectors = true;
  let completedGoals = loadDiscoveryProgress().breakGoals;
  const qState = { bins: new Array(28).fill(0), hits: 0, particles: [], spawnT: 0 };
  const floaters = DENSE_MATERIALS.map(() => ({ y: 0.14, vy: 0, subFrac: 0.5 }));
  let mode = BREAK_MODES[0];
  let param = mode.def;
  let raf = 0;
  let lastTs = 0;
  let t = 0;
  let tick = 0;
  let ctx = null;
  let w = 900;
  let h = 600;

  let paused = false;
  let timeScale = 1;
  let aimDrag = null;
  let ghostOrbit = [];
  const orb = { x: 1.32, y: 0, vx: 0, vy: 0.84, trail: [], crashed: false, escaped: false, burst: 0 };
  const balls = [];
  const ripples = [];
  const waves = [];
  let waveTimer = 0;
  let shipX = 0.28;
  let worldClock = 0;
  let shipClock = 0;
  const puck = { x: 0.35, v: 220, trail: [], hist: new Array(72).fill(220), leftHit: 0, rightHit: 0 };

  const canvas = document.createElement('canvas');
  canvas.className = 'sd-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Evrensel fizik sabitlerini değiştirme sahnesi');
  stageEl.appendChild(canvas);

  panelEl.innerHTML = `
    <div class="sd-group">
      <div class="sd-label">Senaryo</div>
      <div class="sd-choices" data-mode-list></div>
    </div>
    <div class="sd-group">
      <div class="sd-slider-row">
        <div class="sd-slider-head">
          <label for="sdBreakRange" data-param-label></label>
          <output class="sd-mono" data-param-val></output>
        </div>
        <input id="sdBreakRange" class="sd-range" type="range" />
      </div>
      <div class="sd-chips" data-presets></div>
      <div class="sd-seg-row" data-speed-row role="group" aria-label="Zaman hızı">
        <button type="button" class="sd-seg" data-speed="0.25">0,25×</button>
        <button type="button" class="sd-seg" data-speed="0.5">0,5×</button>
        <button type="button" class="sd-seg active" data-speed="1">1×</button>
        <button type="button" class="sd-seg" data-speed="2">2×</button>
      </div>
      <div class="sd-actions">
        <button type="button" class="sd-btn ghost" data-toggle-play>Duraklat</button>
        <button type="button" class="sd-btn ghost" data-step>Adım</button>
        <button type="button" class="sd-btn ghost" data-natural>Doğal</button>
        <button type="button" class="sd-btn ghost" data-reset>Sıfırla</button>
      </div>
      <div class="sd-actions">
        <button type="button" class="sd-btn ghost is-full" data-quick></button>
        <button type="button" class="sd-btn ghost active" data-toggle-vectors aria-pressed="true">Vektörler</button>
      </div>
    </div>
    <div class="sd-group">
      <dl class="sd-metrics" data-readouts></dl>
      <div class="sd-mission-card" data-break-mission>
        <span class="sd-mission-tag" data-break-mission-tag>Görev</span>
        <span data-break-mission-text></span>
      </div>
    </div>
    <div class="sd-group">
      <p class="sd-note" data-insight></p>
      <div class="sd-link-stack">
        <button type="button" class="sd-text-link" data-open-sim></button>
      </div>
    </div>
    <p class="sd-hint" data-hint></p>
  `;

  const modeListEl = panelEl.querySelector('[data-mode-list]');
  const labelEl = panelEl.querySelector('[data-param-label]');
  const valEl = panelEl.querySelector('[data-param-val]');
  const rangeEl = panelEl.querySelector('#sdBreakRange');
  const presetsEl = panelEl.querySelector('[data-presets]');
  const speedRowEl = panelEl.querySelector('[data-speed-row]');
  const playBtn = panelEl.querySelector('[data-toggle-play]');
  const stepBtn = panelEl.querySelector('[data-step]');
  const natBtn = panelEl.querySelector('[data-natural]');
  const resetBtn = panelEl.querySelector('[data-reset]');
  const quickBtn = panelEl.querySelector('[data-quick]');
  const vectorsBtn = panelEl.querySelector('[data-toggle-vectors]');
  const missionCardEl = panelEl.querySelector('[data-break-mission]');
  const missionTagEl = panelEl.querySelector('[data-break-mission-tag]');
  const missionTextEl = panelEl.querySelector('[data-break-mission-text]');
  const openSimBtn = panelEl.querySelector('[data-open-sim]');
  const readoutsEl = panelEl.querySelector('[data-readouts]');
  const insightEl = panelEl.querySelector('[data-insight]');
  const hintEl = panelEl.querySelector('[data-hint]');

  modeListEl.innerHTML = BREAK_MODES.map(
    (m) => `<button type="button" class="sd-choice" data-mode-id="${m.id}">${formatMathHTML(m.label)}</button>`
  ).join('');

  function computeCircularSpeed(r, alpha = param) {
    return Math.sqrt(1 / Math.pow(Math.max(0.3, r), alpha - 1));
  }

  function buildKeplerGhost(x0, y0, vx0, vy0) {
    const pts = [[x0, y0]];
    let gx = x0, gy = y0, gvx = vx0, gvy = vy0;
    const hdt = 0.018;
    for (let i = 0; i < 380; i++) {
      const r = Math.hypot(gx, gy);
      if (r < 0.21 || r > 3.6) break;
      const mag = 1 / (r * r);
      gvx += (-mag * gx / r) * hdt;
      gvy += (-mag * gy / r) * hdt;
      gx += gvx * hdt;
      gy += gvy * hdt;
      if (i % 2 === 0) pts.push([gx, gy]);
    }
    ghostOrbit = pts;
  }

  function resetOrbit(nx = 1.32, ny = 0, customVx = null, customVy = null, exactCircular = false) {
    const rawR = Math.hypot(nx, ny);
    const r = clamp(rawR || 1.32, 0.48, 2.05);
    const ux = rawR ? nx / rawR : 1;
    const uy = rawR ? ny / rawR : 0;
    const vCirc = computeCircularSpeed(r, param) * (exactCircular ? 1.0 : 0.95);
    orb.x = ux * r;
    orb.y = uy * r;
    orb.vx = customVx !== null ? customVx : -uy * vCirc;
    orb.vy = customVy !== null ? customVy : ux * vCirc;
    orb.trail = [[orb.x, orb.y]];
    orb.crashed = false;
    orb.escaped = false;
    orb.burst = 0;
    buildKeplerGhost(orb.x, orb.y, orb.vx, orb.vy);
  }

  function seedBalls() {
    balls.length = 0;
    const paletteKeys = ['cyan', 'amber', 'emerald', 'violet', 'rose'];
    for (let i = 0; i < 14; i++) {
      balls.push({
        x: 90 + ((i * 67) % Math.max(200, w - 180)),
        y: 90 + ((i * 53) % Math.max(180, h - 180)),
        vx: ((i % 2 === 0 ? 1 : -1) * (65 + (i % 4) * 32)),
        vy: ((i % 3) - 1) * 80,
        r: 10 + (i % 4) * 3.8,
        key: paletteKeys[i % paletteKeys.length],
        trail: []
      });
    }
  }

  function resetPuck() {
    puck.x = 0.32;
    puck.v = 230;
    puck.trail = [];
    puck.hist.fill(230);
    puck.leftHit = 0;
    puck.rightHit = 0;
  }

  function resetQuantum() {
    qState.bins.fill(0);
    qState.hits = 0;
    qState.particles.length = 0;
    qState.spawnT = 0;
  }

  function spawnQuantumParticle() {
    if (qState.particles.length > 36) qState.particles.shift();
    qState.particles.push({ u: 0, yNorm: (Math.random() - 0.5) * 0.04, vyNorm: 0, passed: false });
  }

  function sampleDiffractionY(hScale) {
    const sigma = 0.04 + hScale * 0.095;
    for (let tries = 0; tries < 24; tries++) {
      const dy = (Math.random() * 2 - 1);
      const arg = (dy / Math.max(0.05, sigma)) * Math.PI * 0.85;
      const env = Math.abs(arg) < 0.001 ? 1 : Math.pow(Math.sin(arg) / arg, 2);
      if (Math.random() <= env) return dy;
    }
    return (Math.random() - 0.5) * sigma;
  }

  function resetFloaters() {
    for (const fl of floaters) {
      fl.y = 0.08;
      fl.vy = 0;
      fl.subFrac = 0.5;
    }
  }

  function syncMissionUI() {
    const done = Boolean(completedGoals[mode.id]);
    missionCardEl.classList.toggle('is-done', done);
    missionTagEl.textContent = done ? 'Tamamlandı' : 'Görev';
    missionTextEl.innerHTML = formatMathHTML(mode.goalText || '');
    modeListEl.querySelectorAll('[data-mode-id]').forEach((b) => {
      b.classList.toggle('is-done', Boolean(completedGoals[b.dataset.modeId]));
    });
  }

  function checkBreakMission() {
    if (completedGoals[mode.id]) return;
    let met = false;
    if (mode.id === 'gravity-exp') met = Math.abs(param - 2.0) < 0.02 && !orb.crashed && !orb.escaped;
    else if (mode.id === 'inv-gravity') met = param === 0;
    else if (mode.id === 'slow-light') {
      const beta = clamp(param, 0.05, 0.94);
      met = 1 / Math.sqrt(1 - beta * beta) >= 2.0;
    } else if (mode.id === 'neg-friction') met = Math.abs(param) < 0.01;
    else if (mode.id === 'big-planck') met = param >= 2.4 && qState.hits >= 25;
    else if (mode.id === 'dense-air') met = param >= 920;
    if (!met) return;
    completedGoals = { ...completedGoals, [mode.id]: true };
    saveDiscoveryProgress({ breakGoals: completedGoals });
    syncMissionUI();
    onProgressChange?.();
  }

  function fmtParam() {
    const d = mode.step < 0.1 ? 2 : 0;
    return `${fmtTR(param, d)}${mode.unit}`;
  }

  function syncUI() {
    modeListEl.querySelectorAll('[data-mode-id]').forEach((b) => {
      b.classList.toggle('active', b.dataset.modeId === mode.id);
      b.classList.toggle('is-done', Boolean(completedGoals[b.dataset.modeId]));
    });
    vectorsBtn.classList.toggle('active', showVectors);
    vectorsBtn.setAttribute('aria-pressed', String(showVectors));
    syncMissionUI();
    labelEl.innerHTML = formatMathHTML(mode.paramLabel);
    rangeEl.min = String(mode.min);
    rangeEl.max = String(mode.max);
    rangeEl.step = String(mode.step);
    rangeEl.value = String(clamp(param, mode.min, mode.max));
    valEl.innerHTML = formatMathHTML(fmtParam());
    presetsEl.innerHTML = (mode.presets || [])
      .map((pr) => `<button type="button" class="sd-chip${Math.abs(param - pr.val) < 0.015 ? ' active' : ''}" data-preset-val="${pr.val}">${escHtml(pr.label)}</button>`)
      .join('');
    speedRowEl.querySelectorAll('[data-speed]').forEach((b) => b.classList.toggle('active', Number(b.dataset.speed) === timeScale));
    playBtn.textContent = paused ? 'Sürdür' : 'Duraklat';
    quickBtn.textContent = mode.quickLabel || 'Uygula';
    openSimBtn.textContent = `${discoveryLinkTitle(getSims, mode.simCode)} →`;
    insightEl.textContent = mode.insight;
    hintEl.textContent = mode.hint;
  }

  function stepOrbit(dt) {
    if (orb.crashed || orb.escaped) {
      orb.burst = Math.min(1.5, orb.burst + dt);
      return;
    }
    const sub = 12;
    const hdt = (dt * 1.65) / sub;
    for (let s = 0; s < sub; s++) {
      const r2 = orb.x * orb.x + orb.y * orb.y;
      const r = Math.sqrt(r2);
      if (r < 0.21) {
        orb.crashed = true;
        orb.burst = 0.01;
        break;
      }
      if (r > 3.6) {
        orb.escaped = true;
        break;
      }
      const mag = 1 / Math.pow(r, param);
      const ax = (-mag * orb.x) / r;
      const ay = (-mag * orb.y) / r;
      orb.vx += ax * hdt;
      orb.vy += ay * hdt;
      orb.x += orb.vx * hdt;
      orb.y += orb.vy * hdt;
    }
    orb.trail.push([orb.x, orb.y]);
    if (orb.trail.length > 420) orb.trail.shift();
  }

  function drawPhotonClock(cx, cy, r, phaseVal, title, sub, color) {
    ctx.save();
    ctx.fillStyle = p.scopeBg;
    ctx.strokeStyle = p.borderStrong;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Top & bottom mirrors
    const mw = r * 0.56;
    const my = r * 0.54;
    ctx.strokeStyle = p.metal;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - mw * 0.5, cy - my);
    ctx.lineTo(cx + mw * 0.5, cy - my);
    ctx.moveTo(cx - mw * 0.5, cy + my);
    ctx.lineTo(cx + mw * 0.5, cy + my);
    ctx.stroke();

    // Bouncing photon
    const ping = Math.abs(((phaseVal * 1.4) % 2) - 1);
    const py = cy - my + 4 + ping * (my * 2 - 8);
    ctx.strokeStyle = hexAlpha(color, 0.26);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx, cy - my + 3);
    ctx.lineTo(cx, cy + my - 3);
    ctx.stroke();
    drawSphere(ctx, cx, py, 3.8, color, '#FFFFFF', color, p, 0.9);

    ctx.font = '500 10.5px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = p.ink2;
    ctx.textAlign = 'center';
    drawRichCtxText(ctx, title, cx, cy + r + 15);
    ctx.font = '400 10px "JetBrains Mono", monospace';
    ctx.fillStyle = p.ink3;
    drawRichCtxText(ctx, sub, cx, cy + r + 29);
    ctx.restore();
  }

  function update(dt) {
    t += dt;
    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].r += dt * 135;
      ripples[i].a -= dt * 1.65;
      if (ripples[i].a <= 0) ripples.splice(i, 1);
    }

    if (mode.id === 'gravity-exp') {
      stepOrbit(dt);
    } else if (mode.id === 'inv-gravity') {
      const pad = 34;
      const gPx = param * 38;
      for (const b of balls) {
        b.vy += gPx * dt;
        b.vx *= 0.9992;
        b.vy *= 0.9992;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x - b.r < pad) { b.x = pad + b.r; b.vx = Math.abs(b.vx) * 0.88; ripples.push({ x: pad, y: b.y, r: 4, a: 0.55, c: p[b.key] }); }
        if (b.x + b.r > w - pad) { b.x = w - pad - b.r; b.vx = -Math.abs(b.vx) * 0.88; ripples.push({ x: w - pad, y: b.y, r: 4, a: 0.55, c: p[b.key] }); }
        if (b.y - b.r < pad) { b.y = pad + b.r; b.vy = Math.abs(b.vy) * 0.86; ripples.push({ x: b.x, y: pad, r: 4, a: 0.65, c: p[b.key] }); }
        if (b.y + b.r > h - pad) { b.y = h - pad - b.r; b.vy = -Math.abs(b.vy) * 0.86; ripples.push({ x: b.x, y: h - pad, r: 4, a: 0.65, c: p[b.key] }); }
        b.trail.push([b.x, b.y]);
        if (b.trail.length > 10) b.trail.shift();
      }
      // Ball-to-ball elastic resolution
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i];
          const b = balls[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minD = a.r + b.r;
          if (dist > 0.01 && dist < minD) {
            const nx = dx / dist;
            const ny = dy / dist;
            const ov = (minD - dist) * 0.5;
            a.x -= nx * ov;
            a.y -= ny * ov;
            b.x += nx * ov;
            b.y += ny * ov;
            const dv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
            if (dv > 0) {
              const imp = dv * 0.94;
              a.vx -= imp * nx;
              a.vy -= imp * ny;
              b.vx += imp * nx;
              b.vy += imp * ny;
            }
          }
        }
      }
    } else if (mode.id === 'slow-light') {
      const beta = clamp(param, 0.05, 0.94);
      const gamma = 1 / Math.sqrt(1 - beta * beta);
      const cPx = 225;
      shipX += (beta * cPx * dt) / Math.max(400, w);
      if (shipX > 1.12) {
        shipX = -0.12;
        waves.length = 0;
      }
      worldClock += dt;
      shipClock += dt / gamma;
      waveTimer += dt;
      if (waveTimer > 0.24) {
        waveTimer = 0;
        waves.push({ x: shipX * w, y: h * 0.42, r: 6 });
        if (waves.length > 18) waves.shift();
      }
      for (const wv of waves) wv.r += cPx * dt;
    } else if (mode.id === 'big-planck') {
      qState.spawnT += dt;
      while (qState.spawnT >= 0.085) {
        qState.spawnT -= 0.085;
        spawnQuantumParticle();
      }
      for (let i = qState.particles.length - 1; i >= 0; i--) {
        const pt = qState.particles[i];
        pt.u += dt * 0.72;
        if (!pt.passed && pt.u >= 0.36) {
          pt.passed = true;
          const targetY = sampleDiffractionY(param);
          pt.vyNorm = (targetY - pt.yNorm) / ((1 - 0.36) / 0.72);
        }
        pt.yNorm += pt.vyNorm * dt;
        if (pt.u >= 1) {
          const f = clamp((pt.yNorm + 1) * 0.5, 0, 0.999);
          const idx = Math.floor(f * qState.bins.length);
          qState.bins[idx] += 1;
          qState.hits += 1;
          qState.particles.splice(i, 1);
          checkBreakMission();
        }
      }
    } else if (mode.id === 'dense-air') {
      const densNorm = clamp(param / 1400, 0, 1);
      floaters.forEach((fl, idx) => {
        const mat = DENSE_MATERIALS[idx];
        fl.subFrac = clamp(fl.y * 5.2 + 0.45, 0, 1);
        const acc = (1 - (param / mat.rho) * fl.subFrac) * 0.96;
        const drag = (0.15 + densNorm * 3.9) * fl.vy;
        fl.vy += (acc - drag) * dt;
        fl.y += fl.vy * dt;
        if (fl.y > 1) { fl.y = 1; fl.vy *= -0.22; }
        if (fl.y < -0.04) { fl.y = -0.04; fl.vy *= -0.35; }
      });
    } else {
      const trackL = 56;
      const trackR = w - 56;
      const span = Math.max(200, trackR - trackL);
      const growth = Math.exp(-param * dt * 2.1);
      puck.v = clamp(puck.v * growth, -1180, 1180);
      if (Math.abs(puck.v) < 2 && param > 0) puck.v = 0;
      let px = trackL + puck.x * span + puck.v * dt;
      if (px < trackL + 26) { px = trackL + 26; puck.v = Math.abs(puck.v); puck.leftHit = 1; }
      if (px > trackR - 26) { px = trackR - 26; puck.v = -Math.abs(puck.v); puck.rightHit = 1; }
      puck.x = (px - trackL) / span;
      puck.leftHit = Math.max(0, puck.leftHit - dt * 3.6);
      puck.rightHit = Math.max(0, puck.rightHit - dt * 3.6);
      puck.trail.push([px, h * 0.42]);
      if (puck.trail.length > 28) puck.trail.shift();
      if (tick % 2 === 0) {
        puck.hist.push(Math.abs(puck.v));
        if (puck.hist.length > 72) puck.hist.shift();
      }
    }
  }

  function updateReadouts(force = false) {
    if (!force && ++tick % 5 !== 0) return;
    const broken = Math.abs(param - mode.natural) > mode.step * 0.7;
    if (mode.id === 'gravity-exp') {
      const r = Math.hypot(orb.x, orb.y);
      const spd = Math.hypot(orb.vx, orb.vy);
      readoutsEl.innerHTML = renderMetricsHtml([
        { k: 'Aktif üs α', v: fmtTR(param, 2), c: broken ? p.rose : p.emerald },
        { k: 'Uzaklık r', v: `${fmtTR(r, 2)} AU`, c: p.cyan },
        { k: 'Yörünge hızı', v: fmtTR(spd, 2), c: p.ink }
      ]);
    } else if (mode.id === 'inv-gravity') {
      readoutsEl.innerHTML = renderMetricsHtml([
        { k: 'İvme g', v: `${fmtTR(param, 0)} m/s²`, c: param < 0 ? p.rose : param === 0 ? p.cyan : p.emerald },
        { k: 'Dünya oranı', v: `${fmtTR(param / 9.81, 2)} g`, c: p.ink },
        { k: 'Küre sayısı', v: String(balls.length), c: p.amber }
      ]);
    } else if (mode.id === 'slow-light') {
      const beta = clamp(param, 0.05, 0.94);
      const gamma = 1 / Math.sqrt(1 - beta * beta);
      readoutsEl.innerHTML = renderMetricsHtml([
        { k: 'Lorentz γ', v: `${fmtTR(gamma, 2)}×`, c: p.amber },
        { k: 'Görünen boy', v: `%${Math.round(100 / gamma)}`, c: p.cyan },
        { k: 'Gemi zamanı', v: `${fmtTR(shipClock, 1)} s`, c: p.emerald }
      ]);
    } else if (mode.id === 'big-planck') {
      const spreadPct = Math.round(clamp((0.04 + param * 0.095) * 180, 8, 99));
      readoutsEl.innerHTML = renderMetricsHtml([
        { k: 'Planck ölçeği', v: `${fmtTR(param, 2)}×`, c: p.violet },
        { k: 'Saçılma genişliği', v: `%${spreadPct}`, c: p.amber },
        { k: 'Dedektör vuruşu', v: String(qState.hits), c: p.cyan }
      ]);
    } else if (mode.id === 'dense-air') {
      const floatCount = DENSE_MATERIALS.filter((m) => param >= m.rho).length;
      readoutsEl.innerHTML = renderMetricsHtml([
        { k: 'Ortam ρ', v: `${Math.round(param)} kg/m³`, c: p.cyan },
        { k: 'Yüzen cisim', v: `${floatCount} / ${DENSE_MATERIALS.length}`, c: floatCount > 0 ? p.emerald : p.ink3 },
        { k: 'Suya oranı', v: `${fmtTR(param / 1000, 2)}×`, c: p.amber }
      ]);
    } else {
      readoutsEl.innerHTML = renderMetricsHtml([
        { k: 'Sürtünme μ', v: fmtTR(param, 2), c: param < 0 ? p.rose : param === 0 ? p.cyan : p.emerald },
        { k: 'Anlık sürat', v: `${Math.round(Math.abs(puck.v) * 0.1)} m/s`, c: p.ink }
      ]);
    }
  }

  function render() {
    if (!ctx) return;
    const broken = Math.abs(param - mode.natural) > mode.step * 0.7;

    if (mode.id === 'big-planck') {
      drawBigPlanckScene(ctx, w, h, p, { hScale: param, qState, showVectors, t }, EXTRA_GFX);
      return;
    }
    if (mode.id === 'dense-air') {
      drawDenseAirScene(ctx, w, h, p, { rhoFluid: param, floaters, showVectors, t }, EXTRA_GFX);
      return;
    }
    if (mode.id === 'gravity-exp') {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const sc = Math.min(w, h) * 0.25;
      const px = cx + orb.x * sc;
      const py = cy + orb.y * sc;
      const trailCol = orb.crashed ? p.rose : broken ? p.amber : p.emerald;

      drawStageBackdrop(ctx, w, h, p, [
        [cx, cy, sc * 1.45, '#FFA940', 0.22],
        [px, py, sc * 0.55, p.cyan, 0.14]
      ], false);
      drawStarfield(ctx, w, h, 4219, p);

      // Faint warped gravitational potential wells responding to alpha
      for (let ring = 1; ring <= 5; ring++) {
        const rr = sc * Math.pow(ring * 0.42, 2 / param);
        if (rr < 28 || rr > Math.max(w, h) * 0.72) continue;
        ctx.strokeStyle = hexAlpha(p.ink, p.isDark ? 0.045 : 0.055);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Dashed reference circle for natural r0
      ctx.strokeStyle = p.gridStrong;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 7]);
      ctx.beginPath();
      ctx.arc(cx, cy, sc * 1.24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Dashed Kepler (alpha = 2) reference ghost trajectory from launch state
      if (broken && ghostOrbit.length > 2) {
        ctx.save();
        ctx.strokeStyle = hexAlpha(p.emerald, p.isDark ? 0.28 : 0.34);
        ctx.lineWidth = 1.25;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ghostOrbit.forEach(([ox, oy], i) => {
          const sx = cx + ox * sc;
          const sy = cy + oy * sc;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Luminous fading orbital ribbon
      if (orb.trail.length > 1) {
        const screenPts = orb.trail.map(([ox, oy]) => [cx + ox * sc, cy + oy * sc]);
        drawTaperedTrail(ctx, screenPts, trailCol, 2.7, p);
      }

      // Multi-layer solar corona + photosphere
      ctx.save();
      if (p.isDark) ctx.globalCompositeOperation = 'lighter';
      const pulse = 1 + Math.sin(t * 2.4) * 0.035;
      const corona = ctx.createRadialGradient(cx, cy, 8, cx, cy, 62 * pulse);
      corona.addColorStop(0, p.isDark ? 'rgba(255, 245, 214, 0.95)' : 'rgba(255, 224, 150, 0.9)');
      corona.addColorStop(0.28, 'rgba(255, 193, 94, 0.65)');
      corona.addColorStop(0.62, 'rgba(255, 120, 48, 0.18)');
      corona.addColorStop(1, 'rgba(255, 120, 48, 0)');
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(cx, cy, 62 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawSphere(ctx, cx, cy, 20, '#FFB84D', '#FFF9E6', '#B45309', p, 0.45, -2.1);

      if (!orb.crashed && !orb.escaped) {
        // Subtle radial gravity vector toward star
        const dx = cx - px;
        const dy = cy - py;
        const d = Math.hypot(dx, dy) || 1;
        if (showVectors) {
          const fLen = clamp(42 / Math.pow(d / sc, param * 0.55), 14, 66);
          drawArrow(ctx, px, py, px + (dx / d) * fLen, py + (dy / d) * fLen, hexAlpha(p.rose, 0.8), 1.7, 5.5);
          const vMag = Math.hypot(orb.vx, orb.vy) || 1;
          const vLen = clamp(vMag * 34, 16, 62);
          drawArrow(ctx, px, py, px + (orb.vx / vMag) * vLen, py + (orb.vy / vMag) * vLen, hexAlpha(p.cyan, 0.85), 1.7, 5.5);
        }
        // Star-oriented lit planet
        const lightAng = Math.atan2(cy - py, cx - px);
        drawSphere(ctx, px, py, 9.5, p.cyan, p.cyanLight, p.cyanDark, p, 0.72, lightAng);
      } else if (orb.crashed) {
        drawRipple(ctx, cx, cy, 22 + orb.burst * 130, p.rose, clamp(1 - orb.burst, 0, 0.95), p);
        drawRipple(ctx, cx, cy, 14 + orb.burst * 85, p.amber, clamp(1 - orb.burst * 1.1, 0, 0.9), p);
      }

      const status = orb.crashed
        ? 'Yörünge çöktü — tıklayıp yeniden fırlat'
        : orb.escaped
          ? 'Kaçış hızı aşıldı — tıklayıp yeniden fırlat'
          : Math.abs(param - 2) < 0.02
            ? 'Kararlı Kepler yörüngesi (α = 2,00)'
            : `Açık rozet yörüngesi (α = ${fmtTR(param, 2)})`;
      if (aimDrag) {
        const ax = cx + aimDrag.nx * sc;
        const ay = cy + aimDrag.ny * sc;
        drawSphere(ctx, ax, ay, 8.5, p.cyan, '#FFFFFF', p.cyanDark, p, 0.85);
        drawArrow(ctx, ax, ay, aimDrag.curX, aimDrag.curY, p.emerald, 2.2, 8);
        const launchV = Math.hypot(aimDrag.vx, aimDrag.vy);
        const vc = computeCircularSpeed(Math.hypot(aimDrag.nx, aimDrag.ny), param);
        drawCanvasPill(ctx, clamp(aimDrag.curX + 12, 20, w - 160), clamp(aimDrag.curY - 16, 56, h - 40), `v = ${fmtTR(launchV / Math.max(0.01, vc), 2)} v_c`, p.emerald, p);
      }

      drawCanvasPill(ctx, 26, 22, status, broken ? p.amber : p.emerald, p);
    } else if (mode.id === 'inv-gravity') {
      const pad = 34;
      const gCol = param < 0 ? p.rose : param === 0 ? p.cyan : p.emerald;
      drawStageBackdrop(ctx, w, h, p, [
        [w * 0.5, param < 0 ? pad + 30 : h - pad - 30, 260, gCol, 0.14]
      ]);

      // Precision glass containment frame
      drawRoundRect(ctx, pad, pad, w - pad * 2, h - pad * 2, 14);
      ctx.strokeStyle = p.borderStrong;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Subtle animated gravity field drift chevrons
      if (param !== 0) {
        const dir = param > 0 ? 1 : -1;
        const drift = ((t * param * 9) % 64 + 64) % 64;
        ctx.strokeStyle = hexAlpha(gCol, p.isDark ? 0.14 : 0.16);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let gx = pad + 72; gx < w - pad - 48; gx += 120) {
          for (let gy = pad + 24; gy < h - pad - 24; gy += 64) {
            const yy = pad + 24 + ((gy - pad - 24 + drift) % Math.max(64, h - pad * 2 - 48));
            ctx.moveTo(gx - 6, yy - dir * 3);
            ctx.lineTo(gx, yy + dir * 3);
            ctx.lineTo(gx + 6, yy - dir * 3);
          }
        }
        ctx.stroke();
      }

      for (const rp of ripples) drawRipple(ctx, rp.x, rp.y, rp.r, rp.c, rp.a, p);
      for (const b of balls) {
        if (b.trail.length > 2) drawTaperedTrail(ctx, b.trail, p[b.key], b.r * 0.34, p);
        const cap = b.key[0].toUpperCase() + b.key.slice(1);
        drawSphere(ctx, b.x, b.y, b.r, p[b.key], p[`${b.key}Light`] || '#FFFFFF', p[`${b.key}Dark`] || p.bg, p, 0.42);
        if (showVectors) {
          const spd = Math.hypot(b.vx, b.vy);
          if (spd > 14) {
            const vl = clamp(spd * 0.13, 12, 40);
            drawArrow(ctx, b.x, b.y, b.x + (b.vx / spd) * vl, b.y + (b.vy / spd) * vl, hexAlpha(p.ink, 0.65), 1.3, 4.5);
          }
          if (Math.abs(param) >= 1) {
            const gl = clamp(Math.abs(param) * 1.9, 10, 32);
            drawArrow(ctx, b.x, b.y, b.x, b.y + Math.sign(param) * gl, hexAlpha(gCol, 0.8), 1.5, 4.5);
          }
        }
        void cap;
      }

      const lbl = param < 0 ? `Ters çekim · ${fmtTR(param, 0)} m/s²` : param === 0 ? 'Ağırlıksız boşluk · 0 m/s²' : `Aşağı çekim · +${fmtTR(param, 0)} m/s²`;
      drawCanvasPill(ctx, pad + 14, pad + 12, lbl, gCol, p);
    } else if (mode.id === 'slow-light') {
      const beta = clamp(param, 0.05, 0.94);
      const gamma = 1 / Math.sqrt(1 - beta * beta);
      const cy = h * 0.42;
      const sx = shipX * w;
      const restLen = 136;
      const realLen = restLen / gamma;

      drawStageBackdrop(ctx, w, h, p, [
        [sx + realLen * 0.35, cy, 175, '#5CE1FF', 0.16],
        [sx - realLen * 0.45, cy, 165, '#FF6B8A', 0.14]
      ], false);
      drawStarfield(ctx, w, h, 8821, p, t * beta * 160);

      // Subtle equatorial flight line
      ctx.strokeStyle = p.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(24, cy);
      ctx.lineTo(w - 24, cy);
      ctx.stroke();

      // Doppler-shifted spherical wavefront shells (front blue/violet, rear amber/crimson)
      for (const wv of waves) {
        const fade = clamp(1 - wv.r / (w * 0.56), 0, 0.72);
        if (fade <= 0.01) continue;
        const dg = ctx.createLinearGradient(wv.x - wv.r, wv.y, wv.x + wv.r, wv.y);
        dg.addColorStop(0, hexAlpha('#FF5C7C', fade * (0.4 + beta * 0.6)));
        dg.addColorStop(0.5, hexAlpha('#C8D6FF', fade * 0.52));
        dg.addColorStop(1, hexAlpha('#5CE1FF', fade * (0.45 + beta * 0.55)));
        ctx.save();
        if (p.isDark) ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = dg;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Rest-length ghost blueprint outline (L₀)
      ctx.strokeStyle = hexAlpha(p.ink, 0.24);
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 5]);
      drawRoundRect(ctx, sx - restLen * 0.5, cy - 19, restLen, 38, 19);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '400 10px "JetBrains Mono", monospace';
      ctx.fillStyle = p.ink3;
      ctx.textAlign = 'center';
      drawRichCtxText(ctx, 'L₀', sx, cy - 28);

      // Contracted sculpted metallic hull (L = L₀ / γ)
      const hullH = 32;
      const hg = ctx.createLinearGradient(sx, cy - hullH * 0.5, sx, cy + hullH * 0.5);
      hg.addColorStop(0, p.metalLight);
      hg.addColorStop(0.55, p.metal);
      hg.addColorStop(1, p.metalDark);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(sx, cy, Math.max(10, realLen * 0.5), hullH * 0.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.strokeStyle = hexAlpha(p.cyan, 0.72);
      ctx.lineWidth = 1.3;
      ctx.stroke();
      // Thruster tail glow
      if (p.isDark) ctx.globalCompositeOperation = 'lighter';
      const th = ctx.createRadialGradient(sx - realLen * 0.52, cy, 1, sx - realLen * 0.52, cy, 26 + beta * 22);
      th.addColorStop(0, 'rgba(255, 224, 178, 0.9)');
      th.addColorStop(0.4, 'rgba(255, 107, 138, 0.45)');
      th.addColorStop(1, 'rgba(255, 107, 138, 0)');
      ctx.fillStyle = th;
      ctx.beginPath();
      ctx.arc(sx - realLen * 0.52, cy, 26 + beta * 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Side-by-side live analog photon clocks
      const clockY = h - 86;
      drawPhotonClock(w * 0.5 - 78, clockY, 34, worldClock, 'Dünya saati', `${fmtTR(worldClock, 1)} s`, p.cyan);
      drawPhotonClock(w * 0.5 + 78, clockY, 34, shipClock, 'Gemi saati', `${fmtTR(shipClock, 1)} s`, p.emerald);

      drawCanvasPill(ctx, 26, 22, `v = ${fmtTR(beta, 2)} c · γ = ${fmtTR(gamma, 2)}×`, p.cyan, p);
      drawCanvasPill(ctx, w - 26, 22, 'Önde maviye, arkada kızıla kayma', p.rose, p, 'right');
    } else {
      // Negatif sürtünme
      const trackL = 56;
      const trackR = w - 56;
      const cy = h * 0.42;
      const px = trackL + puck.x * Math.max(200, trackR - trackL);
      const col = param < 0 ? p.rose : param === 0 ? p.cyan : p.emerald;

      drawStageBackdrop(ctx, w, h, p, [
        [px, cy, 170 + Math.abs(puck.v) * 0.14, col, 0.19]
      ]);

      // Precision recessed guide rail
      drawRoundRect(ctx, trackL, cy - 28, trackR - trackL, 56, 12);
      ctx.fillStyle = p.isDark ? 'rgba(255,255,255,0.025)' : 'rgba(9,9,11,0.028)';
      ctx.fill();
      ctx.strokeStyle = hexAlpha(col, 0.34);
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Center illuminated energy strip
      const stripG = ctx.createLinearGradient(trackL, cy, trackR, cy);
      stripG.addColorStop(0, hexAlpha(col, 0.12 + puck.leftHit * 0.6));
      stripG.addColorStop(0.5, hexAlpha(col, 0.28));
      stripG.addColorStop(1, hexAlpha(col, 0.12 + puck.rightHit * 0.6));
      ctx.strokeStyle = stripG;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(trackL + 10, cy);
      ctx.lineTo(trackR - 10, cy);
      ctx.stroke();

      // End bumpers
      const drawBumper = (bx, hit) => {
        ctx.fillStyle = hexAlpha(col, 0.25 + hit * 0.72);
        drawRoundRect(ctx, bx - 4, cy - 22, 8, 44, 4);
        ctx.fill();
      };
      drawBumper(trackL + 4, puck.leftHit);
      drawBumper(trackR - 4, puck.rightHit);

      if (puck.trail.length > 2) drawTaperedTrail(ctx, puck.trail, col, 10, p);
      drawSphere(ctx, px, cy, 20, col, p.isDark ? '#FFFFFF' : p.metalLight, p.metalDark, p, 0.68);
      if (showVectors && Math.abs(puck.v) > 8) {
        const dir = puck.v >= 0 ? 1 : -1;
        drawArrow(ctx, px, cy, px + dir * clamp(Math.abs(puck.v) * 0.11, 26, 110), cy, p.ink, 1.8, 7);
        if (Math.abs(param) > 0.01) {
          const fDir = param > 0 ? -dir : dir;
          drawArrow(ctx, px, cy + 28, px + fDir * clamp(Math.abs(param) * 95, 18, 66), cy + 28, param > 0 ? p.rose : p.emerald, 1.8, 6);
        }
      }

      const scH = clamp(h * 0.24, 96, 138);
      drawOscilloscope(
        ctx,
        56,
        h - scH - 24,
        w - 112,
        scH,
        [{
          fn: (f) => {
            const idx = Math.min(puck.hist.length - 1, Math.floor(f * puck.hist.length));
            return (puck.hist[idx] / 1180) * 1.65 - 0.82;
          },
          color: col,
          width: 2.1,
          fill: true
        }],
        p,
        '|v(t)| sürat grafiği'
      );

      const title = param < 0 ? `Enerji üreten yüzey (μ = ${fmtTR(param, 2)})` : param === 0 ? 'Sürtünmesiz buz hattı (μ = 0)' : `Sönümleyen yüzey (μ = +${fmtTR(param, 2)})`;
      drawCanvasPill(ctx, 26, 22, title, col, p);
    }
  }

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (mode.id === 'gravity-exp') {
      const sc = Math.min(w, h) * 0.25;
      const nx = (x - w * 0.5) / sc;
      const ny = (y - h * 0.5) / sc;
      aimDrag = { startX: x, startY: y, curX: x, curY: y, nx, ny, vx: 0, vy: 0, dragged: false };
      canvas.setPointerCapture?.(e.pointerId);
      render();
    } else if (mode.id === 'inv-gravity') {
      const keys = ['cyan', 'amber', 'emerald', 'violet', 'rose'];
      balls.push({
        x: clamp(x, 54, w - 54),
        y: clamp(y, 54, h - 54),
        vx: (Math.random() - 0.5) * 200,
        vy: (Math.random() - 0.5) * 140,
        r: 11 + Math.random() * 8,
        key: keys[balls.length % keys.length],
        trail: []
      });
      if (balls.length > 26) balls.shift();
      updateReadouts(true);
    } else if (mode.id === 'big-planck') {
      for (let i = 0; i < 6; i++) spawnQuantumParticle();
      render();
    } else if (mode.id === 'dense-air') {
      resetFloaters();
      render();
    } else if (mode.id === 'neg-friction') {
      const dir = x >= puck.x * w ? 1 : -1;
      puck.v = dir * Math.max(260, Math.min(680, Math.abs(x - puck.x * w) * 1.4));
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!aimDrag || mode.id !== 'gravity-exp') return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const dx = x - aimDrag.startX;
    const dy = y - aimDrag.startY;
    aimDrag.curX = x;
    aimDrag.curY = y;
    aimDrag.dragged = Math.hypot(dx, dy) > 10;
    const sc = Math.min(w, h) * 0.25;
    aimDrag.vx = clamp((dx / sc) * 1.15, -2.4, 2.4);
    aimDrag.vy = clamp((dy / sc) * 1.15, -2.4, 2.4);
    render();
  });
  const finishAim = () => {
    if (!aimDrag) return;
    const d = aimDrag;
    aimDrag = null;
    if (d.dragged) resetOrbit(d.nx, d.ny, d.vx, d.vy, false);
    else resetOrbit(d.nx, d.ny, null, null, false);
    paused = false;
    playBtn.textContent = 'Duraklat';
    updateReadouts(true);
    render();
  };
  canvas.addEventListener('pointerup', finishAim);
  canvas.addEventListener('pointercancel', finishAim);

  presetsEl.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-preset-val]');
    if (!b) return;
    param = Number(b.dataset.presetVal);
    if (mode.id === 'gravity-exp') resetOrbit(1.32, 0, null, null, Math.abs(param - 2) < 0.02);
    if (mode.id === 'big-planck') resetQuantum();
    checkBreakMission();
    syncUI();
    updateReadouts(true);
    render();
  });
  vectorsBtn.addEventListener('click', () => {
    showVectors = !showVectors;
    syncUI();
    render();
  });
  speedRowEl.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-speed]');
    if (!b) return;
    timeScale = Number(b.dataset.speed) || 1;
    speedRowEl.querySelectorAll('[data-speed]').forEach((x) => x.classList.toggle('active', x === b));
  });
  function togglePause() {
    paused = !paused;
    playBtn.textContent = paused ? 'Sürdür' : 'Duraklat';
  }
  playBtn.addEventListener('click', togglePause);
  stepBtn.addEventListener('click', () => {
    paused = true;
    playBtn.textContent = 'Sürdür';
    update(0.06 * timeScale);
    updateReadouts(true);
    render();
  });
  quickBtn.addEventListener('click', () => {
    if (mode.id === 'gravity-exp') {
      resetOrbit(orb.crashed || orb.escaped ? 1.32 : orb.x, orb.crashed || orb.escaped ? 0 : orb.y, null, null, true);
    } else if (mode.id === 'inv-gravity') {
      param = param === 0 ? -9.8 : -param;
    } else if (mode.id === 'slow-light') {
      worldClock = 0;
      shipClock = 0;
      waves.length = 0;
    } else if (mode.id === 'big-planck') {
      resetQuantum();
    } else if (mode.id === 'dense-air') {
      resetFloaters();
    } else {
      puck.v = (puck.v >= 0 ? -1 : 1) * 300;
    }
    paused = false;
    checkBreakMission();
    syncUI();
    updateReadouts(true);
    render();
  });
  openSimBtn.addEventListener('click', () => {
    if (mode.simCode) onOpenSimCode?.(mode.simCode);
  });

  modeListEl.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-mode-id]');
    if (!btn) return;
    mode = BREAK_MODES.find((m) => m.id === btn.dataset.modeId) || BREAK_MODES[0];
    param = mode.def;
    if (mode.id === 'gravity-exp') resetOrbit();
    if (mode.id === 'inv-gravity' && !balls.length) seedBalls();
    if (mode.id === 'big-planck') resetQuantum();
    if (mode.id === 'dense-air') resetFloaters();
    if (mode.id === 'neg-friction') resetPuck();
    syncUI();
    updateReadouts(true);
    render();
  });
  rangeEl.addEventListener('input', () => {
    param = Number(rangeEl.value);
    valEl.innerHTML = formatMathHTML(fmtParam());
    if (mode.id === 'gravity-exp' && (orb.crashed || orb.escaped)) resetOrbit();
    checkBreakMission();
    updateReadouts(true);
    render();
  });
  natBtn.addEventListener('click', () => {
    param = clamp(mode.natural, mode.min, mode.max);
    if (mode.id === 'gravity-exp') resetOrbit();
    if (mode.id === 'big-planck') resetQuantum();
    checkBreakMission();
    syncUI();
    updateReadouts(true);
    render();
  });
  resetBtn.addEventListener('click', () => {
    param = mode.def;
    resetOrbit();
    seedBalls();
    waves.length = 0;
    worldClock = 0;
    shipClock = 0;
    resetQuantum();
    resetFloaters();
    resetPuck();
    syncUI();
    updateReadouts(true);
    render();
  });

  function loop(ts) {
    const dt = lastTs ? clamp((ts - lastTs) / 1000, 0, 0.045) : 0.016;
    lastTs = ts;
    if (!paused && !aimDrag) {
      update(dt * timeScale);
      updateReadouts(false);
    }
    render();
    raf = window.requestAnimationFrame(loop);
  }

  function resize() {
    const r = syncCanvasHiDPI(canvas);
    ctx = r.ctx;
    w = r.w;
    h = r.h;
    if (!balls.length) seedBalls();
    render();
  }

  resetOrbit();
  // Pre-seed a short visible ribbon so first frame immediately sings
  for (let i = 0; i < 65; i++) stepOrbit(0.025);
  syncUI();
  resize();
  updateReadouts(true);

  return {
    start() {
      resize();
      if (!raf) {
        lastTs = 0;
        raf = window.requestAnimationFrame(loop);
      }
    },
    stop() {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    resize,
    togglePause,
    setTheme(nextDark) {
      p = getStudioPalette(nextDark);
      updateReadouts(true);
      render();
    },
    refresh() {
      completedGoals = loadDiscoveryProgress().breakGoals;
      syncUI();
      updateReadouts(true);
      render();
    },
    destroy() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}

// ============================================================================
// 3. DÜELLO — Tarihsel rakip teorileri canlı test et
// ============================================================================

export const DUELS = [
  {
    id: 'fall',
    label: 'Galileo vs. Aristoteles',
    a: { name: 'Galileo Galilei', years: '1564–1642', portrait: 'assets/scientists/portraits/galileo.jpg', tag: 'Vakumda aynı ivme' },
    b: { name: 'Aristoteles', years: 'MÖ 384–322', initials: 'AR', tag: 'Ağır cisim hızlı düşer' },
    paramLabel: 'Kütle oranı M / m',
    min: 2,
    max: 10,
    step: 1,
    def: 6,
    unit: '×',
    verdict: 'Hava direnci kaldırıldığında ağır küre ile hafif bilye aynı anda tabana iner.',
    simCode: 'FİZ.11.1.1-vakum',
  },
  {
    id: 'vision',
    label: 'İbnü’l-Heysem vs. Öklid',
    a: { name: 'İbnü’l-Heysem', years: '965–1040', portrait: 'assets/scientists/portraits/ibnul-heysem.jpg', tag: 'Işık göze girer' },
    b: { name: 'Öklid', years: 'MÖ 325–265', initials: 'ÖK', tag: 'Gözden ışın çıkar' },
    paramLabel: 'Mum parlaklığı',
    min: 0,
    max: 100,
    step: 5,
    def: 85,
    unit: '%',
    verdict: 'Mumu %0’a indirdiğinde görüntü silinir; göz kendi ışığını üretmez, gelen ışığı odaklar.',
    simCode: 'FİZ.11.3.5',
  },
  {
    id: 'light-nature',
    label: 'Huygens vs. Newton',
    a: { name: 'Christiaan Huygens', years: '1629–1695', portrait: 'assets/scientists/portraits/huygens.jpg', tag: 'Dalga girişimi' },
    b: { name: 'Isaac Newton', years: '1643–1727', portrait: 'assets/scientists/portraits/newton.jpg', tag: 'Düz giden tanecik' },
    paramLabel: 'Yarık aralığı d',
    min: 22,
    max: 68,
    step: 2,
    def: 38,
    unit: ' μm',
    verdict: 'Çift yarık perdesinde iki şerit değil çoklu aydınlık-karanlık girişim saçakları oluşur.',
    simCode: 'FİZ.12.3.2',
  },
  {
    id: 'current',
    label: 'Tesla vs. Edison',
    a: { name: 'Nikola Tesla', years: '1856–1943', portrait: 'assets/scientists/portraits/tesla.jpg', tag: 'Yüksek gerilim AC' },
    b: { name: 'Thomas Edison', years: '1847–1931', initials: 'TE', tag: '110 V doğru akım' },
    paramLabel: 'İletim mesafesi',
    min: 5,
    max: 100,
    step: 5,
    def: 60,
    unit: ' km',
    verdict: 'Uzun hatta transformatörsüz düşük gerilim yüksek I²R ısı kaybına yol açar; şehir kararır.',
    simCode: 'FİZ.11.2.13-iletim',
  },
  {
    id: 'atom',
    label: 'Bohr vs. Rutherford',
    a: { name: 'Niels Bohr', years: '1885–1962', portrait: 'assets/scientists/portraits/niels-bohr.jpg', tag: 'Kuantumlu kararlı yörünge' },
    b: { name: 'Ernest Rutherford', years: '1871–1937', portrait: 'assets/scientists/portraits/rutherford.jpg', tag: 'Klasik ivmeli ışıma' },
    paramLabel: 'Enerji düzeyi n',
    min: 1,
    max: 4,
    step: 1,
    def: 2,
    unit: '',
    verdict: 'Klasik elektrodinamiğe göre ivmeli elektron çekirdeğe çökerdi; Bohr’un kesikli düzeyleri kararlı atomu ve çizgi spektrumlarını açıkladı.',
    simCode: 'FİZ.12.4.7'
  },
  {
    id: 'orbits',
    label: 'Kepler vs. Batlamyus',
    a: { name: 'Johannes Kepler', years: '1571–1630', portrait: 'assets/scientists/portraits/kepler.jpg', tag: 'Odakta Güneş, eliptik yörünge' },
    b: { name: 'Batlamyus', years: 'MS 100–170', initials: 'BA', tag: 'Yer merkezli ilmek (episikl)' },
    paramLabel: 'Dışmerkezlik e',
    min: 0,
    max: 0.65,
    step: 0.05,
    def: 0.4,
    unit: '',
    verdict: 'Tek bir elips ve eşit zamanda eşit alan yasası, gezegenlerin hız değişimini onlarca episikl eklemeden hassas biçimde öngörür.',
    simCode: 'FİZ.12.1.6'
  },
  {
    id: 'buoyancy',
    label: 'Arşimet vs. Kütle yanılgısı',
    a: { name: 'Arşimet', years: 'MÖ 287–212', portrait: 'assets/scientists/portraits/arsimet.jpg', tag: 'Yüzme özkütleye bağlıdır' },
    b: { name: 'Kütle yanılgısı', years: 'Yaygın sezgi', initials: 'KY', tag: 'Ağır cisim daima batar' },
    paramLabel: 'Sıvı yoğunluğu ρ',
    min: 400,
    max: 1600,
    step: 50,
    def: 1000,
    unit: ' kg/m³',
    verdict: 'Yüzme veya batmayı toplam kütle değil, cismin ortalama özkütlesi ile sıvının özkütlesinin oranı belirler.',
    simCode: 'FİZ.9.3.5',
  }
];

export function createHistoricalDuelsMod({ stageEl, panelEl, isDark: initDark, getSims, onOpenSimCode, onProgressChange }) {
  let p = getStudioPalette(initDark);
  let duel = DUELS[0];
  let param = duel.def;
  let paused = false;
  let airDragOn = false;
  let votes = loadDiscoveryProgress().duelVotes;
  let t = 0;
  let fallT = 0;
  let photonFlash = 0;
  let collapseT = 0;
  let raf = 0;
  let lastTs = 0;
  let ctx = null;
  let w = 900;
  let h = 600;
  const imgCache = new Map();

  for (const d of DUELS) {
    for (const side of [d.a, d.b]) {
      if (side.portrait && !imgCache.has(side.portrait) && typeof Image !== 'undefined') {
        const im = new Image();
        im.src = side.portrait;
        imgCache.set(side.portrait, im);
      }
    }
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'sd-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Tarihsel fizik teorileri karşılaştırma sahnesi');
  stageEl.appendChild(canvas);

  panelEl.innerHTML = `
    <div class="sd-group">
      <div class="sd-label-row">
        <span class="sd-label">Karşılaşma</span>
        <span class="sd-mono" data-duel-score>0 / ${DUELS.length}</span>
      </div>
      <div class="sd-choices" data-duel-list></div>
    </div>
    <div class="sd-group">
      <div class="sd-label" data-vote-label>Tahminini seç</div>
      <div class="sd-duel-pair" data-rivals></div>
      <p class="sd-feedback" data-vote-feedback></p>
    </div>
    <div class="sd-group">
      <div class="sd-slider-row">
        <div class="sd-slider-head">
          <label for="sdDuelRange" data-param-label></label>
          <output class="sd-mono" data-param-val></output>
        </div>
        <input id="sdDuelRange" class="sd-range" type="range" />
      </div>
      <div class="sd-actions">
        <button type="button" class="sd-btn ghost" data-toggle-play>Duraklat</button>
        <button type="button" class="sd-btn ghost" data-replay hidden>Tekrar bırak</button>
        <button type="button" class="sd-btn ghost" data-air-drag aria-pressed="false" hidden>Hava: Vakum</button>
        <button type="button" class="sd-btn ghost" data-photon-btn hidden>Foton gönder</button>
      </div>
    </div>
    <div class="sd-group">
      <dl class="sd-metrics" data-metrics></dl>
    </div>
    <div class="sd-group">
      <p class="sd-note" data-verdict></p>
      <div class="sd-actions">
        <button type="button" class="sd-btn ghost" data-reveal-verdict>Sonucu aç</button>
      </div>
      <div class="sd-link-stack">
        <button type="button" class="sd-text-link" data-open-sim></button>
      </div>
    </div>
  `;

  const listEl = panelEl.querySelector('[data-duel-list]');
  const scoreEl = panelEl.querySelector('[data-duel-score]');
  const voteLabelEl = panelEl.querySelector('[data-vote-label]');
  const voteFeedbackEl = panelEl.querySelector('[data-vote-feedback]');
  const rivalsEl = panelEl.querySelector('[data-rivals]');
  const labelEl = panelEl.querySelector('[data-param-label]');
  const valEl = panelEl.querySelector('[data-param-val]');
  const rangeEl = panelEl.querySelector('#sdDuelRange');
  const playBtn = panelEl.querySelector('[data-toggle-play]');
  const replayBtn = panelEl.querySelector('[data-replay]');
  const airDragBtn = panelEl.querySelector('[data-air-drag]');
  const photonBtn = panelEl.querySelector('[data-photon-btn]');
  function fmtDuelParam() {
    const d = duel.step < 0.1 ? 2 : duel.step < 1 ? 1 : 0;
    return `${fmtTR(param, d)}${duel.unit}`;
  }
  const metricsEl = panelEl.querySelector('[data-metrics]');
  const verdictEl = panelEl.querySelector('[data-verdict]');
  const revealBtn = panelEl.querySelector('[data-reveal-verdict]');
  const openBtn = panelEl.querySelector('[data-open-sim]');

  listEl.innerHTML = DUELS.map(
    (d) => `<button type="button" class="sd-choice" data-duel-id="${d.id}">${formatMathHTML(d.label)}</button>`
  ).join('');

  function avatarHtml(person) {
    if (person.portrait) {
      return `<img class="sd-avatar" src="${escHtml(person.portrait)}" alt="${escHtml(person.name)}" loading="lazy" />`;
    }
    return `<span class="sd-duel-monogram" aria-hidden="true">${escHtml(person.initials || '?')}</span>`;
  }

  function updateDuelMetrics() {
    if (duel.id === 'fall') {
      const durH = 1.5;
      const durGal = airDragOn ? 1.5 * (1 + Math.min(0.45, (param - 1) * 0.04)) : 1.5;
      const durAri = 1.5 * Math.sqrt(param * 0.65);
      metricsEl.innerHTML = renderMetricsHtml([
        { k: 'Ortam', v: airDragOn ? 'Hava direnci' : 'Vakum', c: airDragOn ? p.amber : p.cyan },
        { k: 'Ağır cisim t', v: `${fmtTR(durH, 2)} s`, c: p.ink },
        { k: 'Sol fark Δt', v: `+${fmtTR(durGal - durH, 2)} s`, c: p.emerald },
        { k: 'Sağ fark Δt', v: `+${fmtTR(durAri - durH, 2)} s`, c: p.rose }
      ]);
    } else if (duel.id === 'vision') {
      metricsEl.innerHTML = renderMetricsHtml([
        { k: 'Kaynak ışığı', v: `%${Math.round(param)}`, c: p.amber },
        { k: 'Yansıyan sinyal', v: `%${Math.round(param)}`, c: p.emerald },
        { k: 'Karanlıkta görüş', v: param === 0 ? 'Yok' : 'Var', c: p.cyan }
      ]);
    } else if (duel.id === 'light-nature') {
      const fringeMm = ((550e-9 * 1.5) / (param * 1e-6)) * 1000;
      const bands = Math.max(3, Math.round(11 - param * 0.1));
      metricsEl.innerHTML = renderMetricsHtml([
        { k: 'Yarık aralığı d', v: `${Math.round(param)} μm`, c: p.cyan },
        { k: 'Saçak Δx', v: `${fmtTR(fringeMm, 1)} mm`, c: p.emerald },
        { k: 'Aydınlık saçak', v: `~${bands} şerit`, c: p.amber },
        { k: 'Tanecik tahmini', v: '2 şerit', c: p.rose }
      ]);
    } else if (duel.id === 'atom') {
      const n = Math.round(param);
      const energy = -13.6 / (n * n);
      const rAng = 0.529 * n * n;
      metricsEl.innerHTML = renderMetricsHtml([
        { k: 'Yörünge n', v: String(n), c: p.cyan },
        { k: 'Enerji Eₙ', v: `${fmtTR(energy, 2)} eV`, c: p.emerald },
        { k: 'Yarıçap rₙ', v: `${fmtTR(rAng, 2)} Å`, c: p.amber },
        { k: 'Klasik ömür', v: '~10⁻¹¹ s', c: p.rose }
      ]);
    } else if (duel.id === 'orbits') {
      const vRatio = (1 + param) / Math.max(0.2, 1 - param);
      metricsEl.innerHTML = renderMetricsHtml([
        { k: 'Dışmerkezlik e', v: fmtTR(param, 2), c: p.cyan },
        { k: 'v_enberi / v_enöte', v: `${fmtTR(vRatio, 2)}×`, c: p.emerald },
        { k: 'Kepler modeli', v: '1 elips', c: p.amber },
        { k: 'Batlamyus', v: 'Çoklu ilmek', c: p.rose }
      ]);
    } else if (duel.id === 'buoyancy') {
      const hullFloats = param >= 750;
      const woodFloats = param >= 600;
      metricsEl.innerHTML = renderMetricsHtml([
        { k: 'Sıvı ρ', v: `${Math.round(param)} kg/m³`, c: p.cyan },
        { k: 'Boş çelik tekne', v: hullFloats ? 'Yüzer' : 'Batar', c: hullFloats ? p.emerald : p.rose },
        { k: 'Ahşap blok', v: woodFloats ? 'Yüzer' : 'Batar', c: woodFloats ? p.emerald : p.rose },
        { k: 'Belirleyici', v: 'Ortalama ρ', c: p.amber }
      ]);
    } else {
      const dcLoss = clamp(Math.round((param / 100) * 86), 8, 92);
      const acLoss = clamp((param / 100) * 3.8, 0.2, 4.5);
      metricsEl.innerHTML = renderMetricsHtml([
        { k: 'Hat uzunluğu', v: `${Math.round(param)} km`, c: p.ink },
        { k: 'AC ısı kaybı', v: `%${fmtTR(acLoss, 1)}`, c: p.emerald },
        { k: 'DC ısı kaybı', v: `%${dcLoss}`, c: p.rose },
        { k: 'Ulaşan güç (AC)', v: `%${fmtTR(100 - acLoss, 1)}`, c: p.cyan }
      ]);
    }
  }

  function syncUI() {
    const vote = votes[duel.id] || null;
    const revealed = Boolean(vote);
    const doneCount = DUELS.filter((d) => Boolean(votes[d.id])).length;
    const correctCount = DUELS.filter((d) => votes[d.id] === 'a').length;
    scoreEl.textContent = `${doneCount} / ${DUELS.length} (${correctCount} doğru)`;
    listEl.querySelectorAll('[data-duel-id]').forEach((b) => {
      const id = b.dataset.duelId;
      b.classList.toggle('active', id === duel.id);
      b.classList.toggle('is-done', Boolean(votes[id]));
    });
    voteLabelEl.textContent = revealed ? 'Deney sonucu' : 'Hangi sav deneyle doğrulanır?';
    const sides = [
      { key: 'a', person: duel.a, col: revealed ? p.emerald : p.cyan, role: revealed ? 'Doğrulanan' : 'Sol sav' },
      { key: 'b', person: duel.b, col: revealed ? p.rose : p.amber, role: revealed ? 'Karşı sav' : 'Sağ sav' }
    ];
    rivalsEl.innerHTML = sides
      .map(({ key, person, col, role }) => {
        let cls = 'sd-duel-row is-pickable';
        if (revealed) {
          if (key === 'a') cls += ' is-correct';
          else if (vote === 'b') cls += ' is-wrong';
        }
        return `
        <button type="button" class="${cls}" data-vote="${key}"${revealed ? ' disabled' : ''}>
          ${avatarHtml(person)}
          <span class="sd-duel-meta">
            <span class="sd-duel-name">${escHtml(person.name)}</span>
            <span class="sd-duel-tag" style="color:${col}">${escHtml(person.tag)}</span>
          </span>
          <span class="sd-duel-year">${escHtml(role)}</span>
        </button>`;
      })
      .join('');
    voteFeedbackEl.classList.toggle('is-ok', vote === 'a');
    voteFeedbackEl.classList.toggle('is-err', vote === 'b');
    voteFeedbackEl.textContent = vote === 'a'
      ? `Doğru tahmin! ${duel.a.name} deneyle örtüştü.`
      : vote === 'b'
        ? `Deney farklı söylüyor: ${duel.a.name} modeli gözlemle uyuştu.`
        : '';
    labelEl.innerHTML = formatMathHTML(duel.paramLabel);
    rangeEl.min = String(duel.min);
    rangeEl.max = String(duel.max);
    rangeEl.step = String(duel.step);
    rangeEl.value = String(param);
    valEl.innerHTML = formatMathHTML(fmtDuelParam());
    playBtn.textContent = paused ? 'Sürdür' : 'Duraklat';
    replayBtn.hidden = duel.id !== 'fall';
    airDragBtn.hidden = duel.id !== 'fall';
    photonBtn.hidden = duel.id !== 'atom';
    airDragBtn.classList.toggle('active', airDragOn);
    airDragBtn.setAttribute('aria-pressed', String(airDragOn));
    airDragBtn.textContent = airDragOn ? 'Hava: Açık' : 'Hava: Vakum';
    verdictEl.innerHTML = revealed
      ? formatMathHTML(duel.id === 'fall' && airDragOn ? 'Hava ortamında hafif cisim dirençten daha çok etkilenir; vakuma dönünce iki küre aynı anda düşer.' : duel.verdict)
      : 'Yukarıdaki iki bilim insanından birini seçerek tahminini kilitle veya sahnedeki sürgüyle deneyi gözlemle.';
    revealBtn.textContent = revealed ? 'Tahmini sıfırla' : 'Sonucu aç';
    openBtn.textContent = `${discoveryLinkTitle(getSims, duel.simCode)} →`;
    updateDuelMetrics();
  }

  function drawMedallion(x, y, person, color) {
    const r = 17;
    const im = person.portrait ? imgCache.get(person.portrait) : null;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    if (im && im.complete && im.naturalWidth > 0) {
      ctx.drawImage(im, x - r, y - r, r * 2, r * 2);
    } else {
      ctx.fillStyle = p.well;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.font = '600 11px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = p.ink2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(person.initials || person.name.slice(0, 2), x, y + 0.5);
    }
    ctx.restore();
    ctx.strokeStyle = hexAlpha(color, 0.72);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = '500 12.5px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = p.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(person.name, x + r + 11, y + 1);
    ctx.font = '400 10.5px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = p.ink3;
    ctx.textBaseline = 'top';
    ctx.fillText(person.tag, x + r + 11, y + 2);
  }

  function drawFallHalf(x0, sw, isGalileo) {
    const col = isGalileo ? p.emerald : p.rose;
    const jarW = Math.min(sw * 0.68, 250);
    const jarX = x0 + (sw - jarW) * 0.5;
    const jarTop = 94;
    const jarBot = h - 74;
    const span = jarBot - jarTop - 42;

    // Sleek vacuum glass cylinder bell jar
    const domeR = jarW * 0.22;
    const jg = ctx.createLinearGradient(jarX, 0, jarX + jarW, 0);
    jg.addColorStop(0, p.isDark ? 'rgba(255,255,255,0.09)' : 'rgba(9,9,11,0.06)');
    jg.addColorStop(0.16, 'rgba(255,255,255,0.015)');
    jg.addColorStop(0.84, 'rgba(255,255,255,0.01)');
    jg.addColorStop(1, p.isDark ? 'rgba(255,255,255,0.07)' : 'rgba(9,9,11,0.05)');
    drawRoundRect(ctx, jarX, jarTop, jarW, jarBot - jarTop, domeR);
    ctx.fillStyle = jg;
    ctx.fill();
    ctx.strokeStyle = p.glassEdge;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Inner graduated ticks
    ctx.strokeStyle = p.grid;
    ctx.beginPath();
    for (let i = 1; i <= 7; i++) {
      const gy = jarTop + 28 + (span * i) / 7;
      ctx.moveTo(jarX + 10, gy);
      ctx.lineTo(jarX + 19, gy);
    }
    ctx.stroke();

    // Pedestal base
    drawRoundRect(ctx, jarX - 10, jarBot, jarW + 20, 12, 4);
    ctx.fillStyle = p.isDark ? '#1A1D26' : '#D8DCE4';
    ctx.fill();

    const heavyR = clamp(12 + param * 0.9, 13, 21);
    const lightR = 8;
    const durHeavy = 1.5;
    const durLight = isGalileo
      ? (airDragOn ? 1.5 * (1 + Math.min(0.45, (param - 1) * 0.04)) : 1.5)
      : 1.5 * Math.sqrt(param * 0.65);
    const fH = clamp(fallT / durHeavy, 0, 1);
    const fL = clamp(fallT / durLight, 0, 1);
    const y0 = jarTop + 34;
    const yH = y0 + fH * fH * (jarBot - heavyR - y0);
    const yL = y0 + fL * fL * (jarBot - lightR - y0);
    const xH = x0 + sw * 0.39;
    const xL = x0 + sw * 0.62;

    // Ghost vertical alignment bar & strobe drops
    for (let st = 0.25; st < 0.95; st += 0.25) {
      if (fH > st) {
        ctx.fillStyle = hexAlpha(p.amber, 0.16);
        ctx.beginPath();
        ctx.arc(xH, y0 + st * st * (jarBot - heavyR - y0), heavyR * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
      if (fL > st) {
        ctx.fillStyle = hexAlpha(p.cyan, 0.16);
        ctx.beginPath();
        ctx.arc(xL, y0 + st * st * (jarBot - lightR - y0), lightR * 0.78, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawSphere(ctx, xH, yH, heavyR, p.amber, p.amberLight, p.amberDark, p, 0.45);
    drawSphere(ctx, xL, yL, lightR, p.cyan, p.cyanLight, p.cyanDark, p, 0.55);

    if (fH >= 1) {
      const dtH = fallT - durHeavy;
      drawRipple(ctx, xH, jarBot - 1, dtH * 70, p.amber, clamp(0.8 - dtH * 1.4, 0, 0.8), p);
    }
    if (fL >= 1) {
      const dtL = fallT - durLight;
      drawRipple(ctx, xL, jarBot - 1, dtL * 70, p.cyan, clamp(0.8 - dtL * 1.4, 0, 0.8), p);
    }

    ctx.font = '400 11px "JetBrains Mono", monospace';
    ctx.fillStyle = col;
    ctx.textAlign = 'center';
    ctx.fillText(
      isGalileo
        ? (airDragOn ? `Hava gecikmesi: +${fmtTR(durLight - durHeavy, 2)} s` : 'Δt = 0,00 s · Eşzamanlı')
        : `Gecikme: +${fmtTR(durLight - durHeavy, 2)} s`,
      x0 + sw * 0.5,
      jarBot + 32
    );
  }

  function drawVisionHalf(x0, sw, isHaytham) {
    const lum = param / 100;
    const cy = h * 0.54;
    const candleX = x0 + sw * 0.23;
    const eyeX = x0 + sw * 0.73;
    const flicker = Math.sin(t * 9.5) * 1.6 + Math.cos(t * 15) * 0.8;

    // Candle light radial illumination
    if (lum > 0.02) {
      ctx.save();
      if (p.isDark) ctx.globalCompositeOperation = 'lighter';
      const cg = ctx.createRadialGradient(candleX, cy - 26, 2, candleX, cy - 26, 150 * lum);
      cg.addColorStop(0, `rgba(255, 224, 150, ${0.42 * lum})`);
      cg.addColorStop(0.5, `rgba(255, 165, 64, ${0.14 * lum})`);
      cg.addColorStop(1, 'rgba(255, 140, 40, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(candleX, cy - 26, 150 * lum, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Candle body
    const cw = 18;
    const ch = 64;
    drawRoundRect(ctx, candleX - cw * 0.5, cy - 10, cw, ch, 4);
    ctx.fillStyle = p.isDark ? '#D9D4C8' : '#E7E2D6';
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.stroke();

    // Flame teardrop
    const flameTipY = cy - 16 - 30 * lum;
    if (lum > 0.02) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(candleX, cy - 12);
      ctx.quadraticCurveTo(candleX - 11 * lum, cy - 22, candleX + flicker * lum, flameTipY);
      ctx.quadraticCurveTo(candleX + 11 * lum, cy - 22, candleX, cy - 12);
      const fg = ctx.createLinearGradient(candleX, flameTipY, candleX, cy - 12);
      fg.addColorStop(0, '#FFF8DC');
      fg.addColorStop(0.55, '#FFB84D');
      fg.addColorStop(1, '#F97316');
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.restore();
    }

    // Optical rays
    const pupilX = eyeX - 36;
    if (isHaytham && lum > 0.02) {
      drawGlowBeam(ctx, candleX, flameTipY + 4, pupilX, cy, '#FFC15E', 1.8, p, lum * 0.9);
      drawGlowBeam(ctx, candleX, cy + 44, pupilX, cy, '#7AA7FF', 1.5, p, lum * 0.72);
      // Crossed internal projection onto curved retina (inverted!)
      drawGlowBeam(ctx, pupilX, cy, eyeX + 34, cy + 20, '#FFC15E', 1.5, p, lum * 0.85);
      drawGlowBeam(ctx, pupilX, cy, eyeX + 34, cy - 18, '#7AA7FF', 1.3, p, lum * 0.65);
    } else if (!isHaytham) {
      ctx.save();
      ctx.strokeStyle = hexAlpha(p.rose, 0.55);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 6]);
      ctx.lineDashOffset = t * 42;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(pupilX, cy);
        ctx.lineTo(candleX + 10, cy + k * 24);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Sculpted cross-section eye globe
    ctx.fillStyle = p.scopeBg;
    ctx.strokeStyle = p.borderStrong;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(eyeX, cy, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cornea lens
    ctx.fillStyle = p.glassFill;
    ctx.strokeStyle = p.glassEdge;
    ctx.beginPath();
    ctx.ellipse(pupilX + 4, cy, 7, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Glowing inverted retinal miniature flame
    if (isHaytham && lum > 0.05) {
      drawSphere(ctx, eyeX + 35, cy + 16, 4.5 * lum, '#FFC15E', '#FFF8DC', '#F97316', p, 0.9);
      ctx.strokeStyle = hexAlpha('#FFC15E', lum * 0.7);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(eyeX + 35, cy - 12);
      ctx.lineTo(eyeX + 35, cy + 12);
      ctx.stroke();
    }

    ctx.font = '400 11px "JetBrains Mono", monospace';
    ctx.fillStyle = isHaytham ? (lum > 0.05 ? p.emerald : p.ink3) : p.rose;
    ctx.textAlign = 'center';
    ctx.fillText(
      isHaytham ? (lum > 0.05 ? 'Retinada ters görüntü oluştu' : 'Işık yok → görüntü karanlık') : 'Karanlıkta bile ışın çiziyor',
      x0 + sw * 0.5,
      h - 46
    );
  }

  function drawLightHalf(x0, sw, isWave) {
    const cy = h * 0.53;
    const slitX = x0 + sw * 0.36;
    const screenX = x0 + sw * 0.78;
    const halfD = clamp(param * 0.55, 14, 42);
    const s1 = cy - halfD;
    const s2 = cy + halfD;
    const spanH = Math.min(h * 0.62, 310);

    // Incoming beam / source
    drawGlowBeam(ctx, x0 + 28, cy, slitX - 4, s1, isWave ? p.emerald : p.amber, 1.5, p, 0.6);
    drawGlowBeam(ctx, x0 + 28, cy, slitX - 4, s2, isWave ? p.emerald : p.amber, 1.5, p, 0.6);

    if (isWave) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(slitX + 2, cy - spanH * 0.52, screenX - slitX - 4, spanH * 1.04);
      ctx.clip();
      if (p.isDark) ctx.globalCompositeOperation = 'lighter';
      const maxR = Math.hypot(screenX - slitX, spanH * 0.6);
      const step = 18;
      const off = (t * 48) % step;
      for (let r = off; r < maxR; r += step) {
        const a = clamp(1 - r / maxR, 0.04, 0.44);
        ctx.strokeStyle = hexAlpha(p.emerald, a);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(slitX, s1, r, -Math.PI * 0.48, Math.PI * 0.48);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(slitX, s2, r, -Math.PI * 0.48, Math.PI * 0.48);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // Ballistic particle rays & glowing photons
      const spread = 5;
      for (const sy of [s1, s2]) {
        ctx.strokeStyle = hexAlpha(p.amber, 0.16);
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(slitX, sy);
        ctx.lineTo(screenX, sy);
        ctx.stroke();
        for (let k = 0; k < 7; k++) {
          const u = (t * 1.15 + k / 7) % 1;
          const px = slitX + u * (screenX - slitX);
          const py = sy + Math.sin(k * 9.3) * spread * u;
          drawSphere(ctx, px, py, 2.5, p.amber, p.amberLight, p.amberDark, p, 0.75);
        }
      }
    }

    // Slit aperture plate
    ctx.strokeStyle = p.metal;
    ctx.lineWidth = 4;
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(slitX, cy - spanH * 0.5);
    ctx.lineTo(slitX, s1 - 5);
    ctx.moveTo(slitX, s1 + 5);
    ctx.lineTo(slitX, s2 - 5);
    ctx.moveTo(slitX, s2 + 5);
    ctx.lineTo(slitX, cy + spanH * 0.5);
    ctx.stroke();

    // Phosphor screen + continuous smooth intensity curve
    const topS = cy - spanH * 0.5;
    const L = Math.max(80, screenX - slitX);
    const col = isWave ? p.emerald : p.amber;
    ctx.strokeStyle = p.borderStrong;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(screenX, topS);
    ctx.lineTo(screenX, topS + spanH);
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const f = i / 120;
      const py = topS + f * spanH;
      const dy = py - cy;
      let inten;
      if (isWave) {
        const arg = (Math.PI * halfD * 2 * dy) / (18 * L);
        const env = Math.exp(-(dy * dy) / (spanH * spanH * 0.14));
        inten = Math.pow(Math.cos(arg), 2) * env;
      } else {
        inten = Math.exp(-Math.pow(py - s1, 2) / 28) + Math.exp(-Math.pow(py - s2, 2) / 28);
      }
      if (inten > 0.04) {
        ctx.fillStyle = hexAlpha(col, inten * 0.92);
        ctx.fillRect(screenX - 4, py - 1.5, 8, 3);
      }
      const gx = screenX + 8 + inten * Math.min(48, sw * 0.14);
      if (i === 0) ctx.moveTo(gx, py);
      else ctx.lineTo(gx, py);
    }
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  function drawCurrentHalf(x0, sw, isAC) {
    const horizonY = h - 78;
    const genX = x0 + sw * 0.17;
    const cityX = x0 + sw * 0.72;
    const cityW = Math.min(sw * 0.24, 118);
    const loss = isAC ? clamp(param * 0.0011, 0.02, 0.12) : clamp(param * 0.0086, 0.06, 0.89);
    const eff = 1 - loss;
    const wireCol = isAC ? p.cyan : loss > 0.45 ? p.rose : p.amber;

    // Ground line
    ctx.strokeStyle = p.border;
    ctx.beginPath();
    ctx.moveTo(x0 + 18, horizonY);
    ctx.lineTo(x0 + sw - 18, horizonY);
    ctx.stroke();

    // Pylon towers
    const drawTower = (tx) => {
      ctx.strokeStyle = p.metal;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tx - 14, horizonY);
      ctx.lineTo(tx, horizonY - 118);
      ctx.lineTo(tx + 14, horizonY);
      ctx.moveTo(tx - 18, horizonY - 98);
      ctx.lineTo(tx + 18, horizonY - 98);
      ctx.moveTo(tx - 10, horizonY - 58);
      ctx.lineTo(tx + 10, horizonY - 58);
      ctx.stroke();
    };
    const t1 = genX;
    const t2 = cityX - 18;
    drawTower(t1);
    drawTower(t2);

    // Sagging catenary cables
    const cableY = horizonY - 98;
    const sag = 28;
    const midCableX = (t1 + t2) * 0.5;
    if (!isAC && loss > 0.28 && p.isDark) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = hexAlpha(p.rose, loss * 0.36);
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(t1, cableY);
      ctx.quadraticCurveTo(midCableX, cableY + sag, t2, cableY);
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = wireCol;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(t1, cableY);
    ctx.quadraticCurveTo(midCableX, cableY + sag, t2, cableY);
    ctx.stroke();

    // Flowing charges along catenary
    const count = isAC ? 9 : 12;
    for (let i = 0; i < count; i++) {
      const baseU = (i + 0.5) / count;
      const u = isAC ? baseU + Math.sin(t * 7.2) * 0.045 : (baseU + t * 0.36) % 1;
      const cx = (1 - u) * (1 - u) * t1 + 2 * (1 - u) * u * midCableX + u * u * t2;
      const cy = (1 - u) * (1 - u) * cableY + 2 * (1 - u) * u * (cableY + sag) + u * u * cableY;
      drawSphere(ctx, cx, cy, 3.2, wireCol, '#FFFFFF', wireCol, p, 0.8);
    }

    // Subtle rising heat wisps on overloaded DC cable
    if (!isAC && loss > 0.25) {
      ctx.strokeStyle = hexAlpha(p.rose, loss * 0.45);
      ctx.lineWidth = 1.1;
      for (let i = 1; i <= 5; i++) {
        const u = i / 6;
        const hx = t1 + (t2 - t1) * u;
        const hy = cableY + sag * 4 * u * (1 - u);
        ctx.beginPath();
        for (let k = 0; k <= 10; k++) {
          const wy = hy - 8 - k * 3.8 * loss;
          const wx = hx + Math.sin(t * 5 + i + k * 0.7) * 4;
          if (k === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();
      }
    }

    // Architectural city silhouette with brightness tied to delivered power
    const bldgs = [
      [0, 86, 26],
      [29, 128, 30],
      [62, 72, 24],
      [88, 102, 26]
    ];
    for (const [ox, bh, bw] of bldgs) {
      const bx = cityX + (ox / 114) * cityW;
      const wScaled = (bw / 114) * cityW;
      drawRoundRect(ctx, bx, horizonY - bh, wScaled, bh, 2);
      ctx.fillStyle = p.isDark ? '#11141C' : '#CBD1DC';
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 0.8;
      ctx.stroke();
      const rows = Math.floor(bh / 14);
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < 2; c++) {
          const lit = eff > 0.08 && ((r * 3 + c + ox) % 5 !== 0);
          ctx.fillStyle = lit ? hexAlpha('#FFD37A', 0.14 + eff * 0.84) : p.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(9,9,11,0.08)';
          ctx.fillRect(bx + 4 + c * (wScaled * 0.46), horizonY - bh + 9 + r * 13, Math.max(3, wScaled * 0.28), 6);
        }
      }
    }

    ctx.font = '400 11px "JetBrains Mono", monospace';
    ctx.fillStyle = wireCol;
    ctx.textAlign = 'center';
    ctx.fillText(`Şehre ulaşan: %${Math.round(eff * 100)} · Isı kaybı: %${Math.round(loss * 100)}`, x0 + sw * 0.5, horizonY + 32);
  }

  function render() {
    if (!ctx) return;
    const midX = w * 0.5;
    drawStageBackdrop(ctx, w, h, p, [
      [w * 0.25, h * 0.5, 220, p.emerald, 0.08],
      [w * 0.75, h * 0.5, 220, p.rose, 0.07]
    ], duel.id !== 'vision');

    if (duel.id === 'fall') {
      drawFallHalf(0, midX, true);
      drawFallHalf(midX, w - midX, false);
    } else if (duel.id === 'vision') {
      drawVisionHalf(0, midX, true);
      drawVisionHalf(midX, w - midX, false);
    } else if (duel.id === 'light-nature') {
      drawLightHalf(0, midX, true);
      drawLightHalf(midX, w - midX, false);
    } else if (duel.id === 'atom') {
      const n = Math.round(param);
      drawAtomDuelHalf(ctx, w, h, 0, midX, p, true, { targetN: n, t, photonFlash, collapseT }, EXTRA_GFX);
      drawAtomDuelHalf(ctx, w, h, midX, w - midX, p, false, { targetN: n, t, photonFlash, collapseT }, EXTRA_GFX);
    } else if (duel.id === 'orbits') {
      drawOrbitsDuelHalf(ctx, w, h, 0, midX, p, true, { ecc: param, t }, EXTRA_GFX);
      drawOrbitsDuelHalf(ctx, w, h, midX, w - midX, p, false, { ecc: param, t }, EXTRA_GFX);
    } else if (duel.id === 'buoyancy') {
      drawBuoyancyDuelHalf(ctx, w, h, 0, midX, p, true, { rhoLiquid: param, t }, EXTRA_GFX);
      drawBuoyancyDuelHalf(ctx, w, h, midX, w - midX, p, false, { rhoLiquid: param, t }, EXTRA_GFX);
    } else {
      drawCurrentHalf(0, midX, true);
      drawCurrentHalf(midX, w - midX, false);
    }

    renderDividerRail(ctx, midX, h, p);
    drawMedallion(38, 42, duel.a, p.emerald);
    drawMedallion(midX + 38, 42, duel.b, p.rose);
  }

  function togglePause() {
    paused = !paused;
    playBtn.textContent = paused ? 'Sürdür' : 'Duraklat';
  }
  rivalsEl.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-vote]');
    if (!btn || votes[duel.id]) return;
    votes = { ...votes, [duel.id]: btn.dataset.vote };
    saveDiscoveryProgress({ duelVotes: votes });
    if (duel.id === 'fall') fallT = 0;
    syncUI();
    onProgressChange?.();
    render();
  });
  revealBtn.addEventListener('click', () => {
    const next = { ...votes };
    if (next[duel.id]) delete next[duel.id];
    else next[duel.id] = 'revealed';
    votes = next;
    saveDiscoveryProgress({ duelVotes: votes });
    syncUI();
    onProgressChange?.();
    render();
  });
  playBtn.addEventListener('click', togglePause);
  replayBtn.addEventListener('click', () => {
    fallT = 0;
    paused = false;
    playBtn.textContent = 'Duraklat';
    render();
  });
  airDragBtn.addEventListener('click', () => {
    airDragOn = !airDragOn;
    fallT = 0;
    syncUI();
    render();
  });
  photonBtn.addEventListener('click', () => {
    if (duel.id !== 'atom') return;
    param = param < 4 ? Math.round(param) + 1 : 1;
    photonFlash = 1;
    collapseT = 0;
    paused = false;
    syncUI();
    render();
  });
  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-duel-id]');
    if (!btn) return;
    duel = DUELS.find((d) => d.id === btn.dataset.duelId) || DUELS[0];
    param = duel.def;
    fallT = 0;
    photonFlash = 0;
    collapseT = 0;
    syncUI();
    render();
  });
  rangeEl.addEventListener('input', () => {
    const prev = param;
    param = Number(rangeEl.value);
    valEl.innerHTML = formatMathHTML(fmtDuelParam());
    if (duel.id === 'fall') fallT = 0;
    if (duel.id === 'atom' && prev !== param) photonFlash = 1;
    updateDuelMetrics();
    render();
  });
  openBtn.addEventListener('click', () => onOpenSimCode?.(duel.simCode));
  canvas.addEventListener('pointerdown', () => {
    if (duel.id === 'fall') {
      fallT = 0;
      paused = false;
      playBtn.textContent = 'Duraklat';
    } else if (duel.id === 'atom') {
      photonFlash = 1;
      collapseT = 0;
      paused = false;
      playBtn.textContent = 'Duraklat';
      render();
    }
  });

  function loop(ts) {
    const dt = lastTs ? clamp((ts - lastTs) / 1000, 0, 0.05) : 0.016;
    lastTs = ts;
    if (!paused) {
      t += dt;
      if (photonFlash > 0) photonFlash = Math.max(0, photonFlash - dt * 1.45);
      if (duel.id === 'atom') collapseT += dt;
      if (duel.id === 'fall') {
        fallT += dt;
        const maxDur = 1.5 * Math.sqrt(param * 0.65) + 0.9;
        if (fallT > maxDur) fallT = 0;
      }
    }
    render();
    raf = window.requestAnimationFrame(loop);
  }

  function resize() {
    const r = syncCanvasHiDPI(canvas);
    ctx = r.ctx;
    w = r.w;
    h = r.h;
    render();
  }

  syncUI();
  resize();

  return {
    start() {
      resize();
      if (!raf) {
        lastTs = 0;
        raf = window.requestAnimationFrame(loop);
      }
    },
    stop() {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    resize,
    togglePause,
    setTheme(nextDark) {
      p = getStudioPalette(nextDark);
      syncUI();
      render();
    },
    refresh() {
      votes = loadDiscoveryProgress().duelVotes;
      syncUI();
      render();
    },
    destroy() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}

// ============================================================================
// 4. VAKA ÇÖZ — Kanıttan gizli fiziksel büyüklüğü veya bileşeni bul
// ============================================================================

const CASE_TYPES = [
  { id: 'brake', label: 'Fren izi · μ' },
  { id: 'planet', label: 'Gizli gezegen · g' },
  { id: 'circuit', label: 'Kara kutu devre' },
  { id: 'optics', label: 'Perdeli optik oda' },
  { id: 'density', label: 'Taşırma · özkütle' },
  { id: 'halflife', label: 'Yarı ömür · t₁/₂' },
  { id: 'spring', label: 'Gizli yay · k' }
];

const CIRCUIT_OPTS = [
  { id: 'resistor', label: 'Omik direnç (4 Ω)' },
  { id: 'diode', label: 'Yarı iletken diyot' },
  { id: 'bulb', label: 'Akkor flaman' },
  { id: 'open', label: 'Açık devre' }
];

const OPTIC_OPTS = [
  { id: 'mirror', label: 'Düz ayna' },
  { id: 'convex', label: 'İnce kenarlı mercek' },
  { id: 'concave', label: 'Kalın kenarlı mercek' },
  { id: 'prism', label: 'Cam prizma' }
];

const PLANETS = [
  { name: 'Ay', g: 1.62, tint: '#94A3B8' },
  { name: 'Mars', g: 3.72, tint: '#E07A5F' },
  { name: 'Dünya', g: 9.81, tint: '#5CE1FF' },
  { name: 'Neptün', g: 11.15, tint: '#7AA7FF' },
  { name: 'Jüpiter', g: 24.8, tint: '#F59E0B' }
];

export function createForensicsMod({ stageEl, panelEl, isDark: initDark, getSims, onOpenSimCode, onProgressChange }) {
  let p = getStudioPalette(initDark);
  const savedProg = loadDiscoveryProgress();
  let kind = 'optics';
  let state = null;
  let score = savedProg.forensicsSolved;
  let attempts = savedProg.forensicsAttempts;
  let streak = savedProg.forensicsStreak;
  let bestStreak = savedProg.forensicsBestStreak;
  let timedBest = savedProg.forensicsTimedBest || 0;
  let timedActive = false;
  let timedLeft = 90;
  let timedScore = 0;
  let timedAttempts = 0;
  let voltage = 6.5;
  let beamShift = 0;
  let planetProbeT = 1.6;
  let immerseFrac = 0;
  let probeTime = 0;
  let probeMass = 1.0;
  let springPhase = 4;
  let caseAnim = 1;
  let hintOpen = false;
  let circuitSamples = [];
  let halfLifeSamples = [];
  let springSamples = [];
  let opticsDrag = false;
  let reveal = 0;
  let t = 0;
  let raf = 0;
  let lastTs = 0;
  let ctx = null;
  let w = 900;
  let h = 600;

  const canvas = document.createElement('canvas');
  canvas.className = 'sd-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Tersine mühendislik fizik vakası sahnesi');
  stageEl.appendChild(canvas);

  panelEl.innerHTML = `
    <div class="sd-group">
      <div class="sd-label-row">
        <span class="sd-label">Vaka türü</span>
        <span class="sd-mono" data-score>0 çözüldü</span>
      </div>
      <div class="sd-choices" data-case-list></div>
      <div class="sd-timer-pill" data-timer-pill hidden></div>
    </div>
    <div class="sd-group" data-probe-wrap hidden>
      <div class="sd-slider-row">
        <div class="sd-slider-head">
          <label for="sdProbeRange" data-probe-label></label>
          <output class="sd-mono" data-probe-val></output>
        </div>
        <input id="sdProbeRange" class="sd-range" type="range" />
      </div>
      <div class="sd-actions" data-circuit-actions hidden>
        <button type="button" class="sd-btn ghost" data-log-vi>+ (V, I) ölçümü al</button>
        <button type="button" class="sd-btn ghost" data-clear-vi>Temizle</button>
      </div>
      <div class="sd-log-table" data-vi-table hidden></div>
    </div>
    <div class="sd-group" data-replay-wrap hidden>
      <button type="button" class="sd-btn ghost is-full" data-replay-case>Olayı tekrar canlandır</button>
    </div>
    <div class="sd-group">
      <p class="sd-note" data-prompt></p>
      <div class="sd-hint-box" data-clue-box hidden></div>
      <div class="sd-quiz" data-options></div>
      <p class="sd-feedback" data-feedback></p>
    </div>
    <div class="sd-group">
      <div class="sd-actions">
        <button type="button" class="sd-btn ghost" data-toggle-clue>İpucu</button>
        <button type="button" class="sd-btn ghost" data-random-case>Karışık vaka</button>
        <button type="button" class="sd-btn primary" data-new-case>Yeni vaka</button>
      </div>
      <button type="button" class="sd-btn ghost is-full" data-timed-btn>90 sn Sınama başlat</button>
      <div class="sd-link-stack" data-sim-wrap hidden>
        <button type="button" class="sd-text-link" data-open-sim></button>
      </div>
    </div>
  `;

  const listEl = panelEl.querySelector('[data-case-list]');
  const scoreEl = panelEl.querySelector('[data-score]');
  const probeWrap = panelEl.querySelector('[data-probe-wrap]');
  const probeLabel = panelEl.querySelector('[data-probe-label]');
  const probeVal = panelEl.querySelector('[data-probe-val]');
  const probeRange = panelEl.querySelector('#sdProbeRange');
  const promptEl = panelEl.querySelector('[data-prompt]');
  const optionsEl = panelEl.querySelector('[data-options]');
  const circuitActionsEl = panelEl.querySelector('[data-circuit-actions]');
  const logViBtn = panelEl.querySelector('[data-log-vi]');
  const clearViBtn = panelEl.querySelector('[data-clear-vi]');
  const viTableEl = panelEl.querySelector('[data-vi-table]');
  const replayWrap = panelEl.querySelector('[data-replay-wrap]');
  const replayCaseBtn = panelEl.querySelector('[data-replay-case]');
  const clueBoxEl = panelEl.querySelector('[data-clue-box]');
  const clueBtn = panelEl.querySelector('[data-toggle-clue]');
  const simWrapEl = panelEl.querySelector('[data-sim-wrap]');
  const openSimBtn = panelEl.querySelector('[data-open-sim]');
  const feedbackEl = panelEl.querySelector('[data-feedback]');
  const newBtn = panelEl.querySelector('[data-new-case]');
  const randomBtn = panelEl.querySelector('[data-random-case]');
  const timedBtn = panelEl.querySelector('[data-timed-btn]');
  const timerPillEl = panelEl.querySelector('[data-timer-pill]');

  function syncTimerUI() {
    if (timedActive) {
      const secs = Math.max(0, Math.ceil(timedLeft));
      const mm = String(Math.floor(secs / 60)).padStart(2, '0');
      const ss = String(secs % 60).padStart(2, '0');
      timerPillEl.hidden = false;
      timerPillEl.textContent = `⏱ ${mm}:${ss} · Tur: ${timedScore}/${timedAttempts} · Rekor: ${timedBest}`;
      timedBtn.textContent = '90 sn Sınamayı durdur';
      timedBtn.classList.add('active');
    } else {
      timerPillEl.hidden = timedBest <= 0 && timedAttempts === 0;
      timerPillEl.textContent = timedAttempts > 0
        ? `Tur bitti: ${timedScore}/${timedAttempts} doğru · Rekor: ${timedBest}`
        : `90 sn rekoru: ${timedBest} doğru`;
      timedBtn.textContent = '90 sn Sınama başlat';
      timedBtn.classList.remove('active');
    }
  }

  listEl.innerHTML = CASE_TYPES.map(
    (c) => `<button type="button" class="sd-choice" data-case-id="${c.id}">${formatMathHTML(c.label)}</button>`
  ).join('');

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) { return [...arr].sort(() => Math.random() - 0.5); }

  function evalCurrent(id, v) {
    if (id === 'resistor') return v / 4;
    if (id === 'diode') return v < 2.2 ? v * 0.02 : Math.min(4.2, 0.044 + Math.pow((v - 2.2) * 0.52, 2.3));
    if (id === 'bulb') return Math.sqrt(Math.max(0, v)) * 0.92;
    return 0;
  }

  function buildCase(nextKind) {
    kind = nextKind;
    reveal = 0;
    hintOpen = false;
    circuitSamples = [];
    halfLifeSamples = [];
    springSamples = [];
    caseAnim = 0;
    if (kind === 'brake') {
      const mus = [0.25, 0.4, 0.6, 0.8];
      const mu = pick(mus);
      const v0 = pick([14, 18, 22, 26]);
      const d = (v0 * v0) / (2 * 9.81 * mu);
      state = {
        mu,
        v0,
        d,
        answer: String(mu),
        solved: false,
        chosen: null,
        prompt: `Başlangıç hızı ${v0} m/s olan araç ${fmtTR(d, 1)} m kayarak durdu. Sürtünme katsayısı μ kaçtır?`,
        clue: `İş–enerji teoremi: ½ m v₀² = μ m g d → μ = v₀² / (2 g d). Burada v₀² = ${v0 * v0}, 2gd ≈ ${fmtTR(2 * 9.81 * d, 0)}.`,
        explain: `μ = v₀² / (2 g d) = ${fmtTR(mu, 2)}`,
        simCode: 'FİZ.10.2.4',
        options: mus.map((m) => ({ id: String(m), label: `μ = ${fmtTR(m, 2)}` }))
      };
      probeWrap.hidden = true;
      replayWrap.hidden = false;
      circuitActionsEl.hidden = true;
    } else if (kind === 'planet') {
      const target = pick(PLANETS);
      const tEnd = 1.6;
      const dist = 0.5 * target.g * tEnd * tEnd;
      const others = shuffle(PLANETS.filter((pl) => pl.name !== target.name)).slice(0, 3);
      state = {
        target,
        tEnd,
        dist,
        answer: target.name,
        solved: false,
        chosen: null,
        prompt: `Serbest bırakılan sonda ${fmtTR(tEnd, 1)} s sonunda ${fmtTR(dist, 1)} m düştü. Hangi gök cismindesin?`,
        clue: `Serbest düşme: h = ½ g t² → g = 2 h / t². t² = ${fmtTR(tEnd * tEnd, 2)} s² değerini kullan.`,
        explain: `g = 2 h / t² = ${fmtTR(target.g, 2)} m/s² (${target.name})`,
        simCode: 'FİZ.11.1.1-vakum',
        options: shuffle([target, ...others]).map((pl) => ({ id: pl.name, label: `${pl.name} (${fmtTR(pl.g, 2)} m/s²)` }))
      };
      planetProbeT = tEnd;
      probeWrap.hidden = false;
      replayWrap.hidden = false;
      circuitActionsEl.hidden = true;
      probeLabel.textContent = 'İnceleme zamanı t';
      probeRange.min = '0';
      probeRange.max = String(tEnd);
      probeRange.step = '0.08';
      probeRange.value = String(tEnd);
      probeVal.textContent = `${fmtTR(tEnd, 2)} s`;
    } else if (kind === 'circuit') {
      const target = pick(CIRCUIT_OPTS);
      state = {
        answer: target.id,
        solved: false,
        chosen: null,
        prompt: 'Gerilimi tarayıp en az 2–3 (V, I) ölçümü kaydet; mühürlü kutudaki devre elemanı hangisi?',
        clue: 'R = V / I oranı sabitse omik direnç, ~2,2 V sonrası dik yükseliyorsa diyot, voltajla eğim azalıyorsa akkor flamandır.',
        explain: `Kutu içeriği: ${target.label}.`,
        simCode: 'FİZ.10.3.3',
        options: CIRCUIT_OPTS
      };
      probeWrap.hidden = false;
      replayWrap.hidden = true;
      circuitActionsEl.hidden = false;
      probeLabel.textContent = 'Test gerilimi V';
      probeRange.min = '0';
      probeRange.max = '12';
      probeRange.step = '0.2';
      probeRange.value = String(voltage);
      probeVal.textContent = `${fmtTR(voltage, 1)} V`;
      logViBtn.textContent = '+ (V, I) ölçümü al';
    } else if (kind === 'density') {
      const target = pick(DENSITY_METALS);
      const volCm3 = pick([40, 50, 60, 80, 100]);
      immerseFrac = 0;
      const massG = Math.round(target.rho * volCm3);
      state = {
        target,
        volCm3,
        answer: target.id,
        solved: false,
        chosen: null,
        prompt: 'Bloğu suya indirip taşan hacim ile dinamometredeki gerilme azalmasını karşılaştır; gizli metal hangisi?',
        clue: `Özkütle: ρ = m / V. Havadaki ağırlıktan m ≈ ${massG} g, tam batışta taşan hacim V = ${volCm3} cm³ okunur.`,
        explain: `${target.name}: ρ = ${fmtTR(target.rho, 1)} g/cm³ (V = ${volCm3} cm³, m ≈ ${massG} g).`,
        simCode: 'FİZ.9.3.5-tasirma',
        options: DENSITY_METALS.map((m) => ({ id: m.id, label: `${m.name} (${fmtTR(m.rho, 1)} g/cm³)` }))
      };
      probeWrap.hidden = false;
      replayWrap.hidden = true;
      circuitActionsEl.hidden = true;
      probeLabel.textContent = 'Daldırma oranı';
      probeRange.min = '0';
      probeRange.max = '100';
      probeRange.step = '5';
      probeRange.value = '0';
      probeVal.textContent = '%0';
    } else if (kind === 'halflife') {
      const target = pick(HALFLIFE_OPTS);
      probeTime = 0;
      state = {
        halfLife: target.hours,
        answer: target.id,
        solved: false,
        chosen: null,
        prompt: 'Zamanı tarayıp en az 2 (t, N) ölçümü kaydet; başlangıçta 1000 çekirdekli izotopun yarı ömrü kaç saattir?',
        clue: 'Çekirdek sayısı 1000 → 500 değerine düştüğü an doğrudan bir yarı ömre (t₁/₂), 250 ise 2·t₁/₂ değerine eşittir.',
        explain: `t₁/₂ = ${target.hours} saat (t = ${target.hours} saatte N = 500).`,
        simCode: 'FİZ.12.4.8-radyoaktivite',
        options: HALFLIFE_OPTS
      };
      probeWrap.hidden = false;
      replayWrap.hidden = true;
      circuitActionsEl.hidden = false;
      probeLabel.textContent = 'Geçen süre t';
      probeRange.min = '0';
      probeRange.max = '16';
      probeRange.step = '0.5';
      probeRange.value = '0';
      probeVal.textContent = '0,0 saat';
      logViBtn.textContent = '+ (t, N) ölçümü al';
    } else if (kind === 'spring') {
      const target = pick(SPRING_OPTS);
      probeMass = 1.0;
      springPhase = 0;
      state = {
        k: target.k,
        answer: target.id,
        solved: false,
        chosen: null,
        prompt: 'Farklı kütleler asıp (x, F) ölçümlerini tabloya ekle; Hooke yasasından gizli yay sabiti k kaç N/m?',
        clue: 'Hooke yasası: F = m·g = k·x → k = F / x (g = 9,81 m/s², x metre cinsinden).',
        explain: `k = F / x = ${target.k} N/m.`,
        simCode: 'FİZ.10.4.1',
        options: SPRING_OPTS
      };
      probeWrap.hidden = false;
      replayWrap.hidden = true;
      circuitActionsEl.hidden = false;
      probeLabel.textContent = 'Asılı kütle m';
      probeRange.min = '0.2';
      probeRange.max = '4.0';
      probeRange.step = '0.2';
      probeRange.value = '1';
      probeVal.textContent = '1,0 kg';
      logViBtn.textContent = '+ (x, F) ölçümü al';
    } else {
      const target = pick(OPTIC_OPTS);
      beamShift = 0;
      state = {
        answer: target.id,
        solved: false,
        chosen: null,
        prompt: 'Beş paralel lazer ışınını yukarı-aşağı sürükleyip çıkış desenini incele; kapağın altında hangi optik eleman var?',
        clue: 'Işınlar bir noktada toplanıyorsa ince kenarlı mercek, dışa açılıyorsa kalın kenarlı mercek, renklere ayrılıyorsa prizma, geri dönüyorsa aynadır.',
        explain: `Gizli eleman: ${target.label}.`,
        simCode: target.id === 'prism' ? 'FİZ.11.3.8' : 'FİZ.11.3.5',
        options: OPTIC_OPTS
      };
      probeWrap.hidden = false;
      replayWrap.hidden = true;
      circuitActionsEl.hidden = true;
      probeLabel.textContent = 'Işın yüksekliği';
      probeRange.min = '-36';
      probeRange.max = '36';
      probeRange.step = '2';
      probeRange.value = '0';
      probeVal.textContent = '0 mm';
    }
    syncUI();
    render();
  }

  function renderViTable() {
    if (kind === 'circuit') {
      viTableEl.hidden = circuitSamples.length === 0;
      viTableEl.innerHTML = circuitSamples
        .map((s) => `<div class="sd-log-row"><span class="sd-mono">${fmtTR(s.v, 1)} V</span><span class="sd-mono">${fmtTR(s.a, 2)} A</span><span class="sd-mono">${s.a > 0.02 ? `R=${fmtTR(s.v / s.a, 1)} Ω` : '∞ Ω'}</span></div>`)
        .join('');
    } else if (kind === 'halflife') {
      viTableEl.hidden = halfLifeSamples.length === 0;
      viTableEl.innerHTML = halfLifeSamples
        .map((s) => `<div class="sd-log-row"><span class="sd-mono">${fmtTR(s.t, 1)} sa</span><span class="sd-mono">${Math.round(s.n)} N</span><span class="sd-mono">%${fmtTR(s.n / 10, 1)}</span></div>`)
        .join('');
    } else if (kind === 'spring') {
      viTableEl.hidden = springSamples.length === 0;
      viTableEl.innerHTML = springSamples
        .map((s) => `<div class="sd-log-row"><span class="sd-mono">${fmtTR(s.m, 1)} kg</span><span class="sd-mono">${fmtTR(s.f, 1)} N</span><span class="sd-mono">x=${fmtTR(s.x * 100, 1)} cm</span></div>`)
        .join('');
    } else {
      viTableEl.hidden = true;
      viTableEl.innerHTML = '';
    }
  }

  function syncUI() {
    listEl.querySelectorAll('[data-case-id]').forEach((b) => b.classList.toggle('active', b.dataset.caseId === kind));
    syncTimerUI();
    const acc = attempts > 0 ? ` · %${Math.round((score / attempts) * 100)}` : '';
    scoreEl.textContent = streak >= 2 ? `${score} doğru · Seri ${streak}` : `${score} doğru${acc}`;
    clueBoxEl.hidden = !hintOpen || !state.clue;
    clueBoxEl.innerHTML = state.clue ? formatMathHTML(state.clue) : '';
    clueBtn.textContent = hintOpen ? 'İpucunu gizle' : 'İpucu';
    simWrapEl.hidden = !state.chosen || !state.simCode;
    if (state.simCode) openSimBtn.textContent = `${discoveryLinkTitle(getSims, state.simCode)} →`;
    renderViTable();
    promptEl.textContent = state.prompt;
    optionsEl.innerHTML = state.options
      .map((o) => {
        let cls = 'sd-quiz-btn';
        if (state.chosen) {
          if (o.id === state.answer) cls += ' is-correct';
          else if (o.id === state.chosen) cls += ' is-wrong';
        }
        return `<button type="button" class="${cls}" data-ans="${escHtml(o.id)}"${state.chosen ? ' disabled' : ''}>${formatMathHTML(o.label)}</button>`;
      })
      .join('');
    feedbackEl.classList.toggle('is-ok', Boolean(state.chosen && state.solved));
    feedbackEl.classList.toggle('is-err', Boolean(state.chosen && !state.solved));
    feedbackEl.innerHTML = state.chosen ? formatMathHTML(state.solved ? `Doğru. ${state.explain}` : `Yaklaştın. ${state.explain}`) : '';
  }

  function render() {
    if (!ctx || !state) return;

    if (kind === 'density') {
      drawDensityCase(ctx, w, h, p, { state, immerseFrac, reveal }, EXTRA_GFX);
      return;
    }
    if (kind === 'halflife') {
      drawHalfLifeCase(ctx, w, h, p, { state, probeTime, samples: halfLifeSamples, reveal }, EXTRA_GFX);
      return;
    }
    if (kind === 'spring') {
      drawSpringCase(ctx, w, h, p, { state, probeMass, springPhase, samples: springSamples, reveal }, EXTRA_GFX);
      return;
    }

    if (kind === 'brake') {
      const cy = h * 0.52;
      const roadH = 148;
      const startX = 88;
      const frac = clamp(state.d / 138, 0.28, 0.92);
      const stopX = startX + (w - 220) * frac;
      const easeBrake = 1 - Math.pow(1 - clamp(caseAnim, 0, 1), 2);
      const endX = startX + (stopX - startX) * easeBrake;

      drawStageBackdrop(ctx, w, h, p, [[endX + 46, cy, 180, p.amber, 0.14]], false);

      // Asphalt surface slab
      ctx.fillStyle = p.isDark ? '#0D0F14' : '#DCE0E8';
      ctx.fillRect(0, cy - roadH * 0.5, w, roadH);
      ctx.strokeStyle = p.borderStrong;
      ctx.beginPath();
      ctx.moveTo(0, cy - roadH * 0.5);
      ctx.lineTo(w, cy - roadH * 0.5);
      ctx.moveTo(0, cy + roadH * 0.5);
      ctx.lineTo(w, cy + roadH * 0.5);
      ctx.stroke();

      // Dashed lane center
      ctx.strokeStyle = p.gridStrong;
      ctx.setLineDash([20, 18]);
      ctx.beginPath();
      ctx.moveTo(16, cy);
      ctx.lineTo(w - 16, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Progressive twin skid marks
      for (const off of [-17, 17]) {
        const sg = ctx.createLinearGradient(startX, 0, endX, 0);
        sg.addColorStop(0, p.isDark ? 'rgba(255, 107, 138, 0.08)' : 'rgba(15, 23, 42, 0.14)');
        sg.addColorStop(1, p.isDark ? 'rgba(255, 107, 138, 0.65)' : 'rgba(15, 23, 42, 0.72)');
        ctx.strokeStyle = sg;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(startX, cy + off);
        ctx.lineTo(endX, cy + off);
        ctx.stroke();
      }

      // Soft twin headlight cones
      if (p.isDark) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const hl = ctx.createLinearGradient(endX + 68, cy, endX + 195, cy);
        hl.addColorStop(0, 'rgba(255, 244, 214, 0.24)');
        hl.addColorStop(1, 'rgba(255, 244, 214, 0)');
        ctx.fillStyle = hl;
        ctx.beginPath();
        ctx.moveTo(endX + 64, cy - 18);
        ctx.lineTo(endX + 195, cy - 46);
        ctx.lineTo(endX + 195, cy + 46);
        ctx.lineTo(endX + 64, cy + 18);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Sleek minimalist vehicle top silhouette
      const cg = ctx.createLinearGradient(endX, cy - 24, endX, cy + 24);
      cg.addColorStop(0, p.metalLight);
      cg.addColorStop(0.5, p.metal);
      cg.addColorStop(1, p.metalDark);
      drawRoundRect(ctx, endX - 6, cy - 23, 74, 46, 13);
      ctx.fillStyle = cg;
      ctx.fill();
      drawRoundRect(ctx, endX + 12, cy - 17, 36, 34, 7);
      ctx.fillStyle = p.isDark ? '#0B0E14' : '#334155';
      ctx.fill();
      // Brake tail glow
      ctx.fillStyle = p.rose;
      ctx.fillRect(endX - 6, cy - 17, 2.5, 9);
      ctx.fillRect(endX - 6, cy + 8, 2.5, 9);

      // Laser caliper dimension line underneath road
      const dimY = cy + roadH * 0.5 + 38;
      ctx.strokeStyle = p.cyan;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(startX, dimY - 8);
      ctx.lineTo(startX, dimY + 8);
      ctx.moveTo(endX, dimY - 8);
      ctx.lineTo(endX, dimY + 8);
      ctx.moveTo(startX, dimY);
      ctx.lineTo(endX, dimY);
      ctx.stroke();
      ctx.font = '500 12px "JetBrains Mono", monospace';
      ctx.fillStyle = p.ink;
      ctx.textAlign = 'center';
      ctx.fillText(`d = ${fmtTR(state.d * easeBrake, 1)} m`, (startX + Math.max(startX + 44, endX)) * 0.5, dimY + 24);

      drawCanvasPill(ctx, 26, 22, `Fren başlangıcı v₀ = ${state.v0} m/s · g = 9,81 m/s²`, p.cyan, p);
    } else if (kind === 'planet') {
      const tint = state.chosen ? state.target.tint : p.violet;
      const topY = 78;
      const floorY = h - 78;
      const span = floorY - topY;
      const cx = w * 0.5;

      drawStageBackdrop(ctx, w, h, p, [[cx, floorY + 80, w * 0.52, tint, 0.2]], false);
      drawStarfield(ctx, w, h, 5173, p);

      // Curved planetary horizon arc
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, floorY + 260, w * 0.72, 268, 0, Math.PI, Math.PI * 2);
      const hg = ctx.createLinearGradient(0, floorY - 8, 0, h);
      hg.addColorStop(0, hexAlpha(tint, 0.24));
      hg.addColorStop(1, p.bgEdge);
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.strokeStyle = hexAlpha(tint, 0.45);
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();

      // Drop axis rail
      ctx.strokeStyle = p.gridStrong;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx, floorY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Stroboscopic frozen snapshots every 0.32 s
      const steps = 5;
      ctx.font = '400 10.5px "JetBrains Mono", monospace';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= steps; i++) {
        const ti = (i / steps) * state.tEnd;
        const f = (ti / state.tEnd) ** 2;
        const sy = topY + f * span;
        const alpha = 0.24 + (i / steps) * 0.76;
        const meters = 0.5 * state.target.g * ti * ti;
        ctx.strokeStyle = hexAlpha(p.ink, 0.16);
        ctx.beginPath();
        ctx.moveTo(cx - 54, sy);
        ctx.lineTo(cx + 54, sy);
        ctx.stroke();
        ctx.fillStyle = hexAlpha(p.ink2, alpha);
        ctx.textAlign = 'right';
        ctx.fillText(`${fmtTR(ti, 2)} s`, cx - 64, sy);
        ctx.textAlign = 'left';
        ctx.fillText(`${fmtTR(meters, 1)} m`, cx + 64, sy);
        if (i < steps) {
          ctx.fillStyle = hexAlpha(tint, alpha * 0.6);
          ctx.beginPath();
          ctx.arc(cx, sy, 8.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          drawSphere(ctx, cx, sy - 4, 11.5, tint, '#FFFFFF', p.metalDark, p, 0.78);
        }
      }
      const activeT = clamp(Math.min(planetProbeT, state.tEnd * caseAnim), 0, state.tEnd);
      const activeH = 0.5 * state.target.g * activeT * activeT;
      const activeV = state.target.g * activeT;
      const pyProbe = topY + Math.pow(activeT / state.tEnd, 2) * span;
      ctx.strokeStyle = p.amber;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 118, pyProbe);
      ctx.lineTo(cx + 118, pyProbe);
      ctx.stroke();
      drawSphere(ctx, cx, pyProbe, 7, p.amber, '#FFFFFF', p.amberDark, p, 0.9);
      drawCanvasPill(
        ctx,
        Math.min(w - 220, cx + 122),
        clamp(pyProbe - 14, 58, h - 42),
        `t=${fmtTR(activeT, 2)} s · h=${fmtTR(activeH, 1)} m · v=${fmtTR(activeV, 1)} m/s`,
        p.amber,
        p
      );
      drawCanvasPill(ctx, 26, 22, state.chosen ? `${state.target.name} · g = ${fmtTR(state.target.g, 2)} m/s²` : 'Stroboskop düşüş kaydı · Zamanı tara', tint, p);
    } else if (kind === 'circuit') {
      const boxX = w * 0.08;
      const boxW = Math.min(w * 0.29, 230);
      const boxH = 156;
      const boxY = (h - boxH) * 0.5;
      const curA = evalCurrent(state.answer, voltage);

      drawStageBackdrop(ctx, w, h, p, [
        [boxX + boxW * 0.5, h * 0.5, 160, p.cyan, 0.06 + curA * 0.04]
      ]);

      // Sealed machined black-box enclosure
      drawRoundRect(ctx, boxX, boxY, boxW, boxH, 14);
      ctx.fillStyle = p.isDark ? '#11131A' : '#E7EAF0';
      ctx.fill();
      ctx.strokeStyle = p.borderStrong;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      for (const [rx, ry] of [[12, 12], [boxW - 12, 12], [12, boxH - 12], [boxW - 12, boxH - 12]]) {
        ctx.fillStyle = p.borderStrong;
        ctx.beginPath();
        ctx.arc(boxX + rx, boxY + ry, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.font = '600 32px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = state.chosen ? p.emerald : p.ink3;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.chosen ? '✓' : '?', boxX + boxW * 0.5, boxY + boxH * 0.48);
      ctx.font = '400 11px "JetBrains Mono", monospace';
      ctx.fillStyle = p.ink2;
      ctx.fillText(`${fmtTR(voltage, 1)} V  →  ${fmtTR(curA, 2)} A`, boxX + boxW * 0.5, boxY + boxH - 22);

      // Binding posts connecting to curve tracer
      const chartX = boxX + boxW + 58;
      const chartW = Math.max(200, w - chartX - 38);
      const chartH = Math.min(h - 140, 340);
      const chartY = (h - chartH) * 0.5;
      ctx.strokeStyle = hexAlpha(p.cyan, 0.45);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(boxX + boxW, boxY + 46);
      ctx.lineTo(chartX, boxY + 46);
      ctx.moveTo(boxX + boxW, boxY + boxH - 46);
      ctx.lineTo(chartX, boxY + boxH - 46);
      ctx.stroke();
      drawSphere(ctx, boxX + boxW, boxY + 46, 5, p.amber, p.amberLight, p.amberDark, p, 0.4);
      drawSphere(ctx, boxX + boxW, boxY + boxH - 46, 5, p.cyan, p.cyanLight, p.cyanDark, p, 0.4);

      // Precision I–V curve tracer
      drawRoundRect(ctx, chartX, chartY, chartW, chartH, 12);
      ctx.fillStyle = p.scopeBg;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      const pad = 42;
      const ox = chartX + pad;
      const oy = chartY + chartH - pad;
      const pw = chartW - pad - 22;
      const ph = chartH - pad - 26;
      ctx.strokeStyle = p.grid;
      ctx.beginPath();
      for (let i = 1; i <= 4; i++) {
        ctx.moveTo(ox, oy - (ph * i) / 4);
        ctx.lineTo(ox + pw, oy - (ph * i) / 4);
        ctx.moveTo(ox + (pw * i) / 4, oy);
        ctx.lineTo(ox + (pw * i) / 4, oy - ph);
      }
      ctx.stroke();
      ctx.strokeStyle = p.borderStrong;
      ctx.beginPath();
      ctx.moveTo(ox, oy - ph);
      ctx.lineTo(ox, oy);
      ctx.lineTo(ox + pw, oy);
      ctx.stroke();

      const pts = [];
      const maxSteps = Math.max(2, Math.round((voltage / 12) * 80));
      for (let i = 0; i <= maxSteps; i++) {
        const v = (i / 80) * 12;
        const a = evalCurrent(state.answer, v);
        pts.push([ox + (v / 12) * pw, oy - (a / 4.2) * ph]);
      }
      drawTaperedTrail(ctx, pts, p.cyan, 2.8, p);
      for (const sp of circuitSamples) {
        const sx = ox + (sp.v / 12) * pw;
        const sy = oy - (sp.a / 4.2) * ph;
        ctx.strokeStyle = p.amber;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy, 6.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      const tip = pts[pts.length - 1];
      drawSphere(ctx, tip[0], tip[1], 5.5, p.cyan, '#FFFFFF', p.cyanDark, p, 0.9);

      ctx.font = '400 10.5px "JetBrains Mono", monospace';
      ctx.fillStyle = p.ink3;
      ctx.textAlign = 'center';
      ctx.fillText('Gerilim V (0 – 12 V)', ox + pw * 0.5, oy + 24);
      ctx.textAlign = 'left';
      ctx.fillText('Akım I (A)', ox + 6, chartY + 16);
      drawCanvasPill(ctx, 26, 22, 'Canlı I–V eğri izleyici', p.cyan, p);
    } else {
      // Perdeli optik oda — 5 çok katmanlı tarama ışını
      const cx = w * 0.5;
      const cy = h * 0.5;
      const hoodR = Math.min(w * 0.16, h * 0.25, 108);
      const startX = 48;
      const offsets = [-48, -24, 0, 24, 48];
      const rainbow = ['#FF6B8A', '#FF9F43', '#FFD93D', '#4ADEA8', '#5CE1FF', '#B89BFF'];

      drawStageBackdrop(ctx, w, h, p, [
        [cx, cy, hoodR * 1.9, p.violet, 0.14]
      ]);

      // Collimator rail
      drawRoundRect(ctx, startX - 18, cy + beamShift - 66, 18, 132, 6);
      ctx.fillStyle = p.metalDark;
      ctx.fill();
      ctx.strokeStyle = p.borderStrong;
      ctx.stroke();

      for (let idx = 0; idx < offsets.length; idx++) {
        const yIn = cy + offsets[idx] + beamShift;
        drawGlowBeam(ctx, startX, yIn, cx, yIn, p.whiteBeam, 2.2, p, 0.92);
        if (state.answer === 'mirror') {
          const yOut = yIn - (yIn - cy) * 0.12 - 14;
          drawGlowBeam(ctx, cx, yIn, startX + 20, yOut, p.rose, 1.9, p, 0.78);
        } else if (state.answer === 'convex') {
          const focusX = cx + Math.min(w * 0.27, 210);
          const slope = (cy - yIn) / (focusX - cx);
          drawGlowBeam(ctx, cx, yIn, w - 34, cy + slope * (w - 34 - focusX), p.cyan, 2.2, p, 0.95);
        } else if (state.answer === 'concave') {
          const vFocus = cx - 150;
          const slope = (yIn - cy) / (cx - vFocus);
          drawGlowBeam(ctx, cx, yIn, w - 34, yIn + slope * (w - 34 - cx), p.emerald, 2.1, p, 0.92);
          ctx.strokeStyle = hexAlpha(p.emerald, 0.2);
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          ctx.moveTo(vFocus, cy);
          ctx.lineTo(cx, yIn);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          // Prism Newtonian dispersion fan
          if (idx === 2) {
            rainbow.forEach((rc, ri) => {
              const ang = 0.09 + ri * 0.056;
              drawGlowBeam(ctx, cx + 10, yIn, w - 34, yIn + Math.tan(ang) * (w - 44 - cx), rc, 2.4, p, 0.96);
            });
          } else {
            const ang = 0.22;
            drawGlowBeam(ctx, cx + 6, yIn, w - 34, yIn + Math.tan(ang) * (w - 40 - cx), rainbow[idx % rainbow.length], 1.7, p, 0.65);
          }
        }
      }

      if (state.answer === 'convex') {
        drawSphere(ctx, cx + Math.min(w * 0.27, 210), cy, 4.5, '#FFFFFF', '#FFFFFF', p.cyan, p, 0.95);
      }

      // Revealed real glass component underneath hood
      ctx.save();
      if (state.answer === 'mirror') {
        ctx.strokeStyle = p.cyanLight;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 72);
        ctx.lineTo(cx, cy + 72);
        ctx.stroke();
      } else if (state.answer === 'convex') {
        ctx.fillStyle = p.glassFill;
        ctx.strokeStyle = p.glassEdge;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 20, 76, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (state.answer === 'concave') {
        ctx.fillStyle = p.glassFill;
        ctx.strokeStyle = p.glassEdge;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 24, cy - 74);
        ctx.lineTo(cx + 24, cy - 74);
        ctx.quadraticCurveTo(cx + 4, cy, cx + 24, cy + 74);
        ctx.lineTo(cx - 24, cy + 74);
        ctx.quadraticCurveTo(cx - 4, cy, cx - 24, cy - 74);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = p.glassFill;
        ctx.strokeStyle = p.glassEdge;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 68);
        ctx.lineTo(cx + 66, cy + 52);
        ctx.lineTo(cx - 66, cy + 52);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Smoked circular cover smoothly fading away once solved
      const coverA = 1 - reveal;
      if (coverA > 0.02) {
        ctx.save();
        ctx.globalAlpha = coverA;
        const hg = ctx.createRadialGradient(cx - hoodR * 0.25, cy - hoodR * 0.25, 10, cx, cy, hoodR);
        hg.addColorStop(0, p.isDark ? '#1A1D28' : '#ECEFF4');
        hg.addColorStop(1, p.isDark ? '#0B0C11' : '#D5DAE4');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(cx, cy, hoodR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = p.borderStrong;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.font = '500 34px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = p.ink3;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', cx, cy + 2);
        ctx.restore();
      }

      drawCanvasPill(ctx, 26, 22, state.chosen ? `Açıldı · ${OPTIC_OPTS.find((o) => o.id === state.answer)?.label || ''}` : '5 ışınlı optik tarama', p.violet, p);
    }
  }

  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-case-id]');
    if (btn) buildCase(btn.dataset.caseId);
  });
  probeRange.addEventListener('input', () => {
    const v = Number(probeRange.value);
    if (kind === 'circuit') {
      voltage = v;
      probeVal.textContent = `${fmtTR(v, 1)} V`;
    } else if (kind === 'planet') {
      planetProbeT = v;
      caseAnim = 1;
      probeVal.textContent = `${fmtTR(v, 2)} s`;
    } else if (kind === 'density') {
      immerseFrac = clamp(v / 100, 0, 1);
      probeVal.textContent = `%${Math.round(v)}`;
    } else if (kind === 'halflife') {
      probeTime = v;
      probeVal.textContent = `${fmtTR(v, 1)} saat`;
    } else if (kind === 'spring') {
      probeMass = v;
      springPhase = 0;
      probeVal.textContent = `${fmtTR(v, 1)} kg`;
    } else {
      beamShift = v;
      probeVal.textContent = `${Math.round(v)} mm`;
    }
    render();
  });
  logViBtn.addEventListener('click', () => {
    if (!state) return;
    if (kind === 'circuit') {
      const a = evalCurrent(state.answer, voltage);
      circuitSamples.push({ v: voltage, a });
      if (circuitSamples.length > 6) circuitSamples.shift();
      circuitSamples.sort((x, y) => x.v - y.v);
    } else if (kind === 'halflife') {
      const n = 1000 * Math.pow(0.5, probeTime / state.halfLife);
      halfLifeSamples.push({ t: probeTime, n });
      if (halfLifeSamples.length > 6) halfLifeSamples.shift();
      halfLifeSamples.sort((x, y) => x.t - y.t);
    } else if (kind === 'spring') {
      const f = probeMass * 9.81;
      const x = f / state.k;
      springSamples.push({ m: probeMass, f, x });
      if (springSamples.length > 6) springSamples.shift();
      springSamples.sort((x1, x2) => x1.m - x2.m);
    } else {
      return;
    }
    renderViTable();
    render();
  });
  clearViBtn.addEventListener('click', () => {
    circuitSamples = [];
    halfLifeSamples = [];
    springSamples = [];
    renderViTable();
    render();
  });
  replayCaseBtn.addEventListener('click', () => {
    caseAnim = 0;
    if (kind === 'planet' && state) {
      planetProbeT = state.tEnd;
      probeRange.value = String(state.tEnd);
      probeVal.textContent = `${fmtTR(state.tEnd, 2)} s`;
    }
    render();
  });
  clueBtn.addEventListener('click', () => {
    hintOpen = !hintOpen;
    syncUI();
  });
  openSimBtn.addEventListener('click', () => {
    if (state?.simCode) onOpenSimCode?.(state.simCode);
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (kind === 'optics') {
      opticsDrag = true;
      canvas.setPointerCapture?.(e.pointerId);
      const r = canvas.getBoundingClientRect();
      beamShift = clamp(Math.round(((e.clientY - r.top) - h * 0.5) / 2) * 2, -36, 36);
      probeRange.value = String(beamShift);
      probeVal.textContent = `${beamShift} mm`;
      render();
    } else if (kind === 'brake' || kind === 'planet') {
      caseAnim = 0;
      render();
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!opticsDrag || kind !== 'optics') return;
    const r = canvas.getBoundingClientRect();
    beamShift = clamp(Math.round(((e.clientY - r.top) - h * 0.5) / 2) * 2, -36, 36);
    probeRange.value = String(beamShift);
    probeVal.textContent = `${beamShift} mm`;
    render();
  });
  const endOpticsDrag = () => { opticsDrag = false; };
  canvas.addEventListener('pointerup', endOpticsDrag);
  canvas.addEventListener('pointercancel', endOpticsDrag);
  optionsEl.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-ans]');
    if (!btn || state.chosen) return;
    state.chosen = btn.dataset.ans;
    state.solved = state.chosen === state.answer;
    attempts += 1;
    if (state.solved) {
      score += 1;
      streak += 1;
      if (streak > bestStreak) bestStreak = streak;
    } else {
      streak = 0;
    }
    if (timedActive) {
      timedAttempts += 1;
      if (state.solved) {
        timedScore += 1;
        if (timedScore > timedBest) timedBest = timedScore;
      }
    }
    saveDiscoveryProgress({
      forensicsSolved: score,
      forensicsAttempts: attempts,
      forensicsStreak: streak,
      forensicsBestStreak: bestStreak,
      forensicsTimedBest: timedBest
    });
    syncUI();
    onProgressChange?.();
    render();
  });
  function pickRandomKind() {
    const pool = CASE_TYPES.filter((c) => c.id !== kind);
    return pick(pool.length ? pool : CASE_TYPES).id;
  }
  newBtn.addEventListener('click', () => buildCase(timedActive ? pickRandomKind() : kind));
  randomBtn.addEventListener('click', () => buildCase(pickRandomKind()));
  timedBtn.addEventListener('click', () => {
    if (timedActive) {
      timedActive = false;
      if (timedScore > timedBest) {
        timedBest = timedScore;
        saveDiscoveryProgress({ forensicsTimedBest: timedBest });
        onProgressChange?.();
      }
      syncTimerUI();
    } else {
      timedActive = true;
      timedLeft = 90;
      timedScore = 0;
      timedAttempts = 0;
      buildCase(pickRandomKind());
    }
  });

  let lastTimerSec = 90;
  function loop(ts) {
    const dt = lastTs ? clamp((ts - lastTs) / 1000, 0, 0.05) : 0.016;
    lastTs = ts;
    t += dt;
    let dirty = false;
    if (timedActive) {
      timedLeft = Math.max(0, timedLeft - dt);
      const sec = Math.ceil(timedLeft);
      if (sec !== lastTimerSec) {
        lastTimerSec = sec;
        syncTimerUI();
      }
      if (timedLeft <= 0) {
        timedActive = false;
        if (timedScore > timedBest) {
          timedBest = timedScore;
          saveDiscoveryProgress({ forensicsTimedBest: timedBest });
          onProgressChange?.();
        }
        syncTimerUI();
      }
    }
    if ((kind === 'brake' || kind === 'planet') && caseAnim < 1) {
      caseAnim = Math.min(1, caseAnim + dt * (kind === 'brake' ? 0.78 : 0.65));
      dirty = true;
    }
    if (kind === 'spring' && springPhase < 3.6) {
      springPhase += dt;
      dirty = true;
    }
    if (state?.chosen && reveal < 1) {
      reveal = Math.min(1, reveal + dt * 2.8);
      dirty = true;
    }
    if (dirty) render();
    raf = window.requestAnimationFrame(loop);
  }

  function resize() {
    const r = syncCanvasHiDPI(canvas);
    ctx = r.ctx;
    w = r.w;
    h = r.h;
    render();
  }

  buildCase('optics');
  resize();

  return {
    start() {
      resize();
      if (!raf) {
        lastTs = 0;
        raf = window.requestAnimationFrame(loop);
      }
    },
    stop() {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    resize,
    setTheme(nextDark) {
      p = getStudioPalette(nextDark);
      render();
    },
    refresh() {
      const fresh = loadDiscoveryProgress();
      score = fresh.forensicsSolved;
      attempts = fresh.forensicsAttempts;
      streak = fresh.forensicsStreak;
      bestStreak = fresh.forensicsBestStreak;
      timedBest = fresh.forensicsTimedBest;
      if (!timedActive) {
        timedScore = 0;
        timedAttempts = 0;
      }
      syncUI();
      render();
    },
    destroy() {
      timedActive = false;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}
