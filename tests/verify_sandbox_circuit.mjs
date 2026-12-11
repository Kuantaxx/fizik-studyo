import assert from 'node:assert/strict';
import { solveCircuitMNA } from '../src/core/sandbox_lab.js';

function wire(id, a, aPin, b, bPin) {
  return { id, from: { compId: a, pin: aPin }, to: { compId: b, pin: bPin } };
}

function solve(components, wires) {
  const circuit = { components, wires };
  solveCircuitMNA(circuit);
  return circuit.solution;
}

function near(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`);
}

const source = { id: 1, type:'battery', voltage:12 };
const lamp = { id: 2, type:'resistor', resistance:20 };
const series = [wire(1,1,'b',2,'a'), wire(2,2,'b',1,'a')];
const resistorOnly = solve([source, lamp], series);
near(resistorOnly.compResults.get(2).i, .6);
near(resistorOnly.compResults.get(2).dv, -12);
near(resistorOnly.compResults.get(1).signedPower, -7.2);
near(resistorOnly.compResults.get(2).signedPower, 7.2);
near(resistorOnly.wireCurrents.get(1), .6);

const switchLoop = [...series.slice(0,1), wire(3,2,'b',3,'a'), wire(4,3,'b',1,'a')];
const openSwitch = { id:3, type:'switch', closed:false };
const open = solve([source,lamp,openSwitch], switchLoop);
near(open.totalSourceCurrent, 0);
near(open.compResults.get(3).dv, -12);
assert.equal(solve([openSwitch], []).compResults.get(3).dv, null);
const closed = solve([source,lamp,{...openSwitch,closed:true}], switchLoop);
near(closed.totalSourceCurrent, 12/20.01);
near(closed.totalPower, 12*closed.totalSourceCurrent);

const voltmeter = { id:3, type:'voltmeter' };
const reversedMeter = solve([source,lamp,voltmeter],
  [...series, wire(3,2,'a',3,'a'), wire(4,2,'b',3,'b')]);
near(reversedMeter.compResults.get(3).dv, -12);
near(reversedMeter.compResults.get(3).i, 12e-7);
near(reversedMeter.totalSourceCurrent, .6 + 12e-7);

const current = { id:1, type:'current', current:.3 };
const dangling = solve([current,lamp], series.slice(0,1));
assert.equal(dangling.fault, true);
assert.equal(dangling.shortCircuit, false);
assert.equal(dangling.compResults.size, 0);
near(solve([current,lamp], series).compResults.get(2).i, .3);

const shorted = solve([source], [wire(1,1,'a',1,'b')]);
assert.equal(shorted.shortCircuit, true);
assert.equal(shorted.fault, true);
const strongLoad = solve([{...source,voltage:24},{...lamp,resistance:.5}], series);
assert.equal(strongLoad.fault,false);
near(strongLoad.totalSourceCurrent, 48);

const ammeter = { id:3, type:'ammeter' };
const bypassed = solve([source,lamp,ammeter], [
  ...series, wire(3,1,'b',3,'a'), wire(4,3,'a',3,'b')
]);
assert.equal(bypassed.fault,false);
near(bypassed.compResults.get(3).i, 0);
near(bypassed.totalSourceCurrent, .6);
console.log('Circuit polarity, model limits, open switches, meter loading, power balance and wire currents passed.');
