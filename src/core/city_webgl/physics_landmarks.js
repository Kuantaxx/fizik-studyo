/**
 * Anatomy-Craft Scientific Landmarks & Precision Campus Assets for TYMM Fizik Şehri
 *
 * Design principles (from Anatomy craft):
 * - Every landmark is a recognizable physical instrument/facility whose parts explain the physics.
 * - Two looks: clear iconic silhouette at 1x overview, purposeful small mechanical parts at 4x close-up.
 * - Every part rests flush or tangent on its host plinth, stanchion, flange or mounting deck (zero floating parts).
 * - No hard-edged glow discs: all light pools use soft radial-gradient textures anchored to real lamp fixtures.
 */

// ---------------------------------------------------------------------------
// Internal precision mechanical helpers (flanges, railings, porcelain stacks)
// ---------------------------------------------------------------------------

function addCylinderBetween(THREE, parent, p0, p1, radius, mat, radialSegs = 12) {
  const dir = new THREE.Vector3().subVectors(p1, p0);
  const len = dir.length();
  if (len < 0.001) return null;
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, radialSegs), mat);
  mesh.position.copy(p0).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(mesh);
  return mesh;
}

function addFlangedPipe(THREE, parent, p0, p1, radius, pipeMat, flangeMat) {
  const pipe = addCylinderBetween(THREE, parent, p0, p1, radius, pipeMat, 12);
  if (!pipe) return null;
  const dir = new THREE.Vector3().subVectors(p1, p0);
  const len = dir.length();
  const unit = dir.clone().normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
  const flangeR = radius * 1.48;
  const flangeT = Math.min(0.08, len * 0.14);
  for (const frac of [0.06, 0.94]) {
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(flangeR, flangeR, flangeT, 12), flangeMat);
    fl.position.copy(p0).addScaledVector(dir, frac);
    fl.quaternion.copy(q);
    parent.add(fl);
  }
  return pipe;
}

function addRailingRun(THREE, parent, p0, p1, height, mat, postStep = 0.9) {
  const span = new THREE.Vector3().subVectors(p1, p0);
  const len = span.length();
  if (len < 0.1) return;
  const count = Math.max(2, Math.round(len / postStep) + 1);
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, height, 6), mat);
    post.position.set(p0.x + span.x * t, p0.y + height * 0.5, p0.z + span.z * t);
    parent.add(post);
  }
  for (const rf of [0.52, 0.96]) {
    const a = new THREE.Vector3(p0.x, p0.y + height * rf, p0.z);
    const b = new THREE.Vector3(p1.x, p1.y + height * rf, p1.z);
    addCylinderBetween(THREE, parent, a, b, 0.02, mat, 6);
  }
}

function addPorcelainInsulator(THREE, parent, x, y0, z, height, baseR, mats, ribs = 4) {
  const core = new THREE.Mesh(new THREE.CylinderGeometry(baseR * 0.58, baseR * 0.68, height, 10), mats.porcelain);
  core.position.set(x, y0 + height * 0.5, z);
  parent.add(core);
  for (let i = 0; i < ribs; i++) {
    const ry = y0 + ((i + 0.6) / (ribs + 0.2)) * height;
    const shed = new THREE.Mesh(new THREE.CylinderGeometry(baseR * 1.05, baseR * 0.88, height / (ribs * 2.4), 12), mats.porcelain);
    shed.position.set(x, ry, z);
    parent.add(shed);
  }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(baseR * 0.72, baseR * 0.72, 0.07, 10), mats.brass);
  cap.position.set(x, y0 + height + 0.035, z);
  parent.add(cap);
}

// ---------------------------------------------------------------------------
// 1. 9. SINIF — HYDROELECTRIC DAM & FLUID MECHANICS FLUME COMPLEX
// ---------------------------------------------------------------------------

export function createHydraulicsDamComplex(THREE, mats) {
  const g = new THREE.Group();
  const anim = { waterStreams: [], gaugeFloat: null };

  // Concrete stilling basin perimeter coping + recessed reservoir water
  const basinFrame = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.28, 5.2), mats.darkConcrete);
  basinFrame.position.set(0, 0.14, 0.35);
  g.add(basinFrame);

  const copingTrim = new THREE.Mesh(new THREE.BoxGeometry(7.36, 0.08, 5.36), mats.travertine);
  copingTrim.position.set(0, 0.28, 0.35);
  g.add(copingTrim);

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0b5278,
    roughness: 0.09,
    metalness: 0.58
  });
  const basinWater = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.14, 4.55), waterMat);
  basinWater.position.set(0, 0.29, 0.35);
  g.add(basinWater);

  // Gravity Dam Main Wall (along north edge of basin z = -1.95)
  const damBody = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.25, 0.72), mats.travertine);
  damBody.position.set(0, 1.24, -1.95);
  g.add(damBody);

  // Sloped downstream concrete buttresses (5 structural piers anchoring the dam into the basin floor)
  const buttressXs = [-2.95, -1.48, 0, 1.48, 2.95];
  for (const bx of buttressXs) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.28, 1.38), mats.travertine);
    pier.position.set(bx, 1.24, -1.58);
    g.add(pier);
    // Sloped concrete nose batter
    const batter = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.9, 0.56), mats.darkConcrete);
    batter.position.set(bx, 0.98, -0.92);
    batter.rotation.x = -0.38;
    g.add(batter);
  }

  // Top crest walkway deck + concrete parapet + steel safety railings
  const crestDeck = new THREE.Mesh(new THREE.BoxGeometry(7.05, 0.16, 1.05), mats.darkConcrete);
  crestDeck.position.set(0, 2.42, -1.92);
  g.add(crestDeck);

  addRailingRun(THREE, g, new THREE.Vector3(-3.4, 2.5, -1.44), new THREE.Vector3(3.4, 2.5, -1.44), 0.34, mats.steelDark, 0.85);
  addRailingRun(THREE, g, new THREE.Vector3(-3.4, 2.5, -2.4), new THREE.Vector3(3.4, 2.5, -2.4), 0.34, mats.steelDark, 0.85);

  // 3 Sluice Gates with vertical lifting screw-jacks, gantry frames, handwheels & animated water chutes!
  for (const gx of [-2.22, -0.74, 0.74]) {
    const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.45, 0.16), mats.steelDark);
    gateFrame.position.set(gx, 1.12, -1.56);
    g.add(gateFrame);

    // Gate lifting yoke on crest deck
    const yokeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.12), mats.steelDark);
    yokeL.position.set(gx - 0.36, 2.8, -1.78);
    g.add(yokeL);
    const yokeR = yokeL.clone();
    yokeR.position.x = gx + 0.36;
    g.add(yokeR);
    const yokeTop = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.09, 0.16), mats.steelDark);
    yokeTop.position.set(gx, 3.12, -1.78);
    g.add(yokeTop);
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.95, 8), mats.brass);
    screw.position.set(gx, 2.92, -1.78);
    g.add(screw);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 8, 16), mats.copper);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(gx, 3.22, -1.78);
    g.add(wheel);

    // Cascading water chute pouring down into the stilling basin
    const cascadeMat = mats.waterCascade.clone();
    const chute = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.55, 0.12), cascadeMat);
    chute.position.set(gx, 1.02, -1.18);
    chute.rotation.x = -0.32;
    g.add(chute);

    // White foam boil strip where cascade meets the basin
    const foam = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.05, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.35, transparent: true, opacity: 0.78 })
    );
    foam.position.set(gx, 0.38, -0.78);
    g.add(foam);
    anim.waterStreams.push({ chute, foam, phase: gx * 1.4 });
  }

  // Right bay: Steel Penstock Pipe with bolted flanges descending into a miniature Hydro Turbine Powerhouse!
  const pHouse = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.15, 1.52), mats.campusBrick);
  pHouse.position.set(2.35, 0.86, -0.45);
  g.add(pHouse);
  const pRoof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 1.66), mats.roofZinc);
  pRoof.position.set(2.35, 1.5, -0.45);
  g.add(pRoof);
  const pWin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 1.58), mats.glassBlue);
  pWin.position.set(2.35, 0.92, -0.45);
  g.add(pWin);
  // Generator exhaust vent cap on powerhouse roof
  const pVent = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.28, 12), mats.brushedTitanium);
  pVent.position.set(2.35, 1.68, -0.45);
  g.add(pVent);

  // Flanged steel penstock descending from dam intake into turbine house
  addFlangedPipe(
    THREE, g,
    new THREE.Vector3(2.22, 1.92, -1.62),
    new THREE.Vector3(2.22, 1.18, -0.95),
    0.22, mats.steelDark, mats.brass
  );
  // Valve handwheel on penstock mid-run
  const pValve = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 8, 16), mats.copper);
  pValve.position.set(2.22, 1.72, -1.28);
  g.add(pValve);

  // Graduated Hydrostatic Pressure / Water-Level Staff Gauge mounted inside the basin
  const staff = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.08), mats.porcelain);
  staff.position.set(-2.95, 0.85, 1.55);
  g.add(staff);
  for (let i = 0; i < 6; i++) {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.1), i % 2 === 0 ? mats.steelDark : mats.warningRed);
    tick.position.set(-2.95, 0.42 + i * 0.16, 1.55);
    g.add(tick);
  }
  const floatBuoy = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 14), mats.copper);
  floatBuoy.position.set(-2.45, 0.4, 1.55);
  g.add(floatBuoy);
  anim.gaugeFloat = floatBuoy;

  // Perimeter basin safety railings along south and east sides
  addRailingRun(THREE, g, new THREE.Vector3(-3.48, 0.32, 2.86), new THREE.Vector3(3.48, 0.32, 2.86), 0.32, mats.steelDark, 1.1);
  addRailingRun(THREE, g, new THREE.Vector3(3.48, 0.32, -2.1), new THREE.Vector3(3.48, 0.32, 2.86), 0.32, mats.steelDark, 1.1);

  return { group: g, anim };
}

// ---------------------------------------------------------------------------
// 2. 9. SINIF — THERMAL & CALORIMETRY TOWER
// ---------------------------------------------------------------------------

export function createThermalCalorimetryTower(THREE, mats) {
  const g = new THREE.Group();

  // Stepped circular stone podium
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.68, 2.82, 0.36, 32), mats.darkConcrete);
  plinth.position.y = 0.18;
  g.add(plinth);
  const plinthLip = new THREE.Mesh(new THREE.CylinderGeometry(2.58, 2.66, 0.1, 32), mats.travertine);
  plinthLip.position.y = 0.41;
  g.add(plinthLip);

  // Main cylindrical masonry calorimeter drum
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.26, 2.42, 4.15, 32), mats.campusBrick);
  drum.position.y = 2.48;
  g.add(drum);

  // 8 Vertical structural stone pilasters spaced evenly around cylinder
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.18, 0.24), mats.travertine);
    pil.position.set(Math.cos(a) * 2.34, 2.48, Math.sin(a) * 2.34);
    pil.rotation.y = -a;
    g.add(pil);
  }

  // Mid-level panoramic lab ribbon glazing + bronze sill/lintel rings
  const glassRing = new THREE.Mesh(new THREE.CylinderGeometry(2.31, 2.31, 1.22, 32), mats.glassTeal);
  glassRing.position.y = 3.18;
  g.add(glassRing);

  for (const ry of [2.52, 3.84, 4.52]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(2.36, 0.065, 10, 36), mats.travertine);
    band.rotation.x = Math.PI / 2;
    band.position.y = ry;
    g.add(band);
  }

  // External Copper Heat-Exchanger Manifold Pipes with flanges & pressure gauge on +X side!
  const mx = 2.48;
  addFlangedPipe(THREE, g, new THREE.Vector3(mx, 0.48, -0.52), new THREE.Vector3(mx, 4.15, -0.52), 0.11, mats.copper, mats.brass);
  addFlangedPipe(THREE, g, new THREE.Vector3(mx, 0.48, 0.52), new THREE.Vector3(mx, 4.15, 0.52), 0.11, mats.copper, mats.brass);
  // Horizontal return headers connecting vertical manifold into tower wall
  for (const hy of [1.25, 2.25, 4.05]) {
    addFlangedPipe(THREE, g, new THREE.Vector3(mx, hy, -0.52), new THREE.Vector3(mx, hy, 0.52), 0.085, mats.copper, mats.brass);
    addFlangedPipe(THREE, g, new THREE.Vector3(2.1, hy, -0.52), new THREE.Vector3(mx, hy, -0.52), 0.085, mats.steelDark, mats.brass);
    addFlangedPipe(THREE, g, new THREE.Vector3(2.1, hy, 0.52), new THREE.Vector3(mx, hy, 0.52), 0.085, mats.steelDark, mats.brass);
  }
  // Cylindrical expansion vessel on stone pad beside pipes
  const expTank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.18, 16), mats.brushedTitanium);
  expTank.position.set(2.52, 1.05, 0);
  g.add(expTank);
  const expCap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.copper);
  expCap.position.set(2.52, 1.64, 0);
  g.add(expCap);

  // Entry Portico facing +Z courtyard
  const portRoof = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 0.92), mats.travertine);
  portRoof.position.set(0, 1.92, 2.55);
  g.add(portRoof);
  const portDoor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.45, 0.12), mats.steelDark);
  portDoor.position.set(0, 1.12, 2.38);
  g.add(portDoor);
  for (const cx of [-0.62, 0.62]) {
    const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 1.48, 10), mats.travertine);
    pCol.position.set(cx, 1.12, 2.92);
    g.add(pCol);
  }

  // Conical terracotta roof + louvered cupola thermal exhaust stack
  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.64, 1.38, 32), mats.roofTerracotta);
  cone.position.y = 5.26;
  g.add(cone);

  const cupolaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.42, 18), mats.steelDark);
  cupolaBase.position.y = 6.0;
  g.add(cupolaBase);
  for (let l = 0; l < 3; l++) {
    const louver = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.06, 18), mats.brushedTitanium);
    louver.position.y = 5.9 + l * 0.12;
    g.add(louver);
  }
  const cupolaCap = new THREE.Mesh(new THREE.ConeGeometry(0.86, 0.36, 18), mats.copper);
  cupolaCap.position.y = 6.38;
  g.add(cupolaCap);

  return { group: g };
}

// ---------------------------------------------------------------------------
// 3. 10. SINIF — HIGH-VOLTAGE TRANSFORMER SUBSTATION & INDUCTION YARD
// ---------------------------------------------------------------------------

export function createHighVoltageSubstation(THREE, mats) {
  const g = new THREE.Group();

  // Raised concrete equipment pad with chamfered curb
  const pad = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.24, 3.15), mats.darkConcrete);
  pad.position.y = 0.12;
  g.add(pad);

  // Perimeter safety fence along all 4 sides (with front service gate opening)
  addRailingRun(THREE, g, new THREE.Vector3(-1.58, 0.24, -1.48), new THREE.Vector3(1.58, 0.24, -1.48), 0.72, mats.steelDark, 0.78);
  addRailingRun(THREE, g, new THREE.Vector3(-1.58, 0.24, -1.48), new THREE.Vector3(-1.58, 0.24, 1.48), 0.72, mats.steelDark, 0.78);
  addRailingRun(THREE, g, new THREE.Vector3(1.58, 0.24, -1.48), new THREE.Vector3(1.58, 0.24, 1.48), 0.72, mats.steelDark, 0.78);
  addRailingRun(THREE, g, new THREE.Vector3(-1.58, 0.24, 1.48), new THREE.Vector3(-0.45, 0.24, 1.48), 0.72, mats.steelDark, 0.6);
  addRailingRun(THREE, g, new THREE.Vector3(0.45, 0.24, 1.48), new THREE.Vector3(1.58, 0.24, 1.48), 0.72, mats.steelDark, 0.6);

  // Twin High-Voltage Oil-Cooled Copper-Steel Transformers with radiator cooling fin banks & porcelain bushings
  for (const tx of [-0.72, 0.72]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.16, 1.15), mats.travertine);
    plinth.position.set(tx, 0.32, 0.15);
    g.add(plinth);

    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.24, 0.88), mats.steelDark);
    tank.position.set(tx, 1.02, 0.15);
    g.add(tank);

    // Copper coil inspection drum on front face
    const coilDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.08, 16), mats.copper);
    coilDrum.position.set(tx, 1.02, 0.42);
    g.add(coilDrum);

    // Side cooling radiator fins
    for (let f = -3; f <= 3; f++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.88, 0.045), mats.brushedTitanium);
      fin.position.set(tx, 1.02, 0.15 + f * 0.11);
      g.add(fin);
    }

    // Conservator expansion oil cylinder on top brackets
    const cons = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.74, 12), mats.copper);
    cons.rotation.z = Math.PI / 2;
    cons.position.set(tx, 1.88, -0.14);
    g.add(cons);

    // 3 High-Voltage Porcelain Insulator Bushings rising cleanly from transformer lid
    for (const bx of [-0.24, 0, 0.24]) {
      addPorcelainInsulator(THREE, g, tx + bx, 1.64, 0.22, 0.76, 0.085, mats, 4);
    }
  }

  // Overhead Steel Gantry Portal Frame & Copper HV Busbars connecting both transformers
  for (const gx of [-1.36, 1.36]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.1, 0.14), mats.brushedTitanium);
    col.position.set(gx, 1.79, -0.95);
    g.add(col);
    const baseFl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.32), mats.steelDark);
    baseFl.position.set(gx, 0.28, -0.95);
    g.add(baseFl);
  }
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.14, 0.16), mats.brushedTitanium);
  crossBeam.position.set(0, 3.22, -0.95);
  g.add(crossBeam);

  // 3 Overhead Copper Busbars with porcelain drop-insulators linking gantry to bushings
  for (const [idx, bx] of [-0.72, 0.0, 0.72].entries()) {
    const topY = 3.12;
    const susp = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 10), mats.porcelain);
    susp.position.set(bx, topY - 0.17, -0.95);
    g.add(susp);
    const targetX = idx === 1 ? -0.48 : bx;
    addCylinderBetween(
      THREE, g,
      new THREE.Vector3(bx, topY - 0.32, -0.95),
      new THREE.Vector3(targetX, 2.43, 0.22),
      0.025, mats.copper, 8
    );
  }
  // Horizontal copper collector busbar bridging the two transformers
  addCylinderBetween(THREE, g, new THREE.Vector3(-0.96, 2.43, 0.22), new THREE.Vector3(0.96, 2.43, 0.22), 0.028, mats.copper, 8);

  return { group: g };
}

// ---------------------------------------------------------------------------
// 4. 10. SINIF — CLEAN-ENERGY SOLAR HALL WITH STRUCTURAL PV RACKS
// ---------------------------------------------------------------------------

export function createCleanEnergySolarHall(THREE, mats) {
  const g = new THREE.Group();
  const w = 6.8;
  const h = 2.6;
  const d = 4.2;

  // Plinth + main hall walls
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.28, d + 0.36), mats.darkConcrete);
  plinth.position.y = 0.14;
  g.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.travertine);
  body.position.y = 0.28 + h * 0.5;
  g.add(body);

  // Wrap-around ribbon glazing on all 4 facades (eliminates blank front-left concrete wall!)
  const winFrontBack = new THREE.Mesh(new THREE.BoxGeometry(w - 0.65, h * 0.54, d + 0.08), mats.glassBlue);
  winFrontBack.position.y = 0.28 + h * 0.52;
  g.add(winFrontBack);
  const winSides = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h * 0.54, d - 0.65), mats.glassBlue);
  winSides.position.y = 0.28 + h * 0.52;
  g.add(winSides);

  // Horizontal aluminum solar-shading brise-soleil louvers over windows
  for (const ly of [0.28 + h * 0.72, 0.28 + h * 0.84]) {
    const shade = new THREE.Mesh(new THREE.BoxGeometry(w + 0.32, 0.06, d + 0.32), mats.brushedTitanium);
    shade.position.y = ly;
    g.add(shade);
  }

  // Vertical stone facade pilasters
  for (let i = 0; i <= 4; i++) {
    const px = -w / 2 + 0.22 + (i / 4) * (w - 0.44);
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.22, h + 0.04, d + 0.16), mats.travertine);
    pil.position.set(px, 0.28 + h * 0.5, 0);
    g.add(pil);
  }

  const roofY = 0.28 + h;
  const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.16, d + 0.2), mats.roofZinc);
  roofDeck.position.y = roofY + 0.08;
  g.add(roofDeck);

  // Parapet coping around roof deck
  const pY = roofY + 0.22;
  for (const sz of [-1, 1]) {
    const pe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.14, 0.12), mats.travertine);
    pe.position.set(0, pY, sz * (d / 2 + 0.02));
    g.add(pe);
  }
  for (const sx of [-1, 1]) {
    const pe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, d + 0.18), mats.travertine);
    pe.position.set(sx * (w / 2 + 0.02), pY, 0);
    g.add(pe);
  }

  // 3 Tilted Photovoltaic Panel Arrays mounted on REAL angled steel racking trusses & concrete ballast feet!
  const tilt = 0.36;
  const panelW = 5.4;
  const panelD = 0.98;
  const deckTop = roofY + 0.16;

  for (let r = 0; r < 3; r++) {
    const rz = -1.2 + r * 1.2;
    const rackCenterY = deckTop + 0.34;

    // 4 Concrete ballast feet + front/back steel triangular support legs per row
    for (const lx of [-2.2, -0.75, 0.75, 2.2]) {
      const ballast = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.88), mats.darkConcrete);
      ballast.position.set(lx, deckTop + 0.045, rz);
      g.add(ballast);

      const frontLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.06), mats.steelDark);
      frontLeg.position.set(lx, deckTop + 0.16, rz + 0.36);
      g.add(frontLeg);

      const rearLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.06), mats.steelDark);
      rearLeg.position.set(lx, deckTop + 0.32, rz - 0.36);
      g.add(rearLeg);

      // Diagonal brace strut
      addCylinderBetween(
        THREE, g,
        new THREE.Vector3(lx, deckTop + 0.09, rz + 0.34),
        new THREE.Vector3(lx, deckTop + 0.54, rz - 0.34),
        0.022, mats.brushedTitanium, 6
      );
    }

    // Aluminum frame backing tray + solar glass cell top
    const frame = new THREE.Mesh(new THREE.BoxGeometry(panelW + 0.1, 0.06, panelD + 0.08), mats.brushedTitanium);
    frame.position.set(-0.35, rackCenterY, rz);
    frame.rotation.x = tilt;
    g.add(frame);

    const cells = new THREE.Mesh(new THREE.BoxGeometry(panelW, 0.04, panelD), mats.solar);
    cells.position.set(-0.35, rackCenterY + 0.035, rz);
    cells.rotation.x = tilt;
    g.add(cells);
  }

  // Rooftop Grid-Tie Inverter Cabinets + Steel Cable Conduit Tray on right end of roof
  for (const iz of [-0.65, 0.55]) {
    const inv = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.72), mats.brushedTitanium);
    inv.position.set(2.85, deckTop + 0.31, iz);
    g.add(inv);
    const invTrim = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.58), mats.steelDark);
    invTrim.position.set(2.85, deckTop + 0.44, iz);
    g.add(invTrim);
  }
  const conduit = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 2.7), mats.copper);
  conduit.position.set(2.45, deckTop + 0.05, 0);
  g.add(conduit);

  return { group: g };
}

// ---------------------------------------------------------------------------
// 5. 10. SINIF — DETAILED COASTAL WIND TURBINE (TAPERED AIRFOIL BLADES)
// ---------------------------------------------------------------------------

export function createDetailedWindTurbine(THREE, mats) {
  const g = new THREE.Group();
  const towerWhite = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.26, metalness: 0.22 });

  // Octagonal concrete foundation + bolted steel anchor flange ring
  const foundation = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 0.28, 8), mats.darkConcrete);
  foundation.position.y = 0.14;
  g.add(foundation);
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.1, 16), mats.steelDark);
  flange.position.y = 0.32;
  g.add(flange);

  // Tapered tubular steel mast + sectional ring welds + access door
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 7.1, 18), towerWhite);
  mast.position.y = 3.88;
  g.add(mast);

  for (const wy of [2.2, 4.6, 6.8]) {
    const r = 0.24 - ((wy - 0.33) / 7.1) * 0.13;
    const seam = new THREE.Mesh(new THREE.TorusGeometry(r + 0.008, 0.012, 6, 18), mats.steelDark);
    seam.rotation.x = Math.PI / 2;
    seam.position.y = wy;
    g.add(seam);
  }

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.08), mats.steelDark);
  door.position.set(0, 0.64, 0.23);
  g.add(door);

  // Aerodynamic rounded nacelle housing + yaw collar + cooling fins + red aviation warning beacon
  const yawCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.18, 16), mats.steelDark);
  yawCollar.position.y = 7.45;
  g.add(yawCollar);

  const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.96, 16), towerWhite);
  nacelle.rotation.x = Math.PI / 2;
  nacelle.position.set(0, 7.64, -0.06);
  g.add(nacelle);

  const rearCap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), towerWhite);
  rearCap.position.set(0, 7.64, -0.52);
  g.add(rearCap);

  // Rooftop anemometer mast + glowing aviation warning beacon
  const beaconStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.26, 8), mats.steelDark);
  beaconStem.position.set(0, 7.98, -0.35);
  g.add(beaconStem);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), mats.warningRed);
  beacon.position.set(0, 8.12, -0.35);
  g.add(beacon);

  // Rotating Hub: aerodynamic conical nose spinner + 3 tapered airfoil blades with pitch root collars
  const rotor = new THREE.Group();
  rotor.position.set(0, 7.64, 0.48);

  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.54, 16), towerWhite);
  spinner.rotation.x = Math.PI / 2;
  spinner.position.z = 0.22;
  rotor.add(spinner);

  // Tapered airfoil blade geometry (wider chord near root, sleek tapered tip)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.07, 0.0);
  bladeShape.lineTo(0.08, 0.0);
  bladeShape.lineTo(0.13, 0.55);
  bladeShape.lineTo(0.04, 2.45);
  bladeShape.lineTo(-0.02, 2.52);
  bladeShape.lineTo(-0.07, 0.48);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2
  });
  bladeGeo.translate(0, 0.14, -0.022);

  for (let b = 0; b < 3; b++) {
    const piv = new THREE.Group();
    piv.rotation.z = (b / 3) * Math.PI * 2;
    const rootCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.2, 10), mats.steelDark);
    rootCollar.position.y = 0.16;
    piv.add(rootCollar);
    const blade = new THREE.Mesh(bladeGeo, towerWhite);
    blade.rotation.y = 0.14; // authentic aerodynamic pitch angle
    piv.add(blade);
    rotor.add(piv);
  }
  g.add(rotor);

  return { group: g, rotor, beacon };
}

// ---------------------------------------------------------------------------
// 6. 10. SINIF — ACOUSTIC WAVE AMPHITHEATER
// ---------------------------------------------------------------------------

export function createAcousticAmphitheater(THREE, mats) {
  const g = new THREE.Group();

  // Base circular plaza pad
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.7, 0.22, 36), mats.darkConcrete);
  pad.position.y = 0.11;
  g.add(pad);

  // Unified amphitheater assembly rotated so the open acoustic shell mouth faces +X/+Z toward the campus plaza
  const amph = new THREE.Group();
  amph.position.set(0, 0.22, 0);
  amph.rotation.y = 0.65;

  // Circular hardwood acoustic stage + machined bronze rim (set toward rear -Z under the shell canopy)
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.88, 0.28, 32), mats.warmTimber);
  stage.position.set(0, 0.14, -0.65);
  amph.add(stage);

  const stageTrim = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.048, 8, 32), mats.brass);
  stageTrim.rotation.x = Math.PI / 2;
  stageTrim.position.set(0, 0.28, -0.65);
  amph.add(stageTrim);

  // Acoustic Parabolic Shell Canopy covering the rear (-Z) half of the stage, opening cleanly toward +Z!
  const shellWrap = new THREE.Group();
  shellWrap.position.set(0, 0.02, -0.65);

  // Outer stone shell (phiStart = Math.PI -> z <= 0, covering rear half only!)
  const outerShell = new THREE.Mesh(
    new THREE.SphereGeometry(2.22, 28, 16, Math.PI, Math.PI, 0, Math.PI * 0.5),
    mats.travertine
  );
  shellWrap.add(outerShell);

  // Inner warm-timber acoustic reflector lining
  const innerTimberMat = mats.warmTimber.clone();
  innerTimberMat.side = THREE.BackSide;
  const innerShell = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 24, 14, Math.PI, Math.PI, 0, Math.PI * 0.49),
    innerTimberMat
  );
  shellWrap.add(innerShell);

  // 5 Quarter-arc structural steel meridian ribs hugging ONLY the solid rear shell (zero birdcage bars in front!)
  for (let i = 0; i < 5; i++) {
    const phi = Math.PI + ((i + 0.5) / 5) * Math.PI;
    const ribPivot = new THREE.Group();
    ribPivot.rotation.y = -phi;
    const qRib = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.045, 8, 18, Math.PI * 0.5), mats.steelDark);
    ribPivot.add(qRib);
    shellWrap.add(ribPivot);
  }

  // Front mouth structural arch + 5 warm stage spotlights along the lip (z = 0 plane, completely open below!)
  const frontArch = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.075, 10, 32, Math.PI), mats.brushedTitanium);
  shellWrap.add(frontArch);
  for (let s = 0; s < 5; s++) {
    const sa = 0.26 + (s / 4) * (Math.PI - 0.52);
    const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.16, 8), mats.lampGlow);
    spot.position.set(Math.cos(sa) * 2.08, Math.sin(sa) * 2.08, 0.04);
    spot.rotation.z = sa - Math.PI / 2;
    shellWrap.add(spot);
  }
  amph.add(shellWrap);

  // 4 Stepped semicircular limestone audience seating tiers curving on the +Z open side facing the stage!
  for (let t = 0; t < 4; t++) {
    const r = 1.65 + t * 0.34;
    const h = 0.16 + t * 0.15;
    // CylinderGeometry theta=0 is +Z, so [-0.42*PI, +0.42*PI] spans cleanly across the +Z audience bowl!
    const tierGeo = new THREE.CylinderGeometry(r + 0.3, r + 0.32, h, 24, 1, false, -Math.PI * 0.42, Math.PI * 0.84);
    const tier = new THREE.Mesh(tierGeo, t % 2 === 0 ? mats.travertine : mats.campusBrick);
    tier.position.set(0, h * 0.5, -0.35);
    amph.add(tier);
  }

  // Brass standing-wave tuning fork sculpture mounted center-stage under the acoustic focus
  const forkBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.18, 12), mats.steelDark);
  forkBase.position.set(0, 0.36, -0.55);
  amph.add(forkBase);
  const forkStem = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.38, 8), mats.brass);
  forkStem.position.set(0, 0.62, -0.55);
  amph.add(forkStem);
  for (const fx of [-0.14, 0.14]) {
    const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 8), mats.brass);
    tine.position.set(fx, 1.08, -0.55);
    amph.add(tine);
  }
  const forkU = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.065, 0.065), mats.brass);
  forkU.position.set(0, 0.79, -0.55);
  amph.add(forkU);

  g.add(amph);
  return { group: g };
}

// ---------------------------------------------------------------------------
// 7. 11. SINIF — ASTRONOMICAL OBSERVATORY WITH CATWALK & TELESCOPE BARREL
// ---------------------------------------------------------------------------

export function createAstronomicalObservatory(THREE, mats) {
  const g = new THREE.Group();

  // Stepped circular limestone podium
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.38, 3.54, 0.32, 36), mats.darkConcrete);
  plinth.position.y = 0.16;
  g.add(plinth);

  // Masonry rotunda drum with 12 stone pilasters & recessed slit windows
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.88, 3.06, 2.75, 36), mats.campusBrick);
  drum.position.y = 1.68;
  g.add(drum);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.76, 0.24), mats.travertine);
    pil.position.set(Math.cos(a) * 2.98, 1.68, Math.sin(a) * 2.98);
    pil.rotation.y = -a;
    g.add(pil);

    // Narrow observatory corridor windows between pilasters
    if (i % 2 === 0 && i !== 3) {
      const wa = a + Math.PI / 12;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 0.12), mats.glassBlue);
      win.position.set(Math.cos(wa) * 2.96, 1.72, Math.sin(wa) * 2.96);
      win.rotation.y = -wa + Math.PI / 2;
      g.add(win);
    }
  }

  // Grand entrance vestibule on +Z side
  const vest = new THREE.Mesh(new THREE.BoxGeometry(1.58, 1.85, 1.12), mats.travertine);
  vest.position.set(0, 1.12, 3.12);
  g.add(vest);
  const vestDoor = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.38, 0.12), mats.steelDark);
  vestDoor.position.set(0, 0.98, 3.66);
  g.add(vestDoor);
  const vestLight = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.08), mats.lampGlow);
  vestLight.position.set(0, 1.78, 3.7);
  g.add(vestLight);

  // Cantilevered Observation Catwalk Balcony Deck + 24 Stanchion Railings
  const catwalkY = 3.08;
  const catwalk = new THREE.Mesh(new THREE.CylinderGeometry(3.48, 3.32, 0.2, 36), mats.travertine);
  catwalk.position.y = catwalkY;
  g.add(catwalk);

  const railTop = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.032, 8, 42), mats.steelDark);
  railTop.rotation.x = Math.PI / 2;
  railTop.position.y = catwalkY + 0.44;
  g.add(railTop);
  const railMid = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.022, 6, 42), mats.steelDark);
  railMid.rotation.x = Math.PI / 2;
  railMid.position.y = catwalkY + 0.24;
  g.add(railMid);
  for (let p = 0; p < 24; p++) {
    const pa = (p / 24) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.4, 6), mats.steelDark);
    post.position.set(Math.cos(pa) * 3.4, catwalkY + 0.26, Math.sin(pa) * 3.4);
    g.add(post);
  }

  // Azimuth gear track collar on which the titanium dome rotates
  const gearTrack = new THREE.Mesh(new THREE.CylinderGeometry(2.94, 2.94, 0.24, 36), mats.steelDark);
  gearTrack.position.y = catwalkY + 0.2;
  g.add(gearTrack);

  // Rotating Brushed-Titanium Hemisphere Dome + Meridian Seam Ribs + Open Slit + Telescope Tube!
  const domeGroup = new THREE.Group();
  domeGroup.position.y = catwalkY + 0.28;

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.86, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.52),
    mats.brushedTitanium
  );
  domeGroup.add(dome);

  // Dome meridian structural seam ribs offset from the viewing slit (keeps slit 100% clear for telescope!)
  for (let r = 0; r < 6; r++) {
    const ang = ((r + 0.5) / 6) * Math.PI;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(2.87, 0.032, 8, 32, Math.PI), mats.steelDark);
    rib.rotation.y = ang;
    domeGroup.add(rib);
  }

  // Dual armored shutter rails flanking the open viewing slit (+Z facing toward camera!)
  for (const sx of [-0.42, 0.42]) {
    const rail = new THREE.Mesh(new THREE.TorusGeometry(2.91, 0.065, 8, 24, Math.PI * 0.56), mats.steelDark);
    rail.rotation.y = Math.PI / 2;
    rail.position.x = sx;
    domeGroup.add(rail);
  }
  // Dark recessed interior slit backing
  const slitVoid = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.15, 1.45), mats.steelDark);
  slitVoid.position.set(0, 1.38, 1.85);
  slitVoid.rotation.x = -0.35;
  domeGroup.add(slitVoid);

  // Precision Astronomical Telescope Barrel poking cleanly out of the viewing slit!
  const telePivot = new THREE.Group();
  telePivot.position.set(0, 1.05, 0.95);
  telePivot.rotation.x = 0.68; // angled ~39° up toward the sky

  const mainTube = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.95, 18), mats.porcelain);
  mainTube.position.y = 1.45;
  telePivot.add(mainTube);

  // Machined brass retaining collar & dew shield
  const dewRing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 18), mats.brass);
  dewRing.position.y = 2.86;
  telePivot.add(dewRing);

  const lensGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 18), mats.glassTeal);
  lensGlass.position.y = 2.94;
  telePivot.add(lensGlass);

  // Side finder scope mounted on twin brackets
  const finder = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 1.15, 10), mats.steelDark);
  finder.position.set(0.32, 1.95, 0);
  telePivot.add(finder);

  domeGroup.add(telePivot);
  g.add(domeGroup);

  return { group: g, domeGroup };
}

// ---------------------------------------------------------------------------
// 8. 11. SINIF — FARADAY SHIELDED ELECTROMAGNETISM LAB & TWIN TESLA COILS
// ---------------------------------------------------------------------------

export function createFaradayLabComplex(THREE, mats) {
  const g = new THREE.Group();
  const coronaRings = [];
  const w = 7.0;
  const h = 3.1;
  const d = 3.8;

  // Grounded heavy concrete isolation plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.34, d + 0.5), mats.travertine);
  plinth.position.y = 0.17;
  g.add(plinth);

  // RF-shielded dark architectural concrete core
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.darkConcrete);
  body.position.y = 0.34 + h * 0.5;
  g.add(body);

  // Precision Copper Faraday Cage: 7 vertical ribs + 3 horizontal grounding busbars wrapping all 4 faces!
  for (let i = 0; i < 7; i++) {
    const rx = -w / 2 + 0.35 + (i / 6) * (w - 0.7);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.14, h + 0.14, d + 0.22), mats.copper);
    rib.position.set(rx, 0.34 + h * 0.5, 0);
    g.add(rib);
  }
  for (const hy of [0.95, 1.9, 2.85]) {
    const bus = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.1, d + 0.24), mats.copper);
    bus.position.y = hy;
    g.add(bus);
  }

  // Recessed armored shielded airlock vestibule on +Z front face + copper-mesh observation windows
  const airlock = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.05, 0.85), mats.steelDark);
  airlock.position.set(0, 1.36, d / 2 + 0.36);
  g.add(airlock);
  const airlockDoor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.56, 0.12), mats.brushedTitanium);
  airlockDoor.position.set(0, 1.15, d / 2 + 0.76);
  g.add(airlockDoor);
  const airlockBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.1), mats.warningRed);
  airlockBeacon.position.set(0, 2.18, d / 2 + 0.78);
  g.add(airlockBeacon);

  // Shielded recessed observation windows flanking the airlock
  for (const wx of [-2.15, 2.15]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.86, d + 0.12), mats.glassTeal);
    win.position.set(wx, 1.9, 0);
    g.add(win);
  }

  // Rooftop coping + steel HV test deck
  const roofY = 0.34 + h;
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.26, 0.18, d + 0.26), mats.roofZinc);
  roofSlab.position.y = roofY + 0.09;
  g.add(roofSlab);

  // Twin Rooftop High-Voltage Tesla Coils on porcelain stacks + copper secondary windings + brushed toroids!
  const coronaMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide
  });

  for (const [idx, tx] of [-1.85, 1.85].entries()) {
    const coilBase = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.86, 0.22, 20), mats.steelDark);
    coilBase.position.set(tx, roofY + 0.28, 0);
    g.add(coilBase);

    // Primary helical heavy copper coil ring
    const primary = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.065, 10, 24), mats.copper);
    primary.rotation.x = Math.PI / 2;
    primary.position.set(tx, roofY + 0.56, 0);
    g.add(primary);

    // Secondary copper-wound vertical column
    const secCol = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 1.48, 20), mats.copper);
    secCol.position.set(tx, roofY + 1.12, 0);
    g.add(secCol);

    // Ceramic insulator standoffs around primary
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      addPorcelainInsulator(THREE, g, tx + Math.cos(a) * 0.62, roofY + 0.36, Math.sin(a) * 0.62, 0.38, 0.06, mats, 3);
    }

    // Spun brushed-titanium capacitive top toroid + animated subtle electric-field corona ring
    const toroid = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.2, 16, 32), mats.brushedTitanium);
    toroid.rotation.x = Math.PI / 2;
    toroid.position.set(tx, roofY + 1.98, 0);
    g.add(toroid);

    const corona = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.028, 8, 36), coronaMat.clone());
    corona.rotation.x = Math.PI / 2;
    corona.position.set(tx, roofY + 1.98, 0);
    corona.userData.phase = idx * Math.PI;
    g.add(corona);
    coronaRings.push(corona);
  }

  // Horizontal HV copper spark-gap bridge bar between coils
  addCylinderBetween(THREE, g, new THREE.Vector3(-1.05, roofY + 1.98, 0), new THREE.Vector3(-0.32, roofY + 1.98, 0), 0.032, mats.brass, 8);
  addCylinderBetween(THREE, g, new THREE.Vector3(0.32, roofY + 1.98, 0), new THREE.Vector3(1.05, roofY + 1.98, 0), 0.032, mats.brass, 8);
  for (const sx of [-0.3, 0.3]) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), mats.brass);
    ball.position.set(sx, roofY + 1.98, 0);
    g.add(ball);
  }

  return { group: g, coronaRings };
}

// ---------------------------------------------------------------------------
// 9. 11. SINIF — ROOFTOP OPTICAL GIMBAL LASER TURRET (ZERO FLOATING BEAM)
// ---------------------------------------------------------------------------

export function createOpticsLaserTurret(THREE, mats, beaconMats) {
  const g = new THREE.Group();

  // Anchored circular steel optical bench plinth
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.96, 0.24, 24), mats.darkConcrete);
  base.position.y = 0.12;
  g.add(base);

  const azimuthRing = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.14, 24), mats.steelDark);
  azimuthRing.position.y = 0.31;
  g.add(azimuthRing);

  // Rotating gimbal head
  const turretHead = new THREE.Group();
  turretHead.position.y = 0.38;

  const yokeBase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.58), mats.brushedTitanium);
  yokeBase.position.y = 0.07;
  turretHead.add(yokeBase);

  for (const sz of [-0.26, 0.26]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.1), mats.brushedTitanium);
    arm.position.set(0, 0.42, sz);
    turretHead.add(arm);
  }

  // Precision collimator optical barrel + brass lens rings
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.25, 18), mats.steelDark);
  barrel.rotation.z = Math.PI / 2 - 0.08;
  barrel.position.set(0.28, 0.62, 0);
  turretHead.add(barrel);

  const brassCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.12, 18), mats.brass);
  brassCollar.rotation.z = Math.PI / 2 - 0.08;
  brassCollar.position.set(0.86, 0.57, 0);
  turretHead.add(brassCollar);

  const emitterLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16),
    new THREE.MeshBasicMaterial({ color: 0x67e8f9 })
  );
  emitterLens.rotation.z = Math.PI / 2 - 0.08;
  emitterLens.position.set(0.92, 0.56, 0);
  turretHead.add(emitterLens);

  // Coaxial laser beam emerging cleanly FROM the collimator lens face (never floating!)
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  beaconMats.push(beamMat);

  const beamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 15.0, 10), beamMat);
  beamCore.rotation.z = Math.PI / 2 - 0.08;
  beamCore.position.set(8.4, -0.04, 0);
  turretHead.add(beamCore);

  const beamCone = new THREE.Mesh(new THREE.ConeGeometry(0.58, 15.0, 18, 1, true), beamMat);
  beamCone.rotation.z = Math.PI / 2 - 0.08;
  beamCone.position.set(8.4, -0.04, 0);
  turretHead.add(beamCone);

  g.add(turretHead);
  return { group: g, turretHead };
}

// ---------------------------------------------------------------------------
// 10. 11. SINIF — ROOFTOP CIRCULAR-MOTION CENTRIFUGE TEST TRACK
// ---------------------------------------------------------------------------

export function createRooftopCentrifugeTrack(THREE, mats) {
  const g = new THREE.Group();
  const trackR = 1.24;

  // 8 Steel structural pedestals supporting the circular banked test track above roof deck
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.42, 8), mats.steelDark);
    leg.position.set(Math.cos(a) * trackR, 0.21, Math.sin(a) * trackR);
    g.add(leg);
  }

  // Twin concentric steel rails + banked track deck
  const trackDeck = new THREE.Mesh(new THREE.TorusGeometry(trackR, 0.14, 10, 42), mats.brushedTitanium);
  trackDeck.rotation.x = Math.PI / 2;
  trackDeck.scale.set(1, 1, 0.36);
  trackDeck.position.y = 0.44;
  g.add(trackDeck);

  const innerRail = new THREE.Mesh(new THREE.TorusGeometry(trackR - 0.12, 0.026, 8, 42), mats.brass);
  innerRail.rotation.x = Math.PI / 2;
  innerRail.position.y = 0.5;
  g.add(innerRail);

  const outerRail = new THREE.Mesh(new THREE.TorusGeometry(trackR + 0.12, 0.026, 8, 42), mats.steelDark);
  outerRail.rotation.x = Math.PI / 2;
  outerRail.position.y = 0.53;
  g.add(outerRail);

  // Central rotary telemetry hub + radial tether arm
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.58, 16), mats.steelDark);
  hub.position.y = 0.29;
  g.add(hub);
  const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 16), mats.copper);
  hubCap.position.y = 0.62;
  g.add(hubCap);

  // Animated orbiting test carriage + radial sensor arm
  const armGroup = new THREE.Group();
  armGroup.position.y = 0.54;

  const tether = new THREE.Mesh(new THREE.BoxGeometry(trackR, 0.045, 0.05), mats.brass);
  tether.position.x = trackR * 0.5;
  armGroup.add(tether);

  const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.42), mats.copper);
  carriage.position.set(trackR, 0.06, 0);
  armGroup.add(carriage);

  const marker = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), mats.lampGlow);
  marker.position.set(trackR, 0.18, 0);
  armGroup.add(marker);

  g.add(armGroup);
  return { group: g, armGroup };
}

// ---------------------------------------------------------------------------
// 11. 12. SINIF — SYNCHROTRON PARTICLE ACCELERATOR COMPLEX
// ---------------------------------------------------------------------------

export function createSynchrotronComplex(THREE, mats) {
  const g = new THREE.Group();
  const R = 3.45;
  const ringY = 1.02;

  // Concrete annular foundation apron
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.96, R + 1.06, 0.18, 48), mats.darkConcrete);
  apron.position.y = 0.09;
  g.add(apron);

  // Inner courtyard grass cutout disc so the ring reads as a true hollow accelerator complex
  const innerGrass = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.96, R - 0.96, 0.2, 40), mats.lawn);
  innerGrass.position.y = 0.1;
  g.add(innerGrass);

  // Shielded concrete storage-ring tunnel + brushed-titanium upper shroud
  const ringBody = new THREE.Mesh(new THREE.TorusGeometry(R, 0.68, 20, 64), mats.travertine);
  ringBody.rotation.x = Math.PI / 2;
  ringBody.position.y = ringY;
  g.add(ringBody);

  const ringShroud = new THREE.Mesh(new THREE.TorusGeometry(R, 0.72, 12, 64), mats.brushedTitanium);
  ringShroud.rotation.x = Math.PI / 2;
  ringShroud.position.y = ringY + 0.06;
  ringShroud.scale.set(1, 1, 0.34);
  g.add(ringShroud);

  // Glowing top particle-guide slot channel
  const guideChannel = new THREE.Mesh(
    new THREE.TorusGeometry(R, 0.055, 8, 64),
    new THREE.MeshStandardMaterial({ color: 0xa78bfa, emissive: 0x7c3aed, emissiveIntensity: 0.75, roughness: 0.2 })
  );
  guideChannel.rotation.x = Math.PI / 2;
  guideChannel.position.y = ringY + 0.7;
  g.add(guideChannel);

  // 12 Cryogenic Dipole Magnet Collar Yokes + Concrete Support Piers spaced around the storage ring!
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const mx = Math.cos(a) * R;
    const mz = Math.sin(a) * R;

    const yoke = new THREE.Group();
    yoke.position.set(mx, ringY, mz);
    yoke.rotation.y = -a;

    // Steel structural collar clamping the tunnel
    const collar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.54, 0.44), mats.steelDark);
    yoke.add(collar);

    // Copper superconducting coil bands on collar cheeks
    for (const cx of [-0.79, 0.79]) {
      const coil = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.34), mats.copper);
      coil.position.x = cx;
      yoke.add(coil);
    }

    // Support plinth down to concrete apron
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.44, 0.54), mats.darkConcrete);
    pier.position.y = -0.82;
    yoke.add(pier);

    g.add(yoke);
  }

  // Central RF Control Hub & Twin Liquid-Helium Cryogenic Cooling Tanks inside the inner ring!
  const hubPad = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, 0.22, 24), mats.darkConcrete);
  hubPad.position.y = 0.2;
  g.add(hubPad);

  const controlHub = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.02, 1.35, 24), mats.travertine);
  controlHub.position.y = 0.96;
  g.add(controlHub);

  const hubGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.42, 24), mats.glassIndigo);
  hubGlass.position.y = 1.24;
  g.add(hubGlass);

  const hubDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.94, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mats.brushedTitanium
  );
  hubDome.position.y = 1.62;
  g.add(hubDome);

  // Twin vertical Liquid-Helium Cryo Tanks with flanged cryo transfer lines to the ring
  for (const [idx, ang] of [0.85, 2.35].entries()) {
    const tx = Math.cos(ang) * 1.85;
    const tz = Math.sin(ang) * 1.85;
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.75, 16), mats.porcelain);
    tank.position.set(tx, 1.05, tz);
    g.add(tank);
    const domeCap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), mats.porcelain);
    domeCap.position.set(tx, 1.92, tz);
    g.add(domeCap);
    // Cryo transfer pipe out to nearest ring magnet collar
    addFlangedPipe(
      THREE, g,
      new THREE.Vector3(tx, 1.32, tz),
      new THREE.Vector3(Math.cos(ang) * (R - 0.65), 1.32, Math.sin(ang) * (R - 0.65)),
      0.085, mats.brushedTitanium, idx === 0 ? mats.brass : mats.copper
    );
  }

  // Tangential Vacuum Beamline Extraction Pipe & Experimental Hutch (explains synchrotron light extraction!)
  const hutch = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.22, 1.32), mats.steelDark);
  hutch.position.set(R + 0.15, 0.72, -2.2);
  g.add(hutch);
  const hutchRoof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 1.44), mats.brushedTitanium);
  hutchRoof.position.set(R + 0.15, 1.38, -2.2);
  g.add(hutchRoof);
  addFlangedPipe(
    THREE, g,
    new THREE.Vector3(R, ringY, -0.35),
    new THREE.Vector3(R + 0.15, ringY, -1.65),
    0.16, mats.brushedTitanium, mats.brass
  );

  // Accurately centered Orbiting Particle Bunch + Halo Ring (zero Z-offset drift!)
  const pulseOrbit = new THREE.Group();
  pulseOrbit.position.y = ringY + 0.76;

  const pulseCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xe9d5ff, emissive: 0x8b5cf6, emissiveIntensity: 2.4, roughness: 0.1 })
  );
  pulseCore.position.set(R, 0, 0);
  pulseOrbit.add(pulseCore);

  const pulseHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.04, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xc4b5fd, transparent: true, opacity: 0.75 })
  );
  pulseHalo.position.set(R, 0, 0);
  pulseHalo.rotation.y = Math.PI / 2;
  pulseOrbit.add(pulseHalo);

  g.add(pulseOrbit);

  return { group: g, pulseOrbit };
}

// ---------------------------------------------------------------------------
// 12. 12. SINIF — ELEVATED INTERFEROMETER RADIO-DISH ARRAY (ZERO CLIPPING)
// ---------------------------------------------------------------------------

export function createInterferometerArray(THREE, mats) {
  const g = new THREE.Group();
  const dishes = [];

  // Elevated structural steel equipment gantry spanning cleanly over the Wave Lab flat roof deck
  const deckW = 4.6;
  const deckD = 1.85;
  const deckH = 0.42;

  for (const sx of [-2.05, 0, 2.05]) {
    for (const sz of [-0.74, 0.74]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, deckH, 0.14), mats.steelDark);
      col.position.set(sx, deckH * 0.5, sz);
      g.add(col);
    }
  }
  const steelDeck = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.12, deckD), mats.steelDark);
  steelDeck.position.y = deckH + 0.06;
  g.add(steelDeck);

  // Perimeter service railings on gantry deck
  addRailingRun(THREE, g, new THREE.Vector3(-deckW / 2 + 0.08, deckH + 0.12, deckD / 2 - 0.06), new THREE.Vector3(deckW / 2 - 0.08, deckH + 0.12, deckD / 2 - 0.06), 0.28, mats.brushedTitanium, 0.9);
  addRailingRun(THREE, g, new THREE.Vector3(-deckW / 2 + 0.08, deckH + 0.12, -deckD / 2 + 0.06), new THREE.Vector3(deckW / 2 - 0.08, deckH + 0.12, -deckD / 2 + 0.06), 0.28, mats.brushedTitanium, 0.9);

  // Central phase-correlator electronics cabinet + twin shielded coax conduit feeds
  const corrBox = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.54, 0.68), mats.brushedTitanium);
  corrBox.position.set(0, deckH + 0.39, 0);
  g.add(corrBox);
  addFlangedPipe(THREE, g, new THREE.Vector3(-1.45, deckH + 0.26, 0), new THREE.Vector3(-0.38, deckH + 0.26, 0), 0.045, mats.copper, mats.brass);
  addFlangedPipe(THREE, g, new THREE.Vector3(0.38, deckH + 0.26, 0), new THREE.Vector3(1.45, deckH + 0.26, 0), 0.045, mats.copper, mats.brass);

  const dishMat = mats.brushedTitanium.clone();
  dishMat.side = THREE.DoubleSide;

  // Twin Steerable Parabolic Radio Dishes on real azimuth pedestals + elevation yokes + tripod feed horns!
  for (const dx of [-1.45, 1.45]) {
    // Fixed cylindrical concrete/steel pedestal
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.62, 16), mats.darkConcrete);
    ped.position.set(dx, deckH + 0.42, 0);
    g.add(ped);
    const slewRing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 16), mats.brass);
    slewRing.position.set(dx, deckH + 0.76, 0);
    g.add(slewRing);

    // Azimuth rotating head
    const azGroup = new THREE.Group();
    azGroup.position.set(dx, deckH + 0.82, 0);

    // Elevation fork yoke
    const yokeBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.34), mats.steelDark);
    yokeBase.position.y = 0.05;
    azGroup.add(yokeBase);
    for (const yx of [-0.22, 0.22]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.14), mats.steelDark);
      arm.position.set(yx, 0.28, 0);
      azGroup.add(arm);
    }

    // Tilted Parabolic Dish Assembly (mounted above yoke so it clears the deck cleanly!)
    const dishTilter = new THREE.Group();
    dishTilter.position.set(0, 0.56, 0);
    dishTilter.rotation.x = 0.68; // aims up-skyward

    // Parabolic reflector bowl (lathe profile — authentic concave dish!)
    const dishPts = [];
    for (let i = 0; i <= 10; i++) {
      const r = (i / 10) * 1.02;
      const y = 0.26 * r * r;
      dishPts.push(new THREE.Vector2(r, y));
    }
    const dishMesh = new THREE.Mesh(new THREE.LatheGeometry(dishPts, 28), dishMat);
    dishTilter.add(dishMesh);

    // Machined rim collar
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.032, 8, 28), mats.steelDark);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.26 * 1.02 * 1.02;
    dishTilter.add(rim);

    // Tripod feed-horn struts converging at the parabolic focus!
    const focusPt = new THREE.Vector3(0, 0.96, 0);
    for (let s = 0; s < 3; s++) {
      const sa = (s / 3) * Math.PI * 2;
      const anchor = new THREE.Vector3(Math.cos(sa) * 0.78, 0.26 * 0.78 * 0.78, Math.sin(sa) * 0.78);
      addCylinderBetween(THREE, dishTilter, anchor, focusPt, 0.02, mats.steelDark, 6);
    }
    const feedHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.2, 12), mats.copper);
    feedHorn.position.copy(focusPt);
    dishTilter.add(feedHorn);

    azGroup.add(dishTilter);
    g.add(azGroup);
    dishes.push(azGroup);
  }

  return { group: g, dishes };
}

// ---------------------------------------------------------------------------
// 13. CENTRAL HOLOGRAM EMITTER PLAZA, STREETLAMPS & SUPPORTED WALKWAYS
// ---------------------------------------------------------------------------

export function createCampusStreetLamp(THREE, mats, lightPoolMats, scale = 1.0) {
  const g = new THREE.Group();
  const h = 2.15 * scale;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.14 * scale, 0.24 * scale, 10), mats.steelDark);
  base.position.y = 0.12 * scale;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032 * scale, 0.048 * scale, h, 8), mats.steelDark);
  pole.position.y = 0.24 * scale + h * 0.5;
  g.add(pole);

  const headCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.22 * scale, 0.08 * scale, 12), mats.steelDark);
  headCap.position.y = 0.24 * scale + h + 0.08 * scale;
  g.add(headCap);

  const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.11 * scale, 0.16 * scale, 12), mats.lampGlow);
  diffuser.position.y = 0.24 * scale + h - 0.02 * scale;
  g.add(diffuser);

  // Soft radial-gradient light pool (zero hard circle edge!)
  const poolMat = new THREE.MeshBasicMaterial({
    map: mats.softLightPoolTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  lightPoolMats.push(poolMat);

  const halo = new THREE.Mesh(new THREE.PlaneGeometry(4.4 * scale, 4.4 * scale), poolMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.03;
  g.add(halo);

  return g;
}

export function decorateCentralHoloPlaza(THREE, scene, mats, gradeCities, lightPoolMats, opts = {}) {
  const { hubHalf = 10.0, campusHalfX = 19.0, campusHalfZ = 15.0 } = opts;
  const g = new THREE.Group();

  // Machined stepped titanium emitter bezel ring around the glowing blue basin (r = 5.4)
  const outerBezel = new THREE.Mesh(new THREE.TorusGeometry(5.55, 0.16, 12, 56), mats.brushedTitanium);
  outerBezel.rotation.x = Math.PI / 2;
  outerBezel.position.y = 0.34;
  g.add(outerBezel);

  const innerBezel = new THREE.Mesh(new THREE.TorusGeometry(5.05, 0.08, 10, 56), mats.steelDark);
  innerBezel.rotation.x = Math.PI / 2;
  innerBezel.position.y = 0.38;
  g.add(innerBezel);

  // 8 Angled Holographic Optical Projector Pods spaced cleanly around the emitter rim
  const lensMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const pod = new THREE.Group();
    pod.position.set(Math.cos(a) * 5.72, 0.42, Math.sin(a) * 5.72);
    pod.rotation.y = -a;

    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.42), mats.steelDark);
    pod.add(housing);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.24, 12), mats.brushedTitanium);
    visor.rotation.z = Math.PI * 0.32;
    visor.position.set(-0.24, 0.13, 0);
    pod.add(visor);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.105, 12), lensMat);
    lens.rotation.y = -Math.PI / 2;
    lens.rotation.x = -0.5;
    lens.position.set(-0.34, 0.18, 0);
    pod.add(lens);

    g.add(pod);
  }

  // 4 Architectural Plaza Streetlamps framing the grand civic corners
  const lampOff = hubHalf - 2.3;
  for (const [lx, lz] of [[-lampOff, -lampOff], [lampOff, -lampOff], [-lampOff, lampOff], [lampOff, lampOff]]) {
    const lamp = createCampusStreetLamp(THREE, mats, lightPoolMats, 1.15);
    lamp.position.set(lx, 0.26, lz);
    g.add(lamp);
  }

  // Perimeter quay safety bollards along all 4 edges of the central civic island
  const edgeD = hubHalf - 0.4;
  for (const s of [-1, 1]) {
    for (const t of [-6.0, -3.0, 0, 3.0, 6.0]) {
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.56, 10), mats.steelDark);
      b1.position.set(t, 0.52, s * edgeD);
      g.add(b1);
      const b1Cap = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.075, 10), mats.lampGlow);
      b1Cap.position.set(t, 0.8, s * edgeD);
      g.add(b1Cap);

      const b2 = b1.clone();
      b2.position.set(s * edgeD, 0.52, t);
      g.add(b2);
      const b2Cap = b1Cap.clone();
      b2Cap.position.set(s * edgeD, 0.8, t);
      g.add(b2Cap);
    }
  }

  // Seamless Diagonal Pedestrian Promenade Bridges connecting Central Plaza directly to each University Campus corner!
  for (const city of gradeCities) {
    const [cx, , cz] = city.pos;
    const sx = Math.sign(cx);
    const sz = Math.sign(cz);
    const startX = sx * (hubHalf - 1.1);
    const startZ = sz * (hubHalf - 1.1);
    const endX = cx - sx * (campusHalfX - 0.8);
    const endZ = cz - sz * (campusHalfZ - 0.8);
    const dx = endX - startX;
    const dz = endZ - startZ;
    const len = Math.max(2.5, Math.hypot(dx, dz) + 1.4);
    const ang = Math.atan2(dx, dz);

    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set((startX + endX) * 0.5, 0.08, (startZ + endZ) * 0.5);
    bridgeGroup.rotation.y = ang;

    const walkway = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.26, len), mats.travertine);
    walkway.receiveShadow = true;
    walkway.castShadow = true;
    bridgeGroup.add(walkway);

    // Side structural curbs + pedestrian steel handrails + walkway lamps
    for (const sideX of [-1.18, 1.18]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, len), mats.darkConcrete);
      curb.position.set(sideX, 0.16, 0);
      bridgeGroup.add(curb);
      addRailingRun(
        THREE, bridgeGroup,
        new THREE.Vector3(sideX, 0.24, -len * 0.46),
        new THREE.Vector3(sideX, 0.24, len * 0.46),
        0.44, mats.steelDark, 1.45
      );
    }

    // Twin concrete marine support piers descending cleanly into the water
    for (const pz of [-len * 0.22, len * 0.22]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.75, 0.52), mats.darkConcrete);
      pier.position.set(0, -0.92, pz);
      bridgeGroup.add(pier);
    }

    g.add(bridgeGroup);
  }

  g.traverse((obj) => {
    if (obj.isMesh && obj.material && !obj.material.map?.equals?.(mats.softLightPoolTex)) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  scene.add(g);
  return g;
}

// ---------------------------------------------------------------------------
// 14. OCEANOGRAPHIC RESEARCH VESSEL (BAY PATROL & ACOUSTIC SURVEY SHIP)
// ---------------------------------------------------------------------------

export function createResearchVessel(THREE, mats) {
  const g = new THREE.Group();

  const hullWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.14 });
  const hullNavy = new THREE.MeshStandardMaterial({ color: 0x0f2942, roughness: 0.36, metalness: 0.2 });

  // Tapered marine hull (extruded pointed-bow boat profile)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 1.95);
  hullShape.quadraticCurveTo(0.66, 1.25, 0.68, 0.15);
  hullShape.lineTo(0.62, -1.65);
  hullShape.lineTo(-0.62, -1.65);
  hullShape.lineTo(-0.68, 0.15);
  hullShape.quadraticCurveTo(-0.66, 1.25, 0, 1.95);

  const lowerGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.24, bevelEnabled: false });
  lowerGeo.rotateX(Math.PI / 2);
  const lowerHull = new THREE.Mesh(lowerGeo, hullNavy);
  lowerHull.position.y = 0.22;
  g.add(lowerHull);

  const upperGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 2 });
  upperGeo.rotateX(Math.PI / 2);
  const upperHull = new THREE.Mesh(upperGeo, hullWhite);
  upperHull.position.y = 0.44;
  g.add(upperHull);

  // Teak aft research working deck
  const aftDeck = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.05, 1.45), mats.warmTimber);
  aftDeck.position.set(0, 0.47, -0.78);
  g.add(aftDeck);

  // Forward stepped deckhouse + wrap-around glass bridge
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.42, 1.28), hullWhite);
  cabin.position.set(0, 0.68, 0.32);
  g.add(cabin);

  const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.24, 0.92), mats.glassBlue);
  bridgeGlass.position.set(0, 0.88, 0.42);
  g.add(bridgeGlass);

  const bridgeRoof = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.08, 1.05), hullWhite);
  bridgeRoof.position.set(0, 1.04, 0.38);
  g.add(bridgeRoof);

  // Rotating marine radar scanner mast
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.68, 8), mats.steelDark);
  mast.position.set(0, 1.4, 0.42);
  g.add(mast);

  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.055, 0.09), mats.porcelain);
  radarBar.position.set(0, 1.72, 0.42);
  g.add(radarBar);

  // Stern A-Frame Oceanographic Research Gantry Crane
  const aLeft = new THREE.Vector3(-0.48, 0.48, -1.46);
  const aRight = new THREE.Vector3(0.48, 0.48, -1.46);
  const aTopL = new THREE.Vector3(-0.34, 1.22, -1.68);
  const aTopR = new THREE.Vector3(0.34, 1.22, -1.68);
  addCylinderBetween(THREE, g, aLeft, aTopL, 0.038, mats.copper, 8);
  addCylinderBetween(THREE, g, aRight, aTopR, 0.038, mats.copper, 8);
  addCylinderBetween(THREE, g, aTopL, aTopR, 0.042, mats.copper, 8);

  // Port (red) and Starboard (green) navigation lights
  const portLight = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  portLight.position.set(0.54, 0.96, 0.68);
  g.add(portLight);
  const stbdLight = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  stbdLight.position.set(-0.54, 0.96, 0.68);
  g.add(stbdLight);

  // Translucent trailing V-wake foam behind stern
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const wakeGeo = new THREE.PlaneGeometry(1.9, 3.8);
  const wake = new THREE.Mesh(wakeGeo, wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.04, -3.45);
  g.add(wake);

  g.traverse((o) => {
    if (o.isMesh && o !== wake) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return { group: g, radarBar, wake };
}
