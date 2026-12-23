// Coordinates in the campus viewer (east, height, south).
// Keep the central planet walk, crossing paths and experiment sight lines open.
import {splitSurface} from './regions.js'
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
export function garden(root,sites,radii){
 const T=window.THREE
 let seed=712
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const verts=[],colors=[],indices=[]
 function add(x,y,z,c,v){
  verts.push(x,y,z);colors.push(c.r*v,c.g*v,c.b*v)
 }
 const greens=[0x486229,0x708644,0x829947,0x365535,0x819467,0x889846].map(n=>new T.Color(n))
 const petals=[0x9573be,0x744395,0xb899de,0xffe5ac,0xffb51c,0xf8f2e4].map(n=>new T.Color(n))
 // Tapered three-dimensional foliage, with a darker base under each clump.
 function tuft(x,y,z,height,kind,n){
  const c=greens[kind%6]
  for(let i=0;i<n;i++){
   const a=rand()*6.283,b=rand()*6.283,dx=Math.cos(a),dz=Math.sin(a)
   const h=height*(.42+rand()*.65),w=height*(.019+rand()*.051),bend=height*(.14+rand()*.8)
   const wx=w*Math.cos(b),wz=w*Math.sin(b),k=verts.length/3
   add(x-wx,y,z-wz,c,.23);add(x+wx,y,z+wz,c,.29)
   add(x+dx*bend*.34-wx,y+h*.7,z+dz*bend*.34-wz,c,.85)
   add(x+dx*bend*.34+wx,y+h*.7,z+dz*bend*.34+wz,c,1.08)
   add(x+dx*bend,y+h,z+dz*bend,c,1.47)
   indices.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4)
  }
 }
 function flower(x,y,z,h,c){
  const k=verts.length/3
  add(x-.008,y,z,greens[0],.7);add(x+.008,y,z,greens[0],.7);add(x,y+h,z,greens[1],1)
  indices.push(k,k+1,k+2)
  const a=rand()*6.28
  for(let j=0;j<5;j++){
   const b=a+j*1.257,u=.046*Math.cos(b),v=.046*Math.sin(b),l=verts.length/3
   add(x,y+h,z,c,.61);add(x+u-v*.56,y+h+.028,z+v+u*.56,c,1.26)
   add(x+u+v*.56,y+h+.049,z+v-u*.56,c,1.15)
   indices.push(l,l+1,l+2)
  }
 }
 function planting(x,y,z,h,j){
  tuft(x,y,z,h,j,16)
  for(let i=0;i<4;i++)flower(x+rand()*.21-.1,y,z+rand()*.21-.1,h*(.87+.39*rand()),petals[j%6])
 }
 function border(x,z,r,a,b){
  const g=new T.Group();g.position.set(x,0,z);root.add(g)
  for(const [rad,depth,y,col]of [[r,.07,.119,0x76726a],[r+1.26,.088,.15,0xb4ad99]]){
   const rim=new T.Mesh(new T.TorusGeometry(rad,depth,6,48,b-a),new T.MeshStandardMaterial({color:col,roughness:.8}))
   rim.rotation.order='YXZ';rim.rotation.set(Math.PI/2,-a,0)
   rim.position.y=y;rim.receiveShadow=rim.castShadow=true;g.add(rim)
  }
  const soil=new T.Mesh(new T.RingGeometry(r,r+1.27,64,1,a,b-a),new T.MeshStandardMaterial({color:0x48301f,side:T.DoubleSide}))
  soil.rotation.x=Math.PI/2;soil.position.y=.108;soil.receiveShadow=true;g.add(soil)
  for(let i=0;i<(b-a)*r*19;i++){
   const t=a+rand()*(b-a),d=r+.16+rand()*.95
   planting(x+d*Math.cos(t),.11,z+d*Math.sin(t),.24+rand()*.36,Math.floor(6*t+6))
  }
 }
 sites.slice(0,6).forEach(([x,z],i)=>{
  const r=radii[i]+.11
  border(x,z,r,.36,1.03)
  border(x,z,r,2.11,2.78)
  border(x,z,r,3.47,5.94)
 })
 for(const z of [34,70,106])for(const x of [205,223]){
  for(let j=0;j<84;j++)planting(x-2.26+4.52*rand(),.44,z-1.35+.93*(rand()-.5),.29+rand()*.42,Math.floor(j/14))
 }
 groves.forEach(([x,z],i)=>{
  for(let j=0;j<125;j++){
   const a=rand()*6.28,r=.25+rand()*1.1
   tuft(x+r*Math.cos(a),.073,z+r*Math.sin(a),.13+rand()*.35,i,10)
  }
 })
 for(let i=0;i<11000;i++){
  const x=193+rand()*42,z=rand()*117
  if(Math.abs(x-214)<2.65||[17,51,91,110,101].some(v=>Math.abs(v-z)<1.8))continue
  if(sites.slice(0,6).some(([a,b],j)=>Math.hypot(x-a,z-b)<radii[j]+.4))continue
  if(x<199&&z>99||z<8&&x>231)continue
  tuft(x,.065,z,.045+rand()*.092,i,4)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 const plants=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x090b03}))
 plants.castShadow=false;plants.receiveShadow=true;root.add(plants)
 splitSurface(plants,32)
}
