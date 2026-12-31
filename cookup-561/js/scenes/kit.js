import { place, mul } from '../stage.js';

export const { sin, cos, abs, min, max, floor, exp, PI, hypot, atan2 } = Math;

export const rnd = (a, b = 0) => {
  const v = sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - floor(v);
};
export const ease = x => {
  x = min(1, max(0, x));
  return x * x * (3 - 2 * x);
};
export const mix = (a, b, k) => a + (b - a) * k;

// goes through a list of [second, x, y, z] without stopping at any of them
export function path(list, s) {
  let k = 0;
  while (k < list.length - 2 && list[k + 1][0] < s) k++;
  const p = list[max(0, k - 1)], a = list[k], b = list[k + 1], n = list[min(list.length - 1, k + 2)];
  const x = min(1, max(0, (s - a[0]) / (b[0] - a[0]))), x2 = x * x, x3 = x2 * x, d = b[0] - a[0];
  return [1, 2, 3].map(i => {
    const ta = (b[i] - p[i]) / (b[0] - p[0]) * d, tb = (n[i] - a[i]) / (n[0] - a[0]) * d;
    return (2 * x3 - 3 * x2 + 1) * a[i] + (x3 - 2 * x2 + x) * ta + (3 * x2 - 2 * x3) * b[i] + (x3 - x2) * tb;
  });
}

// a pile of things to draw. light, pink, seed and dark are the 4 extras of each one
export function pile() {
  const solid = {}, clear = {};
  const into = (list, name, at, [light = 0, pink = 0, seed = 0, dark = 1]) => (list[name] = list[name] || []).push(...at, light, pink, seed, dark);
  return {
    solid, clear,
    add: (name, at, ...more) => into(solid, name, at, more),
    see: (name, at, light = 0, pink = 1, seed = 0) => into(clear, name, at, [light, pink, seed, 1]),
  };
}

// a stick between two points. shapes that lie along y and are 1 half long
export function between(a, b, thick, deep = thick) {
  const d = b.map((v, k) => v - a[k]), len = hypot(...d), flat = hypot(d[0], d[2]);
  return mul(place((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 0, atan2(d[0], d[2]), 0), place(0, 0, 0, atan2(flat, d[1]), 0, 0, thick, len / 2, deep));
}

// chain hanging between two points, sag is how much it drops in the middle
export function chain(p, a, b, sag, size, far, seed = 0, dark = 1) {
  const long = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + sag * sag * 1.5, n = max(2, Math.round(long / (size * 3.3)));
  const at = k => {
    const x = k / n;
    return [mix(a[0], b[0], x), mix(a[1], b[1], x) - sag * 4 * x * (1 - x), mix(a[2], b[2], x)];
  };
  for (let k = 0; k < n; k++) {
    const u = at(k), v = at(k + 1), d = v.map((q, i) => q - u[i]);
    const turn = mul(place((u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2, 0, atan2(d[0], d[2]), 0), place(0, 0, 0, atan2(hypot(d[0], d[2]), d[1]), 0, 0));
    p.add(far ? 'linkFar' : 'link', mul(turn, place(0, 0, 0, 0, k % 2 * PI / 2 + .4, 0, size)), 0, 0, seed + k * .1, dark);
  }
}

// same but a cable
export function wire(p, a, b, sag, thick, n = 7) {
  const at = x => [mix(a[0], b[0], x), mix(a[1], b[1], x) - sag * 4 * x * (1 - x), mix(a[2], b[2], x)];
  for (let k = 0; k < n; k++) p.add('cable', between(at(k / n), at((k + 1) / n), thick));
}

// falls round a point, wide is how far it goes to each side
export function rain(p, [x, y, z], t, n, wide, light) {
  for (let k = 0; k < n; k++) {
    const h = wide * 2, drop = (rnd(k, 3) * h + t * (7 + rnd(k, 4) * 3)) % h, r = .4 + rnd(k) * wide;
    p.add('glow', place(x + cos(k * 2.4) * r, y + wide - drop, z + sin(k * 2.4) * r, 0, 0, .03, .0028, .15, .0028), light);
  }
}

// the phones curly cord
export function curl(p, a, b, sag, r, turns, thick = .012) {
  const n = turns * 7, at = k => {
    const x = k / n, w = k / 7 * PI * 2;
    return [mix(a[0], b[0], x) + cos(w) * r, mix(a[1], b[1], x) - sag * 4 * x * (1 - x) + sin(w) * r * .6, mix(a[2], b[2], x) + sin(w) * r];
  };
  for (let k = 0; k < n; k++) p.add('cable', between(at(k), at(k + 1), thick), 0, 0, 0, 4);
}
