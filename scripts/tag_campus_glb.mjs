// Run after exporting the campus. Preserve the compressed BIN chunk byte for byte.
import { readFileSync, writeFileSync } from 'node:fs';
import { EGE_LANDMARKS, resolveCampusLandmark } from '../src/core/city_webgl/ege_campus_scene.js';

const file = new URL('../assets/models/ege9_lite.glb', import.meta.url);
const src = readFileSync(file);
if (src.toString('ascii', 0, 4) !== 'glTF' || src.readUInt32LE(4) !== 2 ||
    src.toString('ascii', 16, 20) !== 'JSON' || src.readUInt32LE(8) !== src.length) throw Error('Invalid GLB');
const end = 20 + src.readUInt32LE(12);
const doc = JSON.parse(src.toString('utf8', 20, end));
const ids = new Set();
for (const node of doc.nodes) {
  const target = resolveCampusLandmark(node.name, node.extras?.campusId);
  if (!target) continue;
  const campusId = target.cityId ?? target.preset;
  ids.add(campusId);
  node.extras = { ...node.extras, campusId };
}
for (const target of EGE_LANDMARKS) {
  if (!ids.has(target.cityId ?? target.preset)) throw Error('Missing campus destination: ' + target.title);
}
const json = Buffer.from(JSON.stringify(doc));
const length = Math.ceil(json.length / 4) * 4;
const output = Buffer.concat([src.subarray(0,20), json, Buffer.alloc(length-json.length,32), src.subarray(end)]);
output.writeUInt32LE(length,12);
output.writeUInt32LE(output.length,8);
if (!src.equals(output)) writeFileSync(file,output);
console.log('Campus destinations:', [...ids].join(', '));
