import { place, mul } from '../stage.js';
import { sin, cos, abs, min, max, PI, exp, hypot, rnd, mix, ease, path, pile, between, chain } from './kit.js';
import { shapes, blank, sheet, box, ball, lathe, join, cross, sub, cupR, CHROME, RUBBER, PAINT, GLASS } from '../mesh.js';
import { one, cube, hoop } from '../props.js';

// quilt has the diamonds (+.2 always seen from the front, +.3 bigger ones), hide is the plain one and hide + .3 is thread
const QUILT = 35, HIDE = 36, THREAD = 36.3, PANEL = 37, HAIR = 38, WET = 39;

// any surface, the normal comes from looking next to it
const skin = (m, nu, nv, mat, f) => sheet(m, nu, nv, mat, (a, b) => {
  const e = .002, x = min(1 - e, max(e, a)), y = min(1 - e, max(e, b));
  return [f(a, b), cross(sub(f(x + e, y), f(x - e, y)), sub(f(x, y + e), f(x, y - e)))];
});

const unit = a => a.map(v => v / hypot(...a));

function cord(m, at, r, mat, nu = 24, nv = 7, flat = 1) {
  sheet(m, nu, nv, mat, (a, b) => {
    const p = at(a), d = unit(sub(at(min(1, a + .01)), at(max(0, a - .01)))), u = unit(cross(d, abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), w = cross(u, d);
    const c = cos(b * PI * 2), s = sin(b * PI * 2);
    return [p.map((v, k) => v + (u[k] * c + w[k] * s * flat) * r), u.map((v, k) => v * c * flat + w[k] * s)];
  });
}

const CUP_AT = [.292, .500, .86], CUP_BIG = .076;
const sq = (v, k) => Math.sign(v) * abs(v) ** k;
const glassLow = x => [x, .84, 1.52 - .20 * (x / .8) ** 2], glassTop = x => [x * .78, 1.365 - .035 * (x / .8) ** 2, .70 - .10 * (x / .8) ** 2];

// the dash from the side, y and z from under the windscreen down to your feet
const DASH = [[0, .835, 1.54, 0], [1, .855, 1.25, 0], [2, .862, 1.09, 0], [3, .835, 1.035, 0], [4, .79, 1.05, 0], [5, .70, 1.075, 0], [6, .56, 1.05, 0], [7, .42, 1.10, 0], [8, .06, 1.30, 0]];
const dash = (x, k) => {
  const [y, z] = path(DASH, k), hood = exp(-(((x + .44) / .25) ** 4)) * exp(-(((k - 2.3) / 1.1) ** 4));
  return [x, y + hood * .118, z - .17 * (x / .8) ** 2 - hood * .07];
};

// radio, gears, cup and phones, all in one piece like a waterfall
const TUNNEL = [[0, .84, 1.02, .20], [1, .80, .965, .195], [2, .67, .925, .18], [3, .555, .87, .172], [4, .485, .75, .168], [5, .465, .55, .168], [6, .465, .2, .168], [7, .465, -.4, .168]];
const tunnel = (u, k) => {
  const [y, z, w] = path(TUNNEL, k), q = path(TUNNEL, min(7, k + .05)), o = path(TUNNEL, max(0, k - .05));
  const ty = q[0] - o[0], tz = q[1] - o[1], l = hypot(ty, tz), d = .36 * (abs(sin(u)) ** .28 - 1);
  return [-w * sq(cos(u), .28), y - tz / l * d, z + ty / l * d];
};

function cabin() {
  const m = blank();
  skin(m, 72, 34, HIDE, (a, b) => dash(mix(-.80, .80, a), b * 3.7));
  skin(m, 72, 12, QUILT, (a, b) => dash(mix(-.80, .80, a), 3.7 + b * 1.7));
  skin(m, 60, 14, HIDE, (a, b) => dash(mix(-.80, .80, a), 5.4 + b * 2.6));
  for (const [k, r, mat] of [[3.72, .006, CHROME], [5.4, .007, CHROME], [2.72, .0028, THREAD]]) cord(m, a => {
    const [x, y, z] = dash(mix(-.79, .79, a), k);
    return [x, y, z - .004];
  }, r, mat, 90, 6);
  box(m, [.46, .52, 1.0], [.22, .075, .02], .018, HIDE, 5);
  box(m, [.46, .575, .978], [.05, .009, .008], .006, CHROME, 3);

  skin(m, 40, 60, HIDE, (a, b) => tunnel(a * PI, b * 7));
  for (const u of [.36, PI - .36]) {
    cord(m, a => tunnel(u, .3 + a * 6.7), .0055, CHROME, 60, 6);
    cord(m, a => {
      const [x, y, z] = tunnel(u, 3.6 + a * 3.3);
      return [x * .90, y + .002, z];
    }, .003, THREAD, 60, 5);
  }
  // a slope for the phones, lying flat you only saw them from the side
  const ramp = ([x, y, z]) => [x, y + max(0, z - .24) * .42 * (y > .47 ? 1 : 0), z];
  box(m, [0, .475, .40], [.138, .022, .165], .010, RUBBER, 8, ramp);
  for (const s of [-1, 1]) cord(m, a => ramp([s * .138, .490, mix(.25, .55, a)]), .0045, CHROME, 12, 6);
  // the cupholder folds out of the radio, on the console the phones were in front of the cup
  const [cx, cy, cz] = CUP_AT, r = cupR(.8) * CUP_BIG + .006;
  join(m, one(hoop, r, .006, CHROME, 48, 8), ([x, y, z]) => [cx + x, cy + .8 * CUP_BIG + z, cz + y]);
  box(m, [mix(.16, cx - r, .5), cy + .8 * CUP_BIG, cz + .03], [(cx - r - .13) / 2, .008, .022], .006, CHROME, 3);

  skin(m, 1, 1, HIDE, (a, b) => [mix(-.9, .9, a), .07, mix(-1.4, 1.4, b)]);
  for (const s of [-1, 1]) {
    const nose = a => .06 * ease((a - .8) * 5), long = a => mix(-1.2, 1.42, a);
    const door = (y0, y1, bulge) => (a, b) => [s * (.80 - bulge * sin(b * PI) - nose(a)), mix(y0, y1, b), long(a)];
    skin(m, 20, 10, HIDE, door(.05, .40, .03));
    skin(m, 30, 14, QUILT, door(.40, .775, .035));
    skin(m, 20, 12, HIDE, (a, b) => [s * (.80 - nose(a) - .055 * sin(b * PI * .8) + .02 * b), .775 + .075 * b, long(a)]);
    for (const [y, r, x, mat] of [[.775, .007, .785, CHROME], [.40, .006, .792, CHROME], [.835, .0028, .752, THREAD]]) cord(m, a => [s * (x - nose(a)), y, long(a)], r, mat, 40, 6);
    box(m, [s * .735, .565, .30], [.065, .038, .42], .03, HIDE, 6, ([x, y, z]) => [x, y + .05 * ease((z - .35) * 3), z]);
    cord(m, a => [s * (.70 - .035 * sin(a * PI)), .665, mix(.42, .66, a)], .010, CHROME, 18, 8);
    for (let k = 0; k < 3; k++) box(m, [s * .725, .612, .16 + k * .07], [.016, .008, .024], .005, CHROME, 2);
    const ring = one(hoop, .10, .010, CHROME, 36, 7), grill = one(ball, [0, 0, 0], [.095, .095, .022], RUBBER, 24, 10);
    for (const q of [ring, grill]) join(m, q, ([x, y, z]) => [s * .765 + z, .26 + y, .80 + x]);

    const low = glassLow(s * .80), top = glassTop(s * .80);
    cord(m, a => [mix(low[0] + s * .02, top[0], a), mix(low[1], top[1], a) + .025 * sin(a * PI), mix(low[2], top[2], a)], .040, HIDE, 20, 12);
    cord(m, a => [mix(low[0], top[0], a) - s * .034, mix(low[1], top[1], a) + .025 * sin(a * PI), mix(low[2], top[2], a) - .018], .0028, THREAD, 30, 5);
    cord(m, a => [s * mix(.63, .68, a), 1.325 - .02 * a * a, mix(.62, -1.3, a)], .038, HIDE, 20, 12);
    cord(m, a => [s * mix(.79, .66, a), mix(.84, 1.33, a), -.12 - .05 * a], .055, HIDE, 14, 12);
    cord(m, a => [s * (.60 - .03 * sin(a * PI)), 1.305 - .035 * sin(a * PI), mix(.16, .40, a)], .010, RUBBER, 16, 8);
    box(m, [s * .33, 1.345, .60], [.20, .010, .075], .009, HIDE, 5, ([x, y, z]) => [x, y - (z - .52) * .25 + .02, z]);
    box(m, [s * 1.0, .90, 1.12], [.11, .065, .05], .045, PAINT, 6);
    box(m, [s * 1.0, .90, 1.066], [.09, .048, .004], 0, CHROME, 1);
  }
  skin(m, 30, 30, QUILT + .3, (a, b) => {
    const x = a * 2 - 1;
    return [x * .66, 1.40 - .075 * x ** 4 - .035 * ease(1 - b * 7), mix(.70, -1.3, b) - .10 * x * x * (1 - b)];
  });
  cord(m, a => glassTop(mix(-.8, .8, a)), .020, HIDE, 40, 8);
  cord(m, a => {
    const [x, y, z] = glassLow(mix(-.8, .8, a));
    return [x, y + .004, z - .01];
  }, .012, RUBBER, 40, 6);
  return m;
}

// front seat seen from the back
function seat() {
  const m = blank(), curve = ([x, y, z]) => [x * (1 - .16 * max(0, y / .36) ** 2 - .05 * max(0, -y)), y, z + .22 * x * x - .03 * y];
  box(m, [0, 0, 0], [.255, .36, .075], .07, HIDE, 16, curve);
  box(m, [0, -.02, -.055], [.185, .27, .045], .035, QUILT + .2, 14, curve);
  for (const [k, r, mat] of [[1, .0075, CHROME], [1.09, .003, THREAD]]) cord(m, a => {
    const t = a * PI * 2, q = curve([.192 * k * sq(cos(t), .45), -.02 + .278 * k * sq(sin(t), .45), -.083]);
    return [q[0], q[1], q[2] + (k > 1 ? .004 : 0)];
  }, r, mat, 90, 6);
  for (const x of [-.055, .055]) cord(m, a => [x, .33 + a * .13, .0], .008, CHROME, 4, 8);
  const head = ([x, y, z]) => [x * (1 - (y - .47) * .8), y, z + x * x * 1.4];
  box(m, [0, .475, .0], [.135, .075, .052], .05, HIDE, 12, head);
  box(m, [0, .475, -.030], [.108, .054, .034], .024, QUILT + .2, 14, head);
  cord(m, a => head([.110 * sq(cos(a * PI * 2), .35), .475 + .056 * sq(sin(a * PI * 2), .35), -.050]), .0045, CHROME, 70, 6);
  box(m, [0, -.36, .32], [.26, .075, .32], .06, HIDE, 8);
  box(m, [0, -.33, .32], [.19, .065, .28], .04, QUILT, 8);
  return m;
}

const RIM = .182;

function wheel() {
  const m = blank();
  hoop(m, RIM, .022, HIDE, 60, 10);
  // hair is the same ring a lot of times, each one a bit fatter and with more holes
  for (let k = 0; k < 14; k++) hoop(m, RIM, mix(.022, .044, k / 13), HAIR, 84, 14);
  for (const a of [-PI / 2, PI * 5 / 6, PI / 6]) {
    const arm = (from, to, z) => q => [cos(a) * mix(from, to, q), sin(a) * mix(from, to, q), .035 * (1 - q) - z];
    cord(m, arm(.03, RIM, 0), .008, CHROME, 8, 10, 2.8);
    cord(m, arm(.07, RIM - .03, .006), .005, RUBBER, 6, 8, 1.9);
  }
  ball(m, [0, 0, .025], [.066, .066, .034], HIDE, 26, 12);
  hoop(m, .052, .005, CHROME, 36, 7, 0, PI * 2, [0, 0, .002]);
  return m;
}

const CRACK = [[0, .13, .52, 0], [.2, .15, .27, 0], [.4, -.12, .08, 0], [.6, .14, -.16, 0], [.8, -.08, -.42, 0], [1, 0, -.92, 0]];
const crack = b => {
  const k = min(4, Math.floor(b * 5)), x = b * 5 - k;
  return [mix(CRACK[k][1], CRACK[k + 1][1], x), mix(CRACK[k][2], CRACK[k + 1][2], x)];
};

function half(s) {
  const m = blank();
  const at = side => (a, b) => {
    const c = crack(b), t = b * PI, ex = s * sin(t) ** 3, ey = .06 + (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 17.5;
    return [mix(c[0], ex, a), mix(c[1], ey, a), side * .27 * sin(max(.05, 1 - a) * PI / 2) ** .6 * sin(mix(.12, .97, b) * PI) ** .35];
  };
  for (const q of [-1, 1]) skin(m, 14, 60, CHROME, at(q));
  skin(m, 1, 60, CHROME, (a, b) => {
    const [x, y, z] = at(-1)(0, b);
    return [x, y, z * (1 - a * 2)];
  });
  if (s < 0) hoop(m, .11, .035, CHROME, 18, 6, 0, PI * 2, [-.10, .66, 0]);
  return m;
}

// low coupe with a wing, z is its nose so we get the back
function coupe() {
  const m = blank();
  skin(m, 60, 50, PAINT, (a, b) => {
    const z = mix(-2.12, 2.12, b), end = 1 - abs(b * 2 - 1) ** 7, w = .90 * (.80 + .20 * end) + .045 * (exp(-((z + 1.32) ** 2) * 7) + exp(-((z - 1.35) ** 2) * 7));
    const top = .86 - .10 * ease((z - .7) / 1.4) + .05 * exp(-((z + 1.9) ** 2) * 9), t = a * PI * 2, h = (top - .16) / 2;
    return [w * sq(cos(t), .42) * (.35 + .65 * end ** .4), .16 + h + h * sq(sin(t), sin(t) > 0 ? .50 : .30) * (.42 + .58 * end ** .35), z];
  });
  const dome = (grow, mat, a0, a1, b0, b1) => skin(m, 24, 24, mat, (a, b) => {
    const t = mix(a0, a1, a) * PI, u = mix(b0, b1, b), z = mix(-1.62, .98, u), up = sin(min(.999, max(.001, u)) * PI) ** .62, st = max(0, sin(t));
    return [-cos(t) * (.60 + .16 * (1 - st)) * (1 + grow) * (.80 + .20 * up), .80 + (.50 + grow * .4) * up * st ** .55, z];
  });
  dome(0, PAINT, 0, 1, 0, 1);
  dome(.012, GLASS, .22, .78, .06, .33);
  for (const x of [.03, .84]) dome(.012, GLASS, x, x + .13, .32, .74);
  box(m, [0, .53, -2.10], [.74, .13, .05], .04, RUBBER, 5);
  box(m, [0, .30, -2.12], [.80, .085, .09], .07, PAINT, 6);
  box(m, [0, .20, -2.14], [.42, .045, .06], .02, RUBBER, 3);
  for (const s of [-1, 1]) {
    for (const x of [.36, .60]) hoop(m, .108, .016, CHROME, 28, 6, 0, PI * 2, [s * x, .55, -2.155]);
    const pipe = one(lathe, [[.03, .02], [.05, .02], [.062, 0], [.062, .22]], CHROME, 18);
    for (const x of [.46, .60]) join(m, pipe, ([a, y, c]) => [s * x + a, .185 + c, -2.24 + y]);
    box(m, [s * .56, 1.0, -1.86], [.022, .13, .07], .015, PAINT, 3);
    box(m, [s * .86, .98, .35], [.10, .06, .05], .04, PAINT, 4);
    const w = one(lathe, [[0, 0], [.23, 0], [.25, .03], [.32, .03], [.32, .24], [0, .24]], RUBBER, 24);
    for (const z of [-1.32, 1.35]) join(m, w, ([x, y, q]) => [s * (.70 + y), .32 + x, z + q]);
  }
  box(m, [0, 1.13, -1.90], [.76, .018, .13], .016, PAINT, 5, ([x, y, z]) => [x, y - .05 * x * x, z]);
  box(m, [0, .81, -2.09], [.70, .010, .012], .005, CHROME, 2);
  return m;
}

function panes() {
  const m = blank();
  skin(m, 24, 12, WET, (a, b) => {
    const x = mix(-.8, .8, a), u = glassLow(x), v = glassTop(x);
    return u.map((q, k) => mix(q, v[k], b) + (k === 1 ? .025 * sin(b * PI) : 0));
  });
  for (const s of [-1, 1]) skin(m, 2, 2, WET, (a, b) => [s * mix(.80, .65, b), mix(.84, 1.34, b), mix(-1.2, mix(1.32, .60, b), a)]);
  return m;
}

function stick() {
  const m = blank();
  lathe(m, [[.052, 0], [.050, .012], [.034, .035], [.026, .050], [.016, .070]], HIDE, 24);
  lathe(m, [[.054, 0], [.056, .006], [.052, .010]], CHROME, 24);
  lathe(m, [[.007, .06], [.007, .12]], CHROME, 10);
  ball(m, [0, .142, 0], [.026, .030, .026], CHROME, 20, 12);
  return m;
}

Object.assign(shapes, {
  cabina: cabin(), butaca: seat(), volante: wheel(), coupe: coupe(), lunas: panes(), palanca: stick(),
  retro: one(box, [0, 0, 0], [.138, .040, .017], .016, HIDE, 8, ([x, y, z]) => [x, y * (1 - x * x * 9), z]),
  corazonA: half(-1), corazonB: half(1),
  panel: one(sheet, 1, 1, PANEL, (a, b) => [[a * 2 - 1, b * 2 - 1, 0], [0, 0, -1]]),
  torre: cube(PANEL),
  bruma: one(sheet, 1, 1, WET, (a, b) => [[a * 2 - 1, b * 2 - 1, 0], [0, 0, -1]]),
  trago: one(sheet, 40, 8, PANEL, (a, b) => [[cos(a * PI * 2) * b, 0, sin(a * PI * 2) * b], [0, 1, 0]]),
});

// what a panel is, same order as in the shader
const DIAL = 0, RADIO = 1, KEYS = 2, PLATE = 3, RED = 4, HOUSE = 5, DRINK = 6, TAR = 7;
const ROAD = -.05;

// the one in front, for other roads. front: how much its headlights shine
export function deportivo(p, at, { stop = .8, front = 1, seed = 0, dark = 1.8 }) {
  p.add('coupe', at, 0, 0, seed, dark);
  for (const x of [-.60, -.36, .36, .60]) {
    const red = mul(at, place(x, .55, -2.16));
    p.add('panel', mul(red, place(0, 0, 0, 0, 0, 0, .10)), RED, stop, x);
    p.see('bruma', mul(red, place(0, 0, -.05, 0, 0, 0, .55)), stop * 1.1, 2);
  }
  for (const s of [-.58, .58]) {
    p.add('bulb', mul(at, place(s, .56, 2.06, 0, 0, 0, .13, .065, .07)), 1.6 * front);
    p.see('bruma', mul(at, place(s, .56, 2.20, 0, 0, 0, .50)), .9 * front, 3);
    p.see('bruma', mul(at, place(s, .04, 3.9, PI / 2, 0, 0, .55, 1.9, 1)), .35 * front, 3);
  }
}

export function coche({ far, t, kick, bass, ring, i }) {
  const p = pile(), road = far * 2.6 + t * 1.2 + i * 17, bump = sin(t * 9) * .002 + kick * .006, all = max(kick * .3, ring);
  const inside = place(0, bump, 0, 0, 0, sin(t * 1.1) * .008), on = (name, m, ...more) => p.add(name, mul(inside, m), ...more);
  on('cabina', place(0, 0, 0));
  for (const s of [-1, 1]) on('butaca', place(s * .47, .60, .06, .16, s * .05, 0), 0, 0, s);

  // one jumps with the bass and the other with the kick
  for (const [x, y, z, r, v] of [[-.512, .877, .885, .066, .30 + bass * .45], [-.348, .877, .925, .066, .42 + kick * .5], [-.430, .902, .905, .026, .6]]) {
    const m = place(x, y, z, .20, 0, 0, r);
    on('panel', m, DIAL, v);
    on('hoop', mul(m, place(0, 0, -.02, 0, 0, 0, 1.06, 1.06, .8)));
  }
  on('panel', place(0, .752, .940, .30, 0, 0, .150, .044, 1), RADIO);
  on('panel', place(0, .672, .915, .30, 0, 0, .150, .024, 1), KEYS);
  for (const x of [-.11, 0, .11]) on('bead', place(x, .60, .888, .45, 0, 0, .026, .026, .020), 0, 0, x);
  on('volante', place(-.43, .655, .75, .44, 0, sin(t * .7) * .22 + sin(t * 2.1) * .04));
  on('palanca', place(.02, .478, .72, .12 + kick * .05, 0, .08, 1.15));

  const [ux, uy, uz] = CUP_AT;
  on('cup', place(ux, uy, uz, 0, .6, sin(t * 60) * .008 * all, CUP_BIG));
  on('trago', place(ux, uy + 1.95 * CUP_BIG, uz, 0, 0, 0, (cupR(1.95) - .065) * CUP_BIG), DRINK, all);
  for (const [x, z, a, pink, k] of [[-.066, .385, .10, 1, 0], [.070, .415, -.14, 0, 1]]) {
    const b = sin(t * 88 + k * 2) * all;
    on('phone', place(x + b * .004, .578 + abs(b) * .008, z, PI / 2 - .40, 0, a + b * .06, .116), .55 + ring * (1.1 + .5 * sin(t * 13 + k * 3)) + kick * .4, pink, k * .4, .85);
    if (ring) p.see('bruma', mul(inside, place(x, .64, z + .02, PI / 2 - .8, 0, 0, .17)), .28 + .2 * sin(t * 13 + k * 3), 3);
  }

  for (let k = 0; k < 6; k++) on('pill', place(-.045 + (k % 3) * .045 + rnd(k) * .02, .607 + kick * .006 * rnd(k, 2), .515 + (k > 2 ? .04 : 0) + rnd(k, 3) * .02, PI / 2 - .3, 0, k * 2, .017), k % 4, k % 3 / 2, k, 1.3);
  // mirror, the heart and what her grandma gave her for the road
  const w = sin(t * 1.9 + 1) * .16 + kick * .08;
  on('cable', between([.075, 1.25, .705], [.075 + w * .10, 1.155, .70], .0016), 0, 0, 0, 5);
  on('omamori', place(.075 + w * .14, 1.115, .70, 0, sin(t * .8) * .5, w, .046), 0, 0, .3, 1.6);
  on('stick', between([0, 1.36, .66], [0, 1.30, .72], .008));
  on('retro', place(0, 1.275, .715, .1, 0, 0));
  on('panel', place(0, 1.275, .697, .1, 0, 0, .120, .028, 1), HOUSE, 0, 3);
  const sw = sin(t * 2.4) * .20 + sin(t * 31) * .03 * all, hx = -.055, hy = 1.24 + bump, L = .125;
  chain(p, [hx, hy, .70], [hx + sin(sw) * L, hy - cos(sw) * L, .70], .001, .0042, false);
  const hang = mul(place(hx, hy, .70, 0, 0, sw), place(0, -L - .052, 0, 0, sin(t * 1.3) * .5 + .15, 0, .072));
  p.add('corazonA', mul(hang, place(-.07, .02, 0, 0, 0, -.16)), 0, 0, 0, 2.2);
  p.add('corazonB', mul(hang, place(.13, -.12, 0, 0, 0, .20 + kick * .12)), 0, 0, 0, 2.2);

  for (let k = 0; k < 26; k++) {
    const q = k % 2 ? 1 : -1, zz = ((k * 2.6 - road) % 68 + 68) % 68 - 2, tall = 3 + rnd(k) * 9;
    p.add('torre', place(q * (7 + rnd(k, 2) * 4), tall + ROAD, zz, 0, 0, 0, 2.2, tall, 2.3), HOUSE, 1.5 + kick * .7, rnd(k, 3));
  }
  for (let k = 0; k < 5; k++) {
    const tall = 7 + rnd(k, 6) * 5;
    p.add('torre', place((k - 2) * 7.5, tall, 58, 0, 0, 0, 3.2, tall, 2), HOUSE, 1.9 + kick, rnd(k, 5));
  }
  for (let k = 0; k < 64; k++) {
    const q = k % 2 ? 1 : -1, zz = 4 + ((k * 1.13 - road) % 54 + 54) % 54, low = k % 3 === 0, r = (.10 + .10 * rnd(k, 4)) * (1 + zz * .035);
    p.see('bruma', place(q * (low ? 2.6 + rnd(k) * 1.6 : 4 + rnd(k) * 3), low ? .5 + rnd(k, 7) * .5 : 2 + rnd(k, 7) * 4.5, zz, 0, 0, 0, r), (.6 + .8 * rnd(k, 8)) * (1 + kick * .8), 1, rnd(k, 9));
  }

  p.add('panel', place(0, ROAD + .008, 32, PI / 2, 0, 0, 14, 32, 1), TAR, road % 60);
  const cx = 1.5 + sin(t * .4) * .2, cz = 9.3 + sin(t * .5) * .7, stop = .65 + kick * .5 + ring * .5;
  const it = place(cx, ROAD, cz, 0, .10 + sin(t * .4) * .03, 0), back = mul(it, place(0, 0, -2.16));
  p.add('coupe', it, 0, 0, 1, 1.8);
  for (const x of [-.60, -.36, .36, .60]) {
    p.add('panel', mul(back, place(x, .55, 0, 0, 0, 0, .10)), RED, stop, x);
    p.see('bruma', mul(back, place(x, .55, -.05, 0, 0, 0, .60)), stop * 1.3, 2);
    p.see('bruma', mul(back, place(x, .03, -1.3, PI / 2, 0, 0, .28, 1.5, 1)), stop * 1.2, 2);
  }
  p.add('panel', mul(back, place(0, .50, -.01, 0, 0, 0, .21, .075, 1)), PLATE);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10 + t * .35) % 1, s = k % 2 ? 1 : -1;
    p.see('puff', mul(back, place(s * (.60 + a * (.3 + .5 * rnd(k))), .16 + a * .5, -.1 - a * 1.5, 0, 0, k + t * .2, .14 + a * .6)), .8 * (1 - a) * (1 + kick * .5), 0, k);
  }
  p.see('lunas', inside, .8 + kick * .4, 0, i);

  let cam = { eye: [.02 + sin(t * .5) * .03, 1.17 + sin(t * .7) * .01, -.33 + min(.14, far * .014)], to: [.0 + sin(t * .4) * .03, .86, .9], zoom: .72 };
  if (i > 12) cam = { eye: [.20, 1.14, -.22 + far * .03], to: [-.10, .86, .8], zoom: .76 };
  else if (i > 5) cam = { eye: [.10 + sin(t * .5) * .02, 1.15, -.24 + min(.10, far * .02)], to: [.05, .81 - ring * .02, .75], zoom: .74 };
  const pass = max(0, sin(road * .7)) ** 3;
  return {
    ...p, bare: 1, light: 2.4, cam: { ...cam, roll: sin(t * .6) * .02 },
    air: [.030, .037, .041, .022],
    lamps: [[.10, 1.36, .05, .30 + .14 * ring], [-.62 + .3 * sin(road * .35), 1.32, 1.35, .30 + pass * .5], [.30, .95, .55, .10 + .10 * all], [cx, 3.2, cz - 4, 9 + 5 * kick]],
    wet: [[ROAD, -1]],
    door: [.0, .56, .4], ring: [-.066, .60, .40],
  };
}
