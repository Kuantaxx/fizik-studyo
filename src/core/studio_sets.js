import {bindLocation,drawLocation,starField} from './locations.js';
// Shared art direction. Back plates never participate in picking or physics.
const sets = {
  '9.1.2': ['garage', '#347d94', '#eaaa55'],
  '9.1.4': ['beam', '#675998', '#53c2df'],
  '9.2.5': ['beam', '#285372', '#e7954a'],
  '9.2.6': ['circuit', '#347e85', '#e58445'],
  '9.2.6-destek': ['park', '#618878', '#d6c881'],
  '9.2.7': ['alpine', '#507f94', '#f2b95d'],
  '9.3.5-zengin': ['marine', '#135d76', '#99e6dd'],
  '9.3.7-kanat': ['alpine', '#6894a9', '#f1ca94'],
  '9.3.7-zengin': ['alpine', '#3982a0', '#fce09a'],
  '9.4.1-genlesme': ['marine', '#276699', '#bce6f4'],
  '9.4.6': ['workshop', '#755040', '#e7985e'],
  '10.1.1': ['circuit', '#538592', '#d5c6a3'],
  '10.1.2': ['circuit', '#577581', '#f3ae7a'],
  '10.1.3-fren': ['circuit', '#43566c', '#e7aa68'],
  '10.2.1-destek': ['workshop', '#456774', '#81dcde'],
  '10.2.5': ['park', '#548280', '#f0d19c'],
  '10.2.5-zengin': ['city', '#494866', '#ffbd6a'],
  '10.3.4-zengin': ['workshop', '#376d68', '#d2a061'],
  '10.3.6': ['garage', '#715447', '#d6915e'],
  '10.3.7': ['garage', '#345770', '#6dcab7'],
  '10.4.6': ['city', '#50758d', '#f2ca88'],
  '10.4.6-doppler': ['city', '#3a506b', '#ed8768'],
  '10.4.7': ['alpine', '#7b847d', '#e3b87e'],
  '11.1.2-zengin': ['orbit', '#1d355b', '#e6bf9c'],
  '11.1.2-destek': ['workshop', '#385f82', '#e7b251'],
  '11.1.3-zengin': ['park', '#577988', '#e3c481'],
  '11.1.4-destek': ['workshop', '#786854', '#f4c888'],
  '11.1.5-asansor': ['city', '#33596f', '#79bfd0'],
  '11.1.10': ['circuit', '#374e64', '#eba158'],
  '11.1.10-yatay': ['circuit', '#49645c', '#e7d68b'],
  '11.1.10-kepler': ['orbit', '#252d55', '#d2b2f6'],
  '11.2.2-zengin': ['beam', '#395e8c', '#c28860'],
  '11.2.3': ['beam', '#444b72', '#53c6f5'],
  '11.2.11-zengin': ['park', '#747f52', '#f5c476'],
  '11.2.13-iletim': ['alpine', '#516e89', '#f5b886'],
  '11.3.7': ['optics', '#284e64', '#4ed7e9'],
  '11.3.10-goz': ['optics', '#435880', '#a2e2df'],
  '11.3.10-zengin': ['optics', '#313958', '#f4bd79'],
  '12.1.4-zengin': ['park', '#357796', '#f3be76'],
  '12.2.6-zengin': ['garage', '#3c5268', '#d36b54'],
  '12.3.7': ['marine', '#194865', '#68ccb6'],
  '12.3.7-zengin': ['optics', '#346271', '#a5e7e9'],
  '12.4.2-compton': ['beam', '#234171', '#89dec1'],
  '12.4.2-destek': ['optics', '#62437e', '#f6ac60'],
  '12.4.3': ['city', '#363453', '#fdac64'],
  '12.4.4': ['beam', '#493668', '#dc7890'],
  '12.4.6': ['beam', '#512b6a', '#7fd1e1'],
  '12.4.8': ['beam', '#633b48', '#e58361'],
};

const cache=new Map();
const tau=2*Math.PI;
const W=1280,H=720;
function makeCanvas(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas;
}

export function studioSet(code,light){
  const spec=sets[code];
  if(!spec||typeof document==='undefined')return;
  const key=code+light;
  if(cache.has(key))return cache.get(key);
  const [kind,tint,accent]=spec;
  let seed=0;
  for(const ch of code)seed=(31*seed+ch.charCodeAt(0))>>>0;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const field=['alpine','park','circuit','city'].includes(kind);
  const space=kind==='orbit', sea=kind==='marine';
  const src=makeCanvas(W,H),c=src.getContext('2d');
  if(!c)return;
  function rect(x,y,w,h,m){
    c.fillStyle=m;c.fillRect(x,y,w,h);
  }
  function ramp(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function glow(x,y,r,m){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,m);g.addColorStop(1,m.slice(0,7)+'00');
    rect(x-r,y-r,2*r,2*r,g);
  }
  const sun=rand()>.5?260:990;
  if(field){
    rect(0,0,W,H,ramp(0,450,tint,light?'#b2d2dc':'#637289',accent,'#313e47'));
    glow(sun,188,235,'#fff4dabc');glow(sun,188,46,'#fffcf0');
    for(let i=0;i<90;i++){
      c.save();c.scale(1,.14);glow(rand()*W,rand()*1700,rand()*150,'#fffffa3d');c.restore();
    }
    for(let layer=0;layer<4;layer++){
      const offset=rand()*10;
      for(let x=0;x<W;x+=2){
        const ridge=kind==='alpine'?87:39;
        const y=257+layer*31+ridge*(.57*Math.sin(x*.006+offset)+.21*Math.sin(x*.024)+.09*Math.sin(x*.081)) -rand()*(layer+1)*3;
        rect(x,y,2,H-y,['#57718a64','#425d7180','#264b5aab','#1a3945'][layer]);
        if(layer===3&&kind!=='city'){
          const h=rand()*53;
          for(let i=0;i<10;i++)rect(x-i*.6,y-h+i*h*.1,i*1.2,h*.25,'#18333aed');
        }
      }
    }
    if(kind==='city'||kind==='circuit'){
      for(let x=-5;x<W;){
        const w=28+rand()*96,y=kind==='city'?80+rand()*210:285+rand()*39;
        rect(x,y,w,390-y,'#253849');rect(x,y,w*.21,390-y,'#acc0c237');
        for(let j=y+6;j<386;j+=12)for(let i=x+4;i<x+w-6;i+=9)
          rect(i,j,6,7,rand()<.24?accent+'cd':'#abcfe337');
        rect(x,y-3,w,3,'#d5dfdd');x+=w+rand()*10;
      }
    }
    if(kind==='circuit'){
      rect(0,381,W,60,'#516364');
      for(let x=0;x<W;x+=64)rect(x,383,61,14,x%128?'#cc5134':'#edeae3');
      for(let y=405;y<440;y+=12)rect(0,y,W,9,ramp(y,9,'#dce3db','#41515c'));
    }
  }else if(sea||space){
    rect(0,0,W,H,sea?ramp(0,455,'#a6e6ed',tint,'#092538'):ramp(0,530,'#020716',tint,'#0c1421'));
    for(let i=0;i<75;i++){
      const x=rand()*W;
      if(sea){
        c.save();c.transform(1,0,-.34,1,0,0);
        rect(x,0,rand()*51,450,ramp(0,450,'#efffff14','#b6edff00'));c.restore();
      }else glow(x,92+x*.21+rand()*104,rand()*105,accent+'0e');
    }
    for(let i=0;i<2100;i++){
      const x=rand()*W,y=rand()*H;
      if(i%70===0)glow(x,y,9,'#efffff94');
      rect(x,y,rand()*2,1.6,'#edfaffaf');
    }
  }else{
    rect(0,0,W,H,ramp(0,520,'#0c1825',tint,'#1a2732'));
    const pitch=kind==='beam'?92:154;
    for(let x=-55;x<W;x+=pitch){
      const edge=Math.abs(x-W/2)/640;
      rect(x,57,pitch-7,323,ramp(57,290,'#112430',tint,'#899fa7'));
      if(kind==='garage'||kind==='workshop'){
        rect(x+10,72,pitch-26,111,ramp(72,111,'#91c1d8','#fffae8'));
        for(let y=74;y<189;y+=17)rect(x+9,y,pitch-24,3,'#3e5166');
        rect(x+pitch/2,72,7,112,'#344051');
      }else{
        rect(x+4,70,6,207,accent);glow(x+6,145,90,accent+'50');
        rect(x+20,80,pitch-38,156,'#142237');
        for(let i=0;i<16;i++)rect(x+26,86+i*9,rand()*43,2,'#c3e9ff77');
      }
      rect(x-3,50,6,340,'#16202a');
      rect(x,267,pitch,11,'#202832');
      for(let i=0;i<7;i++){
        const w=8+rand()*15,h=13+rand()*57,px=x+rand()*(pitch-w);
        rect(px,267-h,w,h,rand()>.5?'#223648':'#c7d8db');
        rect(px+2,269-h,w-4,h*.43,'#1d2833');
        rect(px+3,260,4,4,accent);
      }
      rect(x,282,pitch-7,98,ramp(282,95,'#101926','#435561'));
      for(let i=0;i<3;i++)rect(x+14,291+i*30,pitch-42,3,'#96adbb');
      if(edge>.47)glow(x,222,81,accent+'35');
    }
    for(const side of [-1,1]){
      c.save();c.translate(640,0);c.scale(side,1);c.transform(1,-.117,0,1,0,0);
      for(const y of [65,102]){
        rect(75,y,591,8,'#faffff');glow(320,y,215,'#e2fcff33');
      }
      c.restore();
    }
  }
  if(space)starField(c,0,0,W,H);
  const plate=makeCanvas(W,H),p=plate.getContext('2d');
  p.filter=space?'blur(.45px)':field?'blur(3px)':'blur(6px)';
  p.drawImage(src,-10,-10,W+20,H+20);p.filter='none';
  if(!light){p.fillStyle='#03132365';p.fillRect(0,0,W,H);}
  const floor=makeCanvas(512,512),f=floor.getContext('2d');
  f.fillStyle=tint;f.fillRect(0,0,512,512);
  f.save();f.translate(0,512);f.scale(1,-1);f.globalAlpha=.21;
  f.drawImage(plate,0,0,W,380,0,0,512,512);f.restore();
  for(let i=0;i<19000;i++){
    f.fillStyle=i%2?'#ffffff0b':'#020a1622';
    f.fillRect(rand()*512,rand()*512,field?1.4:rand()*5,1);
  }
  for(let i=0;i<512;i+=64){
    f.fillStyle='#0a14243b';f.fillRect(i,0,1,512);f.fillRect(0,i,512,1);
    f.fillStyle='#efffff25';f.fillRect(i+1,0,1,512);f.fillRect(0,i+1,512,1);
  }
  if(cache.size>=4)cache.delete(cache.keys().next().value);
  const art={plate,floor};cache.set(key,art);return art;
}

export function drawStudioSet(lab,code){
  if(lab?.ctx)bindLocation(lab.ctx,null);
  if(!lab?.ctx||!sets[code]||typeof document==='undefined'||document.documentElement.dataset.a11yContrast==='more')return;
  const art=studioSet(code,!lab.isDark);
  if(!art)return;
  const {ctx,width:w,height:h}=lab;
  bindLocation(ctx,code);
  ctx.save();
  ctx.globalAlpha=lab.isDark?.48:.32;
  // Keep the instrument area below the road clear of skyline reflections.
  const road=sets[code][0]==='circuit';
  if(road){
    ctx.drawImage(art.floor,0,0,w,h);
    ctx.globalAlpha=lab.isDark?.63:.77;
    ctx.fillStyle=lab.isDark?'#0c1621':'#edf3f6';ctx.fillRect(0,0,w,h);
  }else {
    ctx.globalAlpha=1;
    if(!drawLocation(ctx,0,0,w,h,lab.isDark?.39:.38)){
      ctx.globalAlpha=lab.isDark?.48:.32;
      ctx.drawImage(art.plate,0,0,W,410,0,0,w,h);
    }
  }
  const wash=ctx.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,Math.max(w,h)*.55);
  const tone=lab.isDark?'#071221':'#f1f5f6';
  wash.addColorStop(0,tone+'dd');wash.addColorStop(.63,tone+'77');wash.addColorStop(1,tone+'00');
  ctx.globalAlpha=1;ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
  ctx.restore();
}
