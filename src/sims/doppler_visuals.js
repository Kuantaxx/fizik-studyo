/**
 * Ultra-realistic sprite & environment renderer shared by 10th & 12th grade Doppler simulations.
 * Loads transparent studio PNG sprites for Turkish 112 Emergency Ambulance & Supersonic Fighter Jet.
 */
import { clamp } from '../core/math.js';

const SPRITE_VERSION = '9.46.162';
const spriteCache = {
  ambulans: { img: null, ready: false, failed: false },
  jet: { img: null, ready: false, failed: false }
};

function resolveDopplerAsset(relPath) {
  try {
    const base = (typeof document !== 'undefined' && document.baseURI)
      || (typeof window !== 'undefined' && window.location?.href)
      || '';
    if (base) return new URL(relPath, base).href;
  } catch (_) {}
  return relPath;
}

function getSprite(kind) {
  const entry = spriteCache[kind];
  if (!entry) return null;
  if (!entry.img && typeof Image !== 'undefined') {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { entry.ready = true; };
    img.onerror = () => { entry.failed = true; };
    const file = kind === 'ambulans' ? 'ambulance.png' : 'jet.png';
    img.src = `${resolveDopplerAsset(`assets/doppler/${file}`)}?v=${SPRITE_VERSION}`;
    entry.img = img;
  }
  return entry.ready && entry.img && entry.img.naturalWidth > 0 ? entry.img : null;
}

/** Resolves whether to render the 112 Ambulance or the Supersonic Fighter Jet. */
export function resolveDopplerVehicle(aracChoice, vSourceMs) {
  if (aracChoice === 'ambulans') return 'ambulans';
  if (aracChoice === 'jet') return 'jet';
  return Number(vSourceMs || 0) <= 165 ? 'ambulans' : 'jet';
}

/** Draws an atmospheric highway (ambulance) or high-altitude stratosphere (jet) backdrop. */
export function drawDopplerEnvironment(ctx, x, y, w, h, cy, vehicleKind, isSupersonic, dark, t = 0) {
  if (vehicleKind === 'ambulans') {
    // Dusk/evening acoustic highway test track
    const roadTop = cy + 16;
    const skyGrad = ctx.createLinearGradient(0, y, 0, roadTop);
    if (dark) {
      skyGrad.addColorStop(0, '#040b18');
      skyGrad.addColorStop(0.62, '#0c1d38');
      skyGrad.addColorStop(1, '#162d4f');
    } else {
      skyGrad.addColorStop(0, '#38bdf8');
      skyGrad.addColorStop(0.65, '#bae6fd');
      skyGrad.addColorStop(1, '#e0f2fe');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(x, y, w, Math.max(0, roadTop - y));

    // Distant subtle horizon hills / skyline silhouette
    ctx.fillStyle = dark ? 'rgba(15, 29, 52, 0.85)' : 'rgba(100, 149, 196, 0.35)';
    ctx.beginPath();
    ctx.moveTo(x, roadTop);
    for (let px = 0; px <= w; px += 28) {
      const hill = 6 + Math.sin(px * 0.018) * 5 + Math.cos(px * 0.041) * 3;
      ctx.lineTo(x + px, roadTop - hill);
    }
    ctx.lineTo(x + w, roadTop);
    ctx.closePath();
    ctx.fill();

    // Textured asphalt road surface
    const roadH = Math.max(24, y + h - roadTop);
    const roadGrad = ctx.createLinearGradient(0, roadTop, 0, roadTop + roadH);
    roadGrad.addColorStop(0, dark ? '#1e293b' : '#475569');
    roadGrad.addColorStop(0.18, dark ? '#0f172a' : '#334155');
    roadGrad.addColorStop(1, dark ? '#060c17' : '#1e293b');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(x, roadTop, w, roadH);

    // Road shoulder highlight line
    ctx.strokeStyle = dark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, roadTop + 2);
    ctx.lineTo(x + w, roadTop + 2);
    ctx.stroke();

    // Dashed highway center markings
    const laneY = roadTop + Math.min(24, roadH * 0.36);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.32)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([18, 16]);
    ctx.beginPath();
    ctx.moveTo(x + 8, laneY);
    ctx.lineTo(x + w - 8, laneY);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // High-altitude stratospheric flight corridor
    const skyGrad = ctx.createLinearGradient(0, y, 0, y + h);
    if (dark) {
      skyGrad.addColorStop(0, '#020612');
      skyGrad.addColorStop(0.45, isSupersonic ? '#0f172a' : '#081832');
      skyGrad.addColorStop(0.85, isSupersonic ? '#1b1429' : '#0c2344');
      skyGrad.addColorStop(1, '#050d1c');
    } else {
      skyGrad.addColorStop(0, '#0369a1');
      skyGrad.addColorStop(0.55, '#38bdf8');
      skyGrad.addColorStop(1, '#bae6fd');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(x, y, w, h);

    // Soft high-altitude cirrus cloud wisps with subtle parallax drift
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const drift = ((t * (12 + i * 4)) % (w + 180));
      const cx = x + w + 90 - drift;
      const cyCloud = y + 26 + ((i * 53) % Math.max(40, h - 56));
      const rx = 56 + (i % 3) * 28;
      const ry = 8 + (i % 2) * 5;
      const cg = ctx.createRadialGradient(cx, cyCloud, 2, cx, cyCloud, rx);
      cg.addColorStop(0, dark ? 'rgba(186, 230, 253, 0.09)' : 'rgba(255, 255, 255, 0.36)');
      cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cyCloud, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Subtle acoustic measurement grid overlay
  ctx.strokeStyle = dark ? 'rgba(148,163,184,0.07)' : 'rgba(15,23,42,0.08)';
  ctx.lineWidth = 1;
  const gridStep = Math.max(40, Math.round(w / 12));
  for (let gx = x + gridStep; gx < x + w; gx += gridStep) {
    ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke();
  }
}

/** Draws the ultra-realistic 112 Ambulance or Supersonic Jet sprite with live optical FX. */
export function drawDopplerVehicle(ctx, sx, cy, vehicleKind, mach, vs, t = 0) {
  // Trigger preloading of both sprites so switching is instant
  getSprite('ambulans');
  getSprite('jet');
  const img = getSprite(vehicleKind);

  ctx.save();
  ctx.translate(sx, cy);

  if (vehicleKind === 'ambulans') {
    const drawW = 108;
    const drawH = 50;
    const wheelY = 16;
    const topY = wheelY - drawH * 222 / 223;

    // Ground contact shadow under tires
    const sh = ctx.createRadialGradient(0, wheelY + 2, 6, 0, wheelY + 2, drawW * 0.54);
    sh.addColorStop(0, 'rgba(2, 6, 23, 0.78)');
    sh.addColorStop(0.65, 'rgba(2, 6, 23, 0.34)');
    sh.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(0, wheelY + 2, drawW * 0.54, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Headlight volumetric beam shining forward onto the road
    const hlGrad = ctx.createLinearGradient(drawW * 0.44, 4, drawW * 0.44 + 78, 12);
    hlGrad.addColorStop(0, 'rgba(254, 249, 195, 0.46)');
    hlGrad.addColorStop(0.55, 'rgba(254, 249, 195, 0.14)');
    hlGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = hlGrad;
    ctx.beginPath();
    ctx.moveTo(drawW * 0.44, 0);
    ctx.lineTo(drawW * 0.44 + 82, -10);
    ctx.lineTo(drawW * 0.44 + 82, 22);
    ctx.lineTo(drawW * 0.44, 10);
    ctx.closePath();
    ctx.fill();

    // Draw ultra-realistic 112 Ambulance PNG sprite
    if (img) {
      ctx.drawImage(img, -drawW * 0.5, topY, drawW, drawH);
    } else {
      // Graceful fallback while image finishes loading on very first frame
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-32, -14, 64, 26);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-32, -2, 64, 5);
      ctx.fillStyle='#111820';
      for(const x of [-21,21]){
        ctx.beginPath();ctx.arc(x,wheelY-6,6,0,Math.PI*2);ctx.fill();
      }
    }

    // Live alternating red & blue rooftop emergency LED flares + subtle asphalt reflection
    const phase = Math.sin(t * 18);
    const frontCol = phase >= 0 ? '#38bdf8' : '#ef4444';
    const rearCol = phase >= 0 ? '#ef4444' : '#38bdf8';
    const drawSirenFlare = (fx, fy, col, intensity) => {
      const rg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 20 * intensity);
      rg.addColorStop(0, '#ffffff');
      rg.addColorStop(0.24, col);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(fx, fy, 20 * intensity, 0, Math.PI * 2);
      ctx.fill();
    };
    drawSirenFlare(9, topY + 3, frontCol, 0.85 + 0.3 * Math.abs(phase));
    drawSirenFlare(-36, topY + 3, rearCol, 0.72 + 0.25 * Math.abs(phase));

    // Specular siren color reflection on wet asphalt beneath ambulance
    const refG = ctx.createRadialGradient(0, wheelY + 6, 4, 0, wheelY + 6, 44);
    refG.addColorStop(0, phase >= 0 ? 'rgba(56,189,248,0.22)' : 'rgba(239,68,68,0.22)');
    refG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = refG;
    ctx.beginPath();
    ctx.ellipse(0, wheelY + 6, 44, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const drawW = 132;
    const drawH = 30;
    const halfW = drawW * 0.5;
    const halfH = drawH * 0.5;

    // Multi-layered animated supersonic afterburner exhaust plume with Mach shock diamonds
    if (vs > 15) {
      const flameLen = 28 + clamp(mach, 0.1, 1.8) * 34 + Math.sin(t * 48) * 4;
      const nozzleX = -halfW + 10;
      const nozzleY = 1.5;

      // Outer luminous exhaust plume
      const outerEx = ctx.createLinearGradient(nozzleX - flameLen, nozzleY, nozzleX, nozzleY);
      outerEx.addColorStop(0, 'rgba(249, 115, 22, 0)');
      outerEx.addColorStop(0.42, 'rgba(251, 146, 60, 0.58)');
      outerEx.addColorStop(0.78, 'rgba(253, 224, 71, 0.88)');
      outerEx.addColorStop(1, 'rgba(224, 242, 254, 0.98)');
      ctx.fillStyle = outerEx;
      ctx.beginPath();
      ctx.moveTo(nozzleX, nozzleY - 5.2);
      ctx.lineTo(nozzleX - flameLen, nozzleY);
      ctx.lineTo(nozzleX, nozzleY + 5.2);
      ctx.closePath();
      ctx.fill();

      // Inner blue-white plasma core + shock diamonds
      const coreLen = flameLen * 0.62;
      const coreEx = ctx.createLinearGradient(nozzleX - coreLen, nozzleY, nozzleX, nozzleY);
      coreEx.addColorStop(0, 'rgba(56, 189, 248, 0)');
      coreEx.addColorStop(0.5, 'rgba(186, 230, 253, 0.85)');
      coreEx.addColorStop(1, '#ffffff');
      ctx.fillStyle = coreEx;
      ctx.beginPath();
      ctx.moveTo(nozzleX, nozzleY - 2.6);
      ctx.lineTo(nozzleX - coreLen, nozzleY);
      ctx.lineTo(nozzleX, nozzleY + 2.6);
      ctx.closePath();
      ctx.fill();
    }

    // Draw ultra-realistic 5th-Gen Supersonic Fighter Jet PNG sprite
    if (img) {
      ctx.drawImage(img, -halfW, -halfH, drawW, drawH);
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(32, 0); ctx.lineTo(-24, -10); ctx.lineTo(-18, 0); ctx.lineTo(-24, 10); ctx.closePath();
      ctx.fill();
    }

    // Transonic / Supersonic Prandtl–Glauert condensation vapor cloud hugging fuselage
    if (mach >= 0.94) {
      const vaporAlpha = clamp((mach - 0.92) * 2.2, 0.14, 0.42);
      const vg = ctx.createRadialGradient(-4, 0, 2, -10, 0, 32);
      vg.addColorStop(0, `rgba(241, 245, 249, ${vaporAlpha})`);
      vg.addColorStop(0.55, `rgba(186, 230, 253, ${vaporAlpha * 0.55})`);
      vg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-26, -26);
      ctx.quadraticCurveTo(-18, 0, -26, 26);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}
