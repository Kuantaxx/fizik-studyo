import { getSimSprite } from './realistic_sprites.js';
import {bridgeBands} from '../core/resistor_bands.js';
import {drawLocation,materialDetail,polishedSphere,starField} from '../core/locations.js';
// All dimensions in projected canvas pixels. Reuse the expensive landscape
// and section plates at different zoom factors without moving world anchors.
const plates=new Map();
const tau=Math.PI*2;
function plate(key,paint){
  if(plates.has(key))return plates.get(key);
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=384;
  const c=canvas.getContext('2d');
  if(!c)return;
  let seed=98127;
  function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  paint(c,random);
  plates.set(key,canvas);
  return canvas;
}
function gradient(c,x,y,w,h,colors){
  const g=c.createLinearGradient(x,y,x+w,y+h);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
}
const silver=['#223344','#8b9fa8','#edf5f7','#748998','#3d5063','#172331','#9bb2be'];
const bronze=['#582919','#cc773d','#fff2bf','#d89349','#a4542d','#532916','#f1b466'];
// Local cross sections keep the highlight stationary as the part turns.
export function metal(c,x,y,w,h,gold=false){
  if(!w||!h)return;
  if(w<0){x+=w;w=-w;}
  if(h<0){y+=h;h=-h;}
  c.save();
  const tall=w<h, thickness=Math.min(w,h);
  c.fillStyle=gradient(c,x,y,tall?w:0,tall?0:h,gold?bronze:silver);
  c.beginPath();c.roundRect(x,y,w,h,Math.min(3,thickness*.25));c.fill();
  c.lineWidth=.7;c.strokeStyle='#13233588';c.stroke();
  if(thickness>3&&Math.max(w,h)>15){
    c.clip();
    materialDetail(c,'alloy',x,y,w,h,.23);
    c.fillStyle=gradient(c,x,y,tall?0:w,tall?h:0,['#060e1a78','#fffdf32e','#07162709','#efe9cb33','#1018208a']);
    c.fillRect(x,y,w,h);
    c.fillStyle='#f2faff73';
    c.fillRect(x+.7,y+.7,tall?.65:w-1.4,tall?h-1.4:.65);
  }
  c.restore();
}

function disc(c,x,y,r,fill){
  c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}

function screw(c,x,y,r,angle){
  c.save();c.translate(x,y);
  disc(c,0,r*.11,r*1.08,'#0b1521');
  disc(c,0,0,r*.91,gradient(c,-r,-r,r,r*2,silver));
  c.rotate(angle);c.fillStyle='#18202c';c.fillRect(-r*.59,-r*.13,r*1.18,r*.26);
  c.restore();
}

export function collar(c,x,y,r,count=16,gold=false){
  if(!(r>1))return;
  c.save();c.translate(x,y);
  const mat=gold?bronze:silver;
  for(const [k,width,color] of [[1,.169,'#0c1721'],[1,.139,gradient(c,-r,-r,r*2,r*2,mat)],[.938,.014,'#f5fcff'],[1.071,.016,'#071423b8']]){
    c.strokeStyle=color;c.lineWidth=Math.max(.3,width*r);
    c.beginPath();c.arc(0,0,k*r,0,tau);c.stroke();
  }
  for(let i=0;i<count;i++){
    const a=tau*i/count;
    screw(c,r*Math.sin(a),r*Math.cos(a),Math.max(.55,r*.049),i*1.81);
  }
  c.restore();
}

export function surface(c,type,x,y,w,h,alpha=.5){
  if(!(w>0&&h>0))return;
  const p=plate(type,(ctx,random)=>{
    if(type==='stars'){
      starField(ctx,0,0,1024,384);
      return;
    }
    if(type==='alloy'||type==='plaster'){
      const alloy=type==='alloy';
      ctx.fillStyle=gradient(ctx,0,0,1024,175,alloy
        ? ['#253a5377','#b7c5ce55','#ffffff99','#879eb144','#27344a77','#e3eff688']
        : ['#544c4344','#e2e0d633','#ffffff52','#72695955']);
      ctx.fillRect(0,0,1024,384);
      for(let i=0;i<4300;i++){
        ctx.fillStyle=random()>.5?'#ffffff22':'#151b2422';
        ctx.fillRect(random()*1024,random()*384,random()*(alloy?125:5),random()*1.4);
      }
    }
    if(type==='water'){
      // Irradiance concentrates at the folds of the water surface.
      ctx.save();ctx.globalCompositeOperation='lighter';
      for(let j=0;j<34;j++){
        ctx.beginPath();
        for(let x=0;x<1024;x+=2){
          const wave=7*Math.sin(x*.047+j*.78)+4*Math.cos(x*.091-j*.67);
          ctx.lineTo(x,6+j*1.85+wave);
        }
        ctx.lineWidth=.55+random()*1.1;
        ctx.strokeStyle='rgba(186,247,255,'+(.48*(1-j/34))+')';ctx.stroke();
      }
      ctx.restore();
      for(let j=0;j<95;j++){
        ctx.strokeStyle='rgba(181,247,255,'+(.38*random())+')';ctx.lineWidth=.4+random()*2;
        const a=random()*1024,b=Math.pow(random(),3)*63;
        ctx.beginPath();ctx.moveTo(a,b);ctx.bezierCurveTo(a+42,b-9,a+53,b+12,a+97,b);ctx.stroke();
      }
      for(let i=0;i<21;i++){
        const x=random()*1124;
        ctx.fillStyle=gradient(ctx,0,0,0,317,['#c7faff4a','#89ddff15','#a9e3ff00']);
        ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+4+random()*45,0);ctx.lineTo(x-56,333);ctx.lineTo(x-169,333);ctx.fill();
      }
    }
    if(type==='rock'||type==='tissue'){
      for(let i=0;i<102;i++){
        const a=random()*384;
        ctx.strokeStyle=i%2?'#371e153f':'#fff7e652';ctx.lineWidth=random()*(type==='rock'?6:3);
        ctx.beginPath();
        for(let u=0;u<=1024;u+=4)ctx.lineTo(u,a+11*Math.sin(u/83+a/85)+4*Math.sin(u/37+a/45)+random()*2);
        ctx.stroke();
      }
      for(let i=0;i<550;i++){
        const a=random()*1024,b=random()*384,r=random()**3*12+1;
        ctx.fillStyle=gradient(ctx,a,b-r,0,r*2,['#fff5df87','#764e3733','#25160c87']);
        ctx.beginPath();ctx.ellipse(a,b,r,type==='rock'?r*.69:r*.33,random()*.8-.4,0,tau);ctx.fill();
      }
    }
    if(type==='grass'){
      for(let j=0;j<15;j++){
        ctx.fillStyle=j%2?'#3c763f':'#477f45';ctx.fillRect(j*69,0,69,384);
      }
    }
    if(type==='grass'){
      for(let i=0;i<19000;i++){
        const x=random()*1024,y=random()*384;
        ctx.strokeStyle=i%2?'#d8e89656':'#082c226b';
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+random()*3-1,y-1-random()*4);ctx.stroke();
      }
    }
    const dots=type==='water'?1350:42000;
    for(let j=0;j<dots;j++){
      ctx.fillStyle=j%2?'#fffcee55':'#08111d68';
      ctx.fillRect(random()*1024,random()*384,random()*2,type==='grass'?3:1.6);
    }
  });
  if(p){c.save();c.globalAlpha*=alpha;c.drawImage(p,x,y,w,h);c.restore();}
  materialDetail(c,type,x,y,w,h,alpha);
}
export function landscape(c,x,y,w,h,night=false,alpha=1){
  if(!(w>0&&h>0))return;
  if(drawLocation(c,x,y,w,h,Math.max(.68,alpha),true)){
    if(night){
      c.save();c.fillStyle='#03152e83';c.fillRect(x,y,w,h);c.restore();
    }
    return;
  }
  const p=plate(night?'night':'dawn',(ctx,random)=>{
    const colors=night?['#324965','#253a55','#1b2e47','#132636','#09192a']:['#98b8c7','#83a2ae','#59858c','#346664','#193f3c'];
    for(let j=0;j<5;j++){
      const path=new Float32Array(1025);
      path[0]=path[1024]=125+51*j;
      for(let step=512;step>=1;step/=2){
        for(let i=step;i<1024;i+=step*2)
          path[i]=(path[i-step]+path[i+step])/2+(random()-.52)*Math.pow(step,.76)*(1.31-j*.174);
      }
      // Light rolling terrain by its local slope. Displace a sequence of
      // cross sections towards the viewer, blending distant faces into haze.
      const rgb=colors[j].match(/[a-f0-9]{2}/gi).map(v=>parseInt(v,16));
      const raster=ctx.getImageData(0,0,1024,384);
      const data=raster.data;
      for(let x=0;x<1024;x++){
        const top=Math.max(0,Math.floor(path[x]));
        for(let y=top;y<384;y++){
          const distance=y-top;
          const u=Math.max(4,Math.min(1020,Math.floor(x+distance*.43+Math.sin(y*.055+x*.023)*4)));
          const slope=(path[u+4]-path[u-4])*.075;
          const fog=(1-Math.exp(-distance/72))*(j===4?.11:.46);
          const light=Math.min(1.25,Math.max(.52,1+slope*.37+random()*.12-.06));
          const offset=(y*1024+x)*4;
          for(let k=0;k<3;k++)data[offset+k]=rgb[k]*light*(1-fog)+(night?68:224)*fog;
          data[offset+3]=255;
        }
      }
      ctx.putImageData(raster,0,0);
      if(j<3)continue;
      ctx.fillStyle=colors[j];
      for(let i=0;i<1024;i+=2){
        const h=(.33+random()*.67)*(j===3?10:26);
        ctx.globalAlpha=.54+random()*.46;
        for(let n=0;n<7;n++){
          const r=h*(.014+n*.025)*(.74+random()*.46);
          ctx.beginPath();ctx.moveTo(i,path[i]-h+n*h*.117);
          ctx.lineTo(i-r,path[i]-h+n*h*.117+h*.24);
          ctx.lineTo(i+r,path[i]-h+n*h*.117+h*.24);ctx.fill();
        }
      }
      ctx.globalAlpha=1;
    }
  });
  if(p){c.save();c.globalAlpha*=alpha;c.drawImage(p,x,y,w,h);c.restore();}
}
export function fasten(c,x,y,w,h){
  for(const dx of [.095,.905]){
    metal(c,x+w*dx-3,y,6,h);
    for(const dy of [.12,.88])metal(c,x+w*dx-2,y+dy*h-2,4,4,true);
  }
}
export function bridge(c,a,b,value){
  c.save();c.translate((a.x+b.x)/2,(a.y+b.y)/2);c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
  const len=Math.min(87,Math.hypot(b.x-a.x,b.y-a.y)*.55);
  if(len<=0){c.restore();return;}
  c.scale(len/100,len/100);
  pool(c,0,6,65,17,'#040c12',.42);
  for(const d of [-1,1]){
    metal(c,d*54-3,-5,6,10,true);
    metal(c,d*59-2,-3,4,6);
  }
  metal(c,-65,-1.8,130,3.6);
  for(const d of [-1,1])metal(c,d*48-3,-6,6,12);
  c.beginPath();c.moveTo(-50,-7);
  for(const d of [-1,1]){
    c.bezierCurveTo(48*d,17*d,33*d,16*d,28*d,12*d);
    c.lineTo(-28*d,12*d);
    c.bezierCurveTo(-33*d,16*d,-48*d,17*d,-50*d,7*d);
    c.lineTo(-50*d,-7*d);
  }
  c.closePath();c.fillStyle='#ddbb8f';c.fill();c.clip();
  bridgeBands(value).forEach((v,i)=>{
    c.fillStyle=v;c.fillRect(-36+i*22,-16,9,32);
  });
  c.fillStyle=gradient(c,0,-15,0,30,['#180f0cc2','#fffff48d','#ffffff08','#16070463','#200e0ad1','#fff4ca9f']);
  c.fillRect(-50,-16,100,32);
  c.restore();
}

export function retina(c,p,rx,ry){
  c.save();c.translate(p.x,p.y);c.scale(rx,ry);c.lineCap='round';
  for(const [radius,color,width] of [[.987,'#8c3738aa',.042],[.959,'#faad6c',.019],[.946,'#83333b',.006]]){
    c.beginPath();c.arc(0,0,radius,-1.32,1.32);c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  for(const d of [-1,1])for(let i=1;i<8;i++){
    const a=.19*i,px=Math.cos(a),py=d*Math.sin(a);
    c.beginPath();c.moveTo(.995,0);c.quadraticCurveTo(1,d*a*.54,px*.99,py*.99);
    c.quadraticCurveTo(px*.94,py*.96,px*.84,py*.91);
    c.strokeStyle=i%2?'#bc494384':'#63385c73';c.lineWidth=.008;c.stroke();
    for(const side of [-1,1]){
      c.beginPath();c.moveTo(.84*px,.91*py);
      c.quadraticCurveTo(.82*px+.042*side,.854*py,.767*px+.054*side,.83*py+side*.058);
      c.lineWidth=.0037;c.stroke();
    }
  }
  c.restore();
}
export function pool(c,x,y,w,h,color,strength){
  c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=strength;
  const g=c.createRadialGradient(0,0,0,0,0,1);
  // Canvas normalizes opaque CSS colours (including spectral rgb values)
  // to six-digit hex. Preserve the hue at the transparent edge.
  c.fillStyle=color;
  const edge=/^#[0-9a-f]{6}$/i.test(c.fillStyle)?c.fillStyle+'00':'transparent';
  g.addColorStop(0,color);g.addColorStop(1,edge);
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}

// Side elevations. The y coordinate for a load or a wheel is the contact
// plane. All decorative work stays in local coordinates under reflection.
export function roller(c,x,y,r,phase=0){
  c.save();c.translate(x,y-r);
  c.fillStyle=gradient(c,0,-r,0,2*r,['#6d777a','#182027','#050c13','#2a343c']);
  c.beginPath();c.arc(0,0,r,0,tau);c.fill();
  disc(c,0,0,r*.806,gradient(c,-r,-r,r*2,r*2,silver));
  c.rotate(phase);
  collar(c,0,0,r*.74,5);
  c.fillStyle='#151d24';
  for(let i=0;i<5;i++){
    c.rotate(tau/5);c.beginPath();c.ellipse(0,r*.44,r*.127,r*.171,0,0,tau);c.fill();
  }
  screw(c,0,0,r*.256,0);
  c.restore();
}

export function weightCart(c,x,y,w,h,mass,travel){
  c.save();c.translate(x,y);
  const r=Math.min(.17*h,.13*w), deck=-r*1.65;
  metal(c,-w*.5,deck,w,r*1.34);
  metal(c,-w*.49,deck-5,w*.98,6,true);
  for(const d of [-1,1]){
    roller(c,d*w*.32,0,r,travel/r);
    metal(c,d*w*.47-2,deck-8,4,8);
  }
  const bh=h+deck-6,diam=w*.68;
  for(let i=0;i<4;i++){
    const top=-h+i*bh/4;
    c.fillStyle=gradient(c,-diam/2,0,diam,0,bronze);
    c.fillRect(-diam/2,top,diam,bh/4-.6);
    c.fillStyle='#fff4c466';c.fillRect(-diam/2,top,diam,.8);
  }
  c.fillStyle='#f2d092';c.beginPath();c.ellipse(0,-h,diam*.5,3,0,0,tau);c.fill();
  metal(c,-6,-h-5,12,6);
  for(const d of [-1,1]){
    metal(c,d*w*.381-1.6,-h+3,3.2,bh-3);
    screw(c,d*w*.381,-h+3,2.16,d*.62);
    screw(c,d*w*.381,deck-5,2.16,d*.62);
  }
  const label=mass+' kg';
  c.font='bold 10px system-ui';c.textAlign='center';c.textBaseline='middle';
  const width=c.measureText(label).width+8;
  c.fillStyle='#15202b';c.beginPath();c.roundRect(-width/2,-h+bh/2-8,width,16,2);c.fill();
  c.fillStyle='#fffaf2';c.fillText(label,0,-h+bh/2);
  c.restore();
}

export function crate(c,x,y,w,h){
  c.save();c.translate(x,y);
  const ply=plate('oak',(p,rnd)=>{
    p.fillStyle=gradient(p,0,0,0,384,['#b57b43','#dba266','#a76938']);p.fillRect(0,0,1024,384);
    for(let i=0;i<800;i++){
      const b=rnd()*384;
      p.beginPath();p.lineWidth=rnd()*2+.3;p.strokeStyle=i%3?'#54251039':'#ffedbc55';
      for(let j=0;j<=1024;j+=4)p.lineTo(j,b+Math.sin(j/83+b*.14)*4+Math.sin(j/37)*1.7+Math.exp(-((j-280)**2/6300+(b-109)**2/570))*27+rnd());
      p.stroke();
    }
  });
  c.fillStyle='#4a2d1a';c.fillRect(0,0,w,h);
  if(ply)for(let j=0;j<4;j++)c.drawImage(ply,0,j*h/4,w,h/4-.8);
  for(const d of [.085,.815]){
    metal(c,w*d,0,w*.098,h);
    for(const t of [.105,.89])collar(c,w*(d+.049),h*t,3.3,4);
  }
  metal(c,w*.34,h*.29,w*.32,h*.42);
  c.fillStyle='#1c1a19';c.beginPath();c.roundRect(w*.381,h*.42,w*.238,h*.159,2);c.fill();
  for(const u of [.366,.633])screw(c,w*u,h*.49,1.7,u);
  c.fillStyle='#2b170e88';c.fillRect(0,h-2,w,2);
  c.restore();
}

export function dome(c,x,y,r,color='#ceb277'){
  if(polishedSphere(c,x,y,r,color))return;
  if(!(r>0))return;
  c.save();c.translate(x,y);c.scale(r,r);
  c.beginPath();c.arc(0,0,1,0,tau);c.clip();
  const field=c.createRadialGradient(-.35,-.45,.02,0,0,1);
  field.addColorStop(0,'#ffffff');field.addColorStop(.44,color);
  field.addColorStop(.83,'#272930');field.addColorStop(1,color);
  c.fillStyle=field;c.fillRect(-1,-1,2,2);
  c.fillStyle=gradient(c,0,-.2,0,1.17,['#06111dba','#56412252','#fff9db9e']);
  c.beginPath();c.moveTo(-1,-.04);c.quadraticCurveTo(-.29,.57,1,-.13);c.lineTo(1,1);c.lineTo(-1,1);c.fill();
  c.rotate(-.47);
  for(let i=0;i<5;i++){
    const px=-.71+i*.22;
    c.fillStyle=i%2?'#fffcdf91':'#ffffffba';c.fillRect(px,-.76+px*px*.25,.18,.27);
  }
  c.restore();
}

export function knurl(c,x,y,w,h,gold=false){
  if(!(w>0&&h>0))return;
  c.save();metal(c,x,y,w,h,gold);
  for(let i=2;i<w-1;i+=3){
    c.fillStyle='#01081187';c.fillRect(x+i,y+.6,1,h-1.2);
    c.fillStyle='#fff8e557';c.fillRect(x+i+1,y+.6,.65,h-1.2);
  }
  c.restore();
}

export function coin(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r*.364);
  c.fillStyle=gradient(c,-1,0,2,0,bronze);c.fillRect(-1,0,2,.55);
  c.beginPath();c.arc(0,.55,1,0,Math.PI);c.fill();
  for(let j=0;j<28;j++){
    const a=Math.PI*j/28;
    c.fillStyle='#55261180';c.fillRect(Math.cos(a),Math.sin(a),.025,.54);
  }
  c.fillStyle=gradient(c,-1,-1,2,2,['#bd6130','#ffde90','#b15c27','#ffe6af']);
  c.beginPath();c.arc(0,0,1,0,tau);c.fill();
  c.strokeStyle='#854521';c.lineWidth=.046;c.beginPath();c.arc(0,0,.84,0,tau);c.stroke();
  c.fillStyle='#754320';c.fillRect(-.068,-.62,.148,1.21);c.fillRect(-.26,.47,.52,.12);
  c.restore();
}

export function wireShell(c,x,y,r){
  if(!(r>1))return;
  c.save();c.translate(x,y);
  const copper=gradient(c,-r,-r,2*r,1.4*r,['#472319c4','#b6703495','#ffdc97b9','#814432a1','#632917ba']);
  // Alternate front and rear parallels so the RF meter stays legible.
  for(let j=-10;j<=10;j++){
    const q=Math.sin(j*Math.PI/22),h=r*Math.sqrt(1-q*q);
    c.strokeStyle=copper;
    for(const d of [-1,1]){
      c.globalAlpha=d<0?.31:.84;c.lineWidth=d<0?.7:1;
      c.beginPath();c.ellipse(0,q*r,h,h*.115,0,d<0?Math.PI:0,d<0?tau:Math.PI);c.stroke();
    }
    c.beginPath();c.ellipse(0,0,Math.abs(q*r),r,0,q<0?Math.PI*.5:-Math.PI*.5,q<0?Math.PI*1.5:Math.PI*.5);c.stroke();
  }
  for(const d of [-1,1]){
    knurl(c,-r*.115,d*r-3,r*.23,6,true);
    metal(c,d*r-5,-r*.13,10,r*.26,true);
    for(const v of [-.08,.08])screw(c,d*r,r*v,2.4,v*6);
  }
  c.restore();
}

export function turbineRing(c,x,y,r,n,depth){
  if(!(r>0&&depth>0))return;
  c.save();c.translate(x,y);
  const w=tau*r/n*.94,h=depth;
  c.strokeStyle='#121c26';c.lineWidth=h*1.02;
  c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
  const colors=[silver,bronze].map(v=>gradient(c,-w*.5,-r-h*.5,w*.72,h,v));
  for(let i=0;i<n;i++){
    c.rotate(tau/n);
    c.fillStyle=colors[i%3===0?1:0];c.beginPath();
    c.moveTo(-w*.5,-r-h*.5);c.lineTo(w*.5,-r-h*.5);c.lineTo(w*.435,-r+h*.5);c.lineTo(-w*.435,-r+h*.5);c.closePath();c.fill();
    c.fillStyle='#081727';c.fillRect(-w*.32,-r-h*.31,w*.64,h*.62);
    for(let k=-1;k<=1;k++){
      c.fillStyle=i%3?'#7cbccc':'#f59349';c.fillRect(w*(k*.187-.05),-r-h*.208,w*.11,h*.416);
    }
    if(h>=7){
      c.lineWidth=.85;c.strokeStyle=i%3?'#edb06a':'#589bb1';c.beginPath();
      c.moveTo(w*.124,-r-h*.044);c.bezierCurveTo(w*.146,-r-h*.98,w*.67,-r-h*.92,w*.55,-r-h*.32);c.stroke();
      for(const d of [-1,1])metal(c,d*w*.39-1,-r-h*.39,2,h*.78);
    }
    if(h>6)for(const d of [-1,1])screw(c,d*w*.385,-r,h*.093,i*1.79);
  }
  c.restore();
}

export function lensCell(c,x,y,h){
  const hh=Math.max(1,h*.51);
  c.save();c.translate(x,y);
  const g=gradient(c,-7,0,14,0,['#3886a462','#e6faff98','#90ebfa47','#1757836f']);
  c.fillStyle=g;c.strokeStyle='#4ca2ab';c.lineWidth=1;
  c.beginPath();c.ellipse(0,0,7,hh,0,0,tau);c.fill();c.stroke();
  for(const d of [-1,1]){
    c.strokeStyle='#f5ffffdb';c.lineWidth=1.1;
    c.beginPath();c.ellipse(0,0,5.5,hh*.99,0,d<0?3.37:.26,d<0?4.32:1.18);c.stroke();
    knurl(c,-12,d*hh-4,24,8);
    screw(c,0,d*hh,2.4,d*.58);
    metal(c,-9,d*(hh-5)-1,18,2,true);
  }
  c.restore();
}

export function facadePane(c,x,y,w,h){
  if(!(w>0&&h>0))return;
  c.save();c.translate(x,y);
  c.beginPath();c.rect(0,0,w,h);c.clip();
  c.fillStyle=gradient(c,0,0,w*.33,h,['#0c263dd6','#5091b49e','#afe1e9ae','#315772bd','#162634e2']);
  c.fillRect(0,0,w,h);
  for(let i=0;i<9;i++){
    const top=h*(.76+.165*Math.sin(i*11.743+x*.01));
    c.fillStyle='#192f4473';c.fillRect(i*w/9,top,w*.113,h-top);
  }
  c.fillStyle='#d9f3ff47';c.beginPath();c.moveTo(w*.18,0);c.lineTo(w*.51,0);c.lineTo(w*.24,h);c.lineTo(0,h);c.fill();
  c.fillStyle='#0f2131a6';c.fillRect(0,0,w,1.6);c.fillRect(0,0,1.4,h);
  c.fillStyle='#e5eff7b0';c.fillRect(w*.51,0,.9,h);c.fillRect(0,h*.25,w,.84);
  c.fillStyle='#152a3ca0';c.fillRect(0,h-1,w,1);
  c.restore();
}

export function scopeBarrel(c,x1,x2,y,h){
  const width=x2-x1;
  if(width<45||h<15)return;
  c.save();
  const g=gradient(c,0,y-h*.5,0,h,['#142836aa','#adc4cf63','#45728714','#3e72790c','#54687755','#1427359b']);
  c.fillStyle=g;c.fillRect(x1,y-h*.5,width,h);
  for(const d of [-1,1])metal(c,x1,y+d*h*.5-2,width,4);
  for(const d of [-1,1]){
    const edge=y+d*h*.5;
    metal(c,x1+width*.6,edge-3,width*.36,6,true);
    for(let j=0;j<11;j++)metal(c,x1+width*(.61+j*.03),edge-4,1.6,j%5?4:8);
    knurl(c,x1+width*.4,edge-5,width*.165,10);
  }
  for(const x of [x1,x2-12]){
    for(const d of [-1,1]){
      knurl(c,x,y+d*h*.49-h*.09,12,h*.18,true);
      screw(c,x+6,y+d*h*.49,2.15,d*.7);
    }
  }
  c.restore();
}

export function alloys(c,name,cx,y,w,dist,flipped=false){
  const axles=name==='sedan'?[.181,.807,.082]:
    name==='ev_car'?[.19,.833,.079]:[.205,.807,.082];
  const r=w*axles[2],angle=dist/Math.max(1,r);
  c.save();c.translate(cx,y);if(flipped)c.scale(-1,1);
  for(const ratio of axles.slice(0,2)){
    const x=(ratio-.5)*w;
    pool(c,x,0,r*1.35,r*.24,'#081016',.85);
    c.save();c.translate(x,-r);
    disc(c,0,0,r,gradient(c,0,-r,0,2*r,['#101318','#434951','#0e1219','#1e242b','#080b10']));
    c.strokeStyle='#868b9166';c.lineWidth=r*.032;
    c.beginPath();c.arc(0,0,r*.86,0,tau);c.stroke();
    disc(c,0,0,r*.741,gradient(c,0,-r,0,r*2,silver));
    disc(c,0,0,r*.646,'#0d1420');
    disc(c,0,0,r*.556,gradient(c,-r*.52,-r*.52,r,r,silver));
    disc(c,0,0,r*.341,'#263443');
    c.fillStyle=name==='ev_car'?'#29a7bb':'#c24425';
    c.beginPath();c.roundRect(-r*.59,-r*.249,r*.198,r*.496,r*.063);c.fill();
    c.rotate(angle);
    const n=name==='ev_car'?5:name==='sedan'?9:6;
    for(let i=0;i<n;i++){
      c.rotate(tau/n);
      c.fillStyle=gradient(c,-r*.13,0,r*.26,0,silver);
      c.beginPath();c.moveTo(-r*.089,-r*.098);c.lineTo(-r*.134,-r*.676);
      c.lineTo(r*(n===5?.224:.064),-r*.615);c.lineTo(r*.087,-r*.103);c.closePath();c.fill();
      if(n<9){
        c.fillStyle='#253546';c.beginPath();c.moveTo(0,-r*.223);c.lineTo(-r*.067,-r*.621);c.lineTo(r*.043,-r*.621);c.fill();
      }
      if(r>8)disc(c,0,-r*.237,r*.035,'#121923');
    }
    c.restore();dome(c,x,-r,r*.203,'#cddae3');
  }
  c.restore();
}

export function overheadCar(c,x,y,len,a,paint){
  c.save();c.translate(x,y);c.rotate(a);c.scale(len/200,len/200);
  c.fillStyle='#09162784';
  c.beginPath();c.ellipse(0,3,100,42,0,0,tau);c.fill();
  const car=getSimSprite('car_topdown');
  if(car){
    c.shadowColor='#07131b90';c.shadowBlur=4;c.shadowOffsetY=2;
    c.drawImage(car,33,36,294,131,-100,-44.56,200,89.12);
    c.shadowColor='transparent';
    c.fillStyle=gradient(c,-52,-36,70,72,['#000e1700','#ecf8ff43','#050d1d05','#070e179e']);
    c.beginPath();c.roundRect(-43,-25,66,50,13);c.fill();
    for(const d of [-1,1]){
      c.save();c.scale(1,d);
      c.strokeStyle='#1b202b94';c.lineWidth=1.2;c.beginPath();c.moveTo(43,29);c.quadraticCurveTo(78,25,87,12);c.stroke();
      c.fillStyle=gradient(c,75,18,15,11,silver);
      c.beginPath();c.ellipse(85,24,3.8,9,.65,0,tau);c.fill();
      disc(c,87,22,2.62,'#f7ffff');disc(c,83,27,1.83,'#c7ebff');
      c.restore();
    }
    // Preserve the turn warning on the rear lights of the sliding car.
    for(const d of [-1,1]){
      c.fillStyle=paint==='#c82128'?'#ff3027':'#9d2231';
      c.beginPath();c.ellipse(-91,d*26,2.65,8.9,d*.49,0,tau);c.fill();
    }
    c.restore();return;
  }
  for(const d of [-1,1])for(const axle of [-57,57]){
    c.fillStyle='#111920';c.beginPath();c.roundRect(axle-15,d*39-5,30,10,4);c.fill();
  }
  for(const d of [-1,1]){
    c.save();c.scale(1,d);
    c.fillStyle=gradient(c,0,0,0,42,[paint,paint,'#d5e4ee',paint,'#1f2935']);
    c.beginPath();c.moveTo(-99,-1);c.quadraticCurveTo(-99,33,-86,37);
    c.bezierCurveTo(-57,45,-12,34,36,39);c.bezierCurveTo(82,44,100,34,100,-1);c.fill();
    c.fillStyle='#162b3d';c.beginPath();c.moveTo(-70,-1);c.quadraticCurveTo(-69,28,-59,30);
    c.lineTo(32,31);c.quadraticCurveTo(60,27,61,-1);c.fill();
    c.fillStyle='#adcdd960';c.beginPath();c.moveTo(21,-1);c.lineTo(29,28);c.lineTo(42,23);c.lineTo(36,-1);c.fill();
    c.fillStyle=gradient(c,0,0,0,26,[paint,paint,'#a4c3d0',paint]);c.beginPath();
    c.moveTo(-39,-1);c.lineTo(-34,23);c.lineTo(14,23);c.lineTo(22,-1);c.fill();
    c.strokeStyle='#131e349b';c.lineWidth=1.35;
    c.beginPath();c.moveTo(-73,31);c.bezierCurveTo(-68,20,-40,19,-33,24);c.lineTo(15,24);c.lineTo(53,31);c.stroke();
    c.fillStyle=gradient(c,14,0,48,12,['#08192da9','#f4fdff64','#a7cbc93a','#06131e80']);
    c.beginPath();c.moveTo(24,0);c.lineTo(17,23);c.lineTo(45,27);c.quadraticCurveTo(55,24,57,0);c.fill();
    c.fillStyle='#0c1927';c.fillRect(-14,22,4,12);
    for(const x of [-34,1])metal(c,x,32,10,2);
    metal(c,-79,2,2,23);
    c.strokeStyle='#f9ffff97';c.beginPath();c.moveTo(42,32);c.bezierCurveTo(63,33,76,22,86,15);c.stroke();
    metal(c,-94,9,5,19,true);
    c.fillStyle='#ff3c30';c.fillRect(-96,11,4,17);
    c.fillStyle='#f7fdff';c.beginPath();c.ellipse(87,24,5,11,.66,0,tau);c.fill();
    c.fillStyle=paint;c.beginPath();c.ellipse(26,40,6,9,-.45,0,tau);c.fill();
    c.strokeStyle='#121a2855';c.lineWidth=1.6;c.beginPath();c.moveTo(52,29);c.lineTo(87,15);c.stroke();
    c.restore();
  }
  c.restore();
}

// A threaded instrument lens with nested bevels and coated glass.
export function objective(c,x,y,r){
  if(!(r>0))return;
  c.save();c.translate(x,y);c.scale(r,r);
  disc(c,0,0,1,gradient(c,-1,-1,2,2,silver));
  disc(c,0,0,.916,'#0b1118');
  disc(c,0,0,.821,gradient(c,.9,.7,-1.6,-1.7,['#39525d','#0f2039','#647077','#070d17']));
  const glass=c.createRadialGradient(.2,-.22,0,0,0,.77);
  ['#020717','#131934','#29417a','#0a1a28','#3f907e','#020913'].forEach((v,i)=>glass.addColorStop(i/5,v));
  disc(c,0,0,.76,glass);
  for(let i=0;i<9;i++){
    c.rotate(tau/9);
    c.fillStyle=gradient(c,0,-.56,0,.32,['#43788866','#081727','#243c49']);
    c.beginPath();c.moveTo(-.29,-.477);c.lineTo(.122,-.547);c.lineTo(.33,-.21);
    c.lineTo(.06,-.235);c.closePath();c.fill();
  }
  disc(c,0,0,.268,'#01060c');
  c.rotate(-.62);
  for(let i=0;i<3;i++){
    c.fillStyle=['#fffdf2cc','#b8f9ff99','#99d7f799'][i];
    c.fillRect(-.33+i*.199,-.55,.164,.243);
  }
  disc(c,.32,.35,.089,'#f79ea87f');disc(c,.16,.21,.036,'#fefff6de');
  c.restore();
}

export function tankFrame(c,x,y,w,h){
  c.save();
  c.beginPath();c.roundRect(x-2,y-2,w+4,h+4,7);
  c.strokeStyle=gradient(c,x,y,0,h,silver);c.lineWidth=4;c.stroke();
  for(const d of [-1,1]){
    const cx=x+w*.5+d*(w*.5+1);
    for(const u of [.21,.5,.79])screw(c,cx,y+h*u,1.6,u*3);
    metal(c,cx-2,y+h*.32,4,h*.35,true);
    const X=x+w*(d<0?.226:.78),Y=d<0?y:y+h;
    metal(c,X-7,Y-2,14,4,true);
    screw(c,X,Y,3.5,d*.6);
  }
  c.restore();
}

export function roofTiles(c,left,right,peak){
  const w=right.x-left.x,h=left.y-peak.y;
  if(!(h>0&&w>0))return;
  const pitch=h/9,tw=w/23;
  c.save();c.translate(left.x,peak.y);
  for(let j=0;j<9;j++){
    const y=pitch*j;
    c.fillStyle=gradient(c,0,y,0,pitch,['#35100c8c','#efc79728','#e7ad7517','#ffbf8547','#240f0c99']);
    c.fillRect(0,y,w,pitch);
    for(let i=-1;i<24;i++){
      const x=(i+.5*(j%2))*tw;
      c.fillStyle=gradient(c,x,0,tw,0,['#2f110cb0','#f9c78a65','#eb915c24','#51201331','#31161266']);
      c.fillRect(x,y,tw,pitch);
    }
  }
  c.restore();
}

export function bottleWall(c,x,y,w,h){
  c.save();c.translate(x,y);
  c.fillStyle=gradient(c,-w*.5,0,w,0,['#073d5275','#e0ffffbd','#ffffff24','#76c2df0c','#06365534','#03253561','#b2dbff7d']);
  c.fillRect(-w*.5,0,w,h);
  for(const d of [-1,1]){
    for(let j=0;j<4;j++){
      const cy=h*(.5+d*(.336+.031*j));
      c.strokeStyle='#192e4940';c.lineWidth=2;
      c.beginPath();c.ellipse(0,cy,w*.513,2.5,0,0,Math.PI);c.stroke();
      c.strokeStyle='#f4ffffbc';c.lineWidth=.82;c.stroke();
    }
    c.fillStyle='#ffffff9c';c.fillRect(d*w*.417,h*.22,1.6,h*.53);
    const inset=h*(d<0?.177:.821);
    metal(c,-w*.5,inset,w,4);
    for(let i=0;i<6;i++)screw(c,(i-2.5)*w*.162,inset+2,1.19,i*.48);
    for(let i=0;i<17;i++){
      c.fillStyle='#102332b9';c.fillRect(d*w*.29,h*(.26+.028*i),w*(i%4?.043:.107),1);
    }
  }
  c.restore();
}

export function detectorShoe(c,x,y){
  c.save();c.translate(x,y);
  for(const [dy,color,size] of [[3,'#0d171d',5],[0,'#343f4a',5],[-1,'#8da1a9',1.1]]){
    c.strokeStyle=color;c.lineWidth=size;
    c.beginPath();c.ellipse(0,dy,40,5,0,0,tau);c.stroke();
  }
  for(const d of [-1,1]){
    metal(c,d*18-8,-2,16,4);screw(c,d*26,0,1.8,d);
  }
  for(const d of [-1,1]){
    c.strokeStyle=gradient(c,0,-4,0,8,bronze);c.lineWidth=1.5;
    c.beginPath();c.ellipse(d*14,0,14,3,0,0,tau);c.stroke();
    metal(c,d*10-2,-7,4,9);
  }
  knurl(c,-7,-9,14,10);screw(c,0,-4,3.6,.45);
  c.restore();
}

export function rotorBlade(c,r){
  c.save();c.scale(r/100,r/100);
  const g=gradient(c,-7,0,13,0,['#495661','#a1bac1','#fcfcf4','#c6d1d9','#718595']);
  c.fillStyle=g;c.strokeStyle='#243443ad';c.lineWidth=.66;
  c.beginPath();c.moveTo(-2.3,-6);c.bezierCurveTo(-2,-15,-8,-17,-6,-35);
  c.quadraticCurveTo(-3,-72,1,-100);c.lineTo(3,-100);
  c.bezierCurveTo(5,-65,5,-32,2.3,-7);c.closePath();c.fill();c.stroke();
  c.clip();
  for(const y of [-99,-91]){c.fillStyle='#b63d29';c.fillRect(-5,y,11,5);}
  for(const y of [-13,-16,-19])metal(c,-7,y,14,1.5);
  c.restore();
}

// A serviceable turbine hall with a corrugated rainscreen, skylights,
// loading bay and a grated catwalk. The experiment draws its cutaway last.
export function turbineHall(c,x,y,w,h){
  if(w<3||h<5)return;
  c.save();
  c.fillStyle=gradient(c,x,y,w,h*.2,['#263845','#89989a','#c3cec8','#62717a','#374853']);
  c.fillRect(x,y,w,h);
  surface(c,'alloy',x,y,w,h,.3);
  for(let k=0;k<w-1;k+=4){
    c.fillStyle='#1c2b3c61';c.fillRect(x+k,y,1.4,h);
    c.fillStyle='#f8ffff55';c.fillRect(x+k+1.5,y,.65,h);
  }
  const top=y+h*.04;
  for(let i=0;i<8;i++)facadePane(c,x+w*(.037+i*.119),top,w*.105,h*.11);
  for(const dy of [0,.165,.944])metal(c,x-1,y+dy*h,w+2,Math.min(5,h*.043));
  metal(c,x+w*.82,y+.19*h,w*.095,h*.74);
  for(let i=0;i<8;i++)metal(c,x+w*.814,y+h*(.21+.094*i),w*.108,2,true);
  for(const k of [.025,.965])metal(c,x+k*w,y,.026*w,h);
  c.fillStyle='#293540';c.fillRect(x+w*.08,y+.25*h,w*.654,h*.63);
  for(let i=0;i<10;i++)metal(c,x+.1*w,y+h*(.286+.059*i),.615*w,.03*h);
  c.restore();
}

export function fuelStack(c,x,y,w,h){
  c.save();
  c.fillStyle=gradient(c,x,y,0,h,['#293e4c','#aec2c2','#93a2a7','#233441','#122034']);
  c.fillRect(x,y,w,h);
  for(let i=0;i<26;i++){
    const l=x+w*(.105+.03*i);
    c.fillStyle=gradient(c,l,y,.03*w,0,['#0c1c26','#62808b','#1d323c']);
    c.fillRect(l,y+.042*h,w*.03,h*.921);
  }
  for(const side of [.024,.895]){
    metal(c,x+side*w,y,.081*w,h);
    for(let i=0;i<6;i++)screw(c,x+(side+.04)*w,y+(.064+i*.176)*h,Math.min(3,.026*w),i);
  }
  for(const k of [.068,.916]){
    metal(c,x+w*.026,y+h*k,.947*w,h*.024);
    for(const i of [.24,.74])metal(c,x+i*w,y-4,w*.039,7,true);
  }
  metal(c,x+w*.48,y+h*.04,.04*w,h*.92,true);
  c.restore();
}

export function scannerFace(c,x,y,r,accent){
  c.save();c.translate(x,y);c.scale(r,r);
  const v=gradient(c,-.7,-1,.63,2,['#aec1c8','#f8ffff','#dce7e7','#a6babf','#8399a5']);
  c.strokeStyle=v;c.lineWidth=.16;
  c.beginPath();c.arc(0,0,1.01,0,tau);c.stroke();
  for(const [radius,color,w] of [[.921,'#2e4f5d',.022],[.944,accent,.017],[1.09,'#657d8a',.012]]){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,radius,0,tau);c.stroke();
  }
  for(const d of [-1,1]){
    c.fillStyle='#1b3341';c.beginPath();c.roundRect(d*1.012-.069,-.151,.138,.302,.024);c.fill();
    c.fillStyle='#367085';c.fillRect(d*1.012-.059,-.129,.118,.097);
    for(let j=0;j<3;j++)for(let i=0;i<2;i++)disc(c,d*1.012+(i-.5)*.057,j*.049,.014,j===0?accent:'#b9cbd1');
  }
  c.fillStyle='#1f3645';c.beginPath();c.roundRect(-.181,-1.068,.362,.105,.024);c.fill();
  c.fillStyle=accent;c.fillRect(-.136,-1.029,.272,.017);
  c.restore();
}

export function piezoHead(c,x,y,length,width){
  c.save();c.translate(x,y);c.scale(width,length);
  c.fillStyle=gradient(c,-.5,0,1,0,['#68818e','#d4dedd','#fbffff','#d9e0de','#a5b5bb','#6b808b']);
  c.beginPath();c.moveTo(-.46,0);c.quadraticCurveTo(-.58,-.215,-.292,-.404);
  c.bezierCurveTo(-.16,-.49,-.31,-.851,-.098,-.884);
  c.lineTo(.098,-.884);c.bezierCurveTo(.31,-.851,.16,-.49,.292,-.404);
  c.quadraticCurveTo(.58,-.215,.46,0);c.closePath();c.fill();
  c.fillStyle='#233541';c.fillRect(-.086,-1,.172,.141);
  c.beginPath();c.roundRect(-.473,-.076,.946,.098,.043);c.fill();
  c.fillStyle='#0b8295';c.fillRect(-.479,-.162,.958,.039);
  c.fillStyle='#718a94';for(let i=0;i<6;i++)c.fillRect(-.114,-.721+.04*i,.228,.016);
  c.restore();
}

// Canvas components have their own local design space. The caller projects
// the contact point or pivot, including bank, pitch and heading.
export function cabin(c,x,y,w,h){
  c.save();c.translate(x,y);c.scale(w/180,h/114);
  c.beginPath();c.moveTo(-69,3);c.quadraticCurveTo(-91,8,-90,48);
  c.bezierCurveTo(-89,99,-83,109,-56,113);c.lineTo(56,113);
  c.bezierCurveTo(83,109,89,99,90,48);c.quadraticCurveTo(91,8,69,3);c.closePath();
  c.fillStyle=gradient(c,-90,0,180,0,['#06263f','#1082a7','#095383','#188ebe','#043354']);c.fill();
  c.save();c.clip();
  c.fillStyle=gradient(c,0,68,0,46,['#d2f4ff42','#03142100','#0c223373','#101a2d']);c.fillRect(-90,68,180,46);
  c.fillStyle='#10202a';c.fillRect(-91,9,182,61);
  for(const [a,b] of [[-89,-39],[-36,-2],[2,36],[39,89]]){
    facadePane(c,a,12,b-a,53);
    metal(c,a,10,2,58);
  }
  c.fillStyle='#eeb14a';c.fillRect(-91,72,182,5);
  for(const d of [-1,1]){
    metal(c,d*38-1,8,2,95);
    metal(c,d*59-10,85,20,5);
    screw(c,d*79,84,2.5,.73*d);
    metal(c,d*7-2,62,4,19);
  }
  c.fillStyle='#0d2534';c.fillRect(-1,65,2,40);
  for(let j=0;j<5;j++)metal(c,-80,100+j*2,160,2);
  c.restore();
  metal(c,-85,0,170,10);metal(c,-44,-4,88,5);
  for(const d of [-1,1])collar(c,d*31,1,4,6);
  c.restore();
}

export function rover(c,w,h){
  c.save();c.scale(w/24,h/15);
  for(const x of [-7.7,7.7]){
    metal(c,x-.9,-10,1.8,20);
    for(const d of [-1,1]){
      const y=d*8.9;
      c.fillStyle='#101a22';c.beginPath();c.roundRect(x-4.3,y-2.6,8.6,5.2,1.1);c.fill();
      for(let i=-3;i<=3;i++){
        c.strokeStyle='#62717e';c.lineWidth=.47;c.beginPath();
        c.moveTo(x+i,y-2.2);c.lineTo(x+i+.48,y);c.lineTo(x+i,y+2.2);c.stroke();
      }
    }
  }
  c.beginPath();c.moveTo(-11,-6);c.lineTo(6,-6);c.quadraticCurveTo(15,0,6,6);
  c.lineTo(-11,6);c.closePath();c.fillStyle=gradient(c,0,-6,0,12,bronze);c.fill();
  c.fillStyle='#103142';c.fillRect(-9,-4,9,8);
  for(let j=-3;j<4;j+=2)metal(c,-8,j-.4,6,.8);
  objective(c,5,0,4.14);metal(c,10,-2.6,2,5.2);
  c.restore();
}

export function glider(c,x,y,w,angle){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(w/180,w/180);
  function panel(points,paint){
    c.beginPath();for(const [u,v] of points)c.lineTo(u,v);c.closePath();
    c.fillStyle=paint;c.fill();c.strokeStyle='#142838bb';c.lineWidth=.65;c.stroke();
  }
  const finish=gradient(c,0,-9,0,16,['#96becb','#fffffe','#d7e3e9','#264157']);
  panel([[-86,-4],[-86,-28],[-80,-28],[-66,-4]],finish);
  panel([[-89,-26],[-68,-27],[-62,-24],[-86,-23]],'#c63622');
  panel([[-25,-3],[-52,-36],[-43,-38],[11,-4]],gradient(c,0,-38,0,35,silver));
  c.beginPath();c.moveTo(-87,-5);c.lineTo(6,-7);c.bezierCurveTo(28,-9,54,-17,81,-5);
  c.bezierCurveTo(97,2,84,7,65,8);c.quadraticCurveTo(42,10,21,6);
  c.lineTo(-86,-1);c.closePath();c.fillStyle=finish;c.fill();c.lineWidth=.7;c.stroke();
  c.beginPath();c.moveTo(23,-9);c.bezierCurveTo(35,-22,57,-19,72,-8);c.quadraticCurveTo(44,-5,23,-9);
  c.fillStyle=gradient(c,0,-18,0,11,['#c8edff','#4a788b','#103046','#0b1922']);c.fill();c.stroke();
  c.strokeStyle='#e6f6fa';c.beginPath();c.moveTo(43,-17);c.lineTo(39,-8);c.stroke();
  c.strokeStyle='#bc3916';c.lineWidth=1.6;c.beginPath();c.moveTo(-84,-3);c.quadraticCurveTo(68,5,83,0);c.stroke();
  panel([[24,-2],[-21,35],[-36,34],[-11,-3]],gradient(c,-27,18,17,20,['#648799','#fdfdfc','#b4d2df','#487280']));
  panel([[-21,35],[-36,34],[-32,29],[-15,30]],'#bb3523');
  c.restore();
}

export function burner(c,x,y,h,t){
  c.save();c.translate(x,y);
  metal(c,-8,-10,16,10,true);metal(c,-11,-4,22,4);metal(c,-9,-12,18,4);
  screw(c,0,-5,2.7,.53);
  c.translate(0,-11);
  for(let i=0;i<3;i++){
    const w=8-i*2.7,tip=-h*(1-i*.238),drift=1.75*Math.sin(t*10+i);
    c.beginPath();c.moveTo(-w,0);c.bezierCurveTo(-w*1.38,tip*.37,drift-1,tip*.56,drift,tip);
    c.bezierCurveTo(drift+3,tip*.5,w*1.31,tip*.45,w,0);c.quadraticCurveTo(0,3,-w,0);
    c.fillStyle=gradient(c,0,tip,0,-tip,[i?'#efffffb0':'#80caff14',i?'#bbfaff':'#48adffde',i?'#19d4ff':'#1442de']);c.fill();
  }
  c.restore();
}

export function trout(c,x,y,t){
  c.save();c.translate(x,y);c.scale(1.32,1.32);
  const fin=-14+1.6*Math.sin(t*6);
  c.fillStyle=gradient(c,0,-5,0,10,['#093549','#537c70','#efb959','#fff0a4','#42686a']);
  c.beginPath();c.moveTo(fin,-4);c.lineTo(-8,-1.2);c.quadraticCurveTo(3,-8,10,0);
  c.quadraticCurveTo(3,7,-8,1);c.lineTo(fin,4);c.lineTo(-12,0);c.closePath();c.fill();
  for(let j=-2;j<4;j++)disc(c,j*1.73,-1+Math.cos(j)*.65,.49,'#4b371f');
  disc(c,6,-.5,1.04,'#d3b068');disc(c,6.1,-.5,.73,'#131729');
  c.restore();
}

export function microphone(c,x,y,color){
  c.save();c.translate(x,y);
  metal(c,-5,-1,10,17);knurl(c,-6,8,12,5);metal(c,-8,-12,16,18);
  c.beginPath();c.roundRect(-7,-11,14,16,5);c.clip();
  c.fillStyle='#142837';c.fillRect(-7,-11,14,16);
  for(let j=0;j<7;j++)metal(c,-8,-10+j*2,16,1.4);
  c.fillStyle=color;c.fillRect(-8,3,16,2);c.restore();
}

export function luminaire(c,base,top,tip,on){
  c.save();
  const x=base.x,y=top.y;
  metal(c,x-4,y+17,8,base.y-y-17);
  for(const [width,stroke] of [[9,'#223442'],[6,'#8195a5'],[2,'#e6f3fc']]){
    c.beginPath();c.moveTo(x,y+26);c.quadraticCurveTo(x,y, x-23,y);c.lineTo(tip.x+4,y);
    c.lineWidth=width;c.strokeStyle=stroke;c.stroke();
  }
  c.translate(tip.x,y);
  c.beginPath();c.moveTo(-31,2);c.quadraticCurveTo(-21,-16,12,-10);
  c.quadraticCurveTo(23,-8,27,3);c.closePath();
  c.fillStyle=gradient(c,0,-10,0,14,silver);c.fill();
  for(let j=-3;j<=3;j++)metal(c,j*4-1,-10,2,6);
  metal(c,-32,1,60,4);
  for(let j=-4;j<5;j++)dome(c,j*5.5-2,6,2.6,on?'#fffabd':'#768183');
  c.restore();
}

export function tubeFeedthrough(c,x,y,sign,w){
  c.save();c.translate(x,y);c.scale(1,sign);
  for(let j=0;j<3;j++){
    const b=w-j*1.5;
    c.fillStyle=gradient(c,-b,0,2*b,0,['#677c8b','#f3fafa','#b0c6d0','#455569']);
    c.beginPath();c.roundRect(-b,j*4,2*b,3.75,1.7);c.fill();
  }
  metal(c,-w*.56,12,w*1.12,6,true);
  c.restore();
}

export function shellReflection(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);
  c.strokeStyle=gradient(c,0,-1,0,2,['#fcffffc2','#749ac63a','#10172f8c','#b8efffaa']);
  c.lineWidth=.048;c.beginPath();c.arc(0,0,.976,0,tau);c.stroke();
  c.rotate(-.48);
  c.strokeStyle='#ffffff96';c.lineWidth=.029;c.beginPath();c.arc(0,0,.83,-2.26,-1.46);c.stroke();
  for(let j=0;j<3;j++)disc(c,-.27+j*.07,-.682,.025,'#effffcaa');
  c.restore();
}

export function corona(c,x,y,r,t){
  c.save();c.translate(x,y);
  for(let i=0;i<19;i++){
    c.rotate(tau/19);
    const h=r*(.86+.34*Math.sin(i*54+t*.54));
    c.strokeStyle=gradient(c,0,0,0,-h-9,['#ffee9f','#ff941ca3','#ff641715']);c.lineWidth=.9;
    c.beginPath();c.moveTo(-4,-r*.63);c.bezierCurveTo(-12,-h,-2,-h-9,4,-r*.62);c.stroke();
  }
  c.restore();
}

export function crystal(c,x,y,w,h){
  const wafer=plate('wafer',(p,rnd)=>{
    for(let j=0;j<24;j++)for(let i=0;i<64;i++){
      const u=i*16,v=j*16;
      p.fillStyle=rnd()>.5?'#58698e2d':'#ffefdc48';p.fillRect(u,v,15,15);
      p.strokeStyle='#26426156';p.strokeRect(u,v,15,15);
      p.fillStyle='#ecfffeb0';p.fillRect(u+1,v+1,10,1);
      p.fillStyle='#3432484f';p.fillRect(u+3,v+7,8,4);
    }
    for(let i=0;i<82;i++){
      p.fillStyle='#f6f5ff27';p.fillRect(rnd()*1024,0,.8,384);
    }
  });
  c.save();if(wafer)c.drawImage(wafer,x,y,w,h);
  c.fillStyle=gradient(c,x,y,w*.53,h,['#070a3080','#84b6d422','#fbffff55','#48578337','#04152f61']);
  c.fillRect(x,y,w,h);c.restore();
}

export function torusCoils(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r/150,r/150);
  for(let i=0;i<18;i++){
    c.rotate(tau/18);
    c.beginPath();c.roundRect(-17,-153,34,26,6);
    c.fillStyle=gradient(c,-17,-153,34,26,silver);c.fill();
    c.fillStyle='#101b23';c.fillRect(-13,-151,26,22);
    for(let j=-3;j<=3;j++)metal(c,j*3-1.5,-151,3,22,true);
    metal(c,-15,-143,30,5);
    for(const d of [-1,1])screw(c,d*13,-140,2.14,d*.45);
  }
  c.restore();
}

export function applianceStand(c,x,y,w,h){
  c.save();c.translate(x,y);
  c.fillStyle=gradient(c,0,-h*.922,0,h*1.36,['#465968d4','#c3d2daed','#e8eef1f4','#647587e9']);
  c.beginPath();c.roundRect(-w,-h*.92,2*w,h*1.36,6);c.fill();
  for(const d of [-1,1]){
    metal(c,d*(w-2)-2,-h*.86,4,h*1.31);
    for(const t of [-.8,.35])screw(c,d*(w-3),t*h,2.2,d*.7);
  }
  pool(c,0,h*.395,w*.91,5,'#1e2b36',.65);
  metal(c,-w,h*.4,w*2,5);
  c.restore();
}

export function drum(c,x,y,r,a){
  c.save();c.translate(x,y);c.scale(r,r);
  disc(c,0,0,1.06,gradient(c,-1,-1,2,2,silver));disc(c,0,0,.962,'#0b1321');
  disc(c,0,0,.843,gradient(c,-1,-1,1,2,['#47535d','#253541','#142335','#5f7482']));
  c.save();c.rotate(a);
  for(let i=0;i<21;i++){
    c.rotate(tau/21);
    for(const v of [.48,.61,.726])disc(c,.012,-v,.039,'#08111c');
    if(i%7===0){
      c.beginPath();c.moveTo(-.087,-.844);c.lineTo(-.022,-.192);
      c.quadraticCurveTo(.037,-.123,.12,-.83);c.fillStyle=gradient(c,-.1,0,.2,0,silver);c.fill();
    }
  }
  c.restore();disc(c,0,0,.176,gradient(c,-.15,-.15,.27,.295,silver));
  shellReflection(c,0,0,.913);c.restore();
}

export function liftInterior(c,x,y,w,h){
  if(w<24||h<35)return;
  c.save();c.translate(x,y);
  const panel=gradient(c,0,0,w*.52,h,['#212d38aa','#8eafbd83','#102332ad']);
  c.fillStyle=panel;c.fillRect(0,0,w,h);
  for(const u of [.18,.5,.82])metal(c,w*u-1,0,2,h);
  for(const d of [-1,1]){
    const X=w*(.5+d*.432);
    metal(c,X-5,h*.29,10,h*.38);
    for(let j=0;j<5;j++)disc(c,X,h*(.354+j*.062),2.1,'#203248');
    pool(c,X,h*.05,w*.22,h*.43,'#fff8d3',.46);
    metal(c,X-5,h*.65,10,10);
  }
  metal(c,3,h*.672,w-6,5);
  c.fillStyle='#fffce4';c.fillRect(w*.133,1,w*.734,3);
  c.restore();
}

export function diffuser(c,x,y,w){
  c.save();c.translate(x,y);c.scale(w/112,w/112);
  for(const d of [-1,1]){
    pool(c,d*41,0,12,2.5,'#030812',.9);
    for(const z of [22,29]){
      disc(c,d*z,-7,3.2,gradient(c,0,-10,0,6,silver));disc(c,d*z,-7,2.2,'#0c1118');
    }
  }
  for(let j=-2;j<=2;j++)metal(c,j*6-1,-10,2,5);
  c.restore();
}

// Cutaway epoxy package. The die sits in the reflector on the cathode lead.
export function ledPackage(c,x,y,size,color,lit){
  c.save();c.translate(x,y);c.scale(size,size);
  c.lineCap='round';c.lineJoin='round';
  for(const d of [-1,1]){
    c.beginPath();c.moveTo(d*.89,0);c.lineTo(d*.34,0);c.lineTo(d*.34,-.22);
    c.strokeStyle='#364150';c.lineWidth=.104;c.stroke();
    c.strokeStyle='#ecf3f5';c.lineWidth=.043;c.stroke();
  }
  c.beginPath();c.moveTo(-.54,-.02);c.lineTo(-.54,-.5);
  c.bezierCurveTo(-.54,-1.195,.54,-1.195,.54,-.5);c.lineTo(.54,-.02);c.closePath();
  c.fillStyle=gradient(c,-.54,0,1.08,0,['#163d507d','#c8e8ecbd','#f8fcf766','#35778f7f','#324654d9']);c.fill();
  c.lineWidth=.023;c.strokeStyle='#334d67';c.stroke();
  c.beginPath();c.moveTo(.39,-.107);c.lineTo(.39,-.348);c.lineTo(.23,-.348);
  c.lineTo(.303,-.5);c.lineTo(-.159,-.5);c.lineTo(-.047,-.292);c.lineTo(.29,-.292);c.lineTo(.29,-.1);
  c.fillStyle=gradient(c,-.1,0,.55,0,silver);c.fill();
  c.fillStyle=lit?color:'#303a43';c.fillRect(-.014,-.566,.169,.101);
  c.strokeStyle='#b47d35';c.lineWidth=.022;c.beginPath();c.moveTo(-.34,-.195);
  c.bezierCurveTo(-.34,-.569,-.126,-.781,.031,-.551);c.stroke();
  if(lit)pool(c,.05,-.55,.69,.69,color,.9);
  c.strokeStyle='#fcffffbc';c.lineWidth=.067;c.beginPath();c.arc(0,-.49,.446,3.19,4.22);c.stroke();
  c.fillStyle=gradient(c,-.617,0,1.234,0,silver);c.fillRect(-.617,-.136,1.234,.135);
  c.restore();
}
