import { brakingDistance } from '../math.js';
// Start from the last unbraked sample. The live error compares like speeds:
// Δx_model = (v_start² − v_now²)/(2 μ g), reaching v_start²/(2 μ g) at rest.
export function createStopMeter() {
  let previous = null,
    run = null;
  function sample(p, settings, time) {
    if (!p.active || !p.vehicle) {
      previous = run = sample.live = null;
      return;
    }
    const { friction, gravity } = settings;
    const speed = Math.abs(p.speed);
    const { x, z } = p.pos;
    let result;
    if (previous && previous.vehicle === p.vehicle && time >= previous.time) {
      const step = Math.hypot(x - previous.x, z - previous.z);
      if (p.braking && !previous.braking && previous.speed >= 2) {
        run = {
          start: previous.time,
          speed: previous.speed,
          theory: brakingDistance(previous.speed, friction * gravity),
          distance: 0,
          acceleration: 0,
          friction,
          gravity
        };
      }
      if (run) {
        run.distance += step;
        const dt = time - previous.time;
        if (dt > 0) run.acceleration = (speed - previous.speed) / dt;
        run.seconds = time - run.start;
        run.difference =
          run.distance - run.theory + (speed <= 0.05 ? 0 : brakingDistance(speed, friction * gravity));
        if (
          p.impact > 0.01 ||
          step > 4 ||
          run.friction !== friction ||
          run.gravity !== gravity ||
          (!p.braking && speed > 0.05)
        ) {
          result = { cancelled: true };
          run = null;
        } else if (speed <= 0.05) {
          result = { ...run, vehicle: p.vehicle };
          run = null;
        }
      }
    } else run = null;
    previous = { x, z, speed, time, vehicle: p.vehicle, braking: p.braking };
    sample.live = run;
    return result;
  }
  sample.live = null;
  return sample;
}
