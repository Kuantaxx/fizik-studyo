/**
 * TYMM Fizik Laboratuvarı v2 — High-DPI Laboratory Oscilloscope & Graph Plotter
 */
import { fmt, clamp } from './math.js';
import { drawRichText, measureRichText, formatMathHTML } from './canvas2d.js';
import { getStudioTheme } from './design_tokens.js';

function graphInk(color, background, dark) {
  const channels = value => {
    if (typeof value !== 'string') return null;
    if (/^#[0-9a-f]{6}$/i.test(value)) {
      return [1, 3, 5].map(offset => parseInt(value.slice(offset, offset + 2), 16));
    }
    const rgb = value.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/i);
    return rgb?.slice(1).map(Number);
  };
  const luminance = values => values.reduce((total, channel, index) => {
    const srgb = channel / 255;
    const linear = srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    return total + linear * [0.2126, 0.7152, 0.0722][index];
  }, 0);

  const rgb = channels(color);
  if (!rgb) return color;
  const ground = luminance(channels(background) || (dark ? [20, 20, 20] : [255, 255, 255]));
  const contrast = pixels => {
    const ink = luminance(pixels);
    return (Math.max(ink, ground) + 0.05) / (Math.min(ink, ground) + 0.05);
  };
  if (contrast(rgb) >= 3) return color;
  const target = dark ? 255 : 0;
  for (let amount = 0.1; amount <= 1; amount += 0.1) {
    const mixed = rgb.map(channel => Math.round(channel + (target - channel) * amount));
    if (contrast(mixed) >= 3) return `rgb(${mixed.join(', ')})`;
  }
  return dark ? '#ffffff' : '#000000';
}

function computeNiceTicks(min, max, targetCount) {
  const span = max - min || 1;
  const rawStep = span / Math.max(2, targetCount);
  const pow10 = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / pow10;
  let step = pow10;
  if (norm > 7.5) step = 10 * pow10;
  else if (norm > 3.5) step = 5 * pow10;
  else if (norm > 1.5) step = 2 * pow10;

  const start = Math.ceil(min / step - 1e-9) * step;
  const ticks = [];
  for (let v = start; v <= max + step * 1e-9; v += step) {
    ticks.push(Math.abs(v) < step * 1e-8 ? 0 : v);
  }
  if (ticks.length < 2) {
    return { ticks: [min, (min + max) * 0.5, max], step: span * 0.5 };
  }
  return { ticks, step };
}

const coordinateFormat = new Intl.NumberFormat('tr-TR', { maximumSignificantDigits: 6 });
const coordinateText = (value) => Number.isFinite(value) ? coordinateFormat.format(value) : '—';
const graphInspectors = new WeakMap();

function updateGraphInspector(canvas, spec, recordedPoints, options) {
  if (!options.interactive) return null;
  let inspector = graphInspectors.get(canvas);
  if (!inspector) {
    const frame = canvas.closest('.graph-frame');
    const details = frame?.nextElementSibling;
    if (!details?.matches('.graph-values')) return null;
    inspector = {
      details,
      readout: details.querySelector('dl'),
      range: details.querySelector('input'),
      label: details.querySelector('label'),
      position: details.querySelector('.graph-sample-position'),
      legend: details.querySelector('ul')
    };
    graphInspectors.set(canvas, inspector);
  }
  const { details, readout, range, label, position, legend } = inspector;
  if (!readout || !range || !label || !position || !legend) return null;
  const key = `${options.identity}|${spec.title}|${Boolean(spec.series)}`;
  if (inspector.key !== key) {
    range.value = '0';
    inspector.key = key;
  }
  if (!details.open) return null;

  const isTime = Array.isArray(spec.series);
  const history = (isTime ? spec.series : recordedPoints).filter(point =>
    Number.isFinite(point.y) && (isTime ? Number.isFinite(point.t) && point.t >= spec.xMin : Number.isFinite(point.x)));
  if (range.parentElement) range.parentElement.hidden = history.length === 0;
  range.max = String(history.length);
  label.textContent = isTime ? 'Zaman örneği' : 'Kaydedilen ölçüm';
  const index = Number(range.value);
  const sample = index ? history[index - 1] : null;
  const point = sample ? { x: isTime ? sample.t : sample.x, y: sample.y } : spec.point;
  const valueLabel = index ? `${index} / ${history.length}` : 'Canlı değer';
  if (position.textContent !== valueLabel) position.textContent = valueLabel;
  range.setAttribute('aria-valuetext', index ? `${valueLabel} · ${spec.xLabel || 'x'} ${coordinateText(point?.x)}, ${spec.yLabel || 'y'} ${coordinateText(point?.y)}` : valueLabel);
  const fields = [[spec.xLabel || 'x', coordinateText(point?.x)], [spec.yLabel || 'y', coordinateText(point?.y)]];
  if (!index && spec.secondaryPoint) fields.push([spec.secondaryLabel || 'Karşılaştırma', coordinateText(spec.secondaryPoint.y)]);
  if (!point && spec.status) fields.push(['Durum', spec.status]);
  const valuesKey = JSON.stringify(fields);
  if (valuesKey !== inspector.valuesKey) {
    readout.replaceChildren(...fields.map(([name, value]) => {
      const group = document.createElement('div');
      const term = document.createElement('dt');
      const description = document.createElement('dd');
      term.innerHTML = formatMathHTML(name);
      description.innerHTML = formatMathHTML(value);
      group.append(term, description);
      return group;
    }));
    inspector.valuesKey = valuesKey;
  }
  const series = [
    ...(typeof spec.curveFn === 'function' || isTime ? [[spec.primaryLabel || (isTime ? 'Zaman örnekleri' : 'Model eğrisi'), 'line']] : []),
    ...(typeof spec.secondaryFn === 'function' ? [[spec.secondaryLabel || 'Karşılaştırma', 'dash']] : []),
    ...(!isTime && history.length ? [['Kaydedilen ölçümler', 'point']] : []),
    ...(options.fit && recordedPoints.length ? [['Veriye uydurulan eğri', 'fit']] : []),
    ...(options.ghost ? [['Önceki', 'ghost']] : [])
  ];
  const seriesKey = JSON.stringify(series);
  if (seriesKey !== inspector.seriesKey) {
    legend.replaceChildren(...series.map(([name, kind]) => {
      const item = document.createElement('li');
      item.dataset.mark = kind;
      item.innerHTML = formatMathHTML(name);
      return item;
    }));
    legend.hidden = series.length === 0;
    inspector.seriesKey = seriesKey;
  }
  return sample ? point : null;
}

export function drawOscilloscope(canvas, spec, theme = 'daylight', recordedPoints = [], opts = {}) {
  if (!canvas || !spec) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = opts.dpr ?? Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.floor(opts.width || canvas.clientWidth);
  const h = Math.floor(opts.height || canvas.clientHeight);
  if (w < 110 || h < 92) return;

  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  const colors = getStudioTheme(theme);
  const cBg = colors.surface;
  const darkScope = !colors.light;
  const projector = theme === 'projector';
  const cGrid = colors.graphGrid;
  const cAxis = colors.graphAxis;
  const cText = colors.muted;
  const cTitle = colors.text;
  const cCurve = graphInk((!projector && spec.color) || colors.graphPrimary, cBg, darkScope);
  const cSecondary = graphInk((!projector && spec.secondaryColor) || colors.graphSecondary, cBg, darkScope);
  const hasComparison = typeof spec.secondaryFn === 'function';
  const seriesLabels = hasComparison ? [spec.primaryLabel || 'Ana eğri', spec.secondaryLabel || 'Karşılaştırma'] : [];
  const presentation = Boolean(opts.presentation);
  const compact = w < 260 || h < 145;
  const tickSize = presentation ? 16 : compact ? 10 : 11;
  const axisSize = presentation ? 16 : compact ? 11 : 12;
  const titleSize = presentation ? 18 : compact ? 12 : 14;
  const showSeriesKey = hasComparison && h >= (presentation ? 175 : 140);
  const accessibleName = [spec.title, spec.xLabel, spec.yLabel, ...seriesLabels, spec.status].filter(Boolean).join(', ');
  if (canvas.getAttribute('aria-label') !== accessibleName) canvas.setAttribute('aria-label', accessibleName);
  const inspectedPoint = updateGraphInspector(canvas, spec, recordedPoints, opts);

  ctx.save();
  try {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = cBg;
  ctx.fillRect(0, 0, w, h);

  const padL = Math.min(Math.floor(w * .37), presentation ? (spec.yLabel ? 91 : 68) : (spec.yLabel ? 61 : 44));
  const padR = presentation ? 20 : 14;
  const padT = presentation ? (showSeriesKey ? 61 : 35) : (showSeriesKey ? 47 : 28);
  const padB = presentation && h >= 145 ? 48 : 34;
  const pw = w - padL - padR;
  const ph = h - padT - padB;
  if (opts.finish && !projector && pw > 0 && ph > 0) {
    const glass = ctx.createLinearGradient(0, padT, 0, padT + ph);
    glass.addColorStop(0, darkScope ? opts.finish.darkWall : opts.finish.lightWall);
    glass.addColorStop(1, cBg);
    ctx.save();
    ctx.globalAlpha = darkScope ? 0.45 : 0.56;
    ctx.fillStyle = glass;
    ctx.fillRect(padL, padT, pw, ph);
    ctx.restore();
  }


  const modelXMin = spec.xMin ?? 0;
  const modelXMax = spec.xMax ?? 10;
  let xMin = modelXMin;
  let xMax = modelXMax;
  let yMin = spec.yMin ?? 0;
  let yMax = spec.yMax ?? 10;
  for (const pt of [...recordedPoints, spec.point, spec.secondaryPoint]) {
    if (!Number.isFinite(pt?.x) || !Number.isFinite(pt?.y)) continue;
    xMin = Math.min(xMin, pt.x);
    xMax = Math.max(xMax, pt.x);
    yMin = Math.min(yMin, pt.y);
    yMax = Math.max(yMax, pt.y);
  }
  const xSpan = xMax - xMin || 1;
  const ySpan = yMax - yMin || 1;

  const mapX = (x) => padL + ((x - xMin) / xSpan) * pw;
  const mapY = (y) => padT + ph - ((y - yMin) / ySpan) * ph;

  const drawFittedLabel = (label, x, y, size, maxWidth, align = 'center') => {
    ctx.save();
    ctx.font = `600 ${size}px "Outfit", system-ui, sans-serif`;
    const width = measureRichText(ctx, label, size, '600').width;
    const fit = Math.min(1, maxWidth / Math.max(1, width));
    ctx.translate(x, y);
    ctx.scale(fit, 1);
    drawRichText(ctx, label, 0, 0, size, '600', align);
    ctx.restore();
  };
  const formatTick = (value, step, maxAbs) => {
    if (Math.abs(value) < Math.abs(step) * 1e-8) return '0';
    if (maxAbs >= 1e5 || Math.abs(step) < 0.001) {
      const digits = Math.min(5, Math.max(1, Math.ceil(Math.log10(maxAbs / step))));
      return value.toExponential(digits);
    }
    const decimals = Math.min(5, Math.max(0, 1 - Math.floor(Math.log10(Math.abs(step)))));
    return String(Number(fmt(value, decimals)));
  };

  ctx.fillStyle = cTitle;
  drawFittedLabel(spec.title || 'Grafik', 10, presentation ? 19 : 14, titleSize, w - 20, 'left');

  if (showSeriesKey) {
    ctx.save();
    const column = (w - 20) / 2;
    seriesLabels.forEach((label, index) => {
      const x = 10 + index * column;
      ctx.strokeStyle = index ? cSecondary : cCurve;
      ctx.lineWidth = 2;
      ctx.setLineDash(index ? [5, 3] : []);
      ctx.beginPath();
      const y = presentation ? 46 : 32;
      ctx.moveTo(x, y);
      ctx.lineTo(x + 16, y);
      ctx.stroke();
      ctx.fillStyle = cText;
      drawFittedLabel(label, x + 22, y, presentation ? 15 : 10, column - 26, 'left');
    });
    ctx.restore();
  }

  // Nice 1-2-5 grid lines & tick labels
  ctx.strokeStyle = cGrid;
  ctx.lineWidth = 1;
  ctx.font = `500 ${tickSize}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.fillStyle = cText;

  const targetXTicks = presentation ? Math.max(2, Math.min(5, Math.floor(pw / 80))) : pw < 170 ? 3 : 5;
  const targetYTicks = presentation ? Math.max(2, Math.min(4, Math.floor(ph / 42))) : ph < 110 ? 3 : 4;
  const xTicks = spec.xTicks?.length ? { ticks: spec.xTicks, step: 1 }
    : computeNiceTicks(xMin, xMax, targetXTicks);
  const { ticks: xTickVals, step: xStep } = xTicks;
  const { ticks: yTickVals, step: yStep } = computeNiceTicks(yMin, yMax, targetYTicks);
  const xMaxAbs = Math.max(Math.abs(xMin), Math.abs(xMax));
  const yMaxAbs = Math.max(Math.abs(yMin), Math.abs(yMax));

  let lastLabelRight = -Infinity;
  for (const xv of xTickVals) {
    const gx = mapX(xv);
    if (gx < padL - 0.5 || gx > padL + pw + 0.5) continue;
    ctx.beginPath();
    ctx.moveTo(gx, padT);
    ctx.lineTo(gx, padT + ph);
    ctx.stroke();

    const label = formatTick(xv, xStep, xMaxAbs);
    const labelWidth = Math.min(ctx.measureText(label).width, pw * .56);
    const startX = clamp(gx - labelWidth * .5, padL, w - 5 - labelWidth);
    if (startX > lastLabelRight + (presentation ? 12 : 8)) {
      ctx.textAlign = 'left';
      ctx.fillText(label, startX, padT + ph + (presentation ? 20 : 13), labelWidth + .5);
      lastLabelRight = startX + labelWidth;
    }
  }
  let lastLabelY = Infinity;
  for (const yv of yTickVals) {
    const gy = mapY(yv);
    if (gy < padT - 0.5 || gy > padT + ph + 0.5) continue;
    ctx.beginPath();
    ctx.moveTo(padL, gy);
    ctx.lineTo(padL + pw, gy);
    ctx.stroke();

    if (lastLabelY - gy >= (presentation ? 25 : 14)) {
      ctx.textAlign = 'right';
      ctx.fillText(formatTick(yv, yStep, yMaxAbs), padL - 6, gy + tickSize / 3,
        padL - (spec.yLabel ? axisSize + 14 : 8));
      lastLabelY = gy;
    }
  }

  // Highlight x=0 and y=0 zero-crossing reference axes when inside range
  if ((xMin < 0 && xMax > 0) || (yMin < 0 && yMax > 0)) {
    ctx.save();
    ctx.strokeStyle = cAxis;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    if (xMin < 0 && xMax > 0) {
      const zx = mapX(0);
      ctx.moveTo(zx, padT);
      ctx.lineTo(zx, padT + ph);
    }
    if (yMin < 0 && yMax > 0) {
      const zy = mapY(0);
      ctx.moveTo(padL, zy);
      ctx.lineTo(padL + pw, zy);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Axis frame with subtle recessed panel tint & top inner hairline
  ctx.save();
  ctx.fillStyle = darkScope ? 'rgba(2, 6, 23, 0.26)' : 'rgba(15, 23, 42, 0.02)';
  ctx.fillRect(padL, padT, pw, ph);
  ctx.strokeStyle = cAxis;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(padL, padT, pw, ph);
  ctx.restore();

  ctx.fillStyle = cText;
  drawFittedLabel(spec.xLabel || 'x', padL + pw * 0.5, h - (presentation ? 15 : 11), axisSize, pw);
  if (spec.yLabel) {
    ctx.save();
    ctx.translate(presentation ? 13 : 10, padT + ph * 0.5);
    ctx.rotate(-Math.PI / 2);
    drawFittedLabel(spec.yLabel, 0, 0, axisSize, ph);
    ctx.restore();
  }

  const drawCurve = (fn, color, dashed = false) => {
    const samples = clamp(Math.round(pw * 1.5), 240, 560);
    const minSy = padT - ph * 2;
    const maxSy = padT + ph * 3;
    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, pw, ph);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = presentation ? 2.8 : 2.1;
    if (dashed) ctx.setLineDash(presentation ? [9, 5] : [6, 4]);
    ctx.beginPath();
    let connected = false;
    let prevY = null;
    let prevX = null;
    for (let i = 0; i <= samples; i++) {
      const x = xMin + (xSpan * i) / samples;
      const y = fn(x);
      if (!Number.isFinite(y)) {
        connected = false;
        prevY = null;
        prevX = x;
        continue;
      }
      if (connected && prevY !== null && Math.abs(y - prevY) > ySpan * 0.8) {
        const signFlipped = (y > 0) !== (prevY > 0);
        const extremeJump = Math.abs(y - prevY) > ySpan * 1.5 && (y < yMin - ySpan * 0.5 || y > yMax + ySpan * 0.5 || prevY < yMin - ySpan * 0.5 || prevY > yMax + ySpan * 0.5);
        let poleBreak = false;
        if (!signFlipped && !extremeJump && prevX !== null) {
          const yMid = fn(0.5 * (prevX + x));
          poleBreak = !Number.isFinite(yMid) || Math.abs(yMid - prevY) > ySpan * 1.5 || ((yMid - prevY) * (y - yMid) < 0 && Math.abs(yMid) > Math.max(Math.abs(y), Math.abs(prevY)) + ySpan * 0.5);
        }
        if ((signFlipped && Math.abs(y - prevY) > ySpan * 1.5) || extremeJump || poleBreak) {
          connected = false;
        }
      }
    const sy = clamp(mapY(y), minSy, maxSy);
      if (connected) ctx.lineTo(mapX(x), sy);
      else ctx.moveTo(mapX(x), sy);
      connected = true;
      prevY = y;
      prevX = x;
    }
    if (!dashed && !projector) {
      // Subtle phosphor glow under curve in dark mode / crisp anti-aliased weight in light mode
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = darkScope ? 0.28 : 0.14;
      ctx.lineWidth = (presentation ? 2.8 : 2.1) + 4.0;
      ctx.stroke();
      ctx.restore();
    }
    ctx.stroke();
    ctx.restore();
  };

  if (Array.isArray(opts.ghost?.points) && opts.ghost.points.length >= 2) {
    const minSy = padT - ph * 2;
    const maxSy = padT + ph * 3;
    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, pw, ph);
    ctx.clip();
    ctx.strokeStyle = graphInk(colors.graphSecondary, cBg, darkScope);
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = presentation ? 2.4 : 1.8;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    let gStarted = false;
    for (const pt of opts.ghost.points) {
      if (!Number.isFinite(pt?.x) || !Number.isFinite(pt?.y)) {
        gStarted = false;
        continue;
      }
      const sx = mapX(pt.x);
      const sy = clamp(mapY(pt.y), minSy, maxSy);
      if (gStarted) ctx.lineTo(sx, sy);
      else { ctx.moveTo(sx, sy); gStarted = true; }
    }
    ctx.stroke();
    ctx.restore();
  }

  if (typeof spec.curveFn === 'function') drawCurve(spec.curveFn, cCurve);
  if (hasComparison) drawCurve(spec.secondaryFn, cSecondary, true);

  if (Array.isArray(spec.series)) {
    const minSy = padT - ph * 2;
    const maxSy = padT + ph * 3;
    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, pw, ph);
    ctx.clip();
    ctx.strokeStyle = cCurve;
    ctx.lineWidth = presentation ? 2.8 : 2.1;
    ctx.beginPath();
    let connected = false;
    for (const { t, y } of spec.series) {
      if (!Number.isFinite(t) || !Number.isFinite(y)) {
        connected = false;
        continue;
      }
      const sy = clamp(mapY(y), minSy, maxSy);
      if (connected) ctx.lineTo(mapX(t), sy);
      else ctx.moveTo(mapX(t), sy);
      connected = true;
    }
    ctx.stroke();
    ctx.restore();
    if (spec.status) {
      ctx.fillStyle = cText;
      drawFittedLabel(spec.status, padL + pw * 0.5, padT + 12, 9, pw - 8);
    }
  }

  if (spec.referencePoints?.length) {
    ctx.fillStyle = cAxis;
    for (const { x, y } of spec.referencePoints) {
      if (x < xMin || x > xMax || y < yMin || y > yMax) continue;
      ctx.beginPath();
      ctx.arc(mapX(x), mapY(y), 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Recorded experimental points + Zero-Formula Model Discovery Fit
  if (recordedPoints && recordedPoints.length) {
    const reg = opts.fit;
    if (reg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(padL, padT, pw, ph);
      ctx.clip();
      ctx.strokeStyle = graphInk(colors.graphSecondary, cBg, darkScope);
      ctx.lineWidth = 1.7;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      let started = false;
      let previousX;
      const steps = 72;
      for (let i = 0; i <= steps; i++) {
        const xv = xMin + (xSpan * i) / steps;
        if (reg.mode === 'inverse' && previousX < 0 && xv >= 0) started = false;
        previousX = xv;
        const yv = reg.predict(xv);
        if (!Number.isFinite(yv)) { started = false; continue; }
        const sx = mapX(xv);
        const sy = clamp(mapY(yv), padT - ph * 2, padT + ph * 3);
        if (!started) { ctx.moveTo(sx, sy); started = true; }
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.restore();

      const modeTags = {
        linear: 'Doğrusal',
        inverse: 'Ters Değişken',
        quadratic: 'Karesel',
        exponential: 'Üstel'
      };
      const modeTag = modeTags[reg.mode] || 'Model';
      ctx.fillStyle = cText;
      drawFittedLabel(`${modeTag} · %${Math.round(reg.r2 * 100)} uyum`, padL + pw - 4, padT + 10, 9.2, pw - 8, 'right');
    }

    for (const pt of recordedPoints) {
      if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
      const sx = mapX(pt.x);
      const sy = mapY(pt.y);
      if (sx >= padL && sx <= padL + pw && sy >= padT && sy <= padT + ph) {
        ctx.fillStyle = cBg;
        ctx.fillRect(sx - 3, sy - 3, 6, 6);
        ctx.strokeStyle = projector ? '#146553' : darkScope ? '#6ee7b7' : '#047857';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx - 3, sy - 3, 6, 6);
      }
    }
  }

  // Current live operating point with crosshair
  if (spec.point && spec.point.x >= xMin && spec.point.x <= xMax &&
      spec.point.y >= yMin && spec.point.y <= yMax) {
    const px = mapX(spec.point.x);
    const py = mapY(spec.point.y);

    ctx.save();
    ctx.strokeStyle = cCurve;
    ctx.globalAlpha = 0.4;
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, padT);
    ctx.lineTo(px, padT + ph);
    ctx.moveTo(padL, py);
    ctx.lineTo(padL + pw, py);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = cCurve;
    ctx.beginPath();
    ctx.arc(px, py, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Crisp (x, y) coordinate badge avoiding fit/status banner collision
    if (pw >= 140 && ph >= 76) {
      const coordText = `(${formatTick(spec.point.x, xStep * 0.1, xMaxAbs)}, ${formatTick(spec.point.y, yStep * 0.1, yMaxAbs)})`;
      ctx.font = `600 ${presentation ? 13 : 9}px "JetBrains Mono", monospace`;
      const bw = Math.min(ctx.measureText(coordText).width + 10, pw - 4);
      const bh = presentation ? 22 : 16;
      const hasTopBanner = Boolean((recordedPoints && recordedPoints.length && opts.fit) || (Array.isArray(spec.series) && spec.status));
      const topSafeY = hasTopBanner ? padT + 22 : padT + 3;
      let bx = px + 8;
      if (bx + bw > padL + pw - 2) bx = px - bw - 8;
      bx = clamp(bx, padL + 2, Math.max(padL + 2, padL + pw - bw - 2));
      let by = py - bh - 7;
      if (by < topSafeY) by = py + 8;
      if (by + bh > padT + ph - 2) by = Math.max(topSafeY, padT + ph - bh - 2);

      ctx.fillStyle = darkScope ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)';
      ctx.strokeStyle = cCurve;
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(bx, by, bw, bh, 4);
      else ctx.rect(bx, by, bw, bh);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = cTitle;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(coordText, bx + bw * 0.5, by + bh * 0.5 + 0.5, bw - 8);
    }
    ctx.restore();
  }

  const secondary = spec.secondaryPoint;
  if (secondary && secondary.x >= xMin && secondary.x <= xMax &&
      secondary.y >= yMin && secondary.y <= yMax &&
      (!spec.point || Math.abs(secondary.x - spec.point.x) > 1e-9 || Math.abs(secondary.y - spec.point.y) > 1e-9)) {
    ctx.fillStyle = cSecondary;
    const x = mapX(secondary.x), y = mapY(secondary.y);
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x + 5, y);
    ctx.lineTo(x, y + 5);
    ctx.lineTo(x - 5, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  if (inspectedPoint && inspectedPoint.x >= xMin && inspectedPoint.x <= xMax &&
      inspectedPoint.y >= yMin && inspectedPoint.y <= yMax) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = cBg;
    ctx.beginPath();
    ctx.arc(mapX(inspectedPoint.x), mapY(inspectedPoint.y), 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = cTitle;
    ctx.stroke();
  }
  } finally {
    ctx.restore();
  }
}

/**
 * Live rolling time-series oscilloscope y(t) vs t
 */
export function drawTimeSeriesOscilloscope(canvas, samples, title = 'Zaman Serisi', theme = 'midnight', opts = {}) {
  if (!canvas) return;
  const pts = Array.isArray(samples) ? samples : [];
  const last = pts.at(-1);
  const tMin = Math.max(0, (last?.t ?? 0) - 8);
  const tMax = Math.max(tMin + 1, last?.t ?? 6);
  const firstVisible = pts.findIndex(point => point.t >= tMin);
  const visible = pts.slice(Math.max(0, firstVisible));
  const values = visible.map(point => point.y).filter(Number.isFinite);
  let yMin = -1;
  let yMax = 1;
  if (values.length) {
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const pad = Math.max((hi - lo) * 0.15, Math.max(Math.abs(lo), Math.abs(hi)) * 0.02) || 0.5;
    yMin = lo - pad;
    yMax = hi + pad;
  }
  const isDark = !getStudioTheme(theme).light;
  drawOscilloscope(canvas, {
    title: title || 'Zaman serisi',
    xLabel: 'Deney süresi (s)',
    yLabel: title,
    xMin: tMin,
    xMax: tMax,
    yMin,
    yMax,
    color: isDark ? '#38bdf8' : '#0284c7',
    series: pts.slice(Math.max(0, firstVisible - 1)),
    point: last && Number.isFinite(last.y) ? { x: last.t, y: last.y } : null,
    status: values.length ? '' : 'Bu aralıkta ölçüm yok'
  }, theme, [], opts);
}
