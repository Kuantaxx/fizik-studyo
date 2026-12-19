import { waveProfile } from './math.js';
import { customMat, pbrMat } from './rigs3d_helpers.js';

// Create only the selected apparatus. Switching back reuses its tracked geometry.
export function plantModels(vp, root) {
  const T = vp.THREE;
  const models = new Map();
  const metal = pbrMat(vp,'steel'), brass = pbrMat(vp,'brass'), iron = pbrMat(vp,'darkSteel');
  const enamel = color => customMat(vp,{color,metalness:0.28,roughness:0.32});
  const white = enamel(0xe3ebea), blue = enamel(0x1579ba), red = enamel(0xe54d31);
  const pipe = (parent,mat,points,r=.04) => {
    const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return mesh(parent,new T.TubeGeometry(path,32,r,10,false),mat,0,0,0);
  };
  function mesh(parent,geometry,material,x,y,z) {
    const m = new T.Mesh(vp.track(geometry),material);
    m.position.set(x,y,z);
    m.castShadow = !material.transparent;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const box = (p,m,x,y,z,w,h,d) => mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
  const drum = (p,m,x,y,z,r,h,top=r) => mesh(p,new T.CylinderGeometry(top,r,h,32),m,x,y,z);
  const ball = (p,m,x,y,z,r) => mesh(p,new T.SphereGeometry(r,24,16),m,x,y,z);
  const group = (p,x,y,z) => {
    const g = new T.Group();
    g.position.set(x,y,z);
    p.add(g);
    return g;
  };
  function build(id) {
    const g = group(root,-1.66,0,0);
    g.name = id;
    box(g,iron,0,.085,0,1.94,.17,1.24);
    box(g,brass,0,.095,.624,1.87,.035,.018);
    const water = customMat(vp,{color:0x0b92b6,opacity:.72,transparent:true,roughness:.16,depthWrite:false});
    const green = enamel(0x289c71);
    const motion = [];
    const turbine = (parent,x,y,z,r) => {
      const wheel = group(parent,x,y,z);
      drum(parent,iron,x,y,z-.05,r*1.1,.15).rotation.x=Math.PI/2;
      mesh(parent,new T.TorusGeometry(r,.026,10,40),brass,x,y,z+.06);
      for (let i=0; i<8; i++) {
        const a=i*Math.PI/4;
        box(wheel,metal,.54*r*Math.cos(a),.54*r*Math.sin(a),.058,r*.76,r*.16,.057).rotation.z=a+.18;
      }
      drum(wheel,brass,0,0,.09,.23*r,.13).rotation.x=Math.PI/2;
      return wheel;
    };
    if (id==='wave') {
      const surface = new T.PlaneGeometry(1.88,1.15,48,1).rotateX(-Math.PI/2);
      const pos = surface.attributes.position;
      mesh(g,surface,water,0,.78,0);
      box(g,blue,0,.37,0,1.88,.39,1.15);
      for (const x of [-.91,.91]) drum(g,metal,x,.7,.48,.035,1.05);
      const float = group(g,-.0376,.78,0);
      drum(float,red,0,0,0,.32,.2,.28);
      drum(float,white,0,.14,0,.28,.1);
      drum(float,iron,0,.37,0,.052,.42);
      const wheel = turbine(float,0,.48,.05,.17);
      motion.push(s=>{
        const height = u=>-.009*waveProfile(u,s.animT,s.resource);
        for(let i=0;i<pos.count;i++) pos.setY(i,height((i%49)/48));
        pos.needsUpdate=true;
        surface.computeVertexNormals();
        float.position.y=.78+height(.48);
        float.rotation.z=Math.atan2(height(.50)-height(.46),1.88*.04);
        wheel.rotation.z=-s.angle*2.2;
      });
    } else if (id==='tidal') {
      box(g,white,0,.91,0,.44,1.48,1.1);
      const pools=[-1,1].map(sign=>box(g,water,sign*.58,.65,0,.71,1,1.06));
      const wheel=turbine(g,0,.63,.55,.34);
      motion.push(s=>{
        pools.forEach((pool,i)=>{
          pool.scale.y=1.02+(i?-1:1)*.21*Math.sin(s.animT*.7);
          pool.position.y=.17+pool.scale.y/2;
        });
        wheel.rotation.z=-s.tidalAngle;
      });
    } else if (id==='hydrogen') {
      for (const side of [-1,1]) {
        const m = side<0 ? blue : green;
        drum(g,m,side*.72,.72,-.1,.19,1.1);
        ball(g,m,side*.72,1.26,-.1,.19);
        drum(g,brass,side*.72,1.48,-.1,.067,.12);
        pipe(g,m,[[side*.72,1.53,-.1],[side*.5,1.56,-.1],[side*.32,1.27,0]]);
      }
      for (let i=0;i<13;i++) box(g,i%2?metal:iron,(i-6)*.065,.73,.16,.049,1.10,.68);
      for (const side of [-1,1]) box(g,brass,side*.43,.73,.16,.045,1.14,.71);
      const loop = pipe(g,iron,[[-.36,1.22,.36],[-.36,1.74,.36],[.36,1.74,.36],[.36,1.22,.36]],.025);
      const path=loop.geometry.parameters.path;
      for(let i=0;i<5;i++) {
        const charge=ball(g,brass,0,0,0,.05);
        motion.push(s=>charge.position.copy(path.getPointAt((s.angle*.16+i/5)%1)));
      }
    } else {
      const wheel = turbine(g,.5,.57,.38,.3);
      box(g,iron,.5,.33,.15,.58,.32,.54);
      motion.push(s=>{wheel.rotation.z=-s.angle*({geothermal:2,biomass:1.6,natural_gas:2.4}[id]||1.8);});
      if (id==='geothermal') {
        for(let i=0;i<5;i++) box(g,enamel([0xa04928,0xa86636,0xc08e56,0xae8356,0x608455][i]),-.42,.25+.145*i,0,.98,.14,1);
        for(const [x,m] of [[-.71,red],[-.2,blue]]) {
          pipe(g,m,[[x,.28,.51],[x,1.39,.51],[.44,1.4,.3],[.44,.78,.16]],.047);
        }
        drum(g,metal,.44,1.25,.22,.26,.55);
        drum(g,brass,.44,1.52,.22,.27,.05);
      } else if (id==='nuclear') {
        const profile=[[.42,0],[.37,.23],[.24,.73],[.23,1.04],[.26,1.32]].map(([r,y])=>new T.Vector2(r,y));
        mesh(g,new T.LatheGeometry(profile,40),white,.41,.17,-.22);
        drum(g,iron,.41,1.49,-.22,.26,.02);
        drum(g,white,-.47,.70,0,.41,1.06);
        ball(g,white,-.47,1.22,0,.41);
        drum(g,blue,-.47,.97,0,.415,.08);
        pipe(g,metal,[[-.47,.6,.32],[-.26,.62,.48],[.2,.57,.38]]);
      } else {
        const fuel = id==='biomass' ? green : id==='oil' ? iron : blue;
        drum(g,fuel,-.45,.69,0,.4,1.04);
        if(id==='biomass') ball(g,green,-.45,1.20,0,.40);
        else drum(g,metal,-.45,1.30,0,.4,.18,.15);
        for (const y of [.31,.76,1.18]) drum(g,metal,-.45,y,0,.408,.046);
        pipe(g,brass,[[-.45,1.26,0],[-.45,1.74,0],[.47,1.74,0],[.47,.67,0]],.055);
        if(id==='natural_gas') {
          for(let i=0;i<6;i++) drum(g,i%2?metal:blue,.46,.92+.10*i,0,.24,.083);
        } else if(id==='oil') {
          for (const x of [.25,.67]) {
            drum(g,iron,x,1.04,-.27,.12,1.74);
            drum(g,red,x,1.76,-.27,.123,.12);
          }
        } else {
          for(let i=0;i<6;i++) drum(g,green,.26+i*.093,1.04,-.03,.04,.49);
        }
      }
    }
    return {group:g, update:s=>motion.forEach(fn=>fn(s))};
  }
  let current;
  return {
    get active() { return current?.group; },
    update(s) {
      const id = s.plant;
      if (current) current.group.visible=false;
      if (!['geothermal','biomass','wave','tidal','hydrogen','oil','natural_gas','nuclear'].includes(id)) {
        current=null;
        return;
      }
      if (!models.has(id)) models.set(id,build(id));
      current=models.get(id);
      current.group.visible=true;
      current.update(s);
    }
  };
}
