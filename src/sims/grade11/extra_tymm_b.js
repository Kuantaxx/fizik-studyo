import * as studioArt from '../studio_illustration.js';
/**
 * TYMM Fizik Laboratuvarı v2 — 11. Sınıf Ek Simülasyonlar B (Optik)
 * FİZ.11.3.1, FİZ.11.3.3, FİZ.11.3.6, FİZ.11.3.7, FİZ.11.3.8, FİZ.11.3.10
 */
import { clamp, deg2rad, rad2deg, fmt, solveSnell, solveOptics, sphericalMirrorSurface, sphericalMirrorRays, apparentDepthState } from '../../core/math.js';
import { PALETTE, drawRichCtxText } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';
import { addBench, addInstrumentDisplay, addOpticalLantern, addOpticalPost,
  orientCylinderSegment, pbrMat } from '../../core/rigs3d_helpers.js';

const DEPTH_MEDIA = {
  water: { name: 'Su', n: 1.33, fill: 'rgba(6, 182, 212, 0.16)', stroke: 'rgba(6, 182, 212, 0.75)' },
  glass: { name: 'Cam', n: 1.50, fill: 'rgba(59, 130, 246, 0.16)', stroke: 'rgba(59, 130, 246, 0.75)' },
  diamond: { name: 'Elmas', n: 2.42, fill: 'rgba(139, 92, 246, 0.18)', stroke: 'rgba(139, 92, 246, 0.78)' }
};

const FIBER_LENGTH = 9;
const FIBER_CORE_RADIUS = 0.85;
const FIBER_CLAD_RADIUS = 1.12;

function fiberOptics(state) {
  const entry = deg2rad(state.alphaIn);
  const beta = Math.asin(Math.sin(entry) / state.nCore);
  const slope = Math.tan(beta);
  const incidence = 90 - rad2deg(beta);
  const wall = solveSnell(state.nCore, state.nClad, incidence);
  const reachesWall = slope * FIBER_LENGTH > FIBER_CORE_RADIUS;
  const reachesEnd = !reachesWall || wall.isTIR;
  const status = !reachesWall ? 'Doğrudan geçiş' : (wall.isTIR ? 'Tam yansıma' : 'Kabuğa kaçak');
  return { entry, slope, incidence, wall, reachesWall, reachesEnd, status };
}

function traceFiber(slope, wall) {
  const points = [[0, 0]];
  let x = 0, y = 0, sign = 1;
  let contacts = 0;
  for (let step = 0; step < 10; step++) {
    const edge = sign * FIBER_CORE_RADIUS;
    const advance = Math.abs(edge - y) / Math.max(1e-9, slope);
    if (x + advance >= FIBER_LENGTH) {
      points.push([FIBER_LENGTH, y + sign * (FIBER_LENGTH - x) * slope]);
      break;
    }
    x += advance;
    y = edge;
    points.push([x, y]);
    contacts++;
    if (!wall.isTIR) {
      const dx = Math.sin(wall.radR);
      const dy = Math.cos(wall.radR);
      const travel = Math.min(1.15, (FIBER_LENGTH - x) / Math.max(dx, 1e-9),
        (FIBER_CLAD_RADIUS - FIBER_CORE_RADIUS) / Math.max(dy, 1e-9));
      points.push([x + dx * travel, y + sign * dy * travel]);
      break;
    }
    sign *= -1;
  }
  return { points, contacts };
}

function clipRaySeg(x0, y0, x1, y1, xMin, xMax, yMin, yMax) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  let t = 1.0;
  if (dx > 1e-6 && x1 > xMax) t = Math.min(t, (xMax - x0) / dx);
  if (dx < -1e-6 && x1 < xMin) t = Math.min(t, (xMin - x0) / dx);
  if (dy > 1e-6 && y1 > yMax) t = Math.min(t, (yMax - y0) / dy);
  if (dy < -1e-6 && y1 < yMin) t = Math.min(t, (yMin - y0) / dy);
  t = Math.max(0, t);
  return { x: x0 + dx * t, y: y0 + dy * t };
}

function drawOpticalBenchMountB(lab, wx, topY, benchY, opts = {}) {
  lab.drawOpticalBenchMount(wx, topY, benchY, opts);
}

function drawOpticalArrow(lab, wx, hWorld, opts = {}) {
  const ctx = lab.ctx;
  const pBase = lab.toScreen(wx, 0);
  const pTip = lab.toScreen(wx, hWorld);
  const color = opts.color || PALETTE.amber;
  const dashed = Boolean(opts.dashed);
  const totalPx = Math.abs(pTip.y - pBase.y);
  if (totalPx < 4) return;

  const dir = hWorld >= 0 ? -1 : 1;
  const flicker = dashed ? 0 : Math.sin((opts.time || 0) * 9.5 + wx * 3) * 1.0;

  if (!dashed && opts.benchY !== undefined && hWorld > 0) {
    drawOpticalBenchMountB(lab, wx, 0, opts.benchY, { stemW: 4.5, riderW: 22 });
  }

  const waxH = totalPx * 0.68;
  const flameH = totalPx * 0.30;
  const waxW = clamp(totalPx * 0.19, 6, 15);
  const flameW = clamp(waxW * 0.82, 4.5, 11);

  const yWaxEnd = pBase.y + dir * waxH;
  const yFlameBase = yWaxEnd + dir * Math.max(2, totalPx * 0.03);
  const yFlameTip = pTip.y;
  const yFlameMid = (yFlameBase + yFlameTip) * 0.52;

  ctx.save();
  if (dashed) ctx.globalAlpha = 0.68;

  // Volumetric flame halo
  const haloR = clamp(flameH * 1.35, 10, 42);
  const halo = ctx.createRadialGradient(pTip.x + flicker * 0.4, yFlameMid, 1, pTip.x, yFlameMid, haloR);
  if (dashed) {
    halo.addColorStop(0, 'rgba(167, 139, 250, 0.48)');
    halo.addColorStop(0.55, 'rgba(139, 92, 246, 0.16)');
    halo.addColorStop(1, 'rgba(139, 92, 246, 0)');
  } else {
    halo.addColorStop(0, 'rgba(254, 240, 138, 0.62)');
    halo.addColorStop(0.45, 'rgba(251, 146, 60, 0.24)');
    halo.addColorStop(1, 'rgba(251, 146, 60, 0)');
  }
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(pTip.x, yFlameMid, haloR, 0, Math.PI * 2);
  ctx.fill();

  // Photorealistic lit wax candle sprite (upright for hWorld>=0, inverted for hWorld<0, translucent if virtual)
  const candleCenterY = (pBase.y + pTip.y) * 0.5;
  const candleDrawn = drawSimSprite(ctx, 'lit_candle', pBase.x, candleCenterY, 0, {
    targetH: totalPx,
    anchorY: 'center',
    angle: dir > 0 ? Math.PI : 0,
    alpha: dashed ? 0.58 : 1.0,
    shadow: !dashed,
    shadowBlur: 6,
    shadowOffsetY: 3
  });
  if (!candleDrawn) {
    // Brass candle cup
    const cupW = waxW * 1.45;
    const cupH = clamp(totalPx * 0.08, 3.5, 7);
    const cupY = dir < 0 ? pBase.y - cupH : pBase.y;
    const brassGrad = ctx.createLinearGradient(pBase.x - cupW * 0.5, 0, pBase.x + cupW * 0.5, 0);
    brassGrad.addColorStop(0, dashed ? '#4c1d95' : '#78350f');
    brassGrad.addColorStop(0.4, dashed ? '#a78bfa' : '#fde047');
    brassGrad.addColorStop(1, dashed ? '#2e1065' : '#713f12');
    ctx.fillStyle = brassGrad;
    ctx.beginPath();
    ctx.roundRect(pBase.x - cupW * 0.5, cupY, cupW, cupH, 2);
    ctx.fill();

    // Cylindrical ivory wax candle body
    const waxTop = Math.min(pBase.y + dir * cupH * 0.8, yWaxEnd);
    const waxRectH = Math.max(2, Math.abs(yWaxEnd - (pBase.y + dir * cupH * 0.8)));
    const waxGrad = ctx.createLinearGradient(pBase.x - waxW * 0.5, 0, pBase.x + waxW * 0.5, 0);
    if (dashed) {
      waxGrad.addColorStop(0, 'rgba(139, 92, 246, 0.52)');
      waxGrad.addColorStop(0.38, 'rgba(221, 214, 254, 0.72)');
      waxGrad.addColorStop(1, 'rgba(91, 33, 182, 0.55)');
    } else {
      waxGrad.addColorStop(0, '#d6c3a5');
      waxGrad.addColorStop(0.32, '#fffbeb');
      waxGrad.addColorStop(0.72, '#fef3c7');
      waxGrad.addColorStop(1, '#a89070');
    }
    ctx.fillStyle = waxGrad;
    ctx.beginPath();
    ctx.roundRect(pBase.x - waxW * 0.5, waxTop, waxW, waxRectH, 2.5);
    ctx.fill();
    ctx.strokeStyle = dashed ? PALETTE.violet : 'rgba(120, 53, 15, 0.45)';
    ctx.lineWidth = dashed ? 1.4 : 1.0;
    if (dashed) ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Braided wick & teardrop flame
    ctx.strokeStyle = dashed ? '#c4b5fd' : '#1e293b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pBase.x, yWaxEnd);
    ctx.lineTo(pBase.x, yFlameBase + dir * 2);
    ctx.stroke();

    const fGrad = ctx.createLinearGradient(pTip.x, yFlameTip, pTip.x, yFlameBase);
    if (dashed) {
      fGrad.addColorStop(0, '#f5f3ff');
      fGrad.addColorStop(0.45, '#c4b5fd');
      fGrad.addColorStop(1, '#7c3aed');
    } else {
      fGrad.addColorStop(0, '#fef08a');
      fGrad.addColorStop(0.42, '#f59e0b');
      fGrad.addColorStop(0.85, '#ea580c');
      fGrad.addColorStop(1, '#2563eb');
    }
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(pTip.x + flicker * 0.45, yFlameTip);
    ctx.bezierCurveTo(pTip.x + flameW * 0.95, yFlameMid - dir * flameH * 0.1, pTip.x + flameW * 0.85, yFlameBase, pTip.x, yFlameBase);
    ctx.bezierCurveTo(pTip.x - flameW * 0.85, yFlameBase, pTip.x - flameW * 0.95, yFlameMid - dir * flameH * 0.1, pTip.x + flicker * 0.45, yFlameTip);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = dashed ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 253, 235, 0.94)';
    ctx.beginPath();
    ctx.ellipse(pTip.x + flicker * 0.2, yFlameBase + dir * flameH * 0.36, flameW * 0.32, flameH * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (opts.label) {
    const ly = hWorld >= 0 ? hWorld + 0.46 : hWorld - 0.50;
    lab.queueLabel(opts.label, wx, ly, { color });
  }
}

function drawFocalDot(lab, wx, label, color = PALETTE.cyan) {
  const ctx = lab.ctx;
  const p = lab.toScreen(wx, 0);
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
  lab.queueLabel(label, wx, -0.46, { color });
}

function tracePrisms(st) {
  const prism = (x, reverse = false) => reverse
    ? [[x + 0.95, 1.5], [x - 0.95, 1.5], [x, -1.5]]
    : [[x - 0.95, -1.5], [x + 0.95, -1.5], [x, 1.5]];
  const prisms = [prism(-1.75)];
  if (st.layout !== 'single') prisms.push(prism(1.75, st.layout === 'opposed'));
  const angle = deg2rad(st.angle);
  let origin = [-6, -0.25];
  let direction = [Math.cos(angle), Math.sin(angle)];
  let medium = -1;
  let reflections = 0;
  const entered = new Set();
  const segments = [];
  const interfaces = [];

  for (let i = 0; i < 12; i++) {
    let nearest = null;
    prisms.forEach((vertices, index) => {
      if (medium !== -1 && medium !== index) return;
      vertices.forEach(([x, y], edge) => {
        const next = vertices[(edge + 1) % vertices.length];
        const ex = next[0] - x;
        const ey = next[1] - y;
        const determinant = direction[0] * ey - direction[1] * ex;
        if (Math.abs(determinant) < 1e-8) return;
        const dx = x - origin[0];
        const dy = y - origin[1];
        const distance = (dx * ey - dy * ex) / determinant;
        const u = (dx * direction[1] - dy * direction[0]) / determinant;
        if (distance <= 1e-6 || u < 0 || u > 1 || (nearest && distance >= nearest.distance)) return;
        const length = Math.hypot(ex, ey);
        nearest = { index, distance, normal: [ey / length, -ex / length] };
      });
    });
    if (!nearest) {
      segments.push([origin, [origin[0] + 9 * direction[0], origin[1] + 9 * direction[1]]]);
      break;
    }

    const hit = [origin[0] + nearest.distance * direction[0], origin[1] + nearest.distance * direction[1]];
    const leaving = medium !== -1;
    segments.push([origin, hit]);
    const normal = nearest.normal.map(component => component * (leaving ? -1 : 1));
    const cosI = -(normal[0] * direction[0] + normal[1] * direction[1]);
    const ratio = leaving ? st.n : 1 / st.n;
    const cosT2 = 1 - ratio ** 2 * (1 - cosI ** 2);
    interfaces.push({ point: hit, normal, reflected: cosT2 < 0 });
    if (cosT2 < 0) {
      direction = direction.map((component, axis) => component + 2 * cosI * normal[axis]);
      reflections += 1;
    } else {
      const scale = ratio * cosI - Math.sqrt(cosT2);
      direction = direction.map((component, axis) => ratio * component + scale * normal[axis]);
      medium = leaving ? -1 : nearest.index;
      if (!leaving) entered.add(medium);
    }
    origin = hit;
  }
  return {
    prisms, segments, interfaces, reflections, visited: entered.size,
    exitAngle: medium === -1 && entered.size > 0 ? rad2deg(Math.atan2(direction[1], direction[0])) : null
  };
}

const DISPERSION_MATERIALS = {
  crown: { label: 'Taç Cam', A: 1.5046, B: 0.00420, tintDark: 'rgba(147, 197, 253, 0.16)', edge: '#60a5fa' },
  flint: { label: 'Flint Cam', A: 1.6980, B: 0.01342, tintDark: 'rgba(165, 180, 252, 0.19)', edge: '#818cf8' },
  diamond: { label: 'Elmas', A: 2.3780, B: 0.01190, tintDark: 'rgba(103, 232, 249, 0.22)', edge: '#22d3ee' }
};

const DISPERSION_RAYS = [
  { name: 'Kırmızı', lambda: 656, color: '#ef4444' },
  { name: 'Turuncu', lambda: 610, color: '#f97316' },
  { name: 'Sarı', lambda: 580, color: '#eab308' },
  { name: 'Yeşil', lambda: 532, color: '#22c55e' },
  { name: 'Camgöbeği', lambda: 490, color: '#06b6d4' },
  { name: 'Mavi', lambda: 450, color: '#3b82f6' },
  { name: 'Mor', lambda: 405, color: '#8b5cf6' }
];

export function dispersionCauchyIndex(materialKey, lambdaNm) {
  const mat = DISPERSION_MATERIALS[materialKey] || DISPERSION_MATERIALS.flint;
  const lamUm = lambdaNm / 1000;
  return mat.A + mat.B / (lamUm * lamUm);
}

function dispersionRayDeviation(materialKey, lambdaNm, theta1Deg, apexDeg) {
  const n = dispersionCauchyIndex(materialKey, lambdaNm);
  const th1 = deg2rad(theta1Deg);
  const apex = deg2rad(apexDeg);
  const sinR1 = clamp(Math.sin(th1) / n, -1, 1);
  const r1 = Math.asin(sinR1);
  const r2 = apex - r1;
  const sinTh2 = n * Math.sin(r2);
  if (Math.abs(sinTh2) >= 0.9999) {
    return { n, r1, r2, theta2: null, tir: true, devDeg: null };
  }
  const theta2 = Math.asin(sinTh2);
  const devDeg = rad2deg(th1 + theta2 - apex);
  return { n, r1, r2, theta2, tir: false, devDeg };
}

function dispersionSegmentIntersect(ox, oy, dx, dy, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const denom = dx * vy - dy * vx;
  if (Math.abs(denom) < 1e-9) return null;
  const t = ((ax - ox) * vy - (ay - oy) * vx) / denom;
  const u = ((ax - ox) * dy - (ay - oy) * dx) / denom;
  if (t > 1e-5 && u >= -1e-4 && u <= 1 + 1e-4) {
    return { t, u, x: ox + t * dx, y: oy + t * dy };
  }
  return null;
}

function drawDispersionRoundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function prismSpectrum(st) {
  const apex = st.apex ?? 60;
  const theta1 = st.theta1 ?? 58;
  const recombine = Number(st.recombine) === 1;
  const apexRad = deg2rad(apex);
  const th1Rad = deg2rad(theta1);
  const p1CenterX = recombine ? -2.2 : -1.4;
  const pH = 3.1;
  const halfBase = pH * Math.tan(apexRad / 2);
  const yTop = 1.55;
  const yBot = yTop - pH;

  const P1Top = { x: p1CenterX, y: yTop };
  const P1BL = { x: p1CenterX - halfBase, y: yBot };
  const P1BR = { x: p1CenterX + halfBase, y: yBot };

  const hitFrac = clamp(st.hitFrac ?? 0.56, 0.22, 0.84);
  const hit1 = {
    x: P1BL.x + (P1Top.x - P1BL.x) * hitFrac,
    y: P1BL.y + (P1Top.y - P1BL.y) * hitFrac
  };

  const inAngle = -apexRad / 2 + th1Rad;
  const inDx = Math.cos(inAngle);
  const inDy = Math.sin(inAngle);

  const maxDistX = inDx > 0.08 ? (hit1.x - (-6.05)) / inDx : 3.4;
  const srcDist = clamp(st.srcDist ?? 2.9, 1.5, Math.min(3.8, Math.max(1.6, maxDistX)));
  const srcX = hit1.x - inDx * srcDist;
  const srcY = hit1.y - inDy * srcDist;
  const screenX = recombine ? 5.45 : 2.60;

  const p2CenterX = p1CenterX + halfBase * 1.48 + 0.55;
  const P2Bot = { x: p2CenterX, y: yBot - 0.1 };
  const P2TL = { x: p2CenterX - halfBase, y: yTop - 0.1 };
  const P2TR = { x: p2CenterX + halfBase, y: yTop - 0.1 };

  const screenHits = [];
  const rays = [];
  const addRay = (x1, y1, x2, y2, style) => rays.push({ x1, y1, x2, y2, style });
  for (const ray of DISPERSION_RAYS) {
    const res = dispersionRayDeviation(st.material, ray.lambda, theta1, apex);
    const insideAngle = -apexRad / 2 + res.r1;
    const idx = Math.cos(insideAngle);
    const idy = Math.sin(insideAngle);

    const hit2 = dispersionSegmentIntersect(hit1.x, hit1.y, idx, idy, P1Top.x, P1Top.y, P1BR.x, P1BR.y)
      || dispersionSegmentIntersect(hit1.x, hit1.y, idx, idy, P1BL.x, P1BL.y, P1BR.x, P1BR.y);
    if (!hit2) continue;

    addRay(hit1.x, hit1.y, hit2.x, hit2.y, {
      color: ray.color,
      width: 1.9,
      chevron: false
    });

    if (res.tir) {
      const reflAngle = apexRad - insideAngle - Math.PI;
      addRay(hit2.x, hit2.y, hit2.x + Math.cos(reflAngle) * 1.4, hit2.y + Math.sin(reflAngle) * 1.4, {
        color: ray.color,
        width: 1.8,
        dashed: true,
        chevron: false
      });
      continue;
    }

    const outAngle = apexRad / 2 - res.theta2;
    const odx = Math.cos(outAngle);
    const ody = Math.sin(outAngle);

    if (recombine) {
      const hit3 = dispersionSegmentIntersect(hit2.x, hit2.y, odx, ody, P2TL.x, P2TL.y, P2Bot.x, P2Bot.y);
      if (hit3) {
        addRay(hit2.x, hit2.y, hit3.x, hit3.y, {
          color: ray.color,
          width: 2.0,
          chevron: false
        });
        const hit4 = dispersionSegmentIntersect(hit3.x, hit3.y, idx, idy, P2TR.x, P2TR.y, P2Bot.x, P2Bot.y);
        if (hit4) {
          addRay(hit3.x, hit3.y, hit4.x, hit4.y, {
            color: ray.color,
            width: 2.0,
            chevron: false
          });
          const tScr = (screenX - hit4.x) / Math.max(0.05, inDx);
          const endY = hit4.y + tScr * inDy;
          addRay(hit4.x, hit4.y, screenX, endY, {
            color: '#f8fafc',
            width: 2.8,
            chevron: ray.lambda === 532
          });
          screenHits.push({ y: endY, color: '#ffffff' });
          continue;
        }
      }
    }

    let endX = screenX;
    let endY = hit2.y;
    if (odx > 0.05) {
      const tScr = (screenX - hit2.x) / odx;
      endY = hit2.y + tScr * ody;
      if (endY < -2.75) {
        const tB = (-2.75 - hit2.y) / ody;
        endX = hit2.x + tB * odx;
        endY = -2.75;
      } else if (endY > 2.75) {
        const tT = (2.75 - hit2.y) / ody;
        endX = hit2.x + tT * odx;
        endY = 2.75;
      } else {
        screenHits.push({ y: endY, color: ray.color });
      }
    } else {
      endX = hit2.x + odx * 2.5;
      endY = hit2.y + ody * 2.5;
    }

    addRay(hit2.x, hit2.y, endX, endY, {
      color: ray.color,
      width: 2.2,
      chevron: ray.lambda === 532
    });
  }

  return { P1Top, P1BL, P1BR, P2Bot, P2TL, P2TR, hit1, inAngle,
    inDx, inDy, srcX, srcY, srcDist, screenX, apexRad, rays, screenHits };
}

const PRISM_SYSTEM_SIM = {
  code: 'FİZ.11.3.8',
  grade: 11,
  theme: 'Optik',
  mode: '2d',
  supports3D: true,
  title: 'Prizmalar ve Birleşik Sistemlerde Işın Yolu',
  skill: 'FBAB11 • Tümdengelimsel Akıl Yürütme',
  outcome: 'Tek renkli ışının tek ve birleşik prizmalarda kırılma ve tam yansıma yolunu, beyaz ışığın ise cam prizmada renklere ayrılmasını ve ters ikinci prizma ile yeniden birleşmesini analiz eder.',
  context: 'Tek veya birleşik cam prizmalarda ışın yolu izleme ile taç cam, flint cam ve elmas prizmalarda beyaz ışığın tayf renklerine ayrılması.',
  screens: [
    {
      id: 'prisms',
      label: '1. Tek ve Birleşik Prizma',
      icon: '🔺',
      kicker: 'IŞIN YOLU VE TAM YANSIMA',
      desc: 'Tek renkli ışının tek veya iki cam prizmada izlediği kırılma ve tam yansıma yollarını inceleyin.'
    },
    {
      id: 'dispersion',
      label: '2. Beyaz Işığın Renklere Ayrılması',
      icon: '🌈',
      kicker: 'TAYF VE RENK AYRIŞMASI',
      desc: 'Beyaz ışığın cam prizmadan geçerken tayf renklerine ayrılmasını ve ters ikinci prizma ile yeniden beyaz ışığa dönüşümünü keşfedin.'
    }
  ],
  steps: [
    'Tahmin Et: Cam prizma beyaz ışığa renk mi ekler, yoksa içindeki renkleri mi ayırır? İkinci bir ters prizma eklersen ne beklersin?',
    'Gözle: Prizma düzenini, cam indisini, tepe ve gelme açılarını değiştir; ardından ters ikinci prizmayı açıp çıkan ışını izle.',
    'Açıkla: Farklı renklerin camda farklı açılarla kırılmasını ve ikinci prizmanın tayfı yeniden beyaz ışığa nasıl birleştirdiğini açıkla.'
  ],
  misconception: 'Prizmanın beyaz ışığı boyayarak renk ürettiği veya her yüzeyde ışığın mutlaka dışarı çıkacağı sanılır. Oysa beyaz ışık tüm görünür renklerin birleşimidir ve yoğun ortamdan az yoğun ortama geçişte kritik açı aşılırsa tam yansıma gerçekleşir.',
  boundary: 'Prizma kesitleri iki boyutlu, yüzeyler düz ve cam homojen kabul edilir. Kısmi yansıma ve soğurma çizilmez.',
  legend: [
    { screen: 'prisms', color: '#047857', label: 'Tek Renkli Işın' },
    { screen: 'prisms', color: '#f59e0b', label: 'Tam Yansıma' },
    { screen: 'dispersion', color: '#f8fafc', label: 'Beyaz Işık Demeti' },
    { screen: 'dispersion', color: '#ef4444', label: 'Kırmızı (En Az Sapma)' },
    { screen: 'dispersion', color: '#22c55e', label: 'Yeşil (Orta Sapma)' },
    { screen: 'dispersion', color: '#8b5cf6', label: 'Mor (En Çok Sapma)' }
  ],
  controls: [
    { id: 'layout', screen: 'prisms', label: 'Prizma düzeni', type: 'select', default: 'opposed', options: [
      { value: 'single', label: 'Tek prizma' }, { value: 'aligned', label: 'Aynı yönlü iki prizma' }, { value: 'opposed', label: 'Ters yönlü iki prizma' }
    ] },
    { id: 'angle', screen: 'prisms', label: 'Giriş yönü', min: -18, max: 18, step: 1, default: 0, unit: '°' },
    { id: 'n', screen: 'prisms', label: 'Cam kırılma indisi', min: 1.15, max: 1.75, step: 0.01, default: 1.35, unit: '' },
    {
      id: 'material',
      screen: 'dispersion',
      label: 'Prizma Malzemesi',
      type: 'select',
      default: 'flint',
      options: [
        { value: 'crown', label: 'Taç Cam' },
        { value: 'flint', label: 'Flint Cam' },
        { value: 'diamond', label: 'Elmas' }
      ]
    },
    {
      id: 'recombine',
      screen: 'dispersion',
      label: 'Ters İkinci Prizma',
      type: 'select',
      default: 0,
      options: [
        { value: 0, label: 'Kapalı' },
        { value: 1, label: 'Açık (Birleştirme)' }
      ]
    },
    { id: 'theta1', screen: 'dispersion', label: 'Gelme Açısı', min: 25, max: 75, step: 1, default: 58, unit: '°' },
    { id: 'apex', screen: 'dispersion', label: 'Prizma Tepe Açısı', min: 40, max: 70, step: 1, default: 60, unit: '°' }
  ],
  presets: [
    { screen: 'prisms', label: 'Tek Prizma', values: { layout: 'single', angle: 0, n: 1.45 } },
    { screen: 'prisms', label: 'Ters Yönlü İki Prizma', values: { layout: 'opposed', angle: 0, n: 1.35 } },
    { screen: 'prisms', label: 'Aynı Yönlü İki Prizma', values: { layout: 'aligned', angle: -6, n: 1.50 } },
    { screen: 'dispersion', label: 'Flint Cam', values: { material: 'flint', recombine: 0, theta1: 58, apex: 60 } },
    { screen: 'dispersion', label: 'Taç Cam', values: { material: 'crown', recombine: 0, theta1: 48, apex: 60 } },
    { screen: 'dispersion', label: 'Elmas Prizma', values: { material: 'diamond', recombine: 0, theta1: 62, apex: 42 } },
    { screen: 'dispersion', label: 'İkinci Prizma ile Birleştirme', values: { material: 'flint', recombine: 1, theta1: 58, apex: 60 } }
  ],
  probe: {
    question: 'Beyaz ışık cam prizmadan geçerken mor ışığın kırmızı ışığa göre daha fazla sapmasının temel nedeni nedir?',
    options: [
      'Camın kırılma indisi kısa dalga boylu mor ışık için kırmızı ışıktan daha büyüktür.',
      'Kırmızı ışık prizma içinde hiç kırılmaz.',
      'Mor ışığın havadaki hızı kırmızı ışıktan çok daha küçüktür.',
      'Mor ışık prizmaya daha büyük bir gelme açısıyla ulaşır.'
    ],
    correct: 0,
    explanation: 'Cam ortamında kısa dalga boylu mor ışık daha yavaş ilerler; yani kırılma indisi kırmızı ışıktan büyüktür. Bu nedenle mor ışık her iki yüzeyde daha fazla bükülerek en büyük sapma açısını yapar.'
  },
  init(st) {
    st.hitFrac = 0.56;
    st.srcDist = 2.9;
    st.pulseT = 0;
  },
  update(st, dt) { st.pulseT = (st.pulseT || 0) + clamp(dt || 0, 0, 0.05); },
  render2D(lab, st) {
    const screen = st.activeScreen || 'prisms';
    if (screen === 'dispersion') {
      lab.setView(0, 0, 14.0, 'cm', 6.8);
      lab.setRayPulse(st.pulseT || 0);
      lab.drawStudioBay({ mode: 'optics' });
      const ctx = lab.ctx;
      const dark = lab.isDark;
      const mat = DISPERSION_MATERIALS[st.material] || DISPERSION_MATERIALS.flint;
      const recombine = Number(st.recombine) === 1;
      const theta1 = st.theta1 ?? 58;
      const apex = st.apex ?? 60;

      const pBoardTL = lab.toScreen(-6.6, 3.05);
      const pBoardBR = lab.toScreen(6.6, -3.05);
      drawDispersionRoundedRect(ctx, pBoardTL.x, pBoardTL.y, pBoardBR.x - pBoardTL.x, pBoardBR.y - pBoardTL.y, 12);
      ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.72)' : 'rgba(15, 23, 42, 0.90)';
      ctx.fill();
      ctx.strokeStyle = dark ? '#334155' : '#475569';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      const { P1Top, P1BL, P1BR, P2Bot, P2TL, P2TR, hit1, inAngle, inDx, inDy, srcX, srcY,
        srcDist, screenX, apexRad, rays, screenHits } = prismSpectrum(st);

      const drawPrismPoly = (A, B, C) => {
        lab.drawGlassPrism(A, B, C, { tint: mat.tintDark, edge: mat.edge });
      };

      drawPrismPoly(P1Top, P1BL, P1BR);
      if (recombine) {
        drawPrismPoly(P2Bot, P2TL, P2TR);
      }

      const n1x = -Math.cos(apexRad / 2);
      const n1y = Math.sin(apexRad / 2);
      const pNormA = lab.toScreen(hit1.x + n1x * 0.85, hit1.y + n1y * 0.85);
      const pNormB = lab.toScreen(hit1.x - n1x * 0.85, hit1.y - n1y * 0.85);
      ctx.save();
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pNormA.x, pNormA.y);
      ctx.lineTo(pNormB.x, pNormB.y);
      ctx.stroke();
      ctx.restore();

      lab.drawLightRay(srcX, srcY, hit1.x, hit1.y, {
        color: '#f8fafc',
        width: 3.4,
        chevron: true
      });
      lab.drawLaserHousing(srcX, srcY, inAngle, '#f8fafc', 1.0);

      for (const [i, x] of [P1Top.x, P2Bot.x].entries()) {
        if (i && !recombine) break;
        const p = lab.toScreen(x, -2.50);
        ctx.save();
        ctx.fillStyle = '#536b74';
        ctx.beginPath();
        ctx.roundRect(p.x - 26, p.y - 6, 52, 12, 3);
        ctx.fill();
        ctx.fillStyle = '#9bc7c0';
        ctx.fillRect(p.x - 1, p.y - 5, 2, 10);
        ctx.restore();
      }

      const pScrT = lab.toScreen(screenX, 2.75);
      const pScrB = lab.toScreen(screenX, -2.75);
      ctx.save();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pScrT.x, pScrT.y);
      ctx.lineTo(pScrB.x, pScrB.y);
      ctx.stroke();
      ctx.restore();

      for (const { x1, y1, x2, y2, style } of rays) lab.drawLightRay(x1, y1, x2, y2, style);

      for (const sh of screenHits) {
        const ps = lab.toScreen(screenX, sh.y);
        ctx.fillStyle = sh.color;
        ctx.beginPath();
        ctx.arc(ps.x, ps.y, recombine ? 6.5 : 4.2, 0, Math.PI * 2);
        ctx.fill();
      }

      lab.registerHandle('laser-move', srcX, srcY, (wx, wy) => {
        const fx = P1Top.x - P1BL.x;
        const fy = P1Top.y - P1BL.y;
        const rx = wx - P1BL.x;
        const ry = wy - P1BL.y;
        const det = -fx * inDy + fy * inDx;
        if (Math.abs(det) > 1e-4) {
          const u = (-rx * inDy + ry * inDx) / det;
          const d = (fx * ry - fy * rx) / det;
          st.hitFrac = clamp(u, 0.22, 0.84);
          st.srcDist = clamp(d, 1.5, 3.8);
        }
      }, { radius: 16, color: PALETTE.cyan, hint: 'Lazeri Taşı' });

      const rotX = hit1.x - inDx * (srcDist * 0.48);
      const rotY = hit1.y - inDy * (srcDist * 0.48);
      lab.registerHandle('laser-rotate', rotX, rotY, (wx, wy) => {
        const ang = Math.atan2(hit1.y - wy, hit1.x - wx);
        const newTh1 = rad2deg(ang + apexRad / 2);
        st.theta1 = Math.round(clamp(newTh1, 25, 75));
      }, { radius: 13, color: PALETTE.amber, hint: 'Açıyı Döndür' });

      const redRes = dispersionRayDeviation(st.material, 656, theta1, apex);
      const violetRes = dispersionRayDeviation(st.material, 405, theta1, apex);
      const spreadDeg = (!redRes.tir && !violetRes.tir) ? (violetRes.devDeg - redRes.devDeg) : null;

      lab.queueLabel(
        recombine && screenHits.some(hit => hit.color === '#ffffff')
          ? `${mat.label} · Ters Prizma Çıkışı`
          : spreadDeg !== null
            ? `${mat.label} · Açısal Ayrışma: ${fmt(spreadDeg, 2)}°`
            : `${mat.label} · Tam Yansıma Sınırı Aşıldı`,
        0,
        2.55,
        { color: PALETTE.cyan }
      );
      lab.queueLabel('Perde', screenX, 2.75, { color: '#e2e8f0' });
      return;
    }

    const { ctx, colors } = lab;
    const light = lab.isDark ? '#a7f3d0' : '#047857';
    const reflected = lab.isDark ? '#fcd34d' : '#92400e';
    const benchY = -2.66;
    lab.setView(-0.2, 0, 15.8, '', 7.2);
    lab.setRayPulse(st.pulseT || 0);
    lab.drawStudioBay({ mode: 'optics' });
    const result = tracePrisms(st);
    lab.drawCircuitPanel(-7.57, 3.18, 7.10, -3.27);
    lab.drawLabBench(benchY, -7.01, 6.61, { thickness: 0.26, ticks: true, material: 'steel' });
    ctx.save();
    for (const endX of [-6.86, 6.46]) {
      const pe = lab.toScreen(endX, benchY);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pe.x - 5, pe.y - 11, 10, 11, [2, 2, 0, 0]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(pe.x, pe.y - 5.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    const referenceStart = lab.toScreen(-6, -0.25);
    const referenceEnd = lab.toScreen(6.65, -0.25);
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = lab.isDark ? '#789cae' : '#6e8091';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(referenceStart.x, referenceStart.y);
    ctx.lineTo(referenceEnd.x, referenceEnd.y);
    ctx.stroke();
    ctx.restore();

    for (const [index, prism] of result.prisms.entries()) {
      const vertices = prism.map(([x, y]) => lab.toScreen(x, y));
      const x = prism[2][0];
      const y = Math.min(...prism.map(point => point[1]));
      drawOpticalBenchMountB(lab, x, y + 0.03, benchY);
      lab.drawBlock(x, y - 0.08, 1.54, 0.16, { color: '#52667a' });
      ctx.save();
      const glass = ctx.createLinearGradient(vertices[0].x, vertices[2].y, vertices[1].x, vertices[0].y);
      glass.addColorStop(0, 'rgba(186,230,253,0.66)');
      glass.addColorStop(0.24, 'rgba(125,211,252,0.42)');
      glass.addColorStop(0.54, 'rgba(14,116,144,0.20)');
      glass.addColorStop(1, 'rgba(56,189,248,0.42)');
      ctx.beginPath();
      ctx.moveTo(vertices[0].x, vertices[0].y);
      for (const p of vertices.slice(1)) ctx.lineTo(p.x, p.y);
      ctx.closePath();
      ctx.fillStyle = glass;
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? '#67cbe8' : '#1b7893';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.58)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(vertices[0].x + 2, vertices[0].y);
      ctx.lineTo(vertices[2].x, vertices[2].y + (prism[2][1] > 0 ? 3 : -3));
      ctx.stroke();
      ctx.restore();
      lab.queueLabel(`Prizma ${index + 1}`, x, 1.93, { color: colors.text, plain: true, bold: true });
    }

    drawOpticalBenchMountB(lab, -6.58, -0.43, benchY);
    for (const [[a, b], [x, y]] of result.segments) {
      const endpoint = clipRaySeg(a, b, x, y, -6.68, 6.68, -2.51, 2.6);
      lab.drawLightRay(a, b, endpoint.x, endpoint.y, {
        color: light, chevron: Math.hypot(endpoint.x - a, endpoint.y - b) > 0.72
      });
    }
    for (const { point: [x, y], normal: [nx, ny], reflected: tir } of result.interfaces) {
      const p = lab.toScreen(x, y);
      const normalStart = lab.toScreen(x - nx * 0.36, y - ny * 0.36);
      const normalEnd = lab.toScreen(x + nx * 0.36, y + ny * 0.36);
      ctx.save();
      ctx.strokeStyle = tir ? reflected : colors.textMuted;
      ctx.lineWidth = 1.35;
      ctx.setLineDash([2.5, 3]);
      ctx.beginPath();
      ctx.moveTo(normalStart.x, normalStart.y);
      ctx.lineTo(normalEnd.x, normalEnd.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.8, 0, 2 * Math.PI);
      ctx.fillStyle = tir ? reflected : light;
      ctx.fill();
      ctx.restore();
    }
    lab.drawLaserHousing(-6, -0.25, deg2rad(st.angle), light, clamp(lab.scale * 0.039, 0.48, 1.25));
    lab.queueLabel(`Giriş ${fmt(st.angle, 0)}°`, -5.38, 2.65, { color: colors.text });
    lab.queueLabel(`Cam Kırılma İndisi: ${fmt(st.n, 2)}`, -0.19, 2.65, { color: colors.text });
    const status = result.exitAngle == null ? 'Çıkış ışını yok' : `Çıkış ${fmt(result.exitAngle, 1)}°`;
    lab.queueLabel(status, 5.13, 2.65, { color: colors.text, bold: true });
    if (result.reflections) {
      lab.queueLabel(`Tam yansıma ${result.reflections}`, 0.3, -2.85, { color: reflected, bold: true });
    }
  },
  setup3D(vp) {
    const THREE = vp.THREE;
    if (!THREE) return {};
    vp.setCamera([1.1, 6.8, 6.15], [0, 0.66, 0], 1.06);
    addBench(vp, 8.7, 4.9, 0);
    const root = vp.simRoot;
    const scale = 0.51, axis = 0.82;
    const steel = pbrMat(vp, 'steel'), iron = pbrMat(vp, 'darkSteel'), brass = pbrMat(vp, 'brass');
    const box = (size, color, x, y, z) => {
      const mesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(...size)), color);
      mesh.position.set(x, y, z);
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
      return mesh;
    };
    box([7.86, 0.15, 3.80], iron, 0, 0.095, 0);
    for (const z of [-1.75, 1.75]) box([7.70, 0.035, 0.11], steel, 0, 0.185, z);
    const prisms = [0, 1].map(() => {
      const foot = box([0.98, 0.085, 1.32], steel, 0, 0.207, 0);
      const glass = new THREE.Mesh(new THREE.BufferGeometry(), vp.track(new THREE.MeshPhysicalMaterial({
        color: 0x87d1e1, transparent: true, opacity: 0.51, roughness: 0.17, depthWrite: false
      })));
      glass.renderOrder = 3;
      const edges = new THREE.LineSegments(new THREE.BufferGeometry(), vp.track(new THREE.LineBasicMaterial({ color: 0xa4dcdf })));
      root.add(glass, edges);
      return { foot, glass, edges, key: '' };
    });
    const beamGeo = vp.track(new THREE.CylinderGeometry(0.015, 0.015, 1, 10));
    const beams = Array.from({ length: 40 }, () => {
      const mesh = new THREE.Mesh(beamGeo, vp.track(new THREE.MeshBasicMaterial({ color: 0xf6faff })));
      mesh.renderOrder = 5;
      root.add(mesh);
      return mesh;
    });
    const spotGeo = vp.track(new THREE.SphereGeometry(0.049, 12, 10));
    const spots = Array.from({ length: 12 }, () => {
      const mesh = new THREE.Mesh(spotGeo, vp.track(new THREE.MeshBasicMaterial({ color: 0xffffff })));
      root.add(mesh);
      return mesh;
    });
    const source = addOpticalLantern(vp, root, -3.15, axis, 0, 0xf8fafc).group;
    const sourceFoot = box([0.40, 0.09, 0.53], brass, 0, 0.22, 0);
    const sourceStand = box([0.09, 0.51, 0.10], iron, 0, 0.46, 0);
    const screenPlate = box([0.05, 0.78, 3.06], pbrMat(vp, 'ceramic'), 5.45 * scale, 0.80, 0);
    const screenBase = box([0.24, 0.18, 3.14], brass, 5.45 * scale, 0.29, 0);
    const display = addInstrumentDisplay(vp, root, [0.58, 1.95, -1.48], 3.10, 0.95);
    return { scale, axis, prisms, beams, spots, source, sourceFoot, sourceStand, screenPlate, screenBase,
      display, skipStudioPerimeter: true };
  },
  update3D(vp, ctx, st) {
    if (!ctx?.prisms) return;
    const THREE = vp.THREE;
    const { scale, axis } = ctx;
    const dispersion = st.activeScreen === 'dispersion';
    const spectrum = dispersion ? prismSpectrum(st) : null;
    const result = dispersion ? null : tracePrisms(st);
    const triangles = spectrum ? [
      [spectrum.P1Top, spectrum.P1BL, spectrum.P1BR],
      ...(Number(st.recombine) === 1 ? [[spectrum.P2Bot, spectrum.P2TL, spectrum.P2TR]] : [])
    ].map(triangle => triangle.map(({ x, y }) => [x, y])) : result.prisms;
    ctx.prisms.forEach((prism, index) => {
      const vertices = triangles[index];
      prism.glass.visible = prism.foot.visible = prism.edges.visible = Boolean(vertices);
      if (!vertices) return;
      const key = vertices.flat().join('/');
      if (key === prism.key) return;
      const shape = new THREE.Shape(vertices.map(([x, y]) => new THREE.Vector2(x * scale, y * scale)));
      prism.glass.geometry.dispose();
      prism.edges.geometry.dispose();
      prism.glass.geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.81, bevelEnabled: false });
      prism.glass.geometry.rotateX(-Math.PI / 2);
      prism.glass.geometry.translate(0, 0.235, 0);
      prism.edges.geometry = new THREE.EdgesGeometry(prism.glass.geometry);
      prism.foot.position.x = vertices[2][0] * scale;
      prism.key = key;
    });

    const x = spectrum?.srcX ?? -6, y = spectrum?.srcY ?? -0.25;
    const angle = spectrum?.inAngle ?? deg2rad(st.angle);
    ctx.source.rotation.y = angle;
    ctx.source.position.set(x * scale - 0.24 * Math.cos(angle), axis, -y * scale + 0.24 * Math.sin(angle));
    ctx.sourceFoot.position.x = ctx.sourceStand.position.x = ctx.source.position.x;
    ctx.sourceFoot.position.z = ctx.sourceStand.position.z = ctx.source.position.z;

    const segments = spectrum ? [
      [x, y, spectrum.hit1.x, spectrum.hit1.y, '#f6faff'],
      ...spectrum.rays.map(ray => [ray.x1, ray.y1, ray.x2, ray.y2, ray.style.color])
    ] : result.segments.map(([[x1, y1], [x2, y2]], index) => {
      const end = clipRaySeg(x1, y1, x2, y2, -6.68, 6.68, -2.51, 2.6);
      return [x1, y1, end.x, end.y, result.interfaces[index - 1]?.reflected ? '#ffc772' : '#79efd0'];
    });
    ctx.beams.forEach((beam, index) => {
      const ray = segments[index];
      beam.visible = Boolean(ray);
      if (!ray) return;
      const [x1, y1, x2, y2, color] = ray;
      beam.material.color.setStyle(color);
      orientCylinderSegment(THREE, beam, x1 * scale, axis, -y1 * scale, x2 * scale, axis, -y2 * scale, 1);
    });
    ctx.screenPlate.visible = ctx.screenBase.visible = dispersion;
    if (dispersion) ctx.screenPlate.position.x = ctx.screenBase.position.x = spectrum.screenX * scale;
    const markers = spectrum ? spectrum.screenHits.map(hit => [spectrum.screenX, hit.y, hit.color])
      : result.interfaces.map(({ point, reflected }) => [...point, reflected ? '#ffc772' : '#c3ffed']);
    ctx.spots.forEach((spot, index) => {
      const mark = markers[index];
      spot.visible = Boolean(mark);
      if (!mark) return;
      const [mx, my, color] = mark;
      spot.material.color.setStyle(color);
      spot.position.set(mx * scale - (dispersion ? 0.031 : 0), axis, -my * scale);
    });
    const readings = this.measure(st);
    ctx.display.paint([dispersion, ...readings.row].join('/'), g => {
      g.fillStyle = '#a0e1d7';
      g.font = '650 23px system-ui';
      g.fillText(dispersion ? readings.row[0] : 'PRİZMA DÜZENEĞİ', 23, 45);
      g.fillStyle = '#edfaf1';
      g.font = '650 36px system-ui';
      g.fillText(dispersion ? (readings.row.at(-1) === '—' ? 'Tam yansıma' : `Tayf açıklığı  ${readings.row.at(-1)}°`) :
        result.exitAngle === null ? 'Çıkış ışını yok' : `Çıkış  ${fmt(result.exitAngle, 1)}°`, 23, 96, 460);
      g.fillStyle = '#f5cc8f';
      g.font = '550 20px system-ui';
      g.fillText(dispersion ? `Perdedeki ışınlar  ${markers.length}` :
        `Girilen prizma  ${result.visited}   ·   Tam yansıma  ${result.reflections}`, 23, 137, 463);
    });
  },
  measure(st) {
    if ((st.activeScreen || 'prisms') === 'dispersion') {
      const theta1 = st.theta1 ?? 58;
      const apex = st.apex ?? 60;
      const redRes = dispersionRayDeviation(st.material, 656, theta1, apex);
      const yelRes = dispersionRayDeviation(st.material, 580, theta1, apex);
      const vioRes = dispersionRayDeviation(st.material, 405, theta1, apex);
      const spread = (!redRes.tir && !vioRes.tir) ? (vioRes.devDeg - redRes.devDeg) : NaN;
      const mat = DISPERSION_MATERIALS[st.material] || DISPERSION_MATERIALS.flint;
      const validDevs = [redRes.devDeg, yelRes.devDeg, vioRes.devDeg].filter((v) => v != null && Number.isFinite(v));
      const yMin = validDevs.length ? Math.max(0, Math.floor(Math.min(...validDevs) - 6)) : 0;
      const yMax = vioRes.devDeg != null ? Math.ceil(Math.max(...validDevs) + 6) : Math.max(90, ...validDevs.map((v) => Math.ceil(v + 6)));

      return {
        metrics: [
          { label: 'Kırmızı Sapma', value: redRes.devDeg != null ? fmt(redRes.devDeg, 2) : 'Tam Yansıma', unit: redRes.devDeg != null ? '°' : '' },
          { label: 'Mor Sapma', value: vioRes.devDeg != null ? fmt(vioRes.devDeg, 2) : 'Tam Yansıma', unit: vioRes.devDeg != null ? '°' : '' },
          { label: 'Açısal Ayrışma', value: Number.isFinite(spread) ? fmt(spread, 2) : '—', unit: Number.isFinite(spread) ? '°' : '' },
          { label: 'Malzeme', value: mat.label, unit: '' }
        ],
        headers: ['Malzeme', 'Gelme (°)', 'Tepe (°)', 'Kırmızı Sapma (°)', 'Mor Sapma (°)', 'Ayrışma (°)'],
        row: [
          mat.label,
          fmt(theta1, 0),
          fmt(apex, 0),
          redRes.devDeg != null ? fmt(redRes.devDeg, 2) : 'TY',
          vioRes.devDeg != null ? fmt(vioRes.devDeg, 2) : 'TY',
          Number.isFinite(spread) ? fmt(spread, 2) : '—'
        ],
        plot: {
          title: 'Sapma Açısı – Dalga Boyu',
          xLabel: 'Dalga Boyu (nm)',
          yLabel: 'Sapma Açısı (°)',
          xMin: 400,
          xMax: 700,
          yMin,
          yMax,
          color: PALETTE.violet,
          curveFn: (lam) => {
            const r = dispersionRayDeviation(st.material, lam, theta1, apex);
            return r.devDeg != null ? r.devDeg : NaN;
          },
          point: yelRes.devDeg != null ? { x: 580, y: yelRes.devDeg } : null
        }
      };
    }

    const result = tracePrisms(st);
    const exit = result.exitAngle == null ? '—' : fmt(result.exitAngle, 1);
    const critDeg = (nVal) => Math.asin(clamp(1 / Math.max(1.001, nVal), 0, 1)) * (180 / Math.PI);
    const nNow = Number(st.n ?? 1.5);
    return {
      metrics: [
        { label: 'Girilen prizma sayısı', value: result.visited, unit: 'adet' },
        { label: 'Tam yansıma sayısı', value: result.reflections, unit: 'adet' },
        { label: 'Son çıkış yönü', value: exit, unit: '°' }
      ],
      headers: ['Düzen', 'Giriş yönü (°)', 'n', 'Prizma sayısı', 'Tam yansıma', 'Çıkış yönü (°)'],
      row: [st.layout === 'single' ? 'Tek' : st.layout === 'aligned' ? 'Aynı yönlü' : 'Ters yönlü', st.angle, st.n, result.visited, result.reflections, exit],
      plot: {
        title: 'Tam Yansıma Sınır Açısı – Kırılma İndisi',
        xLabel: 'Kırılma İndisi n',
        yLabel: 'Sınır Açısı θ_s (°)',
        xMin: 1.1,
        xMax: 2.0,
        yMin: 25,
        yMax: 70,
        color: PALETTE.cyan,
        primaryLabel: 'Sınır açısı θ_s = arcsin(1/n)',
        secondaryLabel: '45° dik prizma yüzeyi',
        secondaryColor: PALETTE.amber,
        curveFn: critDeg,
        secondaryFn: () => 45,
        point: { x: clamp(nNow, 1.1, 2.0), y: critDeg(nNow) }
      }
    };
  }
};

export const GRADE11_EXTRA_B = [
  PRISM_SYSTEM_SIM,
  /* =========================================================================
   * FİZ.11.3.1 — Işık Şiddeti, Işık Akısı ve Aydınlanma Fotometresi
   * ========================================================================= */
  {
    code: 'FİZ.11.3.1',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    title: 'Işık Şiddeti, Işık Akısı ve Aydınlanma',
    skill: 'FBAB8 • Fotometrik Ters Kare Analizi',
    outcome: 'Noktasal ışık kaynağının toplam ışık akısı ve perde üzerindeki aydınlanma şiddeti arasındaki ilişkileri analiz eder.',
    context: 'Optik ray üzerinde hareket ettirilen fotometre perdesiyle mesafe ve yüzey açısına bağlı lüks (lx) ölçümü.',
    steps: [
      'Tahmin Et: Perdeyi noktasal ışık kaynağından iki kat uzağa götürürsen kaynağın toplam ışık akısı ve perdedeki aydınlanma nasıl değişir?',
      'Gözle: Işık şiddeti, perde uzaklığı ve yüzey eğim açısını değiştirerek toplam akı ile aydınlanma şiddeti okumalarını karşılaştır.',
      'Açıkla: Toplam ışık akısı sabit kalırken aydınlanma şiddetinin uzaklığın karesiyle ters ve eğim açısının kosinüsüyle doğru değişimini açıkla.'
    ],
    misconception: 'Işık kaynağından uzaklaştıkça toplam ışık akısının azaldığı sanılır. Oysa noktasal kaynağın tüm uzaya yaydığı toplam ışık akısı mesafeye bağlı olmadan sabittir; uzaklaştıkça yalnızca birim yüzeye düşen aydınlanma şiddeti azalır.',
    boundary: 'Noktasal izotropik ışık kaynağı ve soğurmasız hava ortamı kabul edilir.',
    legend: [
      { color: PALETTE.amber, label: 'Işık Kaynağı' },
      { color: PALETTE.emerald, label: 'Perde Normali' },
      { color: PALETTE.cyan, label: 'Fotometre Perdesi' }
    ],
    controls: [
      { id: 'I', label: 'Işık Şiddeti', min: 20, max: 400, step: 10, default: 160, unit: 'cd' },
      { id: 'd', label: 'Perde Uzaklığı', min: 0.6, max: 4.0, step: 0.1, default: 1.6, unit: 'm' },
      { id: 'alpha', label: 'Yüzey Eğim Açısı', min: 0, max: 75, step: 5, default: 0, unit: '°' }
    ],
    presets: [
      { label: 'Dik', values: { I: 160, d: 1.6, alpha: 0 } },
      { label: '2 Kat Uzaklık', values: { I: 160, d: 3.2, alpha: 0 } },
      { label: 'Eğik', values: { I: 160, d: 1.6, alpha: 60 } }
    ],
    probe: {
      question: 'Işık şiddeti 200 cd olan noktasal kaynağa 2 m uzaklıktaki dik bir perde üzerinde oluşan aydınlanma şiddeti kaç lüks (lx) olur?',
      options: ['25 lx', '50 lx', '100 lx', '200 lx'],
      correct: 1,
      explanation: 'Aydınlanma şiddeti ışık şiddetiyle doğru, uzaklığın karesiyle ters orantılıdır. 200 cd kaynak 2 m uzaklıkta dik olarak 50 lx aydınlanma oluşturur.'
    },
    init(st) {
      st.pulseT = 0;
    },
    update(st, dt) {
      st.pulseT = ((st.pulseT || 0) + dt * 0.65) % 1000;
    },
    render2D(lab, st) {
      lab.setView(0.1, 0.1, 11.5, '', 7.05);
      lab.setRayPulse(st.pulseT || 0);
      lab.drawStudioBay({ mode: 'optics' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const srcX = -3.88;
      const distanceScale = 1.85;
      const scrX = srcX + st.d * distanceScale;
      const rad = deg2rad(st.alpha);
      const E = (st.I / (st.d * st.d)) * Math.cos(rad);

      // Graduated optical bench rail & precision sliding carrier mounts
      lab.drawLabBench(-2.27, -5.4, 5.25, { thickness: 0.35, ticks: false });
      drawOpticalBenchMountB(lab, srcX, -0.58, -2.27, { stemW: 5, riderW: 24 });
      drawOpticalBenchMountB(lab, scrX, 0, -2.27, { stemW: 6, riderW: 28 });
      const scaleLeft = lab.toScreen(srcX, -2.00);
      const scaleRight = lab.toScreen(srcX + 4.2 * distanceScale, -2.00);
      ctx.save();
      ctx.strokeStyle = lab.isDark ? '#d5bc84' : '#64748b';
      ctx.beginPath();
      ctx.moveTo(scaleLeft.x, scaleLeft.y);
      ctx.lineTo(scaleRight.x, scaleRight.y);
      for (let i = 0; i <= 40; i++) {
        const p = lab.toScreen(srcX + i * distanceScale / 10, -2.00);
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x, p.y - (i % 10 === 0 ? 9 : 4));
        if (i % 10 === 0) {
          const pLbl = lab.toScreen(srcX + i * distanceScale / 10, -2.44);
          ctx.fillStyle = lab.isDark ? '#f4dfae' : '#1e293b';
          ctx.font = '650 10px system-ui';
          ctx.textAlign = 'center';
          ctx.fillText(`${i / 10} m`, pLbl.x, pLbl.y + 3);
        }
      }
      ctx.stroke();
      ctx.restore();

      // Optical bench axis
      const pAL = lab.toScreen(-5.0, 0);
      const pAR = lab.toScreen(5.0, 0);
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(pAL.x, pAL.y);
      ctx.lineTo(pAR.x, pAR.y);
      ctx.stroke();
      ctx.restore();

      // Tilted screen geometry centered at (scrX, 0)
      const halfH = 1.35;
      // Screen normal points toward (-cos α, sin α); screen tangent is (sin α, cos α)
      const tx = Math.sin(rad);
      const ty = Math.cos(rad);
      const topX = scrX + tx * halfH;
      const topY = ty * halfH;
      const botX = scrX - tx * halfH;
      const botY = -ty * halfH;

      // Subtle constant-flux spherical wavefront reference arcs (r = 1 m and r = 2 m)
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 1.2;
      for (const rM of [1, 2]) {
        const rPx = rM * distanceScale * lab.scale;
        const pC = lab.toScreen(srcX, 0);
        ctx.strokeStyle = lab.isDark ? 'rgba(251,191,36,0.22)' : 'rgba(180,83,9,0.22)';
        ctx.beginPath();
        ctx.arc(pC.x, pC.y, rPx, -Math.PI * 0.30, Math.PI * 0.30);
        ctx.stroke();
        ctx.fillStyle = lab.isDark ? 'rgba(253,224,71,0.65)' : 'rgba(146,64,14,0.72)';
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`r=${rM} m`, pC.x + rPx * Math.cos(0.46), pC.y - rPx * Math.sin(0.46) - 4);
      }
      ctx.restore();

      // Isotropic fixed-angle rays from source (total emitted flux Φ stays constant as d changes)
      let hitCount = 0;
      const totalRays = 13;
      for (let i = 0; i < totalRays; i++) {
        const deg = -48 + (i * 96) / (totalRays - 1);
        const a = deg2rad(deg);
        const dx = Math.cos(a);
        const dy = Math.sin(a);
        // Ray–segment intersection with tilted screen (bot -> top)
        const sDx = topX - botX;
        const sDy = topY - botY;
        const denom = dx * sDy - dy * sDx;
        let hitT = null;
        if (Math.abs(denom) > 1e-6) {
          const rx = botX - srcX;
          const ry = botY - 0;
          const tHit = (rx * sDy - ry * sDx) / denom;
          const uHit = (rx * dy - ry * dx) / denom;
          if (tHit > 0 && uHit >= 0 && uHit <= 1) hitT = tHit;
        }
        if (hitT !== null) {
          hitCount++;
          lab.drawLightRay(srcX, 0, srcX + dx * hitT, dy * hitT, {
            color: PALETTE.amber,
            chevron: i === Math.floor(totalRays / 2)
          });
        } else {
          const farT = Math.max(4.6, (scrX - srcX) + 1.2);
          ctx.save();
          ctx.globalAlpha = 0.24;
          lab.drawLightRay(srcX, 0, srcX + dx * farT, dy * farT, {
            color: PALETTE.amber,
            chevron: false
          });
          ctx.restore();
        }
      }
      lab.queueLabel(`Φ sabit · Perdeye düşen: ${hitCount}/${totalRays} ışın`, (srcX + Math.min(scrX, srcX + 5.2)) * 0.5, 2.55, { color: PALETTE.amber });

      // Photorealistic incandescent point light source at (srcX, 0)
      const bulbBright = clamp(st.I / 320, 0.2, 1.25);
      lab.drawIncandescentBulb(srcX, 0, 0.42, bulbBright, { label: 'Kaynak (I)' });

      // Analog Lux Meter Gauge (top-left, clear of rays and screen)
      const luxMax = E <= 40
        ? Math.max(25, Math.ceil(Math.max(1, E) / 10) * 10 * 1.25)
        : Math.ceil(E / 50) * 50 * 1.2;
      lab.drawAnalogGauge(-3.75, 1.95, 0.85, E, luxMax, 'Lüksmetre', 'lx', PALETTE.amber);

      // Volumetric irradiance wash + studio anodized photometer screen carriage
      ctx.save();
      const pSrc = lab.toScreen(srcX, 0);
      const pScr = lab.toScreen(scrX, 0);
      const pTop = lab.toScreen(topX, topY);
      const pBot = lab.toScreen(botX, botY);
      const bright = clamp(E / 150, 0.18, 1.0);

      // Soft warm illumination halo falling onto the photometer face
      const wash = ctx.createRadialGradient(pSrc.x, pSrc.y, 8, pScr.x, pScr.y, Math.max(80, Math.abs(pScr.x - pSrc.x) * 1.15));
      wash.addColorStop(0, `rgba(253, 224, 71, ${(bright * 0.22).toFixed(3)})`);
      wash.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = wash;
      ctx.beginPath();
      ctx.moveTo(pSrc.x, pSrc.y);
      ctx.lineTo(pTop.x, pTop.y);
      ctx.lineTo(pBot.x, pBot.y);
      ctx.closePath();
      ctx.fill();

      // Matte aluminum housing backing + illuminated diffuser screen strip
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y);
      ctx.lineTo(pBot.x, pBot.y);
      ctx.stroke();

      ctx.strokeStyle = `rgba(250, 204, 21, ${bright})`;
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y);
      ctx.lineTo(pBot.x, pBot.y);
      ctx.stroke();

      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // A calibrated detector sits at the rotation pivot, on the optical axis.
      const center = lab.toScreen(scrX, 0);
      ctx.fillStyle = '#183e4c';
      ctx.strokeStyle = '#a4ead9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(center.x, center.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Surface normal at screen center
      const nx = -Math.cos(rad) * 1.45;
      const ny = Math.sin(rad) * 1.45;
      const pScrC = lab.toScreen(scrX, 0);
      const pNormEnd = lab.toScreen(scrX + nx, ny);
      ctx.strokeStyle = PALETTE.emerald;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(pScrC.x, pScrC.y);
      ctx.lineTo(pNormEnd.x, pNormEnd.y);
      ctx.stroke();
      ctx.restore();

      if (st.alpha > 2) {
        lab.drawAngleArc(scrX, 0, 1.05, Math.PI - rad, Math.PI, 'α', PALETTE.emerald);
      }

      lab.queueLabel(`Fotometre  ${fmt(E, 2)} lx`, scrX, 2.24, { color: PALETTE.cyan });
      lab.queueLabel(`d = ${fmt(st.d, 2)} m`, (scrX + srcX) * 0.5, -2.92, { color: PALETTE.amber });

      lab.registerHandle('screen', scrX, 0, (wx) => {
        st.d = Number(clamp((wx - srcX) / distanceScale, 0.6, 4.0).toFixed(2));
        if (st.syncUI) st.syncUI();
      }, { radius: 16, color: PALETTE.cyan });
    },
    measure(st) {
      const phi = 4 * Math.PI * st.I;
      const rad = deg2rad(st.alpha);
      const E = (st.I / (st.d * st.d)) * Math.cos(rad);
      const eAtMin = (st.I / (0.6 * 0.6)) * Math.max(0.1, Math.cos(rad));
      return {
        metrics: [
          { label: 'Aydınlanma', value: fmt(E, 2), unit: 'lx' },
          { label: 'Işık Akısı', value: fmt(phi, 0), unit: 'lm' },
          { label: 'Uzaklık', value: fmt(st.d, 2), unit: 'm' },
          { label: 'Eğim Katsayısı', value: fmt(Math.cos(rad), 2), unit: '' }
        ],
        headers: ['I (cd)', 'Φ (lm)', 'd (m)', 'α (°)', 'E (lx)'],
        row: [fmt(st.I, 0), fmt(phi, 0), fmt(st.d, 2), fmt(st.alpha, 0), fmt(E, 2)],
        plot: {
          title: 'Aydınlanma – Uzaklık',
          xLabel: 'd (m)',
          yLabel: 'Aydınlanma (lx)',
          xMin: 0.6,
          xMax: 4.0,
          yMin: 0,
          yMax: eAtMin * 1.1,
          color: PALETTE.amber,
          curveFn: (dx) => (st.I / (dx * dx)) * Math.cos(rad),
          point: { x: st.d, y: E }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.3.3 — Küresel Aynaların Özellikleri: Odak, Merkez ve Özel Işınlar
   * ========================================================================= */
  {
    code: 'FİZ.11.3.3',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    title: 'Küresel Aynalarda Özel Işınlar',
    skill: 'FBAB9 • Geometrik Işın İzleme ve Optik Modelleme',
    outcome: 'Çukur ve tümsek aynalarda odak uzaklığı, merkez (M), tepe noktası (T) ve dört temel özel ışının yansıma kurallarını analiz eder.',
    context: 'Optik bankta çukur (yakınsak) ve tümsek (ıraksak) küresel aynaların özel ışın yansıma diyagramları.',
    steps: [
      'Tahmin Et: Asal eksene paralel gelen bir ışın çukur aynadan ve tümsek aynadan yansıdıktan sonra nasıl bir yol izler? Merkez noktası (M) ile odak (F) arasındaki uzaklık ilişkisi ne olabilir?',
      'Gözle: Çukur ve tümsek aynada paralel, odak, merkez ve tepe noktası özel ışınlarını sırayla seçerek yansıma açılarını ve uzantıların kesiştiği noktayı kaydet.',
      'Açıkla: Çukur aynanın ışığı gerçek odakta toplarken tümsek aynanın neden sanal odaktan geliyormuş gibi ıraksattığını yansıma yasasıyla açıkla.'
    ],
    misconception: 'Tümsek aynada ışınların gerçekten ayna arkasındaki odak noktasından geçtiği sanılır. Oysa ışınlar ayna ön yüzeyinden ıraksayarak yansır; yalnızca kesikli geri uzantıları sanal odakta kesişir.',
    boundary: 'Paraksiyel (küçük açıklık açılı) küresel ayna yaklaşımı geçerlidir; küresel sapma ihmal edilir.',
    legend: [
      { color: PALETTE.red, label: 'Paralel Işın' },
      { color: PALETTE.emerald, label: 'Odaktan Gelen' },
      { color: PALETTE.amber, label: 'Merkezden Gelen' },
      { color: PALETTE.violet, label: 'Tepe Noktası' }
    ],
    controls: [
      {
        id: 'viewMode',
        type: 'select',
        label: 'İnceleme Modu',
        default: 'single',
        options: [
          { value: 'single', label: 'Tek Ayna (Adım Adım)' },
          { value: 'compare', label: 'Çukur vs. Tümsek (Karşılaştır)' }
        ]
      },
      {
        id: 'mirrorType',
        visibleWhen: st => (st.viewMode || 'single') === 'single',
        type: 'select',
        label: 'Ayna Türü',
        default: 'concave',
        options: [
          { value: 'concave', label: 'Çukur Ayna' },
          { value: 'convex', label: 'Tümsek Ayna' }
        ]
      },
      { id: 'fMag', label: 'Odak Uzaklığı', min: 1.0, max: 2.6, step: 0.2, default: 1.8, unit: 'm' },
      {
        id: 'rayMode',
        type: 'select',
        label: 'Özel Işın',
        default: 'parallel',
        options: [
          { value: 'parallel', label: '1. Paralel Işın' },
          { value: 'focus', label: '2. Odak Işını' },
          { value: 'center', label: '3. Merkez Işını' },
          { value: 'vertex', label: '4. Tepe Noktası Işını' },
          { value: 'all', label: 'Tümü (4 Işın)' }
        ]
      }
    ],
    presets: [
      { label: 'Çukur · Paralel', values: { viewMode: 'single', mirrorType: 'concave', fMag: 1.8, rayMode: 'parallel' } },
      { label: 'Tümsek · Paralel', values: { viewMode: 'single', mirrorType: 'convex', fMag: 1.8, rayMode: 'parallel' } },
      { label: 'Çukur vs. Tümsek', values: { viewMode: 'compare', fMag: 1.8, rayMode: 'parallel' } },
      { label: 'Çukur · Odak', values: { viewMode: 'single', mirrorType: 'concave', fMag: 1.8, rayMode: 'focus' } },
      { label: 'Çukur · Merkez', values: { viewMode: 'single', mirrorType: 'concave', fMag: 1.8, rayMode: 'center' } }
    ],
    probe: {
      question: 'Eğrilik yarıçapı R = 40 cm olan bir çukur aynanın asal eksenine paralel gelen ışın, aynadan yansıdıktan sonra tepe noktasından kaç cm uzakta asal ekseni keser?',
      options: ['10 cm', '20 cm', '40 cm', '80 cm'],
      correct: 1,
      explanation: 'Küresel aynalarda odak uzaklığı eğrilik yarıçapının yarısıdır (20 cm). Paralel gelen ışın odaktan geçer.'
    },
    init(st) {
      st.pulseT = 0;
    },
    update(st, dt) {
      st.pulseT = ((st.pulseT || 0) + dt * 0.65) % 1000;
    },
    render2D(lab, st) {
      lab.setView(0, 0, 12.5);
      lab.setRayPulse(st.pulseT || 0);
      lab.drawStudioBay({ mode: 'optics' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const isConcave = st.mirrorType === 'concave';
      const f = st.fMag;
      const R = 2 * f;
      const focus = isConcave ? -f : f;
      const halfAperture = 1.6;
      const housingScale = clamp(lab.scale * 0.023, 0.44, 1);
      const activeRay = st.rayMode || 'parallel';
      const colors = { parallel: PALETTE.red, focus: PALETTE.emerald, center: PALETTE.amber, vertex: PALETTE.violet };

      // Side-by-side (top/bottom) TYMM Comparison Mode: Concave vs. Convex with identical |f| & active ray
      if ((st.viewMode || 'single') === 'compare') {
        const drawMirrorBand = (yOff, bandConcave, title) => {
          const bFocus = bandConcave ? -f : f;
          const bHalf = 1.05;
          const bFx = bandConcave ? -f : f;
          const bMx = bandConcave ? -R : R;
          const pL = lab.toScreen(-5.8, yOff);
          const pR = lab.toScreen(5.8, yOff);
          ctx.save();
          ctx.strokeStyle = c.axis;
          ctx.lineWidth = 1.3;
          ctx.setLineDash([6, 4]);
          ctx.beginPath(); ctx.moveTo(pL.x, pL.y); ctx.lineTo(pR.x, pR.y); ctx.stroke();
          ctx.restore();
          const pts = Array.from({ length: 25 }, (_, i) => {
            const dy = -bHalf + 2 * bHalf * i / 24;
            return lab.toScreen(sphericalMirrorSurface(bFocus, dy), yOff + dy);
          });
          ctx.save();
          ctx.lineCap = 'round';
          for (const [off, th, col] of [[5, 8.5, '#304652'], [2, 5, '#83a8b6'], [0, 2.2, '#e2faff']]) {
            ctx.beginPath();
            pts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x + off, pt.y) : ctx.lineTo(pt.x + off, pt.y));
            ctx.lineWidth = th; ctx.strokeStyle = col; ctx.stroke();
          }
          ctx.restore();
          for (const [px, lbl, col] of [[bFx, 'F', PALETTE.cyan], [bMx, 'M', PALETTE.amber], [0, 'T', PALETTE.emerald]]) {
            const sp = lab.toScreen(px, yOff);
            ctx.save();
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.arc(sp.x, sp.y, 4.2, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            lab.queueLabel(lbl, px, yOff - 0.30, { color: col, size: 10.5, bold: true });
          }
          const rayFilter = activeRay === 'all' ? 'parallel' : activeRay;
          for (const { id, start, hit, end, extension } of sphericalMirrorRays(bFocus)) {
            if (activeRay !== 'all' && id !== rayFilter) continue;
            const col = colors[id];
            const sc = 0.68;
            const sPt = [start[0], start[1] * sc];
            const hPt = [hit[0], hit[1] * sc];
            const ePt = [end[0], end[1] * sc];
            const sClip = clipRaySeg(...hPt, ...sPt, -5.6, 5.6, -1.15, 1.15);
            const eClip = clipRaySeg(...hPt, ...ePt, -5.6, 5.6, -1.15, 1.15);
            lab.drawLightRay(sClip.x, yOff + sClip.y, hPt[0], yOff + hPt[1], { color: col, chevron: true });
            lab.drawLightRay(hPt[0], yOff + hPt[1], eClip.x, yOff + eClip.y, { color: col, chevron: true });
            if (extension) lab.drawLightRay(hPt[0], yOff + hPt[1], extension[0], yOff + extension[1] * sc, { color: col, dashed: true });
          }
          lab.queueLabel(title, -4.3, yOff + 1.08, { color: bandConcave ? PALETTE.emerald : PALETTE.cyan, size: 11.5, bold: true });
        };
        const dL = lab.toScreen(-5.9, 0);
        const dR = lab.toScreen(5.9, 0);
        ctx.save();
        ctx.strokeStyle = lab.isDark ? 'rgba(148,163,184,0.28)' : 'rgba(71,85,105,0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(dL.x, dL.y); ctx.lineTo(dR.x, dR.y); ctx.stroke();
        ctx.restore();
        drawMirrorBand(1.42, true, 'Çukur Ayna (Yakınsak · Gerçek Odak)');
        drawMirrorBand(-1.42, false, 'Tümsek Ayna (Iraksak · Sanal Odak)');
        lab.queueLabel('Karşılaştırma: Her ikisinde de normal M’den geçer · Çukur toplar, tümsek dağıtır', 0, 2.75, {
          color: PALETTE.amber, center: true, size: 11.5, bold: true
        });
        return;
      }

      // Graduated optical bench rail + end-stop bumpers, leveling feet & mirror top/bottom gimbal clamps
      lab.drawLabBench(-2.6, -6.0, 6.0, { thickness: 0.34, ticks: true });
      {
        const pRL = lab.toScreen(-6.0, -2.6);
        const pRR = lab.toScreen(6.0, -2.6);
        const pRB = lab.toScreen(-6.0, -2.94);
        const rH = Math.max(8, pRB.y - pRL.y);
        ctx.save();
        for (const [ex, sgn] of [[pRL.x, -1], [pRR.x, 1]]) {
          const bx = sgn < 0 ? ex - 6 : ex - 4;
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.roundRect(bx, pRL.y - 5, 10, rH + 7, 2.5); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#eab308';
          ctx.beginPath(); ctx.arc(bx + 5, pRL.y + rH * 0.5, 2, 0, Math.PI * 2); ctx.fill();
        }
        for (const fx of [-4.4, 4.4]) {
          const pf = lab.toScreen(fx, -2.94);
          ctx.fillStyle = '#334155';
          ctx.fillRect(pf.x - 4.5, pf.y, 9, 8);
          ctx.fillStyle = '#0f172a';
          ctx.beginPath(); ctx.roundRect(pf.x - 13, pf.y + 8, 26, 5, [2.5, 2.5, 0, 0]); ctx.fill();
        }
        // Ayna tepe ve alt gimbal tutucu çeneleri
        const rimX = sphericalMirrorSurface(focus, halfAperture);
        const pMT = lab.toScreen(rimX, halfAperture);
        const pMB = lab.toScreen(rimX, -halfAperture);
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.roundRect(pMT.x - 8, pMT.y - 5, 16, 8, 2);
        ctx.roundRect(pMB.x - 9, pMB.y - 3, 18, 8, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#eab308';
        ctx.fillRect(pMT.x - 2.5, pMT.y - 8.5, 5, 3.8);
        ctx.restore();
      }

      // Optical axis & subtle curvature circle arc centered at M
      const pAL = lab.toScreen(-6.0, 0);
      const pAR = lab.toScreen(6.0, 0);
      const pM = lab.toScreen(isConcave ? -R : R, 0);
      ctx.save();
      ctx.strokeStyle = lab.isDark ? 'rgba(245, 158, 11, 0.14)' : 'rgba(180, 83, 9, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      if (isConcave) {
        ctx.arc(pM.x, pM.y, R * lab.scale, -0.52, 0.52);
      } else {
        ctx.arc(pM.x, pM.y, R * lab.scale, Math.PI - 0.52, Math.PI + 0.52);
      }
      ctx.stroke();

      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(pAL.x, pAL.y);
      ctx.lineTo(pAR.x, pAR.y);
      ctx.stroke();
      ctx.restore();

      // The surface and each reflection point use the same spherical cross-section.
      const mountX = sphericalMirrorSurface(focus, halfAperture);
      drawOpticalBenchMountB(lab, mountX, -halfAperture, -2.6, { stemW: 8, riderW: 30 });
      const points = Array.from({ length: 33 }, (_, i) => {
        const y = -halfAperture + 2 * halfAperture * i / 32;
        return lab.toScreen(sphericalMirrorSurface(focus, y), y);
      });
      ctx.save();
      ctx.lineCap = 'round';
      for (const [offset, thickness, color] of [[6, 10, '#304652'], [2, 6, '#83a8b6'], [0, 2.5, '#e2faff']]) {
        ctx.beginPath();
        for (const [i, pt] of points.entries()) {
          if (i === 0) ctx.moveTo(pt.x + offset, pt.y);
          else ctx.lineTo(pt.x + offset, pt.y);
        }
        ctx.lineWidth = thickness;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
      ctx.restore();

      // Key points: F, M, T + R = 2f dimension bracket below axis
      const fx = isConcave ? -f : f;
      const mx = isConcave ? -R : R;
      drawFocalDot(lab, fx, 'F', PALETTE.cyan);
      drawFocalDot(lab, mx, 'M', PALETTE.amber);
      drawFocalDot(lab, 0, 'T', PALETTE.emerald);

      // Subtle R = 2f bracket below bench line
      const brY = -1.95;
      const pB0 = lab.toScreen(0, brY);
      const pBM = lab.toScreen(mx, brY);
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(pB0.x, pB0.y - 4); ctx.lineTo(pB0.x, pB0.y + 4);
      ctx.moveTo(pB0.x, pB0.y); ctx.lineTo(pBM.x, pBM.y);
      ctx.moveTo(pBM.x, pBM.y - 4); ctx.lineTo(pBM.x, pBM.y + 4);
      ctx.stroke();
      ctx.restore();
      lab.queueLabel(`R = 2f = ${fmt(R, 1)} m`, mx * 0.5, brY - 0.30, { color: PALETTE.amber, size: 11 });

      for (const { id, start, hit, end, extension } of sphericalMirrorRays(focus)) {
        if (activeRay !== 'all' && activeRay !== id) continue;
        const color = colors[id];
        const startClipped = clipRaySeg(...hit, ...start, -5.8, 5.8, -2.55, 2.75);
        const endClipped = clipRaySeg(...hit, ...end, -5.8, 5.8, -2.55, 2.75);
        const aim = Math.atan2(hit[1] - startClipped.y, hit[0] - startClipped.x);
        if (activeRay !== 'all' && id !== 'center' && id !== 'vertex') {
          const pMHit = lab.toScreen(mx, 0);
          const pH = lab.toScreen(hit[0], hit[1]);
          ctx.save();
          ctx.strokeStyle = lab.isDark ? 'rgba(245, 158, 11, 0.55)' : 'rgba(180, 83, 9, 0.55)';
          ctx.lineWidth = 1.25;
          ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(pMHit.x, pMHit.y); ctx.lineTo(pH.x, pH.y); ctx.stroke();
          ctx.restore();
          lab.queueLabel('Normal (M)', (mx + hit[0]) * 0.5, hit[1] * 0.5 + 0.22, { color: PALETTE.amber, size: 10 });
        }
        lab.drawLightRay(startClipped.x, startClipped.y, ...hit, { color, chevron: true });
        lab.drawLightRay(...hit, endClipped.x, endClipped.y, { color, chevron: true });
        lab.drawLaserHousing(startClipped.x, startClipped.y, aim, color, housingScale);
        if (extension) lab.drawLightRay(...hit, ...extension, { color, dashed: true });
      }

      const stageNote = {
        parallel: isConcave ? '1. Paralel Işın · Çukur aynada odaktan geçer' : '1. Paralel Işın · Tümsek aynada uzantısı odaktan geçer',
        focus: '2. Odak Işını · Asal eksene paralel yansır',
        center: '3. Merkez Işını · Kendi üzerinden geri yansır',
        vertex: '4. Tepe Noktası Işını · Eşit açıyla simetrik yansır',
        all: 'Karşılaştırma Modu · 4 Özel Işın'
      }[activeRay];
      if (stageNote) {
        lab.queueLabel(stageNote, 0, 2.65, {
          color: colors[activeRay] || PALETTE.cyan,
          center: true,
          size: 12,
          bold: true
        });
      }

      // Direct drag handle on focal point F to adjust focal length f
      lab.registerHandle('focal_pt', fx, 0, (wx) => {
        st.fMag = Number(clamp(Math.abs(wx), 1.0, 2.6).toFixed(1));
        if (st.syncUI) st.syncUI();
      }, { radius: 15, color: PALETTE.cyan, hint: 'Odak (F)' });
    },
    measure(st) {
      const isConcave = st.mirrorType === 'concave';
      const fSigned = isConcave ? st.fMag : -st.fMag;
      const R = 2 * st.fMag;
      const rayInfo = {
        all: ['Tümü (4 Işın)', 'Tüm özel ışınlar'],
        parallel: ['1. Paralel', isConcave ? 'Gerçek odaktan geçer' : 'Sanal odaktan dağılır'],
        focus: ['2. Odak', 'Asal eksene paralel yansır'],
        center: ['3. Merkez', 'Kendi üzerinden geri yansır'],
        vertex: ['4. Tepe Noktası', 'Eşit açıyla simetrik yansır']
      }[st.rayMode || 'parallel'] || ['1. Paralel', isConcave ? 'Gerçek odaktan geçer' : 'Sanal odaktan dağılır'];
      return {
        metrics: [
          { label: 'Odak Uzaklığı', value: fmt(fSigned, 2), unit: 'm' },
          { label: 'Eğrilik Yarıçapı', value: fmt(R, 2), unit: 'm' },
          { label: 'Odak Türü', value: isConcave ? 'Gerçek Odak' : 'Sanal Odak', unit: '' },
          { label: 'Özel Işın', value: rayInfo[0], unit: '' },
          { label: 'Yansıma Davranışı', value: rayInfo[1], unit: '' }
        ],
        headers: ['Ayna', 'Özel Işın', 'f (m)', 'R (m)', 'Odak Türü', 'Davranış'],
        row: [isConcave ? 'Çukur' : 'Tümsek', rayInfo[0], fmt(fSigned, 2), fmt(R, 2), isConcave ? 'Gerçek' : 'Sanal', rayInfo[1]],
        plot: {
          title: 'Yarıçap – Odak Uzaklığı',
          xLabel: '|f| (m)',
          yLabel: 'Yarıçap (m)',
          xMin: 1.0,
          xMax: 2.8,
          yMin: 0,
          yMax: 6.0,
          color: PALETTE.cyan,
          curveFn: (fx) => 2 * fx,
          point: { x: st.fMag, y: R }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.3.6 — Saydam Ortamlarda Görünür Derinlik
   * ========================================================================= */
  {
    code: 'FİZ.11.3.6',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    title: 'Görünür Derinlik ve Kırılma',
    skill: 'FBAB8 • Kırılma ve Algı Analizi',
    outcome: 'Farklı saydam ortamlarda bir cismin gerçek ve görünür derinliklerini karşılaştırır.',
    context: 'Havuz tabanındaki madeni paranın veya su altındaki balığın olduğundan daha sığ görünmesi.',
    steps: [
      'Tahmin Et: Havadan su içindeki bir cisme baktığında cismi gerçek konumundan daha mı derinde, yoksa daha mı yakında görürsün?',
      'Gözle: Alt ortam, gerçek derinlik ve gözlemci ortamını değiştirerek kırılan ışın uzantılarının kesiştiği görünür derinliği ölç.',
      'Açıkla: Çok yoğundan az yoğuna (ve tersine) bakan gözlemci için görünür derinliğin neden farklılaştığını kırılma doğrultusuyla açıkla.'
    ],
    misconception: 'Su içindeki cismin ışığın yavaşlaması yüzünden daha derinde göründüğü sanılır. Oysa az yoğun ortama geçen ışın normalden uzaklaşarak kırılır ve uzantısı yüzeye daha yakın bir noktada kesişir.',
    boundary: 'Görünür derinlik düşeye yakın bakış için ölçülür. Kesikli çizgiler ışının geriye uzantısını gösterir. Ölçümler ilişkileri gözlemleyip yorumlamak için kullanılır.',
    legend: [
      { color: PALETTE.amber, label: 'Gerçek Cisim' },
      { color: PALETTE.violet, label: 'Görünür Konum' },
      { color: PALETTE.emerald, label: 'Kırılan Işınlar' }
    ],
    controls: [
      {
        id: 'medium',
        type: 'select',
        label: 'Alt Ortam',
        default: 'water',
        options: [
          { value: 'water', label: 'Su (n = 1.33)' },
          { value: 'glass', label: 'Cam (n = 1.50)' },
          { value: 'diamond', label: 'Elmas (n = 2.42)' }
        ]
      },
      { id: 'hReal', label: 'Gerçek Derinlik', min: 1.0, max: 3.6, step: 0.2, default: 2.6, unit: 'm' },
      { id: 'nObs', label: 'Gözlemci Ortamı', min: 1.0, max: 1.5, step: 0.05, default: 1.0, unit: '' }
    ],
    presets: [
      { label: 'Hava → Su', values: { medium: 'water', hReal: 2.6, nObs: 1.0 } },
      { label: 'Hava → Cam', values: { medium: 'glass', hReal: 2.6, nObs: 1.0 } },
      { label: 'Hava → Elmas', values: { medium: 'diamond', hReal: 2.6, nObs: 1.0 } }
    ],
    probe: {
      question: 'Aynı derinlikte duran iki madeni paradan biri suda, diğeri camdadır. Havadan bakıldığında hangi para yüzeye daha yakın görünür?',
      options: ['Camdaki', 'Sudaki', 'İkisi de eşit görünür', 'İkisi de görünmez'],
      correct: 0,
      explanation: 'Cam, suya kıyasla ışığı daha güçlü kırar. Aynı derinlikteki cam içindeki para daha sığ görünür.'
    },
    init(st) {
      st.pulseT = 0;
    },
    update(st, dt) {
      st.pulseT = ((st.pulseT || 0) + dt * 0.65) % 1000;
    },
    render2D(lab, st) {
      lab.setView(0, -0.74, 13.15, '', 8.0);
      lab.drawStudioBay({ mode: 'optics' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const med = DEPTH_MEDIA[st.medium] || DEPTH_MEDIA.water;
      const { apparent: hApp, surfaceOffset: xs, emergentSlope: outSlopeX } = apparentDepthState(st.hReal, st.nObs, med.n);

      // Lab bench base under transparent medium tank
      lab.drawLabBench(-4.4, -5.8, 5.8, { thickness: 0.32 });

      // Studio glass aquarium tank (y < 0) with multi-stop depth gradient & glass bevels
      const pTL = lab.toScreen(-5.8, 0);
      const pBR = lab.toScreen(5.8, -4.4);
      const datum = lab.toScreen(5.18, 0);
      const tankW = pBR.x - pTL.x;
      const tankH = pBR.y - pTL.y;
      ctx.save();
      const liqGrad = ctx.createLinearGradient(0, pTL.y, 0, pBR.y);
      liqGrad.addColorStop(0, med.fill);
      liqGrad.addColorStop(1, lab.isDark ? 'rgba(15, 23, 42, 0.55)' : 'rgba(14, 116, 144, 0.25)');
      ctx.fillStyle = liqGrad;
      ctx.fillRect(pTL.x, pTL.y, tankW, tankH);

      // Soft angled volumetric caustic light shafts clipped inside medium
      ctx.save();
      ctx.beginPath();
      ctx.rect(pTL.x, pTL.y, Math.max(0, tankW), Math.max(0, tankH));
      ctx.clip();
      const ph = st.pulseT || 0;
      for (let ci = 0; ci < 5; ci++) {
        const sway = Math.sin(ph * 1.1 + ci * 1.4) * 8;
        const cxTop = pTL.x + tankW * (0.18 + ci * 0.165) + sway;
        const shaftW = Math.max(10, tankW * 0.065);
        const cg = ctx.createLinearGradient(cxTop, pTL.y, cxTop + 24, pBR.y);
        cg.addColorStop(0, lab.isDark ? 'rgba(186, 230, 253, 0.11)' : 'rgba(255, 255, 255, 0.30)');
        cg.addColorStop(1, 'rgba(186, 230, 253, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(cxTop - shaftW * 0.45, pTL.y);
        ctx.lineTo(cxTop + shaftW * 0.45, pTL.y);
        ctx.lineTo(cxTop + shaftW * 0.95 + 22, pBR.y);
        ctx.lineTo(cxTop - shaftW * 0.2 + 22, pBR.y);
        ctx.closePath();
        ctx.fill();
      }
      // Fine rising micro-bubbles only in liquid water; subtle crystal sheen lines in solid optical media
      if (st.medium === 'water') {
        ctx.strokeStyle = lab.isDark ? 'rgba(224, 242, 254, 0.28)' : 'rgba(255, 255, 255, 0.52)';
        ctx.lineWidth = 0.9;
        for (let bi = 0; bi < 10; bi++) {
          const bx = pTL.x + tankW * (0.14 + ((bi * 37.3) % 76) / 100) + Math.sin(ph * 1.8 + bi) * 3;
          const byFrac = (1 - ((ph * 0.08 + bi * 0.13) % 1));
          const by = pTL.y + 8 + byFrac * Math.max(4, tankH - 16);
          ctx.beginPath();
          ctx.arc(bx, by, 1.4 + (bi % 3) * 0.7, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = lab.isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(255, 255, 255, 0.16)';
        ctx.beginPath();
        ctx.moveTo(pTL.x + tankW * 0.70, pTL.y);
        ctx.lineTo(pTL.x + tankW * 0.80, pTL.y);
        ctx.lineTo(pTL.x + tankW * 0.62, pBR.y);
        ctx.lineTo(pTL.x + tankW * 0.52, pBR.y);
        ctx.closePath();
        ctx.fill();
      }
      // Vertical borosilicate glass glare ribbons & caustic bottom ribbon
      const glareL = ctx.createLinearGradient(pTL.x, 0, pTL.x + 14, 0);
      glareL.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
      glareL.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glareL;
      ctx.fillRect(pTL.x + 2, pTL.y + 2, 12, Math.max(0, tankH - 4));
      const botGlow = ctx.createLinearGradient(0, pBR.y - 10, 0, pBR.y);
      botGlow.addColorStop(0, 'rgba(186, 230, 253, 0)');
      botGlow.addColorStop(1, lab.isDark ? 'rgba(186, 230, 253, 0.18)' : 'rgba(255, 255, 255, 0.38)');
      ctx.fillStyle = botGlow;
      ctx.fillRect(pTL.x + 2, pBR.y - 10, Math.max(0, tankW - 4), 8);
      ctx.restore();

      // Tank glass frame walls + floor bevel
      ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.45)' : 'rgba(71, 85, 105, 0.42)';
      ctx.lineWidth = 4;
      ctx.strokeRect(pTL.x, pTL.y, tankW, tankH);
      // Side-mounted scale with one-metre ticks and intermediate half-metre marks.
      const scaleX = lab.toScreen(-5.18, 0).x;
      ctx.fillStyle = lab.isDark ? '#19334a' : '#eff8fa';
      ctx.fillRect(scaleX - 10, pTL.y + 2, 26, tankH - 5);
      ctx.strokeStyle = c.textSecondary || c.text;
      ctx.lineWidth = 1.15;
      ctx.fillStyle = c.text;
      ctx.font = '600 10px system-ui';
      for (let half = 0; half <= 8; half++) {
        const y = lab.toScreen(0, -half / 2).y;
        ctx.beginPath();
        ctx.moveTo(scaleX - 8, y);
        ctx.lineTo(scaleX + (half % 2 ? -4 : 0), y);
        ctx.stroke();
        if (half % 2 === 0) ctx.fillText(String(half / 2), scaleX + 3, y + 4);
      }

      // Liquid meniscus & specular surface ripple highlight
      const surfGrad = ctx.createLinearGradient(pTL.x, pTL.y, pBR.x, pTL.y);
      surfGrad.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
      surfGrad.addColorStop(0.5, med.stroke);
      surfGrad.addColorStop(1, 'rgba(255, 255, 255, 0.05)');
      ctx.strokeStyle = surfGrad;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      const surfSteps = 44;
      const ripAmp = st.medium === 'water' ? 1.4 : 0;
      for (let si = 0; si <= surfSteps; si++) {
        const f = si / surfSteps;
        const sx = pTL.x + 2 + f * Math.max(0, tankW - 4);
        const sy = pTL.y + ripAmp * Math.sin(f * Math.PI * 7 + (st.pulseT || 0) * 2.4) * Math.sin(f * Math.PI);
        if (si === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      // Normal at x = 0
      const pNT = lab.toScreen(0, 2.8);
      const pNB = lab.toScreen(0, -4.0);
      ctx.strokeStyle = c.axis;
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(pNT.x, pNT.y);
      ctx.lineTo(pNB.x, pNB.y);
      ctx.stroke();
      ctx.restore();

      // Instrument scale is zeroed at the medium surface.
      ctx.save();
      ctx.strokeStyle = '#9dbfbe';
      ctx.fillStyle = lab.isDark ? '#d3ede8' : '#20424b';
      ctx.textAlign = 'right';
      ctx.font = '600 10px system-ui';
      ctx.beginPath();
      ctx.moveTo(datum.x, datum.y);
      ctx.lineTo(datum.x, pBR.y - 8);
      for (let tick = 0; tick <= 20; tick++) {
        const mark = lab.toScreen(5.18, -tick / 5);
        const major = tick % 5 === 0;
        ctx.moveTo(mark.x, mark.y);
        ctx.lineTo(mark.x - (major ? 10 : 5), mark.y);
        if (major) ctx.fillText(`${tick / 5} m`, mark.x - 13, mark.y + 3);
      }
      ctx.stroke();
      ctx.restore();

      // Two symmetric paraxial rays from real object (0, -hReal) to surface (±xs, 0)
      for (const sgn of [-1, 1]) {
        const sx = sgn * xs;
        lab.drawLightRay(0, -st.hReal, sx, 0, { color: PALETTE.red });
        // Refracted ray going up into observer medium
        const topY = 2.4;
        const topX = sx + sgn * outSlopeX * topY;
        lab.drawLightRay(sx, 0, topX, topY, { color: PALETTE.emerald });
        // Dashed backward extension to apparent image (0, -hApp)
        lab.drawLightRay(sx, 0, 0, -hApp, { color: PALETTE.violet, dashed: true });
      }

      const pReal = lab.toScreen(0, -st.hReal);
      ctx.save();
      const coinGlow = ctx.createRadialGradient(pReal.x, pReal.y, 2, pReal.x, pReal.y, 20);
      coinGlow.addColorStop(0, 'rgba(251, 191, 36, 0.42)');
      coinGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = coinGlow;
      ctx.beginPath();
      ctx.arc(pReal.x, pReal.y, 20, 0, Math.PI * 2);
      ctx.fill();
      // Restrained textbook observer eye symbol looking vertically downward
      const pEye = lab.toScreen(0, 2.40);
      const eyeW = 16;
      const eyeH = 6.2;
      ctx.beginPath();
      ctx.moveTo(pEye.x - eyeW, pEye.y);
      ctx.quadraticCurveTo(pEye.x, pEye.y - eyeH * 1.4, pEye.x + eyeW, pEye.y);
      ctx.quadraticCurveTo(pEye.x, pEye.y + eyeH * 1.4, pEye.x - eyeW, pEye.y);
      ctx.closePath();
      ctx.fillStyle = lab.isDark ? 'rgba(226, 232, 240, 0.14)' : 'rgba(255, 255, 255, 0.92)';
      ctx.fill();
      ctx.strokeStyle = lab.isDark ? '#cbd5e1' : '#1e293b';
      ctx.lineWidth = 1.45;
      ctx.stroke();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = lab.isDark ? 'rgba(45, 212, 191, 0.25)' : 'rgba(15, 107, 99, 0.16)';
      ctx.strokeStyle = lab.isDark ? '#2dd4bf' : '#0f6b63';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.arc(pEye.x, pEye.y + 1.4, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = lab.isDark ? '#f1f5f9' : '#0f1f23';
      ctx.beginPath();
      ctx.arc(pEye.x, pEye.y + 1.8, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = lab.isDark ? 'rgba(203, 213, 225, 0.45)' : 'rgba(30, 41, 59, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pEye.x - eyeW * 0.72, pEye.y - eyeH * 0.85);
      ctx.quadraticCurveTo(pEye.x, pEye.y - eyeH * 1.68, pEye.x + eyeW * 0.72, pEye.y - eyeH * 0.85);
      ctx.stroke();
      ctx.restore();
      const coinDrawn = drawSimSprite(ctx, 'gold_coin', pReal.x, pReal.y, 24, {
        maxH: 24,
        shadow: true,
        shadowBlur: 6,
        shadowOffsetY: 2
      });
      if (!coinDrawn) {
        lab.drawMechanicsBody(0, -st.hReal, 0, { color: PALETTE.amber, disk: true, minPx: 10 });
        ctx.save();
        ctx.strokeStyle = 'rgba(254, 243, 199, 0.72)';
        ctx.lineWidth = 1.1;
        ctx.setLineDash([2.2, 2]);
        ctx.beginPath();
        ctx.arc(pReal.x, pReal.y, 7.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      const pApp = lab.toScreen(0, -hApp);
      const sameDepth = Math.abs(hApp - st.hReal) < 0.01;
      const realColor = lab.isDark ? '#ffc177' : '#95500d';
      const imageColor = lab.isDark ? '#dcc4ff' : '#703cb5';
      lab.drawVector(3.68, 0, 0, -st.hReal, { color: realColor, width: 2.5 });
      if (!sameDepth) lab.drawVector(-3.6, 0, 0, -hApp, { color: imageColor, width: 2.5 });
      ctx.save();
      if (!sameDepth) {
        ctx.setLineDash([4, 3]);
        ctx.fillStyle = 'rgba(139, 92, 246, 0.28)';
        ctx.strokeStyle = PALETTE.violet;
        ctx.lineWidth = 2;
        const appHalo = ctx.createRadialGradient(pApp.x, pApp.y, 2, pApp.x, pApp.y, 17);
        appHalo.addColorStop(0, 'rgba(139, 92, 246, 0.34)');
        appHalo.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.fillStyle = appHalo;
        ctx.beginPath();
        ctx.arc(pApp.x, pApp.y, 17, 0, Math.PI * 2);
        ctx.fill();
        const ghostCoin = drawSimSprite(ctx, 'gold_coin', pApp.x, pApp.y, 22, { maxH: 22, alpha: 0.45 });
        ctx.fillStyle = ghostCoin ? 'rgba(139, 92, 246, 0.14)' : 'rgba(139, 92, 246, 0.28)';
        ctx.beginPath();
        ctx.arc(pApp.x, pApp.y, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      lab.queueLabel('Düşeye yakın bakış', 0, 2.96, { color: c.text, bold: true });
      lab.queueLabel(`Üst ortam (n = ${fmt(st.nObs, 2)})`, 2.9, 2.05, { color: c.textMuted });
      lab.queueLabel(`${med.name} (n = ${fmt(med.n, 2)})`, -3.6, 0.30, { color: c.text });
      lab.queueLabel(sameDepth ? 'Aynı derinlik' : `Gerçek ${fmt(st.hReal, 2)} m`, 3.68, -st.hReal, { color: realColor });
      if (!sameDepth) lab.queueLabel(`Görünür ${fmt(hApp, 2)} m`, lab.width < 520 ? -2.0 : -3.6, -hApp, { color: imageColor });

      lab.registerHandle(
        'real_depth',
        0,
        -st.hReal,
        (_wx, wy) => {
          st.hReal = clamp(Math.round((-wy) * 5) / 5, 1.0, 3.6);
          st.syncUI?.();
        },
        { radius: 18, color: PALETTE.amber, hint: 'Gerçek derinlik' }
      );
    },
    measure(st) {
      const med = DEPTH_MEDIA[st.medium] || DEPTH_MEDIA.water;
      const { apparent: hApp } = apparentDepthState(st.hReal, st.nObs, med.n);
      const shift = st.hReal - hApp;
      return {
        metrics: [
          { label: 'Görünür Derinlik', value: fmt(hApp, 2), unit: 'm' },
          { label: 'Gerçek Derinlik', value: fmt(st.hReal, 2), unit: 'm' },
          { label: 'Düşey Kayma', value: fmt(shift, 2), unit: 'm' },
          { label: 'Ortam İndisi', value: fmt(med.n, 2), unit: '' }
        ],
        headers: ['Ortam', 'n_ortam', 'n_göz', 'h_gerçek (m)', 'h_görünür (m)'],
        row: [med.name, fmt(med.n, 2), fmt(st.nObs, 2), fmt(st.hReal, 2), fmt(hApp, 2)],
        plot: {
          title: 'Görünür Derinlik Ölçümü',
          xLabel: 'Alt ortam indisi',
          yLabel: 'Görünür derinlik (m)',
          xMin: 1.0,
          xMax: 2.6,
          yMin: 0,
          yMax: st.hReal * Math.max(1.15, st.nObs * 1.1),
          color: PALETTE.violet,
          curveFn: (nVal) => apparentDepthState(st.hReal, st.nObs, Math.max(1.0, nVal)).apparent,
          point: { x: med.n, y: hApp }
        }
      };
    }
  },

  /* =========================================================================
   * FİZ.11.3.7 — Fiber Optik Kablo ve Tam Yansıma
   * ========================================================================= */
  {
    code: 'FİZ.11.3.7',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    supports3D: true,
    title: 'Fiber Optik Kablo ve Tam Yansıma',
    skill: 'FBAB8 • Sınır Açısı ve İletim Analizi',
    outcome: 'Fiberin yapısını, tam yansımanın gerçekleşme koşullarını ve ışığın bu yolla nasıl yönlendirildiğini araştırır.',
    context: 'Yüksek hızlı fiber optik internet kablolarında ve tıbbi endoskoplarda lazer sinyali iletimi.',
    steps: [
      'Tahmin Et: Fiber optik kabloda ışığın kavisler boyunca dışarı kaçmadan ilerlemesi için çekirdek ve kabuk indisleri nasıl sıralanmalıdır?',
      'Gözle: Çekirdek indisi, kabuk indisi ve giriş açısını değiştirerek ışının tam yansımayla iletildiği ve kabuğa sızdığı sınırları bul.',
      'Açıkla: Giriş kabul açısının ve çekirdek–kabuk indis farkının fiber optik veri iletimindeki rolünü açıkla.'
    ],
    sources: [
      { label: 'Corning · Optik fiberin bileşenleri ve çalışması', url: 'https://www.corning.com/optical-communications/worldwide/en/home/products/fiber/optical-fiber-basics/lesson-in-a-box.html' }
    ],
    misconception: 'İletim, çekirdek ile kabuk arasındaki sınırda uygun açıda gerçekleşen tam yansımayla sağlanır. Gerçek fiberde soğurulma ve saçılma da sinyali zayıflatabilir.',
    boundary: 'Basamak indisli, kayıpsız ve sonlu uzunlukta bir fiber modellenir. Sınırda kısmi yansıma ihmal edilir. Duvara ulaşmayan ışın doğrudan alıcıya çıkar.',
    legend: [
      { color: PALETTE.emerald, label: 'Tam Yansıma' },
      { color: PALETTE.red, label: 'Kaçak Işın' },
      { color: PALETTE.cyan, label: 'Çekirdek ve Kabuk' }
    ],
    controls: [
      { id: 'nCore', label: 'Çekirdek İndisi', min: 1.40, max: 1.80, step: 0.02, default: 1.56, unit: '' },
      { id: 'nClad', label: 'Kabuk İndisi', min: 1.10, max: 1.54, step: 0.02, default: 1.36, unit: '' },
      { id: 'alphaIn', label: 'Giriş Açısı', min: 5, max: 60, step: 1, default: 22, unit: '°' }
    ],
    presets: [
      { label: 'Tam Yansıma', values: { nCore: 1.56, nClad: 1.36, alphaIn: 22 } },
      { label: 'Sinyal Kaçağı', values: { nCore: 1.50, nClad: 1.44, alphaIn: 45 } },
      { label: 'Geniş Açıklık', values: { nCore: 1.76, nClad: 1.24, alphaIn: 40 } }
    ],
    probe: {
      question: 'Bir fiber optik kabloda lazer ışınının çekirdek içinde tam iç yansımayla ilerleyebilmesi için hangi koşul mutlaka sağlanmalıdır?',
      options: [
        'Çekirdek ve kılıfın kırılma indisleri eşit olmalıdır.',
        'Işın duvara dik gelmelidir.',
        'Çekirdeğin indisi daha küçük ve gelme açısı sınır açısının altında olmalıdır.',
        'Çekirdeğin indisi daha büyük ve gelme açısı sınır açısının üstünde olmalıdır.'
      ],
      correct: 3,
      explanation: 'Tam yansıma yalnızca ışın daha yoğun ortamdan daha az yoğun ortama geçerken ve gelme açısı sınır açısından büyük olduğunda gerçekleşir.'
    },
    init(st) {
      st.pulseT = 0;
    },
    update(st, dt) {
      st.pulseT = ((st.pulseT || 0) + dt * 0.65) % 1000;
    },
    render2D(lab, st) {
      lab.setView(-0.25, 0, 11.8, '', 5.1);
      lab.drawStudioBay({ mode: 'optics' });
      const ctx = lab.ctx;
      const xStart = -3.8;
      const xEnd = xStart + FIBER_LENGTH;
      const coreH = FIBER_CORE_RADIUS;
      const cladH = FIBER_CLAD_RADIUS;

      // Optical bench rail + fiber cradle mounts under fiber optic assembly
      lab.drawLabBench(-2.25, -5.6, 5.8, { thickness: 0.32, ticks: true });
      drawOpticalBenchMountB(lab, -1.8, -cladH, -2.25, { stemW: 6, riderW: 26 });
      drawOpticalBenchMountB(lab, 3.0, -cladH, -2.25, { stemW: 6, riderW: 26 });

      // Cylindrical borosilicate fiber optic core & protective anodized cladding
      const pCladTL = lab.toScreen(xStart, cladH);
      const pCladBR = lab.toScreen(xEnd, -cladH);
      const pCoreTL = lab.toScreen(xStart, coreH);
      const pCoreBR = lab.toScreen(xEnd, -coreH);
      const cladW = pCladBR.x - pCladTL.x;
      const cladPxH = pCladBR.y - pCladTL.y;
      const coreW = pCoreBR.x - pCoreTL.x;
      const corePxH = pCoreBR.y - pCoreTL.y;
      ctx.save();
      const cladGrad = ctx.createLinearGradient(0, pCladTL.y, 0, pCladBR.y);
      cladGrad.addColorStop(0, 'rgba(71, 85, 105, 0.44)');
      cladGrad.addColorStop(0.5, 'rgba(30, 41, 59, 0.24)');
      cladGrad.addColorStop(1, 'rgba(71, 85, 105, 0.46)');
      ctx.fillStyle = cladGrad;
      ctx.fillRect(pCladTL.x, pCladTL.y, cladW, cladPxH);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(pCladTL.x, pCladTL.y, cladW, cladPxH);

      const coreGrad = ctx.createLinearGradient(0, pCoreTL.y, 0, pCoreBR.y);
      coreGrad.addColorStop(0, 'rgba(34, 211, 238, 0.28)');
      coreGrad.addColorStop(0.28, 'rgba(165, 243, 252, 0.08)');
      coreGrad.addColorStop(0.72, 'rgba(6, 182, 212, 0.14)');
      coreGrad.addColorStop(1, 'rgba(34, 211, 238, 0.26)');
      ctx.fillStyle = coreGrad;
      ctx.fillRect(pCoreTL.x, pCoreTL.y, coreW, corePxH);
      ctx.strokeStyle = PALETTE.cyan;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(pCoreTL.x, pCoreTL.y, coreW, corePxH);

      for(const d of [-1,1]){
        for(let j=0;j<7;j++)studioArt.metal(ctx,(d<0?pCladTL.x:pCladBR.x)+d*(j*3-18),pCladTL.y-4,3,cladPxH+8,j===2);
      }
      for(const x of [pCladTL.x,pCladBR.x-15]){
        studioArt.knurl(ctx,x,pCladTL.y-7,15,cladPxH*.18+7,true);
        for(const y of [pCladTL.y+4,pCladBR.y-4])studioArt.collar(ctx,x+7,y,4,5);
        studioArt.knurl(ctx,x,pCladBR.y-cladPxH*.18,15,cladPxH*.18+7,true);
      }
      // Etched witness marks let the viewer compare contact points along the cable.
      ctx.strokeStyle = '#719491';
      ctx.lineWidth = 1.3;
      for (let i = 0; i <= FIBER_LENGTH; i++) {
        const top = lab.toScreen(xStart + i, cladH);
        const bottom = lab.toScreen(xStart + i, -cladH);
        for (const [point, dir] of [[top, 1], [bottom, -1]]) {
          ctx.beginPath();
          ctx.moveTo(point.x, point.y);
          ctx.lineTo(point.x, point.y + dir * 7);
          ctx.stroke();
        }
      }

      // Translucent emerald Acceptance Cone (±α_max = ±arcsin(NA)) at fiber entrance
      const na = st.nCore > st.nClad ? Math.sqrt(st.nCore * st.nCore - st.nClad * st.nClad) : 0;
      const alphaMaxRad = Math.asin(Math.min(1, na));
      if (alphaMaxRad > 0.04) {
        const pEnt = lab.toScreen(xStart, 0);
        const coneLen = 1.85 * lab.scale;
        const cGrad = ctx.createRadialGradient(pEnt.x, pEnt.y, 6, pEnt.x, pEnt.y, coneLen);
        cGrad.addColorStop(0, 'rgba(16, 185, 129, 0.24)');
        cGrad.addColorStop(1, 'rgba(16, 185, 129, 0.02)');
        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.moveTo(pEnt.x, pEnt.y);
        ctx.arc(pEnt.x, pEnt.y, coneLen, Math.PI - alphaMaxRad, Math.PI + alphaMaxRad);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Machined SMA entry coupler collar at left facet + optical photodetector receiver at right facet
      const collarGrad = ctx.createLinearGradient(pCladTL.x - 10, pCladTL.y, pCladTL.x + 8, pCladBR.y);
      collarGrad.addColorStop(0, '#475569');
      collarGrad.addColorStop(0.5, '#1e293b');
      collarGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = collarGrad;
      ctx.fillRect(pCladTL.x - 8, pCladTL.y - 4, 12, cladPxH + 8);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(pCladTL.x - 8, pCladTL.y - 4, 12, cladPxH + 8);

      // Right-end optical receiver module with glowing signal LED
      const rxDrawn = drawSimSprite(ctx, 'optical_receiver', pCladBR.x + 16, (pCladTL.y + pCladBR.y) * 0.5, 42, {
        maxH: cladPxH + 16,
        shadow: true,
        shadowBlur: 8,
        shadowOffsetY: 3
      });
      if (!rxDrawn) {
        ctx.fillStyle = collarGrad;
        ctx.beginPath();
        ctx.roundRect(pCladBR.x - 2, pCladTL.y - 4, 24, cladPxH + 8, [0, 5, 5, 0]);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Entry refraction from air (n=1) into core (n1) at (xStart, 0)
      const { entry: radIn, slope, wall: wallSnell, reachesEnd, status } = fiberOptics(st);
      const rayColor = reachesEnd ? PALETTE.emerald : PALETTE.red;

      // Receiver signal LED indicator
      const pLed = lab.toScreen(xEnd + 0.16, 0);
      ctx.save();
      ctx.fillStyle = rayColor;
      ctx.beginPath();
      ctx.arc(pLed.x, pLed.y, 5, 0, Math.PI * 2);
      ctx.fill();
      if (reachesEnd) {
        const lGlow = ctx.createRadialGradient(pLed.x, pLed.y, 2, pLed.x, pLed.y, 16);
        lGlow.addColorStop(0, 'rgba(16, 185, 129, 0.72)');
        lGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = lGlow;
        ctx.beginPath();
        ctx.arc(pLed.x, pLed.y, 16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Incoming ray in air + anodized laser diode emitter housing
      const incLen = 1.85;
      const laserX = xStart - incLen * Math.cos(radIn);
      const laserY = -incLen * Math.sin(radIn);
      lab.drawLightRay(laserX, laserY, xStart, 0, { color: PALETTE.amber });
      const pLaser = lab.toScreen(laserX, laserY);
      const pEntry = lab.toScreen(xStart, 0);
      const beamAngle = Math.atan2(pEntry.y - pLaser.y, pEntry.x - pLaser.x);
      const laserDrawn = drawSimSprite(
        ctx,
        'laser_emitter',
        pLaser.x - Math.cos(beamAngle) * 18,
        pLaser.y - Math.sin(beamAngle) * 18,
        74,
        { maxH: 30, angle: beamAngle, shadow: true, shadowBlur: 8, shadowOffsetY: 3 }
      );
      if (!laserDrawn) {
        lab.drawLaserHousing(laserX, laserY, radIn, PALETTE.amber);
      }

      // Interactive drag handle on laser housing to sweep entry angle alphaIn
      lab.registerHandle('fiber_laser', laserX, laserY, (wx, wy) => {
        const ang = rad2deg(Math.atan2(-wy, Math.max(0.2, xStart - wx)));
        st.alphaIn = Math.round(clamp(ang, 5, 60));
        if (st.syncUI) st.syncUI();
      }, { radius: 18, color: PALETTE.amber, hint: 'Giriş Açısı (α)' });

      const trace = traceFiber(slope, wallSnell);
      const rayPts = [[laserX, laserY], ...trace.points.map(([x, y]) => [xStart + x, y])];
      for (let index = 1; index < rayPts.length - 1; index++) {
        lab.drawLightRay(...rayPts[index], ...rayPts[index + 1], { color: rayColor });
      }
      if (trace.contacts > 0) {
        const [contactX, contactY] = rayPts[2];
        const top = lab.toScreen(contactX, contactY + 0.37);
        const bottom = lab.toScreen(contactX, contactY - 0.34);
        ctx.save();
        ctx.strokeStyle = lab.colors.axis;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(top.x, top.y);
        ctx.lineTo(bottom.x, bottom.y);
        ctx.stroke();
        ctx.restore();
        if (!reachesEnd) {
          const [lastX, lastY] = rayPts.at(-1);
          lab.queueLabel('Kabuğa sızıntı', lastX, lastY + 0.30, { color: PALETTE.red });
        }
      }

      // Animated luminous optical data pulses flowing along the TIR ray path
      if (rayPts.length >= 2) {
        let totalLen = 0;
        const segLens = [];
        for (let i = 0; i < rayPts.length - 1; i++) {
          const l = Math.hypot(rayPts[i + 1][0] - rayPts[i][0], rayPts[i + 1][1] - rayPts[i][1]);
          segLens.push(l);
          totalLen += l;
        }
        if (totalLen > 1e-4) {
          ctx.save();
          for (let p = 0; p < 5; p++) {
            let d = (((Number(st.pulseT || 0) + p / 5) % 1) + 1) % 1 * totalLen;
            for (let i = 0; i < segLens.length; i++) {
              if (d <= segLens[i] || i === segLens.length - 1) {
                const frac = segLens[i] > 1e-6 ? clamp(d / segLens[i], 0, 1) : 0;
                const px = rayPts[i][0] + (rayPts[i + 1][0] - rayPts[i][0]) * frac;
                const py = rayPts[i][1] + (rayPts[i + 1][1] - rayPts[i][1]) * frac;
                const sp = lab.toScreen(px, py);
                ctx.fillStyle = '#ffffff';
                ctx.globalAlpha = 0.92;
                ctx.beginPath();
                ctx.arc(sp.x, sp.y, 4.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = rayColor;
                ctx.globalAlpha = 0.38;
                ctx.beginPath();
                ctx.arc(sp.x, sp.y, 9.5, 0, Math.PI * 2);
                ctx.fill();
                break;
              }
              d -= segLens[i];
            }
          }
          ctx.restore();
        }
      }

      lab.queueLabel(`Çekirdek (n₁ = ${fmt(st.nCore, 2)})`, 0.7, 0.25, { color: PALETTE.cyan });
      lab.queueLabel(`Kabuk (n₂ = ${fmt(st.nClad, 2)})`, 0.7, -cladH - 0.35, { color: PALETTE.slate });
      lab.queueLabel(status, 0.7, cladH + 0.52, { color: rayColor });
      if (st.nCore <= st.nClad) {
        lab.queueLabel('Uyarı: Tam yansıma için n₁ > n₂ olmalıdır', 0.7, cladH + 0.96, { color: PALETTE.red, bold: true });
      }
    },
    measure(st) {
      const { incidence, wall, reachesWall, status } = fiberOptics(st);
      const critDeg = wall.criticalDeg;
      const valid = critDeg !== null;
      const na = valid ? Math.sqrt(st.nCore * st.nCore - st.nClad * st.nClad) : 0;
      return {
        metrics: [
          { label: 'Sınır Açısı', value: valid ? fmt(critDeg, 1) : 'Yok (n₁ ≤ n₂)', unit: valid ? '°' : '' },
          { label: 'Duvar Açısı', value: reachesWall ? fmt(incidence, 1) : 'Temas yok', unit: reachesWall ? '°' : '' },
          { label: 'Sayısal Açıklık', value: valid ? fmt(na, 2) : '—', unit: '' },
          { label: 'İletim', value: status, unit: '' },
          { label: 'Tam Yansıma Koşulu', value: !reachesWall ? 'Sınırla temas yok' :
            !valid ? 'n₁ > n₂ olmalı' : wall.isTIR ? 'Sağlandı' : 'Duvar açısı sınırı aşmadı', unit: '' }
        ],
        headers: ['n₁', 'n₂', 'α_giriş (°)', 'θ_duvar (°)', 'θₛ (°)', 'İletim'],
        row: [fmt(st.nCore, 2), fmt(st.nClad, 2), fmt(st.alphaIn, 0), reachesWall ? fmt(incidence, 1) : '—', valid ? fmt(critDeg, 1) : '—', status],
        plot: {
          title: 'Sınır Açısı – Çekirdek İndisi',
          xLabel: 'n₁',
          yLabel: 'Sınır açısı (°)',
          xMin: 1.40,
          xMax: 1.80,
          yMin: 35,
          yMax: 90,
          color: PALETTE.emerald,
          curveFn: (nx) => nx > st.nClad ? rad2deg(Math.asin(st.nClad / nx)) : NaN,
          point: valid ? { x: st.nCore, y: critDeg } : null
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([3.55, 3.2, 7.1], [0, 1.12, 0], 1.14);
      const root = vp.simRoot;
      const axis = 1.32;
      addBench(vp, 9.06, 2.64, 0);
      const sceneScale = 6.4 / FIBER_LENGTH;
      const cladRadius = FIBER_CLAD_RADIUS * sceneScale;
      const steel = pbrMat(vp, 'darkSteel');
      const copper = pbrMat(vp, 'brass');
      const tube = (rho, material, start = 0, angle = Math.PI * 2) => {
        const mesh = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(rho, rho, 6.4, 48, 1, true, start, angle)), material);
        mesh.rotation.z = Math.PI / 2;
        mesh.position.y = axis;
        root.add(mesh);
      };
      tube(FIBER_CORE_RADIUS * sceneScale, vp.track(new THREE.MeshStandardMaterial({ color: 0x39b8d4, transparent: true,
        opacity: 0.15, roughness: 0.18, depthWrite: false, side: THREE.DoubleSide })));
      tube(cladRadius, vp.track(new THREE.MeshStandardMaterial({ color: 0x718dbe, transparent: true,
        opacity: 0.21, roughness: 0.2, depthWrite: false, side: THREE.DoubleSide })), Math.PI / 3, Math.PI * 1.27);
      const ribGeo = vp.track(new THREE.TorusGeometry(cladRadius + 0.010, 0.029, 8, 40, Math.PI * 1.30));
      for (const x of [-2.13, 0, 2.13]) {
        const rib = new THREE.Mesh(ribGeo, steel);
        rib.position.set(x, axis, 0);
        rib.rotation.y = Math.PI / 2;
        rib.rotation.z = -0.40;
        root.add(rib);
      }
      for (const x of [-2.72, 2.72]) {
        const rider = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.34, 0.13, 1.53)), steel);
        rider.position.set(x, 0.067, 0);
        const foot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.21, 0.46, 0.76)), steel);
        foot.position.set(x, 0.34, 0);
        const clampRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(cladRadius + 0.035, 0.044, 12, 40)), copper);
        clampRing.position.set(x, axis, 0);
        clampRing.rotation.y = Math.PI / 2;
        root.add(rider, foot, clampRing);
      }
      const rail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(8.6, 0.055, 0.48)), steel);
      rail.position.set(0, 0.0275, 0);
      const receiverMaterial = vp.track(new THREE.MeshStandardMaterial({
        color: 0x0f5b57, roughness: 0.35, emissive: 0x33ddae, emissiveIntensity: 0
      }));
      const receiver = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.67, 0.67, 0.12, 40)), receiverMaterial);
      receiver.rotation.z = Math.PI / 2;
      receiver.position.set(3.26, axis, 0);
      addOpticalPost(vp, root, 3.39, 0.055, 0, axis - 0.65);
      const source = addOpticalLantern(vp, root, -4.0, axis - 0.21, 0, 0xcff9ff).group;
      const sourceStand = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.10, 1, 0.12)), steel);
      const sourcePlate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.48, 0.09, 0.62)), steel);
      root.add(rail, receiver, sourceStand, sourcePlate);
      const beamGeo = vp.track(new THREE.CylinderGeometry(0.015, 0.015, 1, 9));
      const incoming = new THREE.Mesh(beamGeo, vp.track(new THREE.MeshBasicMaterial({ color: 0xb7f2fc })));
      const material = vp.track(new THREE.MeshBasicMaterial({ color: 0x20dbab }));
      const beams = Array.from({ length: 10 }, () => new THREE.Mesh(beamGeo, material));
      const pulseGeo = vp.track(new THREE.SphereGeometry(0.044, 12, 10));
      const pulses = Array.from({ length: 4 }, () => new THREE.Mesh(pulseGeo, vp.track(new THREE.MeshBasicMaterial({ color: 0xeafeff }))));
      root.add(incoming, ...beams, ...pulses);
      const contact = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.065, 12, 10)),
        vp.track(new THREE.MeshBasicMaterial({ color: 0xffc787 })));
      root.add(contact);
      const readout = addInstrumentDisplay(vp, root, [0.56, 2.60, 0.03], 3.17, 1.08);
      const _simPtLight = new THREE.PointLight(0x93c5fd, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      vp.simRoot.add(_simPtLight);
      return { axis, sceneScale, contact, receiverMaterial, source, sourceStand, sourcePlate, material, incoming, beams, pulses, readout, skipStudioPerimeter: true };
    },
    update3D(vp, ctx, st) {
      if (!ctx?.beams) return;
      const { slope, wall, reachesEnd, entry, status } = fiberOptics(st);
      const { axis, sceneScale } = ctx;
      ctx.material.color.setHex(reachesEnd ? 0x0fcc9c : 0xff594b);
      ctx.receiverMaterial.emissiveIntensity = reachesEnd ? 0.50 : 0;
      const inputX = -3.2 - 0.79 * Math.cos(entry);
      const inputY = axis - 0.79 * Math.sin(entry);
      ctx.source.rotation.z = entry;
      ctx.source.position.set(inputX - 0.25 * Math.cos(entry), inputY - 0.25 * Math.sin(entry), 0);
      ctx.sourceStand.scale.y = Math.max(0.05, ctx.source.position.y - 0.09);
      ctx.sourceStand.position.set(ctx.source.position.x, (ctx.source.position.y + 0.09) / 2, 0);
      ctx.sourcePlate.position.set(ctx.source.position.x, 0.084, 0);
      orientCylinderSegment(vp.THREE, ctx.incoming, inputX, inputY, 0, -3.2, axis, 0);
      const trace = traceFiber(slope, wall);
      const points = trace.points.map(([x, y]) => [-3.2 + x * sceneScale, axis + y * sceneScale]);
      ctx.contact.visible = trace.contacts > 0;
      if (ctx.contact.visible) ctx.contact.position.set(...points[1], 0);
      let pathLength = 0;
      const spans = [];
      ctx.beams.forEach((beam, i) => {
        const b = points[i + 1];
        beam.visible = Boolean(b);
        if (!b) return;
        const a = points[i];
        orientCylinderSegment(vp.THREE, beam, ...a, 0, ...b, 0);
        const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
        spans.push({ a, b, start: pathLength, length });
        pathLength += length;
      });
      ctx.pulses.forEach((pulse, i) => {
        const progress = ((st.pulseT || 0) + i / ctx.pulses.length) % 1 * pathLength;
        const segment = spans.find(span => progress < span.start + span.length);
        pulse.visible = Boolean(segment);
        if (!segment) return;
        const { a, b, start, length } = segment;
        const f = (progress - start) / length;
        pulse.position.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 0.023);
      });
      const noTir = st.nCore <= st.nClad;
      ctx.readout.paint(`${status}|${st.alphaIn}|${st.nCore}|${st.nClad}`, g => {
        g.font = '700 28px system-ui';
        g.fillStyle = noTir ? '#fca5a5' : reachesEnd ? '#a9f3d9' : '#ffb4a7';
        drawRichCtxText(g, noTir ? 'Tam yansıma yok · n₁ ≤ n₂' : status, 20, 58);
        g.font = '640 24px system-ui';
        g.fillStyle = '#d3ebf5';
        g.fillText(`Giriş  ${st.alphaIn}°  ·  ${reachesEnd ? 'Alıcı etkin' : 'Alıcıda sinyal yok'}`, 20, 95, 473);
        g.fillText(`Çekirdek sınırına temas  ${trace.contacts}`, 20, 135, 473);
      });
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  },

  /* =========================================================================
   * FİZ.11.3.10 — Merceklerde Görüntü Oluşumu ve Büyüteç
   * ========================================================================= */
  {
    code: 'FİZ.11.3.10',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    title: 'Merceklerde Görüntü ve Büyüteç',
    skill: 'FBAB9 • Merceklerde Geometrik Optik Modelleme',
    outcome: 'Yakınsak (ince kenarlı) ve ıraksak (kalın kenarlı) merceklerde gerçek ters ve sanal düz (büyüteç) görüntü oluşumunu 3 asal ışınla analiz eder.',
    context: 'Büyüteç (dₒ < f), projeksiyon cihazı (f < dₒ < 2f) ve miyop gözlüğü (kalın kenarlı mercek) görüntü oluşumu.',
    steps: [
      'Tahmin Et: İnce kenarlı mercek her konumda düz ve büyütülmüş görüntü mü oluşturur, yoksa cisim odağın içine (dₒ < f) ve dışına (dₒ > f) alındığında görüntü özellikleri değişir mi?',
      'Gözle: İnce kenarlı ve kalın kenarlı mercekte cisim uzaklığını odak içi ve odak dışı bölgelerde gezdirerek görüntünün yerini, yönünü ve boyunu kaydet.',
      'Açıkla: Büyüteç etkisinin yalnızca dₒ < f bölgesinde oluşmasını ve kalın kenarlı merceğin her konumda neden sanal, düz ve küçük görüntü verdiğini ışın çizimleriyle açıkla.'
    ],
    misconception: 'İnce kenarlı merceğin her zaman büyütülmüş ve düz görüntü oluşturduğu sanılır. Oysa düz ve büyütülmüş büyüteç görüntüsü yalnızca cisim odak uzaklığı içindeyken (dₒ < f) oluşur.',
    boundary: 'İnce mercek yaklaşımı geçerlidir; mercek kalınlığı ihmal edilir ve asal eksene yakın ışınlar tek odakta toplanır.',
    legend: [
      { color: PALETTE.amber, label: 'Cisim' },
      { color: PALETTE.emerald, label: 'Gerçek Görüntü' },
      { color: PALETTE.violet, label: 'Sanal Görüntü' }
    ],
    controls: [
      {
        id: 'lensType',
        type: 'select',
        label: 'Mercek Türü',
        default: 'convex',
        options: [
          { value: 'convex', label: 'İnce Kenarlı' },
          { value: 'concave', label: 'Kalın Kenarlı' }
        ]
      },
      {
        id: 'rayStep',
        type: 'select',
        label: 'Işın Adımı',
        default: 'ray1',
        options: [
          { value: 'ray1', label: '1. Işın (Paralel → F)' },
          { value: 'ray2', label: '2. Işın (Optik Merkez O)' },
          { value: 'two', label: '2 Temel Işın (Kesişim)' },
          { value: 'three', label: '3 Özel Işın (Doğrulama)' },
          { value: 'none', label: 'Yalnızca Deney (Işınsız)' }
        ]
      },
      { id: 'fMag', label: 'Odak Uzaklığı', min: 1.0, max: 2.8, step: 0.2, default: 1.8, unit: 'm' },
      { id: 'dObj', label: 'Cisim Uzaklığı', min: 0.6, max: 5.2, step: 0.1, default: 1.1, unit: 'm' },
      { id: 'hObj', label: 'Cisim Boyu', min: 0.5, max: 1.6, step: 0.1, default: 0.9, unit: 'm' },
      { id: 'dScreen', label: 'Perde Konumu', min: 0.8, max: 6.0, step: 0.1, default: 2.7, unit: 'm' }
    ],
    presets: [
      { label: 'Büyüteç', values: { lensType: 'convex', fMag: 1.8, dObj: 1.1, hObj: 0.9, rayStep: 'two' } },
      { label: 'Gerçek Ters', values: { lensType: 'convex', fMag: 1.6, dObj: 4.0, hObj: 1.2, dScreen: 2.7, rayStep: 'two' } },
      { label: 'Kalın Kenarlı', values: { lensType: 'concave', fMag: 1.8, dObj: 3.0, hObj: 1.2, rayStep: 'two' } }
    ],
    probe: {
      question: 'Odak uzaklığı f = 15 cm olan ince kenarlı bir merceği büyüteç olarak kullanmak için cisim merceğe hangi mesafede tutulmalıdır?',
      options: [
        'dₒ > 30 cm',
        'dₒ = 30 cm',
        '15 cm < dₒ < 30 cm',
        'dₒ < 15 cm'
      ],
      correct: 3,
      explanation: 'İnce kenarlı mercekte düz, sanal ve büyütülmüş (büyüteç) görüntü yalnızca cisim odak ile mercek arasındayken (15 cm\'den yakında) elde edilir.'
    },
    init(st) {
      st.pulseT = 0;
    },
    update(st, dt) {
      st.pulseT = ((st.pulseT || 0) + dt * 0.65) % 1000;
    },
    render2D(lab, st) {
      lab.setView(0, 0, 13.0);
      lab.setRayPulse(st.pulseT || 0);
      lab.drawStudioBay({ mode: 'optics' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const isConvex = st.lensType === 'convex';
      const f = isConvex ? st.fMag : -st.fMag;
      const sol = solveOptics(f, st.dObj, st.hObj);

      // Graduated optical bench rail
      lab.drawLabBench(-2.95, -6.4, 6.4, { thickness: 0.28, ticks: true, material: 'steel' });

      // Illuminated target carriage and zeroed measurement strip.
      const scaleStart = lab.toScreen(-5.70, -2.65);
      const scaleEnd = lab.toScreen(5.70, -2.65);
      ctx.save();
      ctx.fillStyle = '#264c53';
      ctx.fillRect(scaleStart.x, scaleStart.y - 10, scaleEnd.x - scaleStart.x, 16);
      ctx.strokeStyle = lab.isDark ? '#a1c8bf' : '#64748b';
      ctx.beginPath();
      for (let i = -22; i <= 22; i++) {
        const p = lab.toScreen(i / 4, -2.65);
        const major = i % 4 === 0;
        ctx.moveTo(p.x, p.y + 2);
        ctx.lineTo(p.x, p.y - (major ? 8 : 3));
        if (major && i !== 0) {
          ctx.fillStyle = lab.isDark ? '#d7e8df' : '#1e293b';
          ctx.font = '600 10px system-ui';
          ctx.textAlign = 'center';
          ctx.fillText(`${i / 4}`, p.x, p.y - 11);
        }
      }
      ctx.stroke();
      ctx.restore();

      // Optical axis
      const pAL = lab.toScreen(-6.4, 0);
      const pAR = lab.toScreen(6.4, 0);
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(pAL.x, pAL.y);
      ctx.lineTo(pAR.x, pAR.y);
      ctx.stroke();
      ctx.restore();

      // Photorealistic borosilicate glass lens at x = 0 seated flush on bench (-2.95)
      lab.drawGlassOptic(0, 0, 5.4, isConvex ? 'convex' : 'concave', { benchY: -2.95 });

      // Focal points F, F', 2F, 2F'
      drawFocalDot(lab, -st.fMag, 'F', PALETTE.cyan);
      drawFocalDot(lab, st.fMag, "F'", PALETTE.cyan);
      drawFocalDot(lab, -2 * st.fMag, '2F', PALETTE.blue);
      drawFocalDot(lab, 2 * st.fMag, "2F'", PALETTE.blue);

      // Photorealistic glowing wax candle object at -dObj
      const xObj = -st.dObj;
      const lampX = Math.max(-6.12, xObj - 0.72);
      const lampY = st.hObj * 0.47;
      drawOpticalBenchMountB(lab, lampX, lampY, -2.95, { stemW: 6, riderW: 22 });
      lab.drawLightRay(lampX, lampY, xObj, lampY, { color: PALETTE.amber, chevron: false });
      lab.drawLaserHousing(lampX, lampY, 0, PALETTE.amber, 0.70);
      drawOpticalArrow(lab, xObj, st.hObj, { color: PALETTE.amber, label: 'Cisim', benchY: -2.95, time: st.t || 0 });

      // Progressive Principal Rays controlled by rayStep (zero clutter on open)
      const rayStep = st.rayStep || 'ray1';
      const showR1 = rayStep === 'ray1' || rayStep === 'two' || rayStep === 'three';
      const showR2 = rayStep === 'ray2' || rayStep === 'two' || rayStep === 'three';
      const showR3 = rayStep === 'three';

      if (showR1) {
        lab.drawLightRay(xObj, st.hObj, 0, st.hObj, { color: PALETTE.red });
        if (isConvex) {
          const slope1 = (0 - st.hObj) / (st.fMag - 0);
          const r1End = clipRaySeg(0, st.hObj, 6.0, st.hObj + slope1 * 6.0, 0, 6.2, -2.9, 3.2);
          lab.drawLightRay(0, st.hObj, r1End.x, r1End.y, { color: PALETTE.red });
          if (!sol.atFocus && !sol.isReal) {
            const vp = clipRaySeg(0, st.hObj, sol.dImg, sol.hImg, -6.2, 0, -2.9, 3.2);
            lab.drawLightRay(0, st.hObj, vp.x, vp.y, { color: PALETTE.violet, dashed: true });
          }
        } else {
          const slope1 = (st.hObj - 0) / (0 - -st.fMag);
          const r1End = clipRaySeg(0, st.hObj, 6.0, st.hObj + slope1 * 6.0, 0, 6.2, -2.9, 3.2);
          lab.drawLightRay(0, st.hObj, r1End.x, r1End.y, { color: PALETTE.red });
          lab.drawLightRay(0, st.hObj, -st.fMag, 0, { color: PALETTE.violet, dashed: true });
        }
      }

      if (showR2) {
        const slope2 = -st.hObj / st.dObj;
        const r2End = clipRaySeg(xObj, st.hObj, 6.0, slope2 * 6.0, -6.2, 6.2, -2.9, 3.2);
        lab.drawLightRay(xObj, st.hObj, r2End.x, r2End.y, { color: PALETTE.emerald });
        if (!sol.atFocus && !sol.isReal && sol.dImg < xObj) {
          const vp = clipRaySeg(xObj, st.hObj, sol.dImg, sol.hImg, -6.2, 0, -2.9, 3.2);
          lab.drawLightRay(xObj, st.hObj, vp.x, vp.y, { color: PALETTE.violet, dashed: true });
        }
      }

      if (showR3 && !sol.atFocus && Math.abs(sol.hImg) <= 2.6) {
        lab.drawLightRay(xObj, st.hObj, 0, sol.hImg, { color: PALETTE.cyan, chevron: false });
        lab.drawLightRay(0, sol.hImg, 6.0, sol.hImg, { color: PALETTE.cyan });
        if (!sol.isReal) {
          const vp = clipRaySeg(0, sol.hImg, sol.dImg, sol.hImg, -6.2, 0, -3.2, 3.2);
          lab.drawLightRay(0, sol.hImg, vp.x, vp.y, { color: PALETTE.violet, dashed: true });
        }
      }

      // Movable frosted-glass lab projection screen on optical bench (right side of lens)
      const xScr = clamp(st.dScreen ?? 2.7, 0.8, 6.0);
      const focusErr = (sol.isReal && !sol.atFocus) ? Math.abs(xScr - sol.dImg) : Infinity;
      const isSharp = focusErr <= 0.25;
      const scrTop = lab.toScreen(xScr, 1.45);
      const scrBot = lab.toScreen(xScr, -2.05);
      drawOpticalBenchMountB(lab, xScr, -2.05, -2.95, { stemW: 6, riderW: 24 });
      ctx.save();
      ctx.fillStyle = isSharp ? 'rgba(16, 185, 129, 0.16)' : (lab.isDark ? 'rgba(226, 232, 240, 0.10)' : 'rgba(15, 23, 42, 0.06)');
      ctx.strokeStyle = isSharp ? PALETTE.emerald : '#94a3b8';
      ctx.lineWidth = isSharp ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.roundRect(scrTop.x - 10, scrTop.y, 20, Math.max(20, scrBot.y - scrTop.y), 3);
      ctx.fill();
      ctx.stroke();
      if (sol.isReal && !sol.atFocus && !isSharp) {
        const blurR = clamp(6 + focusErr * 9, 6, 26);
        const pSpot = lab.toScreen(xScr, clamp(sol.hImg * 0.5, -1.7, 1.0));
        const g = ctx.createRadialGradient(pSpot.x, pSpot.y, 1, pSpot.x, pSpot.y, blurR);
        g.addColorStop(0, 'rgba(245, 158, 11, 0.45)');
        g.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(pSpot.x, pSpot.y, blurR, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      lab.queueLabel(
        sol.isReal && !sol.atFocus
          ? (isSharp ? 'Perde · Net Odak' : 'Perde · Bulanık')
          : 'Perde (Düşmez)',
        xScr, 1.72, { color: isSharp ? PALETTE.emerald : PALETTE.amber, size: 10.5, bold: isSharp }
      );
      lab.registerHandle('screen_pos', xScr, -0.35, (wx) => {
        st.dScreen = Number(clamp(wx, 0.8, 6.0).toFixed(1));
        if (st.syncUI) st.syncUI();
      }, { radius: 15, color: isSharp ? PALETTE.emerald : PALETTE.cyan, hint: 'Perdeyi Kaydır' });

      if (!sol.atFocus && !sol.isReal) {
        const eyeX = Math.min(5.2, Math.max(2.2, st.fMag + 1.0));
        const pEye = lab.toScreen(eyeX, 0.45);
        ctx.save();
        ctx.translate(pEye.x, pEye.y);
        ctx.fillStyle = lab.isDark ? 'rgba(248,250,252,0.92)' : '#ffffff';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-13, 0); ctx.quadraticCurveTo(1, -10, 14, -4); ctx.quadraticCurveTo(1, 10, -13, 0);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(-4.5, 0, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(-5.5, 0, 2.0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        lab.queueLabel('Gözlemci', eyeX, -0.15, { color: PALETTE.violet, size: 10.5 });
      }

      if (!sol.atFocus && Math.abs(sol.dImg) <= 6.2 && Math.abs(sol.hImg) <= 3.1) {
        drawOpticalArrow(lab, sol.dImg, sol.hImg, {
          color: sol.isReal ? PALETTE.emerald : PALETTE.violet,
          dashed: !sol.isReal,
          label: sol.isReal ? 'Gerçek Görüntü' : 'Sanal Görüntü',
          time: st.t || 0
        });
      } else if (sol.atFocus) {
        lab.queueLabel('Görüntü Sonsuzda', 2.6, 2.2, { color: PALETTE.amber, bold: true });
      }

      // Live optical mode banner at top
      const isMagnifier = isConvex && !sol.atFocus && !sol.isReal;
      const modeText = sol.atFocus
        ? 'Cisim odakta · Görüntü sonsuzda'
        : isMagnifier
          ? `Büyüteç · Sanal, düz · ${fmt(Math.abs(sol.magnification), 2)}×`
          : `${sol.isReal ? 'Gerçek' : 'Sanal'}, ${sol.isInverted ? 'ters' : 'düz'} · ${fmt(Math.abs(sol.magnification), 2)}×`;
      lab.queueLabel(modeText, 0, 3.1, {
        color: isMagnifier ? PALETTE.violet : sol.isReal ? PALETTE.emerald : PALETTE.cyan,
        size: 13,
        bold: true
      });

      lab.registerHandle('obj', xObj, st.hObj, (wx, wy) => {
        st.dObj = Number(clamp(-wx, 0.6, 5.2).toFixed(2));
        st.hObj = Number(clamp(wy, 0.5, 1.6).toFixed(2));
        if (st.syncUI) st.syncUI();
      }, { radius: 16, color: PALETTE.amber, hint: 'Cisim' });

      lab.registerHandle('lens_f', -st.fMag, 0, (wx) => {
        st.fMag = Number(clamp(Math.abs(wx), 1.0, 2.8).toFixed(1));
        if (st.syncUI) st.syncUI();
      }, { radius: 14, color: PALETTE.cyan, hint: 'Odak (F)' });
    },
    measure(st) {
      const isConvex = st.lensType === 'convex';
      const f = isConvex ? st.fMag : -st.fMag;
      const sol = solveOptics(f, st.dObj, st.hObj);
      const mAbs = Math.abs(sol.magnification);
      const imgType = sol.atFocus
        ? 'Sonsuzda'
        : `${sol.isReal ? 'Gerçek' : 'Sanal'}, ${sol.isInverted ? 'Ters' : 'Düz'}`;
      return {
        metrics: [
          { label: 'Görüntü Uzaklığı', value: sol.atFocus ? '∞' : fmt(sol.dImg, 2), unit: sol.atFocus ? '' : 'm' },
          { label: 'Büyütme', value: sol.atFocus ? '—' : fmt(sol.magnification, 2), unit: sol.atFocus ? '' : '×' },
          { label: 'Görüntü Boyu', value: sol.atFocus ? '—' : fmt(Math.abs(sol.hImg), 2), unit: sol.atFocus ? '' : 'm' },
          { label: 'Görüntü Türü', value: imgType, unit: '' }
        ],
        headers: ['Mercek', 'f (m)', 'dₒ (m)', 'dᵢ (m)', 'M (×)'],
        row: [isConvex ? 'İnce' : 'Kalın', fmt(f, 2), fmt(st.dObj, 2), sol.atFocus ? '∞' : fmt(sol.dImg, 2), sol.atFocus ? '—' : fmt(sol.magnification, 2)],
        plot: {
          title: 'Büyütme – Cisim Uzaklığı',
          xLabel: 'dₒ (m)',
          yLabel: 'Bağıl büyütme',
          xMin: 0.6,
          xMax: 5.2,
          yMin: 0,
          yMax: sol.atFocus ? 6 : Math.max(6, Math.ceil(mAbs * 1.1)),
          color: PALETTE.violet,
          curveFn: (dx) => {
            const gap = sol.atFocus ? 0.05 : Math.min(0.05, Math.abs(st.dObj - f) / 2);
            return Math.abs(dx - f) < gap ? NaN : Math.abs(solveOptics(f, dx).magnification);
          },
          point: sol.atFocus ? null : { x: st.dObj, y: mAbs }
        }
      };
    }
  }
];
