import {navigate,nearbySite,sites as campusSites,visit as enter} from './destinations.js'
import {walkingGround} from './walk-ground.js'
import {names,slugs} from './park.js'
const T=window.THREE
// yaw zero looks north (negative Z). Anchors use the original campus axes.
const places={
 kampus:[0,66,0],sinif:[-61.75,66.8,-.03],park:[212.7,123,0],
 vadi:[368,80,0],istasyon:[231,-4,.44]
}
const areas={kampus:'Bilim Lisesi',vadi:'Teknoloji Vadisi',park:'Fizik Parkı'}
export function walking({camera,canvas,orbit,renderer,scene,sun,draw,exit}){
 const ac=new AbortController(),{signal}=ac
 const hud=document.querySelector('#walkHUD'),dial=hud.querySelector('#heading'),area=hud.querySelector('#area'),targetHint=hud.querySelector('#target-hint')
 const stick=hud.querySelector('#walkStick'),pad=stick.firstElementChild
 const explore=hud.querySelector('#explore')
 const sites=[[203,17],[225,17],[203,51],[225,51],[203,91],[225,91]]
 let nearby=-1,resume=null,building=null
 function visit(){
  if(!active)return
  if(building){resetInput();enter(building.action);return}
  if(nearby<0)return
  resume={x:camera.position.x,z:camera.position.z,y:camera.position.y,yaw,pitch,mx,mz}
  navigate('park/'+slugs[nearby])
 }
 explore.onclick=visit
 const keys=new Set(),direction=new T.Vector3()
 let moving=[]
 const clear=(x,z,cx=camera.position.x,cz=camera.position.z)=>ground(x,z)>=0&&!moving.some(p=>{
  if((p.x-cx)**2+(p.z-cz)**2<.32)return false
  return (p.x-x)**2+(p.z-z)**2<.32
 })
 let active=false,ground,raf=0,prev=0,travel=0,yaw=0,pitch=0,alt=0,pan,stickID,dx=0,dy=0,zone
 let mx=NaN,mz=NaN,lastHeading
 const keysUsed=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','KeyQ','KeyE']
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function resetInput(){
  keys.clear();pan=null;stickID=null;dx=dy=0;pad.style.transform=''
  prev=0
 }
 function stop(){
  if(!active)return
  active=false;resume=null;resetInput();cancelAnimationFrame(raf);raf=0
  if(document.pointerLockElement===canvas)document.exitPointerLock()
  document.body.classList.remove('walking')
  hud.hidden=true;orbit.enabled=true
 }
 function position(){
  camera.rotation.set(pitch,yaw,0,'YXZ')
  camera.getWorldDirection(direction)
  orbit.target.copy(camera.position).addScaledVector(direction,5)
  const {x,z}=camera.position
  const next=x<165?'kampus':x<268&&z>-12&&!(x>223&&z<1)?'park':'vadi'
  const previous=building
  building=next==='park'?null:nearbySite(x,z,direction)
  if(next==='park'){
   const i=sites.findIndex(([a,b])=>Math.hypot(a-x,b-z)<9.4)
   const current=i!==-1?i:Math.abs(x-214)<3.2&&z>=5&&z<=124?6:-1
   if(nearby!==current){
    nearby=current
    explore.textContent=current<0?'':names[current]+'  ·  Deneyi aç (F)'
   }
  }else nearby=-1
  if(building&&building!==previous)explore.textContent=building.title+'  ·  Aç (F)'
  explore.hidden=nearby<0&&!building
  if(zone!==next){
   zone=next;area.textContent=areas[zone]

  }
  const spot=Math.hypot(x+61,z-66.8)<16?'sinif':Math.hypot(x-231,z+4)<10?'istasyon':zone
  if(hud.dataset.spot!==spot){
   hud.dataset.spot=spot
   hud.querySelectorAll('[data-place]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.place===spot))
  }
  const deg=(Math.round(-yaw*180/Math.PI)%360+360)%360
  if(lastHeading!==deg){
   lastHeading=deg
   dial.textContent=['K','KD','D','GD','G','GB','B','KB'][Math.round(deg/45)%8]+'  '+deg+'°'
  }
  if(targetHint){
   let best=null,bestD=Infinity
   if(zone==='park'){
    sites.forEach(([sx,sz],idx)=>{const d=Math.hypot(sx-x,sz-z);if(d<bestD){bestD=d;best={title:names[idx],x:sx,z:sz}}})
   }else{
    for(const s of campusSites){
     if(!s.action||s.area!==zone)continue
     const d=Math.hypot(s.x-x,s.z-z)
     if(d<bestD){bestD=d;best=s}
    }
   }
   if(best&&bestD<180){
    const rel=Math.atan2(best.x-x,-(best.z-z))+yaw
    const arrows=['↑','↗','→','↘','↓','↙','←','↖']
    const dirIdx=((Math.round(rel/(Math.PI/4))%8)+8)%8
    targetHint.textContent=' · '+arrows[dirIdx]+' '+best.title+' ('+Math.round(bestD)+' m)'
   }else targetHint.textContent=''
  }
  // Recenter the full-resolution sun map in steps, preserving the current time-of-day light vector.
  if(!Number.isFinite(mx)||Math.hypot(x-mx,z-mz)>16){
   const offX=sun.position.x-sun.target.position.x
   const offY=sun.position.y-sun.target.position.y
   const offZ=sun.position.z-sun.target.position.z
   mx=Math.round(x/12)*12;mz=Math.round(z/12)*12
   sun.target.position.set(mx,0,mz)
   sun.position.set(mx+offX,offY,mz+offZ)
   renderer.shadowMap.needsUpdate=true
  }
  draw()
 }
 function jump(id){
  const saved=id==='resume'?resume:null
  resume=null
  const anchor=saved?[saved.x,saved.z,saved.yaw]:(places[id]||places.kampus)
  let [x,z,a]=anchor
  let px=x,pz=z
  for(let i=1;ground(px,pz)<0&&i<300;i++){
   px=x+.21*Math.sqrt(i)*Math.cos(i*2.4)
   pz=z+.21*Math.sqrt(i)*Math.sin(i*2.4)
  }
  if(ground(px,pz)<0){
   ;[x,z,a]=places.kampus;px=x;pz=z
   for(let i=1;ground(px,pz)<0&&i<300;i++){
    px=x+.21*Math.sqrt(i)*Math.cos(i*2.4)
    pz=z+.21*Math.sqrt(i)*Math.sin(i*2.4)
   }
   window.dispatchEvent(new CustomEvent('campus-toast',{detail:'Başlangıç noktası engelli, kampüs meydanına geçildi'}))
  }
  resetInput();travel=0;yaw=a;pitch=saved?saved.pitch:id==='park'?.042:id==='istasyon'?.46:.01
  alt=Math.max(0,ground(px,pz))+1.61
  camera.position.set(px,saved?.y??alt,pz)
  mx=NaN
  if(saved){
   const offX=sun.position.x-sun.target.position.x
   const offY=sun.position.y-sun.target.position.y
   const offZ=sun.position.z-sun.target.position.z
   mx=saved.mx;mz=saved.mz
   sun.target.position.set(mx,0,mz)
   sun.position.set(mx+offX,offY,mz+offZ)
   renderer.shadowMap.needsUpdate=true
  }
  position()
 }
 function start(model,id){
  moving=(model.userData.actors||[]).filter(p=>p.route)
  ground??=walkingGround(model)
  orbit.enabled=false;active=true
  document.body.classList.add('walking')
  hud.hidden=false
  camera.fov=innerWidth>innerHeight?66:78;camera.near=.06;camera.updateProjectionMatrix()
  scene.fog.density=.00058
  Object.assign(sun.shadow.camera,{left:-72,right:72,top:72,bottom:-72,far:650})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.027;sun.shadow.bias=-.000022
  jump(resume&&id==='park'?'resume':id)
 }
 function request(){if(active&&!raf)raf=requestAnimationFrame(frame)}
 function frame(now){
  raf=0
  if(!active)return
  const dt=prev?Math.min(.15,(now-prev)/1000):.016
  prev=now
  const has=k=>Number(keys.has(k))
  const f=has('KeyW')+has('ArrowUp')-has('KeyS')-has('ArrowDown')-dy
  const right=has('KeyD')-has('KeyA')+dx
  const turn=has('ArrowLeft')-has('ArrowRight')+has('KeyQ')-has('KeyE')
  yaw+=turn*dt*1.65
  const amount=Math.min(1,Math.hypot(f,right))
  const distance=amount*dt*(has('ShiftLeft')||has('ShiftRight')?4.65:1.78)
  if(distance>0){
   const scale=distance/Math.hypot(f,right)
   const vx=(right*Math.cos(yaw)-f*Math.sin(yaw))*scale
   const vz=(-f*Math.cos(yaw)-right*Math.sin(yaw))*scale
   const p=camera.position,steps=Math.ceil(distance/.075)
   for(let i=0;i<steps;i++){
    const x=p.x,z=p.z
    if(clear(x+vx/steps,z))p.x+=vx/steps
    if(clear(p.x,z+vz/steps))p.z+=vz/steps
    travel+=Math.hypot(p.x-x,p.z-z)
   }
  }
  const gh=ground(camera.position.x,camera.position.z)
  const target=gh>=0?1.61+gh:alt
  alt+=(target-alt)*(1-Math.exp(-dt*15))
  const height=alt+(reduced.matches?0:.017*amount*Math.sin(travel*8.4))
  camera.position.y+=(height-camera.position.y)*Math.min(1,dt*24)
  if(!amount&&Math.abs(camera.position.y-target)<.001)camera.position.y=target
  position()
  if(amount||turn||Math.abs(camera.position.y-target)>.001)request()
  else prev=0
 }
 function look(x,y,sensitivity){
  yaw-=x*sensitivity
  pitch=T.MathUtils.clamp(pitch-y*sensitivity,-1.39,1.39)
  request()
 }
 window.addEventListener('keydown',e=>{
  if(!active||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.code==='KeyF'&&!e.repeat){visit();return}
  if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();exit();return}
  if(keysUsed.includes(e.code)){e.preventDefault();keys.add(e.code);request()}
 },{signal})
 window.addEventListener('keyup',e=>{keys.delete(e.code);if(active)request()},{signal})
 window.addEventListener('blur',()=>{resetInput();request()},{signal})
 document.addEventListener('visibilitychange',resetInput,{signal})
 canvas.addEventListener('pointerdown',e=>{
  if(!active||pan||document.pointerLockElement)return
  pan={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)
 },{signal})
 canvas.addEventListener('pointermove',e=>{
  if(!active||pan?.id!==e.pointerId||document.pointerLockElement)return
  look(e.clientX-pan.x,e.clientY-pan.y,e.pointerType==='touch'?.005:.0035)
  pan.x=e.clientX;pan.y=e.clientY
 },{signal})
 canvas.addEventListener('pointerup',e=>{if(pan?.id===e.pointerId)pan=null},{signal})
 canvas.addEventListener('pointercancel',e=>{if(pan?.id===e.pointerId)pan=null},{signal})
 canvas.addEventListener('lostpointercapture',()=>{pan=null},{signal})
 canvas.addEventListener('dblclick',async()=>{
  if(active&&canvas.requestPointerLock)try{await canvas.requestPointerLock()}catch{/* drag remains available */}
 },{signal})
 document.addEventListener('mousemove',e=>{
  if(active&&document.pointerLockElement===canvas)look(e.movementX,e.movementY,.0024)
 },{signal})
 function stickMove(e){
  if(e.pointerId!==stickID)return
  const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
  const r=Math.hypot(x,y)
  if(r<5){dx=0;dy=0;pad.style.transform='';request();return}
  const d=Math.max(37,r)
  dx=x/d;dy=y/d;pad.style.transform='translate('+dx*37+'px,'+dy*37+'px)'
  request()
 }
 function stickEnd(e){
  if(e.pointerId!==stickID)return
  stickID=null;dx=dy=0;pad.style.transform='';request()
 }
 stick.onpointerdown=e=>{if(stickID!=null)return;stickID=e.pointerId;stick.setPointerCapture(stickID);stickMove(e)}
 stick.onpointermove=stickMove
 stick.onpointerup=stickEnd
 stick.onpointercancel=stickEnd
 stick.onlostpointercapture=()=>{stickID=null;dx=dy=0;pad.style.transform='';request()}
 hud.querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>jump(b.dataset.place))
 hud.querySelector('#walkExit').onclick=exit
 return {start,stop,dispose(){stop();ac.abort()},get active(){return active},get zone(){return zone}}
}
