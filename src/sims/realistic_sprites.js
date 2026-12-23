/**
 * Photorealistic transparent PNG sprite cache & specialized renderers
 * for upgraded MEB TYMM 2D physics simulations.
 */
import { clamp } from '../core/math.js';

const SPRITE_VERSION = '9.46.191';
const SPRITE_CACHE = new Map();

export function getSimSprite(name) {
  let entry = SPRITE_CACHE.get(name);
  if (!entry) {
    entry = { img: null, ready: false, failed: false };
    SPRITE_CACHE.set(name, entry);
    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        entry.ready = true;
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
          window.dispatchEvent(new CustomEvent('tymm:sprite-loaded', { detail: { name } }));
        }
      };
      img.onerror = () => { entry.failed = true; };
      img.src = `./assets/sim-sprites/${name}.png?v=${SPRITE_VERSION}`;
      if (img.complete && img.naturalWidth > 0) entry.ready = true;
      entry.img = img;
    }
  }
  return entry.ready && entry.img && entry.img.naturalWidth > 0 ? entry.img : null;
}

/**
 * Draws a cached transparent PNG sprite with aspect-ratio preservation.
 * Supports both (ctx, name, cx, cy, targetW, opts) and (ctx, name, cx, cy, opts).
 * Returns drawn { w, h } or null if the sprite is not yet decoded.
 */
export function drawSimSprite(ctx, name, cx, cy, targetW, opts = {}) {
  if (targetW && typeof targetW === 'object') {
    opts = targetW;
    targetW = opts.targetW || 0;
  }
  const img = getSimSprite(name);
  if (!img) return null;
  const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
  let w = Number(targetW) || 0;
  let h = w * aspect;
  if (opts.targetH && !w) {
    h = Number(opts.targetH) || 0;
    w = h / Math.max(1e-3, aspect);
  }
  if (opts.maxH && h > opts.maxH) {
    h = Number(opts.maxH) || 0;
    w = h / Math.max(1e-3, aspect);
  }
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return null;

  ctx.save();
  ctx.translate(cx, cy);
  const rot = opts.angle ?? opts.rotation;
  if (rot) ctx.rotate(rot);
  if (opts.flipX) ctx.scale(-1, 1);
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;

  const anchorY = opts.anchorY || 'center';
  const dy = anchorY === 'bottom' ? -h : anchorY === 'top' ? 0 : -h * 0.5;

  if (opts.shadow) {
    ctx.shadowColor = opts.shadowColor || 'rgba(2, 6, 23, 0.42)';
    ctx.shadowBlur = opts.shadowBlur ?? 10;
    ctx.shadowOffsetY = opts.shadowOffsetY ?? 4;
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, -w * 0.5, dy, w, h);
  ctx.restore();
  return { w, h };
}

/**
 * Resolves Kepler orbiter visual type ('planet' | 'satellite' | 'comet')
 * from explicit selection or orbital eccentricity.
 */
export function resolveKeplerBody(selection, eccentricity, defaultKind = 'planet') {
  if (selection === 'planet' || selection === 'satellite' || selection === 'comet') {
    return selection;
  }
  const e = Number(eccentricity) || 0;
  if (e >= 0.58) return 'comet';
  if (e <= 0.08 && defaultKind === 'satellite') return 'satellite';
  return defaultKind;
}

/**
 * Draws a realistic orbiting celestial body (Earth-like planet, solar-panel
 * communications satellite, or comet with physically accurate star-opposite
 * ion & dust tails).
 */
export function drawKeplerOrbiter(ctx, {
  x, y, starX, starY, vx = 0, vy = 0, kind = 'planet', size = 28, t = 0, speedRatio = 1, distRatio = 1
}) {
  const dxStar = x - starX;
  const dyStar = y - starY;
  const awayAng = Math.atan2(dyStar, dxStar);
  const toStarAng = awayAng + Math.PI;

  if (kind === 'comet') {
    // Intensity grows strongly near perihelion (smaller distRatio)
    const prox = clamp(1.35 / Math.max(0.38, distRatio), 0.55, 2.2);
    const tailLen = clamp(size * 3.1 * prox, 44, 150);
    // Dust tail lags behind the orbital velocity vector (opposite to angular motion sign in screen space)
    const cross = dxStar * vy - dyStar * vx;
    const lagSign = Math.abs(cross) > 1e-6 ? -Math.sign(cross) : -1;

    ctx.save();
    ctx.translate(x, y);

    // 1) Broad curved dust tail (angled behind orbital velocity from anti-solar vector)
    ctx.save();
    ctx.rotate(awayAng + lagSign * 0.16);
    const dustG = ctx.createLinearGradient(0, 0, tailLen * 0.92, 0);
    dustG.addColorStop(0, 'rgba(254, 243, 199, 0.62)');
    dustG.addColorStop(0.35, 'rgba(253, 230, 138, 0.28)');
    dustG.addColorStop(1, 'rgba(253, 230, 138, 0)');
    ctx.fillStyle = dustG;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.22);
    ctx.quadraticCurveTo(tailLen * 0.45, -size * 0.52, tailLen * 0.92, -size * 0.85);
    ctx.lineTo(tailLen * 0.92, size * 0.55);
    ctx.quadraticCurveTo(tailLen * 0.42, size * 0.34, 0, size * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2) Straight luminous cyan-blue ion tail (strictly anti-solar)
    ctx.save();
    ctx.rotate(awayAng);
    const ionG = ctx.createLinearGradient(0, 0, tailLen * 1.15, 0);
    ionG.addColorStop(0, 'rgba(186, 230, 253, 0.92)');
    ionG.addColorStop(0.28, 'rgba(56, 189, 248, 0.52)');
    ionG.addColorStop(0.7, 'rgba(14, 165, 233, 0.14)');
    ionG.addColorStop(1, 'rgba(14, 165, 233, 0)');
    ctx.fillStyle = ionG;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.16);
    ctx.lineTo(tailLen * 1.15, -size * 0.36);
    ctx.lineTo(tailLen * 1.15, size * 0.36);
    ctx.lineTo(0, size * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 3) Glowing icy coma halo + rocky-ice nucleus
    const comaR = size * 0.72;
    const comaG = ctx.createRadialGradient(0, 0, 1, 0, 0, comaR);
    comaG.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
    comaG.addColorStop(0.32, 'rgba(186, 230, 253, 0.75)');
    comaG.addColorStop(0.7, 'rgba(56, 189, 248, 0.22)');
    comaG.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = comaG;
    ctx.beginPath();
    ctx.arc(0, 0, comaR, 0, Math.PI * 2);
    ctx.fill();

    // Irregular faceted icy nucleus
    const nucR = size * 0.26;
    const nucG = ctx.createRadialGradient(-nucR * 0.3, -nucR * 0.3, 1, 0, 0, nucR);
    nucG.addColorStop(0, '#f8fafc');
    nucG.addColorStop(0.55, '#cbd5e1');
    nucG.addColorStop(1, '#475569');
    ctx.fillStyle = nucG;
    ctx.beginPath();
    ctx.moveTo(nucR, 0);
    ctx.lineTo(nucR * 0.4, nucR * 0.85);
    ctx.lineTo(-nucR * 0.75, nucR * 0.65);
    ctx.lineTo(-nucR * 0.95, -nucR * 0.3);
    ctx.lineTo(-nucR * 0.25, -nucR * 0.9);
    ctx.lineTo(nucR * 0.7, -nucR * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (kind === 'satellite') {
    const satW = size * 1.95;
    // Soft communication aura
    ctx.save();
    const aura = ctx.createRadialGradient(x, y, 2, x, y, size * 0.95);
    aura.addColorStop(0, 'rgba(56, 189, 248, 0.26)');
    aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y, size * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const satAngle = Math.sin(t * 0.5) * 0.14;
    const drawn = drawSimSprite(ctx, 'satellite', x, y, satW, {
      angle: satAngle,
      shadow: true,
      shadowColor: 'rgba(14, 165, 233, 0.35)',
      shadowBlur: 10,
      shadowOffsetY: 0
    });
    if (!drawn) {
      // Minimal crisp fallback while image decodes
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-size * 0.9, -size * 0.16, size * 1.8, size * 0.32);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-size * 0.24, -size * 0.28, size * 0.48, size * 0.56);
      ctx.restore();
    }
    // Blinking green/cyan telemetry beacon
    if (Math.sin(t * 7.5) > 0.15) {
      ctx.save();
      ctx.fillStyle = '#34d399';
      ctx.shadowColor = '#34d399';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(x, y - size * 0.32, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }

  // Default: 'planet' — photorealistic Earth-like planet with star-aligned day/night terminator
  const r = size * 0.54;
  ctx.save();
  const limb = ctx.createRadialGradient(x, y, r * 0.72, x, y, r * 1.55);
  limb.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
  limb.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = limb;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const drawn = drawSimSprite(ctx, 'planet_earth', x, y, r * 2.08, {
    shadow: true,
    shadowColor: 'rgba(56, 189, 248, 0.42)',
    shadowBlur: 12,
    shadowOffsetY: 0
  });
  if (!drawn) {
    ctx.save();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Directional night-side shadow away from the star for 3D spherical realism
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  const lx = x + Math.cos(toStarAng) * r * 0.65;
  const ly = y + Math.sin(toStarAng) * r * 0.65;
  const shade = ctx.createRadialGradient(lx, ly, r * 0.22, x, y, r * 1.22);
  shade.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
  shade.addColorStop(0.62, 'rgba(2, 6, 23, 0.06)');
  shade.addColorStop(1, 'rgba(2, 6, 23, 0.58)');
  ctx.fillStyle = shade;
  ctx.fillRect(x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4);
  ctx.restore();
}
