import {objectTools} from './studio_objects.js';
import {steel,brass,copper,rubber,enamel,ink,sides,repeat} from './studio_fabrication.js';

// Separate transparent parts from the opaque housing. Keep the local origin
// of every solver-owned mesh, including the rotating drum and optical axes.
export function modelAssemblies(code,r,shop,root){
  const {T,track,finish,mesh,group,shell,spun,box,hoop,pipe,cyl,ellipsoid,glaze,grain}=objectTools(shop);
  function socket(g,x,y,z,R,metal=steel){
    const p=group(g,x,y,z);
    p.scale.setScalar(R);
    spun(p,metal,0,0,0,[[.47,-.16],[.89,-.16],[1,-.05],[.97,.17],[.81,.29],[.627,.26],[.56,.11],[.47,-.16]],'z');
    cyl(p,rubber,0,0,.035,.59,.237,'z');
    cyl(p,brass,0,0,.137,.358,.146,'z',.328,6);
    cyl(p,ink,0,0,.217,.198,.019,'z',.193,6);
    return p;
  }
  switch(code){
    case '9.2.5':
      for(const p of r.parts){
        // The coloured interior still follows the selected interaction.
        p.material.roughness=.28;
        p.material.metalness=.13;
        grain(p.material,.21,2);
        ellipsoid(p,glaze(0xd6f5ff,.14),0,0,0,1.009);
      }
      break;
    case '9.2.6-destek':{
      const g=r.model.runner;
      spun(g,brass,0,.094,0,[[.05,-.03],[.09,-.015],[.085,.011],[.063,.019],[.052,.039],[.047,.039]]);
      // Waved marker sewn around the pole.
      const v=[],tri=[];
      for(let i=0;i<=24;i++){
        const u=i/24;
        for(const y of [.152,.249])v.push(.035+u*.171,y+.009*Math.sin(5*u),.027*Math.sin(7*u));
        const j=2*i;
        if(i)tri.push(j-2,j,j+1,j-2,j+1,j-1);
      }
      const flag=track(new T.BufferGeometry());
      flag.setAttribute('position',new T.Float32BufferAttribute(v,3));
      flag.setIndex(tri);flag.computeVertexNormals();mesh(g,0xe75c39,flag);
      ellipsoid(g,brass,0,.245,0,.048,.027,.048);
      break;
    }
    case '9.2.7':{
      const g=r.cabin;
      for(const d of sides){
        socket(g,d*.147,.483+d*.014,.126,.041);
        pipe(g,steel,.012,[d*.026,.161,.047],[d*.039,.207,.053],[d*.135,.417,.061]);
        box(g,rubber,d*.145,.161,0,.139,.02,.291);
        box(g,steel,d*.145,.183,0,.108,.023,.253);
        for(const z of [-.091,.091])cyl(g,ink,d*.145,.197,z,.016,.011,'y',.016,6);
      }
      break;
    }
    case '9.3.5-zengin':
      spun(r.subGroup,ink,-1.047,0,0,[[.224,-.071],[.247,-.073],[.261,-.058],[.266,.051],[.258,.092],[.227,.093],[.224,-.071]],'x');
      for(const d of sides){
        const port=group(r.subGroup,.785,.015,d*.143);
        port.rotation.y=d*.53;
        spun(port,steel,0,0,0,[[.049,-.109],[.075,-.104],[.067,.025],[.06,.041],[.049,.042],[.049,-.109]],'x');
        ellipsoid(port,glaze(0x19314a,.93),.035,0,0,.025,.052,.052);
        pipe(r.subGroup,steel,.011,[-.565,-.238,d*.167],[-.54,-.331,d*.17],[-.36,-.362,d*.17],[.354,-.362,d*.17],[.47,-.333,d*.17],[.482,-.232,d*.17]);
      }
      break;
    case '9.3.7-kanat':{
      const h=r.roofGrp;
      const roof=group(r.roofCap);roof.rotation.y=-Math.PI/4;
      for(const d of sides){
        for(const x of [-.207,.207])box(h,enamel,.513*d+x,.655,.824,.047,.526,.056);
        box(h,enamel,.513*d,.906,.825,.455,.047,.056);
        box(h,0x44423b,0,.05,d*.765,1.763,.09,.065);
        box(h,0x43494e,0,1.118,d*.931,1.93,.071,.085);
        box(h,0x545958,d*.92,1.118,0,.079,.071,1.849);
        pipe(roof,0x944123,.028,[0,.357,0],[.479*d,0,.479],[.98*d,-.36,.98]);
        pipe(roof,0x944123,.028,[0,.357,0],[.479*d,0,-.479],[.98*d,-.36,-.98]);
        for(const z of [-.43,.43]){
          box(h,ink,d*.879,.651,z,.038,.576,.492);
          box(h,glaze(0x234859,.94),d*.903,.651,z,.012,.502,.437);
          box(h,enamel,d*.912,.651,z,.024,.527,.022);
          box(h,enamel,d*.913,.697,z,.024,.029,.462);
          box(h,steel,d*.915,.377,z,.105,.052,.529);
        }
      }
      // Pressure taps follow the same profile as the wind tunnel section.
      for(const u of [.025,.082,.19,.34,.5,.68,.81,.93]){
        const y=.29*u*(1-u)-.025+1.52*(.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1036*u**4);
        const x=1.94*u-.73;
        cyl(r.wingGrp,steel,x,y,0,.023,.006);
        cyl(r.wingGrp,ink,x,y+.004,0,.012,.004);
      }
      break;
    }
    case '9.4.1-genlesme':{
      const {bar,lake}=r.model;
      cyl(bar,copper,-.34,.482,.096,.034,2.64,'x');
      repeat(7,i=>{
        const x=-1.42+i*.36;
        spun(bar,brass,x,.571,0,[[.038,-.037],[.091,-.025],[.095,.006],[.103,.027],[.091,.042],[.062,.05],[.043,.04],[.038,-.037]]);
        socket(bar,x,.497,.122,.044,brass);
        repeat(8,(_,a)=>cyl(bar,ink,x+.076*Math.cos(a),.617,.076*Math.sin(a),.009,.009,'y',.009,8));
      });
      for(const h of [.607,1.884])hoop(lake,steel,1.66,h,.94,.058,.009,'y');
      break;
    }
    case '9.4.6':
      for(const d of sides){
        const g=(d<0?r.hot:r.cold).group;
        spun(g,steel,0,.5,.809,[[.033,-.102],[.097,-.095],[.099,.012],[.071,.033],[.054,.067],[.032,.068],[.033,-.102]],'z');
        for(const y of [-.611,.609])box(g,ink,d*.267,y,.728,.345,.025,.073);
        for(const y of [-.538,.538])socket(g,d*.405,y,.756,.044);
        pipe(g,steel,.014,[d*.132,-.565,.773],[d*.105,-.481,.778],[d*.109,.516,.781],[d*.131,.581,.757]);
      }
      break;
    case '10.1.2':
    case '10.2.1-destek':
    case '11.1.2-zengin':{
      // Extruded chassis rails with a recessed channel and two axle blocks.
      const [cart,y,width,z]=code==='10.1.2'?[r.carA,.294,.662,.19]:
        code==='10.2.1-destek'?[r.model.body,.291,.859,.266]:[r.rig,.391,.845,.321];
      for(const d of sides){
        const side=group(cart,0,y,d*z);
        if(d<0)side.rotation.y=Math.PI;
        mesh(side,steel,shell([[-.041,width*.45,.019],[-.037,width*.49,.029],[-.028,width*.5,.032],[.031,width*.5,.032],[.042,width*.477,.024],[.042,0,0]]));
        box(side,ink,0,0,.032,width*.876,.044,.008);
        box(side,0x426173,0,-.01,.036,width*.698,.009,.005);
        for(const x of [-.399,.399])socket(side,x*width,0,.039,.032);
      }
      if(code==='10.1.2'){
        spun(cart,brass,.225,.413,0,[[.022,-.106],[.049,-.099],[.043,-.061],[.052,-.01],[.047,.024],[.022,.032]],'x');
      }else if(code==='10.2.1-destek'){
        for(const d of sides)pipe(cart,steel,.014,[.342*d,.235,-.102],[.495*d,.222,-.068],[.512*d,.213,.057],[.342*d,.237,.11]);
      }else{
        spun(r.cup,steel,0,0,0,[[.097,-.048],[.132,-.048],[.136,-.039],[.147,.007],[.129,.005],[.097,-.048]]);
      }
      break;
    }
    case '10.3.4-zengin':
      for(const a of [r.a1,r.a2,r.a3,r.ax])for(const d of sides){
        const end=group(a);end.rotation.x=d<0?Math.PI:0;
        spun(end,copper,0,.269,0,[[.018,-.026],[.074,-.03],[.08,-.01],[.067,.016],[.032,.033],[.02,.068],[.018,.068]]);
        hoop(end,steel,0,.302,0,.032,.007,'y');
      }
      break;
    case '10.3.6':
    case '10.3.7':{
      r.chassis.geometry=shell([[-.68,0,0],[-.68,.682,.526],[-.66,.713,.561],[-.606,.725,.574],[.585,.725,.574],[.652,.712,.565],[.676,.681,.542],[.676,0,0]],.108);
      box(root,enamel,1.05,1.395,0,1.464,.045,1.168);
      for(const d of sides){
        box(root,ink,1.05+d*.658,.076,0,.079,.073,1.024);
        for(const y of [.409,.616,.823])box(root,steel,1.05+.725*d,y,-.043,.012,.052,.768);
        for(const y of [.168,1.392])socket(root,-1.5+d*.666,y,.523,.029);
      }
      if(r.drumRotor){
        // Keep the rotor and its vanes ahead of the cabinet front, behind glass.
        r.drumRotor.position.z=.585;
        spun(r.drumRotor,steel,0,0,0,[[.087,.012],[.166,.015],[.268,.018],[.307,.032],[.317,.058],[.336,.059],[.345,0],[.087,0],[.087,.012]],'z');
        repeat(24,(i,a)=>{
          const rad=i%2?.256:.217;
          cyl(r.drumRotor,rubber,rad*Math.cos(a),rad*Math.sin(a),.02,.014,.008,'z',.014,10);
        });
        socket(r.drumRotor,0,0,.029,.067);
        box(root,0x27303a,.653,1.239,.608,.39,.174,.022);
        box(root,steel,.653,1.251,.621,.358,.108,.018);
        box(root,ink,.653,1.207,.63,.278,.027,.011);
        repeat(4,i=>cyl(root,steel,1.346+.092*i,1.156,.607,.022,.021,'z'));
      }else{
        for(const x of [.69,1.05,1.41])for(const d of sides)cyl(root,rubber,x+d*.043,.326,.761,.022,.013,'z');
        for(const y of [.635,1.108])box(root,steel,1.05,y,.598,1.213,.028,.052);
        for(const d of sides)box(root,ink,1.05+d*.607,.851,.599,.027,.452,.054);
        for(const y of [.681,1.024])hoop(root,copper,-1.05,y,.36,.087,.016,'y');
      }
      break;
    }
    case '11.1.2-destek':
      spun(root,steel,0,.19,0,[[.204,-.08],[.337,-.08],[.365,-.061],[.357,-.034],[.27,-.011],[.205,-.011]]);
      for(const d of sides){
        pipe(root,rubber,.015,[.185*d,2.76,0],[.29*d,2.848,0],[.71*d,2.84,0],[.856*d,2.722,0]);
        for(const y of [.33,2.46])socket(root,d*.86,y,.097,.052);
      }
      break;
    case '11.1.3-zengin':
      spun(r.pivot,steel,.22,0,0,[[.07,-.163],[.112,-.145],[.11,-.111],[.088,-.102],[.081,.102],[.105,.11],[.103,.141],[.078,.148],[.07,-.163]],'x');
      pipe(r.pivot,rubber,.013,[.063,.077,0],[.081,.131,0],[.274,.128,0],[.333,.081,0]);
      socket(r.pivot,.024,0,.129,.076,brass);
      break;
    case '11.1.4-destek':
      spun(r.crate.group,0x19334f,0,0,0,[[.311,.064],[.361,.102],[.361,.126],[.342,.149],[.343,.394],[.365,.403],[.363,.447],[.322,.481],[.299,.482]]);
      for(const d of sides){
        pipe(r.crate.group,steel,.017,[d*.266,.452,-.113],[d*.32,.524,-.124],[d*.33,.524,.124],[d*.266,.452,.113]);
        socket(r.crate.group,d*.126,.26,.338,.036);
      }
      break;
    case '11.1.5-asansor':{
      const g=r.cabin;
      for(const d of sides){
        box(g,ink,d*.884,2.053,0,.093,.046,1.318);
        box(g,enamel,d*.884,2.027,0,.063,.012,1.237);
        for(const z of [-.625,.626])box(g,steel,d*.989,1.072,z,.071,2.036,.061);
        box(g,steel,d*.503,.131,-.683,.981,.091,.057);
        for(const y of [.309,1.864])socket(g,d*.871,y,-.698,.039);
        box(g,steel,d*.347,1.08,-.719,.018,2.009,.022);
      }
      box(g,rubber,0,1.872,-.682,.426,.132,.051);
      repeat(8,i=>box(g,steel,(i-3.5)*.044,1.872,-.651,.012,.076,.009));
      pipe(g,steel,.024,[-.697,.854,-.719],[-.641,.854,-.607],[.641,.854,-.607],[.697,.854,-.719]);
      break;
    }
    case '11.2.2-zengin':
      for(const {plate,side} of r.model.plates){
        const lug=group(plate);lug.rotation.z=-side*Math.PI/2;
        spun(lug,enamel,0,0,0,[[.05,.026],[.164,.032],[.182,.048],[.17,.07],[.094,.079],[.073,.174],[.054,.179]]);
        for(let i=0;i<3;i++)hoop(lug,steel,0,.083+i*.029,0,.09-i*.007,.009,'y');
        cyl(lug,brass,0,.192,0,.071,.051,'y',.071,6);
        for(const z of [-.617,.617])box(plate,steel,side*.049,0,z,.03,1.171,.036);
      }
      break;
    case '11.2.3':
      for(const d of sides){
        const pin=group(r.cage,0,d*1.017,0);
        if(d<0)pin.rotation.x=Math.PI;
        spun(pin,copper,0,0,0,[[0,-.04],[.107,-.04],[.117,.012],[.089,.038],[.061,.044],[.046,.119],[0,.128]]);
        hoop(pin,ink,0,.052,0,.064,.009,'y');
      }
      hoop(r.cage,brass,0,.018,0,1.018,.009,'y');
      hoop(r.cage,brass,0,-.018,0,1.018,.009,'y');
      repeat(12,(_,a)=>{
        const g=group(r.cage);g.rotation.y=a;
        box(g,copper,1.014,0,0,.019,.079,.042);
        cyl(g,steel,1.029,0,0,.016,.017,'x',.016,6);
      });
      break;
    case '11.2.11-zengin':
      for(const d of sides){
        const fork=group(r.head);fork.rotation.y=d*Math.PI/2;
        socket(fork,0,.128,.081,.058);
        for(const s of sides)pipe(r.head,ink,.022,[.077*d,.043,.079*s],[d*.205,.041,.212*s],[d*.319,.035,.246*s]);
        pipe(r.head,0x442c22,.011,[d*.343,.027,0],[d*.227,.071,.024],[d*.124,.115,.082],[d*.042,.226,.015]);
      }
      break;
    case '11.3.7':
      for(const d of sides){
        const end=group(root,d*3.068,r.axis,0);end.rotation.z=-d*Math.PI/2;
        spun(end,steel,0,0,0,[[.782,-.292],[.841,-.292],[.844,-.265],[.827,-.229],[.827,-.07],[.848,-.052],[.852,-.027],[.774,-.016],[.782,-.292]],'y',80);
        repeat(16,(_,a)=>{
          const g=group(end);g.rotation.y=a;
          box(g,rubber,.832,-.152,0,.012,.123,.064);
        });
      }
      ellipsoid(r.source,glaze(0x157290,.47),.32,0,0,.019,.093,.093);
      break;
    case '11.3.10-goz':
      // Thin ciliary folds outside the projected pupil.
      repeat(32,(i,a)=>{
        const fold=group(r.eyeGrp);fold.rotation.x=a;
        ellipsoid(fold,i%3?0x73372e:0x914634,-.765,.48,0,.071,.113,.027).rotation.z=-.45;
        pipe(fold,finish(0xffe7d4,.59),.004,[-.787,.452,0],[-.744,.387,.007],[-.684,.35,0]);
      });
      break;
    case '11.3.10-zengin':
      for(const [part,d,R] of [[r.l1,-1,.642],[r.l2,1,.419]]){
        const tube=group(part);tube.rotation.z=-d*Math.PI/2;
        spun(tube,rubber,0,0,0,[[R-.033,.204],[R+.01,.21],[R+.021,.23],[R+.027,.273],[R+.047,.311],[R+.037,.327],[R+.011,.327],[R-.031,.268],[R-.033,.204]]);
        for(let j=0;j<4;j++)hoop(tube,0x12191d,0,.222+j*.016,0,R-.023,.006,'y');
        for(const side of sides){
          cyl(tube,steel,side*(R+.066),.124,0,.031,.113,'x');
          cyl(tube,ink,side*(R+.133),.124,0,.059,.05,'x',.055,16);
        }
      }
      break;
    case '12.1.4-zengin':
      spun(r.rocket,ink,0,0,0,[[.032,.015],[.067,.016],[.093,.058],[.092,.114],[.147,.159],[.233,.189],[.259,.218],[.24,.219],[.12,.182],[.032,.115],[.032,.015]]);
      repeat(3,(_,a)=>{
        const fin=group(r.rocket);fin.rotation.y=a;
        pipe(fin,steel,.009,[.277,.516,0],[.288,.391,0],[.312,.22,0],[.382,.085,0]);
        box(fin,rubber,.28,.308,0,.043,.254,.069);
        for(const y of [.239,.389])socket(fin,.285,y,.036,.022);
      });
      break;
    case '12.4.2-destek':
      for(const d of sides){
        socket(r.gateCap,0,0,d*.941,.093,brass).rotation.y=d<0?Math.PI:0;
        for(const s of sides)pipe(r.gateCap,steel,.012,[d*.121,0,s*.107],[d*.139,-.028,s*.235],[d*.136,-.027,s*.704],[d*.117,0,s*.79]);
      }
      break;
    case '12.4.3':
      for(const d of sides){
        const panel=d<0?r.doorL:r.doorR;
        for(const s of sides){
          box(panel,steel,0,.846*s,.067,.945,.045,.045);
          box(panel,ink,.464*s,0,.066,.022,1.73,.028);
          socket(panel,.399*s,.848,.099,.019);
        }
        for(let j=-3;j<=3;j++){
          cyl(r.lamp,r.lamp.material,j*.081,-.031,.079*d,.035,.014);
          ellipsoid(r.lamp,glaze(0xfff5cc,.43),j*.081,-.039,.079*d,.032,.013,.032);
        }
      }
      break;
    case '12.4.4':
      // A small emitting die inside clear encapsulant and a wire bond.
      r.dome.geometry=shell([[-.067,0,0],[-.067,.128,.126],[-.052,.136,.133],[.029,.134,.13],[.047,.116,.117],[.048,0,0]]);
      spun(root,steel,0,1.252,0,[[.053,-.351],[.098,-.338],[.096,-.132],[.181,-.087],[.235,-.03],[.265,.076],[.24,.088],[.187,.017],[.144,-.006],[0,-.006]]);
      box(root,steel,.316,1.125,0,.062,.43,.164);
      pipe(root,brass,.009,[.316,1.335,0],[.252,1.455,0],[.104,1.445,0],[.071,1.368,0]);
      box(root,brass,.071,1.371,0,.039,.008,.042);
      break;
    case '12.4.6':
      repeat(15,(_,a)=>{
        const p=group(root,0,1.17,0);p.rotation.z=a;
        for(const d of sides){
          box(p,0x153644,1.096,d*.128,-.268,.159,.086,.044);
          socket(p,1.088,d*.128,-.24,.036,brass);
          pipe(p,copper,.009,[1.156,d*.135,-.24],[1.208,d*.168,-.284],[1.224,d*.173,-.486],[1.173,d*.175,-.541]);
        }
      });
      break;
    case '12.4.8':
      for(const x of [-.36,0,.36]){
        spun(r.rod,steel,x,.627,0,[[.056,-.147],[.083,-.117],[.084,-.067],[.099,.054],[.083,.123],[.067,.137],[.056,.137]]);
        cyl(r.rod,ink,x,.767,0,.068,.055,'y',.068,6);
      }
      for(const d of sides){
        pipe(r.fissionGrp,steel,.038,[d*.795,1.841,-.469],[d*.871,2.06,-.458],[d*1.177,2.086,-.345],[d*1.32,2.058,0]);
        for(const y of [.221,2.282])spun(r.fissionGrp,ink,d*1.32,y,0,[[.04,-.11],[.081,-.108],[.094,-.042],[.084,.032],[.043,.053]]);
      }
      repeat(13,(_,a)=>{
        const g=group(r.tokamakGrp);g.rotation.y=a;
        pipe(g,steel,.027,[1.048,1.59,0],[1.15,1.69,0],[1.39,1.572,0],[1.563,1.162,0],[1.418,.618,0],[1.282,.46,0]);
        box(g,ink,1.47,1.073,0,.139,.207,.233);
        cyl(g,copper,1.548,1.081,0,.078,.083,'x',.086,12);
      });
      break;
  }
}
