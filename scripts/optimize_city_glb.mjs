#!/usr/bin/env node
/**
 * Yerel GLB varlık denetimi ve isteğe bağlı Draco / Meshopt / KTX2 sıkıştırma aracı.
 *
 * Kullanım:
 *   node scripts/optimize_city_glb.mjs [--check] [--json]
 *   node scripts/optimize_city_glb.mjs --apply [--codec draco|meshopt] [--out assets/models/compressed]
 *
 * Çevrimdışı çalışma ilkesi gereği hiçbir uzak CDN'den ikili indirmez; yalnızca
 * yerelde kurulu CLI sıkıştırıcıları (gltf-transform veya gltfpack) kullanır ve
 * vendor/decoders/{draco,meshopt,basis}/ klasöründeki öz-barındırılan çözücüleri doğrular.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_GLB_DECODER_PATHS,
  inspectGLBExtensions,
} from '../src/core/city_webgl/postfx_and_glb.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const MODELS_DIR = path.join(ROOT, 'assets', 'models');

const DECODER_REQUIREMENTS = Object.freeze({
  draco: {
    dir: DEFAULT_GLB_DECODER_PATHS.dracoPath,
    files: ['draco_decoder.js', 'draco_decoder.wasm'],
  },
  meshopt: {
    dir: DEFAULT_GLB_DECODER_PATHS.meshoptPath,
    files: ['meshopt_decoder.js'],
  },
  ktx2: {
    dir: DEFAULT_GLB_DECODER_PATHS.ktx2Path,
    files: ['basis_transcoder.js', 'basis_transcoder.wasm'],
  },
});

function parseArgs(argv) {
  const args = {
    check: false,
    json: false,
    apply: false,
    codec: 'draco',
    out: path.join('assets', 'models', 'compressed'),
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--check') args.check = true;
    else if (token === '--json') args.json = true;
    else if (token === '--apply') args.apply = true;
    else if (token === '--codec' && argv[i + 1]) {
      args.codec = String(argv[++i]).toLowerCase();
    } else if (token === '--out' && argv[i + 1]) {
      args.out = argv[++i];
    }
  }
  return args;
}

function findBinary(name) {
  try {
    const out = execFileSync('which', [name], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return out || null;
  } catch {
    return null;
  }
}

function summarizeGeometry(arrayBuffer) {
  const view = new DataView(arrayBuffer);
  if (arrayBuffer.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67) {
    return { primitives: 0, vertices: 0, triangles: 0 };
  }
  const jsonLen = view.getUint32(12, true);
  const jsonType = view.getUint32(16, true);
  if (jsonType !== 0x4e4f534a || 20 + jsonLen > arrayBuffer.byteLength) {
    return { primitives: 0, vertices: 0, triangles: 0 };
  }
  const text = new TextDecoder().decode(new Uint8Array(arrayBuffer, 20, jsonLen)).replace(/\0+$/, '');
  const gltf = JSON.parse(text);
  const accessors = gltf.accessors || [];
  let primitives = 0;
  let vertices = 0;
  let triangles = 0;
  for (const mesh of gltf.meshes || []) {
    for (const prim of mesh.primitives || []) {
      primitives += 1;
      const posIdx = prim.attributes?.POSITION;
      const posCount = posIdx !== undefined ? (accessors[posIdx]?.count || 0) : 0;
      vertices += posCount;
      const mode = prim.mode === undefined ? 4 : prim.mode;
      if (mode === 4) {
        if (prim.indices !== undefined) {
          triangles += Math.floor((accessors[prim.indices]?.count || 0) / 3);
        } else {
          triangles += Math.floor(posCount / 3);
        }
      }
    }
  }
  return { primitives, vertices, triangles };
}

function auditModels() {
  if (!fs.existsSync(MODELS_DIR)) return [];
  const entries = fs.readdirSync(MODELS_DIR).filter((f) => f.toLowerCase().endsWith('.glb')).sort();
  return entries.map((file) => {
    const abs = path.join(MODELS_DIR, file);
    const buf = fs.readFileSync(abs);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const info = inspectGLBExtensions(ab);
    const geom = summarizeGeometry(ab);
    return {
      file,
      bytes: buf.byteLength,
      kib: Number((buf.byteLength / 1024).toFixed(1)),
      meshes: info.meshCount,
      materials: info.materialCount,
      images: info.imageCount,
      primitives: geom.primitives,
      vertices: geom.vertices,
      triangles: geom.triangles,
      extensionsUsed: info.extensionsUsed,
      extensionsRequired: info.extensionsRequired,
      compressedUsed: info.compressedUsed,
      compressedRequired: info.compressedRequired,
    };
  });
}

function auditDecoders() {
  const result = {};
  for (const [key, spec] of Object.entries(DECODER_REQUIREMENTS)) {
    const files = {};
    let ready = true;
    for (const filename of spec.files) {
      const fullPath = path.join(ROOT, spec.dir, filename);
      const exists = fs.existsSync(fullPath) && fs.statSync(fullPath).size > 0;
      files[filename] = exists;
      if (!exists) ready = false;
    }
    result[key] = { path: spec.dir, ready, files };
  }
  return result;
}

function auditTools() {
  return {
    'gltf-transform': findBinary('gltf-transform'),
    gltfpack: findBinary('gltfpack'),
    toktx: findBinary('toktx'),
    basisu: findBinary('basisu'),
  };
}

function runApply(models, tools, args) {
  const hasGltfTransform = Boolean(tools['gltf-transform']);
  const hasGltfpack = Boolean(tools.gltfpack);
  if (!hasGltfTransform && !hasGltfpack) {
    console.error('Yerel sıkıştırıcı bulunamadı (gltf-transform veya gltfpack).');
    console.error('Kurulum örneği: npm i -g @gltf-transform/cli  (veya gltfpack + KTX-Software/toktx)');
    console.error('Çözücü ikililerini şu klasörlere yerleştirin:');
    for (const spec of Object.values(DECODER_REQUIREMENTS)) {
      console.error(`  - ${spec.dir} (${spec.files.join(', ')})`);
    }
    process.exitCode = 1;
    return [];
  }

  const outDir = path.resolve(ROOT, args.out);
  fs.mkdirSync(outDir, { recursive: true });
  const outputs = [];

  for (const model of models) {
    const inputPath = path.join(MODELS_DIR, model.file);
    const outputPath = path.join(outDir, model.file);
    if (args.codec === 'meshopt' && hasGltfpack) {
      execFileSync(tools.gltfpack, ['-i', inputPath, '-o', outputPath, '-cc'], { stdio: 'inherit' });
    } else if (hasGltfTransform) {
      const cliArgs = ['optimize', inputPath, outputPath, '--compress', args.codec === 'meshopt' ? 'meshopt' : 'draco'];
      if (model.images > 0 && tools.toktx) {
        cliArgs.push('--texture-compress', 'ktx2');
      }
      execFileSync(tools['gltf-transform'], cliArgs, { stdio: 'inherit' });
    } else {
      execFileSync(tools.gltfpack, ['-i', inputPath, '-o', outputPath, '-cc'], { stdio: 'inherit' });
    }
    const outBytes = fs.statSync(outputPath).size;
    outputs.push({
      file: model.file,
      beforeBytes: model.bytes,
      afterBytes: outBytes,
      savedBytes: model.bytes - outBytes,
      savedPct: model.bytes > 0 ? Number((((model.bytes - outBytes) / model.bytes) * 100).toFixed(1)) : 0,
      outputPath: path.relative(ROOT, outputPath),
    });
  }
  return outputs;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const models = auditModels();
  const decoders = auditDecoders();
  const tools = auditTools();
  const totalBytes = models.reduce((sum, m) => sum + m.bytes, 0);
  const totalImages = models.reduce((sum, m) => sum + m.images, 0);
  const report = {
    modelCount: models.length,
    totalBytes,
    totalKiB: Number((totalBytes / 1024).toFixed(1)),
    totalImages,
    models,
    decoders,
    tools,
    applied: [],
  };

  if (args.apply) {
    report.applied = runApply(models, tools, args);
  }

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log(`GLB Denetimi: ${report.modelCount} model, ${report.totalBytes} B (${report.totalKiB} KiB), ${report.totalImages} gömülü doku`);
  for (const m of models) {
    const extLabel = m.extensionsUsed.length ? m.extensionsUsed.join(', ') : 'uzantı yok';
    console.log(
      `  - ${m.file}: ${m.bytes} B (${m.kib} KiB) | ${m.primitives} prim, ${m.vertices} köşe, ${m.triangles} üçgen, ${m.materials} mat, ${m.images} görsel | ${extLabel}`
    );
  }
  console.log('Yerel Çözücü Durumu:');
  for (const [key, d] of Object.entries(decoders)) {
    const status = d.ready ? 'HAZIR' : 'EKSİK';
    console.log(`  - ${key} (${d.path}): ${status}`);
  }
  const availableTools = Object.entries(tools).filter(([, p]) => Boolean(p)).map(([k]) => k);
  console.log(`Yerel CLI Araçları: ${availableTools.length ? availableTools.join(', ') : 'yok'}`);
  if (report.applied.length) {
    console.log('Sıkıştırılan Çıktılar:');
    for (const o of report.applied) {
      console.log(`  - ${o.outputPath}: ${o.beforeBytes} B -> ${o.afterBytes} B (%${o.savedPct})`);
    }
  } else if (args.check && totalImages === 0) {
    console.log('Not: Mevcut prosedürel GLB modellerinde gömülü raster doku yok; KTX2 yüksek çözünürlüklü PBR dokuları eklendiğinde devreye girer.');
  }
}

main();
