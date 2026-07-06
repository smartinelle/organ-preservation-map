// Procedural kidney rendered as a raymarched SDF — no mesh, all code.
// Warm perfused organ that freezes from the rim inward as uIce 0 -> 1.

export const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const fragmentShader = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform vec2  uRes;
  uniform float uTime;
  uniform float uIce;    // 0 = warm/perfused, 1 = fully frozen
  uniform float uCrack;  // 0 = intact, 1 = fractured (failed rewarm)
  uniform float uDepth;  // 0 = +37 (top) .. 1 = −196 (floor)
  uniform float uMotion; // 1 = animate, 0 = reduced-motion still

  // ---------- noise ----------
  vec3 hash3(vec3 p) {
    p = vec3(dot(p, vec3(127.1, 311.7, 74.7)),
             dot(p, vec3(269.5, 183.3, 246.1)),
             dot(p, vec3(113.5, 271.9, 124.6)));
    return fract(sin(p) * 43758.5453123);
  }
  float noise(vec3 p) {
    vec3 i = floor(p); vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    float n = mix(mix(mix(dot(hash3(i + vec3(0,0,0)) - 0.5, f - vec3(0,0,0)),
                          dot(hash3(i + vec3(1,0,0)) - 0.5, f - vec3(1,0,0)), u.x),
                      mix(dot(hash3(i + vec3(0,1,0)) - 0.5, f - vec3(0,1,0)),
                          dot(hash3(i + vec3(1,1,0)) - 0.5, f - vec3(1,1,0)), u.x), u.y),
                  mix(mix(dot(hash3(i + vec3(0,0,1)) - 0.5, f - vec3(0,0,1)),
                          dot(hash3(i + vec3(1,0,1)) - 0.5, f - vec3(1,0,1)), u.x),
                      mix(dot(hash3(i + vec3(0,1,1)) - 0.5, f - vec3(0,1,1)),
                          dot(hash3(i + vec3(1,1,1)) - 0.5, f - vec3(1,1,1)), u.x), u.y), u.z);
    return n + 0.5;
  }
  float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.02; a *= 0.5; }
    return v;
  }

  // ---------- voronoi (crystal facets) ----------
  vec2 hash22(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453123);
  }
  // returns vec3(F1, F2, cellRandom) — F2-F1 is small along crystal boundaries
  vec3 voronoi(vec2 x) {
    vec2 n = floor(x); vec2 f = fract(x);
    float f1 = 8.0, f2 = 8.0, cell = 0.0;
    for (int j = -1; j <= 1; j++)
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash22(n + g);
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < f1) { f2 = f1; f1 = d; cell = o.x; }
      else if (d < f2) { f2 = d; }
    }
    return vec3(sqrt(f1), sqrt(f2), cell);
  }

  // ---------- SDF ----------
  mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }

  float sdEllipsoid(vec3 p, vec3 r) {
    float k0 = length(p / r);
    float k1 = length(p / (r * r));
    return k0 * (k0 - 1.0) / k1;
  }
  float opSmoothSub(float d1, float d2, float k) {
    float h = clamp(0.5 - 0.5 * (d2 + d1) / k, 0.0, 1.0);
    return mix(d2, -d1, h) + k * h * (1.0 - h);
  }

  float mapKidney(vec3 p) {
    p.xz *= rot(0.32);
    p.xy *= rot(-0.22);
    // curl into a bean: vertical body that bows around the hilum
    vec3 q = p;
    q.x += 0.17 * q.y * q.y;          // C-curve
    float body = sdEllipsoid(q, vec3(0.80, 1.04, 0.66));
    // concave hilum notch on the +x side (vertically pinched sphere)
    float dent = length((p - vec3(0.74, 0.02, 0.0)) * vec3(1.0, 1.5, 0.9)) - 0.58;
    float d = opSmoothSub(dent, body, 0.30);
    // gentle renal lobulation
    d += 0.014 * sin(p.x * 7.0) * sin(p.y * 6.0) * sin(p.z * 7.0);
    return d;
  }

  vec3 calcNormal(vec3 p) {
    vec2 e = vec2(0.0012, 0.0);
    return normalize(vec3(
      mapKidney(p + e.xyy) - mapKidney(p - e.xyy),
      mapKidney(p + e.yxy) - mapKidney(p - e.yxy),
      mapKidney(p + e.yyx) - mapKidney(p - e.yyx)));
  }

  void main() {
    vec2 frag = gl_FragCoord.xy / uRes;        // 0..1, robust (ScreenQuad uv is unreliable)
    vec2 uv = frag * 2.0 - 1.0;
    uv.x *= uRes.x / uRes.y;

    // seat the organ in the left column, clear of the gauge and the text
    vec2 c = uv;
    c.x += 0.70;
    c.y -= 0.02;
    vec3 ro = vec3(0.0, 0.0, 3.7);
    vec3 rd = normalize(vec3(c, -1.70)); // narrower FOV -> organ fills more of the chamber

    // ---- background: warm chamber up top, deep cryo blue at the floor ----
    float depth = clamp(uDepth, 0.0, 1.0);
    vec3 warmTop = vec3(0.090, 0.072, 0.074);
    vec3 coldTop = vec3(0.028, 0.074, 0.112);
    vec3 warmBot = vec3(0.032, 0.022, 0.026);
    vec3 coldBot = vec3(0.007, 0.026, 0.050);
    vec3 top = mix(warmTop, coldTop, depth);
    vec3 bot = mix(warmBot, coldBot, depth);
    float vgn = smoothstep(1.5, 0.1, length(uv));
    vec3 col = mix(bot, top, frag.y) * (0.62 + 0.38 * vgn);

    // ---- raymarch ----
    float t = 0.0; bool hit = false; vec3 p;
    for (int i = 0; i < 110; i++) {
      p = ro + rd * t;
      float d = mapKidney(p);
      if (d < 0.0012) { hit = true; break; }
      t += d * 0.85;
      if (t > 8.0) break;
    }

    if (hit) {
      vec3 n = calcNormal(p);
      vec3 key = normalize(vec3(-0.6, 0.8, 0.5));
      vec3 fill = normalize(vec3(0.7, -0.2, 0.4));

      float diff = clamp(dot(n, key), 0.0, 1.0);
      float fillD = clamp(dot(n, fill), 0.0, 1.0) * 0.35;
      float fres = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 3.0);

      // subsurface translucency: thickness toward the key light
      float thick = clamp(mapKidney(p + key * 0.45) * -2.4, 0.0, 1.0);
      float sss = pow(thick, 1.4);

      // vascular texture + perfusion pulse (still under reduced motion)
      float veins = fbm(p * 5.5 + vec3(0.0, 0.0, uTime * 0.15));
      float pulse = 0.92 + 0.08 * sin(uTime * 1.8 - p.x * 1.5) * uMotion;

      vec3 deep = vec3(0.22, 0.025, 0.04);
      vec3 flesh = vec3(0.86, 0.23, 0.19);
      vec3 glow = vec3(1.08, 0.43, 0.30);
      // stronger key-driven form: bright crown, shadowed underside for volume
      float shade = smoothstep(0.0, 1.0, diff) * 0.95 + fillD * 0.5;
      vec3 warm = mix(deep, flesh, shade);
      warm += glow * sss * (0.5 + 0.5 * veins) * pulse;
      warm = mix(warm, warm * vec3(0.62, 0.20, 0.24), smoothstep(0.35, 0.9, veins) * 0.55);
      warm += fres * vec3(0.95, 0.5, 0.45) * 0.45;
      // wet surface sheen
      float specW = pow(clamp(dot(reflect(-key, n), -rd), 0.0, 1.0), 28.0);
      warm += specW * vec3(1.0, 0.85, 0.78) * 0.5;

      // ---- ice: freezes in crystalline patches from cold pockets as uIce grows ----
      float coldNoise = fbm(p * 3.0);
      float rim = pow(1.0 - abs(dot(n, -rd)), 2.5);
      float local = coldNoise * 0.92 + rim * 0.28;
      float ice = smoothstep((1.0 - uIce) - 0.06, (1.0 - uIce) + 0.06, local);

      // crystalline facets — cool translucent blue, flesh still glows underneath
      float facet = fbm(p * 18.0);
      float facet2 = fbm(p * 70.0);
      float spec = pow(clamp(dot(reflect(-key, n), -rd), 0.0, 1.0), 60.0);
      float sparkle = pow(facet2, 16.0); // tight, sparse glints — not a white wash
      vec3 iceDeep = vec3(0.10, 0.20, 0.34);
      vec3 iceLit  = vec3(0.34, 0.52, 0.70);
      vec3 iceCol = mix(iceDeep, iceLit, facet);
      iceCol *= (0.45 + 0.55 * diff);
      // let the warm organ bleed through thin frost, then add restrained glints
      iceCol = mix(warm * vec3(0.6, 0.62, 0.72), iceCol, 0.82);
      iceCol += spec * vec3(0.7, 0.85, 1.0) * 0.4;
      iceCol += sparkle * vec3(0.85, 0.95, 1.05) * 0.9;

      vec3 surf = mix(warm, iceCol, ice);
      // a thin crystalline freezing front where ice meets flesh
      float front = (1.0 - abs(ice - 0.5) * 2.0);
      surf += front * vec3(0.40, 0.60, 0.82) * 0.18 * step(0.02, uIce);

      col = surf;

      // ---- fracture: vitrified glass cracking on a failed rewarm ----
      if (uCrack > 0.001) {
        float cn = fbm(p * 5.0 + 11.0);
        float ridge = abs(fract(cn * 3.0) - 0.5);
        float lines = 1.0 - smoothstep(0.0, 0.05, ridge);
        // a second, finer set of fractures opens up as the crack deepens
        float cn2 = fbm(p * 11.0 + 4.0);
        float ridge2 = abs(fract(cn2 * 3.0) - 0.5);
        lines = max(lines, (1.0 - smoothstep(0.0, 0.03, ridge2)) * smoothstep(0.4, 1.0, uCrack));
        lines *= uCrack;
        col = mix(col, vec3(0.01, 0.02, 0.03), lines * 0.92);     // dark fissures
        col += lines * vec3(0.30, 0.52, 0.72) * 0.35;             // cold glint along the breaks
      }

      col *= 0.4 + 0.6 * smoothstep(8.0, 2.0, t); // depth falloff
    }

    // ---- frost: crystal facets creeping in from the screen edges as we descend ----
    float grow = smoothstep(0.12, 1.0, depth);
    if (grow > 0.001) {
      vec2 fuv = frag;
      float dist = min(min(fuv.x, 1.0 - fuv.x), min(fuv.y, 1.0 - fuv.y));
      float edge = pow(1.0 - smoothstep(0.0, 0.24, dist), 1.8); // tight band, thick corners

      // feathery, irregular growth front so the ice isn't a clean stripe
      float front = fbm(vec3(fuv * 6.0, 0.0)) * 0.5 + fbm(vec3(fuv * 16.0, 2.0)) * 0.5;
      float present = smoothstep(0.42, 0.9, edge * (0.55 + 0.9 * grow) + front * 0.45 - 0.25);
      present *= grow;

      // crystal facets: two voronoi scales, bright cell boundaries = crystal edges
      vec3 v1 = voronoi(fuv * vec2(30.0, 21.0));
      vec3 v2 = voronoi(fuv * vec2(72.0, 52.0) + 7.0);
      float facets = 0.45 + 0.55 * v1.z;
      float cedge = 1.0 - smoothstep(0.0, 0.055, v1.y - v1.x);
      float cedge2 = 1.0 - smoothstep(0.0, 0.04, v2.y - v2.x);
      float crystal = max(cedge, cedge2 * 0.6);

      vec3 frostBase = mix(vec3(0.30, 0.44, 0.60), vec3(0.74, 0.85, 0.98), facets);
      col = mix(col, frostBase, present * 0.7);
      col += crystal * present * vec3(0.72, 0.86, 1.05) * 0.7; // lit crystal edges

      float sparkleF = pow(fbm(vec3(fuv * 190.0, 9.0)), 22.0) * present;
      col += sparkleF * vec3(0.9, 0.97, 1.1) * 1.8; // sharp glints
    }

    // tone + grade handled partly in post; gentle filmic here
    col = col / (col + vec3(0.85));
    col = pow(col, vec3(0.92));

    gl_FragColor = vec4(col, 1.0);
  }
`;
