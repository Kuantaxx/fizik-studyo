import { getStudioTheme } from './design_tokens.js';
import { CONST, deg2rad, gravityWavePhaseSpeed, rad2deg, solveSnell } from './math.js';

const MODES = [
  {
    id: 'prism', label: 'Işık Prizması', simCode: 'FİZ.12.3.6',
    paramLabel: 'Geliş açısı', min: 18, max: 62, step: 1, defaultVal: 38, unit: '°',
    description: 'Beyaz ışığın cam prizmada kırılması. Kesikli çizgi giriş yüzeyinin normalidir. Kırmızı, yeşil ve mor ışınlar ayrı ayrı izlenir.'
  },
  {
    id: 'waves', label: 'Dalga Girişimi', simCode: 'FİZ.12.3.2',
    paramLabel: 'Frekans', min: 1.2, max: 3.6, step: 0.1, defaultVal: 2.2, unit: ' Hz',
    description: 'Eş fazlı iki kaynağın dalga tepeleri, yüzey gerilimi ihmal edilerek modellenir. Orta çizgi yapıcı girişimi, noktalı çizgiler sönüm düğümlerini gösterir.'
  },
  {
    id: 'projectile', label: 'Atış Yörüngesi', simCode: 'FİZ.11.1.3-egik',
    paramLabel: 'Atış açısı', min: 15, max: 75, step: 1, defaultVal: 45, unit: '°',
    description: 'Yatay uzaklık ve yükseklik grafiği. Kesikli çizgi yörüngeyi, ok hızın yönünü gösterir. Hava direnci ihmal edilir.'
  }
];

const LAUNCH_SPEED = 18;
const WATER_DEPTH = 0.004;
const SOURCE_GAP = 12; // cm
const TAU = 2 * Math.PI;
const PRISM = [[-0.84, 0.44], [0, 0.44 - Math.sqrt(3) * 0.84], [0.84, 0.44]];
const SPECTRUM = [
  { wavelength: 650, light: '#a9162c', dark: '#ff7d89' },
  { wavelength: 550, light: '#0b6e3d', dark: '#63dd91' },
  { wavelength: 420, light: '#5c27ab', dark: '#c4a0ff' }
];
const numberFormat = [0, 1, 2, 3].map(digits => new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: digits, maximumFractionDigits: digits
}));
const fmt = (value, digits = 0) => numberFormat[digits].format(value);

function projectileState(angle) {
  const dx = LAUNCH_SPEED * Math.cos(deg2rad(angle));
  const dy = LAUNCH_SPEED * Math.sin(deg2rad(angle));
  const flight = 2 * dy / CONST.g;
  return {
    dx, dy, flight, range: dx * flight,
    height: dy ** 2 / (2 * CONST.g),
    position(time) {
      return [dx * time, Math.max(0, dy * time - CONST.g * time ** 2 / 2)];
    }
  };
}

function tracePrism(angle, wavelength) {
  // Approximate crown glass using Cauchy's equation, wavelength in µm.
  const index = 1.5 + 0.0042 / (wavelength / 1000) ** 2;
  const incoming = deg2rad(30 - angle);
  const entry = [(PRISM[0][0] + PRISM[1][0]) / 2, (PRISM[0][1] + PRISM[1][1]) / 2];
  const points = [entry];
  let heading = deg2rad(30) - solveSnell(1, index, angle).radR;
  let lastFace = 0;
  let reflected = false;

  for (let bounce = 0; bounce < 3; bounce++) {
    let hit;
    const dx = Math.cos(heading);
    const dy = Math.sin(heading);
    const [x, y] = points.at(-1);
    for (let face = 0; face < 3; face++) {
      if (face === lastFace) continue;
      const [ax, ay] = PRISM[face];
      const [bx, by] = PRISM[(face + 1) % 3];
      const sx = bx - ax;
      const sy = by - ay;
      const det = dx * sy - dy * sx;
      if (Math.abs(det) < 1e-9) continue;
      const distance = ((ax - x) * sy - (ay - y) * sx) / det;
      const segment = ((ax - x) * dy - (ay - y) * dx) / det;
      if (distance > 1e-6 && segment >= 0 && segment <= 1 && (!hit || distance < hit.distance)) {
        hit = { face, distance, normal: Math.atan2(-sx, sy) };
      }
    }
    if (!hit) break;
    points.push([x + dx * hit.distance, y + dy * hit.distance]);
    const incidence = Math.atan2(Math.sin(heading - hit.normal), Math.cos(heading - hit.normal));
    const refraction = solveSnell(index, 1, rad2deg(Math.abs(incidence)));
    if (!refraction.isTIR) {
      const outgoing = hit.normal + Math.sign(incidence) * refraction.radR;
      const deviation = Math.abs(rad2deg(Math.atan2(Math.sin(outgoing - incoming), Math.cos(outgoing - incoming))));
      return { index, incoming, points, reflected, outgoing, deviation };
    }
    lastFace = hit.face;
    heading = hit.normal + Math.PI - incidence;
    reflected = true;
  }
  return { index, incoming, points, reflected };
}

export function createHomeHeroSim({
  canvas, tabsWrap, sliderEl, paramNameEl, paramValEl, readoutEl, codeEl, openFullBtn, surfaceRoot, onOpenSimCode
} = {}) {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return null;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const tabs = [...(tabsWrap?.querySelectorAll('[data-hero-mode]') ?? [])];
  const panel = canvas.closest('[role="tabpanel"]') || canvas.parentElement;
  const root = document.documentElement;
  const values = new Map(MODES.map(mode => [mode.id, mode.defaultVal]));
  let mode = MODES[0];
  let model;
  let active = false;
  let dragging = false;
  let rafId = 0;
  let startedAt;
  let time = 0;
  let width = 0;
  let height = 0;

  panel.id ||= 'heroPreviewPanel';
  panel.setAttribute('role', 'tabpanel');
  canvas.setAttribute('role', 'img');
  if (readoutEl?.id) canvas.setAttribute('aria-describedby', readoutEl.id);
  if (paramNameEl?.id) sliderEl?.setAttribute('aria-labelledby', paramNameEl.id);
  for (const tab of tabs) {
    tab.id ||= `hero-tab-${tab.dataset.heroMode}`;
    tab.setAttribute('aria-controls', panel.id);
  }

  function updateModel() {
    const value = values.get(mode.id);
    const stepDigits = mode.step < 1 ? 1 : 0;
    const displayed = `${fmt(value, stepDigits)}${mode.unit}`;
    if (paramNameEl) paramNameEl.textContent = mode.paramLabel;
    if (paramValEl) paramValEl.textContent = displayed;
    if (sliderEl) {
      Object.assign(sliderEl, { min: mode.min, max: mode.max, step: mode.step, value });
      sliderEl.style.setProperty('--pct', `${((value - mode.min) / (mode.max - mode.min)) * 100}%`);
      sliderEl.setAttribute('aria-valuetext', mode.unit === '°' ? `${fmt(value)} derece` : `${fmt(value, 1)} hertz`);
    }

    let measurements;
    if (mode.id === 'projectile') {
      model = projectileState(value);
      measurements = [
        ['Menzil', `${fmt(model.range, 1)} m`],
        ['Tepe yüksekliği', `${fmt(model.height, 1)} m`],
        ['Uçuş süresi', `${fmt(model.flight, 2)} s`]
      ];
    } else if (mode.id === 'prism') {
      const rays = SPECTRUM.map(sample => ({ ...sample, ...tracePrism(value, sample.wavelength) }));
      model = { rays };
      const green = rays[1];
      measurements = [
        ['Kırmızı n', fmt(rays[0].index, 3)],
        ['Mor n', fmt(rays[2].index, 3)],
        green.reflected ? ['Yeşil ışın', 'Tam iç yansıma'] : ['Yeşil sapma', `${fmt(green.deviation, 1)}°`]
      ];
    } else {
      const speed = gravityWavePhaseSpeed(value, WATER_DEPTH) * 100;
      model = { frequency: value, speed, wavelength: speed / value };
      measurements = [
        ['Dalga boyu', `${fmt(model.wavelength, 1)} cm`],
        ['Yayılma hızı', `${fmt(model.speed, 1)} cm/s`],
        ['Kaynaklar', 'Eş fazlı']
      ];
    }
    if (readoutEl) {
      readoutEl.replaceChildren(...measurements.map(([label, value]) => {
        const item = document.createElement('span');
        const data = document.createElement('b');
        data.textContent = value;
        item.append(`${label} `, data);
        return item;
      }));
    }
  }

  function renderMode(next) {
    mode = next;
    for (const tab of tabs) {
      const selected = tab.dataset.heroMode === mode.id;
      tab.classList.toggle('active', selected);
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected) panel.setAttribute('aria-labelledby', tab.id);
    }
    canvas.setAttribute('aria-label', mode.description);
    if (codeEl) codeEl.textContent = mode.simCode;
    openFullBtn?.setAttribute('aria-label', `Deneyi aç (${mode.label})`);
    updateModel();
  }

  function stroke(points, color, size = 1, dash = []) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.lineWidth = size;
    ctx.strokeStyle = color;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function dot(x, y, radius, color, outline) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
    if (outline) {
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = outline;
      ctx.stroke();
    }
  }

  function label(message, x, y, color, align = 'left', numeric = false) {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.font = numeric ? '500 12px "JetBrains Mono", monospace' : '600 12px Outfit, sans-serif';
    ctx.fillText(message, x, y);
  }

  function arrow(start, end, color) {
    stroke([start, end], color, 2);
    const angle = Math.atan2(end[1] - start[1], end[0] - start[0]);
    const tip = offset => [end[0] - 7 * Math.cos(angle + offset), end[1] - 7 * Math.sin(angle + offset)];
    stroke([tip(-0.55), end, tip(0.55)], color, 2);
  }

  function drawProjectile(theme) {
    const { dx, dy, range, height: peak, flight, position } = model;
    const plotWidth = width - 70;
    const plotHeight = height - 62;
    const scale = Math.min(plotWidth / 35, plotHeight / 17.5);
    const left = 40 + (plotWidth - 35 * scale) / 2;
    const floor = height - 34;
    const at = ([x, y]) => [left + x * scale, floor - y * scale];
    const top = floor - 17.5 * scale;
    const right = left + 35 * scale;
    const axis = theme.graphAxis;

    for (let x = 0; x <= 35; x += 5) {
      const [px] = at([x, 0]);
      stroke([[px, top], [px, floor]], theme.graphGrid);
      if (x % 10 === 0) label(String(x), px, floor + 14, theme.text, 'center', true);
    }
    for (let y = 0; y <= 15; y += 5) {
      const [, py] = at([0, y]);
      stroke([[left, py], [right, py]], theme.graphGrid);
      if (y) label(String(y), left - 8, py, theme.text, 'right', true);
    }
    arrow([left, floor], [right + 3, floor], axis);
    arrow([left, floor], [left, top], axis);
    label('y (m)', left - 10, 16, theme.text, 'left', true);
    label('x (m)', right + 20, floor + 17, theme.text, 'right', true);
    label(`v₀ = ${LAUNCH_SPEED} m/s`, right + 20, 16, theme.text, 'right');
    const peakPoint = at([range / 2, peak]);
    stroke([peakPoint, at([range / 2, 0])], axis, 1, [2, 4]);
    const trajectory = end => Array.from({ length: 49 }, (_, index) => at(position(end * index / 48)));
    stroke(trajectory(flight), theme.graphPrimary, 1.75, [4, 4]);
    const elapsed = time == null ? flight / 2 : Math.min(time, flight);
    if (elapsed) stroke(trajectory(elapsed), theme.graphPrimary, 2.5);
    dot(...at([0, 0]), 3.5, theme.canvas, theme.graphPrimary);
    dot(...at([range, 0]), 3.5, theme.canvas, theme.graphPrimary);
    dot(...peakPoint, 3.5, theme.canvas, theme.graphPrimary);
    const point = at(position(elapsed));
    if (elapsed < flight) {
      const vector = scale * 0.36;
      arrow(point, [point[0] + dx * vector, point[1] - (dy - CONST.g * elapsed) * vector], theme.graphSecondary);
    }
    dot(...point, 5, theme.graphPrimary, theme.canvas);
    if (peakPoint[1] > 34 && peak > 1.6) {
      label(`${fmt(peak, 1)} m`, peakPoint[0], peakPoint[1] - 11, theme.text, 'center', true);
    }
  }

  function drawPrism(theme) {
    const scale = Math.min((width - 40) / 4.4, (height - 57) / 2.58);
    const cx = width * 0.5;
    const cy = height * 0.51;
    const at = ([x, y]) => [cx + x * scale, cy + y * scale];
    const [red] = model.rays;
    const entry = red.points[0];
    const unit = angle => [Math.cos(angle), Math.sin(angle)];
    const along = (point, angle, length) => {
      const [dx, dy] = unit(angle);
      return [point[0] + dx * length, point[1] + dy * length];
    };
    ctx.save();
    ctx.beginPath();
    ctx.rect(10, 34, width - 20, height - 59);
    ctx.clip();
    const vertices = PRISM.map(at);
    const glass = ctx.createLinearGradient(0, vertices[1][1], 0, vertices[0][1]);
    glass.addColorStop(0, theme.light ? 'rgba(14, 116, 144, 0.14)' : theme.elevated);
    glass.addColorStop(1, theme.light ? 'rgba(56, 189, 248, 0.06)' : theme.surface);
    ctx.beginPath();
    ctx.moveTo(...vertices[0]);
    ctx.lineTo(...vertices[1]);
    ctx.lineTo(...vertices[2]);
    ctx.closePath();
    ctx.fillStyle = glass;
    ctx.fill();
    stroke([...vertices, vertices[0]], theme.graphAxis, 2);

    const deckY = at([0, 0.55])[1];
    stroke([[cx - scale * 2, deckY], [cx + scale * 2, deckY]], theme.graphGrid, 2);
    stroke([[vertices[0][0], deckY - 3], [vertices[2][0], deckY - 3]], theme.graphAxis, 5);
    const source = along(entry, red.incoming, -1.65);
    const normal = deg2rad(30);
    stroke([at(along(entry, normal, -0.98)), at(along(entry, normal, 0.73))], theme.graphAxis, 1.25, [4, 4]);
    const radius = Math.min(28, scale * 0.47);
    ctx.beginPath();
    ctx.arc(...at(entry), radius, normal + Math.PI - deg2rad(values.get(mode.id)), normal + Math.PI);
    ctx.strokeStyle = theme.graphAxis;
    ctx.lineWidth = 1;
    ctx.stroke();
    const [syX, syY] = at(source);
    ctx.save();
    ctx.translate(syX, syY);
    ctx.rotate(red.incoming);
    ctx.fillStyle = theme.text;
    ctx.fillRect(-14, -6, 15, 12);
    ctx.fillStyle = theme.graphSecondary;
    ctx.fillRect(-3, -4, 4, 8);
    ctx.restore();
    arrow(at(source), at(entry), theme.text);
    for (const ray of model.rays) {
      const color = theme.light ? ray.light : ray.dark;
      if (ray.points.length > 1) stroke(ray.points.map(at), color, 1.6);
      if (ray.outgoing != null) {
        const exit = ray.points.at(-1);
        stroke([at(exit), at(along(exit, ray.outgoing, 2.45))], color, 2.2);
      }
    }
    ctx.restore();
    label('60° cam prizma', 12, 16, theme.text);
    const normalAnchor = at(along(entry, normal, -0.92));
    label('Normal', normalAnchor[0] - 2, normalAnchor[1] - 12, theme.text, 'center');
    const legend = model.rays.map(ray => [`${ray.wavelength} nm`, theme.light ? ray.light : ray.dark]);
    const step = Math.min(77, (width - 23) / 3);
    const legendX = width - 13 - step * 3;
    legend.forEach(([text, color], index) => {
      const x = legendX + index * step;
      stroke([[x, height - 13], [x + 10, height - 13]], color, 2);
      label(text, x + 15, height - 13, theme.text);
    });
  }

  function drawWaves(theme) {
    const { wavelength, frequency } = model;
    const left = 15;
    const right = width - 15;
    const top = 32;
    const bottom = height - 30;
    const scale = (right - left) / 44;
    const cx = width / 2;
    const cy = (top + bottom) * 0.5;
    const halfGap = SOURCE_GAP / 2;
    const shift = halfGap * scale;
    const tank = ctx.createLinearGradient(0, top, 0, bottom);
    tank.addColorStop(0, theme.surface);
    tank.addColorStop(1, theme.elevated);
    ctx.fillStyle = tank;
    ctx.fillRect(left, top, right - left, bottom - top);
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, right - left, bottom - top);
    ctx.clip();
    const spacing = wavelength * scale;
    const phase = ((time ?? 0.25 / frequency) * frequency) % 1;
    const far = Math.hypot(right - left, bottom - top);
    [[cx - shift, theme.graphPrimary, []], [cx + shift, theme.graphSecondary, [3, 3]]].forEach(([sx, color, dash]) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.3;
      ctx.globalAlpha = 0.6;
      ctx.setLineDash(dash);
      for (let radius = phase * spacing; radius <= far; radius += spacing) {
        ctx.beginPath();
        ctx.arc(sx, cy, radius, 0, TAU);
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
    stroke([[cx, top], [cx, bottom]], theme.graphPrimary, 2);
    const halfSpan = (bottom - top) / 2;
    // |r₁ − r₂| = (m + ½)λ gives the two branches of each nodal hyperbola.
    for (let order = 0; (order + 0.5) * wavelength < SOURCE_GAP; order++) {
      const a = (order + 0.5) * wavelength / 2;
      const b = Math.sqrt(halfGap ** 2 - a ** 2);
      for (const sign of [-1, 1]) {
        const nodes = Array.from({ length: 45 }, (_, index) => {
          const y = (index - 22) * halfSpan / 22;
          const x = a * Math.hypot(1, y / (b * scale));
          return [cx + sign * x * scale, cy + y];
        });
        stroke(nodes, theme.text, 1.6, [2, 5]);
      }
    }
    ctx.restore();
    ctx.strokeStyle = theme.graphAxis;
    ctx.lineWidth = 1;
    ctx.strokeRect(left, top, right - left, bottom - top);
    for (const [x, symbol, color] of [[cx - shift, 'S₁', theme.graphPrimary], [cx + shift, 'S₂', theme.graphSecondary]]) {
      dot(x, cy, 6, color, theme.surface);
      ctx.fillStyle = theme.surface;
      ctx.fillRect(x - 12, cy + 10, 24, 15);
      label(symbol, x, cy + 17, theme.text, 'center');
    }
    label('Su derinliği 4 mm', left, 16, theme.text);
    stroke([[left, height - 14], [left + 17, height - 14]], theme.graphPrimary, 2);
    label('Merkezî katar', left + 23, height - 14, theme.text);
    if (width >= 270) {
      const legendX = width - 123;
      stroke([[legendX, height - 14], [legendX + 17, height - 14]], theme.text, 1.6, [2, 4]);
      label('Düğüm çizgisi', legendX + 23, height - 14, theme.text);
    }
  }

  function resolveBenchTheme() {
    const base = getStudioTheme();
    const surfaceDark = surfaceRoot
      ? surfaceRoot.dataset.surface === 'dark'
      : !base.light;
    if (!surfaceDark) {
      return {
        ...base,
        light: true,
        canvas: '#FAFBFB',
        surface: '#F3F6F5',
        elevated: '#E2E7E5',
        text: '#111A1C',
        graphAxis: '#3A4B4F',
        graphGrid: 'rgba(8, 83, 79, 0.10)',
        graphPrimary: '#08534F',
        graphSecondary: '#8F6819'
      };
    }
    return {
      ...base,
      light: false,
      canvas: '#0E171C',
      surface: '#142027',
      elevated: '#192730',
      text: '#EEF3F2',
      graphAxis: '#A3B6BC',
      graphGrid: 'rgba(76, 224, 214, 0.10)',
      graphPrimary: '#4CE0D6',
      graphSecondary: '#D8AD55'
    };
  }

  function drawMillimeterGrid(theme) {
    const step = 28;
    ctx.save();
    ctx.strokeStyle = theme.graphGrid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step; x < width; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();
    ctx.restore();
  }

  function draw() {
    if (width < 170 || height < 120) return;
    const theme = resolveBenchTheme();
    ctx.fillStyle = theme.canvas;
    ctx.fillRect(0, 0, width, height);
    if (mode.id === 'prism') {
      drawMillimeterGrid(theme);
      drawPrism(theme);
    } else if (mode.id === 'projectile') {
      drawProjectile(theme);
    } else {
      drawWaves(theme);
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = rect.width;
    height = rect.height;
    const pixelW = Math.max(1, Math.round(width * dpr));
    const pixelH = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== pixelW) canvas.width = pixelW;
    if (canvas.height !== pixelH) canvas.height = pixelH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function stopMotion(staticFrame = true) {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    if (staticFrame) time = null;
  }

  function animate(now) {
    startedAt ??= now;
    const duration = mode.id === 'projectile' ? model.flight : 3;
    time = Math.min((now - startedAt) / 1000, duration);
    draw();
    rafId = time < duration ? requestAnimationFrame(animate) : 0;
  }

  function playOnce() {
    stopMotion();
    startedAt = undefined;
    if (!motion.matches && mode.id !== 'prism') rafId = requestAnimationFrame(animate);
    else draw();
  }

  function choose(id) {
    const next = MODES.find(option => option.id === id);
    if (!next || next === mode) return;
    renderMode(next);
    playOnce();
  }

  tabs.forEach(tab => tab.addEventListener('click', () => choose(tab.dataset.heroMode)));
  tabsWrap?.addEventListener('keydown', event => {
    const current = tabs.indexOf(event.target);
    if (current < 0) return;
    const key = event.key;
    let index;
    if (key === 'Home') index = 0;
    else if (key === 'End') index = tabs.length - 1;
    else if (key === 'ArrowLeft') index = (current - 1 + tabs.length) % tabs.length;
    else if (key === 'ArrowRight') index = (current + 1) % tabs.length;
    else return;
    event.preventDefault();
    tabs[index].focus();
    choose(tabs[index].dataset.heroMode);
  });
  sliderEl?.addEventListener('input', () => {
    stopMotion();
    values.set(mode.id, Number(sliderEl.value));
    updateModel();
    draw();
  });

  // Direct pointer/touch manipulation right on the optical bench canvas
  function applyCanvasPointer(event) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    let raw;
    if (mode.id === 'prism') {
      // Vertical drag on left side tilts incident beam naturally
      raw = mode.min + (1 - ny) * (mode.max - mode.min);
    } else if (mode.id === 'projectile') {
      raw = mode.min + (1 - ny) * (mode.max - mode.min);
    } else {
      raw = mode.min + nx * (mode.max - mode.min);
    }
    const stepped = Math.round(raw / mode.step) * mode.step;
    const clamped = Math.max(mode.min, Math.min(mode.max, Number(stepped.toFixed(2))));
    if (clamped !== values.get(mode.id)) {
      stopMotion();
      values.set(mode.id, clamped);
      updateModel();
      draw();
    }
  }

  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';
  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    canvas.style.cursor = 'grabbing';
    try { canvas.setPointerCapture(event.pointerId); } catch (_) {}
    applyCanvasPointer(event);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    applyCanvasPointer(event);
  });
  const endDrag = (event) => {
    if (!dragging) return;
    dragging = false;
    canvas.style.cursor = 'grab';
    try { canvas.releasePointerCapture(event.pointerId); } catch (_) {}
    if (mode.id !== 'prism') playOnce();
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  openFullBtn?.addEventListener('click', () => onOpenSimCode?.(mode.simCode));
  motion.addEventListener('change', () => {
    if (active) playOnce();
  });

  let inView = true;
  const resizeObserver = new ResizeObserver(resize);
  const themeObserver = new MutationObserver(draw);
  const visibilityObserver = typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver((entries) => {
      const visibleNow = Boolean(entries[0]?.isIntersecting);
      if (visibleNow === inView) return;
      inView = visibleNow;
      if (!active) return;
      if (inView && !document.hidden) playOnce();
      else stopMotion(false);
    }, { threshold: 0.05 })
    : null;
  const onDocVisibility = () => {
    if (!active) return;
    if (document.hidden) stopMotion(false);
    else if (inView) playOnce();
  };

  renderMode(mode);
  document.fonts?.ready.then(() => { if (active) draw(); });

  return {
    start() {
      if (active) return;
      active = true;
      resizeObserver.observe(canvas);
      visibilityObserver?.observe(canvas);
      document.addEventListener('visibilitychange', onDocVisibility);
      themeObserver.observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-a11y-palette', 'data-a11y-contrast'] });
      if (surfaceRoot) {
        themeObserver.observe(surfaceRoot, { attributes: true, attributeFilter: ['data-surface'] });
      }
      resize();
      if (inView && !document.hidden) playOnce();
    },
    redraw() {
      if (active) draw();
    },
    stop() {
      active = false;
      stopMotion();
      resizeObserver.disconnect();
      visibilityObserver?.disconnect();
      document.removeEventListener('visibilitychange', onDocVisibility);
      themeObserver.disconnect();
    }
  };
}
