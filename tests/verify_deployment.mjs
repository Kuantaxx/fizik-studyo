import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { build } from 'esbuild';

const source = readFileSync('sw.js', 'utf8');
const entry = readFileSync('index.html', 'utf8').replace(/\r\n?/g, '\n');
const manifest = JSON.parse(readFileSync('manifest.webmanifest', 'utf8'));
const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
const cachePolicy = path => config.headers
  .filter(rule => new RegExp(`^${rule.source}$`).test(path))
  .flatMap(rule => rule.headers)
  .filter(header => header.key === 'Cache-Control')
  .at(-1)?.value;
assert.match(cachePolicy('/vendor/esm/app.js'), /must-revalidate/);
assert.match(cachePolicy('/vendor/esm/chunk-ABCD1234.js'), /immutable/);
const shell = new Set([...source.matchAll(/^  '\.\/([^']*)',$/gm)].map((match) => match[1]));
const { metafile } = await build({
  entryPoints: ['src/core/app.js'],
  bundle: true,
  logLevel: 'silent',
  metafile: true,
  write: false,
});

for (const path of [
  ...Object.keys(metafile.inputs),
  ...manifest.icons.map(({ src }) => src),
  ...[...entry.matchAll(/(?:href|src)="((?:css|vendor)\/[^"?]+)(?:\?[^"]*)?"/g)].map((match) => match[1]),
]) {
  assert.ok(shell.has(path), `Missing offline asset: ${path}`);
}
for (const path of shell) {
  assert.ok(existsSync(path || '.'), `Offline asset missing on disk: ${path}`);
}

const csp = config.headers.flatMap((rule) => rule.headers)
  .find((header) => header.key === 'Content-Security-Policy').value;
const expectedHashes = [...entry.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(([, script]) => `'sha256-${createHash('sha256').update(script).digest('base64')}'`);
assert.deepEqual(csp.match(/'sha256-[^']+'/g), expectedHashes);

const scope = 'https://studio.example/fizik/';
const appURL = new URL('src/core/app.js', scope).href;
const audioURL = new URL('assets/audio/tr/example.mp3', scope).href;
const previousCache = `tymm-fizik:${scope}:old`;
const events = {};
const storage = new Map([[previousCache, new Map()]]);
let networkOnline = true;
let missingURL = appURL;
let audioDownloads = 0;
let clientsClaimed = false;

async function fetchFile(input) {
  const url = typeof input === 'string' ? input : input.url;
  if (!networkOnline || url === missingURL) throw new TypeError('Unavailable');
  if (url === audioURL) {
    audioDownloads++;
    assert.equal(typeof input, 'string', 'Audio cache misses must request the complete recording');
    return new Response('0123456789', { headers: { 'Content-Type': 'audio/mpeg' } });
  }
  return new Response('app shell');
}

const caches = {
  async open(name) {
    if (!storage.has(name)) storage.set(name, new Map());
    const files = storage.get(name);
    return {
      async add(request) { files.set(request.url, await fetchFile(request)); },
      async match(key) { return files.get(key)?.clone(); },
      async put(key, response) { files.set(key, response); },
    };
  },
  async keys() { return [...storage.keys()]; },
  async delete(name) { return storage.delete(name); },
};
const self = {
  registration: { scope },
  addEventListener(type, callback) { events[type] = callback; },
  clients: { async claim() { clientsClaimed = true; } },
};
vm.runInNewContext(source, { self, caches, URL, Request, Response, fetch: fetchFile, console });

function runEvent(type) {
  let result;
  events[type]({ waitUntil(promise) { result = promise; } });
  return result;
}

function requestFile(url, range) {
  let result;
  events.fetch({
    request: new Request(url, { headers: range ? { Range: range } : {} }),
    respondWith(promise) { result = promise; },
  });
  return result;
}

await assert.rejects(runEvent('install'), /Unavailable/);
assert.ok(storage.has(previousCache));
assert.equal(clientsClaimed, false);

missingURL = null;
await runEvent('install');
assert.ok(storage.has(previousCache));
await runEvent('activate');
assert.equal(storage.has(previousCache), false);
assert.ok(clientsClaimed);

const firstRange = await requestFile(audioURL, 'bytes=0-2');
assert.equal(firstRange.status, 206);
assert.equal(firstRange.headers.get('Content-Range'), 'bytes 0-2/10');
assert.equal(await firstRange.text(), '012');

networkOnline = false;
// The stable ESM entry is revalidated by the browser. Its source fallback
// must be complete even when a first visit never cached any ESM chunks.
assert.equal(requestFile(new URL('vendor/esm/app.js?v=1', scope).href), undefined);
for (const path of Object.keys(metafile.inputs)) {
  const response = await requestFile(new URL(path, scope).href);
  assert.equal(response?.status, 200, `Unavailable offline: ${path}`);
}
assert.equal(await (await requestFile(`${appURL}?v=9.20.0`)).text(), 'app shell');
const cachedRange = await requestFile(audioURL, 'bytes=-3');
assert.equal(cachedRange.status, 206);
assert.equal(cachedRange.headers.get('Content-Range'), 'bytes 7-9/10');
assert.equal(await cachedRange.text(), '789');
assert.equal((await requestFile(audioURL, 'bytes=11-')).status, 416);
assert.equal(audioDownloads, 1);

console.log('Deployment entry, policy hashes, service worker installation and offline audio passed.');
