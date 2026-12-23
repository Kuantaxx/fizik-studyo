import { shorelineEdges, trees, benches, solarSite, quayEast } from './district_layout.js';
import { stations } from './stations.js';

// SI units. The car and cycles are approximated by three discs along their body.
export const PROFILES = [
  { radius: 0.38, offset: 0 },
  {
    radius: 0.38,
    offset: 0.61,
    wheelbase: 1.08,
    drive: 2.2,
    brake: 5,
    coast: 0.14,
    drag: 0.014,
    max: 13,
    reverse: 1.6,
    angle: 0.64
  },
  {
    radius: 0.36,
    offset: 0.48,
    wheelbase: 0.94,
    drive: 3,
    brake: 5.5,
    coast: 0.22,
    drag: 0.011,
    max: 15,
    reverse: 1.4,
    angle: 0.54
  },
  {
    radius: 1,
    offset: 1.15,
    wheelbase: 2.58,
    drive: 4.6,
    brake: 12,
    coast: 0.16,
    drag: 0.003,
    max: 28,
    reverse: 5,
    angle: 0.57
  }
];
const H = 1 / 120;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
const approach = (a, b, d) => a + clamp(b - a, -d, d);

export function cityWalls(destinations) {
  const boxes = [];
  function wall(x, z, w, d) {
    boxes.push({ left: x - w / 2, right: x + w / 2, top: z - d / 2, bottom: z + d / 2 });
  }
  // Campus footprints, east quay, the walkway to the awards room and the railings.
  for (const dest of destinations) if (dest.pos) wall(dest.pos[0], dest.pos[2], 22, 22);
  wall(-206, 0, 2, 500);
  wall(quayEast + 1, 0, 2, 500);
  wall(0, -254, 600, 2);
  wall(0, 176, 600, 2);
  // North & south forest-connected Avrasya tunnel guardrails.
  wall(215.35, -210, 0.35, 60);
  wall(226.65, -206, 0.35, 52);
  wall(244.5, -247.65, 58, 0.35);
  wall(250, -236.35, 47, 0.35);
  wall(200.5, 161.65, 52, 0.35);
  wall(200.5, 150.35, 30, 0.35);
  wall(174.35, 117, 0.35, 79);
  wall(185.65, 114, 0.35, 72);
  wall(152, 66.35, 67, 0.35);
  wall(146.5, 77.65, 56, 0.35);
  for (const { x, z, width, depth } of shorelineEdges) wall(x, z, width || 0.5, depth || 0.5);
  for (const { x, z } of stations) wall(x, z, 21, 24);
  for (let i = 0; i < 21; i++) wall(213.3, i * 16 - 174, 0.32, 0.32);
  for (const [x, z] of trees) wall(x, z, 0.72, 0.72);
  for (const [x, z] of benches) wall(x, z, 3, 0.8);
  for (const side of [-1, 1]) wall(solarSite[0] + 4 * side, solarSite[1], 0.25, 0.25);
  return boxes;
}

// Relative sweeps use the snapshot taken after the last traffic update.
// dt defaults to zero for camera and navigation casts against the current scene.
export function sweep(x, z, dx, dz, r, boxes, circles = [], dt = 0, elapsed = 0) {
  const hit = { t: 1, nx: 0, nz: 0, depth: 0, obstacle: null };
  for (const box of boxes) {
    const l = box.left - x,
      h = box.right - x,
      a = box.top - z,
      f = box.bottom - z;
    if (
      l - r > Math.max(0, dx) ||
      h + r < Math.min(0, dx) ||
      a - r > Math.max(0, dz) ||
      f + r < Math.min(0, dz)
    )
      continue;
    if (l < r && h > -r && a < r && f > -r) {
      if ((l > 0 || h < 0) && (a > 0 || f < 0)) {
        circleHit(hit, -clamp(0, l, h), -clamp(0, a, f), dx, dz, r, null);
        continue;
      }
      const d = Math.min(-l, h, -a, f);
      if (d + r > hit.depth) {
        hit.depth = d + r;
        hit.t = 0;
        hit.nx = d === -l ? -1 : d === h ? 1 : 0;
        hit.nz = hit.nx ? 0 : d === -a ? -1 : 1;
      }
      continue;
    }
    const tx = dx ? (dx > 0 ? l - r : h + r) / dx : -Infinity;
    const tz = dz ? (dz > 0 ? a - r : f + r) / dz : -Infinity;
    const entry = Math.max(tx, tz);
    if (
      entry < 0 ||
      entry >= hit.t ||
      (dx && entry > (dx > 0 ? h + r : l - r) / dx) ||
      (dz && entry > (dz > 0 ? f + r : a - r) / dz)
    )
      continue;
    // A slab has flat faces but rounded Minkowski corners. Using a square
    // envelope here snags bumpers and walkers on diagonal approaches.
    const ex = dx * entry,
      ez = dz * entry;
    if ((ex < l || ex > h) && (ez < a || ez > f)) {
      circleHit(hit, -clamp(ex, l, h), -clamp(ez, a, f), dx, dz, r, null);
      continue;
    }
    hit.t = entry;
    hit.nx = tx > tz ? -Math.sign(dx) : 0;
    hit.nz = hit.nx ? 0 : -Math.sign(dz);
  }
  for (const o of circles) {
    const stopped = o.car?.recovery > 0;
    const vx = stopped ? 0 : o.vx || 0,
      vz = stopped ? 0 : o.vz || 0;
    const px = x - o.x - vx * elapsed,
      pz = z - o.z - vz * elapsed;
    const radius = r + o.radius,
      rx = dx - vx * dt,
      rz = dz - vz * dt;
    if (Math.abs(px) > radius + Math.abs(rx) || Math.abs(pz) > radius + Math.abs(rz)) continue;
    circleHit(hit, px, pz, rx, rz, radius, o);
  }
  return hit;
}

function circleHit(hit, px, pz, dx, dz, radius, obstacle) {
  const c = px * px + pz * pz - radius * radius;
  if (c < 0) {
    const length = Math.hypot(px, pz);
    if (radius - length > hit.depth) {
      hit.obstacle = obstacle;
      hit.depth = radius - length;
      hit.t = 0;
      hit.nx = length ? px / length : 1;
      hit.nz = length ? pz / length : 0;
    }
    return;
  }
  const b = px * dx + pz * dz;
  if (b >= 0) return;
  const lengthSq = dx * dx + dz * dz;
  const delta = b * b - lengthSq * c;
  if (delta <= 0) return;
  const entry = (-b - Math.sqrt(delta)) / lengthSq;
  if (entry >= hit.t) return;
  hit.t = entry;
  hit.obstacle = obstacle;
  hit.nx = (px + entry * dx) / radius;
  hit.nz = (pz + entry * dz) / radius;
}

// Relative to the Kordon paving. Round the edges over the contact patch.
export function roadHeight(x, z) {
  const onNorthTunnel = Math.abs(x - 221) <= 5.7 && z >= -247.5 && z < -179.5;
  const onNorthForest = Math.abs(z + 242) <= 5.7 && x >= 215.5 && x <= 273.5;
  const onSouthBay = Math.abs(z - 156) <= 5.7 && x >= 174.5 && x <= 226.7;
  const onSouthTunnel = Math.abs(x - 180) <= 5.7 && z >= 66.5 && z <= 161.5;
  const onSouthForest = Math.abs(z - 72) <= 5.7 && x >= 118.5 && x <= 185.5;
  if (onNorthTunnel || onNorthForest || onSouthBay || onSouthTunnel || onSouthForest) return 0.06;
  if (z < -179.5 || z > 149.5) return 0;
  const d = Math.abs(x - 221);
  const lane = 0.06 * clamp((5.64 - d) / 0.26, 0, 1);
  const curb = 0.2 * clamp((0.3 - Math.abs(d - 5.62)) / 0.18, 0, 1);
  const crossing = 0.045 * clamp((3.5 - Math.abs(z - 28)) / 0.45, 0, 1) * clamp(5.5 - d, 0, 1);
  return Math.max(curb, lane + crossing);
}

// Four sprung corners, FL/FR/RL/RR. Integrate at 120 Hz, in metres about static sag.
// Each corner uses k/m = 121 s^-2 and damping ratio 0.64.
export function suspension() {
  const y = [0, 0, 0, 0],
    old = y.slice(),
    velocity = y.slice(),
    wheels = y.slice(),
    prevWheels = y.slice();
  const view = { wheels: y.slice(), heave: 0, pitch: 0, roll: 0 };
  function reset({ x, z, yaw }) {
    velocity.fill(0);
    for (let i = 0; i < 4; i++) old[i] = y[i] = wheels[i] = prevWheels[i] = height(i, x, z, yaw);
    render(1);
  }
  function height(i, x, z, yaw) {
    const dx = i % 2 ? 0.86 : -0.86,
      dz = i < 2 ? -1.29 : 1.29;
    return roadHeight(
      x + dx * Math.cos(yaw) + dz * Math.sin(yaw),
      z - dx * Math.sin(yaw) + dz * Math.cos(yaw)
    );
  }
  function step(body, before) {
    const acceleration = (body.speed - before.speed) / H;
    const lateral = (body.speed * (before.yaw - body.yaw)) / H;
    for (let i = 0; i < 4; i++) {
      old[i] = y[i];
      prevWheels[i] = wheels[i];
      const base = (wheels[i] = height(i, body.x, body.z, body.yaw));
      const transfer = (i < 2 ? 1 : -1) * acceleration * 0.009 + (i % 2 ? 1 : -1) * lateral * 0.009;
      const a = 121 * (base - y[i] + transfer) - 14 * velocity[i];
      velocity[i] = clamp(velocity[i] + H * a, -2.2, 2.2);
      y[i] = clamp(y[i] + H * velocity[i], base - 0.14, base + 0.14);
    }
  }
  function render(t) {
    const yAt = (i) => old[i] + t * (y[i] - old[i]);
    for (let i = 0; i < 4; i++) view.wheels[i] = prevWheels[i] + t * (wheels[i] - prevWheels[i]);
    const fl = yAt(0),
      fr = yAt(1),
      rl = yAt(2),
      rr = yAt(3);
    view.heave = (fl + fr + rl + rr) / 4;
    view.pitch = Math.atan((fl + fr - rl - rr) / (2 * 2.58));
    view.roll = Math.atan((fr + rr - fl - rl) / (2 * 1.72));
  }
  return { step, reset, render, view };
}

// Permanent compression in metres on the front, rear and two side panels.
// Dissipated normal kinetic energy controls crush. Ignore parking nudges.
export function dent(body, hit, speed) {
  if (speed < 2) return;
  const c = Math.cos(body.yaw),
    s = Math.sin(body.yaw);
  const x = -hit.nx * c + hit.nz * s;
  const z = -hit.nx * s - hit.nz * c;
  const side = Math.abs(x) > Math.abs(z);
  const index = side ? (x < 0 ? 2 : 3) : z < 0 ? 0 : 1;
  const d = body.damage[index];
  const compression = Math.min((side ? 0.26 : 0.52) - d.depth, 0.0028 * (speed ** 2 - 4));
  if (compression <= 0) return;
  const contact = side ? -hit.offset + z : x;
  d.center = (d.center * d.depth + contact * compression) / (d.depth + compression);
  d.depth += compression;
  body.damageRevision++;
}

function slide(body, dx, dz, p, boxes, circles, previousYaw, elapsed) {
  let dt = H;
  for (let pass = 0; pass < 5; pass++) {
    let hit = null;
    // Include the sweep of each bumper as the vehicle turns in place.
    for (let i = p.offset ? -1 : 0; i <= (p.offset ? 1 : 0); i++) {
      const offset = i * p.offset;
      const x0 = -Math.sin(previousYaw) * offset,
        z0 = -Math.cos(previousYaw) * offset;
      const h = sweep(
        body.x + x0,
        body.z + z0,
        dx - Math.sin(body.yaw) * offset - x0,
        dz - Math.cos(body.yaw) * offset - z0,
        p.radius,
        boxes,
        circles,
        dt,
        elapsed + H - dt
      );
      if (h.t < 1 && (!hit || h.t < hit.t || h.depth > hit.depth)) {
        h.offset = offset;
        hit = h;
      }
    }
    if (!hit) {
      body.x += dx;
      body.z += dz;
      return;
    }
    // Contact-point velocity includes the bumper arc. Resolve what remains
    // of this substep relative to the moving surface, not the original path.
    const { t, nx, nz, depth, obstacle } = hit;
    const turn = body.yaw - previousYaw;
    body.yaw = previousYaw + turn * t;
    previousYaw = body.yaw;
    body.x += dx * t + nx * (depth + 0.0001);
    body.z += dz * t + nz * (depth + 0.0001);
    const c = Math.cos(body.yaw),
      s = Math.sin(body.yaw);
    const sideN = nx * c - nz * s,
      forwardN = -nx * s - nz * c;
    const arm = -hit.offset * sideN;
    const stopped = obstacle?.car?.recovery > 0;
    const vx = stopped ? 0 : obstacle?.vx || 0,
      vz = stopped ? 0 : obstacle?.vz || 0;
    const obstacleN = vx * nx + vz * nz;
    const approachSpeed = obstacleN - (dx * nx + dz * nz + arm * turn) / dt;
    body.impact = Math.max(body.impact, approachSpeed);
    dt *= 1 - t;
    if (p === PROFILES[3]) {
      if (approachSpeed > 2) {
        dent(body, hit, approachSpeed);
        obstacle?.onImpact?.(nx, nz, approachSpeed);
      }
      // Planar normal impulse per unit mass. For a rectangular body I/m =
      // (length² + width²)/12. Traffic is lane-constrained and brakes on
      // contact, so attenuate incoming push and allow only a small rebound.
      const inertia = (4.3 ** 2 + 2 ** 2) / 12;
      const rebound = approachSpeed > 2 && !obstacle?.car ? 0.075 : 0;
      const closing = Math.max(0, approachSpeed - (obstacle?.car ? 0.5 * Math.max(0, obstacleN) : 0));
      const impulse = (closing * (1 + rebound)) / (1 + (arm * arm) / inertia);
      const beforeSpeed = body.speed,
        beforeSide = body.sideways;
      body.speed += impulse * forwardN;
      body.sideways += impulse * sideN;
      body.spin = clamp(body.spin + ((impulse * arm) / inertia) * clamp(closing / 2, 0, 1), -2.6, 2.6);
      // Dissipate tangential relative motion without reversing it.
      const slip = body.speed * sideN - body.sideways * forwardN - vx * nz + vz * nx;
      const friction = clamp(slip, -0.16 * impulse, 0.16 * impulse);
      body.speed -= friction * sideN;
      body.sideways += friction * forwardN;
      if (approachSpeed > 2 && impulse > 0) {
        // Translational change of the player's model, including tangential
        // contact. This is not the energy dissipated by the whole system.
        const mass = 1200;
        const from = Math.hypot(beforeSpeed, beforeSide),
          to = Math.hypot(body.speed, body.sideways);
        body.contact = {
          mass,
          from,
          to,
          deltaP: mass * Math.hypot(body.speed - beforeSpeed, body.sideways - beforeSide),
          deltaK: (mass * (to * to - from * from)) / 2
        };
      }
      if (Math.abs(body.speed) < 1e-8) body.speed = 0;
      dx = (c * body.sideways - s * body.speed) * dt;
      dz = (-s * body.sideways - c * body.speed) * dt;
    } else {
      const inward = Math.min(0, dx * nx + dz * nz);
      if (p.offset)
        body.speed *= Math.sqrt(Math.max(0, 1 - inward ** 2 / Math.max(1e-12, dx * dx + dz * dz)));
      dx *= 1 - t;
      dz *= 1 - t;
    }
    // Prevent the remaining translation from carrying a bumper through the
    // contact plane. Further constraints are handled by the next sweep.
    const correction = Math.max(0, (obstacle?.car?.recovery > 0 ? 0 : obstacleN) * dt - dx * nx - dz * nz);
    dx += nx * correction;
    dz += nz * correction;
  }
}

export function createMotion(boxes) {
  let remainder = 0,
    reverseDelay = 0,
    obstacles = [];
  const springs = suspension();
  const body = { damage: Array.from({ length: 4 }, () => ({ center: 0, depth: 0 })), damageRevision: 0 },
    before = {},
    view = {};
  function reset(x, z, yaw) {
    Object.assign(body, {
      x,
      z,
      yaw,
      speed: 0,
      steer: 0,
      slip: 0,
      impact: 0,
      contact: null,
      sideways: 0,
      spin: 0,
      braking: false,
      jump: 0,
      vertical: 0
    });
    springs.reset(body);
    Object.assign(before, body);
    Object.assign(view, body, { suspension: springs.view });
    remainder = reverseDelay = 0;
  }
  reset(0, 0, 0);
  function step({ vehicle, forward, right, sprint, brake, mu, gravity, yaw }, elapsed) {
    const p = PROFILES[vehicle];
    const startYaw = body.yaw;
    let dx, dz;
    body.impact = Math.max(0, body.impact - 25 * H);
    if (vehicle) {
      const speed = Math.abs(body.speed),
        grip = mu * gravity;
      body.steer = approach(body.steer, (right * p.angle) / (1 + speed * 0.06), H * 2.4);
      const opposing = body.speed * forward < 0;
      if (opposing && forward < 0) reverseDelay = 0.22;
      else reverseDelay = Math.max(0, reverseDelay - H);
      body.braking = brake || opposing;
      const resistance = p.coast + p.drag * speed * speed;
      const thrust = body.braking
        ? -Math.sign(body.speed) * p.brake
        : forward < 0 && reverseDelay
          ? 0
          : forward * p.drive;
      // Reserve lateral grip under steering, including on wet roads.
      const driveLimit = grip * (1 - (0.28 * Math.abs(body.steer)) / p.angle);
      const longitudinal = clamp(thrust, -driveLimit, driveLimit);
      const old = body.speed;
      body.speed = clamp(approach(old + longitudinal * H, 0, H * resistance), -p.reverse, p.max);
      if (body.braking && old * body.speed <= 0) body.speed = 0;
      // Friction circle limits simultaneous acceleration and cornering.
      const side = Math.sqrt(Math.max(0, grip ** 2 - longitudinal ** 2));
      const desired = (body.speed * Math.tan(body.steer)) / p.wheelbase;
      const limit = side / Math.max(0.01, Math.abs(body.speed));
      body.slip = desired ? 1 - Math.min(1, limit / Math.abs(desired)) : 0;
      body.yaw -= clamp(desired, -limit, limit) * H;
      // Tyre grip opposes lateral skid, and yaw inertia decays after impact.
      if (vehicle === 3) {
        body.sideways = approach(body.sideways, 0, grip * H);
        // A yaw kick changes the chassis axes, not the world momentum.
        const turn = body.spin * H;
        const sin = Math.sin(turn),
          cos = Math.cos(turn);
        const along = body.speed * cos - body.sideways * sin;
        body.sideways = body.sideways * cos + body.speed * sin;
        body.speed = along;
        body.yaw += turn;
        body.spin *= Math.exp(-H * (2 + 4 * mu));
      }
      const heading = (startYaw + body.yaw) * 0.5;
      dx = -Math.sin(heading) * body.speed * H;
      dz = -Math.cos(heading) * body.speed * H;
      if (vehicle === 3) {
        dx += Math.cos(heading) * body.sideways * H;
        dz -= Math.sin(heading) * body.sideways * H;
      }
    } else {
      body.yaw = yaw;
      const stride = ((sprint ? 7.4 : 3.9) * H) / Math.max(1, Math.hypot(right, forward));
      dx = (right * Math.cos(yaw) - forward * Math.sin(yaw)) * stride;
      dz = (-right * Math.sin(yaw) - forward * Math.cos(yaw)) * stride;
      body.jump = Math.max(0, body.jump + body.vertical * H - (gravity * H * H) / 2);
      body.vertical = body.jump ? body.vertical - gravity * H : 0;
    }
    slide(body, dx, dz, p, boxes, obstacles, vehicle ? startYaw : yaw, elapsed);
    if (vehicle === 3) springs.step(body, before);
    if (!vehicle) body.speed = Math.hypot(body.x - before.x, body.z - before.z) / H;
  }
  return {
    reset,
    view,
    body,
    repair() {
      if (Math.hypot(body.speed, body.sideways) > 0.05) return false;
      for (const panel of body.damage) panel.center = panel.depth = 0;
      view.damageRevision = ++body.damageRevision;
      return true;
    },
    obstacles: (list) => {
      obstacles = list || [];
    },
    leap() {
      if (body.jump === 0) body.vertical = 4.8;
    },
    frame(dt, input) {
      remainder += clamp(dt, 0, 0.1);
      let elapsed = 0;
      while (remainder >= H - 1e-12) {
        Object.assign(before, body);
        step(input, elapsed);
        elapsed += H;
        remainder -= H;
      }
      const alpha = Math.max(0, remainder / H);
      if (input.vehicle === 3) springs.render(alpha);
      Object.assign(view, body);
      for (const key of ['x', 'z', 'jump', 'yaw'])
        view[key] = before[key] + (body[key] - before[key]) * alpha;
      return view;
    }
  };
}
