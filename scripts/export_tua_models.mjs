// Run with a temporary npm prefix containing three@0.160.1 and @napi-rs/canvas:
// node scripts/export_tua_models.mjs /path/to/npm-prefix /path/to/source-maps
// Source maps and original filenames are listed in assets/models/tua/credits.json.
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const tools = createRequire(resolve(process.argv[2] || '.', 'package.json'));
const T = tools('three');
const { createCanvas, loadImage } = tools('@napi-rs/canvas');
const { GLTFExporter } = await import(pathToFileURL(tools.resolve('three/addons/exporters/GLTFExporter.js')));
globalThis.document = { createElement() {
  const canvas = createCanvas(1, 1);
  Object.defineProperty(canvas, 'data', { value: undefined });
  canvas.toBlob = (done, mime) => done(new Blob([canvas.toBuffer(mime)], { type: mime }));
  return canvas;
} };
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
};

const imageSources = resolve(process.argv[3] || './assets/models/tua');
const path = new URL('../assets/models/tua/', import.meta.url);
await mkdir(path, { recursive: true });
const mat = (color, metalness = 0.24, roughness = 0.48) => new T.MeshStandardMaterial({ color, metalness, roughness });
const aluminum = mat(0x9eabb3, 0.57, 0.38);
const steel = mat(0x455660, 0.67, 0.44);
const charcoal = mat(0x242e36, 0.32, 0.53);
const ceramic = mat(0xe8eee9, 0.13, 0.36);
const gold = mat(0xb99753, 0.57, 0.40);
const red = mat(0xa72e38, 0.22, 0.42);
const amber = mat(0xf4b354, 0.28, 0.44);
const lens = new T.MeshPhysicalMaterial({ color: 0x1a374c, metalness: 0.28, roughness: 0.16, clearcoat: 0.62 });
function mesh(parent, material, geometry, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const obj = new T.Mesh(geometry, material);
  obj.position.set(...position);
  obj.rotation.set(...rotation);
  parent.add(obj);
  return obj;
}
const box = (p, m, dims, pos, rot) => mesh(p, m, new T.BoxGeometry(...dims), pos, rot);
const cylinder = (p, m, top, bottom, height, pos, rot) =>
  mesh(p, m, new T.CylinderGeometry(top, bottom, height, 32), pos, rot);
const ring = (p, m, radius, thickness, pos, rot) =>
  mesh(p, m, new T.TorusGeometry(radius, thickness, 8, 48), pos, rot);
const vector = (xyz) => new T.Vector3(...xyz);
function strut(p, m, r, a, b) {
  const start = vector(a), end = vector(b);
  const direction = end.clone().sub(start);
  const rod = mesh(p, m, new T.CylinderGeometry(r, r, direction.length(), 10), start.lerp(end, 0.5).toArray());
  rod.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
  return rod;
}
function lathe(p, m, profile, pos, rot) {
  return mesh(p, m, new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 56), pos, rot);
}
function texture(canvas, colorSpace = T.SRGBColorSpace) {
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = colorSpace;
  return map;
}
async function imageCanvas(filename) {
  const image = await loadImage(resolve(imageSources, filename));
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext('2d').drawImage(image, 0, 0);
  return canvas;
}

const cellsCanvas = document.createElement('canvas');
cellsCanvas.width = 512;
cellsCanvas.height = 256;
const cells = cellsCanvas.getContext('2d');
cells.fillStyle = '#142a46';
cells.fillRect(0, 0, 512, 256);
for (let row = 0; row < 6; row++) {
  for (let col = 0; col < 12; col++) {
    const x = 9 + col * 41.3, y = 9 + row * 39.5;
    const cell = cells.createLinearGradient(x, y, x + 37, y + 35);
    cell.addColorStop(0, col % 3 === 1 ? '#273e6a' : '#345383');
    cell.addColorStop(1, row % 2 ? '#121e38' : '#1c2f53');
    cells.fillStyle = cell;
    cells.fillRect(x, y, 37, 35);
    cells.fillStyle = '#91a4b6';
    cells.fillRect(x, y + 16, 37, 1);
    cells.fillRect(x + 5, y + 3, 0.8, 29);
    cells.fillRect(x + 31, y + 3, 0.8, 29);
  }
}
const solarMaterial = new T.MeshPhysicalMaterial({
  map: texture(cellsCanvas), roughness: 0.34, metalness: 0.30, clearcoat: 0.52
});
function panel(parent, width, depth, x) {
  box(parent, aluminum, [width, 0.022, depth], [x, 0, 0]);
  mesh(parent, solarMaterial, new T.PlaneGeometry(width * 0.96, depth * 0.94), [x, 0.012, 0], [-Math.PI / 2, 0, 0]);
  mesh(parent, solarMaterial, new T.PlaneGeometry(width * 0.96, depth * 0.94), [x, -0.012, 0], [Math.PI / 2, 0, 0]);
}

function reflector(parent, diameter, offset, rotation) {
  const assembly = new T.Group();
  assembly.position.set(...offset);
  assembly.rotation.set(...rotation);
  parent.add(assembly);
  const radius = diameter / 2;
  const depth = radius * 0.36;
  const profile = Array.from({ length: 15 }, (_, i) => {
    const fraction = i / 14;
    return [radius * fraction, depth * fraction ** 2];
  });
  const coating = new T.MeshStandardMaterial({ color: 0xdce5e5, metalness: 0.36, roughness: 0.51, side: T.DoubleSide });
  lathe(assembly, coating, profile, [0, 0, 0], [Math.PI / 2, 0, 0]);
  ring(assembly, aluminum, radius, radius * 0.022, [0, 0, depth]);
  for (let index = 0; index < 3; index++) {
    const angle = index * Math.PI * 2 / 3 + Math.PI / 6;
    const x = radius * 0.92 * Math.cos(angle);
    const y = radius * 0.92 * Math.sin(angle);
    // The dish profile faces local +Z.
    strut(assembly, steel, radius * 0.018, [x, y, depth * 0.85], [0, 0, radius * 0.79]);
  }
  cylinder(assembly, gold, radius * 0.105, radius * 0.054, radius * 0.25, [0, 0, radius * 0.80], [Math.PI / 2, 0, 0]);
  return assembly;
}

function satellite(geo) {
  const g = new T.Group();
  const casing = geo ? gold : aluminum;
  box(g, charcoal, [0.40, 0.35, 0.35]);
  box(g, casing, [0.41, 0.030, 0.36], [0, 0.177, 0]);
  box(g, casing, [0.41, 0.030, 0.36], [0, -0.177, 0]);
  for (const x of [-0.185, 0.185]) {
    for (const z of [-0.161, 0.161]) box(g, aluminum, [0.025, 0.37, 0.027], [x, 0, z]);
  }
  for (const z of [-0.175, 0.175]) {
    for (const x of [-0.15, 0.15]) {
      for (const y of [-0.129, 0.129]) cylinder(g, steel, 0.009, 0.009, 0.010, [x, y, z], [Math.PI / 2, 0, 0]);
    }
  }
  for (const x of [-1, 1]) {
    const wing = new T.Group();
    wing.position.x = x * 0.24;
    wing.rotation.z = x * (geo ? 0.095 : 0.18);
    g.add(wing);
    strut(wing, aluminum, 0.017, [-0.055 * x, 0, 0], [0.12 * x, 0, 0]);
    for (let index = 0; index < (geo ? 3 : 2); index++) {
      const p = x * (0.206 + index * 0.238);
      panel(wing, 0.224, geo ? 0.27 : 0.25, p);
      strut(wing, steel, 0.007, [p - 0.12, 0.01, 0.098], [p + 0.12, 0.01, 0.098]);
    }
  }
  if (geo) {
    reflector(g, 0.31, [-0.215, 0.075, 0.115], [-0.18, -0.28, 0.12]);
    reflector(g, 0.26, [0.205, -0.077, 0.12], [0.12, 0.29, -0.18]);
    reflector(g, 0.19, [0.023, 0.185, -0.096], [-0.28, Math.PI, 0]);
    for (const x of [-0.10, 0.10]) box(g, ceramic, [0.12, 0.25, 0.019], [x, 0, -0.18]);
  } else {
    cylinder(g, casing, 0.103, 0.116, 0.155, [0, -0.035, 0.235], [Math.PI / 2, 0, 0]);
    ring(g, steel, 0.079, 0.012, [0, -0.035, 0.316]);
    mesh(g, lens, new T.SphereGeometry(0.069, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), [0, -0.035, 0.313], [Math.PI / 2, 0, 0]);
    for (const x of [-0.12, 0.12]) {
      box(g, ceramic, [0.085, 0.07, 0.056], [x, 0.097, 0.200]);
      strut(g, steel, 0.006, [x, 0.17, -0.10], [x * 1.4, 0.28, -0.19]);
    }
  }
  g.rotation.set(0.24, -0.16, -0.12);
  return g;
}

function launchVehicle() {
  const g = new T.Group();
  lathe(g, ceramic, [[0, 0.018], [0.075, 0.018], [0.082, 0.055], [0.082, 0.55], [0.079, 0.615],
    [0.091, 0.651], [0.097, 0.69], [0.097, 0.79], [0.087, 0.865], [0.061, 0.93], [0.027, 0.978], [0, 0.99]]);
  lathe(g, charcoal, [[0, 0], [0.060, 0], [0.063, 0.025], [0.043, 0.070], [0.055, 0.110]]);
  for (const [y, radius, material] of [[0.12, 0.081, steel], [0.48, 0.082, red], [0.561, 0.081, steel], [0.655, 0.092, aluminum]]) {
    cylinder(g, material, radius, radius, 0.014, [0, y, 0]);
  }
  for (let index = 0; index < 4; index++) {
    const angle = index * Math.PI / 2;
    const x = Math.sin(angle), z = Math.cos(angle);
    box(g, aluminum, [0.017, 0.19, 0.014], [x * 0.079, 0.37, z * 0.079], [0, angle, 0]);
    const fin = new T.Shape([new T.Vector2(0.05, 0.065), new T.Vector2(0.132, 0.059),
      new T.Vector2(0.123, 0.115), new T.Vector2(0.082, 0.185)]);
    mesh(g, charcoal, new T.ExtrudeGeometry(fin, { depth: 0.010, bevelEnabled: false }), [0, 0, 0], [0, angle, 0]);
  }
  return g;
}

function launchPad() {
  const g = new T.Group();
  cylinder(g, charcoal, 0.44, 0.48, 0.068, [0, 0.034, 0]);
  cylinder(g, steel, 0.39, 0.42, 0.044, [0, 0.081, 0]);
  ring(g, amber, 0.33, 0.009, [0, 0.106, 0], [-Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) {
    for (const z of [-0.20, -0.045]) {
      box(g, steel, [0.025, 0.68, 0.025], [0.28 + 0.066 * side, 0.445, z]);
    }
  }
  for (let index = 0; index < 4; index++) {
    const y = 0.16 + index * 0.15;
    box(g, steel, [0.169, 0.021, 0.198], [0.28, y, -0.122]);
    strut(g, aluminum, 0.008, [0.214, y, -0.042], [0.346, y + 0.15, -0.042]);
  }
  box(g, amber, [0.182, 0.030, 0.19], [0.28, 0.79, -0.125]);
  strut(g, aluminum, 0.011, [0.22, 0.73, -0.113], [0.079, 0.63, -0.032]);
  for (const x of [-0.24, 0.24]) cylinder(g, red, 0.021, 0.021, 0.05, [x, 0.125, 0.19]);
  return g;
}

function antenna() {
  const head = new T.Group();
  reflector(head, 0.82, [0, 0.055, 0.015], [-0.29, 0, 0]);
  box(head, steel, [0.19, 0.101, 0.16], [0, -0.05, -0.035]);
  for (const x of [-0.15, 0.15]) strut(head, aluminum, 0.019, [x, -0.14, -0.06], [x * 0.6, 0.02, 0]);
  cylinder(head, charcoal, 0.15, 0.17, 0.048, [0, -0.151, -0.06]);
  return head;
}

function solarWing() {
  const g = new T.Group();
  for (const x of [-0.256, 0, 0.256]) panel(g, 0.244, 0.428, x);
  box(g, charcoal, [0.77, 0.041, 0.036], [0, -0.022, 0.065]);
  cylinder(g, gold, 0.035, 0.035, 0.50, [0, -0.015, 0], [0, 0, Math.PI / 2]);
  return g;
}

function dropTube() {
  const g = new T.Group();
  const glass = new T.MeshPhysicalMaterial({
    color: 0xa0cede, transparent: true, opacity: 0.13, side: T.DoubleSide, depthWrite: false,
    roughness: 0.19, metalness: 0.05, clearcoat: 0.50
  });
  mesh(g, glass, new T.CylinderGeometry(0.243, 0.243, 1.46, 64, 1, true), [0, 0.765, 0]).userData.depthWrite = false;
  for (const y of [0, 1.53]) {
    cylinder(g, charcoal, 0.275, 0.275, 0.078, [0, y, 0]);
    cylinder(g, aluminum, 0.268, 0.268, 0.017, [0, y + 0.048, 0]);
    ring(g, gold, 0.240, 0.009, [0, y + 0.052, 0], [-Math.PI / 2, 0, 0]);
  }
  for (const x of [-0.208, 0.208]) strut(g, aluminum, 0.013, [x, 0.04, -0.11], [x, 1.485, -0.11]);
  for (let index = 1; index < 12; index++) {
    const y = 0.12 * index;
    box(g, index % 3 ? aluminum : amber, [index % 3 ? 0.024 : 0.045, 0.008, 0.009], [0.170, y, 0.178]);
  }
  return g;
}

async function body(radius, imageName, moonHeightName) {
  const g = new T.Group();
  const image = await imageCanvas(imageName);
  const map = texture(image);
  map.userData.mimeType = 'image/jpeg';
  const geometry = new T.SphereGeometry(radius, 96, 64);
  if (moonHeightName) {
    const height = await imageCanvas(moonHeightName);
    const { width, height: rows } = height;
    const raster = height.getContext('2d').getImageData(0, 0, width, rows).data;
    const uv = geometry.attributes.uv;
    const points = geometry.attributes.position;
    const normal = geometry.attributes.normal;
    const unit = new T.Vector3();
    for (let index = 0; index < points.count; index++) {
      const x = Math.floor((uv.getX(index) + 1) % 1 * width);
      const y = Math.min(rows - 1, Math.floor((1 - uv.getY(index)) * rows));
      const scale = 1 + (raster[(y * width + x) * 4] / 255 - 0.5) * 0.018;
      unit.fromBufferAttribute(normal, index).multiplyScalar(radius * scale);
      points.setXYZ(index, unit.x, unit.y, unit.z);
    }
    geometry.computeVertexNormals();
  }
  mesh(g, new T.MeshStandardMaterial({ map, roughness: moonHeightName ? 0.92 : 0.58, metalness: 0.0 }), geometry);
  return g;
}

const blueMarble = 'https://www.solarsystemscope.com/textures/';
const lunarKit = 'https://svs.gsfc.nasa.gov/4720/';
const assets = [
  ['earth', 'Dünya', await body(1.42, '2k_earth_daymap.jpg'), [blueMarble]],
  ['moon', 'Ay', await body(0.32, 'lroc_color_2k.jpg', 'ldem_3_8bit.jpg'), [lunarKit]],
  ['imece', 'İMECE', satellite(false), ['https://uzay.tubitak.gov.tr/imece/']],
  ['turksat-6a', 'Türksat 6A', satellite(true), ['https://uzay.tubitak.gov.tr/turksat-6a/']],
  ['launch-vehicle', 'Fırlatma aracı', launchVehicle(), []],
  ['launch-pad', 'Fırlatma platformu', launchPad(), []],
  ['parabolic-antenna', 'Parabolik haberleşme anteni', antenna(), []],
  ['solar-wing', 'Güneş paneli kanadı', solarWing(), []],
  ['drop-tube', 'Serbest düşüş tüpü', dropTube(), []]
];

const exporter = new GLTFExporter();
for (const [id, title, model, references] of assets) {
  const scene = new T.Scene();
  scene.name = title;
  scene.userData = { missionModelId: id, references, educationalModel: true };
  scene.add(model);
  const buffer = await exporter.parseAsync(scene, { binary: true, trs: true, maxTextureSize: 2048 });
  await writeFile(new URL(id + '.glb', path), Buffer.from(buffer));
  console.log(id + '.glb', Math.round(buffer.byteLength / 1024) + ' KiB');
}
