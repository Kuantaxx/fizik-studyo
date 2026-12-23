/**
 * Shared Museum-Grade 3D Apparatus Building Blocks & Raycast Drag Utilities
 * Crafted with Anatomy precision hardware + Machine Skill physical materials.
 */
import { addCornerBolts, addHexBoltCircle, createKnurledThumbscrew } from './machine_pbr.js';
import { loadCityGLB, normalizeGLBToBox } from './city_webgl/postfx_and_glb.js';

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
  fluidMat.opacity = 0.78;
  fluidMat.envMapIntensity = 0.48;
  fluidMat.roughness = 0.25;
  fluidMat.clearcoat = 0.25;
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
  // Anti-slip rubber coaster mat & curved vertical optical glass specular streak
  const coaster = new THREE.Mesh(
    vp.track(new THREE.CylinderGeometry(r * 1.12, r * 1.16, 0.022, 32)),
    pbrMat(vp, 'knurledSteel')
  );
  coaster.position.set(x, yBot + 0.009, z);
  const sheenStreak = new THREE.Mesh(
    vp.track(new THREE.CylinderGeometry(r * 1.014, r * 1.014, h * 0.80, 12, 1, true, -0.82, 0.24)),
    customMat(vp, { color: 0xffffff, transparent: true, opacity: 0.20, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide })
  );
  sheenStreak.position.set(x, yBot + h * 0.50, z);
  sheenStreak.renderOrder = 4;
  const ao = addContactAO(vp, root, x, yBot + 0.004, z, r * 2.5, r * 2.5);
  root.add(coaster, wall, topRim, botRim, ticks, sheenStreak, fluid);
  return { base: wall, wall, fluid, fluidMat, ao, coaster };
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
  // Front cap of the housing is at +0.065. Keep the complete dial stack in front.
  face.position.z = 0.068;
  const glassCover = new THREE.Mesh(vp.track(new THREE.CircleGeometry(radius * 0.99, 32)), pbrMat(vp, 'glass'));
  glassCover.position.z = 0.109;
  const needle = new THREE.Group();
  const blade = new THREE.Mesh(vp.track(new THREE.ConeGeometry(0.018, radius * 0.78, 8)), customMat(vp, { color: 0xdc2626, roughness: 0.22, metalness: 0.2 }));
  blade.position.y = radius * 0.34;
  const tail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.022, radius * 0.22, 0.014)), pbrMat(vp, 'darkSteel'));
  tail.position.y = -radius * 0.10;
  needle.add(blade, tail);
  needle.position.z = 0.089;
  const innerFlange = new THREE.Mesh(vp.track(new THREE.TorusGeometry(radius * 0.96, 0.011, 8, 32)), pbrMat(vp, 'darkSteel'));
  innerFlange.position.z = 0.074;
  const screwGeo = vp.track(new THREE.CylinderGeometry(radius * 0.042, radius * 0.042, 0.018, 8));
  screwGeo.rotateX?.(Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 0.25 + (i * Math.PI) * 0.5;
    const sc = new THREE.Mesh(screwGeo, pbrMat(vp, 'steel'));
    sc.position.set(Math.cos(a) * radius * 1.03, Math.sin(a) * radius * 1.03, 0.078);
    grp.add(sc);
  }
  const cap = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(radius * 0.11, radius * 0.11, 0.034, 18)), brassMat);
  cap.rotation.x = Math.PI / 2;
  cap.position.z = 0.092;
  grp.add(bezel, rearCase, lip, innerFlange, stemNut, face, needle, cap, glassCover);
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;
  root.add(grp);
  const setFraction = (frac) => {
    const f = clamp(Number(frac) || 0, 0, 1);
    needle.rotation.z = (0.5 - f) * Math.PI * 1.5;
  };
  return { group: grp, needle, setFraction };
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
  const r = opts.radius || 0.068;
  const knob = new THREE.Mesh(
    vp.track(new THREE.CylinderGeometry(r, r * 1.05, r * 1.04, 22)),
    pbrMat(vp, 'knurledBrass')
  );
  const cap = new THREE.Mesh(
    vp.track(new THREE.CylinderGeometry(r * 0.84, r * 0.84, r * 0.18, 20)),
    pbrMat(vp, 'brass')
  );
  cap.position.y = r * 0.54;
  const ringMat = vp.track(new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.42,
    roughness: 0.34,
    metalness: 0.58
  }));
  const ring = new THREE.Mesh(
    vp.track(new THREE.TorusGeometry(r * 1.15, 0.0072, 10, 26)),
    ringMat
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
export function addInstrumentDisplay(vp, group, position, width, height = width / 2, {attached = false} = {}) {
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
  sprite.renderOrder = 20;
  sprite.userData.instrumentDisplay = true;
  sprite.userData.attachedLabel = attached;
  // The readout is an annotation, so structural posts must not erase its text.
  material.depthTest = false;
  group.add(sprite);
  let previous;
  return {
    sprite,
    paint(key, draw) {
      if (previous === key) return;
      previous = key;
      sprite.userData.reading = key;
      g.clearRect(0, 0, canvas.width, canvas.height);
      const cw = canvas.width, ch = canvas.height;
      const traceCard = (x, y, w, h, r) => {
        g.beginPath();
        if (typeof g.roundRect === 'function') {
          g.roundRect(x, y, w, h, r);
        } else {
          g.moveTo(x + r, y);
          g.lineTo(x + w - r, y);
          g.quadraticCurveTo(x + w, y, x + w, y + r);
          g.lineTo(x + w, y + h - r);
          g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
          g.lineTo(x + r, y + h);
          g.quadraticCurveTo(x, y + h, x, y + h - r);
          g.lineTo(x, y + r);
          g.quadraticCurveTo(x, y, x + r, y);
          g.closePath();
        }
      };
      // Studio dark TelemetriKarti faceplate with ambient accent glow, glass gloss & micro-rivets
      const bg = g.createLinearGradient(0, 0, 0, ch);
      bg.addColorStop(0, '#1a283a');
      bg.addColorStop(0.55, '#111c2d');
      bg.addColorStop(1, '#0b1322');
      g.fillStyle = bg;
      g.strokeStyle = '#3d4f60';
      g.lineWidth = 3.2;
      traceCard(3, 3, cw - 6, ch - 6, 16);
      g.fill();
      g.stroke();
      g.save();
      traceCard(4, 4, cw - 8, ch - 8, 15);
      g.clip();
      const topGlow = g.createLinearGradient(0, 4, 0, Math.min(54, ch * 0.42));
      topGlow.addColorStop(0, 'rgba(45, 212, 191, 0.22)');
      topGlow.addColorStop(1, 'rgba(45, 212, 191, 0)');
      g.fillStyle = topGlow;
      g.fillRect(4, 4, cw - 8, Math.min(54, ch * 0.42));
      // Subtle diagonal glass glare wedge
      g.fillStyle = 'rgba(255, 255, 255, 0.035)';
      g.beginPath();
      g.moveTo(4, 4);
      g.lineTo(cw * 0.48, 4);
      g.lineTo(cw * 0.24, ch - 4);
      g.lineTo(4, ch - 4);
      g.closePath();
      g.fill();
      // Signature top teal accent bar (#2DD4BF)
      g.fillStyle = '#2dd4bf';
      g.fillRect(4, 4, cw - 8, 6.5);
      g.restore();
      // Inner anodized hairline lip
      g.strokeStyle = 'rgba(226, 232, 240, 0.14)';
      g.lineWidth = 1.2;
      traceCard(6.5, 6.5, cw - 13, ch - 13, 13);
      g.stroke();
      // Delicate metallic corner rivet pins
      g.fillStyle = 'rgba(148, 163, 184, 0.48)';
      for (const [rx, ry] of [[15, 19], [cw - 15, 19], [15, ch - 14], [cw - 15, ch - 14]]) {
        g.beginPath();
        g.arc(rx, ry, 2.6, 0, Math.PI * 2);
        g.fill();
      }
      // Readouts mix centred headings and right-aligned columns. Restore even
      // on a failed paint so the next value starts from the same canvas state.
      if (!g.__clampedFillText && typeof g.fillText === 'function') {
        const origFillText = g.fillText.bind(g);
        g.fillText = function clampedFillText(text, x, y, maxWidth) {
          if (Number.isFinite(x)) {
            const align = g.textAlign || 'left';
            const pad = 14;
            let avail;
            if (align === 'center') avail = Math.max(40, Math.min(x - pad, cw - pad - x) * 2);
            else if (align === 'right' || align === 'end') avail = Math.max(40, x - pad);
            else avail = Math.max(40, cw - pad - x);
            const effMax = (Number.isFinite(maxWidth) && maxWidth > 0) ? Math.min(maxWidth, avail) : avail;
            return origFillText(text, x, y, effMax);
          }
          return (Number.isFinite(maxWidth) && maxWidth > 0) ? origFillText(text, x, y, maxWidth) : origFillText(text, x, y);
        };
        g.__clampedFillText = true;
      }
      g.save();
      try {
        draw(g);
      } finally {
        g.restore();
      }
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

/** Null-safe procedural THREE.CanvasTexture builder tracked cleanly via vp.track() */
export function makeRigCanvasTex(vp, w, h, drawFn, opts = {}) {
  const THREE = vp?.THREE;
  if (!THREE || typeof THREE.CanvasTexture !== 'function') return null;
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
  const canvas = document.createElement('canvas');
  if (!canvas) return null;
  canvas.width = w;
  canvas.height = h;
  const g = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  if (!g) return null;
  try {
    drawFn(g, w, h);
  } catch (_) {
    return null;
  }
  const tex = vp.track(new THREE.CanvasTexture(canvas));
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  if (opts.repeatX || opts.repeatY) {
    if (THREE.RepeatWrapping) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
    tex.repeat?.set?.(opts.repeatX || 1, opts.repeatY || 1);
  }
  tex.needsUpdate = true;
  return tex;
}

/** Anodized miter-framed laboratory display/grid board with corner brass fasteners & procedural texture face */
export function addFramedBoard3D(vp, parent, w, h, d, tex, x, y, z, rotX = 0, rotY = 0, accentHex = 0x2dd4bf) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const frameMat = pbrMat(vp, 'darkSteel');
  const brassMat = pbrMat(vp, 'brass');
  const railT = Math.max(0.032, Math.min(w, h) * 0.036);
  const back = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w, h, d)), pbrMat(vp, 'castIron'));
  back.castShadow = true;
  back.receiveShadow = true;
  grp.add(back);
  const topRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w + railT, railT, d + 0.028)), frameMat);
  topRail.position.y = h * 0.5;
  const botRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w + railT, railT, d + 0.028)), frameMat);
  botRail.position.y = -h * 0.5;
  const leftRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(railT, h, d + 0.028)), frameMat);
  leftRail.position.x = -w * 0.5;
  const rightRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(railT, h, d + 0.028)), frameMat);
  rightRail.position.x = w * 0.5;
  const accentBar = new THREE.Mesh(
    vp.track(new THREE.BoxGeometry(w - railT * 0.5, 0.016, 0.012)),
    customMat(vp, { color: accentHex, emissive: accentHex, emissiveIntensity: 0.45, roughness: 0.28 })
  );
  accentBar.position.set(0, h * 0.5 - railT * 0.45, d * 0.5 + 0.012);
  grp.add(topRail, botRail, leftRail, rightRail, accentBar);
  const faceOpts = tex
    ? { map: tex, roughness: 0.52, metalness: 0.06 }
    : { color: 0x0f1b2d, roughness: 0.6, metalness: 0.08 };
  const face = new THREE.Mesh(vp.track(new THREE.PlaneGeometry(w - railT * 0.6, h - railT * 0.6)), customMat(vp, faceOpts));
  face.position.z = d * 0.5 + 0.004;
  grp.add(face);
  const boltGeo = vp.track(new THREE.CylinderGeometry(railT * 0.28, railT * 0.28, 0.018, 6));
  boltGeo.rotateX?.(Math.PI / 2);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const b = new THREE.Mesh(boltGeo, brassMat);
      b.position.set(sx * (w * 0.5 - railT * 0.05), sy * (h * 0.5 - railT * 0.05), d * 0.5 + 0.018);
      grp.add(b);
    }
  }
  grp.position.set(x, y, z);
  grp.rotation.set(rotX, rotY, 0);
  if (w > 1.6 && h > 1.4 && z < 0) grp.userData.backingPanel = true;
  parent.add(grp);
  return { group: grp, face };
}

/** Extruded brushed-aluminum optical / kinematics metric rail with dark T-slot, rubber feet & graduated scale */
export function addMetricRail3D(vp, parent, len, y = 0, z = 0, width = 0.28, ticks = 24) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const body = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len, 0.09, width)), pbrMat(vp, 'steel'));
  body.position.y = 0.065;
  body.receiveShadow = true;
  const slot = new THREE.Mesh(vp.track(new THREE.BoxGeometry(len - 0.04, 0.018, width * 0.26)), pbrMat(vp, 'darkSteel'));
  slot.position.y = 0.106;
  const tex = makeRigCanvasTex(vp, 512, 64, (g, w, h) => {
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#cbd5e1';
    for (let i = 0; i <= ticks; i++) {
      const x = 10 + (i / ticks) * (w - 20);
      const major = i % 5 === 0;
      g.fillRect(x - (major ? 1.2 : 0.6), 0, major ? 2.4 : 1.2, major ? 34 : 18);
      if (major) {
        g.font = 'bold 16px monospace';
        g.textAlign = 'center';
        g.fillText(String(i * 5), x, 54);
      }
    }
  });
  const scalePlane = new THREE.Mesh(
    vp.track(new THREE.PlaneGeometry(len - 0.1, 0.062)),
    customMat(vp, tex ? { map: tex, roughness: 0.42, metalness: 0.1 } : { color: 0x1e293b, roughness: 0.5 })
  );
  scalePlane.position.set(0, 0.065, width * 0.5 + 0.003);
  grp.add(body, slot, scalePlane);
  const capGeo = vp.track(new THREE.BoxGeometry(0.065, 0.125, width + 0.03));
  const footGeo = vp.track(new THREE.CylinderGeometry(width * 0.34, width * 0.40, 0.036, 12));
  for (const sx of [-1, 1]) {
    const cap = new THREE.Mesh(capGeo, pbrMat(vp, 'darkSteel'));
    cap.position.set(sx * (len * 0.5 + 0.025), 0.072, 0);
    const foot = new THREE.Mesh(footGeo, pbrMat(vp, 'knurledSteel'));
    foot.position.set(sx * (len * 0.42), 0.018, 0);
    grp.add(cap, foot);
  }
  grp.position.set(0, y, z);
  parent.add(grp);
  addContactAO(vp, parent, 0, y + 0.004, z, len + 0.25, width + 0.28);
  return grp;
}

/** Array of machined metallic cooling / condenser / evaporator heatsink fins */
export function addCoolingFinStack3D(vp, parent, count, w, h, d, spacing, x, y, z, mat) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const geo = vp.track(new THREE.BoxGeometry(w, h, d));
  const span = (count - 1) * spacing;
  for (let i = 0; i < count; i++) {
    const fin = new THREE.Mesh(geo, mat);
    fin.position.x = -span * 0.5 + i * spacing;
    grp.add(fin);
  }
  grp.position.set(x, y, z);
  parent.add(grp);
  return grp;
}

/** Turned flange collar mount surrounded by hex brass anchor bolts */
export function addCollarMount3D(vp, parent, r, h, x, y, z, mat, bolts = 6) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const flange = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(r, r * 1.08, h, 20)), mat);
  flange.position.y = h * 0.5;
  const hub = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(r * 0.58, r * 0.64, h * 1.45, 16)), pbrMat(vp, 'darkSteel'));
  hub.position.y = h * 0.9;
  grp.add(flange, hub);
  const bGeo = vp.track(new THREE.CylinderGeometry(Math.max(0.012, r * 0.11), Math.max(0.012, r * 0.11), h * 0.55, 6));
  const bMat = pbrMat(vp, 'brass');
  for (let i = 0; i < bolts; i++) {
    const a = (i / bolts) * Math.PI * 2;
    const b = new THREE.Mesh(bGeo, bMat);
    b.position.set(Math.cos(a) * r * 0.78, h + h * 0.16, Math.sin(a) * r * 0.78);
    grp.add(b);
  }
  grp.position.set(x, y, z);
  parent.add(grp);
  return grp;
}

/** Diagonal cross-braced steel lattice gantry truss tower */
export function addTrussTower3D(vp, parent, x, yBot, z, w, h, mat, bays = 5) {
  const THREE = vp.THREE;
  const grp = new THREE.Group();
  const hw = w * 0.5;
  const legGeo = vp.track(new THREE.CylinderGeometry(0.018, 0.020, h, 8));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, mat);
      leg.position.set(sx * hw, h * 0.5, sz * hw);
      grp.add(leg);
    }
  }
  const bayH = h / bays;
  const braceGeo = vp.track(new THREE.CylinderGeometry(0.009, 0.009, 1, 6));
  const rungGeo = vp.track(new THREE.BoxGeometry(w, 0.016, 0.016));
  for (let i = 0; i < bays; i++) {
    const y0 = i * bayH;
    const y1 = y0 + bayH;
    const rF = new THREE.Mesh(rungGeo, mat);
    rF.position.set(0, y1, hw);
    const rB = new THREE.Mesh(rungGeo, mat);
    rB.position.set(0, y1, -hw);
    grp.add(rF, rB);
    const d1 = new THREE.Mesh(braceGeo, mat);
    orientCylinderSegment(THREE, d1, -hw, y0, hw, hw, y1, hw, 1);
    const d2 = new THREE.Mesh(braceGeo, mat);
    orientCylinderSegment(THREE, d2, hw, y0, -hw, -hw, y1, -hw, 1);
    grp.add(d1, d2);
  }
  const cap = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w + 0.06, 0.036, w + 0.06)), pbrMat(vp, 'darkSteel'));
  cap.position.y = h + 0.018;
  const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(w + 0.14, 0.045, w + 0.14)), pbrMat(vp, 'castIron'));
  base.position.y = 0.022;
  grp.add(cap, base);
  grp.position.set(x, yBot, z);
  parent.add(grp);
  return grp;
}

/** Emissive translucent torus halo ring for fields, eddies, wavefronts & guides */
export function addGlowingRing3D(vp, parent, r, tube, colorHex, opacity = 0.55, x = 0, y = 0, z = 0, rotX = Math.PI / 2) {
  const THREE = vp.THREE;
  const mat = customMat(vp, {
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.9,
    transparent: true,
    opacity,
    roughness: 0.2,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(vp.track(new THREE.TorusGeometry(r, tube, 10, 36)), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.x = rotX;
  parent.add(mesh);
  return { mesh, mat };
}

/**
 * Mounts a compact, grounded benchtop live-telemetry console on 3D rigs that do not
 * already include an in-scene instrument display sprite, keeping visual polish uniform.
 */
export function attachStudioTelemetryIfMissing(sim, vp, ctx, initialState) {
  const THREE = vp?.THREE;
  const host = vp?.simRoot || ctx?.root || ctx?.group;
  if (!THREE || !host || !sim) return null;

  let hasSprite = false;
  const seen = new Set();
  const scan = (node) => {
    if (!node || hasSprite || seen.has(node)) return;
    seen.add(node);
    if (node.isSprite) { hasSprite = true; return; }
    if (Array.isArray(node.children)) {
      for (const ch of node.children) scan(ch);
    }
  };
  scan(host);
  if (ctx?.root) scan(ctx.root);
  if (ctx?.group) scan(ctx.group);
  if (hasSprite) return null;

  const grp = new THREE.Group();
  grp.name = "studioTelemetryConsole";
  const castIron = pbrMat(vp, "castIron");
  const darkSteel = pbrMat(vp, "darkSteel");
  const brass = pbrMat(vp, "brass");
  const steel = pbrMat(vp, "steel");
  const glow = pbrMat(vp, "glow", 0x2dd4bf);

  const base = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.92, 0.048, 0.34)), castIron);
  base.position.set(0, 0.024, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  const step = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.80, 0.022, 0.24)), darkSteel);
  step.position.set(0, 0.058, 0);
  grp.add(base, step);

  const boltGeo = vp.track(new THREE.CylinderGeometry(0.015, 0.015, 0.014, 6));
  for (const bx of [-0.39, 0.39]) {
    for (const bz of [-0.12, 0.12]) {
      const bolt = new THREE.Mesh(boltGeo, brass);
      bolt.position.set(bx, 0.053, bz);
      grp.add(bolt);
    }
  }

  const postGeo = vp.track(new THREE.CylinderGeometry(0.02, 0.022, 0.30, 14));
  const collarGeo = vp.track(new THREE.CylinderGeometry(0.034, 0.036, 0.028, 16));
  for (const px of [-0.28, 0.28]) {
    const post = new THREE.Mesh(postGeo, brass);
    post.position.set(px, 0.21, 0);
    const cBot = new THREE.Mesh(collarGeo, steel);
    cBot.position.set(px, 0.08, 0);
    const cTop = new THREE.Mesh(collarGeo, steel);
    cTop.position.set(px, 0.35, 0);
    grp.add(post, cBot, cTop);
  }

  const bar = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.86, 0.042, 0.048)), darkSteel);
  bar.position.set(0, 0.37, 0);
  const led = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.014, 10, 8)), glow);
  led.position.set(-0.36, 0.37, 0.028);
  grp.add(bar, led);
  addContactAO(vp, grp, 0, 0.004, 0, 1.08, 0.48);

  // Place the readout above the instrument bank, including the rear dial.
  const bench=vp._benchMeta;
  const high= /9\.4\.|10\.3\.|11\.2\.|12\.2\./.test(sim.code);
  const mountOptions={
    '9.2.1': [1,2.08],
    '9.2.7': [1,.33],
    '10.4.6': [-1,1.93],
    '10.4.6-ses': [-1,1.94],
    '10.4.4-girisim': [1,2.54],
    '11.1.5': [-1,1.68],
    '12.2.1': [1,3.96],
    '12.2.6': [-1,1.88]
  };
  const [side,lift]=mountOptions[sim.code.slice(4)]??[1,high?1.48:1.06];
  for (const px of [-.28,.28]) {
    const riser = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(.018,.021,lift,12)),steel);
    riser.position.set(px,.37+lift/2,0);
    grp.add(riser);
  }
  bar.position.y+=lift;
  led.position.y+=lift;
  const display = addInstrumentDisplay(vp, grp, [0, .82+lift, .015], 2.05, .86);
  grp.position.set(bench?Math.min(2.36,bench.width/2-.55):2.38,bench?.yTop??0,bench?-.5*bench.depth+.27:-1.08);
  grp.position.x *= side;
  if(sim.code==='FİZ.10.4.4-girisim' && bench) grp.position.z=-bench.depth/2+.045;
  grp.rotation.y = -.26*side;
  host.add(grp);

  const update = (st) => {
    if (!display) return;
    let metrics = [];
    try {
      const m = sim.measure?.(st || {});
      if (Array.isArray(m?.metrics)) metrics = m.metrics.slice(0, 3);
    } catch {}
    const codeStr = String(sim.code || "LAB");
    const rows = metrics.map((item) => {
      const lbl = String(item?.label || "");
      const val = String(item?.value ?? "—");
      const unit = item?.unit ? ` ${String(item.unit)}` : "";
      return [lbl, `${val}${unit}`];
    });
    const key = codeStr + "|" + rows.map(([l, v]) => `${l}=${v}`).join(";");
    display.paint(key, (g) => {
      const cw = 512;
      g.fillStyle = "#2dd4bf";
      g.font = "700 20px \"JetBrains Mono\", monospace";
      g.textAlign = "left";
      g.textBaseline = "middle";
      g.fillText(codeStr, 26, 36, 205);
      const titleShort = String(sim.title || "").slice(0, 26);
      if (titleShort) {
        g.fillStyle = "#94a3b8";
        g.font = "600 17px system-ui, sans-serif";
        g.textAlign = "right";
        g.fillText(titleShort, cw - 26, 36, 242);
      }
      g.strokeStyle = "rgba(148, 163, 184, 0.22)";
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(24, 58);
      g.lineTo(cw - 24, 58);
      g.stroke();

      if (rows.length === 0) {
        g.fillStyle = "#e2e8f0";
        g.font = "600 24px system-ui, sans-serif";
        g.textAlign = "center";
        g.fillText("Canlı Laboratuvar Düzeneği", cw * 0.5, 122);
        return;
      }
      const colors = ["#38bdf8", "#34d399", "#fbbf24"];
      rows.forEach(([lbl, val], idx) => {
        const y = 88 + idx * 36;
        g.fillStyle = "#cbd5e1";
        g.font = "600 19px system-ui, sans-serif";
        g.textAlign = "left";
        g.fillText(lbl, 26, y, 240);
        g.fillStyle = colors[idx % colors.length];
        g.font = "700 22px \"JetBrains Mono\", monospace";
        g.textAlign = "right";
        g.fillText(val, cw - 26, y, 210);
      });
    });
  };
  update(initialState);
  return { group: grp, display, update };
}

/**
 * Mount a clean peripheral studio laboratory hardware frame (rear anodized accessory rail,
 * front metric datum ruler with end stops, dual corner beacon stanchions, engraved CanvasTexture
 * nameplate, and a compact balancing analog reference unit on lighter rigs) well outside the active
 * experiment footprint so every 3D scene reads as a cohesive precision apparatus.
 */
// A matte, single-sided reference grid gives glass, rays and water a dark
// background. Orbiting behind the apparatus exposes the experiment again.
const contrastBoards = new Set([
  '9.4.1', '9.4.3', '9.4.4', '10.4.4-girisim', '11.3.4', '11.3.4-destek',
  '11.3.9', '11.3.10', '11.3.10-goz', '11.3.10-zengin'
]);

function addReferenceBoard(vp, host, code) {
  const T = vp.THREE;
  if (!contrastBoards.has(code) || !T.PlaneGeometry || typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 448;
  const g = canvas.getContext('2d');
  const wash = g.createLinearGradient(0, 0, 0, 448);
  wash.addColorStop(0, '#142940');
  wash.addColorStop(1, '#234862');
  g.fillStyle = wash;
  g.fillRect(0, 0, 1024, 448);
  g.strokeStyle = '#87b4cc24';
  g.beginPath();
  for (let x = 0.5; x < 1024; x += 32) { g.moveTo(x, 0); g.lineTo(x, 448); }
  for (let y = 0.5; y < 448; y += 32) { g.moveTo(0, y); g.lineTo(1024, y); }
  g.stroke();
  g.strokeStyle = '#527389';
  g.lineWidth = 5;
  g.strokeRect(4, 4, 1016, 440);
  const map = vp.track(new T.CanvasTexture(canvas));
  map.colorSpace = T.SRGBColorSpace;
  const bench=vp._benchMeta;
  const thermal=code.startsWith('9.4.');
  const width=(bench?.width??8)-.54;
  const height=thermal?2.12:Math.min(3.36,width*.43);
  const board = new T.Mesh(vp.track(new T.PlaneGeometry(width,height)),
    vp.track(new T.MeshBasicMaterial({map, toneMapped: false})));
  board.name = 'studioReferenceBoard';
  board.position.set(0,(bench?.yTop??0)+height/2+.07,-(bench?.depth??3)/2+.13);
  const trim=pbrMat(vp,'darkSteel');
  for(const sign of [-1,1]){
    const post=new T.Mesh(vp.track(new T.BoxGeometry(.056,height+.1,.062)),trim);
    post.position.set(sign*width/2,-.02,-.024);
    const edge=new T.Mesh(vp.track(new T.BoxGeometry(width,.055,.062)),trim);
    edge.position.set(0,sign*height/2,-.024);
    board.add(post,edge);
  }
  host.add(board);
}

export function attachStudioEnvironmentIfMissing(sim, vp, ctx) {
  const THREE = vp?.THREE;
  const host = vp?.simRoot || ctx?.root || ctx?.group;
  if (!THREE || !host || !sim) return null;
  addReferenceBoard(vp, host, sim.code?.slice(4));
  if (ctx?.skipStudioPerimeter || sim.code==='FİZ.12.1.6') return null;

  let meshCount = 0;
  let alreadyMounted = false;
  const seen = new Set();
  const walk = (node) => {
    if (!node || seen.has(node)) return;
    seen.add(node);
    if (node.name === "studioHardwarePerimeter") { alreadyMounted = true; return; }
    if (node.isMesh) meshCount++;
    if (Array.isArray(node.children)) {
      for (const ch of node.children) walk(ch);
    }
  };
  walk(host);
  if (ctx?.root) walk(ctx.root);
  if (ctx?.group) walk(ctx.group);
  if (alreadyMounted) return null;

  const theme = `${sim.theme || ""} ${sim.title || ""}`.toLocaleLowerCase("tr");
  const accentHex = /optik|ayna|mercek|prizma|kırılma|göz|teleskop/.test(theme) ? 0x06b6d4
    : /dalga|ses|deprem|kırınım|girişim|ultrason/.test(theme) ? 0x38bdf8
    : /akışkan|sıvı|basınç|barometre|kaldırma|pascal|bernoulli|venturi|planör/.test(theme) ? 0x0ea5e9
    : /ısı|sıcaklık|termometre|kalorimetre|hâl|genleşme/.test(theme) ? 0xf97316
    : /elektrik|manyet|devre|lamba|ohm|sigorta|akım|mıknatıs|bobin|indüksiyon|transformatör|alternatör|motor|coulomb/.test(theme) ? 0x10b981
    : /atom|fotoelektrik|nükleer|fisyon|füzyon|röntgen|lazer|süperiletken|planck|yarı iletken|diyot|transistör/.test(theme) ? 0xa78bfa
    : 0xf59e0b;

  const grp = new THREE.Group();
  grp.name = "studioHardwarePerimeter";
  const darkSteel = pbrMat(vp, "darkSteel");
  const steel = pbrMat(vp, "steel");
  const castIron = pbrMat(vp, "castIron");
  const brass = pbrMat(vp, "brass");
  const rulerMat = pbrMat(vp, "ruler");
  const glow = pbrMat(vp, "glow", accentHex);

  // Rear modular accessory rail along back bench perimeter (z = -1.52)
  const rearRail = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.6, 0.042, 0.068)), darkSteel);
  rearRail.position.set(0, 0.095, -1.52);
  const rearTrim = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.52, 0.012, 0.018)), glow);
  rearTrim.position.set(0, 0.118, -1.488);
  grp.add(rearRail, rearTrim);

  const footGeo = vp.track(new THREE.BoxGeometry(0.16, 0.028, 0.16));
  const stemGeo = vp.track(new THREE.CylinderGeometry(0.022, 0.026, 0.085, 12));
  const boltGeo = vp.track(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 6));
  for (const rx of [-2.45, -0.82, 0.82, 2.45]) {
    const foot = new THREE.Mesh(footGeo, castIron);
    foot.position.set(rx, 0.014, -1.52);
    const stem = new THREE.Mesh(stemGeo, steel);
    stem.position.set(rx, 0.056, -1.52);
    const bolt = new THREE.Mesh(boltGeo, brass);
    bolt.position.set(rx, 0.122, -1.52);
    grp.add(foot, stem, bolt);
  }

  // Dual low-profile rear corner optical/status alignment stanchions
  const towerGeo = vp.track(new THREE.CylinderGeometry(0.032, 0.042, 0.34, 14));
  const collarGeo = vp.track(new THREE.CylinderGeometry(0.046, 0.046, 0.028, 16));
  const capGeo = vp.track(new THREE.SphereGeometry(0.026, 12, 10));
  for (const sx of [-2.82, 2.82]) {
    const base = new THREE.Mesh(footGeo, castIron);
    base.position.set(sx, 0.014, -1.52);
    const tower = new THREE.Mesh(towerGeo, darkSteel);
    tower.position.set(sx, 0.19, -1.52);
    const collar = new THREE.Mesh(collarGeo, brass);
    collar.position.set(sx, 0.34, -1.52);
    const cap = new THREE.Mesh(capGeo, glow);
    cap.position.set(sx, 0.375, -1.52);
    grp.add(base, tower, collar, cap);
  }

  // Front inlaid metric datum ruler strip & anodized end bumpers (z = 1.32)
  const frontRuler = new THREE.Mesh(vp.track(new THREE.BoxGeometry(5.1, 0.012, 0.095)), rulerMat);
  frontRuler.position.set(0, 0.008, 1.32);
  grp.add(frontRuler);
  const bumpGeo = vp.track(new THREE.BoxGeometry(0.14, 0.036, 0.13));
  for (const bx of [-2.62, 2.62]) {
    const bump = new THREE.Mesh(bumpGeo, darkSteel);
    bump.position.set(bx, 0.018, 1.32);
    const pin = new THREE.Mesh(boltGeo, brass);
    pin.position.set(bx, 0.041, 1.32);
    grp.add(bump, pin);
  }

  // Compact engraved brass-bezel apparatus nameplate at front-left corner
  const plateGrp = new THREE.Group();
  plateGrp.position.set(-2.36, 0.0, 1.10);
  plateGrp.rotation.y = 0.24;
  const plateBase = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.76, 0.032, 0.22)), castIron);
  plateBase.position.y = 0.016;
  plateGrp.add(plateBase);
  const doc = globalThis.document;
  if (doc?.createElement && typeof THREE.CanvasTexture === "function") {
    const cv = doc.createElement("canvas");
    cv.width = 256;
    cv.height = 64;
    const g = cv.getContext?.("2d");
    if (g) {
      g.fillStyle = "#0f172a";
      g.fillRect(0, 0, 256, 64);
      g.strokeStyle = `#${accentHex.toString(16).padStart(6, "0")}`;
      g.lineWidth = 4;
      g.strokeRect(3, 3, 250, 58);
      g.fillStyle = "#f8fafc";
      g.font = "700 22px monospace";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(sim.code || "TYMM LAB"), 128, 33, 238);
    }
    const tex = vp.track(new THREE.CanvasTexture(cv));
    const face = new THREE.Mesh(
      vp.track(new THREE.PlaneGeometry(0.70, 0.17)),
      customMat(vp, { map: tex, roughness: 0.35, metalness: 0.15 })
    );
    face.rotation.x = -Math.PI * 0.36;
    face.position.set(0, 0.056, 0.01);
    plateGrp.add(face);
  }
  grp.add(plateGrp);

  // Add a compact analog bench calibration gauge module at back-left on lighter rigs (<68 meshes)
  let fallbackUnit = null;
  if (meshCount < 68) {
    const unit = new THREE.Group();
    unit.position.set(-2.46, 0.0, -1.08);
    unit.rotation.y = 0.28;
    const chassis = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.68, 0.38, 0.34)), castIron);
    chassis.position.y = 0.21;
    const bezel = new THREE.Mesh(vp.track(new THREE.BoxGeometry(0.62, 0.32, 0.025)), darkSteel);
    bezel.position.set(0, 0.21, 0.168);
    const dialRim = new THREE.Mesh(vp.track(new THREE.TorusGeometry(0.115, 0.014, 10, 24)), brass);
    dialRim.position.set(-0.11, 0.22, 0.184);
    const dial = new THREE.Mesh(vp.track(new THREE.CircleGeometry(0.108, 22)), pbrMat(vp, "dialFace"));
    dial.position.set(-0.11, 0.22, 0.182);
    const knob = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.044, 0.048, 0.045, 16)), pbrMat(vp, "knurledBrass"));
    knob.rotation.x = Math.PI * 0.5;
    knob.position.set(0.17, 0.25, 0.195);
    const led = new THREE.Mesh(vp.track(new THREE.SphereGeometry(0.016, 10, 8)), glow);
    led.position.set(0.17, 0.33, 0.188);
    unit.add(chassis, bezel, dialRim, dial, knob, led);
    for (const fx of [-0.27, 0.27]) {
      for (const fz of [-0.12, 0.12]) {
        const pad = new THREE.Mesh(boltGeo, steel);
        pad.position.set(fx, 0.01, fz);
        unit.add(pad);
      }
      const term = new THREE.Mesh(vp.track(new THREE.CylinderGeometry(0.016, 0.016, 0.04, 10)), brass);
      term.rotation.x = Math.PI * 0.5;
      term.position.set(0.11 + (fx > 0 ? 0.11 : 0), 0.12, 0.19);
      unit.add(term);
    }
    addContactAO(vp, unit, 0, 0.004, 0, 0.84, 0.48);
    grp.add(unit);
    fallbackUnit = unit;
  }

  // Asynchronously mount a topic-matched CC0 PBR scientific instrument GLB at back-left studio corner
  if (typeof window !== "undefined" && window.location?.protocol !== "file:") {
    const propSpec = /optik|ayna|mercek|prizma|kırılma|göz|teleskop/.test(theme)
      ? { file: "vintage_microscope.glb", size: 0.56, rotY: 0.42 }
      : /ısı|sıcaklık|termometre|kalorimetre|hâl|genleşme/.test(theme)
        ? { file: "bunsen_burner.glb", size: 0.48, rotY: 0.3 }
        : /akışkan|sıvı|basınç|barometre|kaldırma|pascal|bernoulli|venturi/.test(theme)
          ? { file: "chemistry_set.glb", size: 0.56, rotY: 0.28 }
          : /elektrik|manyet|devre|lamba|ohm|sigorta|akım|mıknatıs|bobin|indüksiyon|transformatör|alternatör|motor|coulomb/.test(theme)
            ? { file: "brass_compass.glb", size: 0.40, rotY: 0.35 }
            : /atom|fotoelektrik|nükleer|fisyon|füzyon|röntgen|lazer|süperiletken|planck|yarı iletken|diyot|transistör/.test(theme)
              ? { file: "industrial_microscope.glb", size: 0.56, rotY: 0.38 }
              : { file: "pocket_watch.glb", size: 0.34, rotY: 0.3 };
    const propUrl = new URL(`assets/models/cc0/${propSpec.file}`, document.baseURI).href;
    void loadCityGLB(THREE, propUrl, { cache: false }).then((raw) => {
      if (!grp.parent || (vp.simRoot && grp.parent !== vp.simRoot)) return;
      const fitted = normalizeGLBToBox(THREE, raw, {
        targetSize: propSpec.size,
        fitBy: "max",
        anchor: "bottom",
        rotY: propSpec.rotY
      });
      fitted.position.set(-2.46, 0.0, -1.08);
      if (fallbackUnit) fallbackUnit.visible = false;
      grp.add(fitted);
    }).catch(() => {});
  }

  // Corner fittings must land on the tabletop, even on the short optical rails.
  const bench=vp._benchMeta;
  if(bench){
    grp.scale.set(Math.min(1,(bench.width-.32)/5.8),1,Math.min(1,(bench.depth-.36)/3.2));
    grp.position.y=bench.yTop;
    frontRuler.visible=false; // the machined bench already has a ruler
  }
  host.add(grp);
  return grp;
}
