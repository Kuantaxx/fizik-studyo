// Run against the built app. MOTION_DIR optionally retains the six WebGL
// samples for each screen, with matched camera pairs at different times.
import {chromium} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const dir=process.env.MOTION_DIR;
// Replay a selected trial per screen from verify_parameter_sweep.mjs.
const trials=process.env.PARAMETER_TRIALS
  ? JSON.parse(fs.readFileSync(process.env.PARAMETER_TRIALS,'utf8')) : null;
const variants=!trials&&process.env.MIXED_VIEWS ? [0,1,2] : [null];
// Optionally exercise input-dependent rigs identified in a previous time sweep.
const sweep=process.env.SWEEP_FROM
  ? new Set(JSON.parse(fs.readFileSync(process.env.SWEEP_FROM,'utf8')).filter(r=>!r.moving).map(r=>r.key))
  : null;
if(dir) fs.mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({
  ...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),
  args:['--enable-unsafe-swiftshader']
});
try {
  const page=await browser.newPage({serviceWorkers:'block'});
  const url=new URL(process.env.SIM_TEST_URL||'http://127.0.0.1:8080/');
  url.searchParams.set('sim','9.2.6');
  await page.goto(url.href);
  await page.waitForFunction(()=>window.__appState__?.activeSim);
  const catalogue=await page.evaluate(async()=>{
    const {LabViewport3D}=await import('/src/core/engine3d.js');
    const {exhibitStyle}=await import('/src/core/exhibit_style.js');
    const vp=new LabViewport3D(document.createElement('div'));
    if(!await vp.ensureReady())throw Error('WebGL unavailable');
    const T=vp.THREE;
    const {visibleOnScreen}=await import('/src/core/screen_visibility.js');
    window.runMotionSample=async(index,screen,capture,interactive,variant,trial)=>{
      const sim=window.__ALL_SIMS__[index];
      const st={t:0,activeScreen:screen||undefined,syncUI(){},...Object.fromEntries(sim.controls.map(c=>[c.id,c.default]))};
      sim.init?.(st);
      const changed=[];
      const mixed=variant!==null;
      const angles=mixed?[
        [[76,14],[-124,36],[152,68]],
        [[-83,18],[117,49],[-26,78]],
        [[169,13],[-62,64],[35,32]]
      ][variant]:null;
      // Vary neighbouring inputs independently instead of moving every slider together.
      if(mixed){
        const fractions=[[.87,.13,.67,.29,.93],[.19,.94,.34,.78,.09],[.57,.36,.91,.06,.72]][variant];
        for(const [j,c] of sim.controls.entries()){
          if(!visibleOnScreen(screen,c.screen)||c.visibleWhen&&!c.visibleWhen(st))continue;
          const fraction=fractions[j%fractions.length];
          let value=st[c.id];
          if(c.options?.length){
            const option=c.options[Math.round(fraction*(c.options.length-1))];
            value=option.value??option.id??option;
          }else if(typeof value==='boolean')value=fraction>.5;
          else if(Number.isFinite(c.min)&&Number.isFinite(c.max)&&typeof value==='number'){
            const step=c.step||.01;
            value=+Math.min(c.max,c.min+Math.round(fraction*(c.max-c.min)/step)*step).toFixed(8);
          }
          if(variant===2&&screen==='synthesis'&&c.id==='coreChoice')value=3;
          if(variant===2&&screen==='career'&&c.id==='cardIdx')value=4;
          if(sim.code==='FİZ.12.1.1-makineler'){
            if(c.id==='machine')value=['disli','kasnak','cikrik'][variant];
            if(c.id==='ratio')value=[3.5,4.5,1.5][variant];
          }
          if(value===st[c.id]||typeof value==='object')continue;
          st[c.id]=value;
          changed.push(c.id);
          sim.onControlChange?.(st,c.id);
        }
      }
      if(trial){
        Object.assign(st,trial);
        sim.init?.(st);
        Object.assign(st,trial);
        sim.onControlChange?.(st,'preset',false);
        for(const c of sim.controls)if(st[c.id]!==c.default)changed.push(c.id);
      }
      const inputs=Object.fromEntries(sim.controls.map(c=>[c.id,st[c.id]]));
      const activeInputs=sim.controls.filter(c=>visibleOnScreen(screen,c.screen)&&(!c.visibleWhen||c.visibleWhen(st))).map(c=>c.id);
      function applyControls(phase) {
        for(const c of sim.controls){
          if(c.visibleWhen&&!c.visibleWhen(st))continue;
          let next=st[c.id];
          if(Number.isFinite(c.min)&&Number.isFinite(c.max)&&typeof next==='number'){
            const step=c.step||.01;
            next=Math.min(c.max,c.min+Math.round(phase*(c.max-c.min)/step)*step);
            next=Number(next.toFixed(8));
          }else if(c.options?.length){
            const option=c.options[Math.round(phase*(c.options.length-1))];
            next=option.value??option.id??option;
          }else if(typeof next==='boolean')next=phase>.5;
          if(st[c.id]===next||typeof next==='object')continue;
          st[c.id]=next;
          if(!changed.includes(c.id))changed.push(c.id);
          sim.onControlChange?.(st,c.id);
        }
      }
      vp.clear();
      vp.setExhibitStyle(exhibitStyle(sim));
      const rig=sim.setup3D(vp,st);
      if(vp.locationReady && !await vp.locationReady)throw Error('Location failed: '+sim.code);
      vp.mountBenchControls3D(sim,st);
      vp.resize(640,400);
      const target=vp.controls?.target.clone()||new T.Vector3(...vp._cameraHome[1]);
      const offset=vp.camera.position.clone().sub(target);
      const polar=new T.Spherical().setFromVector3(offset);
      const times=mixed?[0,9,27,54,102,213]:[0,15,36,66,108,180];
      const frames=[],measures=[],positions=new Map();
      // Record the actual sprite bounds during draw, before orbit layout is restored.
      const bounds=[];
      vp.simRoot.traverse(obj=>{
        if(!obj.isSprite||!obj.userData.instrumentDisplay||obj.userData.attachedLabel)return;
        const previous=obj.onBeforeRender;
        obj.onBeforeRender=function(...args){
          previous.apply(this,args);
          const camera=args[2], proj=camera.projectionMatrix.elements;
          const v=new T.Vector3().setFromMatrixPosition(this.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
          const size=new T.Vector3().setFromMatrixScale(this.matrixWorld);
          const halfW=-size.x*proj[0]/(2*v.z), halfH=-size.y*proj[5]/(2*v.z);
          v.applyMatrix4(camera.projectionMatrix);
          bounds.push([v.x-halfW,v.x+halfW,v.y-halfH,v.y+halfH]);
        };
      });
      let moving=0,finishedAt=null,checkedDisplays=0;
      for(let i=0;i<=times.at(-1);i++){
        if(i&&!st.finished){st.t+=1/60;sim.update?.(st,1/60)}
        if(st.finished&&finishedAt===null)finishedAt=i;
        const k=times.indexOf(i);
        if(interactive&&i>0&&i%3===0)applyControls(i/180);
        const readings=()=>JSON.stringify(sim.measure(st).metrics);
        const before=k>=0?readings():null;
        sim.update3D(vp,rig,st,i?1/60:0);
        if(k<0)continue;
        vp.syncBenchControls3D(st);
        if(before!==readings())throw Error('Rendering changed measured quantities');
        measures.push(JSON.parse(before).slice(0,2).map(m=>[m.value,m.unit]));
        const side=[0,-1,1][k%3];
        const phi=side===0?polar.phi:side===-1?1.17:.65;
        const [az,el]=angles?.[k%3]||[];
        vp.camera.position.setFromSphericalCoords(polar.radius,mixed?(90-el)*Math.PI/180:phi,
          polar.theta+(mixed?az*Math.PI/180:side*.83)).add(target);
        vp.camera.lookAt(target);
        vp._frameInstruments=true;
        bounds.length=0;
        vp.render();
        const home=new T.Vector3(...vp._cameraHome[1]).sub(new T.Vector3(...vp._cameraHome[0])).normalize();
        if(home.dot(vp.camera.getWorldDirection(new T.Vector3()))<=Math.cos(Math.PI/12)){
          for(const [j,rect] of bounds.entries()){
            if(!rect.every(x=>Number.isFinite(x)&&Math.abs(x)<=1.001))throw Error('Offscreen display '+rect);
            for(const prev of bounds.slice(0,j)){
              if(rect[0]<prev[1]&&rect[1]>prev[0]&&rect[2]<prev[3]&&rect[3]>prev[2])throw Error('Overlapping displays');
            }
            checkedDisplays++;
          }
        }
        if(mixed&&sim.code==='FİZ.12.1.1-makineler'&&variant<2){
          const part=name=>vp.simRoot.getObjectByName(name);
          const input=part('drive-wheel'),output=part('driven-wheel');
          const angle=part('output-drum').rotation.z;
          const travel=part('suspended-load').position.y-.49;
          if(Math.abs(travel-angle*.25)>1e-7)throw Error('Drum slip');
          const offset=output.rotation.z-angle;
          if(Math.abs(input.rotation.z-(variant?1:-1)*angle*st.ratio)>1e-7||
             Math.abs(input.scale.x*st.ratio-output.scale.x)>1e-7)throw Error('Transmission ratio');
          if(!variant){
            const count=w=>w.children.filter(t=>t.visible&&t.geometry.parameters?.depth===.14).length;
            if(!count(input)||count(input)*st.ratio!==count(output)||
               Math.abs(Math.cos((Math.PI-offset)*count(output))+1)>1e-6)throw Error('Tooth alignment');
          }
        }
        if(sim.code==='FİZ.9.2.6'){
          // Small tracks also scale the car. Compare in the track parent's
          // frame, using the outer radius of the rendered tyre profile.
          const arc=st.radius*.43*st.angleDeg*Math.PI/180;
          const unit=rig.track.parent.getWorldScale(new T.Vector3()).x;
          if(rig.wheels.length!==4)throw Error('Expected four track wheels');
          for(const wheel of rig.wheels){
            const tire=wheel.children[0];
            const params=tire.geometry.parameters;
            const localRadius=params.points?Math.max(...params.points.map(p=>p.x)):params.radiusBottom;
            const radius=localRadius*tire.getWorldScale(new T.Vector3()).x/unit;
            const distance=-wheel.rotation.z*radius;
            if(!(radius>0&&Math.abs(distance-arc)<1e-6)){
              throw Error('Wheel arc mismatch at '+st.radius+' m, '+st.angleDeg+'°: '+distance+' vs '+arc);
            }
          }
        }
        if(sim.code==='FİZ.12.1.4-zengin'){
          if(rig.plume.visible&&rig.rocket.position.y+rig.plume.position.y-.36*rig.plume.scale.y<.13999)
            throw Error('Water below pad');
          if(i===15&&rig.water.visible&&rig.water.scale.y>=st.waterFrac*1.04)throw Error('No discharge');
        }
        if(vp.renderer.getContext().getError())throw Error('WebGL error at '+i);
        vp.simRoot.traverseVisible(obj=>{
          if((mixed||trial)&&obj.geometry?.attributes.position?.version){
            const attr=obj.geometry.attributes.position;
            if(!attr.array.every(Number.isFinite))throw Error('Invalid animated vertex at '+i);
          }
          if(!obj.isMesh||obj.userData.isBench||obj.userData.isContactAO)return;
          const a=obj.matrixWorld.elements;
          if(!a.every(Number.isFinite))throw Error('Invalid transform at '+i);
          if(!i)positions.set(obj,a.slice());
          else if(positions.has(obj)&&a.some((v,j)=>Math.abs(v-positions.get(obj)[j])>1e-6)){
            moving++;positions.delete(obj);
          }
        });
        if(capture)frames.push(vp.renderer.domElement.toDataURL('image/jpeg',.87).split(',')[1]);
      }
      return {frames,measures,times,moving,finishedAt,checkedDisplays,changed,inputs,angles,activeInputs};
    };
    return window.__ALL_SIMS__.flatMap((s,index)=>(s.screens||[{}]).map(({id},n)=>({index,screen:id||'',key:index+(n?'_'+id:''),code:s.code,title:s.title})));
  });
  const results=[];
  for(const variant of variants)for(const source of catalogue){
    const entry=variant===null?source:{...source,key:source.key+'v'+variant,variant};
    if(sweep&&!sweep.has(entry.key))continue;
    if(process.env.INDICES&&!process.env.INDICES.split(',').includes(String(entry.index)))continue;
    try{
      const trial=trials?.find(r=>r.code===entry.code&&(r.screen||'')===entry.screen)?.selected;
      if(trials&&!trial)throw Error('Missing parameter trial');
      const {frames,...info}=await page.evaluate(args=>window.runMotionSample(...args),[entry.index,entry.screen,!!dir,!!sweep,variant,trial]);
      if(dir)frames.forEach((image,k)=>fs.writeFileSync(path.join(dir,entry.key+'-'+k+'.jpg'),Buffer.from(image,'base64')));
      results.push({...entry,...info});
    }catch(error){console.error(entry.code,entry.key,error.message);process.exitCode=1}
    if(results.length%20===0)console.log(results.length);
  }
  if(!process.env.INDICES&&results.length!==(sweep?.size??catalogue.length*variants.length))throw Error('Missing motion samples');
  if(dir)fs.writeFileSync(path.join(dir,'motion.json'),JSON.stringify(results));
  console.log(new Set(results.map(r=>r.code)).size,'models,',results.length,'screen runs,',results.length*6,'renders');
}finally{await browser.close()}
