import { stations } from './stations.js';
import { createTraffic } from './street_sim.js';
const PI=Math.PI;
const paint=[0xe45739,0x1a968b,0x39599e,0xdb9229,0xe9e9db,0x206187,0xb24d58,0x254842];
const rubber=0x1a202b,metal=0xb9c6cd,glass=0x23465e;
function roundedBox(T){
  const g=new T.BoxGeometry(1,1,1,4,4,4);
  const p=g.attributes.position,n=g.attributes.normal;
  const v=new T.Vector3(),u=v.clone();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    u.copy(v).clampScalar(-.37,.37);v.sub(u).normalize();
    n.setXYZ(i,v.x,v.y,v.z);
    u.addScaledVector(v,.13);
    p.setXYZ(i,u.x,u.y,u.z);
  }
  return g;
}
export function createStreet(T,scene){
  const traffic=createTraffic();
  const batches=[];
  function batch(g,count,material=new T.MeshStandardMaterial({roughness:.68})){
    const mesh=new T.InstancedMesh(g,material,count);
    mesh.name='Kordon · '+g.type;
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
    const b={mesh,n:0};batches.push(b);return b;
  }
  const box=batch(roundedBox(T),720,new T.MeshStandardMaterial({metalness:.22,roughness:.4}));
  const round=batch(new T.SphereGeometry(.5,10,7),1850);
  const tube=batch(new T.CylinderGeometry(.42,.5,1,10),980);
  const tire=batch(new T.TorusGeometry(.42,.08,8,20),44);
  const lamp=batch(new T.SphereGeometry(.5,10,6),64,new T.MeshBasicMaterial());
  const o=new T.Object3D(), pivot=new T.Object3D(),tint=new T.Color();
  const delta=new T.Vector3(),up=new T.Vector3(0,1,0);
  function place(x,y,z,yaw){
    pivot.position.set(x,y,z);pivot.rotation.y=yaw;pivot.updateMatrix();
  }
  function emit(b,color){
    o.updateMatrix();o.matrix.premultiply(pivot.matrix);
    b.mesh.setMatrixAt(b.n,o.matrix);
    b.mesh.setColorAt(b.n++,tint.setHex(color));
  }
  function part(x,y,z,w,h,d,color,rx=0,ry=0,rz=0,b=box){
    o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz,'YXZ');emit(b,color);
  }
  function oval(x,y,z,w,h,d,color,tilt=0){
    part(x,y,z,w,h,d,color,tilt,0,0,round);
  }
  function limb(x,y,z,X,Y,Z,width,color){
    delta.set(X-x,Y-y,Z-z);
    o.position.set((x+X)/2,(y+Y)/2,(z+Z)/2);
    o.scale.set(width,delta.length()+width*.26,width);
    o.quaternion.setFromUnitVectors(up,delta.normalize());
    emit(tube,color);
  }
  const sides=[-1,1];
  function person(id,color,phase,amount,near,vehicle=0,wave=0,carry=false){
    const skin=[0xe7ab7c,0x975940,0xd59263,0x734c38][id%4];
    const hair=[0x3c251a,0x211720,0x774530][id%3];
    const trousers=id%2?0x224568:0x303d4d;
    const bike=vehicle===1,ride=vehicle>0;
    const hip=bike?1.05:ride?1.15:.99+.042*amount*Math.abs(Math.sin(phase));
    const z=bike?.15:0;
    const headZ=ride?-.16:-.038;
    oval(0,hip+.34,headZ*.4,.54,.76,.34,color,ride?-.24:-.05);
    oval(0,hip,z,.43,.32,.32,trousers);
    oval(0,hip+.84,headZ,.28,.37,.32,skin);
    oval(0,hip+.94,headZ+.04,.317,.24,.34,hair);
    if(near){
      limb(0,hip+.55,headZ*.8,0,hip+.77,headZ,.17,skin);
      oval(0,hip+.61,headZ*.8,.57,.19,.31,color);
      if(id%3===2)oval(0,hip+.78,headZ+.16,.3,.5,.19,hair);
      for(const s of sides){
        oval(.062*s,hip+.85,headZ-.146,.027,.026,.026,rubber);
        oval(.141*s,hip+.82,headZ,.042,.088,.052,skin);
      }
      oval(0,hip+.802,headZ-.158,.048,.056,.038,skin);
      if(ride||id>=100){
        oval(0,hip+.994,headZ,.365,.215,.43,ride?color:0xffc73b);
        oval(0,hip+.948,headZ-.13,.35,.036,.32,ride?rubber:0xffc73b);
      }
      if(id<100){
        part(0,hip+.39,.173,.385,.49,.23,0x243950);
        part(0,hip+.31,.285,.32,.21,.072,0x456485);
      }else{
        part(.129,hip+.39,-.156,.108,.141,.025,0xf6f7f9);
      }
    }
    for(const s of sides){
      const swing=Math.sin(phase)*amount*s;
      const ankle=bike?.39+s*.17*Math.sin(phase):ride?.28:.101+amount*.145*Math.max(0,s*Math.cos(phase));
      const footZ=bike?-.06+s*.17*Math.cos(phase):ride?s*.175:swing*.385;
      const kneeZ=bike?-.33:footZ*.56-.05-(ankle-.10)*.58;
      const knee=(hip+ankle)*.51+(bike?.096:0);
      const x=.121*s;
      limb(x,hip,z,x,knee,kneeZ,.203,trousers);
      limb(x,knee,kneeZ,x,ankle,footZ,.165,trousers);
      if(near){
        oval(x,knee,kneeZ,.173,.19,.17,trousers);
        oval(x,ankle-.02,footZ-.065,.161,.147,.325,rubber);
        oval(x,ankle-.069,footZ-.066,.168,.058,.329,0xe3ded2);
      }
      const greet=wave && s===1;
      const elbowX=s*(greet?.55:.327),elbowY=hip+(greet?.51:.276),elbowZ=ride?-.24:carry?-.18:-swing*.15;
      const wristX=s*(greet?.56+.104*Math.sin(wave):.3);
      const wristY=greet?hip+.88:ride?1.37:carry?hip+.23:hip-.04+.08*Math.abs(swing);
      const wristZ=ride?-.573:carry?-.5:greet?-.25:-swing*.335-.09;
      limb(.226*s,hip+.597,headZ*.65,elbowX,elbowY,elbowZ,.153,color);
      limb(elbowX,elbowY,elbowZ,wristX,wristY,wristZ,.113,skin);
      if(near)oval(wristX,wristY,wristZ,.106,.151,.102,skin);
    }
  }
  function wheel(x,y,z,d,roll,steer,near,thin=false){
    part(x,y,z,d,d,thin?d*.62:d*1.65,rubber,0,PI/2-steer,roll,tire);
    if(!near)return;
    const w=thin?.048:.255;
    part(x,y,z,w,d*.64,d*.64,thin?0x425566:metal,0,-steer,0,round);
    for(let k=0;k<3;k++)
      part(x,y,z,w+.025,d*.71,thin?.017:.047,thin?metal:rubber,roll+k*PI/3,-steer);
    oval(x,y,z,w+.053,.103,.103,metal);
  }
  function cycle(p){
    const bike=p.vehicle===1,d=bike?.714:.376;
    const rear=bike?.654:.55;
    for(const side of sides){
      wheel(0,d/2,side>0?rear:-.68,d,-p.distance/(d*.5),side<0?p.steer:0,true,true);
    }
    limb(0,d/2,-.68,0,1.37,-.573,.073,metal);
    limb(-.34,1.37,-.573,.34,1.37,-.573,.056,rubber);
    if(!bike){part(0,.15,-.05,.35,.112,1.14,p.color);return;}
    limb(0,.36,rear,0,.35,-.06,.069,p.color);
    limb(0,.36,rear,0,.884,.155,.063,p.color);
    limb(0,.35,-.06,0,.946,.158,.092,metal);
    limb(0,.35,-.06,0,.813,-.626,.087,p.color);
    limb(0,.825,.15,0,.895,-.626,.071,p.color);
    oval(0,.946,.167,.274,.109,.35,rubber);
    for(const s of sides){
      const y=.36+s*.17*Math.sin(p.distance/.37),z=-.06+s*.17*Math.cos(p.distance/.37);
      limb(0,.36,-.06,.121*s,y,z,.046,metal);
      part(.121*s,y,z,.188,.055,.113,rubber);
    }
  }
  function car(color,travel,steer,brake,near){
    part(0,.595,0,1.91,.603,4.44,color);
    part(0,.82,0,1.857,.406,4.245,color);
    part(0,1.133,.145,1.742,.63,2.534,glass);
    part(0,1.445,.171,1.68,.127,2.187,color);
    for(const s of sides){
      for(const ax of sides)wheel(.909*s,.354,1.39*ax,.708,-travel/.354,ax<0?steer:0,near);
      part(s*.65,.743,-2.175,.525,.136,.129,0xfff1cb,0,0,0,lamp);
      part(s*.66,.752,2.192,.556,.172,.126,brake?0xff1600:0x951b24,0,0,0,lamp);
      if(!near)continue;
      part(.865*s,1.203,.14,.075,.5,.13,rubber);
      part(.798*s,1.199,-1.084,.119,.566,.1,color,.39);
      part(.798*s,1.199,1.346,.135,.56,.192,color,-.29);
      part(s*.991,1.098,-.971,.267,.155,.232,color);
      part(.948*s,.433,0,.079,.121,2.06,rubber);
      for(const z of [0,1.07]) part(.94*s,.883,z,.048,.054,.207,metal);
    }
    if(near){
      part(0,.51,-2.192,1.19,.23,.094,rubber);
      part(0,.53,2.213,.495,.154,.034,0xf4eedf);
      part(0,.35,2.144,1.758,.167,.141,rubber);
      part(0,.4,-2.181,1.591,.067,.112,metal);
      part(0,1.216,-1.179,1.57,.577,.103,glass,.485);
      part(0,1.187,1.42,1.57,.553,.103,glass,-.451);
    }
  }
  const crate = { x: 210, z: -18, held: false, delivered: false };
  function toggleCargo(rig) {
    const { pos, vehicle } = rig.getPlayer();
    if (vehicle) return 'Önce yaya moduna geç.';
    if (Math.hypot(pos.x - crate.x, pos.z - crate.z) > 4 && !crate.held)
      return 'Sandık limanın önünde, 4 m yakınına gel.';
    crate.held = !crate.held;
    if (!crate.held && Math.hypot(crate.x - 239, crate.z + 22) < 15) {
      crate.delivered = true;
      return 'Teslim edildi! Köprüde halat gerilmesini incele.';
    }
    return crate.held ? 'Sandık sende. Yolun karşısındaki köprüye götür.' : 'Sandığı bıraktın.';
  }
  const obstacles=[];
  let n=0,simTime=0;
  function obstacle(x,z,radius){
    const a=obstacles[n] ||= {};
    a.x=x;a.z=z;a.radius=radius;n++;
  }
  function update(rig,t,dt,power,reduced,peers=[],camera){
    for(const b of batches)b.n=0;
    const player=rig.getPlayer(),active=player.active??player.visible;
    const pos=camera?.position||player.pos;
    const detail=(x,z)=>Math.abs(pos.x-x)<52&&Math.abs(pos.z-z)<52&&pos.y<50;
    n=0;
    if(!reduced){
      simTime+=dt;
      traffic.step(dt,active?player:null,power);
    }
    if(player.visible){
      place(player.pos.x,player.jump+3.15,player.pos.z,player.yaw);
      if(player.vehicle===3)car(player.color,player.distance,player.steer,player.braking,true);
      else{
        person(1,player.color,player.vehicle?player.distance/.37:player.phase,player.vehicle?0:Math.min(1,Math.abs(player.speed)/2),true,player.vehicle,0,crate.held);
        if(player.vehicle)cycle(player);
      }
    }
    if(crate.held){
      crate.x=player.pos.x-.925*Math.sin(player.yaw);
      crate.z=player.pos.z-.925*Math.cos(player.yaw);
    }
    place(crate.x,crate.held?4.327+player.jump:3.62,crate.z,crate.held?player.yaw:0);
    part(0,0,0,.925,.925,.925,crate.delivered?0x40bb91:0xffad26);
    part(0,0,0,.119,.954,.954,0x87432c);
    for(const [i,s] of stations.entries()){
      const x=s.x-6,z=s.z+8;
      const greet=active&&Math.hypot(player.pos.x-x,player.pos.z-z)<9;
      place(x,3.6,z,greet?Math.atan2(x-player.pos.x,z-player.pos.z):PI);
      person(100+i,paint[i%3],0,0,detail(x,z),0,greet&&!reduced?simTime*5:0);
      obstacle(x,z,.38);
    }
    for(const peer of peers){
      const [x,z]=peer.pos;
      place(x,3.15,z,0);
      person(peer.number||2,0x7751cf,0,0,detail(x,z));
    }
    for(const [i,p] of traffic.people.entries()){
      place(p.x,3.15,p.z,p.yaw);
      person(i,paint[i%8],p.phase,p.state==='walk'||p.state==='cross'?1:0,detail(p.x,p.z));
      obstacle(p.x,p.z,.38);
    }
    for(const s of sides){
      const x=221+5.74*s,z=28+5*s;
      place(x,3.16,z,s>0?PI:0);
      limb(0,0,0,0,3.87,0,.172,metal);
      part(0,3.88,0,.64,1.666,.58,rubber);
      for(const [i,color] of ['red','amber','green'].entries())
        part(0,4.377-i*.49,-.315,.35,.35,.116,traffic.signal.light===color?[0xff260b,0xffb400,0x27ed8f][i]:0x435468,0,0,0,lamp);
      part(.18,2.396,0,.48,.51,.513,rubber);
      part(.417,2.396,0,.139,.33,.33,traffic.signal.walk?0x43fda6:0xff2520,0,0,0,lamp);
      obstacle(x,z,.24);
    }
    for(const c of traffic.cars){
      place(c.x,3.223,c.z,c.yaw);
      car(paint[c.id],c.travel,c.steer,c.braking,detail(c.x,c.z));
      for(let j=-1;j<=1;j++)obstacle(c.x+j*1.15*Math.sin(c.yaw),c.z+j*1.15*Math.cos(c.yaw),1);
    }
    obstacles.length=n;
    rig.setDynamicObstacles?.(obstacles);
    for(const {mesh,n} of batches){
      mesh.count=n;
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  }
  return {update,toggleCargo};
}
