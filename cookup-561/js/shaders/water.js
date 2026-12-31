import common from './common.js';
import { light } from './solid.js';

// black water with the scene upside down in it, and the drink in the cup
export default common + light + `
uniform sampler2D uSeen;
uniform float uSide, uSkin;

// drops falling here and there, each square of water has its own clock
float drops(vec2 p) {
  float h = 0.;
  vec2 id = floor(p / 2.6);
  for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) {
    vec2 c = id + vec2(x, y);
    float every = 2.2 + 2.5 * hash(c + 3.), age = fract(uT / every + hash(c)) * every;
    float r = length(p - (c + .2 + .6 * vec2(hash(c + 8.), hash(c + 5.))) * 2.6), w = r - age * .85;
    h += sin(w * 26.) * exp(-w * w * 22.) * exp(-age * 1.1);
  }
  return h;
}

float waves(vec2 p) {
  return .55 * noise(p * vec2(1.3, 1.1) + vec2(uT * .25, uT * .4)) + .28 * noise(p * vec2(3.4, 2.9) - vec2(uT * .5, uT * .2)) + .035 * drops(p) * (1. + 2. * uKick);
}

void main() {
  vec3 v = normalize(uEye - vPos);
  float d = length(uEye - vPos);
  vec2 uv = gl_FragCoord.xy / uRes, p = vPos.xz;

  if (uSkin > .5) {
    vec3 n = normalize(cross(dFdy(vPos), dFdx(vPos)));
    if (n.y < 0.) n = -n;
    float e = .03, h = noise(p * 5. + uT * .7);
    n = normalize(n + vec3(h - noise((p + vec2(e, 0.)) * 5. + uT * .7), 0., h - noise((p + vec2(0., e)) * 5. + uT * .7)) * 3.);
    float swirl = fbm(p * 2.6 + fbm(p * 2. + uT * .1) * 2.4 - uT * .08);
    vec3 col;
    if (uInside < .5) {
      float f = .10 + .90 * pow(1. - max(dot(n, v), 0.), 4.);
      col = PINK * (.30 + .95 * swirl) + around(reflect(-v, n)) * (f * 1.1 + .10);
      for (int i = 0; i < 4; i++) {
        vec3 l = uLamps[i].xyz - vPos;
        col += COLD * pow(max(dot(reflect(-v, n), normalize(l)), 0.), 90.) * uLamps[i].w / (.35 + dot(l, l)) * 5.;
      }
      // froth against the wall
      col = mix(col, vec3(.50, .38, .41), smoothstep(.94, 1.02, length(p) + .05 * noise(p * 14.)) * .7);
    } else {
      // from under it you only see out through a round hole, the rest is a mirror
      float up = abs(dot(v, n)), hole = smoothstep(.70, .80, up + (swirl - .5) * .10);
      col = mix(PINK * (.25 + .7 * swirl), vec3(.52, .50, .52) * (.35 + .9 * noise(p * 3. + n.xz * 5.)), hole);
      col += vec3(.75, .60, .65) * pow(noise(p * 9. + n.xz * 9. + uT * .4), 7.) * 2.6;
    }
    o = vec4(mist(col, vPos), 1.);
    return;
  }

  float e = .04 + d * .006, h = waves(p);
  vec2 g = vec2(waves(p + vec2(e, 0.)) - h, waves(p + vec2(0., e)) - h) / e;
  g *= exp(-d * .035);
  vec3 n = normalize(vec3(-g.x * .22, -uSide, -g.y * .22));
  float f = .07 + .93 * pow(1. - max(dot(n, v), 0.), 3.);
  // pushes more the closer it is, and mostly up and down so lamps turn into strips
  vec2 off = vec2(g.x * .030, g.y * .085 + g.x * .03) / (1. + d * .10);
  vec3 seen = texture(uSeen, clamp(uv + off, .002, .998)).rgb;
  vec3 col = seen * (.46 + .75 * f) + uAir.rgb * .30;
  for (int i = 0; i < 4; i++) {
    vec3 l = uLamps[i].xyz - vPos;
    col += COLD * pow(max(dot(reflect(-v, n), normalize(l)), 0.), 130.) * uLamps[i].w / (.6 + dot(l, l)) * 2.4;
  }
  col += COLD * pow(max(length(g) - .55, 0.), 2.) * .07 * f;
  o = vec4(mist(col, vPos), 1.);
}
`;
