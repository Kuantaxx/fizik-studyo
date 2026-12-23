/**
 * TYMM 10. Sınıf Fizik — 3. Tema: Elektrik
 * Simülasyonlar: FİZ.10.3.1, FİZ.10.3.3, FİZ.10.3.5
 */
import { clamp, fmt } from '../../core/math.js';
import { PALETTE, drawRichText } from '../../core/canvas2d.js';

/** Helper: draw crisp studio insulated circuit wire polyline with soft shadow & top glint */
function drawWire(lab, pts, color = null, width = 3) {
  const ctx = lab.ctx;
  const strokeCol = color || lab.colors.metal;
  const trace = (oy = 0) => {
    ctx.beginPath();
    pts.forEach(([wx, wy], i) => {
      const p = lab.toScreen(wx, wy);
      if (i === 0) ctx.moveTo(p.x, p.y + oy);
      else ctx.lineTo(p.x, p.y + oy);
    });
  };
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (width >= 4.5) {
    ctx.strokeStyle = lab.isDark ? 'rgba(0, 0, 0, 0.36)' : 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = width + 1.5;
    trace(2.2);
    ctx.stroke();
  }
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = width;
  trace(0);
  ctx.stroke();
  if (width >= 3.2 && strokeCol !== lab.colors.metal) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = Math.max(0.8, width * 0.26);
    trace(-width * 0.18);
    ctx.stroke();
  }
  ctx.restore();
}

function drawConstrictedPipe(lab, left, right, top, bottom, resistance, phase, flowing, color) {
  const { ctx, scale } = lab;
  const a = lab.toScreen(left, top);
  const b = lab.toScreen(right, bottom);
  const center = (a.x + b.x) / 2;
  const bore = scale * 0.255;
  const throat = bore * (0.75 - 0.48 * (resistance - 2) / 10);
  const corner = scale * 0.30;
  const taper = scale * 1.23;
  const neck = scale * 0.38;

  function outline(half, waist) {
    // Both surfaces follow the same path, so the pipe wall and the visible bore narrow together.
    for (const side of [-1, 1]) {
      const leftEdge = a.x + side * half;
      const rightEdge = b.x - side * half;
      const topEdge = a.y + side * half;
      const bottomEdge = b.y - side * half;
      const narrowEdge = a.y + side * waist;
      ctx.moveTo(a.x + corner, topEdge);
      ctx.lineTo(center - taper, topEdge);
      ctx.bezierCurveTo(center - taper * 0.70, topEdge, center - neck * 1.45, narrowEdge, center - neck, narrowEdge);
      ctx.lineTo(center + neck, narrowEdge);
      ctx.bezierCurveTo(center + neck * 1.45, narrowEdge, center + taper * 0.70, topEdge, center + taper, topEdge);
      ctx.lineTo(b.x - corner, topEdge);
      ctx.quadraticCurveTo(rightEdge, topEdge, rightEdge, a.y + corner);
      ctx.lineTo(rightEdge, b.y - corner);
      ctx.quadraticCurveTo(rightEdge, bottomEdge, b.x - corner, bottomEdge);
      ctx.lineTo(a.x + corner, bottomEdge);
      ctx.quadraticCurveTo(leftEdge, bottomEdge, leftEdge, b.y - corner);
      ctx.lineTo(leftEdge, a.y + corner);
      ctx.quadraticCurveTo(leftEdge, topEdge, a.x + corner, topEdge);
      ctx.closePath();
    }
  }

  ctx.save();
  const wall = Math.max(1.2, scale * 0.05);
  ctx.beginPath();
  outline(bore + wall, throat + wall);
  ctx.fillStyle = lab.isDark ? '#a5c6d3' : '#284b5d';
  ctx.fill('evenodd');

  ctx.beginPath();
  outline(bore, throat);
  ctx.clip('evenodd');
  ctx.fillStyle = lab.isDark ? '#165675' : '#8dd2ee';
  ctx.fillRect(a.x - bore, a.y - bore, b.x - a.x + bore * 2, b.y - a.y + bore * 2);
  const sheen = ctx.createLinearGradient(0, a.y - bore, 0, a.y + bore);
  sheen.addColorStop(0, 'rgba(255,255,255,0.64)');
  sheen.addColorStop(0.55, 'rgba(255,255,255,0.10)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(a.x, a.y - bore, b.x - a.x, bore * 2);
  if (flowing) {
    const centerWorld = (left + right) / 2;
    const taperWorld = taper / scale;
    const neckWorld = neck / scale;
    const topSections = Array.from({ length: 17 }, (_, i) => [
      centerWorld + taperWorld * (i / 8 - 1), top
    ]);
    const loop = [[left, bottom], [left, top], ...topSections, [right, top], [right, bottom], [left, bottom]];
    const areaRatio = (x, y) => {
      if (y !== top) return 1;
      const t = clamp((Math.abs(x - centerWorld) - neckWorld) / (taperWorld - neckWorld), 0, 1);
      const radiusRatio = throat / bore + (1 - throat / bore) * t * t * (3 - 2 * t);
      return radiusRatio ** 2;
    };
    // The same volume per second passes every cross-section. Markers traverse the narrow bore faster.
    drawCurrentDots(lab, loop, phase, 0.52, color, clamp(throat * 0.64, 0.8, 2.8), areaRatio);
  }
  ctx.restore();

  return { x: center, y: a.y, halfWidth: throat + wall };
}

/** Helper: draw glowing current carrier dots moving smoothly along a polyline */
function drawCurrentDots(lab, pts, phase, spacingWorld = 0.85, color = PALETTE.amber, radius = 3.8, travelWeightAt = null) {
  const ctx = lab.ctx;
  // Compute segment lengths
  const segs = [];
  let totalLen = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const distance = Math.hypot(x2 - x1, y2 - y1);
    const len = travelWeightAt ? distance * travelWeightAt((x1 + x2) / 2, (y1 + y2) / 2) : distance;
    if (len > 1e-4) {
      segs.push({ x1, y1, x2, y2, len, start: totalLen });
      totalLen += len;
    }
  }
  if (totalLen < 1e-3) return;

  const offset = ((phase % spacingWorld) + spacingWorld) % spacingWorld;
  ctx.save();
  for (let d = offset; d < totalLen; d += spacingWorld) {
    // Find segment containing d
    for (const s of segs) {
      if (d >= s.start && d <= s.start + s.len) {
        const u = (d - s.start) / s.len;
        const wx = s.x1 + (s.x2 - s.x1) * u;
        const wy = s.y1 + (s.y2 - s.y1) * u;
        const sp = lab.toScreen(wx, wy);

        ctx.fillStyle = color;
        ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, radius * 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.96;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(sp.x - radius * 0.18, sp.y - radius * 0.18, Math.max(0.7, radius * 0.44), 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
  }
  ctx.restore();
}

/** Helper: realistic 3D cylindrical DC battery pack centered at (wx, wy) with red + cap on top, dark − cap on bottom */
function drawBatteryV(lab, wx, wy, voltageLabel, voltageVal = null, reversed = false) {
  const ctx = lab.ctx;
  const pTop = lab.toScreen(wx, wy + 0.72);
  const pBot = lab.toScreen(wx, wy - 0.72);
  const h = Math.max(46, pBot.y - pTop.y);
  const w = Math.max(28, h * 0.50);
  const cx = pTop.x;
  const topY = (pTop.y + pBot.y) * 0.5 - h * 0.5;
  const botY = topY + h;

  ctx.save();
  if (reversed) {
    ctx.translate(0, topY + botY);
    ctx.scale(1, -1);
  }
  // Soft drop shadow behind battery body
  ctx.shadowColor = 'rgba(0, 0, 0, 0.30)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;

  // Main cylindrical body (charcoal-black lower casing + metallic copper-gold upper band)
  const bodyGrad = ctx.createLinearGradient(cx - w * 0.5, 0, cx + w * 0.5, 0);
  bodyGrad.addColorStop(0, '#0f172a');
  bodyGrad.addColorStop(0.26, '#334155');
  bodyGrad.addColorStop(0.44, '#475569');
  bodyGrad.addColorStop(0.76, '#1e293b');
  bodyGrad.addColorStop(1, '#09090b');
  ctx.fillStyle = bodyGrad;
  lab._roundRect(ctx, cx - w * 0.5, topY + 6, w, h - 12, 5);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Metallic copper-amber upper collar (classic lab cell visual cue)
  const copGrad = ctx.createLinearGradient(cx - w * 0.5, 0, cx + w * 0.5, 0);
  copGrad.addColorStop(0, '#78350f');
  copGrad.addColorStop(0.28, '#f59e0b');
  copGrad.addColorStop(0.48, '#fde68a');
  copGrad.addColorStop(0.8, '#b45309');
  copGrad.addColorStop(1, '#451a03');
  ctx.fillStyle = copGrad;
  ctx.fillRect(cx - w * 0.5 + 1, topY + 7, w - 2, (h - 14) * 0.34);

  // Subtle rim outline
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.2;
  lab._roundRect(ctx, cx - w * 0.5, topY + 6, w, h - 12, 5);
  ctx.stroke();

  // Red (+) terminal cap & brass button contact at top
  const capW = w * 0.52;
  ctx.fillStyle = PALETTE.red;
  lab._roundRect(ctx, cx - capW * 0.5, topY, capW, 8, 2.5);
  ctx.fill();
  ctx.strokeStyle = '#fecaca';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Dark/slate (−) terminal cap at bottom
  ctx.fillStyle = '#1e293b';
  lab._roundRect(ctx, cx - capW * 0.5, botY - 8, capW, 8, 2.5);
  ctx.fill();
  ctx.strokeStyle = PALETTE.blue;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Crisp + and − polarity markings on casing
  const compactBat = h < 66;
  ctx.font = `800 ${compactBat ? 9.5 : 12}px "Inter", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#451a03';
  ctx.fillText('+', cx, topY + 7 + (h - 14) * 0.17);
  ctx.fillStyle = '#93c5fd';
  ctx.fillText('−', cx, botY - (compactBat ? 10.5 : 15));

  // Integrated voltage badge on dark lower casing
  if (voltageVal !== null) {
    const badgeH = compactBat ? 11 : 15;
    const badgeY = compactBat ? topY + h * 0.39 : topY + h * 0.46;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    lab._roundRect(ctx, cx - w * 0.44, badgeY, w * 0.88, badgeH, 3);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${compactBat ? 7.8 : 9.5}px "JetBrains Mono", monospace`;
    ctx.fillText(`${fmt(voltageVal, 0)}V`, cx, badgeY + badgeH * 0.52);
  }
  ctx.restore();

  if (voltageLabel) {
    lab.queueLabel(voltageLabel, wx - 1.15, wy, { color: PALETTE.red });
  }
}

function batteryPack(connection, resistance, cellCount = 2) {
  const n = Math.round(clamp(Number(cellCount) || 2, 2, 4));
  const parallel = connection === 'parallel';
  const opposed = connection === 'seriesOpposed';
  const voltage = opposed ? (n - 2) * 1.5 : parallel ? 1.5 : n * 1.5;
  const current = voltage / resistance;
  const cellCurrent = parallel ? current / n : current;
  return { n, parallel, opposed, voltage, current, cellCurrent, hours: cellCurrent > 0 ? 2 / cellCurrent : null };
}

const RESISTOR_BAND_COLORS = [
  '#18181b', // 0 black
  '#78350f', // 1 brown
  '#dc2626', // 2 red
  '#ea580c', // 3 orange
  '#eab308', // 4 yellow
  '#16a34a', // 5 green
  '#2563eb', // 6 blue
  '#7c3aed', // 7 violet
  '#64748b', // 8 grey
  '#f8fafc'  // 9 white
];

/** Helper: realistic ceramic axial resistor with IEC color bands centered at (wx, wy) */
function drawResistorH(lab, wx, wy, wWorld = 2.0, heatGlow = 0, label = 'R', ohmVal = 10) {
  const ctx = lab.ctx;
  const p1 = lab.toScreen(wx - wWorld * 0.5, wy);
  const p2 = lab.toScreen(wx + wWorld * 0.5, wy);
  const span = p2.x - p1.x;
  const bodyLen = span * 0.72;
  const bodyX = (p1.x + p2.x) * 0.5 - bodyLen * 0.5;
  const bodyH = clamp(span * 0.24, 18, 28);
  const cy = p1.y;

  // Compute authentic 4-band resistor color codes from ohmVal
  const rInt = Math.max(1, Math.round(ohmVal));
  const str = String(rInt);
  let d1 = 1, d2 = 0, mult = 0;
  if (rInt < 10) {
    d1 = 0;
    d2 = rInt;
    mult = 0;
  } else {
    d1 = Number(str[0]) || 1;
    d2 = Number(str[1]) || 0;
    mult = Math.max(0, str.length - 2);
  }
  const bands = [
    RESISTOR_BAND_COLORS[d1 % 10],
    RESISTOR_BAND_COLORS[d2 % 10],
    RESISTOR_BAND_COLORS[mult % 10],
    '#d97706' // gold ±5% tolerance band
  ];

  ctx.save();
  // Tinned metallic axial lead wires
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(p1.x, cy);
  ctx.lineTo(p2.x, cy);
  ctx.stroke();

  // Warm infrared Joule heat glow halo when dissipating power
  if (heatGlow > 0.05) {
    ctx.strokeStyle = PALETTE.orange;
    ctx.globalAlpha = clamp(heatGlow * 0.55, 0, 0.65);
    ctx.lineWidth = bodyH + 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bodyX + 6, cy);
    ctx.lineTo(bodyX + bodyLen - 6, cy);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // 3D cylindrical tan/beige ceramic resistor body with slight dog-bone end caps
  const cerGrad = ctx.createLinearGradient(0, cy - bodyH * 0.5, 0, cy + bodyH * 0.5);
  cerGrad.addColorStop(0, heatGlow > 0.45 ? '#fed7aa' : '#fef3c7');
  cerGrad.addColorStop(0.28, heatGlow > 0.45 ? '#fdba74' : '#e7d5b5');
  cerGrad.addColorStop(0.75, heatGlow > 0.45 ? '#c2410c' : '#b89f78');
  cerGrad.addColorStop(1, '#785a32');

  ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = cerGrad;

  // Main ceramic barrel
  lab._roundRect(ctx, bodyX + bodyLen * 0.14, cy - bodyH * 0.42, bodyLen * 0.72, bodyH * 0.84, 3);
  ctx.fill();
  // Bulged ceramic end caps
  lab._roundRect(ctx, bodyX, cy - bodyH * 0.5, bodyLen * 0.22, bodyH, 5);
  ctx.fill();
  lab._roundRect(ctx, bodyX + bodyLen * 0.78, cy - bodyH * 0.5, bodyLen * 0.22, bodyH, 5);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Crisp IEC color bands wrapped around resistor barrel with cylindrical sheen
  const bandPositions = [0.22, 0.37, 0.52, 0.74];
  const bandW = Math.max(4.5, bodyLen * 0.075);
  bandPositions.forEach((pos, idx) => {
    const bx = bodyX + bodyLen * pos;
    const bh = idx === 0 || idx === 3 ? bodyH * 0.92 : bodyH * 0.82;
    ctx.fillStyle = bands[idx];
    ctx.fillRect(bx, cy - bh * 0.5, bandW, bh);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(bx, cy - bh * 0.5, bandW, bh * 0.28);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.20)';
    ctx.fillRect(bx, cy + bh * 0.22, bandW, bh * 0.28);
  });

  // Top glossy ceramic specular highlight streak & machined lead collars
  ctx.fillStyle = 'rgba(255, 255, 255, 0.46)';
  ctx.fillRect(bodyX + 4, cy - bodyH * 0.36, bodyLen - 8, 2.5);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(bodyX - 2.5, cy - 4, 3, 8);
  ctx.fillRect(bodyX + bodyLen - 0.5, cy - 4, 3, 8);

  // Clean outline
  ctx.strokeStyle = 'rgba(69, 26, 3, 0.45)';
  ctx.lineWidth = 1.2;
  lab._roundRect(ctx, bodyX, cy - bodyH * 0.5, bodyLen, bodyH, 5);
  ctx.stroke();
  ctx.restore();

  if (label) {
    lab.queueLabel(label, wx, wy + 0.78, { color: PALETTE.indigo });
  }
}

export const GRADE10_ELECTRICITY = [
  {
    code: 'FİZ.10.3.1',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    supports3D: true,
    title: 'Elektrik Devresi ve Potansiyel Farkı',
    skill: 'FBAB9 • Devre Analojisiyle Akıl Yürütme (KB2.16.3)',
    outcome: 'Su tesisatıyla benzetim kurarak potansiyel farkı, akım şiddetini ve direnci tanımlar.',
    context: 'Okul atölyesinde bir su tesisatı ve bir elektrik devresi var. Bu iki düzeneğin çalışmasında hangi benzerlikleri bulabilirsin?',
    steps: [
      'Tahmin Et: Boruyu daralttığında ölçümlerde nasıl bir değişiklik bekliyorsun?',
      'Gözle: İlk ayarı sabit tut. İki farklı direnç seçip her denemede su debisini ve elektrik akımını kaydet. Sonra yalnızca ilk ayarı değiştirerek deneyi tekrarla.',
      'Açıkla: İki düzenekte benzer görev üstlenen parçaları eşleştir. Hangi ölçümler kararını destekliyor? Benzetmenin bir sınırını da belirt.'
    ],
    misconception: 'Dirençten sonra akımın azaldığı düşünülür. Kararlı, dallanmayan devrede her kesitte aynı akım vardır.',
    boundary: 'Tesisat doğrusal hidrolik dirençle modellenir. Boru çapı şematiktir. Debi ile akımın sayısal ölçekleri karşılaştırma için seçilmiştir.',
    legend: [
      { color: PALETTE.blue, label: 'Su Akışı / Debi' },
      { color: PALETTE.amber, label: 'Yük Akışı / Akım' },
      { color: PALETTE.red, label: 'Daralma / Direnç' }
    ],
    controls: [
      { id: 'drive', label: 'Basınç ve potansiyel farkı', shortLabel: 'Fark', min: 0, max: 12, step: 1, default: 6, unit: 'V / kPa' },
      { id: 'resistance', label: 'Akış ve devre direnci', shortLabel: 'Direnç', min: 2, max: 12, step: 1, default: 4, unit: 'Ω / br' }
    ],
    presets: [
      { label: 'Dengeli Akış', values: { drive: 6, resistance: 4 } },
      { label: 'Yüksek Gerilim', values: { drive: 12, resistance: 4 } },
      { label: 'Yüksek Direnç', values: { drive: 6, resistance: 12 } },
      { label: 'Gerilimsiz', values: { drive: 0, resistance: 4 } }
    ],
    probe: {
      question: 'Kapalı su tesisatında elektriksel potansiyel farka hangi nicelik karşılık gelir?',
      options: ['Boru uzunluğu', 'Borudaki su miktarı', 'Debi', 'Basınç farkı'],
      correct: 3,
      explanation: 'Basınç farkı suyu, potansiyel fark ise elektrik yüklerini hareket ettiren etkidir.'
    },
    init(st) { st.phase = 0; },
    update(st, dt) { st.phase += st.drive / st.resistance * dt; },
    render2D(lab, st) {
      const usableW = lab.width - lab.insets.left - lab.insets.right;
      const usableH = lab.height - lab.insets.top - lab.insets.bottom;
      const stacked = usableW / Math.max(1, usableH) < 1.15;
      lab.setView(0, 0, stacked ? 7.1 : 14.1, '', stacked ? 9.7 : 5.1);
      lab.drawStudioBay({ mode: 'em' });
      const { ctx, colors } = lab;
      const water = lab.isDark ? '#67e8f9' : '#075985';
      const electric = lab.isDark ? '#fcd34d' : '#92400e';
      const flow = st.drive / st.resistance;
      const plateW = 6.30;
      const analogies = [
        { hydraulic: true, title: 'Su tesisatı', color: water, symbol: 'Δp', unit: 'kPa', flowUnit: 'L/s' },
        { hydraulic: false, title: 'Elektrik devresi', color: electric, symbol: 'ΔV', unit: 'V', flowUnit: 'A' }
      ];
      for (const [index, apparatus] of analogies.entries()) {
        const { hydraulic, title, color, symbol, unit, flowUnit } = apparatus;
        const x = stacked ? 0 : (index * 2 - 1) * 3.35;
        const y = stacked ? (1 - index * 2) * 2.3 : 0;
        const left = x - 2.1;
        const right = x + 2.1;
        const top = y + 0.68;
        const bottom = y - 0.92;
        lab.drawCircuitPanel(x - plateW / 2, y + 2.05, x + plateW / 2, y - 2.03);
        const loop = [[left, bottom], [left, top], [right, top], [right, bottom], [left, bottom]];

        if (hydraulic) {
          const throat = drawConstrictedPipe(lab, left, right, top, bottom, st.resistance, st.phase, flow > 0, water);
          const guide = lab.toScreen(x, y + 0.98);
          ctx.save();
          ctx.strokeStyle = water;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(throat.x, guide.y);
          ctx.lineTo(throat.x, throat.y - throat.halfWidth - 2);
          if (lab.showLabels && guide.y < throat.y - throat.halfWidth - 2) ctx.stroke();
          // Caliper jaws end at the two outside edges of the throat.
          const jaw = Math.max(6, lab.scale * 0.24);
          const jawsX = throat.x + 3;
          const y0 = throat.y - throat.halfWidth;
          const y1 = throat.y + throat.halfWidth;
          ctx.beginPath();
          ctx.moveTo(jawsX, y0);
          ctx.lineTo(jawsX + jaw, y0);
          ctx.lineTo(jawsX + jaw, y1);
          ctx.lineTo(jawsX, y1);
          ctx.stroke();
          ctx.restore();
          const pumpRadius = Math.max(10, lab.scale * 0.34);
          const p = lab.toScreen(left, y - 0.12);
          ctx.save();
          const casing = ctx.createLinearGradient(p.x - pumpRadius, p.y - pumpRadius, p.x + pumpRadius, p.y + pumpRadius);
          casing.addColorStop(0, '#94a3b8');
          casing.addColorStop(0.35, '#dbeafe');
          casing.addColorStop(1, '#334155');
          ctx.fillStyle = casing;
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, pumpRadius, 0, 2 * Math.PI);
          ctx.fill();
          ctx.stroke();
          ctx.translate(p.x, p.y);
          ctx.rotate(st.phase * 2);
          ctx.strokeStyle = '#0369a1';
          ctx.lineWidth = 2;
          for (let vane = 0; vane < 4; vane++) {
            ctx.rotate(Math.PI / 2);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(pumpRadius * 0.52, -pumpRadius * 0.32, pumpRadius * 0.7, 0);
            ctx.stroke();
          }
          ctx.restore();

        } else {
          drawWire(lab, loop, colors.metal, 6);
          drawWire(lab, loop, '#252d36', 3.5);
          if (flow > 0) drawCurrentDots(lab, loop, st.phase, 0.68, color, 2.3);
          // The shared components have minimum pixel sizes. Fit them between
          // the two caption lines even when the phone's split pane is shallow.
          const fit = Math.min(1, lab.scale / 29);
          const cell = lab.toScreen(left, y - 0.12);
          ctx.save();
          ctx.translate(cell.x, cell.y);
          ctx.scale(fit, fit);
          ctx.translate(-cell.x, -cell.y);
          drawBatteryV(lab, left, y - 0.12, '', fit < 0.75 ? null : st.drive);
          ctx.restore();
          const resistor = lab.toScreen(x, top);
          ctx.save();
          ctx.translate(0, resistor.y);
          ctx.scale(1, fit);
          ctx.translate(0, -resistor.y);
          drawResistorH(lab, x, top, 1.7, clamp((st.drive * flow) / 36, 0, 1), '', st.resistance);
          ctx.restore();
          lab.registerScrubHandle(
            'circuit_drive',
            left,
            y - 0.12,
            (_dxPx, dyPx, startVal) => {
              const base = Number.isFinite(startVal) ? startVal : st.drive;
              st.drive = clamp(Math.round(base - dyPx / 12), 0, 12);
              st.syncUI?.();
            },
            { radius: 22, color: PALETTE.amber, axis: 'y', hint: '↕ ΔV / Δp', getValue: () => st.drive }
          );
          lab.registerScrubHandle(
            'circuit_res',
            x,
            top,
            (dxPx, _dyPx, startVal) => {
              const base = Number.isFinite(startVal) ? startVal : st.resistance;
              st.resistance = clamp(Math.round(base + dxPx / 14), 2, 12);
              st.syncUI?.();
            },
            { radius: 20, color: PALETTE.cyan, axis: 'x', hint: '⇄ Direnç R', getValue: () => st.resistance }
          );
          lab.drawCircuitTerminal(right, top, color);
          lab.drawCircuitTerminal(right, bottom, color);
        }
        // Keep captions attached to their own circuit on small and split canvases.
        if (lab.scale < 37) {
          if (lab.showLabels) {
            const center = lab.toScreen(x, y);
            const width = (plateW - 0.4) * lab.scale;
            const size = Math.min(13, Math.max(10, lab.scale * 0.52));
            ctx.save();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = `600 ${size}px system-ui, sans-serif`;
            ctx.fillStyle = colors.text;
            ctx.fillText(title, center.x, center.y - lab.scale * 1.6, width);
            ctx.fillStyle = color;
            const reading = `${fmt(st.drive, 0)} ${unit}  ·  ${fmt(flow)} ${flowUnit}`;
            ctx.fillText(reading, center.x, center.y + lab.scale * 1.55, width);
            ctx.restore();
          }
          continue;
        }
        lab.queueLabel(title, x, y + 1.66, { color: colors.text, plain: true, bold: true, size: 15 });
        const component = hydraulic ? 'Daralan kesit' : `Direnç ${st.resistance} Ω`;
        lab.queueLabel(component, x, y + 1.15, { color, plain: true });
        lab.queueLabel(hydraulic ? 'Pompa' : 'Üreteç', left + 0.9, y - 0.12, { color: colors.textMuted, plain: true });
        lab.queueLabel(`${symbol} ${fmt(st.drive, 0)} ${unit}`, x - 1.38, y - 1.51, { color, bold: true });
        lab.queueLabel(`${hydraulic ? 'Debi' : 'Akım'} ${fmt(flow)} ${flowUnit}`, x + 1.30, y - 1.51, { color, bold: true });
      }
    },
    measure(st) {
      const r = Math.max(0.5, st.resistance);
      const flow = st.drive / r;
      const yMax = Math.max(3.5, Math.ceil((12 / r) * 1.15 * 2) / 2);
      return {
        metrics: [
          { label: 'Basınç farkı', value: fmt(st.drive), unit: 'kPa' },
          { label: 'Su debisi', value: fmt(flow), unit: 'L/s' },
          { label: 'Potansiyel fark', value: fmt(st.drive), unit: 'V' },
          { label: 'Akım', value: fmt(flow), unit: 'A' }
        ],
        headers: ['Δp (kPa)', 'Debi (L/s)', 'V (V)', 'I (A)', 'Direnç (Ω)'],
        row: [st.drive, fmt(flow), st.drive, fmt(flow), r],
        plot: {
          title: 'Akım ve Debi – Potansiyel Farkı',
          xLabel: 'Potansiyel / Basınç Farkı (V, kPa)',
          yLabel: 'Akım (A) · Debi (L/s)',
          xMin: 0,
          xMax: 12,
          yMin: 0,
          yMax,
          color: PALETTE.amber,
          primaryLabel: `Seçili direnç (R = ${fmt(r, 0)} Ω)`,
          secondaryLabel: 'Referans (R = 4 Ω)',
          secondaryColor: PALETTE.blue,
          curveFn: (v) => v / r,
          secondaryFn: (v) => v / 4,
          point: { x: st.drive, y: flow }
        }
      };
    }
  },
  {
    code: 'FİZ.10.3.5',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    supports3D: true,
    title: 'Üreteçleri Seri ve Paralel Bağlama',
    skill: 'FBAB8 • Bilimsel Çıkarım Yapma',
    outcome: 'Özdeş üreteçlerin bağlanma türüne göre devre gerilimini, ana kol akımını ve tükenme süresini karşılaştırır.',
    context: 'İki özdeş pilin aynı yük direncini düz seri, ters seri ve paralel bağlantıda nasıl beslediğini karşılaştırın.',
    steps: [
      'Tahmin Et: İki özdeş pili paralel bağladığında çıkış gerilimi iki katına mı çıkar, yoksa tek pil geriliminde mi kalır? Ters seri bağlanırsa ne olur?',
      'Gözle: Düz seri, ters seri ve paralel bağlantıları seçip yük direncini değiştirerek toplam gerilim, devre akımı ve pil akımlarını karşılaştır.',
      'Açıkla: Seri bağlamanın gerilim ve ters kutuplama üzerindeki etkisini, paralel bağlamanın pil ömrüne katkısını açıkla.'
    ],
    misconception: 'Paralel bağlanan özdeş pillerin gerilimlerinin toplandığı düşünülür. Paralel bağlantıda kapasite artar, gerilim tek pilinkiyle aynıdır.',
    boundary: 'Piller özdeş ve idealdir. Her pil 1,5 V ve 2 Ah kabul edilir. Gerilim tükenme anına kadar sabittir.',
    legend: [
      { color: PALETTE.emerald, label: 'Üreteç (1,5 V)' },
      { color: PALETTE.amber, label: 'Devre Akımı' },
      { color: PALETTE.red, label: 'Yük Direnci (R)' }
    ],
    controls: [
      { id: 'connection', label: 'Bağlantı', type: 'select', default: 'series', options: [
        { value: 'series', label: 'Düz seri' }, { value: 'seriesOpposed', label: 'Ters seri' }, { value: 'parallel', label: 'Paralel' }
      ] },
      { id: 'cellCount', label: 'Pil Sayısı', min: 2, max: 4, step: 1, default: 2, unit: 'pil' },
      { id: 'R', label: 'Yük direnci', min: 2, max: 20, step: 1, default: 6, unit: 'Ω' }
    ],
    presets: [
      { label: 'Düz Seri · İki Pil', values: { connection: 'series', cellCount: 2, R: 6 } },
      { label: 'Düz Seri · Dört Pil', values: { connection: 'series', cellCount: 4, R: 6 } },
      { label: 'Ters Seri', values: { connection: 'seriesOpposed', cellCount: 2, R: 6 } },
      { label: 'Paralel', values: { connection: 'parallel', cellCount: 3, R: 6 } }
    ],
    probe: {
      question: 'Aynı yük direnci ile iki özdeş pil hangi bağlantıda daha yüksek gerilim sağlar?',
      options: ['Seri', 'Paralel', 'Her ikisinde eşit', 'Yük direnci olmadan belirlenemez'],
      correct: 0,
      explanation: 'Seri bağlanan ideal, aynı yönlü pillerin gerilimleri toplanır. Paralelde tek pilin gerilimi korunur.'
    },
    init(st) { st.phase = 0; },
    update(st, dt) { st.phase += batteryPack(st.connection, st.R, st.cellCount).current * dt; },
    render2D(lab, st) {
      lab.setView(0, 0, 10.4, '', 7.1);
      lab.drawStudioBay({ mode: 'em' });
      const { colors } = lab;
      const { n, parallel, opposed, voltage, current, cellCurrent, hours } = batteryPack(st.connection, st.R, st.cellCount);
      const currentColor = lab.isDark ? '#fcd34d' : '#92400e';
      const positive = '#dc2626';
      const negative = '#2563eb';
      const left = -3.4;
      const middle = -1.22;
      const right = 3.22;
      const top = 1.95;
      const bottom = -1.95;
      lab.drawCircuitPanel(-5.05, 3.52, 5.05, -3.57);
      {
        const { ctx } = lab;
        const pTL = lab.toScreen(-5.05, 3.52);
        const pBR = lab.toScreen(5.05, -3.57);
        const cx = (pTL.x + pBR.x) * 0.5;
        const cy = (pTL.y + pBR.y) * 0.5;
        ctx.save();
        const wash = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(80, (pBR.x - pTL.x) * 0.56));
        wash.addColorStop(0, lab.isDark ? 'rgba(251, 191, 36, 0.08)' : 'rgba(245, 158, 11, 0.06)');
        wash.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = wash;
        ctx.fillRect(pTL.x, pTL.y, pBR.x - pTL.x, pBR.y - pTL.y);
        ctx.fillStyle = lab.isDark ? '#64748b' : '#94a3b8';
        for (const [sx, sy] of [[pTL.x + 11, pTL.y + 11], [pBR.x - 11, pTL.y + 11], [pTL.x + 11, pBR.y - 11], [pBR.x - 11, pBR.y - 11]]) {
          ctx.beginPath(); ctx.arc(sx, sy, 3.0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      const title = (parallel ? 'Paralel bağlantı' : opposed ? 'Ters seri bağlantı' : 'Düz seri bağlantı') + ` (${n} pil)`;
      lab.queueLabel(title, 0, 3.05, { color: colors.text, bold: true, size: 15 });

      const loadPath = [[left, top], [right, top], [right, bottom], [left, bottom]];
      drawWire(lab, loadPath, colors.metal, 7);
      drawWire(lab, loadPath, '#253442', 4);
      if (current > 0) drawCurrentDots(lab, loadPath, st.phase, 0.73, currentColor, 2.5);

      const pillars = parallel
        ? Array.from({ length: n }, (_, i) => left + (i / (n - 1)) * (middle - left + (n > 2 ? 0.55 : 0)))
        : [left];
      if (parallel && n > 2) {
        const rightBus = pillars[pillars.length - 1];
        drawWire(lab, [[left, top], [rightBus, top]], colors.metal, 7);
        drawWire(lab, [[left, bottom], [rightBus, bottom]], colors.metal, 7);
        drawWire(lab, [[left, top], [rightBus, top]], '#253442', 4);
        drawWire(lab, [[left, bottom], [rightBus, bottom]], '#253442', 4);
      }
      for (const x of pillars) {
        const cellPath = [[x, bottom], [x, top]];
        drawWire(lab, cellPath, colors.metal, 7);
        drawWire(lab, cellPath, '#253442', 4);
        if (current > 0) drawCurrentDots(lab, cellPath, parallel ? st.phase / n : st.phase, 0.73, currentColor, 2.5);
        lab.drawCircuitTerminal(x, top, positive);
        lab.drawCircuitTerminal(x, bottom, opposed && n === 2 ? positive : negative);
      }
      if (parallel) {
        for (const x of pillars) {
          drawBatteryV(lab, x, 0, '', null);
          lab.queueLabel('1,5 V', x, -1.03, { color: colors.text, bold: true, size: n >= 4 ? 10 : 12 });
        }
        lab.queueLabel(`Pil başına ${fmt(cellCurrent, 3)} A`, (pillars[0] + pillars[pillars.length - 1]) / 2, -2.5, { color: currentColor });
      } else {
        const cellSpan = 2.95;
        const cellStep = cellSpan / Math.max(1, n - 1);
        const startY = n === 2 ? 0.94 : cellSpan / 2;
        const cellScale = n === 2 ? 1 : n === 3 ? 0.78 : 0.62;
        const { ctx } = lab;
        for (let i = 0; i < n; i++) {
          const cy = n === 2 ? (i === 0 ? 0.94 : -0.94) : startY - i * cellStep;
          const isRev = opposed && i === n - 1;
          const pC = lab.toScreen(left, cy);
          ctx.save();
          if (cellScale < 1) {
            ctx.translate(pC.x, pC.y);
            ctx.scale(cellScale, cellScale);
            ctx.translate(-pC.x, -pC.y);
          }
          drawBatteryV(lab, left, cy, '', null, isRev);
          ctx.restore();
          lab.queueLabel(isRev ? '−1,5 V' : '1,5 V', left + 0.88, cy - 0.04, {
            color: isRev ? PALETTE.red : colors.text,
            bold: true,
            size: n >= 4 ? 10 : 12
          });
        }
      }
      const heatGlow = clamp((current * current * st.R) / 4.5, 0, 1);
      drawResistorH(lab, 1.07, top, 2.2, heatGlow, '', st.R);
      lab.registerScrubHandle(
        'load_res',
        1.07,
        top,
        (dxPx, _dyPx, startVal) => {
          const base = Number.isFinite(startVal) ? startVal : st.R;
          st.R = clamp(Math.round(base + dxPx / 12), 2, 20);
          st.syncUI?.();
        },
        { radius: 22, color: PALETTE.amber, axis: 'x', hint: '⇄ Yük R (Ω)', getValue: () => st.R }
      );
      lab.queueLabel(`Yük ${st.R} Ω`, 1.07, 2.56, { color: colors.text });
      lab.drawAnalogGauge(right, 0, 0.69, current, 1.5, 'I', 'A', currentColor);
      lab.queueLabel(`Yük gerilimi ${fmt(voltage, 1)} V`, 1.66, -2.49, { color: colors.text, bold: true });
      lab.queueLabel(hours === null ? 'Gerilimler birbirini dengeler' : `Tükenme süresi ${fmt(hours, 1)} saat`,
        0.9, -3.02, { color: colors.text });
    },
    measure(st) {
      const { n, parallel, opposed, voltage, current, cellCurrent, hours } = batteryPack(st.connection, st.R, st.cellCount);
      return {
        metrics: [
          { label: 'Yük gerilimi', value: fmt(voltage), unit: 'V' },
          { label: 'Ana kol akımı', value: fmt(current), unit: 'A' },
          { label: 'Pil başına akım', value: fmt(cellCurrent, 3), unit: 'A' },
          { label: 'Tükenme süresi', value: hours === null ? 'Akım yok' : fmt(hours), unit: hours === null ? '' : 'saat' }
        ],
        headers: ['Bağlantı', 'Pil', 'R (Ω)', 'V (V)', 'I (A)', 'Süre (saat)'],
        row: [parallel ? 'Paralel' : opposed ? 'Ters seri' : 'Düz seri', String(n), st.R, fmt(voltage), fmt(current), hours === null ? '—' : fmt(hours)],
        plot: voltage === 0 ? null : {
          title: 'Tükenme Süresi – Yük Direnci', xLabel: 'Direnç (Ω)', yLabel: 'Süre (saat)',
          xMin: 2, xMax: 20, yMin: 0, yMax: Math.max(55, Math.ceil((batteryPack(st.connection, 20, n).hours || 55) / 10) * 10), color: PALETTE.emerald,
          curveFn: (resistance) => batteryPack(st.connection, resistance, n).hours,
          point: { x: st.R, y: hours }
        }
      };
    }
  },
  /* =========================================================================
   * FİZ.10.3.3 — Elektrik Akımı, Potansiyel Fark ve Ohm Yasası
   * ========================================================================= */
  {
    code: 'FİZ.10.3.3',
    grade: 10,
    theme: 'Elektrik',
    mode: '2d',
    title: 'Elektrik Akımı ve Ohm Yasası',
    inquiryPair: { control: 'V', metric: 'Akım' },
    skill: 'FBAB8 • Doğrusal İlişki ve Devre Okuma',
    outcome: 'Bir iletkenin uçları arasındaki potansiyel fark (V), üzerinden geçen akım şiddeti (I) ve direnç (R) arasındaki ilişkiyi deneysel verilerle açıklar.',
    context: 'Bir doğru akım devresinde voltmetre ve ampermetre ölçümleriyle Ohm Yasası’nı doğrulamak ve yük taşıyıcılarının sürüklenme hızını gözlemlemek.',
    steps: [
      'Tahmin Et: Direnci sabit tutup gerilimi iki katına çıkarırsan akım nasıl değişir? Gerilimi sabit tutup direnci artırırsan ne beklersin?',
      'Gözle: Potansiyel farkı ve direnci adım adım değiştirerek V–I grafiğinin eğimini ve direnç öncesi/sonrası akım okumalarını kaydet.',
      'Açıkla: Potansiyel fark, akım şiddeti ve direnç arasındaki doğrusal ilişkiyi ve V–I grafiği eğiminin anlamını açıkla.'
    ],
    misconception: 'Akım dirençten geçtikten sonra tükenir veya azalır yanılgısı; seri bir devrede akım şiddeti devrenin her noktasında aynıdır (yük korunumu).',
    boundary: 'Omik iletken kabul edilir (sıcaklıkla direnç değişimi ihmal edilir); ampermetre ve voltmetre ideal varsayılır.',
    legend: [
      { color: PALETTE.amber, label: 'Akım Şiddeti' },
      { color: PALETTE.emerald, label: 'Ampermetre' },
      { color: PALETTE.blue, label: 'Voltmetre' },
      { color: PALETTE.indigo, label: 'Direnç' }
    ],
    controls: [
      { id: 'V', label: 'Potansiyel Fark', min: 1, max: 24, step: 0.5, default: 12, unit: 'V' },
      { id: 'R', label: 'Direnç', min: 2, max: 40, step: 1, default: 10, unit: 'Ω' }
    ],
    presets: [
      { label: 'Standart', values: { V: 12, R: 10 } },
      { label: 'Yüksek Akım', values: { V: 24, R: 4 } },
      { label: 'Düşük Akım', values: { V: 6, R: 30 } }
    ],
    probe: {
      question: 'Uçları arasındaki potansiyel fark 18 V iken üzerinden 3 A akım geçen omik bir dirence 12 V uygulanırsa akım şiddeti kaç Amper olur?',
      options: ['1 A', '2 A', '3 A', '6 A'],
      correct: 1,
      explanation: 'Omik iletkenin gerilimin akıma oranı (direnci) 18 / 3 = 6 Ω değerinde sabittir. 12 V uygulandığında akım şiddeti 12 / 6 = 2 A olur.'
    },
    init(state) {
      state.phase = 0;
      state.electricalJ = 0;
      state.qTotal = 0;
    },
    update(state, dt) {
      const I = state.V / state.R;
      state.electricalJ += state.V * I * dt;
      state.phase += I * 0.9 * dt;
      state.qTotal += I * dt;
    },
    render2D(lab, state) {
      lab.setView(0, -0.25, 12.6, '', 9.9);
      lab.drawStudioBay({ mode: 'em' });
      const compact = lab.width - lab.insets.left - lab.insets.right < 530;
      const ctx = lab.ctx;
      const c = lab.colors;
      const I = state.V / state.R;
      const P = state.V * I;

      // Laboratory workbench cleanly supporting the entire circuit & readout assembly
      lab.drawLabBench(compact ? -5.08 : -4.75, -6.4, 6.4, { thickness: 0.30, ticks: false, material: 'steel' });

      lab.drawCircuitPanel(-5.6, 4.55, 5.6, -3.1);

      // Main rectangular closed loop (conventional current clockwise: battery + top-left -> resistor top -> ammeter right -> switch bottom -> battery -)
      const loopPts = [
        [-4.0, 0.25],
        [-4.0, 1.85],
        [4.0, 1.85],
        [4.0, -2.0],
        [-4.0, -2.0],
        [-4.0, -0.25]
      ];
      drawWire(lab, loopPts, null, 3.4);

      // Voltmeter parallel leads across resistor (-2.25, 1.85) to (2.25, 1.85) via y = 3.55
      const vLeads = [
        [-2.25, 1.85],
        [-2.25, 3.55],
        [2.25, 3.55],
        [2.25, 1.85]
      ];
      drawWire(lab, vLeads, PALETTE.blue, 2.4);

      // Animated current dots along main loop
      drawCurrentDots(lab, loopPts, state.phase, 0.85, PALETTE.amber, compact ? 2.2 : 3.8);

      // Brass binding-post junction nodes for voltmeter & circuit corners
      ctx.save();
      [[-2.25, 1.85], [2.25, 1.85]].forEach(([nx, ny]) => {
        const sp = lab.toScreen(nx, ny);
        ctx.fillStyle = PALETTE.blue;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, 5.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3; ctx.stroke();
      });

      // Closed laboratory knife-switch mounted on bottom rail (-0.75 to 0.75, y = -2.0)
      const swL = lab.toScreen(-0.75, -2.0);
      const swR = lab.toScreen(0.75, -2.0);
      ctx.fillStyle = '#334155';
      lab._roundRect(ctx, swL.x - 8, swL.y - 8, (swR.x - swL.x) + 16, 16, 4);
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(swL.x, swL.y);
      ctx.lineTo(swR.x, swR.y);
      ctx.stroke();
      for (const sx of [swL.x, swR.x]) {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(sx, swL.y, 4.2, 0, Math.PI * 2); ctx.fill();
      }

      // Keep measurement readouts outside the conductor paths.
      ctx.restore();
      lab.drawCircuitPanel(-5.6, -3.5, 5.6, compact ? -5.05 : -4.72);
      const left = lab.toScreen(-5.25, -3.5);
      const right = lab.toScreen(5.25, -3.5);
      const line = offset => lab.toScreen(0, -3.5 - offset).y;
      ctx.save();
      ctx.fillStyle = lab.isDark ? '#dcebef' : '#163b47';
      const law = `${fmt(state.V, 1)} V = ${fmt(I, 2)} A × ${state.R} Ω`;
      const energy = `Güç ${fmt(P, 1)} W · Yük ${fmt(state.qTotal, 1)} C`;
      drawRichText(ctx, law, left.x, line(compact ? 0.45 : 0.62), 12, '700', 'left');
      ctx.fillStyle = c.textMuted;
      drawRichText(ctx, energy, compact ? left.x : right.x, line(compact ? 1.12 : 0.62), 11, '600', compact ? 'left' : 'right');
      ctx.restore();

      // Components
      drawBatteryV(lab, -4.0, 0, 'V', state.V);
      drawResistorH(lab, 0, 1.85, 2.7, clamp(P / 80, 0, 1), `R = ${state.R} Ω`, state.R);
      lab.drawAnalogGauge(4.0, 0, 0.80, I, 12, 'A', 'A', PALETTE.emerald, false);
      lab.drawAnalogGauge(0, 3.55, 0.80, state.V, 24, 'V', 'V', PALETTE.blue, false);

      // Direct interactive scrub handle on battery to adjust voltage directly
      lab.registerScrubHandle('battery_v', -4.0, 0, (dx, dy) => {
        state.V = clamp(Math.round((state.V + (dx - dy) * 0.06) * 2) / 2, 1, 24);
        if (state.syncUI) state.syncUI();
      }, { radius: 34, color: PALETTE.amber, hint: `Pil: ${fmt(state.V, 1)}V` });

      // Direct slider handle on resistor to adjust resistance R directly on canvas
      const resNorm = (state.R - 2) / (40 - 2);
      const resHandleX = -1.1 + resNorm * 2.2;
      lab.registerHandle('resistor_slider', resHandleX, 1.85, (wx) => {
        const tVal = clamp((wx - (-1.1)) / 2.2, 0, 1);
        state.R = Math.round(2 + tVal * 38);
        if (state.syncUI) state.syncUI();
      }, { radius: 15, color: PALETTE.indigo, hint: `Sürgü: ${state.R}Ω` });

      // Direction arrow for conventional current I on bottom wire
      lab.drawVector(2.8, -2.55, -1.7, 0, { color: PALETTE.amber, label: 'I (Akım)' });
    },
    measure(state) {
      const I = state.V / state.R;
      const P = state.V * I;
      return {
        metrics: [
          { label: 'Gerilim', value: fmt(state.V, 1), unit: 'V' },
          { label: 'Direnç', value: fmt(state.R, 1), unit: 'Ω' },
          { label: 'İletkenlik', value: fmt(1 / state.R, 3), unit: 'S' },
          { label: 'Akım', value: fmt(I, 2), unit: 'A' },
          { label: 'Güç', value: fmt(P, 2), unit: 'W' },
          { label: 'Geçen Yük', value: fmt(state.qTotal, 1), unit: 'C' },
          { label: 'Aktarılan Elektrik Enerjisi', value: fmt(state.electricalJ, 2), unit: 'J', energyKind: 'eElec', joules: state.electricalJ }
        ],
        headers: ['V (V)', 'R (Ω)', 'I (A)', 'P (W)', 'q (C)'],
        row: [fmt(state.V, 1), fmt(state.R, 1), fmt(I, 2), fmt(P, 2), fmt(state.qTotal, 1)],
        plot: {
          title: 'Akım - Gerilim Grafiği',
          xLabel: 'V (V)',
          yLabel: 'I (A)',
          xMin: 0,
          xMax: 24,
          yMin: 0,
          yMax: Math.max(4, Math.ceil((24 / state.R) * 1.15)),
          color: PALETTE.amber,
          curveFn: (vv) => vv / state.R,
          point: { x: state.V, y: I }
        }
      };
    }
  },

];
