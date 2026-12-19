// Compare a measured stop with the ideal friction-limited braking model.
// Start from the last unbraked sample. Reject interrupted or obstructed runs.
export function createStopMeter() {
  let previous=null, run=null;
  return function sample(p, settings, time) {
    if (!p.active || !p.vehicle) {previous=run=null;return;}
    const {friction,gravity}=settings;
    const speed=Math.abs(p.speed);
    const {x,z}=p.pos;
    let result;
    if (previous && previous.vehicle===p.vehicle) {
      const step=Math.hypot(x-previous.x,z-previous.z);
      if(p.braking && !previous.braking && previous.speed>=2){
        run={start:previous.time, speed:previous.speed, theory:previous.speed**2/(2*friction*gravity),distance:0,friction,gravity};
      }
      if(run){
        run.distance+=step;
        if (p.impact>.01 || step>4 || run.friction!==friction || run.gravity!==gravity || (!p.braking && speed>.05)) {
          result={cancelled:true};
          run=null;
        } else if(speed<=.05){
          result={...run,seconds:time-run.start,vehicle:p.vehicle};
          run=null;
        }
      }
    } else run=null;
    previous={x,z,speed,time,vehicle:p.vehicle,braking:p.braking};
    return result;
  };
}
