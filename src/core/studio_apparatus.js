import { addBench, pbrMat, orientCylinderSegment } from './rigs3d_helpers.js';

// One resource pool per experiment. Never share tracked Three objects between viewports.
export function apparatus(vp, sim, state, build, camera) {
  const T = vp.THREE, cache = new Map();
  const shared = (id, make) => {
    if (!cache.has(id)) cache.set(id, vp.track(make()));
    return cache.get(id);
  };
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x,y,z);
    return g;
  }
  const root = group(vp.simRoot);
  root.name = sim.code;
  const metal = pbrMat(vp, 'steel'), brass = pbrMat(vp, 'brass'), dark = pbrMat(vp, 'darkSteel');
  const mat = (color, alpha = 1, glow = 0) => vp.track(new T.MeshStandardMaterial({
    color, roughness: alpha < 1 ? 0.16 : 0.35, metalness: 0.18,
    transparent: alpha < 1, opacity: alpha, depthWrite: alpha === 1,
    side: alpha < 1 ? T.DoubleSide : T.FrontSide,
    emissive: color, emissiveIntensity: glow
  }));
  const cyan = mat(0x0fbede,1,0.42), amber = mat(0xffa326,1,0.42);
  const glass = mat(0x8ce6ff,0.22), ink = mat(0x112942), ivory = mat(0xd4e5ee);
  function mesh(g, geometry, m, x, y, z) {
    const material = m.isMaterial ? m : shared('m'+m, () => new T.MeshStandardMaterial({color:m,roughness:0.38,metalness:0.25}));
    const obj = new T.Mesh(geometry,material);
    obj.position.set(x,y,z);
    obj.castShadow = obj.receiveShadow = !material.transparent;
    g.add(obj);
    return obj;
  }
  const box = (g,m,x,y,z,w,h,d) => mesh(g, shared('b'+[w,h,d],()=>new T.BoxGeometry(w,h,d)),m,x,y,z);
  const ball = (g,m,x,y,z,r) => mesh(g, shared('s'+r,()=>new T.SphereGeometry(r,32,20)),m,x,y,z);
  function cyl(g,m,x,y,z,r,h,axis='y',top=r) {
    const obj = mesh(g,shared('c'+[r,h,top],()=>new T.CylinderGeometry(top,r,h,40)),m,x,y,z);
    if(axis==='x') obj.rotation.z=-Math.PI/2;
    if(axis==='z') obj.rotation.x=Math.PI/2;
    return obj;
  }
  function ring(g,m,x,y,z,r,t,axis='z') {
    const obj = mesh(g,shared('r'+[r,t],()=>new T.TorusGeometry(r,t,10,72)),m,x,y,z);
    if(axis==='x') obj.rotation.y=Math.PI/2;
    if(axis==='y') obj.rotation.x=Math.PI/2;
    return obj;
  }
  function segment(g,m,r=0.018,a,b) {
    const rod=cyl(g,m,0,0,0,r,1);
    rod.setEnds=(u,v)=>{
      rod.visible=u.some((n,i)=>Math.abs(n-v[i])>1e-7);
      if(rod.visible) orientCylinderSegment(T,rod,...u,...v);
    };
    if(a) rod.setEnds(a,b);
    return rod;
  }
  function pedestal(g,x,z,h,r=0.22) {
    cyl(g,dark,x,0.05,z,r,0.1);
    cyl(g,brass,x,0.115,z,r*0.7,0.035);
    cyl(g,metal,x,h/2,z,0.042,h);
    cyl(g,brass,x,h-0.06,z,0.071,0.12);
  }
  function rail(g,x,y,z,w,n) {
    box(g,dark,x,y,z,w+0.16,0.18,0.32);
    box(g,ivory,x,y,z+0.165,w+0.1,0.16,0.016);
    for(let i=0;i<=n;i++) {
      const h=i%5===0?0.125:0.061;
      box(g,ink,x+w*(i/n-0.5),y+0.074-h/2,z+0.18,0.011,h,0.01);
    }
    for(const end of [-1,1]) box(g,brass,x+end*(w/2+0.09),y,z,0.07,0.2,0.36);
  }
  // Camera-facing instrument labels. Rasterise only on an actual reading change.
  function label(g,x,y,z,w,h,lines=2,mounted=false) {
    const canvas=document.createElement('canvas');
    canvas.width=960;
    canvas.height=Math.round(960*h/w);
    const c=canvas.getContext('2d'), tex=vp.track(new T.CanvasTexture(canvas));
    tex.colorSpace=T.SRGBColorSpace;
    const opts={map:tex,toneMapped:false,depthWrite:false,transparent:true};
    const sprite=mounted
      ? new T.Mesh(shared('panel',()=>new T.PlaneGeometry(1,1)),vp.track(new T.MeshBasicMaterial(opts)))
      : new T.Sprite(vp.track(new T.SpriteMaterial(opts)));
    g.add(sprite);
    sprite.position.set(x,y,z);
    sprite.scale.set(w,h,1);
    sprite.write=(...rows)=>{
      const key=rows.join('\n');
      if(key===sprite.name) return;
      sprite.name=key;
      const H=canvas.height;
      c.clearRect(0,0,960,H);
      c.beginPath(); c.roundRect(3,3,954,H-6,Math.min(25,H*0.14));
      c.fillStyle='#081d31'; c.fill();
      c.lineWidth=4; c.strokeStyle='#49869f'; c.stroke();
      c.textAlign='center'; c.textBaseline='middle';
      const step=H/(Math.max(lines-1,rows.length,1)+0.36);
      rows.forEach((line,i)=>{
        c.fillStyle=i===0?'#63e6fe':i===1?'#fff':'#ffe4ab';
        c.font='600 '+Math.round(step*0.73)+'px system-ui';
        c.fillText(line,480,H/2+(i-(rows.length-1)/2)*step,890);
      });
      tex.needsUpdate=true;
    };
    return sprite;
  }
  function board(g,width=5.42,height=2.76,z=-0.96) {
    box(g,ink,0,height/2,z,width,height,0.074).userData.backingPanel=true;
    const grid=mat(0x395871);
    for(let i=-6;i<=6;i++)box(g,grid,i*width/14,height/2,z+0.04,0.006,height-0.22,0.005);
    for(let i=1;i<7;i++)box(g,grid,0,i*height/7,z+0.04,width-0.23,0.006,0.005);
    for(const side of [-1,1]){
      box(g,dark,side*width/2,height/2,z,0.085,height,0.15);
      box(g,metal,0,height/2+side*(height/2-0.03),z,width,0.06,0.14);
      for(const h of [0.14,height-0.14])cyl(g,brass,side*(width/2-0.12),h,z+0.048,0.039,0.045,'z');
    }
  }
  function button(obj,title,action) {
    vp.registerDragHandle3D?.(obj,{label:title, clickOnly:true, onRelease:()=>action(ctx.state)});
  }
  const ctx={root,state,skipStudioPerimeter:true};
  addBench(vp,6.6,3.5,0);
  const screen=label(root,0,3.18,-0.45,4.05,0.63);
  screen.userData.instrumentDisplay=true;
  screen.material.depthTest=false;
  screen.renderOrder=20;
  const kit={vp,T,root,sim,board,group,box,ball,cyl,ring,mesh,mat,segment,rail,pedestal,label,button,
    dark,metal,brass,ink,cyan,amber,ivory,glass};
  if(['FİZ.11.3.5-destek','FİZ.12.4.7-rutherford','FİZ.11.1.2-destek'].includes(sim.code)) board(root,sim.grade===11?4.9:5.86);
  ctx.model=build(kit);
  vp.setCamera(camera || [1.4,3.12,7.05],[0,1.45,0]);
  ctx.update=st=>{
    ctx.state=st;
    const measurement=sim.measure(st);
    const lines=ctx.model.update(st,measurement);
    const read=measurement.metrics.slice(0,2).map(m=>[m.value,m.unit].filter(Boolean).join(' ')).join('   ·   ');
    screen.write(lines?.[0] || sim.title,lines?.[1] || read);
    ctx.readout=screen.name;
  };
  ctx.update(state);
  return ctx;
}
