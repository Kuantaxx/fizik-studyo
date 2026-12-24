/**
 * Automated Node verification suite for the 3D Fizik Şehri architecture.
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

import {
  createCanvasTexturePool,
  createDistanceLOD,
  createFixedTimestepRunner,
  createInstancedDistanceLOD,
  createInstancedFromTemplate,
  mergeStaticSubtree
} from '../src/core/city_webgl/perf_optimizer.js';
import {
  DEFAULT_GLB_DECODER_PATHS,
  clearCityGLBCache,
  clearGLBExtensionDecoders,
  enableDefaultLocalGLBDecoders,
  getGLBDecoderPaths,
  inspectGLBExtensions,
  loadCityGLB,
  probeLocalGLBDecoders,
  registerGLBExtensionDecoders,
  setGLBDecoderPaths
} from '../src/core/city_webgl/postfx_and_glb.js';
import {
  HUD_MODES,
  clearVersionedStorageCache,
  createCityStore,
  createDeferredScheduler,
  createVersionedStorage
} from '../src/core/city_webgl/city_store.js';
import {
  CityShell,
  HUD_VARIANTS,
  attachCityHudShell,
  getHudVariant
} from '../src/core/city_webgl/city_hud_shell.js';
import {
  CAMPUS_ICON_PATHS,
  getCampusIconEmblem
} from '../src/core/city_webgl/campus_icons.js';
import { getStudioTheme } from '../src/core/design_tokens.js';
import {
  getEkinCutoutUrl,
  getScientistPortraitUrl
} from '../src/core/city_webgl/portraits_loader.js';
import {
  ensureThree,
  getThree,
  resolveThreeUrl,
  resetThreeLoaderForTests
} from '../src/core/three_loader.js';
import { LabViewport3D } from '../src/core/engine3d.js';
import { createSandbox3D, createSandbox3DAsync } from '../src/core/sandbox_3d.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;

const pendingChecks = [];
function check(name, fn) {
  pendingChecks.push({ name, fn });
}

check('extracted 50 scientist portraits + Ekin assets + classic wrappers', () => {
  const dir = resolve(root, 'assets/scientists/portraits');
  assert.ok(existsSync(dir), 'assets/scientists/portraits directory missing');
  const jpgs = readdirSync(dir).filter((f) => f.endsWith('.jpg'));
  assert.equal(jpgs.length, 50, `Expected 50 portrait jpgs, found ${jpgs.length}`);
  assert.ok(statSync(resolve(root, 'assets/ekin_cutout.webp')).size > 100000);
  assert.ok(statSync(resolve(root, 'assets/ekin_avatar.webp')).size > 1000);
  for (const idx of [1, 2, 3, 4]) {
    assert.ok(statSync(resolve(root, `vendor/scientist-portraits-${idx}.js`)).size > 200000);
    assert.ok(statSync(resolve(root, `src/core/city_webgl/portraits/pack_${idx}.js`)).size > 200000);
  }
  assert.ok(statSync(resolve(root, 'vendor/ekin-portrait.js')).size > 100000);
  assert.ok(existsSync(resolve(root, 'src/core/city_webgl/scientist_portraits_data.js')));
  assert.ok(statSync(resolve(root, 'src/core/city_webgl/scientist_portraits_data.js')).size < 4096);
  assert.ok(existsSync(resolve(root, 'src/core/ekin_portrait_data.js')));
  assert.equal(getScientistPortraitUrl('ibn-heysem').split('?')[0], 'assets/scientists/portraits/ibn-heysem.jpg');
  assert.equal(getEkinCutoutUrl(), 'assets/ekin_cutout.webp');
});

check('no static portrait imports and dynamic splitting hooks in place', () => {
  const appSrc = readFileSync(resolve(root, 'src/core/app.js'), 'utf8');
  const tf7Src = readFileSync(resolve(root, 'src/core/home_tf7.js'), 'utf8');
  const citySrc = readFileSync(resolve(root, 'src/core/home_city_webgl.js'), 'utf8');
  const museumSrc = readFileSync(resolve(root, 'src/core/city_webgl/museum_interior_3d.js'), 'utf8');

  assert.doesNotMatch(appSrc, /import\s+\{[^}]*createHomeCityWebGL[^}]*\}\s+from\s+['"]\.\/home_city_webgl\.js['"]/);
  assert.match(appSrc, /import\(\s*['"]\.\/home_city_webgl\.js['"]\s*\)/);
  assert.doesNotMatch(tf7Src, /ekin_portrait_data\.js/);
  assert.doesNotMatch(citySrc, /ekin_portrait_data\.js/);
  assert.doesNotMatch(citySrc, /scientist_portraits_data\.js/);
  assert.doesNotMatch(citySrc, /import\s+\{[^}]*createMuseumInterior3D[^}]*\}\s+from/);
  assert.match(citySrc, /import\(\s*['"]\.\/city_webgl\/museum_interior_3d\.js['"]\s*\)/);
  assert.doesNotMatch(museumSrc, /scientist_portraits_data\.js/);
});

check('createCanvasTexturePool evicts least-recently-used texture safely', () => {
  const disposed = [];
  const pool = createCanvasTexturePool(2);
  pool.getOrCreate('a', () => ({ id: 'a', dispose: () => disposed.push('a') }));
  pool.getOrCreate('b', () => ({ id: 'b', dispose: () => disposed.push('b') }));
  assert.equal(pool.getOrCreate('a', () => ({ id: 'new' })).id, 'a');
  pool.getOrCreate('c', () => ({ id: 'c', dispose: () => disposed.push('c') }));
  assert.deepEqual(disposed, ['b']);
  pool.clear();
  assert.deepEqual(disposed.sort(), ['a', 'b', 'c']);
});

check('createFixedTimestepRunner clamps huge deltas to maxSubsteps', () => {
  const runner = createFixedTimestepRunner(1 / 60, 4);
  let ticks = 0;
  let total = 0;
  const count = runner.advance(0.5, (step) => {
    ticks += 1;
    total += step;
  });
  assert.equal(count, 4);
  assert.equal(ticks, 4);
  assert.ok(Math.abs(total - 4 / 60) < 1e-6);
  runner.reset();
  assert.equal(runner.advance(0.004, () => { ticks += 1; }), 0);
});

check('createDistanceLOD supports 2-tier and 3-tier (0 / 55 / 105) distance levels', () => {
  class FakeLOD {
    constructor() { this.levels = []; }
    addLevel(obj, dist) { this.levels.push({ obj, dist }); }
  }
  const lod2 = createDistanceLOD({ LOD: FakeLOD }, { near: { id: 'n' }, far: { id: 'f' }, farDistance: 95, name: 'oak2' });
  assert.equal(lod2.name, 'oak2');
  assert.deepEqual(lod2.levels.map((l) => l.dist), [0, 95]);

  const lod3 = createDistanceLOD({ LOD: FakeLOD }, {
    near: { id: 'n' },
    mid: { id: 'm' },
    midDistance: 55,
    far: { id: 'f' },
    farDistance: 105,
    name: 'oak3'
  });
  assert.equal(lod3.name, 'oak3');
  assert.deepEqual(lod3.levels.map((l) => l.dist), [0, 55, 105]);
});

check('mergeStaticSubtree preserves indexed geometry, skips shared external dispose, chunks spatially', () => {
  class FakeAttr {
    constructor(array, itemSize, normalized = false) {
      this.array = array;
      this.itemSize = itemSize;
      this.count = array.length / itemSize;
      this.normalized = normalized;
    }
    clone() { return new FakeAttr(new this.array.constructor(this.array), this.itemSize, this.normalized); }
  }
  class FakeGeo {
    constructor(positions = [], indices = null) {
      this.attributes = positions.length ? { position: new FakeAttr(new Float32Array(positions), 3) } : {};
      this.index = indices ? new FakeAttr(new Uint16Array(indices), 1) : null;
      this.groups = [];
      this.disposed = false;
      this.boundingSphere = null;
    }
    clone() { return new FakeGeo(this.attributes.position?.array || [], this.index?.array || null); }
    computeVertexNormals() {
      const len = this.attributes.position.array.length;
      const normals = new Float32Array(len);
      for (let i = 2; i < len; i += 3) normals[i] = 1;
      this.attributes.normal = new FakeAttr(normals, 3);
    }
    deleteAttribute(k) { delete this.attributes[k]; }
    applyMatrix4(m) {
      const arr = this.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += m.tx;
        arr[i + 1] += m.ty;
        arr[i + 2] += m.tz;
      }
    }
    getAttribute(k) { return this.attributes[k]; }
    setAttribute(k, v) { this.attributes[k] = v; }
    setIndex(v) { this.index = v; }
    computeBoundingBox() {
      const arr = this.attributes.position.array;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (let i = 0; i < arr.length; i += 3) {
        minX = Math.min(minX, arr[i]); maxX = Math.max(maxX, arr[i]);
        minY = Math.min(minY, arr[i + 1]); maxY = Math.max(maxY, arr[i + 1]);
        minZ = Math.min(minZ, arr[i + 2]); maxZ = Math.max(maxZ, arr[i + 2]);
      }
      this.boundingBox = {
        min: { x: minX, y: minY, z: minZ },
        max: { x: maxX, y: maxY, z: maxZ },
        getSize: (t) => { t.x = maxX - minX; t.y = maxY - minY; t.z = maxZ - minZ; return t; },
        getCenter: (t) => { t.x = (minX + maxX) / 2; t.y = (minY + maxY) / 2; t.z = (minZ + maxZ) / 2; return t; }
      };
    }
    computeBoundingSphere() {
      this.boundingSphere = { radius: 1, center: { x: 0, y: 0, z: 0 } };
    }
    dispose() { this.disposed = true; }
  }
  class FakeMat4 {
    constructor(tx = 0, ty = 0, tz = 0) { this.tx = tx; this.ty = ty; this.tz = tz; }
    copy(m) { this.tx = m.tx; this.ty = m.ty; this.tz = m.tz; return this; }
    invert() { this.tx = -this.tx; this.ty = -this.ty; this.tz = -this.tz; return this; }
    multiplyMatrices(a, b) { this.tx = a.tx + b.tx; this.ty = a.ty + b.ty; this.tz = a.tz + b.tz; return this; }
    determinant() { return 1; }
  }
  class FakeObj {
    constructor(name = '') {
      this.name = name;
      this.children = [];
      this.parent = null;
      this.visible = true;
      this.userData = {};
      this.matrixWorld = new FakeMat4();
    }
    add(c) { c.parent = this; this.children.push(c); }
    remove(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parent = null; }
    updateMatrixWorld() {}
    traverse(fn) { fn(this); for (const c of [...this.children]) c.traverse(fn); }
  }
  class FakeMesh extends FakeObj {
    constructor(geo, mat, tx = 0) {
      super('mesh');
      this.isMesh = true;
      this.geometry = geo;
      this.material = mat;
      this.matrixWorld = new FakeMat4(tx, 0, 0);
      this.castShadow = false;
      this.receiveShadow = false;
      this.frustumCulled = true;
    }
  }
  class FakeBox3 {
    constructor() {
      this.min = { x: 0, y: 0, z: 0 };
      this.max = { x: 0, y: 0, z: 0 };
    }
    copy(b) {
      this.min = { ...b.min };
      this.max = { ...b.max };
      return this;
    }
    applyMatrix4(m) {
      this.min.x += m.tx; this.min.y += m.ty; this.min.z += m.tz;
      this.max.x += m.tx; this.max.y += m.ty; this.max.z += m.tz;
      return this;
    }
    getSize(t) {
      t.x = this.max.x - this.min.x;
      t.y = this.max.y - this.min.y;
      t.z = this.max.z - this.min.z;
      return t;
    }
    getCenter(t) {
      t.x = (this.min.x + this.max.x) * 0.5;
      t.y = (this.min.y + this.max.y) * 0.5;
      t.z = (this.min.z + this.max.z) * 0.5;
      return t;
    }
  }
  const FakeTHREE = {
    Box3: FakeBox3,
    Group: FakeObj,
    BufferGeometry: FakeGeo,
    BufferAttribute: FakeAttr,
    Matrix4: FakeMat4,
    Mesh: FakeMesh,
    Vector3: class { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } }
  };

  const sharedMat = { uuid: 'mat-1' };
  const sharedGeo = new FakeGeo([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2]);
  const scene = new FakeObj('scene');
  const targetGroup = new FakeObj('target');
  const siblingGroup = new FakeObj('sibling');
  scene.add(targetGroup);
  scene.add(siblingGroup);

  targetGroup.add(new FakeMesh(sharedGeo, sharedMat, 0));
  targetGroup.add(new FakeMesh(sharedGeo, sharedMat, 2));
  targetGroup.add(new FakeMesh(new FakeGeo([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2]), sharedMat, 120));
  targetGroup.add(new FakeMesh(new FakeGeo([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2]), sharedMat, 122));
  siblingGroup.add(new FakeMesh(sharedGeo, sharedMat, 50));

  const res = mergeStaticSubtree(FakeTHREE, targetGroup, { sceneRoot: scene, chunkSize: 48 });
  assert.equal(res.mergedCount, 4);
  assert.equal(res.chunkCount, 2);
  assert.equal(sharedGeo.disposed, false, 'Shared geometry outside merged subtree was erroneously disposed');
  const mergedMeshes = [];
  targetGroup.traverse((o) => { if (o.isMesh) mergedMeshes.push(o); });
  assert.equal(mergedMeshes.length, 2);
  assert.ok(mergedMeshes.every((m) => m.geometry.index && m.geometry.index.count === 6), 'Merged geometry lost index buffer');
});

check('setGLBDecoderPaths enforces local-only URLs', () => {
  const remoteProto = 'https' + '://';
  setGLBDecoderPaths({ dracoPath: remoteProto + 'example.invalid/draco/', ktx2Path: '//example.invalid/basis/' });
  assert.equal(getGLBDecoderPaths().dracoPath, null);
  assert.equal(getGLBDecoderPaths().ktx2Path, null);
  setGLBDecoderPaths({ dracoPath: 'vendor/decoders/draco/' });
  assert.equal(getGLBDecoderPaths().dracoPath, 'vendor/decoders/draco/');
  setGLBDecoderPaths({ dracoPath: '' });
  assert.equal(getGLBDecoderPaths().dracoPath, null);
});

check('city_store selector notifications, hudMode transitions, storage migration & deferred scheduler', () => {
  const store = createCityStore();
  let modeCalls = 0;
  let fxCalls = 0;
  store.subscribe((s) => s.hudMode, () => { modeCalls += 1; });
  store.subscribe((s) => s.fxTier, () => { fxCalls += 1; });

  store.actions.syncHudMode({ museumOpen: false, smartboard: false, walk: true });
  assert.equal(store.getState().hudMode, HUD_MODES.WALK);
  assert.equal(modeCalls, 1);
  assert.equal(fxCalls, 0);

  store.actions.syncHudMode({ museumOpen: true, smartboard: true, walk: true });
  assert.equal(store.getState().hudMode, HUD_MODES.MUSEUM);
  assert.equal(modeCalls, 2);

  store.actions.setFxTier('lite');
  store.actions.setFxTier('lite');
  assert.equal(fxCalls, 1);

  assert.equal(Object.keys(HUD_VARIANTS).length, 4);
  assert.equal(getHudVariant(HUD_MODES.SMARTBOARD).mode, 'smartboard');
  assert.equal(typeof CityShell.attach, 'function');
  assert.equal(typeof attachCityHudShell(null, store).dispose, 'function');

  const bag = new Map([['__test_v_key', JSON.stringify(['F9.1.1', 42])]]);
  const prevLS = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (bag.has(k) ? bag.get(k) : null),
    setItem: (k, v) => bag.set(k, String(v))
  };
  try {
    clearVersionedStorageCache();
    const st = createVersionedStorage('__test_v_key', {
      version: 1,
      fallback: () => [],
      migrate: (v) => (Array.isArray(v) ? v.map(String) : [])
    });
    assert.deepEqual(st.read(), ['F9.1.1', '42']);
    assert.equal(st.write(['F9.1.1', 'F9.1.2']), true);
    globalThis.localStorage.setItem = () => { throw new Error('quota'); };
    assert.equal(st.write(['unsaved']), false);
    assert.deepEqual(st.read(), ['unsaved']);
    assert.deepEqual(JSON.parse(bag.get('__test_v_key')).data, ['F9.1.1','F9.1.2']);
    globalThis.localStorage = undefined;
    assert.equal(st.write(['session only']), false);
    assert.deepEqual(st.read(), ['session only']);
    assert.equal(JSON.parse(bag.get('__test_v_key')).__v, 1);
  } finally {
    globalThis.localStorage = prevLS;
    clearVersionedStorageCache();
  }

  let runs = 0;
  const sched = createDeferredScheduler(() => { runs += 1; });
  sched.schedule();
  sched.schedule();
  sched.schedule();
  sched.flush();
  assert.equal(runs, 1);
  store.actions.destroy();
});

check('campus icons follow 2-step stroke scale (1.5 / 1.8) and pin emblem is 15px', () => {
  const keys = Object.keys(CAMPUS_ICON_PATHS);
  assert.equal(keys.length, 17, `Expected 17 campus icons (brand + 16), found ${keys.length}`);
  const allowed = new Set(['1.5', '1.8']);
  for (const key of keys) {
    const svg = CAMPUS_ICON_PATHS[key];
    for (const m of svg.matchAll(/stroke-width="([^"]+)"/g)) {
      assert.ok(allowed.has(m[1]), `Icon "${key}" uses off-scale stroke-width="${m[1]}"`);
    }
  }
  const pinHtml = getCampusIconEmblem('grade9', '#0ea5e9', 'pin');
  assert.match(pinHtml, /width="15" height="15"/);
});

check('design_tokens exposes semantic aliases alongside legacy keys for light, dark and projector', () => {
  for (const themeName of ['okul-lab', 'midnight', 'projector']) {
    const t = getStudioTheme(themeName);
    for (const k of ['accentPrimary', 'accentTint', 'surfacePanel', 'surfacePanelAlt', 'surfaceHover', 'borderSeam', 'borderSeamStrong', 'textInk', 'textInkSecondary', 'orange', 'yellow', 'panel', 'ink']) {
      assert.ok(k in t && t[k], `Missing ${themeName}.${k}`);
    }
    assert.equal(t.accentPrimary, t.orange);
    assert.equal(t.surfacePanel, t.panel);
    assert.equal(t.textInk, t.ink);
  }
});

check('sw.js drops upfront portrait/GLB precache and serves them lazily cache-first', () => {
  const sw = readFileSync(resolve(root, 'sw.js'), 'utf8');
  assert.doesNotMatch(sw, /scientist_portraits_data\.js/);
  assert.doesNotMatch(sw, /ekin_portrait_data\.js/);
  assert.doesNotMatch(sw, /assets\/models\/city_oak_tree\.glb/);
  assert.match(sw, /portraits_loader\.js/);
  assert.match(sw, /city_store\.js/);
  assert.match(sw, /city_hud_shell\.js/);
  assert.match(sw, /cacheFirstAsset/);
});

check('vercel.json preserves strict CSP and defines immutable/SWR cache headers', () => {
  const vercel = JSON.parse(readFileSync(resolve(root, 'vercel.json'), 'utf8'));
  const sources = new Map(vercel.headers.map((h) => [h.source, h.headers]));
  assert.ok(sources.has('/(.*)'));
  assert.ok(sources.has('/vendor/fonts/(.*)'));
  const esmRule = vercel.headers.find(rule => rule.source.startsWith('/vendor/esm/'));
  assert.ok(esmRule);
  const immutablePath = new RegExp(`^${esmRule.source}$`);
  assert.ok(immutablePath.test('/vendor/esm/home_city_webgl-ABCD1234.js'));
  assert.ok(!immutablePath.test('/vendor/esm/app.js'));
  assert.ok(esmRule.headers.some(h => h.key === 'Cache-Control' && h.value.includes('immutable')));
  assert.ok(sources.has('/assets/scientists/portraits/(.*)'));
  assert.ok(sources.has('/assets/audio/(.*)'));
  assert.ok(sources.has('/assets/models/(.*)'));
  const csp = sources.get('/(.*)').find((h) => h.key === 'Content-Security-Policy')?.value || '';
  assert.ok(csp.includes("script-src 'self'"));
  assert.ok(!csp.includes('unsafe-eval'));
});


check('museum discipline icons strictly follow 2-step stroke scale (1.5 / 1.8)', () => {
  const museumSrc = readFileSync(resolve(root, 'src/core/city_webgl/museum_interior_3d.js'), 'utf8');
  const blockMatch = museumSrc.match(/const MUSEUM_DISC_ICONS = \{([\s\S]*?)\n\};/);
  assert.ok(blockMatch, 'MUSEUM_DISC_ICONS block missing');
  const strokes = [...blockMatch[1].matchAll(/stroke-width="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(strokes.length >= 6, 'Expected stroke-width definitions inside MUSEUM_DISC_ICONS');
  const allowed = new Set(['1.5', '1.8']);
  for (const sw of strokes) {
    assert.ok(allowed.has(sw), `Museum icon uses off-scale stroke-width="${sw}"`);
  }
});

check('no runtime linear .find/.findIndex on indexed city, monument, or scientist arrays', () => {
  const citySrc = readFileSync(resolve(root, 'src/core/home_city_webgl.js'), 'utf8');
  const museumSrc = readFileSync(resolve(root, 'src/core/city_webgl/museum_interior_3d.js'), 'utf8');
  assert.doesNotMatch(citySrc, /CITY_DESTINATIONS\.find(Index)?\(/);
  assert.doesNotMatch(citySrc, /FIELD_MONUMENTS\.find(Index)?\(/);
  const sciMatches = [...museumSrc.matchAll(/SCIENCE_MUSEUM_SCIENTISTS\.find(Index)?\([^\n]*/g)].map((m) => m[0]);
  assert.equal(sciMatches.length, 1, `Expected only module-top FIRST_WORLD_SCIENTIST_IDX, found: ${sciMatches.join(' | ')}`);
  assert.match(sciMatches[0], /origin === 'world'/);
});

check('canvas texture pool is wired into museum portraits with teardown', () => {
  const museumSrc = readFileSync(resolve(root, 'src/core/city_webgl/museum_interior_3d.js'), 'utf8');
  assert.match(museumSrc, /createCanvasTexturePool/);
  assert.match(museumSrc, /portraitTexturePool\.getOrCreate/);
  assert.match(museumSrc, /portraitTexturePool\.clear\(\)/);
});

check('no direct localStorage references outside city_store.js in city WebGL sources', () => {
  const cityDir = resolve(root, 'src/core/city_webgl');
  const files = ['../home_city_webgl.js', ...readdirSync(cityDir).filter((f) => f.endsWith('.js') && f !== 'city_store.js' && f !== 'scientist_portraits_data.js')];
  for (const f of files) {
    const content = readFileSync(resolve(cityDir, f), 'utf8');
    assert.doesNotMatch(content, /\blocalStorage\b/, `Unexpected localStorage reference in ${f}`);
  }
});

check('index.html loads split vendor/esm entrypoint with src fallback and sw.js caches it lazily', () => {
  const html = readFileSync(resolve(root, 'index.html'), 'utf8');
  const sw = readFileSync(resolve(root, 'sw.js'), 'utf8');
  assert.match(html, /import\(['"]\.\/vendor\/esm\/app\.js\?v=/);
  assert.match(html, /import\(['"]\.\/src\/core\/app\.js\?v=/);
  assert.match(sw, /lazyEsmPrefix/);
});

check('home-city-webgl.css uses z-index tokens only and keeps !important restrained', () => {
  const css = readFileSync(resolve(root, 'css/home-city-webgl.css'), 'utf8');
  const rawZ = [...css.matchAll(/\bz-index\s*:\s*\d+/g)];
  assert.equal(rawZ.length, 0, `Found raw numeric z-index: ${rawZ.map((m) => m[0]).join(', ')}`);
  const importantCount = (css.match(/!important/g) || []).length;
  assert.ok(importantCount <= 25, `Expected <= 25 !important declarations, found ${importantCount}`);
});


check('three-lab-bundle.js is removed from blocking index.html and centralized in three_loader.js', () => {
  const html = readFileSync(resolve(root, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /<script[^>]+vendor\/three-lab-bundle\.js/);
  for (const rel of [
    'src/core/engine3d.js',
    'src/core/sandbox_3d.js',
    'src/core/home_city_webgl.js',
    'src/core/city_webgl/museum_interior_3d.js'
  ]) {
    const body = readFileSync(resolve(root, rel), 'utf8');
    assert.doesNotMatch(body, /\bwindow\.THREE\b/, `Unexpected direct window.THREE read in ${rel}`);
    assert.match(body, /three_loader\.js/, `Expected three_loader.js import in ${rel}`);
  }
  const sw = readFileSync(resolve(root, 'sw.js'), 'utf8');
  assert.match(sw, /'\.\/src\/core\/three_loader\.js'/);
  assert.match(sw, /'\.\/vendor\/three-lab-bundle\.js'/);
});

check('ensureThree deduplicates concurrent script loads, forwards ?v= query, and recovers after error', async () => {
  const prevDoc = globalThis.document;
  const prevThree = globalThis.THREE;
  delete globalThis.THREE;
  resetThreeLoaderForTests();

  const appended = [];
  const makeScript = () => ({
    src: '',
    async: false,
    dataset: {},
    listeners: {},
    removed: false,
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); },
    emit(type) { for (const fn of this.listeners[type] || []) fn(); },
    remove() { this.removed = true; }
  });
  globalThis.document = {
    head: { appendChild(el) { appended.push(el); return el; } },
    createElement(tag) {
      assert.equal(tag, 'script');
      return makeScript();
    },
    querySelector(sel) {
      if (sel.includes('?v=')) return { getAttribute: () => 'css/studio.css?v=9.44.0' };
      return appended.find((s) => !s.removed) || null;
    }
  };
  try {
    assert.equal(getThree(), null);
    assert.equal(resolveThreeUrl(), 'vendor/three-lab-bundle.js?v=9.44.0');

    // First attempt fails -> should clean up and allow retry
    const pFail1 = ensureThree();
    const pFail2 = ensureThree();
    assert.equal(appended.length, 1, 'Concurrent ensureThree() calls must share one script tag');
    appended[0].emit('error');
    assert.deepEqual(await Promise.all([pFail1, pFail2]), [null, null]);
    assert.equal(appended[0].removed, true);

    // Second attempt succeeds
    const fakeThree = { REVISION: 'test', WebGLRenderer: null };
    const pOk1 = ensureThree();
    const pOk2 = ensureThree();
    assert.equal(appended.length, 2, 'Retry after error must inject a new script tag');
    assert.equal(appended[1].src, 'vendor/three-lab-bundle.js?v=9.44.0');
    globalThis.THREE = fakeThree;
    appended[1].emit('load');
    const [r1, r2] = await Promise.all([pOk1, pOk2]);
    assert.equal(r1, fakeThree);
    assert.equal(r2, fakeThree);

    // LabViewport3D constructs cleanly without WebGL/THREE and createSandbox3DAsync degrades safely
    delete globalThis.THREE;
    const vp = new LabViewport3D(null);
    assert.equal(vp.isReady, false);
    assert.equal(vp.THREE, null);
    assert.equal(createSandbox3D(null), null);
    assert.equal(await createSandbox3DAsync(null), null);
  } finally {
    resetThreeLoaderForTests();
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
    if (prevThree === undefined) delete globalThis.THREE;
    else globalThis.THREE = prevThree;
  }
});

function createMinimalInstancingTHREE() {
  class Matrix4 {
    constructor() {
      this.isMatrix4 = true;
      this.elements = new Float32Array([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1
      ]);
    }
    copy(m) {
      this.elements.set(m.elements);
      return this;
    }
    invert() {
      const e = this.elements;
      const tx = e[12];
      const ty = e[13];
      const tz = e[14];
      e[12] = -tx;
      e[13] = -ty;
      e[14] = -tz;
      return this;
    }
    multiplyMatrices(a, b) {
      const ae = a.elements;
      const be = b.elements;
      const te = new Float32Array(16);
      for (let row = 0; row < 4; row += 1) {
        for (let col = 0; col < 4; col += 1) {
          te[col * 4 + row] =
            ae[0 * 4 + row] * be[col * 4 + 0] +
            ae[1 * 4 + row] * be[col * 4 + 1] +
            ae[2 * 4 + row] * be[col * 4 + 2] +
            ae[3 * 4 + row] * be[col * 4 + 3];
        }
      }
      this.elements.set(te);
      return this;
    }
    fromArray(arr) {
      this.elements.set(arr);
      return this;
    }
  }
  class Vec3 {
    constructor(x = 0, y = 0, z = 0) {
      this.x = x; this.y = y; this.z = z;
    }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    fromArray(a) { this.x = a[0]; this.y = a[1]; this.z = a[2]; return this; }
  }
  class Object3D {
    constructor() {
      this.children = [];
      this.position = new Vec3();
      this.rotation = new Vec3();
      this.scale = new Vec3(1, 1, 1);
      this.quaternion = { fromArray() {} };
      this.matrix = new Matrix4();
      this.matrixWorld = new Matrix4();
      this.visible = true;
      this.castShadow = false;
      this.receiveShadow = false;
      this.userData = {};
      this.name = '';
    }
    add(...objs) {
      for (const o of objs) { this.children.push(o); o.parent = this; }
      return this;
    }
    updateMatrix() {
      const e = this.matrix.elements;
      const cy = Math.cos(this.rotation.y || 0);
      const sy = Math.sin(this.rotation.y || 0);
      e.set([
        cy * this.scale.x, 0, -sy * this.scale.x, 0,
        0, this.scale.y, 0, 0,
        sy * this.scale.z, 0, cy * this.scale.z, 0,
        this.position.x, this.position.y, this.position.z, 1
      ]);
    }
    updateMatrixWorld(force) {
      this.updateMatrix();
      if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
      else this.matrixWorld.copy(this.matrix);
      for (const c of this.children) c.updateMatrixWorld(force);
    }
    traverse(fn) {
      fn(this);
      for (const c of this.children) c.traverse(fn);
    }
    clone() {
      const copy = new Object3D();
      copy.name = this.name;
      copy.userData = structuredClone(this.userData);
      copy.isMesh = this.isMesh;
      copy.geometry = this.geometry;
      copy.material = this.material;
      copy.children = this.children.map((c) => c.clone());
      return copy;
    }
  }
  class Group extends Object3D {}
  class Mesh extends Object3D {
    constructor(geometry, material) {
      super();
      this.isMesh = true;
      this.geometry = geometry;
      this.material = material;
    }
  }
  class InstancedMesh extends Mesh {
    constructor(geometry, material, capacity) {
      super(geometry, material);
      this.isInstancedMesh = true;
      this.capacity = capacity;
      this.count = capacity;
      this.matrices = new Array(capacity);
      this.colors = new Array(capacity);
      this.instanceMatrix = { needsUpdate: false, updates: 0 };
      this.instanceColor = { needsUpdate: false };
      this.disposed = false;
    }
    setMatrixAt(i, mat) {
      const copy = new Matrix4().copy(mat);
      this.matrices[i] = copy;
    }
    setColorAt(i, col) {
      this.colors[i] = col;
    }
    dispose() {
      this.disposed = true;
    }
  }
  class BufferAttribute {
    constructor(array, itemSize) { this.array = array; this.itemSize = itemSize; this.count = array.length / itemSize; }
  }
  class BufferGeometry {
    constructor() { this.attributes = {}; this.index = null; this.disposed = false; }
    setAttribute(k, v) { this.attributes[k] = v; }
    setIndex(v) { this.index = v; }
    computeVertexNormals() {
      const pos = this.attributes.position;
      this.attributes.normal = new BufferAttribute(new Float32Array(pos ? pos.array.length : 0), 3);
    }
    dispose() { this.disposed = true; }
  }
  class Color {
    constructor(r = 1, g = 1, b = 1) { this.r = r; this.g = g; this.b = b; }
  }
  class MeshStandardMaterial {
    constructor(opts = {}) { Object.assign(this, opts); this.disposed = false; }
    dispose() { this.disposed = true; }
  }
  return { Matrix4, Object3D, Group, Mesh, InstancedMesh, BufferAttribute, BufferGeometry, Color, MeshStandardMaterial, DoubleSide: 2, FrontSide: 0 };
}

function buildSyntheticGLB(gltfJson, binBytes = new Uint8Array(0)) {
  const rawJson = new TextEncoder().encode(JSON.stringify(gltfJson));
  const jsonPad = (4 - (rawJson.byteLength % 4)) % 4;
  const jsonLen = rawJson.byteLength + jsonPad;
  const binPad = (4 - (binBytes.byteLength % 4)) % 4;
  const binLen = binBytes.byteLength + binPad;
  const totalLen = 12 + 8 + jsonLen + (binLen > 0 ? 8 + binLen : 0);
  const buf = new ArrayBuffer(totalLen);
  const dv = new DataView(buf);
  const u8 = new Uint8Array(buf);
  dv.setUint32(0, 0x46546c67, true);
  dv.setUint32(4, 2, true);
  dv.setUint32(8, totalLen, true);
  dv.setUint32(12, jsonLen, true);
  dv.setUint32(16, 0x4e4f534a, true);
  u8.set(rawJson, 20);
  for (let i = 0; i < jsonPad; i += 1) u8[20 + rawJson.byteLength + i] = 0x20;
  if (binLen > 0) {
    const binOff = 20 + jsonLen;
    dv.setUint32(binOff, binLen, true);
    dv.setUint32(binOff + 4, 0x004e4942, true);
    u8.set(binBytes, binOff + 8);
  }
  return buf;
}

check('createInstancedFromTemplate batches shared template geometry/material buckets with colorFn & dispose', () => {
  const T = createMinimalInstancingTHREE();
  const geoA = new T.BufferGeometry();
  const geoB = new T.BufferGeometry();
  const matA = new T.MeshStandardMaterial();
  const matB = new T.MeshStandardMaterial();
  const tpl = new T.Group();
  const m1 = new T.Mesh(geoA, matA); m1.position.set(0, 1, 0); m1.castShadow = true;
  const m2 = new T.Mesh(geoA, matA); m2.position.set(0, 3, 0); m2.castShadow = true;
  const m3 = new T.Mesh(geoB, matB); m3.position.set(1, 0, 0); m3.castShadow = false;
  tpl.add(m1, m2, m3);

  const transforms = [
    { x: 10, y: 0, z: 5, scale: 1 },
    { x: -4, y: 2, z: 8, scale: 2 },
    { x: 0, y: 0, z: -12, scale: 1 }
  ];
  const res = createInstancedFromTemplate(T, tpl, transforms, {
    name: 'TestProps',
    colorFn: (tIdx) => new T.Color(tIdx * 0.2, 0.5, 0.8)
  });
  assert.equal(res.instanceCount, 3);
  assert.equal(res.sourceMeshCount, 9);
  assert.equal(res.drawCalls, 2);
  assert.equal(res.drawCallsSaved, 7);
  assert.equal(res.meshes[0].count, 6);
  assert.equal(res.meshes[1].count, 3);
  assert.equal(res.meshes[0].matrices[0].elements[12], 10);
  assert.equal(res.meshes[0].matrices[0].elements[13], 1);
  assert.equal(res.meshes[0].matrices[3].elements[13], 8); // 2 + 2*3
  assert.equal(res.meshes[0].instanceMatrix.needsUpdate, true);
  assert.equal(res.meshes[0].instanceColor.needsUpdate, true);
  assert.equal(res.meshes[0].colors[4].r, 0.4);
  res.dispose();
  assert.equal(res.meshes[0].disposed, true);
  assert.equal(geoA.disposed, true);
  assert.equal(matB.disposed, true);
});

check('createInstancedDistanceLOD partitions 3 tiers with hysteresis, visibility toggling & moveThreshold', () => {
  const T = createMinimalInstancingTHREE();
  const makeTpl = (n) => {
    const g = new T.Group();
    for (let i = 0; i < n; i += 1) g.add(new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial()));
    return g;
  };
  const ctrl = createInstancedDistanceLOD(T, {
    nearTemplate: makeTpl(4),
    midTemplate: makeTpl(2),
    farTemplate: makeTpl(1),
    transforms: [{ x: 10, y: 0, z: 0 }, { x: 70, y: 0, z: 0 }, { x: 130, y: 0, z: 0 }],
    midDistance: 55,
    farDistance: 105,
    hysteresis: 3,
    moveThreshold: 1,
    name: 'TestLOD'
  });
  assert.equal(ctrl.uninstancedMeshCount, 21);
  assert.equal(ctrl.nearDrawCalls, 4);
  assert.equal(ctrl.update({ x: 0, y: 0, z: 0 }, { force: true }), true);
  assert.deepEqual(ctrl.getCounts(), { near: 1, mid: 1, far: 1, total: 3 });
  // Sub-threshold move skipped
  assert.equal(ctrl.update({ x: 0.4, y: 0, z: 0 }), false);
  // Move so instance 1 is at distance 54 (inside hysteresis band 55 ± 3 -> stays mid)
  assert.equal(ctrl.update({ x: 16, y: 0, z: 0 }), false);
  assert.deepEqual(ctrl.getCounts(), { near: 1, mid: 1, far: 1, total: 3 });
  // Move far away so all 3 enter far tier -> near & mid hidden
  assert.equal(ctrl.update({ x: -200, y: 0, z: 0 }), true);
  assert.deepEqual(ctrl.getCounts(), { near: 0, mid: 0, far: 3, total: 3 });
  assert.equal(ctrl.tiers.near.pools[0].inst.visible, false);
  assert.equal(ctrl.tiers.mid.pools[0].inst.visible, false);
  assert.equal(ctrl.tiers.far.pools[0].inst.visible, true);
  ctrl.dispose();
  assert.equal(ctrl.tiers.far.pools[0].inst.disposed, true);
});

check('inspectGLBExtensions reads real city GLBs and detects Draco/Meshopt/KTX2 extensions', () => {
  const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  for (const [file, expectedImages] of [
    ['city_car.glb', 2],
    ['city_ferry.glb', 2],
    ['city_oak_tree.glb', 0],
    ['city_tram.glb', 2]
  ]) {
    const raw = readFileSync(resolve(rootDir, 'assets', 'models', file));
    const info = inspectGLBExtensions(raw);
    assert.equal(info.version, 2);
    assert.equal(info.meshCount, 1);
    assert.equal(info.imageCount, expectedImages, `${file} imageCount mismatch`);
    assert.ok(
      info.compressedRequired.every((ext) => ext === 'EXT_meshopt_compression'),
      `${file} unexpected required compression: ${info.compressedRequired.join(', ')}`
    );
  }
  const synth = buildSyntheticGLB({
    asset: { version: '2.0' },
    extensionsUsed: ['KHR_draco_mesh_compression', 'EXT_meshopt_compression', 'KHR_texture_basisu'],
    extensionsRequired: ['KHR_draco_mesh_compression', 'KHR_texture_basisu'],
    meshes: [{ primitives: [] }],
    materials: [{}],
    images: [{ mimeType: 'image/ktx2', bufferView: 0 }]
  });
  const sInfo = inspectGLBExtensions(synth);
  assert.equal(sInfo.compressedUsed.length, 3);
  assert.deepEqual(sInfo.compressedRequired, ['KHR_draco_mesh_compression', 'KHR_texture_basisu']);
  assert.equal(sInfo.hasEmbeddedImages, true);
});

check('local GLB decoder hooks sanitize paths, decode Draco, fall back cleanly, and probe via HEAD', async () => {
  const T = createMinimalInstancingTHREE();
  const prevFetch = globalThis.fetch;
  try {
    const defaults = enableDefaultLocalGLBDecoders();
    assert.deepEqual(defaults, DEFAULT_GLB_DECODER_PATHS);
    setGLBDecoderPaths({
      dracoPath: 'data:text/javascript,1',
      meshoptPath: 'javascript:alert(1)',
      ktx2Path: '../outside/basis/'
    });
    assert.deepEqual(getGLBDecoderPaths(), { dracoPath: null, meshoptPath: null, ktx2Path: null });
    setGLBDecoderPaths({ dracoPath: 'blob:https://example.invalid/x' });
    assert.equal(getGLBDecoderPaths().dracoPath, null);

    const dracoBuf = buildSyntheticGLB(
      {
        asset: { version: '2.0' },
        extensionsUsed: ['KHR_draco_mesh_compression'],
        extensionsRequired: ['KHR_draco_mesh_compression'],
        buffers: [{ byteLength: 4 }],
        bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 4 }],
        meshes: [{ primitives: [{ attributes: {}, extensions: { KHR_draco_mesh_compression: { bufferView: 0 } } }] }],
        nodes: [{ mesh: 0 }],
        scenes: [{ nodes: [0] }],
        scene: 0
      },
      new Uint8Array([1, 2, 3, 4])
    );
    const pos = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]);
    const plainBuf = buildSyntheticGLB(
      {
        asset: { version: '2.0' },
        buffers: [{ byteLength: pos.byteLength }],
        bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: pos.byteLength }],
        accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' }],
        meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
        nodes: [{ mesh: 0 }],
        scenes: [{ nodes: [0] }],
        scene: 0
      },
      new Uint8Array(pos.buffer)
    );

    globalThis.fetch = async (url) => ({
      ok: true,
      status: 200,
      arrayBuffer: async () => (String(url).includes('draco') ? dracoBuf : plainBuf)
    });

    // Missing decoder falls back to uncompressed fallbackUrl
    clearCityGLBCache({ disposeDecoders: true });
    const fallbackModel = await loadCityGLB(T, 'assets/models/compressed/draco_tree.glb', {
      fallbackUrl: 'assets/models/plain_tree.glb'
    });
    assert.equal(fallbackModel.children.length, 1);

    // Registered Draco adapter decodes primary GLB directly
    let dracoBytesSeen = 0;
    registerGLBExtensionDecoders({
      draco: {
        decodePrimitive: async ({ bytes }) => {
          dracoBytesSeen = bytes.byteLength;
          return { positions: new Float32Array([0, 0, 0, 2, 0, 0, 0, 2, 0]) };
        }
      }
    });
    const decodedModel = await loadCityGLB(T, 'assets/models/compressed/draco_tree.glb');
    assert.equal(dracoBytesSeen, 4);
    assert.equal(decodedModel.children[0].children[0].geometry.attributes.position.count, 3);

    // HEAD probe checks local decoder binaries only
    const seenUrls = [];
    const probe = await probeLocalGLBDecoders({
      paths: DEFAULT_GLB_DECODER_PATHS,
      fetchImpl: async (url, opts) => {
        seenUrls.push({ url, method: opts.method });
        return { ok: url.includes('/draco/') || url.includes('/meshopt/') };
      }
    });
    assert.equal(probe.ready, false);
    assert.equal(probe.decoders.draco.ready, true);
    assert.equal(probe.decoders.meshopt.ready, true);
    assert.equal(probe.decoders.ktx2.ready, false);
    assert.ok(seenUrls.every((entry) => entry.method === 'HEAD'));
  } finally {
    globalThis.fetch = prevFetch;
    clearCityGLBCache({ disposeDecoders: true });
    setGLBDecoderPaths({ dracoPath: '', meshoptPath: '', ktx2Path: '' });
  }
});

check('home_city_webgl, sw.js, vercel.json & package.json wire InstancedMesh and local GLB decoders', () => {
  const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const citySrc = readFileSync(resolve(rootDir, 'src/core/home_city_webgl.js'), 'utf8');
  const egeSrc = readFileSync(resolve(rootDir, 'src/core/city_webgl/ege_campus_scene.js'), 'utf8');
  const glbSrc = readFileSync(resolve(rootDir, 'src/core/city_webgl/postfx_and_glb.js'), 'utf8');
  const extraSrc = readFileSync(resolve(rootDir, 'src/core/extra_lab_tools.js'), 'utf8');
  assert.ok(egeSrc.includes('pickFromRay'));
  assert.ok(egeSrc.includes('shouldSkipShadowCast'));
  assert.ok(egeSrc.includes('resolvedShadowSize'));
  assert.ok(egeSrc.includes('setQuality'));
  assert.ok(egeSrc.includes('setHoveredLandmark'));
  assert.ok(glbSrc.includes('readResponseBuffer'));
  assert.ok(citySrc.includes('cityHoverTip'));
  assert.ok(citySrc.includes('city-load-progress'));
  assert.ok(extraSrc.includes('swUpdateBanner'));
  assert.ok(citySrc.includes('registerDecoders: registerGLBExtensionDecoders'));
  assert.ok(citySrc.includes('probeDecoders: probeLocalGLBDecoders'));
  assert.ok(citySrc.includes('getInstancingStats'));

  const swSrc = readFileSync(resolve(rootDir, 'sw.js'), 'utf8');
  assert.ok(swSrc.includes("vendor/decoders/"));
  assert.ok(swSrc.includes('ktx2'));
  assert.ok(swSrc.includes('wasm'));

  const vercel = JSON.parse(readFileSync(resolve(rootDir, 'vercel.json'), 'utf8'));
  const decHeader = vercel.headers.find((h) => h.source === '/vendor/decoders/(.*)');
  assert.ok(decHeader, 'Missing /vendor/decoders/(.*) cache header in vercel.json');
  assert.ok(decHeader.headers.some((h) => h.key === 'Cache-Control' && h.value.includes('immutable')));

  const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['optimize:glb'], 'node scripts/optimize_city_glb.mjs');
  assert.ok(existsSync(resolve(rootDir, 'scripts/optimize_city_glb.mjs')));
  assert.ok(citySrc.includes('fizik_city_light_mode'));
  assert.ok(citySrc.includes('resolveAutoLightingMode'));
  assert.ok(citySrc.includes('btnCityCleanView'));
  assert.ok(citySrc.includes('btnCitySnapshot'));
  assert.ok(!citySrc.includes('btnCityAmbient'));
  assert.ok(citySrc.includes('Kısayollar'));
  assert.ok(citySrc.includes('btnCityMobileTools'));
  assert.ok(citySrc.includes('city-pin-bar'));
  assert.ok(!existsSync(resolve(rootDir, 'src/core/city_webgl/shaders_env.js')));
  const tuaPath = resolve(rootDir, 'src/core/city_webgl/tua_mission_center_3d.js');
  assert.ok(existsSync(tuaPath));
  const tuaSrc = readFileSync(tuaPath, 'utf8');
  assert.ok(!tuaSrc.includes('localStorage'), 'tua_mission_center_3d.js must not call raw localStorage');
  assert.ok(citySrc.includes("./city_webgl/tua_mission_center_3d.js"));
  assert.ok(citySrc.includes('btnCityEnterTua3D'));
  assert.ok(citySrc.includes('FİZ.11.1.9'));
  assert.ok(swSrc.includes('./src/core/city_webgl/tua_mission_center_3d.js'));
  assert.ok(tuaSrc.includes('TUA_QUESTS'));
  assert.ok(tuaSrc.includes('drawLiveTelemetryScreen'));
  const labPath = resolve(rootDir, 'src/core/city_webgl/sandbox_lab_3d.js');
  assert.ok(existsSync(labPath));
  const labSrc = readFileSync(labPath, 'utf8');
  assert.ok(!labSrc.includes('localStorage'), 'sandbox_lab_3d.js must not call raw localStorage');
  assert.ok(citySrc.includes('./city_webgl/sandbox_lab_3d.js'));
  assert.ok(citySrc.includes('btnCityEnterSandbox3D'));
  assert.ok(citySrc.includes('cityLiveTools'));
  assert.ok(citySrc.includes('btnCityTour'));
  assert.ok(citySrc.includes('cityShortcutsModal'));
  assert.ok(citySrc.includes('TUA_LINKED_SCIENTISTS'));
  assert.ok(swSrc.includes('./src/core/city_webgl/sandbox_lab_3d.js'));
  assert.ok(swSrc.includes('./vendor/decoders/meshopt/meshopt_decoder.js'));
  const tyPath = resolve(rootDir, 'src/core/city_webgl/ty100_pavilion_3d.js');
  assert.ok(existsSync(tyPath), 'ty100_pavilion_3d.js missing');
  const tySrc = readFileSync(tyPath, 'utf8');
  assert.doesNotMatch(tySrc, /\blocalStorage\b/, 'ty100_pavilion_3d.js must not call raw localStorage');
  assert.doesNotMatch(citySrc, /import\s+[^;]*ty100_pavilion_3d\.js/, 'ty100_pavilion_3d.js must stay lazily split');
  assert.match(citySrc, /import\(\s*['"]\.\/city_webgl\/ty100_pavilion_3d\.js['"]\s*\)/);
  assert.ok(citySrc.includes('btnCityEnterTy1003D'));
  assert.ok(egeSrc.includes('TY100_Pavilion'));
  assert.ok(swSrc.includes('./src/core/city_webgl/ty100_pavilion_3d.js'));
});

check('campus IDs survive display name changes and legacy lab exports', async () => {
  const { resolveCampusLandmark } = await import('../src/core/city_webgl/ege_campus_scene.js');
  const file = readFileSync(resolve(root, 'assets/models/ege9_lite.glb'));
  const { nodes } = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)));
  const ids = new Set();
  for (const node of nodes) {
    const id = node.extras?.campusId;
    const legacy = resolveCampusLandmark(node.name);
    if (legacy) assert.equal(id, legacy.cityId ?? legacy.preset, node.name);
    if (!id) continue;
    const result = resolveCampusLandmark('renamed', id);
    assert.equal(result?.cityId ?? result?.preset, id);
    ids.add(id);
  }
  assert.deepEqual(ids, new Set(['grade9','grade10','grade11','grade12','ty100','tua','museum','sandbox','meydan']));
  assert.equal(resolveCampusLandmark('Serbest Lab_sign2').cityId, 'sandbox');
  assert.equal(resolveCampusLandmark('Deneyap Atölyesi_stone').cityId, 'sandbox');
  assert.equal(resolveCampusLandmark('Su_sea'), null);
});

check('pure-JS meshopt decoder is CSP-safe, auto-loads via meshoptPath, and decodes ege9_lite.glb', async () => {
  const decPath = resolve(root, 'vendor/decoders/meshopt/meshopt_decoder.js');
  assert.ok(existsSync(decPath), 'vendor/decoders/meshopt/meshopt_decoder.js missing');
  const decSrc = readFileSync(decPath, 'utf8');
  assert.ok(Buffer.byteLength(decSrc, 'utf8') < 30 * 1024, 'meshopt_decoder.js unexpectedly large');
  assert.doesNotMatch(decSrc, /WebAssembly/, 'meshopt_decoder.js must stay pure-JS (no WebAssembly under strict CSP)');
  assert.doesNotMatch(decSrc, /\beval\s*\(/, 'meshopt_decoder.js must not call eval()');
  assert.doesNotMatch(decSrc, /\bFunction\s*\(/, 'meshopt_decoder.js must not call Function()');

  const glbRaw = readFileSync(resolve(root, 'assets/models/ege9_lite.glb'));
  const info = inspectGLBExtensions(glbRaw);
  assert.equal(info.version, 2);
  assert.ok(info.extensionsUsed.includes('EXT_meshopt_compression'));
  assert.ok(info.extensionsRequired.includes('EXT_meshopt_compression'));
  assert.ok(info.meshCount >= 144);
  assert.ok(info.materialCount >= 20);
  assert.equal(info.imageCount, 13);

  // Extract first compressed POSITION accessor & bufferView from ege9_lite.glb for real round-trip via loadCityGLB
  const jsonLen = glbRaw.readUInt32LE(12);
  const gltf = JSON.parse(glbRaw.subarray(20, 20 + jsonLen).toString('utf8').replace(/\0+$/, ''));
  assert.equal(gltf.meshes.filter(m => m.name.startsWith('Kiyi kayalari ')).length, 4);
  assert.ok(gltf.meshes.some(m => m.name.startsWith('Kiyidaki fistık')));
  const activeCampusNames = gltf.scenes[gltf.scene].nodes.map(i => gltf.nodes[i].name);
  assert.ok(activeCampusNames.includes('Meydan Hilal'));
  assert.ok(activeCampusNames.includes('Meydan Yıldız'));
  assert.ok(activeCampusNames.includes('Yaya kopruleri_stone'));
  assert.ok(!activeCampusNames.includes('Meydan_plain'));
  const binStart = 28 + jsonLen;
  const posAcc = gltf.accessors[gltf.meshes[0].primitives[0].attributes.POSITION];
  const posBv = gltf.bufferViews[posAcc.bufferView];
  const ext = posBv.extensions?.EXT_meshopt_compression;
  assert.ok(ext, 'Expected EXT_meshopt_compression on ege9_lite.glb POSITION bufferView');
  const encSlice = new Uint8Array(glbRaw.buffer, glbRaw.byteOffset + binStart + (ext.byteOffset || 0), ext.byteLength);
  const singleBuf = buildSyntheticGLB(
    {
      asset: { version: '2.0' },
      extensionsUsed: ['EXT_meshopt_compression'],
      extensionsRequired: ['EXT_meshopt_compression'],
      buffers: [{ byteLength: encSlice.byteLength }],
      bufferViews: [{
        buffer: 0,
        byteLength: posBv.byteLength,
        extensions: { EXT_meshopt_compression: { ...ext, buffer: 0, byteOffset: 0 } }
      }],
      accessors: [{ bufferView: 0, componentType: posAcc.componentType, count: posAcc.count, type: posAcc.type }],
      meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
      nodes: [{ mesh: 0, extras: { campusId: 'sandbox' } }],
      scenes: [{ nodes: [0] }],
      scene: 0
    },
    encSlice
  );

  const T = createMinimalInstancingTHREE();
  const prevFetch = globalThis.fetch;
  const prevDoc = globalThis.document;
  const prevDecoder = globalThis.MeshoptDecoder;
  const appended = [];
  try {
    delete globalThis.MeshoptDecoder;
    clearCityGLBCache({ disposeDecoders: true });
    setGLBDecoderPaths({ meshoptPath: 'vendor/decoders/meshopt/' });
    globalThis.document = {
      head: {
        appendChild(el) {
          appended.push(el);
          const sb = { Uint8Array, Uint16Array, Uint32Array, Int8Array, Int16Array, Int32Array, Float32Array, DataView, ArrayBuffer, Math, Error, Promise };
          sb.globalThis = sb;
          vm.runInNewContext(decSrc, sb);
          globalThis.MeshoptDecoder = sb.MeshoptDecoder;
          queueMicrotask(() => el.listeners.load?.forEach((fn) => fn()));
          return el;
        }
      },
      createElement() {
        return { src: '', async: false, dataset: {}, listeners: {}, addEventListener(t, fn) { (this.listeners[t] ||= []).push(fn); }, remove() {} };
      }
    };
    globalThis.fetch = async () => ({ ok: true, status: 200, arrayBuffer: async () => singleBuf });
    const model = await loadCityGLB(T, 'assets/models/ege9_lite.glb');
    assert.equal(model.children[0].userData.campusId, 'sandbox');
    assert.equal(appended.length, 1);
    assert.equal(appended[0].src, 'vendor/decoders/meshopt/meshopt_decoder.js');
    const posAttr = model.children[0].children[0].geometry.attributes.position;
    assert.equal(posAttr.count, posAcc.count);
    assert.ok(Number.isFinite(posAttr.array[0]));
  } finally {
    globalThis.fetch = prevFetch;
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
    if (prevDecoder === undefined) delete globalThis.MeshoptDecoder;
    else globalThis.MeshoptDecoder = prevDecoder;
    clearCityGLBCache({ disposeDecoders: true });
    setGLBDecoderPaths({ dracoPath: '', meshoptPath: '', ktx2Path: '' });
  }
});

check('ty100_pavilion_3d physics calculators return finite domain-accurate results', async () => {
  const mod = await import('../src/core/city_webgl/ty100_pavilion_3d.js');
  assert.equal(mod.TY100_PROJECTS.length, 17);
  for (const id of ['imece', 'yenisakarya', 'yusufeli', 'mikromobilite', 'sifiratik', 'surdtarim']) {
    assert.ok(mod.TY100_PROJECTS.some((project) => project.id === id));
    const model = readFileSync(resolve(root, `assets/ty100/models/${id}.glb`));
    assert.equal(model.subarray(0, 4).toString(), 'glTF');
    for (const voice of ['emel', 'ahmet']) {
      assert.ok(existsSync(resolve(root, `assets/audio/ty100/${voice}/${id}.mp3`)));
    }
  }
  const toggLow = mod.computeToggMetrics(60, 20, 'std');
  const toggHigh = mod.computeToggMetrics(120, 30, 'long');
  assert.ok(toggHigh.ekKJ > toggLow.ekKJ * 3.5 && toggHigh.recoveredKJ > 0 && toggHigh.estRangeKm > 0);
  const kaanSub = mod.computeKaanMetrics(0.8, 10);
  const kaanSup = mod.computeKaanMetrics(1.6, 10);
  assert.equal(kaanSub.machAngleDeg, null);
  assert.ok(kaanSup.machAngleDeg > 35 && kaanSup.machAngleDeg < 42);
  assert.ok(kaanSup.speedKmh > kaanSub.speedKmh * 1.9);
  const kizLow = mod.computeKizilelmaMetrics(4, 150);
  const kizStall = mod.computeKizilelmaMetrics(17, 150);
  assert.ok(kizLow.liftKN > 0 && kizLow.stallRisk === false && kizStall.stallRisk === true);
  const anaFresh = mod.computeAnadoluMetrics(2000, 'fresh');
  const anaMed = mod.computeAnadoluMetrics(2000, 'med');
  assert.ok(anaFresh.dispVolM3 > anaMed.dispVolM3 && anaFresh.draftDeltaCm > anaMed.draftDeltaCm);
  const akk2 = mod.computeAkkuyuMetrics(2, 100);
  const akk4 = mod.computeAkkuyuMetrics(4, 100);
  assert.equal(akk4.powerMWe, 4800);
  assert.ok(akk4.thermalMWt > akk4.powerMWe * 2.5 && Math.abs(akk4.annualTWh - akk2.annualTWh * 2) < 1e-6);
  const canLow = mod.computeCanakkaleMetrics(200, 10);
  const canHigh = mod.computeCanakkaleMetrics(400, 40);
  assert.ok(Math.abs(canHigh.horizMN - canLow.horizMN * 2) < 1e-6 && canHigh.perCableMN * 2 === canHigh.totalTensionMN);
  assert.ok(canHigh.windFactor > canLow.windFactor);
  const satLeo = mod.computeTurksatMetrics(680, 0);
  const satGeo = mod.computeTurksatMetrics(35786, 10);
  assert.ok(satLeo.velKms > satGeo.velKms && satGeo.isGeo === true && satGeo.periodHours > 23 && satGeo.periodHours < 25);
  const karDirect = mod.computeKarapinarMetrics(1000, 0, 21);
  const karAngled = mod.computeKarapinarMetrics(1000, 45, 21);
  assert.ok(karDirect.powerMW > karAngled.powerMW && karDirect.dailyMWh > 0);
  const hurSub = mod.computeHurjetMetrics(0.85, 9);
  const hurSup = mod.computeHurjetMetrics(1.4, 9);
  assert.ok(hurSub.machAngleDeg === null && hurSup.machAngleDeg > 40 && hurSup.trueSpeedKmh > hurSub.trueSpeedKmh);
  const gokIdle = mod.computeGokbeyMetrics(80, 6);
  const gokFull = mod.computeGokbeyMetrics(105, 10);
  assert.ok(gokFull.liftKn > gokIdle.liftKn && gokFull.tailForceKn > gokIdle.tailForceKn);
  const tcgSlow = mod.computeTcgIstanbulMetrics(12, 2);
  const tcgFast = mod.computeTcgIstanbulMetrics(24, 2);
  assert.ok(Math.abs(tcgFast.powerMw - tcgSlow.powerMw * 8) < 1e-6 && tcgFast.dopplerHz > tcgSlow.dopplerHz);
});

check('license-free CC0/NASA PBR GLB library assets parse cleanly with PBR maps and valid credits.json', async () => {
  const creditsPath = resolve(root, 'assets/models/cc0/credits.json');
  assert.ok(existsSync(creditsPath), 'Expected assets/models/cc0/credits.json');
  const credits = JSON.parse(readFileSync(creditsPath, 'utf8'));
  assert.ok(Array.isArray(credits.models) && credits.models.length >= 14, 'Expected at least 14 CC0/NASA models');
  const allowedRequired = new Set(['EXT_meshopt_compression', 'EXT_texture_webp', 'KHR_mesh_quantization']);
  for (const entry of credits.models) {
    const filePath = resolve(root, entry.file);
    assert.ok(existsSync(filePath), `Missing CC0 GLB: ${entry.file}`);
    const bytes = readFileSync(filePath);
    const meta = inspectGLBExtensions(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    const unsupported = meta.extensionsRequired.filter((ext) => !allowedRequired.has(ext));
    assert.deepEqual(unsupported, [], `${entry.file} requires unsupported external decoders: ${unsupported.join(', ')}`);
    const jlen = bytes.readUInt32LE(12);
    const gltf = JSON.parse(bytes.subarray(20, 20 + jlen).toString('utf8'));
    assert.ok(Array.isArray(gltf.meshes) && gltf.meshes.length >= 1, `${entry.file} must contain at least 1 mesh`);
  }
});

check('TY100 has complete Emel/Ahmet MP3 coverage, clean licenses, and 3D interiors handle context loss & disposal', async () => {
  const expectedAudio = [
    'overview', 'togg', 'kaan', 'kizilelma', 'anadolu', 'akkuyu', 'canakkale',
    'turksat6a', 'karapinar', 'hurjet', 'gokbey', 'tcgistanbul',
    'imece', 'yenisakarya', 'yusufeli', 'mikromobilite', 'sifiratik', 'surdtarim'
  ];
  for (const voice of ['emel', 'ahmet']) {
    for (const id of expectedAudio) {
      assert.ok(existsSync(resolve(root, `assets/audio/ty100/${voice}/${id}.mp3`)), `Missing TY100 audio ${voice}/${id}.mp3`);
    }
  }
  const tyLic = readFileSync(resolve(root, 'assets/ty100/licenses.json'), 'utf8');
  assert.doesNotMatch(tyLic, /lisans belirtilmemiş/i, 'TY100 licenses.json must not contain unspecified licenses');
  const citySrc = readFileSync(resolve(root, 'src/core/home_city_webgl.js'), 'utf8');
  assert.match(citySrc, /museumInteriorCtrl\.dispose\?\.\(\)/, 'Inactive 3D interiors must be disposed on switch');
  for (const f of ['src/core/city_webgl/tua_mission_center_3d.js', 'src/core/city_webgl/sandbox_lab_3d.js']) {
    const src = readFileSync(resolve(root, f), 'utf8');
    assert.match(src, /webglcontextlost/, `${f} must handle webglcontextlost`);
    assert.match(src, /forceContextLoss/, `${f} must call forceContextLoss on dispose`);
  }
});

check('Campus navigation, measured stops and weather', async () => { await import('./city_navigation.mjs'); });
check('City vehicle dynamics, camera and collisions', async () => { await import('./city_motion.mjs'); });
check('City traffic, walkers and render capacity', async () => { await import('./street_sim.mjs'); });
check('Kordon models, power grid and classroom sessions', async () => {
  await import('./city_field.mjs');
  await import('./city_transfer.mjs');
  await import('./measurement_book.mjs');
  await import('./city_room_limits.mjs');
  await import('./city_exhibits.mjs');
});

check('game-craft city modules (camera rig, living world, spatial audio, quests) work cleanly and stay offline-cached', async () => {
  const { CAMERA_MODES, createCityCameraRig } = await import('../src/core/city_webgl/city_camera_rig.js');
  const { WORLD_COLLECTIBLES } = await import('../src/core/city_webgl/city_living_world.js');
  const { createCitySpatialAudio } = await import('../src/core/city_webgl/city_spatial_audio.js');
  const { CITY_FIELD_QUESTS, createCityQuestTracker, resolveExplorerRank } = await import('../src/core/city_webgl/city_game_quests.js');

  assert.equal(WORLD_COLLECTIBLES.length, 8);
  assert.equal(CITY_FIELD_QUESTS.length, 22);
  assert.equal(resolveExplorerRank(0), 'Kampüs Kaşifi');
  assert.equal(resolveExplorerRank(800), 'Ege Bilim Ustası');

  // Quest progression & card collection via versioned storage (no raw localStorage)
  const questsSrc = readFileSync(resolve(root, 'src/core/city_webgl/city_game_quests.js'), 'utf8');
  assert.doesNotMatch(questsSrc, /\blocalStorage\b/, 'city_game_quests.js must not call raw localStorage');
  clearVersionedStorageCache();
  const tracker = createCityQuestTracker({ storageKey: 'test_city_quests_unit_v1' });
  tracker.reset();
  assert.equal(tracker.getSnapshot().xp, 0);
  const doneWind = tracker.advanceQuest('wind_power', 1, { absolute: true });
  assert.equal(doneWind?.id, 'wind_power');
  assert.equal(tracker.getSnapshot().xp, 120);
  tracker.recordCardCollected(WORLD_COLLECTIBLES[0]);
  tracker.recordCardCollected(WORLD_COLLECTIBLES[1]);
  const third = tracker.recordCardCollected(WORLD_COLLECTIBLES[2]);
  assert.equal(third.completedQuest?.id, 'card_hunter');
  assert.equal(tracker.getSnapshot().collectedCards.length, 3);
  tracker.reset();

  // Headless spatial audio safety
  const audio = createCitySpatialAudio();
  audio.setEnabled(true);
  audio.setPlaying(true);
  audio.updateSpatial({ camPos: { x: 0, y: 20, z: 100 }, windEff: 1.5, weatherMode: 'rain', lightingMode: 'night' });
  audio.playHoverTick();
  audio.playCollectCard();
  audio.dispose();

  // Camera rig arc transition & walk/train/boat/drone mode switching
  class V3 {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
    add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
    addVectors(a, b) { this.x = a.x + b.x; this.y = a.y + b.y; this.z = a.z + b.z; return this; }
    addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; }
    multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
    divideScalar(s) { this.x /= s; this.y /= s; this.z /= s; return this; }
    length() { return Math.hypot(this.x, this.y, this.z); }
    lengthSq() { return this.x * this.x + this.y * this.y + this.z * this.z; }
    normalize() { const l = this.length() || 1; return this.divideScalar(l); }
    distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
    lerp(v, a) { this.x += (v.x - this.x) * a; this.y += (v.y - this.y) * a; this.z += (v.z - this.z) * a; return this; }
    lerpVectors(a, b, t) { this.x = a.x + (b.x - a.x) * t; this.y = a.y + (b.y - a.y) * t; this.z = a.z + (b.z - a.z) * t; return this; }
    crossVectors(a, b) {
      this.x = a.y * b.z - a.z * b.y;
      this.y = a.z * b.x - a.x * b.z;
      this.z = a.x * b.y - a.y * b.x;
      return this;
    }
    applyQuaternion() { return this; }
  }
  class FakeEuler {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    setFromQuaternion() { return this; }
  }
  const fakeCam = {
    position: new V3(0, 100, 300),
    quaternion: { setFromEuler() {} },
    fov: 22,
    updateProjectionMatrix() {},
    getWorldDirection(t) { return t.set(0, 0, -1); },
    lookAt() {}
  };
  const fakeControls = { enabled: true, target: new V3(0, 0, 0), update() {} };
  let nearReported = null;
  const rig = createCityCameraRig(
    { Vector3: V3, Euler: FakeEuler },
    {
      camera: fakeCam,
      controls: fakeControls,
      destinations: [{ id: 'grade9', name: '9. Sınıf Kampüsü', pos: [-82, 0, -91], walkSpawn: [-82, 3.2, -62], walkYaw: 0.1 }],
      onNearbyChange: (d) => { nearReported = d; }
    }
  );
  rig.flyTo([20, 40, 60], [0, 5, 0], 28, 0.6);
  assert.equal(rig.isTransitioning(), true);
  for (let i = 0; i < 60; i++) rig.update(1 / 60, i / 60);
  assert.equal(rig.isTransitioning(), false);
  assert.ok(fakeCam.position.distanceTo(new V3(20, 40, 60)) < 1e-2);
  rig.setMode(CAMERA_MODES.WALK, { destinationId: 'grade9' });
  assert.equal(rig.getMode(), CAMERA_MODES.WALK);
  assert.equal(fakeControls.enabled, false);
  rig.update(1 / 60, 1);
  assert.equal(nearReported?.id, 'grade9');
  rig.moveTo(202, -140);
  assert.equal(rig.getPlayer().pos.x, 202);
  assert.equal(rig.toggleView(), true);
  rig.leap();
  rig.update(1 / 60, 1.1);
  assert.ok(rig.getPlayer().jump > 0);
  for (let i=0; i<90; i++) rig.update(1 / 60, 1.2+i/60);
  assert.equal(rig.getPlayer().jump, 0);
  assert.equal(rig.cycleVehicle(), 1);
  assert.equal(rig.getPlayer().visible, true);
  rig.setMode(CAMERA_MODES.TRAIN);
  assert.equal(rig.toggleTrainView(), 'pov');
  rig.setMode(CAMERA_MODES.ORBIT);
  assert.equal(fakeControls.enabled, true);
  rig.dispose();

  // Verify wiring in home_city_webgl.js, ege_campus_scene.js, and sw.js
  const citySrc = readFileSync(resolve(root, 'src/core/home_city_webgl.js'), 'utf8');
  const egeSrc = readFileSync(resolve(root, 'src/core/city_webgl/ege_campus_scene.js'), 'utf8');
  const swSrc = readFileSync(resolve(root, 'sw.js'), 'utf8');
  assert.ok(citySrc.includes('createCityPostComposer'));
  assert.ok(citySrc.includes('createCityCameraRig'));
  assert.ok(citySrc.includes('createCityLivingWorld'));
  assert.ok(citySrc.includes('createCitySpatialAudio'));
  assert.ok(citySrc.includes('createCityQuestTracker'));
  assert.ok(citySrc.includes('createCityPhysicsLayer'));
  assert.ok(egeSrc.includes('sampleFlagPos'));
  assert.ok(egeSrc.includes('hoverFresnel'));
  assert.ok(egeSrc.includes('focusShadowTarget'));
  for (const modFile of ['city_camera_rig.js', 'city_living_world.js', 'city_spatial_audio.js', 'city_game_quests.js', 'interior_game_enhancer.js', 'tua_space_exhibits.js', 'city_physics_layer.js']) {
    assert.ok(swSrc.includes(`./src/core/city_webgl/${modFile}`), `sw.js missing ${modFile}`);
  }

  // Verify shared interior game-craft enhancer & enriched TUA exhibits
  const { INTERIOR_COLLECTIBLES } = await import('../src/core/city_webgl/interior_game_enhancer.js');
  const { TUA_EXTRA_EXHIBITS } = await import('../src/core/city_webgl/tua_space_exhibits.js');
  assert.equal(INTERIOR_COLLECTIBLES.tua.length, 6);
  assert.equal(INTERIOR_COLLECTIBLES.museum.length, 6);
  assert.equal(INTERIOR_COLLECTIBLES.ty100.length, 6);
  assert.equal(INTERIOR_COLLECTIBLES.sandbox.length, 6);
  assert.deepEqual(Object.keys(TUA_EXTRA_EXHIBITS).sort(), ['eva', 'flight', 'orrery', 'rover', 'telescope']);
  for (const [key, exhibit] of Object.entries(TUA_EXTRA_EXHIBITS)) {
    assert.equal(exhibit.id, key);
    for (const vector of [exhibit.camPos, exhibit.camTarget]) {
      assert.equal(vector.length, 3);
      assert.ok(vector.every(Number.isFinite));
    }
    assert.notDeepEqual(exhibit.camPos, exhibit.camTarget);
  }
  const enhSrc = readFileSync(resolve(root, 'src/core/city_webgl/interior_game_enhancer.js'), 'utf8');
  assert.doesNotMatch(enhSrc, /\blocalStorage\b/, 'interior_game_enhancer.js must not call raw localStorage');
  for (const f of ['tua_mission_center_3d.js', 'museum_interior_3d.js', 'ty100_pavilion_3d.js', 'sandbox_lab_3d.js']) {
    const src = readFileSync(resolve(root, `src/core/city_webgl/${f}`), 'utf8');
    assert.ok(src.includes('createInteriorGameEnhancer'), `${f} must wire createInteriorGameEnhancer`);
  }

  // Verify 5th Faraday Induction workbench math & track-snapped photogates
  const { LAB_STATIONS, computeFaradayEmf } = await import('../src/core/city_webgl/sandbox_lab_3d.js');
  assert.equal(LAB_STATIONS.length, 5);
  assert.ok(LAB_STATIONS.some((s) => s.id === 'faraday' && s.key === '5'));
  const fmLow = computeFaradayEmf(100, 1.0, 0.5, Math.PI / 2);
  const fmHigh = computeFaradayEmf(200, 1.0, 0.5, Math.PI / 2);
  assert.ok(fmLow.emfPeakV > 0 && Math.abs(fmHigh.emfPeakV - fmLow.emfPeakV * 2) < 1e-6, 'Faraday EMF must scale linearly with N');
  assert.ok(egeSrc.includes('sampleTrack'), 'ege_campus_scene.js must expose sampleTrack for photogate alignment');
});

check('TUA Space Agency elliptical orbit, Tsiolkovsky, comms, drop and orrery physics hold', async () => {
  const tuaMod = await import('../src/core/city_webgl/tua_mission_center_3d.js');
  const { ORRERY_PLANETS } = await import('../src/core/city_webgl/tua_space_exhibits.js');

  const circ = tuaMod.computeEllipticalOrbitMetrics(680, 0);
  const ell = tuaMod.computeEllipticalOrbitMetrics(680, 0.35);
  assert.ok(Math.abs(circ.apogeeAltKm - circ.perigeeAltKm) < 1e-6, 'Circular orbit must have equal apogee and perigee');
  assert.ok(ell.apogeeAltKm > ell.perigeeAltKm, 'Elliptical orbit apogee must exceed perigee');
  assert.ok(ell.vPerigeeKmS > ell.vApogeeKmS, 'Kepler 2nd law: vPerigee must exceed vApogee');
  assert.ok(Number.isFinite(ell.energyMJkg) && ell.energyMJkg < 0 && Number.isFinite(ell.periodSec) && ell.periodSec > circ.periodSec);

  const tsLow = tuaMod.computeTsiolkovskyPropellant(3.5, 340);
  const tsHigh = tuaMod.computeTsiolkovskyPropellant(9.2, 340);
  assert.ok(tsHigh.massRatio > tsLow.massRatio);
  assert.ok(tsLow.propellantPct > 0 && tsLow.propellantPct < tsHigh.propellantPct && tsHigh.propellantPct < 100);

  const radioStorm = tuaMod.computeCommsLinkMetrics('turksat6a', 'radio', 'storm', 0);
  const opticalStorm = tuaMod.computeCommsLinkMetrics('turksat6a', 'optical', 'storm', 0);
  assert.ok(opticalStorm.weatherLossDb > radioStorm.weatherLossDb * 10, 'Optical laser rain attenuation must far exceed S-band radio');
  const dopplerRed = tuaMod.computeCommsLinkMetrics('moon', 'microwave', 'clear', 20);
  const dopplerBlue = tuaMod.computeCommsLinkMetrics('moon', 'microwave', 'clear', -20);
  assert.ok(dopplerRed.shiftedLambdaNm > 656.3 && dopplerBlue.shiftedLambdaNm < 656.3, 'Doppler shift must move H-alpha wavelength in correct direction');

  const moonDrop = tuaMod.computeDropMetrics('moon', 20, 50);
  const issDrop = tuaMod.computeDropMetrics('iss', 20, 50);
  assert.ok(moonDrop.timeBodySec > moonDrop.timeEarthSec, 'Moon free-fall must take longer than Earth');
  assert.equal(issDrop.timeBodySec, null, 'ISS micro-g free-fall time must be null');
  assert.ok(Math.abs(moonDrop.impactEnergyBodyJ - (50 * 1.62 * 20)) < 1e-6, 'Impact energy must equal m*g*h');

  assert.equal(ORRERY_PLANETS.length, 6);
  for (const p of ORRERY_PLANETS) {
    const ratio = (p.periodYr * p.periodYr) / (p.au * p.au * p.au);
    assert.ok(Math.abs(ratio - 1.0) < 0.02, `Kepler 3rd law violated for ${p.kind}: T²/a³=${ratio}`);
  }
});

check('TY100 interactive kit, challenges, charts and ReferenceError fix hold', async () => {
  const kitPath = resolve(root, 'src/core/city_webgl/ty100_interactive_kit.js');
  const kitSrc = readFileSync(kitPath, 'utf8');
  assert.doesNotMatch(kitSrc, /\blocalStorage\b/, 'ty100_interactive_kit.js must not call raw localStorage');
  const tySrc = readFileSync(resolve(root, 'src/core/city_webgl/ty100_pavilion_3d.js'), 'utf8');
  assert.doesNotMatch(tySrc, /\bprojectAnchors\b/, 'ty100_pavilion_3d.js must not reference undefined projectAnchors');
  assert.doesNotMatch(tySrc, /\bTY100_BY_ID\b/, 'ty100_pavilion_3d.js must not reference undefined TY100_BY_ID');

  const kit = await import('../src/core/city_webgl/ty100_interactive_kit.js');
  const tyMod = await import('../src/core/city_webgl/ty100_pavilion_3d.js');
  assert.equal(kit.TY100_CATEGORIES.length, 7);
  assert.equal(kit.TY100_CHALLENGES.length, 8);
  assert.deepEqual(Object.keys(kit.TY100_COMPARISONS).sort(), ['enerji', 'havacilik', 'mobilite']);

  const testState = {
    toggSpeed: 130, toggRegen: 34, toggPack: 'long',
    kaanMach: 1.6, kaanAlt: 10,
    kizilAoa: 10, kizilSpeed: 210,
    anadoluLoad: 3200, anadoluWater: 'fresh',
    akkuyuUnits: 4, akkuyuLoad: 95,
    canakkaleLoad: 260, canakkaleWind: 16,
    turksatAlt: 35786, turksatTilt: 10,
    karapinarIrr: 1050, karapinarTilt: 4, karapinarEff: 21,
    hurjetMach: 1.2, hurjetAlt: 9,
    gokbeyRpm: 100, gokbeyPitch: 8,
    tcgSpeed: 20, tcgSea: 3,
    yenisakarya: 120, imece: 16, yusufeli: 280, mikromobilite: 15, sifiratik: 1000, surdtarim: 4.5
  };
  const met = kit.evaluateTy100Challenges(testState, tyMod);
  assert.equal(met.length, 8, `Expected all 8 TY100 challenges met, got ${met.join(',')}`);

  for (const proj of tyMod.TY100_PROJECTS) {
    const svg = kit.buildProjectChartSvg(proj.id, testState, tyMod);
    assert.ok(svg.startsWith('<svg') && svg.includes('</svg>'), `Missing SVG chart for ${proj.id}`);
  }
  const cmp = kit.buildComparisonHtml('enerji', testState, tyMod);
  assert.ok(cmp.includes('Akkuyu') && cmp.includes('Karapınar') && cmp.includes('Yusufeli'));
});

check('3B Ana Sayfa controls, pins, telemetry pill, portal strip and thematic tours', () => {
  const citySrc = readFileSync(resolve(root, 'src/core/home_city_webgl.js'), 'utf8');
  const egeSrc = readFileSync(resolve(root, 'src/core/city_webgl/ege_campus_scene.js'), 'utf8');
  assert.doesNotMatch(citySrc, /\blocalStorage\b/, 'home_city_webgl.js must not call raw localStorage');
  assert.ok(citySrc.includes('fizik_city_welcome_v1'));
  assert.ok(citySrc.includes('id="btnCitySound"'));
  assert.ok(citySrc.includes('id="btnCityPhotoMode"'));
  assert.ok(citySrc.includes('data-weather-mode="wind"'));
  assert.ok(citySrc.includes('id="citySunHourSlider"'));
  assert.ok(citySrc.includes('id="cityPortalStrip"'));
  assert.ok(citySrc.includes('id="cityStatusPill"'));
  assert.ok(citySrc.includes('id="cityWelcomeStrip"'));
  assert.ok(citySrc.includes('TOUR_ROUTES'));
  assert.ok(!citySrc.includes('if (c.kind) continue;'), 'Special 3D interior pins must be enabled');
  assert.ok(citySrc.includes('getSims?.()?.length || 193'));
  assert.ok(citySrc.includes('id="btnCityTimeDial"'));
  assert.ok(citySrc.includes('id="cityTimePopover"'));
  assert.ok(citySrc.includes('id="cityTimeDialSvg"'));
  assert.ok(citySrc.includes('id="cityDockLens"'));
  assert.ok(citySrc.includes('lg-surface'));
  assert.ok(citySrc.includes('applyTimeOfDay'));
  assert.ok(citySrc.includes('fizik_city_cinema_intro_v1'));
  assert.ok(citySrc.includes('id="cityCinemaIntro"'));
  assert.ok(citySrc.includes('id="cityBoardRail"'));
  assert.ok(citySrc.includes('id="cityBoardRadial"'));
  assert.ok(citySrc.includes('id="btnCityDialContext"'));
  assert.ok(citySrc.includes('setSmartboardMode'));
  assert.ok(egeSrc.includes('17 millî teknoloji projesini incele'));
  assert.ok(egeSrc.includes('nightlight'));
  assert.ok(!egeSrc.includes('11 millî teknoloji projesini incele'));
});

for (const { name, fn } of pendingChecks) {
  try {
    await fn();
    passed += 1;
  } catch (err) {
    err.message = `[${name}] ${err.message}`;
    throw err;
  }
}
console.log(`verify_city_webgl: ${passed}/${passed} checks passed.`);
