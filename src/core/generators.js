import {fabrication,steel,ink,rubber,enamel,copper,sides,repeat} from './studio_fabrication.js';
import {objectTools} from './studio_objects.js';

// Rings of a closed, cambered airfoil. The blade is thick at its bearing,
// then tapers and untwists. The warning bands are part of the same mesh.
function bladeGeometry(T){
  const geo=new T.BufferGeometry(),v=[],faces=[],colors=[],n=32;
  const sections=[
    [.048,.044,0,.86,.63],[.12,.052,0,.79,.57],[.18,.074,.001,.49,.51],
    [.25,.105,.01,.29,.39],[.33,.111,.013,.23,.27],[.51,.089,.004,.19,.19],
    [.73,.063,-.009,.16,.09],[.92,.041,-.016,.14,.052],[.921,.041,-.016,.14,.052],
    [.971,.036,-.018,.14,.035],[.972,.036,-.018,.14,.035],[1.006,.032,-.018,.14,.025],
    [1.007,.032,-.018,.14,.025],[1.049,.026,-.019,.13,.012],[1.056,.002,-.019,.1,0]
  ];
  sections.forEach(([r,chord,sweep,t,twist],i)=>{
    const col=new T.Color(i===8||i===9||i>=12?0xbf3920:0xefeee7);
    repeat(n,(j,a)=>{
      const u=(1-Math.cos(a))/2;
      const h=5*t*(.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1036*u**4);
      const x=(u-.46)*chord,z=(Math.sign(Math.sin(a))*h+.095*u*(1-u))*chord;
      v.push(sweep+x*Math.cos(twist)-z*Math.sin(twist),r,.137+x*Math.sin(twist)+z*Math.cos(twist));
      colors.push(col.r,col.g,col.b);
      if(i){
        const b=(i-1)*n+j,c=(i-1)*n+(j+1)%n;
        faces.push(b,c,b+n,b+n,c,c+n);
      }
    });
  });
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(faces);geo.computeVertexNormals();
  return geo;
}

export function rotor(vp,hub,nacelle){
  const {T,track,mesh,spun,shell,box,hoop,cyl,group}=objectTools(fabrication(vp));
  const blade=track(bladeGeometry(T));
  const paint=track(new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.11,side:T.DoubleSide}));
  mesh(nacelle,enamel,shell([[-.277,.001,.001],[-.276,.093,.082],[-.249,.137,.109],[-.176,.14,.119],[.129,.139,.117],[.191,.121,.107],[.215,.1,.096],[.216,0,0]],.4)).rotation.x=Math.PI/2;
  for(const s of sides){
    repeat(8,i=>box(nacelle,ink,.139*s,0,-.172+i*.017,.004,.108,.007));
    box(nacelle,0x328995,.139*s,-.048,.082,.004,.023,.139);
  }
  cyl(nacelle,steel,0,.153,-.152,.009,.092);
  cyl(nacelle,0xc23720,0,.203,-.152,.019,.023);
  spun(hub,enamel,0,0,0,[[.079,.027],[.101,.061],[.105,.122],[.097,.162],[.074,.214],[.041,.249],[.019,.26],[0,.263]],'z');
  hoop(hub,ink,0,0,.068,.102,.005);
  repeat(3,(_,a)=>{
    const g=group(hub);g.rotation.z=a;
    mesh(g,paint,blade);
    cyl(g,steel,0,.102,.137,.044,.034);
    hoop(g,ink,0,.12,.137,.04,.004,'y');
  });
}

export function photovoltaic(vp,g){
  const {T,track,box,pipe,cyl}=objectTools(fabrication(vp));
  box(g,steel,0,0,0,1.74,.063,1.24);
  const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=840;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#b8c5d1';ctx.fillRect(0,0,1200,840);
  for(let i=0;i<10;i++)for(let j=0;j<7;j++){
    ctx.save();ctx.translate(120*i,120*j);
    const gradient=ctx.createLinearGradient(0,0,120,120);
    gradient.addColorStop(0,'#12365d');gradient.addColorStop(.57,(i*7+j*3)%5?'#1b4079':'#1a487d');gradient.addColorStop(1,'#06142c');
    ctx.fillStyle=gradient;
    ctx.beginPath();ctx.roundRect(1,1,118,118,11);ctx.fill();ctx.clip();
    ctx.fillStyle='#d0e7fe49';for(let k=2;k<120;k+=3)ctx.fillRect(0,k,120,.8);
    ctx.fillStyle='#d0e7fed7';for(let k=12;k<120;k+=24)ctx.fillRect(k,0,1.3,120);
    ctx.restore();
  }
  const map=track(new T.CanvasTexture(canvas));map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const cells=track(new T.MeshPhysicalMaterial({map,roughness:.19,metalness:.28,clearcoat:.8,clearcoatRoughness:.106}));
  const face=new T.Mesh(track(new T.PlaneGeometry(1.696,1.192)),cells);
  face.position.y=.032;face.rotation.x=-Math.PI/2;g.add(face);
  for(const d of sides){
    box(g,ink,.838*d,.034,0,.015,.009,1.204);
    box(g,ink,0,.034,.594*d,1.695,.009,.015);
    box(g,steel,.464*d,-.065,0,.054,.075,1.08);
    cyl(g,steel,.474*d,-.069,.473,.024,.069,'x');
    pipe(g,ink,.014,[.24*d,-.076,0],[.36*d,-.139,.25],[.14*d,-.145,.345],[0,-.089,.135]);
  }
  box(g,ink,0,-.056,0,.472,.083,.213);
}

export function runner(shop,parent,r){
  const {T,mesh,track,spun,hoop,group,cyl}=shop;
  const g=group(parent);g.scale.setScalar(r);
  const vane=new T.Shape();
  vane.moveTo(-.078,.15);vane.bezierCurveTo(-.16,.428,-.093,.764,.269,.929);
  vane.lineTo(.329,.867);vane.bezierCurveTo(.058,.707,-.016,.409,.029,.177);vane.closePath();
  const blade=track(new T.ExtrudeGeometry(vane,{depth:.17,bevelEnabled:true,bevelSize:.012,bevelThickness:.014,bevelSegments:2}));
  repeat(12,(_,a)=>mesh(g,steel,blade).rotation.z=a);
  spun(g,copper,0,0,0,[[0,-.15],[.24,-.15],[.263,.181],[.221,.221],[.191,.241],[.1,.259],[0,.272]],'z');
  hoop(g,steel,0,0,.17,.94,.045);
  cyl(g,ink,0,0,.278,.104,.062,'z',.104,6);
}

export function hydroPlant(vp,g,rotor){
  const shop=objectTools(fabrication(vp)),{box,pipe,spun,hoop,cyl,glaze}=shop;
  runner(shop,rotor,.628);
  box(g,ink,-1.62,.098,0,1.91,.196,1.09);
  box(g,steel,-1.62,.394,-.09,.862,.482,.565);
  spun(g,0x306477,-1.62,.81,0,[[0,-.483],[.364,-.483],[.504,-.31],[.65,-.21],[.716,-.085],[.745,.093],[.721,.24],[.713,.318],[.65,.332],[.646,.183],[0,.181]],'z');
  hoop(g,steel,-1.62,.81,.323,.69,.031);
  repeat(18,(_,a)=>cyl(g,ink,-1.62+.692*Math.cos(a),.81+.692*Math.sin(a),.354,.022,.033,'z',.022,6));
  pipe(g,0x29566e,.14,[-2.446,1.91,-.26],[-2.446,1.395,-.15],[-2.276,1.016,.015],[-2.22,.868,.054]);
  for(const y of [1.48,1.81])cyl(g,steel,-2.446,y,-.26+(1.91-y)*.21,.166,.044);
  cyl(g,glaze(0x2aafdd,.26),-1.62,.81,.448,.644,.018,'z');
}

export function stackPlant(vp,g,fire){
  const {spun,pipe,box,hoop,cyl,grain,finish}=objectTools(fabrication(vp));
  const cast=finish(0x9b9385);grain(cast,.24);
  box(g,ink,-1.61,.089,0,1.86,.178,1.03);
  box(g,cast,-1.625,.567,-.027,1.597,.787,.823);
  for(let i=0;i<36;i++)box(g,0x716b61,-2.398+i*.044,.613,.392,.008,.674,.018);
  for(const x of [-2.01,-1.29]){
    spun(g,cast,x,0,-.115,[[.266,.916],[.225,1.06],[.152,1.187],[.103,2.107],[.096,2.16],[.081,2.16],[.112,1.29]]);
    for(let i=0;i<3;i++)cyl(g,0xad3d28,x,2.08-i*.171,-.115,.107+i*.009,.083,'y',.104+i*.009);
    hoop(g,steel,x,1.31,-.115,.151,.025,'y');
    box(g,ink,x,.479,.419,.54,.364,.069);
    box(g,fire,x,.478,.46,.443,.21,.03);
    repeat(6,i=>box(g,steel,x+(i-2.5)*.074,.478,.483,.016,.228,.017));
    pipe(g,steel,.031,[x+.232,.318,.444],[x+.232,1.019,.468],[x+.212,1.064,.324],[x,1.042,.053]);
  }
}
