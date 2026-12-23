import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createTraffic, signalAt } from '../src/core/city_webgl/street_sim.js';
import { createStreet } from '../src/core/city_webgl/street.js';
assert.equal(signalAt(14).light, 'amber');
assert.equal(signalAt(20).walk, true);
assert.equal(signalAt(33).light, 'green');
const world = createTraffic(),
  states = new Set();
for (let i = 0; i < 60 * 100; i++) {
  world.step(1 / 60);
  for (const c of world.cars) {
    assert.ok(Number.isFinite(c.x + c.z) && c.speed >= 0 && c.speed <= 10);
    states.add(c.state);
    // Hidden return paths connect the tunnel exits offstage.
    if (c.hidden) continue;
    for (const p of world.people) assert.ok(Math.hypot(c.x - p.x, c.z - p.z) > 2.6);
    for (const d of world.cars) if (c !== d && !d.hidden) assert.ok(Math.hypot(c.x - d.x, c.z - d.z) > 4.4);
  }
  for (const p of world.people) {
    states.add(p.state);
    assert.ok(Number.isFinite(p.x + p.z + p.phase));
  }
}
for (const s of ['wait', 'walk', 'cross', 'light', 'queue', 'turn']) assert.ok(states.has(s), s);
assert.ok(world.people.every((p) => p.travel > 40));
const w = createTraffic(),
  c = w.cars[0],
  z = c.z + 18;
for (let i = 0; i < 300; i++) w.step(1 / 60, { pos: { x: c.x, z }, radius: 0.5 });
assert.equal(c.state, 'yield');
assert.ok(c.z <= z - 3 && c.speed < 0.01);
for (let i = 0; i < 100; i++) w.step(1 / 60);
assert.ok(c.speed > 2);
const a = createTraffic(),
  b = createTraffic();
for (let i = 0; i < 120; i++) a.step(1 / 30);
for (let i = 0; i < 480; i++) b.step(1 / 120);
assert.deepEqual(a.cars, b.cars);
assert.deepEqual(a.people, b.people);
const nearby = createTraffic(),
  walker = nearby.people[0];
nearby.step(0.1, { pos: { x: walker.x, z: walker.z + 2.5 } });
assert.equal(walker.state, 'greet');
const start = walker.x;
nearby.step(0.2, { pos: { x: start, z: walker.z + 6 }, vehicle: 3, speed: 10, yaw: 0 });
assert.equal(walker.state, 'avoid');
assert.ok(walker.x < start);
for (let i = 0; i < 80; i++) nearby.step(1 / 60);
assert.equal(walker.state, 'walk');
const cutIn = createTraffic(),
  driver = cutIn.cars[0];
const crossingZ = driver.z + 8;
for (let i = 0; i < 4; i++) cutIn.step(1 / 60, { pos: { x: driver.x + 4 - i * 0.05, z: crossingZ } });
assert.equal(driver.state, 'yield');
assert.ok(driver.braking && driver.hazards > 0);
const blocked = createTraffic(),
  first = blocked.people[0];
for (let i = 0; i < 240; i++) blocked.step(1 / 60, { pos: { x: 214.25, z: -154 }, vehicle: 3 });
assert.equal(first.direction, -1);
const ctx = { window: {}, console };
vm.runInNewContext(readFileSync(new URL('../vendor/three-lab-bundle.js', import.meta.url), 'utf8'), ctx);
const T = ctx.window.THREE;
const scene = new T.Scene(),
  street = createStreet(T, scene);
const peers = Array.from({ length: 40 }, (_, n) => ({ number: n + 1, pos: [215, 20] }));
for (let vehicle = 0; vehicle < 4; vehicle++) {
  const pos = { x: 220, z: 20, y: 4 };
  const rig = {
    getPlayer: () => ({
      pos,
      visible: true,
      active: true,
      vehicle,
      phase: 0,
      color: 0x332211,
      yaw: 0,
      jump: 0,
      distance: 3,
      speed: 1,
      steer: 0.13
    }),
    setDynamicObstacles: (list) => assert.equal(list.length, 54)
  };
  street.update(rig, 1, 1 / 60, 1, false, peers, { position: pos });
  for (const mesh of scene.children) {
    if (!mesh.isInstancedMesh) continue;
    assert.ok(mesh.count <= mesh.instanceMatrix.count);
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
  }
}
console.log(
  'Street motion, yielding, queue, pedestrian clearance, replay and 40-peer render batches passed.'
);

import { createMotion } from '../src/core/city_webgl/city_motion.js';
let contacts = [];
const crashRig = {
  getPlayer: () => ({ active: false, visible: false, pos: { x: 221, z: 0 } }),
  setDynamicObstacles: (list) => {
    contacts = list;
  }
};
street.update(crashRig, 0, 0, 1, false);
const rear = contacts.find((o) => o.car?.id === 0 && o.offset < 0);
const npc = rear.car;
const tester = createMotion([]);
tester.obstacles(contacts);
tester.reset(rear.x, rear.z - 2.006 - 1.15, Math.PI);
tester.body.speed = 20;
tester.frame(1 / 60, { vehicle: 3, forward: 0, right: 0, mu: 0.7, gravity: 9.81, yaw: Math.PI });
assert.ok(npc.damage[1].depth > 0.1 && npc.damage[0].depth === 0, 'NPC rear compression');
assert.ok(tester.view.damage[0].depth > 0.1, 'player front compression');
assert.ok(npc.hazards > 0 && npc.braking);
street.update(crashRig, 0, 1 / 60, 1, false);
assert.equal(npc.state, 'impact');
assert.equal(npc.speed, 0);
assert.ok(npc.suspension.pitch < 0, 'NPC nose dives');
for (let i = 0; i < 330; i++) street.update(crashRig, 0, 1 / 60, 1, false);
assert.ok(npc.speed > 0 && npc.hazards === 0);
assert.ok(npc.damage[1].depth > 0.1, 'NPC damage survives restart');
console.log('Stationary repair, two-car collision response and traffic recovery passed.');
const sideswipe = createTraffic(),
  hitCar = sideswipe.cars[0];
sideswipe.impact(hitCar, 1.15, 1, 0, 8);
sideswipe.step(0.1);
assert.ok(Math.abs(hitCar.deflection) > 0.03 && hitCar.hazards > 0);
for (let j = 0; j < 240; j++) sideswipe.step(1 / 60);
assert.ok(Math.abs(hitCar.deflection) < 1e-4);
