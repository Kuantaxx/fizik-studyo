import { getMachineFinishTexture } from './machine_pbr.js';
// Local coordinates throughout. Geometry and finishes are owned by the viewport,
// so switching experiments releases the whole set, including the texture maps.
import { milledBox } from './studio_finish.js';

export const steel=0xa3b6c7, brass=0xd49b4b, ink=0x192631, enamel=0xebece4,
  copper=0xb65b34, rubber=0x222328, aqua=0x11a6c5;
export const sides=[-1,1];
export const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i,i*2*Math.PI/n));
export function fabrication(vp){
  const T=vp.THREE, cache=new Map(), track=o=>vp.track(o);
  function reuse(key,fn){
    if(!cache.has(key)) cache.set(key,track(fn()));
    return cache.get(key);
  }
  function finish(color,opacity=1){
    if(color.isMaterial)return color;
    const metal=[steel,brass,copper].includes(color);
    return reuse('m'+color+'/'+opacity,()=>{
      const kind=color===steel?'brushed':metal?'turned':color===enamel?'smudge':color===ink?'cast':null;
      const map=kind&&opacity===1?getMachineFinishTexture(T,kind):null;
      return new T.MeshStandardMaterial({
        color,metalness:metal?.85:color===ink?.32:.13,
        // Roughness maps have a mid-grey mean. Retain the specified
        // finish when procedural textures are unavailable.
        roughness:(metal?.245:color===rubber?.89:color===enamel?.232:.37)*(map?1.83:1),
        roughnessMap:map,bumpMap:metal||color===ink?map:null,bumpScale:metal?.0022:.003,
        envMapIntensity:metal?1.26:1,
        transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide
      });
    });
  }
  function place(p,obj,x=0,y=0,z=0){
    obj.position.set(x,y,z);p.add(obj);return obj;
  }
  const group=(p,...pos)=>place(p,new T.Group(),...pos);
  function mesh(p,m,g,...pos){
    const o=place(p,new T.Mesh(g,finish(m)),...pos);
    o.castShadow=!o.material.transparent;o.receiveShadow=true;return o;
  }
  function box(p,m,x,y,z,w,h,d){
    const geo=reuse('b'+[w,h,d],()=>milledBox(T,w,h,d,Math.min(.032,Math.min(w,h,d)*.22)));
    return mesh(p,m,geo,x,y,z);
  }
  function orient(o,axis,ring=false){
    if(axis==='x')o.rotation[ring?'y':'z']=Math.PI/2;
    if(axis===(ring?'y':'z'))o.rotation.x=Math.PI/2;
    return o;
  }
  function cyl(p,m,x,y,z,r,h,axis='y',top=r,n=32){
    return orient(mesh(p,m,reuse('c'+[r,h,top,n],()=>new T.CylinderGeometry(top,r,h,n)),x,y,z),axis);
  }
  function hoop(p,m,x,y,z,r,t,axis='z',arc=2*Math.PI){
    return orient(mesh(p,m,reuse('t'+[r,t,arc],()=>new T.TorusGeometry(r,t,8,48,arc)),x,y,z),axis,true);
  }
  function pipe(p,m,r,...points){
    const path=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
    return mesh(p,m,track(new T.TubeGeometry(path,points.length*5,r,8,false)));
  }
  function ellipsoid(p,m,x,y,z,w,h=w,d=w){
    const o=mesh(p,m,reuse('s',()=>new T.SphereGeometry(1,36,24)),x,y,z);
    o.scale.set(w,h,d);return o;
  }
  function flange(p,x,y,z,r,axis='z'){
    const g=orient(group(p,x,y,z),axis,true);
    hoop(g,steel,0,0,0,r,r*.09);
    repeat(8,(_,a)=>cyl(g,brass,r*Math.cos(a),r*Math.sin(a),r*.084,r*.064,r*.075,'z',r*.064,6));
    return g;
  }
  // Seamless, seeded aggregate. Linear colour response is kept on the original
  // material, including state-dependent surface colour and lamp emission.
  function grain(m,contrast=.36,tile=4){
    if(!m?.isMeshStandardMaterial||m.map)return;
    m.map=reuse('grain'+[contrast,tile],()=>{
      let seed=131;const buf=new Uint8Array(256*256*4);
      for(let i=0;i<buf.length;i+=4){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        buf[i]=buf[i+1]=buf[i+2]=255*(1-contrast*seed/4294967296);buf[i+3]=255;
      }
      const t=new T.DataTexture(buf,256,256);t.wrapS=t.wrapT=T.RepeatWrapping;
      t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;
      t.repeat.set(tile,tile);t.needsUpdate=true;return t;
    });
    m.bumpMap=m.map;m.bumpScale=.006;m.needsUpdate=true;
  }
  return {T,track,group,mesh,finish,box,cyl,hoop,pipe,ellipsoid,flange,grain};
}

// Coachwork lofted from transverse sections. The running gear retains its
// simulation-driven wheel rotations. X is longitudinal, Y is height.
export function coachwork(shop,parent,L,paint,cutaway=false){
  const {group,T,track,mesh,box,pipe,finish,ellipsoid,cyl,hoop}=shop;
  const g=group(parent);g.scale.setScalar(L);g.name='Touring · monocoque';
  // Stations run from the tail to the front bumper. Cross-section pairs are
  // signed half-width and normalised height. Roof and glass share vertices
  // at the exact seam, so a grazing view cannot expose a detached roof cap.
  function loft(stations,profile,material,roof){
    const v=[],uv=[],indices=[],cap=[];
    const shape=profile.concat(profile.slice(1,-1).reverse().map(([z,y])=>[-z,y]));
    const n=shape.length;
    const samples=[];
    for(let j=0;j<stations.length-1;j++){
      const a=stations[j],b=stations[j+1],p=stations[Math.max(0,j-1)],q=stations[Math.min(j+2,stations.length-1)];
      // Monotone cubic interpolation, with no overshoot at section extrema.
      const slope=(l,m,r,k)=>{
        const u=(m[k]-l[k])/(m[0]-l[0]),w=(r[k]-m[k])/(r[0]-m[0]);
        return u*w>0?2*u*w/(u+w):0;
      };
      const dx=b[0]-a[0];
      for(let k=0;k<4;k++){
        const t=k*.25,s=1-t;
        samples.push(a.map((f,i)=>i===0?f+t*dx:
          f*s*s*(1+2*t)+b[i]*t*t*(1+2*s)+dx*t*s*(s*slope(p,a,b,i)-t*slope(a,b,q,i))));
      }
    }
    samples.push(stations.at(-1));
    samples.forEach(([x,base,top,width],j)=>{
      shape.forEach(([z,h],i)=>{
        v.push(x,base+(top-base)*h,z*width);
        uv.push(x+.5,i/n);
        if(j){
          const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
          const side=roof&&x>-.207&&x<=.067&&shape[i][1]>=.853&&shape[(i+1)%n][1]>=.853;
          (side?cap:indices).push(a,a+n,b,b,a+n,b+n);
        }
      });
    });
    const geo=track(new T.BufferGeometry());
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices.concat(cap));geo.computeVertexNormals();
    const skin=mesh(g,material,geo);
    if(cap.length){
      geo.addGroup(0,indices.length,0);geo.addGroup(indices.length,cap.length,1);
      skin.material=[material,roof];
      skin.castShadow=!cutaway;
    }
    return skin;
  }
  const coat=paint.isMaterial?paint:track(new (T.MeshPhysicalMaterial||T.MeshStandardMaterial)({
    color:paint,roughness:.19,metalness:.52,transparent:cutaway,opacity:cutaway?.24:1,depthWrite:!cutaway
  }));
  if(coat.isMeshPhysicalMaterial){coat.clearcoat=.91;coat.clearcoatRoughness=.105;}
  const glazing=finish(0x132838,cutaway?.23:1);
  glazing.roughness=.102;glazing.metalness=.67;glazing.envMapIntensity=1.34;
  loft([[-.5,.116,.121,0],[-.494,.089,.158,.132],[-.477,.074,.193,.182],
        [-.426,.062,.211,.203],[-.328,.061,.226,.213],[-.259,.057,.227,.212],
        [-.153,.054,.222,.201],[.021,.055,.217,.198],[.161,.056,.213,.2],
        [.252,.058,.211,.21],[.315,.06,.209,.213],[.376,.061,.196,.208],
        [.438,.065,.18,.196],[.474,.071,.16,.181],[.496,.085,.138,.136],[.5,.101,.121,0]],
       [[0,0],[.64,0],[.893,.022],[.952,.064],[.974,.154],[.968,.29],[.994,.563],[1,.672],
        [.995,.74],[.972,.821],[.91,.905],[.81,.945],[.656,.963],[.408,.99],[0,1]],coat);
  loft([[-.392,.201,.208,0],[-.362,.202,.225,.15],[-.321,.207,.246,.174],[-.26,.21,.285,.178],
        [-.206,.211,.316,.18],[-.152,.211,.33,.18],[-.083,.21,.336,.18],[.002,.209,.333,.178],
        [.066,.206,.321,.175],[.117,.204,.294,.17],[.168,.201,.256,.168],[.22,.2,.216,.163],[.237,.201,.204,0]],
       [[0,0],[.76,0],[.978,.012],[1,.062],[.997,.156],[.968,.355],[.929,.543],[.878,.742],
        [.827,.853],[.775,.916],[.702,.955],[.592,.975],[.325,.996],[0,1]],glazing,coat);
  for(const d of sides){
    pipe(g,coat,.007,[-.356,.217,d*.151],[-.26,.276,d*.143],[-.193,.309,d*.14],[-.112,.328,d*.129],[.044,.319,d*.134],[.111,.287,d*.139],[.211,.208,d*.159]);
    pipe(g,steel,.0025,[-.348,.221,d*.168],[-.173,.219,d*.182],[.067,.213,d*.175],[.207,.208,d*.164]);
    pipe(g,ink,.009,[-.055,.212,d*.179],[-.057,.26,d*.172],[-.069,.319,d*.142]);
    pipe(g,coat,.014,[-.335,.22,d*.17],[-.274,.249,d*.162],[-.201,.309,d*.14]);
    box(g,rubber,0,.064,d*.196,.371,.02,.02);
    // Wraparound lamp fascia follows the shoulder instead of a protruding cuboid.
    const lens=group(g,.463,.143,d*.146);
    lens.rotation.y=-.55*d;
    lens.rotation.z=.174;
    ellipsoid(lens,ink,0,0,0,.022,.018,.064);
    ellipsoid(lens,glazing,.005,.001,0,.021,.015,.06);
    for(const z of [-.021,.016]){
      cyl(lens,steel,.025,0,z,.01,.005,'x');
      cyl(lens,0xecffff,.028,0,z,.007,.003,'x');
    }
    pipe(lens,0xe6f9ff,.0027,[.019,.006,-.042],[.024,.012,-.01],[.022,.012,.029],[.014,.007,.052]);
    pipe(g,0xa21119,.011,[-.49,.151,d*.055],[-.488,.153,d*.144],[-.469,.156,d*.18],[-.432,.167,d*.198]);
    pipe(g,0xff5435,.003,[-.497,.154,d*.061],[-.496,.156,d*.144],[-.476,.158,d*.183],[-.439,.167,d*.201]);
    const radius=cutaway?.084:.145/1.58;
    for(const x of cutaway?[-.26,.267]:[-.45/1.58,.46/1.58]){
      hoop(g,ink,x,radius,d*.205,radius+.012,.009,'z',Math.PI);
      hoop(g,coat,x,radius,d*.201,radius+.019,.006,'z',Math.PI);
    }
    box(g,steel,-.14,.191,d*.199,.044,.006,.008);
    box(g,steel,.056,.19,d*.199,.044,.006,.008);
    pipe(g,ink,.002,[-.174,.21,d*.19],[-.162,.087,d*.204],[.157,.087,d*.204],[.193,.206,d*.19]);
    pipe(g,steel,.003,[-.171,.073,d*.209],[.161,.073,d*.209]);
    pipe(g,ink,.002,[.226,.211,d*.122],[.326,.205,d*.124],[.406,.185,d*.119],[.468,.154,d*.087]);
  }
  const grille=group(g,.498,.103,0);
  ellipsoid(grille,ink,0,0,0,.013,.029,.121);
  for(let i=-2;i<=2;i++){
    const h=i*.009,w=.111*Math.sqrt(1-(h/.028)**2);
    pipe(grille,i===2?steel:0x394753,.0024,[.004,h,-w],[.012,h,-w*.43],[.014,h,0],[.012,h,w*.43],[.004,h,w]);
  }
  cyl(grille,steel,.014,.014,0,.012,.005,'x');
  cyl(grille,ink,.017,.014,0,.009,.003,'x');
  if(cutaway){
    repeat(10,i=>box(g,aqua,(i-4.5)*.036,.103,0,.031,.063,.36));
    cyl(g,copper,.277,.134,0,.067,.298,'z');
    for(const x of [-.26,.267])for(const z of [-.195,.195]){
      cyl(g,rubber,x,.084,z,.084,.074,'z');
      cyl(g,steel,x,.084,z,.058,.077,'z');
      repeat(5,(_,a)=>box(g,ink,x+.032*Math.cos(a),.084+.032*Math.sin(a),z*1.204,.037,.011,.006).rotation.z=a);
    }
  }
  return g;
}
