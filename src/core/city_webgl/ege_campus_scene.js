import { quayEast } from './district_layout.js';
import {turbineKW} from './grid.js';
import { curvature } from './rail_math.js';
/**
 * Ege XVI · 3D Physics Campus Scene Controller
 * Loads assets/models/ege9_lite.glb via offline loadCityGLB and drives
 * sky dome, lighting moods (day/dusk/night), articulated monorail,
 * wind turbines, dynamic wave pool, cruising boats, TUA dish, observatory dome,
 * and camera-facing waving Turkish flag.
 */
import { getGLBDecoderPaths, loadCityGLB, setGLBDecoderPaths, ensureLocalMeshoptDecoder } from './postfx_and_glb.js';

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

export const TY100_SITE = Object.freeze({
  origin: [134, 3.12, -4],
  target: [130, 8.2, -4],
  entrance: [116, 3.2, -4]
});

export const EGE_PRESETS = {
  genel:  { label: 'Kampüs',              pos: [0, 175.1, 452.3], target: [0, 0, -2.5], fov: 22 },
  ters:   camFromSpherical('Ters Açı',              0,    5,   0,   587, 0.63, 1.96, 22),
  kus:    camFromSpherical('Kuşbakışı',             0,    0, -20,  1090, 1.23, 0.038, 22),
  meydan: camFromSpherical('Ay Yıldız Meydanı', 0, 2.5, 3.35, 184, .65, 0, 29),
  meydanYakin: camFromSpherical('Meydan · Yakın Plan', 7, 3.6, 30, 43, .26, .29, 43),
  meydanKus: camFromSpherical('Ay Yıldız Meydanı · Kuşbakışı', 0, 2.4, 3.35, 164, 1.56, 0, 31),
  saat:   camFromSpherical('Saat Kulesi',         -82,   18, -91,   197, 0.34, 1.19, 23),
  gozlem: camFromSpherical('Gözlemevi',           107,   20, -108,  214, 0.41, -0.3, 23),
  dalga:  camFromSpherical('Dalga Havuzu',        -72,    9,  101,  208, 0.59, 0.21, 23),
  halka:  camFromSpherical('Halka',                82,   10,  104,  207, 0.59, -0.1, 23),
  tren:   camFromSpherical('Tren',                -18,   12,  103,   98, 0.24, 0.25, 24),
  muze:   camFromSpherical('Bilim Müzesi',       -148,   15, -104,   98, 0.31, 0.47, 24),
  tua:    camFromSpherical('Türkiye Uzay Ajansı',  49,   13, -178,  114, 0.32, -0.15, 24),
  lab:    camFromSpherical('Deneyap Atölyesi',         -60,   10, -160,   98, 0.473, -0.18, 24),
  ty100:  camFromSpherical('Türkiye Yüzyılı Teknoloji Merkezi', ...TY100_SITE.target, 104, .37, -.86, 30)
};

export const EGE_LANDMARKS = [
  { prefix: 'Bilim Müzesi',        cityId: 'museum',  preset: 'muze',   eyebrow: 'Bilim Tarihi',      title: 'Bilim Müzesi',            desc: 'Katlanmış çatı, V-kolonlu cephe ve 3B etkileşimli bilim sergileri.' },
  { prefix: 'Türkiye Uzay Ajansı', cityId: 'tua',     preset: 'tua',    eyebrow: 'Uzay & Görevler',   title: 'Türkiye Uzay Ajansı',     desc: 'Hareketli uydu anteni ve beş etkileşimli istasyonlu Görev Kontrol Merkezi.' },
  { prefix: 'TUA_Anten',           cityId: 'tua',     preset: 'tua',    eyebrow: 'Uzay & Görevler',   title: 'Türkiye Uzay Ajansı',     desc: 'Hareketli uydu anteni ve beş etkileşimli istasyonlu Görev Kontrol Merkezi.' },
  { prefix: 'Deneyap Atölyesi',    cityId: 'sandbox', preset: 'lab',    eyebrow: 'Açık Tasarım',      title: 'Deneyap Atölyesi',        desc: 'Testere dişli güneş çatılı açık deney ve tasarım atölyesi.' },
  { prefix: 'Saat Kulesi',         cityId: 'grade9',  preset: 'saat',   eyebrow: '9. Sınıf Kampüsü',  title: 'Saat Kulesi ve Mekanik',  desc: 'Hareket, kuvvet, enerji ve temel ölçüm laboratuvarları.' },
  { prefix: 'Dalga Havuzu',        cityId: 'grade10', preset: 'dalga',  eyebrow: '10. Sınıf Kampüsü', title: 'Dalga Havuzu ve Optik',   desc: 'Canlı yüzey dalgaları, girişim, kırınım ve elektrik deneyleri.' },
  { prefix: 'Dalga_Yuzeyi',        cityId: 'grade10', preset: 'dalga',  eyebrow: '10. Sınıf Kampüsü', title: 'Dalga Havuzu ve Optik',   desc: 'Canlı yüzey dalgaları, girişim, kırınım ve elektrik deneyleri.' },
  { prefix: 'Gozlemevi',           cityId: 'grade11', preset: 'gozlem', eyebrow: '11. Sınıf Kampüsü', title: 'Gözlemevi ve Alanlar',    desc: 'Döner bakır kubbe, çekim alanları, tork ve elektromanyetizma.' },
  { prefix: 'Halka',               cityId: 'grade12', preset: 'halka',  eyebrow: '12. Sınıf Kampüsü', title: 'Halka Araştırma Merkezi', desc: 'Çembersel hareket, dalga mekaniği ve modern fizik simülasyonları.' },
  { prefix: 'Meydan',              cityId: null,      preset: 'meydan', eyebrow: 'Kampüs Merkezi',    title: 'Ay Yıldız Meydanı',   desc: 'Beyaz hilal ve beş köşeli yıldız, kırmızı havuz yüzeyinin üzerinde yükselir.' },
  { prefix: 'Bayrak_Kumas',        cityId: null,      preset: 'meydan', eyebrow: 'Kampüs Merkezi',    title: 'Ay Yıldız Meydanı',   desc: 'Beyaz hilal ve beş köşeli yıldız, kırmızı havuz yüzeyinin üzerinde yükselir.' },
  { prefix: 'TY100_Pavilion',      cityId: 'ty100',   preset: 'ty100',  eyebrow: 'Millî Teknoloji Sergisi', title: 'Türkiye Yüzyılı Teknoloji Merkezi', desc: 'Kıyıdaki çelik tonozlu sergi hangarında 17 millî teknoloji projesini incele.' }
];

// GLB extras survive changes to display names. Legacy exports still use names.
const destinations = new Map();
for (const item of EGE_LANDMARKS) {
  const id = item.cityId ?? item.preset;
  if (!destinations.has(id)) destinations.set(id, item);
}
export function resolveCampusLandmark(name, campusId) {
  if (destinations.has(campusId)) return destinations.get(campusId);
  const clean = (name || '').normalize('NFC').replace(/_/g, ' ');
  if (/^Serbest Lab( |$)/.test(clean)) return destinations.get('sandbox');
  return EGE_LANDMARKS.find(item => clean.startsWith(item.prefix.replace(/_/g, ' '))) ?? null;
}

function createEgeMoods(THREE) {
  return {
    day: {
      zenith: new THREE.Color('#2b6cb8'),
      mid:    new THREE.Color('#74b4e2'),
      horiz:  new THREE.Color('#d4ebf7'),
      fog:    new THREE.Color('#c8e2f0'),
      fogD:   0.00024,
      sunCol: new THREE.Color('#fff5e4'),
      sunInt: 3.30,
      sunPos: new THREE.Vector3(-235, 295, 130),
      hemiS:  new THREE.Color('#d2ebff'),
      hemiG:  new THREE.Color('#cfc2ac'),
      hemiI:  1.44,
      bounceCol: new THREE.Color('#a4d4f7'),
      bounceInt: 0.56,
      envI:   0.28,
      exp:    0.99,
      winEm:  new THREE.Color('#ffcf86'),
      winInt: 0.0,
      accent: 0.0,
      stars:  0.0,
      seaCol: new THREE.Color('#ffffff'),
      seaR:   0.28,
      flagMult:  1.00,
      flagTint:  new THREE.Vector3(1.0, 1.0, 1.0),
      flagNight: 0.0
    },
    dusk: {
      zenith: new THREE.Color('#27416f'),
      mid:    new THREE.Color('#7f6c8d'),
      horiz:  new THREE.Color('#f6b27f'),
      fog:    new THREE.Color('#e6ad84'),
      fogD:   0.00034,
      sunCol: new THREE.Color('#ffab66'),
      sunInt: 2.75,
      sunPos: new THREE.Vector3(-320, 88, 170),
      hemiS:  new THREE.Color('#ffcfa6'),
      hemiG:  new THREE.Color('#4e4d63'),
      hemiI:  0.86,
      bounceCol: new THREE.Color('#96a8d6'),
      bounceInt: 0.42,
      envI:   0.36,
      exp:    1.02,
      winEm:  new THREE.Color('#ffbd68'),
      winInt: 0.72,
      accent: 1.85,
      stars:  0.30,
      seaCol: new THREE.Color('#ffdcc4'),
      seaR:   0.20,
      flagMult:  0.94,
      flagTint:  new THREE.Vector3(1.04, 0.95, 0.88),
      flagNight: 0.45
    },
    night: {
      zenith: new THREE.Color('#050c1d'),
      mid:    new THREE.Color('#0d1f3c'),
      horiz:  new THREE.Color('#1c3658'),
      fog:    new THREE.Color('#142844'),
      fogD:   0.00038,
      sunCol: new THREE.Color('#8cb8f0'),
      sunInt: 1.12,
      sunPos: new THREE.Vector3(190, 230, -145),
      hemiS:  new THREE.Color('#2c4b78'),
      hemiG:  new THREE.Color('#101824'),
      hemiI:  0.60,
      bounceCol: new THREE.Color('#3b6296'),
      bounceInt: 0.28,
      envI:   0.22,
      exp:    1.13,
      winEm:  new THREE.Color('#ffc974'),
      winInt: 1.80,
      accent: 4.25,
      stars:  1.0,
      seaCol: new THREE.Color('#6f96b4'),
      seaR:   0.16,
      flagMult:  0.88,
      flagTint:  new THREE.Vector3(1.02, 0.98, 0.95),
      flagNight: 1.0
    }
  };
}

function makeSeaNormalMap(THREE) {
  const S = 256;
  const h = new Float32Array(S * S);
  const waves = [
    [2, 1, 0.35, 0.2], [-1, 3, 0.28, 1.4], [4, -2, 0.20, 2.7],
    [-3, -4, 0.16, 0.9], [6, 3, 0.11, 3.8], [-5, 6, 0.09, 5.1],
    [9, -5, 0.06, 1.9], [-8, -7, 0.05, 4.2],
    [3,17,.035,1.32], [-8,27,.028,3.24], [11,47,.019,2.2], [-17,56,.012,1.9],
    [2,-37,.024,2.7], [23,19,.018,.37]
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
  // Add deterministic short capillary ripples without a second normal map.
  let seed = 1729;
  for (let i = 0; i < h.length; i++) {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
    h[i] += (seed / 4294967296 - .5) * .104;
  }
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  const strength = 2.9;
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
  tex.repeat.set(19, 31);
  return tex;
}

function makeSolarRoughnessMap(THREE) {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const cellsPerSide = 12; // 2x2 module frame, 6x6 silicon cells each
  const cell = S / cellsPerSide;
  for (let gy = 0; gy < cellsPerSide; gy++) {
    for (let gx = 0; gx < cellsPerSide; gx++) {
      const h = Math.sin(gx * 41.3 + gy * 97.7) * 43758.5453;
      const jitter = h - Math.floor(h);
      const rough = Math.round((0.62 + jitter * 0.08) * 255);
      ctx.fillStyle = `rgb(${rough},${rough},${rough})`;
      ctx.fillRect(Math.floor(gx * cell), Math.floor(gy * cell), Math.ceil(cell), Math.ceil(cell));
    }
  }
  // Rougher matte grid joints & 2x2 module frames prevent metallic edge sparkle at grazing angles
  ctx.fillStyle = 'rgb(219,219,219)';
  for (let i = 0; i < cellsPerSide; i++) {
    const p = Math.round(i * cell);
    ctx.fillRect(p, 0, 1, S);
    ctx.fillRect(0, p, S, 1);
  }
  ctx.fillStyle = 'rgb(230,230,230)';
  for (const p of [0, S / 2 - 1, S - 1]) {
    ctx.fillRect(p, 0, 2, S);
    ctx.fillRect(0, p, S, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.flipY = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (THREE.LinearMipmapLinearFilter) tex.minFilter = THREE.LinearMipmapLinearFilter;
  if (THREE.LinearFilter) tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function buildTuaExterior(THREE) {
  const group = new THREE.Group();
  group.name = 'Türkiye Uzay Ajansı | Görev Kontrol Merkezi';
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xdadbd3, roughness: 0.70 });
  const frame = new THREE.MeshStandardMaterial({ color: 0x26343b, metalness: 0.62, roughness: 0.38 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x315766, metalness: 0.12, roughness: 0.11, emissive: 0x74b6ad, emissiveIntensity: 0.06
  });
  const copper = new THREE.MeshStandardMaterial({ color: 0xa97052, metalness: 0.76, roughness: 0.32 });
  const solar = new THREE.MeshStandardMaterial({ color: 0x1d3658, roughness: 0.22, metalness: 0.14 });
  const guide = new THREE.MeshStandardMaterial({ color: 0x9dd7cd, emissive: 0x79d2c7, emissiveIntensity: 0.20 });
  const box = (mat, width, height, depth, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = mat === ceramic || mat === copper;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  // The entrance aligns with the existing south promenade.
  box(frame, 52, 0.9, 41, 49.5, 4.53, -177.3);
  box(glass, 49.4, 10.8, 34.4, 49.5, 10.25, -177.3);
  box(ceramic, 52, 1.3, 38, 49.5, 15.75, -177.6);
  box(ceramic, 18.3, 1.05, 37.7, 34.5, 16.9, -178.6);
  box(frame, 20, 2.65, 21, 60.2, 17.36, -182.8);
  box(ceramic, 20.9, 0.52, 22.1, 60.2, 18.94, -182.8);
  box(frame, 5.8, 0.37, 25.2, 46.7, 16.55, -178.3);
  box(glass, 5.22, 0.11, 24.7, 46.7, 16.78, -178.3);
  for (const z of [-189.4, -185, -180.6, -176.2, -171.8, -167.4]) {
    box(frame, 5.32, 0.09, 0.13, 46.7, 16.88, z);
  }

  box(ceramic, 16.9, 0.55, 8, 60.2, 4.95, -156.65);
  for (const [y, z, depth] of [[4.18, -151.9, 4.0], [4.51, -152.25, 2.56], [4.84, -152.55, 1.38]]) {
    box(ceramic, 12.8, 0.35, depth, 60.2, y, z);
  }
  box(copper, 15.8, 0.92, 7.8, 60.2, 9.35, -156.1);
  box(ceramic, 1.02, 4.1, 5.0, 52.5, 7.15, -156.98);
  box(ceramic, 1.02, 4.1, 5.0, 67.9, 7.15, -156.98);
  box(frame, 8.25, 4.2, 0.40, 60.2, 7.0, -159.8);
  box(glass, 7.6, 3.55, 0.28, 60.2, 7, -159.49);
  box(guide, 12.9, 0.14, 0.14, 60.2, 8.83, -152.26);
  box(frame, 0.14, 3.6, 0.20, 60.2, 7, -159.26);
  box(guide, 0.13, 0.065, 6.7, 54.3, 5.24, -157.05);
  box(guide, 0.13, 0.065, 6.7, 66.1, 5.24, -157.05);

  for (const x of [26, 30, 34, 38, 42, 46, 50, 70.6, 73.3]) {
    const fin = box(ceramic, 0.55, 9.7, 2.35, x, 10.38, -159.6);
    fin.rotation.y = (x < 52 ? -1 : 1) * 0.18;
  }
  for (const y of [8.25, 12.45]) {
    box(frame, 27.1, 0.12, 0.17, 37.5, y, -160.0);
    box(frame, 5.8, 0.12, 0.17, 71.3, y, -160.0);
  }
  for (const z of [-166, -171.4, -176.8, -182.2, -187.6, -193.0]) {
    for (const x of [24.4, 74.6]) box(ceramic, 2.45, 9.7, 0.62, x, 10.38, z);
  }
  for (const z of [-185, -180.7, -176.4, -172.1]) {
    const row = box(solar, 14.0, 0.22, 2.9, 34.5, 17.93, z);
    row.rotation.x = -0.12;
    for (const x of [28, 31.25, 34.5, 37.75, 41]) {
      const rail = box(frame, 0.06, 0.08, 2.9, x, 18.06, z);
      rail.rotation.x = -0.12;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = '#1a2d35';
  context.fillRect(0, 0, 768, 256);
  context.fillStyle = '#e7e9de';
  context.font = '700 62px sans-serif';
  context.fillText('Türkiye Uzay Ajansı', 38, 113);
  context.fillStyle = '#a6dfd5';
  context.font = '500 39px sans-serif';
  context.fillText('Görev Kontrol Merkezi', 40, 181);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(16.8, 5.6), new THREE.MeshBasicMaterial({ map: texture }));
  sign.position.set(60.2, 12.1, -159.98);
  group.add(sign);

  return {
    group,
    setGlow(value) {
      glass.emissiveIntensity = 0.06 + value * 0.32;
      guide.emissiveIntensity = 0.24 + value * 0.75;
    },
    dispose() {
      group.traverse(obj => obj.geometry?.dispose());
      for (const material of [ceramic, frame, glass, copper, solar, guide, sign.material]) material.dispose();
      texture.dispose();
    }
  };
}

function buildTy100Exterior(THREE) {
  const group = new THREE.Group();
  group.name = 'TY100_Pavilion';
  const geos = [];
  const mats = [];
  const texs = [];
  const emissiveMats = [];
  const trackGeo = (g) => { geos.push(g); return g; };
  const trackMat = (m) => { mats.push(m); return m; };
  const trackTex = (t) => { texs.push(t); return t; };

  const makeFasciaTex = () => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 160;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 1024, 0);
    bg.addColorStop(0, '#18141c');
    bg.addColorStop(0.5, '#301018');
    bg.addColorStop(1, '#18141c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 160);

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 14, 160);
    ctx.fillRect(1010, 0, 14, 160);
    ctx.strokeStyle = '#e8c987';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 10, 988, 140);

    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(42, 32, 118, 96);
    ctx.strokeStyle = '#e8c987';
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 32, 118, 96);
    ctx.fillStyle = '#faf6ef';
    ctx.font = '800 50px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('100', 101, 82);

    ctx.fillStyle = '#faf6ef';
    ctx.font = '800 58px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TÜRKİYE YÜZYILI', 562, 66);

    ctx.fillStyle = '#e8c987';
    ctx.font = '700 24px ui-monospace, monospace';
    ctx.fillText('TEKNOLOJİ MERKEZİ', 562, 118);

    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return trackTex(tex);
  };

  const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1b1d26', roughness: 0.48, metalness: 0.42 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: '#d8b46a', roughness: 0.34, metalness: 0.72 }));
  const crimsonMat = trackMat(new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.42, metalness: 0.25 }));
  const steelMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2b303c', roughness: 0.55, metalness: 0.65 }));
  const fasciaTex = makeFasciaTex();
  const fasciaFaceMat = trackMat(new THREE.MeshStandardMaterial({
    map: fasciaTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: fasciaTex,
    emissiveIntensity: 0.14,
    roughness: 0.38,
    metalness: 0.08
  }));
  emissiveMats.push({ mat: fasciaFaceMat, baseEmissive: 0.14, maxEmissive: 0.78 });

  const addCorniceSign = (x, y, z, w, h, d, rotY) => {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    sg.rotation.y = rotY;
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), bodyMat);
    const topRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.24, 0.14, d + 0.08)), goldMat);
    topRail.position.y = h * 0.5 + 0.05;
    const botRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.24, 0.14, d + 0.08)), goldMat);
    botRail.position.y = -h * 0.5 - 0.05;
    const sideGeo = trackGeo(new THREE.BoxGeometry(0.14, h + 0.24, d + 0.08));
    const leftRail = new THREE.Mesh(sideGeo, goldMat);
    leftRail.position.x = -w * 0.5 - 0.05;
    const rightRail = new THREE.Mesh(sideGeo, goldMat);
    rightRail.position.x = w * 0.5 + 0.05;
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w - 0.28, h - 0.24)), fasciaFaceMat);
    face.position.z = d * 0.5 + 0.015;
    const legGeo = trackGeo(new THREE.BoxGeometry(0.18, 1.35, 0.18));
    const legOff = w * 0.34;
    const legL = new THREE.Mesh(legGeo, steelMat);
    legL.position.set(-legOff, -h * 0.5 - 0.62, -0.14);
    const legR = new THREE.Mesh(legGeo, steelMat);
    legR.position.set(legOff, -h * 0.5 - 0.62, -0.14);
    sg.add(box, topRail, botRail, leftRail, rightRail, face, legL, legR);
    sg.traverse((ch) => { if (ch.isMesh) { ch.castShadow = false; ch.receiveShadow = ch !== face; } });
    group.add(sg);
  };

  // The foyer faces the bay, with the two grade campuses at the ends of the promenade.
  group.position.set(...TY100_SITE.origin);
  group.rotation.y = -Math.PI / 2;
  const concrete = trackMat(new THREE.MeshStandardMaterial({ color: '#c9bda7', roughness: .89 }));
  const limestone = trackMat(new THREE.MeshStandardMaterial({ color: '#ede1cd', roughness: .83 }));
  const roofSteel = trackMat(new THREE.MeshStandardMaterial({ color: '#b2bdc2', roughness: .32, metalness: .68 }));
  const smokeGlass = trackMat(new THREE.MeshStandardMaterial({
    color: '#6fa5b8', roughness: .1, metalness: .08, transparent: true, opacity: .57, depthWrite: false
  }));
  const smokedBack = trackMat(new THREE.MeshStandardMaterial({ color: '#273a42', roughness: .61 }));
  const warmLine = trackMat(new THREE.MeshStandardMaterial({
    color: '#f0c78e', emissive: new THREE.Color('#ffb662'), roughness: .4
  }));
  emissiveMats.push({ mat: warmLine, baseEmissive: .08, maxEmissive: 1.65 });

  function box(w, h, d, x, y, z, mat, shadows = false) {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadows;
    mesh.receiveShadow = !mat.transparent;
    group.add(mesh);
    return mesh;
  }

  // A low waterfront terrace with connections to the headlands on either side.
  box(39, 3.8, 29, -1, -2.17, -.9, concrete, true);
  box(39.7, .28, 33.5, -1, -.13, 1.5, limestone);
  box(36, .47, 25, 0, .22, -1, limestone);
  box(17, .20, 3.4, 0, .43, 13, limestone);
  for (let i = 0; i < 4; i++) box(11, .22, .48, 0, .44 - i * .125, 15.0 + i * .43, concrete);

  for (const side of [-1, 1]) {
    // A shallow slope reaches the shores without putting a support in the monorail's path.
    const shore = side < 0 ? 49 : 51;
    const deckWidth = 5.2;
    // The Kordon crossing occupies local x=26..38. Keep that landing
    // level with the timber deck and split both handrails at the junction.
    const segments = side > 0 ? [[19,26,-.2,-.125],[26,38,-.125,-.125],[38,shore,-.125,-.95]]
      : [[19,shore,-.09,-.95]];
    const spanLength = shore - 19;
    for (const [start,end,y0,y1] of segments) {
      const length = Math.hypot(end-start,y1-y0);
      const angle = Math.atan2(side*(y1-y0),end-start);
      const center = side*(start+end)/2;
      const mid = (y0+y1)/2;
      if (start===26) continue; // bridge deck fills the junction
      box(length,.31,deckWidth,center,mid,6.1,concrete,true).rotation.z=angle;
      for (const z of [3.62,8.58]) {
        box(length,.095,.095,center,mid+1.15,z,steelMat).rotation.z=angle;
        const count=Math.ceil(length/2.7);
        for (let j=0;j<=count;j++) {
          const t=j/count;
          box(.071,1.02,.071,side*(start+t*(end-start)),y0+t*(y1-y0)+.65,z,steelMat);
        }
      }
    }
    for (const d of [26, 39]) {
      box(1.42, 3.02, 2.9, side * d, -1.94, 6.1, concrete, true);
      box(2.04, .22, 3.6, side * d, -.48 - (d - 19) / spanLength * .86, 6.1, limestone);
    }
    box(3.1, .30, 5.7, side * shore, -.96, 6.1, limestone);
  }
  for (const [lo, hi] of [[-20.6, -7.5], [7.5, 18.5]]) {
    box(hi-lo, .10, .10, (lo+hi)*.5, .99, 18.16, steelMat);
    for (let x = lo; x <= hi+.02; x += (hi-lo)/Math.ceil((hi-lo)/2.2)) {
      box(.067, 1, .067, x, .5, 18.16, steelMat);
    }
  }

  const eaves = 7.1;
  const span = 16.7;
  const profile = x => eaves + 5.25 * Math.sqrt(Math.max(0, 1 - (x / span) ** 2));
  function roofPanel(x0, x1, z0, z1, mat, offset = 0) {
    const g = trackGeo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      x0, profile(x0) + offset, z0, x0, profile(x0) + offset, z1,
      x1, profile(x1) + offset, z1, x1, profile(x1) + offset, z0
    ], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    const panel = new THREE.Mesh(g, mat);
    panel.castShadow = !mat.transparent;
    panel.receiveShadow = !mat.transparent;
    group.add(panel);
  }
  const archSegments = 20;
  for (let i = 0; i < archSegments; i++) {
    const x0 = -span + i * span * 2 / archSegments;
    const x1 = x0 + span * 2 / archSegments;
    const skylight = i === 5 || i === 6 || i === 13 || i === 14;
    roofPanel(x0, x1, -14, 12.5, skylight ? smokeGlass : roofSteel);
    box(.056, .085, 26.8, x0, profile(x0) + .05, -.68, steelMat);
  }
  for (const z of [-13.55, -7, 0, 6.3, 12.25]) {
    for (let i = 0; i < archSegments; i++) {
      const x0 = -span + i * span * 2 / archSegments;
      const x1 = x0 + span * 2 / archSegments;
      const dy = profile(x1) - profile(x0);
      box(Math.hypot(x1 - x0, dy) + .085, .19, .23, (x0 + x1) * .5, (profile(x0) + profile(x1)) * .5 - .09, z, steelMat).rotation.z =
        Math.atan2(dy, x1 - x0);
    }
  }
  // End glazing and facade mullions. A separate solid rear wall gives the lobby depth.
  box(33.3, 7.1, .56, 0, 3.8, -13.65, smokedBack, true);
  for (const x of [-16.6, 16.6]) {
    box(.43, 6.95, 25.2, x, 3.79, -.72, smokedBack, true);
    for (let i = 0; i < 11; i++) box(.47, 6.5, .14, x + Math.sign(x) * .28, 3.75, -12.2 + 2.3*i, limestone);
  }
  for (let i = -7; i <= 7; i++) {
    const x = i * 2.2;
    const top = Math.min(profile(x-1.1), profile(x+1.1)) - .08;
    box(2.12, top-.42, .13, x, (top+.42)*.5, 11.94, smokeGlass);
    box(.075, top-.4, .27, x-1.08, (top+.40)*.5, 12.02, steelMat);
    if (Math.abs(i) > 2) {
      box(.20, 7.12, .53, x-.95, 3.88, 12.34, i % 2 ? goldMat : limestone);
    } else {
      box(.06, 3.05, .25, x, 1.98, 12.12, steelMat);
      box(2.05, .06, .25, x, 3.52, 12.12, steelMat);
    }
  }
  box(32.9, .15, .32, 0, 6.98, 12.08, roofSteel);
  box(19, .40, 4.8, 0, 4.38, 13.3, bodyMat, true);
  box(18.65, .075, .12, 0, 4.23, 15.65, warmLine);
  for (const x of [-8.6, 8.6]) box(.32, 3.95, .49, x, 2.43, 14.55, goldMat);
  addCorniceSign(0, 5.56, 12.25, 18.8, 1.76, .30, 0);

  // A turbine stage is visible from the promenade through the central foyer.
  box(10.2, .65, 5.1, 0, .74, 8.1, limestone);
  const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.48, .17, 7, 48)), roofSteel);
  ring.position.set(3.6, 5.92, 9.12);
  group.add(ring);
  for (let i = 0; i < 13; i++) {
    const a = i * Math.PI * 2 / 13;
    box(.24, 1.92, .16, 3.6 + Math.sin(a) * 1.48, 5.92 + Math.cos(a) * 1.48, 9.12, i % 3 ? roofSteel : goldMat).rotation.z = -a + .26;
  }
  const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(.63, .63, .42, 18)), steelMat);
  hub.rotation.x = Math.PI * .5;
  hub.position.set(3.6, 5.92, 9.22);
  box(.40, 3.22, .4, 3.6, 2.55, 8.59, steelMat);
  group.add(hub);
  for (const x of [-13.8, 13.8]) {
    box(3, .36, 1.2, x, .57, 15.1, limestone);
    box(2.9, .24, 1.07, x, .83, 15.1, crimsonMat);
    box(.065, 1.83, .065, x, 1.13, 15.8, steelMat);
    box(.48, .16, .16, x, 2.03, 15.8, warmLine);
  }

  let light = null;
  if (THREE.PointLight) {
    light = new THREE.PointLight('#ffe1ae', 0, 45, 1.25);
    light.position.set(0, 5.1, 10.9);
    group.add(light);
  }

  // Merge static surfaces with equal material and shadow settings to keep the hangar cheap to draw.
  group.updateMatrixWorld(true);
  const inverse = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const batches = new Map();
  group.traverse(child => {
    if (!child.isMesh) return;
    const key = child.material.id + '/' + Number(child.castShadow) + '/' + Number(child.receiveShadow);
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(child);
  });
  for (const meshes of batches.values()) {
    if (meshes.length < 2) continue;
    const { material, castShadow, receiveShadow } = meshes[0];
    const vertices = [], normals = [], uv = [];
    for (const mesh of meshes) {
      const transform = new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld);
      const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      source.applyMatrix4(transform);
      const { position, normal, uv: texCoord } = source.attributes;
      for (let i = 0; i < position.count; i++) {
        vertices.push(position.getX(i), position.getY(i), position.getZ(i));
        normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
        uv.push(texCoord?.getX(i) ?? 0, texCoord?.getY(i) ?? 0);
      }
      source.dispose();
      mesh.removeFromParent();
    }
    const geo = trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const merged = new THREE.Mesh(geo, material);
    merged.castShadow = castShadow;
    merged.receiveShadow = receiveShadow;
    group.add(merged);
  }

  return {
    group,
    setGlow(g) {
      const clamped = Math.max(0, Math.min(1, g));
      if (light) light.intensity = clamped * 210;
      for (const em of emissiveMats) {
        em.mat.emissiveIntensity = em.baseEmissive + (em.maxEmissive - em.baseEmissive) * clamped;
      }
    },
    dispose() {
      for (const g of geos) g.dispose?.();
      for (const m of mats) m.dispose?.();
      for (const t of texs) t.dispose?.();
      geos.length = 0;
      mats.length = 0;
      texs.length = 0;
      emissiveMats.length = 0;
    }
  };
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

function createFlagMaterial(THREE, isCrest, dayMood) {
  const uniforms = {
    uBase:       { value: isCrest ? new THREE.Vector3(1.18, 1.18, 1.18) : new THREE.Vector3(0.58, 0.004, 0.011) },
    uMult:       { value: dayMood.flagMult },
    uTint:       { value: dayMood.flagTint.clone() },
    uNight:      { value: dayMood.flagNight },
    uFogColor:   { value: dayMood.fog.clone() },
    uFogDensity: { value: dayMood.fogD },
    uTime:       { value: 0.0 },
    uWind:       { value: 1.0 },
    uGust:       { value: 1.0 }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: true,
    polygonOffset: isCrest,
    polygonOffsetFactor: isCrest ? -1 : 0,
    polygonOffsetUnits: isCrest ? -1 : 0,
    vertexShader: `
      uniform float uTime;
      uniform float uWind;
      uniform float uGust;
      varying vec3 vLocalNormal;
      varying float vAlong;
      varying float vHeight;
      varying float vSideZ;
      varying float vFogDepth;

      vec3 sampleFlagPos(vec3 basePos) {
        float u = max(0.0, (basePos.x - 0.158) / 8.64);
        float flagWind = clamp(uWind, 0.4, 2.2);
        float env = pow(max(u, 1e-4), 1.12) * flagWind * uGust;
        float p1 = u * 6.8 - uTime * 4.6 * uWind - basePos.y * 0.19;
        float p2 = u * 12.6 - uTime * 7.8 * uWind + basePos.y * 0.11;
        float p3 = u * 19.0 - uTime * 11.2 * uWind;
        float w = sin(p1) + 0.30 * sin(p2) + 0.10 * u * sin(p3);
        float lift = sin(u * 4.4 - uTime * 3.4 * uWind - basePos.y * 0.08) + 0.32 * sin(u * 8.6 - uTime * 6.1 * uWind);
        return vec3(
          basePos.x - u * u * (0.28 + 0.22 * w * w) * min(1.5, flagWind),
          basePos.y + lift * env * 0.36,
          basePos.z + w * env * 0.92
        );
      }

      void main() {
        vec3 displaced = sampleFlagPos(position);
        vec3 dx = sampleFlagPos(position + vec3(0.08, 0.0, 0.0)) - displaced;
        vec3 dy = sampleFlagPos(position + vec3(0.0, 0.08, 0.0)) - displaced;
        vec3 analyticN = cross(dx, dy);
        vLocalNormal = length(analyticN) > 1e-5 ? normalize(analyticN) : normal;
        vAlong = clamp((displaced.x - 0.158) / 8.64, 0.0, 1.0);
        vHeight = clamp((displaced.y + 8.32) / 8.32, 0.0, 1.0);
        vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
        vFogDepth = -mvPos.z;
        vec3 plusZView = normalMatrix * vec3(0.0, 0.0, 1.0);
        vSideZ = dot(plusZView, -mvPos.xyz) >= 0.0 ? 1.0 : -1.0;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uBase;
      uniform float uMult;
      uniform vec3 uTint;
      uniform float uNight;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vLocalNormal;
      varying float vAlong;
      varying float vHeight;
      varying float vSideZ;
      varying float vFogDepth;
      void main() {
        float sideZ = vSideZ >= 0.0 ? 1.0 : -1.0;
        vec3 rawN = gl_FrontFacing ? vLocalNormal : -vLocalNormal;
        float nLen = length(rawN);
        vec3 n = nLen > 1e-4 ? (rawN / nLen) : vec3(0.0, 0.0, sideZ);
        vec3 lKey = normalize(vec3(-0.74, 0.36, 0.57 * sideZ));
        vec3 lFill = normalize(vec3(0.55, -0.30, 0.78 * sideZ));
        float nd1 = max(dot(n, lKey), 0.0);
        float nd2 = max(dot(n, lFill), 0.0);
        float foldShade = 0.34 + 0.72 * nd1 + 0.12 * nd2 + pow(max(nd1, 0.0), 4.0) * 0.06;
        float hoist = mix(0.84, 1.0, smoothstep(0.0, 0.12, vAlong));
        float uplight = mix(1.0, 1.08 - 0.14 * vHeight, uNight);
        vec3 col = uBase * (foldShade * hoist * uplight * uMult) * uTint;
        float fogArg = uFogDensity * vFogDepth;
        float fogFactor = clamp((1.0 - exp(-fogArg * fogArg)) * 0.72, 0.0, 0.85);
        col = mix(col, uFogColor, fogFactor);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  mat.name = isCrest ? 'flag_crest' : 'flag_cloth';
  return { mat, uniforms };
}

function createSkyDome(THREE, dayMood) {
  const uniforms = {
    uZenith: { value: dayMood.zenith.clone() },
    uMid:    { value: dayMood.mid.clone() },
    uHoriz:  { value: dayMood.horiz.clone() },
    uSunDir: { value: dayMood.sunPos.clone().normalize() },
    uSunCol: { value: dayMood.sunCol.clone() },
    uStars:  { value: 0.0 },
    uTime:   { value: 0.0 }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uZenith, uMid, uHoriz, uSunDir, uSunCol;
      uniform float uStars, uTime;
      varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123); }
      float noise(vec2 p){
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p){
        float v = 0.0, a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for(int i = 0; i < 4; i++){
          v += a * noise(p);
          p = rot * p * 2.05 + vec2(13.7, 7.3);
          a *= 0.5;
        }
        return v;
      }
      void main(){
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHoriz, uMid, smoothstep(0.0, 0.24, h));
        col = mix(col, uZenith, smoothstep(0.20, 0.78, h));
        float sunAmt = max(dot(d, uSunDir), 0.0);
        col += uSunCol * (pow(sunAmt, 14.0)*0.22 + smoothstep(0.9978, 0.9994, sunAmt)*0.95);
        if(h > 0.03 && uStars < 0.85){
          vec2 cUv = d.xz / (h + 0.26) * 1.45 + vec2(uTime * 0.0055, -uTime * 0.0028);
          float c1 = fbm(cUv);
          float c2 = fbm(cUv * 2.15 - vec2(uTime * 0.004, 0.0));
          float wisp = smoothstep(0.50, 0.80, c1 * 0.68 + c2 * 0.32);
          float cloudMask = wisp * smoothstep(0.03, 0.22, h) * (1.0 - smoothstep(0.58, 0.94, h)) * (1.0 - uStars * 0.85);
          vec3 cloudCol = mix(vec3(0.94, 0.97, 1.0), uSunCol * 1.08, pow(sunAmt, 3.0) * 0.68 + (1.0 - smoothstep(0.05, 0.32, h)) * 0.25);
          col = mix(col, cloudCol, cloudMask * 0.42);
        }
        if(uStars > 0.01 && h > 0.08){
          vec2 uv = floor(d.xz / (d.y + 0.35) * 240.0);
          float s = hash(uv);
          if(s > 0.9962){
            float b = (s - 0.9962) / 0.0038;
            float twinkle = 0.72 + 0.28 * sin(uTime * (2.2 + s * 4.5) + s * 91.0);
            col += vec3(0.88, 0.94, 1.0) * b * twinkle * uStars * smoothstep(0.08, 0.35, h);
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
const RED_PLAZA_WATER = 'Meydan kırmızı havuz yüzeyi';
const PLAZA_DETAIL_DISTANCE = 205;
const PLAZA_BASE_MESHES = [
  'Meydan Saksılar', 'Meydan Saksı Bordürleri', 'Meydan Çam Gövdeleri', 'Meydan Çam Taçları', 'Meydan Bankları'
];

function recolorLegacyPlaza(root) {
  const basin = root.getObjectByName('Meydan Su Aynası');
  const original = basin?.children.find(child => child.isMesh)?.material;
  if (original?.name !== 'Meydan koyu havuz yüzeyi') return [];
  const surfaces = [
    [[basin.name], RED_PLAZA_WATER, 0xc31831, .83],
    [['Meydan Hilal', 'Meydan Hilal Taş Döşeme', 'Meydan Yıldız', 'Meydan Yıldız Taş Döşeme'], 'Meydan beyaz taş', 0xf9f9f8, .8],
    [['Meydan Yürüyüş Bağlantıları'], 'Meydan kırmızı yürüyüş döşemesi', 0xb7172d, .79],
    [['Meydan Havuz Deseni'], 'Meydan havuz bordür çizgisi', 0xa81e30, .57]
  ];
  return surfaces.map(([names, name, color, roughness]) => {
    const mat = original.clone();
    mat.name = name;
    mat.color.setHex(color);
    mat.roughness = roughness;
    mat.metalness = 0;
    for (const meshName of names) {
      root.getObjectByName(meshName)?.traverse(mesh => {
        if (mesh.isMesh) mesh.material = mat;
      });
    }
    return mat;
  });
}

// The original island closes the eastern bay. Cut a continuous channel through
// its hillside before building navigation, picking and shadow bounds. Keep the
// campus, turbine foundations and roads in the original coordinate system.
export function openQuayChannel(T, root) {
  const hillside = [];
  const v = new T.Vector3();
  const smooth = T.MathUtils.smoothstep;
  root.updateMatrixWorld(true);
  root.traverse(mesh => {
    const name = mesh.parent?.name || '';
    if (!mesh.isMesh || !/^(Yamac_|Kiyidaki )/.test(name)) return;
    // loadCityGLB clones the scene graph, sharing the cached geometry.
    const geo = mesh.geometry = mesh.geometry.clone();
    const points = geo.attributes.position;
    const inverse = mesh.matrixWorld.clone().invert();
    const foliage = mesh.material.name === 'leaf' || name.startsWith('Kiyidaki ');
    const remove = foliage && new Uint8Array(points.count);
    for (let i = 0; i < points.count; i++) {
      v.fromBufferAttribute(points,i).applyMatrix4(mesh.matrixWorld);
      const {x,z} = v;
      if (x < 108 || z < -356) continue;
      const approach = 1 - smooth(Math.abs(z - 26), 12, 65);
      const west = smooth(x, 154 - 46*approach, 181 - 48*approach);
      const east = 1 - smooth(x, quayEast + 15 + 6*Math.sin(z*.06), 412);
      const north = -265 - 91*smooth(x,167,250);
      const depth = west * east * smooth(z,north,-213);
      if (!depth) continue;
      if (foliage) {
        remove[i] = 1;
        continue;
      }
      const grade = 1 - .48*smooth(x,169,221)*(1-smooth(Math.abs(z+204),52,143));
      v.y = Math.min(0,v.y) + Math.max(0,v.y)*grade;
      v.y += (Math.min(-4,v.y) - v.y)*depth;
      // Plant only on sampled ground vertices; no floating trees on the new banks.
      if (name === 'Yamac_grass' && v.y > .7 && (x > quayEast || z < -210) && i%3===0)
        hillside.push([x,v.y-.55,z,1.1+.37*Math.sin(i)]);
      v.applyMatrix4(inverse);
      points.setXYZ(i,v.x,v.y,v.z);
    }
    if (foliage) {
      // Remove entire triangles to avoid stretched tree cards along the shore.
      const idx = geo.index, keep = [];
      for (let i=0,n=idx?.count ?? points.count; i<n; i+=3) {
        const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2;
        if (!remove[a] && !remove[b] && !remove[c]) keep.push(a,b,c);
      }
      geo.setIndex(keep);
    } else {
      points.needsUpdate = true;
      geo.computeVertexNormals();
    }
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
  });
  return hillside;
}

export async function createEgeCampusScene(THREE, { scene, renderer, camera, glbUrl, quality = null, shadowMapSize = 2048, lowQuality = false, onProgress = null, onNearDetailReady = null }) {
  let currentQuality = (quality && EGE_QUALITY_PRESETS[quality]) ? quality : ((lowQuality || (Number(shadowMapSize) || 2048) <= 1024) ? 'medium' : 'high');
  const initPreset = EGE_QUALITY_PRESETS[currentQuality];
  let shadowsEnabled = initPreset.shadowEnabled;
  let resolvedShadowSize = quality ? initPreset.shadowMapSize : Math.max(512, Math.min(2048, Number(shadowMapSize) || initPreset.shadowMapSize));
  let isLowQuality = initPreset.lowQuality || Boolean(lowQuality && !quality);
  let currentAnisotropy = initPreset.anisotropy;
  if (!getGLBDecoderPaths().meshoptPath) {
    setGLBDecoderPaths({ meshoptPath: 'vendor/decoders/meshopt/' });
  }
  void ensureLocalMeshoptDecoder();
  const root = await loadCityGLB(THREE, glbUrl, { onProgress });
  const hillside = openQuayChannel(THREE, root);
  if (renderer?.shadowMap) renderer.shadowMap.enabled = shadowsEnabled;
  const MOODS = createEgeMoods(THREE);
  const day = MOODS.day;

  scene.fog = new THREE.FogExp2(day.fog.clone(), day.fogD);
  const hasSceneEnvIntensity = 'environmentIntensity' in scene;
  // Analytic sky reflections avoid constructing an indoor PMREM for an outdoor scene.
  const shadowAuto = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  let lastShadow = -Infinity;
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
  scene.add(sun.target);
  const shadowFocusCenter = new THREE.Vector3(0, 0, 0);
  let shadowFocusSpan = 220;

  const hemi = new THREE.HemisphereLight(day.hemiS, day.hemiG, day.hemiI);
  scene.add(hemi);
  const bounceLight = new THREE.DirectionalLight(day.bounceCol, day.bounceInt);
  bounceLight.position.set(220, 140, -160);
  scene.add(bounceLight);

  const accents = [
    new THREE.PointLight('#ffe4ce', 0, 145, 1.3),
    new THREE.PointLight('#ffd08a', 0, 115, 1.3),
    new THREE.PointLight('#ffbe73', 0, 115, 1.3),
    new THREE.PointLight('#9ed8ff', 0, 110, 1.3)
  ];
  const [plazaLight] = accents;
  plazaLight.position.set(0, 40, 3);
  accents[1].position.set(-94, 42, -86);
  accents[2].position.set(108, 36, -109);
  accents[3].position.set(-145, 24, -104);
  accents.forEach((l) => scene.add(l));

  const extras = root.userData?.gltfExtras || {};
  const legacyPlazaMaterials = recolorLegacyPlaza(root);

  const seaNormal = makeSeaNormalMap(THREE);
  const solarRoughnessMap = makeSolarRoughnessMap(THREE);
  const maxGpuAniso = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 8);
  const getSolarAnisotropy = () => Math.min(maxGpuAniso, currentQuality === 'high' ? 8 : 4);
  const rotors = [];
  const trainCars = [];
  const docked = [];
  const cruisers = [];
  const flagMeshes = [];
  const flagMats = [];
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
  const night = { value: 0 };
  const seaTime = { value: 0 };
  const leafWind = { value: 1.0 };
  const surfaceDetail = { value: isLowQuality ? 0 : 1 };
  let weatherFogMult = 1.0;
  let weatherWetness = 0.0;
  const physicsControls = {
    windScale: 1.0,
    waveFreq: 1.0,
    waveAmp: 1.0,
    trainSpeed: 1.0
  };
  const foliageMaterials = new Map();
  const detailTargets = ['meydan','saat','gozlem','halka','dalga','muze','tua','lab']
    .map(preset => new THREE.Vector3(...EGE_PRESETS[preset].target));
  let closeGroves = null;
  let pendingGroves = false;
  let groveLoadFailed = false;
  let campusDisposed = false;
  let plazaLandscape = null;
  let pendingPlaza = false;
  let plazaLoadFailed = false;
  const plazaCenter = new THREE.Vector3(...EGE_PRESETS.meydan.target);
  const plazaBaseMeshes = PLAZA_BASE_MESHES.map(name => root.getObjectByName(name)).filter(Boolean);
  function updatePlazaLandscape(cam) {
    if (!cam || campusDisposed || plazaLoadFailed || !plazaBaseMeshes.length) return;
    const radius = plazaLandscape?.group.visible ? PLAZA_DETAIL_DISTANCE + 14 : PLAZA_DETAIL_DISTANCE;
    const close = plazaCenter.distanceToSquared(cam.position) < radius ** 2;
    if (plazaLandscape) {
      if (plazaLandscape.group.visible === close) return;
      plazaLandscape.group.visible = close;
      for (const mesh of plazaBaseMeshes) mesh.visible = !close;
      if (shadowsEnabled) renderer.shadowMap.needsUpdate = true;
      return;
    }
    if (!close || pendingPlaza) return;
    const atlas = foliageMaterials.keys().next().value;
    if (!atlas) return;
    pendingPlaza = true;
    void import('./campus_near_trees.js').then(({ createPlazaLandscape }) => {
      if (campusDisposed) return;
      const pavingAtlas = root.getObjectByName('Meydan Çevre Yolu')
        ?.children.find(child => child.isMesh)?.material?.map ?? null;
      plazaLandscape = createPlazaLandscape(THREE, atlas, night, pavingAtlas);
      scene.add(plazaLandscape.group);
      updatePlazaLandscape(cam);
      onNearDetailReady?.();
    }).catch(error => {
      plazaLoadFailed = true;
      console.warn('Meydan peyzajı yüklenemedi:', error);
    }).finally(() => { pendingPlaza = false; });
  }
  let lastGroveCamera = new THREE.Vector3(Infinity, Infinity, Infinity);
  const updateNearGroves = cam => {
    if (!cam || campusDisposed || groveLoadFailed) return;
    if (closeGroves) {
      if (lastGroveCamera.distanceToSquared(cam.position) < 1) return;
      lastGroveCamera.copy(cam.position);
      for (const { center, group } of closeGroves.groves) {
        const cutoff = group.visible ? 163 : 149;
        group.visible = center.distanceToSquared(cam.position) < cutoff * cutoff;
      }
      return;
    }
    if (pendingGroves || !detailTargets.some(target => target.distanceToSquared(cam.position) < 149 ** 2)) return;
    const atlas = foliageMaterials.keys().next().value;
    if (!atlas) return;
    pendingGroves = true;
    void import('./campus_near_trees.js').then(({ createNearGroves }) => {
      if (campusDisposed) return;
      closeGroves = createNearGroves(THREE, atlas, night);
      for (const { group } of closeGroves.groves) scene.add(group);
      updateNearGroves(cam);
      onNearDetailReady?.();
    }).catch(error => {
      groveLoadFailed = true;
      console.warn('Yakın plan ağaçları yüklenemedi:', error);
    }).finally(() => { pendingGroves = false; });
  };
  const domeMaterials = new Map();
  const detailedWater = { value: isLowQuality ? 0 : 1 };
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
    if (matName === 'sea' || matName === 'wavepool' || matName === 'canopy' || matName === 'headlight' || matName === 'taillight' || matName === 'flag_crest') return true;
    if (matName === 'grass' || matName === 'rock' || matName === 'solar') return true;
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

  // Keep the foundation, landscaping and animated antenna. Exclude old façades from batching.
  if (typeof document !== 'undefined' && root.getObjectByName('TUA_Anten')) {
    const replaced = root.children.filter(obj => /^Türkiye Uzay Ajansı_(curtain|solar|sign1|plain|grain)$/.test(obj.name));
    for (const obj of replaced) root.remove(obj);
  }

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
          if (THREE.ShaderMaterial) {
            const isCrest = ch.material?.name === 'grain';
            // Dedicated cloth-fold shader avoids ACES whiteout from nearby plaza point lights at night
            const fm = createFlagMaterial(THREE, isCrest, day);
            ch.material = fm.mat;
            flagMats.push(fm);
          }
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
      let mat = obj.material;
      if (dome && obj.parent === dome && mat?.isMeshStandardMaterial) {
        let copper = domeMaterials.get(mat);
        if (!copper) {
          copper = mat.clone();
          copper.roughness = .46;
          copper.onBeforeCompile = shader => {
            shader.uniforms.uCopperSky = sky.uniforms.uHoriz;
            shader.uniforms.uCampusNight = night;
            shader.vertexShader = 'varying vec3 vDomePosition;\n' + shader.vertexShader.replace(
              '#include <begin_vertex>', '#include <begin_vertex>\n vDomePosition = position;'
            );
            shader.fragmentShader = 'varying vec3 vDomePosition; uniform vec3 uCopperSky; uniform float uCampusNight;\n' + shader.fragmentShader;
            shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
              float copperMask = smoothstep(.021,.085,diffuseColor.r-diffuseColor.b);
              float angle = atan(vDomePosition.z,vDomePosition.x);
              float band = .5+.5*sin(angle*13. + vDomePosition.y*.12);
              float tarnish = .5+.5*sin(dot(vDomePosition,vec3(2.03,2.83,-1.09)));
              float grazing = pow(clamp(1.-abs(dot(normalize(normal),normalize(vViewPosition))), 0.0, 1.0), 2.);
              vec3 copperLight = vec3(.26,.14,.072)*(.4+.6*band) + uCopperSky*.12;
              outgoingLight *= mix(1.,.89+.12*band+.07*tarnish,copperMask);
              outgoingLight += copperLight*grazing*copperMask*(1.-.93*uCampusNight);
              #include <opaque_fragment>
            `);
          };
          domeMaterials.set(mat, copper);
        }
        mat = obj.material = copper;
      }
      const matName = mat && mat.name;

      if (matName === 'leaf') {
        let leafMat = foliageMaterials.get(mat.map);
        if (!leafMat) {
          leafMat = new THREE.MeshBasicMaterial({
            map: mat.map,
            alphaTest: 0.62,
            side: THREE.DoubleSide,
            vertexColors: true
          });
          leafMat.name = 'leaf';
          leafMat.onBeforeCompile = shader => {
            shader.uniforms.uCampusNight = night;
            shader.uniforms.uLeafTime = seaTime;
            shader.uniforms.uLeafWind = leafWind;
            shader.vertexShader = 'uniform float uLeafTime; uniform float uLeafWind; varying vec3 vFoliageWorld;\n' + shader.vertexShader.replace(
              '#include <begin_vertex>',
              `#include <begin_vertex>
               vec3 fWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
               float swayAmp = clamp((fWorld.y - 3.6) * 0.032, 0.0, 0.24) * uLeafWind;
               float swayPhase = uLeafTime * (1.45 + 0.45 * min(2.2, uLeafWind)) + fWorld.x * 0.19 + fWorld.z * 0.17;
               transformed.x += sin(swayPhase) * swayAmp;
               transformed.z += cos(swayPhase * 0.83) * swayAmp * 0.72;
               vFoliageWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`
            );
            shader.fragmentShader = 'uniform float uCampusNight; varying vec3 vFoliageWorld;\n' + shader.fragmentShader;
            shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
              #include <map_fragment>
              vec3 green = diffuseColor.rgb;
              float value = dot(green, vec3(.299,.587,.114));
              float grove = .5+.29*sin(dot(vFoliageWorld.xz,vec2(.073,.063)))+
                .21*sin(dot(vFoliageWorld.xz,vec2(-.159,.132)));
              vec3 foliage = mix(vec3(.87,.98,.86),vec3(1.13,1.04,.84),grove);
              diffuseColor.rgb = mix(vec3(value),green,.83)*foliage*(.87+.2*smoothstep(.04,.28,value));
              diffuseColor.rgb *= mix(vec3(1.),vec3(.075,.12,.22),uCampusNight);
            `);
          };
          foliageMaterials.set(mat.map, leafMat);
        }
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
      obj.receiveShadow = matName !== 'headlight' && matName !== 'taillight' && matName !== 'flag_cloth' && matName !== 'flag_crest';
      const meshTris = countGeoTris(geo);
      sceneMeshes.push({ obj, geo, baseMat: mat, matName, isLeaf: false, tris: meshTris });
      if (skipShadow) { shadowSkipped += 1; shadowSkippedTriangles += meshTris; }
      else { shadowCasters += 1; shadowTriangles += meshTris; }

      if (mat?.map) mat.map.anisotropy = matName === 'solar' ? getSolarAnisotropy() : currentAnisotropy;
      let baseEnv = 1.0;
      if (matName === RED_PLAZA_WATER) {
        mat.onBeforeCompile = shader => {
          shader.uniforms.uBasinTime = seaTime;
          shader.uniforms.uBasinSky = sky.uniforms.uHoriz;
          shader.vertexShader = 'varying vec2 vBasin;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>', '#include <begin_vertex>\n vBasin = (modelMatrix * vec4(position,1.)).xz;'
          );
          shader.fragmentShader = 'varying vec2 vBasin; uniform float uBasinTime; uniform vec3 uBasinSky;\n' + shader.fragmentShader;
          shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
            float wave = sin(dot(vBasin,vec2(3.47,4.01))+.71*uBasinTime) *
              sin(dot(vBasin,vec2(-4.24,2.33))+.37*uBasinTime);
            float graze = 1. - abs(dot(normal,normalize(vViewPosition)));
            outgoingLight = mix(outgoingLight*(.96+.072*wave),uBasinSky,.026+.08*graze*graze);
            #include <opaque_fragment>
          `);
        };
      } else if (matName === 'sea') {
        seaMat = mat;
        // Keep the shallow-water tint anchored to the shore. Move only the waves.
        mat.onBeforeCompile = (shader) => {
          shader.uniforms.uOceanTime = seaTime;
          shader.uniforms.uOceanSky = sky.uniforms.uHoriz;
          shader.uniforms.uOceanDetail = detailedWater;
          shader.uniforms.uOceanSun = sky.uniforms.uSunDir;
          shader.uniforms.uOceanGlint = sky.uniforms.uSunCol;
          shader.fragmentShader = 'uniform vec3 uOceanSky,uOceanSun,uOceanGlint; uniform float uOceanTime, uOceanDetail;\n' + shader.fragmentShader;
          shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
            #if defined(USE_MAP) && defined(USE_NORMALMAP)
              vec2 uvSea = vNormalMapUv;
              vec2 rippleUv = vNormalMapUv * vec2(2.86, 1.68) + uOceanTime*vec2(.015,-.026);
              vec2 flow = texture2D(normalMap, uvSea).rg - .5;
              float chop = flow.x + flow.y*.44;
              if (uOceanDetail > .5) {
                vec2 crossSea = mat2(.84,.54,-.54,.84)*uvSea * vec2(1.87,2.61) + flow*.17 + vec2(.034,-.056)*uOceanTime;
                chop += (texture2D(normalMap,crossSea).g - .5)*.82;
                vec2 ripple = texture2D(normalMap,rippleUv+flow*.32).rg-.5;
                chop += ripple.x*1.35 + ripple.y*.83;
              }
              vec2 km = (vMapUv-.5)*382.;
              float farWater = smoothstep(162.,200.,max(abs(km.x),abs(km.y)));
              vec2 windBands = mat2(.94,-.34,.34,.94)*km;
              float offshore = texture2D(normalMap,windBands*vec2(.010,.054)+uOceanTime*vec2(.007,-.004)).g;
              vec3 deep = mix(vec3(.014,.092,.151),vec3(.026,.137,.197),offshore) * diffuse;
              diffuseColor.rgb = mix(texture2D(map,km/400.+.5+flow*.002).rgb*diffuse,deep,farWater);
              float fine = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
              chop += (fine-.5)*.162;
              diffuseColor.rgb *= vec3(.72,.765,.755) * (1. + .95*chop);
              diffuseColor.rgb += diffuse * vec3(.32,.39,.43) * smoothstep(.23,.54,chop);
            #else
              #include <map_fragment>
            #endif
          `).replace('#include <opaque_fragment>', `
            float ndv = clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0);
            float fresnel = 0.03 + 0.97 * pow(1.0 - ndv, 4.2);
            float grazing = pow(1.0 - ndv, 2.6);
            vec3 reflection = reflect(-normalize(vViewPosition), normalize(normal));
            vec3 sunView = normalize(mat3(viewMatrix) * uOceanSun);
            float sunDot = max(0., dot(reflection, sunView));
            float sunBroad = pow(sunDot, 24.);
            float sunTrail = pow(sunDot, 140.);
            float sunSpark = pow(sunDot, 520.);
            outgoingLight = mix(outgoingLight, uOceanSky, 0.03 + 0.34 * fresnel);
            outgoingLight += uOceanGlint * (sunBroad * (.16 + .32 * grazing) + sunTrail * (.32 + .68 * fresnel) + sunSpark * .92);
            outgoingLight = mix(outgoingLight, uOceanSky, smoothstep(720., 1350., length(vViewPosition.xz)) * .82);
            #include <opaque_fragment>
          `);
        };
        mat.normalMap = seaNormal;
        mat.metalness = .035;
        mat.normalScale = new THREE.Vector2(0.38, 0.41);
        baseEnv = 1.15;
        mat.envMapIntensity = baseEnv;
        mat.needsUpdate = true;
      } else if (matName === 'fenestra' || matName === 'curtain' || matName === 'glass') {
        baseEnv = 0.72;
        mat.envMapIntensity = baseEnv;
        glassMats.add(mat);
        mat.roughness = matName === 'glass' ? .21 : .29;
        if (matName !== 'glass') {
          mat.onBeforeCompile = (shader) => {
            shader.uniforms.uCampusNight = night;
            shader.vertexShader = 'varying vec3 vFacade;\n' + shader.vertexShader.replace(
              '#include <begin_vertex>', '#include <begin_vertex>\n vFacade = (modelMatrix * vec4(position,1.)).xyz;'
            );
            shader.fragmentShader = 'varying vec3 vFacade; uniform float uCampusNight;\n' + shader.fragmentShader;
            shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
              #include <color_fragment>
              #ifdef USE_MAP
                float facadeNear = 1. - smoothstep(62.,153.,length(vViewPosition));
                if (facadeNear > .01) {
                  vec2 pane = fract(vMapUv*vec2(8.,4.));
                  vec2 frameEdge = min(pane,1.-pane);
                  float sash = 1.-smoothstep(.012,.028,abs(pane.x-.5));
                  float sill = 1.-smoothstep(.014,.039,abs(pane.y-.84));
                  float jamb = 1.-smoothstep(.017,.047,min(frameEdge.x,frameEdge.y));
                  float frameMask = max(jamb,max(sash,sill*.66));
                  float shade = .86 + .14*smoothstep(.06,.18,pane.y)*smoothstep(.035,.13,frameEdge.x);
                  float curtain = smoothstep(.71,.87,pane.y)*(.4+.6*sin(pane.x*31.4)*sin(pane.x*31.4));
                  diffuseColor.rgb *= mix(1.,shade,facadeNear);
                  diffuseColor.rgb = mix(diffuseColor.rgb,diffuseColor.rgb+vec3(.034,.033,.029),curtain*.32*facadeNear);
                  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.074,.089,.099),frameMask*facadeNear*.68);
                }
              #endif
            `).replace('#include <emissivemap_fragment>',  `
              #include <emissivemap_fragment>
              vec3 cell = floor(vFacade / vec3(4.6,3.9,4.6));
              float room = fract(sin(dot(cell, vec3(12.9898,78.233,37.719))) * 43758.5453);
              totalEmissiveRadiance *= mix(.029,.98,step(.44,room)) * (.52+.48*room);
              totalEmissiveRadiance *= mix(vec3(.69,.85,1.3),vec3(1.,.84,.65),room);
            `).replace('#include <opaque_fragment>', `
              vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
              float sky = smoothstep(-.04,.6,ray.y);
              float edge = 1. - abs(dot(normal,normalize(vViewPosition)));
              vec3 tint = mix(vec3(.025,.061,.055),vec3(.26,.46,.64), sky);
              outgoingLight = mix(outgoingLight,tint,(.18+.41*edge*edge)*(1.-.92*uCampusNight));
              #include <opaque_fragment>
            `);
          };
        }
      } else if (matName === 'solar') {
        // Anti-reflective monocrystalline finish: dampens indoor RoomEnvironment glare, moire & coplanar roof flicker
        baseEnv = 0.08;
        if (mat.roughnessMap !== solarRoughnessMap) {
          const solarAniso = getSolarAnisotropy();
          solarRoughnessMap.anisotropy = solarAniso;
          if (mat.color?.set) mat.color.set('#b0bacc');
          mat.roughness = 1.0;
          mat.roughnessMap = solarRoughnessMap;
          mat.metalness = 0.06;
          mat.envMapIntensity = baseEnv;
          mat.polygonOffset = true;
          mat.polygonOffsetFactor = -2;
          mat.polygonOffsetUnits = -2;
          if (mat.map) {
            mat.map.anisotropy = solarAniso;
            if (THREE.LinearMipmapLinearFilter) mat.map.minFilter = THREE.LinearMipmapLinearFilter;
            if (THREE.LinearFilter) mat.map.magFilter = THREE.LinearFilter;
            mat.map.needsUpdate = true;
          }
          mat.needsUpdate = true;
        }
      } else if (matName === 'metal') {
        baseEnv = 1.0;
        mat.envMapIntensity = baseEnv;
      } else if (matName === 'canopy') {
        mat.depthWrite = false;
        baseEnv = 1.45;
        mat.envMapIntensity = baseEnv;
      } else if (matName === 'wavepool') {
        mat.onBeforeCompile = shader => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
            #include <color_fragment>
            float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
            float crest = smoothstep(.24,.85,diffuseColor.r);
            diffuseColor.rgb *= .82 + .28*grain;
            diffuseColor.rgb += vec3(.76,.87,.95)*crest*smoothstep(.45,.9,grain);
          `);
        };
        mat.roughness = 0.24;
        mat.metalness = 0.08;
        baseEnv = 1.1;
        mat.envMapIntensity = baseEnv;
      } else if (mat && typeof mat.envMapIntensity === 'number') {
        baseEnv = mat.envMapIntensity;
      }
      if (mat?.map && ['grass', 'stone', 'grain', 'rock'].includes(matName)) {
        const rock = matName === 'rock';
        const ashlar = matName === 'stone';
        const grass = matName === 'grass';
        mat.onBeforeCompile = shader => {
          shader.uniforms.uSurfaceDetail = surfaceDetail;
          shader.vertexShader = 'varying vec3 vCampusSurface;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\n vCampusSurface = (modelMatrix * vec4(position,1.)).xyz;'
          );
          shader.fragmentShader = 'varying vec3 vCampusSurface; uniform float uSurfaceDetail;\n' + shader.fragmentShader;
          shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
            #include <map_fragment>
            float grainDetail = .5;
            #ifdef USE_MAP
              vec3 surfaceTint = diffuse;
              vec3 surface = vCampusSurface;
              vec3 surfaceAxis = normalize(abs(cross(dFdx(surface),dFdy(surface))) + 1e-6);
              ${rock ? `
                vec3 weights = pow(max(surfaceAxis, vec3(1e-4)), vec3(4.));
                weights /= weights.x+weights.y+weights.z;
                vec3 rockColor = texture2D(map,surface.zy*.18).rgb*weights.x +
                  texture2D(map,surface.xz*.18).rgb*weights.y +
                  texture2D(map,surface.xy*.18).rgb*weights.z;
                diffuseColor.rgb = surfaceTint*rockColor;
              ` : `
                if (surfaceAxis.y > .93) {
                  diffuseColor.rgb = surfaceTint*texture2D(map,surface.xz*.124).rgb;
                }
                ${ashlar ? `
                  float nearStone = 1.-smoothstep(68.,148.,length(vViewPosition));
                  if (nearStone > .01) {
                    vec3 facing = pow(max(surfaceAxis, vec3(1e-4)), vec3(5.));
                    facing /= facing.x+facing.y+facing.z;
                    vec3 masonryTint = texture2D(map,surface.zy*.21).rgb*facing.x+
                      texture2D(map,surface.xz*.21).rgb*facing.y+
                      texture2D(map,surface.xy*.21).rgb*facing.z;
                    diffuseColor.rgb = mix(diffuseColor.rgb,surfaceTint*masonryTint,nearStone*.88);
                  }
                ` : ''}

              `}
              if (uSurfaceDetail > .5) {
                vec2 fineUV = (surfaceAxis.y > .76 ? surface.xz : surfaceAxis.x > surfaceAxis.z ? surface.zy : surface.xy) * .67;
                vec3 fineColor = texture2D(map,fineUV).rgb;
                grainDetail = dot(fineColor,vec3(.2126,.7152,.0722));
                diffuseColor.rgb *= .84+.29*grainDetail;
              }
              ${ashlar ? `
                float wallNear = 1.-smoothstep(53.,142.,length(vViewPosition));
                if (wallNear > .01) {
                  float around = surfaceAxis.x > surfaceAxis.z ? surface.z : surface.x;
                  float course = surface.y / .45;
                  vec2 brickCell = vec2(around / 1.16 + mod(floor(course),2.)*.5,course);
                  vec2 seam = min(fract(brickCell),1.-fract(brickCell));
                  vec2 aa = max(fwidth(brickCell),vec2(.001));
                  vec2 line = 1.-smoothstep(vec2(.009,.018),vec2(.009,.018)+aa,seam);
                  float mortar = max(line.x,line.y) * (1.-smoothstep(.1,.29,surfaceAxis.y));
                  float block = sin(dot(floor(brickCell),vec2(12.91,4.13)));
                  diffuseColor.rgb *= 1.-wallNear*(.18*mortar+.047*block*(1.-surfaceAxis.y));
                  grainDetail *= 1.-mortar*.42*wallNear;
                }
              ` : ''}
              float surfaceVariation = .5+.29*sin(dot(surface,vec3(.18,.27,.15)))+
                .21*sin(dot(surface,vec3(-.47,.11,.41)));
              diffuseColor.rgb *= mix(${grass ? 'vec3(.79,.88,.73),vec3(1.15,1.09,.90)' : 'vec3(.86,.91,.95),vec3(1.06,1.025,.96)'},surfaceVariation);
            #endif
          `).replace('#include <normal_fragment_maps>', `
            #include <normal_fragment_maps>
            if (uSurfaceDetail > .5) {
              vec3 dx = dFdx(vViewPosition);
              vec3 dy = dFdy(vViewPosition);
              vec3 sx = cross(dy,normal);
              vec3 sy = cross(normal,dx);
              float det = dot(dx,sx);
              vec3 relief = (dFdx(grainDetail)*sx+dFdy(grainDetail)*sy)*sign(det);
              normal = normalize(max(abs(det),1e-7)*normal + relief*${rock ? '.10' : grass ? '.055' : '.038'});
            }
          `);
        };
        mat.customProgramCacheKey = () => 'campus-surface-' + matName;
      }
      if (mat && typeof mat.envMapIntensity === 'number' && !envMats.has(mat)) {
        envMats.set(mat, baseEnv);
      }
    }
  });

  rotors.sort((a, b) => a.name.localeCompare(b.name));
  trainCars.sort((a, b) => a.name.localeCompare(b.name));
  cruisers.sort((a, b) => a.name.localeCompare(b.name));
  const ty100Exterior = typeof document !== 'undefined' ? buildTy100Exterior(THREE) : null;
  if (ty100Exterior) root.add(ty100Exterior.group);
  const tuaExterior = typeof document !== 'undefined' && tuaDish ? buildTuaExterior(THREE) : null;
  if (tuaExterior) root.add(tuaExterior.group);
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
  let supply=1;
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
    bounceCol: day.bounceCol.clone(),
    bounceInt: day.bounceInt,
    envI: day.envI,
    exp: day.exp,
    winEm: day.winEm.clone(),
    winInt: day.winInt,
    accent: day.accent,
    stars: day.stars,
    seaCol: day.seaCol.clone(),
    seaR: day.seaR,
    flagMult: day.flagMult,
    flagTint: day.flagTint.clone(),
    flagNight: day.flagNight
  };

  let sunHour = null;
  const daylight = MOODS.day.sunPos.clone();
  const dusklight = MOODS.dusk.sunPos.clone();
  const nightlight = MOODS.night.sunPos.clone();
  function setSunHour(hour) {
    if (hour === sunHour) return;
    sunHour = hour;
    if (hour == null) {
      MOODS.day.sunPos.copy(daylight);
      MOODS.dusk.sunPos.copy(dusklight);
      MOODS.night.sunPos.copy(nightlight);
    } else {
      const h = ((Number(hour) % 24) + 24) % 24;
      const angle = (h - 6) * Math.PI / 12;
      const sx = 310 * Math.cos(angle);
      const sy = Math.max(26, 310 * Math.sin(angle));
      MOODS.day.sunPos.set(sx, sy, 120);
      MOODS.dusk.sunPos.set(sx, Math.max(26, sy * 0.72), 145);
      const moonAngle = ((h >= 18 ? h - 18 : h + 6) / 12) * Math.PI;
      MOODS.night.sunPos.set(240 * Math.cos(moonAngle), Math.max(68, 240 * Math.sin(moonAngle)), -140);
    }
    moodSettled = false;
  }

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
    curMood.bounceCol.lerp(m.bounceCol, alpha);
    curMood.bounceInt += (m.bounceInt - curMood.bounceInt) * alpha;
    curMood.envI += (m.envI - curMood.envI) * alpha;
    curMood.exp += (m.exp - curMood.exp) * alpha;
    curMood.winEm.lerp(m.winEm, alpha);
    curMood.winInt += (m.winInt - curMood.winInt) * alpha;
    curMood.accent += (m.accent - curMood.accent) * alpha;
    curMood.stars += (m.stars - curMood.stars) * alpha;
    curMood.seaCol.lerp(m.seaCol, alpha);
    curMood.seaR += (m.seaR - curMood.seaR) * alpha;
    curMood.flagMult += (m.flagMult - curMood.flagMult) * alpha;
    curMood.flagTint.lerp(m.flagTint, alpha);
    curMood.flagNight += (m.flagNight - curMood.flagNight) * alpha;

    sky.uniforms.uZenith.value.copy(curMood.zenith);
    sky.uniforms.uMid.value.copy(curMood.mid);
    sky.uniforms.uHoriz.value.copy(curMood.horiz);
    sky.uniforms.uSunDir.value.copy(curMood.sunPos).normalize();
    sky.uniforms.uSunCol.value.copy(curMood.sunCol);
    sky.uniforms.uStars.value = curMood.stars;
    if (scene.fog) {
      scene.fog.color.copy(curMood.fog);
      scene.fog.density = curMood.fogD * weatherFogMult;
    }
    sun.color.copy(curMood.sunCol);
    sun.intensity = curMood.sunInt * (1 - weatherWetness * 0.22);
    sun.position.copy(curMood.sunPos).add(shadowFocusCenter);
    sun.target.position.copy(shadowFocusCenter);
    sun.target.updateMatrixWorld();
    if (shadowsEnabled) renderer.shadowMap.needsUpdate = true;
    hemi.color.copy(curMood.hemiS);
    hemi.groundColor.copy(curMood.hemiG);
    hemi.intensity = curMood.hemiI;
    bounceLight.color.copy(curMood.bounceCol);
    bounceLight.intensity = curMood.bounceInt * (1 - weatherWetness * 0.18);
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
      gm.emissiveIntensity = curMood.winInt * (0.15 + 0.85*supply);
    }
    for (const light of accents) light.intensity = curMood.accent * (0.15 + 0.85*supply) * (light === plazaLight ? 175 : 140);
    const flagGlow = Math.max(0, Math.min(1, curMood.accent / 3.4));
    for (const fm of flagMats) {
      fm.uniforms.uMult.value = curMood.flagMult;
      fm.uniforms.uTint.value.copy(curMood.flagTint);
      fm.uniforms.uNight.value = curMood.flagNight;
      fm.uniforms.uFogColor.value.copy(curMood.fog);
      fm.uniforms.uFogDensity.value = curMood.fogD;
    }
    night.value = curMood.flagNight;
    ty100Exterior?.setGlow?.(flagGlow);
    tuaExterior?.setGlow(flagGlow);
    if (seaMat) {
      seaMat.color.copy(curMood.seaCol);
      seaMat.roughness = Math.max(0.08, curMood.seaR - weatherWetness * 0.09);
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
      const prevCompile = baseMat.onBeforeCompile;
      hiMat.onBeforeCompile = (shader, ren) => {
        if (typeof prevCompile === 'function') prevCompile(shader, ren);
        shader.uniforms.uHoverTime = seaTime;
        shader.uniforms.uHoverDark = night;
        shader.fragmentShader = 'uniform float uHoverTime; uniform float uHoverDark;\n' + shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `float hoverFresnel = pow(clamp(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.8);
           vec3 hoverRimCol = mix(vec3(0.95, 0.97, 1.0), vec3(1.0, 0.92, 0.74), uHoverDark);
           outgoingLight += hoverRimCol * hoverFresnel * 0.14;
           #include <opaque_fragment>`
        );
      };
      hiMat.customProgramCacheKey = () => `hover_rim_${baseMat.customProgramCacheKey?.() || baseMat.name || 'std'}`;
      const isDark = moodTarget !== 'day';
      hiMat.emissive.set(isDark ? '#ffe4b5' : '#e2e8f0');
      hiMat.emissiveIntensity = isDark ? 0.08 : 0.05;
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
    if (!preset || nextLevel === currentQuality) return currentQuality;
    const prevShadows = shadowsEnabled;
    const prevSize = resolvedShadowSize;
    const prevAniso = currentAnisotropy;
    currentQuality = nextLevel;
    shadowsEnabled = preset.shadowEnabled;
    resolvedShadowSize = preset.shadowMapSize;
    isLowQuality = preset.lowQuality;
    detailedWater.value = isLowQuality ? 0 : 1;
    surfaceDetail.value = detailedWater.value;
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
          const targetAniso = item.matName === 'solar' ? getSolarAnisotropy() : currentAnisotropy;
          mat.map.anisotropy = targetAniso;
          mat.map.needsUpdate = true;
          if (item.matName === 'solar' && mat.roughnessMap) {
            mat.roughnessMap.anisotropy = targetAniso;
            mat.roughnessMap.needsUpdate = true;
          }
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
  const trainBaseOffset = track ? track.length * 0.277 : 0;
  const before = new THREE.Vector3(), after = new THREE.Vector3();
  let bend = 0;
  let trainDistance = trainBaseOffset;
  let lastStepT = 0;
  const trainLeadPos = new THREE.Vector3();
  const trainLeadTan = new THREE.Vector3(1, 0, 0);
  let flagTime = 0;
  let lastWindEff = 1.0;
  const cameraFrustum = new THREE.Frustum();
  const viewProjection = new THREE.Matrix4();
  const poolBounds = waveMesh ? new THREE.Box3().setFromObject(waveMesh).expandByScalar(3) : null;
  const poolUV = waveMesh?.geometry.attributes.uv;
  const poolEnvelope = poolUV ? Float32Array.from({ length: poolUV.count }, (_, i) => {
    const u = poolUV.getX(i);
    return Math.sin(Math.min(1, u * 4.5) * Math.PI * .5) * (1 - Math.pow(u, 5));
  }) : null;

  function poolIsVisible() {
    if (!camera || !poolBounds) return true;
    camera.updateMatrixWorld();
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    return cameraFrustum.setFromProjectionMatrix(viewProjection).intersectsBox(poolBounds);
  }

  function focusShadowTarget(centerArrOrVec, span = 220) {
    if (!shadowsEnabled) return;
    const clampedSpan = Math.max(70, Math.min(240, Number(span) || 220));
    const cx = centerArrOrVec ? (Array.isArray(centerArrOrVec) ? centerArrOrVec[0] : centerArrOrVec.x) : 0;
    const cz = centerArrOrVec ? (Array.isArray(centerArrOrVec) ? centerArrOrVec[2] : centerArrOrVec.z) : 0;
    const tx = Math.max(-140, Math.min(quayEast, Number.isFinite(cx) ? cx : 0));
    const tz = Math.max(-200, Math.min(155, Number.isFinite(cz) ? cz : 0));
    if (
      Math.abs(tx - shadowFocusCenter.x) < 4
      && Math.abs(tz - shadowFocusCenter.z) < 4
      && Math.abs(clampedSpan - shadowFocusSpan) < 8
    ) return;
    shadowFocusCenter.set(tx, 0, tz);
    shadowFocusSpan = clampedSpan;
    sun.shadow.camera.left = -clampedSpan;
    sun.shadow.camera.right = clampedSpan;
    sun.shadow.camera.top = clampedSpan;
    sun.shadow.camera.bottom = -clampedSpan;
    sun.shadow.camera.updateProjectionMatrix();
    sun.position.copy(curMood.sunPos).add(shadowFocusCenter);
    sun.target.position.copy(shadowFocusCenter);
    sun.target.updateMatrixWorld();
    renderer.shadowMap.needsUpdate = true;
  }

  function setWeatherVisuals(mode = 'clear') {
    const nextFog = mode === 'fog' ? 5.0 : (mode === 'rain' ? 2.6 : (mode === 'wind' ? 1.25 : 1.0));
    const nextWet = mode === 'rain' ? 1.0 : (mode === 'fog' ? 0.35 : 0.0);
    weatherFogMult = nextFog;
    weatherWetness = nextWet;
    moodSettled = false;
    if (scene.fog) scene.fog.density = curMood.fogD * weatherFogMult;
    if (seaMat) seaMat.roughness = Math.max(0.08, curMood.seaR - weatherWetness * 0.09);
  }

  function setPhysicsControls(partial = {}) {
    if (Number.isFinite(partial.windScale)) physicsControls.windScale = Math.max(0, Math.min(5, partial.windScale));
    if (Number.isFinite(partial.waveFreq)) physicsControls.waveFreq = Math.max(0.4, Math.min(2.4, partial.waveFreq));
    if (Number.isFinite(partial.waveAmp)) physicsControls.waveAmp = Math.max(0.3, Math.min(2.0, partial.waveAmp));
    if (Number.isFinite(partial.trainSpeed)) physicsControls.trainSpeed = Math.max(0.0, Math.min(2.5, partial.trainSpeed));
    return { ...physicsControls };
  }


  let airDensity=1.225;
  function stepScene(t, windMult = 1, power=1,density=1.225,direction=1) {
    airDensity=density;
    if (Math.abs(supply-power) > 0.001) moodSettled = false;
    supply=power;
    // Camera motion alone does not change a directional shadow map.
    if (shadowsEnabled && (t < lastShadow || t - lastShadow >= (isLowQuality ? .24 : .105))) {
      renderer.shadowMap.needsUpdate = true;
      lastShadow = t;
    }
    const stepDt = Math.max(0, Math.min(0.1, t - lastStepT));
    lastStepT = t;
    const effWind = Math.max(0, Math.min(25 / 7.2, windMult * physicsControls.windScale));
    lastWindEff = effWind;
    leafWind.value = effWind * direction;
    flagTime = t;
    stepFrame += 1;
    const updateDynamicNormals = !isLowQuality || (stepFrame & 1) === 1;
    const rotorSpeed = turbineKW(+(7.2*effWind).toFixed(1),airDensity)>0 ? Math.min(1.4,effWind) : 0;
    for (let i = 0; i < rotors.length; i++) {
      rotors[i].rotation.z -= stepDt * (1.28 + i * 0.13) * rotorSpeed;
    }
    if (track && trainCars.length) {
      trainDistance += stepDt * 14.5 * physicsControls.trainSpeed * supply;
      for (let i = 0; i < trainCars.length; i++) {
        const s = trainDistance - (trainCars.length - 1 - i) * carSpacing;
        track.sample(s, tmpPos, tmpTan);
        const car = trainCars[i];
        car.position.copy(tmpPos);
        tmpLook.subVectors(tmpPos, tmpTan);
        car.lookAt(tmpLook);
        if (i === trainCars.length - 1) {
          trainLeadPos.copy(tmpPos);
          trainLeadTan.copy(tmpTan).normalize();
          track.sample(s - 5, before, tmpTan);
          track.sample(s + 5, after, tmpTan);
          bend = curvature(before, trainLeadPos, after);
        }
      }
    }
    const flagGust = 0.88 + 0.18 * Math.sin(t * 1.15) + 0.08 * Math.sin(t * 2.35);
    if (flagMats.length) {
      // GPU vertex shader drives cloth displacement + exact analytic normals (zero per-frame CPU vertex loop)
      for (let i = 0; i < flagMats.length; i++) {
        const u = flagMats[i].uniforms;
        u.uTime.value = t;
        u.uWind.value = effWind;
        u.uGust.value = flagGust;
      }
    }
    if (dome) dome.rotation.y = Math.sin(t * 0.15) * 0.58;
    if (tuaDish) tuaDish.rotation.y = Math.sin(t * 0.22 + 0.8) * 0.35;

    if (waveMesh && (t === 0 || poolIsVisible())) {
      const pAttr = waveMesh.geometry.attributes.position;
      const uvAttr = waveMesh.geometry.attributes.uv;
      const cAttr = waveMesh.geometry.attributes.color;
      if (pAttr && uvAttr && cAttr) {
        const wFreq = physicsControls.waveFreq;
        const wAmp = physicsControls.waveAmp;
        const scaleC = cAttr.normalized ? 1 : (cAttr.array instanceof Uint8Array ? 255 : 1);
        for (let i = 0; i < pAttr.count; i++) {
          const u = uvAttr.getX(i);
          const v = uvAttr.getY(i);
          const env = poolEnvelope[i];
          const phase = u * (27.5 * wFreq) - t * (3.2 * wFreq) + 0.42 * Math.sin(v * 10.5 + t * 0.7) + 0.14 * Math.sin(v * 23 - u * 8);
          const s = Math.sin(phase);
          const crest = Math.pow((s + 1) * 0.5, 3.6) * env;
          const ripple = Math.sin(phase * 2.0 + v * 7.0) * 0.045;
          pAttr.setY(i, 3.24 + (crest * 0.78 + ripple) * wAmp);

          const shore = Math.max(0, (u - 0.84) / 0.16);
          const foam = Math.min(1, Math.pow(Math.max(0, crest * wAmp - 0.30) / 0.62, 1.5) + shore * (0.45 + 0.35 * Math.sin(t * 2.6 + v * 9)));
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
    seaTime.value = t;
    if (sky.uniforms.uTime) sky.uniforms.uTime.value = t;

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
    updateNearGroves(cam);
    updatePlazaLandscape(cam);
    if (!flagObj || !cam) return;
    const dx = cam.position.x - flagObj.position.x;
    const dz = cam.position.z - flagObj.position.z;
    // Slight oblique angle + gentle wind sway so Z-axis cloth folds stay legible against telephoto FOV
    const sway = 0.24 + Math.sin(flagTime * 0.95) * 0.08;
    flagObj.rotation.y = Math.atan2(dx, dz) + sway;
  }

  function findLandmark(obj) {
    let cur = obj;
    while (cur && cur !== root) {
      const target = resolveCampusLandmark(cur.name, cur.userData?.campusId);
      if (target && !(target.cityId === 'ty100' && cur.name?.startsWith('Iskele'))) return target;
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
    coastPlants: {atlas:foliageMaterials.keys().next().value, night, hillside},
    setMood,
    applyMood,
    stepScene,
    setSunHour,
    updateFlagFacing,
    findLandmark,
    pickFromRay,
    setQuality,
    setHoveredLandmark,
    focusShadowTarget,
    setWeatherVisuals,
    setPhysicsControls,
    getPhysicsControls: () => ({ ...physicsControls }),
    getQuality: () => currentQuality,
    getTrainLeadCar: () => trainCars[trainCars.length - 1] || trainCars[0] || null,
    sampleTrack: (s, outPos, outTan) => (track ? track.sample(s, outPos, outTan) : null),
    getTrainTelemetry: () => ({
      speedMs: +(14.5 * physicsControls.trainSpeed * supply).toFixed(1),
      speedFactor: physicsControls.trainSpeed,
      distance: trainDistance,
      curvature: bend,
      acceleration: Math.abs(bend) * (14.5 * physicsControls.trainSpeed * supply) ** 2,
      trackLength: track ? track.length : 0,
      pos: trainLeadPos,
      tangent: trainLeadTan
    }),
    getWindTelemetry: () => {
      const windMs = +(7.2 * lastWindEff).toFixed(1);
      const perTurbineKw = turbineKW(windMs,airDensity);
      const rotorCount = Math.max(1, rotors.length);
      return {
        windMs,
        rotorCount,
        totalMw: +((perTurbineKw * rotorCount) / 1000).toFixed(2)
      };
    },
    getRotorPositions: () => rotors.map((r) => {
      const p = new THREE.Vector3();
      r.getWorldPosition(p);
      return p;
    }),
    getCruiser: (i = 0) => cruisers[i] || null,
    getCruiserCount: () => cruisers.length,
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
      hoverGroupCount: landmarkMeshGroups.size,
      plazaLandscapeVisible: plazaLandscape?.group.visible ?? false,
      visibleGroves: closeGroves?.groves.filter(({ group }) => group.visible).length ?? 0
    }),
    dispose() {
      campusDisposed = true;
      closeGroves?.dispose();
      plazaLandscape?.dispose();
      for (const material of legacyPlazaMaterials) material.dispose();
      setHoveredLandmark(null);
      for (const hiMat of highlightMats.values()) hiMat.dispose?.();
      highlightMats.clear();
      seaNormal.dispose();
      solarRoughnessMap.dispose();
      for (const fm of flagMats) fm.mat.dispose?.();
      flagMats.length = 0;
      ty100Exterior?.dispose?.();
      tuaExterior?.dispose();
      renderer.shadowMap.autoUpdate = shadowAuto;
      scene.remove(root, sky.mesh, sun, sun.target, hemi, bounceLight, ...accents);
      sun.shadow.dispose();
      for (const mat of foliageMaterials.values()) mat.dispose();
      for (const mat of domeMaterials.values()) mat.dispose();
      sky.mesh.geometry?.dispose?.();
      sky.mesh.material?.dispose?.();
    }
  };
}
