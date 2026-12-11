/**
 * Atmospheric Sky Dome, Realistic Coastal Ocean, and Procedural PMREM IBL
 * for the City WebGL Showcase.
 *
 * NOTE: `THREE` is passed explicitly as a parameter to each factory because
 * `window.THREE` is loaded globally from `vendor/three-lab-bundle.js`.
 */

const ENV_PRESETS = {
  day: {
    zenith: '#2b6cb0',
    midSky: '#7fb5e6',
    horizon: '#d9ecfa',
    ground: '#2d4a5e',
    sunColor: '#fff8e6',
    sunDir: [34, 42, 26],
    sunSize: 0.036,
    sunGlow: 1.15,
    mieStrength: 0.42,
    cloudColor: '#ffffff',
    cloudShadow: '#a7c6df',
    cloudOpacity: 0.34,
    nightFactor: 0.0,
    // Ocean
    deepColor: '#0a3a5c',
    shallowColor: '#136b8e',
    skyReflect: '#a8d3f2',
    fogColor: '#d9ecfa',
    specStrength: 1.75,
    fogNear: 95.0,
    fogFar: 300.0,
    // IBL boost
    iblSunBoost: 5.8,
    iblSkyBoost: 1.2,
  },
  dusk: {
    zenith: '#1e1b38',
    midSky: '#6b3e5e',
    horizon: '#f59e6b',
    ground: '#201824',
    sunColor: '#ff9248',
    sunDir: [-38, 13, -24],
    sunSize: 0.048,
    sunGlow: 1.65,
    mieStrength: 0.78,
    cloudColor: '#ffb784',
    cloudShadow: '#49314d',
    cloudOpacity: 0.42,
    nightFactor: 0.28,
    // Ocean
    deepColor: '#0e1d36',
    shallowColor: '#273a54',
    skyReflect: '#d98462',
    fogColor: '#e08b63',
    specStrength: 2.25,
    fogNear: 88.0,
    fogFar: 280.0,
    // IBL boost
    iblSunBoost: 6.4,
    iblSkyBoost: 1.08,
  },
  night: {
    zenith: '#050a18',
    midSky: '#0a162b',
    horizon: '#10203a',
    ground: '#040811',
    sunColor: '#dcebff',
    sunDir: [-26, 36, 22],
    sunSize: 0.028,
    sunGlow: 0.55,
    mieStrength: 0.22,
    cloudColor: '#2c4163',
    cloudShadow: '#0a1426',
    cloudOpacity: 0.24,
    nightFactor: 1.0,
    // Ocean
    deepColor: '#030b17',
    shallowColor: '#0a1e33',
    skyReflect: '#162c4a',
    fogColor: '#10203a',
    specStrength: 1.05,
    fogNear: 82.0,
    fogFar: 265.0,
    // IBL boost
    iblSunBoost: 2.6,
    iblSkyBoost: 0.65,
  },
};

function resolvePreset(mode) {
  return ENV_PRESETS[mode] || ENV_PRESETS.day;
}

function normalizedSunVec(THREE, coords) {
  return new THREE.Vector3(coords[0], coords[1], coords[2]).normalize();
}

// ---------------------------------------------------------------------------
// 1. Atmospheric Sky Dome
// ---------------------------------------------------------------------------

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform vec3 uZenithColor;
  uniform vec3 uMidSkyColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uGroundColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uSunSize;
  uniform float uSunGlow;
  uniform float uMieStrength;
  uniform vec3 uCloudColor;
  uniform vec3 uCloudShadow;
  uniform float uCloudOpacity;
  uniform float uNightFactor;
  uniform float uTime;

  varying vec3 vWorldDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float hash31(vec3 p) {
    p = fract(p * vec3(443.8975, 397.2973, 491.1871));
    p += dot(p, p.yxz + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * valueNoise(p);
      p = rot * p * 2.04 + vec2(11.7, 7.3);
      a *= 0.5;
    }
    return v;
  }

  float starField(vec3 dir, float time) {
    vec3 grid = dir * 135.0;
    vec3 cell = floor(grid);
    vec3 f = fract(grid) - 0.5;

    float rnd = hash31(cell);
    // Keep only a sparse percentage of cells as crisp stars
    float exists = step(0.986, rnd);
    if (exists < 0.5) return 0.0;

    vec3 jitter = vec3(
      hash31(cell + 13.1) - 0.5,
      hash31(cell + 29.7) - 0.5,
      hash31(cell + 53.3) - 0.5
    ) * 0.62;

    float d = length(f - jitter);
    float radius = mix(0.045, 0.11, fract(rnd * 91.3));
    float core = smoothstep(radius, 0.0, d);

    float twinkleSpeed = mix(1.4, 3.8, fract(rnd * 37.7));
    float phase = rnd * 62.8318;
    float twinkle = 0.65 + 0.35 * sin(time * twinkleSpeed + phase);

    return core * core * twinkle;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    vec3 sunDir = normalize(uSunDir);
    float h = dir.y;

    // 1. Rayleigh-inspired zenith-to-horizon vertical gradient
    float upper = clamp(h, 0.0, 1.0);
    float lowBand = pow(1.0 - upper, 3.2);
    float midBand = pow(1.0 - upper, 1.15);

    vec3 skyCol = mix(uZenithColor, uMidSkyColor, midBand);
    skyCol = mix(skyCol, uHorizonColor, lowBand);

    // Below horizon blends smoothly into ground/ocean bounce
    float below = smoothstep(0.02, -0.22, h);
    skyCol = mix(skyCol, uGroundColor, below);

    // 2. Mie forward scattering + sun/moon disk & soft corona halo
    float sunDot = max(dot(dir, sunDir), 0.0);
    float horizonBoost = 1.0 + 0.85 * pow(1.0 - upper, 3.0);
    float mieBroad = pow(sunDot, 5.0) * 0.45 * uMieStrength * horizonBoost;
    float mieTight = pow(sunDot, 42.0) * 0.75 * uSunGlow;
    float halo = pow(sunDot, 220.0) * 1.15 * uSunGlow;

    float angularDist = acos(clamp(dot(dir, sunDir), -1.0, 1.0));
    float disk = smoothstep(uSunSize * 1.18, uSunSize * 0.68, angularDist);

    // Fade celestial body below the horizon
    float aboveHorizon = smoothstep(-0.04, 0.05, h);
    vec3 sunContrib = uSunColor * (mieBroad + mieTight + halo + disk * 2.6) * aboveHorizon;
    skyCol += sunContrib;

    // 3. Procedural fBM high-altitude wispy clouds
    float cloudMask = 0.0;
    if (h > 0.015) {
      vec2 cloudUV = dir.xz / (h + 0.22);
      vec2 drift = vec2(uTime * 0.0085, uTime * 0.0032);
      float n1 = fbm(cloudUV * 0.62 + drift);
      float n2 = fbm(cloudUV * 1.35 - drift * 0.65 + vec2(n1 * 0.75));
      float wisps = smoothstep(0.50, 0.82, n1 * 0.62 + n2 * 0.46);

      // Softly fade clouds near the horizon to prevent perspective compression artifacts
      float horizonFade = smoothstep(0.015, 0.24, h);
      cloudMask = wisps * horizonFade * uCloudOpacity;

      // Subtle sun-facing silver lining on cloud edges
      float cloudLit = clamp(0.35 + 0.65 * pow(sunDot, 3.0) + 0.25 * n2, 0.0, 1.0);
      vec3 cloudCol = mix(uCloudShadow, uCloudColor, cloudLit);
      cloudCol += uSunColor * pow(sunDot, 10.0) * 0.35 * (1.0 - wisps * 0.5);

      skyCol = mix(skyCol, cloudCol, cloudMask);
    }

    // 4. Crisp twinkling starfield in the upper hemisphere when uNightFactor > 0.2
    if (uNightFactor > 0.2 && h > 0.04) {
      float nightVis = smoothstep(0.2, 0.85, uNightFactor);
      float elevMask = smoothstep(0.04, 0.28, h);
      float moonGlareMask = 1.0 - smoothstep(0.88, 0.995, sunDot);
      float s1 = starField(dir, uTime);
      float s2 = starField(normalize(dir + vec3(0.17, -0.11, 0.23)), uTime * 0.85 + 4.1) * 0.65;
      float stars = (s1 + s2) * nightVis * elevMask * moonGlareMask * (1.0 - cloudMask * 0.85);
      vec3 starTint = mix(vec3(0.82, 0.90, 1.0), vec3(1.0, 0.95, 0.86), hash31(floor(dir * 135.0)));
      skyCol += starTint * stars * 1.45;
    }

    gl_FragColor = vec4(skyCol, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createAtmosphericSkyDome(THREE) {
  const preset = resolvePreset('day');

  const uniforms = {
    uZenithColor: { value: new THREE.Color(preset.zenith) },
    uMidSkyColor: { value: new THREE.Color(preset.midSky) },
    uHorizonColor: { value: new THREE.Color(preset.horizon) },
    uGroundColor: { value: new THREE.Color(preset.ground) },
    uSunColor: { value: new THREE.Color(preset.sunColor) },
    uSunDir: { value: normalizedSunVec(THREE, preset.sunDir) },
    uSunSize: { value: preset.sunSize },
    uSunGlow: { value: preset.sunGlow },
    uMieStrength: { value: preset.mieStrength },
    uCloudColor: { value: new THREE.Color(preset.cloudColor) },
    uCloudShadow: { value: new THREE.Color(preset.cloudShadow) },
    uCloudOpacity: { value: preset.cloudOpacity },
    uNightFactor: { value: preset.nightFactor },
    uTime: { value: 0.0 },
  };

  const geometry = new THREE.SphereGeometry(340, 40, 28);
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'atmospheric-sky-dome';
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;

  const tmpColorA = new THREE.Color();
  const tmpColorB = new THREE.Color();
  const tmpVecA = new THREE.Vector3();
  const tmpVecB = new THREE.Vector3();

  function setMode(mode) {
    const p = resolvePreset(mode);
    uniforms.uZenithColor.value.set(p.zenith);
    uniforms.uMidSkyColor.value.set(p.midSky);
    uniforms.uHorizonColor.value.set(p.horizon);
    uniforms.uGroundColor.value.set(p.ground);
    uniforms.uSunColor.value.set(p.sunColor);
    uniforms.uSunDir.value.set(p.sunDir[0], p.sunDir[1], p.sunDir[2]).normalize();
    uniforms.uSunSize.value = p.sunSize;
    uniforms.uSunGlow.value = p.sunGlow;
    uniforms.uMieStrength.value = p.mieStrength;
    uniforms.uCloudColor.value.set(p.cloudColor);
    uniforms.uCloudShadow.value.set(p.cloudShadow);
    uniforms.uCloudOpacity.value = p.cloudOpacity;
    uniforms.uNightFactor.value = p.nightFactor;
  }

  function lerpModes(fromMode, toMode, alpha) {
    const a = resolvePreset(fromMode);
    const b = resolvePreset(toMode);
    const t = Math.max(0, Math.min(1, alpha));
    const lerpCol = (u, ca, cb) => {
      tmpColorA.set(ca);
      tmpColorB.set(cb);
      u.value.copy(tmpColorA).lerp(tmpColorB, t);
    };
    lerpCol(uniforms.uZenithColor, a.zenith, b.zenith);
    lerpCol(uniforms.uMidSkyColor, a.midSky, b.midSky);
    lerpCol(uniforms.uHorizonColor, a.horizon, b.horizon);
    lerpCol(uniforms.uGroundColor, a.ground, b.ground);
    lerpCol(uniforms.uSunColor, a.sunColor, b.sunColor);
    lerpCol(uniforms.uCloudColor, a.cloudColor, b.cloudColor);
    lerpCol(uniforms.uCloudShadow, a.cloudShadow, b.cloudShadow);
    tmpVecA.set(a.sunDir[0], a.sunDir[1], a.sunDir[2]).normalize();
    tmpVecB.set(b.sunDir[0], b.sunDir[1], b.sunDir[2]).normalize();
    uniforms.uSunDir.value.copy(tmpVecA).lerp(tmpVecB, t).normalize();
    uniforms.uSunSize.value = a.sunSize + (b.sunSize - a.sunSize) * t;
    uniforms.uSunGlow.value = a.sunGlow + (b.sunGlow - a.sunGlow) * t;
    uniforms.uMieStrength.value = a.mieStrength + (b.mieStrength - a.mieStrength) * t;
    uniforms.uCloudOpacity.value = a.cloudOpacity + (b.cloudOpacity - a.cloudOpacity) * t;
    uniforms.uNightFactor.value = a.nightFactor + (b.nightFactor - a.nightFactor) * t;
  }

  function update(time) {
    uniforms.uTime.value = typeof time === 'number' ? time : 0.0;
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
  }

  return { mesh, setMode, lerpModes, update, dispose };
}

// ---------------------------------------------------------------------------
// 2. Realistic Coastal Ocean
// ---------------------------------------------------------------------------

const OCEAN_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;

  varying vec3 vWorldPos;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);

    // Gentle low-amplitude coastal swell so silhouette stays smooth
    float swell1 = sin(worldPos.x * 0.095 + worldPos.z * 0.065 + uTime * 0.72) * 0.045;
    float swell2 = cos(worldPos.x * 0.055 - worldPos.z * 0.115 + uTime * 0.56) * 0.032;
    worldPos.y += swell1 + swell2;

    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const OCEAN_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uSkyColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform vec3 uFogColor;
  uniform float uSpecStrength;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uTime;

  varying vec3 vWorldPos;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.53);
    return fract(p.x * p.y);
  }

  float smoothNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  // Smooth multi-octave animated height field for analytical normal perturbation
  float waveHeight(vec2 p, float t) {
    float h = 0.0;

    // Directional coastal wave trains
    h += sin(dot(p, vec2(0.32, 0.21)) + t * 1.15) * 0.22;
    h += sin(dot(p, vec2(-0.24, 0.37)) + t * 0.92) * 0.18;
    h += sin(dot(p, vec2(0.58, -0.44)) + t * 1.48) * 0.10;
    h += sin(dot(p, vec2(-0.74, -0.31)) + t * 1.75) * 0.065;

    // Fine procedural fBM capillary ripples
    vec2 p1 = p * 0.42 + vec2(t * 0.28, -t * 0.19);
    vec2 p2 = p * 0.95 + vec2(-t * 0.36, t * 0.31);
    vec2 p3 = p * 2.15 + vec2(t * 0.52, t * 0.41);

    h += (smoothNoise(p1) - 0.5) * 0.24;
    h += (smoothNoise(p2) - 0.5) * 0.13;
    h += (smoothNoise(p3) - 0.5) * 0.055;

    return h;
  }

  vec3 computeWaveNormal(vec2 xz, float t, float distAtten) {
    float eps = 0.18;
    float hC = waveHeight(xz, t);
    float hX = waveHeight(xz + vec2(eps, 0.0), t);
    float hZ = waveHeight(xz + vec2(0.0, eps), t);

    float dx = (hX - hC) / eps;
    float dz = (hZ - hC) / eps;

    // Dampen high-frequency tilt gracefully at far distances to avoid horizon aliasing
    float strength = mix(0.26, 0.05, distAtten);
    return normalize(vec3(-dx * strength, 1.0, -dz * strength));
  }

  void main() {
    vec3 viewVec = cameraPosition - vWorldPos;
    float dist = length(viewVec);
    vec3 V = viewVec / max(dist, 0.0001);
    vec3 L = normalize(uSunDir);

    float distAtten = smoothstep(25.0, 155.0, dist);
    vec3 N = computeWaveNormal(vWorldPos.xz, uTime, distAtten);

    // True Schlick Fresnel reflection (F0 = 0.02 for water IOR ~1.333)
    float NdotV = max(dot(N, V), 0.0);
    float fresnel = 0.02 + 0.98 * pow(1.0 - NdotV, 5.0);

    // Water body color with subtle coastal teal subsurface scattering
    float waveCrest = clamp(N.x * 0.5 + N.z * 0.5 + 0.5, 0.0, 1.0);
    float sunScatter = pow(max(dot(-V, L), 0.0), 3.0) * 0.35;
    vec3 waterBody = mix(uDeepColor, uShallowColor, clamp(0.22 + 0.35 * waveCrest + sunScatter, 0.0, 1.0));

    // Sky/horizon reflection modulated by reflection elevation
    vec3 R = reflect(-V, N);
    float reflElev = clamp(R.y, 0.0, 1.0);
    vec3 envReflect = mix(uHorizonColor, uSkyColor, pow(reflElev, 0.55));

    vec3 color = mix(waterBody, envReflect, clamp(fresnel * 1.15, 0.0, 0.96));

    // Crisp shimmering directional sun/moon specular glints + soft water path sheen
    float specDot = max(dot(R, L), 0.0);
    float crispGlint = pow(specDot, 140.0) * 2.2;
    float softSheen = pow(specDot, 22.0) * 0.28;
    float sunElevationMask = smoothstep(-0.02, 0.10, L.y);
    color += uSunColor * (crispGlint + softSheen) * uSpecStrength * sunElevationMask;

    // Seamless radial distance fog into atmospheric horizon
    float fogFactor = smoothstep(uFogNear, uFogFar, dist);
    color = mix(color, uFogColor, fogFactor);

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createRealisticOcean(THREE) {
  const preset = resolvePreset('day');

  const uniforms = {
    uDeepColor: { value: new THREE.Color(preset.deepColor) },
    uShallowColor: { value: new THREE.Color(preset.shallowColor) },
    uSkyColor: { value: new THREE.Color(preset.skyReflect) },
    uHorizonColor: { value: new THREE.Color(preset.horizon) },
    uSunColor: { value: new THREE.Color(preset.sunColor) },
    uSunDir: { value: normalizedSunVec(THREE, preset.sunDir) },
    uFogColor: { value: new THREE.Color(preset.fogColor) },
    uSpecStrength: { value: preset.specStrength },
    uFogNear: { value: preset.fogNear },
    uFogFar: { value: preset.fogFar },
    uTime: { value: 0.0 },
  };

  const geometry = new THREE.PlaneGeometry(720, 720, 96, 96);
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: OCEAN_VERTEX_SHADER,
    fragmentShader: OCEAN_FRAGMENT_SHADER,
    transparent: false,
    depthWrite: true,
    fog: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'realistic-coastal-ocean';
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -1.12;
  mesh.receiveShadow = false;

  const tmpColA = new THREE.Color();
  const tmpColB = new THREE.Color();
  const tmpDirA = new THREE.Vector3();
  const tmpDirB = new THREE.Vector3();

  function setMode(mode) {
    const p = resolvePreset(mode);
    uniforms.uDeepColor.value.set(p.deepColor);
    uniforms.uShallowColor.value.set(p.shallowColor);
    uniforms.uSkyColor.value.set(p.skyReflect);
    uniforms.uHorizonColor.value.set(p.horizon);
    uniforms.uSunColor.value.set(p.sunColor);
    uniforms.uSunDir.value.set(p.sunDir[0], p.sunDir[1], p.sunDir[2]).normalize();
    uniforms.uFogColor.value.set(p.fogColor);
    uniforms.uSpecStrength.value = p.specStrength;
    uniforms.uFogNear.value = p.fogNear;
    uniforms.uFogFar.value = p.fogFar;
  }

  function lerpModes(fromMode, toMode, alpha) {
    const a = resolvePreset(fromMode);
    const b = resolvePreset(toMode);
    const t = Math.max(0, Math.min(1, alpha));
    const lerpCol = (u, ca, cb) => {
      tmpColA.set(ca);
      tmpColB.set(cb);
      u.value.copy(tmpColA).lerp(tmpColB, t);
    };
    lerpCol(uniforms.uDeepColor, a.deepColor, b.deepColor);
    lerpCol(uniforms.uShallowColor, a.shallowColor, b.shallowColor);
    lerpCol(uniforms.uSkyColor, a.skyReflect, b.skyReflect);
    lerpCol(uniforms.uHorizonColor, a.horizon, b.horizon);
    lerpCol(uniforms.uSunColor, a.sunColor, b.sunColor);
    lerpCol(uniforms.uFogColor, a.fogColor, b.fogColor);
    tmpDirA.set(a.sunDir[0], a.sunDir[1], a.sunDir[2]).normalize();
    tmpDirB.set(b.sunDir[0], b.sunDir[1], b.sunDir[2]).normalize();
    uniforms.uSunDir.value.copy(tmpDirA).lerp(tmpDirB, t).normalize();
    uniforms.uSpecStrength.value = a.specStrength + (b.specStrength - a.specStrength) * t;
    uniforms.uFogNear.value = a.fogNear + (b.fogNear - a.fogNear) * t;
    uniforms.uFogFar.value = a.fogFar + (b.fogFar - a.fogFar) * t;
  }

  function update(time) {
    uniforms.uTime.value = typeof time === 'number' ? time : 0.0;
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
  }

  return { mesh, setMode, lerpModes, update, dispose };
}

// ---------------------------------------------------------------------------
// 3. Procedural PMREM Environment IBL
// ---------------------------------------------------------------------------

const IBL_VERTEX_SHADER = /* glsl */ `
  varying vec3 vDir;

  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const IBL_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform vec3 uZenithColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uGroundColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uSunBoost;
  uniform float uSkyBoost;

  varying vec3 vDir;

  void main() {
    vec3 d = normalize(vDir);
    vec3 L = normalize(uSunDir);

    float h = clamp(d.y, 0.0, 1.0);
    vec3 upper = mix(uHorizonColor, uZenithColor, pow(h, 0.55));
    float below = smoothstep(0.04, -0.35, d.y);
    vec3 col = mix(upper, uGroundColor, below) * uSkyBoost;

    // Bright horizon reflection band for crisp skyscraper glass edges
    float band = exp(-abs(d.y) * 9.0) * 0.25;
    col += uHorizonColor * band;

    // High-intensity sun/moon specular hot-spot for gleaming metallic & glass reflections
    float sunDot = max(dot(d, L), 0.0);
    float spot = pow(sunDot, 120.0) * uSunBoost;
    float aura = pow(sunDot, 12.0) * (uSunBoost * 0.14);
    col += uSunColor * (spot + aura);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function buildCityEnvironmentIBL(THREE, renderer, mode = 'day') {
  if (!THREE || !THREE.PMREMGenerator || !renderer) return null;

  const p = resolvePreset(mode);
  const pmrem = new THREE.PMREMGenerator(renderer);
  if (typeof pmrem.compileCubemapShader === 'function') {
    pmrem.compileCubemapShader();
  }

  const envScene = new THREE.Scene();

  const domeGeo = new THREE.SphereGeometry(40, 24, 16);
  const domeMat = new THREE.ShaderMaterial({
    uniforms: {
      uZenithColor: { value: new THREE.Color(p.zenith) },
      uHorizonColor: { value: new THREE.Color(p.horizon) },
      uGroundColor: { value: new THREE.Color(p.ground) },
      uSunColor: { value: new THREE.Color(p.sunColor) },
      uSunDir: { value: normalizedSunVec(THREE, p.sunDir) },
      uSunBoost: { value: p.iblSunBoost },
      uSkyBoost: { value: p.iblSkyBoost },
    },
    vertexShader: IBL_VERTEX_SHADER,
    fragmentShader: IBL_FRAGMENT_SHADER,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  envScene.add(domeMesh);

  let envTexture = null;
  let renderTarget = null;
  try {
    renderTarget = pmrem.fromScene(envScene, 0.04);
    envTexture = renderTarget ? renderTarget.texture : null;
  } finally {
    domeGeo.dispose();
    domeMat.dispose();
    pmrem.dispose();
  }

  if (!envTexture) return null;
  // Keep the render target alongside the texture so its framebuffer can be
  // released when the environment map is replaced or the scene is disposed.
  return { texture: envTexture, renderTarget };
}
