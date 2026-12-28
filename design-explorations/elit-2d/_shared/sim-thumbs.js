/* ==========================================================================
   Fizik Stüdyo — Canlı 2B Mini Simülasyon Motoru (_shared/sim-thumbs.js)
   193 deney kartı için tema/kod duyarlı, IntersectionObserver tabanlı,
   yüksek çözünürlüklü (HiDPI) canlı Canvas 2D fizik düzenekleri.
   ========================================================================== */
(function () {
  'use strict';

  const PALETTES = {
    'optical-dark': {
      bgTop: '#0B1018',
      bgBot: '#121B28',
      grid: 'rgba(148, 178, 214, 0.065)',
      axis: 'rgba(148, 178, 214, 0.16)',
      primary: '#38BDF8',
      secondary: '#F59E0B',
      tertiary: '#34D399',
      coral: '#FB7185',
      glassFill: 'rgba(216, 236, 255, 0.12)',
      glassStroke: 'rgba(186, 230, 253, 0.55)',
      ink: 'rgba(241, 245, 249, 0.85)',
      muted: 'rgba(148, 163, 184, 0.45)',
      glow: true
    },
    'daylight-glass': {
      bgTop: '#F4F8FB',
      bgBot: '#E4EFF6',
      grid: 'rgba(11, 37, 69, 0.055)',
      axis: 'rgba(11, 37, 69, 0.15)',
      primary: '#0284C7',
      secondary: '#C2410C',
      tertiary: '#0D9488',
      coral: '#E11D48',
      glassFill: 'rgba(2, 132, 199, 0.11)',
      glassStroke: 'rgba(11, 37, 69, 0.42)',
      ink: 'rgba(11, 37, 69, 0.84)',
      muted: 'rgba(11, 37, 69, 0.28)',
      glow: false
    },
    'brass-slate': {
      bgTop: '#0D121D',
      bgBot: '#161F30',
      grid: 'rgba(212, 163, 89, 0.065)',
      axis: 'rgba(212, 163, 89, 0.18)',
      primary: '#D4A359',
      secondary: '#E05A3A',
      tertiary: '#5EEAD4',
      coral: '#F472B6',
      glassFill: 'rgba(212, 163, 89, 0.11)',
      glassStroke: 'rgba(212, 163, 89, 0.55)',
      ink: 'rgba(247, 243, 234, 0.88)',
      muted: 'rgba(212, 163, 89, 0.34)',
      glow: true
    }
  };

  function hashStr(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967295;
  }

  function classifySim(code, theme, title) {
    const t = (String(theme || '') + ' ' + String(title || '') + ' ' + String(code || '')).toLowerCase();
    if (t.includes('prizma') || t.includes('renk') || t.includes('snell') || t.includes('kırılma') || t.includes('fiber')) return 'prism';
    if (t.includes('mercek') || t.includes('ayna') || t.includes('optik') || t.includes('göz') || t.includes('teleskop') || t.includes('gölge')) return 'lens';
    if (t.includes('girişim') || t.includes('kırınım') || t.includes('çift yarık') || t.includes('su dalga') || t.includes('doppler')) return 'ripple';
    if (t.includes('dalga') || t.includes('rezonans') || t.includes('ses') || t.includes('harmonik') || t.includes('sarkaç') || t.includes('yay') || t.includes('deprem')) return 'wave';
    if (t.includes('mıknatıs') || t.includes('manyet') || t.includes('indüksiyon') || t.includes('bobin') || t.includes('motor') || t.includes('transformatör') || t.includes('süper iletken')) return 'magnet';
    if (t.includes('elektrik') || t.includes('ohm') || t.includes('devre') || t.includes('direnç') || t.includes('lamba') || t.includes('üreteç') || t.includes('sigorta') || t.includes('sığaç') || t.includes('diyot') || t.includes('transistör')) return 'circuit';
    if (t.includes('akışkan') || t.includes('basınç') || t.includes('kaldırma') || t.includes('bernoulli') || t.includes('barometre') || t.includes('manometre') || t.includes('denizaltı') || t.includes('planör')) return 'fluid';
    if (t.includes('yörünge') || t.includes('kepler') || t.includes('çembersel') || t.includes('viraj') || t.includes('roket') || t.includes('açısal')) return 'orbit';
    if (t.includes('atom') || t.includes('kuark') || t.includes('fotoelektrik') || t.includes('compton') || t.includes('fisyon') || t.includes('radyoaktif') || t.includes('planck') || t.includes('rutherford') || t.includes('madde')) return 'quantum';
    if (t.includes('enerji') || t.includes('ısı') || t.includes('sıcaklık') || t.includes('kalorimetre') || t.includes('genleşme') || t.includes('verim') || t.includes('iş')) return 'energy';
    if (t.includes('tork') || t.includes('denge') || t.includes('makine') || t.includes('eğik') || t.includes('sürtünme') || t.includes('newton') || t.includes('momentum') || t.includes('düşme') || t.includes('vektör') || t.includes('hareket')) return 'mechanics';
    return 'instrument';
  }

  function drawBackdrop(ctx, w, h, p) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, p.bgTop);
    g.addColorStop(1, p.bgBot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Subtle precision coordinate grid
    const step = Math.max(18, Math.round(w / 14));
    ctx.strokeStyle = p.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step; x < w; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = step; y < h; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();
  }

  function drawPrism(ctx, w, h, t, seed, p) {
    const cx = w * 0.48;
    const cy = h * 0.54;
    const sz = Math.min(w, h) * 0.34;
    const angleShift = Math.sin(t * 0.9 + seed * 6.28) * 0.14;

    // Incident white/warm beam
    const sx = w * 0.04;
    const sy = cy + h * 0.14 + angleShift * h * 0.35;
    const hitX = cx - sz * 0.34;
    const hitY = cy - sz * 0.04;

    ctx.save();
    if (p.glow) {
      ctx.shadowColor = p.ink;
      ctx.shadowBlur = 10;
    }
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(hitX, hitY);
    ctx.stroke();
    ctx.restore();

    // Spectral dispersion rays
    const spectrum = ['#F43F5E', '#FB923C', '#FACC15', '#34D399', '#38BDF8', '#818CF8'];
    const exitX = cx + sz * 0.33;
    spectrum.forEach((col, i) => {
      const frac = i / (spectrum.length - 1);
      const ey = cy - sz * 0.1 + frac * sz * 0.34;
      const spread = (frac - 0.42) * 0.65 + angleShift * 0.55;
      const endX = w * 0.98;
      const endY = ey + (endX - exitX) * Math.tan(spread + 0.16);

      ctx.save();
      ctx.strokeStyle = col;
      ctx.globalAlpha = p.glow ? 0.85 : 0.78;
      ctx.lineWidth = 2;
      if (p.glow) {
        ctx.shadowColor = col;
        ctx.shadowBlur = 8;
      }
      ctx.beginPath();
      ctx.moveTo(hitX, hitY);
      ctx.lineTo(exitX, ey);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.restore();
    });

    // Glass prism body
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, cy - sz * 0.88);
    ctx.lineTo(cx + sz * 0.82, cy + sz * 0.56);
    ctx.lineTo(cx - sz * 0.82, cy + sz * 0.56);
    ctx.closePath();
    ctx.fillStyle = p.glassFill;
    ctx.fill();
    ctx.strokeStyle = p.glassStroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  function drawLens(ctx, w, h, t, seed, p) {
    const cy = h * 0.5;
    const lx = w * 0.5;
    const lh = h * 0.68;
    const focalOffset = w * (0.24 + 0.05 * Math.sin(t * 0.8 + seed * 6));

    // Optical axis
    ctx.strokeStyle = p.axis;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(w * 0.06, cy);
    ctx.lineTo(w * 0.94, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Parallel rays converging at focal point
    const ys = [-0.26, -0.13, 0, 0.13, 0.26];
    const fx = lx + focalOffset;
    ys.forEach((f, idx) => {
      const y0 = cy + f * h;
      ctx.save();
      ctx.strokeStyle = idx === 2 ? p.secondary : p.primary;
      ctx.globalAlpha = 0.82;
      ctx.lineWidth = 1.7;
      if (p.glow) {
        ctx.shadowColor = p.primary;
        ctx.shadowBlur = 6;
      }
      ctx.beginPath();
      ctx.moveTo(w * 0.07, y0);
      ctx.lineTo(lx, y0);
      ctx.lineTo(w * 0.93, cy + (cy - y0) * ((w * 0.93 - fx) / (lx - fx)));
      ctx.stroke();
      ctx.restore();
    });

    // Convex glass lens
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(lx, cy - lh * 0.5);
    ctx.quadraticCurveTo(lx + w * 0.075, cy, lx, cy + lh * 0.5);
    ctx.quadraticCurveTo(lx - w * 0.075, cy, lx, cy - lh * 0.5);
    ctx.fillStyle = p.glassFill;
    ctx.fill();
    ctx.strokeStyle = p.glassStroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // Focal point glow
    ctx.save();
    ctx.fillStyle = p.secondary;
    if (p.glow) {
      ctx.shadowColor = p.secondary;
      ctx.shadowBlur = 12;
    }
    ctx.beginPath();
    ctx.arc(fx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRipple(ctx, w, h, t, seed, p) {
    const sep = h * (0.24 + 0.04 * Math.sin(t * 0.5 + seed * 5));
    const s1 = { x: w * 0.34, y: h * 0.5 - sep };
    const s2 = { x: w * 0.34, y: h * 0.5 + sep };
    const maxR = Math.hypot(w, h) * 0.72;
    const spacing = Math.max(13, w * 0.068);
    const phase = (t * 24 + seed * 40) % spacing;

    [s1, s2].forEach((src, sIdx) => {
      for (let r = phase; r < maxR; r += spacing) {
        const alpha = Math.max(0, 1 - r / maxR) * 0.55;
        ctx.strokeStyle = sIdx === 0 ? p.primary : p.tertiary;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(src.x, src.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = p.secondary;
      ctx.beginPath();
      ctx.arc(src.x, src.y, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawWave(ctx, w, h, t, seed, p) {
    const cy = h * 0.5;
    const amp = h * 0.24;
    const freq = 2.4 + Math.floor(seed * 3) * 0.6;

    // Reference axis
    ctx.strokeStyle = p.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w * 0.06, cy);
    ctx.lineTo(w * 0.94, cy);
    ctx.stroke();

    // Secondary harmonic
    ctx.save();
    ctx.strokeStyle = p.muted;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let x = w * 0.06; x <= w * 0.94; x += 3) {
      const u = (x - w * 0.06) / (w * 0.88);
      const y = cy + Math.sin(u * Math.PI * freq * 1.5 - t * 2.2) * amp * 0.55 * Math.sin(u * Math.PI);
      if (x === w * 0.06) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Primary standing/traveling wave
    ctx.strokeStyle = p.primary;
    ctx.lineWidth = 2.4;
    if (p.glow) {
      ctx.shadowColor = p.primary;
      ctx.shadowBlur = 10;
    }
    ctx.beginPath();
    for (let x = w * 0.06; x <= w * 0.94; x += 3) {
      const u = (x - w * 0.06) / (w * 0.88);
      const env = Math.sin(u * Math.PI);
      const y = cy + Math.sin(u * Math.PI * freq - t * 2.8 + seed * 5) * amp * (0.35 + 0.65 * env);
      if (x === w * 0.06) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    // Oscillating particle beads
    for (let i = 1; i <= 7; i++) {
      const u = i / 8;
      const x = w * 0.06 + u * w * 0.88;
      const env = Math.sin(u * Math.PI);
      const y = cy + Math.sin(u * Math.PI * freq - t * 2.8 + seed * 5) * amp * (0.35 + 0.65 * env);
      ctx.fillStyle = i % 2 === 0 ? p.secondary : p.ink;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMagnet(ctx, w, h, t, seed, p) {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const mw = w * 0.28;
    const mh = h * 0.16;

    // Dipole field loops
    ctx.save();
    for (let k = 1; k <= 4; k++) {
      const rx = mw * (0.72 + k * 0.32);
      const ry = mh * (0.85 + k * 0.65);
      ctx.strokeStyle = k % 2 === 0 ? p.primary : p.muted;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(cx, cy - ry * 0.45, rx, ry * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy + ry * 0.45, rx, ry * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Animated flux pulse dot
      const ang = t * (0.9 + k * 0.15) + seed * 6 + k;
      const px = cx + Math.cos(ang) * rx;
      const py = cy - ry * 0.45 + Math.sin(ang) * ry * 0.55;
      ctx.fillStyle = p.tertiary;
      ctx.beginPath();
      ctx.arc(px, py, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Bar magnet N / S
    ctx.fillStyle = p.coral;
    ctx.fillRect(cx - mw * 0.5, cy - mh * 0.5, mw * 0.5, mh);
    ctx.fillStyle = p.primary;
    ctx.fillRect(cx, cy - mh * 0.5, mw * 0.5, mh);
    ctx.strokeStyle = p.glassStroke;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cx - mw * 0.5, cy - mh * 0.5, mw, mh);
  }

  function drawCircuit(ctx, w, h, t, seed, p) {
    const padX = w * 0.18;
    const padY = h * 0.24;
    const rw = w - padX * 2;
    const rh = h - padY * 2;

    // Circuit loop wire
    ctx.strokeStyle = p.glassStroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(padX, padY, rw, rh, 10);
    ctx.stroke();

    // Moving electron pulses around loop
    const perim = 2 * (rw + rh);
    const count = 8;
    for (let i = 0; i < count; i++) {
      let d = ((t * 42 + seed * 100 + (i * perim) / count) % perim + perim) % perim;
      let x, y;
      if (d < rw) { x = padX + d; y = padY; }
      else if (d < rw + rh) { x = padX + rw; y = padY + (d - rw); }
      else if (d < 2 * rw + rh) { x = padX + rw - (d - rw - rh); y = padY + rh; }
      else { x = padX; y = padY + rh - (d - 2 * rw - rh); }
      ctx.save();
      ctx.fillStyle = p.primary;
      if (p.glow) {
        ctx.shadowColor = p.primary;
        ctx.shadowBlur = 7;
      }
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Glowing lamp node on top
    const lx = w * 0.5;
    const ly = padY;
    const pulse = 0.75 + 0.25 * Math.sin(t * 3 + seed * 6);
    ctx.save();
    const glowGrad = ctx.createRadialGradient(lx, ly, 2, lx, ly, 22);
    glowGrad.addColorStop(0, p.secondary);
    glowGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glowGrad;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(lx, ly, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = p.bgTop;
    ctx.strokeStyle = p.secondary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(lx, ly, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawFluid(ctx, w, h, t, seed, p) {
    const waterTop = h * 0.44;
    // Animated liquid body
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w * 0.14, waterTop);
    for (let x = w * 0.14; x <= w * 0.86; x += 6) {
      const y = waterTop + Math.sin(x * 0.045 + t * 2.4 + seed * 6) * 3.5;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w * 0.86, h * 0.84);
    ctx.lineTo(w * 0.14, h * 0.84);
    ctx.closePath();
    ctx.fillStyle = p.glassFill;
    ctx.fill();
    ctx.strokeStyle = p.primary;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Floating/bobbing test block
    const bob = Math.sin(t * 2 + seed * 5) * 5;
    const bw = w * 0.18;
    const bh = h * 0.24;
    const bx = w * 0.5 - bw * 0.5;
    const by = waterTop - bh * 0.36 + bob;
    ctx.fillStyle = p.secondary;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 5);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Beaker outline
    ctx.strokeStyle = p.glassStroke;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(w * 0.14, h * 0.2);
    ctx.lineTo(w * 0.14, h * 0.84);
    ctx.lineTo(w * 0.86, h * 0.84);
    ctx.lineTo(w * 0.86, h * 0.2);
    ctx.stroke();
    ctx.restore();
  }

  function drawOrbit(ctx, w, h, t, seed, p) {
    const cx = w * 0.5;
    const cy = h * 0.52;
    const rx = w * 0.36;
    const ry = h * 0.28;
    const focusX = cx - rx * 0.28;

    // Elliptical orbit path
    ctx.strokeStyle = p.axis;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, -0.1, 0, Math.PI * 2);
    ctx.stroke();

    // Central star/body
    ctx.save();
    if (p.glow) {
      ctx.shadowColor = p.secondary;
      ctx.shadowBlur = 14;
    }
    ctx.fillStyle = p.secondary;
    ctx.beginPath();
    ctx.arc(focusX, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Orbiting planet with glowing trail
    const ang = t * 1.15 + seed * 6.28;
    for (let i = 0; i < 14; i++) {
      const a = ang - i * 0.08;
      const px = cx + Math.cos(a) * rx * Math.cos(-0.1) - Math.sin(a) * ry * Math.sin(-0.1);
      const py = cy + Math.cos(a) * rx * Math.sin(-0.1) + Math.sin(a) * ry * Math.cos(-0.1);
      ctx.fillStyle = p.primary;
      ctx.globalAlpha = (1 - i / 14) * 0.65;
      ctx.beginPath();
      ctx.arc(px, py, 3.8 * (1 - i / 18), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawQuantum(ctx, w, h, t, seed, p) {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const rMax = Math.min(w, h) * 0.34;

    // Tilted atomic orbitals
    [0, Math.PI / 3, (2 * Math.PI) / 3].forEach((rot, idx) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot + t * 0.12 * (idx % 2 === 0 ? 1 : -1));
      ctx.strokeStyle = idx === 0 ? p.primary : p.muted;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(0, 0, rMax, rMax * 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();

      const ea = t * (1.8 + idx * 0.4) + seed * 6 + idx * 2;
      const ex = Math.cos(ea) * rMax;
      const ey = Math.sin(ea) * rMax * 0.38;
      ctx.fillStyle = idx === 1 ? p.tertiary : p.primary;
      if (p.glow) {
        ctx.shadowColor = p.primary;
        ctx.shadowBlur = 8;
      }
      ctx.beginPath();
      ctx.arc(ex, ey, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Nucleus
    ctx.save();
    ctx.fillStyle = p.secondary;
    if (p.glow) {
      ctx.shadowColor = p.secondary;
      ctx.shadowBlur = 12;
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawEnergy(ctx, w, h, t, seed, p) {
    // Parabolic energy track + rolling sphere + live KE/PE bars (no formulas!)
    const padX = w * 0.12;
    const rw = w * 0.76;
    const trackY = (u) => h * 0.28 + Math.sin(u * Math.PI) * h * 0.46;

    ctx.strokeStyle = p.glassStroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const x = padX + u * rw;
      const y = trackY(u);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    const uPos = 0.5 + 0.42 * Math.sin(t * 1.6 + seed * 6);
    const sx = padX + uPos * rw;
    const sy = trackY(uPos);
    const ke = Math.sin(uPos * Math.PI);
    const pe = 1 - ke;

    // Kinetic & Potential live bars in corner
    const bx = w * 0.1;
    const by = h * 0.76;
    ctx.fillStyle = p.primary;
    ctx.fillRect(bx, by - ke * 26, 7, ke * 26);
    ctx.fillStyle = p.secondary;
    ctx.fillRect(bx + 11, by - pe * 26, 7, pe * 26);

    ctx.save();
    ctx.fillStyle = p.secondary;
    if (p.glow) {
      ctx.shadowColor = p.secondary;
      ctx.shadowBlur = 10;
    }
    ctx.beginPath();
    ctx.arc(sx, sy - 5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMechanics(ctx, w, h, t, seed, p) {
    // Projectile arc + vector arrow
    const x0 = w * 0.14;
    const y0 = h * 0.78;
    const x1 = w * 0.86;
    const peak = h * (0.22 + seed * 0.14);

    ctx.strokeStyle = p.axis;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.08, y0);
    ctx.lineTo(w * 0.92, y0);
    ctx.stroke();

    ctx.strokeStyle = p.primary;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i <= 32; i++) {
      const u = i / 32;
      const x = x0 + u * (x1 - x0);
      const y = y0 - 4 * (y0 - peak) * u * (1 - u);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    const u = ((t * 0.55 + seed) % 1 + 1) % 1;
    const px = x0 + u * (x1 - x0);
    const py = y0 - 4 * (y0 - peak) * u * (1 - u);
    const vx = (x1 - x0) * 0.09;
    const vy = -4 * (y0 - peak) * (1 - 2 * u) * 0.09;

    // Velocity vector
    ctx.strokeStyle = p.tertiary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + vx, py + vy);
    ctx.stroke();

    ctx.save();
    ctx.fillStyle = p.secondary;
    if (p.glow) {
      ctx.shadowColor = p.secondary;
      ctx.shadowBlur = 10;
    }
    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawInstrument(ctx, w, h, t, seed, p) {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = Math.min(w, h) * 0.34;

    ctx.strokeStyle = p.axis;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = p.primary;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.72, t * 0.6 + seed * 4, t * 0.6 + seed * 4 + Math.PI * 1.25);
    ctx.stroke();

    // Precision dial needle
    const a = Math.sin(t * 1.1 + seed * 6) * 1.1 - Math.PI * 0.5;
    ctx.strokeStyle = p.secondary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * r * 0.88, cy + Math.sin(a) * r * 0.88);
    ctx.stroke();

    ctx.fillStyle = p.ink;
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const RENDERERS = {
    prism: drawPrism,
    lens: drawLens,
    ripple: drawRipple,
    wave: drawWave,
    magnet: drawMagnet,
    circuit: drawCircuit,
    fluid: drawFluid,
    orbit: drawOrbit,
    quantum: drawQuantum,
    energy: drawEnergy,
    mechanics: drawMechanics,
    instrument: drawInstrument
  };

  function createEngine(paletteName) {
    const palette = PALETTES[paletteName] || PALETTES['optical-dark'];
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const visibleSet = new Set();
    const metaMap = new WeakMap();
    let rafId = 0;
    let startTime = performance.now();

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          visibleSet.add(entry.target);
          renderOne(entry.target, (performance.now() - startTime) * 0.001);
        } else {
          visibleSet.delete(entry.target);
        }
      }
      if (!reduced && visibleSet.size > 0 && !rafId) {
        rafId = requestAnimationFrame(loop);
      }
    }, { rootMargin: '80px 0px' });

    function renderOne(canvas, sec) {
      const meta = metaMap.get(canvas);
      if (!meta) return;
      const rect = canvas.getBoundingClientRect();
      const cw = Math.max(180, Math.round(rect.width || 280));
      const ch = Math.max(100, Math.round(rect.height || 168));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.scale(dpr, dpr);
      drawBackdrop(ctx, cw, ch, palette);
      const speed = meta.hovered ? 1.8 : 1.0;
      const fn = RENDERERS[meta.kind] || drawInstrument;
      fn(ctx, cw, ch, sec * speed, meta.seed, palette);
      ctx.restore();
    }

    function loop(now) {
      rafId = 0;
      if (visibleSet.size === 0) return;
      const sec = (now - startTime) * 0.001;
      visibleSet.forEach((canvas) => renderOne(canvas, sec));
      if (!reduced) rafId = requestAnimationFrame(loop);
    }

    function observeAll(rootEl) {
      if (!rootEl) return;
      const canvases = rootEl.querySelectorAll('canvas[data-sim-code]');
      canvases.forEach((cv) => {
        if (metaMap.has(cv)) return;
        const code = cv.dataset.simCode || '';
        const theme = cv.dataset.simTheme || '';
        const title = cv.dataset.simTitle || '';
        const meta = {
          kind: classifySim(code, theme, title),
          seed: hashStr(code),
          hovered: false
        };
        metaMap.set(cv, meta);
        const card = cv.closest('article, .sim-card, .rail-card, a');
        if (card) {
          card.addEventListener('pointerenter', () => { meta.hovered = true; });
          card.addEventListener('pointerleave', () => { meta.hovered = false; });
        }
        observer.observe(cv);
      });
    }

    function clear() {
      visibleSet.forEach((cv) => observer.unobserve(cv));
      visibleSet.clear();
    }

    return { observeAll, clear };
  }

  window.FizikSimThumbs = { createEngine, classifySim };
})();
