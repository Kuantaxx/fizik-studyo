// Çalıştırma: node inceleme/zaman-cizelgesi.mjs
import { ALL_SIMS } from '../src/sims/index.js';
import { TimelineRecorder } from '../src/core/sim_enhancements.js';
for (const sim of ALL_SIMS) {
  const s = {t:0, syncUI(){}, activeScreen:sim.screens?.[0]?.id};
  for (const c of sim.controls || []) s[c.id]=c.default;
  const rec = new TimelineRecorder();
  try {
    sim.init?.(s);
    rec.reset(s);
    const advance = () => {
      for(let i=0;i<60 && !s.finished;i++) {
        s.t+=1/60;
        sim.update?.(s,1/60);
        rec.capture(s);
      }
    };
    advance();
    const idx = rec.cursor;
    const before = JSON.stringify(sim.measure(s).row);
    advance();
    rec.seek(idx,s);
    const after = JSON.stringify(sim.measure(s).row);
    if(before!==after) console.log(sim.code, 'snapshot',before,after);
  } catch(e) { console.error(sim.code,e.message); }
}
