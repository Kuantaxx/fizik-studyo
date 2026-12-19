import { GRADE10_KINEMATICS } from './kinematics.js';
import { GRADE10_ENERGY } from './energy.js';
import { GRADE10_ELECTRICITY } from './electricity.js';
import { GRADE10_WAVES } from './waves.js';
import { GRADE10_EXTRA_TYMM } from './extra_tymm.js';
import { WAVE_MEDIA_SIM } from './wave_media.js';
import { GRADE10_EXTRA_SIMS } from './extra_simulations.js';
import { GRADE10_CURRICULUM_ADDITIONS } from './curriculum_additions.js';
import { GRADE10_ENRICHMENT_SIMS } from './enrichment_tymm.js';
import { GRADE10_ENRICHMENT_EXTRA_SIMS } from './enrichment_tymm_extra.js';
import { GRADE10_SUPPORT_SIMS } from './support_tymm.js';
import { G10_EXPANSION_SIMS } from '../curriculum_expansion_part1.js';

const TYMM_G10_EXTRA_OUTCOMES = {
  'FİZ.10.1.3-fren': 'FİZ.10.1.3',
  'FİZ.10.3.3-direnc': 'FİZ.10.3.3',
  'FİZ.10.3.4-lamba': 'FİZ.10.3.4',
  'FİZ.10.4.4-girisim': 'FİZ.10.4.4',
  'FİZ.10.4.6-ses': 'FİZ.10.4.6'
};

export const GRADE10_SIMS = [
  ...GRADE10_KINEMATICS.filter(sim => sim.grade === 10),
  ...GRADE10_ENERGY,
  ...GRADE10_ELECTRICITY,
  ...GRADE10_WAVES,
  ...GRADE10_EXTRA_TYMM.filter(sim => sim.grade === 10),
  WAVE_MEDIA_SIM,
  ...GRADE10_EXTRA_SIMS
    .filter(sim => Object.hasOwn(TYMM_G10_EXTRA_OUTCOMES, sim.code))
    .map(sim => ({ ...sim, outcomeCode: TYMM_G10_EXTRA_OUTCOMES[sim.code], supplementary: true })),
  ...GRADE10_CURRICULUM_ADDITIONS.filter(sim => sim.code === 'FİZ.10.3.4-olcum'),
  ...G10_EXPANSION_SIMS,
  ...GRADE10_ENRICHMENT_SIMS.filter(sim => sim.grade === 10),
  ...GRADE10_ENRICHMENT_EXTRA_SIMS,
  ...GRADE10_SUPPORT_SIMS
];
