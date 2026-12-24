// Coordinates in the campus viewer (east, height, south).
// Keep the central planet walk, crossing paths and experiment sight lines open.
export const groves=[
 [196,1],[202,4],[209,1],[221,4],[229,1],[234,7],
 [195,14],[235,21],[195,28],[198,33],[211,29],[218,30],[233,28],[235,35],
 [194,41],[197,40],[218,41],[234,41],[195,54],[235,48],
 [194,65],[196,61],[210,63],[218,62],[235,63],[235,69],
 [195,76],[202,80],[209,78],[219,79],[226,78],[234,81],
 [235,95],[231,102],[219,104],[194,83],[194,115],[203,118],[226,116],[234,112]
]
export function plantPark(layout){
 groves.forEach(([x,z],i)=>{
  const size=.89+.39*(.5+.5*Math.sin(i*8.43))
  layout.trees.push([x,-z,.07,size,i%3===1?1:0,i*2.38,[10,11,12,16,22,23,24,25,34].includes(i)])
 })
}
function makeClumpGeo(T,bladeCount){
 const v=[],c=[],idx=[]
 const push=(x,y,z,s)=>{v.push(x,y,z);c.push(s,s,s)}
 for(let i=0;i<bladeCount;i++){
  const a=(i/bladeCount)*Math.PI*2+.2
  const dx=Math.cos(a),dz=Math.sin(a),wx=-dz*.07,wz=dx*.07
  const h=.72+(i%3)*.14,bend=.18+(i%2)*.14
  const k=v.length/3
  push(-wx,0,-wz,.34);push(wx,0,wz,.42)
  push(dx*bend*.4-wx*.6,h*.65,dz*bend*.4-wz*.6,.96)
  push(dx*bend*.4+wx*.6,h*.65,dz*bend*.4+wz*.6,1.12)
  push(dx*bend,h,dz*bend,1.38)
  idx.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}
function makeFlowerGeo(T){
 const v=[],idx=[]
 const add=(x,y,z)=>v.push(x,y,z)
 for(let j=0;j<5;j++){
  const b=j*1.257,u=.12*Math.cos(b),w=.12*Math.sin(b),l=v.length/3
  add(0,0,0);add(u-w*.52,.04,w+u*.52);add(u+w*.52,.07,w-u*.52)
  idx.push(l,l+1,l+2)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}
export function garden(root,sites,radii){
 const T=window.THREE
 let seed=712
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const greens=[0x486229,0x708644,0x829947,0x365535,0x819467,0x889846].map(n=>new T.Color(n))
 const petals=[0x9573be,0x744395,0xb899de,0xffe5ac,0xffb51c,0xf8f2e4].map(n=>new T.Color(n))
 const rimMat1=new T.MeshStandardMaterial({color:0x76726a,roughness:.8})
 const rimMat2=new T.MeshStandardMaterial({color:0xb4ad99,roughness:.8})
 const soilMat=new T.MeshStandardMaterial({color:0x48301f,side:T.DoubleSide})
 const grassData=[],flowerData=[]
 function planting(x,y,z,h,j){
  grassData.push([x,y,z,h,j%6])
  flowerData.push([x+(rand()-.5)*.18,y+h*.92,z+(rand()-.5)*.18,.8+rand()*.5,j%6])
 }
 function border(x,z,r,a,b){
  const g=new T.Group();g.position.set(x,0,z);g.userData.isGarden=true;root.add(g)
  for(const [rad,depth,y,mat]of [[r,.07,.119,rimMat1],[r+1.26,.088,.15,rimMat2]]){
   const rim=new T.Mesh(new T.TorusGeometry(rad,depth,6,36,b-a),mat)
   rim.rotation.order='YXZ';rim.rotation.set(Math.PI/2,-a,0)
   rim.position.y=y;rim.receiveShadow=rim.castShadow=true;rim.userData.isGarden=true;g.add(rim)
  }
  const soil=new T.Mesh(new T.RingGeometry(r,r+1.27,48,1,a,b-a),soilMat)
  soil.rotation.x=Math.PI/2;soil.position.y=.108;soil.receiveShadow=true;soil.userData.isGarden=true;g.add(soil)
  const count=Math.min(54,Math.floor((b-a)*r*4.5))
  for(let i=0;i<count;i++){
   const t=a+rand()*(b-a),d=r+.18+rand()*.92
   planting(x+d*Math.cos(t),.11,z+d*Math.sin(t),.24+rand()*.34,Math.floor(6*t+6))
  }
 }
 sites.slice(0,6).forEach(([x,z],i)=>{
  const r=radii[i]+.11
  border(x,z,r,.36,1.03)
  border(x,z,r,2.11,2.78)
  border(x,z,r,3.47,5.94)
 })
 for(const z of [34,70,106])for(const x of [205,223]){
  for(let j=0;j<24;j++)planting(x-2.26+4.52*rand(),.44,z-1.35+.93*(rand()-.5),.28+rand()*.38,Math.floor(j/4))
 }
 groves.forEach(([x,z],i)=>{
  for(let j=0;j<18;j++){
   const a=rand()*6.28,r=.28+rand()*1.15
   grassData.push([x+r*Math.cos(a),.073,z+r*Math.sin(a),.18+rand()*.34,i%6])
  }
 })
 for(let i=0;i<2200;i++){
  const x=193+rand()*42,z=rand()*117
  if(Math.abs(x-214)<2.65||[17,51,91,110,101].some(v=>Math.abs(v-z)<1.8))continue
  if(sites.slice(0,6).some(([a,b],j)=>Math.hypot(x-a,z-b)<radii[j]+.4))continue
  if(x<199&&z>99||z<8&&x>231)continue
  grassData.push([x,.065,z,.09+rand()*.13,i%6])
 }
 const dummy=new T.Object3D()
 const clumpGeo=makeClumpGeo(T,4)
 const grassMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x090b03})
 const grassInst=new T.InstancedMesh(clumpGeo,grassMat,grassData.length)
 grassInst.castShadow=false;grassInst.receiveShadow=true;grassInst.userData.isGarden=true
 grassData.forEach(([x,y,z,h,k],i)=>{
  dummy.position.set(x,y,z)
  dummy.rotation.set(0,rand()*6.283,0)
  const w=.55+h*1.35
  dummy.scale.set(w,h,w)
  dummy.updateMatrix()
  grassInst.setMatrixAt(i,dummy.matrix)
  grassInst.setColorAt(i,greens[k])
 })
 grassInst.instanceMatrix.needsUpdate=true
 if(grassInst.instanceColor)grassInst.instanceColor.needsUpdate=true
 root.add(grassInst)
 if(flowerData.length){
  const flGeo=makeFlowerGeo(T)
  const flMat=new T.MeshLambertMaterial({side:T.DoubleSide,emissive:0x0a0a06})
  const flInst=new T.InstancedMesh(flGeo,flMat,flowerData.length)
  flInst.castShadow=false;flInst.receiveShadow=true;flInst.userData.isGarden=true
  flowerData.forEach(([x,y,z,s,k],i)=>{
   dummy.position.set(x,y,z)
   dummy.rotation.set((rand()-.5)*.25,rand()*6.283,(rand()-.5)*.25)
   dummy.scale.setScalar(s)
   dummy.updateMatrix()
   flInst.setMatrixAt(i,dummy.matrix)
   flInst.setColorAt(i,petals[k])
  })
  flInst.instanceMatrix.needsUpdate=true
  if(flInst.instanceColor)flInst.instanceColor.needsUpdate=true
  root.add(flInst)
 }
}
