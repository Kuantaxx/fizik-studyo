import {addSprays} from './foliage.js'
import {addAtaturkMonument} from './monument.js'
export const campusEnv={night:{value:0},time:{value:0},reflectionsEnabled:true,monumentGlow:null,monumentLamps:null,monumentLight:null,monumentMaterials:null,exhibitionMaterials:null,exhibitionBollards:null}
const T=window.THREE
const loader=new T.TextureLoader()
const cubeTargets=[]
const loadedTextures=[]
async function tile(name){
 const t=await loader.loadAsync('./'+name+'.webp')
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.anisotropy=4
 loadedTextures.push(t)
 return t
}
async function scans(){
 const names={grassScan:'grass_ground',wildScan:'aerial_grass_rock',brickScan:'red_brick_03',wallScan:'concrete_wall_004',pathScan:'concrete_pavers_02',roadScan:'asphalt_02',barkScan:'bark_willow',panelScan:'concrete_panels'}
 return Object.fromEntries(await Promise.all(Object.entries(names).map(async ([key,name])=>{
  const t=await loader.loadAsync('./scans/'+name+'.jpg')
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=6
  loadedTextures.push(t)
  return [key,{value:t}]
 })))
}
const maps=Promise.all([tile('strata'),tile('ripples')])
const plazaProbe={value:null},entryProbe={value:null},valleyProbe={value:null}
export function captureCampus(renderer,scene,sky){
 if(plazaProbe.value)return
 const probes=[]
 const prevShadows=renderer.shadowMap.enabled
 const prevSkyPos=sky.position.clone()
 renderer.shadowMap.enabled=false
 for(const coords of [[0,8,33],[130,7,101],[368,9,28]]){
  const cube=new T.WebGLCubeRenderTarget(128,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const probe=new T.CubeCamera(.4,2100,cube)
  probe.position.set(...coords)
  sky.position.copy(probe.position)
  probe.update(renderer,scene)
  cubeTargets.push(cube)
  probes.push(cube.texture)
 }
 sky.position.copy(prevSkyPos)
 renderer.shadowMap.enabled=prevShadows
 plazaProbe.value=probes[0]
 entryProbe.value=probes[1]
 valleyProbe.value=probes[2]
 if(campusEnv.monumentMaterials){
  for(const m of campusEnv.monumentMaterials){m.envMap=probes[0];m.needsUpdate=true}
 }
 if(campusEnv.exhibitionMaterials){
  for(const m of campusEnv.exhibitionMaterials){m.envMap=probes[0];m.needsUpdate=true}
 }
}
const facadeMirror=new T.WebGLRenderTarget(512,320)
const facadeMatrix=new T.Matrix4()
const frontPlane=new T.Plane(new T.Vector3(0,0,1),-93.02)
const mirror=new T.WebGLRenderTarget(512,320)
const eye=new T.PerspectiveCamera(),reflectionMatrix=new T.Matrix4()
const waterline=new T.Plane(new T.Vector3(0,1,0),0)
const common=`
varying vec3 posW;
#ifdef Campus
uniform sampler2D grassScan,wildScan,brickScan,wallScan,pathScan,roadScan,barkScan,panelScan;
#endif
uniform sampler2D strata,ripples,depths,reflection;
uniform float uNight,uTime;
uniform mat4 mirrorVP,frontVP;
uniform sampler2D frontImage;
uniform sampler2D ambientField;
uniform samplerCube plaza,entry,valley;
float salt(vec2 r){
 vec3 q=fract(vec3(r.xyx)*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
vec3 bump(vec3 point,vec3 n,float height){
 vec3 dx=dFdx(point),dy=dFdy(point);
 vec3 a=cross(dy,n),b=cross(n,dx);
 float det=dot(dx,a);
 return normalize(max(abs(det),1e-8)*n-sign(det)*(dFdx(height)*a+dFdy(height)*b));
}
`
const land=`
 vec3 rawN=cross(dFdx(posW),dFdy(posW));
 vec3 axis=abs(rawN/max(1e-6,length(rawN)));
 vec3 weight=pow(axis,vec3(5.));
 weight/=max(1e-6,dot(weight,vec3(1.)));
 vec3 p=posW;
 #if defined(Woodland)
 if(salt(floor(p.xz*7.+p.y*4.))>.89)discard;
 #elif defined(Canopy) && defined(CampusCrown)
 float coverage=smoothstep(135.,440.,distance(p,cameraPosition))*.85;
 if(salt(floor(p.xz*16.+p.y*8.))>coverage) discard;
 #endif
 vec3 t=texture2D(strata,p.yz/12.).rgb*weight.x+texture2D(strata,p.zx/12.).rgb*weight.y+texture2D(strata,p.xy/12.).rgb*weight.z;
 vec2 uv=p.xz+p.y*vec2(.54,.91);
 vec3 micro=texture2D(strata,uv*.39).rgb;
 float relief=0.;
 #if defined(Campus) && defined(Terrain)
 vec3 rock=texture2D(wildScan,p.xz/74.+t.gb*.013).rgb;
 float patchiness=texture2D(strata,p.xz/177.).g;
 diffuseColor.rgb=mix(vec3(.044,.103,.048),vec3(.256,.264,.099),smoothstep(.26,.74,patchiness))*(.25+2.*rock.g)*(.52+.9*t.r);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.189,.141)*rock.r*2.,smoothstep(.25,.79,1.-axis.y));
 relief=.63*rock.r+.21*t.b;
 #elif defined(Woodland)
 float needle=texture2D(strata,uv*.49).r;
 diffuseColor.rgb*=clamp(4.*needle+2.4*t.b-2.01,.17,2.1);
 relief=.36*needle;
 #elif defined(Campus) && defined(Bark)
 vec3 grain=texture2D(barkScan,vec2((p.x+p.z)/1.38,p.y/2.2)).rgb;
 diffuseColor.rgb*=grain*3.1;
 relief=.048*grain.r;
 #elif defined(Coast) || defined(Terrain)
 float wet=smoothstep(.05,1.25,p.y+t.r*.6);
 float layers=texture2D(strata,vec2((p.x+.86*p.z)/28.,p.y*.16+t.g*.1)).b;
 float rock=clamp(.93*t.r+.5*micro.r+.6*layers-.56,.11,1.);
 diffuseColor.rgb*=rock*1.8*mix(.36,1.,wet);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.068,.075,.023),smoothstep(.69,.87,t.b)*weight.y*wet*.8);
 relief=.61*t.g+.13*micro.r+.19*layers;
 #elif defined(Canopy)
 float tufts=texture2D(strata,uv*.83).r;
 diffuseColor.rgb*=clamp(3.3*micro.r+2.8*tufts-2.12,.14,1.8);
 diffuseColor.rgb*=vec3(.86,1.07,.86);
 relief=.16*tufts+.12*micro.g;
 #elif defined(Homes) || defined(Offices)
 if(axis.y<.5){
   vec2 coord=vec2((p.x+p.z)/3.02,(p.y-.18)/3.3);
   vec2 loc=abs(fract(coord)-.5);
   float noiseVal=salt(floor(coord));
   #ifdef Homes
   vec2 span=vec2(.267,.319);
   #else
   vec2 span=vec2(.485,.457);
   #endif
   diffuseColor.rgb*=.78+.42*t.b;
   if(all(lessThan(loc,span+.037))){
     diffuseColor.rgb*=.62;
     if(all(lessThan(loc,span))){
       vec3 pane=mix(vec3(.018,.032,.039),vec3(.143,.208,.258),noiseVal*.72+.19);
       #ifdef Offices
       pane+=vec3(.042,.09,.132)*smoothstep(12.,56.,p.y);
       #endif
       if(noiseVal>.93)pane=vec3(.49,.34,.17);
       diffuseColor.rgb=pane*(.58+.42*smoothstep(.01,.12,span.y-loc.y));
       if(loc.x<.017||abs(loc.y-.17)<.012)diffuseColor.rgb*=1.81;
     }
   }
   relief=.02*t.g;
 }
 #elif defined(Tile)
 diffuseColor.rgb*=.86+.35*t.r+.11*sin(p.x*18.)+.085*sin(p.y*27.);
 relief=.024*sin(p.x*18.)+.013*sin(p.y*27.);
 #elif defined(Flag)
 diffuseColor.rgb*=1.18;
 #elif defined(Basin)
 vec4 project=mirrorVP*vec4(p,1.);
 vec2 tc=.5+.5*project.xy/project.w;
 vec2 offset=(texture2D(ripples,p.xz/32.+vec2(uTime*.016,-uTime*.011)).rg-.5)*.02;
 vec4 r=texture2D(reflection,clamp(tc+offset,.001,.999));
 float dayRef=1.-uNight*.72;
 diffuseColor.rgb=vec3(.009,.16,.168)*(.86+.27*t.b)*(1.-r.a*.72)*dayRef+.36*r.rgb*dayRef+.07*(1.-r.a)*dayRef;
 relief=.035*t.r;
 #elif defined(Campus) && defined(Brickwork)
 vec2 face=vec2(p.x+p.z,p.y);
 vec3 brick=texture2D(brickScan,face/2.3).rgb;
 float streak=texture2D(strata,face*vec2(.45,.044)).g;
 diffuseColor.rgb*=pow(brick*vec3(2.28,3.12,3.57),vec3(1.85))*(.39+.65*t.r+.55*streak);
 relief=.053*brick.g+.009*micro.b;
 #elif defined(Brickwork)
 vec2 coords=vec2((p.x+p.z)/.43,p.y/.172);
 coords.x+=.5*mod(floor(coords.y),2.);
 vec2 joint=abs(fract(coords)-.5);
 vec2 fw=fwidth(coords);
 float grout=max(smoothstep(.458-fw.x*.4,.495+fw.x*.4,joint.x),smoothstep(.428-fw.y*.4,.475+fw.y*.4,joint.y));
 float detail=1.-smoothstep(.42,1.,max(fw.x,fw.y));
 diffuseColor.rgb*=.64+.44*t.r+.21*micro.b+.32*(salt(floor(coords))-.5)*detail;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.48,.36,.28),grout*detail*.58);
 relief=.016*(t.g-grout*detail);
 #elif defined(CurtainWall)
 vec4 clip=frontVP*vec4(p,1.);
 vec2 reflectionUV=.5+.5*clip.xy/clip.w;
 float panel=salt(floor(vec2((p.x-130.)/2.1+.5,p.y/2.)));
 reflectionUV+=.0016*vec2(panel-.5,t.g-.5);
 vec3 outside=texture2D(frontImage,clamp(reflectionUV,.001,.999)).rgb;
 vec3 tint=mix(vec3(.62,.8,.92),vec3(.84,.97,.94),panel);
 float strength=.39+.43*pow(1.-abs(normalize(cameraPosition-p).z),3.);
 diffuseColor.rgb=vec3(.017,.036,.049)*(.68+.45*panel);
 if(cameraPosition.z>93.)totalEmissiveRadiance+=outside*tint*strength*(1.-uNight*.7);
 if(uNight>.01)totalEmissiveRadiance+=vec3(.92,.72,.44)*uNight*(.18+.42*panel);
 #elif defined(Enamel)
 diffuseColor.rgb*=.85+.15*t.r+.24*micro.g;
 relief=.006*micro.g;
 #elif defined(Meadow)
 vec2 field=p.xz;
 vec3 g=texture2D(grassScan,field/5.8).rgb;
 vec3 blades=texture2D(grassScan,mat2(.8,-.6,.6,.8)*field/13.5).rgb;
 float clump=texture2D(wildScan,field/49.).g;
 float wear=texture2D(strata,field/83.).g*.56+clump*.44;
 float stripe=.5+.5*sin(.89*p.x+.14*sin(.17*p.z));
 vec3 turf=mix(vec3(.043,.108,.038),vec3(.237,.293,.081),smoothstep(.29,.64,wear));
 diffuseColor.rgb=turf*(.24+1.08*g.g+.69*blades.g+.1*stripe)*(.58+.88*t.r);
 relief=.096*g.g+.067*blades.g+.014*micro.g;
 #elif defined(Architecture) && defined(Campus)
 vec2 face=axis.y>.7?p.xz:vec2(p.x+p.z,p.y);
 vec3 wall=texture2D(wallScan,face/4.).rgb;
 vec3 panels=texture2D(panelScan,face/7.).rgb;
 float rain=texture2D(strata,face*vec2(.4,.033)).b;
 if(axis.y>.85 && p.y<.145 && p.y>.07){
   if(diffuseColor.r<.15){
    vec3 asphalt=texture2D(roadScan,face/5.).rgb;
    diffuseColor.rgb*=asphalt*2.63*(.41+1.16*t.r);
    relief=.045*asphalt.r;
   }else{
    vec3 stone=texture2D(pathScan,face/4.5).rgb;
    diffuseColor.rgb*=pow(stone*vec3(2.18,2.56,3.07),vec3(1.55))*(.61+.76*t.r);
    relief=.069*stone.g;
   }
 }else{
   float castTone=wall.g*1.56+panels.g*.6;
   diffuseColor.rgb*=castTone*(.46+.41*t.r+.29*micro.b+.34*rain);
   relief=.038*wall.g+.022*panels.g+.01*micro.b;
 }
 #elif defined(Architecture)
 if(diffuseColor.r>diffuseColor.b*1.24){
 vec2 block=vec2((p.x+p.z)/1.51,p.y/.58);
 if(axis.y>.75)block=p.xz/vec2(1.32,.81);
 block.x+=.5*mod(floor(block.y),2.);
 vec2 edge=abs(fract(block)-.5);
 vec2 aa=max(vec2(.001),fwidth(block));
 vec2 mortar=smoothstep(vec2(.478)-aa*.5,vec2(.493)+aa*.5,edge);
 float joint=max(mortar.x,mortar.y)*(1.-smoothstep(.32,.94,max(aa.x,aa.y)));
 float stone=.85+.2*salt(floor(block))+.84*(t.b-.5)+.42*(micro.b-.5);
 diffuseColor.rgb*=stone*(1.-joint*.53);
 relief=.042*micro.b+.026*t.b-.034*joint;
 }else{diffuseColor.rgb*=.6+.7*t.r;}
 #elif defined(Copper)
 diffuseColor.rgb*=.56+.89*t.r;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.19,.145),smoothstep(.63,.88,t.r)*.72);
 relief=.026*micro.g;
 #elif defined(Cascade)
 vec3 spray=texture2D(ripples,vec2(p.x*.21,p.y*.028+uTime*.22+p.z*.11)).rgb;
 vec3 mist=texture2D(ripples,p.xy*vec2(.24,.044)+vec2(0.,uTime*.28)+.012*spray.rg).rgb;
 float foam=smoothstep(.24,.76,mist.b*.63+spray.g*.38);
 diffuseColor.rgb=mix(vec3(.019,.218,.244),vec3(.69,.94,.96),foam*(1.-axis.y*.79));
 relief=.013*spray.b;
 #elif defined(Windows)
 vec3 winN=cross(dFdx(p),dFdy(p));
 vec3 winNorm=winN/max(1e-6,length(winN));
 vec3 ray=reflect(normalize(p-cameraPosition),winNorm);
 float glow=smoothstep(-.96,.12,ray.y+.12*(t.b-.5));
 diffuseColor.rgb=mix(vec3(.013,.025,.031),vec3(.16,.32,.43),glow)*(.84+.28*t.r);
 float blind=salt(floor(vec2(p.x+p.z,p.y/4.3)));
 diffuseColor.rgb*=.73+.45*blind;
 diffuseColor.rgb+=vec3(.106,.092,.058)*smoothstep(.62,.64,blind)*step(2.54,mod(p.y,4.3));
 #ifdef Campus
 vec3 dir=normalize(ray+.009*(micro-.5));
 vec3 reflected=p.x>200. ? textureCube(valley,dir,1.).rgb : p.x>104.&&p.z>57. ? textureCube(entry,dir,1.).rgb : textureCube(plaza,dir,1.).rgb;
 float fres=pow(1.-abs(dot(normalize(p-cameraPosition),winNorm)),3.);
 float shade=salt(floor(vec2((p.x+p.z)/2.,p.y/4.3)));
 float slat=step(.5,fract(p.y*6.))*(1.-smoothstep(.25,.79,fwidth(p.y)*6.));
 float screen=step(.67,shade)*step(3.74-shade*1.8,mod(p.y,4.3));
 diffuseColor.rgb=diffuseColor.rgb*.26+screen*vec3(.12,.121,.104)*(.53+.46*slat);
 totalEmissiveRadiance+=reflected*(.33+.52*fres)*vec3(.65,.84,.97)*(.8+.4*blind)*(1.-uNight*.72);
 if(uNight>.01)totalEmissiveRadiance+=vec3(1.,.82,.5)*uNight*(.28+.72*blind)*step(.24,shade);
 #endif
 #elif defined(Steel)
 vec2 grid=abs(fract(p.xz*vec2(1.9,2.4))-.5);
 diffuseColor.rgb*=vec3(.58,.76,.93)+.36*smoothstep(.447,.5,max(grid.x,grid.y));

 #else
 diffuseColor.rgb*=.72+.46*t.b;
 #endif
`
const ground=`
 #ifdef Campus
 if(posW.y<2.){
    float occ=texture2D(ambientField,(posW.xz*vec2(1.,-1.)+256.)/vec2(896.,512.)).r;
    diffuseColor.rgb*=mix(occ,1.,smoothstep(.1,2.,posW.y));
 }
 #endif
`
const sea=`
 vec2 p=posW.xz;
 vec2 uvD=vec2(p.x,-p.y)/450.+.5;
 vec3 a=texture2D(ripples,p/46.).rgb;
 vec3 b=texture2D(ripples,mat2(.8,.6,-.6,.8)*p/14.+a.b*.023).rgb;
 vec3 c=texture2D(ripples,p/112.).rgb;
 vec2 slope=(a.rg-.5)*.32+(b.rg-.5)*.23+(c.rg-.5)*.21;
 float bed=texture2D(depths,uvD+slope*.0017).r*45.-15.;
 bed=mix(bed,-18.,smoothstep(168.,205.,max(abs(p.x),abs(p.y))));
 float shelf=smoothstep(-15.,-1.,bed+2.9*(a.b-.5)+2.3*(c.b-.5));
 vec3 deep=mix(vec3(.002,.022,.052),vec3(.005,.099,.142),c.b);
 vec3 water=mix(deep,vec3(.008,.404,.336)*(.58+a.b*.74),shelf);
 vec3 direction=normalize(cameraPosition-posW);
 vec4 proj=mirrorVP*vec4(posW,1.);
 vec2 screen=.5+.5*proj.xy/proj.w;
 vec4 image=texture2D(reflection,clamp(screen+slope*.096,.001,.999));
 float fresnel=.041+.46*pow(1.-max(0.,dot(direction,normalize(vec3(slope.x,1.,slope.y)))),4.);
 vec3 sky=mix(vec3(.11,.24,.4),vec3(.84,.88,.88),pow(1.-direction.y,4.));
 vec3 reflected=image.rgb+sky*(1.-image.a);
 float foam=smoothstep(-2.5,.4,bed+a.b*.97+b.b*.79)*smoothstep(.23,.86,a.b+b.g-.38);
 vec3 cap=texture2D(ripples,(p+1.7*a.rg)/31.).rgb;
 float wind=clamp(.96+.57*(b.b-.5)+.32*(cap.g-.5)+.26*(a.g-.5),.44,1.45);
 water*=wind;
 foam+=.4*smoothstep(-3.2,-.51,bed+.8*b.b)*smoothstep(.26,.91,cap.r+.38*a.b);
 water+=.075*pow(max(0.,b.g+a.r-.98),3.);
 diffuseColor.rgb=water*(1.-image.a*.62)*(1.-fresnel)+foam*vec3(.62,.71,.65);
 float sparkle=pow(clamp(.51*cap.g+.34*a.g+.26*b.r,0.,1.),12.);
 vec3 shine=reflected*mix(fresnel,.34,image.a)+vec3(.75,.85,.92)*sparkle*.48;
 shine+=vec3(.041,.066,.087)*smoothstep(.1,.71,cap.r)*pow(a.g,2.);
`
export async function finish(model,depth){
 const [strata,ripples]=await maps
 const campus=!!model.getObjectByName('Flag')
 const surfaces=campus?await scans():{}
 model.userData.scans=surfaces
 let ambient=null
 if(campus){
  for(const name of ['Architecture','Copper','Windows']){
   model.getObjectByName(name)?.traverse(o=>{
    const pos=o.isMesh&&o.geometry?.attributes.position
    if(!pos)return
    let moved=false
    for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
     if(x>-68&&x<-54&&z>78&&z<91&&y>=.1){
      pos.setXYZ(i,x+61,y,z-250);moved=true
     }
    }
    if(moved){pos.needsUpdate=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere()}
   })
  }
  try{
   const res=await fetch('./campus-ao.bin')
   if(!res.ok)throw new Error('AO HTTP '+res.status)
   const bytes=await res.arrayBuffer()
   if(bytes.byteLength<2688*1536)throw new Error('AO size mismatch')
   ambient=new T.DataTexture(new Uint8Array(bytes),2688,1536,T.RedFormat)
  }catch(err){
   console.warn('campus-ao.bin unavailable, using neutral AO:',err)
   ambient=new T.DataTexture(new Uint8Array([255]),1,1,T.RedFormat)
  }
  ambient.minFilter=ambient.magFilter=T.LinearFilter
  ambient.needsUpdate=true
  loadedTextures.push(ambient)
 }
 let seaMesh=null
 if(depth){
  seaMesh=new T.Mesh(new T.PlaneGeometry(3100,3100))
  seaMesh.rotation.x=-Math.PI/2
  seaMesh.name='Sea'
  model.add(seaMesh)
 }
 const twoSidedKinds=new Set(['Flag','Cascade','Canopy','Woodland','Sea'])
 model.traverse(o=>{
  if(!o.isMesh)return
  const wet=o===seaMesh,kind=wet?'Sea':(o.name==='Flag'||o.parent?.name==='Flag'?'Flag':o.parent.name)
  if(kind==='Flag'&&o.geometry?.attributes.position){
   const pos=o.geometry.attributes.position,n=pos.count
   const clusters=[]
   const owner=new Int16Array(n)
   for(let i=0;i<n;i++){
    const x=pos.getX(i),z=pos.getZ(i)
    let idx=clusters.findIndex(c=>Math.hypot(c.cx-x,c.cz-z)<10)
    if(idx<0){idx=clusters.length;clusters.push({cx:x,cz:z,minX:x,maxX:x})}
    const c=clusters[idx]
    if(x<c.minX)c.minX=x
    if(x>c.maxX)c.maxX=x
    owner[i]=idx
   }
   const pin=new Float32Array(n),phase=new Float32Array(n)
   for(let i=0;i<n;i++){
    const c=clusters[owner[i]]
    pin[i]=Math.max(0,Math.min(1,(pos.getX(i)-c.minX)/Math.max(.01,c.maxX-c.minX)))
    phase[i]=owner[i]*1.37
   }
   o.geometry.setAttribute('aFlagPin',new T.BufferAttribute(pin,1))
   o.geometry.setAttribute('aFlagPhase',new T.BufferAttribute(phase,1))
   const flagDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
   flagDepth.onBeforeCompile=sd=>{
    sd.uniforms.uTime=campusEnv.time
    sd.vertexShader='uniform float uTime;\nattribute float aFlagPin,aFlagPhase;\n'+sd.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat fpin=aFlagPin;\nfloat w1=sin(fpin*5.8-uTime*4.2+aFlagPhase);\nfloat w2=sin(fpin*9.5-uTime*6.4+position.y*.9+aFlagPhase*1.7);\ntransformed.z+=(w1*.42+w2*.14)*pow(fpin,1.15);\ntransformed.y+=cos(fpin*5.2-uTime*3.8+aFlagPhase)*.09*fpin;')
   }
   o.customDepthMaterial=flagDepth
  }
  const mat=new T.MeshStandardMaterial({
   vertexColors:!wet,flatShading:!['Canopy','Woodland','Terrain','Coast','Flag'].includes(kind),
   side:twoSidedKinds.has(kind)?T.DoubleSide:T.FrontSide,roughness:({CurtainWall:.19,Enamel:.38,Sea:.19,Cascade:.24,Copper:.42,Windows:.14,Steel:.31})[kind]??.88
  })
  o.material=mat
  o.castShadow=!wet;o.receiveShadow=true
  mat.defines={...mat.defines,[kind]:1}
  if(campus)mat.defines.Campus=1
  mat.customProgramCacheKey=()=>kind+campus
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,surfaces,{uNight:campusEnv.night,uTime:campusEnv.time,frontImage:{value:facadeMirror.texture},frontVP:{value:facadeMatrix},plaza:plazaProbe,entry:entryProbe,valley:valleyProbe,ambientField:{value:ambient},strata:{value:strata},ripples:{value:ripples},depths:{value:depth},reflection:{value:mirror.texture},mirrorVP:{value:reflectionMatrix}})
   s.vertexShader='varying vec3 posW;\nuniform float uTime;\n#ifdef Flag\nattribute float aFlagPin,aFlagPhase;\n#endif\n'+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n#ifdef Flag\nfloat fpinN=aFlagPin;\nfloat dw=(cos(fpinN*5.8-uTime*4.2+aFlagPhase)*2.44+cos(fpinN*9.5-uTime*6.4+position.y*.9+aFlagPhase*1.7)*1.33)*pow(fpinN,1.15)*.28;\nobjectNormal=normalize(objectNormal+vec3(-dw,0.,0.));\n#endif').replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef Flag\nfloat fpin=aFlagPin;\nfloat w1=sin(fpin*5.8-uTime*4.2+aFlagPhase);\nfloat w2=sin(fpin*9.5-uTime*6.4+position.y*.9+aFlagPhase*1.7);\ntransformed.z+=(w1*.42+w2*.14)*pow(fpin,1.15);\ntransformed.y+=cos(fpin*5.2-uTime*3.8+aFlagPhase)*.09*fpin;\n#endif\nposW=(modelMatrix*vec4(transformed,1.)).xyz;')
   s.fragmentShader=common+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(wet?sea:land+ground))
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(wet?
     'normal=normalize(mat3(viewMatrix)*vec3(slope.x,1.,slope.y));totalEmissiveRadiance+=shine;':
     'normal=bump(-vViewPosition,normal,relief);'))
  }
 })
 if(campus)addAtaturkMonument(model,campusEnv)
 await addSprays(model)
}
// Bounds of the two independent pools and the technical centre glazing.
// A single merged Basin box also covers the entire empty space between pools.
const poolBounds=[[0,0,13.71],[368,37,12.61]].map(([x,z,r])=>
 new T.Box3(new T.Vector3(x-r,.81,z-r),new T.Vector3(x+r,.92,z+r)))
const glazing=new T.Box3(new T.Vector3(107,.2,92.9),new T.Vector3(153,19.1,93.1))
let mirrorTime=-Infinity
const previousVP=new T.Matrix4(),vp=new T.Matrix4(),view=new T.Frustum()
export function visibleView(camera){
 camera.updateMatrixWorld()
 vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 return view.setFromProjectionMatrix(vp)
}
// Shade just the portion of the mirror that the surface can sample. Keep
// the original projection and texel density, including a margin for ripples.
const clip=new T.Vector4(),lastEye=new T.Vector3(),lastRotation=new T.Quaternion(),prevClearColor=new T.Color()
function crop(target,matrix,boxes){
 let l=1,r=0,b=1,t=0
 target.scissorTest=false
 for(const box of boxes){
  if(!view.intersectsBox(box))continue
  for(let i=0;i<8;i++){
   clip.set((i&1?box.max:box.min).x,(i&2?box.max:box.min).y,(i&4?box.max:box.min).z,1).applyMatrix4(matrix)
   if(clip.w<.01)return true
   const x=.5+.5*clip.x/clip.w,y=.5+.5*clip.y/clip.w
   l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y)
  }
 }
 const x=Math.max(0,Math.floor((l-.025)*target.width))
 const y=Math.max(0,Math.floor((b-.025)*target.height))
 const right=Math.min(target.width,Math.ceil((r+.025)*target.width))
 const top=Math.min(target.height,Math.ceil((t+.025)*target.height))
 if(right<=x||top<=y)return false
 target.scissor.set(x,y,right-x,top-y)
 target.scissorTest=true
 return true
}
let previousGlass=false,previousWater=false
export function reflect(renderer,scene,camera,model,target,force,interval){
 if(!campusEnv.reflectionsEnabled)return
 const now=performance.now()
 const seeGlass=camera.position.z>93&&view.intersectsBox(glazing)
 const seeWater=poolBounds.some(box=>view.intersectsBox(box))
 if(!seeGlass&&!seeWater)return
 if(!force&&previousGlass===seeGlass&&previousWater===seeWater){
  if(previousVP.equals(vp))return
  const age=now-mirrorTime
  if(age<interval&&lastEye.distanceToSquared(camera.position)<.36&&
     Math.abs(lastRotation.dot(camera.quaternion))>.9998)return
 }
 previousGlass=seeGlass;previousWater=seeWater
 lastEye.copy(camera.position);lastRotation.copy(camera.quaternion)
 previousVP.copy(vp);mirrorTime=now
 eye.layers.set(0)
 const facade=model.getObjectByName('CurtainWall')
 if(facade&&seeGlass){
  facade.visible=false
  eye.copy(camera)
  eye.position.z=186-camera.position.z
  eye.up.set(0,1,0)
  eye.lookAt(target.x,target.y,186-target.z)
  eye.updateMatrixWorld()
  facadeMatrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
  renderer.clippingPlanes=[frontPlane]
  if(crop(facadeMirror,facadeMatrix,[glazing])){
   renderer.setRenderTarget(facadeMirror)
   renderer.render(scene,eye)
   renderer.setRenderTarget(null)
  }
  renderer.clippingPlanes=[]
  facade.visible=true
 }
 if(!seeWater)return
 const water=model.getObjectByName('Basin')
 if(!water)return
 const level=water.name==='Basin' ? .91 : 0
 waterline.constant=-level
 water.visible=false
 eye.copy(camera)
 eye.position.y=2*level-camera.position.y
 eye.up.set(0,-1,0)
 eye.lookAt(target.x,2*level-target.y,target.z)
 eye.updateMatrixWorld()
 reflectionMatrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
 const bg=scene.background
 const prevAlpha=renderer.getClearAlpha?.()??1
 renderer.getClearColor?.(prevClearColor)
 scene.background=null
 renderer.setClearColor(0,0)
 renderer.clippingPlanes=[waterline]
 if(crop(mirror,reflectionMatrix,poolBounds)){
  renderer.setRenderTarget(mirror)
  renderer.render(scene,eye)
  renderer.setRenderTarget(null)
 }
 renderer.clippingPlanes=[]
 renderer.setClearColor(prevClearColor,prevAlpha)
 scene.background=bg
 water.visible=true
}
export function disposeMaterials(){
 facadeMirror.dispose?.()
 mirror.dispose?.()
 for(const c of cubeTargets)c.dispose?.()
 cubeTargets.length=0
 for(const t of loadedTextures)t.dispose?.()
 loadedTextures.length=0
 plazaProbe.value=entryProbe.value=valleyProbe.value=null
}
