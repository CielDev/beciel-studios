import { shapes, ELLA, AMIGA } from './mesh.js';
import { place, mul } from './stage.js';
import { billete } from './billete.js';

// the two of them. loose pieces hanging from each other, no bones
export const cast = {};

// every triangle in 16, with the normals of the neighbours mixed in and pushed out so it goes round
function smooth({ v, i }) {
  const key = k => v.slice(k * 9, k * 9 + 3).map(q => Math.round(q * 2e3)).join(), sum = {}, out = { v: [], i: [], uv: true };
  for (const k of i) {
    const s = sum[key(k)] = sum[key(k)] || [0, 0, 0];
    for (let q = 0; q < 3; q++) s[q] += v[k * 9 + 3 + q];
  }
  const unit = n => {
    const l = Math.hypot(...n) || 1;
    return n.map(q => q / l);
  };
  for (let k = 0; k < i.length; k += 3) {
    const tri = [0, 1, 2].map(q => ({ p: v.slice(i[k + q] * 9, i[k + q] * 9 + 3), n: unit(sum[key(i[k + q])]) })), N = 4, base = out.v.length / 9, at = [];
    for (let a = 0; a <= N; a++) for (let b = 0; b <= N - a; b++) {
      const w = [1 - (a + b) / N, a / N, b / N], blend = what => [0, 1, 2].map(q => w[0] * tri[0][what][q] + w[1] * tri[1][what][q] + w[2] * tri[2][what][q]), p = blend('p');
      const round = [0, 0, 0];
      tri.forEach(({ p: c, n }, j) => {
        const d = (p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1] + (p[2] - c[2]) * n[2];
        for (let q = 0; q < 3; q++) round[q] += w[j] * (p[q] - d * n[q]);
      });
      at[a * 9 + b] = out.v.length / 9 - base;
      out.v.push(...p.map((q, j) => q * .35 + round[j] * .65), ...unit(blend('n')), ELLA, 0, 0);
    }
    for (let a = 0; a < N; a++) for (let b = 0; b < N - a; b++) {
      out.i.push(base + at[a * 9 + b], base + at[a * 9 + 9 + b], base + at[a * 9 + b + 1]);
      if (b < N - a - 1) out.i.push(base + at[a * 9 + 9 + b], base + at[a * 9 + 10 + b], base + at[a * 9 + b + 1]);
    }
  }
  return out;
}

async function bring(who, mat, file = who) {
  const res = await fetch(`img/ellas/${file}.glb`);
  if (!res.ok) throw new Error(who + ' ' + res.status);
  const buf = await res.arrayBuffer(), long = new DataView(buf).getUint32(12, true);
  const j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, long))), data = 28 + long;
  const nums = k => {
    const a = j.accessors[k], v = j.bufferViews[a.bufferView];
    return new Float32Array(buf.slice(data + (v.byteOffset || 0) + (a.byteOffset || 0)), 0, a.count * (a.type === 'VEC2' ? 2 : 3));
  };
  for (const n of j.nodes) {
    const { POSITION, NORMAL, TEXCOORD_0 } = j.meshes[n.mesh].primitives[0].attributes;
    const pos = nums(POSITION), nor = nums(NORMAL), uv = nums(TEXCOORD_0), v = [], i = [];
    for (let k = 0; k * 3 < pos.length; k++) {
      // x goes the other way in here, the stars were on the wrong leg
      v.push(-pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2], -nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2], mat, uv[k * 2], uv[k * 2 + 1]);
      i.push(k);
    }
    shapes[who + '.' + n.name] = { v, i, uv: true };
    if (who === 'ella') shapes['liquid.' + n.name] = smooth({ v, i });
  }
  const pic = j.bufferViews[j.images[0].bufferView];
  const img = await createImageBitmap(new Blob([new Uint8Array(buf, data + (pic.byteOffset || 0), pic.byteLength)], { type: j.images[0].mimeType }));
  cast[who] = { nodes: j.nodes, root: j.scenes[0].nodes[0], img };
}

// signs, letters and drawings, all on one sheet
async function draws() {
  const res = await fetch('img/dibujos.png');
  if (!res.ok) throw new Error('dibujos ' + res.status);
  cast.dibujos = { img: await createImageBitmap(await res.blob()) };
  cast.billete = { img: await billete() };
}

export const arrive = () => Promise.all([bring('ella', ELLA), bring('amiga', AMIGA), bring('grande', ELLA, 'ella-grande'), draws()]);

// pose: angles per piece. only: which pieces, all if its missing. melt, chrome and dark go to the shader
export function person(p, who, at, pose = {}, { melt = 0, chrome = 0, dark = 1, only } = {}) {
  const c = cast[who];
  if (!c) return;
  const hang = (k, from) => {
    const n = c.nodes[k], [x, y, z] = n.translation || [0, 0, 0];
    const m = mul(from, place(-x, y, z, ...(pose[n.name] || [])));
    if (!only || only.includes(n.name)) p.add((chrome ? 'liquid' : who) + '.' + n.name, m, melt, chrome, k * .1, dark * (who === 'ella' && !chrome && n.name.includes('arm') ? 1.6 : 1));
    (n.children || []).forEach(q => hang(q, m));
  };
  hang(c.root, at);
}

const { sin, max } = Math;

// breathing, the head on the beat and the earrings late behind it
export function alive(t, kick, seed = 0, more = {}) {
  const nod = kick * .10 + sin(t * 1.3 + seed) * .04, swing = sin(t * 5 + seed) * (.12 + kick * .5);
  const base = {
    body: [sin(t * .9 + seed) * .02, sin(t * .6 + seed) * .06, sin(t * .7 + seed) * .03],
    head: [nod, sin(t * .5 + seed * 2) * .10, sin(t * .8 + seed) * .06],
    earring_l: [swing * .6, 0, swing], earring_r: [swing * .5, 0, swing * .8],
    arm_l: [.05, 0, -.10], arm_r: [.05, 0, .10],
    forearm_l: [.25, 0, 0], forearm_r: [.25, 0, 0],
    hair: [0, 0, sin(t * 2 + seed) * .012 + max(0, kick - .6) * .03],
  };
  for (const k in more) base[k] = (base[k] || [0, 0, 0]).map((v, i) => v + more[k][i]);
  return base;
}
