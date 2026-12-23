// Analytic hemisphere reflections, attenuated by the actual scene lighting.
// Local vehicles do not require an extra cubemap render or distant scene copies.
export function enamel(T, glazing = false) {
  const mat = new T.MeshStandardMaterial({
    roughness: glazing ? 0.14 : 0.24,
    metalness: glazing ? 0.22 : 0.36
  });
  mat.customProgramCacheKey = () => (glazing ? 'city-glazing' : 'city-enamel');
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 eye=normalize(vViewPosition);
      vec3 beam=inverseTransformDirection(reflect(-eye,normal), viewMatrix);
      float edge=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
      float sky=smoothstep(-.08,.21,beam.y);
      float rim=exp(-13.*abs(beam.y-.15));
      vec3 tint=mix(vec3(.05,.064,.085),vec3(.29,.55,.80),sky);
      tint=mix(tint,vec3(.87,.92,.99),.78*rim);
      float lit=clamp(dot(irradiance,vec3(.12)),.07,1.);
      outgoingLight += tint * lit * (${glazing ? '.35' : '.085'}+.43*edge);
      #include <opaque_fragment>
    `
    );
  };
  return mat;
}
// Local -Z is forward. Keep the body separate from the unsprung wheel instances.
// All shell parts use body-space vertices so a dent also moves lamps and trim.
export function playerCar(T, scene) {
  const root = new T.Group();
  root.name = 'Kordon · Otomobil';
  root.visible = false;
  scene.add(root);
  const paint = enamel(T);
  const glass = enamel(T, true);
  glass.color.setHex(0x122330);
  const dark = new T.MeshStandardMaterial({ color: 0x192632, roughness: 0.56 });
  const alloy = new T.MeshStandardMaterial({ color: 0xcccfd2, metalness: 0.52, roughness: 0.32 });
  const red = new T.MeshBasicMaterial({ color: 0xd31a20 });
  const white = new T.MeshBasicMaterial({ color: 0xfff6d8 });
  const batches = new Map();
  function append(g, m) {
    if (!batches.has(m)) batches.set(m, { positions: [], indices: [] });
    const { positions, indices } = batches.get(m),
      offset = positions.length / 3;
    positions.push(...g.attributes.position.array);
    for (const i of g.index.array) indices.push(offset + i);
    g.dispose();
  }
  function box(m, x, y, z, w, h, d, rx = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d, Math.ceil(w / 0.12), Math.ceil(h / 0.14), Math.ceil(d / 0.12));
    g.rotateX(rx).rotateZ(rz).translate(x, y, z);
    append(g, m);
  }
  // Tapered cross-sections. Each row gives z, half beam, sill, crown.
  function shell(m, rows, arches = false) {
    const g = new T.BoxGeometry(2, 1, 2, 18, 8, rows.length - 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const [z, width, base, top] = rows[Math.round(((1 + pos.getZ(i)) * (rows.length - 1)) / 2)];
      const u = pos.getX(i),
        v = pos.getY(i) + 0.5;
      const arch = arches ? Math.sqrt(Math.max(0, 0.455 ** 2 - (Math.abs(z) - 1.29) ** 2)) : 0;
      const bottom = arch ? Math.max(base, 0.35 + arch) : base;
      const x = u * width * (1 - (arches ? 0.06 : 0.15) * v ** 3 - 0.04 * (1 - v) ** 4);
      const y = bottom + v * (top - bottom) - 0.04 * v * Math.abs(u) ** 5;
      // Crown the bonnet and roof to break up flat highlights.
      const crown = 0.014 * v * (1 - u * u);
      const crease = arches ? 0.017 * Math.exp(-((v - 0.72) ** 2) / 0.0025) : 0;
      pos.setXYZ(i, x + u * crease, y + crown, z);
    }
    append(g, m);
  }
  const rows = [];
  for (let i = 0; i <= 86; i++) {
    const z = (i - 43) * 0.05,
      edge = Math.max(0, (Math.abs(z) - 1.83) / 0.32);
    rows.push([z, 0.962 - 0.126 * edge ** 2, 0.26 + 0.06 * edge, 0.999 + 0.032 * z - 0.1 * edge ** 2]);
  }
  shell(paint, rows, true);
  shell(glass, [
    [-1.29, 0.848, 0.924, 1.015],
    [-1.12, 0.89, 0.937, 1.128],
    [-0.51, 0.872, 0.95, 1.506],
    [-0.32, 0.875, 0.956, 1.551],
    [0.62, 0.86, 0.964, 1.551],
    [0.89, 0.858, 0.97, 1.51],
    [1.56, 0.826, 0.982, 1.125],
    [1.7, 0.81, 0.99, 1.05]
  ]);
  shell(paint, [
    [-0.5, 0.728, 1.464, 1.523],
    [-0.31, 0.76, 1.483, 1.588],
    [0.6, 0.753, 1.483, 1.594],
    [0.84, 0.753, 1.456, 1.56],
    [0.965, 0.744, 1.409, 1.492]
  ]);
  for (const s of [-1, 1]) {
    // Rocker trim, fender lips, hood creases and headlight surrounds.
    for (const axle of [-1, 1]) {
      const arch = new T.TorusGeometry(0.451, 0.024, 6, 28, Math.PI);
      arch.rotateY(Math.PI * 0.5).translate(0.94 * s, 0.35, axle * 1.29);
      append(arch, dark);
    }
    box(alloy, s * 0.972, 0.334, 0, 0.018, 0.018, 1.57);
    box(paint, s * 0.538, 0.944, -1.537, 0.04, 0.041, 0.81, -0.036);
    box(dark, s * 0.644, 0.46, -2.17, 0.275, 0.19, 0.042);
    box(white, s * 0.655, 0.479, -2.196, 0.136, 0.025, 0.014);
    box(white, s * 0.754, 0.704, -2.177, 0.031, 0.099, 0.017);
    box(red, s * 0.593, 0.485, 2.164, 0.267, 0.032, 0.018);
    box(alloy, s * 0.72, 1.525, 0.149, 0.029, 0.031, 1.32);
    box(dark, s * 0.945, 0.572, -0.8, 0.027, 0.516, 0.011);
    box(dark, s * 0.945, 0.586, 0.786, 0.027, 0.514, 0.011);
    box(dark, s * 0.82, 1.232, 0.12, 0.06, 0.548, 0.106, 0, 0.185 * s);
    box(paint, s * 0.794, 1.224, -0.856, 0.117, 0.966, 0.092, 0.992, 0.284 * s);
    box(paint, s * 0.771, 1.244, 1.222, 0.14, 0.942, 0.151, -1.03, 0.272 * s);
    box(alloy, s * 0.894, 0.991, 0.14, 0.035, 0.034, 2.56);
    box(dark, s * 0.946, 0.305, 0, 0.06, 0.108, 1.66);
    box(dark, s * 0.945, 0.622, 0.119, 0.024, 0.613, 0.017);
    for (const z of [-0.072, 0.72]) box(alloy, s * 0.946, 0.858, z, 0.043, 0.045, 0.19);
    box(dark, s * 0.936, 1.066, -0.841, 0.167, 0.057, 0.077);
    box(paint, s * 1.055, 1.096, -0.841, 0.212, 0.113, 0.176);
    box(alloy, s * 1.055, 1.096, -0.748, 0.19, 0.094, 0.012);
    box(dark, s * 0.593, 0.734, -2.151, 0.408, 0.114, 0.038);
    // Chrome projector bezels and optical lenses share the deformable shell.
    for (const x of [0.503, 0.671]) {
      append(new T.TorusGeometry(0.045, 0.009, 5, 16).translate(s * x, 0.735, -2.181), alloy);
      append(new T.SphereGeometry(0.039, 12, 8).scale(1, 1, 0.44).translate(s * x, 0.735, -2.18), white);
    }
    box(white, s * 0.586, 0.8, -2.174, 0.416, 0.017, 0.022, 0, s * 0.035);
    box(white, s * 0.786, 0.759, -2.174, 0.022, 0.094, 0.021, 0, -s * 0.08);
    for (let k = 0; k < 3; k++) box(dark, s * (0.35 + k * 0.12), 0.275, 2.103, 0.023, 0.103, 0.21, -0.2);
    box(alloy, s * 0.912, 0.424, 0.046, 0.026, 0.028, 1.57);
    box(dark, s * 0.37, 1.019, -1.214, 0.59, 0.018, 0.034, 0, s * 0.021);
    box(dark, s * 0.58, 1.012, -1.223, 0.064, 0.026, 0.051);
    box(alloy, s * 0.955, 1.094, -0.932, 0.11, 0.018, 0.022);

    box(dark, s * 0.583, 0.786, 2.153, 0.463, 0.142, 0.024);
    box(red, s * 0.583, 0.799, 2.171, 0.412, 0.057, 0.022);
    box(red, s * 0.764, 0.751, 2.171, 0.051, 0.121, 0.02);
    box(alloy, s * 0.615, 0.334, 2.182, 0.242, 0.091, 0.034);
    box(dark, s * 0.615, 0.334, 2.205, 0.205, 0.062, 0.02);
  }
  // Intake slats, centre badge and number plate share the panel deformation.
  box(dark, 0, 0.676, -2.153, 0.774, 0.223, 0.04);
  for (let i = 0; i < 5; i++) box(alloy, 0, 0.599 + i * 0.042, -2.18, 0.726, 0.01, 0.015);
  for (let i = 0; i < 4; i++) box(alloy, 0, 0.378 + i * 0.036, -2.174, 0.942, 0.009, 0.015);
  box(alloy, 0, 0.69, -2.194, 0.097, 0.089, 0.018);
  box(dark, -0.006, 1.595, 0.62, 0.066, 0.098, 0.19, -0.3);
  box(dark, 0, 1.08, 1.632, 0.772, 0.024, 0.043, 0.11, 0.064);
  box(paint, 0, 0.936, 2.094, 1.471, 0.054, 0.126);
  box(dark, 0, 0.287, 2.106, 1.278, 0.091, 0.17);
  for (const s of [-1, 1]) {
    if (s === -1) box(white, 0, 0.485, -2.195, 0.492, 0.124, 0.012);
    const y = s > 0 ? 0.55 : 0.485,
      z = s > 0 ? 2.173 : -2.203;
    box(glass, -s * 0.216, y, z, 0.046, 0.116, 0.005);
    for (let j = 0; j < 8; j++) {
      box(dark, s * (j * 0.05 - 0.154), y, z + s * 0.004, 0.021, 0.063, 0.005);
      if (j % 2) box(dark, s * (j * 0.05 - 0.14), y + 0.027, z + s * 0.005, 0.025, 0.011, 0.005);
    }
  }
  // Dark inner liners close the wheel wells from below.
  box(dark, 0, 0.512, 0, 1.38, 0.448, 3.6);
  box(dark, 0, 0.44, -2.144, 1.441, 0.19, 0.055);
  box(dark, 0, 0.352, 2.146, 1.53, 0.167, 0.059);
  box(dark, 0, 0.782, 2.159, 0.752, 0.114, 0.024);
  box(red, 0, 0.8, 2.179, 0.77, 0.021, 0.018);
  box(red, 0, 1.44, 1.017, 0.58, 0.033, 0.045);
  box(alloy, 0, 0.775, 2.191, 0.089, 0.067, 0.018);
  box(dark, 0, 0.551, 2.152, 0.568, 0.186, 0.022);
  box(white, 0, 0.551, 2.166, 0.49, 0.123, 0.009);
  box(paint, 0, 1.074, 1.882, 1.476, 0.05, 0.258);
  const panels = [];
  for (const [material, { positions, indices }] of batches) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    g.userData.unlit = !!material.isMeshBasicMaterial;
    panels.push({ g, positions });
  }
  // Contact shadow remains legible at the low graphics preset.
  const alpha = new Uint8Array(32 * 32 * 4);
  for (let i = 0; i < 1024; i++) {
    const r = (((i % 32) - 15.5) / 16) ** 4 + ((Math.floor(i / 32) - 15.5) / 16) ** 4;
    alpha[i * 4 + 3] = Math.max(0, 154 * (1 - r));
  }
  const map = new T.DataTexture(alpha, 32, 32);
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2.68, 5.3),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  );
  scene.add(shadow);
  shadow.visible = false;
  // Ground headlight cone and rear brake spill (additive decals, zero extra GPU lights).
  const beamData = new Uint8Array(64 * 64 * 4);
  for (let j = 0; j < 64; j++)
    for (let i = 0; i < 64; i++) {
      const u = (i - 31.5) / 31.5; // -1..1 lateral
      const v = j / 63; // 0 = near bumper, 1 = far edge
      const spread = 0.28 + 0.68 * v;
      const dual =
        Math.exp(-(((u - 0.26 * (1 - 0.35 * v)) / spread) ** 2) * 3.2) +
        Math.exp(-(((u + 0.26 * (1 - 0.35 * v)) / spread) ** 2) * 3.2);
      const along = Math.min(1, v * 5) * (1 - v) ** 1.65;
      const a = Math.min(1, dual * 0.68) * along;
      const k = (j * 64 + i) * 4;
      beamData[k] = 255;
      beamData[k + 1] = 240;
      beamData[k + 2] = 198;
      beamData[k + 3] = Math.round(a * 255);
    }
  const beamTex = new T.DataTexture(beamData, 64, 64, T.RGBAFormat);
  beamTex.colorSpace = T.SRGBColorSpace;
  beamTex.magFilter = T.LinearFilter;
  beamTex.needsUpdate = true;
  const beamMat = new T.MeshBasicMaterial({
    map: beamTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: T.AdditiveBlending
  });
  const beamGeo = new T.PlaneGeometry(4.6, 15.5);
  beamGeo.rotateX(-Math.PI / 2);
  beamGeo.translate(0, 0, -9.85);
  const beam = new T.Mesh(beamGeo, beamMat);
  beam.visible = false;
  scene.add(beam);
  const tailData = new Uint8Array(32 * 32 * 4);
  for (let j = 0; j < 32; j++)
    for (let i = 0; i < 32; i++) {
      const r = Math.hypot((i - 15.5) / 15.5, (j - 15.5) / 15.5);
      const a = Math.max(0, 1 - r) ** 2.2;
      const k = (j * 32 + i) * 4;
      tailData[k] = 255;
      tailData[k + 1] = 44;
      tailData[k + 2] = 28;
      tailData[k + 3] = Math.round(a * 255);
    }
  const tailTex = new T.DataTexture(tailData, 32, 32, T.RGBAFormat);
  tailTex.colorSpace = T.SRGBColorSpace;
  tailTex.magFilter = T.LinearFilter;
  tailTex.needsUpdate = true;
  const tailMat = new T.MeshBasicMaterial({
    map: tailTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: T.AdditiveBlending
  });
  const tailGeo = new T.PlaneGeometry(2.8, 2.6);
  tailGeo.rotateX(-Math.PI / 2);
  tailGeo.translate(0, 0, 3.15);
  const tailGlow = new T.Mesh(tailGeo, tailMat);
  tailGlow.visible = false;
  scene.add(tailGlow);
  let revision = 0;
  function deform(damage) {
    for (const { g, positions } of panels) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let x = positions[i * 3],
          y = positions[i * 3 + 1],
          z = positions[i * 3 + 2];
        const end = damage[z < 0 ? 0 : 1],
          side = damage[x < 0 ? 2 : 3];
        const a =
          end.depth *
          Math.max(0, Math.min(1, (Math.abs(z) - 1.22) / 0.93)) ** 2 *
          Math.exp(-1.24 * (x - end.center) ** 2);
        const b =
          side.depth *
          Math.max(0, Math.min(1, (Math.abs(x) - 0.43) / 0.48)) *
          Math.exp(-1.6 * (z - side.center) ** 2);
        // The crush zone folds upward in short ridges under compression.
        y += (a + b) * (0.18 + 0.112 * Math.sin(18 * y + 7 * z + 5 * x));
        p.setXYZ(i, x - Math.sign(x) * b, y, z - Math.sign(z) * a);
      }
      p.needsUpdate = true;
      if (!g.userData.unlit) g.computeVertexNormals();
      g.computeBoundingSphere();
    }
  }
  return function update(p, night = false, rain = false) {
    root.visible = p.visible && p.vehicle === 3;
    shadow.visible = root.visible;
    if (!root.visible) {
      beam.visible = tailGlow.visible = false;
      return;
    }
    const groundY = 3.161 + (p.suspension ? Math.min(...p.suspension.wheels) : 0);
    shadow.position.set(p.pos.x, groundY, p.pos.z);
    shadow.rotation.set(-Math.PI / 2, p.yaw, 0, 'YXZ');
    beam.visible = night;
    if (night) {
      beam.position.set(p.pos.x, groundY + 0.085, p.pos.z);
      beam.rotation.set(0, p.yaw, 0);
      beamMat.opacity = rain ? 0.56 : 0.4;
    }
    tailGlow.visible = night || Boolean(p.braking);
    if (tailGlow.visible) {
      tailGlow.position.set(p.pos.x, groundY + 0.086, p.pos.z);
      tailGlow.rotation.set(0, p.yaw, 0);
      tailMat.opacity = p.braking ? (night ? (rain ? 0.58 : 0.44) : 0.22) : (rain ? 0.26 : 0.16);
    }
    const spring = p.suspension;
    root.position.set(p.pos.x, 3.15 + p.jump + (spring?.heave ?? 0), p.pos.z);
    root.rotation.set(spring?.pitch ?? 0, p.yaw, spring?.roll ?? 0, 'YXZ');
    red.color.setHex(p.braking ? 0xff4836 : 0xa90613);
    paint.color.setHex(p.color);
    if (p.damage && revision !== p.damageRevision) {
      revision = p.damageRevision;
      deform(p.damage);
    }
  };
}
