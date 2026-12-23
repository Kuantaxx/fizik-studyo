import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { stations } from '../src/core/city_webgl/stations.js';
import { createExhibits } from '../src/core/city_webgl/quay_exhibits.js';

const ctx = { window: {}, console };
vm.runInNewContext(readFileSync(new URL('../vendor/three-lab-bundle.js', import.meta.url), 'utf8'), ctx);
const T = ctx.window.THREE,
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(42, 1.5, 0.1, 1200);
const settings = { gravity: 9.81, temp: 20, density: 1.225, friction: 0.7 };
const wave = stations.find((s) => s.id === 'wave_resonance'),
  wind = stations.find((s) => s.id === 'wind_power');
function focus(s) {
  camera.position.set(s.x, 19, s.z + 34);
  camera.lookAt(s.x, 8, s.z);
}
const savedDocument = globalThis.document;
try {
  // Only the sign texture needs a browser canvas during geometry construction.
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillText() {}, fillRect() {} }) }) };
  const exhibits = createExhibits(T, scene);
  focus(wave);
  exhibits.start(stations[0], 8, 12.52, 0);
  const far = (station) => scene.getObjectByName('Uzak görünüm · ' + station.name);
  for (let frame = 1; frame <= 8; frame++) {
    exhibits.update(camera, frame, settings, false);
    assert.equal(stations.filter(far).length, 2 * frame);
    assert.ok(far(wave) && far(stations[0]), 'Nearest and active stations get priority');
    assert.ok(stations.every((s) => scene.getObjectByName(s.name).children.length >= 3));
  }
  const compactScene = new T.Scene();
  const compact = createExhibits(T, compactScene);
  compact.update(camera, 0, settings, true, true, true);
  assert.equal(stations.filter((s) => compactScene.getObjectByName('Uzak görünüm · ' + s.name)).length, 1);
  const sheet = scene.getObjectByName('Dalga yüzeyi').geometry;
  const { position, normal } = sheet.attributes;
  exhibits.start(wave, 1, 6, 10);
  exhibits.update(camera, 10, settings, false);
  // Six metres is exactly 32 horizontal intervals in the tank.
  assert.ok(Math.abs(position.getY(506) - position.getY(538)) < 1e-5);
  const v = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    assert.ok(Math.abs(v.fromBufferAttribute(normal, i).length() - 1) < 1e-5);
    assert.ok(sheet.boundingSphere.containsPoint(v.fromBufferAttribute(position, i)));
  }
  const version = position.version;
  exhibits.update(camera, 11, settings, true);
  assert.equal(position.version, version, 'No per-frame uploads in reduced mode');
  camera.lookAt(wave.x, 20, wave.z + 100);
  exhibits.update(camera, 11.2, settings, false);
  assert.equal(position.version, version, 'Offscreen waves must not update');
  focus(wind);
  const rotor = scene.getObjectByName('Rüzgâr parkı ana rotoru');
  for (const x of [2, 3, 15, 21, 22, 25]) {
    exhibits.start(wind, x, wind.solve(x, settings), 0);
    exhibits.update(camera, 0.5, settings, false);
    const initial = rotor.rotation.z;
    exhibits.update(camera, 1.5, settings, false);
    const speed = rotor.rotation.z - initial;
    if (x < 3 || x >= 22) assert.equal(speed, 0);
    else assert.ok(speed > 0 && speed <= (18 * Math.PI) / 30 + 1e-8);
  }
} finally {
  if (savedDocument === undefined) delete globalThis.document;
  else globalThis.document = savedDocument;
}
console.log('Quay staging, wave wavelength and normals, visibility and turbine cutoffs passed.');
