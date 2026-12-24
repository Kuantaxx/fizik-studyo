import {modelAssemblies} from './studio_models.js';
import {bridgeBands} from './resistor_bands.js';
import {carTrim,sculptObjects,objectTools} from './studio_objects.js';
import { installLocation } from './locations.js';
import { machineApparatus } from './studio_machining.js';
import { fabrication,coachwork,steel,brass,ink,enamel,copper,rubber,aqua,sides,repeat } from './studio_fabrication.js';

// Focus, offset in world space, lens distance, horizontal and vertical
// viewing angles in degrees. Resolve the moving anchor at draw time.
const detailViews={
  '9.1.2':r=>[r.root,0,1.28,0,5.1,27,15],
  '9.1.4':r=>[r.root,-.47,1.42,0,5.53,21,14],
  '9.2.5':r=>[r.parts[0],0,-.16,0,3.34,23,19],
  '9.2.6':r=>[r.cart,0,.1,0,2.55,32,24],
  '9.2.6-destek':r=>[r.model.runner,0,0,0,2.65,20,56],
  '9.2.7':r=>[r.groups.cable.visible?r.cabin:r.root,0,r.groups.cable.visible?0:1.46,0,r.groups.cable.visible?2.68:4.42,23,9],
  '9.3.5-zengin':r=>[r.carrier,0,0,0,2.82,24,12],
  '9.3.7-kanat':r=>[r.root,0,1.1,0,4.27,34,15],
  '9.3.7-zengin':r=>[r.glider,0,.06,0,2.59,38,29],
  '9.4.1-genlesme':r=>[r.root,.28,1.24,0,4.27,26,19],
  '9.4.6':r=>[r.sample,0,0,0,3.76,32,19],
  '10.1.1':r=>[r.carA,0,.16,.14,2.72,32,23],
  '10.1.2':r=>[r.carA,0,.21,0,2.52,29,14],
  '10.1.3-fren':r=>[r.car.group,0,.17,0,2.57,-33,16],
  '10.2.1-destek':r=>[r.model.body,0,.28,0,2.55,31,18],
  '10.2.5':r=>[r.root,-1.56,1.22,0,4.69,24,16],
  '10.2.5-zengin':()=>[null,-.62,1.1,0,3.88,26,13],
  '10.3.4-zengin':()=>[null,.35,.43,0,3.26,16,53],
  '10.3.6':r=>[r.lever,0,0,0,2.93,23,14],
  '10.3.7':r=>[r.chassis,0,0,.32,2.95,-24,12],
  '10.4.6':r=>[r.buildings[1].bGrp,0,.86,0,3.82,34,15],
  '10.4.6-doppler':r=>[r.model.src,0,.658,0,2.71,33,27],
  '10.4.7':r=>[r.station,0,.255,0,2.52,33,23],
  '11.1.2-zengin':r=>[r.rig,0,.79,0,3.92,26,15],
  '11.1.2-destek':r=>[r.model.body,0,-.13,0,2.68,21,13],
  '11.1.3-zengin':r=>[r.launcher,0,.28,0,2.59,32,24],
  '11.1.4-destek':r=>[r.crate.group,.23,.29,0,2.61,25,19],
  '11.1.5-asansor':r=>[r.cabin,-.14,1.06,0,4.94,24,9],
  '11.1.10':r=>[r.car,0,.24,0,3.49,-36,18],
  '11.1.10-yatay':r=>[r.car.group,0,.17,0,2.58,28,28],
  '11.1.10-kepler':r=>[r.model.globe,0,0,0,2.57,29,30],
  '11.2.2-zengin':r=>[r.root,.66,1.4,0,3.51,37,16],
  '11.2.3':r=>[r.cage,0,0,0,4.46,29,13],
  '11.2.11-zengin':r=>[r.head,0,-.24,0,2.95,32,28],
  '11.2.13-iletim':r=>[r.root,1.32,1.14,0,4.89,32,13],
  '11.3.7':r=>[r.source,.66,.09,0,4.04,36,15],
  '11.3.10-goz':r=>[r.eyeGrp,0,0,0,3.92,-19,11],
  '11.3.10-zengin':r=>[r.l2,-.38,0,0,2.87,39,16],
  '12.1.4-zengin':r=>[r.rocket,0,.84,0,3.34,32,12],
  '12.2.6-zengin':r=>[r.ev.car.group,0,.245,0,2.91,31,16],
  '12.3.7':r=>[r.root,0,1.2,0,4.81,24,15],
  '12.3.7-zengin':r=>[r.target,0,.32,0,4.13,31,21],
  '12.4.2-compton':r=>[r.root,-.08,1.02,0,4.58,37,31],
  '12.4.2-destek':r=>[r.gateCap,0,-.16,0,3.53,43,32],
  '12.4.3':r=>[r.root,0,1.08,0,4.33,25,14],
  '12.4.4':r=>[r.dome,0,-.46,0,3.07,26,15],
  '12.4.6':r=>[r.capture,0,0,0,4.39,25,12],
  '12.4.8':r=>[r.root,0,1.12,0,4.95,26,32]
};
// Geometry follows the moving frame of each instrument. No independent clock.
export function buildStudioScene(sim,vp,r){
  const code=sim.code.slice(4);
  if(!r||!vp?.THREE||!vp.simRoot||!Object.hasOwn(detailViews,code))return;
  vp.setGalleryLighting?.(code);
  installLocation(vp,code);
  vp.setDetailView?.(()=>detailViews[code](r));
  const shop=fabrication(vp);
  const {group,box,cyl,hoop,pipe,ellipsoid,flange,grain,finish}=shop;
  const root=r.root||vp.simRoot;
  machineApparatus(code,r,shop,root);
  function car(g,color,zForward=false,lights,electric=false){
    const old=g.getObjectByName('touringShell'), length=old.scale.x*1.58;
    old.visible=false;
    const body=coachwork(shop,g,length,color);
    carTrim(shop,body,color,false,electric);
    if(zForward)body.rotation.y=-Math.PI/2;
    if(lights)for(const d of sides)box(body,lights,-.494,.163,.123*d,.01,.017,.094);
  }
  function rack(g,x,y,z,n,step,w,h,d,m=steel){
    repeat(n,i=>box(g,m,x+i*step,y,z,w,h,d));
  }
  function studs(g,x,y,z,n,step){
    repeat(n,i=>cyl(g,brass,x+i*step,y,z,.024,.025,'z',.024,6));
  }
  sculptObjects(code,r,shop,root);
  modelAssemblies(code,r,shop,root);
  switch(code){
    case '9.2.5':
      for(const x of [-2.58,2.58]){
        cyl(root,ink,x,1.37,-.32,.065,2.36);
        for(const y of [.34,2.47])cyl(root,brass,x,y,-.32,.115,.127);
        for(let j=0;j<11;j++)hoop(root,copper,x,.838+j*.096,-.32,.116,.026,'y');
      }
      for(const p of r.parts){
        const shells=group(p);
        for(const d of sides)hoop(shells,steel,0,0,d*.52,.855,.024);
        repeat(6,(_,a)=>hoop(shells,brass,0,0,0,1.012,.012,'z',Math.PI).rotation.y=a);
        p.userData.detector=shells;
      }
      return st=>{for(const p of r.parts)p.userData.detector.visible=st.force==='strong'||st.force==='weak';};
    case '9.2.6':
      car(r.cart,0xff7233);
      for(const a of [.47,2.88,4.2]){
        const stand=group(r.track);stand.rotation.y=a;
        for(const z of [-.14,.14])cyl(stand,steel,1.205,.145,z,.008,.28);
        box(stand,ink,1.205,.266,0,.023,.087,.326);
        for(const z of [-.114,0,.114])box(stand,enamel,1.191,.266,z,.004,.022,.057);
      }
      for(const o of r.track.children)if(o.geometry?.type==='CylinderGeometry')grain(o.material,.65);
      repeat(36,(i,a)=>{
        const g=group(r.track);g.rotation.y=a;
        box(g,i%3?enamel:0xc4312c,1.148,.127,0,.023,.022,.192);
      });
      for(const radius of [.831,1.164])hoop(r.track,steel,0,.12,0,radius,.014,'y');
      break;
    case '9.2.6-destek':
      const course=box(root,0x38584b,0,.207,0,4.22,.014,3.13);
      grain(course.material,.52,7);
      for(const d of sides){
        box(root,brass,2.12*d,.215,0,.021,.024,3.18);
        repeat(13,i=>box(root,enamel,2.061*d,.217,i*.25-1.5,i%2?.035:.086,.007,.009));
        repeat(17,i=>box(root,enamel,i*.25-2,.217,d*1.538,.009,.007,i%2?.027:.048));
      }
      for(const pin of r.model.pins)hoop(pin,brass,0,.045,0,.114,.015,'y');
      cyl(r.model.runner,ink,0,.14,0,.047,.19);
      hoop(r.model.runner,brass,0,-.057,0,.165,.023,'y');

      for(const z of sides)rack(root,-2,.212,z*1.613,17,.25,.14,.021,.058,enamel);

      break;
    case '9.2.7':
      for(const d of sides){
        const g=group(r.groups.cable,2.55*d,0,0);
        box(g,ink,0,.15,0,.82,.31,1.26);
        rack(g,-.325,.23,.65,6,.13,.072,.07,.046,brass);
        for(const z of [-.28,.28]){
          cyl(g,steel,0,1.24,z,.036,2.13);
          repeat(5,i=>box(g,steel,0,.51+i*.34,0,.024,.026,.66).rotation.x=(i%2?1:-1)*.55);
        }
        box(g,enamel,0,2.29+d*.25,0,.67,.09,.85);
        flange(r.cabin,d*.147,.483+d*.014,.066,.069);
      }
      for(const pod of r.ferrisPods)hoop(pod,brass,0,0,.17,.128,.014);
      flange(r.millRotor,0,0,.05,.17);
      break;
    case '9.3.5-zengin':
      const hatch=group(r.subGroup,.19,.336,0);
      cyl(hatch,ink,0,.013,0,.127,.048);
      flange(hatch,0,.04,0,.115,'y');
      pipe(r.subGroup,steel,.019,[-.47,.282,.17],[-.47,.381,.17],[-.06,.426,.17],[-.06,.32,.17]);
      for(const d of sides){
        for(let j=0;j<6;j++)box(r.subGroup,ink,-.68+j*.032,.07,d*(.275+j*.009),.013,.101,.015);
        ellipsoid(r.subGroup,enamel,.906,.06,d*.132,.044,.042,.041);
      }
      for(const x of [-.58,-.37,.33,.57])hoop(r.subGroup,steel,x,0,0,.38*Math.sqrt(1-x*x),.016,'x');
      for(const x of [.39,.57]){cyl(r.subGroup,ink,x,.04,.302,.083,.05,'z');flange(r.subGroup,x,.04,.329,.081);}
      for(const d of sides)box(r.subGroup,ink,-.73,0,d*.307,.23,.038,.32).rotation.y=d*.31;
      const blade=objectTools(shop).shell([[.029,.022,.012],[.065,.039,.013],[.143,.052,.012,.013],[.186,.042,.009,.031],[.205,.016,.006,.048],[.208,0,0,.048]],.91);
      repeat(5,(_,a)=>{
        const g=group(r.propeller);g.rotation.x=a;
        shop.mesh(g,brass,blade).rotation.y=1.1;
      });
      break;
    case '9.3.7-kanat':
      for(const d of sides){
        box(r.roofGrp,ink,d*.513,.66,.757,.409,.473,.055);
        box(r.roofGrp,0x679ab4,d*.513,.66,.79,.356,.42,.018);
        box(r.roofGrp,enamel,d*.513,.66,.81,.02,.42,.024);
        box(r.roofGrp,enamel,d*.513,.66,.81,.364,.024,.024);
        box(r.roofGrp,steel,d*.513,.397,.8,.473,.047,.158);
        box(r.wingGrp,copper,0,.025,d*1.124,1.19,.042,.023).rotation.z=-.04;
      }
      repeat(8,i=>{
        const course=shop.track(new shop.T.TorusGeometry(1.38*(1-i*.085/.72),.019,6,4));
        shop.mesh(r.roofCap,0x852f20,course,0,-.359+i*.085,0).rotation.x=Math.PI/2;
      });
      break;
    case '9.3.7-zengin':
      for(const d of sides){
        pipe(r.glider,steel,.007,[.117,.055,d*.048],[.232,.118,d*.015],[.357,.082,d*.032]);
      }
      for(const d of sides){
        pipe(r.wing,enamel,.004,[-.087,.014,.336*d],[-.076,.025,.525*d],[-.061,.04,.637*d]);
        ellipsoid(r.wing,d<0?0x0bcd86:0xde3531,-.018,.044,.669*d,.026,.007,.009);
      }
      rack(r.hill,-.321,0,.636,5,.16,.085,.91,.041,steel);
      flange(r.beacon,0,.023,0,.201,'y');
      break;
    case '9.4.6':
      for(const d of sides){
        const g=(d<0?r.hot:r.cold).group;
        repeat(10,i=>box(g,steel,d*.261,(i-4.5)*.132,.702,.31,.034,.127));
        pipe(g,d<0?copper:aqua,.031,[0,.5,.75],[d*.25,.69,.85],[d*.53,.26,.77],[d*.33,-.56,.55]);
        flange(g,0,.5,.775,.083);
      }
      break;
    case '10.1.1':
      car(r.carA,0x206acd);car(r.carB,0xe93831);
      rack(root,-3.25,.096,0,27,.25,.134,.006,.025,enamel);
      break;
    case '10.1.2':
      box(r.carA,steel,0,.343,0,.694,.058,.382);
      box(r.carA,ink,-.094,.421,0,.324,.11,.246);
      rack(r.carA,-.219,.477,0,7,.041,.019,.023,.228);
      for(const d of sides){
        cyl(r.carA,brass,.29,.412,d*.152,.041,.119);
        flange(r.carA,d*.269,.11,.296,.08);
      }
      break;
    case '10.1.3-fren':
      car(r.car.group,r.car.paintMat,false,r.car.taillightMat);grain(r.roadMat,.65);
      for(const d of sides){
        cyl(r.obsGrp,rubber,0,.046,d*.83,.176,.094);
        cyl(r.obsGrp,steel,0,.355,d*.83,.048,.62);
        flange(r.obsGrp,0,.62,d*.841,.096,'x');
      }
      break;
    case '10.2.1-destek':
      for(const d of sides){
        flange(r.model.body,d*.256,.104,.291,.078);
        cyl(r.model.body,steel,d*.437,.24,0,.068,.12,'x');
        box(r.model.end,brass,0,.45,d*.357,.134,.187,.113);
      }
      studs(r.model.body,-.325,.281,.266,6,.13);
      break;
    case '10.2.5-zengin':
      for(const pod of r.pods){
        cyl(pod,ink,0,.076,0,.149,.087,'y',.093);
        hoop(pod,brass,0,-.02,0,.135,.013,'y');
      }
      box(root,0x84644a,-.61,.021,0,4.03,.041,2.21);
      break;
    case '10.3.4-zengin':{
      const kit=objectTools(shop);
      const parts=[r.a1,r.a2,r.a3,r.ax].map(a=>{
        a.material=finish(steel);a.geometry=shop.track(new shop.T.CylinderGeometry(.018,.018,1,16));
        kit.spun(a,0xe9d3a1,0,0,0,[[0,-.231],[.085,-.23],[.124,-.197],[.119,-.16],[.11,-.121],[.11,.121],[.119,.16],[.124,.197],[.085,.23],[0,.231]]);
        for(const d of sides){
          cyl(a,steel,0,d*.216,0,.096,.039);
          cyl(a,brass,0,d*.263,0,.062,.043);
        }
        return [-.139,-.039,.062].map((y,i)=>cyl(a,ink,0,y,0,i?.112:.121,.035,'y',i?.112:.116));
      });
      return st=>{
        [st.r1??10,st.r2??20,st.r3??15,st.rx??30].forEach((v,i)=>{
          const colors=bridgeBands(v);
          parts[i].forEach((part,j)=>{
            part.visible=!!colors[j];
            if(part.visible)part.material=finish(colors[j]);
          });
        });
      };
    }
    case '10.3.6':
    case '10.3.7':
      box(r.lever,rubber,0,.155,0,.245,.087,.168);
      studs(root,-2.13,1.446,.536,7,.21);
      rack(root,.438,1.286,.596,6,.108,.063,.027,.022);
      if(r.drumRotor){
        flange(root,1.05,.62,.61,.384);
        hoop(root,rubber,1.05,.62,.604,.351,.034);
        ellipsoid(root,finish(0x234858,.21),1.05,.62,.67,.323,.323,.047);
        box(root,ink,1.495,1.255,.608,.325,.118,.032);
      }else{
        box(root,steel,1.046,1.032,.651,1.134,.079,.092);
        for(const x of [.59,1.53])cyl(root,ink,x,1.032,.603,.049,.11,'z');
        rack(root,.57,.214,.597,17,.06,.031,.075,.022,ink);
      }
      break;
    case '10.4.7':
      grain(r.drum.material);
      for(const d of sides)flange(r.station,.08+d*.22,.22,.1,.161,'x');
      pipe(root,0x47352a,.024,[-2.73,.05,1.309],[-2.22,.74,1.309],[-1.85,1.095,1.309]);
      break;
    case '11.1.2-zengin':
      flange(r.rig,0,.424,0,.18,'y');
      for(const x of [-.28,.28])for(const d of sides){
        hoop(r.rig,ink,x,.29,d*.31,.139,.011);
        const hub=group(r.rig,x,.29,d*.366);
        if(d<0)hub.rotation.y=Math.PI;
        flange(hub,0,0,0,.108);
      }
      grain(r.groundMat,.71,3);
      break;
    case '11.1.2-destek':
      cyl(root,steel,0,2.729,0,.189,.121);
      repeat(5,i=>hoop(root,copper,0,2.7+i*.031,0,.193,.018,'y'));
      flange(root,0,.196,0,.348,'y');
      for(const d of sides)for(const y of [.33,2.46])cyl(root,brass,d*.86,y,0,.097,.135);
      break;
    case '11.1.3-zengin':
      for(const x of [-.258,.258])for(const d of sides){
        const axle=group(r.launcher,x,.084,d*.261);
        axle.name='rollingWheel';
        if(d<0)axle.rotation.y=Math.PI;
        cyl(axle,rubber,0,0,0,.084,.078,'z',.084,64);
        flange(axle,0,0,.043,.062);
      }
      repeat(4,i=>hoop(r.pivot,brass,.136+i*.074,0,0,.088,.013,'x'));
      studs(r.launcher,-.18,.19,.27,5,.09);
      break;
    case '11.1.4-destek':
      grain(r.surfMat,.46,5);
      for(const y of [.132,.41])hoop(r.crate.group,steel,0,y,0,.353,.021,'y');
      hoop(r.crate.group,brass,.393,.303,0,.068,.017);
      flange(r.crate.group,0,.56,0,.242,'y');
      break;
    case '11.1.5-asansor':
      box(r.cabin,finish(0x85b8ca,.33),0,1.08,-.752,2,2.088,.038);
      for(const d of sides){
        box(root,steel,d*1.102,2.139,-.574,.064,4.206,.093);
        for(const y of [.19,1.967])flange(r.cabin,d*1.041,y,-.51,.088);
        cyl(r.cabin,steel,d*.939,1.08,0,.028,1.43,'z');
      }
      flange(r.hoistWheel,0,0,.063,.215);
      break;
    case '11.1.10':
      car(r.car,0x205aca,true);
      for(const d of sides){
        repeat(7,i=>box(r.bankGroup,steel,d*1.247,.211,i*.591-1.773,.041,.283,.052));
        box(r.bankGroup,enamel,1.247*d,.304,0,.054,.12,4.18);
      }
      break;
    case '11.1.10-yatay':
      car(r.car.group,r.car.paintMat,false,r.car.taillightMat);grain(r.asphalt.material,.72);
      for(const radius of [.862,1.14])hoop(r.track,enamel,0,.012,0,radius,.007,'y');
      break;
    case '11.2.3':
      repeat(12,i=>hoop(r.cage,copper,0,0,0,1,.007).rotation.y=(i+.5)*Math.PI/12);
      repeat(10,i=>{const y=(i-4.5)*.19;hoop(r.cage,steel,0,y,0,Math.sqrt(1-y*y),.008,'y');});
      for(const d of sides)cyl(r.cage,brass,0,d,0,.112,.067);
      flange(r.cage,0,0,1,.085);
      break;
    case '11.2.11-zengin':
      for(const d of sides){
        hoop(r.head,copper,0,.023,d*.143,.198,.023,'y');
        box(r.head,rubber,d*.056,.119,0,.046,.137,.22);
      }
      repeat(7,i=>hoop(r.head,ink,0,.19+.043*i,0,.047,.012,'y'));
      flange(r.target,0,.057,0,.263,'y');
      break;
    case '11.2.13-iletim':
      for(const d of sides)for(const z of [-.36,.36]){
        repeat(4,i=>cyl(root,0x477c82,d*.95,1.854+.038*i,z,.086,.026,'y',.046));
        cyl(root,brass,d*.95,1.996,z,.037,.058);
        pipe(root,steel,.016,[d*.95,.14,z*.71],[d*.95,1.14,z*.43],[d*.95,1.94,z*.11]);
      }
      break;
    case '11.3.7':
      for(const d of sides){
        const x=d*3.068;
        flange(root,x,r.axis,0,.804,'x');
        repeat(5,i=>hoop(root,i===4?brass:ink,x-d*i*.063,r.axis,0,.815,.024,'x'));
      }
      for(const d of sides)cyl(root,steel,0,r.axis-.586,d*.587,.024,5.75,'x');
      break;
    case '11.3.10-goz': {
      // Posterior hemisphere faces the cut plane. All tissue layers inherit
      // axial length, while the anterior lens stays on the fixed optical axis.
      const shell=r.sclera;
      shell.material.side=shop.T.DoubleSide;
      shell.material.color.setHex(0xffeee0);
      shell.material.opacity=.81;
      r.eyeOutline.material=finish(enamel);
      r.retina.material.color.setHex(0xa54e36);
      r.retina.material.emissiveIntensity=.12;
      const point=(a,b)=>[.906*Math.cos(a)*Math.cos(b),.906*Math.sin(a),-.906*Math.cos(a)*Math.sin(b)];
      for(const d of sides){
        for(let j=1;j<=8;j++){
          const a=d*j*.164,b=.14+.085*j;
          pipe(shell,j%2?0xa7483d:0x713f39,.008,
            point(0,.086),point(a*.43,b*.43),point(a*.73,b*.84),point(a,b));
        }
        ellipsoid(r.eyeGrp,0x296965,-.847,d*.335,0,.045,.152,.137);
      }
      hoop(shell,0xb36b49,0,0,.006,.908,.022);
      ellipsoid(r.eyeGrp,finish(0x99e9ff,.21),-.896,0,0,.222,.446,.448);
      break;
    }
    case '11.3.10-zengin':
      for(const [g,radius,d] of [[r.l1,.642,-1],[r.l2,.419,1]]){
        repeat(6,i=>hoop(g,i===0?brass:ink,d*(.044+i*.031),0,0,radius,.021,'x'));
        flange(g,d*.215,0,0,radius,'x');
      }
      box(r.slide,steel,0,1.086,0,.395,.043,.69);
      studs(r.slide,-.124,1.089,.356,3,.124);
      break;
    case '12.1.4-zengin':{
      const shell=finish(0xb4edff,.48);
      for(const d of sides){
        for(let i=0;i<12;i++)box(r.rocket,ink,d*.05,.38+i*.055,.25,i%3?.033:.076,.006,.012);
      }
      cyl(r.rocket,ink,0,.074,0,.075,.075,'y',.091);
      repeat(3,i=>hoop(r.rocket,steel,0,.055+i*.021,0,.087,.006,'y'));
      for(const h of [.221,.263,.308,1.108,1.155,1.204])hoop(r.rocket,shell,0,h,0,.272,.013,'y');
      flange(r.rocket,0,.12,0,.135,'y');
      const drops=repeat(25,(i,a)=>ellipsoid(r.plume,shell,.145*Math.cos(a),0,.145*Math.sin(a),.009,.019,.009));
      return st=>drops.forEach((p,i)=>p.position.y=.48-((i*.618+(st.t||0)*3)%1));
    }
    case '12.2.6-zengin':
      for(const [v,ev] of [[r.ev,true],[r.ice,false]]){
        const g=v.car.group;
        car(g,v.car.paintMat,false,null,ev);
        if(ev){
          rack(g,-.295,.153,.365,12,.054,.048,.109,.113,aqua);
          pipe(g,copper,.017,[-.34,.18,.403],[-.469,.173,.414],[-.539,.24,.387]);
        }else{
          repeat(4,i=>cyl(g,copper,.252+i*.064,.245,.332,.031,.116));
          pipe(g,steel,.024,[.338,.224,.377],[.21,.114,.345],[-.191,.103,.356],[-.649,.107,.29]);
        }
      }
      break;
    case '12.4.2-destek':
      for(const z of [-.825,.825]){
        cyl(r.gateCap,ink,0,0,z,.084,.316,'x');
        flange(r.gateCap,.162,0,z,.077,'x');
      }
      repeat(9,i=>box(r.gateCap,i%2?ink:brass,0,.041,(i-4)*.195,.206,.023,.104));

      break;
    case '12.4.3':
      for(const d of sides){
        box(d<0?r.doorL:r.doorR,steel,-d*.336,.019,.103,.044,.52,.052);
        box(r.street,steel,-.29,.055,d*.79,2.32,.11,.104);
      }
      rack(r.street,-1.332,.031,0,12,.194,.185,.062,1.47,0x686e77);
      rack(r.street,-.556,2.134,0,11,.054,.023,.077,.355);
      break;
    case '12.4.4':
      for(const d of sides){
        pipe(root,steel,.029,[d*.534,.649,.18],[d*.519,.797,.167],[d*.144,.875,0],[d*.113,1.277,0]);
        cyl(root,brass,d*.536,.655,.181,.076,.055);
      }
      hoop(root,steel,0,1.015,0,.283,.022,'y');
      break;
    case '12.4.6':
      repeat(15,(i,a)=>{
        const g=group(root,0,1.17,0);g.rotation.z=a;
        box(g,i%3?steel:copper,1.098,0,-.466,.142,.407,.281);
        box(g,ink,1.114,0,-.31,.109,.312,.044);
        box(g,brass,1.11,0,-.277,.053,.221,.033);
      });
      break;
    case '12.4.8':
      repeat(13,(_,a)=>{
        const g=group(r.tokamakGrp);g.rotation.y=a;
        hoop(g,copper,1.053,1.08,0,.371,.059).scale.y=1.31;
        hoop(g,steel,1.053,1.08,.056,.371,.024).scale.y=1.31;
        box(g,ink,1.239,.49,0,.227,.38,.16);
      });
      for(const d of sides){
        cyl(r.fissionGrp,steel,d*.793,1.07,-.47,.067,1.664);
        repeat(7,i=>hoop(r.fissionGrp,copper,d*.793,.445+i*.199,-.47,.093,.022,'y'));
      }
      break;
  }
}
