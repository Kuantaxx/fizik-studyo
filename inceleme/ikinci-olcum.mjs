// Node ile çalıştırın. Yalnızca bellek içi durumlar ve test çiftleri kullanılır.
import { ALL_SIMS } from '../src/sims/index.js';
import { PhotogateSystem, computeEnergyBreakdown } from '../src/core/sim_enhancements.js';
import { createCanvasVideoRecorder } from '../src/core/studio_power_tools.js';

function start(sim, params={}) {
  const s={t:0, syncUI(){}, activeScreen:sim.screens?.[0]?.id};
  for (const c of sim.controls) s[c.id]=c.default;
  Object.assign(s,params);
  sim.init?.(s);
  return s;
}
const get = code => ALL_SIMS.find(sim=>sim.code==='FİZ.'+code);
function advance(sim,s) {
  s.t+=1/60;
  sim.update?.(s,1/60);
}
const rounded = n => Number(n.toFixed(4));
const atwood = get('11.1.4'), atwoodState = start(atwood, {lawMode:'second'});
for (let i=0; i<60; i++) advance(atwood, atwoodState);
console.log('Atwood II. yasa', {
  modelSuresi: rounded(atwoodState.t),
  foySuresi: atwoodState.simT ?? atwoodState.tLocal ?? atwoodState.t,
  hiz: rounded(atwoodState.v)
});

const slide=get('12.2.4'), state=start(slide);
for(let i=0;i<=60;i++) {
  if(i) advance(slide,state);
  if(i%60===0) {
    const {ek,eHeat,ek0}=slide._frictionSlide(state);
    const hud=computeEnergyBreakdown(slide,state,slide.measure(state).metrics);
    console.log('Sürtünme',i,{ek,eHeat,ek0,panel:hud.total});
  }
}

for (const sim of ALL_SIMS.filter(sim=>sim.photogateX)) {
  const g=new PhotogateSystem(), s=start(sim);
  g.active=true;
  if(['10.1.1','10.1.2','10.1.3','11.1.3'].includes(sim.code.slice(4))) {
    g.gateAx=3;g.gateBx=9;
  }
  g.step(sim,s);
  const positions=[sim.photogateX(s)], results=[];
  for(let i=0;i<1200 && !s.finished;i++) {
    advance(sim,s);
    const before=g.lastSpeed;
    positions.push(sim.photogateX(s));
    g.step(sim,s,1/60);
    if(before!==g.lastSpeed)results.push([g.crossA,g.crossB,g.lastSpeed].map(rounded));
  }
  console.log(sim.code,'x aralığı',rounded(Math.min(...positions)),rounded(Math.max(...positions)),
    'kapılar',g.gateAx,g.gateBx,'ilk geçiş çiftleri [A,B,hız]',results.slice(0,3));
}

// MediaRecorder.stop() son veri ve kapanış olaylarını daha sonra teslim eder.
const recordings=[], downloads=[];
globalThis.MediaRecorder=class {
  static isTypeSupported(){return true}
  constructor(){recordings.push(this)}
  start(){this.state='recording'}
  stop(){this.state='inactive'}
  emit(text){this.ondataavailable({data:new Blob([text])})}
};
globalThis.document={createElement(){return {click(){downloads.push([this.download,this.href])}}}};
URL.createObjectURL=blob=>blob;
URL.revokeObjectURL=()=>{};
const realSetTimeout = globalThis.setTimeout;
globalThis.setTimeout = (...args) => realSetTimeout(...args).unref();
let code='FIZ.10.1.1';
const ctrl=createCanvasVideoRecorder({
  getSimCode:()=>code,
  getActiveCanvas:()=>({captureStream:()=>({getTracks:()=>[]})})
});
ctrl.start();
recordings[0].emit('ilk-parça');
ctrl.stop();
code='FIZ.11.1.1';
ctrl.start();
recordings[0].emit('ilk-son');
recordings[0].onstop();
console.log('İkinci kayıt durumu',recordings[1].state,ctrl.isRecording());
recordings[1].emit('ikinci');
recordings[1].stop();
recordings[1].onstop();
for (const [name,blob] of downloads)console.log('Kayıt',name,await blob.text());
