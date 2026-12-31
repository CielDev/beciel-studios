import { place, mul } from '../stage.js';
import { sin, cos, floor, max, PI, rnd, pile, chain } from './kit.js';

const STEP = 5.6, ROOF = 3.2;

export function parking({ far, t, kick, bass, i }) {
  const p = pile(), z = far * .85 + i * 23, first = floor(z / STEP) - 1, lamps = [];
  const x = sin(z * .24) * 1.25;

  for (let k = first; k < first + 9; k++) {
    const zz = k * STEP, close = zz - z < 9;
    for (const c of [-9.4, -3.1, 3.1, 9.4]) p.add('pillar', place(c, 1.55, zz), 0, 1, rnd(k, c), 1);
    // beams between them, half under the top water
    p.add('bar', place(0, ROOF + .02, zz, 0, 0, 0, 12, .16, .2), 0, 0, k, .25);

    for (const s of [-1, 1]) {
      const id = k * 7 + s, a = rnd(id), bob = sin(t * .8 + id) * .04;
      if (a < .8) {
        const float = mul(place(s * (5.7 + a * .5), -.42 + bob, zz + 2.6, 0, s * -PI / 2 + (rnd(id, 2) - .5) * .5, 0), place(0, 0, 0, bob * 1.4 + .03, 0, sin(t * .6 + id) * .04));
        const on = rnd(id, 3) < .55 && sin(t * 1.7 + id * 2) > -.3;
        p.add('car', float, on ? 1.5 + kick * 1.5 : .06, 0, a, 1.7);
        // what the headlights leave in the fog
        if (on) for (let q = 0; q < 3; q++) p.see('puff', mul(float, place(0, .72, 2.7 + q * .55, 0, 0, 0, .55 + q * .30, .24 + q * .13, 1)), .34 - q * .08 + kick * .15, 0, id);
      }
      // and some that parked on the other water
      if (rnd(id, 4) < .4) p.add('car', place(s * 6.1, ROOF + .55 - bob, zz + 2.8, 0, s * 1.2, PI), .04, 0, a + 3, .8);

      // the tubes dont agree on when to be on
      const bad = rnd(id, 5) < .4, on = bad ? (rnd(floor(t * 13), id) < .5 ? .15 : 1) : .85 + .15 * sin(t * 50), glow = (on * .9 + kick * .7) * (rnd(id, 6) < .92 ? 1 : 0);
      const tx = s * 1.55, ty = 2.62 + sin(t * .7 + id) * .03;
      p.add('tube', place(tx, ty, zz + 2.8, sin(t * .5 + id) * .05, 0, 0, 1.1), glow * 1.5, 0, a, .7);
      for (const q of [-.6, .6]) p.add('bar', place(tx, (ty + ROOF) / 2 + .06, zz + 2.8 + q, 0, 0, 0, .008, (ROOF - ty) / 2, .008));
      if (zz + 2.8 > z - 1.5 && lamps.length < 4) lamps.push([tx, ty - .1, zz + 2.8, glow * 10]);
    }

    const sway = sin(t * .9 + k) * .12 + kick * .06;
    // across the way, low enough to duck
    if (k % 2) chain(p, [-3.1, 2.7, zz], [3.1, 2.5, zz + .2], 1.0 + sway * .5, .062, !close, k);
    for (const s of [-1, 1]) {
      chain(p, [s * 3.1, 2.4, zz], [s * 3.1, 2.4, zz + STEP], .9 + sway, .055, !close, k + s);
      const hx = s * (.75 + rnd(k, s) * 1.0), hz = zz + 1 + rnd(k, s + 5) * 3, low = .1 + rnd(k, s + 3) * 1.3;
      chain(p, [hx, ROOF, hz], [hx + sway * .8, low, hz + sway], .01, .05, !close, k);
    }
    // a pink phone at the end of one, still on
    if (k % 3 === 0) {
      p.add('phone', place(.75 + sway, .95 + sin(t + k) * .06, zz + 3.6, .1, t * .6 + k, sway + sin(t * 80) * .03 * kick, .33), 1 + kick, 1, k, 1.4);
      chain(p, [.75, ROOF, zz + 3.6], [.75 + sway * .9, 1.62, zz + 3.6], .01, .04, !close, k);
    }
  }
  return {
    ...p,
    cam: { eye: [x, 1.28 + sin(t * .5) * .10, z], to: [sin((z + 5) * .24) * .9, 1.42 + sin(z * .16) * .2, z + 5], roll: cos(z * .24) * -.10, zoom: 1.0 },
    air: [.050, .060, .066, .046 - .01 * bass],
    lamps, wet: [[0, -1], [ROOF, 1]],
    ring: [.75, 1, max(z + 2, (floor(z / STEP) + 1) * STEP)],
  };
}
