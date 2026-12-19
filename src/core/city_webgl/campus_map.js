// Project the static campus once onto a 1 m walking grid. Ground, water and walls
// share the same coordinates for routing and close-range collision queries.
export function campusMap(T, root, walls) {
  const W = 464,
    H = 396,
    cells = new Uint8Array(W * H);
  const index = (x, z) => Math.round(x) + 207 + (Math.round(z) + 217) * W;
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
  fill(189, 253, -179, 149, 1);
  fill(126, 190, 23, 33, 1);
  fill(211, 231, -197, -178, 1);
  for (const w of walls)
    fill(Math.max(-205, w.left), Math.min(254, w.right), Math.max(-215, w.top), Math.min(175, w.bottom), 2);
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
  let lastKey, lastRoute;
  function path(x, z, tx, tz) {
    const key = index(x, z) + cells.length * index(tx, tz);
    if (lastKey === key) return lastRoute;
    lastKey = key;
    lastRoute = search(x, z, tx, tz);
    return lastRoute;
  }
  function search(x, z, tx, tz) {
    const from = index(x, z),
      to = index(tx, tz),
      q = new Int32Array(cells.length),
      prev = new Int32Array(cells.length);
    let read = 0,
      end = 1;
    q[0] = from;
    prev[from] = -1;
    while (read < end) {
      const i = q[read++];
      if (i === to) {
        const points = [];
        for (let j = i; j !== -1; j = prev[j]) points.push([(j % W) - 207, Math.floor(j / W) - 217]);
        return points.reverse();
      }
      for (const delta of moves) {
        const j = i + delta;
        if (cells[j] === 1 && !prev[j]) {
          prev[j] = i;
          q[end++] = j;
        }
      }
    }
    return [];
  }
  return { tile, path, nearby, safeStart };
}
