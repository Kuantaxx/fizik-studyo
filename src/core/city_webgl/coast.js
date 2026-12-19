import { createNearGroves } from './campus_near_trees.js';
// Eastern science quay. Repeated geometry shares one draw call per material.
export function createCoast(T, scene, plants) {
  const root = new T.Group(),
    cube = new T.BoxGeometry(),
    dummy = new T.Object3D();
  root.name = 'Bilim Kordonu';
  scene.add(root);
  function batch(color, items, geometry = cube) {
    const mesh = new T.InstancedMesh(geometry, new T.MeshStandardMaterial({ color }), items.length);
    items.forEach(([x, y, z, w, h, d, angle = 0], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.y = angle;
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }
  const row = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  // Tile colour carries an aggregate grain and offset joints; no external textures.
  function surface(mesh, x, z, tiles) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const pixels = ctx.createImageData(256, 256);
    let seed = 187;
    for (let j = 0; j < 256; j++)
      for (let i = 0; i < 256; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        let shade = 255 - (seed >>> 24) * (tiles ? 0.09 : 0.21);
        if (tiles) {
          const row = j >> 5;
          const col = (i + 32 * (row % 2)) % 64;
          shade -= 8 * ((row + (i >> 6)) % 3);
          if (col === 0 || j % 32 === 0) shade -= 55;
        }
        const k = 4 * (256 * j + i);
        pixels.data[k] = pixels.data[k + 1] = pixels.data[k + 2] = shade;
        pixels.data[k + 3] = 255;
      }
    ctx.putImageData(pixels, 0, 0);
    const tex = new T.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(x, z);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    mesh.material.map = tex;
    mesh.material.roughness = 0.84;
  }
  const terrace = batch(0xece2cd, [[221, 0, -15, 66, 6.3, 330]]);
  surface(terrace, 11, 55, true);
  // A timber promenade on concrete piers, with a clear opening at both ends.
  const deck = batch(0xc69a71, [[156.65, 2.86, 28, 62.7, 0.58, 12]]);
  surface(deck, 18, 3, false);
  const sides = [22.25, 33.75];
  batch(
    0x695348,
    row(171, (i) => [125.43 + 0.365 * i, 3.154, 28, 0.014, 0.006, 11.95])
  );
  batch(
    0xb4b4a8,
    sides.flatMap((z) => row(5, (i) => [129 + 13 * i, 1.06, z, 1.35, 3, 1.15]))
  );
  batch(0x253e49, [
    [125.38, 4.24, 28, 0.1, 0.1, 12],
    ...row(5, (i) => [125.38, 3.67, 22 + 3 * i, 0.09, 1.14, 0.09]),
    ...sides.flatMap((z) => [
      ...row(29, (i) => [132 + i * 2, 3.65, z, 0.105, 1.15, 0.105]),
      ...row(4, (i) => [159.25, 3.42 + i * 0.22, z, 57.5, 0.04, 0.043]),
      [156.65, 2.67, z, 62.7, 0.48, 0.63]
    ])
  ]).castShadow = true;
  batch(
    0xc27e43,
    sides.map((z) => [159.25, 4.24, z, 57.5, 0.12, 0.16])
  );
  batch(
    0xb8b9ae,
    [-1, 1].flatMap((a) => [
      [221 + 33 * a, 2.88, -15, 0.3, 0.43, 330],
      ...row(34, (i) => [221 + 33 * a, 1.25, -179 + 9.9 * i, 0.48, 2.65, 0.68])
    ])
  );
  batch(
    0x55636b,
    [-1, 1].flatMap((a) => row(34, (i) => [221 + 33.3 * a, 1.36, -179 + 9.9 * i, 0.33, 2, 0.51]))
  );

  const road = batch(0x455362, [[221, 3.16, -15, 11, 0.1, 329]]);
  batch(
    0xfff3d6,
    row(51, (i) => [221, 3.23, i * 6 - 166, 0.18, 0.03, 3]).filter((a) => Math.abs(a[2] - 28) > 5)
  );
  surface(road, 1, 30, false);
  // Paired stop bars and direction arrows face the correct lane of traffic.
  batch(
    0xf8f3dd,
    [-1, 1].flatMap((a) => [
      [221 + 2.6 * a, 3.226, 28 + 6 * a, 4.7, 0.02, 0.36],
      ...[-142, -62, 28, 99].flatMap((z) => [
        [221 + 2.6 * a, 3.226, z + 15 * a, 0.24, 0.02, 3],
        ...[-1, 1].map((b) => [221 + 2.6 * a + b * 0.4, 3.226, z + 14 * a, 0.24, 0.02, 1.58, b * a * 0.61])
      ])
    ])
  );

  const edges = [-1, 1];
  batch(
    0xf8f3d9,
    edges.map((a) => [221 + 5.1 * a, 3.231, -15, 0.11, 0.02, 328])
  );
  batch(
    0x9eaaa8,
    edges.flatMap((a) =>
      row(110, (i) => [221 + 5.62 * a, 3.23, i * 3 - 178.5, 0.29, 0.24, 2.95]).filter(
        (item) => Math.abs(item[2] - 28) > 4
      )
    )
  );
  // Low planted sea wall and a steel railing, open at the access bridge.
  batch(
    0x789382,
    edges.flatMap((a) => row(8, (i) => [221 + 31 * a, 3.18, -154 + 40 * i, 3.2, 0.17, 26]))
  );
  const uprights = edges
    .flatMap((a) => row(83, (i) => [221 + 32.8 * a, 3.73, i * 4 - 179, 0.075, 1.2, 0.075]))
    .filter(([x, , z]) => x > 220 || z < 22 || z > 34);
  batch(0x435762, [
    ...uprights,
    ...[188.2, 253.8].flatMap((x) =>
      [3.62, 4.23].flatMap((y) =>
        x > 221
          ? [[x, y, -15, 0.1, 0.1, 330]]
          : [
              [x, y, -79, 0.1, 0.1, 202],
              [x, y, 92, 0.1, 0.1, 116]
            ]
      )
    )
  ]);
  // Breakwater below the promenade. Gaps in the riprap leave room for the
  // bridge, the visitor landing and the harbour pontoons.
  let seed = 137;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const rocks = [];
  for (let i = 0; i < 560; i++) {
    const end = i < 110;
    const z = end ? 150 + rnd() * 3 : -177 + rnd() * 325;
    if (!end && (Math.abs(z + 114) < 22 || Math.abs(z - 27) < 16 || Math.abs(z - 90) < 9)) continue;
    const size = 0.42 + rnd() * 1.06;
    const side = i % 2 ? 1 : -1;
    const x = end ? 188 + rnd() * 66 : 221 + side * (33 + rnd() * (1.7 + 1.4 * Math.cos(z * 0.13)));
    rocks.push([
      x,
      0.04 + rnd() * 0.32,
      z,
      size,
      size * (0.5 + rnd() * 0.65),
      size * (0.7 + rnd() * 0.8),
      rnd() * 6
    ]);
  }
  const granite = batch(0xffffff, rocks, new T.IcosahedronGeometry(1, 0));
  granite.material.flatShading = true;
  rocks.forEach((_, i) =>
    granite.setColorAt(i, new T.Color().setHSL(0.08 + rnd() * 0.05, 0.07 + rnd() * 0.11, 0.32 + rnd() * 0.29))
  );
  // Wood landing below the port model. The main deck remains unobstructed.
  const pier = batch(0xae8053, [
    [256, 0.51, -114, 3.3, 0.41, 32],
    ...row(4, (i) => [261, 0.51, -128 + 9.4 * i, 9, 0.41, 1.26])
  ]);
  surface(pier, 4, 32, false);
  const posts = row(12, (i) => [257 + (i % 3) * 4.14, 0.63, -128 + 9.4 * Math.floor(i / 3), 0.4, 2.5, 0.4]);
  batch(0x3e4647, posts, new T.CylinderGeometry(0.48, 0.53, 1, 10));
  batch(
    0xf2e9d6,
    posts.map(([x, , z]) => [x, 1.91, z, 0.43, 0.19, 0.43]),
    new T.CylinderGeometry(0.5, 0.5, 1, 10)
  );
  batch(
    0x333c42,
    posts.map(([x, , z]) => [x, 0.54, z, 0.78, 0.78, 0.78]),
    new T.TorusGeometry(0.52, 0.12, 6, 14)
  );
  const rings = edges
    .flatMap((a) => row(7, (i) => [221 + 32.66 * a, 3.86, -158 + 44 * i, 1, 1, 1, Math.PI / 2]))
    .filter(([x, , z]) => x > 221 || Math.abs(z - 28) > 12);
  batch(0xe75422, rings, new T.TorusGeometry(0.32, 0.083, 8, 28));
  batch(
    0xfbf4dd,
    rings.flatMap(([x, y, z]) =>
      edges.flatMap((a) => [
        [x, y + 0.32 * a, z, 0.17, 0.17, 0.095],
        [x, y, z + 0.32 * a, 0.17, 0.095, 0.17]
      ])
    )
  );
  // Reflective end barrier, with uninterrupted pavement for the turnaround.
  batch(0x40515a, [
    [221, 3.93, 149.94, 65.8, 0.1, 0.1],
    [221, 3.52, 149.94, 65.8, 0.08, 0.08],
    ...row(23, (i) => [188 + i * 3, 3.59, 149.94, 0.085, 0.93, 0.085])
  ]);
  batch(0xf3ece3, [[221, 3.88, 149.87, 11, 0.49, 0.075]]);
  batch(
    0xba3a26,
    row(11, (i) => [216 + i, 3.88, 149.82, 0.47, 0.48, 0.04])
  );
  const benches = row(8, (i) => [194, i * 40 - 135]);
  batch(
    0xa96439,
    benches.flatMap(([x, z]) => [
      ...row(5, (i) => [x, 3.62, z + i * 0.132 - 0.26, 3, 0.078, 0.12]),
      ...row(4, (i) => [x, 3.76 + i * 0.124, z - 0.34, 3, 0.11, 0.062])
    ])
  ).castShadow = true;
  batch(
    0x30424a,
    benches.flatMap(([x, z]) =>
      [-1, 1].flatMap((a) => [
        [x + a, 3.37, z, 0.102, 0.46, 0.5],
        [x + a, 3.84, z - 0.31, 0.086, 0.61, 0.08],
        [x + a, 3.83, z, 0.08, 0.074, 0.66],
        [x + a, 3.72, z + 0.3, 0.08, 0.22, 0.07]
      ])
    )
  );
  batch(
    0xf6f7eb,
    row(8, (i) => [221, 3.24, 25 + i * 0.85, 10, 0.03, 0.42])
  );
  const solar = new T.Group();
  solar.position.set(239, 8, -15);
  scene.add(solar);
  const glass = batch(
    0x174977,
    row(6, (i) => [((i % 3) - 1) * 4.1, 0, Math.floor(i / 3) * 2.6 - 1.3, 4, 0.22, 2.5])
  );
  glass.material.roughness = 0.14;
  solar.add(glass);
  solar.add(
    batch(0x809ab3, [
      ...row(25, (i) => [i * 0.51 - 6.12, 0.117, 0, 0.02, 0.02, 5.1]),
      ...row(11, (i) => [0, 0.118, i * 0.51 - 2.55, 12.2, 0.02, 0.02])
    ])
  );
  batch(
    0x405165,
    [-1, 1].map((a) => [239 + 4 * a, 5.55, -15, 0.25, 4.9, 0.25])
  );
  const poles = row(21, (i) => [213.3, 6.3, i * 16 - 174, 0.22, 6.4, 0.22]);
  batch(0x324454, [
    ...poles,
    ...poles.flatMap(([x, , z]) => [
      [x, 3.53, z, 0.46, 0.78, 0.46],
      [x + 0.85, 9.63, z, 2, 0.16, 0.19],
      [x + 1.52, 9.54, z, 1.3, 0.25, 0.64]
    ])
  ]).castShadow = true;
  const lights = batch(
    0xffdc95,
    poles.map(([x, , z]) => [x + 1.55, 9.38, z, 1.21, 0.14, 0.55])
  );
  const trees = row(20, (i) => [252, 3.2, i * 16 - 168, 1.18 + 0.27 * Math.sin(i * 7)]);
  if (plants?.atlas) {
    const { groves } = createNearGroves(T, plants.atlas, plants.night, [{ center: [221, 5, 0], trees }]);
    const pines = groves[0].group;
    pines.visible = true;
    for (const mesh of pines.children) mesh.castShadow = true;
    root.add(pines);
    // Distant groves use crossed foliage cards from the local campus atlas.
    const card = new T.PlaneGeometry(1, 1);
    const uv = card.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, 0.022 + 0.456 * uv.getX(j), 0.522 + 0.456 * uv.getY(j));
    const canopy = batch(
      0xffffff,
      plants.hillside.flatMap(([x, y, z, k], i) =>
        [0, 1].map((a) => [x, y + 1.7 * k, z, 6 * k, 6 * k, 1, i + (a * Math.PI) / 2])
      ),
      card
    );
    canopy.material.map = plants.atlas;
    canopy.material.alphaTest = 0.55;
    canopy.material.side = T.DoubleSide;
  }
  return (camera, night, rain, power, angle) => {
    solar.rotation.x = (angle * Math.PI) / 180;

    lights.material.emissive.setHex(night ? 0xffce75 : 0).multiplyScalar(power);
    road.material.roughness = rain ? 0.17 : 0.88;
    lights.visible = camera.position.distanceToSquared(root.position) < 650 ** 2;
  };
}
