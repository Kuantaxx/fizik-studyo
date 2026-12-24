import {objectTools,carTrim} from './studio_objects.js';
import { fabrication, coachwork } from './studio_fabrication.js';
import { clamp } from './math.js';
import { WORLDS, ASTRO_TARGETS, LAMP_RGB, PIGMENT_RGB } from '../sims/grade9/physics_six_worlds.js';
import { DEVICES_912, CAREER_CARDS_914, CLASSIFY_CASES_912, SCIENTISTS_ALT,
  inspectDevice, chooseCareer, missionOrbit, prismSpectrum } from '../sims/grade9/unit1_alternatives.js';

const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const tau=2*Math.PI;
const units=m=>m.metrics.map(v=>[v.value,v.unit].filter(Boolean).join(' '));

// A new screen can be selected without resetting the viewport or the experiment clock.
function stations(k,key,build) {
  const cache=new Map();
  return {cache,update(st,m){
    const index=key(st);
    if(!cache.has(index)){
      const g=k.group(k.root);
      g.name=String(index);
      cache.set(index,{g,draw:build({...k,root:g},index)});
    }
    for(const [id,slot] of cache)slot.g.visible=id===index;
    this.active=cache.get(index);
    return this.active.draw(st,m);
  }};
}

function words(text,n) {
  const lines=[''];
  for(const word of text.split(' ')){
    if(lines.at(-1).length+word.length>n)lines.push('');
    lines[lines.length-1]=(lines.at(-1)+' '+word).trim();
  }
  return lines;
}

function globe(k,x,y,z,r,color) {
  const {root,group,ring,mat,ball}=k;
  const g=group(root,x,y,z);
  ball(g,color,0,0,0,r);
  const grid=mat(0xb4e8ff,0.45);
  for(const h of [-0.6,0,0.6])ring(g,grid,0,h*r,0,Math.sqrt(1-h*h)*r,0.007,'y');
  for(let i=0;i<6;i++)ring(g,grid,0,0,0,r,0.006).rotation.y=i*Math.PI/6;
  return g;
}

function worlds(k){
  return stations(k,st=>st.activeScreen==='synthesis'?'summary':Number(st.worldIdx),(kit,id)=>{
    const {root,group,box,ball,ring,cyl,segment,mat,rail,pedestal,label,cyan,amber,ink,glass,brass,metal,dark,ivory}=kit;
    if([0,1,2,4,'summary'].includes(id)) kit.board(root,5.64,2.7,-1.28);
    if(id==='summary') {
      const core=ball(root,amber,0,1.43,0,0.36);
      const nodes=repeat(6,i=>{
        const x=2.06*Math.cos(i*tau/6),y=1.44+1.04*Math.sin(i*tau/6);
        segment(root,metal,0.014,[0,1.43,0],[x,y,0]);
        label(root,x,y-0.33,0,1.33,0.26,1).write(['Müzik','Biyoloji','Sanat','Kimya','Astronomi','Matematik'][i]);
        return ball(root,metal,x,y,0,0.19);
      });
      return (s,m)=>{
        nodes.forEach((n,i)=>n.material=s.solvedWorlds?.has(WORLDS[i].id)?cyan:metal);
        core.material=Number(s.coreChoice)===3?cyan:amber;
        return ['Ortak kavramlar · '+m.row[0],m.row[1]+' · '+m.row[2]];
      };
    }
    if(id===0){
      const wood=mat(0x873f21);
      box(root,wood,0,1,0,5.42,.39,.86);
      for(const y of [.8,1.197]){
        box(root,0xcd853e,0,y,0,5.52,.064,.92);
        box(root,brass,0,y,.462,5.46,.012,.008);
      }
      for(const x of [-2.58,2.58]){
        box(root,dark,x,1,0,.086,.4,.886);
        cyl(root,brass,x,1.32,0,.079,.18);
        for(const z of [-.28,.28])cyl(root,metal,x,1.256,z,.038,.05);
      }
      for(const x of [-1.74,0,1.74]){
        cyl(root,ink,x,1,.434,.133,.012,'z');
        ring(root,brass,x,1,.443,.139,.014);
        for(const h of [-.065,0,.065])box(root,metal,x,1+h,.451,.24,.013,.013);
      }
      segment(root,metal,.012,[-2.58,1.4,0],[-2.4,1.71,0]);
      segment(root,metal,.012,[2.58,1.4,0],[2.4,1.71,0]);
      cyl(root,brass,-2.4,1.47,0,.039,.49);
      rail(root,0,0.67,0.28,4.8,80);
      for(const x of [-2.48,2.48])pedestal(root,x,0,0.91);
      cyl(root,dark,0,1.235,0,0.32,0.014);
      ring(root,brass,0,1.25,0,0.34,0.018,'y');
      const bridge=box(root,ivory,0,1.48,0,0.13,0.51,0.53);
      bridge.name='bridge';
      box(root,ivory,2.4,1.48,0,0.13,0.51,0.53);
      const tail=segment(root,metal);
      const string=repeat(32,()=>segment(root,amber,0.013));
      return (s,m)=>{
        bridge.position.x=2.4-0.06*s.stringLen;
        tail.setEnds([-2.4,1.71,0],[bridge.position.x,1.71,0]);
        const osc=Math.sin(s.phase*clamp(9588/s.stringLen*0.065,8,30));
        const point=u=>[bridge.position.x+0.06*s.stringLen*u,1.71+Math.sin(u*Math.PI)*osc*(0.09+s.stringLen*0.002),0];
        string.forEach((l,i)=>l.setEnds(point(i/32),point((i+1)/32)));
        return ['Müzik · titreşen tel',m.row[1]+' cm    '+m.row[2]+' Hz    '+m.row[3]];
      };
    }
    if(id===1){
      const eye=ball(root,glass,1.12,1.34,0,1.11);
      ring(root,metal,1.12,1.34,0,1.11,0.037);
      const lens=ball(root,mat(0x55cdee,0.68),0.26,1.34,0,0.61);
      const target=segment(root,amber,0.057);
      const retina=ball(root,cyan,2.16,1.09,0,0.09);
      retina.name='retina';
      const rays=repeat(6,()=>segment(root,amber,0.012));
      pedestal(root,eye.position.x,0,0.25);
      return (s,m)=>{
        const x=-0.36-s.objDist*0.59,ideal=82-(s.objDist-1)*14;
        lens.scale.set(0.12+s.lensFocus*0.003,1,1);
        target.setEnds([x,1.34,0],[x,1.85,0]);
        const blur=(s.lensFocus-ideal)*0.008;
        retina.scale.setScalar(1+Math.abs(blur)*4);
        for(let i=0;i<3;i++){
          const p=[0.26,1.34+(i-1)*0.46,0];
          rays[i].setEnds([x,1.85,0],p);
          rays[i+3].setEnds(p,[2.16,1.09-blur*(i-1),0]);
        }
        return ['Göz merceği · retina','Cisim '+m.row[1]+' m    Netlik %'+m.row[3]];
      };
    }
    if(id===2){
      pedestal(root,-2,0,1.72);pedestal(root,0,0,0.79);pedestal(root,2,0,1.72);
      cyl(root,ink,-2.2,1.74,0,0.31,0.62,'x');
      const swatch=box(root,mat(0xffffff),0,0.8,0,1.6,0.15,0.98);
      const lamp=segment(root,mat(0xffffff,1,0.65),0.056,[-1.88,1.74,0],[0,0.88,0]);
      const out=segment(root,mat(0xffffff,1,0.72),0.056,[0,0.88,0],[2,1.74,0]);
      out.name='out';
      ball(root,out.material,2,1.74,0,0.25);
      return (s,m)=>{
        const a=LAMP_RGB[s.lampIdx],b=PIGMENT_RGB[s.pigmentIdx];
        lamp.material.color.set(a.hex);lamp.material.emissive.set(a.hex);swatch.material.color.set(b.hex);
        out.material.color.setRGB(a.r*b.r,a.g*b.g,a.b*b.b);
        out.material.emissive.copy(out.material.color);
        out.visible=!!out.material.color.getHex();
        return [m.row[1]+' · '+m.row[2],'Yansıyan renk · '+m.row[3]];
      };
    }
    if(id===3){
      cyl(root,dark,0,0.14,0,1.1,0.28);
      const hot=ring(root,mat(0xff641d),0,0.29,0,0.75,0.067,'y');
      hot.name='hot';
      cyl(root,glass,0,1.38,0,0.88,1.99);
      cyl(root,mat(0x248ddd,0.26),0,1.12,0,0.83,1.42);
      ring(root,metal,0,2.38,0,0.88,0.03,'y');
      const grains=repeat(36,()=>box(root,ivory,0,0,0,0.098,0.098,0.098));
      return (s,m)=>{
        const f=(s.tempC-10)/85;
        hot.material.emissive.setHex(0xff641d);hot.material.emissiveIntensity=f;
        grains.forEach((g,i)=>{
          const a=i*2.4+s.phase*m.plot.point.y*(0.45+i%3*0.2);
          g.position.set(0.67*Math.cos(a),0.5+1.24*Math.abs(Math.sin(i+a*0.55)),0.49*Math.sin(a));
          g.rotation.set(a,i,a/3);
        });
        return ['Şekerin çözünmesi · '+s.tempC+' °C','Bağıl hız '+m.row[2]];
      };
    }
    if(id===4){
      globe(kit,-2,1.3,0,0.57,0x205dc1);
      const star=ball(root,mat(0xffffff,1,0.55),2,1.3,0,1);
      star.name='star';
      const path=segment(root,metal,0.012);
      const photon=ball(root,amber,0,1.3,0,0.086);
      photon.name='photon';
      return (s,m)=>{
        const obj=ASTRO_TARGETS[s.targetIdx];
        star.scale.setScalar(obj.radius);
        star.material.color.set(obj.color);star.material.emissive.set(obj.color);
        star.position.x=0.2+obj.logDist*0.097;
        path.setEnds(star.position.toArray(),[-2,1.3,0]);
        photon.position.x=star.position.x-(star.position.x+2)*s.photonU;
        return [obj.name+' · '+obj.distLabel,'Işık süresi '+obj.timeLabel+' · logaritmik ölçek'];
      };
    }
    rail(root,0,0.31,0,4.7,50);
    const car=group(root,0,0.53,0);
    car.name='car';
    box(car,amber,0,0.14,0,0.56,0.19,0.33);
    for(const x of [-0.17,0.17])cyl(car,dark,x,-0.025,0,0.091,0.4,'z');
    const segments=repeat(3,()=>segment(root,cyan,0.021));
    const marker=ball(root,amber,0,0,-0.4,0.084);
    box(root,ink,0,1.71,-0.48,5.05,1.87,0.1);
    return (s,m)=>{
      const point=t=>[-2.35+t*4.7/6,0.96+0.15*m.plot.curveFn(t),-0.4];
      segments.forEach((p,i)=>p.setEnds(point(i*2),point(i*2+2)));
      marker.position.set(...point(m.plot.point.x));
      car.position.x=-2.35+0.47*m.plot.point.y;
      return ['Konum – zaman · '+m.row[1]+' s','x '+m.row[2]+' m     v '+m.row[3]+' m/s'];
    };
  });
}

function satellite(k,x,y,z,scale=1){
  const {root,group,box,cyl,ink,brass,cyan,metal}=k;
  const g=group(root,x,y,z);
  g.scale.setScalar(scale);
  box(g,brass,0,0,0,0.84,0.85,0.76);
  cyl(g,metal,0,0,0,0.06,3,'x');
  for(const side of [-1,1]){
    box(g,ink,side*1.43,0,0,1.54,0.8,0.068);
    for(let i=-3;i<=3;i++) box(g,cyan,side*1.43+i*0.21,0,0.043,0.012,0.77,0.008);
    box(g,metal,side*1.43,0,0.043,1.52,0.014,0.01);
  }
  cyl(g,metal,0,0.58,0,0.1,0.37,'y',0.45);
  cyl(g,ink,0,0,0.45,0.24,0.22,'z');
  cyl(g,cyan,0,0,0.58,0.16,0.05,'z');
  return g;
}

function choices(k,items,positions,select){
  return items.map((title,i)=>{
    const [x,y,z]=positions[i];
    const pin=k.ball(k.root,k.cyan,x,y,z,0.115);
    k.label(k.root,x,y+0.203,z,0.23,0.19,1).write(String(i+1));
    k.button(pin,title,s=>select(s,i));
    return pin;
  });
}

function devices(k){
  return stations(k,s=>s.activeScreen==='classify'?'cases':Number(s.deviceIdx),(kit,id)=>{
    const {root,group,box,ring,ball,cyl,mat,segment,pedestal,label,glass,cyan,amber,brass,ink,dark,metal,ivory}=kit;
    if(id==='cases'){
      const prompt=label(root,0,2.05,0,4.95,0.76,2);
      const tiles=repeat(8,i=>{
        const x=(i%4-1.5)*1.33,y=i<4?1.23:0.51;
        const tile=box(root,ink,x,y,0,1.24,0.53,0.23);
        cyl(root,metal,x,0.69,-0.12,0.027,1.35);
        label(root,x,y,0.14,1.18,0.32,1,true).write(['Mekanik','Termodinamik','EM','Optik','Katı hâl','Atom','Nükleer','Plazma'][i]);
        kit.button(tile,'Alt dal '+(i+1),st=>{
          st.guessBranch=i;
          k.sim.onControlChange(st,'guessBranch');
          st.syncUI?.();
        });
        return tile;
      });
      return (s,m)=>{
        prompt.write(...words(CLASSIFY_CASES_912[s.caseIdx].text,39));
        tiles.forEach((o,i)=>o.material=Number(s.guessBranch)===i?(m.row[2]==='Doğru'?cyan:amber):ink);
        return ['Alt dallar · '+m.row[0],m.row.slice(1).join('   ·   ')];
      };
    }
    const dev=DEVICES_912[id];
    if([1,2,4,5].includes(id)) kit.board(root,5.6,2.73,-1.23);
    const light=mat(0x3ac9ff,1,0.6);
    let positions,animate=()=>{};
    if(id===0){
      const phone=objectTools(fabrication(k.vp));
      const shell=phone.mesh(root,metal,phone.shell([[-.221,0,0],[-.22,.686,1.222],[-.192,.754,1.278],[-.135,.771,1.302],[-.028,.771,1.302],[.022,.75,1.28],[.024,0,0]],.14),0,1.33,0);
      shell.rotation.x=Math.PI/2;
      for(const d of [-1,1]){
        phone.box(root,metal,d*.765,1.81,0,.037,.295,.057);
        phone.box(root,ink,d*.702,1.33,.108,.028,2.46,.032);
        for(let i=0;i<9;i++)phone.cyl(root,ink,d*(.192+i*.044),.029,-.106,.013,.031);
      }
      for(let i=0;i<6;i++){
        const x=-.59+i*.026;
        phone.pipe(root,0xc78944,.004,[x,2.06,.18],[x,1.923,.18],[x+.193,1.805,.18]);
      }
      for(const x of [-.35,0,.35]){
        phone.spun(root,metal,x,2.23,.314,[[.089,-.074],[.137,-.079],[.147,-.033],[.146,.01],[.138,.032],[.104,.048],[.091,.044],[.089,-.074]],'z');
        phone.hoop(root,dark,x,2.23,.359,.103,.007);
        phone.cyl(root,ink,x,2.23,.334,.096,.022,'z');
        for(const a of [0,1,2,3,4,5,6,7]){
          const vane=phone.group(root,x,2.23,.35);vane.rotation.z=a*Math.PI/4;
          phone.box(vane,0x2a3948,.059,.012,0,.038,.051,.003).rotation.z=.34;
        }
      }
      phone.box(root,brass,.314,1.61,.227,.263,.338,.042);
      for(let i=0;i<9;i++)phone.box(root,dark,.314,1.47+i*.034,.252,.215,.016,.018);

      repeat(11,i=>box(root,brass,.61,.48+i*.144,.184,.072,.034,.035));
      box(root,ink,0,1.33,0,1.47,2.55,0.22);
      box(root,0x116458,0,1.33,0.14,1.31,2.37,0.063);
      for(const x of [-0.35,0,0.35]){
        cyl(root,brass,x,2.23,0.205,0.15,0.13,'z');
        cyl(root,dark,x,2.23,0.295,0.12,0.1,'z');
      }
      for(const x of [-.35,0,.35]){
        ring(root,metal,x,2.23,.345,.107,.009);
        ball(root,mat(0x176289,.68),x,2.23,.344,.091).scale.z=.25;
        ball(root,ivory,x-.032,2.267,.367,.012);
      }
      for(let j=0;j<12;j++){
        box(root,brass,-.524+j*.093,1.284,.182,.029,.065,.015);
        box(root,ink,-.524+j*.093,.193,.178,.065,.082,.017);
      }
      box(root,dark,-0.23,1.63,0.27,0.53,0.52,0.12);
      repeat(11,i=>box(root,brass,-0.46+i*0.046,1.63,0.25,0.015,0.67,0.045));
      const pack=phone.group(root,0,.77,.267);pack.rotation.x=Math.PI/2;
      phone.mesh(pack,metal,phone.shell([[-.072,0,0],[-.07,.561,.451],[.036,.565,.456],[.066,.537,.423],[.068,0,0]],.16));
      phone.box(root,0x163348,0,.77,.339,1.058,.819,.011);
      phone.box(root,light,0,.77,.347,.919,.076,.01);
      for(let i=0;i<9;i++){
        phone.box(root,0x445966,-.41+i*.102,.549,.35,.072,.15,.008);
        phone.box(root,0x587285,-.186,1.116-.02*i,.35,.539,.007,.004);
      }
      for(const x of [-.466,.466])phone.box(root,brass,x,1.236,.232,.088,.113,.047);
      repeat(4,i=>ring(root,brass,0.37,1.63,0.245,0.08+i*0.036,0.014));
      positions=[[-0.36,2.21,0.41],[-0.26,1.61,0.42],[0,0.72,0.4],[0.39,1.61,0.39]];
    }else if(id===1){
      ring(root,ivory,0,1.39,0,0.93,0.4);
      ring(root,light,0,1.39,0.33,0.86,0.07);
      ring(root,brass,0,1.39,0.35,1.08,0.047);
      box(root,metal,0,0.47,0.81,0.6,0.86,0.53);
      box(root,dark,0,0.94,0.72,0.93,0.14,2.37);
      box(root,ivory,0,1.06,0.73,0.87,0.1,2.42);
      positions=[[0,2.28,0.42],[-1.08,1.44,0.46],[0,1.11,1.73],[1.08,1.44,0.46]];
    }else if(id===2){
      const sat=satellite(kit,0,1.57,0);
      cyl(sat,dark,0,-0.56,0,0.28,0.26,'y',0.12);
      const jet=cyl(sat,light,0,-0.99,0,0.011,0.58,'y',0.21);
      ring(root,metal,0,0.29,0,1.12,0.019,'y');
      animate=(s,f)=>{jet.scale.y=0.5+f;jet.position.y=-0.69-jet.scale.y*0.29;};
      positions=[[0,0.85,0.31],[-1.42,1.57,0.16],[1,0.29,0.49],[0,1.55,0.74]];
    }else if(id===3||id===6){
      if(id===6){
        for(const x of [-1.95,1.95]){
          for(let j=0;j<7;j++)cyl(root,metal,x+j*0.022,0.83,0,0.19,0.049,'x');
          pedestal(root,x,0,0.76);
        }
      }
      const wheel=group(root,0,1.3,0);
      wheel.name='wheel';
      wheel.rotation.x=-0.87;
      ring(wheel,metal,0,0,0,1.46,0.15);
      ring(wheel,light,0,0,0,1.11,id===6?0.18:0.045);
      repeat(16,i=>{
        const a=i*tau/16;
        box(wheel,i%2?brass:ink,1.45*Math.cos(a),1.45*Math.sin(a),0,0.54,0.21,0.43).rotation.z=a;
      });
      for(const x of [-1.38,1.38]) pedestal(root,x,0,1.24);
      const packet=ball(wheel,amber,0,0,0,0.109);
      ball(root,light,0,1.3,0,0.23);
      animate=(s,f)=>{
        const a=s.phase*(1+f*5);
        packet.position.set(1.11*Math.cos(a),1.11*Math.sin(a),0);
      };
      positions=id===3?[[0,1.32,0.39],[1.06,2,-0.63],[-0.9,2,-0.62],[-1.1,0.65,0.8]]:
        [[0,0.59,1.12],[0,1.3,0.48],[-1.45,1.35,0.23],[1.43,1.35,0.23]];
    }else if(id===4){
      const shop=fabrication(k.vp);
      carTrim(shop,coachwork(shop,root,5.25,0x2d8499,true),0x2d8499,true);
      for (const d of [-1,1]) {
        const hub=group(root,d*1.39,.49,1.06);
        ring(hub,metal,0,0,0,.28,.032);
        for(let i=0;i<6;i++)ring(hub,brass,0,.24+.051*i,-.25,.095,.014,'y');
      }
      positions=[[-1.6,0.51,1],[0,0.62,0.92],[1.38,1.13,0.88],[-0.49,1.28,0.64]];
    }else{
      for(const x of [-2.08,2.08]){
        pedestal(root,x,0,1.42);
        cyl(root,ink,x,1.42,0,0.39,0.76,'x');
      }
      cyl(root,glass,0,1.42,0,0.31,3.55,'x');
      box(root,dark,-1.45,0.25,0,1.12,0.5,0.74);
      const pt=t=>[-1.72+t*3.44,1.42+(t===0||t===1?0:0.23*(1-2*Math.abs((t*4%1)*2-1))),0];
      repeat(8,i=>segment(root,light,0.018,pt(i/8),pt((i+1)/8)));
      const pulses=repeat(6,()=>ball(root,amber,0,0,0,0.06));
      animate=(s,f)=>pulses.forEach((p,i)=>{
        const u=(s.phase*(0.45+f*1.05)+i/6)%1;
        const seg=Math.floor(8*u),a=pt(seg/8),b=pt((seg+1)/8);
        p.position.set(...a.map((x,j)=>x+(b[j]-x)*(8*u-seg)));
      });
      positions=[[-2.1,1.47,0.43],[0,1.46,0.36],[2.08,1.48,0.46],[-1.45,0.31,0.42]];
    }
    const pins=choices(kit,dev.hotspots.map(h=>h.label),positions,(s,i)=>inspectDevice(s,id,i));
    return (s,m)=>{
      const f=(s.loadPct-20)/80;
      light.emissiveIntensity=0.1+f*0.94;
      pins.forEach((p,i)=>p.material=i===Number(s.activeHotspot)?amber:cyan);
      animate(s,f);
      return [dev.name+' · '+units(m)[2],m.row[1]+' · '+m.row[2]];
    };
  });
}

function scientists(k){
  return stations(k,s=>s.activeScreen==='compare'?'timeline':Number(s.scientistIdx),(kit,id)=>{
    const {T,vp,root,group,box,ring,ball,cyl,mesh,segment,pedestal,rail,label,mat,cyan,amber,brass,ink,dark,metal,ivory,glass}=kit;
    if(id==='timeline'){
      rail(root,0,0.45,0,5,30);
      const pins=SCIENTISTS_ALT.map((sc,i)=>{
        const x=i-2.5;
        cyl(root,metal,x,0.23,0,0.04,0.44);
        label(root,x,0.96,0,0.96,0.20,1).write(sc.short);
        return ball(root,amber,x,0.66,0,0.12);
      });
      const board=label(root,0,1.97,0,5.18,1.55,6);
      return s=>{
        const sc=SCIENTISTS_ALT[s.scientistIdx];
        pins.forEach((p,i)=>p.material=Number(s.scientistIdx)===i?amber:s.testedScientists?.has(i)?cyan:dark);
        board.write(sc.method,...words(sc.contribution,53),...words(sc.daily,53));
        return [sc.name+'  ·  '+sc.era,sc.apparatus];
      };
    }
    const sc=SCIENTISTS_ALT[id];
    if([0,2,4,5].includes(id))kit.board(root);
    let update;
    if(id===0){
      rail(root,0,0.19,0,5.5,80);
      const wall=box(root,ink,-0.65,1.53,0,0.07,2.26,1.23);
      cyl(root,brass,wall.position.x,1.53,0.62,0.083,0.12,'z');
      const screen=box(root,ivory,0,1.53,0,0.08,2.27,1.26);
      screen.name='screen';
      const candle=cyl(root,brass,-2.45,1.82,0.65,0.083,0.59);
      pedestal(root,-2.45,0.65,1.53);
      ball(root,amber,candle.position.x,2.25,0.65,0.097);
      const image=segment(root,amber,0.055),ray=segment(root,cyan,0.017);
      segment(root,metal,0.012,[-2.45,1.53,0.65],[2.35,1.53,0.65]);
      update=s=>{
        const x=-0.65+s.screenCm*0.06, y=1.53-s.screenCm*0.024;
        screen.position.x=x;
        image.setEnds([x,1.53,0.65],[x,y,0.65]);
        ray.setEnds([-2.45,2.25,0.65],[x,y,0.65]);
      };
    }else if(id===1){
      pedestal(root,0,0,2.35);
      box(root,brass,0,2.34,0,3.92,0.084,0.11);
      ball(root,dark,0,2.34,0,0.125);
      cyl(root,glass,1.66,0.77,0,0.79,1.48);
      cyl(root,mat(0x259eda,0.32),1.66,0.57,0,0.769,1.06);
      const samples=[-1.66,1.66].map(x=>{
        segment(root,metal,0.016,[x,2.34,0],[x,0.74,0]);
        cyl(root,brass,x,0.48,0,0.49,0.05);
        return ball(root,mat(0xffffff),x,0.74,0,0.28);
      });
      update=(s,m)=>samples.forEach(o=>{
        o.material.color.copy(metal.color).lerp(brass.color,s.goldPct/100);
        o.scale.setScalar(Math.cbrt(10.49/m.plot.point.y));
      });
    }else if(id===2){
      const wheel=group(root,-1.09,1.36,0);
      wheel.name='wheel';
      pedestal(root,-1.09,-0.14,1.36);
      ring(wheel,brass,0,0,0,1.02,0.076);
      cyl(wheel,dark,0,0,0,0.18,0.58,'z');
      repeat(12,i=>{
        const a=i*tau/12;
        box(wheel,metal,0.53*Math.cos(a),0.53*Math.sin(a),0,1.06,0.043,0.12).rotation.z=a;
        box(wheel,0x985527,1.07*Math.cos(a),1.07*Math.sin(a),0,0.27,0.095,0.55).rotation.z=a+0.3;
      });
      const rod=segment(root,brass,0.046);
      const piston=cyl(root,metal,0,1.36,0.33,0.21,0.43,'x');
      cyl(root,glass,1.21,1.36,0.33,0.26,1.77,'x');
      pedestal(root,1.98,0.33,1.23);
      update=s=>{
        const a=-s.phase*(8+s.flowPct*0.48)*Math.PI/30;
        wheel.rotation.z=a;
        const dy=0.47*Math.sin(a),x=-1.09+0.47*Math.cos(a);
        piston.position.x=x+Math.sqrt(2.28**2-dy*dy);
        rod.setEnds([x,1.36+dy,0.33],[piston.position.x,1.36,0.33]);
      };
    }else if(id===3){
      const ramp=group(root,1.52,0.24,0);
      box(ramp,0x965a31,-1.56,-0.065,0,3.12,0.13,0.47);
      const marble=ball(ramp,brass,-3.12,0.134,0,0.134);
      marble.name='marble';
      for(let i=1;i<5;i++)cyl(ramp,amber,-3.12*(1-(i/4)**2),0.066,-0.24,0.064,0.174);
      const leg=segment(root,metal,0.055);
      update=(s,m)=>{
        const a=m.plot.point.y, end=Math.sqrt(16/a);
        ramp.rotation.z=-s.rampDeg*Math.PI/180;
        const t=Math.min(end,s.phase);
        marble.position.x=-3.12+3.12*a*t*t/16;
        const x=1.52-3.12*Math.cos(ramp.rotation.z);
        leg.setEnds([x,0,0],[x,0.24-3.12*Math.sin(ramp.rotation.z),0]);
      };
    }else if(id===4){
      const shape=new T.Shape();
      shape.moveTo(0,0);shape.lineTo(-1,-1);shape.lineTo(1,-1);shape.closePath();
      const prism=mesh(root,vp.track(new T.ExtrudeGeometry(shape,{depth:0.79,bevelEnabled:false})),glass,0,2.47,-0.395);
      const source=segment(root,ivory,0.025);
      const rays=prismSpectrum(45).rays.map(({col})=>{
        const color=mat(col,1,0.6);
        return [segment(root,color,0.009),segment(root,color,0.013)];
      });
      rays.forEach((pair,i)=>pair[1].name='spectrum-'+i);
      box(root,dark,0,0.34,0,3,0.16,1.13);
      box(root,ivory,2.31,1.42,0,0.055,2.03,0.91);
      update=s=>{
        const h=2.05,base=h*Math.tan(s.prismDeg*Math.PI/360);
        prism.scale.set(base,h,1);
        const prismData=prismSpectrum(s.prismDeg),start=[-0.44*base,2.47-0.44*h,0];
        source.setEnds([-2.47,start[1]+(2.47+start[0])*Math.tan(prismData.incident),0],start);
        prismData.rays.forEach((r,i)=>{
          const p=[r.x*h,2.47-r.y*h,0];
          rays[i][0].setEnds(start,p);
          rays[i][1].setEnds(p,[2.29,p[1]-(2.29-p[0])*Math.tan(r.out),0]);
        });
      };
    }else{
      cyl(root,glass,0,1.18,0,0.64,3.53,'x');
      for(const x of [-1.62,1.62]){
        pedestal(root,x,0,0.79);
        cyl(root,metal,x,1.18,0,0.66,0.16,'x');
      }
      const light=mat(0x58c7ff,1,0.57);
      segment(root,light,0.05,[-2.37,2.62,0],[-1.48,1.18,0]);
      const electrons=repeat(8,()=>ball(root,cyan,0,0,0,0.061));
      electrons[0].name='electron';
      update=(s,m)=>{
        const e=m.plot.point.y;
        light.color.setHSL((s.lightFreq-40)/85,0.93,0.51);
        light.emissive.copy(light.color);
        electrons.forEach((p,i)=>{
          p.visible=e>0;
          p.position.set(-1.49+((s.phase*(0.55+e*0.65)+i/8)%1)*2.98,1.18+0.21*Math.sin(i),0);
        });
      };
    }
    return (s,m)=>{
      update(s,m);
      return [sc.short+' · '+sc.apparatus,units(m).slice(0,3).join('    ')];
    };
  });
}

function makePbrCanvasTex(T, vp, w, h, drawFn, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const tex = vp.track(new T.CanvasTexture(c));
  if (srgb && T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makePbrEarth(kit, x, y, z, r) {
  const { root, group, T, vp } = kit;
  const g = group(root, x, y, z);
  const landPolys = [
    [[-165, 65], [-130, 70], [-82, 63], [-60, 46], [-80, 26], [-98, 18], [-112, 28], [-126, 48], [-148, 60]],
    [[-80, 10], [-60, 8], [-36, -8], [-46, -28], [-66, -53], [-74, -40], [-81, -6]],
    [[-52, 61], [-42, 81], [-18, 76], [-32, 62]],
    [[-9, 37], [2, 51], [14, 58], [28, 70], [44, 65], [40, 48], [26, 42], [14, 44], [2, 42]],
    [[-16, 16], [-6, 35], [12, 34], [33, 31], [44, 12], [50, 10], [38, -16], [22, -34], [14, -22], [8, 4], [-8, 6]],
    [[26, 41], [44, 65], [105, 73], [168, 66], [142, 48], [122, 38], [120, 22], [102, 10], [92, 22], [78, 8], [67, 25], [52, 26], [36, 36]],
    [[114, -22], [136, -12], [153, -26], [146, -38], [120, -34]]
  ];
  const drawPoly = (ctx, pts, W, H) => {
    ctx.beginPath();
    pts.forEach(([lon, lat], i) => {
      const px = ((lon + 180) / 360) * W, py = ((90 - lat) / 180) * H;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
  };
  const albedo = makePbrCanvasTex(T, vp, 512, 256, (ctx, W, H) => {
    const sea = ctx.createLinearGradient(0, 0, 0, H);
    sea.addColorStop(0, '#092042'); sea.addColorStop(0.25, '#0b3563'); sea.addColorStop(0.5, '#0a4a78'); sea.addColorStop(0.75, '#0b3563'); sea.addColorStop(1, '#092042');
    ctx.fillStyle = sea; ctx.fillRect(0, 0, W, H);
    const ice = ctx.createLinearGradient(0, 0, 0, 20);
    ice.addColorStop(0, '#eef6ff'); ice.addColorStop(1, 'rgba(238,246,255,0)');
    ctx.fillStyle = ice; ctx.fillRect(0, 0, W, 20);
    ctx.fillStyle = '#dcebf7'; ctx.fillRect(0, H - 14, W, 14);
    const fills = ['#2d6f4e', '#286446', '#dce8f2', '#357d58', '#5c7f4f', '#387554', '#867e4f'];
    landPolys.forEach((pts, idx) => {
      drawPoly(ctx, pts, W, H);
      ctx.strokeStyle = 'rgba(42,175,196,0.38)'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = fills[idx]; ctx.fill();
    });
    drawPoly(ctx, [[-10, 28], [28, 30], [32, 16], [-10, 18]], W, H);
    ctx.fillStyle = 'rgba(198,162,102,0.58)'; ctx.fill();
    drawPoly(ctx, [[26, 41.8], [44.5, 41.3], [44.2, 37.1], [35.8, 36.2], [27.2, 36.8]], W, H);
    ctx.fillStyle = '#e11d48'; ctx.fill();
    ctx.strokeStyle = '#f0c47a'; ctx.lineWidth = 1.4; ctx.stroke();
  }, true);
  const rough = makePbrCanvasTex(T, vp, 256, 128, (ctx, W, H) => {
    ctx.fillStyle = '#383838'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#d4d4d4';
    landPolys.forEach(pts => { drawPoly(ctx, pts, W, H); ctx.fill(); });
  }, false);
  const night = makePbrCanvasTex(T, vp, 256, 128, (ctx, W, H) => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    [[29, 41], [32.8, 39.9], [2.3, 48.8], [13.4, 52.5], [-0.1, 51.5], [31.2, 30], [77.2, 28.6], [116.4, 39.9], [139.7, 35.7], [-74, 40.7], [-118, 34]].forEach(([lon, lat]) => {
      const px = ((lon + 180) / 360) * W, py = ((90 - lat) / 180) * H;
      const gr = ctx.createRadialGradient(px, py, 0.5, px, py, 5.5);
      gr.addColorStop(0, 'rgba(255,214,138,0.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px, py, 5.5, 0, tau); ctx.fill();
    });
  }, true);
  const clouds = makePbrCanvasTex(T, vp, 512, 256, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H);
    let sd = 42;
    const rn = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    for (let i = 0; i < 85; i++) {
      const cx = rn() * W, cy = 20 + rn() * (H - 40), rx = 16 + rn() * 44, ry = 5 + rn() * 12;
      const gr = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
      gr.addColorStop(0, 'rgba(248,252,255,0.48)'); gr.addColorStop(1, 'rgba(248,252,255,0)');
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, rx, 0, tau); ctx.fill(); ctx.restore();
    }
  }, true);
  const surfMat = vp.track(new T.MeshStandardMaterial({
    map: albedo, roughnessMap: rough, emissive: 0xffd28a, emissiveMap: night, emissiveIntensity: 0.62, roughness: 0.85, metalness: 0.14
  }));
  const cloudMat = vp.track(new T.MeshStandardMaterial({ map: clouds, transparent: true, opacity: 0.56, depthWrite: false, roughness: 0.92 }));
  const atmoMat = vp.track(new T.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.18, side: T.BackSide, depthWrite: false }));
  const sphere = kit.mesh(g, vp.track(new T.SphereGeometry(r, 42, 28)), surfMat, 0, 0, 0);
  const cloudMesh = kit.mesh(g, vp.track(new T.SphereGeometry(r * 1.024, 36, 24)), cloudMat, 0, 0, 0);
  kit.mesh(g, vp.track(new T.SphereGeometry(r * 1.085, 32, 20)), atmoMat, 0, 0, 0);
  g.userData.spin = (ph) => { sphere.rotation.y = ph * 0.18; cloudMesh.rotation.y = ph * 0.24; };
  return g;
}

function makePbrMars(kit, x, y, z, r) {
  const { root, group, T, vp } = kit;
  const g = group(root, x, y, z);
  const albedo = makePbrCanvasTex(T, vp, 512, 256, (ctx, W, H) => {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#e8dfd5'); bg.addColorStop(0.08, '#c26036'); bg.addColorStop(0.5, '#b84c27'); bg.addColorStop(0.92, '#a84422'); bg.addColorStop(1, '#e8dfd5');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    let sd = 313;
    const rn = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    for (let i = 0; i < 40; i++) {
      const mx = rn() * W, my = 24 + rn() * (H - 48), mr = 14 + rn() * 44;
      const gr = ctx.createRadialGradient(mx, my, 2, mx, my, mr);
      gr.addColorStop(0, i % 3 === 0 ? 'rgba(84,32,18,0.42)' : 'rgba(222,126,74,0.28)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(mx, my, mr, 0, tau); ctx.fill();
    }
    // Valles Marineris canyon scar
    ctx.strokeStyle = 'rgba(66,24,12,0.65)'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(W * 0.24, H * 0.54); ctx.quadraticCurveTo(W * 0.36, H * 0.58, W * 0.48, H * 0.52); ctx.stroke();
    for (let i = 0; i < 55; i++) {
      const cx = rn() * W, cy = 22 + rn() * (H - 44), cr = 1.8 + rn() * 6.5;
      ctx.fillStyle = 'rgba(64,22,10,0.34)'; ctx.beginPath(); ctx.arc(cx, cy, cr, 0, tau); ctx.fill();
      ctx.strokeStyle = 'rgba(244,174,132,0.32)'; ctx.lineWidth = 0.9; ctx.stroke();
    }
  }, true);
  const bump = makePbrCanvasTex(T, vp, 256, 128, (ctx, W, H) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H);
    let sd = 313;
    const rn = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    for (let i = 0; i < 55; i++) {
      const cx = rn() * W, cy = 12 + rn() * (H - 24), cr = 1.5 + rn() * 5;
      ctx.fillStyle = '#404040'; ctx.beginPath(); ctx.arc(cx, cy, cr, 0, tau); ctx.fill();
      ctx.strokeStyle = '#d0d0d0'; ctx.lineWidth = 1; ctx.stroke();
    }
  }, false);
  const mMat = vp.track(new T.MeshStandardMaterial({ map: albedo, bumpMap: bump, bumpScale: 0.015, roughness: 0.88, metalness: 0.06 }));
  const halo = vp.track(new T.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.16, side: T.BackSide, depthWrite: false }));
  const sphere = kit.mesh(g, vp.track(new T.SphereGeometry(r, 36, 24)), mMat, 0, 0, 0);
  kit.mesh(g, vp.track(new T.SphereGeometry(r * 1.075, 28, 18)), halo, 0, 0, 0);
  g.userData.spin = (ph) => { sphere.rotation.y = ph * 0.14; };
  return g;
}

function makeDetailedSatellite(kit, scale = 1) {
  const { root, group, box, cyl, T, vp, metal, cyan } = kit;
  const g = group(root, 0, 0, 0);
  g.scale.setScalar(scale);
  const goldFoil = vp.track(new T.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.90, roughness: 0.26 }));
  const solarTex = makePbrCanvasTex(T, vp, 256, 128, (ctx, W, H) => {
    ctx.fillStyle = '#0c234a'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(186,230,253,0.48)'; ctx.lineWidth = 1.5;
    for (let x = 0; x <= W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(240,196,122,0.55)'; ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, W - 4, H - 4);
  }, true);
  const solarMat = vp.track(new T.MeshStandardMaterial({ map: solarTex, metalness: 0.42, roughness: 0.22 }));
  box(g, goldFoil, 0, 0, 0, 0.88, 0.88, 0.80);
  cyl(g, metal, 0, 0, 0, 0.055, 3.25, 'x');
  for (const side of [-1, 1]) {
    box(g, solarMat, side * 1.48, 0, 0, 1.62, 0.84, 0.055);
  }
  // High-gain parabolic dish + feed horn + optical star tracker
  kit.mesh(g, vp.track(new T.CylinderGeometry(0.42, 0.08, 0.14, 24)), metal, 0, 0.62, 0);
  cyl(g, goldFoil, 0, 0.72, 0, 0.04, 0.18);
  cyl(g, metal, 0, 0, 0.48, 0.22, 0.22, 'z');
  cyl(g, cyan, 0, 0, 0.60, 0.14, 0.04, 'z');
  return g;
}

function missions(k){
  return stations(k,s=>s.activeScreen==='career'?'career':Number(s.missionIdx),(kit,id)=>{
    const {root,group,box,ring,ball,cyl,segment,pedestal,label,mat,cyan,amber,brass,ink,dark,metal,ivory,glass,T,vp}=kit;
    if(id==='career'){
      const prompt=label(root,0,2.2,0,5.6,0.96,3);
      const keys=repeat(4,i=>{
        const x=i%2?1.43:-1.43,y=i<2?1.27:0.42;
        const obj=box(root,ink,x,y,0,2.77,0.8,0.26);
        box(root,brass,x,y+0.41,0,2.79,0.03,0.28);
        const text=label(root,x,y,0.15,2.69,0.7,3,true);
        kit.button(obj,'Yanıt '+('ABCD'[i]),s=>chooseCareer(s,i));
        return {obj,text};
      });
      return (s,m)=>{
        const card=CAREER_CARDS_914[s.cardIdx];
        prompt.write(...words(card.prompt,52));
        keys.forEach(({obj,text},i)=>{
          obj.material=s.pickedOpt!==i?ink:i===card.correct?cyan:amber;
          text.write(...words('ABCD'[i]+') '+card.options[i],31));
        });
        return [card.center+' · '+m.row[1],s.pickedOpt===card.correct?card.source:'Kariyer ve kaynak · '+m.row[2]];
      };
    }
    let update;
    kit.board(root,5.84,2.72,-1.26);
    if(id===0){
      // ASELSAN: Ultra-realistic AESA Phased-Array Radar Tower + 3 Airborne Jet/UAV Targets
      const gunmetal=vp.track(new T.MeshStandardMaterial({color:0x2b3646,metalness:0.74,roughness:0.28}));
      const titanium=vp.track(new T.MeshStandardMaterial({color:0x8fa0b5,metalness:0.68,roughness:0.26}));
      const aesaTex=makePbrCanvasTex(T,vp,256,256,(ctx,W,H)=>{
        ctx.fillStyle='#1c2532';ctx.fillRect(0,0,W,H);
        for(let gx=16;gx<W;gx+=16)for(let gy=16;gy<H;gy+=16){
          ctx.fillStyle=(gx+gy)%32===0?'#d4a359':'#64748b';
          ctx.beginPath();ctx.arc(gx,gy,4.2,0,tau);ctx.fill();
        }
        ctx.strokeStyle='#e2b878';ctx.lineWidth=6;ctx.strokeRect(4,4,W-8,H-8);
      },true);
      const aesaFace=vp.track(new T.MeshStandardMaterial({map:aesaTex,metalness:0.78,roughness:0.24}));
      pedestal(root,-2.12,0,1.02);
      cyl(root,gunmetal,-2.12,1.08,0,0.34,0.22);
      const turret=group(root,-2.12,1.42,0);
      box(turret,gunmetal,0,0,0,0.24,0.68,0.72);
      box(turret,aesaFace,0.13,0.02,0,0.04,0.62,0.66);
      for(let f=-2;f<=2;f++)box(turret,titanium,-0.15,f*0.12,0,0.06,0.04,0.58);
      const mount=objectTools(fabrication(vp));
      mount.spun(turret,titanium,0,-.371,0,[[.096,-.104],[.279,-.103],[.292,-.052],[.28,-.029],[.187,-.016],[.148,.038],[.094,.058]]);
      for(const d of [-1,1]){
        mount.box(turret,gunmetal,0,0,d*.372,.28,.66,.033);
        mount.cyl(turret,titanium,0,0,d*.397,.116,.047,'z');
        mount.cyl(turret,gunmetal,0,0,d*.426,.086,.021,'z',.071,8);
        mount.pipe(turret,gunmetal,.024,[0,-.372,d*.157],[-.117,-.356,d*.401],[0,-.033,d*.409]);
        for(let j=0;j<5;j++)mount.box(turret,titanium,.162,.316*d,-.28+j*.14,.019,.035,.118);
      }
      const beacon=ball(turret,cyan,0,0.42,0,0.055);
      // Volumetric radar scan cone + pulse rings
      const coneMat=vp.track(new T.MeshBasicMaterial({color:0x38bdf8,transparent:true,opacity:0.13,side:T.DoubleSide,depthWrite:false}));
      const scanCone=kit.mesh(root,vp.track(new T.ConeGeometry(0.68,1,28,1,true)),coneMat,-1.81,1.42,0);
      scanCone.rotation.z=Math.PI/2;
      const echo=ball(root,amber,0,1.42,0,0.08);
      const axis=segment(root,cyan,0.014);
      axis.name='axis';
      const targets=[110,185,260].map((d,ti)=>{
        const x=-1.81+d*0.014, y=1.32+ti*0.14;
        const craft=group(root,x,y,0);
        const bodyMat=vp.track(new T.MeshStandardMaterial({color:0x475569,metalness:0.66,roughness:0.30}));
        cyl(craft,bodyMat,0,0,0,0.048,0.44,'x');
        kit.mesh(craft,vp.track(new T.ConeGeometry(0.048,0.14,14)),bodyMat,-0.29,0,0).rotation.z=Math.PI/2;
        box(craft,bodyMat,0.02,0,0,0.16,0.016,0.54);
        box(craft,bodyMat,0.18,0.07,0,0.10,0.13,0.018);
        const halo=ring(craft,amber,0,0,0,0.26,0.015,'y');
        return {craft,bodyMat,halo,d,y,ti};
      });
      update=s=>{
        turret.rotation.y=Math.sin(s.phase*1.1)*0.24;
        beacon.scale.setScalar(0.9+0.25*Math.sin(s.phase*5));
        const range=s.radarKm*0.014;
        axis.setEnds([-1.81,1.42,0],[-1.81+range,1.42,0]);
        scanCone.scale.set(1,range,1);
        scanCone.position.x=-1.81+range*0.5;
        echo.position.x=-1.81+range*(1-Math.abs((s.phase*300/s.radarKm)%2-1));
        targets.forEach(({craft,bodyMat,halo,d,y,ti})=>{
          const locked=d<=s.radarKm;
          craft.position.y=y+Math.sin(s.phase*1.8+ti)*0.045;
          bodyMat.color.setHex(locked?0xf59e0b:0x475569);
          bodyMat.emissive.setHex(locked?0x78350f:0x000000);
          halo.visible=locked;
          halo.rotation.z=s.phase*1.6;
        });
      };
    }else if(id===1){
      // TÜBİTAK UME: Ultra-realistic Optical Breadboard Table + UHV Atomic Clock Chamber + Laser Lattice
      const steelTex=makePbrCanvasTex(T,vp,512,256,(ctx,W,H)=>{
        ctx.fillStyle='#cbd5e1';ctx.fillRect(0,0,W,H);
        ctx.fillStyle='#475569';
        for(let gx=16;gx<W;gx+=24)for(let gy=16;gy<H;gy+=24){ctx.beginPath();ctx.arc(gx,gy,3,0,tau);ctx.fill();}
      },true);
      const tableMat=vp.track(new T.MeshStandardMaterial({map:steelTex,metalness:0.72,roughness:0.28}));
      const copperMat=vp.track(new T.MeshStandardMaterial({color:0xd98a4a,metalness:0.86,roughness:0.22}));
      const quartzMat=vp.track(new T.MeshStandardMaterial({color:0xdbeafe,transparent:true,opacity:0.28,roughness:0.08,metalness:0.12}));
      box(root,tableMat,0,0.78,0,4.6,0.14,1.55);
      for(const lx of [-1.95,1.95])for(const lz of [-0.55,0.55])cyl(root,dark,lx,0.38,lz,0.075,0.76);
      for(const x of [-1.72,1.72]){
        cyl(root,ink,x,1.42,0,0.32,0.72,'x');
        ring(root,brass,x,1.42,0,0.36,0.036,'x');
        cyl(root,metal,x,1.08,0,0.09,0.52);
      }
      cyl(root,quartzMat,0,1.42,0,0.52,2.10,'x');
      for(const cx of [-0.62,-0.22,0.22,0.62])ring(root,copperMat,cx,1.42,0,0.58,0.042,'x');
      const laserMat=vp.track(new T.MeshStandardMaterial({color:0xff3b5c,emissive:0xff2a4b,emissiveIntensity:1.1,roughness:0.2}));
      const beam=segment(root,laserMat,0.028,[-1.48,1.42,0],[1.48,1.42,0]);
      beam.name='beam';
      const beamGlow=segment(root,vp.track(new T.MeshBasicMaterial({color:0xff7b93,transparent:true,opacity:0.28})),0.085,[-1.48,1.42,0],[1.48,1.42,0]);
      const atoms=repeat(28,()=>ball(root,cyan,0,0,0,0.042));
      update=s=>{
        const pwr=s.laserPower/60;
        // The beam encodes the selected power. Ambient spill belongs to the halo.
        beam.material.emissiveIntensity=pwr;
        beamGlow.material.opacity=0.14+pwr*0.18;
        const spread=Math.max(0.06,0.44*(1-s.laserPower/125));
        atoms.forEach((p,i)=>{
          const a=i*2.4+s.phase*(115-s.laserPower)*0.032;
          p.position.set((i-13.5)*0.068,1.42+spread*Math.sin(a),spread*0.72*Math.cos(a));
        });
      };
    }else if(id===2){
      // TENMAK: Ultra-realistic Radiation Shielding Vault Bench + Layered Lead/Boron Block + Detector
      const leadMat=vp.track(new T.MeshStandardMaterial({color:0x4b5563,metalness:0.82,roughness:0.32}));
      const boronTrim=vp.track(new T.MeshStandardMaterial({color:0xe2b878,metalness:0.78,roughness:0.24}));
      const warnTex=makePbrCanvasTex(T,vp,256,256,(ctx,W,H)=>{
        ctx.fillStyle='#1e293b';ctx.fillRect(0,0,W,H);
        ctx.fillStyle='#f59e0b';ctx.fillRect(0,0,W,28);ctx.fillRect(0,H-28,W,28);
        ctx.fillStyle='#f59e0b';ctx.beginPath();ctx.arc(128,128,62,0,tau);ctx.fill();
        ctx.fillStyle='#0f172a';ctx.beginPath();ctx.arc(128,128,16,0,tau);ctx.fill();
        for(let i=0;i<3;i++){
          ctx.beginPath();ctx.moveTo(128,128);ctx.arc(128,128,54,i*tau/3+0.18,i*tau/3+1.15);ctx.closePath();ctx.fill();
        }
      },true);
      const warnMat=vp.track(new T.MeshStandardMaterial({map:warnTex,roughness:0.42,metalness:0.35}));
      box(root,dark,0,0.62,0,4.8,0.14,1.45);
      for(const rz of [-0.52,0.52])box(root,metal,0,0.72,rz,4.5,0.045,0.05);
      const plate=box(root,leadMat,0,1.42,0,1,1.62,1.22);
      plate.name='plate';
      const plateFrame=box(root,boronTrim,0,0.78,0,1.08,0.14,1.30);
      // Left isotope collimator + right scintillation detector
      box(root,warnMat,-2.12,1.38,0,0.56,0.88,0.88);
      cyl(root,metal,-1.78,1.38,0,0.18,0.18,'x');
      cyl(root,ink,2.08,1.38,0,0.36,0.58,'x');
      const detRing=ring(root,cyan,1.76,1.38,0,0.34,0.036,'x');
      const rays=repeat(9,i=>segment(root,amber,0.013,[-1.72,1.02+0.09*i,0],[0,1.02+0.09*i,0]));
      const passed=repeat(9,i=>segment(root,vp.track(new T.MeshBasicMaterial({color:0x34d399,transparent:true,opacity:0.7})),0.015,[0,1.02+0.09*i,0],[1.78,1.02+0.09*i,0]));
      update=(s,m)=>{
        plate.visible=s.shieldMm>0;
        plateFrame.visible=s.shieldMm>0;
        // Keep the same 0.019 scene units per mm all the way down to zero.
        // At zero thickness the incident and transmitted rays meet.
        plate.scale.x=s.shieldMm*.019;
        plateFrame.scale.x=plate.scale.x+0.08;
        const ratio=m.plot.point.y/100;
        detRing.material=ratio<0.35?cyan:amber;
        passed.forEach((p,i)=>{
          const y=1.02+0.09*i;
          p.material.opacity=ratio;
          p.setEnds([plate.scale.x*0.5,y,0],[1.78,y,0]);
          rays[i].setEnds([-1.72,y,0],[-plate.scale.x*0.5,y,0]);
        });
      };
    }else if(id===3||id===5){
      // TUA & ESA: Ultra-realistic PBR Earth + High-Detail Gold-Foil Satellites + Glowing Orbit Rings
      const earth=makePbrEarth(kit,0,1.36,0,0.68);
      const navigation=id===5;
      const orbitMat=vp.track(new T.MeshBasicMaterial({color:navigation?0x60a5fa:0xe2b878,transparent:true,opacity:0.55}));
      const planes=repeat(navigation?3:1,i=>{
        const orbit=ring(root,orbitMat,0,1.36,0,1,0.011);
        orbit.name='orbit';
        if(navigation) orbit.rotation.set(Math.acos(0.54),0,(1-i)*0.52,'ZXY');
        const sat=makeDetailedSatellite(kit,0.175);
        sat.name='satellite';
        const link=segment(root,cyan,0.010);
        return {orbit,sat,link};
      });
      update=s=>{
        earth.userData.spin?.(s.phase);
        planes.forEach(({orbit,sat,link},i)=>{
          const {radius,angle}=missionOrbit(navigation?s.galileoKm:s.orbitKm,s.phase,navigation,i);
          const r=0.68*radius;
          orbit.scale.setScalar(r);
          sat.position.set(r*Math.cos(angle),-r*Math.sin(angle),0).applyQuaternion(orbit.quaternion).add(orbit.position);
          sat.quaternion.copy(orbit.quaternion);
          sat.rotateZ(Math.PI/2-angle);
          link.setEnds([0,1.36,0],sat.position.toArray());
        });
      };
    }else if(id===4){
      // NASA: Mirror-Polished 24K Gold JWST + Ultra-Realistic PBR Earth & Mars + Deep-Space Optical Link
      const gold24k=vp.track(new T.MeshStandardMaterial({color:0xf4c44e,metalness:0.96,roughness:0.12}));
      const kaptonMat=vp.track(new T.MeshStandardMaterial({color:0xd8dee9,metalness:0.86,roughness:0.18}));
      const scope=group(root,-1.18,2.14,.26);
      scope.rotation.y=.32;
      cyl(scope,ink,0,0,-.065,.41,.065,'z');
      cyl(scope,metal,0,-.36,-.205,.104,.45);
      for(const d of [-1,1]){
        segment(scope,metal,.012,[0,-.27,-.21],[d*.553,-.482,.081]);
        segment(scope,ink,.012,[0,-.27,-.21],[0,-.482,d*.542]);
      }
      for(let q=-2;q<=2;q++)for(let j=-2;j<=2;j++){
        if(Math.abs(q+j)>2||(!j&&!q))continue;
        const mirror=kit.mesh(scope,vp.track(new T.CylinderGeometry(.109,.109,.036,6)),gold24k,.189*(q+j*.5),.164*j,0);
        mirror.rotation.x=Math.PI/2;
        cyl(scope,ink,mirror.position.x,mirror.position.y,-.041,.065,.068,'z');
      }
      // Tensioned foil on the five-layer sunshield. Keep an air gap between sheets.
      const skin=objectTools(fabrication(vp));
      for(let j=0;j<5;j++){
        const sheet=skin.shell([[-.654,.013,.006],[-.398,.473,.006],[.012,.709,.006],[.32,.492,.006],[.688,.031,.006]],.13);
        const pos=sheet.getAttribute('position');
        for(let i=0;i<pos.count;i++){
          const x=pos.getX(i),z=pos.getY(i);
          pos.setZ(i,pos.getZ(i)-.083*x*x-.038*z*z-.005*Math.cos(x*35));
        }
        pos.needsUpdate=true;sheet.computeVertexNormals();
        skin.mesh(scope,j%2?kaptonMat:ivory,sheet,0,-.506-j*.031,.08).rotation.x=Math.PI/2;
      }
      for(const a of [0,2.094,-2.094])segment(scope,ink,.012,[.43*Math.sin(a),.43*Math.cos(a),0],[0,0,.44]);
      const optics=objectTools(fabrication(vp));
      optics.spun(scope,gold24k,0,0,.44,[[0,-.043],[.036,-.039],[.064,-.024],[.073,.021],[.059,.039],[0,.041]],'z');
      optics.rim(scope,0,0,.472,.067);
      for(const d of [-1,1]){
        optics.pipe(scope,metal,.01,[d*.316,-.28,-.078],[d*.229,-.388,-.112],[d*.304,-.489,.033]);
        optics.cyl(scope,ink,d*.337,-.546,.124,.022,.205);
      }
      const earth=makePbrEarth(kit,-2.02,1.26,0,0.62);
      const mars=makePbrMars(kit,2.0,1.26,0,0.36);
      mars.name='mars';
      const beam=segment(root,vp.track(new T.MeshBasicMaterial({color:0x60a5fa,transparent:true,opacity:0.42})),0.013);
      beam.name='beam';
      const signals=repeat(4,()=>ball(root,amber,0,1.26,0,0.056));
      update=s=>{
        earth.userData.spin?.(s.phase);
        mars.userData.spin?.(s.phase);
        scope.rotation.z=Math.sin(s.phase*0.4)*0.05;
        mars.position.x=-0.85+s.marsDistMkm*0.008;
        beam.setEnds([-1.40,1.26,0],[mars.position.x-0.36,1.26,0]);
        signals.forEach((p,i)=>p.position.x=-1.40+(mars.position.x+1.04)*((s.phase*0.42+i/4)%1));
      };
    }else{
      // CERN: Cutaway CMS/ATLAS Detector Barrel + Superconducting Dipole Pipes + Helical Particle Tracks
      const cryoBlue=vp.track(new T.MeshStandardMaterial({color:0x1d4ed8,metalness:0.62,roughness:0.28}));
      const ecalGold=vp.track(new T.MeshStandardMaterial({color:0xe2b878,metalness:0.86,roughness:0.20}));
      const hcalSteel=vp.track(new T.MeshStandardMaterial({color:0x64748b,metalness:0.76,roughness:0.28}));
      ring(root,ecalGold,0,1.4,0,0.44,0.048);
      ring(root,hcalSteel,0,1.4,0,0.84,0.068);
      ring(root,brass,0,1.4,0,1.24,0.055);
      for(let r=0;r<12;r++){
        const ang=r*tau/12;
        const rib=box(root,hcalSteel,Math.cos(ang)*1.04,1.4+Math.sin(ang)*1.04,0,0.38,0.048,0.22);
        rib.rotation.z=ang;
      }
      for(const x of [-1.97,1.97]){
        cyl(root,cryoBlue,x,1.4,-0.08,0.22,1.44,'x');
        ring(root,metal,x*0.66,1.4,-0.08,0.27,0.036,'x');
        pedestal(root,x,0,1.38);
      }
      const vertexCore=ball(root,vp.track(new T.MeshBasicMaterial({color:0xfef08a})),0,1.4,0,0.085);
      const tracks=repeat(52,i=>segment(root,[amber,cyan,ivory][i%3],0.011));
      tracks.forEach(p=>p.name="track");
      update=(s,m)=>{
        const n=Number(m.row[2]);
        vertexCore.scale.setScalar(0.85+0.35*Math.abs(Math.sin(s.phase*4.5)));
        tracks.forEach((p,i)=>{
          p.visible=i<n;if(!p.visible)return;
          const a=i*tau/n+s.phase*0.28,r=0.42+0.74*Math.abs(Math.sin(i*1.39));
          const curveZ=0.34*Math.sin(i*1.7+s.phase*0.9);
          p.setEnds([0,1.4,0],[r*Math.cos(a),1.4+r*Math.sin(a),curveZ]);
        });
      };
    }
    return (s,m)=>{
      update(s,m);
      return [m.row[0]+' · '+m.metrics[1].label+'  '+units(m)[1],m.metrics[2].label+'  '+units(m)[2]];
    };
  });
}

export const discoveryModels={'9.1.1':worlds,'9.1.2':devices,'9.1.3':scientists,'9.1.4':missions};
