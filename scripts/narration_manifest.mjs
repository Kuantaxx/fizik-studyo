// Emit the current lesson scripts without contacting a speech service.
import { EKIN_GRADE_TIPS } from '../src/core/ekin_tips.js';
import { ALL_SIMS } from '../src/sims/index.js';
import { spokenGuideText, buildExperimentScript, recordingSlug, toSpokenTurkish } from '../src/core/turkish_narrator.js';

const recordings = process.argv.includes('--ekin')
  ? Object.entries(EKIN_GRADE_TIPS).map(([code, tip]) => ({
    code, title: tip.speaker, slug: code, file: code + '.mp3', text: spokenGuideText(tip.text),
    dialogue: tip.dialogue?.map(line => ({ speaker: line.speaker, text: spokenGuideText(line.text) }))
  }))
  : ALL_SIMS.map(sim => {
    const slug = recordingSlug(sim.code);
    return { code: sim.code, title: sim.title, slug, file: slug + '.mp3', text: toSpokenTurkish(buildExperimentScript(sim)) };
  });
process.stdout.write(JSON.stringify(recordings, null, 2) + '\n');
