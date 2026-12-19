// Signed curvature of the circumcircle through three nearby horizontal samples.
export function curvature(a, b, c) {
  const x = b.x - a.x,
    z = b.z - a.z,
    u = c.x - b.x,
    v = c.z - b.z;
  const denominator = Math.hypot(x, z) * Math.hypot(u, v) * Math.hypot(x + u, z + v);
  return denominator > 1e-8 ? (2 * (x * v - z * u)) / denominator : 0;
}

// Distances are unwrapped. Interpolate the crossing even across the track seam.
export function crossing(from, to, gate, length, start, end) {
  if (!(to > from && length > 0)) return null;
  const next = gate + (Math.floor((from - gate) / length) + 1) * length;
  return next <= to ? start + ((end - start) * (next - from)) / (to - from) : null;
}
