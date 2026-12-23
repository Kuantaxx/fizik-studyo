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
      box(root,ink,0,1.33,0,1.47,2.55,0.22);
      box(root,0x116458,0,1.33,0.14,1.31,2.37,0.063);
      for(const x of [-0.35,0,0.35]){
        cyl(root,brass,x,2.23,0.205,0.15,0.13,'z');
        cyl(root,dark,x,2.23,0.295,0.12,0.1,'z');
      }
      box(root,dark,-0.23,1.63,0.27,0.53,0.52,0.12);
      repeat(11,i=>box(root,brass,-0.46+i*0.046,1.63,0.25,0.015,0.67,0.045));
      box(root,light,0,0.77,0.26,1.12,0.9,0.16);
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
      box(root,metal,0,0.67,0,4.64,0.37,1.48);
      box(root,glass,0,1.18,0,3.58,0.72,1.38);
      box(root,light,0,0.65,0.79,2.05,0.24,0.16);
      box(root,ink,-0.48,1.04,0.25,0.82,0.29,0.71);
      cyl(root,brass,1.37,1.07,0.3,0.27,0.74,'z');
      box(root,glass,0,1.72,0,1.98,0.42,1.23);
      box(root,metal,0,1.98,0,2.03,0.074,1.22);
      for(const side of [-1,1]) {
        for(const z of [-0.61,0.61])segment(root,dark,0.037,[side*1.1,1.96,z],[side*1.71,1.41,z]);
        box(root,ivory,side*2.25,0.93,0,0.15,0.14,1.26);
      }
      for(const x of [-1.6,1.6])for(const z of [-0.79,0.79]){
        cyl(root,dark,x,0.47,z,0.47,0.28,'z');
        cyl(root,brass,x,0.47,z,0.26,0.3,'z');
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

function missions(k){
  return stations(k,s=>s.activeScreen==='career'?'career':Number(s.missionIdx),(kit,id)=>{
    const {root,box,ring,ball,cyl,segment,pedestal,label,mat,cyan,amber,brass,ink,dark,metal,ivory,glass}=kit;
    if(id==='career'){
      const prompt=label(root,0,2.2,0,5.6,0.96,3);
      const keys=repeat(4,i=>{
        const x=i%2?1.43:-1.43,y=i<2?1.27:0.42;
        const obj=box(root,ink,x,y,0,2.77,0.8,0.26);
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
      pedestal(root,-2.12,0,1.26);
      const dish=cyl(root,metal,-2.12,1.29,0,0.28,0.4,'x',0.71);
      const echo=ball(root,amber,0,1.35,0,0.085);
      const axis=segment(root,cyan,0.013);
      axis.name='axis';
      const targets=[110,185,260].map(d=>{
        const x=-1.81+d*0.014;
        const post=box(root,dark,x,1.28,0,0.08,0.67,0.53);
        pedestal(root,x,0,0.97);
        return {post,d};
      });
      update=s=>{
        dish.rotation.x=s.phase*1.7;
        const range=s.radarKm*0.014;
        axis.setEnds([-1.81,1.35,0],[-1.81+range,1.35,0]);
        echo.position.x=-1.81+range*(1-Math.abs((s.phase*300/s.radarKm)%2-1));
        targets.forEach(({post,d})=>post.material=d<=s.radarKm?amber:dark);
      };
    }else if(id===1){
      for(const x of [-1.88,1.88]){
        pedestal(root,x,0,1.39);
        cyl(root,ink,x,1.39,0,0.39,0.83,'x');
        ring(root,brass,x,1.39,0,0.395,0.04,'x');
      }
      cyl(root,glass,0,1.39,0,0.56,2.16,'x');
      const light=mat(0xfd454c,1,0.6);
      const beam=segment(root,light,0.032,[-1.58,1.39,0],[1.58,1.39,0]);
      beam.name='beam';
      const atoms=repeat(23,()=>ball(root,cyan,0,0,0,0.047));
      update=s=>{
        beam.material.emissiveIntensity=s.laserPower/60;
        atoms.forEach((p,i)=>{
          const a=i*2.4+s.phase*(110-s.laserPower)*0.034;
          p.position.set((i-11)*0.079,1.39+0.43*Math.sin(a),0.31*Math.cos(a));
        });
      };
    }else if(id===2){
      const plate=box(root,metal,0,1.27,0,1,2.49,1.42);
      plate.name='plate';
      for(const x of [-2.22,2.22]){
        pedestal(root,x,0,1.25);
        cyl(root,ink,x,1.25,0,0.57,0.46,'x');
      }
      const rays=repeat(9,i=>segment(root,amber,0.011,[-2,0.89+0.09*i,0],[0,0.89+0.09*i,0]));
      const passed=repeat(9,i=>segment(root,mat(0x5defd6,0.6,0.6),0.014,[0,0.89+0.09*i,0],[2,0.89+0.09*i,0]));
      update=(s,m)=>{
        plate.visible=s.shieldMm>0;
        plate.scale.x=s.shieldMm*0.019;
        passed.forEach((p,i)=>{
          const y=0.89+0.09*i;
          p.material.opacity=m.plot.point.y/100;
          p.setEnds([plate.scale.x/2,y,0],[2,y,0]);
          rays[i].setEnds([-2,y,0],[-plate.scale.x/2,y,0]);
        });
      };
    }else if(id===3||id===5){
      globe(kit,0,1.36,0,0.67,0x174b99);
      const navigation=id===5;
      const planes=repeat(navigation?3:1,i=>{
        const orbit=ring(root,metal,0,1.36,0,1,0.009);
        orbit.name='orbit';
        if(navigation) orbit.rotation.set(Math.acos(0.54),0,(1-i)*0.52,'ZXY');
        const sat=satellite(kit,0,0,0,0.157);
        sat.name='satellite';
        const link=segment(root,cyan,0.009);
        return {orbit,sat,link};
      });
      update=s=>{
        planes.forEach(({orbit,sat,link},i)=>{
          const {radius,angle}=missionOrbit(navigation?s.galileoKm:s.orbitKm,s.phase,navigation,i);
          const r=0.67*radius;
          orbit.scale.setScalar(r);
          sat.position.set(r*Math.cos(angle),-r*Math.sin(angle),0).applyQuaternion(orbit.quaternion).add(orbit.position);
          sat.quaternion.copy(orbit.quaternion);
          sat.rotateZ(Math.PI/2-angle);
          link.setEnds([0,1.36,0],sat.position.toArray());
        });
      };
    }else if(id===4){
      globe(kit,-2,1.3,0,0.62,0x1857ae);
      const mars=globe(kit,2,1.3,0,0.35,0xbb4721);
      mars.name='mars';
      const beam=segment(root,metal,0.012);
      beam.name='beam';
      const signals=repeat(3,()=>ball(root,amber,0,1.3,0,0.057));
      update=s=>{
        mars.position.x=-0.85+s.marsDistMkm*0.008;
        beam.setEnds([-1.38,1.3,0],[mars.position.x-0.35,1.3,0]);
        signals.forEach((p,i)=>p.position.x=-1.38+(mars.position.x+1.03)*((s.phase*0.42+i/3)%1));
      };
    }else{
      for(const r of [0.42,0.83,1.21])ring(root,r===1.21?brass:metal,0,1.4,0,r,0.043);
      for(const x of [-1.97,1.97]){
        cyl(root,dark,x,1.4,-0.11,0.21,1.38,'x');
        pedestal(root,x,0,1.4);
      }
      const tracks=repeat(52,i=>segment(root,[amber,cyan,ivory][i%3],0.01));
      tracks.forEach(p=>p.name="track");
      update=(s,m)=>{
        const n=Number(m.row[2]);
        tracks.forEach((p,i)=>{
          p.visible=i<n;if(!p.visible)return;
          const a=i*tau/n+s.phase*0.28,r=0.4+0.71*Math.abs(Math.sin(i*1.39));
          p.setEnds([0,1.4,0],[r*Math.cos(a),1.4+r*Math.sin(a),0.3*Math.sin(i)]);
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
