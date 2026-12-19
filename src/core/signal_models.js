import { customMat, orientCylinderSegment, pbrMat } from './rigs3d_helpers.js';

// Each instrument follows the same phase and target state as the canvas.
export function signalModels(vp,root) {
  const T=vp.THREE;
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group();
    g.position.set(x,y,z);
    parent.add(g);
    return g;
  };
  const mesh=(parent,geometry,material,x,y,z)=>{
    const m=new T.Mesh(vp.track(geometry),material);
    m.position.set(x,y,z);
    m.castShadow=!material.transparent;
    m.receiveShadow=true;
    parent.add(m);
    return m;
  };
  const box=(p,m,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
  const drum=(p,m,x,y,z,r,h)=>mesh(p,new T.CylinderGeometry(r,r,h,32),m,x,y,z);
  const ring=(p,m,x,y,z,r,t)=>mesh(p,new T.TorusGeometry(r,t,10,56),m,x,y,z);
  const line=(p,m,a,b,r)=>{
    const shaft=drum(p,m,0,0,0,r,1);
    orientCylinderSegment(T,shaft,...a,...b);
  };
  const iron=pbrMat(vp,'darkSteel'), steel=pbrMat(vp,'steel'), brass=pbrMat(vp,'brass');
  const paint=color=>customMat(vp,{color,roughness:.38,metalness:.12});
  const blue=paint(0x1659a0), white=paint(0xd9edee), copper=pbrMat(vp,'copper');
  const glow=color=>vp.track(new T.MeshBasicMaterial({color,transparent:true,depthWrite:false}));
  const sonar=group(root), radio=group(root), metal=group(root), securityXray=group(root);
  const modes={sonar,radio,metal,securityXray};

  box(sonar,iron,0,.09,0,2.74,.18,1.28);
  const water=customMat(vp,{color:0x168cc3,transparent:true,opacity:.34,depthWrite:false,roughness:.22});
  box(sonar,water,0,1,0,2.58,1.64,1.16);
  for(const x of [-1.29,1.29]) for(const z of [-.58,.58])
    drum(sonar,steel,x,1,z,.023,1.67);
  box(sonar,blue,0,1.86,0,1.17,.20,.50);
  box(sonar,white,0,2.04,0,.55,.17,.41);
  box(sonar,iron,0,2.05,.21,.43,.085,.02);
  drum(sonar,brass,0,1.73,0,.14,.09);
  const echoTarget=drum(sonar,brass,0,.35,0,.31,.076);
  const waves=Array.from({length:8},()=>{
    const w=ring(sonar,glow(0x34ddff),0,0,0,1,.035);
    w.rotation.x=Math.PI/2;
    return w;
  });

  drum(radio,iron,0,.11,0,.73,.22);
  drum(radio,steel,0,.68,0,.17,1.15);
  const dish=group(radio,0,1.22,0);
  const profile=Array.from({length:33},(_,i)=>{
    const r=i/32*1.05;
    return new T.Vector2(r,r*r/(4*.675));
  });
  const enamel=paint(0xc0d1df);
  enamel.side=T.DoubleSide;
  mesh(dish,new T.LatheGeometry(profile,64),enamel,0,0,0);
  ring(dish,brass,0,profile.at(-1).y,0,1.05,.024).rotation.x=Math.PI/2;
  for(const a of [0,2.094,4.189]) line(dish,iron,[.91*Math.cos(a),.31,.91*Math.sin(a)],[0,.675,0],.018);
  const receiver=customMat(vp,{color:0x1582c4,emissive:0x00baff});
  drum(dish,receiver,0,.675,0,.09,.17);
  const fronts=Array.from({length:5},()=>{
    const wave=ring(dish,glow(0x2aaedf),0,0,0,.86,.013);
    wave.rotation.x=Math.PI/2;
    return wave;
  });

  box(securityXray,iron,0,.42,0,3.6,.14,1.02);
  for(const x of [-1.55,1.55]) for(const z of [-.4,.4])
    box(securityXray,steel,x,.18,z,.11,.36,.10);
  for(let i=-9;i<=9;i++) drum(securityXray,steel,i*.185,.50,0,.075,.96).rotation.x=Math.PI/2;
  box(securityXray,blue,0,1,-.53,1.12,1.30,.13);
  box(securityXray,blue,0,1.63,0,1.12,.20,1.18);
  for(const x of [-.50,.50]) box(securityXray,steel,x,1.03,.51,.07,.99,.08);
  const bag=group(securityXray);
  box(bag,copper,0,.77,0,.83,.39,.60);
  box(bag,iron,0,.77,0,.09,.405,.61);
  box(bag,iron,0,.99,0,.27,.06,.08);
  const scan=glow(0x65edff);
  box(securityXray,scan,0,1.04,0,.035,.97,1.01);
  const light=customMat(vp,{color:0x188758,emissive:0x3afba0});
  box(securityXray,light,0,1.63,.598,.86,.06,.02);

  box(metal,iron,0,.08,0,2.92,.16,1.14);
  box(metal,customMat(vp,{color:0xb58147,transparent:true,opacity:.38,depthWrite:false}),
    0,.68,0,2.86,1.03,1.02);
  const coin=drum(metal,brass,0,.48,0,.24,.08);
  const coil=group(metal);
  for(const radius of [.28,.32,.36]) ring(coil,copper,0,0,0,radius,.022).rotation.x=Math.PI/2;
  line(coil,iron,[0,0,-.31],[.28,.86,-.31],.044);
  box(coil,iron,.3,.85,-.3,.40,.24,.16);
  const lamp=glow(0x39eeb2);
  box(coil,lamp,.3,.85,-.21,.30,.14,.025);
  const field=Array.from({length:3},(_,i)=>{
    const m=ring(coil,glow(0x32cedf),0,-.12-i*.12,0,.30+.05*i,.012);
    m.rotation.x=Math.PI/2;
    return m;
  });

  return {modes,bag,coil,coin,echoTarget,dish,waves,update(s,depth){
    for(const [key,g] of Object.entries(modes)) g.visible=s.device===key;
    if (sonar.visible) {
      echoTarget.position.y=1.42-depth*1.12;
      waves.forEach((w,i)=>{
        const pulse=s.pulses[i];
        w.visible=!!pulse;
        if (!pulse) return;
        const progress=Math.min(1,pulse.p/(.22+.68*depth));
        w.position.y=1.68-progress*(1.68-echoTarget.position.y);
        w.scale.setScalar(.10+.40*progress);
        w.material.color.setHex(pulse.dir>0?0x19cae7:0xffbd48);
        w.material.opacity=pulse.amp*.92;
      });
    } else if (radio.visible) {
      dish.rotation.z=.68-Math.sin(s.animT*.55)*.06;
      receiver.emissiveIntensity=s.detIntensity;
      fronts.forEach((wave,i)=>{
        const u=(s.animT*.65+i*.2)%1;
        wave.position.y=1.68-u*1.31;
        wave.material.opacity=.68*Math.sin(u*Math.PI);
      });
    } else if (securityXray.visible) {
      bag.position.x=3.5*(s.beltPos-.5);
      scan.opacity=.12+.35*s.detIntensity;
      light.emissiveIntensity=1.6*s.detIntensity;
    } else if (metal.visible) {
      coil.position.set(.915*Math.sin(s.coilPhase),1.34,0);
      coin.position.y=1.06-.79*depth;
      lamp.opacity=.14+.86*s.detIntensity;
      field.forEach((ring,i)=>{ring.material.opacity=(.3+.7*s.detIntensity)/(1+i*.45);});
    }
  }};
}
