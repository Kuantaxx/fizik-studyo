/**
 * ArchViz 3D Asset & PBR Material Library for TYMM Fizik Şehri
 * Pure procedural Three.js architectural materials (512x512 CanvasTexture PBR sets)
 * and contemporary urban architecture builders. Accepts `THREE` as a parameter.
 */

// ---------------------------------------------------------------------------
// Internal deterministic PRNG & CanvasTexture helpers
// ---------------------------------------------------------------------------

function createRng(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size = 512) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return { canvas: c, ctx: c.getContext('2d'), size };
}

function toTexture(THREE, canvas, { srgb = true, repeatX = 1, repeatY = 1, anisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (anisotropy) tex.anisotropy = anisotropy;
  if (srgb && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function enableShadows(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

/**
 * Scales BoxGeometry UVs proportionally to physical face dimensions so architectural
 * curtain-wall floors and stone panels stay true-to-scale on any building size.
 */
function scaleBoxUVs(geo, w, h, d, tileW = 2.6, tileH = 2.8) {
  const uv = geo.attributes.uv;
  if (!uv) return geo;
  // BoxGeometry face order: +x (d x h), -x (d x h), +y (w x d), -y (w x d), +z (w x h), -z (w x h)
  const faceScales = [
    [d / tileW, h / tileH],
    [d / tileW, h / tileH],
    [w / tileW, d / tileW],
    [w / tileW, d / tileW],
    [w / tileW, h / tileH],
    [w / tileW, h / tileH]
  ];
  for (let f = 0; f < 6; f++) {
    const [su, sv] = faceScales[f];
    const base = f * 4;
    for (let v = 0; v < 4; v++) {
      const idx = base + v;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

// ---------------------------------------------------------------------------
// Procedural 512x512 PBR Texture Generators
// ---------------------------------------------------------------------------

function buildCurtainWallPBR(THREE, config) {
  const {
    seed,
    skyTop,
    skyBottom,
    tintRgb,
    spandrelColor,
    mullionColor = '#1a2029',
    louverDensity = 0.28,
    litProbability = 0.38
  } = config;

  const S = 512;
  const cols = 8;
  const rows = 8;
  const cellW = S / cols;
  const cellH = S / rows;
  const rng = createRng(seed);

  const albedo = makeCanvas(S);
  const rough = makeCanvas(S);
  const bump = makeCanvas(S);
  const emissive = makeCanvas(S);

  const aCtx = albedo.ctx;
  const rCtx = rough.ctx;
  const bCtx = bump.ctx;
  const eCtx = emissive.ctx;

  // Base fills
  aCtx.fillStyle = mullionColor;
  aCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#787878'; // mullions medium-rough
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#e0e0e0'; // mullions raised
  bCtx.fillRect(0, 0, S, S);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, S, S);

  const litPalette = [
    '#ffd996', // warm gold office
    '#ffecb8', // soft warm halogen
    '#fff5dc', // neutral warm white
    '#d6f1ff', // cool laboratory white
    '#b8e6ff'  // crisp lab cyan-white
  ];

  // Decide floor-wide activity bias for realistic architectural office clusters
  const floorActivity = [];
  for (let r = 0; r < rows; r++) {
    floorActivity.push(rng() < 0.25 ? 0.14 : litProbability + (rng() - 0.5) * 0.22);
  }

  for (let r = 0; r < rows; r++) {
    const y0 = r * cellH;
    const spandrelH = Math.round(cellH * 0.22);
    const glassY = y0 + spandrelH;
    const glassH = cellH - spandrelH - 3;

    // Horizontal concrete / metal spandrel slab strip across the floor
    const spGrad = aCtx.createLinearGradient(0, y0, 0, y0 + spandrelH);
    spGrad.addColorStop(0, spandrelColor);
    spGrad.addColorStop(1, '#121821');
    aCtx.fillStyle = spGrad;
    aCtx.fillRect(0, y0 + 2, S, spandrelH - 2);

    rCtx.fillStyle = '#5c5c5c';
    rCtx.fillRect(0, y0 + 2, S, spandrelH - 2);
    bCtx.fillStyle = '#b4b4b4';
    bCtx.fillRect(0, y0 + 2, S, spandrelH - 2);

    for (let c = 0; c < cols; c++) {
      const x0 = c * cellW;
      const paneX = x0 + 3;
      const paneW = cellW - 6;

      // Subtle exterior sky reflection + interior floor-slab depth gradient
      const gGrad = aCtx.createLinearGradient(paneX, glassY, paneX, glassY + glassH);
      gGrad.addColorStop(0, '#0c131d'); // deep ceiling soffit shadow inside room
      gGrad.addColorStop(0.24, skyTop);
      gGrad.addColorStop(0.76, skyBottom);
      gGrad.addColorStop(1, `rgba(${tintRgb[0]},${tintRgb[1]},${tintRgb[2]},0.92)`);
      aCtx.fillStyle = gGrad;
      aCtx.fillRect(paneX, glassY, paneW, glassH);

      // Subtle glass pane variation (real architectural IGU slight tint shift)
      const shift = (rng() - 0.5) * 18;
      aCtx.fillStyle =
        shift > 0
          ? `rgba(210,235,255,${(shift / 255).toFixed(3)})`
          : `rgba(8,16,28,${(-shift / 210).toFixed(3)})`;
      aCtx.fillRect(paneX, glassY, paneW, glassH);

      // Subtle interior horizontal blind or desk-slab silhouette
      if (rng() < 0.45) {
        const blindH = Math.round(glassH * (0.2 + rng() * 0.35));
        aCtx.fillStyle = 'rgba(14, 22, 34, 0.34)';
        aCtx.fillRect(paneX, glassY, paneW, blindH);
      }
      // Subtle interior floor slab line near bottom of bay
      aCtx.fillStyle = 'rgba(200, 220, 240, 0.09)';
      aCtx.fillRect(paneX, glassY + glassH - 6, paneW, 2);

      // Crisp diagonal sky reflection sheen
      aCtx.fillStyle = 'rgba(255, 255, 255, 0.065)';
      aCtx.beginPath();
      aCtx.moveTo(paneX, glassY + glassH * 0.55);
      aCtx.lineTo(paneX + paneW * 0.65, glassY);
      aCtx.lineTo(paneX + paneW, glassY);
      aCtx.lineTo(paneX + paneW * 0.25, glassY + glassH * 0.72);
      aCtx.closePath();
      aCtx.fill();

      // Optional vertical architectural louvers (brise-soleil) on select bays
      if (rng() < louverDensity) {
        aCtx.fillStyle = 'rgba(18, 25, 35, 0.42)';
        for (let lx = paneX + 5; lx < paneX + paneW - 3; lx += 8) {
          aCtx.fillRect(lx, glassY, 2, glassH);
          bCtx.fillStyle = '#9a9a9a';
          bCtx.fillRect(lx, glassY, 2, glassH);
        }
      }

      // Smooth reflective glass in roughnessMap & recessed in bumpMap
      rCtx.fillStyle = '#1c1c1c';
      rCtx.fillRect(paneX, glassY, paneW, glassH);
      bCtx.fillStyle = '#303030';
      bCtx.fillRect(paneX, glassY, paneW, glassH);

      // Secondary horizontal transom mullion
      const transomY = glassY + Math.round(glassH * 0.38);
      aCtx.fillStyle = 'rgba(20, 26, 36, 0.72)';
      aCtx.fillRect(paneX, transomY, paneW, 2);
      rCtx.fillStyle = '#606060';
      rCtx.fillRect(paneX, transomY, paneW, 2);
      bCtx.fillStyle = '#a8a8a8';
      bCtx.fillRect(paneX, transomY, paneW, 2);

      // Realistic varied lit office / lab room in emissiveMap
      if (rng() < floorActivity[r]) {
        const tone = litPalette[Math.floor(rng() * litPalette.length)];
        const intensity = 0.45 + rng() * 0.55;
        const eGrad = eCtx.createLinearGradient(paneX, glassY, paneX, glassY + glassH);
        eGrad.addColorStop(0, '#000000');
        eGrad.addColorStop(0.18, tone);
        eGrad.addColorStop(0.85, tone);
        eGrad.addColorStop(1, '#1a150e');

        eCtx.save();
        eCtx.globalAlpha = intensity;
        eCtx.fillStyle = eGrad;
        eCtx.fillRect(paneX + 1, glassY + 2, paneW - 2, glassH - 3);

        // Interior ceiling light fixture strip for crisp realism
        eCtx.fillStyle = '#ffffff';
        eCtx.globalAlpha = Math.min(1, intensity * 0.85);
        eCtx.fillRect(paneX + 6, glassY + 4, paneW - 12, 3);

        // Darken transom over lit window so mullions stay crisp at night
        eCtx.globalAlpha = 1;
        eCtx.fillStyle = '#000000';
        eCtx.fillRect(paneX, transomY, paneW, 2);

        // Occasional interior column or blind silhouette inside lit office
        if (rng() < 0.45) {
          eCtx.fillStyle = 'rgba(0,0,0,0.42)';
          const subX = paneX + Math.round(paneW * (0.25 + rng() * 0.4));
          eCtx.fillRect(subX, glassY + 3, 5, glassH - 4);
        }
        eCtx.restore();
      }
    }
  }

  // Primary vertical anodized aluminum mullions (crisp proud ribs)
  for (let c = 0; c <= cols; c++) {
    const mx = Math.round(c * cellW);
    aCtx.fillStyle = mullionColor;
    aCtx.fillRect(mx - 2, 0, 5, S);
    aCtx.fillStyle = 'rgba(255,255,255,0.08)';
    aCtx.fillRect(mx - 1, 0, 1, S);

    rCtx.fillStyle = '#808080';
    rCtx.fillRect(mx - 2, 0, 5, S);
    bCtx.fillStyle = '#f2f2f2';
    bCtx.fillRect(mx - 2, 0, 5, S);
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(mx - 2, 0, 5, S);
  }

  return new THREE.MeshStandardMaterial({
    map: toTexture(THREE, albedo.canvas, { srgb: true }),
    roughnessMap: toTexture(THREE, rough.canvas, { srgb: false }),
    bumpMap: toTexture(THREE, bump.canvas, { srgb: false }),
    bumpScale: 0.035,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: toTexture(THREE, emissive.canvas, { srgb: true }),
    emissiveIntensity: 0.12,
    roughness: 0.14,
    metalness: 0.78,
    envMapIntensity: 1.55
  });
}

function buildTravertinePBR(THREE) {
  const S = 512;
  const rng = createRng(104729);
  const albedo = makeCanvas(S);
  const rough = makeCanvas(S);
  const bump = makeCanvas(S);
  const aCtx = albedo.ctx;
  const rCtx = rough.ctx;
  const bCtx = bump.ctx;

  aCtx.fillStyle = '#ddd5c7';
  aCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#b0b0b0';
  bCtx.fillRect(0, 0, S, S);

  // Ashlar architectural limestone panels (4 rows x 2 staggered columns)
  const rows = 4;
  const rowH = S / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = r * rowH;
    const offset = (r % 2) * 128;
    for (let c = -1; c <= 2; c++) {
      const x0 = c * 256 + offset;
      const shade = Math.round((rng() - 0.5) * 14);
      const R = 219 + shade;
      const G = 211 + shade;
      const B = 197 + shade;
      aCtx.fillStyle = `rgb(${R},${G},${B})`;
      aCtx.fillRect(x0 + 2, y0 + 2, 252, rowH - 4);

      const rVal = 185 + Math.round((rng() - 0.5) * 26);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(x0 + 2, y0 + 2, 252, rowH - 4);
    }
  }

  // Subtle horizontal travertine sedimentary mineral veining
  for (let i = 0; i < 65; i++) {
    const y = rng() * S;
    const h = 1 + rng() * 3.5;
    aCtx.fillStyle =
      rng() > 0.5 ? 'rgba(255, 250, 240, 0.14)' : 'rgba(145, 134, 118, 0.11)';
    aCtx.fillRect(0, y, S, h);
  }

  // Fine stone micro-variation & travertine pores
  for (let i = 0; i < 4200; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const w = 1 + rng() * 2.4;
    const h = 1 + rng() * 1.3;
    const dark = rng() > 0.45;
    aCtx.fillStyle = dark ? 'rgba(110, 100, 86, 0.09)' : 'rgba(255, 252, 245, 0.1)';
    aCtx.fillRect(x, y, w, h);
    bCtx.fillStyle = dark ? 'rgba(70, 70, 70, 0.18)' : 'rgba(220, 220, 220, 0.12)';
    bCtx.fillRect(x, y, w, h);
  }

  // Crisp recessed panel seams
  aCtx.strokeStyle = 'rgba(92, 84, 72, 0.48)';
  aCtx.lineWidth = 2.5;
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 3;
  rCtx.strokeStyle = '#f0f0f0';
  rCtx.lineWidth = 3;

  for (let r = 0; r <= rows; r++) {
    const y = r * rowH;
    for (const ctx of [aCtx, bCtx, rCtx]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y);
      ctx.stroke();
    }
    if (r < rows) {
      const offset = (r % 2) * 128;
      for (const vx of [offset, offset + 256]) {
        const x = vx % S;
        for (const ctx of [aCtx, bCtx, rCtx]) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + rowH);
          ctx.stroke();
        }
      }
    }
  }

  return new THREE.MeshStandardMaterial({
    map: toTexture(THREE, albedo.canvas, { srgb: true, repeatX: 2, repeatY: 2 }),
    roughnessMap: toTexture(THREE, rough.canvas, { srgb: false, repeatX: 2, repeatY: 2 }),
    bumpMap: toTexture(THREE, bump.canvas, { srgb: false, repeatX: 2, repeatY: 2 }),
    bumpScale: 0.04,
    roughness: 0.78,
    metalness: 0.04
  });
}

function buildDarkConcretePBR(THREE) {
  const S = 512;
  const rng = createRng(203917);
  const albedo = makeCanvas(S);
  const rough = makeCanvas(S);
  const bump = makeCanvas(S);
  const aCtx = albedo.ctx;
  const rCtx = rough.ctx;
  const bCtx = bump.ctx;

  aCtx.fillStyle = '#3d424b';
  aCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#9a9a9a';
  bCtx.fillRect(0, 0, S, S);

  // Subtle architectural precast panel variation (2x2 grid)
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      const d = Math.round((rng() - 0.5) * 10);
      aCtx.fillStyle = `rgb(${61 + d},${66 + d},${75 + d})`;
      aCtx.fillRect(c * 256 + 2, r * 256 + 2, 252, 252);
    }
  }

  // Mottling & aggregate grain
  for (let i = 0; i < 4800; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const sz = 1 + rng() * 2.2;
    const light = rng() > 0.52;
    aCtx.fillStyle = light ? 'rgba(200,210,225,0.06)' : 'rgba(10,12,16,0.11)';
    aCtx.fillRect(x, y, sz, sz);
    bCtx.fillStyle = light ? 'rgba(215,215,215,0.14)' : 'rgba(45,45,45,0.18)';
    bCtx.fillRect(x, y, sz, sz);
  }

  // Precast joint lines + formwork tie-rod holes
  for (const ctx of [aCtx, bCtx]) {
    ctx.strokeStyle = ctx === aCtx ? 'rgba(16,19,24,0.65)' : '#323232';
    ctx.lineWidth = 3;
    for (const p of [0, 256]) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, S);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(S, p);
      ctx.stroke();
    }
  }

  const tieOffsets = [
    [64, 64], [192, 64], [64, 192], [192, 192],
    [320, 64], [448, 64], [320, 192], [448, 192],
    [64, 320], [192, 320], [64, 448], [192, 448],
    [320, 320], [448, 320], [320, 448], [448, 448]
  ];
  for (const [tx, ty] of tieOffsets) {
    aCtx.fillStyle = 'rgba(18, 22, 28, 0.55)';
    aCtx.beginPath();
    aCtx.arc(tx, ty, 3.2, 0, Math.PI * 2);
    aCtx.fill();
    bCtx.fillStyle = '#252525';
    bCtx.beginPath();
    bCtx.arc(tx, ty, 3.5, 0, Math.PI * 2);
    bCtx.fill();
  }

  return new THREE.MeshStandardMaterial({
    map: toTexture(THREE, albedo.canvas, { srgb: true, repeatX: 2, repeatY: 2 }),
    roughnessMap: toTexture(THREE, rough.canvas, { srgb: false, repeatX: 2, repeatY: 2 }),
    bumpMap: toTexture(THREE, bump.canvas, { srgb: false, repeatX: 2, repeatY: 2 }),
    bumpScale: 0.045,
    roughness: 0.86,
    metalness: 0.06
  });
}

function buildBrushedTitaniumPBR(THREE) {
  const S = 512;
  const rng = createRng(314159);
  const albedo = makeCanvas(S);
  const rough = makeCanvas(S);
  const bump = makeCanvas(S);
  const aCtx = albedo.ctx;
  const rCtx = rough.ctx;
  const bCtx = bump.ctx;

  aCtx.fillStyle = '#9aa4b0';
  aCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#484848';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, S, S);

  // Anisotropic brushed metal horizontal micro-streaks
  for (let i = 0; i < 1800; i++) {
    const y = rng() * S;
    const x = rng() * S;
    const len = 35 + rng() * 140;
    const bright = rng() > 0.5;
    aCtx.fillStyle = bright ? 'rgba(235,242,250,0.085)' : 'rgba(55,64,76,0.08)';
    aCtx.fillRect(x, y, len, 1);
    rCtx.fillStyle = bright ? 'rgba(50,50,50,0.16)' : 'rgba(110,110,110,0.16)';
    rCtx.fillRect(x, y, len, 1);
    bCtx.fillStyle = bright ? 'rgba(170,170,170,0.12)' : 'rgba(95,95,95,0.12)';
    bCtx.fillRect(x, y, len, 1);
  }

  // Subtle architectural metal cladding seams
  aCtx.strokeStyle = 'rgba(42, 50, 62, 0.35)';
  aCtx.lineWidth = 2;
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 2;
  for (const y of [0, 128, 256, 384]) {
    aCtx.beginPath();
    aCtx.moveTo(0, y);
    aCtx.lineTo(S, y);
    aCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(S, y);
    bCtx.stroke();
  }

  return new THREE.MeshStandardMaterial({
    map: toTexture(THREE, albedo.canvas, { srgb: true }),
    roughnessMap: toTexture(THREE, rough.canvas, { srgb: false }),
    bumpMap: toTexture(THREE, bump.canvas, { srgb: false }),
    bumpScale: 0.015,
    metalness: 0.85,
    roughness: 0.24,
    envMapIntensity: 1.4
  });
}

function buildWarmTimberPBR(THREE) {
  const S = 512;
  const rng = createRng(409211);
  const albedo = makeCanvas(S);
  const rough = makeCanvas(S);
  const bump = makeCanvas(S);
  const aCtx = albedo.ctx;
  const rCtx = rough.ctx;
  const bCtx = bump.ctx;

  aCtx.fillStyle = '#9c6a43';
  aCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#b4b4b4';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#9e9e9e';
  bCtx.fillRect(0, 0, S, S);

  // Architectural cedar plank slats (16 horizontal planks)
  const slats = 16;
  const slatH = S / slats;
  for (let i = 0; i < slats; i++) {
    const y0 = i * slatH;
    const tone = Math.round((rng() - 0.5) * 26);
    const R = 158 + tone;
    const G = 107 + Math.round(tone * 0.72);
    const B = 68 + Math.round(tone * 0.48);
    aCtx.fillStyle = `rgb(${R},${G},${B})`;
    aCtx.fillRect(0, y0 + 2, S, slatH - 3);

    // Fine wood grain fibers along plank
    for (let g = 0; g < 18; g++) {
      const gy = y0 + 2 + rng() * (slatH - 4);
      aCtx.fillStyle =
        rng() > 0.5 ? 'rgba(65, 36, 16, 0.14)' : 'rgba(225, 178, 128, 0.1)';
      aCtx.fillRect(0, gy, S, 1 + rng() * 1.2);
    }

    // Shadow-gap reveal groove between cedar slats
    aCtx.fillStyle = '#3b2415';
    aCtx.fillRect(0, y0, S, 2.5);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, y0, S, 3);
    rCtx.fillStyle = '#f0f0f0';
    rCtx.fillRect(0, y0, S, 3);
  }

  return new THREE.MeshStandardMaterial({
    map: toTexture(THREE, albedo.canvas, { srgb: true, repeatX: 2, repeatY: 2 }),
    roughnessMap: toTexture(THREE, rough.canvas, { srgb: false, repeatX: 2, repeatY: 2 }),
    bumpMap: toTexture(THREE, bump.canvas, { srgb: false, repeatX: 2, repeatY: 2 }),
    bumpScale: 0.04,
    roughness: 0.72,
    metalness: 0.03
  });
}

function buildAsphaltPBR(THREE) {
  const S = 512;
  const rng = createRng(519283);
  const albedo = makeCanvas(S);
  const rough = makeCanvas(S);
  const bump = makeCanvas(S);
  const aCtx = albedo.ctx;
  const rCtx = rough.ctx;
  const bCtx = bump.ctx;

  aCtx.fillStyle = '#2a2f37';
  aCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#dcdcdc';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, S, S);

  // Subtle multi-lane tire-wear tracks (slightly smoother & darker)
  for (const trackY of [112, 168, 344, 400]) {
    const tGrad = aCtx.createLinearGradient(0, trackY - 22, 0, trackY + 22);
    tGrad.addColorStop(0, 'rgba(18,21,26,0)');
    tGrad.addColorStop(0.5, 'rgba(18,21,26,0.28)');
    tGrad.addColorStop(1, 'rgba(18,21,26,0)');
    aCtx.fillStyle = tGrad;
    aCtx.fillRect(0, trackY - 22, S, 44);

    const rGrad = rCtx.createLinearGradient(0, trackY - 22, 0, trackY + 22);
    rGrad.addColorStop(0, 'rgba(160,160,160,0)');
    rGrad.addColorStop(0.5, 'rgba(140,140,140,0.45)');
    rGrad.addColorStop(1, 'rgba(160,160,160,0)');
    rCtx.fillStyle = rGrad;
    rCtx.fillRect(0, trackY - 22, S, 44);
  }

  // Fine mineral aggregate speckle
  for (let i = 0; i < 9500; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const sz = 1 + rng() * 1.6;
    const r = rng();
    if (r < 0.35) {
      aCtx.fillStyle = 'rgba(215, 222, 232, 0.09)';
      bCtx.fillStyle = 'rgba(220, 220, 220, 0.25)';
    } else if (r < 0.75) {
      aCtx.fillStyle = 'rgba(10, 12, 16, 0.16)';
      bCtx.fillStyle = 'rgba(40, 40, 40, 0.25)';
    } else {
      aCtx.fillStyle = 'rgba(130, 138, 148, 0.08)';
      bCtx.fillStyle = 'rgba(165, 165, 165, 0.18)';
    }
    aCtx.fillRect(x, y, sz, sz);
    bCtx.fillRect(x, y, sz, sz);
  }

  return new THREE.MeshStandardMaterial({
    map: toTexture(THREE, albedo.canvas, { srgb: true, repeatX: 3, repeatY: 3 }),
    roughnessMap: toTexture(THREE, rough.canvas, { srgb: false, repeatX: 3, repeatY: 3 }),
    bumpMap: toTexture(THREE, bump.canvas, { srgb: false, repeatX: 3, repeatY: 3 }),
    bumpScale: 0.035,
    roughness: 0.88,
    metalness: 0.04
  });
}

function buildSolarPBR(THREE) {
  const S = 512;
  const rng = createRng(628318);
  const albedo = makeCanvas(S);
  const rough = makeCanvas(S);
  const bump = makeCanvas(S);
  const aCtx = albedo.ctx;
  const rCtx = rough.ctx;
  const bCtx = bump.ctx;

  // Anodized dark aluminum panel backing/grid
  aCtx.fillStyle = '#cfd8e3';
  aCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#555555';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#d0d0d0';
  bCtx.fillRect(0, 0, S, S);

  const cells = 8;
  const cellSz = S / cells;
  const chamfer = 6;

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const x = c * cellSz + 2;
      const y = r * cellSz + 2;
      const w = cellSz - 4;
      const h = cellSz - 4;

      // Monocrystalline deep silicon wafer with subtle iridescent navy variation
      const d = Math.round((rng() - 0.5) * 14);
      const grad = aCtx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, `rgb(${11 + Math.max(0, d)},${24 + Math.max(0, d)},${54 + d})`);
      grad.addColorStop(1, `rgb(${16 + Math.max(0, d)},${37 + Math.max(0, d)},${78 + d})`);

      aCtx.fillStyle = grad;
      aCtx.beginPath();
      aCtx.moveTo(x + chamfer, y);
      aCtx.lineTo(x + w - chamfer, y);
      aCtx.lineTo(x + w, y + chamfer);
      aCtx.lineTo(x + w, y + h - chamfer);
      aCtx.lineTo(x + w - chamfer, y + h);
      aCtx.lineTo(x + chamfer, y + h);
      aCtx.lineTo(x, y + h - chamfer);
      aCtx.lineTo(x, y + chamfer);
      aCtx.closePath();
      aCtx.fill();

      // Fine horizontal collector fingers
      aCtx.fillStyle = 'rgba(180, 205, 235, 0.14)';
      for (let fy = y + 5; fy < y + h - 3; fy += 5) {
        aCtx.fillRect(x + 2, fy, w - 4, 0.7);
      }

      // Twin crisp silver busbars per wafer
      aCtx.fillStyle = 'rgba(218, 230, 245, 0.72)';
      aCtx.fillRect(x + w * 0.3, y + 1, 1.4, h - 2);
      aCtx.fillRect(x + w * 0.7, y + 1, 1.4, h - 2);

      // Smooth glass surface over silicon cells
      rCtx.fillStyle = '#222222';
      rCtx.fillRect(x, y, w, h);
      bCtx.fillStyle = '#505050';
      bCtx.fillRect(x, y, w, h);
    }
  }

  // Outer module aluminum frame border
  aCtx.strokeStyle = '#6c7785';
  aCtx.lineWidth = 8;
  aCtx.strokeRect(0, 0, S, S);
  bCtx.strokeStyle = '#f5f5f5';
  bCtx.lineWidth = 8;
  bCtx.strokeRect(0, 0, S, S);

  return new THREE.MeshStandardMaterial({
    map: toTexture(THREE, albedo.canvas, { srgb: true, repeatX: 2, repeatY: 2 }),
    roughnessMap: toTexture(THREE, rough.canvas, { srgb: false, repeatX: 2, repeatY: 2 }),
    bumpMap: toTexture(THREE, bump.canvas, { srgb: false, repeatX: 2, repeatY: 2 }),
    bumpScale: 0.02,
    roughness: 0.18,
    metalness: 0.68,
    envMapIntensity: 1.45
  });
}

function buildLawnPBR(THREE) {
  const S = 512;
  const rng = createRng(735193);
  const albedo = makeCanvas(S);
  const rough = makeCanvas(S);
  const bump = makeCanvas(S);
  const aCtx = albedo.ctx;
  const rCtx = rough.ctx;
  const bCtx = bump.ctx;

  // Natural multi-scale university park lawn (organic patches + fine blades, no artificial zebra stripes)
  aCtx.fillStyle = '#4e6844';
  aCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#ececec';
  rCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, S, S);

  // Soft organic sun/moisture patches across the lawn
  for (let p = 0; p < 55; p++) {
    const px = rng() * S;
    const py = rng() * S;
    const pr = 22 + rng() * 54;
    const g = aCtx.createRadialGradient(px, py, 2, px, py, pr);
    if (rng() > 0.45) {
      g.addColorStop(0, 'rgba(104, 134, 78, 0.14)');
    } else {
      g.addColorStop(0, 'rgba(42, 62, 38, 0.16)');
    }
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    aCtx.fillStyle = g;
    aCtx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
  }

  // Organic grass blade & soil micro-texture
  for (let i = 0; i < 16000; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const r = rng();
    if (r < 0.36) {
      aCtx.fillStyle = 'rgba(122, 146, 94, 0.24)'; // warm sunlit blade
      bCtx.fillStyle = 'rgba(205, 205, 205, 0.24)';
    } else if (r < 0.72) {
      aCtx.fillStyle = 'rgba(48, 68, 42, 0.26)'; // deep olive shadow
      bCtx.fillStyle = 'rgba(55, 55, 55, 0.24)';
    } else {
      aCtx.fillStyle = 'rgba(92, 86, 66, 0.15)'; // natural earth undertone
      bCtx.fillStyle = 'rgba(110, 110, 110, 0.16)';
    }
    aCtx.fillRect(x, y, 1.4, 2.4);
    bCtx.fillRect(x, y, 1.4, 2.4);
  }

  return new THREE.MeshStandardMaterial({
    map: toTexture(THREE, albedo.canvas, { srgb: true, repeatX: 7, repeatY: 6 }),
    roughnessMap: toTexture(THREE, rough.canvas, { srgb: false, repeatX: 7, repeatY: 6 }),
    bumpMap: toTexture(THREE, bump.canvas, { srgb: false, repeatX: 7, repeatY: 6 }),
    bumpScale: 0.055,
    roughness: 0.94,
    metalness: 0.02
  });
}

// ---------------------------------------------------------------------------
// 1. createArchMaterials(THREE)
// ---------------------------------------------------------------------------

export function createArchMaterials(THREE) {
  const glassBlue = buildCurtainWallPBR(THREE, {
    seed: 1011,
    skyTop: '#2b4d70',
    skyBottom: '#1c3552',
    tintRgb: [28, 56, 86],
    spandrelColor: '#253244',
    louverDensity: 0.22,
    litProbability: 0.36
  });

  const glassTeal = buildCurtainWallPBR(THREE, {
    seed: 2027,
    skyTop: '#245864',
    skyBottom: '#173b46',
    tintRgb: [22, 62, 72],
    spandrelColor: '#1f333b',
    louverDensity: 0.32,
    litProbability: 0.4
  });

  const glassSlate = buildCurtainWallPBR(THREE, {
    seed: 3037,
    skyTop: '#3a4756',
    skyBottom: '#232c37',
    tintRgb: [36, 45, 56],
    spandrelColor: '#28303a',
    louverDensity: 0.25,
    litProbability: 0.34
  });

  const glassIndigo = buildCurtainWallPBR(THREE, {
    seed: 4049,
    skyTop: '#313c6b',
    skyBottom: '#1d2547',
    tintRgb: [32, 40, 78],
    spandrelColor: '#242942',
    louverDensity: 0.28,
    litProbability: 0.42
  });

  const travertine = buildTravertinePBR(THREE);
  const darkConcrete = buildDarkConcretePBR(THREE);
  const brushedTitanium = buildBrushedTitaniumPBR(THREE);
  const warmTimber = buildWarmTimberPBR(THREE);
  const asphalt = buildAsphaltPBR(THREE);
  const solar = buildSolarPBR(THREE);
  const lawn = buildLawnPBR(THREE);

  const lampGlow = new THREE.MeshStandardMaterial({
    color: 0xfff8e8,
    emissive: new THREE.Color(0xffdfa0),
    emissiveIntensity: 0.05,
    roughness: 0.2,
    metalness: 0.1
  });

  // Educational campus materials: warm sandstone/brick walls, terracotta & standing-seam zinc roofs
  const campusBrick = new THREE.MeshStandardMaterial({
    color: 0xdcc5a4,
    map: travertine.map,
    roughness: 0.82,
    metalness: 0.03
  });
  const roofTerracotta = new THREE.MeshStandardMaterial({
    color: 0xa24b36,
    roughness: 0.72,
    metalness: 0.08
  });
  const roofZinc = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.4,
    metalness: 0.52
  });

  // Precision scientific & industrial craft materials (Anatomy-grade detail parts)
  const copper = new THREE.MeshStandardMaterial({
    color: 0xb8622a,
    roughness: 0.3,
    metalness: 0.84
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xc89d46,
    roughness: 0.26,
    metalness: 0.86
  });
  const porcelain = new THREE.MeshStandardMaterial({
    color: 0xdfe7ef,
    roughness: 0.16,
    metalness: 0.08
  });
  const steelDark = new THREE.MeshStandardMaterial({
    color: 0x263140,
    roughness: 0.42,
    metalness: 0.72
  });
  const warningRed = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: new THREE.Color(0xdc2626),
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.15
  });
  const waterCascade = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.18,
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.88
  });

  // Soft radial-gradient light-pool texture (eliminates hard-edged circle cutouts at dusk/night)
  const poolCanvas = makeCanvas(128);
  const pCtx = poolCanvas.ctx;
  const pGrad = pCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  pGrad.addColorStop(0.0, 'rgba(255, 226, 152, 0.95)');
  pGrad.addColorStop(0.32, 'rgba(255, 206, 118, 0.48)');
  pGrad.addColorStop(0.68, 'rgba(255, 190, 92, 0.14)');
  pGrad.addColorStop(1.0, 'rgba(255, 180, 80, 0.0)');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 128, 128);
  const softLightPoolTex = toTexture(THREE, poolCanvas.canvas, { srgb: true, repeatX: 1, repeatY: 1, anisotropy: 1 });
  softLightPoolTex.wrapS = THREE.ClampToEdgeWrapping;
  softLightPoolTex.wrapT = THREE.ClampToEdgeWrapping;

  const glassList = [glassBlue, glassTeal, glassSlate, glassIndigo];

  const lightingLevels = {
    day: { glass: 0.12, lamp: 0.05, warn: 0.35 },
    dusk: { glass: 0.85, lamp: 1.45, warn: 1.3 },
    night: { glass: 1.35, lamp: 2.35, warn: 2.1 }
  };

  function setLightingMode(mode) {
    const preset = lightingLevels[mode] || lightingLevels.day;
    for (const gm of glassList) {
      gm.emissiveIntensity = preset.glass;
    }
    lampGlow.emissiveIntensity = preset.lamp;
    warningRed.emissiveIntensity = preset.warn;
  }

  function setLightingValues(glassInt, lampInt, warnInt = 0.6) {
    for (const gm of glassList) {
      gm.emissiveIntensity = glassInt;
    }
    lampGlow.emissiveIntensity = lampInt;
    warningRed.emissiveIntensity = warnInt;
  }

  return {
    glassBlue,
    glassTeal,
    glassSlate,
    glassIndigo,
    travertine,
    darkConcrete,
    brushedTitanium,
    warmTimber,
    asphalt,
    solar,
    lawn,
    lampGlow,
    campusBrick,
    roofTerracotta,
    roofZinc,
    copper,
    brass,
    porcelain,
    steelDark,
    warningRed,
    waterCascade,
    softLightPoolTex,
    lightingLevels,
    setLightingMode,
    setLightingValues
  };
}

// ---------------------------------------------------------------------------
// 2. createArchitecturalSkyscraper(THREE, mats, opts)
// ---------------------------------------------------------------------------

export function createArchitecturalSkyscraper(THREE, mats, opts = {}) {
  const {
    w = 3.2,
    h = 9.0,
    d = 3.2,
    glassMat = mats.glassBlue,
    setback = true,
    spire = false,
    lobbyGlow = true
  } = opts;

  const group = new THREE.Group();

  // Base granite / dark concrete plinth
  const plinthH = 0.22;
  const plinth = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, plinthH, d + 0.36), mats.darkConcrete)
  );
  plinth.position.y = plinthH * 0.5;
  group.add(plinth);

  // Double-height recessed glass ground-floor lobby
  const lobbyH = Math.min(1.45, Math.max(0.9, h * 0.16));
  const lobbyInset = 0.24;
  const lobbyMat = lobbyGlow
    ? new THREE.MeshStandardMaterial({
        color: 0x26384d,
        emissive: new THREE.Color(0xffdfa8),
        emissiveIntensity: 0.42,
        roughness: 0.12,
        metalness: 0.72,
        envMapIntensity: 1.4
      })
    : glassMat;

  const lobbyGeo = scaleBoxUVs(
    new THREE.BoxGeometry(w - lobbyInset * 2, lobbyH, d - lobbyInset * 2),
    w - lobbyInset * 2,
    lobbyH,
    d - lobbyInset * 2,
    2.4,
    2.6
  );
  const lobbyCore = enableShadows(new THREE.Mesh(lobbyGeo, lobbyMat));
  lobbyCore.position.y = plinthH + lobbyH * 0.5;
  group.add(lobbyCore);

  // Perimeter stone colonnade columns around recessed lobby
  const colSize = Math.min(0.2, Math.min(w, d) * 0.065);
  const colGeo = new THREE.BoxGeometry(colSize, lobbyH, colSize);
  const xCols = Math.max(2, Math.round(w / 1.15) + 1);
  const zCols = Math.max(2, Math.round(d / 1.15) + 1);

  for (let ix = 0; ix < xCols; ix++) {
    const cx = -w * 0.5 + colSize * 0.6 + (ix / (xCols - 1)) * (w - colSize * 1.2);
    for (const cz of [-d * 0.5 + colSize * 0.6, d * 0.5 - colSize * 0.6]) {
      const col = enableShadows(new THREE.Mesh(colGeo, mats.travertine));
      col.position.set(cx, plinthH + lobbyH * 0.5, cz);
      group.add(col);
    }
  }
  for (let iz = 1; iz < zCols - 1; iz++) {
    const cz = -d * 0.5 + colSize * 0.6 + (iz / (zCols - 1)) * (d - colSize * 1.2);
    for (const cx of [-w * 0.5 + colSize * 0.6, w * 0.5 - colSize * 0.6]) {
      const col = enableShadows(new THREE.Mesh(colGeo, mats.travertine));
      col.position.set(cx, plinthH + lobbyH * 0.5, cz);
      group.add(col);
    }
  }

  // Cantilevered architectural entrance canopy (+Z front)
  const canopyW = Math.min(w * 0.66, 2.4);
  const canopyD = 0.85;
  const canopyY = plinthH + lobbyH * 0.72;
  const canopyTop = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(canopyW, 0.08, canopyD), mats.brushedTitanium)
  );
  canopyTop.position.set(0, canopyY, d * 0.5 + canopyD * 0.42);
  group.add(canopyTop);

  const canopySoffit = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(canopyW - 0.1, 0.04, canopyD - 0.08), mats.warmTimber),
    false,
    true
  );
  canopySoffit.position.set(0, canopyY - 0.055, d * 0.5 + canopyD * 0.42);
  group.add(canopySoffit);

  if (lobbyGlow) {
    const downlight = new THREE.Mesh(
      new THREE.BoxGeometry(canopyW * 0.65, 0.02, 0.08),
      mats.lampGlow
    );
    downlight.position.set(0, canopyY - 0.08, d * 0.5 + canopyD * 0.35);
    group.add(downlight);
  }

  // Lobby transfer beam / podium cornice
  const transferH = 0.18;
  const transferY = plinthH + lobbyH + transferH * 0.5;
  const transfer = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, transferH, d + 0.14), mats.travertine)
  );
  transfer.position.y = transferY;
  group.add(transfer);

  // Main shaft & optional upper setback tier
  const usableShaftH = Math.max(1.8, h - (plinthH + lobbyH + transferH));
  const useSetback = Boolean(setback && usableShaftH >= 3.2);
  const lowerShaftH = useSetback ? usableShaftH * 0.72 : usableShaftH;
  const lowerBaseY = plinthH + lobbyH + transferH;

  const mainShaftGeo = scaleBoxUVs(
    new THREE.BoxGeometry(w, lowerShaftH, d),
    w,
    lowerShaftH,
    d,
    2.6,
    2.9
  );
  const mainShaft = enableShadows(new THREE.Mesh(mainShaftGeo, glassMat));
  mainShaft.position.y = lowerBaseY + lowerShaftH * 0.5;
  group.add(mainShaft);

  // Corner architectural titanium pilasters along main shaft
  const finThick = 0.09;
  const finGeo = new THREE.BoxGeometry(finThick, lowerShaftH, finThick);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const fin = enableShadows(new THREE.Mesh(finGeo, mats.brushedTitanium));
      fin.position.set(
        sx * (w * 0.5 + finThick * 0.18),
        lowerBaseY + lowerShaftH * 0.5,
        sz * (d * 0.5 + finThick * 0.18)
      );
      group.add(fin);
    }
  }

  // Horizontal concrete spandrel cornice bands wrapping the main shaft
  const bandStep = 1.9;
  const bandCount = Math.max(1, Math.floor(lowerShaftH / bandStep));
  for (let b = 1; b <= bandCount; b++) {
    const by = lowerBaseY + (b / (bandCount + (useSetback ? 0 : 0.25))) * lowerShaftH;
    if (by > lowerBaseY + lowerShaftH - 0.18) continue;
    const band = enableShadows(
      new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.1, d + 0.12), mats.travertine)
    );
    band.position.y = by;
    group.add(band);
  }

  // Track top dimensions for rooftop assembly
  let roofW = w;
  let roofD = d;
  let roofY = lowerBaseY + lowerShaftH;

  if (useSetback) {
    // Terrace cornice & parapet around main shaft top
    const terraceSlab = enableShadows(
      new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.16, d + 0.16), mats.travertine)
    );
    terraceSlab.position.y = roofY + 0.08;
    group.add(terraceSlab);

    const upperH = usableShaftH - lowerShaftH;
    const upperW = w * 0.74;
    const upperD = d * 0.74;
    const upperBaseY = roofY + 0.16;

    const upperGeo = scaleBoxUVs(
      new THREE.BoxGeometry(upperW, upperH, upperD),
      upperW,
      upperH,
      upperD,
      2.6,
      2.9
    );
    const upperShaft = enableShadows(new THREE.Mesh(upperGeo, glassMat));
    upperShaft.position.y = upperBaseY + upperH * 0.5;
    group.add(upperShaft);

    // Mid-height cornice on upper setback tier
    if (upperH > 1.6) {
      const midBand = enableShadows(
        new THREE.Mesh(new THREE.BoxGeometry(upperW + 0.1, 0.09, upperD + 0.1), mats.travertine)
      );
      midBand.position.y = upperBaseY + upperH * 0.52;
      group.add(midBand);
    }

    roofW = upperW;
    roofD = upperD;
    roofY = upperBaseY + upperH;
  }

  // Rooftop crown slab & recessed parapet wall
  const crownSlab = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(roofW + 0.12, 0.12, roofD + 0.12), mats.travertine)
  );
  crownSlab.position.y = roofY + 0.06;
  group.add(crownSlab);

  const parapetH = 0.28;
  const parapetT = 0.12;
  const pY = roofY + 0.12 + parapetH * 0.5;

  const pFront = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(roofW + 0.12, parapetH, parapetT), mats.travertine)
  );
  pFront.position.set(0, pY, roofD * 0.5);
  group.add(pFront);

  const pBack = pFront.clone();
  pBack.position.z = -roofD * 0.5;
  group.add(pBack);

  const pLeft = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(parapetT, parapetH, roofD - parapetT), mats.travertine)
  );
  pLeft.position.set(-roofW * 0.5, pY, 0);
  group.add(pLeft);

  const pRight = pLeft.clone();
  pRight.position.x = roofW * 0.5;
  group.add(pRight);

  // Recessed dark roof membrane
  const roofDeckY = roofY + 0.13;
  const roofDeck = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(roofW - 0.14, 0.04, roofD - 0.14), mats.darkConcrete),
    false,
    true
  );
  roofDeck.position.y = roofDeckY;
  group.add(roofDeck);

  // Architectural rooftop skylight strip
  const skyW = roofW * 0.48;
  const skyD = Math.min(0.46, roofD * 0.22);
  const skyFrame = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(skyW + 0.08, 0.12, skyD + 0.08), mats.brushedTitanium)
  );
  skyFrame.position.set(-roofW * 0.14, roofDeckY + 0.07, roofD * 0.2);
  group.add(skyFrame);

  const skyGlass = new THREE.Mesh(
    new THREE.BoxGeometry(skyW, 0.05, skyD),
    glassMat
  );
  skyGlass.position.set(-roofW * 0.14, roofDeckY + 0.13, roofD * 0.2);
  group.add(skyGlass);

  // Realistic metallic HVAC chillers & rooftop exhaust vents
  const hvacBaseW = Math.min(0.85, roofW * 0.32);
  const hvacBaseD = Math.min(0.62, roofD * 0.26);
  const hvac = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(hvacBaseW, 0.34, hvacBaseD), mats.brushedTitanium)
  );
  hvac.position.set(roofW * 0.2, roofDeckY + 0.18, -roofD * 0.16);
  group.add(hvac);

  // Twin cooling fan shrouds atop HVAC chiller
  const fanGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.09, 12);
  for (const fx of [-hvacBaseW * 0.24, hvacBaseW * 0.24]) {
    const fan = enableShadows(new THREE.Mesh(fanGeo, mats.darkConcrete));
    fan.position.set(roofW * 0.2 + fx, roofDeckY + 0.38, -roofD * 0.16);
    group.add(fan);
  }

  // Secondary mechanical vent box
  const ventBox = enableShadows(
    new THREE.Mesh(
      new THREE.BoxGeometry(hvacBaseW * 0.55, 0.24, hvacBaseD * 0.55),
      mats.darkConcrete
    )
  );
  ventBox.position.set(-roofW * 0.22, roofDeckY + 0.13, -roofD * 0.22);
  group.add(ventBox);

  // Optional sleek steel spire with red aviation obstruction beacon
  if (spire) {
    const spireH = Math.max(2.0, h * 0.26);
    const collar = enableShadows(
      new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.34, 12), mats.brushedTitanium)
    );
    collar.position.set(0, roofDeckY + 0.18, 0);
    group.add(collar);

    const mast = enableShadows(
      new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.11, spireH, 10), mats.brushedTitanium)
    );
    mast.position.set(0, roofDeckY + 0.34 + spireH * 0.5, 0);
    group.add(mast);

    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: new THREE.Color(0xff1e1e),
      emissiveIntensity: 2.2,
      roughness: 0.2,
      metalness: 0.1
    });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), beaconMat);
    beacon.position.set(0, roofDeckY + 0.36 + spireH, 0);
    group.add(beacon);
  }

  return group;
}

// ---------------------------------------------------------------------------
// 3. createCableStayedBridge(THREE, mats, length, width = 2.8)
// ---------------------------------------------------------------------------

export function createCableStayedBridge(THREE, mats, length, width = 2.8) {
  const group = new THREE.Group();
  const halfL = length * 0.5;
  const roadW = width * 0.7;
  const walkW = width * 0.15;

  // Box-girder concrete structural deck underside
  const girder = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(length, 0.34, width * 0.92), mats.darkConcrete)
  );
  girder.position.y = -0.17;
  group.add(girder);

  // Asphalt roadway surface
  const roadDeck = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(length, 0.06, roadW), mats.asphalt),
    false,
    true
  );
  roadDeck.position.y = 0.03;
  group.add(roadDeck);

  // Concrete sidewalks flanking both edges
  const walkGeo = new THREE.BoxGeometry(length, 0.14, walkW);
  for (const sz of [-1, 1]) {
    const sidewalk = enableShadows(new THREE.Mesh(walkGeo, mats.travertine));
    sidewalk.position.set(0, 0.07, sz * (roadW * 0.5 + walkW * 0.5));
    group.add(sidewalk);
  }

  // Crisp dashed white centerline & subtle outer lane lines
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.6,
    metalness: 0.05
  });
  const dashLen = 0.55;
  const dashGap = 0.55;
  const dashGeo = new THREE.BoxGeometry(dashLen, 0.012, 0.07);
  for (let x = -halfL + 0.6; x < halfL - 0.5; x += dashLen + dashGap) {
    const dash = new THREE.Mesh(dashGeo, stripeMat);
    dash.position.set(x, 0.065, 0);
    group.add(dash);
  }
  const edgeLineGeo = new THREE.BoxGeometry(length - 0.2, 0.012, 0.04);
  for (const sz of [-1, 1]) {
    const edgeLine = new THREE.Mesh(edgeLineGeo, stripeMat);
    edgeLine.position.set(0, 0.065, sz * (roadW * 0.5 - 0.09));
    group.add(edgeLine);
  }

  // Low brushed-titanium steel guardrails (top + mid rails + posts)
  const railZ = width * 0.5 - 0.06;
  const topRailGeo = new THREE.BoxGeometry(length, 0.045, 0.045);
  const midRailGeo = new THREE.BoxGeometry(length, 0.03, 0.03);
  const postGeo = new THREE.BoxGeometry(0.045, 0.34, 0.045);

  for (const sz of [-1, 1]) {
    const topRail = enableShadows(new THREE.Mesh(topRailGeo, mats.brushedTitanium));
    topRail.position.set(0, 0.44, sz * railZ);
    group.add(topRail);

    const midRail = enableShadows(new THREE.Mesh(midRailGeo, mats.brushedTitanium));
    midRail.position.set(0, 0.28, sz * railZ);
    group.add(midRail);

    const postStep = Math.max(1.2, length / 12);
    for (let x = -halfL + 0.25; x <= halfL - 0.2; x += postStep) {
      const post = enableShadows(new THREE.Mesh(postGeo, mats.brushedTitanium));
      post.position.set(x, 0.28, sz * railZ);
      group.add(post);
    }
  }

  // Submerged main center pier & end abutment piers
  const centerPier = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, width + 0.7), mats.darkConcrete)
  );
  centerPier.position.y = -1.42;
  group.add(centerPier);

  for (const sx of [-1, 1]) {
    const abutment = enableShadows(
      new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, width + 0.2), mats.darkConcrete)
    );
    abutment.position.set(sx * (halfL - 0.35), -1.2, 0);
    group.add(abutment);
  }

  // Twin tapered architectural white-concrete pylons at bridge midpoint
  const pylonH = Math.max(4.8, length * 0.36);
  const pylonZ = width * 0.5 + 0.16;
  const pylonMat = new THREE.MeshStandardMaterial({
    color: 0xeceae4,
    map: mats.travertine.map,
    bumpMap: mats.travertine.bumpMap,
    bumpScale: 0.025,
    roughness: 0.68,
    metalness: 0.05
  });

  // Tapered pylon built via 4-sided truncated pyramid (CylinderGeometry with 4 radial segments)
  const pylonGeo = new THREE.CylinderGeometry(0.18, 0.38, pylonH, 4);
  pylonGeo.rotateY(Math.PI / 4);

  for (const sz of [-1, 1]) {
    const pylon = enableShadows(new THREE.Mesh(pylonGeo, pylonMat));
    pylon.position.set(0, pylonH * 0.5 - 0.35, sz * pylonZ);
    group.add(pylon);

    // Metallic anchor saddle cap at pylon top
    const cap = enableShadows(
      new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.32), mats.brushedTitanium)
    );
    cap.position.set(0, pylonH - 0.32, sz * pylonZ);
    group.add(cap);
  }

  // Architectural cross-beams connecting the twin pylons
  const upperBeam = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, pylonZ * 2 + 0.1), pylonMat)
  );
  upperBeam.position.set(0, pylonH * 0.78, 0);
  group.add(upperBeam);

  const lowerBeam = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, pylonZ * 2 + 0.1), pylonMat)
  );
  lowerBeam.position.set(0, pylonH * 0.44, 0);
  group.add(lowerBeam);

  // Diagonal steel stay cables fanning cleanly from pylon tops down to deck
  const cablePairs = Math.max(4, Math.min(7, Math.round(length / 2.2)));
  const upVec = new THREE.Vector3(0, 1, 0);
  const cableRadius = 0.022;

  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      for (let i = 0; i < cablePairs; i++) {
        const t = (i + 1) / (cablePairs + 0.4);
        const start = new THREE.Vector3(
          0,
          pylonH * (0.62 + (1 - t) * 0.3) - 0.2,
          sz * pylonZ
        );
        const end = new THREE.Vector3(
          sx * (0.9 + t * (halfL - 1.35)),
          0.16,
          sz * (width * 0.5 - 0.06)
        );

        const dir = new THREE.Vector3().subVectors(end, start);
        const dist = dir.length();
        const cableGeo = new THREE.CylinderGeometry(cableRadius, cableRadius, dist, 6);
        const cable = enableShadows(new THREE.Mesh(cableGeo, mats.brushedTitanium), false, false);
        cable.position.copy(start).add(end).multiplyScalar(0.5);
        cable.quaternion.setFromUnitVectors(upVec, dir.normalize());
        group.add(cable);
      }
    }
  }

  // Subtle modern bridge deck lighting posts
  const lampXs = [-halfL * 0.62, halfL * 0.62];
  for (const lx of lampXs) {
    for (const sz of [-1, 1]) {
      const pole = enableShadows(
        new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.35, 6), mats.brushedTitanium)
      );
      pole.position.set(lx, 0.78, sz * railZ);
      group.add(pole);

      const lampHead = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.05, 0.14),
        mats.lampGlow
      );
      lampHead.position.set(lx, 1.46, sz * (railZ - 0.08));
      group.add(lampHead);
    }
  }

  return group;
}

// ---------------------------------------------------------------------------
// 4. createRealisticTree(THREE, scale = 1.0)
// ---------------------------------------------------------------------------

export function createRealisticTree(THREE, scale = 1.0) {
  const group = new THREE.Group();

  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x4b3f35,
    roughness: 0.94,
    metalness: 0.02
  });

  // Tapered main trunk with subtle root flare
  const trunk = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.145, 0.95, 8), barkMat)
  );
  trunk.position.y = 0.47;
  group.add(trunk);

  // Multi-branch secondary limbs angling organically outward
  const branches = [
    { pos: [0.12, 0.96, 0.08], rot: [0.28, 0.2, -0.45], len: 0.56, rTop: 0.032, rBot: 0.062 },
    { pos: [-0.14, 0.98, 0.04], rot: [0.14, -0.3, 0.52], len: 0.58, rTop: 0.03, rBot: 0.06 },
    { pos: [0.02, 1.0, -0.14], rot: [-0.48, 0.1, 0.08], len: 0.52, rTop: 0.028, rBot: 0.056 },
    { pos: [0.0, 1.08, 0.02], rot: [0.06, 0.0, -0.08], len: 0.48, rTop: 0.03, rBot: 0.055 }
  ];

  for (const b of branches) {
    const limb = enableShadows(
      new THREE.Mesh(new THREE.CylinderGeometry(b.rTop, b.rBot, b.len, 7), barkMat)
    );
    limb.position.set(b.pos[0], b.pos[1], b.pos[2]);
    limb.rotation.set(b.rot[0], b.rot[1], b.rot[2]);
    group.add(limb);
  }

  // Organic multi-layered muted olive / sage foliage canopy (NO neon green cones)
  const foliageTones = [
    new THREE.MeshStandardMaterial({ color: 0x46593e, roughness: 0.9, metalness: 0.02 }), // deep olive
    new THREE.MeshStandardMaterial({ color: 0x586d4c, roughness: 0.88, metalness: 0.02 }), // muted sage
    new THREE.MeshStandardMaterial({ color: 0x677b58, roughness: 0.86, metalness: 0.02 }), // sunlit eucalyptus
    new THREE.MeshStandardMaterial({ color: 0x3b4d35, roughness: 0.92, metalness: 0.02 })  // shaded canopy core
  ];

  const clusters = [
    { pos: [0.0, 1.52, 0.0], r: 0.56, sx: 1.15, sy: 0.82, sz: 1.12, m: 0 },
    { pos: [0.36, 1.32, 0.22], r: 0.44, sx: 1.12, sy: 0.78, sz: 1.05, m: 1 },
    { pos: [-0.38, 1.34, 0.14], r: 0.45, sx: 1.08, sy: 0.8, sz: 1.1, m: 1 },
    { pos: [0.08, 1.32, -0.36], r: 0.43, sx: 1.15, sy: 0.76, sz: 1.04, m: 3 },
    { pos: [-0.24, 1.48, -0.22], r: 0.38, sx: 1.06, sy: 0.84, sz: 1.08, m: 0 },
    { pos: [0.24, 1.62, -0.1], r: 0.36, sx: 1.12, sy: 0.8, sz: 1.05, m: 2 },
    { pos: [-0.08, 1.72, 0.16], r: 0.34, sx: 1.14, sy: 0.76, sz: 1.1, m: 2 },
    { pos: [0.02, 1.24, 0.32], r: 0.36, sx: 1.18, sy: 0.72, sz: 0.98, m: 3 }
  ];

  const clusterGeo = new THREE.DodecahedronGeometry(1, 1);
  for (let i = 0; i < clusters.length; i++) {
    const c = clusters[i];
    const puff = enableShadows(new THREE.Mesh(clusterGeo, foliageTones[c.m]));
    puff.position.set(c.pos[0], c.pos[1], c.pos[2]);
    puff.scale.set(c.r * c.sx, c.r * c.sy, c.r * c.sz);
    puff.rotation.set(i * 0.47, i * 1.13, i * 0.31);
    group.add(puff);
  }

  group.scale.setScalar(scale);
  return group;
}

// ---------------------------------------------------------------------------
// 5. createDetailedCar(THREE, mats, bodyHex)
// ---------------------------------------------------------------------------

export function createDetailedCar(THREE, mats, bodyHex = 0x334155) {
  const group = new THREE.Group();

  const paintMat = new THREE.MeshStandardMaterial({
    color: bodyHex,
    roughness: 0.22,
    metalness: 0.58,
    envMapIntensity: 1.3
  });

  const cabinGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0c1624,
    roughness: 0.08,
    metalness: 0.85,
    envMapIntensity: 1.6
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16191e,
    roughness: 0.88,
    metalness: 0.08
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: new THREE.Color(0xffeec2),
    emissiveIntensity: 1.7,
    roughness: 0.15
  });

  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: new THREE.Color(0xff2424),
    emissiveIntensity: 1.65,
    roughness: 0.2
  });

  // Lower dark aerodynamic rocker/chassis skirt
  const underbody = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 1.02), tireMat)
  );
  underbody.position.set(0, 0.12, 0);
  group.add(underbody);

  // Main sculpted EV sedan lower body
  const lowerBody = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 1.06), paintMat)
  );
  lowerBody.position.set(0, 0.22, 0);
  group.add(lowerBody);

  // Sleek sloped front hood (+Z is forward)
  const hood = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.34), paintMat)
  );
  hood.position.set(0, 0.285, 0.34);
  hood.rotation.x = 0.14;
  group.add(hood);

  // Tinted wraparound panoramic greenhouse / windshield cabin
  const cabin = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.15, 0.52), cabinGlassMat)
  );
  cabin.position.set(0, 0.365, -0.04);
  group.add(cabin);

  // Raked front windshield wedge
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.13, 0.18),
    cabinGlassMat
  );
  windshield.position.set(0, 0.345, 0.21);
  windshield.rotation.x = 0.58;
  group.add(windshield);

  // Fastback rear glass slope
  const rearGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.12, 0.18),
    cabinGlassMat
  );
  rearGlass.position.set(0, 0.345, -0.29);
  rearGlass.rotation.x = -0.52;
  group.add(rearGlass);

  // Body-colored roof panel cap
  const roofCap = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.025, 0.38), paintMat)
  );
  roofCap.position.set(0, 0.445, -0.05);
  group.add(roofCap);

  // 4 dark wheel arches + tires + brushed alloy rims
  const tireGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.075, 14);
  tireGeo.rotateZ(Math.PI * 0.5);
  const rimGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.08, 10);
  rimGeo.rotateZ(Math.PI * 0.5);
  const archGeo = new THREE.BoxGeometry(0.04, 0.13, 0.25);

  const wheelPositions = [
    [-0.245, 0.11, 0.32],
    [0.245, 0.11, 0.32],
    [-0.245, 0.11, -0.32],
    [0.245, 0.11, -0.32]
  ];

  for (const [wx, wy, wz] of wheelPositions) {
    const tire = enableShadows(new THREE.Mesh(tireGeo, tireMat));
    tire.position.set(wx, wy, wz);
    group.add(tire);

    const rim = new THREE.Mesh(rimGeo, mats.brushedTitanium);
    rim.position.set(wx, wy, wz);
    group.add(rim);

    const arch = new THREE.Mesh(archGeo, tireMat);
    arch.position.set(Math.sign(wx) * 0.255, 0.17, wz);
    group.add(arch);
  }

  // Glowing warm-white LED headlights (+Z front)
  const headGeo = new THREE.BoxGeometry(0.11, 0.042, 0.03);
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(headGeo, headlightMat);
    hl.position.set(sx * 0.17, 0.23, 0.525);
    group.add(hl);
  }

  // Glowing red LED taillight strip (-Z rear)
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.038, 0.03), taillightMat);
  tailBar.position.set(0, 0.24, -0.525);
  group.add(tailBar);

  return group;
}

// ---------------------------------------------------------------------------
// 6. createWaterfrontPierWithYacht(THREE, mats)
// ---------------------------------------------------------------------------

export function createWaterfrontPierWithYacht(THREE, mats) {
  const group = new THREE.Group();

  const pierL = 6.2;
  const pierW = 2.0;
  const deckY = 0.26;

  // Concrete shoreline abutment
  const abutment = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(pierW + 0.5, 1.6, 0.85), mats.darkConcrete)
  );
  abutment.position.set(0, deckY - 0.82, 0.2);
  group.add(abutment);

  // Structural concrete marine pilings descending into bay
  const pilingGeo = new THREE.CylinderGeometry(0.11, 0.13, 2.2, 10);
  for (let z = 1.1; z <= pierL - 0.3; z += 1.55) {
    for (const sx of [-1, 1]) {
      const piling = enableShadows(new THREE.Mesh(pilingGeo, mats.darkConcrete));
      piling.position.set(sx * (pierW * 0.42), deckY - 1.15, z);
      group.add(piling);
    }
    // Concrete cross-cap beam
    const crossBeam = enableShadows(
      new THREE.Mesh(new THREE.BoxGeometry(pierW + 0.06, 0.14, 0.22), mats.darkConcrete)
    );
    crossBeam.position.set(0, deckY - 0.13, z);
    group.add(crossBeam);
  }

  // Warm cedar timber pier decking
  const deck = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(pierW - 0.18, 0.1, pierL), mats.warmTimber),
    true,
    true
  );
  deck.position.set(0, deckY, pierL * 0.5);
  group.add(deck);

  // Travertine / concrete edge coping beams
  const copingGeo = new THREE.BoxGeometry(0.14, 0.13, pierL + 0.08);
  for (const sx of [-1, 1]) {
    const coping = enableShadows(new THREE.Mesh(copingGeo, mats.travertine));
    coping.position.set(sx * (pierW * 0.5 - 0.04), deckY + 0.01, pierL * 0.5);
    group.add(coping);
  }
  const endCap = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(pierW + 0.08, 0.14, 0.16), mats.travertine)
  );
  endCap.position.set(0, deckY + 0.01, pierL);
  group.add(endCap);

  // Metallic marina mooring bollards & slim architectural bollard lights
  const bollardGeo = new THREE.CylinderGeometry(0.055, 0.07, 0.22, 10);
  const lightPostGeo = new THREE.CylinderGeometry(0.04, 0.045, 0.48, 8);
  const lightCapGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.09, 8);

  for (const z of [1.4, 3.2, 5.0]) {
    // Mooring cleat bollard on yacht side (+X)
    const bollard = enableShadows(new THREE.Mesh(bollardGeo, mats.brushedTitanium));
    bollard.position.set(pierW * 0.44, deckY + 0.16, z);
    group.add(bollard);

    // Architectural pathway bollard light on opposite side (-X)
    const lPost = enableShadows(new THREE.Mesh(lightPostGeo, mats.darkConcrete));
    lPost.position.set(-pierW * 0.43, deckY + 0.28, z);
    group.add(lPost);

    const lGlow = new THREE.Mesh(lightCapGeo, mats.lampGlow);
    lGlow.position.set(-pierW * 0.43, deckY + 0.46, z);
    group.add(lGlow);
  }

  // ---- Sleek White Modern Research Yacht moored alongside (+X) ----
  const yacht = new THREE.Group();
  yacht.position.set(pierW * 0.5 + 1.05, -0.34, 3.35);
  yacht.rotation.y = 0.04;

  const hullWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf6f8fb,
    roughness: 0.18,
    metalness: 0.14,
    envMapIntensity: 1.25
  });
  const bootStripeMat = new THREE.MeshStandardMaterial({
    color: 0x16324f,
    roughness: 0.28,
    metalness: 0.25
  });
  const bridgeGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0b1626,
    roughness: 0.08,
    metalness: 0.85,
    envMapIntensity: 1.6
  });

  // Main sleek yacht hull body
  const hullMid = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 2.85), hullWhiteMat)
  );
  hullMid.position.set(0, 0.2, -0.2);
  yacht.add(hullMid);

  // Tapered sculptural bow prow (+Z)
  const bowGeo = new THREE.CylinderGeometry(0.05, 0.62, 1.38, 4);
  bowGeo.rotateY(Math.PI / 4);
  bowGeo.rotateX(Math.PI / 2);
  bowGeo.scale(1.32, 0.46, 1.0);
  const bow = enableShadows(new THREE.Mesh(bowGeo, hullWhiteMat));
  bow.position.set(0, 0.22, 1.88);
  yacht.add(bow);

  // Navy waterline boot-stripe
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.07, 2.9),
    bootStripeMat
  );
  stripe.position.set(0, 0.06, -0.2);
  yacht.add(stripe);

  // Warm timber aft swim deck & foredeck inlay
  const teakDeck = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.04, 2.65), mats.warmTimber),
    false,
    true
  );
  teakDeck.position.set(0, 0.43, -0.15);
  yacht.add(teakDeck);

  // Lower salon superstructure with wraparound tinted glazing
  const salon = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 1.75), hullWhiteMat)
  );
  salon.position.set(0, 0.6, -0.15);
  yacht.add(salon);

  const salonGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.18, 1.56),
    bridgeGlassMat
  );
  salonGlass.position.set(0, 0.62, -0.08);
  yacht.add(salonGlass);

  // Upper command bridge & cantilevered sun-roof overhang
  const bridge = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.26, 1.05), bridgeGlassMat)
  );
  bridge.position.set(0, 0.88, -0.02);
  yacht.add(bridge);

  const flyRoof = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 1.35), hullWhiteMat)
  );
  flyRoof.position.set(0, 1.04, -0.14);
  yacht.add(flyRoof);

  // Sleek radar arch, white satcom radome & research mast
  const arch = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.12), hullWhiteMat)
  );
  arch.position.set(0, 1.32, -0.45);
  yacht.add(arch);

  for (const sx of [-1, 1]) {
    const strut = enableShadows(
      new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.12), hullWhiteMat)
    );
    strut.position.set(sx * 0.36, 1.18, -0.45);
    strut.rotation.x = -0.22;
    yacht.add(strut);
  }

  const radome = enableShadows(
    new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), hullWhiteMat)
  );
  radome.position.set(0, 1.44, -0.45);
  radome.scale.set(1, 0.78, 1);
  yacht.add(radome);

  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.024, 0.52, 6),
    mats.brushedTitanium
  );
  mast.position.set(0, 1.62, -0.45);
  yacht.add(mast);

  const navLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 8, 8),
    mats.lampGlow
  );
  navLight.position.set(0, 1.88, -0.45);
  yacht.add(navLight);

  group.add(yacht);

  // Mooring lines tying yacht bow/stern to pier bollards
  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0xd6cfc2,
    roughness: 0.9
  });
  const upVec = new THREE.Vector3(0, 1, 0);
  const tiePairs = [
    [
      new THREE.Vector3(pierW * 0.44, deckY + 0.18, 5.0),
      new THREE.Vector3(pierW * 0.5 + 0.65, 0.12, 4.55)
    ],
    [
      new THREE.Vector3(pierW * 0.44, deckY + 0.18, 1.4),
      new THREE.Vector3(pierW * 0.5 + 0.62, 0.12, 2.05)
    ]
  ];
  for (const [p0, p1] of tiePairs) {
    const dir = new THREE.Vector3().subVectors(p1, p0);
    const rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, dir.length(), 5),
      ropeMat
    );
    rope.position.copy(p0).add(p1).multiplyScalar(0.5);
    rope.quaternion.setFromUnitVectors(upVec, dir.normalize());
    group.add(rope);
  }

  return group;
}

/**
 * Realistic High School / University Faculty Building prefab:
 * Wide 2-3 story educational architecture with colonnaded portico, grand entrance steps,
 * rhythmic classroom windows, pitched terracotta or standing-seam zinc roof, and optional U-wings.
 */
export function createUniversityFacultyBuilding(THREE, mats, opts = {}) {
  const {
    w = 7.4,
    h = 3.2,
    d = 3.2,
    roofType = 'terracotta', // 'terracotta' | 'zinc' | 'atrium' | 'flat'
    wallMat = mats.travertine,
    glassMat = mats.glassBlue,
    uShape = false,
    clearRoof = false
  } = opts;

  const group = new THREE.Group();
  const roofMat = roofType === 'terracotta' ? mats.roofTerracotta : mats.roofZinc;
  const trimMetal = mats.steelDark || mats.roofZinc;
  const brassMat = mats.brass || mats.brushedTitanium;

  // Two-tier stone podium plinth with drip bevel
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.44, 0.36, d + 0.44), mats.darkConcrete);
  plinth.position.y = 0.18;
  group.add(plinth);

  const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.08, d + 0.24), mats.travertine);
  plinthCap.position.y = 0.38;
  group.add(plinthCap);

  // Main academic block walls
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = 0.36 + h / 2;
  group.add(body);

  // Rhythmic classroom ribbon windows on front & back facades
  const winBand = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, h * 0.66, d + 0.08), glassMat);
  winBand.position.y = 0.36 + h * 0.54;
  group.add(winBand);

  // Side end-wall window bays (eliminates blank gable facades at 4x)
  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h * 0.56, d * 0.58), glassMat);
  sideWin.position.y = 0.36 + h * 0.54;
  group.add(sideWin);

  // Continuous sill & mid-floor spandrel belt bands
  const sillBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.1, d + 0.16), mats.travertine);
  sillBand.position.y = 0.36 + h * 0.21;
  group.add(sillBand);

  const midBelt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.12, d + 0.14), wallMat);
  midBelt.position.y = 0.36 + h * 0.54;
  group.add(midBelt);

  // Architectural vertical stone piers dividing classroom bays
  const bays = Math.max(3, Math.round(w / 1.5));
  for (let i = 0; i <= bays; i++) {
    const px = -w / 2 + 0.25 + (i / bays) * (w - 0.5);
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.24, h + 0.04, d + 0.16), wallMat);
    pier.position.set(px, 0.36 + h / 2, 0);
    group.add(pier);
  }

  // Horizontal cornice band + dark drip fascia
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.32, 0.18, d + 0.32), mats.travertine);
  cornice.position.y = 0.36 + h + 0.06;
  group.add(cornice);

  const roofBaseY = 0.36 + h + 0.15;

  // Roof: Pitched hipped terracotta/zinc roof, modern skylight atrium, or technical flat equipment deck
  if (roofType === 'atrium' || roofType === 'flat') {
    const flatRoof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.22, d + 0.18), mats.roofZinc);
    flatRoof.position.y = roofBaseY + 0.11;
    group.add(flatRoof);

    // Perimeter parapet coping rails
    const pH = 0.16;
    const pY = roofBaseY + 0.22 + pH / 2;
    for (const sz of [-1, 1]) {
      const pEdge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, pH, 0.12), mats.travertine);
      pEdge.position.set(0, pY, sz * (d / 2 + 0.02));
      group.add(pEdge);
    }
    for (const sx of [-1, 1]) {
      const pEdge = new THREE.Mesh(new THREE.BoxGeometry(0.12, pH, d + 0.16), mats.travertine);
      pEdge.position.set(sx * (w / 2 + 0.02), pY, 0);
      group.add(pEdge);
    }

    if (roofType === 'atrium' && !clearRoof) {
      const skyW = w * 0.58;
      const skyD = d * 0.48;
      const skyH = 0.44;
      const skyCurb = new THREE.Mesh(new THREE.BoxGeometry(skyW + 0.16, 0.14, skyD + 0.16), trimMetal);
      skyCurb.position.y = roofBaseY + 0.28;
      group.add(skyCurb);

      const skylight = new THREE.Mesh(new THREE.BoxGeometry(skyW, skyH, skyD), glassMat);
      skylight.position.y = roofBaseY + 0.35 + skyH / 2;
      group.add(skylight);

      // Structural aluminum skylight mullions (breaks up bare glass block)
      const mulCount = Math.max(3, Math.round(skyW / 0.9));
      for (let m = 0; m <= mulCount; m++) {
        const mx = -skyW / 2 + (m / mulCount) * skyW;
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, skyH + 0.04, skyD + 0.05), trimMetal);
        rib.position.set(mx, roofBaseY + 0.35 + skyH / 2, 0);
        group.add(rib);
      }
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(skyW + 0.06, 0.07, 0.08), mats.brushedTitanium);
      ridge.position.y = roofBaseY + 0.35 + skyH + 0.02;
      group.add(ridge);

      // Compact rooftop HVAC mechanical enclosure on one side of the skylight
      const hvacX = w * 0.36;
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.38, 0.72), mats.brushedTitanium);
      hvac.position.set(hvacX, roofBaseY + 0.41, 0);
      group.add(hvac);
      const fanRing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 14), trimMetal);
      fanRing.position.set(hvacX, roofBaseY + 0.61, 0);
      group.add(fanRing);
    }
  } else {
    // Classic-modern pitched hipped school roof: rotate 4-sided pyramid into axis-aligned square BEFORE scaling!
    const roofH = Math.min(1.4, d * 0.42);
    const roofGeo = new THREE.ConeGeometry(1, roofH, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.scale.set((w + 0.45) * 0.71, 1, (d + 0.45) * 0.71);
    roof.position.y = roofBaseY + roofH / 2;
    group.add(roof);

    // Roof apex pyramid cap & brass finial sitting flush on the 4-sided hipped tip
    const apexCap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.46), trimMetal);
    apexCap.position.y = roofBaseY + roofH - 0.04;
    group.add(apexCap);
    const apexFinial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.24, 10), brassMat);
    apexFinial.position.y = roofBaseY + roofH + 0.12;
    group.add(apexFinial);
  }

  // Grand colonnaded university entrance portico + stepped stone stairs on +Z front face
  const porticoW = Math.min(3.0, w * 0.42);
  const porticoD = 1.15;
  const porticoH = Math.min(2.4, h * 0.78);

  const stairs1 = new THREE.Mesh(new THREE.BoxGeometry(porticoW + 0.56, 0.14, porticoD + 0.62), mats.travertine);
  stairs1.position.set(0, 0.07, d / 2 + porticoD * 0.52);
  group.add(stairs1);

  const stairs2 = new THREE.Mesh(new THREE.BoxGeometry(porticoW + 0.34, 0.18, porticoD + 0.38), mats.travertine);
  stairs2.position.set(0, 0.23, d / 2 + porticoD * 0.48);
  group.add(stairs2);

  // Recessed glazed double entrance doors + transom light bar
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(porticoW * 0.56, porticoH * 0.78, 0.12), trimMetal);
  doorFrame.position.set(0, 0.36 + porticoH * 0.39, d / 2 + 0.04);
  group.add(doorFrame);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(porticoW * 0.48, porticoH * 0.7, 0.14), glassMat);
  doorGlass.position.set(0, 0.36 + porticoH * 0.38, d / 2 + 0.05);
  group.add(doorGlass);
  const transomGlow = new THREE.Mesh(new THREE.BoxGeometry(porticoW * 0.52, 0.09, 0.1), mats.lampGlow);
  transomGlow.position.set(0, 0.36 + porticoH * 0.84, d / 2 + 0.06);
  group.add(transomGlow);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(porticoW + 0.24, 0.2, porticoD + 0.18), mats.travertine);
  canopy.position.set(0, 0.36 + porticoH, d / 2 + porticoD * 0.5);
  group.add(canopy);

  const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(porticoW + 0.3, 0.06, porticoD + 0.24), trimMetal);
  canopyTrim.position.set(0, 0.36 + porticoH + 0.12, d / 2 + porticoD * 0.5);
  group.add(canopyTrim);

  const soffit = new THREE.Mesh(new THREE.BoxGeometry(porticoW, 0.08, porticoD), mats.warmTimber);
  soffit.position.set(0, 0.36 + porticoH - 0.12, d / 2 + porticoD * 0.5);
  group.add(soffit);

  // 4 Classical-modern entrance columns with bases & capitals
  for (const cx of [-porticoW * 0.44, -porticoW * 0.16, porticoW * 0.16, porticoW * 0.44]) {
    const cz = d / 2 + porticoD - 0.08;
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.28), mats.darkConcrete);
    colBase.position.set(cx, 0.38, cz);
    group.add(colBase);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, porticoH - 0.22, 12), mats.travertine);
    col.position.set(cx, 0.36 + porticoH / 2, cz);
    group.add(col);
    const colCap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.26), mats.travertine);
    colCap.position.set(cx, 0.36 + porticoH - 0.14, cz);
    group.add(colCap);
  }

  // Optional U-shaped side academic wings (classic Turkish Fen Lisesi / Faculty courtyard!)
  if (uShape) {
    const wingW = 2.1;
    const wingD = 2.6;
    const wingH = h * 0.85;
    for (const sx of [-1, 1]) {
      const wx = sx * (w / 2 - wingW / 2);
      const wz = d / 2 + wingD / 2 - 0.1;
      const wPlinth = new THREE.Mesh(new THREE.BoxGeometry(wingW + 0.24, 0.36, wingD + 0.24), mats.darkConcrete);
      wPlinth.position.set(wx, 0.18, wz);
      group.add(wPlinth);
      const wBody = new THREE.Mesh(new THREE.BoxGeometry(wingW, wingH, wingD), wallMat);
      wBody.position.set(wx, 0.36 + wingH / 2, wz);
      group.add(wBody);
      const wGlass = new THREE.Mesh(new THREE.BoxGeometry(wingW + 0.08, wingH * 0.58, wingD - 0.5), glassMat);
      wGlass.position.set(wx, 0.36 + wingH * 0.55, wz);
      group.add(wGlass);
      const wFrontGlass = new THREE.Mesh(new THREE.BoxGeometry(wingW - 0.5, wingH * 0.58, wingD + 0.08), glassMat);
      wFrontGlass.position.set(wx, 0.36 + wingH * 0.55, wz);
      group.add(wFrontGlass);
      const wCornice = new THREE.Mesh(new THREE.BoxGeometry(wingW + 0.22, 0.14, wingD + 0.22), mats.travertine);
      wCornice.position.set(wx, 0.36 + wingH + 0.05, wz);
      group.add(wCornice);
      const wRoof = new THREE.Mesh(new THREE.BoxGeometry(wingW + 0.18, 0.22, wingD + 0.18), roofMat);
      wRoof.position.set(wx, 0.36 + wingH + 0.2, wz);
      group.add(wRoof);
      // Small wing roof vent cap
      const wVent = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.18, 10), brassMat);
      wVent.position.set(wx, 0.36 + wingH + 0.38, wz);
      group.add(wVent);
    }
  }

  group.userData.roofDeckY = roofBaseY + 0.22;
  return group;
}

/**
 * Iconic Campus Clock Tower (Saat Kulesi) with detailed ticked clock dials, belfry & finial
 */
export function createCampusClockTower(THREE, mats) {
  const g = new THREE.Group();
  const trimMetal = mats.steelDark || mats.roofZinc;
  const brassMat = mats.brass || mats.brushedTitanium;

  // Stepped stone podium & drip cornice
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.34, 2.1), mats.darkConcrete);
  plinth.position.y = 0.17;
  g.add(plinth);

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.0, 1.75), mats.darkConcrete);
  base.position.y = 0.82;
  g.add(base);

  const baseCap = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.14, 1.88), mats.travertine);
  baseCap.position.y = 1.38;
  g.add(baseCap);

  // Recessed arched portal door on +Z front face
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.84, 0.08), trimMetal);
  door.position.set(0, 0.78, 0.88);
  g.add(door);

  // Main travertine clock shaft with 4 corner stone pilasters & mid stringcourses
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.36, 4.9, 1.36), mats.travertine);
  shaft.position.y = 3.88;
  g.add(shaft);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.92, 0.18), mats.campusBrick);
      pilaster.position.set(sx * 0.66, 3.88, sz * 0.66);
      g.add(pilaster);
    }
  }

  for (const sy of [2.9, 4.75]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.12, 1.54), mats.travertine);
    band.position.y = sy;
    g.add(band);
  }

  // Crisp CanvasTexture clock dial (12 hour ticks, 60 minute ticks, clock hands, center boss)
  const dc = makeCanvas(256);
  const dctx = dc.ctx;
  dctx.fillStyle = '#fff9eb';
  dctx.fillRect(0, 0, 256, 256);
  dctx.strokeStyle = '#1e293b';
  dctx.lineWidth = 8;
  dctx.beginPath();
  dctx.arc(128, 128, 118, 0, Math.PI * 2);
  dctx.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHr = i % 5 === 0;
    const r0 = isHr ? 86 : 100;
    const r1 = 110;
    dctx.strokeStyle = isHr ? '#0f172a' : '#64748b';
    dctx.lineWidth = isHr ? 5.5 : 2.2;
    dctx.beginPath();
    dctx.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
    dctx.lineTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
    dctx.stroke();
  }
  // Hour hand (10 o'clock) & minute hand (2 o'clock)
  dctx.strokeStyle = '#0f172a';
  dctx.lineCap = 'round';
  dctx.lineWidth = 9;
  dctx.beginPath();
  dctx.moveTo(128, 128);
  dctx.lineTo(128 - 46, 128 - 28);
  dctx.stroke();
  dctx.lineWidth = 6;
  dctx.beginPath();
  dctx.moveTo(128, 128);
  dctx.lineTo(128 + 64, 128 - 38);
  dctx.stroke();
  dctx.fillStyle = '#b45309';
  dctx.beginPath();
  dctx.arc(128, 128, 10, 0, Math.PI * 2);
  dctx.fill();

  const dialTex = toTexture(THREE, dc.canvas, { srgb: true });
  const dialFaceMat = new THREE.MeshStandardMaterial({
    map: dialTex,
    emissive: 0xffe9b5,
    emissiveMap: dialTex,
    emissiveIntensity: 0.55,
    roughness: 0.22
  });

  // 4 detailed clock faces with machined bronze bezel rings
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const dialWrap = new THREE.Group();
    dialWrap.position.set(Math.sin(a) * 0.7, 5.55, Math.cos(a) * 0.7);
    dialWrap.rotation.y = a;

    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.045, 10, 28), trimMetal);
    dialWrap.add(bezel);

    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.39, 28), dialFaceMat);
    dial.position.z = 0.015;
    dialWrap.add(dial);

    g.add(dialWrap);
  }

  // Overhanging stone gallery cornice
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.2, 1.72), mats.travertine);
  cornice.position.y = 6.38;
  g.add(cornice);

  // Open belfry lantern stage (4 corner columns + hanging brass bell)
  for (const sx of [-0.52, 0.52]) {
    for (const sz of [-0.52, 0.52]) {
      const bCol = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.72, 10), mats.travertine);
      bCol.position.set(sx, 6.84, sz);
      g.add(bCol);
    }
  }
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 14), brassMat);
  bell.position.y = 6.92;
  g.add(bell);

  const belfryCap = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 1.48), mats.travertine);
  belfryCap.position.y = 7.26;
  g.add(belfryCap);

  // Standing-seam zinc spire + brass orb + lightning finial needle
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.96, 1.85, 4), mats.roofZinc);
  spire.rotation.y = Math.PI / 4;
  spire.position.y = 8.24;
  g.add(spire);

  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), brassMat);
  orb.position.y = 9.22;
  g.add(orb);

  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, 0.65, 8), mats.brushedTitanium);
  finial.position.y = 9.58;
  g.add(finial);

  return g;
}

/**
 * Campus Courtyard Flagpole (Türk Bayrağı) with accurate CanvasTexture crescent & star
 */
export function createCampusFlagpole(THREE, mats) {
  const g = new THREE.Group();
  const brassMat = mats.brass || mats.brushedTitanium;
  const trimMetal = mats.steelDark || mats.roofZinc;

  // Two-tier travertine plinth + bolted steel flange
  const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.2, 16), mats.travertine);
  ped1.position.y = 0.1;
  g.add(ped1);
  const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.22, 16), mats.travertine);
  ped2.position.y = 0.3;
  g.add(ped2);
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 12), trimMetal);
  flange.position.y = 0.44;
  g.add(flange);

  // Tapered titanium flagpole + finial orb
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.058, 4.45, 12), mats.brushedTitanium);
  pole.position.y = 2.66;
  g.add(pole);

  const topOrb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), brassMat);
  topOrb.position.y = 4.94;
  g.add(topOrb);

  // Crisp official-proportion Turkish flag texture
  const fc = document.createElement('canvas');
  fc.width = 256;
  fc.height = 170;
  const fctx = fc.getContext('2d');
  fctx.fillStyle = '#e30a17';
  fctx.fillRect(0, 0, 256, 170);
  // Subtle fabric fold shading
  const fGrad = fctx.createLinearGradient(0, 0, 256, 0);
  fGrad.addColorStop(0.0, 'rgba(0,0,0,0.08)');
  fGrad.addColorStop(0.35, 'rgba(255,255,255,0.06)');
  fGrad.addColorStop(0.7, 'rgba(0,0,0,0.07)');
  fGrad.addColorStop(1.0, 'rgba(255,255,255,0.04)');
  fctx.fillStyle = fGrad;
  fctx.fillRect(0, 0, 256, 170);
  // Outer white disc of crescent
  fctx.fillStyle = '#ffffff';
  fctx.beginPath();
  fctx.arc(88, 85, 42, 0, Math.PI * 2);
  fctx.fill();
  // Inner red cutout of crescent
  fctx.fillStyle = '#e30a17';
  fctx.beginPath();
  fctx.arc(100, 85, 33.5, 0, Math.PI * 2);
  fctx.fill();
  // 5-pointed white star tilted toward crescent
  fctx.fillStyle = '#ffffff';
  fctx.beginPath();
  const sx = 148;
  const sy = 85;
  const outerR = 20;
  const innerR = 8;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = (i * Math.PI) / 5 + Math.PI;
    const px = sx + Math.cos(ang) * r;
    const py = sy + Math.sin(ang) * r;
    if (i === 0) fctx.moveTo(px, py);
    else fctx.lineTo(px, py);
  }
  fctx.closePath();
  fctx.fill();

  const flagTex = toTexture(THREE, fc, { srgb: true });
  const flagMat = new THREE.MeshStandardMaterial({
    map: flagTex,
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide
  });

  // Flag pivoted at mast edge so gentle wind flutter rotates around the mast!
  const flagPivot = new THREE.Group();
  flagPivot.position.set(0.03, 4.42, 0);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.82, 0.025), flagMat);
  flag.position.set(0.63, 0, 0);
  flagPivot.add(flag);
  g.add(flagPivot);
  g.userData.flagPivot = flagPivot;

  return g;
}
