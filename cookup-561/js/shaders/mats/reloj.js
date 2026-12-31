export const head = `
// brushed metal, the shine runs across the scratches. way is where the scratches go, in the world
float relojBrush(vec3 way, vec3 v, float hard) {
  float s = 0.;
  for (int i = 0; i < 4; i++) {
    vec3 l = uLamps[i].xyz - vPos;
    float d = dot(l, l), k = dot(way, normalize(l * inversesqrt(d + 1e-4) + v));
    s += pow(max(1. - k * k, 0.), hard) * uLamps[i].w / (.35 + d);
  }
  return s;
}
`;

export const mats = `
  if (m == 45) {
    bool top = abs(vOwnN.z) > .95;
    vec2 q = vOwn.xy;
    float deep = smoothstep(1.25, .1, vPos.z);
    if (top && vMore.y < .5) {
      float x = dot(q, vec2(.80, .60)) / .086, f = fract(x) - .5;
      n = normalize(n + vec3(.80, .60, 0.) * f * .62);
      float hairs = noise(vec2(dot(q, vec2(-.6, .8)) * 26. + f * f * 9., x * 34.));
      c = vec3(.115, .122, .127) * (.62 + .5 * hairs) * (.55 + .75 * smoothstep(-.5, .5, f));
      shine = .5;
      tight = 14.;
    } else if (top) {
      vec2 g = q / .062;
      g.x += .5 * mod(floor(g.y), 2.);
      vec2 w = fract(g) - vec2(.5, .42);
      float a = atan(w.y, w.x), l = length(w);
      n = normalize(n + vec3(w, 0.) * .5);
      c = vec3(.105, .112, .118) * (.45 + .75 * pow(abs(cos(a + q.x * 2. - q.y * 1.4)), 3.)) * (.8 + .4 * noise(vec2(l * 22., 1.))) * smoothstep(.72, .5, l);
      shine = .45;
      tight = 12.;
    } else {
      bool cut = abs(vOwnN.z) > .3;
      c = cut ? vec3(.17, .18, .19) : vec3(.07, .075, .08);
      shine = cut ? 1.1 : .4;
      tight = 9.;
      metal = cut ? 1. : 0.;
      if (vMore.y > .5 && !cut) c *= .45 + .5 * smoothstep(-.6, .6, sin(atan(q.y, q.x) * 220.));
    }
    c *= .35 + .65 * deep;
  } else if (m == 46) {
    // seed is the angle, so the shine stays still while the wheel turns
    vec2 w = mat2(cos(vMore.z), sin(vMore.z), -sin(vMore.z), cos(vMore.z)) * vec2(-vOwn.y, vOwn.x);
    float l = length(vOwn.xy) * vSize.x;
    c = vec3(.120, .112, .097) * (.8 + .4 * noise(vec2(l * 260., 3.)));
    if (abs(vOwnN.z) > .95) {
      c += vec3(.110, .102, .088) * min(relojBrush(normalize(vec3(w, 0.) + 1e-5), v, 26.), 2.2) * .55;
      shine = .35;
    } else {
      c *= 1.25;
      shine = abs(vOwnN.z) > .3 ? 1.6 : .6;
      metal = 1.;
      tight = 10.;
    }
    c *= .45 + .55 * smoothstep(1.2, .3, vPos.z);
  } else if (m == 47) {
    // blued, more grey than blue
    c = vec3(.030, .040, .058);
    glow = vec3(.030, .042, .062) * pow(1. - face, 2.);
    shine = 1.5;
    tight = 16.;
    metal = 1.;
  } else if (m == 48) {
    c = vec3(.135, .066, .084) * (.6 + .5 * noise(vOwn.xy * 40.));
    glow = vec3(.21, .100, .130) * (.16 + 1.1 * pow(1. - face, 1.5) + .25 * uKick);
    shine = 1.3;
    tight = 50.;
  } else if (m == 49) {
    c = vec3(.060, .064, .067) + .08 * vMore.x;
    shine = abs(vOwnN.z) > .95 ? .7 : 1.1;
    tight = 14.;
    metal = 1.;
    if (abs(vOwnN.z) > .95) {
      float hairs = noise(vOwn.xy * vec2(160., 12.));
      n = normalize(n + vec3(0., (hairs - .5) * .12, 0.));
      r = reflect(-v, n);
      c *= .8 + .4 * hairs;
    }
    c *= .5 + .5 * smoothstep(1.2, .3, vPos.z);
  }
`;
export const see = ``;
