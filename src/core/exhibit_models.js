import { fabrication } from './studio_fabrication.js';
import {objectTools} from './studio_objects.js';
// Tabletop teaching instruments. All geometry belongs to the viewport's resource pool.
import { clamp, fmt } from './math.js';
import { makeHelixSpring, addDialGauge } from './rigs3d_helpers.js';

const tau = Math.PI * 2;
const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i));

function deck(k, width=5.35, depth=2.35) {
  const {root,box,cyl,metal,ink,dark,brass} = k;
  for (const side of [-1,1]) {
    for (const end of [-1,1]) {
      const x=side*(width/2-.18), z=end*(depth/2-.18);
      cyl(root,dark,x,.045,z,.12,.09);
      cyl(root,brass,x,.196,z,.054,.024);
      box(root,dark,x,.209,z,.067,.005,.012);
    }
  }
  box(root,metal,0,.10,0,width,.06,depth);
  box(root,ink,0,.16,0,width-.04,.07,depth-.04);
  box(root,brass,0,.14,depth/2-.012,width-.16,.014,.014);
}

function turntable(k,parent,x,y,z,r) {
  const {cyl,ring,box,metal,ink,brass,ivory,group}=k;
  cyl(parent,metal,x,y-.05,z,r,.1);
  cyl(parent,ink,x,y,z,r*.975,.018);
  for (const f of [.75,.96]) ring(parent,brass,x,y+.012,z,r*f,.009,'y');
  repeat(48,i=>{
    const tick=group(parent,x,y+.013,z);
    tick.rotation.y=tau*i/48;
    box(tick,i%4 ? ivory : brass,r*.89,0,0,r*(i%4 ? .04 : .105),.009,.012);
  });
}

function cable(k,parent,points,color,r=.024) {
  const path=new k.T.CatmullRomCurve3(points.map(p=>new k.T.Vector3(...p)));
  return k.mesh(parent,k.vp.track(new k.T.TubeGeometry(path,36,r,8,false)),color,0,0,0);
}

// The two leaves rotate at their common upper hinge, inside a transparent bell.
export function electroscopeRig(k) {
  const {root,group,box,cyl,ring,ball,metal,brass,ink,glass,ivory,sim,amber,cyan,segment}=k;
  deck(k,4.8,2.5);
  const jar=group(root,.32,.2,0);
  cyl(jar,ink,0,.12,0,1.04,.24);
  ring(jar,brass,0,.21,0,.99,.035,'y');
  cyl(jar,glass,0,.99,0,.94,1.52);
  for(const y of [.27,1.75]) ring(jar,metal,0,y,0,.94,.037,'y');
  cyl(jar,ink,0,1.79,0,.96,.08);
  cyl(jar,ivory,0,1.88,0,.19,.14);
  cyl(jar,brass,0,1.73,0,.038,.86);
  ball(jar,brass,0,2.24,0,.235);
  cyl(jar,metal,0,1.3,0,.078,.18,'z');
  const leaves=[-1,1].map(side=>{
    const joint=group(jar,side*.012,1.3,side*.032);
    box(joint,brass,0,-.42,0,.063,.84,.045);
    box(joint,amber,0,-.42,.025,.035,.83,.008);
    return joint;
  });
  // The scale is behind the leaves so it cannot hide the demonstration.
  for(let i=-12;i<=12;i++){
    const tick=group(jar,0,1.3,-.23);
    tick.rotation.z=i*tau/72;
    box(tick,i%3?metal:ink,0,-.91,0,.016,i%3?.045:.1,.02);
  }
  const rod=group(root,0,2.44,0);
  const dielectric=cyl(rod,cyan,-.58,0,0,.092,1.16,'x');
  cyl(rod,ink,-1.26,0,0,.125,.42,'x');
  for(const x of [-1.47,-1.09,-.05]) cyl(rod,metal,x,0,0,.113,.032,'x');
  const wire=group(root);
  cable(k,wire,[[.53,2.44,0],[1.25,2.46,0],[1.77,1.9,0],[1.74,.38,.35]],0x127555,.035);
  cyl(wire,brass,1.74,.32,.35,.12,.25);
  for(let i=0;i<3;i++)segment(wire,metal,.025,[1.52+i*.05,.32-i*.05,.48],[1.96-i*.05,.32-i*.05,.48]);
  return {update(s){
    const {angleDeg}=sim.leafState(s);
    const angle=(s.leafAngle??angleDeg)*tau/360;
    leaves[0].rotation.z=-angle;
    leaves[1].rotation.z=angle;
    rod.position.x=.32-.235-(s.chargeMode==='dokunma'?0:s.distance*.054);
    dielectric.material=s.rodCharge<0?cyan:s.rodCharge>0?amber:ivory;
    wire.visible=s.chargeMode==='toprak';
    return ['Altın yapraklı elektroskop',fmt(s.rodCharge,1)+' nC    ·    '+fmt(angleDeg,1)+'°'];
  }};
}

export function capacitorRig(k){
  const {root,group,box,cyl,metal,ink,ivory,brass,cyan,amber,mat,rail,sim,segment}=k;
  deck(k,5.7,2.64);
  rail(root,.66,.32,.38,3.34,40);
  const plates=[-1,1].map(side=>{
    const g=group(root);
    box(g,ink,0,.42,0,.29,.16,1.25);
    cyl(g,ivory,0,.84,0,.07,.72);
    const plate=group(g,0,1.52,0);
    // Machined carrier, dielectric spacers and four corner stays.
    box(plate,metal,0,0,0,.074,1.42,1.42);
    for(const edge of [-1,1]){
      box(plate,brass,side*.065,.677*edge,0,.031,.029,1.38);
      box(plate,brass,side*.065,0,.677*edge,.031,1.38,.029);
      for(const z of [-.59,.59]){
        cyl(plate,ivory,side*.087,edge*.59,z,.064,.078,'x');
        cyl(plate,ink,side*.129,edge*.59,z,.028,.021,'x');
      }
    }
    repeat(5,i=>cyl(g,ivory,side*(.077+.031*i),1.52,0,.146-i*.012,.021,'x'));
    box(plate,side<0?amber:cyan,side*.045,0,0,.02,1.36,1.36);
    cyl(g,brass,side*.1,1.52,0,.066,.2,'x');
    cyl(g,metal,side*.347,.427,0,.049,.593,'x');
    repeat(9,i=>cyl(g,brass,side*(.197+i*.042),.427,0,.065,.017,'x'));
    cyl(g,ink,side*.628,.427,0,.158,.145,'x');
    for(const y of [-.59,.59])for(const z of [-.59,.59])
      cyl(plate,brass,side*.064,y,z,.031,.023,'x');
    const lead=segment(root,side<0?0xc33829:0x246fa5,.029);
    return {side,g,plate,lead};
  });
  const sheet=box(root,ivory,.66,1.52,0,1,1.39,1.39);
  const materials={cam:mat(0x68dbee,.40),kagit:ivory,seramik:mat(0xd0ab78)};
  const supply=group(root,-2.03,.2,.04);
  box(supply,ink,0,.55,0,1.14,1.1,1.36);
  box(supply,metal,0,.56,.692,1.05,.99,.038);
  const readout=k.label(supply,0,.8,.72,.89,.32,1,true);
  for(const side of [-1,1]){
    cyl(supply,side<0?0xc33829:0x246fa5,side*.32,.27,.75,.094,.14,'z');
    cable(k,root,[[-2.03+side*.32,.47,.85],[-2.03+side*.32,.32,1.03],[-1.31,.3,1.04],[.66+side*1.64,.34,1.05],[.66+side*1.64,1.52,0]],side<0?0xc33829:0x246fa5);
  }
  const arm=group(supply,-.27,1.19,0);
  for(const x of [-.27,.27])cyl(supply,brass,x,1.15,0,.075,.14);
  box(arm,brass,.27,0,0,.6,.055,.095);
  return {plates,supply,update(s){
    const info=sim.capInfo(s);
    const size=Math.sqrt(s.areaCm2/100);
    const gap=.11+.093*s.gapMm;
    for(const {side,g,plate,lead} of plates){
      g.position.x=.66+side*gap;
      plate.scale.set(1,size,size);
      lead.setEnds([g.position.x+side*.2,1.52,0],[.66+side*1.64,1.52,0]);
    }
    sheet.visible=s.dielectric!=='hava';
    sheet.material=materials[s.dielectric]||ivory;
    sheet.scale.set(2*gap-.08,size,size);
    arm.rotation.z=s.swMode==='desarj'?.65:0;
    readout.write(fmt(s.vCap,2)+' V');
    return ['Paralel levhalı sığaç',fmt(info.C_pF,1)+' pF   ·   '+fmt(s.gapMm,1)+' mm'];
  }};
}

export function bhhRig(k){
  const {root,group,box,cyl,ring,ball,brass,metal,cyan,ink,amber,segment,sim,vp}=k;
  deck(k);
  const x=-1.02, y=1.43;
  for(const post of [-2.13,0]){
    cyl(root,metal,post,1.45,0,.055,2.5);
    cyl(root,ink,post,.32,0,.19,.25);
  }
  box(root,ink,x,2.7,0,2.48,.15,.38);
  cyl(root,brass,x,2.6,0,.13,.12);
  const spring=makeHelixSpring(vp,11,.186,.026);
  root.add(spring);
  const mass=group(root,x,y,0);
  cyl(mass,cyan,0,0,0,.255,.39);
  for(const h of [-.20,.20])cyl(mass,brass,0,h,0,.267,.054);
  box(mass,amber,0,0,.255,.43,.025,.03);
  const disk=group(root,1.28,y,0);
  cyl(root,metal,1.28,.7,-.32,.078,.99);
  cyl(root,ink,1.28,.27,-.32,.34,.15);
  cyl(disk,ink,0,0,-.17,.99,.15,'z');
  for(const r of [.22,.48,.74,.98])ring(disk,metal,0,0,-.08,r,.012);
  const arm=segment(disk,brass,.038);
  const peg=ball(disk,amber,0,0,.08,.094);
  cyl(disk,metal,0,0,0,.085,.18,'z');
  const line=segment(root,cyan,.012);
  return {update(s){
    const p=sim.shmParams(s), a=p.A*4.15;
    const dy=a*Math.cos(s.phase), dx=a*Math.sin(s.phase);
    mass.position.y=y+dy;
    const end=y+dy+.22;
    spring.position.set(x,(end+2.56)/2,0);
    spring.scale.y=2.56-end;
    peg.position.set(dx,dy,.08);
    arm.setEnds([0,0,.04],[dx,dy,.08]);
    line.setEnds([x,y+dy,.27],[1.28+dx,y+dy,.08]);
    return ['Basit harmonik hareket',fmt(s.ampCm,0)+' cm   ·   '+fmt(p.omega,2)+' rad/s'];
  }};
}

// No numerical readout is parsed back from a translated label.
export function thermalExpansion(k){
  const {root,group,box,cyl,ball,ring,segment,metal,brass,amber,cyan,glass,ink,ivory,dark,rail,vp}=k;
  deck(k);
  const bar=group(root),sphere=group(root),lake=group(root);
  rail(bar,0,.3,.65,4.65,60);
  const materials={aluminyum:metal,pirinc:brass,celik:dark,cam:glass};
  const rod=segment(bar,metal,.093);
  const clampPost=group(bar);
  box(clampPost,ink,0,.72,0,.28,1.1,.62);
  cyl(clampPost,brass,0,1.29,0,.11,.12);
  cyl(clampPost,metal,0,1.08,0,.165,.33,'x');
  box(bar,dark,-.34,.36,0,2.55,.23,.53);
  const flames=repeat(7,i=>{
    const x=-1.42+i*.36;
    cyl(bar,brass,x,.54,0,.092,.14);
    return cyl(bar,cyan,x,.77,0,.08,.33,'y',.005);
  });
  // A common manifold feeds the individual burner heads.
  cyl(bar,dark,-.34,.48,0,.062,2.59,'x');
  for(let i=0;i<7;i++){
    const x=-1.42+i*.36;
    ring(bar,metal,x,.612,0,.087,.016,'y');
    for(let j=0;j<4;j++)cyl(bar,ink,x,.54,-.081+.051*j,.012,.175,'x');
  }
  const gauge=addDialGauge(vp,bar,1.74,1.08,.08,.54);
  cyl(bar,metal,1.74,.46,0,.072,.56);
  cyl(bar,dark,1.74,.27,0,.31,.15);
  const plunger=segment(bar,brass,.047);
  cyl(sphere,ink,-1.35,.29,0,.44,.18);
  cyl(sphere,metal,-1.35,1.46,0,.063,2.28);
  for(const h of [1.26,2.59])cyl(sphere,brass,-1.35,h,0,.105,.16);
  cyl(sphere,metal,-.52,2.59,0,.045,1.7,'x');
  cyl(sphere,brass,-.81,1.26,0,.043,1.05,'x');
  ring(sphere,brass,.32,1.26,0,.62,.066,'y');
  const sample=ball(sphere,brass,.32,1.9,0,.55);
  const cord=segment(sphere,dark,.016);
  for(const d of [-1,1]){
    box(lake,ink,0,.228,d*.916,4.44,.083,.105);
    for(const x of [-2.15,2.15])for(const h of [.246,2.278])
      cyl(lake,brass,x,h,d*.918,.081,.104);
  }
  const water=box(lake,k.mat(0x1688ce,.60),0,1,0,4.2,1.55,1.72);
  const ice=box(lake,k.mat(0xc1f4ff,.85),0,1.83,0,4.18,.16,1.7);
  box(lake,glass,0,1.25,0,4.28,2.1,1.8);
  for(const x of [-2.15,2.15])for(const z of [-.91,.91])cyl(lake,metal,x,1.25,z,.045,2.1);
  for(const z of [-.91,.91])box(lake,ink,0,2.32,z,4.4,.1,.09);
  repeat(15,i=>box(lake,ivory,-1.94,.38+i*.12,.92,i%5?.13:.28,.019,.016));
  const frost=k.mat(0xeeffff,.56);
  repeat(29,i=>{
    const x=1.98*Math.sin(i*7),z=.716*Math.cos(i*2.85);
    box(ice,frost,x,.078,z,.133+.16*Math.abs(z),.041,.172).rotation.y=i*.87;
  });
  for(const z of [-.84,.84])box(water,k.mat(0xa1efff,.68),0,.772,z,4.161,.036,.019);
  repeat(8,i=>ring(clampPost,metal,0,1.08,-.176+i*.05,.143,.012,'z'));
  const thermometer=cyl(lake,amber,1.66,.9,.94,.045,1);
  ball(lake,amber,1.66,.46,.94,.114);
  return {bar,lake,sphere,clampPost,sample,update(s,m){
    const T=s.curT??s.targetT;
    bar.visible=s.mode==='cubuk'; sphere.visible=s.mode==='gravesande'; lake.visible=s.mode==='su';
    if(bar.visible){
      const mm=m.plot.point.y;
      const x=.65+mm*.046;
      clampPost.position.x=.65-1.45-.74*s.lengthM;
      rod.material=materials[s.material];
      rod.setEnds([clampPost.position.x,1.08,0],[x,1.08,0]);
      plunger.setEnds([x,1.08,0],[1.32,1.08,0]);
      gauge.setFraction((mm+1.25)/11);
      for(const flame of flames){
        flame.visible=T>28&&flame.position.x>clampPost.position.x;
        flame.scale.y=clamp((T-20)/120,.16,1.13);
        flame.position.y=.61+.165*flame.scale.y;
      }
    }else if(sphere.visible){
      const clearance=.554*(m.plot.point.y-50);
      const r=clamp(.554+clearance,.47,.68);
      sample.scale.setScalar(r/.55);
      sample.material=materials[s.material];
      sample.position.y=1.26+Math.sqrt(Math.max(0,(r+.066)**2-.62**2))-.55*s.ballY;
      cord.setEnds([.32,2.59,0],[.32,sample.position.y+r,0]);
    }else{
      ice.visible=T<=0;
      thermometer.scale.y=1.52*(T+8)/28;
      thermometer.position.y=.46+thermometer.scale.y/2;
      water.scale.y=ice.visible?.99:1.05;
    }
    return [bar.visible?'Dilatometre':sphere.visible?'Küre ve halka':'Su ve buz',m.metrics.slice(0,2).map(x=>x.value+' '+x.unit).join('    ·    ')];
  }};
}

export function keplerOrrery(k){
  const {root,ring,ball,metal,brass,sim}=k;
  // No support arm or rotating disc in the orbital reference frame.
  const sun=ball(root,k.mat(0xffad26,1,.9),0,.71,0,.194);
  const orbit=ring(root,k.mat(0x9bcde9,.53,.46),0,.71,0,1,.0035,'y');
  const flare=document.createElement('canvas');
  flare.width=flare.height=256;
  const c=flare.getContext('2d'),g=c.createRadialGradient(128,128,0,128,128,128);
  for(const [t,v] of [[0,'#fffbdc'],[.21,'#fff1ae'],[.26,'#ffa32c96'],[.46,'#ff7a132b'],[1,'#c6460000']])g.addColorStop(t,v);
  c.fillStyle=g;c.fillRect(0,0,256,256);
  const corona=new k.T.Sprite(k.vp.track(new k.T.SpriteMaterial({
    map:k.vp.track(new k.T.CanvasTexture(flare)),transparent:true,depthWrite:false,blending:k.T.AdditiveBlending
  })));
  corona.scale.setScalar(1.66);
  sun.add(corona);
  const globe=k.group(root);
  const earth=ball(globe,k.mat(0x138acc),0,0,0,.146);
  const starLight=new k.T.PointLight(0xffdea6,2.5,6,1.5);
  sun.add(starLight);
  // Sample a seamless spherical relief field. A separate cloud shell keeps
  // the specular response of ocean and dry land independent of the mist.
  const map=new Uint8Array(256*128*4),terrain=new Uint8Array(map.length);
  const cloud=new Uint8Array(map.length);
  for(let j=0;j<128;j++)for(let i=0;i<256;i++){
    const a=tau*i/256,b=Math.PI*((j+.5)/128-.5);
    const x=Math.cos(b)*Math.cos(a),y=Math.sin(b),z=Math.cos(b)*Math.sin(a);
    let relief=0,haze=0;
    for(let n=1;n<=32;n*=2){
      relief+=Math.sin(4*n*x+Math.sin(n*z))*Math.cos(n*(6*y+3*z))/n;
      haze+=Math.sin(n*(15*y+3*x+Math.sin(8*z)))*Math.cos(n*(8*x+z))/Math.sqrt(n);
    }
    const offset=(j*256+i)*4;
    const ice=Math.abs(y)+.042*relief>.93;
    const rgb=ice?[226,241,249]:relief>.55?[161,136,87]:relief>.08?[64,119,72]:relief>.02?[46,152,165]:[14,68,125];
    map.set([...rgb,255],offset);
    const ground=Math.min(254,Math.max(0,relief*153));
    terrain.set([ground,ice?187:relief>.02?232:68,ground,255],offset);
    cloud.set([255,255,255,Math.max(0,Math.min(210,110*(haze-.16)))],offset);
  }
  function surface(bytes){
    const tex=k.vp.track(new k.T.DataTexture(bytes,256,128));
    tex.colorSpace=k.T.SRGBColorSpace;tex.wrapS=k.T.RepeatWrapping;
    tex.magFilter=k.T.LinearFilter;tex.minFilter=k.T.LinearMipmapLinearFilter;
    tex.generateMipmaps=true;tex.needsUpdate=true;
    return tex;
  }
  const terrainMap=surface(terrain);terrainMap.colorSpace=k.T.NoColorSpace;
  earth.material=k.vp.track(new k.T.MeshStandardMaterial({map:surface(map),roughnessMap:terrainMap,roughness:.93,bumpMap:terrainMap,bumpScale:.0015}));
  const clouds=ball(globe,k.ivory,0,0,0,.15);
  clouds.material=k.vp.track(new k.T.MeshStandardMaterial({map:surface(cloud),transparent:true,depthWrite:false}));
  const comet=k.group(root);
  const nucleusGeometry=k.vp.track(new k.T.IcosahedronGeometry(.065,5));
  const vertices=nucleusGeometry.getAttribute('position');
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
    const scale=1+.071*Math.sin(133*x+55*z)*Math.cos(85*y)+.046*Math.sin(349*y-146*z);
    vertices.setXYZ(i,1.54*x*scale,y*scale*(.69+.21*Math.cos(127*x)),z*scale);
  }
  nucleusGeometry.computeVertexNormals();
  const kit=objectTools(fabrication(k.vp));
  kit.mesh(comet,0x76695a,nucleusGeometry);
  for(const x of [-.044,.054])kit.ellipsoid(comet,0x998c75,x,.014,.028,.031,.028,.027);
  for(let j=0;j<12;j++){
    const mist=ball(comet,k.mat(0x94ddfe,.35-j*.025),.057+j*.037,0,0,.065+j*.005);
    mist.scale.y=.75;
  }
  const satellite=k.group(root);
  const panel=k.mat(0x174585);
  k.box(satellite,brass,0,0,0,.124,.11,.105);
  for(const side of [-1,1]){
    k.box(satellite,metal,0,0,.127*side,.024,.024,.145);
    for(let j=0;j<5;j++)k.box(satellite,panel,0,0,side*(.099+j*.026),.106,.012,.023);
  }
  return {globe,earth,sun,satellite,comet,update(s){
    const {a,e,T}=sim.orbitStats(s);
    const u=.79+.45*a, v=u*Math.sqrt(1-e*e);
    const M=s.meanAnom||0;
    let E=M;
    for(let i=0;i<6;i++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
    const x=u*Math.cos(E),z=v*Math.sin(E);
    orbit.scale.set(u,v,1);
    sun.position.x=u*e;
    sun.scale.setScalar(Math.min(1,u*(1-e)*.51/.194));
    globe.position.set(x,.71,z);
    globe.rotation.z=.39;
    const kind=['satellite','planet','comet'].includes(s.gokcismi)?s.gokcismi:e>=.58?'comet':'planet';
    globe.visible=kind==='planet';
    comet.visible=kind==='comet';
    satellite.visible=kind==='satellite';
    satellite.position.copy(globe.position);
    comet.position.copy(globe.position);
    comet.rotation.y=-Math.atan2(z,x-u*e);
    clouds.rotation.y=M;
    earth.rotation.y=M*.83;

    return ['Kepler yörünge modeli',fmt(a,2)+' AB   ·   '+fmt(T,2)+' yıl   ·   e = '+fmt(e,2)];
  }};
}

export function lorentzRig(k){
  const {root,group,box,cyl,ring,ball,ink,metal,brass,cyan,amber,sim,vp,T}=k;
  deck(k);
  k.board(root,4.98,2.8,-.62);
  const field=group(root,0,1.45,-.47);
  for(let i=0;i<7;i++)for(let j=0;j<4;j++){
    const x=-.74+.46*i,y=-.94+.62*j;
    for(const sign of [-1,1])box(field,metal,x,y,0,.096,.013,.012).rotation.z=sign*Math.PI/4;
  }
  const detector=group(root,-.92,1.45,0);
  box(detector,ink,0,0,0,.18,2.42,.24);
  repeat(31,i=>box(detector,i%5?metal:brass,0,(i-15)*.075,.13,i%5?.08:.18,.017,.01));
  const gun=group(detector);
  cyl(gun,ink,-.74,0,0,.16,1.22,'x');
  repeat(6,i=>cyl(gun,i===5?brass:metal,-1.26+.21*i,0,0,.181,.047,'x'));
  cyl(gun,cyan,-.1,0,0,.07,.24,'x');
  const arc=k.mesh(detector,vp.track(new T.TorusGeometry(1,.017,8,96,Math.PI)),cyan,0,0,0);
  arc.rotation.z=-Math.PI/2;
  const particle=ball(detector,amber,0,0,0,.074);
  const hit=ring(detector,amber,0,0,.15,.1,.019);
  const radius=k.segment(detector,brass,.01);
  const reading=k.label(root,1.6,.49,.13,1.31,.29,1,true);
  return {update(s){
    const cm=sim.radiusCm(s), sign=s.particle==='electron'?-1:1;
    // Keep small orbits visible without flattening changes in speed or field.
    const r=.52+.60*cm/(cm+(sign<0?.00022:.4));
    const distance=cm<.05?fmt(cm*1e4,2)+' µm':fmt(cm,2)+' cm';
    const ang=(s.arcProg-.5)*Math.PI*sign;
    gun.position.y=-sign*r;
    arc.scale.set(r,r,1);
    particle.position.set(r*Math.cos(ang),r*Math.sin(ang),.035);
    radius.setEnds([0,0,0],particle.position.toArray());
    hit.position.y=sign*r;
    hit.visible=s.arcProg>=1;
    reading.write('B ⊗  '+fmt(s.fieldB,1)+' T');
    return ['Manyetik sapma · şematik ölçek','R = '+distance+'   ·   '+(sign>0?'Pozitif':'Negatif')+' yük'];
  }};
}

export function comptonRig(k){
  const {root,group,cyl,ball,box,ring,segment,sim,metal,brass,ink,cyan,amber,glass}=k;
  deck(k,5.6,3.05);
  const scatter=group(root), tube=group(root);
  turntable(k,scatter,0,.31,0,1.38);
  const h=.88;
  cyl(scatter,metal,0,.57,0,.062,.53);
  ball(scatter,brass,0,h,0,.108);
  function barrel(parent,x,y,length){
    const barrelKit=objectTools(fabrication(k.vp));
    const b=length*.5;
    barrelKit.spun(parent,metal,x+b,y,0,[[.018,.052],[.089,.049],[.094,.063],[.087,.09],[.057,.113],[.048,.157],[.028,.166],[.018,.159],[.018,.052]],'x');
    barrelKit.hoop(parent,ink,x+b+.114,y,0,.056,.006,'x');
    for(const d of [-1,1]){
      barrelKit.pipe(parent,metal,.009,[x-b*.76,y+.082,d*.146],[x-b*.61,y+.127,d*.166],[x+b*.61,y+.127,d*.166],[x+b*.76,y+.082,d*.146]);
      barrelKit.cyl(parent,brass,x,y-.17,d*.07,.019,.052);
    }
    barrelKit.spun(parent,ink,x,y,0,[[0,-b],[.139,-b],[.161,-b+.032],[.165,-b+.07],[.157,-b+.102],[.157,b-.102],[.172,b-.079],[.165,b-.029],[.138,b],[0,b]],'x');
    for(const d of [-1,1])barrelKit.rim(parent,x+d*(b+.034),y,0,.131,'x');
    barrelKit.pipe(parent,0x314354,.012,[x,y-.142,0],[x+.091,y-.212,.04],[x+.07,.413,.046],[x,.348,0]);

    for(const d of [-1,1]){
      cyl(parent,metal,x+d*(length*.5+.012),y,0,.132,.033,'x');
      cyl(parent,ink,x+d*(length*.5+.034),y,0,.092,.022,'x');
      cyl(parent,brass,x+d*(length*.5+.049),y,0,.038,.017,'x');
      cyl(parent,k.dark,x+d*(length*.5+.06),y,0,.02,.007,'x');
    }
    for(const side of [-1,1])cyl(parent,brass,x+side*(length/2-.04),y,0,.18,.062,'x');
    repeat(5,i=>cyl(parent,metal,x+(i-2)*.055,y,0,.18,.021,'x'));
  }
  barrel(scatter,-2.17,h,.78);
  cyl(scatter,metal,-2.17,.5,0,.088,.62);
  const arm=group(scatter);
  box(arm,metal,.63,.37,0,1.36,.083,.097);
  cyl(arm,ink,1.28,.57,0,.065,.43);
  barrel(arm,1.28,h,.47);
  repeat(36,i=>{
    const a=i*Math.PI/18;
    box(scatter,i%3?metal:brass,1.16*Math.cos(a),.37,1.16*Math.sin(a),i%3?.087:.183,.023,.019).rotation.y=-a;
  });
  cyl(arm,metal,1.56,h,0,.115,.19,'x');
  repeat(7,i=>ring(tube,metal,-1.69+i*.104,1.23,0,.25,.018,'x'));
  repeat(12,i=>{
    const a=i*Math.PI/6;
    cyl(tube,ink,1.87,1.23+.919*Math.cos(a),.919*Math.sin(a),.042,.118,'x');
  });
  cyl(scatter,cyan,-.90,h,0,.018,1.78,'x');
  cyl(arm,amber,.52,h,0,.018,1.05,'x');
  const photon=ball(scatter,cyan,0,h,0,.068);
  const electron=ball(scatter,cyan,0,h,0,.076);
  const ray=segment(scatter,cyan,.012);
  // Electron diffraction tube, graphite foil and phosphor screen.
  cyl(tube,glass,0,1.23,0,.92,3.75,'x');
  for(const x of [-1.85,1.85]){
    ring(tube,brass,x,1.23,0,.92,.047,'x');
    box(tube,ink,x,.27,0,.31,.15,1.2);
  }
  barrel(tube,-2.05,1.23,.96);
  cyl(tube,ink,-.7,1.23,0,.28,.04,'x');
  cyl(tube,cyan,-1.19,1.23,0,.024,1.12,'x');
  cyl(tube,ink,1.85,1.23,0,.9,.046,'x');
  const rings=repeat(3,i=>ring(tube,k.mat(0x71ffa8,1,.6),1.81,1.23,0,(i+1)*.25,.015,'x'));
  const rays=repeat(6,()=>segment(tube,cyan,.008));
  tube.rotation.y=.58;
  return {update(s){
    const q=sim.quantumCalc(s);
    scatter.visible=s.qMode==='compton';
    tube.visible=!scatter.visible;
    if(tube.visible){
      const scale=clamp(q.lamDB_pm/110,.16,1.12);
      rings.forEach(r=>r.scale.set(scale,scale,1));
      rays.forEach((r,i)=>r.setEnds([-.7,1.23,0],[1.8,1.23+.75*scale*Math.cos(i*tau/6),.75*scale*Math.sin(i*tau/6)]));
      return ['Elektron kırınımı',fmt(s.accVolt,0)+' V   ·   '+fmt(q.lamDB_pm,1)+' pm'];
    }
    const theta=s.thetaDeg*tau/360;
    const p=1.05*clamp((s.cycle-.45)/.55,0,1);
    arm.rotation.y=theta;
    const phi=Math.atan2(1,(1+q.E0keV/511)*Math.tan(theta/2));
    photon.material=p?amber:cyan;
    photon.position.set(p?p*Math.cos(theta):1.77*(s.cycle/.45-1),h,-p*Math.sin(theta));
    const recoil=p*q.recoilBeta;
    electron.position.set(recoil*Math.cos(phi),h,recoil*Math.sin(phi));
    ray.visible=recoil>0;
    ray.setEnds([0,h,0],electron.position.toArray());
    return ['Compton saçılması · '+s.thetaDeg+'°','λ = '+fmt(q.lam0,1)+' pm    λ′ = '+fmt(q.lamPrime,2)+' pm'];
  }};
}

// Each mechanism is mounted only when selected. Switching back reuses its geometry.
export function simpleMachinesRig(k){
  const {root,group,box,cyl,ring,segment,sim,metal,brass,ink,amber,cyan,dark,ivory}=k;
  deck(k);
  const modes=new Map();
  function wheel(g,x,y,r,m){
    const hub=group(g,x,y,0);
    for(const z of [-.081,.081])ring(hub,m,0,0,z,r,.033);
    cyl(hub,ink,0,0,0,r*.19,.23,'z');
    cyl(hub,brass,0,0,.14,r*.11,.08,'z');
    repeat(3,i=>box(hub,m,0,0,0,2*r,.045,.075).rotation.z=i*tau/6);
    return hub;
  }
  function mount(g,x,y){
    cyl(g,metal,x,y/2+.1,-.26,.055,y-.2);
    cyl(g,ink,x,.27,-.26,.22,.15);
    cyl(g,brass,x,y,-.12,.056,.32,'z');
  }
  function weight(g){
    const mass=group(g);
    cyl(mass,brass,0,0,0,.207,.32);
    for(const h of [-.16,.16])cyl(mass,ink,0,h,0,.226,.043);
    ring(mass,metal,0,.205,0,.055,.015);
    return mass;
  }
  function build(mode,g){
    if(mode==='kaldirac'){
      const beam=group(g,-.66,1.52,0);
      mount(g,-.66,1.52);
      for(const dir of [-1,1])segment(g,ink,.085,[-.66,1.52,-.12],[-.66+dir*.52,.21,-.12]);
      box(beam,brass,.32,0,0,4.55,.142,.24);
      repeat(44,i=>box(beam,dark,-1.84+i*.1,.036,.123,.012,i%5?.039:.076,.012));
      cyl(beam,metal,0,0,0,.108,.39,'z');
      const load=weight(g), pull=group(g);
      cyl(pull,cyan,0,0,0,.106,.47);
      for(const y of [-.25,.25])cyl(pull,dark,0,y,0,.115,.05);
      const ropes=[segment(g,ink),segment(g,ink)];
      return (s,l,r)=>{
        const a=(.5-l)*.22;
        beam.rotation.z=a;
        load.scale.setScalar(.8+s.loadN*.002);
        const d=Math.min(1.69,2.48/r);
        [load,pull].forEach((obj,i)=>{
          const distance=i?d*r:-d;
          const x=-.66+distance*Math.cos(a),y=1.52+distance*Math.sin(a);
          obj.position.set(x,y-.61,0);
          ropes[i].setEnds([x,y,0],[x,y-.61+.24*obj.scale.y,0]);
        });

      };
    }
    if(['sabit_makara','hareketli_makara','palanga'].includes(mode)){
      for(const x of [-1.72,1.72])mount(g,x,2.63);
      box(g,ink,0,2.63,-.13,3.75,.17,.43);
      const fixed=mode==='sabit_makara', block=mode==='palanga';
      const mass=weight(g), handle=cyl(g,cyan,0,0,0,.08,.26);
      const moving=group(g),bar=box(moving,metal,0,0,-.16,1,.075,.076);
      const hook=segment(g,ink,.022);
      const tie=cyl(g,brass,0,0,-.08,.036,.21,'z');
      const ropes=repeat(block?6:2,()=>segment(g,ink,.021));
      const pulleys=repeat(block?5:1,i=>{
        const w=wheel(g,0,0,.26,i%2?metal:brass);
        const pin=cyl(g,metal,0,0,-.1,.033,.25,'z');
        const support=segment(g,ink,.036);
        const arc=k.mesh(g,k.vp.track(new k.T.TorusGeometry(.26,.021,8,36,Math.PI)),ink,0,0,0);
        return {w,pin,support,arc};
      });
      return (s,l,r)=>{
        // Whole supporting strands for the schematic. The calculation retains the exact ratio.
        const count=block?Math.round(r):1;
        const lowerAnchor=block && count%2===1;
        const offset=-.26*count, loadY=.54+.26*l, beamY=loadY+.38;
        const points=[[offset,fixed?loadY+.24:lowerAnchor?beamY:2.63,0]];
        tie.visible=lowerAnchor;
        tie.position.set(offset,beamY,-.08);
        const anchors=lowerAnchor?[offset]:[];
        pulleys.forEach(({w,pin,support,arc},i)=>{
          w.visible=pin.visible=support.visible=arc.visible=i<count;
          if(i>=count)return;
          const high=fixed||(block && (count-i)%2===1);
          const x=offset+.26+i*.52,y=high?2.22:loadY+.74;
          if(!high)anchors.push(x);
          w.position.set(x,y,0);
          pin.position.set(x,y,-.1);
          support.setEnds([x,y,-.16],[x,high?2.63:beamY,-.16]);
          arc.position.set(x,y,0);arc.rotation.z=high?0:Math.PI;
          w.rotation.z=(high?-1:1)*l*(i+1);
          points.push([x-.26,y,0],[x+.26,y,0]);
        });
        const x=-offset,y=fixed||block?2.01-l*.26*count:1.83+l*.52;
        points.push([x,y,0]);
        ropes.forEach((rope,i)=>{
          rope.visible=i<=count;
          if(rope.visible)rope.setEnds(points[i*2],points[i*2+1]);
        });
        const center=fixed?offset:(anchors[0]+anchors.at(-1))/2;
        moving.visible=hook.visible=!fixed;
        if(!fixed){
          moving.position.set(center,beamY,0);
          bar.scale.x=anchors.at(-1)-anchors[0]+.14;
          hook.setEnds([center,beamY,-.16],[center,loadY+.22,0]);
        }
        mass.position.set(center,loadY,0);
        handle.position.set(x,y,0);
      };
    }
    if(mode==='kama'){
      const shape=new k.T.Shape();
      shape.moveTo(0,0);shape.lineTo(.5,1.36);shape.lineTo(-.5,1.36);shape.closePath();
      const wedge=k.mesh(g,k.vp.track(new k.T.ExtrudeGeometry(shape,{depth:.78,bevelEnabled:false})),brass,0,0,-.39);
      const cap=box(g,ink,0,0,0,1,.096,.87);
      const jaws=[-1,1].map(d=>{
        const jaw=group(g);
        box(jaw,metal,d*.606,.78,0,1.212,.96,.98);
        box(jaw,ink,d*.606,.34,0,1.25,.18,1.07);
        for(const y of [.52,1.09])cyl(jaw,brass,d*1.05,y,.51,.067,.065,'z');
        return jaw;
      });
      return (s,l,r)=>{
        wedge.scale.x=cap.scale.x=1.36/r;
        wedge.position.y=1.14-.81*l; cap.position.y=wedge.position.y+1.39;
        jaws.forEach((jaw,i)=>jaw.position.x=(i?1:-1)*(1.26-wedge.position.y)/(2*r));
      };
    }
    if(mode==='egik'){
      const shape=new k.T.Shape();
      shape.moveTo(0,0); shape.lineTo(1,0); shape.lineTo(1,1); shape.closePath();
      const ramp=k.mesh(g,k.vp.track(new k.T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false})),ink,0,.2,-.5);
      const slope=box(g,metal,0,0,0,1,.056,1.04);
      const load=box(g,amber,0,0,0,.55,.36,.54);
      return (s,l,r)=>{
        const h=3.35/r,w=Math.sqrt(3.35**2-h*h),a=Math.asin(1/r);
        const x=-w/2, u=.2+.6*l;
        ramp.position.x=x; ramp.scale.set(w,h,1);
        slope.position.set(x+w/2,.2+h/2,0); slope.scale.x=3.35;
        slope.rotation.z=load.rotation.z=a;
        load.position.set(x+w*u-.21*Math.sin(a),.2+h*u+.21*Math.cos(a),0);
      };
    }
    if(mode==='vida'){
      const shaft=group(g);
      cyl(shaft,metal,0,1.3,0,.165,2.1);
      shaft.add(makeHelixSpring(k.vp,13,.183,.03));
      shaft.children[1].position.y=1.3;
      shaft.children[1].scale.y=1.96;
      cyl(g,ink,0,.38,0,.66,.35);
      cyl(shaft,brass,0,2.4,0,.056,2.2,'x');
      for(const x of [-1.06,1.06])k.ball(shaft,ink,x,2.4,0,.109);
      const collar=cyl(g,brass,0,0,0,.36,.28);
      return (s,l,r)=>{const travel=.85*l/r;collar.position.y=.84+travel;shaft.rotation.y=travel*13*tau/1.96;};
    }
    if(mode==='cikrik'){
      mount(g,0,1.56);
      const drum=wheel(g,0,1.56,.91,brass);
      const hub=cyl(drum,metal,0,0,.26,1,.36,'z');
      cyl(drum,ink,.91,0,.28,.062,.46,'z');
      const load=weight(g),cord=segment(g,ink,.022);
      return (s,l,r)=>{
        const radius=.91/r;
        hub.scale.set(radius,1,radius); drum.rotation.z=l*.42/radius;
        load.position.set(radius,.54+l*.42,.28);
        cord.setEnds([radius,1.56,.28],[radius,load.position.y+.23,.28]);
      };
    }
    const belt=mode==='kasnak';
    const wheels=[wheel(g,0,1.39,1,cyan),wheel(g,0,1.39,1,brass)];
    wheels[0].name='drive-wheel';
    wheels[1].name='driven-wheel';
    const axles=wheels.map(()=>group(g));
    axles.forEach(a=>mount(a,0,1.39));
    const teeth=repeat(2,()=>[]);
    const belts=belt?[segment(g,ink,.032),segment(g,ink,.032)]:[];
    // The driven drum winds the same length of cord as the weight travels.
    const drum=group(g),load=weight(g),cord=segment(g,ink,.018);
    drum.name='output-drum';
    load.name='suspended-load';
    cyl(drum,metal,0,0,.28,.25,.24,'z');
    cyl(drum,brass,0,0,.41,.27,.035,'z');
    cyl(drum,ink,.18,0,.44,.027,.04,'z');
    const toothGeometry=k.vp.track(new k.T.BoxGeometry(1,1,.14));
    const wraps=new Map();
    return (s,l,r)=>{
      const a=.96/r,b=.96,dist=belt?2.55:a+b;
      const output=l*.36/.25;
      drum.position.set(dist/2,1.39,0);
      drum.rotation.z=output;
      load.position.set(dist/2+.25,.49+.36*l,.32);
      cord.setEnds([load.position.x,1.39,.32],[load.position.x,load.position.y+.23,.32]);
      // Ten input teeth give an integral output count for every half-step ratio.
      const pitch=tau*a/10;
      wheels.forEach((w,i)=>{
        const radius=i?b:a, n=i?Math.round(10*r):10;
        axles[i].position.x=w.position.x=(i?1:-1)*dist/2;
        w.scale.set(radius,radius,1);
        // At the contact point a tooth must face a gap, including odd counts.
        w.rotation.z=i?output+(!belt&&n%2===0?Math.PI/n:0):output*r*(belt?1:-1);
        if(!belt){
          while(teeth[i].length<n)teeth[i].push(k.mesh(w,toothGeometry,i?brass:cyan,0,0,0));
          teeth[i].forEach((t,j)=>{
            t.visible=j<n;
            const angle=j*tau/n;
            t.position.set(Math.cos(angle),Math.sin(angle),0);
            t.scale.set(.56*pitch/radius,.38*pitch/radius,1); t.rotation.z=angle;
          });
        }
      });
      // Complete the open belt with the two arcs between its tangent points.
      if(belt){
        if(!wraps.has(r)){
          const arcGroup=group(g);
          const angle=Math.acos((a-b)/dist);
          for(const [x,radius,start,arc] of [[-dist/2,a,angle,tau-2*angle],[dist/2,b,-angle,2*angle]]){
            const geo=k.vp.track(new k.T.TorusGeometry(radius,.032,10,56,arc));
            k.mesh(arcGroup,geo,ink,x,1.39,0).rotation.z=start;
          }
          wraps.set(r,arcGroup);
        }
        for(const [ratio,arcGroup] of wraps)arcGroup.visible=ratio===r;
      }
      belts.forEach((line,i)=>{
        const u=(a-b)/dist,v=(i?1:-1)*Math.sqrt(1-u*u);
        line.setEnds([-dist/2+a*u,1.39+a*v,0],[dist/2+b*u,1.39+b*v,0]);
      });
    };
  }
  return {update(s){
    if(!modes.has(s.machine)){
      const g=group(root); modes.set(s.machine,{g,move:build(s.machine,g)});
    }
    for(const [id,{g}] of modes)g.visible=id===s.machine;
    const m=sim.mechCalc(s);
    modes.get(s.machine).move(s,s.liftPhase??.5,m.idealMA);
    return [sim.controls.find(c=>c.id==='machine').options.find(o=>o.value===s.machine).label,
      (s.machine==='palanga'&&!Number.isInteger(m.idealMA)?'Şematik · ':'')+fmt(m.P,0)+' N   ·   '+fmt(m.F,1)+' N   ·   ×'+fmt(m.realMA,2)];
  }};
}
