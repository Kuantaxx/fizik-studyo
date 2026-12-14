// ============================================================================
// TYMM Fizik — Keşif Laboratuvarı: 3 Etkileşimli Mod
// 5. Çiz ve bırak (Serbest el mürekkep fiziği + 5 ışınlı optik izleyici)
// 6. Metro (tüm gerçek deneylik yakınlaştırılabilir transit şeması)
// 7. Gerçek dünya (Ses girişimi, video parabolü ve hareket sinüs uyumu)
// ============================================================================

import {
  getStudioPalette,
  fmtTR,
  clamp,
  escHtml,
  hexAlpha,
  loadDiscoveryProgress,
  saveDiscoveryProgress,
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
import {
  SKETCH_PUZZLES,
  METRO_PRESET_ROUTES,
  freqToNoteInfo,
  sampleMotionWave,
  downloadCsvFile
} from './home_discovery_extras.js';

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
  { id: 'ice', label: 'Buz', swatch: '#A5F3FC' },
  { id: 'bounce', label: 'Trambolin', swatch: '#4ADEA8' },
  { id: 'mirror', label: 'Ayna', swatch: '#5CE1FF' },
  { id: 'boost', label: 'Hızlandır', swatch: '#B89BFF' },
  { id: 'portal', label: 'Portal', swatch: '#38BDF8' },
  { id: 'charge-pos', label: 'Yük (+)', swatch: '#FF6B8A' },
  { id: 'charge-neg', label: 'Yük (−)', swatch: '#5CE1FF' },
  { id: 'ball', label: 'Bilye at', swatch: '#FFC15E' },
  { id: 'goal', label: 'Hedef', swatch: '#D8AD55' },
  { id: 'erase', label: 'Silgi', swatch: '#868A98' }
];

const LASER_COLORS = ['#FF6B8A', '#FFC15E', '#4ADEA8', '#5CE1FF', '#B89BFF'];

const SKETCH_SLOT_KEY = 'fizik_studyo_sketch_slot_v1';

export function createInkPhysicsMod({ stageEl, panelEl, isDark: initDark, onProgressChange }) {
  let p = getStudioPalette(initDark);
  let tool = 'ramp';
  let ballCharge = 0;
  let straightMode = false;
  let showVectors = false;
  let paused = false;
  let portals = [];
  let activePuzzle = null;
  let puzzleLaserHit = false;
  let sketchSolved = loadDiscoveryProgress().sketchSolved;
  let gravityVal = 430;
  let lasersOn = true;
  let laserYFrac = 0.28;
  let laserDeg = 0;
  let dragLaser = false;
  let ballAim = null;
  let goal = null;
  let goalHits = 0;
  let strokes = [];
  let charges = [];
  let balls = [];
  let ripples = [];
  let history = [];
  let activeStroke = null;
  let userEdited = false;
  let lastW = 0;
  let lastH = 0;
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
      <div class="sd-label-row">
        <span class="sd-label">Bulmacalar</span>
        <span class="sd-mono" data-puzzle-stat>0 / 5</span>
      </div>
      <div class="sd-seg-row" data-puzzle-list role="group" aria-label="Fizik bulmacaları">
        ${SKETCH_PUZZLES.map((pz) => `<button type="button" class="sd-seg" data-puzzle="${pz.id}" title="${escHtml(pz.title)}">${pz.short}</button>`).join('')}
      </div>
      <div class="sd-puzzle-banner" data-puzzle-banner hidden></div>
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
      <div class="sd-label-row">
        <span class="sd-label">Bilye yükü</span>
        <span class="sd-mono" data-goal-score hidden>0 isabet</span>
      </div>
      <div class="sd-seg-row" data-charge-row role="group" aria-label="Bilye elektrik yükü">
        <button type="button" class="sd-seg active" data-bq="0">Nötr (0)</button>
        <button type="button" class="sd-seg" data-bq="1">Artı (+)</button>
        <button type="button" class="sd-seg" data-bq="-1">Eksi (−)</button>
      </div>
      <div class="sd-slider-row">
        <div class="sd-slider-head"><label for="sdInkGrav">Yerçekimi</label><output class="sd-mono" data-grav-v>9,8 m/s²</output></div>
        <input id="sdInkGrav" class="sd-range" type="range" min="0" max="800" step="10" value="430" />
      </div>
      <div class="sd-slider-row" data-laser-angle-wrap hidden>
        <div class="sd-slider-head"><label for="sdInkLaserAng">Lazer açısı</label><output class="sd-mono" data-lang-v>0°</output></div>
        <input id="sdInkLaserAng" class="sd-range" type="range" min="-42" max="42" step="1" value="0" />
      </div>
    </div>
    <div class="sd-group">
      <div class="sd-actions">
        <button type="button" class="sd-btn primary" data-drop>Bilye bırak</button>
        <button type="button" class="sd-btn ghost" data-burst title="5 bilyeyi art arda fırlat">×5</button>
        <button type="button" class="sd-btn ghost" data-toggle-play>Duraklat</button>
      </div>
      <div class="sd-actions">
        <button type="button" class="sd-btn ghost" data-toggle-straight aria-pressed="false">Düz çizgi</button>
        <button type="button" class="sd-btn ghost active" data-toggle-laser aria-pressed="true">Lazer açık</button>
        <button type="button" class="sd-btn ghost" data-toggle-vectors aria-pressed="false">Vektör</button>
      </div>
      <div class="sd-actions">
        <button type="button" class="sd-btn ghost" data-undo>Geri al</button>
        <button type="button" class="sd-btn ghost" data-clear-balls>Bilye sil</button>
        <button type="button" class="sd-btn ghost" data-clear>Temizle</button>
      </div>
      <div class="sd-actions">
        <button type="button" class="sd-btn ghost" data-save-slot>Sahneyi kaydet</button>
        <button type="button" class="sd-btn ghost" data-load-slot>Yükle</button>
      </div>
    </div>
    <p class="sd-hint" data-ink-hint>Çizim yaparken Shift ile düz hat çiz; "Bilye at" aracında sürükleyip hız ver, lazer açıksa sol kutuyu yukarı-aşağı kaydır.</p>
  `;

  const toolsEl = panelEl.querySelector('[data-tools]');
  const puzzleListEl = panelEl.querySelector('[data-puzzle-list]');
  const puzzleStatEl = panelEl.querySelector('[data-puzzle-stat]');
  const puzzleBannerEl = panelEl.querySelector('[data-puzzle-banner]');
  const presetsEl = panelEl.querySelector('[data-presets]');
  const chargeRowEl = panelEl.querySelector('[data-charge-row]');
  const goalScoreEl = panelEl.querySelector('[data-goal-score]');
  const gravRangeEl = panelEl.querySelector('#sdInkGrav');
  const gravValEl = panelEl.querySelector('[data-grav-v]');
  const laserAngWrap = panelEl.querySelector('[data-laser-angle-wrap]');
  const laserAngEl = panelEl.querySelector('#sdInkLaserAng');
  const laserAngValEl = panelEl.querySelector('[data-lang-v]');
  const dropBtn = panelEl.querySelector('[data-drop]');
  const burstBtn = panelEl.querySelector('[data-burst]');
  const playBtn = panelEl.querySelector('[data-toggle-play]');
  const straightBtn = panelEl.querySelector('[data-toggle-straight]');
  const laserBtn = panelEl.querySelector('[data-toggle-laser]');
  const undoBtn = panelEl.querySelector('[data-undo]');
  const vectorsBtn = panelEl.querySelector('[data-toggle-vectors]');
  const clearBallsBtn = panelEl.querySelector('[data-clear-balls]');
  const clearBtn = panelEl.querySelector('[data-clear]');
  const saveSlotBtn = panelEl.querySelector('[data-save-slot]');
  const loadSlotBtn = panelEl.querySelector('[data-load-slot]');
  const inkHintEl = panelEl.querySelector('[data-ink-hint]');

  toolsEl.innerHTML = INK_TOOLS.map(
    (item) => `
      <button type="button" class="sd-tool${item.id === tool ? ' active' : ''}" data-tool="${item.id}">
        <span class="sd-tool-bar" style="background:${item.swatch}" aria-hidden="true"></span>
        <span>${escHtml(item.label)}</span>
      </button>`
  ).join('');

  function syncGoalBadge() {
    goalScoreEl.hidden = !goal;
    goalScoreEl.textContent = `${goalHits} isabet`;
  }

  function syncChargeBtns() {
    chargeRowEl.querySelectorAll('[data-bq]').forEach((b) => b.classList.toggle('active', Number(b.dataset.bq) === ballCharge));
  }

  function syncGravUI() {
    gravRangeEl.value = String(gravityVal);
    gravValEl.textContent = `${fmtTR((gravityVal / 430) * 9.81, 1)} m/s²`;
  }

  function spawnBall(x = w * 0.24, y = 78, vx = 95, vy = 0, q = ballCharge) {
    balls.push({
      x,
      y,
      vx,
      vy,
      r: 10.5,
      q,
      goalCool: 0,
      portalCool: 0,
      key: q > 0 ? 'rose' : q < 0 ? 'cyan' : 'amber',
      trail: []
    });
    if (balls.length > 28) balls.shift();
  }

  function syncPuzzleUI() {
    const solvedCount = SKETCH_PUZZLES.filter((pz) => Boolean(sketchSolved[pz.id])).length;
    puzzleStatEl.textContent = `${solvedCount} / ${SKETCH_PUZZLES.length}`;
    puzzleListEl.querySelectorAll('[data-puzzle]').forEach((b) => {
      const pid = b.dataset.puzzle;
      b.classList.toggle('active', activePuzzle?.id === pid);
      b.classList.toggle('is-done', Boolean(sketchSolved[pid]));
    });
    if (!activePuzzle) {
      puzzleBannerEl.hidden = true;
      puzzleBannerEl.innerHTML = '';
      return;
    }
    const isDone = Boolean(sketchSolved[activePuzzle.id]);
    const idx = SKETCH_PUZZLES.findIndex((pz) => pz.id === activePuzzle.id);
    const nextPz = SKETCH_PUZZLES[idx + 1] || null;
    puzzleBannerEl.hidden = false;
    puzzleBannerEl.classList.toggle('is-done', isDone);
    puzzleBannerEl.innerHTML = `
      <div class="sd-puzzle-head">
        <strong>Görev ${activePuzzle.short}: ${escHtml(activePuzzle.title)}</strong>
        <span class="sd-mission-tag">${isDone ? 'Çözüldü ✓' : 'Açık'}</span>
      </div>
      <p>${escHtml(activePuzzle.desc)}</p>
      <small>${escHtml(activePuzzle.hint)}</small>
      <div class="sd-actions">
        <button type="button" class="sd-btn ghost" data-retry-puzzle>Sıfırla</button>
        ${isDone && nextPz ? `<button type="button" class="sd-btn primary" data-next-puzzle="${nextPz.id}">Sonraki görev →</button>` : ''}
      </div>
    `;
  }

  function completeActivePuzzle() {
    if (!activePuzzle || sketchSolved[activePuzzle.id]) return;
    sketchSolved = { ...sketchSolved, [activePuzzle.id]: true };
    saveDiscoveryProgress({ sketchSolved });
    onProgressChange?.();
    syncPuzzleUI();
  }

  function loadPuzzle(id) {
    const pz = SKETCH_PUZZLES.find((x) => x.id === id) || SKETCH_PUZZLES[0];
    activePuzzle = pz;
    activePreset = null;
    userEdited = false;
    puzzleLaserHit = false;
    strokes = pz.strokes.map((st) => ({
      type: st.type,
      locked: Boolean(st.locked),
      flash: 0,
      pts: st.pts.map(([fx, fy]) => [fx * w, fy * h])
    }));
    charges = (pz.charges || []).map((c) => ({ x: c.x * w, y: c.y * h, q: c.q, locked: Boolean(c.locked) }));
    portals = [];
    balls = [];
    ripples = [];
    history = [];
    goalHits = 0;
    gravityVal = pz.gravity;
    ballCharge = pz.ballCharge;
    lasersOn = pz.lasersOn;
    laserYFrac = pz.laserYFrac;
    laserDeg = pz.laserDeg;
    laserAngEl.value = String(laserDeg);
    laserAngValEl.textContent = `${laserDeg}°`;
    goal = { x: pz.goal.x * w, y: pz.goal.y * h, r: pz.goal.r, flash: 0, type: pz.goalType, locked: true };
    if (pz.goalType !== 'laser' && pz.spawn) {
      spawnBall(pz.spawn.x * w, pz.spawn.y * h, pz.spawn.vx, pz.spawn.vy, pz.ballCharge);
    }
    presetsEl.querySelectorAll('[data-preset]').forEach((b) => b.classList.remove('active'));
    syncGravUI();
    syncChargeBtns();
    syncGoalBadge();
    syncLaserBtn();
    syncPuzzleUI();
    render();
  }

  function loadPreset(name) {
    activePuzzle = null;
    activePreset = name;
    userEdited = false;
    puzzleLaserHit = false;
    strokes = [];
    charges = [];
    portals = [];
    balls = [];
    ripples = [];
    history = [];
    goal = null;
    goalHits = 0;
    laserYFrac = 0.28;
    laserDeg = 0;
    laserAngEl.value = '0';
    laserAngValEl.textContent = '0°';
    if (name === 'pinball') {
      lasersOn = false;
      gravityVal = 430;
      ballCharge = 0;
      strokes.push(
        { type: 'ramp', flash: 0, pts: [[w * 0.14, h * 0.28], [w * 0.44, h * 0.43]] },
        { type: 'bounce', flash: 0, pts: [[w * 0.48, h * 0.62], [w * 0.72, h * 0.50]] },
        { type: 'ice', flash: 0, pts: [[w * 0.26, h * 0.77], [w * 0.62, h * 0.85]] },
        { type: 'bounce', flash: 0, pts: [[w * 0.74, h * 0.78], [w * 0.90, h * 0.66]] }
      );
      goal = { x: w * 0.80, y: h * 0.34, r: 24, flash: 0 };
      spawnBall(w * 0.20, h * 0.14, 70, 0, 0);
      spawnBall(w * 0.30, h * 0.12, 48, 0, 0);
    } else if (name === 'mirrors') {
      lasersOn = true;
      gravityVal = 430;
      ballCharge = 0;
      strokes.push(
        { type: 'mirror', flash: 0, pts: [[w * 0.54, h * 0.16], [w * 0.72, h * 0.40]] },
        { type: 'mirror', flash: 0, pts: [[w * 0.46, h * 0.82], [w * 0.74, h * 0.66]] },
        { type: 'mirror', flash: 0, pts: [[w * 0.24, h * 0.58], [w * 0.38, h * 0.86]] }
      );
    } else {
      lasersOn = false;
      gravityVal = 0;
      ballCharge = 1;
      charges.push(
        { x: w * 0.42, y: h * 0.46, q: -1 },
        { x: w * 0.66, y: h * 0.54, q: 1 }
      );
      goal = { x: w * 0.84, y: h * 0.44, r: 24, flash: 0 };
      spawnBall(w * 0.14, h * 0.36, 260, 20, 1);
      spawnBall(w * 0.14, h * 0.58, 250, -35, 1);
    }
    syncGravUI();
    syncChargeBtns();
    syncGoalBadge();
    syncLaserBtn();
    presetsEl.querySelectorAll('[data-preset]').forEach((b) => b.classList.toggle('active', b.dataset.preset === name));
    syncPuzzleUI();
    render();
  }

  function syncLaserBtn() {
    laserBtn.classList.toggle('active', lasersOn);
    laserBtn.setAttribute('aria-pressed', String(lasersOn));
    laserBtn.textContent = lasersOn ? 'Lazer açık' : 'Lazer kapalı';
    laserAngWrap.hidden = !lasersOn;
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
    const oyCenter = clamp(laserYFrac * h, 56, h - 56);
    const lRad = (laserDeg * Math.PI) / 180;
    const mirrors = strokes.filter((s) => s.type === 'mirror');
    const walls = strokes.filter((s) => s.type === 'wall');
    if (activeStroke?.type === 'mirror') mirrors.push(activeStroke);
    let anyGoalHit = false;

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
      let dx = Math.cos(lRad);
      let dy = Math.sin(lRad);
      const col = LASER_COLORS[li];
      for (let b = 0; b < 8; b++) {
        let best = null;
        for (const ms of mirrors) {
          for (let i = 0; i < ms.pts.length - 1; i++) {
            const [x1, y1] = ms.pts[i];
            const [x2, y2] = ms.pts[i + 1];
            const hit = raySegmentHit(ox, oy, dx, dy, x1, y1, x2, y2);
            if (hit && (!best || hit.t < best.t)) best = { ...hit, absorb: false };
          }
        }
        for (const ws of walls) {
          for (let i = 0; i < ws.pts.length - 1; i++) {
            const [x1, y1] = ws.pts[i];
            const [x2, y2] = ws.pts[i + 1];
            const hit = raySegmentHit(ox, oy, dx, dy, x1, y1, x2, y2);
            if (hit && (!best || hit.t < best.t)) best = { ...hit, absorb: true };
          }
        }
        const ex = best ? best.x : ox + dx * 2200;
        const ey = best ? best.y : oy + dy * 2200;
        if (goal && distToSegment(goal.x, goal.y, ox, oy, ex, ey).d <= goal.r) {
          anyGoalHit = true;
        }
        drawGlowBeam(ctx, ox, oy, ex, ey, col, 2.0, p, Math.pow(0.86, b));
        if (!best || best.absorb) break;
        drawSphere(ctx, best.x, best.y, 2.8, col, '#FFFFFF', col, p, 0.9);
        const dot = dx * best.nx + dy * best.ny;
        dx -= 2 * dot * best.nx;
        dy -= 2 * dot * best.ny;
        ox = best.x;
        oy = best.y;
      }
    }
    if (anyGoalHit && goal) {
      goal.flash = Math.max(goal.flash || 0, 0.72);
      if (!puzzleLaserHit) {
        goalHits += 1;
        syncGoalBadge();
        ripples.push({ x: goal.x, y: goal.y, r: goal.r, a: 0.9, c: p.amber });
        if (activePuzzle?.goalType === 'laser') completeActivePuzzle();
      }
    }
    puzzleLaserHit = anyGoalHit;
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
    } else if (st.type === 'ice') {
      trace();
      ctx.strokeStyle = hexAlpha('#67E8F9', p.isDark ? 0.28 : 0.36);
      ctx.lineWidth = 11;
      ctx.stroke();
      trace();
      ctx.strokeStyle = p.isDark ? '#A5F3FC' : '#0891B2';
      ctx.lineWidth = 4.6;
      ctx.stroke();
      trace();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.7;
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
    } else if (st.type === 'boost') {
      const fl = st.flash || 0;
      trace();
      ctx.strokeStyle = hexAlpha(p.violet, 0.28 + fl * 0.5);
      ctx.lineWidth = 14 + fl * 6;
      ctx.stroke();
      trace();
      ctx.strokeStyle = p.violet;
      ctx.lineWidth = 5.4;
      ctx.stroke();
      // Animated chevrons denoting launch direction
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < st.pts.length - 1; i++) {
        const [x1, y1] = st.pts[i];
        const [x2, y2] = st.pts[i + 1];
        const segLen = Math.hypot(x2 - x1, y2 - y1);
        if (segLen < 18) continue;
        const ux = (x2 - x1) / segLen;
        const uy = (y2 - y1) / segLen;
        const nx = -uy;
        const ny = ux;
        const offset = (t * 48) % 24;
        for (let d = offset; d < segLen - 6; d += 24) {
          const cx = x1 + ux * d;
          const cy = y1 + uy * d;
          ctx.beginPath();
          ctx.moveTo(cx - ux * 5 + nx * 4, cy - uy * 5 + ny * 4);
          ctx.lineTo(cx + ux * 2, cy + uy * 2);
          ctx.lineTo(cx - ux * 5 - nx * 4, cy - uy * 5 - ny * 4);
          ctx.stroke();
        }
      }
    } else if (st.type === 'wall') {
      trace();
      ctx.strokeStyle = p.isDark ? 'rgba(255,107,138,0.22)' : 'rgba(180,35,65,0.20)';
      ctx.lineWidth = 13;
      ctx.stroke();
      trace();
      ctx.strokeStyle = p.metalDark;
      ctx.lineWidth = 8;
      ctx.stroke();
      trace();
      ctx.strokeStyle = p.rose;
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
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

    if (goal && goal.flash > 0) goal.flash = Math.max(0, goal.flash - dt * 2.8);
    const sub = 3;
    const sdt = dt / sub;
    for (const b of balls) {
      if (b.goalCool > 0) b.goalCool = Math.max(0, b.goalCool - dt);
      if (b.portalCool > 0) b.portalCool = Math.max(0, b.portalCool - dt);
      for (let s = 0; s < sub; s++) {
        if (gravityVal > 0) b.vy += gravityVal * sdt;
        if (charges.length && b.q !== 0) {
          for (const ch of charges) {
            const dx = b.x - ch.x;
            const dy = b.y - ch.y;
            const r2 = Math.max(900, dx * dx + dy * dy);
            const r = Math.sqrt(r2);
            const f = (b.q * ch.q * 1.45e6) / r2;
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
                const rest = st.type === 'bounce' ? 1.24 : st.type === 'ice' ? 0.18 : st.type === 'boost' ? 0.48 : 0.72;
                b.vx -= (1 + rest) * vn * nx;
                b.vy -= (1 + rest) * vn * ny;
                if (st.type === 'ice') {
                  const tx = -ny;
                  const ty = nx;
                  const vt = b.vx * tx + b.vy * ty;
                  b.vx += tx * Math.sign(vt || 1) * 14;
                  b.vy += ty * Math.sign(vt || 1) * 14;
                } else if (st.type === 'boost') {
                  const sdx = x2 - x1;
                  const sdy = y2 - y1;
                  const slen = Math.max(1, Math.hypot(sdx, sdy));
                  b.vx += (sdx / slen) * 235;
                  b.vy += (sdy / slen) * 235;
                  st.flash = 1;
                  ripples.push({ x: hit.cx, y: hit.cy, r: 5, a: 0.72, c: p.violet });
                }
                const spd = Math.hypot(b.vx, b.vy);
                if (spd > 980) { b.vx *= 980 / spd; b.vy *= 980 / spd; }
                if (st.type === 'bounce') {
                  st.flash = 1;
                  ripples.push({ x: hit.cx, y: hit.cy, r: 5, a: 0.78, c: p.emerald });
                }
              }
            }
          }
        }
      }
      if (portals.length === 2 && b.portalCool <= 0) {
        for (let pi = 0; pi < 2; pi++) {
          const pin = portals[pi];
          const pout = portals[1 - pi];
          if (Math.hypot(b.x - pin.x, b.y - pin.y) < 21) {
            b.x = pout.x;
            b.y = pout.y;
            b.portalCool = 0.55;
            b.trail.length = 0;
            ripples.push({ x: pin.x, y: pin.y, r: 8, a: 0.85, c: p.cyan });
            ripples.push({ x: pout.x, y: pout.y, r: 8, a: 0.85, c: p.amber });
            break;
          }
        }
      }
      if (goal && goal.type !== 'laser' && b.goalCool <= 0 && Math.hypot(b.x - goal.x, b.y - goal.y) < goal.r + b.r * 0.45) {
        b.goalCool = 1.2;
        goalHits += 1;
        goal.flash = 1;
        ripples.push({ x: goal.x, y: goal.y, r: goal.r, a: 0.92, c: p.amber });
        syncGoalBadge();
        if (activePuzzle?.goalType === 'ball') completeActivePuzzle();
      }
      b.trail.push([b.x, b.y]);
      if (b.trail.length > 26) b.trail.shift();

      if (b.x < -60 || b.x > w + 60 || b.y > h + 70 || b.y < -90) {
        if (activePuzzle?.spawn) {
          b.x = activePuzzle.spawn.x * w;
          b.y = activePuzzle.spawn.y * h;
          b.vx = activePuzzle.spawn.vx;
          b.vy = activePuzzle.spawn.vy;
          b.q = activePuzzle.ballCharge;
        } else if (activePreset === 'slingshot') {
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

    if (activePuzzle?.spawn && activePuzzle.goalType !== 'laser') {
      const spx = activePuzzle.spawn.x * w;
      const spy = activePuzzle.spawn.y * h;
      ctx.save();
      ctx.strokeStyle = hexAlpha(p.emerald, 0.55);
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(spx, spy, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      drawArrow(ctx, spx, spy, spx + clamp(activePuzzle.spawn.vx * 0.16, -42, 42), spy + clamp(activePuzzle.spawn.vy * 0.16, -42, 42), p.emerald, 1.8, 5);
      ctx.restore();
    }

    if (portals.length === 2) {
      ctx.save();
      ctx.strokeStyle = hexAlpha(p.cyan, 0.22);
      ctx.setLineDash([5, 7]);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(portals[0].x, portals[0].y);
      ctx.lineTo(portals[1].x, portals[1].y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    portals.forEach((pt, idx) => {
      const col = idx === 0 ? p.cyan : p.amber;
      ctx.save();
      ctx.strokeStyle = hexAlpha(col, 0.32);
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 19, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 18, t * (idx === 0 ? 2.6 : -2.6), t * (idx === 0 ? 2.6 : -2.6) + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillStyle = col;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(idx === 0 ? 'A' : 'B', pt.x, pt.y + 0.5);
      ctx.restore();
    });

    if (goal) {
      const gf = goal.flash || 0;
      ctx.save();
      ctx.strokeStyle = hexAlpha(p.amber, 0.32 + gf * 0.6);
      ctx.lineWidth = 6 + gf * 6;
      ctx.beginPath();
      ctx.arc(goal.x, goal.y, goal.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = gf > 0.1 ? '#FFFFFF' : p.amber;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(goal.x, goal.y, goal.r - 4, t * 1.4, t * 1.4 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillStyle = p.amber;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(goalHits), goal.x, goal.y + 0.5);
      ctx.restore();
    }

    for (const b of balls) {
      const col = p[b.key] || p.amber;
      if (b.trail.length > 2) drawTaperedTrail(ctx, b.trail, col, 4.2, p);
      drawSphere(ctx, b.x, b.y, b.r, col, p[`${b.key}Light`] || '#FFFFFF', p[`${b.key}Dark`] || p.metalDark, p, 0.62);
      if (b.q !== 0) {
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillStyle = p.isDark ? '#050507' : '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.q > 0 ? '+' : '−', b.x, b.y + 0.5);
      }
      if (showVectors && Math.hypot(b.vx, b.vy) > 12) {
        drawArrow(ctx, b.x, b.y, b.x + clamp(b.vx * 0.14, -58, 58), b.y + clamp(b.vy * 0.14, -58, 58), p.emerald, 1.7, 5);
      }
    }

    if (ballAim) {
      const col = ballCharge > 0 ? p.rose : ballCharge < 0 ? p.cyan : p.amber;
      drawSphere(ctx, ballAim.x, ballAim.y, 10.5, col, '#FFFFFF', p.metalDark, p, 0.78);
      drawArrow(ctx, ballAim.x, ballAim.y, ballAim.cx, ballAim.cy, col, 2.2, 8);
    }

    const activeLabel = INK_TOOLS.find((x) => x.id === tool)?.label || '';
    const extraInfo = paused ? ' · Duraklatıldı' : goal ? ` · Hedef: ${goalHits}` : '';
    drawCanvasPill(ctx, 26, 22, `Araç · ${activeLabel}${extraInfo}`, p.cyan, p);
  }

  function hitStrokeSegment(st, x, y, radius = 16) {
    for (let i = 0; i < st.pts.length - 1; i++) {
      const [x1, y1] = st.pts[i];
      const [x2, y2] = st.pts[i + 1];
      if (distToSegment(x, y, x1, y1, x2, y2).d <= radius) return true;
    }
    return st.pts.some((pt) => Math.hypot(pt[0] - x, pt[1] - y) <= radius);
  }

  function eraseAt(x, y) {
    const rmStrokes = strokes.filter((st) => !st.locked && hitStrokeSegment(st, x, y, 16));
    const rmCharges = charges.filter((ch) => !ch.locked && Math.hypot(ch.x - x, ch.y - y) <= 26);
    const rmPortals = portals.filter((pt) => Math.hypot(pt.x - x, pt.y - y) <= 24);
    const rmGoal = goal && !goal.locked && Math.hypot(goal.x - x, goal.y - y) <= goal.r + 8 ? goal : null;
    if (!rmStrokes.length && !rmCharges.length && !rmPortals.length && !rmGoal) return;
    userEdited = true;
    strokes = strokes.filter((st) => !rmStrokes.includes(st));
    charges = charges.filter((ch) => !rmCharges.includes(ch));
    portals = portals.filter((pt) => !rmPortals.includes(pt));
    if (rmGoal) { goal = null; syncGoalBadge(); }
    history.push({ kind: 'erase', strokes: rmStrokes, charges: rmCharges, portals: rmPortals, goal: rmGoal });
  }

  function pointerPos(e) {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  canvas.addEventListener('pointerdown', (e) => {
    const [x, y] = pointerPos(e);
    canvas.setPointerCapture?.(e.pointerId);
    const laserY = clamp(laserYFrac * h, 56, h - 56);
    if (lasersOn && x <= 50 && Math.abs(y - laserY) <= 46) {
      dragLaser = true;
      userEdited = true;
      return;
    }
    if (tool === 'portal') {
      userEdited = true;
      const prev = portals.map((pt) => ({ ...pt }));
      const nextPt = { x, y };
      if (portals.length >= 2) portals.shift();
      portals.push(nextPt);
      history.push({ kind: 'portal', prev });
      ripples.push({ x, y, r: 6, a: 0.7, c: portals.length === 1 ? p.cyan : p.amber });
      render();
      return;
    }
    if (tool === 'charge-pos' || tool === 'charge-neg') {
      userEdited = true;
      const item = { x, y, q: tool === 'charge-pos' ? 1 : -1 };
      charges.push(item);
      history.push({ kind: 'charge', item });
      render();
      return;
    }
    if (tool === 'goal') {
      userEdited = true;
      const prevGoal = goal;
      goal = { x, y, r: 24, flash: 0.6 };
      goalHits = 0;
      history.push({ kind: 'goal', prev: prevGoal });
      syncGoalBadge();
      render();
      return;
    }
    if (tool === 'ball') {
      ballAim = { x, y, cx: x, cy: y };
      render();
      return;
    }
    if (tool === 'erase') {
      eraseAt(x, y);
      activeStroke = { type: 'erase', pts: [[x, y]] };
      render();
      return;
    }
    userEdited = true;
    activeStroke = { type: tool, flash: 0, straight: straightMode || Boolean(e.shiftKey), pts: [[x, y]] };
  });

  canvas.addEventListener('pointermove', (e) => {
    const [x, y] = pointerPos(e);
    if (dragLaser) {
      laserYFrac = clamp(y / Math.max(120, h), 0.1, 0.9);
      render();
      return;
    }
    if (ballAim) {
      ballAim.cx = x;
      ballAim.cy = y;
      render();
      return;
    }
    if (!activeStroke) return;
    if (activeStroke.type === 'erase') {
      eraseAt(x, y);
      render();
      return;
    }
    if (activeStroke.straight || e.shiftKey) {
      activeStroke.pts = [activeStroke.pts[0], [x, y]];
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
    dragLaser = false;
    if (ballAim) {
      const dx = ballAim.cx - ballAim.x;
      const dy = ballAim.cy - ballAim.y;
      const dragged = Math.hypot(dx, dy) > 10;
      const vx = dragged ? clamp(dx * 2.8, -680, 680) : 75;
      const vy = dragged ? clamp(dy * 2.8, -680, 680) : -30;
      spawnBall(ballAim.x, ballAim.y, vx, vy, ballCharge);
      ballAim = null;
      render();
      return;
    }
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
  puzzleListEl.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-puzzle]');
    if (btn) loadPuzzle(btn.dataset.puzzle);
  });
  puzzleBannerEl.addEventListener('click', (e) => {
    if (e.target.closest?.('[data-retry-puzzle]') && activePuzzle) loadPuzzle(activePuzzle.id);
    const nxt = e.target.closest?.('[data-next-puzzle]');
    if (nxt) loadPuzzle(nxt.dataset.nextPuzzle);
  });
  presetsEl.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-preset]');
    if (btn) loadPreset(btn.dataset.preset);
  });
  function dropOne() {
    if (activePuzzle?.spawn) {
      spawnBall(activePuzzle.spawn.x * w, activePuzzle.spawn.y * h, activePuzzle.spawn.vx, activePuzzle.spawn.vy, activePuzzle.ballCharge);
    } else if (gravityVal === 0 && charges.length) {
      spawnBall(w * 0.14, h * (0.34 + Math.random() * 0.3), 255, (Math.random() - 0.5) * 45, ballCharge);
    } else {
      spawnBall(w * (0.18 + Math.random() * 0.24), 52, 65 + (Math.random() - 0.5) * 30, 0, ballCharge);
    }
  }
  function togglePause() {
    paused = !paused;
    playBtn.textContent = paused ? 'Sürdür' : 'Duraklat';
  }
  chargeRowEl.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-bq]');
    if (!b) return;
    ballCharge = Number(b.dataset.bq) || 0;
    syncChargeBtns();
  });
  gravRangeEl.addEventListener('input', () => {
    gravityVal = Number(gravRangeEl.value);
    syncGravUI();
  });
  laserAngEl.addEventListener('input', () => {
    laserDeg = Number(laserAngEl.value);
    laserAngValEl.textContent = `${laserDeg}°`;
    render();
  });
  dropBtn.addEventListener('click', dropOne);
  burstBtn.addEventListener('click', () => {
    for (let i = 0; i < 5; i++) dropOne();
  });
  playBtn.addEventListener('click', togglePause);
  straightBtn.addEventListener('click', () => {
    straightMode = !straightMode;
    straightBtn.classList.toggle('active', straightMode);
    straightBtn.setAttribute('aria-pressed', String(straightMode));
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
    else if (last.kind === 'charge') charges = charges.filter((c) => c !== last.item);
    else if (last.kind === 'portal') portals = last.prev || [];
    else if (last.kind === 'goal') { goal = last.prev || null; syncGoalBadge(); }
    else if (last.kind === 'erase') {
      strokes.push(...last.strokes);
      charges.push(...last.charges);
      if (last.portals?.length) portals.push(...last.portals);
      if (last.goal) { goal = last.goal; syncGoalBadge(); }
    }
    render();
  });
  vectorsBtn.addEventListener('click', () => {
    showVectors = !showVectors;
    vectorsBtn.classList.toggle('active', showVectors);
    vectorsBtn.setAttribute('aria-pressed', String(showVectors));
    render();
  });
  clearBallsBtn.addEventListener('click', () => {
    balls = [];
    goalHits = 0;
    puzzleLaserHit = false;
    syncGoalBadge();
    render();
  });
  clearBtn.addEventListener('click', () => {
    userEdited = true;
    strokes = activePuzzle ? strokes.filter((s) => s.locked) : [];
    charges = activePuzzle ? charges.filter((c) => c.locked) : [];
    portals = [];
    balls = [];
    if (!activePuzzle) goal = null;
    goalHits = 0;
    puzzleLaserHit = false;
    history = [];
    syncGoalBadge();
    render();
  });
  saveSlotBtn.addEventListener('click', () => {
    try {
      const payload = {
        strokes: strokes.map((s) => ({ type: s.type, locked: Boolean(s.locked), pts: s.pts.map(([x, y]) => [x / Math.max(1, w), y / Math.max(1, h)]) })),
        charges: charges.map((c) => ({ x: c.x / Math.max(1, w), y: c.y / Math.max(1, h), q: c.q })),
        portals: portals.map((pt) => ({ x: pt.x / Math.max(1, w), y: pt.y / Math.max(1, h) })),
        goal: goal ? { x: goal.x / Math.max(1, w), y: goal.y / Math.max(1, h), r: goal.r, type: goal.type || 'ball' } : null,
        gravityVal,
        ballCharge,
        lasersOn,
        laserYFrac,
        laserDeg
      };
      globalThis?.localStorage?.setItem(SKETCH_SLOT_KEY, JSON.stringify(payload));
      inkHintEl.textContent = 'Sahne bu tarayıcıya kaydedildi.';
    } catch {
      inkHintEl.textContent = 'Tarayıcı depolaması kullanılamadı.';
    }
  });
  loadSlotBtn.addEventListener('click', () => {
    try {
      const raw = globalThis?.localStorage?.getItem(SKETCH_SLOT_KEY);
      if (!raw) { inkHintEl.textContent = 'Henüz kayıtlı bir sahne yok.'; return; }
      const d = JSON.parse(raw);
      activePuzzle = null;
      activePreset = null;
      userEdited = true;
      strokes = (d.strokes || []).map((s) => ({ type: s.type, locked: Boolean(s.locked), flash: 0, pts: (s.pts || []).map(([fx, fy]) => [fx * w, fy * h]) }));
      charges = (d.charges || []).map((c) => ({ x: c.x * w, y: c.y * h, q: c.q }));
      portals = (d.portals || []).slice(0, 2).map((pt) => ({ x: pt.x * w, y: pt.y * h }));
      goal = d.goal ? { x: d.goal.x * w, y: d.goal.y * h, r: d.goal.r || 24, flash: 0, type: d.goal.type || 'ball' } : null;
      gravityVal = clamp(Number(d.gravityVal) || 430, 0, 800);
      ballCharge = Number(d.ballCharge) || 0;
      lasersOn = Boolean(d.lasersOn);
      laserYFrac = clamp(Number(d.laserYFrac) || 0.28, 0.1, 0.9);
      laserDeg = clamp(Number(d.laserDeg) || 0, -42, 42);
      laserAngEl.value = String(laserDeg);
      laserAngValEl.textContent = `${laserDeg}°`;
      balls = [];
      goalHits = 0;
      history = [];
      presetsEl.querySelectorAll('[data-preset]').forEach((b) => b.classList.remove('active'));
      syncGravUI();
      syncChargeBtns();
      syncGoalBadge();
      syncLaserBtn();
      syncPuzzleUI();
      inkHintEl.textContent = 'Kayıtlı sahne yüklendi.';
      render();
    } catch {
      inkHintEl.textContent = 'Kayıtlı sahne okunamadı.';
    }
  });

  function loop(ts) {
    const dt = lastTs ? clamp((ts - lastTs) / 1000, 0, 0.04) : 0.016;
    lastTs = ts;
    if (!paused) update(dt);
    render();
    raf = window.requestAnimationFrame(loop);
  }

  function resize() {
    const r = syncCanvasHiDPI(canvas);
    ctx = r.ctx;
    const prevW = lastW;
    const prevH = lastH;
    w = r.w;
    h = r.h;
    lastW = w;
    lastH = h;
    if (!strokes.length && !charges.length && !balls.length && !userEdited) {
      if (activePuzzle) loadPuzzle(activePuzzle.id);
      else loadPreset(activePreset || 'pinball');
    } else if (!userEdited && (prevW !== w || prevH !== h)) {
      if (activePuzzle) loadPuzzle(activePuzzle.id);
      else if (activePreset) loadPreset(activePreset);
    } else if (prevW > 0 && prevH > 0 && (prevW !== w || prevH !== h)) {
      const sx = w / prevW;
      const sy = h / prevH;
      for (const st of strokes) st.pts = st.pts.map(([px, py]) => [px * sx, py * sy]);
      for (const ch of charges) { ch.x *= sx; ch.y *= sy; }
      for (const pt of portals) { pt.x *= sx; pt.y *= sy; }
      for (const b of balls) { b.x *= sx; b.y *= sy; b.trail.length = 0; }
      if (goal) { goal.x *= sx; goal.y *= sy; }
      render();
    } else {
      render();
    }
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
    refresh() {
      sketchSolved = loadDiscoveryProgress().sketchSolved;
      syncPuzzleUI();
    },
    togglePause,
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
// 6. METRO HARİTASI — tüm gerçek deneyler için yakınlaştırılabilir transit şeması
// ============================================================================

const METRO_LINES = [
  { id: 'M1', name: 'Hareket', color: '#D8AD55', lightColor: '#66480B', match: (t) => t === 'Kuvvet ve Hareket' },
  { id: 'M2', name: 'Enerji', color: '#E69173', lightColor: '#80341E', match: (t) => t === 'Enerji' },
  { id: 'M3', name: 'Elektrik', color: '#7AB6EA', lightColor: '#1D4E7D', match: (t) => t === 'Elektrik' || t === 'Elektrik ve Manyetizma' },
  { id: 'M4', name: 'Dalgalar', color: '#4CE0D6', lightColor: '#075552', match: (t) => t === 'Dalgalar' },
  { id: 'M5', name: 'Optik', color: '#C2A0EE', lightColor: '#593A85', match: (t) => t === 'Optik' },
  { id: 'M6', name: 'Akışkanlar', color: '#58C4E0', lightColor: '#0E5B70', match: (t) => t === 'Akışkanlar' },
  { id: 'M7', name: 'Madde', color: '#69D494', lightColor: '#165D3B', match: () => true }
];

const TRANSFER_PAIRS = [
  ['FİZ.11.1.3-egik', 'FİZ.10.2.4', 'Enerji–Atış'],
  ['FİZ.11.3.5', 'FİZ.12.3.2', 'Kırılma–Dalga'],
  ['FİZ.10.3.3', 'FİZ.11.2.11', 'Akım–İndüksiyon'],
  ['FİZ.9.3.5', 'FİZ.10.2.4', 'Kaldırma–İş'],
  ['FİZ.11.1.9', 'FİZ.10.4.1', 'Dönme–Harmonik'],
  ['FİZ.11.3.8', 'FİZ.12.3.2', 'Spektrum–Girişim'],
  ['FİZ.9.3.7', 'FİZ.10.3.3', 'Akış–Ohm'],
  ['FİZ.12.4.1', 'FİZ.12.3.3', 'Kuantum–Girişim'],
  ['FİZ.12.4.7', 'FİZ.11.3.8', 'Atom–Tayf'],
  ['FİZ.12.1.4', 'FİZ.10.2.4', 'Momentum–Enerji']
];

export function createPhysicsMetroMod({ stageEl, panelEl, isDark: initDark, getSims, getVisitedCodes, onSelectSim }) {
  let p = getStudioPalette(initDark);
  let activeLine = 'all';
  let activeGrade = 'all';
  let onlyUnvisited = false;
  let query = '';
  const activePtrs = new Map();
  let pinchStartDist = 0;
  let pinchStartZoom = 0.62;
  let stations = [];
  let transfers = [];
  let selected = null;
  let hovered = null;
  let routeStart = null;
  let routeEnd = null;
  let activeRoute = [];
  let routeTitle = '';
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
  canvas.setAttribute('aria-label', 'Etkileşimli fizik metro haritası');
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
        <span class="sd-label">Keşif ilerlemesi</span>
        <span class="sd-mono" data-visited-stat>0 / 0</span>
      </div>
      <div class="sd-progress-track" aria-hidden="true"><div class="sd-progress-fill" data-visited-bar></div></div>
    </div>
    <div class="sd-group">
      <div class="sd-label-row">
        <span class="sd-label">Ağda ara</span>
        <span class="sd-mono" data-count></span>
      </div>
      <input type="search" class="sd-search" data-search placeholder="Deney adı, tema veya kod…" autocomplete="off" aria-label="Metro haritasında deney ara" />
      <div class="sd-station-results" data-results hidden></div>
    </div>
    <div class="sd-group">
      <div class="sd-label">Hatlar</div>
      <div class="sd-chips" data-lines></div>
    </div>
    <div class="sd-group">
      <div class="sd-label">Sınıf & durum</div>
      <div class="sd-chips" data-grades>
        <button type="button" class="sd-chip active" data-grade="all">Tümü</button>
        <button type="button" class="sd-chip" data-grade="9">9</button>
        <button type="button" class="sd-chip" data-grade="10">10</button>
        <button type="button" class="sd-chip" data-grade="11">11</button>
        <button type="button" class="sd-chip" data-grade="12">12</button>
        <button type="button" class="sd-chip" data-unvisited aria-pressed="false">Keşfedilmemiş</button>
      </div>
    </div>
    <div class="sd-group">
      <div class="sd-label-row">
        <span class="sd-label">Öğrenme rotaları</span>
        <button type="button" class="sd-mini-btn" data-surprise-sim>Sürpriz deney</button>
      </div>
      <div class="sd-chips" data-preset-routes>
        ${METRO_PRESET_ROUTES.map((rt) => `<button type="button" class="sd-chip" data-route-preset="${rt.id}">${escHtml(rt.label)}</button>`).join('')}
      </div>
      <div class="sd-route-box" data-route-box hidden></div>
    </div>
    <div class="sd-group sd-st-card" data-station-card></div>
  `;

  const visitedStatEl = panelEl.querySelector('[data-visited-stat]');
  const visitedBarEl = panelEl.querySelector('[data-visited-bar]');
  const countEl = panelEl.querySelector('[data-count]');
  const resultsEl = panelEl.querySelector('[data-results]');
  const searchEl = panelEl.querySelector('[data-search]');
  const linesEl = panelEl.querySelector('[data-lines]');
  const gradesEl = panelEl.querySelector('[data-grades]');
  const presetRoutesEl = panelEl.querySelector('[data-preset-routes]');
  const surpriseBtn = panelEl.querySelector('[data-surprise-sim]');
  const routeBoxEl = panelEl.querySelector('[data-route-box]');
  const cardEl = panelEl.querySelector('[data-station-card]');

  function buildNetwork() {
    const sims = getSims?.() || [];
    canvas.setAttribute(
      'aria-label',
      sims.length > 0 ? `${sims.length} deneylik etkileşimli fizik metro haritası` : 'Etkileşimli fizik metro haritası'
    );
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
        (l) => {
          const n = (byLine.get(l.id) || []).length;
          return `<button type="button" class="sd-chip${activeLine === l.id ? ' active' : ''}" data-line="${l.id}" title="${escHtml(l.name)} (${n} deney)"><i style="background:${p.isDark ? l.color : l.lightColor}" aria-hidden="true"></i>${l.id} ${escHtml(l.name)}</button>`;
        }
      ).join('');
  }

  function isMatch(st) {
    if (activeLine !== 'all' && st.line.id !== activeLine) return false;
    if (activeGrade !== 'all' && String(st.sim.grade) !== activeGrade) return false;
    if (onlyUnvisited && (getVisitedCodes?.() || new Set()).has(st.sim.code)) return false;
    if (query) {
      const hay = `${st.sim.code} ${st.sim.title} ${st.sim.theme || ''} ${st.sim.outcome || ''}`.toLocaleLowerCase('tr');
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

  function fitStations(list) {
    if (!list.length) return;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const s of list) {
      if (s.x < minX) minX = s.x;
      if (s.x > maxX) maxX = s.x;
      if (s.y < minY) minY = s.y;
      if (s.y > maxY) maxY = s.y;
    }
    const worldW = Math.max(360, maxX - minX + 220);
    const worldH = Math.max(200, maxY - minY + 160);
    zoom = clamp(Math.min((w - 40) / worldW, (h - 40) / worldH), 0.36, 1.35);
    panX = (w - worldW * zoom) * 0.5 - (minX - 110) * zoom;
    panY = (h - worldH * zoom) * 0.5 - (minY - 80) * zoom;
    render();
  }

  function computeBfsRoute(startSt, endSt) {
    if (!startSt || !endSt) return [];
    if (startSt === endSt) return [startSt];
    const adj = new Map();
    const link = (a, b) => {
      if (!adj.has(a)) adj.set(a, []);
      adj.get(a).push(b);
    };
    const byLine = new Map();
    for (const st of stations) {
      if (!byLine.has(st.line.id)) byLine.set(st.line.id, []);
      byLine.get(st.line.id).push(st);
    }
    for (const row of byLine.values()) {
      row.sort((a, b) => a.idx - b.idx);
      for (let i = 0; i < row.length - 1; i++) {
        link(row[i], row[i + 1]);
        link(row[i + 1], row[i]);
      }
    }
    for (const tr of transfers) {
      link(tr.a, tr.b);
      link(tr.b, tr.a);
    }
    const queue = [startSt];
    const parent = new Map([[startSt, null]]);
    while (queue.length) {
      const cur = queue.shift();
      if (cur === endSt) {
        const path = [];
        let node = cur;
        while (node) { path.push(node); node = parent.get(node); }
        return path.reverse();
      }
      for (const nxt of (adj.get(cur) || [])) {
        if (!parent.has(nxt)) {
          parent.set(nxt, cur);
          queue.push(nxt);
        }
      }
    }
    return [];
  }

  function renderRouteBox(visited) {
    if (!routeStart && !activeRoute.length) {
      routeBoxEl.hidden = true;
      routeBoxEl.innerHTML = '';
      return;
    }
    routeBoxEl.hidden = false;
    if (activeRoute.length) {
      const nextStop = activeRoute.find((s) => !visited.has(s.sim.code)) || activeRoute[0];
      const shown = activeRoute.slice(0, 10);
      const more = activeRoute.length - shown.length;
      routeBoxEl.innerHTML = `
        <div class="sd-label-row">
          <span class="sd-label">${escHtml(routeTitle || 'En kısa rota')}</span>
          <span class="sd-mono">${activeRoute.length} durak · ~${activeRoute.length * 5} dk</span>
        </div>
        <div class="sd-route-stops">
          ${shown.map((st, i) => `<button type="button" class="sd-route-stop${selected === st ? ' active' : ''}" data-pick-code="${escHtml(st.sim.code)}"><span class="sd-mono">${i + 1}</span><span class="sd-res-title">${visited.has(st.sim.code) ? '✓ ' : ''}${escHtml(st.sim.title)}</span><span class="sd-mono">${escHtml(st.line.id)}</span></button>`).join('')}
          ${more > 0 ? `<div class="sd-res-empty">+${more} ara durak daha haritada vurgulu</div>` : ''}
        </div>
        <div class="sd-actions">
          <button type="button" class="sd-btn primary" data-route-next="${escHtml(nextStop.sim.code)}">Sıradakini aç →</button>
          <button type="button" class="sd-btn ghost" data-route-clear>Temizle</button>
        </div>
      `;
    } else {
      routeBoxEl.innerHTML = `
        <div class="sd-label-row">
          <span class="sd-label">Başlangıç seçildi</span>
          <button type="button" class="sd-mini-btn" data-route-clear>İptal</button>
        </div>
        <div class="sd-res-empty">${escHtml(routeStart.sim.title)} → Başka bir durakta “Hedef yap” seç.</div>
      `;
    }
  }

  function centerOn(st) {
    if (!st) return;
    zoom = Math.max(zoom, 0.96);
    panX = w * 0.5 - st.x * zoom;
    panY = h * 0.5 - st.y * zoom;
    render();
  }

  function renderCard() {
    const visited = getVisitedCodes?.() || new Set();
    const visitedCount = stations.filter((s) => visited.has(s.sim.code)).length;
    const pct = stations.length ? Math.round((visitedCount / stations.length) * 100) : 0;
    visitedStatEl.textContent = `${visitedCount} / ${stations.length} (%${pct})`;
    visitedBarEl.style.width = `${pct}%`;

    const matches = stations.filter(isMatch);
    countEl.textContent = `${matches.length} / ${stations.length}`;

    const showList = Boolean(query || activeLine !== 'all' || activeGrade !== 'all' || onlyUnvisited);
    resultsEl.hidden = !showList;
    if (showList) {
      resultsEl.innerHTML = matches.length
        ? matches.slice(0, 8).map((st) => {
            const c = p.isDark ? st.line.color : st.line.lightColor;
            const vis = visited.has(st.sim.code) ? '✓ ' : '';
            return `<button type="button" class="sd-res-item${selected === st ? ' active' : ''}" data-pick-code="${escHtml(st.sim.code)}"><i style="background:${c}" aria-hidden="true"></i><span class="sd-res-title">${vis}${escHtml(st.sim.title)}</span><span class="sd-mono">${escHtml(st.line.id)}</span></button>`;
          }).join('')
        : '<div class="sd-res-empty">Filtreye uyan deney yok.</div>';
    }

    renderRouteBox(visited);
    if (!selected) { cardEl.innerHTML = ''; return; }
    const { sim, line } = selected;
    const lineList = stations.filter((s) => s.line.id === line.id);
    const prev = lineList[selected.idx - 1];
    const next = lineList[selected.idx + 1];
    const col = p.isDark ? line.color : line.lightColor;
    const isVis = visited.has(sim.code);
    const linkedTransfers = transfers
      .filter((tr) => tr.a === selected || tr.b === selected)
      .map((tr) => ({ target: tr.a === selected ? tr.b : tr.a, label: tr.label }));
    cardEl.innerHTML = `
      <div class="sd-st-head">
        <span class="sd-st-badge" style="background:${col}">${escHtml(line.id)}</span>
        <span class="sd-mono">${escHtml(sim.code)}</span>
        <span class="sd-st-grade">${sim.grade}. sınıf</span>
        ${isVis ? '<span class="sd-badge-visited">İncelendi</span>' : ''}
      </div>
      <h3 class="sd-st-title">${escHtml(sim.title)}</h3>
      <p class="sd-st-desc">${escHtml(sim.outcome || sim.context || sim.theme || '')}</p>
      ${linkedTransfers.length ? `<div class="sd-transfer-list"><span class="sd-label">Aktarma</span>${linkedTransfers.map((lt) => `<button type="button" class="sd-chip" data-pick-code="${escHtml(lt.target.sim.code)}">⇄ ${escHtml(lt.label)}: ${escHtml(lt.target.sim.title)}</button>`).join('')}</div>` : ''}
      <button type="button" class="sd-btn primary is-full" data-launch>Simülasyonu aç</button>
      <div class="sd-actions">
        <button type="button" class="sd-btn ghost${routeStart === selected ? ' active' : ''}" data-route-start>Başlangıç yap</button>
        <button type="button" class="sd-btn ghost${routeEnd === selected ? ' active' : ''}" data-route-end>Hedef yap</button>
      </div>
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

    // Highlight active route corridor (BFS or curated learning path)
    const routeSet = new Set(activeRoute);
    if (activeRoute.length >= 2) {
      ctx.save();
      ctx.strokeStyle = hexAlpha(p.amber, p.isDark ? 0.34 : 0.28);
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      activeRoute.forEach((st, i) => (i === 0 ? ctx.moveTo(st.x, st.y) : ctx.lineTo(st.x, st.y)));
      ctx.stroke();
      ctx.strokeStyle = p.amber;
      ctx.lineWidth = 4.2;
      ctx.setLineDash([10, 6]);
      ctx.lineDashOffset = -t * 36;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Station nodes
    for (const st of stations) {
      const ok = isMatch(st);
      const isSel = selected === st;
      const isHov = hovered === st;
      const isVis = visited.has(st.sim.code);
      const col = p.isDark ? st.line.color : st.line.lightColor;
      const r = isSel ? 9.5 : isHov ? 8.2 : 5.8;

      const rIdx = routeSet.size ? activeRoute.indexOf(st) : -1;
      ctx.globalAlpha = routeSet.size ? (rIdx !== -1 || isSel ? 1 : 0.24) : (ok ? 1 : 0.14);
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
      if (rIdx !== -1 && activeRoute.length <= 16) {
        ctx.fillStyle = p.amber;
        ctx.beginPath();
        ctx.arc(st.x, st.y, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#07090F';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(rIdx + 1), st.x, st.y + 0.5);
      }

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
    const sx = e.clientX - r.left;
    const sy = e.clientY - r.top;
    activePtrs.set(e.pointerId, [sx, sy]);
    if (activePtrs.size === 2) {
      const [[x1, y1], [x2, y2]] = [...activePtrs.values()];
      pinchStartDist = Math.max(10, Math.hypot(x2 - x1, y2 - y1));
      pinchStartZoom = zoom;
      dragging = false;
      moved = true;
    } else {
      dragging = true;
      moved = false;
      dragStart = [sx, sy, panX, panY];
    }
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const sx = e.clientX - r.left;
    const sy = e.clientY - r.top;
    if (activePtrs.has(e.pointerId)) activePtrs.set(e.pointerId, [sx, sy]);
    if (activePtrs.size === 2) {
      const [[x1, y1], [x2, y2]] = [...activePtrs.values()];
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const midX = (x1 + x2) * 0.5;
      const midY = (y1 + y2) * 0.5;
      const next = clamp(pinchStartZoom * (dist / Math.max(10, pinchStartDist)), 0.34, 2.2);
      panX = midX - ((midX - panX) / zoom) * next;
      panY = midY - ((midY - panY) / zoom) * next;
      zoom = next;
      render();
      return;
    }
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
  const endMetroPtr = (e) => {
    activePtrs.delete(e.pointerId);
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
  };
  canvas.addEventListener('pointerup', endMetroPtr);
  canvas.addEventListener('pointercancel', endMetroPtr);
  canvas.addEventListener('dblclick', (e) => {
    const r = canvas.getBoundingClientRect();
    const hit = pickStation(e.clientX - r.left, e.clientY - r.top);
    if (hit) onSelectSim?.(hit.sim);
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
  function jumpToCode(code) {
    const target = stations.find((s) => s.sim.code === code);
    if (!target) return;
    selected = target;
    renderCard();
    centerOn(target);
  }
  gradesEl.addEventListener('click', (e) => {
    const uv = e.target.closest?.('[data-unvisited]');
    if (uv) {
      onlyUnvisited = !onlyUnvisited;
      uv.classList.toggle('active', onlyUnvisited);
      uv.setAttribute('aria-pressed', String(onlyUnvisited));
      const first = stations.find(isMatch);
      if (first && (!selected || !isMatch(selected))) selected = first;
      renderCard();
      fitView();
      return;
    }
    const b = e.target.closest?.('[data-grade]');
    if (!b) return;
    activeGrade = b.dataset.grade;
    gradesEl.querySelectorAll('[data-grade]').forEach((x) => x.classList.toggle('active', x.dataset.grade === activeGrade));
    const first = stations.find(isMatch);
    if (first && (!selected || !isMatch(selected))) selected = first;
    renderCard();
    fitView();
  });
  resultsEl.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-pick-code]');
    if (b) jumpToCode(b.dataset.pickCode);
  });
  searchEl.addEventListener('input', () => {
    query = searchEl.value.trim().toLocaleLowerCase('tr');
    const first = stations.find(isMatch);
    if (first && query) { selected = first; centerOn(first); }
    renderCard();
    render();
  });
  searchEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const first = stations.find(isMatch);
      if (first) { selected = first; renderCard(); centerOn(first); }
    }
  });
  presetRoutesEl.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-route-preset]');
    if (!btn) return;
    const preset = METRO_PRESET_ROUTES.find((r) => r.id === btn.dataset.routePreset);
    if (!preset) return;
    const found = preset.codes.map((c) => stations.find((s) => s.sim.code === c)).filter(Boolean);
    if (!found.length) return;
    activeLine = 'all';
    activeGrade = 'all';
    onlyUnvisited = false;
    query = '';
    searchEl.value = '';
    routeStart = found[0];
    routeEnd = found[found.length - 1];
    activeRoute = found;
    routeTitle = preset.label;
    selected = found[0];
    linesEl.querySelectorAll('[data-line]').forEach((x) => x.classList.toggle('active', x.dataset.line === 'all'));
    gradesEl.querySelectorAll('[data-grade]').forEach((x) => x.classList.toggle('active', x.dataset.grade === 'all'));
    renderCard();
    fitStations(found);
  });
  surpriseBtn.addEventListener('click', () => {
    const visited = getVisitedCodes?.() || new Set();
    const pool = stations.filter((s) => !visited.has(s.sim.code));
    const list = pool.length ? pool : stations;
    if (!list.length) return;
    const target = list[Math.floor(Math.random() * list.length)];
    activeRoute = [];
    routeStart = null;
    routeEnd = null;
    selected = target;
    renderCard();
    centerOn(target);
  });
  routeBoxEl.addEventListener('click', (e) => {
    if (e.target.closest?.('[data-route-clear]')) {
      routeStart = null;
      routeEnd = null;
      activeRoute = [];
      routeTitle = '';
      renderCard();
      fitView();
      return;
    }
    const nxt = e.target.closest?.('[data-route-next]');
    if (nxt) {
      const target = stations.find((s) => s.sim.code === nxt.dataset.routeNext);
      if (target) onSelectSim?.(target.sim);
      return;
    }
    const pick = e.target.closest?.('[data-pick-code]');
    if (pick) jumpToCode(pick.dataset.pickCode);
  });
  cardEl.addEventListener('click', (e) => {
    const pick = e.target.closest?.('[data-pick-code]');
    if (pick) { jumpToCode(pick.dataset.pickCode); return; }
    if (e.target.closest?.('[data-route-start]') && selected) {
      routeStart = selected;
      routeTitle = 'En kısa rota (BFS)';
      activeRoute = routeEnd ? computeBfsRoute(routeStart, routeEnd) : [];
      renderCard();
      if (activeRoute.length > 1) fitStations(activeRoute);
      else render();
      return;
    }
    if (e.target.closest?.('[data-route-end]') && selected) {
      routeEnd = selected;
      routeTitle = 'En kısa rota (BFS)';
      activeRoute = routeStart ? computeBfsRoute(routeStart, routeEnd) : [];
      renderCard();
      if (activeRoute.length > 1) fitStations(activeRoute);
      else render();
      return;
    }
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
    t += dt;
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
    refresh() {
      renderCard();
      render();
    },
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

const SYNTH_BODIES = [
  { id: 'earth', name: 'Dünya', g: 9.81, v0: 18, deg: 56 },
  { id: 'mars', name: 'Mars', g: 3.72, v0: 12, deg: 54 },
  { id: 'moon', name: 'Ay', g: 1.62, v0: 8.5, deg: 52 }
];

export function createRealityOverlayMod({ stageEl, panelEl, isDark: initDark, onProgressChange }) {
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
  let statusMsg = '';
  let demoFreq = 340;
  let beatDelta = 0;
  let sourceSep = 0.24;
  let tankProbe = null;
  let toneCtx = null;
  let toneOscA = null;
  let toneOscB = null;
  let toneGain = null;
  let toneAnalyser = null;
  let toneFftBuf = null;
  let toneTimeBuf = null;
  let toneWave = 'sine';
  let audioView = 'spectrum';
  let toneActive = false;
  let audioCtx = null;
  let analyser = null;
  let micStream = null;
  let fftBuf = null;
  let micTimeBuf = null;
  let micActive = false;

  // Video / photo parabola overlay + least-squares quadratic tracker state
  const videoEl = document.createElement('video');
  videoEl.muted = true;
  videoEl.loop = true;
  videoEl.playsInline = true;
  let photoEl = null;
  let videoUrl = '';
  let camStream = null;
  let videoReady = false;
  let isUploadedVideo = false;
  let videoPaused = false;
  let synthLab = false;
  let synthBodyIdx = 0;
  let synthTime = 0;
  let synthPaused = false;
  let origX = 0.2;
  let origY = 0.72;
  let scaleMult = 1;
  let vSpeed = 18;
  let vAngle = 52;
  let trackMode = false;
  let trackPts = [];
  let fittedPoly = null;
  let dragOrigin = false;

  // Motion sine match state
  const bufLen = 128;
  const samples = new Array(bufLen).fill(0);
  let padVal = 0;
  let padDrag = false;
  let autoDemoMotion = true;
  let motionPaused = false;
  let bestMatch = loadDiscoveryProgress().motionBestMatch;
  let sensorActive = false;
  let sensorHandler = null;
  let targetHz = 0.9;
  let motionShape = 'sine';
  let showVelTrace = false;
  let challengeActive = false;
  let challengeLeft = 0;
  let challengeSum = 0;
  let challengeCount = 0;
  let challengeMsg = '';

  function fitQuadratic(pts) {
    if (pts.length < 3) return null;
    let s0 = pts.length, s1 = 0, s2 = 0, s3 = 0, s4 = 0, y0 = 0, y1 = 0, y2 = 0;
    for (const [x, y] of pts) {
      const x2 = x * x;
      s1 += x; s2 += x2; s3 += x2 * x; s4 += x2 * x2;
      y0 += y; y1 += x * y; y2 += x2 * y;
    }
    const M = [
      [s4, s3, s2, y2],
      [s3, s2, s1, y1],
      [s2, s1, s0, y0]
    ];
    for (let col = 0; col < 3; col++) {
      let piv = col;
      for (let r = col + 1; r < 3; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
      if (Math.abs(M[piv][col]) < 1e-10) return null;
      [M[col], M[piv]] = [M[piv], M[col]];
      const div = M[col][col];
      for (let k = col; k < 4; k++) M[col][k] /= div;
      for (let r = 0; r < 3; r++) {
        if (r === col) continue;
        const f = M[r][col];
        for (let k = col; k < 4; k++) M[r][k] -= f * M[col][k];
      }
    }
    const a = M[0][3], b = M[1][3], c = M[2][3];
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) return null;
    const meanY = y0 / s0;
    let ssRes = 0, ssTot = 0;
    for (const [x, y] of pts) {
      const pred = a * x * x + b * x + c;
      ssRes += (y - pred) ** 2;
      ssTot += (y - meanY) ** 2;
    }
    const r2 = ssTot > 1e-9 ? clamp(1 - ssRes / ssTot, 0, 1) : 1;
    return { a, b, c, r2 };
  }

  function recomputeFit() {
    if (trackPts.length < 3) { fittedPoly = null; return; }
    const ppm = Math.min(w, h) * 0.025 * scaleMult;
    const ox = origX * w;
    const oy = origY * h;
    const meters = trackPts.map(([fx, fy]) => [(fx * w - ox) / ppm, (oy - fy * h) / ppm]);
    const fit = fitQuadratic(meters);
    if (!fit || fit.a >= -0.0005) { fittedPoly = fit; return; }
    const g = 9.81;
    const slope0 = fit.b;
    const thetaRad = Math.atan(slope0);
    const vx2 = -g / (2 * fit.a);
    const vx = Math.sqrt(Math.max(0.01, vx2));
    const v0 = vx / Math.max(0.15, Math.cos(thetaRad));
    const refRad = (vAngle * Math.PI) / 180;
    const estG = -2 * fit.a * Math.pow(vSpeed * Math.cos(refRad), 2);
    fittedPoly = { ...fit, v0, deg: (thetaRad * 180) / Math.PI, estG };
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'sd-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Gerçek dünya sensör çakıştırma sahnesi');
  stageEl.appendChild(canvas);

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'video/*,image/*';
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

  function stopTone() {
    try { toneOscA?.stop?.(); } catch {}
    try { toneOscB?.stop?.(); } catch {}
    try { toneCtx?.close?.(); } catch {}
    toneOscA = null;
    toneOscB = null;
    toneGain = null;
    toneAnalyser = null;
    toneFftBuf = null;
    toneTimeBuf = null;
    toneCtx = null;
    toneActive = false;
  }

  function toggleTone() {
    if (toneActive) { stopTone(); statusMsg = ''; renderControls(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) throw new Error('no audio');
      toneCtx = new AC();
      toneGain = toneCtx.createGain();
      toneGain.gain.value = 0.055;
      toneAnalyser = toneCtx.createAnalyser();
      toneAnalyser.fftSize = 1024;
      toneFftBuf = new Uint8Array(toneAnalyser.frequencyBinCount);
      toneTimeBuf = new Uint8Array(toneAnalyser.fftSize);
      toneGain.connect(toneAnalyser);
      toneAnalyser.connect(toneCtx.destination);
      toneOscA = toneCtx.createOscillator();
      toneOscB = toneCtx.createOscillator();
      toneOscA.type = toneWave;
      toneOscB.type = toneWave;
      toneOscA.frequency.value = demoFreq;
      toneOscB.frequency.value = demoFreq + beatDelta;
      toneOscA.connect(toneGain);
      toneOscB.connect(toneGain);
      toneOscA.start();
      toneOscB.start();
      toneActive = true;
      statusMsg = beatDelta > 0 ? `Çift ton açık · Saniyede ${beatDelta} vuruş duyuluyor.` : `${demoFreq} Hz saf sinüs tonu açık.`;
    } catch {
      stopTone();
      statusMsg = 'Tarayıcı ses çıkışı başlatılamadı.';
    }
    renderControls();
  }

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
    videoEl.pause?.();
    videoEl.srcObject = null;
    videoEl.removeAttribute('src');
    try { videoEl.load?.(); } catch {}
    photoEl = null;
    isUploadedVideo = false;
    videoPaused = false;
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
      statusMsg = 'Mikrofon izni alınamadı; çevrimdışı dalga kaynağı çalışıyor.';
    }
    renderControls();
  }

  async function toggleCam() {
    if (camStream) { stopCam(); statusMsg = ''; renderControls(); return; }
    try {
      stopCam();
      camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      videoEl.srcObject = camStream;
      await videoEl.play?.();
      videoReady = true;
      statusMsg = 'Canlı kamera etkin.';
    } catch {
      camStream = null;
      statusMsg = 'Kamera açılamadı; video/fotoğraf yükleyebilir veya örnek atışı kullanabilirsin.';
    }
    renderControls();
  }

  async function toggleSensor() {
    if (sensorActive) { stopSensor(); statusMsg = ''; renderControls(); return; }
    try {
      if (typeof window.DeviceMotionEvent?.requestPermission === 'function') {
        const res = await window.DeviceMotionEvent.requestPermission();
        if (res !== 'granted') throw new Error('denied');
      }
      autoDemoMotion = false;
      sensorHandler = (ev) => {
        const ay = ev.accelerationIncludingGravity?.y ?? ev.acceleration?.y ?? 0;
        padVal = clamp(ay / 10, -1, 1);
      };
      window.addEventListener('devicemotion', sensorHandler);
      sensorActive = true;
      statusMsg = 'Cihaz ivmeölçeri bağlı.';
    } catch {
      sensorActive = false;
      statusMsg = 'İvmeölçer algılanmadı; "Manuel" modda soldaki dikey çubuğu sürükle.';
    }
    renderControls();
  }

  function exportMotionCsv() {
    const lines = ['ornek,zaman_s,olculen,referans'];
    for (let i = 0; i < bufLen; i++) {
      const dtBack = (bufLen - 1 - i) * 0.018;
      const ideal = sampleMotionWave(motionShape, Math.PI * 2 * targetHz * (t - dtBack));
      lines.push(`${i + 1},${(-dtBack).toFixed(3)},${samples[i].toFixed(4)},${ideal.toFixed(4)}`);
    }
    downloadCsvFile('kesif-hareket-sinus.csv', lines);
  }

  function exportVideoCsv() {
    if (!trackPts.length) return;
    const ppm = Math.min(w, h) * 0.025 * scaleMult;
    const ox = origX * w;
    const oy = origY * h;
    const lines = ['nokta,x_m,y_m'];
    trackPts.forEach(([fx, fy], i) => {
      const xm = (fx * w - ox) / ppm;
      const ym = (oy - fy * h) / ppm;
      lines.push(`${i + 1},${xm.toFixed(3)},${ym.toFixed(3)}`);
    });
    downloadCsvFile('kesif-video-atis.csv', lines);
  }

  function renderControls() {
    subListEl.querySelectorAll('[data-sub]').forEach((b) => b.classList.toggle('active', b.dataset.sub === sub));
    if (sub === 'audio') {
      ctrlEl.innerHTML = `
        <div class="sd-actions">
          <button type="button" class="sd-btn ${toneActive ? 'primary' : 'ghost'}" data-tone>${toneActive ? 'Sesi kapat' : 'Ton çal'}</button>
          <button type="button" class="sd-btn ${micActive ? 'primary' : 'ghost'}" data-mic>${micActive ? 'Mikrofon açık' : 'Mikrofon'}</button>
        </div>
        <div class="sd-seg-row" role="group" aria-label="Dalga biçimi">
          <button type="button" class="sd-seg${toneWave === 'sine' ? ' active' : ''}" data-wave="sine">Sinüs</button>
          <button type="button" class="sd-seg${toneWave === 'triangle' ? ' active' : ''}" data-wave="triangle">Üçgen</button>
          <button type="button" class="sd-seg${toneWave === 'square' ? ' active' : ''}" data-wave="square">Kare</button>
        </div>
        <div class="sd-seg-row" role="group" aria-label="Alt grafik görünümü">
          <button type="button" class="sd-seg${audioView === 'spectrum' ? ' active' : ''}" data-aview="spectrum">FFT Spektrum</button>
          <button type="button" class="sd-seg${audioView === 'scope' ? ' active' : ''}" data-aview="scope">Osiloskop</button>
        </div>
        <div class="sd-chips">
          <button type="button" class="sd-chip" data-note-f="262" data-note-b="0">Do 262</button>
          <button type="button" class="sd-chip" data-note-f="440" data-note-b="0">La 440</button>
          <button type="button" class="sd-chip" data-note-f="659" data-note-b="0">Mi 659</button>
          <button type="button" class="sd-chip" data-note-f="440" data-note-b="4">Vuruş +4</button>
        </div>
        <div class="sd-slider-row">
          <div class="sd-slider-head"><label for="sdFreqR">Kaynak frekansı f₁</label><output class="sd-mono" data-freq-v>${demoFreq} Hz</output></div>
          <input id="sdFreqR" class="sd-range" type="range" min="160" max="760" step="10" value="${demoFreq}" />
        </div>
        <div class="sd-slider-row">
          <div class="sd-slider-head"><label for="sdBeatR">Frekans farkı Δf (vuruş)</label><output class="sd-mono" data-beat-v>${beatDelta} Hz</output></div>
          <input id="sdBeatR" class="sd-range" type="range" min="0" max="12" step="1" value="${beatDelta}" />
        </div>
        <div class="sd-slider-row">
          <div class="sd-slider-head"><label for="sdSepR">Kaynak aralığı</label><output class="sd-mono" data-sep-v>${Math.round(sourceSep * 100)} cm</output></div>
          <input id="sdSepR" class="sd-range" type="range" min="10" max="42" step="1" value="${Math.round(sourceSep * 100)}" />
        </div>
        ${tankProbe ? '<button type="button" class="sd-btn ghost is-full" data-clear-probe>Ölçüm probunu kaldır</button>' : ''}
      `;
      hintEl.textContent = statusMsg || (micActive ? 'Oda sesi gerçek zamanlı girişim alanını sürüyor.' : 'Dalga havuzunda herhangi bir noktaya tıklayıp yol farkını (Δr/λ) ölç veya ton çal.');
      ctrlEl.querySelector('[data-tone]')?.addEventListener('click', toggleTone);
      ctrlEl.querySelector('[data-mic]')?.addEventListener('click', toggleMic);
      ctrlEl.querySelectorAll('[data-wave]').forEach((b) => b.addEventListener('click', () => {
        toneWave = b.dataset.wave;
        if (toneOscA) toneOscA.type = toneWave;
        if (toneOscB) toneOscB.type = toneWave;
        renderControls();
      }));
      ctrlEl.querySelectorAll('[data-aview]').forEach((b) => b.addEventListener('click', () => {
        audioView = b.dataset.aview;
        renderControls();
      }));
      ctrlEl.querySelectorAll('[data-note-f]').forEach((b) => b.addEventListener('click', () => {
        demoFreq = Number(b.dataset.noteF);
        beatDelta = Number(b.dataset.noteB);
        if (toneOscA && toneCtx) toneOscA.frequency.setValueAtTime(demoFreq, toneCtx.currentTime);
        if (toneOscB && toneCtx) toneOscB.frequency.setValueAtTime(demoFreq + beatDelta, toneCtx.currentTime);
        tick = 99;
        renderControls();
      }));
      ctrlEl.querySelector('[data-clear-probe]')?.addEventListener('click', () => { tankProbe = null; renderControls(); tick = 99; render(); });
      ctrlEl.querySelector('#sdFreqR')?.addEventListener('input', (e) => {
        demoFreq = Number(e.target.value);
        ctrlEl.querySelector('[data-freq-v]').textContent = `${demoFreq} Hz`;
        if (toneOscA && toneCtx) toneOscA.frequency.setValueAtTime(demoFreq, toneCtx.currentTime);
        if (toneOscB && toneCtx) toneOscB.frequency.setValueAtTime(demoFreq + beatDelta, toneCtx.currentTime);
        tick = 99;
      });
      ctrlEl.querySelector('#sdBeatR')?.addEventListener('input', (e) => {
        beatDelta = Number(e.target.value);
        ctrlEl.querySelector('[data-beat-v]').textContent = `${beatDelta} Hz`;
        if (toneOscB && toneCtx) toneOscB.frequency.setValueAtTime(demoFreq + beatDelta, toneCtx.currentTime);
        tick = 99;
      });
      ctrlEl.querySelector('#sdSepR')?.addEventListener('input', (e) => {
        sourceSep = Number(e.target.value) / 100;
        ctrlEl.querySelector('[data-sep-v]').textContent = `${e.target.value} cm`;
        tick = 99;
      });
    } else if (sub === 'video') {
      ctrlEl.innerHTML = `
        <div class="sd-actions">
          <button type="button" class="sd-btn ${synthLab ? 'primary' : 'ghost'}" data-synth-lab>${synthLab ? 'Örnek açık' : 'Örnek deney'}</button>
          <button type="button" class="sd-btn ghost" data-upload>Video / foto</button>
          <button type="button" class="sd-btn ${camStream ? 'primary' : 'ghost'}" data-cam>${camStream ? 'Kapat' : 'Kamera'}</button>
          ${(isUploadedVideo || photoEl || synthLab) ? '<button type="button" class="sd-btn ghost" data-clear-media>Kaldır</button>' : ''}
        </div>
        ${synthLab ? `
          <div class="sd-chips">
            ${SYNTH_BODIES.map((bd, i) => `<button type="button" class="sd-chip${synthBodyIdx === i ? ' active' : ''}" data-synth-body="${i}">${escHtml(bd.name)} (${fmtTR(bd.g, 1)})</button>`).join('')}
          </div>
        ` : ''}
        ${(isUploadedVideo || synthLab) ? `
          <div class="sd-actions">
            <button type="button" class="sd-btn ghost" data-vstep="-0.06">−1 kare</button>
            <button type="button" class="sd-btn ghost" data-vplay>${(synthLab ? synthPaused : videoPaused) ? 'Oynat' : 'Duraklat'}</button>
            <button type="button" class="sd-btn ghost" data-vstep="0.06">+1 kare</button>
          </div>
        ` : ''}
        <div class="sd-seg-row" role="group" aria-label="Etkileşim modu">
          <button type="button" class="sd-seg${!trackMode ? ' active' : ''}" data-tmode="origin">Orijin taşı</button>
          <button type="button" class="sd-seg${trackMode ? ' active' : ''}" data-tmode="track">Nokta işaretle (${trackPts.length})</button>
        </div>
        <div class="sd-slider-row">
          <div class="sd-slider-head"><label for="sdVSpd">Atış hızı v₀</label><output class="sd-mono" data-vspd-v>${fmtTR(vSpeed, 1)} m/s</output></div>
          <input id="sdVSpd" class="sd-range" type="range" min="8" max="28" step="0.5" value="${vSpeed}" />
        </div>
        <div class="sd-slider-row">
          <div class="sd-slider-head"><label for="sdVAng">Atış açısı θ</label><output class="sd-mono" data-vang-v>${Math.round(vAngle)}°</output></div>
          <input id="sdVAng" class="sd-range" type="range" min="15" max="78" step="1" value="${vAngle}" />
        </div>
        <div class="sd-slider-row">
          <div class="sd-slider-head"><label for="sdVScale">Ölçek (px/m)</label><output class="sd-mono" data-vscale-v>${fmtTR(scaleMult, 2)}×</output></div>
          <input id="sdVScale" class="sd-range" type="range" min="0.5" max="2.2" step="0.05" value="${scaleMult}" />
        </div>
        ${trackPts.length ? `
          <div class="sd-actions">
            ${fittedPoly?.v0 ? '<button type="button" class="sd-btn primary" data-apply-fit>Eğriyi eşitle</button>' : ''}
            <button type="button" class="sd-btn ghost" data-vcsv>CSV</button>
            <button type="button" class="sd-btn ghost" data-undo-pt>Geri al</button>
            <button type="button" class="sd-btn ghost" data-clear-pts>Temizle</button>
          </div>
        ` : ''}
      `;
      hintEl.textContent = statusMsg || (trackMode ? 'Cisim konumlarına en az 3 kez tıkla; en küçük karelerle parabol ve v₀ otomatik hesaplanır.' : 'Başlangıç artısını sürükle veya "Nokta işaretle" ile gerçek yörüngeden parabol uydur.');
      ctrlEl.querySelector('[data-synth-lab]')?.addEventListener('click', () => {
        stopCam();
        synthLab = !synthLab;
        synthTime = 0;
        synthPaused = false;
        trackMode = synthLab;
        trackPts = [];
        fittedPoly = null;
        statusMsg = synthLab ? 'Çevrimdışı atış kaydı aktif; stroboskopik noktalara tıklayıp parabol uydur.' : '';
        renderControls();
        render();
      });
      ctrlEl.querySelectorAll('[data-synth-body]').forEach((b) => b.addEventListener('click', () => {
        synthBodyIdx = Number(b.dataset.synthBody) || 0;
        synthTime = 0;
        trackPts = [];
        fittedPoly = null;
        renderControls();
        render();
      }));
      ctrlEl.querySelector('[data-upload]')?.addEventListener('click', () => { synthLab = false; fileInput.click?.(); });
      ctrlEl.querySelector('[data-cam]')?.addEventListener('click', () => { synthLab = false; toggleCam(); });
      ctrlEl.querySelector('[data-clear-media]')?.addEventListener('click', () => { stopCam(); synthLab = false; statusMsg = ''; renderControls(); render(); });
      ctrlEl.querySelector('[data-vcsv]')?.addEventListener('click', exportVideoCsv);
      ctrlEl.querySelector('[data-vplay]')?.addEventListener('click', () => {
        if (synthLab) {
          synthPaused = !synthPaused;
        } else if (videoEl.paused) { videoEl.play?.(); videoPaused = false; }
        else { videoEl.pause?.(); videoPaused = true; }
        renderControls();
      });
      ctrlEl.querySelectorAll('[data-vstep]').forEach((b) => b.addEventListener('click', () => {
        if (synthLab) {
          const bd = SYNTH_BODIES[synthBodyIdx];
          const maxT = (2 * bd.v0 * Math.sin((bd.deg * Math.PI) / 180)) / bd.g;
          synthPaused = true;
          synthTime = clamp(synthTime + Number(b.dataset.vstep), 0, maxT);
        } else {
          videoEl.pause?.();
          videoPaused = true;
          const dur = Number.isFinite(videoEl.duration) ? videoEl.duration : 60;
          videoEl.currentTime = clamp((videoEl.currentTime || 0) + Number(b.dataset.vstep), 0, dur);
        }
        renderControls();
        render();
      }));
      ctrlEl.querySelectorAll('[data-tmode]').forEach((b) => b.addEventListener('click', () => {
        trackMode = b.dataset.tmode === 'track';
        statusMsg = '';
        renderControls();
      }));
      ctrlEl.querySelector('[data-apply-fit]')?.addEventListener('click', () => {
        if (!fittedPoly?.v0) return;
        vSpeed = clamp(Math.round(fittedPoly.v0 * 2) / 2, 8, 28);
        vAngle = clamp(Math.round(fittedPoly.deg), 15, 78);
        tick = 99;
        renderControls();
        render();
      });
      ctrlEl.querySelector('[data-undo-pt]')?.addEventListener('click', () => {
        trackPts.pop();
        recomputeFit();
        tick = 99;
        renderControls();
        render();
      });
      ctrlEl.querySelector('[data-clear-pts]')?.addEventListener('click', () => {
        trackPts = [];
        fittedPoly = null;
        tick = 99;
        renderControls();
        render();
      });
      ctrlEl.querySelector('#sdVSpd')?.addEventListener('input', (e) => {
        vSpeed = Number(e.target.value);
        ctrlEl.querySelector('[data-vspd-v]').textContent = `${fmtTR(vSpeed, 1)} m/s`;
        tick = 99;
      });
      ctrlEl.querySelector('#sdVAng')?.addEventListener('input', (e) => {
        vAngle = Number(e.target.value);
        ctrlEl.querySelector('[data-vang-v]').textContent = `${vAngle}°`;
        tick = 99;
      });
      ctrlEl.querySelector('#sdVScale')?.addEventListener('input', (e) => {
        scaleMult = Number(e.target.value);
        ctrlEl.querySelector('[data-vscale-v]').textContent = `${fmtTR(scaleMult, 2)}×`;
        recomputeFit();
        tick = 99;
      });
    } else {
      ctrlEl.innerHTML = `
        <div class="sd-actions">
          <button type="button" class="sd-btn ${sensorActive ? 'primary' : 'ghost'}" data-sensor>${sensorActive ? 'Sensör açık' : 'İvmeölçer'}</button>
          <button type="button" class="sd-btn ${autoDemoMotion ? 'active' : 'ghost'}" data-demo>${autoDemoMotion ? 'Demo dalga' : 'Manuel'}</button>
          <button type="button" class="sd-btn ${challengeActive ? 'primary' : 'ghost'}" data-mchallenge>${challengeActive ? 'Bitir' : '10 sn Tur'}</button>
        </div>
        ${challengeActive || challengeMsg ? `<div class="sd-timer-pill" data-mtimer>${challengeActive ? `Kalan: ${Math.ceil(challengeLeft)} sn · Ortalama: %${challengeCount ? Math.round(challengeSum / challengeCount) : 0}` : escHtml(challengeMsg)}</div>` : ''}
        <div class="sd-seg-row" role="group" aria-label="Hedef dalga biçimi">
          <button type="button" class="sd-seg${motionShape === 'sine' ? ' active' : ''}" data-mshape="sine">Sinüs</button>
          <button type="button" class="sd-seg${motionShape === 'triangle' ? ' active' : ''}" data-mshape="triangle">Üçgen</button>
          <button type="button" class="sd-seg${motionShape === 'double' ? ' active' : ''}" data-mshape="double">Çift</button>
        </div>
        <div class="sd-slider-row">
          <div class="sd-slider-head"><label for="sdHzR">Hedef frekans</label><output class="sd-mono" data-hz-v>${fmtTR(targetHz, 2)} Hz</output></div>
          <input id="sdHzR" class="sd-range" type="range" min="0.4" max="1.6" step="0.05" value="${targetHz}" />
        </div>
        <div class="sd-chips">
          <button type="button" class="sd-chip${Math.abs(targetHz - 0.4) < 0.03 ? ' active' : ''}" data-mhz="0.4">0,4 Hz</button>
          <button type="button" class="sd-chip${Math.abs(targetHz - 0.75) < 0.03 ? ' active' : ''}" data-mhz="0.75">0,75 Hz</button>
          <button type="button" class="sd-chip${Math.abs(targetHz - 1.2) < 0.03 ? ' active' : ''}" data-mhz="1.2">1,2 Hz</button>
          <button type="button" class="sd-chip${showVelTrace ? ' active' : ''}" data-mvel>Hız v(t)</button>
        </div>
        <div class="sd-actions">
          <button type="button" class="sd-btn ghost" data-mpause>${motionPaused ? 'Sürdür' : 'Dondur'}</button>
          <button type="button" class="sd-btn ghost" data-mreset>Sıfırla</button>
          <button type="button" class="sd-btn ghost" data-mcsv>CSV indir</button>
        </div>
      `;
      hintEl.textContent = statusMsg || (autoDemoMotion ? 'Otomatik örnek çalışıyor; soldaki sürgüye dokununca manuel ölçüme geçer.' : 'Soldaki dikey sürgüyü ritmik kaydırarak kesikli sinüs dalgasını yakala.');
      ctrlEl.querySelector('[data-sensor]')?.addEventListener('click', toggleSensor);
      ctrlEl.querySelector('[data-demo]')?.addEventListener('click', () => {
        autoDemoMotion = !autoDemoMotion;
        if (autoDemoMotion && sensorActive) stopSensor();
        statusMsg = '';
        renderControls();
      });
      ctrlEl.querySelector('[data-mpause]')?.addEventListener('click', () => {
        motionPaused = !motionPaused;
        renderControls();
      });
      ctrlEl.querySelector('[data-mreset]')?.addEventListener('click', () => {
        samples.fill(0);
        padVal = 0;
        motionPaused = false;
        tick = 99;
        renderControls();
      });
      ctrlEl.querySelector('[data-mcsv]')?.addEventListener('click', exportMotionCsv);
      ctrlEl.querySelectorAll('[data-mshape]').forEach((b) => b.addEventListener('click', () => {
        motionShape = b.dataset.mshape;
        tick = 99;
        renderControls();
      }));
      ctrlEl.querySelectorAll('[data-mhz]').forEach((b) => b.addEventListener('click', () => {
        targetHz = Number(b.dataset.mhz);
        tick = 99;
        renderControls();
      }));
      ctrlEl.querySelector('[data-mvel]')?.addEventListener('click', () => {
        showVelTrace = !showVelTrace;
        renderControls();
      });
      ctrlEl.querySelector('[data-mchallenge]')?.addEventListener('click', () => {
        if (challengeActive) {
          challengeActive = false;
          challengeMsg = challengeCount ? `Tur durduruldu · Ortalama %${Math.round(challengeSum / challengeCount)}` : '';
        } else {
          autoDemoMotion = false;
          motionPaused = false;
          samples.fill(0);
          challengeActive = true;
          challengeLeft = 10;
          challengeSum = 0;
          challengeCount = 0;
          challengeMsg = '';
        }
        renderControls();
      });
      ctrlEl.querySelector('#sdHzR')?.addEventListener('input', (e) => {
        targetHz = Number(e.target.value);
        ctrlEl.querySelector('[data-hz-v]').textContent = `${fmtTR(targetHz, 2)} Hz`;
        tick = 99;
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
            const omega2 = t * (6.4 + beatDelta * 0.9);
            const v1 = Math.sin(r1 * k - omega) / (1 + r1 * 0.018);
            const v2 = Math.sin(r2 * k - omega2) / (1 + r2 * 0.018);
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

      // Bottom live FFT spectrum or real-time oscilloscope ribbon (works for mic AND offline tone synth)
      const activeAnalyser = micActive ? analyser : (toneActive ? toneAnalyser : null);
      const activeFft = micActive ? fftBuf : (toneActive ? toneFftBuf : null);
      if (toneActive && !micActive && toneAnalyser && toneFftBuf) {
        toneAnalyser.getByteFrequencyData(toneFftBuf);
      }
      const baseY = h - 24;
      if (audioView === 'scope') {
        const scX = 44;
        const scW = Math.max(120, w - 88);
        const scMid = baseY - 32;
        ctx.save();
        ctx.strokeStyle = hexAlpha(p.borderStrong, 0.55);
        ctx.beginPath();
        ctx.moveTo(scX, scMid);
        ctx.lineTo(scX + scW, scMid);
        ctx.stroke();
        let tBuf = null;
        if (activeAnalyser && typeof activeAnalyser.getByteTimeDomainData === 'function') {
          if (micActive) {
            if (!micTimeBuf || micTimeBuf.length !== activeAnalyser.fftSize) micTimeBuf = new Uint8Array(activeAnalyser.fftSize);
            activeAnalyser.getByteTimeDomainData(micTimeBuf);
            tBuf = micTimeBuf;
          } else if (toneTimeBuf) {
            activeAnalyser.getByteTimeDomainData(toneTimeBuf);
            tBuf = toneTimeBuf;
          }
        }
        ctx.strokeStyle = p.cyan;
        ctx.lineWidth = 2;
        ctx.beginPath();
        const ptsN = 120;
        for (let i = 0; i < ptsN; i++) {
          const f = i / (ptsN - 1);
          let val;
          if (tBuf) {
            const idx = Math.floor(f * (tBuf.length - 1));
            val = (tBuf[idx] - 128) / 128 * (micActive ? 1.8 : 4.2);
          } else {
            const cyc = 2.5 + (peakFreq / 440) * 2.5;
            const ph1 = f * Math.PI * 2 * cyc - t * 6.4;
            const ph2 = f * Math.PI * 2 * cyc * ((peakFreq + beatDelta) / peakFreq) - t * 6.4;
            const shapeFn = (ph) => toneWave === 'square' ? Math.sign(Math.sin(ph)) * 0.72 : toneWave === 'triangle' ? (2 / Math.PI) * Math.asin(Math.sin(ph)) : Math.sin(ph);
            val = (shapeFn(ph1) + shapeFn(ph2)) * 0.45;
          }
          const px = scX + f * scW;
          const py = scMid - clamp(val, -1, 1) * 28;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      } else {
        const bars = 40;
        const bw = (w - 88) / bars;
        const peakNorm = clamp((peakFreq - 140) / 680, 0.08, 0.92);
        for (let i = 0; i < bars; i++) {
          const f = i / (bars - 1);
          let mag;
          if (activeFft) {
            mag = activeFft[Math.min(activeFft.length - 1, Math.floor(f * 48))] / 255;
          } else {
            const harm = toneWave === 'square' ? 0.42 : toneWave === 'triangle' ? 0.18 : 0.06;
            mag = Math.exp(-Math.pow((f - peakNorm) * 7.2, 2)) * 0.85 + Math.exp(-Math.pow((f - peakNorm * 1.45) * 11, 2)) * harm * (0.75 + 0.25 * Math.sin(t * 4));
          }
          const bh = 4 + mag * 58;
          ctx.fillStyle = hexAlpha(p.cyan, 0.28 + mag * 0.68);
          drawRoundRect(ctx, 44 + i * bw + 2, baseY - bh, Math.max(2, bw - 5), bh, 2);
          ctx.fill();
        }
      }
      let probeHtml = '';
      if (tankProbe) {
        const px = tankProbe.fx * w;
        const py = tankProbe.fy * h;
        const dx1 = (tankProbe.fx - sx1) * 140;
        const dx2 = (tankProbe.fx - sx2) * 140;
        const dy = (tankProbe.fy - sy) * (fh / fw) * 140;
        const drLambda = (Math.abs(Math.hypot(dx1, dy) - Math.hypot(dx2, dy)) * k) / (Math.PI * 2);
        const frac = Math.abs((drLambda % 1) - 0.5);
        const kindTxt = frac > 0.34 ? 'Yapıcı' : frac < 0.16 ? 'Yıkıcı' : 'Ara';
        ctx.save();
        ctx.strokeStyle = hexAlpha(p.amber, 0.45);
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(sx1 * w, sy * h); ctx.lineTo(px, py);
        ctx.moveTo(sx2 * w, sy * h); ctx.lineTo(px, py);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = p.amber;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.stroke();
        drawCanvasPill(ctx, clamp(px + 12, 20, w - 170), clamp(py - 16, 56, h - 86), `Δr = ${fmtTR(drLambda, 2)} λ · ${kindTxt}`, p.amber, p);
        ctx.restore();
        probeHtml = `
          <div class="sd-metric"><dt>Yol farkı Δr</dt><dd style="color:${p.amber}">${fmtTR(drLambda, 2)} λ</dd></div>
          <div class="sd-metric"><dt>Girişim tipi</dt><dd style="color:${kindTxt === 'Yapıcı' ? p.emerald : kindTxt === 'Yıkıcı' ? p.rose : p.ink}">${kindTxt}</dd></div>
        `;
      }

      drawCanvasPill(ctx, 26, 22, micActive ? 'Canlı mikrofon girişimi' : beatDelta > 0 ? `Çift kaynak · Vuruş ${beatDelta} Hz` : 'Çift kaynaklı akustik girişim', p.cyan, p);

      if (++tick % 6 === 0) {
        const lambdaCm = 34300 / peakFreq;
        const note = freqToNoteInfo(peakFreq);
        metricsEl.innerHTML = `
          <div class="sd-metric"><dt>Tepe frekans</dt><dd style="color:${p.cyan}">${peakFreq} Hz</dd></div>
          <div class="sd-metric"><dt>Nota / sapma</dt><dd>${escHtml(note.text || '—')}</dd></div>
          <div class="sd-metric"><dt>Dalga boyu λ</dt><dd>${fmtTR(lambdaCm, 1)} cm</dd></div>
          ${beatDelta > 0 ? `<div class="sd-metric"><dt>Vuruş f_v</dt><dd style="color:${p.emerald}">${beatDelta} Hz</dd></div>` : ''}
          ${probeHtml}
        `;
      }
    } else if (sub === 'video') {
      drawStageBackdrop(ctx, w, h, p, [[w * 0.48, h * 0.42, 260, p.amber, 0.11]]);
      if (photoEl && photoEl.naturalWidth > 0) {
        const vr = photoEl.naturalWidth / photoEl.naturalHeight;
        const sr = w / h;
        let dw = w, dh = h, dx = 0, dy = 0;
        if (vr > sr) { dh = w / vr; dy = (h - dh) * 0.5; }
        else { dw = h * vr; dx = (w - dw) * 0.5; }
        ctx.drawImage(photoEl, dx, dy, dw, dh);
      } else if (videoReady && videoEl.videoWidth > 0) {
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
      const ppm = Math.min(w, h) * 0.025 * scaleMult;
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

      // Offline synthetic projectile strobe recording when active
      if (synthLab) {
        const bd = SYNTH_BODIES[synthBodyIdx];
        const sRad = (bd.deg * Math.PI) / 180;
        const svx = bd.v0 * Math.cos(sRad);
        const svy = bd.v0 * Math.sin(sRad);
        const sFlight = (2 * svy) / bd.g;
        const dtStrobe = sFlight / 9;
        for (let st = dtStrobe; st <= Math.min(synthTime, sFlight); st += dtStrobe) {
          const sx = ox + svx * st * ppm;
          const sy = oy - (svy * st - 0.5 * bd.g * st * st) * ppm;
          ctx.strokeStyle = hexAlpha(p.rose, 0.52);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(sx, sy, 7.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        const curT = clamp(synthTime, 0, sFlight);
        const bx = ox + svx * curT * ppm;
        const by = oy - (svy * curT - 0.5 * bd.g * curT * curT) * ppm;
        drawSphere(ctx, bx, by, 10.5, p.rose, '#FFFFFF', p.roseDark, p, 0.92);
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

      if (fittedPoly) {
        const fPts = [];
        const xs = trackPts.map(([fx]) => (fx * w - ox) / ppm);
        const minXm = Math.min(0, ...xs);
        const maxXm = Math.max(...xs) + 2;
        for (let i = 0; i <= 64; i++) {
          const xm = minXm + (i / 64) * (maxXm - minXm);
          const ym = fittedPoly.a * xm * xm + fittedPoly.b * xm + fittedPoly.c;
          const sx = ox + xm * ppm;
          const sy = oy - ym * ppm;
          if (sx >= -20 && sx <= w + 20 && sy >= -20 && sy <= h + 20) fPts.push([sx, sy]);
        }
        if (fPts.length > 2) drawTaperedTrail(ctx, fPts, p.emerald, 3, p);
      }
      trackPts.forEach(([fx, fy], idx) => {
        const px = fx * w;
        const py = fy * h;
        drawSphere(ctx, px, py, 6, p.emerald, '#FFFFFF', p.emeraldDark, p, 0.85);
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillStyle = p.ink;
        ctx.textAlign = 'left';
        ctx.fillText(String(idx + 1), px + 8, py - 6);
      });

      drawCanvasPill(ctx, 26, 22, trackMode ? 'Nokta işaretleme · En az 3 nokta seç' : (videoReady || photoEl) ? 'Görüntü üzerine parabol' : 'Örnek atış sahnesi · Orijini sürükle', trackMode ? p.emerald : p.amber, p);
      if (++tick % 6 === 0) {
        const hMax = (vy * vy) / (2 * g);
        const range = vx * tFlight;
        const fitRows = fittedPoly?.v0
          ? `
            <div class="sd-metric"><dt>Uydurulan v₀</dt><dd style="color:${p.emerald}">${fmtTR(fittedPoly.v0, 1)} m/s</dd></div>
            <div class="sd-metric"><dt>Uydurulan θ</dt><dd style="color:${p.emerald}">${fmtTR(fittedPoly.deg, 1)}°</dd></div>
            <div class="sd-metric"><dt>Tahmini g</dt><dd style="color:${p.rose}">${fmtTR(fittedPoly.estG, 2)} m/s²</dd></div>
            <div class="sd-metric"><dt>Uyum R²</dt><dd>${fmtTR(fittedPoly.r2, 3)}</dd></div>
          `
          : '';
        metricsEl.innerHTML = `
          <div class="sd-metric"><dt>Menzil</dt><dd style="color:${p.amber}">${fmtTR(range, 1)} m</dd></div>
          <div class="sd-metric"><dt>Tepe</dt><dd style="color:${p.cyan}">${fmtTR(hMax, 1)} m</dd></div>
          <div class="sd-metric"><dt>Uçuş</dt><dd>${fmtTR(tFlight, 2)} s</dd></div>
          ${fitRows}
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
        const ideal = sampleMotionWave(motionShape, Math.PI * 2 * targetHz * (t - dtBack));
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

      if (showVelTrace) {
        const velPts = [];
        const vScale = Math.max(2.5, Math.PI * 2 * targetHz);
        for (let i = 1; i < bufLen; i++) {
          const f = i / (bufLen - 1);
          const sx = gx + 16 + f * (gw - 32);
          const vel = clamp(((samples[i] - samples[i - 1]) / 0.018) / vScale, -1.1, 1.1);
          velPts.push([sx, midY - vel * amp * 0.82]);
        }
        drawTaperedTrail(ctx, velPts, p.amber, 1.8, p);
      }
      drawTaperedTrail(ctx, measPts, p.emerald, 2.7, p);
      const matchPct = Math.round(clamp((1 - errSum / (bufLen * 1.15)) * 100, 0, 100));
      if (challengeActive && !motionPaused) {
        challengeSum += matchPct;
        challengeCount += 1;
        const mTimerEl = ctrlEl.querySelector('[data-mtimer]');
        if (mTimerEl) mTimerEl.textContent = `Kalan: ${Math.ceil(challengeLeft)} sn · Ortalama: %${Math.round(challengeSum / challengeCount)}`;
      }
      if (!autoDemoMotion && matchPct > bestMatch) {
        bestMatch = matchPct;
        saveDiscoveryProgress({ motionBestMatch: bestMatch });
        onProgressChange?.();
      }
      let crossings = 0;
      for (let i = 1; i < bufLen; i++) {
        if ((samples[i - 1] <= 0 && samples[i] > 0) || (samples[i - 1] >= 0 && samples[i] < 0)) crossings += 1;
      }
      const spanSec = (bufLen - 1) * 0.018;
      const measHz = crossings >= 2 ? crossings / (2 * spanSec) : 0;
      drawCanvasPill(ctx, 26, 22, sensorActive ? 'Canlı ivmeölçer izi' : autoDemoMotion ? 'Otomatik örnek dalga' : 'Manuel sürgü ↔ ideal sinüs', p.emerald, p);

      if (++tick % 5 === 0) {
        metricsEl.innerHTML = `
          <div class="sd-metric"><dt>Sinüs uyumu</dt><dd style="color:${matchPct > 75 ? p.emerald : p.amber}">%${matchPct}</dd></div>
          <div class="sd-metric"><dt>Ölçülen f</dt><dd style="color:${p.cyan}">${fmtTR(measHz, 2)} Hz</dd></div>
          <div class="sd-metric"><dt>Hedef f</dt><dd style="color:${p.cobalt}">${fmtTR(targetHz, 2)} Hz</dd></div>
          <div class="sd-metric"><dt>En iyi (manuel)</dt><dd>%${bestMatch}</dd></div>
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
    if (sub === 'audio') {
      tankProbe = { fx: clamp(x / w, 0.04, 0.96), fy: clamp(y / h, 0.08, 0.84) };
      tick = 99;
      renderControls();
      render();
    } else if (sub === 'video') {
      if (trackMode) {
        trackPts.push([clamp(x / w, 0.02, 0.98), clamp(y / h, 0.02, 0.98)]);
        if (trackPts.length > 20) trackPts.shift();
        recomputeFit();
        tick = 99;
        renderControls();
        render();
      } else {
        dragOrigin = true;
        origX = clamp(x / w, 0.06, 0.85);
        origY = clamp(y / h, 0.2, 0.92);
        recomputeFit();
        canvas.setPointerCapture?.(e.pointerId);
      }
    } else if (sub === 'motion') {
      if (autoDemoMotion) {
        autoDemoMotion = false;
        statusMsg = '';
        renderControls();
      }
      padDrag = true;
      updatePad(e);
      canvas.setPointerCapture?.(e.pointerId);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons > 0 && sub === 'audio' && tankProbe) {
      const r = canvas.getBoundingClientRect();
      tankProbe = { fx: clamp((e.clientX - r.left) / w, 0.04, 0.96), fy: clamp((e.clientY - r.top) / h, 0.08, 0.84) };
      tick = 99;
    } else if (dragOrigin && sub === 'video') {
      const r = canvas.getBoundingClientRect();
      origX = clamp((e.clientX - r.left) / w, 0.06, 0.85);
      origY = clamp((e.clientY - r.top) / h, 0.2, 0.92);
      recomputeFit();
    } else if (padDrag && sub === 'motion') {
      updatePad(e);
    }
  });
  const endPtr = () => { dragOrigin = false; padDrag = false; };
  canvas.addEventListener('pointerup', endPtr);
  canvas.addEventListener('pointercancel', endPtr);

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    stopCam();
    videoUrl = URL.createObjectURL(file);
    if (file.type?.startsWith('image/')) {
      const im = new Image();
      im.onload = () => {
        photoEl = im;
        statusMsg = 'Fotoğraf yüklendi; "Nokta işaretle" ile parabol uydurabilirsin.';
        renderControls();
        render();
      };
      im.src = videoUrl;
    } else {
      videoEl.src = videoUrl;
      videoEl.play?.();
      videoReady = true;
      isUploadedVideo = true;
      videoPaused = false;
      statusMsg = 'Video yüklendi; kare adım düğmeleriyle topu işaretleyebilirsin.';
      renderControls();
    }
  });

  subListEl.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-sub]');
    if (!b) return;
    sub = b.dataset.sub;
    statusMsg = '';
    if (sub !== 'audio' && toneActive) stopTone();
    tick = 99;
    renderControls();
    render();
  });

  function loop(ts) {
    const dt = lastTs ? clamp((ts - lastTs) / 1000, 0, 0.045) : 0.016;
    lastTs = ts;
    if (!(sub === 'motion' && motionPaused)) {
      t += dt;
      if (sub === 'video' && synthLab && !synthPaused) {
        const bd = SYNTH_BODIES[synthBodyIdx];
        const sFlight = (2 * bd.v0 * Math.sin((bd.deg * Math.PI) / 180)) / bd.g;
        synthTime += dt;
        if (synthTime > sFlight + 0.7) synthTime = 0;
      }
      if (sub === 'motion') {
        if (autoDemoMotion && !padDrag && !sensorActive) {
          padVal = sampleMotionWave(motionShape, Math.PI * 2 * targetHz * t - 0.18) * 0.88 + Math.sin(t * 2.7) * 0.06;
        }
        samples.push(padVal);
        if (samples.length > bufLen) samples.shift();
        if (challengeActive) {
          challengeLeft = Math.max(0, challengeLeft - dt);
          if (challengeLeft <= 0) {
            challengeActive = false;
            const avg = challengeCount ? Math.round(challengeSum / challengeCount) : 0;
            if (avg > bestMatch) {
              bestMatch = avg;
              saveDiscoveryProgress({ motionBestMatch: bestMatch });
              onProgressChange?.();
            }
            challengeMsg = `10 sn tur bitti · Ortalama uyum: %${avg}`;
            renderControls();
          }
        }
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
      stopTone();
      stopMic();
      stopCam();
      stopSensor();
    },
    stop() {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
      stopTone();
      stopMic();
      stopCam();
      stopSensor();
    },
    togglePause() {
      if (sub === 'motion') { motionPaused = !motionPaused; renderControls(); }
      else if (sub === 'video' && synthLab) {
        synthPaused = !synthPaused;
        renderControls();
      }
      else if (sub === 'video' && isUploadedVideo) {
        if (videoEl.paused) { videoEl.play?.(); videoPaused = false; }
        else { videoEl.pause?.(); videoPaused = true; }
        renderControls();
      }
    },
    refresh() {
      bestMatch = loadDiscoveryProgress().motionBestMatch;
      tick = 99;
      render();
    },
    resize() {
      resize();
      recomputeFit();
    },
    setTheme(nextDark) {
      p = getStudioPalette(nextDark);
      render();
    },
    destroy() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      stopTone();
      stopMic();
      stopCam();
      stopSensor();
    }
  };
}
