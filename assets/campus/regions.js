// Partition the largest static surfaces once. Three.js then culls them for
// each camera separately, including the sun, reflections and cube probes.
const T=window.THREE
function cell(x,z,width){
 return Math.floor(x/width)*65536+Math.floor(z/width)
}
export function splitSurface(mesh,width){
 const source=mesh.geometry,indices=source.index?.array,p=source.attributes.position
 const n=indices?.length??p.count
 const regions=new Map(),point=new T.Vector3()
 mesh.updateWorldMatrix(true,false)
 for(let i=0;i<n;i+=3){
  const a=indices?indices[i]:i
  point.fromBufferAttribute(p,a).applyMatrix4(mesh.matrixWorld)
  const key=cell(point.x,point.z,width)
  let group=regions.get(key)
  if(!group){group={ids:[],bounds:new T.Box3()};regions.set(key,group)}
  for(let j=i;j<i+3;j++){
   const k=indices?indices[j]:j
   group.ids.push(k)
   group.bounds.expandByPoint(point.fromBufferAttribute(p,k))
  }
 }
 // Indices are local to a region, vertex attributes and materials are shared.
 for(const {ids,bounds} of regions.values()){
  const geo=new T.BufferGeometry()
  for(const [name,attr] of Object.entries(source.attributes))geo.setAttribute(name,attr)
  geo.setIndex(new T.BufferAttribute(new Uint32Array(ids),1))
  geo.boundingBox=bounds
  geo.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
  const part=new T.Mesh(geo,mesh.material)
  part.castShadow=mesh.castShadow
  part.receiveShadow=mesh.receiveShadow
  part.matrix.copy(mesh.matrix)
  part.matrixAutoUpdate=false
  mesh.parent.add(part)
 }
 mesh.removeFromParent()
}

// Sprays have independent transforms and tints, in campus world coordinates.
export function splitSprays(model,mesh,width){
 const regions=new Map(),a=mesh.instanceMatrix.array
 for(let i=0;i<mesh.count;i++){
  const key=cell(a[i*16+12],a[i*16+14],width)
  if(!regions.has(key))regions.set(key,[])
  regions.get(key).push(i)
 }
 const matrix=new T.Matrix4(),color=new T.Color()
 let group=model.getObjectByName('FoliageSprays')
 if(!group){group=new T.Group();group.name='FoliageSprays';model.add(group)}
 for(const ids of regions.values()){
  const part=new T.InstancedMesh(mesh.geometry,mesh.material,ids.length)
  ids.forEach((i,j)=>{
   mesh.getMatrixAt(i,matrix);part.setMatrixAt(j,matrix)
   mesh.getColorAt(i,color);part.setColorAt(j,color)
  })
  part.receiveShadow=true
  part.layers.set(1)
  part.computeBoundingSphere?.()
  group.add(part)
 }
}
