// A 20 cm height grid. Project the built campus triangles and the extra
// instanced objects onto it once, in the same metre coordinates as the camera.
import {planets,scale} from './physics.js'
export function walkingGround(model){
 const w=3800,h=1950,cells=new Uint8Array(w*h).fill(7)
 const X=x=>Math.round((x+210)*5),Z=z=>Math.round((z+225)*5)
 function span(x0,x1,z,value){
  if(z<0||z>=h)return
  for(let j=z*w+Math.max(0,x0),end=z*w+Math.min(w-1,x1);j<=end;j++)if(cells[j]<value)cells[j]=value
 }
 function disc(x,z,r,value=255){
  for(let i=-Math.ceil(r*5);i<=Math.ceil(r*5);i++){
   const d=Math.round(Math.sqrt(Math.max(0,r*r*25-i*i)))
   span(X(x)-d,X(x)+d,Z(z)+i,value)
  }
 }
 function rect(x,z,dx,dz,value=255){
  for(let j=Z(z-dz/2);j<=Z(z+dz/2);j++)span(X(x-dx/2),X(x+dx/2),j,value)
 }
 function raster(obj){
  const {attributes,index}=obj.geometry,p=attributes.position
  const world=obj.matrixWorld.elements
  const v=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
   const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
   v[3*i]=X(world[0]*a+world[4]*b+world[8]*c+world[12])
   v[3*i+1]=world[1]*a+world[5]*b+world[9]*c+world[13]
   v[3*i+2]=Z(world[2]*a+world[6]*b+world[10]*c+world[14])
  }
  const ids=index?.array
  for(let i=0;i<(index?.count??p.count);i+=3){
   let a=3*(ids?ids[i]:i),b=3*(ids?ids[i+1]:i+1),c=3*(ids?ids[i+2]:i+2)
   const top=Math.max(v[a+1],v[b+1],v[c+1]),base=Math.min(v[a+1],v[b+1],v[c+1])
   if(base>1.92||top<.078)continue
   const level=top>.38?255:Math.round(100*top)
   if(v[a+2]>v[b+2])[a,b]=[b,a]
   if(v[b+2]>v[c+2])[b,c]=[c,b]
   if(v[a+2]>v[b+2])[a,b]=[b,a]
   const x0=v[a],x1=v[b],x2=v[c],z0=v[a+2],z1=v[b+2],z2=v[c+2]
   if(z0===z2){span(Math.min(x0,x1,x2),Math.max(x0,x1,x2),z0,level);continue}
   for(let z=z0;z<=z2;z++){
    const l=x0+(z-z0)*(x2-x0)/(z2-z0)
    const r=z===z1?x1:z<z1?x0+(z-z0)*(x1-x0)/(z1-z0):x1+(z-z1)*(x2-x1)/(z2-z1)
    span(Math.floor(Math.min(l,r)),Math.ceil(Math.max(l,r)),z,level)
   }
  }
 }
 model.updateMatrixWorld(true)
 for(const layer of ['Architecture','Brickwork','Steel','Bark','Windows','CurtainWall','Basin','Cascade','Copper','Enamel','ScientistsMuseumBuilding','ExhibitionPlazaProps']){
  model.getObjectByName(layer)?.traverse(o=>{
   if(!o.isMesh||!o.geometry?.attributes?.position)return
   if(layer==='ExhibitionPlazaProps'){
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
    const bb=o.geometry.boundingBox
    if(bb&&bb.max.y<0.25)return
   }
   raster(o)
  })
 }
 const {trees,people}=model.userData.layout
 trees.forEach(([x,y,,s])=>disc(x,-y,.21*s))
 people.forEach(([x,y],i)=>{
  const actor=model.userData.actors?.[i]
  if(!actor?.route)disc(x,-y,.28)
  if(actor?.seat)disc(x,-y+.46,.32)
 })
 disc(0,0,15.1);disc(368,37,13.3);disc(-61,84,8.6)
 // Park platforms can be entered on foot, with individual instruments blocked.
 rect(214,56.5,5,149,13)
 for(const z of [17,51,91])rect(214,z,22,3,14)
 for(const [x,z,r] of [[203,17,6.3],[225,17,5.4],[203,51,6.9],[225,51,8.6],[203,91,8.7],[225,91,4.8]]){
  disc(x,z,r,30);rect(x,z+r-.5,5.1,.24)
 }
 disc(203,17,3.7)
 for(let i=0;i<3;i++)disc(203+4.8*Math.sin(i*2*Math.PI/3+Math.PI),17+4.8*Math.cos(i*2*Math.PI/3+Math.PI),.43)
 rect(225,17,8.3,3);rect(203,51,4.45,1.62);rect(208.6,51,.35,1.83);rect(198.2,51,1.7,.71)
 for(const x of [219.56,230.44])rect(x,51,1.95,4.5)
 rect(203,91,15,1.92);rect(225,91,2.9,.98);rect(222.88,91,.88,.54)
 for(const z of [34,70,106])for(const x of [205,223]){
  rect(x,z,3.9,.9);rect(x,z-1.35,5.2,1.3);disc(x-2.7,z,.12)
 }
 disc(214,110,.62)
 planets.forEach(([,d],i)=>disc(214,110-d*scale,i<4?.26:.59))
 for(const x of [210,218])disc(x,114,.19)
 function ground(x,z){
  const a=X(x),b=Z(z)
  if(a<4||b<4||a>w-5||b>h-5)return -1
  for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)if(cells[(b+j)*w+a+k]===255)return -1
  return cells[b*w+a]*.01
 }
 return ground
}
