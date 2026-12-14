// Install three@0.160.1 and @napi-rs/canvas in a temporary npm prefix, then
// pass that prefix to this script. The application has no exporter dependency.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { makeTy100ExhibitForExport, TY100_PROJECTS } from '../src/core/city_webgl/ty100_pavilion_3d.js';

const toolsPrefix = resolve(process.argv[2] || '.');
const requireTool = createRequire(resolve(toolsPrefix, 'package.json'));
const THREE = requireTool('three');
const { createCanvas } = requireTool('@napi-rs/canvas');
const exporterUrl = pathToFileURL(requireTool.resolve('three/addons/exporters/GLTFExporter.js'));
const { GLTFExporter } = await import(exporterUrl);

globalThis.document = {
  createElement() {
    const canvas = createCanvas(1, 1);
    // The exporter interprets any image with a data property as a DataTexture.
    Object.defineProperty(canvas, 'data', { value: undefined });
    canvas.toBlob = (done, mimeType) => done(new Blob([canvas.toBuffer(mimeType)], { type: mimeType }));
    return canvas;
  }
};

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
};

const assets = new URL('../assets/ty100/', import.meta.url);
const catalog = JSON.parse(await readFile(new URL('licenses.json', assets), 'utf8'));
await mkdir(new URL('models/', assets), { recursive: true });
const exporter = new GLTFExporter();

for (const { id, title } of TY100_PROJECTS) {
  const reference = catalog.find((entry) => entry.kind === 'model' && entry.id === id);
  if (!reference) throw new Error(`Eksik model kaynağı: ${id}`);
  const brass = new THREE.MeshStandardMaterial({ color: 0xd6b264, metalness: 0.84, roughness: 0.35 });
  const group = makeTy100ExhibitForExport(THREE, id, brass);
  const scene = new THREE.Scene();
  scene.name = title;
  scene.userData = { exhibitId: id, referenceUrls: reference.referenceUrls, description: reference.description };
  scene.add(group);
  const data = await exporter.parseAsync(scene, { binary: true, trs: true, maxTextureSize: 1024 });
  await writeFile(new URL(`models/${id}.glb`, assets), Buffer.from(data));
  console.log(`${id}.glb  ${Math.round(data.byteLength / 1024)} KiB`);
}
