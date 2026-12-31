import { place, mul } from '../stage.js';
import { blank, box, lathe, join, shapes, cross, sub, LAMP } from '../mesh.js';
import { sin, cos, min, max, floor, hypot, rnd, pile } from './kit.js';

// one block and its street, how much the grid is turned, and where the ground starts to curl
const G = 3, TURN = 1.2, EDGE = 13, R = 19, TOP = 1.66;
const WALL = 40, ROOF = 41, ROAD = 42, SKY = 43, AIR = 44;
const DIAG = [.829, .559, 7.4], CHURCH = [-7, 4], FLOOR = .115;

const flat = ([a, b]) => [a * cos(TURN) + b * sin(TURN), b * cos(TURN) - a * sin(TURN)];
const grid = (x, z) => [x * cos(TURN) - z * sin(TURN), x * sin(TURN) + z * cos(TURN)];
const coast = x => 30 + (x + 12) * .9;

// flat map to the real place. the curl runs along z so the plane can fly without moving a single vertex
function fold(p, h = 0) {
  const [x, z] = flat(p), over = max(0, x - EDGE), th = min(TOP, over / R), rest = over - th * R;
  return [min(x, EDGE) + R * sin(th) + rest * cos(th) - h * sin(th), R * (1 - cos(th)) + rest * sin(th) + h * cos(th), z];
}

function pane(m, pts, uvs, mat) {
  const base = m.v.length / 9, n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])), l = hypot(...n) || 1;
  pts.forEach((p, k) => m.v.push(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, mat, uvs[k][0], uvs[k][1]));
  m.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function gem(m, at, h, r, tall, mat, seed) {
  const base = m.v.length / 9;
  for (const [x, y, z] of [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) {
    m.v.push(...fold([at[0] + x * r, at[1] + z * r], h + y * tall), x, y, z, mat, seed, y);
  }
  for (let k = 0; k < 4; k++) m.i.push(base + k, base + (k + 1) % 4, base + 4, base + k, base + (k + 1) % 4, base + 5);
}

// what is left of a block on one side of the diagonal
function cut(poly, side) {
  const d = p => (p[0] * DIAG[0] + p[1] * DIAG[1] - DIAG[2]) * side - .52, out = [];
  poly.forEach((p, k) => {
    const q = poly[(k + 1) % poly.length], a = d(p), b = d(q);
    if (a > 0) out.push(p);
    if (a * b < 0) out.push(p.map((v, i) => v + (q[i] - v) * a / (a - b)));
  });
  return out;
}

function crate(m, [x, y], h, a, b, tall, mat) {
  const c = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + u, y + v]);
  for (let k = 0; k < 4; k++) {
    const p = c[k], q = c[(k + 1) % 4];
    pane(m, [fold(p, h), fold(q, h), fold(q, h + tall), fold(p, h + tall)], [p, q, q, p], mat);
  }
  pane(m, c.map(p => fold(p, h + tall)), c, mat);
}

function city() {
  const m = blank(), trees = blank(), bulbs = blank();
  for (let gx = -32; gx < 34; gx++) for (let gy = -16; gy < 38; gy++) {
    const [x, z] = flat([gx * G, gy * G]), id = gx * 41 + gy * 7;
    if (x < -24 || x > 82 || z < -3 || z > 66 || z > coast(x) - 2.5 && x < 24 || gx === CHURCH[0] && gy === CHURCH[1]) continue;
    const near = z < 36 && x < 38, up = min(1, max(0, (x - 16) / 14)), low = 5 + floor(rnd(id, 9) * 2.4) - 2 * up;
    // on the wall the corners fill up and the rows close, seen from the side every gap made a bead
    const a = 1.16 - .04 * up, b = 1.16 + .28 * up, c = .36 - .30 * up;
    const oct = [[-a, c - b], [c - a, -b], [a - c, -b], [a, c - b], [a, b - c], [a - c, b], [c - a, b], [-a, b - c]];
    for (const side of [-1, 1]) {
      const poly = cut(oct.map(([a, b]) => [a + gx * G, b + gy * G]), side), n = poly.length;
      if (n < 3) continue;
      const mid = [0, 1].map(k => poly.reduce((s, p) => s + p[k], 0) / n), big = min(...poly.map(p => hypot(p[0] - mid[0], p[1] - mid[1])));
      if (big < .35) continue;
      const hole = big > .8 ? [.34 + rnd(id, 5) * .32, .34 + rnd(id, 6) * .32] : [0, 0], line = [];
      poly.forEach((p, k) => {
        const q = poly[(k + 1) % n], long = hypot(q[0] - p[0], q[1] - p[1]), many = max(1, Math.round(long / .4));
        for (let j = 0; j < many; j++) line.push([p[0] + (q[0] - p[0]) * j / many, p[1] + (q[1] - p[1]) * j / many]);
        for (let s = .12; near && s < long; s += .235) {
          const out = [(q[1] - p[1]) / long * .075, (p[0] - q[0]) / long * .075], at = p.map((v, i) => v + (q[i] - v) * s / long + out[i]), kind = rnd(id + s * 9, k);
          if (kind < .72) gem(trees, at, .13 + kind * .03, .045 + kind * .03, .075, ROOF, kind);
          if (floor(s / .235) % 2) gem(bulbs, at.map((v, i) => v + out[i] * .5), .15, .011, .011, LAMP, 0);
        }
      });
      const N = line.length, to = (p, s) => [mid[0] + (p[0] - mid[0]) * s, mid[1] + (p[1] - mid[1]) * s], tall = k => {
        const v = rnd(id + side, (k + N) % N);
        return (low + (v < .22 ? -1 : v > .93 ? 2 : v > .66 ? 1 : 0)) * FLOOR + v * .05;
      }, inn = p => p.map((v, i) => mid[i] + (v - mid[i]) * hole[i]);
      let run = rnd(id) * 40;
      for (let k = 0; k < N; k++) {
        const p = line[k], q = line[(k + 1) % N], h = tall(k), last = tall(k - 1), mat = WALL + rnd(id, k) * .45, r = ROOF + rnd(id, k + 3) * .45;
        const w = hypot(q[0] - p[0], q[1] - p[1]), a = inn(p), b = inn(q), wide = hypot(b[0] - a[0], b[1] - a[1]), pp = to(p, 1.018), qq = to(q, 1.018);
        pane(m, [fold(p), fold(q), fold(q, h), fold(p, h)], [[run, 0], [run + w, 0], [run + w, h], [run, h]], mat);
        pane(m, [fold(pp, h - .03), fold(qq, h - .03), fold(qq, h), fold(pp, h)], [[run, 30], [run + w, 30], [run + w, 31], [run, 31]], mat);
        pane(m, [fold(pp, h), fold(qq, h), fold(b, h), fold(a, h)], [pp, qq, b, a], r);
        if (hole[0]) pane(m, [fold(a), fold(b), fold(b, h), fold(a, h)], [[run, 10], [run + wide, 10], [run + wide, 10 + h], [run, 10 + h]], mat);
        pane(m, [fold(p, h), fold(p, last), fold(a, last), fold(a, h)], [p, p, a, a], r);
        run += w;
        // attics set back from the street
        if (rnd(id, k + 40) < .3) crate(m, to([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], .82), h, .13, .13, .12, r);
        if (!near) continue;
        const u = to([p[0] + (q[0] - p[0]) * (.3 + rnd(k, id) * .4), p[1] + (q[1] - p[1]) * .5], .68 + rnd(id, k + 20) * .2);
        if (rnd(k, id + 4) < .75) crate(m, u, h, .05 + rnd(k, id + 1) * .06, .06, .05 + rnd(k, id + 2) * .07, ROOF + .47);
        if (k % 2) crate(m, to(p, .93), h - .02, .02, .045, .12, ROOF + .47);
      }
    }
  }
  return [m, trees, bulbs].map(q => ({ ...q, uv: true }));
}

function ground(h, mat, m = blank()) {
  for (let x = -59, w; x < 90; x += w) {
    w = x < EDGE - 1 || x > 46 ? 8 : 1;
    const c = [[x, -8], [x + w, -8], [x + w, 74], [x, 74]].map(q => grid(...q));
    pane(m, c.map(p => fold(p, h)), c, mat);
  }
  return { ...m, uv: true };
}

function church() {
  const m = blank(), spire = (x, z, h, r) => {
    const s = blank();
    lathe(s, [[r, 0], [r, h * .35], [r * .86, h * .6], [r * .56, h * .82], [r * .2, h * .95], [r * .34, h * .97], [0, h]], WALL, 10);
    join(m, s, p => [p[0] + x, p[1], p[2] + z]);
  };
  for (const s of [-1, 1]) for (const [k, h] of [[-.42, 2.3], [-.15, 2.7], [.15, 2.7], [.42, 2.3]]) spire(k, s * .8, h, .095);
  spire(0, 0, 3.9, .19);
  for (const [a, b] of [[.3, .3], [-.3, .3], [.3, -.3], [-.3, -.3]]) spire(a, b, 3, .12);
  box(m, [0, .45, 0], [.42, .45, .95], .03, WALL, 2);
  box(m, [0, .36, 0], [.95, .36, .30], .03, WALL, 2);
  return m;
}

const quad = mat => {
  const m = blank(), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  pane(m, c.map(p => [...p, 0]), c, mat);
  return { ...m, uv: true };
};
const tower = blank(), haze = blank(), [ensanche, platanos, farolas] = city();
lathe(tower, [[.42, 0], [.46, 1.2], [.45, 2], [.38, 2.8], [.24, 3.3], [0, 3.55]], WALL, 24);
[.25, .55, .95].forEach(h => ground(h, AIR + h * .3, haze));
Object.assign(shapes, { ensanche, platanos, farolas, templo: church(), torre: tower, calles: ground(0, ROAD), vaho: { ...haze, uv: true }, cielo: quad(SKY), ventanilla: quad(AIR) });

// the eixample from a plane window, folding up on the right
export function barcelona({ s, far, t, kick, i }) {
  const p = pile(), again = i > 20, still = place(0, 0, 0);
  const z = (again ? 6 : 0) + far * .7, eye = [-.4 + sin(t * .4) * .3, 6.7 + sin(t * .55) * .15, z];
  const yaw = (again ? .58 : .45) + far * .006, pitch = .41 + sin(t * .7) * .01, roll = (again ? .07 : -.05) + sin(t * .5) * .025 + sin(t * 61) * .0015 * kick;
  const to = [eye[0] + sin(yaw) * cos(pitch), eye[1] - sin(pitch), z + cos(yaw) * cos(pitch)];
  p.add('ensanche', still, 1);
  p.add('platanos', still, 1, 1);
  p.add('farolas', still, 1.5 + kick * 1.5);
  p.add('calles', still, 1);
  const [cx, , cz] = fold(CHURCH.map(v => v * G));
  p.add('templo', place(cx, 0, cz, 0, TURN, 0, 1.15), 1, 1);
  p.add('torre', place(-2.5, 0, 32), 1, 2);
  p.add('cielo', place(eye[0], 24, z + 54, 0, 0, 0, 80, 24, 1), eye[1]);
  p.see('vaho', still, 1, 0);
  for (let k = 0; k < 7; k++) {
    const dz = ((k * 5.3 - s * 2.2) % 34 + 34) % 34;
    p.see('puff', place(-13 + k * 3.1 % 13, 8.6 + rnd(k, 2) * 2.5, z + dz + 5, 0, 0, k, 5 + rnd(k, 3) * 3, 2.2, 1), .22 * min(1, (34 - dz) / 8), 0, k);
  }
  const seat = place(...eye, pitch, yaw, roll);
  const by = mul(seat, place(-.2, 0, .25));
  p.add('phone', mul(seat, place(again ? -.34 : -.35, again ? -.275 : -.21, .5, .2, .2 + sin(t * 80) * .03 * kick, .3, .066)), .8 + kick, 1, .2, 1);
  p.see('ventanilla', mul(seat, place(0, 0, .6, 0, 0, 0, 1.2)), 1, 1);
  return {
    ...p, bare: 1, trail: .5,
    cam: { eye, to, roll, zoom: .88 },
    air: [.020, .024, .026, .0135],
    lamps: [[eye[0] - 6, 16, z + 4, 60], [12, 14, z + 26, 60 + 60 * kick], [-14, 9, z + 24, 30], [by[3], by[7], by[11], .24]],
  };
}
