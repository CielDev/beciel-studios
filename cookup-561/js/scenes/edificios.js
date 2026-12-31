import { place, mul } from '../stage.js';
import { blank, box, ball, rod, shapes, CHROME } from '../mesh.js';
import { hoop, one } from '../props.js';
import { skin, glue, tube, heart } from './bolsos.js';
import { sin, cos, abs, min, max, floor, PI, rnd, mix, ease, pile, chain, wire, rain, path, between } from './kit.js';

const UPPER = 55, SOLE = 56, TREAD = 57, CANVAS = 58, LACE = 59, HIDE = 52;

// how each shoe is cut, from the heel to the toe: x, how tall, half as wide, 1 where the foot goes in
const cuts = {
  zapa: [[-.515, .30, .015, 1], [-.50, .37, .062, 1], [-.44, .39, .105, 1], [-.30, .30, .128, 1], [-.14, .305, .126, 1], [-.03, .34, .122, .7], [.07, .295, .126, 0], [.20, .235, .146, 0], [.33, .20, .158, 0], [.43, .165, .138, 0], [.49, .11, .085, 0], [.515, .02, .01, 0]],
  basket: [[-.515, .52, .015, 1], [-.50, .59, .060, 1], [-.43, .61, .102, 1], [-.29, .53, .122, 1], [-.13, .54, .120, 1], [-.03, .56, .114, .8], [.05, .42, .120, 0], [.17, .265, .146, 0], [.33, .20, .160, 0], [.43, .17, .140, 0], [.49, .11, .085, 0], [.515, .02, .01, 0]],
  plataforma: [[-.50, .20, .02, 1], [-.47, .27, .08, 1], [-.38, .26, .108, 1], [-.20, .16, .108, 1], [.0, .13, .112, 1], [.12, .13, .128, 1], [.20, .165, .142, .4], [.27, .19, .15, 0], [.37, .18, .148, 0], [.46, .13, .10, 0], [.50, .03, .01, 0]],
  bota: [[-.49, 1.02, .02, 1], [-.46, 1.06, .09, 1], [-.36, 1.07, .135, 1], [-.20, 1.05, .150, 1], [-.06, 1.03, .125, 1], [-.01, .98, .10, .6], [.04, .52, .116, 0], [.15, .29, .146, 0], [.32, .21, .160, 0], [.43, .175, .14, 0], [.49, .11, .085, 0], [.515, .02, .01, 0]],
};
const print = [[-.545, .015, 0, 0], [-.52, .09, 0, 0], [-.43, .148, 0, 0], [-.25, .152, 0, 0], [-.05, .142, 0, 0], [.15, .166, 0, 0], [.33, .180, 0, 0], [.45, .152, 0, 0], [.525, .09, 0, 0], [.55, .015, 0, 0]];

// the toe looks up a bit
const lift = x => .07 * max(0, (x - .2) / .34) ** 1.7 + .025 * max(0, (-x - .38) / .16) ** 2;
const deck = x => .155 - .035 * ease((x + .15) / .4) + lift(x) * .75;
const pow = (v, k) => Math.sign(v) * abs(v) ** k;

function shoe(kind, near) {
  const m = blank(), cut = cuts[kind], tall = { plataforma: .09, bota: .07 }[kind] || 0, sport = kind === 'zapa' || kind === 'basket', mat = sport ? UPPER : HIDE;
  const x0 = cut[0][0], x1 = cut[cut.length - 1][0], nu = near ? 84 : 26;
  const at = (a, q) => {
    const x = mix(x0, x1, min(1, max(0, a))), [T, w, o] = path(cut, x), k = abs(q), open = min(1, max(0, o));
    const shut = [sin(k * PI / 2) ** .75, max(0, cos(k * PI / 2)) ** .62];
    const u = (1 - k) / .58, r = (.42 - k) / .16, c = k / .26;
    const hole = k > .42 ? [1 - .16 * u * u + .07 * sin(u * PI), u] : k > .26 ? [.84 - .22 * r, 1 + .05 * sin(r * PI)] : [.62 * c, 1 - .7 * (1 - c ** 4)];
    const h = max(0, T) * mix(shut[1], hole[1], open);
    // heels go in above the ankle and out again at the tab
    const back = ease((-x - .12) / .36) * (.075 * ease((h - .08) / .24) - .035 * ease((h - T + .09) / .09));
    return [x + back, deck(x) - .03 + h, Math.sign(q) * max(0, w) * mix(shut[0], hole[0], open)];
  };
  for (const s of [-1, 1]) skin(m, nu, near ? 22 : 7, mat, (a, b) => at(a, s * (1 - b * .74)));
  skin(m, nu, near ? 16 : 6, sport ? CANVAS : mat, (a, b) => at(a, (b * 2 - 1) * .26));

  const low = x => lift(x) - tall * (kind === 'plataforma' ? 1 + .5 * ease((-x - .02) / .12) : 1);
  skin(m, near ? 72 : 24, near ? 28 : 12, sport ? SOLE : TREAD, (a, b) => {
    const x = -cos(min(1, max(0, a)) * PI) * .55, w = max(.004, path(print, x)[0]), t = b * PI * 2, end = abs(x / .55) ** 9, top = deck(x) - .035 * end, y0 = low(x) + .030 * end, c = pow(cos(t), .4), d = pow(sin(t), .4);
    // thinner in the middle so it doesnt look like a brick
    return [x, (top + y0) / 2 + (top - y0) / 2 * d, w * c * (1 - .06 * d - (sport ? .05 : 0) * cos(d * 1.5))];
  });
  const rows = near ? 15 : 9;
  for (let k = 0; k < rows; k++) {
    const x = -.47 + k / (rows - 1) * .95, w = path(print, x)[0] * .92, y = low(x) - .010;
    if (near) for (const q of [-1, 0, 1]) glue(m, one(box, [0, 0, 0], [.022, .017, w * .30], .004, TREAD, 1), place(x, y, q * w * .66, 0, k % 2 ? .5 : -.5, 0));
    else box(m, [x, y, 0], [.030, .016, w], 0, TREAD, 1);
  }

  if (kind === 'plataforma') {
    // two straps with a buckle
    for (const x of [-.02, .10]) {
      tube(m, HIDE, near ? 8 : 4, near ? 24 : 8, .020, b => [x, deck(x) + .02 + sin(b * PI) * .215, -cos(b * PI) * .125]);
      for (const s of [-1, 1]) box(m, [x, deck(x) + .14, s * .118], [.034, .030, .014], .006, CHROME, near ? 2 : 1);
    }
  } else {
    const h = path(cut, -.06)[0] + deck(-.06);
    box(m, [0, 0, 0], [.034, .135, .080], .03, sport ? CANVAS : mat, near ? 6 : 2, ([x, y, z]) => [x - .035 - y * .25 + y * y * (y > 0 ? 2.4 : 0), y + h + .015, z * (1 + y * .8)]);
    const holes = kind === 'zapa' ? 6 : kind === 'basket' ? 8 : 10, spot = (k, s) => {
      // same distance between them going up the ankle, not along x
      const e = k / (holes - 1), last = kind === 'zapa' ? .02 : kind === 'basket' ? .0 : .005, x = mix(.27, last, e ** (kind === 'zapa' ? 1 : .55));
      const p = at((x - x0) / (x1 - x0), .30);
      return [p[0] + .008, p[1] + .010, s * max(.055, p[2])];
    };
    for (let k = 0; k < holes; k++) for (const s of [-1, 1]) {
      const a = spot(k, s), b = spot(min(holes - 1, k + 1), -s);
      if (near) hoop(m, .013, .005, CHROME, 10, 4, 0, PI * 2, a);
      tube(m, LACE, near ? 6 : 3, near ? 8 : 2, near ? .0125 : .015, t => [mix(a[0], b[0], t) + .016 * sin(t * PI), mix(a[1], b[1], t) + .022 * sin(t * PI), mix(a[2], b[2], t)]);
    }
    if (kind === 'bota') for (const y of [.40, .66, .92]) {
      const ring = b => [-.235 + cos(b * PI * 2) * .262, y + cos(b * PI * 2) * .02, sin(b * PI * 2) * .160];
      tube(m, HIDE, near ? 6 : 4, near ? 36 : 14, .021, ring);
      for (const s of [-1, 1]) box(m, [-.235, y, s * .172], [.045, .038, .014], .008, CHROME, near ? 2 : 1);
    }
    if (near && sport) {
      const pin = heart(8);
      glue(m, pin, place(-.004, h + .085, 0, 0, PI / 2, 0, .030));
      for (const s of [-1, 1]) glue(m, pin, place(-.33, deck(-.36) + .17, s * .132, 0, 0, 0, .040, .040, .03));
    }
  }
  return m;
}

function knot() {
  const m = blank();
  for (let k = 0; k < 3; k++) {
    const h = blank();
    hoop(h, .034, .015, LACE, 14, 6);
    glue(m, h, place(k * .026 - .026, 0, 0, .3 * k, PI / 2 + k * .3 - .3, 0));
  }
  ball(m, [0, -.05, 0], [.052, .038, .042], LACE, 9, 6);
  // the ends nobody tied
  for (const s of [-1, 1]) tube(m, LACE, 5, 8, .012, b => [s * b * .10, -.05 - b * b * .17, .03 + b * .03]);
  return m;
}

for (const kind in cuts) shapes[kind] = shoe(kind, true), shapes[kind + 'Lejos'] = shoe(kind, false);
Object.assign(shapes, { nudo: knot(), cordon: one(rod, [0, -1, 0], 1, 2, LACE, 6) });

// where the laces come out of each one
const top = { zapa: .47, basket: .68, plataforma: .37, bota: 1.10 };

const street = z => sin(z * .07) * 1.1;

function pair(p, [x, y, z], id, t, bass, d, size, close) {
  const r = rnd(id, 3) * (close ? .8 : 1), kind = r < .56 ? 'zapa' : r < .82 ? 'basket' : r < .92 ? 'plataforma' : 'bota', name = d < 4.5 ? kind : kind + 'Lejos';
  const tint = rnd(id, 5), pink = rnd(id, 6) < .16 ? 1 : 0, turn = (rnd(id, 7) - .5) * 1.1 + sin(t * (.35 + rnd(id, 8) * .4) + id) * .35;
  p.add('nudo', place(x, y, z, 0, 0, 0, size * 1.25), 0, 0, tint);
  for (const s of [-1, 1]) {
    const pace = 1.1 + rnd(id, s + 10) * .9, amp = .07 + bass * .17, long = (.34 + rnd(id, 12) * .4 + (s > 0 ? .30 : 0)) * size;
    const arm = place(x, y, z, sin(t * pace * .8 + id) * amp, 0, sin(t * pace + id * 2 + s) * amp + s * .16);
    const at = mul(arm, place(s * .19 * size * sin(turn), -long, s * .19 * size * cos(turn), 0, turn + (s > 0 ? .25 : PI - .5), -.28 - rnd(id, s + 14) * .3, size)), out = mul(at, place(-.02, -top[kind], 0));
    p.add(name, out, bass, pink, tint, 1.5);
    for (const q of [-.06, .06]) {
      const k = mul(at, place(0, -.02, q));
      p.add('cordon', between([k[3], k[7], k[11]], [x + q * .3, y - .03 * size, z], .0125 * size), 0, 0, tint);
    }
  }
}

// a flooded street with more water for a sky, falling along it
export function edificios({ far, t, kick, bass, ring, i }) {
  const p = pile(), z = far * .62 + i * 41, STEP = 5, first = floor(z / STEP) - 1, SKY = 9.5, high = 4.1 + sin(t * .23) * .8;
  for (let k = first; k < first + 13; k++) {
    const zz = k * STEP;
    for (const s of [-1, 1]) {
      const id = k * 9 + s, a = rnd(id), x = s * (4.5 + a * 1.1) + street(zz), front = x - s * 1.8, lit = .95 + kick * .9 + ring * .7;
      p.add('block', place(x, 4.5, zz, 0, (rnd(id, 2) - .5) * .08, 0, 1.8, 9, 2.32), lit, .92, a);
      p.add('block', place(s * 10.5, 7, zz + 1, 0, 0, 0, 2.6, 12, 2.2), lit * .8, 1.1, a + 5);
      for (let q = 0; q < 5; q++) {
        const y = .9 + q * 1.85 + rnd(id, q) * .5, dz = (rnd(id, q + 9) - .5) * 3.6;
        if (rnd(id, q + 20) < .55) {
          // balcony, with somebodys phone left on the rail now and then
          p.add('slab', place(front - s * .32, y, zz + dz, 0, 0, 0, .34, .04, .62), 0, 0, a);
          for (let r = -3; r < 4; r++) p.add('bar', place(front - s * .64, y + .24, zz + dz + r * .2, 0, 0, 0, .009, .24, .009), 0, 0, 0, .7);
          p.add('bar', place(front - s * .64, y + .48, zz + dz, 0, 0, 0, .014, .014, .62));
          if (rnd(id, q + 30) < .3) p.add(abs(zz - z) < 9 ? 'phone' : 'phoneFar', place(front - s * .5, y + .30, zz + dz, 0, s * -1.2 + sin(t * 80) * .05 * (kick + ring), 0, .2), .9 + kick, 1, a, 1.4);
        } else p.add('slab', place(front - s * .14, y, zz + dz, 0, 0, 0, .16, .15, .24), 0, 0, a + q, .8);
      }
    }
    // half the letters gave up years ago
    for (const s of [-1, 1]) if (rnd(k, s + 60) < .6) {
      const id = k * 3 + s, wall = s * (4.5 + rnd(k * 9 + s) * 1.1) + street(zz) - s * 1.8, h = 3.0 + rnd(id, 61) * 3.4, flat = rnd(id, 62) < .25;
      if (flat) p.add('signWide', place(wall - s * .12, h, zz + 1.2, 0, s * PI / 2, 0, .75), .8 + kick * .7, (k + 20) % 4, rnd(id, 63), 1);
      else p.add('sign', place(wall - s * .52, h, zz + 2.25, 0, s < 0 ? PI : 0, sin(t * .5 + k) * .012, .52, .5, .5), .85 + kick * .7, (k * 2 + s + 60) % 6, rnd(id, 64), 1);
      if (rnd(id, 65) < .4) p.add('vending', place(wall - s * .42, .15, zz - 1.6, 0, s * PI / 2, 0, .9), 1.1 + kick * .4, 7, k, 1.2);
    }
    const y = 2.4 + rnd(k) * 5, sway = sin(t * .8 + k) * .16 + kick * .1;
    if (k % 3 === 0) chain(p, [-3 + street(zz), y, zz], [3 + street(zz), y + (rnd(k, 2) - .5) * 1.6, zz + 1.4], .8 + sway * .4, .05, zz - z > 9, k);
    // cables from side to side, the whole block has thrown theirs up there
    for (let w = 0; w < 2; w++) {
      const id = k * 7 + w * 3, c = zz + w * 2.6, h = 3.2 + ((k * 2 + w) * .618 % 1 + 1) % 1 * 4.4, drop = .30 + bass * .05;
      const a = [-3.2 + street(c), h, c], b = [3.2 + street(c), h + (rnd(id, 2) - .5) * 1.4, c + .8], many = 1 + floor(rnd(id, 1) * 3);
      // one went across the lens. it moves over while its still far
      const off = (a[1] + b[1]) / 2 - drop - high, move = max(0, .8 - abs(off)) * (off < 0 ? -1 : 1) * ease((5 - c + z) / 3.5);
      a[1] += move;
      b[1] += move;
      wire(p, a, b, drop, .012);
      for (let q = 0; q < many; q++) {
        const x = (q + .5 + (rnd(id, q + 20) - .5) * .6) / many * .8 + .1, on = [mix(a[0], b[0], x), mix(a[1], b[1], x) - drop * 4 * x * (1 - x), mix(a[2], b[2], x)];
        // out of the way, you ended up inside one of them
        const mid = street(c) + .1, side = on[0] - mid;
        if (abs(h - 5) < 1.7 && abs(side) < 1.25) on[0] = mid + (side < 0 ? -1.25 : 1.25);
        pair(p, on, id * 5 + q, t, bass, on[2] - z, .84);
      }
    }
    // and these go right past your face
    const s = k % 2 ? 1 : -1, c = zz + 3.6, x = street(c) + s * (1.05 + rnd(k, 4) * .3), h = 5.55 + rnd(k, 5) * .5;
    wire(p, [-3.2 + street(c), h + .25, c - .3], [3.2 + street(c), h + .25, c + .3], .25, .016);
    pair(p, [x, h, c], k * 13 + 2, t, bass, c - z, .72, true);
    // chains straight down close to the way
    const cx = street(zz) + (k % 2 ? 1.0 : -1.1);
    if (k % 2) chain(p, [cx, SKY, zz + 2], [cx + sway, 3.1 + rnd(k, 6) * 2.2, zz + 2 + sway], .01, .045, zz - z > 7, k);
  }
  rain(p, [street(z + 4), 4, z + 4], t, 90, 4, .10 + bass * .12);
  const eye = [street(z) + sin(t * .4) * .35, high, z], to = [street(z + 6), 4.3 + sin(t * .31 + i) * 1.5, z + 6];
  return {
    ...p,
    cam: { eye, to, roll: sin(t * .19 + i) * .34, zoom: .82 },
    air: [.040, .050, .056, .044 - .008 * bass],
    lamps: [[eye[0] + .4, eye[1] + 1.1, z - .3, 2.4 + kick], [street(z + 6), 8.1, z + 5.6, 16 + 11 * kick], [street(z + 15) + 2.2, 7.6, z + 15, 34], [street(z + 26) - 1.8, 7.2, z + 26, 70]],
    wet: [[.2, -1], [SKY, 1]], trail: .5,
    door: [street(z + 9) - 2.8, 4.4, z + 9],
  };
}
