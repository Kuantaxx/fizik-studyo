// Sample neighboring surfaces in view space so the contact shading follows the camera.
export function createPass(T,renderer,camera){
 const target=new T.WebGLRenderTarget(1,1,{samples:4})
 target.depthTexture=new T.DepthTexture(1,1)
 const pass=new T.Scene(),quadCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const size=new T.Vector2()
 const taps={value:18}
 const tapsByLevel=[18,14,10]
 const shader=new T.ShaderMaterial({
 uniforms:{taps,colorMap:{value:target.texture},depthMap:{value:target.depthTexture},
 invProj:{value:camera.projectionMatrixInverse},size:{value:size}},
 vertexShader:`varying vec2 v;
 void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 v;
 uniform sampler2D colorMap,depthMap;
 uniform vec2 size;
 uniform int taps;
 uniform mat4 invProj;
 vec3 point(vec2 u){
 vec4 p=invProj*vec4(u*2.-1.,texture2D(depthMap,u).r*2.-1.,1.);
 return p.xyz/p.w;
 }
 void main(){
 vec3 p=point(v);
 vec2 px=1./size;
 vec3 dx=point(v+vec2(px.x,0))-p,dx2=p-point(v-vec2(px.x,0));
 vec3 dy=point(v+vec2(0,px.y))-p,dy2=p-point(v-vec2(0,px.y));
 vec3 normal=normalize(cross(abs(dx.z)<abs(dx2.z)?dx:dx2,abs(dy.z)<abs(dy2.z)?dy:dy2));
 float ao=0.;
 float a=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec2 dir=vec2(cos(a),sin(a));
 float radius=clamp(4.8*size.y/(-p.z*2.*invProj[1][1]),4.,46.);
 for(int i=0;i<18;i++){
 if(i>=taps)break;
 float f=(float(i)+.5)/float(taps);
 vec3 d=point(v+dir*px*(1.5+f*f*radius))-p;
 float len=length(d);
 ao+=max(0.,dot(normal,d)/max(.001,len)-.06)*(1.-smoothstep(.3,6.,len));
 dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
 }
 vec3 color=texture2D(colorMap,v).rgb;
 color*=max(.32,1.-ao*.119*(18./float(taps)));
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
 })
 pass.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
 return (scene,level)=>{
 if(taps.value!==tapsByLevel[level]||!renderer.domElement.dataset.aoSamples){
  taps.value=tapsByLevel[level]
  renderer.domElement.dataset.aoSamples=String(taps.value)
 }
 renderer.getDrawingBufferSize(size)
 target.setSize(size.x,size.y)
 renderer.setRenderTarget(target)
 renderer.render(scene,camera)
 renderer.setRenderTarget(null)
 renderer.render(pass,quadCam)
 }
}
