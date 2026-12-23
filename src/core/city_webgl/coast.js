import { waterfront, shorelineEdges, trees as treeSites, solarSite, benches } from './district_layout.js';
import { createNearGroves } from './campus_near_trees.js';
// Eastern science quay. Repeated geometry shares one draw call per material.
export function createCoast(T, scene, plants) {
  const root = new T.Group(),
    cube = new T.BoxGeometry(),
    dummy = new T.Object3D();
  root.name = 'Bilim Kordonu';
  scene.add(root);
  const metalMat = { roughness: 0.38, metalness: 0.65 };
  const woodMat = { roughness: 0.66, metalness: 0 };
  const markMat = { roughness: 0.55, metalness: 0 };
  function batch(color, items, geometry = cube, matOpts = null) {
    const mesh = new T.InstancedMesh(geometry, new T.MeshStandardMaterial({ color, ...matOpts }), items.length);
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
  // Real-world UV scale independent of the dimensions of individual piers.
  // Instanced concrete uses seamless aggregate; bridge boards are separate timber.
  const land = waterfront.filter((f) => f[4] !== 'bridge');
  const terrace = batch(
    0xffffff,
    land.map(([l, r, t, b]) => [(l + r) / 2, 0, (t + b) / 2, r - l, 6.3, b - t])
  );
  const pavers = { hydro: 0xcdd6cd, science: 0xf3e0bc, port: 0xabb1b1, flight: 0xabb4ba, space: 0xd7d4cb };
  land.forEach((footprint, i) => terrace.setColorAt(i, new T.Color(pavers[footprint[4]] ?? 0xebe2cf)));
  surface(terrace, 1, 1, true);
  terrace.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      vec3 deckPoint=(instanceMatrix * vec4(position,1.)).xyz;
      vMapUv=vec2(abs(normal.z)>.5?deckPoint.x:deckPoint.z,abs(normal.y)>.5?deckPoint.x:deckPoint.y)/6.;
    `
    );
  };
  const planks = [],
    supports = [],
    ties = [];
  for (const [l, r, t, b, kind] of waterfront) {
    if (kind !== 'bridge') continue;
    const count = (r - l) * 3;
    for (let j = 0; j < count; j++) planks.push([l + (j + 0.5) / 3, 3.025, (t + b) / 2, 0.325, 0.25, b - t]);
    for (const z of [t + 0.2, b - 0.2]) {
      ties.push([(l + r) / 2, 2.62, z, r - l, 0.6, 0.42]);
      for (let x = l + 2; x < r; x += 6) supports.push([x, 1.03, z, 0.65, 3.6, 0.65]);
    }
  }
  batch(0xb48256, planks, cube, woodMat);
  batch(0x45515b, ties, cube, metalMat);
  batch(0xb3aea4, supports);
  // A timber promenade on concrete piers, with a clear opening at both ends.
  const deck = batch(0xc69a71, [[156.65, 2.86, 28, 62.7, 0.58, 12]]);
  surface(deck, 18, 3, false);
  deck.material.roughness = 0.68;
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
  ], cube, metalMat).castShadow = true;
  batch(
    0xc27e43,
    sides.map((z) => [159.25, 4.24, z, 57.5, 0.12, 0.16]),
    cube,
    woodMat
  );
  // Main Bilim Kordonu boulevard + North & South forest-connected Avrasya Tunnel roads.
  // North: straight north along x = 221 across bay (z = -180..-242) into Kuzey Orman Yolu (z = -242, x = 221..268).
  // South: west along z = 156 (x = 221..180), north along open channel x = 180 (z = 156..72),
  //        then west into Güney Çam Ormanı clearing (z = 72, x = 180..124). Zero mountain clipping.
  const road = batch(0x455362, [
    [221, 3.16, -42.5, 11, 0.1, 408],
    [244.5, 3.16, -242, 58, 0.1, 11],
    [200.5, 3.16, 156, 52, 0.1, 11],
    [180, 3.16, 114, 11, 0.1, 95],
    [152, 3.16, 72, 67, 0.1, 11]
  ]);
  batch(
    0xfff3d6,
    [
      ...row(65, (i) => [221, 3.23, i * 6 - 236, 0.18, 0.03, 3]).filter((a) => Math.abs(a[2] - 28) > 5),
      ...row(8, (i) => [227 + i * 6, 3.23, -242, 3, 0.03, 0.18]),
      ...row(6, (i) => [186 + i * 6, 3.23, 156, 3, 0.03, 0.18]),
      ...row(13, (i) => [180, 3.23, 78 + i * 6, 0.18, 0.03, 3]),
      ...row(9, (i) => [124 + i * 6, 3.23, 72, 3, 0.03, 0.18])
    ],
    cube,
    markMat
  );
  surface(road, 1, 30, false);
  // Two Eurasia Tunnel–inspired (Avrasya Tüneli) arched crossings over open water,
  // emerging directly into flat pine forest clearings on both ends (zero hillside clipping).
  const tunnels = [
    { x: 221, zStart: -230, zEnd: -184 },
    { x: 180, zStart: 82, zEnd: 146 }
  ];
  const tBaseY = 3.21,
    tRad = 6.35;
  // Support piers under water-crossing spans & forest abutments.
  batch(0xb3aea4, [
    ...[-5.1, 5.1].flatMap((dx) => [
      ...row(6, (i) => [221 + dx, 1.32, -236 + i * 11, 0.9, 3.6, 0.9]),
      ...row(8, (i) => [180 + dx, 1.32, 76 + i * 11, 0.9, 3.6, 0.9])
    ]),
    ...[-5.1, 5.1].flatMap((dz) => [
      ...row(4, (i) => [186 + i * 11, 1.32, 156 + dz, 0.9, 3.6, 0.9]),
      ...row(3, (i) => [162 + i * 7, 1.32, 72 + dz, 0.9, 3.6, 0.9])
    ])
  ]);
  // Steel roadside guardrails & posts along all connector spans.
  const railSpans = [
    [215.35, -210, 0.28, 60, true],
    [226.65, -206, 0.28, 52, true],
    [244.5, -247.65, 58, 0.28, false],
    [250, -236.35, 47, 0.28, false],
    [200.5, 161.65, 52, 0.28, false],
    [200.5, 150.35, 30, 0.28, false],
    [174.35, 117, 0.28, 79, true],
    [185.65, 114, 0.28, 72, true],
    [152, 66.35, 67, 0.28, false],
    [146.5, 77.65, 56, 0.28, false]
  ];
  batch(
    0x3a4d59,
    railSpans.flatMap(([cx, cz, w, d, alongZ]) => {
      const len = alongZ ? d : w;
      const count = Math.max(2, Math.floor(len / 4.8));
      const posts = row(count + 1, (i) => {
        const off = -len / 2 + (len * i) / count;
        return [alongZ ? cx : cx + off, 3.45, alongZ ? cz + off : cz, 0.12, 0.65, 0.12];
      });
      return [
        [cx, 2.94, cz, w, 0.42, d],
        [cx, 3.74, cz, alongZ ? 0.12 : w, 0.12, alongZ ? d : 0.12],
        ...posts
      ];
    }),
    cube,
    metalMat
  );
  // Curved arched concrete tube shells (axis along Z, open top semicircle).
  const shellGeo = new T.CylinderGeometry(tRad, tRad, 1, 28, 1, true, 0, Math.PI);
  shellGeo.rotateX(Math.PI / 2);
  shellGeo.rotateZ(Math.PI / 2);
  const tunnelShell = batch(
    0x333c44,
    tunnels.map(({ x, zStart, zEnd }) => [x, tBaseY, (zStart + zEnd) / 2, 1, 1, zEnd - zStart]),
    shellGeo,
    { roughness: 0.76, metalness: 0.1, side: T.DoubleSide }
  );
  tunnelShell.castShadow = true;
  // White flared arched entrance portals (signature Eurasia Tunnel silhouette, opening along Z).
  const portalGeo = new T.TorusGeometry(tRad + 0.1, 0.78, 10, 28, Math.PI);
  batch(
    0xeceae2,
    tunnels.flatMap(({ x, zStart, zEnd }) => [
      [x, tBaseY, zStart, 1, 1, 1],
      [x, tBaseY, zEnd, 1, 1, 1]
    ]),
    portalGeo,
    { roughness: 0.58, metalness: 0.06 }
  ).castShadow = true;
  // Flared wing walls flanking both mouths of each tunnel.
  batch(
    0xdad7cd,
    tunnels.flatMap(({ x, zStart, zEnd }) =>
      [zStart, zEnd].flatMap((z) =>
        [-6.6, 6.6].map((dx) => [x + dx, 5.1, z + (z === zStart ? -1.4 : 1.4), 0.68, 3.9, 3.2])
      )
    ),
    cube,
    { roughness: 0.7 }
  );
  // Steel arch ribs spaced inside and along each tube.
  const ribGeo = new T.TorusGeometry(tRad - 0.18, 0.15, 6, 24, Math.PI);
  batch(
    0x7c8a96,
    tunnels.flatMap(({ x, zStart, zEnd }) => {
      const len = zEnd - zStart;
      return row(7, (i) => [x, tBaseY, zStart + 1 + i * ((len - 2) / 6), 1, 1, 1]);
    }),
    ribGeo,
    { roughness: 0.34, metalness: 0.68 }
  );
  // Deep highway-blue portal header fascia with crisp white trim band.
  batch(
    0x124e91,
    tunnels.flatMap(({ x, zStart, zEnd }) =>
      [zStart, zEnd].map((z) => [x, tBaseY + tRad + 0.15, z + (z === zStart ? -0.58 : 0.58), 9.6, 1.05, 0.32])
    ),
    cube,
    { roughness: 0.32, metalness: 0.15 }
  );
  batch(
    0xf4f7fb,
    tunnels.flatMap(({ x, zStart, zEnd }) =>
      [zStart, zEnd].map((z) => [x, tBaseY + tRad - 0.42, z + (z === zStart ? -0.62 : 0.62), 9.6, 0.16, 0.34])
    ),
    cube,
    { roughness: 0.28 }
  );
  // Crisp highway-blue portal signboard texture (uses only fillRect/fillText for mock safety).
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 64;
  const sctx = signCanvas.getContext('2d');
  sctx.fillStyle = '#124e91';
  sctx.fillRect(0, 0, 512, 64);
  sctx.fillStyle = '#f4f7fb';
  sctx.fillRect(6, 5, 500, 3);
  sctx.fillRect(6, 56, 500, 3);
  sctx.fillRect(6, 5, 3, 54);
  sctx.fillRect(503, 5, 3, 54);
  sctx.fillStyle = '#ffffff';
  sctx.font = 'bold 28px system-ui, sans-serif';
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';
  sctx.fillText('BİLİM TÜNELİ  ·  AVRASYA MODELİ', 256, 33);
  const signTex = new T.CanvasTexture(signCanvas);
  signTex.colorSpace = T.SRGBColorSpace;
  signTex.anisotropy = 4;
  const signMat = new T.MeshBasicMaterial({ map: signTex });
  const southSignGeo = new T.PlaneGeometry(9.2, 0.96);
  const northSignGeo = new T.PlaneGeometry(9.2, 0.96);
  northSignGeo.rotateY(Math.PI);
  for (const { x, zStart, zEnd } of tunnels) {
    const southSign = new T.Mesh(southSignGeo, signMat);
    southSign.position.set(x, tBaseY + tRad + 0.16, zEnd + 0.78);
    root.add(southSign);
    const northSign = new T.Mesh(northSignGeo, signMat);
    northSign.position.set(x, tBaseY + tRad + 0.16, zStart - 0.78);
    root.add(northSign);
  }
  // Warm ceiling LED strip and amber low guide strips inside both tunnels.
  const tunnelCeilingLights = batch(
    0xfff0cc,
    tunnels.map(({ x, zStart, zEnd }) => [x, tBaseY + tRad - 0.38, (zStart + zEnd) / 2, 0.52, 0.14, zEnd - zStart - 2]),
    cube,
    { roughness: 0.2, emissive: 0xffd27a, emissiveIntensity: 1.25 }
  );
  const tunnelGuideLights = batch(
    0xffb43b,
    tunnels.flatMap(({ x, zStart, zEnd }) =>
      [-5.68, 5.68].map((dx) => [x + dx, tBaseY + 1.05, (zStart + zEnd) / 2, 0.09, 0.14, zEnd - zStart - 2])
    ),
    cube,
    { roughness: 0.24, emissive: 0xffa624, emissiveIntensity: 1.0 }
  );
  // Soft additive warm floor glow inside the tunnel tubes (zero dynamic GPU lights).
  const tGlowData = new Uint8Array(32 * 32 * 4);
  for (let j = 0; j < 32; j++)
    for (let i = 0; i < 32; i++) {
      const u = Math.abs((i - 15.5) / 15.5);
      const a = Math.max(0, 1 - u) ** 1.4;
      const k = (j * 32 + i) * 4;
      tGlowData[k] = 255;
      tGlowData[k + 1] = 216;
      tGlowData[k + 2] = 148;
      tGlowData[k + 3] = Math.round(a * 255);
    }
  const tGlowTex = new T.DataTexture(tGlowData, 32, 32, T.RGBAFormat);
  tGlowTex.colorSpace = T.SRGBColorSpace;
  tGlowTex.magFilter = T.LinearFilter;
  tGlowTex.needsUpdate = true;
  const tGlowGeo = new T.PlaneGeometry(10.6, 1);
  tGlowGeo.rotateX(-Math.PI / 2);
  const tunnelFloorGlow = new T.InstancedMesh(
    tGlowGeo,
    new T.MeshBasicMaterial({
      map: tGlowTex,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: T.AdditiveBlending
    }),
    tunnels.length
  );
  tunnels.forEach(({ x, zStart, zEnd }, i) => {
    dummy.position.set(x, tBaseY + 0.036, (zStart + zEnd) / 2);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, zEnd - zStart - 2);
    dummy.updateMatrix();
    tunnelFloorGlow.setMatrixAt(i, dummy.matrix);
  });
  root.add(tunnelFloorGlow);
  // Paired stop bars and direction arrows face the correct lane of traffic.
  batch(
    0xf8f3dd,
    [-1, 1].flatMap((a) => [
      [221 + 2.6 * a, 3.226, 28 + 6 * a, 4.7, 0.02, 0.36],
      ...[-142, -62, 28, 99].flatMap((z) => [
        [221 + 2.6 * a, 3.226, z + 15 * a, 0.24, 0.02, 3],
        ...[-1, 1].map((b) => [221 + 2.6 * a + b * 0.4, 3.226, z + 14 * a, 0.24, 0.02, 1.58, b * a * 0.61])
      ])
    ]),
    cube,
    markMat
  );

  const edges = [-1, 1];
  batch(
    0xf8f3d9,
    edges.map((a) => [221 + 5.1 * a, 3.231, -15, 0.11, 0.02, 328]),
    cube,
    markMat
  );
  batch(
    0x9eaaa8,
    edges.flatMap((a) =>
      row(110, (i) => [221 + 5.62 * a, 3.23, i * 3 - 178.5, 0.29, 0.24, 2.95]).filter(
        (item) => Math.abs(item[2] - 28) > 4
      )
    )
  );
  // Rails follow the exact edges of both shores and every channel. All
  // gear is instanced, regardless of the number or shape of the landings.
  const rails = [],
    bumpers = [],
    uprights = [],
    trim = [],
    rings = [];
  for (const { x, z, width, depth } of shorelineEdges) {
    const n = Math.ceil((width + depth) / 3.8);
    for (let j = 0; j <= n; j++) {
      const px = x + width * (j / n - 0.5),
        pz = z + depth * (j / n - 0.5);
      uprights.push([px, 3.72, pz, 0.082, 1.18, 0.082]);
      if (j % 3 === 0) bumpers.push([px, 1.38, pz, 0.45, 2.35, 0.45]);
    }
    if (width + depth > 21) rings.push([x, 3.87, z, 1, 1, 1, depth ? Math.PI / 2 : 0]);
    for (const y of [3.61, 4.22]) rails.push([x, y, z, width || 0.092, 0.09, depth || 0.092]);
    trim.push([x, 3.01, z, width || 0.21, 0.32, depth || 0.21]);
  }
  batch(0x425763, [...rails, ...uprights], cube, metalMat);
  batch(0x525e63, bumpers);
  batch(0xc1beb2, trim);

  // Breakwater below the promenade. Gaps in the riprap leave room for the
  // bridge, the visitor landing and the harbour pontoons.
  let seed = 137;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const rocks = [];
  for (let i = 0; i < 560; i++) {
    const end = i < 110;
    const z = end ? 150 + rnd() * 3 : -177 + rnd() * 325;
    if (!end && (Math.abs(z - 27) < 16 || Math.abs(z - 90) < 9)) continue;
    const size = 0.42 + rnd() * 1.06;
    const x = end ? 188 + rnd() * 74 : 188 - rnd() * (1.7 + 1.4 * Math.cos(z * 0.13));
    if (end && Math.abs(x - 221) < 8) continue;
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
  const granite = batch(0xffffff, rocks, new T.IcosahedronGeometry(1, 0), { roughness: 0.78 });
  granite.material.flatShading = true;
  rocks.forEach((_, i) =>
    granite.setColorAt(i, new T.Color().setHSL(0.08 + rnd() * 0.05, 0.07 + rnd() * 0.11, 0.32 + rnd() * 0.29))
  );
  // Wood landing below the port model. The main deck remains unobstructed.
  const pier = batch(0xae8053, [
    [285, 0.51, -50, 3.3, 0.41, 32],
    ...row(4, (i) => [290, 0.51, -64 + 9.4 * i, 9, 0.41, 1.26])
  ]);
  surface(pier, 4, 32, false);
  pier.material.roughness = 0.68;
  const posts = row(12, (i) => [286 + (i % 3) * 4.14, 0.63, -64 + 9.4 * Math.floor(i / 3), 0.4, 2.5, 0.4]);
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
  batch(0xe75422, rings, new T.TorusGeometry(0.32, 0.083, 8, 28), { roughness: 0.42 });
  batch(
    0xfbf4dd,
    rings.flatMap(([x, y, z, , , , angle]) =>
      edges.flatMap((a) => [
        [x, y + 0.32 * a, z, 0.17, 0.17, 0.095],
        [x + (angle ? 0 : 0.32 * a), y, z + (angle ? 0.32 * a : 0), 0.17, 0.095, 0.17]
      ])
    ),
    cube,
    { roughness: 0.32 }
  );
  // Road continues west onto the south mainland connector bridge.
  batch(
    0xa96439,
    benches.flatMap(([x, z]) => [
      ...row(5, (i) => [x, 3.62, z + i * 0.132 - 0.26, 3, 0.078, 0.12]),
      ...row(4, (i) => [x, 3.76 + i * 0.124, z - 0.34, 3, 0.11, 0.062])
    ]),
    cube,
    woodMat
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
    ),
    cube,
    metalMat
  );
  batch(
    0xf6f7eb,
    row(8, (i) => [221, 3.24, 25 + i * 0.85, 10, 0.03, 0.42]),
    cube,
    markMat
  );
  const solar = new T.Group();
  solar.position.set(solarSite[0], 8, solarSite[1]);
  scene.add(solar);
  const glass = batch(
    0x174977,
    row(6, (i) => [((i % 3) - 1) * 4.1, 0, Math.floor(i / 3) * 2.6 - 1.3, 4, 0.22, 2.5]),
    cube,
    { roughness: 0.1, metalness: 0.15 }
  );
  solar.add(glass);
  solar.add(
    batch(0x809ab3, [
      ...row(25, (i) => [i * 0.51 - 6.12, 0.117, 0, 0.02, 0.02, 5.1]),
      ...row(11, (i) => [0, 0.118, i * 0.51 - 2.55, 12.2, 0.02, 0.02])
    ], cube, { roughness: 0.28, metalness: 0.75 })
  );
  batch(
    0x405165,
    [-1, 1].map((a) => [solarSite[0] + 4 * a, 5.55, solarSite[1], 0.25, 4.9, 0.25]),
    cube,
    metalMat
  );
  const poles = row(21, (i) => [213.3, 6.3, i * 16 - 174, 0.22, 6.4, 0.22]);
  batch(0x324454, [
    ...poles,
    ...poles.flatMap(([x, , z]) => [
      [x, 3.53, z, 0.46, 0.78, 0.46],
      [x + 0.85, 9.63, z, 2, 0.16, 0.19],
      [x + 1.52, 9.54, z, 1.3, 0.25, 0.64]
    ])
  ], cube, metalMat).castShadow = true;
  const lights = batch(
    0xffdc95,
    poles.map(([x, , z]) => [x + 1.55, 9.38, z, 1.21, 0.14, 0.55]),
    cube,
    { roughness: 0.22 }
  );
  // Painted warm pavement light pools beneath each streetlamp (single instanced draw, zero dynamic GPU lights).
  const poolData = new Uint8Array(64 * 64 * 4);
  for (let j = 0; j < 64; j++)
    for (let i = 0; i < 64; i++) {
      const r = Math.hypot((i - 31.5) / 31.5, (j - 31.5) / 31.5);
      const falloff = Math.max(0, 1 - r) ** 2.1;
      const k = (j * 64 + i) * 4;
      poolData[k] = 255;
      poolData[k + 1] = 206;
      poolData[k + 2] = 122;
      poolData[k + 3] = Math.round(falloff * 255);
    }
  const poolTex = new T.DataTexture(poolData, 64, 64, T.RGBAFormat);
  poolTex.colorSpace = T.SRGBColorSpace;
  poolTex.magFilter = T.LinearFilter;
  poolTex.needsUpdate = true;
  const poolGeo = new T.PlaneGeometry(1, 1);
  poolGeo.rotateX(-Math.PI / 2);
  const lampPools = new T.InstancedMesh(
    poolGeo,
    new T.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending
    }),
    poles.length
  );
  poles.forEach(([x, , z], i) => {
    dummy.position.set(x + 2.35, 3.245, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(11.5, 1, 12.5);
    dummy.updateMatrix();
    lampPools.setMatrixAt(i, dummy.matrix);
  });
  lampPools.visible = false;
  root.add(lampPools);
  // Linear puddle roughness map so rainy asphalt alternates glossy puddles with damp aggregate.
  const pudSize = 128;
  const pudData = new Uint8Array(pudSize * pudSize * 4);
  for (let j = 0; j < pudSize; j++)
    for (let i = 0; i < pudSize; i++) {
      const u = (i / pudSize) * Math.PI * 2;
      const v = (j / pudSize) * Math.PI * 2;
      const n =
        0.5 +
        0.26 * Math.sin(u * 2 + Math.cos(v * 3)) +
        0.16 * Math.cos(v * 4 - Math.sin(u * 3)) +
        0.08 * Math.sin(u * 7 + v * 5);
      const rough = n < 0.44 ? 42 : n < 0.56 ? Math.round(42 + ((n - 0.44) / 0.12) * 136) : 178;
      const k = (j * pudSize + i) * 4;
      pudData[k] = pudData[k + 1] = pudData[k + 2] = rough;
      pudData[k + 3] = 255;
    }
  const puddleMap = new T.DataTexture(pudData, pudSize, pudSize, T.RGBAFormat);
  puddleMap.wrapS = puddleMap.wrapT = T.RepeatWrapping;
  puddleMap.repeat.set(1, 22);
  puddleMap.magFilter = T.LinearFilter;
  puddleMap.minFilter = T.LinearMipmapLinearFilter;
  puddleMap.generateMipmaps = true;
  puddleMap.anisotropy = 4;
  puddleMap.needsUpdate = true;
  let wasRain = false;
  // Frame both Kuzey Orman Yolu (z = -242) and Güney Çam Ormanı (z = 72) tunnel exits with dense pine groves.
  const forestPortalTrees = [
    [232, 2.7, -252, 1.55], [244, 2.5, -253, 1.7], [257, 2.4, -251, 1.48], [269, 2.5, -252, 1.62],
    [238, 2.6, -231, 1.42], [251, 2.4, -232, 1.58], [264, 2.5, -233, 1.46], [274, 2.6, -242, 1.72],
    [120, 3.1, 61, 1.6], [132, 3.2, 60, 1.74], [145, 3.2, 61, 1.52], [156, 2.8, 62, 1.44],
    [118, 3.1, 82, 1.65], [130, 3.3, 83, 1.54], [142, 3.4, 83, 1.68], [154, 3.0, 82, 1.48],
    [116, 3.0, 72, 1.7]
  ];
  const trees = [
    ...treeSites.map(([x, z], i) => [x, 3.2, z, 1.18 + 0.27 * Math.sin(i * 7)]),
    ...forestPortalTrees
  ];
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
    tunnelCeilingLights.material.emissiveIntensity = night ? 1.65 : 1.05;
    tunnelGuideLights.material.emissiveIntensity = night ? 1.35 : 0.85;
    tunnelFloorGlow.material.opacity = night ? (rain ? 0.44 : 0.34) : 0.18;
    if (rain !== wasRain) {
      road.material.roughnessMap = rain ? puddleMap : null;
      road.material.needsUpdate = true;
      wasRain = rain;
    }
    road.material.roughness = rain ? 0.92 : 0.88;
    terrace.material.roughness = rain ? 0.42 : 0.84;
    granite.material.roughness = rain ? 0.36 : 0.78;
    const near = camera.position.distanceToSquared(root.position) < 650 ** 2;
    lights.visible = near;
    const glow = night && power > 0.01 ? Math.min(1, power) : 0;
    lampPools.visible = near && glow > 0;
    if (lampPools.visible) lampPools.material.opacity = (rain ? 0.48 : 0.3) * glow;
  };
}
