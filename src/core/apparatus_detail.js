// Parts stay in their parent's local coordinates, so inspection, motion and
// section views all use the existing datum and simulation state.
function workshop(vp,root) {
  const T=vp.THREE;
  const materials=new Map();
  function mount(geometry,finish,x,y,z){
    if(finish?.isMaterial) materials.set(finish,finish);
    if(!materials.has(finish)) materials.set(finish,typeof finish==='string'?vp.pbr(finish):
      vp.track(new T.MeshStandardMaterial({color:finish,roughness:.34,metalness:.26})));
    const mesh=new T.Mesh(vp.track(geometry),materials.get(finish));
    mesh.position.set(x,y,z);
    root.add(mesh);
    return mesh;
  }
  const box=(m,x,y,z,w,h,d)=>mount(new T.BoxGeometry(w,h,d),m,x,y,z);
  const rim=(m,x,y,z,r,t)=>mount(new T.TorusGeometry(r,t,8,48),m,x,y,z);
  const profile=(m,path,depth,z)=>{
    const shape=new T.Shape(path.map(([x,y])=>new T.Vector2(x,y)));
    shape.closePath();
    return mount(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),m,0,0,z);
  };
  return {T,box,rim,profile,mount};
}

export function windTunnelWing(vp,wing) {
  const {profile,rim}=workshop(vp,wing);
  // Cambered section, rounded leading edge and a sharp trailing edge.
  const upper=[],lower=[];
  for(let i=0;i<=48;i++){
    const u=.5-.5*Math.cos(Math.PI*i/48);
    const thickness=1.52*(.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1036*u**4);
    const camber=.29*u*(1-u)-.025;
    upper.push([1.94*u-.73,camber+thickness]);
    lower.push([1.94*u-.73,camber-thickness]);
  }
  const section=upper.concat(lower.reverse().slice(1,-1));
  profile(0x12658a,section,2.18,-1.09);
  for(const end of [-1.118,1.09])profile('brass',section,.028,end);
  for(const x of [-.44,.08,.55])rim('darkSteel',x,.012,1.12,.032,.012);
}

export function rocketShell(vp,rocket){
  const {rim,profile,box}=workshop(vp,rocket);
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3;
    profile(0xe33523,[[.26,.13],[.49,.04],[.49,.18],[.27,.6]],.038,-.019).rotation.y=a;
    profile(0xfaf3d3,[[.36,.09],[.405,.073],[.405,.34],[.36,.427]],.04,-.02).rotation.y=a;
  }
  for(const h of [.185,.26,1.19,1.26])rim('darkSteel',0,h,0,.28,.018).rotation.x=Math.PI/2;
  for(let i=0;i<11;i++)box('darkSteel',0,.35+i*.075,.282,i%5===0?.116:.054,.012,.011);
}

export function monochordBody(vp,root){
  const {rim,box,mount,T}=workshop(vp,root);
  for(const h of [.057,.508])box('brass',-.35,h,.63,5.06,.024,.017);
  for(const x of [-2.22,-.35,1.52]){
    mount(new T.CylinderGeometry(.149,.149,.015,32),'darkSteel',x,.28,.63).rotation.x=Math.PI/2;
    rim('brass',x,.28,.641,.149,.018);
    for(const k of [-1,0,1])box('steel',x+.057*k,.28,.647,.012,k?.26:.31,.012);
  }
  for(const r of [.34,.375])rim('brass',-.35,.563,0,r,.009).rotation.x=Math.PI/2;
  box('darkSteel',2.38,.35,-.092,.09,.7,.08);
  box('steel',2.38,.05,0,.36,.1,.46);
  for(const x of [-2.79,2.09])box('darkSteel',x,.28,0,.051,.58,1.267);
}

export function trackKerbs(vp,track){
  const {T,mount}=workshop(vp,track);
  const delta=Math.PI/24;
  for(const [a,color] of [[0,0xf4f2df],[1,0xdf382c]]){
    const positions=[];
    for(let i=a;i<48;i+=2)for(const r of [.835,1.126]){
      for(const [t,radius] of [[i,r],[i+1,r],[i+1,r+.038],[i,r],[i+1,r+.038],[i,r+.038]])
        positions.push(radius*Math.cos(t*delta),.014,radius*Math.sin(t*delta));
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.computeVertexNormals();
    mount(geo,color,0,0,0);
  }
}

export function gridBuildings(vp,root,lit){
  const {box,T,mount}=workshop(vp,root);
  for(const x of [2.74,3.02])box('darkSteel',x,.25,.565,.028,.50,.026);
  const roof=0x694537, plaster=0xccbdac;
  box(plaster,3.15,.459,0,1.15,.918,1.05);
  for(let i=0;i<10;i++){
    const half=.649-i*.054;
    const tile=new T.CylinderGeometry((half-.062)*Math.SQRT2,half*Math.SQRT2,.054,4);
    mount(tile,i%3===0?0x89523e:roof,3.15,.966+i*.049,0).rotation.y=Math.PI/4;
  }
  box(roof,3.15,1.439,0,.251,.045,.251);
  for(const d of [-1,1]){
    box('darkSteel',3.15,.907,d*.61,1.298,.054,.059);
    box('steel',3.15+d*.551,.447,.557,.028,.893,.032);
    for(let j=0;j<3;j++)box('darkSteel',3.75,.422+j*.145,d*.251,.054,.009,.293);
    for(const z of [-.28,.28]){
      mount(new T.CylinderGeometry(.146,.15,.066,32),0xb34f38,-3.26,1.451,z);
      mount(new T.CylinderGeometry(.118,.118,.008,32),0x172029,-3.26,1.569,z);
    }
    for(let j=0;j<9;j++)box('darkSteel',d*2.05+(j-4)*.057,.424,.347,.018,.536,.065);
  }
  for(let j=0;j<9;j++)box(0xb9aa9c,3.15,.083+j*.092,0,1.163,.009,1.062);
  for(let j=0;j<13;j++)box(0x7d4e39,3.419,1.16+j*.024,-.22,.19,.022,.19);
  box('darkSteel',3.419,1.481,-.22,.223,.045,.223);
  box('darkSteel',3.419,1.513,-.22,.147,.029,.147);
  for(let j=0;j<16;j++)box('steel',-3.603+j*.067,.227,.557,.018,.348,.018);
  box('darkSteel',2.88,.5,.57,.36,.042,.18);
  box('steel',2.88,.028,.634,.43,.055,.214);
  box('darkSteel',3.32,.54,.567,.026,.36,.024);
  box('darkSteel',3.32,.54,.567,.38,.026,.024);
  for(const h of [.351,.725])box('darkSteel',3.32,h,.57,.446,.032,.062);
  box('darkSteel',3.15,.91,0,1.25,.062,1.16);
  for(const z of [-.25,.25]){
    mount(new T.BoxGeometry(.025,.294,.26),lit,3.73,.57,z);
    box('darkSteel',3.75,.57,z,.026,.29,.024);
  }
  for(const x of [-3.64,-2.56])box('steel',x,.48,.547,.06,.96,.062);
  for(let i=0;i<5;i++)box('steel',-3.34+i*.12,.56,.587,.018,.27,.022);
  for(let i=0;i<6;i++)box('steel',-2.512,.23+i*.091,0,.043,.028,.84);
  box('steel',-3.1,.958,0,1.21,.043,1.16);
}

export function inclinedRail(vp,ramp,carriage){
  const {box,rim}=workshop(vp,ramp);
  for(const z of [-.697,.697]){
    box('steel',0,.02,z,4.21,.093,.036);
    for(const x of [-1.64,1.64])rim('brass',x,0,z*1.04,.071,.02);
  }
  const cart=workshop(vp,carriage);
  cart.box('darkSteel',0,.213,0,.616,.032,.594);
  cart.box('brass',0,.235,0,.318,.014,.315);
  for(const x of [-.221,.221])cart.rim('steel',x,0,.328,.046,.017);
}

export function brickSection(vp,brick) {
  const {box}=workshop(vp,brick);
  // Stagger the mortar joints on the cut edge, retaining the solver's layer thickness.
  for(let row=0;row<10;row++){
    const y=-.9225+row*.205;
    if(row<9)box(0xcbb69d,0,y+.1025,.828,.721,.015,.008);
    for(const x of row%2===0?[0]:[-.18,.18])
      box(0xcbb69d,x,y,.828,.013,.205,.008);
  }
  for(const x of [-.21,0,.21])for(const z of [-.58,-.29,0,.29,.58])
    box(0x5e2e22,x,1.026,z,.139,.006,.204);
}

export function timingSupports(vp,root,wide){
  const {box,mount,T}=workshop(vp,root);
  for(const side of [-1,1]){
    const x=side*(wide?2.67:1.08);
    box('darkSteel',x,.04,-.89,.33,.08,.28);
    mount(new T.CylinderGeometry(.032,.042,.89,18),'steel',x,.5,-.89);
    mount(new T.CylinderGeometry(.062,.071,.105,20),'brass',x,.124,-.89);
    box('brass',x,.93,-.88,.124,.121,.135);
  }
}

export function photoGate(vp,left,right,obstacle){
  for(const panel of [left,right]){
    const {box}=workshop(vp,panel);
    for(const d of [-1,1]){
      box('steel',.455*d,0,0,.04,1.74,.113);
      box('darkSteel',0,.85*d,0,.957,.05,.116);
      box(0x20acbf,0,.19+d*.048,.055,.905,.023,.005);
    }
    box('steel',panel===left?.36:-.36,.01,.081,.042,.33,.053);
  }
  const {box}=workshop(vp,obstacle);
  for(const d of [-1,1]){
    box('darkSteel',0,.45*d,0,.409,.065,.41);
    box('steel',0,.37*d,0,.406,.025,.406);
  }
}
