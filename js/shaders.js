const base = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 uRes;
uniform float uT, uBeat;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; }
  return v;
}
const vec3 COLD = vec3(.66, .73, .78), ROSE = vec3(.80, .36, .47);
`;

// the city hangs from above and the water is under it, all out of focus
export const fondo = base + `
out vec4 o;
uniform vec2 uLean;
const float SEA = -.10;

vec3 city(vec2 p) {
  float d0 = p.y - SEA;
  vec3 c = vec3(.150, .158, .170) * (exp(-abs(d0) * 2.6) * 1.5 + .16) * (.55 + .9 * fbm(p * vec2(1.5, 2.6) + vec2(uT * .03, 0.)));
  for (int i = 0; i < 4; i++) {
    float f = float(i), near = f / 3., s = mix(9., 3.1, near), x = (p.x + uLean.x * (.02 + .05 * near)) * s + f * 17.3;
    float id = floor(x), h = hash(vec2(id, f)), w = fract(x);
    float tall = mix(.34, .13, near) + mix(.16, .34, near) * h * h + .05 * step(.8, h), edge = .56 - tall;
    // thinner towards the tip, theyre roofs
    float in_ = step(edge, p.y) * step(.06 + .16 * step(p.y, edge + .05), w) * step(w, .95 - .16 * step(p.y, edge + .05));
    in_ = max(in_, step(edge - .06 * hash(vec2(id, 9.)), p.y) * step(abs(w - .5), .02));
    vec3 wall = mix(vec3(.080, .086, .094), vec3(.010, .011, .013), near);
    vec2 g = vec2(w * mix(9., 15., near), p.y * mix(90., 52., near)), q = floor(g), k = abs(fract(g) - .5);
    float who = hash(q + id * 7.1 + f * 31.), on = step(.93 - .22 * smoothstep(.5, .8, noise(q * .22 + id * 3.)), who) * step(.05, hash(q + floor(uT * .7 + who * 9.)));
    vec3 lamp = mix(COLD, ROSE, step(.965, who) + step(.86, hash(vec2(id, f + 40.))) * .5) * on * step(k.x, .32) * step(k.y, .28);
    c = mix(c, wall + lamp * mix(.45, 1.5, near) * (.6 + .5 * uBeat), in_);
  }
  return c;
}

void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  p += uLean * vec2(.012, .008);
  vec3 c;
  if (p.y > SEA) c = city(p);
  else {
    float d = SEA - p.y, far = .06 / (d + .06);
    vec2 w = vec2(p.x / (d + .14), 1. / (d + .07));
    float a = noise(w * vec2(1.3, 2.4) + uT * .5) - .5, b = noise(w * vec2(3., 6.) - uT * .7) - .5;
    // hits wherever it wants, more with the bass
    for (int i = 0; i < 3; i++) {
      float f = float(i), age = fract(uT * .23 + f * .37), r = length(vec2((p.x - 1.4 * hash(vec2(f, floor(uT * .23 + f * .37))) + .7) * .30, d - .10 - .12 * f) * 5.);
      a += sin(r * 34. - age * 40.) * exp(-abs(r - age * 1.5) * 7.) * (1. - age) * (.5 + uBeat);
    }
    c = city(vec2(p.x + a * d * .3, SEA + d * 1.1 + a * .06)) * .35;
    // every lamp up there is a long shaky streak down here
    for (int i = 0; i < 3; i++) {
      float f = float(i), s = 9. + f * 6., x = p.x * s * (1. - d * .25) + f * 5.3 + (a * .9 + b * .7) * (.35 + d * 2.);
      float id = floor(x), h = hash(vec2(id, f + 60.)), top = hash(vec2(id, f + 80.)) * .22;
      float y = smoothstep(top, top + .03, d) * exp(-max(d - top, 0.) * (6. + 9. * hash(vec2(id, 3.))));
      float cut = smoothstep(.28, .62, noise(vec2(x * 1.3, d * (150. - d * 130.) - uT * 1.6)));
      c += mix(COLD, ROSE, step(.90, h)) * step(.52, h) * exp(-pow(abs(fract(x) - .5) * 4.6, 2.)) * y * cut * (.42 + .4 * uBeat);
    }
    c += vec3(.010, .011, .013) + COLD * .13 * exp(-d * 26.);
    c += COLD * .05 * smoothstep(.12, .45, a + b) * far * 3.;
  }
  o = vec4(c, 1.);
}`;

export const vert = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec2 aUV;
layout(location=3) in vec3 aMore;
uniform mat4 uSee, uM, uB1, uB2;
uniform vec4 uP;
uniform float uWhat;
out vec3 vPos, vNor, vRest;
out vec2 vUV;
out float vDark;
void main() {
  vec4 p = vec4(aPos, 1.);
  vec3 n = aNor;
  if (aMore.y + aMore.z > 0.) {
    vec4 a = mix(p, uB1 * p, aMore.y);
    p = mix(a, uB2 * p, aMore.z);
    n = mix(mix(n, mat3(uB1) * n, aMore.y), mat3(uB2) * n, aMore.z);
  }
  vec4 w = uM * p;
  vPos = w.xyz;
  vNor = mat3(uM) * n;
  vRest = aPos;
  vUV = aUV;
  vDark = aMore.x;
  gl_Position = uSee * w;
}`;

// what: 0 plastic 1 dark glass 2 lcd 3 rubber 4 chrome 5 skin 6 nail 7 pink metal 8 behind the doors 9 door
export const cosas = lines => base + `
in vec3 vPos, vNor, vRest;
in vec2 vUV;
in float vDark;
out vec4 o;
uniform sampler2D uBack, uLcd, uDigits, uLogo;
uniform mat4 uPhone;
uniform vec3 uEye;
uniform vec4 uP;
uniform float uWhat, uGlow, uKeys, uFlat;

// each scratch is its own line
float scratch(vec2 q) {
  float s = 0.;
  for (int i = 0; i < 3; i++) {
    float f = float(i), a = f * 1.1 + .5;
    vec2 p = mat2(cos(a), sin(a), -sin(a), cos(a)) * q * (3.2 + f), id = floor(p), e = fract(p) - .5;
    float h = hash(id + f * 13.), k = (h - .5) * 1.6;
    s += step(.60, h) * smoothstep(.022, .006, abs(e.x + e.y * k * .4 + k * .2)) * smoothstep(.5, .1, abs(e.y) / (.3 + .7 * hash(id + 5.)));
  }
  return s;
}

// rain on the plastic: stays, then runs. slope in xy, how much in z
vec3 wet(vec2 q) {
  vec2 g = q * 13., id = floor(g), e = fract(g) - .5 - (vec2(hash(id), hash(id + 7.)) - .5) * .6;
  float s = .10 + .22 * pow(hash(id + 3.), 3.), l = length(e) / s, there = step(.42, hash(id + 11.));
  vec3 d = vec3(e / s, smoothstep(1., .75, l)) * there;
  vec2 r = q * vec2(5., 1.1);
  float col = floor(r.x), h = hash(vec2(col, 2.));
  r.y += uT * (.05 + .10 * h) + h * 9.;
  float row = floor(r.y), k = hash(vec2(col, row)), y = fract(r.y);
  float x = fract(r.x) - .5 - (k - .5) * .5 - .05 * sin(r.y * 13.);
  vec2 b = vec2(x / .085, (y - .22) / .045);
  float in_ = smoothstep(1., .7, length(b)) * step(.62, k), trail = smoothstep(.055, .02, abs(x)) * smoothstep(.22, .30, y) * smoothstep(.85, .3, y) * step(.62, k) * .35;
  return in_ > d.z ? vec3(b, in_) : vec3(d.xy, max(d.z, trail));
}

vec3 room(vec3 r, float rough) {
  vec2 q = vec2(.5) + r.xy * vec2(.42, .46);
  vec3 c = textureLod(uBack, q, 2.5 + rough * 4.).rgb * 1.1;
  // what a chrome thing needs to look like chrome, soft boxes that arent there
  float a = atan(r.x, r.z);
  c += COLD * .95 * smoothstep(.30 + rough * .3, .0, abs(r.y - .62 - .10 * sin(a * 2.))) * smoothstep(-.7, .4, r.z);
  c += COLD * .55 * smoothstep(.16 + rough * .3, .0, abs(r.x + .72)) * smoothstep(-.8, .3, r.y);
  c += ROSE * .30 * smoothstep(.22 + rough * .3, .0, abs(r.x - .80)) * smoothstep(.7, -.4, r.y);
  c *= smoothstep(-.9, -.05, r.y) * .85 + .15;
  return c;
}

float star(vec2 p) {
  float a = atan(p.y, p.x), l = length(p);
  float four = .07 / (abs(cos(a) * sin(a)) + .085), thin = .032 / (abs(cos(a * 2.)) + .11);
  return smoothstep(.012, -.012, l - .21 * max(four, thin));
}

${lines}

void main() {
  vec3 v = normalize(uEye - vPos), n = normalize(vNor);
  int w = int(uWhat + .5);
  if (w != 8 && dot(n, v) < 0.) n = -n;
  mat3 ph = mat3(uPhone);
  vec3 c = vec3(.1), glow = vec3(0.);
  float shine = .1, tight = 20., metal = 0., rough = .5, dark = vDark;

  if (w == 0) {
    vec2 q = vRest.xy;
    float bevel = smoothstep(.98, .80, abs(normalize(vNor * ph).z)), dirt = fbm(q * 4.), fine = noise(q * 60.);
    c = mix(vec3(.46, .245, .300), vec3(.66, .42, .475), dirt * 1.1) * (.80 + .25 * fine);
    float chip = smoothstep(.66, .69, noise(q * 9. + 3.) * .50 + noise(q * 26.) * .28 + bevel * .24);
    chip = max(chip, smoothstep(.83, .845, noise(q * 15.) * .7 + noise(q * 41.) * .3 + bevel * .05));
    c = mix(c, vec3(.045, .038, .042) + .10 * step(.5, noise(q * 80.)), chip * .85);
    float s = min(scratch(q) + scratch(q * 2.3 + 5.) * .5, 1.);
    c = mix(c, vec3(.50, .42, .44), s * .38 * (1. - chip));
    shine = .55 - .3 * dirt;
    rough = .30 + .3 * dirt;
    tight = 38.;
    vec3 d = wet(q);
    if (abs(normalize(vNor * ph).z) > .4) {
      n = normalize(n + ph * vec3(d.xy, 0.) * d.z * .85);
      c *= 1. - .30 * d.z;
      shine = mix(shine, 1.5, d.z);
      rough *= 1. - d.z;
      tight = mix(tight, 90., d.z);
    }
    // dirt sits next to the glass and round the keys
    vec2 e = abs(q - vec2(0., .475)) - vec2(.46, .57);
    dark *= .55 + .45 * smoothstep(0., .07, length(max(e, 0.)));
  } else if (w == 1) {
    c = vec3(.012);
    shine = .9;
    rough = .10;
    tight = 90.;
    vec3 d = wet(vRest.xy * 1.1 + 4.);
    n = normalize(n + ph * vec3(d.xy, 0.) * d.z * .7);
    if (uP.x > .5) {
      shine = .25;
      rough = .5;
      n = normalize(vNor);
    }
  } else if (w == 2) {
    vec2 q = vUV, size = vec2(160., 194.);
    vec2 f = fract(q * size);
    vec3 pic = textureLod(uLcd, (floor(q * size * 2.) + .5) / size / 2., 0.).rgb;
    float grid = mix(1., (.72 + .28 * smoothstep(0., .2, f.x)) * (.72 + .28 * smoothstep(0., .2, f.y)), .65);
    vec2 e = abs(vUV - .5) * 2.;
    glow = pow(pic, vec3(1.25)) * grid * uGlow * (1.15 - .25 * dot(e, e)) + vec3(.028, .019, .024) * uGlow;
    vec3 d = wet(vRest.xy * 1.4 + 9.);
    n = normalize(n + ph * vec3(d.xy, 0.) * d.z * .5);
    c = vec3(.006);
    shine = .22 + .5 * d.z;
    rough = .15;
    tight = 90.;
    // drops are tiny lenses
    glow *= 1. + d.z * .5 * smoothstep(.2, 1., -d.y);
  } else if (w == 3) {
    float push = uP.y;
    c = mix(vec3(.34, .20, .235), vec3(.42, .27, .31), noise(vRest.xy * 30. + uP.x)) * .8;
    float edge = 1. - abs(normalize(vNor * ph).z);
    // light leaks out where the rubber ends
    glow = ROSE * uKeys * (.10 + .55 * pow(edge, 1.5) + .5 * push) * (.9 + .5 * uBeat);
    if (uP.x > .5) {
      vec2 q = clamp(vRest.xy / uP.zw * vec2(.5, -.5) + .5, 0., 1.);
      float id = uP.x - 1.;
      float ink = texture(uDigits, (vec2(mod(id, 4.), floor(id / 4.)) + q) / vec2(4., 3.)).a;
      glow += vec3(1., .80, .84) * ink * uKeys * (.75 + push);
      c *= 1. - ink * .3;
    }
    shine = .30;
    rough = .55;
    tight = 16.;
  } else if (w == 4 || w == 7 || w == 9) {
    float dirt = fbm(vRest.xy * 7. + uP.x * 5.);
    c = (w == 7 ? vec3(.56, .27, .35) : vec3(.62, .65, .68)) * mix(.12, 1., vDark);
    rough = .06 + .16 * dirt + uP.y;
    metal = 1.;
    shine = 1.1;
    tight = 60.;
    if (w == 7) n = normalize(n + (vec3(noise(vRest.xy * 6.), noise(vRest.yx * 6. + 4.), .5) - .5) * .25);
    if (w == 9) {
      // half of the logo on each door, cut into the metal
      vec2 q = vec2(uP.z + vRest.x * .5, .5 - vRest.y * .5 * .72), e = vec2(.004, 0.);
      vec2 at = vec2(.10, .16) + q * vec2(.80, .72);
      float h = texture(uLogo, at).a, line = smoothstep(.02, .0, abs(max(abs(vRest.x) * 2., abs(vRest.y)) - .90));
      vec2 g = vec2(texture(uLogo, at + e).a - h, h - texture(uLogo, at + e.yx).a);
      n = normalize(n - mat3(uPhone) * vec3(g, 0.) * 1.6);
      c = mix(c * .30, vec3(.80, .45, .54), max(h, line));
      rough = .25;
    }
  } else if (w == 5) {
    vec3 p = vRest;
    float pore = noise(p.xy * 70.) * .5 + noise(p.yz * 74.) * .5, blot = fbm(p.xy * 3.2 + p.z * 2.), crease = lines(p);
    c = mix(vec3(.44, .345, .325), vec3(.63, .515, .485), blot * .9) * (.88 + .22 * pore);
    // a bit redder where theres blood close to the skin
    c = mix(c, vec3(.60, .37, .355), .35 * smoothstep(.62, .95, vDark) * smoothstep(-.1, .5, p.z));
    c *= 1. - .30 * crease;
    n = normalize(n + (vec3(noise(p.xy * 46.), noise(p.yz * 46.), noise(p.zx * 46.)) - .5) * .20);
    // ink gets a bit green and never stays sharp
    vec2 t = mat2(.94, -.34, .34, .94) * (p.xy - vec2(-1.47, -1.02));
    float ink = star(t) * smoothstep(.0, .25, normalize(vNor).z);
    ink = max(ink, max(star((p.xy - vec2(-1.78, -1.16)) * 2.7), star((p.xy - vec2(-1.23, -1.30)) * 3.3)) * step(-.5, p.z));
    c = mix(c, vec3(.030, .036, .042), ink * (.80 + .12 * pore));
    vec2 q = p.xy * 11. + p.z * 5.;
    vec2 id = floor(q), e = fract(q) - .5;
    float drop = smoothstep(.16, .10, length(e - (hash(id) - .5) * .5)) * step(.70, hash(id + 4.));
    n = normalize(n + vec3(e, 0.) * drop * 2.);
    shine = .16 + .9 * drop;
    rough = .55 - .4 * drop;
    tight = mix(14., 70., drop);
  } else if (w == 6) {
    c = vec3(.030, .018, .024);
    shine = 1.;
    rough = .10;
    tight = 70.;
  } else {
    // whats behind the doors: a wet street with no end and all the light at the bottom of it
    vec3 d = normalize(transpose(ph) * -v);
    vec3 p = vec3(vUV * 2. - 1., 0.);
    float tx = (sign(d.x) * 1. - p.x) / (abs(d.x) < 1e-3 ? 1e-3 : d.x), ty = (sign(d.y) * 1. - p.y) / (abs(d.y) < 1e-3 ? 1e-3 : d.y), t = min(abs(tx), abs(ty));
    vec3 h = p + d * t;
    float deep = -h.z, side = step(abs(tx), abs(ty));
    vec2 q = side > .5 ? vec2(deep * 1.5 - uT * .8, h.y * 3.) : vec2(h.x * 3., deep * 1.5 - uT * .8);
    float row = smoothstep(.40, .48, abs(fract(q.x) - .5)) * side, wave = noise(q * vec2(1.6, 5.) + uT) * (1. - side);
    float fog = exp(-deep * .16), low = step(d.y, 0.) * (1. - side), end = length(d.xy / max(-d.z, .05) * vec2(1.5, .8));
    glow = (ROSE * .05 + COLD * .22 * row) * fog;
    // the light at the end and all of it again on the wet floor
    glow += vec3(1., .60, .69) * (.95 * exp(-end * end * 34.) + .20 * exp(-end * 3.));
    glow += vec3(1., .62, .71) * low * smoothstep(.35, .75, wave) * exp(-abs(h.x) * 3.2) * .55;
    glow *= uP.x;
    o = vec4(glow, 1.);
    return;
  }

  vec3 r = reflect(-v, n);
  float face = max(dot(n, v), 0.), fres = pow(1. - face, 4.);
  vec3 sky = COLD * (.10 + .20 * (n.y * .5 + .5));
  vec3 col = c * sky * dark;
  // [where, how strong, colour] from above, from the left, the town behind, the screen, the keys
  vec3 lcd = (uPhone * vec4(0., .45, .95, 1.)).xyz, keys = (uPhone * vec4(0., -.75, .55, 1.)).xyz;
  vec3 where_[5] = vec3[5](vec3(1.6, 3.6, 3.4), vec3(-3.8, 1.4, 1.6), vec3(1.4, .8, -3.6), lcd, keys);
  vec3 lamp[5] = vec3[5](COLD * 13., COLD * 5.5, COLD * 9. * (1. + uBeat), vec3(.80, .62, .68) * .28 * uGlow, ROSE * .16 * uKeys * (1. + uBeat));
  for (int i = 0; i < 5; i++) {
    if (uFlat > .5 && i > 2) break;
    if (i > 2 && w < 4) break;
    vec3 l = where_[i] - vPos;
    float d2 = dot(l, l);
    l *= inversesqrt(d2);
    float soft = w == 5 ? .22 : 0., k = max((dot(n, l) + soft) / (1. + soft), 0.);
    vec3 a = lamp[i] / (d2 + .12);
    col += c * a * k * mix(dark, 1., .25) * (1. - metal * .7);
    col += a * pow(max(dot(r, l), 0.), tight) * shine * dark * .5;
    // light goes a little way into a finger
    if (w == 5) col += vec3(.16, .035, .03) * a * smoothstep(.35, .0, abs(dot(n, l))) * .35 * dark;
  }
  vec3 seen = room(r, rough);
  col += metal > .5 ? seen * c * 1.35 * (.45 + .55 * dark) : seen * shine * (.10 + .9 * fres) * dark;
  // pink on a pink box, it needs a push
  if (uFlat > .5 && w == 7) col = mix(vec3(dot(col, vec3(.33))), col, .6) * 1.7 + vec3(.07, .04, .047) * vDark;
  o = vec4(col + glow, 1.);
}`;

export const lluvia = base + `
out vec4 o;
uniform sampler2D uBack;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes, p = (uv - .5) * vec2(uRes.x / uRes.y, 1.);
  // soft discs instead of a plain blur, thats what a lens does
  vec3 c = textureLod(uBack, uv, 1.).rgb * .4;
  float all = .4;
  for (int i = 0; i < 18; i++) {
    float a = float(i) * 2.4, r = sqrt(float(i) + .5) * .0017;
    vec3 s = textureLod(uBack, uv + vec2(cos(a) * uRes.y / uRes.x, sin(a)) * r, .8).rgb;
    float k = 1. + dot(s, vec3(2.));
    c += s * k;
    all += k;
  }
  c /= all;
  for (int i = 0; i < 4; i++) {
    float f = float(i), s = 26. - f * 5.;
    vec2 q = vec2(p.x * s + p.y * 1.3, p.y * (1.5 - f * .22) + uT * (2.6 + f * .8));
    float col = floor(q.x), h = hash(vec2(col, f));
    q.y += h * 17.;
    float on = step(.72, hash(vec2(col, floor(q.y) + f * 9.))), y = fract(q.y);
    c += COLD * on * smoothstep(.055 + .02 * f, .0, abs(fract(q.x) - .5)) * smoothstep(.0, .3, y) * smoothstep(.55, .3, y) * (.035 + .03 * f);
  }
  o = vec4(c, 1.);
}`;

export const tele = base + `
out vec4 o;
uniform sampler2D uPic;
uniform float uBlack, uRush;
vec3 pic(vec2 q) { return textureLod(uPic, q, 0.).rgb; }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes, c = uv - .5;
  float rr = dot(c, c);
  uv = .5 + c * (.968 + .10 * rr);
  vec2 frame = smoothstep(vec2(0.), vec2(.006), uv) * smoothstep(vec2(0.), vec2(.006), 1. - uv);
  vec2 f = c * (.0006 + .0065 * rr + .011 * uRush);
  vec3 col = vec3(pic(uv + f).r, pic(uv).g, pic(uv - f).b);
  vec3 halo = vec3(0.);
  for (int i = 2; i < 7; i++) {
    float l = float(i), e = exp2(l) * .5;
    vec2 s = e / uRes;
    halo += (textureLod(uPic, uv + s, l).rgb + textureLod(uPic, uv - s, l).rgb + textureLod(uPic, uv + s * vec2(1., -1.), l).rgb + textureLod(uPic, uv + s * vec2(-1., 1.), l).rgb) * .05;
  }
  col += max(halo - .06, 0.) * .60;
  col = col / (1. + max(max(col.r, col.g), col.b) * .30) * 1.16;
  col = mix(vec3(dot(col, vec3(.3, .5, .2))), col, .88);
  col *= 1. - .07 * (.5 + .5 * sin(gl_FragCoord.y * 6.2832 / max(3., floor(uRes.y / 300.))));
  col *= 1. - .03 * smoothstep(.12, 0., abs(fract(uv.y + uT * .06) - .5));
  float grain = hash(gl_FragCoord.xy + fract(uT * 7.13) * 511.) - .5;
  col += grain * (.026 + .055 * sqrt(max(col.g, 0.)));
  col *= smoothstep(.66, .14, rr) * .88 + .12;
  o = vec4(max(col, 0.) * frame.x * frame.y * (1. - uBlack), 1.);
}`;

// canvas pictures come upside down
export const copia = base + `
out vec4 o;
uniform sampler2D uPic;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  o = vec4(texture(uPic, vec2(uv.x, 1. - uv.y)).rgb, 1.);
}`;
