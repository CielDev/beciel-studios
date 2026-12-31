export const head = `
vec3 bolsoBump(vec3 n, float h) {
  vec3 dx = dFdx(vPos), dy = dFdy(vPos), a = cross(dy, n), b = cross(n, dx);
  float det = dot(dx, a);
  vec3 g = abs(det) * n - sign(det) * (dFdx(h) * a + dFdy(h) * b);
  return dot(g, g) > 1e-24 ? normalize(g) : n;
}
`;

export const mats = `
  if (m == 50 || m == 51) {
    float near = smoothstep(7., 2., length(uEye - vPos));
    // the pattern keeps going where the flap folds over the top
    vec2 q = m == 50 && abs(vOwnN.x) > .75 ? vOwn.zy : vec2(vOwn.x, vOwn.y + (vOwn.z < .12 ? max(0., vOwn.z + .10) : 0.));
    vec2 g = vec2(q.x / .165 + q.y / .19, q.x / .165 - q.y / .19), f = abs(fract(g + .5) - .5);
    float quilt = pow(abs(sin(g.x * 3.1416) * sin(g.y * 3.1416)), .5), seam = 0., in_ = 1.;
    if (m == 51) {
      vec2 w = vec2(abs(vOwn.x) - .429 + vOwn.y * .13, -.01 - vOwn.y);
      float e = vOwn.z > .13 ? .1 : .10 - length(max(w, 0.));
      in_ = smoothstep(.042, .062, e);
      seam = smoothstep(.005, .002, abs(e - .032)) * step(.35, fract((w.x > w.y ? vOwn.y : vOwn.x) * 46.));
    }
    float thread = smoothstep(.035, .015, min(f.x, f.y)) * step(.4, fract((f.x < f.y ? g.y : g.x) * 7.)) * in_;
    float grain = noise(q * 210.) * near;
    n = bolsoBump(n, (quilt * .034 * in_ + grain * .0016) * vSize.x);
    r = reflect(-v, n);
    c = mix(vec3(.030, .032, .036), vec3(.135, .083, .096), vMore.y) * (.75 + .35 * dirt) * mix(1., .30 + .85 * smoothstep(0., .5, quilt), in_);
    c += mix(vec3(.10), PINK * .4, vMore.y) * (thread * .6 + seam) * near;
    shine = (.62 - .2 * dirt) * (.85 + .6 * (grain - .5 * near)) * mix(.8, .3 + .7 * quilt, in_);
    tight = 11.;
  } else if (m == 52) {
    n = bolsoBump(n, noise(vOwn.xy * 190. + vOwn.z * 90.) * .0012 * vSize.x);
    r = reflect(-v, n);
    c = mix(vec3(.026, .028, .031), PINK * .32, vMore.y);
    shine = .75;
    tight = 16.;
  } else if (m == 53) {
    metal = 1.;
    c = vec3(.08);
    shine = 1.25 - .5 * dirt;
    tight = 34.;
  } else if (m == 54) {
    float fold = noise(vec2(vOwn.x * 26. + sin(vOwn.y * 9.), vOwn.y * 3.));
    n = bolsoBump(n, fold * .012 * vSize.x);
    r = reflect(-v, n);
    c = PINK * (.05 + .17 * fold);
    shine = .5;
    tight = 9.;
  }
`;
export const see = ``;
