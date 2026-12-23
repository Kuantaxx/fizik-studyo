/**
 * FİZ.9.2.7 — Hareket Türleri Stüdyosu (Öteleme, Dönme ve Titreşim)
 * TYMM: FBAB2 • Sınıflandırma (matematiksel modellerden kaçınılır)
 * Odaklı tek-düzenek stüdyo sahnesi: Öğrenci alt şeritten veya sağ panelden
 * 6 düzeneği tek tek merkeze alır, referans noktalarının yörünge izlerini
 * dikkat dağılmadan inceler ve hareket türünü sınıflandırır.
 */
import { clamp, lerp } from '../../core/math.js';
import { PALETTE, drawRichCtxText } from '../../core/canvas2d.js';
import {
  drawContactShadow,
  getStageLayout,
  drawStageHeader
} from './g9_visual_kit.js';

export const MOTION_CLASSES = {
  '': { label: '— Seçiniz —', short: '?', color: '#94a3b8' },
  otele: { label: 'Öteleme', short: 'Öteleme', color: '#38bdf8' },
  donme: { label: 'Dönme', short: 'Dönme', color: '#fbbf24' },
  titresim: { label: 'Titreşim', short: 'Titreşim', color: '#a78bfa' },
  bilesik: { label: 'Öteleme + Dönme (Bileşik)', short: 'Öt. + Dön.', color: '#fb7185' }
};

export const LUNAPARK_OBJECTS = [
  {
    id: 'cable',
    label: 'Teleferik Kabini',
    short: 'Teleferik',
    answer: 'otele',
    trait: 'Yönü değişmeden hat boyunca yer değiştirir',
    hint: 'Kabinin üst ve alt noktaları birbirine paralel ve eşit düz yollar izliyor.'
  },
  {
    id: 'ferris',
    label: 'Dönme Dolap',
    short: 'Dönme Dolap',
    answer: 'donme',
    trait: 'Sabit merkez ekseni çevresinde çember çizer',
    hint: 'Tekerleğin merkezi yer değiştirmiyor; işaretli kabin sabit eksen çevresinde dönüyor.'
  },
  {
    id: 'windmill',
    label: 'Yel Değirmeni',
    short: 'Değirmen',
    answer: 'donme',
    trait: 'Sabit göbek çevresinde kanatlar döner',
    hint: 'Kanat uçları sabit göbeğe göre eşit uzaklıkta dairesel yörünge izliyor.'
  },
  {
    id: 'gondola',
    label: 'Korsan Gondol',
    short: 'Gondol',
    answer: 'titresim',
    trait: 'Denge konumu çevresinde ileri-geri salınır',
    hint: 'Gondol tam tur atmıyor; en alt denge noktası çevresinde iki yönlü gidip geliyor.'
  },
  {
    id: 'bungee',
    label: 'Yaylı Zıplama Kulesi',
    short: 'Zıplama Kulesi',
    answer: 'titresim',
    trait: 'Düşey denge seviyesi çevresinde iner-çıkar',
    hint: 'Kapsül tek bir doğrultuda orta seviyenin üstüne ve altına düzenli gidip geliyor.'
  },
  {
    id: 'wheel',
    label: 'Raylı Tren Tekerleği',
    short: 'Tren Tekerleği',
    answer: 'bilesik',
    trait: 'Hem rayda ilerler hem merkezi çevresinde döner',
    hint: 'Merkez düz çizgide ötelenirken kırmızı kenar işareti eğrisel (sikloid) iz bırakıyor.'
  }
];

function findObj(id) {
  return LUNAPARK_OBJECTS.find(o => o.id === id) || LUNAPARK_OBJECTS[0];
}

function ensureClassMap(state) {
  if (!state.classifications || typeof state.classifications !== 'object') {
    state.classifications = {};
  }
  return state.classifications;
}

export function countCorrectMotion(state) {
  const map = state?.classifications || {};
  let ok = 0;
  for (const obj of LUNAPARK_OBJECTS) {
    if (map[obj.id] === obj.answer) ok++;
  }
  return ok;
}

/* ─────────────────────────── Shared Studio Helpers ─────────────────────────── */

function drawStudioStageFrame(ctx, rect, accent, dark, spotXFrac = 0.5, spotYFrac = 0.46) {
  ctx.save();
  const bg = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  if (dark) {
    bg.addColorStop(0, '#0c1526');
    bg.addColorStop(0.58, '#0f1c31');
    bg.addColorStop(1, '#08101e');
  } else {
    bg.addColorStop(0, '#f1f5f9');
    bg.addColorStop(0.62, '#e2e8f0');
    bg.addColorStop(1, '#cbd5e1');
  }
  ctx.fillStyle = bg;
  ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.24)' : 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 13);
  ctx.clip();

  // Subtle architectural spotlight behind hero apparatus
  const sx = rect.x + rect.w * spotXFrac;
  const sy = rect.y + rect.h * spotYFrac;
  const rad = Math.max(rect.w, rect.h) * 0.52;
  const spot = ctx.createRadialGradient(sx, sy, 12, sx, sy, rad);
  if (dark) {
    spot.addColorStop(0, `${accent}24`);
    spot.addColorStop(0.55, 'rgba(30, 58, 95, 0.14)');
    spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else {
    spot.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    spot.addColorStop(0.65, 'rgba(255, 255, 255, 0.35)');
    spot.addColorStop(1, 'rgba(226, 232, 240, 0)');
  }
  ctx.fillStyle = spot;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

  // Subtle studio precision grid
  ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.055)' : 'rgba(15, 23, 42, 0.045)';
  ctx.lineWidth = 1;
  const step = 36;
  for (let gx = rect.x + step; gx < rect.x + rect.w; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, rect.y);
    ctx.lineTo(gx, rect.y + rect.h);
    ctx.stroke();
  }
  for (let gy = rect.y + step; gy < rect.y + rect.h; gy += step) {
    ctx.beginPath();
    ctx.moveTo(rect.x, gy);
    ctx.lineTo(rect.x + rect.w, gy);
    ctx.stroke();
  }
}

function drawStudioFloor(ctx, rect, floorY, dark) {
  const flH = Math.max(10, rect.y + rect.h - floorY);
  const fg = ctx.createLinearGradient(0, floorY, 0, floorY + flH);
  if (dark) {
    fg.addColorStop(0, '#1e293b');
    fg.addColorStop(0.28, '#131d2e');
    fg.addColorStop(1, '#090f1a');
  } else {
    fg.addColorStop(0, '#cbd5e1');
    fg.addColorStop(0.3, '#b8c4d4');
    fg.addColorStop(1, '#94a3b8');
  }
  ctx.fillStyle = fg;
  ctx.fillRect(rect.x, floorY, rect.w, flH);

  // Crisp studio horizon edge highlight
  ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.32)' : 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(rect.x, floorY + 0.5);
  ctx.lineTo(rect.x + rect.w, floorY + 0.5);
  ctx.stroke();
}

function drawBeacon(ctx, x, y, r, color, glowR = 16) {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 0, x, y, glowR);
  g.addColorStop(0, `${color}cc`);
  g.addColorStop(0.45, `${color}44`);
  g.addColorStop(1, `${color}00`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, glowR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCalloutTag(ctx, x, y, text, color, dark) {
  ctx.save();
  ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const w = tw + 18;
  const h = 22;
  ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(x - w * 0.5, y - h * 0.5, w, h, 999);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

function drawLatticeTruss(ctx, x1, y1, x2, y2, w1, w2, dark, rungs = 7) {
  ctx.save();
  ctx.strokeStyle = dark ? '#64748b' : '#475569';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1 - w1, y1);
  ctx.lineTo(x2 - w2, y2);
  ctx.moveTo(x1 + w1, y1);
  ctx.lineTo(x2 + w2, y2);
  ctx.stroke();

  ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.6)' : 'rgba(51, 65, 85, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < rungs; i++) {
    const t0 = i / rungs;
    const t1 = (i + 1) / rungs;
    const ax0 = lerp(x1 - w1, x2 - w2, t0);
    const bx0 = lerp(x1 + w1, x2 + w2, t0);
    const ay0 = lerp(y1, y2, t0);
    const ax1 = lerp(x1 - w1, x2 - w2, t1);
    const bx1 = lerp(x1 + w1, x2 + w2, t1);
    const ay1 = lerp(y1, y2, t1);
    ctx.moveTo(ax0, ay0);
    ctx.lineTo(bx1, ay1);
    ctx.moveTo(bx0, ay0);
    ctx.lineTo(ax1, ay1);
    ctx.moveTo(ax1, ay1);
    ctx.lineTo(bx1, ay1);
  }
  ctx.stroke();
  ctx.restore();
}

/* ─────────────────────────── 1. TELEFERİK KABİNİ (ÖTELEME) ─────────────────────────── */

function renderHeroCableCar(ctx, rect, t, trailMode, dark) {
  const floorY = rect.y + rect.h * 0.84;
  drawStudioStageFrame(ctx, rect, '#38bdf8', dark, 0.5, 0.44);
  drawStudioFloor(ctx, rect, floorY, dark);

  const xL = rect.x + rect.w * 0.11;
  const xR = rect.x + rect.w * 0.89;
  const yL = rect.y + rect.h * 0.34;
  const yR = rect.y + rect.h * 0.21;

  // Steel lattice towers with concrete footings
  for (const [tx, ty] of [[xL, yL], [xR, yR]]) {
    drawContactShadow(ctx, tx, floorY + 2, 34, 7, dark ? 0.5 : 0.24);
    drawLatticeTruss(ctx, tx, ty, tx, floorY - 6, 7, 19, dark, 8);
    ctx.fillStyle = dark ? '#334155' : '#64748b';
    ctx.beginPath();
    ctx.roundRect(tx - 24, floorY - 10, 48, 12, 3);
    ctx.fill();
    // Crossbeam & brass pulley sheave
    ctx.fillStyle = dark ? '#475569' : '#334155';
    ctx.beginPath();
    ctx.roundRect(tx - 16, ty - 6, 32, 12, 4);
    ctx.fill();
    const pg = ctx.createRadialGradient(tx - 3, ty - 3, 1, tx, ty, 11);
    pg.addColorStop(0, '#fef08a');
    pg.addColorStop(0.6, '#f59e0b');
    pg.addColorStop(1, '#92400e');
    ctx.fillStyle = pg;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(tx, ty, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Dual tensioned steel cables
  ctx.strokeStyle = dark ? '#cbd5e1' : '#1e293b';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(xL, yL);
  ctx.lineTo(xR, yR);
  ctx.stroke();
  ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.55)' : 'rgba(71, 85, 105, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(xL, yL + 8);
  ctx.lineTo(xR, yR + 8);
  ctx.stroke();

  // Smooth linear translation back & forth (cabin stays perfectly upright)
  const u = 0.5 - 0.5 * Math.cos(t * 0.78);
  const fMin = 0.14;
  const fMax = 0.86;
  const f = lerp(fMin, fMax, u);
  const cx = lerp(xL, xR, f);
  const cy = lerp(yL, yR, f);

  const cabW = clamp(rect.w * 0.18, 96, 148);
  const cabH = clamp(rect.h * 0.25, 64, 92);
  const hangLen = 28;
  const cabTop = cy + hangLen;

  // Motion trails (A point = roof center, B point = lower cabin corner — parallel straight paths!)
  if (trailMode !== 'off') {
    const x0 = lerp(xL, xR, fMin);
    const y0 = lerp(yL, yR, fMin);
    const x1 = lerp(xL, xR, fMax);
    const y1 = lerp(yL, yR, fMax);

    ctx.save();
    // Primary trail (A: roof beacon)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(x0, y0 + hangLen);
    ctx.lineTo(x1, y1 + hangLen);
    ctx.stroke();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x0, y0 + hangLen);
    ctx.lineTo(x1, y1 + hangLen);
    ctx.stroke();

    // Secondary parallel trail (B: lower corner) proving every point moves identically
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
    ctx.lineWidth = 7;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x0, y0 + hangLen + cabH);
    ctx.lineTo(x1, y1 + hangLen + cabH);
    ctx.stroke();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0 + hangLen + cabH);
    ctx.lineTo(x1, y1 + hangLen + cabH);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    drawCalloutTag(ctx, (x0 + x1) * 0.5, (y0 + y1) * 0.5 + hangLen + cabH + 22, 'Üst ve alt noktalar birbirine paralel düz yol izler', '#38bdf8', dark);
  }

  // Soft shadow on floor beneath cabin
  drawContactShadow(ctx, cx, floorY + 2, cabW * 0.45, 5, dark ? 0.26 : 0.14);

  // Bogie carriage with 2 rollers + twin hanger arm
  ctx.fillStyle = dark ? '#334155' : '#1e293b';
  ctx.beginPath();
  ctx.roundRect(cx - 24, cy - 6, 48, 12, 4);
  ctx.fill();
  for (const rx of [-14, 14]) {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(cx + rx, cy, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = dark ? '#e2e8f0' : '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 5);
  ctx.lineTo(cx, cabTop + 2);
  ctx.stroke();

  // Sleek panoramic cabin body
  const bodyG = ctx.createLinearGradient(cx - cabW * 0.5, cabTop, cx + cabW * 0.5, cabTop + cabH);
  bodyG.addColorStop(0, '#38bdf8');
  bodyG.addColorStop(0.42, '#0284c7');
  bodyG.addColorStop(1, '#0c4a6e');
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = bodyG;
  ctx.strokeStyle = dark ? '#e0f2fe' : '#082f49';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cx - cabW * 0.5, cabTop, cabW, cabH, 14);
  ctx.fill();
  ctx.restore();
  ctx.stroke();

  // Roof cap & lower brushed-aluminum bumper
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(cx - cabW * 0.42, cabTop - 4, cabW * 0.84, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(cx - cabW * 0.47, cabTop + cabH - 17, cabW * 0.94, 4);

  // 3 Panoramic glass windows with diagonal sheen
  const winPad = 10;
  const winGap = 7;
  const winW = (cabW - winPad * 2 - winGap * 2) / 3;
  const winH = cabH * 0.46;
  const winY = cabTop + 13;
  for (let i = 0; i < 3; i++) {
    const wx = cx - cabW * 0.5 + winPad + i * (winW + winGap);
    const wg = ctx.createLinearGradient(wx, winY, wx, winY + winH);
    if (dark) {
      wg.addColorStop(0, '#fef9c3');
      wg.addColorStop(0.55, '#fde68a');
      wg.addColorStop(1, '#f59e0b');
    } else {
      wg.addColorStop(0, '#f0f9ff');
      wg.addColorStop(0.6, '#bae6fd');
      wg.addColorStop(1, '#7dd3fc');
    }
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.roundRect(wx, winY, winW, winH, 5);
    ctx.fill();
    // Glass glare
    ctx.fillStyle = 'rgba(255, 255, 255, 0.46)';
    ctx.beginPath();
    ctx.moveTo(wx + 4, winY);
    ctx.lineTo(wx + 13, winY);
    ctx.lineTo(wx + 5, winY + winH);
    ctx.lineTo(wx, winY + winH);
    ctx.closePath();
    ctx.fill();
  }

  // Reference point beacons A (top) & B (bottom)
  drawBeacon(ctx, cx, cabTop, 5.5, '#38bdf8', 18);
  drawBeacon(ctx, cx, cabTop + cabH, 5, '#10b981', 16);
  ctx.restore();
}

/* ─────────────────────────── 2. DÖNME DOLAP (DÖNME) ─────────────────────────── */

function renderHeroFerrisWheel(ctx, rect, t, trailMode, dark) {
  const floorY = rect.y + rect.h * 0.88;
  drawStudioStageFrame(ctx, rect, '#fbbf24', dark, 0.5, 0.45);
  drawStudioFloor(ctx, rect, floorY, dark);

  const cx = rect.x + rect.w * 0.5;
  const R = clamp(Math.min(rect.h * 0.34, rect.w * 0.24), 78, 138);
  const cy = floorY - R * 1.24;

  // Architectural base plinth & contact shadow
  drawContactShadow(ctx, cx, floorY + 2, R * 1.02, 8, dark ? 0.55 : 0.26);
  const baseG = ctx.createLinearGradient(cx - R * 0.8, floorY - 12, cx + R * 0.8, floorY);
  baseG.addColorStop(0, dark ? '#334155' : '#94a3b8');
  baseG.addColorStop(0.5, dark ? '#475569' : '#cbd5e1');
  baseG.addColorStop(1, dark ? '#1e293b' : '#64748b');
  ctx.fillStyle = baseG;
  ctx.beginPath();
  ctx.roundRect(cx - R * 0.78, floorY - 12, R * 1.56, 13, 4);
  ctx.fill();

  // Heavy double-truss A-frame legs
  drawLatticeTruss(ctx, cx - 10, cy, cx - R * 0.65, floorY - 10, 4, 10, dark, 7);
  drawLatticeTruss(ctx, cx + 10, cy, cx + R * 0.65, floorY - 10, 4, 10, dark, 7);

  // Luminous circular trajectory trail
  if (trailMode !== 'off') {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
    if (trailMode === 'all') {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.68, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Concentric brushed-steel & brass rims
  ctx.strokeStyle = dark ? '#e2e8f0' : '#1e293b';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = dark ? 'rgba(251, 191, 36, 0.6)' : 'rgba(217, 119, 6, 0.65)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.85, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = dark ? 'rgba(203, 213, 225, 0.45)' : 'rgba(51, 65, 85, 0.48)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.68, 0, Math.PI * 2);
  ctx.stroke();

  const theta = t * 0.72;

  // 24 warm rim bulbs
  for (let i = 0; i < 24; i++) {
    const a = theta + (i * Math.PI * 2) / 24;
    const bx = cx + Math.cos(a) * R;
    const by = cy - Math.sin(a) * R;
    if (dark) {
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, 9);
      g.addColorStop(0, 'rgba(254, 240, 138, 0.7)');
      g.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // 8 Radial tension spokes + upright shaded glass observation pods
  const podPalettes = [
    ['#fb7185', '#be123c'],
    ['#38bdf8', '#0369a1'],
    ['#4ade80', '#15803d'],
    ['#fbbf24', '#b45309'],
    ['#c084fc', '#6d28d9'],
    ['#22d3ee', '#0e7490'],
    ['#f472b6', '#be185d'],
    ['#a3e635', '#4d7c0f']
  ];
  for (let i = 0; i < 8; i++) {
    const a = theta + (i * Math.PI * 2) / 8;
    const gx = cx + Math.cos(a) * R;
    const gy = cy - Math.sin(a) * R;

    ctx.strokeStyle = dark ? '#cbd5e1' : '#475569';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(gx, gy);
    ctx.stroke();

    // Hanger bar
    ctx.strokeStyle = dark ? '#e2e8f0' : '#334155';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy + 8);
    ctx.stroke();

    // Shaded pod cabin (always upright)
    const [c1, c2] = podPalettes[i];
    const pg = ctx.createLinearGradient(gx, gy + 7, gx, gy + 26);
    pg.addColorStop(0, c1);
    pg.addColorStop(1, c2);
    ctx.fillStyle = pg;
    ctx.strokeStyle = i === 0 ? '#ffffff' : (dark ? '#0f172a' : '#334155');
    ctx.lineWidth = i === 0 ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.roundRect(gx - 13, gy + 7, 26, 19, 6);
    ctx.fill();
    ctx.stroke();

    // Cabin panoramic window
    ctx.fillStyle = dark ? 'rgba(254, 249, 195, 0.88)' : 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.roundRect(gx - 9, gy + 10, 18, 6, 2);
    ctx.fill();

    if (i === 0) {
      drawBeacon(ctx, gx, gy, 5.8, '#fbbf24', 20);
    }
  }

  // Fixed golden axle hub
  const hubG = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, 16);
  hubG.addColorStop(0, '#fef9c3');
  hubG.addColorStop(0.55, '#f59e0b');
  hubG.addColorStop(1, '#78350f');
  ctx.fillStyle = hubG;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (trailMode !== 'off') {
    drawCalloutTag(ctx, cx + R + 76, cy - 12, 'Sabit Merkez · Çember İz', '#fbbf24', dark);
  }
  ctx.restore();
}

/* ─────────────────────────── 3. YEL DEĞİRMENİ (DÖNME) ─────────────────────────── */

function renderHeroWindmill(ctx, rect, t, trailMode, dark) {
  const floorY = rect.y + rect.h * 0.88;
  drawStudioStageFrame(ctx, rect, '#fbbf24', dark, 0.5, 0.42);
  drawStudioFloor(ctx, rect, floorY, dark);

  const cx = rect.x + rect.w * 0.5;
  const bladeR = clamp(Math.min(rect.h * 0.36, rect.w * 0.25), 82, 136);
  const cy = floorY - bladeR * 1.25;

  // Base shadow & tapered masonry tower
  drawContactShadow(ctx, cx, floorY + 2, 74, 8, dark ? 0.52 : 0.24);
  const twG = ctx.createLinearGradient(cx - 56, 0, cx + 56, 0);
  if (dark) {
    twG.addColorStop(0, '#1e293b');
    twG.addColorStop(0.42, '#475569');
    twG.addColorStop(1, '#0f172a');
  } else {
    twG.addColorStop(0, '#cbd5e1');
    twG.addColorStop(0.4, '#f8fafc');
    twG.addColorStop(1, '#94a3b8');
  }
  ctx.fillStyle = twG;
  ctx.strokeStyle = dark ? '#94a3b8' : '#475569';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx - 28, cy - 6);
  ctx.lineTo(cx + 28, cy - 6);
  ctx.lineTo(cx + 56, floorY);
  ctx.lineTo(cx - 56, floorY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Arched wooden door + lit tower window
  ctx.fillStyle = '#451a03';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(cx - 14, floorY - 38, 28, 38, [14, 14, 0, 0]);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = dark ? '#fde68a' : '#bae6fd';
  ctx.strokeStyle = dark ? '#f59e0b' : '#475569';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(cx - 10, cy + 44, 20, 24, [10, 10, 2, 2]);
  ctx.fill();
  ctx.stroke();

  // Conical red-tiled roof dome
  const rfG = ctx.createLinearGradient(cx - 38, cy - 36, cx + 38, cy);
  rfG.addColorStop(0, '#ef4444');
  rfG.addColorStop(0.55, '#b91c1c');
  rfG.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = rfG;
  ctx.beginPath();
  ctx.moveTo(cx - 36, cy - 4);
  ctx.lineTo(cx, cy - 46);
  ctx.lineTo(cx + 36, cy - 4);
  ctx.closePath();
  ctx.fill();

  // Circular blade-tip trail
  if (trailMode !== 'off') {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.24)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(cx, cy, bladeR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, bladeR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    drawCalloutTag(ctx, cx + bladeR + 74, cy - 10, 'Kanat Ucu · Sabit Eksen', '#fbbf24', dark);
  }

  // 4 Timber-framed latticed canvas blades
  const ang = -t * 1.25;
  for (let i = 0; i < 4; i++) {
    const a = ang + (i * Math.PI) / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);

    // Tapered timber spar
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -bladeR);
    ctx.stroke();

    // Sail frame with canvas gradient
    const sg = ctx.createLinearGradient(2, -bladeR, 26, -18);
    if (i === 0) {
      sg.addColorStop(0, '#fde047');
      sg.addColorStop(1, '#d97706');
    } else {
      sg.addColorStop(0, dark ? '#f8fafc' : '#fffbeb');
      sg.addColorStop(1, dark ? '#cbd5e1' : '#fde68a');
    }
    ctx.fillStyle = sg;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(2, -bladeR + 4, 23, bladeR - 22, 3);
    ctx.fill();
    ctx.stroke();

    // Wooden lattice grid
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.52)';
    ctx.lineWidth = 1.1;
    for (let k = 1; k <= 5; k++) {
      const yy = -18 - ((bladeR - 24) * k) / 6;
      ctx.beginPath();
      ctx.moveTo(2, yy);
      ctx.lineTo(25, yy);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(13.5, -bladeR + 4);
    ctx.lineTo(13.5, -18);
    ctx.stroke();

    if (i === 0) {
      drawBeacon(ctx, 2, -bladeR + 2, 5.8, '#fb7185', 18);
    }
    ctx.restore();
  }

  // Machined brass rotor hub
  const hb = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, 14);
  hb.addColorStop(0, '#fef9c3');
  hb.addColorStop(0.6, '#f59e0b');
  hb.addColorStop(1, '#78350f');
  ctx.fillStyle = hb;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/* ─────────────────────────── 4. KORSAN GONDOL (TİTREŞİM) ─────────────────────────── */

function renderHeroPirateGondola(ctx, rect, t, trailMode, dark) {
  const floorY = rect.y + rect.h * 0.88;
  drawStudioStageFrame(ctx, rect, '#a78bfa', dark, 0.5, 0.52);
  drawStudioFloor(ctx, rect, floorY, dark);

  const pivX = rect.x + rect.w * 0.5;
  const pivY = rect.y + rect.h * 0.19;
  const L = clamp(floorY - pivY - 58, 110, 210);

  // Heavy base plinth + shadow + braced A-frame
  drawContactShadow(ctx, pivX, floorY + 2, L * 0.96, 8, dark ? 0.52 : 0.25);
  ctx.fillStyle = dark ? '#334155' : '#64748b';
  ctx.beginPath();
  ctx.roundRect(pivX - L * 0.82, floorY - 11, L * 1.64, 12, 4);
  ctx.fill();

  drawLatticeTruss(ctx, pivX - 8, pivY, pivX - L * 0.72, floorY - 9, 4, 10, dark, 7);
  drawLatticeTruss(ctx, pivX + 8, pivY, pivX + L * 0.72, floorY - 9, 4, 10, dark, 7);

  const maxSwing = 0.64;
  const swing = maxSwing * Math.sin(t * 1.9);

  // Equilibrium reference line + luminous oscillation arc
  if (trailMode !== 'off') {
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.75)' : 'rgba(71, 85, 105, 0.68)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pivX, pivY);
    ctx.lineTo(pivX, pivY + L + 32);
    ctx.stroke();

    // Glowing oscillation arc
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.24)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(pivX, pivY, L, Math.PI / 2 - maxSwing, Math.PI / 2 + maxSwing);
    ctx.stroke();
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pivX, pivY, L, Math.PI / 2 - maxSwing, Math.PI / 2 + maxSwing);
    ctx.stroke();

    // Turning point endpoint markers
    for (const sgn of [-1, 1]) {
      const ex = pivX + Math.sin(sgn * maxSwing) * L;
      const ey = pivY + Math.cos(sgn * maxSwing) * L;
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath();
      ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    drawCalloutTag(ctx, pivX, floorY - 22, 'Denge Konumu (İleri ↔ Geri Salınım)', '#a78bfa', dark);
  }

  const bx = pivX + Math.sin(swing) * L;
  const by = pivY + Math.cos(swing) * L;

  // Dual steel suspension arms
  ctx.strokeStyle = dark ? '#e2e8f0' : '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(pivX - 7, pivY);
  ctx.lineTo(bx - 24, by);
  ctx.moveTo(pivX + 7, pivY);
  ctx.lineTo(bx + 24, by);
  ctx.stroke();

  // Sculpted studio pirate ship hull with gold gunwale & deck lanterns
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(-swing);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  const hg = ctx.createLinearGradient(0, -14, 0, 34);
  hg.addColorStop(0, '#8b5cf6');
  hg.addColorStop(0.5, '#5b21b6');
  hg.addColorStop(1, '#2e1065');
  ctx.fillStyle = hg;
  ctx.strokeStyle = '#ede9fe';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-74, -14);
  ctx.quadraticCurveTo(0, 34, 74, -14);
  ctx.lineTo(58, 22);
  ctx.quadraticCurveTo(0, 40, -58, 22);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.stroke();

  // Brass gunwale rail + warm glowing porthole lanterns
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-70, -10);
  ctx.quadraticCurveTo(0, 26, 70, -10);
  ctx.stroke();
  for (const lx of [-38, -14, 14, 38]) {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(lx, 6 - Math.abs(lx) * 0.08, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  drawBeacon(ctx, 0, 12, 5.5, '#a78bfa', 18);
  ctx.restore();

  // Top brass pivot axle
  const pv = ctx.createRadialGradient(pivX - 3, pivY - 3, 2, pivX, pivY, 12);
  pv.addColorStop(0, '#ede9fe');
  pv.addColorStop(0.6, '#8b5cf6');
  pv.addColorStop(1, '#3b0764');
  ctx.fillStyle = pv;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(pivX, pivY, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/* ─────────────────────────── 5. YAYLI ZIPLAMA KULESİ (TİTREŞİM) ─────────────────────────── */

function drawRealisticHelixSpring(ctx, cx, yTop, yBot, radius, turns, dark) {
  const span = Math.max(28, yBot - yTop);
  const pitch = span / turns;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Top & bottom forged steel anchor hooks
  ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(cx, yTop - 6);
  ctx.lineTo(cx, yTop + 3);
  ctx.moveTo(cx, yBot - 3);
  ctx.lineTo(cx, yBot + 6);
  ctx.stroke();

  // Pass 1: Back-half helix coils (darker, recessed depth)
  for (let i = 0; i < turns; i++) {
    const y0 = yTop + i * pitch;
    const yMid = y0 + pitch * 0.5;
    ctx.strokeStyle = dark ? '#334155' : '#475569';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(cx + radius, y0 + pitch * 0.25);
    ctx.bezierCurveTo(cx + radius, y0 + pitch * 0.62, cx - radius, yMid - pitch * 0.12, cx - radius, y0 + pitch * 0.75);
    ctx.stroke();
  }

  // Pass 2: Front-half helix coils (metallic body + specular chrome highlight)
  for (let i = 0; i < turns; i++) {
    const y0 = yTop + i * pitch;
    const yNext = y0 + pitch;
    const cg = ctx.createLinearGradient(cx - radius, y0, cx + radius, y0);
    if (dark) {
      cg.addColorStop(0, '#475569');
      cg.addColorStop(0.35, '#e2e8f0');
      cg.addColorStop(0.65, '#94a3b8');
      cg.addColorStop(1, '#334155');
    } else {
      cg.addColorStop(0, '#334155');
      cg.addColorStop(0.35, '#f8fafc');
      cg.addColorStop(0.65, '#94a3b8');
      cg.addColorStop(1, '#1e293b');
    }
    ctx.strokeStyle = cg;
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(cx - radius, y0 - pitch * 0.25 + pitch);
    ctx.bezierCurveTo(cx - radius, yNext - pitch * 0.35, cx + radius, yNext - pitch * 0.15, cx + radius, yNext + pitch * 0.25 - pitch * 0.5);
    ctx.stroke();

    // Crisp bright steel highlight filament
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - radius * 0.72, y0 + pitch * 0.68);
    ctx.bezierCurveTo(cx - radius * 0.2, y0 + pitch * 0.56, cx + radius * 0.35, y0 + pitch * 0.64, cx + radius * 0.75, y0 + pitch * 0.76);
    ctx.stroke();
  }
  ctx.restore();
}

function renderHeroBungeeTower(ctx, rect, t, trailMode, dark) {
  const floorY = rect.y + rect.h * 0.88;
  drawStudioStageFrame(ctx, rect, '#a78bfa', dark, 0.48, 0.5);
  drawStudioFloor(ctx, rect, floorY, dark);

  const cx = rect.x + rect.w * 0.44;
  const topY = rect.y + rect.h * 0.12;
  const towerH = floorY - topY;
  const eqY = topY + towerH * 0.55;
  const amp = clamp(towerH * 0.22, 42, 82);
  const yNow = eqY - amp * Math.cos(t * 2.75);
  const colHalf = clamp(rect.w * 0.085, 52, 68);

  drawContactShadow(ctx, cx, floorY + 2, colHalf * 1.95, 9, dark ? 0.55 : 0.26);

  // Outer architectural lattice buttresses flanking the twin guide rails
  drawLatticeTruss(ctx, cx - colHalf - 8, topY + 18, cx - colHalf - 28, floorY - 10, 4, 9, dark, 7);
  drawLatticeTruss(ctx, cx + colHalf + 8, topY + 18, cx + colHalf + 28, floorY - 10, 4, 9, dark, 7);

  // Twin brushed-aluminum I-beam guide columns
  for (const sgn of [-1, 1]) {
    const gx = cx + sgn * colHalf;
    const cg = ctx.createLinearGradient(gx - 7, 0, gx + 7, 0);
    cg.addColorStop(0, dark ? '#1e293b' : '#475569');
    cg.addColorStop(0.35, dark ? '#cbd5e1' : '#f8fafc');
    cg.addColorStop(0.7, dark ? '#64748b' : '#94a3b8');
    cg.addColorStop(1, dark ? '#0f172a' : '#334155');
    ctx.fillStyle = cg;
    ctx.fillRect(gx - 6, topY + 6, 12, towerH - 14);

    // Inner guide channel groove
    ctx.fillStyle = dark ? '#0f172a' : '#334155';
    ctx.fillRect(gx - sgn * 4 - 1.5, topY + 10, 3, towerH - 22);
  }

  // Subtle horizontal structural tie-bars behind the capsule
  ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(71, 85, 105, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 7; i++) {
    const yy = lerp(topY + 22, floorY - 22, i / 8);
    ctx.beginPath();
    ctx.moveTo(cx - colHalf + 6, yy);
    ctx.lineTo(cx + colHalf - 6, yy);
    ctx.stroke();
  }

  // Heavy top mechanical anchor crown with amber warning stripe & bolts
  const crownW = colHalf * 2 + 44;
  const crownG = ctx.createLinearGradient(cx, topY - 14, cx, topY + 14);
  crownG.addColorStop(0, dark ? '#475569' : '#334155');
  crownG.addColorStop(1, dark ? '#1e293b' : '#0f172a');
  ctx.fillStyle = crownG;
  ctx.strokeStyle = dark ? '#94a3b8' : '#475569';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(cx - crownW * 0.5, topY - 14, crownW, 26, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(cx - crownW * 0.42, topY - 3, crownW * 0.84, 4);
  // Anchor mounting collar
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.roundRect(cx - 16, topY + 8, 32, 9, 3);
  ctx.fill();

  // Hydraulic shock-absorber base deck & bumper pads
  const baseW = colHalf * 2 + 78;
  ctx.fillStyle = dark ? '#334155' : '#64748b';
  ctx.beginPath();
  ctx.roundRect(cx - baseW * 0.5, floorY - 14, baseW, 15, 4);
  ctx.fill();
  // Ribbed rubber landing pad
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(cx - 34, floorY - 22, 68, 10, 3);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  for (let k = -24; k <= 24; k += 16) {
    ctx.fillRect(cx + k - 4, floorY - 20, 8, 3);
  }

  // Qualitative Vertical Oscillation Scale & Equilibrium Guide (right of tower, cleanly spaced)
  if (trailMode !== 'off') {
    const scaleX = Math.min(rect.x + rect.w - 128, cx + colHalf + 62);
    ctx.save();
    // Horizontal dashed equilibrium level passing through tower
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.78)' : 'rgba(71, 85, 105, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - colHalf - 16, eqY);
    ctx.lineTo(scaleX + 12, eqY);
    ctx.stroke();

    // Turning level guides
    ctx.strokeStyle = dark ? 'rgba(167, 139, 250, 0.35)' : 'rgba(124, 58, 237, 0.32)';
    ctx.lineWidth = 1.2;
    for (const ey of [eqY - amp, eqY + amp]) {
      ctx.beginPath();
      ctx.moveTo(cx + colHalf + 8, ey);
      ctx.lineTo(scaleX + 8, ey);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Dual-pass glowing vertical oscillation range bar
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.25)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(scaleX, eqY - amp);
    ctx.lineTo(scaleX, eqY + amp);
    ctx.stroke();
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(scaleX, eqY - amp);
    ctx.lineTo(scaleX, eqY + amp);
    ctx.stroke();

    // End caps & live elevation marker dot
    for (const ey of [eqY - amp, eqY + amp]) {
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath();
      ctx.arc(scaleX, ey, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Live horizontal tick connecting capsule to scale
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + colHalf + 4, yNow);
    ctx.lineTo(scaleX, yNow);
    ctx.stroke();
    drawBeacon(ctx, scaleX, yNow, 4.8, '#fde047', 14);

    // Clean right-aligned qualitative level labels (never clip)
    ctx.font = '700 10px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = dark ? '#c4b5fd' : '#6d28d9';
    ctx.fillText('Üst Dönüm', scaleX + 12, eqY - amp);
    ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
    ctx.fillText('Denge Seviyesi', scaleX + 12, eqY);
    ctx.fillStyle = dark ? '#c4b5fd' : '#6d28d9';
    ctx.fillText('Alt Dönüm', scaleX + 12, eqY + amp);
    ctx.restore();
  }

  // Realistic 3D-shaded helical coil spring
  const capW = colHalf * 1.48;
  const capH = 48;
  drawRealisticHelixSpring(ctx, cx, topY + 20, yNow - capH * 0.5 - 6, 20, 9, dark);

  // Guide-rail roller clamps gripping both columns
  for (const sgn of [-1, 1]) {
    const gx = cx + sgn * colHalf;
    ctx.fillStyle = dark ? '#475569' : '#334155';
    ctx.beginPath();
    ctx.roundRect(gx - 10, yNow - 13, 20, 26, 4);
    ctx.fill();
    // Strut connecting clamp to capsule
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(sgn < 0 ? gx + 8 : cx + capW * 0.45, yNow - 4, Math.abs(gx - (cx + sgn * capW * 0.45)) - 6, 8);
    // Brass roller wheels
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(gx, yNow - 7, 3, 0, Math.PI * 2);
    ctx.arc(gx, yNow + 7, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted panoramic drop-tower passenger capsule
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  const podG = ctx.createLinearGradient(cx - capW * 0.5, yNow - capH * 0.5, cx + capW * 0.5, yNow + capH * 0.5);
  podG.addColorStop(0, '#a78bfa');
  podG.addColorStop(0.42, '#6d28d9');
  podG.addColorStop(1, '#2e1065');
  ctx.fillStyle = podG;
  ctx.strokeStyle = '#ede9fe';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cx - capW * 0.5, yNow - capH * 0.5, capW, capH, 13);
  ctx.fill();
  ctx.restore();
  ctx.stroke();

  // Metallic top cap & shock-bumper undercarriage
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(cx - capW * 0.38, yNow - capH * 0.5 - 4, capW * 0.76, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(cx - capW * 0.44, yNow + capH * 0.5 - 8, capW * 0.88, 3.5);

  // Panoramic curved cockpit window + glass glare
  const wW = capW * 0.74;
  const wH = capH * 0.48;
  const wX = cx - wW * 0.5;
  const wY = yNow - capH * 0.30;
  const wg = ctx.createLinearGradient(wX, wY, wX, wY + wH);
  if (dark) {
    wg.addColorStop(0, '#fef9c3');
    wg.addColorStop(0.6, '#fde68a');
    wg.addColorStop(1, '#d97706');
  } else {
    wg.addColorStop(0, '#f0f9ff');
    wg.addColorStop(0.6, '#bae6fd');
    wg.addColorStop(1, '#7dd3fc');
  }
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.roundRect(wX, wY, wW, wH, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.moveTo(wX + 6, wY);
  ctx.lineTo(wX + 18, wY);
  ctx.lineTo(wX + 8, wY + wH);
  ctx.lineTo(wX + 1, wY + wH);
  ctx.closePath();
  ctx.fill();

  // Glowing center reference beacon
  drawBeacon(ctx, cx, yNow + 2, 5.5, '#fde047', 18);
  ctx.restore();
}

/* ─────────────────────────── 6. RAYLI TREN TEKERLEĞİ (BİLEŞİK) ─────────────────────────── */

function renderHeroRollingWheel(ctx, rect, t, trailMode, dark) {
  const floorY = rect.y + rect.h * 0.82;
  drawStudioStageFrame(ctx, rect, '#fb7185', dark, 0.5, 0.54);
  drawStudioFloor(ctx, rect, floorY, dark);

  // Crushed-stone ballast embankment + timber sleepers + steel tie-plates + I-profile steel rail
  const balG = ctx.createLinearGradient(0, floorY - 4, 0, floorY + 24);
  balG.addColorStop(0, dark ? '#1e293b' : '#64748b');
  balG.addColorStop(1, dark ? '#0b1120' : '#475569');
  ctx.fillStyle = balG;
  ctx.fillRect(rect.x, floorY - 2, rect.w, 22);

  for (let sx = rect.x + 12; sx < rect.x + rect.w - 8; sx += 26) {
    // Timber sleeper
    ctx.fillStyle = dark ? '#3b2416' : '#78350f';
    ctx.beginPath();
    ctx.roundRect(sx - 9, floorY + 1, 18, 9, 2);
    ctx.fill();
    ctx.fillStyle = dark ? '#5c3a23' : '#92400e';
    ctx.fillRect(sx - 9, floorY + 1, 18, 2.2);
    // Steel rail clip plate
    ctx.fillStyle = dark ? '#64748b' : '#334155';
    ctx.fillRect(sx - 4, floorY - 2, 8, 4);
  }

  // Brushed I-profile steel rail with crisp top specular reflection
  const railTop = floorY - 8;
  const railG = ctx.createLinearGradient(0, railTop, 0, railTop + 10);
  railG.addColorStop(0, '#ffffff');
  railG.addColorStop(0.28, '#cbd5e1');
  railG.addColorStop(0.6, '#64748b');
  railG.addColorStop(1, '#1e293b');
  ctx.fillStyle = railG;
  ctx.fillRect(rect.x, railTop, rect.w, 9);

  const maxPhi = 5.2 / 0.56;
  const R = Math.min(rect.h * 0.23, rect.w / (maxPhi + 3));
  const xSpan = R * maxPhi;
  const xStart = rect.x + (rect.w - xSpan) / 2;
  const phi = (t * 1.1) % maxPhi;
  const cx = xStart + R * phi;
  const cy = railTop - R;

  // Dual trajectory trails: Straight Cyan Centerline (Öteleme) + Luminous Rose Cycloid (Öteleme + Dönme)
  if (trailMode !== 'off') {
    ctx.save();
    // Faint full-span reference ghost cycloid so the periodic arch pattern is immediately clear
    const ghostSteps = Math.max(48, Math.ceil(maxPhi * 18));
    ctx.strokeStyle = dark ? 'rgba(251, 113, 133, 0.14)' : 'rgba(225, 29, 72, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= ghostSteps; i++) {
      const a = (maxPhi * i) / ghostSteps;
      const gx = xStart + R * (a - Math.sin(a));
      const gy = railTop - R * (1 - Math.cos(a));
      if (i === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.stroke();

    // Active straight centerline trail (pure translation of wheel axle)
    if (phi > 0.04) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(xStart, cy);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(xStart, cy);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Active luminous cycloid rim trail (translation + rotation)
      const steps = Math.max(24, Math.ceil(phi * 24));
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = (phi * i) / steps;
        const px = xStart + R * (a - Math.sin(a));
        const py = railTop - R * (1 - Math.cos(a));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.28)';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Mark rail touch-down cusps (multiples of 2π)
      for (let k = 0; k * Math.PI * 2 <= phi; k++) {
        const tx = xStart + R * (k * Math.PI * 2);
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(tx, railTop - 1, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Non-overlapping top-left / top-right legend tags
    const tagY = rect.y + 24;
    if (rect.w >= 540) {
      drawCalloutTag(ctx, rect.x + rect.w * 0.27, tagY, 'Mavi Kesikli: Merkez Düz Ötelenir', '#38bdf8', dark);
      drawCalloutTag(ctx, rect.x + rect.w * 0.72, tagY, 'Kırmızı Sikloid: Kenar Hem Döner Hem İlerler', '#fb7185', dark);
    } else {
      drawCalloutTag(ctx, rect.x + rect.w * 0.5, tagY, 'Mavi: Merkez Ötelenir · Kırmızı: Kenar Döner + İlerler', '#fb7185', dark);
    }
  }

  // Contact shadow on rail
  drawContactShadow(ctx, cx, railTop + 1, R * 0.92, 6, dark ? 0.58 : 0.34);

  // Subtle horizontal locomotive bogie axle-box & suspension frame gliding purely linearly above the hub
  ctx.save();
  const boxW = R * 1.18;
  const boxH = 16;
  const bogieY = cy - R - 18;
  ctx.fillStyle = dark ? 'rgba(30, 41, 59, 0.88)' : 'rgba(51, 65, 85, 0.86)';
  ctx.strokeStyle = dark ? '#64748b' : '#1e293b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(cx - boxW * 0.5, bogieY, boxW, boxH, 5);
  ctx.fill();
  ctx.stroke();
  // Vertical suspension fork straddling axle
  ctx.strokeStyle = dark ? '#94a3b8' : '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, bogieY + boxH);
  ctx.lineTo(cx, cy - 10);
  ctx.stroke();
  // Small amber bogie rivet lights
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(cx - boxW * 0.36, bogieY + boxH * 0.5, 2.5, 0, Math.PI * 2);
  ctx.arc(cx + boxW * 0.36, bogieY + boxH * 0.5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Heavy machined locomotive wheel (tread, flange, counterweight crescent, sculpted spokes, hub)
  ctx.save();
  ctx.translate(cx, cy);

  // Outer steel flange + machined tread
  const treadG = ctx.createRadialGradient(-R * 0.25, -R * 0.25, R * 0.5, 0, 0, R);
  treadG.addColorStop(0, '#94a3b8');
  treadG.addColorStop(0.75, '#334155');
  treadG.addColorStop(1, '#0f172a');
  ctx.fillStyle = treadG;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Recessed dark wheel cavity
  ctx.fillStyle = dark ? '#0b1220' : '#1e293b';
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.80, 0, Math.PI * 2);
  ctx.fill();

  // Polished brass inner rim ring
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.82, 0, Math.PI * 2);
  ctx.stroke();

  // Rotating wheel internals (counterweight crescent + 10 tapered steel spokes)
  ctx.save();
  ctx.rotate(phi);

  // Classic locomotive crescent counterweight opposite the rim marker (makes rotation super vivid!)
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.78, Math.PI * 0.18, Math.PI * 0.82);
  ctx.arc(0, 0, R * 0.52, Math.PI * 0.82, Math.PI * 0.18, true);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f87171';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 10 Sculpted tapered metallic spokes
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI * 2) / 10;
    ctx.save();
    ctx.rotate(a);
    const spG = ctx.createLinearGradient(0, -3, 0, 3);
    spG.addColorStop(0, '#cbd5e1');
    spG.addColorStop(0.5, '#64748b');
    spG.addColorStop(1, '#334155');
    ctx.fillStyle = spG;
    ctx.beginPath();
    ctx.moveTo(R * 0.22, -3.4);
    ctx.lineTo(R * 0.78, -2.0);
    ctx.lineTo(R * 0.78, 2.0);
    ctx.lineTo(R * 0.22, 3.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Heavy cast-iron central hub boss with bolt ring
  const hubG = ctx.createRadialGradient(-4, -4, 2, 0, 0, R * 0.28);
  hubG.addColorStop(0, '#94a3b8');
  hubG.addColorStop(0.6, '#475569');
  hubG.addColorStop(1, '#1e293b');
  ctx.fillStyle = hubG;
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.27, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * R * 0.19, Math.sin(a) * R * 0.19, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore(); // end rotation
  ctx.restore(); // end wheel translate

  // Glowing cyan center axle beacon (pure horizontal translation)
  drawBeacon(ctx, cx, cy, 6.2, '#38bdf8', 18);

  // Glowing rose rim beacon (cycloid = translation + rotation)
  const rimX = xStart + R * (phi - Math.sin(phi));
  const rimY = railTop - R * (1 - Math.cos(phi));
  drawBeacon(ctx, rimX, rimY, 6.5, '#fb7185', 20);

  ctx.restore();
}

/* ─────────────────────────── Bottom 6-Object Studio Dock ─────────────────────────── */

function renderSelectorDock(ctx, lab, rect, state, activeId) {
  const clsMap = ensureClassMap(state);
  const dark = lab.isDark;
  const gap = 8;
  const count = LUNAPARK_OBJECTS.length;
  const cardW = (rect.w - gap * (count - 1)) / count;

  LUNAPARK_OBJECTS.forEach((obj, idx) => {
    const cx = rect.x + idx * (cardW + gap);
    const cy = rect.y;
    const isSel = obj.id === activeId;
    const picked = clsMap[obj.id] || '';
    const ok = picked && picked === obj.answer;
    const wrong = picked && picked !== obj.answer;

    const accent = ok
      ? '#10b981'
      : wrong
        ? '#f59e0b'
        : isSel
          ? MOTION_CLASSES[obj.answer].color
          : (dark ? 'rgba(148, 163, 184, 0.26)' : 'rgba(15, 23, 42, 0.14)');

    ctx.save();
    if (isSel) {
      ctx.shadowColor = accent;
      ctx.shadowBlur = 10;
    }
    ctx.fillStyle = isSel
      ? (dark ? 'rgba(15, 23, 42, 0.96)' : '#ffffff')
      : ok
        ? (dark ? 'rgba(6, 78, 59, 0.45)' : 'rgba(236, 253, 245, 0.92)')
        : (dark ? 'rgba(15, 23, 42, 0.74)' : 'rgba(248, 250, 252, 0.88)');
    ctx.strokeStyle = accent;
    ctx.lineWidth = isSel ? 2.1 : 1.2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cardW, rect.h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Top accent strip for selected / classified card
    if (isSel || ok || wrong) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(cx + 1, cy + 1, cardW - 2, 3.5, [9, 9, 0, 0]);
      ctx.fill();
    }

    const tag = picked ? MOTION_CLASSES[picked].short : 'Sınıflandır';
    const mark = ok ? ' ✓' : wrong ? ' ↺' : '';

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${isSel ? '700' : '600'} 10.5px "Outfit", system-ui, sans-serif`;
    ctx.fillStyle = dark ? '#f8fafc' : '#0f172a';
    ctx.fillText(`${idx + 1}. ${obj.short}`, cx + cardW * 0.5, cy + rect.h * 0.37, cardW - 10);

    ctx.font = '600 9.5px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = ok ? '#10b981' : wrong ? '#f59e0b' : (dark ? '#94a3b8' : '#64748b');
    ctx.fillText(`${tag}${mark}`, cx + cardW * 0.5, cy + rect.h * 0.72, cardW - 10);
    ctx.restore();

    // Register clickable world handle centered on each dock card
    const wPt = lab.toWorld(cx + cardW * 0.5, cy + rect.h * 0.5);
    lab.registerHandle(`park_${obj.id}`, wPt.x, wPt.y, () => {}, {
      radius: Math.max(22, Math.min(cardW * 0.45, 42)),
      color: MOTION_CLASSES[obj.answer].color,
      hint: obj.label,
      onRelease: () => {
        state.selected = obj.id;
        state.classification = ensureClassMap(state)[obj.id] || '';
        state.syncUI?.();
      }
    });
  });
}

/* ─────────────────────────── Exported Simulation Definition ─────────────────────────── */

export const MOTION_TYPES_SIM = {
  code: 'FİZ.9.2.7',
  grade: 9,
  theme: 'Kuvvet ve Hareket',
  mode: '2d',
  supports3D: true,
  title: 'Lunapark Hareket Haritası',
  skill: 'FBAB2 • Sınıflandırma',
  outcome: 'Hareket türlerinin niteliklerini belirler; öteleme, dönme ve titreşim hareketlerini ortak özelliklerine göre ayrıştırıp sınıflandırır ve birden fazla hareketi birlikte yapan cisimleri fark eder.',
  context: 'Alttaki 6 düzeneği tek tek sahneye al. İşaretli noktanın yörünge izini dikkat dağılmadan incele, sağ panelden hareket sınıfını seç.',
  steps: [
    'Tahmin Et: Seçili düzeneğin üzerindeki işaretli nokta nasıl bir yol izler? Düz mü ilerler, çember mi çizer, yoksa bir denge konumu çevresinde gidip gelir mi?',
    'Gözle: Alttaki şeritten bir düzenek seç. Yörünge izlerini ve gerekirse ağır çekimi açarak hareketin niteliğini incele.',
    'Açıkla: Her düzeneği öteleme, dönme, titreşim ya da bileşik (öteleme + dönme) grubuna yerleştir; kararını gözlediğin izle gerekçelendir.'
  ],
  misconception: 'Bir cismin aynı anda yalnızca tek bir hareket türü yapabileceği düşünülür; oysa yuvarlanan tren tekerleği hem ray boyunca ötelenir hem merkezi çevresinde döner.',
  boundary: 'Bu etkinlik nitel sınıflandırmaya odaklanır; matematiksel hız, periyot veya ivme modelleri kullanılmaz.',
  legend: [
    { color: PALETTE.cyan, label: 'Öteleme' },
    { color: PALETTE.amber, label: 'Dönme' },
    { color: PALETTE.violet, label: 'Titreşim' },
    { color: '#fb7185', label: 'Öteleme + Dönme' }
  ],
  controls: [
    {
      id: 'selected',
      label: 'İncelenen Düzenek',
      type: 'select',
      default: 'cable',
      options: LUNAPARK_OBJECTS.map((o, i) => ({ value: o.id, label: `${i + 1}. ${o.label}` }))
    },
    {
      id: 'classification',
      label: 'Hareket Türü Kararın',
      type: 'select',
      default: '',
      options: Object.entries(MOTION_CLASSES).map(([value, info]) => ({ value, label: info.label }))
    },
    {
      id: 'trailMode',
      label: 'Yörünge İzleri',
      type: 'select',
      default: 'focus',
      options: [
        { value: 'focus', label: 'Açık (Odaklı)' },
        { value: 'all', label: 'Detaylı İzler' },
        { value: 'off', label: 'Kapalı' }
      ]
    },
    {
      id: 'speedMode',
      label: 'Gözlem Hızı',
      type: 'select',
      default: 'normal',
      options: [
        { value: 'normal', label: 'Normal' },
        { value: 'slow', label: 'Ağır çekim' }
      ]
    }
  ],
  presets: [
    { label: 'Teleferik', values: { selected: 'cable', trailMode: 'focus' } },
    { label: 'Dönme Dolap', values: { selected: 'ferris', trailMode: 'focus' } },
    { label: 'Korsan Gondol', values: { selected: 'gondola', trailMode: 'focus' } },
    { label: 'Tren Tekerleği', values: { selected: 'wheel', trailMode: 'focus' } },
    { label: 'Detaylı İzler', values: { trailMode: 'all' } }
  ],
  probe: {
    question: 'Rayda kaymadan yuvarlanan bir tren tekerleği hangi hareketleri aynı anda yapar?',
    options: ['Yalnız öteleme', 'Yalnız dönme', 'Titreşim ve dönme', 'Öteleme ve dönme'],
    correct: 3,
    explanation: 'Tekerleğin merkezi ray boyunca ötelenirken tekerlek kendi merkezi çevresinde döner.'
  },
  init(state) {
    state.sceneT = 0;
    state.classifications = {};
    state.selected = state.selected || 'cable';
    state.classification = '';
    state.trailMode = state.trailMode || 'focus';
    state.speedMode = state.speedMode || 'normal';
  },
  onControlChange(state, id) {
    const map = ensureClassMap(state);
    if (id === 'selected') {
      state.classification = map[state.selected] || '';
    } else if (id === 'classification') {
      if (state.classification) map[state.selected] = state.classification;
      else delete map[state.selected];
    }
  },
  update(state, dt) {
    const factor = state.speedMode === 'slow' ? 0.35 : 1.0;
    state.sceneT = (state.sceneT || 0) + dt * factor;
  },
  render2D(lab, state) {
    lab.setView(0, 0.1, 16, '', 8.4);
    lab.drawStudioBay({ mode: 'mechanics' });

    const ctx = lab.ctx;
    const dark = lab.isDark;
    const t = state.sceneT || 0;
    const activeObj = findObj(state.selected);
    const trailMode = state.trailMode || 'focus';
    const picked = ensureClassMap(state)[activeObj.id] || '';
    const ok = picked === activeObj.answer;
    const done = countCorrectMotion(state);

    const L = getStageLayout(lab, { pad: 10, headerH: 34, footerH: 50, gap: 10 });
    const headerAccent = ok
      ? PALETTE.emerald
      : picked
        ? PALETTE.amber
        : MOTION_CLASSES[activeObj.answer].color;
    const headerMsg = !picked
      ? `${activeObj.label} — ${activeObj.trait}`
      : ok
        ? `✓ Doğru · ${activeObj.label}: ${MOTION_CLASSES[picked].label}`
        : `↺ Tekrar dene · İpucu: ${activeObj.hint}`;

    drawStageHeader(ctx, L.header, headerMsg, {
      accent: headerAccent,
      badge: `${done}/${LUNAPARK_OBJECTS.length} Sınıflandı`,
      dark
    });

    // Focused single-apparatus hero stage (zero clutter!)
    if (activeObj.id === 'cable') renderHeroCableCar(ctx, L.body, t, trailMode, dark);
    else if (activeObj.id === 'ferris') renderHeroFerrisWheel(ctx, L.body, t, trailMode, dark);
    else if (activeObj.id === 'windmill') renderHeroWindmill(ctx, L.body, t, trailMode, dark);
    else if (activeObj.id === 'gondola') renderHeroPirateGondola(ctx, L.body, t, trailMode, dark);
    else if (activeObj.id === 'bungee') renderHeroBungeeTower(ctx, L.body, t, trailMode, dark);
    else renderHeroRollingWheel(ctx, L.body, t, trailMode, dark);

    // Clean 6-item bottom dock for 1-click switching
    renderSelectorDock(ctx, lab, L.footer, state, activeObj.id);
  },
  measure(state) {
    const obj = findObj(state.selected);
    const map = state?.classifications || {};
    const picked = map[obj.id] || '';
    const status = !picked ? 'Bekliyor' : picked === obj.answer ? 'Doğru' : 'Tekrar dene';
    const done = countCorrectMotion(state);
    const tNow = (state.sceneT || 0) % 6;
    const sample = (tt) => {
      if (obj.id === 'cable') return -0.8 + 1.6 * (0.5 - 0.5 * Math.cos(tt * 0.78));
      if (obj.id === 'ferris' || obj.id === 'windmill') return Math.sin(tt * 1.15);
      if (obj.id === 'gondola' || obj.id === 'bungee') return Math.sin(tt * 2.1);
      // wheel: combined translation + periodic rim oscillation (cycloid vertical signature)
      return -0.75 + 0.22 * tt + 0.35 * Math.sin(tt * 2.4);
    };
    const pts = [];
    for (let i = 0; i <= 48; i++) {
      const tt = (6 * i) / 48;
      pts.push({ x: tt, y: sample(tt) });
    }
    const accent = MOTION_CLASSES[obj.answer]?.color || PALETTE.cyan;
    return {
      metrics: [
        { label: 'Seçili Cisim', value: obj.short, unit: '' },
        { label: 'Gözlenen Nitelik', value: obj.trait, unit: '' },
        { label: 'Kararın', value: status, unit: '' },
        { label: 'Doğru Sınıflanan', value: `${done}/${LUNAPARK_OBJECTS.length}`, unit: '' }
      ],
      headers: ['Cisim', 'Gözlenen Nitelik', 'Seçimin', 'Durum'],
      row: [obj.label, obj.trait, MOTION_CLASSES[picked]?.label || '—', status],
      plot: {
        title: `${obj.short} · Nitel Konum İzi`,
        xLabel: 'Gözlem Süreci',
        yLabel: 'Konum İzi (Nitel)',
        xMin: 0,
        xMax: 6,
        yMin: -1.35,
        yMax: 1.35,
        series: [{ label: obj.short, color: accent, points: pts }],
        marker: { x: tNow, y: sample(tNow), label: obj.short }
      }
    };
  }
};
