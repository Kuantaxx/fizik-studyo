import assert from 'node:assert/strict';
import { blackbodyReading, relativeBlackbodySpectrum, gasPressure, gasGeometry, volumeAtPiston, photoelectricSignal, createQuantumState, configureQuantum, linkedTubes, experimentLibrary } from '../src/core/sandbox_experiments.js';
import { solveCircuitMNA, componentResistance, sampleFieldsAt, traceOpticsRay, prepareWaveBarriers, evalWaveField, stepMechanics, hydrostaticPressure, buoyantForce, createFluidsState, stepFluids } from '../src/core/sandbox_lab.js';
import { validateWorkshopFile } from '../src/core/sandbox_save.js';
import { evaluateSpectrumTube, evaluateSolidState, evaluateNuclear, evaluatePlasma } from '../src/core/sandbox_modern_benches.js';

const near = (actual, expected, epsilon = 1e-6) => assert.ok(Math.abs(actual-expected) <= epsilon, `${actual} ≠ ${expected}`);
near(gasPressure(10,300,0.5),124.71693927);
near(gasPressure(5,300,0.5),2*gasPressure(10,300,0.5));
near(gasPressure(10,600,0.5),2*gasPressure(10,300,0.5));
near(gasPressure(10,300,1),2*gasPressure(10,300,0.5));
near(hydrostaticPressure(1000,0),0);
near(hydrostaticPressure(1000,0.25),2.4525);
near(hydrostaticPressure(13600,0.25),33.354);
near(buoyantForce(1000,0.0012),11.772);
const tank=createFluidsState();
const reference=stepFluids(tank,900,520,0);
near((reference.tankBottom-reference.waterY)/480,tank.fluidMass/1000/0.075,4e-7);
tank.blocks.push({id:1,matKey:'wood',x:400,y:400,mass:1.2,size:52,temp:22,vy:0});
for(let i=0;i<1500;i++) stepFluids(tank,900,520,1/120);
const equilibrium=stepFluids(tank,900,520,0);
const float=tank.blocks[0];
near(float.fSub,0.65,1e-5);
near(float.fk,float.weight,1e-4);
near((reference.waterY-equilibrium.waterY)*0.075/480,float.mass/1000,1e-7);
tank.thermal=true;
tank.blocks=[{id:1,matKey:'iron',x:400,y:420,mass:1.2,size:52,temp:80,vy:0}];
const totalHeat=()=>tank.fluidMass*4184*tank.fluidTemp+1.2*450*tank.blocks[0].temp;
const energy=totalHeat();
for(let i=0;i<100;i++) stepFluids(tank,900,520,1/120,1);
near(totalHeat(),energy);
assert.ok(tank.fluidTemp>20 && tank.blocks[0].temp<80);

const piston = gasGeometry(10);
near(gasGeometry(20).pistonX - piston.left, 2 * (piston.pistonX - piston.left));
near(volumeAtPiston(piston.pistonX), 10);
const tube = {metal:'sodium',voltage:0};
near(photoelectricSignal(tube,[{wavelength:650,intensity:100}]).current,0);
const source = {wavelength:330,intensity:100};
const full = photoelectricSignal(tube,[source]);
near(full.current,12);
near(full.stoppingVoltage,-full.maxEnergy);
near(photoelectricSignal(tube,[{...source,intensity:50}]).current,full.current/2);
near(photoelectricSignal(tube,[{...source,intensity:50}]).maxEnergy,full.maxEnergy);
assert.equal(photoelectricSignal(tube,[{...source,intensity:0}]).stoppingVoltage,null);
near(photoelectricSignal({...tube,voltage:-full.maxEnergy/2},[source]).current,6);
near(photoelectricSignal({...tube,voltage:-full.maxEnergy},[source]).current,0);
const scene=createQuantumState();
configureQuantum(scene,'metals');
assert.equal(linkedTubes(scene).tubes.length,2);
assert.equal(linkedTubes(scene).links.filter(link=>link.tube).length,2);
scene.elements[1].y += 26;
assert.equal(linkedTubes(scene).links[0].tube,undefined);
const coldBody=blackbodyReading(2000);
const hotBody=blackbodyReading(4000);
near(coldBody.peakNm,2*hotBody.peakNm);
near(hotBody.exitanceKw,16*coldBody.exitanceKw);
near(relativeBlackbodySpectrum(hotBody.peakNm,hotBody.peakNm),1);
assert.ok(relativeBlackbodySpectrum(hotBody.peakNm/1.1,hotBody.peakNm)<1);
assert.ok(relativeBlackbodySpectrum(hotBody.peakNm*1.1,hotBody.peakNm)<1);

const wire=(id,from,pinA,to,pinB)=>({id,from:{compId:from,pin:pinA},to:{compId:to,pin:pinB}});
const circuit = {
  components:[{id:1,type:'current',current:0.3},{id:2,type:'resistor',resistance:20}],
  wires:[wire(3,1,'b',2,'a'),wire(4,2,'b',1,'a')]
};
solveCircuitMNA(circuit);
near(Math.abs(circuit.solution.compResults.get(2).dv),6);
near(Math.abs(circuit.solution.compResults.get(2).i),0.3);
near(circuit.solution.totalPower,1.8);
circuit.components[0]={id:1,type:'battery',voltage:12};
solveCircuitMNA(circuit);
near(Math.abs(circuit.solution.compResults.get(2).i),0.6);
assert.ok(componentResistance({type:'thermistor',temp:0})>componentResistance({type:'thermistor',temp:50}));
assert.ok(componentResistance({type:'ldr',light:0})>componentResistance({type:'ldr',light:100}));

const c=sampleFieldsAt({items:[{type:'wire',x:0,y:0,current:6}]},40,0);
near(c.by,-0.0012);
const charge={items:[{type:'charge_pos',x:0,y:0,q:2}]};
near(sampleFieldsAt(charge,40,0).ex,17.9751035846);
near(sampleFieldsAt(charge,80,0).emag,17.9751035846/4);
assert.equal(sampleFieldsAt(charge,0,0).validE,false);
assert.equal(sampleFieldsAt(charge,0,0).validB,true);
const dipole={items:[{type:'magnet',x:0,y:0,moment:6,angle:0}]};
near(sampleFieldsAt(dipole,80,0).bx,0.00015);
near(sampleFieldsAt(dipole,0,80).bx,-0.000075);
assert.equal(sampleFieldsAt(dipole,20,0).validB,false);
near(sampleFieldsAt({items:[{type:'wire',x:0,y:0,current:0}]},40,0).bmag,0);
const rad=15*Math.PI/180;
const trace=traceOpticsRay(100,220,Math.cos(rad),Math.sin(rad),
  [{id:1,type:'slab',x:420,y:300,angle:0,index:1.5,halfLen:140}],900,520);
assert.equal(trace.interactions,2);
near(trace.exitAngle,15);
const screen=traceOpticsRay(100,220,1,0,[{id:1,type:'screen',x:450,y:245,angle:0,halfLen:80}],900,520);
assert.equal(screen.interactions,1);
near(screen.segments[0].pts.at(-1).x,450);
const focused=traceOpticsRay(100,280,1,0,[
  {id:1,type:'convex',x:450,y:260,angle:0,f:125,halfLen:90},
  {id:2,type:'screen',x:575,y:260,angle:0,halfLen:90}
],900,520);
near(focused.segments[0].pts.at(-1).y,260);
const diverged=traceOpticsRay(100,280,1,0,[
  {id:1,type:'concave',x:450,y:260,angle:0,f:125,halfLen:90},
  {id:2,type:'screen',x:575,y:260,angle:0,halfLen:90}
],900,520);
near(diverged.segments[0].pts.at(-1).y,300);
const mirror=traceOpticsRay(100,220,Math.cos(rad),Math.sin(rad),
  [{id:1,type:'mirror_flat',x:420,y:300,angle:0,halfLen:140}],900,520);
near(mirror.exitAngle,165);
const spectrum=traceOpticsRay(197,220,1,0,[
  {id:1,type:'prism',x:450,y:260,halfLen:68,angle:2},
  {id:2,type:'screen',x:476,y:405,halfLen:220,angle:90}
],900,520,'#ffecb4',1.5145,null,0);
const spots=spectrum.segments.filter(segment=>segment.screenHit).map(segment=>segment.pts.at(-1).x);
assert.equal(spots.length,3);
assert.ok(spots[0]>spots[1] && spots[1]>spots[2]);

const barrier={x:450,y:260,len:260,angle:90,slits:0,slitGap:70,slitWidth:26};
const waves={t:0.015,waveSpeed:78,sources:[{x:210,y:260,amp:1,freq:2,phaseDeg:0}]};
near(evalWaveField(waves,680,260,prepareWaveBarriers([barrier])),0);
const slits=prepareWaveBarriers([{...barrier,slits:2}]);
assert.ok(Math.abs(evalWaveField(waves,680,260,slits))>0.001);
near(evalWaveField(waves,680,230,slits),evalWaveField(waves,680,290,slits));
const opposite={...waves,sources:[
  {...waves.sources[0],y:210},{...waves.sources[0],y:310,phaseDeg:180}
]};
near(evalWaveField(opposite,680,260,[]),0);
const fasterWave={...waves,waveSpeed:120};
const wavePeriods=1/fasterWave.sources[0].freq;
near(evalWaveField({...fasterWave,t:waves.t+wavePeriods},680,260,[]),evalWaveField(fasterWave,680,260,[]));
assert.ok(prepareWaveBarriers([{...barrier,slits:2}],5)[0].apertures.length > slits[0].apertures.length);

const block=(id,x,y,vx=0,mass=2)=>({id,x,y,vx,vy:0,mass,size:40,trail:[]});
const bench={running:true,muFloor:0.2,restitution:1,forces:[],springs:[],ramps:[]};
const support=block(1,200,458);
stepMechanics({...bench,blocks:[support]},900,520,0.1);
near(support.y,458);
near(support.ax,0);
near(support.ay,0);
const slide=block(1,200,458,5);
stepMechanics({...bench,blocks:[slide]},900,520,0.1);
near(slide.ax,-0.2*9.81);
near(slide.ay,0);
const staticBlock=block(1,200,458);
stepMechanics({...bench,blocks:[staticBlock],forces:[{attachedBlockId:1,angle:0,mag:2}]},900,520,0.2);
near(staticBlock.vx,0);
near(staticBlock.x,200);
const falling=block(1,200,200);
stepMechanics({...bench,blocks:[falling]},900,520,0.1);
near(falling.vy,0.981);
near(falling.ay,9.81);
const ramp={x:100,y:478,width:320,angle:30,mu:0.2};
const slope=Math.tan(Math.PI/6);
const onRamp=()=>block(1,180,478-240*slope-20/Math.cos(Math.PI/6));
const descending=onRamp();
stepMechanics({...bench,blocks:[descending],ramps:[ramp]},900,520,0.1);
near(Math.hypot(descending.ax,descending.ay),9.81*(0.5-0.2*Math.cos(Math.PI/6)));
const stuck=onRamp();
stepMechanics({...bench,blocks:[stuck],ramps:[{...ramp,mu:0.8}]},900,520,0.1);
near(Math.hypot(stuck.vx,stuck.vy),0);
near(stuck.x,180);
const first=block(1,200,458,4,3),second=block(2,244,458,-3,2);
stepMechanics({...bench,blocks:[first,second],muFloor:0},900,520,0.1);
near(3*first.vx+2*second.vx,3*4-2*3);
near(3*first.vx**2+2*second.vx**2,3*4**2+2*3**2);
near(second.vx-first.vx,7);
const elasticBlock=block(1,400,458);
const withSpring={...bench,muFloor:0,blocks:[elasticBlock],springs:[{x:560,y:458,k:65,restLen:110,attachedBlockId:1}]};
const period=2*Math.PI*Math.sqrt(elasticBlock.mass/65);
for(let i=0;i<160;i++) stepMechanics(withSpring,900,520,period/160);
near(elasticBlock.x,400,0.2);
near(elasticBlock.vx,0,0.03);


const keys={gas:['volume','temperature','amount','mode','sensor','thermometer','molecules']};
const doc={version:1,tab:'gas',setup:{volume:12,temperature:300,amount:0.4,mode:'volume',sensor:true,thermometer:true,molecules:true},rows:[]};
assert.equal(validateWorkshopFile(doc,keys).setup.volume,12);
assert.throws(()=>validateWorkshopFile({...doc,setup:{...doc.setup,volume:0}},keys));
assert.throws(()=>validateWorkshopFile({...doc,tab:'__proto__'},keys));
for (const [tab, key] of [['optics','diverging'],['optics','concaveMirror'],['mechanics','freefall'],['waves','antiphase'],['fluids','pressure'],['quantum','flux'],['quantum','atom_spectrum'],['solidstate','ybco_meissner'],['nuclear','shielding_compare'],['plasma','mass_spectrometer']]) {
  assert.ok(experimentLibrary[tab].some(([id])=>id===key));
}
// KAMYONET Modern & Advanced Sub-Branch Physics Invariants
const hTube = evaluateSpectrumTube({ gas: 'hydrogen', voltage: 14 });
assert.equal(hTube.excited, true);
near(hTube.strongest.nm, 656.3, 0.1);
assert.equal(evaluateSpectrumTube({ gas: 'hydrogen', voltage: 5 }).excited, false);

const ybcoCold = evaluateSolidState({ material: 'ybco', temperature: 77, fieldB: 0.3, voltage: 3, light: 0 });
assert.equal(ybcoCold.superconducting, true);
near(ybcoCold.R, 0);
const ybcoWarm = evaluateSolidState({ material: 'ybco', temperature: 120, fieldB: 0.3, voltage: 3, light: 0 });
assert.equal(ybcoWarm.superconducting, false);
assert.ok(ybcoWarm.R > 0);
const siCold = evaluateSolidState({ material: 'silicon', temperature: 250, fieldB: 0, voltage: 3, light: 0 });
const siHot = evaluateSolidState({ material: 'silicon', temperature: 450, fieldB: 0, voltage: 3, light: 0 });
assert.ok(siHot.R < siCold.R);
const cuCold = evaluateSolidState({ material: 'copper', temperature: 200, fieldB: 0, voltage: 3, light: 0 });
const cuHot = evaluateSolidState({ material: 'copper', temperature: 450, fieldB: 0, voltage: 3, light: 0 });
assert.ok(cuHot.R > cuCold.R);

const alphaPaper = evaluateNuclear({ sourceType: 'alpha', halfLife: 10, initialNuclei: 1000, shields: [{ id: 1, type: 'paper', x: 400, thicknessMm: 1 }], detectorX: 740, t: 0 });
assert.ok(alphaPaper.transmission < 0.01);
const halfDecay = evaluateNuclear({ sourceType: 'gamma', halfLife: 10, initialNuclei: 1000, shields: [], detectorX: 740, t: 10 });
near(halfDecay.remainingNuclei, 500, 1e-6);

const pl = evaluatePlasma({ particles: ['proton', 'deuteron', 'neutron'], accelKv: 24, fieldB: 0.14, fieldE: 0, t: 0 });
const [pTr, dTr, nTr] = pl.tracks;
assert.ok(dTr.radiusCm > pTr.radiusCm * 1.35);
assert.equal(Number.isFinite(nTr.radiusCm), false);
console.log('Sandbox gas, radiation, photoelectric effect, circuits, optics, waves, fields, mechanics, KAMYONET modern benches and file validation passed.');
