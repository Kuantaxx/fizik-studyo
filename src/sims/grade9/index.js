/**
 * 9. Sınıf TYMM Fizik Simülasyon Havuzu
 */
import { GRADE9_VECTORS_MOTION } from './vectors_motion.js';
import { GRADE9_FLUIDS } from './fluids.js';
import { GRADE9_HEAT_SCIENCE } from './heat_science.js';
import { GRADE9_EXTRA_TYMM } from './extra_tymm.js';
import { GRADE9_EXTRA_SIMS } from './extra_simulations.js';
import { GRADE9_CURRICULUM_ADDITIONS } from './curriculum_additions.js';

const TYMM_G9_EXTRA_OUTCOMES = {
  'FİZ.9.3.2-uboru': 'FİZ.9.3.2',
  'FİZ.9.3.4-manometre': 'FİZ.9.3.4',
  'FİZ.9.3.5-tasirma': 'FİZ.9.3.5',
  'FİZ.9.3.7-kanat': 'FİZ.9.3.7',
  'FİZ.9.4.4-buzsu': 'FİZ.9.4.4'
};

export const GRADE9_SIMS = [
  ...GRADE9_VECTORS_MOTION,
  ...GRADE9_FLUIDS,
  ...GRADE9_HEAT_SCIENCE,
  ...GRADE9_EXTRA_TYMM,
  ...GRADE9_EXTRA_SIMS
    .filter(sim => Object.hasOwn(TYMM_G9_EXTRA_OUTCOMES, sim.code))
    .map(sim => ({ ...sim, outcomeCode: TYMM_G9_EXTRA_OUTCOMES[sim.code], supplementary: true })),
  ...GRADE9_CURRICULUM_ADDITIONS.filter(sim => sim.code === 'FİZ.9.1.1-yontem')
];
