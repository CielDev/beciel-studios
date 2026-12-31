// everything solid is built here with numbers, no model files.
// a vertex is x y z, normal, material
export const PLASTIC = 0, SCREEN = 1, KEYS = 2, CHROME = 3, CONCRETE = 4, PAINT = 5, LAMP = 6, GLASS = 7, FOAM = 8, RUBBER = 9;
export const ELLA = 10, AMIGA = 11, BLOCK = 12, TV = 13, LEATHER = 14, FUR = 15, BILL = 16, SHEET = 19;
export const DENIM = 20, LIQUID = 21, SMOKE = 22, CLOTH = 23, CREAM = 24, MIRROR = 25;

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => {
  const l = Math.hypot(...a) || 1;
  return a.map(v => v / l);
};

export const blank = () => ({ v: [], i: [] });

// a sheet of points, nu by nv, joined up
export function sheet(m, nu, nv, mat, at) {
  const base = m.v.length / 7;
  for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) {
    const [p, n] = at(a / nu, b / nv);
    m.v.push(...p, ...unit(n), mat);
  }
  for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) {
    const k = base + b * (nu + 1) + a;
    m.i.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1);
  }
}

export function box(m, at, half, r, mat, seg = 4, bend) {
  const core = half.map(h => Math.max(h - r, 0));
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
    sheet(m, seg, seg, mat, (a, b) => {
      const p = [0, 0, 0], u = (ax + 1) % 3, w = (ax + 2) % 3;
      p[ax] = half[ax] * s;
      // points bunched up at the rounded edges, the flat middle doesnt need any
      const ease = x => Math.sin((x - .5) * Math.PI) * .5 + .5;
      p[u] = (ease(a) * 2 - 1) * half[u];
      p[w] = (ease(b) * 2 - 1) * half[w];
      const c = p.map((v, k) => Math.min(core[k], Math.max(-core[k], v)));
      const n = r > 0 ? unit(sub(p, c)) : [0, 0, 0].map((_, k) => k === ax ? s : 0);
      const q = r > 0 ? c.map((v, k) => v + n[k] * r) : p;
      const out = q.map((v, k) => v + at[k]);
      return [bend ? bend(out) : out, n];
    });
  }
}

export function ball(m, at, rad, mat, nu = 10, nv = 6) {
  sheet(m, nu, nv, mat, (a, b) => {
    const t = a * Math.PI * 2, f = b * Math.PI;
    const n = [Math.sin(f) * Math.cos(t), Math.cos(f), Math.sin(f) * Math.sin(t)];
    return [n.map((v, k) => v * rad[k] + at[k]), n.map((v, k) => v / rad[k])];
  });
}

// spins a list of [radius, height] round y
export function lathe(m, line, mat, n = 40) {
  for (let k = 0; k + 1 < line.length; k++) {
    const [r0, y0] = line[k], [r1, y1] = line[k + 1];
    sheet(m, n, 1, mat, (a, b) => {
      const t = a * Math.PI * 2, r = b ? r1 : r0;
      return [[Math.cos(t) * r, b ? y1 : y0, Math.sin(t) * r], [Math.cos(t) * (y1 - y0), r0 - r1, Math.sin(t) * (y1 - y0)]];
    });
  }
}

export function rod(m, at, r, len, mat, n = 8) {
  const side = blank();
  lathe(side, [[0, 0], [r, 0], [r, len], [0, len]], mat, n);
  join(m, side, p => p.map((v, k) => v + at[k]));
}

export function join(m, b, move) {
  const base = m.v.length / 7;
  for (let k = 0; k < b.v.length; k += 7) m.v.push(...move(b.v.slice(k, k + 3)), ...b.v.slice(k + 3, k + 7));
  for (const i of b.i) m.i.push(i + base);
}

export function face(m, pts, mat) {
  const base = m.v.length / 7, n = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
  for (const p of pts) m.v.push(...p, ...n, mat);
  for (let k = 2; k < pts.length; k++) m.i.push(base, base + k - 1, base + k);
}

// same phone as the two on the chains, the screen looks at -z
function phone(far) {
  const m = blank(), seg = far ? 2 : 6;
  const waist = ([x, y, z]) => [x * (1 + .09 * Math.cos(y * 2.4 + .5)), y, z];
  box(m, [0, 0, 0], [.50, 1.18, .20], .17, PLASTIC, far ? 3 : 8, waist);
  box(m, [0, .47, -.19], [.36, .40, .03], far ? 0 : .03, RUBBER, seg);
  box(m, [0, .47, -.215], [.28, .30, .015], 0, SCREEN, 1);
  if (far) box(m, [0, -.58, -.2], [.34, .40, .02], 0, KEYS, 1);
  else {
    for (let y = 0; y < 4; y++) for (let x = -1; x < 2; x++) ball(m, [x * .28, -.41 - y * .19 + x * x * .03, -.195], [.115, .072, .05], KEYS, 8, 4);
    ball(m, [0, -.12, -.2], [.15, .08, .05], CHROME, 10, 5);
    for (const s of [-1, 1]) ball(m, [s * .31, -.13, -.195], [.12, .05, .04], KEYS, 8, 4);
    box(m, [0, 1.0, -.2], [.13, .018, .015], 0, RUBBER, 1);
    // the back: battery lid with its latch, holes for the speaker, screws, and the line where both halves meet
    box(m, [0, 0, .01], [.504, 1.184, .009], .008, RUBBER, 8, waist);
    box(m, [0, -.42, .19], [.375, .60, .03], .025, PLASTIC, 5, waist);
    box(m, [0, -.42, .185], [.395, .62, .02], .015, RUBBER, 5, waist);
    box(m, [0, .06, .222], [.10, .035, .012], .01, RUBBER, 2);
    for (let k = 0; k < 5; k++) box(m, [0, .50 + k * .075, .20], [.20 - Math.abs(k - 2) * .04, .014, .008], 0, RUBBER, 1);
    for (const x of [-.36, .36]) for (const y of [.36, .98]) ball(m, [x, y, .19], [.035, .035, .02], CHROME, 6, 3);
    // buttons on the side
    for (const y of [.55, .30]) box(m, [.52, y, 0], [.03, .10, .05], .02, KEYS, 3);
  }
  rod(m, [-.34, 1.05, .02], .075, .30, RUBBER, far ? 4 : 10);
  rod(m, [-.34, 1.3, .02], .026, .72, CHROME, far ? 3 : 8);
  if (!far) ball(m, [-.34, 2.04, .02], [.042, .05, .042], CHROME, 8, 5);
  return m;
}

// one link lying along y
function link(nu, nv) {
  const m = blank(), len = .95, fat = .30;
  sheet(m, nu, nv, CHROME, (a, b) => {
    const t = a * Math.PI * 2, f = b * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    const mid = [c, s + Math.sign(Math.round(s * 1e6)) * len, 0];
    const n = [c * Math.cos(f), s * Math.cos(f), Math.sin(f)];
    return [mid.map((v, k) => v + n[k] * fat), n];
  });
  return m;
}

// an old saloon with flat sides, z is the nose
function car() {
  const m = blank();
  const line = [[-2.25, .30], [-2.30, .62], [-2.22, .92], [-1.35, .98], [-.80, 1.42], [.55, 1.44], [1.12, 1.0], [2.12, .90], [2.28, .66], [2.24, .30]];
  const wide = y => y > 1 ? .86 - (y - 1) * .42 : .86 + .05 * Math.sin((y - .3) * 4.4);
  for (let k = 0; k + 1 < line.length; k++) {
    const [z0, y0] = line[k], [z1, y1] = line[k + 1], a = wide(y0), b = wide(y1), glass = k === 3 || k === 5;
    face(m, [[-a, y0, z0], [a, y0, z0], [b, y1, z1], [-b, y1, z1]], PAINT);
    if (glass) {
      const up = .012, mix = (s, t) => [(s * (a + (b - a) * t)) * .86, y0 + (y1 - y0) * t + up, z0 + (z1 - z0) * t + (k === 3 ? -up : up)];
      face(m, [mix(-1, .12), mix(1, .12), mix(1, .9), mix(-1, .9)], GLASS);
    }
  }
  for (const s of [-1, 1]) {
    const at = (z, y, out = 0) => [s * (wide(y) + out), y, z];
    face(m, [at(-2.25, .30), at(2.24, .30), at(2.28, .66), at(-2.30, .62)], PAINT);
    face(m, [at(-2.30, .62), at(2.28, .66), at(2.12, .90), at(1.12, 1), at(-1.35, .98), at(-2.22, .92)], PAINT);
    face(m, [at(-1.35, .98), at(1.12, 1), at(.55, 1.44), at(-.80, 1.42)], PAINT);
    face(m, [at(-1.12, 1.03, .008), at(-.14, 1.03, .008), at(-.14, 1.37, .008), at(-.74, 1.37, .008)], GLASS);
    face(m, [at(-.04, 1.03, .008), at(.94, 1.04, .008), at(.50, 1.38, .008), at(-.04, 1.38, .008)], GLASS);
    box(m, [s * .92, .66, 0], [.02, .025, 2.1], 0, CHROME, 1);
    box(m, [s * .62, .74, 2.24], [.17, .09, .04], .02, LAMP, 2);
    box(m, [s * .66, .76, -2.27], [.16, .07, .03], .02, RUBBER, 2);
    box(m, [s * 1.0, 1.05, .82], [.09, .055, .05], .03, PAINT, 3);
    for (const z of [-1.4, 1.42]) {
      const w = blank();
      lathe(w, [[0, 0], [.22, 0], [.33, .02], [.33, .2], [0, .2]], RUBBER, 16);
      join(m, w, ([x, y, q]) => [s * (.72 + y), .30 + x, z + q]);
    }
  }
  box(m, [0, .5, 2.31], [.88, .07, .05], .04, CHROME, 3);
  box(m, [0, .5, -2.33], [.88, .07, .05], .04, CHROME, 3);
  box(m, [0, .74, 2.25], [.40, .08, .03], .01, RUBBER, 1);
  return m;
}

function pillar() {
  const m = blank();
  box(m, [0, 0, 0], [.34, 2.2, .34], .03, CONCRETE, 3);
  // pipe down one side
  rod(m, [.40, -2.2, .12], .045, 4.4, CHROME, 8);
  return m;
}

function tube() {
  const m = blank();
  box(m, [0, .06, 0], [.10, .035, .78], .01, CONCRETE, 1);
  box(m, [0, 0, 0], [.03, .03, .72], .028, LAMP, 3);
  return m;
}

export const CUP = 2.4, LEVEL = 1.95;
export const cupR = y => .78 + (1.14 - .78) * y / CUP;

function cup() {
  const m = blank(), wall = .07;
  const out = [[0, .02], [cupR(0), .02]];
  for (let k = 1; k < 12; k++) out.push([cupR(k * .19), k * .19]);
  // two cups, the outer one stops a bit lower
  out.push([cupR(2.12), 2.10], [cupR(2.12) + .045, 2.12], [cupR(2.12) + .045, 2.2], [cupR(2.2), 2.21], [cupR(2.32), 2.32], [cupR(CUP) + .05, 2.34], [cupR(CUP) + .06, 2.39], [cupR(CUP) + .02, CUP + .015], [cupR(CUP) - wall, 2.38]);
  for (let k = 9; k >= 0; k--) out.push([cupR(k * .23) - wall, .08 + k * .23]);
  out.push([0, .08]);
  lathe(m, out, FOAM, 72);
  return m;
}

// the skin of the drink. the waves are in the shader
function skin() {
  const m = blank(), r = cupR(LEVEL) - .065;
  sheet(m, 96, 40, GLASS, (a, b) => [[Math.cos(a * Math.PI * 2) * b * r, 0, Math.sin(a * Math.PI * 2) * b * r], [0, 1, 0]]);
  return m;
}

const one = (fn, ...a) => {
  const m = blank();
  fn(m, ...a);
  return m;
};

export const shapes = {
  phone: phone(false),
  phoneFar: phone(true),
  link: link(28, 8),
  linkFar: link(10, 4),
  car: car(),
  pillar: pillar(),
  tube: tube(),
  cup: cup(),
  skin: skin(),
  bar: one(box, [0, 0, 0], [1, 1, 1], 0, CHROME, 1),
  bulb: one(ball, [0, 0, 0], [1, 1, 1], LAMP, 8, 5),
  bubble: one(ball, [0, 0, 0], [1, 1, 1], GLASS, 16, 10),
  ice: one(box, [0, 0, 0], [1, 1, 1], .22, GLASS, 6),
  // big flat square for the water
  plane: one(sheet, 1, 1, GLASS, (a, b) => [[a * 2 - 1, 0, b * 2 - 1], [0, 1, 0]]),
};
