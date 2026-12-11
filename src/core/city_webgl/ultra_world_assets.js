/**
 * Ultra-Realistic Vehicles, Maritime Fleet, University Campus Architecture & Coastal Bay Assets
 * for the Expanded TYMM Fizik Şehri 3D Metropolis.
 */

function setShadows(obj, cast = true, receive = true) {
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = cast;
      o.receiveShadow = receive;
    }
  });
  return obj;
}

function makeCylinderBetween(THREE, parent, p0, p1, r, mat, segs = 8) {
  const dir = new THREE.Vector3().subVectors(p1, p0);
  const len = dir.length();
  if (len < 0.001) return null;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, segs), mat);
  m.position.copy(p0).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(m);
  return m;
}

function makeSoftBeamTexture(THREE, rgbaCore = 'rgba(255, 244, 210, 0.42)') {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0.0, rgbaCore);
  g.addColorStop(0.5, 'rgba(255, 240, 200, 0.14)');
  g.addColorStop(1.0, 'rgba(255, 240, 200, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let cachedWakeTex = null;
function getWakeTexture(THREE) {
  if (cachedWakeTex) return cachedWakeTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 256);

  // V-shaped frothy maritime wake with twin Kelvin arms + central propeller wash
  for (const dir of [-1, 1]) {
    const grad = ctx.createLinearGradient(64, 10, 64 + dir * 56, 250);
    grad.addColorStop(0.0, 'rgba(240, 249, 255, 0.78)');
    grad.addColorStop(0.45, 'rgba(224, 242, 254, 0.36)');
    grad.addColorStop(1.0, 'rgba(224, 242, 254, 0.0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(64 + dir * 6, 8);
    ctx.quadraticCurveTo(64 + dir * 24, 110, 64 + dir * 54, 246);
    ctx.stroke();
  }
  const wash = ctx.createLinearGradient(0, 8, 0, 240);
  wash.addColorStop(0.0, 'rgba(255, 255, 255, 0.58)');
  wash.addColorStop(0.5, 'rgba(224, 242, 254, 0.22)');
  wash.addColorStop(1.0, 'rgba(224, 242, 254, 0.0)');
  ctx.fillStyle = wash;
  ctx.beginPath();
  ctx.moveTo(56, 8);
  ctx.lineTo(72, 8);
  ctx.lineTo(86, 236);
  ctx.lineTo(42, 236);
  ctx.closePath();
  ctx.fill();

  cachedWakeTex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) cachedWakeTex.colorSpace = THREE.SRGBColorSpace;
  return cachedWakeTex;
}

// ---------------------------------------------------------------------------
// 1. ULTRA-REALISTIC AUTOMOBILE (SCULPTED BODY, ROTATING ALLOY WHEELS, HEADLIGHT BEAMS)
// ---------------------------------------------------------------------------

export function createUltraDetailedCar(THREE, mats, bodyHex = 0x1e3a5f, headlightBeamMats = null) {
  const g = new THREE.Group();
  const wheels = [];

  const paintMat = THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({
        color: bodyHex,
        roughness: 0.14,
        metalness: 0.62,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.65
      })
    : new THREE.MeshStandardMaterial({
        color: bodyHex,
        roughness: 0.16,
        metalness: 0.72,
        envMapIntensity: 1.55
      });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0b1522,
    roughness: 0.05,
    metalness: 0.92,
    envMapIntensity: 1.85
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.88, metalness: 0.08 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: 0xdbe3ec, roughness: 0.18, metalness: 0.9 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.5 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.12, metalness: 0.95 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(0xfff1c9),
    emissiveIntensity: 2.1,
    roughness: 0.1
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: new THREE.Color(0xff1f1f),
    emissiveIntensity: 1.9,
    roughness: 0.16
  });

  // Sculpted side-profile extruded chassis (+Z forward, Y up)
  const profile = new THREE.Shape();
  profile.moveTo(-0.74, 0.12); // rear diffuser bottom
  profile.lineTo(0.75, 0.12);  // front splitter bottom
  profile.lineTo(0.79, 0.21);  // front bumper nose
  profile.quadraticCurveTo(0.76, 0.33, 0.58, 0.36); // sculpted hood slope
  profile.lineTo(0.32, 0.38);  // base of windshield
  profile.lineTo(0.14, 0.56);  // roof front edge
  profile.lineTo(-0.34, 0.55); // roof rear edge
  profile.quadraticCurveTo(-0.56, 0.42, -0.73, 0.36); // fastback trunk & spoiler lip
  profile.lineTo(-0.78, 0.24); // rear bumper
  profile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 0.62,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.03,
    bevelSegments: 3
  });
  // Extrude is in XY with depth along +Z -> rotate so profile X maps to +Z (forward) and depth centers on X!
  bodyGeo.translate(0, 0, -0.31);
  bodyGeo.rotateY(-Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, paintMat);
  g.add(body);

  // Dark carbon lower side skirts, front splitter & rear diffuser
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.055, 1.48), tireMat);
  skirt.position.set(0, 0.125, 0);
  g.add(skirt);

  // Recessed tinted panoramic greenhouse cabin (windshield, side glass, rear fastback)
  const cabinProfile = new THREE.Shape();
  cabinProfile.moveTo(0.3, 0.37);
  cabinProfile.lineTo(0.13, 0.535);
  cabinProfile.lineTo(-0.33, 0.53);
  cabinProfile.lineTo(-0.54, 0.385);
  cabinProfile.closePath();
  const cabinGeo = new THREE.ExtrudeGeometry(cabinProfile, {
    depth: 0.56,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2
  });
  cabinGeo.translate(0, 0, -0.28);
  cabinGeo.rotateY(-Math.PI / 2);
  const greenhouse = new THREE.Mesh(cabinGeo, glassMat);
  greenhouse.scale.set(1.06, 1.01, 0.99);
  g.add(greenhouse);

  // Panoramic black glass roof cap + shark-fin antenna
  const roofGlass = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.02, 0.44), glassMat);
  roofGlass.position.set(0, 0.575, -0.1);
  g.add(roofGlass);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.065, 0.11), paintMat);
  fin.position.set(0, 0.595, -0.28);
  g.add(fin);

  // Chrome side-view mirrors
  for (const sx of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.03), tireMat);
    stalk.position.set(sx * 0.36, 0.38, 0.22);
    g.add(stalk);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.055, 0.065), paintMat);
    mirror.position.set(sx * 0.4, 0.39, 0.21);
    g.add(mirror);
  }

  // Front radiator grille with chrome surround + license plate
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.04), tireMat);
  grille.position.set(0, 0.22, 0.785);
  g.add(grille);
  const grilleTrim = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.11, 0.025), chromeMat);
  grilleTrim.position.set(0, 0.22, 0.778);
  g.add(grilleTrim);
  const plateF = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.048, 0.015), mats.porcelain);
  plateF.position.set(0, 0.16, 0.798);
  g.add(plateF);
  const plateR = plateF.clone();
  plateR.position.set(0, 0.21, -0.785);
  g.add(plateR);

  // 4 Rotating Multi-Spoke Alloy Wheels with brake calipers & dark wheel-well arches!
  const tireGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.11, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const rimRingGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.116, 14);
  rimRingGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.124, 10);
  hubGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.12, 0.17, 0.022);
  const archGeo = new THREE.TorusGeometry(0.165, 0.026, 8, 16, Math.PI);

  const wheelCoords = [
    [-0.335, 0.145, 0.46],
    [0.335, 0.145, 0.46],
    [-0.335, 0.145, -0.45],
    [0.335, 0.145, -0.45]
  ];

  for (const [wx, wy, wz] of wheelCoords) {
    // Fixed wheel arch & red sport brake caliper inside
    const arch = new THREE.Mesh(archGeo, tireMat);
    arch.rotation.y = Math.PI / 2;
    arch.position.set(Math.sign(wx) * 0.345, wy + 0.02, wz);
    g.add(arch);

    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.065, 0.045), caliperMat);
    caliper.position.set(wx * 0.92, wy + 0.02, wz - 0.04);
    g.add(caliper);

    // Rotating tire + 5-spoke alloy wheel assembly
    const wSpin = new THREE.Group();
    wSpin.position.set(wx, wy, wz);
    wSpin.add(new THREE.Mesh(tireGeo, tireMat));
    wSpin.add(new THREE.Mesh(rimRingGeo, alloyMat));
    wSpin.add(new THREE.Mesh(hubGeo, chromeMat));
    for (let sp = 0; sp < 3; sp++) {
      const spoke = new THREE.Mesh(spokeGeo, chromeMat);
      spoke.rotation.x = (sp / 3) * Math.PI;
      wSpin.add(spoke);
    }
    g.add(wSpin);
    wheels.push(wSpin);
  }

  // Dual LED Headlights + Full-Width LED Taillight Bar
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.04), headlightMat);
    hl.position.set(sx * 0.24, 0.285, 0.775);
    g.add(hl);
  }
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.048, 0.035), taillightMat);
  tailBar.position.set(0, 0.31, -0.775);
  g.add(tailBar);

  // Chrome window beltline trim, door handles & twin chrome rear exhaust tips
  for (const sx of [-1, 1]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.018, 0.92), chromeMat);
    trim.position.set(sx * 0.338, 0.37, -0.06);
    g.add(trim);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.016, 0.09), chromeMat);
    handle.position.set(sx * 0.345, 0.335, 0.06);
    g.add(handle);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.08, 10), chromeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(sx * 0.18, 0.145, -0.78);
    g.add(exhaust);
  }

  // Soft Volumetric Forward Headlight Beams (activated smoothly at dusk/night!)
  if (headlightBeamMats) {
    const beamTex = makeSoftBeamTexture(THREE);
    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    headlightBeamMats.push(beamMat);
    for (const sx of [-1, 1]) {
      const cone = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.3), beamMat);
      cone.rotation.x = -Math.PI / 2;
      cone.position.set(sx * 0.22, 0.07, 1.92);
      g.add(cone);
    }
  }

  g.scale.setScalar(1.42);
  setShadows(g, true, true);
  return { group: g, wheels };
}

// ---------------------------------------------------------------------------
// 2. AUTONOMOUS UNIVERSITY ELECTRIC CAMPUS SHUTTLE BUS (SCULPTED EXTRUDED SHELL)
// ---------------------------------------------------------------------------

export function createCampusElectricShuttle(THREE, mats, accentHex = 0x0ea5e9, headlightBeamMats = null) {
  const g = new THREE.Group();
  const wheels = [];

  const bodyWhite = THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.16, metalness: 0.25, clearcoat: 0.9, clearcoatRoughness: 0.08 })
    : new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.26, metalness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0b1624, roughness: 0.05, metalness: 0.92, envMapIntensity: 1.85 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.88 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: 0xdbe3ec, roughness: 0.18, metalness: 0.9 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.14, metalness: 0.92 });
  const ledCyan = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 1.6 });
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3cc, emissiveIntensity: 2.0 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xff2424, emissiveIntensity: 1.8 });

  // Sculpted beveled aerodynamic side-profile shuttle coach (+Z forward)
  const busProfile = new THREE.Shape();
  busProfile.moveTo(-1.32, 0.16);
  busProfile.lineTo(1.34, 0.16);
  busProfile.quadraticCurveTo(1.44, 0.26, 1.40, 0.48); // sleek curved front bumper
  busProfile.lineTo(1.24, 0.92);                        // raked panoramic windshield
  busProfile.quadraticCurveTo(1.14, 1.00, 0.96, 1.00);  // curved roof brow
  busProfile.lineTo(-1.12, 1.00);                       // flat solar roof deck
  busProfile.quadraticCurveTo(-1.32, 0.98, -1.36, 0.82); // tapered rear crown
  busProfile.lineTo(-1.36, 0.24);
  busProfile.closePath();
  const busGeo = new THREE.ExtrudeGeometry(busProfile, {
    depth: 0.80,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.035,
    bevelSegments: 3
  });
  busGeo.translate(0, 0, -0.40);
  busGeo.rotateY(-Math.PI / 2);
  g.add(new THREE.Mesh(busGeo, bodyWhite));

  // Colored lower livery skirt & dark bumper diffuser
  const livery = new THREE.Mesh(new THREE.BoxGeometry(0.89, 0.22, 2.66), accentMat);
  livery.position.set(0, 0.30, 0);
  g.add(livery);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 2.74), tireMat);
  bumper.position.set(0, 0.17, 0);
  g.add(bumper);

  // Flush panoramic tinted passenger windows + slim vertical window pillars
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.40, 2.28), glassMat);
  sideGlass.position.set(0, 0.68, -0.04);
  g.add(sideGlass);
  for (const pz of [-0.82, -0.18, 0.48]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.91, 0.41, 0.065), bodyWhite);
    pillar.position.set(0, 0.68, pz);
    g.add(pillar);
  }
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.08), glassMat);
  frontGlass.position.set(0, 0.70, 1.32);
  frontGlass.rotation.x = -0.34;
  g.add(frontGlass);
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.36, 0.06), glassMat);
  rearGlass.position.set(0, 0.68, -1.36);
  g.add(rearGlass);

  // Side-view bus mirrors
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.03), tireMat);
    arm.position.set(sx * 0.48, 0.74, 1.24);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.06), accentMat);
    housing.position.set(sx * 0.53, 0.70, 1.25);
    g.add(arm, housing);
  }

  // Glowing cyan LED route display header (+Z front)
  const routeLed = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.075, 0.04), ledCyan);
  routeLed.position.set(0, 0.92, 1.24);
  g.add(routeLed);

  // Rooftop EV battery/HVAC aerodynamic shroud + LiDAR sensor puck
  const hvacPod = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.11, 1.55), mats.brushedTitanium);
  hvacPod.position.set(0, 1.07, -0.1);
  g.add(hvacPod);
  const lidar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.1, 14), mats.steelDark);
  lidar.position.set(0, 1.07, 0.84);
  g.add(lidar);

  // 4 Rotating spoked bus wheels with wheel arches
  const tireGeo = new THREE.CylinderGeometry(0.165, 0.165, 0.13, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.136, 14);
  rimGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.14, 0.18, 0.024);
  const archGeo = new THREE.TorusGeometry(0.185, 0.026, 8, 16, Math.PI);
  for (const [wx, wz] of [[-0.43, 0.84], [0.43, 0.84], [-0.43, -0.84], [0.43, -0.84]]) {
    const arch = new THREE.Mesh(archGeo, tireMat);
    arch.rotation.y = Math.PI / 2;
    arch.position.set(Math.sign(wx) * 0.44, 0.185, wz);
    g.add(arch);
    const w = new THREE.Group();
    w.position.set(wx, 0.165, wz);
    w.add(new THREE.Mesh(tireGeo, tireMat));
    w.add(new THREE.Mesh(rimGeo, alloyMat));
    for (let s = 0; s < 3; s++) {
      const sp = new THREE.Mesh(spokeGeo, chromeMat);
      sp.rotation.x = (s / 3) * Math.PI;
      w.add(sp);
    }
    g.add(w);
    wheels.push(w);
  }

  // Headlights & Taillights
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.065, 0.04), hlMat);
    hl.position.set(sx * 0.28, 0.30, 1.42);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.04), tlMat);
    tl.position.set(sx * 0.28, 0.34, -1.39);
    g.add(tl);
  }

  g.scale.setScalar(1.22);

  if (headlightBeamMats) {
    const beamTex = makeSoftBeamTexture(THREE);
    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    headlightBeamMats.push(beamMat);
    const cone = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.9), beamMat);
    cone.rotation.x = -Math.PI / 2;
    cone.position.set(0, 0.08, 2.75);
    g.add(cone);
  }

  setShadows(g, true, true);
  return { group: g, wheels };
}

// ---------------------------------------------------------------------------
// 3. ULTRA-REALISTIC OCEANOGRAPHIC RESEARCH SHIP ("R/V FİZİK-I")
// ---------------------------------------------------------------------------

export function createUltraResearchShip(THREE, mats) {
  const g = new THREE.Group();
  const hullRed = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45, metalness: 0.25 });
  const hullNavy = new THREE.MeshStandardMaterial({ color: 0x0f2a47, roughness: 0.32, metalness: 0.3 });
  const superWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.26, metalness: 0.18 });
  const safetyOrange = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35, metalness: 0.15 });
  const bridgeGlass = new THREE.MeshStandardMaterial({ color: 0x081524, roughness: 0.06, metalness: 0.92, envMapIntensity: 1.8 });

  // Sculpted ship planform hull (+Z = Bow forward, -Z = Stern aft)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 4.1);
  hullShape.quadraticCurveTo(1.18, 2.7, 1.24, 0.5);
  hullShape.lineTo(1.18, -3.5);
  hullShape.quadraticCurveTo(1.12, -3.9, 0.82, -3.95);
  hullShape.lineTo(-0.82, -3.95);
  hullShape.quadraticCurveTo(-1.12, -3.9, -1.18, -3.5);
  hullShape.lineTo(-1.24, 0.5);
  hullShape.quadraticCurveTo(-1.18, 2.7, 0, 4.1);

  // Red anti-fouling lower boot hull
  const bootGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.36, bevelEnabled: false });
  bootGeo.rotateX(Math.PI / 2);
  const bootHull = new THREE.Mesh(bootGeo, hullRed);
  bootHull.position.y = 0.22;
  g.add(bootHull);

  // Navy main steel freeboard hull
  const mainGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.62, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2 });
  mainGeo.rotateX(Math.PI / 2);
  const mainHull = new THREE.Mesh(mainGeo, hullNavy);
  mainHull.position.y = 0.84;
  g.add(mainHull);

  // Crisp white sheer-strake gunwale coaming
  const sheerGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.1, bevelEnabled: false });
  sheerGeo.rotateX(Math.PI / 2);
  const sheer = new THREE.Mesh(sheerGeo, superWhite);
  sheer.position.y = 0.94;
  sheer.scale.set(1.015, 1, 1.005);
  g.add(sheer);

  // Bulbous bow protrusion at waterline
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), hullRed);
  bulb.scale.set(0.75, 0.72, 1.6);
  bulb.position.set(0, 0.08, 4.05);
  g.add(bulb);

  // Teak aft research work deck + painted Helipad H-marking
  const aftDeck = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.08, 3.1), mats.warmTimber);
  aftDeck.position.set(0, 0.92, -2.15);
  g.add(aftDeck);

  // Helipad disc with crisp CanvasTexture 'H'
  const hc = document.createElement('canvas');
  hc.width = 128;
  hc.height = 128;
  const hctx = hc.getContext('2d');
  hctx.fillStyle = '#334155';
  hctx.fillRect(0, 0, 128, 128);
  hctx.strokeStyle = '#facc15';
  hctx.lineWidth = 8;
  hctx.beginPath();
  hctx.arc(64, 64, 52, 0, Math.PI * 2);
  hctx.stroke();
  hctx.fillStyle = '#ffffff';
  hctx.fillRect(42, 34, 11, 60);
  hctx.fillRect(75, 34, 11, 60);
  hctx.fillRect(42, 58, 44, 12);
  const heliTex = new THREE.CanvasTexture(hc);
  if (THREE.SRGBColorSpace) heliTex.colorSpace = THREE.SRGBColorSpace;
  const helipad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.88, 0.06, 24),
    new THREE.MeshStandardMaterial({ map: heliTex, roughness: 0.78 })
  );
  helipad.position.set(0, 0.99, -2.45);
  g.add(helipad);

  // Forward forecastle deck + anchor windlass
  const foreDeck = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 1.55), mats.darkConcrete);
  foreDeck.position.set(0, 0.96, 2.35);
  g.add(foreDeck);
  const winch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.56, 12), mats.steelDark);
  winch.rotation.z = Math.PI / 2;
  winch.position.set(0, 1.12, 2.75);
  g.add(winch);

  // 3-Tier Stepped White Superstructure & Navigation Bridge
  const deck1 = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.62, 2.65), superWhite);
  deck1.position.set(0, 1.24, 0.45);
  g.add(deck1);
  const deck1Win = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.24, 2.1), bridgeGlass);
  deck1Win.position.set(0, 1.32, 0.45);
  g.add(deck1Win);

  const deck2 = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.52, 1.92), superWhite);
  deck2.position.set(0, 1.81, 0.62);
  g.add(deck2);
  const deck2Win = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.22, 1.5), bridgeGlass);
  deck2Win.position.set(0, 1.86, 0.66);
  g.add(deck2Win);

  // Command Bridge with protruding port/starboard bridge wings!
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.46, 0.96), superWhite);
  bridge.position.set(0, 2.3, 0.88);
  g.add(bridge);
  const bridgeGlazing = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.24, 0.72), bridgeGlass);
  bridgeGlazing.position.set(0, 2.33, 1.02);
  g.add(bridgeGlazing);
  const bridgeRoof = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 1.08), superWhite);
  bridgeRoof.position.set(0, 2.57, 0.88);
  g.add(bridgeRoof);

  // Exhaust Funnel Casing (navy + orange science stripe)
  const funnel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.88, 0.78), hullNavy);
  funnel.position.set(0, 2.42, -0.18);
  g.add(funnel);
  const funnelBand = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 0.81), safetyOrange);
  funnelBand.position.set(0, 2.66, -0.18);
  g.add(funnelBand);

  // Twin Orange Enclosed Lifeboats in Davits on port & starboard flanks
  for (const sx of [-1, 1]) {
    const boat = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.14, 0.44, 6, 10) : new THREE.SphereGeometry(0.22, 12, 8), safetyOrange);
    boat.rotation.x = Math.PI / 2;
    boat.position.set(sx * 1.08, 1.66, -0.08);
    g.add(boat);
  }

  // Tall Integrated Communications Mast + Twin Rotating Radar Scanners + Dual Satcom Radomes
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.11, 1.65, 10), superWhite);
  mast.position.set(0, 3.38, 0.78);
  g.add(mast);
  const yard = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.08), superWhite);
  yard.position.set(0, 3.65, 0.78);
  g.add(yard);

  const radarTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.075, 0.12), superWhite);
  radarTop.position.set(0, 4.24, 0.78);
  g.add(radarTop);
  const radarMid = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.1), mats.steelDark);
  radarMid.position.set(0, 3.74, 0.94);
  g.add(radarMid);

  // Dual White VSAT Satcom Radomes on bridge roof
  for (const sx of [-0.62, 0.62]) {
    const domePed = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.24, 10), superWhite);
    domePed.position.set(sx, 2.72, 0.68);
    g.add(domePed);
    const radome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), mats.porcelain);
    radome.position.set(sx, 2.96, 0.68);
    g.add(radome);
  }

  // Stern Copper Oceanographic A-Frame Gantry Crane + Side Knuckle-Boom Crane
  makeCylinderBetween(THREE, g, new THREE.Vector3(-0.88, 0.95, -3.65), new THREE.Vector3(-0.62, 2.25, -4.08), 0.055, mats.copper, 8);
  makeCylinderBetween(THREE, g, new THREE.Vector3(0.88, 0.95, -3.65), new THREE.Vector3(0.62, 2.25, -4.08), 0.055, mats.copper, 8);
  makeCylinderBetween(THREE, g, new THREE.Vector3(-0.62, 2.25, -4.08), new THREE.Vector3(0.62, 2.25, -4.08), 0.06, mats.copper, 8);

  // Port (red), Starboard (green) & Masthead (warm white) marine navigation lights
  const portLight = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  portLight.position.set(1.25, 2.46, 0.95);
  g.add(portLight);
  const stbdLight = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  stbdLight.position.set(-1.25, 2.46, 0.95);
  g.add(stbdLight);
  const mastLight = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), mats.lampGlow);
  mastLight.position.set(0, 4.35, 0.78);
  g.add(mastLight);

  // Realistic Textured V-Wake Foam behind stern
  const wakeMat = new THREE.MeshBasicMaterial({
    map: getWakeTexture(THREE),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 11.5), wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.05, -9.2);
  g.add(wake);

  setShadows(g, true, true);
  wake.castShadow = false;
  wake.receiveShadow = false;

  return { group: g, radars: [radarTop, radarMid], wake };
}

// ---------------------------------------------------------------------------
// 4. LUXURY TWIN-DECK MOTOR YACHT & UNIVERSITY CATAMARAN FERRY & SAILBOAT
// ---------------------------------------------------------------------------

export function createUltraMotorYacht(THREE, mats) {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18, metalness: 0.22 });
  const navyMat = new THREE.MeshStandardMaterial({ color: 0x162e4d, roughness: 0.25, metalness: 0.32 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x09131f, roughness: 0.05, metalness: 0.94, envMapIntensity: 1.9 });

  const hull = new THREE.Shape();
  hull.moveTo(0, 3.15);
  hull.quadraticCurveTo(0.84, 1.95, 0.88, 0.15);
  hull.lineTo(0.8, -2.75);
  hull.lineTo(-0.8, -2.75);
  hull.lineTo(-0.88, 0.15);
  hull.quadraticCurveTo(-0.84, 1.95, 0, 3.15);

  const lowerGeo = new THREE.ExtrudeGeometry(hull, { depth: 0.22, bevelEnabled: false });
  lowerGeo.rotateX(Math.PI / 2);
  const lower = new THREE.Mesh(lowerGeo, navyMat);
  lower.position.y = 0.2;
  g.add(lower);

  const upperGeo = new THREE.ExtrudeGeometry(hull, { depth: 0.46, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.025, bevelSegments: 2 });
  upperGeo.rotateX(Math.PI / 2);
  const upper = new THREE.Mesh(upperGeo, whiteMat);
  upper.position.y = 0.64;
  g.add(upper);

  // Teak swim platform & bow deck
  const teakDeck = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 4.4), mats.warmTimber);
  teakDeck.position.set(0, 0.67, -0.35);
  g.add(teakDeck);

  // Swept saloon cabin with panoramic dark wraparound glass
  const saloon = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.5, 2.55), whiteMat);
  saloon.position.set(0, 0.95, -0.25);
  g.add(saloon);
  const saloonGlass = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.3, 2.2), glassMat);
  saloonGlass.position.set(0, 0.97, -0.15);
  g.add(saloonGlass);

  // Flybridge upper deck + sculpted radar arch + white satcom dome
  const flyDeck = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.12, 1.85), whiteMat);
  flyDeck.position.set(0, 1.26, -0.45);
  g.add(flyDeck);
  const flyScreen = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.22, 0.42), glassMat);
  flyScreen.position.set(0, 1.4, 0.26);
  flyScreen.rotation.x = -0.35;
  g.add(flyScreen);

  const radarArch = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.065, 8, 20, Math.PI), whiteMat);
  radarArch.position.set(0, 1.32, -0.78);
  radarArch.rotation.x = -0.22;
  g.add(radarArch);
  const sat = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), mats.porcelain);
  sat.position.set(0, 2.04, -0.92);
  g.add(sat);

  const wakeMat = new THREE.MeshBasicMaterial({
    map: getWakeTexture(THREE),
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 8.2), wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.05, -6.4);
  g.add(wake);

  setShadows(g, true, true);
  wake.castShadow = false;
  wake.receiveShadow = false;
  return { group: g, wake };
}

export function createCampusCatamaranFerry(THREE, mats) {
  const g = new THREE.Group();
  const hullWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.25 });
  const accentTeal = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.28, metalness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x091624, roughness: 0.06, metalness: 0.92, envMapIntensity: 1.8 });

  // Twin slender wave-piercing hulls
  const sponson = new THREE.Shape();
  sponson.moveTo(0, 2.8);
  sponson.quadraticCurveTo(0.28, 1.6, 0.28, -2.5);
  sponson.lineTo(-0.28, -2.5);
  sponson.quadraticCurveTo(-0.28, 1.6, 0, 2.8);
  const hullGeo = new THREE.ExtrudeGeometry(sponson, { depth: 0.56, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 2 });
  hullGeo.rotateX(Math.PI / 2);

  for (const sx of [-0.72, 0.72]) {
    const h = new THREE.Mesh(hullGeo, hullWhite);
    h.position.set(sx, 0.52, 0);
    g.add(h);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 4.2), accentTeal);
    stripe.position.set(sx, 0.44, -0.15);
    g.add(stripe);
  }

  // Bridging main deck & panoramic glazed passenger cabin
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.18, 4.35), hullWhite);
  deck.position.set(0, 0.62, -0.2);
  g.add(deck);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.62, 3.25), hullWhite);
  cabin.position.set(0, 1.0, -0.15);
  g.add(cabin);
  const windows = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.36, 2.95), glassMat);
  windows.position.set(0, 1.02, -0.05);
  g.add(windows);

  // Upper wheelhouse bridge + mast
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.42, 1.35), hullWhite);
  bridge.position.set(0, 1.5, 0.52);
  g.add(bridge);
  const bGlass = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 1.1), glassMat);
  bGlass.position.set(0, 1.54, 0.62);
  g.add(bGlass);

  const wakeMat = new THREE.MeshBasicMaterial({
    map: getWakeTexture(THREE),
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 9.0), wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.05, -6.6);
  g.add(wake);

  setShadows(g, true, true);
  wake.castShadow = false;
  wake.receiveShadow = false;
  return { group: g, wake };
}

export function createCoastalSailboat(THREE, mats, accentHex = 0x0ea5e9) {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.24, metalness: 0.14 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xfffdf7, roughness: 0.65, metalness: 0.02, side: THREE.DoubleSide });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35, metalness: 0.25 });

  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 2.15);
  hullShape.quadraticCurveTo(0.62, 0.85, 0.56, -1.75);
  hullShape.lineTo(-0.56, -1.75);
  hullShape.quadraticCurveTo(-0.62, 0.85, 0, 2.15);

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.46, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 2 });
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, whiteMat);
  hull.position.y = 0.44;
  g.add(hull);

  const teak = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 2.6), mats.warmTimber);
  teak.position.set(0, 0.46, -0.2);
  g.add(teak);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 1.2), whiteMat);
  cabin.position.set(0, 0.6, 0.05);
  g.add(cabin);

  // Tall aluminum mast + boom + spreaders
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 4.4, 10), mats.brushedTitanium);
  mast.position.set(0, 2.65, 0.25);
  g.add(mast);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.85, 8), mats.brushedTitanium);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, 1.12, -0.68);
  g.add(boom);

  // Curved triangular Mainsail & Foresail Jib
  const mainSailShape = new THREE.Shape();
  mainSailShape.moveTo(0, 0);
  mainSailShape.lineTo(1.75, 0);
  mainSailShape.quadraticCurveTo(0.95, 1.9, 0, 3.65);
  mainSailShape.closePath();
  const mainSailGeo = new THREE.ShapeGeometry(mainSailShape, 8);
  mainSailGeo.rotateY(Math.PI / 2);
  const mainSail = new THREE.Mesh(mainSailGeo, sailMat);
  mainSail.position.set(0.04, 1.14, 0.22);
  mainSail.rotation.y = 0.14; // slightly billowed out
  g.add(mainSail);

  const jibShape = new THREE.Shape();
  jibShape.moveTo(0, 0);
  jibShape.lineTo(-1.55, 0.1);
  jibShape.quadraticCurveTo(-0.7, 1.75, 0, 3.45);
  jibShape.closePath();
  const jibGeo = new THREE.ShapeGeometry(jibShape, 8);
  jibGeo.rotateY(Math.PI / 2);
  const jib = new THREE.Mesh(jibGeo, sailMat);
  jib.position.set(-0.04, 1.05, 0.34);
  jib.rotation.y = 0.1;
  g.add(jib);

  // Hull accent stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.08, 2.4), accentMat);
  stripe.position.set(0, 0.32, -0.15);
  g.add(stripe);

  setShadows(g, true, true);
  return { group: g };
}

// ---------------------------------------------------------------------------
// 5. UNIVERSITY CAMPUS ARCHITECTURE (GATEHOUSE, FOUNTAIN, LIBRARY, EV PARKING, TREES)
// ---------------------------------------------------------------------------

export function createCampusGatehouse(THREE, mats, accentHex = 0x0ea5e9) {
  const g = new THREE.Group();
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.5
  });

  // Spans across a 3.8-wide road along Z (road runs along X, so pylons stand at z = ±2.55!)
  for (const sz of [-1, 1]) {
    const pz = sz * 2.55;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.52, 1.25), mats.darkConcrete);
    base.position.set(0, 0.26, pz);
    g.add(base);

    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.92, 3.45, 0.92), mats.travertine);
    pylon.position.set(0, 2.22, pz);
    g.add(pylon);

    // Fluted bronze vertical accent inlay
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.8, 0.16), mats.steelDark);
    strip.position.set(0, 2.22, pz);
    g.add(strip);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 1.18), mats.travertine);
    cap.position.set(0, 4.02, pz);
    g.add(cap);

    // Side pedestrian portal arch flanking the main vehicular archway
    const outerZ = sz * 4.2;
    const outerCol = new THREE.Mesh(new THREE.BoxGeometry(0.54, 2.85, 0.54), mats.travertine);
    outerCol.position.set(0, 1.42, outerZ);
    g.add(outerCol);
    const sideLint = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 1.85), mats.travertine);
    sideLint.position.set(0, 2.88, sz * 3.45);
    g.add(sideLint);
  }

  // Grand overhead university portal lintel beam (high 3.65m clearance for buses & shuttles!)
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.66, 6.2), mats.travertine);
  lintel.position.set(0, 3.88, 0);
  g.add(lintel);
  const topCornice = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.18, 6.5), mats.steelDark);
  topCornice.position.set(0, 4.3, 0);
  g.add(topCornice);

  // Illuminated Grade-Accent Architectural Frieze Bar on both faces of the gatehouse!
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 5.4), accentMat);
  frieze.position.set(0, 3.88, 0);
  g.add(frieze);

  // Warm soffit downlights underneath archway
  for (const lz of [-1.2, 0, 1.2]) {
    const light = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 10), mats.lampGlow);
    light.position.set(0, 3.53, lz);
    g.add(light);
  }

  return setShadows(g, true, true);
}

export function createCampusQuadFountain(THREE, mats) {
  const g = new THREE.Group();

  // Octagonal stepped travertine base
  const step = new THREE.Mesh(new THREE.CylinderGeometry(2.92, 3.12, 0.14, 8), mats.travertine);
  step.position.y = 0.07;
  g.add(step);

  // True recessed octagonal basin coping wall (8 stone curb segments surrounding the open water!)
  const wallR = 2.48;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.42, 0.28), mats.travertine);
    seg.position.set(Math.sin(a) * wallR, 0.34, Math.cos(a) * wallR);
    seg.rotation.y = a;
    g.add(seg);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.08, 0.36), mats.travertine);
    cap.position.set(Math.sin(a) * wallR, 0.56, Math.cos(a) * wallR);
    cap.rotation.y = a;
    g.add(cap);
  }

  // Shimmering open turquoise reflecting pool clearly visible inside the stone coping!
  const poolWater = new THREE.Mesh(
    new THREE.CylinderGeometry(2.38, 2.38, 0.3, 24),
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.18,
      roughness: 0.06,
      metalness: 0.52
    })
  );
  poolWater.position.y = 0.32;
  g.add(poolWater);

  // Subtle concentric water-ripple rings on pool surface
  const rippleMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45 });
  for (const rr of [0.95, 1.55, 2.05]) {
    const rip = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.014, 6, 32), rippleMat);
    rip.rotation.x = Math.PI / 2;
    rip.position.y = 0.48;
    g.add(rip);
  }

  // Two-tier carved stone & bronze architectural fountain centerpiece
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.78, 16), mats.steelDark);
  ped.position.y = 0.68;
  g.add(ped);

  const bowl1 = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 0.42, 0.22, 20), mats.brass);
  bowl1.position.y = 1.1;
  g.add(bowl1);
  const bowl1Water = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.04, 20), mats.waterCascade);
  bowl1Water.position.y = 1.21;
  g.add(bowl1Water);

  const stem2 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.64, 14), mats.brass);
  stem2.position.y = 1.48;
  g.add(stem2);

  const bowl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.22, 0.18, 20), mats.brass);
  bowl2.position.y = 1.78;
  g.add(bowl2);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.24, 12), mats.brass);
  nozzle.position.y = 1.96;
  g.add(nozzle);

  // Realistic delicate sparkling fountain spray group (translucent mist + thin graceful water filaments!)
  const plume = new THREE.Group();
  plume.position.y = 2.04;
  const jetMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.16,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    roughness: 0.08
  });

  // Central aerated column + foaming mist crown
  const centerJet = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.022, 0.56, 10), jetMat);
  centerJet.position.y = 0.28;
  plume.add(centerJet);
  const mistCrown = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), jetMat);
  mistCrown.scale.set(1.1, 0.72, 1.1);
  mistCrown.position.y = 0.58;
  plume.add(mistCrown);

  // 6 Delicate parabolic water filaments spraying outward from upper bowl into lower pool
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pts = [];
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const r = 0.08 + t * 1.42;
      const y = 0.34 * Math.sin(t * Math.PI * 0.72) - 1.54 * t * t;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const arc = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.011, 6, false), jetMat);
    plume.add(arc);
  }
  g.add(plume);

  // 4 Surrounding curved timber-and-steel campus benches facing the fountain
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bench = createCampusBench(THREE, mats);
    bench.position.set(Math.cos(a) * 3.72, 0.0, Math.sin(a) * 3.72);
    bench.rotation.y = -a + Math.PI / 2;
    g.add(bench);
  }

  setShadows(g, true, true);
  plume.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return { group: g, plume };
}

export function createCampusBench(THREE, mats) {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.07, 0.42), mats.warmTimber);
  seat.position.set(0, 0.34, 0);
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.26, 0.06), mats.warmTimber);
  back.position.set(0, 0.54, -0.18);
  back.rotation.x = -0.15;
  g.add(back);
  for (const sx of [-0.52, 0.52]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.38), mats.steelDark);
    leg.position.set(sx, 0.17, 0);
    g.add(leg);
  }
  return g;
}

export function createCampusLibraryPavilion(THREE, mats, accentHex = 0x0ea5e9) {
  const g = new THREE.Group();
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.3, metalness: 0.5 });

  // Broad circular stepped granite podium
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.68, 0.34, 24), mats.darkConcrete);
  plinth.position.y = 0.17;
  g.add(plinth);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(3.32, 3.38, 0.12, 24), mats.travertine);
  deck.position.y = 0.38;
  g.add(deck);

  // Recessed warm-lit cylindrical glass library drum
  const glassDrum = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.45, 2.45, 28), mats.glassBlue);
  glassDrum.position.y = 1.66;
  g.add(glassDrum);

  // 12 Perimeter travertine colonnade columns supporting cantilevered roof overhang
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.48, 10), mats.travertine);
    col.position.set(Math.cos(a) * 3.02, 1.68, Math.sin(a) * 3.02);
    g.add(col);
  }

  // Warm timber acoustic soffit + cantilevered zinc roof halo + glazed reading dome skylight
  const soffit = new THREE.Mesh(new THREE.CylinderGeometry(3.38, 3.38, 0.1, 28), mats.warmTimber);
  soffit.position.y = 2.94;
  g.add(soffit);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(3.52, 3.46, 0.24, 28), mats.roofZinc);
  roof.position.y = 3.1;
  g.add(roof);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.055, 8, 32), accentMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 3.14;
  g.add(trim);

  const skylight = new THREE.Mesh(
    new THREE.SphereGeometry(1.68, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.44),
    mats.glassTeal
  );
  skylight.position.y = 3.16;
  g.add(skylight);

  // 2 Shaded outdoor student café umbrella tables on the terrace edge
  for (const ang of [0.55, 1.25]) {
    const tx = Math.cos(ang) * 4.15;
    const tz = Math.sin(ang) * 4.15;
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 12), mats.travertine);
    table.position.set(tx, 0.46, tz);
    g.add(table);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.55, 8), mats.steelDark);
    pole.position.set(tx, 0.8, tz);
    g.add(pole);
    const umbrella = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.26, 8), mats.porcelain);
    umbrella.position.set(tx, 1.62, tz);
    g.add(umbrella);
  }

  return setShadows(g, true, true);
}

export function createCampusParkingBay(THREE, mats, parkedColors = [0xf1f5f9, 0x1e3a5f, 0x64748b]) {
  const g = new THREE.Group();

  // Crisp asphalt parking pad with painted white stall markings
  const pc = document.createElement('canvas');
  pc.width = 256;
  pc.height = 192;
  const ctx = pc.getContext('2d');
  ctx.fillStyle = '#2b323d';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.85)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 12, 236, 168);
  for (let i = 1; i < 4; i++) {
    const x = 10 + (i / 4) * 236;
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x, 118);
    ctx.stroke();
  }
  // Subtle green EV charging bay stripe
  ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
  ctx.fillRect(14, 16, 112, 98);
  const padTex = new THREE.CanvasTexture(pc);
  if (THREE.SRGBColorSpace) padTex.colorSpace = THREE.SRGBColorSpace;

  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.09, 3.8),
    new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.88, metalness: 0.05 })
  );
  pad.position.y = 0.045;
  g.add(pad);

  // Cantilevered Steel Solar EV Charging Canopy over the stalls
  for (const sx of [-2.2, 0, 2.2]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 0.14), mats.steelDark);
    col.position.set(sx, 0.96, -1.55);
    g.add(col);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 2.2), mats.steelDark);
    arm.position.set(sx, 1.85, -0.65);
    arm.rotation.x = 0.16;
    g.add(arm);
  }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.08, 2.15), mats.solar);
  canopy.position.set(0, 1.92, -0.65);
  canopy.rotation.x = 0.16;
  g.add(canopy);

  // EV Charging Pedestals + 3 Parked Ultra-Detailed Cars!
  const evGlow = new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.4 });
  const slots = [-1.95, -0.65, 0.65, 1.95];
  for (let i = 0; i < slots.length; i++) {
    const charger = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.68, 0.14), mats.brushedTitanium);
    charger.position.set(slots[i], 0.38, -1.62);
    g.add(charger);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.16), evGlow);
    led.position.set(slots[i], 0.6, -1.62);
    g.add(led);

    if (i < parkedColors.length) {
      const { group: car } = createUltraDetailedCar(THREE, mats, parkedColors[i], null);
      car.scale.setScalar(0.95);
      car.position.set(slots[i], 0.09, -0.38);
      car.rotation.y = i % 2 === 0 ? 0 : Math.PI;
      g.add(car);
    }
  }

  return setShadows(g, true, true);
}

export function createCypressTree(THREE, scale = 1.0) {
  const g = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: 0x463a30, roughness: 0.94 });
  const leafTones = [
    new THREE.MeshStandardMaterial({ color: 0x263b26, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0x334e31, roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: 0x41603b, roughness: 0.88 })
  ];

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, 0.78, 8), bark);
  trunk.position.y = 0.39;
  g.add(trunk);

  // Organic botanical foliage tufts tapering gracefully into a Mediterranean cypress crown (zero hard cone rings!)
  const tuftGeo = new THREE.DodecahedronGeometry(1, 1);
  const tufts = [
    { y: 0.92, rx: 0.38, ry: 0.52, rz: 0.38, ox: 0.0, oz: 0.0, m: 0 },
    { y: 1.38, rx: 0.36, ry: 0.55, rz: 0.34, ox: 0.04, oz: 0.02, m: 1 },
    { y: 1.84, rx: 0.32, ry: 0.52, rz: 0.32, ox: -0.03, oz: 0.03, m: 0 },
    { y: 2.28, rx: 0.27, ry: 0.48, rz: 0.27, ox: 0.02, oz: -0.02, m: 2 },
    { y: 2.68, rx: 0.21, ry: 0.44, rz: 0.21, ox: -0.01, oz: 0.01, m: 1 },
    { y: 3.04, rx: 0.14, ry: 0.38, rz: 0.14, ox: 0.0, oz: 0.0, m: 2 },
    { y: 3.34, rx: 0.08, ry: 0.28, rz: 0.08, ox: 0.0, oz: 0.0, m: 1 }
  ];
  for (let i = 0; i < tufts.length; i++) {
    const t = tufts[i];
    const m = new THREE.Mesh(tuftGeo, leafTones[t.m]);
    m.position.set(t.ox, t.y, t.oz);
    m.scale.set(t.rx, t.ry, t.rz);
    m.rotation.set(i * 0.4, i * 1.1, i * 0.25);
    g.add(m);
  }
  g.scale.setScalar(scale);
  return setShadows(g, true, true);
}

// ---------------------------------------------------------------------------
// 6. COASTAL STONE LIGHTHOUSE & SOARING SEAGULLS
// ---------------------------------------------------------------------------

export function createCoastalLighthouse(THREE, mats, beaconMats) {
  const g = new THREE.Group();

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x575d66, roughness: 0.95, metalness: 0.04 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const redBandMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.58 });

  // Rugged granite sea islet
  const rockMain = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 1), rockMat);
  rockMain.scale.set(1.35, 0.42, 1.15);
  rockMain.position.y = -0.35;
  g.add(rockMain);

  const rockSide = new THREE.Mesh(new THREE.DodecahedronGeometry(2.5, 1), rockMat);
  rockSide.scale.set(1.2, 0.35, 1.0);
  rockSide.position.set(2.9, -0.65, 1.4);
  g.add(rockSide);

  // Masonry lighthouse tower with classic red & white maritime warning bands
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.72, 1.5, 16), mats.darkConcrete);
  base.position.y = 1.4;
  g.add(base);

  const segs = [
    { y: 3.1, rT: 1.24, rB: 1.4, h: 2.0, m: whiteMat },
    { y: 4.95, rT: 1.08, rB: 1.24, h: 1.7, m: redBandMat },
    { y: 6.75, rT: 0.94, rB: 1.08, h: 1.9, m: whiteMat },
    { y: 8.35, rT: 0.84, rB: 0.94, h: 1.3, m: redBandMat }
  ];
  for (const s of segs) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(s.rT, s.rB, s.h, 20), s.m);
    m.position.y = s.y;
    g.add(m);
  }

  // Cantilevered gallery deck + glazed lantern room + copper cupola
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.05, 0.24, 20), mats.steelDark);
  gallery.position.y = 9.12;
  g.add(gallery);
  const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 1.15, 18), mats.lampGlow);
  lanternGlass.position.y = 9.8;
  g.add(lanternGlass);
  const cupola = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.9, 18), mats.copper);
  cupola.position.y = 10.8;
  g.add(cupola);

  // Keeper's stone cottage beside the tower
  const cottage = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.45, 1.9), whiteMat);
  cottage.position.set(2.35, 1.25, 0.45);
  g.add(cottage);
  const cRoofGeo = new THREE.ConeGeometry(1, 0.85, 4);
  cRoofGeo.rotateY(Math.PI / 4);
  const cRoof = new THREE.Mesh(cRoofGeo, mats.roofTerracotta);
  cRoof.scale.set(2.15, 1, 1.55);
  cRoof.position.set(2.35, 2.38, 0.45);
  g.add(cRoof);

  // Rotating warm maritime lighthouse beacon beam with smooth longitudinal fade to ZERO (no hard outer edge!)
  const beamGroup = new THREE.Group();
  beamGroup.position.y = 9.8;
  const lhTex = makeSoftBeamTexture(THREE, 'rgba(255, 232, 168, 0.72)');
  const beamMat = new THREE.MeshBasicMaterial({
    map: lhTex,
    color: 0xffe4a1,
    transparent: true,
    opacity: 0.06,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  beaconMats.push(beamMat);
  for (const dir of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 30, 20, 1, true), beamMat);
    cone.rotation.z = dir * (Math.PI / 2);
    cone.position.x = dir * 15.2;
    beamGroup.add(cone);
  }
  g.add(beamGroup);

  setShadows(g, true, true);
  beamGroup.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  return { group: g, beamGroup };
}

export function createSoaringSeagull(THREE) {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.52, 6), whiteMat);
  body.rotation.x = Math.PI / 2;
  g.add(body);

  const wingL = new THREE.Group();
  const wLInner = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.14), whiteMat);
  wLInner.position.set(-0.21, 0, 0);
  wingL.add(wLInner);
  const wLTip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.1), tipMat);
  wLTip.position.set(-0.5, 0, -0.02);
  wingL.add(wLTip);
  g.add(wingL);

  const wingR = new THREE.Group();
  const wRInner = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.14), whiteMat);
  wRInner.position.set(0.21, 0, 0);
  wingR.add(wRInner);
  const wRTip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.1), tipMat);
  wRTip.position.set(0.5, 0, -0.02);
  wingR.add(wRTip);
  g.add(wingR);

  return { group: g, wingL, wingR };
}
