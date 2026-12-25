import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../src/xrmath.js';
const near = (a, b, e = 1e-9) => [a].flat().forEach((v, i) => assert.ok(Math.abs(v - [b].flat()[i]) < e, `${a} is not ${b}`));
const rad = Math.PI / 180;

test('distance in chapter 2', () => near(m.distance([0, 1.6, 0], [0, 2.4, -3]), 3.1048, 1e-3));
test('dot product in chapter 3', () => near(m.angleBetween([0, 0, -1], [Math.sin(60 * rad), 0, -Math.cos(60 * rad)]), 60 * rad));
test('forward x up = right', () => near(m.cross([0, 0, -1], [0, 1, 0]), [1, 0, 0]));
test('quaternion in chapter 5', () => near(m.fromAxisAngle([0, 1, 0], 40 * rad), [0, 0.342, 0, 0.9397], 1e-3));
test('a positive turn around Y goes to the left', () => near(m.rotate(m.fromAxisAngle([0, 1, 0], 90 * rad), [0, 0, -1]), [-1, 0, 0]));
test('order of turns matters', () => {
  const yaw = m.fromAxisAngle([0, 1, 0], 90 * rad), pitch = m.fromAxisAngle([1, 0, 0], 90 * rad);
  assert.ok(m.distance(m.rotate(m.multiply(yaw, pitch), [0, 0, -1]), m.rotate(m.multiply(pitch, yaw), [0, 0, -1])) > 1);
});
test('slerp takes the short way', () => {
  const a = m.fromAxisAngle([0, 1, 0], 0), b = m.scale(m.fromAxisAngle([0, 1, 0], 60 * rad), -1);
  near(m.rotate(m.slerp(a, b, 0.5), [0, 0, -1]), m.rotate(m.fromAxisAngle([0, 1, 0], 30 * rad), [0, 0, -1]));
});
test('letting go does not move the object', () => {
  const hand = { p: [0.2, 1.1, -0.4], q: m.fromAxisAngle([1, 2, 0.5], 1.1) }, cup = { p: [0.5, 0.9, -0.7], q: m.fromAxisAngle([0, 1, 1], 0.4) };
  const back = m.toWorld(hand, m.toLocal(hand, cup));
  near(back.p, cup.p); near(back.q, cup.q);
});
test('ray in chapter 7', () => {
  near(m.rayToFloor([0, 1.2, 0], [0, -Math.sin(25 * rad), -Math.cos(25 * rad)]), [0, 0, -2.5734], 1e-3);
  assert.equal(m.rayToFloor([0, 1.2, 0], [0, 0.1, -1]), null);
});
test('field of view in chapter 8', () => { near(m.visibleWidth(50 * rad, 2), 1.865, 1e-3); near(m.visibleWidth(100 * rad, 2), 4.767, 1e-3); });
test('eyes in chapter 9', () => { near(m.eyeTurn(0.5) / rad, 7.21, 0.01); near(m.eyeTurn(2) / rad, 1.8, 0.01); });
test('damping does not depend on frame rate', () => {
  const run = (fps) => { let v = 0; for (let i = 0; i < fps; i++) v = m.damp(v, 1, 5, 1 / fps); return v; };
  near(run(72), run(120));
});
