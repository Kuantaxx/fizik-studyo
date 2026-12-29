/**
 * TYMM Fizik Laboratuvarı v2 — 11. Sınıf Optik Simülasyonları
 * FİZ.11.3.2, FİZ.11.3.4, FİZ.11.3.5, FİZ.11.3.9
 */
import { clamp, deg2rad, rad2deg, fmt, solveSnell, solveOptics, periscopeRay } from '../../core/math.js';
import { PALETTE } from '../../core/canvas2d.js';
import { drawSimSprite } from '../realistic_sprites.js';
import { addContactAO, addInstrumentDisplay, addOpticalLantern, customMat, pbrMat } from '../../core/rigs3d_helpers.js';

function imageDistancePlot(f, dObj, opt, color) {
  const point = opt.atFocus ? null : { x: dObj, y: opt.dImg };
  const gap = point ? Math.min(0.05, Math.abs(dObj - f) / 2) : 0.05;
  return {
    title: 'Görüntü – Cisim Uzaklığı',
    xLabel: 'dₒ (m)',
    yLabel: 'dᵢ (m)',
    xMin: 0.5,
    xMax: 7,
    yMin: Math.min(-8, Math.floor((point?.y ?? 0) * 1.1)),
    yMax: Math.max(10, Math.ceil((point?.y ?? 0) * 1.1)),
    color,
    curveFn: (d) => Math.abs(d - f) < gap ? NaN : solveOptics(f, d).dImg,
    point
  };
}

function clipRaySegment(x0, y0, x1, y1, xMin, xMax, yMin, yMax) {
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

function freeMirrorLaser(st, focalLength) {
  const x = st.laserX ?? -5.6;
  const y = st.laserY ?? 1.4;
  const aim = st.laserAim ?? 0;
  const dx = Math.cos(aim);
  const dy = Math.sin(aim);
  const hit = dx > 1e-4 ? y - x * dy / dx : Infinity;
  const reachesMirror = x < 0 && Math.abs(hit) <= 2.75;
  const slope = reachesMirror ? -dy / dx + hit / focalLength : 0;
  const angle = Math.hypot(1, slope);
  return { x, y, aim, dx, dy, hit, reachesMirror, rdx: -1 / angle, rdy: -slope / angle };
}

function freeLensLaser(st, focalLength) {
  const x = st.laserX ?? -5.6;
  const y = st.laserY ?? 1.4;
  const aim = st.laserAim ?? 0;
  const dx = Math.cos(aim), dy = Math.sin(aim);
  const hit = dx > 1e-4 ? y - x * dy / dx : Infinity;
  const reachesLens = x < 0 && Math.abs(hit) <= 2.75;
  const slope = reachesLens ? dy / dx - hit / focalLength : 0;
  return { x, y, aim, dx, dy, hit, reachesLens, slope };
}

function projectBenchRay(ray, originX, originY, targetX, targetY) {
  const end = clipRaySegment(originX, originY, targetX, targetY, -7, 7, 0.19, 4.22);
  ray.set([originX, originY, 0], [end.x - originX, end.y - originY, 0]);
}

function drawImageOnBench(image, x, yAxis, height, real) {
  const tip = yAxis + height;
  image.visible = Math.abs(x) <= 7 && tip >= 0.19 && tip <= 4.22;
  if (!image.visible) return;
  image.scale.y = Math.abs(height);
  image.position.set(x, yAxis + height / 2, 0);
  image.material.color.setHex(real ? 0x10b981 : 0x8b5cf6);
}

function dashedBenchRays(vp, count) {
  const THREE = vp.THREE;
  const geometry = vp.track(new THREE.BufferGeometry());
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 6), 3));
  geometry.setAttribute('lineDistance', new THREE.BufferAttribute(new Float32Array(count * 2), 1));
  const material = vp.track(new THREE.LineDashedMaterial({
    color: 0xa855f7, dashSize: 0.14, gapSize: 0.09, transparent: true, opacity: 0.9
  }));
  const line = new THREE.LineSegments(geometry, material);
  line.renderOrder = 6;
  line.frustumCulled = false;
  return line;
}

function updateDashedRay(line, index, originY, end) {
  const { position, lineDistance } = line.geometry.attributes;
  const i = index * 2;
  position.setXYZ(i, 0, originY, 0);
  position.setXYZ(i + 1, end.x, end.y, 0);
  lineDistance.setX(i + 1, Math.hypot(end.x, end.y - originY));
  position.needsUpdate = true;
  lineDistance.needsUpdate = true;
}

function updateVirtualRays(line, yAxis, tipY, xImage, yImage) {
  const a = clipRaySegment(0, tipY, xImage, yImage, -7, 7, 0.19, 4.22);
  const b = clipRaySegment(0, yAxis, xImage, yImage, -7, 7, 0.19, 4.22);
  updateDashedRay(line, 0, tipY, a);
  updateDashedRay(line, 1, yAxis, b);
}

function drawOpticalBenchMount(lab, wx, topY, benchY, opts = {}) {
  lab.drawOpticalBenchMount(wx, topY, benchY, opts);
}

function drawOpticalRailHardware(lab, benchY, xMin, xMax, thickness = 0.36) {
  const ctx = lab.ctx;
  const pL = lab.toScreen(xMin, benchY);
  const pR = lab.toScreen(xMax, benchY);
  const pBot = lab.toScreen(xMin, benchY - thickness);
  const railH = Math.max(8, pBot.y - pL.y);
  ctx.save();
  // Machined anodized rail end-stop bumper blocks with brass retaining cap screws
  for (const [ex, side] of [[pL.x, -1], [pR.x, 1]]) {
    const bx = side < 0 ? ex - 7 : ex - 3;
    const capG = ctx.createLinearGradient(0, pL.y - 6, 0, pBot.y + 2);
    capG.addColorStop(0, '#64748b');
    capG.addColorStop(0.5, '#334155');
    capG.addColorStop(1, '#0f172a');
    ctx.fillStyle = capG;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, pL.y - 5.5, 10, railH + 7, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(bx + 5, pL.y + railH * 0.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Brushed leveling pedestal feet supporting the optical bench rail ends
  const span = xMax - xMin;
  for (const fx of [xMin + span * 0.14, xMax - span * 0.14]) {
    const pf = lab.toScreen(fx, benchY - thickness);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 0.9;
    ctx.fillRect(pf.x - 5, pf.y, 10, 9);
    ctx.strokeRect(pf.x - 5, pf.y, 10, 9);
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(pf.x - 3, pf.y + 9, 6, 4);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(pf.x - 14, pf.y + 12, 28, 5.5, [3, 3, 1, 1]);
    ctx.fill();
  }
  // Fine neutral millimeter vernier sub-ticks recessed along lower bevel of rail
  ctx.strokeStyle = lab.isDark ? 'rgba(226, 232, 240, 0.24)' : 'rgba(15, 23, 42, 0.24)';
  ctx.lineWidth = 0.75;
  const subStep = 0.25;
  for (let wx = Math.ceil(xMin / subStep) * subStep; wx <= xMax; wx += subStep) {
    const px = lab.toScreen(wx, benchY).x;
    const maj = Math.abs(wx - Math.round(wx)) < 1e-3;
    ctx.beginPath();
    ctx.moveTo(px, pL.y + 1);
    ctx.lineTo(px, pL.y + (maj ? 6.5 : 3.2));
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Photorealistic Glowing Laboratory Wax Candle (exact flame tip sits at (wx, hWorld))
 * Supports upright real objects, inverted real projections, and ethereal dashed virtual images.
 */
function drawOpticalArrow(lab, wx, hWorld, opts = {}) {
  const ctx = lab.ctx;
  const pBase = lab.toScreen(wx, 0);
  const pTip = lab.toScreen(wx, hWorld);
  const color = opts.color || PALETTE.amber;
  const dashed = Boolean(opts.dashed);
  const totalPx = Math.abs(pTip.y - pBase.y);
  if (totalPx < 4) return;

  const dir = hWorld >= 0 ? -1 : 1; // screen Y direction from base (0) to tip (hWorld)
  const flicker = dashed ? 0 : Math.sin((opts.time || 0) * 9.5 + wx * 3) * 1.1;

  // Optional bench carrier stem underneath real objects
  if (!dashed && opts.benchY !== undefined && hWorld > 0) {
    drawOpticalBenchMount(lab, wx, 0, opts.benchY, { stemW: 4.5, riderW: 22 });
  }

  // Proportions scaled gracefully to total candle height
  const waxH = totalPx * 0.68;
  const flameH = totalPx * 0.30;
  const waxW = clamp(totalPx * 0.19, 6, 15);
  const flameW = clamp(waxW * 0.82, 4.5, 11);

  const yWaxEnd = pBase.y + dir * waxH;
  const yFlameBase = yWaxEnd + dir * Math.max(2, totalPx * 0.03);
  const yFlameTip = pTip.y;
  const yFlameMid = (yFlameBase + yFlameTip) * 0.52;

  ctx.save();
  if (dashed) {
    ctx.globalAlpha = 0.68;
  }

  // 1. Volumetric warm flame halo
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
    // 2. Brass candle holder cup at y = 0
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

    // 3. Cylindrical 3D-shaded ivory wax candle body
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

    // 4. Braided wick
    ctx.strokeStyle = dashed ? '#c4b5fd' : '#1e293b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pBase.x, yWaxEnd);
    ctx.lineTo(pBase.x, yFlameBase + dir * 2);
    ctx.stroke();

    // 5. Realistic teardrop candle flame (exact apex at pTip.y!)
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
    ctx.bezierCurveTo(
      pTip.x + flameW * 0.95, yFlameMid - dir * flameH * 0.1,
      pTip.x + flameW * 0.85, yFlameBase,
      pTip.x, yFlameBase
    );
    ctx.bezierCurveTo(
      pTip.x - flameW * 0.85, yFlameBase,
      pTip.x - flameW * 0.95, yFlameMid - dir * flameH * 0.1,
      pTip.x + flicker * 0.45, yFlameTip
    );
    ctx.closePath();
    ctx.fill();

    // Inner bright white-gold flame core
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

function drawOpticalGlassLens(lab, wx, wy, hWorld, type = 'convex') {
  lab.drawGlassOptic(wx, wy, hWorld, type, { showMount: false });
}

function drawObserverEyeIcon(lab, wx, wy, facingRight = true) {
  const ctx = lab.ctx;
  const p = lab.toScreen(wx, wy);
  const dir = facingRight ? 1 : -1;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(dir, 1);
  ctx.fillStyle = lab.isDark ? '#0f172a' : '#ffffff';
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.quadraticCurveTo(-2, -13, -18, -6);
  ctx.quadraticCurveTo(-2, 13, 15, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(5, 0, 5.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.arc(6.2, 0, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  lab.queueLabel('Gözlemci', wx, wy - 0.54, { color: PALETTE.amber, center: true });
}

function drawFrostedLabScreen(lab, xScreen, benchY, opt, xImg, yImg) {
  const ctx = lab.ctx;
  const canCatch = !opt.atFocus && opt.isReal && typeof xImg === 'number';
  const distErr = canCatch ? Math.abs(xScreen - xImg) : Infinity;
  const isSharp = canCatch && distErr <= 0.18;
  const pTop = lab.toScreen(xScreen, 2.35);
  const pBot = lab.toScreen(xScreen, -2.35);
  const hPx = Math.max(24, pBot.y - pTop.y);

  // Anodized optical bench rider & stem
  drawOpticalBenchMount(lab, xScreen, -2.35, benchY, { stemW: 5, riderW: 26 });

  ctx.save();
  // Frosted glass panel
  const panelW = 14;
  const grad = ctx.createLinearGradient(pTop.x - panelW * 0.5, pTop.y, pTop.x + panelW * 0.5, pTop.y);
  if (isSharp) {
    grad.addColorStop(0, 'rgba(16, 185, 129, 0.28)');
    grad.addColorStop(0.5, 'rgba(209, 250, 229, 0.44)');
    grad.addColorStop(1, 'rgba(16, 185, 129, 0.28)');
  } else {
    grad.addColorStop(0, lab.isDark ? 'rgba(148, 163, 184, 0.20)' : 'rgba(203, 213, 225, 0.48)');
    grad.addColorStop(0.5, lab.isDark ? 'rgba(226, 232, 240, 0.30)' : 'rgba(248, 250, 252, 0.72)');
    grad.addColorStop(1, lab.isDark ? 'rgba(148, 163, 184, 0.20)' : 'rgba(203, 213, 225, 0.48)');
  }
  ctx.fillStyle = grad;
  ctx.strokeStyle = isSharp ? PALETTE.emerald : (canCatch ? PALETTE.amber : '#94a3b8');
  ctx.lineWidth = isSharp ? 2.2 : 1.5;
  ctx.beginPath();
  ctx.roundRect(pTop.x - panelW * 0.5, pTop.y, panelW, hPx, 3.5);
  ctx.fill();
  ctx.stroke();

  // Projected light spot / blur halo on frosted screen when real image exists
  if (canCatch && typeof yImg === 'number') {
    const blurFactor = clamp(distErr / 1.8, 0, 1);
    const spotY = lab.toScreen(xScreen, clamp(yImg * (1 - blurFactor * 0.25), -2.05, 2.05)).y;
    const spotR = 6 + blurFactor * 26;
    const glow = ctx.createRadialGradient(pTop.x, spotY, 1, pTop.x, spotY, spotR);
    glow.addColorStop(0, isSharp ? 'rgba(254, 240, 138, 0.92)' : 'rgba(251, 191, 36, 0.45)');
    glow.addColorStop(0.55, isSharp ? 'rgba(16, 185, 129, 0.45)' : 'rgba(245, 158, 11, 0.16)');
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(pTop.x, spotY, panelW * 0.46, spotR, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const tag = isSharp
    ? 'Perde: Net Görüntü ✓'
    : (canCatch ? 'Perde: Bulanık' : 'Perdeye Düşmez');
  const tagCol = isSharp ? PALETTE.emerald : (canCatch ? PALETTE.amber : PALETTE.violet);
  lab.queueLabel(tag, xScreen, 2.66, { color: tagCol, center: true, size: 11 });
}

function drawFocalPoint(lab, wx, label, color = PALETTE.cyan) {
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
  lab.queueLabel(label, wx, -0.48, { color });
}

function drawLaserAimCue(lab, wx, wy, angleRad, color) {
  const ctx = lab.ctx;
  const p = lab.toScreen(wx, wy);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(-angleRad);

  // Translucent split rotation ring
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(0, 0, 9.5, -Math.PI * 0.38, Math.PI * 0.38);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 9.5, Math.PI - Math.PI * 0.38, Math.PI + Math.PI * 0.38);
  ctx.stroke();

  // Tangent rotation arrowheads perpendicular to the beam
  ctx.fillStyle = color;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, s * 12.5);
    ctx.lineTo(3.2, s * 8.2);
    ctx.lineTo(-3.2, s * 8.2);
    ctx.closePath();
    ctx.fill();
  }

  // Center target dot
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

function drawStudentPin(lab, wx, label, found, color = PALETTE.amber) {
  const ctx = lab.ctx;
  const pAxis = lab.toScreen(wx, 0);
  const pHead = lab.toScreen(wx, -0.78);
  const activeCol = found ? PALETTE.emerald : color;

  ctx.save();
  // Vertical dashed stem from pinhead up to optical axis
  ctx.strokeStyle = activeCol;
  ctx.lineWidth = found ? 2.0 : 1.5;
  ctx.setLineDash(found ? [] : [3, 3]);
  ctx.beginPath();
  ctx.moveTo(pAxis.x, pAxis.y);
  ctx.lineTo(pHead.x, pHead.y + 11);
  ctx.stroke();
  ctx.setLineDash([]);

  // Axis intersection ring
  if (found) {
    ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
    ctx.beginPath();
    ctx.arc(pAxis.x, pAxis.y, 9.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = activeCol;
  ctx.beginPath();
  ctx.arc(pAxis.x, pAxis.y, found ? 4.8 : 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Tactile draggable badge pill below axis
  const tagText = found ? `✓ ${label}` : `${label}?`;
  ctx.font = '700 11.5px "Archivo", system-ui, sans-serif';
  const tw = ctx.measureText(tagText).width;
  const pw = Math.max(30, tw + 14);
  const ph = 22;
  ctx.fillStyle = found
    ? (lab.isDark ? '#064e3b' : '#ecfdf5')
    : (lab.isDark ? '#27272a' : '#fffbeb');
  ctx.strokeStyle = activeCol;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(pHead.x - pw * 0.5, pHead.y - ph * 0.5, pw, ph, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = found
    ? (lab.isDark ? '#6ee7b7' : '#047857')
    : (lab.isDark ? '#fde68a' : '#92400e');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagText, pHead.x, pHead.y + 0.5);
  ctx.restore();
}

export const GRADE11_OPTICS = [
  /* =========================================================================
   * FİZ.11.3.2 — Düzlem Aynada Yansıma Yasası, Normal ve Sanal Görüntü
   * ========================================================================= */
  {
    code: 'FİZ.11.3.2',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    title: 'Düzlem Aynada Yansıma',
    skill: 'FBAB9 • Geometrik Işın İzleme',
    outcome: 'Düzlem aynada yansıma yasasını ve sanal görüntünün simetrik oluşumunu ışın diyagramıyla açıklar; düzlem aynalarla periskop gibi bilimsel modeller oluşturur.',
    context: 'Lazer kaynağıyla yansıma açısı ölçümü, düzlem ayna arkasında sanal görüntü oluşumu ve iki paralel aynalı periskop modeli.',
    screens: [
      {
        id: 'reflection',
        label: '1. Yansıma Yasası',
        icon: '🔦',
        kicker: 'IŞIN VE AÇI ANALİZİ',
        desc: 'Gelme ve yansıma açılarını normal doğrusuna göre ölçerek karşılaştır.'
      },
      {
        id: 'image',
        label: '2. Görüntü Oluşumu',
        icon: '🕯️',
        kicker: 'SİMETRİ VE SANAL GÖRÜNTÜ',
        desc: 'Mum cismini hareket ettirerek ayna arkasındaki sanal görüntünün simetrisini, boy eşitliğini ve ışın uzantılarını keşfedin.'
      },
      {
        id: 'combined',
        label: '3. Birleşik Düzenek',
        icon: '🔬',
        kicker: 'TÜM DÜZENEK',
        desc: 'Lazer yansıması ve mum görüntüsünü aynı optik bank üzerinde eş zamanlı gözlemleyin.'
      },
      {
        id: 'periscope',
        label: '4. Periskop Modeli',
        icon: '🔭',
        kicker: 'BİLİMSEL MODELLEME',
        desc: 'İki düzlem aynayı paralel yerleştirerek engelin arkasındaki cismi görmeyi sağlayan periskop ve çoklu yansıma modelini inceleyin.'
      }
    ],
    steps: [
      'Tahmin Et: Düzlem aynaya doğru yaklaştığında görüntün ayna yüzeyinde mi kalır, yoksa arkada nasıl hareket eder? Bir duvarın arkasını iki düzlem aynayla nasıl görebilirsin?',
      'Gözle: Yansıma, görüntü ve periskop sekmelerinde gelme açısını, cisim uzaklığını ve üst ayna eğimini değiştirerek ışın yollarını ölç.',
      'Açıkla: Görüntünün simetrisini ve periskopta aynalar 45° paralel olduğunda çıkış ışınının neden yatay ve düz ulaştığını yansıma yasalarıyla açıkla.'
    ],
    misconception: 'Görüntünün ayna yüzeyinin üzerinde oluştuğu sanılır. Oysa sanal görüntü ayna yüzeyinde değil, aynanın arkasında cismin simetriğinde algılanır.',
    boundary: 'Ayna ideal düzlem ve %100 yansıtıcı kabul edilir; geometrik optik yaklaşımı geçerlidir.',
    legend: [
      { screen: 'reflection', color: PALETTE.red, label: 'Lazer Işını' },
      { screen: 'reflection', color: PALETTE.amber, label: 'Gelme Açısı' },
      { screen: 'reflection', color: PALETTE.emerald, label: 'Yansıma Açısı' },
      { screen: 'image', color: PALETTE.amber, label: 'Cisim' },
      { screen: 'image', color: PALETTE.violet, label: 'Sanal Görüntü' },
      { screen: 'image', color: PALETTE.cyan, label: 'Yansıyan Işınlar' },
      { screen: 'periscope', color: PALETTE.red, label: 'Üst Işık Işını' },
      { screen: 'periscope', color: PALETTE.cyan, label: 'Alt Işık Işını' },
      { screen: 'periscope', color: PALETTE.amber, label: 'Cisim ve Gözlemci' }
    ],
    controls: [
      { id: 'thetaI', screen: 'reflection', label: 'Gelme Açısı', min: 5, max: 75, step: 1, default: 35, unit: '°' },
      {
        id: 'imageRays',
        visibleWhen: st => st.activeScreen !== 'combined',
        screen: 'image',
        label: 'Görüntü Işınları',
        type: 'select',
        default: 'two',
        options: [
          { value: 'one', label: '1. Işın (Tek Işın)' },
          { value: 'two', label: '2 Işın (Uzantı Kesişimi)' },
          { value: 'none', label: 'Yalnızca Cisim ve Görüntü' }
        ]
      },
      { id: 'dObj', screen: 'image', label: 'Cisim Uzaklığı', min: 1.0, max: 4.5, step: 0.1, default: 2.8, unit: 'm' },
      { id: 'hObj', screen: 'image', label: 'Cisim Boyu', min: 0.6, max: 2.2, step: 0.1, default: 1.5, unit: 'm' },
      {
        id: 'modelScenario',
        screen: 'periscope',
        label: 'Model Düzeneği',
        type: 'select',
        default: 'periscope',
        options: [
          { value: 'periscope', label: 'Periskop (Engel Aşma)' },
          { value: 'corner', label: 'Köşe Aynası (Geri Yansıtıcı)' }
        ]
      },
      { id: 'mirrorTilt', screen: 'periscope', visibleWhen: st => (st.modelScenario || 'periscope') === 'periscope', label: 'Üst Ayna Eğimi', min: 30, max: 60, step: 1, default: 45, unit: '°' },
      { id: 'tubeHeight', screen: 'periscope', visibleWhen: st => (st.modelScenario || 'periscope') === 'periscope', label: 'Periskop Yüksekliği', min: 1.8, max: 3.4, step: 0.2, default: 2.6, unit: 'm' },
      { id: 'cornerAngle', screen: 'periscope', visibleWhen: st => st.modelScenario === 'corner', label: 'Aynalar Arası Açı', min: 60, max: 120, step: 5, default: 90, unit: '°' }
    ],
    presets: [
      { screen: 'reflection', label: '45° Yansıma', values: { thetaI: 45 } },
      { screen: 'reflection', label: '15° Dar Açı', values: { thetaI: 15 } },
      { screen: 'reflection', label: '65° Geniş Açı', values: { thetaI: 65 } },
      { screen: 'image', label: 'Yakın Cisim', values: { dObj: 1.4, hObj: 1.4 } },
      { screen: 'image', label: 'Orta Mesafe', values: { dObj: 2.8, hObj: 1.5 } },
      { screen: 'image', label: 'Uzak Cisim', values: { dObj: 4.0, hObj: 1.8 } },
      { screen: 'periscope', label: 'Hizalı Periskop', values: { modelScenario: 'periscope', mirrorTilt: 45, tubeHeight: 2.6 } },
      { screen: 'periscope', label: 'Sapmış Ayna', values: { modelScenario: 'periscope', mirrorTilt: 38, tubeHeight: 2.6 } },
      { screen: 'periscope', label: 'Köşe Aynası (90°)', values: { modelScenario: 'corner', cornerAngle: 90, thetaI: 35 } }
    ],
    probe: {
      question: 'Düzlem aynaya 2,5 m uzaklıkta duran bir kişi aynaya 0,8 m yaklaşırsa, kendisi ile sanal görüntüsü arasındaki uzaklık kaç metre olur?',
      options: ['1,7 m', '2,5 m', '3,4 m', '5,0 m'],
      correct: 2,
      explanation: 'Kişinin aynaya olan yeni uzaklığı 1,7 m olur. Görüntü de ayna arkasında 1,7 m uzakta olacağından aralarındaki toplam mesafe 3,4 m\'dir.'
    },
    init(st) {
      const rad = deg2rad(st.thetaI || 35);
      st.laserX = Number((-4.2 * Math.cos(rad)).toFixed(2));
      st.laserY = Number((4.2 * Math.sin(rad)).toFixed(2));
      st.laserAim = -rad;
      st._lastThetaI = st.thetaI || 35;
      st._laserMoved = false;
      st.pulseT = 0;
    },
    update(st, dt) { st.pulseT = (st.pulseT || 0) + clamp(dt || 0, 0, 0.05); },
    render2D(lab, st) {
      const ctx = lab.ctx;
      const c = lab.colors;
      const screen = st.activeScreen || 'reflection';

      // 4. PERISCOPE & CORNER-MIRROR SCIENTIFIC MODEL SCREEN
      if (screen === 'periscope') {
        if (st.modelScenario === 'corner') {
          const phiDeg = clamp(st.cornerAngle ?? 90, 60, 120);
          const phi = deg2rad(phiDeg);
          const incDeg = clamp(st.thetaI ?? 35, 10, 70);
          const incRad = deg2rad(incDeg);

          lab.setView(0, 0.15, 11.4, 'm', 6.6);
          lab.setRayPulse(st.pulseT || 0);
          lab.drawStudioBay({ mode: 'optics' });
          lab.drawLabBench(-2.65, -5.6, 5.6, { thickness: 0.34, ticks: false });

          // Vertex of the two hinged plane mirrors at (vx, vy)
          const vx = 1.6;
          const vy = -1.65;
          const mLen = 4.2;
          // Mirror 1: horizontal along -x from vertex
          const m1x = vx - mLen;
          const m1y = vy;
          // Mirror 2: rotated CCW by (Math.PI - phi) from -x, i.e., angle (Math.PI - phi) from +x? Wait:
          // Direction of Mirror 1 from vertex is (-1, 0) (angle PI). Mirror 2 interior angle is phi -> direction angle is PI - phi.
          const m2Ang = Math.PI - phi;
          const m2x = vx + Math.cos(m2Ang) * mLen;
          const m2y = vy + Math.sin(m2Ang) * mLen;

          const drawHingedMirror = (x1, y1, x2, y2, nx, ny) => {
            const p1 = lab.toScreen(x1, y1);
            const p2 = lab.toScreen(x2, y2);
            const b1 = lab.toScreen(x1 - nx * 0.10, y1 - ny * 0.10);
            const b2 = lab.toScreen(x2 - nx * 0.10, y2 - ny * 0.10);
            ctx.save();
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 7;
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 3.4;
            ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.85)';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
            ctx.restore();
          };

          // Mirror 1 normal points +y (0, 1); Mirror 2 interior normal points (-sin(m2Ang), cos(m2Ang)) wait:
          // m2 dir is (cos(m2Ang), sin(m2Ang)) where m2Ang = PI - phi in [60°, 120°]. Interior is to the left (-x,+y) of m2: (-sin(m2Ang), cos(m2Ang))
          const n1x = 0, n1y = 1;
          const n2x = -Math.sin(m2Ang), n2y = Math.cos(m2Ang);
          drawHingedMirror(vx, vy, m1x, m1y, n1x, n1y);
          drawHingedMirror(vx, vy, m2x, m2y, n2x, n2y);

          // Brass hinge pin at vertex
          const pv = lab.toScreen(vx, vy);
          ctx.save();
          ctx.fillStyle = '#eab308';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(pv.x, pv.y, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();
          lab.drawAngleArc(vx, vy, 0.95, m2Ang, Math.PI, `${fmt(phiDeg, 0)}°`, PALETTE.cyan);

          // Incident laser beam hitting Mirror 1 at h1 = (vx - 1.75, vy)
          const h1x = vx - 1.75;
          const h1y = vy;
          // Incident direction vector: angle incRad from normal (0, 1) coming from top-left -> dx = sin(incRad), dy = -cos(incRad)
          const dInX = Math.sin(incRad);
          const dInY = -Math.cos(incRad);
          const srcX = h1x - dInX * 3.1;
          const srcY = h1y - dInY * 3.1;
          lab.drawLightRay(srcX, srcY, h1x, h1y, { color: PALETTE.red, chevron: true });
          lab.drawLaserHousing(srcX, srcY, Math.atan2(dInY, dInX), PALETTE.red);

          // First reflection off Mirror 1 (normal = (0,1)): r1 = (dInX, -dInY)
          const r1x = dInX;
          const r1y = -dInY;
          // Intersect ray h1 + t*r1 with Mirror 2 line: (p - v) · n2 = 0
          const denom = r1x * n2x + r1y * n2y;
          let hitM2 = false;
          if (Math.abs(denom) > 1e-5) {
            const t2 = -((h1x - vx) * n2x + (h1y - vy) * n2y) / denom;
            if (t2 > 0.05) {
              const h2x = h1x + r1x * t2;
              const h2y = h1y + r1y * t2;
              const proj = (h2x - vx) * Math.cos(m2Ang) + (h2y - vy) * Math.sin(m2Ang);
              if (proj >= 0.05 && proj <= mLen) {
                hitM2 = true;
                lab.drawLightRay(h1x, h1y, h2x, h2y, { color: PALETTE.amber, chevron: true });
                // Second reflection off Mirror 2: r2 = r1 - 2*(r1·n2)*n2
                const dot2 = r1x * n2x + r1y * n2y;
                const r2x = r1x - 2 * dot2 * n2x;
                const r2y = r1y - 2 * dot2 * n2y;
                const outEnd = clipRaySegment(h2x, h2y, h2x + r2x * 9, h2y + r2y * 9, -5.4, 5.4, -2.55, 3.2);
                lab.drawLightRay(h2x, h2y, outEnd.x, outEnd.y, { color: PALETTE.emerald, chevron: true });
              }
            }
          }
          if (!hitM2) {
            const esc = clipRaySegment(h1x, h1y, h1x + r1x * 9, h1y + r1y * 9, -5.4, 5.4, -2.55, 3.2);
            lab.drawLightRay(h1x, h1y, esc.x, esc.y, { color: PALETTE.amber, chevron: true });
          }

          // Draggable handle on Mirror 2 tip to change corner angle directly
          lab.registerHandle('corner_angle', m2x, m2y, (wx, wy) => {
            const ang = rad2deg(Math.atan2(wy - vy, wx - vx));
            const nextPhi = Math.round(clamp(180 - ang, 60, 120) / 5) * 5;
            st.cornerAngle = nextPhi;
            if (st.syncUI) st.syncUI();
          }, { radius: 16, color: PALETTE.cyan, hint: `Ayna Açısı (${phiDeg}°)` });

          const totalTurn = hitM2 ? Math.round(360 - 2 * phiDeg) : Math.round(180 - 2 * incDeg);
          const isRetro = hitM2 && Math.abs(phiDeg - 90) <= 1;
          lab.queueLabel(
            isRetro ? '90° Köşe Aynası · Gelen ve Çıkan Işın Daima Paralel (Geri Yansıtıcı)' : `İki Aynadan Yansıma · Toplam Sapma ${totalTurn}°`,
            0, 2.85, { color: isRetro ? PALETTE.emerald : PALETTE.amber, center: true, size: 12.5, bold: true }
          );
          lab.queueLabel('1. Ayna', vx - 2.3, vy - 0.42, { color: PALETTE.cyan });
          lab.queueLabel('2. Ayna', m2x + 0.55, m2y - 0.35, { color: PALETTE.cyan });
          return;
        }

        const tilt = clamp(st.mirrorTilt ?? 45, 30, 60);
        const tubeH = clamp(st.tubeHeight ?? 2.6, 1.8, 3.4);
        const yTop = tubeH * 0.5;
        const yBot = -tubeH * 0.5;
        const alpha = deg2rad(tilt);
        const halfM = 0.86;
        const shaftHalf = 0.68;

        lab.setView(0, 0.05, 11.8, 'm', 6.5);
        lab.setRayPulse(st.pulseT || 0);
        lab.drawStudioBay({ mode: 'optics' });
        lab.drawLabBench(-2.65, -5.8, 5.8, { thickness: 0.34, ticks: false });

        // Opaque brick obstacle wall blocking direct view between upper object and lower observer
        const wallTop = yTop - 0.62;
        const wTL = lab.toScreen(-2.35, wallTop);
        const wBR = lab.toScreen(-1.35, -2.65);
        const wW = Math.max(4, wBR.x - wTL.x);
        const wH = Math.max(4, wBR.y - wTL.y);
        ctx.save();
        const wallGrad = ctx.createLinearGradient(wTL.x, wTL.y, wBR.x, wTL.y);
        wallGrad.addColorStop(0, lab.isDark ? '#475569' : '#94a3b8');
        wallGrad.addColorStop(0.5, lab.isDark ? '#334155' : '#64748b');
        wallGrad.addColorStop(1, lab.isDark ? '#1e293b' : '#475569');
        ctx.fillStyle = wallGrad;
        ctx.strokeStyle = lab.isDark ? '#94a3b8' : '#334155';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(wTL.x, wTL.y, wW, wH, [4, 4, 0, 0]);
        ctx.fill();
        ctx.stroke();

        // Subtle brick course mortar lines
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
        ctx.lineWidth = 1;
        const rows = Math.max(3, Math.floor(wH / 16));
        for (let r = 1; r < rows; r++) {
          const ry = wTL.y + (wH * r) / rows;
          ctx.beginPath();
          ctx.moveTo(wTL.x, ry);
          ctx.lineTo(wBR.x, ry);
          ctx.stroke();
        }
        ctx.restore();
        lab.queueLabel('Engel', -1.85, (wallTop - 2.65) * 0.5, { color: c.textMuted });

        // Faint dashed blocked direct line of sight
        const pEye = lab.toScreen(3.95, yBot);
        const pObjMid = lab.toScreen(-4.15, yTop);
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(pObjMid.x, pObjMid.y);
        ctx.lineTo(pEye.x, pEye.y);
        ctx.stroke();
        ctx.restore();

        // Cutaway Z-shaped brushed aluminum periscope tube housing
        const ptsWorld = [
          [-1.35, yTop + shaftHalf],
          [shaftHalf, yTop + shaftHalf],
          [shaftHalf, yBot + shaftHalf],
          [1.55, yBot + shaftHalf],
          [1.55, yBot - shaftHalf],
          [-shaftHalf, yBot - shaftHalf],
          [-shaftHalf, yTop - shaftHalf],
          [-1.35, yTop - shaftHalf]
        ];
        ctx.save();
        ctx.fillStyle = lab.isDark ? 'rgba(15, 23, 42, 0.62)' : 'rgba(226, 232, 240, 0.62)';
        ctx.strokeStyle = lab.isDark ? '#64748b' : '#475569';
        ctx.lineWidth = 3.2;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ptsWorld.forEach(([wx, wy], i) => {
          const sp = lab.toScreen(wx, wy);
          if (i === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        });
        ctx.closePath();
        ctx.fill();
        // Stroke closed outer metal walls while leaving left inlet & right outlet open
        const drawWall = (aIdx, bIdx) => {
          const pa = lab.toScreen(ptsWorld[aIdx][0], ptsWorld[aIdx][1]);
          const pb = lab.toScreen(ptsWorld[bIdx][0], ptsWorld[bIdx][1]);
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        };
        drawWall(0, 1); drawWall(1, 2); drawWall(2, 3);
        drawWall(4, 5); drawWall(5, 6); drawWall(6, 7);
        ctx.restore();

        // Helper to draw an angled silvered plane mirror segment with dark hatched backing
        const drawTiltedMirror = (cx, cy, angRad, backSide) => {
          const tx = Math.cos(angRad) * halfM;
          const ty = -Math.sin(angRad) * halfM;
          const bx = backSide * Math.sin(angRad) * 0.09;
          const by = backSide * Math.cos(angRad) * 0.09;
          const p1 = lab.toScreen(cx - tx, cy - ty);
          const p2 = lab.toScreen(cx + tx, cy + ty);
          const b1 = lab.toScreen(cx - tx + bx, cy - ty + by);
          const b2 = lab.toScreen(cx + tx + bx, cy + ty + by);
          ctx.save();
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 6.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(b1.x, b1.y);
          ctx.lineTo(b2.x, b2.y);
          ctx.stroke();

          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
          ctx.restore();
        };

        // Upper adjustable mirror (normal facing down-left, backing up-right: backSide = +1)
        drawTiltedMirror(0, yTop, alpha, 1);
        // Lower fixed 45° parallel mirror (normal facing up-right, backing down-left: backSide = -1)
        drawTiltedMirror(0, yBot, Math.PI * 0.25, -1);

        // Upright glowing target arrow object on a high platform left of obstacle
        const objX = -4.15;
        const objHalf = 0.28;
        const pPlatL = lab.toScreen(-4.8, yTop - objHalf - 0.14);
        const pPlatR = lab.toScreen(-3.5, -2.65);
        ctx.save();
        ctx.fillStyle = lab.isDark ? '#1e293b' : '#cbd5e1';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.3;
        ctx.fillRect(pPlatL.x, pPlatL.y, Math.max(4, pPlatR.x - pPlatL.x), Math.max(4, pPlatR.y - pPlatL.y));
        ctx.strokeRect(pPlatL.x, pPlatL.y, Math.max(4, pPlatR.x - pPlatL.x), Math.max(4, pPlatR.y - pPlatL.y));
        ctx.restore();
        lab.drawVector(objX, yTop - objHalf, 0, objHalf * 2, { color: PALETTE.amber, label: '', width: 4.0 });
        lab.queueLabel('Cisim', objX, yTop + objHalf + 0.36, { color: PALETTE.amber });

        for (const [endX, endY] of [[-1.35, yTop], [1.55, yBot]]) {
          const edge = lab.toScreen(endX, endY);
          ctx.save();
          ctx.strokeStyle = '#85c7bd';
          ctx.lineWidth = 2;
          for (const dy of [-0.57, 0.57]) {
            const pin = lab.toScreen(endX, endY + dy);
            ctx.strokeRect(edge.x - 6, pin.y - 4, 12, 8);
          }
          ctx.restore();
        }
        const centerHitsLower = periscopeRay(alpha, tubeH).hitsLower;
        for (const [offset, color] of [[0.20, PALETTE.red], [-0.20, PALETTE.cyan]]) {
          const { first, second, down, exit, hitsLower } = periscopeRay(alpha, tubeH, offset);
          const [hx1, y0] = first;
          lab.drawLightRay(objX, y0, hx1, y0, { color, chevron: true });
          if (hitsLower) {
            const [hx2, hy2] = second;
            lab.drawLightRay(hx1, y0, hx2, hy2, { color, chevron: true });
            const outEnd = clipRaySegment(hx2, hy2, hx2 + exit[0] * 8, hy2 + exit[1] * 8, -5.6, 3.82, -2.55, 3.0);
            lab.drawLightRay(hx2, hy2, outEnd.x, outEnd.y, { color, chevron: true });
          } else {
            const wallHit = clipRaySegment(hx1, y0, hx1 + down[0] * 8, y0 + down[1] * 8,
              -shaftHalf, shaftHalf, yBot - shaftHalf, yTop + shaftHalf);
            lab.drawLightRay(hx1, y0, wallHit.x, wallHit.y, { color, chevron: true });
          }
        }

        // Subtle upright normal guide at upper mirror center
        const nLen = 0.72;
        const pTopC = lab.toScreen(0, yTop);
        const pTopN = lab.toScreen(-Math.sin(alpha) * nLen, yTop - Math.cos(alpha) * nLen);
        ctx.save();
        ctx.strokeStyle = c.axis;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(pTopC.x, pTopC.y);
        ctx.lineTo(pTopN.x, pTopN.y);
        ctx.stroke();
        ctx.restore();

        // Observer eye icon on the right facing the lower exit aperture
        ctx.save();
        ctx.translate(pEye.x, pEye.y);
        ctx.fillStyle = lab.isDark ? '#0f172a' : '#ffffff';
        ctx.strokeStyle = PALETTE.amber;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-15, 0);
        ctx.quadraticCurveTo(2, -13, 18, -6);
        ctx.quadraticCurveTo(2, 13, -15, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(-5, 0, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.arc(-6.2, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        lab.queueLabel('Gözlemci', 4.15, yBot - 0.56, { color: PALETTE.amber });

        // Draggable upper mirror handle to tilt mirror directly on canvas
        const hmx = Math.cos(alpha) * halfM;
        const hmy = yTop - Math.sin(alpha) * halfM;
        lab.registerHandle('periscope_tilt', hmx, hmy, (wx, wy) => {
          const ang = rad2deg(Math.atan2(yTop - wy, Math.max(0.15, wx)));
          st.mirrorTilt = Math.round(clamp(ang, 30, 60));
          if (st.syncUI) st.syncUI();
        }, { radius: 15, color: PALETTE.cyan, hint: `Üst Ayna (${tilt}°)` });

        const aligned = Math.abs(90 - 2 * tilt) <= 1;
        lab.queueLabel(`Üst Ayna (${fmt(tilt, 0)}°)`, 1.72, yTop + 0.35, { color: PALETTE.cyan });
        lab.queueLabel('Alt Ayna (45°)', -1.55, yBot - 0.35, { color: PALETTE.cyan });
        lab.queueLabel(
          aligned ? 'Hizalı Periskop · Düz Görüntü' : (centerHitsLower ? 'Çıkış Işını Sapmış' : 'Ayna Hizası Bozuldu'),
          0.35,
          yTop + shaftHalf + 0.42,
          { color: aligned ? PALETTE.emerald : PALETTE.amber }
        );
        return;
      }

      const showReflection = screen === 'reflection' || screen === 'combined';
      const showImage = screen === 'image' || screen === 'combined';

      // Lazily initialize movable + rotatable laser state
      if (typeof st.laserX !== 'number' || typeof st.laserY !== 'number' || typeof st.laserAim !== 'number') {
        const initRad = deg2rad(st.thetaI || 35);
        st.laserX = Number((-4.2 * Math.cos(initRad)).toFixed(2));
        st.laserY = Number((4.2 * Math.sin(initRad)).toFixed(2));
        st.laserAim = -initRad;
        st._lastThetaI = st.thetaI || 35;
        st._laserMoved = false;
      }

      // Keep thetaI slider / presets synced with laserAim
      const sliderTheta = st.thetaI ?? 35;
      if (sliderTheta !== st._lastThetaI) {
        const rad = deg2rad(sliderTheta);
        if (!st._laserMoved) {
          st.laserX = Number((-4.2 * Math.cos(rad)).toFixed(2));
          st.laserY = Number((4.2 * Math.sin(rad)).toFixed(2));
          st.laserAim = -rad;
        } else {
          const sign = st.laserAim > 0 ? 1 : -1;
          st.laserAim = sign * rad;
        }
        st._lastThetaI = sliderTheta;
      }

      const beamHeight = Math.max(Math.abs(st.laserY), 4.2 * Math.sin(deg2rad(sliderTheta)));
      lab.setView(0, 0.05, 12.0, 'm', showReflection ? Math.max(6.6, 2 * beamHeight + 0.7) : 6.6);
      lab.setRayPulse(st.pulseT || 0);
      lab.drawStudioBay({ mode: 'optics' });

      // Optical bench rail at bottom + end-stop bumpers & leveling feet
      lab.drawLabBench(-2.55, -5.8, 5.8, { thickness: 0.34, ticks: true });
      drawOpticalRailHardware(lab, -2.55, -5.8, 5.8, 0.34);

      // Recessed translucent laboratory goniometer protractor arc centered on mirror midpoint
      {
        const pOrg = lab.toScreen(0, 0);
        const rGon = clamp(lab.scale * 1.65, 52, 118);
        ctx.save();
        ctx.fillStyle = lab.isDark ? 'rgba(56, 189, 248, 0.045)' : 'rgba(15, 107, 99, 0.04)';
        ctx.strokeStyle = lab.isDark ? 'rgba(148, 163, 184, 0.26)' : 'rgba(71, 85, 105, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(pOrg.x, pOrg.y, rGon, Math.PI * 0.5, Math.PI * 1.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(pOrg.x, pOrg.y, rGon - 9, Math.PI * 0.5, Math.PI * 1.5);
        ctx.stroke();
        for (let deg = -85; deg <= 85; deg += 5) {
          const radG = Math.PI + (deg * Math.PI) / 180;
          const maj = deg % 30 === 0;
          const mid = deg % 15 === 0;
          const len = maj ? 9 : mid ? 6 : 3;
          ctx.strokeStyle = lab.isDark
            ? (maj ? 'rgba(203, 213, 225, 0.46)' : 'rgba(148, 163, 184, 0.22)')
            : (maj ? 'rgba(51, 65, 85, 0.46)' : 'rgba(71, 85, 105, 0.22)');
          ctx.beginPath();
          ctx.moveTo(pOrg.x + Math.cos(radG) * (rGon - len), pOrg.y + Math.sin(radG) * (rGon - len));
          ctx.lineTo(pOrg.x + Math.cos(radG) * rGon, pOrg.y + Math.sin(radG) * rGon);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (showImage) {
        const baseY = -2.23;
        ctx.save();
        ctx.strokeStyle = '#a9c8bf';
        ctx.fillStyle = '#a9c8bf';
        ctx.font = '650 10px system-ui';
        ctx.textAlign = 'center';
        ctx.beginPath();
        for (let mark = -9; mark <= 9; mark++) {
          const tick = lab.toScreen(mark / 2, baseY);
          const major = mark % 2 === 0;
          ctx.moveTo(tick.x, tick.y);
          ctx.lineTo(tick.x, tick.y - (major ? 9 : 4));
          if (major) ctx.fillText(`${Math.abs(mark / 2)}`, tick.x, tick.y + 12);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Optical axis / Normal at y = 0
      const pNL = lab.toScreen(-5.8, 0);
      const pNR = lab.toScreen(5.8, 0);
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(pNL.x, pNL.y);
      ctx.lineTo(pNR.x, pNR.y);
      ctx.stroke();
      ctx.restore();
      lab.queueLabel('Normal', -4.8, 0.25, { color: c.textMuted });

      // Photorealistic Vertical Plane Mirror at x = 0 with silvered glass & optical rail carrier
      lab.drawPhotorealisticMirror(0, 0.24, 5.3, 'plane', { benchY: -2.55 });

      // 1. REFLECTION SCREEN (Movable + Rotatable Laser, Exact Ray-Mirror Intersection & Angle Arcs)
      if (showReflection) {
        const sx = st.laserX;
        const sy = st.laserY;
        const aim = st.laserAim;
        const dx = Math.cos(aim);
        const dy = Math.sin(aim);
        const mirrorYMin = 0.24 - 5.3 * 0.5;
        const mirrorYMax = 0.24 + 5.3 * 0.5;
        const tHit = dx > 1e-4 ? (0 - sx) / dx : -1;
        const yHit = tHit > 0 ? sy + tHit * dy : NaN;
        const hitsMirror = tHit > 0 && yHit >= mirrorYMin && yHit <= mirrorYMax;

        if (hitsMirror) {
          // Local normal dashed line at hit point (0, yHit) when displaced from y = 0
          if (Math.abs(yHit) > 0.08) {
            const pLocL = lab.toScreen(-4.8, yHit);
            const pLocR = lab.toScreen(1.8, yHit);
            ctx.save();
            ctx.strokeStyle = c.axis;
            ctx.lineWidth = 1.4;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.moveTo(pLocL.x, pLocL.y);
            ctx.lineTo(pLocR.x, pLocR.y);
            ctx.stroke();
            ctx.restore();
            lab.queueLabel('Normal', -4.2, yHit + 0.24, { color: c.textMuted });
          }

          // Incident & reflected laser rays obeying theta_r = theta_i
          lab.drawLightRay(sx, sy, 0, yHit, { color: PALETTE.red, chevron: true });
          const refEnd = clipRaySegment(0, yHit, -dx * 12, yHit + dy * 12, -5.8, 0, -2.5, 3.8);
          lab.drawLightRay(0, yHit, refEnd.x, refEnd.y, { color: PALETTE.red, chevron: true });

          // Angle arcs theta_i and theta_r at (0, yHit)
          const incRad = Math.abs(aim);
          const incDeg = Math.round(rad2deg(incRad));
          if (incDeg >= 3) {
            if (dy <= 0) {
              lab.drawAngleArc(0, yHit, 1.2, Math.PI - incRad, Math.PI, `θᵢ = ${incDeg}°`, PALETTE.amber);
              lab.drawAngleArc(0, yHit, 1.2, Math.PI, Math.PI + incRad, `θᵣ = ${incDeg}°`, PALETTE.emerald);
            } else {
              lab.drawAngleArc(0, yHit, 1.2, Math.PI, Math.PI + incRad, `θᵢ = ${incDeg}°`, PALETTE.amber);
              lab.drawAngleArc(0, yHit, 1.2, Math.PI - incRad, Math.PI, `θᵣ = ${incDeg}°`, PALETTE.emerald);
            }
          }
        } else {
          // Aimed past mirror edge — let beam pass straight cleanly
          const passEnd = clipRaySegment(sx, sy, sx + dx * 14, sy + dy * 14, -5.8, 5.8, -2.5, 3.8);
          lab.drawLightRay(sx, sy, passEnd.x, passEnd.y, { color: PALETTE.red, chevron: true });
        }

        // Anodized laser diode emitter housing at (sx, sy) pointing along aim
        lab.drawLaserHousing(sx, sy, aim, PALETTE.red);

        // Second handle 1.4 world units ahead along the beam for smooth angle rotation
        const aimDist = 1.4;
        const ax = sx + aimDist * dx;
        const ay = sy + aimDist * dy;
        drawLaserAimCue(lab, ax, ay, aim, PALETTE.red);

        // Drag handle 1: Move laser position in front of mirror
        lab.registerHandle('laser_pos', sx, sy, (wx, wy) => {
          st.laserX = Number(clamp(wx, -5.3, -0.7).toFixed(2));
          st.laserY = Number(clamp(wy, -2.15, 3.0).toFixed(2));
          st._laserMoved = true;
          if (st.syncUI) st.syncUI();
        }, { radius: 18, color: PALETTE.red, hint: 'Lazeri Taşı' });

        // Drag handle 2: Rotate beam direction
        lab.registerHandle('laser_aim', ax, ay, (wx, wy) => {
          const nextAim = clamp(Math.atan2(wy - st.laserY, wx - st.laserX), -deg2rad(75), deg2rad(75));
          st.laserAim = nextAim;
          const deg = Math.round(clamp(Math.abs(rad2deg(nextAim)), 5, 75));
          st.thetaI = deg;
          st._lastThetaI = deg;
          if (st.syncUI) st.syncUI();
        }, { radius: 14, color: PALETTE.amber, hint: 'Açıyı Döndür' });
      }

      // 2. IMAGE FORMATION SCREEN (Glowing Candle, Virtual Candle, Clean Symmetric Rays)
      if (showImage) {
        const dObj = st.dObj || 2.8;
        const hObj = st.hObj || 1.5;
        const xObj = -dObj;
        const xImg = dObj;

        // Glowing wax candle object at -dObj and ethereal Virtual Image at +dObj
        drawOpticalArrow(lab, xObj, hObj, { color: PALETTE.amber, label: 'Cisim', benchY: -2.55, time: st.t || 0 });
        drawOpticalArrow(lab, xImg, hObj, { color: PALETTE.violet, dashed: true, label: 'Sanal Görüntü', time: st.t || 0 });

        // Keep combined mode uncluttered: show the interactive laser without extra overlapping image rays
        const imgRayMode = screen === 'combined' ? 'none' : (st.imageRays || 'two');
        if (imgRayMode === 'one' || imgRayMode === 'two') {
          // Ray 1 hits the optical center. Its dashed extension points toward the image tip.
          const midY = 0;
          lab.drawLightRay(xObj, hObj, 0, midY, { color: PALETTE.cyan, chevron: true });
          const slope = hObj / dObj;
          lab.drawLightRay(0, midY, -dObj * 0.95, -slope * dObj * 0.95, { color: PALETTE.cyan, chevron: true });
          lab.drawLightRay(0, midY, xImg, hObj, { color: PALETTE.violet, dashed: true });
        }
        if (imgRayMode === 'two') {
          // Ray 2 hits the upper half of the mirror
          const midY2 = hObj * 0.5;
          lab.drawLightRay(xObj, hObj, 0, midY2, { color: PALETTE.amber, chevron: true });
          const slope2 = (hObj - midY2) / dObj;
          lab.drawLightRay(0, midY2, -dObj * 0.95, midY2 - slope2 * dObj * 0.95, { color: PALETTE.amber, chevron: true });
          lab.drawLightRay(0, midY2, xImg, hObj, { color: PALETTE.violet, dashed: true });
        }

        // Drag handle on object tip (adjusts object distance dObj and object height hObj)
        lab.registerHandle('obj', xObj, hObj, (wx, wy) => {
          st.dObj = Number(clamp(-wx, 1.0, 4.5).toFixed(1));
          st.hObj = Number(clamp(wy, 0.6, 2.2).toFixed(1));
          if (st.syncUI) st.syncUI();
        }, { radius: 16, color: PALETTE.amber, hint: 'Cisim' });

      }
    },
    measure(st) {
      const screen = st.activeScreen || 'reflection';
      const thetaI = st.thetaI || 35;
      const dObj = st.dObj || 2.8;
      const hObj = st.hObj || 1.5;

      if (screen === 'periscope') {
        if (st.modelScenario === 'corner') {
          const phiDeg = clamp(st.cornerAngle ?? 90, 60, 120);
          const turnDeg = Math.abs(360 - 2 * phiDeg);
          const isRetro = Math.abs(phiDeg - 90) <= 1;
          const status = isRetro ? 'Paralel Geri Yansıma' : 'Açılı Yansıma';
          return {
            metrics: [
              { label: 'Aynalar Arası Açı', value: fmt(phiDeg, 0), unit: '°' },
              { label: 'Toplam Sapma', value: fmt(turnDeg, 0), unit: '°' },
              { label: 'Gelme Açısı', value: fmt(st.thetaI ?? 35, 0), unit: '°' },
              { label: 'Model Durumu', value: status, unit: '' }
            ],
            headers: ['Ayna Açısı (°)', 'Toplam Sapma (°)', 'Durum'],
            row: [fmt(phiDeg, 0), fmt(turnDeg, 0), status],
            plot: {
              title: 'Toplam Sapma – Ayna Açısı',
              xLabel: 'Aynalar Arası Açı (°)',
              yLabel: 'Sapma (°)',
              xMin: 60,
              xMax: 120,
              yMin: 100,
              yMax: 260,
              color: PALETTE.emerald,
              curveFn: (ang) => 360 - 2 * ang,
              point: { x: phiDeg, y: turnDeg }
            }
          };
        }
        const tilt = clamp(st.mirrorTilt ?? 45, 30, 60);
        const tubeH = clamp(st.tubeHeight ?? 2.6, 1.8, 3.4);
        const { hitsLower } = periscopeRay(deg2rad(tilt), tubeH);
        const devDeg = Math.abs(90 - 2 * tilt);
        const status = devDeg <= 1 ? 'Hizalı · Düz' : (hitsLower ? 'Sapmış Görüş' : 'Duvara Çarpıyor');
        return {
          metrics: [
            { label: 'Üst Ayna Eğimi', value: fmt(tilt, 0), unit: '°' },
            { label: 'Alt Ayna Eğimi', value: '45', unit: '°' },
            { label: 'Çıkış Sapması', value: fmt(devDeg, 0), unit: '°' },
            { label: 'Periskop Yüksekliği', value: fmt(tubeH, 1), unit: 'm' },
            { label: 'Görüş Durumu', value: status, unit: '' }
          ],
          headers: ['Üst Ayna (°)', 'Alt Ayna (°)', 'Yükseklik (m)', 'Sapma (°)', 'Durum'],
          row: [fmt(tilt, 0), '45', fmt(tubeH, 1), fmt(devDeg, 0), status],
          plot: {
            title: 'Çıkış Sapması – Üst Ayna Eğimi',
            xLabel: 'Üst Ayna (°)',
            yLabel: 'Sapma (°)',
            xMin: 30,
            xMax: 60,
            yMin: 0,
            yMax: 35,
            color: PALETTE.cyan,
            curveFn: (ang) => Math.abs(90 - 2 * ang),
            point: { x: tilt, y: devDeg }
          }
        };
      } else if (screen === 'reflection') {
        return {
          metrics: [
            { label: 'Gelme Açısı', value: fmt(thetaI, 0), unit: '°' },
            { label: 'Yansıma Açısı', value: fmt(thetaI, 0), unit: '°' },
            { label: 'Normal Açısı', value: '90', unit: '°' },
            { label: 'Açı Durumu', value: 'Eşit Açılar', unit: '' }
          ],
          headers: ['θᵢ (°)', 'θᵣ (°)', 'Durum'],
          row: [fmt(thetaI, 0), fmt(thetaI, 0), 'Eşit Açılar'],
          plot: {
            title: 'Yansıma – Gelme Açısı',
            xLabel: 'θᵢ (°)',
            yLabel: 'θᵣ (°)',
            xMin: 0,
            xMax: 80,
            yMin: 0,
            yMax: 80,
            color: PALETTE.red,
            curveFn: (ang) => ang,
            point: { x: thetaI, y: thetaI }
          }
        };
      } else if (screen === 'image') {
        return {
          metrics: [
            { label: 'Cisim Uzaklığı', value: fmt(dObj, 2), unit: 'm' },
            { label: 'Görüntü Uzaklığı', value: fmt(dObj, 2), unit: 'm' },
            { label: 'Cisim / Görüntü', value: `${fmt(hObj, 2)} / ${fmt(hObj, 2)}`, unit: 'm' },
            { label: 'Görüntü Niteliği', value: 'Sanal, Düz, 1×', unit: '' }
          ],
          headers: ['dₒ (m)', 'dᵢ (m)', 'hₒ (m)', 'hᵢ (m)', 'Büyütme'],
          row: [fmt(dObj, 2), fmt(dObj, 2), fmt(hObj, 2), fmt(hObj, 2), '1.00× (Aynı Boy)'],
          plot: {
            title: 'Görüntü – Cisim Uzaklığı',
            xLabel: 'dₒ (m)',
            yLabel: 'dᵢ (m)',
            xMin: 0.5,
            xMax: 5.0,
            yMin: 0.5,
            yMax: 5.0,
            color: PALETTE.violet,
            curveFn: (d) => d,
            point: { x: dObj, y: dObj }
          }
        };
      } else {
        return {
          metrics: [
            { label: 'Gelme / Yansıma', value: `${fmt(thetaI, 0)}° / ${fmt(thetaI, 0)}°`, unit: '' },
            { label: 'Cisim Uzaklığı', value: fmt(dObj, 2), unit: 'm' },
            { label: 'Görüntü Uzaklığı', value: fmt(dObj, 2), unit: 'm' },
            { label: 'Görüntü Niteliği', value: 'Sanal, Düz, 1×', unit: '' }
          ],
          headers: ['θᵢ (°)', 'θᵣ (°)', 'dₒ (m)', 'dᵢ (m)', 'hₒ (m)', 'hᵢ (m)'],
          row: [fmt(thetaI, 0), fmt(thetaI, 0), fmt(dObj, 2), fmt(dObj, 2), fmt(hObj, 2), fmt(hObj, 2)],
          plot: {
            title: 'Yansıma – Gelme Açısı',
            xLabel: 'θᵢ (°)',
            yLabel: 'θᵣ (°)',
            xMin: 0,
            xMax: 80,
            yMin: 0,
            yMax: 80,
            color: PALETTE.red,
            curveFn: (ang) => ang,
            point: { x: thetaI, y: thetaI }
          }
        };
      }
    }
  },

  /* =========================================================================
   * FİZ.11.3.4 — Küresel Aynalarda (Çukur / Tümsek) Özel Işınlar ve Görüntü
   * ========================================================================= */
  {
    code: 'FİZ.11.3.4',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    supports3D: true,
    title: 'Küresel Aynalarda Odak ve Görüntü',
    skill: 'FBAB9 • Optik Modelleme',
    outcome: 'Çukur ve tümsek aynaların tepe noktası, odak noktası ve merkezini ışın gözlemleriyle belirler; özel ışınlar ve görüntü oluşumunu analiz eder.',
    context: 'Lazer ışınıyla çukur ve tümsek aynanın temel noktalarını (T, F, M) keşfetme; teleskop, makyaj ve araç yan aynalarında görüntü deneyi.',
    screens: [
      {
        id: 'rays',
        label: '1. Nokta Keşfi ve Özel Işınlar',
        icon: '🔦',
        kicker: 'TYMM KEŞİF DÜZENEĞİ',
        desc: 'Lazeri taşıyıp döndürerek tepe noktası (T), odak noktası (F) ve merkezi (M) kendiniz bulun; özel ışınları karmaşa olmadan tek tek inceleyin.'
      },
      {
        id: 'image',
        label: '2. Görüntü Oluşumu',
        icon: '🕯️',
        kicker: 'DENEY TASARIMI',
        desc: 'Mumu merkez dışından odağa ve ayna önüne sürükleyerek gerçek-ters ve sanal-düz görüntü oluşumunu yalın ışınlarla gözlemleyin.'
      },
      {
        id: 'combined',
        label: '3. Serbest Lazer ve Görüntü',
        icon: '🔬',
        kicker: 'ETKİLEŞİMLİ DENEY',
        desc: 'Cisim-görüntü düzeneği üzerinde taşınabilir ve döndürülebilir lazerle dilediğiniz ışının izlediği yolu test edin.'
      }
    ],
    steps: [
      'Tahmin Et: Çukur ayna her zaman büyük ve düz görüntü mü oluşturur? Cisim odağın dışından içine geçtiğinde görüntü nasıl değişir?',
      'Gözle: Önce ışın çizimlerini incele; sonra çukur ve tümsek aynalarda cisim uzaklığını merkez ve odağa göre kaydırarak görüntü özelliklerini kaydet.',
      'Açıkla: Çukur aynada gerçek–ters ile sanal–düz görüntü arasındaki geçiş sınırını ve tümsek aynanın daima nasıl görüntü verdiğini açıkla.'
    ],
    misconception: 'Çukur aynanın her zaman büyütülmüş ve düz görüntü verdiği sanılır. Oysa cisim odak dışındayken çukur ayna gerçek ve ters görüntü oluşturur.',
    boundary: 'Paraksiyel (ince açıklık) yaklaşımı geçerlidir; küresel sapma ihmal edilir.',
    legend: [
      { screen: 'rays', color: PALETTE.emerald, label: 'Etkileşimli Lazer' },
      { screen: 'rays', color: PALETTE.amber, label: 'Öğrenci İşaretçisi (T, F, M)' },
      { screen: 'rays', color: PALETTE.red, label: 'Özel Işın' },
      { screen: 'image', color: PALETTE.amber, label: 'Cisim' },
      { screen: 'image', color: PALETTE.emerald, label: 'Gerçek Görüntü' },
      { screen: 'image', color: PALETTE.violet, label: 'Sanal Görüntü' }
    ],
    controls: [
      {
        id: 'mirrorType',
        label: 'Ayna Türü',
        type: 'select',
        default: 'concave',
        options: [
          { value: 'concave', label: 'Çukur Ayna' },
          { value: 'convex', label: 'Tümsek Ayna' }
        ]
      },
      {
        id: 'pointMode',
        visibleWhen: st => st.activeScreen !== 'combined',
        screen: 'rays',
        label: 'T, F, M Noktaları',
        type: 'select',
        default: 'discover',
        options: [
          { value: 'discover', label: 'Keşif (Öğrenci İşaretler)' },
          { value: 'reveal', label: 'Rehber (Noktaları Göster)' }
        ]
      },
      {
        id: 'rayMode',
        visibleWhen: st => st.activeScreen !== 'combined',
        screen: 'rays',
        label: 'Işın Seçimi',
        type: 'select',
        default: 'laser',
        options: [
          { value: 'laser', label: 'Yalnızca Etkileşimli Lazer' },
          { value: 'parallel', label: '1. Paralel Işın' },
          { value: 'focus', label: '2. Odak Işını' },
          { value: 'center', label: '3. Merkez Işını' },
          { value: 'vertex', label: '4. Tepe Noktası Işını' },
          { value: 'all', label: 'Tüm Özel Işınlar' }
        ]
      },
      { id: 'f', label: 'Odak Uzaklığı', min: 1.0, max: 3.0, step: 0.2, default: 2.0, unit: 'm' },
      { id: 'rayH', screen: 'rays', label: 'Işın Yüksekliği', min: 0.6, max: 2.1, step: 0.1, default: 1.4, unit: 'm' },
      {
        id: 'imageRays',
        visibleWhen: st => st.activeScreen !== 'combined',
        screen: 'image',
        label: 'Görüntü Işınları',
        type: 'select',
        default: 'two',
        options: [
          { value: 'one', label: '1. Işın (Paralel → F)' },
          { value: 'two', label: '2 Temel Işın (Kesişim)' },
          { value: 'three', label: '3 Özel Işın (Doğrulama)' },
          { value: 'laser', label: 'Serbest Lazer + 1. Işın' },
          { value: 'none', label: 'Yalnızca Cisim ve Görüntü' }
        ]
      },
      { id: 'dObj', screen: 'image', label: 'Cisim Uzaklığı', min: 0.6, max: 6.8, step: 0.1, default: 4.8, unit: 'm' },
      { id: 'hObj', screen: 'image', label: 'Cisim Boyu', min: 0.5, max: 2.0, step: 0.1, default: 1.3, unit: 'm' },
      { id: 'dScreen', screen: 'image', label: 'Perde Konumu', min: 0.6, max: 6.8, step: 0.1, default: 3.4, unit: 'm' }
    ],
    presets: [
      { screen: 'rays', targetScreen: 'rays', label: 'Çukur · Keşif', values: { mirrorType: 'concave', pointMode: 'discover', rayMode: 'laser', f: 2.0 } },
      { screen: 'rays', targetScreen: 'rays', label: 'Tümsek · Keşif', values: { mirrorType: 'convex', pointMode: 'discover', rayMode: 'laser', f: 2.2 } },
      { screen: 'rays', targetScreen: 'rays', label: 'Paralel Işın', values: { mirrorType: 'concave', pointMode: 'reveal', rayMode: 'parallel', f: 2.0, rayH: 1.4 } },
      { screen: 'image', label: 'Çukur: Merkez Dışı', values: { mirrorType: 'concave', f: 2.0, dObj: 5.4, hObj: 1.3, imageRays: 'two' } },
      { screen: 'image', label: 'Çukur: Odak–Merkez', values: { mirrorType: 'concave', f: 2.0, dObj: 3.0, hObj: 1.2, imageRays: 'two' } },
      { screen: 'image', label: 'Çukur: Odak İçi', values: { mirrorType: 'concave', f: 2.2, dObj: 1.3, hObj: 1.1, imageRays: 'two' } },
      { screen: 'image', label: 'Tümsek Ayna', values: { mirrorType: 'convex', f: 2.2, dObj: 3.6, hObj: 1.5, imageRays: 'two' } }
    ],
    probe: {
      question: 'Odak uzaklığı belirli bir çukur aynanın önüne yerleştirilen cismin görüntüsünün SANAL ve DÜZ oluşması için cisim nereye konulmalıdır?',
      options: [
        'Tam Merkez noktasına',
        'Merkez (M) dışına',
        'Odak ile Merkez arasına',
        'Odak ile Tepe noktası arasına'
      ],
      correct: 3,
      explanation: 'Cisim odak ile tepe noktası arasındayken yansıyan ışınlar aynanın önünde kesişmez; ayna arkasındaki uzantıları kesişerek sanal, düz ve büyük görüntü oluşturur.'
    },
    init(st) {
      st.laserX = -5.6;
      st.laserY = st.rayH ?? 1.4;
      st.laserAim = 0;
      st.pinT = -1.1;
      st.pinF = -3.3;
      st.pinM = -5.4;
      st.pulseT = 0;
    },
    onControlChange(st, id) {
      if (id === 'rayH') st.laserY = st.rayH;
    },
    update(st, dt) { st.pulseT = (st.pulseT || 0) + clamp(dt || 0, 0, 0.05); },
    render2D(lab, st) {
      lab.setView(-0.8, 0, 14.5);
      lab.setRayPulse(st.pulseT || 0);
      lab.drawStudioBay({ mode: 'optics' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const screen = st.activeScreen || 'rays';
      const isRays = screen === 'rays';
      const isImage = screen === 'image';
      const isCombined = screen === 'combined';

      const isConcave = st.mirrorType === 'concave';
      const fEff = isConcave ? st.f : -st.f;
      const dObj = st.dObj || 4.8;
      const hObj = st.hObj || 1.3;
      const opt = solveOptics(fEff, dObj, hObj);
      const fx = isConcave ? -st.f : st.f;
      const mx = fx * 2;
      const discoverMode = isRays && (st.pointMode || 'discover') === 'discover';

      // Graduated optical bench rail + end-stop bumpers, leveling feet & mirror top retention clasp
      lab.drawLabBench(-3.0, -7.8, 6.5, { thickness: 0.38, ticks: true });
      drawOpticalRailHardware(lab, -3.0, -7.8, 6.5, 0.38);
      const datumLeft = lab.toScreen(-7.2, -2.76);
      const datumRight = lab.toScreen(6.1, -2.76);
      ctx.save();
      ctx.fillStyle = '#304e55';
      ctx.fillRect(datumLeft.x, datumLeft.y - 7, datumRight.x - datumLeft.x, 14);
      ctx.strokeStyle = '#bccbbf';
      ctx.beginPath();
      for (let mark = -14; mark <= 12; mark++) {
        const tick = lab.toScreen(mark / 2, -2.76);
        ctx.moveTo(tick.x, tick.y + 6);
        ctx.lineTo(tick.x, tick.y - (mark % 2 === 0 ? 5 : 1));
      }
      ctx.stroke();
      ctx.restore();
      if (!discoverMode) {
        ctx.save();
        for (const [markX, colM] of [[fx, '#22d3ee'], [mx, '#60a5fa']]) {
          if (markX >= -7.4 && markX <= 6.1) {
            const pm = lab.toScreen(markX, -3.0);
            ctx.fillStyle = '#334155';
            ctx.strokeStyle = colM;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(pm.x - 6, pm.y - 6, 12, 6, [2, 2, 0, 0]);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = colM;
            ctx.beginPath(); ctx.arc(pm.x, pm.y - 3, 1.5, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.restore();
      }

      // Optical axis
      const pL = lab.toScreen(-7.8, 0);
      const pR = lab.toScreen(6.5, 0);
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pL.x, pL.y);
      ctx.lineTo(pR.x, pR.y);
      ctx.stroke();
      ctx.restore();

      // Photorealistic silvered spherical mirror + anodized top/bottom gimbal retention jaw caps
      lab.drawPhotorealisticMirror(0, 0, 5.5, isConcave ? 'concave' : 'convex', { benchY: -3.0 });
      {
        const pMTop = lab.toScreen(0, 2.77);
        const pMBot = lab.toScreen(0, -2.77);
        ctx.save();
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.roundRect(pMTop.x - 8, pMTop.y - 5, 16, 8, 2);
        ctx.roundRect(pMBot.x - 9, pMBot.y - 3, 18, 8, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#eab308';
        ctx.fillRect(pMTop.x - 2.5, pMTop.y - 9, 5, 4.2);
        ctx.restore();
      }

      // Key optical points: Student Discovery Pins vs Revealed Guide Points
      if (discoverMode) {
        if (typeof st.pinT !== 'number') st.pinT = -1.1;
        if (typeof st.pinF !== 'number') st.pinF = isConcave ? -3.3 : 1.0;
        if (typeof st.pinM !== 'number') st.pinM = isConcave ? -5.4 : 3.2;

        const tol = 0.24;
        const foundT = Math.abs(st.pinT - 0) <= tol;
        const foundF = Math.abs(st.pinF - fx) <= tol;
        const foundM = Math.abs(st.pinM - mx) <= tol;

        const dispT = foundT ? 0 : st.pinT;
        const dispF = foundF ? fx : st.pinF;
        const dispM = foundM ? mx : st.pinM;

        drawStudentPin(lab, dispT, 'T', foundT, PALETTE.amber);
        drawStudentPin(lab, dispF, 'F', foundF, PALETTE.cyan);
        drawStudentPin(lab, dispM, 'M', foundM, PALETTE.blue);

        lab.registerHandle('pin_T', dispT, -0.78, (wx) => {
          const snapped = Math.abs(wx - 0) <= tol ? 0 : clamp(wx, -7.2, 5.8);
          st.pinT = Number(snapped.toFixed(2));
          if (st.syncUI) st.syncUI();
        }, { radius: 16, color: foundT ? PALETTE.emerald : PALETTE.amber, hint: 'Tepe Noktası (T)' });

        lab.registerHandle('pin_F', dispF, -0.78, (wx) => {
          const snapped = Math.abs(wx - fx) <= tol ? fx : clamp(wx, -7.2, 5.8);
          st.pinF = Number(snapped.toFixed(2));
          if (st.syncUI) st.syncUI();
        }, { radius: 16, color: foundF ? PALETTE.emerald : PALETTE.cyan, hint: 'Odak Noktası (F)' });

        lab.registerHandle('pin_M', dispM, -0.78, (wx) => {
          const snapped = Math.abs(wx - mx) <= tol ? mx : clamp(wx, -7.2, 5.8);
          st.pinM = Number(snapped.toFixed(2));
          if (st.syncUI) st.syncUI();
        }, { radius: 16, color: foundM ? PALETTE.emerald : PALETTE.blue, hint: 'Merkez (M)' });
      } else {
        drawFocalPoint(lab, 0, 'T', PALETTE.emerald);
        drawFocalPoint(lab, fx, 'F', PALETTE.cyan);
        drawFocalPoint(lab, mx, 'M', PALETTE.blue);

        lab.registerHandle('focal_point', fx, 0, (wx) => {
          const newF = clamp(Math.abs(wx), 1.0, 3.0);
          st.f = Number(newF.toFixed(1));
          if (st.syncUI) st.syncUI();
        }, { radius: 14, color: PALETTE.cyan, hint: 'F Odağı' });
      }

      // Helper: Interactive movable + rotatable laser pointer
      const drawInteractiveMirrorLaser = () => {
        const { x: lsx, y: lsy, aim: laim, dx: ldx, dy: ldy, hit: lyHit, reachesMirror, rdx, rdy } =
          freeMirrorLaser(st, fEff);
        if (reachesMirror) {
          // Show dashed local normal toward M only in Guide (reveal) mode so Discovery mode doesn't spoil M
          if (!discoverMode) {
            const nxRaw = isConcave ? -2 * st.f : 2 * st.f;
            const nyRaw = -lyHit;
            const nLen = Math.hypot(nxRaw, nyRaw) || 1;
            const nEnd = clipRaySegment(0, lyHit, (nxRaw / nLen) * 4.2, lyHit + (nyRaw / nLen) * 4.2, -7.5, 6.0, -2.9, 3.4);
            const pH = lab.toScreen(0, lyHit);
            const pN = lab.toScreen(nEnd.x, nEnd.y);
            ctx.save();
            ctx.strokeStyle = c.axis;
            ctx.lineWidth = 1.2;
            ctx.globalAlpha = 0.55;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.moveTo(pH.x, pH.y);
            ctx.lineTo(pN.x, pN.y);
            ctx.stroke();
            ctx.restore();
          }

          // Incident laser ray
          lab.drawLightRay(lsx, lsy, 0, lyHit, { color: PALETTE.emerald, chevron: true });

          // Reflected laser ray
          const refEnd = clipRaySegment(0, lyHit, rdx * 16, lyHit + rdy * 16, -7.8, 0, -2.9, 3.5);
          lab.drawLightRay(0, lyHit, refEnd.x, refEnd.y, { color: PALETTE.emerald, chevron: true });

          // Dashed virtual back-extension behind convex mirror (or diverging reflection)
          if (!isConcave) {
            const virtEnd = clipRaySegment(0, lyHit, -rdx * 10, lyHit - rdy * 10, 0, 6.2, -2.9, 3.5);
            lab.drawLightRay(0, lyHit, virtEnd.x, virtEnd.y, { color: PALETTE.violet, dashed: true });
          }
        } else {
          const passEnd = clipRaySegment(lsx, lsy, lsx + ldx * 16, lsy + ldy * 16, -7.8, 6.4, -2.9, 3.5);
          lab.drawLightRay(lsx, lsy, passEnd.x, passEnd.y, { color: PALETTE.emerald, chevron: true });
        }

        lab.drawLaserHousing(lsx, lsy, laim, PALETTE.emerald);
        const lAimDist = 1.4;
        const lax = lsx + lAimDist * ldx;
        const lay = lsy + lAimDist * ldy;
        drawLaserAimCue(lab, lax, lay, laim, PALETTE.emerald);

        lab.registerHandle('laser_pos', lsx, lsy, (wx, wy) => {
          st.laserX = Number(clamp(wx, -7.2, -0.8).toFixed(2));
          st.laserY = Number(clamp(wy, -2.4, 2.5).toFixed(2));
          if (st.syncUI) st.syncUI();
        }, { radius: 18, color: PALETTE.emerald, hint: 'Lazeri Taşı' });

        lab.registerHandle('laser_aim', lax, lay, (wx, wy) => {
          const rawAngle = Math.atan2(wy - st.laserY, wx - st.laserX);
          // Gentle magnetic snap to 0° (parallel to axis) within 2.5° so students can easily test parallel rays!
          const snapped = Math.abs(rawAngle) < deg2rad(2.5) ? 0 : rawAngle;
          st.laserAim = clamp(snapped, -deg2rad(70), deg2rad(70));
          if (st.syncUI) st.syncUI();
        }, { radius: 14, color: PALETTE.amber, hint: 'Açıyı Döndür' });
      };

      // 1. SCREEN 1: DISCOVERY & SINGLE SPECIAL RAYS (ZERO SPAGHETTI!)
      if (isRays) {
        const rayMode = st.rayMode || 'laser';
        const ySpan = st.rayH || 1.4;
        const showSpecial = (k) => rayMode === k || rayMode === 'all';

        if (rayMode === 'laser') {
          drawInteractiveMirrorLaser();
        }

        // Special Ray 1: Parallel to optical axis (clean single ray or top/bottom pair)
        if (showSpecial('parallel')) {
          const heights = rayMode === 'parallel' ? [ySpan, -ySpan] : [ySpan];
          heights.forEach((yh) => {
            lab.drawLightRay(-7.2, yh, 0, yh, { color: PALETTE.red, chevron: true });
            if (isConcave) {
              const tEnd = 7.0 / Math.max(0.4, st.f);
              lab.drawLightRay(0, yh, -st.f * tEnd, yh - yh * tEnd, { color: PALETTE.red, chevron: true });
            } else {
              const tEnd = 5.6 / Math.max(0.4, st.f);
              lab.drawLightRay(0, yh, -st.f * tEnd, yh + yh * tEnd, { color: PALETTE.red, chevron: true });
              lab.drawLightRay(0, yh, st.f, 0, { color: PALETTE.violet, dashed: true });
            }
          });
          lab.registerHandle('ray_aperture', -5.2, ySpan, (wx, wy) => {
            st.rayH = Number(clamp(Math.abs(wy), 0.6, 2.1).toFixed(2));
            if (st.syncUI) st.syncUI();
          }, { radius: 14, color: PALETTE.red, hint: 'Işın Yüksekliği' });
        }

        // Special Ray 2: Through / toward Focus F -> reflects parallel
        if (showSpecial('focus')) {
          const yHit = -1.2;
          if (isConcave) {
            const slope = yHit / st.f;
            const sy = slope * (-6.4 + st.f);
            lab.drawLightRay(-6.4, sy, 0, yHit, { color: PALETTE.emerald, chevron: true });
            lab.drawLightRay(0, yHit, -7.2, yHit, { color: PALETTE.emerald, chevron: true });
          } else {
            const slope = -yHit / st.f;
            const sy = yHit + slope * -6.4;
            lab.drawLightRay(-6.4, sy, 0, yHit, { color: PALETTE.emerald, chevron: true });
            lab.drawLightRay(0, yHit, st.f, 0, { color: PALETTE.violet, dashed: true });
            lab.drawLightRay(0, yHit, -7.2, yHit, { color: PALETTE.emerald, chevron: true });
          }
        }

        // Special Ray 3: Through / toward Center M -> reflects straight back onto itself
        if (showSpecial('center')) {
          const yHit = 1.1;
          const slope = isConcave ? yHit / (2 * st.f) : -yHit / (2 * st.f);
          const sy = yHit + slope * -6.4;
          lab.drawLightRay(-6.4, sy, 0, yHit, { color: PALETTE.amber, chevron: true });
          lab.drawLightRay(0, yHit, -6.4, sy, { color: PALETTE.amber, chevron: true });
          if (!isConcave) {
            lab.drawLightRay(0, yHit, 2 * st.f, 0, { color: PALETTE.violet, dashed: true });
          }
        }

        // Special Ray 4: To Vertex T -> reflects symmetrically
        if (showSpecial('vertex')) {
          lab.drawLightRay(-6.0, 1.5, 0, 0, { color: PALETTE.cyan, chevron: true });
          lab.drawLightRay(0, 0, -6.0, -1.5, { color: PALETTE.cyan, chevron: true });
        }

        if (discoverMode) {
          const tol = 0.24;
          const foundCount = (Math.abs(st.pinT - 0) <= tol ? 1 : 0)
            + (Math.abs(st.pinF - fx) <= tol ? 1 : 0)
            + (Math.abs(st.pinM - mx) <= tol ? 1 : 0);
          lab.queueLabel(
            foundCount === 3
              ? 'Tebrikler! Tepe (T), Odak (F) ve Merkez (M) noktalarının tamamı bulundu'
              : `Keşif Görevi: Lazerle ışın gönderip T?, F?, M? işaretçilerini doğru konuma sürükleyin (${foundCount}/3)`,
            -0.6, 3.15, { color: foundCount === 3 ? PALETTE.emerald : PALETTE.amber, center: true, size: 12.5, bold: true }
          );
        }
      }

      // 2. IMAGE & COMBINED SCREENS (Clean Candle, Image & Selectable Principal Rays — Zero Clutter!)
      if (isImage || isCombined) {
        const xObj = -dObj;
        const yObj = hObj;
        drawOpticalArrow(lab, xObj, yObj, { color: PALETTE.amber, label: 'Cisim', benchY: -3.0, time: st.t || 0 });

        const xImg = opt.atFocus ? null : -opt.dImg;
        const yImg = opt.atFocus ? null : opt.hImg;
        // Combined screen focuses on the free movable laser + object/image without overlapping extra rays
        const imgRayChoice = isCombined ? 'none' : (st.imageRays || 'two');
        const showRay1 = imgRayChoice !== 'none';
        const showRay2 = imgRayChoice === 'two' || imgRayChoice === 'three';

        // Ray 1: Parallel -> Focus
        if (showRay1) {
          lab.drawLightRay(xObj, yObj, 0, yObj, { color: PALETTE.red });
          if (isConcave) {
            const tEnd = 7.4 / Math.max(0.5, st.f);
            const r1End = clipRaySegment(0, yObj, -st.f * tEnd, yObj - yObj * tEnd, -7.8, 0, -2.95, 3.5);
            lab.drawLightRay(0, yObj, r1End.x, r1End.y, { color: PALETTE.red });
            if (!opt.atFocus && !opt.isReal) {
              const vp = clipRaySegment(0, yObj, xImg, yImg, 0, 6.2, -2.95, 3.5);
              lab.drawLightRay(0, yObj, vp.x, vp.y, { color: PALETTE.violet, dashed: true });
            }
          } else {
            const tEnd = 5.5 / Math.max(0.5, st.f);
            const r1End = clipRaySegment(0, yObj, -st.f * tEnd, yObj + yObj * tEnd, -7.8, 0, -2.95, 3.5);
            lab.drawLightRay(0, yObj, r1End.x, r1End.y, { color: PALETTE.red });
            lab.drawLightRay(0, yObj, st.f, 0, { color: PALETTE.violet, dashed: true });
          }
        }

        // Ray 2: To Vertex (0, 0) -> reflects symmetrically
        if (showRay2) {
          lab.drawLightRay(xObj, yObj, 0, 0, { color: PALETTE.cyan });
          const slopeV = -yObj / dObj;
          const r2End = clipRaySegment(0, 0, -6.8, -6.8 * -slopeV, -7.8, 0, -2.95, 3.5);
          lab.drawLightRay(0, 0, r2End.x, r2End.y, { color: PALETTE.cyan });
          if (!opt.atFocus && !opt.isReal) {
            const vp = clipRaySegment(0, 0, xImg, yImg, 0, 6.2, -2.95, 3.5);
            lab.drawLightRay(0, 0, vp.x, vp.y, { color: PALETTE.violet, dashed: true });
          }
        }

        // Optional Ray 3: Through Focus -> reflects parallel (only when user chooses 3 rays)
        if (imgRayChoice === 'three' && (Math.abs(dObj - st.f) > 0.18 || !isConcave)) {
          const yHit3 = isConcave
            ? yObj * (-st.f / (dObj - st.f))
            : yObj * (st.f / (dObj + st.f));
          if (Math.abs(yHit3) <= 3.1) {
            lab.drawLightRay(xObj, yObj, 0, yHit3, { color: PALETTE.emerald });
            lab.drawLightRay(0, yHit3, -7.2, yHit3, { color: PALETTE.emerald });
            if (!opt.atFocus && !opt.isReal) {
              lab.drawLightRay(0, yHit3, clamp(xImg, 0, 6.2), yHit3, { color: PALETTE.violet, dashed: true });
            }
          }
        }

        // Optional interactive laser (on Combined screen or when user picks 'laser' in Image screen)
        if (isCombined || imgRayChoice === 'laser') {
          drawInteractiveMirrorLaser();
        }

        // Movable frosted-glass lab projection screen on optical bench (front of mirror, -x side)
        const dScreen = clamp(st.dScreen ?? 3.4, 0.6, 6.8);
        const xScreen = -dScreen;
        drawFrostedLabScreen(lab, xScreen, -3.0, opt, xImg, yImg);
        lab.registerHandle('screen', xScreen, -1.8, (wx) => {
          st.dScreen = Number(clamp(-wx, 0.6, 6.8).toFixed(1));
          if (st.syncUI) st.syncUI();
        }, { radius: 16, color: PALETTE.emerald, hint: 'Perdeyi Kaydır' });

        // Image arrow + observer eye for virtual images
        if (opt.atFocus) {
          lab.queueLabel('Görüntü Sonsuzda', -3.5, 2.3, { color: PALETTE.violet, size: 13, bold: true });
        } else if (xImg >= -7.4 && xImg <= 6 && Math.abs(yImg) <= 3.2) {
          if (!opt.isReal) {
            drawObserverEyeIcon(lab, -6.55, 0.55, true);
          }
          drawOpticalArrow(lab, xImg, yImg, {
            color: opt.isReal ? PALETTE.emerald : PALETTE.violet,
            dashed: !opt.isReal,
            label: opt.isReal ? 'Gerçek Görüntü' : 'Sanal Görüntü'
          });
        }

        lab.registerHandle('obj', xObj, yObj, (wx, wy) => {
          st.dObj = Number(clamp(-wx, 0.6, 6.8).toFixed(2));
          st.hObj = Number(clamp(wy, 0.5, 2.0).toFixed(2));
          if (st.syncUI) st.syncUI();
        }, { radius: 16, color: PALETTE.amber, hint: 'Cisim' });

        const desc = opt.atFocus
          ? 'Cisim odakta: Görüntü sonsuzda oluşur'
          : `${opt.isReal ? 'Gerçek' : 'Sanal'}, ${opt.isInverted ? 'Ters' : 'Düz'}, Büyütme: ${fmt(Math.abs(opt.magnification), 2)}×`;
        lab.queueLabel(`Görüntü: ${desc}`, 0, 3.15, {
          color: opt.isReal ? PALETTE.emerald : PALETTE.violet,
          center: true,
          size: 13,
          bold: true
        });
      }
    },
    measure(st) {
      const isConcave = st.mirrorType === 'concave';
      const fEff = isConcave ? st.f : -st.f;
      const dObj = st.dObj || 4.8;
      const hObj = st.hObj || 1.3;
      const opt = solveOptics(fEff, dObj, hObj);
      const screen = st.activeScreen || 'rays';
      const kind = opt.atFocus
        ? 'Sonsuzda'
        : `${opt.isReal ? 'Gerçek' : 'Sanal'}, ${opt.isInverted ? 'Ters' : 'Düz'}`;

      if (screen === 'rays') {
        const discoverMode = (st.pointMode || 'discover') === 'discover';
        const fx = isConcave ? -st.f : st.f;
        const tol = 0.24;
        const foundCount = (Math.abs((st.pinT ?? -1.1) - 0) <= tol ? 1 : 0)
          + (Math.abs((st.pinF ?? -3.3) - fx) <= tol ? 1 : 0)
          + (Math.abs((st.pinM ?? -5.4) - 2 * fx) <= tol ? 1 : 0);

        return {
          metrics: discoverMode
            ? [
                { label: 'Ayna Türü', value: isConcave ? 'Çukur (Yakınsak)' : 'Tümsek (Iraksak)', unit: '' },
                { label: 'Bulunan Noktalar', value: `${foundCount} / 3`, unit: '(T, F, M)' },
                { label: 'Odak Uzaklığı', value: fmt(st.f, 2), unit: 'm' },
                { label: 'Eğrilik Yarıçapı', value: fmt(st.f * 2, 2), unit: 'm' },
                { label: 'Lazer Açısı', value: fmt(rad2deg(st.laserAim || 0), 1), unit: '°' },
                { label: 'Lazer Yüksekliği', value: fmt(st.laserY ?? 1.4, 2), unit: 'm' }
              ]
            : [
                { label: 'Ayna Türü', value: isConcave ? 'Çukur (Yakınsak)' : 'Tümsek (Iraksak)', unit: '' },
                { label: 'Odak Uzaklığı', value: fmt(st.f, 2), unit: 'm' },
                { label: 'Eğrilik Yarıçapı', value: fmt(st.f * 2, 2), unit: 'm' },
                { label: 'Lazer Açısı', value: fmt(rad2deg(st.laserAim || 0), 1), unit: '°' }
              ],
          headers: ['Ayna', 'f (m)', 'R (m)', 'Yansıma Türü'],
          row: [
            isConcave ? 'Çukur' : 'Tümsek',
            fmt(fEff, 1),
            fmt(fEff * 2, 1),
            isConcave ? 'Odakta Toplanır' : 'Sanal Odaktan Dağılır'
          ],
          plot: {
            title: 'Eğrilik Yarıçapı – Odak Uzaklığı',
            xLabel: 'f (m)',
            yLabel: 'Yarıçap (m)',
            xMin: 0.5,
            xMax: 3.5,
            yMin: 1.0,
            yMax: 7.0,
            color: PALETTE.cyan,
            curveFn: (fVal) => 2 * fVal,
            point: { x: st.f, y: st.f * 2 }
          }
        };
      }

      return {
        metrics: [
          { label: 'Odak / Yarıçap', value: `${fmt(st.f, 2)} / ${fmt(st.f * 2, 2)}`, unit: 'm' },
          { label: 'Görüntü Uzaklığı', value: opt.atFocus ? '∞' : fmt(opt.dImg, 2), unit: opt.atFocus ? '' : 'm' },
          { label: 'Görüntü Boyu', value: opt.atFocus ? '—' : fmt(Math.abs(opt.hImg), 2), unit: opt.atFocus ? '' : 'm' },
          { label: 'Büyütme', value: opt.atFocus ? '—' : fmt(opt.magnification, 2), unit: opt.atFocus ? '' : '×' },
          { label: 'Görüntü Türü', value: kind, unit: '' }
        ],
        headers: ['Ayna', 'f (m)', 'dₒ (m)', 'dᵢ (m)', 'm', 'Özellik'],
        row: [
          isConcave ? 'Çukur' : 'Tümsek',
          fmt(fEff, 1),
          fmt(dObj, 2),
          opt.atFocus ? '∞' : fmt(opt.dImg, 2),
          opt.atFocus ? '—' : fmt(opt.magnification, 2),
          kind
        ],
        plot: imageDistancePlot(fEff, dObj, opt, PALETTE.violet)
      };
    },
    setup3D(vp, state) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([-2.4, 4.1, 9.6], [-0.70, 1.13, 0], 1.12);
      vp.makeStudioBench(11.4, 2.6, 0);
      const root = new THREE.Group();
      vp.simRoot.add(root);

      const iron = pbrMat(vp, 'castIron');
      const dark = pbrMat(vp, 'darkSteel');
      const steel = pbrMat(vp, 'steel');
      const brass = pbrMat(vp, 'brass');
      const copper = pbrMat(vp, 'copper');
      const addSolid = (geo, mat, x, y, z, parent = root, cast = true) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = cast;
        m.receiveShadow = true;
        parent.add(m);
        return m;
      };

      // Optical rail bedplate, 3 leveling foot bridges, front ruler & end bumpers
      addSolid(vp.track(new THREE.BoxGeometry(11.0, 0.055, 0.72)), iron, -0.5, 0.0275, 0);
      addContactAO(vp, root, -0.5, 0.004, 0, 11.3, 0.98);
      addSolid(vp.track(new THREE.BoxGeometry(10.8, 0.095, 0.44)), dark, -0.5, 0.085, 0);
      for (const rz of [-0.17, 0.17]) {
        addSolid(vp.track(new THREE.BoxGeometry(10.65, 0.02, 0.03)), steel, -0.5, 0.14, rz, root, false);
      }
      addSolid(vp.track(new THREE.BoxGeometry(10.6, 0.014, 0.13)), pbrMat(vp, 'ruler'), -0.5, 0.062, 0.28, root, false);
      const footGeo = vp.track(new THREE.BoxGeometry(0.30, 0.04, 0.92));
      const padGeo = vp.track(new THREE.CylinderGeometry(0.055, 0.065, 0.036, 12));
      for (const fx of [-4.8, -0.5, 4.2]) {
        addSolid(footGeo, dark, fx, 0.02, 0);
        for (const fz of [-0.38, 0.38]) addSolid(padGeo, brass, fx, 0.048, fz, root, false);
      }
      for (const bx of [-5.88, 4.88]) {
        addSolid(vp.track(new THREE.BoxGeometry(0.14, 0.22, 0.50)), iron, bx, 0.16, 0);
      }

      const axis = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.015, 0.015, 11, 8)),
        vp.track(new THREE.MeshBasicMaterial({ color: 0x64748b }))
      );
      axis.rotation.z = Math.PI / 2;
      axis.position.set(-0.5, 1.25, 0);

      // Bolted mirror saddle carriage, vertical post & brass gimbal cradle
      addSolid(vp.track(new THREE.BoxGeometry(0.56, 0.08, 0.56)), iron, 0, 0.17, 0);
      addContactAO(vp, root, 0, 0.134, 0, 0.72, 0.72);
      addSolid(vp.track(new THREE.CylinderGeometry(0.075, 0.11, 0.28, 16)), brass, 0, 0.30, 0);
      addSolid(vp.track(new THREE.CylinderGeometry(0.045, 0.055, 0.85, 14)), dark, 0, 0.78, 0);
      const rimRing = addSolid(vp.track(new THREE.TorusGeometry(1.16, 0.042, 10, 48)), dark, 0, 1.25, 0);
      rimRing.rotation.y = Math.PI / 2;
      const mirror = new THREE.Mesh(
        new THREE.BufferGeometry(),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.9, roughness: 0.12, side: THREE.DoubleSide }))
      );
      mirror.rotation.z = -Math.PI / 2;
      mirror.position.y = 1.25;
      mirror.castShadow = true;
      mirror.receiveShadow = true;

      const objBox = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(0.20, 1.0, 0.20)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 }))
      );
      objBox.castShadow = true;
      objBox.receiveShadow = true;
      const objCarriage = new THREE.Group();
      addSolid(vp.track(new THREE.BoxGeometry(0.42, 0.075, 0.50)), dark, 0, 0.17, 0, objCarriage);
      addSolid(vp.track(new THREE.CylinderGeometry(0.032, 0.038, 1.05, 12)), steel, 0, 0.72, 0, objCarriage);
      addSolid(vp.track(new THREE.CylinderGeometry(0.14, 0.14, 0.045, 16)), brass, 0, 1.24, 0, objCarriage);
      addContactAO(vp, objCarriage, 0, 0.134, 0, 0.56, 0.62);

      const imgBox = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(0.20, 1.0, 0.20)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x10b981, transparent: true, opacity: 0.78 }))
      );
      const projection = addSolid(vp.track(new THREE.BoxGeometry(0.05, 1, 0.95)),
        customMat(vp, { color: 0x81bdb6, transparent: true, opacity: 0.33, depthWrite: false, roughness: 0.4 }),
        0, 0, 0, root, false);
      const rayIn = vp.makeArrow3D(0xaf4b0c, 0.027, { overlay: true });
      const rayOut = vp.makeArrow3D(0x11689b, 0.027, { overlay: true });
      const rayVertexIn = vp.makeArrow3D(0x0284c7, 0.023, { overlay: true });
      const rayVertexOut = vp.makeArrow3D(0x0ea5e9, 0.023, { overlay: true });
      const rayVirtual = dashedBenchRays(vp, 2);
      const parallelVirtual = dashedBenchRays(vp, 4);
      const parallel = [1, 0.5, -0.5, -1].map(band => ({
        band,
        incident: vp.makeArrow3D(0xc96726, 0.022, { overlay: true }),
        reflected: vp.makeArrow3D(0xc96726, 0.022, { overlay: true })
      }));

      // Grounded 4-beam collimator laser box with cooling fins, power LED & brass nozzles
      const laserBox = new THREE.Group();
      addSolid(vp.track(new THREE.BoxGeometry(0.76, 0.10, 0.68)), iron, -5.45, 0.18, 0, laserBox);
      addContactAO(vp, laserBox, -5.45, 0.134, 0, 0.92, 0.84);
      addSolid(vp.track(new THREE.CylinderGeometry(0.068, 0.09, 0.85, 14)), dark, -5.45, 0.58, 0, laserBox);
      addSolid(vp.track(new THREE.BoxGeometry(0.64, 1.56, 0.46)), iron, -5.45, 1.25, 0, laserBox);
      addSolid(vp.track(new THREE.BoxGeometry(0.05, 1.48, 0.40)), brass, -5.12, 1.25, 0, laserBox);
      const finGeo = vp.track(new THREE.BoxGeometry(0.46, 0.032, 0.52));
      for (let fi = 0; fi < 6; fi++) {
        addSolid(finGeo, steel, -5.46, 0.72 + fi * 0.21, 0, laserBox, false);
      }
      const pwrLed = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(0.032, 10, 8)),
        customMat(vp, { color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.9, roughness: 0.2 })
      );
      pwrLed.position.set(-5.78, 1.85, 0.14);
      laserBox.add(pwrLed);
      const lbNozzleMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.65 }));
      const sleeveGeo = vp.track(new THREE.CylinderGeometry(0.062, 0.068, 0.07, 12));
      for (const b of [1, 0.5, -0.5, -1]) {
        const nz = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.038, 0.038, 0.14, 12)), lbNozzleMat);
        nz.rotation.z = Math.PI / 2;
        nz.position.set(-5.06, 1.25 + b * 0.62, 0);
        nz.castShadow = true;
        const sl = addSolid(sleeveGeo, copper, -5.10, 1.25 + b * 0.62, 0, laserBox, false);
        sl.rotation.z = Math.PI / 2;
        laserBox.add(nz);
      }

      const laser = addOpticalLantern(vp, root, -5.6, 2.10, 0, 0x49e2a1).group;
      const laserBase = addSolid(vp.track(new THREE.BoxGeometry(0.45, 0.10, 0.58)), dark, 0, 0.18, 0);
      const laserPost = addSolid(vp.track(new THREE.CylinderGeometry(0.04, 0.05, 1, 14)), brass, 0, 0, 0);
      const laserIncident = vp.makeArrow3D(0x36d99d, 0.023, { overlay: true });
      const laserReflected = vp.makeArrow3D(0x36d99d, 0.023, { overlay: true });
      const laserVirtual = dashedBenchRays(vp, 1);
      root.add(laserVirtual);
      const selectedRays = [
        ['focus', 0x1ba27b], ['center', 0xd39637], ['vertex', 0x3f9fdd]
      ].map(([id, color]) => [
        id, vp.makeArrow3D(color, 0.023, { overlay: true }), vp.makeArrow3D(color, 0.023, { overlay: true })
      ]);
      const markerGeo = vp.track(new THREE.BoxGeometry(0.22, 0.068, 0.35));
      const pins = [0xffb158, 0x32d4d9, 0x559ae6].map(color => {
        const material = customMat(vp, { color, roughness: 0.40 });
        const pin = addSolid(markerGeo, material, 0, 0.185, 0.07);
        addSolid(vp.track(new THREE.ConeGeometry(0.065, 0.13, 4)), material, 0, 0.099, 0, pin);
        return pin;
      });
      const station = addInstrumentDisplay(vp, root, [2.60, 2.87, -0.26], 2.9, 1.03);

      const focusPin = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.085, 16, 12)), brass);
      focusPin.castShadow = true;
      const centerPin = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.085, 16, 12)), customMat(vp, { color: 0x0ea5e9, roughness: 0.25, metalness: 0.35 }));
      centerPin.castShadow = true;
      if (state && typeof vp.registerDragHandle3D === 'function') {
        const keys = ['pinT', 'pinF', 'pinM'];
        for (const [i, pin] of pins.entries()) {
          const key = keys[i];
          vp.registerDragHandle3D(pin, {
            id: key,
            label: ['Tepe noktası', 'Odak noktası', 'Merkez'][i],
            axis: 'xy',
            planeZ: 0.07,
            enabled: () => pin.visible,
            onDrag: ({ x }) => {
              const sign = state.mirrorType === 'concave' ? -1 : 1;
              const target = [0, sign * state.f, sign * state.f * 2][i];
              state[key] = Math.abs(x - target) <= 0.24 ? target : clamp(x, -5.8, 6.1);
              return fmt(state[key], 2) + ' m';
            }
          });
        }
        const positionGrip = addSolid(vp.track(new THREE.SphereGeometry(0.085, 14, 10)), brass, 0, -0.13, 0.13, laser);
        vp.registerDragHandle3D(positionGrip, {
          id: 'mirrorLaserPosition',
          label: 'Lazeri taşı',
          axis: 'xy',
          planeZ: 0,
          enabled: () => laser.visible,
          onDrag: ({ x, y }) => {
            state.laserX = clamp(x, -6.8, -0.8);
            state.laserY = clamp((y - 1.25) / 0.46, -2.4, 2.5);
          }
        });
        const angleGrip = addSolid(vp.track(new THREE.SphereGeometry(0.069, 14, 10)), copper, 0.39, 0.04, 0.13, laser);
        vp.registerDragHandle3D(angleGrip, {
          id: 'mirrorLaserAngle',
          label: 'Lazeri döndür',
          axis: 'xy',
          planeZ: 0,
          enabled: () => laser.visible,
          onDrag: ({ x, y }) => {
            const angle = Math.atan2((y - 1.25) / 0.46 - state.laserY, x - state.laserX);
            state.laserAim = Math.abs(angle) < deg2rad(2.5) ? 0 : clamp(angle, -deg2rad(70), deg2rad(70));
            return fmt(rad2deg(state.laserAim), 1) + '°';
          }
        });
        vp.registerDragHandle3D(objBox, {
          id: 'mirrorObjDist',
          controlId: 'dObj',
          label: 'Cisim Uzaklığı (d₀)',
          unit: 'm',
          axis: 'x',
          min: 0.6,
          max: 6.8,
          step: 0.1,
          onDrag: (pt) => clamp(Math.round(-pt.x * 10) / 10, 0.6, 6.8)
        });
      }
      root.add(axis, mirror, objBox, objCarriage, imgBox, rayVirtual, parallelVirtual, laserBox, focusPin, centerPin);
      const _simPtLight = new THREE.PointLight(0x93c5fd, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      root.add(_simPtLight);
      return { mirror, pins, projection, station, laser, laserBase, laserPost, laserIncident, laserReflected, laserVirtual, selectedRays, objBox, objCarriage, imgBox, rayIn, rayOut, rayVertexIn, rayVertexOut, rayVirtual, parallelVirtual, parallel, laserBox, focusPin, centerPin, skipStudioPerimeter: true };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.mirror) return;
      const axY = 1.25;
      const isConcave = st.mirrorType === 'concave';
      const fEff = isConcave ? st.f : -st.f;
      if (ctx.lastFocus !== fEff) {
        const radius = Math.abs(2 * fEff);
        const profile = Array.from({ length: 17 }, (_, i) => {
          const height = i * 1.14 / 16;
          const sag = radius - Math.sqrt(radius ** 2 - height ** 2);
          return new vp.THREE.Vector2(height, -Math.sign(fEff) * sag);
        });
        ctx.mirror.geometry.dispose();
        ctx.mirror.geometry = new vp.THREE.LatheGeometry(profile, 64);
        ctx.lastFocus = fEff;
      }
      ctx.focusPin.position.set(-fEff, axY, 0);
      ctx.centerPin.position.set(-2 * fEff, axY, 0);
      const screen = st.activeScreen || 'rays';
      const mode = st.rayMode || 'laser';
      const showParallel = screen === 'rays' && (mode === 'parallel' || mode === 'all');
      const showImage = screen !== 'rays';
      const discovery = screen === 'rays' && st.pointMode !== 'reveal';
      const showLaser = screen === 'combined' || (screen === 'image' && st.imageRays === 'laser') ||
        (screen === 'rays' && mode === 'laser');
      ctx.focusPin.visible = ctx.centerPin.visible = !discovery;
      const markers = [st.pinT, st.pinF, st.pinM];
      const correct = [0, -fEff, -2 * fEff];
      ctx.pins.forEach((pin, i) => {
        pin.visible = discovery;
        pin.position.x = clamp(markers[i], -5.8, 5.85);
      });
      ctx.parallelVirtual.visible = showParallel && !isConcave;
      ctx.laserBox.visible = showParallel;
      ctx.parallel.forEach(({ band, incident, reflected }, i) => {
        if (!showParallel) {
          incident.group.visible = reflected.group.visible = false;
          return;
        }
        const height = band * (st.rayH || 1.5) * 0.46;
        const y = axY + height;
        incident.set([-5.10, y, 0], [5.10, 0, 0]);
        projectBenchRay(reflected, 0, y, -7, y - height * 7 / fEff);
        if (!isConcave) updateDashedRay(ctx.parallelVirtual, i, y, { x: -fEff, y: axY });
      });
      for (const [id, incident, reflected] of ctx.selectedRays) {
        const useImageRay = screen === 'image' && id === 'focus' && st.imageRays === 'three'
          && (!isConcave || Math.abs(st.dObj - st.f) > 0.18);
        const fromX = useImageRay ? -st.dObj : -5.2;
        const hit = id === 'focus' ? (useImageRay ? st.hObj * fEff / (fromX + fEff) : -0.55)
          : id === 'center' ? 0.52 : 0;
        const show = screen === 'rays' && (mode === id || mode === 'all') || useImageRay && Math.abs(hit) <= 3.1;
        incident.group.visible = reflected.group.visible = show;
        if (!show) continue;
        const fromY = id === 'vertex' ? 0.70 : hit + fromX * hit / (id === 'center' ? 2 * fEff : fEff);
        incident.set([fromX, axY + fromY, 0], [-fromX, hit - fromY, 0]);
        projectBenchRay(reflected, 0, axY + hit, fromX, axY + (id === 'vertex' ? -fromY : id === 'center' ? fromY : hit));
      }

      ctx.laser.visible = ctx.laserBase.visible = ctx.laserPost.visible = showLaser;
      ctx.laserIncident.group.visible = ctx.laserReflected.group.visible = ctx.laserVirtual.visible = false;
      if (showLaser) {
        const { x, y, aim, dx, dy, hit, reachesMirror, rdx, rdy } = freeMirrorLaser(st, fEff);
        const tilt = Math.atan2(dy * 0.46, dx);
        const laserY = axY + y * 0.46;
        ctx.laser.rotation.z = tilt;
        ctx.laser.position.set(x - 0.24 * Math.cos(tilt), laserY - 0.24 * Math.sin(tilt), 0);
        ctx.laserBase.position.x = x;
        ctx.laserPost.scale.y = laserY - 0.21;
        ctx.laserPost.position.set(x, 0.21 + ctx.laserPost.scale.y / 2, 0);
        if (reachesMirror) {
          const yHit = axY + hit * 0.46;
          projectBenchRay(ctx.laserIncident, x, laserY, 0, yHit);
          projectBenchRay(ctx.laserReflected, 0, yHit, rdx * 13, yHit + rdy * 13 * 0.46);
          if (!isConcave) {
            ctx.laserVirtual.visible = true;
            updateDashedRay(ctx.laserVirtual, 0, yHit,
              { x: -rdx * 6, y: yHit - rdy * 6 * 0.46 });
          }
        } else {
          projectBenchRay(ctx.laserIncident, x, laserY, x + dx * 13, laserY + dy * 13 * 0.46);
        }
      }
      const optics = showImage ? solveOptics(fEff, st.dObj, st.hObj) : null;
      const found = markers.filter((marker, i) => Math.abs(marker - correct[i]) <= 0.24).length;
      const status = discovery ? `T, F, M  ·  ${found}/3` :
        optics?.atFocus ? 'Görüntü sonsuzda' : optics ? (optics.isReal ? 'Gerçek · Ters' : 'Sanal · Düz') :
          `f = ${fmt(st.f, 1)} m  ·  R = ${fmt(st.f * 2, 1)} m`;
      ctx.station.paint([screen, discovery, status].join('/'), g => {
        g.fillStyle = '#9cded0';
        g.font = '650 26px system-ui';
        g.fillText(discovery ? 'İŞARETÇİ RAYI' : 'KÜRESEL AYNA', 23, 51);
        g.fillStyle = '#e4f5ec';
        g.font = '650 39px system-ui';
        g.fillText(status, 23, 115, 465);
      });
      ctx.objBox.visible = showImage;
      if (ctx.objCarriage) ctx.objCarriage.visible = showImage;
      ctx.imgBox.visible = ctx.projection.visible = false;
      ctx.rayVirtual.visible = false;
      if (!showImage) {
        for (const ray of [ctx.rayIn, ctx.rayOut, ctx.rayVertexIn, ctx.rayVertexOut]) ray.group.visible = false;
        return;
      }
      const dObj = st.dObj || 4.8;
      const hObj = st.hObj || 1.3;
      ctx.objBox.scale.y = hObj;
      ctx.objBox.position.set(-dObj, axY + hObj * 0.5, 0);
      if (ctx.objCarriage) ctx.objCarriage.position.x = -dObj;
      const imgRayChoice = screen === 'combined' ? 'none' : (st.imageRays || 'two');
      const showRay1 = imgRayChoice !== 'none';
      const showRay2 = imgRayChoice === 'two' || imgRayChoice === 'three';
      const tipY = axY + hObj;
      ctx.rayIn.group.visible = ctx.rayOut.group.visible = showRay1;
      ctx.rayVertexIn.group.visible = ctx.rayVertexOut.group.visible = showRay2;
      if (showRay1) {
        ctx.rayIn.set([-dObj, tipY, 0], [dObj, 0, 0]);
        projectBenchRay(ctx.rayOut, 0, tipY, -7, tipY - hObj * 7 / fEff);
      }
      if (showRay2) {
        ctx.rayVertexIn.set([-dObj, tipY, 0], [dObj, axY - tipY, 0]);
        projectBenchRay(ctx.rayVertexOut, 0, axY, -7, axY - hObj * 7 / dObj);
      }
      const opt = optics;
      ctx.rayVirtual.visible = showRay2 && !opt.atFocus && !opt.isReal;
      if (!opt.atFocus) {
        const xImg = -opt.dImg;
        drawImageOnBench(ctx.imgBox, xImg, axY, opt.hImg, opt.isReal);
        ctx.projection.visible = ctx.imgBox.visible && opt.isReal;
        if (ctx.projection.visible) {
          ctx.projection.scale.y = Math.abs(opt.hImg) + 0.18;
          ctx.projection.position.set(xImg, axY + opt.hImg * 0.5, -0.15);
        }
        if (ctx.rayVirtual.visible) updateVirtualRays(ctx.rayVirtual, axY, tipY, xImg, axY + opt.hImg);
      }
    },
    render3D(vp, stOrCtx, maybeSt) {
      const st = maybeSt || stOrCtx;
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  },

  /* =========================================================================
   * FİZ.11.3.5 — Snell Kırılma Yasası, Hartl Diski ve Tam Yansıma
   * ========================================================================= */
  {
    code: 'FİZ.11.3.5',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    supports3D: true,
    title: 'Snell Yasası ve Tam Yansıma',
    skill: 'FBAB8 • Sınır Açısı Analizi',
    outcome: 'Işığın farklı kırıcılık indisli ortamlardan geçişinde kırılma davranışını ve tam yansıma sınır açısını belirler.',
    context: 'Hartl optik diski, fiber optik kablolar ve prizmalarda tam iç yansıma olayı.',
    steps: [
      'Tahmin Et: Işık kırılma indisi büyük ortamdan küçük ortama geçerken gelme açısı büyütülürse ışın her zaman ikinci ortama geçebilir mi?',
      'Gözle: n₁ > n₂ ve n₁ < n₂ durumlarında gelme açısını artırarak kırılma açısını, sınır açısını ve tam yansıma anını belirle.',
      'Açıkla: Tam yansımanın yalnızca hangi ortam geçişinde ve hangi açı koşulunda gerçekleştiğini Snell yasasıyla açıkla.'
    ],
    misconception: 'Büyük kırılma indisli ortamdan küçük indisli ortama geçişte gelme açısı sınır açısına eşitse kırılan ışın yüzey boyunca ilerler. Gelme açısı bu sınırı aşınca tam yansıma gerçekleşir.',
    boundary: 'Tek renkli ışık kabul edilir; renk ayrışması ihmal edilmiştir.',
    legend: [
      { color: PALETTE.red, label: 'Gelen Işın' },
      { color: PALETTE.emerald, label: 'Kırılan Işın' },
      { color: PALETTE.amber, label: 'Yansıyan Işın' }
    ],
    controls: [
      { id: 'thetaI', label: 'Gelme Açısı', min: 0, max: 85, step: 1, default: 35, unit: '°' },
      { id: 'n1', label: '1. Ortam İndisi', min: 1.0, max: 2.0, step: 0.01, default: 1.0, unit: '' },
      { id: 'n2', label: '2. Ortam İndisi', min: 1.0, max: 2.0, step: 0.01, default: 1.5, unit: '' }
    ],
    presets: [
      { label: 'Hava → Cam', values: { thetaI: 40, n1: 1.0, n2: 1.5 } },
      { label: 'Cam → Hava', values: { thetaI: 30, n1: 1.5, n2: 1.0 } },
      { label: 'Tam Yansıma', values: { thetaI: 52, n1: 1.5, n2: 1.0 } },
      { label: 'Su → Hava', values: { thetaI: 45, n1: 1.33, n2: 1.0 } }
    ],
    probe: {
      question: 'Kırıcılık indisi n₁ = 1,50 olan cam ortamından hava ortamına (n₂ = 1,00) gönderilen bir ışık ışını hangi koşulda tam yansımaya uğrar?',
      options: [
        'Gelme açısı sınır açısı θₛ ≈ 41,8° değerini aştığında',
        'Gelme açısı 41,8°\'den küçük olduğunda',
        'Camdan havaya geçerken tam yansıma olmaz.',
        'Gelme açısı 0° olduğunda'
      ],
      correct: 0,
      explanation: 'Camdan havaya geçişte sınır açısı yaklaşık 41,8°\'dir. Gelme açısı bu değeri aştığında ışık ikinci ortama geçemez ve tam yansıma yapar.'
    },
    init(st) { st.pulseT = 0; },
    update(st, dt) { st.pulseT = (st.pulseT || 0) + clamp(dt || 0, 0, 0.05); },
    render2D(lab, st) {
      lab.setView(0, 0, 11.5);
      lab.setRayPulse(st.pulseT || 0);
      lab.drawStudioBay({ mode: 'optics' });
      const ctx = lab.ctx;
      const c = lab.colors;

      const snell = solveSnell(st.n1, st.n2, st.thetaI);
      const p0 = lab.toScreen(0, 0);

      const isDark = lab.isDark;
      // Top medium (n1) and bottom medium (n2) vertical optical depth gradients
      const d1 = clamp((st.n1 - 1.0) / 1.4, 0, 1);
      const d2 = clamp((st.n2 - 1.0) / 1.4, 0, 1);
      const topH = Math.max(0, p0.y);
      const botH = Math.max(0, lab.height - p0.y);

      ctx.save();
      const topG = ctx.createLinearGradient(0, 0, 0, Math.max(1, topH));
      if (isDark) {
        topG.addColorStop(0, `rgba(14, 116, 144, ${(0.03 + d1 * 0.22).toFixed(2)})`);
        topG.addColorStop(1, `rgba(56, 189, 248, ${(0.05 + d1 * 0.28).toFixed(2)})`);
      } else {
        topG.addColorStop(0, `rgba(186, 230, 253, ${(0.06 + d1 * 0.26).toFixed(2)})`);
        topG.addColorStop(1, `rgba(56, 189, 248, ${(0.06 + d1 * 0.30).toFixed(2)})`);
      }
      ctx.fillStyle = topG;
      ctx.fillRect(0, 0, lab.width, topH);

      const botG = ctx.createLinearGradient(0, p0.y, 0, p0.y + Math.max(1, botH));
      if (isDark) {
        botG.addColorStop(0, `rgba(14, 165, 233, ${(0.06 + d2 * 0.30).toFixed(2)})`);
        botG.addColorStop(1, `rgba(8, 47, 73, ${(0.08 + d2 * 0.38).toFixed(2)})`);
      } else {
        botG.addColorStop(0, `rgba(56, 189, 248, ${(0.07 + d2 * 0.30).toFixed(2)})`);
        botG.addColorStop(1, `rgba(14, 116, 144, ${(0.06 + d2 * 0.28).toFixed(2)})`);
      }
      ctx.fillStyle = botG;
      ctx.fillRect(0, p0.y, lab.width, botH);

      // Subtle studio backlight halo centered on optical disk origin
      const diskR = Math.max(30, 2.75 * lab.scale);
      const backHalo = ctx.createRadialGradient(p0.x, p0.y, diskR * 0.2, p0.x, p0.y, diskR * 1.9);
      backHalo.addColorStop(0, isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(255, 255, 255, 0.42)');
      backHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = backHalo;
      ctx.fillRect(0, 0, lab.width, lab.height);
      ctx.restore();

      // Grounded graduated optical bench rail & pedestal supporting the Hartl disk
      lab.drawLabBench(-3.25, -5.8, 5.8, { thickness: 0.36, ticks: true });
      drawOpticalBenchMount(lab, 0, -2.75, -3.25, { stemW: 10, riderW: 44 });
      ctx.save();
      for (const endX of [-5.65, 5.65]) {
        const pe = lab.toScreen(endX, -3.25);
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(pe.x - 5, pe.y - 12, 10, 12, [2, 2, 0, 0]);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(pe.x, pe.y - 6, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.save();
      // Interface horizontal luminous refractive boundary strip
      const seamG = ctx.createLinearGradient(0, p0.y - 6, 0, p0.y + 6);
      seamG.addColorStop(0, 'rgba(125, 211, 252, 0)');
      seamG.addColorStop(0.5, isDark ? 'rgba(186, 230, 253, 0.36)' : 'rgba(2, 132, 199, 0.26)');
      seamG.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = seamG;
      ctx.fillRect(0, p0.y - 6, lab.width, 12);

      ctx.strokeStyle = isDark ? 'rgba(224, 242, 254, 0.72)' : 'rgba(3, 105, 161, 0.65)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, p0.y);
      ctx.lineTo(lab.width, p0.y);
      ctx.stroke();

      // Shadowed machined Hartl optical protractor disk centered at (0, 0)
      ctx.save();
      ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.54)' : 'rgba(15, 23, 42, 0.22)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      const bezelG = ctx.createLinearGradient(p0.x - diskR, p0.y - diskR, p0.x + diskR, p0.y + diskR);
      if (isDark) {
        bezelG.addColorStop(0, '#64748b');
        bezelG.addColorStop(0.35, '#334155');
        bezelG.addColorStop(0.7, '#1e293b');
        bezelG.addColorStop(1, '#475569');
      } else {
        bezelG.addColorStop(0, '#f8fafc');
        bezelG.addColorStop(0.35, '#cbd5e1');
        bezelG.addColorStop(0.7, '#94a3b8');
        bezelG.addColorStop(1, '#e2e8f0');
      }
      ctx.fillStyle = bezelG;
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, diskR + 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const faceG = ctx.createRadialGradient(p0.x - diskR * 0.25, p0.y - diskR * 0.28, diskR * 0.05, p0.x, p0.y, diskR);
      if (isDark) {
        faceG.addColorStop(0, 'rgba(30, 41, 59, 0.86)');
        faceG.addColorStop(0.72, 'rgba(15, 23, 42, 0.84)');
        faceG.addColorStop(1, 'rgba(2, 6, 23, 0.90)');
      } else {
        faceG.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
        faceG.addColorStop(0.72, 'rgba(241, 245, 249, 0.84)');
        faceG.addColorStop(1, 'rgba(226, 232, 240, 0.88)');
      }
      ctx.fillStyle = faceG;
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, diskR, 0, Math.PI * 2);
      ctx.fill();

      // Clipped subtle concentric guide rings & diagonal optical glass sheen across disk
      ctx.save();
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, diskR, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.13)' : 'rgba(71, 85, 105, 0.13)';
      ctx.lineWidth = 0.9;
      for (const rf of [0.35, 0.60]) {
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, diskR * rf, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.032)' : 'rgba(255, 255, 255, 0.34)';
      ctx.beginPath();
      ctx.moveTo(p0.x - diskR * 0.85, p0.y - diskR);
      ctx.lineTo(p0.x - diskR * 0.38, p0.y - diskR);
      ctx.lineTo(p0.x + diskR * 0.45, p0.y + diskR);
      ctx.lineTo(p0.x - diskR * 0.02, p0.y + diskR);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Borosilicate Glass Half-Cylinder Optic in the denser medium on the Hartl disk
      const glassR = diskR * 0.82;
      const topDenser = st.n1 > st.n2 + 0.02;
      const botDenser = st.n2 > st.n1 + 0.02;
      if (topDenser || botDenser) {
        ctx.save();
        ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(2, 132, 199, 0.22)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = botDenser ? 4 : -4;
        ctx.beginPath();
        if (botDenser) ctx.arc(p0.x, p0.y, glassR, 0, Math.PI, false);
        else ctx.arc(p0.x, p0.y, glassR, Math.PI, Math.PI * 2, false);
        ctx.closePath();

        const gGrad = ctx.createLinearGradient(
          p0.x - glassR * 0.75,
          botDenser ? p0.y : p0.y - glassR,
          p0.x + glassR * 0.75,
          botDenser ? p0.y + glassR : p0.y
        );
        if (isDark) {
          gGrad.addColorStop(0, 'rgba(186, 230, 253, 0.42)');
          gGrad.addColorStop(0.28, 'rgba(56, 189, 248, 0.22)');
          gGrad.addColorStop(0.62, 'rgba(14, 165, 233, 0.32)');
          gGrad.addColorStop(0.88, 'rgba(125, 211, 252, 0.26)');
          gGrad.addColorStop(1, 'rgba(240, 249, 255, 0.44)');
        } else {
          gGrad.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
          gGrad.addColorStop(0.30, 'rgba(125, 211, 252, 0.38)');
          gGrad.addColorStop(0.68, 'rgba(14, 165, 233, 0.44)');
          gGrad.addColorStop(1, 'rgba(224, 242, 254, 0.68)');
        }
        ctx.fillStyle = gGrad;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        // Crisp double specular borosilicate glass rim
        ctx.strokeStyle = isDark ? 'rgba(186, 230, 253, 0.88)' : 'rgba(2, 132, 199, 0.76)';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Subtle internal glass caustic reflection arc
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
        ctx.lineWidth = 2.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (botDenser) ctx.arc(p0.x, p0.y, glassR * 0.87, Math.PI * 0.60, Math.PI * 0.86, false);
        else ctx.arc(p0.x, p0.y, glassR * 0.87, -Math.PI * 0.86, -Math.PI * 0.60, false);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        if (botDenser) ctx.arc(p0.x, p0.y, glassR * 0.87, Math.PI * 0.14, Math.PI * 0.28, false);
        else ctx.arc(p0.x, p0.y, glassR * 0.87, -Math.PI * 0.28, -Math.PI * 0.14, false);
        ctx.stroke();
        ctx.restore();
      }

      // Fine 5° / 15° / 30° graduated protractor ticks + degree labels relative to vertical normal
      ctx.strokeStyle = isDark ? 'rgba(203, 213, 225, 0.45)' : 'rgba(51, 65, 85, 0.48)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, diskR, 0, Math.PI * 2);
      ctx.stroke();

      for (let d = 0; d < 360; d += 5) {
        const rad = deg2rad(d);
        const major = d % 30 === 0;
        const med = d % 15 === 0;
        const rIn = diskR - (major ? 12 : med ? 7.5 : 3.8);
        ctx.strokeStyle = major
          ? (isDark ? 'rgba(226, 232, 240, 0.72)' : 'rgba(15, 23, 42, 0.68)')
          : (isDark ? 'rgba(148, 163, 184, 0.34)' : 'rgba(71, 85, 105, 0.34)');
        ctx.lineWidth = major ? 1.45 : 0.85;
        ctx.beginPath();
        ctx.moveTo(p0.x + Math.cos(rad) * rIn, p0.y + Math.sin(rad) * rIn);
        ctx.lineTo(p0.x + Math.cos(rad) * diskR, p0.y + Math.sin(rad) * diskR);
        ctx.stroke();
      }
      if (diskR >= 92) {
        ctx.font = '600 8.6px "JetBrains Mono", monospace';
        ctx.fillStyle = isDark ? 'rgba(203, 213, 225, 0.68)' : 'rgba(30, 41, 59, 0.68)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const degFromNorm of [0, 30, 60, 90]) {
          const angles = degFromNorm === 0
            ? [-Math.PI / 2, Math.PI / 2]
            : degFromNorm === 90
              ? [0, Math.PI]
              : [
                  -Math.PI / 2 - deg2rad(degFromNorm),
                  -Math.PI / 2 + deg2rad(degFromNorm),
                  Math.PI / 2 - deg2rad(degFromNorm),
                  Math.PI / 2 + deg2rad(degFromNorm),
                ];
          for (const a of angles) {
            ctx.fillText(`${degFromNorm}°`, p0.x + Math.cos(a) * (diskR - 22), p0.y + Math.sin(a) * (diskR - 22));
          }
        }
      }

      // Vertical Normal line N
      ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.60)' : 'rgba(15, 23, 42, 0.54)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y - diskR - 22);
      ctx.lineTo(p0.x, p0.y + diskR + 22);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const radI = deg2rad(st.thetaI);
      const rayL = 3.25;
      const sx = -Math.sin(radI) * rayL;
      const sy = Math.cos(radI) * rayL;
      const rx = Math.sin(radI) * rayL;
      const ry = Math.cos(radI) * rayL;

      // Two concentric detector tracks flank the sample, above and below the seam.
      ctx.save();
      ctx.strokeStyle = isDark ? '#6d8f99' : '#56717d';
      ctx.lineWidth = 2;
      for (const [from, to] of [[-Math.PI, 0], [0, Math.PI]]) {
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, rayL * lab.scale, from, to);
        ctx.stroke();
      }
      const detector = (x, y, color) => {
        const p = lab.toScreen(x, y);
        ctx.fillStyle = '#1c3a48';
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      };
      detector(rx, ry, '#ffce82');
      if (!snell.isTIR) detector(Math.sin(snell.radR) * rayL, -Math.cos(snell.radR) * rayL, '#6fe8c0');
      ctx.restore();

      // Soft translucent shaded angle sector fills + soft luminous beam glow shafts
      ctx.save();
      const arcR = 1.35 * lab.scale;
      if (st.thetaI > 3) {
        ctx.fillStyle = isDark ? 'rgba(239, 68, 68, 0.18)' : 'rgba(220, 38, 38, 0.14)';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.arc(p0.x, p0.y, arcR, -Math.PI / 2 - radI, -Math.PI / 2);
        ctx.closePath();
        ctx.fill();
      }
      if (!snell.isTIR && snell.thetaRDeg > 3) {
        ctx.fillStyle = isDark ? 'rgba(16, 185, 129, 0.18)' : 'rgba(5, 150, 105, 0.14)';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.arc(p0.x, p0.y, arcR, Math.PI / 2 - snell.radR, Math.PI / 2);
        ctx.closePath();
        ctx.fill();
      }

      const drawBeamGlow = (wx1, wy1, wx2, wy2, rgba, widthPx = 11) => {
        const a = lab.toScreen(wx1, wy1);
        const b = lab.toScreen(wx2, wy2);
        ctx.strokeStyle = rgba;
        ctx.lineWidth = widthPx;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      };
      drawBeamGlow(sx, sy, 0, 0, isDark ? 'rgba(239, 68, 68, 0.28)' : 'rgba(239, 68, 68, 0.18)', 11);
      if (snell.isTIR) {
        drawBeamGlow(0, 0, rx, ry, isDark ? 'rgba(245, 158, 11, 0.34)' : 'rgba(245, 158, 11, 0.22)', 12);
      } else {
        const tx = Math.sin(snell.radR) * rayL;
        const ty = -Math.cos(snell.radR) * rayL;
        drawBeamGlow(0, 0, tx, ty, isDark ? 'rgba(16, 185, 129, 0.28)' : 'rgba(16, 185, 129, 0.18)', 11);
      }

      // Laser emitter aim halo behind handle
      const pSrc = lab.toScreen(sx, sy);
      const aimG = ctx.createRadialGradient(pSrc.x, pSrc.y, 3, pSrc.x, pSrc.y, 20);
      aimG.addColorStop(0, 'rgba(239, 68, 68, 0.42)');
      aimG.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = aimG;
      ctx.beginPath();
      ctx.arc(pSrc.x, pSrc.y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Critical angle dashed reference line when n1 > n2
      if (snell.criticalDeg !== null) {
        const cr = deg2rad(snell.criticalDeg);
        lab.drawLightRay(-Math.sin(cr) * 2.9, Math.cos(cr) * 2.9, 0, 0, {
          color: PALETTE.violet,
          dashed: true
        });
        lab.queueLabel('θₛ', -Math.sin(cr) * 2.1, Math.cos(cr) * 2.1, { color: PALETTE.violet });
      }

      // Incident ray from top-left hitting (0, 0)
      lab.drawLightRay(sx, sy, 0, 0, { color: PALETTE.red });

      // Reflected ray to top-right
      if (snell.isTIR) {
        lab.drawLightRay(0, 0, rx, ry, { color: PALETTE.amber });
        lab.queueLabel('Tam yansıma', 3.76, -1.36, { color: PALETTE.amber });
      } else {
        lab.drawLightRay(0, 0, rx, ry, { color: PALETTE.amber, dashed: true });
        const tx = Math.sin(snell.radR) * rayL;
        const ty = -Math.cos(snell.radR) * rayL;
        lab.drawLightRay(0, 0, tx, ty, { color: PALETTE.emerald });
        if (snell.thetaRDeg > 3) {
          lab.drawAngleArc(0, 0, 1.35, -Math.PI / 2, -Math.PI / 2 + snell.radR, 'θ₂', PALETTE.emerald);
        }
      }

      // Radiant optical incidence hotspot glow + precision center rivet
      ctx.save();
      const hotG = ctx.createRadialGradient(p0.x, p0.y, 1, p0.x, p0.y, 18);
      hotG.addColorStop(0, '#ffffff');
      hotG.addColorStop(0.3, snell.isTIR ? 'rgba(251, 191, 36, 0.82)' : 'rgba(248, 113, 113, 0.72)');
      hotG.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = hotG;
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (st.thetaI > 3) {
        lab.drawAngleArc(0, 0, 1.35, Math.PI / 2, Math.PI / 2 + radI, 'θ₁', PALETTE.red);
      }

      // Anodized laser diode emitter housing aimed at interface origin (0, 0)
      lab.drawLaserHousing(sx, sy, Math.atan2(-sy, -sx), PALETTE.red);

      // Interactive laser emitter drag handle to sweep theta1 directly on canvas
      lab.registerHandle('laser_aim', sx, sy, (wx, wy) => {
        const angle = Math.atan2(-wx, wy) * 180 / Math.PI;
        st.thetaI = Math.round(clamp(angle, 0, 85));
        if (st.syncUI) st.syncUI();
      }, { radius: 18, color: PALETTE.red, hint: 'Açı Sürükle' });

      lab.queueLabel(`n₁ = ${fmt(st.n1, 2)}`, -4.35, 2.2, { color: PALETTE.blue });
      lab.queueLabel(snell.isTIR ? 'Geçiş yok' : `θ₂ = ${fmt(snell.thetaRDeg, 1)}°`, 4.22, -2.14,
        { color: snell.isTIR ? PALETTE.amber : PALETTE.emerald });
      lab.queueLabel(`n₂ = ${fmt(st.n2, 2)}`, -4.2, -2.2, { color: PALETTE.cyan });
    },
    measure(st) {
      const snell = solveSnell(st.n1, st.n2, st.thetaI);

      return {
        metrics: [
          { label: 'Gelme Açısı', value: fmt(st.thetaI, 0), unit: '°' },
          { label: 'Kırılma Açısı', value: snell.isTIR ? 'Tam Yansıma' : fmt(snell.thetaRDeg, 1), unit: snell.isTIR ? '' : '°' },
          { label: 'Sınır Açısı', value: snell.criticalDeg !== null ? fmt(snell.criticalDeg, 1) : 'Yok', unit: snell.criticalDeg !== null ? '°' : '' },
          { label: 'İndis Oranı', value: fmt(st.n1 / st.n2, 2), unit: '' }
        ],
        headers: ['n₁', 'n₂', 'θ₁ (°)', 'θ₂ (°)', 'θₛ (°)', 'Olay'],
        row: [
          fmt(st.n1, 2),
          fmt(st.n2, 2),
          fmt(st.thetaI, 0),
          snell.isTIR ? '—' : fmt(snell.thetaRDeg, 1),
          snell.criticalDeg !== null ? fmt(snell.criticalDeg, 1) : 'Yok',
          snell.isTIR ? 'Tam Yansıma' : 'Kırılma'
        ],
        plot: {
          title: 'Kırılma – Gelme Açısı',
          xLabel: 'θ₁ (°)',
          yLabel: 'θ₂ (°)',
          xMin: 0,
          xMax: 85,
          yMin: 0,
          yMax: 90,
          color: PALETTE.emerald,
          curveFn: (ang) => {
            const r = solveSnell(st.n1, st.n2, ang);
            return r.isTIR ? NaN : r.thetaRDeg;
          },
          point: snell.isTIR ? null : { x: st.thetaI, y: snell.thetaRDeg }
        }
      };
    },
    setup3D(vp) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([1.8, 3.09, 7.65], [0, 1.83, 0], 1.05);
      if (typeof vp.makeStudioBench === 'function') vp.makeStudioBench(7.0, 3.2, 0);
      const yMid = 1.95;
      const ironMat = pbrMat(vp, 'castIron');
      const darkMat = pbrMat(vp, 'darkSteel');
      const steelMat = pbrMat(vp, 'steel');
      const brassMat = pbrMat(vp, 'brass');
      const root = new THREE.Group();
      vp.simRoot.add(root);

      // Stepped anodized optical spectrometer plinth + corner feet, brass molding & power LED
      addContactAO(vp, root, 0, 0.004, 0, 6.82, 3.12);
      const plinth = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.62, 0.21, 3.08)), darkMat);
      plinth.position.y = 0.135;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      const plinthLip = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.66, 0.032, 3.12)), brassMat);
      plinthLip.position.y = 0.242;
      const statusLed = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(0.042, 12, 10)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.0, roughness: 0.2 }))
      );
      statusLed.position.set(-2.78, 0.14, 1.555);
      const ctrlPlate = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.95, 0.11, 0.024)), ironMat);
      ctrlPlate.position.set(-2.50, 0.14, 1.545);
      root.add(plinth, plinthLip, ctrlPlate, statusLed);

      // 4 leveling feet, vertical cuvette corner stanchions, brass finials & top framing rails
      const footGeo = vp.track(new THREE.CylinderGeometry(0.11, 0.13, 0.03, 16));
      const postGeo = vp.track(new THREE.CylinderGeometry(0.042, 0.046, 3.44, 14));
      const finialGeo = vp.track(new THREE.CylinderGeometry(0.062, 0.056, 0.068, 16));
      for (const sx of [-3.20, 3.20]) {
        for (const sz of [-1.45, 1.45]) {
          const foot = new THREE.Mesh(footGeo, brassMat);
          foot.position.set(sx * 0.96, 0.015, sz * 0.96);
          const post = new THREE.Mesh(postGeo, darkMat);
          post.position.set(sx, yMid + 0.02, sz);
          post.castShadow = true;
          const finial = new THREE.Mesh(finialGeo, brassMat);
          finial.position.set(sx, yMid + 1.75, sz);
          root.add(foot, post, finial);
        }
      }
      const topLongGeo = vp.track(new THREE.BoxGeometry(6.48, 0.042, 0.048));
      const topSideGeo = vp.track(new THREE.BoxGeometry(0.048, 0.042, 2.98));
      const tF = new THREE.Mesh(topLongGeo, steelMat); tF.position.set(0, yMid + 1.72, 1.45);
      const tB = new THREE.Mesh(topLongGeo, steelMat); tB.position.set(0, yMid + 1.72, -1.45);
      const tL = new THREE.Mesh(topSideGeo, steelMat); tL.position.set(-3.20, yMid + 1.72, 0);
      const tR = new THREE.Mesh(topSideGeo, steelMat); tR.position.set(3.20, yMid + 1.72, 0);
      root.add(tF, tB, tL, tR);

      // Machined circular Hartl graduated protractor disk bezel + 24 radial brass tick marks
      const diskR = 1.78;
      const hartlRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(diskR, 0.046, 14, 72)), steelMat);
      hartlRing.position.set(0, yMid, -0.09);
      hartlRing.castShadow = true;
      const hartlInner = new THREE.Mesh(vp.track(new THREE.TorusGeometry(diskR - 0.14, 0.016, 10, 72)), brassMat);
      hartlInner.position.set(0, yMid, -0.09);
      const hartlSupport = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.068, 0.095, 0.28, 16)), ironMat);
      hartlSupport.position.set(0, 0.32, -0.09);
      hartlSupport.castShadow = true;
      root.add(hartlRing, hartlInner, hartlSupport);
      const tickMajGeo = vp.track(new THREE.BoxGeometry(0.028, 0.135, 0.028));
      const tickMinGeo = vp.track(new THREE.BoxGeometry(0.018, 0.08, 0.022));
      for (let deg = 0; deg < 360; deg += 15) {
        const r = deg2rad(deg);
        const isMaj = deg % 30 === 0;
        const rm = diskR - (isMaj ? 0.07 : 0.05);
        const tk = new THREE.Mesh(isMaj ? tickMajGeo : tickMinGeo, isMaj ? brassMat : steelMat);
        tk.position.set(Math.sin(r) * rm, yMid + Math.cos(r) * rm, -0.09);
        tk.rotation.z = -r;
        root.add(tk);
      }

      // Beveled solid borosilicate half-cylinder prism centered on interface (flips to denser medium)
      const prismShape = new THREE.Shape();
      prismShape.absarc(0, 0, 0.78, Math.PI, Math.PI * 2, false);
      prismShape.closePath();
      const prismGeo = vp.track(new THREE.ExtrudeGeometry(prismShape, {
        depth: 0.44, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.018, bevelSegments: 2
      }));
      prismGeo.translate(0, 0, -0.22);
      const halfPrism = new THREE.Mesh(prismGeo, vp.track(new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd, transparent: true, opacity: 0.46, roughness: 0.06, metalness: 0.04, clearcoat: 1.0, depthWrite: false
      })));
      halfPrism.position.set(0, yMid, 0);
      halfPrism.renderOrder = 4;

      // Luminous optical incidence hotspot & interface seam rails
      const seamMat = vp.track(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 }));
      const seamF = new THREE.Mesh(vp.track(new THREE.BoxGeometry(6.36, 0.022, 0.022)), seamMat);
      seamF.position.set(0, yMid, 1.44);
      const seamB = seamF.clone(); seamB.position.z = -1.44;
      const hotspot = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(0.056, 16, 14)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf43f5e, emissiveIntensity: 1.2, roughness: 0.1 }))
      );
      hotspot.position.set(0, yMid, 0);
      const hotspotRing = new THREE.Mesh(
        vp.track(new THREE.TorusGeometry(0.11, 0.012, 8, 28)),
        vp.track(new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.65, depthWrite: false }))
      );
      hotspotRing.position.set(0, yMid, 0.02);
      root.add(halfPrism, seamF, seamB, hotspot, hotspotRing);

      const med1 = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(6.36, 1.7, 2.88)),
        vp.track(new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.11, roughness: 0.14, depthWrite: false }))
      );
      med1.position.y = yMid + 0.85;
      const med2 = new THREE.Mesh(
        vp.track(new THREE.BoxGeometry(6.36, 1.7, 2.88)),
        vp.track(new THREE.MeshPhysicalMaterial({ color: 0x0284c7, transparent: true, opacity: 0.28, roughness: 0.10, depthWrite: false }))
      );
      med2.position.y = yMid - 0.85;
      const housing = new THREE.LineSegments(vp.track(new THREE.EdgesGeometry(med2.geometry)),
        vp.track(new THREE.LineBasicMaterial({ color: 0x285569, transparent: true, opacity: 0.70, depthWrite: false })));
      housing.position.copy(med2.position);
      housing.renderOrder = 20;
      const normal = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.014, 0.014, 3.48, 10)),
        vp.track(new THREE.MeshBasicMaterial({ color: 0x94a3b8 }))
      );
      normal.position.y = yMid;
      const normCapGeo = vp.track(new THREE.CylinderGeometry(0.052, 0.052, 0.055, 14));
      const nTop = new THREE.Mesh(normCapGeo, brassMat); nTop.position.set(0, yMid + 1.71, 0);
      const nBot = new THREE.Mesh(normCapGeo, brassMat); nBot.position.set(0, yMid - 1.70, 0);
      root.add(nTop, nBot);

      const sensorR = 1.78;
      const sensorTrack = vp.track(new THREE.TorusGeometry(sensorR, 0.018, 8, 84));
      const track = new THREE.Mesh(sensorTrack, steelMat);
      track.position.set(0, yMid, 0.065);
      root.add(track);
      const sensorGeo = vp.track(new THREE.CylinderGeometry(0.079, 0.079, 0.10, 18));
      const detector = color => {
        const mesh = new THREE.Mesh(sensorGeo, customMat(vp, { color, emissive: color, emissiveIntensity: 0.65 }));
        mesh.rotation.x = Math.PI / 2;
        root.add(mesh);
        return mesh;
      };
      const refDetector = detector(0xf8b755);
      const trDetector = detector(0x49e2b7);
      const criticalDetector = detector(0xa68af1);
      const status = addInstrumentDisplay(vp, root, [2.37, 2.83, 0.42], 1.79, 0.82);

      const incRay = vp.makeArrow3D(0xbc2345, 0.031, { overlay: true });
      const refRay = vp.makeArrow3D(0xa75b0b, 0.027, { overlay: true });
      const trRay = vp.makeArrow3D(0x07694d, 0.031, { overlay: true });

      // Precision machined laser diode carrier mounted on Hartl circular track (draggable)
      const laserHead = new THREE.Group();
      const emitterMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.95, roughness: 0.2 }));
      const saddle = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.24, 0.16, 0.22)), ironMat);
      saddle.position.set(0, 0.06, -0.05);
      saddle.castShadow = true;
      const laserBody = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.088, 0.096, 0.38, 22)), brassMat);
      laserBody.castShadow = true;
      const laserGrip = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.112, 0.112, 0.085, 20)), darkMat);
      laserGrip.position.y = 0.07;
      const finGeo = vp.track(new THREE.CylinderGeometry(0.106, 0.106, 0.022, 18));
      for (const fy of [-0.04, -0.095]) {
        const fin = new THREE.Mesh(finGeo, steelMat);
        fin.position.y = fy;
        laserHead.add(fin);
      }
      const tailKnob = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.056, 0.068, 0.07, 16)), darkMat);
      tailKnob.position.y = 0.22;
      const laserTip = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.052, 0.068, 0.048, 16)), emitterMat);
      laserTip.position.y = -0.205;
      laserHead.add(saddle, laserBody, laserGrip, tailKnob, laserTip);
      if (typeof vp.registerDragHandle3D === 'function') {
        vp.registerDragHandle3D(laserHead, {
          id: 'snellLaserAngle',
          controlId: 'thetaI',
          label: 'Gelme Açısı (θ₁)',
          unit: '°',
          axis: 'xy',
          min: 0,
          max: 85,
          step: 1,
          onDrag: (pt) => clamp(Math.round(rad2deg(Math.atan2(-pt.x, Math.max(0.15, pt.y - yMid)))), 0, 85)
        });
      }
      root.add(med1, med2, housing, normal, laserHead);
      const _simPtLight = new THREE.PointLight(0xfb923c, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      root.add(_simPtLight);
      return { incRay, refRay, trRay, refDetector, trDetector, criticalDetector, status, sensorR, laserHead, halfPrism, med1, med2, yMid, skipStudioPerimeter: true };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.incRay) return;
      const snell = solveSnell(st.n1, st.n2, st.thetaI);
      const t1 = deg2rad(st.thetaI);
      const yMid = ctx.yMid ?? 1.95;
      const L = ctx.sensorR;
      const ix = -Math.sin(t1) * L;
      const iy = Math.cos(t1) * L;
      if (ctx.laserHead) {
        ctx.laserHead.position.set(ix, yMid + iy, 0);
        ctx.laserHead.rotation.z = t1;
      }
      if (ctx.halfPrism) {
        ctx.halfPrism.rotation.z = st.n1 > st.n2 ? Math.PI : 0;
        ctx.halfPrism.visible = Math.abs(st.n1 - st.n2) > 0.02;
      }
      if (ctx.med1?.material && ctx.med2?.material) {
        ctx.med1.material.opacity = clamp(0.06 + (st.n1 - 1) * 0.22, 0.06, 0.34);
        ctx.med2.material.opacity = clamp(0.06 + (st.n2 - 1) * 0.22, 0.06, 0.34);
      }
      const tipRadius = L - 0.185;
      const startX = -Math.sin(t1) * tipRadius;
      const startY = Math.cos(t1) * tipRadius;
      ctx.incRay.set([startX, yMid + startY, 0], [-startX, -startY, 0]);
      const refX = Math.sin(t1) * L;
      const refY = Math.cos(t1) * L;
      ctx.refRay.set([0, yMid, 0], [refX, refY, 0]);
      ctx.refDetector.position.set(refX, yMid + refY, 0);
      ctx.trDetector.visible = !snell.isTIR;
      ctx.trRay.group.visible = !snell.isTIR;
      if (!snell.isTIR) {
        const trX = Math.sin(snell.radR) * L;
        const trY = -Math.cos(snell.radR) * L;
        ctx.trRay.set([0, yMid, 0], [trX, trY, 0]);
        ctx.trDetector.position.set(trX, yMid + trY, 0);
      }
      ctx.criticalDetector.visible = snell.criticalDeg !== null;
      if (ctx.criticalDetector.visible) {
        const critical = deg2rad(snell.criticalDeg);
        ctx.criticalDetector.position.set(-L * Math.sin(critical), yMid + L * Math.cos(critical), 0);
      }
      const result = snell.isTIR ? 'Tam yansıma' : `θ₂ = ${fmt(snell.thetaRDeg, 1)}°`;
      ctx.status.paint([st.n1, st.n2, st.thetaI].join('/'), g => {
        g.fillStyle = '#a8dacf';
        g.font = '650 29px system-ui';
        g.fillText(`n₁ ${fmt(st.n1, 2)}  →  n₂ ${fmt(st.n2, 2)}`, 23, 50);
        g.fillStyle = snell.isTIR ? '#ffd18a' : '#a4f3c7';
        g.font = '700 42px system-ui';
        g.fillText(result, 22, 115, 465);
        g.fillStyle = '#e3f1ed';
        g.font = '550 26px system-ui';
        g.fillText(snell.criticalDeg === null ? `θ₁ = ${st.thetaI}°` :
          `θ₁ = ${st.thetaI}°  ·  θₛ = ${fmt(snell.criticalDeg, 1)}°`, 23, 173);
      });
    },
    render3D(vp, st) {
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  },

  /* =========================================================================
   * FİZ.11.3.9 — İnce ve Kalın Kenarlı Merceklerde Işın İzleme ve Görüntü
   * ========================================================================= */
  {
    code: 'FİZ.11.3.9',
    grade: 11,
    theme: 'Optik',
    mode: '2d',
    supports3D: true,
    title: 'Merceklerde Odak ve Görüntü',
    skill: 'FBAB7 • Işın İzleme ve Deney Tasarımı',
    outcome: 'Yakınsak (ince kenarlı) ve ıraksak (kalın kenarlı) merceklerin optik merkezini ve odak noktasını ışın gözlemleriyle belirler; özel ışınlar ve görüntü oluşumunu deneyle analiz eder.',
    context: 'Lazer ışınıyla merceğin optik merkezi (O) ve odak noktasını (F) keşfetme; fotoğraf makinesi objektifi, büyüteç ve miyop gözlüğü görüntü deneyi.',
    screens: [
      {
        id: 'rays',
        label: '1. Nokta Keşfi ve Özel Işınlar',
        icon: '🔦',
        kicker: 'TYMM KEŞİF DÜZENEĞİ',
        desc: 'Lazeri taşıyıp döndürerek optik merkezi (O), odak noktasını (F) ve 2F noktasını kendiniz belirleyin; özel ışınları tek tek inceleyin.'
      },
      {
        id: 'image',
        label: '2. Görüntü ve Büyüteç',
        icon: '🕯️',
        kicker: 'DENEY TASARIMI',
        desc: 'Mumu 2F dışından odağa ve odak içine (büyüteç) sürükleyerek gerçek ve sanal görüntü oluşumunu yalın ışınlarla inceleyin.'
      },
      {
        id: 'combined',
        label: '3. Serbest Lazer ve Görüntü',
        icon: '🔬',
        kicker: 'ETKİLEŞİMLİ DENEY',
        desc: 'Cisim-görüntü düzeneği üzerinde taşınabilir ve döndürülebilir lazerle kırılma yolunu serbestçe test edin.'
      }
    ],
    steps: [
      'Tahmin Et: İnce ve kalın kenarlı merceklerde cisim odağa yaklaştırıldığında görüntü nasıl değişir? Hangi mercek perdeye gerçek görüntü düşürür?',
      'Gözle: Özel ışınları kontrol et; ardından cisim uzaklığını 2F ve F noktalarına göre değiştirip görüntünün yönü, boyu ve türünü kaydet.',
      'Açıkla: Yakınsak ve ıraksak merceklerin görüntü oluşumundaki farkları odak noktası ve kırılan ışın kesişimleriyle açıkla.'
    ],
    misconception: 'Merceğin yarısı kapatıldığında görüntünün de yarısının kaybolacağı sanılır. Oysa cismin her noktasından merceğin tüm yüzeyine ışın gittiğinden görüntü tam kalır, yalnızca parlaklığı azalır.',
    boundary: 'İnce mercek ve paraksiyel yaklaşım geçerlidir; renk sapması ihmal edilir.',
    legend: [
      { screen: 'rays', color: PALETTE.orange, label: 'Etkileşimli Lazer' },
      { screen: 'rays', color: PALETTE.amber, label: 'Öğrenci İşaretçisi (O, F, 2F)' },
      { screen: 'rays', color: PALETTE.red, label: 'Özel Işın' },
      { screen: 'image', color: PALETTE.amber, label: 'Cisim' },
      { screen: 'image', color: PALETTE.emerald, label: 'Gerçek Görüntü' },
      { screen: 'image', color: PALETTE.violet, label: 'Sanal Görüntü' }
    ],
    controls: [
      {
        id: 'lensType',
        label: 'Mercek Türü',
        type: 'select',
        default: 'convex',
        options: [
          { value: 'convex', label: 'İnce Kenarlı (Yakınsak)' },
          { value: 'concave', label: 'Kalın Kenarlı (Iraksak)' }
        ]
      },
      {
        id: 'pointMode',
        visibleWhen: st => st.activeScreen !== 'combined',
        screen: 'rays',
        label: 'O, F, 2F Noktaları',
        type: 'select',
        default: 'discover',
        options: [
          { value: 'discover', label: 'Keşif (Öğrenci İşaretler)' },
          { value: 'reveal', label: 'Rehber (Noktaları Göster)' }
        ]
      },
      {
        id: 'rayMode',
        visibleWhen: st => st.activeScreen !== 'combined',
        screen: 'rays',
        label: 'Işın Seçimi',
        type: 'select',
        default: 'laser',
        options: [
          { value: 'laser', label: 'Yalnızca Etkileşimli Lazer' },
          { value: 'parallel', label: '1. Paralel Işın' },
          { value: 'center', label: '2. Optik Merkez Işını' },
          { value: 'focus', label: '3. Odak Işını' },
          { value: 'compare', label: 'Karşılaştır (Yakınsak vs. Iraksak)' },
          { value: 'all', label: 'Tüm Özel Işınlar' }
        ]
      },
      { id: 'f', label: 'Odak Uzaklığı', min: 1.0, max: 3.0, step: 0.2, default: 2.0, unit: 'm' },
      { id: 'rayH', screen: 'rays', label: 'Işın Yüksekliği', min: 0.6, max: 2.1, step: 0.1, default: 1.4, unit: 'm' },
      {
        id: 'imageRays',
        visibleWhen: st => st.activeScreen !== 'combined',
        screen: 'image',
        label: 'Görüntü Işınları',
        type: 'select',
        default: 'two',
        options: [
          { value: 'one', label: '1. Işın (Paralel → F)' },
          { value: 'two', label: '2 Temel Işın (Kesişim)' },
          { value: 'three', label: '3 Özel Işın (Doğrulama)' },
          { value: 'laser', label: 'Serbest Lazer + 1. Işın' },
          { value: 'none', label: 'Yalnızca Cisim ve Görüntü' }
        ]
      },
      { id: 'dObj', screen: 'image', label: 'Cisim Uzaklığı', min: 0.6, max: 6.5, step: 0.1, default: 4.4, unit: 'm' },
      { id: 'hObj', screen: 'image', label: 'Cisim Boyu', min: 0.5, max: 2.0, step: 0.1, default: 1.3, unit: 'm' },
      { id: 'dScreen', screen: 'image', label: 'Perde Konumu', min: 0.6, max: 6.8, step: 0.1, default: 3.7, unit: 'm' }
    ],
    presets: [
      { screen: 'rays', targetScreen: 'rays', label: 'İnce Kenarlı · Keşif', values: { lensType: 'convex', pointMode: 'discover', rayMode: 'laser', f: 2.0 } },
      { screen: 'rays', targetScreen: 'rays', label: 'Kalın Kenarlı · Keşif', values: { lensType: 'concave', pointMode: 'discover', rayMode: 'laser', f: 2.2 } },
      { screen: 'rays', targetScreen: 'rays', label: 'Yakınsak vs. Iraksak', values: { pointMode: 'reveal', rayMode: 'compare', f: 2.0, rayH: 1.4 } },
      { screen: 'image', label: 'Objektif', values: { lensType: 'convex', f: 2.0, dObj: 5.2, hObj: 1.3, imageRays: 'two' } },
      { screen: 'image', label: 'Projektör', values: { lensType: 'convex', f: 2.0, dObj: 3.0, hObj: 1.1, imageRays: 'two' } },
      { screen: 'image', label: 'Büyüteç', values: { lensType: 'convex', f: 2.2, dObj: 1.3, hObj: 1.0, imageRays: 'two' } },
      { screen: 'image', label: 'Kalın Kenarlı', values: { lensType: 'concave', f: 2.2, dObj: 3.6, hObj: 1.5, imageRays: 'two' } }
    ],
    probe: {
      question: 'Odak uzaklığı 20 cm olan ince kenarlı bir merceğin 30 cm uzağına konulan cismin görüntüsü merceğin diğer tarafında kaç cm uzakta oluşur?',
      options: ['12 cm', '30 cm', '60 cm', '90 cm'],
      correct: 2,
      explanation: 'İnce kenarlı mercekte 20 cm odak uzaklığı için 30 cm uzağa konulan cismin görüntüsü merceğin diğer tarafında 60 cm uzakta, gerçek ve ters olarak oluşur.'
    },
    init(st) {
      st.laserX = -5.6;
      st.laserY = st.rayH ?? 1.4;
      st.laserAim = 0;
      st.pinO = -1.2;
      st.pinF = 3.5;
      st.pin2F = 5.4;
      st.pulseT = 0;
    },
    onControlChange(st, id) {
      if (id === 'rayH') st.laserY = st.rayH;
    },
    update(st, dt) { st.pulseT = (st.pulseT || 0) + clamp(dt || 0, 0, 0.05); },
    render2D(lab, st) {
      lab.setView(0, 0, 14.8);
      lab.setRayPulse(st.pulseT || 0);
      lab.drawStudioBay({ mode: 'optics' });
      const ctx = lab.ctx;
      const c = lab.colors;
      const screen = st.activeScreen || 'rays';
      const isRays = screen === 'rays';
      const isImage = screen === 'image';
      const isCombined = screen === 'combined';

      // Side-by-side TYMM comparison mode: Converging vs Diverging lens with identical |f|
      if (isRays && st.rayMode === 'compare') {
        const fAbs = clamp(st.f || 2.0, 1.0, 2.6);
        const yh = clamp(st.rayH || 1.4, 0.6, 2.0);
        const pMidTop = lab.toScreen(0, 3.6);
        const pMidBot = lab.toScreen(0, -3.5);
        ctx.save();
        ctx.strokeStyle = lab.isDark ? 'rgba(148,163,184,0.32)' : 'rgba(71,85,105,0.28)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.moveTo(pMidTop.x, pMidTop.y); ctx.lineTo(pMidBot.x, pMidBot.y); ctx.stroke();
        ctx.restore();

        const bays = [
          { cx: -3.7, kind: 'convex', title: 'İnce Kenarlı (Yakınsak) · Işınları Toplar', col: PALETTE.emerald },
          { cx: 3.7, kind: 'concave', title: 'Kalın Kenarlı (Iraksak) · Işınları Dağıtır', col: PALETTE.violet }
        ];
        for (const bay of bays) {
          const xMin = bay.cx - 3.3;
          const xMax = bay.cx + 3.3;
          lab.drawLabBench(-3.0, xMin, xMax, { thickness: 0.34, ticks: false });
          drawOpticalBenchMount(lab, bay.cx, -2.2, -3.0, { stemW: 6, riderW: 24 });
          const pAL = lab.toScreen(xMin, 0);
          const pAR = lab.toScreen(xMax, 0);
          ctx.save();
          ctx.strokeStyle = c.axis;
          ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(pAL.x, pAL.y); ctx.lineTo(pAR.x, pAR.y); ctx.stroke();
          ctx.restore();
          drawOpticalGlassLens(lab, bay.cx, 0, 4.4, bay.kind);
          drawFocalPoint(lab, bay.cx - fAbs, 'F', PALETTE.cyan);
          drawFocalPoint(lab, bay.cx + fAbs, 'F', PALETTE.cyan);
          for (const s of [1, -1]) {
            const y0 = s * yh;
            lab.drawLightRay(xMin + 0.15, y0, bay.cx, y0, { color: PALETTE.red, chevron: true });
            if (bay.kind === 'convex') {
              const end = clipRaySegment(bay.cx, y0, bay.cx + fAbs * 2.2, y0 - y0 * 2.2, bay.cx, xMax, -2.6, 2.6);
              lab.drawLightRay(bay.cx, y0, end.x, end.y, { color: PALETTE.red, chevron: true });
            } else {
              const end = clipRaySegment(bay.cx, y0, bay.cx + fAbs * 2.2, y0 + y0 * 2.2, bay.cx, xMax, -2.6, 2.6);
              lab.drawLightRay(bay.cx, y0, end.x, end.y, { color: PALETTE.red, chevron: true });
              lab.drawLightRay(bay.cx, y0, bay.cx - fAbs, 0, { color: PALETTE.violet, dashed: true });
            }
          }
          lab.queueLabel(bay.title, bay.cx, 2.95, { color: bay.col, center: true, size: 12, bold: true });
        }
        return;
      }

      const isConvex = st.lensType === 'convex';
      const fEff = isConvex ? st.f : -st.f;
      const dObj = st.dObj || 4.4;
      const hObj = st.hObj || 1.3;
      const opt = solveOptics(fEff, dObj, hObj);
      const targetFx = isConvex ? st.f : -st.f;
      const target2Fx = targetFx * 2;
      const discoverMode = isRays && (st.pointMode || 'discover') === 'discover';

      // Graduated optical bench rail, end-stop bumpers, leveling feet & precision sliding lens carrier
      lab.drawLabBench(-3.0, -7.5, 7.5, { thickness: 0.38, ticks: true });
      drawOpticalRailHardware(lab, -3.0, -7.5, 7.5, 0.38);
      drawOpticalBenchMount(lab, 0, -2.72, -3.0, { stemW: 7, riderW: 32 });
      if (!discoverMode) {
        ctx.save();
        for (const [markX, colM] of [[-st.f, '#22d3ee'], [st.f, '#22d3ee'], [-2 * st.f, '#60a5fa'], [2 * st.f, '#60a5fa']]) {
          if (markX >= -7.2 && markX <= 7.2) {
            const pm = lab.toScreen(markX, -3.0);
            ctx.fillStyle = '#334155';
            ctx.strokeStyle = colM;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(pm.x - 5.5, pm.y - 5.5, 11, 5.5, [2, 2, 0, 0]);
            ctx.fill();
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Optical axis
      const pL = lab.toScreen(-7.5, 0);
      const pR = lab.toScreen(7.5, 0);
      ctx.save();
      ctx.strokeStyle = c.axis;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pL.x, pL.y);
      ctx.lineTo(pR.x, pR.y);
      ctx.stroke();
      ctx.restore();

      // Photorealistic biconvex/biconcave glass lens + anodized top/bottom lens-holder saddle jaws
      drawOpticalGlassLens(lab, 0, 0, 5.5, isConvex ? 'convex' : 'concave');
      {
        const pLTop = lab.toScreen(0, 2.75);
        const pLBot = lab.toScreen(0, -2.75);
        const jawW = isConvex ? 16 : 24;
        ctx.save();
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.roundRect(pLTop.x - jawW * 0.5, pLTop.y - 5.5, jawW, 8.5, 2.2);
        ctx.roundRect(pLBot.x - jawW * 0.5, pLBot.y - 3, jawW, 8.5, 2.2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.roundRect(pLTop.x - 3.5, pLTop.y - 9.5, 7, 4.2, 1.2);
        ctx.fill();
        ctx.restore();
      }

      // Key optical points: Student Discovery Pins vs Revealed Guide Points
      if (discoverMode) {
        if (typeof st.pinO !== 'number') st.pinO = -1.2;
        if (typeof st.pinF !== 'number') st.pinF = isConvex ? 3.5 : -3.4;
        if (typeof st.pin2F !== 'number') st.pin2F = isConvex ? 5.4 : -5.4;

        const tol = 0.24;
        const foundO = Math.abs(st.pinO - 0) <= tol;
        // Accept either +f or -f for F, and ±2f for 2F (since lenses have symmetric focal points on both sides!)
        const foundF = Math.abs(Math.abs(st.pinF) - st.f) <= tol;
        const found2F = Math.abs(Math.abs(st.pin2F) - 2 * st.f) <= tol;

        const dispO = foundO ? 0 : st.pinO;
        const dispF = foundF ? (st.pinF >= 0 ? st.f : -st.f) : st.pinF;
        const disp2F = found2F ? (st.pin2F >= 0 ? 2 * st.f : -2 * st.f) : st.pin2F;

        drawStudentPin(lab, dispO, 'O', foundO, PALETTE.amber);
        drawStudentPin(lab, dispF, 'F', foundF, PALETTE.cyan);
        drawStudentPin(lab, disp2F, '2F', found2F, PALETTE.blue);

        lab.registerHandle('pin_O', dispO, -0.78, (wx) => {
          const snapped = Math.abs(wx) <= tol ? 0 : clamp(wx, -7.0, 7.0);
          st.pinO = Number(snapped.toFixed(2));
          if (st.syncUI) st.syncUI();
        }, { radius: 16, color: foundO ? PALETTE.emerald : PALETTE.amber, hint: 'Optik Merkez (O)' });

        lab.registerHandle('pin_F', dispF, -0.78, (wx) => {
          const nearPos = Math.abs(wx - st.f) <= tol;
          const nearNeg = Math.abs(wx + st.f) <= tol;
          const snapped = nearPos ? st.f : (nearNeg ? -st.f : clamp(wx, -7.0, 7.0));
          st.pinF = Number(snapped.toFixed(2));
          if (st.syncUI) st.syncUI();
        }, { radius: 16, color: foundF ? PALETTE.emerald : PALETTE.cyan, hint: 'Odak Noktası (F)' });

        lab.registerHandle('pin_2F', disp2F, -0.78, (wx) => {
          const nearPos = Math.abs(wx - 2 * st.f) <= tol;
          const nearNeg = Math.abs(wx + 2 * st.f) <= tol;
          const snapped = nearPos ? 2 * st.f : (nearNeg ? -2 * st.f : clamp(wx, -7.0, 7.0));
          st.pin2F = Number(snapped.toFixed(2));
          if (st.syncUI) st.syncUI();
        }, { radius: 16, color: found2F ? PALETTE.emerald : PALETTE.blue, hint: '2F Noktası' });
      } else {
        drawFocalPoint(lab, 0, 'O', PALETTE.emerald);
        drawFocalPoint(lab, -st.f, 'F', PALETTE.cyan);
        drawFocalPoint(lab, st.f, "F'", PALETTE.cyan);
        drawFocalPoint(lab, -2 * st.f, '2F', PALETTE.blue);
        drawFocalPoint(lab, 2 * st.f, "2F'", PALETTE.blue);

        lab.registerHandle('focal_point', -st.f, 0, (wx) => {
          const newF = clamp(Math.abs(wx), 1.0, 3.0);
          st.f = Number(newF.toFixed(1));
          if (st.syncUI) st.syncUI();
        }, { radius: 14, color: PALETTE.cyan, hint: 'F Odağı' });
      }

      // Helper: Interactive movable + rotatable laser pointer on the left of the lens
      const drawInteractiveLensLaser = () => {
        const { x: lsx, y: lsy, aim: laim, dx: ldx, dy: ldy, hit: lyHit, reachesLens, slope: m2 } =
          freeLensLaser(st, fEff);

        if (reachesLens) {
          lab.drawLightRay(lsx, lsy, 0, lyHit, { color: PALETTE.orange, chevron: true });
          const outEnd = clipRaySegment(0, lyHit, 7.4, lyHit + m2 * 7.4, 0, 7.4, -2.9, 3.6);
          lab.drawLightRay(0, lyHit, outEnd.x, outEnd.y, { color: PALETTE.orange, chevron: true });

          if (!isConvex) {
            const virtEnd = clipRaySegment(0, lyHit, -7.2, lyHit - m2 * 7.2, -7.2, 0, -2.9, 3.6);
            lab.drawLightRay(0, lyHit, virtEnd.x, virtEnd.y, { color: PALETTE.violet, dashed: true });
          }
        } else {
          const passEnd = clipRaySegment(lsx, lsy, lsx + ldx * 16, lsy + ldy * 16, -7.4, 7.4, -2.9, 3.6);
          lab.drawLightRay(lsx, lsy, passEnd.x, passEnd.y, { color: PALETTE.orange, chevron: true });
        }

        lab.drawLaserHousing(lsx, lsy, laim, PALETTE.orange);
        const lAimDist = 1.4;
        const lax = lsx + lAimDist * ldx;
        const lay = lsy + lAimDist * ldy;
        drawLaserAimCue(lab, lax, lay, laim, PALETTE.orange);

        lab.registerHandle('laser_pos', lsx, lsy, (wx, wy) => {
          st.laserX = Number(clamp(wx, -6.9, -0.8).toFixed(2));
          st.laserY = Number(clamp(wy, -2.4, 2.5).toFixed(2));
          if (st.syncUI) st.syncUI();
        }, { radius: 18, color: PALETTE.orange, hint: 'Lazeri Taşı' });

        lab.registerHandle('laser_aim', lax, lay, (wx, wy) => {
          const rawAngle = Math.atan2(wy - st.laserY, wx - st.laserX);
          const snapped = Math.abs(rawAngle) < deg2rad(2.5) ? 0 : rawAngle;
          st.laserAim = clamp(snapped, -deg2rad(68), deg2rad(68));
          if (st.syncUI) st.syncUI();
        }, { radius: 14, color: PALETTE.amber, hint: 'Açıyı Döndür' });
      };

      // 1. SCREEN 1: DISCOVERY & ONE-AT-A-TIME SPECIAL RAYS
      if (isRays) {
        const rayMode = st.rayMode || 'laser';
        const ySpan = st.rayH || 1.4;
        const showSpecial = (k) => rayMode === k || rayMode === 'all';

        if (rayMode === 'laser') {
          drawInteractiveLensLaser();
        }

        // Special Ray 1: Parallel to axis
        if (showSpecial('parallel')) {
          const heights = rayMode === 'parallel' ? [ySpan, -ySpan] : [ySpan];
          heights.forEach((yh) => {
            lab.drawLightRay(-7.2, yh, 0, yh, { color: PALETTE.red, chevron: true });
            if (isConvex) {
              const tEnd = 7.4 / Math.max(0.5, st.f);
              lab.drawLightRay(0, yh, st.f * tEnd, yh - yh * tEnd, { color: PALETTE.red, chevron: true });
            } else {
              const tEnd = 7.2 / Math.max(0.5, st.f);
              lab.drawLightRay(0, yh, st.f * tEnd, yh + yh * tEnd, { color: PALETTE.red, chevron: true });
              lab.drawLightRay(0, yh, -st.f, 0, { color: PALETTE.violet, dashed: true });
            }
          });
          lab.registerHandle('ray_aperture', -5.2, ySpan, (wx, wy) => {
            st.rayH = Number(clamp(Math.abs(wy), 0.6, 2.1).toFixed(2));
            if (st.syncUI) st.syncUI();
          }, { radius: 14, color: PALETTE.red, hint: 'Işın Yüksekliği' });
        }

        // Special Ray 2: Through Optical Center O -> undeviated
        if (showSpecial('center')) {
          const slopeC = -1.6 / 5.5;
          lab.drawLightRay(-5.5, 1.6, 5.5, 5.5 * slopeC, { color: PALETTE.cyan, chevron: true });
        }

        // Special Ray 3: Through / toward Focus -> refracts parallel
        if (showSpecial('focus')) {
          const yHit = -1.2;
          if (isConvex) {
            const slope = yHit / st.f;
            const sy = slope * (-6.2 + st.f);
            lab.drawLightRay(-6.2, sy, 0, yHit, { color: PALETTE.emerald, chevron: true });
            lab.drawLightRay(0, yHit, 7.2, yHit, { color: PALETTE.emerald, chevron: true });
          } else {
            const slope = -yHit / st.f;
            const sy = yHit + slope * -6.2;
            lab.drawLightRay(-6.2, sy, 0, yHit, { color: PALETTE.emerald, chevron: true });
            lab.drawLightRay(0, yHit, st.f, 0, { color: PALETTE.violet, dashed: true });
            lab.drawLightRay(0, yHit, 7.2, yHit, { color: PALETTE.emerald, chevron: true });
          }
        }

        if (discoverMode) {
          const tol = 0.24;
          const foundCount = (Math.abs(st.pinO) <= tol ? 1 : 0)
            + (Math.abs(Math.abs(st.pinF) - st.f) <= tol ? 1 : 0)
            + (Math.abs(Math.abs(st.pin2F) - 2 * st.f) <= tol ? 1 : 0);
          lab.queueLabel(
            foundCount === 3
              ? 'Tebrikler! Optik Merkez (O), Odak (F) ve 2F noktalarının tamamı bulundu'
              : `Keşif Görevi: Lazerle ışın gönderip O?, F?, 2F? işaretçilerini doğru konuma sürükleyin (${foundCount}/3)`,
            0, 3.15, { color: foundCount === 3 ? PALETTE.emerald : PALETTE.amber, center: true, size: 12.5, bold: true }
          );
        }
      }

      // 2. IMAGE & COMBINED SCREENS (Clean Candle, Image & Selectable Principal Rays)
      if (isImage || isCombined) {
        const xObj = -dObj;
        const yObj = hObj;
        drawOpticalArrow(lab, xObj, yObj, { color: PALETTE.amber, label: 'Cisim', benchY: -3.0, time: st.t || 0 });

        const xImg = opt.atFocus ? null : opt.dImg;
        const yImg = opt.atFocus ? null : opt.hImg;
        const imgRayChoice = isCombined ? 'none' : (st.imageRays || 'two');
        const showRay1 = imgRayChoice !== 'none';
        const showRay2 = imgRayChoice === 'two' || imgRayChoice === 'three';

        // Ray 1: Parallel -> Focus
        if (showRay1) {
          lab.drawLightRay(xObj, yObj, 0, yObj, { color: PALETTE.red });
          if (isConvex) {
            const tEnd = 7.4 / Math.max(0.5, st.f);
            const r1End = clipRaySegment(0, yObj, st.f * tEnd, yObj - yObj * tEnd, 0, 7.4, -2.95, 3.5);
            lab.drawLightRay(0, yObj, r1End.x, r1End.y, { color: PALETTE.red });
            if (!opt.atFocus && !opt.isReal) {
              const vp = clipRaySegment(0, yObj, xImg, yImg, -7.2, 0, -2.95, 3.5);
              lab.drawLightRay(0, yObj, vp.x, vp.y, { color: PALETTE.violet, dashed: true });
            }
          } else {
            const tEnd = 7.2 / Math.max(0.5, st.f);
            const r1End = clipRaySegment(0, yObj, st.f * tEnd, yObj + yObj * tEnd, 0, 7.4, -2.95, 3.5);
            lab.drawLightRay(0, yObj, r1End.x, r1End.y, { color: PALETTE.red });
            lab.drawLightRay(0, yObj, -st.f, 0, { color: PALETTE.violet, dashed: true });
          }
        }

        // Ray 2: Through optical center O -> straight undeviated
        if (showRay2) {
          const slopeC = -yObj / dObj;
          const r2End = clipRaySegment(xObj, yObj, 7.2, 7.2 * slopeC, -7.4, 7.4, -2.95, 3.5);
          lab.drawLightRay(xObj, yObj, r2End.x, r2End.y, { color: PALETTE.cyan });
          if (!opt.atFocus && !opt.isReal) {
            const vp = clipRaySegment(0, 0, xImg, yImg, -7.2, 0, -2.95, 3.5);
            lab.drawLightRay(0, 0, vp.x, vp.y, { color: PALETTE.violet, dashed: true });
          }
        }

        // Optional Ray 3: Through Focus -> parallel (only when user picks 3 rays)
        if (imgRayChoice === 'three' && (Math.abs(dObj - st.f) > 0.18 || !isConvex)) {
          const yHit3 = isConvex
            ? yObj * (-st.f / (dObj - st.f))
            : yObj * (st.f / (dObj + st.f));
          if (Math.abs(yHit3) <= 3.1) {
            lab.drawLightRay(xObj, yObj, 0, yHit3, { color: PALETTE.emerald });
            lab.drawLightRay(0, yHit3, 7.2, yHit3, { color: PALETTE.emerald });
            if (!opt.atFocus && !opt.isReal) {
              lab.drawLightRay(0, yHit3, clamp(xImg, -7.2, 0), yHit3, { color: PALETTE.violet, dashed: true });
            }
          }
        }

        // Optional interactive laser (Combined screen or when user picks 'laser')
        if (isCombined || imgRayChoice === 'laser') {
          drawInteractiveLensLaser();
        }

        // Movable frosted-glass lab projection screen on optical bench (+x side of lens)
        const dScreen = clamp(st.dScreen ?? 3.7, 0.6, 6.8);
        drawFrostedLabScreen(lab, dScreen, -3.0, opt, xImg, yImg);
        lab.registerHandle('screen', dScreen, -1.8, (wx) => {
          st.dScreen = Number(clamp(wx, 0.6, 6.8).toFixed(1));
          if (st.syncUI) st.syncUI();
        }, { radius: 16, color: PALETTE.emerald, hint: 'Perdeyi Kaydır' });

        // Image arrow + observer eye for virtual images
        if (opt.atFocus) {
          lab.queueLabel('Görüntü Sonsuzda', 3.2, 2.3, { color: PALETTE.violet, size: 13, bold: true });
        } else if (Math.abs(xImg) <= 7.2 && Math.abs(yImg) <= 3.2) {
          if (!opt.isReal) {
            drawObserverEyeIcon(lab, 6.35, 0.55, false);
          }
          drawOpticalArrow(lab, xImg, yImg, {
            color: opt.isReal ? PALETTE.emerald : PALETTE.violet,
            dashed: !opt.isReal,
            label: opt.isReal ? 'Gerçek Görüntü' : 'Sanal Görüntü'
          });
        } else {
          lab.queueLabel('Görüntü sahne dışında', 3.2, 2.3, { color: PALETTE.violet, size: 12.5 });
        }

        lab.registerHandle('obj', xObj, yObj, (wx, wy) => {
          st.dObj = Number(clamp(-wx, 0.6, 6.5).toFixed(2));
          st.hObj = Number(clamp(wy, 0.5, 2.0).toFixed(2));
          if (st.syncUI) st.syncUI();
        }, { radius: 16, color: PALETTE.amber, hint: 'Cisim' });

        const desc = opt.atFocus
          ? 'Cisim odakta: Görüntü sonsuzda oluşur'
          : `${opt.isReal ? 'Gerçek' : 'Sanal'}, ${opt.isInverted ? 'Ters' : 'Düz'}, Büyütme: ${fmt(Math.abs(opt.magnification), 2)}×`;
        lab.queueLabel(`Görüntü: ${desc}`, 0, 3.15, {
          color: opt.isReal ? PALETTE.emerald : PALETTE.violet,
          center: true,
          size: 13,
          bold: true
        });
      }
    },
    measure(st) {
      const isConvex = st.lensType === 'convex';
      const fEff = isConvex ? st.f : -st.f;
      const dObj = st.dObj || 4.4;
      const hObj = st.hObj || 1.3;
      const opt = solveOptics(fEff, dObj, hObj);
      const screen = st.activeScreen || 'rays';
      const kind = opt.atFocus
        ? 'Sonsuzda'
        : `${opt.isReal ? 'Gerçek' : 'Sanal'}, ${opt.isInverted ? 'Ters' : 'Düz'}`;

      if (screen === 'rays') {
        const discoverMode = (st.pointMode || 'discover') === 'discover';
        const tol = 0.24;
        const foundCount = (Math.abs(st.pinO ?? -1.2) <= tol ? 1 : 0)
          + (Math.abs(Math.abs(st.pinF ?? 3.5) - st.f) <= tol ? 1 : 0)
          + (Math.abs(Math.abs(st.pin2F ?? 5.4) - 2 * st.f) <= tol ? 1 : 0);

        return {
          metrics: discoverMode
            ? [
                { label: 'Mercek Türü', value: isConvex ? 'İnce Kenarlı' : 'Kalın Kenarlı', unit: '' },
                { label: 'Bulunan Noktalar', value: `${foundCount} / 3`, unit: '(O, F, 2F)' },
                { label: 'Odak Uzaklığı', value: fmt(st.f, 2), unit: 'm' },
                { label: '2F Uzaklığı', value: fmt(st.f * 2, 2), unit: 'm' },
                { label: 'Lazer Açısı', value: fmt(rad2deg(st.laserAim || 0), 1), unit: '°' },
                { label: 'Lazer Yüksekliği', value: fmt(st.laserY ?? 1.4, 2), unit: 'm' }
              ]
            : [
                { label: 'Mercek Türü', value: isConvex ? 'İnce Kenarlı' : 'Kalın Kenarlı', unit: '' },
                { label: 'Odak Uzaklığı', value: fmt(st.f, 2), unit: 'm' },
                { label: '2F Uzaklığı', value: fmt(st.f * 2, 2), unit: 'm' },
                { label: 'Lazer Açısı', value: fmt(rad2deg(st.laserAim || 0), 1), unit: '°' }
              ],
          headers: ['Mercek', 'f (m)', '2F (m)', 'Kırılma Türü'],
          row: [
            isConvex ? 'İnce Kenarlı' : 'Kalın Kenarlı',
            fmt(fEff, 1),
            fmt(fEff * 2, 1),
            isConvex ? 'Odakta Toplar' : 'Odaktan Dağıtır'
          ],
          plot: imageDistancePlot(fEff, dObj, opt, PALETTE.emerald)
        };
      }

      return {
        metrics: [
          { label: 'Görüntü Uzaklığı', value: opt.atFocus ? '∞' : fmt(opt.dImg, 2), unit: opt.atFocus ? '' : 'm' },
          { label: 'Görüntü Boyu', value: opt.atFocus ? '—' : fmt(Math.abs(opt.hImg), 2), unit: opt.atFocus ? '' : 'm' },
          { label: 'Büyütme', value: opt.atFocus ? '—' : fmt(opt.magnification, 2), unit: opt.atFocus ? '' : '×' },
          { label: 'Görüntü Türü', value: kind, unit: '' }
        ],
        headers: ['Mercek', 'f (m)', 'dₒ (m)', 'dᵢ (m)', 'm', 'Özellik'],
        row: [
          isConvex ? 'İnce Kenarlı' : 'Kalın Kenarlı',
          fmt(fEff, 1),
          fmt(dObj, 2),
          opt.atFocus ? '∞' : fmt(opt.dImg, 2),
          opt.atFocus ? '—' : fmt(opt.magnification, 2),
          kind
        ],
        plot: imageDistancePlot(fEff, dObj, opt, PALETTE.emerald)
      };
    },
    setup3D(vp, state) {
      const THREE = vp.THREE;
      if (!THREE) return {};
      vp.setCamera([-1.0, 4.64, 12.90], [0, 1.60, 0], 1.10);
      vp.makeStudioBench(14.8, 3.1, 0);
      const mountMaterial = pbrMat(vp, 'darkSteel');
      const ironMat = pbrMat(vp, 'castIron');
      const steelMat = pbrMat(vp, 'steel');
      const brassMat = pbrMat(vp, 'brass');
      const copperMat = pbrMat(vp, 'copper');
      const addSolid = (geo, mat, x, y, z, parent = vp.simRoot, cast = true) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = cast;
        m.receiveShadow = true;
        parent.add(m);
        return m;
      };

      // Extruded twin-track optical bench rail with end stops, leveling feet & graduated scale
      const rail = addSolid(vp.track(new THREE.BoxGeometry(14.25, 0.14, 0.86)), mountMaterial, 0, 0.11, 0);
      for (const rz of [-0.31, 0.31]) {
        addSolid(vp.track(new THREE.CylinderGeometry(0.032, 0.032, 14.16, 12)), steelMat, 0, 0.19, rz, vp.simRoot, true).rotation.z = Math.PI / 2;
      }
      const footGeo = vp.track(new THREE.BoxGeometry(0.46, 0.06, 1.24));
      const knobGeo = vp.track(new THREE.CylinderGeometry(0.08, 0.095, 0.05, 14));
      for (const fx of [-6.5, -2.2, 2.2, 6.5]) {
        addSolid(footGeo, ironMat, fx, 0.03, 0);
        for (const fz of [-0.52, 0.52]) addSolid(knobGeo, brassMat, fx, 0.075, fz, vp.simRoot, false);
      }
      for (const ex of [-7.12, 7.12]) {
        addSolid(vp.track(new THREE.BoxGeometry(0.16, 0.30, 0.98)), ironMat, ex, 0.16, 0);
        addSolid(vp.track(new THREE.BoxGeometry(0.06, 0.18, 0.86)), brassMat, ex + (ex < 0 ? 0.09 : -0.09), 0.19, 0);
      }
      const ruler = addSolid(vp.track(new THREE.BoxGeometry(14.0, 0.025, 0.14)), pbrMat(vp, 'ruler'), 0, 0.188, 0.18, vp.simRoot, false);
      addContactAO(vp, vp.simRoot, 0, 0.004, 0, 14.55, 1.46);

      // Sliding focal-point (F & 2F) rail indicator clips
      const makeFocusPin = (colorHex, tall) => {
        const g = new THREE.Group();
        addSolid(vp.track(new THREE.BoxGeometry(0.18, 0.11, 0.94)), ironMat, 0, 0.21, 0, g);
        addSolid(vp.track(new THREE.CylinderGeometry(0.018, 0.018, tall ? 0.28 : 0.42, 10)), brassMat, 0, tall ? 0.38 : 0.45, 0.39, g);
        const tipMat = vp.track(new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.55, roughness: 0.25 }));
        const tip = new THREE.Mesh(vp.track(new THREE.OctahedronGeometry(tall ? 0.085 : 0.11, 0)), tipMat);
        tip.position.set(0, tall ? 0.56 : 0.70, 0.39);
        g.add(tip);
        const axDot = new THREE.Mesh(vp.track(new THREE.SphereGeometry(tall ? 0.062 : 0.082, 14, 12)), tipMat);
        axDot.position.set(0, 1.95, 0);
        g.add(axDot);
        vp.simRoot.add(g);
        return g;
      };
      const fPinL = makeFocusPin(0xf43f5e, false);
      const fPinR = makeFocusPin(0xf43f5e, false);
      const twoFPinL = makeFocusPin(0x38bdf8, true);
      const twoFPinR = makeFocusPin(0x38bdf8, true);

      // Sliding object carrier saddle with locking thumbscrews, graduated collar & tip pointer
      const objectCarrier = new THREE.Group();
      addSolid(vp.track(new THREE.BoxGeometry(0.68, 0.18, 0.98)), ironMat, 0, 0.25, 0, objectCarrier);
      addSolid(vp.track(new THREE.BoxGeometry(0.54, 0.09, 0.78)), brassMat, 0, 0.36, 0, objectCarrier);
      const thumbGeo = vp.track(new THREE.CylinderGeometry(0.068, 0.068, 0.14, 16));
      for (const tz of [-0.54, 0.54]) {
        const tk = addSolid(thumbGeo, brassMat, 0, 0.26, tz, objectCarrier);
        tk.rotation.x = Math.PI / 2;
      }
      addSolid(vp.track(new THREE.CylinderGeometry(0.095, 0.115, 0.20, 16)), mountMaterial, 0, 0.49, 0, objectCarrier);
      addSolid(vp.track(new THREE.CylinderGeometry(0.048, 0.062, 1.38, 16)), steelMat, 0, 1.24, 0, objectCarrier);
      addSolid(vp.track(new THREE.CylinderGeometry(0.085, 0.09, 0.08, 16)), brassMat, 0, 1.18, 0, objectCarrier);
      const objCollar = addSolid(vp.track(new THREE.CylinderGeometry(0.18, 0.14, 0.10, 18)), ironMat, 0, 1.91, 0, objectCarrier);
      objCollar.castShadow = true;
      addSolid(vp.track(new THREE.TorusGeometry(0.17, 0.02, 8, 22)), brassMat, 0, 1.955, 0, objectCarrier).rotation.x = Math.PI / 2;
      addContactAO(vp, objectCarrier, 0, 0.184, 0, 0.92, 0.92);

      // Sliding real-image ground-glass screen carrier (visible only for real images on bench)
      const imgCarrier = new THREE.Group();
      addSolid(vp.track(new THREE.BoxGeometry(0.62, 0.17, 0.98)), ironMat, 0, 0.245, 0, imgCarrier);
      const imgKnob = addSolid(thumbGeo, brassMat, 0, 0.255, 0.54, imgCarrier);
      imgKnob.rotation.x = Math.PI / 2;
      addSolid(vp.track(new THREE.CylinderGeometry(0.044, 0.058, 1.50, 16)), steelMat, 0, 1.08, 0, imgCarrier);
      addSolid(vp.track(new THREE.CylinderGeometry(0.082, 0.086, 0.075, 16)), brassMat, 0, 1.12, 0, imgCarrier);
      const scrMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x0f2b2e, transparent: true, opacity: 0.22, roughness: 0.72, depthWrite: false, side: THREE.DoubleSide }));
      const scrGlass = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.025, 2.2, 1.35)), scrMat);
      scrGlass.position.set(0, 1.95, 0);
      imgCarrier.add(scrGlass);
      for (const sz of [-0.69, 0.69]) addSolid(vp.track(new THREE.BoxGeometry(0.055, 2.28, 0.055)), mountMaterial, 0, 1.95, sz, imgCarrier);
      for (const sy of [0.83, 3.07]) addSolid(vp.track(new THREE.BoxGeometry(0.055, 0.055, 1.44)), mountMaterial, 0, sy, 0, imgCarrier);
      addContactAO(vp, imgCarrier, 0, 0.184, 0, 0.86, 0.92);

      const axis = new THREE.Mesh(
        vp.track(new THREE.CylinderGeometry(0.02, 0.02, 13.6, 8)),
        vp.track(new THREE.MeshBasicMaterial({ color: 0x64748b }))
      );
      axis.rotation.z = Math.PI / 2;
      axis.position.y = 1.95;

      // Central precision lens saddle pedestal, brass bezel housing & 4 retaining clips
      const stand = new THREE.Group();
      addSolid(vp.track(new THREE.BoxGeometry(0.84, 0.20, 1.06)), ironMat, 0, 0.25, 0, stand);
      addSolid(vp.track(new THREE.BoxGeometry(0.66, 0.08, 0.84)), brassMat, 0, 0.37, 0, stand);
      for (const tz of [-0.58, 0.58]) {
        const lk = addSolid(thumbGeo, copperMat, 0, 0.26, tz, stand);
        lk.rotation.x = Math.PI / 2;
      }
      addSolid(vp.track(new THREE.CylinderGeometry(0.11, 0.15, 0.14, 18)), mountMaterial, 0, 0.44, 0, stand);
      const lensRing = addSolid(vp.track(new THREE.TorusGeometry(1.485, 0.056, 14, 56)), brassMat, 0, 1.95, 0, stand);
      lensRing.rotation.y = Math.PI / 2;
      const lensInnerRing = addSolid(vp.track(new THREE.TorusGeometry(1.435, 0.026, 10, 52)), ironMat, 0, 1.95, 0, stand);
      lensInnerRing.rotation.y = Math.PI / 2;
      const clipGeo = vp.track(new THREE.BoxGeometry(0.19, 0.11, 0.14));
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        const cl = addSolid(clipGeo, steelMat, 0, 1.95 + 1.485 * Math.sin(a), 1.485 * Math.cos(a), stand);
        cl.rotation.x = -a;
      }
      addContactAO(vp, stand, 0, 0.184, 0, 1.08, 1.04);

      const convexLens = new THREE.Mesh(
        vp.track(new THREE.SphereGeometry(1.45, 28, 22)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, roughness: 0.08, metalness: 0.08, depthWrite: false }))
      );
      convexLens.scale.set(0.18, 1.0, 1.0);
      convexLens.position.y = 1.95;
      const concavePts = [];
      for (const side of [-1, 1]) {
        for (let i = 0; i <= 16; i++) {
          const radialFraction = side < 0 ? i / 16 : 1 - i / 16;
          concavePts.push(new THREE.Vector2(1.45 * radialFraction, side * (0.075 + 0.18 * radialFraction ** 2)));
        }
      }
      const concaveLens = new THREE.Mesh(
        vp.track(new THREE.LatheGeometry(concavePts, 28)),
        vp.track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, roughness: 0.08, metalness: 0.08, depthWrite: false, side: THREE.DoubleSide }))
      );
      concaveLens.rotation.z = Math.PI / 2;
      concaveLens.position.y = 1.95;
      const objBoxMat = vp.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.25, roughness: 0.28, metalness: 0.2 }));
      const objBox = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.22, 1.0, 0.22)), objBoxMat);
      objBox.castShadow = true;
      objBox.receiveShadow = true;
      const objTip = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.20, 0.26, 4)), objBoxMat);
      objTip.rotation.y = Math.PI / 4;
      objTip.castShadow = true;
      const imgBoxMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.25, transparent: true, opacity: 0.80, roughness: 0.28 }));
      const imgBox = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.22, 1.0, 0.22)), imgBoxMat);
      const imgTipMat = vp.track(new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.25, transparent: true, opacity: 0.80, roughness: 0.28 }));
      const imgTip = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.20, 0.26, 4)), imgTipMat);
      imgTip.rotation.y = Math.PI / 4;
      const rayIn = vp.makeArrow3D(0xb34b13, 0.029, { overlay: true });
      const rayCenter = vp.makeArrow3D(0x136a9b, 0.026, { overlay: true });
      const rayOut = vp.makeArrow3D(0xbc2446, 0.029, { overlay: true });
      const display = addInstrumentDisplay(vp, vp.simRoot, [3.96, 3.46, -0.48], 3.50, 1.14);
      const pinKeys = ['pinO', 'pinF', 'pin2F'];
      const discoveryPins = [0xe9b54d, 0x41cbd0, 0x719ce3].map(color => makeFocusPin(color, true));
      const emitter = addOpticalLantern(vp, vp.simRoot, -5.65, 2.50, 0, 0xfba54d).group;
      const carriage = addSolid(vp.track(new THREE.BoxGeometry(0.52, 0.1, 0.67)), mountMaterial, 0, 0.23, 0);
      const mast = addSolid(vp.track(new THREE.CylinderGeometry(0.040, 0.055, 1, 16)), brassMat, 0, 0, 0);
      const laserIn = vp.makeArrow3D(0xf6aa57, 0.025, { overlay: true });
      const laserOut = vp.makeArrow3D(0xf6aa57, 0.025, { overlay: true });
      const laserBack = dashedBenchRays(vp, 1);
      const special = ['parallel', 'parallel', 'center', 'focus'].map((id, i) => ({
        id,
        input: vp.makeArrow3D([0xee6263, 0xee6263, 0x5bcade, 0x60d9a1][i], 0.023, { overlay: true }),
        output: vp.makeArrow3D([0xee6263, 0xee6263, 0x5bcade, 0x60d9a1][i], 0.023, { overlay: true })
      }));
      const specialBack = dashedBenchRays(vp, 4);
      vp.simRoot.add(laserBack, specialBack);
      if (state && typeof vp.registerDragHandle3D === 'function') {
        for (const [i, pin] of discoveryPins.entries()) {
          vp.registerDragHandle3D(pin.children[0], {
            id: pinKeys[i],
            label: ['Optik merkez', 'Odak', '2F'][i],
            axis: 'xy',
            planeZ: 0.34,
            enabled: () => pin.visible,
            onDrag: ({ x }) => {
              const target = i * state.f * (x < 0 ? -1 : 1);
              state[pinKeys[i]] = Math.abs(x - target) <= 0.24 ? target : clamp(x, -7, 7);
              return fmt(state[pinKeys[i]], 2) + ' m';
            }
          });
        }
        const sight = addSolid(vp.track(new THREE.SphereGeometry(0.075, 12, 10)), brassMat, 0.38, 0.06, 0.15, emitter);
        vp.registerDragHandle3D(sight, {
          id: 'lensLaserAngle',
          label: 'Lazer açısı',
          axis: 'xy',
          planeZ: 0,
          enabled: () => emitter.visible,
          onDrag: ({ x, y }) => {
            const angle = Math.atan2((y - 1.95) / 0.52 - state.laserY, x - state.laserX);
            state.laserAim = Math.abs(angle) < deg2rad(2.5) ? 0 : clamp(angle, -deg2rad(68), deg2rad(68));
            return fmt(rad2deg(state.laserAim), 1) + '°';
          }
        });
      }
      const rayVirtual = dashedBenchRays(vp, 2);
      convexLens.renderOrder = 2;
      concaveLens.renderOrder = 2;
      if (typeof vp.registerDragHandle3D === 'function') {
        vp.registerDragHandle3D(objBox, {
          id: 'lensObjDist',
          controlId: 'dObj',
          label: 'Cisim Uzaklığı (d₀)',
          unit: 'm',
          axis: 'x',
          min: 0.6,
          max: 6.5,
          step: 0.1,
          onDrag: (pt) => clamp(Math.round(-pt.x * 10) / 10, 0.6, 6.5)
        });
      }
      vp.simRoot.add(objectCarrier, imgCarrier, axis, stand, convexLens, concaveLens, objBox, objTip, imgBox, imgTip, rayVirtual);
      const _simPtLight = new THREE.PointLight(0x93c5fd, 0.9, 10);
      _simPtLight.position.set(1.8, 2.8, 2.4);
      vp.simRoot.add(_simPtLight);
      return { rail, ruler, display, discoveryPins, pinKeys, emitter, carriage, mast,
        laserIn, laserOut, laserBack, special, specialBack, skipStudioPerimeter: true, convexLens, concaveLens, objectCarrier, imgCarrier, objBox, objTip, imgBox, imgTip, imgTipMat, fPinL, fPinR, twoFPinL, twoFPinR, rayIn, rayCenter, rayOut, rayVirtual };
    },
    update3D(vp, ctx, st) {
      if (!ctx || !ctx.convexLens) return;
      const axY = 1.95;
      const isConvex = st.lensType === 'convex';
      ctx.convexLens.visible = isConvex;
      ctx.concaveLens.visible = !isConvex;
      const fAbs = Math.abs(st.f || 2.0);
      const fEff = isConvex ? st.f : -st.f;
      const dObj = st.dObj || 4.4;
      const hObj = st.hObj || 1.3;
      const scaleY = 0.52;
      const screen = st.activeScreen || 'rays';
      const showImage = screen !== 'rays';
      const discovery = screen === 'rays' && st.pointMode !== 'reveal';
      const mode = st.rayMode || 'laser';
      const opt = solveOptics(fEff, dObj, hObj);
      if (ctx.special) {
        const showLaser = screen === 'combined' || screen === 'image' && st.imageRays === 'laser' ||
          screen === 'rays' && mode === 'laser';
        ctx.emitter.visible = ctx.carriage.visible = ctx.mast.visible = showLaser;
        ctx.laserBack.visible = ctx.laserIn.group.visible = ctx.laserOut.group.visible = false;
        if (showLaser) {
          const { x, y, dx, dy, hit, reachesLens, slope } = freeLensLaser(st, fEff);
          const aim = Math.atan2(dy * scaleY, dx), sourceY = axY + y * scaleY;
          ctx.emitter.rotation.z = aim;
          ctx.emitter.position.set(x - 0.25 * Math.cos(aim), sourceY - 0.25 * Math.sin(aim), 0);
          ctx.carriage.position.x = x;
          ctx.mast.scale.y = sourceY - 0.27;
          ctx.mast.position.set(x, 0.27 + ctx.mast.scale.y / 2, 0);
          const yHit = axY + hit * scaleY;
          if (reachesLens) {
            projectBenchRay(ctx.laserIn, x, sourceY, 0, yHit);
            projectBenchRay(ctx.laserOut, 0, yHit, 7, yHit + 7 * slope * scaleY);
            if (!isConvex) {
              ctx.laserBack.visible = true;
              updateDashedRay(ctx.laserBack, 0, yHit,
                clipRaySegment(0, yHit, -7, yHit - 7 * slope * scaleY, -7, 0, 0.19, 4.22));
            }
          } else {
            projectBenchRay(ctx.laserIn, x, sourceY, x + dx * 14, sourceY + dy * 14 * scaleY);
          }
        }
        ctx.specialBack.visible = !isConvex;
        for (const [i, ray] of ctx.special.entries()) {
          const id = ray.id;
          const third = screen === 'image' && id === 'focus' && st.imageRays === 'three' &&
            (!isConvex || Math.abs(dObj - st.f) > 0.18);
          const hThird = third ? hObj * fEff / (fEff - dObj) : 0;
          const visible = screen === 'rays' && (mode === id || mode === 'all') && !(i === 1 && mode === 'all') ||
            third && Math.abs(hThird) <= 3.1;
          ray.input.group.visible = ray.output.group.visible = visible;
          if (!visible) {
            updateDashedRay(ctx.specialBack, i, axY, { x: 0, y: axY });
            continue;
          }
          const fromX = third ? -dObj : -5.8;
          const hit = third ? hThird : id === 'parallel' ? (i ? -st.rayH : st.rayH) : id === 'focus' ? -1.2 : 0;
          const start = id === 'center' ? 1.6 : id === 'focus' ? (third ? hObj : hit + fromX * hit / fEff) : hit;
          const final = id === 'center' ? -start * 7 / -fromX : id === 'parallel' ? hit - 7 * hit / fEff : hit;
          projectBenchRay(ray.input, fromX, axY + start * scaleY, 0, axY + hit * scaleY);
          projectBenchRay(ray.output, 0, axY + hit * scaleY, 7, axY + final * scaleY);
          const extension = !third && id !== 'center' ? (id === 'focus' ? -fEff : fEff) : 0;
          updateDashedRay(ctx.specialBack, i, axY + hit * scaleY,
            { x: extension, y: extension ? axY : axY + hit * scaleY });
        }
        ctx.discoveryPins.forEach((pin, index) => {
          pin.visible = discovery;
          pin.position.x = st[ctx.pinKeys[index]];
        });
        const found = ctx.discoveryPins.filter((pin, i) => Math.abs(Math.abs(pin.position.x) - i * fAbs) <= 0.24).length;
        const status = discovery ? `O · F · 2F   ${found}/3` : showImage ?
          (opt.atFocus ? 'Görüntü sonsuzda' : `dᵢ = ${fmt(opt.dImg, 2)} m`) : `f = ${fmt(fEff, 1)} m`;
        ctx.display.paint([isConvex, status].join('/'), g => {
          g.fillStyle = '#94d7c8';
          g.font = '650 28px system-ui';
          g.fillText(isConvex ? 'İNCE KENARLI MERCEK' : 'KALIN KENARLI MERCEK', 25, 50, 461);
          g.fillStyle = '#e4f9ec';
          g.font = '700 42px system-ui';
          g.fillText(status, 24, 120, 460);
        });
      }
      if (ctx.fPinL) {
        ctx.fPinL.visible = !discovery && fAbs <= 6.85;
        ctx.fPinR.visible = ctx.fPinL.visible;
        ctx.fPinL.position.x = -fAbs;
        ctx.fPinR.position.x = fAbs;
        ctx.twoFPinL.visible = !discovery && fAbs * 2 <= 6.85;
        ctx.twoFPinR.visible = ctx.twoFPinL.visible;
        ctx.twoFPinL.position.x = -fAbs * 2;
        ctx.twoFPinR.position.x = fAbs * 2;
      }
      ctx.objectCarrier.visible = ctx.objBox.visible = showImage;
      if (ctx.objTip) ctx.objTip.visible = showImage;
      ctx.imgBox.visible = false;
      if (ctx.imgTip) ctx.imgTip.visible = false;
      if (ctx.imgCarrier) ctx.imgCarrier.visible = false;
      const imgRayChoice = screen === 'combined' ? 'none' : (st.imageRays || 'two');
      const showRay1 = showImage && imgRayChoice !== 'none';
      const showRay2 = showImage && (imgRayChoice === 'two' || imgRayChoice === 'three');
      ctx.rayVirtual.visible = showImage && showRay1 && !opt.atFocus && !opt.isReal;
      if (!showImage) {
        for (const ray of [ctx.rayIn, ctx.rayCenter, ctx.rayOut]) ray.group.visible = false;
        return;
      }
      const apparentHeight = hObj * scaleY;
      ctx.objectCarrier.position.x = -dObj;
      ctx.objBox.scale.y = apparentHeight;
      ctx.objBox.position.set(-dObj, axY + apparentHeight * 0.5, 0);
      const tipY = axY + apparentHeight;
      if (ctx.objTip) ctx.objTip.position.set(-dObj, tipY + 0.11, 0);
      if (ctx.rayIn?.group) ctx.rayIn.group.visible = showRay1;
      if (ctx.rayOut?.group) ctx.rayOut.group.visible = showRay1;
      if (ctx.rayCenter?.group) ctx.rayCenter.group.visible = showRay2;
      if (showRay1) {
        ctx.rayIn.set([-dObj, tipY, 0], [dObj, 0, 0]);
        projectBenchRay(ctx.rayOut, 0, tipY, 7, tipY - apparentHeight * 7 / fEff);
      }
      if (showRay2) {
        projectBenchRay(ctx.rayCenter, -dObj, tipY, 7, axY - apparentHeight * 7 / dObj);
      }
      if (!opt.atFocus) {
        const imageHeight = opt.hImg * scaleY;
        drawImageOnBench(ctx.imgBox, opt.dImg, axY, imageHeight, opt.isReal);
        if (ctx.imgBox.visible && ctx.imgTip) {
          const sign = opt.hImg >= 0 ? 1 : -1;
          ctx.imgTip.visible = true;
          ctx.imgTip.position.set(opt.dImg, axY + imageHeight + sign * 0.11, 0);
          ctx.imgTip.rotation.z = sign > 0 ? 0 : Math.PI;
          ctx.imgTipMat.opacity = opt.isReal ? 0.85 : 0.48;
        }
        if (ctx.imgCarrier && ctx.imgBox.visible && opt.isReal && Math.abs(opt.dImg) <= 6.75) {
          ctx.imgCarrier.visible = true;
          ctx.imgCarrier.position.x = opt.dImg;
        }
        if (ctx.rayVirtual.visible) updateVirtualRays(ctx.rayVirtual, axY, tipY, opt.dImg, axY + imageHeight);
      }
    },
    render3D(vp, stOrCtx, maybeSt) {
      const st = maybeSt || stOrCtx;
      if (!vp._ctx) vp._ctx = this.setup3D(vp, st);
      this.update3D(vp, vp._ctx, st);
    }
  }
];
