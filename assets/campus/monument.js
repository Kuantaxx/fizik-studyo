// Samsun Onur Anıtı (Heinrich Krippel, 1931) — placed at (-61, 0, 84) in front of 9. Sınıf.
// Proportions faithfully follow the real 8.85 m monument (4.10 m stepped cut-stone pedestal
// with pointed-arch bronze reliefs & historical inscriptions + 4.75 m rearing equestrian bronze
// statue balanced on two hind legs and sweeping tail), scaled 1.25x for campus-wide legibility.
export function addAtaturkMonument(model, env){
 const T=window.THREE
 const group=new T.Group()
 group.name='AtaturkMonument'
 group.position.set(-61,0,84)
 // Face the horse & Atatürk toward the campus avenue (+Z/+X ceremonial diagonal)
 group.rotation.y=Math.PI*.12
 group.scale.setScalar(1.22)

 // Procedural ashlar cut-stone texture matching Onur Anıtı's pale limestone/travertine blocks
 const stoneCanvas=document.createElement('canvas')
 stoneCanvas.width=512;stoneCanvas.height=512
 const sctx=stoneCanvas.getContext('2d')
 sctx.fillStyle='#dbd4c7'
 sctx.fillRect(0,0,512,512)
 for(let row=0;row<8;row++){
  const y=row*64,off=(row%2)*64
  for(let col=-1;col<5;col++){
   const x=col*128+off
   const shade=208+((row*37+col*53)&15)-7
   sctx.fillStyle=`rgb(${shade+6},${shade+1},${shade-8})`
   sctx.fillRect(x+2,y+2,124,60)
  }
  sctx.fillStyle='rgba(92,84,72,0.28)'
  sctx.fillRect(0,y,512,2)
 }
 const stoneTex=new T.CanvasTexture(stoneCanvas)
 stoneTex.wrapS=stoneTex.wrapT=T.RepeatWrapping
 stoneTex.colorSpace=T.SRGBColorSpace
 stoneTex.repeat.set(1.5,1.5)

 const stone=new T.MeshStandardMaterial({map:stoneTex,roughness:.8,metalness:.03})
 const stoneStep=new T.MeshStandardMaterial({color:0xd2cabd,roughness:.82,metalness:.04})
 const graniteCurb=new T.MeshStandardMaterial({color:0xb5aea2,roughness:.85,metalness:.05})
 const bronze=new T.MeshStandardMaterial({color:0x5c5040,roughness:.34,metalness:.74,envMapIntensity:1.25})
 const bronzeRelief=new T.MeshStandardMaterial({color:0x6b5843,roughness:.42,metalness:.68,envMapIntensity:1.15})
 const bronzeDark=new T.MeshStandardMaterial({color:0x3e372f,roughness:.4,metalness:.72,envMapIntensity:1.15})
 const brass=new T.MeshStandardMaterial({color:0xb3945b,roughness:.32,metalness:.8,envMapIntensity:1.3})
 const lampGlobeMat=new T.MeshStandardMaterial({color:0xf4dfb2,emissive:0xffcc70,emissiveIntensity:0,roughness:.24,metalness:.1})
 const flowerRed=new T.MeshStandardMaterial({color:0xb8292f,roughness:.92,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const flowerWhite=new T.MeshStandardMaterial({color:0xf2eee6,roughness:.9,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const foliage=new T.MeshStandardMaterial({color:0x2d5c32,roughness:.9,metalness:0})
 const glowMat=new T.MeshBasicMaterial({color:0xffdf9e,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 const metallicMats=[bronze,bronzeRelief,bronzeDark,brass]

 const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0,parent=group)=>{
  const m=new T.Mesh(geo,mat)
  m.position.set(x,y,z)
  if(rx||ry||rz)m.rotation.set(rx,ry,rz)
  m.castShadow=true;m.receiveShadow=true
  parent.add(m)
  return m
 }

 // Helper for smooth sculpted organic limbs/curves (horse & rider)
 const tube=(pts,r0,r1,mat,segs=18,radSegs=10,parent=group)=>{
  const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],p[2])))
  const geo=new T.TubeGeometry(curve,segs,1,radSegs,false)
  const pos=geo.attributes.position
  const center=new T.Vector3(),v=new T.Vector3()
  for(let i=0;i<pos.count;i++){
   const ring=Math.floor(i/(radSegs+1))
   const t=Math.min(1,ring/segs)
   curve.getPointAt(t,center)
   v.fromBufferAttribute(pos,i).sub(center)
   const r=r0+(r1-r0)*t
   v.multiplyScalar(r).add(center)
   pos.setXYZ(i,v.x,v.y,v.z)
  }
  geo.computeVertexNormals()
  const m=new T.Mesh(geo,mat)
  m.castShadow=true;m.receiveShadow=true
  parent.add(m)
  return m
 }

 // ── 1. Circular ceremonial plaza + red & white floral parterre ring ──
 add(new T.CylinderGeometry(6.9,7.15,.20,40),graniteCurb,0,.10,0)
 add(new T.CylinderGeometry(6.25,6.4,.12,40),foliage,0,.26,0)
 add(new T.RingGeometry(4.88,5.95,40),flowerRed,0,.325,0,-Math.PI/2)
 add(new T.RingGeometry(3.85,4.84,40),flowerWhite,0,.325,0,-Math.PI/2)
 // 6 slender perimeter ceremonial lamp posts (illuminated at night)
 for(let i=0;i<6;i++){
  const a=(i/6)*Math.PI*2+Math.PI/6
  const lx=Math.cos(a)*6.05,lz=Math.sin(a)*6.05
  add(new T.CylinderGeometry(.045,.065,2.7,8),bronzeDark,lx,1.45,lz)
  const globe=add(new T.SphereGeometry(.16,12,10),lampGlobeMat,lx,2.88,lz)
  globe.castShadow=false
 }

 // ── 2. Monumental 4.10 m stepped cut-stone pedestal (Samsun Onur Anıtı) ──
 // Two wide rectangular base steps
 add(new T.BoxGeometry(4.6,0.34,5.5),stoneStep,0,.35,0)
 add(new T.BoxGeometry(3.95,0.32,4.85),stoneStep,0,.68,0)
 // Main ashlar stone block body
 add(new T.BoxGeometry(3.15,2.65,4.05),stone,0,2.16,0)
 // Two stepped narrowing upper stone tiers + bronze statue plinth
 add(new T.BoxGeometry(2.68,0.42,3.45),stone,0,3.69,0)
 add(new T.BoxGeometry(2.22,0.28,2.92),stoneStep,0,4.04,0)
 add(new T.BoxGeometry(1.96,0.18,2.68),bronzeDark,0,4.27,0)

 // Iconic pointed-arch (sivri kemerli) bronze relief niches on both long sides (+X and -X)
 const archShape=new T.Shape()
 archShape.moveTo(-1.12,0)
 archShape.lineTo(-1.12,1.15)
 archShape.quadraticCurveTo(-1.08,1.95,0,2.38)
 archShape.quadraticCurveTo(1.08,1.95,1.12,1.15)
 archShape.lineTo(1.12,0)
 archShape.closePath()
 const archGeo=new T.ExtrudeGeometry(archShape,{depth:.12,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:2})

 const makeReliefTexture=(kind)=>{
  const c=document.createElement('canvas');c.width=512;c.height=512
  const ctx=c.getContext('2d')
  const g=ctx.createLinearGradient(0,0,0,512)
  g.addColorStop(0,'#5d4e3d');g.addColorStop(1,'#3a3026')
  ctx.fillStyle=g;ctx.fillRect(0,0,512,512)
  ctx.fillStyle='#7f6c54'
  if(kind==='victory'){
   // Central Atatürk figure + citizens flanking him (right-side relief)
   ctx.beginPath();ctx.arc(256,165,24,0,Math.PI*2);ctx.fill()
   ctx.fillRect(226,195,60,155)
   ctx.beginPath();ctx.moveTo(226,210);ctx.lineTo(145,275);ctx.lineTo(160,295);ctx.lineTo(232,240);ctx.fill()
   ctx.beginPath();ctx.moveTo(286,210);ctx.lineTo(367,275);ctx.lineTo(352,295);ctx.lineTo(280,240);ctx.fill()
   for(const fx of [110,165,347,402]){
    ctx.beginPath();ctx.arc(fx,245,18,0,Math.PI*2);ctx.fill()
    ctx.fillRect(fx-18,268,36,120)
   }
  }else{
   // Boat & citizens carrying shells/ammunition at the pier (left-side relief)
   ctx.beginPath();ctx.moveTo(40,350);ctx.quadraticCurveTo(256,420,472,350);ctx.lineTo(440,395);ctx.lineTo(72,395);ctx.closePath();ctx.fill()
   for(const [fx,fy] of [[125,255],[205,235],[295,240],[380,260]]){
    ctx.beginPath();ctx.arc(fx,fy,17,0,Math.PI*2);ctx.fill()
    ctx.fillRect(fx-15,fy+20,30,95)
   }
  }
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
  return t
 }

 // Pointed-arch inner geometry so relief artwork fits strictly inside the arch profile
 const archInnerShape=new T.Shape()
 archInnerShape.moveTo(-.98,.08)
 archInnerShape.lineTo(-.98,1.10)
 archInnerShape.quadraticCurveTo(-.94,1.82,0,2.22)
 archInnerShape.quadraticCurveTo(.94,1.82,.98,1.10)
 archInnerShape.lineTo(.98,.08)
 archInnerShape.closePath()
 const archFaceGeo=new T.ShapeGeometry(archInnerShape,16)
 const uvAttr=archFaceGeo.attributes.uv
 for(let i=0;i<uvAttr.count;i++){
  uvAttr.setXY(i,(uvAttr.getX(i)+.98)/1.96,(uvAttr.getY(i)-.08)/2.14)
 }

 // Mount pointed-arch bronze reliefs on +X and -X sides
 for(const [side,kind] of [[1,'victory'],[-1,'pier']]){
  const m=new T.Mesh(archGeo,bronzeRelief)
  m.position.set(side*1.56,.96,0)
  m.rotation.y=side>0?Math.PI/2:-Math.PI/2
  m.castShadow=true;m.receiveShadow=true
  group.add(m)
  const rTex=makeReliefTexture(kind)
  const rMat=new T.MeshStandardMaterial({map:rTex,roughness:.44,metalness:.64,envMapIntensity:1.1})
  metallicMats.push(rMat)
  const rFace=new T.Mesh(archFaceGeo,rMat)
  rFace.position.set(side*1.716,.96,0)
  rFace.rotation.y=side>0?Math.PI/2:-Math.PI/2
  group.add(rFace)
 }

 // Authentic front & back historical bronze inscription plaques with embossed bump map
 const makePlaque=(lines)=>{
  const c=document.createElement('canvas');c.width=768;c.height=512
  const ctx=c.getContext('2d')
  ctx.fillStyle='#322a23';ctx.fillRect(0,0,768,512)
  ctx.strokeStyle='#b49862';ctx.lineWidth=12;ctx.strokeRect(18,18,732,476)
  ctx.strokeStyle='rgba(180,152,98,0.45)';ctx.lineWidth=3;ctx.strokeRect(36,36,696,440)
  ctx.fillStyle='#ebd5a2';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='700 31px "Iowan Old Style","Palatino Linotype",Georgia,serif'
  const startY=256-(lines.length-1)*35
  lines.forEach((line,idx)=>ctx.fillText(line,384,startY+idx*70))
  const bc=document.createElement('canvas');bc.width=768;bc.height=512
  const bctx=bc.getContext('2d')
  bctx.fillStyle='#202020';bctx.fillRect(0,0,768,512)
  bctx.strokeStyle='#d8d8d8';bctx.lineWidth=14;bctx.strokeRect(18,18,732,476)
  bctx.strokeStyle='#909090';bctx.lineWidth=4;bctx.strokeRect(36,36,696,440)
  bctx.fillStyle='#f0f0f0';bctx.textAlign='center';bctx.textBaseline='middle'
  bctx.font='700 31px "Iowan Old Style","Palatino Linotype",Georgia,serif'
  lines.forEach((line,idx)=>bctx.fillText(line,384,startY+idx*70))
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=6
  const bt=new T.CanvasTexture(bc);bt.anisotropy=4
  const mat=new T.MeshStandardMaterial({map:t,bumpMap:bt,bumpScale:.028,roughness:.42,metalness:.62,envMapIntensity:1.1})
  metallicMats.push(mat)
  return mat
 }

 const frontPlaque=makePlaque([
  'VATANDA MİLLÎ MÜCADELEYE',
  'BAŞLAMAK İÇİN GAZİ',
  '19 MAYIS 1335 = 1919',
  'TARİHİNDE SAMSUN’A ÇIKTI.'
 ])
 add(new T.BoxGeometry(1.94,1.34,.08),bronzeDark,0,2.18,2.04)
 add(new T.PlaneGeometry(1.82,1.22),frontPlaque,0,2.18,2.082).castShadow=false

 const backPlaque=makePlaque([
  'BU HEYKEL SAMSUN VİLÂYETİ',
  'HALKI TARAFINDAN',
  '29 BİRİNCİ TEŞRİN 1931',
  'TARİHİNDE DİKİLDİ.'
 ])
 add(new T.BoxGeometry(1.94,1.34,.08),bronzeDark,0,2.18,-2.04)
 add(new T.PlaneGeometry(1.82,1.22),backPlaque,0,2.18,-2.082,0,Math.PI,0).castShadow=false

 // ── 3. Iconic 4.75 m Bronze Equestrian Statue (Rearing Horse + Atatürk) ──
 // Local origin at top of bronze plinth (y = 4.36); +Z is forward (horse rearing toward +Z)
 const eq=new T.Group()
 eq.position.set(0,4.36,0)
 group.add(eq)

 // Horse barrel / chest / croup (rearing dynamically at ~32° toward +Z)
 tube([
  [0,1.18,-.82],[0,1.42,-.38],[0,1.76,.14],[0,2.16,.66],[0,2.44,.95]
 ],.42,.48,bronze,16,14,eq)
 // Muscular hindquarters (croup) & chest swells
 add(new T.SphereGeometry(.46,14,12),bronze,0,1.24,-.74,0,0,0,eq)
 add(new T.SphereGeometry(.49,14,12),bronze,0,2.14,.68,0,0,0,eq)

 // Arched muscular neck & sculpted horse head (facing +Z, slightly tucked)
 tube([
  [0,2.24,.76],[0,2.76,1.06],[0,3.26,1.26],[0,3.52,1.38]
 ],.34,.20,bronze,14,12,eq)
 // Horse head & muzzle
 tube([
  [0,3.56,1.36],[0,3.44,1.62],[0,3.14,1.86]
 ],.21,.10,bronze,10,10,eq)
 // Ears & flowing sculpted mane
 add(new T.ConeGeometry(.05,.18,6),bronze,-.09,3.72,1.36,.2,0,.15,eq)
 add(new T.ConeGeometry(.05,.18,6),bronze,.09,3.72,1.36,.2,0,-.15,eq)
 tube([[0,3.62,1.28],[0,3.18,1.02],[0,2.62,.76]],.11,.08,bronzeDark,10,8,eq)

 // Hind legs supporting the rearing horse on the pedestal (left stepped back, right forward)
 // Left hind leg
 tube([[-.28,1.22,-.74],[-.32,.86,-1.04],[-.28,.44,-.76],[-.26,.04,-.82]],.21,.085,bronze,14,10,eq)
 add(new T.CylinderGeometry(.09,.11,.10,8),bronzeDark,-.26,.05,-.82,0,0,0,eq)
 // Right hind leg
 tube([[.28,1.22,-.70],[.30,.88,-.46],[.26,.46,-.26],[.24,.04,-.18]],.21,.085,bronze,14,10,eq)
 add(new T.CylinderGeometry(.09,.11,.10,8),bronzeDark,.24,.05,-.18,0,0,0,eq)

 // Iconic thick sweeping tail touching the bronze plinth (3rd structural support point!)
 tube([
  [0,1.28,-1.08],[0,1.22,-1.44],[0,.78,-1.56],[0,.28,-1.36],[0,.04,-1.18]
 ],.14,.22,bronzeDark,16,10,eq)

 // Raised rearing forelegs (right thrust high forward, left bent dramatically)
 // Right foreleg (extended forward & up)
 tube([[.28,2.08,.76],[.34,2.24,1.34],[.30,1.98,1.84],[.28,1.76,2.06]],.16,.075,bronze,14,10,eq)
 add(new T.CylinderGeometry(.075,.09,.09,8),bronzeDark,.28,1.74,2.08,.7,0,0,eq)
 // Left foreleg (tucked gracefully)
 tube([[-.28,2.08,.74],[-.34,2.02,1.18],[-.32,1.56,1.26],[-.30,1.32,1.04]],.16,.075,bronze,14,10,eq)
 add(new T.CylinderGeometry(.075,.09,.09,8),bronzeDark,-.30,1.30,1.02,1.1,0,0,eq)

 // Saddle & saddlecloth
 add(new T.BoxGeometry(.88,.22,.76),bronzeDark,0,1.94,-.04,-.42,0,0,eq)

 // ── Mustafa Kemal Atatürk (upright, fearless in military uniform) ──
 // Riding boots & legs gripping the rearing horse
 tube([[.34,1.92,.06],[.42,1.56,.26],[.36,1.14,.10]],.12,.085,bronzeDark,10,8,eq)
 tube([[-.34,1.92,.06],[-.42,1.56,.26],[-.36,1.14,.10]],.12,.085,bronzeDark,10,8,eq)
 // Upright uniform torso & broad shoulders
 add(new T.CylinderGeometry(.29,.24,.92,12),bronze,0,2.52,-.04,-.06,0,0,eq)
 add(new T.SphereGeometry(.16,10,8),bronze,-.32,2.88,-.04,0,0,0,eq)
 add(new T.SphereGeometry(.16,10,8),bronze,.32,2.88,-.04,0,0,0,eq)
 // Military overcoat tails draped behind saddle
 tube([[0,2.22,-.24],[0,1.78,-.56],[0,1.46,-.74]],.24,.30,bronze,8,10,eq)

 // Left arm holding the reins forward
 tube([[-.32,2.84,-.02],[-.38,2.54,.24],[-.24,2.46,.52]],.095,.075,bronze,10,8,eq)
 // Reins from Atatürk's left hand to the horse's bit
 tube([[-.22,2.46,.54],[-.14,2.78,1.12],[-.08,3.18,1.74]],.018,.018,bronzeDark,10,6,eq)
 tube([[-.20,2.46,.54],[.12,2.78,1.12],[.08,3.18,1.74]],.018,.018,bronzeDark,10,6,eq)

 // Right arm reaching decisively across/down to draw the long curved cavalry sword
 tube([[.32,2.84,-.02],[.36,2.50,.12],[.12,2.28,.16]],.095,.075,bronze,10,8,eq)
 // Iconic extra-long curved cavalry sword (kılıç) at left hip
 tube([[-.12,2.28,.14],[-.34,1.92,-.18],[-.44,1.38,-.64],[-.46,.92,-1.04]],.038,.016,brass,12,6,eq)

 // Neck, sculpted head (gazing proudly forward & slightly left), and peaked military officer cap
 add(new T.CylinderGeometry(.095,.11,.18,10),bronze,0,3.04,-.02,0,0,0,eq)
 add(new T.SphereGeometry(.175,14,12),bronze,0,3.25,.01,0,0,0,eq)
 // Peaked military cap (kasket) + visor
 add(new T.CylinderGeometry(.20,.16,.13,12),bronzeDark,0,3.41,0,-.12,0,0,eq)
 add(new T.CylinderGeometry(.17,.17,.03,10,1,false,-Math.PI*.4,Math.PI*.8),bronzeDark,0,3.34,.08,.18,0,0,eq)

 // Soft evening monument uplight halo + warm point uplight (driven by uNight)
 const ring=new T.Mesh(new T.RingGeometry(2.8,6.2,36),glowMat)
 ring.rotation.x=-Math.PI/2
 ring.position.y=.40
 group.add(ring)
 const uplight=new T.PointLight(0xffd28a,0,26,1.5)
 uplight.position.set(0,5.8,2.6)
 uplight.visible=false
 group.add(uplight)

 model.add(group)
 if(env){
  env.monumentGlow=glowMat
  env.monumentLamps=lampGlobeMat
  env.monumentLight=uplight
  env.monumentMaterials=metallicMats
 }
 return group
}
