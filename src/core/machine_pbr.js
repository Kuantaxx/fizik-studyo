/**
 * Machine Skill + Anatomy Photorealistic PBR & Studio Inspection Engine
 * Synthesizes AirsupHQ/machine-skill (measured MeshPhysicalMaterial reflectances,
 * procedural micro-roughness finish maps, high-contrast softbox PMREM lightroom,
 * solid hatched GLSL cutaway section caps) and wheresryan22/anatomy (machined flanges,
 * knurled collars, hex bolt circles, purposeful mechanical junctions).
 */

const _finishTexCache = new Map();

function seededRng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates and caches procedural 512x512 micro-roughness / bump finish maps:
 * - 'turned'  : CNC circumferential lathe turning rings (brass, copper, shafts, weights)
 * - 'brushed' : fine anisotropic brushed stainless-steel streaks
 * - 'cast'    : bead-blasted cast iron / powder-coated foundry grain
 * - 'knurl'   : precision diamond knurling bump map (thumbscrews, knobs, bezels)
 * - 'smudge'  : realistic subtle gloss micro-variation for enamel/paint
 * - 'carbon'  : 2x2 woven carbon-fiber twill texture
 */
export function getMachineFinishTexture(THREE, kind, anisotropy = 8) {
  if (!THREE || typeof document === 'undefined' || !kind) return null;
  if (_finishTexCache.has(kind)) return _finishTexCache.get(kind);

  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d');
  if (!g) return null;
  const R = seededRng(kind.length * 977 + kind.charCodeAt(0) * 31);

  if (kind === 'turned') {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y++) {
      const v = Math.round(112 + R() * 42 + Math.sin(y * 0.92) * 11);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, y, S, 1);
    }
  } else if (kind === 'brushed') {
    g.fillStyle = '#787878';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2800; i++) {
      const v = Math.round(86 + R() * 88);
      g.fillStyle = `rgba(${v},${v},${v},0.34)`;
      g.fillRect(R() * S, R() * S, 28 + R() * 220, 1);
    }
  } else if (kind === 'cast') {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 360; i++) {
      const v = Math.round(98 + R() * 64);
      const r = 6 + R() * 38;
      const px = R() * S;
      const py = R() * S;
      const gr = g.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, `rgba(${v},${v},${v},0.26)`);
      gr.addColorStop(1, 'rgba(128,128,128,0)');
      g.fillStyle = gr;
      g.fillRect(px - r, py - r, r * 2, r * 2);
    }
    const img = g.getImageData(0, 0, S, S);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (R() - 0.5) * 28;
      img.data[i] = Math.max(0, Math.min(255, img.data[i] + n));
      img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n));
      img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n));
    }
    g.putImageData(img, 0, 0);
  } else if (kind === 'knurl') {
    g.fillStyle = '#181818';
    g.fillRect(0, 0, S, S);
    g.strokeStyle = '#f2f2f2';
    g.lineWidth = 6;
    for (let i = -S; i < 2 * S; i += 24) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + S, S);
      g.stroke();
      g.beginPath();
      g.moveTo(i, S);
      g.lineTo(i + S, 0);
      g.stroke();
    }
  } else if (kind === 'smudge') {
    g.fillStyle = '#5a5a5a';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 85; i++) {
      const r = 12 + R() * 58;
      const v = Math.round(74 + R() * 48);
      const px = R() * S;
      const py = R() * S;
      const gr = g.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, `rgba(${v},${v},${v},0.28)`);
      gr.addColorStop(1, 'rgba(90,90,90,0)');
      g.fillStyle = gr;
      g.fillRect(px - r, py - r, r * 2, r * 2);
    }
  } else if (kind === 'carbon') {
    const n = 16;
    const w = S / n;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const on = ((i + j) >> 1) % 2 === 0;
        const gr = on
          ? g.createLinearGradient(i * w, 0, i * w + w, 0)
          : g.createLinearGradient(0, j * w, 0, j * w + w);
        gr.addColorStop(0, '#0f1115');
        gr.addColorStop(0.5, on ? '#3a3f47' : '#2a2e35');
        gr.addColorStop(1, '#0f1115');
        g.fillStyle = gr;
        g.fillRect(i * w, j * w, w, w);
      }
    }
  } else {
    return null;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (kind === 'turned') tex.repeat.set(1, 14);
  else if (kind === 'brushed') tex.repeat.set(2, 4);
  else if (kind === 'knurl') tex.repeat.set(4, 2);
  else if (kind === 'carbon') tex.repeat.set(4, 4);
  else tex.repeat.set(2, 2);
  tex.anisotropy = anisotropy;
  if (kind === 'carbon' && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  } else if (THREE.NoColorSpace !== undefined) {
    tex.colorSpace = THREE.NoColorSpace;
  }
  tex.needsUpdate = true;
  tex.userData = { _sharedMachineTex: true };
  _finishTexCache.set(kind, tex);
  return tex;
}

/**
 * High-Contrast Product Studio PMREM Softbox Environment (1024x512).
 * Uses bright overhead skylight coffers, warm key strip, cool fill strip, and
 * intentional dark negative-fill flags so polished metals, brass, steel & glass
 * render with studio photography contrast instead of washed-out flat grey.
 */
export function buildStudioLightroomCanvas(isLight) {
  if (typeof document === 'undefined') return null;
  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 1. Deep contrast studio dome base gradient (darker mid-bands make metallic highlights POP!)
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  if (isLight) {
    grad.addColorStop(0.00, '#c8d4e3');
    grad.addColorStop(0.24, '#e6edf6');
    grad.addColorStop(0.44, '#8b99ab'); // horizon contrast shelf for crisp metallic reflections
    grad.addColorStop(0.50, '#f4f7fb');
    grad.addColorStop(0.56, '#64748b'); // negative-fill dark bounce line under horizon
    grad.addColorStop(0.76, '#94a3b8');
    grad.addColorStop(1.00, '#475569');
  } else {
    grad.addColorStop(0.00, '#090e19');
    grad.addColorStop(0.28, '#162033');
    grad.addColorStop(0.47, '#27364f');
    grad.addColorStop(0.51, '#0c1322');
    grad.addColorStop(0.78, '#070b14');
    grad.addColorStop(1.00, '#04070e');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const softbox = (x, y, w, h, color, blur) => {
    ctx.save();
    ctx.filter = `blur(${blur}px)`;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  };

  // 2. Crisp Studio Negative-Fill Flags (dark vertical strips that sculpt cylindrical metal reflections!)
  const negFill = isLight ? 'rgba(22, 32, 48, 0.56)' : 'rgba(2, 6, 14, 0.78)';
  softbox(28, 95, 76, 255, negFill, 14);
  softbox(446, 105, 92, 245, negFill, 16);
  softbox(860, 100, 82, 250, negFill, 15);

  // 3. Luminous Overhead Diffusion Softboxes & Specular Key/Rim Light Banks
  if (isLight) {
    // Overhead diffused studio ceiling banks
    softbox(110, 18, 320, 68, 'rgba(255, 254, 250, 0.98)', 16);
    softbox(570, 24, 290, 62, 'rgba(235, 246, 255, 0.94)', 16);
    // Warm-white key product softbox (creates crisp specular strip on brass/steel/glass)
    softbox(176, 118, 195, 96, 'rgba(255, 250, 236, 0.99)', 10);
    // Cool sky fill vertical strip
    softbox(636, 128, 154, 88, 'rgba(218, 238, 255, 0.92)', 12);
    // Warm tungsten rim accent bar
    softbox(942, 142, 62, 74, 'rgba(255, 232, 182, 0.88)', 8);
    // Crisp specular pinpoint glint strip for glass lenses & chrome
    softbox(225, 138, 72, 26, 'rgba(255, 255, 255, 1.0)', 3);
  } else {
    softbox(110, 20, 300, 64, 'rgba(255, 244, 220, 0.92)', 16);
    softbox(575, 26, 270, 58, 'rgba(186, 222, 255, 0.80)', 16);
    softbox(182, 116, 186, 92, 'rgba(255, 248, 230, 0.98)', 9);
    softbox(642, 130, 144, 84, 'rgba(147, 197, 253, 0.84)', 11);
    softbox(940, 144, 62, 70, 'rgba(253, 186, 116, 0.84)', 8);
    softbox(224, 136, 68, 24, 'rgba(255, 255, 255, 1.0)', 3);
  }

  return canvas;
}

/**
 * Patches any opaque solid MeshStandardMaterial / MeshPhysicalMaterial with Machine Skill's
 * clean museum-cutaway solid section cap shader!
 * When the cutaway clipping plane slices a closed solid, interior back-faces shade as a
 * crisp machined hatched section face instead of looking like an empty hollow shell.
 */
export function applyMachineCutawayCapPatch(THREE, mat, cutUniform, clipPlane, capColorHex = 0xb52d22) {
  if (!THREE || !mat || mat.userData?._cutPatched || mat.transparent) return mat;
  const uCapColor = { value: new THREE.Color(capColorHex) };

  const prevCompile = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    if (typeof prevCompile === 'function') prevCompile(shader, renderer);
    shader.uniforms.uCutPlane = cutUniform;
    shader.uniforms.uCapColor = uCapColor;

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCutWorldPos;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        {
          vec4 _cw = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
          _cw = instanceMatrix * _cw;
          #endif
          vCutWorldPos = (modelMatrix * _cw).xyz;
        }`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vCutWorldPos;
        uniform vec4 uCutPlane;
        uniform vec3 uCapColor;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        bool _isCutCap = (!gl_FrontFacing && uCutPlane.w < 500.0);
        if (_isCutCap) {
          float _hs = dot(vCutWorldPos, vec3(0.7071, 0.7071, 0.0)) / 0.055;
          float _hl = smoothstep(0.0, 0.10, abs(fract(_hs) - 0.5) - 0.40);
          diffuseColor.rgb = uCapColor * (0.90 + 0.10 * _hl);
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        if (_isCutCap) roughnessFactor = 0.48;`
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        if (_isCutCap) metalnessFactor = 0.12;`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        if (_isCutCap) {
          vec3 _nw = normalize(-uCutPlane.xyz);
          normal = normalize((viewMatrix * vec4(_nw, 0.0)).xyz);
          if (dot(normal, normalize(vViewPosition)) < 0.0) normal = -normal;
        }`
      );
  };

  const prevKey = typeof mat.customProgramCacheKey === 'function' ? mat.customProgramCacheKey() : '';
  mat.customProgramCacheKey = () => `${prevKey}|machine_cutcap_v1`;
  mat.side = THREE.DoubleSide;
  mat.shadowSide = THREE.FrontSide;
  mat.clippingPlanes = [clipPlane];
  mat.clipShadows = true;
  mat.userData = mat.userData || {};
  mat.userData._cutPatched = true;
  mat.needsUpdate = true;
  return mat;
}

/**
 * Anatomy + Machine Craft Geometry Helpers for Laboratory Apparatus
 */
export function addHexBoltCircle(THREE, trackFn, parent, radius, y, count, boltR, mat) {
  const headGeo = trackFn(new THREE.CylinderGeometry(boltR, boltR, boltR * 0.75, 6));
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const b = new THREE.Mesh(headGeo, mat);
    b.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
    b.rotation.y = a;
    parent.add(b);
  }
}

export function addCornerBolts(THREE, trackFn, parent, halfX, halfZ, y, boltR, mat) {
  const headGeo = trackFn(new THREE.CylinderGeometry(boltR, boltR, boltR * 0.72, 6));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const b = new THREE.Mesh(headGeo, mat);
      b.position.set(sx * halfX, y, sz * halfZ);
      parent.add(b);
    }
  }
}

export function createKnurledThumbscrew(THREE, trackFn, brassMat, knurlMat, radius = 0.045, shaftLen = 0.12) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(trackFn(new THREE.CylinderGeometry(radius * 0.42, radius * 0.42, shaftLen, 12)), brassMat);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = shaftLen * 0.5;
  const head = new THREE.Mesh(trackFn(new THREE.CylinderGeometry(radius, radius * 1.04, radius * 0.9, 20)), knurlMat);
  head.rotation.x = Math.PI / 2;
  head.position.z = shaftLen + radius * 0.42;
  const cap = new THREE.Mesh(trackFn(new THREE.CylinderGeometry(radius * 0.88, radius * 0.88, 0.01, 18)), brassMat);
  cap.rotation.x = Math.PI / 2;
  cap.position.z = shaftLen + radius * 0.88;
  g.add(shaft, head, cap);
  return g;
}
