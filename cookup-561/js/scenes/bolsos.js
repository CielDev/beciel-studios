import { place, mul } from '../stage.js';
import { blank, sheet, box, ball, lathe, cross, sub, shapes, RUBBER, PLASTIC } from '../mesh.js';
import { hoop } from '../props.js';
import { pastilla } from '../cositas.js';
import { sin, cos, abs, min, max, floor, exp, hypot, atan2, PI, rnd, pile, chain, rain, path, between } from './kit.js';

const QUILT = 50, FLAP = 51, HIDE = 52, METAL = 53, LINING = 54;

// half of the bag at a height, it gets thinner going up
const wideAt = y => .515 - y * .13, deepAt = y => .155 - y * .16 + .018 * cos(y * 4.6);
const puffy = (x, y) => abs(sin(PI * (x / .165 + y / .19)) * sin(PI * (x / .165 - y / .19))) ** .6 * .024;

// a sheet that works out its own normals
export function skin(m, nu, nv, mat, at) {
  const e = .002;
  sheet(m, nu, nv, mat, (a, b) => {
    const n = cross(sub(at(a + e, b), at(a - e, b)), sub(at(a, min(1, b + e)), at(a, max(0, b - e))));
    // where everything ends in one point theres no normal, and one nan eats the whole trail
    return [at(a, b), hypot(...n) > 1e-12 ? n : [0, 1, 0]];
  });
}

export function glue(m, piece, k) {
  const base = m.v.length / 7, { v } = piece;
  for (let q = 0; q < v.length; q += 7) {
    const [x, y, z, a, b, c, mat] = v.slice(q, q + 7);
    for (const r of [0, 4, 8]) m.v.push(k[r] * x + k[r + 1] * y + k[r + 2] * z + k[r + 3]);
    const n = [0, 4, 8].map(r => k[r] * a + k[r + 1] * b + k[r + 2] * c), l = hypot(...n) || 1;
    m.v.push(...n.map(w => w / l), mat);
  }
  for (const i of piece.i) m.i.push(i + base);
}

// walks round a rectangle with round corners, gives back the point and which way is out
function round(X, Z, r, a) {
  const c = r * PI / 2, sides = [X - r, Z - r, X - r, Z - r];
  let s = ((a % 1) + 1) % 1 * (4 * (X + Z - 2 * r) + 4 * c), k = 0;
  while (k < 3 && s > 2 * sides[k] + c) s -= 2 * sides[k++] + c;
  const long = sides[k], far = k % 2 ? X : Z, t = max(0, s - 2 * long) / r;
  const u = min(s, 2 * long) - long + sin(t) * r, v = far - r + cos(t) * r, n = sin(t), o = cos(t);
  return [[u, -v, n, -o], [v, u, o, n], [-u, v, -n, o], [-v, -u, -o, -n]][k];
}

export function tube(m, mat, nu, nv, r, at) {
  skin(m, nu, nv, mat, (a, b) => {
    const p = at(b), d = sub(at(min(1, b + .01)), at(max(0, b - .01))), l = hypot(...d), t = d.map(v => v / l);
    let s = cross(t, [0, 0, 1]);
    const q = hypot(...s) || 1;
    s = s.map(v => v / q);
    const u = cross(s, t), w = a * PI * 2;
    return p.map((v, i) => v + (s[i] * cos(w) + u[i] * sin(w)) * r);
  });
}

// broken in two, the halves lean away from each other
export function heart(n, mat = METAL, open = .10) {
  const m = blank();
  const crack = [[0, 0, .50], [.22, .15, .28], [.42, -.12, .02], [.62, .14, -.26], [.8, -.05, -.52], [1, 0, -.86]];
  const edge = [[0, .02, .50, 0], [.14, .22, .76, 0], [.3, .56, .82, 0], [.46, .86, .58, 0], [.6, .86, .18, 0], [.78, .55, -.28, 0], [1, 0, -.88, 0]];
  const zig = t => {
    let k = 0;
    while (k < 4 && crack[k + 1][0] < t) k++;
    const a = crack[k], b = crack[k + 1], x = (t - a[0]) / (b[0] - a[0]);
    return [a[1] + (b[1] - a[1]) * x, a[2] + (b[2] - a[2]) * x];
  };
  for (const s of [-1, 1]) for (const z of [-1, 1]) skin(m, n, n, mat, (a, b) => {
    const q = min(1, max(0, a)), [cx, cy] = zig(q), [ex, ey] = path(edge, q), k = min(1, max(0, b)) ** .8;
    const x = cx + (s * ex - cx) * k, y = cy + (ey - cy) * k + .9, fat = .32 * (1 - k ** 4) ** .5 * min(1, .4 + k * 4) * min(1, (1 - q) * 5 + .1), t = s * open;
    return [x * cos(t) + y * sin(t), y * cos(t) - x * sin(t) - .9, z * fat];
  });
  return m;
}

const strap = [[0, .345, .385, -.03], [1, .415, .35, -.10], [2, .405, .22, -.215], [3, .33, .03, -.245], [4, .17, -.155, -.250], [5, -.03, -.255, -.252], [6, -.27, -.265, -.250], [7, -.48, -.19, -.215], [8, -.60, -.06, -.10], [9, -.60, .06, .0], [10, -.55, .22, .04], [11, -.45, .345, .03], [12, -.345, .385, 0]];

// lod 0 is for the ones touching the lens, 2 is just enough to be a bag
function bag(lod, open) {
  const m = blank(), some = (...n) => n[lod], H = .34;
  skin(m, some(170, 84, 26), some(48, 22, 7), QUILT, (a, b) => {
    const low = min(1, b / .1), top = max(0, (b - .92) / .08), y = -H + .05 * (1 - cos(low * PI / 2)) + max(0, b - .1) / .9 * (2 * H - .05);
    const inset = .05 * (1 - sin(low * PI / 2)) + (open ? 0 : .035 * top * top), X = wideAt(y) - inset, Z = deepAt(y) - inset;
    const [x, z, nx, nz] = round(X, Z, min(.075, Z * .7), a), h = lod > 1 ? 0 : puffy(abs(nz) > .5 ? x : z, y) * low * (1 - top);
    return [x + nx * h, y, z + nz * h];
  });
  box(m, [0, -H + .006, 0], [.50, .008, .16], .006, HIDE, some(3, 2, 1));

  // the flap goes over the top and down the front. on the open ones it falls backwards
  const line = open
    ? [[0, .30, .10], [.12, .36, .125], [.4, .55, .20], [.7, .66, .33], [1, .62, .49]]
    : [[0, .27, .125], [.12, .345, .10], [.32, .366, -.02], [.45, .345, -.105], [.55, .25, -deepAt(.25) - .008], [.7, .13, -deepAt(.13) - .010], [.85, .01, -deepAt(.01) - .010], [1, -.11, -deepAt(-.11) - .008]];
  const run = v => path(line.map(q => [...q, 0]), v);
  for (const side of open ? [1, -1] : [1]) skin(m, some(90, 48, 12), some(60, 30, 9), side > 0 ? FLAP : LINING, (a, b) => {
    const v = 1 - (1 - min(1, max(0, b))) ** 1.35, [y, z] = run(v), [y0, z0] = run(max(0, v - .01)), [y1, z1] = run(min(1, v + .01));
    const l = hypot(y1 - y0, z1 - z0), ny = (z0 - z1) / l, nz = (y1 - y0) / l, left = open ? (1 - v) * .62 : y + .11, r = .10;
    const w = (open ? .485 : wideAt(y) + .014) - (left < r ? r - max(0, r * r - (r - left) ** 2) ** .5 : 0), q = sin((min(1, max(0, a)) - .5) * PI), x = w * q;
    const e = max(0, min(w * (1 - abs(q)), left)), h = .030 * (1 - (1 - min(1, e / .03)) ** 2) ** .5, soft = min(1, max(0, (e - .045) / .03));
    const out = side < 0 ? -.004 : h + (lod > 1 ? 0 : puffy(x, y + max(0, z + .10)) * soft);
    return [x, y + ny * out, z + nz * out];
  });
  if (open) {
    skin(m, 40, 4, LINING, (a, b) => {
      const y = H - .004 - b * .45, [x, z] = round(wideAt(y) - .022, deepAt(y) - .022, .06, a);
      return [x, y, z];
    });
    skin(m, 2, 2, LINING, (a, b) => [(a - .5) * .94, .02, (b - .5) * .24]);
    tube(m, HIDE, 6, 60, .013, b => {
      const [x, z] = round(wideAt(H) - .006, deepAt(H) - .006, .07, b);
      return [x, H, z];
    });
  }

  tube(m, HIDE, some(18, 12, 6), some(60, 30, 12), .034, b => {
    const t = (b - .5) * 1.35, k = max(0, abs(t) - .5), a = max(-.5, min(.5, t)) * PI;
    return [sin(a) * .235, .455 + cos(a) * .235 - k * .3, 0];
  });
  for (const s of [-1, 1]) {
    const cuff = blank();
    lathe(cuff, [[.036, .06], [.044, .055], [.044, .012], [.058, .006], [.058, -.012]], METAL, some(20, 12, 6));
    glue(m, cuff, place(s * .235, .392, 0));
    if (lod > 1) continue;
    box(m, [s * .315, .375, 0], [.05, .012, .022], .008, METAL, 2);
    const ring = blank();
    hoop(ring, .034, .009, METAL, 18, 6);
    glue(m, ring, place(s * .345, .395, 0, 0, .5, 0));
    for (const z of [-.11, .11]) ball(m, [s * .42, -H - .008, z], [.022, .018, .022], METAL, 8, 4);
  }

  // curb chain with a leather ribbon going in and out of it
  const at = k => path(strap, k);
  if (lod > 1) tube(m, METAL, 5, 22, .017, b => at(b * 8.4));
  else {
    const one = blank(), n = some(46, 38);
    sheet(one, some(16, 9), some(7, 4), METAL, (a, b) => {
      const t = a * PI * 2, f = b * PI * 2, c = cos(t), s = sin(t), q = [c * cos(f), s * cos(f), sin(f)];
      return [[c * .017 + q[0] * .0068, s * .027 + q[1] * .0068, q[2] * .0068], q];
    });
    for (let k = 0; k < n; k++) {
      const u = at(k / n * 8.4), v = at((k + 1) / n * 8.4), d = sub(v, u);
      const turn = mul(place(...u.map((w, i) => (w + v[i]) / 2), 0, atan2(d[0], d[2]), 0), place(0, 0, 0, atan2(hypot(d[0], d[2]), d[1]), 0, 0));
      glue(m, one, mul(turn, place(0, 0, 0, 0, k % 2 ? .9 : -.7, 0)));
    }
    tube(m, HIDE, 5, n * 3, .0105, b => {
      const [x, y, z] = at(b * 8.4), w = sin(b * n * PI) * .008;
      return [x + w, y + w, z];
    });
  }
  tube(m, HIDE, some(8, 6, 4), some(20, 12, 6), .017, b => at(8.4 + b * 3.6));

  const z = -deepAt(-.02) - .062, n = some(14, 8, 4);
  if (!open) {
    // two hearts leaning on each other, never two letters
    const on = place(0, .015, z - .012, .17);
    glue(m, heart(n, PLASTIC), mul(on, place(-.072, .012, 0, 0, 0, .62, .115, .115, .06)));
    glue(m, heart(n), mul(on, place(.040, .006, -.040, 0, 0, -.30, .135, .135, .075)));
    ball(m, [.004, -.112, z - .062], [.036, .015, .015], METAL, some(16, 10, 5), some(10, 6, 3));
  } else box(m, [0, -.02, z + .045], [.045, .028, .012], .01, METAL, 3);
  return m;
}

Object.assign(shapes, { bolsoCerca: bag(0), bolso: bag(1), bolsoLejos: bag(2), bolsoAbierto: bag(0, true), corazonRoto: heart(14), monte: monte() });

// dark stuffing, there were holes between the bags
function monte() {
  const m = blank();
  lathe(m, [[3.35, 0], [2.3, 4.6], [0, 9.2]], RUBBER, 24);
  return m;
}

const charms = ['star', 'corazonRoto', 'phone', 'corazonRoto'];

// something hanging from the handle, still moving when the bag isnt
function charm(p, at, k, t, kick, far) {
  const sw = sin(t * 2.1 + k * 3) * .16 + kick * .2 * sin(k * 5), x = -.235 + sin(sw) * .24, y = .37 - cos(sw) * .24, what = charms[k % 4];
  p.add('cable', mul(at, between([-.235, .37, -.07], [x, y, -.255], .006)), 0, 0, 0, 3);
  p.add(what === 'phone' && far ? 'phoneFar' : what, mul(at, place(x + sin(sw) * .1, y - .07, -.275, 0, sin(t * 1.3 + k) * .7, -sw, what === 'phone' ? .075 : .068)), .8 + kick, 1, k, 1.3);
}

export function bolsos({ s, far, t, kick, bass, i }) {
  const p = pile(), rise = min(6, far * .26);
  const a = .3 + far * .05 + i, away = 5.4, eye = [sin(a) * away, .75 + rise * .55, -cos(a) * away], hit = exp(-((t * .7) % 1) * 8);
  const put = (at, id) => {
    // nobody sees the back of the mountain
    if (at[3] * eye[0] + at[11] * eye[2] < -4) return;
    const d = hypot(at[3] - eye[0], at[7] - eye[1], at[11] - eye[2]), pink = floor(rnd(id, 11) * 9) === 4 ? 1 : 0;
    p.add(d < 2.4 ? 'bolsoCerca' : d < 5 ? 'bolso' : 'bolsoLejos', at, 0, pink, rnd(id, 7), 1.6);
    if (d < 4 && id % 3 === 0) charm(p, at, id, t, kick, d > 2.6);
  };
  for (let y = 0; y < 15; y++) {
    const r = 3.7 - y * .245, n = max(1, floor(r * 5.4)), gape = y === 1 ? .12 : y === 3 ? -.36 : 9;
    const mouth = gape > 1 ? -1 : (Math.round((.3 + i + gape - y * .1) / PI / 2 * n - .5) % n + n) % n;
    for (let k = 0; k < n; k++) {
      const id = y * 40 + k, a = (k + (y % 2) * .5) / n * PI * 2 + rnd(id) * .12 + y * .1;
      // the ones at the bottom are holding it together, the top jumps more
      const hop = kick * .012 * y * rnd(id, 2), sw = sin(t * 1.4 + id) * .03 + kick * .05 * sin(id), down = rnd(id, 9) < .14 ? (rnd(id, 5) < .5 ? -1.35 : 1.35) : 0;
      if (k === mouth) {
        const at = place(sin(a) * (r + .12), .30 + y * .62 + hop, -cos(a) * (r + .12), -.52, -a, sw, .95);
        p.add('bolsoAbierto', at, 0, y === 3 ? 1 : 0, rnd(id, 7), 1.6);
        for (let q = 0; q < 26; q++) {
          // jumping out of it like popcorn
          const age = (rnd(q, 3) + t * (.35 + .2 * rnd(q, 4))) % 1, out = age * (.5 + rnd(q, 5) * .6), m = mul(at, place((rnd(q, 6) - .5) * (.5 + age * .8), .30 + age * 1.5 - age * age * 2.6, -.05 - out));
          pastilla(p, m[3], m[7], m[11], t * 2, q, .045 + .02 * rnd(q, 7));
        }
        continue;
      }
      put(place(sin(a) * r, .30 + y * .62 + hop, -cos(a) * r, -.2 + rnd(id, 3) * .2, -a + (rnd(id, 4) - .5) * .5, (rnd(id, 5) - .5) * .28 + sw + down, .84 + rnd(id, 6) * .14), id);
    }
  }
  p.add('monte', place(0, 0, 0));
  // the ones still arriving
  for (let k = 0; k < 16; k++) {
    const y = 11 - (rnd(k) * 11 + t * (1.3 + rnd(k, 2))) % 11, a = k * 2.4;
    put(place(sin(a) * (3.2 + rnd(k, 3) * 1.8), y, -cos(a) * (3.2 + rnd(k, 3) * 1.6), t * 1.2 + k, t + k, k, .8), k * 2);
  }
  for (let k = 0; k < 34; k++) {
    const a = k * 2.4, r = 9 + rnd(k) * 9, tall = 2 + rnd(k, 2) * 6;
    p.add('block', place(sin(a) * r, tall - .4, cos(a) * r, 0, a, 0, 1, tall, 1), 1 + kick * .8, .7, rnd(k, 3));
  }
  for (let k = 1; k < 9; k++) {
    const a = k * .7 + i + .42, x = sin(a) * 4.3, z = -cos(a) * 4.3, sw = sin(t + k) * .12;
    chain(p, [x, 13, z], [x + sw, 1 + rnd(k) * 4, z], .01, .06, false, k);
    p.add('phone', place(x + sw, .5 + rnd(k) * 4, z, 0, -a + sin(t + k) * .4, sin(t * 85) * .06 * kick, .3), .9 + kick, k % 3 ? 0 : 1, k, 1.4);
  }
  // one always in your face, hanging by its handle, and another that missed the pile
  const to = [0, 3.3 + rise * .62, 0], look = place(...eye, -atan2(to[1] - eye[1], away), -a, 0), sw = sin(t * 1.7) * .10 + bass * .06 + kick * .05;
  const up = q => mul(look, place(...q)).filter((_, k) => k % 4 === 3), hero = mul(look, place(1.02, -.38, 1.6, -.08, .32 + sin(t * .9) * .34, sw, .74));
  p.add('bolsoCerca', hero, 0, 0, .3, 1.9);
  charm(p, hero, 1, t, kick);
  chain(p, up([1.02 - sw * .5, .15, 1.6]), up([1.12, 2.2, 1.7]), .01, .03, false, 3);
  const fall = (s * .62 + .22) % 1.5;
  p.add('bolsoCerca', mul(look, place(-1.02 + fall * .2, 1.35 - fall * 2.4, 1.7, s * 1.5 + .3, s * 2.1 - .5, s * .9 + .4, .62)), 0, i % 2, .6, 1.9);
  rain(p, [eye[0] * .72, eye[1] + .7, eye[2] * .72], t, 190, 3.6, .15 + kick * .12);
  return {
    ...p, cam: { eye, to, roll: sin(t * .4) * .08, zoom: .84 },
    air: [.042 + .02 * hit, .052 + .024 * hit, .058 + .026 * hit, .050],
    lamps: [[eye[0] * 1.05 - 1, eye[1] + 1.8, eye[2] * 1.05, 6 + 4 * kick], [-4, 7, -3, 13 + 20 * hit], [eye[0] - 3 * cos(a), 5.5, eye[2] - 3 * sin(a), 9], [0, 12, 4, 40 + 60 * hit]],
    wet: [[.14, -1]], trail: .45,
  };
}
