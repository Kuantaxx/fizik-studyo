import assert from 'node:assert/strict';
import { transmissionLine, periscopeRay, sphericalMirrorSurface, apparentDepthState } from '../src/core/math.js';

function allFinite(value, path = 'root') {
  if (typeof value === 'number') {
    assert.ok(!Number.isNaN(value), `NaN at ${path}`);
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) allFinite(v, `${path}.${k}`);
  }
}

allFinite(transmissionLine(1000, 0, 5), 'transmissionLine(V=0)');
allFinite(periscopeRay(0, 1, 0), 'periscopeRay(alpha=0)');
allFinite(periscopeRay(Math.PI / 8, 1, 0), 'periscopeRay(alpha=pi/8)');
allFinite(sphericalMirrorSurface(0.5, 5), 'sphericalMirrorSurface(|h|>2f)');
allFinite(apparentDepthState(0, 1, 1.33), 'apparentDepthState(depth=0)');

console.log('P0 regressions passed: math NaN guards.');
