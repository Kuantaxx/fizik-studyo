// Turned profiles use local (radius, height) pairs. The original scene node
// keeps its constraints, transforms, material animation and drag handlers.
import { brass,copper,steel,ink,enamel,rubber,sides,repeat } from './studio_fabrication.js';

export function machineApparatus(code,r,shop,root){
  const {T,track,mesh,group,box,cyl,hoop,pipe,finish,ellipsoid}=shop;
  const profiles=new Map();
  function turn(points,segments=48){
    const key=JSON.stringify([points,segments]);
    if(!profiles.has(key)){
      const section=points.map(([x,y])=>new T.Vector2(x,y));
      profiles.set(key,track(new T.LatheGeometry(section,segments)));
    }
    return profiles.get(key);
  }
  function lathe(parent,m,x,y,z,section,axis='y'){
    const part=mesh(parent,m,turn(section),x,y,z);
    if(axis==='z')part.rotation.x=Math.PI/2;
    if(axis==='x')part.rotation.z=-Math.PI/2;
    return part;
  }
  function spindle(p,x,y,z,R,axis='z',color=steel){
    const body=lathe(p,color,x,y,z,[[0,-.2],[.84,-.2],[.94,-.18],[1,-.08],[1,.18],[.96,.23],[.78,.23],[.74,.19],[.7,.09],[.5,.09],[.45,.22],[.34,.3],[0,.3]],axis);
    body.scale.setScalar(R);
    cyl(body,ink,0,.32,0,.19,.09,'y',.19,6);
    hoop(body,brass,0,.23,0,.82,.037,'y');
    return body;
  }
  function grip(parent,x,y,z,R,L,axis){
    const g=group(parent,x,y,z);
    if(axis==='x')g.rotation.z=-Math.PI/2;
    if(axis==='z')g.rotation.x=Math.PI/2;
    cyl(g,ink,0,0,0,R,L);
    for(const d of sides)hoop(g,steel,0,d*L*.44,0,R,.05*R,'y');
    const vertices=[];
    for(let i=0;i<48;i++){
      const a=i*Math.PI/24;
      for(const y of [-.39,.39])vertices.push(new T.Vector3(R*1.004*Math.cos(a),L*y,R*1.004*Math.sin(a)));
    }
    g.add(new T.LineSegments(track(new T.BufferGeometry().setFromPoints(vertices)),
      track(new T.LineBasicMaterial({color:0x65717a}))));
  }
  function radiator(p,x,y,z,w,h,slots){
    box(p,ink,x,y,z,w,h,.026);
    repeat(slots,i=>box(p,steel,x-w*.45+w*.9*i/(slots-1),y,z+.019,w*.33/slots,h*.94,.022).rotation.y=.42);
  }
  function roadWheel(w){
    const tire=w.children[0];
    const {radiusBottom:R,height:L}=tire.geometry.parameters;
    const axial=tire.geometry.attributes.position;
    // Standard wheels have pre-rotated buffers. Build the sidewall in
    // the same axle frame, with a full radius at both road contact bands.
    const isX=Math.abs(Math.abs(axial.getX(0))-L/2)<1e-5;
    const axis=isX?'x':'z';
    const side=Math.sign(w.position[axis]);
    const tread=turn([[0,-.5],[.72,-.5],[.86,-.495],[.95,-.46],[.995,-.39],[1,-.34],[1,-.23],[.975,-.21],[.975,-.17],[1,-.15],[1,.15],[.975,.17],[.975,.21],[1,.23],[1,.34],[.995,.39],[.95,.46],[.86,.495],[.72,.5],[0,.5]].map(([x,y])=>[x*R,y*L]),96);
    tire.geometry=tread;
    tire.rotation[isX?'z':'x']=Math.PI/2;
    const g=group(w);
    if(isX)g.rotation.y=side*Math.PI/2;
    else if(side<0)g.rotation.y=Math.PI;
    const front=.58*L;
    hoop(g,steel,0,0,front,.64*R,.033*R);
    cyl(g,ink,0,0,front,.58*R,.028*R,'z');
    cyl(g,0x343a43,0,0,front+.013*R,.474*R,.01*R,'z',.474*R,48);
    hoop(g,steel,0,0,front+.019*R,.449*R,.008*R);
    hoop(g,rubber,0,0,.495*L,.776*R,.013*R);
    hoop(g,rubber,0,0,.471*L,.898*R,.011*R);
    repeat(5,(_,a)=>{
      const spoke=group(g,0,0,front+.029*R);
      spoke.rotation.z=a;
      for(const d of sides){
        box(spoke,steel,.388*R,d*.058*R,.018*R,.523*R,.069*R,.041*R).rotation.z=.12+d*.146;
      }
      cyl(spoke,ink,.119*R,0,.066*R,.022*R,.033*R,'z',.023*R,6);
    });
    cyl(g,steel,0,0,front+.05*R,.18*R,.075*R,'z',.16*R,8);
  }
  function wheels(car){
    for(const w of car.children)if(w.name==='rollingWheel')roadWheel(w);
  }
  switch(code){
    case '9.2.5':
      for(const p of r.parts){
        p.geometry=turn(Array.from({length:41},(_,i)=>{
          const a=Math.PI*i/40;return [Math.sin(a),-Math.cos(a)];
        }),64);
        p.material.roughness=.19;
      }
      break;
    case '9.2.6': wheels(r.cart);break;
    case '9.2.6-destek':{
      const beacon=r.model.runner;
      beacon.geometry=turn([[0,-.114],[.118,-.114],[.137,-.092],[.136,-.061],[.115,-.05],[.095,.04],[.075,.069],[0,.069]]);
      cyl(beacon,steel,0,-.075,0,.145,.022);
      repeat(8,(_,a)=>cyl(beacon,ink,.097*Math.cos(a),.039,.097*Math.sin(a),.01,.018));
      break;
    }
    case '9.2.7':
      for(const d of sides){
        spindle(r.cabin,d*.155,.488+d*.014,.098,.075);
        box(r.cabin,steel,d*.17,-.097,.28,.012,.488,.02);
        box(r.cabin,rubber,d*.20,-.19,.299,.067,.013,.014);
      }
      radiator(r.cabin,0,-.315,.272,.33,.072,9);
      break;
    case '9.3.5-zengin':
      for(const x of [.39,.57]){
        cyl(r.subGroup,0x103643,x,.04,.351,.063,.016,'z');
        ellipsoid(r.subGroup,finish(0x81d8ec,.46),x,.04,.362,.061,.061,.015);
      }
      lathe(r.propeller,brass,0,0,0,[[0,-.117],[.026,-.102],[.051,-.061],[.062,0],[.057,.066],[0,.071]],'x');
      break;
    case '9.3.7-kanat':
      for(const d of sides){
        box(r.roofGrp,0x4b382a,d*.513,.877,.835,.475,.027,.086);
        for(const a of [-1,1])box(r.roofGrp,0x5e3a25,d*.513+a*.202,.65,.825,.026,.48,.045);
        box(r.wingGrp,steel,.136,.018,d*1.142,.18,.057,.014);
      }
      break;
    case '9.3.7-zengin':
      for(const d of sides){
        box(r.wing,ink,-.066,.018,d*.449,.014,.012,.294);
        box(r.wing,enamel,.016,.023,d*.58,.164,.014,.047);
      }
      ellipsoid(r.glider,finish(0x6ba9bd,.69),.226,.071,0,.123,.052,.057);
      break;
    case '9.4.6':
      for(const [d,p] of [[-1,r.hot.group],[1,r.cold.group]]){
        spindle(p,d*.1,-.33,.76,.123,'z',d<0?copper:steel);
        radiator(p,.025,.103,.74,.259,.43,6);
      }
      break;
    case '10.1.1':wheels(r.carA);wheels(r.carB);break;
    case '10.1.2':
      radiator(r.carA,-.092,.424,.13,.292,.078,9);
      for(const w of r.wheelsA)spindle(w,0,0,Math.sign(w.position.z)*.041,.075);
      break;
    case '10.1.3-fren':wheels(r.car.group);break;
    case '10.2.1-destek':
      for(const d of sides){
        spindle(r.model.body,d*.256,.104,.305,.077);
        grip(r.model.body,d*.45,.24,0,.064,.082,'x');
      }
      break;
    case '10.2.5-zengin':
      for(const pod of r.pods){
        pod.geometry=turn([[0,-.072],[.068,-.067],[.104,-.052],[.123,-.032],[.125,-.016],[.119,.006],[0,.006]]);
        lathe(pod,enamel,0,0,0,[[.12,-.026],[.145,-.031],[.152,-.022],[.152,.013],[.146,.021],[.119,.021],[.12,-.026]]);
        repeat(3,i=>hoop(pod,steel,0,.055+i*.022,0,.113-i*.008,.009,'y'));
      }
      break;
    case '10.3.4-zengin':
      for(const a of [r.a1,r.a2,r.a3,r.ax]){
        for(const d of sides){
          hoop(a,copper,0,d*.245,0,.081,.017,'y');
        }
      }
      break;
    case '10.3.6':case '10.3.7':
      grip(r.lever,0,.163,.025,.059,.24,'x');
      if(r.drumRotor){
        for(const d of sides)box(root,steel,1.05+d*.253,.626,.616,.029,.074,.027);
      }else{
        for(const x of [.72,1.36])spindle(root,x,1.245,.623,.083);
      }
      break;
    case '10.4.7':
      spindle(r.station,.321,.22,.1,.141,'x');
      box(r.station,ink,0,.056,.281,.538,.046,.073);
      break;
    case '11.1.2-zengin':
      for(const x of [-.28,.28])spindle(r.rig,x,.29,.391,.086);
      radiator(r.rig,0,.325,.39,.33,.119,8);
      break;
    case '11.1.2-destek':
      lathe(root,ink,0,2.694,0,[[.164,-.048],[.201,-.048],[.215,-.023],[.215,.013],[.169,.013],[.164,-.048]]);
      for(const d of sides)spindle(root,d*.86,2.722,.084,.084);
      break;
    case '11.1.3-zengin':
      grip(r.pivot,.498,0,0,.083,.138,'x');
      cyl(r.pivot,ink,.574,0,0,.053,.012,'x');
      break;
    case '11.1.4-destek':
      spindle(r.crate.group,0,.566,0,.208,'y');
      for(const d of sides)cyl(r.crate.group,ink,d*.26,.278,0,.031,.307);
      break;
    case '11.1.5-asansor':
      radiator(r.cabin,.57,1.91,-.69,.593,.159,13);
      box(r.cabin,ink,.83,1.021,-.692,.151,.52,.057);
      repeat(5,i=>cyl(r.cabin,steel,.83,.856+i*.081,-.651,.025,.017,'z'));
      spindle(r.hoistWheel,0,0,.091,.159);
      break;
    case '11.1.10':wheels(r.car);break;
    case '11.1.10-yatay':wheels(r.car.group);break;
    case '11.2.3':
      spindle(r.cage,0,-.982,0,.133,'y');
      hoop(r.cage,copper,0,0,0,1.006,.018,'x');
      break;
    case '11.2.11-zengin':
      spindle(r.head,0,.157,.116,.064);
      pipe(r.head,ink,.024,[0,.167,0],[.152,.157,0],[.25,.05,.04],[.264,.033,.114]);
      break;
    case '11.2.13-iletim':
      for(const d of sides){
        box(root,ink,3.32+d*.202,.54,.551,.026,.381,.042);
        box(root,ink,3.32,.54+d*.181,.551,.422,.029,.042);
      }
      box(root,enamel,3.32,.54,.566,.013,.34,.014);
      box(root,enamel,3.32,.54,.566,.38,.013,.014);
      box(root,steel,3.32,.338,.582,.457,.038,.12);
      break;
    case '11.3.7':
      for(const d of sides)repeat(18,(_,a)=>{
        const g=group(root,d*3.068,r.axis,0);
        g.rotation.x=a;
        box(g,ink,0,.818,0,.108,.044,.047);
      });
      break;
    case '11.3.10-goz':
      for(const d of sides){
        const lens=d<0?r.specConcave:r.specConvex;
        for(const a of sides)box(lens,brass,0,a*.598,0,.076,.064,.078);
      }
      break;
    case '11.3.10-zengin':
      for(const [g,radius] of [[r.l1,.65],[r.l2,.41]]){
        repeat(12,(_,a)=>{
          const tab=group(g);tab.rotation.x=a;
          box(tab,ink,0,radius,0,.139,.05,.044);
        });
      }
      break;
    case '12.1.4-zengin':
      lathe(r.rocket,steel,0,.043,0,[[.046,-.027],[.089,-.027],[.096,-.011],[.088,.005],[.065,.029],[.044,.029],[.046,-.027]]);
      for(const d of sides)pipe(r.rocket,ink,.009,[d*.234,.279,.113],[d*.234,.47,.113],[d*.242,.496,.123]);
      break;
    case '12.2.6-zengin':wheels(r.ev.car.group);wheels(r.ice.car.group);break;
    case '12.4.2-destek':{
      const coins=[];
      for(let i=0;i<24;i++){
        const y=i/24-.5;
        coins.push([.129,y],[.139,y+.004],[.14,y+.032],[.129,y+.041]);
      }
      const stack=turn([[0,-.5],...coins,[.129,.5],[0,.5]],48);
      for(const p of r.packets){
        p.geometry=stack;
        p.material.emissiveIntensity=.08;
        p.material.metalness=.76;
        hoop(p,brass,0,.502,0,.109,.006,'y');
        cyl(p,copper,0,.502,0,.073,.006);
      }
      break;
    }
    case '12.4.3':
      for(const d of sides)spindle(d<0?r.doorL:r.doorR,-d*.296,.016,.138,.04);
      radiator(r.street,-.29,2.134,.177,.515,.077,10);
      break;
    case '12.4.4':
      lathe(root,steel,0,1.034,0,[[.21,-.031],[.297,-.031],[.313,-.011],[.313,.026],[.294,.041],[.211,.041],[.21,-.031]]);
      for(const d of sides)spindle(root,d*.536,.682,.18,.079,'y');
      break;
    case '12.4.6':
      for(const d of sides){
        pipe(root,copper,.025,[d*1.09,.97,-.378],[d*1.282,.74,-.472],[d*1.313,.304,-.58],[d*1.609,.229,-.654]);
        spindle(root,d*1.11,1.171,-.237,.084);
      }
      break;
    case '12.4.8':
      for(const d of sides){
        pipe(r.fissionGrp,steel,.037,[d*.794,1.799,-.468],[d*.998,1.909,-.51],[d*1.227,1.604,-.47],[d*1.227,.192,-.47]);
        spindle(r.tokamakGrp,d*1.047,.482,.047,.107);
      }
      break;
  }
}
