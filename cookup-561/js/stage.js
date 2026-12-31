import { shapes } from './mesh.js';
import { target, drop, picture } from './gl.js';
import { cast } from './cast.js';

// draws the scenes made of meshes. a scene fills a list of things, each thing is a shape,
// 12 numbers for where it is and 4 more: light, pink, seed, how dark
const EACH = 16;

let geo = {}, rooms = null, skins = {};

export function reset() {
  geo = {};
  rooms = null;
  skins = {};
}

// 3 rows of 4, the last one is always 0 0 0 1 so it stays home
export function place(x, y, z, ax = 0, ay = 0, az = 0, sx = 1, sy = sx, sz = sx) {
  const a = Math.cos(ax), b = Math.sin(ax), c = Math.cos(ay), d = Math.sin(ay), e = Math.cos(az), f = Math.sin(az);
  return [
    c * e * sx, (b * d * e - a * f) * sy, (a * d * e + b * f) * sz, x,
    c * f * sx, (b * d * f + a * e) * sy, (a * d * f - b * e) * sz, y,
    -d * sx, b * c * sy, a * c * sz, z,
  ];
}

export function mul(a, b) {
  const o = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    o.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0));
  }
  return o;
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => {
  const l = Math.hypot(...a) || 1;
  return a.map(v => v / l);
};

const NEAR = .02, FAR = 120;

// world to clip in one go, in the order gl wants it. flip mirrors the world at that height first
function lens({ eye, to, up = [0, 1, 0], roll = 0, zoom = 1.1 }, win, flip) {
  const f = unit(to.map((v, k) => v - eye[k]));
  let r = unit(cross(up, f)), u = cross(f, r);
  const c = Math.cos(roll), s = Math.sin(roll);
  [r, u] = [r.map((v, k) => v * c + u[k] * s), u.map((v, k) => v * c - r[k] * s)];
  // same as the other scenes, a squarish window sees less to the sides but not nothing
  const k = zoom * 2 * Math.min(1, win / 1.5);
  const rows = [
    [...r.map(v => v * k / win), -dot(r, eye) * k / win],
    [...u.map(v => v * k), -dot(u, eye) * k],
    [...f.map(v => v * (FAR + NEAR) / (FAR - NEAR)), -dot(f, eye) * (FAR + NEAR) / (FAR - NEAR) - 2 * FAR * NEAR / (FAR - NEAR)],
    [...f, -dot(f, eye)],
  ];
  if (flip !== undefined) for (const q of rows) {
    q[3] += q[1] * 2 * flip;
    q[1] = -q[1];
  }
  return new Float32Array([0, 1, 2, 3].flatMap(col => rows.map(q => q[col])));
}

function load(gl, name) {
  const s = shapes[name], long = s.uv ? 36 : 28, g = { set: 0, n: s.i.length, vao: gl.createVertexArray(), inst: gl.createBuffer(), room: 0 };
  // materials from 30 up go in fives, one five per program
  for (let k = 6; k < s.v.length; k += long / 4) if (s.v[k] > 29) g.set = Math.max(g.set, Math.floor(s.v[k] / 5) - 5);
  gl.bindVertexArray(g.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(s.v), gl.STATIC_DRAW);
  [[0, 3, 0], [1, 3, 12], [2, 1, 24]].forEach(([at, size, from]) => {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, long, from);
  });
  if (s.uv) {
    gl.enableVertexAttribArray(7);
    gl.vertexAttribPointer(7, 2, gl.FLOAT, false, long, 28);
  }
  if (s.bone) {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(s.bone), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(8);
    gl.vertexAttribPointer(8, 3, gl.FLOAT, false, 0, 0);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(s.i), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, g.inst);
  for (let k = 0; k < 4; k++) {
    gl.enableVertexAttribArray(3 + k);
    gl.vertexAttribPointer(3 + k, 4, gl.FLOAT, false, EACH * 4, k * 16);
    gl.vertexAttribDivisor(3 + k, 1);
  }
  return g;
}

// colour and depth with 4 samples, thin chains crawl like ants without it
function room(gl, w, h) {
  if (rooms && rooms.w === w && rooms.h === h) return rooms;
  if (rooms) {
    [rooms.up, rooms.down].forEach(t => drop(gl, t));
    [rooms.fb, rooms.low].forEach(f => gl.deleteFramebuffer(f));
    rooms.bufs.forEach(b => gl.deleteRenderbuffer(b));
  }
  const fmt = gl.half ? gl.RGBA16F : gl.RGBA8, bufs = [];
  const buf = (kind, many, bw, bh, slot) => {
    const b = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, b);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, kind, bw, bh);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, b);
    bufs.push(b);
  };
  const fb = gl.createFramebuffer(), low = gl.createFramebuffer(), hw = w + 1 >> 1, hh = h + 1 >> 1;
  const up = target(gl, hw, hh), down = target(gl, hw, hh);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  buf(fmt, 4, w, h, gl.COLOR_ATTACHMENT0);
  buf(gl.DEPTH_COMPONENT24, 4, w, h, gl.DEPTH_ATTACHMENT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, low);
  buf(gl.DEPTH_COMPONENT24, 0, hw, hh, gl.DEPTH_ATTACHMENT);
  return rooms = { w, h, fb, low, up, down, bufs };
}

// the solids need the program of whoever made each shape
function paint(gl, prs, list, seen) {
  const by = {};
  for (const name in list) (by[geo[name].set] = by[geo[name].set] || {})[name] = 1;
  for (const k in by) put(gl, prs[k], by[k], seen);
}

function put(gl, pr, list, seen) {
  const at = n => n in pr.loc ? pr.loc[n] : pr.loc[n] = gl.getUniformLocation(pr.id, n);
  gl.useProgram(pr.id);
  for (const k in seen) {
    const v = seen[k];
    if (typeof v === 'number') gl.uniform1f(at(k), v);
    else if (v.length === 16 && k !== 'uLamps') gl.uniformMatrix4fv(at(k), false, v);
    else if (v.length === 2) gl.uniform2fv(at(k), v);
    else if (v.length === 3) gl.uniform3fv(at(k), v);
    else gl.uniform4fv(at(k), v);
  }
  for (const name in list) {
    const g = geo[name];
    if (!g.many) continue;
    // the giant is the same girl with a bigger texture
    if (pr.her) gl.uniform1i(pr.her, name.startsWith('grande.') ? 4 : 1);
    gl.bindVertexArray(g.vao);
    gl.drawElementsInstanced(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0, g.many);
  }
}

function send(gl, list) {
  for (const name in list) {
    const g = geo[name] = geo[name] || load(gl, name), a = list[name];
    g.many = a.length / EACH;
    gl.bindBuffer(gl.ARRAY_BUFFER, g.inst);
    if (a.length > g.room) {
      g.room = a.length * 1.3 | 0;
      gl.bufferData(gl.ARRAY_BUFFER, g.room * 4, gl.DYNAMIC_DRAW);
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, a instanceof Float32Array ? a : new Float32Array(a));
  }
}

function dress(gl, prs) {
  for (const pr of prs) if (!pr.her) {
    const spot = n => gl.getUniformLocation(pr.id, n);
    gl.useProgram(pr.id);
    pr.her = spot('u_ella');
    gl.uniform1i(spot('u_amiga'), 2);
    gl.uniform1i(spot('u_dibujos'), 3);
    gl.uniform1i(spot('u_billete'), 5);
  }
  ['ella', 'amiga', 'dibujos', 'grande', 'billete'].forEach((who, k) => {
    gl.activeTexture(gl.TEXTURE1 + k);
    if (!skins[who]) {
      if (!cast[who]) return;
      skins[who] = picture(gl, cast[who].img);
      if (k < 2) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    }
    gl.bindTexture(gl.TEXTURE_2D, skins[who]);
  });
  gl.activeTexture(gl.TEXTURE0);
}

// solid: stuff you cant see through. clear: bubbles and ice, after everything. wet: flat water, [height, 1 up or -1 down]
export function show(gl, pr, out, set, base) {
  const r = room(gl, out.w, out.h), win = out.w / out.h;
  const { cam, solid, clear = {}, wet = [], skin, light = 1.7 } = set, air = set.air.map((v, k) => k < 3 ? v * light : v);
  // far away theres smoke, not nothing
  solid.dark = [...solid.dark || [], ...place(...cam.eye, 0, 0, 0, 55), 0, 0, 0, 1];
  const lamps = new Float32Array(16);
  set.lamps.slice(0, 4).forEach((l, k) => lamps.set(l, k * 4));
  const common = { ...base, uAir: air, uLamps: lamps, uInside: set.inside || 0, uLight: light };
  if (set.bones) common.uBones = set.bones;
  dress(gl, pr.solids);
  send(gl, solid);
  send(gl, clear);

  gl.enable(gl.DEPTH_TEST);
  // whatever has nothing in front is fog
  gl.clearColor(...air.slice(0, 3).map(v => v * .9), 1);
  for (const [y, side] of wet) {
    const t = side > 0 ? r.up : r.down;
    gl.bindFramebuffer(gl.FRAMEBUFFER, r.low);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
    gl.viewport(0, 0, t.w, t.h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    paint(gl, pr.solids, solid, {
      ...common, uSee: lens(cam, win, y), uEye: [cam.eye[0], 2 * y - cam.eye[1], cam.eye[2]], uCut: [y, side], uRes: [t.w, t.h],
    });
  }

  gl.bindFramebuffer(gl.FRAMEBUFFER, r.fb);
  gl.viewport(0, 0, r.w, r.h);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const main = { ...common, uSee: lens(cam, win), uEye: cam.eye, uCut: [0, 0], uRes: [r.w, r.h] };
  paint(gl, pr.solids, solid, main);

  for (const [y, side] of wet) {
    send(gl, { plane: [...place(cam.eye[0], y, cam.eye[2], 0, 0, 0, 90, 1, 90), 0, 0, 0, 1] });
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, (side > 0 ? r.up : r.down).tex);
    put(gl, pr.water, { plane: 1 }, { ...main, uSide: side, uSkin: 0 });
  }
  if (skin) {
    send(gl, { skin: [...place(0, skin, 0), 0, 0, 0, 1] });
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, r.down.tex);
    put(gl, pr.water, { skin: 1 }, { ...main, uSide: -1, uSkin: 1 });
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  paint(gl, pr.solids, clear, main);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
  gl.disable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, r.fb);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, out.fb);
  gl.blitFramebuffer(0, 0, r.w, r.h, 0, 0, r.w, r.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.bindVertexArray(gl.empty);

  // where something ended up on screen, 0 to 1 for doors and in screen heights for the phones
  const m = main.uSee, on = p => {
    const w = Math.max(.05, m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]);
    return [0, 1].map(k => (m[k] * p[0] + m[k + 4] * p[1] + m[k + 8] * p[2] + m[k + 12]) / w / 2);
  };
  const d = on(set.door || cam.to), q = on(set.ring || cam.to);
  return { door: d.map(v => Math.min(.9, Math.max(.1, v + .5))), ring: [q[0] * win, q[1]] };
}
