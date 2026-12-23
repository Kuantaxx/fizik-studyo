// Shared, seamless surfaces. Keep colour data in sRGB and normal data linear.
export function quaySurfaces(T, materials, { asphalt, concrete, ocean, timber, glass, steel, hedge }) {
  const size = 256;
  let seed = 7291;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const lattice = Float32Array.from({ length: size ** 2 }, random);
  function field(x, y, n) {
    const u = (x * n) / size,
      v = (y * n) / size,
      i = Math.floor(u),
      j = Math.floor(v);
    const smooth = (t) => t * t * (3 - 2 * t);
    const a = smooth(u - i),
      b = smooth(v - j);
    const at = (x, y) => lattice[(x & (n - 1)) + size * (y & (n - 1))];
    return (
      (1 - b) * ((1 - a) * at(i, j) + a * at(i + 1, j)) + b * ((1 - a) * at(i, j + 1) + a * at(i + 1, j + 1))
    );
  }
  function texture(data, repeat, colour) {
    const map = new T.DataTexture(new Uint8Array(data.buffer), size, size, T.RGBAFormat);
    if (colour) map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.magFilter = T.LinearFilter;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.repeat.set(...repeat);
    map.anisotropy = 4;
    map.needsUpdate = true;
    return map;
  }
  function surface(key, color, roughness, metalness, repeat, shade, strength) {
    const pixels = new Uint8ClampedArray(size * size * 4);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const n = (x + y * size) * 4;
        const v = shade(x, y);
        pixels[n] = pixels[n + 1] = pixels[n + 2] = v;
        pixels[n + 3] = 255;
      }
    const map = texture(pixels, repeat, true);
    let normalMap = null;
    if (strength) {
      const normals = new Uint8ClampedArray(pixels.length);
      const height = (x, y) => pixels[((x & 255) + (y & 255) * size) * 4];
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const n = (x + y * size) * 4;
          const u = (height(x - 1, y) - height(x + 1, y)) * strength;
          const v = (height(x, y - 1) - height(x, y + 1)) * strength;
          const k = 127 / Math.hypot(1, u, v);
          normals[n] = 128 + k * u;
          normals[n + 1] = 128 + k * v;
          normals[n + 2] = 128 + k;
          normals[n + 3] = 255;
        }
      normalMap = texture(normals, repeat, false);
    }
    const material = new T.MeshStandardMaterial({ color, map, normalMap, roughness, metalness });
    materials.set(key, material);
    return material;
  }
  surface(asphalt, 0x4c535b, 0.94, 0, [5, 2], (x, y) => 166 + 75 * random() + 28 * field(x, y, 8), 0.002);
  surface(
    concrete,
    0xd6d1c4,
    0.85,
    0,
    [3, 4],
    (x, y) => {
      const a = (x + 32 * Math.floor(y / 32)) % 64,
        b = y % 32;
      const grout = a === 0 || b === 0 ? 75 : a === 1 || b === 1 ? -16 : 0;
      return 222 + 32 * random() - 32 * field(x, y, 8) - grout - 14 * field(x, y, 32);
    },
    0.0035
  );
  surface(
    timber,
    0xbd865c,
    0.62,
    0,
    [3, 3],
    (x, y) => {
      const seam = y % 16 === 0 || (x + Math.floor(y / 16) * 47) % 128 === 0;
      return seam
        ? 94
        : 152 + 35 * random() + 62 * field(x / 4, y, 64) + 16 * Math.sin(y * 0.81 + Math.cos(x * 0.07));
    },
    0.002
  );
  surface(
    hedge,
    0x88a84e,
    0.84,
    0,
    [1, 1],
    (x, y) => 64 + 92 * field(x, y, 8) + 54 * field(x, y, 32) + 56 * random(),
    0.014
  );
  surface(
    glass,
    0x5e9fb3,
    0.09,
    0.08,
    [1, 1],
    (x, y) => 96 + (140 * y) / 256 + 32 * field(x, y, 8) + 26 * Math.cos((x + y * 0.4) * 0.09),
    0
  );
  surface(steel, 0x87979e, 0.32, 0.68, [1, 1], (x, y) => 204 + 22 * random() + 24 * field(x, y, 8), 0);
  const water = surface(
    ocean,
    0x409ba8,
    0.14,
    0.02,
    [2, 2],
    (x, y) => {
      const bend = 22 * field(x, y, 4) + 7 * field(x, y, 16);
      return 95 + 68 * field(x, y, 8) + 54 * field(x, y + bend, 32) + 45 * field(x, y + bend, 64);
    },
    0.012
  );
  // A soft contact footprint gives depth even on the low setting without shadow maps.
  const shade = new Uint8Array(64 * 64 * 4);
  for (let j = 0; j < 64; j++)
    for (let i = 0; i < 64; i++) {
      const dx = (i - 31.5) / 31.5,
        dz = (j - 31.5) / 31.5;
      shade[(j * 64 + i) * 4 + 3] = Math.max(0, 1 - dx ** 4 - dz ** 4) ** 2 * 124;
    }
  const alpha = new T.DataTexture(shade, 64, 64, T.RGBAFormat);
  alpha.magFilter = T.LinearFilter;
  alpha.needsUpdate = true;
  const ink = new T.MeshBasicMaterial({ map: alpha, transparent: true, depthWrite: false });
  const plane = new T.PlaneGeometry();
  function shadow(parent, x, y, z, width, depth) {
    const mesh = new T.Mesh(plane, ink);
    mesh.position.set(x, y, z);
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.set(width, depth, 1);
    mesh.userData.contact = true;
    parent.add(mesh);
    return mesh;
  }
  return {
    shadow,
    update(t) {
      water.map.offset.set(0.027 * t, 0.011 * t);
      water.normalMap.offset.set(-0.016 * t, 0.04 * t);
    }
  };
}
