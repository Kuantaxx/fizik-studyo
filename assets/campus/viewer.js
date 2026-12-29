import {buildingLabels} from './labels.js'
import {adaptiveQuality} from './quality.js'
import {showEntrance,visit,navigate,bindBuildings,sites,allSims,favoriteSites,expoPassportSummary} from './destinations.js'
import {walking} from './walk.js'
import {buildPark,parkViews,slugs,names,captureMetals} from './park.js'
import {controlsForPark} from './controls.js'
import {addDetail} from './detail.js'
import {addExhibitionProps} from './exhibition-props.js'
import {finish,reflect,captureCampus,visibleView,campusEnv,disposeMaterials} from './materials.js'
import {createPass} from "./ao.js"
import {loadCityGLB} from '../../src/core/city_webgl/postfx_and_glb.js'
const T=window.THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,1,2300)
camera.layers.enable(1)
const retry=document.querySelector('#retry')
const ac=new AbortController(),{signal}=ac
let contextLost=false,campusPaused=false,rafId=0,disposed=false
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
 contextLost=true
 setLoad('Grafik bağlantısı kesildi.',100,true)
},{signal})
renderer.domElement.addEventListener('webglcontextrestored',()=>{
 contextLost=false
 setLoad('',100)
 refresh=true
 renderer.shadowMap.needsUpdate=true
 dirty=true
},{signal})
const controls=new T.OrbitControls(camera,renderer.domElement)
controls.enableDamping=true
controls.dampingFactor=.08
controls.maxPolarAngle=1.402
controls.maxDistance=720
controls.minDistance=33
if(T.TOUCH)controls.touches={ONE:T.TOUCH.ROTATE,TWO:T.TOUCH.DOLLY_PAN}
const sun=new T.DirectionalLight(0xffe2b7,2.95)
sun.position.set(-175,183,87)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-267,right:267,top:267,bottom:-267,near:1,far:650})
const shadowRes=2048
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
 [-104,34,22,-134,7,-35],[-104,34,-44,-134,7,-101],[-25,31,-40,-61,10,-99],[96,30,-112,61,5,-166],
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
const loaderBox=document.querySelector('#loader'),loaderBar=document.querySelector('#loader-bar'),loaderPct=document.querySelector('#loader-pct'),loaderSteps=[...document.querySelectorAll('#loader-steps span')],status=document.querySelector('output')
try{
 const host=window.parent?.document?.getElementById('tf7Home')
 if(host?.dataset.surface==='dark')document.documentElement.dataset.surface='dark'
}catch{}
function setLoad(msg,pct,failed=false){
 status.textContent=msg
 if(pct!=null){
  loaderBar.style.width=pct+'%';loaderPct.textContent='%'+pct
  const step=pct>=86?3:pct>=64?2:pct>=45?1:0
  loaderSteps.forEach((el,i)=>{el.classList.toggle('is-done',i<step||pct>=100);el.classList.toggle('is-active',i===step&&pct<100)})
 }
 loaderBox.classList.toggle('error',failed)
 loaderBox.classList.toggle('done',!msg&&!failed)
 retry.hidden=!failed
}
const shaded=createPass(T,renderer,camera)
const quality=adaptiveQuality()
const updateLabels=buildingLabels(camera,selectBuilding,signal)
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
 resize()
}
document.addEventListener('pointerdown',e=>{
 for(const popup of [graphics,help])if(popup.open&&!popup.contains(e.target))popup.open=false
},{signal})
window.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return
 for(const popup of [graphics,help])if(popup.open){
  e.preventDefault();e.stopImmediatePropagation()
  popup.open=false;popup.querySelector('summary').focus()
 }
},{capture:true,signal})
function requestDraw(){dirty=moving=true}
function draw(level=0){
 if(contextLost||disposed)return
 const isMoving=moving
 dirty=moving=false
 city?.userData.updateExhibitionProps?.(campusEnv.time.value)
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
const experiment=controlsForPark(renderer.domElement,camera,(skipShadow=false)=>{
 dirty=true
 if(!skipShadow)renderer.shadowMap.needsUpdate=true
},(x,y,z,a,b,c)=>moveCam(x,y,z,a,b,c,true))
const facilities=document.querySelector('select[data-campus]')
const valleyMenu=document.querySelector('#valley-menu')
valleyMenu.onchange=()=>{if(valleyMenu.value){dismissHint();angle(+valleyMenu.value)}}
facilities.onchange=()=>{if(!facilities.value)return;dismissHint();if(facilities.value==='acoustics'){angle(14);visit('acoustics');return}angle(+facilities.value)}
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
 const maxDpr=mode.value==='max'?2:1.35
 renderer.setPixelRatio(Math.min(devicePixelRatio,maxDpr))
 renderer.setSize(innerWidth,innerHeight)
 draw()
}
controls.addEventListener('change',requestDraw)
controls.addEventListener('start',()=>{cancelGlide();cameraView.value=''})
window.addEventListener('resize',resize,{signal})
bindBuildings(renderer.domElement,camera,()=>walker.active||current==='park'?null:city,selectBuilding,signal)
function selectBuilding(area,view){
 // Only the separate entrance button opens a hall or catalogue.
 dismissHint()
 walker.stop()
 if(location.hash!=='#'+area)history.replaceState(null,'','#'+area)
 if(area===current)angle(view)
 else show(area,view)
}
let campusModel,parkPromise
async function ensurePark(model){
 if(model.userData.experiments)return model.userData.experiments
 const exp=await (parkPromise??=buildPark(model,sky.material.uniforms.panorama.value))
 model.userData.experiments=exp
 sky.visible=true
 captureMetals(renderer,scene,sky)
 dirty=true;renderer.shadowMap.needsUpdate=true
 return exp
}
function pruneBuildingFootprint(model,minX,maxX,minZ,maxZ){
 const layers=['Architecture','Brickwork','Steel','Windows','CurtainWall','Copper','Enamel']
 for(const name of layers){
  const root=model.getObjectByName(name)
  if(!root)continue
  root.traverse(o=>{
   if(!o.isMesh||!o.geometry)return
   const pos=o.geometry.getAttribute('position')
   const idx=o.geometry.index
   if(!pos||!idx)return
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
   const bb=o.geometry.boundingBox
   if(bb&&(bb.max.x<minX||bb.min.x>maxX||bb.max.z<minZ||bb.min.z>maxZ))return
   const arr=idx.array,n=arr.length
   const out=new Uint32Array(n)
   let w=0
   for(let i=0;i<n;i+=3){
    const a=arr[i],b=arr[i+1],c=arr[i+2]
    const cx=(pos.getX(a)+pos.getX(b)+pos.getX(c))/3
    const cy=(pos.getY(a)+pos.getY(b)+pos.getY(c))/3
    const cz=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3
    if(cx>=minX&&cx<=maxX&&cz>=minZ&&cz<=maxZ&&cy>0.05)continue
    out[w++]=a;out[w++]=b;out[w++]=c
   }
   if(w!==n){
    o.geometry.setIndex(new T.BufferAttribute(out.subarray(0,w),1))
    o.geometry.computeBoundingBox()
    o.geometry.computeBoundingSphere()
   }
  })
 }
}
function rearrangeWestCampus(model){
 const DZ=-66
 const layers=['Architecture','Copper','Windows']
 function extractSubGeometry(srcGeo,triIndices,dz){
  const srcPos=srcGeo.getAttribute('position')
  const count=triIndices.length
  const outPos=new Float32Array(count*3)
  for(let i=0;i<count;i++){
   const v=triIndices[i]
   outPos[i*3]=srcPos.getX(v)
   outPos[i*3+1]=srcPos.getY(v)
   outPos[i*3+2]=srcPos.getZ(v)+dz
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(outPos,3))
  // Copy all other vertex attributes (especially COLOR_0!) so PBR vertex-colored layers never turn black
  for(const [attrName,attr] of Object.entries(srcGeo.attributes)){
   if(attrName==='position')continue
   const itemSize=attr.itemSize
   const Ctor=attr.array.constructor
   const out=new Ctor(count*itemSize)
   for(let i=0;i<count;i++){
    const v=triIndices[i]
    for(let k=0;k<itemSize;k++)out[i*itemSize+k]=attr.array[v*itemSize+k]
   }
   g.setAttribute(attrName,new T.BufferAttribute(out,itemSize,attr.normalized))
  }
  if(!g.getAttribute('normal'))g.computeVertexNormals()
  g.computeBoundingBox();g.computeBoundingSphere()
  return g
 }
 for(const name of layers){
  const root=model.getObjectByName(name)
  if(!root)continue
  const additions=[]
  root.traverse(o=>{
   if(!o.isMesh||!o.geometry)return
   const pos=o.geometry.getAttribute('position'),idx=o.geometry.index
   if(!pos||!idx)return
   const arr=idx.array,n=arr.length
   const keep=new Uint32Array(n)
   let kw=0
   const tibbiTris=[],seatTris=[]
   for(let i=0;i<n;i+=3){
    const a=arr[i],b=arr[i+1],c=arr[i+2]
    const ax=pos.getX(a),ay=pos.getY(a),az=pos.getZ(a)
    const bx=pos.getX(b),by=pos.getY(b),bz=pos.getZ(b)
    const cx=(ax+bx+pos.getX(c))/3,cy=(ay+by+pos.getY(c))/3,cz=(az+bz+pos.getZ(c))/3
    // Eski KÜTÜPHANE 3B harflerini taşımadan önce temizle
    if(name==='Architecture'&&cx>=-139.0&&cx<=-129.0&&cy>=4.80&&cy<=6.40&&cz>=-13.05&&cz<=-12.82){
     const e1=Math.hypot(bx-ax,by-ay,bz-az)
     const e2=Math.hypot(pos.getX(c)-bx,pos.getY(c)-by,pos.getZ(c)-bz)
     const e3=Math.hypot(ax-pos.getX(c),ay-pos.getY(c),az-pos.getZ(c))
     if(Math.max(e1,e2,e3)<3.0)continue
    }
    const isWest=cx>=-158&&cx<=-110&&cy>0.05
    if(isWest&&cz>=-59&&cz<=-11){
     // Tıbbi Fizik binasını oturma alanının eski yerine TAŞI (eski yer özel mimarili Bilim İnsanları Müzesi için açılır)
     tibbiTris.push(a,b,c)
    }else if(isWest&&cz>=-115&&cz<=-78){
     // Arkadaki oturma alanını en arkaya (eski yemekhane yerine) TAŞI
     seatTris.push(a,b,c)
    }else{
     keep[kw++]=a;keep[kw++]=b;keep[kw++]=c
    }
   }
   if(kw!==n){
    o.geometry.setIndex(new T.BufferAttribute(keep.subarray(0,kw),1))
    o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere()
   }
   if(tibbiTris.length){
    const m=new T.Mesh(extractSubGeometry(o.geometry,tibbiTris,DZ),o.material)
    m.name=name+'_TibbiFizikRelocated'
    m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow
    additions.push({parent:o.parent,mesh:m})
   }
   if(seatTris.length){
    const m=new T.Mesh(extractSubGeometry(o.geometry,seatTris,DZ),o.material)
    m.name=name+'_SeatingBack'
    m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow
    additions.push({parent:o.parent,mesh:m})
   }
  })
  for(const item of additions)item.parent.add(item.mesh)
 }
}
function replaceBuildingSigns(model){
 const specs=[
  {box:[-139.0,-129.0,4.80,6.40,-79.05,-78.82],text:'TIBBİ FİZİK SERGİSİ',cx:-134.0,cy:5.58,z:-78.88,w:18.6,h:1.50},
  {box:[-69.2,-52.8,4.85,6.55,-87.28,-87.04],text:'METROLOJİ SERGİSİ',cx:-61.0,cy:5.68,z:-87.10,w:16.8,h:1.52},
  {box:[50.2,71.8,4.75,6.75,-79.50,-79.25],text:'PARÇACIK VE KUANTUM',cx:61.0,cy:5.73,z:-79.32,w:21.2,h:1.72},
  {box:[266.8,281.2,11.40,14.70,57.96,58.22],text:'İLERİ MALZEME',cx:274.0,cy:13.15,z:58.14,w:18.2,h:2.35},
  {box:[262.4,285.6,5.75,7.75,58.16,58.40],text:'NANOTEKNOLOJİ SERGİSİ',cx:274.0,cy:6.73,z:58.32,w:22.4,h:1.72},
  {box:[453.0,475.2,8.60,10.30,-89.28,-89.04],text:'FOTONİK VE FİBER OPTİK',cx:464.1,cy:9.44,z:-89.11,w:21.8,h:1.50},
  {box:[262.0,286.0,8.20,9.50,-90.05,-89.80],text:'DEPREM MÜHENDİSLİĞİ SERGİSİ',cx:274.0,cy:8.84,z:-89.88,w:23.4,h:1.22},
  {box:[460.0,480.2,5.70,7.75,56.45,56.70],text:'FÜZYON VE PLAZMA FİZİĞİ',cx:470.0,cy:6.71,z:56.63,w:20.6,h:1.72},
  {box:[-145.5,-122.5,6.30,8.75,38.63,38.76],text:'BİLİM ESERLERİ MÜZESİ',cx:-134.0,cy:7.51,z:38.68,w:22.4,h:1.95}
 ]
 // Eski 3B harf üçgenlerini tek geçişte temizle (yalnızca ince tabela düzlemindeki küçük harf üçgenleri)
 const arch=model.getObjectByName('Architecture')
 if(arch){
  arch.traverse(o=>{
   if(!o.isMesh||!o.geometry)return
   const pos=o.geometry.getAttribute('position'),idx=o.geometry.index
   if(!pos||!idx)return
   const arr=idx.array,n=arr.length
   const out=new Uint32Array(n)
   let w=0
   for(let i=0;i<n;i+=3){
    const a=arr[i],b=arr[i+1],c=arr[i+2]
    const ax=pos.getX(a),ay=pos.getY(a),az=pos.getZ(a)
    const bx=pos.getX(b),by=pos.getY(b),bz=pos.getZ(b)
    const cx=(ax+bx+pos.getX(c))/3,cy=(ay+by+pos.getY(c))/3,cz=(az+bz+pos.getZ(c))/3
    let drop=false
    for(let s=0;s<specs.length;s++){
     const B=specs[s].box
     if(cx>=B[0]&&cx<=B[1]&&cy>=B[2]&&cy<=B[3]&&cz>=B[4]&&cz<=B[5]){
      const e1=Math.hypot(bx-ax,by-ay,bz-az)
      const e2=Math.hypot(pos.getX(c)-bx,pos.getY(c)-by,pos.getZ(c)-bz)
      const e3=Math.hypot(ax-pos.getX(c),ay-pos.getY(c),az-pos.getZ(c))
      if(Math.max(e1,e2,e3)<3.0){drop=true;break}
     }
    }
    if(drop)continue
    out[w++]=a;out[w++]=b;out[w++]=c
   }
   if(w!==n){
    o.geometry.setIndex(new T.BufferAttribute(out.subarray(0,w),1))
    o.geometry.computeBoundingBox()
    o.geometry.computeBoundingSphere()
   }
  })
 }
 // Yeni mimari cephe tabelalarını tam eski koordinatlara yerleştir (finish() sonrası, materyal ezilmeden)
 const signGroup=new T.Group()
 signGroup.name='ReplacedBuildingSigns'
 for(const sp of specs){
  const cv=document.createElement('canvas')
  cv.width=1024;cv.height=128
  const ctx=cv.getContext('2d')
  ctx.clearRect(0,0,cv.width,cv.height)
  let fontSize=74
  ctx.textAlign='center';ctx.textBaseline='middle'
  while(fontSize>32){
   ctx.font=`700 ${fontSize}px "Outfit","Helvetica Neue",Arial,sans-serif`
   if(ctx.measureText(sp.text).width<=cv.width*0.92)break
   fontSize-=3
  }
  ctx.fillStyle='rgba(18,22,26,0.52)'
  ctx.fillText(sp.text,cv.width/2+3,cv.height/2+4)
  ctx.fillStyle='#F5F1E3'
  ctx.fillText(sp.text,cv.width/2,cv.height/2)
  const tex=new T.CanvasTexture(cv)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=Math.min(8,renderer.capabilities?.getMaxAnisotropy?.()||8)
  const mat=new T.MeshStandardMaterial({
   map:tex,alphaTest:0.08,roughness:0.42,metalness:0.08,
   polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(sp.w,sp.h),mat)
  mesh.position.set(sp.cx,sp.cy,sp.z+0.03)
  mesh.receiveShadow=true
  signGroup.add(mesh)
 }
 model.add(signGroup)
}
async function load(){
 setLoad('Bilim yerleşkesi indiriliyor…',14)
 const [model]=await Promise.all([loadCityGLB(T,'./kampus.glb',{cache:false,onProgress:({phase,percent})=>{
  if(phase==='download'&&percent!=null)setLoad('Bilim yerleşkesi indiriliyor…',14+Math.round(percent*.42))
  else if(phase==='parse')setLoad('Deney alanları hazırlanıyor…',58)
 }}),loadSky()])
 // Eski yemekhaneyi kaldır; oturma alanını en arkaya, Tıbbi Fiziği onun önüne taşı ve eski yerine Bilim İnsanları Müzesi koy
 pruneBuildingFootprint(model,-160,-108,-188,-142)
 rearrangeWestCampus(model)
 // Vadi-6 (Fotonik) önündeki eski Havacılık jetini ve Vadi-8 (Füzyon) önündeki 2 rüzgar türbinini kaldır
 pruneBuildingFootprint(model,454.5,473.5,-88.6,-72.2)
 pruneBuildingFootprint(model,426.0,458.5,14.5,22.0)
 pruneBuildingFootprint(model,488.0,520.5,9.5,17.0)
 setLoad('Laboratuvarlar ve çevre kuruluyor…',68)
 await finish(model,null)
 // Eski bina cephe yazılarını kaldırıp güncel sergi isimleriyle değiştir + tematik meydan düzenekleri ekle
 replaceBuildingSigns(model)
 model.userData.updateExhibitionProps=addExhibitionProps(T,model,campusEnv)
 setLoad('Yerleşke detayları hazırlanıyor…',84)
 model.userData.onDetailReady=()=>{dirty=true}
 await addDetail(model)
 return model
}
if(retry)retry.onclick=()=>location.reload()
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
  if(sunHour!==14.5)applySunTime(sunHour,false)
 }else angle(start,sameArea)
 // Gölgelendiricileri ve ilk kareyi yükleme ekranı kapanmadan önce ısıt
 if(!model.userData.compiled){
  setLoad('Sahne hazırlanıyor…',96)
  renderer.compile(scene,camera)
  draw(0)
  model.userData.compiled=true
 }
 setLoad('',100)
 document.body.dataset.ready=id
 }catch(e){console.error(e);setLoad('Model yüklenemedi.',100,true);campusModel=null}
}
const sunSlider=document.querySelector('#sun-hour'),sunLabel=document.querySelector('#sun-label')
const reflToggle=document.querySelector('#reflections-enabled')
if(reflToggle)reflToggle.onchange=()=>{campusEnv.reflectionsEnabled=reflToggle.checked;refresh=true;dirty=true}
const bgBaseCol=new T.Color(0xc6dae0),bgWarmCol=new T.Color(0xe6b58a),bgNightCol=new T.Color(0x162235),bgScratch=new T.Color()
function applySunTime(h,redraw=true){
 sunHour=h
 const hh=String(Math.floor(h)).padStart(2,'0'),mm=String(Math.round((h%1)*60)).padStart(2,'0')
 if(sunLabel)sunLabel.textContent=hh+':'+mm
 const t=(h-6)/14
 const az=(t-.5)*Math.PI*1.05
 const el=Math.max(.08,Math.sin(Math.min(1,Math.max(0,t))*Math.PI)*1.12)
 const isWideVadi=current==='vadi'&&sun.shadow.camera.right>400
 const dist=isWideVadi?590:295
 const tx=sun.target.position.x,tz=sun.target.position.z
 sun.position.set(tx+Math.sin(az)*Math.cos(el)*dist,Math.sin(el)*dist,tz+Math.cos(az)*Math.cos(el)*dist)
 const night=Math.max(0,Math.min(1,(h-19)/2))
 const warm=Math.max(0,1-Math.abs(el-.38)*2.6)
 sun.intensity=night>0?3.49*(1-night*.78)+.35*night:1.6+Math.sin(Math.min(1,Math.max(0,t))*Math.PI)*2.0
 sun.color.setHex(night>.5?0x8eaad6:warm>.35?0xffc482:0xffedda)
 hemi.intensity=.99*(1-night*.68)
 bgScratch.copy(bgBaseCol).lerp(bgWarmCol,warm*.45).lerp(bgNightCol,night)
 scene.background.copy(bgScratch)
 scene.fog.color.copy(bgScratch)
 sky.material.uniforms.tint.value.setRGB(1-night*.74+warm*.06,1-night*.76-warm*.06,1-night*.66-warm*.14)
 campusEnv.night.value=night
 if(campusEnv.monumentGlow)campusEnv.monumentGlow.opacity=night*.36
 if(campusEnv.monumentLamps)campusEnv.monumentLamps.emissiveIntensity=night*2.2
 if(campusEnv.monumentLight){
  campusEnv.monumentLight.intensity=night*18
  campusEnv.monumentLight.visible=night>.01
 }
 if(campusEnv.monumentMaterials){
  for(const m of campusEnv.monumentMaterials)m.envMapIntensity=Math.max(.22,1.25*(1-night*.78))
 }
 if(campusEnv.exhibitionMaterials){
  for(const m of campusEnv.exhibitionMaterials)m.envMapIntensity=Math.max(.22,1.15*(1-night*.78))
 }
 if(campusEnv.exhibitionBollards){
  campusEnv.exhibitionBollards.emissiveIntensity=.25+night*2.1
 }
 refresh=true
 renderer.shadowMap.needsUpdate=true
 if(redraw)dirty=true
}
if(sunSlider)sunSlider.oninput=()=>applySunTime(+sunSlider.value)
document.querySelectorAll('[data-sun]').forEach(btn=>{
 btn.onclick=()=>{
  const h=+btn.dataset.sun
  if(sunSlider)sunSlider.value=String(h)
  applySunTime(h)
 }
})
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
 if(!q||'akustik ve ses fiziği sergisi'.includes(q))items.push({fav:false,title:'Akustik ve Ses Fiziği Sergisi',tag:'Kampüs · Sergi',go:()=>{selectBuilding('kampus',14);visit('acoustics')}})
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
  if(questBox){questBox.hidden=true;questToggle?.setAttribute('aria-pressed','false')}
  const pm=document.querySelector('#passport-modal');if(pm)pm.hidden=true
  document.querySelector('#expo-passport-pill')?.setAttribute('aria-expanded','false')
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
},{signal})
document.querySelectorAll('[data-city]').forEach(el=>el.onclick=()=>{dismissHint();navigate(el.dataset.city);if(current===el.dataset.city)angle(0)})
cameraView.onchange=()=>{if(current)angle(+cameraView.value)}
function openHash(){
 const [key,preset]=location.hash.slice(1).split('/')
 const id=Object.hasOwn(views,key)?key:'kampus'
 const first=id==='kampus'?23:id==='vadi'?11:0
 show(id,id==='vadi'&&preset==='yuz'?13:id==='vadi'&&preset==='portre'?14:id==='kampus'&&preset==='bank'?25:id==='park'?slugs.indexOf(preset)+1:first&&preset==='insanlar'?first:first&&preset==='agaclar'?first+1:0,preset==='yuru')
}
window.addEventListener('hashchange',openHash,{signal})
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
if(minimap){
 const openMinimap=e=>{
  const r=minimap.getBoundingClientRect()
  const wx=e.type==='keydown'?0:((e.clientX-r.left)/r.width)*760-210
  const target=e.type==='keydown'?(current==='kampus'?'park':current==='park'?'vadi':'kampus'):(wx<165?'kampus':wx<268?'park':'vadi')
  dismissHint();navigate(target)
  if(current===target)angle(0)
 }
 minimap.onclick=openMinimap
 minimap.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openMinimap(e)}}
}
const mapToggle=document.querySelector('#map-toggle')
if(mapToggle)mapToggle.onclick=()=>{
 const on=document.body.classList.toggle('show-minimap')
 mapToggle.setAttribute('aria-pressed',String(on))
 if(on){lastMapKey='';drawMinimap()}
}
// Teacher Tour / Presentation Mode
const tourToggle=document.querySelector('#tour-toggle'),tourBar=document.querySelector('#tour-bar')
const tourPreset=document.querySelector('#tour-preset'),tourStepEl=document.querySelector('#tour-step')
const tourPrev=document.querySelector('#tour-prev'),tourNext=document.querySelector('#tour-next'),tourAdd=document.querySelector('#tour-add'),tourDel=document.querySelector('#tour-del'),tourClear=document.querySelector('#tour-clear'),tourExport=document.querySelector('#tour-export'),tourImport=document.querySelector('#tour-import'),tourClose=document.querySelector('#tour-close')
const tourPresets={
 temel:[{area:'kampus',view:4,name:'9. Sınıf'},{area:'kampus',view:8,name:'Ölçüm ve Metroloji Sergisi'},{area:'kampus',view:7,name:'Tıbbi Fizik Sergisi'},{area:'kampus',view:20,name:'10. Sınıf'}],
 dalga:[{area:'kampus',view:14,name:'Dalga Havuzu'},{area:'vadi',view:6,name:'Fotonik ve Fiber Optik'},{area:'vadi',view:7,name:'Deprem Sergisi'},{area:'park',view:1,name:'Fizik Parkı'}],
 uzay:[{area:'kampus',view:11,name:'Türkiye Uzay Ajansı'},{area:'kampus',view:15,name:'Gözlemevi'},{area:'vadi',view:4,name:'TEKNOFEST'},{area:'vadi',view:8,name:'Füzyon ve Plazma Sergisi'}]
}
let customTour=[]
try{customTour=JSON.parse(localStorage.getItem('campus.tour.custom')||'[]')}catch{}
let tourIdx=0
function activeRoute(){return tourPreset?.value==='ozel'?customTour:(tourPresets[tourPreset?.value]||tourPresets.temel)}
function renderTour(jump=false){
 const isCustom=tourPreset?.value==='ozel'
 const route=activeRoute()
 if(tourDel)tourDel.hidden=!isCustom||!route.length
 if(tourClear)tourClear.hidden=!isCustom||!route.length
 if(tourExport)tourExport.hidden=!isCustom||!route.length
 if(tourImport)tourImport.hidden=!isCustom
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
 const parkMenuEl=document.querySelector('#park-menu')
 const sel=current==='park'?parkMenuEl:current==='vadi'?valleyMenu:facilities
 let v=0,name='Genel görünüm'
 if(current==='park'){
  const si=slugs.indexOf(parkMenuEl?.value||'')
  v=si>=0?si+1:0
  name=si>=0?names[si]:'Fizik Parkı'
 }else{
  v=Number(sel?.value||0)
  const opt=v?sel?.querySelector('option[value="'+v+'"]'):null
  name=opt?opt.textContent:'Genel görünüm'
 }
 customTour.push({area:current||'kampus',view:v,name:name||'Durak'})
 try{localStorage.setItem('campus.tour.custom',JSON.stringify(customTour))}catch{}
 if(tourPreset)tourPreset.value='ozel'
 tourIdx=customTour.length-1
 renderTour(false)
}
if(tourDel)tourDel.onclick=()=>{
 if(tourPreset?.value!=='ozel'||!customTour.length)return
 customTour.splice(tourIdx,1)
 try{localStorage.setItem('campus.tour.custom',JSON.stringify(customTour))}catch{}
 renderTour(false)
}
if(tourClear)tourClear.onclick=()=>{
 customTour=[]
 try{localStorage.setItem('campus.tour.custom','[]')}catch{}
 renderTour(false)
}
if(tourExport)tourExport.onclick=()=>{
 if(!customTour.length)return
 const blob=new Blob([JSON.stringify(customTour,null,2)],{type:'application/json'})
 const url=URL.createObjectURL(blob)
 const a=document.createElement('a')
 a.href=url;a.download='ozel-ders-rotam.json'
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
 showToast('Özel rota dışa aktarıldı')
}
if(tourImport)tourImport.onclick=()=>{
 const inp=document.createElement('input')
 inp.type='file';inp.accept='application/json,.json'
 inp.onchange=async()=>{
  const f=inp.files?.[0];if(!f)return
  try{
   const parsed=JSON.parse(await f.text())
   if(!Array.isArray(parsed))throw new Error('Geçersiz biçim')
   const clean=parsed.filter(s=>s&&['kampus','vadi','park'].includes(s.area)&&Number.isFinite(Number(s.view)))
    .map(s=>({area:s.area,view:Number(s.view),name:String(s.name||'Durak').slice(0,80)}))
   if(!clean.length)throw new Error('Boş rota')
   customTour=clean
   try{localStorage.setItem('campus.tour.custom',JSON.stringify(customTour))}catch{}
   if(tourPreset)tourPreset.value='ozel'
   tourIdx=0;renderTour(true)
   showToast(clean.length+' duraklı rota yüklendi')
  }catch{showToast('Geçerli bir rota JSON dosyası seçin')}
 }
 inp.click()
}
const navKeys=new Set(),navFwd=new T.Vector3(),navRight=new T.Vector3(),navDelta=new T.Vector3()
const navCodes=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'])
window.addEventListener('keyup',e=>{navKeys.delete(e.code)},{signal})
window.addEventListener('blur',()=>{navKeys.clear()},{signal})
document.addEventListener('visibilitychange',()=>{if(document.hidden)navKeys.clear()},{signal})
// Toast feedback helper
const toastEl=document.querySelector('#campus-toast')
let toastTimer=0
function showToast(msg){
 if(!toastEl)return
 toastEl.textContent=msg;toastEl.hidden=false
 clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>{toastEl.hidden=true},2400)
}
window.addEventListener('campus-toast',e=>{if(e.detail)showToast(String(e.detail))},{signal})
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
 if(!isCampus()||contextLost)return
 const prevRing=focusRing.visible
 focusRing.visible=false
 draw(0)
 try{
  const url=renderer.domElement.toDataURL('image/png')
  const a=document.createElement('a')
  const d=new Date(),stamp=d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')
  a.href=url;a.download='fizik-studyo-kampus-'+stamp+'.png'
  document.body.append(a);a.click();a.remove()
  showToast('Kampüs görüntüsü indirildi')
 }catch{showToast('Görüntü alınamadı')}
 finally{
  focusRing.visible=prevRing
  if(prevRing)dirty=true
 }
}
// Campus Discovery Quests (Hazine Avı)
const questToggle=document.querySelector('#quest-toggle'),questBox=document.querySelector('#quest-box')
const questClose=document.querySelector('#quest-close'),questSelect=document.querySelector('#quest-select')
const questStepsEl=document.querySelector('#quest-steps'),questProgEl=document.querySelector('#quest-prog'),questReset=document.querySelector('#quest-reset')
const QUEST_KEY='campus.quests.v1'
const questDefs={
 temel:[
  {id:'t1',label:'9. Sınıf binasını incele',area:'kampus',view:4},
  {id:'t2',label:'Bilim İnsanları Müzesine uğra',area:'kampus',view:6},
  {id:'t5',label:'Tıbbi Fizik Sergisini gez',area:'kampus',view:7},
  {id:'t3',label:'Dalga Havuzunu keşfet',area:'kampus',view:14},
  {id:'t4',label:'Gözlemevine çık',area:'kampus',view:15}
 ],
 vadi:[
  {id:'v1',label:'TEKNOFEST Yarışma ve İnovasyon Merkezi',area:'vadi',view:4},
  {id:'v2',label:'İleri Malzeme ve Nanoteknoloji',area:'vadi',view:5},
  {id:'v3',label:'Fotonik ve Fiber Optik Sergisi',area:'vadi',view:6},
  {id:'v4',label:'Füzyon ve Plazma Fiziği Sergisi',area:'vadi',view:8}
 ],
 park:names.map((n,idx)=>({id:'p'+(idx+1),label:n+' mini hedefini tamamla',area:'park',view:idx+1,parkIdx:idx})),
 siniflar:[
  {id:'s9',label:'9. Sınıf binasını ziyaret et',area:'kampus',view:4},
  {id:'s10',label:'10. Sınıf binasını ziyaret et',area:'kampus',view:20},
  {id:'s11',label:'11. Sınıf binasını ziyaret et',area:'kampus',view:18},
  {id:'s12',label:'12. Sınıf binasını ziyaret et',area:'kampus',view:19},
  {id:'sac',label:'Akustik ve Ses Fiziği Sergisini gez',area:'kampus',view:14,expo:'acoustics'}
 ]
}
let questDone=new Set()
try{questDone=new Set(JSON.parse(localStorage.getItem(QUEST_KEY)||'[]'))}catch{}
try{
 const pDone=JSON.parse(localStorage.getItem('campus.park.done')||'[]')
 if(Array.isArray(pDone))pDone.forEach(idx=>questDone.add('p'+(idx+1)))
}catch{}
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
    if(st.expo){selectBuilding('kampus',14);visit(st.expo)}
    else if(st.area==='park')navigate('park/'+slugs[(st.view||1)-1])
    else selectBuilding(st.area,st.view)
   }
   li.append(btn)
  }
  questStepsEl.append(li)
 }
 if(questProgEl)questProgEl.textContent=doneCount===steps.length?'★ Görev tamamlandı!':doneCount+'/'+steps.length+' adım tamam'
}
function markQuestStep(steps,st){
 if(questDone.has(st.id))return
 questDone.add(st.id);saveQuests();renderQuests()
 const allDone=steps.every(x=>questDone.has(x.id))
 showToast(allDone?'★ Keşif görevi tamamlandı!':'✓ Görev adımı: '+st.label)
}
function checkQuestProgress(area,view){
 if(!area||!view)return
 for(const steps of Object.values(questDefs)){
  for(const st of steps){
   if(st.parkIdx!=null||st.expo)continue
   if(st.area===area&&st.view===view)markQuestStep(steps,st)
  }
 }
}
window.addEventListener('campus-park-done',e=>{
 const idx=Number(e.detail)
 const st=questDefs.park.find(x=>x.parkIdx===idx)
 if(st)markQuestStep(questDefs.park,st)
},{signal})
window.addEventListener('campus-expo-progress',()=>{
 const sum=expoPassportSummary().byHall
 if(sum.acoustics?.done>0){
  const st=questDefs.siniflar.find(x=>x.expo==='acoustics')
  if(st)markQuestStep(questDefs.siniflar,st)
 }
},{signal})
if(questToggle)questToggle.onclick=()=>{
 const opening=questBox.hidden
 questBox.hidden=!opening
 questToggle.setAttribute('aria-pressed',String(opening))
 if(opening){
  dismissHint();renderQuests()
  const pm=document.querySelector('#passport-modal');if(pm)pm.hidden=true
  document.querySelector('#expo-passport-pill')?.setAttribute('aria-expanded','false')
 }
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
  const pm=document.querySelector('#passport-modal')
  if(pm&&!pm.hidden){e.preventDefault();pm.hidden=true;const pill=document.querySelector('#expo-passport-pill');pill?.setAttribute('aria-expanded','false');pill?.focus();return}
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
},{signal})
window.addEventListener('campus-pause',e=>{
 campusPaused=Boolean(e.detail)
 if(!campusPaused){lastTick=0;dirty=true}
},{signal})
const PBR_MAPS=['map','normalMap','roughnessMap','metalnessMap','aoMap','alphaMap','emissiveMap','bumpMap','lightMap','envMap']
function disposeCampus(){
 if(disposed)return
 disposed=true
 ac.abort()
 cancelAnimationFrame(rafId)
 walker.dispose?.()
 experiment.dispose?.()
 shaded.dispose?.()
 disposeMaterials()
 scene.traverse(o=>{
  if(o.isMesh||o.isInstancedMesh){
   o.geometry?.dispose?.()
   const ms=Array.isArray(o.material)?o.material:[o.material]
   for(const m of ms){
    if(!m)continue
    for(const k of PBR_MAPS)m[k]?.dispose?.()
    m.dispose?.()
   }
  }
 })
 sky.material.uniforms.panorama.value?.dispose?.()
 controls.dispose?.()
 renderer.dispose?.()
 renderer.forceContextLoss?.()
}
window.addEventListener('campus-dispose',disposeCampus,{signal})
window.addEventListener('pagehide',disposeCampus,{signal})
let lastAmbient=0,lastTick=0
function tick(now){
 if(disposed)return
 rafId=requestAnimationFrame(tick)
 if(!isCampus()||document.hidden||contextLost||campusPaused){lastTick=0;return}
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
   if(Math.hypot(nx-sun.target.position.x,nz-sun.target.position.z)>60){
    const ox=sun.position.x-sun.target.position.x,oy=sun.position.y-sun.target.position.y,oz=sun.position.z-sun.target.position.z
    sun.target.position.set(nx,0,nz)
    sun.position.set(nx+ox,oy,nz+oz)
    renderer.shadowMap.needsUpdate=true
   }
   if(focusRing.visible&&Math.hypot(nx-focusRing.position.x,nz-focusRing.position.z)>36){
    focusRing.visible=false
    const pv=document.querySelector('#site-preview');if(pv)pv.hidden=true
   }
   dirty=moving=true
  }
 }
 if(!walker.active&&!glide&&controls.enableDamping)controls.update()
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
 if(!dirty&&!walker.active&&current!=='park'&&!reducedMotion.matches&&now-lastAmbient>=250){
  lastAmbient=now;dirty=true
 }
 if(dirty)draw(level)
}
rafId=requestAnimationFrame(tick)
resize();openHash()
