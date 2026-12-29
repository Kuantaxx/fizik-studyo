import {sculpt,closeHead} from './faces.js'
import {arrange,rig,skin,animator} from './students.js'
import {schoolWear,bags} from "./uniform.js"
import {plantPark} from "./park-garden.js"
import {campusEnv} from "./materials.js"
// The pose meshes use Blender Z up. Apply the basis change once per instance.
const T=window.THREE,loader=new T.TextureLoader()
const files=async n=>{
 const r=await fetch('./detail/'+n+'.bin')
 if(!r.ok)throw new Error('Detay dosyası yüklenemedi ('+r.status+'): '+n)
 return r.arrayBuffer()
}
async function texture(name,color=false){
 const map=await loader.loadAsync('./detail/'+name)
 if(color)map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return map
}
async function geometry(name){
 const data=await files(name),out=[]
 const stride=name.startsWith('student')?19:8
 for(let offset=0;offset<data.byteLength;){
  const [nv,ni]=new Uint32Array(data,offset,2)
  offset+=8
  const attrs=new T.InterleavedBuffer(new Float32Array(data,offset,nv*stride),stride)
  offset+=nv*stride*4
  const geo=new T.BufferGeometry()
  for(const [key,size,start] of [['position',3,0],['normal',3,3],['uv',2,6]])geo.setAttribute(key,new T.InterleavedBufferAttribute(attrs,size,start))
  if(stride===19)for(const [key,size,start] of [['tailoring',3,8],['joints',4,11],['weights',4,15]])geo.setAttribute(key,new T.InterleavedBufferAttribute(attrs,size,start))
  geo.setIndex(new T.BufferAttribute(new Uint32Array(data,offset,ni),1))
  offset+=ni*4
  out.push(geo)
 }
 return out
}
function instance(model,geo,mat,count){
 const mesh=new T.InstancedMesh(geo,mat,count)
 mesh.receiveShadow=mesh.castShadow=true
 mesh.frustumCulled=false
 model.add(mesh)
 return mesh
}
async function person(model,actors,id,index,ground){
 const rows=actors.filter(p=>p.id===index)
 const [parts,motion]=await Promise.all([geometry('student'+index),rig(index,files)])
 const palette=new T.DataTexture(new Float32Array(rows.length*motion.size),motion.size/4,rows.length,T.RGBAFormat,T.FloatType)
 sculpt(parts[1],index)
 async function buildPart(geo,part){
  const near=part===3,k=near?1:part
  const key=id+['_body','_head','_opacity'][k]
  const [map,normalMap]=await Promise.all([texture(key+(near||k===2?'_color.webp':'_color.jpg'),true),k===2?null:texture(key+(near?'_normal.webp':'_normal.jpg'))])
  const mat=new T.MeshStandardMaterial({map,normalMap,normalScale:new T.Vector2(.58,-.58),roughness:k===1?.61:.82,alphaTest:k===2?.4:0,side:k===2?T.DoubleSide:T.FrontSide})
  mat.emissive.setScalar(k===1?.152:.073)
  if(k===0){
   geo.setAttribute('worn',new T.InstancedBufferAttribute(Float32Array.from(rows,p=>p.seat?0:1),1))
   schoolWear(mat,index)
  }
  if(k===1)mat.normalScale.set(.4,-.4)
  if(k===2){mat.alphaToCoverage=true;mat.alphaTest=.26;mat.roughness=.62}
  skin(mat,palette,'student-'+index+'-'+part,k===1?index:-1)
  const mesh=instance(model,geo,mat,rows.length)
  if(near){mesh.count=0;mesh.visible=false}
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:k===2?map:null,alphaTest:mat.alphaTest,side:mat.side})
  skin(depth,palette,'depth-'+index+'-'+part)
  mesh.customDepthMaterial=depth
  return mesh
 }
 const meshes=await Promise.all(parts.map((geo,part)=>buildPart(geo,part)))
 const loadNear=()=>buildPart(closeHead(parts[1]),3)
 return animator(motion,rows,meshes,bags(model,meshes[0],index),palette,ground,loadNear,()=>model.userData.onDetailReady?.())
}
function contactShadows(model,layout){
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying vec2 coord;
   void main(){coord=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 coord;
   void main(){gl_FragColor=vec4(.023,.015,.012,.46*exp(-20.*dot(coord,coord)));}`
 })
 const actors=model.userData.actors||[]
 const ground=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,layout.people.length+layout.trees.length)
 const obj=new T.Object3D()
 let i=0
 for(const [x,y,z,,yaw]of layout.people){
  const isWalker=Boolean(actors[i]?.route)
  obj.position.set(x,z+.006,-y)
  obj.rotation.set(-Math.PI/2,yaw,0,'YXZ')
  obj.scale.set(1.06,isWalker?1.9:.97,1)
  obj.updateMatrix()
  ground.setMatrixAt(i++,obj.matrix)
 }
 obj.rotation.set(-Math.PI/2,0,0,'YXZ')
 for(const [x,y,z,h,,,slim]of layout.trees){
  obj.position.set(x,z+.01,-y)
  const rad=slim?1.15*h:2.85*h
  obj.scale.set(rad,rad,1)
  obj.updateMatrix()
  ground.setMatrixAt(i++,obj.matrix)
 }
 model.add(ground)
 return ground
}
function leaves(points,level,seed){
 const geo=new T.BufferGeometry(),v=[],uv=[],colors=[],norm=[],idx=[]
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const axes=new T.Euler(),pt=new T.Vector3()
 const count=[1600,480,120][level]
 for(let i=0;i<count;i++){
  const center=new T.Vector3().fromArray(points,i*3)
  axes.set(rand()*Math.PI,rand()*6.28,rand()*6.28)
  const size=(.75+rand()*.53)*[.34,.74,1.23][level]
  const c=(.68+rand()*.57)*(.48+.15*center.z)
  const n=center.clone().sub(new T.Vector3(0,0,2.25)).normalize()
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
   pt.set((a-.5)*size*.52,(b-.5)*size,0).applyEuler(axes).add(center)
   v.push(...pt.toArray());uv.push(.008+.426*a,b)
   norm.push(n.x,n.y,n.z)
   colors.push(c*1.08,c*1.18,c*.8)
  }
  const j=4*i
  idx.push(j,j+1,j+2,j,j+2,j+3)
 }
 for(const [name,values]of [['position',v],['uv',uv],['color',colors],['normal',norm]])geo.setAttribute(name,new T.Float32BufferAttribute(values,name==='uv'?2:3))
 geo.setIndex(idx)
 return geo
}
async function plantation(model,layout,species,maps){
 const [map,alphaMap,bark]=maps
 const points=new Float32Array(await files('crown'+species))
 const rows=layout.trees.filter(p=>p[4]===species).map(([x,y,z,s,_,angle,slim])=>{
  const obj=new T.Object3D()
  obj.position.set(x,z-.035,-y)
  obj.rotation.set(-Math.PI/2,angle,0,'YXZ')
  const w=s*(slim?.46:1.54)
  obj.scale.set(w,w,s*(slim?2.19:1.69))
  obj.updateMatrix()
  return obj
 })
 const wood=new T.MeshStandardMaterial({map:bark,roughness:1,bumpMap:bark,bumpScale:.027,side:T.DoubleSide})
 wood.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=vec2(position.x+position.y,position.z)*1.7;vBumpMapUv=vMapUv;')
 }
 const batches=await Promise.all([0,1,2].map(async level=>{
  const trunk=level===2?new T.CylinderGeometry(.034,.12,3,6).rotateX(Math.PI/2).translate(0,0,1.5):(await geometry('wood'+species+'_'+level))[0]
  const mat=new T.MeshLambertMaterial({map,alphaMap,alphaTest:[.41,.27,.19][level],vertexColors:true,side:T.DoubleSide,emissive:0x050a02})
  mat.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    vec3 pigment=texture2D(map,vMapUv).rgb;
    float coverage=texture2D(alphaMap,vAlphaMapUv).g;
    diffuseColor.rgb*=pow(pigment/max(.36,coverage),vec3(1.94))*vec3(1.17,1.3,1.);
   `).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
  }
  return [instance(model,trunk,wood,rows.length),instance(model,leaves(points,level,species+334),mat,rows.length)]
 }))
 const last=new T.Vector3(Infinity,Infinity,Infinity)
 return eye=>{
  if(last.distanceToSquared(eye)<.0625)return false
  last.copy(eye)
  const counts=[0,0,0]
  let changed=false
  for(const obj of rows){
   const d2=eye.distanceToSquared(obj.position)
   const level=d2<529?0:d2<6724?1:2
   if(obj.userData.level!==level){obj.userData.level=level;changed=true}
   counts[level]++
  }
  if(!changed)return false
  const slot=[0,0,0]
  for(const obj of rows){
   const level=obj.userData.level
   const i=slot[level]++
   for(const m of batches[level])m.setMatrixAt(i,obj.matrix)
  }
  batches.forEach((pair,i)=>pair.forEach(m=>{m.count=counts[i];m.instanceMatrix.needsUpdate=true}))
  return true
 }
}
export async function addDetail(model){
 const layoutRes=await fetch('./detail/layout.json')
 if(!layoutRes.ok)throw new Error('Yerleşim dosyası yüklenemedi ('+layoutRes.status+')')
 const layout=await layoutRes.json()
 // Remove trees intersecting relocated Tıbbi Fizik and students inside Vadi-6 prism plinth
 layout.trees=layout.trees.filter(([x,y])=>!(x>=-158&&x<=-110&&(-y)>=-125&&(-y)<=-77))
 layout.people=layout.people.filter(([x,y])=>Math.hypot(x-464.1,(-y)+79.5)>=4.9)
 plantPark(layout)
 model.userData.layout=layout
 const actors=arrange(layout)
 model.userData.actors=actors
 const ground=contactShadows(model,layout)
 const sharedBark=model.userData.scans?.barkScan?.value
 const bark=sharedBark||await loader.loadAsync('./scans/bark_willow.jpg')
 bark.wrapS=bark.wrapT=T.RepeatWrapping
 if(!sharedBark){bark.colorSpace=T.SRGBColorSpace;bark.needsUpdate=true}
 const maps=await Promise.all([texture('leaves_diff.jpg'),texture('leaves_alpha.jpg'),bark])
 const [a,b,...students]=await Promise.all([plantation(model,layout,0,maps),plantation(model,layout,1,maps),
 ...['m024','f008','m017','f005','m011','f001'].map((id,i)=>person(model,actors,id,i,ground))])
 model.userData.detail=(eye,view)=>{
  let changed=a(eye)
  changed=b(eye)||changed
  for(const s of students)changed=s.detail(eye,view)||changed
  return changed
 }
 model.userData.detail(new T.Vector3(0,540,0))
}
