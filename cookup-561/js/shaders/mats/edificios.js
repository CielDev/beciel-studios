export const head = `
vec3 ediBump(vec3 n, float h) {
  vec3 dx = dFdx(vPos), dy = dFdy(vPos), a = cross(dy, n), b = cross(n, dx);
  float det = dot(dx, a);
  vec3 g = abs(det) * n - sign(det) * (dFdx(h) * a + dFdy(h) * b);
  return dot(g, g) > 1e-24 ? normalize(g) : n;
}

// main colour, the panels on top and the sole. four kinds and the pink ones
void ediTint(out vec3 a, out vec3 b, out vec3 s) {
  float k = floor(fract(vMore.z * 7.3) * 4.);
  a = k < 1. ? vec3(.20, .207, .208) : k < 2. ? vec3(.045, .049, .054) : k < 3. ? vec3(.225, .232, .232) : vec3(.095, .10, .107);
  b = k < 1. ? vec3(.040, .044, .050) : k < 2. ? vec3(.24, .25, .26) : k < 3. ? vec3(.12, .125, .13) : vec3(.23, .237, .238);
  s = k == 1. ? vec3(.15, .156, .157) : vec3(.235, .242, .24);
  if (vMore.y > .5) b = vec3(.165, .100, .118);
}
`;

export const mats = `
  if (m == 55 || m == 58) {
    vec3 a, b, s;
    ediTint(a, b, s);
    float x = vOwn.x, y = vOwn.y, near = smoothstep(6., 1.5, length(uEye - vPos));
    if (m == 58 && x < .27) {
      float knit = sin(y * 420.) * sin(vOwn.z * 420.) * near;
      c = mix(a, b, step(.5, fract(vMore.z * 3.))) * (.55 + .12 * knit) * smoothstep(.26, .50, y + max(0., x) * .8);
      shine = .05;
    } else {
      // panels sewn on top: toe, eyelets, heel and a crack on the side
      float toe = y - .185 - .20 * smoothstep(.28, .50, x) + .02 * sin(x * 22.), eyes = min(y + x * .75 - .42, min(x + .12, .30 - x));
      float back = -x - .27 + .10 * sin(y * 9.), crack = min(.020 - abs(y - .235 - (.20 - x * .3) * abs(fract(x * 8.) - .5) + x * .16) * .7, min(x + .25, .16 - x) * .5);
      float on = max(max(-toe * step(y, .36), eyes), max(back, crack));
      float edge = smoothstep(.005, .0, abs(on)), stitch = smoothstep(.004, .001, abs(on - .011)) * step(.4, fract((x + y) * 48.));
      float top = smoothstep(.0, .005, on);
      vec2 g = fract(vec2(x, abs(vOwn.z) > .09 ? y : vOwn.z) * 46.) - .5;
      float holes = smoothstep(.30, .20, length(g)) * step(.16, x) * (1. - top) * near;
      n = ediBump(n, (top * .008 - edge * .004 - holes * .003 + noise(vec2(x, y) * 160.) * .0008 * near) * vSize.x);
      r = reflect(-v, n);
      c = mix(a, b, top) * (.72 + .4 * dirt) * (1. - .65 * edge) * (1. - .7 * holes) + stitch * near * .10;
      // walked through the flood in them
      c *= .55 + .45 * smoothstep(.13, .24, y + .05 * dirt);
      shine = mix(.28, .55, top) * (.7 + .5 * dirt);
      tight = 14.;
    }
  } else if (m == 56) {
    vec3 a, b, s;
    ediTint(a, b, s);
    float x = vOwn.x, y = vOwn.y - .07 * pow(max(0., (x - .2) / .34), 1.7) * .8, near = smoothstep(7., 2., length(uEye - vPos));
    vec2 q = abs(vec2(x + .27, y - .075)) - vec2(.155, .034) + .024;
    float win = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .024, side = step(.4, abs(vOwnN.z));
    float line = smoothstep(.006, .002, abs(y - .118)) + smoothstep(.5, .9, sin(y * 190.)) * step(-.06, x) * step(y, .10) * .6 * near;
    n = ediBump(n, -line * .006 * vSize.x);
    c = s * (.66 + .5 * dirt) * (1. - .6 * line * side);
    shine = .22;
    if (side > .5) {
      c = mix(c, b * .8, smoothstep(.014, .010, win));
      if (win < 0.) {
        // little pillars of air
        float col = abs(fract((x + .27) * 13. + .5) - .5) * 2., tube_ = sqrt(max(0., 1. - col * col * 1.7));
        n = normalize(n + vec3((fract((x + .27) * 13. + .5) - .5) * .9, 0., 0.));
        c = vec3(.02);
        glow = mix(vec3(.30, .35, .37), vec3(.42, .25, .30), max(vMore.y, step(.75, fract(vMore.z * 5.)))) * tube_ * (.26 + .40 * uKick) + .05 * step(-.006, win);
        shine = 1.1;
        tight = 40.;
      }
      r = reflect(-v, n);
    }
  } else if (m == 57) {
    vec3 a, b, s;
    ediTint(a, b, s);
    c = mix(vec3(.040, .043, .047), s * .5, step(.5, fract(vMore.z * 11.))) * (.6 + .6 * dirt);
    c *= 1. - .3 * step(.7, fract(vOwn.y * 24.)) * step(.5, abs(vOwnN.z));
    shine = .30;
  } else if (m == 59) {
    c = (fract(vMore.z * 7.3) < .5 ? vec3(.27, .278, .275) : vec3(.20, .207, .21)) * (.75 + .35 * dirt);
    shine = .06;
  }
  if (m > 54 && m < 60) {
    // one hanging next to a lamp went all white and the one after it was black
    float hot = 0.;
    for (int i = 0; i < 4; i++) hot += uLamps[i].w / (.35 + dot(uLamps[i].xyz - vPos, uLamps[i].xyz - vPos));
    c *= 3.6 / (1. + 1.1 * hot);
    shine *= 1.8 / (1. + .5 * hot);
    glow += c * COLD * .30 * face + COLD * pow(1. - face, 3.) * .16;
  }
`;
export const see = ``;

