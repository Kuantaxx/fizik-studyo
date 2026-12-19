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
    brake: 9,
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
  wall(255, 0, 2, 500);
  wall(0, -216, 600, 2);
  wall(0, 176, 600, 2);
  wall(221, 164, 66, 28);
  wall(221, -207, 24, 18);
  wall(198, -190, 23, 20);
  wall(244, -190, 23, 20);
  wall(188, -80, 1, 204);
  wall(188, 100, 1, 132);
  for (const { x, z } of stations) wall(x, z, 19, 16);
  for (let i = 0; i < 21; i++) wall(213, i * 16 - 174, 0.32, 0.32);
  for (let i = 0; i < 20; i++) wall(251, i * 16 - 168, 0.72, 0.72);
  for (let i = 0; i < 8; i++) wall(194, i * 40 - 136, 5, 1.5);
  return boxes;
}

// Earliest contact along a segment. Expand static slabs by the moving radius,
// and solve the ray-circle quadratic for rounded moving obstacles.
export function sweep(x, z, dx, dz, r, boxes, circles = []) {
  let t = 1,
    nx = 0,
    nz = 0,
    depth = 0;
  const vx = dx || 1e-14,
    vz = dz || 1e-14;
  for (const b of boxes) {
    const l = b.left - r - x,
      h = b.right + r - x,
      a = b.top - r - z,
      f = b.bottom + r - z;
    if (l > Math.max(0, dx) || h < Math.min(0, dx) || a > Math.max(0, dz) || f < Math.min(0, dz)) continue;
    if (l < 0 && h > 0 && a < 0 && f > 0) {
      const d = Math.min(-l, h, -a, f);
      if (d > depth) {
        depth = d;
        t = 0;
        nx = d === -l ? -1 : d === h ? 1 : 0;
        nz = nx ? 0 : d === -a ? -1 : 1;
      }
      continue;
    }
    const tx = (vx > 0 ? l : h) / vx,
      tz = (vz > 0 ? a : f) / vz;
    const entry = Math.max(tx, tz);
    if (entry < 0 || entry >= t || entry > Math.min((vx > 0 ? h : l) / vx, (vz > 0 ? f : a) / vz)) continue;
    t = entry;
    nx = tx > tz ? -Math.sign(vx) : 0;
    nz = nx ? 0 : -Math.sign(vz);
  }
  const lengthSq = dx * dx + dz * dz;
  for (const o of circles) {
    const px = x - o.x,
      pz = z - o.z,
      radius = r + o.radius;
    if (Math.abs(px) > radius + Math.abs(dx) || Math.abs(pz) > radius + Math.abs(dz)) continue;
    const c = px * px + pz * pz - radius * radius;
    if (c < 0) {
      const length = Math.hypot(px, pz);
      if (radius - length > depth) {
        depth = radius - length;
        t = 0;
        nx = length ? px / length : 1;
        nz = length ? pz / length : 0;
      }
      continue;
    }
    const b = px * dx + pz * dz;
    if (b >= 0) continue;
    const delta = b * b - lengthSq * c;
    if (delta < 0) continue;
    const entry = (-b - Math.sqrt(delta)) / lengthSq;
    if (entry >= t) continue;
    t = entry;
    nx = (px + t * dx) / radius;
    nz = (pz + t * dz) / radius;
  }
  return { t, nx, nz, depth };
}

function slide(body, dx, dz, p, boxes, circles, previousYaw) {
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
        circles
      );
      if (h.t < 1 && (!hit || h.t < hit.t || h.depth > hit.depth)) hit = h;
    }
    if (!hit) {
      body.x += dx;
      body.z += dz;
      return;
    }
    const { t, nx, nz, depth } = hit;
    body.yaw = previousYaw + (body.yaw - previousYaw) * t;
    previousYaw = body.yaw;
    body.x += dx * t + nx * (depth + 0.0001);
    body.z += dz * t + nz * (depth + 0.0001);
    const inward = Math.min(0, dx * nx + dz * nz);
    body.impact = Math.max(body.impact, -inward / H);
    if (p.offset) body.speed *= Math.sqrt(Math.max(0, 1 - inward ** 2 / Math.max(1e-12, dx * dx + dz * dz)));
    dx = (dx - nx * inward) * (1 - t);
    dz = (dz - nz * inward) * (1 - t);
  }
}

export function createMotion(boxes) {
  let remainder = 0,
    reverseDelay = 0,
    obstacles = [];
  const body = {},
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
      braking: false,
      jump: 0,
      vertical: 0
    });
    Object.assign(before, body);
    Object.assign(view, body);
    remainder = reverseDelay = 0;
  }
  reset(0, 0, 0);
  function step({ vehicle, forward, right, sprint, brake, mu, gravity, yaw }) {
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
      const heading = (startYaw + body.yaw) * 0.5;
      dx = -Math.sin(heading) * body.speed * H;
      dz = -Math.cos(heading) * body.speed * H;
    } else {
      body.yaw = yaw;
      const stride = ((sprint ? 7.4 : 3.9) * H) / Math.max(1, Math.hypot(right, forward));
      dx = (right * Math.cos(yaw) - forward * Math.sin(yaw)) * stride;
      dz = (-right * Math.sin(yaw) - forward * Math.cos(yaw)) * stride;
      body.jump = Math.max(0, body.jump + body.vertical * H - (gravity * H * H) / 2);
      body.vertical = body.jump ? body.vertical - gravity * H : 0;
    }
    slide(body, dx, dz, p, boxes, obstacles, vehicle ? startYaw : yaw);
    if (!vehicle) body.speed = Math.hypot(body.x - before.x, body.z - before.z) / H;
  }
  return {
    reset,
    view,
    body,
    obstacles: (list) => {
      obstacles = list || [];
    },
    leap() {
      if (body.jump === 0) body.vertical = 4.8;
    },
    frame(dt, input) {
      remainder += clamp(dt, 0, 0.1);
      while (remainder >= H - 1e-12) {
        Object.assign(before, body);
        step(input);
        remainder -= H;
      }
      const alpha = Math.max(0, remainder / H);
      Object.assign(view, body);
      for (const key of ['x', 'z', 'jump', 'yaw'])
        view[key] = before[key] + (body[key] - before[key]) * alpha;
      return view;
    }
  };
}
