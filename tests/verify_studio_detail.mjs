// Check the camera toolbar against the actual catalogue and OrbitControls.
import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const dir=process.env.DETAIL_DIR;
if(dir)fs.mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({
  ...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),
  args:['--enable-unsafe-swiftshader']
});
try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.goto(new URL('?sim=9.2.6',process.env.SIM_TEST_URL||'http://127.0.0.1:8080/').href);
  await page.waitForFunction(()=>window.__appState__?.activeSim);
  const targets=await page.evaluate(async()=>{
    const {ALL_SIMS}=await import('/src/sims/index.js');
    const {LabViewport3D}=await import('/src/core/engine3d.js');
    const {exhibitStyle}=await import('/src/core/exhibit_style.js');
    const vp=new LabViewport3D(document.createElement('div'));
    if(!await vp.ensureReady())throw Error('No WebGL');
    const button=()=>vp.container.querySelector('[data-cam="detail"]');
    window.checkDetail=async(index,screen,save)=>{
      const sim=ALL_SIMS[index];
      const st={t:0,activeScreen:screen,syncUI(){},...Object.fromEntries(sim.controls.map(c=>[c.id,c.default]))};
      sim.init?.(st);
      vp.clear();
      if(button())throw Error('Camera leaked between experiments');
      vp.setExhibitStyle(exhibitStyle(sim));
      const rig=sim.setup3D(vp,st);
      if(vp.locationReady && !await vp.locationReady)throw Error('Location failed: '+sim.code);
      if(!button())return null;
      vp.resize(864,540);
      sim.update3D(vp,rig,st,0);
      button().click();
      if(button().getAttribute('aria-pressed')!=='true')throw Error('Detail button inactive');
      let image;
      for(let j=0;j<=36;j++){
        if(j&&!st.finished){st.t+=1/60;sim.update?.(st,1/60);}
        sim.update3D(vp,rig,st,1/60);
        if(j%12)continue;
        const reading=JSON.stringify(sim.measure(st).metrics);
        vp.render();
        const [obj,x,y,z]=vp._detailView();
        const target=new vp.THREE.Vector3();
        obj?.getWorldPosition(target);
        target.add(new vp.THREE.Vector3(x,y,z));
        if(!(vp.controls.target.distanceTo(target)<1e-5))throw Error('Lost focus '+sim.code);
        if(reading!==JSON.stringify(sim.measure(st).metrics))throw Error('Camera changed a reading');
        if(save&&j===12) image=vp.renderer.domElement.toDataURL('image/jpeg',.93).split(',')[1];
      }
      // Catch invalid procedural surfaces even when they are outside the
      // current frustum or transparent in the default state.
      const inspected=new Set();
      vp.simRoot.traverse(obj=>{
        if(!obj.isMesh||inspected.has(obj.geometry))return;
        inspected.add(obj.geometry);
        const {position,normal}=obj.geometry.attributes;
        if(!position?.count||!position.array.every(Number.isFinite)||
          (normal&&!normal.array.every(Number.isFinite)))throw Error('Invalid surface '+sim.code);
      });
      if(sim.code==='FİZ.10.3.7'){
        const drum=new vp.THREE.Box3().setFromObject(rig.drumRotor);
        const cabinet=new vp.THREE.Box3().setFromObject(rig.chassis);
        if(drum.min.z<=cabinet.max.z||drum.max.z>=.648)throw Error('Washer rotor clearance');
      }
      if(sim.code==='FİZ.9.3.5-zengin'){
        const blades=rig.propeller.children.filter(o=>o.isGroup);
        if(blades.length!==5)throw Error('Propeller blade count');
        for(const arm of blades)for(const part of arm.children){
          const p=part.geometry.attributes.position;
          for(let i=0;i<p.count;i++){
            const v=new vp.THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(part.matrix);
            if(Math.hypot(v.y,v.z)>=.224)throw Error('Propeller touches the shroud');
          }
        }
      }
      if(sim.code==='FİZ.12.3.7-zengin'){
        for(const z of [1.6,3.2,7.8])for(const d of [2,8,18])for(const f of [2,5,12]){
          Object.assign(st,{t:.8,zTissue:1.6,zTarget:z,depthCm:d,freqMHz:f});
          sim.update3D(vp,rig,st,0);
          const matched=z===1.6;
          if(rig.echoRing.visible===matched||rig.echoSpike.visible===matched)
            throw Error('Unexpected echo visibility');
          const voltage=Math.abs(z-1.6)/(z+1.6)*10**(-f*d/20);
          if(Math.abs(rig.echoSpike.scale.x-1.12*voltage)>1e-8 ||
             Math.abs(rig.target.position.y+.06-(2.154-.1*d))>1e-6)
            throw Error('Ultrasound amplitude or depth is incorrect');
        }
      }
      if(sim.code==='FİZ.10.4.6'){
        for(const isolator of [0,1])for(const fGround of [.95,1.8,3.2]){
          Object.assign(st,{isolator,fGround,simT:.397});
          sim.update3D(vp,rig,st,0);
          rig.buildings.forEach(({bGrp:g,height:h},j)=>{
            const n=[2,5,9][j];
            if(g.children.length!==n+1||Math.abs(g.position.y-(isolator?.4:.2))>1e-6)
              throw Error('Floor count or seismic support contact');
            for(let i=0;i<n;i++){
              const e=g.children[i].matrix.elements,next=g.children[i+1];
              const above=i===n-1?next.position.x:next.matrix.elements[12];
              if(Math.abs(e[13]-i*h/n)>1e-6||Math.abs(e[12]+e[4]*h/n-above)>1e-6)
                throw Error('Detached floors in seismic model');
            }
          });
        }
      }
      vp.container.querySelector('[data-cam="iso"]').click();
      if(button().getAttribute('aria-pressed')!=='false')throw Error('Tracking did not reset');
      return {image};
    };
    return ALL_SIMS.flatMap((sim,index)=>(sim.screens?.length?sim.screens:[{}]).map((s,k)=>({index,screen:s.id,key:index+(k?'_'+s.id:'')})));
  });
  const seen=new Set();
  let screens=0;
  for(const input of targets){
    const result=await page.evaluate(({index,screen,save})=>window.checkDetail(index,screen,save),{...input,save:Boolean(dir)});
    if(!result)continue;
    seen.add(input.index);
    screens++;
    if(dir)fs.writeFileSync(path.join(dir,input.key+'.jpg'),Buffer.from(result.image,'base64'));
  }
  if(seen.size!==48||screens!==56)throw Error('Detail coverage '+seen.size+' / '+screens);
  console.log(seen.size+' experiments, '+screens+' screens, '+screens*4+' camera tracking checks passed.');
}finally{
  await browser.close();
}
