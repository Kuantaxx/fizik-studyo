import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ALL_SIMS} from '../src/sims/index.js';
import {buildCurriculumPreset as build, CURRICULUM_PRESETS} from '../src/core/sandbox_curriculum_presets.js';
import {
  solveCircuitMNA, circuitMetric, appendMetricSample, photoelectricPlot, fieldDistancePlot,
  heatPreviewPlot, opticalImagePlot, rememberDynamics, rewindDynamics, RESISTANCE_RANGE, SANDBOX_SNAPSHOT_KEYS
} from '../src/core/sandbox_lab.js';
import {validateWorkshopFile} from '../src/core/sandbox_save.js';
import {configureHeat, heatReadouts} from '../src/core/sandbox_heat.js';
import {configureQuantum, createQuantumState, photoelectricSignal} from '../src/core/sandbox_experiments.js';
import {BREAK_MODES, DUELS, discoveryLinkTitle} from '../src/core/home_discovery_core.js';

function near(actual, expected, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected} ± ${tolerance}`);
}

// L01: two parallel loads and 0.5 Ω capacitor ESR. The absolute tolerance is
// 1.1% of the starting voltage, including the fastest initial transient.
for (const fps of [25, 30, 60]) {
  const circuit = build('FİZ.12.2.6-zengin');
  const capacitor = circuit.components[0];
  const tau = (0.5 + 40 * 65 / (40 + 65)) * 680e-6;
  for (let i = 1; i <= fps / 5; i++) {
    const previous = capacitor.vc;
    solveCircuitMNA(circuit, 1 / fps);
    assert.ok(!circuit.solution.fault && capacitor.vc >= 0 && capacitor.vc < previous);
    near(capacitor.vc, 16 * Math.exp(-i / fps / tau), 0.17);
    assert.ok(circuitMetric(circuit).value > 0);
  }
}

// L02, L03: a charged capacitor alone suffices. Voltage history is per component.
const rc = {
  nextId: 8,
  components: [
    { id: 1, type: 'capacitor', x: 252, y: 252, rot: 270, voltage: 0, resistance: 0, closed: true, capacitance: 1000, vc: 16 },
    { id: 2, type: 'resistor', x: 504, y: 154, rot: 0, voltage: 0, resistance: 180, closed: true },
    { id: 3, type: 'voltmeter', x: 504, y: 350, rot: 180, voltage: 0, resistance: 0, closed: true },
  ],
  wires: [
    { id: 4, from: { compId: 1, pin: 'b' }, to: { compId: 2, pin: 'a' } },
    { id: 5, from: { compId: 2, pin: 'b' }, to: { compId: 1, pin: 'a' } },
    { id: 6, from: { compId: 1, pin: 'b' }, to: { compId: 3, pin: 'b' } },
    { id: 7, from: { compId: 1, pin: 'a' }, to: { compId: 3, pin: 'a' } },
  ],
  selectedCompId: 1,
  selectedWireId: null,
};
solveCircuitMNA(rc);
assert.equal(circuitMetric(rc).unit, 'V');
const initial = appendMetricSample([], circuitMetric(rc), 0);
rememberDynamics(rc);
solveCircuitMNA(rc, 0.016);
const history = appendMetricSample(initial, circuitMetric(rc), 0.016);
assert.equal(history[0].value, 16);
assert.ok(history[1].value < history[0].value);
const second = {...rc.components[0], id:rc.nextId++, vc:5};
rc.components.push(second);
rc.selectedCompId = second.id;
solveCircuitMNA(rc);
const other = appendMetricSample(history, circuitMetric(rc), 0.016);
assert.deepEqual(other.map(p => p.value), [5]);
assert.equal(history.length, 2);
const saved = validateWorkshopFile({version:1, tab:'circuit', setup:rc, rows:[...history,...other]}, SANDBOX_SNAPSHOT_KEYS);
assert.deepEqual(saved.rows.map(row => row.componentId), [rc.components[0].id,rc.components[0].id,second.id]);
rc.selectedCompId = rc.components.find(c => c.type === 'voltmeter').id;
assert.ok(Number.isFinite(circuitMetric(rc).value));

// L04: each metal at both sides of its emission threshold, with another tube first.
const quantum = createQuantumState();
configureQuantum(quantum, 'metals');
const [, , light, tube] = quantum.elements;
for (const [metal, work] of Object.entries({sodium:2.28, cesium:2.14, zinc:4.30, platinum:5.65})) {
  tube.metal = metal;
  for (const wavelength of [180, 400, 850]) {
    light.wavelength = wavelength;
    for (const selected of [tube, light]) {
      quantum.selectedId = selected.id;
      const {point, curveFn, title} = photoelectricPlot(quantum);
      assert.ok(title.includes(work.toFixed(2)) && !title.includes('undefined'));
      near(point.x, 299792.458 / wavelength);
      near(point.y, Math.max(0, 1239.84198 / wavelength - work));
      near(point.y, photoelectricSignal(tube, [light]).maxEnergy);
      near(curveFn(point.x), point.y);
    }
  }
}
light.intensity = 0;
assert.equal(photoelectricPlot(quantum).point, null);

// L05: evaluate along the actual probe direction, including zero and superposition.
const fields = {probe:{x:80,y:0}, selectedId:1, items:[]};
for (const item of [{type:'wire',current:0}, {type:'charge_pos',q:0}]) {
  fields.items = [{id:1,x:0,y:0,...item}];
  near(fieldDistancePlot(fields).curveFn(1), 0);
}
fields.items = [{id:1,x:0,y:0,type:'magnet',moment:6,angle:0}];
const magnetic = fieldDistancePlot(fields);
near(magnetic.curveFn(2), 0.15);
near(magnetic.curveFn(4), magnetic.point.y / 8);
assert.ok(Number.isNaN(magnetic.curveFn(0.5)));
fields.items = [0,160].map((x,i) => ({id:i+1,type:'charge_pos',x,y:0,q:5}));
near(fieldDistancePlot(fields).curveFn(2), 0);

// L06, L07: previews agree with actual readings and optics uses an object, never a laser housing.
for (const mode of ['heating','cooling','ice','exchange']) {
  const state = configureHeat({},mode);
  const plot = heatPreviewPlot(state);
  near(plot.point.y, state.tempA);
  for (const t of [0,10,90]) near(plot.curveFn(t), heatReadouts({...state,t})[0].value);
}
const optics = {selectedId:2, elements:[{id:1,type:'laser3',x:175},{id:2,type:'convex',x:450,f:125}]};
assert.equal(opticalImagePlot(optics).point, null);
optics.elements.push({id:3,type:'object',x:200});
near(opticalImagePlot(optics).point.y, 2.5);
optics.elements[0].x = 100;
near(opticalImagePlot(optics).point.y, 2.5);
optics.elements[2].x = 325;
assert.equal(opticalImagePlot(optics).point, null);
assert.ok(Number.isNaN(opticalImagePlot(optics).curveFn(1.25)));

// L08: rewind restores initial conditions, respecting edits to unrelated parameters.
rewindDynamics(rc);
assert.equal(rc.components[0].vc, 16);
solveCircuitMNA(rc, 0.016);
near(rc.components[0].vc, history[1].value);
const waves = {t:0, sources:[{x:20,y:40,vx:5,vy:-6,amp:1}], probe:{history:[1]}};
rememberDynamics(waves);
Object.assign(waves.sources[0], {x:400,y:200,vx:-5,vy:6,amp:2});
waves.t = 5;
rememberDynamics(waves);
rewindDynamics(waves);
assert.deepEqual(waves.sources[0], {x:20,y:40,vx:5,vy:-6,amp:2});
assert.equal(waves.t, 0);
assert.deepEqual(waves.probe.history, []);

// L09: labels follow live catalogue names, and the chosen links are relevant.
const sims = new Map(ALL_SIMS.map(s => [s.code,s]));
for (const item of [...BREAK_MODES,...DUELS]) {
  assert.equal(discoveryLinkTitle(() => ALL_SIMS, item.simCode), sims.get(item.simCode).title);
}
assert.equal(BREAK_MODES.find(m => m.id === 'big-planck').simCode, 'FİZ.12.3.4');
assert.equal(DUELS.find(m => m.id === 'atom').simCode, 'FİZ.12.4.7');
assert.equal(DUELS.find(m => m.id === 'orbits').simCode, 'FİZ.12.1.6');

// L10: inspect even private station lists in the lazy-loaded city modules.
for (const name of ['home_city_webgl','city_webgl/sandbox_lab_3d','city_webgl/tua_mission_center_3d','city_webgl/ty100_pavilion_3d']) {
  const source = readFileSync(new URL(`../src/core/${name}.js`,import.meta.url),'utf8');
  const lists = [...source.matchAll(/simCodes:\s*\[([^\]]+)\]/g)];
  assert.ok(lists.length > 0, name);
  for (const [,list] of lists) {
    const codes = list.match(/FİZ\.[^'"\s,]+/g);
    assert.equal(codes.length, new Set(codes).size, list);
    for (const code of codes) assert.ok(sims.has(code), `${name}: ${code}`);
  }
}

// L11: every preset resistor and bulb is reachable by the inspector.
const [min,max,step] = RESISTANCE_RANGE;
for (const {id,tab} of CURRICULUM_PRESETS) {
  if (tab !== 'circuit') continue;
  for (const item of build(id).components.filter(c => ['resistor','bulb'].includes(c.type))) {
    assert.ok(item.resistance >= min && item.resistance <= max && (item.resistance-min)%step === 0, id);
  }
}

// L12: current-source compliance fault, discharging capacitor power, optics mirror/lens symmetry, pulley ref cleanup.
{
  const blownLoop = {
    components: [
      { id: 1, type: 'current', current: 5 },
      { id: 2, type: 'fuse', rating: 1, blown: false },
      { id: 3, type: 'resistor', resistance: 2 }
    ],
    wires: [
      { id: 1, from: { compId: 1, pin: 'b' }, to: { compId: 2, pin: 'a' } },
      { id: 2, from: { compId: 2, pin: 'b' }, to: { compId: 3, pin: 'a' } },
      { id: 3, from: { compId: 3, pin: 'b' }, to: { compId: 1, pin: 'a' } }
    ]
  };
  solveCircuitMNA(blownLoop, 0.016);
  assert.equal(blownLoop.solution.fault, true);

  const disLoop = {
    components: [
      { id: 1, type: 'capacitor', capacitance: 1000, vc: 10 },
      { id: 2, type: 'resistor', resistance: 10 }
    ],
    wires: [
      { id: 1, from: { compId: 1, pin: 'a' }, to: { compId: 2, pin: 'a' } },
      { id: 2, from: { compId: 1, pin: 'b' }, to: { compId: 2, pin: 'b' } }
    ]
  };
  solveCircuitMNA(disLoop, 0.016);
  assert.ok(disLoop.solution.totalPower > 0.1);

  const lensRight = { selectedId: 1, elements: [{ id: 1, type: 'convex', x: 400, f: 100 }, { id: 2, type: 'object', x: 600 }] };
  assert.ok(opticalImagePlot(lensRight).point !== null);
  const mirrorBack = { selectedId: 1, elements: [{ id: 1, type: 'mirror_concave', x: 400, f: 100 }, { id: 2, type: 'object', x: 600 }] };
  assert.equal(opticalImagePlot(mirrorBack).point, null);

  const { validateWorkshopFile } = await import('../src/core/sandbox_save.js');
  const parsed = validateWorkshopFile({
    version: 1,
    tab: 'mechanics',
    setup: {
      nextId: 5, muFloor: 0.2,
      blocks: [{ id: 1, x: 200, y: 300, initX: 200, initY: 300, vx: 0, vy: 0, ax: 0, ay: 0, mass: 2, size: 40, color: '#3b82f6', trail: [] }],
      springs: [], forces: [],
      pulleys: [{ id: 2, x: 400, y: 100, radius: 18, ropeLen: 200, blockAId: 999, blockBId: 888 }]
    }
  }, { mechanics: ['nextId', 'muFloor', 'blocks', 'springs', 'forces', 'pulleys'] });
  assert.equal(parsed.setup.pulleys[0].blockAId, null);
  assert.equal(parsed.setup.pulleys[0].blockBId, null);
}

console.log('Laboratory, discovery and city regressions L01–L12 passed.');
