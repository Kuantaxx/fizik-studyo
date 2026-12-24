import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({
  ...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),
  args:['--enable-unsafe-swiftshader']
});
try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.goto(new URL('?sim=9.2.6',process.env.SIM_TEST_URL||'http://127.0.0.1:8080/').href);
  await page.waitForFunction(()=>window.__appState__?.activeSim);
  const result=await page.evaluate(async()=>{
    const {ALL_SIMS}=await import('/src/sims/index.js');
    const {LabViewport3D}=await import('/src/core/engine3d.js');
    const {exhibitStyle}=await import('/src/core/exhibit_style.js');
    const {getSimSprite,drawSimSprite}=await import('/src/sims/realistic_sprites.js');
    const canvas=document.createElement('canvas');
    canvas.width=300;canvas.height=240;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    const errors=[],tested=new Set();
    let contacts=0,sprites=0;
    for(const key of ['ev_car','sports_car_red','gt_racecar','formula_car','car_rear','sedan','lab_cart','red_lab_cart','heavy_truck']){
      for(let i=0;i<150&&!getSimSprite(key);i++)await new Promise(resolve=>setTimeout(resolve,20));
      for(const flipX of [true,false]){
        c.clearRect(0,0,300,240);
        drawSimSprite(c,key,150,220,268,{anchorY:'bottom',flipX});
        for(const x of [0,150]){
          const pixels=c.getImageData(x,218,150,2).data;
          if(!pixels.some((v,i)=>i%4===3&&v>127))errors.push([key,flipX,x]);
        }
        sprites++;
      }
    }
    const vp=new LabViewport3D(document.createElement('div'));
    await vp.ensureReady();
    const T=vp.THREE;
    for(const sim of ALL_SIMS){
      const extremes={
        'FİZ.9.2.6':{radius:2},
        'FİZ.11.1.2-zengin':{planet:'moon',h:25,vCart:12},
        'FİZ.10.2.1-destek':{massKg:1,forceN:50,distM:10}
      };
      const screens=sim.screens?.length?sim.screens:[{}];
      const extra=extremes[sim.code];
      for(const screen of extra?[...screens,{...screens[0],extra}]:screens){
        const st={t:0,activeScreen:screen.id,syncUI(){},...Object.fromEntries(sim.controls.map(c=>[c.id,c.default]))};
        Object.assign(st,screen.extra);
        sim.init?.(st);
        vp.clear();vp.setExhibitStyle(exhibitStyle(sim));
        const r=sim.setup3D(vp,st);
        for(const frame of [0,28,screen.extra?360:112]){
          for(let j=frame===28?0:28;j<frame&&!st.finished;j++){
            st.t+=1/60;
            sim.update?.(st,1/60);
          }
          const t=st.t;
          sim.update3D?.(vp,r,st,1/60);
          vp.simRoot.updateMatrixWorld(true);
          const cars=[],surfaces=[];
          function visit(o){
            if(!o.visible)return;
            if(o.children.some(c=>c.name==='rollingWheel')){cars.push(o);return;}
            if(o.isMesh&&!o.material?.transparent&&!o.isInstancedMesh)surfaces.push(o);
            o.children.forEach(visit);
          }
          visit(vp.simRoot);
          if(!cars.length)break;
          tested.add(sim.code);
          for(const car of cars){
            const down=new T.Vector3(0,-1,0).transformDirection(car.matrixWorld);
            const wheels=car.children.filter(o=>o.name==='rollingWheel');
            if(wheels.length!==4)errors.push([sim.code,'axles']);
            for(const wheel of wheels){
              const ray=new T.Raycaster(wheel.getWorldPosition(new T.Vector3()),down,0,2);
              const hit=ray.intersectObjects(surfaces,false)[0];
              const tread=wheel.isMesh?wheel:wheel.children[0];
              const geo=tread.geometry.parameters;
              const radius=geo.points ? Math.max(...geo.points.map(p=>p.x))
                : geo.radiusBottom??(geo.radius+geo.tube);
              const gap=hit?.distance-radius*wheel.getWorldScale(new T.Vector3()).y;
              // Painted road markings may project up to .004 above the deck.
              if(!(gap>=-.005&&gap<=.001))errors.push([sim.code,screen.id,t,gap]);
              contacts++;
            }
          }
        }
      }
    }
    vp.dispose();
    return {sprites,contacts,codes:[...tested],errors};
  });
  console.log(JSON.stringify(result));
  assert.ok(result.codes.length>=18);
  assert.deepEqual(result.errors,[]);
}finally{await browser.close();}
