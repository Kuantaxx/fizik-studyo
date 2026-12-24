import {fabrication,steel,ink,rubber,enamel,sides,repeat} from './studio_fabrication.js';
import {objectTools} from './studio_objects.js';

export function scanner(vp,g,gantryMat,detectorMat){
  const {box,cyl,hoop,spun,mesh,shell,group,ellipsoid,glaze}=objectTools(fabrication(vp));
  const body=group(g,0,1.25,0);
  spun(body,gantryMat,0,0,0,[
    [.81,-.38],[.84,-.44],[.94,-.48],[1.14,-.48],[1.2,-.45],[1.235,-.395],
    [1.247,-.30],[1.247,.23],[1.236,.327],[1.205,.386],[1.15,.423],[1.08,.44],
    [.953,.44],[.909,.427],[.864,.387],[.818,.30],[.797,.197],[.797,-.305],[.81,-.38]
  ],'z',112);
  hoop(body,0x537585,0,0,.15,.8,.008);
  hoop(body,0x526b78,0,0,-.285,1.244,.008);
  hoop(body,detectorMat,0,0,.395,.88,.012);
  hoop(body,0x97b7be,0,0,.437,.943,.009);
  // The longer magnet tunnel extends behind the section used for the field display.
  const extension=group(body);
  spun(extension,gantryMat,0,0,0,[[.81,-.41],[.81,-1.04],[.86,-1.13],[1.13,-1.13],[1.2,-1.08],[1.23,-1],[1.23,-.427],[1.17,-.371],[.81,-.41]],'z',96);
  box(g,0x4a5967,0,.049,-.06,1.91,.098,.893);
  for(const d of sides){
    mesh(g,gantryMat,shell([[.082,.32,.396],[.14,.346,.402],[.43,.354,.397],[.72,.34,.314],[1,.29,.28]],.28),d*.621,0,-.033);
    const panel=group(body,d*1.059,.034,.438);
    panel.rotation.y=.13*d;
    box(panel,ink,0,0,0,.193,.37,.045);
    box(panel,0x276681,0,.092,.025,.157,.101,.008);
    repeat(4,i=>box(panel,0xb7ebfe,-.05+i*.031,.071+i*.008,.031,.02,.018+i*.014,.004));
    for(const x of [-.046,.046])for(const y of [-.113,-.027]){
      cyl(panel,y<-.08&&x<0?0xae432c:0xb7cbd1,x,y,.029,.028,.016,'z');
    }
    repeat(9,i=>box(body,ink,d*1.231,(i-4)*.029,-.071,.016,.011,.254));
    box(g,steel,d*.358,.569,.267,.052,.067,2.77);
    box(g,0x5d808e,d*.361,.623,.267,.033,.027,2.762);
  }
  box(body,ink,0,1.064,.44,.422,.147,.03);
  box(body,detectorMat,0,1.067,.456,.294,.019,.003);
  // Cantilevered sliding cradle, telescopic stand and translucent test phantom.
  box(g,ink,0,.036,1.079,.723,.072,1.125);
  mesh(g,gantryMat,shell([[.071,.32,.48],[.16,.321,.474],[.205,.275,.422],[.354,.261,.39]],.26),0,0,1.079);
  box(g,steel,0,.42,1.08,.456,.224,.608);
  box(g,ink,0,.528,1.08,.72,.112,1.09);
  box(g,gantryMat,0,.661,.267,.782,.077,2.811);
  box(g,0x517588,0,.726,.267,.668,.063,2.73);
  for(const d of sides)ellipsoid(g,0x6a92a0,d*.291,.786,.089,.078,.099,.722);
  const phantom=group(g,0,1.114,.108);
  spun(phantom,glaze(0x9ddfe4,.34),0,0,0,[[0,-.628],[.322,-.628],[.35,-.611],[.361,-.571],[.361,.571],[.35,.611],[.322,.628],[0,.628]],'z',72);
  for(const d of sides){
    hoop(phantom,0xb2cbd0,0,0,d*.6,.35,.012);
    hoop(phantom,0x6d95a1,0,0,d*.611,.31,.006);
  }
  repeat(8,(_,a)=>cyl(phantom,glaze(0x56889f,.36),.244*Math.sin(a),.244*Math.cos(a),0,.041,1.213,'z'));
  return extension;
}

export function transducer(vp,parent,x,y,z,scale){
  const {group,mesh,shell,hoop,spun,box}=objectTools(fabrication(vp));
  const g=group(parent,x,y,z);
  g.scale.setScalar(scale);
  const profile=[
    [.045,.311,.134],[.06,.346,.145],[.091,.361,.159],[.172,.362,.167],
    [.212,.349,.165],[.266,.306,.158],[.329,.209,.138],[.387,.17,.117],
    [.48,.16,.115],[.58,.148,.11],[.63,.122,.096],[.656,.081,.078],[.659,0,0]];
  mesh(g,enamel,shell(profile,.52));
  mesh(g,0x304954,shell([[0,0,0],[0,.301,.126],[.012,.322,.14],[.045,.326,.142],[.062,.344,.148]],.42));
  mesh(g,0x087f88,shell([[.085,.366,.163],[.112,.367,.166]],.51));
  for(const d of sides){
    box(g,0xb0c4c8,0,.423,.116*d,.173,.169,.018);
    repeat(5,i=>box(g,0x88a2a7,0,.371+i*.026,.129*d,.139,.009,.011));
  }
  spun(g,rubber,0,0,0,[[.05,.63],[.079,.664],[.071,.697],[.044,.842],[.033,.844]]);
  repeat(6,i=>hoop(g,ink,0,.68+i*.024,0,.072-i*.005,.006,'y'));
}

export function echoBench(vp,root,targetMat){
  const {box,pipe,shell}=objectTools(fabrication(vp));
  transducer(vp,root,-.45,2.154,0,1);
  pipe(root,rubber,.037,[-.45,2.986,0],[-.523,3.159,-.05],[-1.087,3.229,-.27],[-1.842,2.706,-.45],[-1.834,.242,-.437],[-1.606,.112,-.447]);
  box(root,ink,-.45,.055,0,2.453,.11,1.593);
  box(root,0x658796,-.45,.121,0,2.373,.036,1.542);
  // Rectangular tissue interface fits inside the transparent tank at all depths.
  const target=new vp.THREE.Mesh(shell([[-.067,0,0],[-.066,1.044,.602],[-.045,1.092,.646],[.047,1.092,.646],[.06,1.056,.614],[.06,0,0]],.24),targetMat);
  for(const d of sides)box(target,steel,d*1.082,0,0,.036,.13,1.32);
  box(root,0xe4e9eb,1.88,1.12,-.063,1.59,2.167,.205);
  box(root,ink,1.88,.068,-.053,1.64,.136,.594);
  for(const d of sides)for(let i=0;i<11;i++)box(root,ink,1.88+d*.792,.73+i*.088,-.064,.014,.028,.128);
  return target;
}

export function radarDish(vp,dish){
  const {spun,hoop,pipe,cyl}=objectTools(fabrication(vp));
  const profile=[];
  for(let i=0;i<=24;i++)profile.push([i*.019,.001*i*i*.36-.163]);
  spun(dish,0xabc2cd,0,0,0,profile,'x',72);
  hoop(dish,steel,.044,0,0,.456,.012,'x');
  repeat(4,(_,a)=>{
    pipe(dish,ink,.009,[.036,.446*Math.sin(a),.446*Math.cos(a)],[.35,0,0]);
  });
  cyl(dish,ink,-.223,0,0,.117,.171,'x');
  spun(dish,steel,0,0,0,[[.081,.223],[.08,.235],[.038,.314],[.039,.333],[.057,.336],[.057,.41],[0,.41]],'x');
}
