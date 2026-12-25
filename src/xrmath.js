// Small, readable XR maths. No dependencies. Vectors are [x, y, z], quaternions are [x, y, z, w].
// Y is up, -Z is forward, units are metres and radians.
export const add = (a, b) => a.map((v, i) => v + b[i]);
export const sub = (a, b) => a.map((v, i) => v - b[i]);
export const scale = (a, k) => a.map((v) => v * k);
export const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
export const length = (a) => Math.sqrt(dot(a, a));
export const normalize = (a) => scale(a, 1 / (length(a) || 1));
export const distance = (a, b) => length(sub(a, b));
export const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];

// Angle between two directions. The clamp matters: rounding can give 1.0000001, and acos of that is NaN.
export const angleBetween = (a, b) => Math.acos(Math.min(1, Math.max(-1, dot(normalize(a), normalize(b)))));

export function fromAxisAngle(axis, angle) {
  const s = Math.sin(angle / 2);
  return [...scale(normalize(axis), s), Math.cos(angle / 2)];
}
// Do `b` first, then `a`. Order matters.
export function multiply([ax, ay, az, aw], [bx, by, bz, bw]) {
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz
  ];
}
export const conjugate = ([x, y, z, w]) => [-x, -y, -z, w]; // the opposite turn
export function rotate(q, v) {
  const u = q.slice(0, 3), t = scale(cross(u, v), 2);
  return add(add(v, scale(t, q[3])), cross(u, t));
}
export function slerp(a, b, t) {
  let c = dot(a, b);
  if (c < 0) { b = scale(b, -1); c = -c; }        // q and -q are the same turn: take the short way
  if (c > 0.9995) return normalize(a.map((v, i) => v + (b[i] - v) * t));
  const angle = Math.acos(c), s = Math.sin(angle);
  return add(scale(a, Math.sin((1 - t) * angle) / s), scale(b, Math.sin(t * angle) / s));
}

// Poses are { p: position, q: rotation }.
export const toWorld = (parent, child) => ({ p: add(parent.p, rotate(parent.q, child.p)), q: multiply(parent.q, child.q) });
export function toLocal(parent, world) {
  const back = conjugate(parent.q);
  return { p: rotate(back, sub(world.p, parent.p)), q: multiply(back, world.q) };
}

export function rayToFloor(origin, direction, floorY = 0) {
  if (direction[1] >= -1e-6) return null;         // level or upwards: never reaches the floor
  return add(origin, scale(direction, (floorY - origin[1]) / direction[1]));
}
export const visibleWidth = (fov, away) => 2 * away * Math.tan(fov / 2);
export const sizeForAngle = visibleWidth;          // the same triangle, used for text size
export const eyeTurn = (away, ipd = 0.063) => 2 * Math.atan(ipd / 2 / away);

// Smoothing that behaves the same at 72, 90 and 120 frames per second.
export const damp = (from, to, rate, seconds) => from + (to - from) * (1 - Math.exp(-rate * seconds));
