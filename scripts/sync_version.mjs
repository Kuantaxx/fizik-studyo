#!/usr/bin/env node
/**
 * Synchronizes package.json `version` across index.html (?v=X.Y.Z) and sw.js (cacheName),
 * and keeps vercel.json CSP inline script SHA-256 hashes aligned with index.html.
 * Pass --check to fail with exit code 1 if anything is out of sync.
 */
import { syncOfflineMedia } from './offline_media.mjs';
import { syncCatalogManifest } from './gen_catalog_manifest.mjs';
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--check');

const pkgPath = resolve(rootDir, 'package.json');
const lockPath = resolve(rootDir, 'package-lock.json');
const lessonPath = resolve(rootDir, 'src/core/extra_lab_tools.js');
const indexPath = resolve(rootDir, 'index.html');
const swPath = resolve(rootDir, 'sw.js');
const vercelPath = resolve(rootDir, 'vercel.json');
const pardusLauncherPath = resolve(rootDir, 'packaging/pardus/launcher.py');

const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
const version = pkg.version;
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  throw new Error(`Invalid package.json version: ${version}`);
}

const origIndex = readFileSync(indexPath, 'utf8');
const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
const lockChanged = lock.version !== version || lock.packages[''].version !== version;
const origLesson = readFileSync(lessonPath, 'utf8');
const nextLesson = origLesson.replace(/version: '\d+\.\d+\.\d+'/, `version: '${version}'`);
const nextIndex = origIndex.replace(/(\?v=)\d+\.\d+\.\d+/g, `$1${version}`);

const origSw = readFileSync(swPath, 'utf8');
// Keep the source fallback usable when the split ESM bundle cannot load.
const drifted = [
  ...syncOfflineMedia(rootDir, checkOnly),
  ...syncCatalogManifest(rootDir, checkOnly),
];
const { metafile } = await build({
  absWorkingDir: rootDir,
  entryPoints: ['src/core/app.js'],
  bundle: true,
  metafile: true,
  write: false
});
const modules = Object.keys(metafile.inputs).sort().map(path => `  './${path}',`);
const covers = readdirSync(resolve(rootDir, 'assets/zirve'), { recursive: true })
  .filter(path => /\.(webp|svg)$/.test(path))
  .map(path => path.replaceAll('\\', '/'))
  .filter(path => path === 'logo.svg' || path === 'scope.webp' || path === 'covers-800/scope.webp' || path.startsWith('previews/'))
  .sort()
  .map(path => `  './assets/zirve/${path}',`);
const moduleBlock = /  \/\/ BEGIN generated modules[\s\S]*?  \/\/ END generated modules/;
if (!moduleBlock.test(origSw)) throw new Error('Missing module list markers in sw.js');
const nextSw = origSw.replace(moduleBlock, [
  '  // BEGIN generated modules',
  ...modules, ...covers,
  '  // END generated modules'
].join('\n')).replace(
  /(const cacheName = `\$\{cachePrefix\})\d+\.\d+\.\d+(`;)/,
  `$1${version}$2`
);

const normalizedIndex = nextIndex.replace(/\r\n?/g, '\n');
const expectedHashes = [...normalizedIndex.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(([, script]) => `'sha256-${createHash('sha256').update(script).digest('base64')}'`);

const syncedIndex = nextIndex.replace(
  /(http-equiv="Content-Security-Policy"[^>]*script-src 'self')(?: 'sha256-[^']+')*/,
  `$1 ${expectedHashes.join(' ')}`
);

const origVercel = readFileSync(vercelPath, 'utf8');
const nextVercel = origVercel.replace(
  /(script-src 'self')(?: 'sha256-[^']+')*/,
  `$1 ${expectedHashes.join(' ')}`
);

const hasPardusLauncher = existsSync(pardusLauncherPath);
const origLauncher = hasPardusLauncher ? readFileSync(pardusLauncherPath, 'utf8') : null;
const nextLauncher = hasPardusLauncher
  ? origLauncher.replace(
      /(script-src 'self')(?: 'sha256-[^']+')*/,
      `$1 ${expectedHashes.join(' ')}`
    )
  : null;

if (lockChanged) drifted.push('package-lock.json');
if (nextLesson !== origLesson) drifted.push('src/core/extra_lab_tools.js');
if (syncedIndex !== origIndex) drifted.push('index.html');
if (nextSw !== origSw) drifted.push('sw.js');
if (nextVercel !== origVercel) drifted.push('vercel.json');
if (hasPardusLauncher && nextLauncher !== origLauncher) drifted.push('packaging/pardus/launcher.py');

if (checkOnly) {
  if (drifted.length > 0) {
    console.error(`Version/CSP sync mismatch (${version}) in: ${drifted.join(', ')}`);
    process.exit(1);
  }
  console.log(`Version ${version} and CSP hashes are synchronized.`);
} else {
  if (lockChanged) {
    lock.version = lock.packages[''].version = version;
    writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n', 'utf8');
  }
  if (nextLesson !== origLesson) writeFileSync(lessonPath, nextLesson, 'utf8');
  if (syncedIndex !== origIndex) writeFileSync(indexPath, syncedIndex, 'utf8');
  if (nextSw !== origSw) writeFileSync(swPath, nextSw, 'utf8');
  if (nextVercel !== origVercel) writeFileSync(vercelPath, nextVercel, 'utf8');
  if (hasPardusLauncher && nextLauncher !== origLauncher) writeFileSync(pardusLauncherPath, nextLauncher, 'utf8');
  console.log(
    drifted.length > 0
      ? `Synchronized version ${version} & CSP hashes in: ${drifted.join(', ')}`
      : `Already synchronized at version ${version}.`
  );
}
