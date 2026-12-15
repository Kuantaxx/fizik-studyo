import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { ALL_SIMS } from '../src/sims/index.js';
import { RECORDED_LESSONS } from '../src/core/recorded_lessons.js';
import { buildExperimentScript, createTurkishNarratorController, recordingSlug, splitIntoChunks, toSpokenTurkish } from '../src/core/turkish_narrator.js';
import { syncOfflineMedia } from '../scripts/offline_media.mjs';

// D01. Every lesson has a complete script, including when no audio is installed.
const read = path => readFileSync(path, 'utf8');
assert.deepEqual(syncOfflineMedia('.', true), []);
const manifest = JSON.parse(execFileSync(process.execPath, ['scripts/narration_manifest.mjs']));
assert.equal(manifest.length, ALL_SIMS.length);
assert.equal(new Set(manifest.map(item => item.file)).size, ALL_SIMS.length);
for (const sim of ALL_SIMS) {
  const slug = recordingSlug(sim.code);
  const text = toSpokenTurkish(buildExperimentScript(sim));
  assert.equal(manifest.find(item => item.file === slug + '.mp3')?.text, text);
  for (const [folder, slugs] of Object.entries(RECORDED_LESSONS)) {
    assert.equal(slugs.includes(slug), existsSync('assets/audio/' + folder + '/' + slug + '.mp3'));
  }
  for (const limit of [190, 650]) {
    const parts = splitIntoChunks(text, limit);
    assert.ok(parts.every(part => part.length && part.length <= limit), sim.code);
    assert.equal(parts.join(' '), text, sim.code);
  }
}

const calls = [], spoken = [];
let pending = false, endpointAvailable = true, failStatic = true;
globalThis.fetch = async () => Response.json({ ok: endpointAvailable });
globalThis.speechSynthesis = { cancel() {}, speak(item) { spoken.push(item.text); } };
globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
globalThis.Audio = class {
  play() {
    calls.push(this);
    if (pending) return new Promise((_, reject) => { this.abort = reject; });
    if (failStatic && this.src.endsWith('.mp3')) return Promise.reject(Error('Missing'));
    return Promise.resolve();
  }
  pause() { this.abort?.(Error('Stopped')); }
};
let sim = ALL_SIMS.find(item => item.code === 'FİZ.9.2.4-zengin');
const controller = () => createTurkishNarratorController({ getActiveSim: () => sim });
const narrator = controller();
assert.ok(await narrator.narrateExperiment());
const chunks = [];
while (calls.length) {
  const item = calls.shift();
  if (item.src.endsWith('.mp3')) continue;
  chunks.push(new URL(item.src, 'http://localhost').searchParams.get('text'));
  assert.ok(chunks.length < 20);
  item.onended();
  await new Promise(resolve => setImmediate(resolve));
}
assert.ok(chunks.some(chunk => chunk.includes('180 derece')));
assert.equal(chunks.join(' '), toSpokenTurkish(buildExperimentScript(sim)));
assert.ok(chunks.length > 1);

// D02. Cancel, close, and rapid replacement must not play a stale fallback.
sim = ALL_SIMS[0];
failStatic = false;
pending = true;
for (const action of ['stop', 'close']) {
  const starting = narrator.narrateExperiment();
  narrator[action]();
  assert.equal(await starting, false);
}
const stale = narrator.narrateExperiment();
pending = false;
const current = narrator.narrateExperiment();
assert.equal(await stale, false);
assert.equal(await current, true);
calls.at(-1).onended();
narrator.destroy();
assert.deepEqual(spoken, []);
endpointAvailable = false;
failStatic = true;
const fallback = controller();
assert.equal(await fallback.narrateExperiment(), true);
assert.equal(spoken.length, 1);
fallback.destroy();

// D03 and D04 are exercised by verify_deployment.mjs.
// D05. Check the delivered module graph and the CI check for untracked outputs.
assert.match(read('.github/workflows/tests.yml'), /test -z .*git status --porcelain --untracked-files=all/);
const visited = new Set();
function checkModule(file) {
  if (visited.has(file)) return;
  visited.add(file);
  const code = read('vendor/esm/' + file);
  for (const [, child] of code.matchAll(/(?:from\s*|import\s*\(?\s*)["']\.\/([a-z0-9_]+-[A-Z0-9]{8}\.js)["']/g)) {
    checkModule(child);
  }
}
checkModule('app.js');
assert.ok(visited.size > 1);

// D06. Verify catalogue size wherever a total is advertised.
assert.ok(read('README.md').includes(ALL_SIMS.length + ' etkileşimli deney'));
for (const path of ['manifest.webmanifest', 'README.md', 'scripts/build_pardus.py',
  'packaging/pardus/README.pardus.txt', 'packaging/pardus/tymm-fizik-laboratuvari.desktop']) {
  assert.doesNotMatch(read(path), /\b(?:126|148) (?:deney|etkile)/i, path);
}

// D07. No LAN required.
execFileSync('python3', ['-B', '-c', `
import runpy
from unittest.mock import patch
m = runpy.run_path('packaging/pardus/launcher.py')
with patch('socket.socket') as sock:
    for host in ('::1', '2001:db8::1', '127.0.0.1', '0.0.0.0', '224.0.0.1', '255.255.255.255'):
        try:
            m['detect_lan_ip'](host)
        except ValueError:
            continue
        raise AssertionError(host)
    assert m['detect_lan_ip']('192.168.1.9') == '192.168.1.9'
    sock.return_value.__enter__.return_value.bind.assert_called_once_with(('192.168.1.9', 0))
`]);

// D08. Narrator micro-unit pronunciation, full-step scripts, and launcher security headers.
assert.match(toSpokenTurkish('Kuvvet: 25 µN, Alan: 12 μT'), /mikronewton.*mikrotesla/);
const sampleWithThreeSteps = ALL_SIMS.find(s => Array.isArray(s.steps) && s.steps.length >= 3 && !s.guide);
assert.ok(sampleWithThreeSteps && buildExperimentScript(sampleWithThreeSteps).includes(sampleWithThreeSteps.steps[2]));
const pardusLauncher = read('packaging/pardus/launcher.py');
assert.match(pardusLauncher, /X-Frame-Options',\s*'SAMEORIGIN'/);
assert.doesNotMatch(pardusLauncher, /script-src 'self' 'unsafe-inline'/);
const macLauncher = read('Fizik-Stüdyo.command');
assert.match(macLauncher, /raw_path\.startswith\('\/\/'\)/);

// D09. Pardus ETAP 19/23 packaging & FATİH Faz 1/2/3 launcher hardware profile checks.
const buildPardusSrc = read('scripts/build_pardus.py');
assert.match(buildPardusSrc, /Depends: python3 \(>= 3\.7\)/, 'ETAP 19 requires Python 3.7 compatibility');
assert.match(buildPardusSrc, /\/etc\/skel\/Masaüstü/, 'ETAP postinst must deploy /etc/skel/Masaüstü shortcut');
assert.match(read('packaging/pardus/tymm-fizik-laboratuvari.desktop'), /X-Pardus-ETAP=true/);
execFileSync('python3', ['-B', '-c', `
import runpy, tempfile
from pathlib import Path
m = runpy.run_path('packaging/pardus/launcher.py')
faz1 = m['detect_board_tier']('faz1')
assert faz1['tier'] == 'faz1' and faz1['quality'] == 'board' and faz1['low_ram'] is True
faz2 = m['detect_board_tier']('faz2')
assert faz2['tier'] == 'faz2' and faz2['quality'] == 'balanced' and faz2['low_ram'] is False
faz3 = m['detect_board_tier']('faz3')
assert faz3['tier'] == 'faz3' and faz3['quality'] == 'balanced'
url = m['build_launch_url']('http://127.0.0.1:8080/', True, faz1)
assert 'etap=1' in url and 'tier=faz1' in url and 'quality=board' in url
with tempfile.TemporaryDirectory() as td:
    import os
    os.environ['XDG_DATA_HOME'] = td
    prof = m['get_firefox_profile_dir'](True)
    user_js = (Path(prof) / 'user.js').read_text(encoding='utf-8')
    assert 'media.autoplay.default' in user_js
    assert 'browser.gesture.swipe.left' in user_js
    assert 'webgl.force-enabled' in user_js
`]);

console.log('Distribution checks passed for ' + manifest.length + ' lesson scripts, cancellation, packaging and LAN.');
