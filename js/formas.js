const { sin, cos, abs, sign, min, max, hypot, PI } = Math;

export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const add = (a, b, s = 1) => a.map((v, k) => v + b[k] * s);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = a => {
  const l = hypot(...a) || 1;
  return a.map(v => v / l);
};
export const ease = x => (x = min(1, max(0, x))) * x * (3 - 2 * x);
export const mix = (a, b, t) => a + (b - a) * t;

// matrices, by columns like gl wants
export function mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3];
  return o;
}

export function place(x = 0, y = 0, z = 0, ax = 0, ay = 0, az = 0, sx = 1, sy = sx, sz = sx) {
  const a = cos(ax), b = sin(ax), c = cos(ay), d = sin(ay), e = cos(az), f = sin(az);
  return new Float32Array([
    c * e * sx, c * f * sx, -d * sx, 0,
    (b * d * e - a * f) * sy, (b * d * f + a * e) * sy, b * c * sy, 0,
    (a * d * e + b * f) * sz, (a * d * f - b * e) * sz, a * c * sz, 0,
    x, y, z, 1]);
}

export const at = (m, p) => [0, 1, 2].map(k => m[k] * p[0] + m[k + 4] * p[1] + m[k + 8] * p[2] + m[k + 12]);
export const basis = (x, y, z, o, s = 1) => new Float32Array([...x.map(v => v * s), 0, ...y.map(v => v * s), 0, ...z.map(v => v * s), 0, ...o, 1]);

// shortest turn from one direction to another, around a point that ends up somewhere else
export function swing(a, b, from, to) {
  const v = cross(a, b), c = dot(a, b), k = 1 / (1 + c), [x, y, z] = v;
  const r = new Float32Array([c + x * x * k, x * y * k + z, x * z * k - y, 0, x * y * k - z, c + y * y * k, y * z * k + x, 0, x * z * k + y, y * z * k - x, c + z * z * k, 0, 0, 0, 0, 1]);
  return mul(mul(place(...to), r), place(...from.map(q => -q)));
}

export function lens(eye, to, zoom, win) {
  const f = unit(sub(to, eye)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), N = .05, F = 40, a = (F + N) / (N - F), b = 2 * F * N / (N - F), x = zoom / win;
  const e = v => -dot(v, eye);
  return new Float32Array([
    r[0] * x, u[0] * zoom, -f[0] * a, f[0], r[1] * x, u[1] * zoom, -f[1] * a, f[1], r[2] * x, u[2] * zoom, -f[2] * a, f[2],
    e(r) * x, e(u) * zoom, dot(f, eye) * a + b, -dot(f, eye)]);
}

export const blank = () => ({ v: [], i: [] });

export function sheet(m, nu, nv, f) {
  const base = m.v.length / 11, e = 1e-3;
  for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) {
    const u = a / nu, v = b / nv, p = f(u, v);
    // the poles have no slope, look a bit further in
    const w = min(1 - e * 4, max(e * 4, v)), s = min(1 - e * 4, max(e * 4, u));
    const n = unit(cross(sub(f(s + e, w), f(s - e, w)), sub(f(s, w + e), f(s, w - e))));
    m.v.push(...p, ...n, u, v, 1, 0, 0);
  }
  for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) {
    const k = base + b * (nu + 1) + a;
    m.i.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1);
  }
  return m;
}

export const quad = (w, h) => sheet(blank(), 1, 1, (a, b) => [(a * 2 - 1) * w, (b * 2 - 1) * h, 0]);

const sq = (v, e) => sign(v) * abs(v) ** e;
// a rounded slab: w and h are halves, n how square it is, line is [how far in, z] from the back to the front
export function slab(m, w, h, n, line, seg = 48, bend = p => p) {
  const rim = (t, inset) => [sq(cos(t), 2 / n) * (w - inset), sq(sin(t), 2 / n) * (h - inset)];
  const rows = [[min(w, h) * .999, line[0][1]], ...line, [min(w, h) * .999, line[line.length - 1][1]]];
  for (let k = 0; k + 1 < rows.length; k++) {
    const [i0, z0] = rows[k], [i1, z1] = rows[k + 1], lid = k === 0 || k === rows.length - 2;
    sheet(m, seg, lid ? 5 : 1, (a, b) => {
      const [x, y] = rim(a * PI * 2, mix(i0, i1, b));
      return bend([x, y, mix(z0, z1, b)]);
    });
  }
  // the bevel shares its light with whats next to it, otherwise you see every ring
  const sum = {}, key = k => m.v.slice(k, k + 3).map(q => Math.round(q * 1500)).join();
  for (let k = 0; k < m.v.length; k += 11) {
    const s = sum[key(k)] = sum[key(k)] || [0, 0, 0];
    for (let q = 0; q < 3; q++) s[q] += m.v[k + 3 + q];
  }
  for (let k = 0; k < m.v.length; k += 11) {
    const s = unit(sum[key(k)]);
    for (let q = 0; q < 3; q++) m.v[k + 3 + q] = s[q];
  }
  return m;
}

export const lathe = (m, line, n = 24) => sheet(m, n, (line.length - 1) * 3, (a, b) => {
  const k = min(line.length - 2, Math.floor(b * (line.length - 1))), t = b * (line.length - 1) - k, r = mix(line[k][0], line[k + 1][0], t), w = -a * PI * 2;
  return [cos(w) * r, mix(line[k][1], line[k + 1][1], t), sin(w) * r];
});

export const ball = (m, rx, ry = rx, rz = rx, n = 16) => sheet(m, n, n >> 1, (a, b) => {
  const t = a * PI * 2, f = b * PI;
  return [sin(f) * cos(t) * rx, cos(f) * ry, sin(f) * sin(t) * rz];
});

// a wire following a line of points
export function tube(m, f, r, nu, nv) {
  return sheet(m, nu, nv, (a, b) => {
    const p = f(a), d = unit(sub(f(a + .002), f(a - .002))), u = unit(cross(d, abs(d[2]) > .9 ? [0, 1, 0] : [0, 0, 1])), w = cross(d, u), t = b * PI * 2;
    return p.map((v, k) => v + (u[k] * cos(t) + w[k] * sin(t)) * r);
  });
}

export const link = (long, fat, r) => tube(blank(), a => {
  const t = a * PI * 2;
  return [cos(t) * fat, sin(t) * fat + sign(sin(t)) * min(1, abs(sin(t)) * 6) * long, 0];
}, r, 28, 8);

export function join(m, s, t = place()) {
  const base = m.v.length / 11, o = [t[12], t[13], t[14]];
  for (let k = 0; k < s.v.length; k += 11) m.v.push(...at(t, s.v.slice(k, k + 3)), ...unit(sub(at(t, s.v.slice(k + 3, k + 6)), o)), ...s.v.slice(k + 6, k + 11));
  for (const i of s.i) m.i.push(i + base);
  return m;
}
