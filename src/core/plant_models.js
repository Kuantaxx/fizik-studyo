import {runner} from './generators.js';
import {objectTools} from './studio_objects.js';
import {fabrication,repeat} from './studio_fabrication.js';
import { waveProfile } from './math.js';
import { customMat, pbrMat } from './rigs3d_helpers.js';

// Create only the selected apparatus. Switching back reuses its tracked geometry.
export function plantModels(vp, root) {
  const T = vp.THREE;
  const models = new Map();
  const shop=objectTools(fabrication(vp));
  const {spun,hoop,grain}=shop;
  const concrete=shop.finish(0xbfb8a9);
  grain(concrete,.29);
  function ladder(g,x,z,b,h){
    for(const d of [-1,1])drum(g,metal,x+d*.061,b+h/2,z,.009,h);
    const steps=Math.ceil(h/.096);
    repeat(steps,i=>drum(g,metal,x,b+i*h/steps,z,.006,.126).rotation.z=Math.PI/2);
  }
  function gallery(g,x,y,z,r){
    hoop(g,metal,x,y,z,r,.027,'y');
    for(const h of [.068,.136])hoop(g,metal,x,y+h,z,r,.007,'y');
    repeat(12,(_,a)=>drum(g,metal,x+r*Math.sin(a),y+.068,z+r*Math.cos(a),.008,.136));
  }
  function valve(g,x,y,z){
    drum(g,metal,x,y,z,.029,.122);
    hoop(g,red,x,y+.066,z,.078,.012,'y');
    for(let i=0;i<3;i++)box(g,red,x,y+.066,z,.142,.009,.011).rotation.y=i*Math.PI/3;
  }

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
      runner(shop,wheel,r);
      wheel.position.z+=.044;
      return wheel;
    };
    if (id==='wave') {
      const surface = new T.PlaneGeometry(1.88,1.15,48,1).rotateX(-Math.PI/2);
      const pos = surface.attributes.position;
      mesh(g,surface,water,0,.78,0);
      box(g,blue,0,.37,0,1.88,.39,1.15);
      for (const x of [-.91,.91]) drum(g,metal,x,.7,.48,.035,1.05);
      const float = group(g,-.0376,.78,0);
      spun(float,red,0,0,0,[[0,-.175],[.192,-.175],[.329,-.071],[.339,.047],[.308,.112],[.239,.152],[0,.152]]);
      drum(float,white,0,.147,0,.249,.045);
      drum(float,iron,0,.33,0,.052,.346);
      gallery(float,0,.157,0,.24);
      for(const d of [-1,1]){
        pipe(float,iron,[[d*.26,0,0],[d*.34,-.19,0],[d*.45,-.454,.035]],.01);
        drum(g,white,d*.91,1.18,.48,.045,.122);
      }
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
      box(g,concrete,0,.91,0,.44,1.48,1.1);
      ladder(g,0,-.578,.17,1.572);
      for(const d of [-1,1]){
        box(g,metal,.192*d,1.759,0,.017,.019,1.087);
        repeat(6,i=>box(g,metal,.192*d,1.702,-.52+i*.209,.016,.132,.016));
        repeat(6,i=>box(g,iron,.226*d,.844,-.475+i*.188,.027,1.333,.033));
      }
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
      for(const d of [-1,1]){
        for(const y of [.29,.99])drum(g,metal,d*.72,y,-.1,.201,.067);
        pipe(g,metal,[[d*.72,.19,-.1],[d*.72,.16,.51],[d*.38,.16,.61],[d*.38,.52,.5]],.032);
        for(let i=0;i<5;i++)box(g,metal,d*.443,.338+i*.19,.54,.074,.061,.061);
      }
      for (const side of [-1,1]) {
        const m = side<0 ? blue : green;
        spun(g,m,side*.72,0,-.1,[[0,.17],[.148,.17],[.186,.229],[.19,.335],[.19,1.26],[.187,1.31],[.173,1.352],[.139,1.396],[.088,1.425],[.051,1.441]]);
        valve(g,side*.72,1.534,-.1);
        drum(g,white,side*.72,.83,-.1,.192,.133);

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
      repeat(8,i=>box(g,metal,.222+i*.079,.33,.428,.025,.282,.033));
      for(const d of [-1,1])drum(g,metal,.5+d*.282,.364,.385,.025,.374);
      motion.push(s=>{wheel.rotation.z=-s.angle*({geothermal:2,biomass:1.6,natural_gas:2.4}[id]||1.8);});
      if (id==='geothermal') {
        for(let i=0;i<5;i++) box(g,enamel([0xa04928,0xa86636,0xc08e56,0xae8356,0x608455][i]),-.42,.25+.145*i,0,.98,.14,1);
        for(const [x,m] of [[-.71,red],[-.2,blue]]) {
          pipe(g,m,[[x,.28,.51],[x,1.39,.51],[.44,1.4,.3],[.44,.78,.16]],.047);
        }
        drum(g,metal,.44,1.25,.22,.26,.55);
        drum(g,brass,.44,1.52,.22,.27,.05);
        gallery(g,.44,1.035,.22,.311);
        ladder(g,.739,.215,.194,.957);
        for(const x of [-.71,-.2]){
          valve(g,x,1.094,.51);
          for(const h of [.94,1.21])drum(g,metal,x,h,.51,.079,.034);
        }
      } else if (id==='nuclear') {
        const curve=Array.from({length:37},(_,i)=>{
          const u=i/36;
          return [.214*Math.sqrt(1+4.37*(u-.739)**2),.328+1.244*u];
        });
        const inside=curve.map(([r,h])=>[r-.012,h]).reverse();
        spun(g,concrete,.41,0,-.22,curve.concat(inside,[curve[0]]),'y',72);
        hoop(g,concrete,.41,1.572,-.22,curve.at(-1)[0],.018,'y');
        hoop(g,concrete,.41,.332,-.22,curve[0][0],.018,'y');
        drum(g,iron,.41,.202,-.22,.434,.062);
        repeat(18,(_,a)=>{
          for(const d of [-1,1])pipe(g,concrete,[[.41+.411*Math.cos(a),.223,-.22+.411*Math.sin(a)],[.41+.39*Math.cos(a+.133*d),.33,-.22+.39*Math.sin(a+.133*d)]],.012);
        });
        gallery(g,-.47,1.073,0,.45);
        ladder(g,-.679,.379,.177,1.025);
        drum(g,white,-.47,.70,0,.41,1.06);
        ball(g,white,-.47,1.22,0,.41);
        drum(g,blue,-.47,.97,0,.415,.08);
        pipe(g,metal,[[-.47,.6,.32],[-.26,.62,.48],[.2,.57,.38]]);
      } else {
        const fuel = id==='biomass' ? green : id==='oil' ? iron : blue;
        drum(g,fuel,-.45,.69,0,.4,1.04);
        gallery(g,-.45,1.188,0,.451);
        ladder(g,-.58,.421,.17,1.154);
        valve(g,-.251,.61,.415);
        pipe(g,metal,[[-.389,.47,.342],[-.252,.48,.415],[-.25,.626,.416],[-.196,.682,.302]],.027);
        repeat(12,(_,a)=>box(g,metal,-.45+.403*Math.sin(a),.742,.403*Math.cos(a),.01,.936,.01));
        if(id==='biomass') ball(g,green,-.45,1.20,0,.40);
        else drum(g,metal,-.45,1.30,0,.4,.18,.15);
        for (const y of [.31,.76,1.18]) drum(g,metal,-.45,y,0,.408,.046);
        pipe(g,brass,[[-.45,1.26,0],[-.45,1.74,0],[.47,1.74,0],[.47,.67,0]],.055);
        if(id==='natural_gas') {
          spun(g,blue,.46,0,0,[[.128,.534],[.218,.783],[.241,.847],[.24,1.356],[.217,1.42],[.118,1.46],[0,1.461]]);
          repeat(6,i=>hoop(g,metal,.46,.876+i*.09,0,.241,.012,'y'));
          valve(g,.46,1.505,0);
        } else if(id==='oil') {
          for (const x of [.25,.67]) {
            drum(g,iron,x,1.04,-.27,.12,1.74);
            drum(g,red,x,1.76,-.27,.123,.12);
            gallery(g,x,1.431,-.27,.157);
            drum(g,iron,x,1.914,-.27,.094,.013);
            ladder(g,x,-.139,.892,.683);
          }
        } else {
          for(let i=0;i<6;i++) drum(g,green,.26+i*.093,1.04,-.03,.04,.49);
          for(const h of [.819,1.277])drum(g,metal,.495,h,-.03,.063,.627).rotation.z=Math.PI/2;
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
