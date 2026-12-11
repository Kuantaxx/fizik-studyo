/**
 * TYMM FİZİK ŞEHRİ — Zero-Loss 3D Performance Optimizer
 * 1. Deduplicates identical static PBR materials across campuses & vehicles.
 * 2. Merges static meshes sharing the same material + vertex layout + spatial chunk
 *    while preserving indexed BufferGeometries (no unnecessary toNonIndexed() vertex bloat).
 * 3. Protects geometries shared across sibling subtrees by scanning from the topmost scene root.
 * 4. Prunes castShadow on micro-details (<0.35m radius) & flat ground slabs.
 * 5. Provides reusable CanvasTexture pool, distance LOD builder, InstancedMesh batchers, and fixed-timestep runner.
 */

function getMaterialKey(mat) {
  if (!mat || mat.isShaderMaterial) return null;
  const col = mat.color ? mat.color.getHexString() : 'none';
  const em = mat.emissive ? mat.emissive.getHexString() : 'none';
  const emI = mat.emissiveIntensity != null ? mat.emissiveIntensity.toFixed(2) : '0';
  const rough = mat.roughness != null ? mat.roughness.toFixed(2) : '0';
  const metal = mat.metalness != null ? mat.metalness.toFixed(2) : '0';
  const cc = mat.clearcoat != null ? mat.clearcoat.toFixed(2) : '0';
  const op = mat.opacity != null ? mat.opacity.toFixed(2) : '1';
  const tr = mat.transmission != null ? mat.transmission.toFixed(2) : '0';
  const ior = mat.ior != null ? mat.ior.toFixed(2) : '1.50';
  const thick = mat.thickness != null ? mat.thickness.toFixed(2) : '0';
  const envI = mat.envMapIntensity != null ? mat.envMapIntensity.toFixed(2) : '1.00';
  const bumpS = mat.bumpScale != null ? mat.bumpScale.toFixed(3) : '1.000';
  const alphaT = mat.alphaTest != null ? mat.alphaTest.toFixed(3) : '0.000';
  return [
    mat.type,
    col,
    em,
    emI,
    rough,
    metal,
    cc,
    op,
    tr,
    ior,
    thick,
    envI,
    bumpS,
    alphaT,
    mat.transparent ? 1 : 0,
    mat.depthWrite === false ? 0 : 1,
    mat.toneMapped === false ? 0 : 1,
    mat.flatShading ? 1 : 0,
    mat.wireframe ? 1 : 0,
    mat.blending ?? 1,
    mat.polygonOffset ? `${mat.polygonOffsetFactor ?? 0},${mat.polygonOffsetUnits ?? 0}` : '0',
    mat.side ?? 0,
    mat.vertexColors ? 1 : 0,
    mat.map?.uuid || '',
    mat.normalMap?.uuid || '',
    mat.bumpMap?.uuid || '',
    mat.roughnessMap?.uuid || '',
    mat.metalnessMap?.uuid || '',
    mat.aoMap?.uuid || '',
    mat.lightMap?.uuid || '',
    mat.displacementMap?.uuid || '',
    mat.emissiveMap?.uuid || '',
    mat.alphaMap?.uuid || ''
  ].join('|');
}

export function createMaterialDeduplicator(protectedMaterials = new Set()) {
  const pool = new Map();
  return function deduplicate(root) {
    let saved = 0;
    const replaced = new Set();
    root.traverse((obj) => {
      if (!obj.isMesh || !obj.material || Array.isArray(obj.material)) return;
      const mat = obj.material;
      if (protectedMaterials.has(mat) || mat.userData?.dynamic) return;
      const key = getMaterialKey(mat);
      if (!key) return;
      const existing = pool.get(key);
      if (existing && existing !== mat) {
        obj.material = existing;
        replaced.add(mat);
        saved++;
      } else if (!existing) {
        pool.set(key, mat);
      }
    });
    for (const mat of replaced) {
      if (!protectedMaterials.has(mat)) mat.dispose?.();
    }
    return saved;
  };
}

/**
 * Bounded pool for reusing identical procedural CanvasTextures by deterministic key.
 */
export function createCanvasTexturePool(maxEntries = 128) {
  const entries = new Map();

  function touch(key, value) {
    entries.delete(key);
    entries.set(key, value);
    if (entries.size > maxEntries) {
      const oldestKey = entries.keys().next().value;
      const oldestTex = entries.get(oldestKey);
      entries.delete(oldestKey);
      oldestTex?.dispose?.();
    }
  }

  return {
    get(key) {
      if (!entries.has(key)) return undefined;
      const tex = entries.get(key);
      touch(key, tex);
      return tex;
    },
    has(key) {
      return entries.has(key);
    },
    getOrCreate(key, factory) {
      if (entries.has(key)) {
        const tex = entries.get(key);
        touch(key, tex);
        return tex;
      }
      const tex = factory();
      if (tex) touch(key, tex);
      return tex;
    },
    release(key) {
      const tex = entries.get(key);
      if (!tex) return false;
      entries.delete(key);
      tex.dispose?.();
      return true;
    },
    clear() {
      for (const tex of entries.values()) tex?.dispose?.();
      entries.clear();
    },
    get size() {
      return entries.size;
    }
  };
}

/**
 * Deterministic fixed-timestep accumulator for smooth, refresh-rate-independent motion.
 */
export function createFixedTimestepRunner(step = 1 / 60, maxSubsteps = 4) {
  const fixedStep = step > 0 ? step : 1 / 60;
  const cap = Math.max(1, Math.floor(maxSubsteps));
  let accumulator = 0;

  return {
    advance(rawDt, tick) {
      const dt = Number.isFinite(rawDt) ? Math.min(Math.max(rawDt, 0), fixedStep * cap) : 0;
      accumulator += dt;
      let steps = 0;
      while (accumulator >= fixedStep && steps < cap) {
        tick(fixedStep);
        accumulator -= fixedStep;
        steps++;
      }
      return steps;
    },
    reset() {
      accumulator = 0;
    },
    get step() {
      return fixedStep;
    },
    get alpha() {
      return accumulator / fixedStep;
    }
  };
}

/**
 * Wraps high-detail (`near`), optional medium-detail (`mid`), and lightweight proxy (`far`)
 * meshes into a Three.js LOD node (supports both 2-tier and 3-tier LOD).
 */
export function createDistanceLOD(THREE, {
  near,
  mid = null,
  midDistance = 55,
  far = null,
  farDistance = 105,
  name = ''
} = {}) {
  if (!THREE.LOD) {
    const fallback = new THREE.Group();
    if (name) fallback.name = name;
    if (near) fallback.add(near);
    return fallback;
  }
  const lod = new THREE.LOD();
  if (name) lod.name = name;
  if (near) lod.addLevel(near, 0);
  if (mid) lod.addLevel(mid, Math.max(1, midDistance));
  if (far) lod.addLevel(far, Math.max(mid ? midDistance + 1 : 1, farDistance));
  return lod;
}

function flipGeometryWinding(geo) {
  if (geo.index) {
    const idx = geo.index;
    const copy = new idx.array.constructor(idx.array);
    for (let i = 0; i + 2 < idx.count; i += 3) {
      const tmp = copy[i + 1];
      copy[i + 1] = copy[i + 2];
      copy[i + 2] = tmp;
    }
    geo.setIndex(new idx.constructor(copy, 1));
    return;
  }
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  const col = geo.attributes.color;
  for (let i = 0; i + 2 < pos.count; i += 3) {
    for (const attr of [pos, norm, uv, col]) {
      if (!attr) continue;
      const s = attr.itemSize;
      for (let k = 0; k < s; k++) {
        const idx1 = (i + 1) * s + k;
        const idx2 = (i + 2) * s + k;
        const tmp = attr.array[idx1];
        attr.array[idx1] = attr.array[idx2];
        attr.array[idx2] = tmp;
      }
    }
  }
}

function mergeBufferGeometries(THREE, geos) {
  if (!geos.length) return null;
  let totalVerts = 0;
  let totalIndices = 0;
  const allIndexed = geos.every((g) => Boolean(g.index));
  let hasNormal = true;
  let hasUv = true;
  let hasColor = true;
  let colorSize = 0;

  for (const g of geos) {
    const pos = g.attributes.position;
    if (!pos) return null;
    totalVerts += pos.count;
    if (allIndexed) totalIndices += g.index.count;
    if (!g.attributes.normal) hasNormal = false;
    if (!g.attributes.uv) hasUv = false;
    if (!g.attributes.color) {
      hasColor = false;
    } else if (colorSize === 0) {
      colorSize = g.attributes.color.itemSize;
    } else if (g.attributes.color.itemSize !== colorSize) {
      return null;
    }
  }

  const posArr = new Float32Array(totalVerts * 3);
  const normArr = hasNormal ? new Float32Array(totalVerts * 3) : null;
  const uvArr = hasUv ? new Float32Array(totalVerts * 2) : null;
  const colArr = hasColor ? new Float32Array(totalVerts * colorSize) : null;
  const indexArr = allIndexed
    ? (totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices))
    : null;

  let vOff = 0;
  let iOff = 0;
  for (const g of geos) {
    const count = g.attributes.position.count;
    posArr.set(g.attributes.position.array.subarray(0, count * 3), vOff * 3);
    if (normArr) normArr.set(g.attributes.normal.array.subarray(0, count * 3), vOff * 3);
    if (uvArr) uvArr.set(g.attributes.uv.array.subarray(0, count * 2), vOff * 2);
    if (colArr) colArr.set(g.attributes.color.array.subarray(0, count * colorSize), vOff * colorSize);
    if (indexArr) {
      const srcIdx = g.index.array;
      const iCount = g.index.count;
      for (let i = 0; i < iCount; i++) {
        indexArr[iOff + i] = srcIdx[i] + vOff;
      }
      iOff += iCount;
    }
    vOff += count;
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  if (normArr) out.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  if (uvArr) out.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  if (colArr) out.setAttribute('color', new THREE.BufferAttribute(colArr, colorSize));
  if (indexArr) out.setIndex(new THREE.BufferAttribute(indexArr, 1));
  if (!normArr) out.computeVertexNormals();
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

/**
 * Merges static meshes inside `rootGroup` by material, index layout, shadow flags,
 * and optional spatial chunk cell (`chunkSize` in meters) to preserve frustum culling,
 * leaving every dynamic / animated / cutaway / pickable subtree untouched.
 */
export function mergeStaticSubtree(THREE, rootGroup, {
  dynamicObjects = new Set(),
  protectedMaterials = new Set(),
  minShadowRadius = 0.35,
  minGroupSize = 2,
  chunkSize = 0,
  sceneRoot = null
} = {}) {
  if (!rootGroup) return { mergedCount: 0, drawCallsSaved: 0, chunkCount: 0 };

  // Build skip set: every dynamic object + any node marked userData.noMerge + all of their descendants
  const skipSet = new Set();
  const markTree = (node) => {
    if (!node || skipSet.has(node)) return;
    if (typeof node.traverse === 'function') {
      node.traverse((o) => skipSet.add(o));
    } else {
      skipSet.add(node);
    }
  };
  for (const dyn of dynamicObjects) markTree(dyn);
  rootGroup.traverse((o) => {
    if (o.userData?.noMerge || o.userData?.monumentId || o.userData?.followInfo || o.isLOD) {
      markTree(o);
    }
  });

  rootGroup.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(rootGroup.matrixWorld).invert();
  const relMat = new THREE.Matrix4();
  const tmpBox = new THREE.Box3();
  const tmpRelBox = new THREE.Box3();
  const tmpSize = new THREE.Vector3();
  const tmpCenter = new THREE.Vector3();

  // Group eligible static meshes by material + attribute/index signature + shadow flags + spatial cell
  const buckets = new Map();
  const usedCells = new Set();

  rootGroup.traverse((obj) => {
    if (skipSet.has(obj)) return;
    if (!obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh) return;
    if (!obj.visible || !obj.material || Array.isArray(obj.material)) return;
    if (obj.material.visible === false) return;
    if (protectedMaterials.has(obj.material) || obj.material.userData?.dynamic) return;
    if (obj.userData?.noMerge || obj.userData?.monumentId || obj.userData?.followInfo) return;
    const geo = obj.geometry;
    if (!geo || !geo.attributes?.position) return;

    if (!geo.boundingBox) geo.computeBoundingBox();

    // Smart shadow pruning: tiny micro-parts & thin ground slabs don't need castShadow
    if (obj.castShadow && geo.boundingBox) {
      tmpBox.copy(geo.boundingBox).applyMatrix4(obj.matrixWorld);
      tmpBox.getSize(tmpSize);
      const maxDim = Math.max(tmpSize.x, tmpSize.y, tmpSize.z);
      const isFlatGroundSlab = tmpSize.y < 0.28 && Math.max(tmpSize.x, tmpSize.z) > 6.0;
      if (maxDim < minShadowRadius || isFlatGroundSlab) {
        obj.castShadow = false;
      }
    }

    let cellTag = 'all';
    if (chunkSize > 0 && geo.boundingBox) {
      relMat.multiplyMatrices(invRoot, obj.matrixWorld);
      tmpRelBox.copy(geo.boundingBox).applyMatrix4(relMat);
      tmpRelBox.getSize(tmpSize);
      if (Math.max(tmpSize.x, tmpSize.z) > chunkSize) {
        cellTag = 'span';
      } else {
        tmpRelBox.getCenter(tmpCenter);
        cellTag = `${Math.floor(tmpCenter.x / chunkSize)},${Math.floor(tmpCenter.z / chunkSize)}`;
      }
    }

    const isIndexed = Boolean(geo.index) ? 1 : 0;
    const hasUv = Boolean(geo.attributes.uv) ? 1 : 0;
    const colorSize = geo.attributes.color ? geo.attributes.color.itemSize : 0;
    const key = `${obj.material.uuid}|${isIndexed}|${hasUv}|${colorSize}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}|${cellTag}`;
    if (!buckets.has(key)) {
      buckets.set(key, {
        material: obj.material,
        castShadow: obj.castShadow,
        receiveShadow: obj.receiveShadow,
        cellTag,
        meshes: []
      });
    }
    buckets.get(key).meshes.push(obj);
  });

  let mergedCount = 0;
  let drawCallsSaved = 0;
  const removedGeos = new Set();
  const mergedGroup = new THREE.Group();
  mergedGroup.name = `${rootGroup.name || 'static'}_merged`;

  for (const bucket of buckets.values()) {
    if (bucket.meshes.length < minGroupSize) continue;
    const prepared = [];
    for (const mesh of bucket.meshes) {
      relMat.multiplyMatrices(invRoot, mesh.matrixWorld);
      const g = mesh.geometry.clone();
      if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(relMat);
      // If negative determinant (mirrored scale), fix winding so normals & faces never flip
      if (relMat.determinant() < 0) {
        flipGeometryWinding(g);
      }
      prepared.push(g);
    }

    const mergedGeo = mergeBufferGeometries(THREE, prepared);
    for (const g of prepared) g.dispose();
    if (!mergedGeo) continue;

    const mergedMesh = new THREE.Mesh(mergedGeo, bucket.material);
    mergedMesh.castShadow = bucket.castShadow;
    mergedMesh.receiveShadow = bucket.receiveShadow;
    mergedMesh.userData.cityId = rootGroup.userData?.cityId;
    if (chunkSize > 0) mergedMesh.userData.chunkCell = bucket.cellTag;
    mergedGroup.add(mergedMesh);
    usedCells.add(bucket.cellTag);

    for (const mesh of bucket.meshes) {
      if (mesh.geometry) removedGeos.add(mesh.geometry);
      mesh.parent?.remove(mesh);
    }
    mergedCount += bucket.meshes.length;
    drawCallsSaved += bucket.meshes.length - 1;
  }

  if (mergedGroup.children.length > 0) {
    rootGroup.add(mergedGroup);
  }
  if (removedGeos.size > 0) {
    // Walk up to the topmost scene root (or caller-provided sceneRoot) so sibling-shared
    // BufferGeometries are never prematurely disposed.
    let auditRoot = sceneRoot || rootGroup;
    if (!sceneRoot) {
      while (auditRoot.parent) auditRoot = auditRoot.parent;
    }
    const stillUsed = new Set();
    auditRoot.traverse((o) => {
      if (o.isMesh && o.geometry) stillUsed.add(o.geometry);
    });
    for (const geo of removedGeos) {
      if (!stillUsed.has(geo)) geo.dispose?.();
    }
  }
  return { mergedCount, drawCallsSaved, chunkCount: usedCells.size };
}

function resolveInstanceMatrix(THREE, transform, dummy, target) {
  if (transform && transform.isMatrix4) {
    return target.copy(transform);
  }
  const x = transform?.x || 0;
  const y = transform?.y || 0;
  const z = transform?.z || 0;
  const rx = transform?.rx || 0;
  const ry = transform?.ry || 0;
  const rz = transform?.rz || 0;
  const baseScale = transform?.scale != null ? transform.scale : 1;
  const sx = transform?.sx != null ? transform.sx : baseScale;
  const sy = transform?.sy != null ? transform.sy : baseScale;
  const sz = transform?.sz != null ? transform.sz : baseScale;
  dummy.position.set(x, y, z);
  dummy.rotation.set(rx, ry, rz);
  dummy.scale.set(sx, sy, sz);
  dummy.updateMatrix();
  return target.copy(dummy.matrix);
}

function extractTransformPosition(transform) {
  if (transform && transform.isMatrix4 && transform.elements) {
    return [transform.elements[12] || 0, transform.elements[13] || 0, transform.elements[14] || 0];
  }
  return [transform?.x || 0, transform?.y || 0, transform?.z || 0];
}

function disposeMeshList(meshes, disposeResources = true) {
  const geos = new Set();
  const mats = new Set();
  for (const mesh of meshes) {
    if (!mesh) continue;
    if (disposeResources && mesh.geometry) geos.add(mesh.geometry);
    if (disposeResources && mesh.material) {
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of list) if (m) mats.add(m);
    }
    mesh.dispose?.();
  }
  for (const g of geos) g.dispose?.();
  for (const m of mats) m.dispose?.();
}

/**
 * Walks a template Object3D/Group and buckets all visible meshes by unique
 * (geometry, material, castShadow, receiveShadow) with local matrices relative
 * to the template root.
 */
export function collectTemplateBatches(THREE, templateGroup) {
  if (!templateGroup) return [];
  templateGroup.updateMatrixWorld?.(true);
  const invRoot = new THREE.Matrix4();
  if (templateGroup.matrixWorld) {
    invRoot.copy(templateGroup.matrixWorld);
    if (typeof invRoot.invert === 'function') invRoot.invert();
  }
  const byGeo = new Map();
  const batches = [];
  templateGroup.traverse?.((obj) => {
    if (!obj || !obj.isMesh || obj.visible === false || !obj.geometry || !obj.material) return;
    const cast = Boolean(obj.castShadow);
    const recv = Boolean(obj.receiveShadow);
    const flags = (cast ? 2 : 0) | (recv ? 1 : 0);
    let byMat = byGeo.get(obj.geometry);
    if (!byMat) {
      byMat = new Map();
      byGeo.set(obj.geometry, byMat);
    }
    let byFlags = byMat.get(obj.material);
    if (!byFlags) {
      byFlags = new Map();
      byMat.set(obj.material, byFlags);
    }
    let batch = byFlags.get(flags);
    if (!batch) {
      batch = {
        geometry: obj.geometry,
        material: obj.material,
        castShadow: cast,
        receiveShadow: recv,
        localMatrices: [],
      };
      byFlags.set(flags, batch);
      batches.push(batch);
    }
    const localMat = new THREE.Matrix4();
    if (obj.matrixWorld) {
      localMat.multiplyMatrices(invRoot, obj.matrixWorld);
    } else if (obj.matrix) {
      localMat.copy(obj.matrix);
    }
    batch.localMatrices.push(localMat);
  });
  return batches;
}

/**
 * Expands a reusable multi-mesh template across an array of transforms using
 * one THREE.InstancedMesh per unique (geometry, material, shadow-flag) bucket.
 */
export function createInstancedFromTemplate(
  THREE,
  templateGroup,
  transforms = [],
  {
    name = '',
    frustumCulled = true,
    userData = null,
    castShadow = null,
    receiveShadow = null,
    colorFn = null,
  } = {}
) {
  const group = new THREE.Group();
  if (name) group.name = name;
  const list = Array.isArray(transforms) ? transforms : [];
  const batches = collectTemplateBatches(THREE, templateGroup);
  const meshesPerInstance = batches.reduce((sum, b) => sum + b.localMatrices.length, 0);
  const sourceMeshCount = meshesPerInstance * list.length;
  if (list.length === 0 || batches.length === 0) {
    return {
      group,
      meshes: [],
      instanceCount: list.length,
      meshesPerInstance,
      sourceMeshCount,
      drawCalls: 0,
      drawCallsSaved: 0,
      dispose() {},
    };
  }

  const dummy = new THREE.Object3D();
  const instanceMatrices = list.map((t) => resolveInstanceMatrix(THREE, t, dummy, new THREE.Matrix4()));
  const worldMat = new THREE.Matrix4();
  const meshes = [];

  if (typeof THREE.InstancedMesh !== 'function') {
    for (let tIdx = 0; tIdx < instanceMatrices.length; tIdx += 1) {
      const instMat = instanceMatrices[tIdx];
      for (let bIdx = 0; bIdx < batches.length; bIdx += 1) {
        const batch = batches[bIdx];
        for (let mIdx = 0; mIdx < batch.localMatrices.length; mIdx += 1) {
          const mesh = new THREE.Mesh(batch.geometry, batch.material);
          mesh.applyMatrix4?.(worldMat.multiplyMatrices(instMat, batch.localMatrices[mIdx]));
          mesh.castShadow = castShadow !== null ? Boolean(castShadow) : batch.castShadow;
          mesh.receiveShadow = receiveShadow !== null ? Boolean(receiveShadow) : batch.receiveShadow;
          mesh.frustumCulled = frustumCulled;
          if (userData && mesh.userData) Object.assign(mesh.userData, userData);
          group.add(mesh);
          meshes.push(mesh);
        }
      }
    }
    return {
      group,
      meshes,
      instanceCount: list.length,
      meshesPerInstance,
      sourceMeshCount,
      drawCalls: meshes.length,
      drawCallsSaved: Math.max(0, sourceMeshCount - meshes.length),
      dispose({ disposeResources = true } = {}) {
        disposeMeshList(meshes, disposeResources);
      },
    };
  }

  for (let bIdx = 0; bIdx < batches.length; bIdx += 1) {
    const batch = batches[bIdx];
    const totalCount = instanceMatrices.length * batch.localMatrices.length;
    const inst = new THREE.InstancedMesh(batch.geometry, batch.material, totalCount);
    inst.name = name ? `${name}_b${bIdx}` : `inst_b${bIdx}`;
    inst.castShadow = castShadow !== null ? Boolean(castShadow) : batch.castShadow;
    inst.receiveShadow = receiveShadow !== null ? Boolean(receiveShadow) : batch.receiveShadow;
    inst.frustumCulled = frustumCulled;
    if (inst.userData) {
      inst.userData.__instancedStatic = true;
      if (userData) Object.assign(inst.userData, userData);
    }
    let slot = 0;
    let wroteColor = false;
    for (let tIdx = 0; tIdx < instanceMatrices.length; tIdx += 1) {
      const instMat = instanceMatrices[tIdx];
      for (let mIdx = 0; mIdx < batch.localMatrices.length; mIdx += 1) {
        worldMat.multiplyMatrices(instMat, batch.localMatrices[mIdx]);
        inst.setMatrixAt(slot, worldMat);
        if (typeof colorFn === 'function' && typeof inst.setColorAt === 'function') {
          const color = colorFn(tIdx, bIdx, mIdx);
          if (color != null) {
            inst.setColorAt(slot, color);
            wroteColor = true;
          }
        }
        slot += 1;
      }
    }
    inst.count = totalCount;
    if (inst.instanceMatrix) inst.instanceMatrix.needsUpdate = true;
    if (wroteColor && inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingBox?.();
    if (typeof inst.computeBoundingSphere === 'function') {
      inst.computeBoundingSphere();
    } else {
      inst.frustumCulled = false;
    }
    group.add(inst);
    meshes.push(inst);
  }

  return {
    group,
    meshes,
    instanceCount: list.length,
    meshesPerInstance,
    sourceMeshCount,
    drawCalls: meshes.length,
    drawCallsSaved: Math.max(0, sourceMeshCount - meshes.length),
    dispose({ disposeResources = true } = {}) {
      disposeMeshList(meshes, disposeResources);
    },
  };
}

/**
 * Manages up to 3 distance-based LOD tiers backed by pre-allocated InstancedMesh pools
 * with hysteresis and a camera-movement threshold to avoid per-frame matrix thrashing.
 */
export function createInstancedDistanceLOD(
  THREE,
  {
    nearTemplate,
    midTemplate = null,
    farTemplate = null,
    transforms = [],
    midDistance = 55,
    farDistance = 105,
    hysteresis = 2.0,
    moveThreshold = 0.5,
    name = '',
  } = {}
) {
  const group = new THREE.Group();
  if (name) group.name = name;
  const list = Array.isArray(transforms) ? transforms : [];
  const n = list.length;
  const dummy = new THREE.Object3D();
  const positions = new Float32Array(n * 3);
  const instanceMatrices = new Array(n);
  for (let i = 0; i < n; i += 1) {
    const [px, py, pz] = extractTransformPosition(list[i]);
    positions[i * 3] = px;
    positions[i * 3 + 1] = py;
    positions[i * 3 + 2] = pz;
    instanceMatrices[i] = resolveInstanceMatrix(THREE, list[i], dummy, new THREE.Matrix4());
  }

  const tierLabels = ['near', 'mid', 'far'];
  const templates = [nearTemplate, midTemplate, farTemplate];
  const tiers = [null, null, null];
  const allMeshes = [];

  for (let tierIdx = 0; tierIdx < 3; tierIdx += 1) {
    const tpl = templates[tierIdx];
    if (!tpl || n === 0) continue;
    const batches = collectTemplateBatches(THREE, tpl);
    if (batches.length === 0) continue;
    const pools = [];
    for (let bIdx = 0; bIdx < batches.length; bIdx += 1) {
      const batch = batches[bIdx];
      const capacity = n * batch.localMatrices.length;
      const inst = new THREE.InstancedMesh(batch.geometry, batch.material, capacity);
      inst.name = name ? `${name}_${tierLabels[tierIdx]}_b${bIdx}` : `lod_${tierLabels[tierIdx]}_b${bIdx}`;
      inst.castShadow = batch.castShadow;
      inst.receiveShadow = batch.receiveShadow;
      inst.count = 0;
      inst.visible = false;
      if (inst.userData) inst.userData.__instancedStatic = true;
      group.add(inst);
      allMeshes.push(inst);
      pools.push({ inst, localMatrices: batch.localMatrices });
    }
    tiers[tierIdx] = {
      label: tierLabels[tierIdx],
      batches,
      pools,
      meshesPerInstance: batches.reduce((sum, b) => sum + b.localMatrices.length, 0),
      drawCalls: pools.length,
      activeInstances: 0,
    };
  }

  const hasMid = Boolean(tiers[1]);
  const hasFar = Boolean(tiers[2]);
  const band = Math.max(0, hysteresis);
  const moveSqThreshold = Math.max(0, moveThreshold) * Math.max(0, moveThreshold);
  const tierOf = new Int8Array(n).fill(-1);
  const worldMat = new THREE.Matrix4();
  let lastX = Number.NaN;
  let lastY = Number.NaN;
  let lastZ = Number.NaN;
  let initialized = false;

  function classify(dist, prev) {
    if (!hasMid && !hasFar) return tiers[0] ? 0 : -1;
    if (prev < 0) {
      if (hasFar && dist >= (hasMid ? farDistance : midDistance)) return 2;
      if (hasMid && dist >= midDistance) return 1;
      return 0;
    }
    if (prev === 0) {
      if (hasFar && dist >= farDistance + band) return 2;
      if (hasMid && dist >= midDistance + band) return 1;
      if (!hasMid && hasFar && dist >= midDistance + band) return 2;
      return 0;
    }
    if (prev === 1) {
      if (dist < midDistance - band) return 0;
      if (hasFar && dist >= farDistance + band) return 2;
      return 1;
    }
    if (!hasMid) return dist < midDistance - band ? 0 : 2;
    if (dist < midDistance - band) return 0;
    if (dist < farDistance - band) return 1;
    return 2;
  }

  function update(cameraPos, { force = false } = {}) {
    if (!cameraPos || n === 0) return false;
    const cx = cameraPos.x || 0;
    const cy = cameraPos.y || 0;
    const cz = cameraPos.z || 0;
    if (!force && initialized && moveSqThreshold > 0) {
      const dx = cx - lastX;
      const dy = cy - lastY;
      const dz = cz - lastZ;
      if (dx * dx + dy * dy + dz * dz < moveSqThreshold) return false;
    }
    lastX = cx;
    lastY = cy;
    lastZ = cz;

    let changed = false;
    for (let i = 0; i < n; i += 1) {
      const dx = positions[i * 3] - cx;
      const dy = positions[i * 3 + 1] - cy;
      const dz = positions[i * 3 + 2] - cz;
      const dist = Math.hypot(dx, dy, dz);
      const next = classify(dist, tierOf[i]);
      if (next !== tierOf[i]) {
        tierOf[i] = next;
        changed = true;
      }
    }
    if (!changed && initialized && !force) return false;
    initialized = true;

    for (let tierIdx = 0; tierIdx < 3; tierIdx += 1) {
      const tier = tiers[tierIdx];
      if (!tier) continue;
      const memberIndices = [];
      for (let i = 0; i < n; i += 1) {
        if (tierOf[i] === tierIdx) memberIndices.push(i);
      }
      tier.activeInstances = memberIndices.length;
      for (const pool of tier.pools) {
        const { inst, localMatrices } = pool;
        let slot = 0;
        for (let m = 0; m < memberIndices.length; m += 1) {
          const instMat = instanceMatrices[memberIndices[m]];
          for (let l = 0; l < localMatrices.length; l += 1) {
            worldMat.multiplyMatrices(instMat, localMatrices[l]);
            inst.setMatrixAt(slot, worldMat);
            slot += 1;
          }
        }
        inst.count = slot;
        inst.visible = slot > 0;
        if (inst.instanceMatrix) inst.instanceMatrix.needsUpdate = true;
        if (slot > 0) {
          inst.computeBoundingBox?.();
          if (typeof inst.computeBoundingSphere === 'function') {
            inst.computeBoundingSphere();
          } else {
            inst.frustumCulled = false;
          }
        }
      }
    }
    return changed;
  }

  function getCounts() {
    return {
      near: tiers[0]?.activeInstances || 0,
      mid: tiers[1]?.activeInstances || 0,
      far: tiers[2]?.activeInstances || 0,
      total: n,
    };
  }

  const uninstancedMeshCount = tiers.reduce((sum, t) => sum + (t ? t.meshesPerInstance * n : 0), 0);
  return {
    group,
    tiers: { near: tiers[0], mid: tiers[1], far: tiers[2] },
    instanceCount: n,
    uninstancedMeshCount,
    nearDrawCalls: tiers[0]?.drawCalls || 0,
    midDrawCalls: tiers[1]?.drawCalls || 0,
    farDrawCalls: tiers[2]?.drawCalls || 0,
    update,
    getCounts,
    dispose({ disposeResources = true } = {}) {
      disposeMeshList(allMeshes, disposeResources);
    },
  };
}
