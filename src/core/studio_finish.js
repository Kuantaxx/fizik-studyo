// Rounded stock machined to the dimensions of the original blank. Face centres
// and the six datum planes stay fixed, including on objects used as drag targets.
export function milledBox(T,w,h,d,r) {
  const geometry=new T.BoxGeometry(w,h,d,5,5,5);
  const {position,normal,uv}=geometry.attributes;
  const half=[w/2,h/2,d/2];
  const p=new T.Vector3(), n=new T.Vector3();
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i);
    const face=Math.floor(i/36);
    for(let j=0;j<3;j++){
      const value=p.getComponent(j), side=Math.sign(value);
      const step=Math.round(Math.abs(value)/half[j]*5);
      n.setComponent(j,side*(step===5?1:step===3?.48:0));
      p.setComponent(j,side*(half[j]-r));
    }
    n.normalize();
    p.addScaledVector(n,r);
    position.setXYZ(i,p.x,p.y,p.z);
    normal.setXYZ(i,n.x,n.y,n.z);
    const u=face<2?p.z/d:p.x/w, v=face===2||face===3?p.z/d:p.y/h;
    uv.setXY(i,.5+([0,5].includes(face)?-u:u),.5+(face===2?-v:v));
  }
  return geometry;
}

// Only ordinary, unmodified solid stock is eligible. Leave optical surfaces,
// animated buffers, labels, unit templates and instanced meshes untouched.
export function finishStock(vp){
  const T=vp.THREE, stock=new Map();
  vp.simRoot.traverse(obj=>{
    const g=obj.geometry, m=obj.material;
    if(!obj.isMesh || obj.isInstancedMesh || g?.type!=='BoxGeometry' ||
        g.attributes.position.count!==24 || !m?.isMeshStandardMaterial ||
        m.transparent || m.map || obj.userData.isBench || obj.userData.isDragHandle3D) return;
    const {width:w,height:h,depth:d}=g.parameters;
    const small=Math.min(w,h,d),large=Math.max(w,h,d);
    if(small<.065 || large<.21 || large/small>30 || (w===1 && h===1 && d===1))return;
    const a=g.attributes.position;
    for(let i=0;i<24;i++){
      if(Math.abs(Math.abs(a.getX(i))-w/2)>1e-6 || Math.abs(Math.abs(a.getY(i))-h/2)>1e-6 ||
         Math.abs(Math.abs(a.getZ(i))-d/2)>1e-6)return;
    }
    const key=[w,h,d].join(',');
    if(!stock.has(key)) stock.set(key,vp.track(milledBox(T,w,h,d,Math.min(.045,small*.135))));
    obj.geometry=stock.get(key);
  });
}

// A matte, stippled instrument surface recessed into a walnut edge band.
export function benchInsert(vp,group,w,d,y){
  if(w<1 || d<.8)return;
  const T=vp.THREE;
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=Math.max(192,Math.round(1024*d/w));
  const ctx=canvas.getContext('2d');
  const a=canvas.width,b=canvas.height;
  const wash=ctx.createLinearGradient(0,0,a,b);
  wash.addColorStop(0,'#35495b');
  wash.addColorStop(.6,'#253645');
  wash.addColorStop(1,'#182b3d');
  ctx.fillStyle=wash;
  ctx.fillRect(0,0,a,b);
  ctx.fillStyle='#d7e9ff30';
  for(let i=32;i<a;i+=32)for(let j=32;j<b;j+=32){
    ctx.fillRect(i-1,j-1,2,2);
  }
  ctx.strokeStyle=vp.exhibitStyle?.lightMetal||'#b6cfda';
  ctx.globalAlpha=.7;
  ctx.lineWidth=2;
  ctx.strokeRect(8,8,a-16,b-16);
  ctx.fillStyle='#0d1725';
  for(const x of [18,a-18])for(const z of [18,b-18]){
    ctx.beginPath(); ctx.arc(x,z,4,0,Math.PI*2);ctx.fill();ctx.stroke();
  }
  const map=vp.track(new T.CanvasTexture(canvas));
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=Math.min(8,vp.renderer.capabilities.getMaxAnisotropy());
  const mat=vp.track(new T.MeshStandardMaterial({map,metalness:.18,roughness:.7,envMapIntensity:.42}));
  const panel=new T.Mesh(vp.track(new T.PlaneGeometry(w-.39,d-.41)),mat);
  panel.position.y=y+.0003;
  panel.rotation.x=-Math.PI/2;
  panel.receiveShadow=true;
  group.add(panel);
}
