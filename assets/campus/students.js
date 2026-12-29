import {complexion} from './faces.js'
// Rocketbox poses are stored as three affine rows per joint in Blender coordinates.
// A single texture per character type lets all its instances use different clips.
const T=window.THREE,pi=Math.PI
const rigs=[]
export function rig(index,files){
 const i=index%2
 return rigs[i]??=Promise.all([fetch('./detail/pose'+i+'.json').then(r=>{
  if(!r.ok)throw new Error('Poz dosyası yüklenemedi ('+r.status+'): pose'+i)
  return r.json()
 }),files('pose'+i)])
 .then(([meta,data])=>({...meta,frames:new Float32Array(data),size:meta.bones*12}))
}
export function skin(mat,palette,key,face=-1){
 const previous=mat.onBeforeCompile
 mat.customProgramCacheKey=()=>key
 mat.onBeforeCompile=function(s,r){
  previous.call(this,s,r)
  s.uniforms.poses={value:palette}
  s.vertexShader=`
   attribute float poseRow;
   #define ROW_ID int(poseRow)
   uniform highp sampler2D poses;
   attribute vec4 joints,weights;
   mat4 joint(float id){
    ivec2 p=ivec2(int(id)*3,ROW_ID);
    return transpose(mat4(texelFetch(poses,p,0),texelFetch(poses,p+ivec2(1,0),0),
      texelFetch(poses,p+ivec2(2,0),0),vec4(0.,0.,0.,1.)));
   }
  `+s.vertexShader.replace('void main() {',`void main() {
   mat4 pose=weights.x*joint(joints.x)+weights.y*joint(joints.y);
   if(weights.z>0.)pose+=weights.z*joint(joints.z);
   if(weights.w>0.)pose+=weights.w*joint(joints.w);`)
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=mat3(pose)*objectNormal;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=(pose*vec4(transformed,1.)).xyz;')
  if(face>=0)complexion(s,face)
 }
}
// Two parallel lanes joined by tangent semicircles. Distance drives both feet and root.
function path(x,z,length,r,horizontal=false){
 const arc=pi*r,half=length+arc
 return d=>{
  d%=2*half
  const sign=d<half?1:-1
  d%=half
  const a=Math.max(0,d-length)/r
  const u=-sign*r*Math.cos(a),v=sign*(Math.min(length,d)-length/2+r*Math.sin(a))
  const yaw=a+(sign<0?pi:0)
  return horizontal?[x+v,z-u,yaw+pi/2]:[x+u,z+v,yaw]
 }
}
export function arrange(layout){
 const groups=[],actors=[],routes=[
  [path(-61.55,15,19,.92),.131,10,2],
  [path(0,76,35,1.22),.11,8,3],
  [path(396,79,84,1.05,true),.136,33,4],
  [path(214,56,88,1.24),.13,8,6],
  [path(61,15,19,.9),.131,3,2],
  [path(368,-84,50,1.22),.13,5,3]
 ]
 layout.people=layout.people.filter(p=>p[3]<4)
 for(const [x,y,z,id,a,h]of layout.people){
  const cx=x+.75*Math.sin(a),cz=-y+.75*Math.cos(a)
  let group=groups.find(g=>Math.hypot(cx-g.cx,cz-g.cz)<.55)
  if(!group){group={cx,cz,count:0,phase:groups.length*7.83};groups.push(group)}
  actors.push({x,z:-y,floor:z,id,a,h,group,slot:group.count++})
 }
 routes.forEach(([route,floor,start,n],j)=>{
  const lane=[]
  for(let i=0;i<n;i++){
   const d=start+i*[22,25,44,31,22,35][j], [x,z,a]=route(d)
   lane.push({x,z,a,id:i%2?5:4,h:i%2?.968:.954,route,floor,d,speed:1.09+j*.028})
  }
  lane.forEach(p=>{Object.defineProperty(p,'neighbors',{value:lane.filter(other=>other!==p)});actors.push(p)})
 })
 const seats=[[5.35,55],[-5.35,65],[5.35,22],[-5.35,-38],[46,20],[-76,-21],[352,57],[384,18],[362,-100],[205,34],[223,70],[205,106]]
 seats.forEach(([x,z],j)=>{
  for(const side of [-1,1]){
   actors.push({x:x+side*.54,z:z+.075,floor:.085,id:(j+(side>0?3:0))%6,a:-side*.28,h:.955,seat:true,rises:side<0})
  }
 })
 actors.forEach((p,i)=>{
  p.index=i;p.seed=(i*17.473)%31
  if(i>=layout.people.length)layout.people.push([p.x,-p.z,p.floor,p.id,p.a,p.h])
 })
 return actors
}
function pickPose(rig,out,offset,key,seed){
 const {clips,frames,size}=rig,c=clips[key]
 const base=(c.start+(Math.floor(seed*7)%c.count))*size
 out.set(frames.subarray(base,base+size),offset)
}
function pose(rig,out,o,p){
 const key=p.route?'walk':p.seat?'sit':p.group.count===1?'idle':p.slot===0?'talk':'listen'
 pickPose(rig,out,o,key,p.seed)
 const female=p.id%2,head=o+60,smile=p.route?.18:.36
 function move(b,z,x=0,y=0){
  for(let k=0;k<12;k+=4)out[o+b*12+k+3]+=out[head+k]*x+out[head+k+1]*y+out[head+k+2]*z
 }
 for(let i=0;i<2;i++){
  const side=2*i-1,rest=p.id===2?-.0006:female?.00108:.00054
  move(26+i,-rest)
  move(18+i,.00068*smile)
  move(22+i,smile*(.0034+side*.00049),side*smile*.0017)
  move(24+i,.0014*smile,0,-.00063*smile)
 }
}
export function animator(rig,rows,meshes,bags,palette,ground,loadNear,onNearReady){
 const obj=new T.Object3D(),spine=new T.Matrix4(),bind=new T.Matrix4().makeTranslation(0,.183,rows[0].id%2?1.19:1.235)
 const data=palette.image.data
 const [body,far,hair]=meshes
 let near=meshes[3]||null,loadingNear=false
 const transforms=rows.map(()=>new T.Matrix4()),packs=rows.map(()=>new T.Matrix4())
 const dyes=bags.map(b=>b.instanceColor?.array.slice())
 const worn=body.geometry.attributes.worn
 for(const mesh of meshes)mesh.geometry.setAttribute('poseRow',new T.InstancedBufferAttribute(new Float32Array(rows.length),1))
 const sphere=new T.Sphere(new T.Vector3(),5)
 // Keep a shadow margin and include students seen in the pool and facade mirrors.
 function visible(view,p){
  if(!view)return true
  const {x,z,floor}=p,y=floor+1
  sphere.center.set(x,y,z)
  if(view.intersectsSphere(sphere))return true
  sphere.center.y=1.82-y
  if(view.intersectsSphere(sphere))return true
  if(x<70||x>190||z<93)return false
  sphere.center.set(x,y,186-z)
  return view.intersectsSphere(sphere)
 }
 // Pose rows stay stable across camera changes, even with playback paused.
 // Only submit visible instances. Every face uses one level, never both.
 const shown=new Uint8Array(rows.length)
 const nextLevels=new Uint8Array(rows.length)
 function detail(eye,view){
  let changed=false
  for(let i=0;i<rows.length;i++){
   const p=rows[i]
   let level=!visible(view,p)?0:(p.x-eye.x)**2+(p.z-eye.z)**2+(p.floor+1.55-eye.y)**2<36?2:1
   if(level===2&&!near){
    if(loadNear&&!loadingNear){
     loadingNear=true
     loadNear().then(mesh=>{
      mesh.geometry.setAttribute('poseRow',new T.InstancedBufferAttribute(new Float32Array(rows.length),1))
      near=mesh;meshes.push(mesh);shown.fill(0)
      onNearReady?.()
     }).catch(()=>{loadingNear=false})
    }
    level=1
   }
   nextLevels[i]=level
   if(shown[i]!==level)changed=true
  }
  if(!changed)return false
  let count=0,close=0,distant=0
  for(let i=0;i<rows.length;i++){
   const level=nextLevels[i]
   shown[i]=level
   if(!level)continue
   const p=rows[i]
   worn.setX(count,p.seat?0:1)
   body.setMatrixAt(count,transforms[i])
   hair.setMatrixAt(count,transforms[i])
   body.geometry.attributes.poseRow.setX(count,i)
   hair.geometry.attributes.poseRow.setX(count,i)
   const head=level===2?near:far,slot=level===2?close++:distant++
   head.setMatrixAt(slot,transforms[i])
   head.geometry.attributes.poseRow.setX(slot,i)
   for(let k=0;k<bags.length;k++){
    const bag=bags[k],colors=dyes[k]
    bag.setMatrixAt(count,packs[i])
    if(colors)bag.instanceColor.setXYZ(count,colors[3*i],colors[3*i+1],colors[3*i+2])
   }
   count++
  }
  for(const mesh of meshes){
   mesh.count=mesh===near?close:mesh===far?distant:count
   mesh.visible=mesh.count>0
   mesh.instanceMatrix.needsUpdate=true
   mesh.geometry.attributes.poseRow.needsUpdate=true
  }
  worn.needsUpdate=true
  for(const bag of bags){
   bag.visible=count>0;bag.count=count
   bag.instanceMatrix.needsUpdate=true
   if(bag.instanceColor)bag.instanceColor.needsUpdate=true
  }
  return true
 }
 rows.forEach((p,i)=>{
  const offset=i*rig.size
  pose(rig,data,offset,p)
  obj.position.set(p.x,p.floor,p.z)
  obj.rotation.set(-pi/2,p.a,0,'YXZ')
  obj.scale.set(.94*p.h,.94*p.h,p.h)
  obj.updateMatrix()
  transforms[i].copy(obj.matrix)
  const j=offset+36
  spine.set(...data.subarray(j,j+12),0,0,0,1)
  if(p.seat){
   obj.position.set(p.x+Math.sign(-p.a)*.47,p.floor+.215,p.z+.55)
   obj.rotation.y+=pi;obj.scale.setScalar(.9);obj.updateMatrix()
  }else obj.matrix.multiply(spine).multiply(bind)
  packs[i].copy(obj.matrix)
  if(p.route){
   obj.position.set(p.x,p.floor+.006,p.z);obj.scale.set(1,1.55,1);obj.updateMatrix()
   ground.setMatrixAt(p.index,obj.matrix)
  }
 })
 ground.instanceMatrix.needsUpdate=true
 palette.needsUpdate=true
 return {detail}
}
