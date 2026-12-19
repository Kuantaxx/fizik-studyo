// Run from the local application's browser console: await (await import('./tests/audit_2d.mjs')).audit2D()
import { ALL_SIMS, isControlVisible } from '../src/sims/index.js';
import { LabCanvas2D } from '../src/core/canvas2d.js';
import { exhibitStyle } from '../src/core/exhibit_style.js';
import { buildPhysicsSolution } from '../src/core/formula_and_sweep.js';

const sizes = [
  [1440, 900, 102, 344, 78, 60],
  [768, 768, 90, 8, 166, 8],
  [375, 740, 94, 8, 238, 8]
];
// Repeated glyphs in a clipped scale, shaded poles or a defocused eye chart.
// Keep reporting them, but distinguish them from new collisions.
function intentionalLayer(code, pair) {
  if (code === 'FİZ.9.2.1-kumpas') return pair === '20 / 20' || pair === '30 / 30';
  if (code === 'FİZ.11.3.10-goz') return pair === 'E / E';
  return /^FİZ\.(11\.2\.(4|8|9|10|11|12)|12\.4\.5)$/.test(code) &&
    (pair === 'N / N' || pair === 'S / S');
}
export async function audit2D({start=0,end=ALL_SIMS.length, capture=false, stress=false}={}) {
  await document.fonts.ready;
  const lab = new LabCanvas2D(document.createElement('canvas'));
  const ctx = lab.ctx;
  const rows = [];
  let fragments;
  const original = ctx.fillText.bind(ctx);
  ctx.fillText = (text,x,y,maxWidth) => {
    if (fragments && String(text).trim() && ctx.globalAlpha > .1) {
      const m = ctx.measureText(text);
      const matrix = ctx.getTransform();
      const scale = Math.min(1,(maxWidth ?? Infinity)/Math.max(.01,m.width));
      const corners = [-m.actualBoundingBoxLeft,m.actualBoundingBoxRight].flatMap(dx =>
        [-m.actualBoundingBoxAscent,m.actualBoundingBoxDescent].map(dy =>
          matrix.transformPoint({x:x+dx*scale,y:y+dy})));
      const xs = corners.map(p=>p.x/lab.dpr), ys = corners.map(p=>p.y/lab.dpr);
      fragments.push({text:String(text),left:Math.min(...xs),right:Math.max(...xs),
        top:Math.min(...ys),bottom:Math.max(...ys)});
    }
    return original(text,x,y,maxWidth);
  };
  for (const key of ['arc','ellipse','moveTo','lineTo','fillRect','strokeRect','translate','rotate','scale','bezierCurveTo','quadraticCurveTo','roundRect','rect']) {
    const call=ctx[key].bind(ctx);
    ctx[key]=(...args)=>{
      if (args.some(v=>typeof v==='number' && !Number.isFinite(v))) throw Error('Non-finite '+key);
      return call(...args);
    };
  }
  for (const sim of ALL_SIMS.slice(start,end)) for (const {id:activeScreen} of sim.screens || [{}]) {
    const row={code:sim.code,screen:activeScreen,title:sim.title,frames:0,issues:[],errors:[]};
    rows.push(row);
    lab.exhibitStyle=exhibitStyle(sim);
    const initial=changes=>{
      const state={t:0,activeScreen,...Object.fromEntries(sim.controls.map(c=>[c.id,c.default])),...changes,syncUI(){}};
      sim.init?.(state);
      return state;
    };
    function frame(state,tag,checkLayout=true) {
      const m=sim.measure(state);
      const bad=/NaN|undefined|\bInfinity\b|\[object Object\]/;
      const values=JSON.stringify([m.metrics,m.row,m.plot?.point]);
      const solution=buildPhysicsSolution(sim,state,m);
      if (bad.test(values+JSON.stringify(solution))) throw Error('Invalid reading or solution '+tag);
      fragments=[];
      lab.beginFrame();
      sim.render2D(lab,state);
      lab.endFrame();
      row.frames++;
      const after=sim.measure(state);
      if (values!==JSON.stringify([after.metrics,after.row,after.plot?.point])) throw Error('Drawing changed readings '+tag);
      if (fragments.some(f=>bad.test(f.text))) throw Error('Invalid canvas text '+tag);
      if (!checkLayout) return;
      const {left,right,top,bottom}=lab.insets;
      const out=(x,y)=>x<left-2 || x>lab.width-right+2 || y<top-2 || y>lab.height-bottom+2;
      const clipped=fragments.filter(f=>out(f.left,f.top)||out(f.right,f.bottom)).map(f=>f.text);
      const handles=lab._handles.filter(h=>out(h.x,h.y)).map(h=>h.id);
      const overlap=[];
      fragments.forEach((a,i)=>{
        for(const b of fragments.slice(0,i)) {
          if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>3 &&
             Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3)
            overlap.push(a.text+' / '+b.text);
        }
      });
      const collisions=overlap.filter(pair=>!intentionalLayer(sim.code,pair));
      if (handles.length || clipped.length || overlap.length) row.issues.push({tag,handles,clipped,overlap,collisions});
      if (capture && tag==='1440/60') {
        row.text=fragments.map(f=>f.text);
        row.metrics=m.metrics;
        row.formula=solution;
      }
      if (capture && tag.endsWith('/60')) {
        const c=document.createElement('canvas');
        c.width=lab.width-left-right;
        c.height=lab.height-top-bottom;
        c.getContext('2d').drawImage(lab.canvas,-left,-top,lab.width,lab.height);
        (row.images??={})[lab.width]=c.toDataURL('image/jpeg',.91).split(',')[1];
      }
    }
    try {
      for (const [w,h,top,right,bottom,left] of sizes) {
        lab.resize(w,h);
        lab.insets={top,right,bottom,left};
        const state=initial({});
        lab.zoom=1;
        for (let i=0;i<=360;i++) {
          if(i && !state.finished) {
            state.t+=1/60;
            sim.update?.(state,1/60);
          }
          if([0,60,360].includes(i)) frame(state,w+'/'+i);
        }
      }
      if (sim.code === 'FİZ.9.3.5-zengin') {
        for (const zoom of [1, 1.5]) {
          lab.zoom=zoom;
          const state=initial({depth:10});
          frame(state,'touch/'+zoom,false);
          const handle=lab._handles.find(h=>h.id==='vessel_depth');
          const start=lab.toWorld(handle.x,handle.y);
          if (Math.abs(start.x+.4)>1e-6 || Math.abs(start.y-(2.52-4.84/3))>1e-6)
            throw Error('Panel misplaced a drag handle at zoom '+zoom);
          const target=lab.toWorld(handle.x,handle.y+lab.scale*4.84/3);
          handle.onDrag(target.x,target.y);
          if (state.depth!==20) throw Error('Drag did not update depth');
        }
        lab.zoom=1;
      }
      if(stress) {
        const base=initial({});
        for(const control of sim.controls.filter(c=>isControlVisible(c,base))) {
          for(const v of control.options?.map(o=>o.value) ?? [control.min,control.max]) {
            if (v==null || v===control.default) continue;
            const state=initial({[control.id]:v});
            for(let i=0;i<120 && !state.finished;i++) {
              state.t+=1/60;
              sim.update?.(state,1/60);
            }
            frame(state,control.id+'='+v,false);
          }
        }
      }
    } catch(e) {row.errors.push(String(e.stack||e).slice(0,500));}
  }
  return rows;
}
