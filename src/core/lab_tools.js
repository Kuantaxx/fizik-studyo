/**
 * FİZİK STÜDYO — Scientific Lab Tools & Teacher Smartboard Utilities
 * 1. Ordinary Least Squares Linear Regression (y = m*x + b, R^2)
 * 2. Smartboard Freehand Annotation Layer (PointerEvents + HiDPI + Undo)
 * 3. Web Audio API Physics Sonifier (Zero-Asset Offline Harmonic Synth)
 * 4. URL State Sharing Encoder / Decoder
 */

function finitePoints(points) {
  return Array.isArray(points) ? points.filter(p => Number.isFinite(p?.x) && Number.isFinite(p?.y)) : [];
}

function normalizedAxis(values) {
  const origin = values[0];
  const scale = values.reduce((largest, value) => Math.max(largest, Math.abs(value - origin)), 0);
  return scale ? { origin, scale, normalize: value => (value - origin) / scale } : null;
}

function fitQuality(points, predict) {
  const axis = normalizedAxis(points.map(p => p.y));
  if (!axis) return null;
  const mean = points.reduce((sum, p) => sum + axis.normalize(p.y), 0) / points.length;
  let total = 0;
  let residual = 0;
  for (const { x, y } of points) {
    total += (axis.normalize(y) - mean) ** 2;
    residual += ((y - predict(x)) / axis.scale) ** 2;
  }
  return Number.isFinite(residual) ? 1 - residual / total : null;
}

/** Ordinary least squares with a centered, scaled horizontal axis. */
export function computeLinearRegression(pts) {
  const valid = finitePoints(pts);
  const n = valid.length;
  if (n < 2) return null;
  const axis = normalizedAxis(valid.map(p => p.x));
  if (!axis) return null;
  const xMean = valid.reduce((sum, p) => sum + axis.normalize(p.x), 0) / n;
  const yMean = valid.reduce((sum, p) => sum + p.y, 0) / n;
  let xx = 0;
  let xy = 0;
  for (const {x, y} of valid) {
    const dx = axis.normalize(x) - xMean;
    xx += dx * dx;
    xy += dx * (y - yMean);
  }
  const slope = xy / xx;
  const predict = x => yMean + slope * (axis.normalize(x) - xMean);
  const r2 = fitQuality(valid, predict);
  if (r2 === null) return null;
  const m = slope / axis.scale;
  const b = predict(0);
  const patternName = m > 0 ? 'Doğrusal Artış' : (m < 0 ? 'Doğrusal Azalış' : 'Yatay Doğru');
  return {
    mode: 'linear', m, b, r2, n, predict, patternName, label: patternName,
    hint: 'Ölçüm noktalarına en küçük kareler yöntemiyle uydurulan doğru.'
  };
}

/** Fit a polynomial of degree two on a scaled axis. */
export function computeQuadraticRegression(pts) {
  const valid = finitePoints(pts);
  const n = valid.length;
  if (n < 3) return null;
  const axis = normalizedAxis(valid.map(p => p.x));
  if (!axis) return null;

  let s1 = 0, s2 = 0, s3 = 0, s4 = 0, sy = 0, sxy = 0, sx2y = 0;
  for (const p of valid) {
    const x = axis.normalize(p.x);
    const x2 = x * x;
    s1 += x;
    s2 += x2;
    s3 += x2 * x;
    s4 += x2 * x2;
    sy += p.y;
    sxy += x * p.y;
    sx2y += x2 * p.y;
  }

  const A = [
    [n, s1, s2, sy],
    [s1, s2, s3, sxy],
    [s2, s3, s4, sx2y]
  ];
  for (let i = 0; i < 3; i++) {
    let pivot = i;
    for (let r = i + 1; r < 3; r++) {
      if (Math.abs(A[r][i]) > Math.abs(A[pivot][i])) pivot = r;
    }
    if (Math.abs(A[pivot][i]) < 1e-12) return null;
    if (pivot !== i) [A[i], A[pivot]] = [A[pivot], A[i]];
    const div = A[i][i];
    for (let j = i; j < 4; j++) A[i][j] /= div;
    for (let r = 0; r < 3; r++) {
      if (r === i) continue;
      const f = A[r][i];
      for (let j = i; j < 4; j++) A[r][j] -= f * A[i][j];
    }
  }
  const [offset, slope, square] = A.map(row => row[3]);
  const predict = x => {
    const u = axis.normalize(x);
    return (square * u + slope) * u + offset;
  };
  const r2 = fitQuality(valid, predict);
  if (r2 === null) return null;
  return {
    mode: 'quadratic', r2, n, predict,
    a: square / axis.scale ** 2,
    b: slope / axis.scale - 2 * square * axis.origin / axis.scale ** 2,
    c: predict(0),
    patternName: 'Karesel İlişki',
    hint: 'Ölçüm noktalarına uydurulan ikinci derece eğri.',
    label: 'Karesel İlişki'
  };
}

export function computeExponentialRegression(pts) {
  const valid = finitePoints(pts);
  if (valid.length < 2 || valid.some(p => p.y <= 0)) return null;
  const lin = computeLinearRegression(valid.map(p => ({ x: p.x, y: Math.log(p.y) })));
  if (!lin) return null;
  const predict = x => Math.exp(lin.predict(x));
  const r2 = fitQuality(valid, predict);
  if (r2 === null) return null;
  const patternName = lin.m >= 0 ? 'Üstel Büyüme' : 'Üstel Azalma';
  return {
    mode: 'exponential', a: Math.exp(lin.b), b: lin.m, r2, n: valid.length, predict,
    patternName, label: patternName, hint: 'Pozitif ölçümlerin logaritmasına uydurulan model.'
  };
}

export function computeInverseRegression(pts) {
  const valid = finitePoints(pts);
  if (valid.length < 2 || valid.some(p => p.x === 0)) return null;
  const lin = computeLinearRegression(valid.map(p => ({ x: 1 / p.x, y: p.y })));
  if (!lin) return null;
  const predict = x => x === 0 ? NaN : lin.predict(1 / x);
  const r2 = fitQuality(valid, predict);
  if (r2 === null) return null;
  return {
    mode: 'inverse', a: lin.m, b: lin.b, r2, n: valid.length, predict,
    patternName: 'Ters Değişken İlişkisi',
    hint: 'Ölçümlere ters değişken (1/x) ve sabit terimle uydurulan model.',
    label: 'Ters Değişken İlişkisi'
  };
}

export function discoverBestModel(pts) {
  const valid = finitePoints(pts);
  const linear = computeLinearRegression(valid);
  if (new Set(valid.map(p => p.x)).size < 3) return linear;
  const candidates = [
    linear,
    computeInverseRegression(valid),
    computeExponentialRegression(valid),
    computeQuadraticRegression(valid)
  ].filter(Boolean);
  const score = model => model.r2 - (model.mode === 'quadratic' ? 0.008 : 0);
  candidates.sort((a, b) => score(b) - score(a));
  return candidates[0] ?? null;
}

export function computeCurveFit(pts, mode = 'auto') {
  if (mode === 'auto') return discoverBestModel(pts);
  if (mode === 'inverse') return computeInverseRegression(pts);
  if (mode === 'quadratic') return computeQuadraticRegression(pts);
  if (mode === 'exponential') return computeExponentialRegression(pts);
  return computeLinearRegression(pts);
}

/**
 * Smartboard Freehand Drawing Overlay (Mouse, Touch & Stylus)
 */
export class AnnotationLayer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.active = false;
    this.color = '#10b981';
    this.lineWidth = 3.0;
    this.tool = 'pen'; // 'pen' | 'arrow' | 'line'
    this.strokes = [];
    this.currentStroke = null;
    this.width = 1;
    this.height = 1;
    this.dpr = 1;
    this._bind();
  }

  _bind() {
    this._cachedRect = null;
    const getLocalPos = (e) => {
      const rect = this._cachedRect || this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      e.preventDefault();
      this.canvas.setPointerCapture(e.pointerId);
      this._cachedRect = this.canvas.getBoundingClientRect();
      const pt = getLocalPos(e);
      this.currentStroke = {
        tool: this.tool || 'pen',
        color: this.color,
        width: this.lineWidth,
        pts: [pt]
      };
      this.strokes.push(this.currentStroke);
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = this.currentStroke.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, this.currentStroke.width * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.active || !this.currentStroke) return;
      e.preventDefault();
      const pt = getLocalPos(e);
      const pts = this.currentStroke.pts;
      if (this.currentStroke.tool === 'arrow' || this.currentStroke.tool === 'line') {
        if (pts.length === 1) pts.push(pt);
        else pts[1] = pt;
        this.redraw();
        return;
      }
      const n = pts.length;
      const prev = pts[n - 1];
      if (Math.hypot(pt.x - prev.x, pt.y - prev.y) < 1.2) return;
      pts.push(pt);
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.strokeStyle = this.currentStroke.color;
      ctx.lineWidth = this.currentStroke.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      if (n === 1) {
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo((prev.x + pt.x) * 0.5, (prev.y + pt.y) * 0.5);
      } else {
        const prev2 = pts[n - 2];
        const m0x = (prev2.x + prev.x) * 0.5;
        const m0y = (prev2.y + prev.y) * 0.5;
        const m1x = (prev.x + pt.x) * 0.5;
        const m1y = (prev.y + pt.y) * 0.5;
        ctx.moveTo(m0x, m0y);
        ctx.quadraticCurveTo(prev.x, prev.y, m1x, m1y);
      }
      ctx.stroke();
      ctx.restore();
    });

    const endStroke = () => {
      if (this.currentStroke && this.currentStroke.pts.length > 1) {
        this.redraw();
      }
      this.currentStroke = null;
    };
    this.canvas.addEventListener('pointerup', endStroke);
    this.canvas.addEventListener('pointercancel', endStroke);
  }

  setActive(on) {
    this.active = !!on;
    this.canvas.classList.toggle('drawing-active', this.active);
  }

  resize(w, h) {
    this._cachedRect = null;
    this.width = Math.max(1, w);
    this.height = Math.max(1, h);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.redraw();
  }

  undo() {
    if (this.strokes.length > 0) {
      this.strokes.pop();
      this.redraw();
    }
  }

  clear() {
    this.strokes = [];
    this.currentStroke = null;
    this.redraw();
  }

  redraw() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    for (const s of this.strokes) {
      if (!s.pts.length) continue;
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.fillStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (s.pts.length === 1) {
        ctx.beginPath();
        ctx.arc(s.pts[0].x, s.pts[0].y, s.width * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.tool === 'arrow' || s.tool === 'line') {
        const p0 = s.pts[0];
        const p1 = s.pts[s.pts.length - 1];
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const len = Math.hypot(dx, dy);
        if (s.tool === 'arrow' && len > 8) {
          const headLen = Math.min(len * 0.4, Math.max(13, s.width * 4.2));
          const ang = Math.atan2(dy, dx);
          const shaftEndX = p1.x - Math.cos(ang) * headLen * 0.72;
          const shaftEndY = p1.y - Math.sin(ang) * headLen * 0.72;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(shaftEndX, shaftEndY);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p1.x - headLen * Math.cos(ang - 0.42), p1.y - headLen * Math.sin(ang - 0.42));
          ctx.lineTo(p1.x - headLen * Math.cos(ang + 0.42), p1.y - headLen * Math.sin(ang + 0.42));
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.moveTo(s.pts[0].x, s.pts[0].y);
        for (let i = 1; i < s.pts.length - 1; i++) {
          const midX = (s.pts[i].x + s.pts[i + 1].x) * 0.5;
          const midY = (s.pts[i].y + s.pts[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(s.pts[i].x, s.pts[i].y, midX, midY);
        }
        const last = s.pts[s.pts.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

/**
 * Web Audio API Offline Physics Sonifier
 * Maps frequency / wave / speed / oscillation into a soft, comfortable harmonic tone.
 */
export class PhysicsAudioEngine {
  constructor() {
    this.enabled = false;
    this.ctx = null;
    this.osc = null;
    this.gain = null;
  }

  _ensure() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    this.ctx = new AudioCtx();
    this.osc = this.ctx.createOscillator();
    this.gain = this.ctx.createGain();
    this.osc.type = 'sine';
    this.osc.frequency.value = 261.63;
    this.gain.gain.value = 0;
    this.osc.connect(this.gain);
    this.gain.connect(this.ctx.destination);
    this.osc.start();
    return true;
  }

  setEnabled(on) {
    this.enabled = !!on;
    if (this.enabled) {
      if (this._ensure() && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } else if (this.gain && this.ctx) {
      this.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    }
  }

  update(sim, state, m, playing) {
    if (!this.enabled) return;
    if (playing && !this.ctx) this._ensure();
    if (!this.ctx || !this.osc || !this.gain) return;
    if (playing && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    if (!playing) {
      this.gain.gain.setTargetAtTime(0, now, 0.04);
      return;
    }

    // Derive a physically meaningful pitch from simulation state or primary plot value
    let hz = 240;
    if (state) {
      const fCandidate = state.freq ?? state.f ?? state.f0 ?? state.omega ?? state.v0 ?? state.voltage;
      if (Number.isFinite(fCandidate)) {
        const norm = Math.abs(fCandidate);
        if (norm > 100 && norm < 1200) hz = norm;
        else hz = 160 + (norm % 50) * 11;
      } else if (m && m.plot && m.plot.point && Number.isFinite(m.plot.point.y)) {
        const span = Math.max(1e-6, (m.plot.yMax ?? 10) - (m.plot.yMin ?? 0));
        const frac = Math.max(0, Math.min(1, (m.plot.point.y - (m.plot.yMin ?? 0)) / span));
        hz = 180 + frac * 440;
      }
    }
    hz = Math.max(110, Math.min(820, hz));
    this.osc.frequency.setTargetAtTime(hz, now, 0.05);
    this.gain.gain.setTargetAtTime(0.045, now, 0.06);
  }
}

/**
 * Encode active simulation, parameter values, and classroom mission flags into a shareable URL
 */
export function encodeSimURL(sim, state, opts = {}) {
  const { includeParams = true, poe = false, viewMode } = opts;
  const url = new URL(typeof document !== 'undefined' && document.baseURI || window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('sim', sim.code);
  if (includeParams) {
    for (const c of (sim.controls || [])) {
      if (state[c.id] !== undefined && state[c.id] !== c.default) {
        url.searchParams.set(c.id, String(state[c.id]));
      }
    }
  }
  if (sim.screens?.some(({ id }) => id === state.activeScreen)) {
    url.searchParams.set('screen', state.activeScreen);
  }
  if (['2d', '3d', 'split'].includes(viewMode)) url.searchParams.set('view', viewMode);
  if (poe) url.searchParams.set('poe', '1');
  return url.toString();
}

/**
 * Read simulation code, parameter overrides, and classroom mission flags from current URL
 */
export function decodeSimURL() {
  const query = new URLSearchParams(window.location.search);
  const hash = window.location.hash.replace(/^#\/?/, '');
  const hashParams = new URLSearchParams(hash.slice(hash.indexOf('?') + 1));
  const params = query.get('sim') ? query : hashParams;
  const code = params.get('sim');
  if (!code) return null;
  const overrides = {};
  const view = params.get('view');
  const viewMode = ['2d', '3d', 'split'].includes(view) ? view : null;
  let poe = false;
  for (const [k, v] of params.entries()) {
    if (k === 'sim' || k === 'view') continue;
    if (k === '__proto__' || k === 'prototype' || k === 'constructor') continue;
    if (k === 'poe') { poe = v === '1' || v === 'true'; continue; }
    overrides[k] = v;
  }
  return { code, overrides, poe, viewMode };
}
