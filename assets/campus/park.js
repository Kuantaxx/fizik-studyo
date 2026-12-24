import {pendulum,cradle,prism,spectrum,echo,focal,sag,train,planets,scale,lightSeconds,solarSpeed,bike,tau,rad} from './physics.js'
const T=globalThis.THREE, V=(...a)=>new T.Vector3(...a)
const ink=0x153941,teal=0x087878,gold=0xe79b35,cream=0xede6d8,steel=0x899ba0,wood=0xac6238,red=0xc84129
export const names=['Foucault sarkacı','Newton beşiği','Optik prizma','Parabolik ses aynaları','Manyetik levitasyon','Jeneratörlü bisiklet','Güneş Sistemi yolu']
export const slugs=['sarkac','besik','prizma','ses','maglev','bisiklet','gezegenler']
const sites=[[203,17],[225,17],[203,51],[225,51],[203,91],[225,91],[214,59]]
export const parkViews=[[247,119,180,214,0,62],[204,6.4,38,203,4.45,17],[225,4.6,31,225,2.28,17],[202,7.6,70,203,2.6,51],[225,7.2,74,225,2.56,51],[209,5.7,110,203,1.5,91],[227,3.6,101.2,225,1.05,91],[221,5.2,112.8,214,1.1,106]]
import {garden} from './park-garden.js'
const cache=new Map()
let mirrorTarget
export function captureMetals(renderer,scene,sky){
 if(mirrorTarget)return
 // Use a local radiance map for the polished fittings, capturing once before playback.
 mirrorTarget=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const probe=new T.CubeCamera(.32,2000,mirrorTarget)
 const prevShadows=renderer.shadowMap.enabled
 const prevSkyPos=sky.position.clone()
 renderer.shadowMap.enabled=false
 probe.position.set(220.1,2.3,19.5)
 sky.position.copy(probe.position)
 probe.update(renderer,scene)
 sky.position.copy(prevSkyPos)
 renderer.shadowMap.enabled=prevShadows
 for(const c of [gold,chrome,steel,brushed]){
  const m=cache.get(c)
  if(!m)continue
  m.envMap=mirrorTarget.texture
  m.envMapIntensity=1.33
  m.needsUpdate=true
 }
}
const radii=[6.3,5.4,6.9,8.6,8.7,4.8]
const brushed=0xacb8bc,chrome=0xd5dce0,rubber=0x182024
let textures,bolt,glass
async function finishMaterials(){
 const loader=new T.TextureLoader()
 const assets=['oak_veneer_01','metal_plate_02','sun','mercury','venus_atmosphere','earth_daymap','mars','jupiter','saturn','uranus','neptune']
 textures=await Promise.all(assets.map(async n=>{
  const m=await loader.loadAsync('./park-assets/'+n+'.jpg')
  m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=6
  if(n!=='metal_plate_02')m.colorSpace=T.SRGBColorSpace
  return m
 }))
 const [oak,grain]=textures
 cache.set(wood,new T.MeshStandardMaterial({map:oak,color:0xffdbad,bumpMap:oak,bumpScale:.009,roughness:.52}))
 for(const c of [brushed,chrome,steel,ink,teal,gold,cream,red]){
  const polished=c===chrome||c===gold,paint=c===ink||c===teal||c===red||c===cream
  const mat=new T.MeshStandardMaterial({color:c,metalness:paint?.38:.88,roughness:polished?.115:paint?.38:.32,envMap:skyMap,envMapIntensity:1.08,
   bumpMap:grain,bumpScale:polished?.00022:.0018})
  mat.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 surface;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmat4 part=modelMatrix;\n#ifdef USE_INSTANCING\npart*=instanceMatrix;\n#endif\nsurface=position*vec3(length(part[0].xyz),length(part[1].xyz),length(part[2].xyz));')
   s.fragmentShader='varying vec3 surface;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    vec2 st=(surface.xy+surface.z*vec2(.72,.94))*vec2(.5,2.);
    float patina=texture2D(bumpMap,st).r;
    roughnessFactor=clamp(roughnessFactor+(patina-.45)*.22,.08,.85);
    diffuseColor.rgb*=.88+.28*patina;
   `)
  }
  cache.set(c,mat)
 }
 glass=new T.MeshStandardMaterial({color:0x123047,envMap:skyMap,envMapIntensity:1.2,roughness:.11,metalness:.56})
 bolt=new T.CylinderGeometry(1,1,1,6)
}
function nut(p,x,y,z,r,front=false){
 const n=mesh(p,bolt,chrome,x,y,z);n.scale.set(r,r*.82,r)
 if(front)n.rotation.x=Math.PI/2
 return n
}
function footing(p,x,z,r,y=.3){
 post(p,brushed,x,y,z,r,.078)
 post(p,ink,x,y+.078,z,r*.64,.12)
 for(let j=0;j<6;j++)nut(p,x+Math.cos(tau*j/6)*r*.81,y+.092,z+Math.sin(tau*j/6)*r*.81,r*.095)
}
function cable(p,c,points,r){
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>V(...a))),22,r,8),c,0,0,0)
}
function carriage(car){
 // Rounded sections lofted along the track with a sloping glazing band.
 const profiles=[[0,1,.83],[1.31,1,.83],[1.53,.99,.818],[1.72,.94,.79],[1.96,.8,.72],[2.18,.63,.65],[2.34,.49,.49],[2.43,.38,.29],[2.46,.29,.05]]
 const rows=profiles.slice(1).reverse().map(([x,h,w])=>[-x,h,w]).concat(profiles)
 const shape=[[0,.06],[.79,.06],[.93,.12],[.99,.22],[1,.36],[1,.45],[.99,.5],[.94,.81],[.86,.91],[.71,.975],[.47,1],[0,1]]
 const carMats=[ink,cream,red,glass].map(c=>{
  const m=material(c).clone()
  m.bumpMap=null
  m.side=T.DoubleSide
  return m
 })
 for(const s of [-1,1]){
  for(let i=0;i<shape.length-1;i++){
   const pos=[],idx=[]
   rows.forEach(([x,h,w],j)=>{
    for(const [a,b]of shape.slice(i,i+2))pos.push(x,.08+h*b,s*a*w)
    const k=2*j
    if(j){
     if(s>0)idx.push(k-2,k,k-1,k-1,k,k+1)
     else idx.push(k-2,k-1,k,k-1,k+1,k)
    }
   })
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
   const mat=i===6||i===7?carMats[3]:i===4?carMats[2]:i<3?carMats[0]:carMats[1]
   mesh(car,g,mat,0,0,0)
  }
  for(let j=-3;j<=3;j++)rod(car,ink,V(j*.418,.56,s*.83),V(j*.418,.994,s*.728),.023)
  for(const x of [-1.37,1.37]){
   box(car,ink,x,.4,s*.827,.015,.45,.01)
   rod(car,cream,V(x,.49,s*.83),V(x,1.01,s*.71),.022)
  }
  for(const t of [-1,1]){
   ball(car,glow(0xfff4c5),s*2.37,.316,t*.34,.06).scale.set(.05,.04,.097)
   ball(car,rubber,s*2.42,.241,t*.16,.046)
  }
  box(car,ink,s*2.45,.26,0,.015,.185,.18)
 }
 box(car,ink,0,.08,0,4.28,.16,1.41)
 box(car,brushed,0,1.086,0,2.5,.035,.71)
 for(let i=-8;i<=8;i++)box(car,ink,i*.105,1.108,0,.045,.018,.59)
 label(car,'MAGLEV    /    M-01',0,.377,.835,1.17,.105,'#f1ecdf','#15404b')
}

let skyMap,paving
function material(c){
 if(typeof c==='object')return c
 if(!cache.has(c))cache.set(c,new T.MeshStandardMaterial({color:c,envMap:skyMap,envMapIntensity:.65,metalness:c===gold?.76:c===steel?.78:.09,roughness:c===gold||c===steel?.19:.52}))
 return cache.get(c)
}
function group(p,x=0,y=0,z=0){
 const o=new T.Group();p.add(o);o.position.set(x,y,z);return o
}
function mesh(p,g,c,x,y,z){
 const m=new T.Mesh(g,material(c));m.position.set(x,y,z);p.add(m);m.castShadow=m.receiveShadow=!m.material.transparent;return m
}
let cube,sphere,cylinder
function box(p,c,x,y,z,w,h,d){
 const o=mesh(p,cube,c,x,y,z);o.scale.set(w,h,d);return o
}
function ball(p,c,x,y,z,r){const o=mesh(p,sphere,c,x,y,z);o.scale.setScalar(r);return o}
function rod(p,c,a,b,r){
 const d=b.clone().sub(a),o=mesh(p,cylinder,c,...a.clone().lerp(b,.5).toArray())
 o.scale.set(r,d.length(),r);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o
}
function post(p,c,x,y,z,r,h){return rod(p,c,V(x,y,z),V(x,y+h,z),r)}
function hoop(p,c,x,y,z,r,t,horizontal=false){
 const m=mesh(p,new T.TorusGeometry(r,t,10,80),c,x,y,z)
 if(horizontal)m.rotation.x=Math.PI/2
 return m
}
function glow(color){return new T.MeshBasicMaterial({color})}
function label(p,text,x,y,z,w,h,fill='#123940',fg='#fff5da'){
 const cw=w<2.5?512:1024
 const ch=Math.max(32,Math.round(cw*h/w))
 const canvas=document.createElement('canvas');canvas.width=cw;canvas.height=ch
 const ctx=canvas.getContext('2d');ctx.fillStyle=fill;ctx.fillRect(0,0,cw,ch)
 ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='bold '+Math.round(ch*.57)+'px system-ui';ctx.fillText(text,cw/2,ch*.48,cw*.93)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=6
 const panel=mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z)
 panel.castShadow=false;return panel
}
function plinth(p,id){
 const r=radii[id]
 post(p,ink,0,.07,0,r,.14);post(p,paving,0,.21,0,r-.04,.085)
 hoop(p,gold,0,.30,0,r-.48,.043,true)
 for(let j=0;j<36;j++){
  const a=tau*j/36
  box(p,teal,(r-.7)*Math.sin(a),.3,(r-.7)*Math.cos(a),.048,.012,j%3?.18:.38).rotation.y=a
 }
 // Broken concentric stone curb with radial expansion joints.
 for(let j=0;j<24;j++){
  const a=j*tau/24
  box(p,0x736758,(r-.254)*Math.sin(a),.298,(r-.254)*Math.cos(a),.014,.009,.418).rotation.y=a
 }
 hoop(p,brushed,0,.276,0,r-.018,.026,true)
 const z=r-.5
 box(p,ink,0,.61,z,4.9,.67,.19)
 for(const s of [-1,1]){
  box(p,wood,2.51*s,.64,z,.13,.68,.21)
  for(const y of [.4,.85])nut(p,2.51*s,y,z+.112,.032,true)
 }
 box(p,brushed,0,.32,z,5.23,.09,.28)
 label(p,'0'+(id+1)+'   /   '+names[id].toLocaleUpperCase('tr'),0,.62,z+.099,4.85,.61)
 box(p,gold,0,.96,z,4.93,.05,.2)
}
function foucault(p){
 for(let j=0;j<3;j++){
  const a=tau*j/3+Math.PI
  const pt=t=>V(Math.sin(a)*t,0,Math.cos(a)*t)
  const line=new T.CatmullRomCurve3([pt(4.8).setY(.3),pt(4.3).setY(6),pt(2.9).setY(9.2),V(0,10,0)])
  mesh(p,new T.TubeGeometry(line,32,.16,12),teal,0,0,0)
  footing(p,pt(4.8).x,pt(4.8).z,.49)
  post(p,ink,pt(4.8).x,.38,pt(4.8).z,.29,.54)
  for(let k=1;k<8;k++){
   const t=k/8
   rod(p,brushed,line.getPointAt(t-.005),line.getPointAt(t+.005),.174)
  }
 }
 post(p,gold,0,9.8,0,.55,.35)
 post(p,chrome,0,9.66,0,.24,.15);post(p,steel,0,10.15,0,.37,.07)
 for(const r of [.5,.53,2.98,3.59])hoop(p,brushed,0,.398,0,r,.013,true)
 post(p,ink,0,.3,0,3.7,.09)
 for(let j=0;j<72;j++){
  const a=j*tau/72
  box(p,j%6?cream:gold,3.3*Math.sin(a),.395,3.3*Math.cos(a),.046,.012,j%6?.26:.68).rotation.y=a
 }
 for(const r of [1.43,2.12,3.65])hoop(p,gold,0,.4,0,r,.026,true)
 const axis=group(p),arm=group(axis,0,9.8)
 box(axis,glow(0xffbe54),0,.414,0,6,.02,.06)
 post(arm,steel,0,-8,0,.028,8)
 ball(arm,gold,0,-8,0,.61)
 hoop(arm,chrome,0,-8,0,.608,.018,true)
 post(arm,brushed,0,-7.44,0,.145,.18)
 post(arm,gold,0,-7.26,0,.082,.17)
 post(arm,ink,0,-8.95,0,.05,.48)
 return (t,v,u)=>{
  const q=pendulum(t,v,u)
  axis.rotation.y=-q.azimuth;arm.rotation.z=Math.atan2(q.h,q.drop)
  return 'Salınım '+fmt(q.period)+' s · Düzlem '+fmt(q.azimuth/rad,1)+'° · '+(isFinite(q.hours)?'Tam tur '+fmt(q.hours,1)+' sa':'Presesyon yok')
 }
}
function newton(p){
 const arms=[]
 for(const z of [-1.23,1.23]){
  for(const x of [-3.9,3.9]){
   post(p,ink,x,.3,z,.13,4.4);post(p,gold,x,.32,z,.23,.32)
   footing(p,x,z,.42)
   for(const h of [.64,3.79,4.54])post(p,brushed,x,h,z,.161,.115)
   rod(p,teal,V(x,3.85,z),V(x-Math.sign(x)*.83,4.7,z),.072)
  }
  rod(p,teal,V(-4.12,4.7,z),V(4.12,4.7,z),.15)
 }
 for(let i=0;i<5;i++){
  const a=group(p,(i-2)*1.02,4.7)
  arms.push(a)
  for(const z of [-1.23,1.23]){
   const x=(i-2)*1.02
   rod(p,brushed,V(x-.094,4.7,z),V(x+.094,4.7,z),.197)
   nut(p,x,4.7,z+Math.sign(z)*.2,.081,true)
   rod(a,chrome,V(0,-.19,z*.94),V(0,-.46,z*.852),.036)
  }
  for(const z of [-1.23,1.23])rod(a,ink,V(0,0,z),V(0,-3.1,0),.022)
  ball(a,i===0||i===4?gold:chrome,0,-3.1,0,.51)
  hoop(a,steel,0,-3.1,0,.505,.006,true)
 }
 return(t,n)=>{
  const q=cradle(t,n)
  arms.forEach((a,i)=>a.rotation.z=q.angles[i])
  return 'Kinetik '+fmt(q.kinetic)+' J · Potansiyel '+fmt(q.potential)+' J · Momentum '+fmt(Math.abs(q.momentum))+' kg·m/s'
 }
}
const fmt=(n,d=2)=>n.toLocaleString('tr-TR',{maximumFractionDigits:d,minimumFractionDigits:d})
function beam(p,c,r){
 const o=mesh(p,cylinder,glow(c),0,0,0);o.castShadow=false
 return (a,b)=>{
  const d=b.clone().sub(a)
  o.position.copy(a).lerp(b,.5);o.scale.set(r,d.length(),r)
  if(d.lengthSq()>1e-10)o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())
 }
}
function optics(p){
 const center=3.4,h=Math.sqrt(3)
 const pts=[[-2,-h],[0,h],[2,-h]]
 const shape=new T.Shape(pts.map(a=>new T.Vector2(...a)))
 mesh(p,new T.ExtrudeGeometry(shape,{depth:1.2,bevelEnabled:false}),new T.MeshPhysicalMaterial({color:0x85d5e9,envMap:skyMap,roughness:.035,clearcoat:1,envMapIntensity:1.22,transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false}),0,center,-.6)
 for(const z of [-.6,.6])pts.forEach(([x,y],i)=>{
  const [u,v]=pts[(i+1)%3]
  rod(p,steel,V(x,y+center,z),V(u,v+center,z),.036)
  rod(p,teal,V(x,y+center,-.6),V(x,y+center,.6),.04)
 })
 box(p,ink,0,1.55,0,4.4,.22,1.6)
 for(const x of [-1.76,1.76])post(p,teal,x,.3,0,.14,1.2)
 box(p,ink,5.58,2,0,.2,3.42,1.8)
 box(p,cream,5.46,2,0,.04,3.33,1.7)
 const source=group(p,-1,center)
 box(source,ink,-4.2,0,0,1,.55,.65);box(source,gold,-3.72,0,0,.24,.59,.69)
 for(let j=0;j<8;j++)box(source,brushed,-4.57+j*.09,0,0,.031,.6,.69)
 rod(source,chrome,V(-3.6,0,0),V(-3.47,0,0),.197)
 for(const x of [-1.76,1.76]){
  footing(p,x,0,.44)
  box(p,brushed,x,1.67,0,.37,.17,1.65)
  nut(p,x,1.67,.85,.053,true)
 }
 label(p,'N-BK7    /    60°',0,1.55,.81,1.26,.18)
 for(let j=0;j<=30;j++)box(p,brushed,5.56,.5+j*.1,.91,j%5?.065:.145,.015,.015)
 const base=post(p,teal,0,0,0,.1,1)
 base.userData.moving=true
 const white=beam(p,0xffffef,.053),rays=spectrum.map(([,n,c])=>[beam(p,c,.009),beam(p,c,.019)])
 return(t,inc)=>{
  const a=(inc-30)*rad,A=V(-1,center,0),B=V(-Math.cos(a),-Math.sin(a),0)
  source.rotation.z=a
  const C=A.clone().addScaledVector(B,4.2)
  base.position.set(C.x,(C.y+.3)/2,0);base.scale.y=C.y-.3
  const reach=t*7
  white(A.clone().addScaledVector(B,3.65),A.clone().addScaledVector(B,Math.max(0,3.65-reach)))
  const angles=spectrum.map(([,n],i)=>{
   const q=prism(inc,n),X=V(q.x,center+q.y,0)
   const Y=V(5.43,X.y+(5.43-q.x)*Math.tan(q.out),0)
   const d=A.distanceTo(X),f=Math.max(0,reach-3.65)
   rays[i][0](A,A.clone().lerp(X,Math.min(1,f/(d*n))))
   rays[i][1](X,X.clone().lerp(Y,Math.max(0,Math.min(1,(f-d*n)/X.distanceTo(Y)))))
   return q.deviation
  })
  return 'Sapma · Kırmızı '+fmt(angles[0])+'° · Mor '+fmt(angles.at(-1))+'°'
 }
}
function sound(p){
 const y=2.9
 const curve=Array.from({length:41},(_,i)=>new T.Vector2(i*.055,sag(i*.055)))
 const dishGeo=new T.LatheGeometry(curve,72)
 const dishMat=new T.MeshStandardMaterial({color:0xe1ede8,side:T.DoubleSide,metalness:.53,roughness:.34,envMap:skyMap,bumpMap:textures[1],bumpScale:.001})
 for(const s of [-1,1]){
  const dish=mesh(p,dishGeo,dishMat,6*s,y,0)
  dish.rotation.z=s*Math.PI/2
  hoop(p,teal,s*(6-sag(2.2)),y,0,2.2,.098).rotation.y=Math.PI/2
  footing(p,6*s,0,.49)
  for(let j=0;j<16;j++){
   const a=j*tau/16
   cable(p,steel,[0,.5,1,1.5,2.18].map(r=>[s*(6.05-sag(r)),y+r*Math.cos(a),r*Math.sin(a)]),.033)
  }
  for(const r of [.56,1.31,1.98])hoop(p,brushed,s*(6.055-sag(r)),y,0,r,.034).rotation.y=Math.PI/2
  rod(p,ink,V(6*s,y,0),V(6.42*s,y,0),.32)
  for(const z of [-1,1])rod(p,teal,V(6*s,.5,0),V(5.74*s,2.14,z),.076)
  post(p,ink,6*s,.3,0,.14,y-.3)
  post(p,teal,(6-focal)*s,.3,0,.045,y-.3)
  ball(p,gold,(6-focal)*s,y,0,.15)
 }
 const paths=[-2,-1.35,-.7,.7,1.35,2].map(r=>{
  const {d}=echo(r,20)
  const nodes=[V(-4.8,y,0),V(-6+d,y+r,0),V(6-d,y+r,0),V(4.8,y,0)]
  for(let i=0;i<3;i++)rod(p,glow(0xb5670d),nodes[i],nodes[i+1],.028).castShadow=false
  return {nodes,r,dot:ball(p,glow(0xff4925),0,0,0,.104)}
 })
 return(t,temp)=>{
  const q=echo(0,temp)
  for(const {nodes,r,dot} of paths){
   const {leg,length}=echo(r,temp),d=Math.min(length,t*q.speed/100)
   const j=d<leg?0:d<length-leg?1:2
   dot.position.copy(nodes[j]).lerp(nodes[j+1],(d-[0,leg,length-leg][j])/nodes[j].distanceTo(nodes[j+1]))
  }
  return 'Yol '+fmt(q.length,1)+' m · '+fmt(q.speed,1)+' m/s · Varış '+fmt(1000*q.delay,2)+' ms'
 }
}
function maglev(p){
 for(const x of [-6,-3,0,3,6])post(p,steel,x,.3,0,.24,.74)
 box(p,ink,0,1,0,15,.35,1.82)
 for(let j=0;j<30;j++)for(const z of [-.55,.55])box(p,j%2?teal:red,-7.25+j*.5,1.26,z,.46,.17,.46)
 const car=group(p)
 carriage(car)
 for(const x of [-6,-3,0,3,6]){
  footing(p,x,0,.43)
  box(p,brushed,x,.804,0,.85,.15,1.77)
 }
 for(const z of [-.93,.93]){
  box(p,brushed,0,1.11,z,14.96,.062,.07)
  box(p,steel,0,.9,z,15,.064,.08)
  for(let j=-7;j<=7;j++)nut(p,j,1,z,.046,true)
 }
 return(t,I)=>{
  const q=train(t,I)
  car.position.set(q.x,1.345+q.gap,0)
  return 'Aralık '+fmt(q.gap*1000,1)+' mm · Hız '+fmt(q.v,2)+' m/s · Kaldırma '+fmt(q.lift/1000,2)+' kN · İtki '+fmt(q.drive/1000,2)+' kN'
 }
}
function generator(p){
 const a=V(-.86,.86,0),b=V(.91,.86,0),c=V(-.41,1.56,0),d=V(.68,1.5,0),e=V(0,.76,0)
 for(const [x,y]of [[a,c],[a,e],[c,e],[c,d],[d,e],[d,b]])rod(p,teal,x,y,.051)
 const wheels=[]
 for(const point of [a,b]){
  const w=group(p,point.x,point.y)
  wheels.push(w);hoop(w,rubber,0,0,0,.475,.045)
  for(const side of [-1,1]){
   hoop(w,steel,0,0,side*.036,.456,.004)
   rod(w,brushed,V(0,0,0),V(0,0,side*.095),.059)
  }
  hoop(w,steel,0,0,0,.429,.024)
  for(let j=0;j<18;j++)rod(w,steel,V(),V(.43*Math.cos(j*tau/18),.43*Math.sin(j*tau/18),0),.007)
  for(const s of [-1,1])rod(p,ink,V(point.x,.3,s*.36),point,.04)
  box(p,ink,point.x,.34,0,.29,.08,.98)
 }
 rod(p,chrome,c,V(-.48,1.75,0),.043);ball(p,rubber,-.51,1.76,0,1).scale.set(.222,.065,.156)
 box(p,ink,.58,1.92,0,.15,.074,.234)
 box(p,glass,.58,1.962,0,.134,.016,.206)
 rod(p,ink,d,V(.59,1.85,0),.04);rod(p,ink,V(.59,1.85,-.44),V(.59,1.85,.44),.044)
 for(const s of [-1,1]){
  rod(p,rubber,V(.59,1.85,s*.25),V(.59,1.85,s*.47),.055)
  cable(p,ink,[[.59,1.85,s*.28],[.84,1.71,s*.31],[.68,1.51,s*.13],[.9,.88,s*.08]],.012)
  for(const x of [-.86,.91])nut(p,x,.394,s*.42,.055)
 }
 for(let j=0;j<12;j++)rod(p,steel,V(-.86,.86,-.24+j*.021),V(-.86,.86,-.228+j*.021),.158)
 cable(p,rubber,[[-.86,.86,-.24],[-1.21,.45,-.2],[-1.46,.334,0],[-1.9,.44,0]],.023)
 box(p,brushed,-2.12,.38,0,1.02,.145,.71)
 for(let j=0;j<8;j++)box(p,rubber,-1.704,.63+j*.072,0,.026,.027,.35)
 const pedal=group(p,0,.76,.14)
 hoop(pedal,gold,0,0,0,.19,.026)
 for(let j=0;j<5;j++)rod(pedal,steel,V(),V(.19*Math.cos(j*tau/5),.19*Math.sin(j*tau/5),0),.014)
 for(let j=0;j<30;j++)box(pedal,brushed,.21*Math.cos(j*tau/30),.21*Math.sin(j*tau/30),0,.019,.023,.022).rotation.z=j*tau/30
 rod(pedal,steel,V(0,0,-.28),V(0,0,0),.028)
 for(const s of [-1,1]){
  rod(pedal,steel,V(0,0,s*.14-.14),V(0,s*.245,s*.14-.14),.029)
  rod(pedal,ink,V(0,s*.245,s*.14-.14),V(0,s*.245,s*.35-.14),.05)
  rod(p,steel,V(0,.76+s*.19,.14),V(-.86,.86+s*.095,.14),.014)
 }
 rod(p,gold,V(-.86,.86,-.22),V(-.86,.86,.22),.115)
 box(p,ink,-2.12,1.32,0,.82,2.04,.51)
 label(p,'W',-2.12,2.13,.26,.54,.33)
 for(const j of [-1,1]){
  box(p,brushed,-2.12+j*.376,1.32,.26,.032,1.99,.023)
  for(const h of [.48,2.26])nut(p,-2.12+j*.376,h,.276,.021,true)
 }
 const bars=Array.from({length:12},(_,j)=>box(p,glow(teal),-2.12,.55+j*.12,.265,.58,.082,.03))
 return(t,rpm)=>{
  const q=bike(t,rpm)
  pedal.rotation.z=-q.phase;wheels[0].rotation.z=-2*q.phase
  bars.forEach((m,j)=>m.material.color.setHex(q.power>j*12?0x43ffac:0x294c4e))
  return 'Giriş '+fmt(q.input,1)+' W · Elektrik '+fmt(q.power,1)+' W · '+fmt(q.energy,1)+' J'
 }
}
function solar(p){
 const z0=51
 post(p,ink,0,.12,z0,.55,1.09)
 ball(p,new T.MeshBasicMaterial({map:textures[2],color:0xffd79c}),0,1.7,z0,.62)
 label(p,'GÜNEŞ',0,.85,z0+.56,1.14,.34)
 box(p,gold,0,.17,-1,.075,.04,104)
 for(let j=1;j<=30;j++)box(p,ink,0,.168,z0-j*scale,4.4,.011,.035)
 for(const x of [-1.86,1.86])box(p,gold,x,.17,-1,.055,.014,104)
 label(p,'07   /   GÜNEŞ SİSTEMİ',0,.17,52.7,3.9,.55).rotation.x=-Math.PI/2
 const targets=planets.map(([name,d,col],i)=>{
  const z=z0-d*scale,r=[.16,.24,.25,.19,.58,.49,.39,.38][i]
  post(p,ink,0,.15,z,.09,1.55)
  post(p,gold,0,.15,z,.25,.12)
  const globe=ball(p,new T.MeshStandardMaterial({map:textures[i+3],emissiveMap:textures[i+3],emissive:0x777777,roughness:.58}),0,1.7,z,r)
  globe.rotation.y=i===2?-.88:i*.88
  post(p,brushed,0,.27,z,.126,.12)
  post(p,brushed,0,.405,z,.095,.025)
  for(let j=0;j<4;j++)nut(p,Math.cos(j*tau/4)*.18,.28,z+Math.sin(j*tau/4)*.18,.023)
  post(p,brushed,0,1.665-r,z,.113,.05)
  if(i===5)hoop(p,gold,0,1.7,z,.76,.072,true).rotation.z=.34
  
  const side=i%2?1:-1
  box(p,teal,side*1.2,.174,z,2.4,.03,.06)
  const sign=label(p,name.toLocaleUpperCase('tr'),side*1.43,.198,z,1.82,.44)
  sign.rotation.x=-Math.PI/2
  return z
 })
 const marker=hoop(p,glow(0xffc53f),0,1.7,0,.94,.055,true)
 const light=ball(p,glow(0xffee77),0,1.7,0,.136)
 return(t,i)=>{
  const [name,d]=planets[i]
  marker.position.z=targets[i]
  const speed=solarSpeed(d)
  light.visible=t>0;light.position.y=2.37;light.position.z=Math.max(targets[i],z0-t*speed*scale/lightSeconds)
  return name+' · '+fmt(d,4)+' AB · '+fmt(d*scale)+' m · Işık '+fmt(d*lightSeconds/60,1)+' dk ('+speed+'×)'
 }
}
function grounds(root){
 const pave=(x,z,w,d,h=.13)=>box(root,paving,x,h-.03,z,w,.06,d)
 pave(214,56.5,5,149)
 for(const x of [211.46,216.54]){
  for(const [a,b] of [[-13,15.48],[18.51,49.49],[52.51,89.49],[92.51,108.49],[111.6,130.9]]){
   box(root,0x908778,x,.11,(a+b)/2,.12,.106,b-a)
  }
 }
 for(const z of [17,51,91])pave(214,z,22,3,.14)
 pave(217,-15,34,3);pave(232.5,-9,3,12,.124);pave(237,-6,9,3,.128)
 pave(205,110,19,3)
 pave(197,106,3,11)
 pave(182,101,29,3,.135)
 for(let i=0;i<9;i++)box(root,cream,179+i*1.5,.16,101,.84,.03,3)
 for(const z of [34,70,106]){
  for(const x of [205,223]){
   for(const d of [-1.42,1.42]){
   box(root,ink,x+d,.293,z,.135,.45,.82)
   box(root,ink,x+d,.72,z-.38,.12,.73,.12)
  }
  for(let j=0;j<3;j++)box(root,wood,x,.74+j*.144,z-.32,3.82,.117,.087)
   for(let i=0;i<4;i++)box(root,wood,x,.51,z-.33+i*.22,3.82,.095,.19)
   post(root,teal,x-2.7,.09,z,.078,3.12)
   post(root,cream,x-2.7,3.21,z,.21,.36)
   post(root,ink,x-2.7,3.57,z,.32,.09)
   box(root,cream,x,.26,z-1.35,5.2,.37,1.28)
   box(root,0x443325,x,.45,z-1.35,5,.04,1.1)
  for(const d of [-1,1])for(let j=0;j<3;j++)nut(root,x+d*1.42,.74+j*.144,z-.27,.025,true)
  }
 }
 for(const s of [-1,1])post(root,ink,214+4*s,.12,114,.14,3.9)
 for(const s of [-1,1]){
  post(root,brushed,214+4*s,.096,114,.22,.39)
  post(root,gold,214+4*s,2.94,114,.17,.09)
 }
 box(root,teal,214,3.65,114,8.4,1.08,.24)
 label(root,'AÇIK HAVA FİZİK PARKI',214,3.65,114.125,8.36,1.02)
}
// Repeated marks, bolts and posts share their parent's local frame. Keep
// independent parts, transparent surfaces and the custom paving shader separate.
function batchFixtures(parent){
 const batches=new Map()
 for(const part of parent.children){
  if(part.isGroup){batchFixtures(part);continue}
  if(!part.isMesh||part.isInstancedMesh||part.userData.moving||!part.material.isMeshStandardMaterial||
     part.material===paving||part.material.transparent)continue
  const key=part.geometry.id+'-'+part.material.id
  if(!batches.has(key))batches.set(key,[])
  batches.get(key).push(part)
 }
 for(const parts of batches.values()){
  if(parts.length<3)continue
  const first=parts[0]
  const mesh=new T.InstancedMesh(first.geometry,first.material,parts.length)
  mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow
  parts.forEach((part,i)=>{
   part.updateMatrix()
   mesh.setMatrixAt(i,part.matrix)
   parent.remove(part)
  })
  parent.add(mesh)
 }
}
export async function buildPark(model,panorama){
 skyMap=panorama.clone()
 skyMap.mapping=T.EquirectangularReflectionMapping
 skyMap.needsUpdate=true
 const sharedStone=model.userData.scans?.pathScan?.value
 const stone=sharedStone?sharedStone.clone():await new T.TextureLoader().loadAsync('./scans/concrete_pavers_02.jpg')
 stone.wrapS=stone.wrapT=T.RepeatWrapping;stone.anisotropy=8;stone.needsUpdate=true
 paving=new T.MeshStandardMaterial({color:0xf5efe4,map:stone,roughness:.84,bumpMap:stone,bumpScale:.026})
 paving.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
  vMapUv=(modelMatrix*vec4(position,1.)).xz/4.;vBumpMapUv=vMapUv;`)
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  diffuseColor.rgb*=vec3(1.51,1.59,1.62);`)
 }
 cube=new T.BoxGeometry();sphere=new T.SphereGeometry(1,40,28);cylinder=new T.CylinderGeometry(1,1,1,40)
 const park=group(model)
 park.name='Açık Hava Fizik Parkı'
 await finishMaterials()
 grounds(park)
 garden(park,sites,radii)
 const stations=sites.map(([x,z],i)=>{
  const p=group(park,x,0,z);p.name=names[i];p.userData.station=i
  if(i!==6)plinth(p,i)
  return [foucault,newton,optics,sound,maglev,generator,solar][i](p)
 })
 batchFixtures(park)
 return {park,stations}
}
