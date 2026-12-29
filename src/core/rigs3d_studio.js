import { fabrication, steel, rubber } from './studio_fabrication.js';
import {objectTools} from './studio_objects.js';
import { airframe } from './transport_models.js';
import { resolveDopplerVehicle } from '../sims/doppler_visuals.js';
import {
  thermalExpansion, keplerOrrery, electroscopeRig, capacitorRig, lorentzRig,
  simpleMachinesRig, bhhRig, comptonRig
} from './exhibit_models.js';
import { apparatus } from './studio_apparatus.js';
import { discoveryModels } from './rigs3d_discovery.js';
import { CONST, clamp, fmt, routeDistance } from './math.js';
import { makeHelixSpring } from './rigs3d_helpers.js';
import { solveReading } from '../sims/grade9/caliper_micrometer.js';
import { solveRL, solveShadow } from '../sims/grade11/self_induction_shadow.js';

const D = Math.PI/180;
const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i));

function gauge({root,group,box,cyl,ring,ball,segment,rail,brass,metal,ink,cyan,amber,dark,vp}) {
  const fixed=-2.12, scale=0.065; // world units per millimetre
  const cal=group(root), mic=group(root);
  for(const x of [-2.45,2.45]) {
    box(root,ink,x,0.09,-0.18,0.48,0.18,0.82);
    cyl(root,brass,x,0.22,-0.25,0.14,0.14);
    cyl(root,metal,x,1.08,-0.25,0.07,1.75);
  }
  // A vernier with n divisions spans exactly n−1 millimetres.
  box(cal,metal,0.16,2.15,0,5.38,0.24,0.32);
  repeat(76,i=>box(cal,ink,fixed+i*scale,2.12,0.17,0.009,i%5?0.09:0.165,0.012));
  box(cal,dark,-2.34,2.1,0,0.46,0.48,0.4);
  const slide=group(cal);
  for(const [parent,x,side] of [[cal,fixed,-1],[slide,0,1]]) {
    box(parent,metal,x+side*0.115,1.39,0,0.23,1.62,0.26);
    box(parent,brass,x+side*0.055,1.08,0,0.11,1.06,0.31);
    box(parent,metal,x+side*0.105,2.37,0,0.21,0.55,0.19);
  }
  box(slide,ink,0.38,1.95,0,0.86,0.24,0.29);
  cyl(slide,brass,0.64,2.4,0,0.115,0.22);
  const verniers=[20,50].map(n=>{
    const g=group(slide);
    const span=(n-1)*scale;
    box(g,ink,span/2,1.94,0.16,span+0.12,0.18,0.055);
    repeat(n+1,i=>box(g,i===0?amber:cyan,i*span/n,1.96,0.20,0.01,i%5?0.084:0.137,0.012));
    return g;
  });
  const thimble=group(mic);
  const spindle=cyl(mic,metal,0,1.47,0,0.1,1,'x');
  cyl(mic,brass,fixed-0.23,1.47,0,0.16,0.46,'x');
  cyl(mic,metal,1.19,1.47,0,0.24,1.8,'x');
  repeat(51,i=>box(mic,ink,0.39+i*scale/2,1.47+(i%2?-0.045:0.045),0.238,0.008,0.083,0.01));
  box(mic,ink,1.21,1.47,0.243,1.68,0.015,0.01);
  for(const x of [-2.5,0.17]) {
    box(mic,ink,x,1.02,0,0.32,1.24,0.38);
    cyl(mic,brass,x,1.47,0,0.23,0.38,'x');
  }
  box(mic,ink,-1.16,0.45,0,2.9,0.36,0.38);
  box(mic,cyan,-1.16,0.46,0.195,2.25,0.034,0.01);
  cyl(thimble,dark,0,0,0,0.34,0.89,'x');
  cyl(thimble,brass,0.57,0,0,0.2,0.3,'x');
  repeat(50,i=>{
    const a=i*Math.PI/25;
    const tick=box(thimble,i%5?metal:amber,-0.23,0.342*Math.sin(a),0.342*Math.cos(a),i%5?0.16:0.32,0.018,0.012);
    tick.rotation.x=-a;
  });
  const samples={
    sphere:ball(root,metal,0,0,0,0.5), cylinder:cyl(root,brass,0,0,0,0.5,0.9,'z'),
    wire:cyl(root,cyan,0,0,0,0.5,1.55,'z'), plate:box(root,metal,0,0,0,1,0.8,0.72)
  };
  const gap=segment(root,amber,0.016);
  for(const handle of [slide,thimble]) vp.registerDragHandle3D(handle,{
    controlId:'jawMm',label:'Çene açıklığı',axis:'bench-x',unit:'mm',
    onDrag:(_pt,_vp,delta,start)=>clamp(Math.round((start+delta/scale)*100)/100,1,25)
  });
  return {slide,spindle,thimble,samples,verniers,update(st){
    const r=solveReading(st.tool,st.smoothJawMm ?? st.jawMm,st.sizeMm,st.precision);
    cal.visible=st.tool==='caliper'; mic.visible=!cal.visible;
    const x=fixed+r.effectiveJawMm*scale;
    slide.position.x=x;
    verniers[0].visible=r.divisions===20;
    verniers[1].visible=!verniers[0].visible;
    spindle.scale.y=0.19-x;
    spindle.position.x=(0.19+x)/2;
    thimble.position.set(0.835+r.effectiveJawMm*scale,1.47,0);
    thimble.rotation.x=2*Math.PI*r.effectiveJawMm/0.5;
    const width=r.trueMm*scale, centerY=cal.visible?1.03:1.47;
    for(const [id,obj] of Object.entries(samples)) {
      obj.visible=st.object===id;
      obj.position.set(fixed+width/2,centerY,0);
      obj.scale.set(width,id==='plate'?1:width,id==='sphere'?width:1);
    }
    gap.setEnds([fixed+width,centerY,0.1],[x,centerY,0.1]);
    return [cal.visible?'Kumpas · '+r.divisions+' bölme':'Mikrometre · 0,01 mm',r.formulaText+'   ·   '+(r.isContact?'Temas':'Açık')];
  }};
}

function route({root,box,ball,segment,ink,metal,cyan,amber,brass}) {
  box(root,ink,0,0.1,0,4.8,0.2,3.36);
  const pos=(x,y)=>[(x-40)*0.05,0.24,(30-y)*0.05];
  repeat(9,i=>segment(root,metal,0.007,pos(i*10,0),pos(i*10,60)));
  repeat(7,i=>segment(root,metal,0.007,pos(0,i*10),pos(80,i*10)));
  const lines=[cyan,cyan,amber].map(m=>segment(root,m,0.035));
  const pins=repeat(3,()=>ball(root,brass,0,0,0,0.082));
  const runner=ball(root,amber,0,0,0,0.125);
  return {lines,runner,pins,update(st,m) {
    const a=pos(0,0),b=pos(st.dx,0),c=pos(st.dx,st.dy);
    const pts=[a,b,c,a], closed=st.returnStart==='yes';
    const lengths=[st.dx,st.dy,closed?Math.hypot(st.dx,st.dy):0];
    const total=lengths.reduce((s,x)=>s+x,0);
    let rem=routeDistance(st.animT || st.t || 0,total);
    runner.visible=total>1;
    lines.forEach((l,i)=>{
      pins[i].position.set(...pts[i]);
      l.setEnds(pts[i],pts[i+1]);
      if(i===2) l.material=closed?cyan:amber;
      if(rem>=0 && lengths[i] && rem<=lengths[i]){
        runner.position.set(...pts[i].map((v,j)=>v+(pts[i+1][j]-v)*rem/lengths[i]));
        runner.position.y+=0.09;
        rem=-1;
      }
      rem-=lengths[i];
    });
    return [closed?'Doğu · Kuzey · Başlangıca dönüş':'Doğu · Kuzey','Yol '+m.row[2]+' m     |Δr| '+m.row[3]+' m'];
  }};
}

function calorimetry({root,box,cyl,ring,mat,metal,dark,glass,brass,amber,cyan,label}) {
  const vessels=[-1.4,1.4].map((x,i)=>{
    const heat=mat(0xff5220,1,0.3);
    cyl(root,dark,x,0.06,0,0.92,0.12);
    cyl(root,dark,x,0.18,0,0.84,0.20);
    for (let b = 0; b < 4; b++) {
      const ang = (b * Math.PI) / 2 + Math.PI / 4;
      cyl(root,brass,x+Math.cos(ang)*0.82,0.12,Math.sin(ang)*0.82,0.036,0.04);
    }
    cyl(root,brass,x-0.28,0.16,0.82,0.042,0.09,'z');
    cyl(root,brass,x+0.28,0.16,0.82,0.042,0.09,'z');
    cyl(root,heat,x,0.32,0,0.71,0.09);
    ring(root,heat,x,0.37,0,0.52,0.028,'y');
    ring(root,brass,x,0.30,0,0.74,0.022,'y');
    cyl(root,glass,x,1.16,0,0.65,1.56);
    ring(root,metal,x,1.94,0,0.65,0.028,'y');
    ring(root,glass,x,1.97,0,0.67,0.018,'y');
    repeat(5,k=>box(root,metal,x,0.62+k*0.26,0.655,k%2?0.10:0.18,0.012,0.01));
    const sample=cyl(root,mat(i?0xf2a41d:0x1199ef,0.76),x,0.4,0,0.61,1);
    const slug=box(root,metal,x,0.4,0,0.8,1,0.8);
    const tx=x+(i?0.83:-0.83);
    cyl(root,dark,tx,0.22,0,0.14,0.14);
    cyl(root,metal,tx,1.49,0,0.063,2.02);
    cyl(root,brass,tx,0.47,0,0.11,0.22);
    cyl(root,brass,tx,1.55,0,0.095,0.10);
    box(root,metal,(x+tx)*0.5,1.55,0,Math.abs(tx-x)*0.45,0.04,0.04);
    cyl(root,glass,tx,2.52,0,0.055,0.08);
    const column=cyl(root,i?amber:cyan,tx,0.55,0.064,0.041,1);
    repeat(10,j=>box(root,metal,tx,0.59+0.2*j,0.07,0.24,0.014,0.012));
    return {sample,slug,heat,column,tag:label(root,x,2.45,0,1.85,0.33,1)};
  });
  return {vessels,update(st,m) {
    const values=[st.heatKj*1000/(st.massKg*CONST.c_water),m.plot.point.y];
    const range=Math.max(10,Math.ceil(Math.max(...values)/10)*10);
    vessels.forEach(({sample,slug,column,heat,tag},i)=>{
      sample.visible=!i||st.material==='oil';slug.visible=!sample.visible;
      slug.material=st.material==='iron'?dark:metal;
      const fill=0.45+(st.massKg-0.5)*0.24;
      sample.scale.y=slug.scale.y=1.48*fill;
      sample.position.y=slug.position.y=0.39+0.74*fill;
      heat.emissiveIntensity=st.finished?0:st.heatKj/120;
      const rise=values[i]*(st.heatProg??1);
      column.scale.y=1.8*rise/range;
      column.position.y=0.59+column.scale.y/2;
      tag.write((i?{oil:'Yağ',al:'Alüminyum',iron:'Demir'}[st.material]:'Su')+'  +'+fmt(rise,1)+' °C');
    });
    return ['Öz ısı · eşit kütle, eşit enerji',st.massKg+' kg     '+st.heatKj+' kJ     ΔT ölçeği 0–'+range+' °C'];
  }};
}

function mechanics(k) {
  const {root,box,cyl,ball,rail,group,metal,brass,dark,amber,cyan,vp,sim}=k;
  const fall=sim.grade===11;
  const body=group(root);
  const arrow=vp.makeArrow3D(fall?0x20dffd:0xe74725,0.055);
  if(fall) {
    for(const x of [-0.86,0.86]){
      cyl(root,metal,x,1.38,0,0.055,2.76);
      cyl(root,brass,x,0.1,0,0.2,0.2);
    }
    box(root,dark,0,2.76,0,1.95,0.1,0.4);
    box(root,dark,0,0.08,0,1.9,0.16,0.8);
    const plate=cyl(root,dark,0,.188,0,.347,.058);
    const surface=plate.position.y+plate.geometry.parameters.height/2;
    repeat(41,i=>box(root,i%5?metal:cyan,-0.75,surface+i*0.056,0,i%5?0.16:0.28,0.014,0.024));
    const sphere=ball(body,brass,0,0,0,0.13);
    return {body,arrow,plate,sphere,update(st) {
      const time=st.simT, h=st.gVal*time*time/2, v=st.gVal*time;
      body.scale.setScalar(0.82+st.massKg*0.022);
      // Rest the sphere on the upper strike plate at y=.217.
      body.position.y=surface+sphere.geometry.parameters.radius*body.scale.y+.028*Math.max(0,80-h);
      arrow.set([0.42,body.position.y,0],[0,-Math.min(body.position.y-0.12,v*0.03),0]);
      return ['Serbest düşme · 80 m',fmt(time,2)+' s     Δh '+fmt(h,2)+' m     v '+fmt(v,2)+' m/s'];
    }};
  }
  rail(root,0,0.32,0,5,50);
  for(const x of [-2.4,2.4]) box(root,dark,x,0.14,0,0.36,0.28,0.7);
  for(const z of [-.22,.22]){
    cyl(root,metal,0,.382,z,.028,5.76,'x');
    for(const x of [-1.2,0,1.2])box(root,dark,x,.326,z,.103,.075,.22);
  }
  box(body,dark,0,.167,0,.812,.094,.49);
  box(body,cyan,0,.278,0,.84,.136,.51);
  box(body,metal,0,.373,0,.74,.055,.54);
  const load=group(body);
  cyl(load,brass,0,0,0,.24,.39);
  for(const y of [-.16,-.05,.06,.17])cyl(load,dark,0,y,0,.245,.018);
  cyl(load,metal,0,.208,0,.075,.07);
  const wheels=[-.256,.256].flatMap(x=>[-.22,.22].map(z=>{
    const wheel=group(body,x,.104,z);
    wheel.name='rollingWheel';
    cyl(wheel,dark,0,0,0,.104,.117,'z');
    cyl(wheel,metal,0,0,0,.069,.128,'z');
    box(wheel,brass,0,0,0,.026,.12,.14);
    return wheel;
  }));
  const end=group(root,0,0,0);
  for(const z of [-.42,.42]){
    box(end,dark,0,.73,z,.088,1.46,.115);
    box(end,metal,0,.068,z,.281,.13,.194);
    box(end,amber,0,.65,z,.095,.084,.125);
  }
  box(end,dark,0,1.46,0,.119,.095,.96);
  ball(end,cyan,0,1.55,0,.069);
  return {body,end,arrow,update(st){
    body.position.set(-2.5+0.5*st.simX,0.41,0);
    end.position.x=-2.5+0.5*st.distM;
    load.scale.y=st.massKg/10;
    load.position.y=0.405+0.195*load.scale.y;
    wheels.forEach(w=>w.rotation.z=-st.simX*0.5/0.104);
    arrow.set([body.position.x,1.4,0],[st.forceN*0.021,0,0]);
    return ['İş ve kinetik enerji · '+st.forceN+' N',fmt(st.simX,2)+' m    '+fmt(st.simX*st.forceN,1)+' J    '+fmt(st.simV,2)+' m/s'];
  }};
}

function circuit({root,sim,label,box,cyl,ball,ring,segment,mat,ink,cyan,amber,brass,metal,dark,ivory,vp}) {
  const rl=sim.grade===11;
  box(root,ink,0,1.25,-0.31,5.55,2.48,0.17).userData.backingPanel=true;
  for(const x of [-2.56,2.56]) {
    box(root,dark,x,0.08,0,0.32,0.16,1.02);
    for(const y of [0.25,2.26]) cyl(root,brass,x,y,-0.18,0.061,0.06,'z');
  }
  const wire=(x,y,u,v)=>segment(root,metal,0.032,[x,y,0],[u,v,0]);
  const pin=(x,y)=>cyl(root,brass,x,y,-0.065,0.083,0.27,'z');
  const closedPath=[[-2.1,1.65],[-2.1,1.94],[2.1,1.94],[2.1,0.49],[-2.1,0.49],[-2.1,0.95]];
  const openPath=[[-0.49,1.94],[1.65,1.94],[1.65,1.16],[-0.49,1.16],[-0.49,1.94]];
  const charges=repeat(24,()=>ball(root,amber,0,0,0.065,0.043));
  wire(-2.1,1.65,-2.1,1.94);wire(-2.1,1.94,-1.85,1.94);
  wire(1.65,1.94,2.1,1.94);wire(2.1,1.94,2.1,0.49);
  wire(2.1,0.49,-2.1,0.49);wire(-2.1,0.49,-2.1,0.95);
  for(const [x,y] of closedPath) pin(x,y);
  cyl(root,dark,-2.1,1.28,0,0.25,0.76);
  cyl(root,0xdb5036,-2.1,1.54,0,0.255,0.26);
  for(const y of [1.45,1.09]) box(root,ivory,-2.1,y,0.26,0.18,0.033,0.018);
  box(root,ivory,-2.1,1.45,0.26,0.033,0.18,0.018);
  const dialX=rl?-1.19:0, dialY=rl?1.08:0.99;
  cyl(root,ivory,dialX,dialY,0.04,0.43,0.14,'z');
  ring(root,brass,dialX,dialY,0.11,0.433,0.036);
  repeat(13,i=>{
    const a=(i-6)*0.21;
    box(root,dark,dialX+0.349*Math.sin(a),dialY+0.349*Math.cos(a),0.119,0.012,i%3?0.044:0.08,0.01).rotation.z=-a;
  });
  const needle=segment(root,0xc92b26,0.017);
  cyl(root,ink,dialX,dialY,0.14,0.05,0.042,'z');
  const glow=mat(0xffbf49);
  const meter=label(root,dialX,dialY-0.19,0.18,0.56,0.176,1,true);
  const bands=[];
  const colors=[0x17171a,0x803e25,0xd7222c,0xf07e14,0xffcf00,0x078747,0x214bba,0x78368a,0x888888,0xffffff];
  let blade,coil;
  if(rl){
    blade=segment(root,brass,0.052);
    for(const x of [-1.85,-0.95,-0.49,1.65]) pin(x,1.94);
    wire(-0.95,1.94,1.65,1.94);
    for(const x of [-0.49,1.65]) wire(x,1.94,x,1.16);
    wire(-0.49,1.16,1.65,1.16);
    coil=makeHelixSpring(vp,13,0.19,0.029,0xde8549);
    coil.rotation.z=-Math.PI/2;coil.position.set(0.58,1.94,0);coil.scale.y=1.81;root.add(coil);
    cyl(root,brass,0.58,1.12,0,0.14,0.18);
    ball(root,glow,0.58,1.42,0,0.24);
  } else {
    wire(-1.85,1.94,1.65,1.94);
    cyl(root,glow,0,1.94,0,0.225,1.72,'x');
    for(const x of [-0.61,-0.33,-0.05,0.62]) bands.push(cyl(root,mat(0xbf923c),x,1.94,0,0.231,0.086,'x'));
  }
  return {blade,needle,charges,update(st,m) {
    const open=rl && st.switchState==='open';
    const solution=rl?solveRL(st.inductance,st.resistance,st.voltage,st.switchState,st.simTime,st.iStart):null;
    const I=rl?solution.current:st.volt/st.res;
    if(rl){
      blade.setEnds([-1.85,1.94,0],open?[-1.08,2.44,0]:[-0.95,1.94,0]);
      coil.scale.x=coil.scale.z=0.76+0.15*Math.sqrt(st.inductance);
      glow.emissiveIntensity=open?clamp(Math.abs(solution.emf)/Math.max(4,st.voltage*0.6),0,1.35):0;
    } else {
      glow.emissiveIntensity=I/12;
      // Two significant digits and a black (×1) or gold (×0.1) multiplier.
      const digits=st.res<10?10*st.res:st.res;
      bands[0].material.color.setHex(colors[Math.floor(digits/10)]);
      bands[1].material.color.setHex(colors[digits%10]);
      bands[2].material.color.setHex(st.res<10?0xbf923c:colors[0]);
    }
    meter.write(rl?'|ε| V':'0–12 A');
    const fraction=rl?Math.abs(solution.emf)/Math.max(6,Math.ceil(st.voltage*1.2)):I/12;
    const a=(clamp(fraction,0,1)-0.5)*2.52;
    needle.setEnds([dialX,dialY,0.145],[dialX+0.32*Math.sin(a),dialY+0.32*Math.cos(a),0.145]);
    const path=open?openPath:closedPath;
    const progress=rl?st.phase*0.045:st.t*clamp(0.4+I*0.32,0.4,2.8)/6;
    const lengths=path.slice(1).map(([x,y],i)=>Math.hypot(x-path[i][0],y-path[i][1]));
    const total=lengths.reduce((a,b)=>a+b,0);
    charges.forEach((p,i)=>{
      p.visible=!rl||I>0.06;
      p.material=open?cyan:amber;
      let dist=((progress+i/charges.length)%1)*total;
      let j=0;
      while(j<lengths.length-1 && dist>lengths[j]) dist-=lengths[j++];
      const u=dist/lengths[j];
      p.position.set(...path[j].map((v,n)=>v+(path[j+1][n]-v)*u),0.065);
    });
    return rl?['RL · Anahtar '+m.row[0]+'    τ '+m.row[3]+' s','I '+m.row[4]+' A    ε '+m.row[5]+' V']:
      ['Ohm yasası · '+st.volt+' V    '+st.res+' Ω','I '+m.row[2]+' A     P '+m.row[3]+' W'];
  }};
}

function refraction({root,box,ball,segment,ring,mat,metal,brass,cyan,ivory,dark}) {
  const y=1.42, origin=[0,y,0], red=mat(0xff3825,1,0.74);
  box(root,dark,0,0.065,0,4.7,0.13,1.2);
  const block=box(root,mat(0x27bee6,0.38),0,0.78,0,4.3,1.28,0.94);
  ring(root,brass,0,y,-0.55,1.24,0.032);
  repeat(72,i=>{
    const a=i*Math.PI/36;
    box(root,metal,1.2*Math.sin(a),y+1.2*Math.cos(a),-0.55,0.016,i%3?0.07:0.15,0.02).rotation.z=-a;
  });
  repeat(18,i=>box(root,ivory,0,0.23+i*0.14,0.035,0.011,0.071,0.01));
  const incoming=segment(root,red), outgoing=segment(root,cyan), reflected=segment(root,red,0.008);
  const source=segment(root,dark,0.085);
  const dots=repeat(6,i=>ball(root,i<3?red:cyan,0,0,0,0.047));
  return {incoming,outgoing,reflected,dots,update(st,m) {
    const i=st.thetaI*D, r=Math.asin(Math.sin(i)/st.n2);
    const p=[-Math.sin(i)*1.08,Math.cos(i)*1.08,0],q=[Math.sin(r)*1.08,-Math.cos(r)*1.08,0];
    const at=(p,t)=>p.map((n,j)=>origin[j]+n*t);
    incoming.setEnds(at(p,1),origin);outgoing.setEnds(origin,at(q,1));
    source.setEnds(at(p,1),at(p,1.21));
    reflected.setEnds(origin,at([-p[0],p[1],0],0.72));
    reflected.visible=st.n2>1.02 && st.thetaI>0;
    block.material.opacity=0.2+(st.n2-1)*0.3;
    dots.forEach((dot,j)=>{
      const u=(st.t*0.85/(j<3?1:st.n2)+(j%3)/3)%1;
      dot.position.set(...(j<3?at(p,1-u):at(q,u)));
    });
    return ['Snell yasası · hava → n = '+m.row[1],'Geliş '+m.row[0]+'°    Kırılma '+m.row[2]+'°'];
  }};
}

function shadow({root,group,cyl,ball,box,segment,mat,rail,brass,metal,dark,ivory,amber,cyan}) {
  rail(root,0,0.14,0,5.4,54);
  const mounts=repeat(3,()=>{
    const g=group(root);
    cyl(g,metal,0,0.84,0,0.028,1.28);
    box(g,brass,0,0.26,0,0.28,0.08,0.4);
    return g;
  });
  const source=ball(mounts[0],mat(0xffb022,1,1.1),0,1.49,0,1);
  const obstacle=ball(mounts[1],dark,0,1.49,0,1);
  const screen=cyl(mounts[2],ivory,0,1.49,0,1.23,0.048,'x');
  const discs=[0x8297ac,0x122136,0x536b80].map((m,i)=>cyl(mounts[2],m,-0.03-i*0.012,1.49,0,1,0.009,'x'));
  const rays=repeat(4,i=>segment(root,i<2?amber:cyan,0.009));
  const edges=repeat(4,i=>segment(root,i<2?amber:cyan,0.009));
  const earth=mat(0x2465ba);
  return {source,obstacle,screen,discs,mounts,update(st) {
    const s=solveShadow(st.mode,st.rSource,st.rObj,st.dSrcObj,st.dObjScr);
    const unit=Math.min(5/(s.d1+s.d2+s.rS),1.2/Math.max(s.rPenumbra,s.rS));
    const x0=-unit*(s.d1+s.d2)/2,x1=x0+unit*s.d1,x2=-x0;
    mounts.forEach((g,i)=>g.position.x=[x0,x1,x2][i]);
    source.scale.setScalar(s.isPoint?0.035:s.rS*unit);
    obstacle.scale.setScalar(s.rO*unit);
    obstacle.material=st.mode==='lunar'?earth:dark;
    screen.material=st.mode==='solar'?earth:ivory;
    [s.rPenumbra,s.rUmbra,s.rAntumbra].forEach((v,i)=>{
      discs[i].visible=v>0;
      discs[i].scale.x=discs[i].scale.z=v*unit;
    });
    rays.forEach((ray,i)=>{
      const sign=i%2?-1:1;
      const at=[x1,1.49+sign*s.rO*unit,0];
      ray.setEnds([x0,1.49+(i<2?-sign:sign)*s.rS*unit,0],at);
      edges[i].setEnds(at,[x2,1.49+sign*(i<2?s.rPenumbra:s.rUmbraSigned)*unit,0]);
    });
    return [s.status,(s.hasAnnular ? 'Halkalı '+fmt(s.rAntumbra,2) : 'Tam '+fmt(s.rUmbra,2))+' · Dış '+fmt(s.rPenumbra,2)+' birim'];
  }};
}

function scattering({root,group,box,cyl,ball,ring,mat,metal,brass,dark,cyan,amber,rail}) {
  const radius=1.14, x=0.35, y=1.43;
  rail(root,0,0.13,0,5.4,54);
  const detector=group(root,x,y,0);
  ring(detector,dark,0,0,-0.06,radius,0.091);
  ring(detector,cyan,0,0,0.035,radius,0.018);
  repeat(36,i=>{
    const a=i*Math.PI/18;
    box(detector,i%3?metal:brass,1.19*Math.cos(a),1.19*Math.sin(a),0.03,i%3?0.05:0.12,0.019,0.03).rotation.z=a;
  });
  cyl(root,metal,-2.12,0.74,0,0.062,1.2);
  cyl(root,dark,-2.14,y,0,0.31,0.82,'x');
  cyl(root,brass,-1.62,y,0,0.14,0.28,'x');
  const foil=box(detector,mat(0xffbc29),0,0,0,0.046,0.91,0.59);
  cyl(detector,metal,0,-0.82,-0.08,0.031,0.71);
  const atom=group(root,2.25,1.44,0);
  const core=ball(atom,amber,0,0,0,0.11);
  const shells=[0.31,0.54].map(r=>ring(atom,cyan,0,0,0,r,0.012));
  const cloud=ball(atom,mat(0xffc172,0.33),0,0,0,0.53);
  const electrons=repeat(5,()=>ball(atom,cyan,0,0,0,0.052));
  const particles=repeat(48,()=>ball(detector,amber,0,0,0,0.034));
  const flashes=repeat(60,()=>ball(detector,cyan,0,0,0.06,0.087));
  return {particles,flashes,foil,core,shells,cloud,update(st,m) {
    foil.material.color.setHex(({29:0xbe6538,47:0xc6d4ea,79:0xffbd24})[st.foilZ]);
    core.visible=st.model!=='thomson';cloud.visible=!core.visible;
    shells.forEach(s=>s.visible=st.model==='bohr');
    electrons.forEach((e,i)=>{
      const a=i*2*Math.PI/5+(cloud.visible?0:(Number(st.t)||0)*(i<2?2:1));
      const r=cloud.visible?0.36:i<2?0.31:0.54;
      e.position.set(r*Math.cos(a),r*Math.sin(a),0);
    });
    particles.forEach((mesh,i)=>{
      const p=st.particles[i]; mesh.visible=!!p;
      if(!p)return;
      const r=radius*clamp((p.s-0.45)/0.55,0,1);
      mesh.position.set(p.s<0.45?-1.83*(1-p.s/0.45):r*Math.cos(p.theta),r*Math.sin(p.theta),0);
    });
    flashes.forEach((mesh,i)=>{
      const p=st.flashes[i]; mesh.visible=!!p;
      if(!p)return;
      mesh.position.set(radius*Math.cos(p.theta),radius*Math.sin(p.theta),0.07);
      mesh.scale.setScalar(p.life);
    });
    return [m.row[0]+' · Z = '+st.foilZ+'    '+st.energyMeV+' MeV','d₀ '+m.row[3]+' fm     Geri saçılma %'+m.row[5]];
  }};
}


function dopplerBench({vp,root,group,box,cyl,ring,ball,segment,mat,metal,ink,cyan,amber,dark,ivory}) {
  box(root,dark,0,.08,0,5.94,.16,.94);
  for(const d of [-1,1]){
    box(root,ivory,0,.163,d*.395,5.68,.009,.03);
    const x=d*2.56;
    cyl(root,ink,x,.09,-.65,.18,.18);
    cyl(root,metal,x,.45,-.65,.031,.56);
    cyl(root,dark,x,.8,-.65,.086,.25);
    repeat(6,i=>ring(root,metal,x,.73+i*.036,-.65,.088,.01,'y'));
    ball(root,d>0?cyan:amber,x,.925,-.65,.083);
  }
  repeat(17,i=>box(root,ivory,(i-8)*.33,.164,0,.17,.008,.02));
  const src=group(root), jet=group(src,0,.78,0), van=group(src,0,.16,0);
  airframe(vp,jet,true);
  jet.scale.setScalar(1.35);
  const red=0xe13231;
  for(const d of [-1,1]){
    box(van,ink,-.153,.323,d*.214,.006,.324,.008);
    box(van,metal,-.089,.305,d*.224,.058,.015,.009);
    box(van,ink,.193,.328,d*.204,.011,.178,.018);
    box(van,metal,.249,.223,d*.211,.047,.012,.011);
    box(van,ink,.377,.327,d*.25,.045,.046,.022);
    segment(van,ink,.008,[.343,.321,d*.168],[.376,.327,d*.247]);
    box(van,amber,-.489,.179,d*.163,.017,.064,.043);
  }
  repeat(4,i=>box(van,metal,.493,.144+i*.017,0,.018,.006,.205));
  box(van,ink,0,.127,0,.95,.093,.39);
  const body=objectTools(fabrication(vp));
  body.mesh(van,ivory,body.shell([[.106,0,0],[.107,.426,.173],[.144,.476,.204],[.239,.483,.206],[.264,.462,.201],[.283,.387,.197,-.071],[.297,.33,.208,-.151],[.466,.326,.206,-.151],[.506,.319,.197,-.151],[.523,.284,.169,-.151],[.524,0,0,-.151]],.19));
  body.mesh(van,body.glaze(0x164165,.91),body.shell([[.273,.131,.192,.291],[.33,.115,.19,.276],[.431,.083,.178,.24],[.438,0,0,.24]],.26));
  body.box(van,ivory,.248,.44,0,.211,.029,.377);
  for(const d of [-1,1]){
    body.box(van,ink,-.336,.387,d*.207,.159,.11,.012);
    body.box(van,steel,-.485,.332,d*.109,.011,.296,.009);
    body.box(van,rubber,-.479,.139,d*.126,.036,.036,.144);
    body.pipe(van,ivory,.009,[.312,.438,d*.16],[.356,.363,d*.173],[.396,.277,d*.168]);
  }
  body.mesh(van,ink,body.shell([[.517,.116,.162],[.537,.111,.173],[.548,.083,.174],[.548,0,0]],.33));
  body.mesh(van,body.glaze(0x2b91dc,.6),body.shell([[.544,.078,.177],[.586,.075,.172],[.598,.061,.152],[.599,0,0]],.38));
  for(const d of [-1,1]){
    for(let j=0;j<3;j++)body.box(van,cyan,0,.569,d*(.053+j*.039),.146,.029,.03);
    body.pipe(van,ink,.008,[.175,.086,d*.228],[.216,.165,d*.228],[.31,.211,d*.228],[.399,.165,d*.228],[.424,.086,d*.228]);
    body.pipe(van,ink,.008,[-.423,.086,d*.228],[-.395,.165,d*.228],[-.305,.211,d*.228],[-.211,.165,d*.228],[-.183,.086,d*.228]);
    body.box(van,rubber,-.484,.375,d*.094,.013,.179,.154);
    body.box(van,body.glaze(0x19405a,.93),-.494,.375,d*.094,.009,.161,.139);
    body.box(van,metal,-.486,.228,d*.047,.018,.021,.064);
  }
  for(const d of [-1,1]){
    box(van,red,0,.222,d*.21,.952,.051,.015);
    box(van,red,-.176,.387,d*.217,.171,.05,.014);
    box(van,red,-.176,.387,d*.217,.05,.171,.014);
    box(van,amber,.49,.215,d*.145,.024,.065,.07);
    for(const x of [-.305,.31]){
      const wheel=group(van,x,.101,d*.196);
      wheel.name='rollingWheel';
      cyl(wheel,ink,0,0,0,.101,.073,'z');
      cyl(wheel,metal,0,0,d*.041,.055,.013,'z');
      cyl(wheel,dark,0,0,d*.048,.021,.016,'z');
      for(let i=0;i<5;i++){
        const a=i*2*Math.PI/5;
        cyl(wheel,dark,.036*Math.cos(a),.036*Math.sin(a),d*.049,.007,.006,'z');
      }
    }
  }
  const waveMat=mat(0x00c5ea,.65,.28);
  const waves=repeat(32,()=>ring(root,waveMat,0,0,0,1,.006,'y'));
  const frontGeo=vp.track(new vp.THREE.TorusGeometry(1,.005,8,48,Math.PI));
  const frontMat=mat(0x2a9fc7,.39);
  const fronts=repeat(8,()=>{
    const arc=new vp.THREE.Mesh(frontGeo,frontMat);
    root.add(arc);
    return arc;
  });
  const shock=[segment(root,amber,.016),segment(root,amber,.016)];
  return {src,jet,van,update(s){
    const mach=s.vSource/s.vWave, span=5.1;
    const x=src.position.x=(s.srcX-.5)*span;
    jet.visible=resolveDopplerVehicle(s.arac,s.vSource)==='jet';
    van.visible=!jet.visible;
    const y=jet.visible?.78:.72;
    for(const w of van.children)if(w.name==='rollingWheel')w.rotation.z=-x/.101;
    waves.forEach((w,i)=>{
      const wave=s.waves[i];
      w.visible=!!wave && wave.r*span>.115 && wave.r*span<2.36;
      if(!w.visible)return;
      w.position.set((wave.x-.5)*span,y,0);
      w.scale.set(wave.r*span,wave.r*span,1);
    });
    fronts.forEach((f,i)=>{
      const wave=waves[i*4];
      f.visible=wave.visible;
      if(f.visible){f.position.copy(wave.position);f.scale.copy(wave.scale);}
    });
    shock.forEach((line,i)=>{
      line.visible=mach>=1;
      if(line.visible){
        const angle=Math.asin(1/mach);
        line.setEnds([x,y,0],[x-2.24*Math.cos(angle),y,(i?1:-1)*2.24*Math.sin(angle)]);
      }
    });
    return [jet.visible?'Jet · Mach '+fmt(mach,2):'Ambulans · Mach '+fmt(mach,2),'f₀ = '+fmt(s.f0,0)+' Hz'];
  }};
}

const models={
  ...discoveryModels,
  '9.2.1-kumpas':gauge, '9.2.6-destek':route, '9.4.3-destek':calorimetry,
  '10.2.1-destek':mechanics, '10.3.2-destek':circuit, '11.1.2-destek':mechanics,
  '11.2.11-ozinduksiyon':circuit, '11.3.1-golge':shadow, '11.3.5-destek':refraction,
  '12.4.7-rutherford':scattering,
  '9.4.1-genlesme':thermalExpansion,
  '10.4.6-doppler':dopplerBench,
  '11.1.10-kepler':keplerOrrery,
  '11.2.1-elektroskop':electroscopeRig,
  '11.2.2-zengin':capacitorRig,
  '11.2.8-lorentz':lorentzRig,
  '12.1.1-makineler':simpleMachinesRig,
  '12.2.2-bhh':bhhRig,
  '12.4.2-compton':comptonRig
};

export function createStudioRig(sim){
  const build=models[sim.code.slice(4)];
  if(!build) return null;
  const camera=build===dopplerBench?[.25,4.95,5.7]:build===keplerOrrery?[.6,6.65,4.6]:
    build===comptonRig?[-2.85,5.6,5.1]:
    build===capacitorRig?[3.25,3.86,6.5]:
    build===lorentzRig||build===electroscopeRig?[.32,2.75,7.2]:
    build===shadow?[-4.6,3.15,6.6]:build===route?[0,6.4,4.6]:undefined;
  return {
    setup3D(vp,state) { return apparatus(vp,sim,state,build,camera); },
    update3D(vp,ctx,st) { ctx.update(st); }
  };
}
