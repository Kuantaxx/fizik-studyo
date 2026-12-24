// The same elevation is sampled floor by floor by Canvas and WebGL.
// Keep the architectural scale stable while the floor plates translate.
const elevations=new Map();
export function elevation(count,front=true){
  const key=count*2+Number(front);
  if(elevations.has(key))return elevations.get(key);
  const c=document.createElement('canvas');
  c.width=512;c.height=160*count;
  const g=c.getContext('2d');
  let seed=key+117;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const rect=(color,...args)=>{g.fillStyle=color;g.fillRect(...args);};
  const grad=(x,y,u,v,...colors)=>{
    const a=g.createLinearGradient(x,y,u,v);
    colors.forEach((color,i)=>a.addColorStop(i/(colors.length-1),color));
    return a;
  };
  const short=count<=3, high=count>=7;
  const wall=short?'#a26449':high?'#9faab1':'#d1c4b1';
  rect(wall,0,0,c.width,c.height);
  for(let y=0;y<c.height;y+=short?8:40){
    for(let x=short?(y%16?-11:0):0;x<512;x+=short?22:64){
      rect('#0b141c45',x,y,short?22:64,short?8:40);
      rect(wall,x+1,y+1,short?21:63,short?7:39);
      rect(rand()<.5?'#f2dbb91a':'#101f2814',x+1,y+1,short?21:63,short?7:39);
    }
  }
  const n=short?4:high?8:6;
  for(let f=0;f<count;f++){
    const y=160*f,t=f/count;
    const lobby=f===count-1;
    const pitch=488/n,pad=short?13:high?1:6;
    for(let i=0;i<n;i++){
      const door=front&&lobby&&(i===n/2||i===n/2-1);
      const x=12+pitch*i+pad,w=pitch-2*pad,b=y+(door?158:high?132:130),a=y+(high?6:19);
      rect('#263338',x-3,a-5,w+6,b-a+9);
      rect('#101d27',x,a,w,b-a);
      const light=door||rand()<.17;
      const pane=grad(x,a,x+w*.23,b,...(light?['#c29768','#f1dcb3','#8c7461','#544644']:
        t<.48?['#39536a','#7096b0','#bbd4dd','#57758b']:['#23394d','#678499','#486279','#1b2c38']));
      rect(pane,x+3,a+3,w-6,b-a-6);
      const shade=rand()*.73;
      if(shade>.27&&!door){
        rect(light?'#6f544970':'#c7c8c078',x+4,a+4,w-8,shade*82);
        for(let j=5;j<shade*82;j+=4)rect('#111c2c44',x+4,a+j,w-8,1.7);
      }
      for(let j=0;j<7;j++){
        const h=(rand()*.24+.04)*(b-a);
        rect('#0a172745',x+3+j*(w-6)/7,b-h-3,(w-6)/7,h);
      }
      rect('#19252d',x+w*.5-1.5,a,3,b-a);
      rect('#fff6dfaa',x+w*.5+1.5,a,1,b-a);
      rect('#19252d',x,a+23,w,3);
      rect(grad(0,a,0,a+24,'#030e1cc7','#00000000'),x,a,w,24);
      rect('#f2eddb99',x-3,b,w+6,3);
      if(door)rect('#ffe9c3',x+w*.5+6,b-71,3,26);
    }
    if(!lobby&&high)rect(grad(0,y+133,0,y+160,'#233b4b','#496577','#172b3b'),10,y+134,492,26);
    rect(grad(0,y,0,y+18,'#0a12238c','#14263800'),0,y,512,18);
  }
  rect(grad(0,0,512,c.height*.16,'#041d3033','#eefbff13','#fdf1dd33','#0a283b1c'),0,0,512,c.height);
  elevations.set(key,c);
  return c;
}

export function building(vp,parent,x,y,z,h,w,d,accent,count){
  const T=vp.THREE,track=o=>vp.track(o);
  const g=new T.Group();
  parent.add(g);g.position.set(x,y,z);
  const mat=color=>track(new T.MeshStandardMaterial({color,roughness:.52,metalness:.14}));
  const cement=mat(0xa9a9a0),dark=mat(0x263442),trim=mat(0xd7d9d6),band=mat(accent);
  const boxes=new Map();
  function part(p,geo,m,x,y,z){
    const a=new T.Mesh(geo,m);
    a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;p.add(a);return a;
  }
  function box(p,m,x,y,z,a,b,c){
    const key=[a,b,c].join();
    if(!boxes.has(key))boxes.set(key,track(new T.BoxGeometry(a,b,c)));
    return part(p,boxes.get(key),m,x,y,z);
  }
  const skins=[false,true].map(front=>{
    const map=track(new T.CanvasTexture(elevation(count,front)));
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return track(new T.MeshStandardMaterial({map,roughness:count>=7?.26:.48,metalness:.14}));
  });
  const floors=[],step=h/count;
  for(let i=0;i<count;i++){
    const storey=new T.Group();
    storey.matrixAutoUpdate=false;g.add(storey);floors.push(storey);
    const geo=track(new T.BoxGeometry(w,step,d));
    const uv=geo.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setY(j,(uv.getY(j)+i)/count);
    part(storey,geo,[skins[0],skins[0],cement,cement,skins[1],skins[0]],0,step/2,0);
    box(storey,i===0?dark:count>6?cement:trim,0,.025*step,0,w*1.035,step*.05,d*1.035);
    if(count>3){
      for(const side of [-1,1])for(const j of [-1,0,1]){
        box(storey,trim,j*w*.474,step/2,side*d*.501,w*.019,step,d*.035);
        box(storey,trim,side*w*.501,step/2,j*d*.474,w*.035,step,d*.019);
      }
    }
    if(!i){
      box(storey,dark,0,step*.87,d*.565,w*.62,step*.05,d*.18);
      box(storey,band,0,step*.89,d*.652,w*.62,step*.035,d*.01);
    }
  }
  const roof=new T.Group();g.add(roof);
  box(roof,dark,0,.011*w,0,1.043*w,.022*w,1.043*d);
  box(roof,band,0,.027*w,0,1.018*w,.012*w,1.018*d);
  box(roof,cement,0,.034*w,0,w,.006*w,d);
  for(const s of [-1,1]){
    box(roof,trim,s*.49*w,.056*w,0,.02*w,.044*w,d);
    box(roof,trim,0,.056*w,s*.49*d,w,.044*w,.02*d);
  }
  box(roof,trim,-.19*w,.114*w,-.16*d,.37*w,.157*w,.31*d);
  box(roof,dark,-.19*w,.194*w,-.16*d,.39*w,.018*w,.33*d);
  box(roof,dark,-.19*w,.104*w,.001*d,.091*w,.134*w,.02*d);
  box(roof,cement,.199*w,.078*w,0,.253*w,.086*w,.54*d);
  const fan=track(new T.CylinderGeometry(.096*w,.096*w,.012*w,24));
  for(const s of [-1,1]){
    part(roof,fan,dark,.2*w,.125*w,s*.132*d);
    for(let i=-2;i<=2;i++)box(roof,trim,(.2+i*.029)*w,.133*w,s*.132*d,.008*w,.005*w,.162*d);
  }
  part(roof,track(new T.CylinderGeometry(w*.006,w*.013,w*.166,10)),dark,0,.122*w,.31*d);
  part(roof,track(new T.SphereGeometry(w*.022,12,8)),band,0,.21*w,.31*d);
  g.userData.sway=offset=>{
    let start=0;
    floors.forEach((s,i)=>{
      const end=offset*Math.sin(Math.PI*.5*(i+1)/count);
      s.matrix.set(1,(end-start)/step,0,start, 0,1,0,i*step, 0,0,1,0, 0,0,0,1);
      s.matrixWorldNeedsUpdate=true;
      start=end;
    });
    roof.position.set(offset,h,0);
  };
  g.userData.sway(0);
  return g;
}
