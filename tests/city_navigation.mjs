import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { campusMap } from '../src/core/city_webgl/campus_map.js';
import { cityWalls } from '../src/core/city_webgl/city_motion.js';
import { createStopMeter } from '../src/core/city_webgl/road_lab.js';
import { stations } from '../src/core/city_webgl/stations.js';
import { turbineKW, solarPower } from '../src/core/city_webgl/grid.js';
const ctx = { window: {}, console };
vm.runInNewContext(readFileSync(new URL('../vendor/three-lab-bundle.js', import.meta.url), 'utf8'), ctx);
const T = ctx.window.THREE,
  root = new T.Group();
const platform = new T.Mesh(new T.BoxGeometry(42, 3, 36));
platform.position.set(115, 1.5, 29);
root.add(platform);
const wall = new T.Mesh(new T.BoxGeometry(2, 6, 16));
wall.position.set(112, 4, 28);
root.add(wall);
root.updateMatrixWorld(true);
const grid = campusMap(T, root, cityWalls([]));
assert.equal(grid.tile(96, 28), 1);
assert.equal(grid.tile(111, 28), 2);
assert.equal(grid.tile(90, 28), 0);
const bounds = [];
grid.nearby(110, 28, bounds);
assert.ok(bounds.length > 0);
for (const s of stations) {
  const route = grid.path(96, 28, s.x, s.z + 14);
  assert.ok(route.length > 0, s.id);
  assert.ok(route.every(([x, z]) => grid.tile(x, z) === 1));
  assert.deepEqual(route.at(-1), [s.x, s.z + 14]);
  assert.deepEqual(grid.path(...route[1], s.x, s.z + 14), route.slice(1));
  assert.deepEqual(grid.path(264, 29, s.x, s.z + 14), []);
}
assert.equal(new Set(stations.map((s) => s.district)).size, 8);
for (const [x, z] of [
  [265, 12],
  [244, -39],
  [270, 137]
])
  assert.equal(grid.tile(x, z), 1);
for (const [x, z] of [
  [264, 29],
  [259, -76],
  [272, 96]
])
  assert.equal(grid.tile(x, z), 0);
const sample = createStopMeter(),
  environment = { gravity: 9.81, friction: 0.7 };
const state = (speed, z, braking, impact = 0) => ({
  pos: { x: 0, z },
  speed,
  braking,
  impact,
  active: true,
  vehicle: 3
});
sample(state(5, 0, false), environment, 0);
sample(state(3, 1, true), environment, 0.3);
const report = sample(state(0, 1.8, true), environment, 0.75);
assert.equal(report.distance, 1.8);
assert.equal(report.seconds, 0.75);
assert.ok(Math.abs(report.theory - 1.82) < 0.01);
sample(state(5, 4, false), environment, 2);
assert.ok(sample(state(0, 5, true, 4), environment, 2.1).cancelled);
assert.equal(turbineKW(2), 0);
assert.equal(turbineKW(22), 0);
assert.equal(turbineKW(12), 2400);
assert.equal(turbineKW(5, 1.225), 575);
assert.ok(solarPower(0, 'day', 'clear', 12) > solarPower(0, 'day', 'clear', 8));
console.log('Navigation to 16 stations, wall avoidance, braking records and weather models passed.');

// Preserve the shared GLB template across scene reopenings. Only the hillside
// and old grove geometry should change, including meshes in local coordinates.
const { openQuayChannel } = await import('../src/core/city_webgl/ege_campus_scene.js');
const island = new T.Group();
function feature(name, x, z, material) {
  const group = new T.Group();
  group.name = name;
  group.position.set(x, 0, z);
  const mesh = new T.Mesh(new T.BoxGeometry(3, 5, 3), new T.MeshStandardMaterial());
  mesh.material.name = material;
  mesh.position.y = 4;
  group.add(mesh);
  island.add(group);
  return mesh;
}
const bank = feature('Yamac_grass', 221, 30, 'grass');
const rock = feature('Yamac_rock', 156, 28, 'rock');
const grove = feature('Yamac_leaf', 232, -150, 'leaf');
const pines = feature('Kiyidaki cam govdeleri', 195, 12, 'plain');
const other = feature('Yamac_grass', 65, 10, 'grass');
const tower = feature('Enerji_Kule', 162, -216, 'plain');
const cached = bank.geometry;
openQuayChannel(T, island);
assert.notEqual(bank.geometry, cached);
assert.equal(cached.attributes.position.getY(0), 2.5);
for (const ground of [bank, rock]) assert.ok(new T.Box3().setFromObject(ground).max.y < 0);
for (const mesh of [grove, pines]) assert.equal(mesh.geometry.index.count, 0);
for (const mesh of [other, tower]) assert.equal(new T.Box3().setFromObject(mesh).max.y, 6.5);
console.log('Quay and access bridge clear, shared terrain and turbine preserved.');
