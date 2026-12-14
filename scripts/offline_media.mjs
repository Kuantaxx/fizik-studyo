import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function syncOfflineMedia(root, checkOnly) {
  const media = {};
  const recordings = { tr: [], 'tr-ahmet': [] };
  for (const dir of ['audio', 'models', 'scientists/portraits', 'ty100']) {
    const base = join(root, 'assets', dir);
    for (const file of readdirSync(base, { recursive: true }).sort()) {
      if (!/\.(mp3|glb|ktx2|jpe?g|png|webp)$/i.test(file)) continue;
      const relative = file.replaceAll('\\', '/');
      const bytes = readFileSync(join(base, file));
      media[`assets/${dir}/${relative}`] = createHash('sha256').update(bytes).digest('hex');
      const lesson = /^(tr|tr-ahmet)\/(fiz-[\w-]+)\.mp3$/.exec(relative);
      if (dir === 'audio' && lesson) recordings[lesson[1]].push(lesson[2]);
    }
  }
  const files = {
    'assets/offline-media.json': JSON.stringify(media, null, 2) + '\n',
    'src/core/recorded_lessons.js': '// Generated from assets/audio by scripts/offline_media.mjs.\n' +
      'export const RECORDED_LESSONS = ' + JSON.stringify(recordings, null, 2) + ';\n'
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
