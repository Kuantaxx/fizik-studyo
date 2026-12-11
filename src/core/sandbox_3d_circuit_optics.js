// Geometry and moving apparatus for the 3D circuit and optical benches.
// The controller owns the circuit solver, cable routes, and ray tracing.
import { CIRCUIT_INSTRUMENTS, PATCH_FINISHES } from './sandbox_apparatus.js';

const Y_BEAM = 83;
const CIRCUIT_POST_Y = 12;
const CIRCUIT_TERMINALS = ['a', 'b'];
const OPTICAL_SOURCES = ['laser', 'laser3', 'white'];
const INSTRUMENT_COLORS = {
  battery: '#bdbca7', current: '#b95126', ammeter: '#253b65', voltmeter: '#b5bbbf',
};
const RESISTOR_BANDS = ['#282724', '#76402c', '#d23c31', '#e67a2c', '#e9c538', '#48866b', '#455abc', '#995895', '#8c9595', '#eee6db'];

function addMesh(view, parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new view.THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function roundedBase(view, parent, width, height, depth, radius, material, x = 0, y = 0, z = 0) {
  const shape = new view.THREE.Shape();
  const left = -width / 2, right = width / 2, top = -depth / 2, bottom = depth / 2;
  shape.moveTo(left + radius, top);
  shape.lineTo(right - radius, top);
  shape.quadraticCurveTo(right, top, right, top + radius);
  shape.lineTo(right, bottom - radius);
  shape.quadraticCurveTo(right, bottom, right - radius, bottom);
  shape.lineTo(left + radius, bottom);
  shape.quadraticCurveTo(left, bottom, left, bottom - radius);
  shape.lineTo(left, top + radius);
  shape.quadraticCurveTo(left, top, left + radius, top);
  const bevel = Math.min(height * .19, radius * .4, 1.5);
  const geometry = new view.THREE.ExtrudeGeometry(shape, {
    depth: height - bevel * 2, steps: 1, bevelEnabled: true, bevelSize: bevel,
    bevelThickness: bevel, bevelSegments: 2, curveSegments: 3,
  });
  const mesh = addMesh(view, parent, geometry, material, x, y + height / 2 - bevel, z);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

function metalScrew(view, group, x, y, z, radius = 2.3) {
  const head = view.cylinder(group, radius * .93, radius, 1.4, view.material('#a5a8a4', .3, .85), x, y, z);
  const slot = view.box(group, radius * 1.35, .25, .52, view.material('#394247', .58, .55), x, y + .76, z);
  slot.rotation.y = x > 0 ? -.45 : .45;
  return head;
}

function wireMesh(view, group, radius, color, points) {
  return view.path(group, points, radius, view.material(color, .42, .05));
}

function opticalGlass(view, thickness, color = '#d4edff') {
  return new view.THREE.MeshPhysicalMaterial({
    color, roughness: .085, metalness: 0, transmission: .82, ior: 1.49,
    thickness, clearcoat: 1, clearcoatRoughness: .07, transparent: false,
    attenuationColor: '#9ccbd2', attenuationDistance: 240, envMapIntensity: 1.18,
  });
}

function selectionBase(view, group, width, depth) {
  const material = new view.THREE.MeshBasicMaterial({ color: '#60cce3', toneMapped: false });
  const selection = new view.THREE.Group();
  group.add(selection);
  // Four corner marks preserve visibility without obscuring a device or its ports.
  const length = Math.min(10, width * .16, depth * .16);
  for (const sideX of [-1, 1]) for (const sideZ of [-1, 1]) {
    const x = sideX * width / 2, z = sideZ * depth / 2;
    view.box(selection, length, .8, 1.4, material, x - sideX * length / 2, .95, z).castShadow = false;
    view.box(selection, 1.4, .8, length, material, x, .95, z - sideZ * length / 2).castShadow = false;
  }
  selection.visible = false;
  return selection;
}

function housing(view, group, width, depth, height, finish) {
  const polymer = view.material('#212b31', .7, .02);
  const rim = view.material('#444c51', .47, .23);
  for (const x of [-width / 2 + 6, width / 2 - 6]) for (const z of [-depth / 2 + 8, depth / 2 - 8]) {
    view.cylinder(group, 4, 4.4, 3, polymer, x, 1.5, z);
  }
  roundedBase(view, group, width, 3.4, depth, 4, rim, 0, 4, 0);
  roundedBase(view, group, width - 2, height - 6, depth - 2, 4, polymer, 0, height / 2 + 2.3, 0);
  roundedBase(view, group, width - 5, 3.8, depth - 5, 3, view.material(finish, .47, .17), 0, height - 1, 0);
}

function equipmentDisplay(view, group, type, height) {
  const caseBlack = view.material('#11191d', .57, .12);
  const marking = type === 'battery' ? 'DC POWER SUPPLY' : type === 'current' ? 'CC SOURCE' : type === 'ammeter' ? 'DC AMMETER' : 'DC VOLTMETER';
  roundedBase(view, group, 38, 2.1, 20, 2, caseBlack, 0, height + 2.25, -10);
  roundedBase(view, group, 33, 1.6, 15, 1.5, view.material('#172e35', .28, .24), 0, height + 3.45, -10);
  const lcd = view.label(group, '—', 32, 12, 0, height + 4.5, -10);
  view.label(group, marking, 37, 6, 0, height + 2, -25);
  const knobX = 11, knobZ = 13;
  view.cylinder(group, 7, 7.2, 2, view.material('#252b30', .62, .12), knobX, height + 2.7, knobZ);
  view.cylinder(group, 5.4, 6, 4.2, view.material('#353e40', .51, .15), knobX, height + 5, knobZ);
  for (let n = 0; n < 10; n++) {
    const angle = n / 10 * 2 * Math.PI;
    view.box(group, .57, 3.8, .67, caseBlack, knobX + 5.8 * Math.cos(angle), height + 4.9, knobZ + 5.8 * Math.sin(angle));
  }
  view.box(group, .72, .25, 2.3, view.material('#dedbd1', .52, .04), knobX, height + 7.16, knobZ - 2.1);
  view.cylinder(group, 2.6, 2.6, 1, caseBlack, -12, height + 2.5, 12);
  view.cylinder(group, 1.65, 2, 1.7, new view.THREE.MeshBasicMaterial({ color: '#93f9ba' }), -12, height + 3.4, 12);
  return lcd;
}

function bindingPost(view, parent, x, polarity) {
  const group = new view.THREE.Group();
  group.position.x = x;
  parent.add(group);
  const brass = view.material('#b39452', .34, .73);
  const rubber = view.material(polarity, .47, .02);
  view.cylinder(group, 7.4, 7.4, 2.5, view.material('#242f36', .61, .12), 0, 3.55);
  view.cylinder(group, 6.4, 6.4, 2.2, brass, 0, 5.7);
  view.cylinder(group, 5.8, 6, 6.7, rubber, 0, 8.5);
  view.cylinder(group, 5, 5, 1.2, brass, 0, CIRCUIT_POST_Y);
  view.cylinder(group, 2.6, 2.6, .8, view.material('#131c23', .55, .15), 0, CIRCUIT_POST_Y + .45);
  const insert = view.cylinder(group, 3.1, 3.5, 2, brass, 0, CIRCUIT_POST_Y + 1.7);
  const halo = addMesh(view, group, new view.THREE.TorusGeometry(7.3, .74, 6, 24),
    new view.THREE.MeshBasicMaterial({ color: '#f4c980', toneMapped: false }), 0, CIRCUIT_POST_Y + 1.5);
  halo.rotation.x = -Math.PI / 2;
  halo.castShadow = false;
  return { group, insert, halo };
}

function assembleResistor(view, group, type) {
  const steel = view.material('#aeb8b4', .3, .74);
  for (const x of [-19, 19]) {
    view.cylinder(group, 3, 3.8, 4, steel, x, 8.2);
    metalScrew(view, group, x, 11, 0, 2.5);
  }
  if (type === 'resistor') {
    wireMesh(view, group, 1.2, '#c4bba6', [[-22, 11.5, 0], [22, 11.5, 0]]);
    const body = view.cylinder(group, 5.2, 5.2, 27, view.material('#cab286', .48, .09), 0, 11.5);
    body.rotation.z = Math.PI / 2;
    return Array.from({ length: 4 }, (_, i) => {
      const band = view.cylinder(group, 5.26, 5.26, 2.4, view.material(RESISTOR_BANDS[i], .51, .02), -9.1 + i * 6.4, 11.5);
      band.rotation.z = Math.PI / 2;
      return band;
    });
  }
  if (type === 'thermistor') {
    for (const sign of [-1, 1]) wireMesh(view, group, .9, '#a79568', [[sign * 18, 11.7, 0], [sign * 7, 15, 0], [sign * 3, 17, 0]]);
    const bead = view.cylinder(group, 5.9, 6.5, 5.8, view.material('#7b272a', .37, .03), 0, 17.3);
    bead.rotation.z = .14;
    return null;
  }
  for (const sign of [-1, 1]) wireMesh(view, group, .9, '#a79568', [[sign * 19, 11.7, 0], [sign * 10, 12.7, 0], [sign * 7, 15, 0]]);
  view.cylinder(group, 10.3, 10.6, 3.6, view.material('#ae8739', .31, .45), 0, 12);
  view.cylinder(group, 8.8, 8.8, 1.8, view.material('#d3b373', .54, .06), 0, 14.4);
  const points = [[-6,15.5,-3]];
  for (let index = 0; index < 8; index++) {
    const x = -5.5 + index * 1.55;
    const z = index % 2 ? 4 : -4;
    points.push([x, 15.5, -z], [x, 15.5, z]);
  }
  wireMesh(view, group, .34, '#864629', points);
  return null;
}

function assembleSwitch(view, group) {
  const brass = view.material('#be9960', .34, .67);
  for (const x of [-13, 13]) {
    roundedBase(view, group, 9, 2.5, 11, 1, brass, x, 8.2, 0);
    metalScrew(view, group, x, 10.4, 0);
  }
  const lever = new view.THREE.Group();
  lever.position.set(-13, 10.5, 0);
  group.add(lever);
  view.box(lever, 26, 2.3, 4.3, brass, 12.5, 0, 0);
  roundedBase(view, lever, 10, 5, 8, 2.1, view.material('#a74431', .67, .03), 22, 2, 0);
  return lever;
}

function assembleBulb(view, group) {
  const ceramic = view.material('#bebaae', .56, .07);
  const brass = view.material('#bb9452', .33, .69);
  view.cylinder(group, 17, 17.6, 4.5, ceramic, 0, 9.2);
  view.cylinder(group, 13.8, 14.1, 5.5, brass, 0, 13.4);
  for (let y = 14.2; y < 21; y += 2.4) {
    const thread = addMesh(view, group, new view.THREE.TorusGeometry(13.15, .55, 6, 32), brass, 0, y);
    thread.rotation.x = -Math.PI / 2;
  }
  view.cylinder(group, 12.5, 13.2, 4, brass, 0, 18.7);
  const bulb = addMesh(view, group, new view.THREE.SphereGeometry(14.6, 24, 16), opticalGlass(view, 1.1, '#f8e5bb'), 0, 32.7);
  bulb.scale.y = 1.13;
  bulb.castShadow = false;
  for (const x of [-3.2, 3.2]) view.cylinder(group, .55, .55, 11.4, brass, x, 25.7);
  const filamentMaterial = new view.THREE.MeshStandardMaterial({
    color: '#82724a', roughness: .39, metalness: .45, emissive: '#ffb45c', emissiveIntensity: 0,
  });
  const filament = Array.from({ length: 22 }, (_, i) => [-3.25 + i * .31, 31 + .7 * Math.sin(i * .92), .55 * Math.cos(i * .92)]);
  view.path(group, filament, .46, filamentMaterial).castShadow = false;
  return filamentMaterial;
}

function buildCircuitPart(view, group, type) {
  const [name, halfX, halfY] = CIRCUIT_INSTRUMENTS[type];
  const instrument = Boolean(INSTRUMENT_COLORS[type]);
  const height = instrument ? 21 : 7.1;
  housing(view, group, halfX * 2 - 10, halfY * 2 - 7, height, INSTRUMENT_COLORS[type] ?? '#426173');
  for (const x of [-halfX + 8, halfX - 8]) for (const z of [-halfY + 9, halfY - 9]) {
    metalScrew(view, group, x, height + 1.4, z, 1.85);
  }
  if (instrument) {
    for (let i = 0; i < 6; i++) {
      view.box(group, .6, 1.8, 7, view.material('#182128', .58, .11), -(halfX - 4.7), 12 + i * 1.45, 17);
    }
  }
  const hud = new view.THREE.Group();
  group.add(hud);
  group.userData.parts = {
    posts: [bindingPost(view, group, -28, type === 'ammeter' ? '#8f402e' : '#273544'),
      bindingPost(view, group, 28, type === 'ammeter' ? '#273544' : type === 'battery' || type === 'voltmeter' ? '#a84736' : '#273544')],
    selection: selectionBase(view, group, halfX * 2 + 13, halfY * 2 + 8),
    lcd: instrument ? equipmentDisplay(view, group, type, height) : null,
    bands: ['resistor', 'thermistor', 'ldr'].includes(type) ? assembleResistor(view, group, type) : null,
    lever: type === 'switch' ? assembleSwitch(view, group) : null,
    bulb: type === 'bulb' ? assembleBulb(view, group) : null,
    name, hudLabel: view.label(hud, name, 87, 13.2, 0, 3.8, 0), hud,
  };
}

function circuitValue(comp, reading, resistance) {
  if (comp.type === 'battery') return `${comp.voltage} V`;
  if (comp.type === 'current') return `${(comp.current ?? 0).toFixed(2)} A`;
  if (comp.type === 'switch') return comp.closed ? 'Kapalı' : 'Açık';
  if (comp.type === 'ammeter') return reading.invalid ? '—' : `${reading.i.toFixed(2)} A`;
  if (comp.type === 'voltmeter') return reading.invalid ? '—' : `${reading.dv.toFixed(2)} V`;
  if (comp.type === 'bulb') return reading.invalid ? '—' : `${reading.power.toFixed(2)} W`;
  return `${resistance < 10 ? resistance.toFixed(1) : Math.round(resistance)} Ω`;
}

function updateBands(view, bands, resistance) {
  if (!(resistance > 0)) return;
  let exponent = Math.floor(Math.log10(resistance)) - 1;
  let digits = Math.round(resistance / 10 ** exponent);
  if (digits === 100) { digits = 10; exponent++; }
  const multiplier = exponent === -1 ? '#bc9742' : exponent === -2 ? '#bfc7ca' : RESISTOR_BANDS[exponent];
  const colors = [RESISTOR_BANDS[Math.floor(digits / 10)], RESISTOR_BANDS[digits % 10], multiplier ?? '#5b645d', '#c28d36'];
  bands.forEach((band, i) => { band.material = view.material(colors[i], .49, .06); });
}

function positionCircuitPart(view, circuit, data, comp, connected) {
  const group = view.node(`circuit-part:${comp.id}:${comp.type}`, node => buildCircuitPart(view, node, comp.type));
  const rotation = (comp.rot ?? 0) * Math.PI / 180;
  view.place(group, comp.x, comp.y);
  group.rotation.y = -rotation;
  group.userData.labPoint = { x: comp.x, y: comp.y };
  const { posts, selection, lcd, bands, lever, bulb, name, hud, hudLabel } = group.userData.parts;
  const reading = circuit.solution.compResults.get(comp.id) ?? { invalid: true };
  const resistance = data.resistance(comp);
  const value = circuitValue(comp, reading, resistance);
  selection.visible = circuit.selectedCompId === comp.id;
  if (lcd) view.text(lcd, value);
  if (bands) updateBands(view, bands, resistance);
  if (lever) lever.rotation.z = comp.closed ? 0 : .9;
  if (bulb) bulb.emissiveIntensity = reading.invalid ? 0 : Math.sqrt(Math.max(0, reading.power)) * 2.4;
  for (const [index, pin] of CIRCUIT_TERMINALS.entries()) {
    const post = posts[index];
    post.group.userData.labPoint = data.pinPosition(comp, pin);
    post.insert.visible = connected.has(`${comp.id}:${pin}`);
    post.halo.visible = [circuit.wireStart, circuit.hoverPin].some(endpoint => endpoint?.compId === comp.id && endpoint.pin === pin);
  }
  // Maintain a separate fixed lab legend when a screen housing is rotated.
  const [, halfX, halfY] = CIRCUIT_INSTRUMENTS[comp.type];
  const halfDepth = Math.abs(Math.sin(rotation)) * halfX + Math.abs(Math.cos(rotation)) * halfY;
  const postExtent = Math.abs(Math.sin(rotation)) * 28;
  const offset = Math.max(halfDepth, postExtent) + 18;
  // Counter-rotate local offset so the plaque stays centered on world +Z ahead of rotated parts.
  hud.position.set(Math.sin(rotation) * offset, 0, Math.cos(rotation) * offset);
  hud.rotation.y = rotation;
  hudLabel.userData.labNoPick = true;
  const numbered = circuit.wireMode || circuit.cutMode || circuit.wireStart;
  view.text(hudLabel, numbered ? `${name} ${comp.id}` : selection.visible ? `${name} · ${value}` : name);
}

function patchColor(wire, parts) {
  const battery = [wire.from, wire.to].find(endpoint => parts.get(endpoint.compId)?.type === 'battery');
  if (battery) return PATCH_FINISHES[battery.pin === 'b' ? 'red' : 'navy'][1];
  const measured = [wire.from, wire.to].some(endpoint => parts.get(endpoint.compId)?.type === 'voltmeter');
  return PATCH_FINISHES[measured ? 'amber' : 'blue'][1];
}

function cablePoints(route) {
  const first = route[0], last = route.at(-1);
  const segments = [];
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i];
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 12);
    for (let step = 0; step < steps; step++) {
      const t = step / steps;
      const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      const distance = Math.min(Math.hypot(x - first.x, y - first.y), Math.hypot(x - last.x, y - last.y));
      const lift = Math.max(0, 1 - distance / 24);
      segments.push([x, 3.35 + (CIRCUIT_POST_Y + 2 - 3.35) * lift ** 1.45, y]);
    }
  }
  segments.push([last.x, CIRCUIT_POST_Y + 2, last.y]);
  return segments;
}

function updateFlow(view, group, route, phase, current) {
  const parts = group.userData;
  if (!parts.flow && current) parts.flow = new view.THREE.Group();
  if (!parts.flow) return;
  if (!parts.flow.parent) group.add(parts.flow);
  parts.flow.visible = Boolean(current);
  if (!current) return;

  if (parts.flowRoute !== route) {
    parts.flowRoute = route;
    parts.curve = new view.THREE.CatmullRomCurve3(cablePoints(route).map(p => new view.THREE.Vector3(...p)));
    parts.length = parts.curve.getLength();
  }
  const count = Math.ceil(parts.length / 64);
  while (parts.flow.children.length < count) {
    const cone = view.cylinder(parts.flow, 0, 2.65, 5.8, view.material('#f8d690', .34, .23));
    cone.castShadow = false;
  }
  const axis = new view.THREE.Vector3(0, 1, 0);
  for (const [i, cone] of parts.flow.children.entries()) {
    cone.visible = i < count;
    if (!cone.visible) continue;
    const t = (((i / count + phase * .004 * Math.sign(current)) % 1) + 1) % 1;
    cone.position.copy(parts.curve.getPointAt(t));
    cone.position.y += 3.4;
    cone.quaternion.setFromUnitVectors(axis, parts.curve.getTangentAt(t).multiplyScalar(Math.sign(current)));
  }
}

export function renderCircuit3D(view, circuit, data) {
  const components = new Map(circuit.components.map(part => [part.id, part]));
  const connected = new Set();
  for (const wire of circuit.wires) {
    const route = data.routes.get(wire.id);
    if (!route || route.length < 2) continue;
    const color = patchColor(wire, components);
    const node = view.node(`cable:${wire.id}`, group => {
      view.place(group, 0, 0);
      group.userData.mesh = wireMesh(view, group, 3.2, color, cablePoints(route));
      group.userData.route = route;
      group.userData.labWireId = wire.id;
    });
    node.userData.labWireId = wire.id;
    const selected = wire.id === circuit.selectedWireId || wire.id === circuit.hoverWireId;
    node.userData.mesh.material = view.material(selected ? '#ffd093' : color, .42, .05);
    if (node.userData.route !== route) {
      view.setPath(node.userData.mesh, cablePoints(route), 3.2);
      node.userData.route = route;
    }
    for (const endpoint of [wire.from, wire.to]) connected.add(`${endpoint.compId}:${endpoint.pin}`);
    const current = circuit.solution.wireCurrents.get(wire.id) ?? 0;
    updateFlow(view, node, route, circuit.phase, circuit.showFlow && Math.abs(current) >= .005 ? current : 0);
  }

  if (circuit.wireStart) {
    const comp = components.get(circuit.wireStart.compId);
    const hovered = circuit.hoverPin && components.get(circuit.hoverPin.compId);
    if (comp) {
      const from = data.pinPosition(comp, circuit.wireStart.pin);
      const to = hovered ? data.pinPosition(hovered, circuit.hoverPin.pin) : circuit.pointerPos;
      if (Math.hypot(to.x - from.x, to.y - from.y) > 1) {
        const route = [from, { x: from.x + (from.x - comp.x) * .48, y: from.y + (from.y - comp.y) * .48 }, to];
        const node = view.node('cable:preview', group => {
          view.place(group, 0, 0);
          group.userData.mesh = wireMesh(view, group, 2.1, '#efc684', cablePoints(route));
          group.userData.end = `${from.x}:${from.y}:${to.x}:${to.y}`;
        });
        const end = `${from.x}:${from.y}:${to.x}:${to.y}`;
        if (end !== node.userData.end) {
          view.setPath(node.userData.mesh, cablePoints(route), 2.1);
          node.userData.end = end;
        }
      }
    }
  }

  for (const comp of circuit.components) positionCircuitPart(view, circuit, data, comp, connected);
}

function makeOpticalMountBase(view, group, width = 34, depth = 34) {
  const polymer = view.material('#222d34', .68, .12);
  const steel = view.material('#95a6ad', .34, .76);
  roundedBase(view, group, width, 4.5, depth, 3.5, polymer, 0, 2.25, 0);
  view.cylinder(group, 4.8, 5.8, Y_BEAM - 18, steel, 0, (Y_BEAM - 18) / 2 + 4, 0);
  view.cylinder(group, 7.2, 7.2, 4, polymer, 0, 6.2, 0);
  metalScrew(view, group, -width * .32, 4.6, depth * .32, 1.6);
  metalScrew(view, group, width * .32, 4.6, -depth * .32, 1.6);
}

function buildOpticalElement(view, group, el) {
  const steel = view.material('#97a8b0', .32, .78);
  const housingMat = view.material('#25343f', .54, .32);
  const brass = view.material('#b8924f', .31, .75);
  const halfLen = Math.max(20, el.halfLen || 60);

  if (OPTICAL_SOURCES.includes(el.type)) {
    makeOpticalMountBase(view, group, 46, 38);
    const bodyCol = el.type === 'white' ? '#586770' : '#294c6d';
    roundedBase(view, group, 44, 24, 30, 3.5, view.material(bodyCol, .44, .48), -3, Y_BEAM - 12, 0);
    const barrelOffsets = el.type === 'laser3' ? [-20, 0, 20] : [0];
    const glowColor = el.type === 'white' ? '#ffecb4' : '#fb7185';
    const emitterMat = new view.THREE.MeshBasicMaterial({ color: glowColor, toneMapped: false });
    for (const zOff of barrelOffsets) {
      const barrel = view.cylinder(group, 4.2, 4.6, 16, steel, 19, Y_BEAM, zOff);
      barrel.rotation.z = -Math.PI / 2;
      const tip = view.cylinder(group, 3.0, 3.0, 2.2, emitterMat, 27.5, Y_BEAM, zOff);
      tip.rotation.z = -Math.PI / 2;
      tip.castShadow = false;
    }
    if (el.type === 'laser3') {
      view.box(group, 10, 12, 48, housingMat, 13, Y_BEAM, 0);
    }
    group.userData.selection = selectionBase(view, group, 58, el.type === 'laser3' ? 54 : 42);
    return;
  }

  if (el.type === 'convex' || el.type === 'concave') {
    makeOpticalMountBase(view, group, 26, Math.min(44, halfLen * .9));
    const glassMat = opticalGlass(view, 10, el.type === 'convex' ? '#c8ecff' : '#d2e8ff');
    const span = halfLen * 2;
    const h = 44;
    if (el.type === 'convex') {
      const shape = new view.THREE.Shape();
      shape.moveTo(0, -halfLen);
      shape.quadraticCurveTo(13, 0, 0, halfLen);
      shape.quadraticCurveTo(-13, 0, 0, -halfLen);
      const geom = new view.THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelSize: .8, bevelThickness: .8, bevelSegments: 2, curveSegments: 16 });
      geom.rotateX(Math.PI / 2);
      geom.translate(0, Y_BEAM + h / 2, 0);
      addMesh(view, group, geom, glassMat).castShadow = false;
    } else {
      const shape = new view.THREE.Shape();
      shape.moveTo(-8, -halfLen);
      shape.lineTo(8, -halfLen);
      shape.quadraticCurveTo(2.5, 0, 8, halfLen);
      shape.lineTo(-8, halfLen);
      shape.quadraticCurveTo(-2.5, 0, -8, -halfLen);
      const geom = new view.THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelSize: .7, bevelThickness: .7, bevelSegments: 2, curveSegments: 16 });
      geom.rotateX(Math.PI / 2);
      geom.translate(0, Y_BEAM + h / 2, 0);
      addMesh(view, group, geom, glassMat).castShadow = false;
    }
    view.box(group, 10, 4, span + 8, brass, 0, Y_BEAM - h / 2 - 2, 0);
    view.box(group, 10, 4, span + 8, brass, 0, Y_BEAM + h / 2 + 2, 0);
    group.userData.selection = selectionBase(view, group, 34, span + 12);
    return;
  }

  if (el.type === 'mirror_flat') {
    makeOpticalMountBase(view, group, 26, Math.min(44, halfLen * .9));
    const span = halfLen * 2;
    const mirrorMat = view.material('#e6f4ff', .05, .96);
    view.box(group, 4, 46, span, housingMat, -2.5, Y_BEAM, 0);
    view.box(group, 2, 44, span - 2, mirrorMat, 0.5, Y_BEAM, 0);
    group.userData.selection = selectionBase(view, group, 28, span + 10);
    return;
  }

  if (el.type === 'mirror_concave') {
    makeOpticalMountBase(view, group, 30, Math.min(48, halfLen * .9));
    const f = Math.max(40, Math.abs(el.f || 110));
    const R = 2 * f;
    const maxA = Math.min(Math.asin(Math.min(.92, Math.max(.1, halfLen / R))), .78);
    const segs = 20;
    const shape = new view.THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const a = -maxA + (2 * maxA * i) / segs;
      const x = -R + R * Math.cos(a);
      const z = R * Math.sin(a);
      if (i === 0) shape.moveTo(x, z);
      else shape.lineTo(x, z);
    }
    for (let i = segs; i >= 0; i--) {
      const a = -maxA + (2 * maxA * i) / segs;
      const x = -R + (R + 6) * Math.cos(a);
      const z = (R + 6) * Math.sin(a);
      shape.lineTo(x, z);
    }
    shape.closePath();
    const geom = new view.THREE.ExtrudeGeometry(shape, { depth: 44, bevelEnabled: false, curveSegments: 16 });
    geom.rotateX(Math.PI / 2);
    geom.translate(0, Y_BEAM + 22, 0);
    addMesh(view, group, geom, view.material('#dbeafe', .08, .94));
    group.userData.selection = selectionBase(view, group, 44, halfLen * 2 + 10);
    return;
  }

  if (el.type === 'prism') {
    makeOpticalMountBase(view, group, 36, 36);
    const shape = new view.THREE.Shape();
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3;
      const px = Math.cos(a) * halfLen;
      const pz = Math.sin(a) * halfLen;
      if (i === 0) shape.moveTo(px, pz);
      else shape.lineTo(px, pz);
    }
    shape.closePath();
    const geom = new view.THREE.ExtrudeGeometry(shape, { depth: 46, bevelEnabled: true, bevelSize: .8, bevelThickness: .8, bevelSegments: 2 });
    geom.rotateX(Math.PI / 2);
    geom.translate(0, Y_BEAM + 23, 0);
    addMesh(view, group, geom, opticalGlass(view, 18, '#d9f2ff')).castShadow = false;
    group.userData.selection = selectionBase(view, group, halfLen * 2 + 8, halfLen * 2 + 8);
    return;
  }

  if (el.type === 'slab') {
    makeOpticalMountBase(view, group, 38, Math.min(48, halfLen * .9));
    const span = halfLen * 2;
    view.box(group, 38, 44, span, opticalGlass(view, 18, '#cceeff'), 0, Y_BEAM, 0).castShadow = false;
    view.box(group, 40, 3, span + 2, steel, 0, Y_BEAM - 23.5, 0);
    group.userData.selection = selectionBase(view, group, 46, span + 10);
    return;
  }

  // blocker or screen
  makeOpticalMountBase(view, group, 26, Math.min(48, halfLen * .9));
  const span = halfLen * 2;
  const isScreen = el.type === 'screen';
  view.box(group, 6, 48, span, isScreen ? view.material('#edf2f7', .72, .05) : view.material('#161e24', .86, .08), 0, Y_BEAM, 0);
  view.box(group, 8, 4, span + 6, isScreen ? steel : housingMat, 0, Y_BEAM - 25, 0);
  group.userData.selection = selectionBase(view, group, 24, span + 10);
}

export function renderOptics3D(view, state, data) {
  view.node('optics:axis', group => {
    const axisMat = new view.THREE.MeshBasicMaterial({ color: '#47657a', transparent: true, opacity: .45 });
    view.box(group, 880, 1, 1.5, axisMat, 0, 2.5, 0).castShadow = false;
  });

  for (const el of state.elements) {
    const fKey = Math.round(el.f || 0);
    const hKey = Math.round(el.halfLen || 0);
    const group = view.node(`optics:el:${el.id}:${el.type}:${hKey}:${fKey}`, node => buildOpticalElement(view, node, el));
    view.place(group, el.x, el.y);
    group.rotation.y = -((el.angle ?? 0) * Math.PI) / 180;
    group.userData.labPoint = { x: el.x, y: el.y };
    if (group.userData.selection) group.userData.selection.visible = el.id === state.selectedId;
  }

  const rays = data?.rays || [];
  const { THREE } = view;
  const upAxis = new THREE.Vector3(0, 1, 0);
  rays.forEach((seg, index) => {
    if (!seg?.pts || seg.pts.length < 2) return;
    const pts3 = seg.pts.map(p => view.world(p.x, p.y, Y_BEAM));
    const sig = `${seg.color}:${pts3.map(p => p.map(v => v.toFixed(1)).join(',')).join(';')}`;
    const node = view.node(`optics:ray:${index}`, group => {
      group.userData.legs = new THREE.Group();
      group.add(group.userData.legs);
      group.userData.mat = new THREE.MeshBasicMaterial({ color: seg.color || '#fb7185', toneMapped: false });
      const spotMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
      group.userData.spot = addMesh(view, group, new THREE.SphereGeometry(4.2, 12, 8), spotMat, 0, 0, 0);
      group.userData.spot.castShadow = false;
      group.userData.sig = '';
    });
    node.userData.mat.color.set(seg.color || '#fb7185');
    if (node.userData.sig !== sig) {
      node.userData.sig = sig;
      const legs = node.userData.legs;
      while (legs.children.length) {
        const child = legs.children.pop();
        child.geometry.dispose();
      }
      for (let i = 1; i < pts3.length; i++) {
        const a = new THREE.Vector3(...pts3[i - 1]);
        const b = new THREE.Vector3(...pts3[i]);
        const dir = b.clone().sub(a);
        const len = dir.length();
        if (len < 0.5) continue;
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, len, 8, 1, true), node.userData.mat);
        beam.position.copy(a).addScaledVector(dir, 0.5);
        beam.quaternion.setFromUnitVectors(upAxis, dir.normalize());
        beam.castShadow = false;
        legs.add(beam);
      }
    }
    const last = pts3.at(-1);
    node.userData.spot.visible = Boolean(seg.screenHit);
    if (seg.screenHit) {
      node.userData.spot.position.set(last[0], last[1], last[2]);
      node.userData.spot.material.color.set(seg.color || '#ffffff');
    }
  });
}
