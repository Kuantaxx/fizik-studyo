// Both levels use exactly the same landmarks and blend weights. Coordinates are
// metres in the original Z-up bind frame, before the captured poses are applied.
import {campusEnv} from './materials.js'
const T=window.THREE
export function sculpt(head,id){
 const a=head.attributes.position.data.array
 const female=id%2,eye=female?1.6127:1.6862,front=female?-.045:-.112
 const bell=x=>Math.exp(-x*x)
 for(let i=0;i<a.length;i+=19){
  const x=Math.abs(a[i]),z=a[i+2]-eye
  const mask=T.MathUtils.smoothstep(front-a[i+1],-.057,-.014)
  const jaw=mask*bell((z+.085)/.043)
  const cheek=mask*bell((z+.029)/.022)*bell((x-.044)/.022)
  const nose=mask*bell((z+.032)/.016)*bell(x/.017)
  a[i]*=1+(.014+.002*id)*cheek+(female?.028:.066)*jaw-.036*nose
  a[i+1]+=(female?.001:.0022)*jaw-.0012*cheek+.0016*nose
  a[i+2]+=jaw*(female?.0026:.0039)
 }
}
// Split shared edges on a smooth surface using both endpoint tangent planes.
// UV islands, hard corners and the four strongest skin influences are retained.
function split({vertices,triangles}){
 const edges=new Map(),verts=new Float32Array(vertices.length+triangles.length*19)
 verts.set(vertices)
 const indices=new Uint32Array(4*triangles.length)
 let n=vertices.length/19
 function mid(a,b){
  const key=Math.min(a,b)*65536+Math.max(a,b)
  if(edges.has(key))return edges.get(key)
  const index=n++,p=index*19
  edges.set(key,index)
  a*=19;b*=19
  for(let k=0;k<11;k++)verts[p+k]=(vertices[a+k]+vertices[b+k])*.5
  const len=Math.hypot(verts[p+3],verts[p+4],verts[p+5])
  let delta=0
  for(let k=0;k<3;k++){
   verts[p+3+k]/=len||1
   delta+=(vertices[b+k]-vertices[a+k])*(vertices[b+k+3]-vertices[a+k+3])
  }
  // Limit overshoot around nostrils, mouth corners and eyelids.
  if(len>.79)for(let k=0;k<3;k++)verts[p+k]+=verts[p+3+k]*T.MathUtils.clamp(delta*.115,-.0014,.0014)
  const weights=new Map()
  for(const v of [a,b])for(let k=0;k<4;k++){
   const joint=vertices[v+11+k],w=vertices[v+15+k]
   if(w)weights.set(joint,(weights.get(joint)||0)+w)
  }
  const best=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4)
  const sum=best.reduce((s,p)=>s+p[1],0)||1
  best.forEach(([joint,w],k)=>{verts[p+11+k]=joint;verts[p+15+k]=w/sum})
  return index
 }
 for(let i=0;i<triangles.length;i+=3){
  const a=triangles[i],b=triangles[i+1],c=triangles[i+2]
  const d=mid(a,b),e=mid(b,c),f=mid(c,a)
  indices.set([a,d,f,b,e,d,c,f,e,d,e,f],4*i)
 }
 return {vertices:verts.slice(0,n*19),triangles:indices}
}
export function closeHead(head){
 const {vertices,triangles}=split({vertices:head.attributes.position.data.array,triangles:head.index.array})
 const geo=new T.BufferGeometry(),data=new T.InterleavedBuffer(vertices,19)
 for(const [name,a] of Object.entries(head.attributes))geo.setAttribute(name,new T.InterleavedBufferAttribute(data,a.itemSize,a.offset))
 geo.setIndex(new T.BufferAttribute(triangles,1))
 return geo
}
// Detail is tied to head space, so pores, colour and eye highlights remain
// stable when the camera or the character moves.
export function complexion(s,id){
 const female=id%2
 s.uniforms.uNight=campusEnv.night
 s.vertexShader='varying vec3 facePoint; varying vec2 corneaView; varying float variation;\n'+s.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  facePoint=position-vec3(0.,${female?'-.0454,1.6127':'-.1127,1.6862'});
  mat4 localView=modelViewMatrix*instanceMatrix*pose;
  vec3 sight=normalize(-(localView*vec4(position,1.)).xyz);
  corneaView=vec2(dot(sight,normalize(localView[0].xyz)),dot(sight,normalize(localView[2].xyz)));
  variation=fract(float(ROW_ID)*.618034+.17);
 `)
 s.fragmentShader=`
 varying vec3 facePoint;
 varying vec2 corneaView;
 varying float variation;
 float grain(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float softNoise(vec2 p){
  vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
  return mix(mix(grain(a),grain(a+vec2(1,0)),b.x),
             mix(grain(a+vec2(0,1)),grain(a+1.),b.x),b.y);
 }
 float falloff(vec2 p){return exp(-dot(p,p));}
 uniform float uNight;
 `+s.fragmentShader.replace('#include <map_fragment>',`
  #include <map_fragment>
  vec3 albedo=diffuseColor.rgb;
  vec2 face=vec2(abs(facePoint.x),facePoint.z);
  float front=1.-smoothstep(.016,.055,facePoint.y);
  vec2 iris=(vMapUv-vec2(.2631,.06757))/.0168;
  float radius=length(iris);
  bool eyeSurface=radius<3.51&&abs(face.y)<.025&&face.x<.055;
  float skinArea=front*smoothstep(.026,.144,albedo.r)*smoothstep(.004,.081,albedo.r-albedo.b);
  float pores=0.;
  float lip=falloff((face-vec2(.0,-.064))/vec2(.019,.007));
  if(eyeSurface){
   float theta=atan(iris.y,iris.x);
   float fibres=softNoise(vec2(theta*45.,radius*4.))+.45*softNoise(vec2(theta*73.,radius*8.));
   vec3 pigment=mix(vec3(.065,.028,.012),vec3(.128,.086,.041),variation);
   pigment=mix(pigment,vec3(.047,.084,.081),smoothstep(.78,1.,variation));
   vec3 color=pigment*(.44+fibres)*(.67+.46*radius);
   color*=1.-.77*smoothstep(.81,.97,radius);
   color=mix(vec3(.003,.002,.003),color,smoothstep(.36,.46,radius));
   vec3 white=mix(vec3(.39,.36,.329),clamp(albedo,vec3(.14),vec3(.78)),.28);
   color=mix(color,white,smoothstep(.98,1.07,radius));
   color*=1.-.55*smoothstep(.28,1.27,iris.y+.23*abs(iris.x));
   diffuseColor.rgb=color;
  }else if(vMapUv.x<.197&&vMapUv.y<.291){
   // Scattered light reaches the teeth even when the lips shadow the mouth.
   diffuseColor.rgb=albedo*1.16;
  }else{
   vec2 coord=facePoint.xz+facePoint.yy*vec2(.39,.18)+variation;
   float fine=1.-smoothstep(.00048,.0016,length(fwidth(coord)));
   pores=(softNoise(coord*1830.)-.5)*fine;
   float warmth=softNoise(coord*112.)-.5;
   float cheek=falloff((face-vec2(.044,-.028))/vec2(.023,.019));
   float nose=falloff((face-vec2(0.,-.035))/vec2(.018,.013));
   vec3 base=mix(albedo,texture2D(map,vMapUv,2.35).rgb,.22);
   base*=mix(vec3(.94,.92,.91),vec3(1.12,1.08,1.04),variation);
   base*=1.+.18*pores+.064*warmth;
   base*=vec3(1.05,1.035,1.04)+vec3(.105,-.077,-.058)*(cheek+.45*nose+.88*lip);
   float spot=smoothstep(.734,.94,softNoise(coord*670.))*fine*(cheek+nose);
   base*=1.-spot*(.145+.25*variation);
   diffuseColor.rgb=mix(albedo,base,skinArea);
  }
 `).replace('#include <roughnessmap_fragment>',`
  #include <roughnessmap_fragment>
  roughnessFactor=eyeSurface?.22:mix(.7,.556-.085*lip+.08*pores,skinArea);
 `).replace('#include <emissivemap_fragment>',`
  float nightDim=1.-uNight*.85;
  totalEmissiveRadiance=diffuseColor.rgb*(eyeSurface?.14:.127)*nightDim;
  if(vMapUv.x<.197&&vMapUv.y<.291)totalEmissiveRadiance+=diffuseColor.rgb*.21*nightDim;
  if(eyeSurface){
   vec2 sky=iris+vec2(.31,-.38)-corneaView*.55;
   totalEmissiveRadiance+=vec3(.83,.91,1.)*(.95*falloff(sky/.109)+.11*falloff(sky/vec2(.44,.15)))*nightDim;
  }else{
   float rim=1.-max(0.,dot(normal,normalize(vViewPosition)));
   totalEmissiveRadiance+=skinArea*vec3(.039,.012,.008)*(.34+rim*rim)*nightDim;
  }
 `)
}
