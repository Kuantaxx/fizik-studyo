const types = {
  circuit: new Set(['battery','resistor','bulb','switch','ammeter','voltmeter','current','thermistor','ldr','led','fuse','capacitor','rheostat','diode','motor','buzzer']),
  optics: new Set(['laser','laser3','white','convex','concave','mirror_flat','mirror_concave','mirror_convex','prism','blocker','screen','slab','object','aperture','filter']),
  fields: new Set(['charge_pos','charge_neg','magnet','wire','coil','plate']),
  quantum: new Set(['source','tube','furnace','spectrum']),
  nuclear: new Set(['paper','aluminum','lead','concrete'])
};
const flags=new Set(['closed','blown','sensor','thermometer','molecules','showElectric','showMagnetic','thermal','plane']);
const strings={
  fluidKey:['water','oil','glycerin','mercury'], matKey:['cork','wood','ice','brick','aluminum','iron','copper','gold'],
  metal:['sodium','cesium','zinc','platinum'], material:['aluminum','iron','copper','ybco','niobium','silicon','silicon_n','silicon_p','germanium','quartz'],
  filterColor:['red','green','blue'], gas:['hydrogen','helium','neon','sodium','mercury'],
  sourceType:['alpha','beta','gamma']
};
const bounds={
  nextId:[1,1e6], selectedId:[1,1e6], selectedCompId:[1,1e6], selectedWireId:[1,1e6],
  id:[1,1e6], attachedBlockId:[1,1e6], blockAId:[1,1e6], blockBId:[1,1e6],
  x:[-100,1000], y:[-100,620], initX:[0,900], initY:[0,520], w:[20,900], h:[20,520],
  rot:[-360,360], angle:[-360,360], voltage:[-40,40], resistance:[0,500], current:[-100,100], light:[0,100],
  rating:[0.1,10], capacitance:[1,2000], vc:[-50,50], radius:[8,48], ropeLen:[40,420], n:[1,2.5],
  vx:[-100,100],vy:[-100,100],ax:[-1000,1000],ay:[-1000,1000], initVx:[-30,30],initVy:[-30,30],
  mass:[0.05,100],size:[5,160],width:[20,500],mu:[0,1],muFloor:[0,1],restitution:[0,1],k:[1,2000],restLen:[10,650],
  f:[0,1000],halfLen:[10,230],index:[1,2.5],mag:[0,500],freq:[0.1,20],amp:[0,10],phaseDeg:[-360,360],
  len:[20,620],slits:[0,4],slitGap:[10,220],slitWidth:[5,150],waveSpeed:[20,220],
  q:[-100,100],moment:[0,30],temp:[-50,300],fluidTemp:[-50,300],fluidMass:[0.1,220],probeDepth:[0,1],
  fSub:[0,1],fk:[0,300000],weight:[0,1500],volume:[3,30],temperature:[4,8000],amount:[0.05,2],
  wavelength:[180,850],intensity:[0,100],massA:[0.10,1],massB:[0.02,1],tempA:[5,95],tempB:[0,95],power:[200,2400],conductance:[1,90],
  fieldB:[-2.5,2.5],fieldE:[-800,800],accelKv:[0.5,60],halfLife:[1,120],initialNuclei:[50,5000],thicknessMm:[0.1,120],detectorX:[220,860]
};
const arrays={
 circuit:{components:['id','type','x','y','rot','voltage','resistance','current','temp','light','closed','blown','rating','capacitance','vc'],wires:['id','from','to']},
 optics:{elements:['id','type','x','y','angle','f','halfLen','index','filterColor']},
 mechanics:{blocks:['id','x','y','initX','initY','vx','vy','ax','ay','initVx','initVy','mass','size','color','trail'],
  ramps:['id','x','y','width','angle','mu'],springs:['id','x','y','k','restLen','attachedBlockId'],forces:['id','x','y','mag','angle','attachedBlockId'],
  pulleys:['id','x','y','radius','ropeLen','blockAId','blockBId']},
 waves:{sources:['id','x','y','freq','amp','phaseDeg','vx','vy','plane'],barriers:['id','x','y','len','angle','slits','slitGap','slitWidth'],
  zones:['id','x','y','w','h','n']},
 fields:{items:['id','type','x','y','q','angle','moment','current']},
 fluids:{blocks:['id','matKey','x','y','vy','mass','temp','size','fSub','fk','weight']},
 quantum:{elements:['id','type','x','y','wavelength','intensity','metal','voltage','temperature','gas']}, gas:{}, heat:{},
 solidstate:{}, nuclear:{shields:['id','type','x','thicknessMm']}, plasma:{}
};
const optional = new Set(['index','temp','light','current','blown','rating','capacitance','vc','pulleys','zones','vx','vy','initVx','initVy','muFloor','restitution','waveSpeed','showElectric','showMagnetic','probeDepth','thermal','filterColor','plane','gas']);
const integer = new Set(['id','nextId','selectedId','selectedCompId','selectedWireId','attachedBlockId','blockAId','blockBId','slits']);
const fail=()=>{throw new Error('Dosyadaki düzenek alanları geçerli değil.');};
function object(value) {
  if (!value || typeof value!=='object' || Array.isArray(value)) fail();
  return value;
}
function readField(value,key,tab) {
  if (value===undefined && optional.has(key)) return value;
  if (key==='trail') return [];
  if (key==='type') return types[tab].has(value)?value:fail();
  if (key==='color') return typeof value==='string' && /^#[0-9a-f]{6}$/i.test(value)?value:fail();
  if (key==='probe') {
    object(value);
    return {x:readField(value.x,'x',tab), y:readField(value.y,'y',tab), history:[],lastVal:0,intensity:0,ex:0,ey:0,bx:0,by:0,emag:0,bmag:0,angleDeg:0};
  }
  if (key==='from'||key==='to') {
    object(value);
    if (!['a','b'].includes(value.pin)) fail();
    return {compId:readField(value.compId,'id',tab),pin:value.pin};
  }
  if (key==='mode') {
    const modes=tab==='heat'?['heating','exchange','ice','cooling']:['volume','temperature','amount'];
    return modes.includes(value)?value:fail();
  }
  if (key==='particles') {
    const allowed = new Set(['proton','deuteron','alpha','electron','positron','neutron']);
    if (!Array.isArray(value) || value.length > 6 || !value.every(p => allowed.has(p))) fail();
    return [...value];
  }
  if (strings[key]) return strings[key].includes(value)?value:fail();
  if (flags.has(key)) return typeof value==='boolean'?value:fail();
  if (value===null && (key.startsWith('selected')||key==='attachedBlockId'||key==='blockAId'||key==='blockBId')) return null;
  const limit=bounds[key];
  if (!limit || !Number.isFinite(value) || value<limit[0] || value>limit[1] || (integer.has(key)&&!Number.isInteger(value))) fail();
  if (key==='temperature' && (tab==='gas' ? (value<150 || value>1000) : tab==='solidstate' ? (value<4 || value>600) : value<1500)) fail();
  return value;
}

export function validateWorkshopFile(doc, keys, limit=30) {
  object(doc);
  if(doc.version!==1 || !Object.hasOwn(keys,doc.tab)) fail();
  const tab=doc.tab;
  object(doc.setup);
  const ids=new Set();
  const setup={};
  for(const key of keys[tab]) {
    const fields=arrays[tab][key];
    const value=doc.setup[key];
    if (!fields) {
      const read=readField(value,key,tab);
      if(read!==undefined) setup[key]=read;
      continue;
    }
    if (value === undefined && optional.has(key)) { setup[key] = []; continue; }
    if(!Array.isArray(value)||value.length>(key==='wires'?100:limit)) fail();
    setup[key]=value.map(item=>{
      object(item);
      const entry={};
      for(const field of fields) {
        const read=readField(item[field],field,tab);
        if(read!==undefined) entry[field]=read;
      }
      if(ids.has(entry.id)) fail();
      ids.add(entry.id);
      return entry;
    });
  }
  if(tab==='heat') {
    const {mode,massB,tempA,tempB,conductance}=setup;
    if (mode==='exchange' && (massB<0.05 || tempB<5 || conductance<5)) fail();
    if (mode==='ice' && (massB>0.5 || tempB!==0 || conductance<5)) fail();
    if (mode==='cooling' && (tempA<45 || tempB<5 || tempB>45 || conductance>35)) fail();
  }
  if(ids.size && setup.nextId<=Math.max(...ids)) fail();
  if(setup.wires) {
    const parts=new Set(setup.components.map(c=>c.id));
    if(setup.wires.some(w=>!parts.has(w.from.compId)||!parts.has(w.to.compId))) fail();
  }
  if(setup.blocks && tab==='mechanics') {
    const parts=new Set(setup.blocks.map(b=>b.id));
    for(const part of [...setup.springs,...setup.forces]) {
      if(part.attachedBlockId!==null && !parts.has(part.attachedBlockId)) part.attachedBlockId=null;
    }
    for(const pulley of setup.pulleys || []) {
      if(pulley.blockAId!==null && !parts.has(pulley.blockAId)) pulley.blockAId=null;
      if(pulley.blockBId!==null && !parts.has(pulley.blockBId)) pulley.blockBId=null;
    }
  }
  const notes=typeof doc.notes==='string'?doc.notes.slice(0,4000):'';
  const rows=Array.isArray(doc.rows)?doc.rows.slice(0,300).filter(row=>row && Number.isFinite(row.t) && row.t>=0 &&
    Number.isFinite(row.value) && typeof row.label==='string' && typeof row.unit==='string').map(row=>({
      t:row.t,value:row.value,label:row.label.slice(0,80),unit:row.unit.slice(0,20),
      ...(tab==='circuit' && Number.isInteger(row.componentId) && row.componentId>0 && row.componentId<=1e6
        ? {componentId:row.componentId} : {})
    })):[];
  const goal=typeof doc.goal==='string'?doc.goal.trim().slice(0,280):'';
  return {tab,setup,notes,rows,preset:typeof doc.preset==='string'?doc.preset:'',...(goal?{goal}:{})};
}
