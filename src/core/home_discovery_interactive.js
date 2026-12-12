// ============================================================================
// TYMM Fizik — Keşif Laboratuvarı: 3 Etkileşimli Mod
// 5. Çiz ve bırak (Serbest el mürekkep fiziği + 5 ışınlı optik izleyici)
// 6. Metro (148 gerçek deneylik yakınlaştırılabilir transit şeması)
// 7. Gerçek dünya (Ses girişimi, video parabolü ve hareket sinüs uyumu)
// ============================================================================

import {
  getStudioPalette,
  fmtTR,
  clamp,
  escHtml,
  hexAlpha,
  isReducedMotion,
  syncCanvasHiDPI,
  drawRoundRect,
  drawStageBackdrop,
  drawSphere,
  drawGlowBeam,
  drawTaperedTrail,
  drawArrow,
  drawCanvasPill,
  drawRipple
} from './home_discovery_core.js';

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  let u = l2 > 0.0001 ? ((px - x1) * dx + (py - y1) * dy) / l2 : 0;
  u = clamp(u, 0, 1);
  const cx = x1 + u * dx;
  const cy = y1 + u * dy;
  return { d: Math.hypot(px - cx, py - cy), cx, cy };
}

function raySegmentHit(ox, oy, dx, dy, x1, y1, x2, y2) {
  const sx = x2 - x1;
  const sy = y2 - y1;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-6) return null;
  const qpx = x1 - ox;
  const qpy = y1 - oy;
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;
  if (t > 1.5 && u >= 0 && u <= 1) {
    const len = Math.hypot(sx, sy) || 1;
    let nx = -sy / len;
    let ny = sx / len;
    if (dx * nx + dy * ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    return { t, x: ox + dx * t, y: oy + dy * t, nx, ny };
  }
  return null;
}

// ============================================================================
// 5. ÇİZ VE BIRAK — Rampa, trambolin, ayna + lazer ve Coulomb yükleri
// ============================================================================

const INK_TOOLS = [
  { id: 'ramp', label: 'Rampa', swatch: '#C8CEDB' },
  { id: 'bounce', label: 'Trambolin', swatch: '#4ADEA8' },
  { id: 'mirror', label: 'Ayna', swatch: '#5CE1FF' },
  { id: 'charge-pos', label: 'Yük (+)', swatch: '#FF6B8A' },
  { id: 'charge-neg', label: 'Yük (−)', swatch: '#5CE1FF' },
  { id: 'ball', label: 'Bilye at', swatch: '#FFC15E' },
  { id: 'erase', label: 'Silgi', swatch: '#868A98' }
];

const LASER_COLORS = ['#FF6B8A', '#FFC15E', '#4ADEA8', '#5CE1FF', '#B89BFF'];

export function createInkPhysicsMod({ stageEl, panelEl, isDark: initDark }) {
  let p = getStudioPalette(initDark);
  let tool = 'ramp';
  let lasersOn = true;
  let strokes = [];
  let charges = [];
  let balls = [];
  let ripples = [];
  let history = [];
  let activeStroke = null;
  let raf = 0;
  let lastTs = 0;
  let t = 0;
  let ctx = null;
  let w = 900;
  let h = 600;
  let activePreset = 'pinball';

  const canvas = document.createElement('canvas');
  canvas.className = 'sd-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Serbest el fizik çizim tuvali');
  stageEl.appendChild(canvas);

  panelEl.innerHTML = `
    <div class="sd-group">
      <div class="sd-label">Araç</div>
      <div class="sd-tools" data-tools></div>
    </div>
    <div class="sd-group">
      <div class="sd-label">Hazır düzenek</div>
      <div class="sd-choices" data-presets>
        <button type="button" class="sd-choice active" data-preset="pinball">Pinball rampası</button>
        <button type="button" class="sd-choice" data-preset="mirrors">Ayna labirenti</button>
        <button type="button" class="sd-choice" data-preset="slingshot">Elektrik sapanı</button>
      </div>
    </div>
    <div class="sd-group">
      <button type="button" class="sd-btn primary is-full" data-drop>Yeni bilye bırak</button>
      <div class="sd-actions">
        <button type="button" class="sd-btn ghost active" data-toggle-laser aria-pressed="true">Lazer açık</button>
        <button type="button" class="sd-btn ghost" data-undo>Geri al</button>
      </div>
      <button type="button" class="sd-btn ghost is-full" data-clear>Tuvali temizle</button>
    </div>
    <p class="sd-hint">Doğrudan tuvale çiz; yükler elektrik alan oklarını anında büker, aynalar 5 lazeri yansıtır.</p>
  `;

  const toolsEl = panelEl.querySelector('[data-tools]');
  const presetsEl = panelEl.querySelector('[data-presets]');
  const dropBtn = panelEl.querySelector('[data-drop]');
  const laserBtn = panelEl.querySelector('[data-toggle-laser]');
  const undoBtn = panelEl.querySelector('[data-undo]');
  const clearBtn = panelEl.querySelector('[data-clear]');

  toolsEl.innerHTML = INK_TOOLS.map(
    (item) => `
      <button type="button" class="sd-tool${item.id === tool ? ' active' : ''}" data-tool="${item.id}">
        <span class="sd-tool-bar" style="background:${item.swatch}" aria-hidden="true"></span>
        <span>${escHtml(item.label)}</span>
      </button>`
  ).join('');

  function spawnBall(x = w * 0.24, y = 78, vx = 95, vy = 0, q = 0) {
    const keys = ['amber', 'cyan', 'emerald', 'rose'];
    balls.push({
      x,
      y,
      vx,
      vy,
      r: 10.5,
      q,
      key: q > 0 ? 'rose' : q < 0 ? 'cyan' : keys[balls.length % keys.length],
      trail: []
    });
    if (balls.length > 22) balls.shift();
  }

  function loadPreset(name) {
    activePreset = name;
    strokes = [];
    charges = [];
    balls = [];
    ripples = [];
    history = [];
    if (name === 'pinball') {
      lasersOn = false;
      strokes.push(
        { type: 'ramp', flash: 0, pts: [[w * 0.14, h * 0.28], [w * 0.44, h * 0.43]] },
        { type: 'bounce', flash: 0, pts: [[w * 0.48, h * 0.62], [w * 0.72, h * 0.50]] },
        { type: 'ramp', flash: 0, pts: [[w * 0.26, h * 0.77], [w * 0.62, h * 0.85]] },
        { type: 'bounce', flash: 0, pts: [[w * 0.74, h * 0.78], [w * 0.90, h * 0.66]] }
      );
      spawnBall(w * 0.20, h * 0.14, 70, 0, 0);
      spawnBall(w * 0.30, h * 0.12, 48, 0, 0);
    } else if (name === 'mirrors') {
      lasersOn = true;
      strokes.push(
        { type: 'mirror', flash: 0, pts: [[w * 0.54, h * 0.16], [w * 0.72, h * 0.40]] },
        { type: 'mirror', flash: 0, pts: [[w * 0.46, h * 0.82], [w * 0.74, h * 0.66]] },
        { type: 'mirror', flash: 0, pts: [[w * 0.24, h * 0.58], [w * 0.38, h * 0.86]] }
      );
    } else {
      lasersOn = false;
      charges.push(
        { x: w * 0.42, y: h * 0.46, q: -1 },
        { x: w * 0.66, y: h * 0.54, q: 1 }
      );
      spawnBall(w * 0.14, h * 0.36, 260, 20, 1);
      spawnBall(w * 0.14, h * 0.58, 250, -35, 1);
    }
    syncLaserBtn();
    presetsEl.querySelectorAll('[data-preset]').forEach((b) => b.classList.toggle('active', b.dataset.preset === name));
    render();
  }

  function syncLaserBtn() {
    laserBtn.classList.toggle('active', lasersOn);
    laserBtn.setAttribute('aria-pressed', String(lasersOn));
    laserBtn.textContent = lasersOn ? 'Lazer açık' : 'Lazer kapalı';
  }

  function drawDipoleField() {
    if (!charges.length) return;
    const step = 42;
    ctx.save();
    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    for (let gy = step; gy < h - 18; gy += step) {
      for (let gx = step; gx < w - 18; gx += step) {
        let ex = 0;
        let ey = 0;
        let skip = false;
        for (const ch of charges) {
          const dx = gx - ch.x;
          const dy = gy - ch.y;
          const r2 = dx * dx + dy * dy;
          if (r2 < 720) { skip = true; break; }
          const inv = ch.q / Math.pow(r2, 1.35);
          ex += dx * inv;
          ey += dy * inv;
        }
        if (skip) continue;
        const mag = Math.hypot(ex, ey);
        if (mag < 1e-6) continue;
        const ux = ex / mag;
        const uy = ey / mag;
        const len = 13;
        const alpha = clamp(Math.pow(mag * 9000, 0.36), 0.08, 0.38);
        ctx.strokeStyle = hexAlpha(p.ink, alpha);
        ctx.beginPath();
        ctx.moveTo(gx - ux * len * 0.5, gy - uy * len * 0.5);
        ctx.lineTo(gx + ux * len * 0.5, gy + uy * len * 0.5);
        ctx.stroke();
        ctx.fillStyle = hexAlpha(p.cyan, alpha * 1.15);
        ctx.beginPath();
        ctx.arc(gx + ux * len * 0.5, gy + uy * len * 0.5, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawLasers() {
    if (!lasersOn) return;
    const oxBase = 34;
    const oyCenter = h * 0.28;
    const mirrors = strokes.filter((s) => s.type === 'mirror');
    if (activeStroke?.type === 'mirror') mirrors.push(activeStroke);

    // Sleek laser bar housing
    drawRoundRect(ctx, oxBase - 14, oyCenter - 38, 14, 76, 5);
    ctx.fillStyle = p.metalDark;
    ctx.fill();
    ctx.strokeStyle = p.borderStrong;
    ctx.lineWidth = 1;
    ctx.stroke();

    for (let li = 0; li < LASER_COLORS.length; li++) {
      let ox = oxBase;
      let oy = oyCenter + (li - 2) * 14;
      let dx = 1;
      let dy = 0;
      const col = LASER_COLORS[li];
      for (let b = 0; b < 8; b++) {
        let best = null;
        for (const ms of mirrors) {
          for (let i = 0; i < ms.pts.length - 1; i++) {
            const [x1, y1] = ms.pts[i];
            const [x2, y2] = ms.pts[i + 1];
            const hit = raySegmentHit(ox, oy, dx, dy, x1, y1, x2, y2);
            if (hit && (!best || hit.t < best.t)) best = hit;
          }
        }
        const ex = best ? best.x : ox + dx * 2200;
        const ey = best ? best.y : oy + dy * 2200;
        drawGlowBeam(ctx, ox, oy, ex, ey, col, 2.0, p, Math.pow(0.86, b));
        if (!best) break;
        drawSphere(ctx, best.x, best.y, 2.8, col, '#FFFFFF', col, p, 0.9);
        const dot = dx * best.nx + dy * best.ny;
        dx -= 2 * dot * best.nx;
        dy -= 2 * dot * best.ny;
        ox = best.x;
        oy = best.y;
      }
    }
  }

  function drawStroke(st) {
    if (st.pts.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(st.pts[0][0], st.pts[0][1]);
      for (let i = 1; i < st.pts.length; i++) ctx.lineTo(st.pts[i][0], st.pts[i][1]);
    };

    if (st.type === 'ramp') {
      trace();
      ctx.strokeStyle = p.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(9,9,11,0.18)';
      ctx.lineWidth = 9.5;
      ctx.stroke();
      trace();
      ctx.strokeStyle = p.metal;
      ctx.lineWidth = 5;
      ctx.stroke();
      trace();
      ctx.strokeStyle = hexAlpha('#FFFFFF', p.isDark ? 0.45 : 0.6);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (st.type === 'bounce') {
      const boost = st.flash || 0;
      if (p.isDark) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        trace();
        ctx.strokeStyle = hexAlpha(p.emerald, 0.22 + boost * 0.55);
        ctx.lineWidth = 16 + boost * 8;
        ctx.stroke();
        ctx.restore();
      }
      trace();
      ctx.strokeStyle = p.emerald;
      ctx.lineWidth = 5.5;
      ctx.stroke();
      trace();
      ctx.strokeStyle = hexAlpha('#FFFFFF', 0.55 + boost * 0.4);
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (st.type === 'mirror') {
      if (p.isDark) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        trace();
        ctx.strokeStyle = hexAlpha(p.cyan, 0.2);
        ctx.lineWidth = 12;
        ctx.stroke();
        ctx.restore();
      }
      trace();
      ctx.strokeStyle = p.metalDark;
      ctx.lineWidth = 7;
      ctx.stroke();
      trace();
      ctx.strokeStyle = p.cyanLight;
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  function update(dt) {
    t += dt;
    for (const st of strokes) {
      if (st.flash > 0) st.flash = Math.max(0, st.flash - dt * 3.8);
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].r += dt * 120;
      ripples[i].a -= dt * 2.1;
      if (ripples[i].a <= 0) ripples.splice(i, 1);
    }

    const useGrav = activePreset !== 'slingshot' || charges.length === 0;
    const sub = 3;
    const sdt = dt / sub;
    for (const b of balls) {
      for (let s = 0; s < sub; s++) {
        if (useGrav) b.vy += 430 * sdt;
        if (charges.length) {
          const bq = b.q || 1;
          for (const ch of charges) {
            const dx = b.x - ch.x;
            const dy = b.y - ch.y;
            const r2 = Math.max(900, dx * dx + dy * dy);
            const r = Math.sqrt(r2);
            const f = (bq * ch.q * 1.45e6) / r2;
            b.vx += (dx / r) * f * sdt;
            b.vy += (dy / r) * f * sdt;
          }
        }
        b.x += b.vx * sdt;
        b.y += b.vy * sdt;

        for (const st of strokes) {
          for (let i = 0; i < st.pts.length - 1; i++) {
            const [x1, y1] = st.pts[i];
            const [x2, y2] = st.pts[i + 1];
            const hit = distToSegment(b.x, b.y, x1, y1, x2, y2);
            const minD = b.r + 3.6;
            if (hit.d < minD && hit.d > 0.001) {
              const nx = (b.x - hit.cx) / hit.d;
              const ny = (b.y - hit.cy) / hit.d;
              b.x = hit.cx + nx * minD;
              b.y = hit.cy + ny * minD;
              const vn = b.vx * nx + b.vy * ny;
              if (vn < 0) {
                const rest = st.type === 'bounce' ? 1.24 : 0.78;
                b.vx -= (1 + rest) * vn * nx;
                b.vy -= (1 + rest) * vn * ny;
                const spd = Math.hypot(b.vx, b.vy);
                if (spd > 960) { b.vx *= 960 / spd; b.vy *= 960 / spd; }
                if (st.type === 'bounce') {
                  st.flash = 1;
                  ripples.push({ x: hit.cx, y: hit.cy, r: 5, a: 0.78, c: p.emerald });
                }
              }
            }
          }
        }
      }
      b.trail.push([b.x, b.y]);
      if (b.trail.length > 26) b.trail.shift();

      if (b.x < -60 || b.x > w + 60 || b.y > h + 70 || b.y < -90) {
        if (activePreset === 'slingshot') {
          b.x = w * 0.14;
          b.y = h * (0.34 + Math.random() * 0.28);
          b.vx = 255;
          b.vy = (Math.random() - 0.5) * 50;
        } else {
          b.x = w * (0.18 + Math.random() * 0.22);
          b.y = 48;
          b.vx = 45 + Math.random() * 65;
          b.vy = 0;
        }
        b.trail.length = 0;
      }
    }
  }

  function render() {
    if (!ctx) return;
    const pools = charges.map((c) => [c.x, c.y, 175, c.q > 0 ? p.rose : p.cyan, 0.22]);
    drawStageBackdrop(ctx, w, h, p, pools, !charges.length);
    drawDipoleField();
    drawLasers();
    for (const st of strokes) drawStroke(st);
    if (activeStroke) drawStroke(activeStroke);
    for (const rp of ripples) drawRipple(ctx, rp.x, rp.y, rp.r, rp.c, rp.a, p);

    for (const ch of charges) {
      const col = ch.q > 0 ? p.rose : p.cyan;
      const pulse = 1 + Math.sin(t * 3 + ch.x * 0.01) * 0.05;
      ctx.strokeStyle = hexAlpha(col, 0.22);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ch.x, ch.y, 32 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = hexAlpha(col, 0.11);
      ctx.beginPath();
      ctx.arc(ch.x, ch.y, 54 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      drawSphere(ctx, ch.x, ch.y, 16, col, ch.q > 0 ? p.roseLight : p.cyanLight, ch.q > 0 ? p.roseDark : p.cyanDark, p, 0.72);
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.fillStyle = p.isDark ? '#050507' : '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch.q > 0 ? '+' : '−', ch.x, ch.y + 0.5);
    }

    for (const b of balls) {
      const col = p[b.key] || p.amber;
      if (b.trail.length > 2) drawTaperedTrail(ctx, b.trail, col, 4.2, p);
      drawSphere(ctx, b.x, b.y, b.r, col, p[`${b.key}Light`] || '#FFFFFF', p[`${b.key}Dark`] || p.metalDark, p, 0.62);
    }

    const activeLabel = INK_TOOLS.find((x) => x.id === tool)?.label || '';
    drawCanvasPill(ctx, 26, 22, `Aktif araç · ${activeLabel}`, p.cyan, p);
  }

  function eraseAt(x, y) {
    strokes = strokes.filter((st) => st.pts.every((pt) => Math.hypot(pt[0] - x, pt[1] - y) > 20));
    charges = charges.filter((ch) => Math.hypot(ch.x - x, ch.y - y) > 26);
  }

  function pointerPos(e) {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  canvas.addEventListener('pointerdown', (e) => {
    const [x, y] = pointerPos(e);
    canvas.setPointerCapture?.(e.pointerId);
    if (tool === 'charge-pos' || tool === 'charge-neg') {
      const item = { x, y, q: tool === 'charge-pos' ? 1 : -1 };
      charges.push(item);
      history.push({ kind: 'charge', item });
      render();
      return;
    }
    if (tool === 'ball') {
      spawnBall(x, y, 75, -30, activePreset === 'slingshot' ? 1 : 0);
      render();
      return;
    }
    if (tool === 'erase') {
      eraseAt(x, y);
      activeStroke = { type: 'erase', pts: [[x, y]] };
      render();
      return;
    }
    activeStroke = { type: tool, flash: 0, pts: [[x, y]] };
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!activeStroke) return;
    const [x, y] = pointerPos(e);
    if (activeStroke.type === 'erase') {
      eraseAt(x, y);
      render();
      return;
    }
    const last = activeStroke.pts[activeStroke.pts.length - 1];
    if (Math.hypot(x - last[0], y - last[1]) >= 8) {
      activeStroke.pts.push([x, y]);
      render();
    }
  });

  const endStroke = () => {
    if (!activeStroke) return;
    if (activeStroke.type !== 'erase' && activeStroke.pts.length > 1) {
      strokes.push(activeStroke);
      history.push({ kind: 'stroke', item: activeStroke });
    }
    activeStroke = null;
  };
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);

  toolsEl.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-tool]');
    if (!btn) return;
    tool = btn.dataset.tool;
    toolsEl.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('active', b.dataset.tool === tool));
    render();
  });
  presetsEl.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-preset]');
    if (btn) loadPreset(btn.dataset.preset);
  });
  dropBtn.addEventListener('click', () => {
    if (activePreset === 'slingshot') spawnBall(w * 0.14, h * (0.34 + Math.random() * 0.3), 255, (Math.random() - 0.5) * 45, 1);
    else spawnBall(w * (0.18 + Math.random() * 0.24), 52, 65, 0, 0);
  });
  laserBtn.addEventListener('click', () => {
    lasersOn = !lasersOn;
    syncLaserBtn();
    render();
  });
  undoBtn.addEventListener('click', () => {
    const last = history.pop();
    if (!last) return;
    if (last.kind === 'stroke') strokes = strokes.filter((s) => s !== last.item);
    else charges = charges.filter((c) => c !== last.item);
    render();
  });
  clearBtn.addEventListener('click', () => {
    strokes = [];
    charges = [];
    balls = [];
    history = [];
    render();
  });

  function loop(ts) {
    const dt = lastTs ? clamp((ts - lastTs) / 1000, 0, 0.04) : 0.016;
    lastTs = ts;
    if (!isReducedMotion()) update(dt);
    render();
    raf = window.requestAnimationFrame(loop);
  }

  function resize() {
    const r = syncCanvasHiDPI(canvas);
    ctx = r.ctx;
    w = r.w;
    h = r.h;
    if (!strokes.length && !charges.length && !balls.length) loadPreset(activePreset);
    else render();
  }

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
    destroy() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}

// ============================================================================
// 6. METRO HARİTASI — 148 gerçek deneylik yakınlaştırılabilir transit şeması
// ============================================================================

const METRO_LINES = [
  { id: 'M1', name: 'Hareket', color: '#D8AD55', lightColor: '#66480B', match: (t) => t === 'Kuvvet ve Hareket' },
  { id: 'M2', name: 'Enerji', color: '#E69173', lightColor: '#80341E', match: (t) => t === 'Enerji' },
  { id: 'M3', name: 'Elektrik', color: '#7AB6EA', lightColor: '#1D4E7D', match: (t) => t === 'Elektrik' || t === 'Elektrik ve Manyetizma' },
  { id: 'M4', name: 'Dalgalar', color: '#4CE0D6', lightColor: '#075552', match: (t) => t === 'Dalgalar' },
  { id: 'M5', name: 'Optik', color: '#C2A0EE', lightColor: '#593A85', match: (t) => t === 'Optik' },
  { id: 'M6', name: 'Madde ve Akışkan', color: '#69D494', lightColor: '#165D3B', match: () => true }
];

const TRANSFER_PAIRS = [
  ['FİZ.11.1.3-egik', 'FİZ.10.2.4', 'Enerji–Atış'],
  ['FİZ.11.3.5', 'FİZ.12.3.2', 'Kırılma–Dalga'],
  ['FİZ.10.3.3', 'FİZ.11.2.11', 'Akım–İndüksiyon'],
  ['FİZ.9.3.5', 'FİZ.10.2.4', 'Kaldırma–İş'],
  ['FİZ.11.1.9', 'FİZ.12.1.4', 'Dönme–Harmonik'],
  ['FİZ.11.3.8', 'FİZ.12.3.2', 'Spektrum–Girişim']
];

export function createPhysicsMetroMod({ stageEl, panelEl, isDark: initDark, getSims, getVisitedCodes, onSelectSim }) {
  let p = getStudioPalette(initDark);
  let activeLine = 'all';
  let activeGrade = 'all';
  let query = '';
  let stations = [];
  let transfers = [];
  let selected = null;
  let hovered = null;
  let zoom = 0.62;
  let panX = 110;
  let panY = 74;
  let dragging = false;
  let moved = false;
  let dragStart = [0, 0, 0, 0];
  let raf = 0;
  let lastTs = 0;
  let t = 0;
  let ctx = null;
  let w = 900;
  let h = 600;

  const canvas = document.createElement('canvas');
  canvas.className = 'sd-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '148 deneylik etkileşimli fizik metro haritası');
  stageEl.appendChild(canvas);

  const hud = document.createElement('div');
  hud.className = 'sd-stage-hud';
  hud.innerHTML = `
    <button type="button" class="sd-hud-btn" data-zoom="1.25" aria-label="Yakınlaştır">+</button>
    <button type="button" class="sd-hud-btn" data-zoom="0.8" aria-label="Uzaklaştır">−</button>
    <button type="button" class="sd-hud-btn" data-fit>Sıfırla</button>
  `;
  stageEl.appendChild(hud);

  panelEl.innerHTML = `
    <div class="sd-group">
      <div class="sd-label-row">
        <span class="sd-label">Ağda ara</span>
        <span class="sd-mono" data-count></span>
      </div>
      <input type="search" class="sd-search" data-search placeholder="Deney veya kod…" autocomplete="off" aria-label="Metro haritasında deney ara" />
    </div>
    <div class="sd-group">
      <div class="sd-label">Hatlar</div>
      <div class="sd-chips" data-lines></div>
    </div>
    <div class="sd-group">
      <div class="sd-label">Sınıf</div>
      <div class="sd-chips" data-grades>
        <button type="button" class="sd-chip active" data-grade="all">Tümü</button>
        <button type="button" class="sd-chip" data-grade="9">9</button>
        <button type="button" class="sd-chip" data-grade="10">10</button>
        <button type="button" class="sd-chip" data-grade="11">11</button>
        <button type="button" class="sd-chip" data-grade="12">12</button>
      </div>
    </div>
    <div class="sd-group sd-st-card" data-station-card></div>
  `;

  const countEl = panelEl.querySelector('[data-count]');
  const searchEl = panelEl.querySelector('[data-search]');
  const linesEl = panelEl.querySelector('[data-lines]');
  const gradesEl = panelEl.querySelector('[data-grades]');
  const cardEl = panelEl.querySelector('[data-station-card]');

  function buildNetwork() {
    const sims = getSims?.() || [];
    stations = [];
    const byLine = new Map(METRO_LINES.map((l) => [l.id, []]));
    for (const sim of sims) {
      const line = METRO_LINES.find((l) => l.match(sim.theme || '')) || METRO_LINES[METRO_LINES.length - 1];
      byLine.get(line.id).push(sim);
    }
    const colGap = 54;
    const rowGap = 112;
    METRO_LINES.forEach((line, rowIdx) => {
      const list = byLine.get(line.id) || [];
      list.sort((a, b) => (a.grade || 0) - (b.grade || 0) || String(a.code).localeCompare(String(b.code), 'tr'));
      list.forEach((sim, colIdx) => {
        const jog = colIdx % 9 >= 4 && colIdx % 9 <= 6 ? (rowIdx % 2 === 0 ? -18 : 18) : 0;
        stations.push({
          sim,
          line,
          idx: colIdx,
          x: 130 + colIdx * colGap,
          y: 78 + rowIdx * rowGap + jog
        });
      });
    });

    const byCode = new Map(stations.map((s) => [s.sim.code, s]));
    transfers = [];
    for (const [cA, cB, label] of TRANSFER_PAIRS) {
      const a = byCode.get(cA);
      const b = byCode.get(cB);
      if (a && b) transfers.push({ a, b, label });
    }
    if (!selected && stations.length) {
      selected = byCode.get('FİZ.10.2.4') || stations[0];
    }
    linesEl.innerHTML =
      `<button type="button" class="sd-chip${activeLine === 'all' ? ' active' : ''}" data-line="all">Tümü</button>` +
      METRO_LINES.map(
        (l) => `<button type="button" class="sd-chip${activeLine === l.id ? ' active' : ''}" data-line="${l.id}"><i style="background:${p.isDark ? l.color : l.lightColor}" aria-hidden="true"></i>${l.id}</button>`
      ).join('');
  }

  function isMatch(st) {
    if (activeLine !== 'all' && st.line.id !== activeLine) return false;
    if (activeGrade !== 'all' && String(st.sim.grade) !== activeGrade) return false;
    if (query) {
      const hay = `${st.sim.code} ${st.sim.title} ${st.sim.theme || ''}`.toLocaleLowerCase('tr');
      if (!hay.includes(query)) return false;
    }
    return true;
  }

  function fitView() {
    if (!stations.length) return;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const pool = stations.filter(isMatch);
    const list = pool.length ? pool : stations;
    for (const s of list) {
      if (s.x < minX) minX = s.x;
      if (s.x > maxX) maxX = s.x;
      if (s.y < minY) minY = s.y;
      if (s.y > maxY) maxY = s.y;
    }
    const worldW = Math.max(380, maxX - minX + 240);
    const worldH = Math.max(220, maxY - minY + 170);
    zoom = clamp(Math.min((w - 36) / worldW, (h - 36) / worldH), 0.36, 1.35);
    panX = (w - worldW * zoom) * 0.5 - (minX - 140) * zoom;
    panY = (h - worldH * zoom) * 0.5 - (minY - 85) * zoom;
    render();
  }

  function centerOn(st) {
    if (!st) return;
    zoom = Math.max(zoom, 0.96);
    panX = w * 0.5 - st.x * zoom;
    panY = h * 0.5 - st.y * zoom;
    render();
  }

  function renderCard() {
    const matched = stations.filter(isMatch).length;
    countEl.textContent = `${matched} / ${stations.length}`;
    if (!selected) { cardEl.innerHTML = ''; return; }
    const { sim, line } = selected;
    const lineList = stations.filter((s) => s.line.id === line.id);
    const prev = lineList[selected.idx - 1];
    const next = lineList[selected.idx + 1];
    const col = p.isDark ? line.color : line.lightColor;
    cardEl.innerHTML = `
      <div class="sd-st-head">
        <span class="sd-st-badge" style="background:${col}">${escHtml(line.id)}</span>
        <span class="sd-mono">${escHtml(sim.code)}</span>
        <span class="sd-st-grade">${sim.grade}. sınıf</span>
      </div>
      <h3 class="sd-st-title">${escHtml(sim.title)}</h3>
      <p class="sd-st-desc">${escHtml(sim.outcome || sim.context || sim.theme || '')}</p>
      <button type="button" class="sd-btn primary is-full" data-launch>Simülasyonu aç</button>
      <div class="sd-actions">
        <button type="button" class="sd-btn ghost" data-step="-1"${prev ? '' : ' disabled'}>← Önceki</button>
        <button type="button" class="sd-btn ghost" data-step="1"${next ? '' : ' disabled'}>Sonraki →</button>
      </div>
    `;
  }

  function worldToScreen(wx, wy) { return [wx * zoom + panX, wy * zoom + panY]; }
  function screenToWorld(sx, sy) { return [(sx - panX) / zoom, (sy - panY) / zoom]; }

  function render() {
    if (!ctx) return;
    drawStageBackdrop(ctx, w, h, p, [], true);
    const visited = getVisitedCodes?.() || new Set();

    ctx.save();
    ctx.translate(panX, panY);
    ctx.scale(zoom, zoom);

    // Subtle transfer corridors linking interdisciplinary experiments
    for (const tr of transfers) {
      ctx.strokeStyle = p.isDark ? 'rgba(255,255,255,0.16)' : 'rgba(9,9,11,0.16)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(tr.a.x, tr.a.y);
      ctx.lineTo(tr.b.x, tr.b.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 6 smooth transit tracks + calm gliding signal pulses
    METRO_LINES.forEach((line, li) => {
      const row = stations.filter((s) => s.line.id === line.id);
      if (!row.length) return;
      const dimmed = activeLine !== 'all' && activeLine !== line.id;
      const col = p.isDark ? line.color : line.lightColor;

      const traceTrack = () => {
        ctx.beginPath();
        row.forEach((st, i) => {
          if (i === 0) ctx.moveTo(st.x, st.y);
          else {
            const prev = row[i - 1];
            const mx = (prev.x + st.x) * 0.5;
            ctx.quadraticCurveTo(prev.x + (mx - prev.x) * 0.8, prev.y, mx, (prev.y + st.y) * 0.5);
            ctx.quadraticCurveTo(st.x - (st.x - mx) * 0.8, st.y, st.x, st.y);
          }
        });
      };

      if (p.isDark && !dimmed) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        traceTrack();
        ctx.strokeStyle = hexAlpha(col, 0.16);
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      }
      ctx.globalAlpha = dimmed ? 0.14 : 0.92;
      traceTrack();
      ctx.strokeStyle = col;
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Gliding light signal pulse traveling smoothly down active line
      if (!dimmed && row.length > 2) {
        const pos = ((t * 2.1 + li * 4.7) % (row.length - 1));
        const idx = Math.floor(pos);
        const f = pos - idx;
        const a = row[idx];
        const b = row[idx + 1];
        drawSphere(ctx, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 4.4, '#FFFFFF', '#FFFFFF', col, p, 0.85);
      }

      // Line origin capsule
      const first = row[0];
      drawRoundRect(ctx, first.x - 104, first.y - 15, 86, 30, 999);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.fillStyle = p.isDark ? '#070A10' : '#FFFFFF';
      ctx.font = '700 11.5px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${line.id}  ${line.name.split(' ')[0]}`, first.x - 93, first.y + 0.5);
    });
    ctx.globalAlpha = 1;

    // Station nodes
    for (const st of stations) {
      const ok = isMatch(st);
      const isSel = selected === st;
      const isHov = hovered === st;
      const isVis = visited.has(st.sim.code);
      const col = p.isDark ? st.line.color : st.line.lightColor;
      const r = isSel ? 9.5 : isHov ? 8.2 : 5.8;

      ctx.globalAlpha = ok ? 1 : 0.14;
      if (isSel) {
        ctx.strokeStyle = hexAlpha(col, 0.36);
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(st.x, st.y, r + 6.5 + Math.sin(t * 3.5) * 1.4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = isVis || isSel ? col : p.bg;
      ctx.strokeStyle = isSel ? p.ink : col;
      ctx.lineWidth = isSel ? 2.4 : 2.1;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Progressive crisp rotated station labels only when zoomed in comfortably
      if (ok && (zoom >= 0.9 || isSel)) {
        ctx.save();
        ctx.translate(st.x, st.y - r - 8);
        ctx.rotate(-0.55);
        ctx.font = `${isSel ? '600' : '400'} 10.5px "Outfit", system-ui, sans-serif`;
        ctx.fillStyle = isSel ? p.ink : p.ink2;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const title = st.sim.title.length > 22 ? `${st.sim.title.slice(0, 21)}…` : st.sim.title;
        ctx.fillText(title, 0, 0);
        ctx.restore();
      }
    }
    ctx.restore();

    // Floating crisp tooltip in screen space for hovered station when zoomed out
    const tip = hovered || (zoom < 0.9 ? selected : null);
    if (tip) {
      const [sx, sy] = worldToScreen(tip.x, tip.y);
      if (sx > 20 && sx < w - 20 && sy > 48 && sy < h - 20) {
        const text = `${tip.sim.code} · ${tip.sim.title}`;
        ctx.save();
        ctx.font = '500 12px "Outfit", system-ui, sans-serif';
        const tw = Math.min(300, ctx.measureText(text).width + 24);
        const bx = clamp(sx - tw * 0.5, 16, w - tw - 16);
        const by = sy - 44;
        drawRoundRect(ctx, bx, by, tw, 30, 8);
        ctx.fillStyle = p.isDark ? '#14161E' : '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = p.borderStrong;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = p.ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, bx + tw * 0.5, by + 15.5, tw - 16);
        ctx.restore();
      }
    }
  }

  function pickStation(sx, sy) {
    const [wx, wy] = screenToWorld(sx, sy);
    let best = null;
    let bestD = 18 / zoom;
    for (const st of stations) {
      if (!isMatch(st)) continue;
      const d = Math.hypot(st.x - wx, st.y - wy);
      if (d < bestD) { bestD = d; best = st; }
    }
    return best;
  }

  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    dragging = true;
    moved = false;
    dragStart = [e.clientX - r.left, e.clientY - r.top, panX, panY];
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const sx = e.clientX - r.left;
    const sy = e.clientY - r.top;
    if (dragging) {
      const dx = sx - dragStart[0];
      const dy = sy - dragStart[1];
      if (Math.hypot(dx, dy) > 4) moved = true;
      panX = dragStart[2] + dx;
      panY = dragStart[3] + dy;
      render();
      return;
    }
    const hit = pickStation(sx, sy);
    if (hit !== hovered) {
      hovered = hit;
      canvas.style.cursor = hit ? 'pointer' : 'grab';
      render();
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    const r = canvas.getBoundingClientRect();
    if (dragging && !moved) {
      const hit = pickStation(e.clientX - r.left, e.clientY - r.top);
      if (hit) {
        selected = hit;
        renderCard();
        render();
      }
    }
    dragging = false;
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    const sx = e.clientX - r.left;
    const sy = e.clientY - r.top;
    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    const next = clamp(zoom * factor, 0.34, 2.2);
    panX = sx - ((sx - panX) / zoom) * next;
    panY = sy - ((sy - panY) / zoom) * next;
    zoom = next;
    render();
  }, { passive: false });

  hud.addEventListener('click', (e) => {
    const zb = e.target.closest?.('[data-zoom]');
    if (zb) {
      const factor = Number(zb.dataset.zoom);
      const next = clamp(zoom * factor, 0.34, 2.2);
      panX = w * 0.5 - ((w * 0.5 - panX) / zoom) * next;
      panY = h * 0.5 - ((h * 0.5 - panY) / zoom) * next;
      zoom = next;
      render();
      return;
    }
    if (e.target.closest?.('[data-fit]')) fitView();
  });

  linesEl.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-line]');
    if (!b) return;
    activeLine = b.dataset.line;
    linesEl.querySelectorAll('[data-line]').forEach((x) => x.classList.toggle('active', x.dataset.line === activeLine));
    const first = stations.find(isMatch);
    if (first && !isMatch(selected)) selected = first;
    renderCard();
    fitView();
  });
  gradesEl.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-grade]');
    if (!b) return;
    activeGrade = b.dataset.grade;
    gradesEl.querySelectorAll('[data-grade]').forEach((x) => x.classList.toggle('active', x.dataset.grade === activeGrade));
    renderCard();
    render();
  });
  searchEl.addEventListener('input', () => {
    query = searchEl.value.trim().toLocaleLowerCase('tr');
    const first = stations.find(isMatch);
    if (first && query) { selected = first; centerOn(first); }
    renderCard();
    render();
  });
  cardEl.addEventListener('click', (e) => {
    if (e.target.closest?.('[data-launch]') && selected) {
      onSelectSim?.(selected.sim);
      return;
    }
    const stepBtn = e.target.closest?.('[data-step]');
    if (stepBtn && selected) {
      const row = stations.filter((s) => s.line.id === selected.line.id);
      const next = row[selected.idx + Number(stepBtn.dataset.step)];
      if (next) { selected = next; renderCard(); centerOn(next); }
    }
  });

  function loop(ts) {
    const dt = lastTs ? clamp((ts - lastTs) / 1000, 0, 0.05) : 0.016;
    lastTs = ts;
    if (!isReducedMotion()) t += dt;
    render();
    raf = window.requestAnimationFrame(loop);
  }

  function resize() {
    const r = syncCanvasHiDPI(canvas);
    ctx = r.ctx;
    w = r.w;
    h = r.h;
    if (!stations.length) buildNetwork();
    fitView();
  }

  buildNetwork();
  renderCard();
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
      buildNetwork();
      renderCard();
      render();
    },
    destroy() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}

// ============================================================================
// 7. GERÇEK DÜNYA — Canlı ses girişimi, video parabolü ve hareket sinüsü
// ============================================================================

export function createRealityOverlayMod({ stageEl, panelEl, isDark: initDark }) {
  let p = getStudioPalette(initDark);
  let sub = 'audio';
  let raf = 0;
  let lastTs = 0;
  let t = 0;
  let tick = 0;
  let ctx = null;
  let w = 900;
  let h = 600;

  // Audio interference state + small offscreen raster buffer for silky real 2D ripples
  const fw = 136;
  const fh = 82;
  const offCvs = document.createElement('canvas');
  offCvs.width = fw;
  offCvs.height = fh;
  const offCtx = offCvs.getContext?.('2d') || null;
  const imgData = offCtx && typeof offCtx.createImageData === 'function' ? offCtx.createImageData(fw, fh) : null;
  let demoFreq = 340;
  let sourceSep = 0.24;
  let audioCtx = null;
  let analyser = null;
  let micStream = null;
  let fftBuf = null;
  let micActive = false;

  // Video parabola overlay state
  const videoEl = document.createElement('video');
  videoEl.muted = true;
  videoEl.loop = true;
  videoEl.playsInline = true;
  let videoUrl = '';
  let camStream = null;
  let videoReady = false;
  let origX = 0.2;
  let origY = 0.72;
  let vSpeed = 18;
  let vAngle = 52;
  let dragOrigin = false;

  // Motion sine match state
  const bufLen = 128;
  const samples = new Array(bufLen).fill(0);
  let padVal = 0;
  let padDrag = false;
  let sensorActive = false;
  let sensorHandler = null;
  let targetHz = 0.9;

  const canvas = document.createElement('canvas');
  canvas.className = 'sd-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Gerçek dünya sensör çakıştırma sahnesi');
  stageEl.appendChild(canvas);

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'video/*';
  fileInput.hidden = true;
  stageEl.appendChild(fileInput);

  panelEl.innerHTML = `
    <div class="sd-group">
      <div class="sd-label">Kaynak</div>
      <div class="sd-choices" data-sub-list>
        <button type="button" class="sd-choice active" data-sub="audio">Ses → Dalga girişimi</button>
        <button type="button" class="sd-choice" data-sub="video">Video → Parabol</button>
        <button type="button" class="sd-choice" data-sub="motion">Hareket → Sinüs uyumu</button>
      </div>
    </div>
    <div class="sd-group" data-controls></div>
    <div class="sd-group">
      <dl class="sd-metrics" data-metrics></dl>
    </div>
    <p class="sd-hint" data-hint></p>
  `;

  const subListEl = panelEl.querySelector('[data-sub-list]');
  const ctrlEl = panelEl.querySelector('[data-controls]');
  const metricsEl = panelEl.querySelector('[data-metrics]');
  const hintEl = panelEl.querySelector('[data-hint]');

  function stopMic() {
    micStream?.getTracks?.().forEach((tr) => tr.stop());
    micStream = null;
    audioCtx?.close?.();
    audioCtx = null;
    analyser = null;
    micActive = false;
  }

  function stopCam() {
    camStream?.getTracks?.().forEach((tr) => tr.stop());
    camStream = null;
    if (videoUrl) { URL.revokeObjectURL?.(videoUrl); videoUrl = ''; }
    videoEl.srcObject = null;
    videoReady = false;
  }

  function stopSensor() {
    if (sensorHandler) window.removeEventListener?.('devicemotion', sensorHandler);
    sensorHandler = null;
    sensorActive = false;
  }

  async function toggleMic() {
    if (micActive) { stopMic(); renderControls(); return; }
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      audioCtx.createMediaStreamSource(micStream).connect(analyser);
      fftBuf = new Uint8Array(analyser.frequencyBinCount);
      micActive = true;
    } catch {
      micActive = false;
      hintEl.textContent = 'Mikrofon izni alınamadı; çevrimdışı dalga kaynağı çalışıyor.';
    }
    renderControls();
  }

  async function toggleCam() {
    if (camStream) { stopCam(); renderControls(); return; }
    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      videoEl.srcObject = camStream;
      await videoEl.play?.();
      videoReady = true;
    } catch {
      camStream = null;
      hintEl.textContent = 'Kamera açılamadı; video yükleyebilir veya örnek atışı kullanabilirsin.';
    }
    renderControls();
  }

  async function toggleSensor() {
    if (sensorActive) { stopSensor(); renderControls(); return; }
    try {
      if (typeof window.DeviceMotionEvent?.requestPermission === 'function') {
        const res = await window.DeviceMotionEvent.requestPermission();
        if (res !== 'granted') throw new Error('denied');
      }
      sensorHandler = (ev) => {
        const ay = ev.accelerationIncludingGravity?.y ?? ev.acceleration?.y ?? 0;
        padVal = clamp(ay / 10, -1, 1);
      };
      window.addEventListener('devicemotion', sensorHandler);
      sensorActive = true;
    } catch {
      sensorActive = false;
      hintEl.textContent = 'İvmeölçer algılanmadı; soldaki dikey çubuğu yukarı-aşağı sürükle.';
    }
    renderControls();
  }

  function renderControls() {
    subListEl.querySelectorAll('[data-sub]').forEach((b) => b.classList.toggle('active', b.dataset.sub === sub));
    if (sub === 'audio') {
      ctrlEl.innerHTML = `
        <button type="button" class="sd-btn ${micActive ? 'primary' : 'ghost'} is-full" data-mic>${micActive ? 'Mikrofonu kapat' : 'Mikrofonu bağla'}</button>
        <div class="sd-slider-row">
          <div class="sd-slider-head"><label for="sdFreqR">Kaynak frekansı</label><output class="sd-mono" data-freq-v>${demoFreq} Hz</output></div>
          <input id="sdFreqR" class="sd-range" type="range" min="160" max="760" step="10" value="${demoFreq}" />
        </div>
        <div class="sd-slider-row">
          <div class="sd-slider-head"><label for="sdSepR">Kaynak aralığı</label><output class="sd-mono" data-sep-v>${Math.round(sourceSep * 100)} cm</output></div>
          <input id="sdSepR" class="sd-range" type="range" min="10" max="42" step="1" value="${Math.round(sourceSep * 100)}" />
        </div>
      `;
      hintEl.textContent = micActive ? 'Oda sesi gerçek zamanlı girişim alanını sürüyor.' : 'Çevrimdışı çift kaynak açık; dilersen mikrofonu bağlayabilirsin.';
      ctrlEl.querySelector('[data-mic]')?.addEventListener('click', toggleMic);
      ctrlEl.querySelector('#sdFreqR')?.addEventListener('input', (e) => {
        demoFreq = Number(e.target.value);
        ctrlEl.querySelector('[data-freq-v]').textContent = `${demoFreq} Hz`;
      });
      ctrlEl.querySelector('#sdSepR')?.addEventListener('input', (e) => {
        sourceSep = Number(e.target.value) / 100;
        ctrlEl.querySelector('[data-sep-v]').textContent = `${e.target.value} cm`;
      });
    } else if (sub === 'video') {
      ctrlEl.innerHTML = `
        <div class="sd-actions">
          <button type="button" class="sd-btn ghost" data-upload>Video yükle</button>
          <button type="button" class="sd-btn ${camStream ? 'primary' : 'ghost'}" data-cam>${camStream ? 'Kapat' : 'Kamera'}</button>
        </div>
        <div class="sd-slider-row">
          <div class="sd-slider-head"><label for="sdVSpd">Atış hızı v₀</label><output class="sd-mono" data-vspd-v>${vSpeed} m/s</output></div>
          <input id="sdVSpd" class="sd-range" type="range" min="8" max="28" step="0.5" value="${vSpeed}" />
        </div>
        <div class="sd-slider-row">
          <div class="sd-slider-head"><label for="sdVAng">Atış açısı θ</label><output class="sd-mono" data-vang-v>${vAngle}°</output></div>
          <input id="sdVAng" class="sd-range" type="range" min="15" max="78" step="1" value="${vAngle}" />
        </div>
      `;
      hintEl.textContent = 'Sahnedeki başlangıç artısını sürükleyip teorik parabolü görüntüye oturt.';
      ctrlEl.querySelector('[data-upload]')?.addEventListener('click', () => fileInput.click?.());
      ctrlEl.querySelector('[data-cam]')?.addEventListener('click', toggleCam);
      ctrlEl.querySelector('#sdVSpd')?.addEventListener('input', (e) => {
        vSpeed = Number(e.target.value);
        ctrlEl.querySelector('[data-vspd-v]').textContent = `${fmtTR(vSpeed, 1)} m/s`;
      });
      ctrlEl.querySelector('#sdVAng')?.addEventListener('input', (e) => {
        vAngle = Number(e.target.value);
        ctrlEl.querySelector('[data-vang-v]').textContent = `${vAngle}°`;
      });
    } else {
      ctrlEl.innerHTML = `
        <button type="button" class="sd-btn ${sensorActive ? 'primary' : 'ghost'} is-full" data-sensor>${sensorActive ? 'Sensörü durdur' : 'İvmeölçeri aç'}</button>
        <div class="sd-slider-row">
          <div class="sd-slider-head"><label for="sdHzR">Hedef frekans</label><output class="sd-mono" data-hz-v>${fmtTR(targetHz, 2)} Hz</output></div>
          <input id="sdHzR" class="sd-range" type="range" min="0.4" max="1.6" step="0.05" value="${targetHz}" />
        </div>
      `;
      hintEl.textContent = 'Soldaki dikey kontrolü yukarı-aşağı kaydırarak referans sinüs dalgasını yakalamaya çalış.';
      ctrlEl.querySelector('[data-sensor]')?.addEventListener('click', toggleSensor);
      ctrlEl.querySelector('#sdHzR')?.addEventListener('input', (e) => {
        targetHz = Number(e.target.value);
        ctrlEl.querySelector('[data-hz-v]').textContent = `${fmtTR(targetHz, 2)} Hz`;
      });
    }
  }

  function render() {
    if (!ctx) return;

    if (sub === 'audio') {
      let peakFreq = demoFreq;
      let amp = 0.85;
      if (micActive && analyser && fftBuf && audioCtx) {
        analyser.getByteFrequencyData(fftBuf);
        let bestIdx = 2;
        let bestVal = 0;
        for (let i = 2; i < fftBuf.length; i++) {
          if (fftBuf[i] > bestVal) { bestVal = fftBuf[i]; bestIdx = i; }
        }
        peakFreq = clamp(Math.round((bestIdx * audioCtx.sampleRate) / analyser.fftSize), 140, 1200);
        amp = clamp(bestVal / 180, 0.18, 1.25);
      }

      const sx1 = 0.5 - sourceSep * 0.5;
      const sx2 = 0.5 + sourceSep * 0.5;
      const sy = 0.44;
      const k = 0.24 + (peakFreq / 760) * 0.62;
      const omega = t * 6.4;

      if (imgData && offCtx) {
        const data = imgData.data;
        const dark = p.isDark;
        for (let py = 0; py < fh; py++) {
          const dy = (py / fh - sy) * (fh / fw) * 140;
          for (let px = 0; px < fw; px++) {
            const dx1 = (px / fw - sx1) * 140;
            const dx2 = (px / fw - sx2) * 140;
            const r1 = Math.hypot(dx1, dy);
            const r2 = Math.hypot(dx2, dy);
            const v1 = Math.sin(r1 * k - omega) / (1 + r1 * 0.018);
            const v2 = Math.sin(r2 * k - omega) / (1 + r2 * 0.018);
            const sum = (v1 + v2) * 0.5 * amp;
            const pos = Math.max(0, sum);
            const neg = Math.max(0, -sum);
            const crest = Math.pow(pos, 1.85);
            const spec = Math.pow(pos, 4.2);
            const trough = Math.pow(neg, 1.35);
            const idx = (py * fw + px) * 4;
            if (dark) {
              data[idx] = clamp(4 + crest * 54 + spec * 172 + trough * 6, 0, 255);
              data[idx + 1] = clamp(17 + crest * 198 + spec * 44 + trough * 18, 0, 255);
              data[idx + 2] = clamp(18 + crest * 192 + spec * 40 + trough * 19, 0, 255);
            } else {
              data[idx] = clamp(234 - crest * 196 - trough * 28, 0, 255);
              data[idx + 1] = clamp(239 - crest * 114 - trough * 16, 0, 255);
              data[idx + 2] = clamp(237 - crest * 116 - trough * 14, 0, 255);
            }
            data[idx + 3] = 255;
          }
        }
        offCtx.putImageData(imgData, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(offCvs, 0, 0, w, h);
      } else {
        drawStageBackdrop(ctx, w, h, p, [], false);
        for (const sx of [sx1 * w, sx2 * w]) {
          for (let r = 16; r < w * 0.5; r += 26) {
            drawRipple(ctx, sx, sy * h, r + ((t * 50) % 26), p.cyan, 0.3, p);
          }
        }
      }

      // Soft edge darkroom vignette framing interference tank
      const vg = ctx.createRadialGradient(w * 0.5, sy * h, Math.min(w, h) * 0.18, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.56);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, hexAlpha(p.bgEdge, p.isDark ? 0.72 : 0.42));
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);

      // Dual illuminated acoustic emitters
      drawSphere(ctx, sx1 * w, sy * h, 7.5, p.cyan, '#FFFFFF', p.cyanDark, p, 0.95);
      drawSphere(ctx, sx2 * w, sy * h, 7.5, p.cyan, '#FFFFFF', p.cyanDark, p, 0.95);

      // Minimal bottom FFT spectrum ribbon (40 crisp hairlines)
      const bars = 40;
      const bw = (w - 88) / bars;
      const baseY = h - 24;
      const peakNorm = clamp((peakFreq - 140) / 680, 0.08, 0.92);
      for (let i = 0; i < bars; i++) {
        const f = i / (bars - 1);
        let mag;
        if (micActive && fftBuf) {
          mag = fftBuf[Math.min(fftBuf.length - 1, Math.floor(f * 48))] / 255;
        } else {
          mag = Math.exp(-Math.pow((f - peakNorm) * 7.2, 2)) * 0.85 + Math.exp(-Math.pow((f - peakNorm * 1.45) * 11, 2)) * 0.25 * (0.7 + 0.3 * Math.sin(t * 4));
        }
        const bh = 4 + mag * 58;
        ctx.fillStyle = hexAlpha(p.cyan, 0.28 + mag * 0.68);
        drawRoundRect(ctx, 44 + i * bw + 2, baseY - bh, Math.max(2, bw - 5), bh, 2);
        ctx.fill();
      }
      drawCanvasPill(ctx, 26, 22, micActive ? 'Canlı mikrofon girişimi' : 'Çift kaynaklı akustik girişim', p.cyan, p);

      if (++tick % 6 === 0) {
        const lambdaCm = (34300 / peakFreq);
        metricsEl.innerHTML = `
          <div class="sd-metric"><dt>Tepe frekans</dt><dd style="color:${p.cyan}">${peakFreq} Hz</dd></div>
          <div class="sd-metric"><dt>Dalga boyu λ</dt><dd>${fmtTR(lambdaCm, 1)} cm</dd></div>
        `;
      }
    } else if (sub === 'video') {
      drawStageBackdrop(ctx, w, h, p, [[w * 0.48, h * 0.42, 260, p.amber, 0.11]]);
      if (videoReady && videoEl.videoWidth > 0) {
        const vr = videoEl.videoWidth / videoEl.videoHeight;
        const sr = w / h;
        let dw = w, dh = h, dx = 0, dy = 0;
        if (vr > sr) { dh = w / vr; dy = (h - dh) * 0.5; }
        else { dw = h * vr; dx = (w - dw) * 0.5; }
        ctx.drawImage(videoEl, dx, dy, dw, dh);
      }

      const ox = origX * w;
      const oy = origY * h;
      const rad = (vAngle * Math.PI) / 180;
      const vx = vSpeed * Math.cos(rad);
      const vy = vSpeed * Math.sin(rad);
      const g = 9.81;
      const ppm = Math.min(w, h) * 0.025;
      const tFlight = (2 * vy) / g;

      // Ground horizon
      ctx.strokeStyle = p.borderStrong;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(28, oy + 0.5);
      ctx.lineTo(w - 28, oy + 0.5);
      ctx.stroke();

      // Predicted golden parabolic ribbon
      const pts = [];
      for (let i = 0; i <= 72; i++) {
        const ti = (i / 72) * (tFlight * 1.15);
        const sx = ox + vx * ti * ppm;
        const sy = oy - (vy * ti - 0.5 * g * ti * ti) * ppm;
        if (sx > w + 40 || sy > h + 40) break;
        pts.push([sx, sy]);
      }
      drawTaperedTrail(ctx, pts, p.amber, 2.8, p);

      // Equal-time diamond markers every 0.25 s
      for (let ti = 0.25; ti <= tFlight; ti += 0.25) {
        const sx = ox + vx * ti * ppm;
        const sy = oy - (vy * ti - 0.5 * g * ti * ti) * ppm;
        ctx.fillStyle = p.amberLight;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.PI * 0.25);
        ctx.fillRect(-2.6, -2.6, 5.2, 5.2);
        ctx.restore();
      }

      // Simulated darkroom flying ball when no real video loaded
      if (!videoReady) {
        const simT = t % (tFlight + 0.65);
        if (simT <= tFlight) {
          const bx = ox + vx * simT * ppm;
          const by = oy - (vy * simT - 0.5 * g * simT * simT) * ppm;
          drawSphere(ctx, bx, by, 10, p.cyan, p.cyanLight, p.cyanDark, p, 0.7);
        }
      }

      // Draggable calibrated origin reticle + launch vector
      drawArrow(ctx, ox, oy, ox + Math.cos(rad) * 66, oy - Math.sin(rad) * 66, p.cyan, 1.8, 7);
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(ox, oy, 11, 0, Math.PI * 2);
      ctx.moveTo(ox - 17, oy); ctx.lineTo(ox + 17, oy);
      ctx.moveTo(ox, oy - 17); ctx.lineTo(ox, oy + 17);
      ctx.stroke();

      drawCanvasPill(ctx, 26, 22, videoReady ? 'Canlı görüntü üzerine parabol' : 'Örnek atış sahnesi · Orijini sürükle', p.amber, p);
      if (++tick % 6 === 0) {
        const hMax = (vy * vy) / (2 * g);
        const range = vx * tFlight;
        metricsEl.innerHTML = `
          <div class="sd-metric"><dt>Menzil</dt><dd style="color:${p.amber}">${fmtTR(range, 1)} m</dd></div>
          <div class="sd-metric"><dt>Tepe</dt><dd style="color:${p.cyan}">${fmtTR(hMax, 1)} m</dd></div>
          <div class="sd-metric"><dt>Uçuş</dt><dd>${fmtTR(tFlight, 2)} s</dd></div>
        `;
      }
    } else {
      // Motion / interactive vertical pad matched against reference sine wave
      const padX = 36;
      const padW = 92;
      const padY = 76;
      const padH = h - 118;
      const midY = padY + padH * 0.5;
      const amp = padH * 0.36;

      drawStageBackdrop(ctx, w, h, p, [[padX + padW * 0.5, midY - padVal * amp, 120, p.emerald, 0.16]]);

      // Interactive tactile vertical track
      drawRoundRect(ctx, padX, padY, padW, padH, 14);
      ctx.fillStyle = p.scopeBg;
      ctx.fill();
      ctx.strokeStyle = p.borderStrong;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      const railX = padX + padW * 0.5;
      ctx.strokeStyle = p.gridStrong;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(railX, midY - amp);
      ctx.lineTo(railX, midY + amp);
      ctx.stroke();
      const knobY = midY - padVal * amp;
      drawSphere(ctx, railX, knobY, 15, p.emerald, p.emeraldLight, p.emeraldDark, p, 0.72);

      // Oscilloscope comparing measured wave vs ideal cosine
      const gx = padX + padW + 28;
      const gw = Math.max(180, w - gx - 34);
      drawRoundRect(ctx, gx, padY, gw, padH, 14);
      ctx.fillStyle = p.scopeBg;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.stroke();
      ctx.strokeStyle = p.grid;
      ctx.beginPath();
      ctx.moveTo(gx + 14, midY);
      ctx.lineTo(gx + gw - 14, midY);
      ctx.stroke();

      const idealPts = [];
      const measPts = [];
      let errSum = 0;
      for (let i = 0; i < bufLen; i++) {
        const f = i / (bufLen - 1);
        const sx = gx + 16 + f * (gw - 32);
        const dtBack = (bufLen - 1 - i) * 0.018;
        const ideal = Math.sin(Math.PI * 2 * targetHz * (t - dtBack));
        const meas = samples[i];
        errSum += Math.abs(ideal - meas);
        idealPts.push([sx, midY - ideal * amp]);
        measPts.push([sx, midY - meas * amp]);
      }

      // Soft translucent mismatch band
      ctx.beginPath();
      idealPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      for (let i = measPts.length - 1; i >= 0; i--) ctx.lineTo(measPts[i][0], measPts[i][1]);
      ctx.closePath();
      ctx.fillStyle = hexAlpha(p.emerald, p.isDark ? 0.08 : 0.09);
      ctx.fill();

      ctx.strokeStyle = hexAlpha(p.cobalt, 0.55);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      idealPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
      ctx.setLineDash([]);

      drawTaperedTrail(ctx, measPts, p.emerald, 2.7, p);
      const matchPct = Math.round(clamp((1 - errSum / (bufLen * 1.15)) * 100, 0, 100));
      drawCanvasPill(ctx, 26, 22, sensorActive ? 'Canlı ivmeölçer izi' : 'Dokunmatik sürgü ↔ ideal sinüs', p.emerald, p);

      if (++tick % 5 === 0) {
        metricsEl.innerHTML = `
          <div class="sd-metric"><dt>Sinüs uyumu</dt><dd style="color:${matchPct > 75 ? p.emerald : p.amber}">%${matchPct}</dd></div>
          <div class="sd-metric"><dt>Hedef</dt><dd style="color:${p.cobalt}">${fmtTR(targetHz, 2)} Hz</dd></div>
        `;
      }
    }
  }

  function updatePad(e) {
    const r = canvas.getBoundingClientRect();
    const y = e.clientY - r.top;
    const midY = 76 + (h - 118) * 0.5;
    const amp = (h - 118) * 0.36;
    padVal = clamp((midY - y) / amp, -1, 1);
  }

  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (sub === 'video') {
      dragOrigin = true;
      origX = clamp(x / w, 0.06, 0.85);
      origY = clamp(y / h, 0.2, 0.92);
      canvas.setPointerCapture?.(e.pointerId);
    } else if (sub === 'motion') {
      padDrag = true;
      updatePad(e);
      canvas.setPointerCapture?.(e.pointerId);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (dragOrigin && sub === 'video') {
      const r = canvas.getBoundingClientRect();
      origX = clamp((e.clientX - r.left) / w, 0.06, 0.85);
      origY = clamp((e.clientY - r.top) / h, 0.2, 0.92);
    } else if (padDrag && sub === 'motion') {
      updatePad(e);
    }
  });
  const endPtr = () => { dragOrigin = false; padDrag = false; };
  canvas.addEventListener('pointerup', endPtr);
  canvas.addEventListener('pointercancel', endPtr);

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    stopCam();
    videoUrl = URL.createObjectURL(file);
    videoEl.src = videoUrl;
    videoEl.play?.();
    videoReady = true;
  });

  subListEl.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-sub]');
    if (!b) return;
    sub = b.dataset.sub;
    tick = 99;
    renderControls();
    render();
  });

  function loop(ts) {
    const dt = lastTs ? clamp((ts - lastTs) / 1000, 0, 0.045) : 0.016;
    lastTs = ts;
    if (!isReducedMotion()) {
      t += dt;
      if (sub === 'motion') {
        if (!padDrag && !sensorActive) {
          padVal = Math.sin(Math.PI * 2 * targetHz * t - 0.18) * 0.88 + Math.sin(t * 2.7) * 0.08;
        }
        samples.push(padVal);
        if (samples.length > bufLen) samples.shift();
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

  renderControls();
  resize();

  return {
    start() {
      resize();
      if (!raf) {
        lastTs = 0;
        raf = window.requestAnimationFrame(loop);
      }
    },
    stopStreams() {
      stopMic();
      stopCam();
      stopSensor();
    },
    stop() {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
      stopMic();
      stopCam();
      stopSensor();
    },
    resize,
    setTheme(nextDark) {
      p = getStudioPalette(nextDark);
      render();
    },
    destroy() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      stopMic();
      stopCam();
      stopSensor();
    }
  };
}
