/**
 * Attach the grade-specific 3D rig when an experiment does not provide its own.
 */
import { createSupplementaryRig3D } from './rigs3d_supplementary.js';
import { createEnrichmentRig3D } from './rigs3d_enrichment.js';
import { createGrade9Rig3D } from './rigs3d_g9.js';
import { createGrade10Rig3D } from './rigs3d_g10.js';
import { createGrade11Rig3D } from './rigs3d_g11.js';
import { createGrade12Rig3D } from './rigs3d_g12.js';

// These rigs still share the kinematics apparatus in the grade 10 rig module.
const sharedKinematicsRigs = new Set([
  'FİZ.11.1.1', 'FİZ.11.1.1-vakum', 'FİZ.11.1.2', 'FİZ.11.1.2-dusey', 'FİZ.11.1.8'
]);

export function attachDefault3DRig(sim) {
  if (!sim) return sim;
  if (typeof sim.setup3D === 'function' || typeof sim.render3D === 'function') {
    sim.supports3D = true;
    return sim;
  }

  const customRig = createSupplementaryRig3D(sim) || createEnrichmentRig3D(sim);
  if (customRig) {
    sim.supports3D = true;
    sim.setup3D = (vp, state) => customRig.setup3D(vp, state);
    sim.update3D = (vp, ctx, state, dt) => customRig.update3D(vp, ctx, state, dt);
    sim.render3D = (vp, ctx, state, dt) => customRig.render3D(vp, ctx, state, dt);
    return sim;
  }

  if (sim.supports3D === false) return sim;

  const g = Number(sim.grade);
  const rig = g === 9
    ? createGrade9Rig3D(sim)
    : (g === 10 || sharedKinematicsRigs.has(sim.code))
      ? createGrade10Rig3D(sim)
      : g === 11
        ? createGrade11Rig3D(sim)
        : createGrade12Rig3D(sim);

  if (!rig) return sim;
  sim.supports3D = true;
  sim.setup3D = (vp, state) => rig.setup3D(vp, state);
  sim.update3D = (vp, ctx, state, dt) => rig.update3D(vp, ctx, state, dt);
  sim.render3D = (vp, ctx, state, dt) => rig.render3D(vp, ctx, state, dt);
  return sim;
}
