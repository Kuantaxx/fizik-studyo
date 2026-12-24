import {fabrication} from './studio_fabrication.js';
import {gondolaBody,flightBody,objectTools} from './studio_objects.js';
import { customMat } from './rigs3d_helpers.js';

function parts(vp,root) {
  const T=vp.THREE, palette=new Map();
  function part(geometry,color,x,y,z,parent=root) {
    if(!palette.has(color)) palette.set(color,customMat(vp,{color,roughness:.32,metalness:.24}));
    const o=new T.Mesh(vp.track(geometry),palette.get(color));
    o.position.set(x,y,z);
    o.castShadow=o.receiveShadow=true;
    parent.add(o);
    return o;
  }
  const box=(color,x,y,z,w,h,d,parent)=>part(new T.BoxGeometry(w,h,d),color,x,y,z,parent);
  return {T,part,box};
}

export function drivingCircuit(vp,track) {
  const {T,part}=parts(vp,track);
  part(new T.CylinderGeometry(1.16,1.17,.11,128),0x273647,0,.06,0);
  part(new T.CylinderGeometry(.838,.84,.018,128),0x397662,0,.119,0).name='infield';
  // Batch the kerbs and broken white line into one road marking mesh.
  const pos=[],colors=[];
  function stripe(a,b,r,R,c) {
    const color=new T.Color(c);
    for(const [t,d] of [[a,r],[b,r],[b,R],[a,r],[b,R],[a,R]]){
      pos.push(d*Math.cos(t),.12,d*Math.sin(t));
      colors.push(color.r,color.g,color.b);
    }
  }
  const step=Math.PI/48;
  for(let i=0;i<96;i++){
    const c=i%4<2?0xf7f3df:0xe34438;
    stripe(i*step,(i+1)*step,.84,.88,c);
    stripe(i*step,(i+1)*step,1.115,1.15,c);
    if(i%2===0)stripe(i*step,(i+1)*step,.994,1.006,0xffffff);
  }
  const geo=vp.track(new T.BufferGeometry());
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  track.add(new T.Mesh(geo,vp.track(new T.MeshStandardMaterial({vertexColors:true}))));
}

export function cableCabin(vp,cabin) {
  const {T,part,box}=parts(vp,cabin);
  const blue=0x067ab9, steel=0xb7cddd, ink=0x102638;
  gondolaBody(vp,cabin);
  for(const d of [-1,1]){
    const x=.147*d,y=.483+x*.5/5.1;
    box(ink,x/2,.309,0,.036,.342,.066).rotation.z=-d*.43;
    for(const [r,z,color] of [[.068,0,ink],[.047,.05,steel],[.02,.068,blue]])
      part(new T.CylinderGeometry(r,r,.095-1.1*z,24),color,x,y,z).rotation.x=Math.PI/2;
  }
  box(steel,0,.483,-.061,.38,.05,.022).rotation.z=Math.atan(.5/5.1);
}

export function airframe(vp,plane,jet=false){
  const {T,part}=parts(vp,plane);
  const wing=new T.Group();
  plane.add(wing);
  flightBody(vp,plane,jet);
  // Loft each flying surface from sections. Cosine spacing resolves the
  // leading edge and the root-to-tip taper without faceted end plates.
  function foil(parent,stations,side,color,vertical=false){
    const points=[],triangles=[],n=64;
    stations.forEach(([span,front,back,height,thickness,camber],j)=>{
      for(let i=0;i<n;i++){
        const angle=i*2*Math.PI/n,u=(1-Math.cos(angle))/2;
        const thicknessAt=5*thickness*(.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1036*u**4);
        const y=height+4*camber*u*(1-u)+(i<n/2?1:-1)*thicknessAt;
        points.push(front+u*(back-front),vertical?span:y,vertical?y:span*side);
        if(!j)continue;
        const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
        triangles.push(a,b,a+n,b,b+n,a+n);
      }
    });
    const last=(stations.length-1)*n;
    for(let i=1;i<n-1;i++)triangles.push(last,last+i,last+i+1);
    // Cap normals face the outer end of the wing.
    if(vertical||side<0)triangles.reverse();
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setIndex(triangles);g.computeVertexNormals();
    return part(g,color,0,0,0,parent);
  }
  const accent=jet?0xcc3619:0x136f99;
  for(const d of [-1,1]){
    foil(wing,jet?[[0,.202,-.215,0,.059,.003],[.29,-.096,-.276,.006,.031,.002],[.445,-.213,-.31,.013,.019,0],[.464,-.24,-.289,.015,.01,0]]:
      [[0,.16,-.16,0,.049,.008],[.31,.115,-.125,.002,.031,.006],[.59,.058,-.099,.019,.018,.004],[.659,.03,-.084,.032,.012,.002],[.674,.009,-.061,.048,.006,0]],d,jet?0x7b92a3:0x168cbc);
    foil(plane,[[0,-.315,-.499,.06,.02,.002],[.174,-.39,-.497,.068,.011,0],[.205,-.446,-.479,.071,.004,0]],d,accent);
    if(jet){
      const t=objectTools(fabrication(vp));
      t.spun(plane,0x374654,-.16,-.042,d*.106,[[.034,-.18],[.05,-.141],[.06,-.029],[.054,.124],[.048,.167],[.039,.171],[.037,.135],[.031,-.179],[.034,-.18]],'x');
      for(const x of [-.315,-.042,.004])t.hoop(plane,0xa1b1bb,x,-.042,d*.106,x===-.042?.055:.048,.004,'x');
      t.cyl(plane,0x142633,-.033,-.042,d*.106,.043,.009,'x');
      t.cyl(plane,0xccdde4,-.017,-.042,d*.106,.014,.036,'x',.002);
    }
  }
  foil(plane,[[.01,-.285,-.5,0,.042,0],[.18,-.403,-.508,0,.018,0],[.22,-.44,-.504,0,.009,0],[.226,-.459,-.49,0,.005,0]],1,accent,true);
  return wing;
}

export function testBarrier(vp,root,barrier){
  const {box,T,part}=parts(vp,root);
  box(0xb5c5d2,0,.25,-1.14,11.45,.125,.06);
  for(let x=-5.5;x<=5.5;x++){
    box(0x344859,x,.155,-1.14,.08,.31,.09);
    box(0xffba21,x,.25,-1.1,.12,.078,.03);
  }
  for(const z of [-.56,.56]){
    box(0x172339,0,.048,z,.42,.095,.195,barrier);
    box(0xffefe5,0,.38,z,.19,.52,.14,barrier).rotation.x=.32;
  }
  for(const z of [-.2,.2])box(0xffefe5,0,.38,z,.19,.52,.14,barrier).rotation.x=.32;
  for(const z of [-.94,.94]){
    box(0x202736,0,.024,z,.23,.048,.23,barrier);
    part(new T.CylinderGeometry(.02,.099,.31,20),0xff5b13,0,.2,z,barrier);
    part(new T.CylinderGeometry(.051,.069,.067,20),0xfff7dc,0,.2,z,barrier);
  }
}
