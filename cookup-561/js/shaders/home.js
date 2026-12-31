import common from './common.js';

export default common + `
uniform sampler2D uLogo;
uniform float uDive;

const float LOW = .822;   // where the longest drips end in the texture

float wide, tall, sea;

float sdLogo(vec2 q) {
  vec2 c = clamp(q, 0., 1.);
  vec2 s = texture(uLogo, c).rg;
  float d = s.r > .03 ? (s.r - .5) * 48. : (s.g - 1.) * 220.;
  return d - length(q - c) * 900.;
}

vec2 toLogo(vec2 p) {
  return vec2(p.x / wide + .5, LOW - (p.y - sea - .022) / tall);
}

float smoke(vec2 p) {
  p.y -= uT * .035;
  vec2 w = vec2(fbm(p * 1.5 + uT * .03), fbm(p * 1.5 + 9.2 - uT * .025));
  float v = fbm(p * vec2(2.1, 1.7) + w * 2.3);
  return smoothstep(.36, .82, v);
}

// logo as light thrown on smoke, the edge goes soft where the smoke is thin
vec3 beam(vec2 p, float blur) {
  vec2 q = toLogo(p);
  float thick = smoke(p * 1.3 + 3.);
  float patchy = fbm(p * 3.2 + vec2(uT * .04, -uT * .05));
  q += (vec2(noise(p * 9. + uT * .3), noise(p * 9. + 40. - uT * .3)) - .5) * .0035;
  float d = sdLogo(q);
  float soft = 1.6 + 9. * smoothstep(.5, .78, patchy) + blur;
  float ink = smoothstep(-soft, soft, d);
  float lit = mix(1.12, .5, smoothstep(.45, .75, patchy)) * (.93 + .07 * sin(uT * .7));
  float near = exp(min(d, 0.) / 13.), far = exp(min(d, 0.) / 75.);
  vec3 c = vec3(.83, .86, .83) * ink * lit;
  c += vec3(.36, .42, .45) * near * .16 * (1. - ink);
  c += vec3(.30, .37, .41) * far * thick * .55 * (1. - ink * .8);
  return c;
}

float dripX(int i) { return i == 0 ? .3465 : i == 1 ? .4245 : i == 2 ? .578 : .6955; }

void main() {
  float asp = uRes.x / uRes.y;
  vec2 p = (gl_FragCoord.xy / uRes - .5) * vec2(asp, 1.);
  float phone = smoothstep(1.3, .7, asp);
  wide = min(mix(.9, 1.16, phone) * asp, 1.75);
  tall = wide / 1.6445;
  sea = mix(-.285, -.09, phone);

  float fall = uDive * uDive;
  p = (p - vec2(0., sea)) * mix(1., .35, fall) + vec2(0., sea);
  p.y -= fall * .75;

  float deep = sea - p.y;
  vec2 bend = vec2(0.);
  float shine = 0., drops = 0.;

  for (int i = 0; i < 4; i++) {
    float fi = float(i), every = 3.7 + fi * 1.13;
    float age = fract(uT / every + fi * .37) * every;
    float x = (dripX(i) - .5) * wide;
    float hang = i == 1 ? .035 * tall : 0.;
    // hangs, stretches, lets go
    float y = sea + .024 + hang - min(age * .006, .006) - 1.1 * pow(max(age - .9, 0.), 2.);
    vec2 dq = (p - vec2(x, y)) * vec2(1., .62);
    if (deep < 0.) drops += smoothstep(.0052, .0025, length(dq));

    float since = age - .9 - sqrt((.024 + hang) / 1.1);
    if (since < 0.) since += every;
    vec2 rq = vec2(p.x - x, (p.y - sea + .016) * 6.);
    float r = length(rq), front = since * .085;
    float env = exp(-since * .75) * smoothstep(front + .02, front - .01, r) * exp(-max(front - r, 0.) * 14.);
    float wave = sin((r - front) * 190.) * env;
    bend += rq / (r + .01) * wave * .012;
    shine += max(wave, 0.) * smoothstep(.0, .012, deep);
  }

  vec3 col;
  if (deep < 0.) {
    col = beam(p, 0.);
    float front = smoke(p * 1.7 + vec2(uT * .05, 5.));
    float around = exp(min(sdLogo(toLogo(p)), 0.) / 95.);
    col *= 1. - front * .55;
    col += vec3(.17, .21, .24) * smoke(p) * (.16 + 1.25 * around);
    col += vec3(.20, .24, .26) * front * around * .6;
    col += vec3(.6, .64, .62) * min(drops, 1.);
  } else {
    float far = 1. / (deep + .045);
    vec2 wq = vec2(p.x * (2. + far * .32), far * 3.2);
    float slow = noise(wq * vec2(1.5, 1.) + vec2(uT * .12, uT * .55));
    float fast = noise(wq * vec2(4., 3.1) + vec2(-uT * .25, uT * 1.1));
    float chop = (slow - .5) * 1.4 + (fast - .5) * .7;
    float amp = .010 + deep * .20;
    vec2 m = vec2(p.x + chop * amp * (1. + uBass), sea + deep * 1.12 + (slow - .5) * amp * 1.3) + bend;
    float strips = smoothstep(.26, .52, noise(vec2(p.x * 5. + slow * 2., far * 7. + uT * .7)) + .22 - deep * .35);
    col = beam(m, 3. + deep * 26.) * strips * .62 * exp(-deep * 1.3);
    col += vec3(.05, .063, .07) * smoke(m) * .9;
    col += vec3(.10, .12, .13) * pow(max(chop, 0.), 2.) * exp(-deep * 7.) * .7;
    col += vec3(.52, .58, .6) * shine * .75;
  }
  col += vec3(.12, .15, .165) * exp(-abs(deep) * 26.) * fbm(vec2(p.x * 3. + uT * .06, uT * .08)) * .5;

  float under = smoothstep(.3, .95, deep) * smoothstep(.25, .7, uDive);
  float bub = 0.;
  for (int i = 0; i < 3; i++) {
    vec2 b = p * (9. + float(i) * 7.) + vec2(float(i) * 3., -uT * 5. + uDive * 9.);
    vec2 id = floor(b);
    float r = .05 + .2 * hash(id + 5.);
    float d = length(fract(b) - .5);
    bub += step(.78, hash(id)) * smoothstep(r, r - .05, d) * smoothstep(r - .14, r, d);
  }
  col = mix(col, vec3(.012, .016, .02) + bub * vec3(.35, .4, .42), under);
  o = vec4(col, 1.);
}
`;
