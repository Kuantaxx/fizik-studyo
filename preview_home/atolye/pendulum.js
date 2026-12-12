// Small-angle pendulum. Length is in metres, elapsed time is in seconds.
(() => {
  const canvas = document.getElementById('pendulum-canvas');
  const lengthControl = document.getElementById('pendulum-length');
  const lengthValue = document.getElementById('length-value');
  const periodValue = document.getElementById('period-value');
  const toggle = document.getElementById('pendulum-toggle');
  const experimentLink = document.getElementById('launch-pendulum');
  const ctx = canvas.getContext('2d');
  const gravity = 9.81;
  const maxAngle = Math.PI / 15;
  const paper = '#f7f2e8';
  const orange = '#ff743e';
  const guide = 'rgba(247, 242, 232, 0.55)';
  const decimal = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let lengthMetres = 0.9;
  let angularFrequency = Math.sqrt(gravity / lengthMetres);
  let width = 0;
  let height = 0;
  let playing = false;
  let elapsed = 0;
  let previousTime = null;
  let frame = null;

  function line(x1, y1, x2, y2, stroke, weight = 1) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = weight;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function circle(x, y, radius, fill, stroke) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function draw() {
    if (!ctx || !width || !height) return;

    const fontSize = Math.max(11, Math.min(14, width * 0.024));
    const pivotX = width * 0.50;
    const pivotY = height * 0.16;
    const scale = height * 0.47;
    const radius = lengthMetres * scale;
    const bobSize = Math.max(8, Math.min(17, width * 0.027));
    const rulerX = width * 0.18;
    const angle = maxAngle * Math.cos(angularFrequency * elapsed);
    const bobX = pivotX + radius * Math.sin(angle);
    const bobY = pivotY + radius * Math.cos(angle);

    ctx.clearRect(0, 0, width, height);
    ctx.font = `500 ${fontSize}px ui-monospace, monospace`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.fillStyle = paper;
    ctx.fillText('cm', rulerX - 12, pivotY - fontSize * 1.35);

    line(rulerX, pivotY, rulerX, pivotY + scale * 1.5, guide);
    for (let cm = 0; cm <= 150; cm += 10) {
      const y = pivotY + scale * cm / 100;
      const major = cm % 30 === 0;
      line(rulerX - (major ? 8 : 4), y, rulerX, y, guide);
      if (major) ctx.fillText(String(cm), rulerX - 12, y);
    }
    line(rulerX, pivotY + radius, rulerX + 11, pivotY + radius, orange, 2);

    ctx.setLineDash([3, 6]);
    line(pivotX, pivotY + 5, pivotX, pivotY + scale * 1.5 + bobSize, guide);
    ctx.setLineDash([]);

    const leftX = pivotX - radius * Math.sin(maxAngle);
    const rightX = pivotX + radius * Math.sin(maxAngle);
    const endY = pivotY + radius * Math.cos(maxAngle);

    ctx.strokeStyle = guide;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, radius, Math.PI / 2 - maxAngle, Math.PI / 2 + maxAngle);
    ctx.stroke();

    line(pivotX, pivotY, leftX, endY, guide);
    line(pivotX, pivotY, rightX, endY, guide);
    circle(leftX, endY, bobSize, null, guide);
    circle(rightX, endY, bobSize, null, guide);

    line(pivotX - 24, pivotY, pivotX + 24, pivotY, paper, 1.5);
    for (let offset = -22; offset <= 19; offset += 8) {
      line(pivotX + offset, pivotY, pivotX + offset + 5, pivotY - 6, guide);
    }
    line(pivotX, pivotY, bobX, bobY, paper, 1.5);
    circle(pivotX, pivotY, 3.5, paper);
    circle(bobX, bobY, bobSize, orange);
    circle(bobX, bobY, 2.25, '#262254');
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    const density = window.devicePixelRatio || 1;

    width = bounds.width;
    height = bounds.height;
    if (!ctx || !width || !height) return;

    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    draw();
  }

  function updateLength() {
    const centimetres = lengthControl.valueAsNumber;
    lengthMetres = centimetres / 100;
    angularFrequency = Math.sqrt(gravity / lengthMetres);
    elapsed = 0;
    previousTime = null;
    lengthValue.value = `${centimetres} cm`;
    periodValue.value = `${decimal.format(2 * Math.PI / angularFrequency)} s`;
    lengthControl.setAttribute('aria-valuetext', `${centimetres} santimetre`);
    const min = Number(lengthControl.min);
    const max = Number(lengthControl.max);
    lengthControl.style.setProperty('--position', `${(centimetres - min) / (max - min) * 100}%`);
    const url = new URL(experimentLink.href);
    url.searchParams.set('L', lengthMetres.toFixed(1));
    experimentLink.href = url.href;
    draw();
  }

  function queueFrame() {
    if (playing && !document.hidden && frame === null) {
      frame = requestAnimationFrame(advance);
    }
  }

  function advance(time) {
    frame = null;
    if (previousTime !== null) elapsed += (time - previousTime) / 1000;
    previousTime = time;
    draw();
    queueFrame();
  }

  function cancelFrame() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    previousTime = null;
  }

  function setPlaying(next) {
    playing = next;
    toggle.textContent = playing ? 'Duraklat' : 'Oynat';
    toggle.dataset.playing = String(playing);
    if (playing) queueFrame();
    else cancelFrame();
  }

  lengthControl.addEventListener('input', updateLength);
  toggle.addEventListener('click', () => setPlaying(!playing));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelFrame();
    else queueFrame();
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches && playing) setPlaying(false);
  });
  new ResizeObserver(resize).observe(canvas);
  updateLength();
})();
