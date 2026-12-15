/**
 * TYMM FİZİK ŞEHRİ — HDR Environment, Multi-Pass Post-Processing Composer (Bloom + FXAA + ACES)
 * & Offline Binary glTF 2.0 (.glb) Asset Loader.
 * Built following cloudai-x/threejs-skills (threejs-lighting, threejs-postprocessing, threejs-loaders).
 */

const FULLSCREEN_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// ---------------------------------------------------------------------------
// 1. TRUE-HDR PROCEDURAL EQUIRECTANGULAR ENVIRONMENT (PMREM IBL)
// ---------------------------------------------------------------------------

export function createProceduralHDREnvironment(THREE, renderer, mode = 'day') {
  if (!renderer || !THREE.PMREMGenerator) return null;
  const isWebGL2 = renderer.capabilities?.isWebGL2;
  const useFloat = Boolean(isWebGL2 && renderer.extensions?.get?.('EXT_color_buffer_float')) || Boolean(renderer.extensions?.get?.('OES_texture_float'));

  const W = 256;
  const H = 128;
  const data = useFloat ? new Float32Array(W * H * 4) : new Uint8Array(W * H * 4);

  const presets = {
    day: {
      zenith: [0.22, 0.56, 0.96],
      horizon: [0.82, 0.92, 0.99],
      ground: [0.28, 0.27, 0.24],
      sunDir: [0.68, 0.50, 0.44],
      sunColor: [11.5, 10.2, 8.0],
      sunSize: 0.09,
      haloColor: [1.6, 1.45, 1.15]
    },
    dusk: {
      zenith: [0.16, 0.14, 0.34],
      horizon: [1.35, 0.56, 0.30],
      ground: [0.16, 0.12, 0.18],
      sunDir: [-0.82, 0.20, -0.36],
      sunColor: [14.0, 6.2, 2.2],
      sunSize: 0.12,
      haloColor: [2.2, 0.92, 0.42]
    },
    night: {
      zenith: [0.02, 0.04, 0.11],
      horizon: [0.08, 0.16, 0.30],
      ground: [0.02, 0.03, 0.05],
      sunDir: [-0.52, 0.58, 0.44],
      sunColor: [4.2, 5.0, 6.8],
      sunSize: 0.075,
      haloColor: [0.35, 0.48, 0.72]
    }
  };
  const p = presets[mode] || presets.day;
  const sLen = Math.hypot(p.sunDir[0], p.sunDir[1], p.sunDir[2]) || 1;
  const sx = p.sunDir[0] / sLen;
  const sy = p.sunDir[1] / sLen;
  const sz = p.sunDir[2] / sLen;

  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / H;
    const phi = v * Math.PI; // 0 = zenith (+Y), PI = nadir (-Y)
    const sinPhi = Math.sin(phi);
    const dirY = Math.cos(phi);
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const theta = u * Math.PI * 2;
      const dirX = Math.cos(theta) * sinPhi;
      const dirZ = Math.sin(theta) * sinPhi;

      let r, g, b;
      if (dirY >= 0) {
        const t = Math.pow(1 - dirY, 2.2);
        r = p.zenith[0] + (p.horizon[0] - p.zenith[0]) * t;
        g = p.zenith[1] + (p.horizon[1] - p.zenith[1]) * t;
        b = p.zenith[2] + (p.horizon[2] - p.zenith[2]) * t;
      } else {
        const t = Math.min(1, -dirY * 3.5);
        r = p.horizon[0] * (1 - t) + p.ground[0] * t;
        g = p.horizon[1] * (1 - t) + p.ground[1] * t;
        b = p.horizon[2] * (1 - t) + p.ground[2] * t;
      }

      // True HDR sun / moon disk + atmospheric Mie scattering halo
      const dotSun = Math.max(0, dirX * sx + dirY * sy + dirZ * sz);
      const halo = Math.pow(dotSun, 10) * 0.48;
      const disk = dotSun > (1 - p.sunSize * 0.14) ? Math.pow((dotSun - (1 - p.sunSize * 0.14)) / (p.sunSize * 0.14), 1.6) : 0;
      r += p.haloColor[0] * halo + p.sunColor[0] * disk;
      g += p.haloColor[1] * halo + p.sunColor[1] * disk;
      b += p.haloColor[2] * halo + p.sunColor[2] * disk;

      // Subtle night star glints in upper hemisphere
      if (mode === 'night' && dirY > 0.12) {
        const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
        const frac = h - Math.floor(h);
        if (frac > 0.994) {
          const star = (frac - 0.994) * 320;
          r += star * 0.9;
          g += star * 0.95;
          b += star * 1.1;
        }
      }

      const idx = (y * W + x) * 4;
      if (useFloat) {
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 1.0;
      } else {
        data[idx] = Math.min(255, Math.round(Math.pow(Math.min(1, r / 2.2), 1 / 2.2) * 255));
        data[idx + 1] = Math.min(255, Math.round(Math.pow(Math.min(1, g / 2.2), 1 / 2.2) * 255));
        data[idx + 2] = Math.min(255, Math.round(Math.pow(Math.min(1, b / 2.2), 1 / 2.2) * 255));
        data[idx + 3] = 255;
      }
    }
  }

  const eqTex = new THREE.DataTexture(
    data,
    W,
    H,
    THREE.RGBAFormat,
    useFloat ? THREE.FloatType : THREE.UnsignedByteType
  );
  eqTex.mapping = THREE.EquirectangularReflectionMapping;
  eqTex.magFilter = THREE.LinearFilter;
  eqTex.minFilter = THREE.LinearFilter;
  if (!useFloat && THREE.SRGBColorSpace) eqTex.colorSpace = THREE.SRGBColorSpace;
  eqTex.needsUpdate = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(eqTex);
  eqTex.dispose();
  pmrem.dispose();
  return { texture: envRT.texture, renderTarget: envRT };
}

// ---------------------------------------------------------------------------
// 2. MULTI-PASS HDR POST-PROCESSING COMPOSER (MSAA + SELECTIVE BLOOM + FXAA + ACES)
// ---------------------------------------------------------------------------

export function createCityPostComposer(THREE, renderer, scene, camera) {
  const isWebGL2 = Boolean(renderer.capabilities?.isWebGL2);
  const rtType = isWebGL2 && THREE.HalfFloatType ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const maxSamples = isWebGL2 ? Math.min(4, renderer.capabilities?.maxSamples || 4) : 0;

  let width = 1280;
  let height = 720;
  let dpr = 1;
  let enabled = true;

  const makeRT = (w, h, samples = 0) => new THREE.WebGLRenderTarget(
    Math.max(2, Math.floor(w)),
    Math.max(2, Math.floor(h)),
    {
      type: rtType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: samples > 0 || w === Math.floor(width * dpr),
      stencilBuffer: false,
      samples
    }
  );

  let sceneRT = makeRT(width, height, maxSamples);
  let brightRT = makeRT(width * 0.5, height * 0.5, 0);
  let blurRT1 = makeRT(width * 0.25, height * 0.25, 0);
  let blurRT2 = makeRT(width * 0.25, height * 0.25, 0);

  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // Pass A: Bright-pass luminance threshold extraction for selective bloom
  const brightUniforms = {
    tDiffuse: { value: null },
    uThreshold: { value: 1.05 }
  };
  const brightMat = new THREE.ShaderMaterial({
    uniforms: brightUniforms,
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uThreshold;
      varying vec2 vUv;
      vec3 safeHdr(vec3 c) {
        return vec3(
          (c.r >= 0.0 && c.r < 65000.0) ? c.r : 0.0,
          (c.g >= 0.0 && c.g < 65000.0) ? c.g : 0.0,
          (c.b >= 0.0 && c.b < 65000.0) ? c.b : 0.0
        );
      }
      void main() {
        vec3 c = min(safeHdr(texture2D(tDiffuse, vUv).rgb), vec3(12.0));
        float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float soft = smoothstep(uThreshold, uThreshold + 0.45, luma);
        gl_FragColor = vec4(c * soft, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false
  });
  const brightScene = new THREE.Scene();
  brightScene.add(new THREE.Mesh(quadGeo, brightMat));

  // Pass B: Separable 9-tap Gaussian Blur
  const blurUniforms = {
    tDiffuse: { value: null },
    uDir: { value: new THREE.Vector2(1 / 320, 0) }
  };
  const blurMat = new THREE.ShaderMaterial({
    uniforms: blurUniforms,
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform vec2 uDir;
      varying vec2 vUv;
      vec3 safeSample(vec2 uv) {
        vec3 c = texture2D(tDiffuse, uv).rgb;
        return vec3(
          (c.r >= 0.0 && c.r < 65000.0) ? c.r : 0.0,
          (c.g >= 0.0 && c.g < 65000.0) ? c.g : 0.0,
          (c.b >= 0.0 && c.b < 65000.0) ? c.b : 0.0
        );
      }
      void main() {
        vec3 sum = safeSample(vUv) * 0.227027;
        sum += safeSample(vUv + uDir * 1.384615) * 0.316216;
        sum += safeSample(vUv - uDir * 1.384615) * 0.316216;
        sum += safeSample(vUv + uDir * 3.230769) * 0.070270;
        sum += safeSample(vUv - uDir * 3.230769) * 0.070270;
        gl_FragColor = vec4(sum, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false
  });
  const blurScene = new THREE.Scene();
  blurScene.add(new THREE.Mesh(quadGeo, blurMat));

  // Pass C: Final Composite — Scene + Selective Bloom + Edge-Aware FXAA + ACES Filmic + Subtle Grading + Vignette + sRGB
  const compUniforms = {
    tScene: { value: null },
    tBloom: { value: null },
    uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    uUseFxaa: { value: maxSamples > 1 ? 0.0 : 1.0 },
    uBloomStrength: { value: 0.22 },
    uExposure: { value: 1.05 },
    uSaturation: { value: 1.08 },
    uContrast: { value: 1.04 },
    uVignette: { value: 0.18 }
  };
  const compMat = new THREE.ShaderMaterial({
    uniforms: compUniforms,
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: `
      uniform sampler2D tScene;
      uniform sampler2D tBloom;
      uniform vec2 uTexel;
      uniform float uUseFxaa;
      uniform float uBloomStrength;
      uniform float uExposure;
      uniform float uSaturation;
      uniform float uContrast;
      uniform float uVignette;
      varying vec2 vUv;

      float luma(vec3 c) {
        return dot(c, vec3(0.299, 0.587, 0.114));
      }

      vec3 acesFilm(vec3 x) {
        const float a = 2.51;
        const float b = 0.03;
        const float c = 2.43;
        const float d = 0.59;
        const float e = 0.14;
        return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
      }

      vec3 linearToSRGB(vec3 c) {
        vec3 clamped = max(c, vec3(0.0));
        vec3 low = clamped * 12.92;
        vec3 high = 1.055 * pow(clamped, vec3(1.0 / 2.4)) - 0.055;
        return mix(low, high, step(vec3(0.0031308), clamped));
      }

      vec3 safeHdr(vec3 c) {
        return vec3(
          (c.r >= 0.0 && c.r < 65000.0) ? c.r : 0.0,
          (c.g >= 0.0 && c.g < 65000.0) ? c.g : 0.0,
          (c.b >= 0.0 && c.b < 65000.0) ? c.b : 0.0
        );
      }

      void main() {
        vec3 sceneCol = safeHdr(texture2D(tScene, vUv).rgb);
        // Run FXAA only when MSAA is unavailable to avoid double anti-aliasing cost
        if (uUseFxaa > 0.5) {
          vec3 rgbNW = safeHdr(texture2D(tScene, vUv + vec2(-uTexel.x, -uTexel.y)).rgb);
          vec3 rgbNE = safeHdr(texture2D(tScene, vUv + vec2( uTexel.x, -uTexel.y)).rgb);
          vec3 rgbSW = safeHdr(texture2D(tScene, vUv + vec2(-uTexel.x,  uTexel.y)).rgb);
          vec3 rgbSE = safeHdr(texture2D(tScene, vUv + vec2( uTexel.x,  uTexel.y)).rgb);

          float lM = luma(sceneCol);
          float lNW = luma(rgbNW);
          float lNE = luma(rgbNE);
          float lSW = luma(rgbSW);
          float lSE = luma(rgbSE);
          float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
          float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));

          if (lMax - lMin > max(0.04, lMax * 0.12)) {
            vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), ((lNW + lSW) - (lNE + lSE)));
            float dirReduce = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
            float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
            dir = clamp(dir * rcpDirMin, vec2(-4.0), vec2(4.0)) * uTexel;
            vec3 rgbA = 0.5 * (safeHdr(texture2D(tScene, vUv + dir * (1.0/3.0 - 0.5)).rgb) + safeHdr(texture2D(tScene, vUv + dir * (2.0/3.0 - 0.5)).rgb));
            vec3 rgbB = rgbA * 0.5 + 0.25 * (safeHdr(texture2D(tScene, vUv + dir * -0.5).rgb) + safeHdr(texture2D(tScene, vUv + dir * 0.5).rgb));
            float lB = luma(rgbB);
            sceneCol = (lB < lMin || lB > lMax) ? rgbA : rgbB;
          }
        }

        vec3 bloom = safeHdr(texture2D(tBloom, vUv).rgb);
        vec3 hdr = (sceneCol + bloom * uBloomStrength) * uExposure;
        vec3 mapped = acesFilm(hdr);

        // Subtle photographic saturation & S-curve contrast grading
        float g = luma(mapped);
        mapped = mix(vec3(g), mapped, uSaturation);
        mapped = clamp((mapped - 0.5) * uContrast + 0.5, 0.0, 1.0);

        // Gentle lens vignette
        vec2 dist = vUv - 0.5;
        float vig = 1.0 - dot(dist, dist) * uVignette;
        mapped *= clamp(vig, 0.72, 1.0);

        // Exact piecewise linear -> sRGB output encoding
        gl_FragColor = vec4(linearToSRGB(mapped), 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false
  });
  const compScene = new THREE.Scene();
  compScene.add(new THREE.Mesh(quadGeo, compMat));

  function setSize(w, h, pixelRatio = 1) {
    width = Math.max(2, Math.floor(w));
    height = Math.max(2, Math.floor(h));
    dpr = Math.max(0.5, pixelRatio);
    const pw = Math.max(2, Math.floor(width * dpr));
    const ph = Math.max(2, Math.floor(height * dpr));
    sceneRT.setSize(pw, ph);
    brightRT.setSize(Math.max(2, Math.floor(pw * 0.5)), Math.max(2, Math.floor(ph * 0.5)));
    blurRT1.setSize(Math.max(2, Math.floor(pw * 0.25)), Math.max(2, Math.floor(ph * 0.25)));
    blurRT2.setSize(Math.max(2, Math.floor(pw * 0.25)), Math.max(2, Math.floor(ph * 0.25)));
    compUniforms.uTexel.value.set(1 / pw, 1 / ph);
  }

  function setLightingMode(mode) {
    if (mode === 'night') {
      brightUniforms.uThreshold.value = 0.78;
      compUniforms.uBloomStrength.value = 0.48;
      compUniforms.uExposure.value = 1.12;
      compUniforms.uSaturation.value = 1.12;
      compUniforms.uVignette.value = 0.26;
    } else if (mode === 'dusk') {
      brightUniforms.uThreshold.value = 0.90;
      compUniforms.uBloomStrength.value = 0.34;
      compUniforms.uExposure.value = 1.06;
      compUniforms.uSaturation.value = 1.10;
      compUniforms.uVignette.value = 0.22;
    } else {
      brightUniforms.uThreshold.value = 1.12;
      compUniforms.uBloomStrength.value = 0.18;
      compUniforms.uExposure.value = 1.04;
      compUniforms.uSaturation.value = 1.07;
      compUniforms.uVignette.value = 0.14;
    }
  }

  function render() {
    if (!enabled) {
      renderer.render(scene, camera);
      return;
    }
    const prevTM = renderer.toneMapping;
    const prevTarget = renderer.getRenderTarget();
    try {
      // Render linear HDR scene into MSAA render target without tone mapping (OutputPass applies ACES once)
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.setRenderTarget(sceneRT);
      renderer.render(scene, camera);

      // Extract bright emissives & speculars
      brightUniforms.tDiffuse.value = sceneRT.texture;
      renderer.setRenderTarget(brightRT);
      renderer.render(brightScene, quadCam);

      // Separable Gaussian Blur H -> V
      blurUniforms.tDiffuse.value = brightRT.texture;
      blurUniforms.uDir.value.set(1.6 / Math.max(2, blurRT1.width), 0);
      renderer.setRenderTarget(blurRT1);
      renderer.render(blurScene, quadCam);

      blurUniforms.tDiffuse.value = blurRT1.texture;
      blurUniforms.uDir.value.set(0, 1.6 / Math.max(2, blurRT2.height));
      renderer.setRenderTarget(blurRT2);
      renderer.render(blurScene, quadCam);

      // Final screen pass: Scene + Bloom + FXAA + ACES + sRGB
      compUniforms.tScene.value = sceneRT.texture;
      compUniforms.tBloom.value = blurRT2.texture;
      renderer.setRenderTarget(prevTarget);
      renderer.render(compScene, quadCam);
    } finally {
      renderer.toneMapping = prevTM;
      renderer.setRenderTarget(prevTarget);
    }
  }

  function dispose() {
    sceneRT.dispose();
    brightRT.dispose();
    blurRT1.dispose();
    blurRT2.dispose();
    quadGeo.dispose();
    brightMat.dispose();
    blurMat.dispose();
    compMat.dispose();
  }

  return {
    render,
    setSize,
    setLightingMode,
    setEnabled(v) { enabled = Boolean(v); },
    isEnabled: () => enabled,
    dispose
  };
}

// ---------------------------------------------------------------------------
// 3. ZERO-DEPENDENCY OFFLINE BINARY glTF 2.0 (.glb) LOADER & ASSET HOOK
// ---------------------------------------------------------------------------

const COMPONENT_TYPED_ARRAYS = {
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array
};
const ACCESSOR_ITEM_SIZES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

export const DEFAULT_GLB_DECODER_PATHS = Object.freeze({
  dracoPath: 'vendor/decoders/draco/',
  meshoptPath: 'vendor/decoders/meshopt/',
  ktx2Path: 'vendor/decoders/basis/'
});

export const COMPRESSED_GLB_EXTENSIONS = Object.freeze([
  'KHR_draco_mesh_compression',
  'EXT_meshopt_compression',
  'KHR_texture_basisu'
]);

const DECODER_PROBE_SPECS = Object.freeze({
  draco: Object.freeze({ pathKey: 'dracoPath', files: Object.freeze(['draco_decoder.js', 'draco_decoder.wasm']) }),
  meshopt: Object.freeze({ pathKey: 'meshoptPath', files: Object.freeze(['meshopt_decoder.js']) }),
  ktx2: Object.freeze({ pathKey: 'ktx2Path', files: Object.freeze(['basis_transcoder.js', 'basis_transcoder.wasm']) })
});

const glbTemplateCache = new Map();
const glbDecoderPaths = {
  dracoPath: null,
  meshoptPath: null,
  ktx2Path: null
};
const glbExtensionDecoders = {
  draco: null,
  meshopt: null,
  ktx2: null
};

function sanitizeLocalDecoderPath(p) {
  if (!p || typeof p !== 'string') return null;
  const trimmed = p.trim();
  if (
    !trimmed ||
    /^(?:https?:)?\/\//i.test(trimmed) ||
    /^(?:data|javascript|blob):/i.test(trimmed) ||
    /(?:^|[\\/])\.\.(?:[\\/]|$)/.test(trimmed)
  ) {
    return null;
  }
  return trimmed;
}

function toUint8ArrayView(data) {
  if (data instanceof Uint8Array) return data;
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  }
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  throw new Error('Decoder returned unsupported binary payload');
}

function parseGLBContainer(input) {
  const bytes = toUint8ArrayView(input);
  if (bytes.byteLength < 12) throw new Error('Invalid GLB header');
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('Invalid GLB header');
  const version = dv.getUint32(4, true);
  const declaredLength = dv.getUint32(8, true);

  let offset = 12;
  let gltf = null;
  let binChunk = null;
  while (offset + 8 <= bytes.byteLength) {
    const chunkLen = dv.getUint32(offset, true);
    const chunkType = dv.getUint32(offset + 4, true);
    if (offset + 8 + chunkLen > bytes.byteLength) break;
    const chunkData = new Uint8Array(bytes.buffer, bytes.byteOffset + offset + 8, chunkLen);
    if (chunkType === 0x4e4f534a) {
      const jsonText = new TextDecoder('utf-8').decode(chunkData).replace(/\0+$/, '');
      gltf = JSON.parse(jsonText);
    } else if (chunkType === 0x004e4942) {
      binChunk = chunkData;
    }
    offset += 8 + chunkLen;
  }
  if (!gltf) throw new Error('Missing JSON chunk in GLB');
  return { version, byteLength: declaredLength || bytes.byteLength, gltf, binChunk };
}

/**
 * Inspects a binary glTF 2.0 (.glb) container header & JSON chunk without instantiating GPU objects.
 */
export function inspectGLBExtensions(arrayBuffer) {
  const { version, byteLength, gltf } = parseGLBContainer(arrayBuffer);
  const extensionsUsed = Array.isArray(gltf.extensionsUsed) ? [...gltf.extensionsUsed] : [];
  const extensionsRequired = Array.isArray(gltf.extensionsRequired) ? [...gltf.extensionsRequired] : [];
  const compressedUsed = extensionsUsed.filter((ext) => COMPRESSED_GLB_EXTENSIONS.includes(ext));
  const compressedRequired = extensionsRequired.filter((ext) => COMPRESSED_GLB_EXTENSIONS.includes(ext));
  const meshCount = Array.isArray(gltf.meshes) ? gltf.meshes.length : 0;
  const materialCount = Array.isArray(gltf.materials) ? gltf.materials.length : 0;
  const imageCount = Array.isArray(gltf.images) ? gltf.images.length : 0;
  return {
    version,
    byteLength,
    extensionsUsed,
    extensionsRequired,
    compressedUsed,
    compressedRequired,
    hasEmbeddedImages: imageCount > 0,
    meshCount,
    materialCount,
    imageCount
  };
}

/**
 * Registers strictly same-origin / self-hosted decoder paths (Draco, Meshopt, KTX2)
 * for compressed glTF 2.0 assets without introducing any external CDN dependency.
 */
export function setGLBDecoderPaths({ dracoPath, meshoptPath, ktx2Path } = {}) {
  if (dracoPath !== undefined) glbDecoderPaths.dracoPath = sanitizeLocalDecoderPath(dracoPath);
  if (meshoptPath !== undefined) glbDecoderPaths.meshoptPath = sanitizeLocalDecoderPath(meshoptPath);
  if (ktx2Path !== undefined) glbDecoderPaths.ktx2Path = sanitizeLocalDecoderPath(ktx2Path);
  return { ...glbDecoderPaths };
}

export function enableDefaultLocalGLBDecoders() {
  return setGLBDecoderPaths(DEFAULT_GLB_DECODER_PATHS);
}

export function getGLBDecoderPaths() {
  return { ...glbDecoderPaths };
}

/**
 * Registers local JS/WASM decoder adapters consumed directly by the offline GLB parser:
 * - draco:   { decodePrimitive({ bytes, bufferView, primitive, extension, gltf, THREE }), dispose? }
 * - meshopt: { decodeBufferView({ bytes, bufferView, extension, gltf }), dispose? }
 * - ktx2:    { decodeTexture({ bytes, imageDef, textureDef, extension, gltf, THREE }), dispose? }
 */
export function registerGLBExtensionDecoders({ draco, meshopt, ktx2 } = {}) {
  if (draco !== undefined) glbExtensionDecoders.draco = draco || null;
  if (meshopt !== undefined) glbExtensionDecoders.meshopt = meshopt || null;
  if (ktx2 !== undefined) glbExtensionDecoders.ktx2 = ktx2 || null;
  return { ...glbExtensionDecoders };
}

export function getGLBExtensionDecoders() {
  return { ...glbExtensionDecoders };
}

let meshoptScriptPromise = null;
let meshoptScriptUrl = null;

function createMeshoptDecoderAdapter(decoder) {
  return {
    async decodeBufferView({ bytes, extension }) {
      if (decoder.ready) await decoder.ready;
      const target = new Uint8Array(extension.count * extension.byteStride);
      decoder.decodeGltfBuffer(target, extension.count, extension.byteStride, bytes, extension.mode, extension.filter || 'NONE');
      return target;
    }
  };
}

export async function ensureLocalMeshoptDecoder() {
  if (typeof glbExtensionDecoders.meshopt?.decodeBufferView === 'function') return true;
  if (typeof globalThis.MeshoptDecoder?.decodeGltfBuffer === 'function') {
    registerGLBExtensionDecoders({ meshopt: createMeshoptDecoderAdapter(globalThis.MeshoptDecoder) });
    return true;
  }
  if (typeof document === 'undefined') return false;
  const basePath = sanitizeLocalDecoderPath(glbDecoderPaths.meshoptPath);
  if (!basePath) return false;
  const prefix = basePath.endsWith('/') ? basePath : `${basePath}/`;
  const src = `${prefix}meshopt_decoder.js`;
  if (!meshoptScriptPromise || meshoptScriptUrl !== src) {
    meshoptScriptUrl = src;
    meshoptScriptPromise = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      if (script.dataset) script.dataset.cityMeshoptDecoder = '1';
      script.addEventListener('load', () => {
        const dec = globalThis.MeshoptDecoder;
        if (typeof dec?.decodeGltfBuffer === 'function') {
          registerGLBExtensionDecoders({ meshopt: createMeshoptDecoderAdapter(dec) });
          resolve(true);
        } else {
          if (meshoptScriptUrl === src) { meshoptScriptPromise = null; meshoptScriptUrl = null; }
          script.remove?.();
          resolve(false);
        }
      });
      script.addEventListener('error', () => {
        if (meshoptScriptUrl === src) { meshoptScriptPromise = null; meshoptScriptUrl = null; }
        script.remove?.();
        resolve(false);
      });
      (document.head || document.documentElement).appendChild(script);
    });
  }
  const loaded = await meshoptScriptPromise;
  if (loaded && typeof glbExtensionDecoders.meshopt?.decodeBufferView !== 'function' && typeof globalThis.MeshoptDecoder?.decodeGltfBuffer === 'function') {
    registerGLBExtensionDecoders({ meshopt: createMeshoptDecoderAdapter(globalThis.MeshoptDecoder) });
  }
  return Boolean(typeof glbExtensionDecoders.meshopt?.decodeBufferView === 'function');
}

export function clearGLBExtensionDecoders({ dispose = false } = {}) {
  for (const key of ['draco', 'meshopt', 'ktx2']) {
    if (dispose) glbExtensionDecoders[key]?.dispose?.();
    glbExtensionDecoders[key] = null;
  }
  meshoptScriptPromise = null;
  meshoptScriptUrl = null;
}

/**
 * Probes configured same-origin decoder folders via HTTP HEAD without downloading external code.
 */
export async function probeLocalGLBDecoders({ baseUrl, fetchImpl = globalThis.fetch, paths = glbDecoderPaths } = {}) {
  const decoders = {};
  for (const [name, spec] of Object.entries(DECODER_PROBE_SPECS)) {
    const safePath = sanitizeLocalDecoderPath(paths?.[spec.pathKey]);
    const files = {};
    if (!safePath || typeof fetchImpl !== 'function') {
      for (const f of spec.files) files[f] = false;
      decoders[name] = { path: safePath, configured: Boolean(safePath), ready: false, files };
      continue;
    }
    const prefix = safePath.endsWith('/') ? safePath : `${safePath}/`;
    let allOk = true;
    await Promise.all(spec.files.map(async (f) => {
      const rel = `${prefix}${f}`;
      const target = baseUrl ? new URL(rel, baseUrl).href : rel;
      try {
        const resp = await fetchImpl(target, { method: 'HEAD' });
        const ok = Boolean(resp && resp.ok);
        files[f] = ok;
        if (!ok) allOk = false;
      } catch {
        files[f] = false;
        allOk = false;
      }
    }));
    decoders[name] = { path: prefix, configured: true, ready: allOk, files };
  }
  return {
    ready: Boolean(decoders.draco.ready && decoders.meshopt.ready && decoders.ktx2.ready),
    decoders
  };
}

export function clearCityGLBCache({ dispose = false, disposeDecoders = false } = {}) {
  if (dispose) {
    for (const promise of glbTemplateCache.values()) {
      promise.then((root) => {
        root?.traverse?.((obj) => {
          if (!obj.isMesh) return;
          obj.geometry?.dispose?.();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            mat?.map?.dispose?.();
            mat?.normalMap?.dispose?.();
            mat?.roughnessMap?.dispose?.();
            mat?.metalnessMap?.dispose?.();
            mat?.aoMap?.dispose?.();
            mat?.emissiveMap?.dispose?.();
            mat?.dispose?.();
          }
        });
      }).catch(() => {});
    }
  }
  glbTemplateCache.clear();
  glbRawBufferCache.clear();
  if (disposeDecoders) clearGLBExtensionDecoders({ dispose: true });
}

const MAX_GLB_BUFFER_CACHE = 24;
const glbRawBufferCache = new Map();

async function fetchCityGLBBuffer(url, onProgress = null) {
  const cached = glbRawBufferCache.get(url);
  if (cached) {
    glbRawBufferCache.delete(url);
    glbRawBufferCache.set(url, cached);
    const buf = await cached;
    onProgress?.({ phase: 'download', loaded: buf.byteLength, total: buf.byteLength, percent: 100 });
    return buf;
  }
  const promise = (async () => {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`GLB HTTP ${resp.status}: ${url}`);
    return readResponseBuffer(resp, onProgress);
  })();
  glbRawBufferCache.set(url, promise);
  while (glbRawBufferCache.size > MAX_GLB_BUFFER_CACHE) {
    const oldestKey = glbRawBufferCache.keys().next().value;
    glbRawBufferCache.delete(oldestKey);
  }
  try {
    return await promise;
  } catch (err) {
    if (glbRawBufferCache.get(url) === promise) glbRawBufferCache.delete(url);
    throw err;
  }
}

const glbProgressListeners = new Map();

export async function loadCityGLB(THREE, url, { fallbackUrl = null, onProgress = null, cache = true } = {}) {
  const hasCb = typeof onProgress === 'function';
  if (!cache) {
    try {
      return await parseCityGLB(THREE, url, hasCb ? onProgress : null);
    } catch (error) {
      if (fallbackUrl && fallbackUrl !== url) {
        return loadCityGLB(THREE, fallbackUrl, { onProgress, cache });
      }
      throw error;
    }
  }
  let listeners = glbProgressListeners.get(url);
  let templatePromise = glbTemplateCache.get(url);
  if (!templatePromise) {
    listeners = new Set();
    glbProgressListeners.set(url, listeners);
    if (hasCb) listeners.add(onProgress);
    const emit = (info) => {
      for (const fn of listeners) {
        try { fn(info); } catch (_) {}
      }
    };
    emit.hasListeners = () => listeners.size > 0;
    templatePromise = parseCityGLB(THREE, url, emit);
    glbTemplateCache.set(url, templatePromise);
    templatePromise.then(
      () => glbProgressListeners.delete(url),
      () => {
        glbProgressListeners.delete(url);
        glbTemplateCache.delete(url);
      }
    );
  } else if (hasCb) {
    if (listeners) listeners.add(onProgress);
    else onProgress({ phase: 'parse', loaded: 0, total: 0, percent: 100 });
  }
  try {
    const template = await templatePromise;
    return template.clone(true);
  } catch (err) {
    if (fallbackUrl && fallbackUrl !== url) {
      return loadCityGLB(THREE, fallbackUrl, { onProgress });
    }
    throw err;
  } finally {
    if (hasCb && listeners) listeners.delete(onProgress);
  }
}

async function readResponseBuffer(resp, onProgress) {
  const totalHeader = Number(resp.headers?.get?.('content-length') || 0);
  const total = Number.isFinite(totalHeader) && totalHeader > 0 ? totalHeader : 0;
  if (typeof onProgress !== 'function' || !resp.body || typeof resp.body.getReader !== 'function') {
    const buffer = await resp.arrayBuffer();
    onProgress?.({ phase: 'download', loaded: buffer.byteLength, total: total || buffer.byteLength, percent: 100 });
    return buffer;
  }
  const reader = resp.body.getReader();
  const chunks = [];
  let loaded = 0;
  let lastEmit = -Infinity;
  let emittedComplete = false;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const isComplete = Boolean(total && loaded >= total);
    if (now - lastEmit >= 60 || (isComplete && !emittedComplete)) {
      lastEmit = now;
      const percent = total ? Math.min(100, Math.round((loaded / total) * 100)) : null;
      if (isComplete) emittedComplete = true;
      onProgress({ phase: 'download', loaded, total, percent });
    }
  }
  const out = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  if (!emittedComplete) {
    onProgress({ phase: 'download', loaded, total: total || loaded, percent: 100 });
  }
  return out.buffer;
}

function getMissingCompressedExtensions(requiredExts) {
  return requiredExts.filter((ext) => {
    if (ext === 'KHR_draco_mesh_compression') {
      return typeof glbExtensionDecoders.draco?.decodePrimitive !== 'function';
    }
    if (ext === 'EXT_meshopt_compression') {
      return typeof glbExtensionDecoders.meshopt?.decodeBufferView !== 'function';
    }
    if (ext === 'KHR_texture_basisu') {
      return typeof glbExtensionDecoders.ktx2?.decodeTexture !== 'function';
    }
    return false;
  });
}

async function parseCityGLB(THREE, url, onProgress = null) {
  const buffer = await fetchCityGLBBuffer(url, onProgress);
  if (typeof onProgress === 'function') {
    onProgress({ phase: 'parse', loaded: buffer.byteLength, total: buffer.byteLength, percent: 100 });
    if (typeof onProgress.hasListeners !== 'function' || onProgress.hasListeners()) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  const { gltf, binChunk } = parseGLBContainer(buffer);

  const declaredExtensions = [
    ...(Array.isArray(gltf.extensionsUsed) ? gltf.extensionsUsed : []),
    ...(Array.isArray(gltf.extensionsRequired) ? gltf.extensionsRequired : [])
  ];
  if (declaredExtensions.includes('EXT_meshopt_compression')) {
    await ensureLocalMeshoptDecoder();
  }
  const requiredCompressed = (Array.isArray(gltf.extensionsRequired) ? gltf.extensionsRequired : [])
    .filter((ext) => COMPRESSED_GLB_EXTENSIONS.includes(ext));
  const unsupported = getMissingCompressedExtensions(requiredCompressed);
  if (unsupported.length > 0) {
    throw new Error(
      `Compressed GLB extension(s) require local WASM decoder (${unsupported.join(', ')}); configured paths: ${JSON.stringify(glbDecoderPaths)}`
    );
  }

  const decodedBufferViews = new Map();
  const getBufferViewBytes = async (bvIdx) => {
    if (decodedBufferViews.has(bvIdx)) return decodedBufferViews.get(bvIdx);
    const bv = gltf.bufferViews?.[bvIdx];
    if (!bv || !binChunk) throw new Error(`Unsupported GLB bufferView ${bvIdx}`);
    const meshoptExt = bv.extensions?.EXT_meshopt_compression;
    let out;
    if (meshoptExt) {
      if (typeof glbExtensionDecoders.meshopt?.decodeBufferView === 'function') {
        const srcOffset = binChunk.byteOffset + (meshoptExt.byteOffset || 0);
        const srcBytes = new Uint8Array(binChunk.buffer, srcOffset, meshoptExt.byteLength);
        const decoded = await glbExtensionDecoders.meshopt.decodeBufferView({
          bytes: srcBytes,
          bufferView: bv,
          extension: meshoptExt,
          gltf
        });
        out = toUint8ArrayView(decoded);
      } else if (meshoptExt.fallback && bv.byteLength != null) {
        out = new Uint8Array(binChunk.buffer, binChunk.byteOffset + (bv.byteOffset || 0), bv.byteLength);
      } else {
        throw new Error(
          `Compressed GLB extension(s) require local WASM decoder (EXT_meshopt_compression); configured paths: ${JSON.stringify(glbDecoderPaths)}`
        );
      }
    } else {
      out = new Uint8Array(binChunk.buffer, binChunk.byteOffset + (bv.byteOffset || 0), bv.byteLength);
    }
    decodedBufferViews.set(bvIdx, out);
    return out;
  };

  const getAccessorData = async (accIdx) => {
    const acc = gltf.accessors[accIdx];
    const bv = gltf.bufferViews[acc.bufferView];
    const Ctor = COMPONENT_TYPED_ARRAYS[acc.componentType];
    if (!Ctor || !bv) throw new Error(`Unsupported GLB accessor ${accIdx}`);
    const bvBytes = await getBufferViewBytes(acc.bufferView);
    const itemSize = ACCESSOR_ITEM_SIZES[acc.type] || 1;
    const elemBytes = Ctor.BYTES_PER_ELEMENT;
    const byteOffset = bvBytes.byteOffset + (acc.byteOffset || 0);
    const totalElems = acc.count * itemSize;
    const packedBytes = itemSize * elemBytes;
    const stride = bv.byteStride || 0;
    let array;
    if (stride && stride !== packedBytes) {
      const dst = new Uint8Array(totalElems * elemBytes);
      const src = new Uint8Array(bvBytes.buffer);
      for (let i = 0; i < acc.count; i++) {
        const s = byteOffset + i * stride;
        dst.set(src.subarray(s, s + packedBytes), i * packedBytes);
      }
      array = new Ctor(dst.buffer);
    } else if (byteOffset % elemBytes !== 0) {
      const copy = new Uint8Array(totalElems * elemBytes);
      copy.set(new Uint8Array(bvBytes.buffer, byteOffset, copy.byteLength));
      array = new Ctor(copy.buffer);
    } else {
      array = new Ctor(bvBytes.buffer, byteOffset, totalElems);
    }
    return {
      array,
      itemSize,
      normalized: Boolean(acc.normalized)
    };
  };

  // Determine which image indices require sRGB (baseColor / emissive) vs linear (normal / metallicRoughness / occlusion)
  const srgbTexIndices = new Set();
  const linearTexIndices = new Set();
  for (const m of (gltf.materials || [])) {
    if (m.pbrMetallicRoughness?.baseColorTexture?.index != null) srgbTexIndices.add(m.pbrMetallicRoughness.baseColorTexture.index);
    if (m.emissiveTexture?.index != null) srgbTexIndices.add(m.emissiveTexture.index);
    if (m.normalTexture?.index != null) linearTexIndices.add(m.normalTexture.index);
    if (m.pbrMetallicRoughness?.metallicRoughnessTexture?.index != null) linearTexIndices.add(m.pbrMetallicRoughness.metallicRoughnessTexture.index);
    if (m.occlusionTexture?.index != null) linearTexIndices.add(m.occlusionTexture.index);
  }
  const linearOnlyImageSources = new Set();
  if (Array.isArray(gltf.textures)) {
    gltf.textures.forEach((texDef, texIdx) => {
      const src = texDef.extensions?.EXT_texture_webp?.source ?? texDef.source;
      if (src != null && linearTexIndices.has(texIdx) && !srgbTexIndices.has(texIdx)) {
        linearOnlyImageSources.add(src);
      }
    });
  }

  // Decode embedded PNG/JPEG/WebP textures if present (skip raw image/ktx2, handled via KHR_texture_basisu below)
  const imageTextures = [];
  const imageLoadPromises = [];
  if (Array.isArray(gltf.images)) {
    for (let imgIdx = 0; imgIdx < gltf.images.length; imgIdx++) {
      const imgDef = gltf.images[imgIdx];
      if (imgDef.bufferView == null || imgDef.mimeType === 'image/ktx2') {
        imageTextures.push(null);
        continue;
      }
      const bytes = await getBufferViewBytes(imgDef.bufferView);
      const blob = new Blob([bytes], { type: imgDef.mimeType || 'image/png' });
      const blobUrl = URL.createObjectURL(blob);
      const img = new Image();
      const tex = new THREE.Texture(img);
      tex.flipY = false;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      if (linearOnlyImageSources.has(imgIdx)) {
        if (THREE.NoColorSpace !== undefined) tex.colorSpace = THREE.NoColorSpace;
      } else if (THREE.SRGBColorSpace) {
        tex.colorSpace = THREE.SRGBColorSpace;
      }
      const loadDone = new Promise((resolve) => {
        img.onload = () => {
          const finish = () => {
            tex.needsUpdate = true;
            URL.revokeObjectURL(blobUrl);
            resolve();
          };
          if (typeof img.decode === 'function') {
            img.decode().then(finish, finish);
          } else {
            finish();
          }
        };
        img.onerror = () => {
          URL.revokeObjectURL(blobUrl);
          resolve();
        };
      });
      img.src = blobUrl;
      imageLoadPromises.push(loadDone);
      imageTextures.push(tex);
    }
  }
  // Image decoding runs concurrently with mesh decoding.

  const resolvedTextures = [];
  if (Array.isArray(gltf.textures)) {
    for (const texDef of gltf.textures) {
      const basisuExt = texDef.extensions?.KHR_texture_basisu;
      if (basisuExt && basisuExt.source != null && typeof glbExtensionDecoders.ktx2?.decodeTexture === 'function') {
        const imgDef = gltf.images?.[basisuExt.source];
        const bytes = imgDef?.bufferView != null ? await getBufferViewBytes(imgDef.bufferView) : null;
        if (bytes) {
          const decodedTex = await glbExtensionDecoders.ktx2.decodeTexture({
            bytes,
            imageDef: imgDef,
            textureDef: texDef,
            extension: basisuExt,
            gltf,
            THREE
          });
          resolvedTextures.push(decodedTex || null);
          continue;
        }
      }
      const source = texDef.extensions?.EXT_texture_webp?.source ?? texDef.source;
      resolvedTextures.push(source != null ? (imageTextures[source] || null) : null);
    }
  }

  const applyTexSlot = (texInfo, isLinear = false) => {
    const idx = texInfo?.index;
    if (idx == null) return null;
    let tex = resolvedTextures[idx] || null;
    if (!tex) return null;
    const transform = texInfo?.extensions?.KHR_texture_transform;
    const needsColorSpaceOverride = isLinear && THREE.NoColorSpace !== undefined && tex.colorSpace !== THREE.NoColorSpace;
    if (transform || needsColorSpaceOverride) {
      tex = typeof tex.clone === 'function' ? tex.clone() : tex;
      if (needsColorSpaceOverride) tex.colorSpace = THREE.NoColorSpace;
      if (transform) {
        tex.offset?.fromArray?.(transform.offset || [0, 0]);
        tex.repeat?.fromArray?.(transform.scale || [1, 1]);
        tex.rotation = transform.rotation || 0;
      }
      tex.needsUpdate = true;
    }
    return tex;
  };

  const materials = (gltf.materials || []).map((m) => {
    const pbr = m.pbrMetallicRoughness || {};
    const bc = pbr.baseColorFactor || [1, 1, 1, 1];
    const em = m.emissiveFactor || [0, 0, 0];
    const params = {
      color: new THREE.Color(bc[0], bc[1], bc[2]),
      map: applyTexSlot(pbr.baseColorTexture, false),
      transparent: m.alphaMode === 'BLEND' || bc[3] < 0.99,
      alphaTest: m.alphaMode === 'MASK' ? (m.alphaCutoff ?? 0.5) : 0,
      opacity: bc[3],
      side: m.doubleSided ? THREE.DoubleSide : THREE.FrontSide
    };
    let mat;
    if (m.extensions?.KHR_materials_unlit && THREE.MeshBasicMaterial) {
      mat = new THREE.MeshBasicMaterial(params);
    } else {
      const mrTex = applyTexSlot(pbr.metallicRoughnessTexture, true);
      const normTex = applyTexSlot(m.normalTexture, true);
      const aoTex = applyTexSlot(m.occlusionTexture, true);
      const emTex = applyTexSlot(m.emissiveTexture, false);
      const pbrParams = {
        ...params,
        roughness: pbr.roughnessFactor ?? (mrTex ? 1.0 : 0.65),
        metalness: pbr.metallicFactor ?? (mrTex ? 1.0 : 0.15),
        emissive: new THREE.Color(em[0], em[1], em[2]),
        emissiveIntensity: m.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1
      };
      if (mrTex) {
        pbrParams.roughnessMap = mrTex;
        pbrParams.metalnessMap = mrTex;
      }
      if (normTex) {
        pbrParams.normalMap = normTex;
        const ns = m.normalTexture?.scale ?? 1;
        if (THREE.Vector2) pbrParams.normalScale = new THREE.Vector2(ns, ns);
      }
      if (aoTex) {
        pbrParams.aoMap = aoTex;
        pbrParams.aoMapIntensity = m.occlusionTexture?.strength ?? 1;
      }
      if (emTex) {
        pbrParams.emissiveMap = emTex;
        if (em[0] === 0 && em[1] === 0 && em[2] === 0) {
          pbrParams.emissive = new THREE.Color(1, 1, 1);
        }
      }
      const clearcoat = m.extensions?.KHR_materials_clearcoat;
      mat = clearcoat && THREE.MeshPhysicalMaterial
        ? new THREE.MeshPhysicalMaterial({
          ...pbrParams,
          clearcoat: clearcoat.clearcoatFactor ?? 0,
          clearcoatRoughness: clearcoat.clearcoatRoughnessFactor ?? 0
        })
        : new THREE.MeshStandardMaterial(pbrParams);
    }
    mat.name = m.name || '';
    return mat;
  });
  const defaultMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const vertexColorMatCache = new Map();

  const buildPrimitiveGeometry = async (prim) => {
    const dracoExt = prim.extensions?.KHR_draco_mesh_compression;
    if (dracoExt) {
      if (typeof glbExtensionDecoders.draco?.decodePrimitive === 'function') {
        const bv = gltf.bufferViews?.[dracoExt.bufferView];
        const bytes = await getBufferViewBytes(dracoExt.bufferView);
        const decoded = await glbExtensionDecoders.draco.decodePrimitive({
          bytes,
          bufferView: bv,
          primitive: prim,
          extension: dracoExt,
          gltf,
          THREE
        });
        if (decoded && decoded.attributes) return decoded;
        const geo = new THREE.BufferGeometry();
        if (decoded?.positions) geo.setAttribute('position', new THREE.BufferAttribute(decoded.positions, 3));
        if (decoded?.normals) geo.setAttribute('normal', new THREE.BufferAttribute(decoded.normals, 3));
        if (decoded?.uvs) geo.setAttribute('uv', new THREE.BufferAttribute(decoded.uvs, 2));
        if (decoded?.indices) geo.setIndex(new THREE.BufferAttribute(decoded.indices, 1));
        if (!geo.attributes?.normal && typeof geo.computeVertexNormals === 'function') geo.computeVertexNormals();
        return geo;
      }
      if (!prim.attributes || prim.attributes.POSITION == null) {
        throw new Error(
          `Compressed GLB extension(s) require local WASM decoder (KHR_draco_mesh_compression); configured paths: ${JSON.stringify(glbDecoderPaths)}`
        );
      }
    }
    const geo = new THREE.BufferGeometry();
    if (prim.attributes.POSITION != null) {
      const d = await getAccessorData(prim.attributes.POSITION);
      geo.setAttribute('position', new THREE.BufferAttribute(d.array, d.itemSize, d.normalized));
    }
    if (prim.attributes.NORMAL != null) {
      const d = await getAccessorData(prim.attributes.NORMAL);
      geo.setAttribute('normal', new THREE.BufferAttribute(d.array, d.itemSize, d.normalized));
    }
    if (prim.attributes.TEXCOORD_0 != null) {
      const d = await getAccessorData(prim.attributes.TEXCOORD_0);
      geo.setAttribute('uv', new THREE.BufferAttribute(d.array, d.itemSize, d.normalized));
    }
    if (prim.attributes.TEXCOORD_1 != null) {
      const d = await getAccessorData(prim.attributes.TEXCOORD_1);
      geo.setAttribute('uv1', new THREE.BufferAttribute(d.array, d.itemSize, d.normalized));
    } else if (geo.attributes?.uv && !geo.attributes?.uv1) {
      geo.setAttribute('uv1', geo.attributes.uv);
    }
    if (prim.attributes.COLOR_0 != null) {
      const d = await getAccessorData(prim.attributes.COLOR_0);
      geo.setAttribute('color', new THREE.BufferAttribute(d.array, d.itemSize, d.normalized));
    }
    if (prim.indices != null) {
      const d = await getAccessorData(prim.indices);
      geo.setIndex(new THREE.BufferAttribute(d.array, 1));
    }
    if (!geo.attributes.normal) geo.computeVertexNormals();
    return geo;
  };

  let lastParseYield = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const maybeYieldParse = async () => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastParseYield >= 16) {
      await new Promise((r) => setTimeout(r, 0));
      lastParseYield = typeof performance !== 'undefined' ? performance.now() : Date.now();
    }
  };

  const buildNode = async (nodeIdx) => {
    const def = gltf.nodes[nodeIdx];
    const obj = new THREE.Group();
    obj.name = def.name || `node_${nodeIdx}`;
    if (typeof def.extras?.campusId === 'string') obj.userData.campusId = def.extras.campusId;
    if (def.matrix) {
      const m4 = new THREE.Matrix4().fromArray(def.matrix);
      m4.decompose(obj.position, obj.quaternion, obj.scale);
    } else {
      if (def.translation) obj.position.fromArray(def.translation);
      if (def.rotation) obj.quaternion.fromArray(def.rotation);
      if (def.scale) obj.scale.fromArray(def.scale);
    }
    if (def.mesh != null) {
      const meshDef = gltf.meshes[def.mesh];
      for (const prim of meshDef.primitives) {
        const geo = await buildPrimitiveGeometry(prim);
        let mat = prim.material != null ? (materials[prim.material] || defaultMat) : defaultMat;
        if (geo.attributes?.color && !mat.vertexColors) {
          let vcMat = vertexColorMatCache.get(mat);
          if (!vcMat) {
            vcMat = typeof mat.clone === 'function' ? mat.clone() : new THREE.MeshStandardMaterial({ color: 0xffffff });
            vcMat.vertexColors = true;
            vcMat.name = mat.name || '';
            vertexColorMatCache.set(mat, vcMat);
          }
          mat = vcMat;
        }
        const m = new THREE.Mesh(geo, mat);
        m.castShadow = def.extras?.castShadow ?? true;
        m.receiveShadow = def.extras?.receiveShadow ?? true;
        if (def.extras?.depthWrite === false) mat.depthWrite = false;
        if (def.extras?.additive === true) mat.blending = THREE.AdditiveBlending;
        obj.add(m);
      }
      await maybeYieldParse();
    }
    if (Array.isArray(def.children)) {
      for (const childIdx of def.children) obj.add(await buildNode(childIdx));
    }
    return obj;
  };

  const root = new THREE.Group();
  root.userData.gltfExtras = gltf.asset?.extras ? { ...gltf.asset.extras } : {};
  const sceneDef = gltf.scenes?.[gltf.scene ?? 0];
  for (const nIdx of (sceneDef?.nodes || [])) {
    root.add(await buildNode(nIdx));
  }
  await Promise.all(imageLoadPromises);
  return root;
}

/**
 * Optional drop-in .glb model enhancer: if a custom .glb asset exists at `url`,
 * loads it and replaces procedural children cleanly; otherwise silently keeps procedural meshes.
 */
export async function attachOptionalGLB(
  THREE,
  targetGroup,
  url,
  { scale = 1, offset = [0, 0, 0], rotY = 0, hideProcedural = true, paintColor = null, preserveCheck = null, fallbackUrl = null } = {}
) {
  try {
    const model = await loadCityGLB(THREE, url, { fallbackUrl });
    if (paintColor != null) {
      model.traverse((o) => {
        if (o.isMesh && o.material && o.material.name === 'CarPaint') {
          o.material = o.material.clone();
          o.material.color.set(paintColor);
        }
      });
    }
    if (hideProcedural) {
      targetGroup.children.forEach((c) => {
        if (preserveCheck && preserveCheck(c)) return;
        c.visible = false;
      });
    }
    model.scale.setScalar(scale);
    model.position.set(offset[0], offset[1], offset[2]);
    model.rotation.y = rotY;
    model.userData.isCityGLB = true;
    targetGroup.add(model);
    return model;
  } catch {
    return null;
  }
}

/**
 * Normalizes a loaded GLB hierarchy inside a wrapper Group so its largest dimension
 * (or height when `fitBy = 'height'`) matches `targetSize`, centered on X/Z, with
 * its bounding-box bottom resting flush at y = 0 (or vertically centered if `anchor = 'center'`).
 */
export function normalizeGLBToBox(THREE, model, { targetSize = 1, fitBy = 'max', anchor = 'bottom', rotY = 0 } = {}) {
  const wrapper = new THREE.Group();
  wrapper.name = `normalized_${model.name || 'glb'}`;
  model.updateMatrixWorld?.(true);
  if (THREE.Box3 && THREE.Vector3) {
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const ref = fitBy === 'height'
      ? Math.max(1e-5, size.y)
      : Math.max(1e-5, size.x, size.y, size.z);
    const scale = targetSize / ref;
    model.scale.multiplyScalar(scale);
    model.position.x -= center.x * scale;
    model.position.z -= center.z * scale;
    model.position.y -= (anchor === 'center' ? center.y : box.min.y) * scale;
  }
  if (rotY) wrapper.rotation.y = rotY;
  wrapper.add(model);
  return wrapper;
}
