#!/usr/bin/env node
/**
 * Synchronizes package.json `version` across index.html (?v=X.Y.Z) and sw.js (cacheName),
 * and keeps vercel.json CSP inline script SHA-256 hashes aligned with index.html.
 * Pass --check to fail with exit code 1 if anything is out of sync.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--check');

const pkgPath = resolve(rootDir, 'package.json');
const indexPath = resolve(rootDir, 'index.html');
const swPath = resolve(rootDir, 'sw.js');
const vercelPath = resolve(rootDir, 'vercel.json');

const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
const version = pkg.version;
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  throw new Error(`Invalid package.json version: ${version}`);
}

const origIndex = readFileSync(indexPath, 'utf8');
const nextIndex = origIndex.replace(/(\?v=)\d+\.\d+\.\d+/g, `$1${version}`);

const origSw = readFileSync(swPath, 'utf8');
const nextSw = origSw.replace(
  /(const cacheName = `\$\{cachePrefix\})\d+\.\d+\.\d+(`;)/,
  `$1${version}$2`
);

const normalizedIndex = nextIndex.replace(/\r\n?/g, '\n');
const expectedHashes = [...normalizedIndex.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(([, script]) => `'sha256-${createHash('sha256').update(script).digest('base64')}'`);

const origVercel = readFileSync(vercelPath, 'utf8');
const nextVercel = origVercel.replace(
  /(script-src 'self')(?: 'sha256-[^']+')*/,
  `$1 ${expectedHashes.join(' ')}`
);

const drifted = [];
if (nextIndex !== origIndex) drifted.push('index.html');
if (nextSw !== origSw) drifted.push('sw.js');
if (nextVercel !== origVercel) drifted.push('vercel.json');

if (checkOnly) {
  if (drifted.length > 0) {
    console.error(`Version/CSP sync mismatch (${version}) in: ${drifted.join(', ')}`);
    process.exit(1);
  }
  console.log(`Version ${version} and CSP hashes are synchronized.`);
} else {
  if (nextIndex !== origIndex) writeFileSync(indexPath, nextIndex, 'utf8');
  if (nextSw !== origSw) writeFileSync(swPath, nextSw, 'utf8');
  if (nextVercel !== origVercel) writeFileSync(vercelPath, nextVercel, 'utf8');
  console.log(
    drifted.length > 0
      ? `Synchronized version ${version} & CSP hashes in: ${drifted.join(', ')}`
      : `Already synchronized at version ${version}.`
  );
}
