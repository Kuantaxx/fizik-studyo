// Use bind-pose coordinates so the collar, tie and badge follow the fabric
// as the same school uniform is fitted to each of the six poses.
import {campusEnv} from './materials.js'
const T=window.THREE
export function schoolWear(mat,index){

 const neck=index%2?1.454:1.521
 mat.onBeforeCompile=s=>{
  s.uniforms.uNight=campusEnv.night
  s.vertexShader='attribute vec3 tailoring; attribute float worn; varying float straps; varying vec3 cut;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncut=tailoring;straps=worn;')
  s.fragmentShader='uniform float uNight; varying float straps; varying vec3 cut;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  #include <map_fragment>
  float x=cut.x,y=cut.y,z=cut.z;
  float width=abs(x);
  float below=${neck.toFixed(3)}-z;
  float lum=dot(diffuseColor.rgb,vec3(.28,.56,.16));
  float fold=clamp(.51+1.58*sqrt(lum),.48,1.52);
  float weave=1.+.049*sin(1470.*x)*sin(1730.*z);
  vec3 navy=vec3(.015,.037,.094);
  vec3 trim=vec3(.71,.5,.18);
  bool glove=width>${index%2?'.51':'.568'};
  bool neckSkin=below<-.015 && width<.08;
  if(!glove&&!neckSkin){
   vec3 cloth=z<.16?vec3(.016,.019,.025):z<.927&&width<.29?vec3(.042,.053,.081):navy;
   if(z>.916&&z<.96&&width<.24)cloth*=.59;
   if(width>.477&&width<.493)cloth=vec3(.7,.76,.79);
   if(y<.006 && below>-.016 && below<.32 && width<.116){
    float edge=.11-.372*below;
    if(abs(width-edge)<.006)cloth=trim;
    if(width<edge-.005){
     cloth=vec3(.84,.88,.91);
     if(width<.015+.055*below&&below>.036){
       cloth=vec3(.32,.013,.026);
       if(fract(22.*(below+.52*x))<.088)cloth=trim;
     }
     if(below<.105&&width>.012&&abs(width-.055)<.042-.25*below){
       cloth=vec3(.61,.68,.77);
     }
    }
   }
   if(y<0.&&z>1.2&&z<1.43){
    vec2 loc=vec2(x-.105,below-.175);
    float badge=max(abs(loc.x)+max(0.,loc.y-.005)*.91,abs(loc.y)*.82);
    if(badge<.036)cloth=trim;
    if(badge<.031)cloth=vec3(.019,.12,.16);
    if(badge<.028&&abs(abs(loc.x)-.011)<.009&&abs(loc.y-.3*abs(loc.x))<.012)cloth=vec3(.96,.89,.7);
   }
   if(straps>.5&&y<.01&&below>.015&&below<.43&&width<.205){
    float strap=abs(width-(.145+.028*pow(below/.43,2.)));
    if(strap<.021)cloth=strap<.017?vec3(.019,.023,.035):vec3(.04,.05,.064);
    if(strap<.023&&abs(below-.24)<.012)cloth=vec3(.21,.24,.25);
   }
   diffuseColor.rgb=cloth*fold*weave;
  }`)
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance=diffuseColor.rgb*.08*(1.-uNight*.85);')
 }
}

// Rounded satchels in the local frame of each animated spine, sharing their
// instance transformations with the matching student.
export function bags(model,body,pose){
 const parts=[]
 const edge=new T.MeshStandardMaterial({color:0x202631,roughness:.65})
 const cloth=new T.MeshStandardMaterial({roughness:.84})
 const colors=[0x653648,0x2c4848,0x34476b,0x543437,0x455165,0x1e3440]
 const part=(geo,material)=>{
  const inst=new T.InstancedMesh(geo,material,body.count)
  for(let i=0;i<body.count;i++){

   if(material===cloth)inst.setColorAt(i,new T.Color(colors[(i+pose)%colors.length]))
  }
  inst.castShadow=inst.receiveShadow=true
  inst.frustumCulled=false;parts.push(inst);model.add(inst)
 }
 function pocket(w,h,d,bevel,offset,height,material){
  const path=new T.Shape()
  path.moveTo(-w/2,-h/2);path.lineTo(w/2,-h/2);path.lineTo(w/2,h/2);path.lineTo(-w/2,h/2);path.closePath()
  const geo=new T.ExtrudeGeometry(path,{depth:d,bevelSegments:4,bevelThickness:bevel,bevelSize:bevel})
  geo.rotateX(-Math.PI/2);geo.translate(0,offset-d/2,height);part(geo,material)
 }
 pocket(.232,.321,.066,.046,0,0,cloth)
 pocket(.234,.323,.005,.046,.018,0,edge)
 pocket(.205,.115,.03,.027,.09,-.086,cloth)
 part(new T.BoxGeometry(.194,.015,.015).translate(0,.133,-.041),edge)
 part(new T.BoxGeometry(.081,.014,.03).translate(0,.079,.094),new T.MeshStandardMaterial({color:0xcbac77}))
 const handle=new T.TorusGeometry(.048,.011,6,14,Math.PI)
 handle.rotateX(Math.PI/2);handle.translate(0,0,.19);part(handle,edge)
 for(const side of [-1,1]){
  const line=new T.CatmullRomCurve3([[.086,0,.16],[.112,-.08,.207],[.135,-.149,.22],[.14,-.20,.182],[.12,-.21,.1]].map(([x,y,z])=>new T.Vector3(x*side,y,z)))
  const strap=new T.TubeGeometry(line,12,.021,6)
  part(strap,edge)
 }
 return parts
}
