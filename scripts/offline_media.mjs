import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

export function syncOfflineMedia(root, checkOnly) {
  const media = {};
  let audioBytes = 0;
  const recordings = { tr: [], 'tr-ahmet': [] };
  for (const dir of ['audio', 'campus', 'doppler', 'exhibits', 'models', 'scientists/portraits', 'sim-sprites', 'ty100']) {
    const base = join(root, 'assets', dir);
    if (!existsSync(base)) continue;
    for (const file of readdirSync(base, { recursive: true }).sort()) {
      if (!/\.(mp3|glb|ktx2|jpe?g|png|webp|bin)$/i.test(file)) continue;
      const relative = file.replaceAll('\\', '/');
      const bytes = readFileSync(join(base, file));
      media[`assets/${dir}/${relative}`] = createHash('sha256').update(bytes).digest('hex');
      if (file.endsWith('.mp3')) audioBytes += bytes.length;
      const lesson = /^(tr|tr-ahmet)\/(fiz-[\w-]+)\.mp3$/.exec(relative);
      if (dir === 'audio' && lesson) recordings[lesson[1]].push(lesson[2]);
    }
  }
  // Match both script and MP3 bytes before enabling a recording for students.
  const scripts = (args = []) => JSON.parse(execFileSync(process.execPath,
    ['scripts/narration_manifest.mjs', ...args], { cwd: root }));
  const lessons = scripts();
  const revisions = {};
  const guideMotion = {};
  function matchingRecordings(dir, items) {
    const path = join(root, 'assets/audio', dir, 'manifest.json');
    const transcripts = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : [];
    const recorded = new Map(transcripts.map(item => [item.file, item]));
    const voice = dir === 'tr-ahmet' ? 'tr-TR-AhmetNeural' : 'tr-TR-EmelNeural';
    return items.filter(item => {
      const track = recorded.get(item.file);
      const hash = media[`assets/audio/${dir}/${item.file}`];
      const expectedVoice = dir === 'ekin' && item.dialogue ? 'en-US-AvaMultilingualNeural' : voice;
      if (!hash || track?.voice !== expectedVoice || track.text !== item.text || track.sha256 !== hash) return false;
      if (item.dialogue?.length !== track.dialogue?.length) return false;
      if (item.dialogue?.some((line, i) =>
        track.dialogue[i].speaker !== line.speaker || track.dialogue[i].text !== line.text)) return false;
      if (dir === 'ekin' && track.motion) guideMotion[item.slug] = track.motion;
      revisions[`${dir}/${item.slug}`] = hash.slice(0, 12);
      return true;
    }).map(item => item.slug);
  }
  const current = Object.fromEntries(Object.keys(recordings).map(dir => [dir, matchingRecordings(dir, lessons)]));
  matchingRecordings('ekin', scripts(['--ekin']));
  const files = {
    'assets/offline-media.json': JSON.stringify(media, null, 2) + '\n',
    'src/core/recorded_lessons.js': '// Generated from assets/audio by scripts/offline_media.mjs.\n' +
      'export const RECORDED_LESSONS = ' + JSON.stringify(recordings, null, 2) + ';\n' +
      'export const CURRENT_LESSONS = ' + JSON.stringify(current, null, 2) + ';\n' +
      'export const AUDIO_REVISIONS = ' + JSON.stringify(revisions, null, 2) + ';\n' +
      'export const GUIDE_MOTION = ' + JSON.stringify(guideMotion, null, 2) + ';\n' +
      'export const AUDIO_PACK_MB = ' + Math.ceil(audioBytes / 1e6) + ';\n'
  };
  const changed = [];
  for (const [name, content] of Object.entries(files)) {
    const path = join(root, name);
    if (existsSync(path) && readFileSync(path, 'utf8') === content) continue;
    changed.push(name);
    if (!checkOnly) writeFileSync(path, content);
  }
  return changed;
}
