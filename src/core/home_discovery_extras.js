// ============================================================================
// TYMM Fizik — Keşif Laboratuvarı Ek Senaryo Çizicileri ve Verileri
// Çevrimdışı (offline-first) Canvas 2D yardımcıları; döngüsel import içermez.
// ============================================================================

export const DENSITY_METALS = [
  { id: 'al', name: 'Alüminyum', rho: 2.7, color: '#B8C4D4', light: '#EEF3FA', dark: '#596578' },
  { id: 'zn', name: 'Çinko', rho: 7.1, color: '#8EA2B6', light: '#D4E1EE', dark: '#465769' },
  { id: 'fe', name: 'Demir', rho: 7.9, color: '#7D828E', light: '#C5C9D3', dark: '#3D414A' },
  { id: 'cu', name: 'Bakır', rho: 8.9, color: '#D4845A', light: '#F8C6A8', dark: '#753C21' },
  { id: 'pb', name: 'Kurşun', rho: 11.3, color: '#5D6574', light: '#A3ACB9', dark: '#272C36' }
];

export const HALFLIFE_OPTS = [
  { id: '2', hours: 2, label: 't₁/₂ = 2 saat' },
  { id: '4', hours: 4, label: 't₁/₂ = 4 saat' },
  { id: '6', hours: 6, label: 't₁/₂ = 6 saat' },
  { id: '8', hours: 8, label: 't₁/₂ = 8 saat' },
  { id: '12', hours: 12, label: 't₁/₂ = 12 saat' }
];

export const SPRING_OPTS = [
  { id: '20', k: 20, label: 'k = 20 N/m' },
  { id: '40', k: 40, label: 'k = 40 N/m' },
  { id: '60', k: 60, label: 'k = 60 N/m' },
  { id: '80', k: 80, label: 'k = 80 N/m' },
  { id: '100', k: 100, label: 'k = 100 N/m' }
];

export const DENSE_MATERIALS = [
  { id: 'cork', name: 'Mantar', rho: 240, key: 'amber', r: 17 },
  { id: 'ice', name: 'Buz', rho: 917, key: 'cyan', r: 19 },
  { id: 'al', name: 'Alüm.', rho: 2700, key: 'emerald', r: 18 },
  { id: 'pb', name: 'Kurşun', rho: 11340, key: 'rose', r: 19 }
];

export const SKETCH_PUZZLES = [
  {
    id: 'p1',
    short: '1',
    title: 'İlk Sekiş',
    desc: 'Bilyeyi engelin üstünden geçirip sağdaki altın halkaya ulaştır.',
    hint: 'Öneri: Bilyenin düştüğü yere sağa eğimli bir Rampa veya Trambolin çiz.',
    gravity: 430,
    ballCharge: 0,
    lasersOn: false,
    laserYFrac: 0.28,
    laserDeg: 0,
    goalType: 'ball',
    spawn: { x: 0.16, y: 0.16, vx: 85, vy: 0 },
    goal: { x: 0.82, y: 0.38, r: 26 },
    strokes: [
      { type: 'wall', locked: true, pts: [[0.50, 0.48], [0.50, 0.90]] },
      { type: 'ramp', locked: true, pts: [[0.08, 0.34], [0.27, 0.42]] }
    ],
    charges: []
  },
  {
    id: 'p2',
    short: '2',
    title: 'Duvar Aşma',
    desc: 'Yüksek orta duvarı aşıp karşı taraftaki hedefi vur.',
    hint: 'Öneri: Güçlü bir Trambolin açısı kur ya da duvarın iki yanına Portal (2 tık) yerleştir.',
    gravity: 430,
    ballCharge: 0,
    lasersOn: false,
    laserYFrac: 0.28,
    laserDeg: 0,
    goalType: 'ball',
    spawn: { x: 0.15, y: 0.22, vx: 110, vy: 0 },
    goal: { x: 0.84, y: 0.62, r: 26 },
    strokes: [
      { type: 'wall', locked: true, pts: [[0.49, 0.24], [0.49, 0.92]] },
      { type: 'ramp', locked: true, pts: [[0.08, 0.42], [0.28, 0.52]] }
    ],
    charges: []
  },
  {
    id: 'p3',
    short: '3',
    title: 'Elektrik Saptırıcı',
    desc: 'Yerçekimsiz ortamda artı (+) yüklü bilyeyi duvarın üstünden saptır.',
    hint: 'Öneri: Bilyenin altına Yük (+) (iter) veya hedefe yakın Yük (−) (çeker) koy.',
    gravity: 0,
    ballCharge: 1,
    lasersOn: false,
    laserYFrac: 0.28,
    laserDeg: 0,
    goalType: 'ball',
    spawn: { x: 0.12, y: 0.56, vx: 265, vy: 0 },
    goal: { x: 0.84, y: 0.24, r: 28 },
    strokes: [
      { type: 'wall', locked: true, pts: [[0.50, 0.38], [0.50, 0.88]] }
    ],
    charges: []
  },
  {
    id: 'p4',
    short: '4',
    title: 'Hız Koridoru',
    desc: 'Alçak pistten fırlayan bilyeyi hızlandırıp üst platformdaki hedefe çıkar.',
    hint: 'Öneri: Alt rampa boyunca soldan sağa Hızlandırıcı çizip uca küçük bir çıkış rampası ekle.',
    gravity: 360,
    ballCharge: 0,
    lasersOn: false,
    laserYFrac: 0.28,
    laserDeg: 0,
    goalType: 'ball',
    spawn: { x: 0.12, y: 0.64, vx: 78, vy: 0 },
    goal: { x: 0.84, y: 0.26, r: 27 },
    strokes: [
      { type: 'ramp', locked: true, pts: [[0.06, 0.76], [0.46, 0.78]] },
      { type: 'wall', locked: true, pts: [[0.64, 0.52], [0.64, 0.92]] }
    ],
    charges: []
  },
  {
    id: 'p5',
    short: '5',
    title: 'Lazer Aynası',
    desc: 'En az bir Ayna çizerek lazer demetini aşağıdaki altın halkadan geçir.',
    hint: 'Öneri: Sağ tarafta ~45° eğimli bir Ayna çiz (Shift ile düz çizgi) ve gerekirse ikinci aynayla yönelt.',
    gravity: 430,
    ballCharge: 0,
    lasersOn: true,
    laserYFrac: 0.24,
    laserDeg: 0,
    goalType: 'laser',
    spawn: { x: 0.18, y: 0.16, vx: 60, vy: 0 },
    goal: { x: 0.28, y: 0.76, r: 28 },
    strokes: [
      { type: 'wall', locked: true, pts: [[0.10, 0.48], [0.56, 0.48]] }
    ],
    charges: []
  }
];

export const METRO_PRESET_ROUTES = [
  {
    id: 'mechanics',
    label: 'Mekanik Omurga',
    codes: ['FİZ.10.1.1', 'FİZ.10.1.2', 'FİZ.11.1.3-egik', 'FİZ.10.2.4', 'FİZ.12.1.4']
  },
  {
    id: 'waves-optics',
    label: 'Işık ve Dalga',
    codes: ['FİZ.10.4.2', 'FİZ.12.3.1', 'FİZ.12.3.2', 'FİZ.12.3.3', 'FİZ.11.3.5', 'FİZ.11.3.8']
  },
  {
    id: 'electricity',
    label: 'Elektrik Hattı',
    codes: ['FİZ.10.3.3', 'FİZ.11.2.11', 'FİZ.11.2.13-iletim', 'FİZ.12.4.4']
  },
  {
    id: 'modern',
    label: 'Modern Fizik',
    codes: ['FİZ.12.4.1', 'FİZ.12.4.2', 'FİZ.12.4.7', 'FİZ.12.4.8', 'FİZ.12.4.8-radyoaktivite']
  }
];

const NOTE_NAMES_TR = [
  'Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'Si♭', 'Si'
];

export function freqToNoteInfo(hz) {
  if (!Number.isFinite(hz) || hz <= 20) return { label: '—', cents: 0 };
  const midi = 69 + 12 * Math.log2(hz / 440);
  const nearest = Math.round(midi);
  const cents = Math.round((midi - nearest) * 100);
  const octave = Math.floor(nearest / 12) - 1;
  const idx = ((nearest % 12) + 12) % 12;
  const sign = cents > 0 ? '+' : '';
  return { label: `${NOTE_NAMES_TR[idx]}${octave}`, cents, text: `${NOTE_NAMES_TR[idx]}${octave} (${sign}${cents} c)` };
}

export function sampleMotionWave(shape, phaseRad) {
  if (shape === 'triangle') return (2 / Math.PI) * Math.asin(Math.sin(phaseRad));
  if (shape === 'double') return 0.68 * Math.sin(phaseRad) + 0.32 * Math.sin(phaseRad * 2);
  return Math.sin(phaseRad);
}

export function downloadCsvFile(filename, lines) {
  if (typeof Blob === 'undefined' || typeof document === 'undefined' || !URL?.createObjectURL) return;
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function drawWavyPhoton(ctx, x1, y1, x2, y2, amp, waves, color) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 6) return;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const steps = Math.max(16, Math.round(len / 3));
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const env = Math.sin(f * Math.PI);
    const off = Math.sin(f * Math.PI * 2 * waves) * amp * (0.35 + 0.65 * env);
    const px = x1 + ux * len * f + nx * off;
    const py = y1 + uy * len * f + ny * off;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// 1. ÇARPIŞTIR — Ek çiftler
// ============================================================================

export function drawBernoulliOhmPair(ctx, w, h, p, { ratio, drive, t }, g) {
  const midX = w * 0.5;
  g.drawStageBackdrop(ctx, w, h, p, [
    [w * 0.25, h * 0.46, 220, p.cyan, 0.13],
    [w * 0.75, h * 0.46, 220, p.amber, 0.12]
  ]);

  // --- SOL: Venturi borusu (Bernoulli) ---
  const lPad = 34;
  const pipeL = lPad;
  const pipeR = midX - lPad;
  const pipeW = Math.max(140, pipeR - pipeL);
  const pipeY = h * 0.56;
  const wideHalf = clampVal(h * 0.11, 28, 56);
  const narrowHalf = wideHalf / Math.max(1, Math.min(3.2, ratio));
  const halfAt = (u) => {
    const bell = Math.exp(-Math.pow((u - 0.5) / 0.18, 2));
    return wideHalf - (wideHalf - narrowHalf) * bell;
  };

  // Piezometer columns (3 vertical tubes reading static pressure)
  const v1 = 0.8 + (drive / 100) * 1.4;
  const pMax = 100;
  const pCols = [0.18, 0.5, 0.82];
  const tubeTop = Math.max(82, pipeY - wideHalf - 122);
  const tubeSpan = pipeY - wideHalf - tubeTop - 6;

  for (let ci = 0; ci < pCols.length; ci++) {
    const u = pCols[ci];
    const tx = pipeL + u * pipeW;
    const hh = halfAt(u);
    const localRatio = wideHalf / hh;
    const localV = v1 * localRatio;
    const pVal = clampVal(pMax - (localV * localV - v1 * v1) * 5.2, 8, pMax);
    const colH = (pVal / pMax) * tubeSpan;
    const baseY = pipeY - hh;
    g.drawRoundRect(ctx, tx - 9, tubeTop, 18, baseY - tubeTop + 4, 4);
    ctx.fillStyle = p.scopeBg;
    ctx.fill();
    ctx.strokeStyle = p.glassEdge;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const colColor = ci === 1 ? p.amber : p.cyan;
    ctx.fillStyle = g.hexAlpha(colColor, p.isDark ? 0.62 : 0.48);
    ctx.fillRect(tx - 6.5, baseY - colH, 13, colH + 3);
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = colColor;
    ctx.textAlign = 'center';
    ctx.fillText(ci === 1 ? `P₂ ${Math.round(pVal)}` : `P₁ ${Math.round(pVal)}`, tx, tubeTop - 8);
  }

  // Venturi fluid polygon
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const u = i / 48;
    const x = pipeL + u * pipeW;
    const y = pipeY - halfAt(u);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let i = 48; i >= 0; i--) {
    const u = i / 48;
    ctx.lineTo(pipeL + u * pipeW, pipeY + halfAt(u));
  }
  ctx.closePath();
  const fg = ctx.createLinearGradient(pipeL, 0, pipeR, 0);
  fg.addColorStop(0, g.hexAlpha(p.cyan, 0.24));
  fg.addColorStop(0.5, g.hexAlpha(p.amber, 0.32));
  fg.addColorStop(1, g.hexAlpha(p.cyan, 0.24));
  ctx.fillStyle = fg;
  ctx.fill();
  ctx.strokeStyle = p.glassEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Animated streamline particles speeding up in throat
  for (let row = -1; row <= 1; row++) {
    for (let k = 0; k < 7; k++) {
      let s = (k / 7 + t * 0.18 * (0.65 + drive / 100) + (row + 1) * 0.04) % 1;
      // Nonlinear warp so particle visually stays sparser & moves faster in throat
      const u = clampVal(s + Math.sin(s * Math.PI * 2) * 0.045 * (ratio - 1) * -0.4, 0.02, 0.98);
      const px = pipeL + u * pipeW;
      const py = pipeY + row * halfAt(u) * 0.56;
      const localSpd = wideHalf / halfAt(u);
      const col = localSpd > 1.7 ? p.amber : p.cyan;
      const streak = 5 + localSpd * 7;
      ctx.strokeStyle = g.hexAlpha(col, 0.85);
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px - streak * 0.5, py);
      ctx.lineTo(px + streak * 0.5, py);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Velocity comparison arrows below tube
  const v2 = v1 * ratio;
  g.drawArrow(ctx, pipeL + 24, pipeY + wideHalf + 34, pipeL + 24 + 34, pipeY + wideHalf + 34, p.cyan, 2.2, 7);
  g.drawArrow(ctx, midX * 0.5 - clampVal(ratio * 16, 16, 52), pipeY + wideHalf + 34, midX * 0.5 + clampVal(ratio * 16, 16, 52), pipeY + wideHalf + 34, p.amber, 2.5, 8);
  ctx.font = '500 11px "JetBrains Mono", monospace';
  ctx.fillStyle = p.ink2;
  ctx.textAlign = 'center';
  ctx.fillText(`v₁ = ${g.fmtTR(v1, 1)} m/s   →   v₂ = ${g.fmtTR(v2, 1)} m/s   (A₁/A₂ = ${g.fmtTR(ratio, 2)}×)`, midX * 0.5, pipeY + wideHalf + 60);

  // --- SAĞ: Değişken dirençli Ohm devresi ---
  const rx = midX + 54;
  const rw = Math.max(140, w - midX - 108);
  const ry = Math.max(120, h * 0.28);
  const rh = clampVal(h * 0.36, 140, 220);
  const volt = Math.round(drive * 0.24 * 10) / 10; // up to 24 V
  const res = 2 * ratio; // 2 to 6.4 ohm
  const curr = volt / res;

  // Circuit rectangular wire loop
  g.drawRoundRect(ctx, rx, ry, rw, rh, 14);
  ctx.strokeStyle = p.metal;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Moving charge carriers along circuit perimeter
  const perim = 2 * (rw + rh);
  const nDots = 18;
  const speedPx = 18 + curr * 15;
  for (let i = 0; i < nDots; i++) {
    let d = ((i / nDots) * perim + t * speedPx) % perim;
    let cx = rx;
    let cy = ry;
    if (d < rw) { cx = rx + d; cy = ry; }
    else if (d < rw + rh) { cx = rx + rw; cy = ry + (d - rw); }
    else if (d < 2 * rw + rh) { cx = rx + rw - (d - rw - rh); cy = ry + rh; }
    else { cx = rx; cy = ry + rh - (d - 2 * rw - rh); }
    g.drawSphere(ctx, cx, cy, 3.8, p.emerald, '#FFFFFF', p.emeraldDark, p, 0.8);
  }

  // Left battery symbol
  const batY = ry + rh * 0.5;
  ctx.fillStyle = p.bg;
  ctx.fillRect(rx - 14, batY - 22, 28, 44);
  ctx.strokeStyle = p.amber;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(rx - 18, batY - 10);
  ctx.lineTo(rx + 18, batY - 10);
  ctx.stroke();
  ctx.strokeStyle = p.cyan;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(rx - 10, batY + 10);
  ctx.lineTo(rx + 10, batY + 10);
  ctx.stroke();
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillStyle = p.amber;
  ctx.textAlign = 'center';
  ctx.fillText(`${g.fmtTR(volt, 1)} V`, rx, batY - 30);

  // Top zigzag variable resistor scaled by constriction ratio
  const rMid = rx + rw * 0.5;
  const rHalf = clampVal(24 + ratio * 16, 36, rw * 0.34);
  ctx.fillStyle = p.bg;
  ctx.fillRect(rMid - rHalf - 4, ry - 18, (rHalf + 4) * 2, 36);
  ctx.strokeStyle = ratio > 2.2 ? p.rose : p.amber;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  const zigs = 7;
  ctx.moveTo(rMid - rHalf, ry);
  for (let i = 1; i < zigs; i++) {
    const zx = rMid - rHalf + (i / zigs) * rHalf * 2;
    const zy = ry + (i % 2 === 0 ? -11 : 11) * (0.7 + ratio * 0.14);
    ctx.lineTo(zx, zy);
  }
  ctx.lineTo(rMid + rHalf, ry);
  ctx.stroke();
  ctx.fillStyle = ratio > 2.2 ? p.rose : p.amber;
  ctx.fillText(`R = ${g.fmtTR(res, 1)} Ω`, rMid, ry - 24);

  // Center readout card inside circuit
  const boxW = Math.min(rw - 48, 178);
  const boxH = 74;
  g.drawRoundRect(ctx, rMid - boxW * 0.5, ry + rh * 0.5 - boxH * 0.5, boxW, boxH, 10);
  ctx.fillStyle = p.scopeBg;
  ctx.fill();
  ctx.strokeStyle = p.borderStrong;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillStyle = p.emerald;
  ctx.fillText(`I = ${g.fmtTR(curr, 2)} A`, rMid, ry + rh * 0.5 - 4);
  ctx.font = '500 10.5px "JetBrains Mono", monospace';
  ctx.fillStyle = p.ink3;
  ctx.fillText(`Güç P = ${g.fmtTR(volt * curr, 1)} W`, rMid, ry + rh * 0.5 + 19);

  // Analogy note at bottom right
  ctx.font = '500 11px "Outfit", system-ui, sans-serif';
  ctx.fillStyle = p.ink2;
  ctx.fillText('ΔP ↔ Gerilim (V)   ·   Darlık ↔ Direnç (R)   ·   Debi ↔ Akım (I)', midX + (w - midX) * 0.5, ry + rh + 42);

  g.renderDividerRail(ctx, midX, h, p);
  g.drawCanvasPill(ctx, 26, 22, 'Bernoulli · Venturi tüpü', p.cyan, p);
  g.drawCanvasPill(ctx, midX + 26, 22, 'Ohm yasası · I = V / R', p.amber, p);
}

export function drawDopplerShiftPair(ctx, w, h, p, { beta, f0, t }, g) {
  const midX = w * 0.5;
  const shiftCol = beta < -0.05 ? p.cyan : beta > 0.05 ? p.rose : p.emerald;
  g.drawStageBackdrop(ctx, w, h, p, [
    [w * 0.25, h * 0.48, 220, shiftCol, 0.14],
    [w * 0.75, h * 0.48, 220, shiftCol, 0.14]
  ]);

  // --- SOL: Hareketli akustik kaynak (gözlemci solda; beta < 0 yaklaşma = maviye kayma) ---
  const lCx = midX * 0.54;
  const lCy = h * 0.48;
  const obsX = 46;
  const waveSpeed = 148;
  const numRings = 11;
  const period = clampVal(0.44 * (440 / f0), 0.22, 0.58);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, midX - 2, h);
  ctx.clip();

  for (let i = 0; i < numRings; i++) {
    const age = (t % period) + i * period;
    const r = age * waveSpeed;
    if (r > midX * 0.95) continue;
    // Where the source was "age" seconds ago (moving with velocity beta * waveSpeed)
    const emitX = lCx - beta * waveSpeed * age;
    const alpha = clampVal(1 - r / (midX * 0.92), 0, 1) * 0.72;
    ctx.strokeStyle = g.hexAlpha(shiftCol, alpha);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(emitX, lCy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Motion velocity arrow on source
  if (Math.abs(beta) > 0.03) {
    g.drawArrow(ctx, lCx, lCy, lCx + beta * 92, lCy, p.amber, 2.4, 8);
  }
  g.drawSphere(ctx, lCx, lCy, 11, p.amber, '#FFFFFF', p.amberDark, p, 0.9);
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.fillStyle = p.ink2;
  ctx.textAlign = 'center';
  ctx.fillText('Kaynak', lCx, lCy + 24);

  // Left stationary observer badge
  g.drawSphere(ctx, obsX, lCy, 10, p.emerald, '#FFFFFF', p.emeraldDark, p, 0.85);
  ctx.fillStyle = p.emerald;
  ctx.fillText('Gözlemci', obsX + 10, lCy + 24);
  ctx.restore();

  const fObs = f0 / Math.max(0.28, 1 + beta);
  const stateTxt = beta < -0.04 ? 'Yaklaşıyor · Maviye kayma' : beta > 0.04 ? 'Uzaklaşıyor · Kızıla kayma' : 'Durgun · Kayma yok';
  ctx.font = '600 11.5px "JetBrains Mono", monospace';
  ctx.fillStyle = shiftCol;
  ctx.textAlign = 'center';
  ctx.fillText(`f_alg = ${Math.round(fObs)} Hz  ·  ${stateTxt}`, midX * 0.5, h - 38);

  // --- SAĞ: Yıldız ve spektral soğurma çizgileri ---
  const rPad = 32;
  const sx = midX + rPad;
  const sw = Math.max(150, w - midX - rPad * 2);
  const starX = sx + sw * 0.5;
  const starY = h * 0.29;
  const starCol = beta < -0.15 ? '#6CE5FF' : beta < -0.03 ? '#BCEEFF' : beta > 0.15 ? '#FF7A6B' : beta > 0.03 ? '#FFD0B5' : '#FFF7E8';
  g.drawSphere(ctx, starX, starY, 24, starCol, '#FFFFFF', shiftCol, p, 1);

  const z = Math.sqrt((1 + beta) / Math.max(0.15, 1 - beta)) - 1;
  const drawSpectrumBand = (y, bh, label, factor) => {
    const grad = ctx.createLinearGradient(sx, 0, sx + sw, 0);
    grad.addColorStop(0.0, '#5B21B6');
    grad.addColorStop(0.18, '#2563EB');
    grad.addColorStop(0.36, '#06B6D4');
    grad.addColorStop(0.54, '#22C55E');
    grad.addColorStop(0.72, '#EAB308');
    grad.addColorStop(0.86, '#F97316');
    grad.addColorStop(1.0, '#DC2626');
    g.drawRoundRect(ctx, sx, y, sw, bh, 7);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = p.borderStrong;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    const lines = [
      { nm: 434, name: 'Hγ' },
      { nm: 486, name: 'Hβ' },
      { nm: 589, name: 'NaD' },
      { nm: 656, name: 'Hα' }
    ];
    for (const ln of lines) {
      const shifted = ln.nm * factor;
      const u = (shifted - 380) / 360;
      if (u < 0.01 || u > 0.99) continue;
      const lx = sx + u * sw;
      ctx.fillStyle = '#07090F';
      ctx.fillRect(lx - 2, y + 1, 4, bh - 2);
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.fillStyle = p.ink2;
      ctx.textAlign = 'center';
      ctx.fillText(ln.name, lx, y + bh + 13);
    }
    ctx.font = '600 10.5px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = p.ink2;
    ctx.textAlign = 'left';
    ctx.fillText(label, sx, y - 8);
  };

  const bandH = 40;
  const refY = h * 0.49;
  const obsY = refY + bandH + 46;
  drawSpectrumBand(refY, bandH, 'Laboratuvar referansı (v = 0)', 1);
  drawSpectrumBand(obsY, bandH, `Gözlenen yıldız tayfı (z = ${z >= 0 ? '+' : ''}${g.fmtTR(z, 2)})`, 1 + z);

  // Connecting shift ticks for H-alpha
  const refHa = sx + ((656 - 380) / 360) * sw;
  const obsHa = clampVal(sx + ((656 * (1 + z) - 380) / 360) * sw, sx + 4, sx + sw - 4);
  if (Math.abs(obsHa - refHa) > 4) {
    g.drawArrow(ctx, refHa, refY + bandH + 22, obsHa, refY + bandH + 22, shiftCol, 2, 7);
  }

  g.renderDividerRail(ctx, midX, h, p);
  g.drawCanvasPill(ctx, 26, 22, 'Ses · Doppler dalgaları', shiftCol, p);
  g.drawCanvasPill(ctx, midX + 26, 22, 'Astrofizik · Tayf kayması', shiftCol, p);
}

// ============================================================================
// 2. DOĞAYI BOZ — Ek senaryolar
// ============================================================================

export function drawBigPlanckScene(ctx, w, h, p, { hScale, qState, showVectors, t }, g) {
  g.drawStageBackdrop(ctx, w, h, p, [
    [w * 0.34, h * 0.5, 210, p.violet, 0.14],
    [w * 0.76, h * 0.5, 220, p.cyan, 0.12]
  ]);

  const srcX = 56;
  const slitX = w * 0.34;
  const scrX = w * 0.72;
  const midY = h * 0.5;
  const slitHalf = 16;

  // Source emitter barrel
  g.drawRoundRect(ctx, srcX - 24, midY - 18, 38, 36, 7);
  ctx.fillStyle = p.metalDark;
  ctx.fill();
  ctx.strokeStyle = p.violet;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Barrier with single slit
  ctx.fillStyle = p.metal;
  ctx.fillRect(slitX - 5, 58, 10, midY - slitHalf - 58);
  ctx.fillRect(slitX - 5, midY + slitHalf, 10, h - 42 - (midY + slitHalf));
  ctx.strokeStyle = p.cyan;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(slitX, midY - slitHalf);
  ctx.lineTo(slitX, midY - slitHalf - 10);
  ctx.moveTo(slitX, midY + slitHalf);
  ctx.lineTo(slitX, midY + slitHalf + 10);
  ctx.stroke();

  // Propagating wavefront hint past slit when hScale is elevated
  if (hScale > 0.35) {
    const waveGap = clampVal(14 + hScale * 8, 16, 44);
    ctx.save();
    ctx.beginPath();
    ctx.rect(slitX + 4, 58, scrX - slitX - 6, h - 100);
    ctx.clip();
    for (let r = (t * 78) % waveGap; r < scrX - slitX; r += waveGap) {
      const a = clampVal((1 - r / (scrX - slitX)) * 0.24 * Math.min(1, hScale / 1.4), 0, 0.28);
      ctx.strokeStyle = g.hexAlpha(p.violet, a);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(slitX, midY, r, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Detector phosphor strip
  ctx.fillStyle = p.scopeBg;
  ctx.fillRect(scrX - 4, 62, 8, h - 108);
  ctx.strokeStyle = p.borderStrong;
  ctx.strokeRect(scrX - 4, 62, 8, h - 108);

  // Histogram + theoretical sinc² curve
  const bins = qState.bins;
  const topY = 66;
  const spanY = Math.max(120, h - 116);
  const binH = spanY / bins.length;
  const histMaxW = Math.max(60, w - scrX - 38);
  const maxBin = Math.max(6, ...bins);

  for (let i = 0; i < bins.length; i++) {
    const by = topY + i * binH;
    const bw = (bins[i] / maxBin) * histMaxW;
    if (bw > 0.4) {
      ctx.fillStyle = g.hexAlpha(p.cyan, 0.65);
      ctx.fillRect(scrX + 6, by + 0.8, bw, Math.max(1.8, binH - 1.6));
      ctx.fillStyle = g.hexAlpha('#FFFFFF', clampVal(bins[i] / maxBin, 0.15, 0.9));
      ctx.fillRect(scrX - 3, by, 6, binH);
    }
  }

  // Theoretical diffraction envelope
  const sigma = 0.04 + hScale * 0.095;
  ctx.strokeStyle = g.hexAlpha(p.amber, 0.78);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i <= 72; i++) {
    const f = i / 72;
    const dy = (f - 0.5) * 2;
    const arg = (dy / Math.max(0.05, sigma)) * Math.PI * 0.85;
    const env = Math.abs(arg) < 0.001 ? 1 : Math.pow(Math.sin(arg) / arg, 2);
    const px = scrX + 6 + env * histMaxW * 0.94;
    const py = topY + f * spanY;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Active quantum particles
  for (const pt of qState.particles) {
    const px = srcX + pt.u * (scrX - srcX);
    const py = midY + pt.yNorm * (spanY * 0.5);
    const smear = pt.u > 0.36 ? 4 + hScale * 7.5 : 3 + hScale * 2;
    ctx.strokeStyle = g.hexAlpha(p.violet, 0.38);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(px, py, smear, 0, Math.PI * 2);
    ctx.stroke();
    g.drawSphere(ctx, px, py, 3.6, p.cyan, '#FFFFFF', p.violet, p, 0.85);
    if (showVectors) {
      g.drawArrow(ctx, px, py, px + 24, py + pt.vyNorm * 28, p.amber, 1.5, 5);
    }
  }

  const regime = hScale < 0.45 ? 'Klasik dar şerit' : hScale < 1.6 ? 'Belirgin dalga yayılımı' : 'Güçlü kuantum kırınımı';
  g.drawCanvasPill(ctx, 26, 22, `h = ${g.fmtTR(hScale, 2)}× · ${regime} · ${qState.hits} vuruş`, hScale > 1.5 ? p.violet : p.cyan, p);
  ctx.font = '500 10.5px "JetBrains Mono", monospace';
  ctx.fillStyle = p.ink3;
  ctx.textAlign = 'right';
  ctx.fillText('Dedektör dağılımı (Δx·Δp ≥ ħ/2)', w - 28, h - 18);
}

export function drawDenseAirScene(ctx, w, h, p, { rhoFluid, floaters, showVectors, t }, g) {
  const topY = 92;
  const botY = h - 46;
  const leftX = 58;
  const rightX = w - 42;
  const tankW = Math.max(200, rightX - leftX);
  const surfY = topY + 48;
  const depthH = botY - surfY;

  g.drawStageBackdrop(ctx, w, h, p, [
    [w * 0.5, surfY + depthH * 0.5, 290, p.cyan, clampVal(rhoFluid / 1400, 0.04, 0.24)]
  ], rhoFluid < 150);

  // Fluid fill opacity tracks density seamlessly from vacuum to dense brine
  const densNorm = clampVal(rhoFluid / 1400, 0, 1);
  if (densNorm > 0.01) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftX, surfY);
    for (let i = 0; i <= 36; i++) {
      const f = i / 36;
      const sx = leftX + f * tankW;
      const wy = surfY + Math.sin(f * Math.PI * 5 + t * 2.4) * (1.8 + densNorm * 3.5);
      ctx.lineTo(sx, wy);
    }
    ctx.lineTo(rightX, botY);
    ctx.lineTo(leftX, botY);
    ctx.closePath();
    const lg = ctx.createLinearGradient(0, surfY, 0, botY);
    lg.addColorStop(0, g.hexAlpha(p.cyan, 0.06 + densNorm * 0.26));
    lg.addColorStop(1, g.hexAlpha(p.cobalt || p.cyanDark, 0.1 + densNorm * 0.42));
    ctx.fillStyle = lg;
    ctx.fill();
    ctx.strokeStyle = g.hexAlpha(p.cyanLight, 0.25 + densNorm * 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Tank glass frame & depth ruler
  ctx.strokeStyle = p.glassEdge;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(leftX, topY);
  ctx.lineTo(leftX, botY);
  ctx.lineTo(rightX, botY);
  ctx.lineTo(rightX, topY);
  ctx.stroke();

  ctx.font = '500 10px "JetBrains Mono", monospace';
  ctx.fillStyle = p.ink3;
  ctx.textAlign = 'right';
  for (let m = 0; m <= 4; m++) {
    const gy = surfY + (m / 4) * depthH;
    ctx.strokeStyle = p.gridStrong;
    ctx.beginPath();
    ctx.moveTo(leftX - 6, gy);
    ctx.lineTo(leftX + 6, gy);
    ctx.stroke();
    ctx.fillText(`${m} m`, leftX - 10, gy + 3);
  }

  // 4 material spheres
  floaters.forEach((fl, idx) => {
    const mat = DENSE_MATERIALS[idx];
    const cx = leftX + ((idx + 0.5) / floaters.length) * tankW;
    const cy = surfY + fl.y * (depthH - mat.r - 4);
    const col = p[mat.key] || p.cyan;
    const floats = rhoFluid >= mat.rho;

    if (showVectors) {
      const gLen = clampVal(22 + Math.log10(mat.rho / 150) * 26, 22, 76);
      const fkLen = clampVal(gLen * (rhoFluid / mat.rho) * fl.subFrac, 0, 82);
      g.drawArrow(ctx, cx - 7, cy, cx - 7, cy + gLen, p.rose, 2.2, 6);
      if (fkLen > 3) g.drawArrow(ctx, cx + 7, cy, cx + 7, cy - fkLen, p.cyan, 2.2, 6);
      if (Math.abs(fl.vy) > 0.06 && rhoFluid > 10) {
        const fdLen = clampVal(Math.abs(fl.vy) * 42 * densNorm, 6, 40);
        g.drawArrow(ctx, cx, cy, cx, cy - Math.sign(fl.vy) * fdLen, p.amber, 1.8, 5);
      }
    }

    g.drawSphere(ctx, cx, cy, mat.r, col, p[`${mat.key}Light`] || '#FFFFFF', p[`${mat.key}Dark`] || p.metalDark, p, 0.8);
    ctx.font = '600 11px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = p.ink;
    ctx.textAlign = 'center';
    ctx.fillText(mat.name, cx, botY + 17);
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = floats ? p.emerald : p.ink3;
    ctx.fillText(`${mat.rho} · ${floats ? 'Yüzer' : 'Batar'}`, cx, botY + 32);
  });

  const envLabel = rhoFluid === 0 ? 'Vakum' : rhoFluid < 20 ? 'İnce hava' : rhoFluid < 350 ? 'Ağır gaz atmosferi' : rhoFluid < 960 ? 'Yağ / hafif sıvı' : rhoFluid < 1080 ? 'Su yoğunluğu' : 'Tuzlu yoğun sıvı';
  g.drawCanvasPill(ctx, 26, 22, `Ortam ρ = ${Math.round(rhoFluid)} kg/m³ · ${envLabel}`, p.cyan, p);
}

// ============================================================================
// 3. DÜELLO — Ek karşılaşmalar
// ============================================================================

export function drawAtomDuelHalf(ctx, w, h, x0, sw, p, isBohr, { targetN, t, photonFlash, collapseT }, g) {
  const cx = x0 + sw * 0.5;
  const cy = h * 0.52;
  const maxR = Math.min(sw * 0.39, h * 0.29);

  // Glowing nucleus
  g.drawSphere(ctx, cx, cy, 10, p.amber, '#FFFFFF', p.rose, p, 0.95);
  ctx.font = '700 9.5px "JetBrains Mono", monospace';
  ctx.fillStyle = '#07090F';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('+', cx, cy + 0.5);

  if (isBohr) {
    for (let n = 1; n <= 4; n++) {
      const r = maxR * (0.24 + (n - 1) * 0.25);
      const active = n === targetN;
      ctx.strokeStyle = active ? p.emerald : g.hexAlpha(p.cyan, 0.26);
      ctx.lineWidth = active ? 2.2 : 1.1;
      ctx.setLineDash(active ? [] : [4, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '500 9.5px "JetBrains Mono", monospace';
      ctx.fillStyle = active ? p.emerald : p.ink3;
      ctx.textAlign = 'left';
      ctx.fillText(`n=${n}`, cx + r + 5, cy - 2);
    }
    const rOrb = maxR * (0.24 + (targetN - 1) * 0.25);
    const omega = 3.2 / Math.pow(targetN, 0.8);
    const ang = t * omega;
    const ex = cx + Math.cos(ang) * rOrb;
    const ey = cy + Math.sin(ang) * rOrb;
    g.drawSphere(ctx, ex, ey, 6.2, p.emerald, '#FFFFFF', p.emeraldDark, p, 0.95);

    if (photonFlash > 0.02) {
      const f = 1 - photonFlash;
      const sx = ex + Math.cos(ang) * (12 + f * 72);
      const sy = ey + Math.sin(ang) * (12 + f * 72);
      const tx = sx + Math.cos(ang) * 44;
      const ty = sy + Math.sin(ang) * 44;
      drawWavyPhoton(ctx, sx, sy, tx, ty, 6, 4, p.amber);
    }

    const energy = -13.6 / (targetN * targetN);
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillStyle = p.emerald;
    ctx.textAlign = 'center';
    ctx.fillText(`Kararlı yörünge · E${targetN} = ${g.fmtTR(energy, 2)} eV`, cx, h - 38);
  } else {
    const cycle = (collapseT % 3.2) / 3.2;
    const alive = cycle < 0.84;
    const frac = alive ? 1 - cycle / 0.84 : 0;
    const pts = [];
    for (let i = 0; i <= 70; i++) {
      const u = (i / 70) * (1 - frac);
      const r = maxR * (0.94 * (1 - u) + 0.08 * u);
      const a = u * Math.PI * 10;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    if (pts.length > 2) g.drawTaperedTrail(ctx, pts, p.rose, 2.2, p);
    if (alive) {
      const last = pts[pts.length - 1] || [cx + maxR * 0.94, cy];
      g.drawSphere(ctx, last[0], last[1], 6, p.rose, '#FFFFFF', p.roseDark, p, 0.9);
      const outAng = Math.atan2(last[1] - cy, last[0] - cx) + 0.5;
      drawWavyPhoton(
        ctx,
        last[0],
        last[1],
        last[0] + Math.cos(outAng) * 34,
        last[1] + Math.sin(outAng) * 34,
        4.5,
        3,
        g.hexAlpha(p.rose, 0.8)
      );
    } else {
      const burst = (cycle - 0.84) / 0.16;
      g.drawRipple(ctx, cx, cy, 12 + burst * 48, p.rose, 1 - burst, p);
    }
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillStyle = p.rose;
    ctx.textAlign = 'center';
    ctx.fillText(alive ? 'Sürekli ışıma · Enerji kaybı' : 'Çekirdeğe çöküş (~10⁻¹¹ s)', cx, h - 38);
  }
}

export function drawOrbitsDuelHalf(ctx, w, h, x0, sw, p, isKepler, { ecc, t }, g) {
  const cx = x0 + sw * 0.5;
  const cy = h * 0.52;
  const baseR = Math.min(sw * 0.37, h * 0.27);

  if (isKepler) {
    const e = clampVal(ecc, 0, 0.68);
    const a = baseR;
    const b = a * Math.sqrt(1 - e * e);
    const c = a * e;
    const sunX = cx - c;

    const posAtM = (M) => {
      let E = M;
      for (let i = 0; i < 4; i++) E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      return [cx + a * Math.cos(E), cy + b * Math.sin(E)];
    };

    // Two equal-time Kepler swept areas (ΔM = 0.55 rad each)
    const drawSector = (mStart, mEnd, col) => {
      ctx.beginPath();
      ctx.moveTo(sunX, cy);
      for (let i = 0; i <= 18; i++) {
        const [px, py] = posAtM(mStart + (i / 18) * (mEnd - mStart));
        ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = g.hexAlpha(col, p.isDark ? 0.26 : 0.2);
      ctx.fill();
    };
    drawSector(-0.28, 0.28, p.emerald);
    drawSector(Math.PI - 0.28, Math.PI + 0.28, p.cyan);

    // Ellipse track
    ctx.strokeStyle = g.hexAlpha(p.emerald, 0.72);
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, a, b, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Sun at focus
    g.drawSphere(ctx, sunX, cy, 12, p.amber, '#FFFFFF', p.amberDark, p, 1);

    // Planet moving strictly via Kepler's equation
    const [px, py] = posAtM((t * 1.15) % (Math.PI * 2));
    ctx.strokeStyle = g.hexAlpha(p.emerald, 0.35);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(sunX, cy);
    ctx.lineTo(px, py);
    ctx.stroke();
    g.drawSphere(ctx, px, py, 7, p.emerald, '#FFFFFF', p.emeraldDark, p, 0.9);

    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillStyle = p.emerald;
    ctx.textAlign = 'center';
    ctx.fillText(`Tek elips · Eşit sürede eşit alan (e = ${g.fmtTR(e, 2)})`, cx, h - 38);
  } else {
    const defR = baseR * 0.68;
    const epiR = baseR * (0.18 + ecc * 0.34);
    ctx.strokeStyle = g.hexAlpha(p.ink3, 0.35);
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, defR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Full retrograde epicycle curve trail
    ctx.strokeStyle = g.hexAlpha(p.rose, 0.55);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= 180; i++) {
      const a1 = (i / 180) * Math.PI * 2;
      const a2 = a1 * 5;
      const lx = cx + Math.cos(a1) * defR + Math.cos(a2) * epiR;
      const ly = cy + Math.sin(a1) * defR + Math.sin(a2) * epiR;
      if (i === 0) ctx.moveTo(lx, ly);
      else ctx.lineTo(lx, ly);
    }
    ctx.stroke();

    const a1 = t * 0.72;
    const a2 = a1 * 5;
    const ex = cx + Math.cos(a1) * defR;
    const ey = cy + Math.sin(a1) * defR;
    const px = ex + Math.cos(a2) * epiR;
    const py = ey + Math.sin(a2) * epiR;

    ctx.strokeStyle = g.hexAlpha(p.amber, 0.65);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(ex, ey, epiR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(ex, ey);
    ctx.lineTo(px, py);
    ctx.stroke();

    // Fixed Earth at center
    g.drawSphere(ctx, cx, cy, 11, p.cyan, '#FFFFFF', p.cyanDark, p, 0.9);
    g.drawSphere(ctx, px, py, 6.8, p.rose, '#FFFFFF', p.roseDark, p, 0.9);

    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillStyle = p.rose;
    ctx.textAlign = 'center';
    ctx.fillText('Dünya merkezli · İç içe episikl ilmekleri', cx, h - 38);
  }
}

export function drawBuoyancyDuelHalf(ctx, w, h, x0, sw, p, isArchimedes, { rhoLiquid, t }, g) {
  const pad = 28;
  const tx = x0 + pad;
  const tw = Math.max(120, sw - pad * 2);
  const topY = 104;
  const botY = h - 72;
  const surfY = topY + 46;

  // Fluid body
  ctx.fillStyle = g.hexAlpha(p.cyan, p.isDark ? 0.24 : 0.18);
  ctx.fillRect(tx, surfY, tw, botY - surfY);
  ctx.strokeStyle = p.cyanLight;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tx, surfY);
  for (let i = 0; i <= 20; i++) {
    ctx.lineTo(tx + (i / 20) * tw, surfY + Math.sin(i * 0.7 + t * 2.4) * 2.2);
  }
  ctx.stroke();

  ctx.strokeStyle = p.glassEdge;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tx, topY);
  ctx.lineTo(tx, botY);
  ctx.lineTo(tx + tw, botY);
  ctx.lineTo(tx + tw, topY);
  ctx.stroke();

  const items = [
    { name: 'Tahta', mass: '0,7 kg', rhoEff: 0.70, xFrac: 0.2, kind: 'wood' },
    { name: 'Çelik bilye', mass: '1,2 kg', rhoEff: 7.80, xFrac: 0.5, kind: 'sphere' },
    { name: 'Çelik tekne', mass: '4,5 kg', rhoEff: 0.85, xFrac: 0.8, kind: 'hull' }
  ];

  for (const it of items) {
    const cx = tx + it.xFrac * tw;
    const floats = isArchimedes ? rhoLiquid >= it.rhoEff : it.kind === 'wood';
    const subDepth = floats ? clampVal((it.rhoEff / rhoLiquid) * 22, 7, 22) : botY - surfY - 18;
    const bob = floats ? Math.sin(t * 2.6 + it.xFrac * 5) * 2.4 : 0;
    const cy = surfY + subDepth + bob;

    if (it.kind === 'wood') {
      g.drawRoundRect(ctx, cx - 18, cy - 14, 36, 26, 4);
      ctx.fillStyle = p.amber;
      ctx.fill();
    } else if (it.kind === 'sphere') {
      g.drawSphere(ctx, cx, cy, 13, p.metal, '#FFFFFF', p.metalDark, p, 0.7);
    } else {
      ctx.beginPath();
      ctx.moveTo(cx - 28, cy - 12);
      ctx.lineTo(cx + 28, cy - 12);
      ctx.lineTo(cx + 18, cy + 12);
      ctx.lineTo(cx - 18, cy + 12);
      ctx.closePath();
      ctx.fillStyle = isArchimedes ? p.emerald : p.rose;
      ctx.fill();
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    if (isArchimedes) {
      g.drawArrow(ctx, cx + 10, cy, cx + 10, cy - (floats ? 30 : 12), p.cyan, 1.8, 5);
      g.drawArrow(ctx, cx - 10, cy, cx - 10, cy + 28, p.rose, 1.8, 5);
    }
    ctx.font = '600 10px "Outfit", system-ui, sans-serif';
    ctx.fillStyle = p.ink;
    ctx.textAlign = 'center';
    ctx.fillText(it.name, cx, botY + 16);
    ctx.font = '500 9px "JetBrains Mono", monospace';
    ctx.fillStyle = p.ink3;
    ctx.fillText(it.mass, cx, botY + 29);
  }

  ctx.font = '500 10.5px "JetBrains Mono", monospace';
  ctx.fillStyle = isArchimedes ? p.emerald : p.rose;
  ctx.textAlign = 'center';
  ctx.fillText(
    isArchimedes ? `Ortalama ρ ≤ ${g.fmtTR(rhoLiquid, 2)} g/cm³ → Yüzer` : '“4,5 kg tekne ağır, kesin batar”',
    tx + tw * 0.5,
    topY - 12
  );
}

// ============================================================================
// 4. VAKA ÇÖZ — Ek vaka sahneleri
// ============================================================================

export function drawDensityCase(ctx, w, h, p, { state, immerseFrac, reveal }, g) {
  const metal = state.target;
  const vol = state.volCm3;
  const grav = 9.81;
  const massKg = (metal.rho * vol) / 1000;
  const weightN = massKg * grav;
  const dispCm3 = vol * immerseFrac;
  const fkN = (dispCm3 / 1000) * 1.0 * grav;
  const tensionN = Math.max(0, weightN - fkN);

  g.drawStageBackdrop(ctx, w, h, p, [
    [w * 0.42, h * 0.56, 240, p.cyan, 0.14]
  ]);

  const cx = w * 0.36;
  const cylW = 148;
  const cylTop = h * 0.42;
  const cylBot = h - 54;
  const cylH = cylBot - cylTop;
  const baseLevel = cylBot - cylH * 0.48;
  const risePx = (dispCm3 / 150) * (cylH * 0.38);
  const waterY = baseLevel - risePx;

  // Ceiling + digital spring dynamometer
  g.drawRoundRect(ctx, cx - 44, 62, 88, 54, 10);
  ctx.fillStyle = p.scopeBg;
  ctx.fill();
  ctx.strokeStyle = p.amber;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillStyle = p.amber;
  ctx.textAlign = 'center';
  ctx.fillText(`${g.fmtTR(tensionN, 2)} N`, cx, 93);
  ctx.font = '500 9.5px "Outfit", system-ui, sans-serif';
  ctx.fillStyle = p.ink3;
  ctx.fillText('Dinamometre', cx, 109);

  // Suspension block position
  const blockH = 54;
  const blockW = 58;
  const topBlockY = cylTop - blockH - 18;
  const subBlockY = baseLevel + 24;
  const by = topBlockY + immerseFrac * (subBlockY - topBlockY);

  // Cord
  ctx.strokeStyle = p.metal;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, 116);
  ctx.lineTo(cx, by);
  ctx.stroke();

  // Graduated water cylinder background fluid
  ctx.fillStyle = g.hexAlpha(p.cyan, p.isDark ? 0.25 : 0.19);
  ctx.fillRect(cx - cylW * 0.5, waterY, cylW, cylBot - waterY);
  ctx.strokeStyle = p.cyanLight;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - cylW * 0.5, waterY);
  ctx.lineTo(cx + cylW * 0.5, waterY);
  ctx.stroke();

  // Mystery metal block
  g.drawRoundRect(ctx, cx - blockW * 0.5, by, blockW, blockH, 6);
  ctx.fillStyle = reveal > 0.3 ? metal.color : p.metalDark;
  ctx.fill();
  ctx.strokeStyle = reveal > 0.3 ? metal.light : p.borderStrong;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(reveal > 0.4 ? `${g.fmtTR(metal.rho, 1)}` : '?', cx, by + blockH * 0.5 + 5);

  // Glass outline + mL ticks
  ctx.strokeStyle = p.glassEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - cylW * 0.5, cylTop);
  ctx.lineTo(cx - cylW * 0.5, cylBot);
  ctx.lineTo(cx + cylW * 0.5, cylBot);
  ctx.lineTo(cx + cylW * 0.5, cylTop);
  ctx.stroke();

  ctx.font = '500 9.5px "JetBrains Mono", monospace';
  ctx.fillStyle = p.ink3;
  ctx.textAlign = 'right';
  for (let i = 0; i <= 5; i++) {
    const ml = 100 + i * 30;
    const ty = baseLevel - ((i * 30) / 150) * (cylH * 0.38);
    if (ty < cylTop + 8) continue;
    ctx.strokeStyle = p.gridStrong;
    ctx.beginPath();
    ctx.moveTo(cx - cylW * 0.5, ty);
    ctx.lineTo(cx - cylW * 0.5 + 10, ty);
    ctx.stroke();
    ctx.fillText(`${ml} mL`, cx - cylW * 0.5 - 8, ty + 3);
  }

  // Right data board
  const bx = Math.max(cx + cylW * 0.5 + 34, w * 0.58);
  const bw = Math.min(260, w - bx - 28);
  if (bw > 130) {
    const cardY = h * 0.28;
    g.drawRoundRect(ctx, bx, cardY, bw, 198, 12);
    ctx.fillStyle = p.scopeBg;
    ctx.fill();
    ctx.strokeStyle = p.borderStrong;
    ctx.stroke();
    const rows = [
      ['Havadaki ağırlık G', `${g.fmtTR(weightN, 2)} N`, p.ink],
      ['Anlık ip gerilimi T', `${g.fmtTR(tensionN, 2)} N`, p.amber],
      ['Kaldırma kuvveti Fₖ', `${g.fmtTR(fkN, 2)} N`, p.cyan],
      ['Taşan hacim ΔV', `${g.fmtTR(dispCm3, 0)} cm³`, p.emerald],
      ['Sıvı seviyesi', `${g.fmtTR(100 + dispCm3, 0)} mL`, p.ink2]
    ];
    rows.forEach(([k, v, c], idx) => {
      const ry = cardY + 34 + idx * 34;
      ctx.font = '400 11px "Outfit", system-ui, sans-serif';
      ctx.fillStyle = p.ink3;
      ctx.textAlign = 'left';
      ctx.fillText(k, bx + 16, ry);
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillStyle = c;
      ctx.textAlign = 'right';
      ctx.fillText(v, bx + bw - 16, ry);
    });
  }

  g.drawCanvasPill(
    ctx,
    26,
    22,
    state.chosen ? `Açıldı · ${metal.name} (${g.fmtTR(metal.rho, 1)} g/cm³)` : `Daldırma oranı: %${Math.round(immerseFrac * 100)}`,
    p.cyan,
    p
  );
}

export function drawHalfLifeCase(ctx, w, h, p, { state, probeTime, samples, reveal }, g) {
  g.drawStageBackdrop(ctx, w, h, p, [
    [w * 0.28, h * 0.5, 220, p.emerald, 0.12],
    [w * 0.72, h * 0.5, 220, p.cyan, 0.11]
  ]);

  const remain = 1000 * Math.pow(0.5, probeTime / state.halfLife);
  const aliveCount = Math.round(remain / 10);

  // Left 10x10 isotope matrix
  const gridSize = clampVal(Math.min(w * 0.34, h * 0.52), 150, 250);
  const gx = 42;
  const gy = (h - gridSize) * 0.5 + 8;
  g.drawRoundRect(ctx, gx - 12, gy - 12, gridSize + 24, gridSize + 24, 12);
  ctx.fillStyle = p.scopeBg;
  ctx.fill();
  ctx.strokeStyle = p.borderStrong;
  ctx.stroke();

  const cell = gridSize / 10;
  for (let i = 0; i < 100; i++) {
    const col = i % 10;
    const row = Math.floor(i / 10);
    const rank = (i * 37 + 13) % 100;
    const alive = rank < aliveCount;
    const cx = gx + (col + 0.5) * cell;
    const cy = gy + (row + 0.5) * cell;
    ctx.fillStyle = alive ? p.emerald : g.hexAlpha(p.ink3, 0.24);
    ctx.beginPath();
    ctx.arc(cx, cy, cell * (alive ? 0.34 : 0.22), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = '600 11.5px "JetBrains Mono", monospace';
  ctx.fillStyle = p.emerald;
  ctx.textAlign = 'center';
  ctx.fillText(`t = ${g.fmtTR(probeTime, 1)} sa  →  N = ${Math.round(remain)} / 1000`, gx + gridSize * 0.5, gy + gridSize + 30);

  // Right decay curve plot
  const px = gx + gridSize + 48;
  const pw = Math.max(150, w - px - 34);
  const py = gy - 10;
  const ph = gridSize + 20;
  g.drawRoundRect(ctx, px, py, pw, ph, 12);
  ctx.fillStyle = p.scopeBg;
  ctx.fill();
  ctx.strokeStyle = p.borderStrong;
  ctx.stroke();

  const maxT = 16;
  const toX = (tv) => px + 28 + (tv / maxT) * (pw - 44);
  const toY = (nv) => py + ph - 26 - (nv / 1000) * (ph - 48);

  // Half-line guide (N = 500 and N = 250)
  for (const lvl of [500, 250]) {
    const ly = toY(lvl);
    ctx.strokeStyle = g.hexAlpha(p.amber, lvl === 500 ? 0.45 : 0.24);
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(px + 26, ly);
    ctx.lineTo(px + pw - 16, ly);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '500 9px "JetBrains Mono", monospace';
    ctx.fillStyle = p.amber;
    ctx.textAlign = 'left';
    ctx.fillText(String(lvl), px + 6, ly + 3);
  }

  // Reveal full curve once chosen
  if (reveal > 0.1) {
    ctx.strokeStyle = g.hexAlpha(p.emerald, reveal * 0.85);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const tv = (i / 64) * maxT;
      const nv = 1000 * Math.pow(0.5, tv / state.halfLife);
      if (i === 0) ctx.moveTo(toX(tv), toY(nv));
      else ctx.lineTo(toX(tv), toY(nv));
    }
    ctx.stroke();
  }

  // Logged measurement points
  for (const s of samples) {
    g.drawSphere(ctx, toX(s.t), toY(s.n), 5.2, p.cyan, '#FFFFFF', p.cyanDark, p, 0.85);
  }
  // Live probe marker
  g.drawSphere(ctx, toX(probeTime), toY(remain), 6.2, p.amber, '#FFFFFF', p.amberDark, p, 0.9);

  ctx.font = '500 9.5px "JetBrains Mono", monospace';
  ctx.fillStyle = p.ink3;
  ctx.textAlign = 'center';
  for (let hr = 0; hr <= 16; hr += 4) {
    ctx.fillText(`${hr}s`, toX(hr), py + ph - 9);
  }

  g.drawCanvasPill(
    ctx,
    26,
    22,
    state.chosen ? `Açıldı · t₁/₂ = ${state.halfLife} saat` : 'Radyoaktif bozunma sayacı',
    p.emerald,
    p
  );
}

export function drawSpringCase(ctx, w, h, p, { state, probeMass, springPhase, samples, reveal }, g) {
  const grav = 9.81;
  const k = state.k;
  const forceN = probeMass * grav;
  const xEq = forceN / k; // meters
  const wobble = Math.sin(springPhase * 7.5) * Math.exp(-springPhase * 2.2) * 0.04;
  const xCur = Math.max(0.01, xEq + wobble);
  const period = 2 * Math.PI * Math.sqrt(probeMass / k);

  g.drawStageBackdrop(ctx, w, h, p, [
    [w * 0.30, h * 0.52, 220, p.amber, 0.12]
  ]);

  const sx = w * 0.28;
  const ceilY = 80;
  const restLen = 78;
  const ppm = clampVal((h - 240) / 1.8, 120, 210);
  const bobY = clampVal(ceilY + restLen + xCur * ppm, ceilY + restLen + 10, h - 68);

  // Ceiling bar
  ctx.fillStyle = p.metal;
  ctx.fillRect(sx - 66, ceilY - 8, 132, 8);
  g.drawHelicalSpring(ctx, sx, ceilY, bobY - 22, 11, 18, p.copper || p.amber, p.amberLight || '#FFFFFF', p.amberDark || p.metalDark, p);

  // Unloaded zero reference tick
  const zeroY = ceilY + restLen;
  ctx.strokeStyle = g.hexAlpha(p.cyan, 0.55);
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(sx - 58, zeroY);
  ctx.lineTo(sx + 68, zeroY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Vertical ruler beside spring
  const rx = sx + 68;
  ctx.strokeStyle = p.borderStrong;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(rx, zeroY);
  ctx.lineTo(rx, h - 56);
  ctx.stroke();
  ctx.font = '500 9.5px "JetBrains Mono", monospace';
  ctx.fillStyle = p.ink3;
  ctx.textAlign = 'left';
  for (let cm = 0; cm <= 160; cm += 20) {
    const ty = zeroY + (cm / 100) * ppm;
    if (ty > h - 58) break;
    ctx.beginPath();
    ctx.moveTo(rx, ty);
    ctx.lineTo(rx + 8, ty);
    ctx.stroke();
    ctx.fillText(`${cm} cm`, rx + 12, ty + 3);
  }

  // Hanging calibrated weight block
  const bw = 42 + probeMass * 5;
  g.drawRoundRect(ctx, sx - bw * 0.5, bobY - 22, bw, 44, 7);
  ctx.fillStyle = p.amber;
  ctx.fill();
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.font = '700 11.5px "JetBrains Mono", monospace';
  ctx.fillStyle = '#07090F';
  ctx.textAlign = 'center';
  ctx.fillText(`${g.fmtTR(probeMass, 1)} kg`, sx, bobY + 4);

  // Right F-x Hooke graph
  const gx = Math.max(rx + 74, w * 0.54);
  const gw = Math.max(150, w - gx - 32);
  const gy = 98;
  const gh = clampVal(h * 0.56, 170, 270);
  g.drawRoundRect(ctx, gx, gy, gw, gh, 12);
  ctx.fillStyle = p.scopeBg;
  ctx.fill();
  ctx.strokeStyle = p.borderStrong;
  ctx.stroke();

  const maxX = 1.6;
  const maxF = 42;
  const toX = (xv) => gx + 32 + clampVal(xv / maxX, 0, 1) * (gw - 48);
  const toY = (fv) => gy + gh - 28 - clampVal(fv / maxF, 0, 1) * (gh - 48);

  if (reveal > 0.1) {
    ctx.strokeStyle = g.hexAlpha(p.emerald, reveal * 0.88);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    const endX = Math.min(maxX, maxF / k);
    ctx.lineTo(toX(endX), toY(endX * k));
    ctx.stroke();
  }
  for (const s of samples) {
    g.drawSphere(ctx, toX(s.x), toY(s.f), 5.2, p.cyan, '#FFFFFF', p.cyanDark, p, 0.85);
  }
  g.drawSphere(ctx, toX(xEq), toY(forceN), 6.2, p.amber, '#FFFFFF', p.amberDark, p, 0.9);

  ctx.font = '500 10px "JetBrains Mono", monospace';
  ctx.fillStyle = p.ink2;
  ctx.textAlign = 'center';
  ctx.fillText(`F = ${g.fmtTR(forceN, 1)} N  ·  x = ${g.fmtTR(xEq * 100, 1)} cm  ·  T = ${g.fmtTR(period, 2)} s`, gx + gw * 0.5, gy + gh + 24);
  ctx.fillStyle = p.ink3;
  ctx.fillText('Hooke grafiği: F (N) – x (m)', gx + gw * 0.5, gy + 18);

  g.drawCanvasPill(
    ctx,
    26,
    22,
    state.chosen ? `Açıldı · k = ${k} N/m` : 'Hooke yasası yay düzeneği',
    p.amber,
    p
  );
}

function clampVal(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
