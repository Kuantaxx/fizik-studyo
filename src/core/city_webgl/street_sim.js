// Arc length in metres. Two straight lanes joined by low-speed terminal loops.
const R=2.6, LEFT=218.4, RIGHT=223.6, NORTH=-169,SOUTH=140;
const STRAIGHT=SOUTH-NORTH, HALF=STRAIGHT+Math.PI*R, LENGTH=2*HALF;
const TICK=1/60;
export function signalAt(t){
  const phase=t%33;
  return {light:phase<14?'green':phase<17?'amber':'red',walk:phase>=19&&phase<23};
}
function locate(car) {
  const dir=car.s<HALF?1:-1;
  const d=car.s%HALF;
  const angle=Math.max(0,d-STRAIGHT)/R;
  car.x=221-dir*R*Math.cos(angle);
  car.z=(dir===1?NORTH:SOUTH)+dir*(Math.min(d,STRAIGHT)+R*Math.sin(angle));
  car.yaw=(dir===1?Math.PI:0)+angle;
  car.turn=angle>0;
  car.steer=angle>0?Math.atan(2.6/R):0;
  car.toBend=STRAIGHT-d;
  car.toStop=(dir===1?20-NORTH:SOUTH-36)-d;
}
function vehicle(i){
  const a={s:(i+.25)*LENGTH/8,speed:6,travel:0,braking:false,state:'cruise',id:i};
  locate(a);return a;
}
function pedestrian(i){
  // Each short patrol visits a different part of the quay. Two longer routes cross it.
  const x=i%2?227.75:214.25;
  const z=[-158,-95,-34,46,98][i>>1];
  const route=i<10?[[x,z],[x,z+32]]:i===10?
    [[214.25,8],[214.25,26],[227.75,26],[227.75,8],[227.75,26],[214.25,26]]:
    [[227.75,40],[227.75,30],[214.25,30],[214.25,40],[214.25,30],[227.75,30]];
  return {x:route[0][0],z:route[0][1],yaw:0,index:1,route,speed:1.5+.1*(i%3),phase:0,state:'walk',pause:0,travel:0};
}
function walk(p,world,player){
  if(p.pause>0){p.pause-=TICK;return;}
  const [tx,tz]=p.route[p.index];
  const dx=tx-p.x,dz=tz-p.z,dist=Math.hypot(dx,dz);
  const crossing=dx!==0;
  const entering=Math.abs(dx)>13.49;
  p.yaw=Math.atan2(-dx,-dz);
  if(entering && (!world.signal.walk||world.cars.some(c=>Math.abs(c.z-28)<6))){
    p.state='wait';return;
  }
  const step=Math.min(dist,p.speed*TICK);
  const nx=p.x+dx*step/dist,nz=p.z+dz*step/dist;
  if(player && Math.hypot(nx-player.pos.x,nz-player.pos.z)<(player.radius||.45)+.65 &&
    (player.pos.x-p.x)*dx+(player.pos.z-p.z)*dz>0){
    p.state='yield';
    // Return to a safe waypoint when a parked vehicle blocks the pavement.
    p.block=(p.block||0)+TICK;
    if(!crossing && p.block>2){p.index=(p.index+p.route.length-1)%p.route.length;p.block=0;}
    return;
  }
  p.block=0;
  p.state=crossing?'cross':'walk';
  p.travel+=step;p.phase+=step*4.15;
  if(dist<=step){
    p.x=tx;p.z=tz;
    p.index=(p.index+1)%p.route.length;
    if(p.route[p.index][0]===tx){p.pause=1.5;p.state='look';}
  }else{p.x=nx;p.z=nz;}
}
function drive(car,world,player,power){
  const front=world.cars[(car.id+1)%world.cars.length];
  let gap=(front.s-car.s+LENGTH)%LENGTH-6.6;
  let reason='queue';
  function stop(distance,state){
    if(distance<gap){gap=distance;reason=state;}
  }
  if(car.toStop>=-0.001){
    const amber=world.signal.light==='amber';
    if(world.signal.light==='red'||(amber&&car.toStop>=car.speed**2/9))stop(car.toStop,'light');
    if(world.people.some(p=>Math.abs(p.x-221)<6&&Math.abs(p.z-28)<4))stop(car.toStop,'crosswalk');
  }
  if(player){
    const dx=player.pos.x-car.x,dz=player.pos.z-car.z;
    const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
    const ahead=-dx*s-dz*c,clearance=player.vehicle===3?2.35:player.radius||.5;
    if(ahead>0&&Math.abs(dx*c-dz*s)<1.4+clearance)stop(ahead-clearance-2.7,'yield');
  }
  const bendCap=car.turn?2.25:Math.sqrt(2.25**2+6*car.toBend);
  const target=Math.min(10*power,bendCap);
  const safe=Math.sqrt(7*Math.max(0,gap));
  car.state=safe<target?reason:target<.1?'parked':bendCap<10*power?'turn':'cruise';
  const next=Math.max(0,Math.min(car.speed+2.4*TICK,Math.max(car.speed-5*TICK,Math.min(target,safe)),gap/TICK));
  car.braking=next<car.speed-.01||next<.2;
  car.speed=next;car.travel+=next*TICK;car.s=(car.s+next*TICK)%LENGTH;
  locate(car);
}
export function createTraffic(){
  const world={cars:Array.from({length:8},(_,i)=>vehicle(i)),people:Array.from({length:12},(_,i)=>pedestrian(i)),signal:signalAt(0)};
  let elapsed=0,acc=0;
  world.step=(dt,player,power=1)=>{
    acc+=Math.min(.25,dt);
    while(acc+1e-10>=TICK){
      acc-=TICK;elapsed+=TICK;
      world.signal=signalAt(elapsed);
      for(const p of world.people)walk(p,world,player);
      for(const c of world.cars)drive(c,world,player,power);
    }
  };
  return world;
}
