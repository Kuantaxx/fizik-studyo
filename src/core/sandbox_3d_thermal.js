import { CONST, clamp, wavelengthToColor } from './math.js';
import { CATHODES, blackbodyReading, photoelectricSignal, relativeBlackbodySpectrum } from './sandbox_experiments.js';
import { buildSpectrumTube3D, updateSpectrumTube3D } from './sandbox_modern_benches.js';

const WATER = '#4babc4';
const BLACK = '#23282c';
const CHROME = '#97a5aa';
const BRASS = '#b18a54';
const CERAMIC = '#b4b6ae';
const PAINT = '#c8cfcd';
const HANDLE = '#c48846';
const CYAN = '#79e6e4';

function mesh(view, group, geometry, material, x = 0, y = 0, z = 0) {
  const object = new view.THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  object.castShadow = !material.transparent;
  object.receiveShadow = !material.transparent;
  group.add(object);
  return object;
}

function roundedCase(view, group, w, h, depth, radius, material, x = 0, y = 0, z = 0) {
  const shape = new view.THREE.Shape();
  const left = -w / 2, right = w / 2, bottom = -h / 2, top = h / 2;
  shape.moveTo(left + radius, bottom);
  shape.lineTo(right - radius, bottom);
  shape.quadraticCurveTo(right, bottom, right, bottom + radius);
  shape.lineTo(right, top - radius);
  shape.quadraticCurveTo(right, top, right - radius, top);
  shape.lineTo(left + radius, top);
  shape.quadraticCurveTo(left, top, left, top - radius);
  shape.lineTo(left, bottom + radius);
  shape.quadraticCurveTo(left, bottom, left + radius, bottom);
  const geometry = new view.THREE.ExtrudeGeometry(shape, {
    depth, curveSegments: 4, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.5, bevelSegments: 2,
  });
  geometry.translate(0, 0, -depth / 2);
  return mesh(view, group, geometry, material, x, y, z);
}

function axial(view, group, radius, length, material, x = 0, y = 0, z = 0) {
  const object = view.cylinder(group, radius, radius, length, material, x, y, z);
  object.rotation.z = -Math.PI / 2;
  return object;
}

function ring(view, group, radius, thickness, material, x, y, z, facing = 'up') {
  const object = mesh(view, group, new view.THREE.TorusGeometry(radius, thickness, 8, 48), material, x, y, z);
  if (facing === 'up') object.rotation.x = -Math.PI / 2;
  if (facing === 'side') object.rotation.y = Math.PI / 2;
  return object;
}

function glass(view, color, opacity = .22) {
  return new view.THREE.MeshStandardMaterial({
    color, opacity, transparent: true, roughness: .16, metalness: .08,
    side: view.THREE.DoubleSide, depthWrite: false,
  });
}

function glow(view, color, strength = 1) {
  return new view.THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: strength, roughness: .34,
  });
}

function cable(view, group, points, color, radius = 3) {
  return view.path(group, points, radius, view.material(color, .68));
}

function fastener(view, group, x, y, z, facing = 'up', radius = 3.1) {
  const head = view.cylinder(group, radius, radius, 1.9, view.material(CHROME, .32, .81), x, y, z);
  const slot = view.box(group, radius * 1.18, .35, .9, view.material(BLACK, .49), x, y + 1, z);
  if (facing === 'front') {
    head.rotation.x = Math.PI / 2;
    slot.position.set(x, y, z + 1);
    slot.rotation.x = Math.PI / 2;
  }
  return head;
}

function knob(view, group, x, y, z, radius, white = true) {
  const knobBody = view.cylinder(group, radius, radius * .93, 10, view.material(BLACK, .44), x, y, z);
  knobBody.rotation.x = Math.PI / 2;
  const polish = ring(view, group, radius * .8, .7, view.material(CHROME, .36, .62), x, y, z + 5, 'front');
  if (white) view.box(group, 1.7, radius - 3, .8, view.material('#d7dfdc', .4), x, y + radius / 2, z + 5.5);
  return polish;
}

function instrument(view, group, w, title, unitColor = CYAN) {
  const rubber = view.material(BLACK, .65);
  const metal = view.material(PAINT, .46, .44);
  const face = view.material('#304752', .37, .28);
  roundedCase(view, group, w, 59, 63, 5, rubber, 0, 32, -2);
  roundedCase(view, group, w - 3, 56, 62, 4, metal, 0, 34, 0);
  roundedCase(view, group, w - 11, 48, 4, 3, face, 0, 34, 33);
  roundedCase(view, group, w - 37, 27, 2, 3, view.material('#101e26', .19, .21), -7, 32, 36);
  const digits = view.label(group, ' ', w - 43, 24, -7, 32, 38, 'front');
  const heading = view.label(group, title, w - 17, 12, 0, 52, 36, 'front');
  // Repeat the engraved heading and reading on the sloped instrument top for elevated views.
  const top = view.label(group, title, w - 25, 21, 0, 63, -13);
  const upperDigits = view.label(group, ' ', w - 26, 27, 0, 63, 13);
  if (digits.material?.color) digits.material.color.set(unitColor);
  if (upperDigits.material?.color) upperDigits.material.color.set(unitColor);
  for (const x of [-w / 2 + 9, w / 2 - 9]) {
    fastener(view, group, x, 16, 36, 'front');
    view.box(group, 15, 6, 18, rubber, x * .86, 3, 19);
    view.box(group, 15, 6, 18, rubber, x * .86, 3, -19);
    for (let i = 0; i < 4; i++) {
      view.box(group, 12, .65, 1.2, rubber, x * .88, 62.3, -19 + i * 4);
    }
  }
  knob(view, group, w / 2 - 13, 28, 40, 7);
  const lamp = view.cylinder(group, 2.4, 2.4, 1.8, glow(view, unitColor, .9), w / 2 - 12, 48, 37);
  lamp.rotation.x = Math.PI / 2;
  return { digits, heading, top, upperDigits, lamp };
}

function updateInstrument(view, display, value, title) {
  view.text(display.digits, value);
  view.text(display.upperDigits, value);
  if (title) {
    view.text(display.heading, title);
    view.text(display.top, title);
  }
}

function beaker(view, group, mode) {
  const THREE = view.THREE;
  const steel = view.material(CHROME, .31, .78);
  const dark = view.material('#263943', .46, .28);
  const rubber = view.material(BLACK, .79);
  const seal = view.material(mode === 'heating' ? '#7c4b31' : '#779199', .52, .35);
  const surface = glass(view, '#a6edf6', .19);
  const rimMaterial = glass(view, '#cceef7', .66);
  view.cylinder(group, 134, 138, 19, dark, 0, 10, 0);
  view.cylinder(group, 132, 134, 4, steel, 0, 21, 0);
  view.cylinder(group, 108, 111, 8, seal, 0, 28, 0);
  for (const x of [-87, 87]) for (const z of [-64, 64]) {
    view.box(group, 29, 7, 19, rubber, x, 3.5, z);
  }

  const jar = mesh(view, group, new THREE.CylinderGeometry(108, 92, 151, 64, 1, true), surface, 0, 109, 0);
  jar.renderOrder = 4;
  ring(view, group, 108, 2.5, rimMaterial, 0, 185, 0).renderOrder = 5;
  ring(view, group, 92, 2.4, rimMaterial, 0, 34, 0).renderOrder = 5;
  // Thin etched graduations on the outside of the borosilicate wall.
  const etch = view.material('#d3e5e1', .38);
  for (let i = 0; i < 10; i++) {
    const y = 49 + i * 12;
    const wallRadius = 92 + (y - 34) / 151 * 16;
    view.box(group, i % 2 ? 13 : 23, 1.1, 1.15, etch, 35, y, Math.sqrt(wallRadius ** 2 - 35 ** 2) + .6);
  }

  const liquidMaterial = glass(view, WATER, .43);
  const liquid = mesh(view, group, new THREE.CylinderGeometry(1, 1, 1, 56), liquidMaterial);
  liquid.renderOrder = 1;
  const waterSurface = mesh(view, group, new THREE.CircleGeometry(1, 56), glass(view, '#8ed7dd', .25));
  waterSurface.rotation.x = -Math.PI / 2;
  waterSurface.renderOrder = 2;
  const meniscus = ring(view, group, 1, .009, glass(view, '#abdce3', .76), 0, 0, 0);
  meniscus.renderOrder = 3;

  const pole = view.material('#a1b5b9', .28, .72);
  view.cylinder(group, 5.6, 5.6, 131, pole, 48, 133, 21);
  view.cylinder(group, 7, 7, 29, view.material('#255e79', .46), 48, 204, 21);
  view.cylinder(group, 7.3, 7.3, 2.4, steel, 48, 191, 21);
  view.cylinder(group, 4.2, 4.2, 6, dark, 48, 219, 21);

  const extras = {};
  if (mode === 'heating') {
    extras.coilMaterial = glow(view, '#b75e31', .58);
    const coil = [[-48, 206, -17], [-48, 90, -17], [-47, 47, -17]];
    for (let i = 0; i <= 100; i++) {
      const angle = i / 100 * Math.PI * 12;
      coil.push([-47 + 93 * i / 100, 47 + Math.cos(angle) * 8, -17 + Math.sin(angle) * 9]);
    }
    view.path(group, coil, 3.1, extras.coilMaterial);
    view.cylinder(group, 7, 7, 29, seal, -48, 204, -17);
    extras.bubbles = Array.from({ length: 24 }, (_, i) => mesh(view, group,
      new THREE.SphereGeometry(2.2 + (i % 5) * .46, 9, 6), glass(view, '#aff3ff', .35)));
    extras.bubbles.forEach(bubble => { bubble.renderOrder = 3; });
  } else if (mode === 'exchange') {
    view.cylinder(group, 5.2, 5.2, 120, pole, -42, 140, -13);
    view.cylinder(group, 7, 7, 29, view.material('#6d391f', .47), -42, 204, -13);
    extras.sampleMaterial = new THREE.MeshStandardMaterial({ color: '#94a5ad', metalness: .76, roughness: .35 });
    // The block scales by mass; build a unit box directly instead of discarding a beveled mesh.
    extras.sample = view.box(group, 1, 1, 1, extras.sampleMaterial, -38, 64, -15);
  } else if (mode === 'ice') {
    const clearIce = glass(view, '#c0eaf3', .71);
    extras.ice = Array.from({ length: 4 }, (_, i) => {
      const object = view.box(group, 1, 1, 1, clearIce);
      object.rotation.set(.14 * i, Math.PI * .39 * i, i % 2 ? -.26 : .31);
      object.castShadow = false;
      object.renderOrder = 3;
      return object;
    });
  }
  return { liquid, waterSurface, meniscus, ...extras };
}

const HEAT_METALS = {
  aluminum: ['Alüminyum', '#a4b7bf'],
  iron: ['Demir', '#657581'],
  copper: ['Bakır', '#b7774d'],
};

export function renderHeat3D(view, state, { reading }) {
  const station = view.node(`heat-${state.mode}`, group => {
    const vessel = new view.THREE.Group();
    vessel.position.set(-22, 0, 6);
    group.add(vessel);
    const bath = beaker(view, vessel, state.mode);
    const waterDock = new view.THREE.Group();
    waterDock.position.set(-251, 0, 36);
    group.add(waterDock);
    const waterMeter = instrument(view, waterDock, 150, 'Su sıcaklığı');
    const controlDock = new view.THREE.Group();
    controlDock.position.set(236, 0, -4);
    group.add(controlDock);
    const control = instrument(view, controlDock, 165, 'Denge', '#f3d1a1');
    cable(view, group, [[26, 226, 27], [14, 227, -9], [-134, 116, -38], [-216, 24, 0], [-251, 22, 1]], '#1b4557', 4);
    if (state.mode === 'exchange' || state.mode === 'heating') {
      cable(view, group, [[-66, 218, -13], [-55, 241, -59], [142, 124, -78], [216, 20, -52], [236, 22, -38]], '#703e26', 4.5);
    }
    group.userData.details = { bath, waterMeter, control };
  });
  view.place(station, 450, 272);
  const { bath, waterMeter, control } = station.userData.details;
  const totalMass = reading.waterMass + (reading.ice ?? 0);
  const level = 34 + 148 * clamp(totalMass / 1.56 + .19, .22, .93);
  const radius = 91 + (level - 34) / 151 * 12;
  bath.liquid.position.y = (34 + level) / 2;
  bath.liquid.scale.set(radius, level - 34, radius);
  bath.waterSurface.position.y = level + .06;
  bath.waterSurface.scale.set(radius, radius, 1);
  bath.meniscus.position.y = level + .4;
  bath.meniscus.scale.set(radius, radius, radius);
  updateInstrument(view, waterMeter, `${reading.waterTemp.toFixed(1)} °C`);
  if (state.mode === 'heating') {
    updateInstrument(view, control, `${reading.transfer.toFixed(0)} W`, 'Isıtıcı gücü');
    bath.coilMaterial.emissiveIntensity = reading.transfer / 1650;
    bath.coilMaterial.color.set(reading.transfer ? '#cc7850' : '#677982');
    bath.bubbles.forEach((bubble, i) => {
      const phase = (state.t * (1.7 + i % 3 * .27) + i / 24) % 1;
      bubble.visible = reading.boiling;
      bubble.position.set(-46 + (i * 13.7 % 96), 50 + phase * Math.max(0, level - 49), -16 + Math.sin(i * 3 + phase * 7) * 12);
      bubble.scale.setScalar(.39 + phase * .89);
    });
  } else if (state.mode === 'exchange') {
    const [name, finish] = HEAT_METALS[state.material] ?? HEAT_METALS.aluminum;
    const sampleSize = 27 + Math.cbrt(state.massB) * 22;
    bath.sample.scale.set(sampleSize, sampleSize, sampleSize);
    bath.sample.position.y = Math.min(63, level - sampleSize / 2 + 4);
    bath.sampleMaterial.color.set(finish);
    updateInstrument(view, control, `${reading.metalTemp.toFixed(1)} °C`, name);
  } else if (state.mode === 'ice') {
    updateInstrument(view, control, `${(reading.ice * 1000).toFixed(1)} g`, 'Kalan buz');
    const side = 39 * Math.cbrt(reading.ice / .5);
    bath.ice.forEach((piece, i) => {
      piece.visible = reading.ice > .0001;
      piece.scale.set(side, side, side);
      piece.position.set(-42 + i * 27, level + side * .11, i % 2 ? -24 : 29);
    });
  } else updateInstrument(view, control, `${state.tempB.toFixed(1)} °C`, 'Ortam');
}

function buildGasChamber(view, group, length) {
  const THREE = view.THREE;
  const cast = view.material('#5c717d', .44, .63);
  const alloy = view.material(CHROME, .38, .75);
  const shaft = view.material('#b8c7cc', .18, .88);
  const black = view.material('#293237', .65, .21);
  const ochre = view.material(HANDLE, .34, .37);
  const pale = view.material('#d8e4df', .41);
  const chamberY = 103;
  const diameter = 156;
  const radius = diameter / 2;
  const half = length / 2;
  view.box(group, length + 70, 14, 168, cast, 0, 8, 0);
  view.box(group, length + 62, 3, 161, alloy, 0, 16, 0);
  view.box(group, length - 1, 2, 14, black, 0, 18, 67);
  for (const x of [-half, half]) {
    view.box(group, 45, 32, 157, cast, x, 31, 0);
    axial(view, group, radius + 6, 24, cast, x, chamberY);
    axial(view, group, radius + 8, 4, alloy, x, chamberY);
    ring(view, group, radius - 1, 3.1, black, x * .957, chamberY, 0, 'side');
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4 + Math.PI / 8;
      axial(view, group, 3.8, 4, shaft, x + (x > 0 ? 14 : -14), chamberY + Math.sin(angle) * (radius - 7), Math.cos(angle) * (radius - 7));
    }
  }
  axial(view, group, 16, 49, alloy, half + 11, chamberY);
  axial(view, group, 11, 18, black, half + 35, chamberY);
  for (const y of [chamberY - 49, chamberY + 47]) for (const z of [-63, 63]) {
    axial(view, group, 3.2, length - 8, shaft, 0, y, z);
  }
  const chamberGlass = mesh(view, group,
    new THREE.CylinderGeometry(radius, radius, length - 17, 64, 1, true), glass(view, '#a5dce4', .21), 0, chamberY);
  chamberGlass.rotation.z = -Math.PI / 2;
  chamberGlass.renderOrder = 3;

  const piston = new THREE.Group();
  group.add(piston);
  axial(view, piston, radius - 2, 10, alloy);
  ring(view, piston, radius - 2, 2.6, black, -2, 0, 0, 'side');
  for (const axis of [-1, 1]) {
    axial(view, piston, radius * .55, 1.3, shaft, axis * 5.4);
    axial(view, piston, radius * .25, 2.5, alloy, axis * 6.7);
  }
  // A raised grip on the piston lets users reach the moving boundary through the glass.
  const grip = new THREE.Group();
  group.add(grip);
  roundedCase(view, grip, 27, 16, 28, 4, ochre);
  for (let i = 0; i < 4; i++) view.box(grip, 20, 1.1, 1.8, black, 0, 9.1, -9 + i * 6);
  const rod = axial(view, group, 8, 1, shaft);
  const scaleIndex = view.box(group, 2.8, 2.6, 21, ochre, 0, 25, 68);
  for (let value = 3; value <= 30; value++) {
    const x = -half + value * 15;
    const primary = value % 5 === 0;
    view.box(group, 1.1, .2, primary ? 11 : 6, pale, x, 19.2, primary ? 65 : 64);
    if (primary) view.label(group, String(value), 23, 12, x, 19.4, 80);
  }
  const volume = view.label(group, '', 90, 24, 0, 19.4, 101);
  const cylinderFill = mesh(view, group, new THREE.CylinderGeometry(radius - 4, radius - 4, 1, 48,
    1, true), glass(view, '#6fbaed', .07), 0, chamberY, 0);
  cylinderFill.rotation.z = -Math.PI / 2;
  cylinderFill.renderOrder = 2;
  const particleGeometry = new THREE.SphereGeometry(2.55, 10, 7);
  const molecules = new THREE.InstancedMesh(particleGeometry, glow(view, '#79d9df', .7), 110);
  molecules.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  molecules.frustumCulled = false;
  group.add(molecules);
  return { chamberY, half, piston, rod, scaleIndex, grip, volume, cylinderFill, molecules, matrix: new THREE.Matrix4() };
}

function pingPong(phase) {
  const u = phase - Math.floor(phase);
  return 1 - Math.abs(2 * u - 1);
}

export function renderGas3D(view, state, { geometry: g, pressure }) {
  const center = (g.left + g.right) / 2;
  const axis = (g.top + g.bottom) / 2;
  const unit = view.node('gas-chamber', group => {
    group.userData.details = buildGasChamber(view, group, g.right - g.left);
  });
  view.place(unit, center, axis);
  const chamber = unit.userData.details;
  const pistonX = g.pistonX - center;
  const rodLength = chamber.half + 27 - pistonX;
  chamber.piston.position.set(pistonX, chamber.chamberY, 0);
  chamber.rod.position.set(pistonX + rodLength / 2, chamber.chamberY, 0);
  chamber.rod.scale.y = rodLength;
  chamber.grip.position.set(pistonX, 24, 86);
  const grabPoint = { x: g.pistonX, y: axis };
  chamber.piston.userData.labPoint = grabPoint;
  chamber.grip.userData.labPoint = grabPoint;
  chamber.scaleIndex.position.x = pistonX;
  chamber.volume.position.x = pistonX;
  view.text(chamber.volume, `${state.volume.toFixed(1)} L`);
  chamber.cylinderFill.position.x = (-chamber.half + pistonX) / 2;
  chamber.cylinderFill.scale.y = g.pistonX - g.left;
  chamber.cylinderFill.material.opacity = .045 + clamp(pressure / 1000, 0, .15);
  chamber.molecules.visible = state.molecules;
  if (state.molecules) {
    const count = Math.max(2, Math.min(110, Math.round(state.amount * 55)));
    const travel = state.t * Math.sqrt(state.temperature / 300);
    chamber.molecules.count = count;
    for (let i = 0; i < count; i++) {
      const u = pingPong(i * .618 + travel * (.16 + i % 9 * .021));
      const v = (travel * (.73 + i % 6 * .09) + i * 2.399);
      const r = 68 * Math.sqrt(pingPong(i * .382 + travel * (.11 + i % 4 * .021)));
      chamber.matrix.makeTranslation(-chamber.half + 8 + u * Math.max(4, g.pistonX - g.left - 16),
        chamber.chamberY + Math.sin(v) * r, Math.cos(v) * r);
      chamber.molecules.setMatrixAt(i, chamber.matrix);
    }
    chamber.molecules.instanceMatrix.needsUpdate = true;
  }

  for (const [visible, key, title, value, color, y] of [
    [state.sensor, 'pressure', 'Manometre', `${pressure.toFixed(2)} kPa`, '#83e5d3', 181],
    [state.thermometer, 'temp', 'Termometre', `${state.temperature.toFixed(0)} K`, '#f7cb97', 349],
  ]) {
    if (!visible) continue;
    const meter = view.node(`gas-${key}`, group => {
      group.userData.display = instrument(view, group, 140, title, color);
      cable(view, group, [[67, 16, 2], [78, 19, 4], [90, 18, 30], [103, 44, (axis - y) * .76]], key === 'pressure' ? '#3a8389' : '#80543d', 3.3);
    });
    view.place(meter, 116, y);
    updateInstrument(view, meter.userData.display, value);
  }
}

function sourceColor(item) {
  return item.wavelength < 380 ? '#c18cff'
    : item.wavelength > 750 ? '#b44742' : wavelengthToColor(item.wavelength);
}

function plate(view, group, w, d) {
  const body = view.material('#42525c', .48, .42);
  const metallic = view.material('#83949b', .37, .62);
  roundedCase(view, group, w, 8, d, 2, body, 0, 5);
  view.box(group, w - 4, 2, d - 4, metallic, 0, 10);
  for (const x of [-w / 2 + 13, w / 2 - 13]) {
    for (const z of [-d / 2 + 11, d / 2 - 11]) fastener(view, group, x, 11.4, z);
  }
}

function quantumSource(view, group) {
  const lightMaterial = glow(view, '#c392ee', 1.2);
  const steel = view.material('#8998a5', .31, .75);
  const anodized = view.material('#294c6d', .39, .58);
  const dark = view.material(BLACK, .58, .2);
  plate(view, group, 134, 100);
  roundedCase(view, group, 102, 56, 67, 6, anodized, -13, 42);
  for (let i = 0; i < 8; i++) {
    view.box(group, 67, 2, 2.1, dark, -24, 72, -23 + i * 6.2);
  }
  axial(view, group, 14, 28, steel, 32, 56);
  axial(view, group, 13.2, 4, dark, 47, 56);
  axial(view, group, 9.2, 2, lightMaterial, 50, 56);
  ring(view, group, 12.2, 1.3, steel, 51, 56, 0, 'side');
  for (const x of [-53, 15]) fastener(view, group, x, 72, 28);
  knob(view, group, -45, 43, 38, 8.5);
  const title = view.label(group, 'Işık kaynağı', 92, 16, -8, 73, 13);
  const display = view.label(group, '', 75, 20, -6, 44, 37.5, 'front');
  return { lightMaterial, display, title };
}

function vacuumTube(view, group) {
  const THREE = view.THREE;
  const metal = view.material(CHROME, .34, .72);
  const brass = view.material(BRASS, .28, .63);
  const black = view.material('#2a343a', .55, .23);
  plate(view, group, 150, 116);
  const y = 56;
  for (const x of [-51, 51]) {
    roundedCase(view, group, 19, 31, 69, 4, black, x, 24);
    axial(view, group, 27, 11, metal, x, y);
    ring(view, group, 24.5, 1.25, black, x, y, 0, 'side');
  }
  const envelope = mesh(view, group,
    new THREE.CylinderGeometry(25, 25, 106, 48, 1, true), glass(view, '#91cbd7', .2), 0, y);
  envelope.rotation.z = -Math.PI / 2;
  envelope.renderOrder = 3;
  axial(view, group, 15.5, 3, brass, -47, y);
  axial(view, group, 14, 2.4, metal, 47, y);
  ring(view, group, 12, 1.25, view.material('#c8d1d2', .4, .6), 46, y, 0, 'side');
  axial(view, group, 8, 6, glass(view, '#d9f5f5', .46), -58, y);
  for (const x of [-46, 46]) {
    cable(view, group, [[x,y-21,13], [x,y-15,29], [x*.86,23,43], [x*.56,22,52]], x < 0 ? '#293439' : '#773a35', 2.1);
  }
  const electrons = new THREE.InstancedMesh(new THREE.SphereGeometry(1.9, 8, 5), glow(view, '#80daff', 1.5), 210);
  electrons.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  electrons.frustumCulled = false;
  group.add(electrons);
  roundedCase(view, group, 118, 26, 12, 3, black, 0, 24, 58);
  const display = view.label(group, '', 110, 23, 0, 24, 65.8, 'front');
  const name = view.label(group, 'Fotoelektrik tüp', 124, 15, 0, 11.7, -49);
  return { electrons, display, name, matrix: new THREE.Matrix4() };
}

function spectrumAxes(view, group) {
  const THREE = view.THREE;
  const screen = view.material('#102c37', .23, .25);
  roundedCase(view, group, 175, 109, 3, 5, screen, 56, 79, 56);
  const axes = view.material('#888f8d', .45);
  view.box(group, 147, .73, .7, axes, 55, 44, 59.6);
  view.box(group, .75, 62, .7, axes, -18, 75, 59.6);
  for (let i = 1; i <= 3; i++) view.box(group, 147, .48, .4, axes, 55, 44 + i * 15, 59.7);
  const graph = new THREE.BufferGeometry();
  graph.setAttribute('position', new THREE.BufferAttribute(new Float32Array(97 * 3), 3));
  const curve = new THREE.Line(graph, new THREE.LineBasicMaterial({ color: 0x7de9dc, toneMapped: false }));
  curve.frustumCulled = false;
  group.add(curve);
  const marker = mesh(view, group, new THREE.SphereGeometry(2.4, 10, 6), glow(view, '#ffd28a', 1.15), 0, 0, 61.2);
  view.label(group, 'Bağıl tayf', 125, 17, 56, 122, 61, 'front');
  view.label(group, '200                 4000 nm', 139, 12, 56, 31, 61, 'front');
  return { curve, marker };
}

function furnace(view, group) {
  const THREE = view.THREE;
  const steel = view.material(CHROME, .36, .74);
  const paint = view.material('#718088', .45, .32);
  const dark = view.material('#28343b', .54, .29);
  plate(view, group, 324, 162);
  roundedCase(view, group, 310, 133, 125, 9, paint, 0, 80, -5);
  roundedCase(view, group, 297, 116, 5, 4, dark, 0, 79, 58);
  for (let i = 0; i < 10; i++) view.box(group, 265, 1.45, 2.4, dark, 0, 149, -54 + i * 8.2);
  const apertureX = -91;
  const hotFace = glow(view, '#ff6b33', 2);
  for (const [r, material, z] of [[43, steel, 62], [36, view.material(CERAMIC,.59), 64], [30, dark, 66], [20, hotFace, 69]]) {
    const disc = view.cylinder(group, r, r, 3.1, material, apertureX, 78, z);
    disc.rotation.x = Math.PI / 2;
  }
  ring(view, group, 42, 2.3, steel, apertureX, 78, 65, 'front');
  mesh(view, group, new THREE.CircleGeometry(17, 40), glow(view, '#fff6bb', 1.6), apertureX, 78, 71);
  for (const x of [-140, 140]) for (const y of [31, 128]) fastener(view, group, x, y, 62, 'front', 4);
  const title = view.label(group, 'Siyah cisim fırını', 124, 21, -85, 150, 27);
  const display = view.label(group, '', 145, 20, 66, 150, 25);
  const graph = spectrumAxes(view, group);
  return { title, display, hotFace, graph, lastTemperature: null };
}

function updateFurnace(view, device, temperature) {
  if (device.lastTemperature === temperature) return;
  device.lastTemperature = temperature;
  const { peakNm } = blackbodyReading(temperature);
  const high = clamp((temperature - 1500) / 6500, 0, 1);
  device.hotFace.emissiveIntensity = 1.15 + high * 1.65;
  device.hotFace.emissive.setHSL(.038 + .056 * high, .87, .43 + .27 * high);
  view.text(device.display, `${temperature} K · ${Math.round(peakNm)} nm`);
  const { curve, marker } = device.graph;
  const points = curve.geometry.getAttribute('position');
  for (let i = 0; i < points.count; i++) {
    const t = i / (points.count - 1);
    points.setXYZ(i, -18 + 147 * t, 44 + 62 * relativeBlackbodySpectrum(200 + 3800 * t, peakNm), 60.5);
  }
  points.needsUpdate = true;
  marker.position.set(-18 + 147 * clamp((peakNm - 200) / 3800, 0, 1), 106, 62);
}

function runElectrons(device, tube, sources, time) {
  const { electrons, matrix } = device;
  let particles = 0;
  for (const source of sources) {
    const available = CONST.hc_eVnm / source.wavelength - CATHODES[tube.metal][1];
    if (available <= 0 || !source.intensity) continue;
    const count = Math.max(1, Math.round(source.intensity / 16));
    for (let i = 0; i < count && particles < 210; i++) {
      const u = (time * .8 + i / count) % 1;
      const energy = available * (i + .5) / count;
      const final = energy + tube.voltage;
      const s = Math.sqrt(energy);
      const e = Math.sqrt(Math.max(0, final));
      const fraction = final <= 0 ? 4 * u * (1 - u) * energy / -tube.voltage
        : (2 * s * u + (e - s) * u * u) / (s + e);
      matrix.makeTranslation(-45 + 90 * fraction, 56 + (i % 5 - 2) * 3.25, (i % 3 - 1) * 5);
      electrons.setMatrixAt(particles++, matrix);
    }
  }
  electrons.count = particles;
  electrons.instanceMatrix.needsUpdate = particles > 0;
}

function updateBeam(view, source, tube) {
  if (!source.intensity) return;
  const beam = view.node(`photon-beam-${source.id}`, group => {
    const THREE = view.THREE;
    const beamMaterial = new THREE.MeshBasicMaterial({ color: '#e2f9e0', transparent: true, opacity: .75, depthWrite: false });
    const haloMaterial = new THREE.MeshBasicMaterial({ color: '#e2f9e0', transparent: true, opacity: .1, depthWrite: false, blending: THREE.AdditiveBlending });
    const core = axial(view, group, 1.15, 1, beamMaterial);
    const halo = axial(view, group, 4.1, 1, haloMaterial);
    core.castShadow = false;
    halo.castShadow = false;
    group.userData.passes = [core, halo];
  });
  const start = source.x + 50;
  const end = tube ? tube.x - 61 : 880;
  const distance = Math.max(0, end - start);
  const color = sourceColor(source);
  view.place(beam, start + distance / 2, source.y, 56);
  beam.userData.passes.forEach((object, i) => {
    object.scale.y = distance;
    object.material.color.set(color);
    object.material.opacity = source.intensity / 100 * (i ? .135 : .83);
  });
}

export function renderQuantum3D(view, state, { links }) {
  for (const item of state.elements) {
    const station = view.node(`quantum-${item.type}-${item.id}`, group => {
      group.userData.device = item.type === 'source' ? quantumSource(view, group)
        : item.type === 'tube' ? vacuumTube(view, group)
        : item.type === 'spectrum' ? buildSpectrumTube3D(view, group) : furnace(view, group);
      const target = item.type === 'furnace' ? [332, 177] : item.type === 'spectrum' ? [286, 134] : item.type === 'tube' ? [153, 130] : [136, 105];
      group.userData.selection = view.box(group, target[0], .8, target[1], view.material('#c68238', .5, .35), 0, .7, 3);
    });
    view.place(station, item.x, item.y);
    station.userData.labPoint = { x: item.x, y: item.y };
    station.userData.selection.visible = state.selectedId === item.id;
    const { device } = station.userData;
    if (item.type === 'source') {
      const level = item.intensity / 100;
      const color = sourceColor(item);
      device.lightMaterial.color.set(level ? color : '#323d46');
      device.lightMaterial.emissive.set(color);
      device.lightMaterial.emissiveIntensity = level * 1.55;
      view.text(device.display, `${item.wavelength} nm`);
    } else if (item.type === 'tube') {
      const sources = links.filter(link => link.tube === item).map(link => link.source);
      const reading = photoelectricSignal(item, sources);
      view.text(device.display, `${reading.current.toFixed(2)} mA`);
      view.text(device.name, CATHODES[item.metal][0]);
      runElectrons(device, item, sources, state.t);
    } else if (item.type === 'spectrum') {
      updateSpectrumTube3D(view, device, item);
    } else updateFurnace(view, device, item.temperature);
  }
  for (const { source, tube } of links) updateBeam(view, source, tube);
}
