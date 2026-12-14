// Emit the current lesson scripts without contacting a speech service.
import { ALL_SIMS } from '../src/sims/index.js';
import { buildExperimentScript, recordingSlug, toSpokenTurkish } from '../src/core/turkish_narrator.js';

const recordings = ALL_SIMS.map(sim => {
  const slug = recordingSlug(sim.code);
  return { code: sim.code, title: sim.title, slug, file: slug + '.mp3', text: toSpokenTurkish(buildExperimentScript(sim)) };
});
process.stdout.write(JSON.stringify(recordings, null, 2) + '\n');
