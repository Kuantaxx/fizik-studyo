import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { ALL_SIMS } from '../src/sims/index.js';
import { CURRENT_LESSONS, RECORDED_LESSONS, GUIDE_MOTION } from '../src/core/recorded_lessons.js';
import { buildExperimentScript, createTurkishNarratorController, recordingSlug, splitIntoChunks, toSpokenTurkish } from '../src/core/turkish_narrator.js';
import { lipTrack, lipPose } from '../src/core/home_speech.js';
import { syncOfflineMedia } from '../scripts/offline_media.mjs';

// D01. Every shipped lesson has a matching recording in both voices.
const read = path => readFileSync(path, 'utf8');
assert.deepEqual(syncOfflineMedia('.', true), []);
const manifest = JSON.parse(execFileSync(process.execPath, ['scripts/narration_manifest.mjs']));
assert.equal(manifest.length, ALL_SIMS.length);
assert.equal(new Set(manifest.map(item => item.file)).size, ALL_SIMS.length);
const transcripts = Object.fromEntries(Object.keys(CURRENT_LESSONS).map(folder => [
  folder, new Map(JSON.parse(read('assets/audio/' + folder + '/manifest.json')).map(track => [track.slug, track]))
]));
for (const sim of ALL_SIMS) {
  const slug = recordingSlug(sim.code);
  const text = toSpokenTurkish(buildExperimentScript(sim));
  for (const [folder, slugs] of Object.entries(CURRENT_LESSONS)) {
    assert.ok(slugs.includes(slug), 'Missing current audio ' + folder + '/' + slug);
    const script = transcripts[folder].get(slug);
    assert.equal(script.voice, folder === 'tr' ? 'tr-TR-EmelNeural' : 'tr-TR-AhmetNeural');
    assert.equal(script.text, text, 'Stale audio for ' + slug);
  }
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
    if (failStatic && new URL(this.src, 'http://localhost').pathname.endsWith('.mp3')) return Promise.reject(Error('Missing'));
    return Promise.resolve();
  }
  pause() { this.abort?.(Error('Stopped')); }
};
let sim;
const controller = () => createTurkishNarratorController({ getActiveSim: () => sim });
const narrator = controller();
// Test degree pronunciation separately from a lesson exceeding the 650-character chunk limit.
for (const code of ['FİZ.9.2.6', 'FİZ.12.4.7-rutherford']) {
  sim = ALL_SIMS.find(item => item.code === code);
  assert.ok(await narrator.narrateExperiment());
  const chunks = [];
  while (calls.length) {
    const item = calls.shift();
    if (new URL(item.src, 'http://localhost').pathname.endsWith('.mp3')) continue;
    chunks.push(new URL(item.src, 'http://localhost').searchParams.get('text'));
    assert.ok(chunks.length < 20);
    item.onended();
    await new Promise(resolve => setImmediate(resolve));
  }
  assert.equal(chunks.join(' '), toSpokenTurkish(buildExperimentScript(sim)));
  if (code === 'FİZ.9.2.6') assert.ok(chunks.some(chunk => chunk.includes('180 derece')));
  else assert.ok(chunks.length > 1);
}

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
// Home narration is opt-in and can be interrupted before either audio source starts.
const states = [];
const guide = createTurkishNarratorController({ onPlaybackChange: state => states.push(state) });
assert.deepEqual(states, []);
const tips = JSON.parse(execFileSync(process.execPath, ['scripts/narration_manifest.mjs', '--ekin']));
const { EKIN_GRADE_TIPS } = await import('../src/core/ekin_tips.js');
const homeTracks = JSON.parse(read('assets/audio/ekin/manifest.json'));
assert.deepEqual(homeTracks.filter(item => item.dialogue).map(item => item.code), ['all']);
const welcome = homeTracks.find(item => item.code === 'all');
assert.deepEqual(welcome.dialogue.map(line => line.speaker), ['Ekin', 'FİZ', 'Ekin', 'Ekin']);
assert.equal(welcome.dialogue.map(line => line.text).join(' '), welcome.text);
assert.notEqual(welcome.dialogue[0].voice, welcome.dialogue[1].voice);
assert.equal(welcome.dialogue[0].voice, welcome.dialogue[2].voice);
for (const place of ['Fizik Şehri', 'Uzay Ajansı', 'Bilim Tarihi Müzesi', 'Teknoloji Müzesi']) {
  assert.ok(welcome.dialogue[2].text.includes(place));
}
// Turkish articulation cues must match the shipped transcript and exclude FİZ.
function pose(letter) {
  const track = lipTrack(`_....${letter}...._`);
  return lipPose(track, 85);
}
for (const letter of 'mbp') assert.equal(pose(letter)[1], 0);
for (const letter of 'fv') assert.equal(pose(letter)[1], pose(letter)[3]);
assert.ok(pose('a')[1] > pose('e')[1] && pose('e')[1] > pose('i')[1]);
assert.ok(pose('ü')[0] < pose('i')[0] && pose('u')[0] < pose('o')[0]);
assert.ok(pose('ö')[2] > pose('ı')[2]);
assert.equal(new Set([...'aeıioöuü'].map(c => pose(c).join(','))).size, 8);
for (const { code, text, dialogue } of tips) {
  const { levels, starts, step, cues } = GUIDE_MOTION[code];
  const ekin = dialogue ? dialogue.filter(line => line.speaker === 'Ekin').map(l => l.text).join(' ') : text;
  assert.equal(cues.replace(/[._]/g, ''), ekin.toLocaleLowerCase('tr-TR').replace(/[^a-zçğıöşü]/g, ''));
  assert.ok(Math.abs(cues.length * 20 - levels.length * step) <= step);
  if (dialogue) assert.match(cues.slice(Math.ceil(starts[1]/20), Math.ceil(starts[2]/20)), /^[._]+$/);
  const points = lipTrack(cues);
  for (let i = 1; i < points.length; i++) {
    assert.ok(points[i].time > points[i - 1].time);
    assert.ok(lipPose(points, points[i].time).every(Number.isFinite));
  }
  assert.match(levels, /^[0-9a-f]+$/);
  assert.ok(levels.includes('0') && levels.includes('f'));
  assert.equal(starts.length, EKIN_GRADE_TIPS[code].dialogue?.length ?? 1);
  assert.equal(starts[0], 0);
  assert.ok(starts.every((time, i) => (!i || time > starts[i - 1]) && time < levels.length * step));
  const tip = EKIN_GRADE_TIPS[code];
  await guide.narrateGuide(tip.text, code);
  const track = calls.at(-1);
  assert.ok(new URL(track.src).pathname.endsWith('/assets/audio/ekin/' + code + '.mp3'));
  assert.equal(states.at(-1), 'playing');
  track.onended();
  assert.equal(states.at(-1), 'ended');
  assert.equal(homeTracks.find(item => item.code === code).text, text);
}
const interrupted = guide.narrateGuide('İlk mesaj');
guide.stop(true);
await interrupted;
assert.equal(states.at(-1), 'idle');
assert.deepEqual(spoken, []);
await guide.narrateGuide('11. sınıfta çembersel hareket');
assert.equal(new URL(calls.at(-1).src, 'http://localhost').searchParams.get('text'), 'On birinci sınıfta çembersel hareket');
assert.equal(states.at(-1), 'playing');
guide.togglePause();
assert.equal(states.at(-1), 'paused');
guide.togglePause();
assert.equal(states.at(-1), 'playing');
calls.at(-1).onended();
assert.equal(states.at(-1), 'ended');
guide.destroy();
endpointAvailable = false;
failStatic = true;
const fallback = controller();
assert.equal(await fallback.narrateExperiment(), true);
assert.equal(spoken.length, 1);
await fallback.narrateGuide('9. sınıfta hareket');
assert.equal(spoken.at(-1), 'Dokuzuncu sınıfta hareket');
fallback.destroy();

// D03 and D04 are exercised by verify_deployment.mjs.
// D05. Check the delivered module graph and the CI check for untracked outputs.
if (existsSync('.github/workflows/tests.yml')) {
  assert.match(read('.github/workflows/tests.yml'), /test -z .*git status --porcelain --untracked-files=all/);
}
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
  if (!existsSync(path)) continue;
  for (const [, count] of read(path).matchAll(/\b(\d{3,}) (?:deney|etkile)/gi)) {
    assert.equal(Number(count), ALL_SIMS.length, path);
  }
}

// Android updates must keep increasing when the patch reaches three digits.
execFileSync('python3', ['-B', '-c', `
import runpy
android = runpy.run_path('scripts/build_android.py')
code = android['version_to_code']
assert 94699 < code('9.46.100') < code('9.46.101') < code('9.47.0') < code('10.0.0')
for invalid in ('9.46.1000', '9.1000.0', '9.46.100-beta'):
    try:
        code(invalid)
    except ValueError:
        continue
    raise AssertionError(invalid)
`]);

// D07. No LAN required.
if (existsSync('packaging/pardus/launcher.py')) {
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
}

// D08. Narrator micro-unit pronunciation, full-step scripts, and launcher security headers.
assert.match(toSpokenTurkish('Kuvvet: 25 µN, Alan: 12 μT'), /mikronewton.*mikrotesla/);
for (const [notation, speech] of [
  ['0 J, 12 lm/W', '0 jul, 12 lümen bölü vat'],
  ['9,81 m/s²', '9 virgül sekiz bir metre bölü saniye kare'],
  ['1000 kg/m³', '1000 kilogram bölü metreküp'],
  ['5 N·m, 20 N/m', '5 nüton metre, 20 nüton bölü metre'],
  ['1,6 × 10⁻¹⁹ C', '1 virgül altı çarpı on üzeri eksi 19 kulon'],
  ['3 x 10^8 m/s', '3 çarpı on üzeri 8 metre bölü saniye'],
  ['2 μF, 3 kWh, 5 W/m²', '2 mikrofarad, 3 kilovat saat, 5 vat bölü metrekare'],
  ['-10 °C', 'eksi 10 santigrat derece'],
  ['α, He²⁺, θ₁, μₛ', 'alfa, iki artı yüklü helyum iyonu, teta bir, mü alt se'],
  ['ΔI/Δt ≈ 0', 'akım değişiminin zaman aralığına oranı yaklaşık sıfır'],
  ['E=mc²', 'enerji eşittir kütle çarpı ışık hızının karesi'],
  ['V=I·R', 'gerilim eşittir akım çarpı direnç'],
  ['F=m·a', 'kuvvet eşittir kütle çarpı ivme'],
  ['x-t, v-t, a-t', 'konum zaman, hız zaman, ivme zaman'],
  ['CO₂', 'karbondioksit']
]) assert.equal(toSpokenTurkish(notation), speech, notation);
for (const item of manifest) {
  assert.doesNotMatch(item.text, /[₀-₉⁰¹²³⁴⁺⁻Δαθμ≈<>°=]|\b\d+\s*(?:lm\/W|J|m\/s|kWh)\b/u, item.file);
}
const exhibits = file => JSON.parse(execFileSync(process.execPath, ['scripts/exhibit_narration.mjs', file]));
const museum = exhibits('assets/audio/museum/manifest.json');
assert.match(museum.find(x => x.id === 'einstein').text, /enerji eşittir kütle çarpı ışık hızının karesi/);
assert.match(museum.find(x => x.id === 'ohm').text, /gerilim eşittir akım çarpı direnç/);
const tech = exhibits('assets/audio/ty100/manifest.json');
assert.equal(new Set(tech.map(x => x.id)).size, 18);
assert.match(tech.find(x => x.id === 'hurjet').text, /ses hızının 1 virgül dört katına ve yaklaşık on üç bin yedi yüz metre/);
assert.match(tech.find(x => x.id === 'karapinar').text, /bin üç yüz elli megavat/);
assert.match(tech.find(x => x.id === 'anadolu').text, /le dört yüz/);
const sampleWithThreeSteps = ALL_SIMS.find(s => Array.isArray(s.steps) && s.steps.length >= 3 && !s.guide);
assert.ok(sampleWithThreeSteps && buildExperimentScript(sampleWithThreeSteps).includes(sampleWithThreeSteps.steps[2]));
if (existsSync('packaging/pardus/launcher.py')) {
  const pardusLauncher = read('packaging/pardus/launcher.py');
  assert.match(pardusLauncher, /X-Frame-Options',\s*'SAMEORIGIN'/);
  assert.doesNotMatch(pardusLauncher, /script-src 'self' 'unsafe-inline'/);
}
const macLauncher = read('Fizik-Stüdyo.command');
assert.match(macLauncher, /raw_path\.startswith\('\/\/'\)/);

// D09. Pardus ETAP 19/23 packaging & FATİH Faz 1/2/3 launcher hardware profile checks.
const buildPardusSrc = read('scripts/build_pardus.py');
assert.match(buildPardusSrc, /Depends: python3 \(>= 3\.7\)/, 'ETAP 19 requires Python 3.7 compatibility');
assert.match(buildPardusSrc, /\/etc\/skel\/Masaüstü/, 'ETAP postinst must deploy /etc/skel/Masaüstü shortcut');
if (existsSync('packaging/pardus/tymm-fizik-laboratuvari.desktop')) {
  assert.match(read('packaging/pardus/tymm-fizik-laboratuvari.desktop'), /X-Pardus-ETAP=true/);
}
if (existsSync('packaging/pardus/launcher.py')) {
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
}

console.log('Distribution checks passed for ' + manifest.length + ' lesson scripts, cancellation, packaging and LAN.');
