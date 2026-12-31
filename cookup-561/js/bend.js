import { shapes } from './mesh.js';
import { place, mul } from './stage.js';
import { cast } from './cast.js';

// legs and arms in one piece, for the shots where you see the knees up close
const { sin, cos, min, max, abs, exp, hypot, atan2, PI } = Math;
const BONES = ['hips', 'thigh_l', 'shin_l', 'thigh_r', 'shin_r', 'arm_l', 'forearm_l', 'hand_l', 'arm_r', 'forearm_r', 'hand_r'];
const ease = x => (x = min(1, max(0, x))) * x * (3 - 2 * x);

// where every piece hangs from when she stands still
function rest(c) {
  const at = {}, go = (k, x, y, z) => {
    const n = c.nodes[k], [a, b, d] = n.translation || [0, 0, 0];
    at[n.name] = [x - a, y + b, z + d];
    (n.children || []).forEach(q => go(q, ...at[n.name]));
  };
  go(c.root, 0, 0, 0);
  return at;
}

export const tris = ({ v, i }, [x, y, z] = [0, 0, 0]) => i.map(k => ({
  p: [v[k * 9] + x, v[k * 9 + 1] + y, v[k * 9 + 2] + z], n: v.slice(k * 9 + 3, k * 9 + 6), t: v.slice(k * 9 + 7, k * 9 + 9),
}));

// rounder corners and more triangles. crease moves a point once its placed
export function sew(l, mat, N, crease) {
  const m = { v: [], i: [], uv: true }, soft = {}, key = c => c.p.map(v => Math.round(v * 1e3)).join();
  for (const c of l) {
    const o = soft[key(c)] = soft[key(c)] || [0, 0, 0];
    for (let q = 0; q < 3; q++) o[q] += c.n[q];
  }
  const round = c => {
    const n = soft[key(c)], far = hypot(...n) || 1;
    return (n[0] * c.n[0] + n[1] * c.n[1] + n[2] * c.n[2]) / far > .35 ? { ...c, n: n.map(v => v / far) } : c;
  };
  for (let k = 0; k < l.length; k += 3) {
    const c = l.slice(k, k + 3).map(round), base = m.v.length / 9, at = [];
    for (let a = 0; a <= N; a++) for (let b = 0; b <= N - a; b++) {
      const w = [1 - (a + b) / N, a / N, b / N], all = f => c[0][f].map((_, q) => w[0] * c[0][f][q] + w[1] * c[1][f][q] + w[2] * c[2][f][q]);
      const flat = all('p'), n = all('n'), far = hypot(...n) || 1, u = n.map(v => v / far), p = [0, 0, 0];
      c.forEach((z, q) => {
        const d = (flat[0] - z.p[0]) * z.n[0] + (flat[1] - z.p[1]) * z.n[1] + (flat[2] - z.p[2]) * z.n[2];
        for (let e = 0; e < 3; e++) p[e] += w[q] * (flat[e] - d * z.n[e] * .6);
      });
      if (crease) crease(p, u);
      at.push([a, b]);
      m.v.push(...p, ...u, mat, ...all('t'));
    }
    const id = (a, b) => base + at.findIndex(q => q[0] === a && q[1] === b);
    for (let a = 0; a < N; a++) for (let b = 0; b < N - a; b++) {
      m.i.push(id(a, b), id(a + 1, b), id(a, b + 1));
      if (b < N - a - 1) m.i.push(id(a + 1, b), id(a + 1, b + 1), id(a, b + 1));
    }
  }
  return m;
}

function add(m, s) {
  const base = m.v.length / 9;
  for (const v of s.v) m.v.push(v);
  for (const k of s.i) m.i.push(k + base);
}

// x y z and how thick, from the wrist down
const PALM = [[0, .002, 0, .0172, .026], [.001, -.014, 0, .0150, .0245], [.002, -.030, .001, .0135, .0275], [.001, -.048, .001, .0125, .0290], [-.001, -.060, .001, .0105, .0275], [-.002, -.068, .001, .004, .020], [-.002, -.070, .001, 0, 0]];
const THUMB = [[0, -.012, -.014, .010, .011], [-.002, -.024, -.026, .0095, .0100], [-.005, -.037, -.035, .0082, .0084], [-.008, -.050, -.041, .0076, .0076], [-.011, -.059, -.044, .0056, .0056], [-.012, -.063, -.045, 0, 0]];

// the one she came with is a paddle. thumb looks forward, palm to her leg
function hand(m, [x, y, z], q, mat, uv) {
  const tube = (line, sides) => {
    const base = m.v.length / 9;
    line.forEach(([cx, cy, cz, rx, rz], k) => {
      const a = line[max(0, k - 1)], b = line[min(line.length - 1, k + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1;
      for (let s = 0; s <= sides; s++) {
        const t = s / sides * PI * 2, c = cos(t), e = sin(t), tip = (a[4] - b[4]) / l;
        const n = [c / (rx || .001), 0, e / (rz || .001)], far = hypot(...n), u = n.map((v, j) => v / far + d[j] / l * tip), len = hypot(...u) || 1;
        // the ring leans with the finger
        const lean = max(-.01, min(.01, -(c * rx * d[0] + e * rz * d[2]) / (d[1] || -1)));
        m.v.push(x + q * (cx + c * rx), y + cy + lean, z + cz + e * rz, q * u[0] / len, u[1] / len, u[2] / len, mat, ...uv);
      }
    });
    for (let k = 0; k < line.length - 1; k++) for (let s = 0; s < sides; s++) {
      const a = base + k * (sides + 1) + s, b = a + sides + 1;
      m.i.push(a, b, a + 1, a + 1, b, b + 1);
    }
  };
  tube(PALM, 14);
  [[-.0205, .048, -.16], [-.0065, .055, -.04], [.0075, .051, .07], [.0205, .040, .20]].forEach(([w, long, out], k) => {
    const line = [];
    for (let s = 0, fx = -.001, fy = -.054; s <= 7; s++) {
      const u = s / 7, r = (.0072 - .0017 * u) * [1, 1, 1, 1, 1, 1, .72, 0][s] * (k === 3 ? .86 : 1), curl = .10 + u * (.75 + k * .13);
      line.push([fx, fy, w + out * long * u, r, r]);
      fx -= sin(curl) * long / 7;
      fy -= cos(curl) * long / 7;
    }
    tube(line, 8);
  });
  tube(THUMB, 8);
}

// arms, and the jeans too if legs is a material
export function weld(name, who, skin, legs) {
  const at = rest(cast[who]), m = { v: [], i: [], uv: true, bone: [] };
  const get = (piece, ...cuts) => {
    const l = tris(shapes[who + '.' + piece], at[piece]), out = [];
    // every piece is closed, those lids would be inside the knee
    for (let k = 0; k < l.length; k += 3) if (!cuts.some(y => [0, 1, 2].every(q => abs(l[k + q].p[1] - y) < .003))) out.push(l[k], l[k + 1], l[k + 2]);
    return out;
  };
  const tie = pick => {
    for (let k = m.bone.length / 3; k < m.v.length / 9; k++) {
      const [a, b, w] = pick(m.v[k * 9], m.v[k * 9 + 1]);
      m.bone.push(BONES.indexOf(a), BONES.indexOf(b), 1 + w);
    }
  };
  const top = (x, y) => ['hips', x < 0 === at.thigh_l[0] < 0 ? 'thigh_l' : 'thigh_r', ease((.90 - y) / .17) * min(1, abs(x) / .045)];
  if (legs) {
    // tucked under at the bottom so the leg comes out of it with no hem
    add(m, sew(get('hips'), legs, 4, (p, u) => {
      const tuck = .024 * ease((.858 - p[1]) / .07);
      p[0] -= u[0] * tuck;
      p[2] -= u[2] * tuck;
    }));
    tie(top);
  }
  for (const s of ['_l', '_r']) {
    if (legs) {
      const hip = at['thigh' + s], knee = at['shin' + s], low = at['foot' + s];
      add(m, sew([...get('thigh' + s, knee[1]), ...get('shin' + s, knee[1])], legs, 4, (p, u) => {
        const [a, b] = p[1] > knee[1] ? [hip, knee] : [knee, low], k = (a[1] - p[1]) / (a[1] - b[1]);
        const an = atan2(p[2] - a[2] - (b[2] - a[2]) * k, p[0] - a[0] - (b[0] - a[0]) * k), wave = p[1] * 74 + sin(an * 2 + 1) * 1.8;
        const much = .15 + .85 * ease((knee[1] - .12 - p[1]) / .22) + .45 * exp(-(((p[1] - knee[1]) / .08) ** 2));
        const fold = sin(wave) * .010 * much * (.6 + .4 * sin(an * 3 + p[1] * 9));
        p[0] += u[0] * fold;
        p[2] += u[2] * fold;
        u[1] -= cos(wave) * .55 * much;
      }));
      tie((x, y) => y > .70 ? top(x, y) : ['thigh' + s, 'shin' + s, ease((knee[1] + .10 - y) / .20)]);
    }
    const elbow = at['forearm' + s], wrist = at['hand' + s];
    add(m, sew([...get('arm' + s, elbow[1]), ...get('forearm' + s, elbow[1], wrist[1])], skin, 3));
    hand(m, wrist, elbow[0] < 0 ? -1 : 1, skin, shapes[who + '.hand' + s].v.slice(7, 9));
    tie((x, y) => y > (elbow[1] + wrist[1]) / 2 ? ['arm' + s, 'forearm' + s, ease((elbow[1] + .045 - y) / .09)] : ['forearm' + s, 'hand' + s, ease((wrist[1] + .022 - y) / .044)]);
  }
  shapes[name] = m;
}

// from standing still to the pose, 3 rows for each
export function bones(who, pose) {
  const c = cast[who], out = new Float32Array(BONES.length * 12);
  if (!c) return out;
  const at = rest(c), hang = (k, from) => {
    const n = c.nodes[k], [x, y, z] = n.translation || [0, 0, 0], m = mul(from, place(-x, y, z, ...(pose[n.name] || []))), b = BONES.indexOf(n.name);
    if (b >= 0) out.set(mul(m, place(...at[n.name].map(v => -v))), b * 12);
    (n.children || []).forEach(q => hang(q, m));
  };
  hang(c.root, place(0, 0, 0));
  return out;
}

// sewing takes a moment, if it waits for her shot the picture stops right there
export function early(go) {
  const wait = setInterval(() => {
    if (!cast.grande || !cast.ella) return;
    clearInterval(wait);
    go();
  }, 150);
}
