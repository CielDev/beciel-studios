import common from './common.js';
import * as cositas from './mats/cositas.js';
import * as coche from './mats/coche.js';
import * as barcelona from './mats/barcelona.js';
import * as reloj from './mats/reloj.js';
import * as bolsos from './mats/bolsos.js';
import * as edificios from './mats/edificios.js';
import * as teclado from './mats/teclado.js';
import * as gigante from './mats/gigante.js';
import * as gato from './mats/gato.js';
import * as armario from './mats/armario.js';

// the shoes are made of the same leather as the bags
const zapas = { head: bolsos.head + edificios.head, mats: bolsos.mats + edificios.mats, see: bolsos.see + edificios.see };

// one program for each, all of them in one took 15 seconds to compile
export const sets = [cositas, coche, barcelona, reloj, bolsos, zapas, teclado, gigante, gato, armario];

export const vert = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in float aMat;
layout(location=3) in vec4 aX;
layout(location=4) in vec4 aY;
layout(location=5) in vec4 aZ;
layout(location=6) in vec4 aMore;
layout(location=7) in vec2 aUV;
layout(location=8) in vec3 aBone;
uniform vec4 uBones[33];
uniform mat4 uSee;
uniform float uSkin, uT, uBass, uKick;
out vec3 vPos, vNor, vOwn, vOwnN;
flat out float vMat;
flat out vec4 vMore;
out vec2 vUV;
flat out vec3 vSize;

void main() {
  vec4 p = vec4(aPos, 1.);
  vec3 nor = aNor;
  if (aBone.z > .5) {
    int a = int(aBone.x + .5) * 3, b = int(aBone.y + .5) * 3;
    float w = aBone.z - 1.;
    vec4 x = mix(uBones[a], uBones[b], w), y = mix(uBones[a + 1], uBones[b + 1], w), z = mix(uBones[a + 2], uBones[b + 2], w);
    p.xyz = vec3(dot(x, p), dot(y, p), dot(z, p));
    nor = normalize(vec3(dot(x.xyz, nor), dot(y.xyz, nor), dot(z.xyz, nor)));
  }
  int m = int(aMat + .5);
  vSize = vec3(length(vec3(aX.x, aY.x, aZ.x)), length(vec3(aX.y, aY.y, aZ.y)), length(vec3(aX.z, aY.z, aZ.z)));
  if (m == 21 || (m > 9 && m < 12 && aMore.y > .5)) {
    // liquid metal, never still
    float k = m == 21 ? 1. : 6., a = (m == 21 ? .075 : .0022) * (1. + uBass + 1.5 * uKick);
    vec3 q = p.xyz * k * vec3(3.1, 2.3, 2.7) + vec3(uT * .9, uT * 1.7, -uT * 1.1) + aMore.z * 20.;
    float w = (sin(q.x + sin(q.y)) + sin(q.y + q.z) * .7) * a;
    p.xyz += m == 21 ? nor * w : vec3(w, sin(q.y * 1.3) * a, sin(q.z + q.x) * a);
    nor = normalize(nor + vec3(cos(q.x + sin(q.y)), cos(q.y + q.z), cos(q.z + q.x)) * (m == 21 ? .22 : .10));
  }
  if (m == 19) {
    // the bed is a puddle when it rings
    float r = length(p.xz);
    p.y += sin(r * 26. - uT * 13.) * .034 * exp(-r * 1.6) * (.35 + aMore.x) + sin(p.x * 7. + sin(p.z * 5.)) * .018 + sin(p.z * 11. + p.x * 4.) * .011;
  }
  vPos = vec3(dot(aX, p), dot(aY, p), dot(aZ, p));
  if (uSkin > .5) {
    float r = length(aPos.xz);
    vPos.y += (sin(r * 11. - uT * 5.) * .020 + sin(aPos.x * 6. + uT * 3.) * .014 + sin(aPos.z * 7. - uT * 2.3) * .014) * (.6 + uBass);
  }
  if (m > 9 && m < 12) {
    // melting. thin strips of her go first
    float strip = sin(vPos.x * 23. + sin(vPos.z * 19.) * 1.5) * .5 + .5;
    // the copy keeps her face, its the back of her head that runs down
    if (aMore.y > .5) strip *= smoothstep(.0, .13, vPos.x - .13);
    vPos.y -= aMore.x * ((aMore.y > .5 ? .0 : .10) + .9 * strip * strip) * smoothstep(.1, 1., vPos.y);
  }
  vNor = vec3(dot(aX.xyz, nor), dot(aY.xyz, nor), dot(aZ.xyz, nor));
  vUV = aUV;
  vOwn = aPos;
  vOwnN = aNor;
  vMat = aMat;
  vMore = aMore;
  gl_Position = uSee * vec4(vPos, 1.);
  // old consoles had no decimals, everybody shook a bit
  if (m > 9 && m < 12 && aMore.y < .5) gl_Position.xy = floor(gl_Position.xy / gl_Position.w * 420. + .5) / 420. * gl_Position.w;
}`;

// light, fog and the fake room that the chrome reflects. the water uses them too
export const light = `
in vec3 vPos, vNor, vOwn, vOwnN;
flat in float vMat;
flat in vec4 vMore;
in vec2 vUV;
flat in vec3 vSize;
uniform vec3 uEye;
uniform vec4 uAir, uLamps[4];
uniform vec2 uCut;
uniform float uInside;

const vec3 COLD = vec3(.66, .75, .79), PINK = vec3(.35, .19, .235);

vec3 around(vec3 d) {
  float a = atan(d.z, d.x);
  float v = .025 + .34 * exp(-abs(d.y - .18) * 7.) * (.35 + noise(vec2(a * 2.5, d.y * 3. + uT * .1)));
  v += .85 * smoothstep(.86, .97, sin(a * 3. + .8)) * smoothstep(-.35, .2, d.y) * smoothstep(.95, .5, d.y);
  v += .5 * smoothstep(.80, .97, d.y);
  return mix(COLD * v, PINK * (v * 1.6 + .10), uInside);
}

vec3 mist(vec3 c, vec3 pos) {
  vec3 v = pos - uEye;
  float d = length(v), f = exp(-pow(d * uAir.w, 1.4));
  // the bottom of the cup gets no light
  f = clamp(f, 0., 1.);
  float low = mix(1., .25 + .85 * smoothstep(-.4, 2., uEye.y + v.y / d * 1.3), uInside);
  float smoke = fbm(v.xy / (d + .5) * 2.6 + vec2(uT * .04, -uT * .06));
  // shafts of light coming down through the ice
  vec2 q = uEye.xz * .8 + v.xz / d * 1.1;
  float shaft = pow(noise(q * 5. + uT * .25), 3.) * smoothstep(-.7, .5, v.y / d) * uInside;
  return PINK * shaft * (.55 + .5 * uBass) * (1. - f) + mix(uAir.rgb * low * (.35 + 1.3 * smoke), c, f);
}
`;

export const solid = set => common + light + `
uniform sampler2D u_ella, u_amiga, u_dibujos, u_billete;
uniform float uLight;

// what is on tv
float channel(vec2 q, float id) {
  if (id < 1.) return .75 * hash(floor(q * vec2(46., 38.)) + floor(uT * 12.));
  if (id < 2.) return .75 * smoothstep(.3, .9, sin(length(q) * 15. - uT * 9.)) * (.4 + uKick);
  if (id < 3.) {
    float h = hash(vec2(floor(q.x * 9. + uT * .8), 2.)) * 1.1 - .5;
    return q.y < h ? .10 + .7 * step(.62, hash(floor(vec2(q.x * 36. + uT * 3.2, q.y * 15.)))) : .25 + .1 * q.y;
  }
  if (id < 4.) return step(.5, fract(q.y * 4. + uT * 1.5)) * .5 + .12;
  if (id < 5.) {
    vec2 g = vec2(abs(fract(q.x * 1.6 + uT * .3) - .5), q.y + .25 * sin(q.x * 2. + uT));
    return .7 * smoothstep(.10, .05, abs(length(g * vec2(1.5, 1.)) - .32)) + .06;
  }
  return step(.35, hash(floor(q * vec2(16., 9.) + vec2(0., uT * 5.)))) * step(.4, fract(q.y * 9. + uT * 5.)) * .6;
}

// everything is painted with a tiny texture stretched too much, like a ps2 game
float grime(float size) {
  vec3 n = abs(vOwnN);
  vec2 q = n.x > n.y && n.x > n.z ? vOwn.zy : n.y > n.z ? vOwn.xz : vOwn.xy;
  q = floor(q * size) / size + vMore.z * 7.;
  return .55 * noise(q * 3.) + .30 * noise(q * 11.) + .15 * hash(q * 31.);
}

float letters(vec2 q) {
  // a wall of text nobody is going to answer
  vec2 c = floor(q * vec2(20., 18.));
  float row = mod(c.y, 3.), word = step(.28, hash(vec2(floor(c.x / 4.), c.y + vMore.z * 50.)));
  return step(.5, row) * step(.42, hash(c + vMore.z * 9.)) * word;
}
` + (set ? set.head : '') + `
void main() {
  if (uCut.y != 0. && (vPos.y - uCut.x) * uCut.y > 0.) discard;
  vec3 v = normalize(uEye - vPos), n = normalize(vNor);
  if (dot(n, v) < 0.) n = -n;
  float face = max(dot(n, v), 0.), dirt = grime(26.);
  vec3 r = reflect(-v, n);

  vec3 c = vec3(.10), glow = vec3(0.);
  float shine = .15, tight = 18., metal = 0.;
  int m = int(vMat + .5);
  if (m == 0) {
    c = mix(vec3(.085, .092, .10), PINK * 1.15, vMore.y) * (.55 + .75 * dirt);
    // paint worn off the corners
    c = mix(c, vec3(.22, .23, .235), smoothstep(.62, .80, dirt + .22 * smoothstep(.75, 1.2, length(vOwn.xy * vec2(1.4, .85)))) * .55);
    // scratches, short and all going more or less the same way
    vec2 sc = vOwn.xy * mat2(.8, .6, -.6, .8) * vec2(34., 3.);
    c += vec3(.16) * step(.965, noise(sc + vMore.z * 40.) * (.6 + .5 * hash(floor(sc))));
    shine = .34;
  } else if (m == 1) {
    vec2 q = (vOwn.xy - vec2(0., .47)) / vec2(.28, .30);
    float bars = step(abs(q.y), .97) * step(abs(q.x), .97);
    float lcd = .80 + .20 * step(.25, fract(vOwn.x * 60.)) * step(.25, fract(vOwn.y * 60.));
    glow = vec3(.60, .68, .70) * vMore.x * lcd * bars * (1. - .72 * letters(q * .5 + .5) * step(q.y, .62)) * (.9 + .1 * sin(vPos.y * 60. - uT * 9.));
    glow *= .35 + .65 * face;
    c = vec3(.02);
    shine = .3;
  } else if (m == 2) {
    c = mix(vec3(.17, .18, .185), vec3(.30, .235, .255), vMore.y) * (.7 + .5 * dirt);
    glow = vec3(.10, .12, .125) * vMore.x * .35;
    shine = .25;
  } else if (m == 3) {
    c = vec3(.045);
    shine = 1.25 - .5 * dirt;
    tight = 60.;
  } else if (m == 4) {
    float run = noise(vec2(floor((vOwn.x + vOwn.z) * 22.) * .7 + vMore.z * 20., vPos.y * .5));
    c = vec3(.115, .125, .128) * (.35 + .9 * dirt) * (.5 + .8 * run);
    c *= .45 + .55 * smoothstep(.05, .9, vPos.y);
    // painted stripes, what is left of them
    float band = step(.5, fract((vPos.y + (vOwn.x + vOwn.z) * .8) * 2.6)) * smoothstep(.92, .88, vPos.y) * step(.42, dirt + .15) * vMore.y;
    c = mix(c, vec3(.30, .32, .32) * (.4 + dirt), band * .7);
    shine = .16;
  } else if (m == 5) {
    c = vec3(.085, .094, .10) * (.6 + .8 * dirt);
    shine = .62 - .4 * smoothstep(.45, .8, dirt);
    tight = 40.;
  } else if (m == 6) {
    glow = vec3(.80, .90, .92) * vMore.x;
  } else if (m == 7) {
    shine = 1.;
    c = vec3(.012);
  } else if (m == 8) {
    // foam is made of little balls
    vec2 g = vec2(atan(vOwn.z, vOwn.x) * 13., vOwn.y * 13.);
    float cell = noise(g * 1.7) * .6 + .4 * noise(g * 4.1);
    c = vec3(.40, .405, .40) * (.72 + .34 * cell);
    c *= 1. - .75 * uInside * smoothstep(.35, .7, fbm(vec2(atan(vOwn.z, vOwn.x) * 3., vOwn.y * 1.6 - uT * .15)));
    float drip = smoothstep(.62, .70, noise(vec2(atan(vOwn.z, vOwn.x) * 5., 3.)) - .20 * smoothstep(2.3, .6, vOwn.y));
    bool in_ = dot(vOwn.xz, vOwnN.xz) < 0.;
    c = mix(c, PINK * .9, in_ ? .55 * smoothstep(2.2, 1.9, vOwn.y) + .15 : drip * .85);
    c = mix(c, PINK * .8, uInside * .75);
    shine = .10 + (in_ ? 0. : drip * .5);
  } else if (m == 10 || m == 11) {
    vec3 t = m == 10 ? texture(u_ella, vUV).rgb : texture(u_amiga, vUV).rgb;
    c = pow(t, vec3(1.35)) * .85 * (1. - .3 * uInside);
    // a bit of fill from wherever youre looking, she was all shadow
    glow = c * COLD * (.17 + .36 * face * exp(-length(uEye - vPos) * .30));
    shine = .05 + .25 * smoothstep(.55, .8, t.b);
  } else if (m == 12) {
    vec3 on = normalize(vOwnN), q = vOwn * vSize;
    vec2 side = normalize(vec2(-on.z, on.x) + 1e-4);
    float cell = vMore.y > 0. ? vMore.y : 1.;
    vec2 g = vec2(dot(q.xz, side), q.y) / cell / vec2(1.05, 1.35);
    vec2 id = floor(g) + vec2(on.x * 31. + on.z * 17., vMore.z * 57.), f = fract(g);
    float far = smoothstep(26., 60., length(uEye - vPos) / cell);
    c = vec3(.085, .094, .10) * (.45 + .9 * noise(g * .9 + vMore.z * 9.)) * (.55 + .65 * noise(vec2(g.x * 6., g.y * .4)));
    c *= .55 + .45 * step(.06, f.y);
    if (abs(on.y) < .5) {
      vec2 w = smoothstep(vec2(.20, .24), vec2(.24, .28), f) * smoothstep(vec2(.80, .84), vec2(.76, .80), f);
      float glass = w.x * w.y, who = hash(id), bars = step(.03, abs(f.x - .5)) * step(.02, abs(f.y - .6));
      float jump = hash(id + floor(uT * 1.6 + who * 9.));
      float lit = step(.70, who) * (.55 + .45 * step(.2, jump)) + step(.93, jump) * uKick;
      float blind = .55 + .45 * step(.5, fract(f.y * 9.)) * step(.5, hash(id + 4.)) + .3 * f.y;
      glow = vec3(.50, .58, .61) * vMore.x * mix(glass * bars * lit * blind, lit * .30, far) * (1. + .8 * uBass);
      c *= 1. - .85 * glass * (1. - far);
      shine = mix(.08, .9, glass * (1. - far));
    }
  } else if (m == 13) {
    vec2 q = (vOwn.xy + vec2(.08, 0.)) / vec2(.44, .39);
    float id = floor(hash(vec2(vMore.z * 91., floor(uT * .8 + vMore.z * 7.))) * 6.);
    float pic = channel(q, id) * (.55 + .45 * step(.5, fract(vOwn.y * 60.)));
    pic += .25 * hash(floor(vOwn.xy * 90.) + floor(uT * 20.)) + .5 * smoothstep(.12, .0, abs(fract(q.y * .5 - uT * .35 + vMore.z) - .5));
    glow = vec3(.56, .64, .67) * pic * vMore.x * smoothstep(1.25, .5, length(q * vec2(.8, .85)));
    c = vec3(.02);
    shine = .5;
  } else if (m == 14) {
    vec3 big = vOwn * vSize;
    vec2 q = (abs(vOwnN.z) > .5 ? big.xy : abs(vOwnN.y) > .5 ? big.xz : big.zy) * vec2(8., 4.) + vMore.z * 9.;
    float e = .05, fold = noise(q) + .5 * noise(q * 2.4);
    vec2 g = vec2(noise(q + vec2(e, 0.)) + .5 * noise((q + vec2(e, 0.)) * 2.4), noise(q + vec2(0., e)) + .5 * noise((q + vec2(0., e)) * 2.4)) - fold;
    n = normalize(n - vec3(g.x, g.y, g.x) / e * .11);
    r = reflect(-v, n);
    c = vec3(.034, .037, .040) * (.5 + dirt);
    shine = .50 * (.55 + .6 * dirt);
    tight = 16.;
  } else if (m == 15) {
    float hair = noise(vec2((vOwn.x + vOwn.z) * 60., vOwn.y * 11. + vMore.z * 30.)) * .6 + .4 * noise(vec2((vOwn.x - vOwn.z) * 120., vOwn.y * 24.));
    c = vec3(.20, .20, .195) * (.25 + 1.3 * hair * hair) * (.6 + .5 * noise(vOwn.xy * 5.));
    c += .09 * pow(1. - face, 2.) * hair;
    shine = .03;
  } else if (m == 16) {
    // the back is turned round, or it reads like in a mirror
    bool front = dot(vNor, v) > 0.;
    vec2 q = clamp(vec2(front ? -vOwn.x : vOwn.x, -vOwn.y / .55) * .5 + .5, .003, .997), w = vOwn.xy * 5. + vMore.z * 7.;
    float h = noise(w) + .4 * noise(w * 2.7);
    n = normalize(n + (vec3(h, noise(w + 9.) + .4 * noise(w * 2.7 + 4.), .7) - .7) * .45);
    r = reflect(-v, n);
    vec3 pic = texture(u_billete, vec2(q.x, (q.y + (front ? 0. : 1.)) * .5)).rgb;
    // a real one is much more orange, next to the pink it screamed
    c = pow(pic, vec3(1.6));
    c = mix(vec3(dot(c, vec3(.33))), c, .50) * vec3(.46, .42, .41) * (.72 + .30 * h) * (.85 + .3 * dirt);
    glow = c * .10;
    shine = .06;
    if (front && abs(q.x - .829) < .057 && q.y > .267 && q.y < .962) {
      // silver, turns through every colour but quietly
      float turn = dot(n, v) * 9. + q.y * 5. + q.x * 8.;
      c = pic * (vec3(.20) + .055 * cos(turn + vec3(0., 2.1, 4.2)));
      shine = .8;
      tight = 26.;
      metal = 1.;
    }
  } else if (m == 19 || m == 23) {
    if (m == 19) {
      n = normalize(cross(dFdx(vPos), dFdy(vPos)));
      if (dot(n, v) < 0.) n = -n;
      r = reflect(-v, n);
      float ring = pow(max(0., sin(length(vOwn.xz) * 26. - uT * 13.)), 6.) * exp(-length(vOwn.xz) * 2.6);
      glow = mix(COLD, PINK * 1.8, .75) * ring * (.08 + .5 * vMore.x);
    }
    c = vec3(.155, .16, .165) * (.6 + .6 * dirt);
    shine = m == 19 ? .38 : .10;
  } else if (m == 20) {
    float a = atan(vOwn.y, vOwn.x), z = vOwn.z * vSize.z / vSize.x;
    float twill = step(.5, fract(a * 34. + z * 34.)), wash = fbm(vec2(a * 2.5, z * 2.));
    c = vec3(.105, .118, .130) * (.35 + 1.1 * wash) * (.72 + .4 * twill);
    float seam = abs(fract(a * .6366 + .13) - .5);
    c *= 1. - .55 * smoothstep(.055, .045, abs(seam - .06));
    c = mix(c, vec3(.36, .37, .36), smoothstep(.013, .006, abs(seam - .09)) * step(.35, fract(z * 9.)) * .8);
    shine = .05;
  } else if (m == 21) {
    c = vec3(.05);
    shine = 1.5;
    tight = 50.;
  } else if (m == 24) {
    c = vec3(.19, .18, .182) * (.8 + .25 * dirt);
    shine = .22;
  } else if (m == 25) {
    // cut edge all round, and light is how broken it is
    vec3 q3 = vOwn * vSize;
    bool thinX = vSize.x < vSize.z;
    vec2 q = thinX ? q3.zy : q3.xy, half_ = thinX ? vSize.zy : vSize.xy, in_ = half_ - abs(q);
    float rim = min(in_.x, in_.y);
    vec3 a = thinX ? vec3(0., 0., 1.) : vec3(1., 0., 0.);
    if (rim < .07) n = normalize(n + (in_.x < in_.y ? a * sign(q.x) : vec3(0., sign(q.y), 0.)) * .55);
    float cracks = 0.;
    if (vMore.x > .01) {
      vec2 w = q - (vec2(hash(vec2(vMore.z, 1.)), hash(vec2(vMore.z, 2.))) - .5) * half_;
      float an = atan(w.y, w.x) * 2.2, k = floor(an), l = length(w);
      n = normalize(n + (vec3(hash(vec2(k, floor(l * 3.))), hash(vec2(k, 7.)), hash(vec2(k, 9.))) - .5) * .35 * vMore.x);
      float ray = abs(fract(an + noise(vec2(l * 5., k)) * .5) - .5), web = abs(fract(l * 2.6 + noise(vec2(an * 2., 3.)) * .7) - .5);
      cracks = smoothstep(.022 / (l + .15), 0., ray) + smoothstep(.035, 0., web) * .7;
      cracks *= vMore.x * smoothstep(1.7 * vMore.x + .1, .1, l);
    }
    r = reflect(-v, n);
    glow = COLD * (smoothstep(.012, .0, abs(rim - .07)) * .20 + smoothstep(.012, 0., rim) * .25 + cracks * .5);
    c = vec3(.012, .015, .016);
    shine = .55;
    tight = 90.;
  } else if (m < 30) c = vec3(.016) * (.6 + dirt);
` + (set ? set.mats : '') + `

  if ((m == 10 || m == 11) && vMore.y > .5) {
    c = vec3(.06);
    shine = 2.1;
    tight = 50.;
    m = 3;
  }

  c *= uLight;
  vec3 col = c * COLD * (.16 + .30 * (n.y * .5 + .5));
  for (int i = 0; i < 4; i++) {
    vec3 l = uLamps[i].xyz - vPos;
    float d2 = dot(l, l), a = uLamps[i].w / (.35 + d2);
    l *= inversesqrt(d2 + 1e-4);
    col += c * COLD * max(dot(n, l), 0.) * a * 3.2;
    col += COLD * pow(max(dot(r, l), 0.), tight) * a * shine * 1.3 * sqrt(uLight);
  }
  float edge = pow(1. - face, 3.);
  col += around(r) * shine * (m == 3 || m == 7 || m == 21 || m == 25 || metal > .5 ? .95 : .16 + .8 * edge);
  if (m == 10 || m == 11) {
    // skin goes up to pale grey and stops there, any more and the eyes were gone
    float k = dot(col, vec3(1.)) / (dot(c, vec3(1.)) + 1e-4) * uLight, top = 1.15;
    col *= top * (1. - exp(-k / top)) / max(k, 1e-4);
  }
  col = col * vMore.w + glow;

` + (set ? set.see : '') + `
  if (m == 7 && uCut.y == 0. && vMore.y > .5) {
    // bubbles and ice only have an edge
    float a = clamp(.07 + 1.3 * pow(1. - face, 1.9), 0., .9);
    vec3 b = around(r) * 1.3 + mix(COLD, vec3(.75, .5, .57), uInside) * (pow(max(dot(r, normalize(vec3(.3, .9, .2))), 0.), 40.) * 2.2 + a * mix(.30, .42, uInside));
    o = vec4(mist(b, vPos) * a, a * .6);
    return;
  }
  if (m == 25 && vMore.y > .5) {
    o = vec4(col * .5 * exp(-length(uEye - vPos) * uAir.w), .10);
    return;
  }
  if (m == 22) {
    float d = length(vOwn.xy), a = smoothstep(1., .15, d + (fbm(vOwn.xy * 1.6 + vMore.z * 9. + uT * .12) - .5) * 1.1) * vMore.x;
    vec3 b = mix(uAir.rgb * 2.6 + .012, PINK * 1.5, vMore.y) * (.6 + .9 * fbm(vOwn.xy * 3. + vMore.z * 5. - uT * .1));
    // not on top of the lens, it filled the screen in one frame
    a *= smoothstep(.2, 1.4, length(uEye - vPos));
    o = vec4(mist(b, vPos) * a, a);
    return;
  }
  o = vec4(mist(col, vPos), 1.);
}
`;
