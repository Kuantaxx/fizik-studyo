/**
 * 12. Sınıf TYMM Fizik Simülasyon Havuzu
 */
import { GRADE12_MECHANICS } from './mechanics.js';
import { GRADE12_SHM } from './shm.js';
import { GRADE12_WAVES_EM } from './waves_em.js';
import { GRADE12_MODERN } from './modern.js';
import { GRADE12_EXTRA_TYMM } from './extra_tymm.js';
import { GRADE12_EXTRA_SIMS } from './extra_simulations.js';
import { GRADE12_ENRICHMENT_SIMS } from './enrichment_tymm.js';
import { GRADE12_ENRICHMENT_EXTRA_SIMS } from './enrichment_tymm_extra.js';
import { GRADE12_SUPPORT_SIMS } from './support_tymm.js';
import { GRADE12_RUTHERFORD_SCATTERING } from './rutherford_scattering.js';
import { G12_EXPANSION_SIMS } from '../curriculum_expansion_part2.js';

const TYMM_G12_EXTRA_OUTCOMES = {
  'FİZ.12.4.8-radyoaktivite': 'FİZ.12.4.8'
};

export const GRADE12_SIMS = [
  ...GRADE12_MECHANICS,
  ...GRADE12_SHM,
  ...GRADE12_WAVES_EM,
  ...GRADE12_MODERN,
  ...GRADE12_RUTHERFORD_SCATTERING,
  ...GRADE12_EXTRA_TYMM,
  ...GRADE12_EXTRA_SIMS
    .filter(sim => Object.hasOwn(TYMM_G12_EXTRA_OUTCOMES, sim.code))
    .map(sim => ({ ...sim, outcomeCode: TYMM_G12_EXTRA_OUTCOMES[sim.code], supplementary: true })),
  ...G12_EXPANSION_SIMS,
  ...GRADE12_ENRICHMENT_SIMS,
  ...GRADE12_ENRICHMENT_EXTRA_SIMS,
  ...GRADE12_SUPPORT_SIMS
];
