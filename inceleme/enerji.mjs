// Modelin sağladığı enerji bileşenlerini bağımsız olarak gözlemle.
import {ALL_SIMS} from '../src/sims/index.js';
import {computeEnergyBreakdown} from '../src/core/sim_enhancements.js';
for (const sim of ALL_SIMS) {
  const s = {t:0, syncUI(){}, activeScreen:sim.screens?.[0]?.id};
  for (const c of sim.controls || []) s[c.id]=c.default;
  sim.init?.(s);
  for (let i=0;i<=60;i++) {
    if(i){ s.t+=1/60; sim.update?.(s,1/60); }
    const m=sim.measure(s);
    const metrics=m.metrics?.length ? m.metrics : m.headers.map((label,j)=>({label,value:m.row[j],unit:''}));
    const result=computeEnergyBreakdown(sim,s,metrics);
    if(result.available && (i===0 || i===60)) console.log(sim.code,i,result.total,result.eHeat,metrics.map(x=>[x.label,x.value,x.unit].join(' ')).join(' | '));
    if(s.finished)break;
  }
}
