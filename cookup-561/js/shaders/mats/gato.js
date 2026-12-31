export const head = `
// what the cat has round it: a big soft light, a couple of strips and a lot of dark
vec3 gatoRoom(vec3 d) {
  float a = sin(uT * .8) * .22;
  d.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * d.xz;
  float v = .050 + .17 * smoothstep(-.5, 1., d.y);
  vec3 f = normalize(vec3(.20, .46, -.86)), s = normalize(cross(vec3(0., 1., 0.), f)), u = cross(f, s);
  float k = dot(d, f);
  vec2 q = vec2(dot(d, s), dot(d, u)) / max(k, .05);
  float soft = length(max(abs(q) - vec2(.10, .06), 0.));
  v += step(.05, k) * (1.7 * smoothstep(.20, .0, soft) + .75 * exp(-soft * 3.4));
  v += .85 * smoothstep(.13, .05, abs(d.x + .74)) * smoothstep(-.35, .1, d.y) * smoothstep(.85, .5, d.y) * step(d.z, .55);
  v += 1.15 * smoothstep(.80, .93, d.x) * smoothstep(-.5, .0, d.y);
  // light from behind only catches the edges
  v += 1.1 * smoothstep(.15, .9, d.z) * (.35 + .65 * smoothstep(.35, .65, noise(d.xy * 4. + 3.)));
  // the plastic all round, shining in bits
  v += .65 * smoothstep(.09, .0, abs(noise(d.xy * 3.1 + d.z * 1.7 + 5.) - .5)) * smoothstep(.25, -.5, d.y);
  v += .40 * smoothstep(-.45, -.85, d.y);
  return mix(vec3(.86, .72, .765), vec3(.93, .93, .95), smoothstep(.3, 1.3, v)) * v * 1.12;
}

float gatoCut(vec2 q, float a, float many, float id) {
  q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
  q.y += .05 * sin(q.x * 2.3 + id * 4.);
  float row = floor(q.y * many), h = hash(vec2(row, id)), y = fract(q.y * many) - .2 - .6 * h;
  float wide = fwidth(q.y * many) * .9 + .02;
  float on = smoothstep(.62, .80, noise(vec2(q.x * (1.2 + 2. * h) + h * 60., row * 3.7 + id))) * step(.45, h);
  return on * smoothstep(wide, 0., abs(y)) * min(1., .22 / wide);
}
`;

export const mats = `
if (m == 70 || m == 72) {
  vec2 q = vOwn.xy + vOwn.z * .35;
  float cut = gatoCut(q, .5, 17., 1. + vMore.z) + .8 * gatoCut(q, -.9, 13., 5.) + .7 * gatoCut(q, 1.9, 21., 9.);
  float old = fbm(vOwn.xy * 3.2 + vOwn.z * 2.), shut = vUV.x, mouth = 0.;
  vec3 b = n + (noise(vOwn.xy * 5. + vOwn.z * 5.) - .5) * vec3(.04, .03, 0.) + (fbm(vOwn.xy * 38.) - .5) * .022;
  if (m == 70 && vUV.y < .5 && vOwn.z < -.62 && vOwn.y < -.70) {
    float x = abs(vOwn.x), line = -.835 + .10 * smoothstep(.0, .30, x) - .02 * cos(x * 26.) * exp(-x * 9.), d = abs(vOwn.y - line);
    mouth = max(smoothstep(.013, .004, d) * smoothstep(.27, .20, x), smoothstep(.010, .003, x) * step(line, vOwn.y));
    b.y += .5 * smoothstep(.03, .0, d) * sign(vOwn.y - line) * smoothstep(.27, .20, x);
  }
  n = normalize(b);
  r = reflect(-v, n);
  face = max(dot(n, v), 0.);
  glow = gatoRoom(r) * (.60 + .40 * pow(1. - face, 3.)) * mix(.72, 1.05, smoothstep(.3, .7, old)) * shut;
  // scratches only show where theres light to catch
  glow += (gatoRoom(normalize(r + vec3(.22, .25, -.1))) * .24 + .012) * cut * shut * (m == 72 ? .3 : 1.);
  glow *= 1. - .92 * mouth;
  c = vec3(.012, .011, .012) * shut;
  shine = .20 * shut;
  tight = 46.;
} else if (m == 71) {
  vec2 q = vUV;
  // you look into the glass, so the inside slides behind the front
  vec2 w = q + vec2(dot(v, normalize(vec3(1., .4, 0.))), v.y) * vec2(-.16, -.30);
  float dome = (1. - q.y * q.y) * (1. - q.x * q.x), deep = 1. - smoothstep(.0, 1.05, length(w * vec2(.86, .80)));
  float hair = fbm(vec2(atan(w.y * .5, w.x + .1) * 3.2 + noise(w * 3.) * 2., length(w) * 2.6)), cloud = fbm(w * vec2(2.6, 1.6) + 4. + uT * .05);
  vec2 h = (w - vec2(.05, -.38)) * vec2(1.5, 2.1);
  vec3 a = mix(vec3(.16, .064, .018), vec3(.66, .39, .17), smoothstep(.22, .95, deep * .75 + cloud * .45));
  a = mix(a, vec3(1.15, .92, .56), exp(-dot(h, h)) * (.75 + .75 * hair)) * (.70 + .50 * hair);
  glow = a * (.50 + .80 * vMore.x) * (.30 + .70 * smoothstep(.0, .35, dome));
  glow += gatoRoom(r) * vec3(1., .92, .82) * (.10 + .55 * pow(1. - face, 3.));
  glow += vec3(1., .93, .82) * .9 * smoothstep(.10, .02, length((q - vec2(.10, .52)) * vec2(.55, .7)));
  c = vec3(.03, .015, .005);
  shine = .5;
  tight = 120.;
}
`;

export const see = `
if (m == 73) {
  float side = min(min(vUV.x, vUV.y), 1. - vUV.x - vUV.y);
  vec2 q = vOwn.xy;
  vec3 b = normalize(n + (vec3(noise(q * 9. + vMore.z * 9.), noise(q * 9. + 31.), .5) - .5) * .34 + (vec3(noise(q.yx * vec2(5., 22.)), noise(q * vec2(5., 20.) + 3.), .5) - .5) * .26);
  vec3 rr = reflect(-v, b);
  float lit = .16 * dot(gatoRoom(rr), vec3(.33));
  for (int i = 0; i < 4; i++) {
    vec3 l = uLamps[i].xyz - vPos;
    lit += pow(max(dot(rr, normalize(l)), 0.), 15.) * 1.5 * uLamps[i].w / (.35 + dot(l, l));
  }
  // some bits shine from one side only, thats what makes it look folded
  float id = hash(vOwnN.xy * 91. + vMore.z), from = id < .33 ? vUV.x : id < .66 ? vUV.y : 1. - vUV.x - vUV.y;
  float on = smoothstep(.62, .80, hash(vOwnN.yx * 57. + vMore.z)), slide = .5 + .5 * sin(uT * 1.1 + id * 40.);
  from += .10 * (noise(q * 9.) - .5);
  float glare = on * pow(max(1. - from, 0.), mix(6., 2.6, slide)) * (.25 + 1.3 * noise(mat2(.8, .6, -.6, .8) * q * vec2(3., 19.) + id * 9.)) * (.45 + .55 * slide + .35 * uKick);
  glare *= .35 + .65 * smoothstep(.30, .6, noise(q * 2.6 + vMore.z * 9.));
  // shines or doesnt, plastic has no middle
  lit = lit * .25 + 1.3 * smoothstep(.35, 1.25, lit * (.2 + 1.5 * noise(q * vec2(5., 17.)))) * smoothstep(.0, .22, side + .22 * noise(q * 14.) - .05);
  // some folds are sharp and some you dont even see
  float fold = smoothstep(fwidth(side) * 1.6 + .004, 0., side) * smoothstep(.45, .75, noise(q * 3.3 + vMore.z * 20.));
  float w = .40 + .60 * pow(max(.5 - .5 * q.y, 0.), .62), rim = max(smoothstep(.980, .992, abs(q.x) / w), smoothstep(-.986, -.994, q.y - q.x * .05));
  float a = lit * .6 + glare * .95 + fold * (.10 + .9 * smoothstep(.02, .5, lit)) + rim * (.03 + .55 * smoothstep(.4, .8, noise(q * 7.)));
  // the front one stays off the face
  if (vMore.y > .5) a *= .15 + .85 * smoothstep(.42, .80, length((q - vec2(.02, -.28)) * vec2(1.15, 1.)));
  a *= vMore.x;
  o = vec4(vec3(.93, .90, .92) * min(a, 1.5) + .006, clamp(a * .55 + .035, 0., .85));
  return;
}
if (m == 74) {
  float d = length(vOwn.xy), a = smoothstep(1., .82, d) * (.55 + .45 * smoothstep(.55, .95, d)) * vMore.x;
  a *= .8 + .2 * sin(uT * 2. + vMore.z * 5.);
  o = vec4(vec3(.62, .60, .57) * a, a * .25);
  return;
}
`;
