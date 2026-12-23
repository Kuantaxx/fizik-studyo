import { playerCar, enamel } from './player_car.js';
import { stations } from './stations.js';
import { createTraffic } from './street_sim.js';
import { registerFieldStrings, t } from './field_i18n.js';

registerFieldStrings({
  'cargo.exploreOnly': ['Sandık görevi serbest keşifte açılır.', 'The crate task is available in free exploration.'],
  'cargo.walkFirst': ['Önce yaya moduna geç.', 'Switch to walking mode first.'],
  'cargo.approach': ['Sandık limanın önünde, 4 m yakınına gel.', 'The crate is in front of the harbour; move within 4 m.'],
  'cargo.delivered': [
    'Teslim edildi! Yatayda {horizM} m sabit yükseklikte taşındı · Yer çekimine karşı yatay iş W = 0 J (F ⊥ Δx), düşey kaldırma işi W = m·g·h = {work} J. Köprüde halat gerilmesini incele.',
    'Delivered! Carried {horizM} m horizontally at constant height · Horizontal work against gravity W = 0 J (F ⊥ Δx), vertical lifting work W = m·g·h = {work} J. Inspect cable tension at the bridge.'
  ],
  'cargo.lifted': [
    'Sandık kaldırıldı (m = 10 kg, h = 1 m) · Düşey iş W = m·g·h = {work} J. Sabit yükseklikte asma köprü girişine taşı.',
    'Crate lifted (m = 10 kg, h = 1 m) · Vertical work W = m·g·h = {work} J. Carry it at constant height to the suspension bridge entrance.'
  ],
  'cargo.dropped': ['Sandığı bıraktın.', 'You put the crate down.']
});
const PI = Math.PI;
const paint = [0xe45739, 0x1a968b, 0x39599e, 0xdb9229, 0xe9e9db, 0x206187, 0xb24d58, 0x254842];
const rubber = 0x1a202b,
  metal = 0xb9c6cd,
  glass = 0x132b3b;
function roundedBox(T) {
  const g = new T.BoxGeometry(1, 1, 1, 4, 4, 4);
  const p = g.attributes.position,
    n = g.attributes.normal;
  const v = new T.Vector3(),
    u = v.clone();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    u.copy(v).clampScalar(-0.37, 0.37);
    v.sub(u).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    u.addScaledVector(v, 0.13);
    p.setXYZ(i, u.x, u.y, u.z);
  }
  return g;
}
// Sweep chamfered sections along the wheelbase. Rounded shoulders taper at
// the nose and tail. The glazing narrows independently towards the roof.
function coachwork(T, sections) {
  const positions = [],
    indices = [];
  for (const [z, w, b, t] of sections) {
    const start = positions.length / 3;
    for (const [u, v] of [
      [-0.84, 0],
      [0.84, 0],
      [1, 0.18],
      [0.99, 0.71],
      [0.86, 0.94],
      [0.58, 1],
      [-0.58, 1],
      [-0.86, 0.94],
      [-0.99, 0.71],
      [-1, 0.18]
    ])
      positions.push(w * u, b + (t - b) * v, z);
    if (start)
      for (let j = 0; j < 10; j++) {
        const a = start + j,
          d = start + ((j + 1) % 10);
        indices.push(a - 10, d - 10, d, d, a, a - 10);
      }
  }
  const last = positions.length / 3 - 10;
  for (let j = 1; j < 9; j++) indices.push(0, j + 1, j, last, last + j, last + j + 1);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
export function createStreet(T, scene) {
  const updateCar = playerCar(T, scene);
  const traffic = createTraffic();
  const batches = [];
  function batch(g, count, material = new T.MeshStandardMaterial({ roughness: 0.68 })) {
    const mesh = new T.InstancedMesh(g, material, count);
    mesh.name = 'Kordon · ' + g.type;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0, new T.Color());
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
    const b = { mesh, n: 0, cap: count };
    batches.push(b);
    return b;
  }
  const box = batch(roundedBox(T), 1100, new T.MeshStandardMaterial({ metalness: 0.22, roughness: 0.4 }));
  const round = batch(new T.SphereGeometry(0.5, 10, 7), 2800);
  // Elliptical cross-sections follow the shoulders, collar, waist, jaw and brow.
  // Individual avatars reuse the same vertex buffers, animated in local space.
  function profile(rows) {
    const g = new T.CylinderGeometry(0.5, 0.5, 1, 16, rows.length - 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [y, w, d, offset] = rows[Math.round((p.getY(i) + 0.5) * (rows.length - 1))];
      p.setXYZ(i, w * p.getX(i), y, offset + d * p.getZ(i));
    }
    g.computeVertexNormals();
    return batch(g, 80);
  }
  const face = profile([
    [-0.15, 0.051, 0.071, -0.071],
    [-0.121, 0.136, 0.145, -0.039],
    [-0.078, 0.193, 0.197, -0.019],
    [-0.031, 0.217, 0.236, -0.007],
    [0.016, 0.214, 0.23, 0.003],
    [0.039, 0.222, 0.25, 0.004],
    [0.095, 0.21, 0.23, 0.005],
    [0.13, 0.143, 0.158, 0.007],
    [0.14, 0.052, 0.093, 0.012]
  ]);
  const shirt = profile([
    [-0.027, 0.404, 0.302, 0],
    [0.06, 0.397, 0.298, 0],
    [0.151, 0.357, 0.28, 0],
    [0.266, 0.382, 0.292, -0.01],
    [0.399, 0.457, 0.304, -0.013],
    [0.472, 0.477, 0.269, 0],
    [0.503, 0.402, 0.223, 0.003],
    [0.54, 0.182, 0.16, 0]
  ]);
  const tube = batch(new T.CylinderGeometry(0.42, 0.5, 1, 10), 1380);
  const tire = batch(new T.TorusGeometry(0.42, 0.08, 8, 20), 44);
  const lamp = batch(new T.SphereGeometry(0.5, 10, 6), 96, new T.MeshBasicMaterial());
  const body = batch(
    coachwork(T, [
      [-2.22, 0.77, 0.38, 0.79],
      [-2.11, 0.923, 0.31, 0.875],
      [-1.68, 0.96, 0.304, 0.98],
      [-0.82, 0.953, 0.29, 1.057],
      [0.66, 0.947, 0.29, 1.032],
      [1.79, 0.96, 0.31, 1.026],
      [2.13, 0.924, 0.32, 0.99],
      [2.21, 0.858, 0.413, 0.922]
    ]),
    9,
    enamel(T)
  );
  const canopy = batch(
    coachwork(T, [
      [-1.446, 0.83, 0.94, 1.006],
      [-0.59, 0.849, 0.933, 1.445],
      [-0.323, 0.858, 0.946, 1.49],
      [0.792, 0.86, 0.94, 1.473],
      [1.056, 0.853, 0.94, 1.393],
      [1.68, 0.832, 0.938, 0.994]
    ]),
    9,
    enamel(T, true)
  );
  const shade = batch(
    new T.CircleGeometry(0.5, 20),
    96,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.22, depthWrite: false })
  );
  const npcBeamData = new Uint8Array(32 * 32 * 4);
  for (let j = 0; j < 32; j++)
    for (let i = 0; i < 32; i++) {
      const u = (i - 15.5) / 15.5;
      const v = j / 31;
      const spread = 0.3 + 0.65 * v;
      const a = Math.exp(-((u / spread) ** 2) * 2.6) * Math.min(1, v * 5) * (1 - v) ** 1.65;
      const k = (j * 32 + i) * 4;
      npcBeamData[k] = 255;
      npcBeamData[k + 1] = 238;
      npcBeamData[k + 2] = 194;
      npcBeamData[k + 3] = Math.round(a * 255);
    }
  const npcBeamTex = new T.DataTexture(npcBeamData, 32, 32, T.RGBAFormat);
  npcBeamTex.colorSpace = T.SRGBColorSpace;
  npcBeamTex.magFilter = T.LinearFilter;
  npcBeamTex.needsUpdate = true;
  const npcBeamMat = new T.MeshBasicMaterial({
    map: npcBeamTex,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: T.AdditiveBlending
  });
  const npcBeamGeo = new T.PlaneGeometry(3.8, 12);
  npcBeamGeo.rotateX(-PI / 2);
  npcBeamGeo.translate(0, 0, -8.1);
  const npcBeam = batch(npcBeamGeo, 12, npcBeamMat);
  function shadow(y, w, d) {
    part(0, y, 0, w, d, 1, 0x0a1723, -PI / 2, 0, 0, shade);
  }
  const o = new T.Object3D(),
    pivot = new T.Object3D(),
    tint = new T.Color();
  const delta = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  function place(x, y, z, yaw) {
    pivot.position.set(x, y, z);
    pivot.rotation.y = yaw;
    pivot.updateMatrix();
  }
  function emit(b, color) {
    if (b.n >= b.cap) return;
    o.updateMatrix();
    o.matrix.premultiply(pivot.matrix);
    b.mesh.setMatrixAt(b.n, o.matrix);
    b.mesh.setColorAt(b.n++, tint.setHex(color));
  }
  function part(x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0, b = box) {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(rx, ry, rz, 'YXZ');
    emit(b, color);
  }
  function oval(x, y, z, w, h, d, color, tilt = 0) {
    part(x, y, z, w, h, d, color, tilt, 0, 0, round);
  }
  function limb(x, y, z, X, Y, Z, width, color) {
    delta.set(X - x, Y - y, Z - z);
    o.position.set((x + X) / 2, (y + Y) / 2, (z + Z) / 2);
    o.scale.set(width, delta.length() + width * 0.26, width);
    o.quaternion.setFromUnitVectors(up, delta.normalize());
    emit(tube, color);
  }
  const sides = [-1, 1];
  // Hub, tyre, rim and spokes rotate as a single assembly. One instance per
  // close wheel keeps the cost independent of the number of spokes.
  const vertices = [],
    indices = [],
    colors = [];
  function alloyPart(g, hex) {
    const start = vertices.length / 3;
    const c = new T.Color(hex);
    vertices.push(...g.attributes.position.array);
    for (const index of g.index.array) indices.push(index + start);
    for (let j = 0; j < g.attributes.position.count; j++) colors.push(c.r, c.g, c.b);
    g.dispose();
  }
  function disc(r, length, x, color) {
    alloyPart(new T.CylinderGeometry(r, r, length, 24).rotateZ(PI / 2).translate(x, 0, 0), color);
  }
  disc(0.314, 0.235, 0, 0x161b21);
  disc(0.231, 0.013, 0.119, 0x4d5359);
  disc(0.172, 0.01, 0.126, 0x262f34);
  disc(0.071, 0.043, 0.137, metal);
  disc(0.043, 0.012, 0.159, rubber);
  for (const [r, w, x, c] of [
    [0.303, 0.043, 0.079, 0x1e2229],
    [0.303, 0.043, -0.079, 0x1e2229],
    [0.224, 0.013, 0.128, metal],
    [0.269, 0.006, 0.116, 0x323841]
  ]) {
    alloyPart(new T.TorusGeometry(r, w, 6, 32).rotateY(PI / 2).translate(x, 0, 0), c);
  }
  disc(0.341, 0.158, 0, rubber);
  for (let i = 0; i < 5; i++) {
    const angle = i * PI * 0.4;
    for (const side of sides) {
      alloyPart(
        new T.BoxGeometry(0.021, 0.168, 0.023)
          .rotateX(side * 0.23)
          .translate(0.137, 0.135, side * 0.028)
          .rotateX(angle),
        metal
      );
    }
  }
  const wheelGeo = new T.BufferGeometry();
  wheelGeo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  wheelGeo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  wheelGeo.setIndex(indices);
  wheelGeo.computeVertexNormals();
  const machined = batch(
    wheelGeo,
    36,
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.42, roughness: 0.38 })
  );
  for (const b of [body, canopy, machined, shirt, face]) b.mesh.castShadow = b.mesh.receiveShadow = true;
  function person(id, color, phase, amount, near, vehicle = 0, wave = 0, carry = false) {
    const skin = [0xe7ab7c, 0x975940, 0xd59263, 0x734c38][id % 4];
    const hair = [0x3c251a, 0x211720, 0x774530][id % 3];
    const trousers = id % 2 ? 0x224568 : 0x303d4d;
    const bike = vehicle === 1,
      ride = vehicle > 0;
    const jacket = id < 100 && !ride && id % 3 === 1;
    // Mid-stance raises the pelvis. The lowest point is at double support.
    const stretch = Math.abs(Math.sin(phase));
    const hip = bike ? 1.05 : ride ? 1.15 : 0.99 - 0.043 * amount * stretch ** 2;
    const guide = id >= 100;
    const blink = !reducedMotion && (simTime + id * 0.83) % (3.2 + (id % 7) * 0.29) < 0.125;
    const z = bike ? 0.15 : 0;
    const headZ = ride ? -0.16 : -0.038;
    const head = hip + 0.698;
    const tilt = ride ? -0.36 : -0.052;
    part(0, hip, z, 1, 1, 1, color, tilt, 0, 0, shirt);
    oval(0, hip - 0.04, z, 0.384, 0.25, 0.282, trousers);
    limb(0, hip + 0.498, headZ * 0.78, 0, head - 0.065, headZ, 0.132, skin);
    part(0, head, headZ, 1, 1, 1, skin, 0, 0, 0, face);
    oval(0, head + 0.089, headZ + 0.025, 0.247, 0.158, 0.274, hair);
    if (near) {
      oval(0, head + 0.046, headZ + 0.089, 0.214, 0.204, 0.141, hair);
      oval(-0.034, head + 0.109, headZ - 0.071, 0.182, 0.085, 0.138, hair);
      if (!guide && !ride && id % 4 === 0) {
        // A curved visor and a button crown on the everyday cap.
        oval(0, head + 0.13, headZ, 0.272, 0.124, 0.303, color);
        oval(0, head + 0.089, headZ - 0.133, 0.253, 0.024, 0.178, color, -0.19);
        oval(0, head + 0.194, headZ, 0.025, 0.012, 0.025, rubber);
      } else if (id % 3 === 2) {
        oval(0, head - 0.02, headZ + 0.128, 0.245, 0.336, 0.112, hair);
        oval(0, head + 0.104, headZ + 0.161, 0.145, 0.158, 0.127, hair);
      }
      for (const s of sides) {
        if (blink) {
          oval(0.046 * s, head, headZ - 0.113, 0.049, 0.004, 0.011, hair);
        } else {
          oval(0.046 * s, head + 0.002, headZ - 0.113, 0.049, 0.021, 0.011, 0xffefe1);
          oval(0.046 * s, head + 0.002, headZ - 0.119, 0.017, 0.019, 0.009, 0x301b16);
        }
        limb(0.026 * s, head + 0.026, headZ - 0.119, 0.076 * s, head + 0.021, headZ - 0.095, 0.012, hair);
        oval(0.109 * s, head - 0.016, headZ, 0.032, 0.062, 0.04, skin);
        oval(0.106 * s, head + 0.056, headZ - 0.019, 0.033, 0.091, 0.104, hair);
      }
      oval(0, head - 0.025, headZ - 0.124, 0.038, 0.059, 0.042, skin, -0.28);
      if (ride || id >= 100) {
        oval(0, head + 0.146, headZ, 0.305, 0.177, 0.35, ride ? color : 0xffbd39);
        oval(0, head + 0.096, headZ - 0.094, 0.297, 0.032, 0.293, ride ? rubber : 0xffbd39);
        for (const side of sides)
          oval(0.072 * side, head + 0.177, headZ, 0.023, 0.091, 0.223, ride ? rubber : 0xf29218);
      }
      oval(0, head - 0.079, headZ - 0.118, 0.068, 0.014, 0.015, 0x914c42);
      if (id % 5 === 3) {
        for (const side of sides) oval(side * 0.05, head + 0.005, headZ - 0.121, 0.092, 0.053, 0.026, glass);
        limb(-0.03, head + 0.012, headZ - 0.125, 0.03, head + 0.012, headZ - 0.125, 0.011, rubber);
      }
      if (!ride) {
        oval(0, hip + 0.528, -0.022, 0.226, 0.058, 0.199, id >= 100 ? 0xf4f7ef : color);
        for (const side of sides) {
          oval(0.209 * side, hip + 0.427, -0.021, 0.164, 0.157, 0.191, color);
          if (id >= 100) limb(0.083 * side, hip + 0.526, -0.102, 0, hip + 0.366, -0.19, 0.017, rubber);
        }
      }
      if (jacket) {
        limb(0, hip + 0.503, -0.19, 0, hip + 0.03, -0.152, 0.022, metal);
        oval(0, hip + 0.501, 0.097, 0.502, 0.192, 0.211, color);
      }
      if (id % 4 === 2 && !ride && id < 100) {
        // Cross-body satchel with a strap wrapped over the shoulder.
        limb(0.182, hip + 0.497, -0.151, -0.197, hip + 0.053, -0.182, 0.044, 0x653d2c);
        part(-0.17, hip + 0.058, -0.164, 0.255, 0.204, 0.109, 0xa86839);
      } else if (id < 100 && id % 2 === 1) {
        for (const side of sides)
          limb(0.159 * side, hip + 0.481, -0.135, 0.172 * side, hip + 0.17, -0.129, 0.047, 0x243950);
        for (const side of sides) {
          limb(0.159 * side, hip + 0.481, -0.135, 0.159 * side, hip + 0.519, 0.051, 0.047, 0x243950);
          limb(0.172 * side, hip + 0.17, -0.129, 0.16 * side, hip + 0.17, 0.099, 0.043, 0x243950);
        }
        part(0, hip + 0.305, 0.173, 0.385, 0.49, 0.23, 0x243950);
        part(0, hip + 0.233, 0.285, 0.32, 0.21, 0.072, 0x456485);
      } else if (guide) {
        // Safety piping follows the torso. ID and pocket stand proud of the cloth.
        for (const side of sides) {
          limb(0.154 * side, hip + 0.472, -0.137, 0.134 * side, hip + 0.091, -0.113, 0.03, 0xffdc74);
          limb(0.154 * side, hip + 0.472, -0.137, 0.162 * side, hip + 0.505, 0.046, 0.031, 0xffdc74);
          limb(0.162 * side, hip + 0.505, 0.046, 0.137 * side, hip + 0.091, 0.101, 0.03, 0xffdc74);
        }
        oval(0, hip + 0.087, -0.006, 0.404, 0.051, 0.313, 0xffdc74);
        part(-0.103, hip + 0.212, -0.139, 0.093, 0.09, 0.027, 0x153b4b, 0, 0.32);
        part(-0.103, hip + 0.25, -0.157, 0.094, 0.026, 0.016, 0x98acb5, 0, 0.32);
        part(0, hip + 0.312, -0.19, 0.097, 0.125, 0.012, 0xf6f7f9);
        part(0, hip + 0.346, -0.198, 0.087, 0.032, 0.006, 0x194664);
        part(0, hip + 0.306, -0.198, 0.062, 0.016, 0.006, 0xb23735);
      }
    }
    for (const s of sides) {
      const swing = Math.sin(phase) * amount * s;
      // Stance foot moves backwards in body space at walking speed, so
      // it stays on the same paving stone. Recover with a lifted toe.
      const airborne = Math.max(0, -s * Math.cos(phase));
      const ankle = bike
        ? 0.39 + s * 0.17 * Math.sin(phase)
        : ride
          ? 0.28
          : 0.101 + amount * 0.146 * airborne ** 2;
      const footZ = bike
        ? -0.06 + s * 0.17 * Math.cos(phase)
        : ride
          ? s * 0.175
          : (amount * s * Math.asin(Math.sin(phase))) / 4.15;
      const leg = Math.hypot(hip - ankle, footZ - z);
      const bend = Math.sqrt(Math.max(0, 0.469 ** 2 - leg ** 2 / 4)) / leg;
      const kneeZ = bike ? -0.33 : (z + footZ) * 0.5 - (hip - ankle) * bend;
      const knee = (hip + ankle) * 0.5 + (bike ? 0.11 : (z - footZ) * bend);
      const x = 0.098 * s;
      limb(x, hip, z, x, knee, kneeZ, 0.175, trousers);
      limb(x, knee, kneeZ, x, ankle, footZ, 0.139, trousers);
      if (near) {
        oval(x, knee, kneeZ, 0.145, 0.165, 0.15, trousers);
        oval(x, ankle - 0.02, footZ - 0.065, 0.161, 0.147, 0.325, rubber);
        oval(x, ankle - 0.069, footZ - 0.066, 0.168, 0.058, 0.329, 0xe3ded2);
      }
      const greet = wave && s === 1;
      const elbowX = s * (greet ? 0.494 : 0.28),
        elbowY = hip + (greet ? 0.356 : 0.174),
        elbowZ = ride ? -0.24 : carry ? -0.18 : -swing * 0.15;
      const wristX = s * (greet ? 0.56 + 0.104 * Math.sin(wave) : 0.248);
      const wristY = greet
        ? hip + 0.71
        : ride
          ? 1.37
          : carry
            ? hip + 0.23
            : hip - 0.127 + 0.08 * Math.abs(swing);
      const wristZ = ride ? -0.573 : carry ? -0.5 : greet ? -0.25 : -swing * 0.335 - 0.09;
      limb(0.212 * s, hip + 0.423, headZ * 0.65, elbowX, elbowY, elbowZ, 0.153, color);
      limb(elbowX, elbowY, elbowZ, wristX, wristY, wristZ, jacket ? 0.138 : 0.113, jacket ? color : skin);
      if (near) {
        oval(wristX, wristY + (greet ? 0.034 : -0.034), wristZ, 0.086, 0.152, 0.088, skin);
        oval(wristX - 0.034 * s, wristY - 0.011, wristZ - 0.033, 0.041, 0.073, 0.043, skin);
        oval(elbowX, elbowY, elbowZ, 0.135, 0.141, 0.128, color);
        if (!jacket)
          limb(elbowX, elbowY, elbowZ, elbowX, elbowY + 0.046, elbowZ, 0.151, id >= 100 ? 0xffd767 : color);
        if (s === -1) oval(wristX, wristY + 0.055, wristZ, 0.117, 0.042, 0.128, rubber);
      }
    }
  }
  function wheel(x, y, z, d, roll, steer, near, thin = false) {
    if (near && !thin) {
      part(x, y, z, 1, 1, 1, 0xffffff, x > 0 ? roll : -roll, (x < 0 ? PI : 0) - steer, 0, machined);
      return;
    }
    part(x, y, z, d, d, thin ? d * 0.62 : d * 1.65, rubber, 0, PI / 2 - steer, roll, tire);
    if (!near) return;
    const w = thin ? 0.048 : 0.255;
    part(x, y, z, w, d * 0.64, d * 0.64, thin ? 0x425566 : metal, 0, -steer, 0, round);
    for (let k = 0; k < 3; k++)
      part(
        x,
        y,
        z,
        w + 0.025,
        d * 0.71,
        thin ? 0.017 : 0.047,
        thin ? metal : rubber,
        roll + (k * PI) / 3,
        -steer
      );
    oval(x, y, z, w + 0.053, 0.103, 0.103, metal);
  }
  function cycle(p) {
    const bike = p.vehicle === 1,
      d = bike ? 0.714 : 0.376;
    const rear = bike ? 0.654 : 0.55;
    for (const side of sides) {
      wheel(
        0,
        d / 2,
        side > 0 ? rear : -0.68,
        d,
        -p.distance / (d * 0.5),
        side < 0 ? p.steer : 0,
        true,
        true
      );
    }
    limb(0, d / 2, -0.68, 0, 1.37, -0.573, 0.073, metal);
    limb(-0.34, 1.37, -0.573, 0.34, 1.37, -0.573, 0.056, rubber);
    if (!bike) {
      part(0, 0.15, -0.05, 0.35, 0.112, 1.14, p.color);
      return;
    }
    limb(0, 0.36, rear, 0, 0.35, -0.06, 0.069, p.color);
    limb(0, 0.36, rear, 0, 0.884, 0.155, 0.063, p.color);
    limb(0, 0.35, -0.06, 0, 0.946, 0.158, 0.092, metal);
    limb(0, 0.35, -0.06, 0, 0.813, -0.626, 0.087, p.color);
    limb(0, 0.825, 0.15, 0, 0.895, -0.626, 0.071, p.color);
    oval(0, 0.946, 0.167, 0.274, 0.109, 0.35, rubber);
    for (const s of sides) {
      const y = 0.36 + s * 0.17 * Math.sin(p.distance / 0.37),
        z = -0.06 + s * 0.17 * Math.cos(p.distance / 0.37);
      limb(0, 0.36, -0.06, 0.121 * s, y, z, 0.046, metal);
      part(0.121 * s, y, z, 0.188, 0.055, 0.113, rubber);
    }
  }
  const chassis = new T.Object3D();
  function car(color, travel, steer, brake, near, npc, night = false) {
    const wagon = npc?.id % 3 === 1;
    const lift = wagon ? 1.118 : 1;
    const length = wagon ? 1.105 : 1;
    const base = wagon ? 0.147 : 0;
    const roof = 1.458 * lift;
    const indicator = npc && (npc.hazards > 0 || npc.toBend < 10) && simTime % 1 < 0.5;
    const spring = npc.suspension;
    shadow(0.09, 2.28, 4.92);
    if (night) part(0, 0.096, 0, 1, 1, 1, 0xffffff, 0, 0, 0, npcBeam);
    for (let i = 0; i < 4; i++) {
      wheel(
        i % 2 ? 0.909 : -0.909,
        0.354 + spring.wheels[i],
        i < 2 ? -1.39 : 1.39,
        0.708,
        -travel / 0.354,
        i < 2 ? steer : 0,
        near
      );
    }
    // Centre each compressed extent between its damaged boundaries. Only
    // the sprung coachwork and its trim inherit this batch-local transform.
    const [front, rear, left, right] = npc.damage;
    chassis.position.set((left.depth - right.depth) * 0.5, spring.heave, (front.depth - rear.depth) * 0.5);
    chassis.scale.set(1 - (left.depth + right.depth) / 1.92, 1, 1 - (front.depth + rear.depth) / 4.42);
    chassis.rotation.set(spring.pitch, 0, spring.roll, 'YXZ');
    chassis.updateMatrix();
    pivot.matrix.multiply(chassis.matrix);
    part(0, 0, 0, 1, 1, 1, color, 0, 0, 0, body);
    part(0, 0, base, 1, lift, length, glass, 0, 0, 0, canopy);
    part(0, roof, 0.144 + base, 1.445, 0.092, 1.475 * length, color);
    for (const s of sides) {
      const blink = indicator && (npc.hazards > 0 || s === -1);
      part(s * 0.63, 0.736, -2.18, 0.473, 0.118, 0.152, 0xfff1cb, 0, -s * 0.32, 0, lamp);
      part(s * 0.647, 0.773, 2.17, 0.526, 0.137, 0.159, brake ? 0xff1600 : 0x991022, 0, s * 0.19, 0, lamp);
      if (blink)
        for (const ax of sides)
          part(s * 0.813, 0.697, ax * 2.164, 0.127, 0.086, 0.121, 0xffa313, 0, 0, 0, lamp);
      if (!near) continue;
      for (const axle of sides) {
        part(s * 0.919, 0.729, axle * 1.4, 0.061, 0.052, 0.31, rubber);
        part(s * 0.7, 0.479, axle * 2.17, 0.22, 0.057, 0.057, axle < 0 ? 0xffeed2 : 0xc22229);
      }
      part(s * 0.837, 0.965, 0.03, 0.064, 0.021, 2.764, metal);
      part(s * 0.64, 0.43, 2.223, 0.26, 0.094, 0.022, metal);
      part(s * 0.64, 0.43, 2.24, 0.224, 0.064, 0.013, rubber);
      const X = 0.825 * s;
      limb(X, 1.017, -1.377, 0.696 * s, roof, -0.56, 0.069, color);
      limb(0.859 * s, 1.012, 0.153 + base, 0.728 * s, roof, 0.153 + base, 0.09, rubber);
      limb(X, 1.008, 1.624 * length + base, 0.711 * s, roof, 0.89 * length + base, 0.142, color);
      limb(0.87 * s, 1.033, -1.32, 0.877 * s, 1.03, 1.59 * length + base, 0.029, metal);
      if (wagon) part(0.613 * s, roof + 0.06, 0.31, 0.047, 0.056, 1.56, metal);
      part(0.941 * s, 0.437, 0, 0.072, 0.107, 2.06, rubber);
      part(0.95 * s, 0.687, 0.155, 0.018, 0.563, 0.018, rubber);
      part(0.984 * s, 1.095, -0.948, 0.275, 0.13, 0.211, color);
      part(1.019 * s, 1.097, -0.872, 0.167, 0.087, 0.073, glass);
      for (const z of [0, 1.07]) part(0.953 * s, 0.853, z, 0.041, 0.049, 0.206, metal);
      part(0.876 * s, 0.392, 2.063, 0.119, 0.055, 0.183, rubber);
    }
    if (near) {
      part(0, 0.584, -2.214, 1.082, 0.248, 0.066, rubber);
      for (let j = 0; j < 3; j++) part(0, 0.646 - j * 0.061, -2.252, 1.021, 0.013, 0.025, metal);
      part(0, 0.585, 2.208, 0.495, 0.154, 0.034, 0xf4eedf);
      part(-0.204, 0.585, 2.229, 0.041, 0.138, 0.016, 0x174798);
      part(0, 0.396, 2.14, 1.758, 0.155, 0.141, rubber);
      part(0, 0.4, -2.181, 1.591, 0.067, 0.112, metal);
      part(0, 0.885, 2.21, 0.71, 0.034, 0.028, brake ? 0xff1600 : 0x991022, 0, 0, 0, lamp);
    }
  }
  const port = stations.find((s) => s.id === 'port');
  const bridge = stations.find((s) => s.id === 'bridge');
  const crate = { x: port.x + 2, z: port.z + 14, held: false, delivered: false };
  let lessonMode = false,
    reducedMotion = false;
  function toggleCargo(rig, gravity = 10) {
    if (lessonMode) return t('cargo.exploreOnly');
    const { pos, vehicle } = rig.getPlayer();
    if (vehicle) return t('cargo.walkFirst');
    if (Math.hypot(pos.x - crate.x, pos.z - crate.z) > 4 && !crate.held) return t('cargo.approach');
    crate.held = !crate.held;
    const g = Number(gravity) || 10;
    const work = Math.round(10 * g * 1.0);
    if (!crate.held && Math.hypot(crate.x - bridge.x, crate.z - (bridge.z + 14)) <= 5) {
      crate.delivered = true;
      const horizM = Math.round(Math.hypot(bridge.x - (port.x + 2), bridge.z - port.z));
      return t('cargo.delivered', { horizM, work });
    }
    return crate.held ? t('cargo.lifted', { work }) : t('cargo.dropped');
  }
  const strides = new WeakMap();
  const obstacles = [];
  let n = 0,
    simTime = 0;
  function onImpact(nx, nz, speed) {
    traffic.impact(this.car, this.offset, nx, nz, speed);
  }
  function obstacle(x, z, radius, vx = 0, vz = 0, car = null, offset = 0) {
    const a = (obstacles[n] ||= {});
    a.x = x;
    a.z = z;
    a.radius = radius;
    a.vx = vx;
    a.vz = vz;
    a.car = car;
    a.offset = offset;
    a.onImpact = car ? onImpact : null;
    n++;
  }
  const view = new T.Frustum(),
    projection = new T.Matrix4(),
    bounds = new T.Sphere();
  let cull = false;
  function inView(x, z, radius = 1.55) {
    if (!cull) return true;
    bounds.center.set(x, 4.2, z);
    bounds.radius = radius;
    return view.intersectsSphere(bounds);
  }
  // Older bundled Three versions upload the full attribute when ranges
  // are unavailable. For recent versions, upload just the active prefix.
  function upload(attribute, count) {
    if (attribute.addUpdateRange) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, count * attribute.itemSize);
    }
    attribute.needsUpdate = true;
  }
  function update(rig, t, dt, power, reduced, peers = [], camera, lesson = false, economical = false, night = false, rain = false) {
    lessonMode = lesson;
    reducedMotion = reduced;
    if (lesson) crate.held = false;
    cull = !!camera?.isCamera;
    if (cull) {
      camera.updateMatrixWorld();
      view.setFromProjectionMatrix(
        projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      );
    }
    for (const b of batches) b.n = 0;
    npcBeamMat.opacity = rain ? 0.46 : 0.32;
    const player = rig.getPlayer(),
      active = player.active ?? player.visible;
    const pos = camera?.position || player.pos;
    const detailRange = economical ? 32 : 52;
    const detail = (x, z) =>
      Math.abs(pos.x - x) < detailRange && Math.abs(pos.z - z) < detailRange && pos.y < 50;
    n = 0;
    if (!reduced) {
      simTime += dt;
      traffic.step(dt, active ? player : null, power);
    }
    updateCar(player, night, rain);
    if (player.visible) {
      place(player.pos.x, player.jump + 3.15, player.pos.z, player.yaw);
      if (player.vehicle === 3) {
        for (let i = 0; i < 4; i++) {
          const y = 0.354 + (player.suspension?.wheels[i] ?? 0);
          wheel(
            i % 2 ? 0.86 : -0.86,
            y,
            i < 2 ? -1.29 : 1.29,
            0.708,
            -player.distance / 0.354,
            i < 2 ? player.steer : 0,
            true
          );
        }
      } else {
        person(
          1,
          player.color,
          player.vehicle ? player.distance / 0.37 : player.phase,
          player.vehicle ? 0 : Math.min(1, Math.abs(player.speed) / 2),
          true,
          player.vehicle,
          0,
          crate.held
        );
        if (player.vehicle) cycle(player);
      }
    }
    if (crate.held) {
      crate.x = player.pos.x - 0.925 * Math.sin(player.yaw);
      crate.z = player.pos.z - 0.925 * Math.cos(player.yaw);
    }
    if (!lesson && inView(crate.x, crate.z)) {
      place(crate.x, crate.held ? 4.327 + player.jump : 3.62, crate.z, crate.held ? player.yaw : 0);
      part(0, 0, 0, 0.925, 0.925, 0.925, crate.delivered ? 0x40bb91 : 0xffad26);
      part(0, 0, 0, 0.119, 0.954, 0.954, 0x87432c);
    }
    for (const [i, s] of stations.entries()) {
      const x = s.x - 6,
        z = s.z + 13.5;
      obstacle(x, z, 0.38);
      if (!inView(x, z)) continue;
      const greet = active && Math.hypot(player.pos.x - x, player.pos.z - z) < 9;
      place(x, 3.15, z, greet ? Math.atan2(x - player.pos.x, z - player.pos.z) : PI);
      shadow(0.016, 0.69, 0.52);
      person(100 + i, paint[i % 3], 0, 0, detail(x, z), 0, greet && !reduced ? simTime * 5 : 0);
    }
    for (const peer of peers) {
      const [x, z] = peer.pos;

      const stride = (strides.get(peer.pos) || 0) + (peer.step || 0) * 4;
      strides.set(peer.pos, stride);
      if (!inView(x, z)) continue;
      place(x, 3.15, z, peer.yaw || 0);
      person(peer.number || 2, 0x7751cf, stride, Math.min(1, (peer.step || 0) * 20), detail(x, z));
    }
    for (const [i, p] of traffic.people.entries()) {
      obstacle(p.x, p.z, 0.38, p.vx || 0, p.vz || 0);
      if (!inView(p.x, p.z)) continue;
      const road = Math.abs(p.x - 221) < 5.5;
      const lift = road ? 0.119 : Math.max(0, 1 - Math.abs(Math.abs(p.x - 221) - 5.62) / 0.55) * 0.207;
      place(p.x, 3.15 + lift, p.z, p.yaw);
      shadow(0.017, 0.91, 0.68);
      person(
        i,
        paint[i % 8],
        p.phase,
        Math.min(1, p.pace / p.speed),
        detail(p.x, p.z),
        0,
        !reduced && p.state === 'greet' ? simTime * 7 : 0
      );
    }
    for (const s of sides) {
      const x = 221 + 5.74 * s,
        z = 28 + 5 * s;
      obstacle(x, z, 0.24);
      if (!inView(x, z, 4)) continue;
      place(x, 3.16, z, s > 0 ? PI : 0);
      limb(0, 0, 0, 0, 3.87, 0, 0.172, metal);
      part(0, 3.88, 0, 0.64, 1.666, 0.58, rubber);
      for (const [i, color] of ['red', 'amber', 'green'].entries())
        part(
          0,
          4.377 - i * 0.49,
          -0.315,
          0.35,
          0.35,
          0.116,
          traffic.signal.light === color ? [0xff260b, 0xffb400, 0x27ed8f][i] : 0x435468,
          0,
          0,
          0,
          lamp
        );
      part(0.18, 2.396, 0, 0.48, 0.51, 0.513, rubber);
      part(0.417, 2.396, 0, 0.139, 0.33, 0.33, traffic.signal.walk ? 0x43fda6 : 0xff2520, 0, 0, 0, lamp);
    }
    for (const c of traffic.cars) {
      if (c.hidden) continue;
      if (inView(c.x, c.z, 3)) {
        place(c.x, 3.15, c.z, c.yaw);
        car(paint[c.id], c.travel, c.steer, c.braking, detail(c.x, c.z), c, night);
      }
      for (let j = -1; j <= 1; j++)
        obstacle(
          c.x + j * 1.15 * Math.sin(c.yaw),
          c.z + j * 1.15 * Math.cos(c.yaw),
          1,
          -c.speed * Math.sin(c.yaw),
          -c.speed * Math.cos(c.yaw),
          c,
          -j * 1.15
        );
    }
    obstacles.length = n;
    rig.setDynamicObstacles?.(obstacles);
    for (const { mesh, n } of batches) {
      mesh.count = n;
      mesh.visible = n > 0;
      if (!n) continue;
      upload(mesh.instanceMatrix, n);
      upload(mesh.instanceColor, n);
    }
  }
  // Start in the largest available northbound gap, never inside an NPC vehicle.
  function driveSpawn() {
    const lane = traffic.cars.filter((c) => !c.hidden && c.x > 221 && c.z > 65 && c.z < 130);
    if (!lane.length) return [223.6, 95, 0];
    let best = 95,
      clearance = -Infinity;
    for (let z = 72; z <= 122; z += 2) {
      const gap = Math.min(...lane.map((c) => Math.abs(z - c.z) * (c.z < z ? 0.75 : 1)));
      if (gap > clearance) {
        best = z;
        clearance = gap;
      }
    }
    return [223.6, best, 0];
  }
  return { update, toggleCargo, driveSpawn, isCarrying: () => crate.held };
}
