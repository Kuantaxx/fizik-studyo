/* ============================================================================
 * DENEYAP ATÖLYESİ — MODERN & İLERİ FİZİK ALT DALLARI MODÜLÜ
 *  1. Atom Fiziği: Gaz Boşalma Tayf Tüpü (H, He, Ne, Na, Hg gerçek çizgi tayfı)
 *  2. Katıhâl Fiziği: Yarı İletkenler, Band Aralığı, Süper İletkenlik & Meissner
 *  3. Nükleer Fizik: α / β / γ Radyoaktivite, Zırhlama, Geiger-Müller & Yarı Ömür
 *  4. Yüksek Enerji & Plazma: Parçacık Hızlandırıcı, Lorentz Sapması & Kütle Spektrometresi
 * ========================================================================== */

import { clamp, wavelengthToColor } from './math.js';
import { drawApparatusBench, drawPillBadge, drawMeter } from './sandbox_apparatus.js';

const FONT_MONO = "'JetBrains Mono', ui-monospace, monospace";
const FONT_SANS = "'Inter', system-ui, sans-serif";
const HC_EV_NM = 1239.84198;
const K_B_EV = 8.617333e-5;
const E_CHARGE = 1.602176634e-19;
const AMU_KG = 1.6605390666e-27;
const C_LIGHT = 299792458;

function withAlpha(color, a) {
  const alpha = clamp(a, 0, 1).toFixed(3);
  if (!color) return `rgba(56,189,248,${alpha})`;
  if (color.startsWith('rgb(')) return `rgba(${color.slice(4, -1)},${alpha})`;
  if (color.startsWith('rgba(')) return color;
  if (color[0] === '#') {
    const h = color.length === 4 ? `#${color[1]}${color[1]}${color[2]}${color[2]}${color[3]}${color[3]}` : color;
    const n = parseInt(h.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
  }
  return color;
}

/* ============================================================================
 * 1. ATOM FİZİĞİ — GAZ BOŞALMA TAYF TÜPÜ (GERÇEK NIST DALGA BOYLARI)
 * ========================================================================== */

export const ATOMIC_GASES = {
  hydrogen: {
    name: 'Hidrojen (H)',
    glow: '#e879f9',
    thresholdV: 10.2,
    ionizationV: 13.6,
    lines: [
      { nm: 656.3, rel: 1.0, label: 'Hα' },
      { nm: 486.1, rel: 0.72, label: 'Hβ' },
      { nm: 434.0, rel: 0.48, label: 'Hγ' },
      { nm: 410.2, rel: 0.30, label: 'Hδ' },
    ],
  },
  helium: {
    name: 'Helyum (He)',
    glow: '#fdba74',
    thresholdV: 19.8,
    ionizationV: 24.6,
    lines: [
      { nm: 706.5, rel: 0.55 },
      { nm: 667.8, rel: 0.78 },
      { nm: 587.6, rel: 1.0, label: 'D3' },
      { nm: 501.6, rel: 0.68 },
      { nm: 471.3, rel: 0.45 },
      { nm: 447.1, rel: 0.82 },
    ],
  },
  neon: {
    name: 'Neon (Ne)',
    glow: '#fb7185',
    thresholdV: 16.6,
    ionizationV: 21.6,
    lines: [
      { nm: 640.2, rel: 1.0 },
      { nm: 633.4, rel: 0.84 },
      { nm: 614.3, rel: 0.90 },
      { nm: 609.6, rel: 0.76 },
      { nm: 585.2, rel: 0.92 },
      { nm: 540.1, rel: 0.42 },
    ],
  },
  sodium: {
    name: 'Sodyum (Na)',
    glow: '#facc15',
    thresholdV: 2.1,
    ionizationV: 5.14,
    lines: [
      { nm: 616.1, rel: 0.32 },
      { nm: 589.6, rel: 0.96, label: 'D1' },
      { nm: 589.0, rel: 1.0, label: 'D2' },
      { nm: 568.8, rel: 0.42 },
    ],
  },
  mercury: {
    name: 'Cıva (Hg)',
    glow: '#67e8f9',
    thresholdV: 4.9,
    ionizationV: 10.4,
    lines: [
      { nm: 579.1, rel: 0.80 },
      { nm: 577.0, rel: 0.76 },
      { nm: 546.1, rel: 1.0, label: 'Yeşil' },
      { nm: 435.8, rel: 0.92, label: 'Mavi' },
      { nm: 404.7, rel: 0.65, label: 'Mor' },
    ],
  },
};

export function evaluateSpectrumTube(item) {
  const gasKey = ATOMIC_GASES[item?.gas] ? item.gas : 'hydrogen';
  const gas = ATOMIC_GASES[gasKey];
  const voltage = clamp(Number(item?.voltage ?? 14), 0, 26);
  const excited = voltage >= gas.thresholdV;
  const strength = excited ? clamp(0.35 + (voltage - gas.thresholdV) / Math.max(4, gas.ionizationV - gas.thresholdV + 4) * 0.65, 0.35, 1) : 0;
  const strongest = gas.lines.reduce((a, b) => (b.rel > a.rel ? b : a), gas.lines[0]);
  const photonEv = HC_EV_NM / strongest.nm;
  return { gasKey, gas, voltage, excited, strength, strongest, photonEv };
}

export function renderSpectrumTube2D(ctx, item, selected, t = 0) {
  const { gas, voltage, excited, strength, strongest, photonEv } = evaluateSpectrumTube(item);
  ctx.save();
  ctx.translate(item.x, item.y);

  // Chassis base
  const hw = 152, hh = 74;
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = selected ? '#f0622d' : '#334155';
  ctx.lineWidth = selected ? 2.4 : 1.4;
  ctx.beginPath();
  ctx.roundRect(-hw, -hh, hw * 2, hh * 2, 12);
  ctx.fill();
  ctx.stroke();

  // Header
  ctx.fillStyle = '#f1f5f9';
  ctx.font = `700 12px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText(gas.name, -hw + 12, -hh + 18);
  ctx.fillStyle = excited ? '#38bdf8' : '#94a3b8';
  ctx.font = `600 10.5px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(`${voltage.toFixed(1)} V · ${excited ? `${strongest.nm} nm (${photonEv.toFixed(2)} eV)` : `Eşik ${gas.thresholdV} V`}`, hw - 12, -hh + 18);

  // Discharge glass tube & electrodes
  const ty = -24;
  ctx.fillStyle = '#475569';
  ctx.fillRect(-124, ty - 11, 20, 22);
  ctx.fillRect(104, ty - 11, 20, 22);
  if (excited) {
    const pulse = 0.88 + 0.12 * Math.sin(t * 7);
    const glowGrad = ctx.createLinearGradient(-104, ty - 16, -104, ty + 16);
    glowGrad.addColorStop(0, withAlpha(gas.glow, 0));
    glowGrad.addColorStop(0.5, withAlpha(gas.glow, 0.52 * strength * pulse));
    glowGrad.addColorStop(1, withAlpha(gas.glow, 0));
    ctx.fillStyle = glowGrad;
    ctx.fillRect(-104, ty - 18, 208, 36);
  }
  ctx.fillStyle = excited ? withAlpha(gas.glow, 0.78 * strength) : 'rgba(148,163,184,0.16)';
  ctx.strokeStyle = 'rgba(226,232,240,0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-104, ty - 9, 208, 18, 9);
  ctx.fill();
  ctx.stroke();
  if (excited) {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(-98, ty - 2.5, 196, 5);
  }

  // Live Line Spectrum bar (380 nm -> 720 nm)
  const sx = -132, sy = 8, sw = 264, sh = 40;
  ctx.fillStyle = '#020617';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(sx, sy, sw, sh, 6);
  ctx.fill();
  ctx.stroke();

  if (excited) {
    for (const line of gas.lines) {
      const frac = clamp((line.nm - 380) / (720 - 380), 0.02, 0.98);
      const lx = sx + frac * sw;
      const col = wavelengthToColor(line.nm);
      ctx.save();
      ctx.strokeStyle = withAlpha(col, 0.35 * line.rel * strength);
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(lx, sy + 2); ctx.lineTo(lx, sy + sh - 2); ctx.stroke();
      ctx.strokeStyle = withAlpha(col, (0.5 + 0.5 * line.rel) * strength);
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(lx, sy + 2); ctx.lineTo(lx, sy + sh - 2); ctx.stroke();
      ctx.restore();
    }
  } else {
    ctx.fillStyle = '#64748b';
    ctx.font = `500 10.5px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(`Uyarılma için gerilimi ≥ ${gas.thresholdV} V yap`, 0, sy + 24);
  }

  // Wavelength scale ticks
  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 9.5px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  for (const nm of [400, 480, 560, 640, 700]) {
    const lx = sx + ((nm - 380) / 340) * sw;
    ctx.fillText(`${nm}`, lx, sy + sh + 12);
  }

  ctx.restore();
}

export function buildSpectrumTube3D(view, group) {
  const THREE = view.THREE;
  const dark = view.material('#1e2530', 0.55, 0.35);
  const brass = view.material('#d49b38', 0.32, 0.72);
  view.box(group, 270, 12, 120, dark, 0, 6, 0);
  // Left & right HV electrode posts
  view.box(group, 22, 48, 28, dark, -104, 34, 0);
  view.box(group, 22, 48, 28, dark, 104, 34, 0);
  view.cylinder(group, 7, 7, 16, brass, -90, 44, 0).rotation.z = Math.PI / 2;
  view.cylinder(group, 7, 7, 16, brass, 90, 44, 0).rotation.z = Math.PI / 2;
  // Glowing plasma column
  const plasmaMat = new THREE.MeshStandardMaterial({
    color: '#e879f9', emissive: '#e879f9', emissiveIntensity: 0.2, roughness: 0.2, metalness: 0.05, transparent: true, opacity: 0.9,
  });
  const plasma = view.cylinder(group, 8, 8, 172, plasmaMat, 0, 44, 0);
  plasma.rotation.z = Math.PI / 2;
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#e2e8f0', roughness: 0.08, transmission: 0.75, transparent: true, opacity: 0.35 });
  const glass = view.cylinder(group, 13, 13, 180, glassMat, 0, 44, 0);
  glass.rotation.z = Math.PI / 2;
  // Spectrum display screen in front
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 64;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const screenMat = new THREE.MeshBasicMaterial({ map: tex });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(210, 46), screenMat);
  screen.position.set(0, 32, 44);
  screen.rotation.x = -0.35;
  group.add(screen);
  const label = view.label(group, 'Gaz Tayfı', 180, 26, 0, 82, 0, 'front');
  return { plasmaMat, screenCanvas: canvas, screenTex: tex, label, lastKey: '' };
}

export function updateSpectrumTube3D(view, device, item) {
  const info = evaluateSpectrumTube(item);
  device.plasmaMat.color.set(info.excited ? info.gas.glow : '#334155');
  device.plasmaMat.emissive.set(info.gas.glow);
  device.plasmaMat.emissiveIntensity = info.excited ? 1.8 * info.strength : 0.04;
  view.text(device.label, `${info.gas.name} · ${info.excited ? `${info.strongest.nm} nm` : `${info.voltage.toFixed(1)} V`}`);

  const key = `${info.gasKey}:${info.excited}:${info.strength.toFixed(2)}`;
  if (device.lastKey === key) return;
  device.lastKey = key;
  const c = device.screenCanvas;
  const g = c.getContext('2d');
  g.fillStyle = '#060a14';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#334155';
  g.lineWidth = 2;
  g.strokeRect(2, 2, c.width - 4, c.height - 4);
  if (info.excited) {
    for (const line of info.gas.lines) {
      const x = clamp((line.nm - 380) / 340, 0.03, 0.97) * c.width;
      const col = wavelengthToColor(line.nm);
      g.strokeStyle = withAlpha(col, 0.4 * line.rel);
      g.lineWidth = 10;
      g.beginPath(); g.moveTo(x, 6); g.lineTo(x, c.height - 6); g.stroke();
      g.strokeStyle = col;
      g.lineWidth = 3.5;
      g.beginPath(); g.moveTo(x, 6); g.lineTo(x, c.height - 6); g.stroke();
    }
  } else {
    g.fillStyle = '#94a3b8';
    g.font = 'bold 14px sans-serif';
    g.textAlign = 'center';
    g.fillText(`Eşik gerilimi: ${info.gas.thresholdV} V`, c.width / 2, 36);
  }
  device.screenTex.needsUpdate = true;
}

/* ============================================================================
 * 2. KATIHÂL FİZİĞİ — YARI İLETKEN, BAND ARALIĞI & SÜPER İLETKEN (MEISSNER)
 * ========================================================================== */

export const SOLID_MATERIALS = {
  ybco: { name: 'YBCO Süper İletken', kind: 'superconductor', color: '#334155', accent: '#38bdf8', tc: 92, bc0: 1.8, eg: 0, r300: 12 },
  niobium: { name: 'Niyobyum Süper İletken', kind: 'superconductor', color: '#64748b', accent: '#22d3ee', tc: 9.25, bc0: 0.2, eg: 0, r300: 2.5 },
  silicon: { name: 'Saf Silisyum', kind: 'semiconductor', color: '#475569', accent: '#f59e0b', eg: 1.12, r300: 240 },
  silicon_n: { name: 'N-Tipi Silisyum', kind: 'semiconductor', doping: 'n', color: '#1e3a5f', accent: '#38bdf8', eg: 1.12, r300: 18 },
  silicon_p: { name: 'P-Tipi Silisyum', kind: 'semiconductor', doping: 'p', color: '#4c1d3d', accent: '#f472b6', eg: 1.12, r300: 24 },
  germanium: { name: 'Germanyum', kind: 'semiconductor', color: '#52525b', accent: '#fb923c', eg: 0.67, r300: 68 },
  copper: { name: 'Bakır', kind: 'metal', color: '#c87542', accent: '#fb923c', eg: 0, r300: 1.68, alpha: 0.0039 },
  quartz: { name: 'Kuartz', kind: 'insulator', color: '#94a3b8', accent: '#cbd5e1', eg: 9.0, r300: 1e9 },
};

export function createSolidState() {
  return {
    material: 'ybco',
    temperature: 77,   // K (4 .. 600 K)
    fieldB: 0.35,      // T (0 .. 2.0 T)
    voltage: 3.0,      // V (0.5 .. 12 V)
    light: 20,         // % (0 .. 100%)
    t: 0,
  };
}

export function configureSolidState(state, preset = 'ybco_meissner') {
  const presets = {
    ybco_meissner: { material: 'ybco', temperature: 77, fieldB: 0.35, voltage: 3.0, light: 0 },
    silicon_temp: { material: 'silicon', temperature: 300, fieldB: 0, voltage: 5.0, light: 40 },
    doping_pn: { material: 'silicon_n', temperature: 300, fieldB: 0, voltage: 3.0, light: 10 },
    metal_vs_semi: { material: 'copper', temperature: 300, fieldB: 0, voltage: 3.0, light: 0 },
    niobium_cryo: { material: 'niobium', temperature: 4, fieldB: 0.12, voltage: 2.0, light: 0 },
  };
  Object.assign(state, presets[preset] || presets.ybco_meissner, { t: 0 });
}

export function solidResistanceAt(matKey, T, B = 0, light = 0) {
  const mat = SOLID_MATERIALS[matKey] || SOLID_MATERIALS.ybco;
  const temp = clamp(T, 4, 600);
  if (mat.kind === 'superconductor') {
    const bcT = temp < mat.tc ? mat.bc0 * (1 - (temp / mat.tc) ** 2) : 0;
    if (temp < mat.tc && B < bcT) return { R: 0, superconducting: true, bcT };
    const normalR = mat.r300 * (0.28 + 0.72 * (temp / 300));
    return { R: normalR, superconducting: false, bcT };
  }
  if (mat.kind === 'metal') {
    const R = Math.max(0.08, mat.r300 * (1 + mat.alpha * (temp - 293)));
    return { R, superconducting: false, bcT: 0 };
  }
  if (mat.kind === 'semiconductor') {
    const expRef = Math.exp(-mat.eg / (2 * K_B_EV * 300));
    const expNow = Math.exp(-mat.eg / (2 * K_B_EV * temp));
    const thermalRatio = clamp((expNow / Math.max(1e-30, expRef)) * Math.pow(temp / 300, 1.5), 1e-4, 400);
    const photoBoost = 1 + (clamp(light, 0, 100) / 100) * 3.5;
    const R = clamp(mat.r300 / (thermalRatio * photoBoost), 0.4, 250000);
    return { R, superconducting: false, bcT: 0 };
  }
  return { R: mat.r300, superconducting: false, bcT: 0 };
}

export function evaluateSolidState(state) {
  const matKey = SOLID_MATERIALS[state.material] ? state.material : 'ybco';
  const mat = SOLID_MATERIALS[matKey];
  const { R, superconducting, bcT } = solidResistanceAt(matKey, state.temperature, state.fieldB, state.light);
  const currentMa = superconducting ? 999.9 : clamp((state.voltage / Math.max(0.01, R)) * 1000, 0, 999.9);
  const levitation = superconducting ? clamp(0.45 + (1 - state.fieldB / Math.max(0.05, bcT)) * 0.55, 0.25, 1) : 0;
  return { matKey, mat, R, superconducting, bcT, currentMa, levitation };
}

export function solidStatePlot(state) {
  const matKey = SOLID_MATERIALS[state.material] ? state.material : 'ybco';
  const mat = SOLID_MATERIALS[matKey];
  const cur = evaluateSolidState(state);
  const maxR = mat.kind === 'insulator' ? 10 : mat.kind === 'semiconductor' ? Math.min(800, mat.r300 * 2.5) : Math.max(4, mat.r300 * 2.1);
  return {
    title: `${mat.name} · R(T) Eğrisi`,
    xLabel: 'Sıcaklık T (K)',
    yLabel: mat.kind === 'insulator' ? 'Bağıl direnç' : 'Direnç R (Ω)',
    color: mat.accent,
    xMin: 4,
    xMax: 500,
    yMin: 0,
    yMax: maxR,
    curveFn: (T) => {
      const { R } = solidResistanceAt(matKey, T, state.fieldB, state.light);
      return mat.kind === 'insulator' ? 9.6 : Math.min(maxR, R);
    },
    point: { x: state.temperature, y: mat.kind === 'insulator' ? 9.6 : Math.min(maxR, cur.R) },
  };
}

export function renderSolidState2D(ctx, w, h, state, pal) {
  drawApparatusBench(ctx, w, h, pal, 'heat');
  const dark = !pal.light;
  const info = evaluateSolidState(state);
  const cx = w * 0.34, baseY = h * 0.72;

  // Cryostat / Thermal stage
  const tempNorm = clamp((state.temperature - 4) / 596, 0, 1);
  const ringCol = state.temperature < 105 ? '#38bdf8' : state.temperature > 380 ? '#f97316' : '#64748b';
  ctx.save();
  // Pedestal base
  ctx.fillStyle = dark ? '#1e2430' : '#cbd5e1';
  ctx.strokeStyle = ringCol;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(cx - 120, baseY, 240, 44, 10);
  ctx.fill();
  ctx.stroke();

  // Cryo nitrogen mist when T < 110 K
  if (state.temperature < 110) {
    for (let i = 0; i < 9; i++) {
      const px = cx - 96 + ((i * 29 + state.t * 18) % 192);
      const py = baseY - 6 - ((i * 17 + state.t * 22) % 36);
      const rad = 14 + (i % 3) * 6;
      const mist = ctx.createRadialGradient(px, py, 2, px, py, rad);
      mist.addColorStop(0, 'rgba(186, 230, 253, 0.28)');
      mist.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = mist;
      ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Solid sample puck
  ctx.fillStyle = info.mat.color;
  ctx.strokeStyle = info.superconducting ? '#38bdf8' : (dark ? '#94a3b8' : '#334155');
  ctx.lineWidth = info.superconducting ? 2.6 : 1.5;
  ctx.beginPath();
  ctx.roundRect(cx - 72, baseY - 30, 144, 30, 6);
  ctx.fill();
  ctx.stroke();

  // Levitating or resting magnet (Meissner effect!)
  const hoverH = info.superconducting ? (44 + info.levitation * 38 + Math.sin(state.t * 3.5) * 4) : 0;
  const magY = baseY - 30 - 26 - hoverH;
  if (info.superconducting && state.fieldB > 0.02) {
    // Meissner expelled magnetic field lines curving around the disk!
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    for (const sgn of [-1, 1]) {
      for (const spread of [34, 62]) {
        ctx.beginPath();
        ctx.moveTo(cx + sgn * 18, magY + 26);
        ctx.bezierCurveTo(cx + sgn * (spread + 20), baseY - 42, cx + sgn * (spread + 68), baseY - 22, cx + sgn * (spread + 58), baseY + 12);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
  }
  // Bar magnet N/S
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(cx - 42, magY, 42, 24);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(cx, magY, 42, 24);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(cx - 42, magY, 84, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 11px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('N', cx - 21, magY + 16);
  ctx.fillText('S', cx + 21, magY + 16);

  drawPillBadge(ctx, info.superconducting ? 'MEISSNER · R = 0 Ω (SÜPER İLETKEN)' : `${info.mat.name}`, cx, baseY + 22, {
    dark: true, color: info.superconducting ? '#38bdf8' : '#f8fafc', size: 11.5,
  });

  // Right side: Live Energy Band Diagram
  const bx = w * 0.56, by = 68, bw = w * 0.39, bh = h - 136;
  ctx.fillStyle = dark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(248, 250, 252, 0.94)';
  ctx.strokeStyle = dark ? 'rgba(148,163,184,0.28)' : 'rgba(15,23,42,0.16)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = pal.text;
  ctx.font = `700 13px ${FONT_SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('Enerji Band Diyagramı', bx + 16, by + 26);

  const gapPx = info.mat.kind === 'metal' || info.mat.kind === 'superconductor' ? 0
    : info.mat.kind === 'insulator' ? 116 : clamp(info.mat.eg * 62, 32, 86);
  const bandH = 74;
  const midY = by + bh * 0.52;
  const condTop = midY - gapPx * 0.5 - bandH;
  const valTop = midY + gapPx * 0.5;

  // Conduction band
  ctx.fillStyle = 'rgba(56, 189, 248, 0.20)';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(bx + 24, condTop, bw - 48, bandH, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = dark ? '#bae6fd' : '#0369a1';
  ctx.font = `600 11px ${FONT_SANS}`;
  ctx.fillText('İletkenlik Bandı', bx + 34, condTop + 18);

  // Valence band
  ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
  ctx.strokeStyle = '#f59e0b';
  ctx.beginPath(); ctx.roundRect(bx + 24, valTop, bw - 48, bandH, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = dark ? '#fde68a' : '#b45309';
  ctx.fillText('Değerlik Bandı', bx + 34, valTop + bandH - 10);

  if (gapPx > 6) {
    if (info.mat.doping === 'n') {
      ctx.strokeStyle = '#38bdf8';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(bx + 32, condTop + bandH + 10); ctx.lineTo(bx + bw - 32, condTop + bandH + 10); ctx.stroke();
      ctx.setLineDash([]);
    } else if (info.mat.doping === 'p') {
      ctx.strokeStyle = '#f472b6';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(bx + 32, valTop - 10); ctx.lineTo(bx + bw - 32, valTop - 10); ctx.stroke();
      ctx.setLineDash([]);
    }
    const label = info.mat.doping === 'n' ? `N-Tipi Verici Düzeyi · E_g = ${info.mat.eg.toFixed(2)} eV`
      : info.mat.doping === 'p' ? `P-Tipi Alıcı Düzeyi · E_g = ${info.mat.eg.toFixed(2)} eV`
      : `Yasak Aralık E_g = ${info.mat.eg.toFixed(2)} eV`;
    drawPillBadge(ctx, label, bx + bw * 0.5, midY, {
      dark: true, color: info.mat.doping ? info.mat.accent : '#e2e8f0', size: 10.5,
    });
  } else {
    drawPillBadge(ctx, info.superconducting ? 'Cooper Çiftleri · Sıfır Direnç' : 'Bantlar Örtüşür (E_g = 0 eV)', bx + bw * 0.5, midY, {
      dark: true, color: '#38bdf8', size: 10.5,
    });
  }

  // Animated electrons in conduction band
  const carrierCount = info.mat.kind === 'insulator' ? 0
    : info.mat.kind === 'metal' || info.mat.kind === 'superconductor' ? 10
    : clamp(Math.round(1 + (tempNorm * 7) + (state.light / 25)), 1, 10);
  for (let i = 0; i < carrierCount; i++) {
    const ex = bx + 38 + (((i * 37 + state.t * (info.superconducting ? 75 : 34)) % Math.max(40, bw - 76)));
    const ey = condTop + 34 + (i % 3) * 14 + Math.sin(state.t * 4 + i) * 3;
    ctx.fillStyle = info.superconducting ? '#38bdf8' : '#f0622d';
    ctx.beginPath(); ctx.arc(ex, ey, 4.5, 0, Math.PI * 2); ctx.fill();
    if (info.superconducting) {
      ctx.beginPath(); ctx.arc(ex + 9, ey, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Compact meter readouts top-left
  drawMeter(ctx, 26, 26, 178, 66, 'Ölçülen Direnç',
    info.superconducting ? '0.000 Ω' : info.R > 1e5 ? '> 100 kΩ' : `${info.R.toFixed(2)} Ω`,
    info.superconducting ? '#38bdf8' : '#f0622d', { dark });
  drawMeter(ctx, 214, 26, 178, 66, 'Sıcaklık / Kritik T_c',
    info.mat.tc ? `${state.temperature.toFixed(0)} K / ${info.mat.tc} K` : `${state.temperature.toFixed(0)} K`,
    ringCol, { dark });
  ctx.restore();
}

export function renderSolidState3D(view, state) {
  const THREE = view.THREE;
  const info = evaluateSolidState(state);
  const rig = view.node('solidstate-rig', (group) => {
    const baseMat = view.material('#252b34', 0.45, 0.55);
    view.cylinder(group, 118, 128, 22, baseMat, 0, 11, 0);
    const ringMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 0.7, roughness: 0.25 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(114, 4.5, 14, 48), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 22;
    group.add(ring);
    const sampleMat = view.material('#334155', 0.35, 0.5);
    const sample = view.cylinder(group, 66, 68, 20, sampleMat, 0, 32, 0);
    const magnet = new THREE.Group();
    view.box(magnet, 40, 20, 40, view.material('#dc2626', 0.35, 0.3), -20, 0, 0);
    view.box(magnet, 40, 20, 40, view.material('#2563eb', 0.35, 0.3), 20, 0, 0);
    group.add(magnet);
    const fluxMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.42 });
    const fluxHalo = new THREE.Mesh(new THREE.TorusGeometry(84, 2.2, 10, 40), fluxMat);
    fluxHalo.rotation.x = Math.PI / 2;
    fluxHalo.position.y = 48;
    group.add(fluxHalo);
    const lblMat = view.label(group, '', 200, 30, 0, 146, 0, 'front');
    const lblRead = view.label(group, '', 176, 28, -195, 56, 20, 'front');
    const lblTemp = view.label(group, '', 160, 28, 195, 56, 20, 'front');
    group.userData = { ringMat, sampleMat, sample, magnet, fluxHalo, lblMat, lblRead, lblTemp };
  });
  view.place(rig, 450, 280);
  const u = rig.userData;
  const ringCol = state.temperature < 105 ? '#38bdf8' : state.temperature > 380 ? '#f97316' : '#94a3b8';
  u.ringMat.color.set(ringCol);
  u.ringMat.emissive.set(ringCol);
  u.sampleMat.color.set(info.mat.color);
  const liftY = info.superconducting ? (78 + info.levitation * 38 + Math.sin(state.t * 3.5) * 4.5) : 52;
  u.magnet.position.set(0, liftY, 0);
  u.magnet.rotation.y = info.superconducting ? state.t * 0.65 : 0;
  u.fluxHalo.visible = info.superconducting && state.fieldB > 0.02;
  u.fluxHalo.scale.setScalar(0.94 + Math.sin(state.t * 4) * 0.06);
  view.text(u.lblMat, info.superconducting ? `${info.mat.name} · MEISSNER!` : info.mat.name);
  view.text(u.lblRead, `R = ${info.superconducting ? '0.000 Ω' : info.R > 1e5 ? '> 100 kΩ' : `${info.R.toFixed(2)} Ω`}`);
  view.text(u.lblTemp, `T = ${state.temperature.toFixed(0)} K · B = ${state.fieldB.toFixed(2)} T`);
}

/* ============================================================================
 * 3. NÜKLEER FİZİK — α / β / γ RADYOAKTİVİTE, ZIRHLAMA & YARI ÖMÜR
 * ========================================================================== */

export const NUCLEAR_SOURCES = {
  alpha: { name: 'Polonyum-210', symbol: 'α', color: '#f97316', halfLife: 12, activity: 1200 },
  beta: { name: 'Stronsiyum-90', symbol: 'β⁻', color: '#38bdf8', halfLife: 16, activity: 1000 },
  gamma: { name: 'Kobalt-60', symbol: 'γ', color: '#c084fc', halfLife: 24, activity: 900 },
};

export const NUCLEAR_SHIELDS = {
  paper: { name: 'Kâğıt Zırh', color: '#e2e8f0', mu: { alpha: 99, beta: 0.16, gamma: 0.0008 }, defaultMm: 1 },
  aluminum: { name: 'Alüminyum Levha', color: '#94a3b8', mu: { alpha: 999, beta: 0.72, gamma: 0.016 }, defaultMm: 4 },
  lead: { name: 'Kurşun Blok', color: '#475569', mu: { alpha: 999, beta: 8.5, gamma: 0.058 }, defaultMm: 12 },
  concrete: { name: 'Beton Duvar', color: '#78716c', mu: { alpha: 999, beta: 1.8, gamma: 0.0115 }, defaultMm: 40 },
};

export function createNuclearState() {
  return {
    nextId: 1,
    sourceType: 'gamma',
    halfLife: 12,      // scaled lab half-life in seconds
    initialNuclei: 1000,
    shields: [],       // { id, type: 'paper'|'aluminum'|'lead'|'concrete', x, thicknessMm }
    detectorX: 740,
    selectedId: null,
    t: 0,
  };
}

export function configureNuclearState(state, preset = 'shielding_compare') {
  state.t = 0;
  state.nextId = 1;
  state.detectorX = 740;
  if (preset === 'half_life_decay' || preset === 'c14_dating') {
    state.sourceType = preset === 'c14_dating' ? 'beta' : 'alpha';
    state.halfLife = preset === 'c14_dating' ? 10 : 8;
    state.initialNuclei = preset === 'c14_dating' ? 1600 : 1000;
    state.shields = [];
    state.selectedId = null;
  } else if (preset === 'i131_medical') {
    state.sourceType = 'gamma';
    state.halfLife = 8;
    state.initialNuclei = 1200;
    state.shields = [{ id: state.nextId++, type: 'lead', x: 460, thicknessMm: 20 }];
    state.selectedId = state.shields[0].id;
  } else if (preset === 'gamma_lead') {
    state.sourceType = 'gamma';
    state.halfLife = 24;
    state.initialNuclei = 1000;
    state.shields = [{ id: state.nextId++, type: 'lead', x: 440, thicknessMm: 12 }];
    state.selectedId = state.shields[0].id;
  } else if (preset === 'beta_aluminum') {
    state.sourceType = 'beta';
    state.halfLife = 16;
    state.initialNuclei = 1000;
    state.shields = [
      { id: state.nextId++, type: 'paper', x: 350, thicknessMm: 1 },
      { id: state.nextId++, type: 'aluminum', x: 510, thicknessMm: 5 },
    ];
    state.selectedId = state.shields[1].id;
  } else {
    state.sourceType = 'gamma';
    state.halfLife = 16;
    state.initialNuclei = 1000;
    state.shields = [
      { id: state.nextId++, type: 'paper', x: 330, thicknessMm: 1 },
      { id: state.nextId++, type: 'aluminum', x: 465, thicknessMm: 4 },
      { id: state.nextId++, type: 'lead', x: 600, thicknessMm: 12 },
    ];
    state.selectedId = state.shields[2].id;
  }
}

export function evaluateNuclear(state) {
  const srcKey = NUCLEAR_SOURCES[state.sourceType] ? state.sourceType : 'gamma';
  const src = NUCLEAR_SOURCES[srcKey];
  const halfLife = Math.max(1, Number(state.halfLife) || src.halfLife);
  const decayFraction = Math.pow(0.5, Math.max(0, state.t) / halfLife);
  const remainingNuclei = state.initialNuclei * decayFraction;
  const activeShields = (state.shields || [])
    .filter((s) => s.x > 165 && s.x < state.detectorX - 18)
    .sort((a, b) => a.x - b.x);

  let transmission = 1;
  let blockedAtX = null;
  for (const sh of activeShields) {
    const spec = NUCLEAR_SHIELDS[sh.type] || NUCLEAR_SHIELDS.paper;
    const mu = spec.mu[srcKey] ?? 0.05;
    const atten = Math.exp(-mu * Math.max(0.1, sh.thicknessMm || 1));
    transmission *= atten;
    if (blockedAtX === null && transmission < 0.02) blockedAtX = sh.x;
  }
  const cpm = Math.round(src.activity * decayFraction * transmission);
  return { srcKey, src, halfLife, decayFraction, remainingNuclei, transmission, cpm, blockedAtX, activeShields };
}

export function nuclearDecayPlot(state) {
  const info = evaluateNuclear(state);
  const tMax = Math.max(24, info.halfLife * 4);
  return {
    title: `Yarı Ömür Bozunması (T₁/₂ = ${info.halfLife} s)`,
    xLabel: 'Zaman t (s)',
    yLabel: 'Kalan Çekirdek N(t)',
    color: info.src.color,
    xMin: 0,
    xMax: tMax,
    yMin: 0,
    yMax: state.initialNuclei,
    curveFn: (t) => state.initialNuclei * Math.pow(0.5, t / info.halfLife),
    point: { x: Math.min(tMax, state.t), y: info.remainingNuclei },
  };
}

export function renderNuclear2D(ctx, w, h, state, pal) {
  drawApparatusBench(ctx, w, h, pal, 'optics');
  const info = evaluateNuclear(state);
  const cy = h * 0.48;
  const srcX = 128;

  // Optical bench rail
  ctx.save();
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(72, cy + 78, w - 144, 14);
  ctx.strokeStyle = '#475569';
  ctx.strokeRect(72, cy + 78, w - 144, 14);

  // Source collimator housing
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = info.src.color;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(srcX - 54, cy - 34, 96, 68, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = info.src.color;
  ctx.font = `700 20px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText(info.src.symbol, srcX - 8, cy + 7);
  drawPillBadge(ctx, info.src.name, srcX, cy - 52, { dark: true, color: info.src.color, size: 11 });

  // Animated radiation particles
  const maxX = info.blockedAtX ?? (state.detectorX - 30);
  const beamSpan = Math.max(30, maxX - (srcX + 44));
  const count = Math.max(3, Math.round(14 * info.decayFraction));
  for (let i = 0; i < count; i++) {
    const frac = ((state.t * (info.srcKey === 'alpha' ? 0.55 : info.srcKey === 'beta' ? 0.95 : 1.35) + i / count) % 1);
    const px = srcX + 44 + frac * beamSpan;
    const py = cy + Math.sin(i * 2.1 + frac * 14) * (info.srcKey === 'gamma' ? 12 : 4);
    ctx.fillStyle = info.src.color;
    if (info.srcKey === 'alpha') {
      ctx.beginPath(); ctx.arc(px, py, 6.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px - 2, py - 2, 2, 0, Math.PI * 2); ctx.fill();
    } else if (info.srcKey === 'beta') {
      ctx.beginPath(); ctx.arc(px, py, 3.8, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = info.src.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let k = -10; k <= 10; k += 2) {
        const wy = py + Math.sin(k * 0.7) * 5;
        if (k === -10) ctx.moveTo(px + k, wy); else ctx.lineTo(px + k, wy);
      }
      ctx.stroke();
    }
  }

  // Shields
  for (const sh of (state.shields || [])) {
    const spec = NUCLEAR_SHIELDS[sh.type] || NUCLEAR_SHIELDS.paper;
    const isSel = sh.id === state.selectedId;
    const sw = clamp(8 + (sh.thicknessMm || 4) * 0.9, 8, 42);
    ctx.fillStyle = spec.color;
    ctx.strokeStyle = isSel ? '#f0622d' : '#cbd5e1';
    ctx.lineWidth = isSel ? 2.6 : 1.3;
    ctx.beginPath(); ctx.roundRect(sh.x - sw / 2, cy - 64, sw, 142, 4); ctx.fill(); ctx.stroke();
    drawPillBadge(ctx, `${spec.name.split(' ')[0]} · ${sh.thicknessMm} mm`, sh.x, cy + 108, {
      dark: true, selected: isSel, size: 10.5,
    });
  }

  // Geiger-Müller Detector
  const dx = state.detectorX;
  const hitGlow = info.cpm > 20 ? clamp(info.cpm / 600, 0.2, 1) : 0;
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = hitGlow > 0.1 ? '#22c55e' : '#64748b';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(dx - 34, cy - 42, 92, 84, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(dx - 22, cy - 26, 68, 30);
  ctx.fillStyle = info.cpm > 300 ? '#f97316' : '#4ade80';
  ctx.font = `700 13px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${info.cpm}`, dx + 12, cy - 6);
  ctx.fillStyle = '#94a3b8';
  ctx.font = `600 9.5px ${FONT_SANS}`;
  ctx.fillText('Geiger (CPM)', dx + 12, cy + 24);

  // Isotope decay miniature grid at top-right
  const gx = w - 252, gy = 22, gw = 226, gh = 86;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(gx, gy, gw, gh, 10); ctx.fill(); ctx.stroke();
  const activeDots = Math.round(50 * info.decayFraction);
  for (let i = 0; i < 50; i++) {
    const col = i % 10, row = Math.floor(i / 10);
    const active = ((i * 17 + 7) % 50) < activeDots;
    ctx.fillStyle = active ? info.src.color : 'rgba(100,116,139,0.28)';
    ctx.beginPath(); ctx.arc(gx + 16 + col * 14, gy + 20 + row * 12, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#e2e8f0';
  ctx.font = `700 11.5px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${Math.round(info.remainingNuclei)}/${state.initialNuclei}`, gx + 160, gy + 36);
  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 10px ${FONT_SANS}`;
  ctx.fillText(`Geçirgenlik`, gx + 160, gy + 54);
  ctx.fillStyle = '#38bdf8';
  ctx.font = `700 11.5px ${FONT_MONO}`;
  ctx.fillText(`%${(info.transmission * 100).toFixed(1)}`, gx + 160, gy + 70);
  ctx.restore();
}

export function renderNuclear3D(view, state) {
  const THREE = view.THREE;
  const info = evaluateNuclear(state);
  const srcNode = view.node('nuc-source', (group) => {
    view.box(group, 92, 62, 62, view.material('#334155', 0.45, 0.55), 0, 31, 0);
    const muzzleMat = new THREE.MeshStandardMaterial({ color: '#f97316', emissive: '#f97316', emissiveIntensity: 1.1 });
    const muzzle = view.cylinder(group, 14, 14, 18, muzzleMat, 48, 34, 0);
    muzzle.rotation.z = Math.PI / 2;
    const lbl = view.label(group, '', 160, 26, 0, 82, 0, 'front');
    group.userData = { muzzleMat, lbl };
  });
  view.place(srcNode, 130, 260);
  srcNode.userData.muzzleMat.color.set(info.src.color);
  srcNode.userData.muzzleMat.emissive.set(info.src.color);
  view.text(srcNode.userData.lbl, info.src.name);

  // Shields in 3D
  for (const sh of (state.shields || [])) {
    const spec = NUCLEAR_SHIELDS[sh.type] || NUCLEAR_SHIELDS.paper;
    const n = view.node(`nuc-shield-${sh.id}`, (group) => {
      const mat = view.material(spec.color, 0.4, sh.type === 'paper' ? 0.05 : 0.65);
      const mesh = view.box(group, 18, 128, 128, mat, 0, 64, 0);
      const sel = view.box(group, 34, 2, 136, view.material('#f0622d', 0.4, 0.3), 0, 2, 0);
      const lbl = view.label(group, '', 140, 24, 0, 144, 0, 'front');
      group.userData = { mesh, sel, lbl };
    });
    view.place(n, sh.x, 260);
    n.userData.labPoint = { x: sh.x, y: 260 };
    n.userData.mesh.scale.x = clamp((8 + (sh.thicknessMm || 4) * 0.9) / 18, 0.45, 2.4);
    n.userData.sel.visible = state.selectedId === sh.id;
    view.text(n.userData.lbl, `${spec.name.split(' ')[0]} · ${sh.thicknessMm} mm`);
  }

  // Geiger detector 3D
  const det = view.node('nuc-geiger', (group) => {
    view.box(group, 86, 74, 70, view.material('#1e293b', 0.4, 0.45), 0, 37, 0);
    const cap = view.cylinder(group, 18, 18, 22, view.material('#22c55e', 0.35, 0.6), -46, 36, 0);
    cap.rotation.z = Math.PI / 2;
    const lbl = view.label(group, '', 160, 28, 0, 96, 0, 'front');
    group.userData = { lbl };
  });
  view.place(det, state.detectorX, 260);
  view.text(det.userData.lbl, `Geiger · ${info.cpm} CPM`);

  // Radiation beam in 3D
  const maxX = info.blockedAtX ?? (state.detectorX - 38);
  const beam = view.node('nuc-beam', (group) => {
    const mat = new THREE.MeshBasicMaterial({ color: '#c084fc', transparent: true, opacity: 0.72 });
    const tube = view.cylinder(group, 4.5, 4.5, 1, mat, 0, 0, 0);
    tube.rotation.z = Math.PI / 2;
    group.userData = { tube, mat };
  });
  const span = Math.max(12, maxX - 180);
  view.place(beam, 180 + span / 2, 260, 36);
  beam.userData.tube.scale.y = span;
  beam.userData.mat.color.set(info.src.color);
  beam.userData.mat.opacity = clamp(0.2 + 0.65 * info.decayFraction, 0.12, 0.85);
}

/* ============================================================================
 * 4. YÜKSEK ENERJİ & PLAZMA — PARÇACIK HIZLANDIRICI & KÜTLE SPEKTROMETRESİ
 * ========================================================================== */

export const PARTICLE_SPECIES = {
  proton: { name: 'Proton', symbol: 'p⁺', q: +1, massU: 1.0073, color: '#f97316' },
  deuteron: { name: 'Döteron', symbol: '²H⁺', q: +1, massU: 2.0141, color: '#facc15' },
  alpha: { name: 'Alfa', symbol: 'α²⁺', q: +2, massU: 4.0015, color: '#4ade80' },
  electron: { name: 'Elektron', symbol: 'e⁻', q: -1, massU: 0.0005486, color: '#38bdf8' },
  positron: { name: 'Pozitron', symbol: 'e⁺', q: +1, massU: 0.0005486, color: '#f472b6' },
  neutron: { name: 'Nötron', symbol: 'n⁰', q: 0, massU: 1.0087, color: '#cbd5e1' },
};

export function createPlasmaState() {
  return {
    particles: ['proton', 'deuteron', 'neutron'],
    accelKv: 24,       // kV (1 .. 50 kV)
    fieldB: 0.14,      // T (-1.5 .. 1.5 T)
    fieldE: 0,         // kV/m (-600 .. 600 kV/m) for Wien velocity selector
    t: 0,
  };
}

export function configurePlasmaState(state, preset = 'mass_spectrometer') {
  state.t = 0;
  if (preset === 'matter_antimatter') {
    state.particles = ['electron', 'positron', 'neutron'];
    state.accelKv = 12;
    state.fieldB = 0.004;
    state.fieldE = 0;
  } else if (preset === 'velocity_selector') {
    state.particles = ['proton', 'deuteron'];
    state.accelKv = 20;
    state.fieldB = 0.14;
    // Proton speed at 20 kV ≈ 1.957e6 m/s -> E = v*B ≈ 274 kV/m
    state.fieldE = 274;
  } else if (preset === 'cyclotron_orbit' || preset === 'tokamak_plasma') {
    state.particles = preset === 'tokamak_plasma' ? ['proton', 'alpha', 'electron'] : ['proton', 'alpha'];
    state.accelKv = 20;
    state.fieldB = preset === 'tokamak_plasma' ? 0.34 : 0.24;
    state.fieldE = 0;
  } else {
    state.particles = ['proton', 'deuteron', 'neutron'];
    state.accelKv = 24;
    state.fieldB = 0.14;
    state.fieldE = 0;
  }
}

export function evaluatePlasma(state) {
  const V = Math.max(0.5, Number(state.accelKv) || 24) * 1000; // Volts
  const B = Number(state.fieldB) || 0;
  const E = (Number(state.fieldE) || 0) * 1000; // V/m
  const chamber = { x0: 150, x1: 830, y0: 46, y1: 474, cy: 260 };
  // Scale: 1 meter in spectrometer = 720 px (dramatic, legible cyclotron/spectrometer arcs)
  const pxPerMeter = 720;
  const tracks = [];

  for (const key of (state.particles || ['proton'])) {
    const sp = PARTICLE_SPECIES[key];
    if (!sp) continue;
    const m = sp.massU * AMU_KG;
    const q = sp.q * E_CHARGE;
    // Relativistic speed for electrons/positrons, classical for heavy ions
    let speed;
    let gamma = 1;
    if (sp.q === 0) {
      speed = Math.sqrt((2 * E_CHARGE * V) / m); // nominal neutron beam speed matching proton scale
    } else {
      const restE = m * C_LIGHT * C_LIGHT;
      gamma = 1 + (Math.abs(q) * V) / restE;
      speed = C_LIGHT * Math.sqrt(Math.max(0, 1 - 1 / (gamma * gamma)));
    }
    const mEff = m * gamma;
    const radiusM = (sp.q !== 0 && Math.abs(B) > 1e-4) ? (mEff * speed) / (Math.abs(q) * Math.abs(B)) : Infinity;
    const cyclotronMHz = (sp.q !== 0) ? (Math.abs(q) * Math.abs(B)) / (2 * Math.PI * mEff) / 1e6 : 0;

    // Integrate Lorentz trajectory with adaptive-substepped RK4 inside chamber
    let x = 0, y = 0, vx = speed, vy = 0;
    const pts = [{ x: chamber.x0, y: chamber.cy }];
    const dt = (1.65 / Math.max(1e4, speed)) / 240;
    const qOverM = q / mEff;
    const omega = Math.abs(qOverM * B);
    const subSteps = Math.max(1, Math.min(32, Math.ceil((omega * dt) / 0.18)));
    const subDt = dt / subSteps;
    const accel = (vx_, vy_) => ({
      ax: qOverM * (vy_ * B),
      ay: qOverM * (E - vx_ * B),
    });

    for (let step = 0; step < 360; step++) {
      for (let sub = 0; sub < subSteps; sub++) {
        const k1 = accel(vx, vy);
        const k2 = accel(vx + 0.5 * subDt * k1.ax, vy + 0.5 * subDt * k1.ay);
        const k3 = accel(vx + 0.5 * subDt * k2.ax, vy + 0.5 * subDt * k2.ay);
        const k4 = accel(vx + subDt * k3.ax, vy + subDt * k3.ay);
        vx += (subDt / 6) * (k1.ax + 2 * k2.ax + 2 * k3.ax + k4.ax);
        vy += (subDt / 6) * (k1.ay + 2 * k2.ay + 2 * k3.ay + k4.ay);
        x += vx * subDt;
        y += vy * subDt;
      }
      const px = chamber.x0 + x * pxPerMeter;
      const py = chamber.cy - y * pxPerMeter;
      pts.push({ x: px, y: py });
      if (px < chamber.x0 - 20 || px > chamber.x1 || py < chamber.y0 || py > chamber.y1) break;
    }
    tracks.push({ key, sp, speed, radiusCm: radiusM * 100, cyclotronMHz, pts, hit: pts[pts.length - 1] });
  }
  const primary = tracks[0] || null;
  return { chamber, tracks, primary, V, B, E };
}

export function plasmaPlot(state) {
  const info = evaluatePlasma(state);
  const primary = info.primary || { sp: PARTICLE_SPECIES.proton, speed: 1.5e6, radiusCm: 15 };
  const m = primary.sp.massU * AMU_KG;
  const q = Math.abs(primary.sp.q || 1) * E_CHARGE;
  return {
    title: `${primary.sp.name} · Yarıçap r(B)`,
    xLabel: 'Manyetik Alan |B| (T)',
    yLabel: 'Sapma Yarıçapı r (cm)',
    color: primary.sp.color,
    xMin: 0.05,
    xMax: 1.5,
    yMin: 0,
    yMax: 120,
    curveFn: (B) => clamp(((m * primary.speed) / (q * Math.max(0.02, B))) * 100, 0, 120),
    point: Number.isFinite(primary.radiusCm) ? { x: Math.abs(state.fieldB), y: Math.min(120, primary.radiusCm) } : null,
  };
}

export function renderPlasma2D(ctx, w, h, state, pal) {
  drawApparatusBench(ctx, w, h, pal, 'quantum');
  const info = evaluatePlasma(state);
  const { chamber, tracks } = info;
  ctx.save();

  // Vacuum spectrometer chamber
  ctx.fillStyle = 'rgba(6, 12, 24, 0.84)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(chamber.x0, chamber.y0, chamber.x1 - chamber.x0, chamber.y1 - chamber.y0, 12);
  ctx.fill();
  ctx.stroke();

  // Uniform B-field symbols (⊗ into page if B > 0, ⊙ out if B < 0)
  if (Math.abs(state.fieldB) > 0.005) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.lineWidth = 1.2;
    for (let y = chamber.y0 + 36; y < chamber.y1 - 24; y += 54) {
      for (let x = chamber.x0 + 44; x < chamber.x1 - 24; x += 68) {
        ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.stroke();
        if (state.fieldB > 0) {
          ctx.beginPath(); ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4); ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }

  // Optional Wien Electric Plates
  if (Math.abs(state.fieldE) > 1) {
    const topPos = state.fieldE < 0;
    ctx.fillStyle = topPos ? 'rgba(239, 68, 68, 0.55)' : 'rgba(59, 130, 246, 0.55)';
    ctx.fillRect(chamber.x0 + 24, chamber.y0 + 4, chamber.x1 - chamber.x0 - 48, 8);
    ctx.fillStyle = topPos ? 'rgba(59, 130, 246, 0.55)' : 'rgba(239, 68, 68, 0.55)';
    ctx.fillRect(chamber.x0 + 24, chamber.y1 - 12, chamber.x1 - chamber.x0 - 48, 8);
  }

  // Particle accelerator gun nozzle
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(42, chamber.cy - 26, 108, 52, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = `700 11px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${state.accelKv} kV`, 96, chamber.cy + 4);

  // Draw glowing trajectories & animated particle pulses
  tracks.forEach((tr, trackIdx) => {
    ctx.strokeStyle = withAlpha(tr.sp.color, 0.25);
    ctx.lineWidth = 7;
    ctx.beginPath();
    tr.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    ctx.strokeStyle = tr.sp.color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    tr.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    // Animated particle pulse along path
    const idx = Math.floor(((state.t * 1.4) % 1) * (tr.pts.length - 1));
    const pt = tr.pts[idx] || tr.pts[0];
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2); ctx.fill();

    // Hit marker + staggered label to avoid overlap when multiple beams hit same wall
    if (tr.hit) {
      ctx.fillStyle = tr.sp.color;
      ctx.beginPath(); ctx.arc(tr.hit.x, tr.hit.y, 5.5, 0, Math.PI * 2); ctx.fill();
      const yOffset = tr.hit.y < chamber.cy ? (24 + (trackIdx % 3) * 24) : -(24 + (trackIdx % 3) * 24);
      drawPillBadge(ctx, `${tr.sp.symbol}${Number.isFinite(tr.radiusCm) ? ` · r=${tr.radiusCm.toFixed(1)} cm` : ' · Sapmasız'}`,
        clamp(tr.hit.x + (tr.hit.x > chamber.x1 - 120 ? -64 : 10), chamber.x0 + 78, chamber.x1 - 78),
        clamp(tr.hit.y + yOffset, chamber.y0 + 22, chamber.y1 - 22),
        { dark: true, color: tr.sp.color, size: 10.5 });
    }
  });

  drawPillBadge(ctx, `B = ${state.fieldB.toFixed(2)} T (${state.fieldB >= 0 ? '⊗ İçeri' : '⊙ Dışarı'})  ·  E = ${state.fieldE} kV/m`,
    (chamber.x0 + chamber.x1) * 0.5, chamber.y0 + 22, { dark: true, color: '#38bdf8', size: 11 });
  ctx.restore();
}

export function renderPlasma3D(view, state) {
  const THREE = view.THREE;
  const info = evaluatePlasma(state);
  const chamber = view.node('plasma-chamber', (group) => {
    // Accelerator gun + copper Helmholtz electromagnet coil rings
    view.box(group, 100, 48, 48, view.material('#334155', 0.45, 0.55), -350, 32, 0);
    const coilMat = view.material('#c87542', 0.3, 0.72);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(195, 7, 14, 56), coilMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(20, 8, 0);
    group.add(coil);
    // Detector wall at right
    view.box(group, 14, 72, 420, view.material('#1e293b', 0.4, 0.3), 382, 36, 0);
    const lbl = view.label(group, '', 240, 28, 0, 96, -195, 'front');
    group.userData = { lbl };
  });
  view.place(chamber, 450, 260);
  view.text(chamber.userData.lbl, `V = ${state.accelKv} kV · B = ${state.fieldB.toFixed(2)} T · E = ${state.fieldE} kV/m`);

  info.tracks.forEach((tr, idx) => {
    const beam = view.node(`plasma-track-${tr.key}`, (group) => {
      const mat = new THREE.MeshBasicMaterial({ color: tr.sp.color });
      const line = view.path(group, [view.world(150, 260, 34), view.world(200, 260, 34)], 3.2, mat);
      const pulse = new THREE.Mesh(new THREE.SphereGeometry(7.5, 14, 14), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      group.add(pulse);
      const lbl = view.label(group, '', 144, 24, 0, 0, 0, 'front');
      group.userData = { line, pulse, lbl };
    });
    const sampled = tr.pts.filter((_, i) => i % 6 === 0 || i === tr.pts.length - 1).map((p) => view.world(p.x, p.y, 34));
    if (sampled.length >= 2) view.setPath(beam.userData.line, sampled, 3.2);
    const pIdx = Math.floor(((state.t * 1.2) % 1) * (tr.pts.length - 1));
    const curPt = tr.pts[pIdx] || tr.pts[0];
    const pw = view.world(curPt.x, curPt.y, 34);
    beam.userData.pulse.position.set(pw[0], pw[1], pw[2]);
    const hitW = view.world(tr.hit.x, tr.hit.y, 58 + (idx % 3) * 18);
    beam.userData.lbl.position.set(hitW[0], hitW[1], hitW[2]);
    view.text(beam.userData.lbl, `${tr.sp.symbol}${Number.isFinite(tr.radiusCm) ? ` · ${tr.radiusCm.toFixed(1)} cm` : ''}`);
  });
}
