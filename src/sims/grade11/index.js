/**
 * TYMM Fizik Laboratuvarı v2 — 11. Sınıf Simülasyon Havuzu
 */
import { GRADE11_DYNAMICS } from './dynamics.js';
import { GRADE11_CIRCULAR_EXTRA } from './circular_motion.js';
import { GRADE11_EXTRA_SIMS } from './extra_simulations.js';
import { GRADE11_EM } from './electromagnetism.js';
import { GRADE11_OPTICS } from './optics.js';
import { GRADE11_EXTRA_A } from './extra_tymm_a.js';
import { GRADE11_EXTRA_B } from './extra_tymm_b.js';
import { GRADE11_PROJECTILES, TERMINAL_SPEED_SIM } from './projectiles.js';
import { GRADE10_KINEMATICS } from '../grade10/kinematics.js';
import { GRADE10_EXTRA_TYMM } from '../grade10/extra_tymm.js';
import { GRADE10_ENRICHMENT_SIMS } from '../grade10/enrichment_tymm.js';
import { GRADE11_ENRICHMENT_SIMS } from './enrichment_tymm.js';
import { GRADE11_ENRICHMENT_EXTRA_SIMS } from './enrichment_tymm_extra.js';
import { GRADE11_SUPPORT_SIMS } from './support_tymm.js';
import { GRADE11_SELF_INDUCTION_SHADOW } from './self_induction_shadow.js';
import { G11_EXPANSION_SIMS } from '../curriculum_expansion_part1.js';

export { GRADE11_EXTRA_A, GRADE11_EXTRA_B };

const TYMM_G11_CIRCULAR_OUTCOMES = {
  'FİZ.11.1.10-yatay': 'FİZ.11.1.10',
  'FİZ.11.1.9-konik': 'FİZ.11.1.9',
  'FİZ.11.1.9-silindir': 'FİZ.11.1.9'
};

const TYMM_G11_EXTRA_OUTCOMES = {
  'FİZ.11.1.5-asansor': 'FİZ.11.1.5',
  'FİZ.11.2.8-paralel': 'FİZ.11.2.8',
  'FİZ.11.2.11-ray': 'FİZ.11.2.11',
  'FİZ.11.2.13-iletim': 'FİZ.11.2.13',
  'FİZ.11.3.10-goz': 'FİZ.11.3.10'
};

export const GRADE11_SIMS = [
  ...GRADE10_KINEMATICS.filter(sim => sim.grade === 11),
  ...GRADE10_EXTRA_TYMM.filter(sim => sim.grade === 11),
  ...GRADE11_PROJECTILES,
  TERMINAL_SPEED_SIM,
  ...GRADE11_DYNAMICS,
  ...GRADE11_CIRCULAR_EXTRA
    .filter(sim => Object.hasOwn(TYMM_G11_CIRCULAR_OUTCOMES, sim.code))
    .map(sim => ({ ...sim, outcomeCode: TYMM_G11_CIRCULAR_OUTCOMES[sim.code], supplementary: true })),
  ...GRADE11_EM,
  ...GRADE11_OPTICS,
  ...GRADE11_SELF_INDUCTION_SHADOW,
  ...GRADE11_EXTRA_A,
  ...GRADE11_EXTRA_B,
  ...GRADE11_EXTRA_SIMS
    .filter(sim => Object.hasOwn(TYMM_G11_EXTRA_OUTCOMES, sim.code))
    .map(sim => ({ ...sim, outcomeCode: TYMM_G11_EXTRA_OUTCOMES[sim.code], supplementary: true })),
  ...G11_EXPANSION_SIMS,
  ...GRADE10_ENRICHMENT_SIMS.filter(sim => sim.grade === 11),
  ...GRADE11_ENRICHMENT_SIMS,
  ...GRADE11_ENRICHMENT_EXTRA_SIMS,
  ...GRADE11_SUPPORT_SIMS
];
