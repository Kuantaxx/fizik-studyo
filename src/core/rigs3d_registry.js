/**
 * Attach the grade-specific 3D rig when an experiment does not provide its own,
 * and mount a uniform compact benchtop telemetry console whenever a rig omits one.
 */
import { buildStudioScene } from './studio_scenes.js';
import { createStudioRig } from './rigs3d_studio.js';
import { createSupplementaryRig3D } from './rigs3d_supplementary.js';
import { createEnrichmentRig3D } from './rigs3d_enrichment.js';
import { createTymmSupportRig3D } from './rigs3d_tymm_support.js';
import { createTymmEnrichmentRig3DA } from './rigs3d_tymm_enrichment_a.js';
import { createTymmEnrichmentRig3DB } from './rigs3d_tymm_enrichment_b.js';
import { createGrade9Rig3D } from './rigs3d_g9.js';
import { createGrade10Rig3D } from './rigs3d_g10.js';
import { createGrade11Rig3D } from './rigs3d_g11.js';
import { createGrade12Rig3D } from './rigs3d_g12.js';
import { attachStudioTelemetryIfMissing, attachStudioEnvironmentIfMissing } from './rigs3d_helpers.js';

// These rigs still share the kinematics apparatus in the grade 10 rig module.
const sharedKinematicsRigs = new Set([
  'FİZ.11.1.1', 'FİZ.11.1.1-vakum', 'FİZ.11.1.2', 'FİZ.11.1.2-dusey', 'FİZ.11.1.8'
]);

const WRAPPED_3D = Symbol('studioTelemetryWrapped3D');
const animationByRig = new WeakMap();
const telemetryByViewport = new WeakMap();

function wrapWithStudioTelemetry(sim, setupFn, updateFn, renderFn) {
  if (typeof setupFn !== 'function') return;
  if (setupFn[WRAPPED_3D]) return;
  const wrappedSetup = function wrappedSetup3D(vp, state) {
    const ctx = setupFn.call(this, vp, state);
    if (vp && typeof vp === 'object') {
      const animate = buildStudioScene(sim,vp,ctx);
      if (animate) { animationByRig.set(ctx,animate); animate(state); }
      const consoleObj = attachStudioTelemetryIfMissing(sim, vp, ctx, state);
      attachStudioEnvironmentIfMissing(sim, vp, ctx);
      if (consoleObj) telemetryByViewport.set(vp, consoleObj);
      else telemetryByViewport.delete(vp);
    }
    return ctx;
  };
  wrappedSetup[WRAPPED_3D] = true;
  sim.setup3D = wrappedSetup;

  if (typeof updateFn === 'function') {
    sim.update3D = function wrappedUpdate3D(vp, ctx, state, dt) {
      const res = updateFn.call(this, vp, ctx, state, dt);
      animationByRig.get(ctx)?.(state);
      telemetryByViewport.get(vp)?.update(state);
      return res;
    };
  }
  if (typeof renderFn === 'function') {
    sim.render3D = function wrappedRender3D(vp, ctx, state, dt) {
      const res = renderFn.call(this, vp, ctx, state, dt);
      animationByRig.get(ctx)?.(state);
      telemetryByViewport.get(vp)?.update(state);
      return res;
    };
  }
}

export function attachDefault3DRig(sim) {
  if (!sim) return sim;
  if (typeof sim.setup3D === 'function' || typeof sim.render3D === 'function') {
    sim.supports3D = true;
    wrapWithStudioTelemetry(sim, sim.setup3D, sim.update3D, sim.render3D);
    return sim;
  }

  const customRig = createStudioRig(sim)
    || createSupplementaryRig3D(sim)
    || createEnrichmentRig3D(sim)
    || createTymmSupportRig3D(sim)
    || createTymmEnrichmentRig3DA(sim)
    || createTymmEnrichmentRig3DB(sim);
  if (customRig) {
    sim.supports3D = true;
    wrapWithStudioTelemetry(
      sim,
      (vp, state) => customRig.setup3D(vp, state),
      customRig.update3D ? (vp, ctx, state, dt) => customRig.update3D(vp, ctx, state, dt) : undefined,
      customRig.render3D ? (vp, ctx, state, dt) => customRig.render3D(vp, ctx, state, dt) : undefined
    );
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
  wrapWithStudioTelemetry(
    sim,
    (vp, state) => rig.setup3D(vp, state),
    rig.update3D ? (vp, ctx, state, dt) => rig.update3D(vp, ctx, state, dt) : undefined,
    rig.render3D ? (vp, ctx, state, dt) => rig.render3D(vp, ctx, state, dt) : undefined
  );
  return sim;
}
