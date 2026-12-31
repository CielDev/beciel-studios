import common from './common.js';

// runs twice per word, sideways and down. the wide blur in blue is the height of the balloon,
// in 8 bits the reflections come out in steps so this has to live in a float target
export default common + `
uniform sampler2D uSrc;
uniform vec2 uDir;
uniform float uFat, uThin, uFlipY;

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  if (uFlipY > 0.) uv.y = 1. - uv.y;
  vec4 sum = vec4(0.);
  vec3 all = vec3(0.);
  for (int i = -20; i <= 20; i++) {
    float f = float(i) / 20.;
    float w = exp(-f * f * 4.5);
    vec3 thin = texture(uSrc, uv + uDir * f * uThin * 3.).rgb;
    float fat = texture(uSrc, uv + uDir * f * uFat * 3.)[uFlipY > 0. ? 0 : 2];
    sum += vec4(thin.rg, fat, 0.) * w;
    all += w;
  }
  o = vec4(sum.rgb / all, 1.);
}
`;
