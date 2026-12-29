import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_SIMS } from '../src/sims/index.js';

const META_FIELDS = [
  'code', 'outcomeCode', 'title', 'shortTitle', 'grade', 'curriculumUnit', 'theme',
  'fenLisesi', 'support', 'supportOnly', 'supportRef', 'deepening', 'deepeningRef', 'enrichment', 'enrichmentOnly',
  'enrichmentRef', 'supplementary', 'skill', 'keywords', 'outcome', 'context',
  'misconception', 'boundary', 'steps', 'screens', 'supports3D', 'mode',
  'relatedCodes', 'projectUnit', 'projectName', 'relatedProjectUnit', 'sources'
];

function serializeSim(sim) {
  const entry = {};
  for (const key of META_FIELDS) {
    const val = sim[key];
    if (val === undefined || val === null || val === '') continue;
    if (Array.isArray(val) && val.length === 0) continue;
    entry[key] = val;
  }
  if (typeof sim.study === 'function') entry.study = true;
  if (typeof sim.render2D === 'function') entry.has2D = true;
  if (typeof sim.setup3D === 'function' || typeof sim.render3D === 'function') entry.has3D = true;
  if (sim.inquiry && (sim.inquiry.steps || sim.inquiry.prompt)) {
    entry.inquiry = {};
    if (sim.inquiry.steps) entry.inquiry.steps = sim.inquiry.steps;
    if (sim.inquiry.prompt) entry.inquiry.prompt = sim.inquiry.prompt;
  }
  if (sim.probe) {
    const p = {};
    for (const k of ['question', 'options', 'correct', 'explanation']) {
      if (sim.probe[k] !== undefined) p[k] = sim.probe[k];
    }
    if (Object.keys(p).length) entry.probe = p;
  }
  return entry;
}

export function buildCatalogManifestSource() {
  const items = ALL_SIMS.map(serializeSim);
  return (
    '// Generated from src/sims/index.js by scripts/gen_catalog_manifest.mjs.\n' +
    '// Do not edit manually; run npm run sync:version to refresh.\n' +
    'export const SIM_CATALOG_MANIFEST = ' + JSON.stringify(items) + ';\n'
  );
}

export function syncCatalogManifest(rootDir, checkOnly = false) {
  const outPath = resolve(rootDir, 'src/sims/catalog_manifest.js');
  const next = buildCatalogManifestSource();
  const prev = existsSync(outPath) ? readFileSync(outPath, 'utf8') : null;
  if (prev === next) return [];
  if (!checkOnly) writeFileSync(outPath, next, 'utf8');
  return ['src/sims/catalog_manifest.js'];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const checkOnly = process.argv.includes('--check');
  const changed = syncCatalogManifest(rootDir, checkOnly);
  if (checkOnly && changed.length) {
    console.error('Catalog manifest out of sync:', changed.join(', '));
    process.exit(1);
  }
  console.log(changed.length ? `Generated ${changed.join(', ')}` : 'Catalog manifest up to date.');
}
