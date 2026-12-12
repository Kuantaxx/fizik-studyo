/**
 * Ege-IX Lite 3D Physics Campus Scene Controller
 * Loads assets/models/ege9_lite.glb via offline loadCityGLB and drives
 * sky dome, lighting moods (day/dusk/night), articulated monorail,
 * wind turbines, dynamic wave pool, cruising boats, TUA dish, observatory dome,
 * and camera-facing waving Turkish flag.
 */
import { loadCityGLB } from './postfx_and_glb.js';

function camFromSpherical(label, x, y, z, d, a, b, fov = 22) {
  return {
    label,
    pos: [
      +(x + d * Math.cos(a) * Math.sin(b)).toFixed(2),
      +(y + d * Math.sin(a)).toFixed(2),
      +(z + d * Math.cos(a) * Math.cos(b)).toFixed(2)
    ],
    target: [x, y, z],
    fov
  };
}

export const EGE_PRESETS = {
  genel:  { label: 'Kampüs',              pos: [0, 175.1, 452.3], target: [0, 0, -2.5], fov: 21 },
  ters:   camFromSpherical('Ters Açı',              0,    5,   0,   587, 0.63, 1.96, 22),
  kus:    camFromSpherical('Kuşbakışı',             0,    0, -20,  1090, 1.23, 0.038, 22),
  meydan: camFromSpherical('Meydan',                0,   10,   3,   191, 0.46, 0.13, 23),
  saat:   camFromSpherical('Saat Kulesi',         -82,   18, -91,   197, 0.34, 1.19, 23),
  gozlem: camFromSpherical('Gözlemevi',           107,   20, -108,  214, 0.41, -0.3, 23),
  dalga:  camFromSpherical('Dalga Havuzu',        -72,    9,  101,  208, 0.59, 0.21, 23),
  halka:  camFromSpherical('Halka',                82,   10,  104,  207, 0.59, -0.1, 23),
  tren:   camFromSpherical('Tren',                -18,   12,  103,   98, 0.24, 0.25, 24),
  muze:   camFromSpherical('Bilim Müzesi',       -148,   15, -104,   98, 0.31, 0.47, 24),
  tua:    camFromSpherical('Türkiye Uzay Ajansı',  49,   13, -178,  114, 0.32, -0.15, 24),
  lab:    camFromSpherical('Serbest Lab',         -60,   10, -160,   98, 0.473, -0.18, 24)
};

export const EGE_LANDMARKS = [
  { prefix: 'Bilim Müzesi',        cityId: 'museum',  preset: 'muze',   eyebrow: 'Bilim Tarihi',      title: 'Bilim Müzesi',            desc: 'Katlanmış çatı, V-kolonlu cephe ve 3B etkileşimli bilim sergileri.' },
  { prefix: 'Türkiye Uzay Ajansı', cityId: 'tua',     preset: 'tua',    eyebrow: 'Uzay & Görevler',   title: 'Türkiye Uzay Ajansı',     desc: 'Hareketli parabolik uydu anteni, güneş çatısı ve uzay teknolojileri merkezi.' },
  { prefix: 'TUA_Anten',           cityId: 'tua',     preset: 'tua',    eyebrow: 'Uzay & Görevler',   title: 'Türkiye Uzay Ajansı',     desc: 'Hareketli parabolik uydu anteni, güneş çatısı ve uzay teknolojileri merkezi.' },
  { prefix: 'Serbest Lab',         cityId: 'sandbox', preset: 'lab',    eyebrow: 'Açık Tasarım',      title: 'Serbest Lab',             desc: 'Testere dişli güneş çatılı açık deney ve tasarım laboratuvarı.' },
  { prefix: 'Saat Kulesi',         cityId: 'grade9',  preset: 'saat',   eyebrow: '9. Sınıf Kampüsü',  title: 'Saat Kulesi ve Mekanik',  desc: 'Hareket, kuvvet, enerji ve temel ölçüm laboratuvarları.' },
  { prefix: 'Dalga Havuzu',        cityId: 'grade10', preset: 'dalga',  eyebrow: '10. Sınıf Kampüsü', title: 'Dalga Havuzu ve Optik',   desc: 'Canlı yüzey dalgaları, girişim, kırınım ve elektrik deneyleri.' },
  { prefix: 'Dalga_Yuzeyi',        cityId: 'grade10', preset: 'dalga',  eyebrow: '10. Sınıf Kampüsü', title: 'Dalga Havuzu ve Optik',   desc: 'Canlı yüzey dalgaları, girişim, kırınım ve elektrik deneyleri.' },
  { prefix: 'Gozlemevi',           cityId: 'grade11', preset: 'gozlem', eyebrow: '11. Sınıf Kampüsü', title: 'Gözlemevi ve Alanlar',    desc: 'Döner bakır kubbe, çekim alanları, tork ve elektromanyetizma.' },
  { prefix: 'Halka',               cityId: 'grade12', preset: 'halka',  eyebrow: '12. Sınıf Kampüsü', title: 'Halka Araştırma Merkezi', desc: 'Çembersel hareket, dalga mekaniği ve modern fizik simülasyonları.' },
  { prefix: 'Meydan',              cityId: null,      preset: 'meydan', eyebrow: 'Kampüs Merkezi',    title: 'Merkez Meydan ve Amfi',   desc: 'Dört köprü ve monoray hattıyla tüm laboratuvarların buluşma noktası.' },
  { prefix: 'Bayrak_Kumas',        cityId: null,      preset: 'meydan', eyebrow: 'Kampüs Merkezi',    title: 'Merkez Meydan ve Amfi',   desc: 'Dört köprü ve monoray hattıyla tüm laboratuvarların buluşma noktası.' },
  { prefix: 'Iskele',              cityId: 'grade9',  preset: 'saat',   eyebrow: 'Kıyı Yapısı',       title: 'Tarihi İskele',           desc: 'Kaldırma kuvveti, basınç ve akışkanlar için kıyı istasyonu.' }
];

function createEgeMoods(THREE) {
  return {
    day: {
      zenith: new THREE.Color('#4a8dc8'),
      mid:    new THREE.Color('#8ec3e4'),
      horiz:  new THREE.Color('#d7eaf3'),
      fog:    new THREE.Color('#cde3ee'),
      fogD:   0.00054,
      sunCol: new THREE.Color('#fff8ec'),
      sunInt: 2.15,
      sunPos: new THREE.Vector3(-235, 295, 130),
      hemiS:  new THREE.Color('#dceeff'),
      hemiG:  new THREE.Color('#d8ccb8'),
      hemiI:  1.24,
      envI:   0.24,
      exp:    0.98,
      winEm:  new THREE.Color('#ffcf86'),
      winInt: 0.0,
      accent: 0.0,
      stars:  0.0,
      seaCol: new THREE.Color('#ffffff'),
      seaR:   0.25
    },
    dusk: {
      zenith: new THREE.Color('#27416f'),
      mid:    new THREE.Color('#7f6c8d'),
      horiz:  new THREE.Color('#f6b27f'),
      fog:    new THREE.Color('#e6ad84'),
      fogD:   0.00068,
      sunCol: new THREE.Color('#ffab66'),
      sunInt: 2.75,
      sunPos: new THREE.Vector3(-320, 88, 170),
      hemiS:  new THREE.Color('#ffcfa6'),
      hemiG:  new THREE.Color('#4e4d63'),
      hemiI:  0.86,
      envI:   0.36,
      exp:    1.02,
      winEm:  new THREE.Color('#ffbd68'),
      winInt: 0.55,
      accent: 1.4,
      stars:  0.22,
      seaCol: new THREE.Color('#ffdcc4'),
      seaR:   0.20
    },
    night: {
      zenith: new THREE.Color('#071022'),
      mid:    new THREE.Color('#102340'),
      horiz:  new THREE.Color('#1f3858'),
      fog:    new THREE.Color('#162b46'),
      fogD:   0.00075,
      sunCol: new THREE.Color('#86b2ea'),
      sunInt: 1.05,
      sunPos: new THREE.Vector3(190, 230, -145),
      hemiS:  new THREE.Color('#2f4c76'),
      hemiG:  new THREE.Color('#121a26'),
      hemiI:  0.58,
      envI:   0.20,
      exp:    1.08,
      winEm:  new THREE.Color('#ffc974'),
      winInt: 1.35,
      accent: 3.4,
      stars:  0.95,
      seaCol: new THREE.Color('#6f96b4'),
      seaR:   0.18
    }
  };
}

function makeSeaNormalMap(THREE) {
  const S = 128;
  const h = new Float32Array(S * S);
  const waves = [
    [2, 1, 0.35, 0.2], [-1, 3, 0.28, 1.4], [4, -2, 0.20, 2.7],
    [-3, -4, 0.16, 0.9], [6, 3, 0.11, 3.8], [-5, 6, 0.09, 5.1],
    [9, -5, 0.06, 1.9], [-8, -7, 0.05, 4.2]
  ];
  for (let y = 0; y < S; y++) {
    const v = (y / S) * Math.PI * 2;
    for (let x = 0; x < S; x++) {
      const u = (x / S) * Math.PI * 2;
      let val = 0;
      for (const [kx, ky, amp, ph] of waves) val += Math.sin(kx * u + ky * v + ph) * amp;
      h[y * S + x] = val;
    }
  }
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  const strength = 2.1;
  for (let y = 0; y < S; y++) {
    const ym = (y - 1 + S) % S;
    const yp = (y + 1) % S;
    for (let x = 0; x < S; x++) {
      const xm = (x - 1 + S) % S;
      const xp = (x + 1) % S;
      const dx = (h[y * S + xp] - h[y * S + xm]) * strength;
      const dy = (h[yp * S + x] - h[ym * S + x]) * strength;
      const len = Math.hypot(dx, dy, 1);
      const o = (y * S + x) * 4;
      img.data[o]     = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      img.data[o + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      img.data[o + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 42);
  return tex;
}

function makeWakeMesh(THREE) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(128, 32, 0, 32);
  g.addColorStop(0, 'rgba(232,252,255,0.58)');
  g.addColorStop(0.45, 'rgba(220,248,252,0.22)');
  g.addColorStop(1, 'rgba(220,248,252,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(126, 28); ctx.lineTo(0, 4); ctx.lineTo(14, 32); ctx.lineTo(0, 60); ctx.lineTo(126, 36);
  ctx.closePath(); ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  const geo = new THREE.PlaneGeometry(24, 9.5);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.72 });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(-16.5, 0.14, 0);
  return m;
}

function createSkyDome(THREE, dayMood) {
  const uniforms = {
    uZenith: { value: dayMood.zenith.clone() },
    uMid:    { value: dayMood.mid.clone() },
    uHoriz:  { value: dayMood.horiz.clone() },
    uSunDir: { value: dayMood.sunPos.clone().normalize() },
    uSunCol: { value: dayMood.sunCol.clone() },
    uStars:  { value: 0.0 }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uZenith, uMid, uHoriz, uSunDir, uSunCol;
      uniform float uStars;
      varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123); }
      void main(){
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHoriz, uMid, smoothstep(0.0, 0.24, h));
        col = mix(col, uZenith, smoothstep(0.20, 0.78, h));
        float sunAmt = max(dot(d, uSunDir), 0.0);
        col += uSunCol * (pow(sunAmt, 14.0)*0.22 + smoothstep(0.9978, 0.9994, sunAmt)*0.95);
        if(uStars > 0.01 && h > 0.08){
          vec2 uv = floor(d.xz / (d.y + 0.35) * 240.0);
          float s = hash(uv);
          if(s > 0.9965){
            float b = (s - 0.9965) / 0.0035;
            col += vec3(0.88, 0.94, 1.0) * b * uStars * smoothstep(0.08, 0.35, h);
          }
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return { mesh: new THREE.Mesh(new THREE.SphereGeometry(1650, 32, 18), mat), uniforms };
}

class ClosedTrack {
  constructor(THREE, pts) {
    this.pts = pts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    this.cum = [0];
    let total = 0;
    for (let i = 0; i < this.pts.length; i++) {
      total += this.pts[i].distanceTo(this.pts[(i + 1) % this.pts.length]);
      this.cum.push(total);
    }
    this.length = total;
  }
  sample(s, outPos, outTan) {
    const len = this.length;
    const d = ((s % len) + len) % len;
    let lo = 0;
    let hi = this.pts.length;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (this.cum[mid] <= d) lo = mid; else hi = mid;
    }
    const i0 = lo;
    const i1 = (lo + 1) % this.pts.length;
    const seg = this.cum[lo + 1] - this.cum[lo] || 1;
    const t = (d - this.cum[lo]) / seg;
    outPos.lerpVectors(this.pts[i0], this.pts[i1], t);
    outTan.subVectors(
      this.pts[(i1 + 1) % this.pts.length],
      this.pts[(i0 - 1 + this.pts.length) % this.pts.length]
    ).normalize();
  }
}

const EGE_QUALITY_PRESETS = {
  low:    { shadowEnabled: false, shadowMapSize: 512,  lowQuality: true,  anisotropy: 1 },
  medium: { shadowEnabled: true,  shadowMapSize: 1024, lowQuality: true,  anisotropy: 2 },
  high:   { shadowEnabled: true,  shadowMapSize: 2048, lowQuality: false, anisotropy: 4 }
};

const HOVER_SKIP_MATS = new Set(['grass', 'leaf', 'sea', 'wavepool', 'fenestra', 'curtain', 'glass', 'canopy', 'headlight', 'taillight']);

export async function createEgeCampusScene(THREE, { scene, renderer, camera, glbUrl, quality = null, shadowMapSize = 2048, lowQuality = false, onProgress = null }) {
  let currentQuality = (quality && EGE_QUALITY_PRESETS[quality]) ? quality : ((lowQuality || (Number(shadowMapSize) || 2048) <= 1024) ? 'medium' : 'high');
  const initPreset = EGE_QUALITY_PRESETS[currentQuality];
  let shadowsEnabled = initPreset.shadowEnabled;
  let resolvedShadowSize = quality ? initPreset.shadowMapSize : Math.max(512, Math.min(2048, Number(shadowMapSize) || initPreset.shadowMapSize));
  let isLowQuality = initPreset.lowQuality || Boolean(lowQuality && !quality);
  let currentAnisotropy = initPreset.anisotropy;
  if (renderer?.shadowMap) renderer.shadowMap.enabled = shadowsEnabled;
  const MOODS = createEgeMoods(THREE);
  const day = MOODS.day;

  scene.fog = new THREE.FogExp2(day.fog.clone(), day.fogD);
  const hasSceneEnvIntensity = 'environmentIntensity' in scene;
  let envRT = null;
  if (THREE.PMREMGenerator && THREE.RoomEnvironment) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    envRT = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    if (hasSceneEnvIntensity) scene.environmentIntensity = day.envI;
    pmrem.dispose();
  }

  const sky = createSkyDome(THREE, day);
  scene.add(sky.mesh);

  const sun = new THREE.DirectionalLight(day.sunCol, day.sunInt);
  sun.position.copy(day.sunPos);
  sun.castShadow = shadowsEnabled;
  sun.shadow.mapSize.set(resolvedShadowSize, resolvedShadowSize);
  Object.assign(sun.shadow.camera, { left: -220, right: 220, top: 220, bottom: -220, near: 20, far: 840 });
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.12;
  scene.add(sun);

  const hemi = new THREE.HemisphereLight(day.hemiS, day.hemiG, day.hemiI);
  scene.add(hemi);

  const accents = [
    new THREE.PointLight('#ffca7a', 0, 125, 1.3),
    new THREE.PointLight('#ffd08a', 0, 115, 1.3),
    new THREE.PointLight('#ffbe73', 0, 115, 1.3),
    new THREE.PointLight('#9ed8ff', 0, 110, 1.3)
  ];
  accents[0].position.set(0, 26, 3);
  accents[1].position.set(-94, 42, -86);
  accents[2].position.set(108, 36, -109);
  accents[3].position.set(-145, 24, -104);
  accents.forEach((l) => scene.add(l));

  const root = await loadCityGLB(THREE, glbUrl, { onProgress });
  const extras = root.userData?.gltfExtras || {};

  const seaNormal = makeSeaNormalMap(THREE);
  const rotors = [];
  const trainCars = [];
  const docked = [];
  const cruisers = [];
  const flagMeshes = [];
  const glassMats = new Set();
  const envMats = new Map();
  const sceneMeshes = [];
  const pickEntries = [];
  const landmarkMeshGroups = new Map();
  const highlightMats = new Map();
  let hoveredKey = null;
  let shadowCasters = 0;
  let shadowSkipped = 0;
  let shadowTriangles = 0;
  let shadowSkippedTriangles = 0;
  let seaMat = null;
  let dome = null;
  let tuaDish = null;
  let flagObj = null;
  let waveMesh = null;

  const countGeoTris = (geo) => {
    if (!geo) return 0;
    const count = geo.index ? geo.index.count : (geo.attributes?.position?.count || 0);
    return Math.round(count / 3);
  };

  const shouldSkipShadowCast = (obj, geo, matName) => {
    if (matName === 'sea' || matName === 'wavepool' || matName === 'canopy' || matName === 'headlight' || matName === 'taillight') return true;
    if (matName === 'grass' || matName === 'rock') return true;
    if (isLowQuality && matName === 'leaf') return true;
    const nodeName = obj.name || obj.parent?.name || '';
    if (/^(Yamac|Sahil|Kiyilar)_/.test(nodeName)) return true;
    if (geo && !geo.boundingBox && typeof geo.computeBoundingBox === 'function') geo.computeBoundingBox();
    if (geo?.boundingBox && (geo.boundingBox.max.y - geo.boundingBox.min.y) < 1.2) return true;
    return false;
  };

  const isDynamicLandmark = (obj) => {
    let cur = obj;
    while (cur && cur !== root) {
      if (cur.name === 'Gozlemevi_Kubbe' || cur.name === 'TUA_Anten' || cur.name === 'Bayrak_Kumas' || cur.name === 'Dalga_Yuzeyi') return true;
      cur = cur.parent;
    }
    return false;
  };

  root.traverse((obj) => {
    if (/^TurbinRotor_\d+$/.test(obj.name)) rotors.push(obj);
    else if (/^TrenVagon_\d+$/.test(obj.name)) trainCars.push(obj);
    else if (/^Tekne_Liman_\d+$/.test(obj.name)) {
      obj.rotation.order = 'YXZ';
      docked.push({ obj, baseY: obj.position.y, baseRotY: obj.rotation.y, phase: docked.length * 1.13 });
    } else if (/^Tekne_Gezi_\d+$/.test(obj.name)) {
      obj.rotation.order = 'YXZ';
      obj.add(makeWakeMesh(THREE));
      cruisers.push(obj);
    } else if (obj.name === 'Gozlemevi_Kubbe') dome = obj;
    else if (obj.name === 'TUA_Anten') tuaDish = obj;
    else if (obj.name === 'Bayrak_Kumas') {
      flagObj = obj;
      obj.traverse((ch) => {
        if (ch.isMesh && ch.geometry?.attributes?.position) {
          const pArr = ch.geometry.attributes.position.array;
          if (THREE.DynamicDrawUsage) ch.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
          const nAttr = new THREE.BufferAttribute(new Float32Array(pArr.length), 3);
          if (THREE.DynamicDrawUsage) nAttr.setUsage(THREE.DynamicDrawUsage);
          ch.geometry.setAttribute('normal', nAttr);
          flagMeshes.push({ geo: ch.geometry, base: pArr.slice(), norm: nAttr });
        }
      });
    } else if (obj.name === 'Dalga_Yuzeyi') {
      obj.traverse((ch) => {
        if (ch.isMesh && !waveMesh && ch.geometry?.attributes?.position) {
          waveMesh = ch;
          const wGeo = ch.geometry;
          if (THREE.DynamicDrawUsage) wGeo.attributes.position.setUsage(THREE.DynamicDrawUsage);
          if (wGeo.attributes.color && THREE.DynamicDrawUsage) wGeo.attributes.color.setUsage(THREE.DynamicDrawUsage);
          const wn = new THREE.BufferAttribute(new Float32Array(wGeo.attributes.position.count * 3), 3);
          if (THREE.DynamicDrawUsage) wn.setUsage(THREE.DynamicDrawUsage);
          wGeo.setAttribute('normal', wn);
        }
      });
    }

    if (obj.isMesh) {
      const geo = obj.geometry;
      const mat = obj.material;
      const matName = mat && mat.name;

      if (matName === 'leaf') {
        const leafMat = new THREE.MeshBasicMaterial({
          map: mat.map,
          alphaTest: 0.62,
          side: THREE.DoubleSide,
          vertexColors: true
        });
        leafMat.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
            vec3 green = diffuseColor.rgb;
            float leafShade = dot(green, vec3(.299,.587,.114));
            diffuseColor.rgb = mix(vec3(leafShade), green, .82) * vec3(1.06, 1.04, 1.) + vec3(.006,.009,.009);`
          );
        };
        obj.material = leafMat;
        const skipLeafShadow = !shadowsEnabled || shouldSkipShadowCast(obj, geo, matName);
        obj.castShadow = !skipLeafShadow;
        obj.receiveShadow = false;
        const leafTris = countGeoTris(geo);
        sceneMeshes.push({ obj, geo, baseMat: leafMat, matName, isLeaf: true, tris: leafTris });
        if (skipLeafShadow) { shadowSkipped += 1; shadowSkippedTriangles += leafTris; }
        else { shadowCasters += 1; shadowTriangles += leafTris; }
        return;
      }

      if (!geo.attributes.normal) geo.computeVertexNormals();
      const skipShadow = !shadowsEnabled || shouldSkipShadowCast(obj, geo, matName);
      obj.castShadow = !skipShadow;
      obj.receiveShadow = matName !== 'headlight' && matName !== 'taillight';
      const meshTris = countGeoTris(geo);
      sceneMeshes.push({ obj, geo, baseMat: mat, matName, isLeaf: false, tris: meshTris });
      if (skipShadow) { shadowSkipped += 1; shadowSkippedTriangles += meshTris; }
      else { shadowCasters += 1; shadowTriangles += meshTris; }

      if (mat?.map) mat.map.anisotropy = currentAnisotropy;
      let baseEnv = 1.0;
      if (matName === 'sea') {
        seaMat = mat;
        mat.normalMap = seaNormal;
        mat.normalScale = new THREE.Vector2(0.35, 0.35);
        baseEnv = 1.15;
        mat.envMapIntensity = baseEnv;
        mat.needsUpdate = true;
      } else if (matName === 'fenestra' || matName === 'curtain' || matName === 'glass') {
        baseEnv = 0.72;
        mat.envMapIntensity = baseEnv;
        glassMats.add(mat);
      } else if (matName === 'solar') {
        baseEnv = 0.26;
        mat.envMapIntensity = baseEnv;
      } else if (matName === 'metal') {
        baseEnv = 1.0;
        mat.envMapIntensity = baseEnv;
      } else if (matName === 'canopy') {
        mat.depthWrite = false;
        baseEnv = 1.45;
        mat.envMapIntensity = baseEnv;
      } else if (matName === 'wavepool') {
        mat.roughness = 0.24;
        mat.metalness = 0.08;
        baseEnv = 1.1;
        mat.envMapIntensity = baseEnv;
      } else if (mat && typeof mat.envMapIntensity === 'number') {
        baseEnv = mat.envMapIntensity;
      }
      if (mat && typeof mat.envMapIntensity === 'number' && !envMats.has(mat)) {
        envMats.set(mat, baseEnv);
      }
    }
  });

  rotors.sort((a, b) => a.name.localeCompare(b.name));
  trainCars.sort((a, b) => a.name.localeCompare(b.name));
  cruisers.sort((a, b) => a.name.localeCompare(b.name));
  scene.add(root);
  root.updateMatrixWorld?.(true);
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.geometry?.attributes?.position) return;
    const matName = obj.material?.name;
    if (matName === 'grass' || matName === 'leaf' || matName === 'sea' || matName === 'headlight' || matName === 'taillight') return;
    const landmark = findLandmark(obj);
    if (!landmark) return;
    if (THREE.Box3) {
      const box = new THREE.Box3().setFromObject(obj);
      if (!box.isEmpty()) {
        pickEntries.push({ mesh: obj, landmark, box, dynamic: isDynamicLandmark(obj) });
      }
    }
    if (!HOVER_SKIP_MATS.has(matName) && obj.material?.isMeshStandardMaterial) {
      const key = landmark.cityId || landmark.preset;
      if (key) {
        let list = landmarkMeshGroups.get(key);
        if (!list) {
          list = [];
          landmarkMeshGroups.set(key, list);
        }
        list.push({ mesh: obj, baseMat: obj.material });
      }
    }
  });

  const track = extras.track ? new ClosedTrack(THREE, extras.track) : null;
  const carSpacing = extras.carSpacing || 8.85;
  const boatSplines = (extras.boatRoutes || []).map((pts) =>
    new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)), true, 'centripetal')
  );

  let moodTarget = 'day';
  let moodSettled = false;
  let stepFrame = 0;
  const curMood = {
    zenith: day.zenith.clone(),
    mid: day.mid.clone(),
    horiz: day.horiz.clone(),
    fog: day.fog.clone(),
    fogD: day.fogD,
    sunCol: day.sunCol.clone(),
    sunInt: day.sunInt,
    sunPos: day.sunPos.clone(),
    hemiS: day.hemiS.clone(),
    hemiG: day.hemiG.clone(),
    hemiI: day.hemiI,
    envI: day.envI,
    exp: day.exp,
    winEm: day.winEm.clone(),
    winInt: day.winInt,
    accent: day.accent,
    stars: day.stars,
    seaCol: day.seaCol.clone(),
    seaR: day.seaR
  };

  function applyMood(alpha) {
    if (moodSettled && alpha < 1) return;
    const m = MOODS[moodTarget] || MOODS.day;
    curMood.zenith.lerp(m.zenith, alpha);
    curMood.mid.lerp(m.mid, alpha);
    curMood.horiz.lerp(m.horiz, alpha);
    curMood.fog.lerp(m.fog, alpha);
    curMood.fogD += (m.fogD - curMood.fogD) * alpha;
    curMood.sunCol.lerp(m.sunCol, alpha);
    curMood.sunInt += (m.sunInt - curMood.sunInt) * alpha;
    curMood.sunPos.lerp(m.sunPos, alpha);
    curMood.hemiS.lerp(m.hemiS, alpha);
    curMood.hemiG.lerp(m.hemiG, alpha);
    curMood.hemiI += (m.hemiI - curMood.hemiI) * alpha;
    curMood.envI += (m.envI - curMood.envI) * alpha;
    curMood.exp += (m.exp - curMood.exp) * alpha;
    curMood.winEm.lerp(m.winEm, alpha);
    curMood.winInt += (m.winInt - curMood.winInt) * alpha;
    curMood.accent += (m.accent - curMood.accent) * alpha;
    curMood.stars += (m.stars - curMood.stars) * alpha;
    curMood.seaCol.lerp(m.seaCol, alpha);
    curMood.seaR += (m.seaR - curMood.seaR) * alpha;

    sky.uniforms.uZenith.value.copy(curMood.zenith);
    sky.uniforms.uMid.value.copy(curMood.mid);
    sky.uniforms.uHoriz.value.copy(curMood.horiz);
    sky.uniforms.uSunDir.value.copy(curMood.sunPos).normalize();
    sky.uniforms.uSunCol.value.copy(curMood.sunCol);
    sky.uniforms.uStars.value = curMood.stars;
    if (scene.fog) {
      scene.fog.color.copy(curMood.fog);
      scene.fog.density = curMood.fogD;
    }
    sun.color.copy(curMood.sunCol);
    sun.intensity = curMood.sunInt;
    sun.position.copy(curMood.sunPos);
    hemi.color.copy(curMood.hemiS);
    hemi.groundColor.copy(curMood.hemiG);
    hemi.intensity = curMood.hemiI;
    if (hasSceneEnvIntensity) {
      scene.environmentIntensity = curMood.envI;
    } else {
      for (const [mat, baseEnv] of envMats) {
        mat.envMapIntensity = baseEnv * curMood.envI;
      }
    }
    renderer.toneMappingExposure = curMood.exp;
    for (const gm of glassMats) {
      gm.emissive.copy(curMood.winEm);
      gm.emissiveIntensity = curMood.winInt;
    }
    for (const al of accents) al.intensity = curMood.accent * 140;
    if (seaMat) {
      seaMat.color.copy(curMood.seaCol);
      seaMat.roughness = curMood.seaR;
    }
    moodSettled = alpha >= 1 || (
      Math.abs(curMood.sunInt - m.sunInt) < 1e-4 &&
      Math.abs(curMood.envI - m.envI) < 1e-4 &&
      Math.abs(curMood.stars - m.stars) < 1e-4 &&
      curMood.sunPos.distanceToSquared(m.sunPos) < 1e-3
    );
  }

  function syncHighlightStyle() {
    const isDark = moodTarget !== 'day';
    const tint = isDark ? '#ffd28a' : '#38bdf8';
    const intensity = isDark ? 0.28 : 0.22;
    for (const [baseMat, hiMat] of highlightMats) {
      hiMat.emissive?.set?.(tint);
      hiMat.emissiveIntensity = intensity;
      if (!hasSceneEnvIntensity && typeof baseMat.envMapIntensity === 'number') {
        hiMat.envMapIntensity = baseMat.envMapIntensity;
      }
    }
  }

  function getHighlightMat(baseMat) {
    if (!baseMat || !baseMat.isMeshStandardMaterial || !baseMat.emissive) return null;
    let hiMat = highlightMats.get(baseMat);
    if (!hiMat) {
      hiMat = baseMat.clone();
      const isDark = moodTarget !== 'day';
      hiMat.emissive.set(isDark ? '#ffd28a' : '#38bdf8');
      hiMat.emissiveIntensity = isDark ? 0.28 : 0.22;
      if (!hasSceneEnvIntensity && typeof baseMat.envMapIntensity === 'number') {
        hiMat.envMapIntensity = baseMat.envMapIntensity;
      }
      highlightMats.set(baseMat, hiMat);
    }
    return hiMat;
  }

  function setHoveredLandmark(landmarkOrKey) {
    const nextKey = typeof landmarkOrKey === 'string'
      ? landmarkOrKey
      : (landmarkOrKey ? (landmarkOrKey.cityId || landmarkOrKey.preset) : null);
    if (nextKey === hoveredKey) return false;
    if (hoveredKey) {
      const prevList = landmarkMeshGroups.get(hoveredKey);
      if (prevList) {
        for (let i = 0; i < prevList.length; i++) prevList[i].mesh.material = prevList[i].baseMat;
      }
    }
    hoveredKey = nextKey;
    if (hoveredKey) {
      syncHighlightStyle();
      const nextList = landmarkMeshGroups.get(hoveredKey);
      if (nextList) {
        for (let i = 0; i < nextList.length; i++) {
          const hiMat = getHighlightMat(nextList[i].baseMat);
          if (hiMat) nextList[i].mesh.material = hiMat;
        }
      }
    }
    return true;
  }

  function setQuality(nextLevel) {
    const preset = EGE_QUALITY_PRESETS[nextLevel];
    if (!preset) return currentQuality;
    const prevShadows = shadowsEnabled;
    const prevSize = resolvedShadowSize;
    const prevAniso = currentAnisotropy;
    currentQuality = nextLevel;
    shadowsEnabled = preset.shadowEnabled;
    resolvedShadowSize = preset.shadowMapSize;
    isLowQuality = preset.lowQuality;
    currentAnisotropy = preset.anisotropy;

    if (renderer?.shadowMap) renderer.shadowMap.enabled = shadowsEnabled;
    sun.castShadow = shadowsEnabled;
    if (shadowsEnabled && prevSize !== resolvedShadowSize) {
      sun.shadow.mapSize.set(resolvedShadowSize, resolvedShadowSize);
      sun.shadow.map?.dispose?.();
      sun.shadow.map = null;
    }

    shadowCasters = 0;
    shadowSkipped = 0;
    shadowTriangles = 0;
    shadowSkippedTriangles = 0;
    const updatedMats = new Set();
    for (let i = 0; i < sceneMeshes.length; i++) {
      const item = sceneMeshes[i];
      const skip = !shadowsEnabled || shouldSkipShadowCast(item.obj, item.geo, item.matName);
      item.obj.castShadow = !skip;
      if (skip) { shadowSkipped += 1; shadowSkippedTriangles += item.tris; }
      else { shadowCasters += 1; shadowTriangles += item.tris; }
      const mat = item.baseMat;
      if (mat && !updatedMats.has(mat)) {
        updatedMats.add(mat);
        if (!item.isLeaf && mat.map && prevAniso !== currentAnisotropy) {
          mat.map.anisotropy = currentAnisotropy;
          mat.map.needsUpdate = true;
        }
        if (!item.isLeaf && prevShadows !== shadowsEnabled) {
          mat.needsUpdate = true;
        }
      }
    }
    if (prevShadows !== shadowsEnabled) {
      for (const hiMat of highlightMats.values()) hiMat.needsUpdate = true;
    }
    if (renderer?.shadowMap) renderer.shadowMap.needsUpdate = true;
    return currentQuality;
  }

  function setMood(mode, instant = false) {
    const mapped = MOODS[mode] ? mode : 'day';
    moodTarget = mapped;
    moodSettled = false;
    if (instant) applyMood(1);
    syncHighlightStyle();
  }

  const tmpPos = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();
  const boatPos = new THREE.Vector3();
  const boatTan = new THREE.Vector3();
  const trainBaseOffset = track ? track.length * 0.765 : 0;

  function stepScene(t, windMult = 1) {
    stepFrame += 1;
    const updateDynamicNormals = !isLowQuality || (stepFrame & 1) === 1;
    for (let i = 0; i < rotors.length; i++) {
      rotors[i].rotation.z = -(t * (1.28 + i * 0.13) * windMult + i * 1.15);
    }
    if (track && trainCars.length) {
      const headS = trainBaseOffset + t * 14.5;
      for (let i = 0; i < trainCars.length; i++) {
        const s = headS - (trainCars.length - 1 - i) * carSpacing;
        track.sample(s, tmpPos, tmpTan);
        const car = trainCars[i];
        car.position.copy(tmpPos);
        tmpLook.subVectors(tmpPos, tmpTan);
        car.lookAt(tmpLook);
      }
    }
    for (const fm of flagMeshes) {
      const attr = fm.geo.attributes.position;
      const arr = attr.array;
      const base = fm.base;
      for (let i = 0; i < arr.length; i += 3) {
        const bx = base[i];
        const by = base[i + 1];
        const bz = base[i + 2];
        const u = Math.max(0, bx / 8.64);
        const amp = Math.pow(u, 1.35) * 0.42 * Math.min(1.6, windMult);
        const p1 = u * 6.0 - t * 3.8 * windMult - by * 0.14;
        const p2 = u * 11.5 - t * 6.2 * windMult;
        const w = Math.sin(p1) + 0.2 * Math.sin(p2);
        arr[i] = bx - u * u * 0.08;
        arr[i + 1] = by + Math.sin(u * 3.0 - t * 2.2) * u * 0.08;
        arr[i + 2] = bz + w * amp;
      }
      attr.needsUpdate = true;
      if (updateDynamicNormals) fm.geo.computeVertexNormals();
    }
    if (dome) dome.rotation.y = Math.sin(t * 0.15) * 0.58;
    if (tuaDish) tuaDish.rotation.y = Math.sin(t * 0.22 + 0.8) * 0.35;

    if (waveMesh) {
      const pAttr = waveMesh.geometry.attributes.position;
      const uvAttr = waveMesh.geometry.attributes.uv;
      const cAttr = waveMesh.geometry.attributes.color;
      if (pAttr && uvAttr && cAttr) {
        const scaleC = cAttr.normalized ? 1 : (cAttr.array instanceof Uint8Array ? 255 : 1);
        for (let i = 0; i < pAttr.count; i++) {
          const u = uvAttr.getX(i);
          const v = uvAttr.getY(i);
          const env = Math.sin(Math.min(1, u * 4.5) * Math.PI * 0.5) * (1 - Math.pow(u, 5));
          const phase = u * 27.5 - t * 3.2 + 0.42 * Math.sin(v * 10.5 + t * 0.7) + 0.14 * Math.sin(v * 23 - u * 8);
          const s = Math.sin(phase);
          const crest = Math.pow((s + 1) * 0.5, 3.6) * env;
          const ripple = Math.sin(phase * 2.0 + v * 7.0) * 0.045;
          pAttr.setY(i, 3.24 + crest * 0.78 + ripple);

          const shore = Math.max(0, (u - 0.84) / 0.16);
          const foam = Math.min(1, Math.pow(Math.max(0, crest - 0.32) / 0.62, 1.5) + shore * (0.45 + 0.35 * Math.sin(t * 2.6 + v * 9)));
          const mid = Math.min(1, (s + 1) * 0.5);
          const r = Math.min(1, (0.025 + mid * 0.095) * (1 - foam) + 0.88 * foam);
          const g = Math.min(1, (0.28 + mid * 0.24) * (1 - foam) + 0.98 * foam);
          const b = Math.min(1, (0.37 + mid * 0.21) * (1 - foam) + 1.0 * foam);
          cAttr.setXYZ(i, r * scaleC, g * scaleC, b * scaleC);
        }
        pAttr.needsUpdate = true;
        cAttr.needsUpdate = true;
        if (updateDynamicNormals) waveMesh.geometry.computeVertexNormals();
      }
    }

    seaNormal.offset.set(t * 0.018, -t * 0.012);
    if (seaMat && seaMat.map) seaMat.map.offset.set(t * 0.0012, -t * 0.0008);

    for (const d of docked) {
      d.obj.position.y = d.baseY + Math.sin(t * 1.45 + d.phase) * 0.09;
      d.obj.rotation.y = d.baseRotY;
      d.obj.rotation.z = Math.sin(t * 1.2 + d.phase) * 0.032;
      d.obj.rotation.x = Math.cos(t * 1.05 + d.phase * 1.3) * 0.024;
    }
    const speeds = [0.011, 0.0095, 0.008];
    const offsets = [0.12, 0.44, 0.72];
    for (let i = 0; i < cruisers.length && i < boatSplines.length; i++) {
      const u = (offsets[i] + t * speeds[i]) % 1;
      boatSplines[i].getPointAt(u, boatPos);
      boatSplines[i].getTangentAt(u, boatTan);
      const b = cruisers[i];
      b.position.set(boatPos.x, 0.05 + Math.sin(t * 2.1 + i * 2) * 0.11, boatPos.z);
      b.rotation.set(
        Math.sin(t * 1.9 + i) * 0.028,
        Math.atan2(-boatTan.z, boatTan.x),
        Math.cos(t * 2.3 + i) * 0.025
      );
    }
  }

  function updateFlagFacing(cam = camera) {
    if (!flagObj || !cam) return;
    const dx = cam.position.x - flagObj.position.x;
    const dz = cam.position.z - flagObj.position.z;
    flagObj.rotation.y = Math.atan2(-dx, -dz);
  }

  function findLandmark(obj) {
    let cur = obj;
    while (cur && cur !== root) {
      if (cur.name) {
        const clean = cur.name.replace(/_/g, ' ');
        for (const lm of EGE_LANDMARKS) {
          if (cur.name.startsWith(lm.prefix) || clean.startsWith(lm.prefix.replace(/_/g, ' '))) return lm;
        }
      }
      cur = cur.parent;
    }
    return null;
  }

  const tmpRayHit = new THREE.Vector3();
  const pickCandidates = [];

  function pickFromRay(activeRaycaster) {
    if (!activeRaycaster || !pickEntries.length) return null;
    const ray = activeRaycaster.ray;
    const origin = ray.origin;
    pickCandidates.length = 0;
    for (let i = 0; i < pickEntries.length; i++) {
      const entry = pickEntries[i];
      if (entry.dynamic) entry.box.setFromObject(entry.mesh);
      if (ray.intersectBox(entry.box, tmpRayHit)) {
        pickCandidates.push({ entry, boxDistSq: origin.distanceToSquared(tmpRayHit) });
      }
    }
    if (!pickCandidates.length) return null;
    if (pickCandidates.length > 1) pickCandidates.sort((a, b) => a.boxDistSq - b.boxDistSq);
    let bestDistSq = Infinity;
    let bestLandmark = null;
    for (let i = 0; i < pickCandidates.length; i++) {
      const cand = pickCandidates[i];
      if (bestLandmark && cand.boxDistSq > bestDistSq) break;
      const hits = activeRaycaster.intersectObject(cand.entry.mesh, false);
      if (hits.length) {
        const dSq = hits[0].distance * hits[0].distance;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestLandmark = cand.entry.landmark;
        }
      }
    }
    return bestLandmark;
  }

  stepScene(0);
  setMood('day', true);
  updateFlagFacing(camera);

  return {
    root,
    setMood,
    applyMood,
    stepScene,
    updateFlagFacing,
    findLandmark,
    pickFromRay,
    setQuality,
    setHoveredLandmark,
    getQuality: () => currentQuality,
    getTrainLeadCar: () => trainCars[trainCars.length - 1] || trainCars[0] || null,
    getCruiser: (i = 0) => cruisers[i] || null,
    getStats: () => ({
      rotors: rotors.length,
      trainCars: trainCars.length,
      docked: docked.length,
      cruisers: cruisers.length,
      hasDome: Boolean(dome),
      hasTuaDish: Boolean(tuaDish),
      hasFlag: Boolean(flagObj && flagMeshes.length),
      hasWaveMesh: Boolean(waveMesh),
      trackedEnvMats: envMats.size,
      quality: currentQuality,
      shadowsEnabled,
      shadowMapSize: resolvedShadowSize,
      lowQuality: isLowQuality,
      shadowCasters,
      shadowSkipped,
      shadowTriangles,
      shadowSkippedTriangles,
      pickMeshCount: pickEntries.length,
      hoverGroupCount: landmarkMeshGroups.size
    }),
    dispose() {
      setHoveredLandmark(null);
      for (const hiMat of highlightMats.values()) hiMat.dispose?.();
      highlightMats.clear();
      seaNormal.dispose();
      envRT?.dispose?.();
      sky.mesh.geometry?.dispose?.();
      sky.mesh.material?.dispose?.();
    }
  };
}
