// Profiles are in the piece's own frame, so the simulation remains the
// sole owner of its trajectory, rotation, scale and visibility.
import {fabrication,steel,brass,ink,enamel,copper,rubber,sides,repeat} from './studio_fabrication.js';

export function objectTools(shop){
  const {T,track,mesh,group,box,cyl,hoop,finish}=shop;
  const sections=new Map();
  function turn(profile,n=56){
    const key=[n,...profile].join();
    if(!sections.has(key))sections.set(key,track(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n)));
    return sections.get(key);
  }
  function spun(p,m,x,y,z,profile,axis='y',n){
    const part=mesh(p,m,turn(profile,n),x,y,z);
    if(axis==='z')part.rotation.x=Math.PI/2;
    if(axis==='x')part.rotation.z=-Math.PI/2;
    return part;
  }
  // Interpolate rounded rectangular sections, allowing the centre line to
  // sweep fore and aft. Each tuple gives height, half widths and centre X.
  function shell(profile,power=.38){
    const v=[],uv=[],faces=[],n=48;
    const curve=x=>Math.sign(x)*Math.abs(x)**power;
    profile.forEach(([y,w,d,x=0],j)=>{
      for(let i=0;i<n;i++){
        const a=i*Math.PI*2/n;
        v.push(x+curve(Math.sin(a))*w,y,curve(Math.cos(a))*d);
        uv.push(i/n,j/(profile.length-1));
        if(j){
          const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
          faces.push(a,b,b+n,a,b+n,a+n);
        }
      }
    });
    const g=track(new T.BufferGeometry());
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(faces);g.computeVertexNormals();return g;
  }
  function glaze(color,opacity=.56){
    const m=finish(color,opacity);
    m.metalness=.35;m.roughness=.09;m.envMapIntensity=1.53;
    return m;
  }
  function dial(g,x,y,z,r,tint=ink){
    const p=group(g,x,y,z);
    p.scale.setScalar(r);
    spun(p,steel,0,0,0,[[0,-.2],[.93,-.2],[1,-.13],[.994,.1],[.91,.17],[.77,.14],[.736,.05],[0,.05]],'z');
    cyl(p,tint,0,0,.08,.79,.098,'z');
    hoop(p,rubber,0,0,.127,.746,.024);
    repeat(12,(_,a)=>box(p,enamel,.64*Math.sin(a),.64*Math.cos(a),.14,.047,.121,.015).rotation.z=-a);
    cyl(p,steel,0,0,.22,.49,.19,'z',.441,20);
    box(p,ink,0,.246,.324,.083,.33,.016);
  }
  function rim(g,x,y,z,r,axis='z'){
    const h=group(g,x,y,z);
    h.scale.setScalar(r);
    if(axis==='x')h.rotation.y=Math.PI/2;
    if(axis==='y')h.rotation.x=-Math.PI/2;
    spun(h,steel,0,0,0,[[.83,-.13],[.98,-.13],[1,-.096],[1,.018],[.952,.056],[.835,.056],[.805,.024],[.805,-.08],[.83,-.13]],'z');
    hoop(h,rubber,0,0,.011,.799,.022);
    repeat(6,(_,a)=>cyl(h,ink,.902*Math.cos(a),.902*Math.sin(a),.058,.033,.02,'z',.035,6));
    return h;
  }
  return {...shop,turn,spun,shell,glaze,dial,rim};
}

export function gondolaBody(vp,g){
  const {mesh,box,pipe,shell,glaze,cyl}=objectTools(fabrication(vp));
  mesh(g,0x075783,shell([[-.398,0,0],[-.395,.292,.186],[-.368,.353,.231],[-.31,.401,.255],[-.24,.424,.27],[-.17,.432,.272],[-.16,0,0]]));
  mesh(g,glaze(0x23516a,.72),shell([[-.175,.429,.269],[-.075,.437,.276],[.042,.426,.272],[.107,.409,.263]],.32));
  mesh(g,enamel,shell([[.09,0,0],[.091,.413,.267],[.109,.445,.288],[.14,.438,.279],[.162,.344,.216],[.164,0,0]]));
  mesh(g,rubber,shell([[-.428,0,0],[-.423,.311,.211],[-.385,.337,.229],[-.38,0,0]]));
  mesh(g,steel,shell([[-.357,.373,.241],[-.349,.392,.257],[-.339,.391,.254],[-.331,.376,.247]]));
  mesh(g,ink,shell([[.08,.419,.271],[.088,.425,.273],[.099,.418,.271]]));
  for(const d of sides){
    for(const x of [-.182,.182]){
      pipe(g,rubber,.006,[x,.089,.267*d],[x,-.066,.278*d],[x,-.211,.273*d],[x,-.333,.25*d]);
      box(g,steel,x,-.229,.279*d,.026,.093,.008);
    }
    for(const z of [-.153,.153]){
      pipe(g,ink,.009,[.404*d,.101,z],[.435*d,-.056,z],[.425*d,-.169,z]);
      cyl(g,steel,.394*d,-.284,z,.019,.022,'x');
    }
    box(g,0xffab1a,0,-.207,.269*d,.757,.031,.011);
    box(g,ink,0,-.164,d*.273,.75,.022,.009);
    for(const x of [-.324,-.114,.114,.324]){
      pipe(g,ink,.012,[x*.95,.108,d*.251],[x,-.05,d*.271],[x,-.166,d*.265]);
    }
    box(g,ink,d*.273,-.122,0,.092,.042,.358);
    box(g,0x285b6e,d*.316,-.055,0,.028,.144,.355).rotation.z=-d*.12;
    cyl(g,steel,d*.221,-.092,0,.009,.374,'z');
    for(const z of [-.174,.174])cyl(g,steel,d*.217,-.13,z,.009,.082);
    box(g,ink,d*.422,-.032,0,.018,.265,.025);
  }
}

export function surveyHull(vp,parent,coat){
  const {spun,shell,mesh,box,hoop,cyl,glaze}=objectTools(fabrication(vp));
  const hull=spun(parent,coat,0,0,0,[[0,-1.014],[.083,-1.014],[.106,-.94],[.17,-.846],[.259,-.72],[.304,-.594],[.32,-.45],[.324,-.21],[.324,.39],[.32,.547],[.304,.639],[.268,.721],[.198,.806],[.121,.856],[.052,.879],[0,.88]],'x',72);
  hull.name='Pressure hull';
  mesh(parent,coat,shell([[.256,.23,.103,.103],[.38,.194,.096,.129],[.525,.147,.077,.141],[.554,.124,.063,.146],[.556,0,0,.146]],.71));
  for(const d of sides){
    box(parent,ink,.146,.48,d*.082,.222,.054,.012);
    for(const x of [.087,.146,.205])box(parent,glaze(0x42647b,.91),x,.481,d*.09,.045,.037,.005);
    cyl(parent,rubber,-.074,-.285,d*.173,.025,.99,'x');
    for(const x of [-.36,.31])hoop(parent,steel,x,-.28,d*.178,.029,.007,'x');
  }
}

export function flightBody(vp,plane,jet){
  const {mesh,shell,pipe,glaze}=objectTools(fabrication(vp));
  const g=mesh(plane,enamel,shell([[-.54,0,0],[-.488,.014,.017],[-.357,.026,.028],[-.15,.046,.049],[.042,.08,.079],[.21,.077,.081],[.34,.061,.062],[.47,.028,.039],[.535,.012,.016],[.54,0,0]],.93));
  g.rotation.z=-Math.PI/2;
  mesh(plane,glaze(0x1b4055,.94),shell([[.042,.163,.063,.221],[.064,.149,.062,.227],[.097,.104,.052,.229],[.112,.072,.035,.248],[.121,0,0,.249]],.68));
  for(const d of sides){
    pipe(plane,ink,.004,[.092,.073,.041*d],[.175,.109,.029*d],[.249,.121,0]);
    pipe(plane,jet?0xb94216:0x147b93,.006,[-.431,0,d*.022],[-.12,-.02,d*.052],[.101,-.026,d*.076],[.36,-.013,d*.057]);
  }
}

export function carTrim(shop,g,coat,cutaway,electric=false){
  const {box,cyl,pipe,ellipsoid,shell,mesh}=objectTools(shop);
  // Sectioned spoiler and inset air ducts follow the taper of the bumper.
  mesh(g,ink,shell([[.066,.008,.129,.471],[.07,.031,.163,.468],[.077,.039,.176,.466],[.081,.026,.157,.469],[.082,0,0,.468]]));
  for(const d of sides){
    const duct=mesh(g,rubber,shell([[.078,.003,.026],[.086,.009,.039],[.115,.008,.027],[.125,.004,.017],[.126,0,0]]),.478,.001,d*.144);
    duct.rotation.y=d*.49;
    for(const h of [.089,.099,.109]){
      pipe(g,steel,.0016,[.496,h,d*.12],[.488,h,d*.148],[.477,h,d*.169]);
    }
    pipe(g,coat,.004,[.47,.15,d*.08],[.363,.198,d*.085],[.245,.213,d*.102],[.206,.215,d*.117]);
    pipe(g,ink,.003,[-.41,.184,d*.177],[-.288,.203,d*.188],[-.17,.199,d*.191],[.135,.197,d*.188],[.307,.194,d*.195]);
    if(!cutaway){
      pipe(g,steel,.0025,[-.313,.238,d*.164],[-.192,.314,d*.144],[-.051,.329,d*.129],[.078,.308,d*.14],[.195,.228,d*.163]);
      const wiper=pipe(g,rubber,.0024,[.209,.221,d*.124],[.195,.238,d*.078],[.194,.241,d*.018]);
      wiper.castShadow=false;
    }
  }
  if(!cutaway){
    for(const d of sides){
      // Side glazing, door shut lines and separate mirror shells.
      pipe(g,ink,.0017,[-.045,.214,d*.183],[-.041,.155,d*.198],[-.039,.081,d*.201]);
      pipe(g,steel,.0032,[.116,.215,d*.171],[.128,.224,d*.209],[.151,.231,d*.218]);
      ellipsoid(g,ink,.129,.221,d*.215,.037,.013,.022);
      ellipsoid(g,steel,.1,.223,d*.216,.008,.012,.018);
      box(g,0x790e16,-.481,.127,d*.156,.014,.014,.053);
      if(electric){
        box(g,0x325667,-.483,.088,d*.115,.014,.012,.081);
      }else{
        cyl(g,ink,-.488,.089,d*.116,.019,.038,'x');
        cyl(g,steel,-.501,.089,d*.116,.016,.023,'x');
        cyl(g,rubber,-.513,.089,d*.116,.013,.003,'x');
      }
    }
    box(g,ink,-.484,.133,0,.02,.036,.112);
    box(g,enamel,-.496,.134,0,.008,.028,.092);
    pipe(g,coat,.006,[-.442,.202,-.165],[-.439,.208,-.123],[-.439,.211,0],[-.439,.208,.123],[-.442,.202,.165]);
  }else{
    for(const d of sides){
      box(g,ink,-.06,.184,d*.116,.11,.023,.079);
      box(g,0x415565,-.106,.227,d*.116,.019,.097,.078).rotation.z=.18;
      box(g,0x344552,-.126,.294,d*.116,.026,.035,.053);
    }
  }
}

// Build each assembly only once. Meshes that the solver scales or colours
// keep their original identity, including the transparent optical parts.
export function sculptObjects(code,r,shop,root){
  const {turn,spun,shell,glaze,mesh,group,box,cyl,pipe,hoop,ellipsoid,rim,dial}=objectTools(shop);
  switch(code){
    case '9.2.5':
      for(const p of r.parts){
        p.material.roughness=.21;
        p.material.metalness=.37;
        p.material.envMapIntensity=1.45;
      }
      break;
    case '9.2.6-destek':{
      const g=r.model.runner;
      spun(g,ink,0,0,0,[[.096,-.107],[.141,-.081],[.154,-.042],[.154,.012],[.138,.048],[.127,.061],[.11,.086],[.077,.086]]);
      rim(g,0,0,.15,.064);
      ellipsoid(g,glaze(0x1970a5,.94),0,0,.153,.047,.047,.018);
      repeat(8,(_,a)=>box(g,enamel,.141*Math.cos(a),.007,.141*Math.sin(a),.032,.022,.026).rotation.y=-a);
      break;
    }
    case '9.3.7-kanat':{
      const g=r.roofGrp;
      box(g,0x342c24,0,.519,.811,.484,.927,.045);
      box(g,0x734732,0,.496,.839,.41,.87,.036);
      for(const d of sides){
        for(const y of [.313,.741])box(g,y>.5?glaze(0x185777,.95):0x513320,d*.09,y,.859,.149,.296,.018);
        box(g,steel,.515*d,.42,.87,.515,.035,.14);
        pipe(g,0x5e6872,.029,[d*.926,1.33,.826],[d*.926,1.1,.832],[d*.926,.188,.832],[d*.926,.114,.947]);
      }
      cyl(g,brass,.144,.504,.89,.022,.078,'z');
      break;
    }
    case '9.4.1-genlesme':{
      const {bar,lake,clampPost}=r.model;
      repeat(7,i=>{
        const x=-1.42+i*.36;
        spun(bar,ink,x,.535,0,[[.067,-.061],[.115,-.061],[.115,-.025],[.098,-.011],[.098,.044],[.105,.052],[.106,.078],[.077,.078]]);
        hoop(bar,copper,x,.564,0,.098,.008,'y');
      });
      dial(clampPost,0,.744,.325,.102);
      box(lake,enamel,1.754,1.22,.938,.097,1.61,.022);
      repeat(29,i=>box(lake,ink,1.734,.46+i*1.52/28,.955,i%4?.042:.079,.007,.007));
      cyl(lake,glaze(0xcce9f1,.26),1.66,1.233,.94,.052,1.59);
      break;
    }
    case '9.4.6':
      for(const d of sides){
        const g=(d<0?r.hot:r.cold).group;
        rim(g,0,-.369,.79,.146);
        spun(g,d<0?copper:steel,0,-.369,.79,[[.063,-.103],[.112,-.09],[.112,.024],[.091,.042],[.077,.073],[.077,.126],[.066,.14],[.062,.107]],'z');
        pipe(g,rubber,.061,[0,-.369,.883],[.023*d,-.41,.976],[.326*d,-.6,.966],[.368*d,-.64,.714]);
      }
      break;
    case '10.1.2':
      mesh(r.carA,0x344555,shell([[.368,.18,.14,-.094],[.436,.175,.139,-.094],[.474,.154,.128,-.094],[.477,0,0,-.094]]));
      box(r.carA,ink,-.107,.419,.142,.205,.063,.013);
      repeat(5,i=>box(r.carA,i<4?0x42e9c6:0xee8f34,-.187+.039*i,.42,.151,.024,.032,.006));
      cyl(r.carA,steel,.111,.413,0,.034,.255,'x');
      break;
    case '10.2.1-destek':
      for(const d of sides){
        spun(r.model.body,ink,.422*d,.24,0,[[.026,-.106],[.06,-.098],[.076,-.041],[.076,.041],[.06,.098],[.026,.106]],'x');
        box(r.model.body,steel,0,.176,d*.283,.337,.123,.026);
        box(r.model.body,ink,0,.176,d*.299,.291,.099,.011);
        repeat(5,i=>box(r.model.body,brass,(i-2)*.052,.176,d*.31,.023,.075,.01).rotation.z=-.22);
      }
      break;
    case '10.2.5-zengin':
      for(const g of r.pods){
        spun(g,enamel,0,0,0,[[.109,-.081],[.145,-.081],[.155,-.06],[.151,.036],[.111,.116],[.076,.136],[.062,.136]]);
        repeat(16,(_,a)=>{
          const fin=group(g);fin.rotation.y=a;
          box(fin,steel,.141,.048,0,.019,.115,.012).rotation.z=.46;
        });
        hoop(g,steel,0,-.074,0,.139,.01,'y');
      }
      break;
    case '10.3.6':
    case '10.3.7':
      dial(root,1.05,1.24,.652,.108);
      if(r.drumRotor){
        spun(root,steel,1.05,.62,.615,[[.341,-.039],[.419,-.042],[.439,-.015],[.432,.023],[.408,.046],[.365,.047],[.339,.018],[.34,-.039]],'z');
        box(root,ink,1.452,.62,.663,.078,.194,.04);
      }else{
        box(root,rubber,1.045,.945,.588,1.41,.018,.043);
        box(root,0x547080,1.578,1.254,.592,.199,.088,.028);
      }
      break;
    case '10.4.7':
      for(const d of sides){
        rim(r.drum,0,d*.214,0,.186,'y');
        cyl(r.drum,brass,0,d*.218,0,.059,.041);
        hoop(r.drum,ink,0,d*.193,0,.18,.008,'y');
      }
      break;
    case '11.1.2-zengin':
      r.cup.geometry=turn([[0,-.052],[.109,-.052],[.123,-.048],[.132,-.022],[.157,.029],[.159,.045],[.152,.052],[.138,.049],[.117,.012],[.076,-.014],[0,-.021]]);
      hoop(r.cup,ink,0,.027,0,.155,.006,'y');
      break;
    case '11.1.2-destek':
      spun(root,ink,0,2.69,0,[[.121,-.048],[.177,-.048],[.212,-.033],[.214,.001],[.17,.022],[.155,.021]]);
      spun(root,rubber,0,.203,0,[[.196,-.045],[.37,-.042],[.367,.009],[.345,.031],[.266,.034],[.232,.017],[.196,.012]]);
      break;
    case '11.1.3-zengin':
      spun(r.pivot,ink,.45,0,0,[[.074,-.077],[.094,-.076],[.107,-.055],[.11,.036],[.101,.056],[.082,.068],[.074,.054],[.074,-.077]],'x');
      repeat(4,i=>hoop(r.pivot,steel,.417+i*.016,0,0,.109,.004,'x'));
      break;
    case '11.1.4-destek':
      spun(r.crate.group,ink,0,0,0,[[.334,.01],[.349,.016],[.362,.034],[.361,.082],[.351,.091],[.343,.092]]);
      repeat(20,(_,a)=>box(r.crate.group,steel,.349*Math.cos(a),.273,.349*Math.sin(a),.012,.178,.026).rotation.y=-a);
      break;
    case '11.1.5-asansor':
      for(const d of sides){
        box(r.cabin,ink,d*.844,1.08,-.717,.168,.763,.059);
        repeat(5,i=>cyl(r.cabin,i===3?brass:steel,d*.844,.834+i*.119,-.681,.037,.03,'z'));
        pipe(r.cabin,steel,.028,[d*.935,.841,-.61],[d*.878,.841,-.6],[d*.878,.841,.58],[d*.935,.841,.61]);
      }
      break;
    case '11.1.10-kepler':{
      const {satellite,globe}=r.model;
      ellipsoid(globe,glaze(0x64bdff,.115),0,0,0,.151);
      box(satellite,ink,0,0,0,.086,.083,.089);
      repeat(5,i=>hoop(satellite,copper,0,-.031+i*.013,0,.051,.002,'y'));
      for(const d of sides){
        box(satellite,0x133463,0,.012,d*.152,.096,.006,.129);
        repeat(6,i=>box(satellite,steel,0,.016,d*(.092+i*.024),.096,.001,.001));
        for(const s of sides)box(satellite,steel,.023*s,.016,d*.152,.001,.001,.129);
      }
      spun(satellite,enamel,0,.061,0,[[0,0],[.015,0],[.017,.023],[.039,.029],[.052,.046],[.05,.049],[.028,.04],[0,.036]]);
      cyl(satellite,ink,0,.115,0,.004,.035);
      for(const d of sides){
        box(satellite,steel,d*.051,.007,0,.005,.009,.437);
        box(satellite,steel,0,.007,d*.151,.006,.003,.127);
      }
      break;
    }
    case '11.2.2-zengin':
      for(const {g,plate,side} of r.model.plates){
        repeat(4,i=>spun(g,enamel,0,.548+i*.064,0,[[.062,-.018],[.097,-.018],[.113,-.006],[.106,.004],[.073,.023],[.062,.023]]));
        for(const d of sides){
          box(plate,steel,side*.049,.574*d,0,.028,.038,1.257);
          for(const z of [-.548,.548])cyl(plate,brass,side*.079,.574*d,z,.038,.04,'x',.038,6);
        }
      }
      break;
    case '11.2.3':
      spun(r.innerProbe,steel,0,0,0,[[.058,-.241],[.089,-.24],[.093,-.214],[.112,-.171],[.158,-.096],[.156,-.063],[.14,-.059],[.096,-.168]]);
      hoop(r.innerProbe,ink,0,-.124,0,.144,.011,'y');
      for(const d of sides)rim(r.cage,0,d*1.016,0,.139,'y');
      break;
    case '11.2.11-zengin':
      spun(r.head,rubber,0,0,0,[[.377,-.056],[.413,-.058],[.445,-.043],[.451,.003],[.443,.051],[.419,.067],[.382,.066],[.369,.041],[.369,-.032],[.377,-.056]]);
      hoop(r.head,steel,0,.014,0,.452,.007,'y');
      repeat(6,(_,a)=>cyl(r.head,steel,.397*Math.sin(a),.067,.397*Math.cos(a),.013,.005,'y',.014,6));
      break;
    case '11.2.13-iletim':
      for(const d of sides){
        for(const z of [-.36,.36]){
          spun(root,steel,d*.95,1.792,z,[[.021,-.071],[.052,-.06],[.059,-.018],[.064,.012],[.052,.068],[.021,.068]]);
          pipe(root,steel,.014,[.95*d,1.789,z],[.95*d,1.624,z*.78],[.95*d,1.47,0]);
        }
        for(const s of sides)for(let i=0;i<4;i++){
          const y=.173+i*.335;
          pipe(root,steel,.011,[d*.95,y,s*(.254-i*.035)],[d*.95,y+.163,0],[d*.95,y+.335,-s*(.219-i*.035)]);
        }
      }
      break;
    case '11.3.7':
      spun(r.source,ink,.235,0,0,[[.083,-.083],[.149,-.078],[.155,-.047],[.152,.015],[.143,.08],[.114,.099],[.089,.099],[.083,-.083]],'x');
      rim(r.source,.321,0,0,.135,'x');
      break;
    case '11.3.10-goz':{
      // Front view of the iris. The pupil is a true aperture.
      const iris=group(r.eyeGrp,-.884,0,0);
      spun(iris,0x205451,0,0,0,[[.183,-.009],[.267,-.022],[.394,-.006],[.429,.019],[.41,.028],[.193,.018],[.183,-.009]],'x');
      repeat(52,(i,a)=>{
        const g=group(iris);g.rotation.x=a;
        pipe(g,[0x577757,0x478880,0x266762,0x416357][i%4],.005,
          [-.012,.19+.012*Math.cos(i),0],[-.025,.268,.013*Math.sin(i)],[-.019,.344,-.013],[-.007,.388,0]);
      });
      hoop(iris,0x293626,-.008,0,0,.19,.012,'x');
      break;
    }
    case '11.3.10-zengin':
      for(const [g,R,d] of [[r.l1,.642,-1],[r.l2,.419,1]]){
        const mount=group(g);mount.rotation.z=-d*Math.PI/2;
        spun(mount,ink,0,0,0,[[R-.023,.017],[R+.029,.012],[R+.048,.033],[R+.042,.11],[R+.029,.123],[R+.029,.186],[R,.224],[R-.025,.224],[R-.023,.017]]);
        repeat(32,(_,a)=>cyl(mount,steel,(R+.044)*Math.sin(a),.071,(R+.044)*Math.cos(a),.008,.07));
        hoop(mount,brass,0,.189,0,R+.028,.008,'y');
      }
      break;
    case '12.1.4-zengin':
      r.nose.geometry=turn([[0,-.24],[.271,-.24],[.279,-.231],[.278,-.176],[.266,-.109],[.246,-.038],[.215,.031],[.178,.088],[.131,.149],[.084,.196],[.039,.23],[.019,.239],[0,.24]]);
      hoop(r.nose,enamel,0,-.168,0,.277,.008,'y');
      break;
    case '12.4.2-destek':
      for(const d of sides){
        spun(r.gateCap,brass,0,0,.825*d,[[.071,-.186],[.085,-.175],[.097,-.146],[.097,.146],[.085,.175],[.071,.186],[.071,-.186]],'x');
        box(r.gateCap,ink,0,.079,d*.382,.257,.031,.704);
        repeat(5,i=>box(r.gateCap,0xe9a82e,0,.098,d*(.104+i*.14),.211,.01,.062).rotation.y=.32);
      }
      break;
    case '12.4.3':
      mesh(r.lamp,steel,shell([[.019,.327,.195],[.028,.362,.219],[.063,.361,.217],[.089,.307,.179],[.09,0,0]]));
      for(const d of sides){
        box(r.lamp,ink,0,.004,d*.204,.672,.051,.021);
        pipe(d<0?r.doorL:r.doorR,steel,.016,[-d*.266,-.166,.069],[-d*.266,-.148,.166],[-d*.266,.148,.166],[-d*.266,.166,.069]);
      }
      break;
    case '12.4.6':
      for(const radius of [.98,1.197]){
        hoop(root,steel,0,1.17,-.339,radius,.019);
        hoop(root,copper,0,1.17,-.601,radius,.016);
      }
      repeat(15,(_,a)=>{
        const g=group(root,0,1.17,0);g.rotation.z=a;
        pipe(g,0x276379,.016,[1.12,.074,-.264],[1.19,.105,-.222],[1.208,.14,-.356],[1.201,.089,-.591]);
      });
      break;
    case '12.4.8':
      for(const d of sides){
        for(let i=0;i<4;i++)hoop(r.tokamakGrp,copper,0,1.08+d*(.391+.028*i),0,.526,.011,'y');
        rim(r.fissionGrp,d*.793,1.864,-.47,.121,'y');
      }
      spun(r.tokamakGrp,steel,0,1.08,0,[[.298,-.829],[.505,-.817],[.542,-.709],[.54,-.466],[.489,-.37],[.481,.37],[.54,.466],[.54,.528],[.472,.549],[.299,.549],[.298,-.829]]);
      break;
  }
}

// Dorsal contour, forked tail and translucent flank leave the bladder exposed.
export function surveyFish(vp,g){
  const {shell,mesh,glaze,pipe,ellipsoid,hoop}=objectTools(fabrication(vp));
  const skin=glaze(0x308d8d,.45),fin=glaze(0x237f79,.66);
  mesh(g,skin,shell([[-.89,.078,.046],[-.711,.116,.078],[-.512,.219,.158,-.021],[-.287,.319,.212,-.039],[.048,.361,.259,-.018],[.315,.323,.231],[.525,.257,.19],[.685,.153,.13,.026],[.811,.066,.053,.064],[.835,0,0,.067]],.94)).rotation.z=-Math.PI/2;
  for(const d of sides){
    mesh(g,fin,shell([[0,.084,.024,-.899],[.098,.148,.024,-.932],[.212,.109,.017,-1.033],[.319,.038,.008,-1.129],[.347,0,0,-1.153]],.93)).scale.y=d;
    for(let j=0;j<6;j++)pipe(g,0x1f685b,.005,[-.801,0,0],[-.953,d*(.04+j*.02),.025],[-1.126,d*(.12+j*.037),.009]);
    pipe(g,0x1b5a54,.011,[.469,.203,.128*d],[.386,.034,.224*d],[.398,-.139,.197*d],[.469,-.232,.069*d]);
    pipe(g,0x30625e,.008,[.831,-.065,0],[.773,-.085,.092*d],[.681,-.093,.135*d]);
    ellipsoid(g,0x13262c,.565,.065,.176*d,.058,.058,.021);
    hoop(g,brass,.565,.065,.192*d,.044,.007);
    ellipsoid(g,enamel,.579,.084,.198*d,.011);
    ellipsoid(g,fin,.256,-.14,.212*d,.157,.057,.015).rotation.z=.59;
  }
  mesh(g,fin,shell([[.255,.281,.051,-.14],[.381,.18,.024,-.112],[.48,.089,.011,-.009],[.536,0,0,.067]],.87));
  for(let i=0;i<7;i++)pipe(g,0x245c59,.005,[-.342+i*.066,.29,.015],[-.273+i*.055,.354,.021],[-.19+i*.041,.391+.021*i,.008]);
}
