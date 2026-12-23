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
  part(new T.CylinderGeometry(.838,.84,.018,128),0x397662,0,.119,0);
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
  box(blue,0,-.275,0,.85,.19,.54);
  box(ink,0,-.392,0,.74,.055,.48);
  box(0x24516d,0,-.036,0,.825,.29,.505);
  box(steel,0,.118,0,.92,.052,.57);
  box(blue,0,.153,0,.82,.024,.48);
  for(const d of [-1,1]){
    box(ink,d*.41,-.04,0,.04,.31,.53);
    box(ink,d*.424,-.04,0,.025,.31,.028);
    box(steel,0,-.197,d*.273,.86,.025,.014);
    box(0xffba28,0,-.242,d*.273,.86,.043,.014);
    for(const x of [-.17,0,.17])box(ink,x,-.13,d*.266,.021,.46,.022);
    const x=.147*d,y=.483+x*.5/5.1;
    box(ink,x/2,.309,0,.036,.342,.066).rotation.z=-d*.43;
    for(const [r,z,color] of [[.068,0,ink],[.047,.05,steel],[.02,.068,blue]])
      part(new T.CylinderGeometry(r,r,.095-1.1*z,24),color,x,y,z).rotation.x=Math.PI/2;
  }
  box(steel,0,.483,-.061,.38,.05,.022).rotation.z=Math.atan(.5/5.1);
}

export function airframe(vp,plane,jet=false){
  const {T,part,box}=parts(vp,plane);
  const wing=new T.Group();
  plane.add(wing);
  const accent=jet?0xeb623a:0x0089bb;
  const hull=part(new T.SphereGeometry(1,40,20),0xf3f6fa,.024,0,0);
  hull.scale.set(.54,.079,.081);
  part(new T.SphereGeometry(1,32,16),0x163c57,.234,.054,0).scale.set(.16,.063,.063);
  const span=jet?.46:.66;
  for(const d of [-1,1]){
    const foil=new T.Shape();
    foil.moveTo(-.16,0);foil.lineTo(.16,0);
    foil.lineTo(jet?-.22:.04,span);foil.lineTo(jet?-.31:-.1,span);foil.closePath();
    const surface=part(new T.ExtrudeGeometry(foil,{depth:.022,bevelEnabled:false}),accent,0,.011*d,0,wing);
    surface.rotation.x=d*Math.PI/2;
    box(0xf4e8cd,jet?-.265:-.03,0,d*span,jet?.092:.14,.03,.034,wing);
    if(jet) {
      const pod=part(new T.CylinderGeometry(.05,.044,.34,24),0x3d5166,-.16,-.033,d*.11);
      pod.rotation.z=Math.PI/2;
    }
  }
  box(0xffb41b,-.412,.062,0,.138,.022,.4);
  box(accent,-.401,.113,0,.112,.186,.025).rotation.z=.37;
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
