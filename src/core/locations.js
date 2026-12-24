import {buildStudioLightroomCanvas} from './machine_pbr.js';
// Panoramas and PBR pairs are local CC0 assets. Angles select the sightline
// at the home camera. The ground period is in scene units, not screen pixels.
const lab='university_workshop', optics='blue_photo_studio', mill='machine_shop_01';
const road='rural_asphalt_road', dusk='evening_road_01', garage='autoshop_01';
const field='autumn_meadow', alps='alps_field', city='rooftop_day', night='rooftop_night';
const hospital='hospital_room', wind='aerodynamics_workshop', hangar='small_hangar_01';
const historic='vintage_measuring_lab', pipes='industrial_pipe_and_valve_01';
const oak='wood_table', alloy='metal_plate_02', graphite='rubber_tiles';
const grass='grass_ground', paving='smooth_concrete_floor', asphalt='clean_asphalt';
const locations={
  '9.1.2':[lab,graphite,32,3],
  '9.1.4':[hangar,paving,105,6],
  '9.2.5':[optics,alloy,92,3],
  '9.2.6':[road,grass,85,5],
  '9.2.6-destek':[field,grass,130,4],
  '9.2.7':[alps,grass,175,5],
  '9.3.5-zengin':[lab,paving,110,5],
  '9.3.7-kanat':[alps,grass,270,3],
  '9.3.7-zengin':[alps,grass,37,6],
  '9.4.1-genlesme':[historic,oak,75,4],
  '9.4.6':[mill,alloy,130,3],
  '10.1.1':[road,asphalt,10,4],
  '10.1.2':[road,asphalt,184,3],
  '10.1.3-fren':[dusk,asphalt,55,5],
  '10.2.1-destek':[mill,oak,38,4],
  '10.2.5':[field,grass,15,4],
  '10.2.5-zengin':[night,paving,211,4],
  '10.3.4-zengin':[historic,oak,228,3],
  '10.3.6':[garage,graphite,22,2],
  '10.3.7':[lab,graphite,260,4],
  '10.4.6':[city,paving,137,4],
  '10.4.6-doppler':[dusk,asphalt,152,4],
  '10.4.7':[mill,oak,170,5],
  '11.1.2-zengin':[hangar,paving,231,5],
  '11.1.2-destek':[lab,graphite,8,3],
  '11.1.3-zengin':[field,grass,90,6],
  '11.1.4-destek':[mill,oak,19,3],
  '11.1.5-asansor':[city,paving,243,5],
  '11.1.10':[alps,grass,215,5],
  '11.1.10-yatay':[road,grass,114,4],
  '11.1.10-kepler':[null,null,0,1],
  '11.2.2-zengin':[lab,graphite,59,2],
  '11.2.3':[historic,oak,155,4],
  '11.2.11-zengin':[field,grass,227,3],
  '11.2.13-iletim':[alps,grass,315,4],
  '11.3.7':[optics,alloy,20,3],
  '11.3.10-goz':[hospital,paving,19,4],
  '11.3.10-zengin':[optics,graphite,174,2],
  '12.1.4-zengin':[field,grass,295,6],
  '12.2.6-zengin':[garage,paving,301,5],
  '12.3.7':[hospital,paving,215,5],
  '12.3.7-zengin':[hospital,paving,135,4],
  '12.4.2-compton':[wind,alloy,272,4],
  '12.4.2-destek':[historic,oak,300,3],
  '12.4.3':[night,asphalt,80,5],
  '12.4.4':[lab,graphite,333,3],
  '12.4.6':[wind,alloy,100,3],
  '12.4.8':[pipes,paving,46,5]
};
const cache=new Map(),views=new WeakMap();
function load(name){
  if(!name||typeof Image==='undefined')return;
  if(cache.has(name))return cache.get(name);
  const img=new Image();
  const ready=new Promise(resolve=>{
    img.onload=()=>{
      resolve(true);
      window.dispatchEvent(new Event('tymm:sprite-loaded'));
    };
    img.onerror=()=>resolve(false);
  });
  img.src='./assets/lab/locations/'+name+'.webp';
  const entry={img,ready};
  if(cache.size>=9)cache.delete(cache.keys().next().value);
  cache.set(name,entry);
  return entry;
}

export function bindLocation(ctx,code){
  views.delete(ctx);
  const spec=locations[code];
  if(!spec?.[0])return;
  const entry=load(spec[0]);
  if(entry)views.set(ctx,{...entry,spec});
}

// Sample a continuous window even when the azimuth crosses the panorama seam.
export function drawLocation(ctx,x,y,w,h,alpha,sky=false){
  const view=views.get(ctx);
  if(!view?.img.naturalWidth||!view.img.complete||w<=0||h<=0)return false;
  const {img,spec}=view;
  const W=img.naturalWidth,H=img.naturalHeight;
  const sw=Math.min(W*.55,Math.max(W*.22,w/h*H*.24));
  const sh=Math.min(H*.67,sw*h/w);
  const sx=((spec[2]/360+.25)*W-sw/2+W)%W;
  const sy=H*.5-sh*(sky?.72:.43);
  const first=Math.min(sw,W-sx),split=first*w/sw;
  ctx.save();
  ctx.globalAlpha*=alpha;
  ctx.drawImage(img,sx,Math.max(0,sy),first,sh,x,y,split,h);
  if(first<sw)ctx.drawImage(img,0,Math.max(0,sy),sw-first,sh,x+split,y,w-split,h);
  ctx.restore();
  return true;
}

function groundTexture(vp,img,period,normal){
  const T=vp.THREE,t=vp.track(new T.Texture(img));
  if(!normal)t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.repeat.set(48/period,48/period);
  t.anisotropy=Math.min(8,vp.renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate=true;
  return t;
}

// Keep set dressing outside the apparatus hierarchy so measurements, camera
// bounds, picking and exploded views continue to use the physical model only.
export function installLocation(vp,code){
  const spec=locations[code];
  if(!spec||!vp.stageGroup||!vp.scene||!vp.renderer)return;
  const T=vp.THREE;
  const [name,material,yaw,period]=spec;
  const set=new T.Group();
  vp.scene.add(set);
  vp.locationSet=set;
  const bench=vp._benchMeta;
  const entries=name?[load(name),load(material+'_diff'),load(material+'_nor_gl')]:[];
  vp.locationReady=Promise.all(entries.map(e=>e.ready)).then(ok=>{
    if(vp.locationSet!==set||ok.includes(false))return false;
    if(name){
      const pano=vp.track(new T.Texture(entries[0].img));
      pano.colorSpace=T.SRGBColorSpace;
      pano.wrapS=T.RepeatWrapping;
      pano.needsUpdate=true;
      // Defocus the distant panorama without blurring any near apparatus.
      const sky=new T.Mesh(vp.track(new T.SphereGeometry(72,64,40)),
        vp.track(new T.MeshBasicMaterial({map:pano,side:T.BackSide,depthWrite:false,fog:false,toneMapped:false})));
      sky.material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
          'diffuseColor *= texture2D(map,vMapUv,1.85);');
      };
      sky.scale.x=-1;
      sky.rotation.y=yaw*Math.PI/180;
      sky.renderOrder=-10000;
      sky.frustumCulled=false;
      set.add(sky);
      set.userData.sky=sky;
      // Blend only the reflection field. Preserve the original photograph,
      // the direct lights and the independent high-contrast environment.
      if(vp._pmremGenerator && !vp._contextLost){
        const canvas=buildStudioLightroomCanvas(true);
        const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
        const offset=Math.round(w*yaw/360);
        c.globalAlpha=.57;
        c.drawImage(entries[0].img,offset,0,w,h);
        c.drawImage(entries[0].img,offset-w,0,w,h);
        const tex=new T.CanvasTexture(canvas);
        tex.colorSpace=T.SRGBColorSpace;
        tex.mapping=T.EquirectangularReflectionMapping;
        try{
          const probe=vp.track(vp._pmremGenerator.fromEquirectangular(tex));
          set.userData.reflection=probe.texture;
        }finally{tex.dispose();}
      }
      // Fade the floor into the photographed far field. The centre is
      // opaque and receives real-time shadows from the moving rig.
      const geo=vp.track(new T.CircleGeometry(24,96,0,Math.PI*2));
      const fade=document.createElement('canvas');
      fade.width=fade.height=128;
      const c=fade.getContext('2d'),g=c.createRadialGradient(64,64,22,64,64,63);
      g.addColorStop(0,'white');g.addColorStop(1,'black');c.fillStyle=g;c.fillRect(0,0,128,128);
      const floor=new T.Mesh(geo,vp.track(new T.MeshStandardMaterial({
        map:groundTexture(vp,entries[1].img,period,false),
        normalMap:groundTexture(vp,entries[2].img,period,true),
        normalScale:new T.Vector2(.48,.48),color:0x999fa3,
        metalness:material===alloy?.46:.04,roughness:material===grass?.96:.67,
        alphaMap:vp.track(new T.CanvasTexture(fade)),transparent:true,depthWrite:false
      })));
      const turf=vp.simRoot.getObjectByName('infield');
      if(turf&&material===grass){
        turf.material=vp.track(floor.material.clone());
        turf.material.alphaMap=null;
        turf.material.transparent=false;
        turf.material.depthWrite=true;
        turf.material.map=groundTexture(vp,entries[1].img,24,false);
        turf.material.normalMap=groundTexture(vp,entries[2].img,24,true);
        turf.material.color.setHex(0xa3b697);
        turf.receiveShadow=true;
      }
      floor.rotation.x=-Math.PI/2;
      floor.position.y=(bench?.yTop??0)-.002;
      floor.receiveShadow=true;
      floor.renderOrder=-900;
      set.add(floor);
      roadside(vp,set,code,entries[1].img);
    }
    set.userData.ready=true;
    if(!vp._contextLost)vp.render();
    return true;
  });
}

export function showLocation(vp){
  const set=vp.locationSet;
  if(!set)return;
  const active=!!set.userData.ready&&document.documentElement.dataset.a11yContrast!=='more';
  if(set.userData.reflection){
    const base=vp._envRT?.texture||vp._envRT;
    vp.scene.environment=active&&vp.theme!=='midnight'?set.userData.reflection:base;
  }
  set.visible=active;
  vp.stageGroup.visible=!active;
  if(vp._benchMeta?.group)vp._benchMeta.group.visible=!active;
  if(!active)return;
  const sky=set.userData.sky;
  if(sky){
    sky.position.copy(vp.camera.position);
    sky.material.color.setScalar(vp.theme==='midnight'?.32:.57);
  }
}

// Keep road shoulders continuous past the calibrated measuring section.
// These pieces never define the limits of travel or the wheel radius.
function roadside(vp,set,code,source){
  const roads={
    '10.1.1':[3.625,.68,.09], '10.1.2':[3.6,.46,.085],
    '10.1.3-fren':[5.75,1.1,0], '10.4.6-doppler':[2.97,.47,.16]
  };
  if(!roads[code])return;
  const T=vp.THREE,[end,half,y]=roads[code];
  const paint=vp.track(new T.MeshStandardMaterial({color:0xe5e2cf,roughness:.8}));
  const post=vp.track(new T.MeshStandardMaterial({color:0x485361,roughness:.55,metalness:.62}));
  const asphaltMat=vp.track(new T.MeshStandardMaterial({map:groundTexture(vp,source,10,false),
    color:0x929baa,roughness:.91}));
  const unit=vp.track(new T.BoxGeometry());
  function strip(mat,x,h,z,w,b,d){
    const o=new T.Mesh(unit,mat);
    o.position.set(x,h,z);
    o.scale.set(w,b,d);
    o.receiveShadow=true;
    set.add(o);
  }
  const run=14-end;
  for(const side of [-1,1]){
    const x=side*(end+run/2);
    strip(asphaltMat,x,y-.083,0,run,.165,half*2);
    strip(paint,x,y+.002,.87*half,run,.004,.018);
    strip(paint,x,y+.002,-.87*half,run,.004,.018);
    for(let i=.44;i<run-.22;i+=.84)strip(paint,side*(end+i),y+.003,0,.36,.006,.023);
    for(let i=.25;i<run;i+=1.24){
      const px=side*(end+i);
      strip(post,px,y+.128,-half-.085,.04,.41,.046);
      strip(paint,px,y+.275,-half-.085,.044,.068,.049);
    }
    strip(post,x,y+.185,-half-.065,run,.084,.029);
  }
}

const surfaces={grass,alloy,plaster:paving,asphalt,oak};
export function materialDetail(ctx,type,x,y,w,h,alpha){
  const source=surfaces[type];
  if(!source||!views.has(ctx))return;
  const entry=load(source+'_diff');
  if(!entry?.img.naturalWidth)return;
  const img=entry.img;
  const span=Math.max(1,w,h);
  ctx.save();
  ctx.globalAlpha*=Math.min(.76,alpha);
  ctx.drawImage(img,0,0,img.width*w/span,img.height*h/span,x,y,w,h);
  // Long polished pieces pick up a narrow reflection of the same location.
  const view=views.get(ctx);
  if(type==='alloy'&&span>22&&view.img.complete&&view.img.naturalWidth){
    const source=view.img;
    ctx.globalAlpha*=.54;
    ctx.globalCompositeOperation='soft-light';
    ctx.translate(x,y);
    if(h>w){ctx.rotate(Math.PI/2);ctx.translate(0,-w);}
    ctx.drawImage(source,0,source.height*.29,source.width,source.height*.42,0,0,span,Math.min(w,h));
  }
  ctx.restore();
}

// Bake a reflected rectangular key, strip light and Fresnel edge on a unit
// sphere. The cached map is independent of world position and pixel density.
const highlights=new Map();
export function polishedSphere(ctx,x,y,r,color){
  if(r<4||!views.has(ctx)||!/^#[a-f\d]{6}$/i.test(color))return false;
  let canvas=highlights.get(color);
  if(!canvas){
    canvas=document.createElement('canvas');
    canvas.width=canvas.height=160;
    const c=canvas.getContext('2d'),pixels=c.createImageData(160,160);
    const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
    for(let j=0;j<160;j++)for(let i=0;i<160;i++){
      const a=(i-79.5)/80,b=(j-79.5)/80;
      const z2=1-a*a-b*b;
      if(z2<=0)continue;
      const z=Math.sqrt(z2),u=2*z*a,v=2*z*b;
      const edge=(1-z)**3;
      const key=Math.max(0,.59*z-.44*a-.67*b);
      const strip=Math.exp(-(((u-.83)/.055)**2+((v+.22)/.55)**6));
      const softbox=Math.exp(-(((u+.48)/.31)**8+((v+.57)/.16)**8));
      const glint=Math.exp(-(((u+.48)/.13)**2+((v+.57)/.09)**2));
      const fill=.32+.75*key+.22*Math.max(0,b)+.3*edge;
      const offset=(j*160+i)*4;
      for(let k=0;k<3;k++){
        const glow=softbox*.59+glint*.43+strip*.56+edge*.57;
        pixels.data[offset+k]=rgb[k]*fill+(255-rgb[k]*fill)*glow;
      }
      pixels.data[offset+3]=255*Math.min(1,z2*40);
    }
    c.putImageData(pixels,0,0);
    if(highlights.size>=24)highlights.delete(highlights.keys().next().value);
    highlights.set(color,canvas);
  }
  ctx.drawImage(canvas,x-r,y-r,2*r,2*r);
  return true;
}

// Continuous dust filaments at several spatial frequencies. Fixed seed keeps
// the sky stationary when the orbital solver is paused or stepped.
let deepField;
export function starField(c,x,y,w,h){
  if(!deepField){
    const a=document.createElement('canvas');
    a.width=1536;a.height=864;
    const p=a.getContext('2d');
    let seed=31229;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    p.fillStyle='#030714';p.fillRect(0,0,a.width,a.height);
    p.globalCompositeOperation='lighter';
    for(let i=0;i<3200;i++){
      const u=rand()*1536,v=u*.39+139+Math.sin(u*.007)*39+22*Math.sin(u*.016);
      const b=v+(rand()+rand()+rand()-1.5)*161;
      const r=5+rand()**3*89;
      const g=p.createRadialGradient(u,b,0,u,b,r);
      g.addColorStop(0,i%3?'#435a970b':'#a4637a0e');g.addColorStop(1,'#04051400');
      p.fillStyle=g;p.fillRect(u-r,b-r,2*r,2*r);
    }
    for(let i=0;i<13500;i++){
      const u=rand()*1536,v=i%2?rand()*864:u*.39+139+(rand()+rand()-1)*212;
      const r=.2+rand()**11*1.2;
      p.globalAlpha=.18+rand()*.8;
      p.fillStyle=i%6===0?'#ffe1ab':'#bddbff';
      p.fillRect(u,v,r,r);
      if(i%108===0){
        const g=p.createRadialGradient(u,v,0,u,v,7);
        g.addColorStop(0,'#ecfcff');g.addColorStop(.23,'#8eaaff71');g.addColorStop(1,'#658afa00');
        p.fillStyle=g;p.fillRect(u-7,v-7,14,14);
      }
    }
    deepField=a;
  }
  c.drawImage(deepField,x,y,w,h);
}
