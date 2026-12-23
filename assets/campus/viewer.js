import {buildingLabels} from './labels.js'
import {adaptiveQuality} from './quality.js'
import {showEntrance,visit,navigate,bindBuildings,sites,allSims,favoriteSites} from './destinations.js'
import {walking} from './walk.js'
import {buildPark,parkViews,slugs,names,captureMetals} from './park.js'
import {controlsForPark} from './controls.js'
import {addDetail} from './detail.js'
import {finish,reflect,captureCampus,visibleView,campusEnv} from './materials.js'
import {createPass} from "./ao.js"
import {loadCityGLB} from '../../src/core/city_webgl/postfx_and_glb.js'
const T=window.THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,1,2300)
// The campus pass already resolves 4x MSAA. Only a full-screen quad reaches the canvas.
let renderer
try{
 renderer=new T.WebGLRenderer({antialias:false,depth:false})
}catch(err){
 console.error(err)
 const lb=document.querySelector('#loader'),out=document.querySelector('output'),btn=document.querySelector('#retry')
 if(out)out.textContent='Bu cihazda 3B grafik (WebGL) başlatılamadı.'
 if(lb)lb.classList.add('error')
 if(btn){btn.hidden=false;btn.textContent='Ana sayfaya dön';btn.onclick=()=>visit('home')}
 throw err
}
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.08
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
document.body.append(renderer.domElement)
renderer.domElement.addEventListener('webglcontextlost',e=>{
 e.preventDefault()
 setLoad('Grafik bağlantısı kesildi.',100,true)
})
const controls=new T.OrbitControls(camera,renderer.domElement)
controls.maxPolarAngle=1.402
controls.maxDistance=720
controls.minDistance=33
if(T.TOUCH)controls.touches={ONE:T.TOUCH.ROTATE,TWO:T.TOUCH.DOLLY_PAN}
const sun=new T.DirectionalLight(0xffe2b7,2.95)
sun.position.set(-175,183,87)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-267,right:267,top:267,bottom:-267,near:1,far:650})
const shadowRes=matchMedia('(pointer: coarse)').matches||(navigator.deviceMemory&&navigator.deviceMemory<=4)?2048:4096
sun.shadow.mapSize.set(shadowRes,shadowRes)
sun.shadow.normalBias=.13
sun.shadow.bias=-.00009
scene.background=new T.Color(0xc6dae0)
scene.fog=new T.FogExp2(0xc0d6e0,.00056)
const hemi=new T.HemisphereLight(0xfffaff,0xc1cce4,.99)
let sunHour=14.5
const focusRing=new T.Mesh(new T.RingGeometry(.86,1,48),new T.MeshBasicMaterial({color:0xffd98a,transparent:true,opacity:.78,side:T.DoubleSide,depthWrite:false}))
focusRing.rotation.x=-Math.PI/2;focusRing.position.y=.35;focusRing.visible=false
scene.add(sun,hemi,focusRing)
const sky=new T.Mesh(new T.SphereGeometry(1550,40,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 uniforms:{panorama:{value:null},tint:{value:new T.Color(1,1,1)}},
 fragmentShader:`varying vec3 dir;
 uniform sampler2D panorama;
 uniform vec3 tint;
 void main(){
  vec3 d=normalize(dir);
  vec2 uv=vec2(.5+atan(d.z,d.x)/6.2831853-.31,.515+asin(d.y)/3.1415926);
  vec3 clouds=texture2D(panorama,uv).rgb;
  gl_FragColor=vec4(mix(vec3(.71,.779,.82),clouds*1.13,smoothstep(-.04,.21,d.y))*tint,1.);
 }`

}))
scene.add(sky)
async function loadSky(){
 const panorama=await new T.TextureLoader().loadAsync('./scans/sky.jpg')
 panorama.wrapS=T.RepeatWrapping
 panorama.colorSpace=T.SRGBColorSpace
 sky.material.uniforms.panorama.value=panorama
}
const views={
 kampus:[[-48,355,310,8,1,-24],[-236,301,-352,0,7,-24],[34,74,131,0,7,-12],[3,19,155,0,7,0],[-33,18,91,-61,7,45],[23,24,29,0,3,0],
 [-104,34,22,-134,7,-35],[-102,32,-111,-134,4,-165],[-25,31,-40,-61,10,-99],[96,30,-112,61,5,-166],
 [-98,32,84,-134,7,25],[-28,33,-104,-61,10,-166],[126,20,152,130,8,78],
 [29,26,-122,0,14,-166],[83,29,114,61,1,84],[37,40,-37,0,13,-98],
 [97,42,-54,61,5,-99],[-139,23,87,-173,7,50],
 [-39,16,10,-61,7,-44],[83,16,10,61,7,-44],[83,16,98,61,7,44],
 [0,114,1,0,4,-152],[57,101,205,120,5,61]],
}
views.vadi=[
 [430,275,235,360,4,-22],[225,218,-284,368,4,-13],
 [389,60,104,368,7,-16],[348,17,155,368,6,-4],
 [344,31,101,368,9,-19],[305,30,108,274,7,43],
 [498,32,-29,470,7,-104],[238,30,-39,274,8,-106],
 [519,42,133,470,21,36],[184,499,565,177,3,-25],
 [258,30,37,219,8,-24]
]
views.kampus.push([-63.3,1.51,19.65,-62.38,1.03,15.83],[-55,2,25,-49,3.44,21])
views.vadi.push([367.67,1.57,76.87,367.9,1.115,73],[311,3,-20,317,5.1,-12])
views.park=parkViews
views.kampus.push([6.4,1.42,58.65,5.35,.81,55])
views.vadi.push([367.97,1.659,73.65,368.49,1.62,73.15],[368.03,1.704,73.30,367.37,1.68,73.03])
let current,city,request=0
const isCampus=()=>current==='kampus'||current==='vadi'||current==='park'
scene.add(sun.target)
const loaderBox=document.querySelector('#loader'),loaderBar=document.querySelector('#loader-bar'),loaderPct=document.querySelector('#loader-pct'),status=document.querySelector('output')
try{
 const host=window.parent?.document?.getElementById('tf7Home')
 if(host?.dataset.surface==='dark')document.documentElement.dataset.surface='dark'
}catch{}
function setLoad(msg,pct,failed=false){
 status.textContent=msg
 if(pct!=null){loaderBar.style.width=pct+'%';loaderPct.textContent='%'+pct}
 loaderBox.classList.toggle('error',failed)
 loaderBox.classList.toggle('done',!msg&&!failed)
 retry.hidden=!failed
}
const shaded=createPass(T,renderer,camera)
const quality=adaptiveQuality()
const updateLabels=buildingLabels(camera,selectBuilding)
const graphics=document.querySelector('#graphics')
const mode=document.querySelector('#quality')
const help=document.querySelector('#walkKeys')
const cameraView=document.querySelector('#camera-view')
const pref='campus.graphics'
try{if(localStorage.getItem(pref)==='max')mode.value='max'}catch{}
let dirty=false,refresh=false,moving=false,shadowDirty=false,settleAt=0,lastShadow=-Infinity
const shadowInterval=[0,48,80],mirrorInterval=[0,32,64]
function applyMode(){
 quality.reset()
 document.body.dataset.quality=mode.value
 document.querySelector('#quality-info').textContent=mode.value==='auto'
  ?'Hareket sırasında gölge ve yansımaları cihazın hızına göre ayarlar. Durduğunda tüm ayrıntıları gösterir.'
  :'Hareket sırasında da tüm ayrıntıları korur. Daha güçlü bir cihaz gerektirebilir.'
 refresh=true
 renderer.shadowMap.needsUpdate=true
 dirty=true
}
applyMode()
mode.onchange=()=>{
 try{localStorage.setItem(pref,mode.value)}catch{}
 applyMode()
}
document.addEventListener('pointerdown',e=>{
 for(const popup of [graphics,help])if(popup.open&&!popup.contains(e.target))popup.open=false
})
window.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return
 for(const popup of [graphics,help])if(popup.open){
  e.preventDefault();e.stopImmediatePropagation()
  popup.open=false;popup.querySelector('summary').focus()
 }
},true)
function requestDraw(){dirty=moving=true}
function draw(level=0){
 const isMoving=moving
 dirty=moving=false
 const view=visibleView(camera)
 const changed=city?.userData.detail?.(camera.position,view)
 const now=performance.now()
 // Explicit invalidations (new angle, recentered sun or a final settled
 // frame) always win over the dynamic update budget.
 if(changed)shadowDirty=true
 const minShadowGap=isMoving?shadowInterval[level]:180
 if(shadowDirty&&now-lastShadow>=minShadowGap)renderer.shadowMap.needsUpdate=true
 if(renderer.shadowMap.needsUpdate){lastShadow=now;shadowDirty=false}
 sky.visible=isCampus()
 sky.position.copy(camera.position)
 if(city)reflect(renderer,scene,camera,city,controls.target,refresh,mirrorInterval[level])
 refresh=false
 shaded(scene,level)
 if(city)updateLabels(current,walker.active)
 drawMinimap()
}
const walker=walking({camera,canvas:renderer.domElement,orbit:controls,renderer,scene,sun,draw:requestDraw,exit:()=>{
 navigate(walker.zone||current)
}})
const walkStart=document.querySelector('#walkStart')
walkStart.onclick=()=>{if(isCampus())navigate(current+'/yuru')}
let glide=null,hasCam=false
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
const cancelGlide=()=>{glide=null}
function moveCam(x,y,z,a,b,c,animate=false){
 cancelGlide()
 if(animate&&hasCam&&!navigator.webdriver&&!reducedMotion.matches){
  glide={fp:camera.position.clone(),tp:new T.Vector3(x,y,z),ft:controls.target.clone(),tt:new T.Vector3(a,b,c),t0:performance.now(),dur:380}
  requestDraw()
 }else{
  camera.position.set(x,y,z);controls.target.set(a,b,c);controls.update();draw()
 }
 hasCam=true
}
const experiment=controlsForPark(renderer.domElement,camera,()=>{
 dirty=true
 renderer.shadowMap.needsUpdate=true
},(x,y,z,a,b,c)=>moveCam(x,y,z,a,b,c,true))
const facilities=document.querySelector('select[data-campus]')
const valleyMenu=document.querySelector('#valley-menu')
valleyMenu.onchange=()=>{if(valleyMenu.value)angle(+valleyMenu.value)}
facilities.onchange=()=>{if(facilities.value)angle(+facilities.value)}
function angle(i,smooth=true){
 refresh=true
 showEntrance(current,i)
 const park=current==='park'
 experiment(city,park,i)
 facilities.value=facilities.querySelector('option[value="'+i+'"]')?String(i):''
 valleyMenu.value=valleyMenu.querySelector('option[value="'+i+'"]')?String(i):''
 if(isCampus())scene.fog.density=current==="vadi"&&i===9 ? .00042 : i<=1 ? .00046 : .00058
 const close=park?i>0:isCampus() && i>=(current==='vadi'?11:23)
 controls.minDistance=close?.37:isCampus()?1.25:33
 controls.maxPolarAngle=park?Math.PI/2:close?1.667:1.402
 camera.near=close?.095:1
 camera.updateProjectionMatrix()
 const mid=park?214:current==='vadi'?(i===9?177:368):0
 const radius=park&&i===7?150:close?40:park?155:current==='vadi'?(i===9?453:235):267
 sun.target.position.set(mid,0,0)
 sun.position.set(mid-175,isCampus()?164:183,isCampus()?178:87)
 if(current==='vadi'&&i===9)sun.position.sub(sun.target.position).multiplyScalar(2).add(sun.target.position)
 Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,far:radius>400?1200:650})
 sun.shadow.camera.updateProjectionMatrix()
 renderer.shadowMap.needsUpdate=true
 const [x,y,z,a,b,c]=views[current][i]
 if(close){
  sun.target.position.set(a,0,c)
  sun.position.set(a-175,164,c+178)
 }
 sun.shadow.normalBias=close?.021:.13
 sun.shadow.bias=close?-.000016:-.00009
 const focusedSite=!park&&i>0&&sites.find(s=>s.area===current&&s.view===i)
 if(focusedSite){const rad=focusedSite.area==='vadi'?28:20;focusRing.position.set(focusedSite.x,.35,focusedSite.z);focusRing.scale.set(rad,rad,1);focusRing.visible=true}
 else focusRing.visible=false
 if(sunHour!==14.5)applySunTime(sunHour,false)
 moveCam(x,y,z,a,b,c,smooth)
 cameraView.value=i<=3?String(i):''
 checkQuestProgress(current,i)
}
function resize(){
 camera.aspect=innerWidth/innerHeight
 camera.fov=walker.active?(innerWidth>innerHeight?66:78):2*Math.atan(Math.tan(Math.PI/10)*Math.max(1,1.5/camera.aspect))*180/Math.PI
 camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.setSize(innerWidth,innerHeight)
 draw()
}
controls.addEventListener('change',requestDraw)
controls.addEventListener('start',()=>{cancelGlide();cameraView.value=''})
window.addEventListener('resize',resize)
bindBuildings(renderer.domElement,camera,()=>walker.active||current==='park'?null:city,selectBuilding)
function selectBuilding(area,view){
 // Only the separate entrance button opens a hall or catalogue.
 dismissHint()
 if(location.hash!=='#'+area)history.replaceState(null,'','#'+area)
 if(area===current)angle(view)
 else show(area,view)
}
let campusModel,parkPromise,parkWarmup=0
async function ensurePark(model){
 if(model.userData.experiments)return model.userData.experiments
 const exp=await (parkPromise??=buildPark(model,sky.material.uniforms.panorama.value))
 model.userData.experiments=exp
 sky.visible=true
 captureMetals(renderer,scene,sky)
 dirty=true;renderer.shadowMap.needsUpdate=true
 return exp
}
async function load(){
 setLoad('Bilim yerleşkesi indiriliyor…',14)
 const [model]=await Promise.all([loadCityGLB(T,'./kampus.glb',{cache:false,onProgress:({phase,percent})=>{
  if(phase==='download'&&percent!=null)setLoad('Bilim yerleşkesi indiriliyor…',14+Math.round(percent*.42))
  else if(phase==='parse')setLoad('Deney alanları hazırlanıyor…',58)
 }}),loadSky()])
 setLoad('Laboratuvarlar ve çevre kuruluyor…',66)
 await finish(model,null)
 setLoad('Yerleşke detayları tamamlanıyor…',86)
 model.userData.onDetailReady=()=>{dirty=true}
 await addDetail(model)
 return model
}
const retry=document.querySelector('#retry')
retry.onclick=()=>location.reload()
async function show(id,start=0,onFoot=false){
 const seq=++request
 if(!campusModel)setLoad('Yerleşke hazırlanıyor…',10)
 try{
 const model=await (campusModel??=load())
 if(seq!==request)return
 cancelGlide();walker.stop()
 const sameArea=current===id
 if(city)scene.remove(city)
 current=id;city=model;scene.add(model)
 walkStart.hidden=!isCampus()
 camera.fov=2*Math.atan(Math.tan(Math.PI/10)*Math.max(1,1.5/camera.aspect))*180/Math.PI
 document.querySelectorAll('[data-campus]').forEach(b=>b.hidden=id!=='kampus')
 sun.position.set(-175,isCampus()?164:183,isCampus()?178:87)
 sun.intensity=isCampus()?3.49:2.95
 sun.color.setHex(isCampus()?0xffedda:0xffe2b7)
 cameraView.hidden=id==='park'
 quality.reset();refresh=true;settleAt=0
 valleyMenu.hidden=id!=='vadi'
 const urban=!model.getObjectByName('Sea')
 scene.fog.density=isCampus() ? .00049 : urban ? .00116 : .00056
 controls.maxDistance=current==='vadi'?930:current==='kampus'?600:urban?390:720
 renderer.shadowMap.needsUpdate=true
 if(isCampus()){
  sky.visible=true
  captureCampus(renderer,scene,sky)
 }
 if((id==='park'||onFoot)&&!model.userData.experiments){
  setLoad('Açık hava Fizik Parkı kuruluyor…',92)
  await ensurePark(model)
  if(seq!==request)return
 }
 document.querySelectorAll('[data-city]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.city===id))
 if(onFoot&&isCampus()){
  experiment(city,false,0)
  walker.start(city,id)
 }else angle(start,sameArea)
 setLoad('',100)
 document.body.dataset.ready=id
 if(!model.userData.experiments&&!parkWarmup){
  parkWarmup=setTimeout(()=>ensurePark(model).catch(()=>{}),1200)
 }
 }catch(e){console.error(e);setLoad('Model yüklenemedi.',100,true);campusModel=null}
}
const sunSlider=document.querySelector('#sun-hour'),sunLabel=document.querySelector('#sun-label')
function applySunTime(h,redraw=true){
 sunHour=h
 const hh=String(Math.floor(h)).padStart(2,'0'),mm=String(Math.round((h%1)*60)).padStart(2,'0')
 if(sunLabel)sunLabel.textContent=hh+':'+mm
 const t=(h-6)/14
 const az=(t-.5)*Math.PI*1.05
 const el=Math.max(.08,Math.sin(Math.min(1,Math.max(0,t))*Math.PI)*1.12)
 const dist=295
 const tx=sun.target.position.x,tz=sun.target.position.z
 sun.position.set(tx+Math.sin(az)*Math.cos(el)*dist,Math.sin(el)*dist,tz+Math.cos(az)*Math.cos(el)*dist)
 const night=Math.max(0,Math.min(1,(h-19)/2))
 const warm=Math.max(0,1-Math.abs(el-.38)*2.6)
 sun.intensity=night>0?3.49*(1-night*.78)+.35*night:1.6+Math.sin(Math.min(1,Math.max(0,t))*Math.PI)*2.0
 sun.color.setHex(night>.5?0x8eaad6:warm>.35?0xffc482:0xffedda)
 hemi.intensity=.99*(1-night*.68)
 const bg=new T.Color(0xc6dae0).lerp(new T.Color(0xe6b58a),warm*.45).lerp(new T.Color(0x162235),night)
 scene.background.copy(bg)
 scene.fog.color.copy(bg)
 sky.material.uniforms.tint.value.setRGB(1-night*.74+warm*.06,1-night*.76-warm*.06,1-night*.66-warm*.14)
 campusEnv.night.value=night
 if(campusEnv.monumentGlow)campusEnv.monumentGlow.opacity=night*.36
 if(campusEnv.monumentLamps)campusEnv.monumentLamps.emissiveIntensity=night*2.2
 if(campusEnv.monumentLight)campusEnv.monumentLight.intensity=night*18
 renderer.shadowMap.needsUpdate=true
 if(redraw)dirty=true
}
if(sunSlider)sunSlider.oninput=()=>applySunTime(+sunSlider.value)
document.querySelector('#reset-view').onclick=()=>{if(current)angle(0)}
const searchToggle=document.querySelector('#search-toggle'),searchBox=document.querySelector('#search-box'),searchInput=document.querySelector('#campus-search'),searchResults=document.querySelector('#search-results')
const hintBox=document.querySelector('#campus-hint'),hintClose=document.querySelector('#hint-close')
function dismissHint(){
 if(hintBox)hintBox.hidden=true
 try{localStorage.setItem('campus.hint','off')}catch{}
}
if(hintClose)hintClose.onclick=dismissHint
try{if(!navigator.webdriver&&localStorage.getItem('campus.hint')!=='off'&&hintBox)hintBox.hidden=false}catch{}
const gradeView={9:4,10:20,11:18,12:19}
function renderSearch(){
 const q=searchInput.value.trim().toLocaleLowerCase('tr')
 searchResults.replaceChildren()
 const items=[],favs=favoriteSites()
 for(const s of sites){
  const sel=document.querySelector(s.area==='vadi'?'#valley-menu':'select[data-campus]')
  const label=sel?.querySelector('option[value="'+s.view+'"]')?.textContent
  if(!label)continue
  if(!q||(label+' '+(s.title||'')).toLocaleLowerCase('tr').includes(q)){
   const isFav=favs.has(s.area+'-'+s.view)
   items.push({fav:isFav,title:(isFav?'★ ':'')+label,tag:s.area==='vadi'?'Vadi':'Kampüs',go:()=>{selectBuilding(s.area,s.view)}})
  }
 }
 if(!q)items.sort((a,b)=>Number(b.fav)-Number(a.fav))
 names.forEach((n,i)=>{
  if(!q||n.toLocaleLowerCase('tr').includes(q))items.push({title:n,tag:'Fizik Parkı',go:()=>navigate('park/'+slugs[i])})
 })
 if(q){
  for(const sim of allSims()){
   if((sim.title+' '+sim.theme+' '+sim.grade+'. sınıf '+sim.code).toLocaleLowerCase('tr').includes(q)){
    items.push({title:sim.title,tag:sim.grade+'. Sınıf · '+sim.theme,go:()=>{
     const v=gradeView[Number(sim.grade)]
     if(v)selectBuilding('kampus',v)
     visit({type:'sim',code:sim.code})
    }})
   }
  }
 }
 if(!items.length){searchItems=[];const d=document.createElement('div');d.className='empty';d.textContent='Eşleşen bina veya deney bulunamadı.';searchResults.append(d);return}
 searchItems=items.slice(0,18);searchIdx=0
 searchItems.forEach((it,idx)=>{
  const b=document.createElement('button')
  b.type='button'
  if(idx===0)b.className='active'
  b.innerHTML='<span></span><small></small>'
  b.firstChild.textContent=it.title
  b.lastChild.textContent=it.tag
  b.onclick=()=>{searchBox.hidden=true;dismissHint();it.go()}
  searchResults.append(b)
 })
}
let searchItems=[],searchIdx=0
function highlightSearch(next){
 const btns=searchResults.querySelectorAll('button')
 if(!btns.length)return
 searchIdx=((next%btns.length)+btns.length)%btns.length
 btns.forEach((b,i)=>b.classList.toggle('active',i===searchIdx))
 btns[searchIdx]?.scrollIntoView({block:'nearest'})
}
function toggleSearch(force){
 const open=force!==undefined?force:searchBox.hidden
 searchBox.hidden=!open
 if(open){
  dismissHint()
  const pv=document.querySelector('#site-preview');if(pv)pv.hidden=true
  if(questBox)questBox.hidden=true
  searchInput.value='';renderSearch();searchInput.focus()
 }
}
if(searchToggle)searchToggle.onclick=()=>toggleSearch()
if(searchInput){
 searchInput.oninput=renderSearch
 searchInput.onkeydown=e=>{
  if(e.key==='ArrowDown'){e.preventDefault();highlightSearch(searchIdx+1)}
  else if(e.key==='ArrowUp'){e.preventDefault();highlightSearch(searchIdx-1)}
  else if(e.key==='Enter'&&searchItems[searchIdx]){e.preventDefault();searchBox.hidden=true;dismissHint();searchItems[searchIdx].go()}
 }
}
document.addEventListener('pointerdown',e=>{
 if(searchBox&&!searchBox.hidden&&!searchBox.contains(e.target)&&e.target!==searchToggle&&!searchToggle.contains(e.target))searchBox.hidden=true
})
document.querySelectorAll('[data-city]').forEach(el=>el.onclick=()=>{dismissHint();navigate(el.dataset.city);if(current===el.dataset.city)angle(0)})
cameraView.onchange=()=>{if(current)angle(+cameraView.value)}
function openHash(){
 const [key,preset]=location.hash.slice(1).split('/')
 const id=Object.hasOwn(views,key)?key:'kampus'
 const first=id==='kampus'?23:id==='vadi'?11:0
 show(id,id==='vadi'&&preset==='yuz'?13:id==='vadi'&&preset==='portre'?14:id==='kampus'&&preset==='bank'?25:id==='park'?slugs.indexOf(preset)+1:first&&preset==='insanlar'?first:first&&preset==='agaclar'?first+1:0,preset==='yuru')
}
window.addEventListener('hashchange',openHash)
// 2D Minimap / Compass
const minimap=document.querySelector('#minimap'),mmCtx=minimap?.getContext('2d')
const mapX=x=>((x+210)/760)*308,mapY=z=>((z+215)/400)*148
const mmDir=new T.Vector3()
let lastMapKey=''
function drawMinimap(){
 if(!mmCtx||!isCampus()||walker.active)return
 camera.getWorldDirection(mmDir)
 const ang=Math.atan2(mmDir.z,mmDir.x)
 const key=current+'|'+Math.round(camera.position.x)+'|'+Math.round(camera.position.z)+'|'+Math.round(ang*30)
 if(key===lastMapKey)return
 lastMapKey=key
 mmCtx.clearRect(0,0,308,148)
 mmCtx.fillStyle='rgba(18,27,34,.92)';mmCtx.fillRect(0,0,308,148)
 const zones=[
  {id:'kampus',x:-185,z:-190,w:345,h:315,label:'LİSE',col:'rgba(201,166,91,.14)',stroke:'rgba(201,166,91,.55)'},
  {id:'park',x:165,z:-120,w:100,h:230,label:'PARK',col:'rgba(92,196,180,.14)',stroke:'rgba(92,196,180,.55)'},
  {id:'vadi',x:268,z:-175,w:255,h:305,label:'VADİ',col:'rgba(104,162,216,.14)',stroke:'rgba(104,162,216,.55)'}
 ]
 for(const z of zones){
  const rx=mapX(z.x),ry=mapY(z.z),rw=(z.w/760)*308,rh=(z.h/400)*148
  mmCtx.fillStyle=current===z.id?z.col.replace('.14','.28'):z.col
  mmCtx.strokeStyle=current===z.id?'#FFEBBE':z.stroke
  mmCtx.lineWidth=current===z.id?2:1
  mmCtx.fillRect(rx,ry,rw,rh);mmCtx.strokeRect(rx,ry,rw,rh)
  mmCtx.fillStyle=current===z.id?'#FFEBBE':'rgba(245,240,230,.65)'
  mmCtx.font='700 10px system-ui';mmCtx.fillText(z.label,rx+5,ry+13)
 }
 for(const s of sites){
  const sx=mapX(s.x),sy=mapY(s.z)
  mmCtx.fillStyle=s.area==='vadi'?'#7FE0CE':'#E5D4A8'
  mmCtx.beginPath();mmCtx.arc(sx,sy,2.4,0,Math.PI*2);mmCtx.fill()
 }
 mmCtx.fillStyle='#FFD98A';mmCtx.beginPath();mmCtx.arc(mapX(-61),mapY(84),3.2,0,Math.PI*2);mmCtx.fill()
 const cx=Math.max(6,Math.min(302,mapX(camera.position.x))),cy=Math.max(6,Math.min(142,mapY(camera.position.z)))
 mmCtx.fillStyle='rgba(255,235,190,.28)'
 mmCtx.beginPath();mmCtx.moveTo(cx,cy);mmCtx.arc(cx,cy,24,ang-.42,ang+.42);mmCtx.closePath();mmCtx.fill()
 mmCtx.fillStyle='#FF6B6B';mmCtx.beginPath();mmCtx.arc(cx,cy,4,0,Math.PI*2);mmCtx.fill()
 mmCtx.strokeStyle='#FFF';mmCtx.lineWidth=1.4;mmCtx.stroke()
 mmCtx.fillStyle='#FFEBBE';mmCtx.font='700 10px system-ui';mmCtx.fillText('K ↑',284,14)
}
if(minimap)minimap.onclick=e=>{
 const r=minimap.getBoundingClientRect()
 const wx=((e.clientX-r.left)/r.width)*760-210
 const target=wx<165?'kampus':wx<268?'park':'vadi'
 dismissHint();navigate(target)
 if(current===target)angle(0)
}
// Teacher Tour / Presentation Mode
const tourToggle=document.querySelector('#tour-toggle'),tourBar=document.querySelector('#tour-bar')
const tourPreset=document.querySelector('#tour-preset'),tourStepEl=document.querySelector('#tour-step')
const tourPrev=document.querySelector('#tour-prev'),tourNext=document.querySelector('#tour-next'),tourAdd=document.querySelector('#tour-add'),tourClose=document.querySelector('#tour-close')
const tourPresets={
 temel:[{area:'kampus',view:4,name:'9. Sınıf'},{area:'kampus',view:8,name:'Fizik Laboratuvarı'},{area:'kampus',view:14,name:'Dalga Havuzu'},{area:'kampus',view:20,name:'10. Sınıf'}],
 dalga:[{area:'kampus',view:14,name:'Dalga Havuzu'},{area:'kampus',view:15,name:'Gözlemevi'},{area:'park',view:1,name:'Fizik Parkı'}],
 uzay:[{area:'kampus',view:11,name:'Türkiye Uzay Ajansı'},{area:'kampus',view:15,name:'Gözlemevi'},{area:'vadi',view:6,name:'Havacılık ve Aerodinamik'},{area:'vadi',view:4,name:'TEKNOFEST'}]
}
let customTour=[]
try{customTour=JSON.parse(localStorage.getItem('campus.tour.custom')||'[]')}catch{}
let tourIdx=0
function activeRoute(){return tourPreset?.value==='ozel'?customTour:(tourPresets[tourPreset?.value]||tourPresets.temel)}
function renderTour(jump=false){
 const route=activeRoute()
 if(!route.length){tourStepEl.textContent='Durak yok · Binaya tıkla ve + Durak de';return}
 tourIdx=((tourIdx%route.length)+route.length)%route.length
 const stop=route[tourIdx]
 tourStepEl.textContent=(tourIdx+1)+'/'+route.length+' · '+stop.name
 if(jump){
  if(stop.area==='park')navigate('park/'+slugs[(stop.view||1)-1])
  else selectBuilding(stop.area,stop.view)
 }
}
if(tourToggle)tourToggle.onclick=()=>{
 const opening=tourBar.hidden
 tourBar.hidden=!opening
 tourToggle.setAttribute('aria-pressed',String(opening))
 if(opening){dismissHint();tourIdx=0;renderTour(true)}
}
if(tourPreset)tourPreset.onchange=()=>{tourIdx=0;renderTour(true)}
if(tourPrev)tourPrev.onclick=()=>{tourIdx--;renderTour(true)}
if(tourNext)tourNext.onclick=()=>{tourIdx++;renderTour(true)}
if(tourClose)tourClose.onclick=()=>{tourBar.hidden=true;tourToggle?.setAttribute('aria-pressed','false')}
if(tourAdd)tourAdd.onclick=()=>{
 const sel=current==='vadi'?valleyMenu:facilities
 const v=Number(sel?.value||0)
 const opt=v?sel.querySelector('option[value="'+v+'"]'):null
 const name=opt?opt.textContent:(current==='park'?'Fizik Parkı':'Genel görünüm')
 customTour.push({area:current||'kampus',view:v||1,name:name||'Durak'})
 try{localStorage.setItem('campus.tour.custom',JSON.stringify(customTour))}catch{}
 if(tourPreset)tourPreset.value='ozel'
 tourIdx=customTour.length-1
 renderTour(false)
}
const navKeys=new Set(),navFwd=new T.Vector3(),navRight=new T.Vector3(),navDelta=new T.Vector3()
const navCodes=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'])
window.addEventListener('keyup',e=>{navKeys.delete(e.code)})
window.addEventListener('blur',()=>{navKeys.clear()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)navKeys.clear()})
// Toast feedback helper
const toastEl=document.querySelector('#campus-toast')
let toastTimer=0
function showToast(msg){
 if(!toastEl)return
 toastEl.textContent=msg;toastEl.hidden=false
 clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>{toastEl.hidden=true},2400)
}
// Board / Projection Mode (H)
const boardToggle=document.querySelector('#board-toggle'),boardExit=document.querySelector('#board-exit')
function toggleBoardMode(force){
 const on=force!==undefined?force:!document.body.classList.contains('board-mode')
 document.body.classList.toggle('board-mode',on)
 if(boardToggle)boardToggle.setAttribute('aria-pressed',String(on))
 if(boardExit)boardExit.hidden=!on
 window.frameElement?.dispatchEvent(new CustomEvent('campus-board',{detail:on}))
 if(on)showToast('Tahta modu açık · Çıkmak için H')
}
if(boardToggle)boardToggle.onclick=()=>toggleBoardMode()
if(boardExit)boardExit.onclick=()=>toggleBoardMode(false)
// Clean PNG Screenshot / Postcard
const shotBtn=document.querySelector('#shot-btn')
if(shotBtn)shotBtn.onclick=()=>{
 if(!isCampus())return
 draw(0)
 try{
  const url=renderer.domElement.toDataURL('image/png')
  const a=document.createElement('a')
  const d=new Date(),stamp=d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')
  a.href=url;a.download='fizik-studyo-kampus-'+stamp+'.png'
  document.body.append(a);a.click();a.remove()
  showToast('Kampüs görüntüsü indirildi')
 }catch{showToast('Görüntü alınamadı')}
}
// Campus Discovery Quests (Hazine Avı)
const questToggle=document.querySelector('#quest-toggle'),questBox=document.querySelector('#quest-box')
const questClose=document.querySelector('#quest-close'),questSelect=document.querySelector('#quest-select')
const questStepsEl=document.querySelector('#quest-steps'),questProgEl=document.querySelector('#quest-prog'),questReset=document.querySelector('#quest-reset')
const QUEST_KEY='campus.quests.v1'
const questDefs={
 temel:[
  {id:'t1',label:'9. Sınıf binasını incele',area:'kampus',view:4},
  {id:'t2',label:'Fizik Laboratuvarına uğra',area:'kampus',view:8},
  {id:'t3',label:'Dalga Havuzunu keşfet',area:'kampus',view:14},
  {id:'t4',label:'Gözlemevine çık',area:'kampus',view:15}
 ],
 vadi:[
  {id:'v1',label:'TEKNOFEST Merkezine git',area:'vadi',view:4},
  {id:'v2',label:'Havacılık ve Aerodinamik binası',area:'vadi',view:6},
  {id:'v3',label:'Deprem ve Afet Laboratuvarı',area:'vadi',view:7},
  {id:'v4',label:'Enerji Bilimleri Merkezi',area:'vadi',view:8}
 ],
 park:[
  {id:'p1',label:(names[0]||'Foucault sarkacı')+' düzeneğini aç',area:'park',view:1},
  {id:'p2',label:(names[1]||'Newton beşiği')+' düzeneğini aç',area:'park',view:2},
  {id:'p3',label:(names[2]||'Prizma ve tayf')+' düzeneğini aç',area:'park',view:3}
 ]
}
let questDone=new Set()
try{questDone=new Set(JSON.parse(localStorage.getItem(QUEST_KEY)||'[]'))}catch{}
function saveQuests(){try{localStorage.setItem(QUEST_KEY,JSON.stringify([...questDone]))}catch{}}
function renderQuests(){
 if(!questStepsEl)return
 const qid=questSelect?.value||'temel'
 const steps=questDefs[qid]||questDefs.temel
 questStepsEl.replaceChildren()
 let doneCount=0
 for(const st of steps){
  const isDone=questDone.has(st.id)
  if(isDone)doneCount++
  const li=document.createElement('li')
  if(isDone)li.className='done'
  const sp=document.createElement('span')
  sp.textContent=(isDone?'✓ ':'○ ')+st.label
  li.append(sp)
  if(!isDone){
   const btn=document.createElement('button')
   btn.type='button';btn.textContent='Git →'
   btn.onclick=()=>{
    if(st.area==='park')navigate('park/'+slugs[(st.view||1)-1])
    else selectBuilding(st.area,st.view)
   }
   li.append(btn)
  }
  questStepsEl.append(li)
 }
 if(questProgEl)questProgEl.textContent=doneCount===steps.length?'★ Görev tamamlandı!':doneCount+'/'+steps.length+' adım tamam'
}
function checkQuestProgress(area,view){
 if(!area||!view)return
 for(const steps of Object.values(questDefs)){
  for(const st of steps){
   if(st.area===area&&st.view===view&&!questDone.has(st.id)){
    questDone.add(st.id);saveQuests();renderQuests()
    const allDone=steps.every(x=>questDone.has(x.id))
    showToast(allDone?'★ Keşif görevi tamamlandı!':'✓ Görev adımı: '+st.label)
   }
  }
 }
}
if(questToggle)questToggle.onclick=()=>{
 const opening=questBox.hidden
 questBox.hidden=!opening
 questToggle.setAttribute('aria-pressed',String(opening))
 if(opening){dismissHint();renderQuests()}
}
if(questClose)questClose.onclick=()=>{questBox.hidden=true;questToggle?.setAttribute('aria-pressed','false')}
if(questSelect)questSelect.onchange=renderQuests
if(questReset)questReset.onclick=()=>{
 const steps=questDefs[questSelect?.value||'temel']||[]
 steps.forEach(st=>questDone.delete(st.id))
 saveQuests();renderQuests()
}
renderQuests()
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  navKeys.clear()
  if(document.body.classList.contains('board-mode')){e.preventDefault();toggleBoardMode(false);return}
  if(questBox&&!questBox.hidden){e.preventDefault();questBox.hidden=true;questToggle?.setAttribute('aria-pressed','false');return}
  if(searchBox&&!searchBox.hidden){e.preventDefault();searchBox.hidden=true;return}
  if(tourBar&&!tourBar.hidden){e.preventDefault();tourBar.hidden=true;tourToggle?.setAttribute('aria-pressed','false');return}
  if(!document.body.classList.contains('walking'))visit('home')
  return
 }
 if(document.body.classList.contains('walking')||e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName||''))return
 if(navCodes.has(e.code)){
  if(e.code.startsWith('Arrow'))e.preventDefault()
  navKeys.add(e.code)
  dismissHint()
  return
 }
 if(e.key==='/'){e.preventDefault();toggleSearch(true)}
 else if(e.key==='h'||e.key==='H'){toggleBoardMode()}
 else if(e.key==='r'||e.key==='R'){if(current)angle(0)}
 else if(e.key==='1')selectBuilding('kampus',4)
 else if(e.key==='2')selectBuilding('kampus',20)
 else if(e.key==='3')selectBuilding('kampus',18)
 else if(e.key==='4')selectBuilding('kampus',19)
})
let lastAmbient=0,lastTick=0
function tick(now){
 requestAnimationFrame(tick)
 if(!isCampus()||document.hidden){lastTick=0;return}
 const dt=lastTick?Math.min(.08,(now-lastTick)/1000):.016
 lastTick=now
 campusEnv.time.value=now*.001
 if(!walker.active&&navKeys.size){
  const fwd=(navKeys.has('KeyW')||navKeys.has('ArrowUp')?1:0)-(navKeys.has('KeyS')||navKeys.has('ArrowDown')?1:0)
  const side=(navKeys.has('KeyD')||navKeys.has('ArrowRight')?1:0)-(navKeys.has('KeyA')||navKeys.has('ArrowLeft')?1:0)
  if(fwd||side){
   cancelGlide()
   cameraView.value=''
   camera.getWorldDirection(navFwd)
   navFwd.y=0
   if(navFwd.lengthSq()<1e-6)navFwd.set(0,0,-1)
   else navFwd.normalize()
   navRight.set(-navFwd.z,0,navFwd.x)
   navDelta.set(0,0,0).addScaledVector(navFwd,fwd).addScaledVector(navRight,side).normalize()
   const dist=camera.position.distanceTo(controls.target)
   const speed=Math.max(22,Math.min(260,dist*.55))*(navKeys.has('ShiftLeft')||navKeys.has('ShiftRight')?2.1:1)
   navDelta.multiplyScalar(speed*dt)
   const nx=T.MathUtils.clamp(controls.target.x+navDelta.x,-260,560)
   const nz=T.MathUtils.clamp(controls.target.z+navDelta.z,-260,260)
   const dx=nx-controls.target.x,dz=nz-controls.target.z
   controls.target.x=nx;controls.target.z=nz
   camera.position.x+=dx;camera.position.z+=dz
   controls.update()
   if(focusRing.visible&&Math.hypot(nx-focusRing.position.x,nz-focusRing.position.z)>36){
    focusRing.visible=false
    const pv=document.querySelector('#site-preview');if(pv)pv.hidden=true
   }
   dirty=moving=true
  }
 }
 if(glide){
  const u=Math.min(1,(now-glide.t0)/glide.dur)
  const e=1-(1-u)**3
  camera.position.lerpVectors(glide.fp,glide.tp,e)
  controls.target.lerpVectors(glide.ft,glide.tt,e)
  controls.update()
  dirty=moving=true
  if(u>=1){glide=null;refresh=renderer.shadowMap.needsUpdate=true}
 }
 let level=0
 if(moving&&mode.value==='auto'){
  level=quality.sample(now)
  settleAt=level?now+150:0
 }else if(settleAt){
  if(now>=settleAt){
   settleAt=0;refresh=dirty=renderer.shadowMap.needsUpdate=true
  }
 }
 if(!dirty&&!walker.active&&current!=='park'&&!reducedMotion.matches&&now-lastAmbient>=90){
  lastAmbient=now;dirty=true
 }
 if(dirty)draw(level)
}
requestAnimationFrame(tick)
resize();openHash()
