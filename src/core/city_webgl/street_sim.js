import { dent, suspension } from './city_motion.js';
// Bilim Kordonu traffic connects to two flat coastal pine forests via
// Eurasia-Tunnel-style sea crossings (North: x = 221 -> Kuzey Orman Yolu z = -242;
// South: z = 156 -> channel x = 180 -> Güney Çam Ormanı z = 72).
const LEFT = 218.4,
  RIGHT = 223.6,
  CH_W = 177.4,
  CH_E = 182.6,
  N_EAST = -239.4,
  N_WEST = -244.6,
  S_WEST = 153.4,
  S_EAST = 158.6,
  F_WEST = 69.4,
  F_EAST = 74.6,
  N_END = 268,
  S_END = 124,
  R = 5,
  ARC = (Math.PI / 2) * R;
const SB_SEGS = [
  { kind: 'line', x0: N_END, z0: N_WEST, x1: LEFT + R, z1: N_WEST, yaw: Math.PI / 2 },
  { kind: 'arc', cx: LEFT + R, cz: N_WEST + R, a0: -Math.PI / 2, dir: -1, yaw0: Math.PI / 2, steer: -1 },
  { kind: 'line', x0: LEFT, z0: N_WEST + R, x1: LEFT, z1: S_WEST - R, yaw: Math.PI, stopZ: 20 },
  { kind: 'arc', cx: LEFT - R, cz: S_WEST - R, a0: 0, dir: 1, yaw0: Math.PI, steer: 1 },
  { kind: 'line', x0: LEFT - R, z0: S_WEST, x1: CH_E + R, z1: S_WEST, yaw: Math.PI / 2 },
  { kind: 'arc', cx: CH_E + R, cz: S_WEST - R, a0: Math.PI / 2, dir: 1, yaw0: Math.PI / 2, steer: 1 },
  { kind: 'line', x0: CH_E, z0: S_WEST - R, x1: CH_E, z1: F_WEST + R, yaw: 0 },
  { kind: 'arc', cx: CH_E - R, cz: F_WEST + R, a0: 0, dir: -1, yaw0: 0, steer: -1 },
  { kind: 'line', x0: CH_E - R, z0: F_WEST, x1: S_END, z1: F_WEST, yaw: Math.PI / 2 },
  { kind: 'hidden', x0: S_END, z0: F_WEST, x1: N_END, z1: N_WEST, len: 220 }
];
const NB_SEGS = [
  { kind: 'line', x0: S_END, z0: F_EAST, x1: CH_W - R, z1: F_EAST, yaw: -Math.PI / 2 },
  { kind: 'arc', cx: CH_W - R, cz: F_EAST + R, a0: -Math.PI / 2, dir: 1, yaw0: -Math.PI / 2, steer: 1 },
  { kind: 'line', x0: CH_W, z0: F_EAST + R, x1: CH_W, z1: S_EAST - R, yaw: Math.PI },
  { kind: 'arc', cx: CH_W + R, cz: S_EAST - R, a0: Math.PI, dir: -1, yaw0: Math.PI, steer: -1 },
  { kind: 'line', x0: CH_W + R, z0: S_EAST, x1: RIGHT - R, z1: S_EAST, yaw: -Math.PI / 2 },
  { kind: 'arc', cx: RIGHT - R, cz: S_EAST - R, a0: Math.PI / 2, dir: -1, yaw0: -Math.PI / 2, steer: -1 },
  { kind: 'line', x0: RIGHT, z0: S_EAST - R, x1: RIGHT, z1: N_EAST + R, yaw: 0, stopZ: 36 },
  { kind: 'arc', cx: RIGHT + R, cz: N_EAST + R, a0: Math.PI, dir: 1, yaw0: 0, steer: 1 },
  { kind: 'line', x0: RIGHT + R, z0: N_EAST, x1: N_END, z1: N_EAST, yaw: -Math.PI / 2 },
  { kind: 'hidden', x0: N_END, z0: N_EAST, x1: S_END, z1: F_EAST, len: 220 }
];
function compileLoop(segs) {
  let acc = 0;
  for (const seg of segs) {
    seg.s0 = acc;
    seg.len = seg.kind === 'arc' ? ARC : seg.kind === 'hidden' ? seg.len : Math.hypot(seg.x1 - seg.x0, seg.z1 - seg.z0);
    acc += seg.len;
    seg.s1 = acc;
  }
  return { segs, len: acc };
}
const LOOPS = [compileLoop(SB_SEGS), compileLoop(NB_SEGS)];
const SB_LEN = LOOPS[0].len;
const NB_LEN = LOOPS[1].len;
const TICK = 1 / 60;
export function signalAt(t) {
  const phase = t % 33;
  return { light: phase < 14 ? 'green' : phase < 17 ? 'amber' : 'red', walk: phase >= 19 && phase < 23 };
}
function laneLength(car) {
  return car.lane ? NB_LEN : SB_LEN;
}
function locate(car) {
  const loop = LOOPS[car.lane ? 1 : 0];
  const s = ((car.s % loop.len) + loop.len) % loop.len;
  car.turn = false;
  car.hidden = false;
  car.steer = 0;
  car.toBend = 1e6;
  car.toStop = -1;
  for (let i = 0; i < loop.segs.length; i++) {
    const seg = loop.segs[i];
    if (s >= seg.s1 && i < loop.segs.length - 1) continue;
    const d = s - seg.s0;
    if (seg.kind === 'line') {
      const t = seg.len > 0 ? d / seg.len : 0;
      car.x = seg.x0 + (seg.x1 - seg.x0) * t;
      car.z = seg.z0 + (seg.z1 - seg.z0) * t;
      car.yaw = seg.yaw;
      if (loop.segs[i + 1]?.kind === 'arc') car.toBend = seg.len - d;
      if (seg.stopZ !== undefined) {
        car.toStop = seg.yaw === Math.PI ? seg.stopZ - car.z : car.z - seg.stopZ;
      }
    } else if (seg.kind === 'arc') {
      const ang = seg.a0 + seg.dir * (d / R);
      car.x = seg.cx + R * Math.cos(ang);
      car.z = seg.cz + R * Math.sin(ang);
      car.yaw = seg.yaw0 - seg.dir * (d / R);
      car.turn = true;
      car.steer = seg.steer * Math.atan(2.6 / R);
    } else {
      const t = seg.len > 0 ? d / seg.len : 0;
      car.x = seg.x0 + (seg.x1 - seg.x0) * t;
      car.z = seg.z0 + (seg.z1 - seg.z0) * t;
      car.yaw = 0;
      car.hidden = true;
    }
    break;
  }
}
function vehicle(i) {
  const lane = i % 2;
  const slot = Math.floor(i / 2);
  // Start on visible roads with one following pair on each route.
  const a = {
    lane,
    s: [95, 250, 264, 500][slot],
    speed: 6,
    travel: 0,
    cruise: 8.2 + ((i * 7) % 10) * 0.2,
    headway: 1.05 + 0.12 * (i % 4),
    hazards: 0,
    recovery: 0,
    deflection: 0,
    spin: 0,
    damageRevision: 0,
    damage: Array.from({ length: 4 }, () => ({ center: 0, depth: 0 })),
    braking: false,
    hidden: false,
    state: 'cruise',
    id: i
  };
  locate(a);
  return a;
}
function pedestrian(i) {
  // Each side of the road has five separate walks between viewing points.
  // The offset routes stay inside the two open pavement strips.
  const side = i % 2 ? 1 : -1;
  const x = 221 + 6.75 * side;
  const z = [-158, -95, -34, 46, 98][i >> 1];
  const route =
    i < 10
      ? [
          [x, z],
          [x + side * 0.32, z + 15],
          [x, z + 32],
          [x, z + 16]
        ]
      : i === 10
        ? [
            [214.25, 8],
            [214.25, 26],
            [227.75, 26],
            [227.75, 8],
            [227.75, 26],
            [214.25, 26]
          ]
        : [
            [227.75, 40],
            [227.75, 30],
            [214.25, 30],
            [214.25, 40],
            [214.25, 30],
            [227.75, 30]
          ];
  const start = i < 10 ? i % 4 : 0;
  return {
    x: route[start][0],
    z: route[start][1],
    yaw: 0,
    index: (start + 1) % route.length,
    route,
    id: i,
    direction: 1,
    speed: 1.37 + 0.12 * (i % 4),
    pace: 0,
    phase: 0,
    state: 'walk',
    pause: 0,
    travel: 0,
    block: 0,
    alert: 0,
    greet: 0,
    cooldown: 0
  };
}
const clamp = (n, l, h) => Math.max(l, Math.min(h, n));
function face(p, yaw) {
  const turn = yaw - p.yaw;
  p.yaw += clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -TICK * 5, TICK * 5);
}
function assessPlayer(p, player) {
  if (!player) return;
  const x = player.pos.x - p.x,
    z = player.pos.z - p.z;
  const d = Math.hypot(x, z);
  if (d > 24) return;
  const speed = player.speed || 0;
  const heading = player.yaw || 0;
  const along = x * Math.sin(heading) + z * Math.cos(heading);
  const lateral = Math.abs(x * Math.cos(heading) - z * Math.sin(heading));
  const size = player.vehicle === 3 ? 2.35 : player.vehicle ? 1.1 : player.radius || 0.45;
  const threat =
    player.vehicle &&
    Math.abs(speed) > 3 &&
    along * speed > 0 &&
    Math.abs(along) < size + Math.abs(speed) * 1.25 &&
    lateral < (player.radius || 1) + 0.82;
  return { d, threat, size, x, z, face: Math.atan2(-x, -z) };
}
function walk(p, world, player) {
  const [tx, tz] = p.route[p.index];
  const dx = tx - p.x,
    dz = tz - p.z,
    dist = Math.hypot(dx, dz);
  const previous = (p.index + p.route.length - p.direction) % p.route.length;
  const crossing = Math.abs(p.route[previous][0] - tx) > 12;
  const entering = crossing && Math.abs(dx) > 13.49;
  const seen = assessPlayer(p, player);
  p.cooldown = Math.max(0, p.cooldown - TICK);
  p.greet = Math.max(0, p.greet - TICK);
  p.alert = seen?.threat ? 0.65 : Math.max(0, p.alert - TICK);
  const urgent = p.alert > 0;
  if (urgent) {
    p.greet = p.pause = 0;
  } else if (p.pause > 0) {
    p.pause -= TICK;
    face(p, p.x < 221 ? Math.PI / 2 : -Math.PI / 2);
    p.pace = 0;
    return;
  }
  if (
    entering &&
    (!world.signal.walk ||
      world.cars.some((c) => !c.hidden && Math.abs(c.z - 28) < 6 && Math.abs(c.x - 221) < 8) ||
      (player?.vehicle &&
        Math.abs(player.pos.x - 221) < 6.5 &&
        Math.abs(player.pos.z - 28) < 7 + Math.abs(player.speed || 0) * 1.25))
  ) {
    p.state = 'wait';
    p.pace = 0;
    face(p, Math.atan2(-dx, -dz) + 0.75 * Math.sin(world.time * 2));
    return;
  }
  // A pedestrian already crossing clears the lane instead of stopping in traffic.
  let mx = dx,
    mz = dz;
  if (!crossing && urgent) {
    const side = p.x < 221 ? -1 : 1;
    mx = 221 + side * 7.32 - p.x;
    mz = 0;
    if (Math.abs(mx) < 0.01) {
      p.state = 'avoid';
      p.pace = 0;
      if (seen) face(p, seen.face);
      return;
    }
  } else if (
    !crossing &&
    seen &&
    !player.vehicle &&
    seen.d < 3.8 &&
    seen.d > 1.4 &&
    !p.cooldown &&
    seen.x * dx + seen.z * dz > 0
  ) {
    p.greet = 1.1;
    p.cooldown = 12;
  }
  if (p.greet > 0 && seen && seen.d < 4 && !player.vehicle) {
    face(p, seen.face);
    p.state = 'greet';
    p.pace = 0;
    return;
  }
  if (seen && seen.d < seen.size + 0.65 && seen.x * mx + seen.z * mz > 0) {
    p.state = 'yield';
    p.pace = 0;
    face(p, seen.face);
    // If a route is blocked for two seconds retrace to the last safe stop.
    p.block += TICK;
    if (p.block > 2) {
      p.index = previous;
      p.direction *= -1;
      p.block = 0;
      if (Math.hypot(p.x - p.route[p.index][0], p.z - p.route[p.index][1]) < 0.01)
        p.index = (p.index + p.route.length + p.direction) % p.route.length;
    }
    return;
  }
  p.block = 0;
  face(p, Math.atan2(-mx, -mz));
  p.state = urgent ? 'avoid' : crossing ? 'cross' : 'walk';
  const target = urgent ? 3.2 : crossing ? Math.max(1.65, p.speed) : p.speed;
  p.pace += clamp(target - p.pace, -4 * TICK, (urgent ? 10 : 3) * TICK);
  const remaining = Math.hypot(mx, mz);
  const step = Math.min(remaining, p.pace * TICK);
  p.travel += step;
  p.phase += step * 4.15;
  if (remaining) {
    p.x += (mx * step) / remaining;
    p.z += (mz * step) / remaining;
  }
  if ((!urgent || crossing) && dist <= step) {
    p.x = tx;
    p.z = tz;
    p.index = (p.index + p.route.length + p.direction) % p.route.length;
    if ((p.id < 10 && p.index % 2 === 1) || (p.id >= 10 && p.route[p.index][0] === tx)) {
      p.pause = 1.25 + 0.35 * (p.id % 5);
      p.state = 'look';
      p.pace = 0;
    }
  }
}
function drive(car, world, player, power) {
  const len = laneLength(car);
  const front = world.cars[(car.id + 2) % world.cars.length];
  let gap = ((front.s - car.s + len) % len) - 6.6;
  let reason = 'queue';
  function stop(distance, state) {
    if (distance < gap) {
      gap = distance;
      reason = state;
    }
  }
  if (car.toStop >= -0.001) {
    const amber = world.signal.light === 'amber';
    if (world.signal.light === 'red' || (amber && car.toStop >= car.speed ** 2 / 9))
      stop(car.toStop, 'light');
    if (world.people.some((p) => Math.abs(p.x - 221) < 6 && Math.abs(p.z - 28) < 4))
      stop(car.toStop, 'crosswalk');
  }
  if (player && !car.hidden) {
    const dx = player.pos.x - car.x,
      dz = player.pos.z - car.z;
    const c = Math.cos(car.yaw),
      s = Math.sin(car.yaw);
    const ahead = -dx * s - dz * c,
      clearance = player.vehicle === 3 ? 2.35 : player.vehicle ? 1.1 : player.radius || 0.5;
    // Predict a cut-in from measured movement, including walking sideways.
    const closing = car.speed + world.vx * s + world.vz * c;
    const intercept = ahead / Math.max(0.1, closing);
    const side = dx * c - dz * s;
    if (
      ahead > 0 &&
      intercept < 2.2 &&
      Math.abs(side + (world.vx * c - world.vz * s) * intercept) < 1.2 + (player.radius || 0.5)
    )
      stop(ahead - clearance - 3.1, 'yield');
    if (ahead > 0 && Math.abs(dx * c - dz * s) < 1.4 + clearance) stop(ahead - clearance - 2.7, 'yield');
  }
  const bendCap = car.turn ? 4.2 : Math.sqrt(4.2 ** 2 + 6 * car.toBend);
  // Adapt following speed before the hard stopping envelope is reached.
  const space = ((front.s - car.s + len) % len) - 6.6;
  const following = Math.max(0, front.speed + 0.6 * (space - car.headway * car.speed));
  const free = Math.min(car.cruise * power, bendCap);
  const target = Math.min(free, following);
  const safe = Math.sqrt(7 * Math.max(0, gap));
  car.state =
    safe < target
      ? reason
      : following < free
        ? 'queue'
        : target < 0.1
          ? 'parked'
          : bendCap < car.cruise * power
            ? 'turn'
            : 'cruise';
  if (car.recovery > 0) {
    car.state = 'impact';
    car.recovery = Math.max(0, car.recovery - TICK);
    gap = 0;
  }
  const next = Math.max(
    0,
    Math.min(car.speed + 2.4 * TICK, Math.max(car.speed - 5 * TICK, Math.min(target, safe)), gap / TICK)
  );
  car.braking = next < car.speed - 0.01 || next < 0.2;
  car.hazards =
    car.state === 'impact' || (car.state === 'yield' && (car.speed - next > 4.5 * TICK || next < 0.3))
      ? 1.4
      : Math.max(0, car.hazards - TICK);
  car.speed = next;
  car.travel += next * TICK;
  car.s = (car.s + next * TICK) % len;
  locate(car);
  // Traffic follows a fixed route. A damped steering correction returns
  // the body to its lane tangent after a torque impulse at either bumper.
  if (car.spin || car.deflection) {
    car.spin -= (46 * car.deflection + 11 * car.spin) * TICK;
    car.deflection = clamp(car.deflection + car.spin * TICK, -0.16, 0.16);
    if (Math.abs(car.spin) + Math.abs(car.deflection) < 1e-5) car.spin = car.deflection = 0;
    car.yaw += car.deflection;
  }
}
export function createTraffic() {
  const world = {
    cars: Array.from({ length: 8 }, (_, i) => vehicle(i)),
    people: Array.from({ length: 12 }, (_, i) => pedestrian(i)),
    signal: signalAt(0)
  };
  let elapsed = 0,
    acc = 0,
    previous;
  const springs = world.cars.map((c) => {
    const spring = suspension();
    spring.reset(c);
    c.suspension = spring.view;
    return spring;
  });
  world.impact = (car, offset, nx, nz, speed) => {
    if (speed <= 2) return;
    dent(car, { offset, nx: -nx, nz: -nz }, speed);
    const tangent = nx * Math.cos(car.yaw) - nz * Math.sin(car.yaw);
    car.spin = clamp(car.spin + (offset * tangent * speed) / 3.75, -2.5, 2.5);
    car.recovery = Math.max(car.recovery, Math.min(4, 0.8 + speed * 0.17));
    car.hazards = 1.4;
    car.braking = true;
  };
  world.time = 0;
  world.step = (dt, player, power = 1) => {
    if (dt <= 0) return;
    world.vx = world.vz = 0;
    if (player) {
      if (previous) {
        const vx = (player.pos.x - previous.x) / dt,
          vz = (player.pos.z - previous.z) / dt;
        if (Math.hypot(vx, vz) < 32) {
          world.vx = vx;
          world.vz = vz;
        }
      }
      previous = { x: player.pos.x, z: player.pos.z };
    } else previous = null;
    acc += Math.min(0.25, dt);
    while (acc + 1e-10 >= TICK) {
      acc -= TICK;
      elapsed += TICK;
      world.time = elapsed;
      world.signal = signalAt(elapsed);
      for (const p of world.people) {
        const x = p.x,
          z = p.z;
        walk(p, world, player);
        p.vx = (p.x - x) / TICK;
        p.vz = (p.z - z) / TICK;
      }
      for (const c of world.cars) {
        const before = { speed: c.speed, yaw: c.yaw };
        drive(c, world, player, power);
        // Unwrap the lane-loop seam before integrating two 120 Hz spring steps.
        const turn = Math.atan2(Math.sin(c.yaw - before.yaw), Math.cos(c.yaw - before.yaw));
        before.yaw = c.yaw - turn;
        const half = { x: c.x, z: c.z, yaw: c.yaw - turn * 0.5, speed: (before.speed + c.speed) * 0.5 };
        const spring = springs[c.id];
        spring.step(half, before);
        spring.step(c, half);
        spring.render(1);
      }
    }
  };
  return world;
}
