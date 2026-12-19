import assert from 'node:assert/strict';
import { createMotion, cityWalls, sweep, PROFILES } from '../src/core/city_webgl/city_motion.js';

const drive = { forward: 1, right: 0, brake: false, vehicle: 3, mu: 0.7, gravity: 9.81, yaw: 0 };
function simulate(m, seconds, input = {}, fps = 60) {
  for (let i = 0; i < Math.round(fps * seconds); i++) m.frame(1 / fps, { ...drive, ...input });
  return m.body;
}
const frames = [30, 60, 144].map((fps) => {
  const m = createMotion([]);
  simulate(m, 2, {}, fps);
  simulate(m, 2, { right: 0.4 }, fps);
  assert.ok(m.body.x > 0);
  return m.view;
});
for (const v of frames)
  for (const k of ['speed', 'yaw', 'x', 'z']) assert.ok(Math.abs(v[k] - frames[0][k]) < 1e-8);
const wall = { left: -10, right: 10, top: -0.005, bottom: 0.005 };
const hit = sweep(0, 23, 0, -50, 0.38, [wall]);
assert.ok(Math.abs(hit.t - (23 - 0.385) / 50) < 1e-9);
assert.equal(hit.nz, 1);
const obstacle = sweep(0, 2, 0, -7, 0.5, [], [{ x: 0, z: 0, radius: 0.5 }]);
assert.equal(obstacle.t, 1 / 7);

const pedestrian = createMotion([wall]);
pedestrian.reset(0, 1, 0);
simulate(pedestrian, 1, { vehicle: 0, right: 1 });
assert.ok(pedestrian.body.z > 0.38 && pedestrian.body.x > 2.4);
pedestrian.leap();
simulate(pedestrian, 0.5, { vehicle: 0 });
assert.ok(pedestrian.body.jump > 1.1);
simulate(pedestrian, 0.5, { vehicle: 0 });
assert.equal(pedestrian.body.jump, 0);

const car = createMotion([wall]);
car.reset(0, 100, 0);
simulate(car, 10);
assert.ok(car.body.z >= 2.155 && car.body.z < 2.156);
assert.equal(car.body.speed, 0);
simulate(car, 2, { forward: -1 });
assert.ok(car.body.speed < 0 && car.body.z > 5);
const stationary = { ...car.body };
car.frame(0, drive);
assert.deepEqual(stationary, car.body);
car.reset(0, 0, 0);
assert.equal(car.view.speed, 0);
assert.equal(car.view.z, 0);

const wet = createMotion([]);
simulate(wet, 2, { right: 1, mu: 0.42 });
assert.ok(wet.body.yaw < 0);
function stop(mu) {
  const m = createMotion([]);
  simulate(m, 3);
  const z = m.body.z;
  simulate(m, 6, { forward: 0, brake: true, mu });
  assert.equal(m.body.speed, 0);
  return z - m.body.z;
}
assert.ok(stop(0.42) > stop(0.7) * 1.45);
const dynamic = createMotion([]);
dynamic.obstacles([{ x: 0, z: -15, radius: 0.38 }]);
simulate(dynamic, 5);
assert.ok(dynamic.body.z >= -15 + 0.38 + PROFILES[3].offset + PROFILES[3].radius);
const bounds = createMotion(cityWalls([]));
bounds.reset(202, -140, 0);
simulate(bounds, 3);
assert.ok(bounds.body.z >= -146 + 2.15);
bounds.reset(221, 95, 0);
simulate(bounds, 4);
assert.ok(bounds.body.z < 63);
console.log(
  'City motion passed at 30/60/144 Hz, including braking, steering, CCD, walking, jumping and dynamic contacts.'
);

import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createCityCameraRig } from '../src/core/city_webgl/city_camera_rig.js';
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(new URL('../vendor/three-lab-bundle.js', import.meta.url), 'utf8'), sandbox);
const T = sandbox.window.THREE;
const camera = new T.PerspectiveCamera();
const rig = createCityCameraRig(T, {
  camera,
  controls: { enabled: true, target: new T.Vector3(), update() {} }
});
rig.moveTo(202, -165);
rig.toggleView();
for (let n = 0; n < 120; n++) rig.update(1 / 60, n / 60);
assert.ok(camera.position.z < -162.3 && camera.position.z > -165);
rig.moveTo(221, 95);
rig.cycleVehicle();
rig.cycleVehicle();
rig.cycleVehicle();
rig.setJoystick(0, -1);
for (let n = 0; n < 90; n++) rig.update(1 / 60, n / 60, 0);
assert.equal(rig.getPlayer().speed, 0);
for (let n = 0; n < 90; n++) rig.update(1 / 60, n / 60);
assert.ok(rig.getPlayer().speed > 5);
rig.setBrake(true);
for (let n = 0; n < 90; n++) rig.update(1 / 60, n / 60);
assert.equal(rig.getPlayer().speed, 0);
rig.dispose();
console.log('Camera spring arm, paused time, controls and braking passed against bundled Three.js.');
