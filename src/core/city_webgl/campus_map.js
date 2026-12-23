import { waterfront, quayEast } from './district_layout.js';
// Project the static campus once onto a 1 m walking grid. Ground, water and walls
// share the same coordinates for routing and close-range collision queries.
export function campusMap(T, root, walls) {
  const W = quayEast + 210,
    H = 396,
    cells = new Uint8Array(W * H);
  const index = (x, z) => {
    const col = Math.round(x) + 207,
      row = Math.round(z) + 217;
    return col < 0 || col >= W || row < 0 || row >= H ? -1 : col + row * W;
  };
  const tile = (x, z) => cells[index(x, z)];
  const a = new T.Vector3(),
    b = a.clone(),
    c = a.clone();
  root.traverse((o) => {
    if (
      !o.isMesh ||
      o.isInstancedMesh ||
      /sea|leaf|canopy|headlight|taillight/.test(o.material?.name) ||
      /Tekne|Vagon|Turbin|Yuzeyi|Ziyaret|Insanlar/.test(o.name)
    )
      return;
    const attr = o.geometry.attributes.position,
      idx = o.geometry.index;
    const vertex = (v, i) => v.fromBufferAttribute(attr, idx ? idx.getX(i) : i).applyMatrix4(o.matrixWorld);
    for (let i = 0, n = idx ? idx.count : attr.count; i < n; i += 3) {
      vertex(a, i);
      vertex(b, i + 1);
      vertex(c, i + 2);
      const low = Math.min(a.y, b.y, c.y),
        high = Math.max(a.y, b.y, c.y);
      if (high < 1.4 || low > 5.6) continue;
      const ux = b.x - a.x,
        uz = b.z - a.z,
        vx = c.x - a.x,
        vz = c.z - a.z;
      const area = ux * vz - uz * vx;
      const left = Math.max(-205, Math.ceil(Math.min(a.x, b.x, c.x))),
        right = Math.min(187, Math.max(a.x, b.x, c.x));
      if (low < 3.8 && high > 4.8 && Math.abs(area) < 0.5) {
        // Intersect vertical façades with a horizontal slice at torso height.
        const hits = [];
        for (const [p, q] of [
          [a, b],
          [b, c],
          [c, a]
        ]) {
          if (p.y > 4.5 === q.y > 4.5) continue;
          const t = (4.5 - p.y) / (q.y - p.y);
          hits.push([p.x + t * (q.x - p.x), p.z + t * (q.z - p.z)]);
        }
        if (hits.length === 2) {
          const [[x, z], [xx, zz]] = hits,
            n = Math.ceil(2 * Math.hypot(xx - x, zz - z));
          for (let j = 0; j <= n && n > 0; j++) {
            const X = x + ((xx - x) * j) / n,
              Z = z + ((zz - z) * j) / n;
            if (X >= -205 && X <= 187 && Z >= -215 && Z <= 175) cells[index(X, Z)] = 2;
          }
        }
      }
      if (Math.abs(area) < 0.1 || high > 4.4) continue;
      for (
        let z = Math.max(-215, Math.ceil(Math.min(a.z, b.z, c.z)));
        z <= Math.min(175, Math.max(a.z, b.z, c.z));
        z++
      )
        for (let x = left; x <= right; x++) {
          const u = ((x - a.x) * vz - (z - a.z) * vx) / area,
            v = ((z - a.z) * ux - (x - a.x) * uz) / area;
          if (u < -0.0001 || v < -0.0001 || u + v > 1.0001) continue;
          const y = a.y + u * (b.y - a.y) + v * (c.y - a.y);
          if (y >= 1.4 && y < 3.9) cells[index(x, z)] ||= 1;
        }
    }
  });
  function fill(l, r, t, b, val) {
    if (l > r || t > b) return;
    for (let z = Math.ceil(t); z <= b; z++)
      cells.fill(val, index(Math.ceil(l), z), index(Math.floor(r), z) + 1);
  }
  for (const [l, r, t, b] of waterfront) fill(l, r, t, b, 1);
  fill(126, 190, 23, 33, 1);
  fill(216, 226, -215, -178, 1);
  fill(175, 226, 151, 161, 1);
  fill(175, 185, 67, 161, 1);
  fill(122, 185, 67, 77, 1);
  for (const w of walls)
    fill(
      Math.max(-205, w.left),
      Math.min(quayEast, w.right),
      Math.max(-215, w.top),
      Math.min(175, w.bottom),
      2
    );
  // Static obstacles have a second, coarser spatial index. Keep the exact
  // collider list for the quay. In the campus only scan nearby wall spans.
  const spans = [];
  for (let z = -215; z < 176; z++) {
    const row = [];
    for (let x = -205; x < 188; x++) {
      if (tile(x, z) === 1) continue;
      const left = x - 0.5;
      while (x < 187 && tile(x + 1, z) !== 1) x++;
      row.push({ left, right: x + 0.5, top: z - 0.5, bottom: z + 0.5 });
    }
    spans.push(row);
  }
  function nearby(x, z, walls) {
    if (x > 194) return;
    for (let r = Math.max(0, Math.floor(z) + 209); r <= Math.min(spans.length - 1, Math.ceil(z) + 221); r++) {
      for (const box of spans[r]) if (box.left < x + 6 && box.right > x - 6) walls.push(box);
    }
  }
  const visited = new Uint8Array(cells.length);
  const queue = new Int32Array(cells.length);
  const moves = [1, -1, W, -W];
  let end = 1;
  queue[0] = index(221, 100);
  visited[queue[0]] = 1;
  for (let r = 0; r < end; r++) {
    for (const delta of moves) {
      const j = queue[r] + delta;
      if (cells[j] === 1 && !visited[j]) {
        visited[j] = 1;
        queue[end++] = j;
      }
    }
  }
  function safeStart(x, z) {
    if (visited[index(x, z)]) return [x, z];
    for (let r = 1; r <= 30; r++)
      for (let dx = -r; dx <= r; dx++)
        for (let dz = -r; dz <= r; dz++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) === r && visited[index(x + dx, z + dz)])
            return [x + dx, z + dz];
        }
    return [221, 100];
  }
  // One reverse search per destination. Reuse the flood-fill queue and
  // trace the current walk without reallocating the grid at every step.
  const next = new Int32Array(cells.length);
  let destination = -1,
    lastOrigin = -1,
    lastRoute = [];
  function path(x, z, tx, tz) {
    const origin = index(x, z),
      target = index(tx, tz);
    if (origin < 0 || target < 0 || cells[target] !== 1) return [];
    if (target !== destination) {
      next.fill(-1);
      queue[0] = target;
      next[target] = target;
      let size = 1;
      for (let i = 0; i < size; i++) {
        const current = queue[i];
        for (const delta of moves) {
          const neighbor = current + delta;
          if (cells[neighbor] !== 1 || next[neighbor] !== -1) continue;
          next[neighbor] = current;
          queue[size++] = neighbor;
        }
      }
      destination = target;
      lastOrigin = -1;
    }
    if (lastOrigin === origin) return lastRoute;
    lastOrigin = origin;
    lastRoute = [];
    // Orbit targets can lie inside an exhibit. Only draw reachable paths.
    if (next[origin] === -1) return lastRoute;
    for (let i = origin; ; i = next[i]) {
      lastRoute.push([(i % W) - 207, Math.floor(i / W) - 217]);
      if (i === target) break;
    }
    return lastRoute;
  }
  return { tile, path, nearby, safeStart };
}
