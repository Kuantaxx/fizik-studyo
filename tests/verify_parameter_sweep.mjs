// Deterministic combinations on the control grid, including non-default screens.
// Usage: node tests/verify_parameter_sweep.mjs [report.json]
import {ALL_SIMS} from '../src/sims/index.js';
import {visibleOnScreen} from '../src/core/screen_visibility.js';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

import {calorimeter, solveMultiMotion, bankedTurnBalance, solveBankedTurn, routeDistance} from '../src/core/math.js';
import {evalIceWaterAtTime} from '../src/core/ice_water.js';

const near = (a,b,tolerance=1e-7) => assert.ok(Math.abs(a-b)<tolerance, a+' ≠ '+b);
const singleRuns = new Set(['9.2.4-destek','9.2.6-destek','9.4.3-destek','9.4.4','9.4.4-buzsu',
  '10.1.1-destek','10.1.3-zengin','10.2.5-zengin','10.4.4-girisim','11.2.8-lorentz']);
function checkEnd(code,st) {
  if(singleRuns.has(code))assert.ok(st.finished,'Did not finish');
  switch(code){
    case '9.2.4-destek': near(st.walkPhase,1);break;
    case '9.2.6-destek': {
      const length=st.dx+st.dy+(st.returnStart==='yes'?Math.hypot(st.dx,st.dy):0);
      near(routeDistance(st.animT,length),length);
      near(routeDistance(st.animT+600,length),length);
      break;
    }
    case '9.4.3-destek': near(st.heatProg,1);break;
    case '9.4.4': {
      const {curT1,curT2}=calorimeter(st);
      near(curT1,curT2);
      near(st.m1*st.c1*(st.t1-curT1),st.m2*4184*(curT2-st.t2));
      break;
    }
    case '9.4.4-buzsu': checkMix(st);break;
    case '10.1.1-destek': near(st.liveX,st.x0+10*st.speed);break;
    case '10.1.3-zengin': near(st.simT,10);break;
    case '10.2.5-zengin':
      near(st.simHour,24);
      near(st.cumKwh,st.lampCount*st.lumens/st.efficacy*st.hoursDay*(1-st.sensorPct/100)/1000);
      break;
    case '10.2.4':
      if(st.finished){near(st.vx,0);assert.ok(Math.abs(2*st.alpha*st.x)<=st.mu)}
      if(!st.mu)assert.ok(!st.finished);
      break;
    case '12.2.5':
      if(st.finished)near(st.y[1],0);
      if(st.surtunme==='yok')assert.ok(!st.finished);
      break;
    case '11.1.10':
      assert.equal(st.finished,bankedTurnBalance(st).slips);
      break;
    case '11.1.10-zengin':
      assert.equal(st.finished,solveBankedTurn(st.radius,st.angle,st.muS,st.speedKmh).status!=='safe');
      break;
    case '11.2.8-lorentz': near(st.arcProg,1);break;
  }
}

function checkMix(st){
  const {mWater,mIce,tIce,tWater}=st;
  let prev=0;
  for(let i=0;i<=100;i++){
    const {heat,mIceCurr,mWaterCurr,tIceCurr,tWaterCurr}=evalIceWaterAtTime(st,i/10);
    assert.ok(heat>=prev && mIceCurr>=-1e-9 && mWaterCurr>=-1e-9);
    near(mIceCurr+mWaterCurr,mIce+mWater);
    // Heat lost and received by the two initial samples in kJ.
    const waterLoss=mWater*4.184*(tWater-Math.max(0,tWaterCurr))
      +334*Math.max(0,mIceCurr-mIce)-mWater*2.1*Math.min(0,tWaterCurr);
    const iceGain=mIce*2.1*(Math.min(0,tIceCurr)-tIce)
      +334*Math.max(0,mIce-mIceCurr)+mIce*4.184*Math.max(0,tIceCurr);
    near(heat,waterLoss);
    near(heat,iceGain);
    if(i===100)near(tIceCurr,tWaterCurr);
    prev=heat;
  }
}
for(const mWater of [.2,.7,2])for(const mIce of [.1,.85,1.5])
  for(const tWater of [5,80])for(const tIce of [0,-40])checkMix({mWater,mIce,tWater,tIce});
const late=solveMultiMotion(50,20,0,.25,10);
assert.ok(late.meetT>30);
near(50+20*late.meetT,.125*late.meetT**2);

const rows = [], failures = [];
let seed = 946186;
function random() {
  seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
  return seed / 2**32;
}
function sample(c) {
  if (c.options?.length) {
    const opt = c.options[Math.floor(random()*c.options.length)];
    return opt.value ?? opt.id ?? opt;
  }
  if (typeof c.default === 'boolean') return random() < .5;
  if (!Number.isFinite(c.min + c.max)) return c.default;
  const step = c.step || .01;
  const count = Math.floor((c.max - c.min)/step + 1e-7);
  return +(c.min + Math.floor(random()*(count+1))*step).toFixed(9);
}
for (const [index,sim] of ALL_SIMS.entries()) for (const {id:screen} of sim.screens || [{}]) {
  const defaults = Object.fromEntries(sim.controls.map(c=>[c.id,c.default]));
  const inputs = st => Object.fromEntries(sim.controls.filter(c=>visibleOnScreen(screen,c.screen) &&
    (!c.visibleWhen || c.visibleWhen(st))).map(c=>[c.id,st[c.id]]));
  const base = {activeScreen:screen,...defaults};
  const seen = new Set([base,...(sim.presets || []).map(p=>({...base,...p.values}))].map(s=>JSON.stringify(inputs(s))));
  let count = 0;
  for(let attempt=0;attempt<100 && count<12;attempt++){
    const st = {...base,t:0,syncUI(){}};
    for(const c of sim.controls) if(visibleOnScreen(screen,c.screen)&&(!c.visibleWhen||c.visibleWhen(st))) st[c.id]=sample(c);
    const selected = inputs(st);
    const key = JSON.stringify(selected);
    if(seen.has(key) && (count || attempt<99)) continue;
    // If every choice on a discrete screen is a preset, retain one marked fallback.
    const row = {index,code:sim.code,screen,selected,repeat:seen.has(key),wraps:{}};
    seen.add(key);
    count++;
    rows.push(row);
    try {
      sim.init?.(st);
      Object.assign(st,selected);
      sim.onControlChange?.(st,'preset',false);
      row.effective = inputs(st);
      const read = () => sim.measure(st).metrics.map(m=>m.value);
      row.start=read();
      const fields=Object.keys(st).filter(k=>typeof st[k]==='number'&&Number.isFinite(st[k]));
      const prev=fields.map(k=>st[k]);
      const dt=1/30;
      for(let i=0;i<2400&&!st.finished;i++){
        st.t+=dt;
        sim.update?.(st,dt);
        for(let j=0;j<fields.length;j++){
          const k=fields[j],v=st[k];
          if(typeof v==='number'&&!Number.isFinite(v))throw Error(k+' not finite');
          if(v>=0&&prev[j]>.05&&v<prev[j]*.1)row.wraps[k]=(row.wraps[k]||0)+1;
          prev[j]=v;
        }
        if(i%300===0 && /NaN|undefined/.test(read().join()))throw Error('Invalid reading');
      }
      checkEnd(sim.code.slice(4),st);
      row.end=read();
      row.finished=!!st.finished;
      row.seconds=+st.t.toFixed(4);
      if(/NaN|undefined/.test([...row.start,...row.end].join()))throw Error('Invalid reading');
    } catch(err) {row.error=err.message;failures.push(row)}
  }
}
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(rows,null,2));
console.log(rows.length,'trials,',rows.filter(r=>r.repeat).length,'fallbacks,',failures.length,'failures');
assert.equal(new Set(rows.filter(r=>!r.repeat).map(r=>r.code)).size,ALL_SIMS.length);
assert.equal(new Set(rows.map(r=>r.code+'/'+(r.screen||''))).size,
  ALL_SIMS.reduce((n,s)=>n+(s.screens?.length||1),0));
assert.deepEqual([...new Set(failures.map(r=>r.code+' '+r.error))],[]);
