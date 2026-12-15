// Geometry for the classical benches. Positions, dimensions and measurements
// are read from the existing experiment state in workshop coordinates.
const radians = degrees => degrees * Math.PI / 180;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const STEEL = '#9daeb7';
const DARK_STEEL = '#364652';
const GRAPHITE = '#263340';
const BRASS = '#a88044';
const SELECTED = '#ffcc71';

function equip(view, key, item, build, selected = false) {
  const group = view.node(key, build);
  view.place(group, item.x, item.y);
  const point = group.userData.labPoint ??= {x: 0, y: 0};
  point.x = item.x;
  point.y = item.y;
  if (group.userData.cursor) group.userData.cursor.visible = selected;
  return group;
}

function screw(view, parent, x, y, z, facing = 'up', radius = 3) {
  const metal = view.material('#bcc6c8', .35, .9);
  const slot = view.material('#313a44', .52, .5);
  const group = new view.THREE.Group();
  parent.add(group);
  group.position.set(x, y, z);
  if (facing === 'front') group.rotation.x = Math.PI / 2;
  view.cylinder(group, radius * .8, radius, 1.6, metal);
  view.box(group, radius * 1.2, .35, .65, slot, 0, .9, 0).rotation.y = Math.PI / 6;
  return group;
}

function selectionBox(view, group, width, height, depth, y = 0) {
  const { THREE } = view;
  const mesh = new THREE.BoxGeometry(width, height, depth);
  const edges = new THREE.EdgesGeometry(mesh);
  mesh.dispose();
  const outline = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({
    color: SELECTED, transparent: true, opacity: .82,
  }));
  outline.position.y = y;
  outline.visible = false;
  group.add(outline);
  group.userData.cursor = outline;
}

function vector(view, group, color, radius = 1.8) {
  const { THREE } = view;
  const material = new THREE.MeshBasicMaterial({ color });
  const root = new THREE.Group();
  const shaft = view.cylinder(root, radius, radius, 1, material);
  const head = view.cylinder(root, 0, radius * 2.5, 1, material);
  group.add(root);
  return {root, shaft, head};
}

function pointVector(view, arrow, start, end, maxHead = 13) {
  const { root, shaft, head } = arrow;
  const dx = end[0] - start[0], dy = end[1] - start[1], dz = end[2] - start[2];
  const length = Math.hypot(dx, dy, dz);
  root.visible = length > 4;
  if (!root.visible) return;
  root.position.set(...start);
  root.quaternion.setFromUnitVectors(new view.THREE.Vector3(0, 1, 0), new view.THREE.Vector3(dx / length, dy / length, dz / length));
  const headLength = Math.min(maxHead, length * .31);
  shaft.scale.y = length - headLength;
  shaft.position.y = shaft.scale.y / 2;
  head.scale.y = headLength;
  head.position.y = length - headLength / 2;
}

function makeRail(view, group) {
  const steel = view.material(STEEL, .37, .8);
  const anodized = view.material('#677b86', .52, .68);
  const rubber = view.material('#202830', .89);
  view.box(group, 866, 10, 96, anodized, 0, -5);
  view.box(group, 863, 2, 84, steel, 0, -1);
  view.box(group, 856, 2, 7, rubber, 0, -.8, -32);
  view.box(group, 856, 2, 7, rubber, 0, -.8, 32);
  view.box(group, 858, 10, 1.4, rubber, 0, -5, 48);
  const mark = view.material('#dfe9e6', .6);
  for (let x = 40; x <= 880; x += 20) {
    const isInteger = x % 40 === 0;
    view.box(group, 1.1, .4, isInteger ? 7 : 3.5, mark, x - 450, .4, 39);
    if (x % 80 === 0) view.label(group, String(x / 40), 16, 10, x - 450, -.4, 45);
  }
  for (const x of [-413, 413]) for (const z of [-30, 29]) screw(view, group, x, .5, z, 'up', 3.6);
  view.label(group, 'm', 11, 8, -418, .2, 42);
}

function makeRamp(view, group, width, height) {
  const { THREE } = view;
  const steel = view.material(STEEL, .34, .83);
  const dark = view.material('#44525b', .61, .66);
  const pad = view.material('#2c3944', .8, .15);
  const profile = new THREE.Shape();
  profile.moveTo(0, 0);
  profile.lineTo(0, height);
  profile.lineTo(width, 0);
  profile.closePath();
  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth: 54, bevelEnabled: true, bevelSize: 1.1, bevelThickness: 1.3, bevelSegments: 2, steps: 1,
  });
  const body = new THREE.Mesh(geometry, dark);
  body.position.z = -27;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const length = Math.hypot(width, height);
  const angle = Math.atan2(height, width);
  view.box(group, length, 5.4, 62, steel, width / 2, height / 2, 0).rotation.z = -angle;
  view.box(group, length - 5, 1.7, 42, pad, width / 2, height / 2 + 3, 0).rotation.z = -angle;
  for (const z of [-30, 30]) {
    view.box(group, width, 5, 5, steel, width / 2, 3, z);
    view.box(group, 5, height, 5, steel, 2, height / 2, z);
    view.box(group, length, 3.2, 3, steel, width / 2, height / 2 - 2, z).rotation.z = -angle;
    for (const ratio of [.27, .52, .75]) {
      const y = Math.max(10, height * (1 - ratio) - 16);
      view.box(group, 3.5, y, 2, steel, width * ratio, y / 2 + 3, z).rotation.z = -.19;
    }
  }
  for (const [x,y] of [[11, 11], [width - 16, 7], [8, height - 15]]) screw(view, group, x, y, 29, 'front', 3);
  group.userData.readout = view.label(group, '', 94, 17, Math.min(72,width*.25), 17, 30, 'front');
  selectionBox(view, group, 18, 18, 18, 12);
  group.userData.cursor.position.set(12, 13, 30);
}

function makeCart(view, group, color) {
  const body = view.material(color, .36, .54);
  const silver = view.material('#b2c1c5', .37, .82);
  const dark = view.material('#27363b', .86);
  view.box(group, 39, 33, 48, body, 0, 1.5);
  view.box(group, 33, 4, 40, silver, 0, 19);
  view.box(group, 39, 4, 46, dark, 0, -18);
  for (const x of [-14, 14]) {
    for (const z of [-17,17]) screw(view, group, x, 21, z, 'up', 2.4);
    view.cylinder(group, 3, 3, 9, silver, x, -1, 24).rotation.x = Math.PI / 2;
  }
  group.userData.name = view.label(group, '', 29, 12, 0, 8, 24.2, 'front');
  selectionBox(view, group, 42, 43, 52);
}

function makeSpring(view, group) {
  const steel = view.material('#b4c5cb', .31, .9);
  const support = view.material(DARK_STEEL, .69, .54);
  view.box(group, 13, 29, 34, support, 0, -9);
  view.cylinder(group, 7.5, 7.5, 11, steel, 0, 0, 2).rotation.x = Math.PI / 2;
  const coil = new view.THREE.Group();
  group.add(coil);
  const points = [[0, 0, 0], [7, 0, 0]];
  for (let i = 0; i <= 130; i++) {
    const phase = i * Math.PI * 2 / 13;
    points.push([10 + i * 90 / 130, Math.cos(phase) * 8, Math.sin(phase) * 8]);
  }
  points.push([103, 0, 0], [110, 0, 0]);
  view.path(coil, points, 1.55, steel);
  group.userData.coil = coil;
  selectionBox(view, group, 17, 31, 39, -8);
}

function orientSegment(view, mesh, start, end) {
  const dx = end[0] - start[0], dy = end[1] - start[1], dz = end[2] - start[2];
  const len = Math.hypot(dx, dy, dz);
  mesh.visible = len > 1;
  if (!mesh.visible) return;
  mesh.position.set((start[0] + end[0]) * 0.5, (start[1] + end[1]) * 0.5, (start[2] + end[2]) * 0.5);
  mesh.scale.set(1, len, 1);
  mesh.quaternion.setFromUnitVectors(
    new view.THREE.Vector3(0, 1, 0),
    new view.THREE.Vector3(dx / len, dy / len, dz / len)
  );
}

function makePulley(view, group, radius, dual) {
  const { THREE } = view;
  const steel = view.material(STEEL, .32, .84);
  const dark = view.material(DARK_STEEL, .64, .52);
  const brass = view.material(BRASS, .3, .8);
  const ropeMat = view.material('#e6d2a2', .78, .08);
  const r = Math.max(8, radius || 18);
  if (dual) {
    view.box(group, r * 2.4, 7, 36, dark, 0, r + 20, 0);
    for (const sx of [-r * 0.85, r * 0.85]) screw(view, group, sx, r + 24, 10, 'up', 2.4);
    for (const sz of [-11, 11]) view.box(group, 9, r + 20, 4, steel, 0, (r + 20) * 0.5, sz);
    const disc = view.cylinder(group, r - 2.2, r - 2.2, 8, dark, 0, 0, 0);
    disc.rotation.x = Math.PI / 2;
    const groove = new THREE.Mesh(new THREE.TorusGeometry(r, 2.8, 12, 28), steel);
    groove.castShadow = true;
    group.add(groove);
    const hub = view.cylinder(group, Math.max(4, r * 0.34), Math.max(4, r * 0.34), 14, brass, 0, 0, 0);
    hub.rotation.x = Math.PI / 2;
    const axle = view.cylinder(group, 2.4, 2.4, 28, steel, 0, 0, 0);
    axle.rotation.x = Math.PI / 2;
    const topArc = new THREE.Mesh(new THREE.TorusGeometry(r, 1.85, 8, 24, Math.PI), ropeMat);
    group.add(topArc);
    group.userData.cordA = view.cylinder(group, 1.75, 1.75, 1, ropeMat, -r, -20, 0);
    group.userData.cordB = view.cylinder(group, 1.75, 1.75, 1, ropeMat, r, -20, 0);
    group.userData.readout = view.label(group, '', 84, 14, 0, r + 33, 14, 'front');
    selectionBox(view, group, r * 2 + 12, r * 2 + 30, 38, 8);
  } else {
    view.box(group, 46, 7, 34, dark, 0, 14, 0);
    for (const sx of [-15, 15]) screw(view, group, sx, 18, 9, 'up', 2.2);
    for (const sz of [-9, 9]) view.box(group, 10, 16, 4, steel, 0, 6, sz);
    const pivot = view.cylinder(group, 5.5, 5.5, 22, brass, 0, 0, 0);
    pivot.rotation.x = Math.PI / 2;
    const pin = view.cylinder(group, 2.4, 2.4, 26, steel, 0, 0, 0);
    pin.rotation.x = Math.PI / 2;
    group.userData.cordA = view.cylinder(group, 1.65, 1.65, 1, ropeMat, 0, -40, 0);
    group.userData.cordB = null;
    group.userData.readout = view.label(group, '', 78, 14, 0, 27, 14, 'front');
    selectionBox(view, group, 50, 32, 38, 6);
  }
}

export function renderMechanics3D(view, state, data) {
  view.node('mechanics:track', group => makeRail(view, group));
  for (const pulley of (state.pulleys || [])) {
    const a = state.blocks.find(item => item.id === pulley.blockAId);
    const b = pulley.blockBId != null ? state.blocks.find(item => item.id === pulley.blockBId) : null;
    const dual = Boolean(pulley.blockBId != null);
    const r = Math.max(8, pulley.radius || 18);
    const group = equip(view, `mechanics:pulley:${pulley.id}:${Math.round(r)}:${dual ? 2 : 1}`, pulley,
      node => makePulley(view, node, r, dual), pulley.id === state.selectedId);
    if (dual) {
      if (a) orientSegment(view, group.userData.cordA, [-r, 0, 0], [a.x - pulley.x, pulley.y - (a.y - (a.size || 36) * 0.45), 0]);
      else group.userData.cordA.visible = false;
      if (b && group.userData.cordB) orientSegment(view, group.userData.cordB, [r, 0, 0], [b.x - pulley.x, pulley.y - (b.y - (b.size || 36) * 0.45), 0]);
      else if (group.userData.cordB) group.userData.cordB.visible = false;
      const lenM = (pulley.ropeLen || 240) / 40;
      view.text(group.userData.readout, `Atwood · ${lenM.toFixed(1)} m`);
    } else {
      if (a) orientSegment(view, group.userData.cordA, [0, 0, 0], [a.x - pulley.x, pulley.y - a.y, 0]);
      else group.userData.cordA.visible = false;
      const lenPx = pulley.ropeLen || (a ? Math.hypot(a.x - pulley.x, a.y - pulley.y) : 160);
      view.text(group.userData.readout, `Sarkaç · ${(lenPx / 40).toFixed(1)} m`);
    }
  }
  for (const ramp of state.ramps) {
    const {x, y, width, angle, mu, id} = ramp;
    const height = width * Math.tan(radians(angle));
    const group = view.node(`mechanics:ramp:${id}:${width}:${angle}`, node => makeRamp(view, node, width, height));
    view.place(group, x, y);
    group.userData.labPoint = { x, y };
    // Use the pointer's projected coordinates along the face for ramp selection.
    group.userData.cursor.visible = id === state.selectedId;
    view.text(group.userData.readout, `${angle}°  /  μ ${mu.toFixed(2)}`);
  }
  for (const spring of state.springs) {
    const group = equip(view, `mechanics:spring:${spring.id}`, spring, node => makeSpring(view, node), spring.id === state.selectedId);
    const block = state.blocks.find(item => item.id === spring.attachedBlockId);
    const ex = block?.x ?? spring.x - spring.restLen;
    const ey = block?.y ?? spring.y;
    const dx = ex - spring.x, dy = spring.y - ey;
    group.userData.coil.rotation.z = Math.atan2(dy, dx);
    group.userData.coil.scale.x = Math.max(.06, Math.hypot(dx, dy) / 110);
  }
  for (const block of state.blocks) {
    const group = equip(view, `mechanics:block:${block.id}:${block.color}`, block,
      node => makeCart(view, node, block.color), state.selectedId === block.id);
    group.scale.setScalar(block.size / 40);
    const tilt = data?.blockAngle?.(block) ?? 0;
    group.rotation.z = -tilt;
    if (tilt > 0) {
      const lift = Math.min(1, tilt / 0.12) * 3.4;
      group.position.x += Math.sin(tilt) * lift;
      group.position.y += Math.cos(tilt) * lift;
    }
    view.text(group.userData.name, `${block.mass.toFixed(1)} kg`);
    const velocity = view.node(`mechanics:velocity:${block.id}`, node => {
      node.userData.arrow = vector(view, node, '#57d4ff', 1.7);
    });
    view.place(velocity, block.x, block.y, 29);
    pointVector(view, velocity.userData.arrow, [0, 0, 0], [block.vx * 14, -block.vy * 14, 0], 11);

    const trail = block.trail;
    if (trail?.length > 2) {
      const path = view.node(`mechanics:trail:${block.id}`, node => {
        const geometry = new view.THREE.BufferGeometry();
        geometry.setAttribute('position', new view.THREE.BufferAttribute(new Float32Array(180 * 3), 3));
        const material = new view.THREE.LineBasicMaterial({color:block.color, transparent:true, opacity:.54});
        node.add(new view.THREE.Line(geometry, material));
        node.children[0].frustumCulled = false;
      });
      const geometry = path.children[0].geometry;
      const positions = geometry.getAttribute('position');
      const floorY = 478;
      const count = Math.min(trail.length, positions.count);
      for (let i=0; i<count; i++) {
        const point = trail[trail.length - count + i];
        positions.setXYZ(i, point.x - 450, floorY - point.y, 27);
      }
      positions.needsUpdate = true;
      geometry.setDrawRange(0, count);
    }
  }
  for (const force of state.forces) {
    const angle = radians(force.angle);
    const length = clamp(force.mag * 1.4, 24, 130);
    const group = view.node(`mechanics:force:${force.id}`, node => {
      node.userData.arrow = vector(view, node, '#ff827c', 2.4);
      node.userData.label = view.label(node, '', 42, 15, 0, 0, 0, 'front');
    });
    group.userData.labPoint = { x: force.x, y: force.y };
    view.place(group, force.x, force.y, 43);
    const arrow = group.userData.arrow;
    const tint = state.selectedId === force.id ? SELECTED : '#ff827c';
    arrow.shaft.material.color.set(tint);
    const end = [Math.cos(angle) * length, -Math.sin(angle) * length, 0];
    pointVector(view, arrow, [0, 0, 0], end);
    group.userData.label.position.set(end[0] + 19, end[1] + 7, 3);
    view.text(group.userData.label, `F ${force.mag} N`);
  }
}

const WAVE_SURFACE_Y = 16;
const WAVE_SURFACE_BOUNDS = [30, 26, 870, 494];

function makeWaveTank(view, group) {
  const steel = view.material('#b5c3c5', .36, .82);
  const liner = view.material('#183c49', .46, .3);
  const rubber = view.material('#273540', .9);
  const anodized = view.material('#537582', .38, .75);
  view.box(group, 874, 13, 499, rubber, 0, 1);
  view.box(group, 862, 4, 485, liner, 0, 6);
  for (const z of [-246, 246]) {
    view.box(group, 872, 29, 13, anodized, 0, 15, z);
    view.box(group, 873, 3, 16, steel, 0, 31, z);
    for (const x of [-415, -230, 0, 230, 415]) screw(view, group, x, 33, z, 'up', 2.6);
  }
  for (const x of [-432, 432]) {
    view.box(group, 13, 29, 480, anodized, x, 15);
    view.box(group, 15, 3, 480, steel, x, 31);
  }
  view.box(group, 142, 13, 4, rubber, -318, 13, 255);
  view.label(group, 'DALGA TANKI', 113, 10, -318, 13, 258, 'front');
}

function makeWaveSurface(view, group) {
  const { THREE } = view;
  const [left, top, right, bottom] = WAVE_SURFACE_BOUNDS;
  const geometry = new THREE.PlaneGeometry(right - left, bottom - top, 110, 63);
  geometry.rotateX(-Math.PI / 2);
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3));
  const material = new THREE.MeshPhysicalMaterial({
    color: '#bde9f3', metalness: .33, roughness: .26, clearcoat: .88,
    clearcoatRoughness: .19, vertexColors: true, envMapIntensity: 1.12,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  group.add(mesh);
}

function waveSurface(view, field) {
  const group = view.node('waves:surface', node => makeWaveSurface(view, node));
  if (!field?.values || group.userData.field === field.values) return;
  group.userData.field = field.values;
  const geometry = group.children[0].geometry;
  const position = geometry.getAttribute('position');
  const color = geometry.getAttribute('color');
  const { width, height, values } = field;
  const rows = height - 1, cols = width - 1;
  for (let i = 0; i < position.count; i++) {
    const u = clamp(((position.getX(i) + 450) / 900) * width - .5, 0, cols);
    const v = clamp(((position.getZ(i) + 260) / 520) * height - .5, 0, rows);
    const x0 = Math.floor(u), x1 = Math.min(cols, x0 + 1);
    const y0 = Math.floor(v), y1 = Math.min(rows, y0 + 1);
    const tx = u - x0, ty = v - y0;
    const a = values[y0*width+x0]*(1-tx) + values[y0*width+x1]*tx;
    const b = values[y1*width+x0]*(1-tx) + values[y1*width+x1]*tx;
    const elevation = clamp(a * (1 - ty) + b * ty, -1.65, 1.65);
    const gloss = clamp((elevation + .4) * .21, -.07, .3);
    position.setY(i, WAVE_SURFACE_Y + elevation * 5.8);
    color.setXYZ(i, .061 + gloss * .46, .245 + gloss, .33 + gloss * 1.06);
  }
  position.needsUpdate = true;
  color.needsUpdate = true;
  geometry.computeVertexNormals();
}

function makeWaveSource(view, group) {
  const graphite = view.material('#24343d', .74, .24);
  const steel = view.material('#9aadb2', .36, .8);
  const brass = view.material(BRASS, .34, .82);
  const red = view.material('#ad4a31', .44, .43);
  const motor = view.cylinder(group, 13, 14, 30, graphite, 0, 65);
  motor.castShadow = true;
  view.cylinder(group, 14, 14, 4, steel, 0, 79);
  view.cylinder(group, 13, 13, 4, red, 0, 67);
  view.cylinder(group, 17, 17, 4, steel, 0, 51);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    view.cylinder(group, 1.2, 1.2, 16, steel, 12.3*Math.cos(a), 69, 12.3*Math.sin(a));
  }
  view.cylinder(group, 8, 8, 13, brass, 0, 45);
  const piston = new view.THREE.Group();
  group.add(piston);
  view.cylinder(piston, 2.8, 2.8, 35, steel, 0, 29);
  view.cylinder(piston, 5.5, 3.8, 4, brass, 0, 15.2);
  group.userData.piston = piston;
  group.userData.velArrow = vector(view, group, '#fbbf24', 1.6);
  group.userData.readout = view.label(group, '', 43, 14, 0, 18, 21, 'front');
  selectionBox(view, group, 37, 34, 37, 65);
}

function makeWaveZone(view, group, w, h) {
  const { THREE } = view;
  const slabMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8', opacity: .30, transparent: true, roughness: .22, metalness: .08, depthWrite: false,
  });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 9, h), slabMat);
  slab.position.y = 11.2;
  slab.renderOrder = 1;
  group.add(slab);
  const rimMat = new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: .82 });
  for (const sz of [-h / 2, h / 2]) view.box(group, w, 1.4, 2.4, rimMat, 0, WAVE_SURFACE_Y + 1.8, sz).castShadow = false;
  for (const sx of [-w / 2, w / 2]) view.box(group, 2.4, 1.4, h, rimMat, sx, WAVE_SURFACE_Y + 1.8, 0).castShadow = false;
  group.userData.readout = view.label(group, '', Math.min(92, Math.max(54, w * 0.72)), 14, 0, WAVE_SURFACE_Y + 3.2, -h * 0.5 + 14);
  group.userData.readout.userData.labNoPick = true;
  selectionBox(view, group, w + 4, 14, h + 4, 13.5);
}

function makeWaveProbe(view, group) {
  const amber = view.material('#ca803a', .47, .71);
  const steel = view.material(STEEL, .3, .83);
  const polymer = view.material('#35444b', .81);
  view.cylinder(group, 5.8, 5.8, 34, steel, 0, 33);
  view.cylinder(group, 13, 13, 10, polymer, 0, 53);
  view.cylinder(group, 9, 12, 8, amber, 0, 62);
  const tip = view.cylinder(group, 4.5, 2, 6, amber, 0, WAVE_SURFACE_Y);
  group.userData.tip = tip;
  group.userData.readout = view.label(group, '', 44, 14, 0, 52, 13, 'front');
}

export function renderWaves3D(view, state, data) {
  view.node('waves:tank', group => makeWaveTank(view, group));
  waveSurface(view, data.field);

  for (const zone of (state.zones || [])) {
    const zw = Math.max(20, zone.w || 120);
    const zh = Math.max(20, zone.h || 120);
    const cx = zone.x + zw * 0.5;
    const cy = zone.y + zh * 0.5;
    const group = view.node(`waves:zone:${zone.id}:${Math.round(zw)}:${Math.round(zh)}`, node => makeWaveZone(view, node, zw, zh));
    view.place(group, cx, cy);
    group.userData.labPoint = { x: cx, y: cy };
    group.userData.cursor.visible = zone.id === state.selectedId;
    view.text(group.userData.readout, `Sığ · n ${(zone.n || 1.45).toFixed(2)}`);
  }
  for (const [index, source] of state.sources.entries()) {
    const group = equip(view, `waves:source:${source.id}`, source, node => makeWaveSource(view, node), source.id === state.selectedId);
    const phase = radians(source.phaseDeg) - 2 * Math.PI * source.freq * state.t;
    group.userData.piston.position.y = Math.sin(phase) * source.amp * 4.5;
    if (group.userData.velArrow) {
      pointVector(view, group.userData.velArrow, [0, 82, 0], [(source.vx || 0) * 0.55, 82, (source.vy || 0) * 0.55], 10);
    }
    view.text(group.userData.readout, `S${index + 1} / ${source.freq.toFixed(1)} Hz`);
  }
  for (const barrier of state.barriers) {
    data.barrierSegments(barrier).forEach(({ax, ay, bx, by}, index) => {
      const segment = {x:(ax + bx) / 2, y:(ay + by) / 2};
      const length = Math.hypot(bx - ax, by - ay);
      const group = view.node(`waves:barrier:${barrier.id}:${index}`, node => {
        const steel = view.material('#91a5b0', .43, .8);
        const lining = view.material('#364c5c', .77, .35);
        view.box(node, 1, 27, 8, lining, 0, 15);
        view.box(node, 1, 4, 10, steel, 0, 30);
        view.box(node, 1, 1.4, 3, steel, 0, 13, 4.5);
        selectionBox(view, node, 1, 31, 13, 16);
      });
      view.place(group, segment.x, segment.y);
      group.userData.labPoint = { x: barrier.x, y: barrier.y };
      group.rotation.y = -Math.atan2(by - ay, bx - ax);
      group.scale.x = Math.max(length, 1);
      group.userData.cursor.visible = barrier.id === state.selectedId;
    });
  }
  const probe = equip(view, 'waves:probe', state.probe, node => makeWaveProbe(view, node));
  probe.userData.tip.position.y = WAVE_SURFACE_Y + clamp(state.probe.lastVal, -1.65, 1.65) * 5.8;
  view.text(probe.userData.readout, `u ${state.probe.lastVal.toFixed(2)}`);
}

function fieldMarker(view, group, type) {
  const steel = view.material(STEEL, .29, .8);
  const body = view.material(GRAPHITE, .75, .31);
  const brass = view.material(BRASS, .26, .75);
  if (type === 'magnet') {
    const south = view.material('#235b9b', .37, .54);
    const north = view.material('#bc4140', .39, .54);
    view.box(group, 87, 4, 35, steel, 0, 6);
    view.box(group, 40, 20, 31, south, -21, 18);
    view.box(group, 40, 20, 31, north, 21, 18);
    view.box(group, 3, 20, 31, steel, 0, 18);
    view.label(group, 'S', 18, 14, -25, 28.2, 0);
    view.label(group, 'N', 18, 14, 25, 28.2, 0);
    selectionBox(view, group, 93, 28, 40, 16);
    return;
  }
  if (type === 'coil') {
    const copper = view.material('#c26828', .32, .74);
    view.box(group, 80, 5, 36, body, 0, 5);
    const core = view.cylinder(group, 12, 12, 66, steel, 0, 21);
    core.rotation.z = Math.PI / 2;
    for (let x = -28; x <= 28; x += 8) {
      const turn = new view.THREE.Mesh(new view.THREE.TorusGeometry(14.5, 2.2, 8, 22), copper);
      turn.position.set(x, 21, 0);
      turn.rotation.y = Math.PI / 2;
      turn.castShadow = true;
      group.add(turn);
    }
    group.userData.readout = view.label(group, '', 54, 13, 0, 41, 0);
    selectionBox(view, group, 86, 40, 40, 20);
    return;
  }
  if (type === 'plate') {
    const pMat = view.material('#c04a42', .36, .62);
    view.box(group, 14, 5, 120, body, 0, 4);
    group.userData.plateBody = view.box(group, 8, 44, 114, pMat, 0, 28);
    group.userData.readout = view.label(group, '', 48, 13, 0, 54, 0);
    selectionBox(view, group, 26, 54, 126, 26);
    return;
  }
  const positive = type === 'charge_pos';
  view.cylinder(group, 25, 27, 7, body, 0, 3.5);
  view.cylinder(group, 21, 25, 3, steel, 0, 8);
  if (type === 'wire') {
    view.cylinder(group, 13, 15, 14, body, 0, 17);
    view.cylinder(group, 5, 5, 34, brass, 0, 39);
    view.cylinder(group, 7, 7, 5, steel, 0, 57);
    group.userData.state = view.label(group, '', 13, 13, 0, 59.7, 0);
    group.userData.readout = view.label(group, '', 39, 12, 0, 14, 24, 'front');
    selectionBox(view, group, 53, 58, 53, 30);
  } else {
    view.cylinder(group, 7, 9, 23, body, 0, 20);
    view.cylinder(group, 6, 6, 4, steel, 0, 29);
    const color = view.material(positive ? '#ad4a45' : '#2b5391', .23, .74);
    const sphere = new view.THREE.Mesh(new view.THREE.SphereGeometry(17, 36, 26), color);
    sphere.position.y = 45;
    sphere.castShadow = true;
    group.add(sphere);
    view.label(group, positive ? '+' : '−', 18, 14, 0, 63.2, 0);
    group.userData.readout = view.label(group, '', 44, 13, 0, 14, 25, 'front');
    selectionBox(view, group, 55, 62, 55, 32);
  }
}

function makeFieldProbe(view, group) {
  const { THREE } = view;
  const rim = view.material('#a99470', .3, .81);
  const face = view.material('#e6ddbe', .67, .06);
  const alum = view.material('#c5c8b6', .33, .75);
  const dark = view.material('#473b32', .79, .14);
  const red = view.material('#b64136', .45, .39);
  const cool = view.material('#577778', .49, .5);
  view.cylinder(group, 27, 30, 8, dark, 0, 5);
  view.cylinder(group, 27, 27, 5, rim, 0, 11);
  view.cylinder(group, 22.2, 22.2, 1, face, 0, 14);
  for (let tick = 0; tick < 24; tick++) {
    const angle = tick * Math.PI / 12;
    const mark = view.box(group, tick % 6 ? 2 : 4, .5, 1, dark, 19*Math.cos(angle), 14.8, 19*Math.sin(angle));
    mark.rotation.y = -angle;
  }
  const needle = new THREE.Group();
  group.add(needle);
  needle.position.y = 15.2;
  const forward = view.cylinder(needle, 0, 3, 15, red, 7.5, 0);
  forward.rotation.z = -Math.PI / 2;
  const tail = view.cylinder(needle, 0, 3, 14, cool, -7, 0);
  tail.rotation.z = Math.PI / 2;
  group.userData.needle = needle;
  view.cylinder(group, 2.3, 2.3, 1, alum, 0, 18);
  group.userData.readout = view.label(group, '', 56, 14, 0, 7, 28, 'front');
}

function fieldArrows(view, state, data) {
  const { THREE } = view;
  const group = view.node('fields:vector-matrix', node => {
    const mat = new THREE.MeshBasicMaterial({color:'#ffffff', transparent:true, opacity:.87});
    const shaft = new THREE.InstancedMesh(new THREE.CylinderGeometry(.68, .68, 1, 6), mat, 224);
    const head = new THREE.InstancedMesh(new THREE.ConeGeometry(2.1, 1, 7), mat, 224);
    shaft.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    head.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    shaft.frustumCulled = head.frustumCulled = false;
    node.add(shaft, head);
  });
  const key = JSON.stringify([data.magnetic, state.items]);
  if (group.userData.key === key) return;
  group.userData.key = key;
  const [shaft, head] = group.children;
  const pivot = new THREE.Object3D();
  const axis = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const low = new THREE.Color(data.magnetic ? '#337baa' : '#418b7a');
  const high = new THREE.Color(data.magnetic ? '#9ee4ff' : '#afffe2');
  let count = 0;
  for (let y = 42; y <= 486; y += 34) {
    for (let x = 49; x <= 857; x += 52) {
      if (state.items.some(item => Math.hypot(item.x - x, item.y - y) < 31)) continue;
      const field = data.sample(x, y);
      const [dx, dy, valid] = data.magnetic ? [field.bx, field.by, field.validB] : [field.ex, field.ey, field.validE];
      const magnitude = Math.hypot(dx,dy);
      const normalizedMag = data.magnetic ? magnitude * 1000 : magnitude;
      if (!valid || normalizedMag < .002) continue;
      const strength = clamp(Math.log1p(normalizedMag) / (data.magnetic ? 1.7 : 3.4), .15, 1);
      const length = 7 + strength * 22;
      direction.set(dx / magnitude, 0, dy / magnitude);
      pivot.quaternion.setFromUnitVectors(axis, direction);
      pivot.position.set(x-450, 3, y-260);
      pivot.scale.set(1, length - 5, 1);
      pivot.updateMatrix();
      shaft.setMatrixAt(count,pivot.matrix);
      pivot.position.addScaledVector(direction, length / 2);
      pivot.scale.set(1 + strength * .5, 6, 1 + strength * .5);
      pivot.updateMatrix();
      head.setMatrixAt(count,pivot.matrix);
      const color = low.clone().lerp(high,strength);
      shaft.setColorAt(count,color);
      head.setColorAt(count,color);
      count++;
    }
  }
  shaft.count = head.count = count;
  for (const mesh of [shaft, head]) {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
}

export function renderFields3D(view, state, data) {
  fieldArrows(view, state, data);
  for (const item of state.items) {
    const group = equip(view, `fields:item:${item.id}:${item.type}`, item,
      node => fieldMarker(view, node, item.type), item.id === state.selectedId);
    if (item.type === 'magnet' || item.type === 'coil' || item.type === 'plate') group.rotation.y = -radians(item.angle);
    if (group.userData.plateBody) {
      group.userData.plateBody.material = view.material((item.q ?? 5) >= 0 ? '#c04a42' : '#2b5391', .36, .62);
    }
    if (group.userData.readout) view.text(group.userData.readout, (item.type === 'wire' || item.type === 'coil')
      ? `I ${(item.current ?? 0).toFixed(1)} A` : `${(item.q ?? 0) >= 0 ? '+' : ''}${(item.q ?? 0).toFixed(1)} μC`);
    if (group.userData.state) view.text(group.userData.state, item.current >= 0 ? '⊙' : '⊗');
  }
  const probe = equip(view, 'fields:probe', state.probe, node => makeFieldProbe(view, node));
  const field = data.sample(state.probe.x, state.probe.y);
  const [x,y,mag,valid] = data.magnetic ? [field.bx,field.by,field.bmag,field.validB] : [field.ex,field.ey,field.emag,field.validE];
  probe.userData.needle.visible = valid && mag > 1e-12;
  probe.userData.needle.rotation.y = -Math.atan2(y,x);
  view.text(probe.userData.readout, valid ? data.magnetic ? `${(mag * 1000).toFixed(2)} μT` : `${mag.toFixed(2)} kN/C` : '—');
}

const FLUID_MATERIALS = {
  cork: { name: 'Mantar', color: '#c89b62', roughness: .84, metalness: .01, transparent: false },
  wood: { name: 'Ahşap', color: '#b45309', roughness: .72, metalness: .02, transparent: false },
  ice: { name: 'Buz', color: '#bae6fd', roughness: .16, metalness: .05, transparent: true, opacity: .78 },
  brick: { name: 'Tuğla', color: '#b94a36', roughness: .88, metalness: .02, transparent: false },
  aluminum: { name: 'Alüminyum', color: '#b4c2ca', roughness: .28, metalness: .84, transparent: false },
  iron: { name: 'Demir', color: '#536270', roughness: .42, metalness: .78, transparent: false },
  copper: { name: 'Bakır', color: '#d97745', roughness: .26, metalness: .88, transparent: false },
  gold: { name: 'Altın', color: '#eab308', roughness: .20, metalness: .92, transparent: false },
};

function makeFluidTank(view, group, tw, th, td) {
  const { THREE } = view;
  const steel = view.material(STEEL, .34, .82);
  const dark = view.material(GRAPHITE, .78, .25);
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd', opacity: .11, transparent: true, roughness: .12, metalness: .08,
    side: THREE.DoubleSide, depthWrite: false,
  });
  view.box(group, tw + 24, 10, td + 24, dark, 0, -th / 2 - 5, 0);
  view.box(group, tw + 12, 4, td + 12, steel, 0, -th / 2 - 1, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    view.box(group, 7, th + 6, 7, steel, sx * (tw / 2 + 2), 0, sz * (td / 2 + 2));
    view.box(group, tw + 10, 4, 6, steel, 0, th / 2 + 2, sz * (td / 2 + 2));
    view.box(group, 6, 4, td + 10, steel, sx * (tw / 2 + 2), th / 2 + 2, 0);
  }
  const walls = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), glassMat);
  walls.renderOrder = 3;
  group.add(walls);

  const liquidMat = new THREE.MeshStandardMaterial({
    color: '#3a98af', opacity: .28, transparent: true, roughness: .18, metalness: .06, depthWrite: false,
  });
  const liquid = new THREE.Mesh(new THREE.BoxGeometry(tw - 4, 1, td - 4), liquidMat);
  liquid.renderOrder = 1;
  group.add(liquid);

  const surfaceMat = new THREE.MeshStandardMaterial({
    color: '#7dd3fc', opacity: .45, transparent: true, roughness: .12, metalness: .1, side: THREE.DoubleSide, depthWrite: false,
  });
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(tw - 4, td - 4), surfaceMat);
  surface.rotation.x = -Math.PI / 2;
  surface.renderOrder = 2;
  group.add(surface);

  group.userData.header = view.label(group, '', 235, 22, 0, th / 2 + 22, 0, 'front');
  group.userData.liquid = liquid;
  group.userData.surface = surface;
  group.userData.th = th;
}

function makeFluidBlock(view, group, matKey) {
  const { THREE } = view;
  const spec = FLUID_MATERIALS[matKey] || FLUID_MATERIALS.iron;
  const mat = spec.transparent
    ? new THREE.MeshStandardMaterial({ color: spec.color, roughness: spec.roughness, metalness: spec.metalness, transparent: true, opacity: spec.opacity })
    : view.material(spec.color, spec.roughness, spec.metalness);
  const cube = view.box(group, 1, 1, 1, mat);
  cube.renderOrder = spec.transparent ? 2 : 0;
  group.userData.cube = cube;
  group.userData.label = view.label(group, '', 52, 20, 0, 0, 0, 'front');
  group.userData.label.renderOrder = 4;
  group.userData.arrowG = vector(view, group, '#f43f5e', 1.9);
  group.userData.arrowFk = vector(view, group, '#38bdf8', 1.9);
  selectionBox(view, group, 1, 1, 1);
}

function makeFluidProbe(view, group) {
  const amber = view.material('#f59e0b', .35, .65);
  const steel = view.material(STEEL, .3, .82);
  view.cylinder(group, 6.5, 4.5, 14, amber, 0, 0, 0);
  view.cylinder(group, 8, 8, 5, steel, 0, 8, 0);
  const cord = view.cylinder(group, 1.3, 1.3, 1, steel, 0, 0, 0);
  group.userData.cord = cord;
  group.userData.readout = view.label(group, '', 116, 20, -68, 0, 12, 'front');
  selectionBox(view, group, 20, 22, 20, 2);
}

export function renderFluids3D(view, state, data) {
  const { geometry: g, pressure, probe, liquid } = data;
  const tw = Math.max(120, g.tankRight - g.tankLeft);
  const th = Math.max(120, g.tankBottom - g.tankTop);
  const td = 148;
  const cx = (g.tankLeft + g.tankRight) / 2;
  const cy = (g.tankTop + g.tankBottom) / 2;

  const tank = view.node(`fluids:tank:${Math.round(tw)}:${Math.round(th)}`, group => makeFluidTank(view, group, tw, th, td));
  view.place(tank, cx, cy, 0);
  const liqH = Math.max(2, g.tankBottom - g.waterY);
  const bottomLocalY = -th / 2;
  tank.userData.liquid.scale.y = liqH;
  tank.userData.liquid.position.y = bottomLocalY + liqH / 2;
  tank.userData.liquid.material.color.set(liquid.color);
  tank.userData.surface.position.y = bottomLocalY + liqH;
  tank.userData.surface.material.color.set(liquid.color);
  const volumeL = 1000 * state.fluidMass / liquid.rho;
  view.text(tank.userData.header, `${liquid.name} · ${liquid.rho} kg/m³ · ${volumeL.toFixed(1)} L`);

  for (const b of state.blocks) {
    const group = equip(view, `fluids:block:${b.id}:${b.matKey}`, b, node => makeFluidBlock(view, node, b.matKey), b.id === state.selectedId);
    const sz = Math.max(14, b.size);
    group.userData.cube.scale.set(sz, sz, sz);
    group.userData.cursor.scale.set(sz + 5, sz + 5, sz + 5);
    group.userData.label.position.set(0, 0, sz / 2 + 2.5);
    const spec = FLUID_MATERIALS[b.matKey] || FLUID_MATERIALS.iron;
    view.text(group.userData.label, state.thermal ? `${spec.name} ${b.temp.toFixed(1)}°C` : spec.name);
    const forceScale = 76 / Math.max(40, b.weight, b.fk);
    const gLen = b.weight * forceScale;
    const fkLen = b.fk * forceScale;
    pointVector(view, group.userData.arrowG, [-sz * .22, 0, sz * .54], [-sz * .22, -gLen, sz * .54], 11);
    pointVector(view, group.userData.arrowFk, [sz * .22, 0, sz * .54], [sz * .22, fkLen, sz * .54], 11);
  }

  const probeGroup = equip(view, 'fluids:probe', probe, node => makeFluidProbe(view, node));
  probeGroup.position.z = 18;
  const cordH = Math.max(2, probe.y - g.waterY);
  probeGroup.userData.cord.scale.y = cordH;
  probeGroup.userData.cord.position.y = cordH / 2 + 10;
  view.text(probeGroup.userData.readout, `${pressure.depth.toFixed(2)} m · ${pressure.value.toFixed(2)} kPa`);
}
