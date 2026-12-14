/**
 * Selected Mediterranean pines around the campus promenades.
 * Full trunks and branches use one instanced mesh per visible grove.
 * Small alpha-cut crowns share the campus atlas and provide an irregular silhouette.
 */
export const NEAR_GROVES = [
  { center: [-82, 5, -84], trees: [[-32.1, 1.9, -77.6, 1.02], [-67.7, 1.8, -42.5, 1.03], [-72, 2.5, -67.8, 1.23], [-58.1, 2.5, -81.9, 1.22], [-103.4, 2.5, -92.6, .92]] },
  { center: [108, 12, -104], trees: [[112.6, 14.1, -92.8, 1.44], [97.1, 15.1, -122.1, 1.48], [127.2, 12.4, -112.8, 1.34], [127.4, 10.1, -122.2, 1.28], [57.2, 3.6, -96.9, 1.12], [97.1, 3.2, -57.1, 1.31]] },
  { center: [81, 4, 104], trees: [[42.2, 3.1, 87.3, 1.44], [92.8, 4.5, 66.5, 1.64], [62.8, 2.8, 137, 1.32], [101.5, 2.6, 132.5, 1.23], [47.1, 3.8, 123.2, 1.61], [117, 3, 96.7, 1.41]] },
  { center: [-69, 7, 103], trees: [[-63.1, 2.9, 53.2, 1.22], [-57, 3, 58.7, 1.36], [-71.7, 3.4, 118.9, 1.22], [-98.6, 3.2, 111.5, 1.26], [-46.6, 3.8, 93.6, 1.36]] },
  { center: [-148, 10, -103], trees: [[-168.4, 7.5, -97.6, 1.15], [-123.2, 9.5, -102.2, 1.24], [-126.6, 10.6, -108.2, 1.38], [-164.1, 9.5, -87.3, 1.42]] },
  { center: [49, 8, -175], trees: [[22.2, 4.8, -183, .89], [72.2, 4.9, -187.4, 1.21], [27.8, 5.1, -162.5, 1.41], [73.1, 4.9, -182.6, 1.3]] },
  { center: [-60, 7, -160], trees: [[-82.3, 3.7, -157.4, 1.06], [-37.6, 3.6, -162.3, 1.42], [-77.5, 5.5, -172.7, 1.42], [-42, 3.7, -148.1, 1.32]] },
];

export function createNearGroves(T, atlas, night, layouts = NEAR_GROVES) {
  const twig = new T.CylinderGeometry(.45, 1, 1, 7);
  const plume = new T.PlaneGeometry(2, 2, 2, 2);
  const coords = plume.attributes.position;
  const uv = plume.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    coords.setZ(i, (.7 - Math.abs(coords.getX(i)) - .5 * Math.abs(coords.getY(i))) * .32);
    uv.setXY(i, .022 + uv.getX(i) * .456, .522 + uv.getY(i) * .456);
  }
  const bark = new T.MeshStandardMaterial({ color: '#675039', roughness: .97 });
  const needles = new T.MeshBasicMaterial({ map: atlas, alphaTest: .62, side: T.DoubleSide });
  needles.onBeforeCompile = shader => {
    shader.uniforms.uGroveNight = night;
    shader.fragmentShader = 'uniform float uGroveNight;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      diffuseColor.rgb *= mix(vec3(.91,1.04,.86),vec3(.07,.115,.19),uGroveNight);
    `);
  };
  const origin = new T.Vector3();
  const end = new T.Vector3();
  const axis = new T.Vector3(0, 1, 0);
  const direction = new T.Vector3();
  const transform = new T.Object3D();
  const branchColor = new T.Color();
  const topColor = new T.Color();
  function branch(mesh, index, a, b, radius, lightness) {
    origin.fromArray(a);
    end.fromArray(b);
    direction.subVectors(end, origin);
    transform.position.copy(origin).lerp(end, .5);
    transform.quaternion.setFromUnitVectors(axis, direction.clone().normalize());
    transform.scale.set(radius, direction.length(), radius);
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
    branchColor.setScalar(lightness);
    mesh.setColorAt(index, branchColor);
  }
  const groves = layouts.map(({ center, trees }) => {
    const group = new T.Group();
    const branches = new T.InstancedMesh(twig, bark, trees.length * 23);
    const crowns = new T.InstancedMesh(plume, needles, trees.length * 45);
    let ib = 0, ic = 0;
    for (const [x, y, z, size] of trees) {
      const seed = Math.sin(x * .318 + z * .436) * Math.PI;
      const stem = [x + size * .36, y + size * 3.85, z + size * .19];
      branch(branches, ib++, [x, y - .16, z], stem, size * .19, .81);
      for (let i = 0; i < 11; i++) {
        const a = seed + i * 2.39996;
        const rim = i < 8;
        const r = (rim ? 1.18 + .34 * Math.sin(i * 1.9 + seed) : .47) * size;
        const arm = [stem[0] + Math.cos(a) * r, y + (rim ? 3.69 : 4.45) * size, stem[2] + Math.sin(a) * r];
        const fork = [x + size * .2, y + (2.04 + .12 * i) * size, z + size * .11];
        branch(branches, ib++, fork, arm, .082 * size, .73 + i * .016);
        const crown = [arm[0] + .26 * size * Math.cos(a + .7), arm[1] + size * (.52 + .2 * Math.cos(a)), arm[2] + .26 * size * Math.sin(a + .7)];
        branch(branches, ib++, arm, crown, size * .043, .7);
        for (let j = 0; j < 4; j++) {
          const angle = a + j * Math.PI / 4;
          transform.position.set(crown[0] + size * .26 * Math.cos(angle), crown[1] + size * (.08 + .07*j), crown[2] + size * .26 * Math.sin(angle));
          transform.rotation.set(j === 3 ? -.95 : -.16 - j*.13, angle, .14 * Math.cos(i + j), 'YXZ');
          transform.scale.set(size * (.74 + .16 * Math.sin(i+j+seed)), size * (.49 + .09 * Math.cos(i+2*j)), size);
          transform.updateMatrix();
          crowns.setMatrixAt(ic, transform.matrix);
          const lit = .86 + .16 * Math.cos(a + j * .73);
          topColor.setRGB(lit, lit * (1.03 + .065 * Math.sin(seed)), lit * .88);
          crowns.setColorAt(ic++, topColor);
        }
      }
    }
    branches.count = ib;
    crowns.count = ic;
    branches.computeBoundingSphere();
    crowns.computeBoundingSphere();
    group.name = 'Yakın plan çamları';
    group.visible = false;
    group.add(branches, crowns);
    return { center: new T.Vector3(...center), group };
  });
  return {
    groves,
    dispose() {
      for (const { group } of groves) {
        group.removeFromParent();
        for (const mesh of group.children) mesh.dispose();
      }
      twig.dispose();
      plume.dispose();
      bark.dispose();
      needles.dispose();
    }
  };
}

export function createPlazaLandscape(T, atlas, night, pavingAtlas) {
  const centerZ = 3.35;
  const angles = [.13, .50, 1.08, 1.68, 2.16, 2.59, 3.52, 4.31, 4.83, 5.34, 5.88, 6.06];
  const beds = angles.map((angle, index) => ({
    angle, x: 35.65 * Math.cos(angle), z: centerZ - 35.65 * Math.sin(angle),
    size: .83 + .18 * Math.sin(index * 1.99)
  }));
  const trees = beds.map(({ x, z, size }) => [x, 2.61, z, size]);
  const canopy = createNearGroves(T, atlas, night, [{ center: [0, 2.5, centerZ], trees }]);
  const [{ group }] = canopy.groves;
  group.name = 'Ay Yıldız Meydanı peyzajı';
  for (const mesh of group.children) mesh.castShadow = true;

  const materials = {
    curb: new T.MeshStandardMaterial({ color: '#d7cbb7', roughness: .92 }),
    soil: new T.MeshStandardMaterial({ color: '#544632', roughness: 1 }),
    shrub: new T.MeshStandardMaterial({ color: '#778351', roughness: 1 }),
    bloom: new T.MeshStandardMaterial({ color: '#c486a0', roughness: .93 }),
    wood: new T.MeshStandardMaterial({ color: '#945b35', roughness: .81 }),
    metal: new T.MeshStandardMaterial({ color: '#465452', metalness: .36, roughness: .55 })
  };
  const box = new T.BoxGeometry(1, 1, 1);
  const shrub = new T.IcosahedronGeometry(1, 1);
  const curb = new T.CylinderGeometry(1, 1.04, 1, 24);
  const batches = [];
  const transform = new T.Object3D();
  function batch(name, geometry, material, count) {
    const mesh = new T.InstancedMesh(geometry, material, count);
    mesh.name = name;
    mesh.receiveShadow = true;
    group.add(mesh);
    batches.push(mesh);
    return mesh;
  }
  function place(mesh, i, x, y, z, sx, sy, sz, yaw = 0) {
    transform.position.set(x, y, z);
    transform.scale.set(sx, sy, sz);
    transform.rotation.set(0, yaw, 0);
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
  }

  const edging = batch('Meydan taş saksı', curb, materials.curb, beds.length * 2);
  const earth = batch('Meydan bitki toprağı', curb, materials.soil, beds.length);
  const bushes = batch('Meydan yer örtücüleri', shrub, materials.shrub, beds.length * 13);
  const flowers = batch('Meydan çiçekleri', shrub, materials.bloom, beds.length * 11);
  const seats = batch('Meydan ahşap bankları', box, materials.wood, beds.length * 8);
  const legs = batch('Meydan bank iskeletleri', box, materials.metal, beds.length * 4);
  const quayGeometry = new T.CylinderGeometry(38.018, 38.018, 1.61, 128, 1, true);
  const quayUV = quayGeometry.attributes.uv;
  for (let i = 0; i < quayUV.count; i++) {
    quayUV.setXY(i, quayUV.getX(i) * 55, quayUV.getY(i) * .54);
  }
  const quayMaterial = new T.MeshStandardMaterial({ color: '#d3c5b0', map: pavingAtlas, roughness: .92 });
  const quay = batch('Meydan taş rıhtım cephesi', quayGeometry, quayMaterial, 1);
  place(quay, 0, 0, .72, centerZ, 1, 1, 1);
  const color = new T.Color();
  let bushId = 0, flowerId = 0, seatId = 0, legId = 0;
  beds.forEach(({ angle, x, z, size }, index) => {
    place(edging, 2 * index, x, 2.48, z, 1.01, .25, .93, angle);
    place(edging, 2 * index + 1, x, 2.617, z, 1.045, .038, .96, angle);
    place(earth, index, x, 2.64, z, .941, .025, .87, angle);
    for (let k = 0; k < 13; k++) {
      const a = angle + k * 2.39996;
      const r = .37 + .38 * (k % 5) / 4;
      const bx = x + r * Math.cos(a), bz = z + r * Math.sin(a);
      const height = (.15 + .11 * Math.sin(k * .8) ** 2) * size;
      place(bushes, bushId, bx, 2.64 + height * .46, bz, .22, height, .19, a);
      color.setRGB(.66 + .28 * Math.sin(a) ** 2, .78 + .18 * Math.cos(k) ** 2, .72 + .18 * Math.sin(k) ** 2);
      bushes.setColorAt(bushId++, color);
      if (k < 11) {
        place(flowers, flowerId, bx + .08 * Math.cos(a), 2.65 + height * 1.32, bz, .047, .042, .054, a);
        color.setRGB(.84 + .16 * Math.cos(a) ** 2, .67 + .31 * Math.sin(a) ** 2, .75 + .24 * Math.cos(k) ** 2);
        flowers.setColorAt(flowerId++, color);
      }
    }
    const benchX = x + 1.76 * Math.sin(angle), benchZ = z + 1.76 * Math.cos(angle);
    const facing = angle + Math.PI / 2;
    const ox = Math.sin(facing), oz = Math.cos(facing);
    for (let slat = 0; slat < 5; slat++) {
      const d = (slat - 2) * .095;
      place(seats, seatId++, benchX + ox * d, 2.82, benchZ + oz * d, 1.48, .047, .082, facing);
    }
    for (let slat = 0; slat < 3; slat++) {
      place(seats, seatId++, benchX + ox * .23, 2.99 + slat * .105, benchZ + oz * .23, 1.48, .082, .043, facing);
    }
    for (const side of [-1, 1]) {
      const lx = benchX + side * .55 * oz, lz = benchZ - side * .55 * ox;
      place(legs, legId++, lx, 2.65, lz, .091, .32, .4, facing);
      place(legs, legId++, lx + ox * .24, 2.98, lz + oz * .24, .063, .46, .052, facing);
    }
  });
  for (const mesh of batches) mesh.computeBoundingSphere();
  return {
    group,
    dispose() {
      for (const mesh of batches) {
        mesh.removeFromParent();
        mesh.dispose();
      }
      canopy.dispose();
      box.dispose();
      shrub.dispose();
      curb.dispose();
      quayGeometry.dispose();
      quayMaterial.dispose();
      for (const material of Object.values(materials)) material.dispose();
    }
  };
}
