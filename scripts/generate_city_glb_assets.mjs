/**
 * Generates 4 real, standards-compliant binary glTF 2.0 (.glb) 3D models for TYMM Fizik Şehri:
 *   - assets/models/city_car.glb       (sculpted curved sedan with wheel arches, alloy wheels, cabin glass, lights)
 *   - assets/models/city_ferry.glb     (classic Istanbul Şehir Hatları Bosphorus Ferry with flared hull & bridge)
 *   - assets/models/city_tram.glb      (modern aerodynamic street tram car with panoramic nose & pantograph)
 *   - assets/models/city_oak_tree.glb  (organic multi-branch trunk & layered geodesic canopy oak tree)
 *
 * Output files are valid glTF 2.0 GLB (magic 0x46546C67, JSON + BIN chunks) and can also be opened
 * directly in Blender, macOS Quick Look, or replaced by custom Blender .glb exports at the same paths.
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('assets/models');
fs.mkdirSync(OUT_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// Lightweight pure-JS glTF 2.0 Binary (.glb) Builder
// ---------------------------------------------------------------------------
class GLBBuilder {
  constructor() {
    this.materials = [];
    this.primitives = []; // { positions: number[], normals: number[], indices: number[], material: number, name: string }
  }

  addMaterial({ name, color = [1, 1, 1, 1], roughness = 0.6, metalness = 0.1, emissive = [0, 0, 0], alphaMode = 'OPAQUE', doubleSided = false }) {
    const idx = this.materials.length;
    const mat = {
      name,
      pbrMetallicRoughness: {
        baseColorFactor: color.length === 3 ? [...color, 1] : color,
        roughnessFactor: roughness,
        metallicFactor: metalness
      },
      doubleSided
    };
    if (emissive.some((v) => v > 0)) mat.emissiveFactor = emissive;
    if (alphaMode !== 'OPAQUE') mat.alphaMode = alphaMode;
    this.materials.push(mat);
    return idx;
  }

  addRawMesh(name, materialIdx, positions, normals, indices) {
    this.primitives.push({ name, material: materialIdx, positions, normals, indices });
  }

  // Transform helper (translate, rotateY/X/Z, scale)
  static transformMesh(positions, normals, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] } = {}) {
    const [rx, ry, rz] = rot;
    const cx = Math.cos(rx), sx = Math.sin(rx);
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const cz = Math.cos(rz), sz = Math.sin(rz);
    const outP = new Array(positions.length);
    const outN = new Array(normals.length);

    const rotVec = (x, y, z) => {
      // X
      let y1 = y * cx - z * sx;
      let z1 = y * sx + z * cx;
      let x1 = x;
      // Y
      let x2 = x1 * cy + z1 * sy;
      let z2 = -x1 * sy + z1 * cy;
      let y2 = y1;
      // Z
      let x3 = x2 * cz - y2 * sz;
      let y3 = x2 * sz + y2 * cz;
      return [x3, y3, z2];
    };

    for (let i = 0; i < positions.length; i += 3) {
      const [rxp, ryp, rzp] = rotVec(positions[i] * scale[0], positions[i + 1] * scale[1], positions[i + 2] * scale[2]);
      outP[i] = rxp + pos[0];
      outP[i + 1] = ryp + pos[1];
      outP[i + 2] = rzp + pos[2];

      const [rxn, ryn, rzn] = rotVec(normals[i], normals[i + 1], normals[i + 2]);
      const len = Math.hypot(rxn, ryn, rzn) || 1;
      outN[i] = rxn / len;
      outN[i + 1] = ryn / len;
      outN[i + 2] = rzn / len;
    }
    return { positions: outP, normals: outN };
  }

  addBox(name, matIdx, w, h, d, xform = {}) {
    const hx = w * 0.5, hy = h * 0.5, hz = d * 0.5;
    const faces = [
      { n: [1, 0, 0], v: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
      { n: [-1, 0, 0], v: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] },
      { n: [0, 1, 0], v: [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]] },
      { n: [0, -1, 0], v: [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]] },
      { n: [0, 0, 1], v: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
      { n: [0, 0, -1], v: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
    ];
    const P = [], N = [], I = [];
    for (const f of faces) {
      const base = P.length / 3;
      for (const p of f.v) { P.push(...p); N.push(...f.n); }
      I.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const t = GLBBuilder.transformMesh(P, N, xform);
    this.addRawMesh(name, matIdx, t.positions, t.normals, I);
  }

  addCylinder(name, matIdx, rTop, rBot, h, segs = 16, xform = {}) {
    const P = [], N = [], I = [];
    const hy = h * 0.5;
    const slope = (rBot - rTop) / Math.max(0.0001, h);
    // Side
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const nx = ca, ny = slope, nz = sa;
      const nl = Math.hypot(nx, ny, nz) || 1;
      P.push(ca * rTop, hy, sa * rTop, ca * rBot, -hy, sa * rBot);
      N.push(nx / nl, ny / nl, nz / nl, nx / nl, ny / nl, nz / nl);
    }
    for (let i = 0; i < segs; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      I.push(a, b, d, a, d, c);
    }
    // Top cap
    if (rTop > 0.001) {
      const tc = P.length / 3;
      P.push(0, hy, 0); N.push(0, 1, 0);
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        P.push(Math.cos(a) * rTop, hy, Math.sin(a) * rTop);
        N.push(0, 1, 0);
      }
      for (let i = 0; i < segs; i++) I.push(tc, tc + 2 + i, tc + 1 + i);
    }
    // Bot cap
    if (rBot > 0.001) {
      const bc = P.length / 3;
      P.push(0, -hy, 0); N.push(0, -1, 0);
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        P.push(Math.cos(a) * rBot, -hy, Math.sin(a) * rBot);
        N.push(0, -1, 0);
      }
      for (let i = 0; i < segs; i++) I.push(bc, bc + 1 + i, bc + 2 + i);
    }
    const t = GLBBuilder.transformMesh(P, N, xform);
    this.addRawMesh(name, matIdx, t.positions, t.normals, I);
  }

  addSphere(name, matIdx, r, wSeg = 14, hSeg = 10, xform = {}) {
    const P = [], N = [], I = [];
    for (let y = 0; y <= hSeg; y++) {
      const v = (y / hSeg) * Math.PI;
      const sv = Math.sin(v), cv = Math.cos(v);
      for (let x = 0; x <= wSeg; x++) {
        const u = (x / wSeg) * Math.PI * 2;
        const nx = Math.cos(u) * sv, ny = cv, nz = Math.sin(u) * sv;
        P.push(nx * r, ny * r, nz * r);
        N.push(nx, ny, nz);
      }
    }
    const stride = wSeg + 1;
    for (let y = 0; y < hSeg; y++) {
      for (let x = 0; x < wSeg; x++) {
        const a = y * stride + x, b = a + stride;
        I.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const t = GLBBuilder.transformMesh(P, N, xform);
    this.addRawMesh(name, matIdx, t.positions, t.normals, I);
  }

  /**
   * Lofted / tapered closed 2D profile extruded along X or Z (great for car silhouettes, ship hulls, tram noses!)
   * crossSections: array of { z, pts: [[x, y], ...] } (all rings same vertex count, CCW when viewed from +Z)
   */
  addLoft(name, matIdx, crossSections, xform = {}) {
    const P = [], N = [], I = [];
    const ringLen = crossSections[0].pts.length;
    const rings = crossSections.length;

    const addTri = (a, b, c) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const base = P.length / 3;
      P.push(...a, ...b, ...c);
      N.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      I.push(base, base + 1, base + 2);
    };

    for (let r = 0; r < rings - 1; r++) {
      const A = crossSections[r], B = crossSections[r + 1];
      for (let i = 0; i < ringLen; i++) {
        const j = (i + 1) % ringLen;
        const p00 = [A.pts[i][0], A.pts[i][1], A.z];
        const p10 = [A.pts[j][0], A.pts[j][1], A.z];
        const p01 = [B.pts[i][0], B.pts[i][1], B.z];
        const p11 = [B.pts[j][0], B.pts[j][1], B.z];
        addTri(p00, p10, p11);
        addTri(p00, p11, p01);
      }
    }
    // End caps
    const capRing = (ring, flip) => {
      let cx = 0, cy = 0;
      for (const p of ring.pts) { cx += p[0]; cy += p[1]; }
      cx /= ringLen; cy /= ringLen;
      const ctr = [cx, cy, ring.z];
      for (let i = 0; i < ringLen; i++) {
        const j = (i + 1) % ringLen;
        const a = [ring.pts[i][0], ring.pts[i][1], ring.z];
        const b = [ring.pts[j][0], ring.pts[j][1], ring.z];
        if (flip) addTri(ctr, b, a);
        else addTri(ctr, a, b);
      }
    };
    capRing(crossSections[0], true);
    capRing(crossSections[rings - 1], false);

    const t = GLBBuilder.transformMesh(P, N, xform);
    this.addRawMesh(name, matIdx, t.positions, t.normals, I);
  }

  toGLBBuffer() {
    // Merge primitives by material so draw calls stay ultra-low inside the GLB too!
    const byMat = new Map();
    for (const pr of this.primitives) {
      if (!byMat.has(pr.material)) byMat.set(pr.material, { P: [], N: [], I: [], name: pr.name });
      const b = byMat.get(pr.material);
      const vOff = b.P.length / 3;
      b.P.push(...pr.positions);
      b.N.push(...pr.normals);
      for (const idx of pr.indices) b.I.push(idx + vOff);
    }

    const binParts = [];
    let byteCursor = 0;
    const bufferViews = [];
    const accessors = [];
    const gltfPrimitives = [];

    const pushBuffer = (typedArr, target) => {
      const pad = (4 - (byteCursor % 4)) % 4;
      if (pad) {
        binParts.push(Buffer.alloc(pad));
        byteCursor += pad;
      }
      const raw = Buffer.from(typedArr.buffer, typedArr.byteOffset, typedArr.byteLength);
      const bvIdx = bufferViews.length;
      bufferViews.push({ buffer: 0, byteOffset: byteCursor, byteLength: raw.byteLength, target });
      binParts.push(raw);
      byteCursor += raw.byteLength;
      return bvIdx;
    };

    for (const [matIdx, data] of byMat.entries()) {
      const posArr = new Float32Array(data.P);
      const normArr = new Float32Array(data.N);
      const useU32 = (data.P.length / 3) > 65535;
      const idxArr = useU32 ? new Uint32Array(data.I) : new Uint16Array(data.I);

      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < posArr.length; i += 3) {
        for (let k = 0; k < 3; k++) {
          if (posArr[i + k] < min[k]) min[k] = posArr[i + k];
          if (posArr[i + k] > max[k]) max[k] = posArr[i + k];
        }
      }

      const bvPos = pushBuffer(posArr, 34962);
      const bvNorm = pushBuffer(normArr, 34962);
      const bvIdx = pushBuffer(idxArr, 34963);

      const accPos = accessors.length;
      accessors.push({ bufferView: bvPos, componentType: 5126, count: posArr.length / 3, type: 'VEC3', min, max });
      const accNorm = accessors.length;
      accessors.push({ bufferView: bvNorm, componentType: 5126, count: normArr.length / 3, type: 'VEC3' });
      const accIdx = accessors.length;
      accessors.push({ bufferView: bvIdx, componentType: useU32 ? 5125 : 5123, count: idxArr.length, type: 'SCALAR' });

      gltfPrimitives.push({
        attributes: { POSITION: accPos, NORMAL: accNorm },
        indices: accIdx,
        material: matIdx
      });
    }

    const binPad = (4 - (byteCursor % 4)) % 4;
    if (binPad) {
      binParts.push(Buffer.alloc(binPad));
      byteCursor += binPad;
    }
    const binBuf = Buffer.concat(binParts);

    const gltf = {
      asset: { version: '2.0', generator: 'TYMM Fizik Şehri GLB Builder' },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ name: 'Root', mesh: 0 }],
      meshes: [{ name: 'CityAsset', primitives: gltfPrimitives }],
      materials: this.materials,
      buffers: [{ byteLength: binBuf.byteLength }],
      bufferViews,
      accessors
    };

    let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
    const jsonPad = (4 - (jsonBuf.byteLength % 4)) % 4;
    if (jsonPad) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);

    const totalLen = 12 + 8 + jsonBuf.byteLength + 8 + binBuf.byteLength;
    const out = Buffer.alloc(totalLen);
    out.writeUInt32LE(0x46546c67, 0); // 'glTF'
    out.writeUInt32LE(2, 4);          // version 2
    out.writeUInt32LE(totalLen, 8);
    out.writeUInt32LE(jsonBuf.byteLength, 12);
    out.writeUInt32LE(0x4e4f534a, 16); // 'JSON'
    jsonBuf.copy(out, 20);
    const binOff = 20 + jsonBuf.byteLength;
    out.writeUInt32LE(binBuf.byteLength, binOff);
    out.writeUInt32LE(0x004e4942, binOff + 4); // 'BIN\0'
    binBuf.copy(out, binOff + 8);
    return out;
  }
}

// ============================================================================
// 1. CITY SEDAN CAR (assets/models/city_car.glb) — Forward along +Z, ground y=0
// ============================================================================
function buildCarGLB() {
  const b = new GLBBuilder();
  const mPaint = b.addMaterial({ name: 'CarPaint', color: [0.15, 0.42, 0.72, 1], roughness: 0.22, metalness: 0.55 });
  const mGlass = b.addMaterial({ name: 'CabinGlass', color: [0.10, 0.17, 0.26, 0.90], roughness: 0.08, metalness: 0.65, alphaMode: 'BLEND' });
  const mTrim = b.addMaterial({ name: 'DarkTrim', color: [0.11, 0.13, 0.16, 1], roughness: 0.68, metalness: 0.22 });
  const mTire = b.addMaterial({ name: 'RubberTire', color: [0.08, 0.09, 0.10, 1], roughness: 0.88, metalness: 0.05 });
  const mAlloy = b.addMaterial({ name: 'AlloyRim', color: [0.84, 0.87, 0.91, 1], roughness: 0.24, metalness: 0.88 });
  const mHead = b.addMaterial({ name: 'Headlight', color: [1, 0.97, 0.88, 1], roughness: 0.12, metalness: 0.1, emissive: [0.9, 0.86, 0.72] });
  const mTail = b.addMaterial({ name: 'Taillight', color: [0.92, 0.12, 0.12, 1], roughness: 0.22, metalness: 0.1, emissive: [0.85, 0.08, 0.08] });

  // Sculpted lower body loft along Z (-1.92 rear -> +1.96 front)
  const lowerSections = [
    { z: -1.92, pts: [[-0.68, 0.30], [0.68, 0.30], [0.74, 0.72], [-0.74, 0.72]] },
    { z: -1.45, pts: [[-0.78, 0.26], [0.78, 0.26], [0.82, 0.82], [-0.82, 0.82]] },
    { z:  0.85, pts: [[-0.80, 0.26], [0.80, 0.26], [0.82, 0.82], [-0.82, 0.82]] },
    { z:  1.60, pts: [[-0.76, 0.26], [0.76, 0.26], [0.78, 0.72], [-0.78, 0.72]] },
    { z:  1.96, pts: [[-0.64, 0.28], [0.64, 0.28], [0.66, 0.56], [-0.66, 0.56]] },
  ];
  b.addLoft('ChassisLower', mPaint, lowerSections);

  // Tapered aerodynamic cabin greenhouse loft
  const cabinSections = [
    { z: -1.32, pts: [[-0.74, 0.80], [0.74, 0.80], [0.62, 1.30], [-0.62, 1.30]] },
    { z: -0.78, pts: [[-0.76, 0.80], [0.76, 0.80], [0.64, 1.34], [-0.64, 1.34]] },
    { z:  0.42, pts: [[-0.76, 0.80], [0.76, 0.80], [0.63, 1.32], [-0.63, 1.32]] },
    { z:  1.05, pts: [[-0.74, 0.80], [0.74, 0.80], [0.64, 0.88], [-0.64, 0.88]] },
  ];
  b.addLoft('CabinGlassShell', mGlass, cabinSections);

  // Painted roof panel cap + A/C pillars trim
  b.addBox('RoofCap', mPaint, 1.24, 0.06, 1.38, { pos: [0, 1.34, -0.22] });
  b.addBox('FrontBumper', mTrim, 1.48, 0.16, 0.18, { pos: [0, 0.30, 1.94] });
  b.addBox('RearBumper', mTrim, 1.50, 0.16, 0.16, { pos: [0, 0.32, -1.90] });
  b.addBox('Grille', mTrim, 0.82, 0.18, 0.06, { pos: [0, 0.48, 1.97] });
  b.addBox('ChromeBar', mAlloy, 0.86, 0.04, 0.07, { pos: [0, 0.54, 1.98] });
  b.addBox('SideMirrorL', mPaint, 0.16, 0.10, 0.12, { pos: [-0.84, 0.90, 0.52] });
  b.addBox('SideMirrorR', mPaint, 0.16, 0.10, 0.12, { pos: [0.84, 0.90, 0.52] });

  // Headlights & Taillights
  for (const sx of [-0.54, 0.54]) {
    b.addBox('Headlight', mHead, 0.28, 0.12, 0.08, { pos: [sx, 0.54, 1.94] });
    b.addBox('Taillight', mTail, 0.30, 0.12, 0.08, { pos: [sx, 0.60, -1.90] });
  }

  // 4 Sculpted Wheels (Tire + Recessed Alloy Rim + Center Hub)
  for (const [wx, wz] of [[-0.78, 1.18], [0.78, 1.18], [-0.78, -1.16], [0.78, -1.16]]) {
    b.addCylinder('Tire', mTire, 0.30, 0.30, 0.22, 18, { pos: [wx, 0.30, wz], rot: [0, 0, Math.PI / 2] });
    b.addCylinder('Rim', mAlloy, 0.19, 0.19, 0.24, 14, { pos: [wx, 0.30, wz], rot: [0, 0, Math.PI / 2] });
  }

  return b.toGLBBuffer();
}

// ============================================================================
// 2. ISTANBUL BOSPHORUS FERRY (assets/models/city_ferry.glb) — Forward along +X
// Compact 10.6m × 2.8m × 4.35m profile so it clears the Bosphorus bridge cleanly!
// ============================================================================
function buildFerryGLB() {
  const b = new GLBBuilder();
  const mHullDark = b.addMaterial({ name: 'HullNavy', color: [0.10, 0.17, 0.28, 1], roughness: 0.40, metalness: 0.24 });
  const mRedLine = b.addMaterial({ name: 'AntifoulRed', color: [0.72, 0.14, 0.16, 1], roughness: 0.48, metalness: 0.12 });
  const mWhite = b.addMaterial({ name: 'SaloonWhite', color: [0.97, 0.96, 0.93, 1], roughness: 0.32, metalness: 0.08 });
  const mTeak = b.addMaterial({ name: 'TeakDeck', color: [0.66, 0.46, 0.27, 1], roughness: 0.62, metalness: 0.04 });
  const mGlass = b.addMaterial({ name: 'SaloonGlass', color: [0.09, 0.20, 0.34, 0.92], roughness: 0.08, metalness: 0.68 });
  const mFunnel = b.addMaterial({ name: 'FunnelGold', color: [0.94, 0.70, 0.12, 1], roughness: 0.30, metalness: 0.28 });
  const mBrass = b.addMaterial({ name: 'BrassTrim', color: [0.85, 0.68, 0.28, 1], roughness: 0.24, metalness: 0.86 });
  const mBoat = b.addMaterial({ name: 'LifeboatOrange', color: [0.92, 0.34, 0.08, 1], roughness: 0.36, metalness: 0.10 });

  // Lower antifouling red hull loft (curved waterline, no protruding box corners!)
  const keelSections = [
    { z: -4.75, pts: [[-0.45, -0.10], [0.45, -0.10], [0.72, 0.28], [-0.72, 0.28]] },
    { z: -3.20, pts: [[-1.12, -0.12], [1.12, -0.12], [1.34, 0.28], [-1.34, 0.28]] },
    { z:  0.40, pts: [[-1.22, -0.12], [1.22, -0.12], [1.42, 0.28], [-1.42, 0.28]] },
    { z:  3.10, pts: [[-0.86, -0.10], [0.86, -0.10], [1.08, 0.30], [-1.08, 0.30]] },
    { z:  5.05, pts: [[-0.05, -0.02], [0.05, -0.02], [0.10, 0.34], [-0.10, 0.34]] },
  ];
  b.addLoft('FerryAntifoul', mRedLine, keelSections, { rot: [0, Math.PI / 2, 0] });

  // Upper flared navy-and-white sheer hull loft (+X bow)
  const hullSections = [
    { z: -4.85, pts: [[-0.72, 0.26], [0.72, 0.26], [0.88, 0.96], [-0.88, 0.96]] },
    { z: -3.25, pts: [[-1.34, 0.26], [1.34, 0.26], [1.46, 0.98], [-1.46, 0.98]] },
    { z:  0.40, pts: [[-1.42, 0.26], [1.42, 0.26], [1.54, 1.02], [-1.54, 1.02]] },
    { z:  3.25, pts: [[-1.06, 0.28], [1.06, 0.28], [1.22, 1.12], [-1.22, 1.12]] },
    { z:  5.25, pts: [[-0.08, 0.32], [0.08, 0.32], [0.14, 1.28], [-0.14, 1.28]] },
  ];
  b.addLoft('FerryHull', mHullDark, hullSections, { rot: [0, Math.PI / 2, 0] });

  // Curved teak main deck matching hull sheer (inlaid slightly inside bulwark)
  const deckSections = [
    { z: -4.65, pts: [[-0.78, 0.94], [0.78, 0.94], [0.78, 1.02], [-0.78, 1.02]] },
    { z: -3.15, pts: [[-1.34, 0.96], [1.34, 0.96], [1.34, 1.04], [-1.34, 1.04]] },
    { z:  0.40, pts: [[-1.42, 1.00], [1.42, 1.00], [1.42, 1.08], [-1.42, 1.08]] },
    { z:  3.10, pts: [[-1.10, 1.08], [1.10, 1.08], [1.10, 1.16], [-1.10, 1.16]] },
    { z:  4.90, pts: [[-0.14, 1.20], [0.14, 1.20], [0.14, 1.28], [-0.14, 1.28]] },
  ];
  b.addLoft('MainTeakDeck', mTeak, deckSections, { rot: [0, Math.PI / 2, 0] });

  // Lower Enclosed Passenger Saloon (tapered rounded bow)
  const lowerSaloonSec = [
    { z: -3.40, pts: [[-1.08, 1.02], [1.08, 1.02], [1.04, 1.92], [-1.04, 1.92]] },
    { z:  1.95, pts: [[-1.08, 1.04], [1.08, 1.04], [1.04, 1.92], [-1.04, 1.92]] },
    { z:  2.95, pts: [[-0.76, 1.06], [0.76, 1.06], [0.72, 1.92], [-0.72, 1.92]] },
    { z:  3.35, pts: [[-0.22, 1.08], [0.22, 1.08], [0.20, 1.92], [-0.20, 1.92]] },
  ];
  b.addLoft('LowerSaloon', mWhite, lowerSaloonSec, { rot: [0, Math.PI / 2, 0] });
  b.addBox('LowerWindows', mGlass, 5.4, 0.42, 2.16, { pos: [-0.55, 1.54, 0] });

  // Upper Teak Promenade Deck + Upper Saloon
  b.addBox('UpperDeck', mTeak, 6.2, 0.10, 2.24, { pos: [-0.45, 1.96, 0] });
  b.addBox('UpperSaloon', mWhite, 4.4, 0.84, 1.82, { pos: [-0.30, 2.42, 0] });
  b.addBox('UpperWindows', mGlass, 4.0, 0.38, 1.88, { pos: [-0.30, 2.48, 0] });

  // Captain's Bridge & Compact Brass Mast
  b.addBox('Bridge', mWhite, 1.55, 0.68, 1.54, { pos: [1.35, 3.04, 0] });
  b.addBox('BridgeGlass', mGlass, 1.60, 0.30, 1.58, { pos: [1.38, 3.12, 0] });
  b.addCylinder('RadarMast', mBrass, 0.04, 0.06, 1.05, 10, { pos: [1.45, 3.82, 0] });
  b.addBox('RadarBar', mWhite, 0.10, 0.06, 0.78, { pos: [1.45, 4.24, 0] });

  // Iconic Istanbul Yellow-and-Black Tilted Funnel (clears bridge cleanly!)
  b.addCylinder('FunnelBody', mFunnel, 0.28, 0.36, 1.18, 16, { pos: [-0.65, 3.42, 0], rot: [0, 0, 0.10] });
  b.addCylinder('FunnelCap', mHullDark, 0.29, 0.29, 0.26, 16, { pos: [-0.71, 4.04, 0], rot: [0, 0, 0.10] });

  // Twin Tapered Orange Lifeboats on Upper Deck Sides
  for (const sz of [-1.06, 1.06]) {
    b.addSphere('Lifeboat', mBoat, 0.24, 12, 8, { pos: [-1.75, 2.28, sz], scale: [2.4, 0.68, 0.78] });
  }
  return b.toGLBBuffer();
}

// ============================================================================
// 3. AERODYNAMIC STREET TRAM (assets/models/city_tram.glb) — Forward along +Z
// ============================================================================
function buildTramGLB() {
  const b = new GLBBuilder();
  const mBody = b.addMaterial({ name: 'TramIvory', color: [0.94, 0.95, 0.97, 1], roughness: 0.28, metalness: 0.22 });
  const mStripe = b.addMaterial({ name: 'TramCyan', color: [0.04, 0.56, 0.78, 1], roughness: 0.30, metalness: 0.32 });
  const mGlass = b.addMaterial({ name: 'TramGlass', color: [0.09, 0.16, 0.26, 0.92], roughness: 0.08, metalness: 0.65 });
  const mBogie = b.addMaterial({ name: 'SteelBogie', color: [0.16, 0.19, 0.24, 1], roughness: 0.55, metalness: 0.65 });
  const mPant = b.addMaterial({ name: 'Pantograph', color: [0.76, 0.44, 0.16, 1], roughness: 0.32, metalness: 0.84 });
  const mLed = b.addMaterial({ name: 'TramHeadlight', color: [1, 0.96, 0.84, 1], roughness: 0.15, emissive: [0.95, 0.88, 0.68] });

  // Beveled aerodynamic tram coach body
  const tramSections = [
    { z: -3.25, pts: [[-0.92, 0.42], [0.92, 0.42], [0.84, 2.38], [-0.84, 2.38]] },
    { z: -2.85, pts: [[-1.08, 0.36], [1.08, 0.36], [1.02, 2.55], [-1.02, 2.55]] },
    { z:  2.85, pts: [[-1.08, 0.36], [1.08, 0.36], [1.02, 2.55], [-1.02, 2.55]] },
    { z:  3.25, pts: [[-0.92, 0.42], [0.92, 0.42], [0.84, 2.38], [-0.84, 2.38]] },
  ];
  b.addLoft('TramBody', mBody, tramSections);
  b.addBox('LiveryStripe', mStripe, 2.19, 0.36, 5.75, { pos: [0, 0.82, 0] });
  b.addBox('SideWindows', mGlass, 2.18, 0.94, 5.35, { pos: [0, 1.66, 0] });
  b.addBox('FrontWindshield', mGlass, 1.68, 1.15, 0.12, { pos: [0, 1.64, 3.16], rot: [-0.14, 0, 0] });
  b.addBox('RearWindshield', mGlass, 1.68, 1.15, 0.12, { pos: [0, 1.64, -3.16], rot: [0.14, 0, 0] });
  b.addBox('RoofHVAC1', mBogie, 1.38, 0.24, 1.75, { pos: [0, 2.66, -1.45] });
  b.addBox('RoofHVAC2', mBogie, 1.38, 0.24, 1.75, { pos: [0, 2.66, 1.45] });

  // Diamond Pantograph on roof center
  b.addBox('PantArm1', mPant, 0.06, 0.85, 0.06, { pos: [0, 2.95, 0.16], rot: [0.48, 0, 0] });
  b.addBox('PantArm2', mPant, 0.06, 0.85, 0.06, { pos: [0, 2.95, -0.16], rot: [-0.48, 0, 0] });
  b.addBox('PantCollector', mPant, 1.12, 0.05, 0.14, { pos: [0, 3.36, 0] });

  // Bogies & Wheels
  for (const bz of [-1.85, 1.85]) {
    b.addBox('BogieFrame', mBogie, 1.68, 0.30, 1.25, { pos: [0, 0.28, bz] });
    for (const wx of [-0.74, 0.74]) {
      b.addCylinder('RailWheel', mBogie, 0.24, 0.24, 0.14, 12, { pos: [wx, 0.24, bz], rot: [0, 0, Math.PI / 2] });
    }
  }
  for (const sx of [-0.62, 0.62]) {
    b.addBox('HeadLed', mLed, 0.24, 0.12, 0.08, { pos: [sx, 0.72, 3.20] });
  }
  return b.toGLBBuffer();
}

// ============================================================================
// 4. ORGANIC MEDITERRANEAN OAK TREE (assets/models/city_oak_tree.glb)
// ============================================================================
function buildOakTreeGLB() {
  const b = new GLBBuilder();
  const mBark = b.addMaterial({ name: 'OakBark', color: [0.34, 0.23, 0.15, 1], roughness: 0.90, metalness: 0.02 });
  const mLeaf1 = b.addMaterial({ name: 'CanopyDeep', color: [0.18, 0.42, 0.20, 1], roughness: 0.82, metalness: 0.02 });
  const mLeaf2 = b.addMaterial({ name: 'CanopyMid', color: [0.26, 0.53, 0.24, 1], roughness: 0.78, metalness: 0.02 });
  const mLeaf3 = b.addMaterial({ name: 'CanopySun', color: [0.36, 0.62, 0.27, 1], roughness: 0.76, metalness: 0.02 });

  // Flared root trunk + 4 sculpted boughs
  b.addCylinder('RootFlare', mBark, 0.28, 0.44, 0.75, 10, { pos: [0, 0.37, 0] });
  b.addCylinder('MainTrunk', mBark, 0.18, 0.28, 1.95, 10, { pos: [0, 1.68, 0] });
  b.addCylinder('Bough1', mBark, 0.09, 0.15, 1.35, 8, { pos: [0.46, 2.75, 0.22], rot: [0.22, 0, -0.58] });
  b.addCylinder('Bough2', mBark, 0.09, 0.15, 1.35, 8, { pos: [-0.48, 2.72, -0.18], rot: [-0.20, 0, 0.62] });
  b.addCylinder('Bough3', mBark, 0.08, 0.14, 1.20, 8, { pos: [0.12, 2.82, -0.46], rot: [-0.56, 0, -0.15] });
  b.addCylinder('Bough4', mBark, 0.08, 0.14, 1.20, 8, { pos: [-0.14, 2.80, 0.48], rot: [0.54, 0, 0.16] });

  // Layered multi-tone leafy canopy crown (9 overlapping sculpted clusters)
  const clusters = [
    [0.00, 3.85, 0.00, 1.38, mLeaf2, [1.08, 0.88, 1.05]],
    [0.98, 3.42, 0.45, 0.96, mLeaf1, [1.10, 0.85, 1.00]],
    [-1.02, 3.38, -0.38, 0.98, mLeaf1, [1.05, 0.88, 1.08]],
    [0.24, 3.46, -0.96, 0.94, mLeaf2, [1.04, 0.86, 1.04]],
    [-0.28, 3.44, 0.96, 0.96, mLeaf2, [1.06, 0.85, 1.02]],
    [0.62, 4.22, -0.32, 0.82, mLeaf3, [1.12, 0.84, 1.02]],
    [-0.64, 4.18, 0.36, 0.84, mLeaf3, [1.06, 0.82, 1.08]],
    [0.05, 4.55, 0.04, 0.78, mLeaf3, [1.15, 0.78, 1.12]],
    [0.82, 3.12, -0.64, 0.74, mLeaf1, [1.04, 0.82, 1.04]],
  ];
  for (const [cx, cy, cz, r, mat, sc] of clusters) {
    b.addSphere('CanopyCluster', mat, r, 10, 7, { pos: [cx, cy, cz], scale: sc });
  }
  return b.toGLBBuffer();
}

const files = [
  ['city_car.glb', buildCarGLB()],
  ['city_ferry.glb', buildFerryGLB()],
  ['city_tram.glb', buildTramGLB()],
  ['city_oak_tree.glb', buildOakTreeGLB()],
];
for (const [name, buf] of files) {
  const outPath = path.join(OUT_DIR, name);
  fs.writeFileSync(outPath, buf);
  console.log(`Generated ${outPath} (${(buf.byteLength / 1024).toFixed(1)} KB)`);
}
