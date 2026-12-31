import { place, mul } from '../stage.js';
import { strap } from '../cositas.js';
import { sin, cos, min, floor, exp, PI, rnd, pile, chain } from './kit.js';

const GAP = .8, AROUND = 13;

const bend = z => [sin(z * .15) * 1.5 + sin(z * .061) * 1.8, cos(z * .12) * .9];

export function tunel({ far, t, kick, bass, ring, i }) {
  const p = pile(), z = far * .95 + i * 37, wave = z + (1 - kick) * 13;

  const call = (x, y, zz, id, size, wild) => {
    const near = zz - z, a = rnd(id), b = rnd(id, 2), pink = a < .13 ? 1 : 0;
    // like theres no gravity, each one at its own pace
    const dx = sin(t * (.21 + a * .2) + id) * .13, dy = cos(t * (.17 + b * .2) + id * 2) * .12;
    // the kick runs down the tunnel switching screens on
    const lit = exp(-((zz - wave) ** 2) * .16) * (.3 + kick) + (sin(t * (.7 + b) + id) > .25 ? .55 : .05) + ring * .5;
    const spin = t * (wild ? .22 + a * .2 : .07 + a * .12) * (b < .5 ? 1 : -1);
    const at = mul(place(x + dx, y + dy, zz + dx * .6, 0, 0, 0), place(0, 0, 0, (b - .5) * 1.5 + spin * .7, (rnd(id, 5) - .5) * 1.9 + spin, (a - .5) * 5 + t * (b - .5) * .25, size));
    if (near < 5 && b > .72) strap(p, at, t, id, size * .42);
    p.add(near > 7 ? 'phoneFar' : 'phone', at, min(1.5, lit * (pink ? 1.15 : 1)), pink, a, pink ? 1.25 : 1);
  };

  const from = floor(z / GAP) - 1;
  for (let k = from; k < from + 38; k++) {
    const zz = k * GAP, [cx, cy] = bend(zz);
    for (let q = 0; q < AROUND; q++) {
      const id = k * 31 + q, a = (q + rnd(k) + (rnd(id, 7) - .5) * .5) / AROUND * PI * 2 + sin(t * .2 + k * .1) * .15;
      const r = 2.15 + rnd(id, 3) * .8 + kick * .10 * sin(id);
      call(cx + cos(a) * r, cy + sin(a) * r * .86, zz + (rnd(id, 4) - .5) * .7, id, .40 + .12 * rnd(id, 6));
      if (q % 2) call(cx + cos(a + .3) * (r + 1.7), cy + sin(a + .3) * (r + 1.5), zz, id + .5, .62);
    }
    // the ones that got loose, these go past your ear
    if (k % 2 === 0) {
      const a = k * 2.4 + t * .15, r = .85 + rnd(k, 8) * .55;
      call(cx + cos(a) * r, cy + sin(a) * r, zz, k * 31 + .7, .27 + .1 * rnd(k, 9), true);
    }
  }
  // two chains twisted along the whole thing
  for (let s = 0; s < 2; s++) for (let k = floor(z / 2) - 1; k < floor(z / 2) + 9; k++) {
    const pin = n => {
      const [x, y] = bend(n * 2), a = n * .75 + s * PI + .4;
      return [x + cos(a) * 1.72, y + sin(a) * 1.55, n * 2];
    };
    chain(p, pin(k), pin(k + 1), .12 + .06 * sin(t * 2 + k), .042, k * 2 - z > 5, s);
  }

  const [ex, ey] = bend(z), [tx, ty] = bend(z + 4.5), [lx, ly] = bend(z + 2.2), [mx, my] = bend(z + 9);
  return {
    ...p, bare: 1, light: 1,
    cam: { eye: [ex + sin(t * .7) * .18, ey + cos(t * .55) * .14, z], to: [tx, ty, z + 4.5], roll: sin(z * .13) * .35, zoom: .92 },
    air: [.042, .051, .057, .075 - .012 * bass],
    lamps: [[ex, ey + .5, z - .4, 1.1], [lx + sin(t) * .6, ly, z + 2.4, 3 + 2 * kick], [mx, my, z + 9, 13 + 10 * kick], [mx, my, z + 17, 40]],
    ring: [...bend(z + 3), z + 3],
  };
}
