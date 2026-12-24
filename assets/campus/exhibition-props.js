// Architectural outdoor installations that visually align each exhibition
// building and its front plaza with the physics exhibition housed inside.
import {mergeStaticSubtree} from '../../src/core/city_webgl/perf_optimizer.js'
export function addExhibitionProps(T, model, campusEnv){
 const group=new T.Group()
 group.name='ExhibitionPlazaProps'

 const stoneMat=new T.MeshStandardMaterial({color:0xd8d3c6,roughness:0.86,metalness:0.04})
 const basaltMat=new T.MeshStandardMaterial({color:0x2b323a,roughness:0.72,metalness:0.12})
 const steelMat=new T.MeshStandardMaterial({color:0xb8c4ce,roughness:0.28,metalness:0.82})
 const darkSteelMat=new T.MeshStandardMaterial({color:0x394450,roughness:0.38,metalness:0.72})
 const copperMat=new T.MeshStandardMaterial({color:0xc87a4b,roughness:0.32,metalness:0.84})
 const brassMat=new T.MeshStandardMaterial({color:0xd4ad5a,roughness:0.28,metalness:0.86})
 const whiteEnamelMat=new T.MeshStandardMaterial({color:0xf3f5f7,roughness:0.24,metalness:0.12})
 const lhcBlueMat=new T.MeshStandardMaterial({color:0x1b5c9e,roughness:0.34,metalness:0.55})
 const glassMat=new T.MeshStandardMaterial({color:0xdff4ff,roughness:0.08,metalness:0.15,transparent:true,opacity:0.46})
 const cyanGlow=new T.MeshStandardMaterial({color:0x38bdf8,emissive:0x0ea5e9,emissiveIntensity:1.1,roughness:0.2})
 const plasmaGlow=new T.MeshStandardMaterial({color:0xd8b4fe,emissive:0xa855f7,emissiveIntensity:1.35,roughness:0.18})
 const tealGlow=new T.MeshStandardMaterial({color:0x2dd4bf,emissive:0x14b8a6,emissiveIntensity:0.95,roughness:0.22})
 const laserRedGlow=new T.MeshStandardMaterial({color:0xf87171,emissive:0xef4444,emissiveIntensity:1.25,roughness:0.2})

 if(campusEnv)campusEnv.exhibitionMaterials=[steelMat,darkSteelMat,copperMat,brassMat,whiteEnamelMat,lhcBlueMat,glassMat]
 const animated=[]
 const dynamicObjects=new Set()

 function addMesh(parent,geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0,shadow=true){
  const m=new T.Mesh(geo,mat)
  m.position.set(x,y,z)
  if(rx||ry||rz)m.rotation.set(rx,ry,rz)
  m.castShadow=shadow;m.receiveShadow=true
  parent.add(m)
  return m
 }
 function roundPlinth(parent,r,h=0.55){
  addMesh(parent,new T.CylinderGeometry(r,r+0.22,h*0.55,36),stoneMat,0,h*0.275,0)
  addMesh(parent,new T.CylinderGeometry(r-0.25,r-0.18,h*0.45,36),basaltMat,0,h*0.775,0)
  addMesh(parent,new T.TorusGeometry(r-0.22,0.045,10,48),steelMat,0,h,0,Math.PI/2,0,0,false)
 }
 function rectPlinth(parent,w,d,h=0.52){
  addMesh(parent,new T.BoxGeometry(w+0.36,h*0.52,d+0.36),stoneMat,0,h*0.26,0)
  addMesh(parent,new T.BoxGeometry(w,h*0.48,d),basaltMat,0,h*0.76,0)
 }

 // 1. VADI-6: Fotonik ve Fiber Optik — Optical Dispersion Prism & Spectral Beams (replaces jet)
 {
  const g=new T.Group()
  g.position.set(464.1,0,-79.5)
  roundPlinth(g,4.4,0.6)
  // Brushed-steel prism cradle
  addMesh(g,new T.CylinderGeometry(1.55,1.75,0.4,6),darkSteelMat,0,0.8,0)
  // Large equilateral glass prism (3-sided cylinder)
  const prism=addMesh(g,new T.CylinderGeometry(1.5,1.5,3.9,3),glassMat,0,2.95,0,0,Math.PI/6,0)
  // Steel frame edges on the prism corners
  for(let i=0;i<3;i++){
   const a=Math.PI/6+i*Math.PI*2/3
   addMesh(g,new T.CylinderGeometry(0.055,0.055,4.0,12),steelMat,Math.sin(a)*1.48,2.95,Math.cos(a)*1.48)
  }
  addMesh(g,new T.CylinderGeometry(1.54,1.54,0.09,3),steelMat,0,4.92,0,0,Math.PI/6,0)
  // Incoming white collimated laser source pillar (left)
  addMesh(g,new T.CylinderGeometry(0.18,0.24,2.85,16),darkSteelMat,-3.55,1.95,0)
  addMesh(g,new T.CylinderGeometry(0.14,0.14,0.45,16),steelMat,-3.32,3.1,0,0,0,Math.PI/2)
  const whiteBeamMat=new T.MeshStandardMaterial({color:0xffffff,emissive:0xe0f2fe,emissiveIntensity:1.3,roughness:0.15})
  addMesh(g,new T.CylinderGeometry(0.045,0.045,2.4,10),whiteBeamMat,-2.1,3.1,0,0,0,Math.PI/2,false)
  // 5 dispersed spectral optical beams fanning out to the right
  const specCols=[0xef4444,0xf59e0b,0x22c55e,0x38bdf8,0x8b5cf6]
  specCols.forEach((hex,i)=>{
   const mat=new T.MeshStandardMaterial({color:hex,emissive:hex,emissiveIntensity:1.15,roughness:0.2})
   const spread=(i-2)*0.16
   const beam=addMesh(g,new T.CylinderGeometry(0.036,0.036,3.2,8),mat,2.15,3.1+spread*1.4,spread*2.2,0,-spread*0.65,Math.PI/2-spread*0.28,false)
   const rx=3.65,rz=spread*4.1
   addMesh(g,new T.CylinderGeometry(0.08,0.11,2.6+spread*1.2,12),darkSteelMat,rx,1.7+spread*0.6,rz)
   addMesh(g,new T.SphereGeometry(0.13,12,12),mat,rx,3.05+spread*1.2,rz,0,0,0,false)
   void beam
  })
  // Subtle cyan optical-accent bar along Vadi-6 entrance canopy
  addMesh(g,new T.BoxGeometry(21.0,0.12,0.14),cyanGlow,0,8.25,-9.55,0,0,0,false)
  group.add(g)
 }

 // 2. VADI-8: Füzyon ve Plazma Fiziği — Tokamak Magnetic-Confinement Torus (front + north plaza)
 function buildTokamak(x,z,scale=1){
  const g=new T.Group()
  g.position.set(x,0,z)
  g.scale.setScalar(scale)
  roundPlinth(g,4.3,0.62)
  // Central solenoid column
  addMesh(g,new T.CylinderGeometry(0.72,0.88,3.6,24),darkSteelMat,0,2.4,0)
  addMesh(g,new T.CylinderGeometry(0.95,0.95,0.18,24),steelMat,0,4.25,0)
  // Glowing toroidal plasma ring
  const plasma=addMesh(g,new T.TorusGeometry(2.15,0.44,18,48),plasmaGlow,0,2.55,0,Math.PI/2,0,0,false)
  // 12 copper toroidal field D-coils arranged radially
  const coilGeo=new T.TorusGeometry(0.92,0.11,10,24)
  for(let i=0;i<12;i++){
   const a=i*Math.PI*2/12
   const coil=new T.Mesh(coilGeo,i%2?copperMat:steelMat)
   coil.position.set(Math.cos(a)*2.15,2.55,Math.sin(a)*2.15)
   coil.rotation.y=-a
   coil.scale.set(0.88,1.25,1)
   coil.castShadow=true;coil.receiveShadow=true
   g.add(coil)
  }
  // Upper & lower poloidal field rings
  addMesh(g,new T.TorusGeometry(2.92,0.08,10,48),steelMat,0,3.55,0,Math.PI/2,0,0)
  addMesh(g,new T.TorusGeometry(2.92,0.08,10,48),steelMat,0,1.55,0,Math.PI/2,0,0)
  animated.push(t=>{plasma.material.emissiveIntensity=1.15+Math.sin(t*2.4)*0.3})
  group.add(g)
 }
 buildTokamak(470.0,65.8,1.0)
 // North plaza fusion cryostat monument replacing the old wind turbine skyline
 buildTokamak(470.0,17.0,1.25)
 // Deduplicate shared plasmaGlow animation so it only updates once per frame
 animated.pop()

 // 3. VADI-5: İleri Malzeme ve Nanoteknoloji — Graphene Hexagonal Lattice & Levitating Maglev Disc
 {
  const g=new T.Group()
  g.position.set(274.0,0,66.8)
  rectPlinth(g,7.4,3.4,0.56)
  // Hexagonal graphene carbon lattice arch (left/center)
  const hexPts=[
   [-2.2,1.2],[-1.3,1.2],[-0.85,1.98],[-1.3,2.76],[-2.2,2.76],[-2.65,1.98],
   [-0.85,1.98],[0.05,1.98],[0.5,2.76],[0.05,3.54],[-0.85,3.54],[-1.3,2.76],
   [-2.2,2.76],[-1.3,2.76],[-0.85,3.54],[-1.3,4.32],[-2.2,4.32],[-2.65,3.54]
  ]
  const nodeGeo=new T.SphereGeometry(0.14,14,14)
  const seenNodes=new Set(),seenEdges=new Set()
  for(let h=0;h<3;h++){
   const ring=hexPts.slice(h*6,h*6+6)
   for(let i=0;i<6;i++){
    const p1=ring[i],p2=ring[(i+1)%6]
    const k1=p1[0].toFixed(2)+','+p1[1].toFixed(2)
    const k2=p2[0].toFixed(2)+','+p2[1].toFixed(2)
    if(!seenNodes.has(k1)){
     seenNodes.add(k1)
     addMesh(g,nodeGeo,darkSteelMat,p1[0],p1[1],0)
    }
    const edgeKey=k1<k2?k1+'|'+k2:k2+'|'+k1
    if(seenEdges.has(edgeKey))continue
    seenEdges.add(edgeKey)
    const dx=p2[0]-p1[0],dy=p2[1]-p1[1],len=Math.hypot(dx,dy)
    addMesh(g,new T.CylinderGeometry(0.045,0.045,len,10),steelMat,(p1[0]+p2[0])/2,(p1[1]+p2[1])/2,0,0,0,Math.atan2(dy,dx)-Math.PI/2)
   }
  }
  // Support legs
  addMesh(g,new T.CylinderGeometry(0.07,0.09,0.75,12),darkSteelMat,-2.2,0.88,0)
  addMesh(g,new T.CylinderGeometry(0.07,0.09,0.75,12),darkSteelMat,-1.3,0.88,0)
  // Levitating Meissner superconducting disc on cryogenic pedestal (right)
  addMesh(g,new T.CylinderGeometry(1.1,1.25,0.65,28),darkSteelMat,2.1,0.88,0)
  addMesh(g,new T.TorusGeometry(0.92,0.07,10,36),cyanGlow,2.1,1.24,0,Math.PI/2,0,0,false)
  const magDisc=new T.Group()
  magDisc.position.set(2.1,2.05,0)
  addMesh(magDisc,new T.CylinderGeometry(0.82,0.82,0.22,32),steelMat,0,0,0)
  addMesh(magDisc,new T.TorusGeometry(0.84,0.05,10,32),copperMat,0,0,0,Math.PI/2,0,0)
  dynamicObjects.add(magDisc)
  g.add(magDisc)
  animated.push(t=>{magDisc.position.y=2.05+Math.sin(t*2.1)*0.16;magDisc.rotation.y=t*0.65})
  group.add(g)
 }

 // 4. VADI-7: Deprem Mühendisliği — Seismic Base-Isolator Frame & Tuned-Mass Pendulum
 {
  const g=new T.Group()
  g.position.set(274.0,0,-81.2)
  rectPlinth(g,5.8,3.6,0.52)
  // 4 layered rubber-and-steel base isolators
  for(const sx of [-1.6,1.6])for(const sz of [-0.95,0.95]){
   addMesh(g,new T.CylinderGeometry(0.32,0.34,0.48,18),basaltMat,sx,0.76,sz)
   addMesh(g,new T.CylinderGeometry(0.35,0.35,0.06,18),steelMat,sx,0.68,sz)
   addMesh(g,new T.CylinderGeometry(0.35,0.35,0.06,18),steelMat,sx,0.84,sz)
  }
  // Structural steel building frame on top of isolators
  const frame=new T.Group()
  frame.position.set(0,1.02,0)
  addMesh(frame,new T.BoxGeometry(3.8,0.14,2.4),steelMat,0,0,0)
  addMesh(frame,new T.BoxGeometry(3.8,0.14,2.4),steelMat,0,1.7,0)
  addMesh(frame,new T.BoxGeometry(3.8,0.16,2.4),steelMat,0,3.4,0)
  for(const sx of [-1.75,1.75])for(const sz of [-1.05,1.05]){
   addMesh(frame,new T.CylinderGeometry(0.08,0.08,3.45,10),darkSteelMat,sx,1.72,sz)
  }
  // Tuned Mass Damper (TMD) bronze sphere suspended from top deck
  const pend=new T.Group()
  pend.position.set(0,3.35,0)
  addMesh(pend,new T.CylinderGeometry(0.035,0.035,1.65,8),steelMat,0,-0.82,0)
  addMesh(pend,new T.SphereGeometry(0.56,22,18),brassMat,0,-1.72,0)
  dynamicObjects.add(pend)
  frame.add(pend)
  g.add(frame)
  animated.push(t=>{pend.rotation.z=Math.sin(t*1.65)*0.16})
  group.add(g)
 }

 // 5. KAMPUS-7: Tıbbi Fizik (relocated behind Bilim İnsanları Müzesi) — Architectural Superconducting MRI Gantry Ring Monument
 {
  const g=new T.Group()
  g.position.set(-134.0,0,-71.2)
  roundPlinth(g,3.2,0.5)
  // Gleaming white superconducting MRI magnet gantry
  addMesh(g,new T.BoxGeometry(3.2,0.55,1.45),whiteEnamelMat,0,0.78,0)
  const gantry=addMesh(g,new T.TorusGeometry(1.55,0.44,22,48),whiteEnamelMat,0,2.35,0)
  gantry.scale.set(1,1,1.35)
  // Inner teal diagnostic bore ring
  addMesh(g,new T.TorusGeometry(1.14,0.055,12,48),tealGlow,0,2.35,0.42,0,0,0,false)
  addMesh(g,new T.TorusGeometry(1.14,0.055,12,48),tealGlow,0,2.35,-0.42,0,0,0,false)
  // Patient-table diagnostic beam passing through bore
  addMesh(g,new T.BoxGeometry(0.86,0.12,3.4),steelMat,0,1.88,0.55)
  addMesh(g,new T.BoxGeometry(0.76,0.08,3.3),basaltMat,0,1.98,0.55)
  group.add(g)
 }

 // 6. KAMPUS-8: Ölçüm ve Metroloji — Kibble Balance Arch & Optical Interferometer Arms
 {
  const g=new T.Group()
  g.position.set(-61.0,0,-79.5)
  roundPlinth(g,3.3,0.5)
  // Precision brass-and-steel Kibble electromagnetic balance pillar
  addMesh(g,new T.CylinderGeometry(0.24,0.32,3.1,20),darkSteelMat,0,2.05,0)
  addMesh(g,new T.BoxGeometry(2.9,0.16,0.22),brassMat,0,3.55,0)
  // Balance pans & copper electromagnetic coil
  for(const sx of [-1.25,1.25]){
   addMesh(g,new T.CylinderGeometry(0.03,0.03,1.25,8),steelMat,sx,2.92,0)
   addMesh(g,new T.CylinderGeometry(0.46,0.42,0.14,24),brassMat,sx,2.28,0)
  }
  addMesh(g,new T.TorusGeometry(0.54,0.11,12,28),copperMat,1.25,1.95,0,Math.PI/2,0,0)
  // Orthogonal Michelson laser interferometer arms on the plinth surface
  addMesh(g,new T.BoxGeometry(2.6,0.12,0.14),steelMat,1.3,0.62,1.2)
  addMesh(g,new T.BoxGeometry(0.14,0.12,2.4),steelMat,0,0.62,0)
  addMesh(g,new T.CylinderGeometry(0.022,0.022,2.5,8),laserRedGlow,1.25,0.78,1.2,0,0,Math.PI/2,false)
  group.add(g)
 }

 // 7. KAMPUS-16: Parçacık Fiziği ve Kuantum — LHC Dipole Cross-Section & Gold Quantum Cryostat
 {
  const g=new T.Group()
  g.position.set(61.0,0,-71.5)
  rectPlinth(g,6.2,3.0,0.52)
  // Left: CERN LHC blue superconducting dipole magnet ring cutaway
  addMesh(g,new T.TorusGeometry(1.38,0.34,18,40),lhcBlueMat,-1.45,2.22,0)
  addMesh(g,new T.TorusGeometry(1.06,0.08,12,36),copperMat,-1.45,2.22,0)
  for(const dx of [-0.36,0.36]){
   addMesh(g,new T.CylinderGeometry(0.14,0.14,0.85,16),steelMat,-1.45+dx,2.22,0,Math.PI/2,0,0)
   addMesh(g,new T.CylinderGeometry(0.08,0.08,0.92,14),cyanGlow,-1.45+dx,2.22,0,Math.PI/2,0,0,false)
  }
  addMesh(g,new T.BoxGeometry(1.8,0.42,0.9),darkSteelMat,-1.45,0.74,0)
  // Right: Gold quantum dilution cryostat chandelier inside glass vitrine
  addMesh(g,new T.CylinderGeometry(0.95,0.95,3.25,24),glassMat,1.65,2.16,0)
  addMesh(g,new T.CylinderGeometry(1.0,1.0,0.12,24),darkSteelMat,1.65,3.8,0)
  const tiers=[0.66,0.52,0.38,0.22]
  tiers.forEach((rad,i)=>{
   const ty=3.32-i*0.62
   addMesh(g,new T.CylinderGeometry(rad,rad,0.08,24),brassMat,1.65,ty,0)
   if(i>0){
    for(let k=0;k<4;k++){
     const a=k*Math.PI/2+0.4
     addMesh(g,new T.CylinderGeometry(0.025,0.025,0.62,8),copperMat,1.65+Math.cos(a)*rad*0.78,ty+0.31,Math.sin(a)*rad*0.78)
    }
   }
  })
  group.add(g)
 }

 // 8. KAMPUS-10: Bilim Tarihi Müzesi — Architectural Brushed-Brass Armillary Sphere (Gök Küresi)
 {
  const g=new T.Group()
  g.position.set(-134.0,0,46.5)
  roundPlinth(g,3.25,0.56)
  // Fluted stone & dark-steel pedestal column
  addMesh(g,new T.CylinderGeometry(0.42,0.58,1.35,20),stoneMat,0,1.24,0)
  addMesh(g,new T.CylinderGeometry(0.56,0.46,0.22,20),basaltMat,0,1.98,0)
  // Outer fixed meridian cradle arc
  addMesh(g,new T.TorusGeometry(1.72,0.085,14,48,Math.PI*1.18),darkSteelMat,0,3.55,0,0,0,Math.PI*0.91)
  // Rotating nested brushed-brass celestial rings & central ecliptic axis
  const sphere=new T.Group()
  sphere.position.set(0,3.55,0)
  addMesh(sphere,new T.TorusGeometry(1.48,0.06,12,48),brassMat,0,0,0,Math.PI/2,0,0)
  addMesh(sphere,new T.TorusGeometry(1.48,0.055,12,48),brassMat,0,0,0,0,0,0)
  addMesh(sphere,new T.TorusGeometry(1.48,0.055,12,48),brassMat,0,0,0,0,Math.PI/2,0)
  // Tilted ecliptic zodiac band
  addMesh(sphere,new T.TorusGeometry(1.36,0.085,10,48),copperMat,0,0,0,Math.PI/2+0.41,0,0)
  // Polar axis & central brass orb
  addMesh(sphere,new T.CylinderGeometry(0.032,0.032,3.55,10),steelMat,0,0,0,0,0,0.41)
  addMesh(sphere,new T.SphereGeometry(0.28,20,16),brassMat,0,0,0)
  dynamicObjects.add(sphere)
  g.add(sphere)
  animated.push(t=>{sphere.rotation.y=t*0.24})
  group.add(g)
 }

 // 9. KAMPUS-6: Bilim İnsanları Müzesi — Bespoke Neoclassical Domed Rotunda & Colonnaded Portrait Hall
 {
  const hall=new T.Group()
  hall.name='ScientistsMuseumBuilding'
  hall.position.set(-134.0,0,-35.0)

  const creamMat=new T.MeshStandardMaterial({color:0xefe8d8,roughness:0.78,metalness:0.04})
  const travMat=new T.MeshStandardMaterial({color:0xd8ccb4,roughness:0.84,metalness:0.05})
  const domeMat=new T.MeshStandardMaterial({color:0x2d6a6a,roughness:0.38,metalness:0.46})
  const bronzeMat=new T.MeshStandardMaterial({color:0x6b5336,roughness:0.42,metalness:0.72})
  const warmGlass=new T.MeshStandardMaterial({color:0x324656,emissive:0x6b4f26,emissiveIntensity:0.22,roughness:0.14,metalness:0.42})

  // Raised two-tier travertine podium
  addMesh(hall,new T.BoxGeometry(40.0,0.65,35.0),basaltMat,0,0.325,0)
  addMesh(hall,new T.BoxGeometry(38.6,0.72,33.6),travMat,0,1.01,0)
  // Front ceremonial grand steps
  for(let s=0;s<4;s++){
   addMesh(hall,new T.BoxGeometry(16.0-s*0.6,0.22,4.4-s*0.85),creamMat,0,0.11+s*0.22,18.2-s*0.35)
  }

  // Symmetrical east/west portrait-gallery wings
  for(const sx of [-12.2,12.2]){
   addMesh(hall,new T.BoxGeometry(13.0,9.4,20.0),creamMat,sx,6.05,-1.2)
   addMesh(hall,new T.BoxGeometry(13.6,0.75,20.6),travMat,sx,10.9,-1.2)
   addMesh(hall,new T.BoxGeometry(13.9,0.28,20.9),copperMat,sx,11.38,-1.2)
   // Recessed sunlit gallery windows with bronze mullions
   for(const fz of [8.86,-11.26]){
    for(const ox of [-3.6,0,3.6]){
     addMesh(hall,new T.BoxGeometry(2.35,5.8,0.18),warmGlass,sx+ox,6.0,fz,0,0,0,false)
     addMesh(hall,new T.BoxGeometry(2.55,0.22,0.28),bronzeMat,sx+ox,8.98,fz,0,0,0,false)
    }
   }
   // Outer side columns
   for(const sz of [-8.2,-3.6,1.0,5.6]){
    addMesh(hall,new T.CylinderGeometry(0.42,0.48,8.6,14),creamMat,sx+(sx>0?6.65:-6.65),5.7,sz)
   }
  }

  // Central cylindrical rotunda core & tall clerestory glass drum
  addMesh(hall,new T.CylinderGeometry(11.4,11.7,10.6,36),creamMat,0,6.65,-1.0)
  addMesh(hall,new T.CylinderGeometry(12.2,12.2,0.85,36),travMat,0,12.15,-1.0)
  addMesh(hall,new T.CylinderGeometry(9.6,9.8,4.0,32),warmGlass,0,14.5,-1.0,0,0,0,false)
  addMesh(hall,new T.CylinderGeometry(10.4,10.4,0.7,32),travMat,0,16.7,-1.0)

  // 16 classical fluted limestone columns encircling the rotunda
  for(let i=0;i<16;i++){
   const a=i*Math.PI*2/16
   const cx=Math.cos(a)*11.95,cz=-1.0+Math.sin(a)*11.95
   addMesh(hall,new T.CylinderGeometry(0.36,0.44,9.8,14),creamMat,cx,6.4,cz)
   addMesh(hall,new T.BoxGeometry(1.05,0.34,1.05),travMat,cx,11.42,cz)
  }

  // Patinated turquoise-bronze hemispherical dome + 12 brass ribs + lantern oculus
  const dome=addMesh(hall,new T.SphereGeometry(9.5,32,20,0,Math.PI*2,0,Math.PI/2),domeMat,0,17.0,-1.0)
  dome.scale.set(1,0.76,1)
  for(let i=0;i<12;i++){
   const a=i*Math.PI*2/12
   const rib=addMesh(hall,new T.TorusGeometry(9.56,0.11,8,28,Math.PI/2),brassMat,0,17.0,-1.0,0,a,0,false)
   rib.scale.set(1,0.76,1)
  }
  // Golden lantern cupola & finial spire
  addMesh(hall,new T.CylinderGeometry(1.85,2.05,1.8,18),creamMat,0,24.45,-1.0)
  addMesh(hall,new T.CylinderGeometry(1.55,1.55,1.15,16),warmGlass,0,24.45,-1.0,0,0,0,false)
  addMesh(hall,new T.SphereGeometry(1.9,18,12,0,Math.PI*2,0,Math.PI/2),brassMat,0,25.35,-1.0)
  addMesh(hall,new T.CylinderGeometry(0.06,0.14,2.8,10),brassMat,0,27.85,-1.0)

  // Monumental south entrance portico & classical triangular pediment
  addMesh(hall,new T.BoxGeometry(16.8,1.1,7.2),travMat,0,11.15,13.6)
  for(let i=0;i<6;i++){
   const px=-6.75+i*2.7
   addMesh(hall,new T.CylinderGeometry(0.46,0.56,9.25,16),creamMat,px,6.0,15.8)
   addMesh(hall,new T.BoxGeometry(1.25,0.38,1.25),travMat,px,10.52,15.8)
  }
  // Tall arched bronze main entrance doors
  addMesh(hall,new T.BoxGeometry(5.6,6.8,0.45),bronzeMat,0,4.75,10.6)
  addMesh(hall,new T.BoxGeometry(4.6,6.0,0.52),warmGlass,0,4.55,10.62,0,0,0,false)
  // Triangular pediment (extruded prism along Z)
  const pedShape=new T.Shape()
  pedShape.moveTo(-8.8,0);pedShape.lineTo(8.8,0);pedShape.lineTo(0,3.2);pedShape.closePath()
  const pedGeo=new T.ExtrudeGeometry(pedShape,{depth:1.6,bevelEnabled:false})
  addMesh(hall,pedGeo,creamMat,0,11.68,15.4)
  addMesh(hall,new T.BoxGeometry(17.8,0.28,0.45),brassMat,0,11.68,17.08,0,0,0,false)

  // Integrated architectural frieze sign across the entablature
  const cv=document.createElement('canvas')
  cv.width=1024;cv.height=128
  const ctx=cv.getContext('2d')
  ctx.clearRect(0,0,cv.width,cv.height)
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='700 62px "Outfit","Helvetica Neue",Arial,sans-serif'
  ctx.fillStyle='rgba(20,16,12,0.55)'
  ctx.fillText('BİLİM İNSANLARI MÜZESİ',cv.width/2+2,cv.height/2+3)
  ctx.fillStyle='#2b2116'
  ctx.fillText('BİLİM İNSANLARI MÜZESİ',cv.width/2,cv.height/2)
  const signTex=new T.CanvasTexture(cv)
  signTex.colorSpace=T.SRGBColorSpace
  signTex.anisotropy=8
  const signMat=new T.MeshStandardMaterial({map:signTex,alphaTest:0.08,roughness:0.42,metalness:0.1,polygonOffset:true,polygonOffsetFactor:-1})
  const signMesh=new T.Mesh(new T.PlaneGeometry(14.8,0.92),signMat)
  signMesh.position.set(0,11.08,17.28)
  hall.add(signMesh)
  group.add(hall)

  // Forecourt Foucault Pendulum Pavilion Monument in front of the portico
  const g=new T.Group()
  g.position.set(-134.0,0,-5.2)
  roundPlinth(g,3.35,0.56)
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2+Math.PI/4
   addMesh(g,new T.CylinderGeometry(0.14,0.18,4.15,14),stoneMat,Math.cos(a)*2.25,2.62,Math.sin(a)*2.25)
  }
  addMesh(g,new T.TorusGeometry(2.25,0.16,14,48),brassMat,0,4.72,0,Math.PI/2,0,0)
  addMesh(g,new T.TorusGeometry(2.25,0.08,10,48),steelMat,0,4.88,0,Math.PI/2,0,0)
  addMesh(g,new T.RingGeometry(1.05,1.85,48),brassMat,0,0.58,0,-Math.PI/2,0,0,false)
  const pend=new T.Group()
  pend.position.set(0,4.72,0)
  addMesh(pend,new T.CylinderGeometry(0.025,0.025,3.25,8),steelMat,0,-1.62,0)
  addMesh(pend,new T.SphereGeometry(0.42,22,18),brassMat,0,-3.28,0)
  dynamicObjects.add(pend)
  g.add(pend)
  animated.push(t=>{pend.rotation.z=Math.sin(t*1.15)*0.22;pend.rotation.x=Math.cos(t*0.35)*0.08})
  group.add(g)
 }

 // 10. KAMPUS-11: Uzay Ajansı (TUA) — Scaled Satellite & Orbital Ring Plaza Monument
 {
  const g=new T.Group()
  g.position.set(-61.0,0,-140.5)
  roundPlinth(g,3.1,0.52)
  addMesh(g,new T.TorusGeometry(2.35,0.06,10,48),steelMat,0,2.85,0,Math.PI/2.6,0.25,0)
  const sat=new T.Group()
  sat.position.set(0,2.95,0)
  addMesh(sat,new T.BoxGeometry(0.95,0.95,1.25),brassMat,0,0,0)
  addMesh(sat,new T.CylinderGeometry(0.55,0.12,0.28,20),whiteEnamelMat,0,0.62,0)
  const solarMat=new T.MeshStandardMaterial({color:0x173b6c,emissive:0x0f2b52,emissiveIntensity:0.25,roughness:0.22,metalness:0.75})
  addMesh(sat,new T.BoxGeometry(3.8,0.08,0.95),solarMat,0,0,0)
  addMesh(sat,new T.BoxGeometry(0.18,0.12,0.18),steelMat,0,0.88,0)
  dynamicObjects.add(sat)
  g.add(sat)
  addMesh(g,new T.CylinderGeometry(0.08,0.14,2.1,12),darkSteelMat,0,1.55,0)
  animated.push(t=>{sat.rotation.y=t*0.28})
  group.add(g)
 }

 // 10b. KAMPUS-9: Deneyap Atölyesi — Kinetic Gear & Prototype Coil Plaza Monument
 {
  const g=new T.Group()
  g.position.set(61.0,0,-140.5)
  roundPlinth(g,3.1,0.52)
  addMesh(g,new T.CylinderGeometry(0.16,0.22,1.6,14),darkSteelMat,0,1.3,0)
  const rotor=new T.Group()
  rotor.position.set(0,2.55,0)
  addMesh(rotor,new T.TorusGeometry(1.45,0.14,12,32),brassMat,0,0,0)
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6
   addMesh(rotor,new T.BoxGeometry(0.28,0.24,0.22),brassMat,Math.cos(a)*1.65,Math.sin(a)*1.65,0,0,0,a)
  }
  const innerCoil=new T.Mesh(new T.TorusGeometry(0.85,0.06,10,36),steelMat)
  innerCoil.rotation.x=Math.PI/3
  const coreGlow=new T.MeshStandardMaterial({color:0xfef3c7,emissive:0xf59e0b,emissiveIntensity:0.65,roughness:0.25,metalness:0.4})
  addMesh(rotor,new T.OctahedronGeometry(0.42,0),coreGlow,0,0,0)
  rotor.add(innerCoil)
  dynamicObjects.add(rotor)
  g.add(rotor)
  animated.push(t=>{rotor.rotation.z=t*0.32;innerCoil.rotation.y=-t*0.85})
  group.add(g)
 }

 // 11. KAMPUS-15: Gözlemevi — Equatorial Stone & Brushed-Brass Sundial Monument
 {
  const g=new T.Group()
  g.position.set(0,0,-77.5)
  roundPlinth(g,2.8,0.5)
  addMesh(g,new T.CylinderGeometry(0.45,0.62,1.15,20),stoneMat,0,1.08,0)
  addMesh(g,new T.CylinderGeometry(1.15,1.15,0.14,28),basaltMat,0,1.72,0)
  addMesh(g,new T.TorusGeometry(1.22,0.075,12,42),brassMat,0,2.45,0,0.72,0,0)
  addMesh(g,new T.CylinderGeometry(0.032,0.048,2.55,10),brassMat,0,2.48,0,0.72,0,0)
  group.add(g)
 }

 // 12. West Museum Corridor Landscaping, Night Bollards & Campus Wayfinding Totems
 {
  const foliageMat=new T.MeshStandardMaterial({color:0x3f643e,roughness:0.9,metalness:0.0})
  const barkMat=new T.MeshStandardMaterial({color:0x5a4634,roughness:0.95,metalness:0.0})
  const bollardGlow=new T.MeshStandardMaterial({color:0xffe4b5,emissive:0xf59e0b,emissiveIntensity:0.25,roughness:0.25})
  if(campusEnv)campusEnv.exhibitionBollards=bollardGlow
  const walkMat=new T.MeshStandardMaterial({color:0xd8d1c2,roughness:0.88,metalness:0.04})

  dynamicObjects.add(addMesh(group,new T.BoxGeometry(6.8,0.08,158.0),walkMat,-134.0,0.04,-68.0,0,0,0,false))
  for(const ex of [-137.55,-130.45]){
   dynamicObjects.add(addMesh(group,new T.BoxGeometry(0.28,0.14,158.0),stoneMat,ex,0.07,-68.0,0,0,0,false))
  }

  for(const bz of [10,2,-56,-68,-126,-140]){
   for(const bx of [-138.2,-129.8]){
    addMesh(group,new T.CylinderGeometry(0.11,0.12,0.82,10),darkSteelMat,bx,0.41,bz,0,0,0,false)
    addMesh(group,new T.CylinderGeometry(0.09,0.09,0.16,10),bollardGlow,bx,0.88,bz,0,0,0,false)
   }
  }

  const trees=[
   [-156,-4],[-158,-22],[-156,-66],[-158,-126],[-156,-148],
   [-112,-4],[-110,-22],[-112,-66],[-112,-126],[-112,-148]
  ]
  for(const [tx,tz] of trees){
   addMesh(group,new T.CylinderGeometry(0.22,0.32,2.8,8),barkMat,tx,1.4,tz)
   addMesh(group,new T.ConeGeometry(1.55,5.8,10),foliageMat,tx,5.2,tz)
  }

  function addTotem(x,z,line1,line2){
   const tg=new T.Group()
   tg.position.set(x,0,z)
   addMesh(tg,new T.BoxGeometry(0.75,0.22,0.42),basaltMat,0,0.11,0)
   addMesh(tg,new T.BoxGeometry(0.18,2.9,0.14),darkSteelMat,0,1.56,0)
   const cv=document.createElement('canvas')
   cv.width=512;cv.height=192
   const ctx=cv.getContext('2d')
   ctx.fillStyle='#1c252f';ctx.fillRect(0,0,512,192)
   ctx.strokeStyle='#d4ad5a';ctx.lineWidth=6;ctx.strokeRect(8,8,496,176)
   ctx.fillStyle='#fef3c7';ctx.font='700 32px system-ui';ctx.textAlign='center'
   ctx.fillText(line1,256,78)
   ctx.fillStyle='#cbd5e1';ctx.font='600 26px system-ui'
   ctx.fillText(line2,256,132)
   const tex=new T.CanvasTexture(cv)
   tex.colorSpace=T.SRGBColorSpace
   const plateMat=new T.MeshStandardMaterial({map:tex,roughness:0.35,metalness:0.15})
   const frame=new T.Mesh(new T.BoxGeometry(2.38,0.92,0.14),darkSteelMat)
   frame.position.set(0,2.75,0)
   const front=new T.Mesh(new T.PlaneGeometry(2.3,0.84),plateMat)
   front.position.set(0,2.75,0.075)
   const back=new T.Mesh(new T.PlaneGeometry(2.3,0.84),plateMat)
   back.position.set(0,2.75,-0.075);back.rotation.y=Math.PI
   tg.add(frame,front,back)
   group.add(tg)
  }
  addTotem(-104.5,10.0,'← MÜZELER AKSİ','B. Eserleri · B. İnsanları')
  addTotem(-92.0,-58.0,'← TIBBİ FİZİK','→ FEN BİNALARI · VADİ')
 }

 mergeStaticSubtree(T,group,{dynamicObjects,minGroupSize:2,chunkSize:40})
 model.add(group)
 return t=>{
  for(let i=0;i<animated.length;i++)animated[i](t)
 }
}
