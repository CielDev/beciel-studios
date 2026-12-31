import common from './common.js';

// flies into a still picture using its depth
export default common + `
uniform sampler2D uImg, uDepth;
uniform vec2 uEye;
uniform vec4 uCam, uLens, uTint;
uniform float uWater, uBlink, uWax;

// pictures end, so past the edge they fold back
vec2 fold(vec2 q) { return 1. - abs(mod(q, 2.) - 1.); }

float near(vec2 q) { return textureLod(uDepth, fold(q), 0.).r; }

// pixel p seen from a camera that moved. goes from the closest thing to the furthest until it hits
vec2 fly(vec2 p, vec3 cam, out float d) {
  float step_ = 1. / 28., was = 0.;
  vec2 q;
  d = 1.;
  for (int i = 0; i < 29; i++) {
    q = p * (1. - cam.z * d) + cam.xy * d + uEye;
    float gap = near(q) - d;
    if (gap >= 0.) {
      d += step_ * gap / (gap - was + 1e-4);
      break;
    }
    was = gap;
    d -= step_;
  }
  d = clamp(d, 0., 1.);
  return p * (1. - cam.z * d) + cam.xy * d + uEye;
}

vec4 look(vec2 p, float z, vec2 side, float seed) {
  float d;
  vec2 q = fly(p, vec3(side, z), d);

  // walls run like wax, a bit more with every hit
  float str = noise(vec2(q.x * 26., seed));
  float wax = str * str * smoothstep(.15, .8, d) * (.5 + .5 * sin(uT * .5 + q.x * 9. + seed));
  q.y -= uWax * wax * (.012 + .022 * uBass);
  q.x += sin(q.y * 13. + uT * .7) * .0035 * (1. + 1.5 * uBass) * d * uWax;

  float w = smoothstep(uWater + .03, uWater - .06, q.y);
  float sq = 1. / (.12 + q.y);
  vec2 r = vec2(noise(vec2(q.x * 9. * sq * .3, sq * 7. + uT * .8)), noise(vec2(q.x * 14., q.y * 60. - uT * 1.1))) - .5;
  q += r * vec2(.030, .022) * w * (1. + uBass);

  vec3 c = textureLod(uImg, fold(q), 0.).rgb;
  c = pow(c, vec3(1.08));
  float l = dot(c, vec3(.3, .5, .2));
  // the windows are screens, some of them blink
  float who = noise(floor(q * vec2(15., 13.)) * 3.7 + floor(uT * 1.5 + hash(floor(q * vec2(15., 13.))) * 9.) * 1.3);
  float lit = smoothstep(.40, .75, l) * (1. - w) * uBlink;
  c *= 1. + lit * (1.1 * uBass + .9 * uKick - .55 * step(.68, who));
  c += c * w * uBass * .8;
  // blown out windows eat the lyrics
  c /= 1. + .55 * smoothstep(.45, 1., l);
  return vec4(c, d);
}

void main() {
  vec2 size = vec2(textureSize(uImg, 0));
  float pic = size.x / size.y, win = uRes.x / uRes.y;
  // a narrow picture shows a bit of its mirror on the sides, better than losing the top and the bottom
  float tall = min(1., pic / win * 1.3) * .93;
  vec2 p = gl_FragCoord.xy / uRes - .5;
  p.y = -p.y;
  // turning in pixels and not in 0..1, or the picture shears
  p.x *= win;
  p *= rot(uCam.w);
  p.x /= win;
  p = p * uLens.x + uLens.yz;
  vec2 mid = vec2(.5, tall * .5 + (1. - tall) * .5);
  p = p * vec2(tall * win / pic, tall) + mid - uEye;

  // two copies half a trip apart. the far end is the same in both so the swap only shows up close
  float trip = uCam.z / .46, f = fract(trip), n = floor(trip);
  float melt = fbm(p * vec2(9., 2.5) + n * 3.1);
  float k = uLens.w * smoothstep(.62, 1., f + (melt - .5) * .22);
  vec4 a = k < 1. ? look(p, uLens.w > 0. ? .02 + f * .46 : uCam.z, uCam.xy, n * uLens.w) : vec4(0.);
  if (k > 0.) {
    vec4 b = look(p, .02 + (f - 1.) * .46, uCam.xy, n + 1.);
    a = k < 1. ? mix(a, b, k) : b;
  }

  vec3 c = a.rgb * uTint.rgb * 1.25;
  float mist = fbm(p * 3. + vec2(uT * .05, uT * .08));
  // fog takes the colour of the place
  vec3 air = textureLod(uImg, vec2(.5), 7.).rgb;
  c += (air * .07 + vec3(.004, .008, .011)) * (1. - a.a) * (.3 + mist) * (1. + .5 * uBass);
  o = vec4(c, 1.);
}
`;
