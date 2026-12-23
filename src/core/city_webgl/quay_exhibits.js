import { fieldNumber } from './field_i18n.js';
import { quaySurfaces } from './quay_surfaces.js';
import { stations } from './stations.js';

// Local coordinates in each pavilion are schematic. Measurements use SI models.
export function createExhibits(T, scene) {
  const box = new T.BoxGeometry(),
    ball = new T.SphereGeometry(1, 18, 12);
  const drum = new T.CylinderGeometry(1, 1, 1, 20),
    ring = new T.TorusGeometry(1, 0.055, 8, 40);
  const materials = new Map(),
    roots = [];
  const steel = 0x485f71,
    concrete = 0xd5d7ce,
    glass = 0x24526d,
    copper = 0xd68b56;
  const wheel = new T.CylinderGeometry(1, 1, 1, 16);
  const paint = new T.MeshStandardMaterial({ roughness: 0.57 });
  // Batch by primitive shape in the parent's coordinates so moving assemblies keep their pivots.
  function batch(parent, i) {
    const buckets = new Map();
    for (const child of parent.children) {
      if (!child.isMesh || child.userData.independent || child.material.isMeshBasicMaterial) continue;
      const material = child.material.map || child.material.metalness ? child.material : paint;
      const key = child.geometry.id + '-' + material.id;
      if (!buckets.has(key)) buckets.set(key, { material, list: [] });
      buckets.get(key).list.push(child);
    }
    for (const { material, list } of buckets.values()) {
      if (list.length < 2) continue;
      const mesh = new T.InstancedMesh(list[0].geometry, material, list.length);
      list.forEach((child, index) => {
        child.updateMatrix();
        mesh.setMatrixAt(index, child.matrix);
        if (material === paint) mesh.setColorAt(index, child.material.color);
        parent.remove(child);
      });
      mesh.userData.station = i;
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
    }
  }
  const white = 0xfff5e0,
    blue = 0x155271,
    mint = 0x18ab99,
    gold = 0xffac38,
    red = 0xe35140;
  function add(parent, shape, color, x, y, z, w, h, d) {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.48 }));
    const o = new T.Mesh(shape, materials.get(color));
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    parent.add(o);
    return o;
  }
  const block = (p, ...args) => add(p, box, ...args);
  const sphere = (p, c, x, y, z, r) => add(p, ball, c, x, y, z, r, r, r);
  const asphalt = 0x364451,
    ocean = 0x14799a,
    timber = 0xbb7946;
  const hedge = 0x49804a;
  const { shadow, update: waterTime } = quaySurfaces(T, materials, {
    asphalt,
    concrete,
    ocean,
    timber,
    glass,
    steel,
    hedge
  });
  materials.set(copper, new T.MeshStandardMaterial({ color: copper, roughness: 0.3, metalness: 0.78 }));
  const medalGold = new T.MeshStandardMaterial({ color: gold, roughness: 0.24, metalness: 0.82 });
  const joint = (parent, color, from, to, width = 0.1) => {
    const a = new T.Vector3(...from),
      b = new T.Vector3(...to);
    const strut = block(parent, color, ...a.clone().lerp(b, 0.5).toArray(), width, a.distanceTo(b), width);
    strut.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
    return strut;
  };
  // Loft elliptical cross sections along X for fuselages, hulls and bodywork.
  function shell(parent, color, sections, steps = 24) {
    const vertices = [],
      faces = [],
      uv = [];
    sections.forEach(([x, y, h, w], j) => {
      for (let n = 0; n < steps; n++) {
        const a = (2 * Math.PI * n) / steps;
        vertices.push(x, y + h * Math.cos(a), w * Math.sin(a));
        uv.push(j / (sections.length - 1), 0.5 + 0.5 * Math.cos(a));
        if (j) {
          const l = (j - 1) * steps + n,
            r = (j - 1) * steps + ((n + 1) % steps);
          faces.push(l, r, l + steps, r, r + steps, l + steps);
        }
      }
    });
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    shape.setIndex(faces);
    shape.computeVertexNormals();
    return add(parent, shape, color, 0, 0, 0, 1, 1, 1);
  }
  function railings(p, x, y, z, length) {
    for (let k = 0; k <= 10; k++)
      block(p, steel, x + length * (k / 10 - 0.5), y + 0.46, z, 0.066, 0.92, 0.066);
    for (const h of [0.36, 0.92]) block(p, steel, x, y + h, z, length, 0.07, 0.07);
  }
  const sides = [-1, 1];
  const frustum = new T.CylinderGeometry(0.57, 1, 1, 32);
  const thinRing = new T.TorusGeometry(1, 0.017, 6, 56);
  for (const [i, s] of stations.entries()) {
    const g = new T.Group();
    g.name = s.name;
    g.position.set(s.x, 3.22, s.z);
    scene.add(g);
    roots.push(g);
    const pad = block(g, concrete, 0, 0.18, 0, 21, 0.36, 24);
    pad.receiveShadow = true;
    pad.userData.station = i;

    block(g, i % 2 ? blue : mint, 0, 0.36, 11.85, 20.9, 0.12, 0.28);
  }
  const room = new T.Group();
  scene.add(room);
  room.position.set(221, 3.15, -191);
  block(room, white, 0, -0.15, 0, 27, 0.4, 22);
  block(room, blue, 0, 5, -8, 25, 10, 1);
  block(room, mint, 0, 10, 0, 26, 0.4, 18);
  for (const a of [-1, 1]) block(room, blue, a * 12, 5, 0, 0.6, 10, 17);
  block(room, white, 0, 0, 13, 7, 0.4, 6);
  const trophies = stations.map((s, i) => {
    const x = (i % 8) * 2.8 - 9.8,
      y = 2.2 + 4 * Math.floor(i / 8);
    block(room, mint, x, y - 1, -6, 2.6, 0.4, 3);
    const medal = add(room, drum, gold, x, y, -6, 0.84, 0.15, 0.84);
    medal.material = medalGold;
    medal.rotation.x = Math.PI / 2;
    medal.userData.independent = true;
    add(room, ring, copper, x, y, -6.15, 0.92, 0.92, 0.92);
    return medal;
  });
  for (const a of [-1, 1])
    for (let j = 0; j < 8; j++) block(room, copper, 11.5 * a, 5, j * 2 - 7, 0.16, 9.9, 0.23);
  for (let j = 0; j < 18; j++) block(room, steel, j * 1.35 - 11.5, 9.65, 0, 0.14, 0.4, 18);
  batch(room, -1);
  trophies.forEach((t) => (t.visible = false));
  let rider = null;
  const rail = block(roots[0], red, 0, 0, 6, 1, 0.3, 2.8);
  const coach = block(roots[0], gold, 0, 0, 6, 2, 1.1, 2);
  for (const a of [-1, 1]) {
    block(rail, steel, 0, 0.8, a * 0.42, 1, 0.7, 0.08);
    block(coach, red, 0, 0.64, a * 0.45, 1, 0.4, 0.1);
    block(coach, steel, -0.42, 0.78, a * 0.25, 0.12, 0.75, 0.4);
    for (const b of [-1, 1])
      add(coach, wheel, steel, b * 0.33, -0.48, a * 0.45, 0.13, 0.09, 0.21).rotation.x = Math.PI / 2;
  }
  for (let j = 0; j < 20; j++) block(rail, concrete, j * 0.05 - 0.475, 0.7, 0, 0.008, 0.14, 1);
  batch(rail, 0);
  batch(coach, 0);
  rail.userData.station = coach.userData.station = 0;
  roots.forEach((root, i) => root.children.forEach((o) => (o.userData.station = i)));
  const trestle = new T.Group();
  roots[0].add(trestle);
  trestle.position.set(0, 0.36, 6);
  for (const side of sides) {
    for (let n = 0; n <= 5; n++) {
      const h = 1 - n / 6;
      block(trestle, steel, n * 3 - 9, h / 2, side, 0.18, h, 0.18);
    }
  }
  batch(trestle, 0);
  function ramp(height, progress) {
    trestle.scale.y = height + 0.49;
    const length = Math.hypot(18, height);
    const angle = -Math.atan2(height, 18);
    rail.position.set(0, 1 + height / 2, 6);
    rail.rotation.z = coach.rotation.z = angle;
    rail.scale.x = length;
    coach.position.set(-9 + 18 * progress, 1 + 1.09 / Math.cos(angle) + height * (1 - progress), 6);
  }
  ramp(8, 0);
  function build(i) {
    const s = stations[i],
      root = roots[i],
      g = new T.Group();
    root.add(g);
    const label = document.createElement('canvas');
    label.width = 768;
    label.height = 104;
    const ctx = label.getContext('2d');
    const texture = new T.CanvasTexture(label);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    function readout(result, input) {
      const accent = i % 2 ? '#ffa943' : '#1fa992';
      ctx.fillStyle = Number.isFinite(result) ? '#0c2b42' : '#103650';
      ctx.fillRect(0, 0, 768, 104);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 100, 104);
      ctx.fillRect(0, 98, 768, 6);
      if (Number.isFinite(result)) ctx.fillRect(100, 0, 668, 4);
      ctx.fillStyle = '#fff6d9';
      ctx.font = 'bold 36px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1).padStart(2, '0'), 50, 64, 90);
      if (Number.isFinite(result)) {
        ctx.textAlign = 'left';
        ctx.font = 'bold 36px system-ui';
        ctx.fillText(s.name, 121, 63, 290);
        ctx.textAlign = 'right';
        if (Number.isFinite(input)) {
          ctx.fillStyle = '#d3e6f2';
          ctx.font = '600 22px system-ui';
          ctx.fillText(fieldNumber(input) + ' ' + s.unit + ' →', 747, 33, 315);
          ctx.fillStyle = '#89f5db';
          ctx.font = 'bold 44px system-ui';
          ctx.fillText(fieldNumber(result) + ' ' + s.output, 747, 81, 315);
        } else {
          ctx.fillStyle = '#89f5db';
          ctx.font = 'bold 48px system-ui';
          ctx.fillText(fieldNumber(result) + ' ' + s.output, 747, 66, 305);
        }
      } else {
        ctx.font = 'bold 44px system-ui';
        ctx.fillText(s.name, 432, 64, 630);
      }
      texture.needsUpdate = true;
    }
    readout();
    const sign = new T.Mesh(
      new T.PlaneGeometry(11, 1.49),
      new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide })
    );
    sign.position.set(0, 1.22, 10.97);
    sign.userData.label = true;
    block(g, steel, 0, 1.18, 10.83, 11.25, 1.62, 0.25);
    // Low perimeter leaves each experiment's silhouette visible from the street.
    railings(g, 0, 0.36, -11.55, 20);
    for (const side of sides) {
      block(g, steel, side * 9.98, 0.64, 0, 0.74, 0.6, 22);
      for (let j = 0; j < 25; j++) {
        const z = -10.55 + j * 0.88;
        add(
          g,
          ball,
          hedge,
          side * (9.96 + 0.09 * Math.sin(j * 11 + i)),
          1.09,
          z,
          0.4,
          0.41 + 0.2 * Math.cos(j * 4 + i),
          0.61
        );
      }
      block(g, timber, side * 7.6, 0.7, 10.8, 3.65, 0.22, 0.81);
      for (const end of sides) block(g, steel, side * 7.6 + end * 1.4, 0.52, 10.8, 0.15, 0.36, 0.74);
    }
    g.add(sign);
    shadow(g, 0, 0.372, 10.69, 15, 2.55);
    shadow(g, 0, 0.37, 0, 20, 20);
    const moving = new T.Group();
    g.add(moving);
    let tick = () => {};
    switch (s.id) {
      case 'park': {
        moving.position.set(0, 8.85, -2);
        block(g, timber, 0, 0.53, -2, 15, 0.3, 8);
        railings(g, 0, 0.68, -5.87, 14.6);
        for (const side of sides) {
          block(g, blue, side * 5, 0.99, 2.47, 4, 1.2, 1.5);
          block(g, white, side * 5, 3.2, 2.47, 4.3, 0.2, 2.1);
          for (const end of sides) block(g, steel, side * 5 + 1.9 * end, 2.1, 2.47, 0.12, 2.25, 0.12);
          for (let j = -4; j <= 4; j++)
            block(g, j % 2 ? red : white, side * 5 + 0.45 * j, 2.98, 3.47, 0.44, 0.37, 0.18);
        }
        for (const side of sides) {
          for (const foot of sides) {
            joint(g, white, [foot * 4, 0.5, -2 + side * 2.2], [0, 8.85, -2 + side * 1.55], 0.48);
            block(g, steel, foot * 4, 0.67, -2 + side * 2.2, 1.5, 0.62, 1.6);
          }
          for (const r of [6, 6.72])
            add(moving, thinRing, side === 1 ? red : white, 0, 0, side * 0.9, r, r, r);
        }
        add(moving, wheel, steel, 0, 0, 0, 0.72, 3.8, 0.72).rotation.x = Math.PI / 2;
        const cars = [];
        for (let j = 0; j < 12; j++) {
          const a = (j * Math.PI) / 6,
            x = 6.72 * Math.cos(a),
            y = 6.72 * Math.sin(a);
          for (const side of sides) {
            joint(moving, white, [0, 0, side * 0.65], [x, y, side * 0.9], 0.1);
            joint(
              moving,
              gold,
              [6 * Math.cos(a + 0.26), 6 * Math.sin(a + 0.26), side * 0.9],
              [x, y, side * 0.9],
              0.09
            );
          }
          const car = new T.Group();
          car.position.set(x, y, 0);
          moving.add(car);
          const c = [red, gold, mint, blue][j % 4];
          add(car, drum, c, 0, -1.03, 0, 0.81, 0.48, 0.81);
          add(car, drum, glass, 0, -0.54, 0, 0.78, 0.52, 0.78);
          add(car, frustum, c, 0, -0.14, 0, 0.89, 0.28, 0.89);
          cars.push(car);
        }
        tick = (t, x, y) => {
          moving.rotation.z = (t * y) / 45;
          for (const car of cars) car.rotation.z = -moving.rotation.z;
        };
        break;
      }
      case 'race': {
        shadow(moving, 0, 0.642, 0, 5.6, 3.5);
        for (let i = 0; i < 22; i++) {
          const x = -8.6 + i * 0.815;
          for (let n = 0; n < 2; n++)
            add(g, drum, i % 4 < 2 ? red : white, x, 0.64 + 0.45 * n, 4.22, 0.398, 0.44, 0.398);
          add(g, drum, asphalt, x, 1.318, 4.22, 0.22, 0.02, 0.22);
        }
        for (const side of sides) block(g, 0x21252d, 0, 0.606, side * 0.91, 15, 0.008, 0.24);
        block(g, asphalt, 0, 0.5, 0, 19.2, 0.2, 7);
        for (const side of sides) {
          for (let j = 0; j < 16; j++)
            block(g, j % 2 ? red : white, j * 1.2 - 9, 0.65, side * 3.2, 1.2, 0.15, 0.49);
          for (let j = -9; j < 10; j += 3) block(g, white, j, 0.62, 2 * side, 1.2, 0.04, 0.13);
        }
        for (let j = 0; j < 12; j++)
          block(g, white, 7 + (j % 2) * 0.5, 0.615, j * 0.5 - 2.75, 0.5, 0.03, 0.5);
        for (let row = 0; row < 5; row++) {
          block(g, steel, 0, 0.72 + row * 0.38, -4.5 - row, 17, 0.5, 1);
          for (let n = -10; n <= 10; n++)
            block(g, n % 3 ? blue : gold, n * 0.78, 1.17 + row * 0.38, -4.6 - row, 0.67, 0.55, 0.56);
        }
        for (let j = -8; j <= 8; j += 4) block(g, steel, j, 2.7, -9.2, 0.24, 4.8, 0.24);
        block(g, white, 0, 5.15, -7, 18, 0.3, 5.6).rotation.x = -0.12;
        shell(moving, red, [
          [-2.22, 1.18, 0, 0],
          [-2.1, 1.23, 0.38, 0.87],
          [-1.45, 1.26, 0.46, 1],
          [0.16, 1.24, 0.4, 1],
          [1.4, 1.21, 0.37, 1],
          [2.1, 1.17, 0.26, 0.92],
          [2.2, 1.15, 0, 0]
        ]);
        shell(moving, glass, [
          [-1.72, 1.44, 0, 0],
          [-0.62, 1.49, 0.55, 0.82],
          [0.18, 1.49, 0.54, 0.84],
          [1.2, 1.43, 0, 0]
        ]);
        block(moving, red, -0.19, 2, 0, 0.88, 0.1, 1.16);
        block(moving, asphalt, 0, 1.02, 0, 4.05, 0.31, 1.74);
        block(moving, steel, -1.94, 1.8, 0, 0.44, 0.13, 2.1);
        for (const side of sides) {
          block(moving, steel, -1.94, 1.59, side * 0.55, 0.13, 0.48, 0.08);
          block(moving, white, 2.055, 1.28, 0.56 * side, 0.12, 0.15, 0.43);
          for (const x of [-1.35, 1.37]) {
            add(moving, wheel, 0x151c23, x, 1.01, side * 0.93, 0.42, 0.33, 0.42).rotation.x = Math.PI / 2;
            add(moving, wheel, steel, x, 1.01, side * 1.1, 0.27, 0.03, 0.27).rotation.x = Math.PI / 2;
            for (let n = 0; n < 5; n++)
              block(moving, white, x, 1.01, side * 1.13, 0.05, 0.51, 0.03).rotation.z = (n * Math.PI) / 5;
          }
        }
        tick = (t, x, y) => {
          const dur = Math.max(1.2, (2 * y) / Math.max(0.5, x));
          const lt = run?.s === s || t === 0 ? t : t % (dur + 1.1);
          const u = Math.min(1, (lt * x) / Math.max(0.5, 2 * y));
          moving.position.x = -7.25 + 14.5 * u * (2 - u);
        };
        break;
      }
      case 'air': {
        shadow(g, 0, 0.652, 0, 16, 6);
        // Set the terminal behind the wingtip sweep, on the far apron.
        block(g, asphalt, 2.7, 0.406, -7.1, 13.5, 0.086, 8.4);
        block(g, concrete, 2.9, 0.622, -9.65, 12.4, 0.38, 2.85);
        block(g, glass, 2.9, 2.0, -9.65, 12.2, 2.4, 2.73);
        for (let j = 0; j <= 8; j++) {
          const x = -3.2 + 1.525 * j;
          block(g, steel, x, 1.99, -8.29, 0.103, 2.44, 0.18);
          joint(g, white, [x, 2.48, -8.25], [x, 3.51, -7.83], 0.12);
          if (j < 8) {
            block(g, white, x + 0.76, 3.39, -9.37, 1.54, 0.18, 3.74).rotation.x = -0.13;
            block(g, steel, x + 0.76, 3.69, -7.57, 1.54, 0.13, 0.12);
            block(g, blue, x + 0.76, 3.59, -9.45, 1.37, 0.065, 1.34).rotation.x = -0.13;
          }
        }
        block(g, white, 2.9, 2.5, -8.235, 12.27, 0.085, 0.12);
        for (const x of [-0.91, 5.19]) {
          block(g, steel, x, 1.46, -8.21, 1.27, 1.35, 0.11);
          for (const side of sides) block(g, glass, x + side * 0.297, 1.45, -8.15, 0.55, 1.24, 0.064);
          block(g, gold, x, 2.16, -8.08, 1.23, 0.15, 0.17);
        }
        block(g, gold, 5.51, 0.466, -5.57, 0.075, 0.022, 4.47);
        block(g, gold, 6.93, 0.466, -3.35, 2.9, 0.022, 0.075);
        for (const end of sides) {
          for (let lane = -3; lane <= 3; lane++)
            block(g, white, end * 8.9, 0.625, lane * 0.51, 0.85, 0.023, 0.19);
          for (const z of [-1.5, 1.5]) block(g, white, end * 6.41, 0.625, z, 1.35, 0.024, 0.41);
        }
        for (let j = 0; j < 12; j++) {
          const a = (j * Math.PI) / 6;
          block(g, steel, -7 + 1.87 * Math.sin(a), 6.55, -7 + 1.87 * Math.cos(a), 0.09, 1.69, 0.09);
        }
        for (const side of sides) {
          for (let k = 0; k < 9; k++) {
            const a = (k * Math.PI * 2) / 9;
            block(
              moving,
              steel,
              1.518,
              -0.68 + 0.26 * Math.sin(a),
              side * 3.1 + 0.26 * Math.cos(a),
              0.04,
              0.065,
              0.42
            ).rotation.x = -a + 0.23;
          }
          block(moving, red, 0, -0.13, 0.89 * side, 8, 0.104, 0.074);
          block(g, white, 0, 0.616, 2.18 * side, 19, 0.025, 0.077);
        }
        block(g, asphalt, 0, 0.5, 0, 19, 0.2, 5);
        shell(moving, white, [
          [-7, 0.48, 0, 0],
          [-5, 0.14, 0.52, 0.56],
          [-3, 0, 0.93, 0.93],
          [4, 0, 0.93, 0.93],
          [5.2, -0.08, 0.8, 0.89],
          [6, -0.15, 0.57, 0.7],
          [6.7, -0.29, 0.29, 0.44],
          [6.95, -0.32, 0, 0]
        ]);
        add(moving, ball, glass, 5.41, 0.33, 0, 0.75, 0.3, 0.71);
        block(moving, red, -5.58, 1.53, 0, 1.35, 3.3, 0.18).rotation.z = 0.49;
        for (const side of sides) {
          block(moving, white, -1, -0.12, side * 3.81, 2.12, 0.25, 7.55).rotation.y = -0.4 * side;
          block(moving, red, -2.45, 0.16, side * 7.27, 1.5, 0.85, 0.12).rotation.x = 0.4 * side;
          block(moving, white, -5.3, 0.36, side * 1.8, 1.27, 0.17, 3.4).rotation.y = -0.39 * side;
          add(moving, drum, blue, 0.5, -0.68, side * 3.1, 0.58, 1.99, 0.58).rotation.z = Math.PI / 2;
          add(moving, drum, 0x141822, 1.5, -0.68, side * 3.1, 0.48, 0.03, 0.48).rotation.z = Math.PI / 2;
          add(moving, ring, white, 1.53, -0.68, side * 3.1, 0.54, 0.54, 0.54).rotation.y = Math.PI / 2;
          for (let j = 0; j < 15; j++) sphere(moving, glass, -3 + j * 0.52, 0.14, side * 0.91, 0.109);
          for (const x of [-1.65, 4.5]) {
            block(moving, steel, x, -1, side * 0.52, 0.08, 1.27, 0.08);
            add(moving, wheel, 0x202329, x, -1.54, side * 0.52, 0.25, 0.2, 0.25).rotation.x = Math.PI / 2;
          }
          for (let j = 0; j < 9; j++) sphere(g, gold, j * 2 - 8, 0.66, side * 2.4, 0.09);
        }
        for (let j = -3; j <= 3; j++) block(g, white, 2 * j, 0.623, 0, 1, 0.032, 0.25);
        add(g, frustum, white, -7, 3.14, -7, 1.32, 5.54, 1.32);
        add(g, drum, glass, -7, 6.55, -7, 1.87, 1.7, 1.87);
        add(g, drum, white, -7, 7.45, -7, 2.14, 0.27, 2.14);
        sphere(g, concrete, -7, 8.26, -7, 0.93);
        tick = (t, x, y) => {
          const lift = Math.min(10, y / 900);
          const climb = Math.min(t, 1) * lift;
          const cruise = t > 0 && lift > 0.2 ? 0.18 * Math.sin(t * 1.8) : 0;
          moving.position.y = 2.39 + climb + cruise;
        };
        break;
      }
      case 'port': {
        shadow(g, 0, 1.968, 0, 18.3, 6.6);
        for (const side of sides) {
          for (let j = 0; j < 7; j++) {
            const xx = side * (4.58 + 0.63 * j);
            block(g, white, xx, 1.999, 2.05 + 0.21 * j, 0.55, 0.018, 0.08).rotation.y = -side * 0.31;
          }
        }
        for (const x of [-6, 0, 6]) {
          block(g, steel, x, 2.42, -7, 2.7, 0.45, 1.58);
          joint(g, gold, [x - 1.19, 2.42, -7], [x, 6.5, -7], 0.24);
          joint(g, gold, [x + 1.19, 2.42, -7], [x, 6.5, -7], 0.24);
          for (let j = 0; j < 7; j++) block(g, steel, x + 0.33, 2.94 + j * 0.48, -6.68, 0.54, 0.075, 0.1);
        }
        block(g, steel, 0, 1.03, 1.2, 19, 1.32, 14.6);
        block(g, ocean, 0, 1.81, 1.2, 18.96, 0.3, 14.5);
        for (let j = 0; j < 12; j++) {
          block(g, j % 2 ? white : gold, -8.25 + 1.5 * j, 1.92, -6, 0.95, 0.22, 0.15);
          block(g, 0x243342, -8.25 + 1.5 * j, 1.12, 8.53, 0.26, 1.12, 0.16);
        }
        block(g, asphalt, 0, 1.2, -8, 19, 1.8, 4);
        for (const x of [-6, 0, 6]) {
          block(g, gold, x, 5, -7, 0.59, 7, 0.59);
          joint(g, gold, [x, 7, -7], [x, 10, -1], 0.28);
          joint(g, steel, [x, 8.3, -7], [x, 10, -1], 0.08);
          block(g, steel, x, 8.48, -1, 0.07, 3, 0.07);
          block(g, glass, x + 0.53, 7, -7, 0.9, 1.5, 1.32);
          block(g, gold, x, 6.91, -1, 1.2, 0.36, 1.6);
        }
        shell(moving, blue, [
          [-7.6, 0.15, 0, 0],
          [-7, 0.05, 1.22, 2.24],
          [-5, 0, 1.42, 2.6],
          [4, 0, 1.42, 2.6],
          [6.62, 0.1, 1.41, 1.95],
          [8.55, 0.94, 0.88, 0.08],
          [8.7, 1.6, 0, 0]
        ]);
        block(moving, steel, -0.11, 0.99, 0, 13.8, 0.46, 4.38);
        block(moving, white, -4.68, 2.45, 0, 3, 2.75, 4);
        block(moving, white, -4.68, 4.06, 0, 4, 0.26, 4.7);
        block(moving, glass, -4.68, 3.42, 0, 3.35, 0.67, 4.14);
        block(moving, steel, -4.68, 5, 0, 0.12, 2, 0.12);
        block(moving, white, -4.68, 5.68, 0, 0.18, 0.16, 1.85);
        for (const side of sides) {
          for (let j = 0; j < 6; j++) {
            block(moving, white, -6.2 + 0.6 * j, 3.42, 2.08 * side, 0.055, 0.7, 0.05);
            block(moving, glass, -5.9 + 0.48 * j, 2.42, 2.01 * side, 0.31, 0.38, 0.05);
          }
          block(moving, red, -5.35, 4.72, side * 1.42, 0.65, 1.16, 0.54);
          block(moving, asphalt, -5.35, 5.29, side * 1.42, 0.67, 0.23, 0.56);
        }
        for (const side of sides) {
          for (let j = 0; j < 3; j++) {
            block(moving, [gold, red, mint][j], -1.68 + j * 2.64, 2.45, side * 1.12, 2.54, 2.3, 2.19);
            for (let k = 0; k < 9; k++)
              block(moving, copper, -2.8 + j * 2.64 + k * 0.28, 2.47, side * 2.24, 0.045, 2.14, 0.07);
          }
        }
        tick = (t, x, y) => {
          moving.position.y = 2.31 - Math.min(0.83, y * 0.4) + 0.05 * Math.sin(t * 2);
          moving.rotation.x = 0.026 * Math.sin(t * 1.35);
        };
        break;
      }
      case 'bridge': {
        block(g, ocean, 0, 0.65, 0, 19, 0.51, 16);
        block(g, asphalt, 0, 3, 0, 19, 0.7, 5);
        for (let j = -8; j <= 8; j += 2) block(g, white, j, 3.36, 0, 1, 0.03, 0.14);
        shadow(g, 0, 0.928, 0, 20, 6.5);
        for (const side of sides) {
          block(g, white, 0, 3.375, side * 1.87, 18, 0.037, 0.094);
          for (let n = -4; n <= 4; n++) {
            const x = n * 2;
            block(g, steel, x, 2.54, side * 2.28, 2.05, 0.086, 0.09);
            joint(g, steel, [x - 1, 2.54, side * 2.28], [x + 1, 2.99, side * 2.28], 0.08);
          }
        }
        const cables = [];
        for (const a of sides) {
          for (const side of sides) {
            block(g, red, a * 8, 6.4, side * 2.4, 0.7, 11.3, 0.7);
            block(g, concrete, a * 8, 1.42, side * 2.4, 1.88, 1.2, 1.88);
            const sag = (x) => 6.7 + 0.078 * x * x;
            for (let n = 0; n < 8; n++) {
              joint(g, white, [n * a, sag(n), side * 2.4], [(n + 1) * a, sag(n + 1), side * 2.4], 0.14);
              joint(g, white, [n * a, sag(n), side * 2.4], [n * a, 3.4, side * 2.4], 0.06);
            }
          }
          for (const y of [6.6, 9, 11.5]) block(g, red, a * 8, y, 0, 0.6, 0.45, 5);
          const cable = block(g, gold, 0, 0, 0, 1, 0.25, 0.25);
          cable.userData.independent = true;
          cables.push(cable);
          block(g, white, 0, 3.93, 2.4 * a, 20, 0.14, 0.18);
          for (let j = -9; j <= 9; j++) block(g, steel, j, 3.6, 2.4 * a, 0.09, 0.8, 0.09);
        }
        tick = (t, x) =>
          cables.forEach((o, j) => {
            const angle = (x * Math.PI) / 180,
              side = j ? 1 : -1;
            const l = 8 / Math.max(Math.sin(angle), Math.cos(angle));
            o.position.set((side * l * Math.cos(angle)) / 2, 3 + (l * Math.sin(angle)) / 2, 0);
            o.scale.x = l;
            o.rotation.z = angle * side;
          });
        break;
      }
      case 'sport':
        for (let row = 0; row < 4; row++) {
          block(g, concrete, 0, 0.55 + 0.39 * row, -7.2 - row, 17, 0.44, 1);
          for (let n = -10; n < 11; n++) {
            if (n % 6 === 0) continue;
            block(g, n % 4 ? blue : red, 0.79 * n, 0.85 + row * 0.39, -7.25 - row, 0.68, 0.21, 0.71);
            block(
              g,
              n % 4 ? blue : red,
              0.79 * n,
              1.15 + row * 0.39,
              -7.56 - row,
              0.68,
              0.59,
              0.09
            ).rotation.x = -0.13;
          }
        }
        block(g, timber, 0, 0.5, 0, 19, 0.2, 13);
        for (const side of sides) {
          block(g, blue, side * 7.42, 0.61, 0, 3.23, 0.02, 4.83);
          add(g, thinRing, white, side * 5.8, 0.65, 0, 2.4, 2.4, 2.4).rotation.x = Math.PI / 2;
          for (let j = 0; j < 10; j++) {
            const a = (j * Math.PI) / 5;
            joint(
              g,
              white,
              [side * 8 + 0.8 * Math.sin(a), 4.4, 0.8 * Math.cos(a)],
              [side * 8 + 0.59 * Math.cos(a), 3.27, 0.59 * Math.sin(a)],
              0.049
            );
          }
        }
        for (let j = 0; j < 3; j++)
          add(moving, thinRing, asphalt, 0, 0, 0, 0.59, 0.59, 0.59).rotation.y = (j * Math.PI) / 3;
        add(g, ring, white, 0, 0.64, 0, 3, 3, 3).rotation.x = Math.PI / 2;
        sphere(moving, 0xe67825, 0, 0, 0, 0.58);
        for (const side of [-1, 1]) {
          block(g, white, 0, 0.62, side * 6, 19, 0.04, 0.12);
          block(g, white, side * 9, 0.62, 0, 0.12, 0.04, 12);
          block(g, steel, side * 9, 2.9, 0, 0.18, 5, 0.18);
          block(g, white, side * 8.9, 5, 0, 0.14, 1.85, 3.5);
          add(g, ring, red, side * 8, 4.4, 0, 0.81, 0.81, 0.81).rotation.x = Math.PI / 2;
        }
        block(g, white, 0, 0.62, 0, 0.13, 0.04, 12);
        tick = (t, x, y) => {
          const a = ((run?.s === s ? run.angle : 45) * Math.PI) / 180;
          const vx = Math.max(0.5, x * Math.cos(a));
          const cycle = Math.max(1.1, y / vx) + 0.9;
          const lt = run?.s === s || t === 0 ? t : t % cycle;
          const u = Math.min(1, (lt * vx) / Math.max(0.5, y));
          // Scale both axes together for the elevated launch.
          const span = Math.min(15, 34 / Math.tan(a));
          moving.position.set(-7.5 + span * u, 1.4 + span * Math.tan(a) * u * (1 - u), 0);
          moving.rotation.z = -u * 10;
        };
        break;
      case 'scope':
        for (let j = 0; j < 36; j++) {
          const a = (j * Math.PI) / 18;
          block(g, steel, 6.49 * Math.cos(a), 4.56, 6.49 * Math.sin(a), 0.053, 0.96, 0.053);
        }
        add(g, drum, steel, 0, 4.06, 0, 6.62, 0.16, 6.62);
        add(g, thinRing, steel, 0, 5.01, 0, 6.48, 6.48, 6.48).rotation.x = Math.PI / 2;
        for (let j = 0; j < 4; j++) block(g, concrete, 0, 0.47 + 0.12 * j, 8 - j * 0.42, 3.2, 0.22, 0.58);
        for (const side of sides) {
          block(g, steel, side * 0.97, 2, 6.39, 0.11, 3.66, 0.14);
          block(g, copper, side * 1.23, 2.83, 6.09, 0.24, 0.45, 0.28);
        }
        add(g, drum, white, 0, 2, 0, 6, 4, 6);
        add(
          g,
          new T.SphereGeometry(1, 48, 20, 0, 2 * Math.PI, 0, Math.PI / 2),
          white,
          0,
          4,
          0,
          5.9,
          5.9,
          5.9
        );
        for (let j = 0; j < 14; j++)
          add(g, new T.TorusGeometry(1, 0.009, 4, 32, Math.PI), steel, 0, 4, 0, 5.92, 5.92, 5.92).rotation.y =
            (j * Math.PI) / 14;
        block(g, glass, 0, 2, 6.08, 2, 3.6, 0.45);
        block(g, steel, 0, 3.93, 6.77, 3, 0.24, 2);
        add(moving, drum, glass, 3.87, 3.4, 0, 1.09, 0.1, 1.09).rotation.z = -0.85;
        add(moving, drum, mint, 0, 0, 0, 1, 10, 1).rotation.z = -0.85;
        moving.position.set(4, 8, 0);
        tick = (t, x) => moving.scale.setScalar(0.7 + x / 2600);
        for (const y of [-4, 3, 4.8])
          add(moving, drum, steel, Math.sin(0.85) * y, Math.cos(0.85) * y, 0, 1.26, 0.6, 1.26).rotation.z =
            -0.85;
        for (let n = 0; n < 24; n++)
          block(
            g,
            glass,
            5.99 * Math.cos((n * Math.PI) / 12),
            2.1,
            5.99 * Math.sin((n * Math.PI) / 12),
            0.15,
            1.9,
            1.27
          ).rotation.y = (-n * Math.PI) / 12;
        add(g, ring, copper, 0, 4, 0, 6, 6, 6).rotation.x = Math.PI / 2;
        break;
      case 'grid':
        for (const side of sides) {
          const x = 8.4 * side;
          block(g, glass, x, 1.89, 4.37, 1.71, 3.1, 1.62);
          for (let j = 0; j < 9; j++) block(g, steel, x, 1.35 + j * 0.16, 5.21, 1.21, 0.07, 0.11);
          block(g, gold, x, 3.08, 5.21, 0.41, 0.25, 0.11);
          for (let j = 0; j < 14; j++)
            block(g, steel, side * (0.69 + j * 0.49), 1.34, 6.2, 0.066, 1.88, 0.066);
          for (let j = 0; j < 4; j++) block(g, steel, side * 3.89, 0.63 + j * 0.53, 6.2, 6.62, 0.065, 0.065);
        }
        block(g, steel, 0, 0.46, 0, 17, 0.23, 6);
        for (const side of sides) {
          const z = -6 + side;
          for (const x of [-8, 8]) {
            block(g, steel, x, 5, z, 0.24, 9, 0.24);
            for (let j = 0; j < 5; j++)
              joint(g, steel, [x, 0.5 + j * 1.8, z], [x, 2.3 + j * 1.8, -6 - side], 0.12);
          }
          block(g, steel, 0, 9.5, -6 + side, 17, 0.3, 0.3);
          for (let x = -6; x <= 6; x += 3) {
            joint(g, copper, [x, 8, -6 + side], [x, 6.6, side], 0.09);
            for (let j = 0; j < 5; j++) add(g, drum, mint, x, 9.2 - j * 0.26, -6 + side, 0.33, 0.18, 0.33);
          }
        }
        for (let j = -1; j <= 1; j++) add(g, drum, blue, 5 * j, 3, 0, 1.8, 5, 1.8);
        for (let j = -1; j <= 1; j++) {
          for (let k = 0; k < 9; k++) add(g, drum, copper, 5 * j, 1 + k * 0.48, 0, 1.92, 0.12, 1.92);
          for (const side of [-1, 1]) add(g, drum, white, 5 * j + side * 0.86, 6.1, 0, 0.31, 1.45, 0.31);
        }
        for (const side of sides) {
          block(g, steel, side * 7, 6.19, 2.54, 0.25, 11.65, 0.41);
          for (let j = 0; j < 10; j++) block(g, white, side * 7, 6 + j * 0.6, 2.8, 0.32, 0.054, 0.08);
        }
        block(moving, gold, 0, 0, 2.54, 14, 0.3, 0.6);
        tick = (t, x, y) => (moving.position.y = 6 + Math.min(5.8, y / 500));
        break;
      case 'dam':
        for (const x of [-6, 0, 6]) {
          block(g, white, x, 13.43, 0.25, 2.86, 2.31, 1.72);
          block(g, glass, x, 13.63, 1.15, 2.45, 1.04, 0.13);
          block(g, blue, x, 14.63, 0.25, 3.27, 0.29, 2.28);
          for (const side of sides) {
            block(g, copper, x + side * 1.2, 10.91, 2.67, 0.154, 3.8, 0.154);
            block(g, steel, x + side * 1.2, 12.76, 1.67, 0.154, 0.154, 2.12);
          }
        }
        for (let j = 0; j < 8; j++) {
          const x = j * 2 - 7;
          joint(g, steel, [x - 1, 12.44, 1], [x + 1, 13.4, 1], 0.067);
          joint(g, steel, [x + 1, 12.44, 1], [x - 1, 13.4, 1], 0.067);
        }
        block(g, concrete, 0, 6.23, 1, 18, 11.6, 2);
        for (const side of sides) {
          block(g, steel, side * 8.9, 6.14, 4.11, 0.62, 11.6, 5.75);
          for (let k = 0; k < 10; k++) block(g, white, side * 8.9, 1.46 + k, 7, 0.44, 0.1, 0.1);
        }
        for (let n = -3; n <= 3; n++) {
          joint(g, concrete, [n * 2.5, 1, -6], [n * 2.5, 11, 0], 1.37);
          block(g, steel, n * 2.5, 12.27, 1, 2.4, 0.36, 2.5);
        }
        for (let j = -4; j <= 4; j++) {
          block(g, steel, j * 2, 12.74, 1, 0.09, 1.56, 0.1);
          block(g, concrete, j * 2, 6, 2.12, 0.5, 12, 0.45);
          block(g, blue, j * 2, 10.5, 2.34, 1.24, 2, 0.16);
        }
        block(g, steel, 0, 13.4, 1, 18, 0.13, 0.13);
        block(moving, ocean, 0, 0, 4.53, 17, 1, 4.7);
        tick = (t, x) => {
          moving.scale.y = x / 3;
          moving.position.y = 0.5 + x / 6;
        };
        break;
      case 'hospital':
        // Rear diagnostic wing, overhead glazed walkway and its trussed supports.
        block(g, concrete, 0, 3.65, -9.04, 17.8, 6.56, 3.68);
        block(g, white, 0, 7, -9.04, 18.24, 0.28, 4.18);
        for (const y of [2.1, 4.86]) {
          for (const side of sides) block(g, glass, 0, y, -9.04 + side * 1.86, 17.63, 1.44, 0.12);
          for (let j = -5; j <= 5; j++) block(g, white, j * 1.57, y, -10.99, 0.14, 1.48, 0.12);
        }
        block(g, glass, 0, 4.92, -5.34, 3.4, 1.85, 3.7);
        for (const y of [3.96, 5.91]) block(g, steel, 0, y, -5.34, 3.69, 0.17, 3.9);
        for (const side of sides) {
          const x = side * 1.76;
          for (let j = 0; j < 3; j++)
            joint(g, white, [x, 4.02, -7.1 + j * 1.2], [x, 5.84, -5.9 + j * 1.2], 0.12);
          block(g, white, side * 7.88, 7.96, 0, 3.43, 0.19, 7.45);
          block(g, glass, side * 7.88, 8.28, -1.36, 2.14, 0.08, 2.89).rotation.x = -0.18;
          for (const h of [1.67, 4.03, 6.39]) {
            for (let j = 0; j < 4; j++)
              block(g, white, side * 6.54, h + 0.16 * j, 3.79, 5.14, 0.051, 0.4).rotation.x = 0.42;
            block(g, glass, side * 6.44, h + 0.17, -3.55, 5.21, 1.47, 0.14);
          }
          for (const z of [-1.12, 0.21]) {
            add(g, drum, asphalt, side * 5.03, 11.29, z, 0.592, 0.1, 0.592);
            add(g, ring, white, side * 5.03, 11.38, z, 0.555, 0.555, 0.555).rotation.x = Math.PI / 2;
            for (let j = 0; j < 3; j++)
              block(g, steel, side * 5.03, 11.365, z, 1.018, 0.053, 0.114).rotation.y = (Math.PI * j) / 3;
          }
          for (let j = 0; j < 3; j++) {
            for (let k = 0; k < 3; k++) {
              block(g, steel, side * (4.9 + 1.65 * k), 2 + j * 2.35, 3.68, 0.065, 1.67, 0.11);
              block(g, glass, side * 9.48, 2 + j * 2.31, -2.12 + 2 * k, 0.16, 1.66, 1.58);
            }
            block(g, copper, side * 3.28, 1.12 + j * 2.67, 3.58, 0.18, 2.68, 0.2);
          }
          for (let j = 0; j < 6; j++) block(g, steel, side * 5.03, 10.79, -1.52 + 0.44 * j, 2.02, 0.71, 0.34);
          block(g, white, side * 5.03, 11.18, -0.45, 2.08, 0.15, 2.8);
          for (let j = 0; j < 5; j++) block(g, white, side * 4.43, 0.406, j * 0.58 + 4.67, 2.32, 0.045, 0.33);
        }
        block(g, white, 0, 1.98, 3.79, 0.107, 3.29, 0.09);
        block(g, white, 0, 5, 0, 13, 10, 7);
        block(g, glass, 0, 1.97, 3.6, 5.44, 3.2, 0.3);
        block(g, steel, 0, 3.65, 4.63, 7.14, 0.23, 2.6);
        for (const side of sides) {
          block(g, steel, side * 3.26, 2, 5.65, 0.21, 3.34, 0.21);
          for (let j = 0; j < 3; j++) block(g, white, side * 6.45, 2.9 + j * 2.35, 3.8, 5.97, 0.12, 0.68);
        }
        add(g, drum, steel, 0, 10.49, 0, 3.34, 0.3, 3.34);
        add(g, ring, white, 0, 10.68, 0, 2.64, 2.64, 2.64).rotation.x = Math.PI / 2;
        for (const x of [-1, 1]) block(g, white, x, 10.68, 0, 0.4, 0.08, 3);
        block(g, white, 0, 10.68, 0, 2, 0.08, 0.4);
        for (const a of [0, 1]) block(g, red, 0, 6.8, 3.6, a ? 1.4 : 5, a ? 5 : 1.4, 0.5);
        for (const side of [-1, 1]) {
          block(g, concrete, side * 7.7, 4.1, 0, 3.5, 7.6, 7);
          for (let j = 0; j < 3; j++)
            for (let k = 0; k < 3; k++)
              block(g, glass, side * (4.9 + k * 1.65), 2 + j * 2.35, 3.52, 1.34, 1.6, 0.22);
        }
        block(g, mint, 0, 10.15, 0, 13.5, 0.35, 5.7);
        for (const side of sides) {
          block(g, steel, side * 2.5, 4.66, 6.65, 0.23, 8.6, 0.25);
          for (let n = 0; n < 9; n++) block(g, white, side * 2.5, 1 + n, 6.8, 0.33, 0.065, 0.1);
        }
        block(moving, mint, 0, 0, 6.65, 5, 0.12, 0.48);
        tick = (t, x, y) => (moving.position.y = 1 + Math.min(8, y / 20));
        break;
      case 'wave_resonance': {
        for (const side of sides) {
          for (let col = 0; col < 4; col++) {
            const z = -4.5 + 3 * col;
            block(g, white, side * 9.23, 6.55, z, 0.74, 0.37, 2.84);
            block(g, gold, side * 9.23, 6.8, z, 0.39, 0.16, 1.57);
            for (let j = 0; j < 4; j++) block(g, steel, side * 9.44, 1.78 + j * 1.2, z, 0.21, 0.115, 2.98);
          }
        }
        for (let j = -8; j <= 8; j++)
          block(g, j % 2 ? gold : white, j, 1.05, 6.01, 0.095, j % 2 ? 0.32 : 0.64, 0.16);
        block(g, steel, 0, 0.75, 0, 18.9, 0.76, 12);
        for (const side of sides) {
          block(g, steel, 9.16 * side, 3.4, 0, 0.5, 5.93, 12);
          railings(g, 0, 1.16, side * 5.84, 18);
        }
        const sheet = new T.PlaneGeometry(18, 10.8, 96, 10);
        sheet.rotateX(-Math.PI / 2);
        const wave = add(moving, sheet, ocean, 0, 0, 0, 1, 1, 1);
        wave.name = 'Dalga yüzeyi';
        const points = sheet.attributes.position,
          normals = sheet.attributes.normal;
        points.setUsage(T.DynamicDrawUsage);
        normals.setUsage(T.DynamicDrawUsage);
        // Bounds include both folded skirts and every crest, without a per-frame scan.
        sheet.boundingBox = new T.Box3(new T.Vector3(-9, 1.1, -4.33), new T.Vector3(9, 5.05, 4.33));
        sheet.boundingSphere = sheet.boundingBox.getBoundingSphere(new T.Sphere());
        let lastTime, lastFrequency, lastWavelength;
        // Fold the outside rows down into the tank to show the cross-section.
        for (let n = 0; n <= 96; n++) {
          points.setZ(n, points.getZ(n + 97));
          points.setZ(n + 970, points.getZ(n + 873));
          points.setY(n, 1.1);
          points.setY(n + 970, 1.1);
          normals.setXYZ(n, 0, 0, -1);
          normals.setXYZ(n + 970, 0, 0, 1);
        }
        tick = (t, x, y) => {
          if (t === lastTime && x === lastFrequency && y === lastWavelength) return;
          lastWavelength = y;
          lastTime = t;
          lastFrequency = x;
          const k = (2 * Math.PI) / y;
          for (let j = 97; j < points.count - 97; j++) {
            const a = points.getX(j) * k - 2 * Math.PI * x * t,
              b = 2 * a + points.getZ(j);
            points.setY(j, 3.45 + 1.51 * Math.sin(a) + 0.08 * Math.cos(b));
            // Unit normal of the height field (-dh/dx, 1, -dh/dz).
            const nz = 0.08 * Math.sin(b),
              nx = k * (2 * nz - 1.51 * Math.cos(a));
            const inv = 1 / Math.sqrt(1 + nx * nx + nz * nz);
            normals.setXYZ(j, nx * inv, inv, nz * inv);
          }
          points.needsUpdate = normals.needsUpdate = true;
        };
        break;
      }
      case 'sound':
        block(g, asphalt, 0, 6, -6.12, 14.4, 9.11, 0.48);
        for (let n = -12; n <= 12; n++) {
          const y = 6 + Math.cos(n * 0.52) * 1.45;
          block(g, n % 3 ? mint : gold, n * 0.5, 6, -5.84, 0.22, y * 0.49, 0.12);
        }
        block(g, steel, 0, 11.71, -4.73, 18.38, 0.23, 3.54);
        for (const side of sides) {
          for (let j = 0; j < 8; j++) {
            joint(
              g,
              steel,
              [side * 8.71, j * 1.29 + 0.62, -5.9],
              [side * 9.31, j * 1.29 + 1.91, -5.9],
              0.127
            );
            joint(
              g,
              steel,
              [side * 9.31, j * 1.29 + 0.62, -5.9],
              [side * 8.71, j * 1.29 + 1.91, -5.9],
              0.127
            );
          }
          block(g, steel, side * 9.31, 6, -5.9, 0.23, 11, 0.23);
        }
        for (let j = 0; j < 4; j++) block(g, timber, 0, 1.68 - j * 0.4, 6.81 + j * 0.56, 7, 0.41, 0.56);
        for (const side of sides) {
          block(g, steel, side * 8.8, 6, -6, 0.41, 11, 0.41);
          block(g, steel, 0, 11 + side * 0.5, -6, 18, 0.2, 0.2);
        }
        for (let j = -8; j <= 8; j++) {
          block(g, steel, j, 11, -6, 1.41, 0.11, 0.11).rotation.z = j % 2 ? 0.785 : -0.785;
          add(g, frustum, j % 2 ? gold : mint, j, 10, -6, 0.39, 0.8, 0.39);
        }
        block(g, blue, 0, 1, 0, 19, 1.8, 13);
        for (const side of [-1, 1]) {
          block(g, steel, 9 * side, 3.2, 0, 0.52, 6, 12);
          block(g, steel, 7.54 * side, 4.8, -3.6, 3.1, 6.6, 2);
          for (const h of [3.5, 6.4]) {
            add(g, drum, 0x141822, 7.54 * side, h, -2.5, 1.33, 0.42, 1.33).rotation.x = Math.PI / 2;
            sphere(g, blue, 7.54 * side, h, -2.36, 0.68);
          }
        }
        for (let j = 0; j < 18; j++) block(moving, j % 2 ? mint : gold, j - 8.5, 3, 0, 0.72, 1, 4);
        tick = (t, x, y) =>
          moving.children.forEach((o, j) => (o.position.y = 4 + 1.7 * Math.sin(j * (x / 450) - 3 * t)));
        break;
      case 'quantum':
        for (const h of [0.54, 0.89, 1.17])
          add(g, thinRing, copper, 0, h, 0, 6, 6, 6).rotation.x = Math.PI / 2;
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4;
          const x = 7 * Math.sin(a),
            z = 7 * Math.cos(a);
          add(g, drum, steel, x, 1.29, z, 0.27, 1.85, 0.27);
          add(g, drum, mint, x, 2.32, z, 0.26, 0.31, 0.26);
        }
        add(g, drum, glass, 0, 1.45, 0, 4.37, 0.24, 4.37);
        add(g, drum, steel, 0, 0.86, 0, 6, 0.86, 6);
        add(g, ring, mint, 0, 1.32, 0, 5.5, 5.5, 5.5).rotation.x = Math.PI / 2;
        for (let j = 0; j < 10; j++)
          sphere(g, j % 2 ? red : mint, Math.cos(j * 2) * 1.2, 8.89 + Math.sin(j * 2) * 1.24, Math.sin(j), 1);
        for (let j = 0; j < 36; j++) {
          const a = (j * Math.PI) / 18;
          block(
            g,
            j % 3 ? steel : gold,
            6.35 * Math.sin(a),
            1,
            6.35 * Math.cos(a),
            0.17,
            0.28,
            0.84
          ).rotation.y = a;
        }
        moving.position.y = 8.89;
        for (let j = 0; j < 3; j++)
          add(moving, thinRing, blue, 0, 0, 0, 7, 7, 7).rotation.y = (j * Math.PI) / 3;
        sphere(moving, gold, 7, 0, 0, 0.75);
        tick = (t, x) => (moving.rotation.z = t * (1240 / x));
        break;
      case 'quake':
        block(g, concrete, 0, 0.529, 0, 13, 0.31, 11);
        // Fixed reaction frame and displacement gauges stay still while
        // the specimen pivots. Place the towers beyond maximum lateral travel.
        for (let j = 0; j < 4; j++) {
          for (let k = -3; k <= 3; k++) block(moving, glass, 1.33 * k, 2.45 + j * 3, -3.66, 1.21, 2.43, 0.16);
          block(moving, white, 0, 3.38 + j * 3, 3.84, 9.31, 0.105, 0.34);
        }
        for (let n = 0; n < 8; n++)
          block(g, n % 2 ? gold : asphalt, n * 1.57 - 5.52, 0.716, 5.12, 1.54, 0.08, 0.59);
        for (const side of sides) {
          const x = side * 7.7;
          block(g, concrete, x, 0.67, 0, 2.78, 0.61, 10.2);
          for (const z of [-2, 2]) {
            block(g, steel, x, 7.39, z, 0.55, 12.85, 0.52);
            block(g, gold, x, 1.62, z, 0.73, 1.41, 0.7);
            add(g, drum, steel, x - side * 1.2, 1.37, z, 0.29, 2.02, 0.29).rotation.z = Math.PI / 2;
            add(g, drum, concrete, x - side * 2.4, 1.37, z, 0.182, 0.82, 0.182).rotation.z = Math.PI / 2;
          }
          block(g, steel, x, 13.83, 0, 0.82, 0.24, 4.7);
          for (let f = 0; f < 4; f++) {
            const y = 1.63 + 3 * f;
            joint(g, steel, [x, y, 2], [x, y + 3, -2], 0.17);
            joint(g, steel, [x, y, -2], [x, y + 3, 2], 0.17);
            block(g, gold, x, y, 0, 0.72, 0.22, 4.66);
            block(g, asphalt, x - side * 0.37, y, 0, 0.21, 0.54, 0.63);
            block(g, red, x - side * 0.48, y, 0, 0.036, 0.293, 0.293);
            block(moving, steel, side * 4.72, 1.66 + 3 * f, 0, 0.13, 0.12, 7.53);
          }
          block(moving, concrete, side * 2.42, 13.82, -1.6, 3.36, 1.23, 2.36);
          for (let n = 0; n < 8; n++)
            block(moving, steel, side * 2.42, 14.49, -2.61 + n * 0.27, 3.19, 0.12, 0.12);
        }
        for (let j = 0; j < 4; j++) {
          for (const side of sides) {
            for (const z of [-3, 3]) block(moving, steel, side * 4.57, 2.5 + j * 3, z, 0.26, 3, 0.26);
            for (const d of sides)
              joint(moving, white, [side * 4.57, 1 + j * 3, d * 3], [side * 4.57, 4 + j * 3, -d * 3], 0.18);
          }
          block(moving, white, 0, 1 + j * 3, 0, 10, 0.65, 8);
          for (let k = -3; k <= 3; k++) {
            block(moving, glass, k * 1.33, 2.45 + j * 3, 3.6, 1.21, 2.38, 0.2);
            block(moving, copper, k * 1.33 + 0.63, 2.45 + j * 3, 3.66, 0.09, 2.52, 0.36);
          }
          for (const a of [-1, 1]) block(moving, mint, a * 4, 2 + j * 3, 0, 0.6, 3, 6);
        }
        block(moving, steel, 0, 13, 0, 10, 0.38, 8);
        railings(moving, 0, 13.2, 3.83, 10);
        tick = (t, x, y) => {
          const lt = run?.s === s || t === 0 ? t : t % 7;
          moving.rotation.z = 0.09 * Math.sin((2 * Math.PI * lt) / Math.max(0.1, y)) * Math.exp(-lt * 0.34);
        };
        break;
      case 'rocket':
        for (const side of sides) {
          for (const h of [1, 4.58]) {
            add(g, drum, steel, 6, h, 3 * side, 1.92, 0.14, 1.92);
            add(g, drum, copper, 6, h + 0.14, 3 * side, 1.92, 0.064, 1.92);
          }
          block(g, copper, 6, 3.62, side * 4.94, 0.18, 5.03, 0.18);
          block(g, copper, 6, 6.14, side * 4, 0.18, 0.18, 2.03);
          add(g, drum, steel, 6, 6.51, 3 * side, 0.26, 0.67, 0.26);
          for (let j = 0; j < 7; j++) {
            block(g, steel, -4, 1.12 + j * 2, -2 + side * 0.94, 2.27, 0.16, 0.19);
            joint(g, copper, [-4 + side, 1.1 + j * 2, -3], [-4 + side, 3.1 + j * 2, -1], 0.11);
          }
          block(g, steel, -4 + side, 7.39, -3, 0.17, 14.1, 0.17);
          block(g, white, -4, 12.38, -2 + side * 0.2, 3.31, 0.14, 0.14);
        }
        for (let k = 0; k < 16; k++) {
          const a = (k * Math.PI) / 8;
          block(
            moving,
            k % 2 ? asphalt : white,
            1.71 * Math.cos(a),
            8,
            0.0 + 1.71 * Math.sin(a),
            0.116,
            1.47,
            0.47
          ).rotation.y = -a;
        }
        add(moving, drum, white, 0, 5, 0, 1.7, 9, 1.7);
        add(g, drum, steel, 0, 0.55, 0, 5, 0.4, 5);
        for (const side of [-1, 1]) {
          block(g, steel, -4 + side, 7, -2, 0.23, 14, 0.23);
          add(moving, drum, red, side * 1.98, 3, 0, 0.57, 5, 0.57);
          add(moving, drum, steel, side * 1.98, 0.61, 0, 0.7, 0.5, 0.7);
        }
        for (let j = 0; j < 7; j++) {
          block(g, copper, -4, 1 + j * 2, -2, 2, 0.16, 0.2);
          block(g, steel, -4, 2 + j * 2, -2, 2.81, 0.12, 0.17).rotation.z = j % 2 ? 0.78 : -0.78;
        }
        for (let y of [2, 7, 9]) add(moving, drum, steel, 0, y, 0, 1.74, 0.32, 1.74);
        add(moving, new T.ConeGeometry(1.7, 4, 32), white, 0, 11.5, 0, 1, 1, 1);
        for (const side of sides) {
          add(moving, new T.ConeGeometry(0.57, 1.7, 20), white, side * 1.98, 6.35, 0, 1, 1, 1);
          add(moving, frustum, steel, side * 0.72, 0.51, 0, 0.64, 0.94, 0.64);
          block(g, white, -4, 6, -2 + side, 1.98, 0.2, 2);
          add(g, drum, white, 6, 2.68, side * 3, 1.88, 4.4, 1.88);
          sphere(g, white, 6, 4.7, side * 3, 1.86);
        }
        block(g, steel, -4, 13.58, -2, 0.12, 4, 0.12);
        tick = (t, x, y) =>
          (moving.position.y = 1 + Math.max(0, Math.min(8, (y * (run?.s === s ? t : 0) ** 2) / 2)));
        break;
      case 'wind_power': {
        block(g, hedge, 0, 0.391, 0, 18.26, 0.057, 18.24);
        for (const side of sides) {
          add(g, drum, concrete, side * 5.4, 0.603, -5, 1.35, 0.37, 1.35);
          for (let row = 0; row < 2; row++)
            for (let n = 0; n < 3; n++) {
              const x = side * (3.6 + n * 1.8),
                z = 3 + row * 2.8;
              block(g, glass, x, 1.45, z, 1.71, 0.147, 2.5).rotation.x = 0.38;
              block(g, steel, x, 0.81, z, 0.14, 1, 0.17);
              for (let k = 0; k < 5; k++)
                block(g, white, x, 1.535 - k * 0.173 + 0.346, z + 0.437 * (k - 2), 1.71, 0.034, 0.046);
            }
        }
        for (let k = 0; k < 10; k++) block(g, concrete, 0, 0.45, k * 0.8 + 1.35, 1.36, 0.092, 0.68);
        add(g, frustum, white, 0, 5.27, -1, 0.75, 9.46, 0.75);
        for (const side of sides) {
          add(g, frustum, white, side * 5.4, 3.96, -5, 0.51, 7, 0.51);
          add(g, ball, steel, side * 5.4, 7.46, -5, 0.56, 0.55, 0.98);
        }
        moving.name = 'Rüzgâr parkı ana rotoru';
        moving.position.y = 10;
        sphere(moving, white, 0, 0, 0.3, 0.84);
        block(g, steel, 0, 10, -1.2, 1.33, 1.22, 2);
        add(g, drum, concrete, 0, 0.89, -1, 2, 0.98, 2);
        for (let j = 0; j < 3; j++) {
          const a = (j * Math.PI * 2) / 3;
          add(moving, ball, white, -3 * Math.sin(a), 3 * Math.cos(a), 0, 0.47, 3.44, 0.22).rotation.z = a;
          block(moving, red, -6 * Math.sin(a), 6 * Math.cos(a), 0, 0.39, 0.58, 0.23).rotation.z = a;
        }
        const satellites = sides.map((side) => {
          const rotor = moving.clone();
          rotor.scale.setScalar(0.55);
          rotor.position.set(side * 5.4, 7.46, -4);
          g.add(rotor);
          batch(rotor, i);
          return rotor;
        });
        tick = (t, x) => {
          if (x < 3 || x >= 22) return;
          const maxSpeed = (18 * Math.PI) / 30; // 18 rpm
          moving.rotation.z = t * Math.min(maxSpeed, x * 0.19);
          satellites.forEach((o, n) => (o.rotation.z = t * Math.min(maxSpeed, x * 0.24) + n));
        };
        break;
      }
    }
    batch(g, i);
    if (s.id !== 'sound') batch(moving, i);
    g.traverse((o) => {
      if (o.isMesh) {
        o.userData.station = i;
        o.castShadow = o.receiveShadow = !o.userData.contact && !o.userData.label;
      }
    });
    return { g, tick, readout };
  }
  let run = null;
  // Bake the default pose into one draw per distant station. Keep the original
  // moving hierarchy for close views, and downsample common curved primitives.
  const distantPaint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.71 });
  const simple = new Map([
    [ball, new T.SphereGeometry(1, 8, 5)],
    [drum, new T.CylinderGeometry(1, 1, 1, 8)],
    [wheel, new T.CylinderGeometry(1, 1, 1, 8)],
    [ring, new T.TorusGeometry(1, 0.055, 4, 18)]
  ]);
  function bakeStation(g, i) {
    const vertices = [],
      indices = [],
      colors = [],
      m = new T.Matrix4(),
      instance = new T.Matrix4();
    const v = new T.Vector3(),
      color = new T.Color(),
      scale = new T.Vector3();
    g.updateMatrixWorld(true);
    const inverse = g.matrixWorld.clone().invert();
    g.traverseVisible((o) => {
      if (!o.isMesh || o.userData.contact || o.userData.label) return;
      const geo = simple.get(o.geometry) || o.geometry;
      const attr = geo.attributes.position;
      for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
        m.multiplyMatrices(inverse, o.matrixWorld);
        if (o.isInstancedMesh) {
          o.getMatrixAt(k, instance);
          m.multiply(instance);
        }
        scale.setFromMatrixScale(m);
        if (geo === box && scale.x * scale.y * scale.z < 0.04) continue;
        color.copy(o.material.color);
        if (o.instanceColor) o.getColorAt(k, color);
        const offset = vertices.length / 3;
        for (let j = 0; j < attr.count; j++) {
          v.fromBufferAttribute(attr, j).applyMatrix4(m);
          vertices.push(v.x, v.y, v.z);
          colors.push(color.r, color.g, color.b);
        }
        for (let j = 0; j < (geo.index?.count ?? attr.count); j++)
          indices.push(offset + (geo.index ? geo.index.getX(j) : j));
      }
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, distantPaint);
    mesh.name = 'Uzak görünüm · ' + stations[i].name;
    mesh.userData.station = i;
    mesh.receiveShadow = true;
    roots[i].add(mesh);
    return mesh;
  }
  // Cheap silhouettes keep all sites identifiable while detailed geometry is built.
  // They only borrow the same primitive shapes and materials as the exhibits.
  const previews = roots.map((root, i) => {
    const preview = new T.Group();
    root.add(preview);
    const base = (color, w, h, d) => block(preview, color, 0, 0.36 + h * 0.5, 0, w, h, d);
    switch (stations[i].id) {
      case 'park':
        add(preview, ring, red, 0, 8.85, -2, 6.72, 6.72, 6.72);
        break;
      case 'race':
        base(asphalt, 19, 0.22, 7);
        block(preview, steel, 0, 2, -7, 17, 3, 5);
        break;
      case 'air':
        base(asphalt, 19, 0.23, 5);
        block(preview, white, 0, 2, 0, 13, 1.5, 2);
        block(preview, white, 0, 2, 0, 2, 0.5, 14);
        break;
      case 'port':
        base(ocean, 19, 1.6, 14);
        block(preview, blue, 0, 3, 0, 15, 2, 4);
        break;
      case 'bridge':
        base(ocean, 19, 0.6, 16);
        for (const side of sides) block(preview, red, side * 8, 6, 0, 1, 11, 5);
        block(preview, asphalt, 0, 3, 0, 19, 0.7, 5);
        break;
      case 'sport':
        base(timber, 19, 0.25, 13);
        break;
      case 'scope':
        add(preview, ball, white, 0, 4, 0, 6, 5.9, 6);
        break;
      case 'grid':
        for (const j of [-1, 0, 1]) add(preview, drum, blue, j * 5, 3, 0, 2, 5, 2);
        break;
      case 'dam':
        base(steel, 18, 11.6, 2);
        break;
      case 'hospital':
        base(white, 15, 9, 7);
        break;
      case 'sound':
        base(blue, 19, 1.54, 13);
        block(preview, steel, 0, 6, -6, 16, 10, 1);
        break;
      case 'quantum':
        add(preview, ring, blue, 0, 8.9, 0, 7, 7, 7);
        sphere(preview, red, 0, 8.9, 0, 2);
        break;
      case 'quake':
        base(glass, 10, 13, 8);
        break;
      case 'rocket':
        add(preview, frustum, white, 0, 7, 0, 1.8, 13, 1.8);
        break;
      case 'wind_power':
        base(white, 1, 10, 1);
        block(preview, white, 0, 10, 0, 12, 0.72, 0.72);
        break;
      case 'wave_resonance':
        base(ocean, 18, 3.5, 11);
        break;
    }
    for (const child of preview.children) child.userData.station = i;
    return preview;
  });
  const details = [];
  const pending = roots.map((_, i) => i);
  const projection = new T.Matrix4(),
    viewFrustum = new T.Frustum();
  const bounds = roots.map((r) => new T.Sphere(r.position.clone().add(new T.Vector3(0, 10, 0)), 21));
  function prepare(camera, defaults, economical) {
    if (!pending.length) return;
    const preferred = rider ? 0 : run ? stations.indexOf(run.s) : -1;
    // Adjacent islands can sit behind a close-up camera. Prefer exhibits
    // in front of the visitor before spending time on those behind them.
    const forward = camera.getWorldDirection(new T.Vector3());
    const offset = new T.Vector3();
    const priority = (i) => {
      if (i === preferred) return -1;
      offset.subVectors(roots[i].position, camera.position);
      return offset.lengthSq() + (offset.dot(forward) < 0 ? 1e6 : 0);
    };
    pending.sort((a, b) => priority(b) - priority(a));
    for (let count = 0; count < (economical ? 1 : 2) && pending.length; count++) {
      const i = pending.pop(),
        s = stations[i];
      const d = (details[i] = build(i));
      d.tick(0, s.initial, s.solve(s.initial, defaults));
      d.far = bakeStation(d.g, i);
      if (run?.s === s) d.readout(run.y, run.x);
      previews[i].removeFromParent();
      previews[i] = null;
    }
  }
  return {
    refreshLanguage() {
      details.forEach((d, i) =>
        d?.readout(run?.s === stations[i] ? run.y : undefined, run?.s === stations[i] ? run.x : undefined)
      );
    },
    start(s, x, y, time, settings) {
      if (run) details[stations.indexOf(run.s)]?.readout();
      run = { s, x, y, time, angle: s.id === 'sport' ? (settings?.secondary ?? 45) : null };
      details[stations.indexOf(s)]?.readout(y, x);
      rider = null;
    },
    room(done) {
      trophies.forEach((o, i) => (o.visible = done[i]));
    },
    ride(height, time) {
      rider = { height, time };
    },
    cancel() {
      rider = null;
    },
    pick(ray) {
      return ray.intersectObjects(roots, true).find(({ object }) => {
        for (let node = object; node; node = node.parent) if (!node.visible) return false;
        return roots[object.userData.station]?.visible;
      })?.object.userData.station;
    },
    update(camera, time, settings, reduced, lessonMode = false, economical = false) {
      waterTime(reduced ? 0 : time);
      room.visible = !lessonMode && camera.position.distanceToSquared(room.position) < 1200 ** 2;
      const height = rider?.height ?? (run?.s.id === 'park' ? run.x : 8);
      const duration = Math.hypot(18, height) * Math.sqrt(2 / (settings.gravity * height));
      const age = rider ? time - rider.time : run?.s.id === 'park' ? time - run.time : 0;
      const progress = Math.min(1, age / duration) ** 2;
      ramp(height, progress);
      if (rider) {
        camera.position.copy(roots[0].position).add(coach.position);
        camera.position.y += 1.6;
        camera.lookAt(camera.position.x + 18, camera.position.y - height, camera.position.z);
        if (age >= duration + 0.3) rider = null;
      }
      const defaults = { ...settings, secondary: undefined };
      prepare(camera, defaults, economical);
      camera.updateMatrixWorld();
      viewFrustum.setFromProjectionMatrix(
        projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      );
      roots.forEach((r, i) => {
        if (!details[i]) return;
        const near =
          camera.position.distanceToSquared(r.position) <
          (economical && run?.s !== stations[i] ? 54 : 78) ** 2;
        details[i].g.visible = near;
        details[i].far.visible = !near;
        if (!near || !viewFrustum.intersectsSphere(bounds[i])) return;
        const s = stations[i],
          active = run?.s === s;
        const x = active ? run.x : s.initial;
        details[i].tick(
          reduced ? 0 : active ? time - run.time : time,
          x,
          active ? run.y : s.solve(x, defaults)
        );
      });
    }
  };
}
