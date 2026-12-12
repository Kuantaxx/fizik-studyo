/**
 * Shared Museum-Grade 3D Apparatus Building Blocks & Raycast Drag Utilities
 * Crafted with Anatomy precision hardware + Machine Skill physical materials.
 */
import { addCornerBolts, addHexBoltCircle, createKnurledThumbscrew } from './machine_pbr.js';

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function deg2rad(d) {
  return (d * Math.PI) / 180;
}

export function getSliderControls(sim) {
  return (sim?.controls || []).filter((c) => c && c.type !== 'select' && typeof c.min === 'number' && typeof c.max === 'number');
}

export function readParam(sim, state, idx = 0, keywords = null, fallbackFrac = 0.5, excludeIds = []) {
  const sliders = getSliderControls(sim);
  let ctrl = null;
  if (keywords && keywords.length) {
    ctrl = sliders.find((c) => {
      if (excludeIds.includes(c.id)) return false;
      const hay = `${c.id} ${c.label}`.toLocaleLowerCase('tr-TR');
      return keywords.some((kw) => hay.includes(kw));
    });
  }
  if (!ctrl) {
    ctrl = sliders.find((c, i) => i >= idx && !excludeIds.includes(c.id))
      || sliders.find((c) => !excludeIds.includes(c.id))
      || sliders[idx]
      || null;
  }
  if (!ctrl) return { id: null, frac: fallbackFrac, val: fallbackFrac };
  const raw = Number(state?.[ctrl.id]);
  const val = Number.isFinite(raw) ? raw : Number(ctrl.default ?? ctrl.min);
  const span = Math.max(1e-6, ctrl.max - ctrl.min);
  return { id: ctrl.id, frac: clamp((val - ctrl.min) / span, 0, 1), val };
}

export function pbrMat(vp, kind, colorOverride) {
  if (typeof vp.pbr === 'function') return vp.pbr(kind, colorOverride);
  const THREE = vp.THREE;
  return vp.track(new THREE.MeshStandardMaterial({ color: colorOverride || 0x94a3b8, roughness: 0.4, metalness: 0.4 }));
}

export function customMat(vp, opts) {
  const THREE = vp.THREE;
  return vp.track(new THREE.MeshStandardMaterial(opts));
}

/** High-contrast braided cord / wire-rope material readable on both light and dark studio backdrops */
export function makeCordMat(vp, colorHex = 0x1e293b) {
  return customMat(vp, { color: colorHex, roughness: 0.58, metalness: 0.22 });
}

export function addBench(vp, w = 6.2, d = 2.8, yTop = 0) {
  if (typeof vp.makeStudioBench === 'function') return vp.makeStudioBench(w, d, yTop);
  return null;
}

const _tmpV = { v: null, up: null };
export function orientCylinderSegment(THREE, mesh, x1, y1, z1, x2, y2, z2, baseLen = 1) {
  if (!THREE || !mesh) return;
  if (!_tmpV.v) {
    _tmpV.v = new THREE.Vector3();
    _tmpV.up = new THREE.Vector3(0, 1, 0);
  }
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dz = z2 - z1;
  const dist = Math.hypot(dx, dy, dz);
  mesh.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
  if (dist < 1e-6) {
    mesh.scale.set(1, 0.02 / baseLen, 1);
    _tmpV.v.set(0, 1, 0);
  } else {
    mesh.scale.set(1, dist / baseLen, 1);
    _tmpV.v.set(dx / dist, dy / dist, dz / dist);
  }
  mesh.quaternion.setFromUnitVectors(_tmpV.up, _tmpV.v);
}

/** Creates a true 3D helical wire spring along +Y (unit height 1.0, centered at origin) with machined end collars */
export function makeHelixSpring(vp, coils = 8, radius = 0.22, tubeR = 0.024, colorHex = 0x94a3b8) {
  const THREE = vp.THREE;
  const pts = [];
  const steps = coils * 18;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const ang = u * coils * Math.PI * 2;
    const endTaper = u < 0.06 ? u / 0.06 : (u > 0.94 ? (1 - u) / 0.06 : 1);
    const rr = radius * (0.28 + 0.72 * endTaper);
    pts.push(new THREE.Vector3(Math.cos(ang) * rr, u - 0.5, Math.sin(ang) * rr));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = vp.track(new THREE.TubeGeometry(curve, steps, tubeR, 12, false));
  const mat = pbrMat(vp, 'steel', colorHex);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

export function makeWheel3D(vp, radius = 0.52, thickness = 0.14, rimColor = 0xd6b05c) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const tire = new THREE.Mesh(vp.track(new THREE.TorusGeometry(radius, thickness * 0.42, 16, 40)), pbrMat(vp, 'darkSteel', 0x1e293b));
  tire.castShadow = true;
  const innerRim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(radius * 0.84, thickness * 0.12, 12, 36)), pbrMat(vp, 'brass', rimColor));
  const hub = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(radius * 0.23, radius * 0.23, thickness * 1.08, 22)), pbrMat(vp, 'brass', rimColor));
  hub.rotation.x = Math.PI / 2;
  const axleNut = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(radius * 0.11, radius * 0.11, thickness * 1.32, 6)), pbrMat(vp, 'steel'));
  axleNut.rotation.x = Math.PI / 2;
  grp.add(tire, innerRim, hub, axleNut);
  const spokeGeo = vp.track(new THREE.BoxGeometry(radius * 1.72, 0.04, thickness * 0.36));
  const spokeMat = pbrMat(vp, 'steel', 0xd6dce4);
  for (let i = 0; i < 5; i++) {
    const sp = new THREE.Mesh(spokeGeo, spokeMat);
    sp.rotation.z = (i * Math.PI) / 5;
    grp.add(sp);
  }
  return grp;
}

export function makeBarMagnet(vp, len = 1.4, h = 0.38, d = 0.46) {
  const THREE = vp.THREE;
  const PhysicalMat = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
  const grp = new THREE.Group();
  const nMat = vp.track(new PhysicalMat({ color: 0xc8232c, roughness: 0.24, metalness: 0.22, clearcoat: 0.82, clearcoatRoughness: 0.12, envMapIntensity: 1.3 }));
  const sMat = vp.track(new PhysicalMat({ color: 0x1d4ed8, roughness: 0.24, metalness: 0.22, clearcoat: 0.82, clearcoatRoughness: 0.12, envMapIntensity: 1.3 }));
  const nMesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len * 0.45, h, d)), nMat);
  nMesh.position.x = -len * 0.275;
  nMesh.castShadow = true;
  const midMesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len * 0.10, h * 1.02, d * 1.02)), pbrMat(vp, 'steel'));
  const sMesh = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len * 0.45, h, d)), sMat);
  sMesh.position.x = len * 0.275;
  sMesh.castShadow = true;
  // Machined pole end bevel plates
  const capGeo = vp.track(new THREE.BoxGeometry(0.025, h * 0.92, d * 0.92));
  const capMat = pbrMat(vp, 'chrome');
  const capN = new THREE.Mesh(capGeo, capMat);
  capN.position.x = -len * 0.505;
  const capS = new THREE.Mesh(capGeo, capMat);
  capS.position.x = len * 0.505;
  grp.add(nMesh, midMesh, sMesh, capN, capS);
  return grp;
}

export function addBeakerWithFluid(vp, root, x, yBot, z, r = 0.72, h = 1.65, fluidHex = 0x0ea5e9) {
  const THREE = vp.THREE;
  const glassMat = pbrMat(vp, 'glass');
  const wallProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(r * 0.96, 0),
    new THREE.Vector2(r * 1.03, 0.045),
    new THREE.Vector2(r, 0.10),
    new THREE.Vector2(r, h - 0.06),
    new THREE.Vector2(r * 1.08, h),
    new THREE.Vector2(r * 1.05, h + 0.015),
    new THREE.Vector2(r * 0.96, h - 0.05),
    new THREE.Vector2(r * 0.96, 0.06),
    new THREE.Vector2(0, 0.06)
  ];
  const wallGeo = THREE.LatheGeometry
    ? vp.track(new THREE.LatheGeometry(wallProfile, 40))
    : vp.track(new THREE.CylinderGeometry(r, r, h, 36, 1, true));
  const wall = new THREE.Mesh(wallGeo, glassMat);
  wall.position.set(x, yBot, z);
  wall.renderOrder = 2;
  // Crisp slate-tinted glass rim & base rings so transparent beakers read cleanly on light studio backdrops
  const rimMat = customMat(vp, { color: 0x475569, roughness: 0.25, metalness: 0.35, transparent: true, opacity: 0.62 });
  const topRim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(r * 1.03, Math.max(0.012, r * 0.016), 10, 36)), rimMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.set(x, yBot + h, z);
  topRim.renderOrder = 3;
  const botRim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(r * 1.01, Math.max(0.012, r * 0.015), 8, 36)), rimMat);
  botRim.rotation.x = Math.PI / 2;
  botRim.position.set(x, yBot + 0.035, z);
  botRim.renderOrder = 3;
  const ticks = new THREE.Mesh(
    vp.track(new THREE.CylinderGeometry(r * 1.008, r * 1.008, h * 0.86, 36, 1, true)),
    pbrMat(vp, 'beakerTicks')
  );
  ticks.position.set(x, yBot + h * 0.46, z);
  ticks.renderOrder = 3;
  const fluidMat = pbrMat(vp, 'water', fluidHex);
  fluidMat.opacity = 0.68;
  fluidMat.userData.preferredRenderOrder = 1;
  const fluid = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(r * 0.94, r * 0.94, 1, 32)), fluidMat);
  fluid.position.set(x, yBot + h * 0.38, z);
  fluid.renderOrder = 1;
  const meniscus = new THREE.Mesh(
    vp.track(new THREE.TorusGeometry(r * 0.91, r * 0.032, 10, 32)),
    fluidMat
  );
  meniscus.rotation.x = Math.PI / 2;
  meniscus.position.y = 0.49;
  fluid.add(meniscus);
  const ao = addContactAO(vp, root, x, yBot + 0.004, z, r * 2.5, r * 2.5);
  root.add(wall, topRim, botRim, ticks, fluid);
  return { base: wall, wall, fluid, fluidMat, ao };
}

/** Baked soft radial contact AO shadow decal eliminating floating-object look */
export function addContactAO(vp, root, x = 0, y = 0.004, z = 0, w = 0.8, d = 0.8) {
  const THREE = vp.THREE;
  if (!THREE || !root) return null;
  const ao = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(w, d)), pbrMat(vp, 'contactAO'));
  ao.rotation.x = -Math.PI / 2;
  ao.position.set(x, y, z);
  ao.castShadow = false;
  ao.receiveShadow = false;
  ao.renderOrder = 1;
  ao.userData.isContactAO = true;
  root.add(ao);
  return ao;
}

/** Cast-iron lab retort stand with beveled foot, corner hex bolts, stainless rod & knurled-thumbscrew brass clamp */
export function addRetortStand(vp, root, x = -2.0, yBot = 0, z = 0, height = 2.6, armDir = 1) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const baseMat = pbrMat(vp, 'castIron');
  const steelMat = pbrMat(vp, 'steel');
  const brassMat = pbrMat(vp, 'brass');
  const knurlMat = pbrMat(vp, 'knurledBrass');

  const foot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.95, 0.075, 0.64)), baseMat);
  foot.position.set(0, 0.0375, 0);
  foot.castShadow = true;
  foot.receiveShadow = true;
  const footChamfer = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.88, 0.02, 0.57)), pbrMat(vp, 'darkSteel'));
  footChamfer.position.set(0, 0.082, 0);
  addCornerBolts(THREE, (o) => vp.track(o), grp, 0.38, 0.23, 0.095, 0.022, brassMat);

  const boss = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.11, 0.15, 0.11, 24)), brassMat);
  boss.position.set(-armDir * 0.24, 0.115, 0);
  addHexBoltCircle(THREE, (o) => vp.track(o), grp, 0.125, 0.095, 4, 0.016, steelMat);

  const rod = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.036, 0.036, height, 20)), steelMat);
  rod.position.set(-armDir * 0.24, height * 0.5 + 0.05, 0);
  rod.castShadow = true;
  const rodCap = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.04, 16, 12)), brassMat);
  rodCap.position.set(-armDir * 0.24, height + 0.055, 0);

  const clampY = height * 0.9;
  const clampCollar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.17, 0.145, 0.145)), brassMat);
  clampCollar.position.set(-armDir * 0.24, clampY, 0);
  clampCollar.castShadow = true;
  const thumb = createKnurledThumbscrew(THREE, (o) => vp.track(o), brassMat, knurlMat, 0.044, 0.09);
  thumb.position.set(-armDir * 0.24, clampY, 0.065);

  const armLen = 0.78;
  const arm = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.025, 0.025, armLen, 16)), steelMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(-armDir * 0.24 + armDir * (armLen * 0.5), clampY, 0);

  grp.add(foot, footChamfer, boss, rod, rodCap, clampCollar, thumb, arm);
  addContactAO(vp, grp, 0, 0.004, 0, 1.15, 0.84);
  grp.position.set(x, yBot, z);
  root.add(grp);
  return grp;
}

/** Precision black-anodized optical bench rider post + bolted base + knurled brass thumbscrew collar */
export function addOpticalPost(vp, root, x, yBot, z, height = 1.0) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const brassMat = pbrMat(vp, 'brass');
  const knurlMat = pbrMat(vp, 'knurledBrass');
  const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.42, 0.08, 0.44)), pbrMat(vp, 'castIron'));
  base.position.y = 0.04;
  base.castShadow = true;
  addCornerBolts(THREE, (o) => vp.track(o), grp, 0.155, 0.165, 0.085, 0.018, brassMat);
  const sleeve = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.125, 0.19, 24)), pbrMat(vp, 'darkSteel'));
  sleeve.position.y = 0.165;
  const collar = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.092, 0.092, 0.075, 22)), knurlMat);
  collar.position.y = 0.28;
  const knob = createKnurledThumbscrew(THREE, (o) => vp.track(o), brassMat, knurlMat, 0.038, 0.07);
  knob.position.set(0, 0.28, 0.082);
  const shaft = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.042, 0.042, Math.max(0.15, height - 0.14), 18)), pbrMat(vp, 'chrome'));
  shaft.position.y = 0.14 + (height - 0.14) * 0.5;
  shaft.castShadow = true;
  grp.add(base, sleeve, collar, knob, shaft);
  grp.position.set(x, yBot, z);
  root.add(grp);
  return grp;
}

/** Lathe-turned ribbed HV ceramic/borosilicate insulator bushing on cast-iron foot */
export function addInsulatedPedestal(vp, root, x, yBot, z, topY) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const h = Math.max(0.28, topY - yBot);
  const foot = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.24, 0.29, 0.08, 24)), pbrMat(vp, 'castIron'));
  foot.position.y = 0.04;
  foot.castShadow = true;

  const core = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.055, 0.068, h - 0.12, 20)), pbrMat(vp, 'ceramic'));
  core.position.y = 0.08 + (h - 0.12) * 0.5;
  core.castShadow = true;

  const sheds = 4;
  for (let i = 0; i < sheds; i++) {
    const sy = 0.18 + ((h - 0.28) * i) / Math.max(1, sheds - 1);
    const shed = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.09, 0.135, 0.055, 22)), pbrMat(vp, 'glass'));
    shed.position.y = sy;
    grp.add(shed);
  }
  const cap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.10, 0.075, 0.07, 20)), pbrMat(vp, 'brass'));
  cap.position.y = h - 0.025;
  grp.add(foot, core, cap);
  addContactAO(vp, grp, 0, 0.004, 0, 0.72, 0.72);
  grp.position.set(x, yBot, z);
  root.add(grp);
  return grp;
}

/** Architectural glazed curtain-wall building model for resonance & earthquake rigs */
export function addResonanceBuilding(vp, root, x, yBot, z, height = 2.0, w = 0.72, d = 0.72, accentHex = 0x38bdf8) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const rubber = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w * 1.12, 0.06, d * 1.12)), pbrMat(vp, 'darkSteel', 0x1e293b));
  rubber.position.y = 0.03;
  const facadeMat = pbrMat(vp, 'facade');
  facadeMat.map = vp._getBuildingFacadeTexture ? vp._getBuildingFacadeTexture() : facadeMat.map;
  const tower = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w, height, d)), facadeMat);
  tower.position.y = 0.06 + height * 0.5;
  tower.castShadow = true;
  tower.receiveShadow = true;
  const parapet = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w * 1.06, 0.07, d * 1.06)), customMat(vp, { color: accentHex, roughness: 0.35, metalness: 0.45 }));
  parapet.position.y = 0.06 + height + 0.035;
  const damper = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(w * 0.22, w * 0.25, 0.14, 18)), pbrMat(vp, 'brass'));
  damper.position.y = 0.06 + height + 0.12;
  grp.add(rubber, tower, parapet, damper);
  grp.position.set(x, yBot, z);
  root.add(grp);
  return grp;
}

/** Packed 3D nucleon cluster (crimson protons + slate neutrons) */
export function addNucleonCluster(vp, root, count = 18, clusterR = 0.36, x = 0, y = 0, z = 0, protonCount) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const pMat = customMat(vp, { color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.35, roughness: 0.24, metalness: 0.28 });
  const nMat = customMat(vp, { color: 0x64748b, roughness: 0.30, metalness: 0.44 });
  const sphereR = Math.max(0.065, clusterR * 0.34);
  const sGeo = vp.track(new THREE.SphereGeometry(sphereR, 16, 14));
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const t = count <= 1 ? 0 : i / (count - 1);
    const yy = 1 - 2 * t;
    const radAtY = Math.sqrt(Math.max(0, 1 - yy * yy));
    const theta = golden * i;
    const shell = (i % 3 === 0 ? 0.38 : 0.78) * clusterR;
    const isProton = protonCount === undefined ? i % 2 === 0 : Math.floor((i + 1) * protonCount / count) > Math.floor(i * protonCount / count);
    const m = new THREE.Mesh(sGeo, isProton ? pMat : nMat);
    m.position.set(Math.cos(theta) * radAtY * shell, yy * shell, Math.sin(theta) * radAtY * shell);
    m.castShadow = true;
    grp.add(m);
  }
  grp.position.set(x, y, z);
  root.add(grp);
  return grp;
}

/** Analog circular dial gauge with knurled brass bezel, clearcoat glass cover, hex stem collar & counterweight needle */
export function addDialGauge(vp, root, x, y, z, radius = 0.38, rotY = 0) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const brassMat = pbrMat(vp, 'brass');
  const knurlMat = pbrMat(vp, 'knurledBrass');
  const bezel = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(radius * 1.11, radius * 1.13, 0.13, 36)), knurlMat);
  bezel.rotation.x = Math.PI / 2;
  bezel.castShadow = true;
  const rearCase = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(radius * 1.04, radius * 0.96, 0.05, 32)), pbrMat(vp, 'darkSteel'));
  rearCase.rotation.x = Math.PI / 2;
  rearCase.position.z = -0.075;
  const lip = new THREE.Mesh(vp.track(new THREE.TorusGeometry(radius * 1.03, 0.028, 12, 36)), brassMat);
  lip.position.z = 0.064;
  // Machined bottom hex mounting nut collar
  const stemNut = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, radius * 0.22, 6)), brassMat);
  stemNut.position.set(0, -radius * 1.12, -0.01);
  const face = new THREE.Mesh(vp.track(new THREE.CircleGeometry(radius * 0.96, 36)), pbrMat(vp, 'dialFace'));
  face.position.z = 0.062;
  const glassCover = new THREE.Mesh(vp.track(new THREE.CircleGeometry(radius * 0.99, 32)), pbrMat(vp, 'glass'));
  glassCover.position.z = 0.082;
  const needle = new THREE.Group();
  const blade = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.018, radius * 0.78, 8)), customMat(vp, { color: 0xdc2626, roughness: 0.22, metalness: 0.2 }));
  blade.position.y = radius * 0.34;
  const tail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.022, radius * 0.22, 0.014)), pbrMat(vp, 'darkSteel'));
  tail.position.y = -radius * 0.10;
  needle.add(blade, tail);
  needle.position.z = 0.072;
  const cap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(radius * 0.11, radius * 0.11, 0.034, 18)), brassMat);
  cap.rotation.x = Math.PI / 2;
  cap.position.z = 0.074;
  grp.add(bezel, rearCase, lip, stemNut, face, needle, cap, glassCover);
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;
  root.add(grp);
  return { group: grp, needle };
}

/** Lathe-turned CNC brass laboratory mass weight + knurled lifting collar + chamfered steel band */
export function addCalibratedMass(vp, root, x, yBot, z, w = 0.6, h = 0.45, d = 0.5, colorHex = 0xd6b05c) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const baseMat = pbrMat(vp, 'brass', colorHex);
  const knurlMat = pbrMat(vp, 'knurledBrass');
  const darkMat = pbrMat(vp, 'darkSteel');
  const r = Math.min(w, d) * 0.50;
  let body;
  if (THREE.LatheGeometry) {
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(r * 1.00, 0),
      new THREE.Vector2(r * 1.04, h * 0.07),
      new THREE.Vector2(r * 0.96, h * 0.13),
      new THREE.Vector2(r * 0.96, h * 0.85),
      new THREE.Vector2(r * 1.02, h * 0.92),
      new THREE.Vector2(r * 0.76, h),
      new THREE.Vector2(r * 0.24, h),
      new THREE.Vector2(r * 0.20, h + 0.06),
      new THREE.Vector2(r * 0.30, h + 0.11),
      new THREE.Vector2(r * 0.24, h + 0.16),
      new THREE.Vector2(0, h + 0.16)
    ];
    body = new THREE.Mesh(vp.track(new THREE.LatheGeometry(pts, 36)), baseMat);
  } else {
    body = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(r * 0.94, r, h, 28)), baseMat);
    body.position.y = h * 0.5;
  }
  body.castShadow = true;
  body.receiveShadow = true;
  const stripe = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(r * 0.995, r * 0.995, h * 0.13, 32)), darkMat);
  stripe.position.y = h * 0.50;
  const knurlGrip = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(r * 0.31, r * 0.31, 0.055, 24)), knurlMat);
  knurlGrip.position.y = h + 0.11;
  const trimRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(r * 0.98, 0.012, 10, 32)), pbrMat(vp, 'chrome'));
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = h * 0.13;
  grp.add(body, stripe, knurlGrip, trimRing);
  addContactAO(vp, grp, 0, 0.003, 0, w * 1.35, d * 1.35);
  grp.position.set(x, yBot, z);
  root.add(grp);
  return { group: grp, body };
}

/** Benchtop DC Power Supply / Digital Telemetry Instrument with OLED screen, knurled brass dials & chassis fasteners */
export function addLabPowerSupply(vp, root, x, yBot, z, rotY = 0) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const brassMat = pbrMat(vp, 'brass');
  const knurlMat = pbrMat(vp, 'knurledBrass');
  const steelMat = pbrMat(vp, 'steel');
  const housing = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.12, 0.62, 0.72)), pbrMat(vp, 'castIron'));
  housing.position.y = 0.33;
  housing.castShadow = true;
  housing.receiveShadow = true;
  // 4 rubber leveling feet
  const footGeo = vp.track(new THREE.CylinderGeometry(0.05, 0.055, 0.025, 14));
  const footMat = pbrMat(vp, 'darkSteel');
  for (const fx of [-0.46, 0.46]) {
    for (const fz of [-0.26, 0.26]) {
      const ft = new THREE.Mesh(footGeo, footMat);
      ft.position.set(fx, 0.0125, fz);
      grp.add(ft);
    }
  }
  const bezel = new THREE.Mesh(vp.track(new THREE.BoxGeometry(1.06, 0.56, 0.032)), pbrMat(vp, 'darkSteel'));
  bezel.position.set(0, 0.33, 0.36);
  const screen = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(0.68, 0.36)), pbrMat(vp, 'labScreen'));
  screen.position.set(-0.14, 0.37, 0.378);
  const makeDial = (dy) => {
    const dGrp = new THREE.Group();
    const k = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.062, 0.066, 0.065, 22)), knurlMat);
    k.rotation.x = Math.PI / 2;
    const cap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.048, 0.048, 0.012, 18)), brassMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = 0.034;
    const tick = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.008, 0.035, 0.008)), steelMat);
    tick.position.set(0, 0.018, 0.041);
    dGrp.add(k, cap, tick);
    dGrp.position.set(0.35, dy, 0.382);
    return dGrp;
  };
  const knob1 = makeDial(0.41);
  const knob2 = makeDial(0.24);
  const jackR = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.034, 0.034, 0.055, 14)), customMat(vp, { color: 0xdc2626, roughness: 0.25, metalness: 0.2 }));
  jackR.rotation.x = Math.PI / 2;
  jackR.position.set(-0.34, 0.13, 0.38);
  const jackB = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.034, 0.034, 0.055, 14)), pbrMat(vp, 'darkSteel'));
  jackB.rotation.x = Math.PI / 2;
  jackB.position.set(-0.18, 0.13, 0.38);
  grp.add(housing, bezel, screen, knob1, knob2, jackR, jackB);
  addContactAO(vp, grp, 0, 0.004, 0, 1.32, 0.92);
  grp.position.set(x, yBot, z);
  grp.rotation.y = rotY;
  root.add(grp);
  return grp;
}

/** Gravity-draped curved silicone test lead cable (TubeGeometry) with brass banana terminals */
export function addJumperCable(vp, root, p1, p2, sag = 0.22, colorHex = 0xef4444) {
  const THREE = vp.THREE;
  const v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
  const v2 = new THREE.Vector3(p2[0], p2[1], p2[2]);
  const mid = v1.clone().add(v2).multiplyScalar(0.5);
  mid.y = Math.max(0.03, mid.y - sag);
  mid.z += sag * 0.45;
  const curve = new THREE.CatmullRomCurve3([v1, mid, v2]);
  const geo = vp.track(new THREE.TubeGeometry(curve, 24, 0.022, 10, false));
  const mesh = new THREE.Mesh(geo, customMat(vp, { color: colorHex, roughness: 0.48, metalness: 0.08 }));
  mesh.castShadow = true;
  root.add(mesh);
  return mesh;
}

/** Finned aluminum optical condenser illuminator lantern on rider stand */
export function addOpticalLantern(vp, root, x, yAxis, z = 0, colorHex = 0xfbbf24) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const barrel = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.16, 0.18, 0.48, 22)), pbrMat(vp, 'castIron'));
  barrel.rotation.z = Math.PI / 2;
  barrel.castShadow = true;
  grp.add(barrel);
  for (let i = -2; i <= 1; i++) {
    const fin = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.21, 0.21, 0.025, 22)), pbrMat(vp, 'darkSteel'));
    fin.rotation.z = Math.PI / 2;
    fin.position.x = i * 0.08;
    grp.add(fin);
  }
  const brassRing = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.16, 0.022, 10, 24)), pbrMat(vp, 'brass'));
  brassRing.rotation.y = Math.PI / 2;
  brassRing.position.x = 0.24;
  const emitter = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.13, 18, 16)), pbrMat(vp, 'glow', colorHex));
  emitter.scale.set(0.35, 1, 1);
  emitter.position.x = 0.25;
  grp.add(brassRing, emitter);
  grp.position.set(x, yAxis, z);
  root.add(grp);
  return { group: grp, emitter };
}

/** True LatheGeometry biconvex / biconcave clearcoat glass lens inside knurled brass bezel */
export function addOpticsLens(vp, root, isConvex = true, r = 0.86, axY = 1.15) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const brassMat = pbrMat(vp, 'brass');
  const knurlMat = pbrMat(vp, 'knurledBrass');
  const ring = new THREE.Mesh(vp.track(new THREE.TorusGeometry(r, 0.048, 16, 44)), knurlMat);
  ring.rotation.y = Math.PI / 2;
  ring.castShadow = true;
  const innerLip = new THREE.Mesh(vp.track(new THREE.TorusGeometry(r * 0.95, 0.016, 10, 40)), brassMat);
  innerLip.rotation.y = Math.PI / 2;
  let lens;
  if (THREE.LatheGeometry) {
    const pts = [];
    const segs = 16;
    for (let i = 0; i <= segs; i++) {
      const rr = (i / segs) * r;
      const u = rr / r;
      const halfT = isConvex ? 0.03 + 0.14 * (1 - u * u) : 0.02 + 0.11 * (u * u);
      pts.push(new THREE.Vector2(rr, halfT));
    }
    for (let i = segs; i >= 0; i--) {
      const rr = (i / segs) * r;
      const u = rr / r;
      const halfT = isConvex ? -(0.03 + 0.14 * (1 - u * u)) : -(0.02 + 0.11 * (u * u));
      pts.push(new THREE.Vector2(rr, halfT));
    }
    const geo = vp.track(new THREE.LatheGeometry(pts, 36));
    geo.rotateZ(Math.PI / 2);
    lens = new THREE.Mesh(geo, pbrMat(vp, 'glass'));
  } else {
    lens = new THREE.Mesh(vp.track(new THREE.SphereGeometry(r, 24, 20)), pbrMat(vp, 'glass'));
    lens.scale.set(0.22, 1, 1);
  }
  const screwTop = createKnurledThumbscrew(THREE, (o) => vp.track(o), brassMat, knurlMat, 0.042, 0.06);
  screwTop.rotation.x = -Math.PI / 2;
  screwTop.position.y = r + 0.04;
  grp.add(ring, innerLip, lens, screwTop);
  grp.position.set(0, axY, 0);
  root.add(grp);
  return grp;
}

/** Red (+) and black (-) laboratory banana-jack binding post pair */
export function addBindingPostPair(vp, root, x1, x2, yBot, z) {
  const THREE = vp.THREE;
  const mk = (x, col) => {
    const base = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.065, 0.075, 0.08, 18)), customMat(vp, { color: col, roughness: 0.30, metalness: 0.18 }));
    base.position.set(x, yBot + 0.04, z);
    const pin = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.028, 0.028, 0.09, 16)), pbrMat(vp, 'brass'));
    pin.position.set(x, yBot + 0.10, z);
    root.add(base, pin);
  };
  mk(x1, 0xdc2626);
  mk(x2, 0x1e293b);
}

/** Creates an unmistakable knurled brass/amber 3D drag handle knob wired to LabViewport3D */
export function makeDragKnob(vp, root, opts = {}) {
  const THREE = vp?.THREE;
  if (!THREE || !root) return null;
  const grp = new THREE.Group();
  const r = opts.radius || 0.085;
  const knob = new THREE.Mesh(
    vp.track(new THREE.CylinderGeometry(r, r * 1.06, r * 1.08, 22)),
    pbrMat(vp, 'knurledBrass')
  );
  const cap = new THREE.Mesh(
    vp.track(new THREE.CylinderGeometry(r * 0.86, r * 0.86, r * 0.2, 20)),
    pbrMat(vp, 'brass')
  );
  cap.position.y = r * 0.56;
  const ring = new THREE.Mesh(
    vp.track(new THREE.TorusGeometry(r * 1.24, 0.012, 10, 26)),
    pbrMat(vp, 'glow', 0xf59e0b)
  );
  ring.rotation.x = Math.PI / 2;
  grp.add(knob, cap, ring);
  grp.position.set(opts.x || 0, opts.y || 0.5, opts.z || 0);
  root.add(grp);
  if (typeof vp.registerDragHandle3D === 'function') {
    vp.registerDragHandle3D(grp, opts);
  }
  return grp;
}

export function wavelengthToHex(nm) {
  if (nm < 420) return 0x8b5cf6;
  if (nm < 490) return 0x3b82f6;
  if (nm < 540) return 0x10b981;
  if (nm < 585) return 0xfacc15;
  if (nm < 625) return 0xf97316;
  return 0xef4444;
}

export function addOpticalFringePlate(vp, group, width, height) {
  const THREE = vp?.THREE;
  if (!THREE || !group) return null;
  const canvas = document.createElement('canvas');
  canvas.width = 448;
  canvas.height = 224;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const texture = vp.track(new THREE.CanvasTexture(canvas));
  if (THREE.SRGBColorSpace) texture.colorSpace = THREE.SRGBColorSpace;
  const front = new THREE.Mesh(
    vp.track(new THREE.PlaneGeometry(width, height)),
    vp.track(new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }))
  );
  front.rotation.y = -Math.PI / 2;
  group.add(front);
  let prevKey;
  return {
    front,
    paint(key, { extentMm, intensityAt, color, markerMm }) {
      if (key === prevKey) return;
      prevKey = key;
      const w = canvas.width;
      const h = canvas.height;
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#101d24';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = color;
      for (let x = 0; x < w; x++) {
        const mm = (2 * (x + 0.5) / w - 1) * extentMm;
        ctx.globalAlpha = Math.pow(clamp(intensityAt(mm), 0, 1), 0.64) * 0.96;
        ctx.fillRect(x, h * 0.10, 1, h * 0.78);
      }
      ctx.globalAlpha = 0.82;
      ctx.strokeStyle = '#bcd9de';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const mm of [-markerMm, 0, markerMm]) {
        const x = (mm / extentMm + 1) * w / 2;
        ctx.moveTo(x, h * 0.90);
        ctx.lineTo(x, h * 0.97);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      texture.needsUpdate = true;
    }
  };
}


// Camera-facing readout for instruments that can be examined from any angle.
export function addInstrumentDisplay(vp, group, position, width, height = width / 2) {
  const THREE = vp?.THREE;
  if (!THREE || !group || !(width > 0) || !(height > 0)) return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.max(64, Math.round(512 * height / width));
  const g = canvas.getContext('2d');
  if (!g) return null;
  const texture = vp.track(new THREE.CanvasTexture(canvas));
  if (THREE.SRGBColorSpace) texture.colorSpace = THREE.SRGBColorSpace;
  const material = vp.track(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }));
  const sprite = new THREE.Sprite(material);
  sprite.position.fromArray(position);
  sprite.scale.set(width, height, 1);
  sprite.renderOrder = 10;
  group.add(sprite);
  let previous;
  return {
    sprite,
    paint(key, draw) {
      if (previous === key) return;
      previous = key;
      g.clearRect(0, 0, canvas.width, canvas.height);
      // Figma Design System: Dark TelemetriKarti card (deep slate gradient + subtle border + teal accent stripe)
      const bg = g.createLinearGradient(0, 0, 0, canvas.height);
      bg.addColorStop(0, '#182433');
      bg.addColorStop(1, '#0f172a');
      g.fillStyle = bg;
      g.strokeStyle = '#35424d';
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(3, 3, canvas.width - 6, canvas.height - 6, 16);
      g.fill();
      g.stroke();
      // Signature top teal accent bar (#2DD4BF)
      g.save();
      g.beginPath();
      g.roundRect(4, 4, canvas.width - 8, canvas.height - 8, 15);
      g.clip();
      g.fillStyle = '#2dd4bf';
      g.fillRect(4, 4, canvas.width - 8, 6);
      g.restore();
      draw(g);
      texture.needsUpdate = true;
    }
  };
}

export function makeTrail3D(vp, maxPts = 120, colorHex = 0x38bdf8) {
  if (typeof vp?.makeTrail3D === 'function') return vp.makeTrail3D(maxPts, colorHex);
  return null;
}

/**
 * Unified flagship 3D fastback touring sedan modeled after the city scene's
 * ultra-detailed car (clearcoat metallic paint, tinted panoramic greenhouse,
 * mirrors, grille, wheel arches, red calipers, rotating 6-spoke alloys, dual LED
 * headlamps, and full-width LED taillight bar). All resources are tracked via vp.track().
 *
 * Native unit footprint rests flush on y = 0 (total length ≈ 1.58 before scaling).
 * - forward: '+x' (default) -> rotate wheels via `w.rotation.z = -dist / wheelR`
 * - forward: '+z'           -> rotate wheels via `w.rotation.x = +dist / wheelR`
 */
export function makeStandardCar3D(vp, bodyHex = 0x2563eb, opts = {}) {
  const THREE = vp.THREE;
  const forwardZ = opts.forward === '+z';
  const s = (opts.length ?? 1.18) / 1.58;
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  bodyRoot.scale.setScalar(s);
  if (!forwardZ) bodyRoot.rotation.y = Math.PI / 2;
  root.add(bodyRoot);

  const track = (res) => (typeof vp.track === 'function' ? vp.track(res) : res);
  const paintMat = track(
    THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({
          color: bodyHex,
          roughness: 0.16,
          metalness: 0.58,
          clearcoat: 0.95,
          clearcoatRoughness: 0.07
        })
      : new THREE.MeshStandardMaterial({
          color: bodyHex,
          roughness: 0.18,
          metalness: 0.68
        })
  );
  const glassMat = track(new THREE.MeshStandardMaterial({ color: 0x0b1522, roughness: 0.06, metalness: 0.88 }));
  const tireMat = track(new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.86, metalness: 0.08 }));
  const alloyMat = track(new THREE.MeshStandardMaterial({ color: 0xdbe3ec, roughness: 0.20, metalness: 0.88 }));
  const caliperMat = track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.45 }));
  const chromeMat = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.14, metalness: 0.92 }));
  const plateMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42, metalness: 0.05 }));
  const headlightMat = track(new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xfff1c9),
    emissiveIntensity: 1.6,
    roughness: 0.12
  }));
  const taillightMat = track(new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: new THREE.Color(0xff1f1f),
    emissiveIntensity: 1.55,
    roughness: 0.18
  }));

  // Sculpted fastback extruded body (+Z forward in bodyRoot)
  const profile = new THREE.Shape();
  profile.moveTo(-0.74, 0.12);
  profile.lineTo(0.75, 0.12);
  profile.lineTo(0.79, 0.21);
  profile.quadraticCurveTo(0.76, 0.33, 0.58, 0.36);
  profile.lineTo(0.32, 0.38);
  profile.lineTo(0.14, 0.56);
  profile.lineTo(-0.34, 0.55);
  profile.quadraticCurveTo(-0.56, 0.42, -0.73, 0.36);
  profile.lineTo(-0.78, 0.24);
  profile.closePath();

  const bodyGeo = track(new THREE.ExtrudeGeometry(profile, {
    depth: 0.62,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.03,
    bevelSegments: 2
  }));
  bodyGeo.translate(0, 0, -0.31);
  bodyGeo.rotateY(-Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, paintMat);
  body.castShadow = true;
  body.receiveShadow = true;
  bodyRoot.add(body);

  // Dark carbon lower skirts, splitter & diffuser
  const skirt = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.055, 1.48)), tireMat);
  skirt.position.set(0, 0.125, 0);
  bodyRoot.add(skirt);

  // Recessed tinted panoramic greenhouse cabin
  const cabinProfile = new THREE.Shape();
  cabinProfile.moveTo(0.30, 0.37);
  cabinProfile.lineTo(0.13, 0.535);
  cabinProfile.lineTo(-0.33, 0.53);
  cabinProfile.lineTo(-0.54, 0.385);
  cabinProfile.closePath();
  const cabinGeo = track(new THREE.ExtrudeGeometry(cabinProfile, {
    depth: 0.56,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2
  }));
  cabinGeo.translate(0, 0, -0.28);
  cabinGeo.rotateY(-Math.PI / 2);
  const greenhouse = new THREE.Mesh(cabinGeo, glassMat);
  greenhouse.scale.set(1.06, 1.01, 0.99);
  bodyRoot.add(greenhouse);

  // Panoramic dark roof cap + shark-fin antenna
  const roofGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.02, 0.44)), glassMat);
  roofGlass.position.set(0, 0.575, -0.10);
  const fin = new THREE.Mesh(track(new THREE.BoxGeometry(0.025, 0.065, 0.11)), paintMat);
  fin.position.set(0, 0.595, -0.28);
  bodyRoot.add(roofGlass, fin);

  // Painted side-view mirrors on dark stalks
  const stalkGeo = track(new THREE.BoxGeometry(0.08, 0.024, 0.03));
  const mirrorGeo = track(new THREE.BoxGeometry(0.09, 0.052, 0.064));
  for (const sx of [-1, 1]) {
    const stalk = new THREE.Mesh(stalkGeo, tireMat);
    stalk.position.set(sx * 0.36, 0.38, 0.22);
    const mirror = new THREE.Mesh(mirrorGeo, paintMat);
    mirror.position.set(sx * 0.40, 0.39, 0.21);
    bodyRoot.add(stalk, mirror);
  }

  // Front radiator grille with chrome surround + front & rear plates
  const grille = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.09, 0.04)), tireMat);
  grille.position.set(0, 0.22, 0.785);
  const grilleTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.39, 0.11, 0.025)), chromeMat);
  grilleTrim.position.set(0, 0.22, 0.778);
  const plateGeo = track(new THREE.BoxGeometry(0.19, 0.05, 0.015));
  const plateF = new THREE.Mesh(plateGeo, plateMat);
  plateF.position.set(0, 0.16, 0.798);
  const plateR = new THREE.Mesh(plateGeo, plateMat);
  plateR.position.set(0, 0.21, -0.785);
  bodyRoot.add(grille, grilleTrim, plateF, plateR);

  // Dual LED headlights + signature full-width ruby LED taillight bar
  const hlGeo = track(new THREE.BoxGeometry(0.15, 0.05, 0.04));
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(hlGeo, headlightMat);
    hl.position.set(sx * 0.24, 0.285, 0.775);
    bodyRoot.add(hl);
  }
  const tailBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.048, 0.036)), taillightMat);
  tailBar.position.set(0, 0.31, -0.775);
  bodyRoot.add(tailBar);

  // Chrome window beltline trim, door handles, wheel arches, red calipers & twin exhaust tips
  const trimGeo = track(new THREE.BoxGeometry(0.02, 0.018, 0.92));
  const handleGeo = track(new THREE.BoxGeometry(0.028, 0.016, 0.09));
  const exhaustGeo = track(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 10));
  exhaustGeo.rotateX(Math.PI / 2);
  const archGeo = track(new THREE.TorusGeometry(0.165, 0.026, 8, 14, Math.PI));
  const caliperGeo = track(new THREE.BoxGeometry(0.05, 0.065, 0.045));

  for (const sx of [-1, 1]) {
    const trim = new THREE.Mesh(trimGeo, chromeMat);
    trim.position.set(sx * 0.338, 0.37, -0.06);
    const handle = new THREE.Mesh(handleGeo, chromeMat);
    handle.position.set(sx * 0.345, 0.335, 0.06);
    const exhaust = new THREE.Mesh(exhaustGeo, chromeMat);
    exhaust.position.set(sx * 0.18, 0.145, -0.78);
    bodyRoot.add(trim, handle, exhaust);
    for (const wz of [0.46, -0.45]) {
      const arch = new THREE.Mesh(archGeo, tireMat);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(sx * 0.345, 0.165, wz);
      const caliper = new THREE.Mesh(caliperGeo, caliperMat);
      caliper.position.set(sx * 0.308, 0.165, wz - 0.04);
      bodyRoot.add(arch, caliper);
    }
  }

  // 4 rotating 6-spoke alloy wheels mounted directly in root so roll axis matches caller convention
  const wheelR = 0.145 * s;
  const tireW = 0.11 * s;
  const tireGeo = track(new THREE.CylinderGeometry(wheelR, wheelR, tireW, 18));
  const rimGeo = track(new THREE.CylinderGeometry(wheelR * 0.66, wheelR * 0.66, tireW * 1.06, 14));
  const hubGeo = track(new THREE.CylinderGeometry(wheelR * 0.22, wheelR * 0.22, tireW * 1.14, 10));
  const spokeGeo = track(forwardZ
    ? new THREE.BoxGeometry(tireW * 1.09, wheelR * 1.18, wheelR * 0.15)
    : new THREE.BoxGeometry(wheelR * 0.15, wheelR * 1.18, tireW * 1.09));
  if (forwardZ) {
    tireGeo.rotateZ(Math.PI / 2);
    rimGeo.rotateZ(Math.PI / 2);
    hubGeo.rotateZ(Math.PI / 2);
  } else {
    tireGeo.rotateX(Math.PI / 2);
    rimGeo.rotateX(Math.PI / 2);
    hubGeo.rotateX(Math.PI / 2);
  }

  const wheels = [];
  for (const ax of [0.46 * s, -0.45 * s]) {
    for (const lat of [-0.335 * s, 0.335 * s]) {
      const wSpin = new THREE.Group();
      wSpin.position.set(forwardZ ? lat : ax, wheelR, forwardZ ? ax : lat);
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.castShadow = true;
      wSpin.add(tire, new THREE.Mesh(rimGeo, alloyMat), new THREE.Mesh(hubGeo, chromeMat));
      for (let sp = 0; sp < 3; sp++) {
        const spoke = new THREE.Mesh(spokeGeo, chromeMat);
        if (forwardZ) spoke.rotation.x = (sp / 3) * Math.PI;
        else spoke.rotation.z = (sp / 3) * Math.PI;
        wSpin.add(spoke);
      }
      root.add(wSpin);
      wheels.push(wSpin);
    }
  }

  if (opts.contactAO) {
    addContactAO(vp, root, 0, 0.005, 0, forwardZ ? 0.92 * s : 1.78 * s, forwardZ ? 1.78 * s : 0.92 * s);
  }

  return { group: root, wheels, wheelR, paintMat, taillightMat };
}
