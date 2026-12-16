import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { build } from 'esbuild';
import { ALL_SIMS } from '../src/sims/index.js';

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
assert.match(cachePolicy('/assets/models/ege9_lite.glb'), /must-revalidate/);
assert.match(cachePolicy('/assets/models/ege-campus-preview.webp'), /must-revalidate/);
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

const guides = JSON.parse(readFileSync('assets/audio/ekin/manifest.json', 'utf8'));
for (const guide of guides) {
  assert.ok(shell.has('assets/audio/ekin/' + guide.file), 'Missing offline Ekin guide ' + guide.file);
}

const unitArt = new Set();
for (const sim of ALL_SIMS) {
  for (const mode of ['simulation', 'task']) {
    const asset = `assets/lab/units/${sim.grade}-${sim.curriculumUnit}-${mode}.webp`;
    assert.ok(shell.has(asset), `Missing unit illustration for ${sim.code} in ${mode}`);
    unitArt.add(asset);
  }
}
assert.equal(unitArt.size, 30);
const artworkHashes = [...unitArt].map(path => createHash('sha256').update(readFileSync(path)).digest('hex'));
assert.equal(new Set(artworkHashes).size, unitArt.size, 'Unit illustrations must be distinct');

const csp = config.headers.flatMap((rule) => rule.headers)
  .find((header) => header.key === 'Content-Security-Policy').value;
const expectedHashes = [...entry.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(([, script]) => `'sha256-${createHash('sha256').update(script).digest('base64')}'`);
assert.deepEqual(csp.match(/'sha256-[^']+'/g), expectedHashes);

const scope = 'https://studio.example/fizik/';
const appURL = new URL('src/core/app.js', scope).href;
const audioURL = new URL('assets/audio/tr/example.mp3', scope).href;
const modelURL = new URL('assets/models/ege9_lite.glb', scope).href;
const previewURL = new URL('assets/models/ege-campus-preview.webp', scope).href;
const staleURL = new URL('assets/audio/tr/stale.mp3', scope).href;
const hash = body => createHash('sha256').update(body).digest('hex');
const sampleMedia = {
  'assets/audio/tr/example.mp3': hash('0123456789'),
  'assets/models/ege9_lite.glb': hash('campus'),
  'assets/audio/tr/stale.mp3': hash('edited')
};
const previousCache = `tymm-fizik:${scope}:old`;
const events = {};
const storage = new Map([[previousCache, new Map()]]);
let release = 'A';
let networkOnline = true;
let missingURL = appURL;
let audioDownloads = 0;
let clientsClaimed = false;

async function fetchFile(input) {
  const url = typeof input === 'string' ? input : input.url;
  if (!networkOnline || url === missingURL) throw new TypeError('Unavailable');
  if (url.endsWith('offline-media.json')) return Response.json(sampleMedia);
  if (url.endsWith('vendor/esm/app.js')) return new Response('import("./chunk-ABCDEF12.js")');
  if (url === modelURL) return new Response('campus');
  if (url.startsWith(`${previewURL}?v=`)) {
    assert.equal(input.cache, 'reload', 'Fetch the revised campus preview outside the stale browser cache');
    return new Response('red preview');
  }
  if (url === staleURL) return new Response(release === 'A' ? 'previous' : 'edited');
  if (url === audioURL) {
    audioDownloads++;
    assert.equal(typeof input, 'string', 'Audio cache misses must request the complete recording');
    return new Response('0123456789', { headers: { 'Content-Type': 'audio/mpeg' } });
  }
  return new Response(release);
}

const caches = {
  async open(name) {
    if (!storage.has(name)) storage.set(name, new Map());
    const files = storage.get(name);
    return {
      async keys() { return Array.from(files.keys(), url => new Request(url)); },
      async add(request) { files.set(request.url, await fetchFile(request)); },
      async match(key) { return files.get(key)?.clone(); },
      async put(key, response) { files.set(key, response.clone()); },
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
function loadWorker(code) {
  vm.runInNewContext(code, { self, caches, URL, Request, Response, crypto, fetch: fetchFile, console });
}
loadWorker(source);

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
for (const path of ['vendor/esm/app.js?v=1', 'vendor/esm/chunk-ABCDEF12.js']) {
  assert.equal((await requestFile(new URL(path, scope).href)).status, 200);
}
for (const path of Object.keys(metafile.inputs)) {
  const response = await requestFile(new URL(path, scope).href);
  assert.equal(response?.status, 200, `Unavailable offline: ${path}`);
}
assert.equal(await (await requestFile(`${appURL}?v=9.20.0`)).text(), 'A');
const cachedRange = await requestFile(audioURL, 'bytes=-3');
assert.equal(cachedRange.status, 206);
assert.equal(cachedRange.headers.get('Content-Range'), 'bytes 7-9/10');
assert.equal(await cachedRange.text(), '789');
assert.equal((await requestFile(audioURL, 'bytes=11-')).status, 416);
assert.equal(audioDownloads, 1);

async function mediaStatus(download) {
  let wait;
  const messages = [];
  events.message({ data: { type: 'offline-media', download }, ports: [{ postMessage(message) { messages.push(message); } }],
    waitUntil(promise) { wait = promise; } });
  await wait;
  assert.equal(messages.at(-1).done, true);
  return Object.fromEntries(messages.filter(m => m.id).map(m => [m.id, m.ready]));
}
assert.deepEqual(await mediaStatus(), { campus: 0, audio: 1 });
networkOnline = true;
assert.deepEqual(await mediaStatus('campus'), { campus: 1, audio: 1 });
assert.equal(await (await requestFile(staleURL)).text(), 'previous');
const oldFetch = events.fetch;
release = 'B';
loadWorker(source.replace(/(const cacheName = .*?)`;/, '$1-next`;'));
missingURL = appURL;
await assert.rejects(runEvent('install'), /Unavailable/);
async function checkRelease(workerFetch, version) {
  for (const path of ['index.html?sim=FIZ.11.3.1', 'css/studio.css?v=2', 'src/core/app.js?v=2']) {
    let pending;
    workerFetch({ request: { url: new URL(path, scope).href, method: 'GET', mode: path.startsWith('index') ? 'navigate' : 'cors' },
      respondWith(promise) { pending = promise; } });
    assert.equal(await (await pending).text(), version, path);
  }
}
await checkRelease(oldFetch, 'A');
networkOnline = false;
await checkRelease(oldFetch, 'A');
networkOnline = true;
missingURL = null;
await runEvent('install');
await runEvent('activate');
networkOnline = false;
await checkRelease(events.fetch, 'B');
assert.equal(await (await requestFile(modelURL)).text(), 'campus');
assert.equal(await (await requestFile(audioURL, 'bytes=2-4')).text(), '234');
assert.equal((await requestFile(staleURL)).status, 0);
assert.deepEqual(await mediaStatus(), { campus: 1, audio: 1 });
networkOnline = true;
assert.deepEqual(await mediaStatus('audio'), { campus: 1, audio: 2 });
assert.equal(await (await requestFile(staleURL)).text(), 'edited');
assert.equal(await (await requestFile(`${previewURL}?v=ege-xx`)).text(), 'red preview');
networkOnline = false;
assert.equal(await (await requestFile(`${previewURL}?v=ege-xx`)).text(), 'red preview');

console.log('Deployment entry, policy hashes, service worker installation and offline audio passed.');
