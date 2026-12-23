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
// Stand three metres outside the expanded 24 m exhibit footprint.
rig.moveTo(202, -169);
rig.toggleView();
for (let n = 0; n < 120; n++) rig.update(1 / 60, n / 60);
assert.ok(camera.position.z < -166.3 && camera.position.z > -169);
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

import { playerCar } from '../src/core/city_webgl/player_car.js';
const chassis = createMotion([]);
chassis.reset(221, 40, 0);
simulate(chassis, 1);
assert.ok(chassis.view.suspension.pitch > 0.025, 'front extends under throttle');
simulate(chassis, 1.2);
assert.ok(chassis.view.suspension.heave > 0.08, 'rises over the crossing');
simulate(chassis, 0.4, { brake: true });
assert.ok(chassis.view.suspension.pitch < -0.03, 'braking compresses front springs');
simulate(chassis, 3, { brake: true });
assert.ok(Math.abs(chassis.view.suspension.pitch) < 1e-5, 'springs settle');
for (const frame of frames) {
  assert.ok(frame.suspension.roll > 0);
  assert.deepEqual(frame.suspension, frames[0].suspension);
}

function crash(speed, reverse = false, obstacleSpeed = null) {
  const m = createMotion(obstacleSpeed === null ? [wall] : []);
  if (obstacleSpeed !== null) m.obstacles([{ x: 0, z: -0.995, radius: 1, vz: obstacleSpeed }]);
  m.reset(0, reverse ? -2.24 : 2.24, 0);
  m.body.speed = reverse ? -speed : speed;
  simulate(m, 0.5, { forward: 0 });
  return m;
}
const slow = crash(1),
  medium = crash(6),
  fast = crash(15);
assert.equal(slow.view.damageRevision, 0);
assert.ok(medium.view.damage[0].depth > 0);
assert.ok(medium.view.damage[0].depth < fast.view.damage[0].depth);
assert.ok(fast.view.damage[0].depth <= 0.52);
assert.equal(fast.view.damage[1].depth, 0);
assert.ok(crash(4, true).view.damage[1].depth > 0);
assert.equal(crash(6, false, -5).view.damageRevision, 0, 'matching speed protects panels');
fast.reset(0, 10, 0);
assert.ok(fast.view.damage[0].depth > 0.4, 'teleport preserves panel compression');
const carScene = new T.Scene();
const renderCar = playerCar(T, carScene);
const player = { pos: { x: 221, z: 20 }, visible: true, vehicle: 3, color: 0x1188ff };
renderCar({ ...player, ...slow.view });
const model = carScene.children[0];
const shell = model.children[0].geometry.attributes.position;
const old = shell.array.slice();
renderCar({ ...player, ...fast.view });
assert.ok(shell.array.every(Number.isFinite));
assert.ok(
  shell.array.some((v, i) => i % 3 === 2 && v - old[i] > 0.37),
  'front shell crushed'
);
assert.ok(
  shell.array.every((v, i) => i % 3 !== 2 || old[i] < 0 || old[i] === v),
  'rear panel undamaged'
);
renderCar({ ...player, visible: false });
assert.equal(model.visible, false);
console.log('Suspension travel, braking dive, damping, crush zones and deformed shell passed.');

fast.body.speed = -1;
assert.equal(fast.repair(), false);
assert.ok(fast.view.damage[0].depth > 0.4);
fast.body.speed = 0;
assert.equal(fast.repair(), true);
renderCar({ ...player, ...fast.view });
assert.ok(
  shell.array.every((v, i) => v === old[i]),
  'repair restores original mesh vertices'
);

// Approaching a sharp corner must touch the circular arc, not an inflated square.
const corner = { left: 0, right: 4, top: 0, bottom: 4 };
const diagonal = sweep(-2, -2, 2, 2, 1, [corner]);
assert.ok(Math.abs(diagonal.t - (1 - Math.SQRT1_2 / 2)) < 1e-9);
assert.ok(Math.abs(diagonal.nx + Math.SQRT1_2) < 1e-9);
assert.equal(sweep(-1, -0.92, 0.5, 0, 1, [corner]).t, 1);
// A moving traffic collider crossing a stationary car must not pass through it.
const moving = { x: -3, z: 0, radius: 1, vx: 60 };
assert.equal(sweep(0, 0, 0, 0, 1, [], [moving], 0.1).t, 1 / 6);
assert.equal(sweep(0, 0, 6, 0, 1, [], [moving], 0.1).t, 1);
function glancing(angle, fps) {
  const car = createMotion([wall]);
  car.reset(0, 2.2, angle);
  car.body.speed = 16;
  for (let frame = 0; frame < fps; frame++) {
    car.frame(1 / fps, { ...drive, forward: 0 });
    const v = car.body;
    assert.ok(v.z >= 1.005 + 1.15 * Math.abs(Math.cos(v.yaw)) - 1e-6);
    assert.ok(v.speed ** 2 + v.sideways ** 2 + 1.875 * v.spin ** 2 <= 16 ** 2);
  }
  return car.body;
}
const left = glancing(0.5, 30),
  right = glancing(-0.5, 30);
assert.ok(left.x < -1 && left.yaw > 0.6 && right.x > 1 && right.yaw < -0.6);
assert.ok(Math.abs(left.spin) < 0.2);
for (const fps of [60, 144]) assert.deepEqual(glancing(0.5, fps), left);
const direct = glancing(0, 60);
assert.equal(direct.spin, 0);
assert.ok(direct.speed < 0 && direct.speed > -2);
assert.equal(direct.damageRevision, 1);
const { mass, from, to, deltaP, deltaK } = direct.contact;
assert.equal(mass, 1200);
assert.ok(Math.abs(deltaP - mass * (from + to)) < 1e-6);
assert.equal(deltaK, (mass * (to ** 2 - from ** 2)) / 2);
assert.ok(deltaK < 0);

import { createStopMeter } from '../src/core/city_webgl/road_lab.js';
const meter = createStopMeter(),
  settings = { friction: 0.5, gravity: 10 };
const measure = (time, speed, z, braking) =>
  meter({ vehicle: 3, active: true, pos: { x: 0, z }, speed, braking }, settings, time);
measure(0, 4, 0, false);
assert.equal(meter.live, null);
measure(0.4, 2, 1.2, true);
assert.equal(meter.live.acceleration, -5);
assert.ok(Math.abs(meter.live.difference) < 1e-10);
assert.equal(meter.live.theory, 1.6);
measure(0.4, 2, 1.2, true);
assert.equal(meter.live.acceleration, -5);
const stopped = measure(0.8, 0, 1.65, true);
assert.ok(Math.abs(stopped.difference - 0.05) < 1e-10);
assert.equal(meter.live, null);
console.log('Rounded corners, dynamic sweeps, damped angular deflection and live stop telemetry passed.');
