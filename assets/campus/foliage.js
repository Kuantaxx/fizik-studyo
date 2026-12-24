// Fixed, crossed sprays follow the surface of the modeled crowns from every viewpoint.
import {splitSprays,splitSurface} from './regions.js'
const T=window.THREE
export async function addSprays(model){
 let seed=743
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 const crown=model.getObjectByName('Canopy')?.children?.[0]
 if(!crown)return
 const {position,normal,color}=crown.geometry.attributes
 const campus=!!model.getObjectByName('Flag')
 const mat=new T.MeshLambertMaterial({alphaTest:.32,side:T.DoubleSide})
 mat.customProgramCacheKey=()=>'campus-foliage-'+campus
 if(!campus){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d')
  ctx.translate(128,128)
  for(let j=0;j<17;j++){
   ctx.rotate(2.4)
   const length=55+random()*62
   ctx.strokeStyle='#484435';ctx.lineWidth=3
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(length,0);ctx.stroke()
   for(let i=0;i<43;i++){
    const x=length*(.14+random()*.83),y=(random()-.5)*37
    const tint=100+Math.floor(155*random())
    ctx.fillStyle='rgb('+tint+','+tint+','+Math.floor(.92*tint)+')'
    ctx.beginPath();ctx.ellipse(x,y,5+random()*9,2+random()*4,Math.sign(y)*random(),0,Math.PI*2);ctx.fill()
   }
  }
  mat.map=new T.CanvasTexture(canvas)
 }
 // Preserve solid silhouettes when individual sprays become sub-pixel.
 if(campus){
  crown.material.defines.CampusCrown=1
  const loader=new T.TextureLoader()
  const [leaves,mask]=await Promise.all(['diff','alpha'].map(k=>loader.loadAsync('./scans/jacaranda_treeleaves_'+k+'.jpg')))
  mat.map=leaves
  mat.alphaMap=mask
  mat.alphaTest=.35
  mat.emissive.setHex(0x091004)
  mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 leaf=texture2D(map,vMapUv).rgb;
    float density=texture2D(alphaMap,vAlphaMapUv).g;
    diffuseColor.rgb*=mix(vec3(.89,1.,.7),leaf*vec3(2.7,2.8,3.2),smoothstep(.25,.8,density));
   `)
  }
 }
 const step=campus?2:6
 const sprays=new T.InstancedMesh(new T.PlaneGeometry(),mat,Math.ceil(position.count/step))
 const dummy=new T.Object3D(),tint=new T.Color(),offset=new T.Vector3()
 let count=0
 for(let i=2;i<position.count;i+=step){
  if(!campus&&normal.getY(i)<-.24)continue
  dummy.position.fromBufferAttribute(position,i)
  if(campus)dummy.position.addScaledVector(offset.fromBufferAttribute(normal,i),.08)
  dummy.rotation.set(random()*3.14,random()*6.28,random()*3.14)
  dummy.scale.setScalar(campus ? (dummy.position.y<1.7?.54:1.11)*(.84+random()*.82) : .68+random()*.82)
  dummy.updateMatrix()
  sprays.setMatrixAt(count,dummy.matrix)
  tint.fromBufferAttribute(color,i).multiplyScalar((campus?1.49:1.12)+random()*.64)
  sprays.setColorAt(count++,tint)
 }
 sprays.count=count
 sprays.receiveShadow=true
 if(!campus){model.add(sprays);return}
 splitSprays(model,sprays,160)
 // Cluster outward-facing branches on the low-detail ridge meshes.
 const woodlandMesh=model.getObjectByName('Woodland')?.children?.[0]
 if(woodlandMesh){
  const ridge=woodlandMesh.geometry.attributes
  const ridgeStep=3
  const forest=new T.InstancedMesh(sprays.geometry,mat,Math.ceil(ridge.position.count/ridgeStep))
  count=0
  for(let i=0;i<ridge.position.count;i+=ridgeStep){
   if(ridge.normal.getY(i)<-.38)continue
   dummy.position.fromBufferAttribute(ridge.position,i)
   dummy.rotation.set(random()*3.14,random()*6.28,random()*3.14)
   dummy.scale.setScalar(4.1+random()*3.6)
   dummy.updateMatrix()
   forest.setMatrixAt(count,dummy.matrix)
   tint.fromBufferAttribute(ridge.color,i).multiplyScalar(1.11+random()*.63)
   forest.setColorAt(count++,tint)
  }
  forest.count=count
  forest.receiveShadow=true
  splitSprays(model,forest,260)
  splitSurface(woodlandMesh,260)
 }
 splitSurface(crown,160)
 const terrainMesh=model.getObjectByName('Terrain')?.children?.[0]
 if(terrainMesh)splitSurface(terrainMesh,440)
}
